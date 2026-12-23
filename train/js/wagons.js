// What the greenhouse, the kitchen, the crane and the generator do.
import * as THREE from 'three';
import { S, lvl, has, stat, give } from './state.js';
import { COAL, DRIVE, UNITS, MATS, LANES } from './data.js';
import { made } from './assets.js';
import { centre, lift as high } from './train.js';
import { damp, clamp, lerp } from './noise.js';
import { open } from './route.js';
import { sfx } from './audio.js';

export class Jobs {
  constructor(G) { this.G = G; this.boost = 0; this.cab = new THREE.Mesh(new THREE.BoxGeometry(.05, 1, .05), new THREE.MeshBasicMaterial({ color: '#181425' })); this.claw = null; }
  // plants grow and the generator charges only while the train drives, not at a station
  get driving() { const G = this.G; return !G.halt && !G.crawl && G.v > 2; }
  // the wagons run on steam: with a red fire they stand still
  get steam() { return S.fire >= DRIVE.steam; }
  // a new leg or a new train
  start() { this.boost = 0; this.drop(); if (!has('greenhouse')) S.food = 0; const i = S.train.findIndex((u) => u.k === 'crane'); this.i = i; if (!this.claw) { this.claw = made('claw'); this.G.scene.add(this.claw, this.cab); } this.claw.visible = this.cab.visible = false; }
  drop() { this.item?.o.removeFromParent(); this.item = null; this.t = 0; this.wait = 1; }
  step(dt) {
    const G = this.G, g = lvl('greenhouse'), n = lvl('generator'), go = this.driving && this.steam; S.fed = Math.max(0, S.fed - dt);
    if (go && g && S.food < UNITS.greenhouse.room[g - 1]) { S.ripe += dt / UNITS.greenhouse.grow[g - 1]; if (S.ripe >= 1) { S.ripe = 0; S.food++; } }
    if (this.boost > 0 && !n) { this.boost = 0; sfx.clunk(); }      // damaged in the middle of it
    if (this.boost > 0) { this.boost -= dt; if (Math.random() < dt * 26) G.fx.sparks(-3 - Math.random() * G.train.len, .3, 1, 3, { vx: -5 }); } else if (n && go) S.charge = Math.min(1, S.charge + dt / UNITS.generator.load[n - 1]);
    this.crane(dt);
  }
  // what you can do in the middle of these wagons
  near(u) {
    const G = this.G, P = G.player, l = u.lv - 1;
    if (u.k === 'greenhouse') return S.food < 1 ? { label: !this.steam ? 'Too cold: the fire is low' : this.driving ? `Growing: ${Math.floor(S.ripe * 100)} %` : 'Grows only while driving', word: 'Wait', soft: 1, hold: 1, wait: S.ripe } : S.hp < stat.health() - 5 ? { label: `Eat a fruit (${S.food} left)`, word: 'Eat', tap: () => { S.food--; S.hp = Math.min(stat.health(), S.hp + 35); G.hud.pop(...G.screen(P.x, P.y + 2), '+35'); sfx.rest(); } } : { label: `${S.food} ripe for later`, word: 'Keep', tap: () => {} };
    if (u.k === 'kitchen') { const full = UNITS.kitchen.last[l]; return S.fed > full - 12 ? { label: 'You are full', word: 'Full', tap: () => {} } : S.mats.wood < 2 ? { label: 'Soup needs 2 wood', word: 'Cook', tap: () => sfx.no() } : { label: 'Cook soup (2 wood)', word: 'Cook', hold: 1.8, act: 'work', done: () => { S.mats.wood -= 2; S.fed = full; G.hud.pop(...G.screen(P.x, P.y + 2), 'Strong!'); sfx.chest(); for (let i = 0; i < 6; i++) G.fx.steam(P.x, P.y + 1.4, -.4, { vy: 1.5 }); } }; }
    if (u.k === 'generator') return this.boost > 0 ? { label: 'Full power!', word: 'Power', tap: () => {} } : S.charge < 1 ? { label: !this.steam ? 'No steam: the fire is low' : this.driving ? `Charging: ${Math.floor(S.charge * 100)} %` : 'Charges only while driving', word: 'Wait', soft: 1, hold: 1, wait: S.charge } : { label: 'Full power!', word: 'Power', hold: .4, act: 'work', done: () => { S.charge = 0; this.boost = UNITS.generator.last[l]; sfx.whistle(); sfx.clang(); G.shake = Math.max(G.shake, .5); if (l > 1) for (const f of [...G.life.foes]) if (!f.car && f.st !== 'dead') { G.fx.sparks(f.x, f.y + 1, f.z + .3, 14); G.life.damage(f, 30, -1); } } };
    return null;
  }
  // the crane: takes what lies beside the track, one thing after the other
  room(k) { return k === 'coal' ? S.coal < stat.coal() - 1 : k === 'crate' || k === 'chest' || S.mats[k] < stat.cap(); }
  crane(dt) {
    const i = this.i, l = i > 0 ? lvl('crane') : 0, u = this.G.train.u[i], arm = u?.arm; if (!arm) return; const H = high(i); const G = this.G, c = centre(i), D = S.D; if (G.crawl) dt *= 1.8; let yaw = 0, lift = -.46;      // there is less time at a station
    if (!this.item && l && this.steam && (this.wait -= dt) < 0 && G.life.boss === null) {
      const p = G.props().filter((q) => (q.loot ? (q.k === 'crate' ? l > 1 : q.k === 'chest' ? l > 2 : true) && this.room(q.k) : q.hook && !q.got && l > 1 && this.room('coal')) && Math.abs(q.s - D - c) < (q.hook ? 3 : 5)).sort((a, b) => Math.abs(a.s - D - c - 1.5) - Math.abs(b.s - D - c - 1.5))[0];
      if (p) { this.item = p; this.t = 0; if (p.hook) { p.got = 1; G.job.sack(); } else { S.got[p.id] = 1; G.unprop(p); } this.at = [p.s, p.hook ? G.train.sack : -.28, p.hook ? LANES.hang : p.z]; }
    }
    const it = this.item; if (it) {
      this.t += dt / 1.3; const k = this.t, [s, y, z] = this.at, tip = [c + Math.cos(arm.rotation.y) * 3.2, 6.3 + H, -.9 - Math.sin(arm.rotation.y) * 3.2]; let q; if (k < .5) { q = [lerp(tip[0], s - D, clamp(k * 2.4)), lerp(5.6 + H, y + .6, clamp(k * 2.4)), lerp(tip[2], z, clamp(k * 2.4))]; this.hold = q; yaw = Math.atan2(-(z + .9), clamp(s - D - c, -4, 4)); this.yaw = yaw; } else { const f = (k - .5) * 2; q = [lerp(this.hold[0], c, f), lerp(this.hold[1], 4.8 + H, Math.sqrt(clamp(f))), lerp(this.hold[2], -.4, f)]; yaw = lerp(this.yaw, 0, clamp(f * 1.4 - .4)); it.o.position.set(q[0] + D - (it.o.parent?.position.x && !it.hook ? it.o.parent.position.x : 0), q[1] - .75, q[2]); }
      lift = 0; this.claw.visible = this.cab.visible = true; this.claw.position.set(...q); this.cab.position.set((tip[0] + q[0]) / 2, (tip[1] + q[1]) / 2, (tip[2] + q[2]) / 2); const v = new THREE.Vector3(tip[0] - q[0], tip[1] - q[1], tip[2] - q[2]), d = v.length(); this.cab.scale.y = Math.max(.01, d); this.cab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      if (k >= 1) { const o = it.hook ? { coal: COAL.hook } : it.k === 'crate' || it.k === 'chest' ? open(it.k, it.id, G.leg.seed, G.leg.world) : { [it.k]: it.n }; G.got(give(o), c, 5 + H); (o.coal ? sfx.coal : sfx.take)(); it.o.removeFromParent(); this.item = null; this.wait = UNITS.crane.wait[l - 1] ?? 4; this.claw.visible = this.cab.visible = false; }
    }
    arm.rotation.y = damp(arm.rotation.y, yaw, 7, dt); arm.rotation.z = damp(arm.rotation.z, lift, 7, dt);
  }
}
