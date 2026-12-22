// Third-person follow camera plus scripted "camera rides" (intro fly-through, spotted zoom,
// diamond orbit, alarm crane, busted orbit, getaway chase).
import * as THREE from 'three';
import { cutU } from './assets.js';

const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class CamRig {
  constructor(camera) {
    this.cam = camera;
    this.yaw = Math.PI;
    this.pos = new THREE.Vector3(0, 10, 10);
    this.look = new THREE.Vector3();
    this.followPos = new THREE.Vector3();
    this.followLook = new THREE.Vector3();
    this.shake = 0;
    this.fov = 58;
    this.roll = 0;
    this.shot = null;
    this.bob = 0;
    this.slow = 1; // game time scale wanted by the current shot
  }

  // Snap the follow camera behind the player.
  snap(pl, yaw = pl.heading) {
    this.yaw = yaw;
    this.computeFollow(pl, 0);
    this.pos.copy(this.followPos);
    this.look.copy(this.followLook);
  }

  computeFollow(pl, dt) {
    const mode = pl.mode;
    const dist = mode === 'sneak' ? 4.3 : mode === 'run' && pl.moving ? 5.6 : 4.9;
    const h = mode === 'sneak' ? 2.35 : 2.85;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.followPos.set(pl.pos.x - fx * dist, h, pl.pos.z - fz * dist);
    this.followLook.set(pl.pos.x + fx * 1.6, 1.15, pl.pos.z + fz * 1.6);
    // a little walk bob
    if (pl.moving && dt) {
      this.bob += dt * (mode === 'run' ? 13 : 8);
      const amp = mode === 'run' ? 0.07 : 0.03;
      this.followPos.y += Math.abs(Math.sin(this.bob)) * amp;
      this.followPos.x += Math.cos(this.bob * 0.5) * amp * 0.6 * fz;
      this.followPos.z -= Math.cos(this.bob * 0.5) * amp * 0.6 * fx;
    }
  }

  // Start a scripted shot. fn(t 0..1, out {pos, look, roll, fov}) fills the camera.
  // blendIn / blendOut are the fractions of the shot spent easing from / back to the follow camera.
  play(name, dur, fn, { slow = 1, blendIn = 0.2, blendOut = 0.2, cine = true, skippable = false, onEnd = null } = {}) {
    if (this.shot && this.shot.priority > (PRIORITY[name] || 0)) return false;
    this.shot = { name, dur, fn, t: 0, slow, blendIn, blendOut, cine, skippable, onEnd, priority: PRIORITY[name] || 0,
      from: { pos: this.pos.clone(), look: this.look.clone(), fov: this.cam.fov } };
    return true;
  }
  stop() {
    if (!this.shot) return;
    const end = this.shot.onEnd;
    this.shot = null;
    this.slow = 1;
    document.body.classList.remove('cine');
    if (end) end();
  }
  get busy() { return !!this.shot; }
  kick(s) { this.shake = Math.max(this.shake, s); }

  // moveInput: raw WASD (x right, z down the screen), so the camera knows when you push forward
  update(dt, pl, moveInput, opts = {}) {
    // yaw follows the robber's heading while you push forward (W+A / W+D steer around corners)
    if (pl && opts.follow !== false) {
      const fwd = -moveInput.z;
      if (fwd > 0.1 && pl.moving) {
        const d = wrap(pl.heading - this.yaw);
        this.yaw += d * Math.min(1, dt * 2.4 * fwd);
      }
      if (opts.snapBehind) this.yaw += wrap(pl.heading - this.yaw) * Math.min(1, dt * 8);
      this.computeFollow(pl, dt);
    }
    const out = { pos: this.followPos.clone(), look: this.followLook.clone(), roll: 0, fov: pl && pl.mode === 'run' && pl.moving ? 66 : 58 };
    this.slow = 1;
    const s = this.shot;
    if (s) {
      s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      const o = { pos: out.pos.clone(), look: out.look.clone(), roll: 0, fov: out.fov };
      s.fn(k, o, s);
      // blend from where the camera was, and back to the follow camera at the end
      let w = 1;
      if (s.blendIn > 0 && k < s.blendIn) {
        const b = ease(k / s.blendIn);
        o.pos.lerpVectors(s.from.pos, o.pos, b);
        o.look.lerpVectors(s.from.look, o.look, b);
        o.fov = lerp(s.from.fov, o.fov, b);
      }
      if (s.blendOut > 0 && k > 1 - s.blendOut) w = 1 - ease((k - (1 - s.blendOut)) / s.blendOut);
      out.pos.lerp(o.pos, w);
      out.look.lerp(o.look, w);
      out.fov = lerp(out.fov, o.fov, w);
      out.roll = o.roll * w;
      this.slow = s.slow;
      document.body.classList.toggle('cine', s.cine && k < 0.97);
      if (k >= 1) this.stop();
      this.pos.copy(out.pos);
      this.look.copy(out.look);
    } else {
      // springy follow
      this.pos.lerp(out.pos, 1 - Math.exp(-dt * 7));
      this.look.lerp(out.look, 1 - Math.exp(-dt * 10));
    }
    this.fov = lerp(this.fov, out.fov, 1 - Math.exp(-dt * 5));
    this.roll = lerp(this.roll, out.roll, 1 - Math.exp(-dt * 8));
    this.shake = Math.max(0, this.shake - dt * 1.8);

    const c = this.cam;
    c.position.copy(this.pos);
    if (this.shake > 0) {
      const a = this.shake * this.shake * 0.35;
      c.position.x += (Math.random() - 0.5) * a;
      c.position.y += (Math.random() - 0.5) * a;
      c.position.z += (Math.random() - 0.5) * a;
    }
    c.up.set(0, 1, 0);
    c.lookAt(this.look);
    if (this.roll) c.rotateZ(this.roll);
    if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); }
    // walls and props between the camera and what it looks at turn see-through
    cutU.uCutCam.value.copy(c.position);
    cutU.uCutTarget.value.copy(pl && !s ? V(pl.pos.x, 1.0, pl.pos.z) : this.look);
    cutU.uCutOn.value = 1;
  }
}

const PRIORITY = { intro: 9, escape: 9, busted: 8, diamond: 6, alarm: 5, spotted: 4, respawn: 3, grab: 2 };

// ---------- the shots ----------

// Catmull-Rom flight through points, timed by arc length.
function flight(points, looks) {
  const pc = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const lc = new THREE.CatmullRomCurve3(looks, false, 'centripetal');
  return (k, o) => {
    const e = ease(k);
    o.pos.copy(pc.getPointAt(e));
    o.look.copy(lc.getPointAt(e));
  };
}

export function introShot(rig, ctx) {
  const { van, diamond, dino, start } = ctx;
  const f = flight(
    [V(van.x + 12, 18, van.z + 18), V(van.x - 2, 7, van.z - 8), V(50, 4.5, 18), V(48.5, 1.6, 10), V(43, 2.2, 5.5),
      V(36, 5.5, 8), V(29, 6, 12.5), V(18, 7, 26), V(start.x, 5, start.z - 2), V(start.x, 2.9, start.z - 4.9 * Math.cos(start.rot))],
    [V(van.x, 1, van.z), V(van.x, 1, van.z - 4), V(48, 1, 10), V(diamond.x, 1, diamond.z), V(diamond.x, 1, diamond.z),
      V(dino.x, 2, dino.z), V(dino.x - 3, 1, dino.z + 2), V(start.x, 1, start.z - 6), V(start.x, 1.2, start.z), V(start.x, 1.15, start.z - 1.6)],
  );
  rig.play('intro', 9, (k, o) => {
    f(k, o);
    o.roll = Math.sin(k * Math.PI * 3) * 0.06;
    o.fov = 50 + Math.sin(k * Math.PI) * 12;
  }, { blendIn: 0, blendOut: 0.08, skippable: true, onEnd: ctx.onEnd });
}

export function spottedShot(rig, guard, pl) {
  const g = guard.pos, h = guard.heading;
  const side = Math.random() < 0.5 ? -1 : 1;
  rig.play('spotted', 1.5, (k, o) => {
    const fx = Math.sin(h), fz = Math.cos(h);
    const zoom = k < 0.5 ? ease(k / 0.5) : 1;
    const d = lerp(4, 1.7, zoom);
    o.pos.set(g.x + fx * d + fz * side * 0.9, 1.75, g.z + fz * d - fx * side * 0.9);
    o.look.set(g.x, 1.55, g.z);
    o.roll = side * 0.12 * zoom;
    o.fov = lerp(58, 40, zoom);
    if (k > 0.55) { // whip pan over to the robber
      const w = ease((k - 0.55) / 0.45);
      o.look.lerp(V(pl.pos.x, 1, pl.pos.z), w);
    }
  }, { slow: 0.3, blendIn: 0.15, blendOut: 0.25 });
}

export function orbitShot(rig, pl, name = 'diamond') {
  const a0 = pl.heading + Math.PI;
  rig.play(name, 2.6, (k, o) => {
    const a = a0 + ease(k) * Math.PI * 2;
    const r = lerp(2.2, 3.4, Math.sin(k * Math.PI));
    o.pos.set(pl.pos.x + Math.sin(a) * r, lerp(0.7, 2.4, k), pl.pos.z + Math.cos(a) * r);
    o.look.set(pl.pos.x, 1.0, pl.pos.z);
    o.fov = 48;
    o.roll = Math.sin(k * Math.PI * 2) * 0.1;
  }, { slow: 0.35, blendIn: 0.12, blendOut: 0.18 });
}

export function grabShot(rig, pl) {
  // quick push-in from the side on any grab
  const side = Math.random() < 0.5 ? -1 : 1;
  rig.play('grab', 0.9, (k, o) => {
    const h = pl.heading + side * 1.3;
    const r = lerp(2.6, 1.9, ease(k));
    o.pos.set(pl.pos.x + Math.sin(h) * r, 1.4, pl.pos.z + Math.cos(h) * r);
    o.look.set(pl.pos.x, 0.95, pl.pos.z);
    o.fov = 46;
  }, { slow: 0.6, blendIn: 0.25, blendOut: 0.35, cine: false });
}

export function alarmShot(rig, pl, guards) {
  // crane up high and spin so you see the whole museum wake up
  const a0 = rig.yaw;
  rig.kick(1);
  rig.play('alarm', 2.2, (k, o) => {
    const up = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2);
    const a = a0 + k * 1.6;
    o.pos.set(pl.pos.x - Math.sin(a) * lerp(5, 9, up), lerp(3, 19, up), pl.pos.z - Math.cos(a) * lerp(5, 9, up));
    o.look.set(pl.pos.x, 0, pl.pos.z);
    o.fov = 62;
    o.roll = Math.sin(k * 20) * 0.02 * (1 - k);
  }, { slow: 0.7, blendIn: 0.18, blendOut: 0.3 });
}

export function bustedShot(rig, guard, pl) {
  const mx = (guard.pos.x + pl.pos.x) / 2, mz = (guard.pos.z + pl.pos.z) / 2;
  const a0 = Math.atan2(rig.pos.x - mx, rig.pos.z - mz);
  rig.kick(0.8);
  rig.play('busted', 2.2, (k, o) => {
    const a = a0 + ease(k) * 2.4;
    const r = lerp(4, 2.4, ease(Math.min(1, k * 1.5)));
    o.pos.set(mx + Math.sin(a) * r, lerp(2.5, 0.6, ease(k)), mz + Math.cos(a) * r);
    o.look.set(mx, 1.0, mz);
    o.fov = lerp(55, 42, k);
    o.roll = -0.15 * ease(k);
  }, { blendIn: 0.1, blendOut: 0 });
}

export function respawnShot(rig, pl) {
  // drop in from the sky behind the robber
  rig.play('respawn', 1.5, (k, o) => {
    const e = ease(k);
    o.pos.set(o.pos.x, lerp(22, o.pos.y, e), o.pos.z);
    o.roll = (1 - e) * 0.5;
    o.fov = lerp(75, o.fov, e);
  }, { blendIn: 0, blendOut: 0.01, cine: false });
}

export function escapeShot(rig, ctx) {
  const { van, vanObj, pl } = ctx;
  rig.play('escape', 5, (k, o, s) => {
    const t = s.t;
    const vz = vanObj.position.z;
    if (t < 1.2) { // close on the robber diving into the back
      o.pos.set(van.x - 3.2, 1.1, van.z - 4.5);
      o.look.set(van.x, 1.1, van.z - 2.2);
      o.fov = 45;
    } else if (t < 2.6) { // low outside the garage, the van bursts towards the lens
      const w = (t - 1.2) / 1.4;
      o.pos.set(van.x + 2.6 - w * 1.5, 0.45, van.z + 15 - w * 3);
      o.look.set(van.x, 1.0, vz);
      o.fov = 50;
      o.roll = 0.08;
    } else { // chase cam, then crane up into the night
      const w = Math.min(1, (t - 2.6) / 2.4);
      o.pos.set(van.x - 1.2 + Math.sin(w * 3) * 1.5, lerp(2.2, 16, ease(w)), vz - lerp(6, 3, w));
      o.look.set(van.x, 0.8, vz + 4);
      o.fov = lerp(60, 70, w);
      o.roll = -Math.sin(w * Math.PI) * 0.12;
    }
  }, { blendIn: 0.06, blendOut: 0 });
}
