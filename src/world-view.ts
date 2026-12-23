import {WORLD_WIDTH,WORLD_HEIGHT,WORLD_COORD_MAX,TILE_WIDTH,TILE_HEIGHT,WORLD_TILES,type WorldPoint,type WorldTile} from './world-data.ts';

export interface ViewportSize {width:number;height:number}
export interface WorldView {scale:number;x:number;y:number}

// Min zoom fits the entire world, whereas 100% is the original local viewing scale.
export function fitScale(viewport:ViewportSize){
  return Math.min(viewport.width/WORLD_WIDTH,viewport.height/WORLD_HEIGHT);
}
export function localScale(viewport:ViewportSize){
  return Math.max(viewport.width/TILE_WIDTH,viewport.height/TILE_HEIGHT);
}
export function maxScale(viewport:ViewportSize){
  return localScale(viewport)*2.25;
}
export function clampView(view:WorldView,viewport:ViewportSize):WorldView{
  const width=WORLD_WIDTH*view.scale,height=WORLD_HEIGHT*view.scale;
  return {scale:view.scale,
    x:width<=viewport.width?(viewport.width-width)/2:Math.min(0,Math.max(viewport.width-width,view.x)),
    y:height<=viewport.height?(viewport.height-height)/2:Math.min(0,Math.max(viewport.height-height,view.y))};
}
export function fitWorld(viewport:ViewportSize):WorldView{
  const scale=fitScale(viewport);
  return clampView({scale,x:(viewport.width-WORLD_WIDTH*scale)/2,y:(viewport.height-WORLD_HEIGHT*scale)/2},viewport);
}
export function zoomAt(view:WorldView,viewport:ViewportSize,anchor:{x:number;y:number},factor:number):WorldView{
  const scale=Math.min(maxScale(viewport),Math.max(fitScale(viewport),view.scale*factor));
  const mapX=(anchor.x-view.x)/view.scale,mapY=(anchor.y-view.y)/view.scale;
  return clampView({scale,x:anchor.x-mapX*scale,y:anchor.y-mapY*scale},viewport);
}
export function screenPoint(view:WorldView,point:WorldPoint){
  return {x:view.x+point.x/WORLD_COORD_MAX*WORLD_WIDTH*view.scale,y:view.y+point.y/WORLD_COORD_MAX*WORLD_HEIGHT*view.scale};
}
export function worldPoint(view:WorldView,point:{x:number;y:number}):WorldPoint{
  return {x:(point.x-view.x)/(WORLD_WIDTH*view.scale)*WORLD_COORD_MAX,y:(point.y-view.y)/(WORLD_HEIGHT*view.scale)*WORLD_COORD_MAX};
}
export function centerWorldPoint(view:WorldView,viewport:ViewportSize,point:WorldPoint,minimumZoom=1.08){
  const scale=Math.min(maxScale(viewport),Math.max(view.scale,localScale(viewport)*minimumZoom));
  return clampView({scale,x:viewport.width/2-point.x/WORLD_COORD_MAX*WORLD_WIDTH*scale,y:viewport.height/2-point.y/WORLD_COORD_MAX*WORLD_HEIGHT*scale},viewport);
}
export function resizeWorld(view:WorldView,previous:ViewportSize,next:ViewportSize){
  const center=worldPoint(view,{x:previous.width/2,y:previous.height/2});
  const scale=Math.min(maxScale(next),Math.max(fitScale(next),view.scale/localScale(previous)*localScale(next)));
  return clampView({scale,x:next.width/2-center.x/WORLD_COORD_MAX*WORLD_WIDTH*scale,y:next.height/2-center.y/WORLD_COORD_MAX*WORLD_HEIGHT*scale},next);
}
export function detailVisible(view:WorldView,viewport:ViewportSize){
  return view.scale>=localScale(viewport)*.60;
}
export function visibleTiles(view:WorldView,viewport:ViewportSize):WorldTile[]{
  const width=TILE_WIDTH*view.scale,height=TILE_HEIGHT*view.scale;
  const left=Math.max(0,Math.floor(-view.x/width)),right=Math.min(WORLD_TILES-1,Math.ceil((viewport.width-view.x)/width)-1);
  const top=Math.max(0,Math.floor(-view.y/height)),bottom=Math.min(WORLD_TILES-1,Math.ceil((viewport.height-view.y)/height)-1);
  const tiles:WorldTile[]=[];
  for(let ty=top;ty<=bottom;ty++)for(let tx=left;tx<=right;tx++)tiles.push({tx,ty});
  return tiles;
}
