// Glubbok. He has no fixed shape: his surface is worked out anew for every picture from soft balls and bars along the skeleton,
// so arms really get longer, drops come off and join again, and he can melt. Three parts (body, two arms), so that a fist in front of the belly stays a fist.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { cutMats, figureMats, hex, Splash, Streaks } from './ink.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ---- skeleton: broad shoulders, long arms ----
export const BODY = (() => {
  const b = { hips: [null, 0, .92, 0], spine: ['hips', 0, 1.10, 0], chest: ['spine', 0, 1.31, 0], neck: ['chest', 0, 1.51, .03], head: ['neck', 0, 1.61, .08] };
  for (const [S, s] of [['L', 1], ['R', -1]]) Object.assign(b, {
    ['clav' + S]: ['chest', s * .08, 1.49, 0], ['arm' + S]: ['clav' + S, s * .34, 1.43, 0], ['fore' + S]: ['arm' + S, s * .56, 1.19, -.01], ['hand' + S]: ['fore' + S, s * .77, .96, .07],
    ['leg' + S]: ['hips', s * .14, .88, 0], ['shin' + S]: ['leg' + S, s * .23, .49, .03], ['foot' + S]: ['shin' + S, s * .27, .10, 0], ['toe' + S]: ['foot' + S, s * .28, .04, .12],
  });
  return { height: 2.05, bones: b, line: { L: [0, 0, -1], R: [0, 0, -1] } };
})();

// ---- the surface ----
const CELL = .037, MAXN = 64 * 64 * 64, F = new Float32Array(MAXN), T = new Float32Array(MAXN), IDX = new Int32Array(MAXN);
// exp(-x), looked up instead of worked out: x from -8 to 3.6, joined softly to 0 at the end
const TAB = 256, EXP = Float32Array.from({ length: Math.ceil(TAB * 11.5) }, (_, i) => Math.max(0, Math.exp(-(i / TAB - 8)) - Math.exp(-3.5)));
const EA = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], EB = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
class Blob {
  constructor(mats, max = 9000) {
    this.max = max; const g = this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.nor = new Float32Array(max * 3); this.a = new Float32Array(max * 4); this.rest = new Float32Array(max * 3); this.idx = new Uint16Array(max * 6);
    for (const [k, x, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['a', this.a, 4], ['rest', this.rest, 3]]) { const at = new THREE.BufferAttribute(x, n); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); }
    const ix = new THREE.BufferAttribute(this.idx, 1); ix.setUsage(THREE.DynamicDrawUsage); g.setIndex(ix);
    this.meshes = mats.map((m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; });
  }
  // balls: [{ a, b, r1, r2, k (how softly it joins), dark, flat: [x, y, z] }]
  build(balls, cell = CELL, floor = 0, KK = .034) {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const K = KK, REACH = KK * 3.5;
    for (const q of balls) { const r = Math.max(q.r1, q.r2) * Math.max(q.fx || 1, q.fy || 1, q.fz || 1) + KK * 2; for (const p of [q.a, q.b]) { x0 = Math.min(x0, p.x - r); y0 = Math.min(y0, p.y - r); z0 = Math.min(z0, p.z - r); x1 = Math.max(x1, p.x + r); y1 = Math.max(y1, p.y + r); z1 = Math.max(z1, p.z + r); } }
    y0 = Math.max(y0, floor - cell * 1.01); let h = cell, nx, ny, nz; for (;;) { nx = Math.ceil((x1 - x0) / h) + 2; ny = Math.ceil((y1 - y0) / h) + 2; nz = Math.ceil((z1 - z0) / h) + 2; if (nx * ny * nz < MAXN) break; h *= 1.1; }
    const n = nx * ny * nz, sy = nx, sz = nx * ny; F.fill(0, 0, n); T.fill(0, 0, n);
    // every ball adds itself where it matters. The sum of exp(-distance / K) joins them softly
    for (const q of balls) {
      const { a, b, r1, r2 } = q, dk = q.dark || 0, sx = 1 / (q.fx || 1), syy = 1 / (q.fy || 1), szz = 1 / (q.fz || 1), flat = !!(q.fx || q.fy || q.fz), ik = TAB * KK / (q.k || KK), far = Math.max(r1, r2) + REACH, far2 = flat ? 1e9 : far * far, tk = 1 / KK;
      const rm = Math.max(r1, r2), Rx = rm * (q.fx || 1) + REACH, Ry = rm * (q.fy || 1) + REACH, Rz = rm * (q.fz || 1) + REACH, i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - Rx - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + Rx - x0) / h)), j0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - Ry - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((Math.max(a.y, b.y) + Ry - y0) / h)), k0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - Rz - z0) / h)), k1 = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z) + Rz - z0) / h));
      const bx = (b.x - a.x) * sx, by = (b.y - a.y) * syy, bz = (b.z - a.z) * szz, bb = bx * bx + by * by + bz * bz || 1e-9, dr = r2 - r1;
      for (let k = k0; k <= k1; k++) { const pz = (z0 + k * h - a.z) * szz; for (let j = j0; j <= j1; j++) { const py = (y0 + j * h - a.y) * syy; let o = k * sz + j * sy + i0; for (let i = i0; i <= i1; i++, o++) {
        const px = (x0 + i * h - a.x) * sx; let t = (px * bx + py * by + pz * bz) / bb; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - bx * t, ey = py - by * t, ez = pz - bz * t, dd = ex * ex + ey * ey + ez * ez; if (dd > far2) continue;
        let l = Math.sqrt(dd), d = l - r1 - dr * t; if (flat) { const u = ex * sx, v = ey * syy, w = ez * szz; d *= l / (Math.sqrt(u * u + v * v + w * w) + 1e-6); }
        if (d < REACH) { let z = (d * tk * ik | 0) + TAB * 8; if (z < 0) z = 0; const e = z < EXP.length ? EXP[z] : 0; F[o] += e; T[o] += e * dk; }
      } } }
    }
    for (let o = 0; o < n; o++) { const f = F[o]; if (f > 1e-4) { T[o] /= f; F[o] = f > 1500 ? -K * 7.3 : -K * Math.log(f); } else F[o] = K * 9.2; }
    // the floor cuts him off flat
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const y = y0 + j * h; if (y > floor + h) break; for (let i = 0, o = k * sz + j * sy; i < nx; i++, o++) F[o] = Math.max(F[o], floor - y); }
    // one point in every cell the surface goes through, then squares between them
    let nv = 0; const bk = .25 / (h * h), s2 = sz * 2, { pos, nor, a, rest, idx, max } = this, c = new Float32Array(8), off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { let o = k * sz + j * sy; for (let i = 0; i < nx - 1; i++, o++) {
      let m = 0; for (let e = 0; e < 8; e++) { c[e] = F[o + off[e]]; if (c[e] < 0) m |= 1 << e; } IDX[o] = -1; if (m === 0 || m === 255 || nv >= max) continue;
      let sx = 0, sy2 = 0, sz2 = 0, cnt = 0; for (let q = 0; q < 12; q++) { const u = EA[q], w = EB[q], fu = c[u], fw = c[w]; if ((fu < 0) === (fw < 0)) continue; const t = fu / (fu - fw); sx += (u & 1) + ((w & 1) - (u & 1)) * t; sy2 += (u >> 1 & 1) + ((w >> 1 & 1) - (u >> 1 & 1)) * t; sz2 += (u >> 2) + ((w >> 2) - (u >> 2)) * t; cnt++; }
      sx /= cnt; sy2 /= cnt; sz2 /= cnt; const v = nv * 3; pos[v] = x0 + (i + sx) * h; pos[v + 1] = y0 + (j + sy2) * h; pos[v + 2] = z0 + (k + sz2) * h;
      let gx = 0, gy = 0, gz = 0, tn = 0, fv = 0, bend = 0; for (let e = 0; e < 8; e++) { const q = o + off[e], w = (e & 1 ? sx : 1 - sx) * (e >> 1 & 1 ? sy2 : 1 - sy2) * (e >> 2 ? sz2 : 1 - sz2); gx += w * (F[q + 1] - F[q - 1]); gy += w * (F[q + sy] - F[q - sy < 0 ? q : q - sy]); gz += w * (F[q + sz] - F[q - sz < 0 ? q : q - sz]); tn += w * T[q]; fv += w * F[q]; if (q >= s2 && q < n - s2) bend += w * (F[q + 2] + F[q - 2] + F[q + sy + sy] + F[q - sy - sy] + F[q + s2] + F[q - s2] - 6 * F[q]); }
      if (pos[v + 1] < floor + .004) gy -= .03; const gl = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-9); nor[v] = gx * gl; nor[v + 1] = gy * gl; nor[v + 2] = gz * gl;
      a[nv * 4] = tn; a[nv * 4 + 1] = bend * bk; { const st = -fv * 2 * h * gl, lim = h * .45, q = st > lim ? lim : st < -lim ? -lim : st; if (pos[v + 1] > floor + h * .6) { pos[v] += nor[v] * q; pos[v + 1] += nor[v + 1] * q; pos[v + 2] += nor[v + 2] * q; } } a[nv * 4 + 2] = pos[v + 1] < .03 ? .8 : 1; IDX[o] = nv++;
    } }
    let q = 0; const lim = idx.length - 6;
    const quad = (p0, p1, p2, p3, fl) => { if (q > lim || (p0 | p1 | p2 | p3) < 0) return; if (fl) { idx[q++] = p0; idx[q++] = p1; idx[q++] = p2; idx[q++] = p2; idx[q++] = p1; idx[q++] = p3; } else { idx[q++] = p0; idx[q++] = p2; idx[q++] = p1; idx[q++] = p1; idx[q++] = p2; idx[q++] = p3; } };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) { let o = k * sz + j * sy + 1; for (let i = 1; i < nx - 1; i++, o++) {
      const f = F[o] < 0; if (f !== F[o + 1] < 0) quad(IDX[o - sy - sz], IDX[o - sz], IDX[o - sy], IDX[o], f); if (f !== F[o + sy] < 0) quad(IDX[o - 1 - sz], IDX[o - 1], IDX[o - sz], IDX[o], f); if (f !== F[o + sz] < 0) quad(IDX[o - 1 - sy], IDX[o - sy], IDX[o - 1], IDX[o], f);
    } }
    for (let i = 0; i < nv * 3; i++) rest[i] = pos[i];
    const g = this.g; g.setDrawRange(0, q); for (const k of ['position', 'normal', 'a', 'rest']) { const at = g.attributes[k]; at.clearUpdateRanges?.(); at.addUpdateRange?.(0, nv * at.itemSize); at.needsUpdate = true; } g.index.clearUpdateRanges?.(); g.index.addUpdateRange?.(0, q); g.index.needsUpdate = true; this.points = nv;
  }
}

// ---- how he is painted: light green on top, dark in the middle, a pale edge where light comes through, white-yellow spots ----
const GOO = `
  uniform mat4 headM; uniform vec4 eyes; uniform float eyeK; uniform vec3 maw;
  #ifdef CUT
  uniform vec4 cut;
  #endif
  float drop(vec2 p, vec2 c, vec2 r, float a){ p -= c; p = vec2(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y) / r; p.y += .35 * p.x * p.x; return length(p); }
  void main(){
    vec3 n = normalize(vN), vd = normalize(cameraPosition - vW); float n1 = ns(vR * vec3(8., 3.4, 8.) + vec3(0., time * .30, 0.)), n2 = ns(vR * vec3(19., 11., 19.) + 3.), px = length(fwidth(vW)) * .7;
    // lay: how deep inside. Light goo runs over a dark core, with a wavy edge
    float l = dot(n, light), up = l * .5 + .5, face = clamp(dot(n, vd), 0., 1.), lay = vA.x - max(l - .18, -.25) * .62 * smoothstep(1.02, .5, vA.x) + (n1 - .5) * .30 + (n2 - .5) * .10, fold = smoothstep(-1., -9., vA.y), isLight = 1. - band(lay, .34);
    float t = up + (n1 - .5) * .22 + (n2 - .5) * .10 - fold * .20 - smoothstep(-.05, .34, lay) * .12;
    vec3 hi = mix(${hex('#4c743f')}, ${hex('#8bb23a')}, band(t, .50)); hi = mix(hi, ${hex('#a6c74f')}, band(t + (n2 - .5) * .25, .90)); hi = mix(${hex('#3d5e45')}, hi, band(t, .24));
    vec3 lo = mix(${hex('#38504f')}, ${hex('#445f4a')}, band(up + (n1 - .5) * .20 + (n2 - .5) * .08, .44)); lo = mix(lo, ${hex('#547842')}, band(up + (n1 - .5) * .24 + (n2 - .5) * .14, .86));
    vec3 c = mix(lo, hi, isLight);
    // light shines through at the lower edges
    float rim = (1. - face) * (.58 + .5 * smoothstep(.2, -.7, n.y)) * smoothstep(.40, .05, n.y) + (n2 - .5) * .22 + (n1 - .5) * .10; c = mix(c, ${hex('#698c63')}, band(rim, .60) * (1. - band(t, .45) * isLight));
    // ink: along the edge of the light goo, and in the folds. The lines swell and fade like drawn ones
    float g = max(length(vec2(dFdx(lay), dFdy(lay))), 1e-5), ed = abs(lay - .34) / g * px, w1 = .0052 * clamp(n2 * 2.6 - .75, 0., 1.), soft = px * .75;
    float gf = max(length(vec2(dFdx(vA.y), dFdy(vA.y))), 1e-5), w2 = clamp((-vA.y - 30. - n1 * 6.) * .0011, 0., .0065), fd = w2;
    c = mix(c, ${hex('#1d2a1c')}, (1. - smoothstep(w1 - soft, w1 + soft, ed)) * step(.0006, w1)); c = mix(c, ${hex('#1d2a1c')}, smoothstep(.0016, .0040, fd));
    c = mix(${hex('#1d2a1c')}, c, smoothstep(.007, .013, vW.y + (n2 - .5) * .006));
    // wet spots
    vec3 h = normalize(light * vec3(.9, 1., 1.5) + vd); float s = pow(max(dot(n, h), 0.), 15.) + (n2 - .5) * .10 + (n1 - .5) * .22; c = mix(c, ${hex('#e4e6ac')}, band(s, .90) * band(t, .5) * isLight);
    // the eyes are two black slits on the head
    vec3 q = (headM * vec4(vW, 1.)).xyz; { float w = 1., on = eyeK * step(.02, q.z) * step(vA.w, .5) * step(length(q), .335); for (int i = 0; i < 2; i++) { float sd = i == 0 ? 1. : -1.; vec2 e = vec2(q.x * sd + eyes.x * sd, q.y - eyes.y); float d = drop(e, vec2(.070, .008), vec2(.030, .076 * mix(1., .12, eyes.z)), -.50), fw = .035; w = min(w, 1. - (1. - smoothstep(1. - fw, 1. + fw, d)) * on); } c = mix(${hex('#14130f')}, c, w); }
    // the mouth, only for the big finish. maw: half the width, half the height, how far below the middle of the head
    if (maw.x > .01 && q.z > .0 && vA.w < .5 && length(q) < .36) { vec2 e = (q.xy + vec2(0., maw.z)) / maw.xy; float d = length(e + .05 * sin(e.yx * 7.)); c = mix(${hex('#14130f')}, c, band(d, 1.)); c = mix(mix(${hex('#26352a')}, ${hex('#547842')}, band(-e.y - e.x * e.x * .5, .38)), c, band(d, .84)); if (d < 1.) t = .1; }
    vec4 col = vec4(finish(c, t), 1.);
    #ifdef CUT
    float dc = dot(vec4(vW, 1.), cut); if (dc < 0.) discard;
    if (!gl_FrontFacing) { float s = ns(vW * vec3(6., 6., 6.)) + .25 * ns(vW * 19.); col = vec4(finish(mix(mix(${hex('#a6c74f')}, ${hex('#d6e58a')}, band(s, .56)), ${hex('#547842')}, band(.30 - s, .0)), .8), 1.); } else if (dc < .016) col = vec4(finish(${hex('#1d2a1c')}, .1), 1.);
    #endif
    gl_FragColor = col;
  }`;

// a drop: long, a little bent, thicker at one end
const BEAN = (() => {
  const g = new THREE.SphereGeometry(1, 18, 14), p = g.attributes.position, n = p.count, rest = new Float32Array(n * 3), a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const y = p.getY(i), w = .034 * (1 + .28 * y); p.setXYZ(i, p.getX(i) * w, y * .062, p.getZ(i) * w + y * y * .016); a[i * 4 + 1] = 0; a[i * 4 + 2] = .80; a[i * 4 + 3] = 1; rest.set([p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3], i * 3); }
  g.computeVertexNormals(); g.setAttribute('rest', new THREE.BufferAttribute(rest, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); return g;
})();
// a little random table that is always the same
const RND = Array.from({ length: 64 }, (_, i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); });
const tmp = V(), tmp2 = V(), back = V(), bq = new THREE.Quaternion(), lerp = (a, b, t) => a + (b - a) * t;

export class Glubbok {
  constructor() {
    this.rig = new Rig(BODY, true); this.o = new THREE.Group(); this.t = 0; this.headM = new THREE.Matrix4();
    // only for the big finish: a belly like a balloon (its size in metres), somebody kicks from inside [side, up, forward, how much], a bigger head
    this.belly = 0; this.poke = []; this.big = this.nod = 0;
    const m = this.m = figureMats({ headM: { value: new THREE.Matrix4() }, eyes: { value: new THREE.Vector4(0, 0, 0, 0) }, eyeK: { value: 1 }, maw: { value: new THREE.Vector3() }, line: { value: .0140 } }, 0, GOO);
    this.parts = [new Blob([m.fill, m.hull], 12000), new Blob([m.fill, m.hull], 10000), new Blob([m.fill, m.hull], 10000)]; for (const p of this.parts) this.o.add(...p.meshes);
    this.sh = new Streaks(this.o, 3); this.splash = [0, 1, 2].map((i) => new Splash(this.o, m.u, i));
    this.drops = Array.from({ length: 10 }, (_, i) => { const o = new THREE.Group(); for (const q of [m.fill, m.hull]) o.add(new THREE.Mesh(BEAN, q)); this.o.add(o); return { o, u: (i * .618) % 1, side: i % 2 ? 1 : -1, out: ((i * .427) % 1) * .7 + .3 * RND[i + 18], l: (Math.floor(i / 2) + .5 * (i % 2) + .3) / 5.2, z: RND[i + 36] - .5 }; });
  }
  apply(P, dt = 0) {
    this.t += dt; const r = this.rig; r.apply(P); const melt = Math.min(1, Math.max(0, P[AT.goo])), ball = Math.min(1, Math.max(0, P[AT.goo + 1])), p = r.p, t = this.t;
    const at = (bone, x, y, z) => { const v = V(x, y, z); const b = r.at[bone]; return v.add(b).sub(b).applyQuaternion(r.w[bone]).add(p[bone]); };
    if (this.belly > .01) { const up = Math.max(0, this.belly - .34) * 1.25, out = Math.max(0, this.belly - .22); for (const n of r.names) { if (!/^(leg|shin|foot|toe)/.test(n)) p[n].y += up; if (/^(arm|fore|hand)/.test(n)) p[n].x += (n.endsWith('L') ? 1 : -1) * out * (n[0] === 'a' ? .55 : .85); } }
    this.jolt = Math.max(0, (this.jolt || 0) - dt * 2.6); const jo = this.jolt ** 1.5, wob = (i, k = 1) => 1 + Math.sin(t * 5.2 + i * 1.9) * .025 * k + Math.sin(t * 34 + i * 2.3) * .13 * jo;
    const body = [], add = (L, a, b, r1, r2, dark = 0, o = {}) => L.push({ a, b, r1, r2, dark, ...o });
    const g = 1 - Math.max(melt, ball), ga = Math.max(g, P[AT.goo + 2]), gl = Math.max(g, P[AT.goo + 3]), high = this.o.position.y > .10; if (g < .98) { const sq = lerp(.30, 1, g ** 1.4), arm = ga > g + .05, leg = gl > g + .05; for (const n of r.names) if (!(arm && /^(fore|hand)/.test(n)) && !(leg && /^(foot|toe)/.test(n))) p[n].y *= sq; }        // how much of the standing figure is left; arms and legs can come out of the ball on their own
    // ball and puddle: everything sinks into one heap around the hips
    const c = V(p.hips.x, 0, p.hips.z), heap = (v, q) => { v.x = lerp(v.x, c.x + (v.x - c.x) * lerp(1, 1.15, melt), q); return v; };
    const H = at('head', 0, .125, .05), head = V().copy(H); let hr = .232;
    if (g < 1) { const k = 1 - g, y = lerp(.47, .27, melt), f = lerp(.06, .22, melt); tmp.set(c.x, y, c.z + f); head.lerp(tmp, k); hr = lerp(hr, lerp(.262, .225, melt), k); }
    if (this.big) { hr *= 1 + this.big; head.y += this.big * .16; }
    if (this.belly > .01) { const b = this.belly, q = V(lerp(p.hips.x, p.chest.x, .4), Math.max(b * .86, lerp(p.hips.y, p.chest.y, .30)), lerp(p.hips.z, p.chest.z, .4) + b * .18); add(body, q, q, b * wob(4, .7), b * wob(4, .7), .02, { fy: wob(6, .7) * .98 }); add(body, V(q.x, q.y - b * .45, q.z), V(q.x, q.y - b * .5, q.z), b * .7, b * .7, .55); for (const [x, y, z, k] of this.poke) if (k > .02) { const n = V(x, y, z).normalize(), a = V().copy(q).addScaledVector(n, b * .8), e = V().copy(q).addScaledVector(n, b + k * .17); add(body, a, e, .15, .12, -.1, { k: .03 }); } const y = q.y + b * .98 + hr * .42; if (head.y < y) head.y = y; }
    // trunk
    if (g > .02) {
      const s = g * wob(7, .6), q3 = Math.sin(t * 2.1) * .012, q4 = Math.sin(t * 1.7 + 2) * .012;
      // the dark core
      add(body, at('chest', 0, .08, -.01), at('chest', 0, -.03, .0), .185 * s, .160 * s, .95, { fx: 1.30 }); add(body, at('chest', 0, -.06, .0), at('hips', 0, .02, .0), .150 * s, .140 * s, 1.0, { fx: 1.12 });
      // light goo lies over the shoulders like a cloak and hangs down over the breast in tongues
      for (const sd of [1, -1]) { add(body, at('chest', sd * .06, .20, -.03), at('chest', sd * .25, .13, -.01), .118 * s, .122 * s, -.12); add(body, at('chest', sd * .15, .12, .10), at('chest', sd * .17, .01 + (sd > 0 ? q3 : q4), .115), .092 * s, .058 * s, -.22, { k: .022 }); }
      add(body, at('chest', .01, .15, .12), at('chest', -.02, -.01 + q3, .160), .100 * s, .056 * s, -.22, { k: .022 }); add(body, at('neck', 0, -.02, -.02), at('neck', 0, .05, .02), .135 * s, .128 * s, .05);
    }
    if (gl > .02) {
      for (const [S, sd] of [['L', 1], ['R', -1]]) {
        const s = sd > 0 && g < .5 ? g : g < .5 ? (gl < .45 ? 0 : Math.max(.7, gl)) : gl; if (s < .03) continue; if (g < .98 && gl > g) p['leg' + S].lerp(tmp.set(c.x + sd * .06, .17, c.z + .12), 1 - g), p['shin' + S].lerp(tmp.copy(p['leg' + S]).lerp(p['foot' + S], .5), 1 - g); const fz = r.s['foot' + S], leg = p['leg' + S], shin = p['shin' + S], foot = p['foot' + S], up = Math.max(0, foot.y - .16), q = r.w['foot' + S], qk = r.w['shin' + S], qt = r.w['leg' + S];
        const out = (v, qq, x, y, z) => V(x * sd, y, z).applyQuaternion(qq).add(v);
        add(body, V().copy(leg), V().copy(shin), .152 * s * wob(sd), .130 * s, .74); add(body, V().copy(shin), V(foot.x, Math.max(foot.y, .05), foot.z), .130 * s, .138 * s, .70);
        // muscles of light goo on the outside and in front
        add(body, out(tmp.copy(leg).lerp(shin, .22), qt, .045, 0, .045), out(tmp.copy(leg).lerp(shin, 1.0), qt, .045, 0, .050), .122 * s, .114 * s, -.20, { k: .020 }); add(body, out(tmp.copy(shin).lerp(foot, .04), qk, .050, 0, .034), out(tmp.copy(shin).lerp(foot, .62), qk, .065, 0, .035), .104 * s, .092 * s, -.16, { k: .020 });
        if (up < .1 && !high) {        // the foot melts and runs out over the floor
          const f = s * (1 - up * 9) * (.5 + .5 * fz), o = (x, z, y = .03) => V(x, 0, z).applyQuaternion(q).add(V(foot.x, y, foot.z));
          add(body, o(0, -.03, .10), o(0, .05, .07), .150 * f, .145 * f, .56, { k: .05 }); add(body, o(0, -.08, .02), o(0, .12, .02), .285 * f, .265 * f, .50, { fy: .17, k: .05 });
          add(body, o(sd * .10, .06, .07), o(sd * .15, .16, .035), .092 * f, .072 * f, -.18, { k: .02 }); add(body, o(sd * .02, .16, .045), o(-sd * .02, .28, .015), .070 * f, .045 * f, -.05, { k: .02 }); add(body, o(-sd * .02, .15, .03), o(0, .43, .0), .120 * f, .058 * f, .1, { k: .04 }); add(body, o(sd * .12, -.10, .02), o(sd * .30, -.16, .0), .110 * f, .056 * f, .55, { k: .04 });
          add(body, o(sd * .25, .17, .05), o(sd * .255, .17, .055), .044 * f, .044 * f, -.15, { k: .012 });
          // a tongue of goo that curls up behind the calf
          add(body, o(-sd * .02, -.13, .12), o(-sd * .02, -.21, .19), .060 * f, .036 * f, .45, { k: .014 });
        } else { const f = s * fz; add(body, V().copy(foot), at('foot' + S, 0, -.04 * fz, .14 * fz), .140 * f, .128 * f, -.02); add(body, at('foot' + S, 0, .02 * fz, -.02), at('foot' + S, 0, .04 * fz, .10 * fz), .115 * f, .095 * f, -.18); if (fz > 1.2) { add(body, at('foot' + S, .09 * fz, .05 * fz, .10 * fz), at('foot' + S, .07 * fz, .0, .16 * fz), .070 * f, .060 * f, -.12, { k: .012 }); add(body, at('foot' + S, -.09 * fz, .05 * fz, .10 * fz), at('foot' + S, -.07 * fz, .0, .16 * fz), .070 * f, .060 * f, -.12, { k: .012 }); } }
      }
    }
    add(body, head, V(head.x, head.y - .03, head.z - .015), hr * wob(3, .5), hr * .97, -.14 + .12 * melt, { k: lerp(.017, .034, 1 - g) });
    if (g < .98) {
      const k = (1 - g) * wob(5, .8), a = (x, y, z) => heap(V(c.x + x, y, c.z + z), 0), m = melt, L = (u, v) => lerp(u, v, m) ;
      if (high) { add(body, a(0, .40, .0), a(0, .46, .02), .36 * k, .33 * k, .30, { fx: wob(9) }); add(body, a(.10, .56, .10), a(-.10, .54, .08), .22 * k, .21 * k, -.10); add(body, a(.14, .34, .16), a(.12, .30, -.12), .20 * k, .18 * k, .1); add(body, a(0, .14, .06), a(0, .10, -.04), .20 * k, .16 * k, .8); }
      else {
      add(body, a(0, L(.20, .12), .0), a(.0, L(.32, .14), .04), L(.32, .25) * k, L(.28, .21) * k, .50, { fx: L(1.15, 1.4), fz: L(1.12, 1.9), fy: L(1, .9) });
      add(body, a(.13, L(.11, .07), .26), a(-.10, L(.11, .07), .24), L(.18, .13) * k, L(.17, .13) * k, -.05, { fz: L(1.25, 1.8) }); add(body, a(.16, L(.12, .07), -.24), a(-.14, L(.13, .07), -.26), L(.20, .15) * k, L(.19, .15) * k, .2, { fz: L(1.25, 1.9) });
      add(body, a(.20, L(.24, .12), .14), a(.22, L(.20, .10), -.06), L(.12, .09) * k, L(.11, .09) * k, .66); add(body, a(0, .02, L(.38, .52)), a(0, .0, L(.58, .80)), .11 * k, .055 * k, .1); add(body, a(0, .02, L(-.38, -.52)), a(0, .0, L(-.58, -.80)), .11 * k, .055 * k, .3);
      }
    }
    // drops that fly around him and fall back
    back.set(0, 0, -.42).applyQuaternion(this.o.getWorldQuaternion(bq).invert());
    for (const [i, d] of this.drops.entries()) {
      if (this.dry || (i > 5 && g < .5)) { d.o.visible = false; continue; }
      const u = (t * .21 + d.u) % 1, w = Math.sin(u * Math.PI) ** .6 * lerp(1, .7, 1 - g), o = d.o; o.visible = w > .1; if (!o.visible) continue;
      o.position.set(c.x + d.z * .5, Math.max(.05, lerp(lerp(.22, 1.72, d.l), lerp(lerp(.25, .85, d.l * 1.7), lerp(.15, .5, d.l * 1.7), melt), 1 - g) + Math.sin(u * 3.1) * .10), c.z + d.side * lerp(.42, .82, d.out) * lerp(1.15, 1.35, melt) * (.82 + .3 * u)); o.position.add(back); o.rotation.set(d.side * (1.05 - u * .7) + d.z * .4, 0, 0); { const q = w * (.60 + d.out * .60); o.scale.set(q * .98, q * 1.42, q * .98); } }
    // arms
    const arms = [];
    for (const [S, sd, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const L = []; arms.push(L); if (ga < (g < .5 ? .45 : .06)) continue; const s = g < .5 ? Math.max(.7, ga) : ga, sh = p['arm' + S], el = p['fore' + S], ha = p['hand' + S]; if (g < .98) { tmp.set(c.x + sd * .13, .36, c.z + .10); sh.lerp(tmp, 1 - g); tmp.copy(sh).lerp(ha, .5); tmp.y += .05; el.lerp(tmp, 1 - g); } const big = r.s['hand' + S], fist = P[AT.fist + i], len = r.st['arm' + S] || 1, thin = 1 / Math.sqrt(Math.min(2.4, len));
      const qa = r.w['arm' + S], qf = r.w['fore' + S], ax = (v, x, y, z) => V(x, y, z).add(v), th2 = lerp(thin, 1, .5);
      add(L, V().copy(sh), V().copy(el), .133 * s * thin, .122 * s * thin * wob(sd * 3), .62); add(L, V().copy(el), V().copy(ha), .127 * s * thin, .138 * s * th2, .72);
      // muscles of light goo on the upper side: shoulder, upper arm, forearm
      tmp.copy(sh).lerp(el, .05); tmp2.copy(sh).lerp(el, .34); add(L, ax(tmp, sd * .015, .030, .005), ax(tmp2, sd * .025, .032, .005), .141 * s * thin, .138 * s * thin, -.22, { k: .012 }); tmp.copy(sh).lerp(el, .62); tmp2.copy(sh).lerp(el, .95); add(L, ax(tmp, sd * .02, .034, .01), ax(tmp2, sd * .025, .030, .01), .115 * s * thin, .113 * s * thin, -.18, { k: .012 }); tmp.copy(el).lerp(ha, .22); tmp2.copy(el).lerp(ha, .74); add(L, ax(tmp, sd * .035, .022, .01), ax(tmp2, sd * .035, .022, .01), .127 * s * thin, .140 * s * th2, -.20, { k: .012 });
      // the fist: palm, thick knuckles that curl in, a thumb across them. fist 0 is a flat paw
      const hd = r.L[S].hd, pl = r.L[S].palm, ln = r.L[S].across, hq = r.w['hand' + S], big2 = big * 1.22, h = (u, v, w) => V().addScaledVector(hd, u * big2).addScaledVector(ln, v * big2).addScaledVector(pl, w * big2).applyQuaternion(hq).add(ha), b = big2 * s, o = 1 - fist;
      add(L, h(.03, 0, 0), h(.085, 0, -.02), .118 * b, .136 * b, -.05);
      for (let j = 0; j < 3; j++) { const v = (j - 1) * .118, x = j === 1 ? .015 : 0; add(L, h(.175 + x + .02 * o, v * (1 + .35 * o), -.035), h(.190 + x + .12 * o, v * (1 + .7 * o), .06 * fist), .080 * b, .076 * b, -.16 + j * .06, { k: .012 }); if (fist > .3) add(L, h(.175 + x, v, .085), h(.10, v * .95, .125), .064 * b * fist, .054 * b * fist, .06, { k: .012 }); }
      add(L, h(.045, -.120, .05), h(.150 + .03 * o, lerp(-.20, -.030, fist), .150 * fist + .03), .056 * b, .052 * b, -.14, { k: .011 });
    }
    this.parts[0].build(body, CELL * (1 + Math.max(0, this.belly - .3) * .75), -.05); for (const i of [0, 1]) { const A = arms[i], l = A.length ? A.reduce((n, q) => Math.max(n, q.a.distanceTo(A[0].a), q.b.distanceTo(A[0].a)), 0) : 0; this.parts[i + 1].build(A, .027 * Math.max(1, Math.min(1.4, .72 + l * .30)), -.5, .015); } if (!this.isCut) this.parts.forEach((q, i) => { if (i) q.meshes.forEach((m) => { m.visible = arms[i - 1].length > 0; }); });
    this.sh.set([[p.footL, 1 - melt * .3], [p.footR, 1 - melt * .3], [c, .5 + (1 - g) * .8]], this.o.position.y);
    this.splash.forEach((q, i) => { const f = [p.footL, p.footR, c][i], k = i < 2 ? (i ? gl : g) * (1 - Math.min(1, Math.max(0, f.y - .12) * 9)) : (1 - g) * lerp(1.25, 1.75, melt); q.set(f, k, this.o.position.y); });
    this.head = head; this.hq = this.hq || new THREE.Quaternion(); this.hq.copy(r.w.head); if (this.nod) this.hq.multiply(bq.setFromAxisAngle(tmp.set(1, 0, 0), -this.nod / 57.3));
    this.eyes();
  }
  // cut in two along a plane (n: up out of the cut, p: a point of it, in the world). Gives back the two parts, upper one first. split(null) joins them again
  split(n, p) {
    if (n && !this.half) this.half = [1, -1].map((s) => { const m = cutMats(this.m), o = this.parts.flatMap((b) => [m.fill, m.hull].map((q) => { const x = new THREE.Mesh(b.g, q); x.frustumCulled = false; this.o.add(x); return x; })); return { s, u: m.u, o }; });
    this.isCut = !!n; for (const h of this.half || []) { for (const x of h.o) x.visible = !!n; if (n) { h.u.cut.value.set(n.x, n.y, n.z, -n.dot(p)).multiplyScalar(h.s); h.u.shift.value.identity(); } } for (const b of this.parts) for (const x of b.meshes) x.visible = !n; return this.half;
  }
  // where the head is now, so the eyes stay on it
  eyes() { this.o.updateMatrixWorld(true); this.headM.compose(this.head, this.hq, tmp2.setScalar(1 + this.big)).premultiply(this.o.matrixWorld); this.m.u.headM.value.copy(this.headM).invert(); }
}

// a small slime: a ball with eyes, for the big finish. x, y: where it is, look: degrees it is turned to the side, flat: how much it is squashed (below 0: long), eye: how far the eyes are closed, oh: how far the mouth is open
export class Mini {
  constructor(parent, size = 1, seed = 0) {
    this.o = new THREE.Group(); this.o.scale.setScalar(size); parent.add(this.o); const m = this.m = figureMats({ headM: { value: new THREE.Matrix4() }, eyes: { value: new THREE.Vector4() }, eyeK: { value: 1 }, maw: { value: new THREE.Vector3() }, line: { value: .0140 } }, 0, GOO); this.b = new Blob([m.fill, m.hull], 6000); this.o.add(...this.b.meshes); this.sh = new Streaks(this.o, 1); this.t = seed * 3.1; this.s = seed; this.x = this.y = this.look = this.flat = this.eye = this.tilt = 0; this.oh = 1; this.size = size; this.M = new THREE.Matrix4(); this.o.visible = false;
  }
  draw(dt) {
    if (!this.o.visible) return; this.t += dt; const t = this.t, k = 1 - this.flat * .55, w = 1 + this.flat * .38, L = [], add = (a, b, r1, r2, dark, q = {}) => L.push({ a, b, r1, r2, dark, ...q }), q1 = Math.sin(t * 5 + this.s) * .012, l = this.tilt * .12;
    add(V(0, .19 * k, 0), V(l * .5, .23 * k, 0), .275 * w, .265 * w, .30, { fy: k }); add(V(l, .37 * k + q1, .03), V(l, .34 * k + q1, .02), .250, .250, -.14, { k: .02 }); add(V(-.12 * w, .08, .13), V(.12 * w, .07, .12), .12 * w, .13 * w, -.05); add(V(.17 * w, .07, -.10), V(-.16 * w, .07, -.11), .13 * w, .12 * w, .45);
    // a tuft on the head, and two stubs for arms
    add(V(l, .60 * k + q1, -.02), V(l + Math.sin(t * 6 + this.s) * .04 - .05, .69 * k + q1, -.08), .050, .024, -.12, { k: .02 }); for (const s of [1, -1]) add(V(s * .26 * w, .24 * k, .05), V(s * (.38 + .02 * Math.sin(t * 7 + s)) * w, (.22 + .05 * Math.sin(t * 6 + s * 2)) * k, .10), .062, .055, .05, { k: .02 });
    this.b.build(L, .027, -.02, .026); this.o.position.set(this.x, this.y, .1); this.o.rotation.y = this.look * Math.PI / 180; this.o.updateMatrixWorld(true); this.m.u.eyes.value.z = this.eye; this.m.u.maw.value.set(this.oh * .042, this.oh * .036, .088); this.m.u.headM.value.copy(this.M.makeTranslation(l, .38 * k + q1, .05).premultiply(this.o.matrixWorld)).invert(); this.sh.set([[V(0, 0, 0), .8]], this.y);
  }
  dispose() { this.o.removeFromParent(); this.b.g.dispose(); this.m.fill.dispose(); this.m.hull.dispose(); }
}
