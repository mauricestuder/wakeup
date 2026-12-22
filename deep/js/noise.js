// Small seeded random generator and 3D gradient noise (optionally tiling, for textures).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const P = new Uint8Array(512);
{
  const r = rng(77), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const grad = (h, x, y, z) => {
  h &= 15;
  const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
};
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// per: the noise repeats after this many units (a power of two up to 256)
export function noise3(x, y, z = 0, per = 256) {
  const m = per - 1, fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const X = fx & m, Y = fy & m, Z = fz & m, X1 = (X + 1) & m, Y1 = (Y + 1) & m, Z1 = (Z + 1) & m;
  x -= fx; y -= fy; z -= fz;
  const u = fade(x), v = fade(y), w = fade(z);
  const h = (a, b, c) => P[P[P[a] + b] + c];
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(grad(h(X, Y, Z), x, y, z), grad(h(X1, Y, Z), x - 1, y, z), u),
      l(grad(h(X, Y1, Z), x, y - 1, z), grad(h(X1, Y1, Z), x - 1, y - 1, z), u), v),
    l(l(grad(h(X, Y, Z1), x, y, z - 1), grad(h(X1, Y, Z1), x - 1, y, z - 1), u),
      l(grad(h(X, Y1, Z1), x, y - 1, z - 1), grad(h(X1, Y1, Z1), x - 1, y - 1, z - 1), u), v), w);
}
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
