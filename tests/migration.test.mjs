import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { Kingdom as K } from '../src/rules.ts';
import { decodeSave } from '../src/saves.ts';
import { project, unproject } from '../src/projection.ts';

const now = 1760000000000;

test('v1 save upgrades to v3 and keeps progress', () => {
  const { sites: _, ...initial } = K.initial(now);
  const legacy = { ...initial, version: 1, levels: [2, 1, 1, 2, 1], xp: 30, wins: [1, 0, 0], quest: 2 };
  const restored = decodeSave(JSON.stringify(legacy), now);
  assert.equal(restored.version, 3);
  assert.deepEqual(restored.levels, legacy.levels);
  assert.deepEqual(restored.stock, legacy.stock);
  assert.deepEqual(restored.wins, legacy.wins);
  assert.equal(restored.xp, legacy.xp);
  assert.equal(restored.quest, legacy.quest);
  assert.equal(restored.sites.length, 5);
  assert.equal(K.rates(restored)[0], 24);
});

test('opening the legacy file exports its original browser save', async () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const bridge = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(bridge);
  const saved = JSON.stringify(K.initial(now));
  const elements = new Map(['file-launch', 'file-save-note', 'export-legacy'].map(id => [id, { hidden: true }]));
  let exported;
  const link = { clicked: false, click() { this.clicked = true; } };
  runInNewContext(bridge, {
    location: { protocol: 'file:' },
    document: {
      getElementById: id => elements.get(id),
      createElement: () => link,
    },
    localStorage: { getItem: key => key === 'eldholm.v1' ? saved : null },
    URL: { createObjectURL(blob) { exported = blob; return 'blob:fixture'; } },
    Blob,
    setTimeout() {},
  });
  assert.equal(elements.get('file-launch').hidden, false);
  const exportButton = elements.get('export-legacy');
  assert.equal(exportButton.hidden, false);
  exportButton.onclick();
  assert.equal(link.download, 'eldholm-save.json');
  assert.equal(link.clicked, true);
  assert.equal(await exported.text(), saved);
});

test('v2 plots are spread along the expanded grid without changing levels or income', () => {
  const old = {
    ...K.initial(now),
    version: 2,
    levels: [2, 1, 1, 2, 1, 3],
    sites: [[5, 8], [19, 1], [13, 9], [5, 1], [21, 8], [1, 8]]
      .map(([x, y], id) => ({ type: id === 5 ? 0 : id, x, y })),
  };
  const restored = decodeSave(JSON.stringify(old), now);
  assert.equal(restored.version, 3);
  assert.deepEqual(restored.levels, old.levels);
  assert.deepEqual(restored.stock, old.stock);
  assert.deepEqual(restored.sites.map(({ x, type }) => [x, type]), old.sites.map(({ x, type }) => [x, type]));
  assert.ok(restored.sites[0].y > old.sites[0].y);
  assert.equal(K.rates(restored)[0], 60);
  assert.ok(restored.sites.every((plot, id) => K.blocked(restored, { ...plot, id }) === ''));
});

test('v3 save preserves every building and can still build and move', () => {
  const state = K.initial(now);
  state.levels[3] = 2;
  assert.ok(K.place(state, { id: null, type: 0, x: 13, y: 3 }, now));
  assert.ok(K.place(state, { id: 5, type: 0, x: 14, y: 4 }, now));
  assert.deepEqual(state.stock, [185, 150, 160, 90]);
  const restored = decodeSave(JSON.stringify(state), now);
  assert.deepEqual(restored, state);
  assert.equal(K.rates(restored)[0], 24);
  assert.equal(K.place(restored, { id: null, type: 2, x: 14, y: 4 }, now), false);
  assert.equal(K.place(restored, { id: 5, type: 0, x: -1, y: 4 }, now), false);
  assert.deepEqual(restored, state);
});

test('invalid layouts are refused before replacing a save', () => {
  const state = K.initial(now);
  state.sites[0] = { ...state.sites[3], type: 0 };
  assert.throws(() => decodeSave(JSON.stringify(state), now), /пересекаются/);
});

test('pixel coordinates map back to the same grid cells', () => {
  assert.equal(K.cols, K.rows);
  const origin = project(0, 0);
  const across = project(1, 0);
  const down = project(0, 1);
  assert.ok(Math.abs((across.x - origin.x) + (down.x - origin.x)) < 1e-10);
  assert.ok(Math.abs(across.y - down.y) < 1e-10);
  for (let x = 0; x <= K.cols; x++) {
    for (let y = 0; y <= K.rows; y++) {
      const pixel = project(x, y);
      const cell = unproject(pixel.x, pixel.y);
      assert.ok(Math.abs(cell.x - x) < 1e-10);
      assert.ok(Math.abs(cell.y - y) < 1e-10);
    }
  }
});
