import { Kingdom as K, type GameState, type Plot, type SavedGame } from './rules.ts';

export const saveKey = 'eldholm.v1';
export const legacyBackupKey = 'eldholm.before-v4';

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

function isPlot(value: unknown, rows: number, version: number): value is Plot {
  const size=version===4?K.size:K.legacySize;
  return isRecord(value) && integer(value.type, 0, version===4?K.buildings.length-1:4) &&
    integer(value.x, 0, K.cols - size(value.type)) && integer(value.y, 0, rows - size(value.type));
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== 4)) return false;
  const { sites, levels, stock, at, troops, hired, xp, level, wins, quest, trip, report } = value;
  if (!nonnegative(at) || !arrayOf(stock, K.resources.length, nonnegative) ||
      ![hired, xp].every(n => integer(n)) || !integer(level, 1) ||
      !arrayOf(wins, K.missions.length, n => integer(n)) ||
      !integer(quest, 0, K.quests.length)) return false;
  const isMission = (id: unknown) => integer(id, 0, K.missions.length - 1);
  if (report !== null && !isMission(report)) return false;
  if (trip !== null && (!isRecord(trip) || !isMission(trip.id) || !nonnegative(trip.end))) return false;
  const isLevel = (n: unknown) => integer(n, 1, 10);
  if (value.version !== 4 && !integer(troops)) return false;
  if (value.version === 1) return arrayOf(levels, 5, isLevel);
  const rows = value.version === 2 ? K.legacyRows : K.rows;
  if (!Array.isArray(sites) || sites.length < 5 || !sites.every(site => isPlot(site, rows, value.version as number)) ||
      !sites.slice(0,5).every((site,id)=>site.type===id) || !sites.slice(5).every(site=>site.type!==3) ||
      !arrayOf(levels, sites.length, isLevel)) return false;
  if (value.version!==4) return true;
  return arrayOf(value.army,K.units.length,n=>integer(n)) &&
    arrayOf(value.storedBuildings,K.buildings.length,n=>integer(n)) &&
    (value.storedBuildings as number[])[3]===0 &&
    (levels as number[]).every((n,id)=>n===1 || (sites[id].type===3 && n===2));
}

export function decodeSave(text: string, now: number): GameState {
  const data: unknown = JSON.parse(text);
  if (!isSavedGame(data)) throw new Error('Сохранение не распознано');
  const rows = data.version === 2 ? K.legacyRows : K.rows;
  const plotSize=data.version===4?K.size:K.legacySize;
  if (data.version !== 1 && data.sites.some((plot, id) => K.blocked(data, { ...plot, id }, rows, plotSize))) {
    throw new Error('В сохранении пересекаются постройки');
  }
  return K.restore(data, now);
}
