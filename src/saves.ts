import { Kingdom as K, type GameState, type Plot, type SavedGame } from './rules.ts';

export const saveKey = 'eldholm.v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nonnegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
  return nonnegative(value) && Number.isSafeInteger(value) && value >= min && value <= max;
}

function arrayOf(value: unknown, count: number, valid: (item: unknown) => boolean): value is unknown[] {
  return Array.isArray(value) && value.length === count && value.every(valid);
}

function isPlot(value: unknown, rows: number): value is Plot {
  return isRecord(value) && integer(value.type, 0, K.buildings.length - 1) &&
    integer(value.x, 0, K.cols - K.size(value.type)) && integer(value.y, 0, rows - K.size(value.type));
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2 && value.version !== 3)) return false;
  const { sites, levels, stock, at, troops, hired, xp, level, wins, quest, trip, report } = value;
  if (!nonnegative(at) || !arrayOf(stock, K.resources.length, nonnegative) ||
      ![troops, hired, xp].every(n => integer(n)) || !integer(level, 1) ||
      !arrayOf(wins, K.missions.length, n => integer(n)) ||
      !integer(quest, 0, K.quests.length)) return false;
  const isMission = (id: unknown) => integer(id, 0, K.missions.length - 1);
  if (report !== null && !isMission(report)) return false;
  if (trip !== null && (!isRecord(trip) || !isMission(trip.id) || !nonnegative(trip.end))) return false;
  const isLevel = (n: unknown) => integer(n, 1, 10);
  if (value.version === 1) return arrayOf(levels, K.buildings.length, isLevel);
  const rows = value.version === 2 ? K.legacyRows : K.rows;
  return Array.isArray(sites) && sites.length >= K.buildings.length && sites.every(site => isPlot(site, rows)) &&
    sites.slice(0, K.buildings.length).every((site, id) => site.type === id) &&
    sites.slice(K.buildings.length).every(site => site.type !== 3) &&
    arrayOf(levels, sites.length, isLevel);
}

export function decodeSave(text: string, now: number): GameState {
  const data: unknown = JSON.parse(text);
  if (!isSavedGame(data)) throw new Error('Сохранение не распознано');
  const rows = data.version === 2 ? K.legacyRows : K.rows;
  if (data.version !== 1 && data.sites.some((plot, id) => K.blocked(data, { ...plot, id }, rows))) {
    throw new Error('В сохранении пересекаются постройки');
  }
  return K.restore(data, now);
}
