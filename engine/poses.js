import { CONFIG } from './config.js';
import { fingersUp, thumbRatio } from './geometry.js';
import { touchingFinger } from './pinch.js';

export function classifyPose(landmarks, touching = touchingFinger(landmarks)) {
  const [thumb, index, middle, ring, pinky] = fingersUp(landmarks);
  const indexOnly = index && !middle && !ring && !pinky;
  const ratio = thumbRatio(landmarks);
  const thumbRaised = ratio > CONFIG.pose.thumbRaisedRatio;
  const thumbLowered = ratio < CONFIG.pose.thumbLoweredRatio;
  let pose = 'UNKNOWN';
  if (thumb && index && middle && ring && pinky) pose = 'OPEN';
  else if (touching !== null) pose = 'PINCH';
  else if (!index && !middle && !ring && !pinky) pose = 'FIST';
  else if (indexOnly) pose = thumbRaised ? 'GUN' : 'POINT';
  return { pose, index, indexOnly, thumbRaised, thumbLowered };
}

export class PoseVote {
  constructor(holdMs = CONFIG.pose.holdMs) {
    this.holdMs = holdMs;
    this.reset();
  }
  reset() {
    this.value = 'UNKNOWN';
    this.pending = null;
    this.last = null;
  }
  update(pose, time) {
    if (this.last !== null && (time < this.last || time - this.last > CONFIG.distance.maxSampleGapMs)) this.reset();
    if (pose !== this.pending) {
      this.pending = pose;
      this.since = time;
    }
    this.last = time;
    const delay = pose === 'PINCH' ? CONFIG.pinch.holdMs : this.holdMs;
    if (time - this.since >= delay) this.value = pose;
    return this.value;
  }
}
