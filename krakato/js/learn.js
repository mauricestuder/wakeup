// What the adaptive enemy knows about the player. It counts what somebody does in which situation, and which of its own attacks work against them.
// Old things fade, so whoever changes their style is learned anew. The data is plain numbers, kept in the browser, one set for each fighter the player takes.
import { WHO } from './data.js';
const kind = (id, b) => (id === 'th' || id === 'sp' || id === 'dsp' || id === 'su' ? id : id[0] === 'j' ? 'air' : b?.low ? 'low' : b?.w > 2 ? 'hard' : 'high');
// how fast old things fade, and after how much of one situation it is sure
const FADE = .94, SURE = 5;
export const fresh = () => ({ n: 0, on: {}, own: {}, def: { block: 0, open: 0 } });
export class Learner {
  // i: which fighter the computer is. d: what it already knows
  constructor(i, d) { this.i = i; this.d = d?.on && d.own && d.def ? d : fresh(); this.back = -99; this.held = -99; }
  // near, middle or far, and whether the player has just got up or has just blocked: people like to do the same thing there
  where(f) { const d = Math.abs(f.p[0].x - f.p[1].x); return f.t - this.back < 30 ? 'up' : f.t - this.held < 30 ? 'held' : d < 1.6 ? 'near' : d < 2.6 ? 'mid' : 'far'; }
  // once for every step
  see(f) {
    const me = f.p[this.i], you = f.p[1 - this.i], D = this.d; if (this.f !== f || f.t < this.t) { this.f = f; this.back = this.held = -99; this.try = null; } this.t = f.t;
    for (const e of f.ev) {
      if (e.i === you.i && (e.k === 'move' || e.k === 'jump')) { const k = e.k === 'jump' ? 'jump' : kind(e.id, you.M[e.id].seq[0]); if (k !== 'air') { const o = (D.on[this.spot || 'mid'] ||= {}); for (const q in o) o[q] *= FADE; o[k] = (o[k] || 0) + 1; D.n++; } }
      if (e.k === 'move' && e.i === me.i) { this.score(0); this.try = { id: e.id, got: 0 }; }
      if (e.k === 'hit') { if (e.i === me.i) { if (this.try) this.try.got += e.dmg; if (e.combo === 1 && e.act !== 'throw') { D.def.open = D.def.open * .96 + 1; D.def.block *= .96; } } else if (this.try) this.try.got -= e.dmg * .8; }
      if (e.k === 'block' && e.i === you.i) { D.def.block = D.def.block * .96 + 1; D.def.open *= .96; }
    }
    if (you.st === 'lie' || you.st === 'rise') this.back = f.t; if (you.st === 'blocked') this.held = f.t; this.spot = this.where(f);
    if (this.try && me.st === 'free' && you.st === 'free') this.score();
  }
  // was the last attack a good idea?
  score() { const q = this.try; if (!q) return; this.try = null; const o = (this.d.own[q.id] ||= [0, 0]); o[0] = o[0] * .93 + 1; o[1] = o[1] * .93 + q.got; }
  // how much better or worse than usual this attack of its own works: .35 to 2.4
  worth(id) { const o = this.d.own[id]; if (!o || o[0] < 1.5) return 1; const v = (o[1] / o[0]) / 7, k = Math.min(1, o[0] / 5); return Math.max(.35, Math.min(2.4, 1 + v * .9 * k - .18 * k)); }
  // what they will probably do now: [kind, how sure 0 to 1]
  guess() { const o = this.d.on[this.spot]; if (!o) return ['', 0]; let s = 0, b = ''; for (const k in o) { s += o[k]; if (!b || o[k] > o[b]) b = k; } return [b, o[b] / s * Math.min(1, s / SURE)]; }
  // how much they like something in this situation, 0 to 1
  likes(k) { const o = this.d.on[this.spot]; if (!o) return 0; let s = 0; for (const q in o) s += o[q]; return (o[k] || 0) / s * Math.min(1, s / SURE); }
  // how well it knows the player, 0 to 1. After about three rounds it reads the rhythm better too
  old() { return Math.min(1, this.d.n / 90); }
  // how often they block, 0 to 1, .5 if nobody knows
  blocks() { const { block: b, open: o } = this.d.def; return (b + 1.5) / (b + o + 3); }
  // the clearest habit in one sentence, or nothing
  tell(who) {
    if (this.d.n < 8) return ''; const all = {}; let s = 0; for (const o of Object.values(this.d.on)) for (const k in o) { all[k] = (all[k] || 0) + o[k]; s += o[k]; } const [k, v] = Object.entries(all).sort((a, b) => b[1] - a[1])[0] || ['', 0], [a, b] = WHO[who].special.map((q) => q[0]);
    if (this.blocks() > .68) return 'you block a lot'; if (v / s < .34) return ''; return { jump: 'you jump a lot', low: 'you like low attacks', high: 'you like quick punches and kicks', hard: 'you like heavy hits', th: 'you throw a lot', sp: `you use ${a} a lot`, dsp: `you use ${b} a lot`, su: 'you save up for your super' }[k];
  }
}
