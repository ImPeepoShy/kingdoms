import type { GameState, Placement } from './rules.ts';
import { WORLD_WIDTH,WORLD_HEIGHT,WORLD_COORD_MAX,type WorldSnapshot } from './world-data.ts';

export interface AccountUser { id: string; username: string }
export interface GameSnapshot {
  user: AccountUser;
  game: GameState;
  revision: number;
  allowLegacyImport: boolean;
  ok: boolean;
  message?: string;
  hired?: number;
}
export interface LoggedOut { user: null; allowLegacyImport: boolean }
export type GameCommand =
  | { kind: 'place'; plan: Placement }
  | { kind: 'recruit'; unitId: number; siteId: number; count: number }
  | { kind: 'act'; action: 'upgrade' | 'go' | 'claim'; id: number };

export class AccountError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

let initial: GameSnapshot | null = null;
export function setInitialAccount(snapshot: GameSnapshot) { initial = snapshot; }
export function getInitialAccount(): GameSnapshot {
  if (!initial) throw new AccountError(401,'Войдите в игру.');
  return initial;
}

async function request(path: string, body?: unknown, allowGameConflict = false): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      ...(body === undefined ? {} : { headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) }),
    });
  } catch {
    throw new AccountError(0,'Не удалось связаться с сервером игры.');
  }
  let payload: any;
  try { payload = await response.json(); }
  catch { throw new AccountError(response.status,'Сервер игры не ответил корректно.'); }
  if (!response.ok && !(allowGameConflict && response.status === 409 && payload?.game)) {
    throw new AccountError(response.status, typeof payload?.message === 'string' ? payload.message : 'Ошибка сервера.');
  }
  return payload;
}

function readSnapshot(value: unknown): GameSnapshot {
  const snapshot = value as GameSnapshot;
  if (!snapshot?.user || typeof snapshot.user.id !== 'string' || typeof snapshot.user.username !== 'string' ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || snapshot.game?.version !== 4 ||
      !Array.isArray(snapshot.game.sites) || !Array.isArray(snapshot.game.stock) || typeof snapshot.ok !== 'boolean') {
    throw new AccountError(500,'Сервер вернул некорректное состояние игры.');
  }
  return snapshot;
}

export async function sessionInfo(): Promise<GameSnapshot | LoggedOut> {
  const payload = await request('/api/session') as GameSnapshot | LoggedOut;
  return payload?.user === null ? {user:null,allowLegacyImport:payload.allowLegacyImport===true} : readSnapshot(payload);
}

export async function signIn(username: string, password: string): Promise<GameSnapshot> {
  return readSnapshot(await request('/api/login',{username,password}));
}
export async function signUp(username: string, password: string, legacySave?: string): Promise<GameSnapshot> {
  return readSnapshot(await request('/api/register',{username,password,...(legacySave===undefined?{}:{legacySave})}));
}
export async function gameState(): Promise<GameSnapshot> {
  return readSnapshot(await request('/api/game'));
}
export async function sendGameCommand(command: GameCommand): Promise<GameSnapshot> {
  return readSnapshot(await request('/api/game/action',command,true));
}
export async function importGame(legacySave: string): Promise<GameSnapshot> {
  return readSnapshot(await request('/api/game/import',{legacySave}));
}
export async function worldState(): Promise<WorldSnapshot> {
  const snapshot = await request('/api/world') as WorldSnapshot;
  if (!snapshot || snapshot.width!==WORLD_WIDTH || snapshot.height!==WORLD_HEIGHT || snapshot.coordinateMax!==WORLD_COORD_MAX ||
      !Number.isSafeInteger(snapshot.capacity) || !Array.isArray(snapshot.players) ||
      !snapshot.players.every(p=>Number.isSafeInteger(p.slot) && typeof p.name==='string' && typeof p.own==='boolean' &&
        Number.isFinite(p.x) && p.x>=0 && p.x<=WORLD_COORD_MAX && Number.isFinite(p.y) && p.y>=0 && p.y<=WORLD_COORD_MAX &&
        (p.keepLevel===1||p.keepLevel===2))) throw new AccountError(500,'Сервер вернул некорректную карту.');
  return snapshot;
}
export async function signOut(): Promise<void> {
  await request('/api/logout',{});
}
