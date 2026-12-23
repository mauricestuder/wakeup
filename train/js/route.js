// The line: which tracks you can choose, and what waits on every leg. The same seed always gives the same line.
import { COAL, DRIVE, WORLDS, TRACKS, NAMES, ODDS } from './data.js';
import { rng, clamp } from './noise.js';
import { waiting } from './decay.js';

export const hash = (...a) => { let h = 2166136261; for (const v of a) for (const c of String(v)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const LOOT = 76;                              // length of a station

// the hall of a station begins at s - 6 and is HALL long. The train rolls through it from s + ROLL to s + MARK: there it goes fast again. NOSE: where the front of the engine is
export const HALL = 90, MARK = 80, ROLL = MARK - DRIVE.crawl * DRIVE.wait, NOSE = 8;

export function stationName(seed, world, leg) { const w = WORLDS[world], L = NAMES[w.id]; return leg >= w.legs ? w.haven : L[(hash(seed, world) + leg * 3) % L.length]; }

// two tracks to choose from
export function choices(seed, world, leg) {
  if (world === 0 && leg === 0) return ['main'];
  if (leg === WORLDS[world].legs - 1) return ['main'];                // the boss waits on the main line
  const r = rng(hash(seed, 'c', world, leg)), k = Object.keys(TRACKS), a = k[(r() * k.length) | 0]; let b = a; while (b === a) b = k[(r() * k.length) | 0];
  return [a, b];
}

// the n-th surprise of a game
export function odd(seed, n) { const c = Math.floor(n / ODDS.length), r = rng(hash(seed, 'odd', c)), L = ODDS.slice(); for (let i = L.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L[n % ODDS.length]; }

export function makeLeg(seed, world, leg, track, hard = 0) {
  const w = WORLDS[world], T = TRACKS[track], r = rng(hash(seed, 'l', world, leg, track, hard)), first = world === 0 && leg === 0, boss = leg === w.legs - 1;
  const lvl = world * 5 + leg + hard * 3, len = Math.round((first ? 1250 : 2150 + r() * 350 + Math.min(4, leg) * 40) * T.len);
  const ev = []; const add = (t, s, o = {}) => ev.push({ t, s: Math.round(s), ...o });
  if (first) { add('raid', 760, { foes: ['raider'] }); add('hooks', 420, { n: 3 }); }
  else {
    // places for events every 330 m or so, mixed
    const row = Math.round(COAL.row * clamp(T.coal, .75, 1.1)), slots = []; for (let s = 340; s < len - (boss ? 560 : 330); s += 300 + r() * 60) slots.push(s);
    const odds = boss || slots.length < 5 ? 1 : 2, raids = Math.max(1, Math.round((1.9 + lvl * .17) * T.foes)), kinds = Array(odds).fill('odd');
    for (let i = 0; i < Math.min(raids, slots.length - 1 - odds); i++) kinds.push('raid');
    const others = ['tunnel', ...(lvl > 0 ? ['block'] : []), ...(T.blocks ? ['block', 'block'] : []), ...(world === 1 ? ['bridge', 'bridge'] : w.ash ? ['embers', 'embers'] : ['bridge']), 'hooks', 'tunnel', 'hooks'];
    while (kinds.length < slots.length) kinds.push(others[(kinds.length * 7 + leg + ((r() * 3) | 0)) % others.length]);
    if (w.ash && !kinds.includes('embers')) kinds[kinds.length - 1] = 'embers';
    if (world === 1 && !kinds.includes('bridge')) kinds[kinds.length - 1] = 'bridge';
    for (let i = kinds.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    let on = (world * 6 + leg + hard) * 2; slots.forEach((s, i) => {
      const k = kinds[i]; if (k === 'odd') { const o = odd(seed, on++); if (o === 'bridge') add('bridge', s, { len: 90, burn: 1 }); else add('odd', s, { k: o }); return; }
      if (k === 'raid') { const n = Math.min(6, 1 + Math.floor((1.1 + lvl * .24) * T.foes + r() * .9)), foes = []; for (let q = 0; q < n; q++) { const x = r(); foes.push(lvl > 2 && x < .16 ? 'bruiser' : lvl > 0 && x < .42 ? 'torcher' : 'raider'); } add('raid', s, { foes, by: world === 1 && r() < .6 ? 'horse' : 'car' }); if (w.id === 'north') { const e = ev[ev.length - 1]; if (r() < .45) { e.by = 'wolves'; e.foes = Array(Math.min(5, n + 1)).fill('wolf'); } else { e.by = 'sled'; e.foes = foes.map((k) => (k === 'bruiser' ? 'trapper' : k)); } } if (w.vines) { const e = ev[ev.length - 1], x = r(); if (x < .3) { e.by = 'apes'; e.foes = Array(Math.min(5, n)).fill('ape'); } else if (x < .6) { e.by = 'drop'; e.foes = Array(Math.min(4, n)).fill('ape'); } else if (x < .85) { e.by = 'birds'; e.foes = Array(Math.min(4, Math.ceil(n * .6))).fill('roc'); } } }
      else if (k === 'tunnel') add('tunnel', s, { len: 60 + ((r() * 5) | 0) * 10 });
      else if (k === 'bridge') add('bridge', s, { len: world === 1 ? 90 + ((r() * 5) | 0) * 10 : 60 });
      else if (k === 'block') add('block', s); else if (k === 'embers') add('embers', s);
      else add('hooks', s, { n: row });
    });
    // more sacks between the other things, never right before a tunnel
    const free = slots.map((s, i) => i).filter((i) => kinds[i] !== 'hooks' && kinds[i + 1] !== 'tunnel' && kinds[i + 1] !== 'hooks' && !(boss && i === slots.length - 1));
    for (let n = Math.round(COAL.places * (T.coal > 1.3 ? 1.5 : 1)) - kinds.filter((k) => k === 'hooks').length; n > 0 && free.length; n--) add('hooks', slots[free.splice((r() * free.length) | 0, 1)[0]] + 150, { n: row });
  }
  // later more and more of the attackers are the dead
  const n = world * 6 + leg, q = rng(hash(seed, 'dead', world, leg, track, hard)); if (n > 6) for (const e of ev) if (e.t === 'raid' && q() < (w.ash ? .85 : Math.min(.7, .3 + (n - 7) * .03))) { e.by = 'dead'; e.foes = Array.from({ length: Math.min(w.ash ? 4 + (leg > 2) : 6, e.foes.length + 1) }, () => { const x = q(); return w.ash && x > .72 ? 'burner' : n > 10 && x < (w.ash ? .1 : .15) ? 'hulk' : x < .5 ? 'zombiew' : 'zombie'; }); }
  if (boss) add('boss', len - 420, { boss: w.boss });
  // when the Dusk races up to the train
  const surge = first ? [] : boss ? [len * .3] : [len * (.24 + r() * .08), len * (.58 + r() * .08)];
  // the station
  const loot = []; const L = LOOT, put = (k, n) => loot.push({ k, n, x: 4 + r() * (L - 8), z: 1.98 + r() * .27 });
  const m = T.loot * (1.1 + lvl * .05), more = (k) => (T.more === k ? 1.9 : 1);
  for (let i = 0; i < Math.round(COAL.sacks * T.coal); i++) put('coal', COAL.sack);
  for (let i = 0; i < Math.round(3 * m * more('wood')); i++) put('wood', 2 + ((r() * 2) | 0));
  for (let i = 0; i < Math.round(4.2 * m * more('iron')); i++) put('iron', 2 + ((r() * 2) | 0));
  for (let i = 0; i < Math.round(2.6 * m); i++) put('gears', 1);
  for (let i = 0; i < Math.round(1.7 * m); i++) put('crate', 0);
  if (T.gold || r() < w.gold) put('chest', 0);
  // spread things out, so that nothing lies inside something else
  loot.sort((a, b) => a.x - b.x); loot.forEach((o, i) => { o.x = 3 + (L - 6) * (i + .5) / loot.length + (r() - .5) * 1.2; o.id = i; });
  return { zeds: boss ? 0 : waiting(n + 1), world, leg, track, len, events: ev.sort((a, b) => a.s - b.s), loot, surge, haven: leg === w.legs - 1, boss, name: stationName(seed, world, leg + 1), seed: hash(seed, world, leg, track, hard), lvl, time: first ? 0 : w.id === 'north' ? [1, 3, 4, 3, 2, 3][leg] : (leg + world * 2) % 5 };
}
// what is in crates and chests
export function open(kind, id, seed, world) { const r = rng(hash(seed, kind, id)), o = {}; if (kind === 'crate') { o.wood = 1 + ((r() * 3) | 0); o.iron = 1 + ((r() * 3) | 0); if (r() < .5) o.gears = 1 + ((r() * 2) | 0); } else { o.gears = 2 + ((r() * 2) | 0); o.gold = 1 + world + ((r() * 2) | 0); } return o; }
