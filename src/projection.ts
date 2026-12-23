import { Kingdom as K } from './rules.ts';

export const mapHeight = 1672;
export const fortressSize = 1672;
export const vergeWidth = 216;
export const mapWidth = fortressSize + 2 * vergeWidth;
export const wallSlope = 0.66;

// Retain the courtyard coordinates used by the original terrain and outer fields.
const artworkScale = fortressSize / 1254;
const origin = { x: vergeWidth + 627 * artworkScale, y: 371 * artworkScale };
const halfWidth = 332 * artworkScale / K.cols;
const halfHeight = halfWidth * wallSlope;
export const cellPixels = halfWidth * Math.SQRT2;
const across = { x: halfWidth, y: halfHeight };
const down = { x: -halfWidth, y: halfHeight };

export function project(x: number, y: number) {
  return { x: origin.x + across.x * x + down.x * y, y: origin.y + across.y * x + down.y * y };
}

export function unproject(x: number, y: number) {
  const dx = x - origin.x;
  const dy = y - origin.y;
  const determinant = across.x * down.y - across.y * down.x;
  return { x: (dx * down.y - dy * down.x) / determinant, y: (across.x * dy - across.y * dx) / determinant };
}

export function footprint(x: number, y: number, width: number) {
  return [project(x, y), project(x + width, y), project(x + width, y + width), project(x, y + width)];
}
