// audio.js — every sound is synthesized with WebAudio: engine hum,
// drift hiss, item chimes, countdown beeps and the finish jingle.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.driftSource = null;
    this.driftGain = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    // Engine: two detuned saws through a low-pass, pitch follows speed.
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const sub = this.ctx.createOscillator();
    sub.type = 'square';
    sub.frequency.value = 28;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter);
    sub.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    sub.start();
    this.engineSub = sub;
    // Drift: looped filtered noise, gain follows sliding.
    const len = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.driftSource = this.ctx.createBufferSource();
    this.driftSource.buffer = buffer;
    this.driftSource.loop = true;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400;
    band.Q.value = 0.8;
    this.driftGain = this.ctx.createGain();
    this.driftGain.gain.value = 0;
    this.driftSource.connect(band);
    band.connect(this.driftGain);
    this.driftGain.connect(this.master);
    this.driftSource.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  updateEngine(speedRatio, drifting, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 52 + speedRatio * 210;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.05);
    this.engineSub.frequency.setTargetAtTime(rpm / 2, t, 0.05);
    this.engineGain.gain.setTargetAtTime(racing ? 0.045 + speedRatio * 0.05 : 0, t, 0.09);
    this.driftGain.gain.setTargetAtTime(drifting ? 0.055 : 0, t, 0.06);
  }

  tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  countBeep(final) { this.tone(final ? 880 : 440, final ? 0.42 : 0.18, 'square', 0.12); }
  itemPickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.15, null, i * 0.07)); }
  rouletteTick() { this.tone(980, 0.05, 'square', 0.05); }
  boostWhoosh() { this.tone(240, 0.55, 'sawtooth', 0.10, 980); }
  miniTurbo() { this.tone(520, 0.35, 'sawtooth', 0.09, 1240); }
  thud() { this.tone(96, 0.22, 'sine', 0.30, 44); }
  spinOut() { this.tone(720, 0.6, 'triangle', 0.16, 160); }
  shieldPop() { this.tone(1180, 0.25, 'sine', 0.16, 420); }
  seekerLaunch() { this.tone(340, 0.4, 'square', 0.08, 900); }
  lapChime(finalLap) {
    const notes = finalLap ? [784, 988, 1175, 1568] : [784, 1175];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, null, i * 0.11));
  }
  finishJingle(won) {
    const notes = won ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784, 659];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.18, null, i * 0.16));
  }
}
