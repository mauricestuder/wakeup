// The dry inside of your base. Every building you own is a room, side by side in the same order as outside, and you walk through them.
import * as THREE from 'three';
import { S, lvl, save } from './state.js';
import { PARTS, MATS, DRONE } from './data.js';
import { dryModel, merge } from './assets.js';
import { damp, clamp, lerp, rng } from './noise.js';
import { inp, hit } from './input.js';
import { sfx } from './audio.js';

const RW = 10, RH = 5.75, WALK = -1.3, LIFT = 3.9;
const LAMP = { dock: '#ffd9a0', oxygen: '#9affc8', generator: '#8ae4ff', lab: '#a8e8ff', garden: '#ffe0a8', aquarium: '#8ad8ff', reactor: '#ffa0c8', light: '#a8ffc0', dome: '#ffe4a0' };

export class Inside {
  constructor(G, quality) {
    this.G = G; this.on = false; this.site = 'home'; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(37, 1, 1, 160); this.t = 0; this.crew = []; this.fish = []; this.rooms = []; this.o = new THREE.Group(); this.scene.add(this.o);
    this.hemi = new THREE.HemisphereLight('#f4fbff', '#8a7564', 1.5); const d = this.sun = new THREE.DirectionalLight('#fff2dc', 1.9); d.castShadow = quality > 0; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 1, far: 50 }); d.shadow.normalBias = .06; d.shadow.bias = -.001;
    this.lamp = new THREE.PointLight('#ffd9a0', 26, 14, 1.4); this.scene.add(this.hemi, d, d.target, this.lamp);
    this.me = this.man(); this.x = 0; this.f = 0; this.y = 0; this.vx = 0; this.face = 1; this.scene.add(this.me.o); this.outside();
  }
  man(tint) { const o = dryModel('man', tint), n = {}; o.traverse((q) => { if (q.name) n[q.name] = q; }); return { o, n, ph: 0, k: 0, yaw: .5, arm: 0 }; }
  // sea and sea floor around the base
  outside() {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5ec4d0'); g.addColorStop(.5, '#1f7f95'); g.addColorStop(1, '#0a4458'); c.fillStyle = g; c.fillRect(0, 0, 4, 128);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 90), new THREE.MeshBasicMaterial({ map: tx })); this.sky.position.set(0, 14, -46);
    this.sand = new THREE.Mesh(new THREE.BoxGeometry(420, 30, 48), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial({ color: i === 2 ? '#b9a676' : '#4a4438', roughness: 1 }))); this.sand.position.set(0, -15.75, -24); this.sand.receiveShadow = true; this.scene.add(this.sky, this.sand);
    const r = rng(5); this.deco = new THREE.Group(); this.scene.add(this.deco);
    for (let i = 0; i < 44; i++) { const m = dryModel(['kelpA', 'rock0', 'fanRed', 'rock1', 'fanPurple', 'brain'][i % 6]); m.position.set(-70 + i * 3.6 + r() * 3, -.75, -12 - r() * 20); m.scale.setScalar(.8 + r() * 1.1); m.rotation.y = r() * 6; m.traverse((q) => { q.castShadow = false; }); this.deco.add(m); } const all = merge(this.deco); this.scene.remove(this.deco); this.scene.add(this.deco = all);
    for (let i = 0; i < 12; i++) { const m = dryModel('fusilier'); m.scale.setScalar(.8 + r() * .3); m.rotation.order = 'YXZ'; this.scene.add(m); this.fish.push({ m, x: r() * 26, y: 3 + r() * 4, z: -13 - r() * 7, s: 1.6 + r() * .4 }); }
  }
  // puts the rooms together from the buildings you have
  build() {
    const home = this.site === 'home', key = home ? JSON.stringify([S.parts, S.spots]) : 'outpost'; if (key === this.key) { this.shelves(); return; } this.key = key;
    this.o.clear(); this.hull?.traverse((q) => q.geometry?.dispose()); const fix = new THREE.Group(); this.pile = null; this.rooms = [{ k: 'dock', c: 0, f: 0 }]; this.stock = null; this.tank = [];
    if (home) for (const k in S.parts) { const s = S.spots[k]; this.rooms.push({ k, c: +s.slice(1), f: s[0] === 'u' ? 1 : 0 }); } else this.rooms.push({ k: 'light', c: 1, f: 0 });
    const g = this.rooms.filter((r) => !r.f).map((r) => r.c); this.c0 = Math.min(...g); this.c1 = Math.max(...g);
    for (let c = this.c0; c <= this.c1; c++) if (!this.at(c, 0)) this.rooms.push({ k: 'corridor', c, f: 0 });
    const put = (n, x, y, sx = 1) => { const m = dryModel(n); m.position.set(x, y, 0); m.scale.x = sx; fix.add(m); return m; };
    this.lifts = {};
    for (const r of this.rooms) {
      const x = r.c * RW, y = r.f * RH; r.x = x; r.y = y; put(r.k === 'corridor' ? 'corridor' : 'shell', x, y); if (r.k !== 'corridor') put('in_' + r.k, x, y);
      if (this.at(r.c - 1, r.f)) put('door', x - RW / 2, y); else put('cap', x - RW / 2, y, -1); if (!this.at(r.c + 1, r.f)) put('cap', x + RW / 2, y);
      if (r.f && this.at(r.c, 0)) { put('lift', x + LIFT, 0); const m = dryModel('liftdeck'); m.position.x = x + LIFT; this.o.add(m); this.lifts[r.c] = { m, y: 0 }; }
      if (r.k !== 'corridor' && r.k !== 'dock' && home) for (let i = 0; i < PARTS[r.k].cost.length; i++) if (i < lvl(r.k)) { const m = put('levellamp', x - 4.1 + i * .5, y + 4.35); m.position.z = -4.9; }
      if (r.k === 'dock') { const d = dryModel('sub'); d.scale.setScalar(.42); d.rotation.y = 1.57 + .25; d.position.set(x - 2.1, y + .55, -3.2); this.o.add(d); this.boat = d; }
      if (r.k === 'storage') this.stock = r;
      if (r.k === 'aquarium') this.fill(r);
    }
    this.hull = merge(fix); this.o.add(this.hull);
    while (this.crew.length < (home ? lvl('quarters') : 0)) { const m = this.man(['#ffb0a0', '#b0ffb8', '#ffe8ff'][this.crew.length]); m.x = m.to = 0; m.wait = 1 + this.crew.length; this.scene.add(m.o); this.crew.push(m); }
    this.shelves();
  }
  at(c, f) { return this.rooms.find((r) => r.c === c && r.f === f); }
  // your real materials on the shelves of the storage
  shelves() {
    if (this.pile) this.o.remove(this.pile); this.pile = null; const r = this.stock; if (!r) return; this.pile = new THREE.Group(); this.o.add(this.pile);
    Object.keys(MATS).forEach((k, i) => { const n = Math.min(6, Math.ceil((S.mats[k] || 0) / 2)); for (let j = 0; j < n; j++) { const m = dryModel(k); m.scale.setScalar(.62); m.position.set(r.x - 2.75 + (i % 3) * 2.75 + (j % 3 - 1) * .72, r.y + (i > 2 ? .42 : 2.32), -3.6 - (j / 3 | 0) * .8); m.rotation.y = i + j * 2; this.pile.add(m); } });
  }
  fill(r) { ['fusilier', 'fusilier', 'fusilier', 'jelly', 'nautilus', 'dumbo', 'glowsquid', 'turtle'].forEach((id, i) => { if (!S.scans[id]) return; const m = dryModel(id); m.scale.setScalar(id === 'fusilier' ? .5 : id === 'turtle' ? .3 : .36); m.rotation.order = 'YXZ'; this.o.add(m); this.tank.push({ m, id, r, a: i * 1.7, h: 1.9 + (i * .61 % 1) * 1.7 }); }); }
  enter(site) {
    const again = this.on && this.site === site; this.on = true; this.site = site; this.key = null; this.build(); const deep = site !== 'home'; this.sky.material.color.set(deep ? '#0d2430' : '#ffffff'); this.sand.material.forEach((m, i) => m.color.set(i === 2 ? (deep ? '#2c3a3e' : '#b9a676') : deep ? '#1c2224' : '#4a4438')); this.deco.visible = !deep; for (const f of this.fish) f.m.visible = !deep;
    if (!again) { this.x = -.2; this.f = 0; this.y = 0; this.vx = 0; this.face = 1; this.ride = null; this.cx = 0; this.cy = 0; } document.body.classList.add('inside');
    const G = this.G; if (G.base.report) { G.say(G.base.report.replace(/<\/b>/, '. ').replace(/<[^>]+>/g, '')); G.base.report = ''; }
    if (!S.met.walk) { S.met.walk = 1; setTimeout(() => G.say(inp.touch ? 'This is your base. Walk with your left thumb' : 'This is your base. Walk with A and D, use things with E'), 700); }
  }
  exit() { this.on = false; document.body.classList.remove('inside'); }
  // what you can use in a room: [place, text, word on the button, action]
  uses(r) {
    const B = this.G.base, open = (t) => () => { sfx.ui(); B.sel = null; B.open(t); }, look = (x) => [x, `Look at the ${PARTS[r.k].name.toLowerCase()}`, 'Look', () => { sfx.ui(); B.tab = ''; B.sel = r.k; B.open('build'); }], home = this.site === 'home';
    switch (r.k) {
      case 'corridor': return [];
      case 'dock': return [[-2.1, 'Get into your submarine', 'Dive', () => B.dive()], home ? [2.5, 'Plan and build your base', 'Build', open('build')] : [2.5, 'Upgrade your submarine', 'Upgrade', open('gear')]];
      case 'workshop': return [[-1.8, 'Upgrade your submarine', 'Upgrade', open('gear')], look(2.4)];
      case 'lab': return [[-2, 'Research new technology', 'Research', open('tech')], look(2.4)];
      case 'quarters': return [[-2.6, S.slept < S.trips ? 'Sleep until things grow back a little' : 'You are not tired. Go on an expedition first', 'Sleep', () => this.sleep()], look(2.4)];
      case 'garden': return [[-1.6, S.picked < S.trips ? 'Pick fresh food' : 'Nothing is ripe. Come back after an expedition', 'Pick', () => this.pick()], look(2.4)];
      case 'aquarium': return [[-2.4, 'Open the creature book', 'Book', open('book')], look(2.2)];
      case 'light': return home ? [look(-2.4), [2.3, S.outpost ? 'Travel to the outpost' : 'No signal. Build an outpost in the Midnight Hollow', 'Travel', () => (S.outpost ? B.travel() : sfx.no())]] : [[0, S.parts.light ? 'Travel to your main base' : 'You need the signal tower at your main base to travel', 'Travel', () => (S.parts.light ? B.travel() : sfx.no())]];
      default: return [look(0)];
    }
  }
  sleep() {
    if (S.slept >= S.trips) { sfx.no(); return; } if (this.G.busy) return; S.slept = S.trips;
    this.G.fade(() => { S.time += 150; const l = lvl('drones'), n = l ? Math.floor(150 / DRONE[l - 1]) : 0; let t = ''; for (let i = 0; i < n; i++) t = this.G.droneDrop(); if (n) S.flown = {}; save(); this.shelves(); sfx.kit(); this.G.say(n ? `Good morning. Your drones brought ${n} ${n > 1 ? 'pieces' : 'piece'} while you slept` : 'Good morning. You slept well'); });
  }
  pick() { if (S.picked >= S.trips) { sfx.no(); return; } S.picked = S.trips; S.fed = true; this.me.arm = 1; sfx.kit(); save(); this.G.say('Fresh food: +30 s oxygen on your next expedition'); }
  // moves the arms and legs of a person
  pose(m, v, dt, sc = 1) {
    const a = Math.abs(v), n = m.n; m.k = damp(m.k, clamp(a / 3), 10, dt); const o = Math.sin(m.ph); m.ph += a * dt * 1.75; if (sc === 1 && a > 1 && o * Math.sin(m.ph) < 0) sfx.step();
    const s = Math.sin(m.ph), c = Math.cos(m.ph), k = m.k, run = clamp((a - 5) / 3), b = Math.sin(this.t * 1.8 + m.ph) * .025; m.arm = Math.max(0, m.arm - dt * 1.4); const u = Math.sin(m.arm * Math.PI);
    n.m_legL.rotation.x = -s * (.55 + run * .3) * k; n.m_legR.rotation.x = s * (.55 + run * .3) * k; n.m_shinL.rotation.x = Math.max(0, -c) * (.8 + run * .5) * k + .04; n.m_shinR.rotation.x = Math.max(0, c) * (.8 + run * .5) * k + .04;
    n.m_armL.rotation.set(s * .5 * k + b, 0, .06); n.m_armR.rotation.set(-s * .5 * k - b - u * 1.5, 0, -.06); n.m_foreL.rotation.x = -.2 - (.25 + run * .8) * k; n.m_foreR.rotation.x = -.2 - (.25 + run * .8) * k - u * .5;
    n.m_body.rotation.set(.05 * k + run * .1, -s * .1 * k, 0); n.m_head.rotation.set(b, s * .06 * k, 0); m.o.position.y += Math.abs(c) * .05 * k;
  }
  update(dt, active) {
    const G = this.G; this.t += dt; const mx = active ? inp.mx : 0, my = active ? inp.my : 0, c = Math.round(this.x / RW), r = this.room = this.at(c, this.f) || this.rooms[0], lift = this.lifts[c];
    // lift
    const atLift = lift && Math.abs(this.x - c * RW - LIFT) < .95; this.lift = atLift && !this.ride ? (this.f ? 'down' : 'up') : null;
    if (atLift && !this.ride && Math.abs(my) > .5 && (my > 0) === !this.f) { this.ride = { c, to: this.f ? 0 : 1 }; sfx.lift(); }
    if (this.ride) { const q = this.ride, L = this.lifts[q.c], ty = q.to * RH; this.vx = 0; this.x = damp(this.x, q.c * RW + LIFT, 12, dt); this.y += clamp(ty - this.y, -5.2 * dt, 5.2 * dt); if (L) L.y = this.y; if (this.y === ty) { this.f = q.to; this.ride = null; } }
    else {
      this.vx = damp(this.vx, mx * (inp.boost ? 8.2 : 5.4), 11, dt); this.x += this.vx * dt; let a = this.f ? c : this.c0, b = this.f ? c : this.c1; if (this.f) { while (this.at(a - 1, 1)) a--; while (this.at(b + 1, 1)) b++; }
      const lo = a * RW - RW / 2 + .75, hi = b * RW + RW / 2 - .75; if (this.x < lo || this.x > hi) { this.x = clamp(this.x, lo, hi); this.vx = 0; } this.y = this.f * RH; if (Math.abs(this.vx) > .4) this.face = Math.sign(this.vx);
    }
    for (const q in this.lifts) { const L = this.lifts[q]; if (!this.ride || +q !== this.ride.c) { const near = Math.abs(this.x - q * RW - LIFT) < 7; if (near) L.y += clamp(this.f * RH - L.y, -4 * dt, 4 * dt); } L.m.position.y = L.y; }
    const me = this.me; me.yaw = damp(me.yaw, this.face * (Math.abs(this.vx) > .5 ? 1.35 : .6), 9, dt); me.o.position.set(this.x, this.y + (atLift ? .1 : .03), WALK); me.o.rotation.y = me.yaw; this.pose(me, this.vx, dt);
    // your crew walks around on the ground floor
    this.crew.forEach((m, i) => { const vis = m.o.visible = this.site === 'home' && i < lvl('quarters'); if (!vis) return; let v = 0; if ((m.wait -= dt) < 0) { const d = m.to - m.x; if (Math.abs(d) < .15) { m.wait = 3 + Math.random() * 7; m.to = lerp(this.c0 * RW - 3.5, this.c1 * RW + 3.5, Math.random()); if (Math.random() < .4) m.arm = 1; } else { v = Math.sign(d) * 2.3; m.x += v * dt; m.f = Math.sign(d); } } m.yaw = damp(m.yaw, (m.f || 1) * (v ? 1.35 : .4), 6, dt); m.o.position.set(m.x, .03, WALK - .55 - i * .12); m.o.rotation.y = m.yaw; this.pose(m, v, dt, 0); });
    // fish outside and in the aquarium, submarine on the water
    for (const f of this.fish) { f.x += f.s * dt; const w = ((f.x + 60) % 120) - 60; f.m.position.set((this.cx || 0) * .6 + w, f.y + Math.sin(this.t * .7 + f.z) * .5, f.z); f.m.rotation.set(0, 1.57, Math.sin(this.t * 9 + f.z) * .05); }
    for (const q of this.tank) { const a = this.t * (q.id === 'fusilier' ? .5 : .22) + q.a; q.m.position.set(q.r.x + Math.cos(a) * 3.4, q.r.y + q.h + Math.sin(a * 2.3) * .35, -4 + Math.sin(a) * .45); q.m.rotation.y = q.id === 'jelly' ? 0 : Math.sin(a) > 0 ? -1.45 : 1.45; }
    if (this.boat) this.boat.position.y = .55 + Math.sin(this.t * 1.2) * .05;
    // what is in reach
    this.near = null; let bd = 1.35; if (!this.ride) for (const u of this.uses(r)) { const d = Math.abs(this.x - r.x - u[0]); if (d < bd) { bd = d; this.near = u; } }
    G.prompt = ''; if (active && this.near) { G.prompt = this.near[1] + ' (E)'; G.promptWord = this.near[2]; if (hit('grab')) { this.near[3](); me.arm = Math.max(me.arm, .8); } }
    // camera and light follow you
    const tan = Math.tan(this.cam.fov * Math.PI / 360), D = clamp(7.2 / (tan * this.cam.aspect), 14.5, 27), half = tan * (D + 1) * this.cam.aspect, x0 = this.c0 * RW - 6.5 + half, x1 = this.c1 * RW + 6.5 - half, tx = x0 > x1 ? (this.c0 + this.c1) / 2 * RW : clamp(this.x, x0, x1); this.cx = damp(this.cx ?? tx, tx, 5, dt); this.cy = damp(this.cy ?? this.y, this.y, 5, dt);
    const hi2 = (D - 14.5) * .17; this.cam.position.set(this.cx, this.cy + 3.5 + hi2, D); this.cam.lookAt(this.cx, this.cy + 2.75 + hi2, 0); this.cam.updateMatrixWorld();
    this.sun.position.set(this.cx - 5, this.cy + 13, 17); this.sun.target.position.set(this.cx, this.cy + 2, -2); this.lamp.position.x = damp(this.lamp.position.x, r.x, 4, dt); this.lamp.position.y = r.y + 3.6; this.lamp.position.z = -1.6; this.lamp.color.lerp(TC.set(LAMP[r.k] || '#ffd9a0'), 1 - Math.exp(-4 * dt)); this.sky.position.x = this.cx * .8;
  }
  toScreen(x, y, z) { P.set(x, y, z).project(this.cam); return { x: (P.x * .5 + .5) * innerWidth, y: (-P.y * .5 + .5) * innerHeight }; }
  // signs over the things you can use
  draw(c) {
    const r = this.room; if (!r) return; c.textAlign = 'center';
    for (const u of this.uses(r)) { const on = u === this.near || (this.near && u[0] === this.near[0]), p = this.toScreen(r.x + u[0], r.y + 2.95 + Math.sin(this.t * 3 + u[0]) * .06, WALK), q = on ? 9 : 5; c.globalAlpha = on ? 1 : .55; c.fillStyle = on ? '#ffb03a' : '#fff'; c.beginPath(); c.moveTo(p.x - q, p.y - q); c.lineTo(p.x + q, p.y - q); c.lineTo(p.x, p.y + q * .7); c.fill(); }
    c.globalAlpha = 1; const L = this.lifts[r.c]; if (L) { const p = this.toScreen(r.x + LIFT, r.y + 3.35, WALK), up = !this.f; c.font = '700 14px system-ui,sans-serif'; c.fillStyle = this.lift ? '#ffb03a' : 'rgba(255,255,255,.7)'; c.fillText(`${up ? '▲' : '▼'}${inp.touch ? '' : up ? ' W' : ' S'}`, p.x, p.y); }
  }
  get title() { const r = this.room; return !r || r.k === 'dock' ? 'Dock' : r.k === 'corridor' ? 'Corridor' : PARTS[r.k].name; }
}
const P = new THREE.Vector3(), TC = new THREE.Color();
