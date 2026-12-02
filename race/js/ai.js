// AI drivers use exactly the same car physics as the player. They follow a
// racing line (cutting to the inside of bends), brake for a target speed that
// comes from the bend radius, and steer round slower cars.
import { G, SPEC } from './car.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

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

// Speed profile for a given grip and skill: corner speed from radius, then a
// backwards pass so the car brakes in time.
export function speedProfile(track, line, mu) {
  const n = track.n, v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.min(85, Math.sqrt(mu * G / Math.max(line.k[i], 1e-4)));
  const decel = mu * G * 0.78;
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
  constructor(car, track, line, skill) {
    this.car = car; this.track = track; this.line = line;
    this.skill = skill;
    this.speeds = speedProfile(track, line, track.def.grip * skill);
    this.avoid = 0; this.stuckT = 0; this.boost = 1;
    this.tmp = {};
    this.wobble = Math.random() * 10;
  }

  update(dt, cars, t) {
    const car = this.car, tr = this.track, q = car.q;
    const u = car.u;
    // --- where to aim
    const look = 7 + Math.max(0, u) * 0.42;
    const sT = q.s + look;
    const iT = tr.indexAt(sT);
    // Avoid slower cars just ahead.
    let want = 0;
    for (const o of cars) {
      if (o === car) continue;
      let ds = o.q.s - q.s;
      if (ds < -tr.length / 2) ds += tr.length;
      if (ds > tr.length / 2) ds -= tr.length;
      if (ds < -2 || ds > 26) continue;
      const dl = o.q.lat - (this.line.off[iT] + this.avoid);
      if (Math.abs(dl) < 2.6 && o.u < u + 3) {
        // Go round on the side with more room.
        const roomR = tr.halfWidth - o.q.lat, roomL = o.q.lat + tr.halfWidth;
        want = roomR > roomL ? 3.2 : -3.2;
        want = o.q.lat + want - this.line.off[iT];
      }
    }
    this.avoid += (want - this.avoid) * Math.min(1, dt * 1.5);
    const lim = tr.halfWidth - 1.3;
    const lat = clamp(this.line.off[iT] + this.avoid + Math.sin(t * 0.3 + this.wobble) * 0.3, -lim, lim);
    const p = tr.pointAt(sT, lat, this.tmp);

    // --- pure-pursuit steering
    const dx = p.x - car.x, dz = p.z - car.z;
    const sh = Math.sin(car.h), ch = Math.cos(car.h);
    const f = dx * sh + dz * ch, rgt = -dx * ch + dz * sh;
    const delta = Math.atan2(2 * (SPEC.a + SPEC.b) * rgt, f * f + rgt * rgt);
    car.input.steer = clamp(delta / car.maxLock(u), -1, 1);

    // --- speed
    const iNow = tr.indexAt(q.s + 4 + Math.max(0, u) * 0.15);
    let vt = this.speeds[iNow] * this.boost;
    if (want !== 0) vt *= 0.98;
    // Ease off when the car is sliding.
    const slide = Math.abs(Math.atan2(car.v, Math.max(4, Math.abs(u))));
    const err = vt - u;
    car.input.throttle = slide > 0.12 ? 0.3 : clamp(err * 0.45 + 0.15, 0, 1);
    car.input.brake = clamp((-err - 0.5) * 0.35, 0, 1);
    if (car.input.brake > 0) car.input.throttle = 0;
    car.input.handbrake = false;

    // --- unstick
    if (Math.abs(u) < 1.5) this.stuckT += dt; else this.stuckT = 0;
    const wrongWay = (sh * q.tx + ch * q.tz) < -0.2;
    if (wrongWay) this.stuckT += dt;
    if (this.stuckT > 2.5) {
      this.stuckT = 0;
      car.place(q.s + 2, this.line.off[tr.indexAt(q.s + 2)] * 0.5);
      car.respawned = true;
    }
  }
}
