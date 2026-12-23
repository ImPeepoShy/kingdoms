import { cellPixels, wallSlope } from './projection.ts';

/** Crop rectangle, normalized against the original orthographic camera square. */
export interface SpriteCrop {
  left: number;
  top: number;
  width: number;
  height: number;
}
export const fullSpriteCrop: SpriteCrop = { left: 0, top: 0, width: 1, height: 1 };

/** A cropped render keeps exactly the original world-space camera and ground anchor. */
export function spriteFrame(span: number, elevation: number, scale = 1, crop = fullSpriteCrop) {
  const size = span * cellPixels * scale;
  const baseline = 0.5 + elevation * Math.sqrt(1 - wallSlope ** 2) / span;
  return {
    originX: (0.5 - crop.left) / crop.width,
    originY: (baseline - crop.top) / crop.height,
    width: size * crop.width,
    height: size * crop.height,
  };
}
