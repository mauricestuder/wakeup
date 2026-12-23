// Raiders, their handcars and horses, bombs and bolts.
import * as THREE from 'three';
import { pixel } from './look.js';
import { rig, dropRig, made } from './assets.js';
import { pose, gallop, beast } from './pose.js';
import { flap, stepBird, flock } from './flyers.js';
import { DRIVE, FOES, UNITS, GEAR, LANES } from './data.js';
import { S, lvl, stat, give } from './state.js';
import { FLOOR, centre, lift, gapX, GUN, HALF } from './train.js';
import { damp, clamp, lerp } from './noise.js';
import { sfx } from './audio.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const act = (f, how, dt, o) => (f.fly ? flap : f.beast && !f.ape ? beast : pose)(f.r, how, dt, f.dead ? { ...o, dead: 1 } : o), free = (f) => f.st !== 'dead' && f.st !== 'air' && (!f.car || f.car.pack);     // free: somebody you can hit with the wrench
const voice = (f, k) => (f.ape ? sfx.hoot(k === 'growl' ? .5 : 1) : sfx[k]());
export class Life {
  constructor(G) { this.G = G; this.foes = []; this.cars = []; this.bombs = []; this.bolts = []; this.boss = null; this.ringG = new THREE.RingGeometry(1.9, 2.15, 32); }
  clear() { for (const f of this.foes) dropRig(f.r); for (const c of this.cars) { c.o.removeFromParent(); if (c.h) dropRig(c.h); } for (const b of [...this.bombs, ...this.bolts]) { b.o.removeFromParent(); b.ring?.removeFromParent(); } this.boss?.free(); this.foes = []; this.cars = []; this.bombs = []; this.bolts = []; this.boss = null; }
  get danger() { return this.foes.some((f) => f.st !== 'dead') || this.cars.some((c) => !c.leave) || !!this.boss; }
  // ---- a raid
  raid(e) { if (e.by === 'dead') { e.foes.forEach((k, i) => this.grab(k, i)); sfx.groan(); return; } if (e.by === 'horse') e.foes.forEach((k, i) => this.horse(k, i)); else if (e.by === 'wolves') { e.foes.forEach((k, i) => this.wolf(k, i)); sfx.howl(); return; } else if (e.by === 'apes') { e.foes.forEach((k, i) => this.wolf(k, i)); sfx.hoot(); return; } else if (e.by === 'drop') { e.foes.forEach((k, i) => this.drop(k, i)); sfx.hoot(); return; } else if (e.by === 'birds') { flock(this, 'roc', e.foes.length); sfx.screech(); return; } else if (e.by === 'sled') for (let i = 0; i < e.foes.length; i += 2) this.sled(e.foes.slice(i, i + 2), i / 2); else for (let i = 0; i < e.foes.length; i += 3) this.car(e.foes.slice(i, i + 3), i / 3); sfx.horn(); }
  foe(kind, x, y, z) { const f = { kind, ...FOES[kind], x, y, z, r: rig(kind === 'burner' ? 'zombie' : kind), st: 'ride', t: 0, cd: 1, face: 1, vx: 0, wind: 0, back: LANES.foe + (this.no = ((this.no || 0) + 1) % 4) * .05 }; { const l = this.G.leg?.lvl || 0, k = stat.foe(); f.hp *= (1 + (k - 1) * .25) * (1 + .045 * l); f.hit *= k * (1 + .03 * l); f.wreck *= k * (1 + .035 * l); } if (lvl('lookout') > 2) f.hp *= .75; f.max = f.hp; f.r.o.scale.setScalar(f.size); this.G.scene.add(f.r.o); this.foes.push(f); return f; }
  car(kinds, n) {
    const o = new THREE.Group(); o.add(made('handcar')); const p = made('pump'); p.position.y = 1.5; o.add(p); this.G.scene.add(o); const T = this.G.train, i = 1 + ((Math.random() * (T.m - 1)) | 0), c = { o, p, x: T.tail - 34 - n * 7, z: 4.6, to: gapX(i) + rnd(-1, 1) + n * -5, t: 0, hp: 40, foes: [], next: 1.4, i };
    kinds.forEach((k, q) => { const f = this.foe(k, c.x, .8, 4.6); f.car = c; f.off = q === 0 ? -1.15 : q === 1 ? 1.15 : 0; f.r.o.rotation.y = q === 1 ? Math.PI : 0; c.foes.push(f); }); this.cars.push(c); return c;
  }
  horse(kind, n) {
    const h = rig('horse'), T = this.G.train; this.G.scene.add(h.o); const c = { o: h.o, h, x: T.tail - 24 - n * 5, z: 3.7 + (n % 2) * 1.5, to: centre(clamp(1 + n, 1, T.n - 1)) + rnd(-3, 3), t: 0, hp: 26, foes: [], next: rnd(1, 2.5), throws: 2, i: clamp(1 + n, 0, T.n - 1) };
    const f = this.foe(kind, c.x, 1.4, c.z); f.car = c; f.off = -.05; f.horse = true; c.foes.push(f); this.cars.push(c); return c;
  }
  wolf(kind, n) {
    const o = new THREE.Group(), T = this.G.train, c = { o, pack: true, x: T.tail - 22 - n * 3.2, z: 3.3 + (n % 3) * .75, to: centre(clamp(1 + n % 3, 1, T.n - 1)) + rnd(-3, 3), t: 0, hp: 9, foes: [], next: rnd(.6, 2) + n * .9, i: 1 }, f = this.foe(kind, c.x, -.28, c.z); this.G.scene.add(o); f.car = c; f.off = 0; c.foes.push(f); this.cars.push(c); return c;
  }
  // the dead stand beside the track, hold on to the train when it comes past and climb onto a platform
  grab(kind, n) { const T = this.G.train, f = this.foe(kind, 24 + n * 4.5 + rnd(0, 2), -.28, 3 + (n % 2) * .5); f.st = 'grab'; f.gate = 1 + (n * 2 + ((Math.random() * 2) | 0)) % Math.max(1, T.m - 1); return f; }
  // and they wait at the stations. They wake up when you come near, or after a while
  lurk(n, s) { for (let i = 0; i < n; i++) { const k = Math.random() < .12 && n > 2 ? 'hulk' : i % 2 ? 'zombiew' : 'zombie', f = this.foe(k, s - S.D + 9 + (i + .5) * 66 / n + rnd(-4, 4), -.28, 2.42 + (i % 4) * .05); f.st = 'ground'; f.face = Math.random() < .5 ? 1 : -1; } }
  stepGround(f, dt) {
    const G = this.G, P = G.player, T = G.train; let how = 'idle', speed = 0; f.x -= G.v * dt; f.vx = damp(f.vx, 0, 6, dt); f.x += f.vx * dt; if (f.x < T.tail - 42) { f.gone = true; return; }
    if (f.st === 'grab') { const g = gapX(Math.min(f.gate, T.m - 1)); f.face = -1; if (f.x < g + 1.2) { f.st = 'jump'; f.t = 0; f.from = [f.x, f.y, f.z]; f.to = [g, FLOOR, .3]; sfx.groan(); } }
    else {
      const on = P.on === 'ground', d = P.x - f.x; if (!f.up && (on && Math.abs(d) < 13 || G.stand && G.stand < 13)) { f.up = 1; sfx.groan(); }
      if (f.up && f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.r.swing = 1; sfx.swing(); if (on && Math.abs(d) < 1.75 * f.size && P.y < 1) P.hurt(f.hit, Math.sign(d)); f.cd = 1.2; } }
      else if (f.up) { const g = T.gate(f.x), to = on ? P.x : g.x, q = to - f.x; f.face = Math.sign(q) || 1; if (Math.abs(q) > (on ? 1.2 * f.size : .4)) { how = 'run'; speed = f.speed; f.x += f.face * speed * dt; } else if (on) { if (f.cd < 0) f.wind = .5; } else if (G.v < 6) { f.st = 'jump'; f.t = 0; f.from = [f.x, f.y, f.z]; f.to = [g.x, FLOOR, .3]; } }
    }
    act(f, how, dt, { speed: speed * 1.25, face: f.face }); f.r.o.position.set(f.x, f.y, f.z); if (f.wind > 0) f.r.b.armR.rotation.z = 2.7;
  }
  // from the trees and houses above the track right onto the train
  drop(kind, n) { const T = this.G.train, i = 1 + ((Math.random() * (T.n - 1)) | 0), x = centre(i) + rnd(-3, 3), r = T.sky(x), f = this.foe(kind, x + 9, 17, -7); f.st = 'jump'; f.from = [x + 9, 17, -7]; f.to = r === null ? [T.gate(x).x, FLOOR, .3] : [x, r, .1]; f.t = -.5 - n * .7; f.r.o.position.set(...f.from); return f; }
  sled(kinds, n) {
    const o = made('sled'), T = this.G.train, c = { o, sled: true, x: T.tail - 30 - n * 8, z: 3.9 + (n % 2) * 1.3, to: centre(clamp(1 + n, 1, T.n - 1)) + rnd(-3, 3), t: 0, hp: 34, foes: [], next: 1.2 + n * .6, i: clamp(1 + n, 0, T.n - 1) }; this.G.scene.add(o);
    kinds.forEach((k, q) => { const f = this.foe(k, c.x, .5, c.z); f.car = c; f.off = q ? -1.05 : -.35; f.seat = true; c.foes.push(f); }); this.cars.push(c); return c;
  }
  stepCar(c, dt) {
    const G = this.G, v = G.v, hunt = c.pack && c.foes.length && G.player.on === 'ground', P = G.player; c.t += dt; if (hunt && !c.leave) { c.x += clamp((P.x - c.x) * 2, -8, 8) * dt; c.z = damp(c.z, P.z + .25, 2, dt); const f = c.foes[0]; f.cd -= dt; if (Math.abs(c.x - P.x) < 1.3 && f.cd < 0) { f.cd = 1.5; f.r.swing = 1; P.hurt(f.hit, Math.sign(P.x - c.x) || 1); voice(f, 'bark'); } } else if (c.leave) c.x -= dt * (5 + (c.t - c.leave) * 3); else { const d = c.to - c.x; c.x += clamp(d * 1.2, -7, c.pack ? 13 : 9) * dt; if (Math.abs(d) < 1.2) { c.next -= dt; if (c.next < 0 && c.foes.length) { const f = c.foes[c.foes.length - 1]; if (c.h && c.throws > 0) { c.throws--; c.next = 2.7; this.bomb(c.x, 2.6, c.z, clamp(G.player.on === 'ground' ? c.x : G.player.x + rnd(-2, 2), G.train.tail + 1, -2), f, 'dynamite'); f.r.swing = 1; sfx.throw(); } else { c.foes.pop(); c.next = 1.1; this.jump(f); } } if (!c.foes.length) c.leave = c.t; } }
    c.o.position.set(c.x, c.h || c.sled ? -.3 : .02, c.z); if (c.pack) { if (v > 4 && c.foes.length && Math.random() < dt * 9) G.fx.dust(c.x - .8, 0, c.z, G.world.L.dust); } else if (c.sled) { c.o.position.y += Math.abs(Math.sin(c.t * 7)) * .05; c.o.rotation.z = Math.sin(c.t * 7) * .025; if (Math.random() < dt * 30) G.fx.dust(c.x - 1.5, 0, c.z, G.world.L.dust, { vy: 1.5 + Math.random() * 2, a: .7 }); if (Math.random() < dt * 8) G.fx.smoke(c.x - 1.7, .5, c.z, .6, { s: .25, l: .5, vy: 1 }); } else if (c.h) { gallop(c.h, dt, Math.max(4, v)); if (v > 4 && Math.random() < dt * 9) G.fx.dust(c.x - .8, 0, c.z, G.world.L.dust); } else { c.p.rotation.z = Math.sin(c.t * 9) * .3; if (Math.random() < dt * 5) G.fx.sparks(c.x - 1.4, .3, c.z + .7, 2); }
    if (c.x < G.train.tail - 45 && c.t > 4) { c.gone = true; c.o.removeFromParent(); if (c.h) dropRig(c.h); for (const f of c.foes) f.gone = true; }
    for (const f of c.foes) { f.x = c.x + f.off; f.y = c.pack ? -.28 : c.sled ? c.o.position.y + .22 : c.h ? 1.05 + Math.sin(c.h.ph + .6) * .1 : .8; f.z = c.z; if (f.beast) act(f, 'run', dt, { speed: Math.max(4, v) * .8, face: hunt && P.x < c.x ? -1 : 1 }); else if (c.sled) pose(f.r, 'ride', dt, { face: 1, p: c.t * 7 }); else pose(f.r, c.h ? 'ride' : 'pump', dt, { face: f.off > 0 ? -1 : 1, p: c.h ? c.h.ph : c.t * 9 + (f.off > 0 ? 3.1 : 0) }); f.r.o.position.set(f.x, f.y, f.z); }
  }
  jump(f) {      // from the handcar onto a platform or a roof
    const T = this.G.train; f.car = null; f.st = 'jump'; f.t = 0; f.from = [f.x, f.y, f.z]; const g = T.gate(f.x + rnd(-2, 2)); let to = [g.x, FLOOR, .3]; if (Math.random() < .42) { const x = clamp(f.x + rnd(-2, 2), T.tail + 2, -8), r = T.sky(x); if (r !== null) to = [x, r, .1]; } f.to = to; sfx.jump();
  }
  // can somebody at height y get at unit i? On the floor at the lower wagons, on the roofs at what is up there, on the top roof only at the wagon below
  reach(i, x, y) { const u = S.train[i], T = this.G.train; return y > 6 ? i === T.unitAt(x, y) : y > 3 ? u.k !== 'tender' && !S.train[i + 1]?.up : !u.up; }
  // which unit is worth attacking
  target(f) { const m = this.G.job?.at ?? -1; if (m > 0 && Math.random() < .4 && S.train[m].hp > 0 && f.y < 6 && this.reach(m, f.x, f.y)) { f.goal = m; f.spot = centre(m) + rnd(-2, 2); return; } const all = S.train.map((u, i) => i).filter((i) => S.train[i].hp > 0); let L = all.filter((i) => this.reach(i, f.x, f.y)); if (!L.length && f.y > 6) L = all.filter((i) => this.reach(i, f.x, 5)); f.goal = L.length ? L.sort((a, b) => Math.abs(centre(a) - f.x) + rnd(0, 9) - Math.abs(centre(b) - f.x) - rnd(0, 9))[0] : 1; f.spot = f.goal === 0 ? -4.4 : centre(f.goal) + rnd(-2, 2); }
  stepFoe(f, dt) {
    if (f.dead && f.st === 'walk' && S.fire >= DRIVE.bright) dt *= .6;      // the dead do not like a bright fire
    const G = this.G, T = G.train, P = G.player; f.t += dt; f.cd -= dt; let how = 'idle', speed = 0;
    if (f.car) return; if (f.st === 'ground' || f.st === 'grab') { this.stepGround(f, dt); return; } if (f.stun > 0 && f.st === 'walk') { f.stun -= dt; f.vx = damp(f.vx, 0, 6, dt); (f.fly ? flap : act)(f.fly ? f.r : f, 'idle', dt, { face: f.face, big: f.size > 1 }); f.r.o.position.set(f.x, f.y, f.z); return; } if (f.fly) return stepBird(this, f, dt);
    if (f.st === 'jump') { const k = clamp(f.t / .7), [a, b, c] = f.from, [x, y, z] = f.to; f.x = lerp(a, x, k); f.y = lerp(b, y, k) + Math.sin(k * 3.1416) * 1.7; f.z = lerp(c, z, k); how = 'air'; if (k >= 1) { f.st = 'walk'; this.target(f); if (!f.beast) sfx.land(); } }
    else if (f.st === 'dead') { f.vy -= 20 * dt; f.x += (f.vx - (f.y < .3 ? G.v : 0)) * dt; f.y += f.vy * dt; f.z += 3.4 * dt * (f.t < 1 ? 1 : 0); if (f.y < -.2) { f.y = -.2; f.vy = 0; } how = 'down'; if (f.t > 3) f.gone = true; }
    else {
      const same = P.on !== 'ground' && Math.abs(P.y - f.y) < 1.5, d = P.x - f.x, u = S.train[f.goal]; f.vx = damp(f.vx, 0, 6, dt); f.x += f.vx * dt; if (!u || (u.hp <= 0 && f.st !== 'fight') || (f.lv !== undefined && f.lv !== (f.y > 6 ? 2 : f.y > 3 ? 1 : 0))) this.target(f); f.lv = f.y > 6 ? 2 : f.y > 3 ? 1 : 0;
      if (f.beast && f.wind <= 0 && P.on === 'train' && P.air < .3 && !same && (f.leap = (f.leap ?? .5) - dt) < 0) {     // wolves come after you, up to the roof and down again
        const top = P.y > 6, g = T.gate(top ? P.x : f.x), x = g.x - f.x; if (Math.abs(x) > .5) { f.face = Math.sign(x); how = 'run'; speed = f.speed; f.x += f.face * speed * dt; } else { const up = P.y > 3, s = Math.sign(P.x - g.x) || 1, q = [s, -s].map((k) => g.x + k * 1.7).find((k) => (top ? T.stacked(k) : T.roof(k) !== null) && k > T.tail); if (!up || q !== undefined) { f.st = 'jump'; f.t = 0; f.from = [f.x, f.y, f.z]; f.to = up ? [q, top ? T.sky(q) : T.roof(q), .1] : [g.x, FLOOR, .3]; } f.leap = 1.4; }
      } else if (f.wind > 0) { f.wind -= dt; if (f.beast) f.face = Math.sign(d) || 1; if (f.wind <= 0) { f.r.swing = 1; f.beast ? voice(f, 'bark') : sfx.swing(); if (same && Math.abs(d) < 1.75 * f.size) P.hurt(f.hit, Math.sign(d)); f.cd = 1.1; } }
      else if (same && Math.abs(d) < (f.beast ? 45 : 5) && G.state === 'play') { f.face = Math.sign(d) || 1; if (Math.abs(d) > 1.25 * f.size) { how = 'run'; speed = f.speed; f.x += f.face * speed * dt; } else if (f.cd < 0) { f.wind = f.kind === 'bruiser' ? .7 : f.beast ? .36 : .42; if (f.beast) voice(f, 'growl'); } }
      else { const x = f.spot - f.x; if (Math.abs(x) > .3) { f.face = Math.sign(x); how = 'run'; speed = f.speed; f.x += f.face * speed * dt; } else if (u && f.cd < 0) {
        f.cd = f.every; f.r.swing = 1; G.train.hurt(f.goal, f.wreck); sfx.smash(); G.fx.sparks(f.x + f.face * .7, f.y + 1, .8, 4); f.n = (f.n || 0) + 1; if (f.fire && f.n >= 2 && u.fire <= 0) { u.fire = 1; sfx.ignite(); G.alarm('fire', f.goal); } } }
      // feet: roof, platform or floor
      const r = f.y > 3 ? T.over(f.x, f.y) : null; if (f.y > 3) { if (r === null) { f.y = Math.max(FLOOR, f.y - 7 * dt); if (Math.abs(f.x - T.gate(f.x).x) < .8 && S.train[f.goal] && T.roof(f.spot) !== null) f.y = Math.max(f.y, 3.9); } else f.y = damp(f.y, r, 14, dt); } else f.y = Math.max(FLOOR, f.y - 8 * dt);
      f.x = clamp(f.x, T.tail - .3, f.y > 3 ? 3.1 : -3.5); f.z = damp(f.z, (f.y > 3 ? T.lane(f.x, f.y) : LANES.in) - f.back, 8, dt);
    }
    act(f, how, dt, { speed: speed * 1.25, face: f.face, low: f.wind > 0 }); f.r.o.position.set(f.x, f.y, f.z); if (f.wind > 0 && (!f.beast || f.ape)) f.r.b.armR.rotation.z = 2.7;
    if (f.kind === 'burner' && f.st !== 'dead' && Math.random() < dt * 34) G.fx.fire(f.x + (Math.random() - .5) * .5, f.y + .5 + Math.random() * 1.3, f.z + .2, { s: .34, l: .35 });
    if (f.kind === 'torcher' && f.st !== 'dead' && Math.random() < dt * 22) { G.fx.fire(f.x + f.face * .5, f.y + .95, f.z + .3, { s: .28, l: .3 }); }
  }
  damage(f, n, dir) {
    if (f.st === 'dead') return; f.hp -= n; f.r.flash = 1; f.vx = dir * (f.kind === 'bruiser' ? 1.4 : S.gear.wrench > 2 ? 9 : 5); if (f.kind !== 'bruiser' || S.gear.wrench > 2) f.wind = 0; f.cd = Math.max(f.cd, .35); this.G.fx.sparks(f.x, f.y + 1.2, f.z + .4, 5);
    if (f.hp <= 0) { if (f.car) { f.car.foes = f.car.foes.filter((q) => q !== f); f.car = null; } f.st = 'dead'; f.t = 0; f.vy = 5; f.vx = dir * 3; S.stats.foes++; if (f.loot) { this.G.got(give(f.loot), f.x, f.y + 1.8); f.loot = null; } if (f.fly) { sfx.caw(); return; } if (f.beast) { voice(f, 'yelp'); return; } if (f.dead) sfx.groan(); sfx.foeDown(); if (f.dead && Math.random() < .5) return; const o = {}; if (Math.random() < .55) o.iron = f.kind === 'bruiser' ? 3 : 1; else o.wood = f.kind === 'bruiser' ? 3 : 1; if (f.kind === 'bruiser') o.gears = 1; this.G.got(give(o), f.x, f.y + 1.6); }
  }
  // ---- you hit
  attack() {
    const G = this.G, P = G.player; if (P.cd > 0 || P.on === 'climb') return; let did = false;
    const reach = (x, y) => Math.abs(y - P.y) < 1.5 && (x - P.x) * P.face > -.7 && Math.abs(x - P.x) < 2.15, near = this.foes.some((f) => free(f) && Math.abs(f.y - P.y) < 1.5 && Math.abs(f.x - P.x) < 2.6), nb = this.bombs.some((b) => b.st !== 'back' && Math.abs(b.x - P.x) < 2.6 && Math.abs(b.y - P.y) < 2.4);
    if (near) { const f = this.foes.filter((q) => free(q) && Math.abs(q.y - P.y) < 1.5).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]; if (Math.abs(f.x - P.x) > .2) P.face = Math.sign(f.x - P.x); } else if (nb) { const b = this.bombs.filter((q) => q.st !== 'back').sort((a, q) => Math.abs(a.x - P.x) - Math.abs(q.x - P.x))[0]; P.face = Math.sign(b.x - P.x) || 1; }
    P.cd = .36; P.aimT = 0; P.r.swing = 1; sfx.swing(); for (const f of this.foes) if (free(f) && reach(f.x, f.y)) { this.damage(f, stat.hit(), P.face); did = true; }
    for (const b of this.bombs) if (b.st !== 'back' && Math.abs(b.x - P.x) < 2.3 && Math.abs(b.y - P.y) < 2.4) { this.back(b); did = true; } if (this.boss?.near?.(P)) { this.boss.punch(stat.hit()); did = true; } if (!did && (G.vines.hit() || G.spots.hit())) return; if (did) { sfx.hit(); G.shake = Math.max(G.shake, .18); }
  }
  // you shoot: at the nearest attacker, or straight ahead when there is nobody
  bow() {
    const P = this.G.player, T = this.G.train; if (!S.gear.bow || P.bow > 0 || P.cd > 0 || P.on === 'climb') return; const t = this.aim(17); P.bow = GEAR.bow.load[S.gear.bow]; P.cd = .25; P.aimT = .9; P.r.kick = 1; P.r.swing = 0; if (t) P.face = Math.sign(t.x - P.x) || P.face;
    let room = null; if (!t && P.inside && T.roof(P.x) !== null) { const c = centre(T.unitAt(P.x, P.y)); room = [c - HALF + .1, P.x > -6 ? -2.9 : c + HALF - .1]; }
    this.shoot(P.x + P.face * (room ? .3 : .9), P.y + 1.4, room ? .66 : P.z + .2, t, 0, 0, { v: [P.face * 34, room ? 0 : 1.2, 0], room }); sfx.bow();
  }
  // nearest thing the crossbow or the cannon can hit
  targets(far) { const L = []; if (this.boss?.alive) L.push(this.boss.mark()); for (const c of this.cars) if (!c.leave && c.x > this.G.train.tail - 22) L.push({ x: c.x, y: c.pack ? .5 : c.h ? 1.5 : 1.3, z: c.z, car: c }); if (far && this.G.block && this.G.block.x < 95 && this.G.block.x > 9) L.push({ x: this.G.block.x, y: 1, z: 0, block: this.G.block }); return L; }
  aim(R) { const P = this.G.player, in_ = P.inside && this.G.train.roof(P.x) !== null, L = in_ ? [] : this.targets(false); for (const f of this.foes) if (!f.car && f.st !== 'dead' && f.st !== 'jump' && f.st !== 'air' && Math.abs(f.y - P.y) < 1.3) L.push({ x: f.x, y: f.y + 1.1, z: f.z, foe: f }); return L.filter((t) => Math.abs(t.x - P.x) < R).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]; }
  shoot(x, y, z, t, big, n, free = {}, k) { const o = made(k || (big ? 'ball' : 'bolt')); if (k === 'coal') o.scale.setScalar(.45); o.position.set(x, y, z); this.G.scene.add(o); this.bolts.push({ o, t, toss: k, k: 0, a: [x, y, z], big, n, ...(t ? { d: Math.max(.1, Math.hypot(t.x - x, t.y - y, t.z - z)) } : free) }); }
  strike(t, n, big) {
    const G = this.G; if (t.foe) this.damage(t.foe, n, Math.sign(t.foe.x - G.player.x) || 1); else if (t.car) { const c = t.car; if (c.foes.length) this.damage(c.foes[c.foes.length - 1], n, -1); c.hp -= n; if (big && c.hp <= 0 && !c.leave) { for (const f of [...c.foes]) this.damage(f, 99, -1); c.leave = c.t; G.fx.boom(c.x, 1, c.z); sfx.boom(); } if (!c.foes.length) c.leave ||= c.t; }
    else if (t.boss) this.boss?.hurt(n * (big ? this.boss.K.cannon : .5)); else if (t.block && G.block) { G.breakBlock(true); } if (big) { G.fx.boom(t.x, t.y, t.z); sfx.boom(); }
  }
  // their leader is beaten: the fuses go out and the rest falls off the train, so nobody dies after the fight is won
  giveUp() { for (const b of this.bombs) { b.gone = true; for (let i = 0; i < 4; i++) this.G.fx.smoke(b.x, b.y + .3, .4, .5, { s: .4, l: .6 }); } for (const f of this.foes) if (f.st !== 'dead' && !f.car) this.damage(f, 9999, Math.sign(f.x - this.G.player.x) || 1); }
  // ---- bombs: they land on the train and lie there until the fuse is burnt. Hit them back!
  bomb(x, y, z, to, owner, kind = 'bomb', fuse = 3.2) { const o = made(kind === 'snow' ? 'snowball' : kind), T = this.G.train, r = T.sky(to), ring = new THREE.Mesh(this.ringG, pixel(new THREE.MeshBasicMaterial({ color: kind === 'snow' ? '#5ac8ff' : '#ff5a2a', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }), 'ring')); ring.rotation.x = -Math.PI / 2; ring.position.set(to, (r ?? FLOOR) + .08, .1); this.G.scene.add(o, ring); const b = { o, ring, x, y, z, a: [x, y, z], to: [to, (r ?? FLOOR) + .3, LANES.front], owner, kind, st: 'fly', t: 0, fuse, air: kind === 'snow' ? 1.5 : 1.05 }; this.bombs.push(b); return b; }
  back(b) { if (b.kind === 'snow') { b.gone = true; this.G.fx.snow(b.x, b.y, b.z, 14); sfx.puff(); return; } b.st = 'back'; b.t = 0; b.a = [b.x, b.y, b.z]; b.ring.visible = false; sfx.clang(); this.G.fx.sparks(b.x, b.y, .6, 10); }
  explode(b) {
    const G = this.G, P = G.player; if (b.kind === 'rubble') {     // it crashes through the roof
      b.gone = true; for (let i = 0; i < 14; i++) G.fx.dust(b.x, b.y + .2, b.z, [.62, .62, .58], { vx: 6 * (Math.random() - .5), vy: 4 * Math.random(), s: .3 }); sfx.crash(); G.shake = Math.max(G.shake, .5); G.train.hurt(G.train.unitAt(b.x, b.y), 16); if (P.on !== 'ground' && Math.abs(P.x - b.x) < 2.3 && Math.abs(P.y - b.y) < 2) P.hurt(20, Math.sign(P.x - b.x) || 1); return; }
    if (b.kind === 'snow') {      // a ton of snow: cold, and bad for the fire
      b.gone = true; G.fx.snow(b.x, b.y, b.z, 26); sfx.puff(); G.shake = Math.max(G.shake, .4); const i = G.train.unitAt(b.x, b.y); G.train.hurt(i, 4); S.train[i].fire = 0; if (i === 0) { S.fire = Math.max(Math.min(S.fire, 8), S.fire - 13); G.alarm('snowed'); } if (P.on !== 'ground' && Math.abs(P.x - b.x) < 2.3 && Math.abs(P.y - b.y) < 2) { P.hurt(9, Math.sign(P.x - b.x) || 1); S.warm = Math.max(0, S.warm - 28); } return; }
    G.fx.boom(b.x, b.y, b.z); sfx.boom(); G.shake = Math.max(G.shake, .8); b.gone = true; const i = G.train.unitAt(b.x, b.y); G.train.hurt(i, b.kind === 'bomb' ? 15 : 11); if (Math.random() < .3 && S.train[i].fire <= 0 && S.train[i].hp > 0) { S.train[i].fire = 1; G.alarm('fire', i); }
    if (P.on !== 'ground' && Math.abs(P.x - b.x) < 2.5 && Math.abs(P.y - b.y) < 2) P.hurt(20, Math.sign(P.x - b.x) || 1); for (const f of this.foes) if (!f.car && Math.abs(f.x - b.x) < 2.4 && Math.abs(f.y - b.y) < 2) this.damage(f, 30, Math.sign(f.x - b.x) || 1);
  }
  step(dt) {
    const G = this.G; for (const c of this.cars) this.stepCar(c, dt); for (const f of this.foes) this.stepFoe(f, dt); this.boss?.step(dt);
    for (const b of this.bombs) {
      b.t += dt; if (b.st === 'fly') { const k = clamp(b.t / b.air); for (const [i, q] of ['x', 'y', 'z'].entries()) b[q] = lerp(b.a[i], b.to[i], k); b.y += Math.sin(k * 3.1416) * 3.4; if (k >= 1) { b.st = 'lie'; b.t = 0; if (b.kind === 'snow') this.explode(b); else sfx.clunk(); } }
      else if (b.st === 'lie') { if (b.t > b.fuse) this.explode(b); b.ring.scale.setScalar(1 + .08 * Math.sin(b.t * (6 + b.t * 6))); }
      else { const w = b.owner, dead = !w || w.gone || w.st === 'dead' || w.alive === false, to = w?.mark ? w.mark() : dead ? { x: b.a[0] + 6, y: 1, z: 8 } : { x: w.x, y: w.y + 1, z: w.z }, k = clamp(b.t / .6); b.x = lerp(b.a[0], to.x, k); b.y = lerp(b.a[1], to.y, k) + Math.sin(k * 3.1416) * 2.4; b.z = lerp(b.a[2], to.z, k); if (k >= 1) { b.gone = true; G.fx.boom(b.x, b.y, b.z); sfx.boom(); if (w?.mark && !dead) w.hurt(w.K.back); else if (!dead) { const c = w.car; this.damage(w, 99, -1); if (c) c.leave ||= c.t; } } }
      b.o.position.set(b.x, b.y, b.z); b.o.rotation.z = b.st === 'lie' ? 0 : b.t * -7; if (b.kind === 'snow') { if (Math.random() < dt * 30) G.fx.snow(b.x, b.y, b.z, 1); } else if (b.kind !== 'rubble' && Math.random() < dt * 40) G.fx.sparks(b.x + .15, b.y + .5, b.z, 1, { s: .13 });
    }
    for (const q of this.bolts) this.stepBolt(q, dt);
    for (const f of this.foes) if (f.gone) dropRig(f.r); for (const b of this.bombs) if (b.gone) { b.o.removeFromParent(); b.ring.removeFromParent(); b.ring.material.dispose(); } for (const b of this.bolts) if (b.gone) b.o.removeFromParent();
    for (const k of ['foes', 'cars', 'bombs', 'bolts']) if (this[k].some((q) => q.gone)) this[k] = this[k].filter((q) => !q.gone);
  }
  // A bolt or a cannonball flies to its target. Without one, or when the target is gone, it flies on, falls and sticks in what it hits
  stepBolt(q, dt) {
    const G = this.G, T = G.train, t = q.t, o = q.o, turn = (x, y, z) => o.rotation.set(0, Math.atan2(-z, x), Math.atan2(y, Math.hypot(x, z)));
    if (q.in) {                 // stuck: in somebody, in the train or in the ground
      const a = q.in; if (a.o) { if (a.o.gone || a.o.alive === false) q.gone = true; o.position.set(a.o.x + a.x, (a.o.y || 0) + a.y, (a.o.z || 0) + a.z); } else if (a.ground) { o.position.x -= G.v * dt; if (o.position.x < Math.min(T.tail, G.player.x) - 30) q.gone = true; } return;
    }
    if (t) {
      const c = t.car, f = t.foe || c?.foes[c.foes.length - 1], w = f || c; if (w && !w.gone) { t.x = w.x; if (c && f) { t.y = f.y + 1; t.z = f.z; } }
      q.k += dt * (q.big ? 46 : 34) / q.d; const k = clamp(q.k), p = [o.position.x, o.position.y, o.position.z]; o.position.set(lerp(q.a[0], t.x, k), lerp(q.a[1], t.y, k) + Math.sin(k * 3.14) * q.d * .03, lerp(q.a[2], t.z, k)); turn(t.x - q.a[0], t.y - q.a[1], t.z - q.a[2]);
      if (dt > 0 && k < 1) q.v = [(o.position.x - p[0]) / dt, (o.position.y - p[1]) / dt, (o.position.z - p[2]) / dt];
      const lost = t.foe ? t.foe.gone || t.foe.st === 'dead' : c ? c.gone : t.boss ? !this.boss?.alive : t.block ? G.block !== t.block : false;
      if (lost) { q.t = null; q.v ||= [t.x > q.a[0] ? 30 : -30, 0, 0]; } else if (k >= 1) { const s = Math.sign(t.x - q.a[0]) || 1, h = w || (t.boss && this.boss); this.strike(t, q.big || q.n || GEAR.bow.dmg[S.gear.bow], !!q.big); if (q.big || q.toss || !h) { q.gone = true; if (q.toss) { sfx.smash(); for (let i = 0; i < 9; i++) G.fx.dust(t.x, t.y, t.z + .3, q.toss === 'keg' ? [.6, .3, .2] : [.25, .25, .3], { vx: 6 * (Math.random() - .5), vy: 4 * Math.random(), s: .2 }); } } else this.stick(q, { o: h, x: t.x - h.x - s * .3, y: t.y - (h.y || 0), z: t.z - (h.z || 0) + .12 }); }
      return;
    }
    const v = q.v; v[1] -= (q.big ? 24 : 13) * dt; let x = o.position.x + v[0] * dt, y = o.position.y + v[1] * dt, z = o.position.z + v[2] * dt; turn(...v);
    if (q.room) { const e = q.room[v[0] > 0 ? 1 : 0]; if ((x - e) * v[0] >= 0) { o.position.set(e - Math.sign(v[0]) * .1, y, z); sfx.clunk(); return this.stick(q, {}); } }      // the end wall of the wagon
    const hi = o.position.y > 6.2, wall = hi ? T.sky(x) : T.roof(x); if (q.a[1] > 3.5 && Math.abs(z) < 1.6 && wall !== null && T.roof(o.position.x) === null && y < wall - .1 && y > FLOOR) { o.position.set(o.position.x, y, z); return this.stick(q, {}); }      // it fell between two wagons and hits the next one
    const r = Math.abs(z) < 1.6 && x < 5 && x > T.tail - .4 ? (y > 3 || o.position.y > 3 ? (hi ? T.sky(x) : T.roof(x)) ?? FLOOR : FLOOR) : null, low = r ?? -.28;
    if (y <= low) { y = low; o.position.set(x, y + .06, z); if (q.big) { q.gone = true; G.fx.boom(x, y + .3, z); sfx.boom(); } else this.stick(q, r === null ? { ground: 1 } : {}); return; }
    o.position.set(x, y, z);
  }
  // not more than 8 of them at a time
  stick(q, a) { q.in = a; const L = this.bolts.filter((b) => b.in && !b.gone); if (L.length > 8) L[0].gone = true; }
  // the cannon on the roof
  cannonAim() { const c = centre(S.train.findIndex((u) => u.k === 'cannon')); return this.targets(true).sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || Math.abs(a.x - c) - Math.abs(b.x - c))[0]; }
  // the barrel follows its target while it loads
  track() { const t = this.cannonAim(); if (t) this.G.train.gun.yaw = Math.atan2(GUN - t.z, t.x - centre(S.train.findIndex((u) => u.k === 'cannon'))); }
  cannon() { const i = S.train.findIndex((u) => u.k === 'cannon'), t = this.cannonAim(); if (!t) return false; const c = centre(i), T = this.G.train; T.gun.yaw = Math.atan2(GUN - t.z, t.x - c); T.gun.kick = 1; const gun = T.u[i]?.gun; if (gun) gun.rotation.y = T.gun.yaw; const a = T.gun.yaw; const H = lift(i); this.shoot(c + Math.cos(a) * 1.8, 4.95 + H, GUN - Math.sin(a) * 1.8, t, UNITS.cannon.dmg[S.train[i].lv - 1] * (this.G.spots.heavy ? 2.5 : 1)); this.G.spots.heavy = false; this.G.fx.shot(c + Math.cos(a) * 2, 5 + H, GUN - Math.sin(a) * 2, Math.cos(a) * 7, .5, -Math.sin(a) * 7); this.G.fx.sparks(c + Math.cos(a) * 2, 5 + H, GUN - Math.sin(a) * 2, 9); this.G.shake = Math.max(this.G.shake, .35); sfx.cannon(); return true; }
}
