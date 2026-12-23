import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { spriteFrame } from '../src/sprite-frame.ts';

const dir = new URL('../assets/castle/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('building-details.json', dir), 'utf8'));
const assets = {
  lumber: 'lumber-I-4x4', quarry: 'quarry-I-4x4', farm: 'farm-I-4x4',
  barracks: 'barracks-I-4x4', house: 'house-I-4x4',
  'keep-I': 'keep-nordic-I-12x12', 'keep-II': 'keep-nordic-II-12x12',
};
const png = name => readFileSync(new URL(name + '.png', dir));

test('every game building and both keep levels have genuine high-density detail and separate shadow textures', () => {
  assert.deepEqual(Object.keys(manifest).sort(), Object.keys(assets).sort());
  for (const [key, file] of Object.entries(assets)) {
    const crop = manifest[key];
    const detail = png(file + '-hi');
    const shadow = png(file + '-shadow');
    const original = png(file);
    const keep = key.startsWith('keep');
    assert.equal(detail.readUInt32BE(16), crop.pixelWidth);
    assert.equal(detail.readUInt32BE(20), crop.pixelHeight);
    assert.equal(detail[25], 6, 'high-res image must retain RGBA');
    assert.equal(shadow[25], 6, 'shadow must retain RGBA');
    assert.equal(shadow.readUInt32BE(16), original.readUInt32BE(16));
    assert.ok(crop.pixelsPerSpan >= original.readUInt32BE(16) * 4);
    assert.ok(crop.pixelsPerSpan / (keep ? 38 : 9) >= 150);
    assert.ok(crop.pixelWidth <= 4096 && crop.pixelHeight <= 4096);
    assert.ok(crop.left >= 0 && crop.top >= 0);
    assert.ok(crop.left + crop.width <= 1.001 && crop.top + crop.height <= 1.001);
  }
});

test('cropped building geometry lands on the same plot as the uncropped sprite at every zoom', () => {
  for (const [key, crop] of Object.entries(manifest)) {
    const keep = key.startsWith('keep');
    const span = keep ? 38 : 9, elevation = keep ? 5.5 : 1.7;
    for (const zoom of [0.8, 1, 1.5, 2.4]) {
      const base = spriteFrame(span, elevation, zoom);
      const frame = spriteFrame(span, elevation, zoom, crop);
      assert.ok(Math.abs(crop.left * base.width + frame.originX * frame.width - base.originX * base.width) < 1e-8);
      assert.ok(Math.abs(crop.top * base.height + frame.originY * frame.height - base.originY * base.height) < 1e-8);
      assert.ok(Math.abs(frame.width - base.width * crop.width) < 1e-8);
      assert.ok(Math.abs(frame.height - base.height * crop.height) < 1e-8);
    }
  }
});
