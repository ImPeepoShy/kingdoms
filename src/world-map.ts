import {makeTerrainSvg} from './world-terrain.ts';
import {castleArt as castleIcon,neutralArt as neutralIcons} from './world-marker-art.ts';
import { worldState, AccountError } from './account.ts';
import { Kingdom as K } from './rules.ts';
import { NEUTRAL_SITES,TILE_WIDTH,TILE_HEIGHT,WORLD_COORD_MAX,type WorldSnapshot,type WorldPoint } from './world-data.ts';
import { fitWorld,fitScale,localScale,clampView,zoomAt,screenPoint,worldPoint,centerWorldPoint,resizeWorld,maxScale,visibleTiles,detailVisible,type ViewportSize,type WorldView } from './world-view.ts';
import './world-map.css';

export const worldNavIcon = `<svg class="world-nav-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M5 8 15 5 25 9 35 5v27l-10 3-10-4-10 3z" fill="#ead39a" stroke="#573d26" stroke-width="2"/><path d="M15 5v26M25 9v26" fill="none" stroke="#a27e4d" stroke-width="1.6"/><path d="m8 19 6-5 7 3 6-5 5 3" fill="none" stroke="#4b8472" stroke-width="3"/><path d="m9 26 5-4 8 5 9-6" fill="none" stroke="#b48b4e" stroke-width="1.8" stroke-linecap="round"/><circle cx="27" cy="12" r="3" fill="#bf9750" stroke="#6b4d2e" stroke-width="1"/></svg>`;

type Marker=WorldPoint & {key:string;kind:'own'|'player'|'neutral';title:string;level?:number;missionId?:number;icon?:keyof typeof neutralIcons};
interface Controls{onHome():void;onTrips(missionId:number):void;onError(error:unknown):void}

export class WorldMap {
  private viewport:HTMLElement;
  private stage:HTMLElement;
  private tiles=new Map<string,HTMLImageElement>();
  private pins:HTMLElement;
  private status:HTMLElement;
  private zoomLabel:HTMLElement;
  private info:HTMLElement;
  private centerButton:HTMLButtonElement;
  private zoomIn:HTMLButtonElement;
  private zoomOut:HTMLButtonElement;
  private visible=false;
  private coordinateLabel:HTMLElement;
  private box:ViewportSize|null=null;
  private view:WorldView|null=null;
  private snapshot:WorldSnapshot|null=null;
  private markers:Marker[]=[];
  private markerNodes=new Map<string,HTMLButtonElement>();
  private selected:string|null=null;
  private refreshing=false;
  private timer:ReturnType<typeof setInterval>|null=null;
  private drag:{id:number;x:number;y:number;startX:number;startY:number}|null=null;
  private resized=new ResizeObserver(()=>this.resize());

  constructor(private readonly shell:HTMLElement,private readonly controls:Controls){
    shell.innerHTML=`
      <div class="world-viewport" aria-label="Глобальная карта. Перетаскивайте мышью для перемещения и используйте колёсико для масштаба.">
        <div class="world-stage" aria-hidden="true"></div>
        <div class="world-pins"></div>
      </div>
      <div class="world-banner world-frame"><div class="world-kicker">Карта мира · 1000 × 1000</div><h2>Северные земли</h2><p class="world-status" role="status">Загружаем владения…</p>
        <p class="world-position">X: 53 · Y: 54</p>
        <form class="world-jump" aria-label="Перейти к координатам">
          <label>X <input name="x" type="number" min="0" max="1000" step="1" value="53" required></label>
          <label>Y <input name="y" type="number" min="0" max="1000" step="1" value="54" required></label>
          <button type="submit" title="Перейти к координатам">➜</button>
        </form>
        <button type="button" class="world-overview">Весь мир</button>
      </div>
      <div class="world-tools world-frame"><button class="world-zoom-out" type="button" aria-label="Уменьшить карту">−</button><output class="world-zoom">100%</output><button class="world-zoom-in" type="button" aria-label="Увеличить карту">+</button><button class="world-center" type="button" title="Найти своё владение">Мой замок</button></div>
      <div class="world-compass" aria-hidden="true"><span>С</span><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="31" fill="#e1c38a" fill-opacity=".72" stroke="#745330" stroke-width="2"/><path d="M40 5 49 31 75 40 49 49 40 75 31 49 5 40 31 31Z" fill="#9f7240" stroke="#734f2e" stroke-width="1.5"/><path d="M40 5 49 31 40 40 31 31Z" fill="#35756e"/><path d="M40 75 31 49 40 40 49 49Z" fill="#f3d9a1"/><circle cx="40" cy="40" r="5" fill="#e6c477" stroke="#715032"/></svg><span>Ю</span></div>
      <div class="world-info world-frame" aria-live="polite" hidden></div>
      <div class="world-legend world-frame"><span><i class="legend-own"></i>Ваш замок</span><span><i class="legend-player"></i>Игроки</span><span><i class="legend-neutral"></i>Походы</span></div>
      <button type="button" class="world-back world-frame">← В город</button>`;
    this.viewport=this.required('.world-viewport');
    this.stage=this.required('.world-stage');
    this.coordinateLabel=this.required('.world-position');
    this.pins=this.required('.world-pins');
    this.status=this.required('.world-status');
    this.zoomLabel=this.required('.world-zoom');
    this.info=this.required('.world-info');
    this.centerButton=this.required<HTMLButtonElement>('.world-center');
    this.zoomIn=this.required<HTMLButtonElement>('.world-zoom-in');
    this.zoomOut=this.required<HTMLButtonElement>('.world-zoom-out');
    this.centerButton.disabled=true;
    this.required<HTMLButtonElement>('.world-overview').addEventListener('click',()=>{
      if(!this.box)return;
      this.clearSelection();
      this.view=fitWorld(this.box);
      this.paintView();
    });
    this.required<HTMLFormElement>('.world-jump').addEventListener('submit',e=>{
      e.preventDefault();
      if(!this.box||!this.view)return;
      const data=new FormData(e.currentTarget as HTMLFormElement);
      const x=Number(data.get('x')),y=Number(data.get('y'));
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>WORLD_COORD_MAX||y>WORLD_COORD_MAX)return;
      this.clearSelection();
      this.view=centerWorldPoint(this.view,this.box,{x,y});
      this.paintView();
    });
    this.zoomIn.addEventListener('click',()=>this.zoom(1.25));
    this.zoomOut.addEventListener('click',()=>this.zoom(1/1.25));
    this.centerButton.addEventListener('click',()=>this.focusOwn());
    this.required<HTMLButtonElement>('.world-back').addEventListener('click',()=>this.controls.onHome());
    this.viewport.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||!e.deltaY||!this.view||!this.box)return;
      e.preventDefault();
      const bounds=this.viewport.getBoundingClientRect();
      const unit=e.deltaMode===WheelEvent.DOM_DELTA_LINE?16:e.deltaMode===WheelEvent.DOM_DELTA_PAGE?this.box.height:1;
      this.zoom(Math.exp(-e.deltaY*unit*.0015),{x:e.clientX-bounds.left,y:e.clientY-bounds.top});
    },{passive:false});
    this.viewport.addEventListener('pointerdown',e=>{
      if(e.button!==0&&e.button!==1 || (e.target instanceof Element && e.target.closest('button')) || !this.view)return;
      e.preventDefault();
      this.clearSelection();
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:this.view.x,startY:this.view.y};
      this.viewport.setPointerCapture(e.pointerId);
      this.viewport.classList.add('is-panning');
    });
    this.viewport.addEventListener('pointermove',e=>{
      if(!this.drag||e.pointerId!==this.drag.id||!this.view||!this.box)return;
      this.view=clampView({...this.view,x:this.drag.startX+e.clientX-this.drag.x,y:this.drag.startY+e.clientY-this.drag.y},this.box);
      this.paintView();
    });
    const stop=(e:PointerEvent)=>{
      if(!this.drag||this.drag.id!==e.pointerId)return;
      if(this.viewport.hasPointerCapture(e.pointerId))this.viewport.releasePointerCapture(e.pointerId);
      this.drag=null;this.viewport.classList.remove('is-panning');
    };
    this.viewport.addEventListener('pointerup',stop);
    this.viewport.addEventListener('pointercancel',stop);
    this.resized.observe(this.viewport);
    this.info.textContent='Выберите владение или точку интереса на карте.';
  }

  private required<T extends HTMLElement=HTMLElement>(selector:string):T{
    const element=this.shell.querySelector<T>(selector);
    if(!element)throw new Error('Missing world map element '+selector);
    return element;
  }

  show(){
    this.visible=true;
    this.shell.hidden=false;

    this.resize();
    void this.refresh();
    if(this.timer===null)this.timer=setInterval(()=>{if(!document.hidden)void this.refresh();},10000);
  }
  hide(){
    this.visible=false;this.shell.hidden=true;
    if(this.timer!==null){clearInterval(this.timer);this.timer=null;}
    if(this.drag){if(this.viewport.hasPointerCapture(this.drag.id))this.viewport.releasePointerCapture(this.drag.id);this.drag=null;}
    this.viewport.classList.remove('is-panning');
  }

  private resize(){
    if(!this.visible)return;
    const next={width:this.viewport.clientWidth,height:this.viewport.clientHeight};
    if(!next.width||!next.height)return;
    this.view=this.view&&this.box?resizeWorld(this.view,this.box,next):centerWorldPoint(fitWorld(next),next,{x:53,y:54});
    this.box=next;
    this.paintView();
  }
  private zoom(factor:number,anchor?:{x:number;y:number}){
    if(!this.view||!this.box)return;
    this.view=zoomAt(this.view,this.box,anchor??{x:this.box.width/2,y:this.box.height/2},factor);
    this.paintView();
  }
  private paintTerrain(v:WorldView,box:ViewportSize,detail:boolean){
    const visible=new Set<string>();
    const width=TILE_WIDTH*v.scale,height=TILE_HEIGHT*v.scale;
    for(const {tx,ty} of visibleTiles(v,box)){
      const key=tx+':'+ty+':'+Number(detail);
      visible.add(key);
      let tile=this.tiles.get(key);
      if(!tile){
        tile=document.createElement('img');
        tile.className='world-tile';
        tile.alt='';tile.draggable=false;tile.decoding='async';
        tile.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(makeTerrainSvg(tx,ty,detail));
        this.stage.append(tile);this.tiles.set(key,tile);
      }
      // Round shared edges, rather than sizes, to avoid cracks as the camera moves.
      const left=Math.round(v.x+tx*width),top=Math.round(v.y+ty*height);
      tile.style.left=left+'px';tile.style.top=top+'px';
      tile.style.width=(Math.round(v.x+(tx+1)*width)-left)+'px';
      tile.style.height=(Math.round(v.y+(ty+1)*height)-top)+'px';
    }
    for(const [key,tile] of this.tiles)if(!visible.has(key)){
      tile.remove();this.tiles.delete(key);
    }
  }
  private paintView(){
    if(!this.view||!this.box)return;
    const v=this.view,box=this.box,detail=detailVisible(v,box);
    this.paintTerrain(v,box,detail);
    this.pins.classList.toggle('is-overview',!detail);
    const visible=new Set<string>();
    for(const marker of this.markers){
      if(!detail&&marker.kind!=='own'&&marker.key!==this.selected)continue;
      const p=screenPoint(v,marker);
      if(p.x < -90||p.y < -90||p.x > box.width+90||p.y > box.height+150)continue;
      visible.add(marker.key);
      let node=this.markerNodes.get(marker.key);
      if(!node){node=this.createMarker(marker);this.markerNodes.set(marker.key,node);this.pins.append(node);}
      node.style.left=p.x+'px';node.style.top=p.y+'px';
      node.style.setProperty('--marker-size',Math.max(detail?31:24,Math.min(142,(marker.kind==='neutral'?48:72)*v.scale))+'px');
    }
    for(const [key,node] of this.markerNodes)if(!visible.has(key)){
      node.remove();this.markerNodes.delete(key);
    }
    const center=worldPoint(v,{x:box.width/2,y:box.height/2});
    const coord=(value:number)=>Math.round(Math.max(0,Math.min(WORLD_COORD_MAX,value)));
    this.coordinateLabel.textContent=`X: ${coord(center.x)} · Y: ${coord(center.y)}`+(detail?'':' · Обзор');
    this.zoomLabel.textContent=Math.round(v.scale/localScale(box)*100)+'%';
    this.zoomOut.disabled=v.scale<=fitScale(box)+.0001;
    this.zoomIn.disabled=v.scale>=maxScale(box)-.001;
  }
  private focusOwn(){
    const own=this.markers.find(m=>m.kind==='own');
    if(!own||!this.view||!this.box)return;
    this.view=centerWorldPoint(this.view,this.box,own);
    this.select(own.key);
    this.paintView();
  }

  private async refresh(){
    if(!this.visible||this.refreshing)return;
    this.refreshing=true;
    try{
      const data=await worldState();
      if(!this.visible)return;
      this.status.textContent=`Владений: ${data.players.length} / ${data.capacity} · ${NEUTRAL_SITES.length} точек походов`;
      if(this.snapshot && JSON.stringify(this.snapshot)===JSON.stringify(data))return;
      const first=this.snapshot===null;
      this.snapshot=data;
      this.markers=[
        ...data.players.map(p=>({key:'player-'+p.slot,kind:p.own?'own' as const:'player' as const,title:p.name,x:p.x,y:p.y,level:p.keepLevel})),
        ...NEUTRAL_SITES.map(p=>({key:p.id,kind:'neutral' as const,title:K.missions[p.missionId].name,x:p.x,y:p.y,missionId:p.missionId,icon:p.icon})),
      ];
      this.centerButton.disabled=data.ownSlot===null;
      this.pins.replaceChildren();this.markerNodes.clear();
      const own=this.markers.find(m=>m.kind==='own');
      const selected=this.markers.find(m=>m.key===this.selected);
      if(selected)this.select(selected.key);
      if(first&&own&&this.view&&this.box)this.view=centerWorldPoint(this.view,this.box,own,1.08);
      this.paintView();
    }catch(error){
      if(this.visible){
        this.status.textContent='Не удалось обновить карту. Повторим автоматически.';
        if(error instanceof AccountError&&error.status===401)this.controls.onError(error);
      }
    }finally{this.refreshing=false;}
  }
  private createMarker(marker:Marker){
    const node=document.createElement('button');
    node.type='button';
    node.className='world-pin world-pin--'+marker.kind+(marker.icon?' world-pin--'+marker.icon:'');
    node.style.zIndex=String(10+Math.round(marker.y));
    node.dataset.worldMarker=marker.key;
    node.classList.toggle('is-selected',this.selected===marker.key);
    node.setAttribute('aria-pressed',String(this.selected===marker.key));
    node.setAttribute('aria-label',marker.title+(marker.kind==='own'?' — ваше владение':''));
    const art=document.createElement('span');
    art.className='world-pin-art';
    art.innerHTML=marker.kind==='neutral'?neutralIcons[marker.icon!]:castleIcon;
    const label=document.createElement('span');
    label.className='world-pin-label';
    label.textContent=marker.kind==='own'?'Ваш замок · '+marker.title:marker.title;
    node.append(art,label);
    node.addEventListener('click',()=>this.select(marker.key));
    return node;
  }
  private clearSelection(){
    this.selected=null;
    this.info.hidden=true;
    for(const node of this.markerNodes.values()){
      node.classList.remove('is-selected');
      node.setAttribute('aria-pressed','false');
    }
  }
  private select(key:string){
    this.info.hidden=false;
    const marker=this.markers.find(m=>m.key===key);
    if(!marker)return;
    this.selected=key;
    for(const [id,node] of this.markerNodes){node.classList.toggle('is-selected',id===key);node.setAttribute('aria-pressed',String(id===key));}
    this.info.replaceChildren();
    const eyebrow=document.createElement('small');
    eyebrow.textContent=marker.kind==='own'?'Ваше владение':marker.kind==='player'?'Соседнее владение':'Нейтральная точка';
    const name=document.createElement('h3');
    name.textContent=marker.title;
    const coords=document.createElement('p');
    coords.className='world-coordinates';
    coords.textContent=`X: ${marker.x} · Y: ${marker.y}`;
    const detail=document.createElement('p');
    const action=document.createElement('button');
    action.type='button';action.className='world-action';
    if(marker.kind==='own'){
      detail.textContent='Уровень замка: '+marker.level+'. Ваше владение закреплено на сервере.';
      action.textContent='Открыть свой замок';action.addEventListener('click',()=>this.controls.onHome());
    }else if(marker.kind==='player'){
      detail.textContent='Уровень замка: '+marker.level+'. Взаимодействия с другими игроками появятся позже.';
      action.textContent='Взаимодействия недоступны';action.disabled=true;
    }else{
      const mission=K.missions[marker.missionId!];
      detail.textContent=`Требуемая сила: ${mission.power} · Время похода: ${mission.time} с`;
      action.textContent='Перейти к походам';action.addEventListener('click',()=>this.controls.onTrips(marker.missionId!));
    }
    this.info.append(eyebrow,name,coords,detail,action);
  }
}
