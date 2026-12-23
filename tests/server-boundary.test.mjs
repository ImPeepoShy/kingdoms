import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('client uses login gate and sends commands rather than mutating the authoritative kingdom',()=>{
  const html=read('index.html');
  assert.match(html,/<section id="auth-shell"[^>]*hidden/);
  assert.match(html,/<div id="game-shell" hidden>/);
  assert.match(html,/src="\/src\/boot.ts"/);
  assert.match(html,/id="auth-password"[^>]*type="password"/);
  const boot=read('src/boot.ts'),main=read('src/main.ts'),castle=read('src/castle.ts');
  assert.match(boot,/sessionInfo\(\)/);
  assert.match(boot,/await import\('\.\/main\.ts'\)/);
  assert.match(boot,/localStorage\.getItem\(saveKey\)/);
  assert.doesNotMatch(main,/localStorage\.setItem|K\.(?:act|tick|place)\(/);
  assert.match(main,/sendGameCommand\(action\)/);
  assert.doesNotMatch(castle,/K\.place\(/);
  assert.match(castle,/await this\.controls\.place\(plan\)/);
  assert.match(read('.gitignore'),/\.data\//);
  assert.match(read('vite.config.ts'),/\*\*\/\.data\/\*\*/);
});
