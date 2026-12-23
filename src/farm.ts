import Phaser from 'phaser';
import grass from '../assets/terrain/fortress-verges-hi.png';
import wall from '../assets/farm/wall.png';
import farmhouse from '../assets/farm/farmhouse.png';
import field from '../assets/farm/field.png';
import { wallSlope } from './projection.ts';

class FarmStudy extends Phaser.Scene {
  preload() {
    for (const [key, url] of Object.entries({ grass, wall, farmhouse, field })) {
      this.load.image(key, url);
    }
  }

  create() {
    const camera = this.cameras.main;
    const ground = this.add.image(0, 0, 'grass');
    // Same orthographic camera and one-unit elevation of the target as in farm.py.
    const pixels = 1024 / 12;
    const place = (name: string, x: number, y: number) => {
      this.add.image((x+y) * pixels / Math.SQRT2, (x-y) * wallSlope * pixels / Math.SQRT2, name);
    };
    place('wall', -1, 3.7);
    place('farmhouse', -2, -.25);
    place('field', 3, -.55);

    let zoom = 1;
    let fit = 1;
    const setZoom = (value: number, x = camera.width/2, y = camera.height/2) => {
      const previous = camera.zoom;
      zoom = Phaser.Math.Clamp(value, .8, 2.4);
      camera.setZoom(zoom * fit);
      camera.scrollX += (x - camera.width/2) * (1/previous - 1/camera.zoom);
      camera.scrollY += (y - camera.height/2) * (1/previous - 1/camera.zoom);
      document.querySelector('output')!.textContent = Math.round(zoom * 100) + '%';
    };
    const reset = () => {
      fit = Math.min(camera.width / 1460, camera.height / 1340);
      const width = Math.max(2400, Math.ceil(camera.width / (.8 * fit)) + 600);
      const height = Math.max(2100, Math.ceil(camera.height / (.8 * fit)) + 600);
      ground.setScale(Math.max(width / ground.width, height / ground.height));
      camera.setBounds(-width/2, -height/2, width, height);
      setZoom(1);
      camera.centerOn(0, -50);
    };
    reset();
    this.scale.on('resize', reset);
    this.input.on('wheel', (p: Phaser.Input.Pointer, _: unknown, dx: number, dy: number) => {
      setZoom(zoom * Math.exp(-dy * .0015), p.x, p.y);
    });
    this.input.setDefaultCursor('grab');
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      camera.scrollX -= (p.x - p.prevPosition.x) / camera.zoom;
      camera.scrollY -= (p.y - p.prevPosition.y) / camera.zoom;
    });
    document.getElementById('in')!.onclick = () => setZoom(zoom + .2);
    document.getElementById('out')!.onclick = () => setZoom(zoom - .2);
    document.getElementById('reset')!.onclick = reset;
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: document.querySelector('main')!,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  audio: { noAudio: true },
  scene: FarmStudy,
});
