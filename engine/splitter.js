import { CONFIG } from './config.js';
import { distance2D } from './geometry.js';

function center(landmarks) {
  return { x: (landmarks[0].x + landmarks[9].x) / 2, y: (landmarks[0].y + landmarks[9].y) / 2 };
}

export const SIDES = ['left', 'right'];

export class HandSplitter {
  constructor(config = CONFIG.splitter) {
    this.config = config;
    this.last = { left: null, right: null };
  }

  split(hands, frameTime) {
    const { memoryMs, proximityMargin, maxMemoryDistance, minPairSeparation, centerDeadZone } = this.config;
    const memory = side => {
      const sample = this.last[side];
      return sample && frameTime - sample.time <= memoryMs ? sample : null;
    };
    const candidates = hands.map(hand => ({ hand, point: center(hand) })).sort((a, b) => a.point.x - b.point.x);
    const [a, b] = candidates;
    const left = memory('left');
    const right = memory('right');
    const match = { left: null, right: null };
    if (b) {
      const direct = (left ? distance2D(a.point, left.point) : 0) +
        (right ? distance2D(b.point, right.point) : 0);
      const swapped = (left ? distance2D(b.point, left.point) : 0) +
        (right ? distance2D(a.point, right.point) : 0);
      const remembered = Number(Boolean(left)) + Number(Boolean(right));
      if (remembered && Math.min(direct, swapped) <= maxMemoryDistance * remembered
          && Math.abs(direct - swapped) > proximityMargin) {
        [match.left, match.right] = direct < swapped ? [a, b] : [b, a];
      } else if (b.point.x - a.point.x >= minPairSeparation &&
          ((!left && !right) || (a.point.x < 0.5 - centerDeadZone && b.point.x > 0.5 + centerDeadZone))) {
        [match.left, match.right] = [a, b];
      }
    } else if (a) {
      const distanceLeft = left ? distance2D(a.point, left.point) : Infinity;
      const distanceRight = right ? distance2D(a.point, right.point) : Infinity;
      const nearest = Math.min(distanceLeft, distanceRight);
      if (nearest <= maxMemoryDistance) {
        if (Math.abs(distanceLeft - distanceRight) > proximityMargin) {
          match[distanceLeft < distanceRight ? 'left' : 'right'] = a;
        }
      } else if (Math.abs(a.point.x - 0.5) > centerDeadZone) {
        match[a.point.x < 0.5 ? 'left' : 'right'] = a;
      }
    }
    const result = {};
    for (const side of SIDES) {
      const candidate = match[side];
      if (candidate) this.last[side] = { time: frameTime, point: candidate.point };
      result[side] = candidate?.hand ?? null;
    }
    return result;
  }
}
