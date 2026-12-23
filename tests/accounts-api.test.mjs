import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename, dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApi } from '../server/api.mjs';
import { openAccounts } from '../server/accounts.mjs';
import { Kingdom as K } from '../src/rules.ts';

const password='OnlyForTests-2026!';
const fixed=1760000000000;

async function harness(options={}) {
  let now=fixed;
  const api=createApi({databasePath:':memory:',clock:()=>now,...options});
  const server=createServer((req,res)=>api.handle(req,res));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  async function request(path,{method='GET',body,cookie,overrides={}}={}) {
    const headers={...(body!==undefined?{'Content-Type':'application/json','Origin':origin}:{}),...(cookie?{Cookie:cookie}:{}),...overrides};
    const res=await fetch(origin+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'manual'});
    return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0],setCookie:res.headers.get('set-cookie')};
  }
  return {request,advance:ms=>{now+=ms},async close(){await new Promise(r=>server.close(r));api.close();}};
}

test('registration, authentication, sessions and cryptographic persistence', async () => {
  const parent=realpathSync(tmpdir());
  const dir=mkdtempSync(join(parent,'eldholm-auth-test-'));
  const file=join(dir,'accounts.sqlite');
  const db=openAccounts(file);
  let alice,session;
  try {
    alice=await db.register('Warrior_1',password,K.initial(fixed),fixed);
    session=db.session(alice.id,fixed);
    assert.deepEqual(db.user(session.token,fixed),alice);
    assert.equal(db.user(session.token,fixed+15*86400000),null);
    db.close();
    const raw=new DatabaseSync(file);
    const row=raw.prepare('SELECT password_hash FROM users WHERE id=?').get(alice.id);
    assert.match(row.password_hash,/^scrypt\$/);
    assert.ok(!row.password_hash.includes(password));
    const saved=raw.prepare('SELECT token_hash FROM sessions').get();
    assert.equal(saved.token_hash.length,64);
    assert.notEqual(saved.token_hash,session.token);
    raw.close();
    const reopened=openAccounts(file);
    try {
      assert.deepEqual(await reopened.login('warrior_1',password),alice);
      await assert.rejects(reopened.login('Warrior_1','incorrect'),e=>e.status===401);
      assert.deepEqual(reopened.user(session.token,fixed),alice);
      reopened.logout(session.token);
      assert.equal(reopened.user(session.token,fixed),null);
    } finally {reopened.close();}
  } finally {
    db.close();
    if(dirname(dir)===parent && basename(dir).startsWith('eldholm-auth-test-')) rmSync(dir,{recursive:true,force:true});
  }
});

test('server auth isolates kingdoms and refuses forged snapshots and cross-origin requests', async () => {
  const h=await harness();
  try {
    const initial=await h.request('/api/session');
    assert.equal(initial.data.user,null);
    assert.equal((await h.request('/api/game')).status,401);
    const cross=await h.request('/api/register',{method:'POST',body:{username:'attacker',password},overrides:{Origin:'https://outside.invalid'}});
    assert.equal(cross.status,403);
    const short=await h.request('/api/register',{method:'POST',body:{username:'Alpha',password:'short'}});
    assert.equal(short.status,400);
    const a=await h.request('/api/register',{method:'POST',body:{username:'Alpha',password}});
    assert.equal(a.status,201);
    assert.match(a.setCookie,/HttpOnly/i);
    assert.match(a.setCookie,/SameSite=Strict/i);
    assert.ok(a.cookie);
    assert.equal((await h.request('/api/register',{method:'POST',body:{username:'ALPHA',password}})).status,409);
    const b=await h.request('/api/register',{method:'POST',body:{username:'Bravo',password}});
    assert.equal(b.status,201);
    assert.notEqual(a.data.user.id,b.data.user.id);
    const forged=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'recruit',unitId:0,siteId:4,count:1,stock:[999999,0,0,999999]}});
    assert.equal(forged.status,400);
    const invalid=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'recruit',unitId:0,siteId:4,count:999}});
    assert.equal(invalid.status,409);
    const hired=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'recruit',unitId:0,siteId:4,count:2}});
    assert.equal(hired.status,200);assert.equal(hired.data.game.army[0],5);
    assert.equal(hired.data.game.stock[3],76);
    const bState=await h.request('/api/game',{cookie:b.cookie});
    assert.equal(bState.data.game.army[0],3);assert.equal(bState.data.game.stock[3],100);
    const built=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'place',plan:{type:5,x:0,y:0,id:null}}});
    assert.equal(built.status,200);assert.equal(built.data.game.sites.length,6);
    const invalidPlot=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'place',plan:{type:5,x:0,y:0,id:null}}});
    assert.equal(invalidPlot.status,409);assert.equal(invalidPlot.data.game.sites.length,6);
    const moved=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'place',plan:{type:5,x:0,y:4,id:5}}});
    assert.equal(moved.status,200);assert.equal(moved.data.game.sites[5].y,4);
    const upgraded=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'act',action:'upgrade',id:3}});
    assert.equal(upgraded.status,200);assert.equal(upgraded.data.game.levels[3],2);
    const claim=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'act',action:'claim',id:0}});
    assert.equal(claim.status,200);assert.equal(claim.data.game.quest,1);
    const trip=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'act',action:'go',id:0}});
    assert.equal(trip.status,200);assert.equal(trip.data.game.trip.id,0);
    h.advance(11_000);
    const finished=await h.request('/api/game',{cookie:a.cookie});
    assert.equal(finished.data.game.trip,null);assert.equal(finished.data.game.wins[0],1);
    assert.match(finished.data.message,/Победа/);
    const logout=await h.request('/api/logout',{method:'POST',body:{},cookie:a.cookie});
    assert.equal(logout.status,200);assert.equal((await h.request('/api/game',{cookie:a.cookie})).status,401);
    const login=await h.request('/api/login',{method:'POST',body:{username:'alpha',password}});
    assert.equal(login.status,200);assert.equal(login.data.game.levels[3],2);
    assert.equal(login.data.game.wins[0],1);assert.notEqual(login.cookie,a.cookie);
    assert.equal((await h.request('/api/game',{cookie:b.cookie})).data.game.sites.length,5);
  } finally {await h.close();}
});

test('legacy imports are explicit and can be disabled for public operation', async () => {
  const h=await harness();
  const locked=await harness({allowLegacyImport:false});
  try {
    const old=K.initial(fixed);old.stock[3]=456;
    const migrated=await h.request('/api/register',{method:'POST',body:{username:'ImportMe',password,legacySave:JSON.stringify(old)}});
    assert.equal(migrated.status,201);assert.equal(migrated.data.game.stock[3],456);
    const blocked=await locked.request('/api/register',{method:'POST',body:{username:'NoImport',password,legacySave:JSON.stringify(old)}});
    assert.equal(blocked.status,403);
    const regular=await locked.request('/api/register',{method:'POST',body:{username:'NoImport',password}});
    assert.equal(regular.status,201);assert.equal(regular.data.game.stock[3],100);
    const denied=await locked.request('/api/game/import',{method:'POST',cookie:regular.cookie,body:{legacySave:JSON.stringify(old)}});
    assert.equal(denied.status,403);
    assert.equal((await locked.request('/api/game',{cookie:regular.cookie})).data.game.stock[3],100);
  } finally {await h.close();await locked.close();}
});


test('world map assigns distinct stable positions and exposes only public kingdom markers', async () => {
  const h=await harness();
  try {
    assert.equal((await h.request('/api/world')).status,401);
    const a=await h.request('/api/register',{method:'POST',body:{username:'MapAlpha',password}});
    const b=await h.request('/api/register',{method:'POST',body:{username:'MapBravo',password}});
    assert.equal(a.status,201);assert.equal(b.status,201);
    const aw=await h.request('/api/world',{cookie:a.cookie});
    const bw=await h.request('/api/world',{cookie:b.cookie});
    assert.equal(aw.status,200);assert.equal(bw.status,200);
    assert.equal(aw.data.coordinateMax,1000);
    assert.equal(aw.data.capacity,4100);
    assert.equal(aw.data.width,15360);
    assert.equal(aw.data.height,10240);
    assert.equal(aw.data.players.length,2);
    assert.notEqual(aw.data.ownSlot,bw.data.ownSlot);
    assert.equal(new Set(aw.data.players.map(p=>p.x+':'+p.y)).size,2);
    assert.equal(aw.data.players.find(p=>p.own).name,'MapAlpha');
    assert.equal(bw.data.players.find(p=>p.own).name,'MapBravo');
    assert.deepEqual(Object.keys(aw.data.players[0]).sort(),['keepLevel','name','own','slot','x','y']);
    const old=aw.data.players.find(p=>p.own);
    const c=await h.request('/api/register',{method:'POST',body:{username:'MapCharlie',password}});
    assert.equal(c.status,201);
    const refreshed=await h.request('/api/world',{cookie:a.cookie});
    assert.equal(refreshed.data.players.length,3);
    assert.deepEqual(refreshed.data.players.find(p=>p.own),old);
    const upgraded=await h.request('/api/game/action',{method:'POST',cookie:a.cookie,body:{kind:'act',action:'upgrade',id:3}});
    assert.equal(upgraded.status,200);
    const visible=await h.request('/api/world',{cookie:b.cookie});
    assert.equal(visible.data.players.find(p=>p.name==='MapAlpha').keepLevel,2);
  } finally {await h.close();}
});
