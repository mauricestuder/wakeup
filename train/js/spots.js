// Things to use where you are: in the wagons, beside the track at a station, and hanging over the track. Every world has its own.
import { S, give, stat } from './state.js';
import { WORLDS, LANES } from './data.js';
import { made } from './assets.js';
import { rng } from './noise.js';
import { hash } from './route.js';
import { centre } from './train.js';
import { GROUND } from './player.js';
import { TIPS } from './story.js';
import { sfx } from './audio.js';

// beside the track. hit: the wrench opens it too. small: it is lower afterwards
const R = (r, a, b) => a + ((r() * (b - a + 1)) | 0);
export const SPOTS = {
  pump: { label: 'Drink water', word: 'Drink', hold: .9, eat: 25, fx: [.5, .75, .95] },
  hay: { label: 'Search the hay', word: 'Search', hold: 1, small: .55, loot: (r) => ({ gears: R(r, 1, 2), wood: R(r, 1, 3) }), fx: [.9, .72, .3] },
  ore: { label: 'Break the ore out', word: 'Break', hold: 1.3, hit: 1, small: .6, loot: (r) => ({ iron: R(r, 4, 6) }), fx: [.6, .6, .6] },
  fruitcactus: { label: 'Pick the cactus fruits', word: 'Pick', hold: .8, eat: 25, fx: [.9, .3, .5] },
  icebox: { label: 'Break the ice', word: 'Break', hold: 1.3, hit: 1, small: .45, loot: (r) => ({ gears: R(r, 1, 2), ...(r() < .4 ? { gold: 1 } : { iron: 3 }) }), fx: [.75, .9, 1] },
  fishing: { label: 'Catch a fish', word: 'Fish', hold: 2, eat: 35, warm: 20, fx: [.5, .75, .95] },
  drinks: { label: 'Kick the machine', word: 'Kick', hold: .9, hit: 1, eat: 25, fx: [.9, .3, .25] },
  ash_lifeboat: { label: 'Search the lifeboat', word: 'Search', hold: 1, loot: (r) => ({ wood: R(r, 3, 5), gears: R(r, 1, 2), ...(r() < .4 ? { gold: 1 } : {}) }), fx: [.7, .5, .4] },
  ash_stove: { label: 'Take the coal out of the stove', word: 'Take', hold: 1.1, loot: () => ({ coal: 5 }), fx: [.3, .3, .35] },
  cart: { label: 'Search the shopping cart', word: 'Search', hold: 1, loot: (r) => ({ iron: R(r, 2, 4), gears: R(r, 0, 2) }), fx: [.6, .6, .65] },
};
const HERE = { hills: ['pump', 'hay'], canyon: ['ore', 'fruitcactus'], north: ['fishing', 'icebox'], city: ['drinks', 'cart'], ash: ['ash_lifeboat', 'ash_stove'] };
// over the track: jump for it from a roof
const OVER = { hills: ['apples', { eat: 20 }], canyon: ['bucket', { loot: () => ({ iron: 4 }) }], north: ['warmlamp', { warm: 45 }], city: ['bananas', { eat: 20 }], ash: ['ash_oil', { heat: 24 }] };

// where they are on this leg. They follow from the seed, but are not part of the leg itself, so an old save still fits
export function places(L) {
  const id = WORLDS[L.world].id, r = rng(hash(L.seed, 'spots')), out = [], [a, b] = r() < .5 ? HERE[id] : [...HERE[id]].reverse();
  out.push({ id: 's0', k: a, x: L.haven ? 16 + r() * 5 : 8 + r() * 6 }, { id: 's1', k: b, x: L.haven ? 69 + r() * 8 : 32 + r() * 9 });
  const end = L.len - (L.boss ? 500 : 160), full = L.events.map((e) => [e.s - 45, e.s + (e.len || 0) + (e.t === 'hooks' ? e.n * 30 : 0) + 45]);
  for (let i = 0, n = 0; i < 40 && n < 2; i++) { const s = 200 + r() * (end - 200); if (full.some(([p, q]) => s > p && s < q)) continue; full.push([s - 300, s + 300]); out.push({ id: 't' + n++, k: OVER[id][0], over: 1, s: Math.round(s) }); } return out;
}

export class Spots {
  constructor(G) { this.G = G; this.L = []; this.keg = null; this.wet = this.blown = this.swung = 0; this.radio = 0; }
  clear() { for (const q of this.L) { q.o.removeFromParent(); q.post?.removeFromParent(); } this.L = []; this.drop(); this.heavy = false; }
  start() {
    const G = this.G; this.clear(); this.wet = this.blown = this.swung = 0; if (S.tut !== null) return;
    for (const p of places(G.leg)) {
      if (p.over && S.got[p.id]) continue; const o = made(p.k), q = { ...p, o, p: 0, used: !!S.got[p.id], K: p.over ? OVER[WORLDS[G.leg.world].id][1] : SPOTS[p.k] }; G.world.g.add(o);
      if (p.over) { q.post = made('hook'); q.post.scale.y = (this.G.train.sack + .1) / 5.85; q.post.position.set(p.s, -.1, LANES.post); o.position.set(p.s, this.G.train.sack, LANES.hang); G.world.g.add(q.post); } else { const g = G.crew.guest; if (g && Math.abs(G.sEnd + q.x - g.s) < 3) q.x = g.s - G.sEnd + 4; o.position.set(0, GROUND - .03, LANES.spot); if (q.used) this.low(q); }
      this.L.push(q);
    }
  }
  hang() { const y = this.G.train.sack; for (const q of this.L) if (q.over && !q.used) { q.o.position.y = y; q.post.scale.y = (y + .1) / 5.85; } }
  low(q) { if (q.K.small) q.o.scale.y = q.K.small; }
  at(q) { return q.over ? q.s : this.G.sEnd + q.x; }
  // what you get. Good food when you are healthy makes you strong for a while
  take(q, x, y) {
    const G = this.G, K = q.K, r = rng(hash(G.leg.seed, q.id, 'get')); q.used = true; S.got[q.id] = 1;
    if (K.loot) { const o = K.loot(r), g = give(o); for (const k in g) if (!g[k]) delete g[k]; if (Object.keys(g).length) G.got(g, x, y); else G.say(TIPS.full); (q.over ? sfx.take : sfx.chest)(); }
    if (K.heat && S.fire > 0) { S.fire = Math.min(Math.max(S.fire, 90), S.fire + K.heat); G.cap = undefined; G.hud.pop(...G.screen(x, y), 'Oil for the fire!'); sfx.ignite(); }
    if (K.eat) { const n = Math.min(K.eat, stat.health() - S.hp); if (n >= 3) { S.hp += n; G.hud.pop(...G.screen(x, y), '+' + Math.round(n)); } else { S.fed = Math.max(S.fed, 20); G.hud.pop(...G.screen(x, y), 'Strong!'); } sfx.rest(); }
    if (K.warm) { if (G.cold) { S.warm = Math.min(100, S.warm + K.warm); if (!K.eat) G.hud.pop(...G.screen(x, y), 'Warm!'); } if (!K.eat) sfx.rest(); }
    if (q.over) { q.o.visible = false; } else { this.low(q); this.chips(q, 14); }
  }
  chips(q, n) { const G = this.G, x = this.at(q) - S.D; for (let i = 0; i < n; i++) G.fx.dust(x + (Math.random() - .5), .4 + Math.random() * .7, 2.4, q.K.fx || [.6, .5, .4], { vy: 3 * Math.random(), vx: 4 * (Math.random() - .5), s: .16 }); }
  // the one beside you on the ground
  here(d = 1.15) { const s = S.D + this.G.player.x; return this.L.find((q) => !q.over && !q.used && Math.abs(this.at(q) - s) < d); }
  ground() { const q = this.here(); return q ? { label: q.K.label, word: q.K.word, hold: q.K.hold, act: 'work', done: () => this.take(q, this.at(q) - S.D, 1.7) } : null; }
  hit() { const q = this.G.player.on === 'ground' && this.here(1.5); if (!q || !q.K.hit) return false; q.p++; sfx.clang(); this.chips(q, 6); if (q.p > 2) this.take(q, this.at(q) - S.D, 1.7); return true; }

  // ---- in the wagons. u: the wagon, d: how far you are from its middle
  near(i, u, d) {
    const G = this.G, P = G.player, T = G.train, near = (x) => Math.abs(d - x) < .75;
    if (!i && G.stand) return P.x > -4.35 ? null : { label: 'Full steam now', word: 'Go', hold: .6, done: () => G.goNow() };
    if (!i) return this.blown > 0 || P.x > -4.35 || G.halt ? null : { label: 'Blow the whistle', word: 'Whistle', tap: () => this.whistle() };
    if (u.hp <= 0 || this.keg) return null;
    if (u.k === 'tender') { if (S.coal < 1 || !G.life.aim(17)) return null; return { label: 'Throw a lump of coal', word: 'Throw', tap: () => { S.coal--; this.toss('coal', 16); } }; }
    if (u.k === 'sleeper' && near(.7) && S.hp >= stat.health() - 1) return { label: 'Turn on the radio', word: 'Radio', tap: () => { this.radio = (this.radio + 1) % 4; sfx.clunk(); G.say(this.radio ? 'A new song!' : 'The old song again.', 2); } };
    if (u.k === 'storage' && near(2.3)) return S.mats.wood < 1 ? null : { label: 'Take a keg to throw (1 wood)', word: 'Take', hold: .35, act: 'work', done: () => { S.mats.wood--; this.lift(); } };
    if (u.k === 'workshop' && near(-2.4)) return S.sharp > 20 ? null : S.mats.iron < 1 ? { label: 'Sharpening needs 1 iron', word: 'Sharpen', tap: () => sfx.no() } : { label: 'Sharpen the wrench (1 iron)', word: 'Sharpen', hold: 1.2, act: 'work', work: () => G.fx.sparks(centre(i) - 2.4, P.y + 1.1, .1, 1, { vx: 2 }), done: () => { S.mats.iron--; S.sharp = 60; sfx.clang(); G.hud.pop(...G.screen(P.x, P.y + 2), 'Sharp!'); } };
    if (u.k === 'cannon' && Math.abs(d) < 1.7) return this.heavy ? { label: 'A heavy ball is loaded', word: 'Loaded', soft: 1, hold: 1 } : S.mats.iron < 2 ? { label: 'A heavy ball needs 2 iron', word: 'Load', tap: () => sfx.no() } : { label: 'Load a heavy ball (2 iron)', word: 'Load', hold: 1, act: 'work', done: () => { S.mats.iron -= 2; this.heavy = true; sfx.clang(); } };
    if (u.k === 'lookout' && Math.abs(d) < 1.7) return { label: 'Look ahead', word: 'Look', tap: () => this.look() };
    if (u.k === 'crane' && Math.abs(d) < 1.7) { const c = this.car(i); return this.swung > 0 || !c ? null : { label: 'Swing the crane at them', word: 'Swing', tap: () => { this.swung = 4; sfx.creak(); G.life.strike({ car: c }, 30); sfx.crash(); G.shake = Math.max(G.shake, .4); G.fx.sparks(c.x, 1.6, c.z, 10); } }; }
    if (u.k === 'greenhouse' && Math.abs(d) < 1.7 && S.food < 1 && G.jobs.driving && this.wet <= 0) return { label: `Water the plants (${Math.floor(S.ripe * 100)} % grown)`, word: 'Water', hold: .8, act: 'work', done: () => { this.wet = 9; S.ripe += .2; sfx.splash(); for (let n = 0; n < 12; n++) G.fx.dust(centre(i) + (Math.random() - .5) * 5, P.y + 1.4, 0, [.5, .75, .95], { vy: Math.random(), s: .13 }); } };
    if (u.k === 'generator' && Math.abs(d) < 1.7 && S.charge < 1 && G.jobs.boost <= 0 && G.jobs.driving) return { label: `Turn the crank (${Math.floor(S.charge * 100)} % charged)`, word: 'Crank', hold: .5, act: 'work', done: () => { S.charge = Math.min(1, S.charge + .04); sfx.clunk(); G.fx.sparks(P.x + P.face * .5, P.y + .8, .3, 3); } };
    return null;
  }
  car(i) { return this.G.life.cars.find((c) => !c.leave && c.foes.length && Math.abs(c.x - centre(i)) < 7); }
  whistle() {
    const G = this.G; this.blown = 14; sfx.whistle(); for (let n = 0; n < 9; n++) G.fx.steam(2.5, 4.2, 0, { vy: 4, s: .4, l: .9 }); let some = 0;
    for (const f of G.life.foes) if (!f.car && f.st === 'walk' && Math.abs(f.x - G.player.x) < 18) { if (f.steal) f.n = 9, f.cd = -1; else { f.stun = f.beast ? 2.6 : 1.8; f.wind = 0; } some++; } if (some) G.hud.pop(...G.screen(-4, 5), 'They are startled!');
  }
  look() {
    const N = { raid: 'raiders', tunnel: 'a tunnel', bridge: 'a bridge', block: 'something on the track', hooks: 'coal sacks', boss: 'big trouble', odd: 'something strange' }, W = { wolves: 'wolves', apes: 'apes', drop: 'apes', birds: 'giant birds' }, G = this.G;
    const L = [...G.leg.events.filter((e, i) => !S.done[i] && e.s > S.D + 10).map((e) => [e.s, W[e.by] || N[e.t]]), ...this.L.filter((q) => q.over && !q.used && q.s > S.D + 10).map((q) => [q.s, { apples: 'apples', bucket: 'a bucket of ore', warmlamp: 'a warm lamp', bananas: 'bananas' }[q.k]])].sort((a, b) => a[0] - b[0]).slice(0, 3);
    G.say(L.length ? 'You see ' + L.map(([s, n]) => `${n} in ${Math.round((s - S.D) / 10) * 10} m`).join(', ') + '.' : 'The way to the station is free.', 6);
  }
  // ---- a keg in your hands: Hit throws it
  lift() { this.keg = made('keg'); this.G.scene.add(this.keg); sfx.take(); if (!S.seen.keg) { S.seen.keg = 1; this.G.say(TIPS.keg, 4); } }
  drop() { this.keg?.removeFromParent(); this.keg = null; }
  throwKeg() { if (!this.keg) return false; this.drop(); this.toss('keg', 46); return true; }
  toss(k, n) { const G = this.G, P = G.player, t = G.life.aim(17); if (t) P.face = Math.sign(t.x - P.x) || P.face; P.cd = .4; P.r.swing = 1; sfx.throw(); G.life.shoot(P.x + P.face * .5, P.y + 1.5, P.z + .3, t, 0, n, { v: [P.face * 13, 4, .5] }, k); }

  step(dt) {
    const G = this.G, P = G.player, D = S.D; for (const k of ['wet', 'blown', 'swung']) this[k] = Math.max(0, this[k] - dt); S.sharp = Math.max(0, (S.sharp || 0) - dt);
    for (const q of this.L) {
      if (!q.over) { q.o.position.x = this.at(q); continue; } if (q.used) continue; const x = q.s - D;
      if (x < 150 && x > 0 && !S.seen.over) { S.seen.over = 1; G.say(TIPS.over, 6); }
      if (Math.abs(x - P.x) < 1.25 && P.y > G.train.sack - 1.6 && P.on !== 'ground') this.take(q, P.x, P.y + 2);
    }
    if (P.on === 'ground' && !S.seen.spot && this.here(6)) { S.seen.spot = 1; G.say(TIPS.spot, 5); }
    if (this.keg) { if (P.on === 'climb') this.keg.position.set(P.x, P.y + .9, P.z - .4); else this.keg.position.set(P.x + P.face * .42, P.y + 1.05, P.z + .28); }
  }
  // both arms around the keg, after the figure was moved
  pose() { if (!this.keg || this.G.player.on === 'climb') return; const b = this.G.player.r.b; for (const k of ['armL', 'armR']) if (b[k]) b[k].rotation.z = 1.15; }
}
