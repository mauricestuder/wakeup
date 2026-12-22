// The robber: movement, sneaking, sprinting, carrying loot.
import * as THREE from 'three';
import { Character, toonMat, stylize } from './assets.js';
import { collide } from './world.js';
import { START } from './level.js';
import { sfx } from './audio.js';

export const SPEED = { sneak: 1.7, walk: 3.4, run: 6.0 };
export const RADIUS = 0.33;

export class Player {
  constructor(scene) {
    this.char = new Character('robber');
    scene.add(this.char.root);
    // loot sack on the back, grows with what you carry
    this.sack = new THREE.Group();
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), toonMat(0x9b7446));
    bag.scale.set(1, 1.1, 0.8);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 8), toonMat(0x7a5530));
    knot.position.y = 0.36;
    const sign = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    sign.position.set(0, 0, -0.245); sign.rotation.y = Math.PI;
    this.sack.add(bag, knot, sign);
    stylize(this.sack, 0.008);
    this.sack.position.set(0, 1.0, -0.36);
    this.char.root.add(this.sack);
    // dust puffs
    this.puffs = [];
    const pm = new THREE.MeshBasicMaterial({ color: 0xe8e2d6, transparent: true, opacity: 0.6, depthWrite: false });
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), pm.clone());
      p.visible = false;
      scene.add(p);
      this.puffs.push({ mesh: p, t: 0 });
    }
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.reset();
  }

  reset() {
    this.pos.set(START.x, 0, START.z);
    this.vel.set(0, 0, 0);
    this.heading = START.rot;
    this.mode = 'walk';
    this.moving = false;
    this.noise = 0;
    this.carried = [];
    this.stepAcc = 0;
    this.puffT = 0;
    this.squash = 0;
    this.hidden = false;
    this.char.root.visible = true;
    this.updateSack();
    this.sync();
  }

  get weight() { return this.carried.reduce((s, l) => s + l.def.weight, 0); }
  get value() { return this.carried.reduce((s, l) => s + l.def.value, 0); }
  get weightFactor() { return 1 / (1 + 0.05 * this.weight); }

  updateSack() {
    const w = this.weight;
    this.sack.visible = this.carried.length > 0;
    const s = 0.6 + Math.sqrt(w) * 0.22;
    this.sack.scale.setScalar(s);
    this.sack.position.set(0, 0.95 + s * 0.08, -0.3 - s * 0.12);
  }

  pop() { this.squash = 1; }

  // grabbing = standing still holding E (animation only; main.js runs the timer)
  update(dt, input, { frozen = false, grabbing = false } = {}) {
    let mv = frozen || grabbing ? { x: 0, z: 0 } : input.move();
    const sneak = input.sneak(), sprint = input.sprint() && !sneak;
    this.mode = sneak ? 'sneak' : sprint ? 'run' : 'walk';
    const target = SPEED[this.mode] * this.weightFactor;
    const accel = mv.x || mv.z ? 14 : 18;
    this.vel.x += (mv.x * target - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (mv.z * target - this.vel.z) * Math.min(1, accel * dt);
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.moving = speed > 0.3;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    collide(this.pos, RADIUS);

    if (mv.x || mv.z) {
      const want = Math.atan2(mv.x, mv.z);
      let d = want - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, 14 * dt);
    }
    this.noise = !this.moving ? 0 : this.mode === 'run' ? 7.5 : this.mode === 'walk' ? 2.4 : 0;

    // animation
    if (grabbing) this.char.play('grab', 0.12);
    else if (!this.moving) this.char.play('idle', 0.25);
    else if (this.mode === 'sneak') this.char.play('sneak', 0.2, Math.max(0.6, speed / SPEED.sneak));
    else if (this.mode === 'run' && speed > SPEED.walk * 0.9) this.char.play('run', 0.15, Math.max(0.7, speed / SPEED.run * 1.05));
    else this.char.play('walk', 0.2, Math.max(0.6, speed / SPEED.walk));

    // footsteps and dust
    if (this.moving && this.mode !== 'sneak') {
      this.stepAcc += speed * dt;
      const stride = this.mode === 'run' ? 1.1 : 0.85;
      if (this.stepAcc > stride) { this.stepAcc = 0; sfx.step(this.mode === 'run'); }
    }
    this.puffT -= dt;
    if (this.moving && this.mode === 'run' && this.puffT <= 0) { this.puffT = 0.07; this.spawnPuff(); }
    for (const p of this.puffs) {
      if (p.t <= 0) continue;
      p.t -= dt;
      const k = 1 - p.t / 0.6;
      p.mesh.scale.setScalar(0.6 + k * 1.6);
      p.mesh.position.y += dt * 0.5;
      p.mesh.material.opacity = 0.55 * (1 - k);
      p.mesh.visible = p.t > 0;
    }

    this.squash = Math.max(0, this.squash - dt * 3);
    this.char.update(dt);
    this.sync();
  }

  spawnPuff() {
    const p = this.puffs.find((q) => q.t <= 0);
    if (!p) return;
    p.t = 0.6;
    p.mesh.visible = true;
    p.mesh.position.set(this.pos.x - Math.sin(this.heading) * 0.3 + (Math.random() - 0.5) * 0.3, 0.15,
      this.pos.z - Math.cos(this.heading) * 0.3 + (Math.random() - 0.5) * 0.3);
  }

  sync() {
    const r = this.char.root;
    r.position.copy(this.pos);
    r.rotation.y = this.heading;
    const s = Math.sin(this.squash * Math.PI) * 0.18;
    r.scale.set(1 + s, 1 - s, 1 + s);
  }
}
