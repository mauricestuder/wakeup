// Oil slicks and nitro pads for betting races. Pure JS (no three.js), so whole
// races still run in Node. Positions are random every race; oil sits on or
// near the racing line so cars really hit it, nitro pads go on straights.

export const HAZARD = {
  oil: { count: 3, len: 8, wid: 4, time: 1.2 },
  nitro: { count: 4, len: 10, wid: 3.6, time: 1.6 },
  gap: 120,    // metres between any two hazards
  clear: 150,  // metres kept clear either side of the start/finish line
};

const rand = (a, b) => a + Math.random() * (b - a);

// Largest bend sharpness over the next `ahead` metres from s.
function maxCurv(track, s, ahead) {
  let m = 0;
  for (let d = 0; d <= ahead; d += 5) m = Math.max(m, Math.abs(track.curv[track.indexAt(s + d)]));
  return m;
}

export function placeHazards(track, line) {
  const L = track.length, out = [];
  const lo = HAZARD.clear, hi = L - HAZARD.clear;
  if (hi - lo < HAZARD.gap * 2) return out;
  const free = (s) => out.every((h) => Math.abs(h.s - s) >= HAZARD.gap);
  const lim = track.halfWidth - 1.6;
  for (const type of ['nitro', 'oil']) {
    const H = HAZARD[type];
    let placed = 0;
    for (let tries = 0; tries < 400 && placed < H.count; tries++) {
      const s = rand(lo, hi);
      if (!free(s)) continue;
      // Nitro wants a straight-ish bit; relax the rule if the track has none.
      if (type === 'nitro' && maxCurv(track, s - 10, 70) > (tries < 300 ? 0.006 : 0.02)) continue;
      const i = track.indexAt(s);
      const spread = type === 'oil' ? 1.8 : 1.6;
      const lat = Math.max(-lim, Math.min(lim, line.off[i] + rand(-spread, spread)));
      out.push({ type, s, lat, len: H.len, wid: H.wid });
      placed++;
    }
  }
  return out.sort((a, b) => a.s - b.s);
}

// Is the car on hazard h? Uses the car's track position (s along the lap, lat across).
export function onHazard(car, h, L) {
  let ds = car.q.s - h.s;
  if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
  return Math.abs(ds) < h.len / 2 && Math.abs(car.q.lat - h.lat) < h.wid / 2 + 0.7;
}

// Run every physics step for every car: start the effect when a car drives
// onto a hazard (once per pass).
export function checkHazards(car, hazards, L) {
  let hit = null;
  for (const h of hazards) if (onHazard(car, h, L)) { hit = h; break; }
  if (hit && hit !== car.hazard && car.u > 8) {
    if (hit.type === 'oil') { car.oilT = HAZARD.oil.time; car.oilDir = Math.random() < 0.5 ? -1 : 1; }
    else car.nitroT = HAZARD.nitro.time;
  }
  car.hazard = hit;
  return hit;
}
