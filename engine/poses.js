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
  constructor(frames = CONFIG.pose.voteFrames) {
    this.frames = frames;
    this.reset();
  }

  reset() {
    this.samples = [];
  }

  update(pose) {
    this.samples.push(pose);
    if (this.samples.length > this.frames) this.samples.shift();
    const counts = new Map();
    for (const sample of this.samples) counts.set(sample, (counts.get(sample) ?? 0) + 1);
    for (const [sample, count] of counts) {
      if (count > this.samples.length / 2) return sample;
    }
    return 'UNKNOWN';
  }
}
