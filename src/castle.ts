import Phaser from 'phaser';
import fortUrl from '../assets/castle/fortifications.png';
import lumberUrl from '../assets/castle/lumber.png';
import quarryUrl from '../assets/castle/quarry.png';
import farmUrl from '../assets/castle/farmhouse.png';
import timberKeep from '../assets/castle/keep-timber.png';
import manorKeep from '../assets/castle/keep-manor.png';
import donjonKeep from '../assets/castle/keep-donjon.png';
import keepUrl from '../assets/castle/keep.png';
import citadelKeep from '../assets/castle/keep-citadel.png';
import barracksUrl from '../assets/castle/barracks.png';
import vergesUrl from '../assets/terrain/fortress-verges.png';
import { Kingdom as K, type GameState, type Placement, type Plot } from './rules.ts';
import { mapWidth, mapHeight, project, unproject, footprint, wallSlope, cellPixels } from './projection.ts';
import { createTerrain, landscapeSprites } from './terrain.ts';
import { appearanceStage } from './appearance.ts';

interface CastleControls {
  state(): GameState;
  inspect(id: number): void;
  placementChanged(plan: Placement | null, issue: string, following: boolean): void;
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
const buildingSprites = [
  { url: lumberUrl, span: 9, elevation: 1.7 },
  { url: quarryUrl, span: 9, elevation: 1.7 },
  { url: farmUrl, span: 9, elevation: 1.7 },
  { url: keepUrl, span: 20, elevation: 4.2 },
  { url: barracksUrl, span: 12, elevation: 1.9 },
];
const keepStages = [
  { url: timberKeep, span: 15, elevation: 3 },
  { url: manorKeep, span: 15, elevation: 3 },
  { url: donjonKeep, span: 20, elevation: 4.2 },
  buildingSprites[3],
  { url: citadelKeep, span: 25, elevation: 5.5 },
];

function buildingSprite(type: number, level: number) {
  return type === 3 ? keepStages[appearanceStage(level)] : buildingSprites[type];
}

// Project Blender's camera target back to the ground plane.
function placeRender(image: Phaser.GameObjects.Image, center: { x: number; y: number },
  span: number, elevation: number, scale = 1) {
  const size = span * cellPixels * scale;
  const baseline = 0.5 + elevation * Math.sqrt(1 - wallSlope ** 2) / span;
  image.setOrigin(0.5, baseline).setPosition(center.x, center.y).setDisplaySize(size, size);
}

export class CastleScene extends Phaser.Scene {
  private ready = false;
  private zoom = 1;
  private plan: Placement | null = null;
  private followingPointer = false;
  private drag: MapDrag | null = null;
  private grid!: Phaser.GameObjects.Graphics;
  private buildings!: Phaser.GameObjects.Layer;
  private highlights!: Phaser.GameObjects.Graphics;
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
    this.load.image('fortifications', fortUrl);
    this.load.image('fortress-verges', vergesUrl);
    for (const url of landscapeSprites) this.load.image(url, url);
    for (const { url } of [...buildingSprites.slice(0, 3), buildingSprites[4], ...keepStages]) {
      this.load.image(url, url);
    }
  }

  create() {
    if (!this.textures.exists('grounds')) {
      const source = (key: string) => this.textures.get(key).getSourceImage() as HTMLImageElement;
      this.textures.addCanvas('grounds', createTerrain(source('fortress-verges'), source));
    }
    this.add.image(0, 0, 'grounds').setOrigin(0).setDisplaySize(mapWidth, mapHeight);
    const fort = this.add.image(0, 0, 'fortifications');
    // Keep the near battlements and standard below the last buildable cell.
    const courtyard = project(K.cols / 2, K.rows / 2);
    placeRender(fort, { x: courtyard.x, y: courtyard.y + 58 }, 72, 2, 1.16);
    this.grid = this.add.graphics().setVisible(false);
    this.highlights = this.add.graphics();
    this.buildings = this.add.layer();
    this.ghost = this.add.image(0, 0, buildingSprites[0].url).setAlpha(0.8).setVisible(false);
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
    const updateBounds = () => this.scale.updateBounds();
    const stopDrag = () => this.clearDrag();
    const zoomWithWheel = (event: WheelEvent) => this.zoomWithWheel(event);
    this.viewport.addEventListener('scroll', updateBounds, { passive: true });
    this.viewport.addEventListener('wheel', zoomWithWheel, { passive: false });
    this.stage.addEventListener('touchcancel', stopDrag, { passive: true });
    window.addEventListener('blur', stopDrag);
    this.events.once('shutdown', () => {
      this.viewport.removeEventListener('scroll', updateBounds);
      this.viewport.removeEventListener('wheel', zoomWithWheel);
      this.stage.removeEventListener('touchcancel', stopDrag);
      window.removeEventListener('blur', stopDrag);
      this.clearDrag();
    });
    this.ready = true;
    this.refresh();
    this.centerCastle();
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
    if (this.ready) this.scale.updateBounds();
  }

  private positionImage(image: Phaser.GameObjects.Image, plot: Plot, level: number) {
    const width = K.size(plot.type);
    const center = project(plot.x + width / 2, plot.y + width / 2);
    const { span, elevation } = buildingSprite(plot.type, level);
    placeRender(image, center, span, elevation);
    return center;
  }

  refresh() {
    if (!this.ready) return;
    const state = this.controls.state();
    this.hoverLabel.setVisible(false);
    this.buildings.removeAll(true);
    state.sites.forEach((plot, id) => {
      const level = state.levels[id];
      const image = this.add.image(0, 0, buildingSprite(plot.type, level).url);
      const center = this.positionImage(image, plot, level);
      const container = this.add.container(0, 0, [image]);
      container.setDepth(center.y);
      image.setInteractive({ cursor: 'grab', pixelPerfect: true, alphaTolerance: 210 }).setData('site', id);
      image.on('pointerover', (pointer: Phaser.Input.Pointer) => {
        if (pointer.wasTouch || this.plan || this.drag?.active) return;
        image.setTint(0xffedc4);
        const near = project(plot.x + K.size(plot.type), plot.y + K.size(plot.type));
        this.showHoverLabel(image.x, near.y, K.buildings[plot.type], state.levels[id], id);
      });
      image.on('pointerout', () => {
        image.clearTint();
        if (this.hoverLabel.getData('site') === id) this.hoverLabel.setVisible(false);
      });
      if (this.plan?.id === id) container.setAlpha(0.22);
      this.buildings.add(container);
    });
  }

  private createHoverLabel() {
    this.labelFrame = this.add.rectangle(0, 0, 1, 27, 0xeadcba).setStrokeStyle(1.4, 0x796441);
    this.labelName = this.add.text(0, 0, '', {
      fontFamily: 'Georgia', fontSize: '18px', fontStyle: 'bold', color: '#30291e',
    }).setOrigin(0, 0.5);
    this.labelBadge = this.add.rectangle(0, 0, 24, 21, 0x294b42);
    this.labelLevel = this.add.text(0, 0, '', {
      fontFamily: 'Georgia', fontSize: '16px', fontStyle: 'bold', color: '#f4e3ba',
    }).setOrigin(0.5);
    this.hoverLabel = this.add.container(0, 0, [
      this.labelFrame, this.labelName, this.labelBadge, this.labelLevel,
    ]).setVisible(false);
  }

  private showHoverLabel(x: number, y: number, title: string, level: number, id: number) {
    this.labelName.setText(title);
    const width = this.labelName.width + 42;
    this.labelFrame.setSize(width, 27);
    this.labelName.setX(9 - width / 2);
    this.labelBadge.setX(width / 2 - 16);
    this.labelLevel.setText(String(level)).setX(this.labelBadge.x);
    this.hoverLabel.setPosition(x, y + 13).setData('site', id).setVisible(true);
  }

  startBuild(type: number) {
    if (!this.ready) return this.controls.notify('Карта загружается');
    const state = this.controls.state();
    const price = K.prices[type];
    if (!price || !K.afford(state, price)) return;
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
    this.ghost.setTexture(buildingSprite(plan.type, level).url).setVisible(true);
    this.refresh();
    this.preview();
    this.scrollToPlot(plan);
  }

  private preview() {
    if (!this.plan) return;
    const state = this.controls.state();
    const issue = K.blocked(state, this.plan);
    this.highlights.clear();
    state.sites.forEach((plot, id) => {
      if (id !== this.plan?.id) {
        this.highlights.fillStyle(0x79382c, 0.35);
        this.fillFootprint(plot);
      }
    });
    this.highlights.fillStyle(issue ? 0xf1574b : 0x97e9a1, 0.72);
    this.fillFootprint(this.plan);
    const level = this.plan.id === null ? 1 : state.levels[this.plan.id];
    this.positionImage(this.ghost, this.plan, level);
    this.controls.placementChanged(this.plan, issue, this.followingPointer);
  }

  private fillFootprint(plot: Plot) {
    const [first, ...rest] = footprint(plot.x, plot.y, K.size(plot.type));
    this.highlights.beginPath().moveTo(first.x, first.y);
    for (const point of rest) this.highlights.lineTo(point.x, point.y);
    this.highlights.closePath().fillPath();
  }

  nudge(dx: number, dy: number) {
    if (!this.plan) return;
    this.followingPointer = false;
    this.updatePlan(this.plan.x + dx, this.plan.y + dy);
    this.scrollToPlot(this.plan);
  }

  confirmPlacement() {
    if (!this.plan || this.followingPointer || !K.place(this.controls.state(), this.plan, Date.now())) return;
    const isNew = this.plan.id === null;
    this.cancelPlacement();
    this.controls.committed(isNew);
  }

  cancelPlacement() {
    if (!this.plan) return;
    this.plan = null;
    this.followingPointer = false;
    this.clearDrag();
    this.grid.setVisible(false);
    this.ghost.setVisible(false);
    this.highlights.clear();
    this.controls.placementChanged(null, '', false);
    this.refresh();
  }

  private updatePlan(x: number, y: number) {
    if (!this.plan) return;
    this.plan.x = Math.round(x);
    this.plan.y = Math.round(y);
    this.preview();
  }

  private pointerDown(pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]) {
    if (this.drag) return;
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
      if (Math.hypot(pointer.x - drag.lastX, pointer.y - drag.lastY) >= 8) drag.active = true;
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
    const cell = unproject(pointer.x, pointer.y);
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
    const cell = unproject(x, y);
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
    this.scale.updateBounds();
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
    this.scale.getParentBounds();
    this.scale.refresh();
    this.followMouse(event);
  }

  private clearDrag() {
    this.drag = null;
    this.viewport.classList.remove('map-panning');
  }
}
