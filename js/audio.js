(function (global) {
  "use strict";

  const NS = (global.EchoStealth = global.EchoStealth || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.masterGain = null;
      this.ambientGain = null;
      this.ambientRunning = false;
      this.noiseBuffer = null;
    }

    init() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = 0.85;
          this.masterGain.connect(this.ctx.destination);
          this._buildNoiseBuffer();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume();
        }
        if (!this.ambientRunning) {
          this._startAmbient();
        }
        return this.ctx;
      } catch (e) {
        return null;
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0.0001 : 0.85,
          this.ctx.currentTime,
          0.05
        );
      }
    }

    _buildNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 1.5;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    _startAmbient() {
      if (!this.ctx || this.ambientRunning) return;
      this.ambientRunning = true;
      try {
        const now = this.ctx.currentTime;
        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.setValueAtTime(0.026, now);
        this.ambientGain.connect(this.masterGain);

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.value = 44;
        osc2.frequency.value = 66.2;
        filter.type = "lowpass";
        filter.frequency.value = 135;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(this.ambientGain);
        osc1.start();
        osc2.start();
      } catch (e) {}
    }

    _createPanner(pan) {
      if (!this.ctx) return this.masterGain;
      if (typeof this.ctx.createStereoPanner === "function") {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-0.85, Math.min(0.85, pan || 0));
        p.connect(this.masterGain);
        return p;
      }
      return this.masterGain;
    }

    playSonar(maxR, pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const baseFreq = Math.max(210, 780 - maxR * 1.05);
      const vol = Math.min(0.14, 0.035 + maxR / 2600);
      const dur = Math.min(0.75, 0.22 + maxR / 700);

      const o1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      o1.type = "sine";
      o1.frequency.setValueAtTime(baseFreq * 1.15, now);
      o1.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.09);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.linearRampToValueAtTime(vol, now + 0.015);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o1.connect(g1);
      g1.connect(dest);
      o1.start(now);
      o1.stop(now + dur + 0.02);

      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = "triangle";
      o2.frequency.setValueAtTime(baseFreq * 2.0, now);
      g2.gain.setValueAtTime(vol * 0.26, now);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.6);
      o2.connect(g2);
      g2.connect(dest);
      o2.start(now);
      o2.stop(now + dur * 0.65);
    }

    playStep(type, pan) {
      const ctx = this.init();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);

      if (type === "glass") {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "highpass";
        bp.frequency.value = 2200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        src.connect(bp);
        bp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.17);

        [2400, 3150, 4200].forEach((f, idx) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.type = "sine";
          o.frequency.value = f + Math.random() * 260;
          og.gain.setValueAtTime(0.032, now + idx * 0.018);
          og.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.018 + 0.09);
          o.connect(og);
          og.connect(dest);
          o.start(now + idx * 0.018);
          o.stop(now + idx * 0.018 + 0.1);
        });
      } else if (type === "water") {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1100, now);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.14);
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        src.connect(bp);
        bp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.16);

        const drop = ctx.createOscillator();
        const dg = ctx.createGain();
        drop.type = "sine";
        drop.frequency.setValueAtTime(520, now + 0.02);
        drop.frequency.exponentialRampToValueAtTime(980, now + 0.09);
        dg.gain.setValueAtTime(0.035, now + 0.02);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        drop.connect(dg);
        dg.connect(dest);
        drop.start(now + 0.02);
        drop.stop(now + 0.11);
      } else {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = type === "stealth" ? 260 : 520;
        const g = ctx.createGain();
        g.gain.setValueAtTime(type === "stealth" ? 0.022 : 0.048, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        src.connect(lp);
        lp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.075);
      }
    }

    playDash(pan) {
      const ctx = this.init();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1400, now + 0.14);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.19);
    }

    playPebbleThrow(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(760, now);
      o.frequency.exponentialRampToValueAtTime(340, now + 0.09);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      o.connect(g);
      g.connect(dest);
      o.start(now);
      o.stop(now + 0.11);
    }

    playPebbleLand(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      [920, 610].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq, now + i * 0.045);
        o.frequency.exponentialRampToValueAtTime(freq * 0.72, now + i * 0.045 + 0.14);
        g.gain.setValueAtTime(0.085 / (i + 1), now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.16);
        o.connect(g);
        g.connect(dest);
        o.start(now + i * 0.045);
        o.stop(now + i * 0.045 + 0.17);
      });
    }

    playStashPickup(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      [493.88, 739.99].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f, now + idx * 0.05);
        g.gain.setValueAtTime(0.07, now + idx * 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.18);
        o.connect(g);
        g.connect(dest);
        o.start(now + idx * 0.05);
        o.stop(now + idx * 0.05 + 0.2);
      });
    }

    playAlert(level, pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = level === "chase" ? "sawtooth" : "triangle";
      const startF = level === "chase" ? 190 : 280;
      const endF = level === "chase" ? 115 : 220;
      o.frequency.setValueAtTime(startF, now);
      o.frequency.exponentialRampToValueAtTime(endF, now + 0.24);
      g.gain.setValueAtTime(level === "chase" ? 0.085 : 0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      o.connect(g);
      g.connect(dest);
      o.start(now);
      o.stop(now + 0.28);
    }

    playHunterPulse(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(160, now);
      o.frequency.exponentialRampToValueAtTime(92, now + 0.35);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      o.connect(g);
      g.connect(dest);
      o.start(now);
      o.stop(now + 0.38);
    }

    playHeartbeat(intensity) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const vol = 0.04 + intensity * 0.07;
      [0, 0.14].forEach((offset, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(i === 0 ? 64 : 52, now + offset);
        o.frequency.exponentialRampToValueAtTime(34, now + offset + 0.11);
        g.gain.setValueAtTime(vol * (i === 0 ? 1 : 0.7), now + offset);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now + offset);
        o.stop(now + offset + 0.13);
      });
    }

    playKeyPickup(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      [587.33, 880, 1174.66].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, now + idx * 0.055);
        g.gain.setValueAtTime(0.075, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.24);
        o.connect(g);
        g.connect(dest);
        o.start(now + idx * 0.055);
        o.stop(now + idx * 0.055 + 0.25);
      });
    }

    playSwitch(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      [440, 659.25].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f, now + idx * 0.06);
        g.gain.setValueAtTime(0.08, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.22);
        o.connect(g);
        g.connect(dest);
        o.start(now + idx * 0.06);
        o.stop(now + idx * 0.06 + 0.24);
      });
    }

    playRelay(pan) {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dest = this._createPanner(pan);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(980, now);
      o.frequency.exponentialRampToValueAtTime(620, now + 0.22);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      o.connect(g);
      g.connect(dest);
      o.start(now);
      o.stop(now + 0.25);
    }

    playAchievement() {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      [659.25, 880, 1318.5].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f, now + idx * 0.07);
        g.gain.setValueAtTime(0.065, now + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.3);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now + idx * 0.07);
        o.stop(now + idx * 0.07 + 0.32);
      });
    }

    playWin() {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, now + idx * 0.09);
        g.gain.setValueAtTime(0.085, now + idx * 0.09);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.36);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now + idx * 0.09);
        o.stop(now + idx * 0.09 + 0.38);
      });
    }

    playDeath() {
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(145, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.45);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.5);
    }
  }

  NS.SoundEngine = SoundEngine;
})(window);
