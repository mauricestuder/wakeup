// How the train drives: fire, coal, speed and the distance to the Dusk. No graphics here, so it also runs in Node.
import { DRIVE as K, STORM, UNITS, VINES, BOILER } from './data.js';
import { clamp } from './noise.js';

// stop: how far it is to the place where the train stops, out: it pulls out of a station
// The brake stays on: when you let go of it, the train keeps the lower speed (d.cap) until somebody shovels
// d: { fire, coal, v, gap, D, hot, cap }   o: { n units, engine level, boiler level, dead: broken wagons, brake, halt, dusk, surge, engineHp 0..1 }
export function drive(d, o, dt) {
  const burn = K.decay + K.burnFull * (d.fire / 100);
  d.fire = clamp(d.fire - (burn + (o.brake ? (d.fire > K.vent ? K.cool : K.coolLow) : 0)) * dt, 0, K.max);
  d.hot = d.fire > K.hot;
  let want = target(d.fire, o);
  if (o.halt || o.stop !== undefined || o.out) d.cap = undefined;
  const line = o.brake ? Math.min(want, K.held) : Math.min(want, d.cap ?? 99);
  if (o.stop !== undefined) want = o.stop < .06 ? 0 : Math.min(Math.max(line, K.crawl), Math.sqrt(2 * K.halt * o.stop) + .12); else want = line;
  if (o.halt) want = 0;
  if (o.boost && o.stop === undefined && !o.halt && !o.brake) { want += 6; d.v += clamp(want - d.v, 0, 3 * dt); }
  const a = want > d.v || !(o.brake || o.stop !== undefined || o.halt) ? (o.slow ? K.pullOut : K.accel) : K.brake;
  d.v += clamp(want - d.v, -a * dt, a * dt);
  if (o.brake && !o.halt && o.stop === undefined && !o.out) d.cap = Math.max(K.held, Math.min(d.cap ?? 99, d.v));
  d.D += d.v * dt;
  if (!o.halt) d.gap = clamp(d.gap + station(d, o) * dt, K.gapMin, K.gapMax);
  return d;
}
// how the distance to the Dusk changes: at a station it comes closer slowly, and it does not gain while you pull out
const station = (d, o) => { const q = d.v - (o.stop !== undefined ? K.duskCrawl : chase(d.gap, o, d.v, d.fire)); return o.stop !== undefined ? Math.max(q, -1.2 * clamp(d.gap / 80)) : o.out ? Math.max(0, q) : q; };
// where the dark begins on the train: at the last wagon when it is close, in front of the engine at gapMin
export const front = (gap, tail) => tail + 12 - (gap < 0 ? (tail + 4) * gap / K.gapMin : clamp(gap, 0, 120) * .22 + Math.max(0, gap - 120) * .05);
export const inDark = (gap, tail, x) => x < front(gap, tail) - 1.5;
// how fast the Dusk is after n stations: a little faster after every one
export const pace = (n) => K.dusk + K.more * n;
// and at this moment
export const chase = (gap, o, v = 0, fire = 100) => o.dusk * (1 - (o.surge ? 0 : (o.slack ?? K.slack[0]) * clamp((fire - K.lazy[0]) / (K.lazy[1] - K.lazy[0])) * clamp((K.hang - gap) / 80))) + (o.surge ? Math.max(STORM.base + gap * STORM.per, v - o.dusk + 3.8 + gap * .025) : 0);
// the speed follows the fire in a straight line: twice the fire, twice as much faster
export function target(fire, o) {
  const pull = UNITS.engine.pull[o.engine - 1], load = clamp(o.n / pull, 0, 1.6);
  let v = K.v0 + (K.v1 + UNITS.engine.v[o.engine - 1] + BOILER.v * (o.boiler || 0)) * fire / 88;
  v *= 1 - K.load * load - .05 * (o.dead || 0) - Math.min(.32, VINES.slow * (o.vines || 0));
  return Math.max(2, v * (.55 + .45 * clamp((o.engineHp ?? 1) * 2.5)));
}
export const shovel = (d, lv) => { if (d.coal < 1) return false; d.coal -= 1; d.cap = undefined; d.fire = Math.min(K.max, d.fire + K.shovel[lv - 1]); return true; };
