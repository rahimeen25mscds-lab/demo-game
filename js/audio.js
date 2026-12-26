(function (global) {
  "use strict";

  class SoundEffects {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _tone(freq, duration, type = "sine", gainVal = 0.08, slideTo = null) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    ratchetClick() {
      this._tone(190, 0.045, "triangle", 0.06, 95);
    }

    gateToggle(open) {
      this._tone(open ? 160 : 240, 0.14, "sine", 0.07, open ? 260 : 120);
    }

    mirrorSwitch() {
      this._tone(420, 0.11, "sine", 0.07, 630);
    }

    slip() {
      this._tone(140, 0.22, "sawtooth", 0.06, 65);
    }

    victory() {
      this._tone(440, 0.18, "triangle", 0.09);
      setTimeout(() => this._tone(554, 0.18, "triangle", 0.09), 140);
      setTimeout(() => this._tone(659, 0.34, "triangle", 0.1), 280);
    }
  }

  global.SoundEffects = SoundEffects;
})(window);
