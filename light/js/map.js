// The shape of the shore, and where things are. No Three.js in here, so test/sim.mjs can use it too.
// x = east, z = south (the sea), y = up, metres. The sea level is 0.
import { noise3, rng, clamp, lerp, smooth } from './noise.js';
export const SIZE = { x0: -256, x1: 256, z0: -256, z1: 128 };
export const HOME = { x: 0, z: 0, wall: 4.9, out: 5.65, door: .75 };       // the door looks south
export const ROAD = { x: 165, z: -92, end: -146 };
export const roadX = (z) => ROAD.x + 6 * Math.sin((z + 80) * .05);
export const POSTS = [{ id: 'p0', x: -46, z: 15 }, { id: 'p1', x: -108, z: 12 }, { id: 'p2', x: 50, z: 12 }, { id: 'p3', x: 112, z: 2 }, { id: 'p4', x: 158, z: -48 }, { id: 'p5', x: -62, z: -42 }];
// name, x, z, turn, flat radius
export const PLACES = {
  bow: { x: -170, z: 24, r: .5, flat: 0 }, stern: { x: -158, z: 40, r: .9, flat: 0 }, rowboat: { x: -62, z: 38, r: .7, flat: 0 },
  jetty: { x: 82, z: 44, r: 0, flat: 0 }, hut: { x: 150, z: 8, r: -.5, flat: 5 }, shed: { x: -100, z: -46, r: .35, flat: 4 }, seat: { x: -14, z: -78, r: 2.9, flat: 3 },
};
const flats = [];
const coast = (x) => 50 + 9 * noise3(x * .017, 3.3) + 3 * noise3(x * .06, 7.1);
function raw(x, z) {
  const s = coast(x) - z; let h;
  if (s < 0) h = Math.max(-5, s * .085);
  else h = 1.7 * smooth(0, 26, s) + smooth(8, 45, s) * (.7 + 1.5 * noise3(x * .03, z * .03, 1.5) + .5 * noise3(x * .09, z * .09, 4)) + .05;
  const d = Math.hypot(x, z); h = lerp(h, 5.2, 1 - smooth(11, 44, d));
  const rock = 3 * noise3(x * .05, z * .05, 9) + 1.4 * noise3(x * .16, z * .16, 2);
  const cl = (n) => (n > 0 ? Math.min(n * 1.6, 24) + rock * smooth(0, 6, n) : 0);
  h += Math.max(cl(-99 + 12 * noise3(x * .02, 5.5) - z), cl(-208 + 7 * noise3(z * .03, 8) - x), cl(x - 210 + 7 * noise3(z * .03, 2)));
  if (z < -62) { const w = z < -150 ? 34 : 0, k = (1 - smooth(5 + w, 13 + w * 1.2, Math.abs(x - roadX(z)))) * smooth(-62, -86, z); h = lerp(h, z < -90 ? -.38 + .1 * noise3(x * .2, z * .2) : lerp(1.2, -.38, smooth(-70, -92, z)), k); }
  return h;
}
for (const k in PLACES) { const p = PLACES[k]; if (p.flat) flats.push({ ...p, h: Math.max(raw(p.x, p.z), .9) }); }
export function height(x, z) {
  let h = raw(x, z);
  for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.flat + 6) h = lerp(f.h, h, smooth(f.flat, f.flat + 6, d)); }
  return h;
}
export const steep = (x, z) => Math.hypot(height(x + .7, z) - height(x - .7, z), height(x, z + .7) - height(x, z - .7)) / 1.4;
export const inShore = (z) => 1 - smooth(-84, -100, z);

// materials that lie around: kind, centre, radius, how many. They come back after two trips.
const DEPOSITS = [
  ['wood', -34, 32, 22, 4], ['wood', 30, 34, 22, 4], ['scrap', 26, -26, 20, 4], ['scrap', -26, -22, 18, 4], ['oil', 14, 30, 14, 1], ['oil', -48, -14, 14, 1],
  ['wood', -92, 30, 24, 6], ['scrap', -160, 24, 20, 9], ['wood', -150, 16, 22, 5], ['oil', -166, 14, 14, 2], ['rope', -146, 30, 16, 2],
  ['rope', 80, 32, 14, 3], ['oil', 62, 26, 16, 2], ['rope', 150, 16, 14, 2], ['oil', 146, -4, 12, 2], ['scrap', 116, 20, 20, 5], ['wood', 178, 26, 18, 4],
  ['scrap', -100, -42, 15, 4], ['oil', -106, -52, 12, 2], ['wood', -58, -66, 20, 3], ['rope', -134, -22, 16, 3], ['wood', 98, -54, 22, 5], ['scrap', 158, -52, 16, 5],
  ['oil', 34, -68, 14, 2], ['scrap', -8, -66, 16, 3], ['rope', 60, -44, 16, 2],
];
export const CRATES = [
  { id: 'c0', x: -152.5, z: 34, got: { scrap: 3, rope: 2 } }, { id: 'c1', x: -174, z: 12, got: { oil: 2, scrap: 2 } }, { id: 'c2', x: -99.2, z: -46.8, got: { rope: 3, oil: 2 } },
  { id: 'c3', x: 88, z: 35, got: { rope: 2, wood: 3 } }, { id: 'c4', x: 192, z: 2, got: { scrap: 4 } }, { id: 'c5', x: 8, z: -84, got: { wood: 3, oil: 1 } }, { id: 'c6', x: -186, z: -34, got: { scrap: 3, oil: 2 } }, { id: 'c7', x: 186, z: -66, got: { rope: 2, scrap: 2 } },
];
export const NODES = [];
{
  const r = rng(41); const busy = [...Object.values(PLACES).map((p) => [p.x, p.z, p.flat ? 3.6 : 3]), ...POSTS.map((p) => [p.x, p.z, 1]), ...CRATES.map((p) => [p.x, p.z, 1.5]), [0, 0, 9]];
  DEPOSITS.forEach(([k, X, Z, R, n], di) => {
    let c = 0;
    for (let i = 0; i < 900 && c < n; i++) {
      const a = r() * 6.283, d = R * Math.sqrt(r()), x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d, h = height(x, z);
      if (h < .22 || steep(x, z) > .55 || busy.some((b) => Math.hypot(b[0] - x, b[1] - z) < b[2])) continue;
      busy.push([x, z, 3]); NODES.push({ id: `n${di}_${c++}`, k, x, z, y: h, a: r() * 6.283 });
    }
  });
}
export { clamp };
