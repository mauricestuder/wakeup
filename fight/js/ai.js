// The computer's brain. It sees the fight a little late, like a person, decides every few steps, and remembers what you do often.
import { ACT, MOVES, WHO } from './data.js';
import { blowOf, reach, NONE } from './sim.js';
// see: reaction in steps, wits: how often it does the right thing, rest: pause between decisions, combo: how well it chains
export const BRAIN = [{ see: 27, wits: .28, rest: 26, combo: .15, special: .25 }, { see: 19, wits: .55, rest: 14, combo: .5, special: .6 }, { see: 13, wits: .82, rest: 7, combo: .88, special: .95 }];
// 0 to 2, and everything in between
const between = (v) => { const i = Math.min(1, Math.floor(v)), a = BRAIN[i], b = BRAIN[i + 1], t = v - i, o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; o.see = Math.round(o.see); return o; };
// habits: how much somebody likes to come near, jump, throw, kick, wait
const LIKE = { nico: { near: 1.2, jump: .5, th: .6, wait: .5, far: .85 }, yara: { near: .9, jump: 1, th: .4, wait: .6, far: 1.1 }, bruno: { near: 1.5, jump: .35, th: 2.4, wait: .4, far: .7 }, kenji: { near: .7, jump: .5, th: .5, wait: 1.3, far: 1.15 }, zoe: { near: .95, jump: 1.2, th: .4, wait: .8, far: 1.1 }, viktor: { near: 1.4, jump: .4, th: .9, wait: .4, far: .9 }, mei: { near: 1.3, jump: .5, th: .5, wait: .7, far: 1 }, mayor: { near: 1, jump: .5, th: 1, wait: 1, far: 1.1 } };
const any = { near: 1, jump: .6, th: .7, wait: .7, far: 1 };
export class Brain {
  constructor(i, level = 1, rnd = Math.random, o = {}) { this.i = i; this.b = { ...between(level), ...o }; this.rnd = rnd; this.seen = []; this.plan = null; this.wait = 0; this.mem = { low: 1, over: .6, high: 2, throw: .8, jump: .8, n: 0 }; this.last = -1; this.tapped = 0; this.rep = 0; this.repId = ''; }
  pick(w) { let s = 0; for (const k in w) s += Math.max(0, w[k]); let r = this.rnd() * s; for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; } return Object.keys(w)[0]; }
  think(f) {
    const me = f.p[this.i], you = f.p[1 - this.i], B = this.b, rnd = this.rnd, L = LIKE[me.who] || any, b = blowOf(you);
    // what was to be seen a moment ago
    this.seen.push({ st: you.st, id: you.mv?.id, seg: you.seg, t: you.t, low: b?.low, over: b?.over, grab: b?.grab, air: you.y > .3, block: you.block, sq: you.low, n: you.mv ? f.t - you.t : 0, act: b && !b.counter ? b.act : null, left: you.mv ? you.mv.seq.slice(you.seg).reduce((n, q) => n + q.s + q.a + q.r, 0) - you.t : 0 });
    if (this.seen.length > B.see + 1) this.seen.shift(); const s = this.seen[0]; this.duck = s.sq || (this.rep > 1 && this.repLow); const d = Math.abs(me.x - you.x), out = { x: 0, y: 0, block: false, press: [] }, fwd = me.face;
    if (s.n && s.n !== this.last && s.act) { this.last = s.n; const m = this.mem; for (const k in m) m[k] *= .93; m[s.grab ? 'throw' : s.air ? 'jump' : s.low ? 'low' : s.over ? 'over' : 'high'] += 1; this.good = rnd() < B.wits; this.rep = s.id === this.repId ? this.rep + 1 : 0; this.repId = s.id; this.repN = f.t; this.repLow = s.low; this.repHigh = ACT[s.act].y[0] > 1.2 && !s.air; this.repAir = s.air; this.idea = this.pick({ block: 1.4, hit: 1, jump: s.low ? .9 : 0, none: 2.2 * (1 - B.wits) }); }
    const again = this.rep >= 2 && f.t - this.repN < 70;       // the same thing over and over
    // chains: go on when the blow has landed
    if (me.st === 'attack' && me.touch && !this.chained) { this.chained = true; if (rnd() < B.combo) { const c = me.mv.chain, w = you.st === 'hit' || you.st === 'fly'; let id = null; if (c === 'light') id = this.pick({ lp: me.chain < 2 ? 1 : 0, lk: me.chain < 2 ? .6 : 0, hp: w ? 1.6 : .5, hk: w ? 1 : .3 }); else if (c === 'heavy' && w && me.meter >= 33 && rnd() < B.special) id = me.meter >= 100 && rnd() < .7 ? 'su' : 'sp'; if (id) { out.press.push(id); return out; } } }
    if (me.st !== 'attack' || !me.touch) this.chained = false;
    if (['hit', 'fly', 'lie', 'thrown', 'ko'].includes(me.st)) { this.plan = null; this.wait = 0; return out; }
    // danger: block, duck or hit it out of the air
    const reachYou = s.act ? ACT[s.act].reach * you.d.size / 1.8 + .55 : 0, danger = s.act && s.id && d < reachYou + (s.air ? .5 : 0) && you.st !== 'hit' && you.st !== 'fly' && (you.mv || you.st === 'airhit');
    if (me.st === 'blocked' || (danger && this.good && (me.st === 'free'))) {
      const low = s.low && !s.air; if (s.grab && danger && this.good) { out.press.push(rnd() < .5 ? 'th' : 'lp'); return out; } if (s.air && me.st === 'free' && d < 1.15 && rnd() < .12 * B.wits) { out.y = -1; out.press.push('hp'); return out; }
      if (me.st === 'free' && me.meter >= 33 && me.know.includes('bsp') && rnd() < .012) { out.x = -fwd; out.press.push('sp'); return out; } out.block = true; out.y = s.over || s.air ? 0 : low ? -1 : 0; return out;
    }
    if (me.st !== 'free') { this.freed = true; return out; }
    if (this.freed) { this.freed = false; if (again && d < 1.25 && rnd() < B.wits) { this.wait = 0; return this.press(me, this.pick({ [you.low ? 'clp' : 'lp']: 1.2, clk: you.low ? .8 : 0, chk: you.low ? .5 : 0, th: d < .95 && !this.repLow ? 1 : 0, sp: me.meter >= 33 ? B.special : 0, chp: this.repAir ? 2 : 0, hp: you.low ? 0 : .3 }), out); } }
    if (again && d < 1.9 && !(you.st === 'hit' || you.st === 'fly' || you.st === 'lie')) { const idle = you.st === 'free'; if (this.repHigh && this.idea !== 'none') { out.y = -1; out.block = true; if (d < 1.3 && rnd() < .2 * B.wits) { out.block = false; out.press.push(this.pick({ hp: 1.4, lk: 1, hk: .8 })); } return out; } if (this.idea === 'block') { out.block = true; out.y = this.repLow ? -1 : 0; return out; } if (this.idea === 'jump' && idle && d > .8) { out.y = 1; out.x = fwd; this.airhit = 1; this.idea = 'hit'; return out; } if (this.idea === 'hit' && (you.st === 'attack' && you.t > 9 || rnd() < .08)) { const id = this.fits(me, d, 24, 'hard'); if (id) return this.press(me, id, out); } }
    // the other one missed or was blocked: hit back
    if (s.act && s.left > 0 && you.st === 'attack' && you.mv && you.t > (b ? b.s + b.a : 0) && you.seg === you.mv.seq.length - 1) { const free = b.s + b.a + b.r - you.t; if (free > 9 && rnd() < B.wits * .35) { const id = this.fits(me, d, free, 'hard'); if (id) { this.plan = null; return this.press(me, id, out); } } }
    if (you.st === 'lie' || you.st === 'rise') { if (d < 1.15) out.x = -fwd; else if (d > 1.7) out.x = fwd; return out; }
    if (this.wait > 0) { this.wait--; if (this.plan) this.move(out, fwd, d, f); return out; }
    this.wait = Math.round(B.rest * (.4 + rnd() * 1.2)); const close = 1.18, m = this.mem, sum = m.low + m.over + m.high + m.throw + m.jump;
    if (d > 2.1) this.plan = this.pick({ go: 2.2 * L.near, dash: .8 * L.near * B.wits, stay: .5 * L.wait, jump: .25 * L.jump, far: me.meter >= 33 && d < 2.35 && ['yara', 'kenji', 'zoe', 'mayor'].includes(me.who) ? B.special * .5 : 0 });
    else if (d > close + .12) this.plan = this.pick({ go: 1.3 * L.near, stay: .6 * L.wait, back: .35 * L.wait, hit: 1.4 * L.far, jump: .4 * L.jump, special: me.meter >= 33 ? .55 * B.special : 0, dash: .4 * L.near });
    else this.plan = this.pick({ hit: 2.6, low: .8 + (s.block && !s.sq ? 1.2 * B.wits : 0), over: s.sq ? 1.6 * B.wits : .25, throw: L.th * (s.block ? 1.6 * B.wits + .5 : .4) * (d < .95 ? 1.4 : .3), back: .5 * L.wait, guard: .7 * (m.high + m.low) / sum + .2, special: me.meter >= 33 ? .5 * B.special : 0, wait: .5 * L.wait });
    if (this.plan === 'hit') { const id = this.fits(me, d, 99); if (id) return this.press(me, id, out); this.plan = 'go'; }
    if (this.plan === 'low') { this.plan = null; return this.press(me, rnd() < .55 ? 'clk' : 'chk', out); }
    if (this.plan === 'over') { this.plan = null; const k = ['fhp', 'fhk'].find((q) => me.know.includes(q) && me.M[q].seq[0].over); if (k) return this.press(me, k, out); out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    if (this.plan === 'throw') { this.plan = null; out.press.push('th'); return out; }
    if (this.plan === 'special' || this.plan === 'far') { this.plan = null; const id = me.meter >= 100 && rnd() < .8 ? 'su' : this.pick({ sp: 2, dsp: me.know.includes('dsp') ? .7 : 0 }); const q = me.M[id].seq[0]; if (d < reach(me, q) + .1 + (q.go || 0)) return this.press(me, id, out); }
    if (this.plan === 'jump') { this.plan = null; out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    this.move(out, fwd, d, f); return out;
  }
  move(out, fwd, d) { const p = this.plan; if (p === 'go') out.x = d > .95 ? fwd : 0; else if (p === 'back') out.x = -fwd; else if (p === 'guard') out.block = true; else if (p === 'dash') { this.tapped = (this.tapped + 1) % 4; out.x = this.tapped % 2 ? fwd : 0; if (d < 1.4) this.plan = null; } }
  // a blow that reaches this far and is quick enough
  fits(me, d, time, hard, low = this.duck) { const w = {}; for (const id of ['lp', 'lk', 'hp', 'hk', 'fhp', 'fhk', 'sp', ...(low ? ['clp', 'clk', 'chk'] : [])]) { const m = me.M[id]; if (m.learn && !me.know.includes(id)) continue; if (m.cost && (me.meter < m.cost || !hard || this.rnd() > this.b.special)) continue; const b = m.seq[0]; if (low && ACT[b.act].y[0] > 1.1) continue; if (b.s > time || d > reach(me, b) + .14 + (b.go || 0) * .8) continue; w[id] = hard ? b.dmg : { lp: 1.6, lk: 1.3, hp: 1, hk: .9, fhp: .45, fhk: .45 }[id] || .4; } return Object.keys(w).length ? this.pick(w) : null; }
  press(me, id, out) { const f = me.face; if (id[0] === 'c') { out.y = -1; out.press.push(id.slice(1)); } else if (id === 'fhp' || id === 'fhk') { out.x = f; out.press.push(id.slice(1)); } else if (id === 'dsp') { out.y = -1; out.press.push('sp'); } else if (id === 'bsp') { out.x = -f; out.press.push('sp'); } else out.press.push(id); return out; }
  act(f) { const me = f.p[this.i]; if (f.phase !== 'fight' || f.stop > 0) { return { ...NONE, press: [] }; } if (me.st === 'air' && this.airhit) { const d = Math.abs(me.x - f.p[1 - this.i].x); if (me.vy < .02 && d < 1.4) { this.airhit = 0; return { x: 0, y: 0, block: false, press: [this.rnd() < .5 ? 'hk' : 'hp'] }; } return { ...NONE, press: [] }; } return this.think(f); }
}
