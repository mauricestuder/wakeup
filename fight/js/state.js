// What is remembered between two visits.
const KEY = 'knucklecity_v1';
export const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };
export const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const fresh = () => ({ v: 1, who: 'nico', own: ['nico', 'yara'], pts: {}, won: {}, wear: {}, crown: {}, level: 1, tut: false, end: false, opt: { all: .8, music: .6, sfx: .85, crowd: .7, shake: true, q: 'auto' }, auto: null, n: { fights: 0, wins: 0, best: 0 } });
export const S = fresh();
export function restore() { const d = load(KEY, null), f = fresh(); if (d && d.v === 1) { Object.assign(S, f, d, { opt: { ...f.opt, ...d.opt }, n: { ...f.n, ...d.n } }); for (const k of ['pts', 'won', 'wear', 'crown']) if (!S[k] || typeof S[k] !== 'object') S[k] = {}; if (!Array.isArray(S.own) || !S.own.length) S.own = f.own; } return !!d; }
export const save = () => store(KEY, S);
export function reset() { const { opt, auto } = S; for (const k in S) delete S[k]; Object.assign(S, fresh(), { opt, auto }); save(); }
// points a fighter needs for the four extra moves
export const NEED = [30, 80, 150, 240];
export const points = (w) => S.pts[w] || 0;
export const rank = (w) => NEED.filter((n) => points(w) >= n).length;
export const knows = (w, LEARN) => LEARN(w).slice(0, rank(w)).map((m) => m.id);
