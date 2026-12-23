import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {chooseLod,maskHit,overlaps,ACTIVE_FPS,IDLE_FPS,WORLD_FPS} from '../src/castle-lod-policy.ts';
import {CastleLod} from '../src/castle-lod.ts';
const manifest=JSON.parse(readFileSync(new URL('../assets/castle-lod/manifest.json',import.meta.url),'utf8'));
const png=path=>readFileSync(new URL('../'+path,import.meta.url));
test('all 30 castle artworks have matching alpha-preserving low/mid copies, original resolution stays intact',()=>{
  assert.equal(manifest.length,30);
  let base=0,low=0;
  for(const entry of manifest){
    const orig=png(entry.original),quarter=png(entry.low),half=png(entry.mid);
    assert.equal(orig.readUInt32BE(16),entry.width);
    assert.equal(orig.readUInt32BE(20),entry.height);
    for(const [image,div] of [[quarter,4],[half,2]]){
      assert.equal(image.readUInt32BE(16),Math.ceil(entry.width/div));
      assert.equal(image.readUInt32BE(20),Math.ceil(entry.height/div));
      assert.equal(image[25],6);
    }
    base+=entry.width*entry.height*4;
    low+=quarter.readUInt32BE(16)*quarter.readUInt32BE(20)*4;
  }
  assert.ok(base/low>15,'the initial high-detail texture subset must be at least 15× smaller');
});
const variants=[{url:'low',width:128,height:96},{url:'mid',width:256,height:192},{url:'high',width:512,height:384}];
test('LOD selection never upscales lower levels when a sharper source is available',()=>{
  assert.equal(chooseLod(variants,90,70).url,'low');
  assert.equal(chooseLod(variants,200,140).url,'mid');
  assert.equal(chooseLod(variants,380,270).url,'high');
  assert.equal(chooseLod(variants,2000,1500).url,'high');
  assert.equal(maskHit(Uint8Array.from([0,255,255,0]),2,2,70,10,100,100),true);
  assert.equal(maskHit(Uint8Array.from([0,255,255,0]),2,2,20,20,100,100),false);
  assert.equal(maskHit(Uint8Array.from([0,255,255,0]),2,2,200,10,100,100),false);
  assert.equal(overlaps({left:0,top:0,right:10,bottom:10},{left:20,top:20,right:30,bottom:30}),false);
  assert.ok(ACTIVE_FPS> IDLE_FPS && IDLE_FPS>WORLD_FPS);
});
class Loader{
  handlers=new Map();
  queued=[];
  running=false;
  constructor(textures){this.textures=textures;}
  image(key,url){this.queued.push({key,url});}
  on(name,fn,ctx){this.handlers.set(name,{fn,ctx});}
  off(name){this.handlers.delete(name);}
  isReady(){return !this.running;}
  start(){this.running=true;}
  finish(){
    const items=this.queued.splice(0);this.running=false;
    for(const {key,url} of items){
      this.textures.add(key);
      const h=this.handlers.get('filecomplete');if(h)h.fn.call(h.ctx,key);
    }
  }
}
class MockImage extends EventEmitter{
  constructor(x,y,key){super();this.x=x;this.y=y;this.texture={key};this.originX=.4;this.originY=.6;this.visible=true;this.frame={name:'base'};this.displayWidth=100;this.displayHeight=70;this.parentContainer=null;}
  setTexture(key){this.texture={key};this.displayWidth=1;this.displayHeight=1;return this;}
  setDisplaySize(w,h){this.displayWidth=w;this.displayHeight=h;return this;}
  setVisible(v){this.visible=v;return this;}
  destroy(){this.emit('destroy');}
}
test('streamed textures switch without moving sprites, share requests, cull offscreen and release after zoom-out',async()=>{
  const keys=new Set();
  const scene={load:new Loader(keys),textures:{exists:key=>keys.has(key),remove:key=>keys.delete(key)},events:new EventEmitter(),add:{image:(x,y,key)=>new MockImage(x,y,key)}};
  const lod=new CastleLod(scene,new Map([['high',variants]]));
  lod.preload();
  assert.deepEqual(scene.load.queued.map(p=>p.key),['low']);
  scene.load.finish();lod.start();
  try{
    const a=lod.add(70,80,'high'),b=lod.add(80,90,'high');
    const cam={zoomX:1,zoomY:1,scrollX:0,scrollY:0,width:400,height:300};
    lod.sync(cam);
    assert.equal(a.texture.key,'low');
    cam.zoomX=cam.zoomY=4;
    lod.sync(cam);
    assert.equal(a.texture.key,'low');
    assert.deepEqual(scene.load.queued.map(p=>p.key),['high'],'one texture request for two buildings');
    scene.load.finish();await Promise.resolve();
    assert.equal(a.texture.key,'high');
    assert.equal(b.texture.key,'high');
    assert.deepEqual([a.x,a.y,a.displayWidth,a.displayHeight,a.originX,a.originY],[70,80,100,70,.4,.6]);
    cam.scrollX=5000;lod.sync(cam);
    assert.equal(a.visible,false);assert.equal(a.texture.key,'low');
    cam.scrollX=0;cam.zoomX=cam.zoomY=1;lod.sync(cam);
    assert.equal(a.visible,true);assert.equal(a.texture.key,'low');
    await new Promise(resolve=>setTimeout(resolve,2500));
    assert.equal(keys.has('high'),false);
    b.destroy();
    lod.sync(cam);
  }finally{scene.events.emit('shutdown');}
});
