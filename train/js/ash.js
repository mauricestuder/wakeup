// The Ash Coast: ash falls into the firebox, and coal burns badly in it until you rake it out.
import { WORLDS, ASH as K } from './data.js';
import { S } from './state.js';
import { TIPS } from './story.js';
import { sfx } from './audio.js';

export class Ash {
  constructor(G) { this.G = G; }
  get on() { return !!WORLDS[this.G.leg?.world]?.ash && !this.G.leg.practice; }
  start() { if (S.D < 5 || !this.on) S.clog = 0; }
  // how much heat a load of coal still gives
  get heat() { return this.on ? 1 - K.dull * (S.clog || 0) : 1; }
  near() { return this.on && S.clog > K.show && S.fire > 0 ? { label: 'Rake out the ash', word: 'Rake', hold: .8, act: 'shovel', done: () => { S.clog = Math.max(0, S.clog - .6); sfx.shovel(); for (let i = 0; i < 12; i++) this.G.fx.dust(-3, 1.7, .5, [.42, .4, .46], { vx: -4 * Math.random(), vy: 2 * Math.random(), s: .25 }); } } : null; }
  step(dt) {
    const G = this.G; if (!this.on || G.halt) return; const a = S.clog || 0; S.clog = Math.min(1, a + dt / K.time); if (a < K.show && S.clog >= K.show && !(G.warned.clog > G.t - 40)) { G.warned.clog = G.t; G.say(TIPS.clog, 5); }
    if (Math.random() < dt * 5) G.fx.sparks(G.cam.position.x - 12 + Math.random() * 30, 6 + Math.random() * 6, Math.random() * 5 - 3, 1, { vy: -1, vx: -2, gy: -1.5, l: 2.5, s: .09 });
  }
}
