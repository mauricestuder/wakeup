// What is saved, and the numbers that follow from it.
import { GEAR } from './data.js';
const KEY = 'crushdepth_v1';
const fresh = () => ({
  mats: {}, carry: {}, parts: {}, outpost: false, gear: { hull: 0, tank: 0, battery: 0, engine: 0, lamp: 0, cargo: 0 }, tech: {}, scans: {}, photos: {}, film: {},
  taken: {}, chests: {}, rubble: {}, kits: 1, crate: null, seen: {}, won: false, deepest: 0, time: 0, at: 'home', met: {}, trips: 0,
});
export const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
export const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const S = fresh();
export function restore() { const d = load(KEY, null); if (d) Object.assign(S, d, { gear: { ...S.gear, ...d.gear } }); return !!d; }
export const save = () => store(KEY, S);
export function reset() { for (const k in S) delete S[k]; Object.assign(S, fresh()); save(); }

const lv = (g) => GEAR[g].levels[S.gear[g]];
export const stat = {
  depth: () => lv('hull'), oxygen: () => lv('tank') + (S.parts.oxygen ? 60 : 0), battery: () => lv('battery') + (S.parts.generator ? 60 : 0),
  speed: () => lv('engine'), range: () => lv('lamp') / 3, cargo: () => lv('cargo') + (S.parts.storage ? 6 : 0),
  hull: () => 100 + (S.tech.armour ? 60 : 0) + (S.parts.aquarium ? 25 : 0), noise: () => (S.tech.quiet ? .5 : 1),
};
export const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
export const canPay = (cost) => Object.entries(cost).every(([k, n]) => (S.mats[k] || 0) >= n);
export const pay = (cost) => { for (const k in cost) S.mats[k] -= cost[k]; };
export const give = (o, add) => { for (const k in add) o[k] = (o[k] || 0) + add[k]; };
