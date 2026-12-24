// The train: wagons, wheels, where you can stand. The engine's middle is x = 0, everything else hangs on behind it.
import { LANES } from './data.js';
import * as THREE from 'three';
import { model, merge, parts, made } from './assets.js';
import { mat } from './mats.js';
import { S, lvl, maxHp, stat, wear } from './state.js';
import { damp, clamp } from './noise.js';

import { hang, burn, fit } from './paint.js';
import { beat } from './pose.js';
import { look } from './look.js';
export const FLOOR = 1.2, ROOF = 4.12, CAB = 4.3, BOILER = 3.65, SACK = 6.55;      // SACK: how high the sacks of coal hang
export const PITCH = 8, HALF = 3.5;                                 // from wagon to wagon, half a wagon
// A wagon can stand on another one. Its floor is then UP higher, just above the roof below. A column is a place on the track: one wagon, or two on top of each other
export const UP = 2.95;
let col = [];                                                          // in which column unit i stands
export const colX = (c) => (c === 0 ? 0 : -6 - PITCH / 2 - (c - 1) * PITCH);
export const centre = (i) => colX(col[i] ?? i);
export const lift = (i) => (S.train[i]?.up ? UP : 0);
export const GUN = -.9;                                              // the cannon stands at the back of the roof
export const gapX = (i) => -6 - PITCH * i;                              // the platform behind column i
export const ladderX = (i) => gapX(i) + .22;

// what stands on the boiler: [from x, to x, how high, only from this engine level on]. You bump into it and can jump on top; nobody gets past the chimney
const SOLID = [[-.7, .1, 4.04, 1], [.8, 1.7, 4.2, 1], [2.3, 2.7, 4.1, 1], [2.7, 3.15, 4.56, 3], [3.35, 9, 99, 1]], WIDE = .24;

// what is put on a damaged (1) and on a broken (2) wagon: [from which state on, model, on the front wall that folds away?, x, y, z, size]
// They must never cover a window: next to the windows they may be high, under them they stay below 1.9
const MESS = [[1, 'mess', 0, 2, FLOOR, 1, 1], [2, 'mess', 0, -2.1, FLOOR, 1, 1.15], [2, 'beams', 0, 2.6, FLOOR, -.3, .42]], IN = [[1, 'gap', 0, .9, 3.05, -.75, .8], [2, 'gap', 0, -.95, 3.05, -.75, .8], ...MESS];
const HARM = {
  // the last ones are what you see when you are inside: daylight through the wall and boards on the floor
  engine: [[1, 'dent', 0, 1.3, 2.75, 1.22, .55], [2, 'dent', 0, 3.1, 2.4, 1.24, .7]],
  tender: [[1, 'hole', 1, -1.8, 1.62, 1.56, .75], [1, 'gap', 0, 1.2, 2.2, -1.3, .75], [2, 'hole', 1, 2.1, 1.62, 1.56, .75], [2, 'beams', 0, 2.4, FLOOR, -.7, .5]],
  greenhouse: [[1, 'hole', 1, -2.2, 1.5, 1.56, .7], [2, 'hole', 1, 2.2, 1.5, 1.56, .7], [2, 'spikes', 0, -1.9, 4.14, -.8, .7], ...MESS.slice(0, 2)],
  wagon: [[1, 'hole', 1, -.2, 2.6, 1.56, .95], [2, 'hole', 1, 2.2, 1.52, 1.56, .75], [2, 'spikes', 0, -1.9, 4.14, -.8, .7], ...IN],
};
// cuts a wagon to size: the one below loses what sticks out of its roof, the one on top its frame and the plate over the ladder
const trim = (g, up) => { for (const m of g.children) { const p = m.geometry.attributes.position, ix = m.geometry.index; if (!up) { for (let i = 0; i < p.count; i++) if (p.getY(i) > ROOF) p.setY(i, ROOF); continue; } const I = []; for (let i = 0; i < ix.count; i += 3) { const T = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], y = Math.max(...T.map((q) => p.getY(q))), x = Math.max(...T.map((q) => p.getX(q))); if (y > 1.16 && !(y < 1.22 && x < -3.53)) I.push(...T); } m.geometry.setIndex(I); } };
const own = (g) => { g.traverse((m) => { if (m.isMesh) m.material = mat(m.material.name, 'train'); }); return g; };
export class Train {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.g = new THREE.Group(); scene.add(this.g); this.a = 0; this.open = 0; this.u = []; this.gun = { yaw: .2, kick: 0 }; this.o = new THREE.Object3D(); this.fire = new THREE.PointLight('#ff8a3a', 20, 9, 1.6); this.fire.position.set(-3.3, 2, .6); this.lamp = new THREE.PointLight('#ffdca0', 0, 13, 1.3); scene.add(this.fire, this.lamp); this.puff = 0; }
  get n() { return S.train.length; }
  // how many columns, and is there a second floor?
  get m() { return S.train.reduce((n, u) => n + !u.up, 0); }
  get tall() { return S.train.some((u) => u.up); }
  get sack() { return SACK + (this.tall ? UP : 0); }                  // then the sacks hang higher too
  get tail() { return gapX(this.m - 1); }
  get len() { return 5.5 - this.tail; }
  key() { return S.train.map((u) => u.k + (u.k === 'engine' ? u.lv : '') + (u.up ? '^' : '')).join(); }
  build() {
    const k = this.key(); if (k === this.k) return; this.k = k; this.px = 0; this.gunAt = S.train.findIndex((u) => u.k === 'cannon'); for (const u of this.u) { u.o.traverse((m) => m.isMesh && m.geometry.dispose()); u.o.removeFromParent(); } this.wheels?.forEach((w) => w.removeFromParent());
    let c = -1; col = S.train.map((u) => (u.up ? c : ++c)); this.cols = Array.from({ length: c + 1 }, () => []); S.train.forEach((u, i) => this.cols[col[i]].push(i));      // cols: the units in every column, the lower one first
    this.u = S.train.map((s, i) => {
      const o = new THREE.Group(), body = new THREE.Group(); body.add(model(s.k)); if (s.k === 'engine') { if (s.lv > 1) body.add(model('engine_l2')); if (s.lv > 2) body.add(model('engine_l3')); } const b = merge(body), f = merge(model(s.k + '_front')); if (s.up) { trim(b, 1); trim(f, 1); } else if (S.train[i + 1]?.up) trim(b, 0); o.add(b, f); o.position.set(centre(i), lift(i), 0); this.g.add(o); const u = { o, b, f, k: s.k, jolt: 0, w: 0, harm: (HARM[s.k] || HARM.wagon).filter((h) => h[4] < 4 || !S.train[i + 1]?.up).map(([w, n, front, x, y, z, q]) => { const m = made(n); m.position.set(x, y, z); m.scale.setScalar(q); m.visible = false; m.userData.w = w; m.traverse((c) => { c.castShadow = false; }); (front ? f : b).add(m); return m; }) }; own(o); u.art = hang(s.k, f);
      if (s.k === 'engine') { const h = merge(model('coalpile')); h.position.set(-2.95, FLOOR, .82); h.traverse((m) => { m.castShadow = false; }); o.add(own(h)); u.pile = h; } if (s.k === 'tender') { const h = merge(model('coalheap')); h.position.y = FLOOR; h.scale.y = .01; h.traverse((m) => { m.castShadow = false; }); o.add(own(h)); u.heap = h; } if (s.k === 'cannon') { u.gun = merge(model('gun')); u.gun.position.set(0, 4.24, GUN); o.add(own(u.gun)); } if (s.k === 'crane') { u.arm = merge(model('cranearm')); u.arm.position.set(0, 4.2, -.9); u.arm.rotation.z = -.46; o.add(own(u.arm)); } return u;
    });
    const w = [], big = []; S.train.forEach((s, i) => { const c = centre(i); if (s.up) return; if (i === 0) { for (const z of [.78, -.78]) { for (const x of [-1.75, 0, 1.75]) big.push([c + x + .1, .79, z, z > 0]); w.push([c + 3.6, .5, z], [c + 4.8, .5, z], [c - 4.2, .5, z]); } } else for (const x of [-2.6, -1.2, 1.2, 2.6]) for (const z of [.78, -.78]) w.push([c + x, .5, z]); }); this.wp = w; this.bp = big;
    const mk = (n, c) => parts(n).map(([g, m]) => { const q = new THREE.InstancedMesh(g, mat(m.name, 'train'), c); q.frustumCulled = false; q.castShadow = false; this.g.add(q); return q; }); this.wm = mk('wheel', w.length); this.bm = mk('bigwheel', big.length); this.rods = [.96, -.96].map((z) => { const m = merge(model('rod')); m.position.z = z; this.g.add(own(m)); return m; }); this.wait = 1; this.wheels = [...this.wm, ...this.bm, ...this.rods];
  }
  // for the picture in the menu: all walls closed and all paintings in the size of its pixels. shoot: takes the picture
  photo(px, shoot) { const was = look.px, L = this.u.map((u) => [u.f.visible, u.f.scale.y, u.f.position.y]); look.px = px; this.u.forEach((u, i) => { u.f.visible = true; u.f.scale.y = 1; u.f.position.y = 0; const w = wear(S.train[i]); if (w !== u.w) this.wear(u, w); fit(u.art, centre(i), 0); }); const r = shoot(); look.px = was; this.px = 0; this.u.forEach((u, i) => { [u.f.visible, u.f.scale.y, u.f.position.y] = L[i]; fit(u.art, centre(i), look.w); }); return r; }
  // from whole to damaged to broken and back
  wear(u, w) { u.w = w; burn(u.art, w > 1); this.px = 0; for (const m of u.harm) m.visible = m.userData.w <= w; for (const g of [u.b, u.f]) for (const m of g.children) if (m.isMesh && m.material.name === 'solid') m.material = mat('solid', w > 1 ? 'burnt' : 'train'); }
  // ---- where things can stand
  // the roof under x, or null
  roof(x) { if (x > -5.95) return x < -1.9 ? CAB : x < 4.7 ? BOILER : null; const c = this.col(x); if (Math.abs(x - colX(c)) >= HALF + .12 || !this.cols[c]) return null; return this.two(c) ? FLOOR + UP : this.under(c)?.k === 'tender' ? null : ROOF; }
  col(x) { return x > -6 ? 0 : Math.max(1, Math.floor((-6 - x) / PITCH) + 1); }
  // the lower wagon of a column, and the one on top of it
  under(c) { return S.train[this.cols[c]?.[0]]; }
  two(c) { return S.train[this.cols[c]?.[1]]; }
  // is there a wagon on top of another one at x? You stand in it when your feet are between the two roofs
  stacked(x) { const c = this.col(x); return c > 0 && Math.abs(x - colX(c)) < HALF + .12 && !!this.two(c); }
  room(x, y) { return this.roof(x) !== null && (y < 3 || (y < 6.2 && this.stacked(x))); }
  // the highest roof at x: what comes from above lands there
  sky(x) { return this.stacked(x) ? ROOF + UP : this.roof(x); }
  // what is under your feet when you are at height y, and what is over your head (or null)
  ground(x, y) { const a = y > 3 ? this.top(x, y) : this.roof(x), b = this.stacked(x) ? ROOF + UP : null; return b !== null && y >= b - .72 ? b : a !== null && y >= a - .72 ? a : FLOOR; }
  ceil(x, y) { const a = y > 3 ? this.top(x, y) : this.roof(x), b = this.stacked(x) ? ROOF + UP : null; return a !== null && y < a - .72 ? a : b !== null && y < b - .72 ? b : null; }
  solids() { return SOLID.filter((q) => S.train[0].lv >= q[3]); }
  // the roof or the thing on it that carries you at x when your feet are at y
  top(x, y) { let r = this.roof(x); if (x > -1.5) for (const [a, b, h] of this.solids()) if (x > a - WIDE * .5 && x < b + WIDE * .5 && y > h - .12) r = Math.max(r ?? h, h); return r; }
  // stops you at the side of it. from: where you were before
  bump(x, y, from) { if (x > -1.5) for (const [a, b, h] of this.solids()) if (y < h - .12 && x > a - WIDE && x < b + WIDE) return from <= (a + b) / 2 || h > 9 ? a - WIDE : b + WIDE; return x; }
  // for those who climb over everything
  over(x, y = 0) { let r = y > 6 ? this.sky(x) : this.roof(x); if (r !== null && x > -1.5) for (const [a, b, h] of this.solids()) if (h < 9 && x > a - WIDE && x < b + WIDE) r = Math.max(r, h); return r; }
  // how near to the camera you walk on the roof: in front of the cannon, else in the middle
  lane(x, y = 5) { const i = this.gunAt ?? -1; return this.stacked(x) && y < 6.2 ? LANES.in : i > 0 && Math.abs(x - centre(i)) < 2.4 ? 1.2 : LANES.roof; }
  // y: how high your feet are. On a roof you are at the upper one of two wagons
  unitAt(x, y = 0) { const c = this.cols[clamp(this.col(x), 0, this.cols.length - 1)]; return c[y > 3 ? c.length - 1 : 0]; }
  // nearest platform between wagons
  gate(x) { const i = clamp(Math.round((-6 - x) / PITCH), 0, this.m - 1); return { i, x: gapX(i), d: Math.abs(x - gapX(i)) }; }
  hurt(i, n, still) { const u = S.train[i]; if (!u || u.hp <= 0) return false; u.hp = Math.max(0, u.hp - n); if (this.u[i] && !still) this.u[i].jolt = 1; return u.hp <= 0; }
  // open: which floors you can look into. py: how high you are
  step(dt, t, v, open, px, py = 0) {
    const inside = open[0] || open[1];
    this.a -= v * dt; const o = this.o, turn = beat(this, dt), set = (L, P, r) => { P.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.rotation.set(0, z < 0 ? Math.PI : 0, 0); if (z < 0) o.rotation.z = -this.a / r; else o.rotation.z = this.a / r; o.updateMatrix(); for (const m of L) m.setMatrixAt(i, o.matrix); }); for (const m of L) m.instanceMatrix.needsUpdate = true; }; if (turn) { set(this.wm, this.wp, .45); set(this.bm, this.bp, .78); }
    const q = this.a / .78; if (turn) this.rods.forEach((r, i) => r.position.set(.1 + -Math.sin(q + i * 1.57) * .32, .79 + Math.cos(q + i * 1.57) * .32, r.position.z));
    if (this.px !== look.px) { this.px = look.px; this.u.forEach((u, i) => fit(u.art, centre(i), look.w)); }
    this.open = damp(this.open, open[0] ? 1 : 0, 12, dt); this.open2 = damp(this.open2 || 0, open[1] ? 1 : 0, 12, dt); this.u.forEach((u, i) => {
      const s = S.train[i], H = lift(i), p = H ? this.open2 : this.open, inside = open[H ? 1 : 0], carry = !!S.train[i + 1]?.up; u.f.visible = p < .97; u.f.scale.y = 1 - p; u.f.position.y = p * (FLOOR - .1); u.jolt = Math.max(0, u.jolt - dt * 4); const sh = v / 14, w = wear(s); if (w !== u.w) this.wear(u, w); u.o.position.y = H + (w > 1 ? (v > 2 && Math.sin(t * 13 + i) > .3 ? look.px : 0) : v > 5 && Math.sin(t * 7 + i * 1.9) > .97 ? look.px : 0); u.o.rotation.x = Math.sin(t * 50) * .02 * u.jolt + (w > 1 && i ? .015 : 0);
      if (u.pile) { const k = clamp(S.coal / 12); u.pile.visible = S.coal >= 1; u.pile.scale.setScalar(damp(u.pile.scale.x, .6 + k * .4, 5, dt)); }      // the coal on the floor in front of the fire, where the shovel digs
      if (u.heap) { const k = clamp(S.coal / stat.coal()); u.heap.visible = k > .01; u.heap.scale.y = damp(u.heap.scale.y, .15 + k * 1.15, 5, dt); }
      if (u.gun) { u.gun.rotation.y = damp(u.gun.rotation.y, this.gun.yaw, 9, dt); this.gun.kick = Math.max(0, this.gun.kick - dt * 3); u.gun.position.x = -Math.cos(this.gun.yaw) * this.gun.kick * .4; u.gun.position.z = GUN + Math.sin(this.gun.yaw) * this.gun.kick * .4; }
      if (w && inside && i && s.k !== 'tender' && Math.random() < dt * (w > 1 ? 5 : 1.2)) this.fx.sparks(centre(i) + (Math.random() < .5 ? .9 : -.95), 3.3 + H, -.3, w > 1 ? 4 : 2, { vy: 1 });      // torn cables
      const c = centre(i); if (s.fire > 0 && Math.random() < dt * 46) { this.fx.fire(c + (Math.random() - .5) * 5.6, H + (inside ? FLOOR + Math.random() * .5 : carry ? 2 + Math.random() * 1.5 : ROOF - .1), carry && !inside ? 1.6 : inside ? -.6 : Math.random() * 1.6 - .4, { s: .7 + Math.random() * .5, l: .7 }); if (Math.random() < .3) this.fx.smoke(c + (Math.random() - .5) * 5, ROOF + .5 + H, carry ? 1.7 : 0, .85, { l: 1.4 }); }
      if (w && Math.random() < dt * (w > 1 ? 5 : 1.6)) this.fx.smoke(i ? c + (w > 1 ? -1.9 : 2.1) + Math.random() - .5 : 1.3 + Math.random() * 2, i ? (s.k === 'tender' ? 2.6 : ROOF + H) : 3.3, carry ? 1.8 : -1.3, w > 1 ? .9 : .6, { s: w > 1 ? .45 : .3, l: w > 1 ? 1.2 : .9, a: .5, grow: .7 });
      if (w > 1 && v > 3 && !H && Math.random() < dt * 4) this.fx.sparks(c + (Math.random() < .5 ? -2 : 2), .25, 1, 3, { vx: -4 }); if (w > 1 && !i && Math.random() < dt * 10) this.fx.steam([1.3, 3.1][Math.random() * 2 | 0], 2.7, 1.3, { vz: 2, vy: 2.5, s: .25, grow: .9, l: .55 });
    });
    const f = S.fire / 100; this.fire.intensity = (4 + f * 15) * (.85 + .15 * Math.sin(t * 17) * Math.sin(t * 7.3)); this.lamp.position.set(clamp(centre(this.unitAt(px)), -999, -3.5), 3.3 + (py > 3 && open[1] ? UP : 0), 2.2);      // one lamp for each wagon: if it walked with you, the light on the walls would crawl
    
    // smoke from the chimney, one puff per stroke
    this.puff += v * dt; if (this.puff > 1.25) { this.puff = 0; this.fx.smoke(3.75, 5.1, 0, .25 + f * .35, { vy: 4 + f * 3, s: 1.1 + f * .6, a: .7 }); if (v > 3) for (const z of [1.3]) this.fx.steam(4.4, .8, z, { s: .3, l: .55, a: .28 }); } if (v < 1 && Math.random() < dt * 4) this.fx.smoke(3.75, 5.1, 0, .2, { vy: 1.6, l: 2 });
    if (S.fire > 92 && Math.random() < dt * 22) this.fx.steam(-.3 + Math.random() * 3, 3.6, .7, { vy: 3, vz: 2 });
  }
}
