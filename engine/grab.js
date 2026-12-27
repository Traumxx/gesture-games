import { CONFIG } from './config.js';

export class Grab {
  constructor(frames = CONFIG.pose.voteFrames) {
    this.frames = frames;
    this.held = false;
    this.interrupt();
  }

  interrupt() {
    this.count = 0;
    this.startedAt = null;
  }

  update(rawPose, frameTime) {
    const expected = this.held ? 'OPEN' : 'FIST';
    if (rawPose !== expected) {
      this.interrupt();
      return null;
    }
    if (this.count === 0) this.startedAt = frameTime;
    if (++this.count < this.frames) return null;
    const startedAt = this.startedAt;
    this.interrupt();
    this.held = !this.held;
    return { type: this.held ? 'grab' : 'release', startedAt };
  }
}
