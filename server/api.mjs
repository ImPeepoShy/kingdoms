import { openAccounts, ApiError, normalizeUsername } from './accounts.mjs';
import { Kingdom as K } from '../src/rules.ts';
import { decodeSave } from '../src/saves.ts';
import { recruitmentLimit, recruitBatch } from '../src/barracks.ts';

const MAX_BODY = 128 * 1024;
const asObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const integer = (v, min=0, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= min && v <= max;
const keysOnly = (v, keys) => asObject(v) && Object.keys(v).every(key => keys.includes(key));
const badCommand = () => new ApiError(400, 'Некорректная команда игры.');

function json(res, status, value, headers={}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': Buffer.byteLength(body),
    ...headers,
  });
  res.end(body);
}
async function readJson(req) {
  if (String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new ApiError(415, 'Ожидается JSON.');
  if (Number(req.headers['content-length'] || 0) > MAX_BODY) {
    req.resume();
    throw new ApiError(413, 'Слишком большой запрос.');
  }
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > MAX_BODY) throw new ApiError(413, 'Слишком большой запрос.');
    parts.push(part);
  }
  try {
    const body = JSON.parse(Buffer.concat(parts).toString('utf8'));
    if (!asObject(body)) throw new Error();
    return body;
  } catch {
    throw new ApiError(400, 'Некорректный JSON.');
  }
}
function makeLimiter() {
  const buckets = new Map();
  return (key, max, windowMs, now) => {
    if (buckets.size > 2000) {
      for (const [k,v] of buckets) if (v.until <= now) buckets.delete(k);
      if (buckets.size > 4000) throw new ApiError(429, 'Слишком много запросов.');
    }
    const previous = buckets.get(key);
    const bucket = previous && previous.until > now ? previous : {count:0,until:now+windowMs};
    bucket.count++;
    buckets.set(key,bucket);
    if (bucket.count > max) throw new ApiError(429, 'Слишком много попыток. Попробуйте позже.');
  };
}

/** The client may supply a command, never stock, XP, game time, or a full state. */
export function applyGameCommand(s, body, now) {
  if (!asObject(body)) throw badCommand();
  if (body.kind === 'place') {
    if (!keysOnly(body,['kind','plan']) || !keysOnly(body.plan,['type','x','y','id'])) throw badCommand();
    const {type,x,y,id} = body.plan;
    if (!integer(type,0,K.buildings.length-1) || !integer(x,0,K.cols) || !integer(y,0,K.rows) ||
        !(id === null || integer(id,0,s.sites.length-1))) throw badCommand();
    const plan = {type,x,y,id};
    const issue = K.blocked(s,plan);
    if (issue) return {ok:false,message:issue};
    if (!K.place(s,plan,now)) return {ok:false,message:'Не удалось разместить здание. Проверьте ресурсы и участок.'};
    return {ok:true,message:id === null ? 'Строительство завершено' : 'Здание перемещено'};
  }
  if (body.kind === 'recruit') {
    if (!keysOnly(body,['kind','unitId','siteId','count']) || !integer(body.unitId,0,K.units.length-1) ||
        !integer(body.siteId,0,s.sites.length-1) || !integer(body.count,1,1000)) throw badCommand();
    const {unitId,siteId,count} = body;
    const limit = recruitmentLimit(s,unitId,siteId);
    if (count > limit) return {ok:false,message:K.recruitIssue(s,unitId,siteId) || 'Доступное количество изменилось.'};
    const hired = recruitBatch(s,unitId,siteId,count,now);
    if (hired !== count) throw new ApiError(409,'Найм не выполнен.');
    return {ok:true,hired,message:hired===1?K.units[unitId].name+' вступил в отряд':'Нанято: '+K.units[unitId].name+' ×'+hired};
  }
  if (body.kind === 'act') {
    if (!keysOnly(body,['kind','action','id']) || !['upgrade','go','claim'].includes(body.action) ||
        !integer(body.id)) throw badCommand();
    const {action,id} = body;
    if (action === 'upgrade' && !integer(id,0,s.sites.length-1)) throw badCommand();
    if (action === 'go' && !integer(id,0,K.missions.length-1)) throw badCommand();
    const message = K.act(s,action,id,now);
    return message ? {ok:true,message} : {ok:false,message:'Действие сейчас недоступно.'};
  }
  throw badCommand();
}

export function createApi({databasePath, origin, allowLegacyImport, clock=Date.now}) {
  const configuredOrigin = origin ? new URL(origin).origin : null;
  const secure = configuredOrigin?.startsWith('https://') ?? false;
  const local = !configuredOrigin || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(new URL(configuredOrigin).hostname);
  if (!local && !secure) throw new Error('Public account servers require HTTPS.');
  // A legacy save is an arbitrary player-supplied snapshot. Never accept it on a public server.
  const importAllowed = local && (allowLegacyImport ?? true);
  const cookieName = secure ? '__Host-eldholm_session' : 'eldholm_session';
  const accounts = openAccounts(databasePath);
  const limit = makeLimiter();
  function cookie(token, maxAge) {
    return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure?'; Secure':''}`;
  }
  function token(req) {
    return String(req.headers.cookie || '').split(';').map(c=>c.trim()).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1) || '';
  }
  function checkRequest(req) {
    const host = String(req.headers.host || '');
    if (configuredOrigin) {
      if (host.toLowerCase() !== new URL(configuredOrigin).host.toLowerCase()) throw new ApiError(403,'Недопустимый адрес сервера.');
    } else if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)) {
      throw new ApiError(403,'Локальный сервер недоступен по этому адресу.');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const expected = configuredOrigin || 'http://'+host;
      if (req.headers.origin !== expected || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
        throw new ApiError(403,'Недопустимый источник запроса.');
      }
    }
  }
  function migrated(raw, now) {
    if (typeof raw !== 'string') throw new ApiError(400,'Сохранение не распознано.');
    try {
      const game = decodeSave(raw,now);
      game.at = Math.min(game.at,now);
      K.tick(game,now);
      return game;
    } catch { throw new ApiError(400,'Сохранение не распознано. Старый файл оставлен без изменений.'); }
  }
  function gameEnvelope(user, now, command) {
    const response = accounts.game(user.id,now,(serialized,stamp)=>{
      const game = decodeSave(serialized,stamp);
      const tickMessage = K.tick(game,stamp);
      const result = command ? applyGameCommand(game,command,stamp) : {ok:true,message:tickMessage??''};
      return {game,...result};
    });
    return {user,allowLegacyImport:importAllowed,...response};
  }

  async function handleInternal(req,res) {
    checkRequest(req);
    const now = clock();
    const path = new URL(req.url,'http://localhost').pathname;
    const sessionToken = token(req);
    const user = accounts.user(sessionToken,now);
    const ip = req.socket.remoteAddress || 'local';
    if (req.method === 'GET' && path === '/api/session') {
      return json(res,200,user ? gameEnvelope(user,now) : {user:null,allowLegacyImport:importAllowed});
    }
    if (req.method === 'POST' && (path === '/api/register' || path === '/api/login')) {
      limit('auth:'+ip,30,60_000,now);
      const body = await readJson(req);
      if (!keysOnly(body,path==='/api/register'?['username','password','legacySave']:['username','password'])) throw new ApiError(400,'Неизвестные данные регистрации.');
      let key = '?';
      try { key = normalizeUsername(body.username).key; } catch {}
      limit('auth-user:'+key,8,5*60_000,now);
      let authenticated;
      if (path === '/api/register') {
        if (body.legacySave !== undefined && !importAllowed) throw new ApiError(403,'Перенос локального сохранения здесь отключён.');
        const initial = body.legacySave === undefined ? K.initial(now) : migrated(body.legacySave,now);
        authenticated = await accounts.register(body.username,body.password,initial,now);
      } else {
        authenticated = await accounts.login(body.username,body.password);
      }
      accounts.logout(sessionToken);
      const session = accounts.session(authenticated.id,now);
      return json(res,path==='/api/register'?201:200,gameEnvelope(authenticated,now),{'Set-Cookie':cookie(session.token,session.maxAge)});
    }
    if (req.method === 'POST' && path === '/api/logout') {
      const body = await readJson(req);
      if (!keysOnly(body,[])) throw badCommand();
      accounts.logout(sessionToken);
      return json(res,200,{ok:true},{'Set-Cookie':cookie('',0)});
    }
    if (!user) throw new ApiError(401,'Войдите в игру.');
    if (req.method === 'GET' && path === '/api/world') return json(res,200,accounts.world(user.id));
    if (req.method === 'GET' && path === '/api/game') return json(res,200,gameEnvelope(user,now));
    if (req.method === 'POST' && path === '/api/game/action') {
      limit('game:'+user.id,75,60_000,now);
      const body = await readJson(req);
      const response = gameEnvelope(user,clock(),body);
      return json(res,response.ok?200:409,response);
    }
    if (req.method === 'POST' && path === '/api/game/import') {
      if (!importAllowed) throw new ApiError(403,'Импорт сохранений на публичном сервере отключён.');
      const body = await readJson(req);
      if (!keysOnly(body,['legacySave'])) throw badCommand();
      const game = migrated(body.legacySave,clock());
      const response = accounts.game(user.id,clock(),()=>({game,ok:true,message:'Сохранение перенесено в аккаунт.'}));
      return json(res,200,{user,allowLegacyImport:importAllowed,...response});
    }
    throw new ApiError(404,'API не найден.');
  }

  return {
    async handle(req,res) {
      try { await handleInternal(req,res); }
      catch (error) {
        if (res.headersSent || res.destroyed) return;
        if (error instanceof ApiError) return json(res,error.status,{ok:false,message:error.message});
        // Never log credentials, request bodies, cookies or password hashes.
        console.error('Eldholm API internal error:', error?.code || error?.name || 'Error');
        return json(res,500,{ok:false,message:'Ошибка сервера. Попробуйте позже.'});
      }
    },
    close:()=>accounts.close(),
  };
}
