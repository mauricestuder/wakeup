// How the train drives: fire, coal, speed and the distance to the Dusk. No graphics here, so it also runs in Node.
import { DRIVE as K, UNITS } from './data.js';
import { clamp } from './noise.js';

// d: { fire, coal, v, gap, D, hot }   o: { n units, engine level, dead: broken wagons, brake, crawl, halt, dusk, engineHp 0..1 }
export function drive(d, o, dt) {
  const burn = K.decay + K.burnFull * (d.fire / 100);
  d.fire = clamp(d.fire - (burn + (o.brake ? (d.fire > K.vent ? K.cool : K.coolLow) : 0)) * dt, 0, K.max);
  d.hot = d.fire > K.hot;
  let want = target(d.fire, o);
  const line = o.brake ? Math.min(want, 5) : want;
  if (o.crawl) want = K.crawl; else want = line;
  if (o.halt) want = 0;
  if (o.boost && !o.crawl && !o.halt && !o.brake) { want += 6; d.v += clamp(want - d.v, 0, 3 * dt); }
  const a = want > d.v ? K.accel : o.brake || o.crawl || o.halt ? K.brake : K.accel * .55;
  d.v += clamp(want - d.v, -a * dt, a * dt);
  d.D += d.v * dt;
  if (!o.halt) d.gap = Math.min(K.gapMax, d.gap + (d.v - (o.crawl ? K.duskCrawl : o.dusk)) * dt);
  return d;
}
export function target(fire, o) {
  const pull = UNITS.engine.pull[o.engine - 1], load = clamp(o.n / pull, 0, 1.6);
  let v = K.v0 + (K.v1 + UNITS.engine.v[o.engine - 1]) * clamp(fire / 88) ** .8;
  v *= 1 - K.load * load - .05 * (o.dead || 0);
  return Math.max(2, v * (.55 + .45 * clamp((o.engineHp ?? 1) * 2.5)));
}
export const shovel = (d, lv) => { if (d.coal < 1) return false; d.coal -= 1; d.fire = Math.min(K.max, d.fire + K.shovel[lv - 1]); return true; };
