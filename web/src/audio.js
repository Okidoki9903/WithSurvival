// Synthesized Web Audio cues. No sample files.
export class AudioBus {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bladeOsc = null;
    this.bladeGain = null;
    this.coinN = 0;
    this.coinT = 0;
    try { this.enabled = localStorage.getItem('ws-sound') !== '0'; } catch { /* private mode */ }
  }

  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.5 : 0;
      this.master.connect(this.ctx.destination);
      this.wind();
      this.ensureBlade();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    try { localStorage.setItem('ws-sound', this.enabled ? '1' : '0'); } catch { /* ignore */ }
    if (this.master) this.master.gain.setTargetAtTime(this.enabled ? 0.5 : 0, this.ctx.currentTime, 0.05);
    return this.enabled;
  }

  ensureBlade() {
    if (!this.ctx || this.bladeOsc) return;
    this.bladeOsc = this.ctx.createOscillator();
    this.bladeOsc.type = 'sawtooth';
    this.bladeOsc.frequency.value = 70;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.bladeGain = this.ctx.createGain();
    this.bladeGain.gain.value = 0;
    this.bladeOsc.connect(filter);
    filter.connect(this.bladeGain);
    this.bladeGain.connect(this.master);
    this.bladeOsc.start();
  }

  setBlade(spin) {
    if (!this.ctx) return;
    this.ensureBlade();
    const t = this.ctx.currentTime;
    const vol = this.enabled ? Math.min(0.18, Math.max(0, (spin - 0.8) * 0.02)) : 0;
    this.bladeGain.gain.setTargetAtTime(vol, t, 0.08);
    this.bladeOsc.frequency.setTargetAtTime(60 + spin * 18, t, 0.08);
  }

  tone(freq, dur, { type = 'sine', vol = 0.18, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.15, freq = 900, q = 0.8, type = 'bandpass' } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.ceil(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const gn = this.ctx.createGain();
    gn.gain.value = vol;
    src.connect(f);
    f.connect(gn);
    gn.connect(this.master);
    src.start(t);
  }

  wind() {
    const len = this.ctx.sampleRate * 4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.985 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 4;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 500;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.18;
    src.connect(f);
    f.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
  }

  setWind(amount) {
    if (!this.windGain || !this.ctx) return;
    this.windGain.gain.setTargetAtTime(0.12 + amount * 0.28, this.ctx.currentTime, 0.4);
  }

  chop() {
    this.noise(0.12, { vol: 0.22, freq: 280, q: 0.6, type: 'lowpass' });
    this.tone(140, 0.08, { type: 'triangle', vol: 0.12, slide: -60 });
  }

  coin() {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this.coinT > 400) this.coinN = 0;
    this.coinT = now;
    this.coinN = Math.min(8, this.coinN + 1);
    this.tone(680 + this.coinN * 40, 0.07, { type: 'square', vol: 0.06 });
  }

  deposit() {
    this.tone(220, 0.09, { type: 'triangle', vol: 0.1, slide: -40 });
  }

  build() {
    this.tone(330, 0.12, { type: 'triangle', vol: 0.14 });
    this.tone(440, 0.14, { type: 'triangle', vol: 0.12, delay: 0.06 });
    this.tone(660, 0.18, { type: 'sine', vol: 0.1, delay: 0.12 });
    this.noise(0.18, { vol: 0.08, freq: 600, type: 'highpass' });
  }

  bow() {
    this.noise(0.06, { vol: 0.12, freq: 1400, q: 0.7 });
    this.tone(520, 0.1, { type: 'triangle', vol: 0.08, slide: -300 });
  }

  whoosh() {
    this.noise(0.22, { vol: 0.16, freq: 700, q: 0.5, type: 'bandpass' });
    this.tone(240, 0.18, { type: 'sawtooth', vol: 0.04, slide: -80 });
  }

  beast(kind) {
    if (kind === 'alpha') {
      this.noise(0.45, { vol: 0.22, freq: 180, q: 0.7, type: 'lowpass' });
      this.tone(90, 0.4, { type: 'sawtooth', vol: 0.08, slide: -40 });
      return;
    }
    if (kind === 'bear') {
      this.noise(0.28, { vol: 0.16, freq: 220, q: 0.8, type: 'lowpass' });
      this.tone(110, 0.22, { type: 'triangle', vol: 0.07, slide: -30 });
      return;
    }
    this.noise(0.16, { vol: 0.1, freq: 500, q: 1, type: 'bandpass' });
    this.tone(320, 0.12, { type: 'sawtooth', vol: 0.04, slide: 80 });
  }

  hit() {
    this.noise(0.08, { vol: 0.12, freq: 200, type: 'lowpass' });
  }

  chime() {
    this.tone(523, 0.18, { type: 'sine', vol: 0.1 });
    this.tone(659, 0.22, { type: 'sine', vol: 0.08, delay: 0.08 });
    this.tone(784, 0.28, { type: 'sine', vol: 0.07, delay: 0.16 });
  }

  radio() {
    this.noise(0.25, { vol: 0.05, freq: 1800, q: 0.4, type: 'highpass' });
    this.tone(880, 0.06, { type: 'square', vol: 0.03 });
  }
}
