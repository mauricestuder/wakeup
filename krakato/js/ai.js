// The computer's brain. It sees the fight a little late, like a person, decides every few steps, and remembers what you do often.
import { blowOf, reach, top, NONE } from './sim.js';
import { RULE } from './data.js';
// see: reaction in steps, wits: how often it does the right thing, rest: pause between decisions, combo: how well it chains, spam: wits against somebody who does the same thing over and over, super: how often it thinks of the super move
export const BRAIN = [{ see: 32, wits: .18, rest: 38, combo: .08, special: .2, spam: .18, super: .25 }, { see: 22, wits: .42, rest: 21, combo: .33, special: .5, spam: .9, super: .5 }, { see: 16, wits: .70, rest: 11, combo: .7, special: .8, spam: .93, super: .85 }];
// 0 to 2, and everything in between
const between = (v) => { const i = Math.min(1, Math.floor(v)), a = BRAIN[i], b = BRAIN[i + 1], t = v - i, o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; o.see = Math.round(o.see); return o; };
// habits: how much somebody likes to come near, jump, throw, wait
const LIKE = { quibbo: { near: 1.4, jump: 1.1, th: .8, wait: .5, sp: .7, quick: .62 }, glubbok: { near: .95, jump: .5, th: 1.0, wait: .9, sp: .7, quick: 1.2, sharp: .96 }, rukko: { near: 1.0, jump: .35, th: 1.1, wait: .8, sp: .7, quick: 1.68, dash: .3, sharp: 1.16 } };       // sharp: he is slow, so he has to see more
// from how far away the super move makes sense, and from where they hit
const FAR = { quibbo: 2.5, glubbok: 3.6, rukko: 2.3 }, NEAR = { quibbo: 1.68, glubbok: 1.95, rukko: 1.85 };
export class Brain {
  constructor(i, level = 1, rnd = Math.random, o = {}) { this.i = i; this.b = { ...between(level), ...o }; this.rnd = rnd; this.seen = []; this.plan = null; this.wait = 0; this.mem = { low: 1, over: .6, high: 2, throw: .8, jump: .8 }; this.last = -1; this.tapped = 0; this.rep = 0; this.repId = ''; this.know = o.know || null; }
  pick(w) { let s = 0; for (const k in w) s += Math.max(0, w[k]); let r = this.rnd() * s; for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; } return Object.keys(w)[0]; }
  // what was to be seen a moment ago
  look(f) {
    const you = f.p[1 - this.i], b = blowOf(you);
    this.seen.push({ st: you.st, id: you.mv?.id, seg: you.seg, t: you.t, low: b?.low, over: b?.over, grab: b?.grab, flat: b?.flat, air: you.y > .3, block: you.block, sq: you.low, n: you.mv ? f.t - you.t : 0, b: b && !b.none ? b : null, rank: you.mv?.rank });
    if (this.seen.length > this.b.see + 1) this.seen.shift(); return this.seen[0];
  }
  think(f) {
    if (!this.ready) { this.ready = 1; this.b.wits *= LIKE[f.p[this.i].who].sharp || 1; } if (this.know) this.b.wits = this.w0 ? this.w0 + (1 - this.w0) * .30 * this.know.old() : (this.w0 = this.b.wits); const me = f.p[this.i], you = f.p[1 - this.i], B = this.b, rnd = this.rnd, L = LIKE[me.who], b = blowOf(you), out = { x: 0, y: 0, press: [] }, fwd = me.face, d = Math.abs(me.x - you.x), s = this.look(f); this.duck = s.sq;
    const big = me.power >= 1 && d < FAR[me.who] && you.y <= 0;
    if (s.n && s.n !== this.last && (s.b || s.flat)) {
      this.last = s.n; const m = this.mem; for (const k in m) m[k] *= .93; m[s.grab ? 'throw' : s.air ? 'jump' : s.low ? 'low' : s.over ? 'over' : 'high'] += 1; this.rep = s.id === this.repId ? this.rep + 1 : 0; const K = this.know, likes = K ? K.likes(s.grab ? 'th' : s.id === 'sp' || s.id === 'dsp' ? s.id : s.air ? 'jump' : s.low ? 'low' : s.b?.w > 2 ? 'hard' : 'high') : 0, wits0 = this.rep >= 2 ? B.spam : B.wits + (s.rank === 5 ? .2 : 0), wits = wits0 + (1 - wits0) * .75 * likes;
      // what he has learned to expect surprises him less
      this.good = rnd() < wits; this.repId = s.id; this.repN = f.t; this.repB = s.b; this.repLow = s.low; this.repAir = s.air;
      this.idea = this.pick({ block: 1.4, hit: 1.2, jump: s.low && !s.air ? 1 : 0, none: 2.2 * (1 - wits) });
    }
    const again = this.rep >= 2 && f.t - this.repN < (this.repId === 'th' ? 170 : 75), wits = again ? B.spam : B.wits;       // the same thing over and over
    // chains: go on when the blow has landed
    if (me.st === 'attack' && me.touch && !this.chained) {
      this.chained = true; if (rnd() < B.combo) {
        const c = me.mv.rank, hit = you.st === 'hit' || you.st === 'fly', end = me.who === 'rukko' ? 'dsp' : 'sp', id = c === 1 ? this.pick({ lp: me.chain < 1 ? .8 : 0, mp: 1, mk: 1, cmk: 1, hp: hit ? .5 : 0 }) : c === 2 ? (hit || rnd() < .25 ? this.pick({ hp: 1, hk: this.duck ? 0 : 1, chk: 1, chp: d < 1.4 ? .8 : 0, [end]: B.special }) : null) : c === 3 && hit && you.st !== 'fly' && rnd() < B.special ? end : null;
        if (big && hit && you.st !== 'fly' && c > 1 && c < 5 && rnd() < B.super) return this.press(me, 'su', out);
        if (id && (id === end || d < reach(me.M[id].seq[0], you) + me.M[id].seq[0].go + .1)) { this.press(me, id, out); return out; }
      }
    }
    if (me.st !== 'attack' || !me.touch) this.chained = false;
    if (['hit', 'fly', 'lie', 'thrown', 'ko', 'throw', 'attack', 'airhit'].includes(me.st)) { this.plan = null; this.wait = 0; this.freed = me.st === 'hit' || me.st === 'thrown' || me.st === 'lie'; return out; }
    // something is coming: block, jump over it, duck under it or hit it out of the air
    const done = b && !b.none && you.t > b.s + b.a + 1, danger = !done && (s.b || s.flat) && (you.mv || you.st === 'airhit') && !['hit', 'fly', 'ko'].includes(you.st) && d < (s.flat ? 2.6 : reach(s.b, me) + (s.b.go || 0) + .35 + (s.air ? .6 : 0)), left = b && !b.none ? b.s - you.t : 9;
    if (me.st === 'blocked' || (danger && this.good && (me.st === 'free' || me.st === 'land'))) {
      if (s.grab && danger) { out.press.push(rnd() < .5 ? 'th' : 'lp'); return out; }
      if (s.flat && me.st === 'free') { if (d < reach(me.M.cmk.seq[0], me) - .1 && rnd() < .4) return this.press(me, this.pick({ clk: 1, cmk: 1.4, chk: .4 }), out); out.y = d < 1.7 ? 1 : 0; if (out.y) { this.airhit = 1; return out; } out.x = -fwd; return out; }
      if (s.id === 'su' && you.who === 'glubbok' && me.st === 'free' && left < 9 && left > -4 && rnd() < .12) { out.y = 1; out.x = d > 1.6 ? fwd : 0; this.airhit = 1; return out; }
      if (s.id === 'sp' && me.st === 'free' && left > 4 && d > 1.5) { if (you.who !== 'quibbo') { if (you.who === 'rukko' && d > 2.2 && left > 6) return out; if (rnd() < (me.who === 'rukko' ? .1 : .5)) { out.y = 1; out.x = fwd; this.airhit = 1; return out; } } else if (me.d.crouch < s.b.y[0]) { out.y = -1; return out; } }
      const up = me.st === 'free' && this.above(me, you, out); if (up) return up;
      out.x = -Math.sign(you.x - me.x) || -fwd; out.y = s.over || s.air ? 0 : s.low ? -1 : s.b && s.b.y[0] > me.d.crouch ? -1 : 0; return out;
    }
    if (me.st !== 'free') return out;
    const up = this.above(me, you, out); if (up) return up;
    if (this.freed) { this.freed = false; if (again && d < 1.7 && rnd() < wits) { this.wait = 0; const id = this.fits(me, you, d, 9, 'hard'); if (id) return this.press(me, id, out); } }
    // they do the same thing over and over: block it, jump over it, or hit first
    if (again && d < 2.6 && !['hit', 'fly', 'lie', 'rise'].includes(you.st) && this.idea !== 'none') {
      if (this.repId === 'dsp' && you.st === 'free' && d < 1.9) { out.x = -fwd; return out; }
      const r = this.repB, high = r && !this.repAir && r.y[0] > me.d.crouch;
      if (this.idea === 'hit' && ((you.st === 'attack' && b && you.t > b.s + b.a) || rnd() < .10)) { const id = this.fits(me, you, d, 26, 'hard'); if (id) return this.press(me, id, out); }
      if (this.idea === 'jump' && you.st === 'free' && d > 1.2) { out.y = 1; out.x = fwd; this.airhit = 1; this.idea = 'hit'; return out; }
      if (high) { out.y = -1; if (rnd() < .2 * wits) return this.press(me, this.pick({ cmk: 1, chp: d < 1.4 ? 1 : 0, chk: .7 }), out); return out; }
      if (this.repAir && you.st === 'air' && rnd() < .08 * wits) return this.press(me, me.who === 'quibbo' && rnd() < .6 ? 'dsp' : 'chp', out);
      if (this.idea === 'block' && d < 2.0 && rnd() < .92) { out.x = -fwd; out.y = this.repLow ? -1 : 0; return out; }
    }
    // throws all the time, and he is too slow to see them coming: keep them away with long arms
    if (again && this.repId === 'th' && me.who === 'rukko' && d < 2.2 && you.st !== 'lie' && you.st !== 'rise' && (me.st === 'free') && rnd() < wits) { const id = this.pick({ lp: 1, clp: 1, mp: d > 1.5 ? 2 : 0, cmk: 1 }); if (d < reach(me.M[id].seq[0], you) + .1) return this.press(me, id, out); }
    // they missed or their attack was blocked: hit back
    if (you.st === 'attack' && b && !b.none && you.t > b.s + b.a && you.seg === you.mv.seq.length - 1 && this.punished !== you.mv + f.t - you.t) { const free = b.s + b.a + b.r - you.t; if (you.y > .15) { if (d < 2 && this.good) out.x = d > 1.35 ? fwd : 0; return out; } if (big && free > 20 && rnd() < wits * B.super * .3) return this.press(me, 'su', out); if (free > 8 && rnd() < wits * (this.know ? .42 : .30)) { const id = this.fits(me, you, d, free, 'hard'); if (id) { this.plan = null; return this.press(me, id, out); } } }
    if (you.st === 'lie' || you.st === 'rise') { if (d < 1.3) out.x = -fwd; else if (d > 2) out.x = fwd; return out; }
    if (this.wait > 0) { this.wait--; if (this.plan === 'grab') { if (d < reach(me.M.th.seq[0], you) + .05) { this.plan = null; this.wait = 0; out.press.push('th'); } else out.x = fwd; return out; } if (this.plan) this.move(out, fwd, d); return out; }
    if (big && !['lie', 'rise', 'fly'].includes(you.st) && rnd() < B.super * .10) return this.press(me, 'su', out);
    this.wait = Math.round(B.rest * L.quick * (.4 + rnd() * 1.2)); const mine = NEAR[me.who], m = this.mem, sum = m.low + m.over + m.high + m.throw + m.jump;
    if (d > mine + .75) this.plan = this.pick({ go: 2.2 * L.near, dash: (L.dash ?? 1) * L.near * (.3 + .7 * B.wits), stay: .45 * L.wait, jump: .3 * L.jump, special: d < reach(me.M.sp.seq[0], you) ? B.special * .6 * L.sp : 0, slide: me.who !== 'quibbo' && d < 3.2 ? .22 * B.special : 0 });
    else if (d > mine) this.plan = this.pick({ go: 1.3 * L.near, stay: .5 * L.wait, back: .35 * L.wait, hit: 1.5, jump: .4 * L.jump, special: .45 * B.special * L.sp, dash: .4 * (L.dash ?? 1) * L.near, slide: me.who !== 'quibbo' ? .25 * B.special : 0 });
    else this.plan = this.pick({ hit: 2.7, low: .9 + (s.block && !s.sq ? 1.3 * B.wits : 0), over: s.sq ? 1.5 * B.wits : .25, throw: L.th * (s.block ? 1.7 * B.wits + .4 : .4) * (d < 1.4 ? 1.3 : .2), back: .5 * L.wait, guard: .6 * (m.high + m.low) / sum + .15, stay: .4 * L.wait });
    if (this.know) this.adapt(f, me, you, d, m);
    if (this.plan === 'hit') { const id = this.fits(me, you, d, 99); if (id) return this.press(me, id, out); this.plan = 'go'; }
    if (this.plan === 'low') { this.plan = null; const id = this.pick({ clk: 1, cmk: 1.2, chk: .7 }), q = me.M[id].seq[0]; if (d < reach(q, you) + .05) return this.press(me, id, out); this.plan = 'go'; }
    if (this.plan === 'over') { this.plan = null; if (rnd() < .5 && d < reach(me.M.hp.seq[0], you) + .2) return this.press(me, 'hp', out); out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    if (this.plan === 'throw') { this.plan = null; if (d < reach(me.M.th.seq[0], you) + .08) { out.press.push('th'); return out; } this.plan = 'go'; }
    if (this.plan === 'special') { this.plan = null; return this.press(me, 'sp', out); } if (this.plan === 'slide') { this.plan = null; return this.press(me, 'dsp', out); }
    if (this.plan === 'jump') { this.plan = null; out.y = 1; out.x = fwd; this.airhit = 1; return out; }
    this.move(out, fwd, d); return out;
  }
  // the adaptive enemy changes its plan because of what it has learned: what will they do from here, and what beats that?
  adapt(f, me, you, d, mem) {
    const K = this.know, rnd = this.rnd, [k, sure] = K.guess(), use = sure * (.35 + .5 * this.b.wits), far = d > NEAR[me.who] + .3;
    // they block nearly everything: throw them, hit them low, come from above. They hardly block: more and harder blows
    const bl = K.blocks(); if (!far && bl > .6 && rnd() < (bl - .45) * (.5 + this.b.wits)) { this.plan = this.pick({ grab: 2 * K.worth('th'), low: 1, over: you.low ? 1.4 : .5 }); if (this.plan === 'grab') this.wait = 40; return; }
    if (rnd() > use) return;
    if (k === 'jump') { this.plan = far ? 'stay' : 'back'; this.wait = Math.min(this.wait, 10); }                 // let them come, and hit them out of the air
    else if (k === 'low' || k === 'hard') { if (!far) { this.plan = 'guard'; mem.low = k === 'low' ? mem.high + 2 : 0; this.wait = 14; } }
    else if (k === 'th') { if (d < 1.7) this.plan = rnd() < .5 ? 'back' : 'hit'; }
    else if (k === 'sp' && far) this.plan = this.pick({ dash: this.b.wits, jump: you.who === 'quibbo' ? .2 : 1, go: .6 });
    else if (k === 'dsp') this.plan = you.who === 'quibbo' ? 'guard' : this.pick({ low: d < 2 ? 1 : 0, jump: .6, guard: .8 });
  }
  // somebody comes flying: where will they be when my blow is there?
  above(me, you, out) {
    if (!(you.st === 'air' || you.st === 'airhit') || you.y < .3 || this.rnd() > .30 * this.b.wits * (1 + 1.6 * (this.know?.likes('jump') || 0))) return null; const w = {};
    for (const id of ['chp', 'hk', ...(me.who === 'quibbo' ? ['dsp'] : [])]) { const b = me.M[id].seq[0], n = b.s + 2, y = you.y + you.vy * n - RULE.gravity * n * n / 2, d = Math.abs(you.x + you.vx * n - me.x); if (y > .12 && d < reach(b, you) + (b.go || 0) * .5 && b.y[1] > y + .25 && b.y[0] < y + you.d.tall) w[id] = id === 'dsp' ? 1.5 : 1; }
    return Object.keys(w).length ? this.press(me, this.pick(w), out) : null;
  }
  move(out, fwd, d) { const p = this.plan; if (p === 'go') out.x = d > 1.25 ? fwd : 0; else if (p === 'back' || p === 'guard') { out.x = -fwd; if (p === 'guard' && this.mem.low > this.mem.high) out.y = -1; } else if (p === 'dash') { this.tapped = (this.tapped + 1) % 4; out.x = this.tapped % 2 ? fwd : 0; if (d < 1.9) this.plan = null; } }
  // a blow that reaches this far, at the right height, and is quick enough
  fits(me, you, d, time, hard) {
    const w = {}, tall = top({ ...you, low: this.duck }); for (const id of ['lp', 'mp', 'hp', 'lk', 'mk', 'hk', ...(this.duck || this.rnd() < .3 ? ['clp', 'cmp', 'clk', 'cmk', 'chk'] : []), ...(hard ? ['sp'] : [])]) { const b = me.M[id].seq[0]; if (id === 'sp' && (this.rnd() > this.b.special * .6 || (me.who === 'quibbo' && d < 1.5) || me.who === 'rukko')) continue; if (b.y[0] > tall - .04 || b.s > time - 1 || d > reach(b, you) + b.go * .8 + .02) continue; w[id] = hard ? b.dmg : { lp: 1.3, lk: 1.2, mp: 1.3, mk: 1.3, hp: .8, hk: .9, clp: .5, cmp: .7, clk: .6, cmk: .9, chk: .5 }[id]; }
    if (this.know) for (const id in w) w[id] *= this.know.worth(id); return Object.keys(w).length ? this.pick(w) : null;
  }
  press(me, id, out) { out.x = 0; if (id[0] === 'c') { out.y = -1; out.press.push(id.slice(1)); } else if (id === 'dsp') { out.y = -1; out.press.push('sp'); } else { out.y = 0; out.press.push(id); } return out; }
  act(f) {
    this.know?.see(f); const me = f.p[this.i], you = f.p[1 - this.i]; if (f.phase !== 'fight' || f.stop > 0) return { ...NONE, press: [] }; if (f.dark > 0) { this.look(f); return { ...NONE, press: [] }; }
    if (me.st === 'air' && this.airhit) { const d = Math.abs(me.x - you.x); if (me.vy < .03 && d < 2.3) { this.airhit = 0; const id = this.pick({ mp: 1, hp: 1, mk: 1.2, hk: 1.4, lk: .4 }); return { x: 0, y: 0, press: [id] }; } return { ...NONE, press: [] }; }
    return this.think(f);
  }
}
// stands still and only blocks if asked to, for practice
export class Dummy { constructor(i, how = 'stand') { this.i = i; this.how = how; } act(f) { const me = f.p[this.i]; return { x: this.how === 'block' || this.how === 'low' ? -me.face * (Math.abs(me.x) < 4.5 || Math.sign(me.x) === me.face ? 1 : 1) : 0, y: this.how === 'crouch' || this.how === 'low' ? -1 : this.how === 'jump' && f.t % 50 === 0 ? 1 : 0, press: [] }; } }
