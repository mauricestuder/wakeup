// The golem: rough stones that hang on a skeleton (rig.js). Every stone is a block with its corners knocked off, and belongs to one bone, so nothing bends.
// Around his waist is the rope of the temple he guarded, with its paper zigzags.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { figureMats, hex, Streaks, INK } from './ink.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
// ---- skeleton: short legs, shoulders wider than high, hands almost on the floor ----
const FIN = [['a', .114], ['b', 0], ['c', -.114]];
export const BODY = (() => {
  const b = { hips: [null, 0, .80, 0], spine: ['hips', 0, .98, 0], chest: ['spine', 0, 1.20, -.01], neck: ['chest', 0, 1.42, .08], head: ['neck', 0, 1.47, .17], jaw: ['head', 0, 1.47, .17], brow: ['head', 0, 1.60, .28] };
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    Object.assign(b, { ['clav' + S]: ['chest', s * .12, 1.44, -.02], ['arm' + S]: ['clav' + S, s * .43, 1.42, -.01], ['fore' + S]: ['arm' + S, s * .63, 1.07, -.03], ['hand' + S]: ['fore' + S, s * .77, .64, .04],
      ['leg' + S]: ['hips', s * .17, .78, 0], ['shin' + S]: ['leg' + S, s * .24, .45, .03], ['foot' + S]: ['shin' + S, s * .27, .13, 0], ['toe' + S]: ['foot' + S, s * .28, .05, .15] });
    const h = V(...b['hand' + S].slice(1)), d = h.clone().sub(V(...b['fore' + S].slice(1))).normalize(), at = (l, z) => h.clone().addScaledVector(d, l).add(V(0, 0, z)).toArray();
    for (const [n, z] of FIN) { b[n + '1' + S] = ['hand' + S, ...at(.155, z)]; b[n + '2' + S] = [n + '1' + S, ...at(.285, z)]; } b['t1' + S] = ['hand' + S, ...at(.05, .150)]; b['t2' + S] = ['t1' + S, ...at(.125, .235)];
  }
  for (let i = 0; i < 3; i++) b['z' + i] = ['hips', [-.15, .015, .17][i], .855, [.215, .245, .205][i]];
  return { height: 1.92, bones: b, line: { L: [0, 0, -1], R: [0, 0, -1] } };
})();
const NAMES = Object.keys(BODY.bones), at = (n) => V(...BODY.bones[n].slice(1));

// ---- stones ----
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// cuts a body of flat sides with a plane. What sticks out is gone, the cut gets a side of its own
function cut(sides, n, d) {
  const out = [], rim = [];
  for (const f of sides) { const g = []; f.forEach((p, i) => { const q = f[(i + 1) % f.length], a = p.dot(n) - d, b = q.dot(n) - d; if (a <= 0) g.push(p); if (a * b < 0) { const x = p.clone().lerp(q, a / (a - b)); g.push(x); rim.push(x); } }); if (g.length > 2) out.push(g); }
  if (rim.length < 3) return out;
  const c = rim.reduce((s, p) => s.add(p), V()).divideScalar(rim.length), u = V(1, 0, 0).cross(n); if (u.length() < .3) u.set(0, 1, 0).cross(n); u.normalize(); const w = n.clone().cross(u), a = (p) => Math.atan2(p.clone().sub(c).dot(w), p.clone().sub(c).dot(u));
  const ring = rim.sort((p, q) => a(p) - a(q)).filter((p, i, l) => p.distanceTo(l[(i + 1) % l.length]) > 1e-4); if (ring.length > 2) out.push(ring); return out;
}
const CUBE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => { const N = V(...n), u = Math.abs(N.y) > .5 ? V(1, 0, 0) : V(0, 1, 0), w = N.clone().cross(u); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => N.clone().addScaledVector(u, a).addScaledVector(w, b)); });
const DIRS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1) DIRS.push([x, y, z]);
// how round: 0 a block, 1 almost a ball
function stone(R, half, round) {
  let s = CUBE.map((f) => f.map((p) => p.clone()));
  for (const d of DIRS) { const e = d.filter(Boolean).length === 2; if (e && R() < .30) continue; const n = V(d[0] + (R() - .5) * .5, d[1] + (R() - .5) * .5, d[2] + (R() - .5) * .5).normalize(); s = cut(s, n, (e ? 1.32 : 1.52) - round * (e ? .22 : .32) - R() * .13); }
  return s.map((f) => f.map((p) => p.clone().multiply(half)));
}

function build() {
  const fill = { p: [], n: [], a: [], b: [] }, hull = { p: [], n: [], a: [], b: [], ix: [] }; let seed = 7;
  // sides of one stone, already in place. part: 0 stone, 1 moss on top, 2 rope, 3 paper, 4 eye, 5 dark
  const add = (bone, sides, o0, R) => { const { part = 0, dark = 1, line = 1, moss = 0 } = o0;
    const B = NAMES.indexOf(bone), key = (p) => p.toArray().map((x) => Math.round(x * 5e3)).join(), pts = new Map();
    for (const f of sides) {
      const c = f.reduce((s, p) => s.add(p), V()).divideScalar(f.length), n = V(); f.forEach((p, i) => n.add(p.clone().sub(c).cross(f[(i + 1) % f.length].clone().sub(c)))); if (n.lengthSq() < 1e-14) continue; n.normalize();
      const P0 = part === 0 && moss && n.y > .45 ? 1 : part;
      f.forEach((p, i) => {
        const q = f[(i + 1) % f.length], e = q.clone().sub(p), l = e.length(); if (l < 1e-5) return; const far = c.clone().sub(p).cross(e).length() / l, kind = o0.small ? .23 + R() * .27 : R();
        for (const [v, d] of [[p, 0], [q, 0], [c, far]]) { fill.p.push(v.x, v.y, v.z); fill.n.push(n.x, n.y, n.z); fill.a.push(d, dark, kind, P0); fill.b.push(B); }
        const k = key(p); if (!pts.has(k)) pts.set(k, { p, n: V(), i: 0 }); pts.get(k).n.add(n);
      });
    }
    const o = hull.p.length / 3; let i = 0; for (const x of pts.values()) { x.i = o + i++; x.n.normalize(); hull.p.push(x.p.x, x.p.y, x.p.z); hull.n.push(x.n.x, x.n.y, x.n.z); hull.a.push(0, 1, line, part); hull.b.push(B); }
    for (const f of sides) for (let j = 1; j < f.length - 1; j++) { const t = [f[0], f[j], f[j + 1]].map((p) => pts.get(key(p))?.i); if (t.every((x) => x !== undefined)) hull.ix.push(...t); }
  };
  // a stone at a place. h: half its size, r: turned by (degrees)
  const S = (bone, c, h, o = {}) => { const R = rnd(seed += 131), q = o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]).map((x) => x * PI / 180))), s = stone(R, V(...h), o.round ?? .5); s.forEach((f) => f.forEach((p) => { if (o.form) o.form(p); p.applyQuaternion(q).add(V(...(c.isVector3 ? c.toArray() : c))); })); add(bone, s, o, R); };
  // a stone along a line, w and z: half its width to the side and to the front. big: thicker at the end (+) or at the beginning (-)
  const A = (bone, p, q, w, z, o = {}) => { const d = q.clone().sub(p), l = d.length() / 2, y = d.normalize().negate(), zz = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(zz), m = new THREE.Matrix4().makeBasis(x, y, zz); S(bone, p.clone().add(q).multiplyScalar(.5), [w, l, z], { q: new THREE.Quaternion().setFromRotationMatrix(m), form: (v) => { const k = 1 - (o.big || 0) * v.y / l; v.x *= k; v.z *= k; }, ...o }); };
  const on = (p, q, t) => p.clone().lerp(q, t);

  // body
  S('hips', [0, .80, -.01], [.235, .115, .185], { round: .5, dark: .8 }); S('spine', [0, .99, -.01], [.25, .13, .20], { round: .6, dark: .9 });
  S('chest', [0, 1.235, 0], [.385, .235, .275], { round: .62, form: (p) => { const k = 1 + p.y * .75; p.x *= k; p.z *= 1 + p.y * .3; } }); S('chest', [.13, 1.475, -.14], [.235, .135, .205], { r: [-8, 14, -8], moss: 1 }); S('chest', [-.18, 1.465, -.13], [.195, .13, .20], { r: [-6, -10, 9], moss: 1 });
  // an eye: one flat, angry shape, higher at the outside
  const eye = (s) => { const F0 = [[.030, -.012], [.050, -.036], [.110, -.030], [.148, .004], [.146, .052], [.034, .010]].map(([x, y]) => V(s * x, 1.556 + y, .368 - x * .16)), f = s > 0 ? F0 : F0.reverse(), b = f.map((p) => p.clone().add(V(0, 0, -.05))); add('head', [f, b.slice().reverse(), ...f.map((p, n) => [p, b[n], b[(n + 1) % 6], f[(n + 1) % 6]])], { part: 4, small: 1, line: .7 }, rnd(3)); };
  // head: brow, eyes, a heavy lower jaw with two blunt teeth
  S('head', [0, 1.560, .190], [.175, .130, .155], { round: .45 }); S('brow', [0, 1.640, .318], [.200, .050, .075], { round: .3, r: [16, 0, 0], form: (p) => { p.y += Math.abs(p.x) * .42 - .034; } });
  for (const s of [1, -1]) { eye(s); S('head', [s * .180, 1.53, .17], [.045, .090, .080], { round: .5, dark: .85 }); }
  S('jaw', [0, 1.415, .270], [.200, .078, .158], { round: .34, form: (p) => { p.x *= 1 + p.y * 1.3; } }); for (const s of [1, -1]) S('jaw', [s * .165, 1.490, .375], [.028, .044, .026], { round: .3, small: 1, r: [0, 0, s * -10], line: .9, form: (p) => { p.x *= 1 - p.y * 6; } });
  for (const [K, s] of [['L', 1], ['R', -1]]) {
    const a = at('arm' + K), e = at('fore' + K), h = at('hand' + K), l = at('leg' + K), k = at('shin' + K), f = at('foot' + K), d = h.clone().sub(e).normalize();
    S('clav' + K, [s * .425, 1.475, -.02], [.185, .155, .195], { r: [0, s * 10, s * -14], round: .55, moss: K === 'R' ? 0 : 1 });
    A('arm' + K, on(a, e, .12), on(a, e, .66), .115, .125, { round: .5, dark: .85 }); S('fore' + K, e, [.098, .092, .100], { round: .7, dark: .9 });
    A('fore' + K, on(e, h, .13), on(e, h, 1.03), .148, .168, { round: .5, big: .20 }); S('fore' + K, on(e, h, .36).add(V(s * .115, .02, .03)), [.060, .105, .095], { round: .5, r: [0, 0, s * 14] });
    A('hand' + K, on(e, h, 1.04), h.clone().addScaledVector(d, .165), .112, .160, { round: .4, dark: .92, small: 1 });
    for (const [n, z] of FIN) { const x = at(n + '1' + K), y = at(n + '2' + K); A(n + '1' + K, x.clone().addScaledVector(d, -.028), y.clone().addScaledVector(d, .004), .068, .045, { round: .22, small: 1 }); A(n + '2' + K, y.clone().addScaledVector(d, -.004), y.clone().addScaledVector(d, .125), .062, .043, { round: .25, small: 1 }); }
    { const x = at('t1' + K), y = at('t2' + K), t = y.clone().sub(x).normalize(); A('t1' + K, x.clone().addScaledVector(t, -.05), y.clone().addScaledVector(t, .005), .060, .062, { round: .4, small: 1 }); A('t2' + K, y, y.clone().addScaledVector(t, .115), .056, .056, { round: .4, small: 1 }); }
    A('leg' + K, on(l, k, .02), on(l, k, .86), .125, .135, { round: .55, dark: .85 }); S('shin' + K, k.clone().add(V(0, .005, .035)), [.098, .080, .095], { round: .6 }); A('shin' + K, on(k, f, .16), on(k, f, .92), .108, .118, { round: .45, big: .12, dark: .92 });
    S('foot' + K, [s * .275, .078, .035], [.122, .078, .150], { round: .35 }); for (const [x, w] of [[-.062, .054], [.058, .056]]) S('toe' + K, [s * .275 + x, .054, .205], [w, .054, .070], { round: .4, small: 1 });
  }
  // the rope: two strands twisted around each other, in a ring around the waist
  { const N = 96, M = 14, B = NAMES.indexOf('hips'), P = (i, j) => { const u = i / N * PI * 2, v = j / M * PI * 2, k = 1 + .20 * Math.abs(Math.cos(v - u * 13)), r = .046 * k; const cx = Math.sin(u), cz = Math.cos(u); return V(cx * (.245 + r * Math.cos(v)), .895 + r * Math.sin(v) + Math.sin(u * 2 + 1) * .006, cz * (.205 + r * Math.cos(v)) - .005); }, tw = (i, j) => Math.abs(Math.cos(j / M * PI * 2 - i / N * PI * 2 * 13)), o = hull.p.length / 3;
    const nor = (i, j) => P(i + .5, j).sub(P(i - .5, j)).cross(P(i, j + .5).sub(P(i, j - .5))).normalize();
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const n = nor(i, j), p = P(i, j); hull.p.push(p.x, p.y, p.z); hull.n.push(n.x, n.y, n.z); hull.a.push(0, 1, 1, 2); hull.b.push(B); const q = (a, b) => o + (a % N) * M + (b % M); hull.ix.push(q(i, j), q(i + 1, j), q(i, j + 1), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const p2 = P(i + a, j + b), n2 = nor(i + a, j + b); fill.p.push(p2.x, p2.y, p2.z); fill.n.push(n2.x, n2.y, n2.z); fill.a.push(tw(i + a, j + b), 1, 0, 2); fill.b.push(B); } } }
  // paper zigzags that hang from it
  for (let i = 0; i < 3; i++) { const c = at('z' + i), R = rnd(50 + i), w = .037, Q = [[-w, w], [-w - .024, w - .024], [-w + .006, w + .006], [-w - .02, w - .02]], ry = [-.5, 0, .55][i];
    Q.forEach(([a, b], j) => { const y0 = -j * .060 + .01, y1 = y0 - .072, z = .012 + j * .005, box = [[a, y1], [b, y1], [b, y0], [a, y0]].map(([x, y], n) => [x, y - (n % 3 ? 0 : .014) * 1]), turn = (x, y, zz) => V(x * Math.cos(ry) + zz * Math.sin(ry), y, zz * Math.cos(ry) - x * Math.sin(ry)).add(c), F0 = box.map(([x, y]) => turn(x, y, z + .004)), B0 = box.map(([x, y]) => turn(x, y, z - .004)); add('z' + i, [F0, B0.slice().reverse(), ...F0.map((p, n) => [p, B0[n], B0[(n + 1) % 4], F0[(n + 1) % 4]])], { part: 3, line: .62 }, R); }); }
  const lo = V(-1.2, -.1, -.6), hi = V(1.2, 2.0, .8), size = hi.clone().sub(lo), geo = (d) => { const g = new THREE.BufferGeometry(), n = d.b.length, p = new Float32Array(n * 3), bi = new Float32Array(n * 4), bw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p[i * 3] = (d.p[i * 3] - lo.x) / size.x; p[i * 3 + 1] = (d.p[i * 3 + 1] - lo.y) / size.y; p[i * 3 + 2] = (d.p[i * 3 + 2] - lo.z) / size.z; bi[i * 4] = d.b[i]; bw[i * 4] = 1; } for (const [k, x, m] of [['position', p, 3], ['normal', new Float32Array(d.n), 3], ['a', new Float32Array(d.a), 4], ['bi', bi, 4], ['bw', bw, 4]]) g.setAttribute(k, new THREE.BufferAttribute(x, m)); if (d.ix) g.setIndex(d.ix); return g; };
  return { fill: geo(fill), hull: geo(hull), lo, hi };
}

const FRAG = `
  uniform float glow;
  void main(){
    vec3 n = normalize(vN), r = vR, c; float part = floor(vA.w + .5), t = (dot(n, normalize(light + vec3(-.35, .1, -.25))) * .5 + .5) * mix(.6, 1., vA.y), n1 = ns(r * 11.), n2 = ns(r * 34. + 5.);
    if (part < 1.5) {
      // every side of a stone has one flat colour. Where two sides meet: a worn light edge, and here and there a line of ink
      float s = t + (n1 - .5) * .07; c = mix(${hex('#463b45')}, ${hex('#6f5e5c')}, band(s, .36)); c = mix(c, ${hex('#a89078')}, band(s, .56)); c = mix(c, ${hex('#cdb591')}, band(s, .82));
      float w = .0085 * (.35 + 1.1 * ns(r * 19. + vA.z * 40.)); if (vA.z > .42) c = mix(${hex('#e6d3ae')} * mix(.60, 1., band(t, .50)), c, band(vA.x, w * .9)); else if (vA.z < .22) c = mix(${hex(INK)}, c, band(vA.x, w * .8));
      // chips and short scratches
      float sc = ns(vec3(r.x * 16. + r.y * 7., r.y * 46., r.z * 16.) + 3.); c = mix(c, c * .70, band(sc, .86));
      if (part > .5) { float m = n1 * .7 + n2 * .3; vec3 g = mix(${hex('#48603f')}, ${hex('#7f9443')}, band(t + (n2 - .5) * .22, .66)); c = mix(c, ${hex(INK)}, band(m, .53)); c = mix(c, g, band(m, .56)); }
    }
    else if (part < 2.5) { float s = t + n2 * .08; c = mix(${hex('#7a5a37')}, ${hex('#b98d4d')}, band(s, .40)); c = mix(c, ${hex('#e6c37c')}, band(s, .60)); c = mix(${hex(INK)}, c, band(vA.x, .30)); }
    else if (part < 3.5) c = mix(${hex('#b9a98e')}, ${hex('#fbf3df')}, band(t, .42));
    else { c = mix(${hex('#a33a16')}, ${hex('#f08327')}, band(vA.x, .006)); c = mix(c, ${hex('#ffd75e')}, band(vA.x + (n2 - .5) * .006, .015)); c = mix(${hex('#3a2a2a')}, c, glow); t = .9; }
    gl_FragColor = vec4(finish(c, t), 1.);
  }`;

let geo;
export const SIZE = 1.12;
export class Golem {
  constructor() {
    geo ||= build(); this.rig = new Rig(BODY, false, [1.5, 1.35], [1, 1, 1.12]); this.B = this.rig.matrices([]); this.o = new THREE.Group(); this.t = 0;
    const m = this.m = figureMats({ B: { value: this.B }, lo: { value: geo.lo }, hi: { value: geo.hi }, glow: { value: 1 }, line: { value: .0175 } }, NAMES.length, FRAG);
    for (const [g, q] of [[geo.fill, m.fill], [geo.hull, m.hull]]) { const o = new THREE.Mesh(g, q); o.frustumCulled = false; this.o.add(o); }
    this.sh = new Streaks(this.o, 2); this.o.scale.setScalar(SIZE);
  }
  apply(P, dt = 0) {
    const r = this.rig; this.t += dt; r.apply(P); r.joint('brow'); r.w.brow.copy(r.w.head); const f = AT.face; q0.set(0, .020 * P[f] - .012 * P[f + 1], 0).applyQuaternion(r.w.head); r.p.brow.add(q0); this.m.u.glow.value = 1 - .35 * Math.min(1, P[f]);
    // straight fingers that close side by side, the thumb in front of them
    for (const [i, S, s] of [[0, 'L', 1], [1, 'R', -1]]) { const L = r.L[S], k = P[AT.fist + i] * PI / 180, h = r.w['hand' + S], bend = (n, a, w = L.across) => { r.w[n + S].copy(h).multiply(q1.setFromAxisAngle(w, a)); r.joint(n + S); }; q0.copy(L.palm).applyQuaternion(h).multiplyScalar(-.062 * P[AT.fist + i]); for (const [n] of FIN) { bend(n + '1', 88 * k); r.p[n + '1' + S].add(q0); bend(n + '2', 178 * k); } bend('t1', 62 * k * s, L.hd); bend('t2', 104 * k * s, L.hd); }
    // the paper hangs straight down and moves a little in the wind
    for (let i = 0; i < 3; i++) { const n = 'z' + i; r.joint(n); eu.set(0, 0, 0, 'YXZ'); q0.set(0, 0, 1).applyQuaternion(r.w.hips); eu.y = Math.atan2(q0.x, q0.z); eu.x = -.16 + Math.sin(this.t * 2.1 + i * 1.7) * .07; eu.z = Math.sin(this.t * 1.6 + i * 2.3) * .08; r.w[n].setFromEuler(eu); }
    r.matrices(this.B); this.sh.set([[r.p.footL, 1.15], [r.p.footR, 1.15]], this.o.position.y);
  }
}
const q0 = V(), q1 = new THREE.Quaternion(), eu = new THREE.Euler();
