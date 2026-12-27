// Drawn effects: ink stars on hits, dust, drops of slime, lines behind fast arms and legs. Every picture lives only a moment, like in a comic.
import * as THREE from 'three';
import { Pen, curve, rnd, stroke } from './pen.js';
import { DUO, tex } from './stage.js';
import { blowBox, blowOf } from './sim.js';
import { LIMB } from './data.js';
import { world } from './ink.js';
import { ROCK, Rock } from './golem.js';
const SELF = { d: { wide: .3 } }, INK = '#1a1613', CREAM = '#fff6df';
export const shader = (map, o = {}) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, k: { value: 1 }, ...DUO }, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: !!o.depth, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float k, duo; varying vec2 v; void main(){ vec4 c = texture2D(map, v); if (c.a < .01) discard; if (duo > .5) c.rgb = (dot(c.rgb, vec3(.3, .59, .11)) > c.a * .30 ? vec3(1., .965, .875) : vec3(.10, .086, .075)) * c.a; gl_FragColor = c * k; }' });
export const pic = (w, h, seed, f) => { const P = new Pen(w, h, seed); f(P, P.x, P.R); return tex(P); };
// a star with long and short points
const spikes = (R, n, a, b, long) => Array.from({ length: n * 2 }, (_, i) => { const t = i / (n * 2) * 6.283 + (R() - .5) * .16, r = i % 2 ? b * (.85 + R() * .3) : a * (R() < .34 ? long : .72 + R() * .3); return [256 + Math.cos(t) * r, 256 + Math.sin(t) * r, 1]; });
const pathOf = (p) => { const q = new Path2D(); p.forEach((a, i) => (i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1]))); q.closePath(); return q; };
function star(P, c1, c2, n) { const X = P.x, R = P.R, S = spikes(R, n, 178, 92, 1.34), sm = (k) => S.map(([x, y]) => [256 + (x - 256) * k, 256 + (y - 256) * k]); X.lineJoin = 'miter'; X.fillStyle = X.strokeStyle = INK; X.lineWidth = 22; X.fill(pathOf(S)); X.stroke(pathOf(S)); X.fillStyle = c1; X.fill(pathOf(sm(.98))); X.fillStyle = c2; X.fill(pathOf(sm(.70))); X.fillStyle = CREAM; X.fill(pathOf(sm(.44))); }
function rays(P, n, a, b, w, c = INK) { for (let i = 0; i < n; i++) { const t = i / n * 6.283 + P.r(-.1, .1), r0 = a * P.r(.9, 1.15), r1 = b * P.r(.75, 1.1), p = (r) => [256 + Math.cos(t) * r, 256 + Math.sin(t) * r]; const k = w * P.r(.28, .56), nx = -Math.sin(t) * k, ny = Math.cos(t) * k, A = p(r0), M = p(r0 + (r1 - r0) * .22), B = p(r1); P.x.fillStyle = c; P.x.fill(pathOf([A, [M[0] + nx, M[1] + ny], B, [M[0] - nx, M[1] - ny]])); } }
// a small cloud: round lobes that meet in sharp corners
const puff = (P, k, c, s, w) => {
  const n = 8, C = [], q = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n * 6.283, r = 118 * k * P.r(.88, 1.1); C.push([256 + Math.cos(t) * r * 1.45, 300 + Math.sin(t) * r * .72, 1]); }
  for (let i = 0; i < n; i++) { const A = C[i], B = C[(i + 1) % n], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = mx - 256, dy = my - 300, l = Math.hypot(dx, dy) || 1, d = Math.hypot(A[0] - B[0], A[1] - B[1]) * .44, ex = (B[0] - A[0]) * .44, ey = (B[1] - A[1]) * .44, nx = dx / l, ny = dy / l; q.push(A, [mx - ex + nx * d * .66, my - ey + ny * d * .66], [mx + nx * d, my + ny * d], [mx + ex + nx * d * .66, my + ey + ny * d * .66]); }
  P.shape(q, { c, s, sd: [-22, -34], w });
};
// a wave of slime, rolling to the right. n: which of the two pictures
const wave = (P, n) => {
  const c = '#8bb23a', s = '#547842', hi = '#d6e58a', q = n ? 10 : 0, X = P.x;
  P.shape([[20, 366, 1], [60, 330 - q], [120, 306], [178, 252 + q], [224, 168], [292, 96 - q], [372, 74], [440, 100 + q], [474, 152], [452, 146], [462, 186 - q], [424, 168], [418, 202], [386, 192], [372, 226 + q], [388, 280], [430, 326], [486, 366, 1]], { c, s, sd: [-26, -20], w: 15 });
  for (const [p, w] of [[[[96, 340], [190, 296 - q], [258, 214], [318, 140], [378, 114]], 11], [[[190, 350], [268, 300], [306, 236 + q], [340, 184]], 8], [[[300, 352], [340, 330], [356, 296]], 7]]) P.line(p, w, hi, { a: 0, b: 0, end: .5 });
  for (const [x, y, r] of [[490 - q, 128, 13], [482, 222 + q, 11], [444, 52 - q, 12], [342, 40 + q, 9], [150, 232 - q, 9]]) P.oval(x, y, r, r * 1.15, { c, s, sd: [-5, -4], w: 7 }); X.fillStyle = hi; for (const [x, y, r] of [[232, 316, 9], [150, 336, 6], [398, 128, 7]]) { X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); }
};
// a chip of stone with a mossy side
const chip = (P, n) => { const p = Array.from({ length: 6 }, (_, i) => { const t = i / 6 * 6.283 + P.r(-.25, .25), r = P.r(34, 50); return [64 + Math.cos(t) * r, 64 + Math.sin(t) * r * .82, 1]; }); P.shape(p, { c: n ? '#8f9a5c' : '#a39a86', s: n ? '#5d6b42' : '#6f675b', sd: [-12, -10], w: 10 }); };
// the floor breaks open: cracks that run away from one point, seen flat from the side
const broken = (P) => { const X = P.x; for (let i = 0; i < 13; i++) { const t = -3.1416 + i / 12 * 3.1416 + P.r(-.1, .1), L = 235 * P.r(.6, 1), q = [[256, 70]]; for (let k = 1; k < 5; k++) q.push([256 + Math.cos(t + P.r(-.22, .22)) * L * k / 4, 70 - Math.sin(t + P.r(-.22, .22)) * L * k / 4 * .24]); P.line(q, P.r(5, 10), INK, { a: 1, b: 0, end: .2 }); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = 256 + s * (26 + i * 44 + P.r(-8, 8)), h = 46 - i * 9; P.shape([[x - s * 16, 74, 1], [x - s * 2, 74 - h, 1], [x + s * 24, 74 - h * .72, 1], [x + s * 30, 76, 1]], { c: '#c8b99c', s: '#8c7f6c', sd: [-8, -8], w: 8 }); } X.globalAlpha = 1; };
// behind a fighter whose super move begins: the arena turns to ink, and bright rays come from them
const NIGHT = `uniform vec2 at; uniform float open, t, duo; uniform vec3 c1, c2; varying vec2 p;
  float h(float n){ return fract(sin(n * 91.7) * 437.5); }
  void main(){ if (open <= 0. || duo > .5) discard; vec2 d = p - at; float r = length(d * vec2(1., 1.15)), a = atan(d.y, d.x) / 6.2832 + .5, n = 46., i = floor(a * n), u = fract(a * n) - .5, s = h(i);
    float edge = open * 9. * (.86 + .14 * h(i * 3.1)); if (r > edge) discard;
    float from = 1.5 + s * 1.5 - t * 1.4, w = .10 + .36 * h(i + 5.), k = step(from, r) * step(abs(u), w * smoothstep(from, from + 1.6, r)); vec3 ink = vec3(.10, .086, .075), c = mix(ink, h(i * 1.7) > .45 ? c1 : c2, k);
    if (r > edge - .16) c = vec3(1., .965, .875); gl_FragColor = vec4(c, 1.); }`;
export class FX {
  constructor(scene) {
    this.o = new THREE.Group(); scene.add(this.o); this.R = rnd(77); const T = this.T = {
      hitQ: [1, 2, 3].map((s) => pic(512, 512, s, (P) => star(P, '#d9602f', '#f5bf33', 9 + s))), hitG: [4, 5, 6].map((s) => pic(512, 512, s, (P) => star(P, '#5f8f3a', '#cfe07a', 9 + s % 3))), hitR: [31, 32, 33].map((s) => pic(512, 512, s, (P) => star(P, '#8d8474', '#e6d9b8', 9 + s % 3))), chip: [34, 35, 36].map((s) => pic(128, 128, s, (P) => chip(P, s % 2))),
      rays: [7, 8].map((s) => pic(512, 512, s, (P) => rays(P, 15, 130, 250, 17))), small: [9, 10].map((s) => pic(512, 512, s, (P) => { rays(P, 9, 60, 200, 26); rays(P, 9, 66, 180, 13, CREAM); })),
      block: [11].map((s) => pic(512, 512, s, (P) => { for (const [r, w] of [[120, 34], [175, 26], [226, 18]]) { const p = []; for (let i = 0; i <= 12; i++) { const t = -1.05 + i / 12 * 2.1; p.push([120 + Math.cos(t) * r, 256 + Math.sin(t) * r]); } P.x.fillStyle = INK; P.x.fill(new Path2D(stroke(curve(p), w, { a: 0, b: 0, end: .5 }))); P.x.fillStyle = '#dfe7ea'; P.x.fill(new Path2D(stroke(curve(p.slice(2, -2)), w * .5, { a: 0, b: 0, end: .5 }))); } })),
      dust: [[.72, 1], [.9, 1], [1, 0]].map(([k, f], i) => pic(512, 512, 12 + i, (P) => puff(P, k, f ? '#efe4cf' : null, f ? '#cdbda6' : null, f ? 12 : 9))),
      drop: [15, 16].map((s) => pic(128, 128, s, (P) => P.shape([[64, 14, 1], [88, 60], [90, 86], [64, 108], [38, 86], [40, 60]], { c: '#8bb23a', s: '#547842', sd: [-14, -8], w: 9 }))), sweat: [17].map((s) => pic(128, 128, s, (P) => P.shape([[64, 20, 1], [84, 62], [84, 84], [64, 102], [44, 84], [44, 62]], { c: '#cfe3e4', s: '#8fb0b6', sd: [-12, -8], w: 9 }))),
      line: [18, 19].map((s) => pic(512, 256, s, (P) => { for (let i = 0; i < 7; i++) { const y = 26 + i * 34 + P.r(-8, 8), a = P.r(0, 160), b = P.r(300, 510); P.line([[a, y], [(a + b) / 2, y + P.r(-4, 4)], [b, y]], P.r(7, 14), INK, { a: 0, b: 0, end: .5 }); } })), };
    const geo = new THREE.PlaneGeometry(1, 1); this.pool = Array.from({ length: 70 }, (_, i) => { const m = new THREE.Mesh(geo, shader(T.rays[0])); m.visible = false; m.renderOrder = 60 + i * .01; this.o.add(m); return { m, t: 0, life: 0 }; }); this.n = 0; this.words = [];
    T.wave = [0, 1].map((n) => pic(512, 384, 21, (P) => wave(P, n))); T.broken = pic(512, 140, 37, broken); this.waves = [0, 1].map(() => { const m = new THREE.Mesh(geo, shader(T.wave[0])); m.visible = false; m.renderOrder = 59; this.o.add(m); return m; });
    const C = (c) => ({ value: new THREE.Color(c) }); this.night = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), new THREE.ShaderMaterial({ uniforms: { at: { value: new THREE.Vector2() }, open: { value: 0 }, t: { value: 0 }, c1: C('#d9602f'), c2: C('#f2bf4b'), duo: DUO.duo }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: NIGHT })); this.night.position.z = -1.6; this.night.renderOrder = -1; this.night.visible = false; this.night.frustumCulled = false; this.o.add(this.night); this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.trails = [new Trail(this.o), new Trail(this.o)]; this.rock = new Rock(this.o);
  }
  // o: size, life, grow, turn, vx, vy, g (falls), frames, flip
  add(map, x, y, o = {}) { const q = this.pool[this.n = (this.n + 1) % this.pool.length], a = Array.isArray(map) ? map : [map]; Object.assign(q, { t: -(o.wait || 0), life: o.life || .2, map: a, x, y, size: o.size || 1, grow: o.grow ?? .25, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, spin: o.spin || 0, r: o.turn ?? this.R() * 6.283, sx: o.flip ? -1 : 1, z: o.z ?? .9, anim: o.anim, wide: o.wide || 1, flat: 0, along: o.along }); q.m.material.uniforms.map.value = a[0]; q.m.material.depthTest = !!o.depth; q.m.visible = false; return q; }
  one(list) { return list[Math.floor(this.R() * list.length)]; }
  hit(e, dir, who) {
    const slime = who === 1, stone = who === 2;
    const w = e.w, s = [0, .56, .74, .94][w] * (e.counter ? 1.2 : 1); if (w > 1) this.add(this.one([this.T.hitQ, this.T.hitG, this.T.hitR][who]), e.x, e.y, { size: s * 1.15, life: .17 + w * .03, grow: .35 }); this.add(this.one(w > 1 ? this.T.rays : this.T.small), e.x, e.y, { size: s * (w > 1 ? 1.65 : 1.25), life: .2 + w * .03, grow: .5, wait: w > 1 ? .05 : 0 });
    const n = [0, 3, 6, 10][w]; for (let i = 0; i < n; i++) { const a = -.4 + this.R() * 1.7, v = (1.8 + this.R() * 2.6) * (.6 + w * .22); this.add(slime ? this.T.drop : stone ? this.one(this.T.chip) : this.T.sweat, e.x, e.y, { size: (who ? .10 + this.R() * .15 : .08 + this.R() * .08), life: .45 + this.R() * .3, grow: 0, vx: dir * Math.cos(a) * v, vy: Math.sin(a) * v, g: 9, along: stone ? 0 : 1 }); }
  }
  chips(x, y, n, dir = 0, k = 1) { for (let i = 0; i < n; i++) { const a = dir ? -.5 + this.R() * 1.9 : .25 + this.R() * 2.6, v = (1.6 + this.R() * 3.2) * k; this.add(this.one(this.T.chip), x + (this.R() - .5) * .3, y + (this.R() - .5) * .2, { size: (.10 + this.R() * .20) * k, life: .5 + this.R() * .4, grow: 0, vx: (dir || 1) * Math.cos(a) * v, vy: Math.sin(a) * v, g: 10 }); } }
  // the thrown stone breaks. dir: where it was flying to
  shatter(x, y, dir) { this.rock.o.visible = false; this.add(this.T.dust, x, y, { size: 1, life: .34, grow: .6, turn: 0, anim: 1 }); this.chips(x, y, 9, dir); this.chips(x, y, 4, -dir, .7); }
  // a stone is torn out of the floor in front of him
  tear(x, dir) { for (const t of [.12, .30]) this.add(this.T.dust, x + dir * .6, .08, { size: .8, life: .34, grow: .7, turn: 0, anim: 1, z: .5, wait: t }); this.chips(x + dir * .6, .1, 6, 0, .8); }
  // both fists break the floor
  quake(x) { this.add(this.T.broken, x, .02, { size: 3.4, life: 1.1, grow: .06, turn: 0, z: .55 }).flat = .27; this.chips(x, .15, 14, 0, 1.4); this.dust(x, 1.9); this.dust(x, 1.2); }
  block(e, dir) { this.add(this.T.block[0], e.x + dir * .05, e.y, { size: .55 + e.w * .16, life: .17, grow: .3, turn: 0, flip: dir > 0 }); }
  dust(x, k = 1, dir = 0) { for (const s of dir ? [dir] : [-1, 1]) this.add(this.T.dust, x + s * .2 * k, .06, { size: .5 * k, life: .32, grow: .7, turn: 0, vx: s * .9 * k, flip: s < 0, anim: 1, z: .5 }); }
  speed(x, y, dir) { this.add(this.one(this.T.line), x, y, { size: 1.5, wide: 1, life: .16, grow: .1, turn: 0, flip: dir < 0, z: -.7, depth: 1 }).m.scale.y = .5; }
  // a super move begins: x, y is the middle of the rays
  begin(x, y, who, len) { const slime = who === 1, bit = who ? 1 : 0; this.dark(x, y, who, len); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + this.R(), r = 1.5 + this.R() * .4; this.add(slime ? this.T.drop : who === 2 ? this.one(this.T.chip) : this.T.small, x + Math.cos(a) * r, y + Math.sin(a) * r * .9, { size: bit ? .22 : .32, life: .34, grow: -.5, vx: -Math.cos(a) * 3.4, vy: -Math.sin(a) * 3.1, wait: i * .012, along: slime ? 1 : 0 }); } }
  // only the rays
  dark(x, y, who, len) { const u = this.night.material.uniforms; u.at.value.set(x, y); u.c1.value.set(['#b5452f', '#547842', '#8e2f58'][+who]); u.c2.value.set(['#f2a33c', '#a4c745', '#ee8fb4'][+who]); this.nt = 0; this.nl = len; this.night.visible = true; }
  // the wave of the slime. x: its front, h: how high (0 to 1)
  roll(i, x, h, dir) { const m = this.waves[i]; m.visible = h > .02; if (!m.visible) return; m.material.uniforms.map.value = this.T.wave[this.calm ? 0 : Math.floor(world.time.value * 11) % 2]; const w = 1.5, k = .84 * h; m.scale.set(w * dir * (1.12 - .12 * h), k, 1); m.position.set(x - dir * w * .44, k * .46 - .03, .75); }
  update(dt) {
    if (this.night.visible) { this.nt += dt; const u = this.night.material.uniforms, a = this.nt / .12, b = (this.nl - this.nt) / .13; u.open.value = Math.min(1, a, b); u.t.value = this.calm ? 0 : this.nt; if (b <= 0) this.night.visible = false; }
    for (const q of this.pool) { if (q.life <= 0) continue; q.t += dt; const u = q.t / q.life; if (u < 0) continue; if (u >= 1) { q.life = 0; q.m.visible = false; continue; } q.m.visible = true; q.x += q.vx * dt; q.vy -= q.g * dt; q.y += q.vy * dt; if (q.g && q.y < .03) { q.y = .03; q.vx = q.vy = 0; } q.vx *= 1 - 2 * dt; const s = q.size * (1 + q.grow * (1 - (1 - u) ** 3)); if (q.anim) q.m.material.uniforms.map.value = q.map[Math.min(q.map.length - 1, Math.floor(u * q.map.length))]; q.m.position.set(q.x, q.y, q.z); const shrink = q.g ? 1 - u * .5 : 1; q.m.scale.set(s * q.sx * shrink, s * shrink * (q.flat || 1), 1); q.m.rotation.z = q.along ? Math.atan2(q.vy, q.vx || .001) - 1.571 : q.r; }
  }
  clear() { this.night.visible = this.rock.o.visible = false; for (const m of this.waves) m.visible = false; for (const q of this.pool) { q.life = 0; q.m.visible = false; } for (const t of this.trails) t.p.length = 0; }
  // the stone of the golem flies: where the fight says that it hits
  stone(F, p) {
    const o = this.rock.o, b = p.st === 'attack' ? blowOf(p) : null, t = b?.run ? p.t - b.s : -1, s = b?.run && blowBox(p, SELF); o.visible = !!s && t >= 0 && t < b.a && !s.done; if (!o.visible) return;
    o.position.set(p.x + p.face * (Math.min(b.far, b.from + b.run * t) - b.tail / 2), Math.max(ROCK, (s.y0 + s.y1) / 2), .1); o.rotation.set(.3, .4, -p.face * t * .16);
    if (t % 6 < 1 && t !== this.rt) { this.rt = t; this.add(this.T.dust, o.position.x - p.face * .35, o.position.y, { size: .45, life: .3, grow: .5, turn: 0, anim: 1, z: -.2, depth: 1 }); }
  }
  // the line that a fast fist or foot leaves in the air
  follow(i, F, p) {
    if (F.kind === 2) this.stone(F, p); { const b = p.st === 'attack' ? blowOf(p) : null, t = b?.run && F.kind === 1 ? p.t - b.s : -9; if (t >= -1 && t < b.a + 12) this.roll(i, p.x + p.face * Math.min(b.far, b.from + b.run * Math.max(0, t)), t < 3 ? (t + 2) / 5 : t < b.a ? 1 : 1 - (t - b.a) / 12, p.face); else this.waves[i].visible = false; }
    const b = blowOf(p), id = b && LIMB[F.who][b.act], T = this.trails[i]; let on = false; if (b && id && !['tongue', 'none', 'ball', 'rock'].includes(id) && !b.grab && !b.run && (p.st === 'attack' || p.st === 'airhit')) { const t = p.t < b.s ? p.t / b.s - 1 : p.t < b.s + b.a ? (p.t - b.s) / b.a : 1 + (p.t - b.s - b.a) / Math.max(1, b.r); on = t > -.4 && t < .9 && b.w > 1; if (on) { const a = F.at(id.startsWith('foot') ? 'toe' + id.slice(-1) : id, T.a), c = F.at('chest', T.c); T.push(a, c, b.w); } } if (!on) T.fade(); T.draw(); }
}
class Trail {
  constructor(o) {
    const n = this.n = 14, g = this.g = new THREE.BufferGeometry(), ix = [], uv = []; this.v = new Float32Array((n + 1) * 6); for (let i = 0; i <= n; i++) { uv.push(i / n, 0, i / n, 1); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, ...DUO }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float k, duo; uniform vec3 duoC; varying vec2 v;
      void main(){ float u = v.x, e = v.y - .5, env = .5 * pow(u, 1.25) * smoothstep(1.02, .82, u); if (abs(e) > env || u < .05) discard; float q = e / max(env, .004), f = fwidth(q) + .02, w = .16 * smoothstep(.05, .5, u) * smoothstep(1., .8, u), ink = 0.;
        for (int i = 0; i < 4; i++) { float l = float(i) * .58 - .87, s = i == 0 ? .10 : i == 1 ? .34 : i == 2 ? .22 : .46; if (u > s) ink = max(ink, 1. - smoothstep(w * smoothstep(s, s + .3, u) - f * .5, w * smoothstep(s, s + .3, u) + f * .5, abs(q - l))); }
        gl_FragColor = vec4(mix(mix(vec3(1., .965, .875), vec3(.10, .086, .075), ink), duoC, duo), max(ink, .62 * smoothstep(.05, .5, u))); }` })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 30; o.add(this.m); this.p = []; this.a = new THREE.Vector3(); this.c = new THREE.Vector3();
  }
  push(a, c, w) { this.w = w; const l = this.p[this.p.length - 1]; if (l && Math.hypot(l[0] - a.x, l[1] - a.y) < .02) return; this.p.push([a.x, a.y, c.x, c.y, a.z - .14]); if (this.p.length > 9) this.p.shift(); }
  fade() { this.p.shift(); if (this.p.length) this.p.shift(); }
  draw() {
    const P = this.p, n = this.n; this.m.visible = P.length > 2; if (!this.m.visible) return; const v = this.v, L = P.length - 1, W = .07 + this.w * .045, at = [];
    for (let i = 0; i <= n; i++) { const u = i / n * L, j = Math.min(L - 1, Math.floor(u)), t = u - j, z = P[Math.max(0, j - 1)], a = P[j], b = P[j + 1], c = P[Math.min(L, j + 2)], cr = (k) => .5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t); at.push([cr(0), cr(1)]); }
    // the outer edge is the side away from the body
    let side = 0; const mid = at[n >> 1], C = P[L]; { const A = at[(n >> 1) - 1], B = at[(n >> 1) + 1], nx = -(B[1] - A[1]), ny = B[0] - A[0]; side = nx * (mid[0] - C[2]) + ny * (mid[1] - C[3]) < 0 ? -1 : 1; }
    for (let i = 0; i <= n; i++) { const A = at[Math.max(0, i - 1)], B = at[Math.min(n, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, w = W * side, nx = -dy / d * w, ny = dx / d * w, [x, y] = at[i]; v.set([x - nx, y - ny, C[4], x + nx * .8, y + ny * .8, C[4]], i * 6); }
    this.g.attributes.position.needsUpdate = true; this.m.material.uniforms.k.value = Math.min(1, P.length / 8);
  }
}
