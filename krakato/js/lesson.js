// The tutorial: short lessons, one after the other. A lesson plays the enemy (act), looks at what happens (see) and says what stands on the card.
// Without any graphics, so test/sim.mjs can go through all of it. [U] in a text is a key, [back] and [fwd] are A or D, whichever it is right now.
import { WHO } from './data.js';
import { NONE, blowOf, canAct } from './sim.js';
const PRESS = { mp: ['mp', 0], cmk: ['mk', -1], sp: ['sp', 0], dsp: ['sp', -1], su: ['su', 0] };
// foe: what the enemy does. stand, guard (blocks everything), or an attack: { id, near, far } from this distance
// goal: how often, or a list with a name for each point. see(e, L): something happened. tick(L): every step. L.point() counts, L.oops(text) helps
const hitBy = (e, i) => e.k === 'hit' && e.i === i;
// an attack that must be dodged. way: 'air' or 'low'
const dodge = (id, way, near, far, o) => ({ goal: 2, foe: { id, near, far }, way, ...o });
// an attack during which the enemy can be hit
const punish = (id, near, far, o) => ({ goal: 2, foe: { id, near, far }, whole: 1, see(e, L) { if (hitBy(e, 0) && L.was === id) { if (!o.with || o.with.test(e.act)) L.point(); else L.oops(); } }, ...o });
const FOE = {
  glubbok: [
    dodge('sp', 'air', 2, 2.6, { title: 'Against Long Arm', text: 'The arm flies through half the ring. Jump over it with [W].', fail: 'Jump as soon as the arm swells up.' }),
    punish('dsp', 1.9, 2.4, { with: /^c.k$/, title: 'Against Puddle', text: 'Glubbok melts and slides under your fists. Low kicks still hit: [S] + [J].', fail: 'Kick low while Glubbok is still flat.' }),
    dodge('su', 'air', 2.2, 3.1, { title: 'Against Big Splash', text: 'When the blue bar is full, a wave comes. Jump over it with [W].', fail: 'Wait for the wave, then jump.' }),
  ],
  quibbo: [
    dodge('sp', 'low', 1.7, 2.1, { title: 'Against Tongue Snap', text: 'The tongue flies high and pulls you close. Duck under it with [S].', fail: 'Duck as soon as the mouth opens.' }),
    punish('dsp', 1.0, 1.3, { title: 'Against Moon Hop', text: 'Block the kick with [back]. Hit while the frog is landing.', fail: 'Hold [back] first. Hit after the kick.' }),
    punish('su', 1.2, 1.7, { goal: 1, title: 'Against Frog Frenzy', text: 'When the blue bar is full, six hits come. Hold [back] until the end, then hit.', fail: 'Keep holding [back] until the flying kick is over.' }),
  ],
  rukko: [
    dodge('sp', 'air', 2.3, 3.0, { title: 'Against Rock Throw', text: 'Rukko rips a stone out of the floor and throws it. Jump over it with [W].', fail: 'Wait until the stone flies, then jump.' }),
    dodge('dsp', 'air', 2.0, 2.6, { title: 'Against Boulder Roll', text: 'Rukko curls up and rolls at you. Jump over the ball with [W].', fail: 'Jump when the ball starts to roll.' }),
    punish('su', 1.2, 1.6, { goal: 1, title: 'Against Landslide', text: 'When the blue bar is full, three giant blows come. Hold [back] until the floor breaks, then hit.', fail: 'Keep holding [back] until both fists are in the floor.' }),
  ],
};
export const lessons = (me, you) => { const M = WHO[me], F = FOE[you]; return [
  { title: 'Walk', text: 'Go to the enemy with [fwd] and away again with [back].', goal: ['Close', 'Away'], foe: 'stand', still: 1, tick(L) { if (L.gap < 1.45) L.got(0); if (L.gap > 2.7 && L.have[0]) L.got(1); } },
  { title: 'Jump and duck', text: 'Jump with [W]. Hold [S] to duck.', goal: ['Jump', 'Duck'], foe: 'stand', see(e, L) { if (e.k === 'jump' && e.i === 0) L.got(0); }, tick(L) { L.ducked = L.me.low && L.me.st === 'free' ? (L.ducked || 0) + 1 : 0; if (L.ducked > 12) L.got(1); } },
  { title: 'Dash', text: 'Press [fwd] twice quickly.', goal: 2, foe: 'stand', still: 1, see(e, L) { if (e.k === 'dash' && e.i === 0) L.point(); } },
  { title: 'Punch and kick', text: 'Punch: [U][I][O]. Kick: [J][K][L]. Light is quick, heavy is slow but hurts.', goal: ['Light', 'Medium', 'Heavy'], foe: 'stand', see(e, L) { if (hitBy(e, 0)) L.got(e.w - 1); } },
  { title: 'Combo', text: 'Light, medium, heavy: [U] [I] [O]. Quickly, one after the other.', fail: 'Go close first, then press all three quickly.', goal: 2, foe: 'stand', see(e, L) { if (hitBy(e, 0) && e.combo === 3) L.point(); if (e.k === 'move' && e.i === 0 && e.id === 'hp' && L.f.p[0].combo < 2) L.oops(); } },
  { title: 'Block', text: 'Hold [back], away from the enemy. That blocks.', fail: 'Hold [back] before the fist arrives.', goal: 3, foe: { id: 'mp', near: .9, far: 1.25 }, see(e, L) { if (e.k === 'block' && e.i === 0) L.point(); } },
  { title: 'Block low kicks', text: 'Low kicks go under your guard. Hold [S] and [back] together.', fail: 'Hold both keys, [S] and [back].', goal: 3, foe: { id: 'cmk', near: .9, far: 1.2 }, see(e, L) { if (e.k === 'block' && e.i === 0) L.point(); } },
  { title: 'Throw', text: 'Now the enemy blocks everything. Go close and press [U] and [J] together.', goal: 2, foe: 'guard', see(e, L) { if (e.k === 'grab' && e.i === 0) L.point(); if (e.k === 'block' && e.i === 1) L.oops('Blocked. Only a throw helps: [U] and [J] together.'); } },
  { title: 'Special moves', text: `[Space] is ${M.special[0][0]}. [S] + [Space] is ${M.special[1][0]}.`, goal: [M.special[0][0], M.special[1][0]], foe: 'stand', see(e, L) { if (e.k === 'move' && e.i === 0 && e.rank === 4) L.got(e.id === 'sp' ? 0 : 1); } },
  F[0], F[1], F[2],
  { title: 'Your super move', text: `The bar under your health fills up in a fight, faster when you get hit. Full? Press [E] for ${M.super[0]}!`, fail: 'Missed. Wait until the bar is full again.', goal: 1, foe: 'stand', mine: 1, see(e, L) { if (hitBy(e, 0) && e.sup) L.point(); if (e.k === 'super' && e.i === 0) L.sup = 1; }, tick(L) { if (L.sup && L.me.st === 'free') { L.sup = 0; L.oops(); } } },
]; };

export class Lesson {
  // say(k): 'point', 'done' (this lesson), 'end' (all of them)
  constructor(f, say = () => {}) { this.f = f; this.say = say; this.list = lessons(f.p[0].who, f.p[1].who); this.i = -1; this.next(); }
  next() { this.i++; this.l = this.list[this.i]; this.hint = ''; this.wait = 70; this.good = 0; this.run = null; this.sup = this.ducked = 0; this.end = !this.l; if (this.end) { this.say('end'); return; } this.names = Array.isArray(this.l.goal) ? this.l.goal : null; this.have = Array(this.names?.length || this.l.goal).fill(false); }
  skip() { if (!this.end) this.next(); }
  got(k) { if (this.good || this.have[k] !== false) return; this.have[k] = true; this.hint = ''; if (this.have.every(Boolean)) { this.good = 80; this.say('done'); } else this.say('point'); }
  point() { this.got(this.have.indexOf(false)); }
  oops(t = this.l.fail) { if (!this.good && t) this.hint = t; }
  // slower while the first attack of a lesson is on its way
  get rate() { const r = this.run; return r && !this.good && !this.have[0] && !this.f.dark && (this.l.whole || r.soon) ? .5 : 1; }
  // now is the moment
  get cue() { return !!this.run && !this.good && (!!this.l.whole || this.run.soon); }
  act(f) {
    const me = this.me = f.p[0], foe = f.p[1], l = this.l; if (this.end) return NONE; this.gap = Math.abs(me.x - foe.x); this.was = foe.mv?.id;
    if (!l.mine) { me.power = 0; me.full = false; } if (l.foe.id !== 'su') { foe.power = 0; foe.full = false; }
    const calm = canAct(me) && canAct(foe) && !f.stop && !f.dark; if (this.good) { if (calm || this.good > 30) this.good--; if (!this.good) this.next(); return NONE; }
    l.tick?.(this); if (this.good) return NONE;
    // how did the attack end?
    const b = blowOf(foe); if (l.foe.id && foe.mv?.id === l.foe.id) { const r = this.run ||= {}; r.soon = foe.seg === 0 && foe.t < b.s + b.a; if (b && foe.t >= b.s && foe.t < b.s + b.a && (l.way === 'air' ? me.y > 0 : l.way === 'low' && me.low)) r.ok = 1; }
    else if (this.run) { const r = this.run; this.run = null; this.wait = 45; if (l.way) { if (r.ok && !r.hurt) this.point(); else this.oops(); } if (this.good) return NONE; }
    if (f.stop || f.dark) return NONE; const to = Math.sign(me.x - foe.x) || 1, go = (x) => ({ x, y: 0, press: [] });
    if (l.foe === 'guard' && ['attack', 'airhit'].includes(me.st)) { const m = blowOf(me); return { x: -to, y: m?.low ? -1 : 0, press: [] }; }
    if (!l.foe.id) return !l.still && this.gap > 2.3 || this.walk && this.gap > 1.5 ? (this.walk = 1, go(to)) : (this.walk = 0, NONE);
    if (!canAct(foe)) return NONE; const late = --this.wait < -130;
    // the enemy goes where the attack fits, and waits until you stand
    if (this.gap > l.foe.far) return go(to); if (this.gap < l.foe.near && !late) return go(-to);
    if (this.wait > 0 || !(me.st === 'free') || me.y > 0 || (l.foe.id === 'su' && foe.power < 1)) return NONE; const [k, y] = PRESS[l.foe.id]; this.wait = 45; return { x: 0, y, press: [k] };
  }
  see(e) { if (this.end || this.good) return; if (e.k === 'hit' && e.i === 1) { if (this.run) this.run.hurt = 1; if (this.l.foe.id) this.oops(); } if (e.k === 'block' && e.i === 0 && this.run) this.run.hurt = 1; this.l.see?.(e, this); }
}
