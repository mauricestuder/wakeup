// All sounds are made in code with WebAudio.
let ctx = null, master = null, musicGain = null, noiseBuf = null;
let muted = localStorage.getItem('heist_muted') === '1';

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.32;
  musicGain.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem('heist_muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'square', vol = 0.15, slide = null, at = 0, out = master, attack = 0.005 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.15, freq = 1200, q = 1, at = 0, type = 'bandpass', out = master } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t);
  s.stop(t + dur + 0.02);
}

export const sfx = {
  step(loud) { noise(0.06, { vol: loud ? 0.12 : 0.05, freq: loud ? 900 : 600, q: 2 }); },
  grabTick() { tone(700, 0.04, { type: 'triangle', vol: 0.05 }); },
  grab() { // cha-ching
    tone(1318, 0.12, { type: 'square', vol: 0.08 });
    tone(1760, 0.3, { type: 'square', vol: 0.08, at: 0.08 });
    noise(0.25, { vol: 0.06, freq: 6000, q: 3, at: 0.08 });
  },
  drop() { tone(220, 0.15, { type: 'triangle', vol: 0.15, slide: 110 }); },
  huh() { tone(330, 0.18, { type: 'triangle', vol: 0.12, slide: 520 }); },
  spotted() {
    tone(880, 0.12, { type: 'square', vol: 0.1 });
    tone(1175, 0.25, { type: 'square', vol: 0.1, at: 0.1 });
  },
  lost() { tone(500, 0.3, { type: 'triangle', vol: 0.08, slide: 250 }); },
  caught() {
    [523, 494, 466, 392].forEach((f, i) => tone(f, 0.25, { type: 'sawtooth', vol: 0.08, at: i * 0.18 }));
  },
  alarm() { tone(950, 0.35, { type: 'sawtooth', vol: 0.06, slide: 600 }); },
  power(on) { tone(on ? 120 : 400, 0.5, { type: 'sawtooth', vol: 0.1, slide: on ? 400 : 60 }); },
  laserTrip() { tone(1800, 0.2, { type: 'square', vol: 0.08, slide: 300 }); },
  escape() {
    noise(1.2, { vol: 0.15, freq: 150, q: 0.7, type: 'lowpass' });
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.07, at: 0.4 + i * 0.12 }));
  },
  blip() { tone(600, 0.05, { type: 'square', vol: 0.05 }); },
};

// Sneaky pizzicato bass loop. intensity 0 = sneaking, 1 = chase/alarm.
const BASS = [45, 0, 48, 0, 50, 0, 51, 50, 48, 0, 45, 0, 43, 0, 44, 45];
const CHASE = [45, 45, 57, 45, 48, 48, 60, 48, 50, 50, 62, 50, 51, 52, 53, 56];
let nextNote = 0, step = 0, playing = false;
export let musicIntensity = 0;
export function setIntensity(v) { musicIntensity = v; }
export function startMusic() { if (ctx) { playing = true; nextNote = ctx.currentTime + 0.1; step = 0; } }
export function stopMusic() { playing = false; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function updateMusic() {
  if (!ctx || !playing) return;
  const chase = musicIntensity > 0.5;
  const stepDur = chase ? 0.13 : 0.2;
  while (nextNote < ctx.currentTime + 0.12) {
    const at = nextNote - ctx.currentTime;
    const n = (chase ? CHASE : BASS)[step % 16];
    if (n) tone(mtof(n), chase ? 0.12 : 0.22, { type: chase ? 'sawtooth' : 'triangle', vol: chase ? 0.12 : 0.25, at: Math.max(0, at), out: musicGain });
    if (step % 2 === 0) noise(0.03, { vol: chase ? 0.06 : 0.025, freq: 8000, q: 1, at: Math.max(0, at), type: 'highpass', out: musicGain });
    if (chase && step % 4 === 2) noise(0.1, { vol: 0.1, freq: 1500, q: 0.8, at: Math.max(0, at), out: musicGain });
    nextNote += stepDur;
    step++;
  }
}
