export interface LodVariant {url:string;width:number;height:number}
export interface DrawBounds {left:number;top:number;right:number;bottom:number}
/** Select by actual physical raster size, not arbitrary zoom steps. The source
 * is always at least as large as the rendered object, unless already at max. */
export function chooseLod(variants:readonly LodVariant[],width:number,height:number){
  return variants.find(v=>v.width>=width*1.08&&v.height>=height*1.08)??variants[variants.length-1];
}
export function overlaps(a:DrawBounds,b:DrawBounds){
  return a.right>=b.left&&a.left<=b.right&&a.bottom>=b.top&&a.top<=b.bottom;
}
export function maskHit(mask:Uint8Array,width:number,height:number,x:number,y:number,sourceWidth:number,sourceHeight:number){
  if(x<0||y<0||x>=sourceWidth||y>=sourceHeight)return false;
  const col=Math.min(width-1,Math.floor(x/sourceWidth*width)),row=Math.min(height-1,Math.floor(y/sourceHeight*height));
  return mask[row*width+col]>=210;
}
export const ACTIVE_FPS=60;
export const IDLE_FPS=12;
export const WORLD_FPS=6;
