// A fighter in the picture: turns the state of the fight (sim.js) into a pose of the figure (figure.js, slime.js).
import * as THREE from 'three';
import { AT, SIZE, mix, pose, sample } from './pose.js';
import { act, state, stance, lowPose, M } from './moves.js';
import { FIGHTERS, RULE as R, MOVES, LIMB } from './data.js';
import { blowOf, THROW } from './sim.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HIP = AT.hip, HR = AT.hr, CH = AT.ch, HD = AT.hd, LH = AT.lh, RH = AT.rh, LF = AT.lf, RF = AT.rf, ALL = AT.all, FACE = AT.face, TO = AT.tongue;
const name0 = (n) => (['puddle', 'geyser', 'roll'].includes(n) ? 'dsp' : n === 'splash' || /^su\d$/.test(n) ? 'su' : n);
// the same angle, but not more than half a turn away from another one: -360 and 0 look the same, so there must be no turning between them
const near = (a, to) => a - Math.round((a - to) / 360) * 360;
const TURN = 72, SIDE = 86;     // degrees: how far the figure is turned from the viewer, standing and while hitting

// the body as others bump into it: from joint to joint, and how thick
const SHAPE = {
  quibbo: [['hips', 'chest', .15], ['chest', 'head', .14], ['head', 'snout', .08], ['legL', 'shinL', .12], ['shinL', 'footL', .09], ['legR', 'shinR', .12], ['shinR', 'footR', .09]],
  glubbok: [['hips', 'chest', .19], ['chest', 'head', .19], ['legL', 'shinL', .15], ['shinL', 'footL', .14], ['legR', 'shinR', .15], ['shinR', 'footR', .14]],
  rukko: [['hips', 'chest', .27], ['chest', 'head', .25], ['legL', 'shinL', .17], ['shinL', 'footL', .16], ['legR', 'shinR', .17], ['shinR', 'footR', .16]],
};
// how big their hands and feet are, and how they walk: how far a foot swings, how far one step is, how high the foot and the heel go
const HANDS = { quibbo: [.19, .20], glubbok: [.19, .20], rukko: [.26, .23] }, WALK = { quibbo: [.14, .66, .08, 14], glubbok: [.11, .56, .035, 0], rukko: [.12, .60, .07, 6] };
const NOSE = new THREE.Vector3(0, .09, .27), va = new THREE.Vector3(), vb = new THREE.Vector3();

export class Fighter {
  constructor(who, fig, parent) {
    this.who = who; this.fig = fig; this.o = new THREE.Group(); this.o.add(fig.o); parent.add(this.o); this.slime = who === 'glubbok'; this.kind = FIGHTERS.indexOf(who);
    for (const k of ['P', 'from', 'out', 'old', 'show']) this[k] = pose({}); this.reset();
  }
  reset() { this.k = 1; this.len = 1; this.key = ''; this.wp = 0; this.t = Math.random() * 9; this.bl = 2; this.face = 1; this.off = [0, 0]; this.x0 = this.x1 = undefined; this.yaw = this.yaw1 = TURN; this.out.set(stance(this.who)); this.old.set(this.out); this.fig.hung = 0; if (this.fig.jolt !== undefined) this.fig.jolt = 0; this.flash = 0; this.near = undefined; }
  // changes to a new motion softly, in n steps
  to(key, n) { if (key === this.key) return; this.key = key; this.from.set(this.out); this.k = 0; this.len = n; }
  // breathing, and the small movements of somebody who waits
  idle(P, tired = 0) {
    const t = this.t, b = Math.sin(t * (2.2 + tired * 2.4)); P.set(stance(this.who));
    if (this.slime) { const k = Math.sin(t * 2.1); P[HIP + 1] += k * .014; P[LH + 1] += Math.sin(t * 2.1 + .6) * .03; P[LH] += Math.sin(t * 1.3) * .02; P[RH + 1] += Math.sin(t * 2.1 + 1.2) * .03; P[RH + 2] += Math.sin(t * 1.1) * .02; P[HD + 2] += Math.sin(t * 1.05) * 3; P[CH + 1] += b * 1.6 + tired * 5; }
    else if (this.kind === 2) { const k = Math.sin(t * 1.5); P[HIP + 1] += k * .010; P[CH + 1] += Math.sin(t * 1.5 + .4) * 1.8 + tired * 6; P[LH + 1] += Math.sin(t * 1.5 + .7) * .022; P[RH + 1] += Math.sin(t * 1.5 + 1) * .022; P[LH] += Math.sin(t * .75) * .015; P[HD] += Math.sin(t * .6) * 4; P[HD + 1] -= k * 1.2; }
    else { const k = Math.sin(t * 3.4); P[HIP + 1] += k * .012 - .004; P[HIP] += Math.sin(t * 1.7) * .012; P[LH + 1] += Math.sin(t * 3.4 + .5) * .014; P[LH] += Math.sin(t * 1.7) * .02; P[RH + 1] += Math.sin(t * 3.4 + .9) * .01; P[CH + 1] += b * 1.4 + tired * 4; P[HD + 1] -= b * .8; P[LF + 3] += Math.max(0, Math.sin(t * 1.7)) ** 5 * 12; }
    P[FACE] = tired > .72 ? .22 : 0;
  }
  // the pose that belongs to the state of the fight
  think(p, f, o) {
    const P = this.P, w = this.who, st = p.st, S = (n, t) => sample(P, state(w, n), clamp(t)); this.off[0] = this.off[1] = 0; this.want = TURN; this.catch = 0; this.hit = ''; this.loose = ['throw', 'thrown', 'lie', 'ko', 'rise'].includes(st);
    if (f.phase === 'ready' && f.round === 1 && !this.noShow) { this.to('intro', 4); S('intro', (f.pt - 6) / 100); if (f.pt > 106) this.idle(P); return; }
    if (f.phase === 'over' && f.pt > 70 && (st === 'free' || st === 'dash' || st === 'land')) { if (f.win === p.i) { this.to('win', 14); S('win', (f.pt - 70) / 74); const b = Math.sin(this.t * 2.2); P[CH + 1] += b * 1.4; P[HIP + 1] += b * .005; } else { this.to('dizzy', 16); S('dizzy', 1); P[CH + 1] += Math.sin(this.t * 3) * 3; P[HD + 2] += Math.sin(this.t * 2.3) * 5; } return; }
    if (st === 'attack' || st === 'airhit') {
      const b = blowOf(p), t = p.t < b.s ? p.t / b.s - 1 : p.t < b.s + b.a ? (p.t - b.s) / b.a : 1 + (p.t - b.s - b.a) / Math.max(1, b.r); this.to(p.mv.id + p.seg + '/' + p.n, Math.min(4, b.s * .5)); sample(P, act(w, b.act), clamp(t, -1, 2)); this.want = t > -.7 && t < 1.5 ? SIDE : TURN; this.hit = LIMB[w][b.act]; this.loose = b.grab;
      if (b.pull) { this.catch = p.caught ? Math.max(.7, Math.abs(o.x - p.x) - .55) : 0; if (p.caught) P[TO] = t < 1.35 ? 1 : P[TO]; } return;
    }
    if (st === 'hit') { const hv = p.heavy > 1 ? 'H' : 'L'; this.to('hit' + p.hitN, 1.5); S(p.low ? 'low' : p.at === 'legs' ? 'legs' : p.at + hv, p.t / p.stun); if (p.low) { const k = 1 - clamp(p.t / p.stun); P[HIP] -= .12 * k; P[FACE] = 1; } return; }
    if (st === 'blocked') { this.to('bl' + p.stats.blocks, 2); if (p.low) { S('blockL', 1); P[HIP] -= .07 * (1 - clamp(p.t / p.stun)); } else S('blockHit', p.t / p.stun); return; }
    if (st === 'fly') { if (this.key !== 'fly' + p.hitN) this.v0 = Math.max(.05, p.vy); this.to('fly' + p.hitN, 2.5); S('fly', p.juggle >= 9 ? .97 : (this.v0 - p.vy) / (2 * this.v0)); return; }
    if (st === 'lie' || st === 'ko') { this.to('lie', 2); S('lie', p.t / 34); if (st === 'ko') P[FACE] = 1; return; }
    if (st === 'rise') { this.to('rise', 3); S('rise', p.t / R.rise); return; }
    if (st === 'throw') { this.to('throw', 3); S('throw', p.t / THROW[w].len); this.want = SIDE; return; }
    if (st === 'thrown') {
      const T = THROW[o.who], u = clamp(o.t / T.at), up = sm(.24, .62, u), down = clamp((u - .72) / .28) ** 1.5; this.to('thrown', 4); S('thrown', 1);
      const lift = o.who === 'rukko' ? 1.9 : 1.62, l = this.slime ? null : state(w, 'lie')[0][1]; this.off[1] = lift * up * (1 - down);
      // all lift them over the head. The slime and the golem slam them down in front, the frog flings them forward
      const out = o.who !== 'quibbo' ? down : clamp((u - .70) / .30) ** .8; this.off[0] = o.face * (-.82 * up * (1 - out) + (T.x - 1) * out);
      if (l) { const k = Math.max(up, down); for (let i = 0; i < ALL; i++) P[i] += (l[i] - P[i]) * k * .75; P[ALL] = -86 * up; P[ALL + 3] = l[ALL + 3] * k; } else { P[AT.goo + 1] = Math.max(P[AT.goo + 1], up); P[AT.goo + 2] *= 1 - up; P[AT.goo + 3] *= 1 - up; }
      return;
    }
    if (st === 'air') { this.to('air', 4); S('jump', Math.max(.02, (p.d.jump - p.vy) / (2 * p.d.jump))); return; }
    if (st === 'land') { this.to('land', 2); S('land', p.t / 6); return; }
    if (st === 'dash') { this.to('dash', 3); S(p.walk > 0 ? 'dashF' : 'dashB', p.t / R.dash); return; }
    if (p.guard) { this.to(p.low ? 'gL' : 'gH', 3); S(p.low ? 'blockL' : 'blockH', 1); return; }
    if (p.low) { this.to('low', 5); P.set(lowPose(w)); P[CH + 1] += Math.sin(this.t * 3) * 1.2; P[HIP + 1] += Math.sin(this.t * 2.4) * .01; return; }
    this.idle(P, 1 - p.hp / p.max);
    if (p.walk && f.phase === 'fight') {
      this.to('walk', 6); const [A, , up, heel] = WALK[w], q2 = (q, F) => { q = ((q % 1) + 1) % 1; if (q < .5) P[F] += A * (1 - 4 * q); else { const e = sm(.5, 1, q), u = Math.sin((q - .5) * 2 * Math.PI); P[F] += -A + 2 * A * e; P[F + 1] += u * up; P[F + 3] += u * heel; } };
      q2(this.wp, LF); q2(this.wp + .5, RF); P[HIP + 1] += Math.cos(this.wp * 4 * Math.PI) * .014; P[HR] += Math.sin(this.wp * 2 * Math.PI) * 5; P[CH + 1] += p.walk > 0 ? 5 : -5; P[LH + 1] += Math.sin(this.wp * 4 * Math.PI) * .015;
    } else this.to('idle', 8);
  }
  // one step of the fight. draw() then shows a picture between two steps, so slow motion stays smooth
  update(p, f, o, dt) {
    const still = f.dark > 0 && f.by !== p.i; this.t += dt; const id = p.mv ? p.mv.id + p.stats.hits + '|' + (p.t <= 1 && p.seg === 0 ? (this.last = f.t) : this.last) : ''; p.n = id; if (p.walk && !still && f.phase === 'fight') this.wp += p.vx * p.face / WALK[this.who][1];
    this.old.set(this.out); this.think(p, f, o); this.from[ALL] = near(this.from[ALL], this.P[ALL]); this.k = Math.min(1, this.k + dt * 60 / this.len); const e = this.k * this.k * (3 - 2 * this.k); if (this.k < 1) mix(this.out, this.from, this.P, e); else this.out.set(this.P);
    this.old[ALL] = near(this.old[ALL], this.out[ALL]);
    const shake = f.stop > 0 && ['hit', 'fly', 'blocked'].includes(p.st) ? Math.sin(f.stop * 2.6) * .022 : 0; this.x0 = this.x1 ?? p.x; this.y0 = this.y1 ?? p.y; this.x1 = clamp(p.x + this.off[0], -R.wall, R.wall) + shake; this.y1 = p.y + this.off[1]; if (Math.abs(this.x1 - this.x0) > .8) { this.x0 = this.x1; }
    if (p.face !== this.face) { this.old.set(this.out); this.fig.hung = 0; } this.face = p.face; this.yaw = this.yaw1; this.yaw1 += (this.want - this.yaw1) * (this.want === SIDE ? .45 : .16); this.flash *= .72; if (this.flash < .02) this.flash = 0;
  }
  // in the menus: stands and breathes. play() shows one blow or motion
  play(name, len = 60) { this.clip = { name, len, t: 0, act: !!M[this.who][name] }; }
  show_(dt) {
    this.t += dt; const c = this.clip, w = this.who; this.want = TURN; if (c) { c.t += dt * 60; if (c.act) { const b = MOVES[w][name0(c.name)].seq.find((q) => q.act === c.name) || MOVES[w][name0(c.name)].seq[0], s = b.s * 1.5, a = b.a * 1.6, r = b.r * 1.4, t = c.t < s ? c.t / s - 1 : c.t < s + a ? (c.t - s) / a : 1 + (c.t - s - a) / r; this.to('c' + c.name + c.t0, 4); sample(this.P, act(w, c.name), clamp(t, -1, 2)); this.want = t > -.7 && t < 1.5 ? SIDE : TURN; if (t >= 2) this.clip = null; } else { this.to('c' + c.name, 8); sample(this.P, state(w, c.name), clamp(c.t / c.len)); if (c.t > c.len * 1.25 && !c.hold) this.clip = null; } } else { this.to('idle', 14); this.idle(this.P); }
    this.from[ALL] = near(this.from[ALL], this.P[ALL]); this.k = Math.min(1, this.k + dt * 60 / this.len); const e = this.k * this.k * (3 - 2 * this.k); if (this.k < 1) mix(this.out, this.from, this.P, e); else this.out.set(this.P); this.old.set(this.out); this.yaw1 += (this.want - this.yaw1) * Math.min(1, dt * 14); this.yaw = this.yaw1; this.draw(1, dt);
  }
  // al: 0 to 1, how far between the last two steps. dt: time since the last picture
  draw(al, dt) {
    const m = this.show, F = this.fig; mix(m, this.old, this.out, al); this.x = this.x0 + (this.x1 - this.x0) * al; this.y = this.y0 + (this.y1 - this.y0) * al;
    this.o.position.x = this.x; this.o.scale.x = this.face; F.o.position.y = this.y; F.o.rotation.y = (this.yaw + (this.yaw1 - this.yaw) * al) * Math.PI / 180; if (F.tongue) F.tongue.to = this.catch; F.m.u.flash.value = this.flash; if (this.foe) this.room(m); F.apply(m, Math.min(.05, dt));
  }
  // the body of the other one is in the way: hands and feet stop at it, and hands that only wait share the space between the two
  room(m) {
    const o = this.foe, F = this.fig, k = F.o.scale.y * F.rig.k, gap = (o.x - this.x) * this.face, w0 = this.loose || o.loose || gap > 2.6 ? 0 : sm(.12, .4, gap) * (1 - Math.min(1, Math.abs(m[ALL]) / 40 + Math.abs(m[ALL + 1]) / 40)); this.near = (this.near ?? w0) + (w0 - (this.near ?? w0)) * .35; if (this.near < .01) return;
    const c = Math.sin(this.yaw * Math.PI / 180), wall = o.front ||= []; wall.length = 0; for (const [a, b, r] of SHAPE[o.who]) { const A = o.at(a, va), B = o.at(b, vb); wall.push([(A.x - this.x) * this.face, A.y, (B.x - this.x) * this.face, B.y, r, b === 'snout']); }
    const soft = (z, lim) => { const s = .07, u = z - (lim - s); return u <= 0 ? z : lim - s + s * (1 - Math.exp(-u / s)); };
    for (const [n, at, r, foot] of [['handL', LH, HANDS[this.who][0]], ['handR', RH, HANDS[this.who][0]], ['footL', LF, HANDS[this.who][1], 1], ['footR', RF, HANDS[this.who][1], 1]]) {
      const x = m[at] * k * c, y = m[at + 1] * k + this.y, own = this.hit === n, big = 1 + (m[AT.size + (foot ? 2 : 0) + (n.endsWith('R') ? 1 : 0)] || 0) * .6; let lim = 9;
      for (const [ax, ay, bx, by, R0, nose] of wall) { if (nose && own) continue; const u = clamp(by === ay ? 0 : (y - ay) / (by - ay)), dy = y - ay - (by - ay) * u, q = R0 + .05; if (Math.abs(dy) < q) lim = Math.min(lim, ax + (bx - ax) * u - Math.sqrt(q * q - dy * dy) + .05 - (own ? r * .72 : r) * big); }
      if (!own && Math.abs(o.y - this.y) < .5) lim = Math.min(lim, gap / 2 - (foot ? .10 : .13));
      const floor = foot ? -.05 : .04, to = soft(x, Math.max(lim, floor)); if (to < x) m[at] += (to - x) / k / c * this.near;
    }
  }
  // where a bone is in the world
  at(n, out = new THREE.Vector3()) { const r = this.fig.rig; return this.fig.o.updateWorldMatrix(true, false), (n === 'snout' ? r.place(out, 'head', out.copy(r.at.head).add(NOSE)) : out.copy(r.p[n])).applyMatrix4(this.fig.o.matrixWorld); }
  dispose() { this.o.removeFromParent(); }
}
