import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

const parent=realpathSync(tmpdir());
const folder=mkdtempSync(join(parent,'eldholm-production-smoke-'));
const reserve=createServer();
await new Promise(resolve=>reserve.listen(0,'127.0.0.1',resolve));
const port=String(reserve.address().port);
await new Promise(resolve=>reserve.close(resolve));
const origin='http://127.0.0.1:'+port;
const proc=spawn(process.execPath,['server/index.mjs'],{
  cwd:process.cwd(),windowsHide:true,stdio:['ignore','pipe','pipe'],
  env:{...process.env,PORT:port,ELDHOLM_ORIGIN:origin,ELDHOLM_DATABASE_PATH:join(folder,'smoke.sqlite')}
});
let output='';
proc.stdout.on('data',d=>output+=d);
proc.stderr.on('data',d=>output+=d);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function getReady(){
  const deadline=Date.now()+15000;
  while(Date.now()<deadline){
    if(proc.exitCode!==null)throw new Error('Production server exited: '+output);
    try {const response=await fetch(origin+'/',{signal:AbortSignal.timeout(1000)});if(response.ok)return response;}catch{}
    await wait(200);
  }
  throw new Error('Production server did not start: '+output);
}
try {
  const page=await getReady();
  const html=await page.text();
  assert.match(html,/id="auth-shell"/);
  assert.match(html,/id="game-shell" hidden/);
  const js=html.match(/<script[^>]+src="([^"]+\.js)"[^>]*>/);
  assert.ok(js,'Production entry script should exist');
  const jsResponse=await fetch(new URL(js[1],origin+'/'));
  assert.equal(jsResponse.status,200);
  const initial=await (await fetch(origin+'/api/session')).json();
  assert.equal(initial.user,null);
  const register=await fetch(origin+'/api/register',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username:'SmokeTest',password:'SmokeTestOnly-2026!'})});
  assert.equal(register.status,201);
  const cookie=register.headers.get('set-cookie').split(';')[0];
  const state=await register.json();
  assert.equal(state.user.username,'SmokeTest');
  const worldResponse=await fetch(origin+'/api/world',{headers:{Cookie:cookie}});
  assert.equal(worldResponse.status,200);
  const world=await worldResponse.json();
  assert.equal(world.players.length,1);
  assert.equal(world.players[0].name,'SmokeTest');
  assert.equal(world.players[0].own,true);
  assert.equal(world.ownSlot,world.players[0].slot);
  const action=await fetch(origin+'/api/game/action',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({kind:'recruit',unitId:0,siteId:4,count:1})});
  assert.equal(action.status,200);
  assert.equal((await action.json()).game.army[0],4);
  const forbidden=await fetch(origin+'/.data/eldholm.sqlite',{method:'HEAD'});
  assert.equal(forbidden.status,404);
  const logout=await fetch(origin+'/api/logout',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},body:'{}'});
  assert.equal(logout.status,200);
  assert.equal((await fetch(origin+'/api/game',{headers:{Cookie:cookie}})).status,401);
  console.log('Production smoke: login page, JS bundle, register, world map, server hire, logout, DB protection all passed.');
} finally {
  if(proc.exitCode===null){proc.kill();await Promise.race([new Promise(resolve=>proc.once('exit',resolve)),wait(5000)]);}
  if(proc.exitCode!==null && dirname(folder)===parent && basename(folder).startsWith('eldholm-production-smoke-')) rmSync(folder,{recursive:true,force:true});
}
