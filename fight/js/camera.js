// The camera from the side: keeps both people in the picture, shakes, and goes close for the big moments.
import * as THREE from 'three'; import { RULE as R } from './data.js';
const V = () => new THREE.Vector3(), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Camera {
  constructor(view) { this.c = view.cam; this.p = V().set(0, 1.4, 7); this.l = V().set(0, 1, 0); this.shake = 0; this.t = 0; this.kick = 0; this.near = 0; this.snap = true; this.fov = 30; this.calm = false; }
  hit(k, dir = 0) { if (this.calm) k *= .3; this.shake = Math.max(this.shake, k); this.kick += dir * k * .09; }
  // f: the fight, A and B: Fighter, dt: seconds
  update(dt, f, A, B) {
    this.t += dt; const c = this.c, pa = f.p[0], pb = f.p[1], gap = Math.abs(A.x - B.x), mid = (A.x + B.x) / 2, asp = c.aspect, th = Math.tan(this.fov / 2 / 57.3), w = Math.max(4.5, gap + 2.7), high = Math.max(pa.y, pb.y), d = Math.max(w / asp, 2.62 + high * .55) / 2 / th, half = d * th * asp;
    const lim = Math.max(0, R.wall + 1.3 - half), x = Math.max(-lim, Math.min(lim, mid)); let P = [x, 1.32 + high * .22, d], L = [x, 1.02 + high * .4, 0], k = 1 - Math.exp(-dt * 7), fov = this.fov;
    const face = (F, side, dist, h, out) => { const z = F.rig.height / 1.8; P = [F.x + side * dist * .55, h * z, dist * .84]; L = [F.x + out, (h - .06) * z, 0]; };
    this.near = 0; let side = 0;
    if (f.phase === 'ready' && f.round === 1 && !this.noShow) { const t = f.pt / 110; if (t < .4) { face(A, A.face, lerp(1.9, 1.7, t / .4), 1.42, .22 * A.face); k = 1; this.near = 1; } else if (t < .8) { face(B, B.face, lerp(1.9, 1.7, (t - .4) / .4), 1.42, .22 * B.face); k = 1; this.near = 2; } else k = this.wasNear ? 1 : k; if (this.near !== this.wasNear) k = 1; this.wasNear = this.near; }
    if (f.flash > 0) { const sup = (p) => (p.mv?.super ? p.t : 999), s = sup(pa) <= sup(pb) ? A : B, u = 1 - f.flash / 46, e = ease(u * 1.4); P = [s.x + s.face * lerp(.9, .3, e), lerp(.7, 1.3, e) * s.rig.k, lerp(2.5, 1.75, e)]; L = [s.x + .1 * s.face, lerp(1.1, 1.5, e) * s.rig.k, 0]; k = f.flash > 44 ? 1 : .35; this.near = 1; this.super = 1; } else if (this.super) { this.super = 0; k = 1; }
    if (f.phase === 'over' && this.end !== false) { if (f.pt < 62) { if (f.ko) { const v = f.win === 0 ? B : A, e = ease(f.pt / 40); P = [lerp(x, v.x, .5 * e), 1.05, lerp(d, d * .72, e)]; L = [lerp(x, v.x, .5 * e), .85, 0]; k = 1 - Math.exp(-dt * 5); } } else if (f.win >= 0 && this.end) { const v = f.win ? B : A, u = ease((f.pt - 62) / 90); face(v, v.face, lerp(3.4, 2.5, u), 1.25, .1 * v.face); k = 1 - Math.exp(-dt * 3.2); this.near = 1; side = .21; } }
    if (this.snap) { k = 1; this.snap = false; } this.p.lerp(a.set(...P), k); this.l.lerp(a.set(...L), k); this.shake *= Math.exp(-dt * 9); this.kick *= Math.exp(-dt * 8); const s = this.shake * .05, t = this.t;
    c.position.set(this.p.x + Math.sin(t * 71) * s + this.kick + Math.sin(t * .5) * .02, this.p.y + Math.sin(t * 83 + 1) * s, this.p.z); c.fov = fov; this.side = (this.side || 0) + (side - (this.side || 0)) * k; if (this.side > .001) c.setViewOffset(100 * asp, 100, -this.side * 100 * asp, 0, 100 * asp, 100); else if (c.view) c.clearViewOffset(); c.updateProjectionMatrix(); c.lookAt(this.l.x + this.kick * .5, this.l.y + Math.sin(t * 77 + 2) * s * .6, this.l.z); c.rotation.z += Math.sin(t * 59) * s * .12; c.updateMatrixWorld();
  }
}
const a = V();
