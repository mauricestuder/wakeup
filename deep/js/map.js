// The shape of the sea, seen from the side: x to the right, y up (surface = 0), z towards the camera.
// density(x, y, z) > 0 is water, < 0 is rock, and its size is roughly the distance to the wall.
import { noise3, clamp, smooth } from './noise.js';

export const W = { x0: -14, x1: 372, y0: -308, y1: 6, z0: -38, z1: 8 };
export const M = 3;                       // one unit is shown as 3 m of depth

export const HOME = { x: 48, y: -26 };    // floor height at the two base sites
export const OUTPOST = { x: 124, y: -183 };
export const WRECK = { x: 226, y: -80.5 };
export const STATION = { x: 232, y: -184 };

// open sea: the sea floor from left to right
const FLOOR = [[-14, 20], [-3, 8], [1, -4], [5, -16], [9, -25], [13, -26], [92, -26], [100, -28.5], [116, -30], [130, -37], [148, -50], [168, -54], [186, -70],
  [204, -80], [250, -80.5], [262, -92], [288, -102], [318, -108], [342, -106], [350, -92], [354, -60], [360, -10], [364, 14], [372, 30]];
// caves: chains of [x, y, radius]; floor = everything below is filled up
const CAVES = [
  { p: [[322, -100, 8], [336, -120, 8], [318, -140, 10]] },                                             // the way down
  { p: [[312, -146, 15], [270, -156, 23], [225, -160, 27], [180, -158, 30], [135, -160, 26], [98, -164, 21]], floor: -183, big: 1 },   // midnight hollow
  { p: [[82, -168, 12], [62, -196, 11], [60, -222, 10], [76, -248, 12], [104, -264, 13]] },                              // down into the trench
  { p: [[96, -262, 17], [150, -266, 23], [200, -268, 26], [250, -266, 23], [288, -260, 17]], floor: -289, big: 1 },   // trench
  { p: [[107, -26, 5], [111, -60, 5], [100, -100, 5.2], [106, -140, 6]] },                              // shortcut (blocked)
  { p: [[107, -34, 5.2], [96, -41, 5.2], [84, -48, 6]] }, { p: [[84, -50, 6.5], [66, -51, 9.5], [46, -50, 7.5], [32, -49, 7]], floor: -57 },   // reef cave under your base
  { p: [[194, -72, 5.5], [190, -88, 5.4], [198, -96, 6]] }, { p: [[198, -97, 6], [220, -99, 8.5]], floor: -105 },            // cave below the wreck
  { p: [[166, -50, 5.5], [158, -72, 5.5], [150, -80, 6]] }, { p: [[152, -80, 6], [136, -85, 10]], floor: -92 },                                // slope cave
  { p: [[292, -99, 5.5], [282, -118, 5.5], [272, -118, 5.5]] }, { p: [[276, -118, 6], [258, -117, 8.5]], floor: -122.5 },                              // cave under the slope
  { p: [[216, -248, 5.5], [220, -222, 5.5], [208, -212, 6]] }, { p: [[212, -212, 6], [202, -211, 9]], floor: -217 },   // trench pocket
  { p: [[290, -258, 8], [316, -246, 6.5], [330, -229, 7]] }, { p: [[330, -228, 8], [340, -225, 11]], floor: -233 },                                // end of the trench
];
// loose rocks that close a passage until you have the drill
export const RUBBLE = [{ id: 'r1', x: 109, y: -43, r: 5.6 }, { id: 'r2', x: 218, y: -234, r: 6 }, { id: 'r3', x: 288, y: -110, r: 6 }];

export const ZONES = [
  { id: 'reef', name: 'Sunlit Reef', y: -42 }, { id: 'slope', name: 'Twilight Slope', y: -112 },
  { id: 'hollow', name: 'Midnight Hollow', y: -200 }, { id: 'trench', name: 'The Trench', y: -999 },
];
const near = (P, x, y, a, b) => 1 - smooth(a, b, Math.abs(x - P.x) + Math.abs(y - P.y) * .8);
// below the open sea floor, so inside a cave
export const inCave = (x, y) => y < floorAt(x) - 3;
export const zoneAt = (y) => (y > -42 ? 0 : y > -112 ? 1 : y > -200 ? 2 : 3);

function floorAt(x) {
  if (x <= FLOOR[0][0]) return FLOOR[0][1];
  for (let i = 1; i < FLOOR.length; i++) {
    if (x <= FLOOR[i][0]) {
      const [ax, ay] = FLOOR[i - 1], [bx, by] = FLOOR[i], t = (x - ax) / (bx - ax);
      return ay + (by - ay) * (t * .5 + .5 * t * t * (3 - 2 * t));
    }
  }
  return 30;
}
const flat = (x, y) => Math.max(1 - smooth(4, 9, Math.max(0, Math.abs(x - HOME.x - 4) - 42) + Math.abs(y - HOME.y) * .7), 1 - smooth(14, 21, Math.abs(x - OUTPOST.x) + Math.abs(y - OUTPOST.y) * .8), near(STATION, x, y, 13, 22));

// 2D part: [open distance, how much the back wall closes in per unit of z, flatness]
function plan(x, y) {
  const f = floorAt(x), s = (floorAt(x + 5) - floorAt(x - 5)) / 10, c = 1 / Math.sqrt(1 + s * s), fl = flat(x, y);
  const sea = (y - f) * c;
  let cave = -99, big = 0;
  for (const C of CAVES) {
    let best = -99;
    const p = C.p;
    for (let i = 1; i < p.length; i++) {
      const [ax, ay, ar] = p[i - 1], [bx, by, br] = p[i], dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      const d = ar + (br - ar) * t - Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d > best) best = d;
    }
    if (C.big && best > -8) best += (noise3(x * .05, y * .022, 5.3) * 15 + noise3(x * .13, y * .07, 9.3) * 6) * (1 - fl) - 1.5;   // hanging rocks and hills
    if (C.floor !== undefined) best = Math.min(best, y - C.floor - (C.big ? Math.max(0, noise3(x * .06, 2.2, 1.1)) * 14 * (1 - fl) : 0));
    if (best > cave) { cave = best; big = C.big || 0; }
  }
  // soft union, so that cave mouths are rounded
  const h = clamp(.5 + (sea - cave) / 8);
  const o = cave + (sea - cave) * h + 4 * h * (1 - h) * 2.4 * smooth(-3, 1, Math.min(sea, cave));
  return [o, .72 - .46 * smooth(-3, 5, sea - Math.max(cave, 0) * .5), Math.max(fl, big ? 0 : .6 * smooth(0, 4, cave - sea))];
}
// cached on a 1-unit grid
const GW = W.x1 - W.x0 + 1, GH = W.y1 - W.y0 + 1, grid = new Float32Array(GW * GH * 3);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid.set(plan(W.x0 + i, W.y0 + j), (j * GW + i) * 3);
const out = [0, 0, 0];
export function planAt(x, y) {
  const fx = clamp(x - W.x0, 0, GW - 1.001), fy = clamp(y - W.y0, 0, GH - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j;
  const a = (j * GW + i) * 3, b = a + 3, c = a + GW * 3, d = c + 3;
  for (let k = 0; k < 3; k++) out[k] = (grid[a + k] * (1 - u) + grid[b + k] * u) * (1 - v) + (grid[c + k] * (1 - u) + grid[d + k] * u) * v;
  return out;
}
export function densityFrom(o, k, fl, x, y, z) {
  const a = z > 0 ? z * .35 + z * z * .2 : z > -8 ? z * .1 : -.8 + (z + 8) * k;
  const base = o + a;
  if (base > 4.5 || base < -4.5) return base;
  const n = (noise3(x * .11, y * .13, z * .11) * 3.4 + noise3(x * .31, y * .36, z * .31) * 1.3 + noise3(x * .8, y * .8, z * .8) * .45) * (1 - fl * .93);
  return base + n;
}
export function density(x, y, z = 0) {
  const p = planAt(x, y);
  return densityFrom(p[0], p[1], p[2], x, y, z);
}
// direction out of the rock, in the plane of play
export function normal2(x, y, z = 0) {
  const e = .4, nx = density(x + e, y, z) - density(x - e, y, z), ny = density(x, y + e, z) - density(x, y - e, z), l = Math.hypot(nx, ny) || 1;
  return [nx / l, ny / l];
}
// first floor below a point, or null
export function ground(x, y, z = 0, max = 60) {
  if (density(x, y, z) < 0) return null;
  for (let d = 0; d < max; d += .5) {
    if (density(x, y - d, z) < 0) {
      let a = y - d, b = a + .5;
      for (let i = 0; i < 5; i++) { const m = (a + b) / 2; density(x, m, z) < 0 ? (a = m) : (b = m); }
      return b;
    }
  }
  return null;
}
export function clearLine(ax, ay, bx, by) {
  const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L);
  for (let i = 1; i < n; i++) if (density(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) < -.3) return false;
  return true;
}
