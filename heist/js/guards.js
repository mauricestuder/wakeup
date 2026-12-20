// Guards: patrol, view cone, suspicion, chase, search, give up.
import * as THREE from 'three';
import { Character } from './assets.js';
import { collide, los, rayDist, findPath, walkable } from './world.js';
import { sfx } from './audio.js';

const LINES = {
  idle: ['*yawn*', 'Quiet night...', 'Is that dino staring at me?', 'Need... coffee...', 'La la la ♪', 'My feet hurt.', 'Who even buys soup paintings?', '*scratches head*'],
  huh: ['Huh?', 'Hmm?', "Who's there?", 'What was that?', '...hello?'],
  spot: ['HEY!', 'STOP, THIEF!', 'Gotcha now!', 'Freeze!'],
  lost: ["Must've been the wind.", "Lost 'em...", 'Was it a ghost?', 'Probably a mouse.', 'I need new glasses.'],
  alarm: ['The alarm!', 'Intruder!', 'Somebody call my mum!'],
  caught: ['Got you!', 'Nice try!', 'Not today!'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const CONE = { range: 8.5, half: 0.66, rays: 22 };
const SPEED = { patrol: 1.6, investigate: 2.3, chase: 4.9, alarm: 4.4 };

export class Guard {
  constructor(scene, def, bubbleLayer) {
    this.def = def;
    this.char = new Character('guard');
    scene.add(this.char.root);
    // view cone on the floor
    const n = CONE.rays;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 2) * 3), 3));
    const idx = [];
    for (let i = 0; i < n; i++) idx.push(0, i + 1, i + 2);
    geo.setIndex(idx);
    this.coneMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    this.cone = new THREE.Mesh(geo, this.coneMat);
    this.cone.frustumCulled = false;
    this.cone.renderOrder = 2;
    scene.add(this.cone);
    // speech bubble (HTML)
    this.bubble = document.createElement('div');
    this.bubble.className = 'bubble';
    bubbleLayer.appendChild(this.bubble);
    this.bubbleT = 0;
    this.pos = new THREE.Vector3();
    this.reset();
  }

  reset() {
    const [x, z] = this.def.route[0];
    this.pos.set(x, 0, z);
    const [nx, nz] = this.def.route[1];
    this.heading = Math.atan2(nx - x, nz - z);
    this.state = 'patrol';
    this.wp = 1;
    this.path = findPath(x, z, nx, nz);
    this.waitT = 0;
    this.susp = 0;
    this.lastSeen = new THREE.Vector3();
    this.lostT = 0;
    this.repathT = 0;
    this.stateT = 0;
    this.sayT = 6 + Math.random() * 10;
    this.seesPlayer = false;
    this.say('', 0);
    this.char.onceTimer = 0;
  }

  say(text, t = 2.2, cls = '') {
    this.bubble.textContent = text;
    this.bubble.className = 'bubble ' + cls;
    this.bubbleT = text ? t : 0;
  }

  setState(s) { this.state = s; this.stateT = 0; }

  goTo(x, z) { this.path = findPath(this.pos.x, this.pos.z, x, z); }

  // move along this.path; returns true when the path is finished
  follow(dt, speed) {
    while (this.path.length && Math.hypot(this.path[0][0] - this.pos.x, this.path[0][1] - this.pos.z) < 0.3) this.path.shift();
    if (!this.path.length) return true;
    const [tx, tz] = this.path[0];
    const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
    const step = Math.min(d, speed * dt);
    this.pos.x += (dx / d) * step;
    this.pos.z += (dz / d) * step;
    this.turnTo(Math.atan2(dx, dz), dt, 9);
    collide(this.pos, 0.34);
    return false;
  }

  turnTo(a, dt, rate) {
    const d = wrap(a - this.heading);
    this.heading += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
  }

  // can this guard see point (x,z)? returns closeness 0..1 or 0
  sees(x, z, range) {
    const dx = x - this.pos.x, dz = z - this.pos.z, dist = Math.hypot(dx, dz);
    if (dist > range) return 0;
    const ang = Math.abs(wrap(Math.atan2(dx, dz) - this.heading));
    if (dist > 1.1 && ang > CONE.half) return 0;
    if (!los(this.pos.x, this.pos.z, x, z)) return 0;
    return 1 - dist / range;
  }

  update(dt, game) {
    const pl = game.player;
    const alarm = game.alarmT > 0;
    const range = alarm ? CONE.range * 1.25 : CONE.range;
    this.stateT += dt;
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.say('', 0); }

    // ---------- perception ----------
    let close = 0;
    if (!pl.hidden && game.state === 'play') {
      close = this.sees(pl.pos.x, pl.pos.z, range);
      const dist = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
      if (close > 0 && dist < 1.1 && pl.mode === 'sneak' && Math.abs(wrap(Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) - this.heading)) > CONE.half) close = 0;
      if (close > 0) {
        const mult = (pl.mode === 'run' && pl.moving ? 1.6 : pl.mode === 'sneak' ? 0.6 : 1) * (alarm ? 1.6 : 1);
        this.susp += dt * (0.45 + close * 1.9) * mult;
        this.lastSeen.copy(pl.pos);
      } else if (pl.noise > 0 && this.state !== 'chase') {
        const heard = los(this.pos.x, this.pos.z, pl.pos.x, pl.pos.z) ? pl.noise : pl.noise * 0.5;
        if (dist < heard) {
          this.susp = Math.min(0.75, this.susp + dt * 0.6);
          this.lastSeen.copy(pl.pos);
          if (this.state === 'patrol') { this.setState('suspicious'); this.say(pick(LINES.huh), 1.6, 'q'); sfx.huh(); }
        }
      }
    }
    this.seesPlayer = close > 0;

    // ---------- state machine ----------
    let anim = 'idle', animSpeed = 1;
    switch (this.state) {
      case 'patrol': {
        if (this.waitT > 0) {
          this.waitT -= dt;
          anim = this.lookHere ? 'look' : 'idle';
          if (this.waitT <= 0) this.goTo(...this.def.route[this.wp]);
        } else if (this.follow(dt, SPEED.patrol)) {
          const [, , w, look] = this.def.route[this.wp];
          this.wp = (this.wp + 1) % this.def.route.length;
          this.waitT = w || 0;
          this.lookHere = !!look;
          if (!this.waitT) this.goTo(...this.def.route[this.wp]);
        } else { anim = 'walk'; animSpeed = 0.9; }
        this.sayT -= dt;
        if (this.sayT <= 0) {
          this.sayT = 9 + Math.random() * 12;
          if (Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 16) this.say(pick(LINES.idle), 2.6);
        }
        if (this.susp > 0.3) { this.setState('suspicious'); this.say(pick(LINES.huh), 1.6, 'q'); sfx.huh(); }
        if (alarm) this.startAlarm(game);
        break;
      }
      case 'suspicious': {
        anim = 'look';
        this.turnTo(Math.atan2(this.lastSeen.x - this.pos.x, this.lastSeen.z - this.pos.z), dt, 4.5);
        if (!this.seesPlayer) this.susp -= dt * 0.12;
        if (this.bubbleT <= 0 && this.susp > 0.3) this.say('?', 0.5, 'q');
        if (this.susp >= 1) this.spot(game);
        else if (!this.seesPlayer && this.stateT > 1.6 && this.susp > 0.25) { this.setState('investigate'); this.goTo(this.lastSeen.x, this.lastSeen.z); }
        else if (this.susp <= 0.05) this.giveUp(false);
        if (alarm) this.startAlarm(game);
        break;
      }
      case 'investigate': {
        if (this.seesPlayer) { this.setState('suspicious'); break; }
        this.susp = Math.max(0.2, this.susp - dt * 0.05);
        if (this.follow(dt, SPEED.investigate)) { this.setState('search'); }
        else { anim = 'walk'; animSpeed = 1.2; }
        if (alarm) this.startAlarm(game);
        break;
      }
      case 'alert': { // little jump before running
        this.turnTo(Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z), dt, 10);
        if (this.stateT > 0.55) { this.setState('chase'); this.repathT = 0; }
        break;
      }
      case 'chase': {
        anim = 'run'; animSpeed = 1.1;
        if (this.seesPlayer) { this.lostT = 0; this.susp = 1; this.lastSeen.copy(pl.pos); }
        else this.lostT += dt;
        const tx = this.lastSeen.x, tz = this.lastSeen.z;
        this.repathT -= dt;
        if (this.seesPlayer && walkable(this.pos.x, this.pos.z, tx, tz)) this.path = [[tx, tz]];
        else if (this.repathT <= 0) { this.repathT = 0.35; this.goTo(tx, tz); }
        const done = this.follow(dt, alarm ? SPEED.chase * 1.08 : SPEED.chase);
        if (Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 0.85 && !pl.hidden) { game.caught(this); break; }
        if ((done && !this.seesPlayer) || this.lostT > 5) { this.setState('search'); sfx.lost(); }
        break;
      }
      case 'search': {
        anim = 'look';
        if (this.seesPlayer && this.susp > 0.6) { this.spot(game); break; }
        if (this.seesPlayer) { this.setState('suspicious'); break; }
        this.susp = Math.max(0, this.susp - dt * 0.2);
        if (this.stateT > 3.2) this.giveUp(true);
        break;
      }
      case 'alarm': {
        if (this.seesPlayer && this.susp >= 0.5) { this.spot(game); break; }
        if (this.follow(dt, SPEED.alarm)) anim = 'look';
        else { anim = 'run'; animSpeed = 0.9; }
        if (!alarm) this.giveUp(false);
        break;
      }
      case 'return': {
        if (this.follow(dt, SPEED.patrol * 1.1)) { this.setState('patrol'); this.goTo(...this.def.route[this.wp]); }
        else { anim = 'walk'; animSpeed = 0.95; }
        if (this.susp > 0.3) { this.setState('suspicious'); this.say(pick(LINES.huh), 1.6, 'q'); sfx.huh(); }
        if (alarm) this.startAlarm(game);
        break;
      }
    }
    this.susp = Math.max(0, Math.min(1, this.susp));

    if (this.state !== 'alert') this.char.play(anim, 0.2, animSpeed);
    this.char.update(dt);
    this.char.root.position.copy(this.pos);
    this.char.root.rotation.y = this.heading;
    this.updateCone(range);
  }

  spot(game) {
    this.susp = 1;
    if (this.state === 'chase' || this.state === 'alert') return;
    this.setState('alert');
    this.char.once('alert', 0.08, 1.4);
    this.say('!', 1.2, 'bang');
    setTimeout(() => { if (this.state === 'chase') this.say(pick(LINES.spot), 1.6, 'bang'); }, 600);
    sfx.spotted();
    game.onSpotted(this);
  }

  startAlarm(game) {
    this.setState('alarm');
    this.say(pick(LINES.alarm), 1.8, 'bang');
    const a = game.alarmPos;
    this.goTo(a.x + (Math.random() - 0.5) * 3, a.z + (Math.random() - 0.5) * 3);
  }

  giveUp(talk) {
    if (talk) this.say(pick(LINES.lost), 2.4);
    this.susp = Math.min(this.susp, 0.1);
    // walk back to the closest patrol point
    let best = 0, bd = Infinity;
    this.def.route.forEach(([x, z], i) => { const d = Math.hypot(x - this.pos.x, z - this.pos.z); if (d < bd) { bd = d; best = i; } });
    this.wp = best;
    this.waitT = 0;
    this.setState('return');
    this.goTo(...this.def.route[best]);
  }

  updateCone(range) {
    const pos = this.cone.geometry.attributes.position;
    const n = CONE.rays;
    const ox = this.pos.x + Math.sin(this.heading) * 0.25, oz = this.pos.z + Math.cos(this.heading) * 0.25;
    pos.setXYZ(0, ox, 0.04, oz);
    for (let i = 0; i <= n; i++) {
      const a = this.heading - CONE.half + (2 * CONE.half * i) / n;
      const dx = Math.sin(a), dz = Math.cos(a);
      const d = rayDist(ox, oz, dx, dz, range);
      pos.setXYZ(i + 1, ox + dx * d, 0.04, oz + dz * d);
    }
    pos.needsUpdate = true;
    const c = this.state === 'chase' || this.state === 'alert' ? 0xff3b3b
      : this.state === 'alarm' ? 0xff7a2e
      : this.susp > 0.25 ? 0xffa53a : 0xffe066;
    this.coneMat.color.setHex(c);
    this.coneMat.opacity = 0.16 + this.susp * 0.18;
  }
}
