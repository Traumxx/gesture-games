import { CONFIG } from './config.js';
import { dist, fingerOut, flatDist, palm, TIP_INDICES } from './geometry.js';

export function touchingFinger(landmarks, config = CONFIG.pinch) {
  const [nearest, next] = TIP_INDICES.slice(1)
    .map(tip => ({ tip, distance: flatDist(landmarks, 4, tip) }))
    .sort((a, b) => a.distance - b.distance);
  if (nearest.distance >= config.press || next.distance <= nearest.distance * config.nearestRatio ||
      !fingerOut(landmarks, nearest.tip) ||
      dist(landmarks[4], landmarks[nearest.tip]) / palm(landmarks) >= config.depthMax) {
    return null;
  }
  return nearest.tip;
}

export class Pinch {
  constructor(config = CONFIG.pinch) {
    this.config = config;
    this.reset();
  }

  reset(requireNeutral = false) {
    this.startedAt = null;
    this.held = false;
    this.armed = !requireNeutral;
  }

  update(landmarks, frameTime, touching = touchingFinger(landmarks, this.config)) {
    const { release, depthMax, releaseDepthMargin, holdMs } = this.config;
    const neutral = flatDist(landmarks, 4, 8) > release ||
      dist(landmarks[4], landmarks[8]) / palm(landmarks) > depthMax + releaseDepthMargin ||
      !fingerOut(landmarks, 8);
    if (!this.armed || this.held) {
      if (!neutral) return null;
      const wasHeld = this.held;
      this.reset();
      return wasHeld ? { type: 'up' } : null;
    }
    if (touching !== 8) {
      this.startedAt = null;
      return null;
    }
    if (this.startedAt === null || frameTime < this.startedAt || frameTime - this.startedAt > CONFIG.distance.maxSampleGapMs) this.startedAt = frameTime;
    if (frameTime - this.startedAt < holdMs) return null;
    this.held = true;
    return { type: 'down', startedAt: this.startedAt };
  }
}
