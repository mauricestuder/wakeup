// The hand-drawn KRAKATO logo. The first K stands on a frog's foot, slime runs down over the last letters.
import { INK, curve, path, stroke } from './pen.js';
// every letter in a box 100 high: outline, hole, width
const G = {
  K: [[[-2, 5], [27, 0], [28, 37], [55, -4], [88, 3], [51, 46], [90, 97], [55, 102], [29, 63], [28, 99], [1, 102]], null, 86],
  R: [[[-1, 3], [44, -3], [66, 6], [77, 25], [71, 46], [55, 58], [88, 98], [53, 103], [32, 66], [28, 66], [29, 100], [1, 102]], [[28, 22], [42, 20], [50, 30], [43, 42], [28, 43]], 82],
  A: [[[29, 1], [62, -3], [94, 99], [63, 103], [57, 82], [34, 83], [28, 102], [-4, 99]], [[45, 28], [53, 60], [38, 61]], 88],
  T: [[[-3, 2], [82, -3], [84, 25], [55, 26], [56, 100], [26, 103], [27, 28], [-2, 30]], null, 80],
  O: [[[26, 2], [58, -3], [82, 14], [91, 48], [83, 82], [60, 101], [27, 102], [6, 84], [-3, 50], [4, 18]], [[38, 27], [54, 26], [62, 48], [55, 74], [36, 75], [27, 51]], 90],
};
// how each letter stands: turned, up, size
const POSE = [[-5, 2, 1.10], [3, -2, .96], [-2, 5, 1.0], [4, -4, 1.05], [-4, 4, .97], [3, -3, 1.04], [-3, 4, 1.12]];
export const LOOKS = { full: { c: '#d9602f', s: '#a53f24', l: '#f09a52', green: 1 }, floor: { c: '#d9ab90', s: '#cb9a81', l: '#d9ab90', green: 1, pale: 1 }, ink: { c: null, green: 0 } };
// draws it with a pen P, as wide as w, upper left corner at x, y. Gives back the height
export function logo(P, x, y, w, o = {}) {
  const X = P.x, look = LOOKS[o.look || 'full'], word = [...'KRAKATO'], gap = -3, W = word.reduce((n, l, i) => n + G[l][2] * POSE[i][2] + gap, 0) + 14, k = w / W, ink = o.ink || INK, deep = o.deep ?? 9, lw = o.lw ?? 5.2; let at = 6;
  const L = word.map((l, i) => { const X0 = at, [r, up, s] = POSE[i], c = Math.cos(r / 57.3), q = Math.sin(r / 57.3), [a, h, wd] = G[l], T = ([u, v]) => { const m = (u - wd / 2) * s, n = (v - 50) * s; return [x + (X0 + wd * s / 2 + m * c - n * q) * k, y + (66 + up + m * q + n * c) * k]; }; const out = { l, a: a.map(T), h: h && h.map(T), T }; at += wd * s + gap; return out; });
  const poly = (p, d = 0) => path(p.map((q) => [q[0] + d, q[1] + d])), out = (p, wd, d = 0) => { const q = curve([...p, p[0], p[1]].map((z) => [z[0] + d, z[1] + d, 1]), false, 6 * k); return stroke(q, wd, { seed: 5 + Math.round(p[0][0]), a: .5, b: .3, v: .22, end: .04 }); };
  X.save(); X.lineJoin = 'round';
  // the dark block behind the letters
  if (deep) for (const q of L) for (let i = 1; i <= deep; i++) { X.fillStyle = X.strokeStyle = ink; X.lineWidth = lw * 1.3 * k; const p = new Path2D(poly(q.a, i * k * .9)); X.fill(p); X.stroke(p); }
  for (const q of L) {
    const F = new Path2D(poly(q.a) + (q.h ? poly(q.h) : ''));
    X.fillStyle = look.c || o.paper || '#f5eee3'; X.fill(F, 'evenodd'); if (q.h && deep) { X.save(); X.clip(new Path2D(poly(q.h))); X.fillStyle = o.hole || ink; X.fillRect(0, 0, 9e3, 9e3); X.restore(); }
    if (look.s) { X.save(); X.clip(F, 'evenodd'); const big = new Path2D(); big.rect(-100, -100, 2e4, 2e4); big.addPath(new Path2D(poly(q.a.map(([u, v]) => [u - 7 * k, v - 8 * k])))); X.fillStyle = look.s; X.fill(big, 'evenodd');
      if (!look.pale) { X.fillStyle = look.l; for (let i = 0; i < 2; i++) { const a = q.T([8 + i * 9, 12 + i * 3]), b = q.T([9 + i * 9, 30 - i * 8]); X.fill(new Path2D(stroke(curve([a, [(a[0] + b[0]) / 2 - k, (a[1] + b[1]) / 2], b], false, 4), 4.4 * k, { a: .3, b: .2, seed: i }))); }
        X.fillStyle = ink; for (let i = 0; i < 5; i++) { const a = q.T([14 + i * 14, 101 - i * 2]), b = q.T([20 + i * 14, 84 - (i % 3) * 5]); X.fill(new Path2D(stroke([a, [(a[0] + b[0]) / 2 + k, (a[1] + b[1]) / 2], b], 2.0 * k, { a: 1, b: 0, seed: i + 3 }))); } }
      X.restore(); }
    X.fillStyle = ink; X.fill(new Path2D(out(q.a, lw * k) + (q.h ? out(q.h, lw * .8 * k) : '')));
  }
  if (look.green) { foot(X, L[0].T, k, ink, look.pale, lw); slime(X, L, k, ink, look.pale, lw); }
  X.restore(); return 140 * k;
}
const fillS = (X, p, c, s, ink, w, k, sh = 5) => { const q = curve(p, true, 3), F = new Path2D(path(q)); X.fillStyle = c; X.fill(F); X.save(); X.clip(F); const b = new Path2D(); b.rect(-100, -100, 2e4, 2e4); b.addPath(new Path2D(path(q.map(([u, v]) => [u - sh * k, v - sh * k])))); X.fillStyle = s; X.fill(b, 'evenodd'); X.restore(); X.fillStyle = ink; X.fill(new Path2D(stroke(q.concat(q.slice(0, 5)), w, { a: .5, b: .3, v: .25, end: .04 }))); };
function foot(X, T, k, ink, pale, lw) {
  // the long leg of the K ends in a green foot with three toes, with a bandage around the ankle
  const f = [[62, 92], [78, 78], [98, 82], [118, 80], [130, 78], [136, 86], [128, 93], [115, 96], [128, 101], [140, 104], [140, 114], [128, 115], [112, 109], [116, 118], [122, 127], [114, 134], [105, 128], [98, 115], [82, 112], [68, 106]].map(T); fillS(X, f, pale ? '#aebc9d' : '#6fa25a', pale ? '#9fae95' : '#446a64', ink, lw * .9 * k, k, 4);
  const b = [[52, 80, 1], [73, 63, 1], [86, 80, 1], [64, 97, 1]].map((q) => [...T(q), 1]); fillS(X, b, pale ? '#e3d6b8' : '#ebdcb9', pale ? '#cfc0a2' : '#b3a590', ink, lw * .8 * k, k, 4); X.fillStyle = ink; for (const [p, q] of [[[57, 87], [78, 70]], [[60, 92], [82, 75]]]) { const a = T(p), c = T(q); X.fill(new Path2D(stroke([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + k], c], 2.1 * k, { a: .4, b: .3 }))); }
}
function slime(X, L, k, ink, pale, lw) {
  const c = pale ? '#bfc49b' : '#94bd3d', s = pale ? '#afb58f' : '#547842', a = L[4].T, t = L[5].T, o = L[6].T;
  // one long cap of goo over A, T and O with drops of different length
  const p = [a([16, -2]), a([34, -13]), a([60, -14]), t([4, -14]), t([40, -17]), t([78, -14]), o([22, -13]), o([56, -16]), o([84, 0]), o([99, 26]), o([98, 52]), o([94, 74]), o([88, 74]), o([86, 50]), o([80, 32]), o([70, 24]), o([67, 40]), o([61, 46]), o([57, 38]), o([54, 20]), o([36, 16]), o([22, 18]), o([14, 30]), o([8, 24]), t([78, 10]), t([60, 6]), t([50, 9]), t([46, 34]), t([41, 42]), t([36, 34]), t([33, 9]), t([22, 6]), t([10, 5]), a([72, 4]), a([64, 8]), a([57, 14]), a([54, 34]), a([49, 40]), a([44, 32]), a([42, 14]), a([28, 12]), a([20, 20]), a([14, 12])];
  fillS(X, p, c, s, ink, lw * .95 * k, k, 4.5);
  if (!pale) { X.fillStyle = '#e4e6ac'; for (const [T, x, y, l] of [[a, 40, -6, 12], [t, 22, -9, 22], [t, 60, -9, 6], [o, 34, -8, 18], [o, 88, 20, 0]]) { const u = T([x, y]), v = T([x + l, y - 1]); X.fill(new Path2D(l ? stroke(curve([u, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - k], v], false, 3), 4 * k, { a: .5, b: .3 }) : path(curve([[u[0], u[1] - 5 * k], [u[0] + 2.6 * k, u[1]], [u[0], u[1] + 5 * k], [u[0] - 2.6 * k, u[1]]], true, 2)))); } }
  // two loose drops, and his eyes in the hole of the O
  for (const [T, x, y, r] of [[t, 41, 58, 4.4], [o, 92, 88, 4]]) fillS(X, [[0, -1.6], [.9, .1], [.6, .9], [-.6, .9], [-.9, .1]].map(([u, v]) => { const q = T([x + u * r, y + v * r]); return q; }), c, s, ink, lw * .6 * k, k, 1.5);
  if (!pale) { X.fillStyle = '#f0f3c8'; for (const [p1, p2, p3, p4] of [[[33, 44], [43, 53], [42, 60], [34, 53]], [[57, 42], [48, 53], [50, 59], [58, 51]]]) X.fill(new Path2D(path([p1, p2, p3, p4].map(o)))); }
}
