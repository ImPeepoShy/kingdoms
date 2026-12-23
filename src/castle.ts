import Phaser from 'phaser';
import fortUrl from '../assets/castle/stockade-I-perimeter.png';
import side0CornerUrl from '../assets/castle/stockade-I-detail-side-0-corner-junction.png';
import side0GateUrl from '../assets/castle/stockade-I-detail-side-0-gate-junction.png';
import side0WatchUrl from '../assets/castle/stockade-I-detail-side-0-watch-junction.png';
import side1CornerUrl from '../assets/castle/stockade-I-detail-side-1-corner-junction.png';
import side1WatchUrl from '../assets/castle/stockade-I-detail-side-1-watch-junction.png';
import side2CornerUrl from '../assets/castle/stockade-I-detail-side-2-corner-junction.png';
import side2WatchUrl from '../assets/castle/stockade-I-detail-side-2-watch-junction.png';
import side3CornerUrl from '../assets/castle/stockade-I-detail-side-3-corner-junction.png';
import side3WatchUrl from '../assets/castle/stockade-I-detail-side-3-watch-junction.png';
import detailPlacement from '../assets/castle/stockade-I-detail.json';
import vergesUrl from '../assets/terrain/fortress-verges-hi.png';
import { Kingdom as K, type GameState, type Placement, type Plot } from './rules.ts';
import { mapWidth, mapHeight, project, unproject, footprint } from './projection.ts';
import { buildingSprite, buildingSprites, upgradedKeep } from './building-assets.ts';
import { spriteFrame, type SpriteCrop } from './sprite-frame.ts';
export { buildingSprite } from './building-assets.ts';
import { terrainScenery } from './terrain.ts';
import { CastleLod } from './castle-lod.ts';
import { CASTLE_LODS } from './castle-lod-assets.ts';
import {ACTIVE_FPS,IDLE_FPS,WORLD_FPS} from './castle-lod-policy.ts';

interface CastleControls {
  state(): GameState;
  inspect(id: number): void;
  placementChanged(plan: Placement | null, issue: string, following: boolean): void;
  place(plan: Placement): Promise<boolean>;
  committed(isNew: boolean): void;
  notify(message: string): void;
}

interface MapDrag {
  pointer: number;
  button: number | null;
  target: number | undefined;
  lastX: number;
  lastY: number;
  active: boolean;
}

const minZoom = 0.8;
const maxZoom = 2.4;
const stockadeDetails = [
  [side0CornerUrl, detailPlacement['side-0-corner-junction']],
  [side0GateUrl, detailPlacement['side-0-gate-junction']],
  [side0WatchUrl, detailPlacement['side-0-watch-junction']],
  [side1CornerUrl, detailPlacement['side-1-corner-junction']],
  [side1WatchUrl, detailPlacement['side-1-watch-junction']],
  [side2CornerUrl, detailPlacement['side-2-corner-junction']],
  [side2WatchUrl, detailPlacement['side-2-watch-junction']],
  [side3CornerUrl, detailPlacement['side-3-corner-junction']],
  [side3WatchUrl, detailPlacement['side-3-watch-junction']],
].map(([url, placement]) => ({ url: url as string, ...(placement as typeof detailPlacement['side-0-corner-junction']) }))
  .sort((a, b) => a.y - b.y);
// Project Blender's camera target back to the ground plane.
function placeRender(image: Phaser.GameObjects.Image, center: { x: number; y: number },
  span: number, elevation: number, scale = 1, crop?: SpriteCrop) {
  const frame = spriteFrame(span, elevation, scale, crop);
  image.setOrigin(frame.originX, frame.originY).setPosition(center.x, center.y).setDisplaySize(frame.width, frame.height);
}

export class CastleScene extends Phaser.Scene {
  private ready = false;
  private lod!:CastleLod;
  private lodFrame=0;
  private idleTimer:ReturnType<typeof setTimeout>|null=null;
  private frameLimitQueued=false;
  private targetFrameLimit=30;
  private siteVisuals=new Map<number,{key:string;container:Phaser.GameObjects.Container}>();
  private zoom = 1;
  private plan: Placement | null = null;
  private followingPointer = false;
  private placementPending = false;
  private drag: MapDrag | null = null;
  private grid!: Phaser.GameObjects.Graphics;
  private buildings!: Phaser.GameObjects.Layer;
  private occupiedHighlights!:Phaser.GameObjects.Graphics;
  private highlights!: Phaser.GameObjects.Graphics;
  private ghostShadow!: Phaser.GameObjects.Image;
  private ghost!: Phaser.GameObjects.Image;
  private hoverLabel!: Phaser.GameObjects.Container;
  private labelFrame!: Phaser.GameObjects.Rectangle;
  private labelName!: Phaser.GameObjects.Text;
  private labelBadge!: Phaser.GameObjects.Rectangle;
  private labelLevel!: Phaser.GameObjects.Text;

  constructor(
    private readonly viewport: HTMLElement,
    private readonly stage: HTMLElement,
    private readonly controls: CastleControls,
  ) {
    super('castle');
  }

  preload() {
    this.lod=new CastleLod(this,CASTLE_LODS);
    this.lod.preload();
    // Shadows are already compact, and their original full-square anchors match
    // all detail variants. Only the small base textures are preloaded.
    for(const {shadowUrl} of [...buildingSprites,upgradedKeep])this.load.image(shadowUrl,shadowUrl);
  }
  create() {
    this.lod.start();
    const ground = this.lod.add(mapWidth / 2, mapHeight / 2, vergesUrl);
    ground.setScale(Math.max(mapWidth / ground.width, mapHeight / ground.height));
    for (const { url, x, y, size, elevation } of terrainScenery()) {
      placeRender(this.lod.add(0, 0, url), { x, y }, size, elevation);
    }
    const fort = this.lod.add(0, 0, fortUrl);
    // The exported stockade uses the original courtyard placement and camera.
    const courtyard = project(K.cols / 2, K.rows / 2);
    const stockadeScale = 1.16;
    placeRender(fort, { x: courtyard.x, y: courtyard.y + 58 }, 72, 2, stockadeScale);
    const corner = fort.getTopLeft();
    for (const { url, x, y, span, elevation } of stockadeDetails) {
      const anchor = { x: corner.x + x * fort.displayWidth, y: corner.y + y * fort.displayHeight };
      placeRender(this.lod.add(0, 0, url), anchor, span, elevation, stockadeScale);
    }
    this.grid = this.add.graphics().setVisible(false);
    this.occupiedHighlights=this.add.graphics();
    this.highlights = this.add.graphics();
    this.buildings = this.add.layer();
    this.ghostShadow = this.add.image(0, 0, buildingSprites[0].shadowUrl).setAlpha(0.8).setVisible(false);
    this.ghost = this.lod.add(0, 0, buildingSprites[0].detailUrl,false).setAlpha(0.8).setVisible(false);
    this.createHoverLabel();

    this.grid.lineStyle(1.2, 0xfff0c8, 0.58);
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      const a = project(x1, y1);
      const b = project(x2, y2);
      this.grid.lineBetween(a.x, a.y, b.x, b.y);
    };
    for (let x = 0; x <= K.cols; x++) line(x, 0, x, K.rows);
    for (let y = 0; y <= K.rows; y++) line(0, y, K.cols, y);

    this.input.on('pointerdown', this.pointerDown, this);
    this.input.on('pointermove', this.pointerMove, this);
    this.input.on('pointerup', this.pointerUp, this);
    this.input.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      if (this.drag?.pointer === pointer.id) this.clearDrag();
    });
    this.input.on('gameout', () => this.hoverLabel.setVisible(false));
    this.input.setDefaultCursor('grab');
    this.cameras.main.setOrigin(0);
    const updateView = () => this.syncView();
    const activity=()=>this.bumpActivity();
    // Browser input raises the frame limit immediately, before Phaser's next step.
    for(const event of ['pointermove','pointerdown','pointerup','wheel','touchstart'])
      this.viewport.addEventListener(event,activity,{passive:true,capture:true});
    this.events.on('wake',()=>{this.resizeView();this.bumpActivity();});
    const resizeView = () => this.resizeView();
    const resizeObserver = new ResizeObserver(resizeView);
    resizeObserver.observe(this.viewport);
    const stopDrag = () => this.clearDrag();
    const zoomWithWheel = (event: WheelEvent) => this.zoomWithWheel(event);
    this.viewport.addEventListener('scroll', updateView, { passive: true });
    this.viewport.addEventListener('wheel', zoomWithWheel, { passive: false });
    this.stage.addEventListener('touchcancel', stopDrag, { passive: true });
    window.addEventListener('resize', resizeView);
    window.addEventListener('blur', stopDrag);
    this.events.once('shutdown', () => {
      resizeObserver.disconnect();
      for(const event of ['pointermove','pointerdown','pointerup','wheel','touchstart'])
        this.viewport.removeEventListener(event,activity,true);
      if(this.idleTimer)clearTimeout(this.idleTimer);
      if(this.lodFrame)cancelAnimationFrame(this.lodFrame);
      this.ready=false;
      this.siteVisuals.clear();
      this.viewport.removeEventListener('scroll', updateView);
      this.viewport.removeEventListener('wheel', zoomWithWheel);
      this.stage.removeEventListener('touchcancel', stopDrag);
      window.removeEventListener('resize', resizeView);
      window.removeEventListener('blur', stopDrag);
      this.clearDrag();
    });
    this.ready = true;
    if(this.viewport.hidden)this.setFrameLimit(WORLD_FPS);
    this.resizeView();
    this.refresh();
    this.centerCastle();
  }

  private setFrameLimit(limit:number){
    this.targetFrameLimit=limit;
    if(this.frameLimitQueued)return;
    this.frameLimitQueued=true;
    // TimeStep restarts requestAnimationFrame when changing the limit. Do not
    // restart it from inside its own step, which would schedule duplicate loops.
    queueMicrotask(()=>{
      this.frameLimitQueued=false;
      if(this.ready&&this.game.loop.fpsLimit!==this.targetFrameLimit)
        this.game.loop.setFPSLimit(this.targetFrameLimit);
    });
  }

  private bumpActivity(){
    if(!this.ready||this.viewport.hidden||document.hidden)return;
    this.setFrameLimit(ACTIVE_FPS);
    if(this.idleTimer)clearTimeout(this.idleTimer);
    this.idleTimer=setTimeout(()=>{
      this.idleTimer=null;
      const limit=this.viewport.hidden?WORLD_FPS:IDLE_FPS;
      this.setFrameLimit(limit);
    },400);
  }

  private scheduleLod(){
    if(!this.ready||this.lodFrame)return;
    this.lodFrame=requestAnimationFrame(()=>{
      this.lodFrame=0;
      if(this.ready)this.lod.sync(this.cameras.main,!this.viewport.hidden&&!document.hidden);
    });
  }

  private resizeView() {
    const { clientWidth, clientHeight } = this.viewport;
    if (!clientWidth || !clientHeight) return;
    const density = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(clientWidth, clientHeight));
    const width = Math.round(clientWidth * density);
    const height = Math.round(clientHeight * density);
    if (this.scale.width !== width || this.scale.height !== height) this.scale.resize(width, height);
    this.syncView();
  }

  private syncView() {
    const stage = this.stage.getBoundingClientRect();
    const canvas = this.game.canvas.getBoundingClientRect();
    if (!stage.width || !stage.height || !canvas.width || !canvas.height) return;
    const scaleX = stage.width / mapWidth;
    const scaleY = stage.height / mapHeight;
    this.scale.updateBounds();
    // Keep the frame buffer viewport-sized and let the camera redraw at each zoom.
    this.cameras.main
      .setZoom(scaleX * this.scale.baseSize.width / canvas.width, scaleY * this.scale.baseSize.height / canvas.height)
      .setScroll((canvas.left - stage.left) / scaleX, (canvas.top - stage.top) / scaleY);
+
    this.scheduleLod();
  }

  private cellAtCanvasPoint(x: number, y: number) {
    const camera = this.cameras.main;
    return unproject(camera.scrollX + x / camera.zoomX, camera.scrollY + y / camera.zoomY);
  }

  centerCastle() {
    const castle = this.controls.state().sites[3];
    this.scrollToPlot(castle);
  }

  private scrollToPlot(plot: Plot) {
    const half = K.size(plot.type) / 2;
    const center = project(plot.x + half, plot.y + half);
    const stageBounds = this.stage.getBoundingClientRect();
    const viewportBounds = this.viewport.getBoundingClientRect();
    this.viewport.scrollBy(
      stageBounds.left + stageBounds.width * center.x / mapWidth - viewportBounds.left - viewportBounds.width / 2,
      stageBounds.top + stageBounds.height * center.y / mapHeight - viewportBounds.top - viewportBounds.height / 2,
    );
    if (this.ready) this.syncView();
  }

  private positionImage(image: Phaser.GameObjects.Image, shadow: Phaser.GameObjects.Image, plot: Plot, level: number) {
    const width = K.size(plot.type);
    const center = project(plot.x + width / 2, plot.y + width / 2);
    const { span, elevation, crop } = buildingSprite(plot.type, level);
    placeRender(shadow, center, span, elevation);
    placeRender(image, center, span, elevation, 1, crop);
    return center;
  }

  sleepForWorld(): boolean {
    if (!this.ready || !this.scene.isActive('castle')) return false;
    if(this.idleTimer){clearTimeout(this.idleTimer);this.idleTimer=null;}
    this.lod.sync(this.cameras.main,false);
    this.setFrameLimit(WORLD_FPS);
    this.scene.sleep('castle');
    return true;
  }

  syncServerState() {
    this.refresh();
    if (this.plan && !this.placementPending) this.preview();
  }

  refresh() {
    if (!this.ready) return;
    const state = this.controls.state();
    this.hoverLabel.setVisible(false);
    const current=new Set<number>();
    state.sites.forEach((plot,id)=>{
      current.add(id);
      const level=state.levels[id],key=[plot.type,plot.x,plot.y,level].join(':');
      const old=this.siteVisuals.get(id);
      if(old?.key===key){
        old.container.setAlpha(this.plan?.id===id ? .22 : 1);
        return;
      }
      if(old)old.container.destroy();
      const art=buildingSprite(plot.type,level);
      const shadow=this.add.image(0,0,art.shadowUrl);
      const image=this.lod.add(0,0,art.detailUrl);
      const center=this.positionImage(image,shadow,plot,level);
      const container=this.add.container(0,0,[shadow,image]).setDepth(center.y);
      // The hit mask comes from a compact CPU-side alpha array. It scales with
      // the current texture, so pointer movement never reads back a giant image.
      image.setInteractive({
        cursor:'grab',
        hitArea:new Phaser.Geom.Rectangle(0,0,1,1),
        hitAreaCallback:(_area:unknown,x:number,y:number)=>this.lod.hit(image,x,y)
      }).setData('site',id);
      image.on('pointerover',(pointer:Phaser.Input.Pointer)=>{
        if(pointer.wasTouch||this.plan||this.drag?.active)return;
        image.setTint(0xffedc4);
        const near=project(plot.x+K.size(plot.type),plot.y+K.size(plot.type));
        this.showHoverLabel(image.x,near.y,K.buildings[plot.type],plot.type===3?level:null,id);
      });
      image.on('pointerout',()=>{
        image.clearTint();
        if(this.hoverLabel.getData('site')===id)this.hoverLabel.setVisible(false);
      });
      container.setAlpha(this.plan?.id===id ? .22 : 1);
      this.buildings.add(container);
      this.siteVisuals.set(id,{key,container});
    });
    for(const [id,entry] of this.siteVisuals)if(!current.has(id)){
      entry.container.destroy();
      this.siteVisuals.delete(id);
    }
+
    this.scheduleLod();
  }
  private createHoverLabel() {
    this.labelFrame = this.add.rectangle(0, 0, 1, 27, 0xeadcba).setStrokeStyle(1.4, 0x796441);
    this.labelName = this.add.text(0, 0, '', {
      fontFamily: 'Georgia', fontSize: '18px', fontStyle: 'bold', color: '#30291e', resolution: 2,
    }).setOrigin(0, 0.5);
    this.labelBadge = this.add.rectangle(0, 0, 24, 21, 0x294b42);
    this.labelLevel = this.add.text(0, 0, '', {
      fontFamily: 'Georgia', fontSize: '16px', fontStyle: 'bold', color: '#f4e3ba', resolution: 2,
    }).setOrigin(0.5);
    this.hoverLabel = this.add.container(0, 0, [
      this.labelFrame, this.labelName, this.labelBadge, this.labelLevel,
    ]).setVisible(false);
  }

  private showHoverLabel(x: number, y: number, title: string, level: number | null, id: number) {
    this.labelName.setText(title);
    const width = this.labelName.width + (level===null?18:42);
    this.labelFrame.setSize(width, 27);
    this.labelName.setX(9 - width / 2);
    this.labelBadge.setX(width / 2 - 16).setVisible(level!==null);
    this.labelLevel.setText(level===null?'':String(level)).setX(this.labelBadge.x).setVisible(level!==null);
    this.hoverLabel.setPosition(x, y + 13).setData('site', id).setVisible(true);
  }

  startBuild(type: number) {
    if (!this.ready) return this.controls.notify('Карта загружается');
    const state = this.controls.state();
    if (!K.canBuild(state,type)) return;
    const stageBounds = this.stage.getBoundingClientRect();
    const viewportBounds = this.viewport.getBoundingClientRect();
    const center = unproject(
      (viewportBounds.left + viewportBounds.width / 2 - stageBounds.left) * mapWidth / stageBounds.width,
      (viewportBounds.top + viewportBounds.height / 2 - stageBounds.top) * mapHeight / stageBounds.height,
    );
    const size = K.size(type);
    let best: Placement | null = null;
    let distance = Infinity;
    for (let y = 0; y <= K.rows - size; y++) {
      for (let x = 0; x <= K.cols - size; x++) {
        const candidate = { type, x, y, id: null };
        const gap = Math.hypot(x + size / 2 - center.x, y + size / 2 - center.y);
        if (gap < distance && !K.blocked(state, candidate)) {
          best = candidate;
          distance = gap;
        }
      }
    }
    if (best) this.beginPlacement(best);
    else this.controls.notify('Нет свободного участка 4 × 4');
  }

  startMove(id: number) {
    const plot = this.controls.state().sites[id];
    if (this.ready && plot) this.beginPlacement({ ...plot, id });
  }

  private beginPlacement(plan: Placement) {
    this.plan = plan;
    this.followingPointer = plan.id !== null;
    this.grid.setVisible(true);
    const level = plan.id === null ? 1 : this.controls.state().levels[plan.id];
    const art = buildingSprite(plan.type, level);
    this.ghostShadow.setTexture(art.shadowUrl).setVisible(true);
    this.lod.setAsset(this.ghost,art.detailUrl);
    this.ghost.setVisible(true);
    this.refresh();
    this.preview();
    this.scrollToPlot(plan);
  }

  private preview() {
    if (!this.plan) return;
    const state = this.controls.state();
    const issue = K.blocked(state, this.plan);
    this.highlights.clear();

    this.highlights.fillStyle(issue ? 0xf1574b : 0x97e9a1, 0.72);
    this.fillFootprint(this.plan);
    const level = this.plan.id === null ? 1 : state.levels[this.plan.id];
    this.positionImage(this.ghost, this.ghostShadow, this.plan, level);
+
    this.scheduleLod();
    this.controls.placementChanged(this.plan, issue, this.followingPointer);
  }

  private redrawOccupied(){
    this.occupiedHighlights.clear();
    if(!this.plan)return;
    this.occupiedHighlights.fillStyle(0x79382c,0.35);
    this.controls.state().sites.forEach((plot,id)=>{
      if(id!==this.plan?.id)this.fillFootprint(plot,this.occupiedHighlights);
    });
  }

  private fillFootprint(plot: Plot,graphics=this.highlights) {
    const [first, ...rest] = footprint(plot.x, plot.y, K.size(plot.type));
    graphics.beginPath().moveTo(first.x, first.y);
    for (const point of rest) graphics.lineTo(point.x, point.y);
    graphics.closePath().fillPath();
  }

  nudge(dx: number, dy: number) {
    if (!this.plan || this.placementPending) return;
    this.followingPointer = false;
    this.updatePlan(this.plan.x + dx, this.plan.y + dy);
    this.scrollToPlot(this.plan);
  }

  async confirmPlacement() {
    if (!this.plan || this.followingPointer || this.placementPending) return;
    const plan = { ...this.plan };
    const isNew = plan.id === null;
    this.placementPending = true;
    this.controls.placementChanged(this.plan, 'Сервер подтверждает действие…', true);
    let ok = false;
    try { ok = await this.controls.place(plan); }
    finally { this.placementPending = false; }
    if (ok) {
      this.cancelPlacement();
      this.controls.committed(isNew);
    } else {
      this.preview();
    }
  }

  cancelPlacement() {
    if (!this.plan || this.placementPending) return;
    this.plan = null;
    this.followingPointer = false;
    this.clearDrag();
    this.grid.setVisible(false);
    this.ghostShadow.setVisible(false);
    this.ghost.setVisible(false);
    this.highlights.clear();
    this.controls.placementChanged(null, '', false);
    this.refresh();
  }

  private updatePlan(x: number, y: number) {
    if (!this.plan || this.placementPending) return;
    this.plan.x = Math.round(x);
    this.plan.y = Math.round(y);
    this.preview();
  }

  private pointerDown(pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]) {
    if (this.drag || this.placementPending) return;
    const event = pointer.event;
    const mouse = !pointer.wasTouch && event instanceof MouseEvent ? event : null;
    if (mouse ? mouse.button !== 0 && mouse.button !== 1 : !pointer.leftButtonDown()) return;
    this.drag = {
      pointer: pointer.id,
      button: mouse?.button ?? null,
      target: hits[0]?.getData('site') as number | undefined,
      lastX: mouse?.clientX ?? pointer.x,
      lastY: mouse?.clientY ?? pointer.y,
      active: false,
    };
  }

  private pointerMove(pointer: Phaser.Input.Pointer) {
    const drag = this.drag;
    if (!drag) {
      if (this.followingPointer && !pointer.wasTouch) this.followCursor(pointer.x, pointer.y);
      return;
    }
    if (drag.pointer !== pointer.id) return;
    if (drag.button === null) {
      const { x, y } = this.scale.displayScale;
      if (Math.hypot((pointer.x - drag.lastX) / x, (pointer.y - drag.lastY) / y) >= 8) drag.active = true;
      return;
    }
    if (!(pointer.event instanceof MouseEvent)) return;
    const held = drag.button === 1 ? pointer.middleButtonDown() : pointer.leftButtonDown();
    if (held) this.panMap(drag, pointer.event);
    else this.clearDrag();
  }

  private pointerUp(pointer: Phaser.Input.Pointer) {
    const drag = this.drag;
    if (!drag || drag.pointer !== pointer.id) return;
    if (drag.button !== null) {
      if (!(pointer.event instanceof MouseEvent) || pointer.event.button !== drag.button) return;
      this.panMap(drag, pointer.event);
    }
    this.clearDrag();
    if (drag.active || drag.button === 1) return;
    if (this.plan) this.selectPlot(pointer);
    else if (drag.target !== undefined) {
      this.hoverLabel.setVisible(false);
      this.controls.inspect(drag.target);
    }
  }

  private selectPlot(pointer: Phaser.Input.Pointer) {
    if (!this.plan) return;
    const cell = this.cellAtCanvasPoint(pointer.x, pointer.y);
    const half = K.size(this.plan.type) / 2;
    const x = Math.round(cell.x - half);
    const y = Math.round(cell.y - half);
    if (!K.blocked(this.controls.state(), { ...this.plan, x, y })) {
      this.followingPointer = false;
    }
    this.updatePlan(x, y);
  }

  private followCursor(x: number, y: number) {
    if (!this.followingPointer || !this.plan) return;
    const cell = this.cellAtCanvasPoint(x, y);
    const half = K.size(this.plan.type) / 2;
    const plotX = Math.round(cell.x - half);
    const plotY = Math.round(cell.y - half);
    if (plotX !== this.plan.x || plotY !== this.plan.y) this.updatePlan(plotX, plotY);
  }

  private followMouse(event: MouseEvent) {
    if (!this.followingPointer) return;
    this.followCursor(this.scale.transformX(event.pageX), this.scale.transformY(event.pageY));
  }

  private panMap(drag: MapDrag, mouse: MouseEvent) {
    // Use screen pixels because scrolling changes the canvas origin mid-gesture.
    const dx = mouse.clientX - drag.lastX;
    const dy = mouse.clientY - drag.lastY;
    if (!drag.active && Math.hypot(dx, dy) < 6) return;
    drag.active = true;
    this.hoverLabel.setVisible(false);
    drag.lastX = mouse.clientX;
    drag.lastY = mouse.clientY;
    this.viewport.classList.add('map-panning');
    this.viewport.scrollBy(-dx, -dy);
    this.syncView();
    this.followMouse(mouse);
  }

  private zoomWithWheel(event: WheelEvent) {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? this.viewport.clientHeight : 1;
    const nextZoom = Phaser.Math.Clamp(this.zoom * Math.exp(-event.deltaY * unit * 0.0015), minZoom, maxZoom);
    if (nextZoom === this.zoom) return;

    const before = this.stage.getBoundingClientRect();
    const anchorX = (event.clientX - before.left) / before.width;
    const anchorY = (event.clientY - before.top) / before.height;
    this.zoom = nextZoom;
    this.stage.style.setProperty('--map-zoom', String(nextZoom));
    const after = this.stage.getBoundingClientRect();
    this.viewport.scrollBy(
      after.left + after.width * anchorX - event.clientX,
      after.top + after.height * anchorY - event.clientY,
    );
    this.syncView();
    this.followMouse(event);
  }

  private clearDrag() {
    this.drag = null;
    this.viewport.classList.remove('map-panning');
  }
}
