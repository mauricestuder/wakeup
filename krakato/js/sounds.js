// Every sound of the fight and the menus, made in code. Order of the numbers: w (how heavy, 1 to 3), then who (0 frog, 1 slime, 2 golem), then the rest.
import { noise, r, tone, voice } from './audio.js';
const maybe = (k) => Math.random() < k;
// a wet bubble
const blub = (f, vol = .2, at = 0, d = .11) => { tone(f, d, { vol, to: f * 2.1, at, a: .01 }); tone(f * 1.5, d * .7, { vol: vol * .4, to: f * 3, at: at + .02, a: .01 }); };
// drops that fall down one after the other
const drops = (n, vol, at = .1, span = .4) => { for (let i = 0; i < n; i++) { const t = at + span * (i + r(0, .8)) / n; tone(r(500, 1100), .05, { vol: vol * r(.5, 1), to: r(1200, 1900), at: t, a: .004 }); } };
// a deep blow. drive makes it heard on small speakers too
const thump = (f, d, vol, at = 0) => tone(f, d, { vol, to: f * .33, at, a: .002, drive: 3 });
const crack = (f, vol, at = 0, d = .035) => noise(d, { f, vol, q: .7, at, a: .001 });
// the voices: the frog croaks, the slime gurgles, the golem grumbles like a mill
const croak = (f, d, vol, o = {}) => voice(f, d, { vol, rough: 44, deep: .85, form: [[520, 1], [1250, .8], [2500, .4]], ...o });
const glorp = (f, d, vol, o = {}) => { voice(f, d, { vol, rough: 13, deep: .6, form: [[320, 1], [760, .7], [1500, .2]], move: 1.7, ...o }); blub(f * r(1.1, 1.5), vol * .35, (o.at || 0) + d * .3); };
const growl = (f, d, vol, o = {}) => { voice(f, d, { vol, rough: 27, deep: 1, form: [[210, 1], [480, .75], [980, .3]], ...o }); noise(d * .9, { f: 340, to: 210, vol: vol * .30, q: 1.6, at: o.at || 0, a: .04 }); };
// stone on stone: grinding, falling pebbles, something that breaks
const grind = (d, vol, at = 0) => { noise(d, { f: 420, to: 260, vol, q: 2.2, at, a: d * .2 }); for (let i = 0; i < d * 26; i++) crack(r(500, 1500), vol * r(.25, .7), at + i / 26 + r(0, .025), .022); };
const pebbles = (n, vol, at = .05, span = .35) => { for (let i = 0; i < n; i++) crack(r(1300, 3200) * (1 - i / n * .3), vol * r(.5, 1) * (1 - i / n * .6), at + span * (i + r(0, .7)) / n, .016); };
const smash = (k, at = 0) => { crack(1500, .55 * k, at, .06); crack(720, .5 * k, at + .015, .08); thump(92, .26, .6 * k, at); pebbles(7, .16 * k, at + .06, .45); };
// what lies under their feet: canvas over wood, or stone
const floor = (stone, k, at = 0) => { if (stone) { crack(2400, .20 * k, at, .03); thump(150, .10, .34 * k, at); noise(.16, { f: 900, to: 400, vol: .10 * k, q: .8, at }); } else { thump(105, .22, .50 * k, at); noise(.14, { f: 240, vol: .42 * k, type: 'lowpass', at }); tone(62, .3, { vol: .22 * k, to: 48, at: at + .03 }); } };

export const sfx = {
  // ---- menus: pencil, brush, paper ----
  move() { noise(.05, { f: r(2900, 3500), vol: .16, q: 1.6 }); noise(.04, { f: 2300, vol: .13, q: 2, at: .035 }); }, pick() { noise(.22, { f: 900, to: 2600, vol: .13, q: .8, a: .05 }); tone(294, .12, { type: 'triangle', vol: .13 }); tone(440, .2, { type: 'triangle', vol: .13, at: .07, wet: .2 }); }, back() { noise(.13, { f: 2200, to: 900, vol: .14, q: 1, a: .02 }); tone(220, .1, { type: 'triangle', vol: .11, to: 165 }); }, wipe() { noise(.5, { f: 700, to: 2400, vol: .18, q: .7, a: .12 }); noise(.4, { f: 2600, to: 1100, vol: .08, q: 1, at: .1, a: .1 }); },
  place(temple) { if (temple) for (const [f, v] of [[196, .16], [294, .07], [466, .04]]) tone(f, 1.2, { vol: v, wet: .4, a: .004 }); else for (const [f, v] of [[830, .09], [1245, .05], [2100, .03]]) tone(f, .7, { vol: v, wet: .25, a: .002 }); }, level(n) { for (let i = 0; i <= n; i++) { thump(130 - i * 14, .12, .34, i * .09); crack(1400, .12, i * .09); } }, start() { thump(80, .4, .5); noise(.45, { f: 500, to: 2600, vol: .2, q: .7, a: .1 }); tone(147, .5, { type: 'sawtooth', vol: .10, to: 294, cut: 1600, wet: .3 }); }, stamp() { thump(120, .16, .5); crack(1200, .2); noise(.2, { f: 2600, vol: .05, at: .03 }); },

  // ---- voices ----
  effort(w, who) { if (who === 2) { growl([0, r(88, 98), r(76, 86), r(62, 70)][w], [0, .13, .22, .38][w], [0, .24, .32, .42][w], { to: [0, 104, 96, 78][w] }); if (w > 2) grind(.2, .12, .04); } else if (who) glorp([0, r(110, 130), r(92, 108), r(72, 84)][w], [0, .13, .2, .36][w], [0, .20, .26, .34][w], { to: [0, 150, 135, 130][w] }); else croak([0, r(300, 350), r(250, 290), r(190, 220)][w], [0, .09, .14, .30][w], [0, .16, .22, .30][w], { to: [0, 400, 350, 330][w], deep: w > 2 ? .85 : .45 }); },
  hurt(w, who) { if (who === 2) { growl([0, 118, 104, 90][w] * r(.93, 1.07), [0, .15, .26, .46][w], [0, .24, .32, .40][w], { to: [0, 84, 62, 44][w] }); pebbles(w * 2, .10, .06, .3); } else if (who) glorp([0, 170, 150, 130][w] * r(.93, 1.07), [0, .16, .26, .46][w], [0, .22, .28, .36][w], { to: [0, 110, 80, 52][w], move: .55 }); else croak([0, 460, 430, 400][w] * r(.93, 1.07), [0, .12, .2, .38][w], [0, .18, .24, .32][w], { mid: [0, 500, 480, 460][w], to: [0, 300, 230, 150][w], deep: .55 }); },
  // out of breath: the last sound before lying down
  faint(who) { if (who === 2) { growl(96, 1.2, .38, { to: 30, wet: .3 }); grind(.9, .12, .2); for (let i = 0; i < 5; i++) { thump(120 - i * 9, .12, .3 - i * .04, .5 + i * .19); crack(r(700, 1300), .22 - i * .03, .5 + i * .19); } } else if (who) { glorp(150, 1.1, .34, { to: 38, move: .4, rough: 8, wet: .3 }); for (let i = 0; i < 7; i++) blub(r(70, 200) * (1 - i * .07), .12, .3 + i * .13); } else { croak(430, .95, .32, { mid: 470, to: 95, deep: .7, wet: .3 }); croak(110, .22, .2, { to: 80, at: 1.15 }); } },
  // one after the other, in the menu and after a win
  greet(who, at = 0) { [sfx.ribbit, sfx.glub, sfx.rumble][who](at); }, rumble(at = 0) { growl(74, .24, .34, { to: 88, at }); growl(82, .40, .40, { to: 56, at: at + .28, wet: .15 }); grind(.3, .10, at + .1); },
  // both fists on his own chest
  chest(at = 0) { thump(108, .16, .5, at); crack(900, .24, at); }, ribbit(at = 0) { croak(190, .11, .26, { to: 230, at }); croak(250, .17, .32, { to: 380, at: at + .15, wet: .15 }); }, glub(at = 0) { glorp(85, .2, .30, { to: 120, at }); glorp(120, .22, .30, { to: 80, at: at + .24, move: .6, wet: .15 }); },

  // ---- swings and hits ----
  // a fist is short and sharp, a leg sweeps longer, slime also stretches like rubber
  whoosh(w, who, leg) { if (who === 2) { const d = [0, .12, .18, .30][w], v = [0, .42, .60, .85][w]; noise(d, { f: 330 - w * 30, to: 1200 - w * 170, vol: v, q: 1, a: d * .45 }); if (w > 1) { noise(d * .9, { f: 620, to: 190, vol: v * .55, q: .9, at: d * .7, a: .02 }); grind(d * .7, .05 * w); } return; } const slime = who === 1, d = [0, .09, .13, .21][w] * (leg ? 1.35 : 1), v = [0, .40, .56, .78][w]; noise(d, { f: (leg ? 420 : 760) - w * 60, to: (leg ? 1500 : 2300) - w * 280, vol: v, q: 1.1, a: d * .4 }); if (leg || w > 2) noise(d * .8, { f: 1300, to: 420, vol: v * .5, q: 1, at: d * .75, a: .02 }); if (slime) tone(r(120, 150), d * 1.3, { type: 'triangle', vol: .05 + .03 * w, to: r(260, 340), a: .02, cut: 900 }); },
  hit(w, who, leg) {
    const slime = who === 1;
    const k = [0, .62, .95, 1.35][w], p = r(.92, 1.08);
    crack((leg ? 1500 : 2300) * p, .42 * k); thump((leg ? 125 : 165) * p, leg ? .20 : .13, .60 * k); noise(leg ? .13 : .08, { f: (leg ? 480 : 850) * p, to: leg ? 220 : 420, vol: .55 * k, q: .8 });
    if (slime) { noise(.16, { f: 420 * p, to: 1300, vol: .40 * k, q: 3, a: .02 }); blub(r(150, 210), .18 * k, .03); if (w > 1) { blub(r(100, 140), .16 * k, .09); drops(w * 2, .06 * k); } } else if (who === 2) { crack(1250 * p, .34 * k, .006, .05); crack(640 * p, .30 * k, .02, .06); pebbles(w * 3, .12 * k); } else { crack(3300 * p, .22 * k, .008, .02); if (w > 1) noise(.10, { f: 1700, to: 800, vol: .16 * k, at: .03, q: 1 }); }
    if (w > 2) { thump(74, .5, .6, .01); noise(.35, { f: 800, to: 180, vol: .22, wet: .5, at: .02 }); }
  },
  // hit in the middle of your own attack
  counter() { crack(3800, .34, 0, .05); for (const [f, v] of [[1175, .11], [1760, .07], [2640, .03]]) tone(f, .5, { vol: v, a: .002, wet: .35 }); },
  // every further hit of a combo is one note higher
  combo(n) { const f = 392 * 2 ** ([0, 3, 5, 7, 10, 12, 15][Math.max(0, Math.min(6, n - 2))] / 12); tone(f, .16, { type: 'triangle', vol: .13, at: .04, wet: .2 }); tone(f * 2, .09, { vol: .05, at: .04 }); },
  // paper tears: the health bar
  rip() { for (let i = 0; i < 9; i++) noise(.022, { f: r(2200, 4200), vol: r(.10, .22), q: .9, at: .05 + i * .021 + r(0, .008) }); },
  block(w, who) { const k = [0, .8, 1, 1.25][w]; if (who === 2) { crack(820, .42 * k, 0, .06); thump(130, .12, .46 * k); pebbles(3, .08 * k); } else if (who) { noise(.13, { f: 300, to: 620, vol: .5 * k, q: 2 }); thump(120, .10, .34 * k); blub(140, .1 * k, .03); } else { crack(1100, .36 * k, 0, .045); thump(190, .09, .40 * k); crack(700, .2 * k, .03, .05); } if (w > 1) noise(.14, { f: 300, vol: .32, type: 'lowpass' }); },

  // ---- throw ----
  grab(who) { const slime = who === 1; noise(.12, { f: 1300, to: 500, vol: .40, q: .8 }); thump(140, .09, .3); if (slime) noise(.16, { f: 400, to: 900, vol: .3, q: 3, at: .02 }); else noise(.07, { f: 2400, vol: .16, at: .05 }); }, tech() { tone(700, .10, { type: 'triangle', vol: .22, to: 500 }); crack(1800, .4); thump(160, .1, .3); },
  lift(who) { tone(200, .34, { type: 'triangle', vol: .12, to: 640, a: .05 }); noise(.32, { f: 400, to: 1500, vol: .16, q: 1.4, a: .12 }); sfx.effort(2, who); }, fling(who) { noise(.24, { f: 2000, to: 380, vol: .50, q: 1.1, a: .04 }); tone(620, .24, { type: 'triangle', vol: .10, to: 170 }); sfx.effort(3, who); },
  slam(who, stone) { const slime = who === 1; floor(stone, 1.5); if (who === 2) smash(.8, .02); thump(60, .6, .7); noise(.4, { f: 900, to: 140, vol: .26, wet: .6 }); if (slime) { noise(.3, { f: 500, to: 1500, vol: .4, q: 2 }); drops(8, .08, .08, .6); } },

  // ---- feet and floor ----
  step(who, stone) { if (who === 2) { thump(r(84, 94), .13, .30); crack(r(480, 620), .13, .01, .04); if (stone) crack(1800, .07); if (maybe(.4)) pebbles(2, .05, .06, .12); } else if (who) { noise(.09, { f: r(260, 340), to: r(600, 760), vol: .22, q: 3, a: .02 }); if (maybe(.5)) blub(r(110, 160), .05, .03, .07); } else { crack(r(700, 900), .12, 0, .025); tone(r(120, 145), .05, { vol: .16, to: 70 }); if (stone) crack(2600, .05); } },
  jump(who) { if (who === 2) { growl(84, .12, .22, { to: 110 }); noise(.16, { f: 300, to: 800, vol: .22, a: .03 }); thump(96, .12, .3); } else if (who) { noise(.14, { f: 300, to: 1100, vol: .26, q: 3, a: .03 }); blub(110, .2); } else { tone(210, .15, { type: 'triangle', vol: .16, to: 560, a: .01 }); noise(.13, { f: 500, to: 1300, vol: .16, a: .03 }); if (maybe(.4)) croak(330, .08, .12, { to: 460, deep: .3 }); } }, land(who, stone) { floor(stone, who === 2 ? 1.1 : .55); if (who === 2) { thump(74, .22, .4); pebbles(4, .08); } else if (who) { noise(.12, { f: 700, to: 300, vol: .24, q: 2 }); blub(100, .12, .02); } }, dash(who, stone) { const slime = who === 1; if (who === 2) { grind(.18, .14); thump(90, .16, .3, .1); } noise(.18, { f: 1300, to: 420, vol: .30, q: .9, a: .02 }); crack(stone ? 2400 : 900, .14); if (slime) blub(130, .10, .04); }, crouch(who) { if (who === 2) grind(.14, .10); else if (who) blub(90, .10); else noise(.07, { f: 900, to: 500, vol: .10, a: .02 }); },
  fall(who, stone) { floor(stone, 1.05); if (who === 2) { floor(stone, .8, .03); smash(.5, .02); thump(66, .4, .5); } else if (who) { noise(.25, { f: 500, to: 200, vol: .36, q: 1.2 }); blub(130, .18, .08); blub(190, .12, .17); drops(4, .06, .12); } else { floor(stone, .4, .17); noise(.12, { f: 600, vol: .14, at: .02 }); } }, rise(who) { if (who === 2) { grind(.36, .14); growl(70, .3, .2, { to: 92, at: .1 }); } else if (who) { for (let i = 0; i < 4; i++) blub(80 + i * 26, .10, i * .07); } else noise(.2, { f: 500, to: 1300, vol: .14, a: .1 }); },
  rope() { tone(150, .34, { type: 'triangle', vol: .24, to: 95 }); tone(226, .26, { type: 'triangle', vol: .12, to: 150 }); noise(.05, { f: 1900, vol: .14 }); }, wall() { floor(true, .8); noise(.22, { f: 1700, to: 700, vol: .10, at: .05 }); },

  // ---- specials ----
  tongue() { noise(.17, { f: 500, to: 3000, vol: .42, q: 1.6, a: .04 }); tone(260, .18, { type: 'triangle', vol: .20, to: 980 }); crack(3400, .22, .15); }, snap() { crack(2700, .5); noise(.12, { f: 700, to: 1700, vol: .34, q: 3 }); tone(900, .18, { type: 'triangle', vol: .18, to: 240 }); }, slurp() { noise(.2, { f: 1900, to: 480, vol: .24, q: 3, a: .06 }); tone(560, .17, { type: 'triangle', vol: .11, to: 190 }); blub(260, .08, .16, .06); },
  hop() { tone(150, .1, { type: 'triangle', vol: .24, to: 300 }); for (let i = 0; i < 3; i++) tone(240 + i * 90, .10, { type: 'triangle', vol: .16 - i * .03, to: 420 + i * 120, at: .06 + i * .065 }); noise(.3, { f: 500, to: 1900, vol: .24, a: .1 }); croak(260, .24, .24, { to: 480, at: .03 }); }, flip() { noise(.13, { f: 700, to: 1900, vol: .30, q: 1.2, a: .05 }); noise(.1, { f: 1600, to: 600, vol: .16, q: 1.2, at: .09, a: .02 }); },
  // the arm is pulled back like rubber, flies and snaps back
  arm() { for (let i = 0; i < 5; i++) tone(70 + i * 16, .09, { type: 'sawtooth', vol: .13, to: 92 + i * 18, cut: 900, at: i * .07 }); blub(90, .18, .05); glorp(78, .32, .24, { to: 120 }); }, stretch() { noise(.26, { f: 380, to: 1900, vol: .50, q: 1.1, a: .06 }); tone(110, .24, { type: 'sawtooth', vol: .16, to: 420, cut: 1500 }); }, twang() { for (let i = 0; i < 4; i++) tone(260 - i * 36, .07, { type: 'triangle', vol: .18 - i * .035, to: 190 - i * 30, at: i * .06 }); blub(150, .10, .22); },
  puddle() { noise(.34, { f: 900, to: 220, vol: .40, q: 1.6 }); for (let i = 0; i < 7; i++) blub(r(80, 190), .15, i * .05); }, geyser() { noise(.42, { f: 300, to: 2100, vol: .50, a: .06, wet: .3 }); thump(90, .3, .5); blub(100, .26); blub(170, .2, .08); drops(7, .08, .2, .6); glorp(90, .34, .3, { to: 170, at: .04 }); },

  // the golem: tears a stone out of the floor, throws it, it breaks; rolls up, rolls, runs into the wall; and the floor breaks under both fists
  tear(stone) { grind(.34, .20); thump(70, .3, .4); crack(1100, .4, .3, .07); crack(stone ? 2300 : 700, .34, .33, .05); pebbles(6, .13, .36, .35); growl(76, .36, .28, { to: 104, at: .1 }); },
  heave() { noise(.34, { f: 260, to: 1100, vol: .65, q: 1, a: .12 }); noise(.5, { f: 700, to: 240, vol: .28, q: 1.4, at: .2, a: .05 }); growl(92, .3, .40, { to: 70 }); }, smash(k = 1) { smash(k); },
  curl() { grind(.3, .20); thump(100, .14, .3, .06); thump(88, .14, .34, .17); growl(68, .3, .24, { to: 96, at: .04 }); }, rolling(stone) { thump(r(60, 74), .16, .34); noise(.15, { f: stone ? 420 : 240, vol: .30, q: 1.1, a: .04 }); crack(r(500, 1100), .14, r(0, .06)); }, bump(stone) { floor(stone, 1.4); smash(1); growl(110, .2, .26, { to: 60, at: .08 }); },
  quake(stone) { floor(stone, 2); smash(1.3); thump(42, 1.1, 1); noise(.9, { f: 700, to: 70, vol: .55, wet: .5 }); for (let i = 0; i < 9; i++) crack(r(500, 1500), .30 - i * .022, .08 + i * .06 + r(0, .03), .05); pebbles(12, .12, .3, .8); },
  // a nail goes in deeper and deeper. i: 0, 1, 2
  nail(i, stone) { floor(stone, 1.6 + i * .3); thump(62 - i * 8, .7, 1); crack(1900 - i * 300, .5, 0, .06); smash(.7 + i * .3, .02); tone([196, 165, 131][i], .5, { type: 'triangle', vol: .16, to: [180, 150, 98][i], wet: .4 }); noise(.5, { f: 900, to: 90, vol: .35, wet: .5 }); },

  // ---- super moves: the bar is full, the start, the wave ----
  star(all) { (all ? [523, 659, 784, 1047] : [784, 1047]).forEach((f, i) => tone(f, all ? .4 : .2, { type: 'triangle', vol: .12, at: i * .07, wet: .3 })); },
  full() { [392, 523, 659].forEach((f, i) => tone(f, .22, { type: 'triangle', vol: .13, at: i * .06, wet: .3 })); noise(.25, { f: 1200, to: 3600, vol: .08, a: .1 }); },
  super(who) { const slime = who === 1; thump(52, .7, .8); crack(2600, .4, 0, .05); noise(.45, { f: 400, to: 3200, vol: .30, q: .8, a: .2, wet: .3 }); for (const [f, at] of [[147, 0], [220, .05], [294, .10], [440, .15]]) tone(f, .55, { type: 'sawtooth', vol: .07, to: f * 1.5, cut: 2200, wet: .3, at, a: .02 }); if (slime) { glorp(60, .5, .42, { to: 150, at: .05 }); for (let i = 0; i < 6; i++) blub(70 + i * 24, .16, .05 + i * .06); } else if (who === 2) { growl(58, .62, .5, { to: 92, at: .04, wet: .2 }); grind(.6, .16, .05); } else { croak(240, .12, .3, { to: 330, at: .04 }); croak(300, .34, .42, { mid: 420, to: 460, at: .17, wet: .2 }); } },
  wave(stone) { floor(stone, 1.7); thump(48, .9, .8); noise(.75, { f: 260, to: 1700, vol: .60, q: .9, a: .08, wet: .4 }); noise(.6, { f: 1900, to: 500, vol: .26, q: 1.2, at: .16, a: .1 }); blub(80, .3); blub(130, .24, .07); drops(12, .09, .15, .7); },

  // ---- the big finish ----
  // everything holds its breath before the last kick
  charge() { noise(.75, { f: 180, to: 2600, vol: .34, q: 1.2, a: .6, wet: .3 }); tone(70, .8, { type: 'sawtooth', vol: .12, to: 280, cut: 1400, a: .5 }); for (let i = 0; i < 7; i++) thump(90 + i * 9, .07, .12 + i * .05, i * .1); croak(150, .55, .30, { to: 330, at: .15, wet: .3 }); },
  boom(stone) { floor(stone, 2); thump(44, 1.2, 1); crack(2200, .55, 0, .06); noise(.8, { f: 1400, to: 90, vol: .45, wet: .6 }); for (let i = 0; i < 6; i++) crack(r(600, 1500), .14, .12 + i * .07 + r(0, .04)); },
  pop() { blub(240, .30); noise(.06, { f: 1500, vol: .3, q: 1.5 }); tone(330, .12, { type: 'triangle', vol: .16, to: 900, at: .02 }); drops(5, .07, .05, .3); },
  squeak(k = 0) { glorp(260 + k * 60, .16, .24, { to: 420 + k * 60 }); glorp(330 + k * 60, .14, .2, { to: 250, at: .19 }); }, bonk() { tone(330, .16, { type: 'triangle', vol: .32, to: 180 }); crack(1300, .3); tone(660, .3, { vol: .10, to: 520, wet: .2 }); blub(170, .24, .03); drops(4, .06); },
  gulp() { noise(.14, { f: 1400, to: 260, vol: .45, q: 2 }); tone(330, .22, { vol: .34, to: 70, drive: 2 }); blub(80, .34, .16); blub(60, .28, .30); glorp(80, .3, .28, { to: 55, at: .34 }); }, swell(n) { const f = 110 * 1.32 ** n; tone(f, .30, { type: 'sawtooth', vol: .14, to: f * 1.7, cut: 1500, a: .06 }); tone(f * 2.02, .28, { type: 'triangle', vol: .14, to: f * 3.2, a: .05 }); noise(.28, { f: 350, to: 900 + n * 250, vol: .34, q: 2.5, a: .08 }); blub(70 + n * 18, .24, .1); },
  strain() { for (let i = 0; i < 9; i++) tone(300 + i * 26, .05, { type: 'sawtooth', vol: .05 + i * .008, to: 350 + i * 30, cut: 1800, at: i * .062 }); noise(.6, { f: 700, to: 2600, vol: .22, q: 2, a: .5 }); },
  // somebody hits the glass of the screen: a wet slap, and the glass cracks
  splat() { thump(58, .7, 1); noise(.10, { f: 900, to: 300, vol: .9, q: .7 }); noise(.34, { f: 1700, to: 260, vol: .5, q: 1.4, at: .03 }); blub(110, .34, .04); blub(170, .24, .12); drops(10, .10, .06, .5); }, glass() { crack(4200, .6, 0, .05); for (let i = 0; i < 9; i++) crack(r(3200, 6800), r(.12, .3), .02 + i * r(.02, .05), .03); for (const f of [3520, 4699, 5588, 7040]) tone(f, .5, { vol: .035, a: .002, at: r(0, .12), wet: .5 }); },
  // stone slides down the glass
  scrape(k = 0) { noise(.30, { f: 2700 + k * 220, to: 1900 + k * 160, vol: .20, q: 7, a: .05 }); tone(1500 + k * 120, .26, { type: 'sawtooth', vol: .015, to: 1180 + k * 90, a: .05 }); grind(.2, .08); pebbles(2, .06, .12, .15); },
  // the air goes out of the fist like out of a balloon
  deflate(d) { for (let i = 0; i < 12; i++) tone(520 - i * 26 + (i % 2) * 90, d / 12 + .02, { type: 'sawtooth', vol: .07, to: 420 - i * 24 + (i % 3) * 60, cut: 1700, at: i * d / 12 }); noise(d, { f: 1500, to: 420, vol: .30, q: 1.6, a: .03 }); glorp(120, .24, .24, { to: 80, at: d - .1 }); },
  // into the middle of the moon
  moon() { thump(40, 1.5, 1); thump(66, .6, .7, .04); crack(1500, .5, 0, .08); noise(1.1, { f: 900, to: 70, vol: .45, wet: .7 }); for (const [f, at] of [[196, .02], [147, .10], [98, .2]]) tone(f, 1.2, { type: 'triangle', vol: .14, to: f * .8, at, wet: .6 }); for (let i = 0; i < 7; i++) crack(r(500, 1300), .10, .15 + i * .09); },
  // up there it is almost silent: air, a small far away scream, a chime
  space(d) { noise(d, { f: 160, vol: .20, type: 'lowpass', a: .3 }); for (const [f, at] of [[1175, .1], [1568, .5], [1319, .95], [1760, 1.4]]) if (at < d) tone(f, .9, { vol: .05, at, a: .02, wet: .7 }); }, by() { noise(.55, { f: 300, to: 2600, vol: .5, q: 1.1, a: .3 }); noise(.4, { f: 2200, to: 300, vol: .32, q: 1, at: .4 }); croak(360, .5, .30, { mid: 560, to: 300, deep: .5, at: .12, wet: .4 }); },
  whistle(d) { tone(1900, d, { type: 'triangle', vol: .15, to: 420, a: .1, wet: .2 }); tone(1910, d, { vol: .08, to: 425, a: .1 }); noise(d, { f: 2600, to: 700, vol: .14, q: 3, a: d * .7 }); },

  // ---- the fight itself ----
  bell(n = 1) { for (let i = 0; i < n; i++) for (const [f, v] of [[830, .16], [1245, .09], [2100, .06], [2900, .03]]) tone(f, 1.1, { vol: v, at: i * .24, wet: .3, a: .002 }); },
  // the big bronze bell of the temple
  gong() { for (const [f, v, d] of [[98, .34, 3.4], [147, .13, 2.6], [233, .10, 2.0], [311, .05, 1.4], [523, .03, .8]]) tone(f, d, { vol: v, wet: .5, a: .004 }); noise(.05, { f: 700, vol: .12, q: 1 }); },
  // drums before the round, a stab when it starts
  round(last) { const n = last ? 10 : 6; for (let i = 0; i < n; i++) { const v = .10 + .26 * i / n; thump(i % 2 ? 96 : 110, .14, v, i * .085); noise(.04, { f: 1500, vol: v * .4, at: i * .085 }); } thump(70, .5, .5, n * .085 + .03); crack(1400, .2, n * .085 + .03); }, fight() { for (const f of [147, 220, 294, 440]) tone(f, .34, { type: 'sawtooth', vol: .075, cut: 2600, wet: .3, a: .01 }); thump(86, .3, .5); noise(.3, { f: 4200, vol: .07, wet: .3 }); },
  tick(late) { crack(late ? 3000 : 2300, late ? .26 : .18, 0, .03); tone(late ? 1320 : 880, .05, { type: 'triangle', vol: late ? .14 : .08 }); if (late) crack(1700, .16, .5, .03); }, heart() { thump(72, .13, .34); thump(60, .17, .26, .19); },
  ko(stone) { thump(58, 1.3, .9); tone(50, 1.4, { vol: .5, to: 25, wet: .4 }); crack(2600, .5, 0, .07); noise(.9, { f: 1100, to: 110, vol: .24, wet: .6 }); for (const f of [110, 165, 233]) tone(f, 1.1, { type: 'sawtooth', vol: .06, to: f * .5, cut: 1300, wet: .5, at: .03 }); if (stone) tone(98, 2, { vol: .12, wet: .5 }); }, brush() { noise(.24, { f: 1100, to: 2300, vol: .20, q: .8, a: .04 }); },
  perfect() { [587, 740, 880, 1175, 1480].forEach((f, i) => tone(f, .5, { type: 'triangle', vol: .12, at: i * .07, wet: .4 })); }, win() { [294, 370, 440, 587].forEach((f, i) => { tone(f, .4, { type: 'triangle', vol: .15, at: i * .1, wet: .4 }); tone(f, .16, { type: 'sawtooth', vol: .04, at: i * .1, cut: 1800 }); thump(100, .1, .16, i * .1); }); for (const f of [294, 440, 587, 740]) tone(f, .9, { type: 'triangle', vol: .07, at: .44, wet: .5 }); }, lose() { [294, 277, 220].forEach((f, i) => tone(f, .4, { type: 'triangle', vol: .14, at: i * .17, wet: .4 })); tone(147, .9, { type: 'triangle', vol: .14, to: 110, at: .52, wet: .4 }); },
};
