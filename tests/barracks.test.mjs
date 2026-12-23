import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { Kingdom as K } from '../src/rules.ts';
import { barracksPanel, recruitmentLimit, recruitBatch } from '../src/barracks.ts';

const now = 1760000000000;
const icon = '<i aria-hidden="true"></i>';

test('unit portraits are a 3:2 sheet of two original portrait cards', () => {
  const image = readFileSync(new URL('../assets/unit-portraits-fantasy.png', import.meta.url));
  assert.equal(image.readUInt32BE(16), 1536);
  assert.equal(image.readUInt32BE(20), 1024);
});

test('barracks cards render both existing unit types and the selected unit stats', () => {
  const s = K.initial(now);
  const html = barracksPanel(s,4,1,1,'/assets/unit-portraits-fantasy.png',icon,icon);
  assert.match(html,/barracks-emblem/);
  assert.match(html,/unit-spear/);
  assert.match(html,/unit-shield/);
  assert.match(html,/data-unit-select="0" aria-pressed="false"/);
  assert.match(html,/data-unit-select="1" aria-pressed="true"/);
  assert.match(html,/--unit-position:0%/);
  assert.match(html,/--unit-position:100%/);
  assert.match(html,/Копейщик/);
  assert.match(html,/Щитоносец/);
  assert.match(html,/data-recruit-batch="1"/);
  assert.match(html,/Нанять воина/);
  assert.match(html,/data-move="4"/);
});

test('batch hiring preserves army capacity, per-unit gold, and counters', () => {
  const s=K.initial(now);
  const available=K.capacity(s)-K.troopCount(s);
  assert.equal(recruitmentLimit(s,0,4),available);
  assert.equal(recruitBatch(s,0,4,99,now),available);
  assert.equal(K.troopCount(s),K.capacity(s));
  assert.equal(s.stock[3],100-available*K.units[0].gold);
  assert.equal(s.hired,available);
  assert.equal(recruitmentLimit(s,1,4),0);
  assert.match(barracksPanel(s,4,1,3,'/portraits.png',icon,icon),/data-recruit-batch="1" disabled/);
});

test('quantity respects gold, invalid barracks, and grain restrictions', () => {
  const s=K.initial(now);
  s.sites.push({type:4,x:0,y:0});s.levels.push(1);
  s.stock[3]=45;
  assert.equal(recruitmentLimit(s,1,4),2);
  assert.equal(recruitBatch(s,1,4,4,now),2);
  assert.equal(s.stock[3],5);
  assert.equal(s.army[1],3);
  assert.equal(s.hired,2);
  assert.equal(recruitBatch(s,0,2,1,now),0);
  s.stock[3]=100;s.stock[2]=0;
  assert.equal(recruitmentLimit(s,0,4),0);
  assert.equal(recruitBatch(s,0,4,1,now),0);
});
