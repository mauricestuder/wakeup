// The pen: draws ink lines that get thicker and thinner, and flat colours with hard shadows, like the hand that drew the two fighters.
// Used for the arenas and the menus. Everything ends up as an outline (SVG path text), so it works on a canvas and in a page.
export const INK = '#1a1613', PAPER = '#f5eee3';
// the same "random" numbers every time
export const rnd = (seed) => { let s = seed * 7919 + 13 | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// a soft curve through the points. A point [x, y, 1] is a corner
export function curve(p, closed = false, step = 7) {
  const n = p.length, out = [], g = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = g(i), b = g(i + 1), z = g(i - 1), c = g(i + 2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.min(60, Math.ceil(L / step)));
    const ta = a[2] || (!closed && i === 0) ? [b[0] - a[0], b[1] - a[1]] : [(b[0] - z[0]) / 2, (b[1] - z[1]) / 2], tb = b[2] || (!closed && i === m - 1) ? [b[0] - a[0], b[1] - a[1]] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2];
    for (const t of [ta, tb]) { const l = Math.hypot(...t) || 1, q = Math.min(1, L * 1.15 / l); t[0] *= q; t[1] *= q; }
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2; out.push([h1 * a[0] + h2 * ta[0] + h3 * b[0] + h4 * tb[0], h1 * a[1] + h2 * ta[1] + h3 * b[1] + h4 * tb[1]]); }
  }
  if (!closed) out.push(p[n - 1].slice(0, 2)); return out;
}
const f1 = (x) => Math.round(x * 10) / 10;
export const path = (p, closed = true) => 'M' + p.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + (closed ? 'Z' : '');
// an ink line along the points (already a curve): the outline of the stroke. w: width, o.a and o.b: how thin the ends are (0 pointed, 1 blunt), o.v: how much the width changes
export function stroke(p, w, o = {}) {
  const n = p.length; if (n < 2) return ''; const R = rnd(o.seed || Math.round(p[0][0] * 3 + p[0][1] * 7 + n)), f0 = R() * 9, f2 = 1.3 + R() * 1.4, v = o.v ?? .32, A = o.a ?? .12, B = o.b ?? .06, end = o.end ?? .22, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = len[n - 1] || 1, l = [], r = [], soft = Math.min(end * T, w * 14) / T;
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], u = len[i] / T, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (q) => 1 - (1 - Math.min(1, q)) ** 2;
    let k = 1 + v * (Math.sin(f0 + u * 6.283 * f2 + Math.sin(len[i] / w / 9)) * .8 + Math.sin(len[i] / w * .41 + f0) * .2); k *= Math.min(1, (A + (1 - A) * e(u / soft)), (B + (1 - B) * e((1 - u) / soft))); const h = w * k / 2; l.push([p[i][0] - dy / d * h, p[i][1] + dx / d * h]); r.push([p[i][0] + dy / d * h, p[i][1] - dx / d * h]);
  }
  return path(l.concat(r.reverse()));
}
// a wide dry brush stroke from a to b (or along points): rough ends, thin gaps where the brush ran dry
export function brush(p, w, o = {}) {
  const R = rnd(o.seed || 3), n = o.n || Math.max(5, Math.round(w / 5)), dry = o.dry ?? .5, c = p.length > 2 ? curve(p, false, 10) : curve([p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]], false, 10); let d = ''; const N = c.length;
  for (let i = 0; i < n; i++) {
    const s = ((i + .5) / n - .5) * w, k = Math.abs((i + .5) / n * 2 - 1), a = R() * (.02 + .05 * dry + k * k * .05), b = 1 - R() * (.03 + .14 * dry + k * k * .06), i0 = Math.floor(a * (N - 1)), i1 = Math.max(i0 + 2, Math.ceil(b * (N - 1))), line = [];
    for (let j = i0; j <= Math.min(N - 1, i1); j++) { const q = c[Math.max(0, j - 1)], z = c[Math.min(N - 1, j + 1)], dx = z[0] - q[0], dy = z[1] - q[1], l = Math.hypot(dx, dy) || 1; line.push([c[j][0] - dy / l * s, c[j][1] + dx / l * s]); }
    if (line.length > 1) d += stroke(line, w / n * (1.35 + R() * .5), { a: .3, b: .1, v: .25, seed: i + 1 + (o.seed || 0) * 31, end: .1 });
  }
  return d;
}

// ---- on a canvas ----
export class Pen {
  constructor(w, h, seed = 1) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.w = w; this.h = h; this.R = rnd(seed); this.ink = INK; this.lw = 4; this.n = seed * 100; this.wob = 1; }
  r(a, b) { return a + this.R() * (b - a); }
  // a point that is a little bit off, like from a hand
  j(p, k = 1) { return p.map((q) => [q[0] + this.r(-k, k), q[1] + this.r(-k, k), q[2]]); }
  fill(p, c) { this.x.fillStyle = c; this.x.fill(new Path2D(typeof p === 'string' ? p : path(p))); return this; }
  line(p, w = this.lw, c = this.ink, o = {}) { const q = o.raw ? p : curve(p, false, 6); this.x.fillStyle = c; this.x.fill(new Path2D(stroke(q, w, { seed: ++this.n, ...o }))); return this; }
  // a closed shape. c: colour, s: colour in the shadow, sd: where the light part is moved to [x, y] (so the shadow stays on the other side), l: highlight, w: line (0: none), ink: its colour, corners: all points are corners
  shape(p, o = {}) {
    if (o.corners) p = p.map((q) => [q[0], q[1], 1]); if (o.jit) p = this.j(p, o.jit); const q = curve(p, true, o.step || 6), P = new Path2D(path(q)), x = this.x;
    if (o.c) { x.fillStyle = o.c; x.fill(P); }
    if (o.s || o.in || o.l) { x.save(); x.clip(P); if (o.s) { const [dx, dy] = o.sd || [-8, -8]; x.fillStyle = o.s; const a = new Path2D(path(q)); const big = new Path2D(); big.rect(-9e3, -9e3, 2e4, 2e4); big.addPath(a, new DOMMatrix([o.sk || 1, 0, 0, o.sk || 1, dx, dy])); x.fill(big, 'evenodd'); } if (o.in) o.in(this, x); x.restore(); }
    const w = o.w ?? this.lw; if (w) { const e = q.concat(q.slice(0, Math.min(q.length, 6))); x.fillStyle = o.ink || this.ink; x.fill(new Path2D(stroke(e, w, { seed: ++this.n, a: .3, b: .1, end: .05, v: o.v }))); } return this;
  }
  box(x, y, w, h, o = {}) { const j = o.jit ?? 1.5; return this.shape(this.j([[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]], j), { ...o, jit: 0 }); }
  oval(x, y, a, b, o = {}) { const n = o.n || 12, t0 = o.rot || 0, p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; p.push([x + u * Math.cos(t0) - v * Math.sin(t0), y + u * Math.sin(t0) + v * Math.cos(t0)]); } return this.shape(p, o); }
  // short lines next to each other for shadow. dir: degrees
  hatch(x, y, w, h, o = {}) { const g = o.g || 12, a = (o.dir ?? 60) / 57.3, l = o.len || 40, X = this.x; for (let i = 0; i < w * h / (g * l); i++) { const u = x + this.R() * w, v = y + this.R() * h, k = l * this.r(.5, 1.2); X.fillStyle = o.c || this.ink; X.fill(new Path2D(stroke([[u, v], [u + Math.cos(a) * k * .5 + 1, v + Math.sin(a) * k * .5], [u + Math.cos(a) * k, v + Math.sin(a) * k]], o.w || 2, { seed: i + 1, a: 0, b: 0, end: .4 }))); } return this; }
  // spots of a second tone with hard rough edges, for old walls and floors
  spots(x, y, w, h, n, c, size = 40, flat = .4) { for (let i = 0; i < n; i++) { const u = x + this.R() * w, v = y + this.R() * h, r = size * this.r(.3, 1), p = []; for (let k = 0; k < 9; k++) { const t = k / 9 * 6.283, q = r * this.r(.55, 1.1); p.push([u + Math.cos(t) * q, v + Math.sin(t) * q * flat]); } this.fill(curve(p, true, 5), c); } return this; }
}
// mixes two colours, k from 0 to 1
export const blend = (a, b, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); };
