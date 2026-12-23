import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { Kingdom as K } from '../src/rules.ts';
import { decodeSave } from '../src/saves.ts';
import { project, unproject } from '../src/projection.ts';

const now = 1760000000000;

test('v1 save upgrades to v4 and keeps progress under the new level limits', () => {
  const { sites: _, ...initial } = K.initial(now);
  const legacy = { ...initial, version: 1, troops:4, levels: [2, 1, 1, 2, 1], xp: 30, wins: [1, 0, 0], quest: 2 };
  const restored = decodeSave(JSON.stringify(legacy), now);
  assert.equal(restored.version, 4);
  assert.deepEqual(restored.levels, [1, 1, 1, 2, 1]);
  assert.deepEqual(restored.stock, legacy.stock);
  assert.deepEqual(restored.wins, legacy.wins);
  assert.equal(restored.xp, legacy.xp);
  assert.equal(restored.quest, legacy.quest);
  assert.equal(restored.sites.length, 5);
  assert.equal(K.rates(restored)[0], 12);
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

test('v2 plots are spread and adjusted around the larger castle', () => {
  const old = {
    ...K.initial(now),
    version: 2,
    troops: 4,
    levels: [2, 1, 1, 2, 1, 3],
    sites: [[5, 8], [19, 1], [13, 9], [5, 1], [21, 8], [1, 8]]
      .map(([x, y], id) => ({ type: id === 5 ? 0 : id, x, y })),
  };
  const restored = decodeSave(JSON.stringify(old), now);
  assert.equal(restored.version, 4);
  assert.deepEqual(restored.levels, [1, 1, 1, 2, 1, 1]);
  assert.deepEqual(restored.stock, old.stock);
  assert.deepEqual(restored.sites.map(({ type }) => type), old.sites.map(({ type }) => type));
  assert.ok(restored.sites[0].y > old.sites[0].y);
  assert.equal(K.rates(restored)[0], 24);
  assert.ok(restored.sites.every((plot, id) => K.blocked(restored, { ...plot, id }) === ''));
});

test('v4 save preserves every building and can still build and move', () => {
  const state = K.initial(now);
  state.levels[3] = 2;
  assert.ok(K.place(state, { id: null, type: 0, x: 0, y: 5 }, now));
  assert.ok(K.place(state, { id: 5, type: 0, x: 1, y: 6 }, now));
  assert.deepEqual(state.stock, [185, 150, 160, 90]);
  const restored = decodeSave(JSON.stringify(state), now);
  assert.deepEqual(restored, state);
  assert.equal(K.rates(restored)[0], 24);
  assert.equal(K.place(restored, { id: null, type: 2, x: 1, y: 6 }, now), false);
  assert.equal(K.place(restored, { id: 5, type: 0, x: -1, y: 4 }, now), false);
  assert.deepEqual(restored, state);
});

test('invalid layouts are refused before replacing a save', () => {
  const state = K.initial(now);
  state.sites[0] = { ...state.sites[3], type: 0 };
  assert.throws(() => decodeSave(JSON.stringify(state), now), /пересекаются/);
});

test('v3 migration preserves cash, troops and unhindered sites around the larger keep', () => {
  const legacy={
    ...K.initial(now), version:3, troops:7, levels:[4,3,2,9,6],
    sites:[[5,15],[20,7],[13,20],[8,7],[19,16]].map(([x,y],type)=>({type,x,y})),
  };
  const restored=decodeSave(JSON.stringify(legacy),now);
  assert.deepEqual(restored.army,[7,0]);
  assert.deepEqual(restored.levels,[1,1,1,2,1]);
  assert.deepEqual(restored.stock,legacy.stock);
  assert.deepEqual(restored.sites[1],legacy.sites[1]);
  assert.ok(restored.sites.every((plot,id)=>K.blocked(restored,{...plot,id})===''));
});

test('an overflow building can be placed again without paying its price', () => {
  const state=K.initial(now);
  state.stock=[0,0,0,0];
  state.storedBuildings[5]=1;
  assert.ok(K.place(state,{id:null,type:5,x:1,y:6},now));
  assert.equal(state.storedBuildings[5],0);
  assert.deepEqual(state.stock,[0,0,0,0]);
  assert.equal(K.place(state,{id:null,type:5,x:1,y:11},now),false);
});

test('only the castle can be upgraded and there are two levels', () => {
  const state=K.initial(now);
  assert.equal(K.act(state,'upgrade',4,now),undefined);
  assert.equal(K.act(state,'upgrade',0,now),undefined);
  assert.equal(K.act(state,'upgrade',3,now),'Замок улучшен до II уровня');
  assert.equal(K.act(state,'upgrade',3,now),undefined);
  assert.deepEqual(state.levels,[1,1,1,2,1]);
  assert.equal(K.size(3),12);
});

test('both units hire at a barracks for gold and consume grain over time', () => {
  const state=K.initial(now);
  assert.equal(K.act(state,'hire',0,now,0),'Найм доступен в казармах');
  assert.equal(K.act(state,'hire',0,now,4),'Копейщик вступил в отряд');
  assert.equal(K.act(state,'hire',1,now,4),'Щитоносец вступил в отряд');
  assert.deepEqual(state.army,[4,2]);
  assert.deepEqual(state.stock,[240,180,160,68]);
  assert.equal(K.unitSum(state,'attack'),36);
  assert.equal(K.unitSum(state,'defense'),30);
  assert.equal(K.unitSum(state,'food'),14);
  K.tick(state,now+60000);
  assert.equal(state.stock[2],161);
  assert.deepEqual(decodeSave(JSON.stringify(state),now),state);
  state.army=[0,10];
  assert.equal(K.act(state,'hire',0,now+60000,4),'Отряд укомплектован');
  K.tick(state,now+24*60000);
  assert.equal(state.stock[2],0);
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
