import { CONFIG } from './config.js';

function alpha(cutoff, dt) {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
}

export class OneEuro {
  constructor(config = CONFIG.filter) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.value = null;
  }

  // The time argument is in seconds, as in HandPilot.
  update(value, time) {
    const { minCutoff, beta, derivativeCutoff, minStepSeconds } = this.config;
    if (this.value === null) {
      this.value = value;
      this.derivative = 0;
      this.time = time;
      return value;
    }
    const dt = Math.max(time - this.time, minStepSeconds);
    this.time = time;
    const weight = alpha(derivativeCutoff, dt);
    this.derivative = weight * (value - this.value) / dt + (1 - weight) * this.derivative;
    const smooth = alpha(minCutoff + beta * Math.abs(this.derivative), dt);
    this.value = smooth * value + (1 - smooth) * this.value;
    return this.value;
  }
}
