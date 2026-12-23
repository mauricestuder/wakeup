// Who stands beside the line: first people who wave, then nobody, then the dead who walk towards the train. They only look; the ones that attack are in enemies.js
import { rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { rng, clamp } from './noise.js';
import { hash, HALL } from './route.js';
import { count, stage } from './decay.js';
const LIVE = ['woman', 'keeper', 'gardener', 'stranger', 'doctor', 'brother'], DEAD = ['zombie', 'zombiew', 'zombie', 'zombiew', 'hulk'], NEAR = 46, MAX = 9;
export class Folk {
  constructor(G) { this.G = G; this.L = []; }
  clear() { for (const f of this.L) if (f.r) dropRig(f.r); this.L = []; }
  start(leg, from) {
    this.clear(); if (leg.practice) return; const n = count(leg), { live } = stage(n), r = rng(hash(leg.seed, 'folk')), W = this.G.world, add = (k, s, z, o = {}) => this.L.push({ k, s, z, ph: r() * 6, size: 1, ...o });
    const free = (s) => !W.pits.concat(W.holes).some(([a, b]) => s > a - 14 && s < b + 14) && !W.flats.some(([a, b]) => s > a - 4 && s < b + 4);
    if (live > 0) for (let s = 70; s < leg.len - 60; s += 30 + (50 + r() * 60) / live) if (free(s)) for (let i = 0, m = 1 + (r() * 2.4 | 0); i < m; i++) add(LIVE[(r() * LIVE.length) | 0], s + i * 1.5, -7.7 - r() * 1.6, { size: r() < .3 ? .68 : 1 });
    if (n > 4) for (let s = 160; s < leg.len - 40; s += 20 + (30 + r() * 60) * (1 + 7 * (1 - clamp((n - 4) / 14)))) if (free(s)) for (let i = 0, m = 1 + (r() * clamp(n / 7, 1, 3) | 0); i < m; i++) add(DEAD[(r() * DEAD.length) | 0], s + i * 2.4 + r() * 2, -8.5 - r() * 9, { dead: 1 });
    // on the platform behind the train
    const hall = (s, live) => { for (let i = 0, m = Math.round(9 * live); i < m; i++) add(LIVE[(r() * LIVE.length) | 0], s + (i + .2 + r() * .6) * (HALL - 8) / m, -4.3 - r() * .7, { y: .68, size: r() < .25 ? .68 : 1 }); };
    if (!leg.haven) hall(leg.len, stage(n + 1).live); if (from && n % 6) hall(from.s, live);
  }
  step(dt, D) {
    const G = this.G, W = G.world; let on = 0; for (const f of this.L) if (f.r) on++;
    for (const f of this.L) {
      const x = f.s - D - G.cam.position.x; if (Math.abs(x) > NEAR) { if (f.r) { dropRig(f.r); f.r = null; on--; } continue; }
      if (!f.r) { if (on >= MAX) continue; on++; f.r = rig(f.k); f.r.ph = f.ph; f.r.t = f.ph; f.r.mesh.castShadow = false; f.r.o.scale.setScalar(f.size * (f.k === 'hulk' ? 1.12 : 1)); G.scene.add(f.r.o); }
      if (f.dead) { const face = D - 4 > f.s ? 1 : -1; if (f.z < -7.2) { f.s += face * .5 * dt; f.z += .45 * dt; } pose(f.r, f.z < -7.2 ? 'run' : 'idle', dt, { dead: 1, face, speed: .9 }); } else pose(f.r, Math.sin(G.t * .7 + f.ph) > -.6 ? 'wave' : 'idle', dt, { face: D > f.s ? 1 : -1 });
      f.r.o.position.set(f.s - D, f.y ?? W.h(f.s, f.z) - .02, f.z);
    }
  }
}
