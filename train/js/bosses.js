// The bosses. All throw bombs that you can hit back; a cannon helps.
import * as THREE from 'three';
import { made, rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { BOSS, UNITS } from './data.js';
import { S, give } from './state.js';
import { centre } from './train.js';
import { damp, clamp } from './noise.js';
import { sfx } from './audio.js';

class Boss {
  constructor(G, id) { this.G = G; this.id = id; this.K = BOSS[id]; this.max = this.hp = this.K.hp * (1 + .1 * (S.sides || 0)); this.alive = true; this.t = 0; this.cd = 4; this.calls = 0; this.o = new THREE.Group(); G.scene.add(this.o); this.x = G.train.tail - 45; this.sx = 0; }
  hurt(n) { if (!this.alive) return; this.hp -= n; this.flash = 1; this.G.shake = Math.max(this.G.shake, .4); sfx.bossHit(); const m = this.mark(); this.G.fx.sparks(m.x, m.y, m.z, 12); if (this.hp <= 0) { this.alive = false; this.t = 0; this.G.bossDown(this); sfx.bossDown(); } }
  dying(dt, z) { if (Math.random() < dt * 5) { this.G.fx.boom(this.x + (Math.random() - .5) * this.w, 1 + Math.random() * this.h, z); sfx.boom(); } this.x -= dt * this.t * 5; this.o.rotation.z = Math.sin(this.t * 9) * .02; if (this.t > 5.5) { this.free(); this.G.life.boss = null; } }
  // where it aims: at you, or at the wagon you are in
  spot(q = 2.4) { const P = this.G.player, T = this.G.train; return clamp(P.x + (Math.random() - .5) * q * 2, T.tail + 1.4, -2.4); }
}
export class Chief extends Boss {
  constructor(G) { super(G, 'chief'); this.o.add(made('bosscar')); this.r = rig('chief'); this.r.o.position.set(-.3, .92, .1); this.o.add(this.r.o); this.w = 6; this.h = 3; this.z = 4.75; }
  mark() { return { x: this.x, y: 1.8, z: this.z, boss: true }; }
  step(dt) {
    this.t += dt; const G = this.G, T = G.train; if (!this.alive) { this.dying(dt, this.z); pose(this.r, 'down', dt); } else {
      const mid = (T.tail - 4) / 2; this.sx = mid + Math.sin(this.t * .33) * (-mid - 5); this.x += clamp((this.sx - this.x) * .9, -6, 10) * dt; this.cd -= dt; const p = this.hp / this.max;
      if (this.cd < 0 && this.t > 3) { this.cd = this.K.every * (p < .5 ? .78 : 1) * (S.hard ? .9 : 1); this.r.swing = 1; G.life.bomb(this.x + 2, 2.7, this.z, this.spot(), this, 'bomb', this.K.fuse); G.fx.smoke(this.x + 2.2, 2.8, this.z, .5, { l: .8 }); sfx.mortar(); }
      if ((p < .66 && this.calls < 1) || (p < .33 && this.calls < 2)) { this.calls++; G.life.raid({ foes: this.calls > 1 ? ['raider', 'torcher'] : ['raider'], by: 'car' }); const c = G.life.cars[G.life.cars.length - 1]; c.x = T.tail - 20; G.say(this.calls > 1 ? '"Get them! All of you!"' : '"Boys! Get on that train!"', 3); } pose(this.r, 'idle', dt, { face: -1 }); }
    if (Math.random() < dt * 14) G.fx.smoke(this.x - 2.2, 3.3, this.z, .7, { s: .5, l: 1.2 }); this.o.position.set(this.x, .02 + Math.sin(this.t * 13) * .015, this.z);
  }
  free() { this.o.removeFromParent(); dropRig(this.r); }
}
export class Iron extends Boss {
  constructor(G) { super(G, 'iron'); this.z = -5.4; this.cars = ['ironcar', 'ironcar', 'ironhead'].map((n, i) => { const g = made(n); g.position.x = -11.8 + i * 11.8; this.o.add(g); return g; }); this.guns = [-11.8, 0].map((x) => { const g = made('irongun'); g.position.set(x, 5.75, 1); this.o.add(g); g.rotation.order = 'YXZ'; return g; }); this.w = 30; this.h = 5; this.n = 0; this.x = G.train.tail - 62; }
  mark() { const i = this.n % 2; return { x: this.x + [-11.8, 0][i], y: 5.7, z: this.z + 1, boss: true }; }
  step(dt) {
    this.t += dt; const G = this.G, T = G.train; if (!this.alive) this.dying(dt, this.z + 1.6); else {
      const mid = T.tail / 2 + 4; this.sx = mid + Math.sin(this.t * .27) * 9; this.x += clamp((this.sx - this.x) * .7, -5, 12) * dt; this.cd -= dt; const p = this.hp / this.max;
      if (this.cd < 0 && this.t > 5) { this.cd = this.K.every * (p < .4 ? .72 : 1) * (S.hard ? .9 : 1); this.n++; const g = this.guns[this.n % 2], q = p < .5 && this.n % 3 === 0 ? 2 : 1; for (let i = 0; i < q; i++) G.life.bomb(this.x + g.position.x, 6.4, this.z + 3, this.spot(i ? 7 : 2.4), this, 'bomb', this.K.fuse); g.userData.k = 1; G.fx.smoke(this.x + g.position.x, 6.6, this.z + 3.4, .4, { l: 1 }); G.fx.sparks(this.x + g.position.x, 6.5, this.z + 3.3, 8); sfx.mortar(); }
      if ((p < .7 && this.calls < 1) || (p < .4 && this.calls < 2)) { this.calls++; G.life.raid({ foes: this.calls > 1 ? ['bruiser', 'raider'] : ['raider', 'torcher'], by: this.calls > 1 ? 'car' : 'horse' }); } }
    for (const g of this.guns) { g.userData.k = Math.max(0, (g.userData.k || 0) - dt * 2); g.rotation.y = damp(g.rotation.y, -Math.PI / 2 + clamp((G.player.x - this.x - g.position.x) * .06, -.7, .7), 4, dt); g.rotation.z = .3; g.position.z = 1 - g.userData.k * .7; }
    if (Math.random() < dt * 16) G.fx.smoke(this.x + 15.2, 7.1, this.z, .85, { s: 1.1 }); this.o.position.set(this.x, 0, this.z); this.o.position.y = Math.sin(this.t * 11) * .02;
  }
  free() { this.o.removeFromParent(); }
}
export class Plough extends Boss {     // throws snow on you and on the fire, and bombs in between
  constructor(G) { super(G, 'plough'); this.z = -6; this.o.add(made('snowbreaker')); this.rotor = made('blades'); this.rotor.position.set(6.1, 2.7, 0); this.pipe = made('snowpipe'); this.pipe.position.set(3.2, 4.1, .2); this.pipe.rotation.order = 'YXZ'; this.o.add(this.rotor, this.pipe); this.w = 16; this.h = 6; this.n = 0; this.x = G.train.tail - 50; this.o.scale.setScalar(1.24); }
  mark() { return { x: this.x + 4, y: 6.4, z: this.z + .6, boss: true }; }
  step(dt) {
    this.t += dt; const G = this.G, T = G.train; if (!this.alive) this.dying(dt, this.z + 1.6); else {
      const mid = T.tail / 2 + 1; this.sx = mid + Math.sin(this.t * .3) * 10; this.x += clamp((this.sx - this.x) * .7, -5, 12) * dt; this.cd -= dt; const p = this.hp / this.max;
      if (this.cd < 0 && this.t > 5) {
        this.cd = this.K.every * (p < .4 ? .8 : 1) * (S.hard ? .9 : 1); this.n++; const snow = this.n % 2, x = this.x + 4, z = this.z + 2, q = p < .5 ? 2 : 1; this.kick = 1;
        if (snow) for (let i = 0; i < q; i++) G.life.bomb(x, 7.4, z, this.n % 6 === 5 && !i ? -4 : this.spot(i ? 9 : 1.6), this, 'snow'); else for (let i = 0; i < (p < .3 ? 2 : 1); i++) G.life.bomb(x, 7.4, z, this.spot(i ? 7 : 2.4), this, 'bomb', this.K.fuse); G.fx.snow(x, 7.3, z, snow ? 12 : 4); sfx.mortar(); if (snow) sfx.puff();
      }
      if ((p < .7 && this.calls < 1) || (p < .38 && this.calls < 2)) { this.calls++; G.life.raid(this.calls > 1 ? { foes: ['trapper', 'raider'], by: 'sled' } : { foes: ['wolf', 'wolf'], by: 'wolves' }); } }
    this.kick = Math.max(0, (this.kick || 0) - dt * 2); this.pipe.rotation.y = damp(this.pipe.rotation.y, -Math.PI / 2 + clamp((G.player.x - this.x - 3.2) * .05, -.7, .7), 4, dt); this.pipe.scale.setScalar(1 + this.kick * .15); this.rotor.rotation.x += dt * (this.alive ? 9 : 3);
    if (Math.random() < dt * 45) G.fx.snow(this.x + 8, 1 + Math.random() * 5, this.z + 1.2, 1, { vx: 3 + Math.random() * 3, vy: 3 + Math.random() * 4 }); if (Math.random() < dt * 14) G.fx.smoke(this.x - 3, 9.3, this.z, .85, { s: 1 }); this.o.position.set(this.x, Math.sin(this.t * 11) * .02, this.z);
  }
  free() { this.o.removeFromParent(); }
}
export const makeBoss = (G, id) => new { chief: Chief, iron: Iron, plough: Plough }[id](G);
