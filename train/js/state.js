// What is saved, and the numbers that follow from it.
import { UNITS, GEAR, BASECAP, DRIVE, COLD, HEALTH, WORLDS, WORN, BOILER, STACK, WAGONS } from './data.js';
import { pace, target } from './sim.js';
const KEY = 'lasttrain_v1';
export const unit = (k, lv = 1) => ({ k, lv, hp: UNITS[k].hp, fire: 0 });
const fresh = () => ({
  hard: false, seed: (Math.random() * 1e9) | 0, world: 0, leg: 0, track: 'main', task: null, side: 0, sides: 0, sw: 0, at: 'leg', push: 0, again: 0, train: [unit('engine'), unit('tender'), unit('sleeper')], mats: { wood: 0, iron: 0, gears: 0, gold: 0 }, fresh: {},
  gear: { wrench: 1, bow: 0, shovel: 1, coat: 1, boots: 1 }, boiler: 0, hp: HEALTH, warm: 100, parts: WORLDS.length, tut: null, crew: [], food: 0, ripe: 0, fed: 0, clog: 0, charge: 0, coal: 24, fire: 55, gap: DRIVE.gapStart, D: 0, v: 0, done: {}, got: {}, home: 0, coalAt: 24, seen: {}, bossDead: false, haven: false,
  stats: { legs: 0, foes: 0, coal: 0, falls: 0, wagons: 0, time: 0, out: 0 }, end: false,
});
export const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
export const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const S = fresh();
export function restore() { const d = load(KEY, null); if (!d || !Array.isArray(d.train)) return false; const f = fresh(); Object.assign(S, f, d, { gear: { ...f.gear, ...d.gear }, mats: { ...f.mats, ...d.mats }, stats: { ...f.stats, ...d.stats } }); S.world = Math.min(S.world, WORLDS.length); S.train.forEach((u, i) => { if (u.up && !(i && STACK.base.includes(S.train[i - 1].k) && !S.train[i - 1].up)) u.up = 0; });
  const p = d.parts || 2; if (S.world === p && p < WORLDS.length) Object.assign(S, { leg: 0, at: 'stop', track: 'main', D: 0, push: 0, done: {}, got: {}, bossDead: false, haven: false, gap: Math.max(S.gap, DRIVE.gapStart) });     // a new world has opened since: from the side lines straight to it
  S.parts = WORLDS.length; return true; }
export const practice = { on: false };          // the tutorial from the title: nothing is saved
export const save = () => practice.on || store(KEY, S);
export function reset(hard) { for (const k in S) delete S[k]; Object.assign(S, fresh(), { hard: !!hard }); save(); }

// the level of a wagon that works. A damaged wagon does nothing until it is whole again
export const has = (k) => S.train.find((u) => u.k === k);
export const lvl = (k) => { const u = has(k); return u && !wear(u) ? u.lv : 0; };
export const maxHp = (u) => Math.round(UNITS[u.k].hp * (1 + (u.lv - 1) * .4));
// 0 works fully, 1 damaged, 2 broken. u.w is what it was before: damaged ends only when it is whole again
export const wear = (u) => { const p = u.hp / maxHp(u); return p <= 0 ? 2 : p < WORN || (u.w && p < .995) ? 1 : 0; };
export const stat = {
  pull: () => UNITS.engine.pull[has('engine').lv - 1], coal: () => UNITS.tender.coal[(has('tender')?.lv || 1) - 1],
  cap: () => { const u = has('storage'); return u ? UNITS.storage.cap[u.lv - 1] : BASECAP; }, health: () => { const u = has('sleeper'); return u ? UNITS.sleeper.health[u.lv - 1] : HEALTH; },
  run: () => 5.4 * GEAR.boots.speed[S.gear.boots - 1] * (S.fed > 0 ? 1.15 : 1) * (S.warm < COLD.slow ? .8 : 1), hit: () => GEAR.wrench.dmg[S.gear.wrench - 1] * (S.fed > 0 ? 1.4 : 1) * (S.sharp > 0 ? 1.4 : 1), armour: () => GEAR.coat.armour[S.gear.coat - 1],
  // stations so far. The Dusk gets faster with every one, on the side lines too
  stations: () => (S.world >= WORLDS.length ? WORLDS.length * 6 + S.sides : S.world * 6 + S.leg),
  // how fast the train is with this fire when everything is whole
  speed: (fire = 85) => target(fire, { n: S.train.length, engine: has('engine').lv, boiler: S.boiler }),
  dusk: () => pace(stat.stations()) * (lvl('lookout') > 1 ? .92 : 1) * (1 - DRIVE.mercy * Math.min(DRIVE.mercyMax, S.again)), foe: () => DRIVE.foe[+S.hard] * (1 - .05 * Math.min(DRIVE.mercyMax, S.again)), sight: () => (lvl('lookout') ? 900 : 260),
};
export const canPay = (c) => Object.entries(c).every(([k, n]) => (S.mats[k] || 0) >= n);
export const pay = (c) => { for (const k in c) { S.mats[k] -= c[k]; } for (const k in c) S.fresh[k] = Math.min(S.fresh[k] || 0, S.mats[k]); };
// adds materials up to the limit. Returns what fitted in
export function give(add) { const got = {}; for (const k in add) { if (k === 'coal') { const n = Math.min(add[k], stat.coal() - S.coal); if (n > 0) { S.coal += n; got.coal = Math.round(n); } continue; } const n = Math.min(add[k], stat.cap() - S.mats[k]); if (n > 0) { S.mats[k] += n; S.fresh[k] = (S.fresh[k] || 0) + n; got[k] = n; } } return got; }
// what the next level costs, or null
export const nextCost = (k) => { const u = has(k), c = UNITS[k].cost; return u ? c[u.lv] || null : c[0]; };
export const gearCost = (k) => GEAR[k].cost[k === 'bow' ? S.gear.bow : S.gear[k]] || null;
export const gearNeeds = (k) => { const next = S.gear[k] + 1; return next <= 1 ? 0 : next - 1; };       // workshop level

// what you get back for a wagon: half of what it cost
export const worth = (u) => { const o = {}; for (let i = 0; i < u.lv; i++) for (const [k, n] of Object.entries(UNITS[u.k].cost[i])) o[k] = (o[k] || 0) + n; for (const k in o) { o[k] = Math.floor(o[k] / 2); if (!o[k]) delete o[k]; } return o; };
export function sell(k) { const i = S.train.findIndex((u) => u.k === k); if (i < 1) return null; const o = worth(S.train[i]), t = carries(k); if (t) t.up = 0; S.train.splice(i, 1); for (const q in S.mats) S.mats[q] = Math.min(S.mats[q], stat.cap()); S.hp = Math.min(S.hp, stat.health()); if (k === 'greenhouse') S.food = 0; const got = give(o); for (const q in got) S.fresh[q] -= got[q]; return got; }      // not cargo from this leg: you keep it when you fail

export const boilerCost = () => BOILER.cost(S.boiler);

// ---- wagons on top of each other. The one on top (up) comes right after the one that carries it
export const columns = () => S.train.reduce((n, u) => n + !u.up, 0);
export const canStack = () => S.world >= STACK.from;
export const carries = (k) => { const i = S.train.findIndex((u) => u.k === k), t = S.train[i + 1]; return i > 0 && t?.up ? t : null; };
// the wagons that k could stand on
export const bases = (k) => (canStack() && WAGONS.includes(k) && !carries(k) ? S.train.filter((u) => u.k !== k && !u.up && STACK.base.includes(u.k) && (!carries(u.k) || carries(u.k).k === k)) : []);
export function putUp(k, base) { if (!bases(k).some((u) => u.k === base)) return false; const i = S.train.findIndex((u) => u.k === k), u = i < 0 ? unit(k) : S.train.splice(i, 1)[0]; u.up = 1; S.train.splice(S.train.findIndex((q) => q.k === base) + 1, 0, u); return true; }
export function putDown(k) { const u = has(k); if (!u?.up || columns() >= stat.pull()) return false; u.up = 0; return true; }
// puts a wagon, with what stands on it, to another place in the train (1: right behind the engine). One from the top comes down for that
export function place(k, at) { const C = []; for (const u of S.train) u.up ? C[C.length - 1].push(u) : C.push([u]); const c = C.findIndex((q) => q.some((u) => u.k === k)); if (c < 1) return false; let p; if (C[c][0].k === k) p = C.splice(c, 1)[0]; else { if (C.length >= stat.pull()) return false; p = [C[c].pop()]; p[0].up = 0; } C.splice(Math.max(1, Math.min(at, C.length)), 0, p); S.train = C.flat(); return true; }

// ---- losing
export function checkpoint() {  S.fresh = {}; S.coalAt = S.coal; }
export function loseCargo() { for (const k in S.fresh) S.mats[k] = Math.max(0, S.mats[k] - S.fresh[k]); S.fresh = {}; }
export function restartLeg() { if (S.task) { S.task.c = 0; S.task.bad = 0; } S.D = 0; S.push = 0; S.v = 0; S.fire = 60; S.gap = DRIVE.gapStart; S.done = {}; S.got = {}; S.bossDead = false; S.haven = false; S.coal = Math.max(S.coalAt, Math.min(stat.coal(), 26 + 5 * S.again)); S.hp = stat.health(); S.warm = 100; for (const u of S.train) { u.fire = 0; u.hp = Math.max(u.hp, maxHp(u) * .6); } }
// returns 'station' (back to the last station), 'wagon' (the last wagon is gone) or 'haven' (nothing left, back to the start of this world)
// out: the fire is dead, on Hard that takes you back to the last Haven, whatever you have
export function lose(out) {
  S.stats.falls++; if (out) S.stats.out++; if (!S.hard) S.again++;                       // on Calm the Dusk gets a little slower every time you fail a leg
  if (!S.hard) { loseCargo(); restartLeg(); return { how: 'station' }; }
  if (S.train.length > 2 && !out) { const u = S.train.pop(); S.stats.wagons++; S.hp = stat.health(); S.warm = 100; S.gap = Math.max(S.gap, DRIVE.gapFail); S.fire = Math.max(S.fire, 60); for (const q of S.train) q.fire = 0; const e = has('engine'); e.hp = Math.max(e.hp, maxHp(e) * .4); for (const k in S.mats) S.mats[k] = Math.min(S.mats[k], stat.cap()); return { how: 'wagon', unit: u }; }
  loseCargo(); S.leg = 0; S.side = 0; S.track = 'main'; { const k = !out && ['tender', 'sleeper'].find((q) => !has(q)); if (k) S.train.push(unit(k)); } S.coalAt = 24; restartLeg(); return { how: 'haven' };
}
