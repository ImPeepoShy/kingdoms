import assert from 'node:assert/strict';
import {test} from 'node:test';
import {WORLD_COORD_MAX,WORLD_WIDTH,WORLD_HEIGHT,WORLD_TILES,TILE_WIDTH,TILE_HEIGHT,TILE_COORD_SIZE,WORLD_TILE_LIST,WORLD_SPAWNS,NEUTRAL_SITES,tileSpawns,tileNeutralSites} from '../src/world-data.ts';
import {makeTerrainSvg,riverDistance,tileRivers} from '../src/world-terrain.ts';
import {castleArt,neutralArt} from '../src/world-marker-art.ts';

test('world has 100 distinct deterministic vector tiles and a smaller overview LOD',()=>{
  assert.equal(WORLD_COORD_MAX,1000);
  assert.equal(WORLD_TILES,10);
  assert.equal(WORLD_TILE_LIST.length,100);
  assert.equal(WORLD_WIDTH,15360);
  assert.equal(WORLD_HEIGHT,10240);
  const svg=makeTerrainSvg();
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 '+TILE_WIDTH+' '+TILE_HEIGHT+'"'));
  assert.equal(svg,makeTerrainSvg(0,0));
  assert.notEqual(makeTerrainSvg(7,8),makeTerrainSvg(3,4));
  assert.equal(makeTerrainSvg(7,8),makeTerrainSvg(7,8));
  for(const id of ['oak','pine','peak','logs','hay'])assert.ok(svg.includes('href="#'+id+'"'));
  assert.ok(svg.includes('<polyline'));
  const low=makeTerrainSvg(0,0,false);
  assert.ok(low.length<svg.length/3);
  assert.ok(low.includes('width="384" height="256"'));
  assert.ok(castleArt.startsWith('<svg'));
  for(const art of Object.values(neutralArt))assert.ok(art.startsWith('<svg'));
});
test('all world positions are unique and dry; the original server slots stay in place',()=>{
  const all=[...WORLD_SPAWNS,...NEUTRAL_SITES];
  assert.equal(WORLD_SPAWNS.length,4100);
  assert.equal(NEUTRAL_SITES.length,5100);
  const original=[[53,54],[65,39],[45,62],[75,60],[40,30],[57,34],[34,49],[62,72],[47,45],[73,40],[57,81],[40,80],[32,60],[79,52],[64,23],[84,61],[46,24],[58,64],[70,54],[37,68],[48,73],[57,45],[67,64],[71,76],[84,71],[52,85],[35,86],[13,73],[9,31],[18,82],[7,66],[72,15],[79,23],[51,19],[34,21],[29,35],[31,40],[44,89],[78,69],[61,57],[50,65]];
  assert.deepEqual(WORLD_SPAWNS.slice(0,41),original.map(([x,y])=>({x,y})));
  assert.ok(WORLD_SPAWNS[41].x>100);
  assert.deepEqual(NEUTRAL_SITES.slice(0,3).map(({id,x,y})=>({id,x,y})),[
    {id:'bandit-camp',x:26,y:47},{id:'abandoned-mine',x:69,y:27},{id:'exile-fort',x:28,y:71}
  ]);
  assert.equal(new Set(NEUTRAL_SITES.map(p=>p.id)).size,NEUTRAL_SITES.length);
  assert.equal(new Set(all.map(p=>p.x+':'+p.y)).size,all.length);
  for(const {tx,ty} of WORLD_TILE_LIST){
    const occupants=[...tileSpawns(tx,ty),...tileNeutralSites(tx,ty)];
    assert.equal(occupants.length,92);
    for(const p of occupants){
      assert.ok(p.x>tx*100&&p.x<(tx+1)*100&&p.y>ty*100&&p.y<(ty+1)*100);
      assert.ok(riverDistance((p.x-tx*TILE_COORD_SIZE)*TILE_WIDTH/100,(p.y-ty*TILE_COORD_SIZE)*TILE_HEIGHT/100,tx,ty)>28,JSON.stringify(p));
    }
  }
  for(const p of NEUTRAL_SITES)assert.equal(p.missionId,{camp:0,mine:1,fort:2}[p.icon]);
});
function crossings(rivers,axis,boundary){
  const values=[];
  for(const line of rivers)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(a[axis]===b[axis])continue;
    const t=(boundary-a[axis])/(b[axis]-a[axis]);
    if(t>=0&&t<=1)values.push(Math.round((a[1-axis]+t*(b[1-axis]-a[1-axis]))*1e6)/1e6);
  }
  return [...new Set(values)].sort((a,b)=>a-b);
}
test('neighbouring river mouths match across every tile boundary',()=>{
  for(const {tx,ty} of WORLD_TILE_LIST){
    const tile=tileRivers(tx,ty);
    if(tx<9)assert.deepEqual(crossings(tile,0,100),crossings(tileRivers(tx+1,ty),0,0));
    if(ty<9)assert.deepEqual(crossings(tile,1,100),crossings(tileRivers(tx,ty+1),1,0));
  }
});
