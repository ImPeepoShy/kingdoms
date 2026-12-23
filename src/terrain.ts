import oak from '../assets/landscape/oak.png';
import birch from '../assets/landscape/birch.png';
import pine from '../assets/landscape/pine.png';
import spruce from '../assets/landscape/spruce.png';
import brush from '../assets/landscape/brush.png';
import rocks from '../assets/landscape/rocks.png';
import wheatWest from '../assets/farm/field.png';
import wheatEast from '../assets/landscape/wheat-east.png';
import stubbleWest from '../assets/landscape/stubble-west.png';
import stubbleEast from '../assets/landscape/stubble-east.png';
import fallowWest from '../assets/landscape/fallow-west.png';
import fallowEast from '../assets/landscape/fallow-east.png';
import { cellPixels, mapHeight, mapWidth, project, vergeWidth, wallSlope } from './projection.ts';
import { Kingdom as K } from './rules.ts';

const trees = [oak, birch, pine, spruce];
const westFields = [wheatWest, stubbleWest, fallowWest];
const eastFields = [wheatEast, stubbleEast, fallowEast];
export const landscapeSprites = [...trees, brush, rocks, ...westFields, ...eastFields];

interface Scenery {
  url: string;
  x: number;
  y: number;
  size: number;
  elevation: number;
}

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function woodlands(): Scenery[] {
  const groves = [
    [38, 114, 156, 140, 11], [260, 134, 157, 125, 12], [497, 119, 170, 142, 14],
    [655, 218, 112, 110, 9], [995, 115, 145, 128, 12], [1220, 130, 170, 144, 14],
    [1488, 151, 185, 157, 16], [153, 318, 153, 118, 13], [395, 285, 116, 95, 8],
    [1229, 306, 147, 104, 13], [1534, 385, 124, 114, 10], [44, 475, 76, 80, 5],
    [1627, 516, 59, 85, 5],
    [-100, 177, 115, 144, 9], [-112, 370, 94, 103, 6], [-22, 590, 118, 94, 5],
    [1771, 202, 119, 144, 10], [1763, 425, 126, 118, 8], [1722, 604, 86, 101, 5],
  ];
  const sample = randomSequence(8151);
  const canopy: Scenery[] = [];
  for (const [cx, cy, rx, ry, count] of groves) {
    // Vary the dominant species from grove to grove.
    const dominant = Math.floor(sample() * trees.length);
    let placed = 0;
    for (let attempt = 0; attempt < count * 5 && placed < count; attempt++) {
      const angle = sample() * Math.PI * 2;
      const radius = Math.sqrt(sample());
      const x = cx + vergeWidth + Math.cos(angle) * radius * rx;
      const y = cy + Math.sin(angle) * radius * ry;
      if (canopy.some(tree => Math.hypot(x - tree.x, (y - tree.y) * 1.25) < 52)) continue;
      const scale = 0.62 + sample() * 0.49;
      const species = sample() < 0.52 ? dominant : Math.floor(sample() * trees.length);
      canopy.push({ x, y, url: trees[species], size: 16 * scale, elevation: 3.8 * scale });
      placed++;
    }
  }

  const understory = [
    [179, 462], [308, 392], [411, 301], [498, 359], [685, 323], [1018, 187], [1059, 255],
    [1134, 461], [1335, 429], [1570, 533], [92, 557], [287, 453], [1150, 362],
    [-98, 566], [-148, 647], [11, 718], [1717, 498], [1815, 557], [1756, 735],
    [-48, 867], [32, 937], [1673, 832], [1758, 980],
  ];
  return [...canopy, ...understory.map(([x, y]) => {
    const scale = 0.65 + sample() * 0.55;
    return { x: x + vergeWidth, y, url: sample() < 0.7 ? brush : rocks,
      size: 16 * scale, elevation: 3.8 * scale };
  })];
}

const farmCellScale = 1.12;

function alongWalls(x: number, y: number) {
  return project(K.cols + (x - K.cols) * farmCellScale, K.rows + (y - K.rows) * farmCellScale);
}

function fields(): Scenery[] {
  const scale = 1.6;
  const west = [[7, 44, 0], [17, 44, 1], [27, 44, 0], [3, 50, 2], [13, 50, 0], [23, 50, 1]];
  const east = [[43, 8, 2], [43, 18, 0], [43, 28, 1], [49, 9, 0], [49, 19, 1], [49, 29, 0]];
  return [
    ...west.map(([x, y, variety]) => ({ ...alongWalls(x, y), url: westFields[variety],
      size: 12 * scale, elevation: scale })),
    ...east.map(([x, y, variety]) => ({ ...alongWalls(x, y), url: eastFields[variety],
      size: 12 * scale, elevation: scale })),
    ...[[-2, 44], [27, 47], [34, 54], [44, 38], [47, 3], [53, 8], [55, 20], [52, 33],
      [48, 41], [30, 52], [4, 55], [55, 26]].map(([x, y], i) => ({
      ...alongWalls(x, y), url: i % 3 === 0 ? rocks : brush, size: 9.6, elevation: 2.28,
    })),
  ];
}

export function createTerrain(ground: HTMLImageElement, source: (url: string) => HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = mapWidth;
  canvas.height = mapHeight;
  const ctx = canvas.getContext('2d')!;
  const scale = Math.max(mapWidth / ground.width, mapHeight / ground.height);
  const width = ground.width * scale;
  const height = ground.height * scale;
  ctx.drawImage(ground, (mapWidth - width) / 2, (mapHeight - height) / 2, width, height);

  // The orthographic camera targets a point above ground. Offset the image
  // so the base and the baked shadow land on the terrain together.
  for (const { url, x, y, size, elevation } of [...woodlands(), ...fields()].sort((a, b) => a.y - b.y)) {
    const pixels = size * cellPixels;
    const rise = elevation * cellPixels * Math.sqrt(1 - wallSlope ** 2);
    ctx.drawImage(source(url), x - pixels / 2, y - pixels / 2 - rise, pixels, pixels);
  }
  return canvas;
}
