// Plays the grinding part many times with three kinds of players and checks that nobody gets stuck.
// node light/test/sim.mjs
import { NODES, CRATES, POSTS } from '../js/map.js';
import { UP, MATS, WALK, REGROW, POST_OIL, POST_FUEL, burnRate, inPart } from '../js/data.js';
import { rng } from '../js/noise.js';
const KINDS = { careful: { detour: 1.45, take: 1.6, turn: .3, see: .8, order: 1 }, normal: { detour: 1.75, take: 2.2, turn: .2, see: .6, order: 1 }, clumsy: { detour: 2.4, take: 3.2, turn: .05, see: .42, order: 0 } };
const GOALS = ['tank', 'burner', 'work', 'bag', 'pry', 'tank', 'radio', 'crank', 'beam', 'boots'];
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function game(P, seed) {
  const r = rng(seed), up = {}, taken = {}, crates = {}, posts = {}, mats = {}; const todo = [...GOALS], log = []; let trips = 0, time = 0, falls = 0, last = 0, gap = 0, empty = 0;
  const L = (k) => up[k] || 0, cost = (k) => UP[k].lv[L(k)].c;
  while (todo.length && trips < 90) {
    trips++; const want = P.order ? [todo[0]] : [todo[0], todo[(r() * Math.min(3, todo.length)) | 0]], need = {};
    for (const k of want) for (const m in cost(k)) need[m] = Math.max(0, cost(k)[m] - (mats[m] || 0));
    const max = UP.tank.val[L('tank')], see = P.see + L('burner') * .15, room = UP.bag.val[L('bag')], bag = {}, used = {}; let fuel = max, p = { x: 0, z: 8 }, out = false, t = 0;
    const known = NODES.filter((n) => !(trips - (taken[n.id] ?? -9) <= REGROW) && r() < see), boxes = L('pry') ? CRATES.filter((c) => !crates[c.id] && r() < see) : [];
    const go = (q) => { const n = dist(p, q) * P.detour / WALK, b = n * burnRate((Math.hypot(p.x, p.z) + Math.hypot(q.x, q.z)) / 2, L('beam')); fuel -= b; t += n; p = q; if (fuel <= 0) out = true; };
    const home = (q) => dist(q, { x: 0, z: 6 }) * P.detour / WALK * burnRate(Math.hypot(q.x, q.z) * .6, L('beam'));
    while (!out && sum(bag) < room) {
      let best = null, bs = 0;
      for (const n of [...known, ...boxes]) { if (n.done) continue; const d = dist(p, n) + 6, gain = n.got ? sum(n.got) * 2 : (need[n.k] || 0) > (bag[n.k] || 0) ? 3 : .45, s = gain / d; if (s > bs) { bs = s; best = n; } }
      if (!best) break; const post = POSTS.find((q) => posts[q.id] && !used[q.id] && dist(q, p) < 40);
      if (fuel - dist(p, best) * P.detour / WALK * 1.6 < home(best) + max * P.turn) { if (post) { used[post.id] = 1; go(post); fuel = Math.min(max, fuel + max * POST_FUEL); continue; } break; }
      go(best); best.done = 1; if (out) break; t += P.take; fuel -= P.take;
      if (best.got) { crates[best.id] = 1; for (const m in best.got) if (sum(bag) < room) bag[m] = (bag[m] || 0) + Math.min(best.got[m], room - sum(bag)); } else { taken[best.id] = trips; bag[best.k] = (bag[best.k] || 0) + 1; }
      const q = POSTS.find((o) => !posts[o.id] && dist(o, p) < 22); if (q && (bag.oil || 0) >= POST_OIL && r() < .5 && L('burner')) { bag.oil -= POST_OIL; posts[q.id] = 1; go(q); }
    }
    NODES.forEach((n) => delete n.done); CRATES.forEach((n) => delete n.done);
    if (!out) go({ x: 0, z: 6 }); if (out) { falls++; for (const m in bag) bag[m] = Math.ceil(bag[m] / 2); t += 20; }
    time += t + 35; if (!sum(bag)) empty++; for (const m in bag) mats[m] = (mats[m] || 0) + bag[m];
    for (let again = 1; again;) { again = 0; for (const k of todo) { const n = UP[k].lv[L(k)]; if (n.need && !L(n.need)) continue; if (!P.order || k === todo[0]) if (Object.keys(n.c).every((m) => (mats[m] || 0) >= n.c[m])) { for (const m in n.c) mats[m] -= n.c[m]; up[k] = L(k) + 1; todo.splice(todo.indexOf(k), 1); gap = Math.max(gap, trips - last); last = trips; log.push(`${k}${up[k]}@${trips}`); again = 1; break; } } }
  }
  return { trips, time: time / 60, falls, gap, empty, stuck: todo.length > 0, log };
}
let bad = 0; const no = (c, t) => { if (c) { bad++; console.log('FAIL', t); } };
for (const k in KINDS) {
  const R = Array.from({ length: 300 }, (_, i) => game(KINDS[k], i * 7 + 1)), avg = (f) => R.reduce((a, b) => a + b[f], 0) / R.length, p95 = (f) => R.map((q) => q[f]).sort((a, b) => a - b)[285];
  console.log(k.padEnd(8), `trips ${avg('trips').toFixed(1)}  minutes ${avg('time').toFixed(0)}  lantern out ${avg('falls').toFixed(1)}x  longest wait for an upgrade ${avg('gap').toFixed(1)} trips (95%: ${p95('gap')})  empty trips ${avg('empty').toFixed(2)}`); console.log('   e.g.', R[0].log.join(' '));
  no(R.some((q) => q.stuck), k + ' gets stuck'); no(p95('gap') > (k === 'clumsy' ? 4 : 3), k + ' waits too long for an upgrade'); no(p95('empty') > 1, k + ' has trips without progress');
}
// the rules between the upgrades: everything that can be made now must be reachable, and later things must use known materials
const have = new Set(); for (let n = 1; n;) { n = 0; for (const k in UP) UP[k].lv.forEach((l, i) => { const id = k + i; if (!have.has(id) && inPart(l.c) && (!i || have.has(k + (i - 1))) && (!l.need || have.has(l.need + 0))) { have.add(id); n = 1; } }); }
let all = 0; for (const k in UP) UP[k].lv.forEach((l, i) => { all++; for (const m in l.c) no(!MATS[m], `${k}: unknown material ${m}`); no(inPart(l.c) && !have.has(k + i), `${k} ${i + 1} can never be made`); });
no(all !== 30, `there should be 30 upgrades, not ${all}`); console.log(`${have.size} of ${all} upgrades can be made in this part`); console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
