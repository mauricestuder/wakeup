// What is saved, and the numbers that follow from it.
import { UP, MATS, STONES, inPart } from './data.js';
const KEY = 'lastlight_v1';
const fresh = () => ({ mats: {}, bag: {}, up: {}, trips: 0, taken: {}, crates: {}, posts: {}, used: {}, finds: {}, heard: {}, calls: 0, callTrip: 0, want: 'tank', out: false, pos: null, fuel: 1, crank: false, stones: STONES, lamp: false, falls: 0, time: 0, told: {}, seen: 0, end1: false });
export const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
export const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const S = fresh();
export function restore() { const d = load(KEY, null); if (d) Object.assign(S, d); if (!UP[S.want]) S.want = null; return !!d && !!d.lamp; }
export const save = () => store(KEY, S);
export function reset() { for (const k in S) delete S[k]; Object.assign(S, fresh()); save(); }

export const lvl = (k) => S.up[k] || 0;
export const val = (k) => UP[k].val[lvl(k)];
export const stat = { fuel: () => val('tank'), light: () => val('burner'), room: () => val('bag') };
export const count = (o) => Object.values(o).reduce((a, b) => a + b, 0);
export const room = () => stat.room() - count(S.bag);
export const give = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; if (o[k] <= 0) delete o[k]; };
export const next = (k) => UP[k].lv[lvl(k)];
// done: finished, later: needs materials from a zone that is not in the game yet, locked: needs another upgrade, or ready, or missing
export function status(k) {
  const n = next(k); if (!n) return 'done'; if (!inPart(n.c)) return 'later'; if (n.need && !lvl(n.need)) return 'locked';
  return Object.keys(n.c).every((m) => (S.mats[m] || 0) >= n.c[m]) ? 'ready' : 'missing';
}
export function buy(k) { if (status(k) !== 'ready') return false; const c = next(k).c; for (const m in c) give(S.mats, m, -c[m]); S.up[k] = lvl(k) + 1; if (S.want === k) S.want = null; save(); return true; }
export const list = (o) => Object.keys(MATS).filter((m) => o[m]).map((m) => `${o[m]} ${MATS[m].name.toLowerCase()}`).join(', ');
