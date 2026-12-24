// The fight itself, without any graphics. step(fight, [inputA, inputB]) goes one 60th of a second further.
// An input: { x: -1 / 0 / 1 (left, right), y: -1 down / 1 up, block, press: ['lp', ...], hold: true while Space is held }
import { RULE as R, WHO, MOVES, ACT } from './data.js';
export const NONE = { x: 0, y: 0, block: false, press: [] };
export function fighter(who, i, opt = {}) {
  return { i, who, d: opt.size ? { ...WHO[who], size: opt.size } : WHO[who], M: MOVES[who], know: opt.know || ['fhp', 'fhk', 'dsp', 'bsp'], hp: Math.round(R.hp * WHO[who].hp / 100 * (opt.hp || 1)), max: Math.round(R.hp * WHO[who].hp / 100 * (opt.hp || 1)), pow: WHO[who].pow * (opt.pow || 1), meter: R.meterStart, wins: 0,
    x: 0, y: 0, vx: 0, vy: 0, face: 1, st: 'free', t: 0, mv: null, seg: 0, hitSeg: -1, low: false, block: false, stun: 0, safe: 0, buf: [], tap: [0, 0, 0], combo: 0, taken: 0, juggle: 0, walk: 0, at: 'head', heavy: 1, stats: { hits: 0, best: 0, blocks: 0, dmg: 0, throws: 0, supers: 0 } };
}
export function newFight(a, b, opt = {}) { const f = { p: [fighter(a, 0, opt.a), fighter(b, 1, opt.b)], opt, round: 0, ev: [], t: 0 }; newRound(f); return f; }
export function newRound(f) {
  f.round++; f.time = (f.opt.time ?? R.round) * 60; f.phase = 'ready'; f.pt = 0; f.stop = 0; f.slow = 0; f.flash = 0;
  f.p.forEach((p, i) => Object.assign(p, { hp: p.max, x: (i ? 1 : -1) * R.start, y: 0, vx: 0, vy: 0, face: i ? -1 : 1, st: 'free', t: 0, mv: null, low: false, block: false, stun: 0, safe: 0, buf: [], combo: 0, taken: 0, juggle: 0, walk: 0, armed: 0 }));
}
const ev = (f, k, o = {}) => f.ev.push({ k, ...o });
export const blowOf = (p) => p.mv?.seq[p.seg];
export const canAct = (p) => p.st === 'free' || (p.st === 'dash' && p.t > 9);
const grounded = (p) => p.y <= 0;
// how far a blow goes: big people reach further
export const reach = (p, b) => ACT[b.act].reach * (p.d.size / 1.8) + (b.long || 0);
export const near = (f) => Math.abs(f.p[0].x - f.p[1].x);
function go(f, p, id) {
  // the same blow again and again gets weaker, until you use another one
  p.same = id === p.lastId ? (p.same || 0) + 1 : 0; p.lastId = id;
  const m = p.M[id]; p.mv = m; p.st = m.air ? 'airhit' : 'attack'; p.t = 0; p.seg = 0; p.hitSeg = -1; p.touch = 0; p.low = !!m.low; p.block = false; p.vx *= m.air ? 1 : .3; p.safe = 0; p.counter = false; p.combo0 = p.combo;
  if (m.cost) p.meter -= m.cost; if (m.super) { f.stop = 46; f.flash = 46; p.stats.supers++; ev(f, 'super', { i: p.i, name: m.name }); } else if (m.name) ev(f, 'special', { i: p.i, name: m.name, cost: m.cost || 0 });
  ev(f, 'move', { i: p.i, id }); return true;
}
// which move does a button mean right now?
export function meaning(p, b, inp) {
  const fwd = inp.x * p.face, know = (k) => p.M[k] && (!p.M[k].learn || p.know.includes(k)), paid = (k) => p.meter >= (p.M[k].cost || 0);
  if (!grounded(p)) return b === 'lp' || b === 'hp' ? 'jp' : b === 'lk' || b === 'hk' ? 'jk' : null;
  if (b === 'su') return paid('su') ? 'su' : null;
  if (b === 'sp') { const k = inp.y < 0 && know('dsp') ? 'dsp' : fwd < 0 && know('bsp') ? 'bsp' : 'sp'; return paid(k) ? k : null; }
  if (b === 'th') return 'th'; if (inp.y < 0) return 'c' + b; if (fwd > 0 && (b === 'hp' || b === 'hk') && know('f' + b)) return 'f' + b; return b;
}
const RANK = { light: 1, heavy: 2, special: 3, super: 4 };
function mayChain(p, id) { const m = p.mv, n = p.M[id]; if (!m || !p.touch || p.st !== 'attack') return false; if (!m.chain || !n.chain || n.air) return false; if (p.seg < m.seq.length - 1 && !n.super) return false; const b = blowOf(p); if (b.grab || p.t > b.s + b.a + 9) return false; return n.chain === 'light' ? m.chain === 'light' && p.chain < (p.d.links || 3) : RANK[n.chain] > RANK[m.chain]; }
function control(f, p, o, inp) {
  p.tap = p.tap.map((t) => Math.max(0, t - 1)); for (const b of inp.press) p.buf.push({ b, t: R.buffer, x: inp.x, y: inp.y }); p.buf = p.buf.filter((q) => q.t-- > 0); if (inp.x !== p.lastX && inp.x) { const k = inp.x + 1; if (p.tap[k] && canAct(p) && grounded(p) && p.st === 'free' && !inp.block) dash(f, p, inp.x); p.tap[k] = 13; } p.lastX = inp.x;
  // the oldest press first; quick fingers can be up to three presses ahead
  if (p.buf.length > 3) p.buf.splice(0, p.buf.length - 3); const used = (q) => { p.buf.splice(0, p.buf.indexOf(q) + 1); for (const r of p.buf) r.t = R.buffer + 3; };
  for (const q of [...p.buf]) {
    const id = meaning(p, q.b, { x: q.x || inp.x, y: q.y || inp.y }); if (!id) { if ((q.b === 'sp' || q.b === 'su') && q.t === R.buffer - 1 && grounded(p)) ev(f, 'nometer', { i: p.i }); continue; }
    if (grounded(p) ? canAct(p) : p.st === 'air') { p.chain = 0; used(q); go(f, p, id); return; } if (grounded(p) && mayChain(p, id)) { p.chain = p.M[id].chain === 'light' ? (p.chain || 0) + 1 : 0; used(q); go(f, p, id); return; }
  }
  if (!canAct(p)) { if (p.st === 'blocked') { p.low = inp.y < 0; p.block = inp.block; } return; }
  if (p.st === 'dash') return;
  p.block = !!inp.block; p.low = inp.y < 0; p.walk = 0;
  if (inp.y > 0 && !p.block) { p.st = 'air'; p.t = 0; p.vy = R.jump; p.vx = inp.x * .052; ev(f, 'jump', { i: p.i }); return; }
  if (!p.low && !p.block && inp.x) { p.walk = inp.x * p.face; p.vx = inp.x * p.d.walk * (p.walk < 0 ? R.walkBack : 1); } else p.vx = 0;
}
function dash(f, p, x) { p.st = 'dash'; p.t = 0; p.walk = x * p.face; p.vx = x * (p.walk > 0 ? R.dashV : R.backV); p.block = false; p.low = false; if (p.walk < 0) p.safe = 6; ev(f, 'dash', { i: p.i }); }
const hurtTop = (p) => (p.low && p.y <= 0 ? 1.18 : 1.72) * p.d.size / 1.8;
function guards(p, b) { if (!p.block || !grounded(p) || !(p.st === 'free' || p.st === 'blocked')) return false; if (b.low) return p.low; if (b.over) return !p.low; return true; }
const old = (p) => Math.min(6, Math.max(0, (p.same || 0) - 2));
function hurt(f, a, v, b, o = {}) {
  const act = ACT[b.act], n = v.taken, k = Math.max(R.scaleMin, R.scale ** n), counter = v.st === 'attack' || v.st === 'airhit', dmg = Math.max(1, b.dmg * a.pow * k * (counter && !o.throw ? 1.15 : 1) * R.stale ** old(a));
  v.hp = Math.max(f.opt.train ? 1 : 0, v.hp - dmg); v.taken++; a.combo++; a.stats.hits++; a.stats.dmg += dmg; a.stats.best = Math.max(a.stats.best, a.combo); a.meter = Math.min(100, a.meter + (a.mv?.cost ? .4 : 1) * b.dmg * R.gain); v.meter = Math.min(100, v.meter + b.dmg * R.gainHurt);
  v.mv = null; v.block = false; v.at = act.at; v.heavy = b.w || 1; v.t = 0; v.counter = false; v.hitN = (v.hitN || 0) + 1; const back = a.face; const wall = Math.abs(v.x) > R.wall - .05 && Math.sign(v.x) === back; v.vx = back * b.push; if (wall) a.vx = -back * b.push * .9;
  const air = !grounded(v) || v.st === 'fly'; if (b.up || b.down || air || v.hp <= 0) { v.st = 'fly'; v.vy = b.up ? b.up * (air ? .56 : .76) : air ? .09 : b.w > 2 ? .13 : .1; v.vx = back * (b.up ? .022 : .035 + b.push * .35); v.juggle++; if (v.y <= 0) v.y = .01; v.low = false; } else { v.st = 'hit'; v.stun = Math.max(8, b.stun - old(a)); }
  f.stop = v.hp <= 0 ? 14 : [0, 5, 9, 13][b.w || 1]; ev(f, 'hit', { i: a.i, act: b.act, at: act.at, w: b.w || 1, dmg, combo: a.combo, counter, x: v.x - back * .12, y: v.y + (act.y[0] + act.y[1]) / 2 * (act.at === 'head' && v.low ? .7 : 1), super: !!a.mv?.super, old: old(a) });
}
function strike(f, a, v) {
  const b = blowOf(a); if (!b || a.hitSeg === a.seg || a.t < b.s || a.t >= b.s + b.a || b.counter) return; const act = ACT[b.act], k = a.d.size / 1.8, dx = (v.x - a.x) * a.face; if (dx < -.15 || dx > reach(a, b) + .2 || v.safe > 0) return;
  if (['lie', 'rise', 'thrown', 'throw', 'ko'].includes(v.st)) return; const lo = a.y + act.y[0] * k, hi = a.y + act.y[1] * k; if (lo > v.y + hurtTop(v) || hi < v.y + (v.st === 'fly' ? .1 : 0) + (v.y > 0 ? .25 : 0)) return;
  if (b.grab) { if (v.y > 0 || ['hit', 'blocked', 'fly'].includes(v.st) || v.st === 'air') return; a.hitSeg = a.seg; startThrow(f, a, v, b); return; }
  if (v.st === 'fly' && v.juggle >= R.juggle) return;
  a.hitSeg = a.seg; a.touch = 1;
  const vb = blowOf(v); if (vb?.counter && v.t >= vb.s && v.t < vb.s + vb.a && !a.mv.air) { v.seg = 1; v.t = 0; v.hitSeg = -1; v.safe = 14; f.stop = 16; ev(f, 'counter', { i: v.i, x: v.x, y: 1.3 }); a.st = 'hit'; a.stun = 32; a.mv = null; a.vx = 0; a.at = 'head'; a.t = 0; a.heavy = 1; return; }
  if (guards(v, b)) { v.st = 'blocked'; v.t = 0; v.stun = Math.max(4, b.stunB); v.heavy = b.w; v.vx = a.face * b.push * .9; if (Math.abs(v.x) > R.wall - .05) a.vx = -a.face * b.push * .9; const chip = a.mv.cost ? b.dmg * R.chip : 0; if (chip) v.hp = Math.max(1, v.hp - chip); a.meter = Math.min(100, a.meter + (a.mv.cost ? 0 : b.dmg * R.gainBlock)); v.meter = Math.min(100, v.meter + b.dmg * .5); v.stats.blocks++; f.stop = b.w > 1 ? 7 : 4; ev(f, 'block', { i: v.i, w: b.w, x: v.x - a.face * .3, y: v.y + (act.y[0] + act.y[1]) / 2 }); return; }
  if (vb?.arm && v.st === 'attack' && v.t < vb.s + vb.a && !v.armed && !a.mv.super && !a.mv.cost) { v.armed = 1; const d = b.dmg * a.pow * .7; v.hp = Math.max(1, v.hp - d); f.stop = 7; ev(f, 'armour', { i: v.i, x: v.x - a.face * .2, y: 1.2 }); return; }
  hurt(f, a, v, b);
}
function startThrow(f, a, v, b) {
  if (v.st === 'attack' && blowOf(v)?.grab && !a.mv.cost && v.t < blowOf(v).s + 3) { for (const p of [a, v]) { p.st = 'hit'; p.t = 0; p.mv = null; p.stun = 20; p.at = 'body'; p.heavy = 1; p.vx = -p.face * .1; } ev(f, 'tech', { x: (a.x + v.x) / 2, y: 1.2 }); return; }
  a.st = 'throw'; a.t = 0; a.grip = b; v.st = 'thrown'; v.t = 0; v.mv = null; v.vx = v.vy = 0; v.block = false; v.low = false; a.stats.throws++; f.stop = 4; ev(f, 'grab', { i: a.i, x: v.x, y: 1.3 });
}
export const THROW = { slam: { len: 62, at: 40 }, trip: { len: 46, at: 26 } };
export const throwOf = (a) => THROW[a.grip?.grab === 'slam' ? 'slam' : 'trip'];
function motion(f, p, o) {
  p.t++; if (p.safe > 0) p.safe--; const fr = () => { p.vx *= .86; };
  if (p.st === 'free') { if (!p.walk) p.vx = 0; }
  else if (p.st === 'dash') { if (p.t > 9) p.vx *= .8; if (p.t >= R.dash) { p.st = 'free'; p.t = 0; } }
  else if (p.st === 'air' || p.st === 'airhit') { p.y += p.vy; p.vy -= R.gravity; if (p.st === 'airhit' && p.t >= p.mv.len) { p.st = 'air'; p.mv = null; } if (p.y <= 0) { p.y = 0; p.vy = 0; p.vx = 0; p.st = 'land'; p.t = 0; p.mv = null; ev(f, 'land', { i: p.i, x: p.x }); } }
  else if (p.st === 'land') { if (p.t >= 4) { p.st = 'free'; p.t = 0; } }
  else if (p.st === 'attack') {
    const b = blowOf(p); fr(); if (p.t < (b.safe || 0)) p.safe = 1;
    if (b.go && p.t < b.s + 1 && p.t > b.s * .3) { const v = b.go / (b.s * .7), gap = Math.abs(o.x - p.x); if (gap > .78 || b.go < 0) p.x += p.face * v; }
    if (b.hop) p.y = Math.max(0, Math.sin(Math.min(1, p.t / (b.s + b.a)) * Math.PI) * b.hop * 2.6);
    if (b.counter && p.t >= b.s + b.a + b.r) { p.st = 'free'; p.t = 0; p.mv = null; p.y = 0; }
    else if (p.t >= b.s + b.a + b.r) { if (p.seg < p.mv.seq.length - 1 && !b.counter) { p.seg++; p.t = 0; p.touch = 0; if (o.st !== 'fly') p.face = Math.sign(o.x - p.x) || p.face; } else { p.st = 'free'; p.t = 0; p.mv = null; p.low = false; p.y = 0; p.armed = 0; } }
  } else if (p.st === 'hit' || p.st === 'blocked') { fr(); if (p.t >= p.stun) { p.st = 'free'; p.t = 0; p.taken = 0; o.combo = 0; } }
  else if (p.st === 'fly') { p.y += p.vy; p.vy -= R.gravity * .82; if (p.y <= 0) { p.y = 0; p.vy = 0; p.st = p.hp <= 0 ? 'ko' : 'lie'; p.t = 0; ev(f, 'fall', { i: p.i, x: p.x }); } }
  else if (p.st === 'lie') { fr(); if (p.t >= R.lie) { p.st = 'rise'; p.t = 0; p.taken = 0; o.combo = 0; p.juggle = 0; } } else if (p.st === 'rise') { p.vx = 0; if (p.t >= R.rise) { p.st = 'free'; p.t = 0; p.safe = 4; } } else if (p.st === 'ko') fr();
  else if (p.st === 'throw') { const T = throwOf(p); p.vx = 0; if (p.t === T.at) { const b = p.grip; o.x = p.x + p.face * (b.grab === 'slam' ? .75 : .85); hurt(f, p, o, { ...b, down: 1, push: .06, w: 3 }, { throw: 1 }); o.st = 'fly'; o.y = b.grab === 'slam' ? .25 : .2; o.vy = -.02; o.vx = p.face * .03; o.juggle = 9; } if (p.t >= T.len) { p.st = 'free'; p.t = 0; p.mv = null; } }
  else if (p.st === 'thrown') { const T = throwOf(o); o.x += 0; const want = o.x + o.face * .62; p.x += (want - p.x) * .3; if (o.st !== 'throw') { p.st = 'free'; p.t = 0; } }
  p.x += p.vx;
}
export function step(f, inputs) {
  f.ev.length = 0; f.t++; const [a, b] = f.p; f.pt++;
  if (f.phase === 'ready') { if (f.pt === 1) ev(f, 'round', { n: f.round }); if (f.pt >= (f.opt.quick ? 1 : 110)) { f.phase = 'fight'; f.pt = 0; ev(f, 'go'); } return f.ev; }
  if (f.phase === 'over') { for (const [p, o] of [[a, b], [b, a]]) { if (p.st === 'free' || p.st === 'dash' || p.st === 'land') { p.vx = 0; p.walk = 0; p.block = false; p.low = false; p.t++; } else motion(f, p, o); } fence(f); return f.ev; }
  if (f.flash > 0) f.flash--; if (f.stop > 0) { f.stop--; for (const p of f.p) for (const q of inputs[p.i].press) p.buf.push({ b: q, t: R.buffer, x: inputs[p.i].x, y: inputs[p.i].y }); return f.ev; }
  if (!f.opt.train) f.time--;
  for (const [p, o] of [[a, b], [b, a]]) { if (['free', 'land'].includes(p.st) || (p.st === 'attack' && p.t < 3 && p.seg === 0)) { const s = Math.sign(o.x - p.x); if (s && Math.abs(o.x - p.x) > .05) p.face = s; } control(f, p, o, inputs[p.i]); }
  motion(f, a, b); motion(f, b, a); fence(f);
  // both can hit at the same time: who comes first changes every step
  const [p, q] = f.t % 2 ? [a, b] : [b, a]; const both = blowOf(p) && blowOf(q); strike(f, p, q); if (!both || q.mv) strike(f, q, p);
  if (f.opt.train) { for (const p of f.p) { if (p.st === 'free' && p.t > 40) p.hp = Math.min(p.max, p.hp + 1); if (f.opt.meter) p.meter = 100; } }
  else if (a.hp <= 0 || b.hp <= 0 || f.time <= 0) {
    const ko = a.hp <= 0 || b.hp <= 0, ra = a.hp / a.max, rb = b.hp / b.max, w = Math.abs(ra - rb) < .001 ? -1 : ra > rb ? 0 : 1; f.phase = 'over'; f.pt = 0; f.win = w; if (w >= 0) f.p[w].wins++; else { a.wins++; b.wins++; } f.perfect = w >= 0 && f.p[w].hp >= f.p[w].max; f.ko = ko; ev(f, 'end', { ko, win: w, perfect: f.perfect });
  }
  return f.ev;
}
function fence(f) {
  const [a, b] = f.p, W = R.wall; for (const p of f.p) p.x = Math.max(-W, Math.min(W, p.x));
  if (['throw', 'thrown', 'ko', 'lie'].includes(a.st) || ['throw', 'thrown', 'ko', 'lie'].includes(b.st) || Math.abs(a.y - b.y) > 1.1) return; const dx = b.x - a.x, min = R.push * 2 * (a.d.size + b.d.size) / 3.6, over = min - Math.abs(dx);
  if (over > 0) { const s = Math.sign(dx) || (a.face > 0 ? 1 : -1); a.x -= s * over / 2; b.x += s * over / 2; for (const [p, o] of [[a, b], [b, a]]) { if (p.x > W) { o.x -= p.x - W; p.x = W; } if (p.x < -W) { o.x += -W - p.x; p.x = -W; } } }
}
// has somebody won the whole fight? -1: not yet
export const winner = (f) => { const [a, b] = f.p; if (a.wins >= R.wins && b.wins >= R.wins) return a.wins > b.wins ? 0 : b.wins > a.wins ? 1 : -1; return a.wins >= R.wins ? 0 : b.wins >= R.wins ? 1 : -1; };
