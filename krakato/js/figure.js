// Reads a figure made by build/pack.py and moves it with a skeleton (rig.js).
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { figureMats, hex, Streaks } from './ink.js';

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

// his tongue: a soft bar that shoots out of the mouth, thick at the end. to: how far it goes in metres, when it has caught somebody
export const TONGUE = 2.55;
const RED = `void main(){ vec3 n = normalize(vN); float t = dot(n, light) * .5 + .5, k = ns(vR * vec3(9., 4., 9.)); vec3 c = mix(${hex('#7d2f3d')}, ${hex('#c2505a')}, band(t + k * .06, .46)); c = mix(c, ${hex('#e58a80')}, band(t + (k - .5) * .16, .90)); gl_FragColor = vec4(finish(c, t), 1.); }`;
class Tongue {
  constructor(parent, u) {
    const N = this.N = 52, M = this.M = 12, n = (N + 1) * M, g = this.g = new THREE.BufferGeometry(), ix = []; this.pos = new Float32Array(n * 3); const a = new Float32Array(n * 4).fill(1);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * M + j, r = i * M + (j + 1) % M; ix.push(q, r, q + M, r, r + M, q + M); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('rest', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); g.setIndex(ix);
    const m = figureMats({ line: { value: .0125 } }, 0, RED); for (const k of ['paint', 'flash', 'sweep']) m.u[k] = m.fill.uniforms[k] = m.hull.uniforms[k] = u[k];
    this.o = [m.fill, m.hull].map((q) => { const o = new THREE.Mesh(g, q); o.frustumCulled = false; o.visible = false; parent.add(o); return o; }); this.to = 0;
  }
  // it lies on the lower jaw as far as the lip, and only then goes its own way
  set(rig, P, t = 0) {
    const H = this.hold, k = H ? 1 : P[AT.tongue], on = k > .012; this.o.forEach((o) => { o.visible = on; }); if (!on) return; const { N, M, pos } = this, far = k > .3, L = (this.to ? this.to : TONGUE) / SIZE * k + (far ? .143 : .11), jaw = (out, y, z) => rig.place(out, 'jaw', out.copy(rig.at.jaw).add(v3.set(0, y, z)));
    const from = jaw(v1, .074, .05), lip = jaw(v2, .042, .292), l0 = from.distanceTo(lip), slope = sl.copy(lip).sub(from).normalize(), dir = v4.set(0, 0, 1).applyQuaternion(rig.w.head); if (far) dir.lerp(v3.set(0, 0, 1), .8).normalize(); dir.y += P[AT.tongue + 1] + (far ? .024 : 0); dir.normalize();
    const c = this.c ||= Array.from({ length: N + 1 }, V), rest = Math.max(0, L - l0), n0 = rest > 0 ? 6 : N; let last = lip;
    for (let i = 0; i <= N; i++) {
      if (i <= n0) { c[i].copy(from).addScaledVector(slope, Math.min(L, l0) * i / n0); continue; } if (H) break; const u = (i - n0) / (N - n0);
      if (far) { c[i].copy(lip).addScaledVector(dir, rest * u); c[i].y += Math.sin(u * 7 - t * 30) * .028 * Math.sin(u * Math.PI) - Math.sin(u * Math.PI) * .03; } else { v3.copy(slope).lerp(dir, Math.min(1, u * 2.2)).normalize(); c[i].copy(last).addScaledVector(v3, rest / (N - n0)); last = c[i]; }
    }
    if (H) this.wind(c, n0, lip, slope, H);
    this.tip ||= V(); this.tip.copy(c[N]);
    for (let i = 0; i <= N; i++) {
      const u = i / N, r = (far ? .034 : .032) + (H ? .012 * Math.min(1, u * 2) : 0) + (H ? .008 : far ? .052 : .004) * Math.exp(-(((u - .955) / .05) ** 2)), e0 = far ? .97 : .80, end = u > e0 ? Math.sqrt(Math.max(0, 1 - ((u - e0) / (1 - e0)) ** 2)) : 1;
      dz.copy(c[Math.min(N, i + 1)]).sub(c[Math.max(0, i - 1)]).normalize(); if (!i) dx.set(1, 0, 0).applyQuaternion(rig.w.jaw); dx.addScaledVector(dz, -dx.dot(dz)).normalize(); dy.crossVectors(dz, dx);
      for (let j = 0; j < M; j++) { const A = j / M * Math.PI * 2, o = (i * M + j) * 3, x = Math.cos(A) * r * end * 1.15, y = Math.sin(A) * r * end * .8; for (let q = 0; q < 3; q++) pos[o + q] = c[i].getComponent(q) + dx.getComponent(q) * x + dy.getComponent(q) * y; }
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.rest.needsUpdate = true; this.g.computeVertexNormals();
  }
  // it holds somebody (only in the big finish): from the lip to them, and then around them. H: to (the middle), axis (which way their body goes), r (how thick they are), bow (how far the tongue hangs behind), all in the world
  wind(c, n0, lip, slope, H) {
    const { N } = this, W = this.o[0].parent, n1 = n0 + 20; W.updateWorldMatrix(true, false); inv.copy(W.matrixWorld).invert(); const to = this.hTo ||= V(), ax = this.hAx ||= V(), a = this.hA ||= V(), b = this.hB ||= V(), s = this.hS ||= V(); to.copy(H.to).applyMatrix4(inv); ax.copy(H.to).add(H.axis).applyMatrix4(inv).sub(to).normalize();
    a.copy(lip).sub(to); a.addScaledVector(ax, -a.dot(ax)); if (a.lengthSq() < .02) a.set(0, 0, 1).addScaledVector(ax, -ax.z); a.normalize(); b.crossVectors(ax, a); const r = H.r / SIZE, turns = (H.wrap ?? 1) * 1.7;
    s.copy(to).addScaledVector(a, r).addScaledVector(ax, -.13 * (H.wrap ?? 1)); const d = s.distanceTo(lip), p1 = v3.copy(lip).addScaledVector(slope, d * .22), p2 = v4.copy(s).addScaledVector(b, -d * .16); if (H.bow) { out.copy(H.bow).transformDirection(inv).multiplyScalar(H.bow.length() / SIZE); p1.addScaledVector(out, .6); p2.add(out); }
    for (let i = n0 + 1; i <= N; i++) { if (i <= n1) { const u = (i - n0) / (n1 - n0), w = 1 - u; c[i].copy(lip).multiplyScalar(w * w * w).addScaledVector(p1, 3 * w * w * u).addScaledVector(p2, 3 * w * u * u).addScaledVector(s, u * u * u); } else { const u = (i - n1) / (N - n1), q = u * turns * 6.283; c[i].copy(to).addScaledVector(a, Math.cos(q) * r).addScaledVector(b, Math.sin(q) * r).addScaledVector(ax, (-.13 + .26 * u) * (H.wrap ?? 1)); } }
  }
}

export class Quibbo {
  constructor({ head, g }) {
    this.rig = new Rig(head, false, [1.45, 1.6], [1.24, 1.28, 1.20]); const n = this.rig.names.length; this.B = this.rig.matrices([]); this.o = new THREE.Group();
    const m = this.m = figureMats({ B: { value: this.B }, lo: { value: new THREE.Vector3(...head.lo) }, hi: { value: new THREE.Vector3(...head.hi) }, gape: { value: 0 }, eyes: { value: new THREE.Vector4(0, 0, 0, 0) }, eyeC: { value: new THREE.Vector3(...head.eye.c) }, eyeD: { value: new THREE.Vector3(...head.eye.d) }, eyeR: { value: head.eye.r }, eyeS: { value: new THREE.Vector3(...head.eye.s) } }, n);
    for (const mat of [m.fill, m.hull]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; this.o.add(o); }
    this.sh = new Streaks(this.o, 2); this.tongue = new Tongue(this.o, m.u);
    this.wind = 1; this.o.scale.setScalar(SIZE);
    this.belt = [['u', 6], ['v', 5]].map(([c, k]) => Array.from({ length: k }, (_, i) => ({ n: c + i, p: new THREE.Vector3(), o: new THREE.Vector3(), l: .075, s: c === 'u' ? 1 : .3 })));
  }
  apply(P, dt = 0) { this.rig.apply(P); this.m.u.gape.value = P[AT.face + 2] > .04 ? 1 : 0; this.tails(dt); this.tongue.set(this.rig, P, this.time); this.rig.matrices(this.B); this.sh.set([[this.rig.p.footL, .9], [this.rig.p.footR, .9]], this.o.position.y); }
  // the ends of the belt hang and swing: small weights on a string, in the world, so every movement pulls at them
  tails(dt) {
    const r = this.rig; this.o.updateMatrixWorld(); const M = this.o.matrixWorld, I = inv.copy(M).invert(), first = !this.hung, steps = first ? 90 : Math.min(4, Math.max(1, Math.round(dt * 120))), h = first ? 1 / 60 : dt / steps, low = .045 + Math.min(0, this.o.position.y); this.time = (this.time || 0) + dt; this.hung = true;
    const size = M.getMaxScaleOnAxis(), leg = [r.p.legL, r.p.shinL, r.p.legR, r.p.shinR].map((v) => v.clone().applyMatrix4(M));
    for (const t of this.belt) {
      const top = r.place(v1, 'hips', r.at[t[0].n]).applyMatrix4(M); out.set(0, 0, 1).applyQuaternion(r.w.hips).transformDirection(M);
      if (first) t.forEach((j, i) => { j.p.copy(top); j.p.y -= i * j.l * size; j.p.addScaledVector(out, .02 + i * .02); j.o.copy(j.p); });
      for (let s = 0; s < steps && h > 0; s++) {
        t.forEach((j, i) => { if (!i) { j.p.copy(top); j.o.copy(top); return; } const g = 1 - 2.2 * h; v2.copy(j.p).sub(j.o).multiplyScalar(g); j.o.copy(j.p); j.p.add(v2); const w = this.time * 1.7 + i * .5 + j.s * 2; j.p.y -= 7.5 * h * h; j.p.x += (Math.sin(w) * .5 + j.s * 1.4 * this.wind) * h * h * i * .5; j.p.addScaledVector(out, .9 * h * h); });
        for (let k = 0; k < 4; k++) t.forEach((j, i) => { if (!i) return; const q = t[i - 1]; v2.copy(j.p).sub(q.p); const d = v2.length() || 1e-6, e = (d - j.l * size) / d; if (i === 1) j.p.addScaledVector(v2, -e); else { j.p.addScaledVector(v2, -e * .5); q.p.addScaledVector(v2, e * .5); }
          // not through the legs, not through the floor
          for (let b = 0; b < 4; b += 2) { v3.copy(leg[b + 1]).sub(leg[b]); const u = Math.min(1, Math.max(0, v2.copy(j.p).sub(leg[b]).dot(v3) / v3.lengthSq())); v2.copy(leg[b]).addScaledVector(v3, u).sub(j.p).negate(); const l = v2.length(), R = .150 * size; if (l < R && l > 1e-5) j.p.addScaledVector(v2, (R - l) / l); } if (j.p.y < low) { j.p.y = low; j.o.x += (j.p.x - j.o.x) * .5; j.o.z += (j.p.z - j.o.z) * .5; } });
      }
      // from the weights to the bones: down along the string, flat side to the viewer
      t.forEach((j) => { r.p[j.n].copy(j.p).applyMatrix4(I); });
      t.forEach((j, i) => { const a = r.p[j.n], b = t[i + 1] ? r.p[t[i + 1].n] : null; if (b) { dy.copy(a).sub(b).normalize(); dz.set(.75 * -1, 0, .55); dz.addScaledVector(dy, -dz.dot(dy)).normalize(); dx.crossVectors(dy, dz); r.w[j.n].setFromRotationMatrix(bas.makeBasis(dx, dy, dz)); } else r.w[j.n].copy(r.w[t[i - 1].n]); });
    }
  }
}
export const HEIGHT = SIZE;
const inv = new THREE.Matrix4(), bas = new THREE.Matrix4(), V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), sl = V(), out = V(), dx = V(), dy = V(), dz = V();
