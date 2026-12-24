// All numbers of the fight. Times are steps, 60 a second. Lengths are metres.
export const RULE = { hp: 100, round: 60, wins: 2, wall: 5.2, start: 1.15, push: .385, stale: .88, gravity: .0125, jump: .205, buffer: 8, meterStart: 33, special: 33, gain: 1.5, gainHurt: .8, gainBlock: .5, chip: .1, scale: .86, scaleMin: .35, juggle: 3, walkBack: .8, dash: 17, dashV: .105, backV: .1, lie: 34, rise: 24, techThrow: 9 };
export const LEVEL = ['Easy', 'Normal', 'Hard'];

// What a motion does. reach: how far it hits, y: from which to which height, at: where the other one feels it (head, body, legs), limb: what hits (test/moves.cjs compares it with the real pose)
export const ACT = {
  jab: { reach: 1.0, y: [1.35, 1.62], at: 'head', limb: 'handL' }, cross: { reach: 1.08, y: [1.3, 1.62], at: 'head', limb: 'handR' }, hook: { reach: .84, y: [1.36, 1.62], at: 'head', limb: 'handL' }, hookr: { reach: .9, y: [1.36, 1.62], at: 'head', limb: 'handR' },
  upper: { reach: .74, y: [.9, 2.1], at: 'head', limb: 'handR' }, body: { reach: .98, y: [.85, 1.2], at: 'body', limb: 'handR' }, elbow: { reach: .72, y: [1.3, 1.65], at: 'head', limb: 'foreR' }, hammer: { reach: .86, y: [.9, 1.75], at: 'head', limb: 'handR' }, chop: { reach: .95, y: [1.25, 1.6], at: 'head', limb: 'handL' },
  palm: { reach: .98, y: [1.0, 1.4], at: 'body', limb: 'handR' }, reverse: { reach: 1.1, y: [.95, 1.35], at: 'body', limb: 'handR' }, backfist: { reach: 1.0, y: [1.35, 1.65], at: 'head', limb: 'handR' }, clothes: { reach: .95, y: [1.2, 1.65], at: 'head', limb: 'foreR' }, headbutt: { reach: .62, y: [1.3, 1.7], at: 'head', limb: 'head' }, shoulder: { reach: .56, y: [.8, 1.5], at: 'body', limb: 'armL' },
  front: { reach: 1.2, y: [.85, 1.25], at: 'body', limb: 'footR' }, side: { reach: 1.18, y: [.9, 1.3], at: 'body', limb: 'footL' }, round: { reach: 1.12, y: [1.25, 1.75], at: 'head', limb: 'footR' }, middle: { reach: 1.1, y: [.9, 1.25], at: 'body', limb: 'footR' }, lowkick: { reach: 1.0, y: [.25, .65], at: 'legs', limb: 'footR' }, knee: { reach: .66, y: [.8, 1.25], at: 'body', limb: 'shinR' },
  axe: { reach: .98, y: [.9, 1.8], at: 'head', limb: 'footR' }, spin: { reach: 1.2, y: [1.2, 1.7], at: 'head', limb: 'footL' }, flyknee: { reach: .72, y: [.9, 1.6], at: 'body', limb: 'shinR' },
  cjab: { reach: .98, y: [.8, 1.1], at: 'body', limb: 'handL' }, ckick: { reach: 1.05, y: [.05, .4], at: 'legs', limb: 'footL' }, sweep: { reach: 1.2, y: [0, .35], at: 'legs', limb: 'footR' }, stomp: { reach: .8, y: [0, .5], at: 'legs', limb: 'footR' },
  jpunch: { reach: .85, y: [.7, 1.4], at: 'head', limb: 'handR' }, jkick: { reach: 1.0, y: [.4, 1.1], at: 'head', limb: 'footR' }, grab: { reach: .82, y: [.8, 1.5], at: 'body', limb: 'handL' }, compass: { reach: 1.12, y: [1.1, 1.65], at: 'head', limb: 'footL' }, cartw: { reach: .98, y: [.9, 1.85], at: 'head', limb: 'footR' }, heli: { reach: 1.0, y: [.85, 1.45], at: 'body', limb: 'footR' }, hay: { reach: 1.06, y: [1.25, 1.62], at: 'head', limb: 'handR' }, dbl: { reach: .9, y: [.9, 1.75], at: 'head', limb: 'handR' }, dpalm: { reach: 1.08, y: [1.0, 1.4], at: 'body', limb: 'handL' }, crescent: { reach: 1.04, y: [1.2, 1.7], at: 'head', limb: 'footR' }, slap: { reach: 1.02, y: [1.35, 1.65], at: 'head', limb: 'handR' }, guard: { reach: 0, y: [0, 0], at: 'body' }, power: { reach: 0, y: [0, 0], at: 'body' },
};

// A blow: act, s(tart), a(ctive), r(ecovery), dmg, hit: how long the other one is helpless, gives: advantage after a block (negative: you can be punished),
// push, go: how far you move forward. low / over: only a low / a standing block helps. down: knocks over, up: throws into the air, arm: hits do not stop you, safe: nothing can hit you
const blow = (act, s, a, r, dmg, o = {}) => ({ act, s, a, r, dmg, stun: a + r + (o.plus ?? 3), stunB: a + r + (o.gives ?? -2), push: o.push ?? .05, go: o.go || 0, w: o.w ?? (dmg > 7 ? 2 : 1), ...o });
export const mv = (seq, o = {}) => ({ seq: Array.isArray(seq) ? seq : [seq], ...o });
const L = { chain: 'light' }, H = { chain: 'heavy' };
export const NORMAL = {
  lp: mv(blow('jab', 5, 3, 9, 4, { plus: 5, gives: 0, go: .06 }), L), hp: mv(blow('cross', 11, 4, 17, 10, { plus: 4, gives: -6, push: .085, go: .16 }), H),
  lk: mv(blow('lowkick', 8, 3, 13, 5, { plus: 3, gives: -2, go: .06 }), L), hk: mv(blow('round', 15, 4, 21, 13, { plus: 5, gives: -8, push: .11, go: .15 }), H),
  clp: mv(blow('cjab', 5, 3, 9, 3, { plus: 5, gives: 1 }), { ...L, low: 1 }), chp: mv(blow('upper', 7, 5, 27, 11, { up: .2, gives: -18, push: .03 }), { ...H, low: 1 }),
  clk: mv(blow('ckick', 7, 3, 14, 3, { plus: 3, gives: -2, low: 1 }), { ...L, low: 1 }), chk: mv(blow('sweep', 13, 4, 24, 9, { down: 1, gives: -12, low: 1, w: 2 }), { ...H, low: 1 }),
  jp: mv(blow('jpunch', 6, 14, 6, 7, { stun: 24, stunB: 15, over: 1 }), { air: 1 }), jk: mv(blow('jkick', 8, 12, 6, 9, { stun: 26, stunB: 16, over: 1, push: .07 }), { air: 1 }),
  th: mv(blow('grab', 6, 3, 24, 13, { grab: 1 }), {}),
};
const SP = { cost: 33, chain: 'special' }, SU = { cost: 100, chain: 'super', super: 1 };

// The people. walk: speed, hp: health, pow: how hard they hit, moves: what is different from NORMAL.
// sp: Space, su: hold Space, and four more to learn: fhp / fhk: forward + heavy, dsp: down + Space, bsp: back + Space
export const WHO = {
  nico: {
    name: 'Nico', style: 'Boxer', stance: 'boxer', hp: 103, pow: 1.07, walk: .047, place: 'yard', color: '#e0392f', size: 1.77,
    say: ['Anyone can throw a punch. I throw them all day.', 'Tell your friends. Actually, send them.', 'Same time tomorrow?'],
    moves: {
      hp: mv(blow('cross', 10, 4, 17, 10, { plus: 4, gives: -5, push: .08, go: .2 }), H), lk: mv(blow('body', 8, 3, 13, 6, { plus: 4, gives: -2, go: .1 }), L), hk: mv(blow('hook', 13, 4, 20, 13, { plus: 7, gives: -6, push: .08, go: .28 }), H),
      sp: mv([blow('body', 9, 3, 5, 7, { go: .45, plus: 12, gives: 6, push: .03 }), blow('hook', 6, 3, 6, 7, { go: .2, plus: 12, gives: 6, push: .03 }), blow('cross', 8, 4, 24, 10, { go: .2, down: 1, gives: -9, push: .12, w: 2 })], { ...SP, name: 'Three-Piece' }),
      su: mv([blow('jab', 6, 3, 3, 4, { go: .5, plus: 16, gives: 9, push: .02 }), blow('body', 5, 3, 3, 5, { go: .15, plus: 16, gives: 9, push: .02 }), blow('hook', 5, 3, 3, 5, { go: .15, plus: 16, gives: 9, push: .02 }), blow('cross', 5, 3, 3, 5, { go: .15, plus: 20, gives: 9, push: .02 }), blow('upper', 12, 5, 34, 17, { go: .2, up: .24, gives: -20, w: 3 })], { ...SU, name: 'Final Bell' }),
      fhp: mv(blow('hammer', 18, 4, 18, 11, { over: 1, plus: 4, gives: -5, go: .25 }), { ...H, name: 'Overhand', learn: 1 }), fhk: mv(blow('shoulder', 14, 5, 20, 11, { arm: 1, down: 1, gives: -7, go: .6, w: 2 }), { ...H, name: 'Shoulder Check', learn: 2 }),
      dsp: mv(blow('upper', 5, 6, 34, 16, { up: .23, gives: -24, safe: 8, go: .15, w: 3 }), { ...SP, name: 'Skyscraper', learn: 3 }), bsp: mv([blow('guard', 4, 20, 14, 0, { counter: 20 }), blow('cross', 5, 4, 22, 18, { down: 1, go: .3, push: .14, w: 3 })], { ...SP, name: 'Slip Counter', learn: 4 }),
    },
  },
  yara: {
    name: 'Yara', style: 'Kickboxer', stance: 'thai', hp: 97, pow: 1.03, walk: .054, place: 'market', color: '#22b3a3', size: 1.74,
    say: ['My legs are longer than your patience.', 'You blinked.', 'The market closes at two. You closed at one.'],
    moves: {
      hk: mv(blow('round', 13, 4, 21, 13, { plus: 5, gives: -7, push: .1, go: .2 }), H), lk: mv(blow('lowkick', 7, 3, 12, 5, { plus: 4, gives: -1, go: .08 }), L), hp: mv(blow('elbow', 9, 3, 17, 9, { plus: 5, gives: -4, go: .3 }), H), chp: mv(blow('knee', 7, 5, 25, 10, { up: .19, gives: -16, go: .25 }), { ...H, low: 1 }),
      sp: mv(blow('flyknee', 13, 8, 18, 17, { go: 1.15, hop: .1, down: 1, gives: -8, push: .1, w: 3 }), { ...SP, name: 'Flying Knee' }),
      su: mv([blow('lowkick', 7, 3, 4, 5, { go: .5, plus: 16, gives: 9, push: .02 }), blow('middle', 7, 3, 5, 6, { go: .2, plus: 16, gives: 9, push: .02 }), blow('round', 8, 3, 6, 7, { go: .2, plus: 20, gives: 9, push: .02 }), blow('elbow', 6, 3, 5, 5, { go: .3, plus: 20, gives: 9, push: .02 }), blow('spin', 13, 4, 30, 14, { go: .25, down: 1, gives: -18, push: .16, w: 3 })], { ...SU, name: 'Eight Limbs' }),
      fhp: mv(blow('front', 12, 4, 18, 9, { plus: 3, gives: -4, push: .16, go: .2 }), { ...H, name: 'Push Kick', learn: 1 }), fhk: mv(blow('axe', 19, 4, 18, 12, { over: 1, plus: 5, gives: -4, go: .3 }), { ...H, name: 'Axe Kick', learn: 2 }),
      dsp: mv([blow('lowkick', 8, 3, 6, 6, { low: 1, go: .3, plus: 14, gives: 5, push: .02 }), blow('spin', 12, 4, 25, 12, { down: 1, gives: -12, go: .25, push: .13, w: 3 })], { ...SP, name: 'Low Tide', learn: 3 }), bsp: mv([blow('guard', 4, 20, 14, 0, { counter: 20 }), blow('elbow', 5, 4, 20, 17, { down: 1, go: .4, w: 3 })], { ...SP, name: 'Clinch Counter', learn: 4 }),
    },
  },
  bruno: {
    name: 'Bruno', style: 'Wrestler', stance: 'wrestler', hp: 110, pow: .96, walk: .036, place: 'harbour', color: '#4f86d9', size: 1.97,
    say: ['I load ships for a living. You are light cargo.', 'Mind the edge.', 'Lunch break is over.'],
    moves: {
      lp: mv(blow('jab', 6, 3, 10, 5, { plus: 5, gives: 0, go: .06 }), L), hp: mv(blow('clothes', 15, 5, 22, 13, { arm: 1, down: 1, gives: -8, go: .4, w: 2 }), H), lk: mv(blow('stomp', 9, 3, 14, 6, { plus: 3, gives: -3, low: 1, go: .1 }), L), hk: mv(blow('front', 17, 4, 23, 14, { plus: 4, gives: -8, push: .16, go: .25 }), H),
      th: mv(blow('grab', 6, 4, 26, 18, { grab: 'slam', go: .12, long: .12 }), {}), chp: mv(blow('upper', 9, 5, 28, 13, { up: .19, gives: -18 }), { ...H, low: 1 }),
      sp: mv(blow('grab', 13, 5, 32, 26, { grab: 'slam', go: .7, arm: 1, long: .1, w: 3 }), { ...SP, name: 'Cargo Drop' }),
      su: mv(blow('grab', 8, 6, 38, 46, { grab: 'slam', go: .9, safe: 10, long: .2, w: 3 }), { ...SU, name: 'Harbour Crane' }),
      fhp: mv(blow('headbutt', 14, 4, 18, 12, { plus: 6, gives: -4, go: .45, w: 2 }), { ...H, name: 'Headbutt', learn: 1 }), fhk: mv(blow('shoulder', 18, 7, 24, 14, { arm: 1, down: 1, gives: -9, go: 1.1, w: 2 }), { ...H, name: 'Forklift', learn: 2 }),
      dsp: mv(blow('hammer', 20, 5, 24, 18, { over: 1, arm: 1, down: 1, gives: -8, go: .3, w: 3 }), { ...SP, name: 'Anchor', learn: 3 }), bsp: mv([blow('guard', 4, 22, 16, 0, { counter: 22 }), blow('grab', 4, 5, 30, 24, { grab: 'slam', go: .4, long: .3, w: 3 })], { ...SP, name: 'Got You', learn: 4 }),
    },
  },
  kenji: {
    name: 'Kenji', style: 'Karate', stance: 'karate', hp: 92, pow: .95, walk: .046, place: 'metro', color: '#e8e4d8', size: 1.86,
    say: ['One clean strike. I am patient.', 'The train is late. You were early.', 'Again. Slower. Watch my hips.'],
    moves: {
      lp: mv(blow('chop', 5, 3, 9, 4, { plus: 5, gives: 1, go: .08 }), L), hp: mv(blow('reverse', 11, 3, 17, 12, { plus: 4, gives: -5, push: .09, go: .3 }), H), hk: mv(blow('side', 14, 4, 20, 13, { plus: 4, gives: -6, push: .13, go: .25 }), H),
      sp: mv(blow('reverse', 14, 5, 24, 16, { go: 1.15, down: 1, gives: -11, push: .13, w: 3 }), { ...SP, name: 'Arrow Step' }),
      su: mv([blow('chop', 8, 3, 6, 8, { go: .8, plus: 18, gives: 9, push: .02 }), blow('side', 9, 4, 8, 10, { go: .1, plus: 24, gives: 9, push: .03 }), blow('reverse', 20, 5, 32, 23, { go: .6, down: 1, gives: -18, push: .2, w: 3 })], { ...SU, name: 'Last Train Home' }),
      fhp: mv(blow('backfist', 12, 4, 17, 10, { plus: 5, gives: -4, go: .35 }), { ...H, name: 'Backfist', learn: 1 }), fhk: mv(blow('axe', 19, 4, 18, 12, { over: 1, plus: 5, gives: -4, go: .3 }), { ...H, name: 'Falling Axe', learn: 2 }),
      dsp: mv(blow('spin', 14, 5, 24, 17, { go: .6, down: 1, gives: -9, push: .14, w: 3 }), { ...SP, name: 'Turning Wheel', learn: 3 }), bsp: mv([blow('guard', 3, 26, 12, 0, { counter: 26 }), blow('reverse', 5, 4, 20, 21, { down: 1, go: .5, push: .15, w: 3 })], { ...SP, name: 'Still Water', learn: 4 }),
    },
  },
  zoe: {
    name: 'Zoe', style: 'Capoeira', stance: 'capoeira', hp: 100, pow: 1.02, walk: .053, place: 'roof', color: '#ffc23a', size: 1.75,
    say: ['It is a dance. You are the floor.', 'You were looking at my hands, right?', 'Listen to the music next time.'],
    moves: {
      lp: mv(blow('jab', 5, 3, 9, 4, { plus: 5, gives: 0, go: .08 }), L), hp: mv(blow('elbow', 9, 3, 17, 9, { plus: 5, gives: -4, go: .32 }), H), lk: mv(blow('front', 8, 3, 13, 5, { plus: 3, gives: -2, push: .05, w: 1 }), L), hk: mv(blow('spin', 15, 4, 20, 13, { plus: 5, gives: -7, push: .11, go: .25 }), H),
      chp: mv(blow('cartw', 9, 6, 26, 11, { up: .19, gives: -17, go: .15 }), { ...H, low: 1 }), chk: mv(blow('sweep', 11, 5, 22, 9, { down: 1, gives: -11, low: 1, go: .2, w: 2 }), { ...H, low: 1 }),
      sp: mv(blow('compass', 12, 5, 24, 17, { go: .55, down: 1, gives: -10, push: .14, w: 3 }), { ...SP, name: 'Half Moon' }),
      su: mv([blow('sweep', 8, 3, 6, 6, { go: .6, plus: 18, gives: 9, push: .02, low: 1 }), blow('spin', 11, 3, 6, 7, { go: .2, plus: 20, gives: 9, push: .02 }), blow('compass', 12, 3, 8, 8, { go: .3, plus: 24, gives: 9, push: .02 }), blow('cartw', 14, 6, 32, 18, { go: .5, down: 1, gives: -18, push: .16, w: 3 })], { ...SU, name: 'Carnival' }),
      fhp: mv(blow('headbutt', 14, 4, 18, 11, { plus: 6, gives: -4, go: .55, w: 2 }), { ...H, name: 'Head First', learn: 1 }), fhk: mv(blow('cartw', 18, 6, 18, 12, { over: 1, plus: 5, gives: -4, go: .5 }), { ...H, name: 'Cartwheel', learn: 2 }),
      dsp: mv([blow('heli', 14, 18, 4, 9, { go: .35, plus: 14, gives: 4, push: .02 }), blow('compass', 13, 4, 26, 12, { down: 1, gives: -12, go: .2, push: .13, w: 3 })], { ...SP, name: 'Helicopter', learn: 3 }), bsp: mv([blow('guard', 4, 22, 14, 0, { counter: 22 }), blow('spin', 7, 4, 20, 19, { down: 1, go: .4, push: .14, w: 3 })], { ...SP, name: 'Bad Idea', learn: 4 }),
    },
  },
  viktor: {
    name: 'Viktor', style: 'Brawler', stance: 'brawl', hp: 100, pow: .94, walk: .04, place: 'park', color: '#c23b3b', size: 1.87,
    say: ['No style. No rules. No dentist.', 'You hit like the rain.', 'Go home. It is wet out here.'],
    moves: {
      hp: mv(blow('hookr', 13, 4, 20, 12, { plus: 4, gives: -7, push: .09, go: .24 }), H), lk: mv(blow('knee', 8, 3, 13, 6, { plus: 4, gives: -2, go: .22 }), L), hk: mv(blow('dbl', 19, 4, 24, 14, { arm: 1, plus: 6, gives: -8, push: .1, go: .3 }), H),
      sp: mv(blow('hay', 20, 5, 26, 21, { arm: 1, go: .7, down: 1, gives: -11, push: .17, w: 3 }), { ...SP, name: 'Goodnight' }),
      su: mv([blow('headbutt', 9, 3, 6, 9, { go: .8, plus: 18, gives: 9, push: .02, arm: 1 }), blow('hook', 8, 3, 6, 7, { go: .15, plus: 18, gives: 9, push: .02 }), blow('hookr', 9, 3, 7, 8, { go: .15, plus: 22, gives: 9, push: .02 }), blow('hay', 20, 5, 34, 20, { go: .3, down: 1, gives: -18, push: .2, w: 3 })], { ...SU, name: 'Closing Time' }),
      fhp: mv(blow('headbutt', 13, 4, 18, 12, { plus: 6, gives: -4, go: .45, w: 2 }), { ...H, name: 'Nose First', learn: 1 }), fhk: mv(blow('stomp', 15, 4, 18, 11, { low: 1, plus: 8, gives: -6, go: .3, w: 2 }), { ...H, name: 'Toe Breaker', learn: 2 }),
      dsp: mv([blow('shoulder', 12, 5, 6, 9, { arm: 1, go: .9, plus: 16, gives: 4, push: .03 }), blow('upper', 9, 5, 30, 14, { up: .22, gives: -20, go: .2, w: 3 })], { ...SP, name: 'Second Gear', learn: 3 }), bsp: mv([blow('guard', 4, 20, 14, 0, { counter: 20 }), blow('dbl', 7, 4, 22, 20, { down: 1, go: .4, w: 3 })], { ...SP, name: 'Try Me', learn: 4 }),
    },
  },
  mei: {
    name: 'Mei', style: 'Kung Fu', stance: 'kungfu', hp: 98, pow: 1.03, walk: .05, place: 'site', color: '#ff6a4a', size: 1.76, links: 4,
    say: ['Count with me. You will get to seven.', 'Seven. As I said.', 'Drink water. Stretch. Never come back.'],
    moves: {
      lp: mv(blow('chop', 5, 3, 8, 4, { plus: 6, gives: 1, go: .1 }), L), hp: mv(blow('palm', 10, 4, 17, 10, { plus: 4, gives: -5, push: .09, go: .25 }), H), lk: mv(blow('ckick', 7, 3, 13, 4, { plus: 4, gives: -2, low: 1, go: .06 }), L), hk: mv(blow('crescent', 14, 4, 20, 12, { plus: 5, gives: -6, push: .09, go: .3 }), H),
      sp: mv([blow('palm', 9, 3, 5, 5, { go: .5, plus: 14, gives: 6, push: .02 }), blow('chop', 6, 3, 5, 5, { go: .15, plus: 14, gives: 6, push: .02 }), blow('dpalm', 9, 4, 24, 11, { go: .3, down: 1, gives: -9, push: .17, w: 3 })], { ...SP, name: 'Three Doors' }),
      su: mv([blow('chop', 6, 3, 3, 4, { go: .6, plus: 16, gives: 9, push: .02 }), blow('palm', 6, 3, 3, 4, { go: .15, plus: 16, gives: 9, push: .02 }), blow('elbow', 6, 3, 4, 5, { go: .25, plus: 18, gives: 9, push: .02 }), blow('crescent', 9, 3, 5, 6, { go: .1, plus: 20, gives: 9, push: .02 }), blow('spin', 10, 3, 6, 7, { go: .2, plus: 24, gives: 9, push: .02 }), blow('dpalm', 14, 5, 32, 15, { go: .5, down: 1, gives: -18, push: .24, w: 3 })], { ...SU, name: 'Seven Bridges' }),
      fhp: mv(blow('backfist', 12, 4, 16, 9, { plus: 6, gives: -3, go: .35 }), { ...H, name: 'Turning Leaf', learn: 1 }), fhk: mv(blow('axe', 18, 4, 18, 11, { over: 1, plus: 5, gives: -4, go: .35 }), { ...H, name: 'Falling Branch', learn: 2 }),
      dsp: mv(blow('spin', 12, 7, 20, 17, { go: 1.0, hop: .1, down: 1, gives: -9, push: .13, w: 3 }), { ...SP, name: 'Butterfly', learn: 3 }), bsp: mv([blow('guard', 3, 24, 12, 0, { counter: 24 }), blow('dpalm', 5, 4, 20, 18, { down: 1, go: .4, push: .2, w: 3 })], { ...SP, name: 'Open Hand', learn: 4 }),
    },
  },
  mayor: {
    name: 'The Mayor', style: 'Everything', stance: 'mayor', hp: 99, pow: .93, walk: .043, place: 'tower', color: '#d9b45a', size: 1.83,
    say: ['I own this street. And the next one.', 'Motion carried.', 'Somebody show our guest the stairs.'],
    moves: {
      hp: mv(blow('slap', 10, 4, 17, 10, { plus: 6, gives: -5, push: .08, go: .25 }), H), lk: mv(blow('knee', 8, 3, 13, 5, { plus: 4, gives: -2, go: .2 }), L), hk: mv(blow('side', 14, 4, 20, 13, { plus: 4, gives: -6, push: .14, go: .28 }), H),
      sp: mv(blow('dpalm', 14, 5, 22, 17, { arm: 1, go: .95, down: 1, gives: -10, push: .2, w: 3 }), { ...SP, name: 'Eviction' }),
      su: mv([blow('slap', 8, 3, 7, 8, { go: .8, plus: 20, gives: 9, push: .02 }), blow('knee', 8, 3, 5, 7, { go: .3, plus: 20, gives: 9, push: .02 }), blow('elbow', 7, 3, 6, 8, { go: .2, plus: 22, gives: 9, push: .02 }), blow('spin', 13, 4, 32, 20, { go: .3, down: 1, gives: -18, push: .18, w: 3 })], { ...SU, name: 'Second Term' }),
      fhp: mv(blow('hammer', 18, 4, 18, 11, { over: 1, plus: 5, gives: -5, go: .3 }), { ...H, name: 'Veto', learn: 1 }), fhk: mv(blow('shoulder', 14, 5, 20, 11, { arm: 1, down: 1, gives: -7, go: .7, w: 2 }), { ...H, name: 'Bulldozer', learn: 2 }),
      dsp: mv(blow('flyknee', 12, 8, 18, 17, { go: 1.1, hop: .1, down: 1, gives: -8, push: .1, w: 3 }), { ...SP, name: 'High Office', learn: 3 }), bsp: mv([blow('guard', 4, 22, 16, 0, { counter: 22 }), blow('grab', 4, 5, 30, 22, { grab: 'slam', go: .4, long: .3, w: 3 })], { ...SP, name: 'No Comment', learn: 4 }),
    },
  },
};
export const FIGHTERS = Object.keys(WHO);
export const CMD = ['lp', 'hp', 'lk', 'hk', 'clp', 'chp', 'clk', 'chk', 'jp', 'jk', 'th', 'sp', 'su', 'fhp', 'fhk', 'dsp', 'bsp'];
const all = {}; for (const k in WHO) { all[k] = { ...NORMAL, ...WHO[k].moves }; for (const c in all[k]) { const m = all[k][c]; m.id = c; m.len = m.seq.reduce((n, b) => n + b.s + b.a + b.r, 0); } }
// moves are shared between people, so each one gets its own copy
export const MOVES = Object.fromEntries(FIGHTERS.map((k) => [k, Object.fromEntries(Object.entries(all[k]).map(([c, m]) => [c, { ...m, id: c }]))]));
export const LEARN = (k) => Object.values(MOVES[k]).filter((m) => m.learn).sort((a, b) => a.learn - b.learn);
