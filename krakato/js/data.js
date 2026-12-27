// All numbers of the fight. Times are steps, 60 a second. Lengths are metres. deal, take, guard: how much of the super bar one point of damage fills, and one block
import { REACH } from './reach.js';
export const RULE = { hp: 100, round: 60, wins: 2, wall: 4.6, start: 1.45, push: .56, stale: .88, gravity: .0125, buffer: 8, scale: .84, scaleMin: .4, chip: .1, counter: 1.25, juggle: 2, walkBack: .82, dash: 18, lie: 34, rise: 26, deal: .004, take: .008, guard: .012 };
export const LEVEL = ['Easy', 'Normal', 'Hard'];

// which part of the body hits
export const LIMB = {
  quibbo: { lp: 'handL', mp: 'handR', hp: 'handR', lk: 'footL', mk: 'footL', hk: 'footR', clp: 'handL', cmp: 'handR', chp: 'handR', clk: 'footL', cmk: 'footR', chk: 'footR', jlp: 'handL', jmp: 'handR', jhp: 'handR', jlk: 'footR', jmk: 'footL', jhk: 'footR', th: 'handL', sp: 'tongue', dsp: 'footR', su1: 'footL', su2: 'footL', su3: 'footL', su4: 'handR', su5: 'footL', su6: 'footR' },
  glubbok: { lp: 'handL', mp: 'handR', hp: 'handR', lk: 'footL', mk: 'footR', hk: 'footR', clp: 'handL', cmp: 'handR', chp: 'handR', clk: 'footR', cmk: 'footR', chk: 'footR', jlp: 'handL', jmp: 'handR', jhp: 'handR', jlk: 'footR', jmk: 'footR', jhk: 'ball', th: 'handL', sp: 'handR', puddle: 'none', geyser: 'handR', splash: 'handR' },
  rukko: { lp: 'handL', mp: 'handR', hp: 'handR', lk: 'footL', mk: 'footR', hk: 'footR', clp: 'handL', cmp: 'handR', chp: 'handR', clk: 'footL', cmk: 'footR', chk: 'footR', jlp: 'handL', jmp: 'handR', jhp: 'handL', jlk: 'footR', jmk: 'footL', jhk: 'footR', th: 'handL', sp: 'rock', roll: 'ball', su1: 'handL', su2: 'handR', su3: 'handR' },
};

// A blow: s(tart), a(ctive), r(ecovery), dmg. gives: advantage when it was blocked (negative: you can be punished), plus: advantage when it hit,
// push: how far they slide, go: how far you move forward. low / over: only a low / a standing block helps. down: knocks over, up: throws into the air,
// pull: drags them close, air: extra damage against somebody in the air, flat: while this lasts only low attacks hit you, hop: how high you leave the floor, safe: nothing can hit you for so long, w: how heavy it feels (1 to 3)
// ride: moves while it can hit, and stops at the enemy. drop: a thing that is thrown starts so much higher
// Only for super moves: wait: the enemy and the clock stand still for so long, stop: how long both hang after a hit. A wave: starts at from, runs so far every step, is tail long. A thrown stone is a short wave
const blow = (s, a, r, dmg, o = {}) => ({ s, a, r, dmg, stun: a + r + (o.plus ?? 3), stunB: a + r + (o.gives ?? -2), push: o.push ?? (dmg <= 5 ? .028 : .05), go: o.go || 0, w: o.w ?? (dmg > 10 ? 3 : dmg > 5 ? 2 : 1), ...o });
const mv = (seq, o = {}) => ({ seq: Array.isArray(seq) ? seq : [seq], ...o });
const L = { rank: 1 }, M = { rank: 2 }, H = { rank: 3 }, SP = { rank: 4 }, SU = { rank: 5 }, low = { crouch: 1 }, air = { air: 1 }, FLURRY = { stun: 22, stunB: 20, push: .026, go: .22, w: 2, stop: 5, y: [.55, 1.65] };

export const WHO = {
  // the light one: always there first, but no single hit hurts much
  quibbo: {
    name: 'Quibbo', kind: 'Frog', hp: 96, pow: .98, walk: .056, super: ['Frog Frenzy', 'Five quick hits and a flying kick. Block it, then hit back.'], jump: .213, leap: .066, dash: .128, back: .120, wide: .22, tall: 1.84, crouch: 1.22, stats: { speed: 5, power: 2, reach: 4 }, special: [['Tongue Snap', 'Pulls them close. Duck to dodge it.'], ['Moon Hop', 'Kicks everything out of the air. Long landing.']],
    say: ['Ribbit. Means "next" in frog.', 'Too slow. Even for a swamp.', 'I only used one leg. Fine, two.'],
    moves: {
      lp: mv(blow(4, 3, 8, 4, { plus: 4, gives: 1, go: .06 }), L), mp: mv(blow(7, 4, 12, 6, { plus: 4, gives: -3, go: .14, push: .07 }), M), hp: mv(blow(12, 4, 19, 10, { plus: 4, gives: -9, go: .34, push: .10, over: 1, w: 3 }), H),
      lk: mv(blow(5, 3, 9, 4, { plus: 4, gives: -1, go: .05 }), L), mk: mv(blow(8, 4, 13, 7, { plus: 4, gives: -4, go: .12, push: .11 }), M), hk: mv(blow(12, 5, 20, 11, { plus: 4, gives: -10, go: .20, push: .13 }), H),
      clp: mv(blow(4, 3, 8, 3, { plus: 4, gives: 1 }), { ...L, ...low }), cmp: mv(blow(8, 3, 20, 5, { plus: 1, gives: -9, w: 2 }), { ...M, ...low }), chp: mv(blow(9, 6, 25, 10, { up: .19, gives: -16, push: .03, w: 3 }), { ...H, ...low }),
      clk: mv(blow(5, 3, 10, 3, { plus: 3, gives: -2, low: 1 }), { ...L, ...low }), cmk: mv(blow(8, 4, 14, 6, { plus: 3, gives: -5, low: 1, push: .07 }), { ...M, ...low }), chk: mv(blow(12, 5, 22, 9, { down: 1, gives: -13, low: 1, w: 3 }), { ...H, ...low }),
      jlp: mv(blow(5, 16, 4, 3, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmp: mv(blow(7, 10, 6, 6, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhp: mv(blow(10, 8, 8, 9, { stun: 26, stunB: 16, over: 1, push: .07, w: 3 }), { ...H, ...air }),
      jlk: mv(blow(5, 16, 4, 3, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmk: mv(blow(7, 11, 6, 6, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhk: mv(blow(9, 9, 8, 9, { stun: 26, stunB: 16, over: 1, push: .08, w: 3 }), { ...H, ...air }),
      th: mv(blow(6, 3, 24, 10, { grab: 1, go: .10 }), {}),
      sp: mv(blow(18, 5, 25, 7, { pull: 1.15, plus: 6, gives: -12, push: 0, w: 2 }), { ...SP, name: 'Tongue Snap' }),
      dsp: mv(blow(7, 13, 38, 8, { up: .17, gives: -30, hop: .95, safe: 5, air: 6, go: .35, w: 3, push: .06 }), { ...SP, name: 'Moon Hop' }),
      su: mv([blow(34, 3, 4, 4, { ...FLURRY, wait: 26, safe: 35, go: 1.1, act: 'su1' }), ...['su2', 'su3', 'su4', 'su5'].map((act) => blow(4, 3, 4, 4, { ...FLURRY, act })), blow(9, 7, 44, 9, { up: .235, gives: -32, push: .05, go: .3, hop: .8, w: 3, y: [.5, 1.6], act: 'su6' })], { ...SU, name: 'Frog Frenzy' }),
    },
  },
  // the middle: not fast, not slow, but arms as long as he wants
  glubbok: {
    name: 'Glubbok', kind: 'Slime', hp: 100, pow: .83, walk: .043, super: ['Big Splash', 'A wave runs over the whole floor. Jump over it.'], jump: .202, leap: .054, dash: .110, back: .100, wide: .32, tall: 1.86, crouch: .92, stats: { speed: 3, power: 3, reach: 5 }, special: [['Long Arm', 'A punch across half the ring. Jump over it.'], ['Puddle', 'Slides under high attacks. Kick low to hit it.']],
    say: ['Glub.', 'Somebody bring a mop.', 'You are stuck on me now. Really. Sorry.'],
    moves: {
      lp: mv(blow(6, 3, 11, 5, { plus: 4, gives: -1, go: .05 }), L), mp: mv(blow(10, 4, 16, 8, { plus: 4, gives: -4, go: .10, push: .08 }), M), hp: mv(blow(18, 5, 25, 13, { plus: 4, gives: -11, go: .22, push: .11, over: 1 }), H),
      lk: mv(blow(7, 3, 12, 5, { plus: 4, gives: -1, go: .04 }), L), mk: mv(blow(11, 4, 17, 8, { plus: 4, gives: -5, go: .08, push: .11 }), M), hk: mv(blow(18, 5, 25, 13, { plus: 4, gives: -11, go: .14, push: .14 }), H),
      clp: mv(blow(6, 3, 11, 4, { plus: 4, gives: 0 }), { ...L, ...low }), cmp: mv(blow(10, 4, 17, 7, { plus: 4, gives: -4, push: .07 }), { ...M, ...low }), chp: mv(blow(11, 6, 27, 12, { up: .19, gives: -17, push: .03 }), { ...H, ...low }),
      clk: mv(blow(7, 3, 13, 4, { plus: 3, gives: -2, low: 1 }), { ...L, ...low }), cmk: mv(blow(11, 4, 18, 7, { plus: 3, gives: -5, low: 1, push: .07 }), { ...M, ...low }), chk: mv(blow(17, 5, 27, 11, { down: 1, gives: -14, low: 1 }), { ...H, ...low }),
      jlp: mv(blow(6, 15, 4, 4, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmp: mv(blow(8, 10, 6, 7, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhp: mv(blow(11, 8, 8, 11, { stun: 27, stunB: 17, over: 1, push: .08 }), { ...H, ...air }),
      jlk: mv(blow(6, 15, 4, 4, { stun: 18, stunB: 12, over: 1 }), { ...L, ...air }), jmk: mv(blow(8, 10, 6, 7, { stun: 22, stunB: 14, over: 1 }), { ...M, ...air }), jhk: mv(blow(9, 16, 6, 10, { stun: 24, stunB: 16, over: 1, push: .06, w: 3 }), { ...H, ...air }),
      th: mv(blow(7, 3, 25, 13, { grab: 1, go: .08 }), {}),
      sp: mv(blow(25, 5, 32, 10, { down: 1, gives: -14, push: .24, w: 3 }), { ...SP, name: 'Long Arm' }),
      dsp: mv([blow(9, 20, 0, 0, { flat: 1, go: 1.9, none: 1, act: 'puddle' }), blow(6, 6, 32, 12, { up: .19, gives: -24, push: .05, w: 3, act: 'geyser' })], { ...SP, name: 'Puddle' }),
      su: mv(blow(42, 13, 42, 32, { wait: 26, safe: 42, up: .21, gives: -28, push: .06, w: 3, from: 1.35, run: .24, tail: 1, far: 4.4, y: [0, .5], act: 'splash' }), { ...SU, name: 'Big Splash' }),
    },
  },
  // the heavy one: slow, but whatever lands really hurts
  rukko: {
    name: 'Rukko', kind: 'Golem', hp: 110, pow: .88, walk: .031, super: ['Landslide', 'Left, right, then both fists break the floor. Slow, but nothing hits harder. Block it, then hit back.'], jump: .198, leap: .046, dash: .088, back: .078, wide: .36, tall: 1.98, crouch: 1.02, bent: 1.32, stats: { speed: 1, power: 5, reach: 3 }, special: [['Rock Throw', 'Rips a stone out of the floor. It flies through the whole arena. Jump over it.'], ['Boulder Roll', 'Rolls over everything that stands in the way. Jump over it.']],
    say: ['Rukko. Rock. Same thing.', 'I was a wall once. Still am.', 'That tickled. Moss is sensitive.'],
    moves: {
      lp: mv(blow(7, 3, 14, 7, { plus: 4, gives: -1, go: .06, w: 1, push: .035 }), L), mp: mv(blow(12, 4, 22, 12, { plus: 5, gives: -4, go: .12, push: .09, w: 2 }), M), hp: mv(blow(22, 5, 27, 20, { plus: 5, gives: -12, go: .26, push: .13, over: 1, stop: 16 }), H),
      lk: mv(blow(8, 3, 15, 7, { plus: 4, gives: -1, go: .05, w: 1, push: .035 }), L), mk: mv(blow(12, 4, 23, 12, { plus: 5, gives: -5, go: .12, push: .13, w: 2 }), M), hk: mv(blow(22, 5, 28, 20, { plus: 5, gives: -12, go: .20, push: .17, stop: 16 }), H),
      clp: mv(blow(7, 3, 14, 6, { plus: 4, gives: -1, w: 1 }), { ...L, ...low }), cmp: mv(blow(12, 4, 22, 11, { plus: 4, gives: -5, push: .08, w: 2 }), { ...M, ...low }), chp: mv(blow(14, 6, 33, 17, { up: .20, gives: -18, push: .03, stop: 15 }), { ...H, ...low }),
      clk: mv(blow(8, 3, 16, 5, { plus: 3, gives: -2, low: 1 }), { ...L, ...low }), cmk: mv(blow(12, 4, 23, 10, { plus: 4, gives: -5, low: 1, push: .07, w: 2, go: .16 }), { ...M, ...low }), chk: mv(blow(19, 5, 29, 16, { down: 1, gives: -15, low: 1, stop: 15, go: .16 }), { ...H, ...low }),
      jlp: mv(blow(7, 14, 4, 6, { stun: 19, stunB: 12, over: 1, w: 1 }), { ...L, ...air }), jmp: mv(blow(9, 10, 6, 10, { stun: 23, stunB: 14, over: 1, w: 2 }), { ...M, ...air }), jhp: mv(blow(13, 8, 8, 16, { stun: 28, stunB: 18, over: 1, push: .09, stop: 15 }), { ...H, ...air }),
      jlk: mv(blow(7, 14, 4, 6, { stun: 19, stunB: 12, over: 1, w: 1 }), { ...L, ...air }), jmk: mv(blow(9, 10, 6, 10, { stun: 23, stunB: 14, over: 1, w: 2 }), { ...M, ...air }), jhk: mv(blow(11, 14, 6, 15, { stun: 26, stunB: 17, over: 1, push: .07, stop: 15 }), { ...H, ...air }),
      th: mv(blow(8, 3, 27, 18, { grab: 1, go: .08 }), {}),
      sp: mv(blow(34, 30, 20, 13, { down: 1, stunB: 22, push: .14, w: 3, from: .95, run: .175, tail: .62, far: 6, y: [.30, 1.02], drop: .75 }), { ...SP, name: 'Rock Throw' }),
      dsp: mv(blow(22, 30, 26, 15, { down: 1, stunB: 16, push: .16, w: 3, ride: 3.4, far: .82, act: 'roll' }), { ...SP, name: 'Boulder Roll' }),
      su: mv([blow(38, 4, 8, 9, { wait: 28, safe: 39, stun: 36, stunB: 36, push: .02, go: .9, w: 3, stop: 12, y: [.6, 1.5], act: 'su1' }), blow(14, 4, 8, 10, { stun: 46, stunB: 46, push: .015, go: .34, w: 3, stop: 13, y: [.6, 1.5], act: 'su2' }), blow(25, 8, 46, 20, { up: .22, gives: -34, push: .05, go: .34, w: 3, stop: 24, far: 2.25, y: [0, 1.1], act: 'su3' })], { ...SU, name: 'Landslide' }),
    },
  },
};
export const FIGHTERS = Object.keys(WHO);
for (const w in WHO) for (const [id, m] of Object.entries(WHO[w].moves)) { m.id = id; for (const b of m.seq) { b.act ||= id; const [far, lo, hi] = REACH[w]?.[b.act] || [1, .8, 1.4]; b.far ??= far; b.y ||= [lo, hi]; const mid = (b.y[0] + b.y[1]) / 2; b.at = b.at || (mid > 1.28 ? 'head' : mid < .62 ? 'legs' : 'body'); } m.len = m.seq.reduce((n, b) => n + b.s + b.a + b.r, 0); }
export const MOVES = Object.fromEntries(FIGHTERS.map((k) => [k, WHO[k].moves]));
export const NAME = { lp: 'Light punch', mp: 'Medium punch', hp: 'Heavy punch', lk: 'Light kick', mk: 'Medium kick', hk: 'Heavy kick', th: 'Throw' };
