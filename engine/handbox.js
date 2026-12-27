import { CONFIG } from './config.js';
import { OneEuro } from './filters.js';

const clamp = value => Math.max(0, Math.min(1, value));

export class HandBox {
  constructor(config = CONFIG.box, filter = CONFIG.filter) {
    this.config = config;
    this.fx = new OneEuro(filter);
    this.fy = new OneEuro(filter);
    this.center = null;
    this.position = null;
  }

  lost() {
    this.fx.reset();
    this.fy.reset();
    this.position = null;
  }

  update(point, frameTime, camera, viewport, anchor = null) {
    if (anchor) this.lost();
    const filtered = {
      x: this.fx.update(point.x * camera.width, frameTime / 1000) / camera.width,
      y: this.fy.update(point.y * camera.height, frameTime / 1000) / camera.height,
    };
    const boxWidth = this.config.size * viewport.width / (viewport.fullWidth ?? viewport.width);
    const boxHeight = boxWidth * viewport.height / viewport.width * camera.width / camera.height;
    if (anchor) {
      this.center = {
        x: filtered.x - ((anchor.x - viewport.x) / viewport.width - 0.5) * boxWidth,
        y: filtered.y - (anchor.y / viewport.height - 0.5) * boxHeight,
      };
    }
    this.center ??= { ...filtered };
    const nx = (filtered.x - this.center.x) / boxWidth + 0.5;
    const ny = (filtered.y - this.center.y) / boxHeight + 0.5;
    this.center.x += (nx - clamp(nx)) * boxWidth;
    this.center.y += (ny - clamp(ny)) * boxHeight;
    const target = { x: viewport.x + clamp(nx) * viewport.width, y: clamp(ny) * viewport.height };
    if (this.position === null) {
      this.position = target;
    } else {
      const dx = target.x - this.position.x;
      const dy = target.y - this.position.y;
      const distance = Math.hypot(dx, dy);
      if (distance > this.config.stickyPixels) {
        const weight = (distance - this.config.stickyPixels) / distance;
        this.position = { x: this.position.x + dx * weight, y: this.position.y + dy * weight };
      }
    }
    return this.position;
  }
}
