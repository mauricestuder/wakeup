// Reads a figure made by build/pack.py and moves it with a skeleton (rig.js).
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { figureMats, Streaks } from './ink.js';

const KIND = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array };
function half(x) { const e = (x >> 10) & 31, f = x & 1023, s = x & 32768 ? -1 : 1; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : f * 2 ** -24); }

const SIZE = 1.22;      // a little bigger than built, so he can look the slime in the eye

export async function readFigure(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), g = new THREE.BufferGeometry();
  for (const [k, [at, count, size, kind]] of Object.entries(head.data)) {
    let x;
    if (kind === 'f2') x = Float32Array.from(new Uint16Array(b, 4 + n + at, count), half); else x = new KIND[kind](b, 4 + n + at, count);
    if (k === 'index') g.setIndex(new THREE.BufferAttribute(x, 1)); else g.setAttribute(k, new THREE.BufferAttribute(x, size, ['position', 'normal', 'bw'].includes(k)));
  }
  return { head, g };
}

export class Quibbo {
  constructor({ head, g }) {
    this.rig = new Rig(head, false, [1.25, 1.4], [1.24, 1.28, 1.20]); const n = this.rig.names.length; this.B = this.rig.matrices([]); this.o = new THREE.Group();
    const m = this.m = figureMats({ B: { value: this.B }, lo: { value: new THREE.Vector3(...head.lo) }, hi: { value: new THREE.Vector3(...head.hi) }, gape: { value: 0 }, eyes: { value: new THREE.Vector4(0, 0, 0, 0) }, eyeC: { value: new THREE.Vector3(...head.eye.c) }, eyeD: { value: new THREE.Vector3(...head.eye.d) }, eyeR: { value: head.eye.r }, eyeS: { value: new THREE.Vector3(...head.eye.s) } }, n);
    for (const mat of [m.fill, m.hull]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; this.o.add(o); }
    this.sh = new Streaks(this.o, 2);
    this.wind = 1; this.o.scale.setScalar(SIZE);
    this.belt = [['u', 6], ['v', 5]].map(([c, k]) => Array.from({ length: k }, (_, i) => ({ n: c + i, p: new THREE.Vector3(), o: new THREE.Vector3(), l: .075, s: c === 'u' ? 1 : .3 })));
  }
  apply(P, dt = 0) { this.rig.apply(P); this.m.u.gape.value = P[AT.face + 2] > .04 ? 1 : 0; this.tails(dt); this.rig.matrices(this.B); this.sh.set([[this.rig.p.footL, .9], [this.rig.p.footR, .9]], this.o.position.y); }
  // the ends of the belt hang and swing: small weights on a string, in the world, so every movement pulls at them
  tails(dt) {
    const r = this.rig; this.o.updateMatrixWorld(); const M = this.o.matrixWorld, I = inv.copy(M).invert(), first = !this.hung, steps = first ? 90 : Math.min(4, Math.max(1, Math.round(dt * 120))), h = first ? 1 / 60 : dt / steps; this.time = (this.time || 0) + dt; this.hung = true;
    const size = M.getMaxScaleOnAxis(), leg = [r.p.legL, r.p.shinL, r.p.legR, r.p.shinR].map((v) => v.clone().applyMatrix4(M));
    for (const t of this.belt) {
      const top = r.place(v1, 'hips', r.at[t[0].n]).applyMatrix4(M); out.set(0, 0, 1).applyQuaternion(r.w.hips).transformDirection(M);
      if (first) t.forEach((j, i) => { j.p.copy(top); j.p.y -= i * j.l * size; j.p.addScaledVector(out, .02 + i * .02); j.o.copy(j.p); });
      for (let s = 0; s < steps && h > 0; s++) {
        t.forEach((j, i) => { if (!i) { j.p.copy(top); j.o.copy(top); return; } const g = 1 - 2.2 * h; v2.copy(j.p).sub(j.o).multiplyScalar(g); j.o.copy(j.p); j.p.add(v2); const w = this.time * 1.7 + i * .5 + j.s * 2; j.p.y -= 7.5 * h * h; j.p.x += (Math.sin(w) * .5 + j.s * 1.4 * this.wind) * h * h * i * .5; j.p.addScaledVector(out, .9 * h * h); });
        for (let k = 0; k < 4; k++) t.forEach((j, i) => { if (!i) return; const q = t[i - 1]; v2.copy(j.p).sub(q.p); const d = v2.length() || 1e-6, e = (d - j.l * size) / d; if (i === 1) j.p.addScaledVector(v2, -e); else { j.p.addScaledVector(v2, -e * .5); q.p.addScaledVector(v2, e * .5); }
          // not through the legs, not through the floor
          for (let b = 0; b < 4; b += 2) { v3.copy(leg[b + 1]).sub(leg[b]); const u = Math.min(1, Math.max(0, v2.copy(j.p).sub(leg[b]).dot(v3) / v3.lengthSq())); v2.copy(leg[b]).addScaledVector(v3, u).sub(j.p).negate(); const l = v2.length(), R = .150 * size; if (l < R && l > 1e-5) j.p.addScaledVector(v2, (R - l) / l); } if (j.p.y < .045) { j.p.y = .045; j.o.x += (j.p.x - j.o.x) * .5; j.o.z += (j.p.z - j.o.z) * .5; } });
      }
      // from the weights to the bones: down along the string, flat side to the viewer
      t.forEach((j) => { r.p[j.n].copy(j.p).applyMatrix4(I); });
      t.forEach((j, i) => { const a = r.p[j.n], b = t[i + 1] ? r.p[t[i + 1].n] : null; if (b) { dy.copy(a).sub(b).normalize(); dz.set(.75 * -1, 0, .55); dz.addScaledVector(dy, -dz.dot(dy)).normalize(); dx.crossVectors(dy, dz); r.w[j.n].setFromRotationMatrix(bas.makeBasis(dx, dy, dz)); } else r.w[j.n].copy(r.w[t[i - 1].n]); });
    }
  }
}
const inv = new THREE.Matrix4(), bas = new THREE.Matrix4(), V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), out = V(), dx = V(), dy = V(), dz = V();
