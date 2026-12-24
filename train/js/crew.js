// The people you take aboard. Everybody has one job and does it alone, always inside the train.
import { rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { S, lvl, maxHp, stat, wear } from './state.js';
import { CREW, DRIVE, LANES, DIG } from './data.js';
import { FLOOR, UP, PITCH, centre, lift } from './train.js';
import { shovel, logs } from './sim.js';
import { clamp, damp, lerp } from './noise.js';
import { sfx } from './audio.js';

const $ = (q) => document.querySelector(q);
// who waits at the next station: the first one who is not aboard yet. If you miss them, they wait at the station after that
export const waiting = () => Object.keys(CREW).find((k) => !S.crew.includes(k) && CREW[k].at <= S.world * 6 + S.leg);
export class Crew {
  constructor(G) { this.G = G; this.m = []; this.guest = null; }
  clear() { for (const c of this.m) dropRig(c.r); this.m = []; if (this.guest) { dropRig(this.guest.r); this.guest = null; } $('#arrow').hidden = true; }
  start(guest) {
    this.clear(); S.crew.forEach((k, i) => this.add(k, -4.6 - i * 1.6)); if (!guest) return;
    const r = rig(guest); r.o.position.set(this.G.sEnd + 34, -.28, LANES.meet); this.G.world.g.add(r.o); this.guest = { k: guest, r, s: this.G.sEnd + 34 };
  }
  add(k, x) { const z0 = LANES.crew - this.m.length * .04, c = { k, r: rig(k), x, y: FLOOR, z: z0, z0, st: 'walk', t: 0, cd: 2, job: 0, face: 1 }; this.G.scene.add(c.r.o); this.m.push(c); return c; }
  has(k) { return this.m.some((c) => c.k === k); }
  // the person at the station jumps aboard
  join() {
    const g = this.guest, G = this.G, x = g.s - S.D, c = this.add(g.k, x); S.crew.push(g.k); c.st = 'jump'; c.from = [x, -.28, LANES.meet]; c.to = G.train.gate(x + 1).x; dropRig(g.r); this.guest = null; $('#arrow').hidden = true; sfx.chest(); G.say(`${CREW[g.k].name}: “${CREW[g.k].hi}”`, 6, g.k);
  }
  step(dt) {
    const G = this.G; for (const c of this.m) this.one(c, dt); const g = this.guest; if (!g) return;
    const x = g.s - S.D, near = x > G.train.tail - 30 && x < 45; g.r.o.visible = near; if (!near) { $('#arrow').hidden = true; return; } pose(g.r, 'wave', dt, { face: G.player.x < x ? -1 : 1 });
    const a = $('#arrow'), [px, py] = G.screen(x, 2, 3.7), m = 34, W = innerWidth; a.hidden = false; a.className = px < m ? 'left' : px > W - m ? 'right' : ''; a.style.transform = `translate(${Math.round(clamp(px, m, W - m))}px, ${Math.round(clamp(py, 70, innerHeight - 40))}px)`;
  }
  idle(dt) { for (const c of this.m) { pose(c.r, 'idle', dt, { face: 1 }); c.r.o.position.set(c.x, c.y, c.z); } }
  one(c, dt) {
    const G = this.G, T = G.train; c.t += dt; c.cd -= dt; let how = 'idle', o = {};
    if (c.st === 'jump') { const k = clamp(c.t / .8); c.x = lerp(c.from[0], c.to, k); c.y = lerp(c.from[1], FLOOR, k) + Math.sin(k * 3.1416) * 1.5; c.z = lerp(c.from[2], c.z0, k); how = 'air'; if (k >= 1) { c.st = 'walk'; c.y = FLOOR; sfx.land(); } }
    else {
      const j = this[c.k](c, dt) || {}, x = clamp(j.x ?? this.home(c), T.tail + .5, -4.1), d = x - c.x, v = S.fed > 0 ? 4 : 3; let there = Math.abs(d) < .25;
      const lv = c.lv && Math.abs(d) > PITCH ? 0 : j.lv || 0; if (c.lv === undefined) c.lv = 0;
      if (c.lv !== lv || c.up) {        // over a ladder to the other floor
        const g = T.gate(c.lv ? c.x : x).x + .22, q = g - c.x, y = FLOOR + lv * UP; there = false; if (!c.up && Math.abs(q) > .15) { c.face = Math.sign(q); c.x += c.face * Math.min(v * dt, Math.abs(q)); how = 'run'; o.speed = v; } else { c.up = 1; const s = Math.sign(y - c.y); c.y += s * Math.min(3 * dt, Math.abs(y - c.y)); how = 'climb'; o.y = c.y; if (Math.abs(y - c.y) < .02) { c.y = y; c.lv = lv; c.up = 0; } }
      } else if (!there) { c.face = Math.sign(d); c.x += c.face * Math.min(v * dt, Math.abs(d)); how = 'run'; o.speed = v; } else if (j.how) { how = j.how; c.face = j.face || c.face; o.p = j.p; }
      c.there = there; if (c.aim > 0) { c.aim -= dt; o.aim = 1; } if (!c.up) c.y = c.lv && T.roof(c.x) === null ? Math.max(c.y, FLOOR + UP) : FLOOR + c.lv * UP; c.z = damp(c.z, c.up ? LANES.climb + c.z0 : c.z0, c.up ? 14 : 6, dt);
    }
    o.face = c.face; pose(c.r, how, dt, o); c.r.o.position.set(c.x, c.y, c.z);
  }
  // where somebody waits who has nothing to do
  home(c) { const T = this.G.train, i = clamp({ mia: 1, finn: 2, otto: 0, rosa: S.train.findIndex((u) => u.k === 'kitchen') }[c.k], c.k === 'otto' ? 0 : 1, T.n - 1); return i ? centre(i) + { mia: -1.8, finn: 1.6, rosa: 1.1 }[c.k] : -4.4; }
  // fires first, then the wagon in the worst state, until everything is whole
  mia(c, dt) {
    const L = S.train.map((u, i) => i), at = (i) => (i ? centre(i) + .8 : -4.8), lv = (i) => (S.train[i].up ? 1 : 0), f = L.filter((i) => S.train[i].fire > 0).sort((a, b) => Math.abs(at(a) - c.x) - Math.abs(at(b) - c.x))[0], G = this.G;
    if (f !== undefined) { if (c.there && c.on === 'f' + f) { c.job += dt / 2.2; if (c.job > 1) { S.train[f].fire = 0; c.job = 0; sfx.douse(); for (let q = 0; q < 10; q++) G.fx.steam(at(f) + (Math.random() - .5) * 6, 1.8 + lift(f), .5, { vy: 2 }); } } else c.job = 0; c.on = 'f' + f; return { x: at(f), lv: lv(f), how: 'work' }; }
    const part = (i) => S.train[i].hp / maxHp(S.train[i]); let w = c.fix; if (w === undefined || !S.train[w] || part(w) >= 1) { w = L.filter((i) => part(i) < 1).sort((a, b) => wear(S.train[b]) - wear(S.train[a]) || part(a) - part(b))[0]; c.fix = w; } c.on = ''; if (w === undefined) return null;
    if (c.there && Math.abs(c.x - at(w)) < .5) { const u = S.train[w]; u.hp = Math.min(maxHp(u), u.hp + 3.4 * dt * (S.fed > 0 ? 1.4 : 1)); if (c.cd < 0) { c.cd = .7; sfx.repair(); G.fx.sparks(c.x + c.face * .5, c.y + .9, .3, 3); } } return { x: at(w), lv: lv(w), how: 'work' };
  }
  // stands on the platform nearest to the danger and shoots
  finn(c, dt) {
    const G = this.G, T = G.train, L = [...G.life.foes.filter((f) => !f.car && f.st === 'walk').map((f) => ({ x: f.x, y: f.y + 1.1, z: f.z, foe: f })), ...G.life.targets(false)]; if (!L.length) return null; const t = L[0].foe ? L.filter((q) => q.foe).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0] : L.sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
    const x = T.gate(clamp(t.x + Math.sign(c.x - t.x) * 4, T.tail, -6)).x, d = t.x - c.x; if (c.there && Math.abs(c.x - x) < .5 && Math.abs(d) < 20 && c.cd < 0) { c.cd = S.fed > 0 ? 1.3 : 1.9; c.aim = .9; c.r.kick = 1; c.face = Math.sign(d) || 1; G.life.shoot(c.x + c.face * .9, FLOOR + 1.35, .3, t, 0, 8 + G.leg.lvl * .7); sfx.bow(); } return { x, how: 'idle', face: Math.sign(d) || 1 };
  }
  // only keeps the fire from going out: how fast the train is, is your job. Where you have to be slow, only at the very last moment
  otto(c, dt) {
    const G = this.G, slow = G.block || G.leg.world === 1 && G.leg.events.some((e) => e.t === 'bridge' && !e.burn && e.s - S.D < 260 && e.s + e.len > S.D + G.train.tail), low = S.fire > 0 && S.fire < (slow ? 6 : c.busy ? 22 : 9); c.busy = low; if (!low || (S.coal < 1 && S.mats.wood < DRIVE.log[0]) || G.halt) { c.job = 0; return null; }
    if (c.there) { c.job += dt / (S.fed > 0 ? 1.5 : 2.1); if (c.job > 1) { c.job = 0; const d = { coal: S.coal, fire: S.fire }; if (shovel(d, S.gear.shovel, G.ash.heat) || logs(d, S.mats)) { S.coal = d.coal; S.fire = d.fire; sfx.shovel(); G.fx.sparks(-2.9, 1.9, .5, 5, { vx: -3 }); } } } return { x: DIG, how: 'shovel', face: 1, p: c.job };
  }
  // brings you something to eat when you are hurt
  rosa(c, dt) {
    const G = this.G, P = G.player; if (c.cd > 0 || S.hp > stat.health() * .7 || P.on === 'ground' || S.hp <= 0) return null; const x = clamp(P.x, G.train.tail + .5, -4.1);
    if (Math.abs(c.x - x) < 1.1) { c.cd = lvl('kitchen') ? 22 : 38; S.hp = Math.min(stat.health(), S.hp + 30); G.hud.pop(...G.screen(P.x, P.y + 2), '+30'); sfx.rest(); c.r.swing = 1; return null; } return { x };
  }
}
