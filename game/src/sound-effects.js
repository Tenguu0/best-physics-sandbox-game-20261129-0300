// sound-effects.js — tiny WebAudio bleeps, generated in code, no audio files.
// One clear job: play a short tone for placement, snaps, booms and wins.

'use strict';

class SoundEffects {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  place() { this.tone(320, 0.08, 'triangle', 0.06); }
  snap() { this.tone(140, 0.18, 'sawtooth', 0.1); this.tone(70, 0.25, 'square', 0.08); }
  boom() {
    this.tone(60, 0.5, 'sawtooth', 0.16);
    this.tone(40, 0.7, 'square', 0.12);
  }
  win() {
    const self = this;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => self.tone(f, 0.22, 'triangle', 0.1), i * 110));
  }
}
