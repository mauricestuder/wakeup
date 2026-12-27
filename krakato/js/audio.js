// The sound engine, the music and the people who watch. The sounds of the fight are in sounds.js. Everything is made in code with WebAudio. The people who watch are very quiet on purpose.
import { S } from './state.js';
let ctx, master, music, fx, bus, sides = [], crowd, nbuf, verb, amb, ambF, on = null, next = 0, beat = 0, timer = 0;
const HUSH = .0025, hush = () => ({ ring: HUSH, temple: HUSH * .6 }[on] || 0), gain = (k) => S.opt[k] ** 2 * 1.2, set = (n, v) => n && n.gain.setTargetAtTime(v, ctx.currentTime, .05), r = (a, b) => a + Math.random() * (b - a), BEND = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4) / Math.tanh(2.4));
export { r };
// where the next sounds come from: -1 left, 0 middle, 1 right
export const side = (x = 0) => { if (ctx) bus = sides[Math.round(Math.max(-1, Math.min(1, x)) * 3) + 3]; };
export const mixer = () => { if (!ctx) return; set(music, gain('music') * .55); set(fx, gain('sfx')); set(crowd, gain('crowd')); };
// everything silent, for the button on the phone
let off = false; export const mute = (v) => { off = v; if (ctx) set(master, v ? 0 : 1); return off; }, muted = () => off;
let sleeps = false; export const asleep = () => ctx?.state, audioSleep = (z) => { sleeps = z; if (ctx) (z ? ctx.suspend() : ctx.resume())?.catch?.(() => {}); };
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running' && !sleeps) ctx.resume(); return; } try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.connect(G(.5, ctx.destination)); master = G(off ? 0 : 1, cp); music = G(gain('music') * .55, master); fx = G(gain('sfx'), master); sides = [-3, -2, -1, 0, 1, 2, 3].map((i) => { if (!i || !ctx.createStereoPanner) return fx; const q = ctx.createStereoPanner(); q.pan.value = i * .2; q.connect(fx); return q; }); bus = fx; crowd = G(gain('crowd'), master);
  nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = ctx.createConvolver(); const L = ctx.sampleRate * 1.4 | 0, ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.2 * .5; } verb.buffer = ir; verb.connect(G(.6, master));
  const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; ambF = ctx.createBiquadFilter(); ambF.type = 'bandpass'; ambF.frequency.value = 380; ambF.Q.value = .9; amb = G(0, crowd); s.connect(ambF).connect(amb); s.start(); amb.gain.value = hush();
}
// drive: bends the wave, so that deep sounds are heard on small speakers too
export function tone(f, dur, { type = 'sine', vol = .15, to = 0, at = 0, a = .005, out = bus, wet = 0, cut = 0, drive = 0 } = {}) { if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); let h = o; if (cut) { const b = ctx.createBiquadFilter(); b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(80, cut * .3), t + dur); o.connect(b); h = b; } if (drive) { const k = ctx.createGain(), w = ctx.createWaveShaper(); k.gain.value = drive; w.curve = BEND; h.connect(k).connect(w); h = w; } h.connect(g).connect(out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } o.start(t); o.stop(t + dur + .05); }
export function noise(dur, { vol = .15, f = 800, to = 0, q = 1, type = 'bandpass', at = 0, a = .003, wet = 0, out = bus } = {}) { if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } s.start(t, Math.random()); s.stop(t + dur + .05); }
// Somebody makes a sound: a buzz that goes through a mouth. form: the tones of the mouth [Hz, how loud], move: how the mouth opens (more than 1) or closes, rough: how often it flutters in a second, deep: how much
export function voice(f, dur, { to = 0, mid = 0, vol = .2, form = [[600, 1]], move = 1, rough = 0, deep = .6, at = 0, a = .015, wet = 0, out = bus } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), am = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (mid) o.frequency.exponentialRampToValueAtTime(mid, t + dur * .3); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (rough) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = rough * r(.92, 1.08); am.gain.value = 1 - deep / 2; d.gain.value = deep / 2; l.connect(d).connect(am.gain); l.start(t); l.stop(t + dur + .05); } o.connect(am);
  for (const [hz, v] of form) { const b = ctx.createBiquadFilter(), k = ctx.createGain(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(hz, t); if (move !== 1) b.frequency.exponentialRampToValueAtTime(hz * move, t + dur); k.gain.value = v * 2.4; am.connect(b).connect(k).connect(g); }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, dur * .55)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); } o.start(t); o.stop(t + dur + .05);
}
// voices of the people who watch: 0 to 1. In the temple they are a little quieter
export function cheer(k) {
  if (!ctx || !hush()) return; if (on === 'temple') k *= .7; const t = ctx.currentTime; amb.gain.cancelScheduledValues(t); amb.gain.setTargetAtTime(hush() + k * k * .06, t, .12); amb.gain.setTargetAtTime(hush(), t + .3 + k * .8, .5); ambF.frequency.setTargetAtTime(450 + k * 250, t, .1); ambF.frequency.setTargetAtTime(380, t + .8 + k, .6);
  for (let i = 0; i < k * 7; i++) { const f = r(210, 460); tone(f, r(.3, .8), { type: 'sawtooth', vol: .016 + k * .012, to: f * r(1.1, 1.5), at: r(0, .5), a: .09, cut: r(900, 1700), out: crowd, wet: .5 }); } if (k > .7) for (let i = 0; i < 12; i++) noise(.03, { f: r(1000, 1900), vol: r(.03, .07), at: r(.1, 1.8), out: crowd });
}
// many mouths at once. ooh: something hard has happened, clap: well done
export function ooh(k = 1) { if (!ctx || !hush()) return; if (on === 'temple') k *= .7; for (let i = 0; i < 9; i++) { const f = r(150, 340); voice(f, r(.55, .9), { mid: f * 1.12, to: f * .72, vol: .020 * k, form: [[430, 1], [850, .5]], move: .8, at: r(0, .13), a: .12, out: crowd, wet: .5 }); } }
export function clap(k = 1) { if (!ctx || !hush()) return; if (on === 'temple') k *= .7; for (let i = 0; i < 26 * k; i++) noise(.025, { f: r(900, 1900), vol: r(.03, .08) * k, q: 1.2, at: r(.05, 1.5) ** 1.1, out: crowd, wet: .15 }); }
// small things far away, now and then: a whistle and a camera in the ring, crickets and wind bells at the temple
function life() {
  const o = { out: crowd, wet: .5 }, q = Math.random(); if (on === 'ring') { if (q < .10) { tone(1500, .16, { ...o, vol: .012, to: 2300, a: .03 }); tone(2300, .28, { ...o, vol: .012, to: 1600, at: .17, a: .03 }); } else if (q < .25) { noise(.012, { ...o, f: 3800, vol: .05 }); noise(.02, { ...o, f: 2600, vol: .035, at: .07 }); } else if (q < .33) voice(r(200, 320), .4, { ...o, vol: .022, mid: 360, to: 250, form: [[620, 1], [1100, .6]], a: .05 }); }
  if (on === 'temple') { if (q < .34) for (let i = 0; i < 9; i++) tone(4100, .022, { ...o, vol: .012, at: i * .045 + (i > 4 ? .2 : 0), a: .004 }); else if (q < .48) for (let i = 0; i < 4; i++) tone([1175, 1397, 1760, 2093][Math.random() * 4 | 0], 1.1, { ...o, vol: .014, at: i * r(.12, .3), a: .003 }); }
}
// ---- music ---- every place has its own. Numbers are half tones above the key, holes are rests
const SONG = {
  // plucked, sneaky, with a double bass
  menu: { bpm: 96, key: 55, bass: [0, , , 7, , , 5, , 0, , , 3, , 5, 6, 7], lead: [, , 12, , 15, , , 14, , , 12, , 10, , , , , , 12, , 17, , , 15, , , 14, , 10, , 11, ], drum: 'k..hs.h.k..hs.hh', pluck: 1, vol: 1 },
  ring: { bpm: 118, key: 49, bass: [0, 0, , 3, , 0, 5, , 0, 0, , 3, , 6, 5, 3], lead: [12, , , 15, , , 17, , 15, , 12, , , , 10, , 12, , , 15, , , 18, 17, 15, , 12, , 10, , 7, ], drum: 'k.hks.h.k.hks.hs', brass: 1, vol: 1 },
  // a bamboo flute scale over deep drums
  temple: { bpm: 100, key: 55, bass: [0, , , , 0, , , , -4, , , , -2, , , ], lead: [12, , , 13, 12, , 7, , , , 8, , 7, , 5, , 7, , , , 12, , 13, , 17, , , 15, 13, , 12, ], drum: 'k..k..t.k.t.k.tt', flute: 1, vol: 1 },
};
function play(s, i, at) {
  const o = { out: music, at }, d = s.drum[i % 16], n = (k) => s.key * 2 ** (k / 12), b = s.bass[i % 16], l = s.lead[i % 32], q = 60 / s.bpm / 4;
  if (d === 'k') { tone(s.flute ? 78 : 105, s.flute ? .34 : .16, { ...o, vol: .42, to: s.flute ? 46 : 42 }); if (s.flute) noise(.05, { ...o, f: 300, vol: .12 }); } if (d === 's') { noise(.12, { ...o, f: 1700, vol: .13, q: .7 }); tone(190, .07, { ...o, vol: .10, to: 120 }); } if (d === 'h' || d === 's') noise(.03, { ...o, f: 6800, vol: .035, q: 1.2 }); if (d === 't') { tone(150, .14, { ...o, vol: .15, to: 100 }); noise(.03, { ...o, f: 1300, vol: .07, q: 2 }); }
  if (b !== undefined) { tone(n(b), q * 2.4, { ...o, type: 'triangle', vol: .30, cut: 700 }); tone(n(b) * 2, q * 1.2, { ...o, type: 'triangle', vol: .07 }); }
  if (l !== undefined) { const f = n(l) * (s.flute ? 4 : 2) / (s.flute ? 2 : 1); if (s.pluck) { tone(f, .26, { ...o, type: 'triangle', vol: .11, wet: .25 }); tone(f * 2, .08, { ...o, vol: .04 }); } if (s.brass) { tone(f, q * 1.7, { ...o, type: 'sawtooth', vol: .05, a: .02, cut: 1900, wet: .12 }); tone(f * 1.004, q * 1.7, { ...o, type: 'square', vol: .025, a: .02, cut: 1500 }); } if (s.flute) { tone(f, q * 3.2, { ...o, vol: .10, a: .05, wet: .5 }); tone(f * 2, q * 2.6, { ...o, vol: .018, a: .06, wet: .4 }); noise(q * 2, { ...o, f: f * 2, vol: .012, q: 3, a: .04 }); } }
}
export function song(name) { if (on === name) return; on = name; beat = 0; if (ctx) { next = ctx.currentTime + .15; amb.gain.setTargetAtTime(hush(), ctx.currentTime, .4); } clearInterval(timer); if (!name) return; timer = setInterval(() => { if (!ctx || ctx.state !== 'running') return; if (next < ctx.currentTime - .3) next = ctx.currentTime + .05; const s = SONG[on]; while (next < ctx.currentTime + .22) { play(s, beat, next - ctx.currentTime); if (beat % 16 === 9) life(); beat++; next += 60 / s.bpm / 4 * (s.pluck ? (beat % 2 ? 1.14 : .86) : 1); } }, 60); }
