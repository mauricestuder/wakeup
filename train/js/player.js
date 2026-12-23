// You: walking through the train, over the roofs, up ladders, and off the train.
import { LANES } from './data.js';
import { rig } from './assets.js';
import { pose } from './pose.js';
import { inp, hit } from './input.js';
import { S, stat } from './state.js';
import { FLOOR, ROOF, UP, ladderX } from './train.js';
import { damp, clamp } from './noise.js';
import { sfx } from './audio.js';

export const GROUND = -.28;
export class Player {
  constructor(G) { this.G = G; this.r = rig('hero'); G.scene.add(this.r.o); this.place(-4); }
  place(x, y = FLOOR) { Object.assign(this, { x, y, z: .35, vx: 0, vy: 0, on: 'train', face: 1, inv: 1, cd: 0, act: '', stepT: 0, air: 0, bow: 0, lock: 0 }); }
  get inside() { return this.on === 'train' && (this.y < 3 || this.G.train.room(this.x, this.y)); }
  hurt(n, from = 0) { if (this.inv > 0 || this.G.state !== 'play') return; S.hp -= n * stat.armour(); this.inv = .7; this.r.flash = 1; this.vx = from * 5; this.G.shake = Math.max(this.G.shake, .5); this.G.sinceHit = 0; sfx.ouch(); }
  step(dt) {
    const G = this.G, T = G.train, run = stat.run(), busy = this.act === 'shovel' || this.act === 'work'; let mx = busy ? 0 : inp.mx, my = busy ? 0 : inp.my, how = 'idle', o = { face: this.face }; this.inv -= dt; this.cd -= dt; this.bow -= dt; this.near = null;
    if (Math.sign(my) !== this.lock) this.lock = 0; if (this.lock && this.on === 'train') my = 0;     // hold a key at the end of a ladder: nothing more happens until you let go
    if (this.halt && my <= 0) this.halt = 0; if (this.halt) my = 0;                    // on the way up you stop at the upper floor until you let go
    if (Math.abs(mx) > .1) this.face = Math.sign(mx);
    if (this.on === 'ground') {
      this.vx = damp(this.vx, mx * run * 1.4, 14, dt); this.x += (this.vx - G.v) * dt; this.z = damp(this.z, LANES.ground, 10, dt); this.x = Math.min(this.x, G.leg.haven ? G.sEnd + 112 - S.D : 32); if (G.leg.haven) this.x = Math.max(this.x, Math.min(G.sEnd - 6 - S.D, T.tail - 1));
      this.vy -= 24 * dt; this.y += this.vy * dt; if (this.y <= GROUND) { this.y = GROUND; this.vy = 0; if (hit('jump')) { this.vy = 7.6; sfx.jump(); } }
      const g = T.gate(this.x); if (this.y < 1 && (my > 0) && g.d < .9) this.board(g);
      how = this.y > GROUND + .05 ? 'air' : Math.abs(this.vx) > .4 ? 'run' : 'idle'; o.speed = Math.abs(this.vx);
      if (how === 'run') this.steps(dt, .3, 'dirt');
    } else if (this.on === 'climb') {
      const lx = ladderX(this.i), two = !!T.two(this.i), mid = FLOOR + UP, y0 = this.y; this.x = damp(this.x, lx, 18, dt); this.z = damp(this.z, LANES.climb, 14, dt); this.y += my * 3.6 * dt; how = 'climb'; o.y = this.y; const top = two ? 4.3 + UP : 4.3; if (two && y0 < mid && this.y >= mid) { this.y = mid; this.halt = 1; }
      if (my) this.steps(dt, .26, 'metal');
      if (this.y <= FLOOR) { this.y = FLOOR; this.on = 'train'; this.vy = 0; this.lock = -1; } else if (this.y >= top) { this.y = top; const d = two ? 1 : [this.face, -this.face].find((s) => T.roof(lx + s * 1.25) !== null); if (my > 0 && d) this.off(d, lx); }
      if (this.on === 'climb' && Math.abs(mx) > .4 && !my) { if (two && this.y > 5.1 && (this.y < 6.4 || mx < 0 && T.roof(lx - 1.25) === null)); else if (this.y > 3.4 && T.roof(lx + Math.sign(mx) * 1.25) !== null) this.off(Math.sign(mx), lx); else { this.on = 'train'; this.vy = 0; } } if (this.on === 'climb' && hit('jump')) { this.on = 'train'; this.vy = 4; }
    } else {
      this.vx = damp(this.vx, mx * run, this.air ? 6 : 15, dt); this.x += this.vx * dt; this.z = damp(this.z, this.y > 3 ? T.lane(this.x, this.y) : LANES.in, 8, dt);
      if (this.y > 3) { const x = T.bump(this.x, this.y, this.x - this.vx * dt); if (x !== this.x) { this.x = x; this.vx = 0; } }
      const y0 = this.y; this.vy -= 24 * dt; this.y += this.vy * dt; const fl = T.ground(this.x, y0), over = T.ceil(this.x, y0); this.air += dt;
      if (this.y <= fl && this.vy <= 0) { if (fl > FLOOR) { this.y = this.y < fl ? Math.min(fl, damp(y0, fl, 25, dt) + .02) : fl; if (fl - this.y < .05) this.y = fl; } else this.y = FLOOR; this.land(); }
      if (over !== null && this.y + 1.86 > over - .25) { this.y = Math.min(this.y, Math.max(fl, over - 2.11)); if (this.vy > 0) this.vy = 0; }        // head under the ceiling
      if (this.y < 2.9 && this.x > -3) { this.x = -3; this.vx = 0; } this.x = clamp(this.x, T.tail - .5, 4.4);
      if (this.air < .1 && hit('jump')) { this.vy = 8; this.air = 1; sfx.jump(); }
      const g = T.gate(this.x), l = Math.abs(this.x - ladderX(g.i)); const two = !!T.two(g.i), high = this.y > 6; if (my > 0 && l < .8 && (this.y < 3 || (two && !high))) { this.on = 'climb'; this.i = g.i; this.vy = 0; } else if (my < 0 && this.y > 3 && l < 1.5 && (!high || two)) { this.on = 'climb'; this.i = g.i; this.y = Math.min(this.y, high ? 4.1 + UP : 4.1); this.vy = 0; }
      else if (my < 0 && this.y <= FLOOR && g.d < .8) this.leave(g);
      how = this.air > .12 ? 'air' : Math.abs(this.vx) > .5 ? 'run' : 'idle'; o.speed = Math.abs(this.vx); if (how === 'run') this.steps(dt, .29, this.inside ? 'wood' : 'roof');
    }
    if (this.act === 'shovel') { how = 'shovel'; o.p = G.useP; o.face = 1; } else if (this.act === 'work') how = 'work';
    o.face = o.face && this.act === 'shovel' ? 1 : this.face; if (this.aimT > 0) { this.aimT -= dt; o.aim = 1; } this.how = how; pose(this.r, how, dt, o); this.r.o.position.set(this.x, this.y, this.z); this.r.mesh.visible = !(this.inv > 0 && this.inv < .65 && Math.sin(this.inv * 50) > .3);
  }
  off(d, lx) { this.on = 'train'; this.x = lx + d * .7; this.face = d; this.vx = d * 4; this.vy = 3.4; this.air = 1; }
  land() { if (this.air > .35 && this.vy < -5) sfx.land(); this.vy = 0; this.air = 0; }
  steps(dt, every, on) { this.stepT -= dt; if (this.stepT < 0) { this.stepT = every; sfx.step(on); } }
  board(g) { this.on = 'train'; this.x = g.x; this.y = FLOOR - .1; this.vy = 0; this.vx = 0; this.air = 0; this.lock = 1; this.z = 1.6; sfx.land(); }
  leave(g) { if (!this.G.canLeave()) { if (!(this.told > this.G.t)) { this.told = this.G.t + 4; this.G.say('Too fast to get off here. Wait for the station.'); } return; } this.on = 'ground'; this.x = g.x; this.vy = 2; this.vx = 0; sfx.jump(); }
}
