// Builds the rock around the camera piece by piece, and covers it with plants, corals and stones.
import * as THREE from 'three';
import { W, planAt, densityFrom, density, zoneAt, normal2, ground } from './map.js';
import { rng, noise3, clamp, smooth } from './noise.js';
import { mat } from './water.js';
import { parts } from './assets.js';

const S = 16, NZ = W.z1 - W.z0, G = S + 3, GZ = NZ + 3;
const den = new Float32Array(G * G * GZ), vid = new Int32Array(G * G * GZ);
const c = (h) => new THREE.Color(h);
const PAL = [   // per zone: ground, ground 2, rock, rock 2
  [c('#e8d6a0'), c('#c9b27a'), c('#7f8a78'), c('#a08c6a')], [c('#a9a588'), c('#76806f'), c('#58646a'), c('#6d6658')],
  [c('#8d988c'), c('#66757a'), c('#5f7078'), c('#74695a')], [c('#7d7890'), c('#56566e'), c('#5a586e'), c('#6e5264')],
];
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
// what grows where: [model, weight, min size, max size, needs flat ground]
const GROW = [
  [['kelpA', 3, .8, 1.1], ['kelpC', 3, .8, 1.2], ['grass', 14, .9, 1.7], ['fanRed', 5, 1, 1.8], ['fanPurple', 5, 1, 1.8], ['tuftPink', 5, .9, 1.4], ['tuftGold', 4, .9, 1.4], ['tuftCyan', 2, .8, 1.2], ['brain', 4, .7, 1.6], ['table', 4, .8, 1.6], ['sponge', 4, .7, 1.4], ['anemone', 4, .8, 1.5], ['rock0', 3, .5, 1.6], ['rock2', 3, .4, 1.2]],
  [['kelpA', 4, .9, 1.2], ['kelpB', 5, .8, 1.15], ['kelpC', 3, .9, 1.3], ['grass', 5, .8, 1.3], ['fanPurple', 4, .9, 1.6], ['fanRed', 3, .9, 1.5], ['tuftCyan', 4, .8, 1.3], ['sponge', 3, .7, 1.4], ['anemone', 2, .8, 1.3], ['rock0', 4, .6, 2.2], ['rock1', 4, .6, 2], ['rock3', 3, .4, 1.2]],
  [['whips', 6, .8, 1.5], ['tuftCyan', 6, .8, 1.4], ['tuftPink', 2, .8, 1.2], ['worms', 3, .8, 1.3], ['rock0', 5, .6, 2.4], ['rock1', 5, .6, 2.2], ['rock3', 4, .4, 1.4], ['crystalBlue', 1.3, .5, 1.1], ['spire0', .7, .5, .9]],
  [['whips', 3, .8, 1.5], ['crystalViolet', 1.8, .5, 1.2], ['crystalBlue', .8, .5, 1], ['rock1', 5, .7, 2.5], ['rock2', 5, .7, 2.4], ['spire1', 1.2, .4, .8], ['spire0', 1.2, .4, .8]],
];
const HANG = [null, null, ['crystalBlue', 'rock1'], ['crystalViolet', 'crystalViolet', 'rock2']];   // on walls and ceilings

export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.chunks = new Map(); this.inst = {}; this.dirty = false;
    this.mat = mat('terrain'); this.keep = [];    // [x, y, radius] kept free of plants
    this.ridge(scene);
  }
  // far hills in the blue
  ridge(scene) {
    for (const [z, h, s] of [[-50, 15, 1], [-64, 25, 4]]) {
      const p = [], ix = [], col = [];
      for (let i = 0; i <= 230; i++) {
        const x = -60 + i * 2.1, X = clamp(x, 14, 340);
        let g = 0; for (let k = -4; k <= 4; k++) { const q = clamp(X + k * 6, 14, 338); let e = -110; for (let y = 0; y > -110; y -= 2) if (planAt(q, y)[0] < 0) { e = y; break; } g += e / 9; }
        const t = g + h + noise3(x * .05, s, 0) * 22 + noise3(x * .19, s, 3) * 7;
        p.push(x, t, z, x, t - 24, z + 9, x, t - 110, z + 10); for (let k = 0; k < 3; k++) col.push(.16, .2, .2, 0);
        if (i) for (let k = 0; k < 2; k++) { const a = i * 3 + k; ix.push(a - 3, a - 2, a, a, a - 2, a + 1); }
      }
      const b = new THREE.BufferGeometry(); b.setIndex(ix); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); b.computeVertexNormals();
      const m = new THREE.Mesh(b, this.mat); m.frustumCulled = false; scene.add(m); (this.ridges ||= []).push(m);
    }
  }
  build(cx, cy) {
    const x0 = W.x0 + cx * S, y0 = W.y0 + cy * S, id = (i, j, k) => (k * G + j) * G + i;
    let any = 0;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = x0 + i - 1, y = y0 + j - 1, [o, kk, fl] = planAt(x, y);
      for (let k = 0; k < GZ; k++) {
        let d = densityFrom(o, kk, fl, x, y, W.z0 + k - 1);
        if (k >= GZ - 2) d = 5;                    // the cut in front
        den[id(i, j, k)] = d; any |= d > 0 ? 1 : 2;
      }
    }
    if (any !== 3) return { mesh: null, spots: [] };
    // surface nets: one vertex in every cell that the wall passes through
    const P = [], N = [], C = [], I = [], M = G - 1, rr = rng(cx * 731 + cy * 9176 + 5);
    vid.fill(-1);
    for (let k = 0; k < GZ - 1; k++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const a = id(i, j, k); let s = 0, px = 0, py = 0, pz = 0, n = 0;
      const v = [den[a], den[a + 1], den[a + G], den[a + G + 1], den[a + G * G], den[a + G * G + 1], den[a + G * G + G], den[a + G * G + G + 1]];
      for (let q = 0; q < 8; q++) if (v[q] > 0) s |= 1 << q;
      if (s === 0 || s === 255) continue;
      for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) {
        const e = q | b; if ((v[q] > 0) === (v[e] > 0)) continue;
        const t = v[q] / (v[q] - v[e]); px += (q & 1) + (b === 1 ? t : 0); py += ((q >> 1) & 1) + (b === 2 ? t : 0); pz += (q >> 2) + (b === 4 ? t : 0); n++;
      }
      px /= n; py /= n; pz /= n; vid[a] = P.length / 3;
      const L = (q, u) => q[0] + (q[1] - q[0]) * u;
      const f = (A, B, Cc, D, u, w) => L([L([A, B], u), L([Cc, D], u)], w);
      let nx = f(v[1] - v[0], v[3] - v[2], v[5] - v[4], v[7] - v[6], py, pz), ny = f(v[2] - v[0], v[3] - v[1], v[6] - v[4], v[7] - v[5], px, pz), nz = f(v[4] - v[0], v[5] - v[1], v[6] - v[2], v[7] - v[3], px, py);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const x = x0 + i - 1 + px, y = y0 + j - 1 + py, z = W.z0 + k - 1 + pz;
      P.push(x, y, z); N.push(nx, ny, nz);
      // colour: sand on top, rock on the sides, darker inside the rock and in corners
      const zf = clamp((-y - 34) / 16) + clamp((-y - 104) / 16) + clamp((-y - 192) / 16), za = Math.min(2, zf | 0), zt = zf - za;
      const n1 = noise3(x * .16, y * .16, z * .16), n2 = noise3(x * .5, y * .5, z * .5), top = smooth(.35, .75, ny + n1 * .35);
      for (let q = 0; q < 2; q++) (q ? tmp2 : tmp).copy(PAL[za + q][2]).lerp(PAL[za + q][3], clamp(.5 + n1 * 1.6)).lerp(tmp3.copy(PAL[za + q][0]).lerp(PAL[za + q][1], clamp(.5 + n2)), top);
      tmp.lerp(tmp2, zt);
      const o = planAt(x, y)[0], inside = clamp(-o / 9), front = smooth(0, 4, z);
      const kk = (1 - .93 * smooth(.05, 1, inside) * front) * (1 - .3 * smooth(.2, -.7, ny)) * (.8 + .35 * n2);
      C.push(tmp.r * kk, tmp.g * kk, tmp.b * kk, 0);
    }
    const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; flip ? I.push(a, b, e, a, e, d) : I.push(a, e, b, a, d, e); };
    for (let k = 1; k < GZ - 1; k++) for (let j = 1; j < M; j++) for (let i = 1; i < M; i++) {
      const a = id(i, j, k), s = den[a] > 0;
      if (i <= S && j <= S + 0 && k < GZ - 1) {
        if (i <= S && (den[a + 1] > 0) !== s) quad(vid[a - G - G * G], vid[a - G * G], vid[a - G], vid[a], !s);
        if (j <= S && (den[a + G] > 0) !== s) quad(vid[a - 1 - G * G], vid[a - 1], vid[a - G * G], vid[a], !s);
        if ((den[a + G * G] > 0) !== s) quad(vid[a - 1 - G], vid[a - G], vid[a - 1], vid[a], !s);
      }
    }
    if (!I.length) return { mesh: null, spots: [] };
    const g = new THREE.BufferGeometry();
    g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, this.mat); mesh.receiveShadow = true; mesh.castShadow = this.q > 0; mesh.matrixAutoUpdate = false;
    return { mesh, spots: this.grow(P, N, rr) };
  }
  grow(P, N, r) {
    const spots = [], n = P.length / 3, tries = Math.min(130, n * .075) * [.5, .8, 1][this.q], Y = new THREE.Vector3(0, 1, 0);
    for (let t = 0; t < tries; t++) {
      const i = ((r() * n) | 0) * 3, x = P[i], y = P[i + 1], z = P[i + 2], ny = N[i + 1], rz = r(), rs = r(), rw = r(), ra = r();
      if (y > -4 || z > 3.4 || z < -30 || planAt(x, y)[0] < -3.5) continue;
      if (this.keep.some((k) => Math.hypot(x - k[0], y - k[1]) < k[2] && z > -9)) continue;
      const zn = zoneAt(y + (rz - .5) * 14); let e;
      if (ny > .55) {
        if (noise3(x * .09, y * .09, z * .09 + 4) < -.22) continue;       // bare patches
        const T = GROW[zn]; let w = rw * T.reduce((a, b) => a + b[1], 0); e = T.find((q) => (w -= q[1]) <= 0) || T[0];
        if (z > 1.2 && /spire|crystal|rock[01]/.test(e[0])) continue;
        if (/spire|kelpB/.test(e[0]) && z > -5) continue;
      } else {
        const H = HANG[zn]; if (!H || rw > .12 || z > -1 || z < -15) continue; e = [H[(rs * H.length) | 0], 0, .4, 1.1];
      }
      const s = e[2] + (e[3] - e[2]) * rs, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(N[i], ny, N[i + 2]);
      if (/kelp|spire/.test(e[0])) up.copy(Y); else if (ny > .55) up.lerp(Y, .5).normalize();
      q.setFromUnitVectors(Y, up).multiply(new THREE.Quaternion().setFromAxisAngle(Y, ra * 6.28));
      m.compose(new THREE.Vector3(x, y - .08, z), q, new THREE.Vector3(s, s, s));
      spots.push([e[0], m]);
    }
    return spots;
  }
  // extra: fixed things that are drawn with the same instancing
  fixed(name, x, y, z, s, ry = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
    (this.fix ||= []).push([name, m, x, y]);
  }
  // x, y: camera. Loads at most `budget` new pieces.
  update(x, y, halfW, halfH, budget = 1) {
    const a = Math.floor((x - halfW - W.x0) / S), b = Math.floor((x + halfW - W.x0) / S), d = Math.floor((y - halfH - W.y0) / S), e = Math.floor((y + halfH - W.y0) / S);
    const want = [];
    let missing = 0;
    for (let j = Math.max(0, d); j <= Math.min(e, Math.ceil((W.y1 - W.y0) / S)); j++) for (let i = Math.max(0, a); i <= Math.min(b, Math.ceil((W.x1 - W.x0) / S)); i++) want.push([i, j, Math.hypot((i + .5) * S + W.x0 - x, ((j + .5) * S + W.y0 - y) * 1.4)]);
    want.sort((p, q) => p[2] - q[2]);
    const on = new Set();
    for (const [i, j] of want) {
      const key = i + ',' + j; on.add(key);
      let ch = this.chunks.get(key);
      if (!ch) { if (budget-- <= 0) { missing++; continue; } ch = this.build(i, j); this.chunks.set(key, ch); }
      if (!ch.on) { ch.on = true; if (ch.mesh) { this.scene.add(ch.mesh); ch.mesh.updateMatrixWorld(); } this.dirty = true; }
    }
    for (const [k, ch] of this.chunks) if (ch.on && !on.has(k)) {
      ch.on = false; if (ch.mesh) this.scene.remove(ch.mesh); this.dirty = true;
      if (this.chunks.size > 160) { ch.mesh?.geometry.dispose(); this.chunks.delete(k); }
    }
    for (const r of this.ridges) r.visible = y > -112;
    if (this.dirty) { this.dirty = false; this.fill(x, y, halfW + 14, halfH + 14); }
    return missing;
  }
  fill(x, y, hw, hh) {
    const L = {};
    for (const ch of this.chunks.values()) if (ch.on) for (const [n, m] of ch.spots) (L[n] ||= []).push(m);
    for (const [n, m, fx, fy] of this.fix || []) if (Math.abs(fx - x) < hw && Math.abs(fy - y) < hh + 10) (L[n] ||= []).push(m);
    for (const n in this.inst) if (!L[n]) for (const o of this.inst[n]) o.count = 0, o.visible = false;
    for (const n in L) {
      const list = L[n];
      let I = this.inst[n];
      if (!I || I[0].cap < list.length) {
        I?.forEach((o) => { this.scene.remove(o); o.dispose(); });
        const cap = Math.ceil(list.length * 1.5) + 8;
        I = this.inst[n] = parts(n).map(([g, mt, mn]) => { const o = new THREE.InstancedMesh(g, mt, cap); o.cap = cap; o.frustumCulled = false; o.castShadow = this.q > 0 && mn !== 'glow' && !/grass|tuft|kelp|fan|anemone|worms|whips/.test(n); o.receiveShadow = true; this.scene.add(o); return o; });
      }
      for (const o of I) { o.visible = true; o.count = list.length; list.forEach((m, i) => o.setMatrixAt(i, m)); o.instanceMatrix.needsUpdate = true; }
    }
  }
}
const tmp3 = new THREE.Color();
export { density, normal2, ground };
