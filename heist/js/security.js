// Security cameras, laser beams and the fuse box.
import * as THREE from 'three';
import { part } from './assets.js';
import { rayDist, los } from './world.js';
import { CAMERAS, LASERS, FUSE } from './level.js';
import { sfx } from './audio.js';

const CAM = { range: 9, half: 0.4, rays: 14 };
export const POWER_OFF_TIME = 30;

export class Security {
  constructor(scene) {
    this.cams = CAMERAS.map((d) => this.makeCam(scene, d));
    this.lasers = LASERS.map((d) => this.makeLaser(scene, d));
    // fuse box on the security office wall
    this.fuse = part('security', 'fuse_box');
    this.fuse.position.set(FUSE.x, 0.55, FUSE.z + 0.08);
    this.fuse.scale.setScalar(1.5);
    scene.add(this.fuse);
    this.lever = part('security', 'fuse_lever');
    this.lever.position.set(0, 0.3, 0.11);
    this.fuse.add(this.lever);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4dff6a }));
    glow.position.set(0.16, 0.6, 0.1);
    this.fuse.add(glow);
    this.fuseLed = glow;
    this.reset();
  }

  reset() {
    this.t = 0;
    this.powerOn = true;
    this.powerT = 0;
    this.cams.forEach((c) => { c.susp = 0; });
    this.lasers.forEach((l) => { l.cool = 0; });
    this.lever.rotation.x = 0;
    this.fuseLed.material.color.setHex(0x4dff6a);
  }

  makeCam(scene, d) {
    const mount = part('security', 'cam_mount');
    mount.position.set(d.x, 1.35, d.z + 0.02);
    mount.scale.setScalar(2.4);
    scene.add(mount);
    const head = part('security', 'cam_head');
    head.position.set(0, 0.06, 0.22);
    head.rotation.order = 'YXZ';
    mount.add(head);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    led.position.set(0.06, 0.1, 0.12);
    head.add(led);
    const n = CAM.rays;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 2) * 3), 3));
    const idx = [];
    for (let i = 0; i < n; i++) idx.push(0, i + 1, i + 2);
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(geo, mat);
    cone.frustumCulled = false;
    cone.renderOrder = 2;
    scene.add(cone);
    return { d, mount, head, led, cone, mat, susp: 0, yaw: 0 };
  }

  makeLaser(scene, d) {
    const g = new THREE.Group();
    const len = d.x1 - d.x0;
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
    const beams = new THREE.Group();
    for (const y of [0.35, 0.75, 1.15]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.035), beamMat);
      b.position.set(len / 2, y, 0);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.16), glowMat);
      gl.position.copy(b.position);
      beams.add(b, gl);
    }
    g.add(beams);
    for (const x of [0, len]) {
      const p = part('security', 'laser_post');
      p.position.set(x, 0, 0);
      p.rotation.y = Math.PI / 2;
      g.add(p);
    }
    g.position.set(d.x0, 0, d.z);
    scene.add(g);
    return { d, g, beams, beamMat, glowMat, z: d.z, active: true, cool: 0, flash: 0 };
  }

  cutPower() {
    this.powerOn = false;
    this.powerT = POWER_OFF_TIME;
    this.lever.rotation.x = 2.4;
    this.fuseLed.material.color.setHex(0xff3030);
    sfx.power(false);
  }

  update(dt, game) {
    this.t += dt;
    const pl = game.player;
    if (!this.powerOn) {
      this.powerT -= dt;
      if (this.powerT <= 0) {
        this.powerOn = true;
        this.lever.rotation.x = 0;
        this.fuseLed.material.color.setHex(0x4dff6a);
        sfx.power(true);
        game.toast('Power is back on!');
      }
    }
    const playing = game.state === 'play' && !pl.hidden;

    // cameras
    for (const c of this.cams) {
      const { d } = c;
      c.yaw = d.amp * Math.sin(this.t * d.speed + d.phase);
      c.head.rotation.y = this.powerOn ? c.yaw : c.head.rotation.y;
      c.head.rotation.x = this.powerOn ? 0.55 : 1.1;
      c.cone.visible = this.powerOn;
      c.led.visible = this.powerOn && (Math.sin(this.t * 6) > 0 || c.susp > 0);
      if (!this.powerOn) { c.susp = 0; continue; }
      const ox = d.x, oz = d.z + 0.6;
      // detection
      let seen = false;
      if (playing) {
        const dx = pl.pos.x - ox, dz = pl.pos.z - oz, dist = Math.hypot(dx, dz);
        const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - c.yaw), Math.cos(Math.atan2(dx, dz) - c.yaw)));
        seen = dist < CAM.range && ang < CAM.half && los(ox, oz, pl.pos.x, pl.pos.z);
      }
      if (seen) {
        const mult = pl.mode === 'sneak' ? 0.7 : pl.mode === 'run' && pl.moving ? 1.4 : 1;
        if (c.susp === 0) sfx.blip();
        c.susp += dt * 0.95 * mult;
        if (c.susp >= 1) {
          c.susp = 0;
          game.triggerAlarm(pl.pos.x, pl.pos.z, 'Camera spotted you!');
        }
      } else c.susp = Math.max(0, c.susp - dt * 0.5);
      // cone
      const pos = c.cone.geometry.attributes.position;
      pos.setXYZ(0, ox, 0.05, oz);
      for (let i = 0; i <= CAM.rays; i++) {
        const a = c.yaw - CAM.half + (2 * CAM.half * i) / CAM.rays;
        const dx = Math.sin(a), dz = Math.cos(a);
        const dd = rayDist(ox, oz, dx, dz, CAM.range);
        pos.setXYZ(i + 1, ox + dx * dd, 0.05, oz + dz * dd);
      }
      pos.needsUpdate = true;
      c.mat.color.setHex(c.susp > 0 ? 0xff4040 : 0x7fd8ff);
      c.mat.opacity = 0.16 + c.susp * 0.25;
    }

    // lasers
    for (const l of this.lasers) {
      const { d } = l;
      let on = true, visible = true;
      if (d.kind === 'pulse') {
        const cyc = this.t % 3.8;
        on = cyc < 2.2;
        visible = on || (cyc > 3.4 && Math.sin(this.t * 60) > 0); // flickers right before it comes back
      } else if (d.kind === 'sweep') {
        l.z = d.z + d.amp * Math.sin(this.t * d.speed);
        l.g.position.z = l.z;
      }
      if (!this.powerOn) { on = false; visible = false; }
      l.active = on;
      l.beams.visible = visible;
      l.cool -= dt;
      l.flash = Math.max(0, l.flash - dt);
      l.glowMat.opacity = 0.28 + l.flash * 0.6;
      if (on && playing && l.cool <= 0 && Math.abs(pl.pos.z - l.z) < 0.3 && pl.pos.x > d.x0 - 0.15 && pl.pos.x < d.x1 + 0.15) {
        l.cool = 4;
        l.flash = 1;
        sfx.laserTrip();
        game.triggerAlarm(pl.pos.x, pl.pos.z, 'You tripped a laser!');
      }
    }
  }

  // highest camera suspicion, for the HUD meter
  get maxSusp() { return Math.max(0, ...this.cams.map((c) => c.susp)); }
}
