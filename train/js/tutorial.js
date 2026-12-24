// The tutorial: you learn by doing. A few words, the button to press, and an arrow that shows where. S.tut is the step you are at.
import { S } from './state.js';
import { ladderX, centre } from './train.js';
import { inp } from './input.js';
import { DIG } from './data.js';
import { sfx } from './audio.js';

const $ = (q) => document.querySelector(q), KEY = { walk: ['A D', '← →'], up: ['W', '↑'], down: ['S', '↓'], jump: ['Space', 'Jump'], use: ['E', 'Use'], hit: ['F', 'Hit'], brake: ['Q', 'Brake'] }, BTN = { jump: '#jump', use: '#use', hit: '#hitb', brake: '#brake' };
const STATION = 7;
export class Tutor {
  constructor(G) {
    this.G = G; this.i = S.tut; Object.assign(S.seen, { raid: 1, station: 1, hooks: 1 }); $('#tut').hidden = false; $('#tutskip').onclick = () => { sfx.ui(); G.tutSkip(); };
    const lad = ladderX(1), T = G.train, P = G.player;
    this.steps = [
      { a: () => { S.fire = Math.min(S.fire, 45); this.n = S.stats.coal; }, s: () => ['Shovel coal', 'use', [DIG, 2.9, .5]], ok: () => S.stats.coal >= this.n + 3 },
      { s: () => ['The Dusk is behind you. Stay fast!', '', null, '#line'], ok: () => this.t > 4.5 },
      { s: () => (Math.abs(P.x - lad) < .8 || P.on === 'climb' ? ['Climb up', 'up', [lad, 4.6, 0]] : ['Walk to the ladder', 'walk', [lad, 3.4, 0]]), ok: () => P.on === 'train' && P.y > 3 },
      { s: () => { const h = G.hooks().filter((p) => !p.got && p.s - S.D > P.x - 1).sort((a, b) => a.s - b.s)[0]; if (!h) G.addHooks(S.D + 40, 3); return ['Jump for the coal', 'jump', h && [h.s - S.D, 7.5, 0], '', 4]; }, ok: () => G.hooks().some((p) => p.got) },
      { a: () => { this.n = S.stats.foes; }, s: () => { const f = G.life.foes.find((q) => q.st !== 'dead'); if (!f) { G.life.raid({ foes: ['raider'], by: 'car' }); const c = G.life.cars[0]; if (c) c.x = Math.max(c.x, T.tail - 16); } const on = f && !f.car; return on ? ['Hit the raider', 'hit', [f.x, f.y + 2.3, f.z], '', f.y] : ['A raider is coming!', '', f && [f.x, f.y + 2.3, f.z]]; }, ok: () => S.stats.foes > this.n },
      { a: () => { const u = S.train[1]; u.hp = Math.min(u.hp, 34); S.mats.wood = Math.max(S.mats.wood, 3); }, s: () => (G.near?.word === 'Repair' ? ['Hold to repair', 'use', [centre(1), 3.4, 0]] : ['Go to the broken wagon', 'walk', [centre(1), 3.4, 0], '', 1]), ok: () => S.train[1].hp >= 85 },
      { a: () => { S.fire = Math.max(S.fire, 97); }, s: () => ['Too hot! Hold the brake', 'brake', null, '#fire'], ok: () => S.fire < 64 },
      { a: () => G.settle(), s: () => { const g = T.gate(P.x), far = G.sEnd - S.D; if (G.held) return ['Shovel to go faster', 'use', [DIG, 2.9, .5]]; return G.canLeave() ? ['Get off', 'down', [g.x, 3.4, .5], '', 1] : [far > 110 && S.fire < 55 ? 'Keep the fire up' : 'A station is coming', '', far > 110 && S.fire < 55 ? [DIG, 2.9, .5] : [g.x, 3.4, .5], '', 1]; }, ok: () => P.on === 'ground' || G.leaving },
      { a: () => { this.n = Object.keys(S.got).length; }, s: () => { const l = G.loot().filter((p) => p.s - S.D > P.x - 2).sort((a, b) => a.s - b.s)[0]; return [G.near?.word === 'Open' ? 'Hold to open' : 'Run over the loot', G.near?.word === 'Open' ? 'use' : 'walk', l && [l.s - S.D, 1.7, l.z]]; }, ok: () => P.on !== 'ground' || G.leaving || Object.keys(S.got).length >= this.n + 4 || P.x < T.tail + 12 },
      { s: () => { const g = T.gate(P.x + 1); return ['Get back on', 'up', [g.x, 2.6, 1.5]]; }, ok: () => P.on !== 'ground' },
      { a: () => sfx.chest(), s: () => ['Well done! Never let the fire go out.', '', null], ok: () => this.t > 4.5 },
    ];
    this.start();
  }
  // the station waits until you know enough to stop there
  get hold() { const d = this.G.sEnd - S.D; return this.i < STATION && d > 0 && d < 260; }
  start() { this.t = 0; S.tut = this.i; this.steps[this.i].a?.(); $('#tut i').style.width = this.i / (this.steps.length - 1) * 100 + '%'; }
  step(dt) {
    const G = this.G, P = G.player, q = this.steps[this.i]; this.t += dt; S.gap = Math.max(S.gap, 200); S.hp = Math.max(S.hp, 40); if (this.i !== 6) S.fire = Math.max(S.fire, 30); if (S.coal < 6) S.coal = 12;
    if (this.i > 0 && this.i < STATION) for (const u of S.train) u.fire = 0;
    if (q.ok()) { if (this.i === this.steps.length - 1) { G.tutEnd(); return; } sfx.take(); this.i++; if (this.i === 8 && P.on !== 'ground') this.i = 10; this.start(); return; }
    let [text, key, at, el, y] = q.s(); const low = y !== undefined && y < 3, high = y > 3, up = P.on === 'climb' ? low : P.y > 3;
    if (P.on !== 'ground' && (low && up || high && !up)) { const x = ladderX(G.train.gate(P.x).i), near = Math.abs(P.x - x) < 1.2 || P.on === 'climb'; text = near ? (up ? 'Climb down' : 'Climb up') : text; key = near ? (up ? 'down' : 'up') : 'walk'; at = [x, up ? 6.2 : 3.4, 0]; }
    this.show(text, key, at, el);
  }
  show(text, key, at, el) {
    const k = text + key + inp.touch; if (k !== this.k) { this.k = k; $('#tut span').textContent = text; const b = $('#tut kbd'); b.hidden = !key; b.textContent = key ? KEY[key][+inp.touch] : ''; document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach')); if (el) $(el).classList.add('teach'); if (BTN[key]) $(BTN[key]).classList.add('teach'); const s = $('#stick'); s.className = inp.touch && ['walk', 'up', 'down'].includes(key) ? key : ''; }
    const a = $('#arrow'); a.hidden = !at && !el; if (el) { const r = $(el).getBoundingClientRect(); a.className = 'up'; a.style.transform = `translate(${Math.round(r.left + (el === '#line' ? 30 : r.width * .8))}px, ${Math.round(r.bottom)}px)`; return; } if (!at) return; let [x, y] = this.G.screen(...at); const m = 34, W = innerWidth, side = x < m ? 'left' : x > W - m ? 'right' : ''; a.className = side; a.style.transform = `translate(${Math.round(Math.min(W - m, Math.max(m, x)))}px, ${Math.round(Math.max(70, Math.min(innerHeight - 40, y)))}px)`;
  }
  end() { $('#tut').hidden = $('#arrow').hidden = true; $('#stick').className = ''; document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach')); S.tut = null; }
}
