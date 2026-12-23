import { randomBytes, randomUUID, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WORLD_NAME, WORLD_WIDTH, WORLD_HEIGHT, WORLD_COORD_MAX, WORLD_SPAWNS } from '../src/world-data.ts';

const scrypt = promisify(scryptCallback);
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const DUMMY_SALT = Buffer.from('85cbb2ae8be029ed41bcbfd8fa149a11', 'hex');
let activeHashes = 0;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function normalizeUsername(value) {
  if (typeof value !== 'string') throw new ApiError(400, 'Укажите имя пользователя.');
  const username = value.trim().normalize('NFKC');
  if (![...username].every(c => /[\p{L}\p{N}_-]/u.test(c)) || [...username].length < 3 || [...username].length > 24)
    throw new ApiError(400, 'Логин: от 3 до 24 букв, цифр, подчёркиваний или дефисов.');
  return { username, key: username.toLowerCase() };
}

function checkPassword(password, registering) {
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 512 || [...password].length > 128 ||
      (registering ? [...password].length < 12 : password.length === 0)) {
    throw new ApiError(registering ? 400 : 401, registering ? 'Пароль должен содержать от 12 до 128 символов.' : 'Неверный логин или пароль.');
  }
}

async function derive(password, salt) {
  // Bound simultaneous memory-hard calculations on the local server.
  if (activeHashes >= 2) throw new ApiError(429, 'Сервер занят, попробуйте немного позже.');
  activeHashes++;
  try {
    return await scrypt(password, salt, 64, COST);
  } finally { activeHashes--; }
}

export async function makePasswordHash(password) {
  checkPassword(password, true);
  const salt = randomBytes(16);
  const digest = await derive(password, salt);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('hex'), digest.toString('hex')].join('$');
}

export async function verifyPassword(password, storedHash) {
  checkPassword(password, false);
  let salt = DUMMY_SALT;
  let expected = Buffer.alloc(64);
  let valid = false;
  if (typeof storedHash === 'string') {
    const [algorithm, n, r, p, saltHex, hashHex] = storedHash.split('$');
    if (algorithm === 'scrypt' && +n === COST.N && +r === COST.r && +p === COST.p &&
        /^[0-9a-f]{32}$/i.test(saltHex ?? '') && /^[0-9a-f]{128}$/i.test(hashHex ?? '')) {
      salt = Buffer.from(saltHex, 'hex');
      expected = Buffer.from(hashHex, 'hex');
      valid = true;
    }
  }
  const actual = await derive(password, salt);
  return timingSafeEqual(expected, actual) && valid;
}

const digestToken = token => createHash('sha256').update(token).digest('hex');
const validToken = token => typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token);
const publicUser = row => ({ id: row.id, username: row.username });

export function openAccounts(databasePath) {
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, username_key TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS games (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS world_sites (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      slot INTEGER NOT NULL UNIQUE CHECK(slot >= 0)
    );`);
  const userByKey = db.prepare('SELECT id, username, password_hash FROM users WHERE username_key=?');
  const insertUser = db.prepare('INSERT INTO users (id,username,username_key,password_hash,created_at) VALUES (?,?,?,?,?)');
  const insertGame = db.prepare('INSERT INTO games (user_id,state,revision,updated_at) VALUES (?,?,0,?)');
  const insertWorldSite = db.prepare('INSERT INTO world_sites (user_id,slot) VALUES (?,?)');
  const allocatedSlots = db.prepare('SELECT slot FROM world_sites');
  const unplacedUsers = db.prepare('SELECT u.id FROM users u LEFT JOIN world_sites w ON w.user_id=u.id WHERE w.user_id IS NULL ORDER BY u.created_at,u.id');
  const publicWorld = db.prepare("SELECT u.id,u.username,w.slot, json_extract(g.state,'$.levels[3]') AS keep_level FROM world_sites w JOIN users u ON u.id=w.user_id JOIN games g ON g.user_id=u.id ORDER BY w.slot");
  const insertSession = db.prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)');
  const sessionUser = db.prepare('SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?');
  const removeSession = db.prepare('DELETE FROM sessions WHERE token_hash=?');
  const purge = db.prepare('DELETE FROM sessions WHERE expires_at<=?');
  const selectGame = db.prepare('SELECT state,revision FROM games WHERE user_id=?');
  const updateGame = db.prepare('UPDATE games SET state=?,revision=?,updated_at=? WHERE user_id=?');
  let closed = false;

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  // Existing accounts are migrated lazily. Slots are never changed after assignment.
  function fillWorldSites() {
    const used = new Set(allocatedSlots.all().map(row=>Number(row.slot)));
    let next=0;
    for(const row of unplacedUsers.all()){
      while(used.has(next)) next++;
      if(next>=WORLD_SPAWNS.length) break;
      insertWorldSite.run(row.id,next);
      used.add(next);
    }
    while(used.has(next)) next++;
    return next;
  }

  return {
    async register(name, password, initialGame, now) {
      const {username,key} = normalizeUsername(name);
      const hash = await makePasswordHash(password);
      return transaction(() => {
        if (userByKey.get(key)) throw new ApiError(409, 'Такой логин уже занят.');
        const slot = fillWorldSites();
        if(slot>=WORLD_SPAWNS.length) throw new ApiError(409,'В этом регионе пока нет свободных владений.');
        const id = randomUUID();
        insertUser.run(id, username, key, hash, now);
        insertGame.run(id, JSON.stringify(initialGame), now);
        insertWorldSite.run(id,slot);
        return {id,username};
      });
    },
    async login(name, password) {
      let key = '';
      try { key = normalizeUsername(name).key; } catch {}
      const row = userByKey.get(key);
      const correct = await verifyPassword(password, row?.password_hash);
      if (!row || !correct) throw new ApiError(401, 'Неверный логин или пароль.');
      return publicUser(row);
    },
    session(userId, now) {
      purge.run(now);
      const token = randomBytes(32).toString('base64url');
      insertSession.run(digestToken(token), userId, now + SESSION_MS);
      return {token, maxAge: SESSION_MS / 1000};
    },
    user(token, now) {
      if (!validToken(token)) return null;
      const row = sessionUser.get(digestToken(token), now);
      return row ? publicUser(row) : null;
    },
    logout(token) { if (validToken(token)) removeSession.run(digestToken(token)); },
    game(userId, now, mutate) {
      // Read, settle server time, apply a command, and persist in one transaction.
      return transaction(() => {
        const row = selectGame.get(userId);
        if (!row) throw new ApiError(404, 'Сохранение не найдено.');
        const result = mutate(row.state, now);
        const revision = Number(row.revision) + 1;
        updateGame.run(JSON.stringify(result.game), revision, now, userId);
        return {...result, revision};
      });
    },
    world(userId) {
      return transaction(() => {
        fillWorldSites();
        const players=publicWorld.all().flatMap(row=>{
          const slot=Number(row.slot);
          const point=WORLD_SPAWNS[slot];
          if(!point) return [];
          return [{slot,name:row.username,x:point.x,y:point.y,keepLevel:Number(row.keep_level)===2?2:1,own:row.id===userId}];
        });
        return {name:WORLD_NAME,width:WORLD_WIDTH,height:WORLD_HEIGHT,coordinateMax:WORLD_COORD_MAX,capacity:WORLD_SPAWNS.length,players,ownSlot:players.find(p=>p.own)?.slot??null};
      });
    },
    close() { if (!closed) { closed = true; db.close(); } },
  };
}
