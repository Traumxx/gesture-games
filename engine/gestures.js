import { CONFIG } from './config.js';
import { OneEuro } from './filters.js';
import { palm } from './geometry.js';
import { Grab } from './grab.js';
import { HandBox } from './handbox.js';
import { Pinch, touchingFinger } from './pinch.js';
import { classifyPose, PoseVote } from './poses.js';
import { Slash } from './slash.js';
import { HandSplitter, SIDES } from './splitter.js';

class GunTrigger {
  constructor() {
    this.reset();
  }

  reset() {
    this.armed = false;
    this.startedAt = null;
    this.count = 0;
  }

  update(pose, frameTime) {
    if (!pose.indexOnly) {
      this.reset();
      return null;
    }
    if (pose.thumbRaised) {
      this.reset();
      this.armed = true;
      return null;
    }
    if (!this.armed || !pose.thumbLowered) {
      this.startedAt = null;
      this.count = 0;
      return null;
    }
    this.startedAt ??= frameTime;
    if (++this.count < CONFIG.gun.frames) return null;
    this.armed = false;
    return { type: 'down', startedAt: this.startedAt };
  }
}

class HandState {
  constructor(config) {
    this.config = config;
    this.box = new HandBox(CONFIG.box, config.filter);
    this.pinch = new Pinch();
    this.gun = new GunTrigger();
    this.slash = new Slash(config.slash);
    this.vote = new PoseVote();
    this.grab = new Grab();
    this.fx = new OneEuro(config.filter);
    this.fy = new OneEuro(config.filter);
    this.tracked = false;
    this.aim = null;
    this.anchor = null;
    this.reanchor = false;
    this.aimHistory = [];
    this.aimSamples = { index: null, palm: null };
  }

  interruptSlash() {
    this.slash.interrupt();
    this.fx.reset();
    this.fy.reset();
  }

  interrupt() {
    this.pinch.reset(true);
    this.gun.reset();
    this.grab.interrupt();
    this.interruptSlash();
    this.aimHistory = [];
  }

  getFireAim(triggerTime) {
    const target = triggerTime - this.config.fire.aimLookbackMs;
    const before = this.aimHistory.filter(sample => sample.frameTime < triggerTime);
    return (before.findLast(sample => sample.frameTime <= target) ?? before[0])?.position ?? null;
  }

  process(landmarks, raw, touching, frame, viewport, fireMode, emit) {
    const { frameTime, camera } = frame;
    const oldAim = this.aim;
    const edge = this.grab.update(raw.pose, frameTime);
    if (edge) {
      const sample = this.aimSamples[edge.type === 'grab' ? 'index' : 'palm'];
      const aim = sample && sample.frameTime < edge.startedAt ? sample.position : null;
      emit(edge.type, { aim, startedAt: edge.startedAt });
      this.reanchor = true;
      this.anchor = oldAim;
    }
    const pointing = raw.index && raw.pose !== 'FIST';
    const canMove = this.grab.held ? raw.pose !== 'OPEN' : pointing;
    if (canMove) {
      const point = landmarks[this.grab.held ? 9 : 8];
      const source = this.grab.held ? 'palm' : 'index';
      this.aim = this.box.update(point, frameTime, camera, viewport, this.reanchor ? this.anchor : null);
      this.reanchor = false;
      this.aimSamples[source] = { frameTime, position: this.aim };
      emit('aim', { aim: this.aim, source });
      if (!this.grab.held) {
        this.aimHistory.push({ frameTime, position: this.aim });
      }
    }
    const keepMs = Math.max(this.config.fire.aimHistoryMs, this.config.fire.aimLookbackMs);
    this.aimHistory = this.aimHistory.filter(sample => frameTime - sample.frameTime <= keepMs);

    if (this.grab.held || edge?.type === 'release') {
      this.interruptSlash();
      this.pinch.reset(true);
      this.gun.reset();
      return;
    }
    const trigger = fireMode === 'gun' ? this.gun.update(raw, frameTime) :
      this.pinch.update(landmarks, frameTime, touching);
    if (trigger?.type === 'down') {
      emit('fire', { aim: this.getFireAim(trigger.startedAt), triggerStartedAt: trigger.startedAt, mode: fireMode });
    }

    if (pointing && ['POINT', 'OPEN', 'GUN'].includes(raw.pose) &&
        !this.pinch.held && trigger?.type !== 'down') {
      const tip = landmarks[8];
      const point = {
        x: this.fx.update(tip.x * camera.width, frameTime / 1000) / camera.width,
        y: this.fy.update(tip.y * camera.height, frameTime / 1000) / camera.height,
      };
      const cut = this.slash.update(point, palm(landmarks), frameTime, this.aim);
      if (cut) emit('slash', cut);
    } else {
      this.interruptSlash();
    }
  }
}

export class GestureEngine {
  constructor({ layout = 'single', fireMode = 'pinch', filter = CONFIG.filter, slash = {}, fire = {}, allowPause = true } = {}) {
    this.layout = layout;
    this.fireMode = fireMode;
    this.splitter = new HandSplitter();
    const config = { filter, slash: { ...CONFIG.slash, ...slash }, fire: { ...CONFIG.fire, ...fire } };
    this.hands = Object.fromEntries(SIDES.map(side => [side, new HandState(config)]));
    this.paused = false;
    this.openStartedAt = null;
    this.pauseLatched = false;
    this.allowPause = allowPause;
  }

  setSlashSpeed(speed) {
    for (const hand of Object.values(this.hands)) {
      hand.slash.config.speed = speed;
      hand.interruptSlash();
    }
  }

  setFireMode(mode) {
    if (!['pinch', 'gun'].includes(mode)) throw new RangeError('Unknown Fire mode');
    if (mode === this.fireMode) return;
    this.fireMode = mode;
    for (const hand of Object.values(this.hands)) {
      hand.pinch.reset(true);
      hand.gun.reset();
      hand.aimHistory = [];
    }
  }

  // Landmark coordinates are normalized and already mirrored. All timestamps are milliseconds.
  update({ landmarks, frameTime, camera, viewport = camera }) {
    const split = this.splitter.split(landmarks, frameTime);
    const events = [];
    const state = {};
    const input = Object.fromEntries(SIDES.map(side => {
      const points = split[side];
      const touching = points ? touchingFinger(points) : null;
      return [side, { points, touching, raw: points ? classifyPose(points, touching) : null }];
    }));
    const bothOpen = SIDES.every(side => input[side].raw?.pose === 'OPEN');
    const pausing = this.allowPause && bothOpen;
    if (pausing) {
      this.openStartedAt ??= frameTime;
      if (!this.pauseLatched && frameTime - this.openStartedAt >= CONFIG.pause.holdMs) {
        this.pauseLatched = true;
        this.paused = !this.paused;
        events.push({ type: 'pause', frameTime, paused: this.paused });
      }
    } else {
      this.openStartedAt = null;
      this.pauseLatched = false;
    }

    for (const side of SIDES) {
      const hand = this.hands[side];
      const { points, touching, raw } = input[side];
      const emit = (type, data = {}) => events.push({ type, hand: side, frameTime, ...data });
      if (!points) {
        if (hand.tracked) {
          emit('lost');
          hand.interrupt();
          hand.vote.reset();
          hand.box.lost();
          hand.tracked = false;
          if (hand.grab.held) {
            hand.anchor = hand.aim;
            hand.reanchor = true;
          } else {
            hand.aim = null;
            hand.aimSamples.index = null;
          }
        }
        state[side] = { tracked: false, pose: 'LOST', held: hand.grab.held, aim: null, trajectory: [] };
        continue;
      }
      hand.tracked = true;
      const pose = hand.vote.update(raw.pose, frameTime);
      if (pausing || this.paused) {
        hand.interrupt();
      } else {
        const width = this.layout === 'dual' ? viewport.width / 2 : viewport.width;
        const x = this.layout === 'dual' && side === 'right' ? width : 0;
        const region = { x, width, height: viewport.height, fullWidth: viewport.width };
        hand.process(points, raw, touching, { frameTime, camera }, region, this.fireMode, emit);
      }
      state[side] = {
        tracked: true, pose, held: hand.grab.held, aim: hand.aim, landmarks: points,
        trajectory: hand.slash.samples.map(sample => sample.mappedPoint),
      };
    }
    return {
      events, hands: state, paused: this.paused, bothOpen,
      pauseProgress: pausing ? Math.min(1, (frameTime - this.openStartedAt) / CONFIG.pause.holdMs) : 0,
    };
  }
}
