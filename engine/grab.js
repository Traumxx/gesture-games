import { CONFIG } from './config.js';

export class Grab {
  constructor(holdMs = CONFIG.pose.holdMs) {
    this.holdMs = holdMs;
    this.held = false;
    this.interrupt();
  }

  interrupt() {
    this.last = null;
    this.startedAt = null;
  }

  update(rawPose, frameTime) {
    const expected = this.held ? 'OPEN' : 'FIST';
    if (rawPose !== expected) {
      this.interrupt();
      return null;
    }
    if (this.last === null || frameTime - this.last > CONFIG.distance.maxSampleGapMs || frameTime < this.last) this.startedAt = frameTime;
    this.last = frameTime;
    if (frameTime - this.startedAt < this.holdMs) return null;
    const startedAt = this.startedAt;
    this.interrupt();
    this.held = !this.held;
    return { type: this.held ? 'grab' : 'release', startedAt };
  }
}
