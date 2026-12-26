// All numbers of the fight. Times are steps, 60 a second. Lengths are metres. deal, take, guard: how much of the super bar one point of damage fills, and one block
import { REACH } from './reach.js';
export const RULE = { hp: 100, round: 60, wins: 2, wall: 4.6, start: 1.45, push: .56, stale: .88, gravity: .0125, buffer: 8, scale: .84, scaleMin: .4, chip: .1, counter: 1.25, juggle: 2, walkBack: .82, dash: 18, lie: 34, rise: 26, deal: .004, take: .008, guard: .012 };
export const LEVEL = ['Easy', 'Normal', 'Hard'];

// which part of the body hits
export const LIMB = {
  quibbo: { lp: 'handL', mp: 'handR', hp: 'handR', lk: 'footL', mk: 'footL', hk: 'footR', clp: 'handL', cmp: 'handR', chp: 'handR', clk: 'footL', cmk: 'footR', chk: 'footR', jlp: 'handL', jmp: 'handR', jhp: 'handR', jlk: 'footR', jmk: 'footL', jhk: 'footR', th: 'handL', sp: 'tongue', dsp: 'footR', su1: 'footL', su2: 'footL', su3: 'footL', su4: 'handR', su5: 'footL', su6: 'footR' },
  glubbok: { lp: 'handL', mp: 'handR', hp: 'handR', lk: 'footL', mk: 'footR', hk: 'footR', clp: 'handL', cmp: 'handR', chp: 'handR', clk: 'footR', cmk: 'footR', chk: 'footR', jlp: 'handL', jmp: 'handR', jhp: 'handR', jlk: 'footR', jmk: 'footR', jhk: 'ball', th: 'handL', sp: 'handR', puddle: 'none', geyser: 'handR', splash: 'handR' },
};

// A blow: s(tart), a(ctive), r(ecovery), dmg. gives: advantage when it was blocked (negative: you can be punished), plus: advantage when it hit,
// push: how far they slide, go: how far you move forward. low / over: only a low / a standing block helps. down: knocks over, up: throws into the air,
// pull: drags them close, air: extra damage against somebody in the air, flat: while this lasts only low attacks hit you, hop: how high you leave the floor, safe: nothing can hit you for so long, w: how heavy it feels (1 to 3)
// Only for super moves: wait: the enemy and the clock stand still for so long, stop: how long both hang after a hit. A wave: starts at from, runs so far every step, is tail long
const blow = (s, a, r, dmg, o = {}) => ({ s, a, r, dmg, stun: a + r + (o.plus ?? 3), stunB: a + r + (o.gives ?? -2), push: o.push ?? (dmg <= 5 ? .028 : .05), go: o.go || 0, w: o.w ?? (dmg > 10 ? 3 : dmg > 5 ? 2 : 1), ...o });
const mv = (seq, o = {}) => ({ seq: Array.isArray(seq) ? seq : [seq], ...o });
const L = { rank: 1 }, M = { rank: 2 }, H = { rank: 3 }, SP = { rank: 4 }, SU = { rank: 5 }, low = { crouch: 1 }, air = { air: 1 }, FLURRY = { stun: 22, stunB: 20, push: .026, go: .22, w: 2, stop: 5, y: [.55, 1.65] };

export const WHO = {
  quibbo: {
    name: 'Quibbo', kind: 'Frog', hp: 100, pow: .98, walk: .054, super: ['Frog Frenzy', 'Five quick hits and a flying kick. Block it, then hit back.'], jump: .213, leap: .064, dash: .125, back: .118, wide: .22, tall: 1.84, crouch: 1.22, stats: { speed: 5, power: 3, reach: 4 }, special: [['Tongue Snap', 'Pulls them close. Duck to dodge it.'], ['Moon Hop', 'Kicks everything out of the air. Long landing.']],
    say: ['Ribbit. Means "next" in frog.', 'Too slow. Even for a swamp.', 'I only used one leg. Fine, two.'],
    moves: {
      lp: mv(blow(4, 3, 8, 4, { plus: 4, gives: 1, go: .06 }), L), mp: mv(blow(7, 4, 12, 7, { plus: 4, gives: -3, go: .14, push: .07 }), M), hp: mv(blow(13, 4, 20, 12, { plus: 4, gives: -9, go: .34, push: .10, over: 1 }), H),
      lk: mv(blow(5, 3, 9, 5, { plus: 4, gives: -1, go: .05 }), L), mk: mv(blow(8, 4, 13, 8, { plus: 4, gives: -4, go: .12, push: .11 }), M), hk: mv(blow(12, 5, 21, 14, { plus: 4, gives: -10, go: .20, push: .13 }), H),
      clp: mv(blow(4, 3, 8, 4, { plus: 4, gives: 1 }), { ...L, ...low }), cmp: mv(blow(8, 3, 20, 6, { plus: 1, gives: -9 }), { ...M, ...low }), chp: mv(blow(9, 6, 25, 12, { up: .19, gives: -16, push: .03 }), { ...H, ...low }),
      clk: mv(blow(5, 3, 10, 4, { plus: 3, gives: -2, low: 1 }), { ...L, ...low }), cmk: mv(blow(8, 4, 14, 7, { plus: 3, gives: -5, low: 1, push: .07 }), { ...M, ...low }), chk: mv(blow(12, 5, 22, 11, { down: 1, gives: -13, low: 1 }), { ...H, ...low }),
      jlp: mv(blow(5, 16, 4, 4, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmp: mv(blow(7, 10, 6, 7, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhp: mv(blow(10, 8, 8, 11, { stun: 26, stunB: 16, over: 1, push: .07 }), { ...H, ...air }),
      jlk: mv(blow(5, 16, 4, 4, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmk: mv(blow(7, 11, 6, 7, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhk: mv(blow(9, 9, 8, 11, { stun: 26, stunB: 16, over: 1, push: .08 }), { ...H, ...air }),
      th: mv(blow(6, 3, 24, 12, { grab: 1, go: .10 }), {}),
      sp: mv(blow(18, 5, 25, 8, { pull: 1.15, plus: 6, gives: -12, push: 0, w: 2 }), { ...SP, name: 'Tongue Snap' }),
      dsp: mv(blow(7, 13, 38, 9, { up: .17, gives: -30, hop: .95, safe: 5, air: 7, go: .35, w: 3, push: .06 }), { ...SP, name: 'Moon Hop' }),
      su: mv([blow(34, 3, 4, 4, { ...FLURRY, wait: 26, safe: 35, go: 1.1, act: 'su1' }), ...['su2', 'su3', 'su4', 'su5'].map((act) => blow(4, 3, 4, 4, { ...FLURRY, act })), blow(9, 7, 44, 12, { up: .235, gives: -32, push: .05, go: .3, hop: .8, w: 3, y: [.5, 1.6], act: 'su6' })], { ...SU, name: 'Frog Frenzy' }),
    },
  },
  glubbok: {
    name: 'Glubbok', kind: 'Slime', hp: 101, pow: .90, walk: .036, super: ['Big Splash', 'A wave runs over the whole floor. Jump over it.'], jump: .196, leap: .046, dash: .098, back: .088, wide: .32, tall: 1.86, crouch: .92, stats: { speed: 2, power: 5, reach: 5 }, special: [['Long Arm', 'A punch across half the ring. Jump over it.'], ['Puddle', 'Slides under high attacks. Kick low to hit it.']],
    say: ['Glub.', 'Somebody bring a mop.', 'You are stuck on me now. Really. Sorry.'],
    moves: {
      lp: mv(blow(6, 3, 12, 5, { plus: 4, gives: -1, go: .05 }), L), mp: mv(blow(11, 4, 19, 9, { plus: 4, gives: -4, go: .10, push: .08 }), M), hp: mv(blow(20, 5, 29, 16, { plus: 4, gives: -11, go: .22, push: .11, over: 1 }), H),
      lk: mv(blow(7, 3, 13, 5, { plus: 4, gives: -1, go: .04 }), L), mk: mv(blow(11, 4, 20, 9, { plus: 4, gives: -5, go: .08, push: .11 }), M), hk: mv(blow(20, 5, 29, 16, { plus: 4, gives: -11, go: .14, push: .14 }), H),
      clp: mv(blow(6, 3, 12, 4, { plus: 4, gives: 0 }), { ...L, ...low }), cmp: mv(blow(11, 4, 18, 8, { plus: 4, gives: -4, push: .07 }), { ...M, ...low }), chp: mv(blow(12, 6, 29, 14, { up: .19, gives: -17, push: .03 }), { ...H, ...low }),
      clk: mv(blow(7, 3, 14, 4, { plus: 3, gives: -2, low: 1 }), { ...L, ...low }), cmk: mv(blow(11, 4, 20, 7, { plus: 3, gives: -5, low: 1, push: .07 }), { ...M, ...low }), chk: mv(blow(18, 5, 30, 13, { down: 1, gives: -14, low: 1 }), { ...H, ...low }),
      jlp: mv(blow(6, 15, 4, 5, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmp: mv(blow(8, 10, 6, 8, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhp: mv(blow(12, 8, 8, 13, { stun: 27, stunB: 17, over: 1, push: .08 }), { ...H, ...air }),
      jlk: mv(blow(6, 15, 4, 5, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmk: mv(blow(8, 10, 6, 8, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhk: mv(blow(9, 16, 6, 12, { stun: 24, stunB: 16, over: 1, push: .06, w: 3 }), { ...H, ...air }),
      th: mv(blow(7, 3, 25, 15, { grab: 1, go: .08 }), {}),
      sp: mv(blow(25, 5, 33, 12, { down: 1, gives: -14, push: .24, w: 3 }), { ...SP, name: 'Long Arm' }),
      dsp: mv([blow(9, 20, 0, 0, { flat: 1, go: 1.9, none: 1, act: 'puddle' }), blow(6, 6, 32, 14, { up: .19, gives: -24, push: .05, w: 3, act: 'geyser' })], { ...SP, name: 'Puddle' }),
      su: mv(blow(42, 13, 42, 34, { wait: 26, safe: 42, up: .21, gives: -28, push: .06, w: 3, from: 1.35, run: .24, tail: 1, far: 4.4, y: [0, .5], act: 'splash' }), { ...SU, name: 'Big Splash' }),
    },
  },
};
export const FIGHTERS = Object.keys(WHO);
for (const w in WHO) for (const [id, m] of Object.entries(WHO[w].moves)) { m.id = id; for (const b of m.seq) { b.act ||= id; const [far, lo, hi] = REACH[w]?.[b.act] || [1, .8, 1.4]; b.far ??= far; b.y ||= [lo, hi]; const mid = (b.y[0] + b.y[1]) / 2; b.at = b.at || (mid > 1.28 ? 'head' : mid < .62 ? 'legs' : 'body'); } m.len = m.seq.reduce((n, b) => n + b.s + b.a + b.r, 0); }
export const MOVES = Object.fromEntries(FIGHTERS.map((k) => [k, WHO[k].moves]));
export const NAME = { lp: 'Light punch', mp: 'Medium punch', hp: 'Heavy punch', lk: 'Light kick', mk: 'Medium kick', hk: 'Heavy kick', th: 'Throw' };
