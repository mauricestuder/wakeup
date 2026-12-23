// The bosses. All throw bombs that you can hit back; a cannon helps.
import * as THREE from 'three';
import { made, rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { BOSS, DRIVE, UNITS, LANES } from './data.js';
import { S, give } from './state.js';
import { centre, colX, BOILER } from './train.js';
import { pixel } from './look.js';
import { TIPS } from './story.js';
import { damp, clamp, lerp } from './noise.js';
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
// The giant ape stands on your own roof. It throws pieces of houses, and hits the roof with both fists when you come near. After that it is tired
export class King extends Boss {
  constructor(G) { super(G, 'ape'); this.r = rig('kong'); this.o.add(this.r.o); this.w = 3; this.h = 4; this.part = 4; this.z = LANES.giant; this.dir = 1; const L = this.places(); this.leap(L[L.length - 1], [L[L.length - 1][0] + 13, 24, -9], 1.5); }
  places() { const L = S.train.map((u, i) => [centre(i), i, u.k]).filter(([, i, k]) => i && k !== 'tender' && !S.train[i + 1]?.up), Q = L.filter(([, , k]) => k !== 'cannon'); return (Q.length ? Q : L).map(([x]) => [x, this.G.train.sky(x)]).concat(L.length > 1 ? [] : [[2.2, BOILER]]); }
  leap(to, from = [this.x, this.y, this.z], dur = 1.05) { this.st = 'leap'; this.k = 0; this.dur = dur; this.from = from; this.to = to; this.dir = Math.sign(to[0] - from[0]) || 1; [this.x, this.y, this.z] = from; sfx.roar(); }
  mark() { return { x: this.x, y: this.y + 2.9, z: .5, boss: true }; }
  near(P) { return this.alive && this.st !== 'leap' && P.on !== 'ground' && P.y > 3 && Math.abs(P.y - this.y) < 2 && Math.abs(P.x - this.x) < 3.2; }
  punch(n) { this.hurt(n * (this.st === 'tired' ? .42 : .1)); }
  land(R, me, wood) { const G = this.G, P = G.player; G.shake = Math.max(G.shake, .9); sfx.slam(); for (let i = 0; i < 18; i++) G.fx.dust(this.x + (Math.random() - .5) * R * 1.6, this.y + .1, .5, [.7, .68, .6], { vx: 9 * (Math.random() - .5), vy: 3 * Math.random(), s: .3 }); G.train.hurt(G.train.unitAt(this.x, this.y), wood); if (P.on !== 'ground' && P.y > 3 && Math.abs(P.y - this.y) < 2 && Math.abs(P.x - this.x) < R) P.hurt(me, Math.sign(P.x - this.x) || 1); }
  step(dt) {
    this.t += dt; const G = this.G, T = G.train, P = G.player, p = this.hp / this.max; let how = 'idle', arms = null;
    if (!this.alive) { this.vy = (this.vy ?? 7) - 22 * dt; this.y = Math.max(-.3, this.y + this.vy * dt); this.z += this.t < 1.1 ? dt * 6.5 : 0; this.x -= this.y < .2 ? G.v * dt : dt; if (this.y < .2 && !this.fell) { this.fell = 1; sfx.slam(); G.shake = 1; for (let i = 0; i < 24; i++) G.fx.dust(this.x + (Math.random() - .5) * 5, .2, this.z, G.world.L.dust, { vy: 5 * Math.random(), s: .4 }); } how = 'down'; if (this.t > 5) { this.free(); G.life.boss = null; return; } }
    else if (this.st === 'leap') { this.k = Math.min(1, this.k + dt / this.dur); const k = this.k, [a, b, c] = this.from; this.x = lerp(a, this.to[0], k); this.y = lerp(b, this.to[1], k) + Math.sin(k * 3.1416) * 4; this.z = lerp(c, LANES.giant, k); how = 'air'; if (k >= 1) { this.st = 'stand'; this.cd = 1.3; this.land(2.6, 14, 9); } }
    else {
      const d = P.x - this.x, i = T.unitAt(this.x), under = P.y < this.y - 2 && P.on === 'train' && T.unitAt(P.x) === i, close = this.near(P); this.dir = Math.sign(d) || 1; this.cd -= dt;
      if (this.st === 'up') { arms = 1; this.wind -= dt; if (this.wind <= 0) { this.st = 'tired'; this.wind = p < .4 ? 1.5 : 1.9; this.land(3.9, 26, under ? 13 : 7); } }
      else if (this.st === 'tired') { arms = -1; this.wind -= dt; if (Math.random() < dt * 6) G.fx.steam(this.x + this.dir * 1.7, this.y + 3.5, .6, { s: .2, l: .5, vx: this.dir * 2 }); if (this.wind <= 0) { this.st = 'stand'; this.cd = .8; } }
      else if (p < this.part / 4 - .25 && this.part > 1) { this.part--; const L = this.places().filter(([x]) => Math.abs(x - this.x) > 3); if (L.length) this.leap(L[(Math.random() * L.length) | 0]); if (this.part === 2) G.life.raid({ foes: ['ape', 'ape'], by: 'drop' }); if (this.part === 1) G.life.raid({ foes: ['roc', 'roc'], by: 'birds' }); }
      else if (this.cd < 0) { if (close || under) { this.st = 'up'; this.wind = p < .4 ? .75 : .95; sfx.hoot(.4); } else { this.cd = this.K.every * (p < .4 ? .8 : 1) * (S.hard ? .9 : 1); this.r.swing = 1; for (let q = 0; q < (p < .5 && Math.random() < .5 ? 2 : 1); q++) G.life.bomb(this.x + this.dir * 1.8, this.y + 3.8, .4, this.spot(q ? 7 : 2.2), this, 'rubble', this.K.fuse); sfx.throw(); } }
    }
    pose(this.r, how, dt, { face: this.dir }); if (arms) { const b = this.r.b, k = arms > 0 ? 2.75 : .55; b.armL.rotation.z = damp(b.armL.rotation.z, k, 30, dt); b.armR.rotation.z = damp(b.armR.rotation.z, k, 30, dt); b.body.rotation.z = damp(b.body.rotation.z, arms > 0 ? .22 : -.4, 20, dt); }
    this.o.position.set(this.x, this.y, this.z);
  }
  free() { this.o.removeFromParent(); dropRig(this.r); }
}
// The Dusk itself. A bright fire burns it. It holds the wagons with its hands and blows into your fire
export class Night extends Boss {
  constructor(G) { super(G, 'dusk'); this.face = new THREE.Group(); this.eyes = made('ash_duskeyes'); this.jaw = made('ash_duskjaw'); this.jaw.position.y = -2.2; this.face.add(made('ash_duskface'), this.eyes, this.jaw); this.face.traverse((m) => { m.castShadow = m.receiveShadow = false; }); this.o.add(this.face); this.hands = []; this.w = 20; this.h = 12; this.x = G.player.x - 30; this.y = 7; this.z = -25; this.n = 0; this.open = this.dark = 0; this.cd = 3; sfx.roar(); }
  mark() { return { x: this.x, y: this.y + 1.5, z: this.z + 6, boss: true }; }
  near(P) { return this.alive && P.on === 'train' && this.hands.some((q) => q.st === 'hold' && Math.abs(q.x - P.x) < 2.5 && Math.abs(q.y - P.y) < 1.4); }
  punch(n) { const P = this.G.player, q = this.hands.filter((k) => k.st === 'hold').sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]; if (!q) return; q.hp -= n; q.flash = .15; this.G.fx.sparks(q.x, q.y + 1, .5, 8, { r: 1.8, g: 1, b: 2.8 }); if (q.hp <= 0) { q.st = 'off'; q.t = 0; this.hurt(this.K.back); sfx.screech(); } }
  // how much the hands hold the train back
  get drag() { return this.alive ? this.hands.filter((q) => q.st === 'hold').length * this.K.drag : 0; }
  grab() {
    const G = this.G, T = G.train, L = T.cols.map((c, i) => i).filter((i) => i > 0 && !this.hands.some((q) => q.i === i) && T.roof(colX(i)) !== null); if (!L.length) return; const i = L[(Math.random() * L.length) | 0], x = colX(i) + (Math.random() - .5) * 3, y = T.sky(x) ?? 4.12, o = made('ash_duskhand'), ring = new THREE.Mesh(G.life.ringG, pixel(new THREE.MeshBasicMaterial({ color: '#b55088', transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false }), 'ring'));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .08, .1); G.scene.add(o, ring); this.hands.push({ i, x, y, o, ring, st: 'come', t: 0, hp: this.K.grip * (S.hard ? 1.3 : 1) }); sfx.ghost();
  }
  step(dt) {
    this.t += dt; const G = this.G, T = G.train, P = G.player, p = this.hp / this.max, bright = S.fire >= DRIVE.bright && S.fire <= DRIVE.hot; let mouth = 0;
    if (!this.alive) { this.dark = damp(this.dark, 0, 1.4, dt); this.z -= dt * 9; this.y += dt * 2; this.x -= dt * 7; this.face.scale.setScalar(Math.max(.05, 1 - this.t / 5)); mouth = 1; if (Math.random() < dt * 12) G.fx.sparks(this.x + (Math.random() - .5) * 14, this.y + Math.random() * 6, this.z + 5, 6, { s: .5 }); if (this.t > 5) { this.free(); G.life.boss = null; return; } }
    else {
      this.dark = damp(this.dark, .8 - (bright ? .3 : 0), 1.2, dt); this.x += clamp((P.x - 1 + Math.sin(this.t * .4) * 5 - this.x) * .8, -9, 9) * dt; this.y = 7 + Math.sin(this.t * .9) * .6; S.gap = Math.max(S.gap, 120);
      if (bright && this.t > 2) { this.hp -= this.K.light * dt * (S.fire - 55) / 25; if (Math.random() < dt * 9) G.fx.fire(this.x + (Math.random() - .5) * 13, this.y + Math.random() * 6 - 1, this.z + 5.5, { s: 1.3, l: .7 }); if (this.hp <= 0) { this.hp = .01; this.hurt(1); return; } }
      if (this.blow > 0) {        // first it breathes in, then it blows
        const a = this.blow; this.blow -= dt; mouth = 1; const fx = 1.5;
        if (this.blow > 1.1) { if (Math.random() < dt * 30) G.fx.dust(fx + Math.random() * 6 - 3, 6 + Math.random() * 3, -4, [.4, .35, .5], { vx: (this.x - fx) * .5, vy: 2, vz: -9, l: .8 }); }
        else { if (a > 1.1) { sfx.blow(); G.shake = Math.max(G.shake, .5); } S.fire = Math.max(Math.min(S.fire, 8), S.fire - this.K.breath * (S.hard ? 1.2 : 1) * dt / 1.1); for (let q = 0; q < 2; q++) G.fx.dust(lerp(this.x, fx, Math.random()), lerp(this.y - 1, 4, Math.random()), lerp(this.z + 6, 0, Math.random()), [.3, .24, .42], { vx: (fx - this.x) * .8, vy: -4, vz: 12, s: .7, l: .7 }); }
      } else if ((this.cd -= dt) < 0) {
        const most = p < .35 ? 3 : p < .7 ? 2 : 1, held = this.hands.filter((q) => q.st !== 'off').length; this.cd = this.K.every * (p < .4 ? .75 : 1) * (S.hard ? .88 : 1) * (S.fire < DRIVE.steam ? .7 : 1); this.n++;
        if (this.n % 3 === 0 || held >= most) { this.blow = 2.8; sfx.breathe(); if (!((G.warned.blow || -99) > G.t - 25)) { G.warned.blow = G.t; G.say(TIPS.blow, 4); } } else this.grab();
      }
      if ((p < .66 && this.calls < 1) || (p < .33 && this.calls < 2)) { this.calls++; G.life.raid({ by: 'dead', foes: this.calls > 1 ? ['burner', 'zombie', 'burner'] : ['zombie', 'burner'] }); }
    }
    for (const q of this.hands) {
      q.t += dt; q.flash = Math.max(0, (q.flash || 0) - dt); if (!this.alive && q.st !== 'off') { q.st = 'off'; q.t = 0; } let k = 1;
      if (q.st === 'come') { k = clamp(q.t / 1.2); if (k >= 1) { q.st = 'hold'; q.ring.visible = false; sfx.slam(); G.shake = Math.max(G.shake, .5); if (P.on !== 'ground' && Math.abs(P.x - q.x) < 2 && Math.abs(P.y - q.y) < 1.5) P.hurt(17, Math.sign(P.x - q.x) || 1); } }
      else if (q.st === 'hold') { const u = T.unitAt(q.x, q.y); G.train.hurt(u, this.K.squeeze * dt * (S.hard ? 1.25 : 1), true); if (Math.random() < dt * 5) G.fx.dust(q.x + (Math.random() - .5) * 3, q.y + .2, .3, [.3, .22, .42], { vy: 1.5, s: .3 }); }
      else { k = 1 - clamp(q.t / .7); if (k <= 0) q.gone = true; }
      const e = k * k; q.o.position.set(q.x - (1 - e) * 5, q.y + (1 - e) * 13 + (q.st === 'hold' ? Math.sin(q.t * 7) * .03 : 0), LANES.giant - (1 - e) * 8); q.o.scale.setScalar(q.flash > 0 ? 1.12 : 1);
    }
    for (const q of this.hands) if (q.gone) this.drop(q); this.hands = this.hands.filter((q) => !q.gone);
    this.open = damp(this.open, mouth, 5, dt); this.jaw.position.y = -2.2 - this.open * 1.9; this.eyes.scale.y = Math.sin(this.t * 1.3) > .985 ? .15 : bright ? .72 : 1 + this.open * .15; this.o.position.set(this.x, this.y, this.z); this.face.rotation.z = Math.sin(this.t * .6) * .04;
  }
  drop(q) { q.o.removeFromParent(); q.ring.removeFromParent(); q.ring.material.dispose(); }
  free() { this.o.removeFromParent(); for (const q of this.hands) this.drop(q); this.hands = []; }
}
export const makeBoss = (G, id) => new { chief: Chief, iron: Iron, plough: Plough, ape: King, dusk: Night }[id](G);
