// Sim-lite single-seater physics: bicycle model with load-dependent tyres,
// combined slip (friction circle), downforce and drag, 8-speed gearbox,
// optional ABS / traction control / steering assist. SI units.
import { locate, heightAt, surfaceAt, SURF, ROAD_HALF } from './trackData.js';

const G = 9.81, RHO = 1.225;
export const SPEC = {
  mass: 800,          // car + driver, low fuel
  a: 1.6, b: 2.0,     // CG to front / rear axle (m)
  cgH: 0.30,
  Iz: 1100,
  track: 1.6,
  wheelR: 0.36,
  ClA: 4.0, aeroFront: 0.42, CdA: 1.40,
  mu: 1.72,           // slick tyre peak friction on dry asphalt
  tyreB: 14, tyreC: 1.45, // Pacejka-ish shape (peak slip ~7.6 deg)
  brakeMax: 48000, brakeBias: 0.60,
  idle: 4000, redline: 12300, limiter: 12500,
  ratios: [], finalEff: 0.92,
  shiftTime: 0.06,
};
for (let n = 0; n < 8; n++) SPEC.ratios.push(19.8 * Math.pow(4.95 / 19.8, n / 7));
export const ALPHA_PEAK = Math.tan(Math.PI / 2 / SPEC.tyreC) / SPEC.tyreB;

const SURF_MU = [1.0, 0.92, 0.55, 0.42];
const SURF_ROLL = [0.015, 0.02, 0.07, 0.35]; // x m g, extra rolling drag

function torque(rpm) {
  const x = (rpm - 10000) / 9000;
  return 620 * Math.max(0.3, 1 - x * x);
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Car {
  constructor(td) {
    this.td = td;
    this.reset(td.startIndex);
  }

  reset(i, d = 0, speed = 0) {
    const td = this.td;
    this.x = td.px[i] + td.lx[i] * d;
    this.z = td.pz[i] + td.lz[i] * d;
    this.psi = td.head[i];
    this.vx = speed; this.vy = 0; this.r = 0;
    this.gear = 0; this.rpm = SPEC.idle; this.shiftT = 0;
    this.steer = 0; this.delta = 0;
    this.axL = 0; this.ayL = 0;
    this.loc = locate(td, this.x, this.z, -1);
    this.y = heightAt(td, this.loc.s);
    this.pitch = 0; this.roll = 0;
    this.wheelSpin = 0;
    this.surf = [0, 0, 0, 0];
    this.slip = 0; this.lockF = false; this.spinR = false;
    this.offTrack = false; this.hit = 0;
    this.limiterOn = false;
    this.bump = 0;
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  shift(dir) {
    const g = clamp(this.gear + dir, 0, 7);
    if (g !== this.gear) { this.gear = g; this.shiftT = SPEC.shiftTime; }
  }

  // input: throttle, brake 0..1, steer -1..1 (+ left); assists: {autoGear, abs, tc, steerAssist}
  step(dt, input, assists) {
    const S = SPEC, td = this.td;
    const m = S.mass, L = S.a + S.b;
    const vx = this.vx, vy = this.vy, r = this.r;
    const v = Math.hypot(vx, vy);

    // ---- where are the wheels?
    const loc = this.loc;
    const i = loc.i;
    const sp = Math.sin(this.psi), cp = Math.cos(this.psi);
    const fx = sp, fz = cp, lfx = cp, lfz = -sp; // forward and left in world
    const half = S.track / 2;
    const wheelD = [];
    const mus = [];
    let roll = 0, onKerb = 0;
    for (let w = 0; w < 4; w++) {
      const ax = w < 2 ? S.a : -S.b, side = w % 2 === 0 ? 1 : -1;
      const wx = this.x + fx * ax + lfx * half * side, wz = this.z + fz * ax + lfz * half * side;
      const d = (wx - td.px[i]) * td.lx[i] + (wz - td.pz[i]) * td.lz[i];
      const s = surfaceAt(td, i, d);
      this.surf[w] = s; wheelD.push(d);
      mus.push(SURF_MU[s]); roll += SURF_ROLL[s] / 4;
      if (s === SURF.KERB) onKerb++;
      if (s === SURF.GRAVEL) roll += 0.0 * v;
    }
    // all four wheels past the white line on one side = off the track
    this.offTrack = wheelD.every((d) => d > ROAD_HALF) || wheelD.every((d) => d < -ROAD_HALF);
    this.bump = onKerb ? 1 : (this.surf.some((s) => s >= SURF.GRASS) ? 0.6 : 0);

    // ---- aero and loads
    const q = 0.5 * RHO * vx * Math.abs(vx);
    const DF = Math.max(0, q) * S.ClA;
    const drag = q * S.CdA;
    const Wf = m * G * S.b / L, Wr = m * G * S.a / L;
    const dW = m * this.axL * S.cgH / L;
    const Fzf = Math.max(300, Wf + DF * S.aeroFront - dW);
    const Fzr = Math.max(300, Wr + DF * (1 - S.aeroFront) + dW);
    const loadSens = (Fz) => 1 - 0.10 * clamp((Fz / 2 - 2500) / 10000, 0, 1);
    const muF = S.mu * (mus[0] + mus[1]) / 2 * loadSens(Fzf);
    const muR = S.mu * 1.06 * (mus[2] + mus[3]) / 2 * loadSens(Fzr); // wider rears
    const Cf = muF * Fzf, Cr = muR * Fzr;

    // ---- steering (speed-sensitive lock, optional slip-limiting assist)
    this.steer = input.steer;
    const maxDelta = 0.34 / (1 + Math.abs(vx) / 55);
    let delta = this.steer * maxDelta;
    const vxa = Math.max(Math.abs(vx), 3);
    const betaF = Math.atan2(vy + S.a * r, vxa);
    if (assists.steerAssist && vx > 8) {
      const lim = ALPHA_PEAK * 1.05;
      delta = clamp(delta, betaF - lim, betaF + lim);
    }
    // rate limit actual wheel angle a little (rack inertia)
    const dMax = 3.0 * dt;
    this.delta += clamp(delta - this.delta, -dMax, dMax);
    delta = this.delta;

    // ---- engine / gearbox
    if (this.shiftT > 0) this.shiftT -= dt;
    const ratio = S.ratios[this.gear];
    const wheelW = vx / S.wheelR;
    let rpm = wheelW * ratio * 60 / (2 * Math.PI);
    const launching = this.gear === 0 && rpm < 7500;
    if (launching) rpm = Math.max(rpm, S.idle + input.throttle * 4500);
    rpm = Math.max(S.idle, rpm);
    if (assists.autoGear) {
      if (rpm > S.redline - 200 && this.gear < 7 && this.shiftT <= 0) this.shift(1);
      else if (this.gear > 0 && this.shiftT <= 0) {
        const lowerRpm = wheelW * S.ratios[this.gear - 1] * 60 / (2 * Math.PI);
        const down = input.brake > 0.1 ? 11000 : 9800;
        if (lowerRpm < down) this.shift(-1);
      }
    }
    this.limiterOn = rpm >= S.limiter;
    let drive = 0;
    if (this.shiftT <= 0 && !this.limiterOn && vx > -1) {
      drive = input.throttle * torque(rpm) * ratio * S.finalEff / S.wheelR;
    }
    if (input.throttle < 0.05 && vx > 2) drive -= 0.12 * 620 * ratio / S.wheelR * (rpm / 12000) * 0.5; // engine braking
    this.rpm += (Math.min(rpm, S.limiter + 80) - this.rpm) * Math.min(1, dt * 30);
    if (this.limiterOn) this.rpm = S.limiter - Math.random() * 300;

    // ---- brakes
    const dir = vx >= 0 ? 1 : -1;
    let Bf = input.brake * S.brakeMax * S.brakeBias;
    let Br = input.brake * S.brakeMax * (1 - S.brakeBias);
    this.lockF = false; this.spinR = false;
    let FxF, FxR;
    if (assists.abs) { Bf = Math.min(Bf, 0.9 * Cf); Br = Math.min(Br, 0.7 * Cr); }
    if (Bf > Cf && Math.abs(vx) > 1) { FxF = -0.8 * Cf * dir; this.lockF = true; }
    else FxF = -Bf * Math.min(1, Math.abs(vx) * 2) * dir;
    let rearLong = drive - Br * Math.min(1, Math.abs(vx) * 2) * dir;

    // ---- lateral tyre forces
    const alphaF = betaF - delta;
    const alphaR = Math.atan2(vy - S.b * r, vxa);
    const shape = (al) => Math.sin(S.tyreC * Math.atan(S.tyreB * Math.abs(al))) * Math.sign(al);
    let FyF = -Cf * shape(alphaF);
    let FyR = -Cr * shape(alphaR);

    if (assists.tc && rearLong > 0) {
      const room = Math.sqrt(Math.max(0, Cr * Cr - (FyR * 0.9) ** 2));
      rearLong = Math.min(rearLong, room * 0.95);
    }
    if (Math.abs(rearLong) > Cr) {
      // wheelspin or rear lock: sliding friction, lateral grip collapses
      rearLong = Math.sign(rearLong) * Cr * 0.85;
      FyR *= 0.3;
      this.spinR = true;
    } else {
      FyR *= Math.sqrt(Math.max(0, 1 - (rearLong / Cr) ** 2));
    }
    if (this.lockF) FyF *= 0.15;
    else FyF *= Math.sqrt(Math.max(0, 1 - (FxF / Cf) ** 2));
    FxR = rearLong;

    // ---- slope and rolling resistance
    const slopeAlong = td.slope[i] * (fx * td.tx[i] + fz * td.tz[i]);
    const Fgrade = -m * G * slopeAlong;
    const Froll = roll * m * G * Math.min(1, Math.abs(vx) / 2) * dir;

    // ---- integrate (body frame: x forward, y left, yaw + left)
    const cd = Math.cos(delta), sd = Math.sin(delta);
    const Fx = FxR + FxF * cd - FyF * sd - drag - Froll + Fgrade;
    const Fy = FyR + FyF * cd + FxF * sd;
    const Mz = S.a * (FyF * cd + FxF * sd) - S.b * FyR;
    let nvx = vx + (Fx / m + r * vy) * dt;
    let nvy = vy + (Fy / m - r * vx) * dt;
    let nr = r + (Mz / S.Iz) * dt;

    // low speed: blend to a kinematic model (tyre model is singular at standstill)
    const kb = clamp((Math.abs(nvx) - 1.5) / 4, 0, 1);
    const rKin = nvx * Math.tan(delta) / L;
    nr = rKin + (nr - rKin) * kb;
    nvy *= kb;
    // brakes hold the car, no creeping backwards
    if (input.brake > 0.05 && Math.abs(nvx) < 0.4 && input.throttle < 0.05) nvx = 0;
    if (nvx < 0 && input.throttle > 0.05) nvx = Math.max(nvx, 0);
    if (input.reverse && Math.abs(nvx) < 3) { nvx = Math.max(-4, nvx - 3 * dt); }

    this.vx = nvx; this.vy = nvy; this.r = nr;
    this.axL += ((Fx / m) - this.axL) * Math.min(1, dt * 12);
    this.ayL += ((Fy / m) - this.ayL) * Math.min(1, dt * 12);
    this.psi += nr * dt;
    this.x += (fx * nvx + lfx * nvy) * dt;
    this.z += (fz * nvx + lfz * nvy) * dt;

    // ---- locate on track, barriers
    this.loc = locate(td, this.x, this.z, loc.i);
    const L2 = this.loc;
    const wall = L2.d > 0 ? td.wallL[L2.i] : td.wallR[L2.i];
    const lim = wall - 1.1;
    this.hit = 0;
    if (Math.abs(L2.d) > lim) {
      const sgn = Math.sign(L2.d);
      const nx = td.lx[L2.i] * sgn, nz = td.lz[L2.i] * sgn;  // outward normal
      const over = Math.abs(L2.d) - lim;
      this.x -= nx * over; this.z -= nz * over;
      // world velocity
      let wvx = fx * this.vx + lfx * this.vy, wvz = fz * this.vx + lfz * this.vy;
      const vn = wvx * nx + wvz * nz;
      if (vn > 0) {
        wvx -= 1.25 * vn * nx; wvz -= 1.25 * vn * nz;
        const tvx = wvx - (wvx * nx + wvz * nz) * nx, tvz = wvz - (wvx * nx + wvz * nz) * nz;
        const keep = 0.8;
        wvx = (wvx - tvx) + tvx * keep; wvz = (wvz - tvz) + tvz * keep;
        this.hit = Math.min(1, vn / 15);
        this.r *= 0.4;
      }
      this.vx = wvx * fx + wvz * fz;
      this.vy = wvx * lfx + wvz * lfz;
      this.loc = locate(td, this.x, this.z, L2.i);
    }

    // ---- pose
    this.y = heightAt(td, this.loc.s);
    const grade = td.slope[this.loc.i] * (fx * td.tx[this.loc.i] + fz * td.tz[this.loc.i]);
    this.pitch = -Math.atan(grade) + clamp(-this.axL * 0.0016, -0.02, 0.02);
    this.roll = clamp(this.ayL * 0.0012, -0.03, 0.03);
    this.wheelSpin += (this.vx / S.wheelR) * dt;

    // tyre noise amount
    const sl = Math.max(Math.abs(alphaF), Math.abs(alphaR)) / ALPHA_PEAK;
    this.slip = clamp((sl - 0.75) * 2, 0, 1) * clamp(v / 10, 0, 1);
    if (this.lockF || this.spinR) this.slip = Math.max(this.slip, 0.8 * clamp(v / 8, 0, 1));
  }
}
