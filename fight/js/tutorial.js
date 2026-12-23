// Learning by doing: every lesson waits until you have really done it.
import { say, touch } from './input.js'; import { NONE } from './sim.js';
const k = (n) => `<kbd>${say(n)}</kbd>`;
// text, n: how often, on(event, fight): counts?, foe(fight, t): what the partner does, full: power bar is full
export const LESSON = [
  { text: () => touch.on ? 'Your left thumb walks. Go forward and back.' : `Walk with <kbd>A</kbd> and <kbd>D</kbd>.`, n: 80, tick: (f) => f.p[0].walk !== 0 },
  { text: () => `${k('lp')} is your quick punch. Hit your partner.`, n: 3, on: (e) => e.k === 'hit' && e.i === 0 && e.w === 1 },
  { text: () => `${k('hp')} and ${k('hk')} are slow but strong.`, n: 2, on: (e) => e.k === 'hit' && e.i === 0 && e.w > 1 },
  { text: () => `Now chain them: ${k('lp')} ${k('lp')} ${k('hp')}, one after the other.`, n: 1, on: (e) => e.k === 'hit' && e.i === 0 && e.combo >= 3 },
  { text: () => `Hold ${k('block')} when a blow comes.`, n: 2, on: (e) => e.k === 'block' && e.i === 0, foe: (f, t) => attack(f, t, 'hp', 0, 1.0) },
  { text: () => `Sweeps go under it. Block and hold ${k('down')}.`, n: 2, on: (e) => e.k === 'block' && e.i === 0, foe: (f, t) => attack(f, t, 'hk', -1, 1.1) },
  { text: () => `Somebody only blocks? Throw them: ${k('th')} up close.`, n: 1, on: (e) => e.k === 'grab' && e.i === 0, foe: () => ({ ...NONE, press: [], block: true }) },
  { text: () => `Hits fill the power bar. A third of it is a special: ${k('sp')}.`, n: 1, full: 60, on: (e) => e.k === 'special' && e.i === 0 && e.cost },
  { text: () => `A full bar is your super: ${k('su')}. Hit with it.`, n: 1, full: 100, on: (e) => e.k === 'hit' && e.i === 0 && e.super },
];
function attack(f, t, b, y, dist) { const p = f.p[1], o = f.p[0], d = Math.abs(p.x - o.x), out = { ...NONE, press: [] }; if (p.st !== 'free' || o.st === 'lie' || o.st === 'rise' || o.st === 'fly') return out; if (d > dist) out.x = p.face; else if (t % 95 === 60) { out.y = y; out.press.push(b); } else if (y && t % 95 > 40) out.y = y; return out; }
export class Tutorial {
  constructor(show, end, good) { this.i = 0; this.c = 0; this.t = 0; this.rest = 40; Object.assign(this, { show, end, good }); }
  get l() { return LESSON[this.i]; }
  foe(f) { return this.l?.foe && this.rest <= 0 ? this.l.foe(f, this.t) : { ...NONE, press: [] }; }
  step(f, ev) {
    const l = this.l; if (!l) return; this.t++; if (this.rest > 0) { if (--this.rest === 0) this.show(l.text(), 0, l.n > 9 ? 0 : l.n); return; } if (l.full) f.p[0].meter = Math.max(f.p[0].meter, f.p[0].st === 'free' ? l.full : 0); const old = this.c; if (l.tick?.(f)) this.c++; if (l.on) for (const e of ev) if (l.on(e, f)) this.c++;
    if (this.c !== old && l.n < 9) this.show(l.text(), this.c, l.n); if (this.c >= l.n) { this.good(); this.i++; this.c = 0; this.rest = 55; this.t = 0; if (!this.l) this.end(); }
  }
}
