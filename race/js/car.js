// Arcade car handling. Steering sets how fast the car's path turns; the nose
// sits at a small slide angle to the path. Hold DRIFT while steering and the
// path turns tighter while the tail swings out; steer into the drift to
// tighten it, against it to open it up, let go to grip again. Strong brakes,
// walls that glance you off instead of stopping you.
// Frame: u = forward speed, v = sideways speed (+ = right), r = yaw rate (+ = turning right).
// Heading h: forward = (sin h, cos h) in world x/z; right = (-cos h, sin h).

export const G = 9.81;

export const SPEC = {
  wheelR: 0.4,
  top: 75,          // m/s (270 km/h)
  accel: 13,        // m/s² from a standstill
  brake: 24,        // m/s²
  coast: 1.4,       // m/s² rolling resistance when off the gas (plus air drag)
  latG: 14,         // cornering grip (m/s²) at track grip 1.0
  turnMin: 5,       // tightest turning radius (m) at low speed
  rMax: 2.1,        // fastest yaw (rad/s) with grip
  gripK: 11,        // how fast the velocity follows the nose (1/s)
  driftMin: 9,      // m/s needed to start a drift
  idle: 4000, redline: 12000, // revs like a race engine
  gearAt: [0, 0.12, 0.22, 0.33, 0.44, 0.56, 0.69, 0.83], // fraction of top speed where each of the 8 gears starts
  halfLen: 2.1, halfWid: 1.0,
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Car {
  constructor(track) {
    this.track = track;
    this.input = { throttle: 0, brake: 0, steer: 0, drift: false };
    this.power = 1; // engine strength (top speed and pull); only varied in betting races
    this.q = {};
    this.place(0, 0);
  }

  place(s, lat, heading) {
    const p = this.track.pointAt(s, lat);
    this.x = p.x; this.z = p.z; this.y = p.y;
    this.h = heading ?? p.heading;
    this.u = 0; this.v = 0; this.r = 0;
    this.delta = 0; this.gear = 1; this.rpm = SPEC.idle; this.ax = 0;
    this.reverse = false;
    this.drifting = false; this.driftAngle = 0; this.driftDir = 0; this.k = SPEC.gripK;
    this.rLim = 0; this.rLimD = 0; this.w = 0;
    this.slipF = 0; this.slipR = 0; this.spin = 0; this.lock = 0;
    this.offroad = false; this.impact = 0; this.scrape = 0; this.wheelRot = 0;
    this.track.query(this.x, this.z, p.index, this.q);
    this.pitch = 0;
  }

  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return this.speed * 3.6; }

  // Fastest yaw rate with grip at a given speed, and while drifting.
  yawLimit(u, grip = 1) {
    const au = Math.abs(u);
    return Math.min(au / SPEC.turnMin, SPEC.rMax, SPEC.latG * grip / Math.max(au, 1));
  }
  driftLimit(rLim) { return Math.min(1.6, rLim * 1.35 + 0.2); }
  // Front-wheel angle shown on the model for a steer input.
  maxLock(u) { return 0.55 / (1 + u * u / 1600); }

  worldVel() {
    const s = Math.sin(this.h), c = Math.cos(this.h);
    return [this.u * s - this.v * c, this.u * c + this.v * s];
  }
  setWorldVel(vx, vz) {
    const s = Math.sin(this.h), c = Math.cos(this.h);
    this.u = vx * s + vz * c;
    this.v = -vx * c + vz * s;
  }

  step(dt, grip, locked = false) {
    const inp = this.input, q = this.q;
    const u0 = this.u;
    const onRoad = Math.abs(q.lat) <= this.track.halfWidth + 0.9;
    this.offroad = !onRoad;
    const g = grip * (onRoad ? 1 : 0.8);

    // ---- pedals and reverse (hold brake at a standstill to reverse)
    const throttle = locked ? 0 : inp.throttle, brake = inp.brake;
    if (!locked) {
      if (!this.reverse && brake > 0.5 && throttle < 0.1 && Math.abs(this.u) < 0.8) this.reverse = true;
      if (this.reverse && throttle > 0.3 && this.u > -0.8) this.reverse = false;
    } else this.reverse = false;
    let spd = Math.hypot(this.u, this.v);
    const fwd = this.u >= -0.5 && !this.reverse;

    // ---- drift: hold DRIFT and steer while moving fast enough
    const steer = clamp(inp.steer, -1, 1);
    if (!this.drifting) {
      if (inp.drift && fwd && !locked && this.u > SPEC.driftMin && Math.abs(steer) > 0.15) {
        this.drifting = true; this.driftDir = Math.sign(steer);
      }
    } else if (!inp.drift || this.u < SPEC.driftMin * 0.6 || !fwd) this.drifting = false;
    // Grip comes back smoothly after a drift instead of snapping.
    const kWant = SPEC.gripK * (onRoad ? 1 : 0.6);
    this.k = this.drifting ? 2 : this.k + (kWant - this.k) * Math.min(1, dt * 3);
    this.rLim = this.yawLimit(spd, g);
    this.rLimD = this.driftLimit(this.rLim);
    this.delta += (steer * this.maxLock(this.u) - this.delta) * Math.min(1, dt * 12);

    // ---- engine and brakes
    let a = 0;
    if (this.reverse) {
      a = this.u > -9 ? -brake * 7 : 0;
      if (throttle > 0.05 && this.u < 0) a += throttle * SPEC.brake;
    } else {
      const top = SPEC.top * this.power * (onRoad ? 1 : 0.72);
      const f = spd / top;
      if (f < 1) a = throttle * SPEC.accel * this.power * (1 - f * f);
      else a = -(spd - top) * 0.8;
      if (brake > 0.02 && this.u > 0.3) a -= brake * SPEC.brake;
    }
    const slope = G * q.grade * (Math.sin(this.h) * q.tx + Math.cos(this.h) * q.tz);
    a -= slope * 0.6;
    if (locked) a = Math.abs(this.u) > 0.3 ? -6 * Math.sign(this.u) : 0;
    const dc = (SPEC.coast + (onRoad ? 0 : 3) + 0.0002 * spd * spd) * dt;
    const h0 = this.h;
    let beta = 0;

    if (fwd) {
      // Forward: the path turns at rate w (steering), and the nose sits at a slide
      // angle beta to the path. Drifting turns tighter and swings the tail out;
      // steering into the drift tightens it, counter-steering opens it up.
      beta = spd > 0.3 ? Math.atan2(this.v, Math.max(this.u, 0.01)) : 0;
      let phi = this.h - beta; // direction of travel
      let wWant, bWant, bRate;
      if (this.drifting) {
        const t = clamp(0.55 + 0.45 * steer * this.driftDir, 0.12, 1);
        wWant = this.driftDir * this.rLimD * t;
        bWant = -this.driftDir * (0.32 + 0.3 * t);
        bRate = 6;
      } else {
        wWant = steer * this.rLim;
        bWant = -wWant * 0.06;
        bRate = this.k;
      }
      this.w += (wWant - this.w) * Math.min(1, dt * (this.drifting ? 5 : 10));
      phi -= this.w * dt;
      beta += (bWant - beta) * Math.min(1, dt * bRate);
      spd *= 1 - Math.abs(beta) * (this.drifting ? 0.08 : 0.25) * dt;
      let su = spd + a * dt;
      if (su <= dc && throttle < 0.05 && !this.reverse) su = Math.max(0, su - dc);
      else su -= dc;
      if (su < 0 && !this.reverse) su = 0;
      this.h = phi + beta;
      this.u = Math.cos(beta) * su;
      this.v = Math.sin(beta) * Math.abs(su);
    } else {
      // Reversing (or rolling backwards): simple, grippy.
      this.w += (-steer * this.rLim - this.w) * Math.min(1, dt * 10);
      this.h -= this.w * dt;
      let su = this.u + a * dt;
      if (Math.abs(su) <= dc) su = 0; else su -= Math.sign(su) * dc;
      this.u = su;
      this.v *= Math.exp(-10 * dt);
    }
    this.r = wrap(h0 - this.h) / dt;

    this.driftAngle = beta;
    this.slipR = Math.abs(beta);
    this.slipF = Math.abs(beta) * 0.6;
    // Wheelspin at launch: lots of smoke, no real effect.
    this.spin = !this.reverse && throttle > 0.6 && this.u < 9 ? throttle * (1 - Math.max(0, this.u) / 9) : 0;
    this.lock = brake > 0.6 && this.u > 18 ? 0.3 : 0;
    this.ax += ((this.u - u0) / dt - this.ax) * Math.min(1, dt * 8);

    // ---- pretend gearbox for the HUD and engine sound
    const fr = clamp(Math.abs(this.u) / SPEC.top, 0, 1);
    let gi = 0;
    if (!this.reverse) for (let i = 0; i < SPEC.gearAt.length; i++) if (fr >= SPEC.gearAt[i]) gi = i;
    this.gear = gi + 1;
    const lo = SPEC.gearAt[gi], hi = SPEC.gearAt[gi + 1] ?? 1.02;
    const inGear = this.reverse ? fr * 4 : (fr - lo) / (hi - lo);
    let rpm = SPEC.idle + (SPEC.redline - SPEC.idle) * (0.42 + 0.58 * clamp(inGear, 0, 1));
    if (Math.abs(this.u) < 2) rpm = SPEC.idle + throttle * 5500;
    rpm += this.spin * 2200 + (this.drifting ? 800 * throttle : 0);
    this.rpm += (Math.min(SPEC.redline, rpm) - this.rpm) * Math.min(1, dt * 10);

    // ---- move
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    this.x += (this.u * sh - this.v * ch) * dt;
    this.z += (this.u * ch + this.v * sh) * dt;
    this.wheelRot += (this.u + this.spin * 25) / SPEC.wheelR * dt;

    // ---- track position and barriers
    this.track.query(this.x, this.z, q.index ?? -1, q);
    this.y = q.y;
    this.pitch += (Math.atan(q.grade * (sh * q.tx + ch * q.tz)) - this.pitch) * Math.min(1, dt * 10);
    this.scrape = Math.max(0, this.scrape - dt * 6);
    const tang = Math.atan2(q.tx, q.tz);
    const reach = SPEC.halfWid + (SPEC.halfLen - SPEC.halfWid) * Math.abs(Math.sin(this.h - tang));
    const limit = this.track.wall - reach;
    if (Math.abs(q.lat) > limit) {
      const side = Math.sign(q.lat);
      const nx = -q.tz * side, nz = q.tx * side; // points into the wall
      this.x -= nx * (Math.abs(q.lat) - limit); this.z -= nz * (Math.abs(q.lat) - limit);
      let [vx, vz] = this.worldVel();
      const vn = vx * nx + vz * nz;
      if (vn > 0) {
        // Bounce off and keep almost all the speed along the wall.
        vx -= nx * vn * 1.35; vz -= nz * vn * 1.35;
        const keep = 1 - Math.min(0.25, vn * 0.015);
        vx *= keep; vz *= keep;
        // Swing the nose along the wall so you glance off it.
        const along = tang + (Math.cos(this.h - tang) < 0 ? Math.PI : 0);
        this.h += wrap(along - this.h) * Math.min(0.5, vn * 0.05);
        this.setWorldVel(vx, vz);
        this.w *= 0.4;
        this.impact = Math.max(this.impact, vn);
      }
      this.scrape = 1;
      this.u *= 1 - 0.12 * dt;
    }
  }
}

// Two circles per car (front and rear) pushed apart with a good bounce.
const R_CIRCLE = 1.1, OFF = 1.1;
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const A = cars[i], B = cars[j];
    if (Math.abs(A.x - B.x) > 6 || Math.abs(A.z - B.z) > 6) continue;
    if (Math.abs(A.y - B.y) > 3) continue; // one is on a bridge above the other
    for (const oa of [-OFF, OFF]) for (const ob of [-OFF, OFF]) {
      const ax = A.x + Math.sin(A.h) * oa, az = A.z + Math.cos(A.h) * oa;
      const bx = B.x + Math.sin(B.h) * ob, bz = B.z + Math.cos(B.h) * ob;
      let dx = bx - ax, dz = bz - az;
      const dist = Math.hypot(dx, dz);
      if (dist >= 2 * R_CIRCLE || dist < 1e-4) continue;
      dx /= dist; dz /= dist;
      const push = (2 * R_CIRCLE - dist) / 2;
      A.x -= dx * push; A.z -= dz * push; B.x += dx * push; B.z += dz * push;
      const [avx, avz] = A.worldVel(), [bvx, bvz] = B.worldVel();
      const rel = (bvx - avx) * dx + (bvz - avz) * dz;
      if (rel < 0) {
        const jn = -rel * 0.75 + 0.5; // bouncy, with a little extra shove
        A.setWorldVel(avx - dx * jn, avz - dz * jn);
        B.setWorldVel(bvx + dx * jn, bvz + dz * jn);
        // A little spin from off-centre hits.
        const la = [Math.sin(A.h) * oa, Math.cos(A.h) * oa], lb = [Math.sin(B.h) * ob, Math.cos(B.h) * ob];
        const k = 0.03;
        A.h += (la[1] * -dx * jn - la[0] * -dz * jn) * k;
        B.h += (lb[1] * dx * jn - lb[0] * dz * jn) * k;
        A.impact = Math.max(A.impact, -rel); B.impact = Math.max(B.impact, -rel);
      }
    }
  }
}
