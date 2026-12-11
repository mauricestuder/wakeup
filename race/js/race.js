// Race rules: grid, start lights, lap counting, positions, results.
// Pure JS so a whole race can be simulated in Node.
import { Car, collideCars } from './car.js';
import { AIDriver, buildRacingLine } from './ai.js';
import { placeHazards, checkHazards } from './hazards.js';

export const BOT_NAMES = ['Lea Imhof', 'Nico Brandt', 'Sara Vogel', 'Jonas Frey', 'Mia Keller', 'Tim Huber', 'Ana Ruiz', 'Luca Moser'];
export const SKILL = { easy: 0.78, medium: 0.88, hard: 0.965 };
export const DT = 1 / 240;
export const N_CARS = 6;
// Betting races: every car and driver is identical. Each car's pace drifts at
// random and sometimes it pushes hard for a few seconds, so overtakes happen
// and nobody is a favourite.
export const SPECTATE = { skill: 0.9, pace: [0.91, 1.01], push: [1.07, 1.13], pushP: 0.35, hold: [2, 6], tow: 1.04, towGap: 30 };
// Ovals: tuck in right behind another car and its slipstream pulls you along.
export const DRAFT = { boost: 1.06, gap: 28, lat: 2.6 };
const rnd = (r) => r[0] + Math.random() * (r[1] - r[0]);

export class Race {
  // opts: { laps, difficulty, playerAuto (AI drives the player too),
  //         spectate (six bots, no player: for betting) }
  constructor(track, opts) {
    this.track = track;
    this.laps = opts.laps;
    this.spectate = !!opts.spectate;
    this.playerAuto = !!opts.playerAuto || this.spectate;
    this.line = buildRacingLine(track);
    this.cars = [];
    this.drivers = [];
    this.time = 0;          // race clock (starts at the green light)
    this.phase = 'grid';    // grid → lights → racing → done
    this.lightsT = 0;
    this.lights = 0;        // 0..5 red lights on
    this.goDelay = 0.4 + Math.random() * 1.0;
    this.finishOrder = [];

    const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
    const base = SKILL[opts.difficulty] ?? SKILL.medium;
    const N = N_CARS;
    for (let k = 0; k < N; k++) {
      const isPlayer = !this.spectate && k === N - 1; // player starts at the back
      const car = new Car(track);
      const row = Math.floor(k / 2), col = k % 2;
      const s = track.length - 12 - row * 9 - col * 4.5;
      car.place(s, col ? 2.8 : -2.8);
      car.name = isPlayer ? 'You' : names[k];
      car.isPlayer = isPlayer;
      car.index = k;
      car.grid = k; // 0 = pole
      car.dist = s - track.length;  // negative until the line is crossed
      car.lastS = car.q.s;
      car.lapStart = 0; car.lapTimes = []; car.best = Infinity;
      car.finished = false; car.finishTime = 0;
      car.wrongT = 0;
      this.cars.push(car);
      // Bots get a spread of skill so the field strings out.
      const skill = this.spectate ? SPECTATE.skill
        : base * (1.03 - 0.025 * k) + (Math.random() - 0.5) * 0.015;
      car.skill = isPlayer ? SKILL.hard : skill;
      const ai = new AIDriver(car, track, this.line, isPlayer ? SKILL.hard : skill, this.spectate || !!track.def.draft);
      car.pace = 1; car.paceT = rnd(SPECTATE.hold); car.pushing = false;
      this.drivers.push(ai);
    }
    this.player = this.cars[N - 1]; // when spectating: the car being watched
    // Betting races: oil slicks and nitro pads on the track.
    this.hazards = this.spectate ? placeHazards(track, this.line) : [];
    this.order = this.cars.slice();
  }

  // Speed factor from the car ahead: a tow in betting races, a proper draft on ovals.
  towOf(car) {
    const oval = !!this.track.def.draft;
    for (const o of this.cars) {
      if (o === car) continue;
      const g = o.dist - car.dist;
      if (g > 2 && g < (oval ? DRAFT.gap : SPECTATE.towGap) && (!oval || Math.abs(o.q.lat - car.q.lat) < DRAFT.lat)) return oval ? DRAFT.boost : SPECTATE.tow;
    }
    return 1;
  }

  startLights() { this.phase = 'lights'; this.lightsT = 0; }

  get leaderLap() { return Math.min(this.laps, Math.max(1, Math.floor(this.order[0].dist / this.track.length) + 1)); }

  // Advance one fixed physics step.
  step() {
    const dt = DT;
    const L = this.track.length;
    if (this.phase === 'lights') {
      this.lightsT += dt;
      this.lights = Math.min(5, Math.floor(this.lightsT / 0.8));
      if (this.lightsT >= 4 + this.goDelay) { this.phase = 'racing'; this.lights = 0; this.time = 0; this.onGo?.(); }
    }
    const racing = this.phase === 'racing' || this.phase === 'done';
    if (racing) this.time += dt;

    for (let k = 0; k < this.cars.length; k++) {
      const car = this.cars[k], ai = this.drivers[k];
      if (!car.isPlayer || this.playerAuto || car.finished) {
        ai.update(dt, this.cars, this.time, racing);
        if (car.finished) car.input.throttle *= 0.5; // cool-down lap
      }
      car.step(dt, this.track.def.grip, !racing);
    }
    collideCars(this.cars);

    // Progress along the lap (continuous, so the line is only crossed by driving).
    for (const car of this.cars) {
      let ds = car.q.s - car.lastS;
      if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
      car.lastS = car.q.s;
      if (car.respawned) { car.respawned = false; }
      if (racing && this.hazards.length) checkHazards(car, this.hazards, L);
      const before = car.dist;
      car.dist += ds;
      if (!racing || car.finished) continue;
      const lapBefore = Math.floor(before / L), lapNow = Math.floor(car.dist / L);
      if (lapNow > lapBefore && lapNow >= 1 && lapNow > car.lapTimes.length) {
        const lt = this.time - car.lapStart;
        car.lapTimes.push(lt); car.lapStart = this.time;
        car.best = Math.min(car.best, lt);
        this.onLap?.(car, lapNow);
        if (lapNow >= this.laps) {
          car.finished = true; car.finishTime = this.time;
          this.finishOrder.push(car);
          this.onFinish?.(car, this.finishOrder.length);
          if (car.isPlayer || (this.spectate && this.finishOrder.length === N_CARS)) this.phase = 'done';
        }
      }
      // Wrong way detection.
      const fw = Math.sin(car.h) * car.q.tx + Math.cos(car.h) * car.q.tz;
      car.wrongT = fw < -0.3 && Math.abs(car.u) > 2 ? car.wrongT + dt : 0;
    }

    this.order = this.cars.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.dist - a.dist;
    });

    // Betting races: random pace swings and pushes.
    if (racing && this.spectate) {
      for (let k = 0; k < this.cars.length; k++) {
        const car = this.cars[k], ai = this.drivers[k];
        if (car.finished) { car.power = 1; ai.boost = 1; car.pushing = false; continue; }
        car.paceT -= dt;
        if (car.paceT <= 0) {
          car.pushing = Math.random() < SPECTATE.pushP;
          car.pace = rnd(car.pushing ? SPECTATE.push : SPECTATE.pace);
          car.paceT = rnd(SPECTATE.hold);
        }
        // DRS-style tow: a car close behind gets a little extra.
        const tow = this.towOf(car);
        car.drafting = tow > 1;
        car.power = car.pace * tow; ai.boost = car.pace * tow;
      }
    } else if (racing && this.track.def.draft) {
      for (const car of this.cars) {
        const tow = car.finished ? 1 : this.towOf(car);
        car.drafting = tow > 1; car.power = tow;
      }
    }

    // Gentle rubber band: bots far ahead of the player ease off a touch.
    if (racing && !this.playerAuto) {
      for (let k = 0; k < this.cars.length; k++) {
        const ai = this.drivers[k], car = this.cars[k];
        if (!ai || car.isPlayer) continue;
        const gap = car.dist - this.player.dist;
        ai.boost = (gap > 150 ? 0.97 : gap < -150 ? 1.02 : 1) * car.power;
      }
    }
  }

  positionOf(car) { return this.order.indexOf(car) + 1; }

  // Results table; cars still running get an estimated time.
  results() {
    const L = this.track.length, total = this.laps * L;
    return this.order.map((car) => {
      let time = car.finishTime, est = false;
      if (!car.finished) {
        const avg = Math.max(10, car.dist / Math.max(1, this.time));
        time = this.time + Math.max(0, total - car.dist) / avg; est = true;
      }
      return { name: car.name, index: car.index, isPlayer: car.isPlayer, time, est, best: car.best, color: car.color };
    }).sort((a, b) => a.time - b.time);
  }
}
