// The Dusk as an attacker: now and then it races up to the train, and when it is close, lightning strikes the last wagons.
import * as THREE from 'three';
import { pixel } from './look.js';
import { STORM as K, DRIVE } from './data.js';
import { S, maxHp, stat } from './state.js';
import { centre } from './train.js';
import { clamp, damp } from './noise.js';
import { TIPS } from './story.js';
import { sfx } from './audio.js';

export class Storm {
  constructor(G) {
    this.G = G; this.near = 0; this.lit = 0; this.o = new THREE.Group(); this.o.visible = false; G.scene.add(this.o);
    const m = pixel(new THREE.MeshBasicMaterial({ color: '#e8d8ff', fog: false })), b = new THREE.BoxGeometry(1, 1, 1); this.parts = Array.from({ length: 11 }, () => { const q = new THREE.Mesh(b, m); this.o.add(q); return q; }); this.clear();
  }
  clear() { this.left = 0; this.hit = null; this.next = K.first; this.lit = 0; this.o.visible = false; }
  get on() { return this.left > 0; }
  step(dt) {
    const G = this.G, L = G.leg, T = G.train, P = G.player; if (G.tut || G.halt) { this.left = 0; this.hit = null; return; }
    // it comes when you can use the full fire: not at a station, a bridge that you have to cross slowly, a roadblock or in a boss fight
    const slow = G.crawl || G.leaving || G.block || G.life.boss || G.odd.dark > .4 || (L.world === 1 && L.events.some((e) => e.t === 'bridge' && !e.burn && e.s - S.D < 260 && e.s + e.len > S.D + T.tail));
    if (!this.on && !slow) (L.surge || []).forEach((s, i) => { if (S.D > s && !S.done['q' + i] && !this.on) { S.done['q' + i] = 1; if (G.sEnd - S.D < 200) return; this.left = K.time; sfx.thunder(); sfx.horn(); G.say(TIPS.surge, 6); } });
    if (this.on) { this.left -= dt; if (S.gap <= K.stop || this.left <= 0 || G.crawl) { this.left = 0; G.say(S.gap < 100 ? TIPS.surgeEnd : 'The Dusk falls back.', 4); } }
    // a bright fire keeps the lightning away
    // lightning: first sparks on the roof, then the strike
    if (this.hit) { const h = this.hit; h.t -= dt; if (Math.random() < dt * 40) G.fx.sparks(h.x + (Math.random() - .5) * 1.6, h.y + .1, .6, 1, { r: 1.6, g: 1.3, b: 3 }); if (h.t <= 0) { this.hit = null; this.strike(h); } }
    else if (S.gap < K.near && !G.crawl && !G.life.boss && S.fire < DRIVE.bright && (this.next -= dt) < 0) { this.next = K.every[0] + Math.random() * (K.every[1] - K.every[0]); const n = S.train.length, i = Math.max(1, n - 1 - (Math.random() < .35 ? 1 : 0)), x = centre(i) + (Math.random() - .5) * 6; this.hit = { i: T.unitAt(x, 9), x, y: T.sky(x) ?? 2.9, t: K.warn }; }
  }
  strike({ i, x, y }) {
    const G = this.G, u = S.train[i], P = G.player; this.lit = 1; this.o.position.set(x, 0, .3); let a = 0, h = y; const n = this.parts.length;
    this.parts.forEach((q) => { const b = (Math.random() - .5) * 2.4 + a * .5, d = (24 - y) / n, l = Math.hypot(b - a, d); q.position.set((a + b) / 2, h + d / 2, 0); q.scale.set(.16, l + .1, .16); q.rotation.z = -Math.atan2(b - a, d); a = b; h += d; });
    sfx.strike(); G.fx.sparks(x, y, .6, 16, { r: 1.8, g: 1.5, b: 3 }); for (let q = 0; q < 5; q++) G.fx.smoke(x, y, .5, .9, { s: .5, l: 1 });
    if (u) { G.train.hurt(i, K.hurt); if (u.hp > 0 && u.fire <= 0 && Math.random() < K.fire) { u.fire = 1; sfx.ignite(); G.alarm('fire', i); } }
    if (P.on !== 'ground' && P.y > 3 && P.y > y - .8 && Math.abs(P.x - x) < 2.2) P.hurt(K.you, Math.sign(P.x - x) || 1);
  }
  // how dark it gets, and what the wind carries past the train
  look(dt) { const G = this.G, play = G.state === 'play'; this.near = damp(this.near, G.state === 'title' || G.halt ? 0 : clamp((K.dark - S.gap) / (K.dark - 40)), 2, dt); this.lit = Math.max(0, this.lit - dt * 3.4); this.o.visible = this.lit > .35 && (this.lit > .75 || this.lit < .62);
    if (play && this.near > .15) { const c = Math.random() < .5 ? [.2, .14, .28] : [.12, .1, .18]; if (Math.random() < dt * 26 * this.near) G.fx.add(G.cam.position.x - 20, Math.random() * 9, Math.random() * 7 - 2, { vx: 30 + Math.random() * 14, vy: Math.random() * 2 - 1, s: .14 + Math.random() * .2, grow: 0, l: 1.4, r: c[0], g: c[1], b: c[2], a: 1, drift: .2, drag: 0 }); } }
}
