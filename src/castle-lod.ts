import type Phaser from 'phaser';
import {chooseLod,overlaps,maskHit,type DrawBounds,type LodVariant} from './castle-lod-policy.ts';

type Image=Phaser.GameObjects.Image;
interface Mask{data:Uint8Array;width:number;height:number}
/** Each object has one image shared by all LODs. A texture change never changes
 * its world size or normalized anchor; unused high-res textures are evicted. */
export class CastleLod {
  private tracked=new Map<Image,string>();
  private cullable=new Set<Image>();
  private pending=new Set<string>();
  private high=new Set<string>();
  private wanted=new Set<string>();
  private lastUsed=new Map<string,number>();
  private failed=new Set<string>();
  private masks=new Map<string,Mask>();
  private timer:ReturnType<typeof setTimeout>|null=null;
  private camera:Phaser.Cameras.Scene2D.Camera|null=null;
  private enabled=true;
  private disposed=false;
  private readonly scene:Phaser.Scene;
  private readonly atlas:ReadonlyMap<string,readonly LodVariant[]>;
  constructor(scene:Phaser.Scene,atlas:ReadonlyMap<string,readonly LodVariant[]>){
    this.scene=scene;this.atlas=atlas;
  }
  preload(){
    for(const variants of this.atlas.values()){
      const low=variants[0].url;
      this.scene.load.image(low,low);
    }
  }
  start(){
    this.scene.load.maxParallelDownloads=2;
    this.scene.load.on('filecomplete',this.loaded,this);
    this.scene.load.on('loaderror',this.loadError,this);
    this.scene.events.once('shutdown',()=>this.dispose());
  }
  add(x:number,y:number,url:string,cull=true){
    const variants=this.atlas.get(url);
    const image=this.scene.add.image(x,y,variants?.[0].url??url);
    if(variants)this.track(image,url);
    if(cull&&variants)this.cullable.add(image);
    return image;
  }
  private track(image:Image,url:string){
    if(!this.tracked.has(image))image.once('destroy',()=>{this.tracked.delete(image);this.cullable.delete(image);});
    this.tracked.set(image,url);
  }
  setAsset(image:Image,url:string){
    const variants=this.atlas.get(url);
    if(variants){
      this.track(image,url);
      this.swap(image,variants[0].url);
    }else{
      this.tracked.delete(image);this.cullable.delete(image);
      this.swap(image,url);
    }
  }
  private swap(image:Image,key:string){
    if(image.texture.key===key||!this.scene.textures.exists(key))return;
    const w=image.displayWidth,h=image.displayHeight;
    image.setTexture(key).setDisplaySize(w,h);
  }
  private getMask(url:string):Mask|undefined{
    const existing=this.masks.get(url);if(existing)return existing;
    const low=this.atlas.get(url)?.[0];
    if(!low||!this.scene.textures.exists(low.url))return undefined;
    const source=this.scene.textures.get(low.url).getSourceImage();
    if(!(source instanceof HTMLImageElement||source instanceof HTMLCanvasElement))return undefined;
    const canvas=document.createElement('canvas');
    canvas.width=low.width;canvas.height=low.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return undefined;
    ctx.drawImage(source,0,0);
    const pixels=ctx.getImageData(0,0,low.width,low.height).data;
    const data=new Uint8Array(low.width*low.height);
    for(let i=0;i<data.length;i++)data[i]=pixels[i*4+3];
    const mask={data,width:low.width,height:low.height};
    this.masks.set(url,mask);return mask;
  }
  hit(image:Image,x:number,y:number){
    if(x<0||y<0||x>=image.width||y>=image.height)return false;
    const url=this.tracked.get(image),mask=url&&this.getMask(url);
    return mask?maskHit(mask.data,mask.width,mask.height,x,y,image.width,image.height):
      (this.scene.textures.getPixelAlpha(x,y,image.texture.key,image.frame.name)??0)>=210;
  }
  sync(camera:Phaser.Cameras.Scene2D.Camera,enabled=true){
    if(this.disposed)return;
    this.camera=camera;this.enabled=enabled;
    const zx=Math.max(.001,camera.zoomX),zy=Math.max(.001,camera.zoomY),margin=180;
    const bounds:DrawBounds={left:camera.scrollX-margin,top:camera.scrollY-margin,
      right:camera.scrollX+camera.width/zx+margin,bottom:camera.scrollY+camera.height/zy+margin};
    const needed=new Set<string>(),now=performance.now();
    for(const [image,url] of this.tracked){
      const variants=this.atlas.get(url)!;
      const w=image.displayWidth,h=image.displayHeight;
      const left=image.x-image.originX*w,top=image.y-image.originY*h;
      const inBounds=overlaps(bounds,{left,top,right:left+w,bottom:top+h});
      const cull=this.cullable.has(image);
      if(enabled&&cull){
        const object=image.parentContainer??image;
        if(object.visible!==inBounds)object.setVisible(inBounds);
      }
      const visible=enabled&&inBounds&&(cull||image.visible);
      const desired=visible?chooseLod(variants,w*zx,h*zy):variants[0];
      const index=variants.indexOf(desired);
      if(index>0){
        needed.add(desired.url);this.lastUsed.set(desired.url,now);
        if(!this.scene.textures.exists(desired.url)&&!this.pending.has(desired.url)&&!this.failed.has(desired.url)){
          this.pending.add(desired.url);this.scene.load.image(desired.url,desired.url);
        }
      }
      // A low-resolution texture remains visible until its sharper version is ready.
      for(let j=index;j>=0;j--)if(this.scene.textures.exists(variants[j].url)){
        this.swap(image,variants[j].url);break;
      }
    }
    this.wanted=needed;
    if(this.pending.size&&this.scene.load.isReady())this.scene.load.start();
    this.prune();
  }
  private loaded(key:string){
    if(!this.pending.delete(key))return;
    this.high.add(key);this.lastUsed.set(key,performance.now());
    queueMicrotask(()=>{if(this.camera&&!this.disposed)this.sync(this.camera,this.enabled);});
  }
  private loadError(file:{key:string}){
    if(this.pending.delete(file.key))this.failed.add(file.key);
  }
  private prune(){
    if(this.disposed)return;
    const used=new Set([...this.tracked.keys()].map(image=>image.texture.key));
    const now=performance.now();
    for(const key of this.high){
      if(this.wanted.has(key)||used.has(key)){this.lastUsed.set(key,now);continue;}
      if(now-(this.lastUsed.get(key)??0)>2200){
        if(this.scene.textures.exists(key))this.scene.textures.remove(key);
        this.high.delete(key);this.lastUsed.delete(key);
      }
    }
    if(this.high.size&&!this.timer){
      this.timer=setTimeout(()=>{this.timer=null;this.prune();},2400);
    }
  }
  private dispose(){
    this.disposed=true;
    if(this.timer)clearTimeout(this.timer);
    this.scene.load.off('filecomplete',this.loaded,this);
    this.scene.load.off('loaderror',this.loadError,this);
    this.tracked.clear();this.cullable.clear();this.masks.clear();
  }
}
