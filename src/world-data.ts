/** Shared strategic map: X/Y range from 0 to 1000. A tile has 100 coordinate units,
 * with the same physical scale as the original 0..100 region. */
export const WORLD_NAME = 'Северные земли';
export const TILE_COORD_SIZE = 100;
export const WORLD_COORD_MAX = 1000;
export const WORLD_TILES = WORLD_COORD_MAX / TILE_COORD_SIZE;
export const TILE_WIDTH = 1536;
export const TILE_HEIGHT = 1024;
export const WORLD_WIDTH = TILE_WIDTH * WORLD_TILES;
export const WORLD_HEIGHT = TILE_HEIGHT * WORLD_TILES;
export interface WorldPoint { x: number; y: number }
export interface WorldTile { tx:number; ty:number }
export const WORLD_TILE_LIST:readonly WorldTile[] = Array.from({length:WORLD_TILES*WORLD_TILES},(_,i)=>({tx:i%WORLD_TILES,ty:Math.floor(i/WORLD_TILES)}));
/** Reflect template coordinates, never the artwork itself. Neighbouring river
 * mouths then meet exactly at shared tile edges, and trees stay upright. */
export function tileLocalPoint(x:number,y:number,tx:number,ty:number):WorldPoint{
  return {x:tx%2?TILE_COORD_SIZE-x:x,y:ty%2?TILE_COORD_SIZE-y:y};
}
export function tileWorldPoint(x:number,y:number,tx:number,ty:number):WorldPoint{
  const p=tileLocalPoint(x,y,tx,ty);
  return {x:tx*TILE_COORD_SIZE+p.x,y:ty*TILE_COORD_SIZE+p.y};
}

/* Curated open land positions, away from rivers, forests, cliffs and mission pins.
   The ordering is stable: the SQLite slot is a permanent assignment, never a browser choice. */
const spawnPairs = [
  [53,54], [65,39], [45,62], [75,60], [40,30], [57,34],
  [34,49], [62,72], [47,45], [73,40], [57,81], [40,80],
  [32,60], [79,52], [64,23], [84,61], [46,24], [58,64],
  [70,54], [37,68], [48,73], [57,45], [67,64], [71,76],
  [84,71], [52,85], [35,86], [13,73], [9,31], [18,82], [7,66],
  [72,15], [79,23], [51,19], [34,21], [29,35], [31,40],
  [44,89], [78,69], [61,57], [50,65],
] as const;
export function tileSpawns(tx:number,ty:number):readonly WorldPoint[]{
  return spawnPairs.map(([x,y])=>tileWorldPoint(x,y,tx,ty));
}
// Append new slots after the original 41; existing SQLite assignments never move.
export const WORLD_SPAWNS: readonly WorldPoint[] = WORLD_TILE_LIST.flatMap(({tx,ty})=>tileSpawns(tx,ty));

export interface NeutralSite extends WorldPoint {
  id: string;
  missionId: number;
  icon: 'camp' | 'mine' | 'fort';
}
const primarySites: readonly NeutralSite[] = [
  { id:'bandit-camp', missionId:0, icon:'camp', x:26, y:47 },
  { id:'abandoned-mine', missionId:1, icon:'mine', x:69, y:27 },
  { id:'exile-fort', missionId:2, icon:'fort', x:28, y:71 },
];
// Additional map entrances to the existing three mission types, not new rewards.
const additionalPairs = [[4,5],[29,5],[50,5],[70,5],[90,5],[10,16],[25,15],[45,15],[66,15],[90,22],[4,33],[30,27],[49,34],[62,34],[90,32],[9,44],[23,39],[40,44],[44,38],[69,45],[90,45],[4,50],[25,54],[48,56],[60,50],[66,56],[74,55],[89,56],[10,64],[23,62],[42,67],[55,67],[63,66],[90,67],[4,78],[36,78],[54,77],[80,78],[96,78],[13,89],[39,89],[60,89],[78,89],[96,89],[20,95],[33,95],[54,95],[74,95]] as const;
const icons = ['camp','fort','camp','mine','camp','fort','mine'] as const;
const missionFor = {camp:0,mine:1,fort:2} as const;
const templateSites: readonly NeutralSite[] = [
  ...primarySites,
  ...additionalPairs.map(([x,y],i)=>{
    const icon=icons[i%icons.length];
    return {id:'frontier-'+i,missionId:missionFor[icon],icon,x,y};
  }),
];

export function tileNeutralSites(tx:number,ty:number):readonly NeutralSite[]{
  return templateSites.map((site,i)=>({
    ...site,...tileWorldPoint(site.x,site.y,tx,ty),
    id:tx===0&&ty===0?site.id:`tile-${tx}-${ty}-${site.id}`,
    // Rotate the same three mission types to vary the distribution by region.
    ...(tx===0&&ty===0?{}:(()=>{
      const icon=icons[(i+tx*3+ty*5)%icons.length];
      return {icon,missionId:missionFor[icon]};
    })()),
  }));
}
export const NEUTRAL_SITES: readonly NeutralSite[] = WORLD_TILE_LIST.flatMap(({tx,ty})=>tileNeutralSites(tx,ty));

export const WORLD_REGIONS = [
  { name:'Снежные хребты', x:25, y:9, kind:'mountain' },
  { name:'Сумрачный лес', x:9, y:44, kind:'forest' },
  { name:'Янтарные равнины', x:57, y:30, kind:'land' },
  { name:'Каменный пояс', x:90, y:14, kind:'mountain' },
  { name:'Лазурное море', x:88, y:90, kind:'water' },
] as const;

export interface WorldPlayer extends WorldPoint {
  slot: number;
  name: string;
  keepLevel: number;
  own: boolean;
}
export interface WorldSnapshot {
  name: string;
  width: number;
  height: number;
  coordinateMax: number;
  capacity: number;
  players: WorldPlayer[];
  ownSlot: number | null;
}
