// AI drivers use exactly the same car physics as the player. They follow a
// racing line (cutting to the inside of bends), brake for a target speed that
// comes from the bend radius, drift through bends that are too tight for grip,
// and steer round slower cars.
import { SPEC } from './car.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Tuning: how much harder than grip alone the AI corners (it drifts the rest), and braking.
export const AI = { lat: 1.25, decel: 0.7 };

// Racing line offset (+ = right of centre) and a speed limit for every sample.
export function buildRacingLine(track) {
  const n = track.n, maxOff = track.halfWidth - 1.7;
  const off = new Float64Array(n);
  const W = 16;
  for (let i = 0; i < n; i++) {
    let sum = 0, wsum = 0;
    for (let k = -W; k <= W; k++) {
      const w = W + 1 - Math.abs(k);
      sum += track.curv[(i + k + n) % n] * w; wsum += w;
    }
    off[i] = clamp((sum / wsum) * maxOff / 0.018, -maxOff, maxOff);
  }
  // Smooth the line so the car is not asked to jink.
  for (let p = 0; p < 30; p++) {
    const t = Float64Array.from(off);
    for (let i = 0; i < n; i++) off[i] = (t[(i - 1 + n) % n] + 2 * t[i] + t[(i + 1) % n]) / 4;
  }
  // Curvature of the line itself (three-point circle over ±6 samples).
  const lx = new Float64Array(n), lz = new Float64Array(n);
  for (let i = 0; i < n; i++) { lx[i] = track.x[i] - track.tz[i] * off[i]; lz[i] = track.z[i] + track.tx[i] * off[i]; }
  const kLine = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 6 + n) % n, b = (i + 6) % n;
    const ax = lx[a] - lx[i], az = lz[a] - lz[i], bx = lx[b] - lx[i], bz = lz[b] - lz[i];
    const cross = ax * bz - az * bx;
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(lx[b] - lx[a], lz[b] - lz[a]);
    kLine[i] = Math.abs(2 * cross / (la * lb * lc));
  }
  const kSm = Float64Array.from(kLine);
  for (let p = 0; p < 3; p++) {
    const t = Float64Array.from(kSm);
    for (let i = 0; i < n; i++) kSm[i] = Math.max(t[i], (t[(i - 1 + n) % n] + t[i] + t[(i + 1) % n]) / 3);
  }
  return { off, k: kSm };
}

// Speed profile: corner speed from radius and the lateral acceleration the
// driver dares (m/s²), then a backwards pass so the car brakes in time.
export function speedProfile(track, line, lat, decel, top = SPEC.top) {
  const n = track.n, v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.min(top - 1, Math.sqrt(lat / Math.max(line.k[i], 1e-4)));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const j = (i + 1) % n;
      const ds = (j === 0 ? track.length : track.s[j]) - track.s[i];
      v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * decel * ds));
    }
  }
  return v;
}

export class AIDriver {
  // variablePace: betting races, where boost and engine power change during
  // the race. The profile then allows a higher top speed, and a cap profile
  // (a near-limit driver) keeps pushes from overcooking the corners.
  constructor(car, track, line, skill, variablePace = false) {
    this.car = car; this.track = track; this.line = line;
    this.skill = skill;
    const lat = SPEC.latG * track.def.grip * AI.lat, decel = SPEC.brake * AI.decel;
    this.speeds = speedProfile(track, line, lat * skill, decel, SPEC.top * (variablePace ? 1.15 : car.power));
    this.cap = variablePace ? speedProfile(track, line, lat * 0.975, decel, SPEC.top * 1.15) : null;
    this.drift = false;
    this.avoid = 0; this.stuckT = 0; this.boost = 1;
    this.passing = null; this.passSide = 1;
    this.tmp = {};
    this.wobble = Math.random() * 10;
  }

  update(dt, cars, t, racing = true) {
    const car = this.car, tr = this.track, q = car.q;
    const u = car.u;
    // --- where to aim
    const look = 7 + Math.max(0, u) * 0.42;
    const sT = q.s + look;
    const iT = tr.indexAt(sT);
    // Avoid slower cars just ahead: pull out to the side with more room and
    // stay out until past (sticky, so the move does not cancel itself as soon
    // as the car ahead is no longer straight in front).
    let want = 0, alongside = false;
    if (this.passing) {
      const o = this.passing;
      let ds = o.q.s - q.s;
      if (ds < -tr.length / 2) ds += tr.length;
      if (ds > tr.length / 2) ds -= tr.length;
      if (ds < -4 || ds > 30) this.passing = null;
      else { want = o.q.lat + this.passSide * 3.2 - this.line.off[iT]; alongside = ds < 6; }
    }
    if (!this.passing) {
      for (const o of cars) {
        if (o === car) continue;
        let ds = o.q.s - q.s;
        if (ds < -tr.length / 2) ds += tr.length;
        if (ds > tr.length / 2) ds -= tr.length;
        if (ds < -2 || ds > 26) continue;
        const dl = o.q.lat - (this.line.off[iT] + this.avoid);
        if (Math.abs(dl) < 2.6 && o.u < u + 3) {
          const roomR = tr.halfWidth - o.q.lat, roomL = o.q.lat + tr.halfWidth;
          this.passing = o; this.passSide = roomR > roomL ? 1 : -1;
          want = o.q.lat + this.passSide * 3.2 - this.line.off[iT];
        }
      }
    }
    this.avoid += (want - this.avoid) * Math.min(1, dt * 1.5);
    const lim = tr.halfWidth - 1.3;
    const lat = clamp(this.line.off[iT] + this.avoid + Math.sin(t * 0.3 + this.wobble) * 0.3, -lim, lim);
    const p = tr.pointAt(sT, lat, this.tmp);

    // --- pure-pursuit steering, in the frame of the car's velocity (so it works mid-drift)
    const spd = car.speed;
    const [vx, vz] = car.worldVel();
    const hv = spd > 3 && u > 0 ? Math.atan2(vx, vz) : car.h;
    const dx = p.x - car.x, dz = p.z - car.z;
    const sh = Math.sin(hv), ch = Math.cos(hv);
    const f = dx * sh + dz * ch, rgt = -dx * ch + dz * sh;
    const rDes = 2 * rgt / Math.max(1, f * f + rgt * rgt) * Math.max(spd, 3);
    const rl = car.rLim || car.yawLimit(spd, tr.def.grip);
    // Drift when the bend needs more turn than grip gives; stop once it eases.
    if (!this.drift && u > SPEC.driftMin + 4 && Math.abs(rDes) > rl * 1.1) this.drift = true;
    else if (this.drift && (Math.abs(rDes) < rl * 0.75 || (car.drifting && Math.sign(rDes) !== car.driftDir) || u < SPEC.driftMin)) this.drift = false;
    car.input.drift = this.drift;
    if (car.drifting) {
      // Path turn while drifting = dir * rLimD * (0.55 + 0.45 * steer * dir).
      const t = (Math.abs(rDes) / car.rLimD - 0.55) / 0.45;
      car.input.steer = car.driftDir * clamp(t, -1, 1);
    } else car.input.steer = clamp(rDes / Math.max(rl, 0.05), -1, 1);

    // --- speed
    const iNow = tr.indexAt(q.s + 4 + Math.max(0, u) * 0.15);
    let vt = this.speeds[iNow] * this.boost;
    if (this.cap) vt = Math.min(vt, this.cap[iNow], SPEC.top * car.power - 1);
    if (want !== 0 && !alongside) vt *= 0.98;
    const err = vt - u;
    car.input.throttle = clamp(err * 0.45 + 0.15, 0, 1);
    car.input.brake = clamp((-err - 0.5) * 0.35, 0, 1);
    if (car.input.brake > 0) car.input.throttle = 0;

    // --- unstick
    if (Math.abs(u) < 1.5 && racing) this.stuckT += dt; else this.stuckT = 0;
    const wrongWay = (Math.sin(car.h) * q.tx + Math.cos(car.h) * q.tz) < -0.2;
    if (wrongWay) this.stuckT += dt;
    if (this.stuckT > 2.5) {
      this.stuckT = 0;
      car.place(q.s + 2, this.line.off[tr.indexAt(q.s + 2)] * 0.5);
      car.respawned = true;
    }
  }
}
