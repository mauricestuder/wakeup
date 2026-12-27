// Puts a skeleton into a pose. Hands and feet are given as places, arms and legs follow (two bones each).
// A body is { height, bones: { name: [parent, x, y, z] }, line: { L: [x, y, z], R } }: joints at rest, x side (left +), y up, z forward.
// After apply(): p[name] is the place of a joint, w[name] how it is turned, s[name] its size.
import * as THREE from 'three';
import { AT } from './pose.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), R = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const a = V(), b = V(), c = V(), d = V(), q = Q(), q2 = Q(), m = new THREE.Matrix4(), eu = new THREE.Euler(), side = V(), h = V(), h2 = V(), one = V();
const turn = (o, y, p, r) => o.setFromEuler(eu.set(p * R, y * R, r * R, 'YXZ'));
// a frame from a bone's direction and its hinge
function frame(M, dir, hinge) { h.copy(hinge).addScaledVector(dir, -hinge.dot(dir)).normalize(); side.crossVectors(h, dir); return M.makeBasis(h, side, dir); }
// the turn that brings a bone from its rest (r0) to a new direction and hinge
const aim = (out, r0, dir, hinge) => out.setFromRotationMatrix(frame(m, dir, hinge).multiply(r0));
const SIDES = [['L', 1, 'lh', 'lf'], ['R', -1, 'rh', 'rf']];
const SPLAY = { a: -1, b: 0, c: 1 };

export class Rig {
  // big: how much bigger hands, feet and head are than built.  stretch: arms and legs may get as long as they like (slime). more: how much longer arms and legs may get in a blow (1: not at all)
  // fat: how thick everything is, so that no hand goes through it
  constructor(body, stretch = false, more = [1, 1], big = [1, 1, 1], fat = null) {
    this.fat = fat || (stretch ? { r: .085, fore: .05, head: .16, body: .15, leg: .10, hand: .12 } : { r: .05, fore: .034, head: .10, body: .09, leg: .088, hand: .10 }); this.body = body; this.stretch = stretch; this.more = stretch ? [9, 9] : more; this.st = {}; this.big = big; this.height = body.height; this.k = body.height / 1.8;
    this.names = Object.keys(body.bones); this.at = {}; this.off = {}; this.w = {}; this.p = {}; this.s = {}; this.par = {};
    for (const n of this.names) {
      const [par, x, y, z] = body.bones[n];
      this.at[n] = new THREE.Vector3(x, y, z); this.par[n] = par; this.off[n] = this.at[n].clone(); if (par) this.off[n].sub(this.at[par]);
      this.w[n] = Q(); this.p[n] = this.at[n].clone(); this.s[n] = 1;
    }
    this.dir = {}; for (const S of 'LR') for (const [n, m2] of [['arm', 'fore'], ['fore', 'hand'], ['leg', 'shin'], ['shin', 'foot']]) this.dir[n + S] = this.at[m2 + S].clone().sub(this.at[n + S]).normalize();
    this.t = { L: V(), R: V() }; this.fingers = this.names.some((n) => n === 'a1L'); this.all = Q();
    this.L = {}; const at = this.at, dir = (x, y) => at[y].clone().sub(at[x]).normalize(), rest = (x, y, hinge) => frame(new THREE.Matrix4(), dir(x, y), hinge).clone().transpose();
    for (const [S, s1] of SIDES) {
      const hinge = V().crossVectors(dir('arm' + S, 'fore' + S), dir('fore' + S, 'hand' + S)).normalize(), s = V().set(1, 0, 0);     // elbows and knees bend around these
      const L = this.L[S] = {
        ua: at['arm' + S].distanceTo(at['fore' + S]), fa: at['fore' + S].distanceTo(at['hand' + S]), ul: at['leg' + S].distanceTo(at['shin' + S]), sl: at['shin' + S].distanceTo(at['foot' + S]),
        arm: rest('arm' + S, 'fore' + S, hinge), fore: rest('fore' + S, 'hand' + S, hinge), leg: rest('leg' + S, 'shin' + S, s), shin: rest('shin' + S, 'foot' + S, s),
        clav: dir('clav' + S, 'arm' + S), ball: at['toe' + S].clone().sub(at['foot' + S]).multiplyScalar(big[1]), ankle: at['foot' + S].y * big[1],
      };
      const hd = L.hd = dir('fore' + S, 'hand' + S), line = new THREE.Vector3(...body.line[S]).normalize();
      L.palm = V().crossVectors(hd, line).multiplyScalar(-s1).normalize(); L.across = V().crossVectors(hd, L.palm).normalize(); L.hand = frame(new THREE.Matrix4(), hd, L.palm).clone().transpose();
    }
  }
  // the place of a joint, when its parent is done
  joint(n) { const u = this.par[n]; this.s[n] = this.s[u]; return this.p[n].copy(this.off[n]).multiplyScalar(this.s[u]).applyQuaternion(this.w[u]).add(this.p[u]); }
  follow(n) { this.w[n].copy(this.w[this.par[n]]); return this.joint(n); }

  apply(P) {
    const k = this.k, { w, p, s: sc, at } = this, g = (n, i) => P[AT[n] + i];
    turn(this.all, g('all', 1), g('all', 0), g('all', 2));
    const world = (out, n, base = 0) => out.set(g(n, 2) * k, g(n, 1) * k + base, g(n, 0) * k);
    const hipsAt = this.ha ||= V(); hipsAt.set(at.hips.x + g('hip', 2) * k, at.hips.y + g('hip', 1) * k, at.hips.z + g('hip', 0) * k);
    // feet first: hips come down if a standing foot is out of reach
    const feet = this.ft ||= { L: V(), R: V() }, fq = this.fq ||= { L: Q(), R: Q() };
    turn(w.hips, g('hr', 0), g('hr', 1), g('hr', 2));
    for (const [S, , , F] of SIDES) {
      const L = this.L[S], up = g(F, 3), t = feet[S]; turn(fq[S], g(F, 4), up, 0); world(t, F, L.ankle);
      if (up > 0 && g(F, 1) < .2) { a.copy(L.ball).applyAxisAngle(Y, g(F, 4) * R); b.copy(L.ball).applyQuaternion(fq[S]); t.add(a).sub(b); }      // heel up: the ball of the foot stays where it is
      if (this.stretch) continue;
      const hj = a.copy(this.off['leg' + S]).applyQuaternion(w.hips).add(hipsAt), reach = (L.ul + L.sl) * .995;
      if (g(F, 1) < .05) { const dx = t.x - hj.x, dz = t.z - hj.z, v = Math.sqrt(Math.max(.01, reach * reach - dx * dx - dz * dz)), over = hj.y - t.y - v; if (over > 0) hipsAt.y -= Math.min(over, .35 * k); }
    }
    p.hips.copy(hipsAt); turn(w.chest, g('ch', 0), g('ch', 1), g('ch', 2)); w.spine.copy(w.hips).slerp(w.chest, .55); turn(w.head, g('hd', 0), g('hd', 1), g('hd', 2)); w.neck.copy(w.chest).slerp(w.head, .5);
    for (const n of ['spine', 'chest', 'neck', 'head']) this.joint(n);
    sc.head = this.big[2];
    if (p.jaw) { w.jaw.copy(w.head).multiply(q.setFromAxisAngle(X, g('face', 2) * 24 * R)); this.joint('jaw'); }
    const arm = ([S, s, H], i) => {
      const L = this.L[S], C = 'clav' + S, A = 'arm' + S, E = 'fore' + S, N = 'hand' + S, t = this.t[S];
      // shoulder: goes a little towards the hand
      this.joint(C); w[C].copy(w.chest); this.joint(A);
      a.copy(t).sub(p[A]); const far = a.length() / (L.ua + L.fa); a.normalize(); b.copy(L.clav).applyQuaternion(w.chest); c.copy(b).addScaledVector(a, .34 * Math.min(1, Math.max(0, far - .45) * 1.6)); c.y += Math.max(0, a.y) * .25; c.normalize(); q.setFromUnitVectors(b, c); w[C].premultiply(q); this.joint(A);
      // arm
      a.copy(t).sub(p[A]); let D = a.length(); a.normalize();
      const mx = (L.ua + L.fa) * .992, long = Math.min(this.more[0], Math.max(1, D / mx)), ua = L.ua * long, fa = L.fa * long; this.st[A] = this.st[E] = long; D = Math.min(mx * long, Math.max(D, .12));
      const ca = (ua * ua + D * D - fa * fa) / (2 * ua * D), x = ua * ca, y = Math.sqrt(Math.max(0, ua * ua - x * x));
      b.set(s * .3, -1, -.25).applyAxisAngle(Y, g('ch', 0) * R * .8).applyAxisAngle(a, g(H, 3) * R * s); b.addScaledVector(a, -b.dot(a)).normalize();       // where the elbow points
      p[E].copy(p[A]).addScaledVector(a, x).addScaledVector(b, y); p[N].copy(p[A]).addScaledVector(a, D); sc[E] = 1;
      const hinge = (this['h' + S] ||= V()).crossVectors(a, b).normalize().negate();
      a.copy(p[E]).sub(p[A]).normalize(); aim(w[A], L.arm, a, hinge); a.copy(p[N]).sub(p[E]).normalize(); aim(w[E], L.fore, a, hinge);
      // hand: roll 0 is thumb up, 90 is palm down
      c.set(0, 1, -a.y * 1.2); c.addScaledVector(a, -c.dot(a)).normalize().applyAxisAngle(a, g(H, 4) * R * s); b.crossVectors(a, c).multiplyScalar(s);
      { const wb = -g('wrist', i) * R; h2.copy(a).applyAxisAngle(one.crossVectors(a, b).normalize(), wb); b.applyAxisAngle(one, wb); aim(w[N], L.hand, h2, b); } sc[N] = this.big[0] + g('size', i);
      if (p['twist' + S]) { w['twist' + S].copy(w[E]).slerp(w[N], .5); this.joint('twist' + S); }
      if (this.fingers) {
        const f = g('fist', i), open = 1 - f;
        for (const n of ['a', 'b', 'c']) {
          const x = n + '1' + S, y2 = n + '2' + S, sp = SPLAY[n] * 27 * R * s;
          // closing the hand also brings the fingers together
          w[x].copy(w[N]).multiply(q2.setFromAxisAngle(L.across, (80 * f - 10 * open) * R)).multiply(q.setFromAxisAngle(L.palm, sp * f)); this.joint(x);
          w[y2].copy(w[N]).multiply(q2.setFromAxisAngle(L.across, (182 * f - 2 * open) * R)).multiply(q.setFromAxisAngle(L.palm, sp * f)); this.joint(y2);
        }
        // the thumb lies down across the closed fingers
        w['t1' + S].copy(w[N]).multiply(q.setFromAxisAngle(L.hd, 88 * f * R * s)); this.joint('t1' + S);
        w['t2' + S].copy(w['t1' + S]).multiply(q.setFromAxisAngle(L.hd, 62 * f * R * s)); this.joint('t2' + S);
      }
    };
    SIDES.forEach(([S, s, , F], i) => {
      const L = this.L[S];
      // leg
      const U = 'leg' + S, K = 'shin' + S, O = 'foot' + S; this.joint(U); a.copy(feet[S]).sub(p[U]); let D = a.length(); a.normalize();
      const lx0 = (L.ul + L.sl) * .998, ln = g(F, 1) > .2 || this.stretch ? Math.min(this.more[1], Math.max(1, D / lx0)) : 1, ul = L.ul * ln, sl = L.sl * ln; this.st[U] = this.st[K] = ln; D = Math.min(lx0 * ln, Math.max(D, .16));
      const cl = (ul * ul + D * D - sl * sl) / (2 * ul * D), lx = ul * cl, ly = Math.sqrt(Math.max(0, ul * ul - lx * lx)), ky = (g(F, 4) * .7 + g('hr', 0) * .3 + s * g(F, 5)) * R;
      b.set(Math.sin(ky), .12, Math.cos(ky)); if (Math.abs(b.dot(a)) > .75) b.y += 1.2; b.addScaledVector(a, -b.dot(a)).normalize();       // where the knee points
      p[K].copy(p[U]).addScaledVector(a, lx).addScaledVector(b, ly); const kh = (this['k' + S] ||= V()).crossVectors(b, a).normalize();
      a.copy(p[K]).sub(p[U]).normalize(); aim(w[U], L.leg, a, kh); a.copy(feet[S]).sub(p[K]).normalize(); p[O].copy(p[K]).addScaledVector(a, sl); aim(w[K], L.shin, a, kh); w[O].copy(fq[S]); sc[K] = 1; sc[O] = this.big[1] + g('size', 2 + i);
      const up = g(F, 3), air = Math.min(1, Math.max(0, (g(F, 1) - .14) / .2)), T = 'toe' + S; turn(w[T], g(F, 4), up > 0 && g(F, 1) < .04 ? 0 : up, 0);
      if (air) { q.copy(w[K]).multiply(q2.setFromAxisAngle(X, up * R)); w[O].slerp(q, air); w[T].slerp(q, air); }      // a foot in the air follows its leg
      this.joint(T);
    });
    for (const [S, , H] of SIDES) world(this.t[S], H); SIDES.forEach(arm);
    const free = 1 - Math.min(1, g('goo', 0) + g('goo', 1)); if (free > 0) for (let i = 0; i < 3 && this.apart(free) > .004; i++) SIDES.forEach(arm);
    // the whole body can turn around its middle (falls, spins)
    if (g('all', 0) || g('all', 1) || g('all', 2) || g('all', 3)) {
      const mid = at.hips.y * .98, up = mid + g('all', 3) * k;
      for (const n of this.names) if (!this.loose?.has(n)) { p[n].y -= mid; p[n].applyQuaternion(this.all); p[n].y += up; w[n].premultiply(this.all); }
    }
  }
  // no hand goes through the other hand and arm, the head, the body or a leg: moves the places the hands want to go to. Gives back how deep the worst one was, in metres
  apart(free) {
    const { p, s, w, stretch: goo, fat: T } = this, r = T.r, H = this.hc ||= { L: [V(), V()], R: [V(), V()] }; let worst = 0;
    for (const S of 'LR') { const k = s['hand' + S], n = 'hand' + S; h.copy(this.L[S].hd).applyQuaternion(w[n]); H[S][0].copy(p[n]).addScaledVector(h, .03 * k); H[S][1].copy(p[n]).addScaledVector(h, T.hand * k); }
    const push = (S, x, y, R, part = 1) => { const [e, f] = H[S], l = between(e, f, x, y), over = R - l; worst = Math.max(worst, over); if (over < .004) return; h.y += .02; h.x += (S === 'L' ? 1 : -1) * .035; h.normalize(); const k = Math.min(over, Math.max(.09, r)) * free * part; this.t[S].addScaledVector(h, k); e.addScaledVector(h, k); f.addScaledVector(h, k); if (part < 1) { const O = S === 'L' ? 'R' : 'L'; this.t[O].addScaledVector(h, -k); H[O][0].addScaledVector(h, -k); H[O][1].addScaledVector(h, -k); } };
    push('L', H.R[0], H.R[1], r * (s.handL + s.handR), .5);
    for (const [S, O] of ['LR', 'RL']) {
      const R = r * s['hand' + S]; push(S, p['fore' + O], p['hand' + O], R + T.fore);
      const q = w.head; c.set(0, .06, .02).applyQuaternion(q).add(p.head); d.set(0, .06, goo ? .06 : .16).applyQuaternion(q).add(p.head); push(S, c, d, R + T.head); push(S, p.hips, p.chest, R + T.body);
      for (const l of 'LR') push(S, p['leg' + l], p['shin' + l], R + T.leg);
    }
    return worst;
  }
  // a place given in the rest pose, moved along with a bone
  place(out, bone, rest) { return out.copy(rest).sub(this.at[bone]).multiplyScalar(this.s[bone]).applyQuaternion(this.w[bone]).add(this.p[bone]); }
  // matrices for the skin, one after the other
  matrices(out) {
    let i = 0;
    for (const n of this.names) { const s = this.s[n]; m.compose(this.p[n], this.w[n], one.setScalar(s)); const l = (this.st[n] || 1) - 1; if (l > .001) { const { x, y, z } = this.dir[n]; m.multiply(m3.set(1 + l * x * x, l * x * y, l * x * z, 0, l * x * y, 1 + l * y * y, l * y * z, 0, l * x * z, l * y * z, 1 + l * z * z, 0, 0, 0, 0, 1)); } a.copy(this.at[n]).negate(); out[i] ||= new THREE.Matrix4(); out[i].copy(m).multiply(m2.makeTranslation(a.x, a.y, a.z)); i++; }
    return out;
  }
}
const m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4();
// how far two lines are from each other. h is then the way from the second to the first
const n1 = V(), n2 = V(), n3 = V();
function between(p1, q1, p2, q2) {
  n1.copy(q1).sub(p1); n2.copy(q2).sub(p2); n3.copy(p1).sub(p2); const A = n1.lengthSq() || 1e-9, E = n2.lengthSq() || 1e-9, F = n2.dot(n3), C = n1.dot(n3), B = n1.dot(n2), D = A * E - B * B, cl = (x) => Math.min(1, Math.max(0, x));
  let s = D > 1e-9 ? cl((B * F - C * E) / D) : .5, t = cl((B * s + F) / E); s = cl((B * t - C) / A); h.copy(p1).addScaledVector(n1, s).sub(p2).addScaledVector(n2, -t); return h.length();
}
