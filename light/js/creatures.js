// The Listener: blind, follows sound. The Tall One: stands in the fog and looks at you.
import * as THREE from 'three';
import { model } from './assets.js';
import { height, steep, POSTS } from './map.js';
import { LISTENER as L } from './data.js';
import { S, lvl } from './state.js';
import { sfx } from './audio.js';
import { damp, clamp, smooth } from './noise.js';

const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const bones = (g) => { const o = {}; g.traverse((q) => { if (/^[lt]_/.test(q.name)) o[q.name.replace(/^[lt]_/, '')] ||= q; }); return o; };

class Listener {
  constructor(scene, [x, z], i) { this.o = model('listener'); this.b = bones(this.o); scene.add(this.o); this.home = { x, z }; this.p = { x, z }; this.a = i; this.t = i * 2; this.mode = 'wander'; this.goal = { x, z }; this.ph = 0; this.v = 0; this.wait = 2; this.fresh = 9; this.i = i; }
  hear(x, z, near) {
    const d = Math.hypot(x - this.p.x, z - this.p.z); if (this.mode === 'flee') return; this.goal = { x, z }; this.fresh = 0; const was = this.mode;
    if (was === 'chase' || (was === 'search' && this.heard > .8) || d < 4.5) { if (was !== 'chase') sfx.listener(near, 1); this.mode = 'chase'; } else if (was !== 'search') { this.mode = 'search'; this.heard = 0; sfx.listener(near, 0); }
  }
  update(dt, G) {
    const p = this.p, P = G.player.p, d = Math.hypot(P.x - p.x, P.z - p.z); this.t += dt; this.fresh += dt; this.heard = (this.heard || 0) + dt; this.d = d;
    let sp = { wander: L.walk, search: L.search, chase: L.chase, flee: 5 }[this.mode]; const gx = this.goal.x - p.x, gz = this.goal.z - p.z, gd = Math.hypot(gx, gz);
    if (gd < .8) { sp = 0; this.wait -= dt; if (this.wait < 0) { const r = 6 + Math.random() * 18, a = Math.random() * 6.28; this.goal = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; this.wait = 2 + Math.random() * 3; this.mode = 'wander'; } }
    if (this.mode === 'chase' && this.fresh > 5) this.mode = 'search'; if (this.mode === 'flee' && this.fresh > 9) this.mode = 'wander';
    if (sp) {
      const a = Math.atan2(gx, gz), nx = p.x + gx / gd * sp * dt, nz = p.z + gz / gd * sp * dt, light = POSTS.some((q) => S.posts[q.id] && Math.hypot(q.x - nx, q.z - nz) < 6) || Math.hypot(nx, nz) < 22;
      if (light || height(nx, nz) < -.6 || steep(nx, nz) > 1.1) { if (this.mode !== 'wander') this.wait = Math.min(this.wait, 1.5); this.goal = { x: p.x - gx / gd * 3, z: p.z - gz / gd * 3 }; if (light && this.mode === 'chase') { this.mode = 'flee'; this.fresh = 0; const k = 20 / (gd || 1); this.goal = { x: p.x - gx * k, z: p.z - gz * k }; } } else { const q = { x: nx, z: nz }; G.world.push(q, .35); p.x = q.x; p.z = q.z; }
      this.a = turn(this.a, a, dt * 6);
    }
    this.v = damp(this.v, sp, 6, dt); this.ph += this.v * dt * 2.1; if (this.v > .3 && Math.sin(this.ph) * (this.last || 1) < 0) { this.last = Math.sin(this.ph); if (d < 26) sfx.pad(1 - d / 26, this.mode === 'chase'); }
    if (d < L.reach && this.mode === 'chase' && this.fresh < 1.1 && G.canHurt()) { this.mode = 'flee'; this.fresh = 0; const k = 26 / (d || 1); this.goal = { x: p.x + (p.x - P.x) * k, z: p.z + (p.z - P.z) * k }; G.grabbed(); }
    const o = this.o, b = this.b, vis = d < G.open + 26; o.visible = vis; if (!vis) return; o.position.set(p.x, height(p.x, p.z), p.z); o.rotation.y = this.a + Math.PI;
    const s = Math.sin(this.ph), c = Math.cos(this.ph), w = Math.min(1, this.v / 2.2), run = this.mode === 'chase' ? 1 : 0, br = Math.sin(this.t * 1.6);
    b.legR.rotation.x = s * .55 * w; b.legL.rotation.x = -s * .55 * w; b.shinR.rotation.x = -Math.max(0, c) * .8 * w; b.shinL.rotation.x = -Math.max(0, -c) * .8 * w;
    b.armR.rotation.x = -s * .5 * w + run * .9 + br * .03; b.armL.rotation.x = s * .5 * w + run * .9 - br * .03; b.foreR.rotation.x = run * .4; b.foreL.rotation.x = run * .4; b.body.rotation.x = br * .02 - run * .12; b.body.position.y = (this.b0 ??= b.body.position.y) + Math.abs(c) * .04 * w;
    b.head.rotation.z = this.mode === 'search' || sp === 0 ? .45 * Math.sin(this.t * .9) : .06 * s; b.head.rotation.y = sp === 0 ? .7 * Math.sin(this.t * .63) : 0;
  }
}
class Tall {
  constructor(scene) { this.o = model('tall', { fade: 1 }); this.b = bones(this.o); this.u = []; this.o.traverse((q) => { if (q.isMesh && q.material.userData.u) this.u.push(q.material.userData.u.uFade); }); this.o.visible = false; scene.add(this.o); this.on = 0; this.k = 0; this.wait = 40; this.t = 0; this.wave = 0; }
  show(x, z, time) { this.p = { x, z }; this.on = time; this.k = 0; this.wave = 0; this.o.visible = true; this.o.position.set(x, height(x, z), z); }
  update(dt, G) {
    const P = G.player.p; this.t += dt; const far = Math.hypot(P.x, P.z);
    if (this.on <= 0 && this.k < .01) { this.o.visible = false; if (G.canHurt() && S.trips >= 1 && far > 38 && !lvl('beam')) { this.wait -= dt; if (this.wait < 0) { const a = G.player.yaw + (Math.random() - .5) * 1.1, d = G.open + 7.5, x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d, h = height(x, z); if (h > -.3 && h < 9 && steep(x, z) < .9 && Math.hypot(x, z) > 30) { this.show(x, z, 5.5); this.wait = 70 + Math.random() * 80; if (!S.told.tall) { S.told.tall = 1; G.say('Somebody is standing there.', 5); } sfx.tall(); } else this.wait = 2; } } return; }
    this.on -= dt; const d = Math.hypot(P.x - this.p.x, P.z - this.p.z); if (d < G.open + 1.5 && !this.stay) this.on = Math.min(this.on, 0); this.k = damp(this.k, this.on > 0 ? 1 : 0, this.on > 0 ? 1.6 : 2.4, dt); for (const u of this.u) u.value = this.k;
    const o = this.o, b = this.b, br = Math.sin(this.t * .8); o.position.set(this.p.x, height(this.p.x, this.p.z), this.p.z); o.rotation.y = Math.atan2(P.x - this.p.x, P.z - this.p.z) + Math.PI; b.head.rotation.z = .12 * Math.sin(this.t * .35); b.body.rotation.z = br * .012; b.armL.rotation.x = br * .02; b.foreL.rotation.x = .05; const w = smooth(0, 1, this.wave); b.armR.rotation.x = w * 2.5; b.armR.rotation.z = w * -.15; b.foreR.rotation.x = w * .45 + w * .12 * Math.sin(this.t * 1.4);
  }
}
export class Life {
  constructor(scene) { this.l = L.homes.map((h, i) => new Listener(scene, h, i)); this.tall = new Tall(scene); this.danger = 0; }
  noise(x, z, r) { for (const c of this.l) if (c.on) { const d = Math.hypot(x - c.p.x, z - c.p.z); if (d < r * (c.mode === 'chase' ? 1.3 : 1)) c.hear(x, z, clamp(1 - d / 20)); } }
  update(dt, G) {
    let q = 0; const n = lvl('beam') ? 0 : S.trips < L.fromTrip - 1 ? 0 : S.trips < 6 ? 2 : 3;
    this.l.forEach((c, i) => { c.on = i < n; if (!c.on) { c.o.visible = false; return; } c.update(dt, G); q = Math.max(q, (c.mode === 'chase' ? 1 : c.mode === 'search' ? .6 : .32) * clamp(1.3 - c.d / 22)); if (c.d < G.open + 7 && !S.told.listener) { S.told.listener = 1; G.say('It has no eyes. Only ears. Stand still.', 7); sfx.tall(); } });
    this.tall.update(dt, G); this.danger = damp(this.danger, q, 2, dt);
  }
}
