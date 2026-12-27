// Puts everything together: loading, the pages of the menu, the fight.
import * as THREE from 'three';
import { View, TH } from './view.js';
import { readFigure, Quibbo } from './figure.js';
import { Glubbok } from './slime.js';
import { Golem } from './golem.js';
import { Fighter } from './fighter.js';
import { FX } from './fx.js';
import { PLACES, fetchPlace } from './stage.js';
import { world } from './ink.js';
import { FIGHTERS, WHO, RULE } from './data.js';
import { NONE, THROW, blowOf, newFight, newRound, step, winner } from './sim.js';
import { Brain, Dummy } from './ai.js';
import { Hud } from './hud.js';
import { DUMMY, Menus } from './menus.js';
import { COL, bands, drawLogo, key, paper, swash } from './art.js';
import { initInput, letGo, read } from './input.js';
import { audioSleep, cheer, clap, initAudio, ooh, side, song } from './audio.js'; import { sfx } from './sounds.js';
import { S, foe, save } from './state.js';
import { Learner, fresh } from './learn.js';
import { Boxes, dev } from './boxes.js';
import { Lesson } from './lesson.js';
import { Finish } from './finish.js';
const $ = (q) => document.querySelector(q), ui = $('#ui'), wipeEl = $('#wipe'), backEl = $('#back'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = matchMedia('(prefers-reduced-motion: reduce)');
// a phone gets no fight of its own, only two bots to watch. Some phones say they have a fine pointer too, so small screens count as well
const phone = matchMedia('(pointer: coarse)').matches && (!matchMedia('(any-pointer: fine)').matches || Math.min(screen.width, screen.height) < 600), root = document.documentElement; root.classList.toggle('phone', phone); root.classList.toggle('dev', dev);
// V: a hundredth of the page on a phone that is held upright, U: a hundredth of a 16:9 picture. The same as --v and --u in style.css
const tall = () => phone && innerHeight > innerWidth, V = () => Math.min(innerWidth / 100, innerHeight * .0066), U = () => (tall() ? V() * 1.9 : Math.min(innerWidth / 100, innerHeight / 56.25));

// ---- loading ----
paper($('#paper')); addEventListener('resize', () => paper($('#paper')));
ui.innerHTML = `<div class="load"><canvas></canvas><div class="bar">${swash('#e4d6bb', 6)}${swash(COL.orange, 6)}</div></div>`;
{ const c = ui.querySelector('canvas'); c.style.width = 'calc(var(--u) * 46)'; drawLogo(c, U() * 46, 'ink'); }
const bar = (p) => ui.querySelector('.load')?.style.setProperty('--p', p);
async function load(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const all = +r.headers.get('content-length') || 4.7e6, R = r.body.getReader(), a = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; a.push(value); n += value.length; bar(clamp(n / all) * .9); } return URL.createObjectURL(new Blob(a)); }
let view, F, fx, menu, fight; const stages = {}, hud = new Hud($('#hud')), boxes = new Boxes($('#game'));

// the colour behind a fighter in the menus, and which two are on the first page. Every visit shows another pair
const TINT = ['#efd3a2', '#d5dfb0', '#ecc3cf'], PAIRS = [[0, 2], [2, 1], [0, 1], [2, 0], [1, 2], [1, 0]]; let turn = Math.floor(Math.random() * 2);
// ---- the state of the game ----
const G = { state: 'load', f: null, paused: false, acc: 0, hold: 0, slow: 0, rate: 1, brain: null, o: {}, ended: false, page: '' };
// the screen stays on while the bots fight
let lock = null; const awake = async (on) => { try { if (on) { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } else { const l = lock; lock = null; await l?.release(); } } catch { /* not possible here */ } };
const app = {
  wiping: false, phone, get pair() { return G.pair; },
  // a brush covers the page, then fn changes it, then the brush leaves
  async wipe(fn) {
    if (app.wiping) return; app.wiping = true; letGo(); sfx.wipe(); wipeEl.className = 'in'; await sleep(soft.matches ? 60 : 440); const w = setTimeout(() => wipeEl.classList.add('wait'), 250);
    try { await fn(); } finally { clearTimeout(w); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); wipeEl.className = 'out'; await sleep(soft.matches ? 60 : 300); app.wiping = false; await sleep(220); if (!app.wiping) wipeEl.className = ''; }
  },
  // which drawing stands behind the page
  scene(name, again) {
    G.page = name; if (name === 'select' || name === 'place') for (const k of ['ring', 'temple']) fetchPlace(k).catch(() => {}); if (name === 'phone') fetchPlace(S.place).catch(() => {}); if (G.state !== 'menu') { app.leave(); G.state = 'menu'; view.scene = menu; for (const q of F) { menu.add(q.o); q.reset(); q.clip = null; q.paint = 0; } song('menu'); } view.size(); view.r.setClearColor('#f5eee3', 0); G.blank = false;
    const two = name === 'title' || name === 'phone', up = name === 'phone' && tall(); if (two && !again) G.pair = PAIRS[turn++ % PAIRS.length]; const on = G.on = two ? G.pair : name === 'select' ? [0, 1, 2] : []; F.forEach((q, i) => { q.o.visible = on.includes(i); q.fig.dry = name === 'select'; }); backEl.innerHTML = ''; if (!on.length) return;
    if (two) { G.m = 15.6; G.y = 21.2; on.forEach((n, i) => { const q = F[n]; q.mx = up ? [-1.12, 1.1][i] : [-31, 31][i] / G.m; q.face = i ? -1 : 1; q.want1 = 1; }); } else { G.m = 10.4; G.y = 4.6; F.forEach((q, i) => { q.mx = (i - 1) * 31 / G.m; q.face = i === 2 ? -1 : 1; }); } app.lay();
    backEl.innerHTML = on.map((n, i) => `<i class="${i === on.length - 1 ? 'r' : ''}" style="${up ? `left:calc(50% + var(--v) * ${i ? 2 : -47});top:calc(var(--ct) + var(--v) * 11);width:calc(var(--v) * 45);height:calc(var(--v) * 34)` : two ? `left:calc(50% + var(--u) * ${i ? 16.5 : -45.5});top:calc(50% - var(--u) * 5);width:calc(var(--u) * 29);height:calc(var(--u) * 20)` : `left:calc(50% + var(--u) * ${i * 31 - 44.5});top:calc(50% - var(--u) * 14);width:calc(var(--u) * 27);height:calc(var(--u) * 20)`}">${swash(TINT[n], 3 + n, { w: 86, dry: 1.7 })}</i>`).join(''); if (two) setTimeout(() => backEl.querySelectorAll('i').forEach((q) => q.classList.add('on')), 260);
  },
  // the camera of the menu: G.m units (hundredths of the page) are one metre, the floor lies G.y units under the middle
  lay() { if (G.state !== 'menu' || !G.m) return; if (G.page === 'phone' && tall()) { const h = view.vh / (V() * 100 / 4.7); view.still(h, h / 2 - .3); } else { const k = U() * G.m; view.still(view.vh / k, G.y / G.m); } for (const q of F) { q.x0 = q.x1 = q.mx; q.y0 = q.y1 = 0; q.fig.m.u.sweep.value.set(q.mx * .8 - .8, 2.7); } },
  pick(i) { if (G.page !== 'select') return; F.forEach((q, k) => { const on = k === i, was = q.want1; q.want1 = on ? 1 : 0; if (on && was !== 1) k === 2 ? q.play('win', 74) : q.play(k ? 'mp' : 'mk'); }); backEl.querySelectorAll('i').forEach((q, k) => q.classList.toggle('on', k === i)); },
  shown(w) { sfx.greet(FIGHTERS.indexOf(w), .05); },
  play(o) { G.o = o; return app.wipe(() => begin()); },
  again() { return app.wipe(() => begin()); },
  resume() { G.paused = false; menus.clear(); letGo(); audioSleep(away); view.last = 0; },
  // the fight of the bots stands still or goes on
  halt() { if (G.state !== 'fight' || !G.o.watch) return false; G.paused = !G.paused; view.last = 0; return G.paused; },
  boxes() { S.boxes = !S.boxes; save(); menus.boxes(); },
  leave() { G.fin?.end(); G.fin = null; $('#hud').classList.remove('film'); root.classList.remove('watching'); awake(false); if (G.f) { hud.end(); fx.clear(); G.f = null; G.lesson = null; for (const q of G.F) q.foe = null; } G.paused = false; view.side = 0; world.duo.value = 0; for (const k in stages) stages[k].o.visible = false; document.body.classList.remove('fighting'); },
};
const menus = new Menus(ui, app);

// ---- the fight ----
async function begin() {
  app.leave(); menus.clear(); if (G.state !== 'fight') G.state = 'wait'; root.classList.toggle('watching', !!G.o.watch); view.size(); const pl = S.place, st = stages[pl] || (stages[pl] = await PLACES[pl][2](fight)); for (const k in stages) stages[k].o.visible = k === pl; G.stage = st; world.tint.value.set(pl === 'temple' ? '#fff3ea' : '#ffffff');
  const o = G.o; if (o.learn) o.train = true; const [me, you] = o.watch ? PAIRS[turn++ % PAIRS.length].map((i) => FIGHTERS[i]) : [S.who, o.learn ? { quibbo: 'glubbok', glubbok: 'quibbo', rukko: 'quibbo' }[S.who] : foe()]; G.f = newFight(me, you, { train: !!o.train }); G.F = [me, you].map((w) => F[FIGHTERS.indexOf(w)]); G.F.forEach((q, i) => { fight.add(q.o); q.o.visible = true; q.reset(); q.clip = null; q.fig.dry = false; q.fig.m.u.paint.value = 1; q.face = i ? -1 : 1; q.foe = G.F[1 - i]; });
  backEl.innerHTML = ''; const lv = o.watch ? 1.9 : S.level; G.bot = o.watch ? new Brain(0, lv) : null; G.lesson = o.learn ? new Lesson(G.f, taught) : null; view.wide = o.learn ? 1.24 : 1; G.brain = G.lesson || (o.train ? new Dummy(1, DUMMY[o.how || 0]) : new Brain(1, lv, Math.random, { know: G.know = S.adapt && !o.watch ? new Learner(1, S.know[me] ||= fresh()) : null })); G.acc = G.hold = G.slow = 0; G.ended = false; G.wallT = [0, 0]; view.scene = fight; view.r.setClearColor('#6f6780', 1); view.side = 0; G.state = 'fight'; hud.start(G.f, { train: o.train, watch: o.watch }); hud.tip(!o.watch && !o.learn && (o.train || S.played < 3), o.train); if (o.watch) { menus.watch(); awake(true); } letGo(); song(pl); document.body.classList.add('fighting'); if (o.train) { G.f.pt = 168; G.f.phase = 'ready'; }
  for (let i = 0; i < 2; i++) one(); for (const q of G.F) { q.x = q.x1; q.y = q.y1; } view.follow(1, G.f, G.F[0], G.F[1], true); draw(0); draw(0);
}
// what the tutorial tells: a point, a whole lesson, everything
function taught(k) { if (k === 'point') return sfx.star(0); if (k === 'done') { sfx.star(1); cheer(.4); if (G.stage) G.stage.cheer = Math.max(G.stage.cheer, .5); return; } const f = G.f; setTimeout(() => { if (G.f !== f || G.state !== 'fight') return; G.paused = true; letGo(); sfx.perfect(); clap(1); menus.learned(f.p[0].who); }, 350); }
// one 60th of a second
function one() {
  const f = G.f, inp = read(), was = f.phase, left = G.auto || G.bot, ev = step(f, [was === 'fight' ? (left ? left.act(f) : inp) : NONE, G.brain.act(f)]).slice(); G.F.forEach((q, i) => q.update(f.p[i], f, f.p[1 - i], 1 / 60)); for (const e of ev) happen(e);
  if (!f.stop) f.p.forEach((p, i) => { side(p.x / RULE.wall); sounds(f, p, G.F[i]); }); side();
  // somebody is pushed against the wall
  f.p.forEach((p, i) => { const s = p.x > 0 ? 1 : 0, near = Math.abs(p.x) - (RULE.wall - .35), hard = ['hit', 'fly', 'blocked'].includes(p.st); G.wallT[s] = Math.max(G.wallT[s] * .9, near > 0 ? near * (hard ? 1.3 : .35) : 0); if (near > .3 && hard && !G.rope) { G.rope = 30; side(p.x / RULE.wall); S.place === 'ring' ? sfx.rope() : sfx.wall(); side(); } }); if (G.rope > 0) G.rope--; G.stage.push[0] = G.wallT[0]; G.stage.push[1] = G.wallT[1];
  const T = f.opt.train; if (!T && f.phase === 'fight' && f.time % 60 === 0 && f.time <= 600 && f.time > 0) sfx.tick(f.time <= 300); if (!T && f.phase === 'fight' && f.t % 54 === 0 && f.p.some((p) => p.hp < p.max * .2)) sfx.heart(); if (f.phase === 'over' && !G.ended) over(f);
}
// what is heard while they move: a swing when the arm flies (not when the button is pressed), feet, voices
function sounds(f, p, q) {
  const w = q.kind, stone = S.place === 'temple', b = blowOf(p), t = p.t, chance = (k) => Math.random() < k;
  if (f.dark > 0 && f.by !== p.i) return;
  if (b && (p.st === 'attack' || p.st === 'airhit')) {
    if (t === Math.max(1, b.s - 3) && !b.none && p.mv.rank !== 4) { sfx.whoosh(b.w, w, p.mv.id.at(-1) === 'k' || (!w && b.act.startsWith('su') && b.act !== 'su4')); if (chance([0, .25, .5, 1][b.w])) sfx.effort(b.w, w); }
    if (p.mv.id === 'sp') { if (t === b.s - 3) [sfx.tongue, sfx.stretch, sfx.heave][w](); if (w < 2 && t === b.s + b.a + (w ? 8 : 5)) w ? sfx.twang() : sfx.slurp(); } if (p.mv.id === 'dsp' && !w && (t === 9 || t === 17)) sfx.flip(); if (b.ride && t >= b.s && t < b.s + b.a) { if ((t - b.s) % 7 === 0) sfx.rolling(stone); if ((t - b.s) % 5 === 0) fx.dust(p.x - p.face * .5, .75, -p.face); } if (b.act === 'su3' && w === 2 && t === b.s) { sfx.quake(stone); view.hit(2); fx.quake(p.x + p.face * 1.15); G.stage.cheer = Math.max(G.stage.cheer, .7); }
    if (b.run && w === 1 && t === b.s) { sfx.wave(stone); view.hit(1.3); fx.dust(p.x + p.face * 1.1, 1.5); G.stage.cheer = Math.max(G.stage.cheer, .7); }
  }
  if (p.st === 'throw') { const T = THROW[p.who]; if (t === Math.round(T.at * .24)) sfx.lift(w); if (t === Math.round(T.at * .70)) sfx.fling(w); } if (p.st === 'rise' && t === 1) sfx.rise(w);
  const n = Math.floor(q.wp * 2); if (n !== q.foot) { if (p.walk && p.st === 'free' && f.phase === 'fight') sfx.step(w, stone); q.foot = n; }
  const low = p.low && p.st === 'free'; if (low && !q.lowS && f.phase === 'fight') sfx.crouch(w); q.lowS = low;
}
function happen(e) {
  G.log?.push({ ...e });        // for the test
  G.lesson?.see(e);
  const f = G.f, q = G.F, sl = (i) => q[i].kind, pl = S.place, stone = pl === 'temple'; side((e.x ?? 0) / RULE.wall);
  switch (e.k) {
    case 'round': if (!f.opt.train) { const last = f.p[0].wins && f.p[1].wins; setTimeout(() => { if (G.f !== f || G.paused) return; hud.shout(last ? 'Last round' : 'Round ' + e.n, { ms: 850, two: last }); sfx.round(last); const t = e.n > 1 && noticed(f); if (t) hud.note(t); }, e.n === 1 ? 1250 : 350); } break;
    case 'go': if (!f.opt.train) { hud.shout('Fight!', { ms: 520, ink: COL.yellow }); sfx.fight(); pl === 'ring' ? sfx.bell(1) : sfx.gong(); cheer(.6); if (G.stage) G.stage.cheer = .6; } setTimeout(() => !f.opt.train && hud.tipOff(), 9000); break;
    case 'move': if (e.rank === 4) { side(f.p[e.i].x / RULE.wall); const k = sl(e.i); if (e.id === 'sp') { [() => sfx.effort(2, 0), sfx.arm, () => { sfx.tear(stone); fx.tear(e.x ?? f.p[e.i].x, f.p[e.i].face); }][k](); } else [sfx.hop, sfx.puddle, sfx.curl][k](); } break;
    case 'full': sfx.full(); hud.full(e.i); break;
    case 'super': { const s = sl(e.i); sfx.super(s); fx.begin(e.x, 1.05, s, f.dark / 60 + .1); hud.shout(e.name, { ms: 760, two: 1, ink: COL[f.p[e.i].who], low: 1, w: 58 }); view.hit(.4); cheer(.5); G.stage.cheer = Math.max(G.stage.cheer, .5); break; }
    case 'next': if (e.act === 'geyser') { sfx.geyser(); fx.dust(e.x, 1.1); } break;
    case 'jump': sfx.jump(sl(e.i)); fx.dust(e.x, .7); break;
    case 'dash': sfx.dash(sl(e.i), stone); fx.dust(e.x, .8, -e.dir); break;
    case 'land': sfx.land(sl(e.i), stone); if (e.heavy) sfx.fall(sl(e.i), stone); fx.dust(e.x, e.heavy ? 1.2 : .8); if (e.heavy) view.hit(.3); break;
    case 'hit': { const v = 1 - e.i, dir = f.p[e.i].face; fx.hit(e, dir, sl(v)); q[v].flash = [0, .35, .5, .7][e.w]; if (sl(v) === 1) q[v].fig.jolt = [0, .6, .85, 1.15][e.w]; view.hit([0, .35, .8, 1.5][e.w] + (e.ko ? 1 : 0), dir); e.act === 'throw' ? sfx.slam(sl(v), stone) : sfx.hit(e.w, sl(v), e.act.at(-1) === 'k' || /^(dsp|su[12356])$/.test(e.act) && !sl(e.i)); if (e.pull) sfx.snap(); if (sl(e.i) === 2 && e.act === 'sp') { sfx.smash(); fx.shatter(e.x, e.y, dir); } if (e.counter) sfx.counter(); if (e.combo > 1) sfx.combo(e.combo); if (e.w > 2) sfx.rip(); if (!e.ko && (e.w > 1 || Math.random() < .5)) sfx.hurt(e.w, sl(v)); if (!e.ko && (e.act === 'throw' || e.counter && e.w > 1)) ooh(1); if (e.combo === 3) clap(.7); hud.hit(e); const c = e.ko ? 1 : e.w > 2 ? .55 : e.combo > 3 ? .5 : 0; if (c) { cheer(c); G.stage.cheer = Math.max(G.stage.cheer, c); } if (pl === 'temple' && e.w > 2 && G.stage.bell) G.stage.bell(.5); break; }
    case 'wall': sfx.bump(stone); view.hit(1); fx.dust(e.x, 1.4); fx.shatter(e.x, .7, -f.p[e.i].face); break;
    case 'block': if (sl(1 - e.i) === 2 && f.p[1 - e.i].mv?.id === 'sp') { sfx.smash(.7); fx.shatter(e.x, e.y, f.p[1 - e.i].face); } fx.block(e, f.p[1 - e.i].face); sfx.block(e.w, sl(e.i)); view.hit(.18 * e.w, f.p[1 - e.i].face); break;
    case 'grab': sfx.grab(sl(1 - e.i)); break;
    case 'tech': sfx.tech(); fx.block({ x: e.x, y: e.y, w: 2 }, 1); break;
    case 'fall': sfx.fall(sl(e.i), stone); fx.dust(e.x, 1.3); view.hit(.7); break;
    case 'end': letGo(); if (G.know) save(); if (e.ko) { G.hold = soft.matches ? .3 : .62; G.slow = 1.1; world.duo.value = 1; hud.shout('K.O.', { ms: 1500, w: 46, top: '16%', c: '#1a1613', ink: COL.cream }); sfx.ko(stone); setTimeout(() => { if (G.f === f && !G.paused) for (const i of [0, 1]) if (i !== e.win) sfx.faint(sl(i)); }, 650); cheer(1); clap(1); G.stage.cheer = 1; } else { hud.shout('Time!', { ms: 1100 }); pl === 'ring' ? sfx.bell(3) : sfx.gong(); } break;
  }
}
// what the adaptive enemy has learned, in one sentence
const noticed = (f) => { const t = G.know?.tell(f.p[0].who); return t ? `${WHO[f.p[1].who].name} has noticed: ${t}` : ''; };
// the big finish: a film after the match, always. Enter, the button or a tap skips it
function film(f) {
  const w = winner(f), [W, L] = [G.F[w], G.F[1 - w]], h = $('#hud'), say = hud.words; G.hold = G.slow = G.acc = 0; world.duo.value = 0; say.innerHTML = ''; h.classList.add('film'); h.insertAdjacentHTML('beforeend', `<button class="skip" data-skip tabindex="-1">${phone ? '<b>Skip</b>' : key('Enter', 1) + ' Skip'}</button>`); letGo();
  W.foe = L.foe = null; G.fin = new Finish(W, L, { fx, view, stage: G.stage, place: S.place, words: () => { if (f.perfect) sfx.perfect(); hud.shout(f.perfect ? 'Perfect!' : WHO[W.who].name + ' wins', { two: 1, ms: 1500, ink: COL[W.who], w: 80, low: 1 }); } });
}
function filmFrame(dt) {
  const f = G.f, n = G.fin; if (G.paused) { view.draw(); return; } if (n.update(dt)) return filmed(); G.stage.update(dt * (n.stop > 0 ? 0 : 1), f); view.draw();
}
// the film is over: both stand where it ended
function filmed() { const f = G.f, n = G.fin, w = winner(f), p = f.p[w], l = f.p[1 - w]; Object.assign(p, { x: G.F[w].x1, y: 0, st: 'free', t: 0, mv: null, face: n.d, vx: 0, vy: 0 }); Object.assign(l, { x: n.d * (n.last[0] > 1.5 ? -1 : 2.4), y: 0, st: 'ko', t: 99, mv: null, vx: 0, vy: 0 }); G.fin.over = true; f.pt = 205; G.acc = 0; one(); one(); }
// a round is over: say who has won, then the next round or the last page
function over(f) {
  if (f.pt >= 64 && winner(f) >= 0 && !G.fin) return film(f);
  if (f.pt === 82) { if (f.perfect) sfx.perfect(); hud.shout(f.win < 0 ? 'Draw' : f.perfect ? 'Perfect!' : WHO[f.p[f.win].who].name + ' wins', { two: 1, ms: 1500, ink: f.win < 0 ? COL.cream : COL[f.p[f.win].who], w: 80 }); if (f.win >= 0) { sfx.greet(FIGHTERS.indexOf(f.p[f.win].who), .4); } hud.wins.length && f.win >= 0 && hud.round2?.(); }
  if (f.pt < 205) return; const w = winner(f); G.ended = true;
  if (w < 0) { app.wipe(() => { if (G.f !== f) return; newRound(f); G.F.forEach((q, i) => { q.reset(); q.face = i ? -1 : 1; }); fx.clear(); hud.round(); hud.tipOff(); G.ended = false; G.slow = 0; one(); view.follow(1, f, G.F[0], G.F[1], true); }); return; }
  const p = f.p[0], say = WHO[f.p[w].who].say; $('#hud').hidden = true;
  if (G.o.watch) { view.side = tall() ? 0 : .17; sfx.win(); clap(1); G.state = 'result'; menus.watched({ who: f.p[w].who, say: say[Math.floor(Math.random() * say.length)] }); return; }
  S.played++; if (w === 0) S.wins++; save(); view.side = .17; w === 0 ? (sfx.win(), clap(1)) : sfx.lose(); G.state = 'result'; menus.result({ won: w === 0, say: say[Math.floor(Math.random() * say.length)], best: p.stats.best, hits: p.stats.hits, blocks: p.stats.blocks, level: S.level, learned: noticed(f), score: `${f.p[0].wins} : ${f.p[1].wins}` });
}
function draw(dt) { const f = G.f, al = clamp(G.acc), [a, b] = G.F; if (G.fin?.over) { G.F[winner(f)].draw(al, dt); G.fin.update(dt); return view.draw(); } a.draw(al, dt); b.draw(al, dt); fx.follow(0, a, f.p[0]); fx.follow(1, b, f.p[1]); view.draw(); }
function fightFrame(dt) {
  const f = G.f; if (G.fin && !G.fin.over) return filmFrame(dt); if (G.paused) { view.draw(); return; } let r = 1; if (G.hold > 0) { G.hold -= dt; r = 0; if (G.hold <= 0) world.duo.value = 0; } else if (G.slow > 0) { G.slow -= dt; r = .32; } else if (G.lesson) r = G.lesson.rate;
  G.acc += dt * 60 * r; let n = 0; while (G.acc >= 1 && n++ < 4) { G.acc--; one(); if (G.hold > 0 || G.f !== f || (G.fin && !G.fin.over)) break; } if (G.acc >= 1) G.acc = 0; if (G.f !== f || (G.fin && !G.fin.over)) return; const d = dt * r; fx.update(d); G.stage.update(d, f); view.follow(dt * (r ? 1 : .15), f, G.F[0], G.F[1]); if (G.state === 'fight') hud.update(dt); if (G.lesson && !G.lesson.end) hud.lesson(G.lesson); draw(d);
}
let act = 3;
function menuFrame(dt) {
  if (G.page === 'place') { if (!G.blank) { G.blank = true; view.draw(); } return; } G.blank = false; act -= dt; if (act < 0) { act = 3.5 + Math.random() * 3; const on = G.page === 'select' ? F.findIndex((q) => q.want1) : G.on[Math.random() < .5 ? 0 : 1]; if (on >= 0 && !F[on].clip) { const c = [['mk', 'lp', 'hk', 'sp'], ['mp', 'lp', 'mk', 'chp'], ['mp', 'lp', 'hp', 'win']][on][Math.floor(Math.random() * (tall() ? 3 : 4))]; F[on].play(c, 74); } }
  for (const q of G.on.map((i) => F[i])) { q.paint += clamp(q.want1 - q.paint, -dt * 2.6, dt * 1.7); q.fig.m.u.paint.value = q.paint; q.show_(dt); } view.draw();
}
let last = 0;
// somebody has gone to another window or tab: no sound at all, and nothing moves. A fight goes into the pause, the finisher and the bots of the phone wait where they are
let away = false; const leave = (z) => { if (z === away) return; away = z; audioSleep(z); if (z) pause(); else { last = performance.now(); if (view) view.last = 0; if (G.f && G.o.watch) awake(true); pause(); } }, look = () => leave(document.hidden || !document.hasFocus());
function frame(now) { requestAnimationFrame(frame); const dt = G.fix || Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || away) return; world.time.value += dt; if (G.state === 'menu') menuFrame(dt); else if (G.f && (G.state === 'fight' || G.state === 'result')) { fightFrame(dt); if (!G.paused && !app.wiping) view.watch(dt); } boxes.draw(G, view); }
const pause = () => { if (G.state !== 'fight' || G.paused || G.o.watch || app.wiping || G.f?.phase === 'over') return; G.paused = true; letGo(); if (!away) sfx.back(); menus.pause(S.who, !!G.o.train); };

const skip = () => { if (G.fin && !G.fin.over && !G.paused && !app.wiping) { sfx.move(); G.fin.skip(); return; } if (G.paused || app.wiping || G.f?.phase !== 'fight') return; sfx.move(); G.lesson?.skip(); };
$('#hud').addEventListener('click', (e) => { if (e.target.closest('[data-skip]')) skip(); });
// on a phone a tap on the picture is enough
addEventListener('click', (e) => { if (phone && G.fin && !G.fin.over && !e.target.closest('button')) skip(); });

// ---- keys ----
initInput((code, e) => { initAudio(); if (app.wiping || G.state === 'load') return; if (G.fin && !G.fin.over && (code === 'Enter' || code === 'NumpadEnter' || code === 'Escape')) { e.preventDefault(); return skip(); } if (code === 'KeyH' && (dev || G.f?.opt.train || (menus.name === 'place' && menus.train))) return app.boxes(); if (G.state === 'fight' && !G.paused && !G.o.watch) { if (G.lesson && (code === 'Enter' || code === 'NumpadEnter')) { e.preventDefault(); return skip(); } if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); pause(); } return; } menus.key(code, e); }, () => G.state === 'fight' && !G.paused && !G.o.watch);
// phones allow sound only after a whole tap, not at its beginning
for (const k of ['pointerdown', 'click']) addEventListener(k, initAudio); document.addEventListener('visibilitychange', look); addEventListener('blur', () => leave(true)); addEventListener('focus', look); for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => leave(false), true); addEventListener('resize', () => { if (G.state === 'menu' && G.page === 'phone') app.scene('phone', true); else app.lay(); if (G.state === 'result' && G.o.watch) view.side = tall() ? 0 : .17; if (G.paused) view.draw(); }); addEventListener('contextmenu', (e) => e.preventDefault());

// ---- start ----
(async () => {
  try {
    wipeEl.innerHTML = bands() + '<p>Drawing the arena</p>'; const [url] = await Promise.all([load('models/quibbo.bin'), ...['Krakato', 'Mansalva'].map((n) => document.fonts.load(`20px ${n}`)), ...FIGHTERS.flatMap((w) => ['ok', 'hurt', 'tired', 'win'].map((s) => `${w}-${s}`)).concat('ring', 'ring-ink', 'temple', 'temple-ink').map((n) => { const i = new Image(); i.src = `img/${n}.webp`; return i.decode().catch(() => {}); })]);
    view = new View($('#game')); fight = view.scene; menu = new THREE.Scene(); F = [new Fighter('quibbo', new Quibbo(await readFigure(url)), menu), new Fighter('glubbok', new Glubbok(), menu), new Fighter('rukko', new Golem(), menu)]; fx = new FX(fight); URL.revokeObjectURL(url); bar(1); for (const q of F) q.want1 = 1; await sleep(200);
    G.F = F; requestAnimationFrame(frame); app.wipe(() => { menus.title(); });
  } catch (e) { console.error(e); ui.innerHTML = `<div class="load"><h2 class="big">Krakato could not start</h2><p>Your browser needs WebGL 2. Try a new version of Chrome, Edge or Firefox.</p></div>`; }
})();
window.krakato = { G, S, app, menus, hud, get view() { return view; }, get F() { return F; }, get fx() { return fx; } };
