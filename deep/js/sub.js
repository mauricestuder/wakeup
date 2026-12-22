// The submarine: driving, collision, meters, searchlight, robot arm.
import * as THREE from 'three';
import { density, normal2, RUBBLE, M } from './map.js';
import { damp, clamp, lerp } from './noise.js';
import { S, stat } from './state.js';
import { model } from './assets.js';
import { makeBeam, mat } from './water.js';
import { inp } from './input.js';
import { sfx } from './audio.js';

const SC = .6, V = new THREE.Vector3();
export class Sub {
  constructor(scene, q) {
    this.g = new THREE.Group(); this.o = model('sub', {}, true); this.o.scale.setScalar(SC); this.g.add(this.o); scene.add(this.g);
    this.n = {}; this.o.traverse((o) => { if (o.name) this.n[o.name] = o; });
    this.n.lamps.material = mat('glow', { id: 'lamp' });
    this.spot = new THREE.SpotLight('#fff0d0', 0, 60, .4, .7, 1.1); this.spot.castShadow = q > 0; this.spot.shadow.mapSize.set(1024, 1024); this.spot.shadow.camera.near = 1.5; this.spot.shadow.bias = -.006; this.spot.shadow.normalBias = .3;
    this.near = new THREE.PointLight('#ffe2b4', 0, 44, 1.2);
    this.ham = new THREE.Group(); this.rod = model('ham_rod'); this.head = model('ham_head'); this.ham.add(this.rod, this.head); this.ham.visible = false; scene.add(this.ham);
    this.beam = makeBeam(); scene.add(this.spot, this.spot.target, this.near, this.beam);
    this.x = this.y = 0; this.vx = this.vy = 0; this.face = 1; this.yaw = 4.4; this.pitch = 0; this.aim = 0; this.light = true; this.lit = 1; this.t = 0; this.arm = 0; this.shake = 0; this.noise = 0; this.hurtT = 9; this.warn = 0; this.held = null;
    this.fill();
  }
  fill() { this.o2 = stat.oxygen(); this.bat = stat.battery(); this.hp = stat.hull(); }
  place(x, y) { this.x = x; this.y = y; this.vx = this.vy = 0; }
  hurt(n, why, G) {
    if (this.dead) return;
    this.hp -= n; this.hurtT = 0; this.shake = Math.max(this.shake, Math.min(1, n / 14)); G.flash(n / 25);
    if (this.hp <= 0) { this.hp = 0; G.die(why); }
  }
  blocked(x, y) { return RUBBLE.find((r) => !S.rubble[r.id] && Math.hypot(x - r.x, y - r.y) < r.r + .8); }
  update(dt, G) {
    this.t += dt; this.hurtT += dt;
    const busy = this.docked || this.dead, mx = busy ? 0 : inp.mx, my = busy ? 0 : inp.my, moving = Math.hypot(mx, my);
    // aim: mouse, right thumb, or where you drive
    let want = this.aim;
    if (!busy) {
      if (G.aimAt) want = Math.atan2(G.aimAt.y - this.y, G.aimAt.x - this.x);
      else if (moving > .2) want = Math.atan2(my * .8, Math.abs(mx) > .15 ? mx : this.face * .75);
      else want = this.face > 0 ? clamp(this.aim, -.5, .5) : Math.PI;
      let d = want - this.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); this.aim += d * (1 - Math.exp(-9 * dt)); this.aim = Math.atan2(Math.sin(this.aim), Math.cos(this.aim));
      const c = Math.cos(this.aim); if (Math.abs(c) > .22) this.face = Math.sign(c);
    }
    if (this.swing) { const q = this.swing.n; if (Math.abs(q.x - this.x) > .8) this.face = Math.sign(q.x - this.x); }
    // driving
    const max = stat.speed(); this.boosting = inp.boost && moving > .2 && this.bat > 1 && !busy && !this.held;
    if (this.boosting && !this.wasB) sfx.boost(); this.wasB = this.boosting;
    const sp = max * (this.boosting ? 1.75 : 1) * (this.bat <= 0 ? .55 : 1) * (this.held ? .15 : 1) * (this.swing ? .25 : 1) * (G.photo ? .5 : 1), k = moving > .1 ? 2.1 : 1.15;
    this.vx = damp(this.vx, mx * sp, k, dt); this.vy = damp(this.vy, my * sp * .85, k, dt);
    if (this.swing && moving < .2) { const n = this.swing.n; this.vx += ((n.x + n.n[0] * 2.7 - this.x) * 2.4 - this.vx * .8) * dt * 4; this.vy += ((n.y + n.n[1] * 2.7 - this.y) * 2.4 - this.vy * .8) * dt * 4; }   // the claw holds on to the rock
    if (!busy) { this.x += this.vx * dt; this.y += this.vy * dt + Math.sin(this.t * .9) * .06 * dt; }
    if (this.y > -2.2) { this.y = -2.2; this.vy = Math.min(0, this.vy); }
    // walls: three balls along the hull
    if (!this.docked) for (const [ox, r] of [[0, 1.4], [1.6, .55], [-1.6, .55]]) {
      const px = this.x + ox * Math.cos(this.pitch), py = this.y + ox * Math.sin(this.pitch) * this.face, d = density(px, py);
      let n = null, pen = 0;
      if (d < r) { n = normal2(px, py); pen = r - d; }
      const b = this.blocked(px, py); if (b) { const q = Math.hypot(px - b.x, py - b.y) || 1; n = [(px - b.x) / q, (py - b.y) / q]; pen = b.r + .8 - q; }
      if (n) {
        this.x += n[0] * Math.min(pen, .5); this.y += n[1] * Math.min(pen, .5);
        const v = this.vx * n[0] + this.vy * n[1];
        if (v < 0) {
          this.vx -= n[0] * v * 1.3; this.vy -= n[1] * v * 1.3;
          if (-v > 6.5 && this.hurtT > .4) { sfx.crash(-v); this.noise += .5; this.hurt((-v - 5) * 1.6, 'You crashed into the rock', G); for (let i = 0; i < 12; i++) G.puffs.add(px - n[0], py - n[1], 0, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 1, .1, 1.6, 1, '#8a8a78', .5, .15); }
        }
      }
    }
    // meters
    const D = -this.y * M;
    if (!busy) {
      this.o2 -= dt * stat.breath(); S.deepest = Math.max(S.deepest, D);
      this.bat -= dt * ((this.light ? .32 : 0) + (this.boosting ? 3.2 : 0)); if (S.parts.generator && !this.light && !this.boosting) this.bat += dt * .9;
      this.bat = clamp(this.bat, 0, stat.battery()); if (this.bat <= 0 && this.light) { this.light = false; G.say('Battery empty. Go back to your base.', 1); }
      const over = D - stat.depth(); this.over = over;
      if (over > 0) { this.warn -= dt; this.hp -= dt * (1.5 + over * .14); this.shake = Math.max(this.shake, .12 + Math.min(.4, over * .004)); if (this.warn < 0) { this.warn = 1.3; sfx.creak(); sfx.alarm(); G.flash(.3); } if (this.hp <= 0) { this.hp = 0; G.die('The pressure crushed your hull'); } }
      if (this.o2 <= 0) { this.o2 = 0; this.choke = (this.choke || 0) + dt; if (this.choke > 6) G.die('You ran out of oxygen'); } else this.choke = 0;
    }
    const sp01 = Math.hypot(this.vx, this.vy) / 12;
    this.noise = clamp(Math.max(this.noise - dt * .6, (this.boosting ? 1 : sp01 * .5) * stat.noise()), 0, 2);
    // looks
    const target = this.face > 0 ? 4.4 : 1.88; this.yaw = damp(this.yaw, target, 5, dt);
    this.pitch = damp(this.pitch, clamp(this.vy * .035, -.4, .4) * 1, 3, dt);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.g.position.set(this.x, this.y + Math.sin(this.t * 1.1) * .07, 0); this.g.rotation.set(this.pitch, this.yaw, Math.sin(this.t * .7) * .03 - this.vx * .006, 'YXZ');
    const spin = (3 + this.vx * this.face * 1.6 + (this.boosting ? 14 : 0)) * dt; if (!this.dead) { this.n.prop.rotation.z += spin; this.n.thrL.rotation.z -= spin * 1.4; this.n.thrR.rotation.z += spin * 1.4; }
    this.arm = Math.max(0, this.arm - dt * 1.6); const a = Math.sin(this.arm * Math.PI); this.n.arm.rotation.set(-a * .5, a * .35, 0); this.n.clawL.rotation.y = a * .5; this.n.clawR.rotation.y = -a * .5;
    if (Math.random() < dt * (1 + sp01 * 14)) { G.puffs.add(this.x - this.face * 3 * Math.cos(this.pitch), this.y - this.face * Math.sin(this.pitch) * 3, (Math.random() - .5), -this.vx * .1 - this.face * 1.5, .6, (Math.random() - .5), .05 + Math.random() * .11, 2.4); if (Math.random() < .2) sfx.bubble(); }
    // hammer: back slowly, then hard onto the ore
    const w = this.swing; this.ham.visible = !!w || (this.hamT = Math.max(0, (this.hamT || 0) - dt)) > 0; if (w) { this.hamT = .35; this.hamAt = w.n; } else if (!this.hamAt) this.ham.visible = false;
    if (this.ham.visible) {
      const n = this.hamAt, px = this.x + this.face * 1.1, py = this.y - .55, dx = n.x + n.n[0] * .25 - px, dy = n.y + n.n[1] * .25 - py, L = Math.max(.8, Math.hypot(dx, dy)), t = w ? w.t : 1, side = dx >= 0 ? 1 : -1, back = t < .4 ? Math.sin(t / .4 * 1.57) : t < .55 ? 1 - ((t - .4) / .15) ** 2 : Math.sin((t - .55) / .45 * 3.14) * .16;
      this.ham.position.set(px, py, .95); this.ham.rotation.z = Math.atan2(dy, dx) + side * (.16 + back * 1.15); this.rod.scale.x = L; this.head.position.x = L;
    }
    // lamp
    this.lit = damp(this.lit, this.light && !this.dead ? (this.bat < 12 && Math.random() < .12 ? .2 : 1) : 0, 14, dt);
    const R = stat.range(), cx = Math.cos(this.aim), sy = Math.sin(this.aim), dk = clamp((-this.y - 8) / 60, .12, 1);
    this.n.lamps.getWorldPosition(V); const lx = this.x + this.face * 1.35, ly = this.y + .85 + this.pitch * 1.2;
    this.spot.position.set(lx, ly, .6); this.spot.target.position.set(lx + cx * 20, ly + sy * 20, -6);
    this.spot.intensity = this.lit * lerp(140, 330, dk) * (R / 22); this.spot.distance = R * 2.4; this.near.position.set(this.x, this.y + 5, 10); this.near.intensity = 8 + 70 * dk * (.35 + .65 * this.lit);
    this.beam.position.set(lx, ly, .3); this.beam.rotation.set(0, 0, this.aim); this.beam.scale.set(R * 1.25, R * .46, R * .46); this.beam.material.uniforms.uK.value = this.lit * (.25 + .75 * dk);
    const gl = this.n.lamps.material.userData.u; gl.uGlow.value = .15 + 3.4 * this.lit;
    this.n.beacon.visible = (this.t % 1.6) < .25;
  }
  // is a point inside the light?
  inLight(x, y, slack = 0) { if (this.lit < .5) return false; const dx = x - this.x, dy = y - this.y, L = Math.hypot(dx, dy); if (L > stat.range() * 1.25) return false; if (L < 4) return true; let d = Math.atan2(dy, dx) - this.aim; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return d < .42 + slack; }
}
