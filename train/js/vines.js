// The Overgrown City: vines grow on the wagons, slow the train down and at last crush a wagon. Cut them off, or let a fire eat them.
import { WORLDS, VINES as K } from './data.js';
import { S } from './state.js';
import { centre, FLOOR, ROOF } from './train.js';
import { made } from './assets.js';
import { clamp } from './noise.js';
import { TIPS } from './story.js';
import { sfx } from './audio.js';

// [model, on the front wall that folds away?, x, y, z, size]. Below the windows and on the roof, so that no window is covered
const LOW = [[-2.5, .7], [.85, .7], [-.8, .7], [2.5, .7]].map(([x, y]) => ['vinelow', 1, x, y, 1.6, 1]), TOP = [[-2.3, .95], [2.4, .95], [.8, .95], [-.7, -.6]].map(([x, z]) => ['vineroof', 0, x, ROOF - .02, z, 1]), IN = [[2.2, -1], [-2.2, -1]].map(([x, z]) => ['vinelow', 0, x, FLOOR, z, .8]);
const ORDER = [LOW[0], TOP[0], IN[0], LOW[1], TOP[1], LOW[2], IN[1], TOP[2], LOW[3], TOP[3]], OPEN = [LOW[0], LOW[1], IN[0], LOW[2], LOW[3]];
export class Vines {
  constructor(G) { this.G = G; this.next = K.first; }
  start() { this.next = K.first; if (S.D < 5) for (const u of S.train) u.vine = 0; }
  get on() { return !!WORLDS[this.G.leg?.world]?.vines; }
  // how much they hold the train back
  get sum() { return this.on ? S.train.reduce((a, u) => a + Math.max(0, (u.vine || 0) - .2), 0) : 0; }
  cut(i, n) { const G = this.G, u = S.train[i], c = centre(i), up = G.player.y > 3 && !G.player.inside, H = G.player.y > 3 && G.player.inside ? G.player.y - FLOOR : up ? G.player.y - ROOF : 0; u.vine = Math.max(0, u.vine - n); if (u.vine < .12) u.vine = 0; sfx.cut(); for (let q = 0; q < 10; q++) G.fx.dust(clamp(G.player.x + (Math.random() - .5) * 4, c - 3.5, c + 3.5), (up ? ROOF + .3 : 1.7) + H, 1, Math.random() < .3 ? [.94, .5, .7] : [.3, .6, .22], { vy: 3 * Math.random(), vx: 4 * (Math.random() - .5), s: .16 }); }
  near() { const P = this.G.player, i = this.G.train.unitAt(P.x, P.y), u = S.train[i]; return this.on && i && u.vine > .2 ? { label: 'Cut the vines', word: 'Cut', hold: .5, act: 'work', done: () => this.cut(i, .5) } : null; }
  // a hit with the wrench tears a piece off
  hit() { const P = this.G.player, i = this.G.train.unitAt(P.x, P.y); if (!this.on || !i || P.on !== 'train' || !(S.train[i].vine > .12)) return false; this.cut(i, .3); return true; }
  step(dt) {
    const G = this.G; if (!this.on || G.halt) return;
    if (!G.crawl && (this.next -= dt) < 0) { this.next = K.every[0] + Math.random() * (K.every[1] - K.every[0]); const L = S.train.map((u, i) => i).filter((i) => i && !S.train[i].vine && S.train[i].fire <= 0); if (L.length) { const i = L[(Math.random() * L.length) | 0]; S.train[i].vine = .1; if (!S.seen.vines) { S.seen.vines = 1; G.say(TIPS.vines, 7); } } }
    S.train.forEach((u, i) => { if (!u.vine) return; if (u.fire > 0) { u.vine = Math.max(0, u.vine - dt / 4); return; } const a = u.vine; u.vine = Math.min(1, a + dt / K.grow); if (u.vine >= 1) { u.hp = Math.max(0, u.hp - K.crush * dt); if (a < 1) { sfx.creak(); if (!((G.warned.vine || -99) > G.t - 30)) { G.warned.vine = G.t; G.say(TIPS.crush, 5); } } } });
  }
  // what you see of them
  look() {
    this.G.train.u.forEach((u, i) => {
      const v = this.on && S.train[i] ? S.train[i].vine || 0 : 0; if (!u.leaf) { if (!v || !i) return; u.leaf = (u.k === 'tender' || S.train[i + 1]?.up ? OPEN : ORDER).map(([n, front, x, y, z, k]) => { const m = made(n); m.position.set(x, y, z); m.scale.setScalar(k); m.userData.k = k; m.traverse((c) => { c.castShadow = false; }); (front ? u.f : u.o).add(m); return m; }); }
      const n = u.leaf.length; u.leaf.forEach((m, q) => { const p = clamp(v * 1.15 * n - q); m.visible = p > .1; m.scale.y = m.userData.k * Math.ceil(p * 4) / 4; });
    });
  }
}
