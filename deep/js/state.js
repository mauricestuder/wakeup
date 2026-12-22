// What is saved, and the numbers that follow from it.
import { GEAR, PARTS, STAGES } from './data.js';
const KEY = 'crushdepth_v1';
const fresh = () => ({
  mats: {}, carry: {}, parts: {}, spots: {}, want: null, built: false, drone: 0, flown: {}, out: true, reach: 0, outpost: false, gear: { hull: 0, tank: 0, battery: 0, engine: 0, lamp: 0, hammer: 0, cargo: 0 }, tech: {}, scans: {}, photos: {}, film: {},
  taken: {}, chests: {}, rubble: {}, kits: 1, crate: null, seen: {}, won: false, deepest: 0, time: 0, at: 'home', met: {}, trips: 0, slept: 0, picked: 0, fed: false,
});
export const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
export const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const S = fresh();
export function restore() { const d = load(KEY, null); if (d) Object.assign(S, d, { gear: { ...S.gear, ...d.gear } }); for (const k in S.parts) S.spots[k] ||= PARTS[k].slot; if (d && !d.spots) S.reach = Math.min(3, S.deepest > 600 ? 3 : S.deepest > 336 ? 2 : S.deepest > 126 ? 1 : 0); return !!d; }
// the level of a building (0 = not built), and of the whole base (1 to 6, 6 = complete)
export const lvl = (k) => S.parts[k] || 0;
export const baseLevel = () => { const i = STAGES.findIndex((s) => s.parts.some((k) => !S.parts[k])); return i < 0 ? STAGES.length + 1 : i + 1; };
export const progress = () => { let a = 0, b = 0; for (const k in PARTS) { a += lvl(k); b += PARTS[k].cost.length; } return a / b; };
export const save = () => store(KEY, S);
export function reset() { for (const k in S) delete S[k]; Object.assign(S, fresh()); save(); }

const lv = (g) => GEAR[g].levels[S.gear[g]];
export const stat = {
  depth: () => lv('hull'), oxygen: () => lv('tank') + lvl('oxygen') * 50, battery: () => lv('battery') + lvl('generator') * 50,
  speed: () => lv('engine') * (1 + lvl('reactor') * .08), range: () => lv('lamp') / 3, hammer: () => lv('hammer'), cargo: () => lv('cargo') + lvl('storage') * 5,
  hull: () => 100 + (S.tech.armour ? 60 : 0) + lvl('aquarium') * 20, noise: () => (S.tech.quiet ? .5 : 1), breath: () => 1 - lvl('garden') * .1, saved: () => [0, .4, .7, 1][lvl('quarters')],
};
export const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
export const canPay = (cost) => Object.entries(cost).every(([k, n]) => (S.mats[k] || 0) >= n);
export const pay = (cost) => { for (const k in cost) S.mats[k] -= cost[k]; };
export const give = (o, add) => { for (const k in add) o[k] = (o[k] || 0) + add[k]; };
