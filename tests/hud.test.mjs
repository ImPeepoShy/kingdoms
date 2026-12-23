import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {hudIcon,hudMenu,HUD_MENU,HUD_RESOURCES} from '../src/hud-art.ts';
import {Kingdom as K} from '../src/rules.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('illustrated HUD preserves every navigation action and the existing resource order',()=>{
  assert.deepEqual(HUD_MENU.map(m=>m.id),['home','world','build','hero','army','trips','quests']);
  assert.deepEqual(HUD_RESOURCES,['wood','stone','grain','gold']);
  assert.equal(HUD_RESOURCES.length,K.resources.length);
  const menu=hudMenu();
  for(const entry of HUD_MENU){
    assert.ok(menu.includes('data-open="'+entry.id+'"'));
    assert.ok(menu.includes(hudIcon(entry.icon)));
    assert.ok(menu.includes(entry.label));
  }
  assert.ok(menu.includes('hud-keep-tier'));
  assert.ok(menu.includes('hud-quest-dot'));
  for(const name of [...HUD_RESOURCES,...HUD_MENU.map(m=>m.icon),'crest','help','account']){
    const svg=hudIcon(name);
    assert.ok(svg.startsWith('<svg'));
    assert.ok(svg.includes('viewBox="0 0 64 64"'));
    assert.ok(svg.includes('aria-hidden="true"'));
    assert.ok(svg.endsWith('</svg>'));
  }
});
test('new HUD keeps all live hooks and building placement controls, leaving dialog content in the old workflow',()=>{
  const html=read('index.html'),main=read('src/main.ts'),css=read('src/hud.css');
  for(const id of ['profile','level','xp','stocks','account-menu','account-name','hint','hint-status','hint-task','confirm','cancel','status','placing']){
    assert.ok(html.includes('id="'+id+'"'),id);
  }
  assert.match(html,/<nav class="hud-nav hud-frame" aria-label="Игровое меню">/);
  assert.match(html,/<dialog><button class="close"/);
  assert.match(main,/hudMenu\(\)/);
  assert.match(main,/hudIcon\(HUD_RESOURCES\[i\]\)/);
  assert.match(main,/K\.rates\(s\)/);
  assert.match(main,/hud-quest-dot/);
  assert.match(main,/aria-current/);
  assert.match(main,/barracksPanel\(/);
  assert.match(css,/\.world-view #game-shell \.hud-nav/);
  assert.match(css,/url\('\.\.\/assets\/hud-frame\.svg'\)/);
  assert.match(css,/@media\(max-width:765px\)/);
  assert.doesNotMatch(css,/dialog\s*\{/);
});
