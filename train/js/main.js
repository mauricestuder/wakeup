// Last Train: the loop, the camera, what happens on a leg.
import * as THREE from 'three';
import { S, save, restore, reset, load, store, stat, lvl, has, maxHp, wear, give, checkpoint, lose, unit, practice } from './state.js';
import { COAL, DRIVE, WORLDS, UNITS, SAFE_BRIDGE, FAST_BRIDGE, MATS, COLD, CREW, LANES, DIG } from './data.js';
import { drive, shovel, logs, slowing, front } from './sim.js';
import { makeLeg, open, LOOT, MARK, ROLL, stationName } from './route.js';
import { loadAll, model, made, rig, dropRig } from './assets.js';
import { time, wind } from './mats.js';
import { look, STYLES, PixelView } from './look.js';
import { World } from './world.js';
import { Train, FLOOR, UP, centre, lift, colX, gapX, PITCH } from './train.js';
import { Puffs, Dusk, Snow } from './fx.js';
import { Player, GROUND } from './player.js';
import { Life } from './enemies.js';
import { makeBoss } from './bosses.js';
import { pose } from './pose.js';
import { inp, initInput, readInput, endInput, hit, letGo } from './input.js';
import { Hud, key } from './hud.js';
import { sfx, initAudio, audioSleep, audioFrame, toggleMute } from './audio.js';
import { Tutor } from './tutorial.js';
import { Crew, waiting } from './crew.js';
import { settings } from './settings.js';
import { Storm } from './storm.js';
import { Jobs } from './wagons.js';
import { Spots } from './spots.js';
import { Vines } from './vines.js';
import { Ash } from './ash.js';
import { Ending } from './ending.js';
import { mat } from './mats.js';
import { Odds } from './surprises.js';
import { Mission, offer } from './missions.js';
import { INTRO, LETTERS, HAVEN, TIPS } from './story.js';
import { damp, clamp, lerp } from './noise.js';
import { Folk } from './folk.js';
import { count } from './decay.js';

const $ = (q) => document.querySelector(q), Q = new URLSearchParams(location.search), TEST = Q.has('test'), coarse = matchMedia('(pointer:coarse)').matches;
const G = { t: 0, v: 10, state: 'load', shake: 0, near: null, useP: 0, sinceHit: 9, halt: false, block: null, quality: clamp(Q.has('q') ? +Q.get('q') : load('lasttrain_q', coarse ? 1 : 2), 0, 2), warned: {} };
look.style = [Q.get('look'), load('lasttrain_style', 'clean'), 'clean'].find((q) => STYLES.includes(q));
let R, scene, cam, view, cx = -6, cy = 3, dist = 24, zoom = false, hud, V = new THREE.Vector3(), lootG, props = [];

function setup() {
  R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; R.info.autoReset = false;
  G.scene = scene = new THREE.Scene(); cam = G.cam = new THREE.PerspectiveCamera(34, 1, .5, 420);
  view = new PixelView(R, scene, cam);
}
addEventListener('resize', () => hud?.yard?.());
function resize() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); G.tall = w / h < .8; const n = view.size(w, h, devicePixelRatio || 1); if (!G.fx) return; G.fx.mat.uniforms.uPx.value = G.snow.u.uPx.value = n / (2 * Math.tan(17 * Math.PI / 180)); G.fx.mat.uniforms.uMin.value = view.ss; }
function render() { R.info.reset(); view.render(G.world, dist, !zoom); }

// ---------- a leg
function begin(at = {}) {
  const w = S.world >= WORLDS.length ? S.sw : S.world, side = S.world >= WORLDS.length; const L = G.leg = at.leg || (side ? makeLeg(S.seed, w, 3, S.track, S.sides + 2) : makeLeg(S.seed, w, S.leg, S.track)); if (side) { L.side = true; L.zeds = Math.max(L.zeds, 4); } if (S.tut !== null && !side && !S.push && S.D < 5) S.push = 640 - L.len; L.len += S.push; L.practice = !!at.leg;      // the ride with the tutorial is short
  G.sEnd = L.len; G.push = 0; G.hold = null; G.cap = undefined; G.held = false; G.coldT = 0; G.now = 0;
  G.train.build(); hud.build(); G.world.tall = G.train.tall; G.world.start(L, G.train.len, at.leg ? null : { s: -MARK, name: side || S.leg || !w ? stationName(S.seed, w, side ? 3 : S.leg) : WORLDS[w - 1].haven }); G.folk.start(L, at.leg ? null : G.world.from); G.stand = 0; G.crawl = false; G.fx.mat.uniforms.uL.value.set(G.world.S.night ? '#6478a8' : '#ffffff').lerp(new THREE.Color(G.world.S.sun), .35); G.snow.u.uL.value.set(G.world.L.ash ? '#8b7f8c' : G.world.S.night ? '#b4cdf4' : '#ffffff'); G.life.clear(); G.storm.clear(); G.odd.clear(); clearProps(); L.events.forEach((e, i) => { if (e.t !== 'boss' && e.s < S.D - 60) S.done[i] = 1; }); G.block = null; G.halt = false; G.leaving = false; G.warned = {}; G.useP = 0; G.v = S.v; if (S.done.boss && !S.bossDead) delete S.done[L.events.findIndex((e) => e.t === 'boss')], delete S.done.boss;
  const P = G.player; P.place(-3.8); cx = P.x; lootG = new THREE.Group(); G.world.g.add(lootG);
  for (const o of L.loot) if (!S.got[o.id]) { const m = made(o.k); m.position.set(L.len + o.x, GROUND - .02, o.z); m.rotation.y = o.id * 1.7; if (o.k === 'crate' || o.k === 'chest') m.rotation.y = (o.id % 5 - 2) * .15; if (o.k === 'chest') { const d = model('lid', 'flat'); d.position.set(0, .52, -.35); m.add(d); } lootG.add(m); props.push({ ...o, loot: true, s: L.len + o.x, o: m }); }
  L.events.forEach((e, i) => { if (S.done[i]) return; if (e.t === 'block') { const m = made(G.world.L.block || 'barricade'); m.position.set(e.s, 0, 0); if (L.world === 3) m.rotation.y = -.75; G.world.g.add(m); props.push({ block: true, s: e.s, o: m, i }); } if (e.t === 'hooks') G.addHooks(e.s, e.n); });
  if (L.haven) { const h = HAVEN[WORLDS[L.world].id], r = rig(h.rig); r.o.position.set(L.len + 47, GROUND, LANES.meet); G.world.g.add(r.o); G.npc = { r, h, s: L.len + 47 }; }
  G.crew.start(at.leg || L.haven || S.tut !== null || (S.world === 0 && !S.leg) ? null : waiting()); G.jobs.start();
  G.cold = !!WORLDS[L.world].cold; if (S.D < 5) sfx.whistle(); G.state = 'play'; hud.close(); document.body.classList.add('playing'); hud.last = {}; if (G.tut) { const i = S.tut; G.tut.end(); S.tut = i; } G.tut = null; if (S.tut !== null && !side && !at.leg) { if (G.sEnd - S.D > 60) { L.events.forEach((e, i) => { S.done[i] = 1; }); for (const p of props.filter((q) => q.hook)) { p.o.removeFromParent(); p.post.removeFromParent(); } props = props.filter((q) => !q.hook); $('#msg').classList.remove('on'); G.tut = new Tutor(G); } else S.tut = null; } G.vines.start(); G.ash.start(); G.end.start(); G.spots.start(); at.leg ? G.job.clear() : G.job.start();
}
function clearProps() { for (const p of props) { p.o.removeFromParent(); p.post?.removeFromParent(); } props = []; lootG?.removeFromParent(); if (G.npc) { dropRig(G.npc.r); G.npc = null; } }
G.addHooks = (at, n) => { for (let q = 0; q < n; q++) { const s = at + q * 30, a = made('hook'), c = made('coal'); a.position.set(s, -.1, LANES.post); c.position.set(s, G.train.sack, LANES.hang); a.scale.y = (G.train.sack + .1) / 5.85; G.world.g.add(a, c); props.push({ hook: true, s, o: c, post: a }); } };
G.props = () => props; G.unprop = (p) => { props = props.filter((q) => q !== p); };
G.hooks = () => props.filter((p) => p.hook); G.loot = () => props.filter((p) => p.loot);
G.tutEnd = () => { G.tut?.end(); G.tut = null; if (G.push) G.settle(); save(); };
G.tutSkip = () => {
  if (practice.on) { location.reload(); return; }
  if (S.tut >= 7) { G.tutEnd(); return; }
  // the normal first ride, with its raiders
  G.tut.end(); G.tut = null; S.push = 0; S.done = {}; fade(() => { begin(); G.leg.events.forEach((e, i) => { if (e.s < S.D + 60) S.done[i] = 1; }); save(); });
};
const fade = (then, ms = 500) => { if (TEST) { then(); return; } G.state = 'wait'; $('#fade').classList.add('on'); setTimeout(() => { then(); setTimeout(() => $('#fade').classList.remove('on'), 60); }, ms); };
// the choice at a station
function stopMenu(tab = 'track') { G.state = 'menu'; document.body.classList.remove('playing'); const side = S.world >= WORLDS.length; hud.train(tab, side ? 'side' : S.leg === 0 && S.world > 0 ? 'haven' : 'stop'); }
function endLeg() {
  if (practice.on) { G.tutEnd(); fade(() => { G.state = 'menu'; document.body.classList.remove('playing'); hud.text('You are ready!', ['At every station you build your train and pick the next track.'], 'To the title', () => location.reload(), 'hills'); }); return; }
  const L = G.leg; S.stats.legs++; S.again = 0; S.at = 'stop'; S.v = 0; S.gap = Math.max(S.gap, 150); for (const u of S.train) u.fire = 0; G.life.clear(); G.odd.clear(); let letter; const job = G.job.end(); if (job) (job.ok ? sfx.chest : sfx.no)();
  if (L.side) S.sides++; else if (L.haven) { S.world++; S.leg = 0; S.hp = stat.health(); S.coal = Math.max(S.coal, COAL.haven); S.gap = DRIVE.gapStart; for (const u of S.train) u.hp = Math.max(u.hp, maxHp(u) * .7); } else { letter = LETTERS[WORLDS[L.world].id]?.[S.leg]; S.leg++; }
  G.hold = S.D; S.D = 0; S.push = 0; S.done = {}; S.got = {}; S.bossDead = false; S.haven = false; checkpoint(); save(); fade(() => { if (letter || job) { G.state = 'menu'; hud.text(job ? job.ok ? 'Mission done!' : 'Mission failed' : 'Found at the station', [...(job ? [hud.paid(job)] : []), ...(letter ? [letter] : [])], 'Go on', () => stopMenu()); } else stopMenu(); }, 700);
}
G.depart = (track, w) => { S.track = track; S.sw = w; S.task = S.world >= WORLDS.length ? offer(S.seed, w, 3, track, S.sides + 2) : offer(S.seed, S.world, S.leg, track); S.at = 'leg'; S.D = 0; S.push = 0; S.done = {}; S.got = {}; S.v = S.leg === 0 && S.world < WORLDS.length ? 0 : 8; S.fire = Math.max(S.fire, 60); S.warm = 100; S.charge = 1; S.ripe = 1; G.cannonT = 0; checkpoint(); save(); fade(() => begin()); };
G.hang = () => { const y = G.train.sack; for (const p of props) if (p.hook && !p.got) { p.o.position.y = y; p.post.scale.y = (y + .1) / 5.85; } };      // the sacks hang as high as your highest roof needs
G.rebuilt = () => { G.train.build(); G.hang(); G.spots.hang(); hud.build(); G.jobs.start(); G.job.start(); };
// a wagon was put on another one or taken down: you wait in the cab meanwhile
G.stacked = () => { G.rebuilt(); if (G.player.on !== 'ground') G.player.place(-3.8); for (const c of G.crew.m) { c.fix = undefined; c.y = FLOOR; c.lv = 0; c.x = Math.max(c.x, G.train.tail + .5); } save(); };
// column i is gone: everything behind it moves up
G.sold = (i) => {
  for (const b of G.life.bolts) if (b.in && !b.in.o && !b.in.ground) b.gone = true;
  const T = G.train, P = G.player, L = G.life, a = gapX(i - 1), b = gapX(i), up = (x) => (x > a ? x : x > b ? a : x + PITCH); G.useP = 0;
  if (P.on !== 'ground') { P.x = up(P.x); P.i = T.gate(P.x).i; } for (const c of G.crew.m) { c.x = up(c.x); c.fix = undefined; if (c.to) c.to = up(c.to); }
  for (const f of L.foes) if (!f.car && f.st !== 'dead') { f.x = up(f.x); if (f.to) f.to[0] = up(f.to[0]); L.target(f); } for (const c of L.cars) { c.to = up(c.to); c.i = Math.min(c.i, T.m - 1); } for (const q of L.bombs) { q.x = up(q.x); q.to[0] = up(q.to[0]); q.ring.position.x = q.to[0]; }
};
G.endLeg = () => endLeg();
G.keep = () => { if (G.state === 'film' || G.state === 'title' || G.state === 'load' || S.at !== 'leg') return; S.v = S.D < 5 ? S.v : Math.max(3, G.v); save(); };

// ---------- things other files call
G.test = TEST; G.say = (t, s, face) => hud.say(t, s, face);
const tip = (k, t = TIPS[k], s = 5) => { if (S.seen[k]) return false; S.seen[k] = 1; hud.say(t, s); return true; };
const warn = (k, t, s = 4) => { if ((G.warned[k] || -99) > G.t - 14) return; G.warned[k] = G.t; hud.say(t, s); sfx.warn(); };
G.canLeave = () => G.v < DRIVE.crawl + 1.6 && S.D > G.sEnd - 40 && !G.leaving;
G.goNow = () => { G.now = 1; };
G.screen = (x, y, z = 1) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; };
G.got = (o, x, y) => { const t = Object.entries(o).map(([k, n]) => `+${n} ${k === 'coal' ? 'Coal' : MATS[k]}`); if (t.length) hud.pop(...G.screen(x, y), t.join('<br>')); };
G.alarm = (what, i) => { if (what === 'snowed') warn('snowed', TIPS.snowed, 3); if (what === 'fire') warn('fire' + i, `The ${UNITS[S.train[i].k].name.toLowerCase()} ${TIPS.fire}`); };
G.bossDown = () => { S.bossDead = true; const g = give({ gold: 4, gears: 6, iron: 10 }); G.got(g, G.player.x, G.player.y + 2); if (S.world === 4) S.gap = DRIVE.gapMax; G.say(S.world === 4 ? 'The Dusk lets go of your train! There is a tower ahead...' : 'It is over. The way to the Haven is free!', 5); G.life.cars.forEach((c) => (c.leave ||= c.t)); G.life.giveUp(); G.settle(); save(); };
// the station stands still again
G.settle = () => { if (!G.push) return; G.world.settle(); for (const p of props) if (p.loot) { p.s = G.sEnd + p.x; } lootG.position.x = G.push; if (G.npc) { G.npc.s += G.push; G.npc.r.o.position.x = G.npc.s; } G.push = 0; for (const p of props) if (p.loot) p.o.position.x = p.s - lootG.position.x; };
G.breakBlock = (shot) => { const b = G.block; if (!b) return; G.fx.boom(b.x, 1.2, 0); for (let i = 0; i < 12; i++) G.fx.dust(b.x + Math.random() * 3, 1 + Math.random() * 2, 1, G.world.L.snow ? G.world.L.dust : [.5, .36, .22], { vy: 5 * Math.random(), vx: 6 * Math.random() }); b.p.o.removeFromParent(); props = props.filter((q) => q !== b.p); S.done[b.p.i] = 1; G.block = null; if (shot) G.got(give({ wood: 3 }), Math.min(b.x, 8), 3); };
G.closeMenu = () => { hud.close(); G.state = 'play'; };
G.photo = (px, w, h, y) => G.train.photo(px, () => view.mini(G.train.g, gapX(G.train.m - 1), y, w, h, px));
G.setLook = (v) => { look.style = v; store('lasttrain_style', v); resize(); };
// changes at once, wherever you are
G.setQuality = (q) => { store('lasttrain_q', q); G.quality = q; G.world.setQuality(q); amount(); };
const amount = () => { const q = G.quality; G.fx.most(q ? 520 : 260); G.snow.most(q ? 620 : 330); G.dusk.most(q ? 90 : 55); };

function fail(why) {
  if (G.state !== 'play') return; G.state = 'over'; sfx.lose(); letGo(); if (G.tut) { const i = Math.min(S.tut, 7); G.tut.end(); G.tut = null; S.tut = i; } const D = S.D, r = lose(why === 'fire'), T = { dusk: 'The Dusk has caught you', health: 'You passed out', cold: 'You froze', missed: 'The train left without you', fire: 'The fire is out' }[why]; if (r.how !== 'wagon') G.hold = D;
  const t = r.how === 'station' ? ['You wake up at the last station. What you collected since then is gone. Your wagons and your gear are still there.'] : r.how === 'wagon' ? [`You make it back to the cab. But the ${UNITS[r.unit.k].name.toLowerCase()} at the end of the train is gone.`] : why === 'fire' ? ['Nobody can light it again out here. People pull your train back to the last Haven. Your wagons are still there, but what you collected on this leg is gone.'] : ['There is nothing left behind the engine. You roll back to the last Haven, and people there give you an old wagon.']; save();
  const go = () => { G.state = 'menu'; hud.text(T, t, 'Get up', () => { if (r.how === 'wagon') { G.life.foes.concat().forEach((f) => { f.gone = true; f.car = null; f.r.o.visible = false; dropRig(f.r); }); G.life.foes = []; for (const c of G.life.cars) { c.o.removeFromParent(); if (c.h) dropRig(c.h); } G.life.cars = []; G.life.bombs.forEach((b) => (b.gone = true)); S.D = D; G.rebuilt(); G.player.place(-3.8); G.state = 'play'; if (why === 'missed') G.leaving = true; save(); } else { if (r.how === 'haven') S.at = 'leg'; begin(); } }, why === 'dusk' ? 'lost' : r.how === 'haven' ? 'haven' : ''); }; if (TEST) go(); else { $('#fade').classList.add('red'); setTimeout(() => { $('#fade').classList.remove('red'); go(); }, 1300); }
}

// ---------- what you can do where you stand
function interact(dt) {
  const P = G.player, T = G.train; G.near = null; let n = null;
  const foeNear = G.life.foes.some((f) => !f.car && f.st !== 'dead' && Math.abs(f.x - P.x) < 2 && Math.abs(f.y - P.y) < 1.5);
  if (P.on === 'train' && P.air < .15 && !foeNear) n = G.odd.near(); if (n);
  else if (P.on === 'ground') {
    const s = S.D + P.x; let best = 1.25; for (const p of props) if (p.loot && (p.k === 'crate' || p.k === 'chest') && Math.abs(p.s - s) < best) { best = Math.abs(p.s - s); n = { label: p.k === 'crate' ? 'Open the crate' : 'Open the chest', word: 'Open', hold: p.k === 'crate' ? .45 : 1, done: () => openBox(p) }; }
    if (G.npc && Math.abs(G.npc.s - s) < 1.6) n = { label: `Talk to ${G.npc.h.who}`, word: 'Talk', tap: () => { G.state = 'menu'; hud.text(G.npc.h.who, G.npc.h.lines, 'Goodbye', () => { G.state = 'play'; if (!S.seen['gift' + S.world]) { S.seen['gift' + S.world] = 1; G.got(give({ gears: 3, wood: 8 }), P.x, 2); sfx.chest(); save(); } }, 'haven'); } };
    n ||= G.end.ground(); n ||= G.spots.ground(); const gu = G.crew.guest; if (gu && Math.abs(gu.s - s) < 1.7) n = { label: `Take ${CREW[gu.k].name} aboard (${CREW[gu.k].job})`, word: 'Come!', tap: () => { G.crew.join(); save(); } };
    const g = T.gate(P.x); if ((!n || P.vx > 1 && !G.useP) && g.d < 1 && P.y < .8) n = { label: 'Get on the train', word: 'Get on', tap: () => P.board(g) };
  } else if (P.on === 'train' && P.air < .15 && !foeNear) {
    const g = T.gate(P.x), i = T.unitAt(P.x, P.y), u = S.train[i], c = centre(i), low = P.y < 3 || P.inside;
    if (P.y < 3 && g.d < .75 && (G.canLeave() || G.halt)) n = { label: 'Get off', word: 'Get off', tap: () => P.leave(g) };
    else if (u.fire > 0) n = { label: 'Put out the fire', word: 'Put out', hold: 1.3, act: 'work', done: () => { u.fire = 0; sfx.douse(); for (let q = 0; q < 14; q++) G.fx.steam(c + (Math.random() - .5) * 5.6, P.y + .5, .5, { vy: 2 }); } };
    else if ((n = G.vines.near()));
    else if (low) {
      if (i === 0) { if ((n = G.end.cab())); else if (G.halt && G.leg.haven) n = { label: 'Pull the whistle and leave', word: 'Leave', hold: .8, done: () => { sfx.whistle(1); endLeg(); } }; else if (P.x > -4.35) { if (S.fire <= 0) n = { label: 'The fire is out', word: 'Out', tap: () => sfx.no() }; else if ((n = G.ash.near())); else if (S.coal >= 1) n = { label: G.held ? 'Shovel to go faster' : S.fire > 100 ? 'Hot enough' : 'Shovel coal', word: 'Shovel', hold: .62, act: 'shovel', soft: S.fire > 100, done: () => { S.coal = Math.floor(S.coal); const d = { coal: S.coal, fire: S.fire }; shovel(d, S.gear.shovel, G.ash.heat); S.coal = d.coal; S.fire = d.fire; G.cap = undefined; S.stats.coal++; sfx.shovel(); G.fx.sparks(-2.9, 1.9, .5, 7, { vx: -3 }); for (let q = 0; q < 3; q++) G.fx.fire(-2.85, 1.7, .3); } }; else if (S.mats.wood >= DRIVE.log[0]) n = { label: `No coal! Burn ${DRIVE.log[0]} wood`, word: 'Burn', hold: .62, act: 'shovel', done: () => { const d = { fire: S.fire }; logs(d, S.mats); S.fire = d.fire; G.cap = undefined; sfx.shovel(); G.fx.sparks(-2.9, 1.9, .5, 9, { vx: -3 }); for (let q = 0; q < 4; q++) G.fx.fire(-2.85, 1.7, .3); } }; else n = { label: 'No coal left. Jump for the sacks over the track', word: 'Empty', tap: () => { G.cap = undefined; sfx.no(); } }; } }
      if (!n && !wear(u)) n = G.spots.near(i, u, P.x - c);
      if (!n && !wear(u) && Math.abs(P.x - c) < 1.7) { if (u.k === 'workshop' && G.halt) n = { label: 'Make gear', word: 'Make', tap: () => { G.state = 'menu'; hud.train('gear', 'rest'); } }; else if (u.k === 'storage') n = { label: 'Look at the train and the cargo', word: 'Look', tap: () => { G.state = 'menu'; hud.train('wagons', G.halt ? 'rest' : null); } }; else if (u.k === 'sleeper' && S.hp < stat.health() - 1) n = { label: 'Rest', word: 'Rest', hold: 99, rest: 1 }; else n = G.jobs.near(u); }
      if ((!n || n.soft) && wear(u)) { const cost = lvl('workshop') ? .5 : 1, slow = S.mats.wood < 1; n = { label: `Repair the ${UNITS[u.k].name.toLowerCase()}${slow ? ' (slow, no wood)' : ''}`, word: 'Repair', hold: slow ? .9 : .45, act: 'work', done: () => { u.hp = Math.min(maxHp(u), u.hp + 13); G.woodDebt = (G.woodDebt || 0) + (slow ? 0 : cost * .5); while (G.woodDebt >= 1) { G.woodDebt--; S.mats.wood = Math.max(0, S.mats.wood - 1); } sfx.repair(); G.fx.sparks(P.x + P.face * .5, P.y + 1, .9, 4); } }; }
    }
  }
  G.near = n; P.act = ''; if (!n) { G.useP = 0; return; }
  if (n.tap) { G.useP = 0; if (hit('use')) { sfx.ui(); n.tap(); } return; }
  if (inp.use && !n.soft) { P.act = n.act || ''; n.work?.(); if (n.act === 'shovel') { P.face = 1; P.x = damp(P.x, DIG, 8, dt); } if (n.rest) { if (G.dark > 0) return; S.hp = Math.min(stat.health(), S.hp + UNITS.sleeper.rest[lvl('sleeper') - 1] * dt); G.useP = S.hp / stat.health(); if ((G.restT = (G.restT || 0) - dt) < 0) { G.restT = .9; sfx.rest(); } return; } G.useP += dt / n.hold; if (G.useP >= 1) { G.useP = 0; n.done(); } } else { G.useP = n.wait ?? 0; if (n.wait === 1) G.useP = 0; }
}
function openBox(p) { const o = open(p.k, p.id, G.leg.seed, G.leg.world), g = give(o); S.got[p.id] = 1; props = props.filter((q) => q !== p); p.o.removeFromParent(); (p.k === 'crate' ? sfx.crate : sfx.chest)(); for (let i = 0; i < 9; i++) G.fx.dust(p.s - S.D, .4, p.z, [.62, .44, .27], { vy: 3 * Math.random(), vx: 4 * (Math.random() - .5) }); G.got(g, p.s - S.D, 1.3); if (!Object.keys(g).length) hud.say(TIPS.full); }

// ---------- what happens on the way
function events(dt) {
  const L = G.leg, D = S.D, P = G.player, T = G.train;
  L.events.forEach((e, i) => {
    const d = e.s - D;
    if (e.t === 'tunnel') { if (d < 230 && d > 0 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; sfx.whistle(); hud.say(TIPS.tunnel, 4); } }
    else if (e.t === 'bridge') { if (d < 210 && d > 0 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; if (e.burn) { hud.say(TIPS.burn.replace('{n}', Math.ceil(FAST_BRIDGE)), 6); sfx.warn(); } else { hud.say(L.world === 1 ? TIPS.bridge : TIPS.bridge0, 5); if (L.world === 1) sfx.warn(); } } if (e.burn) burning(e, i, d, dt); else if (L.world === 1 && d < 0 && D + T.tail < e.s + e.len && G.v > SAFE_BRIDGE + .4) { G.shake = Math.max(G.shake, .3); G.bt = (G.bt || 0) - dt * (G.v / 9); if (G.bt < 0) { G.bt = .55; sfx.creak(); T.hurt((Math.random() * T.n) | 0, 5); warn('fast', 'Too fast for this bridge! {brake} to brake!', 2); } } }
    if (S.done[i]) return;
    if (e.t === 'odd' && d < 0) { S.done[i] = 1; G.odd.start(e.k); }
    if (e.t === 'embers' && d < 0) { S.done[i] = 1; G.odd.start('embers'); }
    if (e.t === 'raid' && d < 0) { S.done[i] = 1; G.life.raid(e); tip(TIPS[e.by] ? e.by : e.by === 'sled' ? 'sled' : 'raid') || hud.say(e.by === 'wolves' ? 'Wolves!' : e.by === 'dead' ? 'The dead are climbing aboard!' : e.by === 'apes' ? 'Apes!' : e.by === 'drop' || e.by === 'birds' ? TIPS[e.by] : e.by === 'sled' ? TIPS.sled : e.by === 'horse' ? 'Riders! They throw dynamite.' : 'Raiders are coming!', 3); }
    else if (e.t === 'hooks' && d < 200 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; tip('hooks', TIPS.hooks, 7) || hud.say('Coal sacks ahead!', 3); } else if (e.t === 'boss' && d < 0) { S.done[i] = 1; S.done.boss = 1; G.life.boss = makeBoss(G, e.boss); sfx.horn(); const b = 'boss-' + e.boss; if (!S.seen[b]) { S.seen[b] = 1; G.state = 'menu'; hud.boss(e.boss, G.life.boss.K.name, { plough: TIPS.snow, ape: TIPS.king, dusk: TIPS.night }[e.boss] || TIPS.bomb, () => { G.state = 'play'; }); return; } hud.say(G.life.boss.K.name + '!', 3); setTimeout(() => G.life.boss && hud.say({ plough: TIPS.snow, ape: TIPS.king, dusk: TIPS.night }[e.boss] || TIPS.bomb, 6), TEST ? 0 : 3500); }
  });
  if (G.life.boss?.alive || G.tut?.hold) { const n = G.v * dt; G.push += n; S.push += n; G.sEnd += n; G.world.push(n); lootG.position.x = G.push; if (G.npc) G.npc.r.o.position.x = G.npc.s + G.push; }
  // roadblocks
  const b = props.find((p) => p.block); if (b) { const x = b.s - D; G.block = x < 260 ? { x, p: b } : null; if (x < 240 && !G.warned['b' + b.i]) { G.warned['b' + b.i] = G.t; hud.say(G.world.L.snow ? TIPS.drift : G.world.id === 'city' ? TIPS.trunk : G.world.L.ash ? 'Half cold lava on the rails! Slow down with {brake}.' : TIPS.block, 5); sfx.warn(); } if (x < 6.8) { const f = clamp((G.v - 5) / 9), pl = has('engine').lv > 2 ? .35 : 1; sfx.crash(); G.shake = 1.2 * f + .2; T.hurt(0, (4 + 38 * f) * pl); G.v *= 1 - .6 * f; if (P.on === 'train' && f > .4) P.vx = 6; G.breakBlock(false); } } else G.block = null;
  // tunnels sweep the roofs
  const inn = (x) => G.world.holes.some(([a, c]) => D + x > a && D + x < c); const high = G.world.tall ? 6 : 3; if (P.y > high && P.on !== 'ground' && inn(P.x)) { P.inv = 0; P.hurt(38); const g = T.gate(P.x); P.on = 'train'; P.x = g.x; P.y = 2; P.vy = 0; sfx.crash(); G.shake = 1; } for (const f of G.life.foes) if (!f.car && f.y > high && f.st === 'walk' && inn(f.x)) G.life.damage(f, 99, -1);
  // sacks of coal over the roofs
  for (const p of props) if (p.hook && !p.got) { const x = p.s - D; if (Math.abs(x - P.x) < 1.25 && P.y > T.sack - 1.6 && P.on !== 'ground') { p.got = 1; G.job.sack(); p.o.removeFromParent(); G.got(give({ coal: COAL.hook }), P.x, P.y + 2); sfx.coal(); } }
  // loot that you just run over
  if (P.on === 'ground') for (const p of [...props]) if (p.loot && p.k !== 'crate' && p.k !== 'chest' && Math.abs(p.s - D - P.x) < .85 && P.y < 1.2) { const g = give({ [p.k]: p.n }); if (Object.keys(g).length) { S.got[p.id] = 1; props = props.filter((q) => q !== p); p.o.removeFromParent(); (p.k === 'coal' ? sfx.coal : sfx.take)(); G.got(g, P.x, 1.8); } else if (!(G.fullT > G.t)) { G.fullT = G.t + 5; hud.say(p.k === 'coal' ? 'The tender is full.' : TIPS.full, 3); } }
}
// a bridge on fire: the slower you are, the more of your wagons catch it. Behind you it falls down
function burning(e, i, d, dt) {
  const T = G.train, D = S.D; if (d > 70 || D + T.tail > e.s + e.len + 60) return; const a = Math.max(e.s - D, cx - 26), b = Math.min(e.s + e.len - D, cx + 26); if (b > a) for (let n = dt * 200; n > 0; n--) if (Math.random() < n) { const x = a + Math.random() * (b - a); G.fx.fire(x, -.2, Math.random() < .7 ? 2.2 : -2.4, { s: .8 + Math.random() * .9, l: .55, vy: 2 + Math.random() * 3, drift: 1 }); if (Math.random() < .12) G.fx.smoke(x, 1, 2, .8, { s: .5, l: 1.2, drift: 1 }); }
  if (d < 0 && D + T.tail < e.s + e.len && (G.burnT = (G.burnT ?? .8) - dt) < 0) { G.burnT = .9; if (G.v < FAST_BRIDGE && Math.random() < .25 + (FAST_BRIDGE - G.v) / 7) { const L = S.train.map((u, q) => q).filter((q) => S.train[q].hp > 0 && S.train[q].fire <= 0 && centre(q) + D > e.s && centre(q) + D < e.s + e.len), q = L[(Math.random() * L.length) | 0]; if (q !== undefined) { S.train[q].fire = 1; sfx.ignite(); G.alarm('fire', q); } } }
  if (D + T.tail > e.s + e.len + 4 && !S.done['f' + i]) { S.done['f' + i] = 1; sfx.crash(); sfx.boom(); G.shake = Math.max(G.shake, .5); S.gap = Math.min(DRIVE.gapMax, S.gap + 45); hud.say(TIPS.burnEnd, 4); }
}
function station(dt) {
  const L = G.leg, D = S.D, P = G.player, T = G.train, s = G.sEnd, first = !G.warned.st; G.crawl = false; G.stopIn = undefined; if (G.life.boss) return;
  if (L.zeds && !G.warned.zeds && D > s - 70) { G.warned.zeds = 1; G.life.lurk(L.zeds, s); tip('zeds', TIPS.zeds, 6); }
  // it rolls through the station up to the end mark and then goes fast again. In a Haven it stands until you pull the whistle
  const at = L.haven ? s + 62 : s + MARK; if (D < (L.haven ? at - 8 - G.v * G.v / (2 * DRIVE.halt) : s + ROLL - slowing(G.v))) return;
  if (!G.leaving) { G.crawl = true; if (L.haven) G.stopIn = Math.max(0, at - D); }
  if (first) { G.warned.st = G.t; sfx.bell(); sfx.whistle(1); tip('station', TIPS.station, 7) || hud.say(G.crew.guest ? TIPS.guest : L.haven ? L.name : `${L.name}. Get off and grab what you can!`, 4); }
  if (L.haven) { if (!G.halt && G.v < .1 && G.stopIn < .5) { G.halt = true; S.haven = true; G.life.giveUp(); sfx.arrive(); hud.say(G.end.on ? "World's End. The lamp of the lighthouse is out... Get off and talk to the keeper." : TIPS.haven, 8); save(); } return; }
  if (!G.leaving) {
    const old = G.stand || 99; G.stand = D < s + ROLL - 3 ? 0 : Math.max(.01, (at - D) / DRIVE.crawl); if (old === 99 && G.stand) { sfx.douse(); for (let i = 0; i < 16; i++) G.fx.steam(3 + Math.random() * 2, .8, 1.4, { vz: 2, vy: 1, s: .5, l: 1 }); }
    if (old > 7 && old < 99 && G.stand <= 7) { sfx.whistle(1); hud.say(P.on === 'ground' ? 'All aboard! At the end mark the train goes fast again.' : 'All aboard!', 4); }
    if (D >= at || G.now) { G.now = 0; G.stand = 0; G.leaving = G.t; G.crawl = false; G.stopIn = undefined; sfx.whistle(1); sfx.bell(); if (P.on === 'ground') { hud.say('Full steam! Get on!', 4); sfx.warn(); } }
  }
  G.world.signal(!!G.leaving);
  if (P.on === 'ground' && P.x < T.tail - 34) { fail('missed'); return; }
  if (G.leaving && P.on !== 'ground' && (P.on !== 'climb' || G.t - G.leaving > 5) && G.t - G.leaving > 2.6 && G.v > 1 && S.fire > 0) endLeg();
}
// the Dusk eats whoever stands in it, on the train and beside it
const duskAt = () => Math.min(front(S.gap, G.train.tail), G.leg?.haven ? G.sEnd - 34 - (G.hold ?? S.D) : 99);
function dusk(dt) {
  const P = G.player; if (G.halt || G.tut || G.leg.practice || P.x >= duskAt() - 1.5) { G.dark = 0; return; }
  const old = G.dark || 0; G.dark = old + dt; S.hp -= DRIVE.eat * dt; G.sinceHit = 0; warn('eaten', TIPS.eaten, 4); if (Math.floor(old * 1.6) !== Math.floor(G.dark * 1.6) || !old) { P.r.flash = 1; sfx.ouch(); }
}
// the cold of the White North
function cold(dt) {
  if (!G.cold) return; const P = G.player, T = G.train, s = S.D + P.x - G.world.shift, roof = P.on !== 'ground' && P.y > 3 && !P.inside, i = T.unitAt(P.x, P.y), u = S.train[i], out = P.on === 'ground' ? COLD.ground : roof ? COLD.roof : T.roof(P.x) === null ? COLD.open : COLD.inside;
  let k = -out * (G.world.S.night ? COLD.night : 1) * COLD.coat[S.gear.coat - 1] * (S.fed > 0 ? .5 : 1); if (P.on !== 'ground' && !roof) { if (P.x > -6 && S.fire > 5) k = COLD.firebox * clamp(.35 + S.fire / 70); else if (u.k === 'sleeper' && !wear(u) && T.roof(P.x) !== null) k = COLD.sleeper; } if (P.on === 'ground' && G.world.fires.some((f) => Math.abs(f - s) < 1.9)) k = COLD.basket; if (G.halt) k = Math.max(k, 6);      // a Haven is warm
  S.warm = clamp(S.warm + k * dt, 0, 100); if (S.D > 60 && S.warm < 97) tip('cold', TIPS.cold, 8); if (S.warm < 30 && k < 0) warn('cold', TIPS.cold2, 4);
  if (S.warm <= 0) { S.hp -= COLD.hurt * dt; G.sinceHit = 0; } if (k > 5 && S.warm < 99 && Math.random() < dt * 5) G.fx.steam(P.x, P.y + 1.5, P.z + .3, { s: .2, a: .25, l: .7 }); if (out > 1 && Math.sin(G.t * 2.4) > .93 && Math.random() < dt * 30) G.fx.steam(P.x + P.face * .4, P.y + 1.55, P.z + .2, { s: .12, a: .4, l: .6, vy: .4, vx: P.face });
}
// says it when something breaks, and what that means
function worn() {
  S.train.forEach((u, i) => {
    const k = wear(u), old = u.w || 0; if (k > old) { const n = UNITS[u.k].name.toLowerCase(); if (k > 1) { sfx.crash(); sfx.warn(); G.shake = Math.max(G.shake, .7); G.warned['worn' + i] = G.t; hud.say(i ? `The ${n} is broken! ${UNITS[u.k].broken} Repair it with {use}.` : TIPS.engine, 6); G.fx.smoke(centre(i), 4.3 + lift(i), .5, .9, { s: .6, l: 1.2, grow: .7 }); for (let q = 0; q < 10; q++) G.fx.sparks(centre(i) + (Math.random() - .5) * 6, 2.5 + lift(i), 1.6, 2); } else warn('worn' + i, i ? u.k === 'tender' || u.k === 'storage' ? `The ${n} is damaged. Repair it before it breaks!` : `The ${n} is damaged and does not work. Repair it!` : 'The engine is damaged. Repair it at the back of the cab!', 4); }
    u.w = k;
  });
}
let saveT = 0, autoT = 0;
function play(dt) {
  const P = G.player; S.stats.time += dt; if (hit('pause')) { G.state = 'menu'; hud.pause(); return; } if (hit('train')) { G.state = 'menu'; hud.train('wagons', G.halt ? 'rest' : null); return; } if (hit('mute')) hud.say(toggleMute() ? 'Sound off' : 'Sound on', 1.5);
  const e = has('engine'), d = { fire: S.fire, coal: S.coal, v: G.v, gap: S.gap, D: S.D, cap: G.cap }; if (G.vent && !inp.brake && G.held) tip('held'); G.vent = inp.brake; if (G.jobs.boost > 0 && !inp.brake) d.cap = undefined;
  drive(d, { n: S.train.length, engine: e.lv, boiler: S.boiler, dead: S.train.filter((u) => u.hp <= 0).length, brake: inp.brake, stop: G.stopIn, roll: G.crawl && !G.leg.haven, go: G.leaving && P.on !== 'ground', cold: S.fire <= 0 && !G.halt, halt: G.halt, out: S.D < 70, slow: S.D < 40, boost: G.jobs.boost > 0, dusk: stat.dusk(), surge: G.storm.on, hunger: DRIVE.hunger[+S.hard], slack: G.life.boss ? .75 : DRIVE.slack[+S.hard], engineHp: e.hp / maxHp(e), vines: G.vines.sum + (G.life.boss?.drag || 0) }, dt); Object.assign(S, { fire: G.halt ? Math.max(d.fire, 40) : d.fire, gap: d.gap, D: d.D }); G.v = d.v; G.cap = d.cap; G.held = G.cap !== undefined && S.fire > 12;
  if (d.hot) { G.hotT = (G.hotT || 0) + dt; if (G.hotT > 1.5) G.train.hurt(0, 5 * dt); warn('hot', TIPS.hot, 3); } else G.hotT = 0; if (S.fire < 24 && S.fire > 0 && !G.halt) { warn('low', S.coal < 1 ? S.mats.wood >= DRIVE.log[0] ? 'No coal left! Burn wood, or jump for the sacks!' : 'No coal and no wood left! Jump for the sacks!' : TIPS.low, 3); if (S.fire < 12 && (G.dieT = (G.dieT || 0) - dt) < 0) { G.dieT = 1.6; sfx.warn(); } }
  if (S.fire < DRIVE.steam && S.fire > 0 && !G.halt && !G.tut && ['cannon', 'crane', 'generator', 'greenhouse'].some(has)) tip('steam', TIPS.steam, 6); else if (S.fire >= DRIVE.bright && S.gap < 110 && !G.tut) tip('bright', TIPS.bright, 6);
  if (S.fire <= 0 && !G.halt) {     // the end: the train runs out, and the Dusk takes it
    if (!G.coldT) { sfx.douse(); sfx.whistle(1); hud.say('The fire is out. The train rolls to a stop...', 6); for (let i = 0; i < 40; i++) G.fx.steam(-3 + Math.random() * 7, 1.4 + Math.random() * 3, .8, { vz: 1, vy: 2, s: .7, l: 2 }); } if ((G.coldT += dt) > 5) return fail('fire');
  } if (S.gap < 90 && !G.halt) warn('dusk', TIPS.dusk, 3);
  if (hit('hit') && !G.spots.throwKeg()) G.life.attack(); if (hit('bow')) G.life.bow(); if (S.gear.bow && G.life.cars.length) tip('bow', TIPS.bow, 6); interact(dt); if (G.state !== 'play') return; P.step(dt); G.life.step(dt); G.crew.step(dt); G.jobs.step(dt); G.vines.step(dt); G.ash.step(dt); G.end.step(dt); G.spots.step(dt); G.odd.step(dt); events(dt); G.storm.step(dt); if (G.state !== 'play') return; G.job.step(dt); station(dt); if (G.state !== 'play') return; G.tut?.step(dt);
  if (!G.tut && !G.halt && !G.stand && S.fire > 0 && S.D > 90 && S.D < 260 && G.v > 4) { const n = count(G.leg); for (const [k, at] of [['n2', 2], ['n4', 4], ['n6', 6], ['n12', 12]]) if (n >= at && n < at + 2) tip(k, TIPS[k], 6); }
  worn();
  S.train.forEach((u, i) => { if (u.fire > 0) { u.hp = Math.max(0, u.hp - 3 * dt); if (u.hp <= 0) u.fire = 0; } else if (lvl('workshop') > 2 && u.hp > 0 && G.jobs.steam) u.hp = Math.min(maxHp(u), u.hp + .9 * dt); });
  // the cannon looks for a target twice a second as soon as it is loaded; level 3 fires a second ball right after the first
  const gl = lvl('cannon'); if (gl && G.jobs.steam) G.life.track(); G.cannonT = Math.max(0, (G.cannonT || 0) - dt); if (gl && !G.cannonT && G.jobs.steam && (autoT -= dt) < 0) { autoT = .5; if (G.life.cannon()) { G.second = gl > 2 && !G.second; G.cannonT = G.second ? .45 : UNITS.cannon.load[gl - 1]; } else G.second = false; }
  G.sinceHit += dt; if (G.sinceHit > 9) S.hp = Math.min(stat.health(), S.hp + .8 * dt); cold(dt); dusk(dt); if (S.hp <= 0 && S.food > 0) { S.food--; S.hp = 40; S.warm = Math.max(S.warm, 40); P.inv = 1.6; sfx.chest(); hud.pop(...G.screen(P.x, P.y + 2), '+40'); hud.say(TIPS.saved, 3); } if (S.hp <= 0) return fail(G.dark > 0 ? 'dusk' : G.cold && S.warm <= 0 ? 'cold' : 'health'); if ((saveT += dt) > 5) { saveT = 0; G.keep(); }
}
function step(dt) {
  G.t += dt; time.value = G.t; readInput(); wind.value = 1; const P = G.player, T = G.train;
  if (G.state === 'play') play(dt); else if (G.state === 'film') G.end.play(dt); else if (G.state === 'title') { G.v = 12; S.D += G.v * dt; S.fire = 60; pose(P.r, 'shovel', dt, { p: (G.t * .8) % 1, face: 1 }); P.r.o.position.set(-3.6, FLOOR, .4); G.crew.idle(dt); } else if (G.state === 'menu' && hud.menu && hit('pause') && hud.menu !== 'text' && !hud.stop && hud.menu === 'pause') G.closeMenu(); else if (G.state === 'menu' && hud.menu === 'train' && (!hud.stop || hud.stop === 'rest') && (hit('pause') || hit('train'))) G.closeMenu();
  const live = G.state === 'play' || G.state === 'title' || G.state === 'film', q = live ? dt : 0; const inside = G.state !== 'title' && P.inside || (G.state === 'title' ? Math.sin(G.t * .25) > -.2 : P.on !== 'ground' && P.y < 3.2 && P.on !== 'climb' || (P.on === 'climb' && P.y < 2.4)), upper = inside && G.state !== 'title' && P.y > 3;
  if (q && G.world.fires) for (const f of G.world.fires) { const x = f + G.world.shift - S.D; if (x > -70 && x < 40 && Math.random() < q * 22) G.fx.fire(x + (Math.random() - .5) * .3, .75, 2, { s: .35, l: .45, drift: 1 }); if (x > -70 && x < 40 && Math.random() < q * 3) G.fx.smoke(x, 1.4, 2, .5, { s: .3, l: 1.4, a: .3, vy: 1.4, drift: 1 }); }
  if (q) { T.step(q, G.t, G.v, G.state === 'title' ? [inside, inside] : [inside && !upper, upper], P.x, P.y); G.fx.step(q, G.v); } if (G.npc) { const d = P.x - (G.npc.s + G.push - (G.hold ?? S.D)); pose(G.npc.r, 'idle', dt, { face: d < 0 ? -1 : 1 }); }
  if (G.v > 8 && q && Math.random() < q * 5) { G.fx.dust(-Math.random() * T.len, -.2, 1.8, G.world.L.dust, { a: .2 }); }
  // camera
  const g = G.tall, title = G.state === 'title', want = title ? (g ? 46 : 31) : (g ? 37 : 23) + (G.life.boss ? (g ? 5 : 7) : 0), tx = title ? -12 + Math.sin(G.t * .12) * 5 : P.x + P.face * 1.4 + (G.block && P.y > 3 ? 3 : 0), ty = title ? 3.4 : (P.on === 'ground' || inside ? 2.6 + (upper ? UP : 0) : P.on === 'climb' && T.two(P.i) ? Math.max(4.6, P.y + .8) : P.y > 6 ? 4.6 + UP : 4.6) + (G.life.boss?.K.tall ? .8 : 0); cx = Math.abs(cx - tx) > 40 ? tx : damp(cx, tx, 3.2, dt); cy = damp(cy, ty, 3.5, dt); if (Math.abs(cy - ty) < .03) cy = ty; if (G.end.film) { const f = G.end.view(); cx = damp(cx, f.x, 2, dt); cy = damp(cy, f.y, 2, dt); dist = damp(dist, f.d, 2, dt); } else dist = damp(dist, want, 2.2, dt); if (Math.abs(dist - want) < .06) dist = want; zoom = dist !== want; G.shake = Math.max(0, G.shake - dt * 2.2); const s = G.shake * G.shake * .22; cam.position.set(cx + (Math.random() - .5) * s, cy + (g ? 4.4 : 2.6) + (Math.random() - .5) * s, dist); cam.lookAt(cx, cy - (g ? 1.4 : 0), 0);
  mat('glow', 'train').color.setScalar(1.7 * clamp(G.lamps = damp(G.lamps ?? 1, S.fire <= 0 ? .12 : S.fire < DRIVE.steam ? .45 : S.fire >= DRIVE.bright ? 1.15 : 1, 3, dt), .1, 1.2));      // the lamps of the train shine as bright as the fire
  const D = G.hold ?? S.D, tun = G.world.holes?.some(([a, b]) => D + cx > a && D + cx < b) ? 1 : 0; G.storm.look(live ? dt : 0); G.odd.look(live ? dt : 0); G.folk.step(live ? dt : 0, D); G.vines.look(); G.spots.pose(); G.world.frame(dt, G.t, D, cam, cx, S.gap, tun, Math.max(G.storm.near, G.odd.dark, G.life.boss?.dark || 0, G.dark > 0 ? 1 : 0) * (1 - (G.world.dawn || 0)) * (1 - tun), G.storm.lit); G.snow.step(G.t, D, cx, G.world.L.snow || G.world.L.ash && !G.world.dawn ? 1 - G.world.dark : 0); G.dusk.step(dt, G.t, duskAt(), clamp(1 - S.gap / 200), G.halt || title ? 99 : P.x); if (G.dusk.flash === 1 && S.gap < 260 && live) sfx.thunder(); T.lamp.intensity = damp(T.lamp.intensity, (inside ? 6 : 0) + tun * 9, 6, dt);
  hud.draw(dt); audioFrame(dt, { roof: P.on !== 'ground' && P.y > 3 && !inside, v: live ? G.v : 0, fire: S.fire / 100, inside, tunnel: tun, dusk: clamp(1.1 - S.gap / 170), cab: inside && P.x > -7 ? 1 : 0, vent: G.vent && G.state === 'play', fight: G.state === 'play' && (G.life.danger || G.storm.on), song: G.spots.radio, world: G.halt || G.state === 'menu' ? 'haven' : G.world.id, playing: live }); endInput();
}

// ---------- title
function title(had) {
  G.state = 'title'; $('#load').hidden = true; const b = $('#btns'); b.hidden = false; const wo = S.world >= WORLDS.length ? 'Side lines' : `${WORLDS[S.world].name}, leg ${S.leg + 1}`;
  b.innerHTML = had ? `<button class="big" data-go>Continue<small>${wo}</small></button><div class="two"><button data-new>New game</button><button data-learn>Tutorial</button></div><button data-set>Settings</button>` : '<button class="big" data-new>Start</button><div class="two"><button data-learn>Tutorial</button><button data-set>Settings</button></div>';
  b.querySelector('[data-set]').addEventListener('click', () => { initAudio(); sfx.ui(); $('#screen').classList.add('set'); b.innerHTML = '<div class="sheet"></div>'; settings(G, b.firstChild, () => { $('#screen').classList.remove('set'); title(had); }); });
  b.querySelector('[data-learn]').addEventListener('click', () => { initAudio(); sfx.whistle(); practice.on = true; reset(false); S.tut = 0; start(() => begin()); });
  b.querySelector('[data-go]')?.addEventListener('click', () => { initAudio(); sfx.whistle(); start(() => (S.at === 'stop' ? (begin(), stopMenu()) : begin())); });
  b.querySelector('[data-new]').addEventListener('click', () => { initAudio(); sfx.ui(); b.innerHTML = `${had ? '<p>Your old train will be gone.</p>' : ''}<button class="big" data-d="0">Calm<small>If you fail, you go back to the last station. You lose cargo, never wagons.</small></button><button class="big hard" data-d="1">Hard<small>If you fail, you keep going, but your last wagon is gone for good.</small></button>`; b.querySelectorAll('[data-d]').forEach((q) => q.addEventListener('click', () => { sfx.whistle(); reset(+q.dataset.d); S.tut = 0; start(() => { begin(); G.state = 'menu'; hud.text('Last Train', INTRO, 'Get to work', () => { G.state = 'play'; }, 'hills'); }); })); });
}
function start(then) { fade(() => { $('#screen').hidden = true; $('#ui').hidden = false; then(); if (coarse && innerWidth < innerHeight) hud.say('Turn your phone sideways to see more of your train.', 5); }); }

async function boot() {
  setup(); initInput($('#gl')); document.fonts?.load('40px "Jersey 15"').catch(() => {}); await loadAll(['engine', 'wagons', 'people', 'places', 'damage', 'hills', 'canyon', 'north', 'city', 'ash', 'things', 'railway', 'decay'], (p) => { $('#load i').style.width = p * 100 + '%'; });
  G.fx = new Puffs(scene, 520); G.snow = new Snow(scene, 620); G.dusk = new Dusk(scene, 90); amount(); G.train = new Train(scene, G.fx); G.world = new World(scene, G.quality); G.player = new Player(G); G.life = new Life(G); G.folk = new Folk(G); G.storm = new Storm(G); G.crew = new Crew(G); G.jobs = new Jobs(G); G.odd = new Odds(G); G.vines = new Vines(G); G.ash = new Ash(G); G.end = new Ending(G); G.spots = new Spots(G); G.job = new Mission(G); G.hud = hud = new Hud(G);
  const had = restore(), keepS = JSON.stringify(S); if (!had) { S.train = ['engine', 'tender', 'sleeper', 'storage', 'cannon'].map((k) => unit(k)); S.coal = 30; }
  // the title shows your own train on a quiet piece of the line
  const L = makeLeg(7, Math.min(WORLDS.length - 1, S.world), 1, 'quiet'); L.events = []; L.time = 1; L.haven = false; L.loot = []; S.D = 60; begin({ leg: L }); document.body.classList.remove('playing'); const back = () => { for (const k in S) delete S[k]; Object.assign(S, JSON.parse(keepS)); }; G.fromTitle = back;
  resize(); addEventListener('resize', resize); // going to another tab or window stops the game
  const away = (on) => { audioSleep(on); if (on && G.state === 'play') { G.keep(); G.state = 'menu'; hud.pause(); } }; document.addEventListener('visibilitychange', () => away(document.hidden)); addEventListener('blur', () => away(true)); addEventListener('focus', () => away(document.hidden)); addEventListener('pagehide', () => G.keep());
  $('#btns').addEventListener('click', (e) => { if (e.target.closest('[data-go]')) back(); }, true); title(had); if (TEST) window.T = { G, S, step, render, R, inp, hud, begin, start, back, reset, fail, endLeg, stopMenu, WORLDS, props: () => props, give, unit, save, cam, scene };
  let last = performance.now(), slow = 0, n = 0, shown = 0; const loop = (now) => { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, .05); last = now; if (!Q.has('manual')) { step(dt); if (G.state !== 'title' || shown++ < 4 || $('.noart')) render(); }
    if (!TEST && G.state === 'play' && ++n > 60) { slow = slow * .97 + (now - (G.pt || now)) * .03; if (slow > 27 && view.ss > 1 && n > 200) { view.ss = 1; n = 0; slow = 16; resize(); } } G.pt = now; }; requestAnimationFrame(loop); window.ready = true; hud.preload();
}
boot().catch((e) => { console.error(e); $('#sub').textContent = 'The game could not start: ' + e.message; });
