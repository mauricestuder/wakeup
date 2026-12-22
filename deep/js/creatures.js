// All animals: how they move, what they do to you, and what they react to.
import * as THREE from 'three';
import { CREATURES } from './data.js';
import { density, normal2, ground, clearLine, RUBBLE } from './map.js';
import { rng, damp, clamp, lerp } from './noise.js';
import { S, stat } from './state.js';
import { model, parts } from './assets.js';
import { mat } from './water.js';
import { sfx } from './audio.js';

const MOVE = {
  turtle: { move: 'flap', spd: 2.1, amp: 1.0 }, manta: { move: 'flap', spd: 1.7, amp: 1.1 }, jelly: { move: 'pulse', spd: 2.2 }, nautilus: { move: 'swim', spd: 3, amp: .3, wav: 2 },
  shark: { move: 'swim', spd: 4, amp: .75, wav: .9 }, whale: { move: 'whale', spd: 1.1, amp: 1.7, wav: .3 }, glowsquid: { move: 'swim', spd: 3.4, amp: .35, wav: 3 }, dumbo: { move: 'flap', spd: 2.6, amp: .5 },
  crab: { move: 'swim', spd: 5, amp: .25, wav: 2 }, viper: { move: 'swim', spd: 5, amp: .4, wav: 1.8 }, squid: { move: 'swim', spd: 2.1, amp: 1.0, wav: .8 }, siphon: { move: 'swim', spd: 1.2, amp: .9, wav: .6 }, angler: { move: 'swim', spd: 2.2, amp: .9, wav: .6 },
};
const wrapA = (d) => Math.atan2(Math.sin(d), Math.cos(d));
let R = rng(42);

function openSpot(h, r = 2.5) {
  for (let i = 0; i < 400; i++) { const x = lerp(h[0], h[1], R()), y = lerp(h[2], h[3], R()); if (density(x, y) > r) return [x, y]; }
  return [(h[0] + h[1]) / 2, (h[2] + h[3]) / 2];
}

class Animal {
  constructor(id, i, scene) {
    const d = CREATURES[id]; this.id = id; this.d = d; this.h = d.home[i % d.home.length]; [this.x, this.y] = openSpot(this.h, d.floor ? 1 : d.far ? 0 : 3);
    this.z = d.far ? -27 : id === 'fusilier' ? -2 : -1 - R() * 5; this.z0 = this.z; this.vx = this.vy = 0; this.f = R() < .5 ? 1 : -1; this.yaw = this.f > 0 ? 4.4 : 1.88; this.pt = 0; this.t = R() * 20; this.goal = null; this.st = 'calm'; this.tm = 0; this.cool = 0; this.sc = d.scale * (.85 + R() * .3);
    if (['squid', 'angler', 'whale'].includes(id)) this.sc = d.scale;
    this.o = new THREE.Group(); this.o.rotation.order = 'YXZ';
    if (id === 'fusilier') this.swarm(scene); else { this.m = model(id, { ...MOVE[id], ph: R() * 6 }, true); this.m.scale.setScalar(this.sc); this.o.add(this.m); if (id === 'whale') this.m.traverse((q) => { q.castShadow = false; }); }
    scene.add(this.o); if (id === 'angler') this.setupAngler();
    if (id === 'crab') { const g = ground(this.x, this.y, -2, 60); this.y = g ?? this.y; this.z = -2.2; }
  }
  swarm(scene) {
    const n = 46; this.fish = [];
    for (let i = 0; i < n; i++) this.fish.push({ a: R() * 6.28, b: R() * 6.28, r: .6 + R() * 3.2, s: .7 + R() * .5, x: this.x, y: this.y, z: this.z, k: 1.3 + R() * 2.2, f: 1, q: 4.4, p: 0 });
    this.im = parts('fusilier').map(([g, , mn]) => { const o = new THREE.InstancedMesh(g, mat(mn, { move: 'swim', spd: 12, amp: .22, wav: 2.4 }), n); o.frustumCulled = false; scene.add(o); return o; });
  }
  setupAngler() {
    const n = {}; this.m.traverse((q) => { if (q.name) n[q.name] = q; }); this.n = n; n.bulb.material = mat('glow', { id: 'bulb', glow: 4 }); this.eye = n.eyes.material = mat('glow', { id: 'eyes', glow: .5 });
    this.st = 'lure'; this.aware = 0;
  }
  // steer towards a point; keeps away from walls
  go(tx, ty, sp, dt, k = 1.4) {
    let dx = tx - this.x, dy = ty - this.y; const l = Math.hypot(dx, dy) || 1; dx = dx / l * sp; dy = dy / l * sp;
    if (!this.d.far && !this.d.floor) { const m = Math.min(4, 1 + this.d.len * .28), q = density(this.x, this.y); if (q < m) { const n = normal2(this.x, this.y), p = (m - q) / m; dx += n[0] * sp * p * 1.8; dy += n[1] * sp * p * 1.8; } }
    this.vx = damp(this.vx, dx, k, dt); this.vy = damp(this.vy, dy, k, dt);
  }
  wander(dt, sp) {
    this.tm -= dt; if (!this.goal || this.tm < 0 || Math.hypot(this.goal[0] - this.x, this.goal[1] - this.y) < 3) { this.tm = 7 + R() * 9; for (let i = 0; i < 12; i++) { const g = openSpot(this.h); this.goal = g; if (Math.hypot(g[0] - this.x, g[1] - this.y) < 60 && (this.d.far || clearLine(this.x, this.y, ...g))) break; } }
    this.go(this.goal[0], this.goal[1], sp, dt, .9);
  }
  update(dt, G) {
    const s = G.sub, dx = s.x - this.x, dy = s.y - this.y, D = Math.hypot(dx, dy), d = this.d; this.t += dt; this.dist = D; this.cool -= dt;
    const far = D > 85 && !['squid', 'angler', 'whale'].includes(this.id); this.o.visible = !far; if (this.im) for (const o of this.im) o.visible = !far; if (far) return;
    const f = this['do_' + this.id]; f ? f.call(this, dt, G, dx, dy, D) : this.wander(dt, d.speed);
    this.x += this.vx * dt; this.y += this.vy * dt; if (this.y > -3) { this.y = -3; this.vy = Math.min(0, this.vy); }
    if (!d.far && !d.floor && !this.im) { const q = density(this.x, this.y); if (q < 1.2) { const n = normal2(this.x, this.y); this.x += n[0] * (1.2 - q); this.y += n[1] * (1.2 - q); } }
    if (this.id !== 'jelly' && this.id !== 'crab') {
      const v = Math.hypot(this.vx, this.vy); if (Math.abs(this.vx) > .25 * Math.max(.6, v * .5)) this.f = Math.sign(this.vx); if (this.face) this.f = this.face;
      this.yaw = damp(this.yaw, this.f > 0 ? (this.yR ?? 4.4) : (this.yL ?? 1.88), this.turn ?? 3, dt); this.pt = damp(this.pt, this.aimPitch ?? Math.atan2(this.vy, Math.abs(this.vx) + 1.2) * .8, 3, dt);
      this.o.rotation.set(this.pt, this.yaw, 0);
    }
    this.o.position.set(this.x, this.y + (d.floor ? 0 : Math.sin(this.t * .8) * .15), this.z);
  }
  do_fusilier(dt, G, dx, dy, D) {
    const flee = D < 5.5; this.wander(dt, this.d.speed * (flee ? 2 : 1)); if (flee) { this.vx -= dx / D * dt * 16; this.vy -= dy / D * dt * 10; }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), C = new THREE.Vector3(), g = clamp(1.25 - Math.hypot(this.vx, this.vy) * .08, .5, 1.2);
    this.fish.forEach((q, i) => {
      const a = q.a + this.t * .7 * q.s, tx = this.x + Math.cos(a) * q.r * 1.7 * g, ty = this.y + Math.sin(a * 1.3 + q.b) * q.r * .8 * g, tz = this.z + Math.sin(a + q.b) * q.r * .9, ox = q.x, oy = q.y;
      q.x = damp(q.x, tx, q.k, dt); q.y = damp(q.y, ty, q.k, dt); q.z = damp(q.z, tz, q.k, dt); const vx = (q.x - ox) / dt, vy = (q.y - oy) / dt;
      if (Math.abs(vx) > .5) q.f = Math.sign(vx); q.q = damp(q.q, q.f > 0 ? 4.6 : 1.68, 7, dt); q.p = damp(q.p, clamp(vy * .13, -.7, .7), 5, dt);
      E.set(q.p, q.q, 0); M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E), C.setScalar(this.d.scale * q.s)); for (const o of this.im) o.setMatrixAt(i, M);
    }); for (const o of this.im) o.instanceMatrix.needsUpdate = true;
  }
  do_turtle(dt, G, dx, dy, D) { this.wander(dt, this.d.speed); this.z = damp(this.z, this.z0, 1, dt); }
  do_manta(dt) { this.wander(dt, this.d.speed); this.o.rotation.z = 0; this.yR = 4.25; this.yL = 2.03; }
  do_jelly(dt, G, dx, dy, D) {
    this.home ||= [this.x, this.y]; const p = Math.sin(this.t * 2.2 + 1); this.vy = damp(this.vy, (this.home[1] + Math.sin(this.t * .23) * 5 - this.y) * .12 + Math.max(0, p) * .5 - .15, 2, dt); this.vx = damp(this.vx, (this.home[0] + Math.sin(this.t * .17 + 2) * 6 - this.x) * .1, 1, dt);
    this.o.rotation.set(0, this.t * .15, -this.vx * .25); this.z = damp(this.z, -.6 + Math.sin(this.t * .3) * 1.2, 1, dt);
    if (D < 2.9 && Math.abs(this.z) < 2 && this.cool < 0 && !G.sub.docked) { this.cool = 2.2; sfx.sting(); G.sub.hurt(7, 'Jellyfish are pretty, but they sting', G); G.sub.vx += dx / D * 6; G.sub.vy += dy / D * 6; }
  }
  do_nautilus(dt, G, dx, dy, D) { if (D < 7 && G.sub.noise > .55) { this.go(this.x - dx, this.y - dy, 5, dt, 3); this.face = Math.sign(dx) || 1; } else { this.wander(dt, this.d.speed); this.face = 0; } }
  do_shark(dt, G, dx, dy, D) {
    if (this.st === 'bite') { this.go(G.sub.x, G.sub.y, 13, dt, 4); this.z = damp(this.z, 0, 4, dt); if (D < 3) { this.bite(G, 14, 'The shark was faster than you'); this.st = 'calm'; this.cool = 14; } if ((this.tm -= dt) < 0) { this.st = 'calm'; this.cool = 8; } return; }
    this.z = damp(this.z, this.z0, 1, dt);
    if (D < 13 && G.sub.boosting && this.cool < 0 && G.sub.vx * -dx + G.sub.vy * -dy > 0) { this.st = 'bite'; this.tm = 3; G.say('The shark feels your motor!', 1); return; }
    if (D < 26 && this.cool < 0) this.go(G.sub.x + Math.cos(this.t * .5) * 11, G.sub.y + 3 + Math.sin(this.t * .5) * 6, this.d.speed, dt); else this.wander(dt, this.d.speed);
  }
  do_whale(dt, G, dx, dy, D) {
    if (this.x > this.h[1]) this.dir = -1; if (this.x < this.h[0]) this.dir = 1; this.dir ||= 1; this.vx = damp(this.vx, this.dir * this.d.speed, .4, dt); this.vy = damp(this.vy, Math.sin(this.t * .12) * .8 + ((this.h[2] + this.h[3]) / 2 - this.y) * .05, .5, dt); this.turn = .5; this.yR = 4.6; this.yL = 1.68;
    if (D < 80 && this.cool < 0) { this.cool = 14 + R() * 12; if (G.zone < 2) sfx.whale(); }
  }
  do_glowsquid(dt, G, dx, dy, D) { if (D < 6) this.go(this.x - dx, this.y - dy, 8, dt, 4); else this.wander(dt, this.d.speed); this.face = -Math.sign(this.vx) || 1; this.aimPitch = -Math.atan2(this.vy, Math.abs(this.vx) + 1.2) * .8; }
  do_dumbo(dt) { this.wander(dt, this.d.speed); this.turn = 1.5; this.face = -Math.sign(this.vx) || 1; }
  do_crab(dt, G, dx, dy, D) {
    this.tm -= dt; if (this.tm < 0) { this.tm = 3 + R() * 5; this.dir = R() < .35 ? 0 : R() < .5 ? 1 : -1; } let sp = this.dir * this.d.speed; if (D < 6) sp = -Math.sign(dx) * 2.4;
    if (this.x < this.h[0]) sp = 1; if (this.x > this.h[1]) sp = -1; this.vx = damp(this.vx, sp, 3, dt); const g = ground(this.x + this.vx * dt * 6, this.y + 3, this.z, 9); if (g === null || Math.abs(g - this.y) > 2.5) { this.dir *= -1; this.vx = 0; } else this.y = damp(this.y, g, 6, dt); this.vy = 0;
    this.o.rotation.set(0, Math.PI + Math.sin(this.t) * .1, Math.sin(this.t * 7) * .03 * Math.abs(this.vx));
  }
  do_viper(dt, G, dx, dy, D) {
    if (this.st === 'bite') { this.go(G.sub.x + G.sub.face * 1.4, G.sub.y, 12, dt, 5); this.z = damp(this.z, 0, 5, dt); this.tm -= dt; if (D < 2.6) { this.bite(G, 7, 'Viperfish bit through your hull'); this.st = 'flee'; this.tm = 3; } else if (this.tm < 0) { this.st = 'calm'; this.cool = 6; } return; }
    if (this.st === 'flee') { this.go(this.x - dx, this.y - dy, 9, dt, 4); if ((this.tm -= dt) < 0) { this.st = 'calm'; this.cool = 12; } return; }
    if (D < 11 && this.cool < 0 && G.sub.lit > .5 && clearLine(this.x, this.y, G.sub.x, G.sub.y)) { this.seen = (this.seen || 0) + dt; this.vx *= 1 - dt * 3; this.vy *= 1 - dt * 3; this.face = Math.sign(dx); if (this.seen > 1.5) { this.st = 'bite'; this.tm = 2.2; this.seen = 0; } } else { this.seen = 0; this.face = 0; this.wander(dt, this.d.speed * .5); }
  }
  do_siphon(dt) { this.wander(dt, this.d.speed); this.turn = .6; this.z = damp(this.z, -3, 1, dt); this.yR = 4.6; this.yL = 1.68; }
  bite(G, n, why) { sfx.bite(); G.sub.hurt(n, why, G); G.sub.noise += .3; const l = this.dist || 1; G.sub.vx += (G.sub.x - this.x) / l * 5; G.sub.vy += (G.sub.y - this.y) / l * 5; }

  // The squid looks for your light. In the dark it loses you.
  do_squid(dt, G, dx, dy, D) {
    const s = G.sub, inHome = s.y < -122 && s.y > -186 && s.x > 100, lit = s.lit > .5 && !s.docked && !s.dead; this.aware ??= 0; this.danger = 0; this.turn = 2.2; this.face = 0; this.aimPitch = undefined;
    const see = inHome && lit && D < 48;
    if (this.st === 'calm') {
      this.wander(dt, 3.2); this.z = damp(this.z, -11, .6, dt); this.face = -Math.sign(this.vx) || 1;        // drifts backwards, in the background
      this.aware = clamp(this.aware + dt * (see && this.cool < 0 ? .055 + (1 - D / 48) * .09 : -.12)); this.danger = this.aware * .5;
      if (this.aware > .55 && !this.told) { this.told = 1; G.say(S.met.squid ? 'The giant squid has seen your light' : 'Something big has seen your light. Turn it off! (F)', 1); S.met.squid = 1; sfx.sting2(); } if (this.aware < .1) this.told = 0;
      if (this.aware >= 1) { this.st = 'hunt'; this.tm = 0; sfx.roar(); G.shake = .5; }
    } else if (this.st === 'hunt') {
      this.z = damp(this.z, -.5, 1.2, dt); this.danger = .6 + .4 * clamp(1 - D / 30); this.face = Math.sign(dx) || 1; this.aimPitch = Math.atan2(dy, Math.abs(dx)) * .9; const near = clamp((D - 7) / 10);
      if (lit && inHome) { this.lost = 0; this.lx = s.x; this.ly = s.y; } else this.lost = (this.lost || 0) + dt * (s.boosting ? .3 : 1);
      this.go(this.lx ?? s.x, (this.ly ?? s.y), lerp(9, 11.5, near) * (lit ? 1 : .7), dt, 1.8);
      if (this.lost > 3) { this.st = 'leave'; this.tm = 14; G.say('It lost you in the dark'); }
      if (D < 6.2 && Math.abs(this.z) < 3 && !s.docked && !s.dead) { this.st = 'grab'; s.held = this; this.dark = 0; this.tm = 0; sfx.bite(); G.shake = 1; G.say(S.tech.shock ? 'It holds you! Shock it (X) or turn off your light (F)' : 'It holds you! Turn off your light (F) and wait', 1); }
    } else if (this.st === 'grab') {
      this.danger = 1; this.face = Math.sign(dx) || 1; this.aimPitch = Math.atan2(dy, Math.abs(dx) + .5); this.x = damp(this.x, s.x - this.face * 5.4, 6, dt); this.y = damp(this.y, s.y, 6, dt); this.vx = this.vy = 0; this.z = damp(this.z, 0, 4, dt);
      s.shake = Math.max(s.shake, .35); s.x += Math.sin(this.t * 9) * dt * 1.2; this.tm += dt; if (this.tm > .8) { this.tm = 0; s.hurt(5, 'The giant squid crushed your submarine', G); sfx.creak(); }
      this.dark = lit ? 0 : this.dark + dt; if (this.dark > 2.2 || s.dead) this.release(G, 16);
    } else { this.z = damp(this.z, -13, .8, dt); this.go(this.x - dx, this.y + 10, 9, dt, 1.5); this.face = Math.sign(dx) || 1; if ((this.tm -= dt) < 0) { this.st = 'calm'; this.cool = 12; this.aware = 0; } }
  }
  release(G, t) { if (G.sub.held === this) G.sub.held = null; this.st = 'leave'; this.tm = t; this.aware = 0; this.lost = 0; if (this.id === 'angler') this.st = 'back'; for (let i = 0; i < 26; i++) G.puffs.add(this.x + (R() - .5) * 5, this.y + (R() - .5) * 3, R() * 2, (R() - .5) * 5, (R() - .5) * 3, 1, .5, 3.4, 1, '#05070c', .85, .7); }
  shocked(G) { this.m?.traverse((o) => { const u = o.material?.userData.u; if (u) { u.uHit.value = 1.5; setTimeout(() => { u.uHit.value = 0; }, 350); } }); if (this.id === 'squid') this.release(G, 28); else if (this.id === 'angler') { this.release(G, 12); this.aware = 0; } else { this.st = this.id === 'viper' ? 'flee' : 'calm'; this.tm = 4; this.cool = 15; } }

  // The anglerfish hangs in the dark behind its light and listens.
  do_angler(dt, G, dx, dy, D) {
    const s = G.sub, here = s.y < -236 && !s.docked && !s.dead, n = this.n; this.turn = 2.4; this.danger = 0; this.jaw ??= .1; let jaw = .12 + Math.sin(this.t * .8) * .04; this.yR = 4.25; this.yL = 2.03;
    const quiet = s.noise * clamp(1.25 - D / 55);
    if (this.st === 'lure') {
      this.home ||= [this.x, this.y]; this.tm -= dt; if (this.tm < 0) { this.tm = 30; if (D > 55) { let b = openSpot(this.h, 6); for (let i = 0; i < 30; i++) { const q = Math.hypot(b[0] - s.x, b[1] - s.y); if (q > 45 && q < 110) break; b = openSpot(this.h, 6); } this.home = b; [this.x, this.y] = b; } }
      this.vx = damp(this.vx, (this.home[0] - this.x) * .3, 1, dt); this.vy = damp(this.vy, (this.home[1] + Math.sin(this.t * .4) * 1.5 - this.y) * .3, 1, dt); this.face = Math.sign(dx) || 1; this.aimPitch = clamp(Math.atan2(dy, Math.abs(dx)) * .5, -.4, .4); this.z = damp(this.z, -3.5, 1, dt);
      this.aware = clamp(this.aware + dt * (here && D < 48 ? (quiet > .3 ? (quiet - .25) * .75 : -.09) + (D < 8.5 ? .5 : 0) : -.2)); this.danger = this.aware * .75 + (D < 28 ? .15 : 0); jaw += this.aware * .25;
      if (here && D < 34 && !S.met.angler) { S.met.angler = 1; G.say('A light down here? Move slowly. Whatever it is, it can hear you.', 1); sfx.sting2(); }
      if (this.aware >= 1) { this.st = 'charge'; this.tm = 6.5; sfx.roar(); G.shake = 1; G.flash(.2); }
    } else if (this.st === 'charge') {
      this.danger = 1; this.z = damp(this.z, -.3, 2.5, dt); this.face = Math.sign(dx) || 1; this.aimPitch = Math.atan2(dy, Math.abs(dx)) * .9; this.tm -= dt; jaw = .75 + Math.sin(this.t * 14) * .08; this.go(s.x, s.y, 14.5, dt, 2.2); s.shake = Math.max(s.shake, .1);
      if (D < 5.6 && here) { this.bite(G, 48, 'The anglerfish swallowed you whole'); s.vx += Math.sign(dx) * 12; G.shake = 1; this.st = 'back'; this.tm = 7; } else if (this.tm < 0 || !here) { this.st = 'back'; this.tm = 6; }
    } else { this.aware = 0; jaw = .2; this.danger = .4; this.z = damp(this.z, -9, 1, dt); this.go(this.x - dx, this.y - dy * .3 - 2, 8, dt, 1.2); if ((this.tm -= dt) < 0) { this.st = 'lure'; this.tm = 0; this.home = [this.x, this.y]; } }
    this.jaw = damp(this.jaw, jaw, 7, dt); n.jaw.rotation.x = n.jawteeth.rotation.x = -this.jaw; const w = Math.sin(this.t * 1.3) * .08; n.lure.rotation.set(w - this.jaw * .3, 0, Math.sin(this.t * .9) * .1); n.bulb.rotation.copy(n.lure.rotation);
    n.bulb.material.userData.u.uGlow.value = 3.4 + Math.sin(this.t * 2.2) * 1.2; this.eye.userData.u.uGlow.value = this.st === 'lure' ? .12 + this.aware * 1.6 : 2.4;
  }
}

export class Life {
  constructor(scene) { R = rng(42); this.all = []; for (const id in CREATURES) for (let i = 0; i < CREATURES[id].n; i++) this.all.push(new Animal(id, i, scene)); this.squid = this.all.find((a) => a.id === 'squid'); this.angler = this.all.find((a) => a.id === 'angler'); }
  update(dt, G) { this.danger = 0; for (const a of this.all) { a.update(dt, G); this.danger = Math.max(this.danger, a.danger || 0); } }
  calm() { for (const a of this.all) { if (a.st !== 'lure') a.st = 'calm'; a.aware = 0; a.cool = 10; if (a.id === 'angler') { a.st = 'lure'; a.tm = 0; } } }
}
