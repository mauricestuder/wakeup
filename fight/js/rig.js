// Puts a person into a pose. Hands and feet are given as places, arms and legs follow (two bones each).
import * as THREE from 'three';
import { AT } from './pose.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), R = Math.PI / 180, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const a = V(), b = V(), c = V(), d = V(), e = V(), q = Q(), q2 = Q(), m = new THREE.Matrix4(), eu = new THREE.Euler();
const turn = (o, y, p, r) => o.setFromEuler(eu.set(p * R, y * R, r * R, 'YXZ'));
// turn that brings a bone with direction d0 and hinge h0 to direction d1 and hinge h1
const m0 = new THREE.Matrix4(), side = V(), h = V();
function frame(M, dir, hinge) { h.copy(hinge).addScaledVector(dir, -hinge.dot(dir)).normalize(); side.crossVectors(h, dir); return M.makeBasis(h, side, dir); }
function aim(out, r0, dir, hinge) { frame(m, dir, hinge); return out.setFromRotationMatrix(m.multiply(r0)); }
const SIDES = [['L', 1, 'lh', 'lf'], ['R', -1, 'rh', 'rf']], FING = [76, 98, 58], THUMB = [28, 38, 42];

export class Rig {
  constructor(gltf) {
    this.o = gltf.scene; const ex = gltf.scene.userData; this.b = {}; this.off = {}; this.w = {}; this.p = {}; this.meshes = []; this.o.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.off[o.name] = o.position.clone(); } if (o.isMesh) { o.frustumCulled = false; this.meshes.push(o); } });
    this.k = ex.height / 1.8; this.height = ex.height; const at = {}; this.o.updateMatrixWorld(true); const inv = this.o.matrixWorld.clone().invert(); for (const k in this.b) { at[k] = this.b[k].getWorldPosition(V()).applyMatrix4(inv); this.w[k] = Q(); this.p[k] = at[k].clone(); } this.at = at; this.names = Object.keys(this.b);
    this.L = {}; const dir = (x, y) => at[y].clone().sub(at[x]).normalize(), rest = (x, y, hinge) => frame(new THREE.Matrix4(), dir(x, y), hinge).clone().transpose();
    for (const [S, s1] of SIDES) {
      const u = dir('arm' + S, 'fore' + S), f = dir('fore' + S, 'hand' + S), hinge = V().crossVectors(u, f).normalize(), s = V().set(1, 0, 0);     // elbows and knees bend around these
      this.L[S] = { ua: at['arm' + S].distanceTo(at['fore' + S]), fa: at['fore' + S].distanceTo(at['hand' + S]), ul: at['leg' + S].distanceTo(at['shin' + S]), sl: at['shin' + S].distanceTo(at['foot' + S]), arm: rest('arm' + S, 'fore' + S, hinge), fore: rest('fore' + S, 'hand' + S, hinge), leg: rest('leg' + S, 'shin' + S, s), shin: rest('shin' + S, 'foot' + S, s), foreDir: f, clav: dir('clav' + S, 'arm' + S), ball: at['toe' + S].clone().sub(at['foot' + S]), ankle: at['foot' + S].y, hinge };
      // the fist: fingers bend around the line of the knuckles (index to little finger), towards the palm
      const L = this.L[S], hd = dir('hand' + S, 'fing1' + S), line = new THREE.Vector3(...ex.knuckles[S]).normalize(); L.hd = hd; L.palm = V().crossVectors(hd, line).multiplyScalar(-s1).normalize(); L.across = V().crossVectors(hd, L.palm).normalize();
      const th = dir('thumb2' + S, 'thumb3' + S), over = line.clone().addScaledVector(L.palm, .35).normalize(); L.thumb = V().crossVectors(th, over).normalize(); L.hand = frame(new THREE.Matrix4(), hd, L.palm).clone().transpose();
    }
    this.morph = []; for (const o of this.meshes) if (o.morphTargetDictionary) this.morph.push([o.morphTargetInfluences, o.morphTargetDictionary]);
    this.blink = 0;
  }
  set(name, world) { this.w[name].copy(world); }
  // the place of a joint, when its parent is done
  joint(name, parent) { return this.p[name].copy(this.off[name]).applyQuaternion(this.w[parent]).add(this.p[parent]); }
  apply(P) {
    const k = this.k, w = this.w, p = this.p, g = (n, i) => P[AT[n] + i];
    // the whole body can turn around its middle (falls, spins)
    turn(this.all ||= Q(), g('all', 1), g('all', 0), g('all', 2));
    const world = (out, n, base = 0) => out.set(g(n, 2) * k, g(n, 1) * k + base, g(n, 0) * k);
    const mid = this.at.hips.y * .98, hipsAt = e.set(g('hip', 2) * k, this.at.hips.y + g('hip', 1) * k, this.at.hips.z + g('hip', 0) * k);
    // feet first: hips come down if a standing foot is out of reach
    const feet = {}; turn(w.hips, g('hr', 0), g('hr', 1), g('hr', 2));
    for (const [S, s, , F] of SIDES) {
      const L = this.L[S], up = g(F, 3), t = (this['f' + S] ||= V()), fq = (this['fq' + S] ||= Q()); turn(fq, g(F, 4), up, 0); world(t, F, L.ankle);
      if (up > 0 && g(F, 1) < .2) { a.copy(L.ball).applyAxisAngle(Y, g(F, 4) * R); b.copy(L.ball).applyQuaternion(fq); t.add(a).sub(b); }      // heel up: the ball of the foot stays where it is
      feet[S] = t; const hj = a.copy(this.off['leg' + S]).applyQuaternion(w.hips).add(hipsAt), reach = (L.ul + L.sl) * .995; if (g(F, 1) < .05) { const dx = t.x - hj.x, dz = t.z - hj.z, v = Math.sqrt(Math.max(.01, reach * reach - dx * dx - dz * dz)), over = hj.y - t.y - v; if (over > 0) hipsAt.y -= Math.min(over, .35 * k); }
    }
    p.hips.copy(hipsAt); turn(w.chest, g('ch', 0), g('ch', 1), g('ch', 2)); w.spine.copy(w.hips).slerp(w.chest, .55); turn(w.head, g('hd', 0), g('hd', 1), g('hd', 2)); w.neck.copy(w.chest).slerp(w.head, .5);
    this.joint('spine', 'hips'); this.joint('chest', 'spine'); this.joint('neck', 'chest'); this.joint('head', 'neck'); w.jaw.copy(w.head).multiply(q.setFromAxisAngle(X, g('face', 2) * 16 * R)); this.joint('jaw', 'head');
    SIDES.forEach(([S, s, H, F], i) => {
      const L = this.L[S];
      // shoulder: goes a little towards the hand
      const C = 'clav' + S, A = 'arm' + S, E = 'fore' + S, T = 'twist' + S, N = 'hand' + S; const t = world(d, H); this.joint(C, 'chest'); w[C].copy(w.chest); this.joint(A, C);
      { a.copy(t).sub(p[A]); const far = a.length() / (L.ua + L.fa); a.normalize(); b.copy(L.clav).applyQuaternion(w.chest); c.copy(b).addScaledVector(a, .34 * Math.min(1, Math.max(0, far - .45) * 1.6)); c.y += Math.max(0, a.y) * .25; c.normalize(); q.setFromUnitVectors(b, c); w[C].premultiply(q); this.joint(A, C); }
      // arm
      a.copy(t).sub(p[A]); let D = a.length(); const mx = (L.ua + L.fa) * .992; a.normalize(); D = Math.min(mx, Math.max(D, .12)); const ca = (L.ua * L.ua + D * D - L.fa * L.fa) / (2 * L.ua * D), x = L.ua * ca, y = Math.sqrt(Math.max(0, L.ua * L.ua - x * x));
      b.set(s * .3, -1, -.25).applyAxisAngle(Y, g('ch', 0) * R * .8).applyAxisAngle(a, g(H, 3) * R * s).addScaledVector(a, -b.dot(a)); b.addScaledVector(a, -b.dot(a)).normalize();       // where the elbow points
      p[E].copy(p[A]).addScaledVector(a, x).addScaledVector(b, y); p[N].copy(p[A]).addScaledVector(a, D); c.crossVectors(b, a).negate();      // hinge
      c.crossVectors(a, b).normalize(); const hinge = this['h' + S] = (this['h' + S] || V()).copy(c).negate(); 
      a.copy(p[E]).sub(p[A]).normalize(); aim(w[A], L.arm, a, hinge); a.copy(p[N]).sub(p[E]).normalize(); aim(w[E], L.fore, a, hinge);
      // hand: roll 0 is thumb up, 90 is palm down
      c.set(0, 1, -a.y * 1.2).addScaledVector(a, -c.dot(a)); c.addScaledVector(a, -c.dot(a)).normalize().applyAxisAngle(a, g(H, 4) * R * s); b.crossVectors(a, c).multiplyScalar(s); aim(w[N], L.hand, a, b);
      q.copy(w[E]).invert().premultiply(w[N]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); w[T].identity().slerp(q, .5).multiply(w[E]); this.joint(T, E);
      const f = g('fist', i); for (let j = 0; j < 3; j++) { const x = 'fing' + (j + 1) + S, par = j ? 'fing' + j + S : N; w[x].copy(w[par]).multiply(q.setFromAxisAngle(L.across, FING[j] * f * R)); }
      w['thumb1' + S].copy(w[N]).multiply(q.setFromAxisAngle(L.hd, THUMB[0] * f * R * -s)); for (let j = 1; j < 3; j++) w['thumb' + (j + 1) + S].copy(w['thumb' + j + S]).multiply(q.setFromAxisAngle(L.thumb, THUMB[j] * f * R));
      // leg
      const U = 'leg' + S, K = 'shin' + S, O = 'foot' + S; this.joint(U, 'hips'); const tf = feet[S]; a.copy(tf).sub(p[U]); D = a.length(); a.normalize(); D = Math.min((L.ul + L.sl) * .998, Math.max(D, .2)); const cl = (L.ul * L.ul + D * D - L.sl * L.sl) / (2 * L.ul * D), lx = L.ul * cl, ly = Math.sqrt(Math.max(0, L.ul * L.ul - lx * lx));
      const ky = (g(F, 4) * .7 + g('hr', 0) * .3 + s * g(F, 5)) * R; b.set(Math.sin(ky), .12, Math.cos(ky)); if (Math.abs(b.dot(a)) > .75) b.y += 1.2; b.addScaledVector(a, -b.dot(a)).normalize(); p[K].copy(p[U]).addScaledVector(a, lx).addScaledVector(b, ly); c.crossVectors(b, a).normalize();
      const kh = (this['k' + S] ||= V()).copy(c); a.copy(p[K]).sub(p[U]).normalize(); aim(w[U], L.leg, a, kh); a.copy(tf).sub(p[K]).normalize(); p[O].copy(p[K]).addScaledVector(a, L.sl); aim(w[K], L.shin, a, kh); w[O].copy(this['fq' + S]);
      const up = g(F, 3), air = Math.min(1, Math.max(0, (g(F, 1) - .14) / .2)); turn(w['toe' + S], g(F, 4), up > 0 && g(F, 1) < .04 ? 0 : up, 0);
      if (air) { q.copy(w[K]).multiply(q2.setFromAxisAngle(X, up * R)); w[O].slerp(q, air); w['toe' + S].slerp(q, air); }      // a foot in the air follows its leg
    });
    // write everything into the bones
    const B = this.b; for (const n of this.names) { const o = B[n], par = o.parent?.isBone ? o.parent.name : null; if (par) o.quaternion.copy(w[par]).invert().multiply(w[n]); else { o.quaternion.copy(w[n]).premultiply(this.all); o.position.copy(p[n]); o.position.y -= mid; o.position.applyQuaternion(this.all); o.position.y += mid + g('all', 3) * k; } }
    const hurt = g('face', 0), ang = g('face', 1); for (const [v, D] of this.morph) { v[D.hurt] = hurt; v[D.angry] = ang * (1 - hurt); v[D.blink] = Math.max(0, this.blink - hurt); }
  }
}
