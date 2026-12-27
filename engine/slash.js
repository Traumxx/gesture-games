import { CONFIG } from './config.js';

const dot = (a, b) => a.x * b.x + a.y * b.y;

export class Slash {
  constructor(config = CONFIG.slash) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.lastCut = null;
    this.interrupt();
  }

  interrupt() {
    this.samples = [];
    this.strokeDirection = null;
  }

  update(point, palmLength, frameTime, mappedPoint = point) {
    const { windowMs, minDurationMs, speed, settleSpeedRatio, cooldownMs,
      suppressReverse, reverseWindowMs, reverseDegrees } = this.config;
    const previous = this.samples.at(-1);
    this.samples = this.samples.filter(sample => frameTime - sample.time <= windowMs);
    this.samples.push({ point, time: frameTime, mappedPoint });
    if (!previous || frameTime - previous.time > windowMs || frameTime <= previous.time) {
      this.strokeDirection = null;
      return null;
    }
    const dx = point.x - previous.point.x;
    const dy = point.y - previous.point.y;
    const stepLength = Math.hypot(dx, dy);
    const stepSpeed = 1000 * stepLength / ((frameTime - previous.time) * palmLength);
    if (stepSpeed < speed * settleSpeedRatio || stepLength === 0) {
      this.strokeDirection = null;
      return null;
    }
    const stepDirection = { x: dx / stepLength, y: dy / stepLength };
    if (this.strokeDirection && dot(this.strokeDirection, stepDirection) > 0) return null;

    // Use the contiguous part of the 150 ms window moving in the candidate direction.
    let startIndex = this.samples.length - 1;
    while (startIndex > 0) {
      const next = this.samples[startIndex];
      const prior = this.samples[startIndex - 1];
      const step = { x: next.point.x - prior.point.x, y: next.point.y - prior.point.y };
      if (dot(step, stepDirection) <= 0) break;
      startIndex--;
    }
    const start = this.samples[startIndex];
    const duration = frameTime - start.time;
    if (duration < minDurationMs) return null;
    const offset = { x: point.x - start.point.x, y: point.y - start.point.y };
    const length = Math.hypot(offset.x, offset.y);
    const velocity = 1000 * length / (duration * palmLength);
    if (velocity < speed) return null;
    if (start.mappedPoint.x === mappedPoint.x && start.mappedPoint.y === mappedPoint.y) return null;
    const direction = { x: offset.x / length, y: offset.y / length };
    this.strokeDirection = direction;
    if (this.lastCut) {
      const elapsed = frameTime - this.lastCut.time;
      if (elapsed < cooldownMs || (suppressReverse && elapsed < reverseWindowMs &&
          dot(direction, this.lastCut.direction) < Math.cos(reverseDegrees * Math.PI / 180))) return null;
    }
    this.lastCut = { time: frameTime, direction };
    return { start: start.mappedPoint, end: mappedPoint, direction, speed: velocity, startedAt: start.time };
  }
}
