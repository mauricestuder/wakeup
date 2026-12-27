// The golem Rukko: round boulders that hang on a skeleton (rig.js), as in art-src/rukko.webp. Every stone belongs to one bone, so nothing bends.
// For his roll all of them slip into one big ball. Around his waist is the rope of the temple he guarded.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AT } from './pose.js';
import { figureMats, hex, Streaks, INK } from './ink.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// ---- skeleton: short legs, very wide shoulders, forearms like rocks, fists almost on the floor ----
const FIN = [['a', .150], ['b', 0], ['c', -.150]];
export const BALL = .60;       // half as big as the ball he rolls up to
export const BODY = (() => {
  const b = { hips: [null, 0, .80, 0], spine: ['hips', 0, 1.0, 0], chest: ['spine', 0, 1.22, -.01], neck: ['chest', 0, 1.50, .06], head: ['neck', 0, 1.56, .13], jaw: ['head', 0, 1.56, .13], brow: ['head', 0, 1.76, .22], ball: [null, 0, BALL, 0] };
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    Object.assign(b, { ['clav' + S]: ['chest', s * .14, 1.48, -.02], ['arm' + S]: ['clav' + S, s * .52, 1.45, -.02], ['fore' + S]: ['arm' + S, s * .74, 1.08, -.03], ['hand' + S]: ['fore' + S, s * .88, .54, .03],
      ['leg' + S]: ['hips', s * .22, .76, 0], ['shin' + S]: ['leg' + S, s * .31, .44, .03], ['foot' + S]: ['shin' + S, s * .35, .14, 0], ['toe' + S]: ['foot' + S, s * .36, .05, .17] });
    const h = V(...b['hand' + S].slice(1)), d = h.clone().sub(V(...b['fore' + S].slice(1))).normalize(), at = (l, z) => h.clone().addScaledVector(d, l).add(V(0, 0, z)).toArray();
    for (const [n, z] of FIN) { b[n + '1' + S] = ['hand' + S, ...at(.215, z)]; b[n + '2' + S] = [n + '1' + S, ...at(.390, z)]; } b['t1' + S] = ['hand' + S, ...at(.06, .200)]; b['t2' + S] = ['t1' + S, ...at(.17, .315)];
  }
  return { height: 1.92, bones: b, line: { L: [0, 0, -1], R: [0, 0, -1] } };
})();
const NAMES = Object.keys(BODY.bones), at = (n) => V(...BODY.bones[n].slice(1));

// ---- stones ----
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const DIRS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) DIRS.push([x, y, z]);
// the sides of a cube, cut into little squares: [places on it, triangles]
const GRID = {}; const grid = (n) => (GRID[n] ||= (() => {
  const p = [], ix = [], keys = new Map(); for (let f = 0; f < 6; f++) { const a = f >> 1, s = f % 2 ? 1 : -1, id = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const v = [0, 0, 0]; v[a] = s; v[(a + 1) % 3] = i / n * 2 - 1; v[(a + 2) % 3] = j / n * 2 - 1; const k = v.map((x) => Math.round(x * 99)).join(); if (!keys.has(k)) { keys.set(k, p.length); p.push(V(...v).normalize()); } id.push(keys.get(k)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, t = [id[q], id[q + n + 1], id[q + 1], id[q + 1], id[q + n + 1], id[q + n + 2]]; ix.push(...(s > 0 ? t : [t[0], t[2], t[1], t[3], t[5], t[4]])); } }
  return [p, ix]; })());
// a block with its edges and corners knocked off, and then worn round by the rain. round: 0 a block, 1 almost a ball
function stone(R, half, round, n, m0) {
  const F = DIRS.map((d) => { const e = d.filter(Boolean).length; return { n: V(...d.map((x) => x + (e > 1 ? (R() - .5) * .75 : (R() - .5) * .22))).normalize(), d: e === 1 ? 1 : (e === 2 ? 1.28 : 1.44) - round * (e === 2 ? .20 : .30) - R() * .16 }; }), [P, ix] = grid(n);
  // how far it is to the outside: the nearest side counts most. k: how sharp the edges are
  const at = (v, k) => { let s = 0; const g = V(); for (const f of F) { const x = f.n.dot(v) / f.d; if (x > 0) { const w = x ** (k - 1); s += w * x; g.addScaledVector(f.n, w / f.d); } } return [s ** (-1 / k), g.divide(half).normalize()]; };
  const put = (v) => { const [r, m] = at(v, 18), [, f] = at(v, 24); return { p: v.clone().multiplyScalar(r).multiply(half), n: m, f }; }; return { ix, v: P.map(put), few: grid(m0)[0].map(put) };
}

// builds one shape out of many stones. make(S, A): S puts a stone at a place, A along a line
function shape(names, lo, hi, make, extra) {
  const fill = { p: [], n: [], a: [], b: [], ix: [] }, hull = { p: [], n: [], a: [], b: [], ix: [] }, all = []; let seed = 7;
  // part: 0 stone, 2 rope, 4 eye, 5 dark. moss: [the way it looks where moss grows, how far around that]
  const S = (bone, c, h, o = {}) => {
    const R = rnd(seed += 131), q = o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]).map((x) => x * PI / 180))), s = stone(R, V(...h), o.round ?? .5, o.n || (Math.max(...h) > .19 ? 17 : Math.max(...h) > .12 ? 12 : 8), o.few || 12), C = c.isVector3 ? c : V(...c), B = names.indexOf(bone), M = o.moss, g = M && V(...M[0]).normalize(), rot = (v) => v.applyQuaternion(q);
    const few = s.few.map((x) => { const p = x.p.clone(); o.form?.(p); return { p: rot(p).add(C), n: rot(x.n.clone()) }; }); all.push({ few, C, bone, R: Math.max(...few.map((x) => x.p.distanceTo(C))), from: fill.b.length, n: s.v.length });
    for (const [d, k] of [[fill, 'f'], [hull, 'n']]) { const i0 = d.b.length; for (const x of s.v) { const p = x.p.clone(); o.form?.(p); rot(p).add(C); const n = rot(x[k].clone()); d.p.push(p.x, p.y, p.z); d.n.push(n.x, n.y, n.z); d.a.push(M ? rot(x.n.clone()).dot(g) - M[1] : -9, o.dark ?? 1, k === 'f' ? 1 : o.line ?? 1, o.part || 0); d.b.push(B); } for (const i of s.ix) d.ix.push(i0 + i); }
  };
  // w and z: half its width to the side and to the front. big: thicker at the end (+) or at the beginning (-)
  const A = (bone, p, q, w, z, o = {}) => { const d = q.clone().sub(p), l = d.length() / 2, y = d.normalize().negate(), zz = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(zz), m = new THREE.Matrix4().makeBasis(x, y, zz); S(bone, p.clone().add(q).multiplyScalar(.5), [w, l, z], { q: new THREE.Quaternion().setFromRotationMatrix(m), form: (v) => { const k = 1 - (o.big || 0) * v.y / l; v.x *= k; v.z *= k; }, ...o }); };
  make(S, A);
  // where two stones that never move against each other touch, there is a line of ink: how far every place is from its neighbours
  const body = (b) => (/^(hips|spine|chest|clav.)$/.test(b) ? 'body' : b), v = V();
  for (const a of all) for (const b of all) if (a !== b && body(a.bone) === body(b.bone) && a.C.distanceTo(b.C) < a.R + b.R) for (let i = a.from; i < a.from + a.n; i++) { v.fromArray(fill.p, i * 3); if (v.distanceTo(b.C) > b.R + .06) continue; let m = 9, q; for (const x of b.few) { const l = v.distanceToSquared(x.p); if (l < m) { m = l; q = x; } } fill.a[i * 4 + 2] = Math.min(fill.a[i * 4 + 2], v.sub(q.p).dot(q.n)); }
  extra?.(fill, hull); const size = hi.clone().sub(lo);
  const geo = (d) => { const g = new THREE.BufferGeometry(), n = d.b.length, p = new Float32Array(n * 3), bi = new Float32Array(n * 4), bw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p[i * 3] = (d.p[i * 3] - lo.x) / size.x; p[i * 3 + 1] = (d.p[i * 3 + 1] - lo.y) / size.y; p[i * 3 + 2] = (d.p[i * 3 + 2] - lo.z) / size.z; bi[i * 4] = d.b[i]; bw[i * 4] = 1; } for (const [k, x, m] of [['position', p, 3], ['normal', new Float32Array(d.n), 3], ['a', new Float32Array(d.a), 4], ['bi', bi, 4], ['bw', bw, 4]]) g.setAttribute(k, new THREE.BufferAttribute(x, m)); g.setIndex(d.ix); return g; };
  return { fill: geo(fill), hull: geo(hull), lo, hi };
}
// the big ball: many stones around a middle
const ballOf = (S, bone, C, r) => { const N = 17, q = new THREE.Quaternion(), R = rnd(77); S(bone, C, [r * .80, r * .80, r * .80], { round: 1, n: 6, few: 8 }); for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), d = V(Math.cos(a) * k, y, Math.sin(a) * k), w = r * (.40 + R() * .10); q.setFromUnitVectors(V(0, 1, 0), d); S(bone, C.clone().addScaledVector(d, r * .69), [w, r * .29, w * (.86 + R() * .2)], { q: q.clone(), round: .75, n: 11, few: 8, moss: i % 3 === 1 ? [d.clone().add(V(R() - .5, R() - .5, R() - .5)).toArray(), .80] : null }); } };

const build = () => shape(NAMES, V(-1.4, -.1, -.8), V(1.4, 2.1, .9), (S, A) => {
  const on = (p, q, t) => p.clone().lerp(q, t);
  // body: the dark middle, the belly, two big stones for the chest, the back in one piece
  S('hips', [0, .765, -.01], [.215, .125, .175], { round: .7, part: 5 }); S('spine', [0, 1.02, -.02], [.30, .16, .21], { round: .7 }); S('spine', [0, 1.075, .15], [.155, .110, .085], { round: .5 });
  S('chest', [0, 1.29, -.10], [.44, .25, .23], { round: .6, moss: [[-.7, .5, -1], .80], form: (p) => { p.x *= 1 + p.y * .7; } });
  for (const s of [1, -1]) { S('chest', [s * .205, 1.33, .13], [.235, .205, .175], { round: .5, r: [-10, s * 12, s * 10], form: (p) => { p.x *= 1 + p.y * .5; } }); S('chest', [s * .33, 1.555, -.12], [.165, .130, .165], { round: .6, r: [0, 0, s * -14], moss: s > 0 ? null : [[0, 1, -.5], .55] }); }
  // head: the skull comes down over the eyes, a wide jaw, darkness between them
  S('head', [0, 1.725, .135], [.165, .150, .170], { round: .7, form: (p) => { p.x *= 1 + Math.max(0, p.y) * -.5; } }); S('head', [0, 1.655, .165], [.167, .062, .150], { round: .4, part: 6, line: .4 });
  S('brow', [0, 1.748, .272], [.158, .040, .060], { round: .4, n: 8, form: (p) => { p.y += Math.abs(p.x) * .34 - .022; p.z -= Math.abs(p.x) * .30; } }); S('jaw', [0, 1.548, .200], [.172, .086, .155], { round: .35, form: (p) => { p.x *= 1 + p.y * .7; } });
  for (const [K, s] of [['L', 1], ['R', -1]]) {
    const a = at('arm' + K), e = at('fore' + K), h = at('hand' + K), l = at('leg' + K), k = at('shin' + K), f = at('foot' + K), d = h.clone().sub(e).normalize();
    S('clav' + K, [s * .575, 1.485, -.02], [.255, .235, .255], { r: [0, s * 8, s * -16], round: .55, moss: [[s * .25, 1, -.12], K === 'L' ? .52 : .62] });
    A('arm' + K, on(a, e, .30), on(a, e, .98), .165, .165, { round: .65 }); S('fore' + K, e.clone().add(V(s * .02, -.02, 0)), [.120, .120, .120], { round: 1, dark: .8 });
    A('fore' + K, on(e, h, -.06), on(e, h, 1.02), .215, .225, { round: .5, big: .16, moss: [[s * .55, 1, -.15], .60] });
    A('hand' + K, on(e, h, .97), h.clone().addScaledVector(d, .235), .150, .215, { round: .45, dark: .95 });
    for (const [n, z] of FIN) { const x = at(n + '1' + K), y = at(n + '2' + K); A(n + '1' + K, x.clone().addScaledVector(d, -.045), y.clone().addScaledVector(d, .020), .096, .083, { round: .55, n: 8 }); A(n + '2' + K, y.clone().addScaledVector(d, -.020), y.clone().addScaledVector(d, .165), .088, .078, { round: .6, n: 8 }); }
    { const x = at('t1' + K), y = at('t2' + K), t = y.clone().sub(x).normalize(); A('t1' + K, x.clone().addScaledVector(t, -.07), y.clone().addScaledVector(t, .015), .085, .088, { round: .6 }); A('t2' + K, y.clone().addScaledVector(t, -.02), y.clone().addScaledVector(t, .150), .078, .078, { round: .7 }); }
    A('leg' + K, on(l, k, -.04), on(l, k, .92), .170, .175, { round: .6 }); A('shin' + K, on(k, f, -.24), on(k, f, .86), .155, .165, { round: .55, big: .10, moss: [[s * .2, 1, .55], .66] });
    S('foot' + K, [s * .355, .090, .02], [.160, .090, .165], { round: .5 }); for (const x of [-.100, 0, .100]) S('toe' + K, [s * .358 + x, .062, .185 - Math.abs(x) * .3], [.056, .062, .085], { round: .6, n: 7 });
  }
  ballOf(S, 'ball', at('ball'), BALL);
}, (fill, hull) => {
  // the eyes: one flat, angry shape each, higher at the outside
  const H = NAMES.indexOf('head'); for (const s of [1, -1]) { const i0 = fill.b.length, z = (x) => .364 - x * .36; for (const [x, y, e] of [[.026, 1.655, 0], [.062, 1.630, 0], [.116, 1.640, 0], [.150, 1.712, 0], [.086, 1.690, 0], [.086, 1.662, 1]]) { fill.p.push(s * x, y, z(x)); fill.n.push(0, .5, .86); fill.a.push(e, 1, 1, 4); fill.b.push(H); } for (let i = 0; i < 5; i++) fill.ix.push(i0 + 5, i0 + i, i0 + (i + 1) % 5); }
  // the rope: two thick strands twisted around each other, in a ring around the waist
  const N = 120, M = 14, B = NAMES.indexOf('hips'), T = 9, P = (i, j) => { const u = i / N * PI * 2, v = j / M * PI * 2, k = 1 + .26 * Math.abs(Math.cos(v - u * T)), r = .056 * k, cx = Math.sin(u), cz = Math.cos(u); return V(cx * (.300 + r * Math.cos(v)), .905 + r * Math.sin(v) + Math.sin(u * 2 + 1) * .006, cz * (.232 + r * Math.cos(v)) - .015); }, nor = (i, j) => P(i + .5, j).sub(P(i - .5, j)).cross(P(i, j + .5).sub(P(i, j - .5))).normalize();
  for (const d of [fill, hull]) { const o = d.b.length, q = (a, b) => o + a * (M + 1) + b; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const n = nor(i, j), p = P(i, j); d.p.push(p.x, p.y, p.z); d.n.push(n.x, n.y, n.z); d.a.push(Math.abs(Math.cos(j / M * PI * 2 - i / N * PI * 2 * T)), 1, 1, 2); d.b.push(B); if (i < N && j < M) d.ix.push(q(i, j), q(i + 1, j), q(i, j + 1), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } }
});

// stone in two colours with a hard edge, thin cracks here and there, moss with a darker rim
const FRAG = `
  uniform float glow;
  void main(){
    vec3 n = normalize(vN), r = vR, c; float part = floor(vA.w + .5), t = (dot(n, normalize(light + vec3(-.10, .30, -.10))) * .5 + .5) * mix(.7, 1., vA.y), n1 = ns(r * 9.), n2 = ns(r * 27. + 5.);
    if (part < .5) {
      float s = t + (n1 - .5) * .05; c = mix(${hex('#4a403f')}, ${hex('#5f5250')}, band(s, .20)); c = mix(c, ${hex('#a08a73')}, band(s, .70)); c = mix(c, ${hex('#b19c83')}, band(s + n2 * .10, 1.02) * .7);
      c *= 1. - .10 * band(ns(vec3(r.x * 15. + r.y * 6., r.y * 40., r.z * 15.) + 3.), .84);
      float on = ns(r * 4.3 + 31.) - .58, k = abs(fract(dot(r, vec3(1.3, .9, 1.1)) * 1.9 + ns(r * 6. + 11.) * .75) - .5); k = k / max(fwidth(k), 1e-4) * length(fwidth(r)) * .7; if (on > 0.) c = mix(${hex(INK)}, c, band(k, min(.0055, on * .05)));
      float m = vA.x + (n1 - .5) * .62 + (n2 - .5) * .20; if (vA.x > -5.) { vec3 g = mix(${hex('#56672c')}, ${hex('#8d9c38')}, band(t + (n2 - .5) * .12, .62)); g = mix(g, ${hex('#a3b04a')}, band(t * .5 + n2 * .6, .93)); c = mix(c, c * .55, band(m, -.035)); c = mix(c, mix(${hex('#4b5a28')}, g, band(m, .055)), band(m, 0.)); }
      float j = abs(vA.z); j = j / max(fwidth(vA.z), 1e-5) * length(fwidth(r)) * .7; if (abs(vA.z) < .03) c = mix(${hex(INK)}, c, band(j, .0110));
    }
    else if (part < 2.5) { float s = t + n2 * .06; c = mix(${hex('#7a5232')}, ${hex('#b8874c')}, band(s, .44)); c = mix(c, ${hex('#d9ad6a')}, band(s, .74)); c = mix(${hex(INK)}, c, band(vA.x, .24)); }
    else if (part < 4.5) { c = mix(${hex('#7a0f48')}, ${hex('#d11f7c')}, band(vA.x, .22)); c = mix(c, ${hex('#f060a8')}, band(vA.x, .72)); c = mix(${hex('#2a1c22')}, c, glow); t = .9; }
    else if (part < 5.5) c = mix(${hex('#352f2d')}, ${hex('#4c4541')}, band(t + n1 * .05, .52));
    else { c = ${hex('#1e1917')}; t = .1; }
    gl_FragColor = vec4(finish(c, t), 1.);
  }`;
const LINE = .019; let geo, rockGeo;
const figure = (g, B, n, o) => { const m = figureMats({ B: { value: B }, lo: { value: g.lo }, hi: { value: g.hi }, glow: { value: 1 }, line: { value: LINE } }, n, FRAG); for (const [q, k] of [[g.fill, m.fill], [g.hull, m.hull]]) { const x = new THREE.Mesh(q, k); x.frustumCulled = false; o.add(x); } return m; };

export const SIZE = 1.12;
export class Golem {
  constructor() {
    geo ||= build(); this.rig = new Rig(BODY, false, [1.35, 1.30], [1, 1, 1.12], { r: .15, fore: .13, head: .13, body: .20, leg: .12, hand: .20 }); this.B = this.rig.matrices([]); this.o = new THREE.Group(); this.t = 0; this.turn = 0; this.m = figure(geo, this.B, NAMES.length, this.o);
    this.sh = new Streaks(this.o, 2); this.o.scale.setScalar(SIZE);
  }
  apply(P, dt = 0) {
    const r = this.rig; this.t += dt; for (const n in r.s) r.s[n] = 1; r.apply(P); r.joint('brow'); r.w.brow.copy(r.w.head); const f = AT.face; q0.set(0, .022 * P[f] - .010 * P[f + 1], 0).applyQuaternion(r.w.head); r.p.brow.add(q0); this.m.u.glow.value = 1 - .35 * Math.min(1, P[f]);
    // straight fingers that close side by side, the thumb in front of them
    for (const [i, S, s] of [[0, 'L', 1], [1, 'R', -1]]) { const L = r.L[S], k = P[AT.fist + i] * PI / 180, h = r.w['hand' + S], bend = (n, a, w = L.across) => { r.w[n + S].copy(h).multiply(q1.setFromAxisAngle(w, a)); r.joint(n + S); }; q0.copy(L.palm).applyQuaternion(h).multiplyScalar(-.085 * P[AT.fist + i]); for (const [n] of FIN) { bend(n + '1', 88 * k); r.p[n + '1' + S].add(q0); bend(n + '2', 176 * k); } bend('t1', 62 * k * s, L.hd); bend('t2', 104 * k * s, L.hd); }
    this.roll(P[AT.goo + 1], P[AT.all + 3]); r.matrices(this.B); this.lift(P[AT.goo + 2], P[AT.goo + 3]); const k = clamp(P[AT.goo + 1] * 2 - 1); this.sh.set([[k > .5 ? r.p.ball : r.p.footL, 1.15 + k * .5], [r.p.footR, 1.15 * (1 - k)]], this.o.position.y);
  }
  // the stone in his hands. k: how big, more: bigger than usual
  lift(k, more) {
    if (k < .02) { if (this.rock) this.rock.o.visible = false; return; } const r = this.rig, R = this.rock ||= new Rock(this.o), z = k * (1 + more), o = R.o; o.visible = true;
    o.position.copy(r.p.handL).add(r.p.handR).multiplyScalar(.5); q0.copy(o.position).sub(r.p.chest).normalize(); o.position.addScaledVector(q0, .14 + ROCK * .62 * z).multiplyScalar(r.k); o.position.y = Math.max(ROCK * z * .5, o.position.y); o.scale.setScalar(z); o.rotation.set(.5, .4, .2);
  }
  // rolled up: 0 he stands, 1 he is a ball. It turns as far as it goes over the floor
  roll(g, up) {
    const r = this.rig, O = this.o.parent, face = Math.sign(O?.scale.x || 1), x = this.o.position.x + (O?.position.x || 0); if (this.x0 !== undefined && g > .5) this.turn += (x - this.x0) * face / (BALL * SIZE); this.x0 = x; if (g <= .01) { this.turn = 0; r.s.ball = .001; r.p.ball.copy(r.p.chest); return; }
    const u = clamp((g - .15) / .7), k = u * u * (3 - 2 * u), c = c0.set(0, BALL + up * r.k, 0); for (const n of NAMES) if (n !== 'ball') { r.p[n].lerp(c, k * .96); r.s[n] *= 1 - .62 * k; if (g > .9) r.s[n] = .001; } r.p.ball.copy(g > .15 ? c : r.p.chest); r.s.ball = g > .15 ? .55 + .45 * k : .001;
    ax.set(0, 0, -1).applyQuaternion(q1.copy(this.o.quaternion).invert()); r.w.ball.setFromAxisAngle(ax, this.turn);
  }
}
// one big stone for itself, to throw. o: put it anywhere. r: half as big as it is
export const ROCK = .34;
export class Rock {
  constructor(parent) {
    rockGeo ||= shape(['r'], V(-.5, -.5, -.5), V(.5, .5, .5), (S) => S('r', [0, 0, 0], [ROCK * 1.12, ROCK * .92, ROCK], { round: .55, n: 18, moss: [[-.3, 1, .3], .62] })); this.B = [new THREE.Matrix4()]; this.o = new THREE.Group(); this.m = figure(rockGeo, this.B, 1, this.o); this.o.visible = false; parent.add(this.o);
  }
}
const q0 = V(), c0 = V(), ax = V(), q1 = new THREE.Quaternion();
