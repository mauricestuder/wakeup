// Missions: every track comes with a job. If you do it, you get paid at the next station. If not, nothing happens.
import { TRACKS, WORLDS, UNITS, LANES } from './data.js';
import { S, lvl, has, wear, give, stat } from './state.js';
import { makeLeg, hash } from './route.js';
import { centre, lift } from './train.js';
import { made, rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { rng } from './noise.js';
import { sfx } from './audio.js';

// text: on the card of the track (n is filled in). go: said when the leg starts. bad: said when it goes wrong
export const MISSIONS = {
  doctor: { name: 'The doctor', text: 'Bring a doctor to the next station. Her wagon must not break.', go: 'The doctor sits in the {u}. Do not let it break!', bad: 'The wagon of the doctor is broken. She gets off at the next stop.' },
  dynamite: { name: 'Dynamite', text: 'Carry dynamite. If its wagon burns for 6 seconds, it blows up!', go: 'There is dynamite in the {u}. No fire there!', bad: 'The dynamite blew up!' },
  express: { name: 'Express letter', text: 'Be at the next station in {n}.', go: 'Hurry! The letter must be there in {n}.', bad: 'Too late. The letter is old news now.' },
  fighter: { name: 'Clean the line', text: 'Beat {n} attackers on the way.', go: 'Beat {n} attackers before the next station.', bad: 'Too many of them got away.' },
  whole: { name: 'Good as new', text: 'Arrive without a single damaged wagon.', go: 'No wagon may be damaged when you arrive. Repair in time!', bad: 'A wagon was damaged when you arrived.' },
  sacks: { name: 'Coal hunter', text: 'Grab {n} sacks of coal over the track.', go: 'Grab {n} sacks of coal over the track.', bad: 'Not enough sacks.' },
  healthy: { name: 'The bet', text: 'Never drop below half of your health.', go: 'Somebody bets that you drop below half of your health. Show them!', bad: 'Below half of your health. The bet is lost.' },
  nobrake: { name: 'No brakes', text: 'Do not touch the brake before the station.', go: 'Do not touch the brake before the station!', bad: 'You used the brake. The mission is over.' },
};
export const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const fill = (t, m) => t.replace('{n}', m.k === 'express' ? clock(m.n) : m.n).replace('{u}', m.u || 'last wagon');
export const missionText = (m) => fill(MISSIONS[m.k].text, m);
// the job of a track. The same track always has the same job. On the way to a Haven there is none: somebody big waits there
export function offer(seed, world, leg, track, sides = 0) {
  const w = WORLDS[world]; if (leg >= w.legs - 1 || (world === 0 && leg === 0)) return null;
  const L = makeLeg(seed, world, leg, track, sides), r = rng(hash(seed, 'job', world, leg, track, sides)), foes = L.events.reduce((a, e) => a + (e.t === 'raid' ? e.foes.length : 0), 0), sacks = L.events.reduce((a, e) => a + (e.t === 'hooks' ? e.n : 0), 0), bump = L.events.some((e) => e.t === 'block');
  const K = ['doctor', 'dynamite', 'express', 'whole', 'healthy', ...(foes > 2 ? ['fighter'] : []), ...(sacks > 4 ? ['sacks'] : []), ...(world !== 1 && !bump ? ['nobrake'] : [])];
  const k = K[(r() * K.length) | 0], n = { express: Math.round(L.len / (world === 1 ? 10.6 : 11.8) / 5) * 5, fighter: Math.max(2, Math.round(foes * .7)), sacks: Math.ceil(sacks * .55) }[k] || 0, lv = world * 5 + leg;
  const more = { iron: { iron: 8 + lv, gears: 2 }, wood: { wood: 10 + lv, gears: 2 } }[TRACKS[track].more], win = more || [{ gold: 1 + world, gears: 3 }, { iron: 8 + lv, gears: 3 }, { coal: 10, gears: 4 }, { wood: 10 + lv, gears: 3 }][(r() * 4) | 0];
  return { k, n, win };
}
export class Mission {
  constructor(G) { this.G = G; this.rig = null; this.box = null; }
  clear() { if (this.rig) dropRig(this.rig); this.rig = null; this.box?.removeFromParent(); this.box = null; }
  // which wagon carries the doctor or the dynamite, or -1
  get at() { const m = S.task; return m && !m.bad && m.car ? S.train.findIndex((u) => u.k === m.car) : -1; }
  start() {
    this.clear(); const m = S.task, G = this.G; this.foes = S.stats.foes; this.t = 0; this.hot = 0; if (!m || G.leg.boss || G.tut) return; if (m.bad) return;
    if (m.k === 'doctor' || m.k === 'dynamite') {
      if (!m.car || !has(m.car)) { const L = S.train.slice(1).filter((u) => u.k !== 'tender'); m.car = (L.length ? L[(G.leg.seed + S.train.length) % L.length] : S.train[1])?.k; } if (!m.car) { S.task = null; return; } m.u = UNITS[m.car].name.toLowerCase() + ' wagon';
      if (m.k === 'doctor') { this.rig = rig('doctor'); G.scene.add(this.rig.o); } else { this.box = made('tnt'); G.scene.add(this.box); }
    }
    if (S.D < 60) G.say(fill(MISSIONS[m.k].go, m), 6);
  }
  fail() { const m = S.task; if (!m || m.bad) return; m.bad = 1; sfx.no(); this.G.say(MISSIONS[m.k].bad, 5); this.clear(); }
  sack() { const m = S.task; if (m?.k === 'sacks') m.c = (m.c || 0) + 1; }
  // how it goes, in a few signs
  get state() { const m = S.task; if (!m || this.G.leg?.boss) return ''; if (m.bad) return 'x'; return { express: clock(m.n - (m.c || 0)), fighter: `${Math.min(m.n, m.c || 0)}/${m.n}`, sacks: `${Math.min(m.n, m.c || 0)}/${m.n}` }[m.k] ?? 'ok'; }
  step(dt) {
    const G = this.G, m = S.task; if (!m || G.leg.boss || G.tut) return; const i = this.at, way = S.D < G.sEnd - 52 && !G.leaving;
    if (this.rig && i > 0) { const x = centre(i) + 1.9; pose(this.rig, 'idle', dt, { face: G.player.x < x ? -1 : 1 }); this.rig.o.position.set(x, 1.2 + lift(i), LANES.crew - .17); } if (this.box && i > 0) this.box.position.set(centre(i) + 1.9, 1.2 + lift(i), -.6);
    if (m.bad) return; if (m.car && i < 0) return this.fail();
    if (m.k === 'fighter') { m.c = (m.c || 0) + S.stats.foes - this.foes; this.foes = S.stats.foes; }
    if (m.k === 'doctor' && S.train[i].hp <= 0) return this.fail();
    if (m.k === 'dynamite') {
      const u = S.train[i]; if (u.fire > 0) { const a = Math.ceil(this.hot); this.hot += dt; if (Math.ceil(this.hot) !== a) { G.say(`The dynamite is getting hot! ${Math.max(1, 7 - Math.ceil(this.hot))}`, 1.2); sfx.warn(); } } else this.hot = Math.max(0, this.hot - dt * 2);
      if (this.hot > 6) { this.hot = 0; const c = centre(i), P = G.player; for (const x of [-3, 0, 3]) G.fx.boom(c + x, 2.5 + lift(i), .5); sfx.boom(); G.shake = 1; G.train.hurt(i, 70); if (P.on !== 'ground' && Math.abs(P.x - c) < 5.5 && Math.abs(P.y - 1.2 - lift(i)) < 3.2) P.hurt(30, Math.sign(P.x - c) || 1); return this.fail(); }
    }
    if (!way) return;
    if (m.k === 'express' && (m.c = (m.c || 0) + dt) > m.n) this.fail(); if (m.k === 'healthy' && S.hp < stat.health() / 2 && this.was >= stat.health() / 2) this.fail(); this.was = S.hp; if (m.k === 'nobrake') { this.t = G.vent ? this.t + dt : 0; if (this.t > .2) this.fail(); }
  }
  // at the station: did you do it?
  end() {
    const m = S.task; if (!m || this.G.leg.boss) return null; const ok = !m.bad && (m.k === 'whole' ? S.train.every((u) => !wear(u)) : m.k === 'fighter' || m.k === 'sacks' ? (m.c || 0) >= m.n : true), got = ok ? give(m.win) : null; if (ok) S.stats.jobs = (S.stats.jobs || 0) + 1;
    S.task = null; this.clear(); return { ok, got, win: m.win, name: MISSIONS[m.k].name, text: ok ? '' : MISSIONS[m.k].bad };
  }
}
