// The end of the line. The lamp of the lighthouse is out, and only a fire that still burns can light it: yours.
import { S, has } from './state.js';
import { CREW, LANES } from './data.js';
import { GROUND } from './player.js';
import { BOWL, TOWER } from './world.js';
import { END } from './story.js';
import { clamp, damp } from './noise.js';
import { letGo } from './input.js';
import { sfx } from './audio.js';

export class Ending {
  constructor(G) { this.G = G; this.film = 0; }
  start() { this.torch = false; this.film = 0; this.done = false; this.G.world.dawn = 0; }
  // the last Haven, and the lamp is still out
  get on() { const G = this.G; return !!G.leg?.haven && G.world.id === 'ash' && !G.leg.practice && !this.done; }
  get bowl() { return this.G.sEnd + BOWL - S.D; }
  cab() { return !this.on || !this.G.halt ? null : this.torch ? { label: 'Carry the fire to the lighthouse', word: 'Go', tap: () => {} } : { label: 'Take fire from the firebox', word: 'Take', hold: .8, act: 'shovel', done: () => { this.torch = true; sfx.ignite(); this.G.fx.sparks(-3, 1.8, .5, 14, { vx: -3 }); this.G.say(END.carry, 7); } }; }
  ground() {
    const G = this.G, P = G.player; if (!this.on || !G.halt || Math.abs(this.bowl - P.x) > 1.6) return null;
    return this.torch ? { label: 'Light the lamp', word: 'Light', hold: 1.2, act: 'work', done: () => this.light() } : { label: 'It needs a living fire. Yours!', word: 'Empty', tap: () => { sfx.no(); G.say(END.need, 6); } };
  }
  light() { const G = this.G; this.done = true; this.torch = false; this.film = .001; letGo(); G.state = 'film'; document.body.classList.remove('playing'); sfx.ignite(); sfx.chest(); }
  // small flames in your hand
  step(dt) { const P = this.G.player; if (this.torch && Math.random() < dt * 40) this.G.fx.fire(P.x + P.face * .55, P.y + 1.15, P.z + .25, { s: .34, l: .35 }); }
  // the fire runs up the tower, the lamp comes on, and the sun rises over the Dusk
  play(dt) {
    const G = this.G, W = G.world, t = this.film += dt, x = G.sEnd - S.D + TOWER, b = this.bowl; G.v = 0;
    if (Math.random() < dt * 40) G.fx.fire(b, 1.7, LANES.spot, { s: .7, l: .6 });
    if (t < 3.4) { const k = clamp((t - .5) / 2.6), p = k < .35 ? [b + (x - b) * k / .35, GROUND + .4, LANES.spot - (LANES.spot + 6.6) * k / .35] : [x, GROUND + (k - .35) / .65 * 18.5, -6.6]; if (t > .5) for (let i = 0; i < 2; i++) G.fx.fire(p[0] + Math.random() * .4, p[1], p[2], { s: .9, l: .8 }); }
    if (t > 3.4 && !W.lit) { W.shine(true); sfx.arrive(); sfx.whistle(1); G.shake = .4; }
    if (W.lit) { W.dawn = clamp((t - 3.6) / 6); W.beam(t - 3.4); S.gap = 300; }
    if (t > 12.5) { this.film = 0; this.tell(); }
  }
  tell() {
    const G = this.G, m = Math.round(S.stats.time / 60), out = S.stats.out || 0, n = S.crew.map((k) => CREW[k].name); S.end = true; G.state = 'menu';
    G.hud.text(END.title, END.lines, 'Go on', () => { G.state = 'menu'; G.hud.text(END.fire, [out ? `It went out ${out} time${out > 1 ? 's' : ''}, but you never gave up.` : 'It never went out. Not once.', `${m} minutes, ${S.stats.legs + 1} stations, ${S.stats.coal} loads of coal and ${S.stats.foes} beaten attackers.`, n.length ? `Aboard until the end: you, ${n.join(', ')}.` : 'You did it all alone.', END.after], 'Drive on', () => G.endLeg(), 'ash'); }, 'end');
  }
  // where the camera looks while the lamp is lit
  view() { const t = this.film, x = this.G.sEnd - S.D + TOWER, k = clamp((t - .4) / 3); return { x: x - 5 * k, y: 3 + 7.5 * k, d: (this.G.tall ? 40 : 25) + (this.G.tall ? 26 : 21) * k }; }
}
