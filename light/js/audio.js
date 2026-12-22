// All sounds and the music are made in code with WebAudio.
import { clamp } from './noise.js';
import { load, store } from './state.js';
let ctx, master, music, nbuf, verb, wave, waveF, wind, windF, hiss, drone, droneG, muted = load('lastlight_mute', 0) === 1;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; store('lastlight_mute', muted ? 1 : 0); if (master) master.gain.setTargetAtTime(muted ? 0 : .7, ctx.currentTime, .05); }
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ctx.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  nbuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = ctx.createConvolver(); const L = ctx.sampleRate * 2.8, ir = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { lp += ((Math.random() * 2 - 1) - lp) * (.45 * (1 - i / L) + .04); q[i] = lp * Math.pow(1 - i / L, 2.6); } }
  verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .9; verb.connect(vg).connect(master); music = ctx.createGain(); music.gain.value = .5; music.connect(master); music.connect(verb);
  const loop = (freq, q, type) => { const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(0, Math.random() * 2); return [f, g]; };
  [waveF, wave] = loop(500, .4, 'lowpass'); [windF, wind] = loop(420, 1.6, 'bandpass'); [, hiss] = loop(5200, .7, 'bandpass');
  droneG = ctx.createGain(); droneG.gain.value = 0; droneG.connect(master); droneG.connect(verb); drone = [55, 58.3, 82.6].map((f) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(droneG); o.start(); return o; });
}
function tone(f, dur, { type = 'sine', vol = .15, to = 0, at = 0, a = .01, out = master, wet = 0 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out ?? master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } o.start(t); o.stop(t + dur + .05);
}
function noise(dur, { vol = .15, f = 800, to = 0, q = 1, type = 'bandpass', at = 0, a = .005, wet = 0 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } s.start(t, Math.random() * 2); s.stop(t + dur + .05);
}
const R = Math.random;
export const sfx = {
  ui() { tone(520, .06, { type: 'triangle', vol: .06 }); }, no() { tone(170, .2, { type: 'triangle', vol: .12, to: 120 }); },
  step(k, v) { if (k === 1) { noise(.09, { f: 190 + R() * 60, vol: .35 * v, q: 2 }); noise(.03, { f: 1400, vol: .05 * v }); } else if (k === 2) { noise(.28, { f: 700 + R() * 300, to: 1500, vol: .16 * v, q: 1 }); noise(.12, { f: 260, vol: .2 * v }); } else { noise(.11, { f: 900 + R() * 500, vol: .085 * v, q: .8, a: .012 }); noise(.08, { f: 240, vol: .12 * v, q: 1 }); } },
  take(k) { const f = { wood: 300, scrap: 1300, oil: 520, rope: 420 }[k] || 500; noise(.09, { f: f * 2, vol: .2, q: k === 'scrap' ? 9 : 2 }); tone(f, .16, { type: 'triangle', vol: .09 }); tone(f * 1.5, .2, { type: 'triangle', vol: .07, at: .07 }); },
  full() { tone(220, .14, { type: 'triangle', vol: .12 }); tone(180, .2, { type: 'triangle', vol: .12, at: .13 }); },
  crate() { noise(.25, { f: 600, vol: .4, q: 2, wet: .3 }); for (let i = 0; i < 4; i++) noise(.06, { f: 900 + R() * 900, vol: .2, q: 4, at: .08 + i * .07 }); tone(120, .2, { type: 'triangle', vol: .25, to: 60 }); },
  creak() { const f = 100 + R() * 70; tone(f, .9, { type: 'sawtooth', vol: .035, to: f * (.75 + R() * .5), a: .2, wet: .6 }); },
  light() { noise(.35, { f: 2600, to: 700, vol: .16, a: .02 }); tone(330, .9, { vol: .06, a: .1, wet: .5 }); tone(495, 1.1, { vol: .05, a: .2, at: .1, wet: .5 }); },
  out() { noise(.9, { f: 1800, to: 180, vol: .25, a: .01, wet: .4 }); tone(200, 1.2, { vol: .12, to: 60, wet: .6 }); }, low() { tone(311, .5, { vol: .07, wet: .5 }); tone(233, .8, { vol: .08, at: .25, wet: .6 }); },
  crank() { for (let i = 0; i < 9; i++) noise(.05, { f: 1700 + i * 60, vol: .16, q: 6, at: i * .09 }); tone(90, 1, { type: 'sawtooth', vol: .05, to: 210 }); },
  make() { [0, .16, .32].forEach((t) => { noise(.05, { f: 2100, vol: .26, q: 7, at: t, wet: .25 }); tone(620, .12, { type: 'triangle', vol: .08, at: t }); }); [392, 494, 587].forEach((f, i) => tone(f, .7, { type: 'triangle', vol: .07, at: .5 + i * .09, wet: .4 })); },
  store() { noise(.12, { f: 300, vol: .3, q: 1 }); tone(392, .3, { type: 'triangle', vol: .06, at: .1 }); tone(523, .4, { type: 'triangle', vol: .06, at: .2 }); },
  beam() { tone(55, 4, { type: 'sawtooth', vol: .16, to: 110, a: 1.2, wet: .6 }); [196, 247, 294, 392].forEach((f, i) => tone(f, 5, { type: 'triangle', vol: .09, a: .8, at: 1 + i * .35, wet: .8 })); noise(3, { f: 200, to: 2400, vol: .12, a: 1.5 }); },
  page() { noise(.22, { f: 3200, to: 1800, vol: .09, q: .8, a: .05 }); },
  click() { noise(.02, { f: 3000, vol: .3, q: 5 }); }, static() { noise(.5, { f: 2200, vol: .06, q: .5, a: .05 }); },
  // a voice on the radio, without words
  voice(who, n) { const b = who === 'Mara' ? 330 : 205; for (let i = 0; i < Math.min(16, n); i++) { const f = b * (1 + R() * .28 - (i / n) * .12); tone(f, .1, { type: who === 'Mara' ? 'square' : 'triangle', vol: who === 'Mara' ? .02 : .05, to: f * (.9 + R() * .2), at: i * .115 + R() * .02, a: .02, wet: .15 }); } if (who === 'Mara') noise(Math.min(2.2, n * .12), { f: 2600, vol: .022, q: .5, a: .1 }); },
  stone() { noise(.06, { f: 1500, vol: .3, q: 5, wet: .4 }); noise(.05, { f: 1100, vol: .16, q: 5, at: .13, wet: .4 }); }, throw() { noise(.2, { f: 700, to: 1500, vol: .08, a: .06 }); },
  pad(v, run) { noise(.12, { f: run ? 360 : 260, vol: (run ? .5 : .26) * v * v, q: 1.2, wet: .4 }); },
  listener(v, k) { if (k) { tone(410, .8, { type: 'sawtooth', vol: .05 + .09 * v, to: 170, a: .05, wet: 1 }); noise(.7, { f: 1400, to: 500, vol: .12 + .16 * v, q: 3, wet: .8 }); } else for (let i = 0; i < 4; i++) noise(.03, { f: 1500 + i * 170, vol: .08 + .16 * v, q: 11, at: i * .1 + R() * .04, wet: .8 }); },
  grab() { noise(.4, { f: 420, vol: .7, q: .8, wet: .3 }); noise(.3, { f: 3800, vol: .22, q: 4, at: .04 }); tone(80, .5, { type: 'triangle', vol: .5, to: 38 }); },
  tall() { tone(65, 3.5, { type: 'triangle', vol: .3, to: 58, a: .9, wet: 1 }); tone(311, 3.2, { vol: .03, a: 1.2, wet: 1 }); tone(329, 3.2, { vol: .025, a: 1.4, wet: 1 }); },
  heavy(v) { noise(.2, { f: 110, vol: .7 * v, q: 1, type: 'lowpass', wet: .5 }); tone(55, .22, { vol: .5 * v, to: 34 }); }, heart(v = 1) { tone(52, .15, { vol: .5 * v, to: 38 }); tone(48, .2, { vol: .34 * v, to: 34, at: .21 }); },
  whale() { tone(62, 5, { type: 'sawtooth', vol: .2, to: 41, a: 1.4, wet: 1.2 }); tone(124, 4, { vol: .12, to: 88, a: 1.2, at: .5, wet: 1.2 }); noise(4, { f: 160, vol: .3, a: 1.5, wet: .6 }); }, bell() { [220, 331, 446, 661].forEach((f, i) => tone(f, 4.5 - i * .7, { vol: .09 / (i + 1), wet: 1.3 })); },
};
const CH = { home: [[45, 57, 60, 64, 71], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]], out: [[45, 52, 59, 60, 64], [41, 53, 60, 64, 67], [38, 53, 57, 62, 64], [40, 52, 55, 59, 66]], clear: [[48, 55, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 72], [43, 55, 62, 67, 71]] };
const mtof = (m) => 440 * 2 ** ((m - 69) / 12); let next = 0, n = 0, heart = 0, crk = 5;
// where: home | out | clear, sea: 0..1 how near the water is, danger and fear 0..1
export function audioFrame(dt, { where, sea, danger, fear, lit, playing }) {
  if (!ctx) return; const t = ctx.currentTime, inn = where === 'home', sw = .55 + .45 * Math.sin(t * .62) * Math.sin(t * .23 + 1);
  wave.gain.setTargetAtTime((inn ? .035 : .05 + sea * .3) * sw, t, .4); waveF.frequency.setTargetAtTime(inn ? 220 : 380 + sw * 700, t, .4); wind.gain.setTargetAtTime((inn ? .025 : .09) * (.6 + .4 * Math.sin(t * .31)), t, .6); windF.frequency.setTargetAtTime(360 + 160 * Math.sin(t * .17) + 90 * Math.sin(t * .53), t, .5); hiss.gain.setTargetAtTime(playing ? .006 * lit : 0, t, .2);
  droneG.gain.setTargetAtTime(playing ? danger * .07 + fear * .13 : 0, t, .7); drone.forEach((o, i) => o.frequency.setTargetAtTime([55, 58.3, 82.6][i] * (1 + fear * .12), t, 1));
  if (t > next) { next = t + (inn ? 5.2 : 6.6) + (danger > .4 ? 2 : 0); const c = CH[where][n++ % 4], v = danger > .5 || fear > 0 ? .25 : 1; c.forEach((m, i) => tone(mtof(m), 7, { type: i ? 'triangle' : 'sine', vol: (i ? .026 : .06) * v, a: 1.9, at: i * .09, out: music })); if (n % 2 || inn) for (let i = 0; i < 3; i++) if (R() < .6) tone(mtof(c[2 + ((R() * 3) | 0)] + 12), 2.4, { vol: .038 * v, at: .8 + i * 1.25, out: music }); }
  const f = Math.max(danger > .55 ? danger : 0, fear > 0 ? .5 + fear * .5 : 0); if (f > 0 && playing) { heart -= dt; if (heart < 0) { heart = 1.25 - f * .65; sfx.heart(f); } }
  crk -= dt; if (crk < 0) { crk = 9 + R() * 16; if (inn) sfx.creak(); }
}
export { clamp };
