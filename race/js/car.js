// Semi-realistic car physics: a bicycle model (one front and one rear "axle
// tyre") with slip angles, a tyre curve that peaks and then falls off, grip
// that depends on load (weight shifts forward under braking), a friction
// circle (braking or spinning the wheels eats cornering grip), an engine with
// a torque curve and a 6-speed automatic gearbox. Rear-wheel drive.
// Frame: u = forward speed, v = sideways speed (+ = right), r = yaw rate (+ = turning right).
// Heading h: forward = (sin h, cos h) in world x/z; right = (-cos h, sin h).

export const G = 9.81;

export const SPEC = {
  mass: 1250, a: 1.2, b: 1.4, cgH: 0.45, iz: 1850,
  wheelR: 0.33, gears: [3.3, 2.2, 1.65, 1.3, 1.06, 0.88], final: 3.7, eff: 0.85,
  idle: 900, redline: 7400, shiftUp: 7050, shiftDown: 3300, shiftTime: 0.16,
  drag: 0.36, roll: 0.013,
  brake: 17000, brakeBias: 0.68,
  steerMax: 0.55, steerRate: 2.6,
  B: 9.5, C: 1.75, rearB: 14, rearC: 1.45, rearGrip: 1.1,
  halfLen: 2.15, halfWid: 0.95,
};
const L = SPEC.a + SPEC.b;

export function torque(rpm) {
  const x = rpm / 1000;
  return Math.max(150, 345 * (1 - ((x - 4.8) / 5.6) ** 2));
}

const pac = (alpha) => Math.sin(SPEC.C * Math.atan(SPEC.B * alpha));
const pacR = (alpha) => Math.sin(SPEC.rearC * Math.atan(SPEC.rearB * alpha));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Car {
  constructor(track, { assists = { abs: true, tc: true, steer: true } } = {}) {
    this.track = track;
    this.assists = assists;
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    this.q = {};
    this.place(0, 0);
  }

  place(s, lat, heading) {
    const p = this.track.pointAt(s, lat);
    this.x = p.x; this.z = p.z; this.y = p.y;
    this.h = heading ?? p.heading;
    this.u = 0; this.v = 0; this.r = 0;
    this.delta = 0; this.gear = 1; this.rpm = SPEC.idle; this.ax = 0;
    this.shiftT = 0; this.reverse = false;
    this.slipF = 0; this.slipR = 0; this.spin = 0; this.lock = 0;
    this.offroad = false; this.impact = 0; this.wheelRot = 0;
    this.track.query(this.x, this.z, p.index, this.q);
    this.pitch = 0;
  }

  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return Math.abs(this.u) * 3.6; }

  maxLock(u) {
    const au = Math.abs(u);
    return this.assists.steer ? SPEC.steerMax / (1 + au * au / 700) : SPEC.steerMax / (1 + au / 55);
  }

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
    const inp = this.input, A = this.assists;
    const m = SPEC.mass, u = this.u;
    const au = Math.abs(u), dir = u >= 0 ? 1 : -1;
    const q = this.q;

    // ---- surface
    const onRoad = Math.abs(q.lat) <= this.track.halfWidth + 0.9;
    this.offroad = !onRoad;
    const mu = grip * (onRoad ? 1 : 0.62);

    // ---- steering (rate limited, speed-sensitive lock, optional counter-steer help)
    let target = inp.steer * this.maxLock(u);
    if (A.steer && au > 4) {
      // Only a real slide (beyond normal cornering slip) gets counter-steer.
      const beta = Math.atan2(this.v, au), over = Math.abs(beta) - 0.11;
      if (over > 0) target += clamp(Math.sign(beta) * over * 0.8, -0.25, 0.25);
    }
    target = clamp(target, -SPEC.steerMax, SPEC.steerMax);
    const ds = SPEC.steerRate * dt;
    this.delta += clamp(target - this.delta, -ds, ds);
    const d = this.delta, cd = Math.cos(d), sd = Math.sin(d);

    // ---- loads with weight transfer
    let fzf = m * G * SPEC.b / L - m * this.ax * SPEC.cgH / L;
    let fzr = m * G * SPEC.a / L + m * this.ax * SPEC.cgH / L;
    fzf = Math.max(fzf, 0.15 * m * G); fzr = Math.max(fzr, 0.15 * m * G);

    // ---- gearbox and engine
    let throttle = locked ? 0 : inp.throttle, brake = inp.brake;
    if (!locked) {
      // Hold brake at a standstill to reverse; then gas acts as the brake.
      if (!this.reverse && brake > 0.5 && throttle < 0.1 && au < 0.6) this.reverse = true;
      if (this.reverse && throttle > 0.3 && u > -0.6) this.reverse = false;
    }
    if (locked) this.reverse = false;
    const gr = SPEC.gears[this.gear - 1] * SPEC.final;
    const wheelRpm = au / SPEC.wheelR * gr * 60 / (2 * Math.PI);
    if (this.shiftT > 0) this.shiftT -= dt;
    else if (!this.reverse) {
      if (wheelRpm > SPEC.shiftUp && this.gear < 6) { this.gear++; this.shiftT = SPEC.shiftTime; }
      else if (this.gear > 1) {
        const lower = SPEC.gears[this.gear - 2] * SPEC.final;
        const rpmLower = au / SPEC.wheelR * lower * 60 / (2 * Math.PI);
        if (wheelRpm < SPEC.shiftDown && rpmLower < SPEC.shiftUp - 600) { this.gear--; this.shiftT = SPEC.shiftTime * 0.7; }
      }
    }
    if (this.reverse) this.gear = 1;

    let drive = 0, engineRpm;
    if (this.reverse) {
      const want = brake; brake = throttle; throttle = 0;
      drive = u > -7 ? -want * 3800 : 0;
      engineRpm = SPEC.idle + want * 2500;
    } else {
      const clutchRpm = au < 7 ? SPEC.idle + throttle * 3600 * (1 - au / 7) : 0;
      engineRpm = Math.max(SPEC.idle, wheelRpm, clutchRpm);
      if (this.shiftT <= 0 && wheelRpm < SPEC.redline) {
        drive = throttle * torque(engineRpm) * gr * SPEC.eff / SPEC.wheelR;
      }
    }

    // ---- longitudinal tyre forces with a friction circle
    const fb = brake * SPEC.brake;
    let fxf = 0, fxr = drive, latF = 1, latR = 1;
    this.spin = 0; this.lock = 0; this.absActive = false;
    const capF = mu * fzf, capR = mu * fzr * SPEC.rearGrip;
    if (au > 0.4) {
      fxf -= dir * fb * SPEC.brakeBias;
      fxr -= dir * fb * (1 - SPEC.brakeBias);
    }
    if (inp.handbrake && au > 1) fxr = -dir * capR * 0.8, latR = 0.15, this.lock = 1;
    // front
    if (Math.abs(fxf) > capF) {
      if (A.abs) { fxf = Math.sign(fxf) * capF * 0.95; latF = 0.45; this.absActive = true; }
      else { fxf = Math.sign(fxf) * capF * 0.8; latF = 0.12; this.lock = 1; }
    } else latF = Math.sqrt(1 - (fxf / capF) ** 2);
    // rear
    if (!inp.handbrake || au <= 1) {
      if (Math.abs(fxr) > capR) {
        const spinning = Math.sign(fxr) === Math.sign(drive || 1) && drive !== 0;
        if (spinning) {
          this.spin = Math.min(1, Math.abs(fxr) / capR - 1 + 0.4);
          if (A.tc) { fxr = Math.sign(fxr) * capR * 0.86; latR = 0.5; this.spin *= 0.3; }
          else { fxr = Math.sign(fxr) * capR * 0.78; latR = 0.22; }
        } else if (A.abs) { fxr = Math.sign(fxr) * capR * 0.95; latR = 0.45; this.absActive = true; }
        else { fxr = Math.sign(fxr) * capR * 0.8; latR = 0.12; this.lock = 1; }
      } else latR = Math.sqrt(1 - (fxr / capR) ** 2);
    }
    if (this.spin > 0 && !this.reverse) engineRpm = Math.min(SPEC.redline, engineRpm + this.spin * 2500);
    this.rpm += (engineRpm - this.rpm) * Math.min(1, dt * 12);

    // ---- lateral tyre forces (slip angles in the wheel frame)
    const vf = this.v + this.r * SPEC.a;
    const vr = this.v - this.r * SPEC.b;
    const wl = u * cd + vf * sd, wlat = -u * sd + vf * cd;
    const alphaF = Math.atan2(wlat, Math.max(Math.abs(wl), 4));
    const alphaR = Math.atan2(vr, Math.max(au, 4));
    const fyfW = -capF * pac(alphaF) * latF;
    const fyr = -capR * pacR(alphaR) * latR;
    this.slipF = Math.abs(alphaF); this.slipR = Math.abs(alphaR);

    const fxFront = fxf * cd - fyfW * sd;
    const fyFront = fxf * sd + fyfW * cd;

    // ---- resistances (never reverse the motion on their own)
    const slope = G * q.grade * (Math.sin(this.h) * q.tx + Math.cos(this.h) * q.tz);
    const resist = SPEC.drag * u * u + SPEC.roll * m * G * (onRoad ? 1 : 6) + (onRoad ? 0 : 160 * au);

    const du = (fxFront + fxr) / m - slope + this.v * this.r;
    const dv = (fyFront + fyr) / m - u * this.r;
    const dr = (SPEC.a * fyFront - SPEC.b * fyr) / SPEC.iz;

    let nu = u + du * dt;
    const dres = resist / m * dt;
    if (Math.abs(nu) <= dres) nu = 0; else nu -= Math.sign(nu) * dres;
    // Brakes cannot push a nearly stopped car backwards.
    if (au <= 0.4 && brake > 0 && !this.reverse) nu *= 0.6;
    if (locked) { nu *= 0.9; }
    this.u = nu;
    this.v += dv * dt;
    this.r += dr * dt;
    // Stability control: if the car yaws faster than the steering asks for
    // (it is spinning), damp the extra yaw and scrub a little speed.
    if (A.steer && au > 3) {
      let rRef = u * Math.tan(d) / L;
      const rMax = mu * G * 1.15 / au;
      rRef = clamp(rRef, -rMax, rMax);
      const ex = this.r - rRef;
      if (Math.abs(ex) > 0.04 && Math.sign(ex) === Math.sign(this.r)) {
        const corr = (ex - Math.sign(ex) * 0.04) * Math.min(1, 7 * dt);
        this.r -= corr;
        this.u -= Math.sign(u) * Math.min(au, Math.abs(corr) * 4);
        this.esc = 1;
      } else this.esc = 0;
    }
    if (au < 2 && throttle < 0.05) { this.v *= 0.92; this.r *= 0.92; }

    this.ax += ((this.u - u) / dt - this.ax) * Math.min(1, dt * 8);

    // ---- integrate position
    this.h -= this.r * dt;
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    this.x += (this.u * sh - this.v * ch) * dt;
    this.z += (this.u * ch + this.v * sh) * dt;
    this.wheelRot += this.u / SPEC.wheelR * dt;

    // ---- track position and barriers
    this.track.query(this.x, this.z, q.index ?? -1, q);
    this.y = q.y;
    this.pitch += (Math.atan(q.grade * (sh * q.tx + ch * q.tz)) - this.pitch) * Math.min(1, dt * 10);
    const yawOff = Math.abs(Math.sin(this.h - Math.atan2(q.tx, q.tz)));
    const reach = SPEC.halfWid + (SPEC.halfLen - SPEC.halfWid) * yawOff;
    const limit = this.track.wall - reach;
    if (Math.abs(q.lat) > limit) {
      const side = Math.sign(q.lat);
      const nx = -q.tz * side, nz = q.tx * side; // points into the wall
      const over = Math.abs(q.lat) - limit;
      this.x -= nx * over; this.z -= nz * over;
      let [vx, vz] = this.worldVel();
      const vn = vx * nx + vz * nz;
      if (vn > 0) {
        vx -= nx * vn * 1.25; vz -= nz * vn * 1.25;
        const scrub = 1 - Math.min(0.5, vn * 0.04);
        vx *= scrub; vz *= scrub;
        this.setWorldVel(vx, vz);
        this.r *= 0.5;
        this.impact = Math.max(this.impact, vn);
      }
      // Scraping along the wall costs speed.
      this.u *= 1 - 0.6 * dt;
    }
  }
}

// Two circles per car (front and rear) pushed apart with a bit of bounce.
const R_CIRCLE = 1.05, OFF = 1.15;
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const A = cars[i], B = cars[j];
    if (Math.abs(A.x - B.x) > 6 || Math.abs(A.z - B.z) > 6) continue;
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
        const jn = -rel * 0.6; // impulse per unit mass (equal masses, e = 0.2)
        A.setWorldVel(avx - dx * jn, avz - dz * jn);
        B.setWorldVel(bvx + dx * jn, bvz + dz * jn);
        // A little spin from off-centre hits.
        const la = [Math.sin(A.h) * oa, Math.cos(A.h) * oa], lb = [Math.sin(B.h) * ob, Math.cos(B.h) * ob];
        const k = SPEC.mass / SPEC.iz * 0.5;
        A.r -= (la[1] * -dx * jn - la[0] * -dz * jn) * k;
        B.r -= (lb[1] * dx * jn - lb[0] * dz * jn) * k;
        A.impact = Math.max(A.impact, -rel); B.impact = Math.max(B.impact, -rel);
      }
    }
  }
}
