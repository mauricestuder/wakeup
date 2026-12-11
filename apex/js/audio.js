// Synthesised V6 hybrid engine, tyre squeal, wind and kerb rumble (Web Audio).
export class CarAudio {
  constructor() { this.ctx = null; this.muted = false; }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.5;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(ctx.destination);

    // engine: three oscillators through a shaper and a resonant low-pass
    this.eFilter = ctx.createBiquadFilter(); this.eFilter.type = 'lowpass'; this.eFilter.Q.value = 3;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.2); }
    shaper.curve = curve;
    this.eGain = ctx.createGain(); this.eGain.gain.value = 0;
    this.oscs = [['sawtooth', 1, 0.5], ['sawtooth', 0.5, 0.35], ['square', 2, 0.12], ['triangle', 1.5, 0.2]].map(([type, mult, gain]) => {
      const o = ctx.createOscillator(); o.type = type; const g = ctx.createGain(); g.gain.value = gain;
      o.connect(g); g.connect(shaper); o.start(); return { o, mult };
    });
    shaper.connect(this.eFilter); this.eFilter.connect(this.eGain); this.eGain.connect(this.master);

    // noise sources
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, freq, q) => {
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.master); s.start();
      return { g, f };
    };
    this.squeal = noise('bandpass', 1150, 9);
    this.wind = noise('lowpass', 500, 0.7);
    this.rumble = noise('lowpass', 110, 1);
    this.gravel = noise('highpass', 2500, 0.5);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
  }

  update(st) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = 0.03;
    const f = st.rpm / 60 * 3; // 6 cylinders, 4-stroke = 3 pulses per revolution
    for (const { o, mult } of this.oscs) o.frequency.setTargetAtTime(f * mult * 0.5, t, 0.012);
    this.eFilter.frequency.setTargetAtTime(500 + st.rpm * 0.22 + st.throttle * 1400, t, k);
    this.eGain.gain.setTargetAtTime(st.paused ? 0 : 0.08 + 0.22 * st.throttle + 0.04 * (st.rpm / 12500), t, k);
    this.squeal.g.gain.setTargetAtTime(st.paused ? 0 : st.slip * 0.16, t, 0.05);
    this.squeal.f.frequency.setTargetAtTime(950 + st.slip * 400, t, 0.1);
    const v = Math.min(1, st.speed / 90);
    this.wind.g.gain.setTargetAtTime(st.paused ? 0 : v * v * 0.35, t, 0.1);
    this.rumble.g.gain.setTargetAtTime(st.paused ? 0 : st.kerb * Math.min(1, st.speed / 20) * 0.9, t, 0.03);
    this.gravel.g.gain.setTargetAtTime(st.paused ? 0 : st.gravel * Math.min(1, st.speed / 10) * 0.25, t, 0.05);
  }
}
