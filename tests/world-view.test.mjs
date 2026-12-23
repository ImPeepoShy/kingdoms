import assert from 'node:assert/strict';
import {test} from 'node:test';
import {WORLD_WIDTH,WORLD_HEIGHT,TILE_WIDTH,TILE_HEIGHT} from '../src/world-data.ts';
import {fitWorld,zoomAt,screenPoint,worldPoint,centerWorldPoint,resizeWorld,clampView,maxScale,fitScale,localScale,visibleTiles,detailVisible} from '../src/world-view.ts';
function near(a,b){assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`);}
test('overview fits whole world and anchors zoom at cursor',()=>{
 const box={width:1400,height:800},fit=fitWorld(box);
 assert.ok(fit.scale*WORLD_WIDTH<=box.width);
 assert.ok(fit.scale*WORLD_HEIGHT<=box.height);
 assert.equal(visibleTiles(fit,box).length,100);
 assert.equal(detailVisible(fit,box),false);
 const center={x:box.width/2,y:box.height/2};
 const next=zoomAt(fit,box,center,1.5);
 assert.ok(next.scale>fit.scale);
 const map={x:500,y:500};
 near(screenPoint(next,map).x,center.x);near(screenPoint(next,map).y,center.y);
 assert.ok(zoomAt(next,box,center,100).scale<=maxScale(box));
 near(zoomAt(next,box,center,.00001).scale,fit.scale);
});
test('local camera retains original scale and renders only a handful of tiles',()=>{
 const box={width:1280,height:900},fit=fitWorld(box),point={x:53,y:54};
 const centered=centerWorldPoint(fit,box,point,1.08);
 near(screenPoint(centered,point).x,box.width/2);
 near(screenPoint(centered,point).y,box.height/2);
 assert.ok(centered.scale*TILE_WIDTH>=box.width&&centered.scale*TILE_HEIGHT>=box.height);
 assert.equal(detailVisible(centered,box),true);
 assert.ok(visibleTiles(centered,box).length<=4);
 near(screenPoint(centered,{x:54,y:54}).x-screenPoint(centered,point).x,15.36*centered.scale);
 const constrained=clampView({...centered,x:99999,y:-99999},box);
 assert.ok(constrained.x<=0);assert.ok(constrained.y>=box.height-WORLD_HEIGHT*centered.scale);
 const newBox={width:1000,height:780};
 const resized=resizeWorld(centered,box,newBox);
 near(screenPoint(resized,point).x,newBox.width/2);
 near(screenPoint(resized,point).y,newBox.height/2);
});
test('coordinate navigation works across the expanded map and at all four corners',()=>{
 const box={width:1400,height:800};
 const far={x:875,y:934};
 let view=centerWorldPoint(fitWorld(box),box,far);
 near(screenPoint(view,far).x,box.width/2);near(screenPoint(view,far).y,box.height/2);
 const roundTrip=worldPoint(view,screenPoint(view,far));
 near(roundTrip.x,far.x);near(roundTrip.y,far.y);
 assert.ok(visibleTiles(view,box).some(t=>t.tx===8&&t.ty===9));
 for(const point of [{x:0,y:0},{x:0,y:1000},{x:1000,y:0},{x:1000,y:1000}]){
   view=centerWorldPoint(fitWorld(box),box,point);
   const p=screenPoint(view,point);
   assert.ok(p.x>=-1e-8&&p.x<=box.width+1e-8&&p.y>=-1e-8&&p.y<=box.height+1e-8);
   assert.ok(visibleTiles(view,box).length<=4);
 }
});
