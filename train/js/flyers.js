// Birds: they come from the sky, sit down on a roof, and steal or bite. Scare them away or hit them.
import { LANES } from './data.js';
import { S, give } from './state.js';
import { centre } from './train.js';
import { beat } from './pose.js';
import { clamp, damp, lerp } from './noise.js';
import { sfx } from './audio.js';

// wings and head. how: 'fly', 'down' or sitting
export function flap(r, how, dt, o = {}) {
  if (!(dt = beat(r, dt))) return; const b = r.b, f = o.face || 1; r.t = (r.t || 0) + dt; r.swing = Math.max(0, (r.swing || 0) - dt / .3);
  const fly = how === 'fly', a = fly ? Math.sin(r.t * (o.big ? 9 : 17) + r.ph) * .85 : how === 'down' ? .6 : 1.2; b.wingL.rotation.x = fly ? -a : damp(b.wingL.rotation.x, -a, 14, dt); b.wingR.rotation.x = fly ? a : damp(b.wingR.rotation.x, a, 14, dt);
  const w = fly || how === 'down' ? 1 : .42; for (const j of ['wingL', 'wingR']) b[j].scale.z = damp(b[j].scale.z, w, 14, dt);      // folded when it sits
  b.head.rotation.z = r.swing > 0 ? -Math.sin(r.swing * 3.1) * 1.1 : damp(b.head.rotation.z, !fly && Math.sin(r.t * 3 + r.ph) > .6 ? -.5 : 0, 14, dt); b.body.rotation.z = damp(b.body.rotation.z, fly ? .12 : r.swing > 0 ? -.3 : 0, 12, dt);
  r.o.rotation.order = 'YXZ'; r.o.rotation.y = damp(r.o.rotation.y, f > 0 ? -.3 : Math.PI + .3, 14, dt); r.o.rotation.x = damp(r.o.rotation.x, how === 'down' ? 2.6 : 0, 7, dt);
  if (r.m.emissive) { r.flash = Math.max(0, (r.flash || 0) - dt * 5); { const w = r.flash > .25 ? 1.6 : 0; r.m.emissive.setRGB(w, w, w); } }
}
// a flock comes from behind or from the front
export function flock(life, kind, n) {
  const T = life.G.train, out = []; for (let i = 0; i < n; i++) { const f = life.foe(kind, T.tail - 14 - i * 3, 10 + Math.random() * 3, -3 + Math.random() * 6); f.st = 'air'; f.jumps = 0; fly(life, f, spot(T, clamp(centre(1 + (i % Math.max(1, T.n - 1))) + (Math.random() - .5) * 6, T.tail + 2, -7)), 2 + i * .45); out.push(f); } sfx.caw(); return out;
}
// the nearest place on a roof
const spot = (T, x) => { for (const d of [0, 2, -2, 4, -4, 6, -6, 9, -9]) if (T.roof(x + d) !== null && x + d < -3) return [x + d, T.sky(x + d), -.05 - Math.random() * .12]; return [-4.5, T.roof(-4.5) ?? 4.3, 0]; };
function fly(life, f, to, dur) { f.st = 'air'; f.t = 0; f.from = [f.x, f.y, f.z]; f.to = to; f.dur = dur; f.face = Math.sign(to[0] - f.x) || 1; }
const away = (life, f) => { fly(life, f, [f.x - 30, 17, -6], 2.6); f.leave = true; };
export function stepBird(life, f, dt) {
  const G = life.G, T = G.train, P = G.player; let how = 'sit';
  if (f.st === 'dead') { f.vy -= 20 * dt; f.x += (f.vx - (f.y < .3 ? G.v : 0)) * dt; f.y = Math.max(-.2, f.y + f.vy * dt); f.z += 3 * dt * (f.t < 1 ? 1 : 0); how = 'down'; if (f.t > 3) f.gone = true; }
  else if (f.st === 'air') {
    const k = clamp(f.t / f.dur), q = k * k * (3 - 2 * k); f.x = lerp(f.from[0], f.to[0], q); f.y = lerp(f.from[1], f.to[1], q) + Math.sin(k * 3.1416) * (f.leave ? 0 : f.size > 1 ? 2.6 : 1.4); f.z = lerp(f.from[2], f.to[2], q); how = 'fly';
    if (f.dive && k > .82 && P.on !== 'ground' && Math.abs(P.x - f.x) < 1.7 && Math.abs(P.y - f.to[1]) < 1.6) { f.dive = 0; f.r.swing = 1; P.hurt(f.hit, Math.sign(P.x - f.from[0]) || 1); }
    if (k >= 1) { if (f.leave) f.gone = true; else { f.st = 'walk'; f.t = 0; f.cd = .9; f.goal = T.unitAt(f.x, f.y); f.dive = 0; } }
  } else {
    const r = T.sky(f.x); if (r === null) { if (f.steal) away(life, f); else { f.vx = 0; fly(life, f, spot(T, clamp(f.x, T.tail + 2, -7)), .7); flap(f.r, 'fly', dt, { face: f.face, big: true }); return; } } else f.y = r; const d = P.x - f.x, close = P.on !== 'ground' && Math.abs(P.y - f.y) < 1.4 && P.y > 3; f.vx = damp(f.vx, 0, 6, dt); f.x += f.vx * dt; if (close && Math.abs(d) < 6) f.face = Math.sign(d) || 1;
    if (f.steal) {        // a crow
      if (close && Math.abs(d) < 1.3 && f.t > .5) { sfx.caw(); if (f.jumps++ > 1) away(life, f); else fly(life, f, spot(T, clamp(f.x - Math.sign(d || 1) * (9 + Math.random() * 5), T.tail + 2, -7)), 1); }
      else if (f.cd < 0) { f.cd = 2.3; f.r.swing = 1; const k = Object.keys(S.mats).filter((q) => q !== 'gold' && S.mats[q] > 0), q = k[(Math.random() * k.length) | 0]; if (q) { S.mats[q]--; S.fresh[q] = Math.min(S.fresh[q] || 0, S.mats[q]); (f.loot ||= {})[q] = (f.loot[q] || 0) + 1; f.n = (f.n || 0) + 1; sfx.peck(); G.fx.dust(f.x, f.y + .2, f.z + .3, [.7, .6, .4]); } if (!q || f.n > 4) { sfx.caw(); away(life, f); } }
    } else {              // a big one: dives at you when you are on a roof, else it tears at the wagon
      if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.r.swing = 1; sfx.peck(); if (close && Math.abs(d) < 2) P.hurt(f.hit, Math.sign(d) || 1); f.cd = 1.1; } }
      else if (close && Math.abs(d) < 1.9) { if (f.cd < 0) f.wind = .45; }
      else if (close && f.cd < 0 && f.t > 1.4 && T.roof(P.x) !== null) { fly(life, f, [P.x, T.sky(P.x), 0], clamp(Math.abs(d) / 9, .8, 1.7)); f.dive = 1; sfx.screech(); }
      else if (f.cd < 0) { f.cd = f.every; f.r.swing = 1; T.hurt(f.goal, f.wreck); sfx.smash(); G.fx.sparks(f.x + f.face * .8, f.y + .3, .6, 4); if ((f.n = (f.n || 0) + 1) % 5 === 0) fly(life, f, spot(T, clamp(f.x + (Math.random() < .5 ? 10 : -10), T.tail + 2, -7)), 1.4); }
    }
  }
  flap(f.r, how, dt, { face: f.face, big: f.size > 1 }); f.r.o.position.set(f.x, f.y, f.z);
}
