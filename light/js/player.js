// Walking and looking in first person, and the hand with the lantern.
import * as THREE from 'three';
import { model } from './assets.js';
import { halo } from './fog.js';
import { damp, clamp } from './noise.js';
import { lvl, load } from './state.js';
import { WALK, QUIET, NOISE } from './data.js';
import { height } from './map.js';
import { sfx } from './audio.js';

export class Player {
  constructor(cam, world) {
    this.cam = cam; this.world = world; this.p = { x: 0, z: 2 }; this.y = 5.2; this.yaw = 0; this.pitch = 0; this.bob = 0; this.step = 0; this.speed = 0; this.still = 9; this.shake = 0; this.sens = load('lastlight_look', 1); this.down = 0; this.sway = [0, 0];
    this.hand = new THREE.Group(); const h = model('hand', { held: 1 }), l = (this.lantern = model('lantern', { held: 1 })), f = (this.flame = model('flame', { held: 1, glow: 1.7 })); this.swing = new THREE.Group(); this.swing.add(l, f); this.hand.add(h, this.swing); this.hand.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.renderOrder = 5; }); this.shine = halo('#ff9a3c', .5); this.shine.position.y = -.29; this.shine.renderOrder = 6; this.swing.add(this.shine); this.hand.scale.setScalar(.78); cam.add(this.hand);
  }
  place(x, z, yaw) { this.p.x = x; this.p.z = z; this.y = this.world.floor(x, z); this.yaw = yaw; this.pitch = 0; }
  // the direction you look in, on the ground
  ahead(d) { return { x: this.p.x - Math.sin(this.yaw) * d, z: this.p.z - Math.cos(this.yaw) * d }; }
  can(x, z) { const f = this.world.floor(x, z); return f > (lvl('boots') ? -.75 : -.3) && f - this.y < 1.05 && f - this.world.floor(this.p.x, this.p.z) < .5; }
  update(dt, inp, G) {
    const s = this.sens * .0022; this.yaw -= inp.dx * s; this.pitch = clamp(this.pitch - inp.dy * s, -1.35, 1.35);
    const l = Math.hypot(inp.mx, inp.mz), v = (inp.quiet ? QUIET : WALK) * (this.world.floor(this.p.x, this.p.z) < -.1 ? .72 : 1) * (G.dark > 0 ? .8 : 1); this.wall = false;
    this.speed = damp(this.speed, l * v, l ? 10 : 14, dt); if (l > .02) this.dir = [inp.mx / l, inp.mz / l];
    if (this.speed > .05 && this.dir) {
      const S = Math.sin(this.yaw), C = Math.cos(this.yaw), [a, b] = this.dir, dx = (a * C + b * S) * this.speed * dt, dz = (-a * S + b * C) * this.speed * dt, q = { x: this.p.x, z: this.p.z };
      if (this.can(q.x + dx, q.z)) q.x += dx; else this.wall = true; if (this.can(q.x, q.z + dz)) q.z += dz; else this.wall = true;
      this.world.push(q, .33); this.world.push(q, .33); if (this.can(q.x, q.z)) { this.p.x = q.x; this.p.z = q.z; }
      if (this.wall && !lvl('boots') && height(this.p.x + dx * 12, this.p.z + dz * 12) < -.25) G.wet = 1;
      this.bob += this.speed * dt * 1.75; if (this.bob > this.step + Math.PI) { this.step = this.bob; const w = this.world.floor(this.p.x, this.p.z), wood = G.indoors || (this.world.jetty[4] === w); sfx.step(w < .02 ? 2 : wood ? 1 : 0, inp.quiet ? .35 : 1); G.noise(inp.quiet || this.speed < 2 ? NOISE.quiet : NOISE.walk); }
    }
    this.still = this.speed < .25 ? this.still + dt : 0;
    this.y = damp(this.y, this.world.floor(this.p.x, this.p.z), 14, dt); this.shake = Math.max(0, this.shake - dt * 1.6);
    const k = Math.min(1, this.speed / WALK), sh = () => (Math.random() - .5) * this.shake * .16; this.down = damp(this.down, inp.quiet ? .28 : 0, 8, dt);
    this.cam.position.set(this.p.x + sh(), this.y + 1.62 - this.down + Math.abs(Math.sin(this.bob)) * .05 * k + sh(), this.p.z + sh()); this.cam.rotation.set(this.pitch, this.yaw, Math.sin(this.bob) * .004 * k, 'YXZ');
    // the lantern swings behind your movement
    this.sway[0] = damp(this.sway[0], clamp(-inp.dx * .012, -.35, .35) + Math.sin(this.bob) * .07 * k, 6, dt); this.sway[1] = damp(this.sway[1], clamp(inp.dy * .012, -.3, .3) + Math.cos(this.bob * 2) * .03 * k, 6, dt);
    const asp = this.cam.aspect, x = clamp(asp * .2, .12, .36); this.hand.scale.setScalar(asp < 1 ? .6 : .78); this.hand.position.set(x + this.sway[0] * .03, -.075 + Math.abs(Math.cos(this.bob)) * .012 * k, -.62); this.hand.rotation.set(this.pitch * -.12, .12, 0); this.swing.rotation.set(-this.pitch * .75 + this.sway[1], 0, this.sway[0]);
  }
}
