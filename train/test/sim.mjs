// Plays the whole line many times without graphics: does the coal last, does the Dusk stay beatable, can you afford the wagons?
// node train/test/sim.mjs
import { drive, shovel, logs, slowing, target, inDark } from '../js/sim.js';
import { makeLeg, choices, open, MARK, ROLL } from '../js/route.js';
import { WORLDS, UNITS, WAGONS, BOILER, DRIVE, STORM, COLD, COAL } from '../js/data.js';
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { S, reset, stat, give, canPay, pay, nextCost, gearCost, gearNeeds, boilerCost, columns, has, lvl, unit, checkpoint, lose, maxHp } = await import('../js/state.js');
const { rng } = await import('../js/noise.js');
const KINDS = { careful: { spare: 5, low: 58, high: 84, look: 2, loot: .95, fight: .95, brake: .97 }, average: { spare: 6, low: 40, high: 80, look: 5, loot: .75, fight: .75, brake: .8 }, careless: { spare: 5, low: 22, high: 70, look: 11, loot: .5, fight: .5, brake: .4 } };
let bad = 0, seen = 0, wood = 0; const is = (ok, t) => { console.log(ok ? '  ok  ' : ' FAIL ', t); if (!ok) bad++; };

function leg(P, r) {
  const L = makeLeg(S.seed, S.world, S.leg, S.track), w = WORLDS[S.world], d = { fire: S.fire, coal: S.coal, v: S.v, gap: S.gap, D: 0 };
  const heat = w.ash ? 1 - .5 * .6 * (1 - P.look * .3) : 1;      // ash in the firebox, raked out now and then
  let t = 0, run = 0, busy = 0, look = 0, stoke = false, danger = false, min = 1e9, dry = 0, bossHp = L.boss ? 90 : 0, surge = 0, surges = L.surge.slice(), bolt = 0, len = L.len; const todo = L.events.slice(), long = 5.5 + 6 + (S.train.length - 1) * 8;
  while (d.D < len + MARK) {
    const dt = .1; t += dt; busy -= dt; look -= dt; if (t > 1500) return { fail: 'time', t };
    const crawl = d.D > len + ROLL - slowing(d.v), e = todo[0]; let brake = false;
    if (e && d.D > e.s) {
      todo.shift();
      if (e.t === 'raid') { busy = 5 + e.foes.length * 6 / P.fight; if (r() > P.fight) { const u = S.train[(r() * S.train.length) | 0]; u.hp = Math.max(0, u.hp - 24 * stat.foe() * e.foes.length); S.hp -= 13 * stat.foe() * e.foes.length; } S.stats.foes += e.foes.length; }
      if (e.t === 'block') { if (r() > P.brake && !lvl('cannon')) { d.v *= .4; has('engine').hp -= 35; } else busy = 3; }
      if (e.t === 'bridge') { if (r() > P.brake) for (const u of S.train) u.hp -= 12; else { d.v = Math.min(d.v, 9); d.fire = Math.min(d.fire, 45); } }
      if (e.t === 'boss') busy = 0;
      if (e.t === 'hooks') for (let q = 0; q < e.n; q++) if (r() < P.loot * .65) d.coal = Math.min(stat.coal(), d.coal + COAL.hook);
    }
    if (surges.length && d.D > surges[0]) { surges.shift(); surge = STORM.time; } if (surge > 0 && ((surge -= dt) <= 0 || d.gap <= STORM.stop || crawl)) { surge = 0; seen++; }
    if (d.gap < STORM.near && !crawl && (bolt -= dt) < 0) { bolt = 6; const u = S.train[S.train.length - 1]; u.hp = Math.max(0, u.hp - STORM.hurt); }
    const boss = L.boss && bossHp > 0 && d.D > len - 420; if (boss) { len += d.v * dt; bossHp -= dt * P.fight; if (r() < .004) S.hp -= 12; }
    if (w.cold) { S.warm -= dt * COLD.coat[S.gear.coat - 1] * (crawl ? 4 : boss ? 5.5 : busy > 0 ? 4.5 : 1.2); if (S.warm < 40 - P.look * 3) { busy = Math.max(busy, 0) + 5; S.warm = 100; S.warmed = (S.warmed || 0) + 1; } if (S.warm < 0) { S.warm = 0; S.hp -= COLD.hurt * dt; } }
    if (look < 0) { look = P.look; danger = surge > 0 || d.gap < 110; stoke = d.fire < P.low + (danger ? 28 * P.fight : 0); }
    // in a long fight you run back to the fire when it gets low, throw in a few loads and go on fighting
    if (busy > 0 && !boss && d.fire < P.low * .6 && run <= 0 && d.coal >= 1 && look === P.look) run = 3 + 5 * .75;
    if (run > 0) { run -= dt; busy += dt; if (run < 3.75 && Math.floor(run / .75) !== Math.floor((run + dt) / .75) && d.coal >= 1) { shovel(d, S.gear.shovel, heat); S.stats.coal++; } }
    if (busy < 0 && stoke) { if (d.fire > (danger ? 86 : P.high) - 8) stoke = false; else if (d.coal >= 1) { shovel(d, S.gear.shovel, heat); busy = .75; S.stats.coal++; } else { dry += dt; if (d.fire < 24 && logs(d, S.mats)) { busy = .75; wood++; } } }
    // repairs in quiet moments, slower without wood
    if (busy < 0 && !stoke && r() < .3 + P.loot * .5) { const u = S.train.filter((q) => q.hp < maxHp(q) * .75).sort((a, b) => (a.k !== 'engine') - (b.k !== 'engine') || a.hp - b.hp)[0]; if (u) { u.hp = Math.max(0, u.hp) + 16 * dt / .7; if (r() < dt / 2.5 && S.mats.wood > 0) S.mats.wood--; } }
    S.coal = d.coal; drive(d, { n: S.train.length, engine: lvl('engine') || 1, dead: S.train.filter((u) => u.hp <= 0).length, brake, roll: crawl, halt: false, out: d.D < 70, slow: d.D < 40, boiler: S.boiler, dusk: stat.dusk(), surge: surge > 0, vines: w.vines ? (1 - P.fight) * 3 : 0, slack: DRIVE.slack[+S.hard], hunger: DRIVE.hunger[+S.hard], engineHp: has('engine').hp / maxHp(has('engine')) }, dt); d.coal = S.coal; if (d.fire <= 0) return { fail: 'fire', t, min };
    min = Math.min(min, d.gap); if (inDark(d.gap, 5.5 - long, -3.8)) { S.hp -= DRIVE.eat * dt; if (S.hp <= 0) return { fail: 'dusk', t, min }; } if (S.hp <= 0) return { fail: 'health', t, min }; S.hp = Math.min(stat.health(), S.hp + dt * .8);
  }
  for (const o of L.loot) if (r() < P.loot) give(o.k === 'crate' || o.k === 'chest' ? open(o.k, o.id, L.seed, S.world) : { [o.k]: o.n });
  S.fire = d.fire; S.gap = Math.max(d.gap, 150); S.v = 0; return { t, min, dry };
}
// an ordinary player buys what is cheapest and useful
function shop(P) {
  for (let n = 0; n < 9; n++) {
    let did = false; if (stat.speed(P.high) < stat.dusk() + P.spare && canPay(boilerCost())) { pay(boilerCost()); S.boiler++; continue; } const order = ['storage', 'engine', 'cannon', 'workshop', 'lookout', 'crane', 'generator', 'kitchen', 'greenhouse', 'tender', 'sleeper'];
    // something new first, then make the old things better
    for (const k of [...order.filter((q) => !has(q)), ...order.filter((q) => has(q))]) { const c = nextCost(k); if (!c || (!has(k) && columns() >= stat.pull())) continue; if (canPay(c)) { pay(c); if (has(k)) has(k).lv++; else S.train.push(unit(k)); did = true; break; } }
    for (const k of ['bow', 'wrench', 'shovel', 'coat', 'boots']) { const c = gearCost(k); if (c && gearNeeds(k) <= lvl('workshop') && canPay(c)) { pay(c); S.gear[k]++; did = true; break; } }
    if (!did) break;
  }
  for (const u of S.train) while (u.hp < maxHp(u) && S.mats.iron > 0) { S.mats.iron--; u.hp = Math.min(maxHp(u), u.hp + 25); }
}
for (const [name, P] of Object.entries(KINDS)) for (const hard of [false, true]) {
  let coal = [], fin = 0, T = 0, falls = 0, dry = 0, legs = 0, full = {}, mins = [], why = {}, boil = 0; const N = 60;
  for (let g = 0; g < N; g++) {
    reset(hard); S.seed = 1000 + g; const r = rng(g + 1); let tries = 0;
    while (S.world < WORLDS.length && tries < 30 * WORLDS.length) {
      const c = choices(S.seed, S.world, S.leg); S.track = c[(r() * c.length) | 0]; checkpoint(); const o = leg(P, r); T += o.t; legs++; tries++; dry += o.dry || 0; mins.push(o.min);
      if (o.fail) { falls++; why[o.fail] = (why[o.fail] || 0) + 1; lose(o.fail === 'fire'); if (hard) S.coal = Math.max(S.coal, 12); continue; }
      coal.push(S.coal / stat.coal()); S.again = 0; S.leg++; if (S.leg >= WORLDS[S.world].legs) { S.leg = 0; S.world++; S.coal = Math.max(S.coal, COAL.haven); } shop(P);
      for (const k of WAGONS) if (has(k) && full[`${g}${k}`] === undefined) full[`${g}${k}`] = S.world * 6 + S.leg;
    }
    if (S.world >= WORLDS.length) fin++; boil += S.boiler;
  }
  mins.sort((a, b) => a - b); const at = (k) => { const v = Object.entries(full).filter(([q]) => q.endsWith(k)).map(([, x]) => x); return v.length ? `${k} ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} (${v.length})` : `${k} never`; };
  console.log(`${name}${hard ? ' hard' : ''}: finished ${fin}/${N}, ${(T / N / 60).toFixed(0)} min, ${(falls / N).toFixed(1)} losses ${JSON.stringify(why)}, ${(dry / legs).toFixed(1)} s without coal per leg, tender after a station ${Math.round(coal.reduce((a, b) => a + b, 0) / coal.length * 100)} % full, closest Dusk ${mins[mins.length * .1 | 0]?.toFixed(0)}/${mins[mins.length >> 1]?.toFixed(0)} m; boiler ${(boil / N).toFixed(1)}, leg bought: ${WAGONS.slice(1).map(at).join(', ')}`);
  if (name !== 'careless' && !hard) { is(fin === N, `${name} players finish on Calm`); is(dry / legs < 6, 'the coal lasts'); }
  if (name === 'average' && !hard) { is(['storage', 'workshop', 'cannon', 'lookout', 'crane'].every((k) => Object.keys(full).filter((q) => q.endsWith(k)).length > N * .8), 'the most important wagons can be bought in time'); is(falls / N < 10 && falls / N > 2, 'an average player loses now and then, not all the time'); }
  if (name === 'careless' && !hard) { is(falls / N > .4, 'careless players do lose'); is(fin > N * .9, 'but on Calm even they get there'); }
}
{ // the speed follows the fire in a straight line, and every leg has its sacks over the track
  const o = { n: 3, engine: 1 }, v = [0, 25, 50, 75, 100].map((f) => target(f, o)), d = v.slice(1).map((q, i) => q - v[i]); is(d.every((q) => Math.abs(q - d[0]) < .01) && d[0] > 2, `the speed is linear: ${v.map((q) => q.toFixed(1)).join(', ')}`);
  let min = 99, sum = 0, n = 0, st = 0; for (let g = 0; g < 40; g++) for (let w = 0; w < WORLDS.length; w++) for (let l = 0; l < 6; l++) for (const t of choices(g, w, l)) { const L = makeLeg(g, w, l, t), k = L.events.filter((e) => e.t === 'hooks').reduce((a, e) => a + e.n, 0) * COAL.hook; if (w + l) { min = Math.min(min, k); sum += k; n++; st += L.loot.filter((q) => q.k === 'coal').reduce((a, q) => a + q.n, 0); } }
  is(min >= 12 && sum > st * 3, `most coal hangs over the track: ${(sum / n).toFixed(0)} (at least ${min}), at a station ${(st / n).toFixed(0)}`); }
{ // the fire: without coal it lasts a while, wood helps, the brake never kills it, and once it is out nothing helps
  const o = { n: 4, engine: 1, dusk: 9.8, slack: 0 }, f = (fire, brake) => { const d = { fire, coal: 0, v: 9, gap: 170, D: 500 }; let t = 0; while (d.fire > 0 && t < 200) { drive(d, { ...o, brake: brake && d.fire > DRIVE.keep + .1 }, .05); t += .05; } return t; }, a = f(60), b = f(60, true), m = { wood: 3 }, d = { fire: 5, coal: 2, v: 5, gap: 99, D: 500 };
  is(a > 45 && a < 80 && b > 12, `a good fire lasts ${a.toFixed(0)} s without coal, ${b.toFixed(0)} s after a hard brake`); is(logs(d, m) && !logs(d, m) && m.wood === 1 && d.fire === 14, 'wood keeps the fire alive'); d.fire = 0; m.wood = 9; is(!shovel(d, 1) && !logs(d, m) && d.coal === 2, 'nobody can light it again'); console.log('  wood burnt', wood, 'times'); }
process.exit(bad ? 1 : 0);
