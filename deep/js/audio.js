// All sounds and the music are made in code with WebAudio.
import { clamp } from './noise.js';
let ctx, master, music, nbuf, hum, humG, drone, droneG, wind, windF, verb, muted = false;
try { muted = localStorage.getItem('crush_mute') === '1'; } catch { /* private mode */ }
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; try { localStorage.setItem('crush_mute', muted ? '1' : '0'); } catch { /* */ } if (master) master.gain.setTargetAtTime(muted ? 0 : .6, ctx.currentTime, .05); return muted; }
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ctx.createGain(); master.gain.value = muted ? 0 : .6; const cp = ctx.createDynamicsCompressor(); master.connect(cp).connect(ctx.destination);
  nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // echo of the deep
  verb = ctx.createConvolver(); const L = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { lp += ((Math.random() * 2 - 1) - lp) * (.35 * (1 - i / L) + .03); q[i] = lp * Math.pow(1 - i / L, 2.4); } }
  verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 1.1; verb.connect(vg).connect(master);
  music = ctx.createGain(); music.gain.value = .5; music.connect(master); music.connect(verb);
  const loop = (freq, q, type) => { const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return [f, g]; };
  [windF, wind] = loop(300, .6, 'lowpass');
  hum = [ctx.createOscillator(), ctx.createOscillator()]; humG = ctx.createGain(); humG.gain.value = 0; const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 260;
  hum.forEach((o, i) => { o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = 48; o.connect(hf); o.start(); }); hf.connect(humG).connect(master);
  drone = [ctx.createOscillator(), ctx.createOscillator(), ctx.createOscillator()]; droneG = ctx.createGain(); droneG.gain.value = 0;
  drone.forEach((o, i) => { o.type = 'sine'; o.frequency.value = [41, 43.4, 61.5][i]; o.connect(droneG); o.start(); }); droneG.connect(master);
}
function tone(f, dur, { type = 'sine', vol = .15, to = 0, at = 0, a = .01, out = master, wet = 0 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } o.start(t); o.stop(t + dur + .05);
}
function noise(dur, { vol = .15, f = 800, to = 0, q = 1, type = 'bandpass', at = 0, a = .005, wet = 0 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  s.start(t, Math.random()); s.stop(t + dur + .05);
}
export const sfx = {
  ui() { tone(660, .07, { type: 'triangle', vol: .08 }); }, no() { tone(180, .18, { type: 'square', vol: .05, to: 120 }); },
  sonar() { tone(1180, 1.6, { vol: .16, to: 1120, wet: .9 }); tone(590, 1.2, { vol: .05, wet: .6 }); }, echo(d) { tone(1500, .25, { vol: .045, at: d, wet: .5 }); },
  grab() { noise(.08, { f: 2400, vol: .12, q: 3 }); tone(520, .1, { type: 'triangle', vol: .1, at: .05 }); tone(780, .16, { type: 'triangle', vol: .1, at: .11, wet: .3 }); },
  hammer(p) { noise(.05, { f: 3200, vol: .22, q: 6, wet: .4 }); noise(.16, { f: 420, vol: .4, q: 1, wet: .3 }); tone(310 + p * 260, .22, { type: 'triangle', vol: .16, to: 240 + p * 200, wet: .6 }); tone(95, .14, { vol: .3, to: 55 }); },
  crumble() { noise(.7, { f: 700, to: 140, vol: .4, q: .8, wet: .4 }); for (let i = 0; i < 5; i++) noise(.05, { f: 900 + Math.random() * 1600, vol: .16, q: 4, at: .08 + i * .07 }); [659, 880].forEach((f, i) => tone(f, .3, { type: 'triangle', vol: .1, at: .1 + i * .09, wet: .4 })); },
  step() { noise(.05, { f: 420 + Math.random() * 120, vol: .06, q: 2 }); }, lift() { tone(160, .5, { type: 'triangle', vol: .08, to: 240, a: .08 }); noise(.4, { f: 900, vol: .03, q: 3 }); },
  hatch() { noise(.5, { f: 260, to: 700, vol: .16, wet: .2 }); tone(140, .25, { type: 'triangle', vol: .16, at: .3 }); },
  full() { tone(240, .15, { type: 'square', vol: .06 }); tone(200, .2, { type: 'square', vol: .06, at: .15 }); },
  scanTick(p) { tone(500 + p * 700, .05, { type: 'sine', vol: .05 }); }, scanned() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .5, { type: 'triangle', vol: .1, at: i * .09, wet: .5 })); },
  photo() { noise(.05, { f: 4000, vol: .25, q: 1 }); noise(.09, { f: 2200, vol: .2, q: 1, at: .09 }); }, star(i) { tone(784 * (1 + i * .25), .5, { type: 'triangle', vol: .09, wet: .5 }); },
  crash(v) { noise(.35, { f: 180, vol: Math.min(.5, .12 + v * .05), type: 'lowpass', wet: .4 }); tone(90, .3, { type: 'triangle', vol: .25, to: 45 }); },
  creak() { const f = 90 + Math.random() * 90; tone(f, 1.1, { type: 'sawtooth', vol: .05, to: f * (.7 + Math.random() * .5), a: .2, wet: 1.2 }); },
  light(on) { noise(.03, { f: on ? 3000 : 1800, vol: .14, q: 4 }); }, dock() { noise(.5, { f: 500, to: 120, vol: .2, wet: .3 }); tone(110, .4, { type: 'triangle', vol: .2, at: .15 }); noise(.7, { f: 3000, vol: .04, at: .35, type: 'highpass' }); },
  build() { [0, .12, .24].forEach((t) => noise(.07, { f: 1500 + t * 3000, vol: .2, q: 5, at: t, wet: .3 })); [392, 494, 587, 784].forEach((f, i) => tone(f, .6, { type: 'triangle', vol: .1, at: .4 + i * .1, wet: .5 })); },
  sting() { noise(.25, { f: 3500, vol: .16, q: 2 }); tone(140, .25, { type: 'square', vol: .08 }); }, bite() { noise(.18, { f: 700, vol: .4, q: 1 }); tone(120, .35, { type: 'sawtooth', vol: .2, to: 50 }); },
  shock() { for (let i = 0; i < 9; i++) noise(.06, { f: 2500 + Math.random() * 4000, vol: .3, q: 2, at: i * .045 }); tone(60, .5, { type: 'sawtooth', vol: .25, wet: .5 }); },
  roar() { tone(70, 2.4, { type: 'sawtooth', vol: .34, to: 34, a: .15, wet: 1.4 }); tone(105, 2, { type: 'square', vol: .1, to: 48, a: .2, wet: 1 }); noise(2, { f: 300, to: 90, vol: .35, q: .8, a: .2, wet: 1 }); },
  sting2() { [622, 659, 1244].forEach((f) => tone(f, 1.6, { type: 'sawtooth', vol: .05, wet: 1.2 })); noise(1, { f: 900, vol: .1, wet: 1 }); },
  whale() { const f = 150 + Math.random() * 90; tone(f, 2.6, { vol: .11, to: f * 1.7, a: .6, wet: 1.6 }); tone(f * 1.6, 3, { vol: .08, to: f * .8, a: .7, at: 2.2, wet: 1.6 }); },
  heart() { tone(52, .16, { vol: .5, to: 38 }); tone(48, .2, { vol: .35, to: 34, at: .22 }); }, alarm() { tone(880, .12, { type: 'square', vol: .045 }); tone(880, .12, { type: 'square', vol: .045, at: .2 }); },
  die() { noise(2.2, { f: 900, to: 60, vol: .5, type: 'lowpass', wet: .8 }); tone(160, 2, { type: 'sawtooth', vol: .2, to: 30, wet: 1 }); }, win() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, 2.2, { type: 'triangle', vol: .1, at: i * .22, wet: 1 })); },
  drill() { for (let i = 0; i < 6; i++) noise(.16, { f: 300 + i * 60, vol: .3, q: 2, at: i * .14, wet: .3 }); }, boost() { noise(.7, { f: 200, to: 900, vol: .12, a: .15 }); }, bubble() { const f = 300 + Math.random() * 500; tone(f, .09, { vol: .03, to: f * 1.8 }); }, kit() { [440, 554, 659].forEach((f, i) => tone(f, .25, { type: 'triangle', vol: .1, at: i * .08 })); },
};
// speed 0..1, y = world depth, danger 0..1
let next = 0, heart = 0, creak = 6, step = 0;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const CH = [[[50, 57, 62, 66, 69], [47, 54, 62, 66, 71], [55, 59, 62, 67, 74], [45, 52, 61, 64, 69]], [[48, 55, 60, 63, 67], [44, 51, 60, 63, 68], [46, 53, 58, 62, 65], [43, 50, 58, 62, 67]], [[38, 45, 50, 53, 56], [37, 44, 49, 52, 56], [36, 43, 50, 51, 55], [38, 45, 49, 53, 58]], [[34, 35, 41, 46, 47], [33, 39, 40, 46, 52], [32, 38, 44, 45, 51], [34, 40, 41, 47, 53]]];
export function audioFrame(dt, speed, boost, y, danger, playing) {
  if (!ctx) return; const t = ctx.currentTime, dp = clamp(-y / 280), z = y > -42 ? 0 : y > -112 ? 1 : y > -200 ? 2 : 3;
  hum.forEach((o, i) => o.frequency.setTargetAtTime((44 + speed * 42 + (boost ? 34 : 0)) * (i ? 2.01 : 1), t, .15)); humG.gain.setTargetAtTime(playing ? .035 + speed * .06 + (boost ? .05 : 0) : 0, t, .15);
  wind.gain.setTargetAtTime(.1 + (1 - dp) * .05, t, .5); windF.frequency.setTargetAtTime(420 - dp * 330, t, .5); droneG.gain.setTargetAtTime(dp * dp * .16 + danger * .1, t, .6);
  if (t > next) {
    next = t + (z === 0 ? 4.4 : z === 1 ? 5 : 6.2); const c = CH[z][step++ % 4];
    c.forEach((n, i) => tone(mtof(n), z > 1 ? 7 : 6, { type: i ? 'triangle' : 'sine', vol: (z > 1 ? .05 : .042) * (i ? 1 : 1.8), a: 1.6, at: i * .06, out: music }));
    if (z < 2) for (let i = 0; i < 4; i++) if (Math.random() < .7) tone(mtof(c[1 + ((Math.random() * 4) | 0)] + 12), 1.6, { type: 'sine', vol: .05, at: .4 + i * (.55 + (Math.random() < .3 ? .27 : 0)), out: music });
    if (z > 1 && Math.random() < .5) tone(mtof(c[4] + 24 + (Math.random() < .4 ? 1 : 0)), 3.5, { vol: .018, a: .8, at: 2, out: music });
  }
  if (danger > .25) { heart -= dt; if (heart < 0) { heart = 1.15 - danger * .6; sfx.heart(); } }
  creak -= dt; if (creak < 0) { creak = (z > 1 ? 7 : 16) + Math.random() * 12; if (z > 0 && playing) sfx.creak(); }
}
