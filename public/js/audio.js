/* ==========================================================================
   GALEFALCON: SKY-CHASM — Procedural Web Audio Synthesizer (Zero External Files)
   ========================================================================== */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.initialized = false;
      this.rotorGain = null;
      this.rotorOsc1 = null;
      this.rotorOsc2 = null;
      this.rotorLfo = null;
      this.rotorLfoGain = null;
      this.rotorFilter = null;
      this.windGain = null;
      this.windFilter = null;
      this.noiseBuffer = null;
      this._lastShot = 0;
      this._lastHit = 0;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);

      // Shared white noise buffer (2 seconds)
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this._setupRotorLoop();
      this._setupWindLoop();
      this.initialized = true;
    }

    _setupRotorLoop() {
      const ctx = this.ctx;
      // Twin-rotor low blade-slap pulse + turbine hum
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      this.rotorFilter = ctx.createBiquadFilter();
      this.rotorFilter.type = 'bandpass';
      this.rotorFilter.frequency.value = 160;
      this.rotorFilter.Q.value = 1.6;

      // Blade chop amplitude modulation
      const chopGain = ctx.createGain();
      chopGain.gain.value = 0.22;

      this.rotorLfo = ctx.createOscillator();
      this.rotorLfo.type = 'sine';
      this.rotorLfo.frequency.value = 11.5;

      this.rotorLfoGain = ctx.createGain();
      this.rotorLfoGain.gain.value = 0.18;

      this.rotorLfo.connect(this.rotorLfoGain);
      this.rotorLfoGain.connect(chopGain.gain);

      // Subtle twin turbine whine
      this.rotorOsc1 = ctx.createOscillator();
      this.rotorOsc1.type = 'triangle';
      this.rotorOsc1.frequency.value = 82;
      const oscGain = ctx.createGain();
      oscGain.gain.value = 0.08;

      this.rotorGain = ctx.createGain();
      this.rotorGain.gain.value = 0.0;

      noise.connect(this.rotorFilter);
      this.rotorFilter.connect(chopGain);
      chopGain.connect(this.rotorGain);

      this.rotorOsc1.connect(oscGain);
      oscGain.connect(this.rotorGain);

      this.rotorGain.connect(this.master);

      noise.start();
      this.rotorLfo.start();
      this.rotorOsc1.start();
    }

    _setupWindLoop() {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 420;
      this.windFilter.Q.value = 0.9;

      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.035;

      src.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      src.start();
    }

    updateFlightAudio(rpm, speedRatio, hoverMode, dashing, paused) {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const activeGain = paused ? 0 : Math.min(1, rpm) * (hoverMode ? 0.42 : 0.27);
      this.rotorGain.gain.setTargetAtTime(activeGain, t, 0.08);
      const chopHz = 6 + rpm * (hoverMode ? 12.5 : 15.5) + (dashing ? 5 : 0);
      this.rotorLfo.frequency.setTargetAtTime(chopHz, t, 0.08);
      this.rotorFilter.frequency.setTargetAtTime(
        120 + rpm * 120 + (hoverMode ? 55 : 0) + (dashing ? 160 : 0),
        t,
        0.08
      );
      this.rotorOsc1.frequency.setTargetAtTime(
        68 + rpm * 52 + speedRatio * 34 + (dashing ? 45 : 0),
        t,
        0.08
      );

      const windVol = paused ? 0 : 0.025 + speedRatio * 0.06 + (dashing ? 0.06 : 0);
      this.windGain.gain.setTargetAtTime(windVol, t, 0.12);
      this.windFilter.frequency.setTargetAtTime(340 + speedRatio * 520 + (dashing ? 400 : 0), t, 0.12);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
      }
      return this.muted;
    }

    playAutocannon(type = 'gatling') {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastShot < 0.045) return;
      this._lastShot = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (type === 'rail') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'flak') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.18);
      } else {
        osc.type = 'square';
        const jitter = 0.92 + Math.random() * 0.16;
        osc.frequency.setValueAtTime(240 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.065);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.075);
      }

      // Crisp mechanical snap
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 1400;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.09, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      n.connect(f);
      f.connect(ng);
      ng.connect(this.master);
      n.start(now, Math.random() * 1.4, 0.045);
    }

    playMissileLaunch() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(900, now);
      f.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
      f.Q.value = 2.0;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      n.connect(f);
      f.connect(g);
      g.connect(this.master);
      n.start(now, Math.random(), 0.3);
    }

    playDash() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.32);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.35);
    }

    playHit() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastHit < 0.04) return;
      this._lastHit = now;

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920 + Math.random() * 240, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playExplosion(scale = 1) {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const dur = Math.min(1.1, 0.28 + scale * 0.22);

      // Sub punch
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 / Math.sqrt(scale), now);
      osc.frequency.exponentialRampToValueAtTime(24, now + dur);

      const og = this.ctx.createGain();
      og.gain.setValueAtTime(Math.min(0.45, 0.24 * scale), now);
      og.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(og);
      og.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);

      // Filtered detonation roar
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1300, now);
      f.frequency.exponentialRampToValueAtTime(160, now + dur);

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.4, 0.22 * scale), now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

      n.connect(f);
      f.connect(ng);
      ng.connect(this.master);
      n.start(now, Math.random() * 0.8, dur + 0.02);
    }

    playPickup() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(990, now + 0.055);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playLevelUp() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.16, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.26);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.28);
      });
    }

    playLockOn() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1320, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
