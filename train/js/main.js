// Last Train: the loop, the camera, what happens on a leg.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/post/EffectComposer.js';
import { RenderPass } from '../vendor/post/RenderPass.js';
import { UnrealBloomPass } from '../vendor/post/UnrealBloomPass.js';
import { OutputPass } from '../vendor/post/OutputPass.js';
import { S, save, restore, reset, load, store, stat, lvl, has, maxHp, give, checkpoint, lose, unit, practice } from './state.js';
import { WORLDS, UNITS, SAFE_BRIDGE, MATS, COLD, CREW } from './data.js';
import { drive, shovel } from './sim.js';
import { makeLeg, open, LOOT } from './route.js';
import { loadAll, model, made, rig, dropRig } from './assets.js';
import { setLow, time, wind } from './mats.js';
import { look, PixelView } from './look.js';
import { World } from './world.js';
import { Train, FLOOR, centre } from './train.js';
import { Puffs, Dusk, Snow } from './fx.js';
import { Player, GROUND, LANE } from './player.js';
import { Life } from './enemies.js';
import { makeBoss } from './bosses.js';
import { pose } from './pose.js';
import { inp, initInput, readInput, endInput, hit, letGo } from './input.js';
import { Hud, key } from './hud.js';
import { sfx, initAudio, audioSleep, audioFrame, toggleMute } from './audio.js';
import { Tutor } from './tutorial.js';
import { Crew, waiting } from './crew.js';
import { Jobs } from './wagons.js';
import { INTRO, LETTERS, HAVEN, TIPS } from './story.js';
import { damp, clamp, lerp } from './noise.js';

const $ = (q) => document.querySelector(q), Q = new URLSearchParams(location.search), TEST = Q.has('test'), coarse = matchMedia('(pointer:coarse)').matches;
const G = { t: 0, v: 10, state: 'load', shake: 0, near: null, useP: 0, sinceHit: 9, halt: false, block: null, quality: clamp(Q.has('q') ? +Q.get('q') : load('lasttrain_q', coarse ? 1 : 2), 0, 2), warned: {} };
look.pixel = (Q.get('look') || load('lasttrain_look', 'pixel')) === 'pixel'; document.documentElement.classList.toggle('pixel', look.pixel);
let R, scene, cam, comp, view, bloom, cx = -6, cy = 3, dist = 24, hud, pm, V = new THREE.Vector3(), lootG, props = [];

function setup() {
  R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: G.quality === 0 && !look.pixel, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = G.quality > 0; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false; setLow(G.quality === 0);
  G.scene = scene = new THREE.Scene(); cam = G.cam = new THREE.PerspectiveCamera(34, 1, .5, 420); pm = new THREE.PMREMGenerator(R);
  if (look.pixel) view = new PixelView(R, scene, cam); else if (G.quality > 0) { comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: G.quality > 1 ? 4 : 2 })); comp.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .5, 1); comp.addPass(bloom); comp.addPass(new OutputPass()); }
}
let scaleP = 1;
function resize() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][G.quality]) * scaleP; if (!view) { R.setPixelRatio(pr); R.setSize(w, h); comp?.setPixelRatio(pr); comp?.setSize(w, h); } cam.aspect = w / h; cam.updateProjectionMatrix(); G.tall = w / h < .8; if (view) { const n = view.size(w, h, devicePixelRatio || 1); if (!view.ok) { G.setLook('smooth'); return; } // this device cannot draw into two pictures at once
    if (G.fx) G.fx.mat.uniforms.uPx.value = G.snow.u.uPx.value = n / (2 * Math.tan(17 * Math.PI / 180)); return; } if (G.fx) G.fx.mat.uniforms.uPx.value = G.snow.u.uPx.value = h * pr / (2 * Math.tan(17 * Math.PI / 180)); }
function render() { R.info.reset(); if (view) view.render(G.world, dist); else if (comp) comp.render(); else R.render(scene, cam); }

// ---------- a leg
function begin(at = {}) {
  const w = S.world >= WORLDS.length ? S.sw : S.world, side = S.world >= WORLDS.length; const L = G.leg = at.leg || (side ? makeLeg(S.seed, w, 3, S.track, S.sides + 2) : makeLeg(S.seed, w, S.leg, S.track)); if (side) L.side = true; if (S.tut !== null && !side && !S.push && S.D < 5) S.push = 640 - L.len; L.len += S.push;      // the ride with the tutorial is short
  G.sEnd = L.len; G.push = 0; G.hold = null;
  G.train.build(); hud.build(); G.world.start(L, G.train.len); makeEnv(); G.fx.mat.uniforms.uL.value.set(G.world.S.night ? '#6478a8' : '#ffffff').lerp(new THREE.Color(G.world.S.sun), .35); G.snow.u.uL.value.set(G.world.S.night ? '#b4cdf4' : '#ffffff'); G.life.clear(); clearProps(); G.block = null; G.halt = false; G.leaving = false; G.warned = {}; G.useP = 0; G.v = S.v; if (S.done.boss && !S.bossDead) delete S.done[L.events.findIndex((e) => e.t === 'boss')], delete S.done.boss;
  const P = G.player; P.place(-3.8); cx = P.x; lootG = new THREE.Group(); G.world.g.add(lootG);
  for (const o of L.loot) if (!S.got[o.id]) { const m = made(o.k); m.position.set(L.len + o.x, GROUND - .02, o.z); m.rotation.y = o.id * 1.7; if (o.k === 'crate' || o.k === 'chest') m.rotation.y = (o.id % 5 - 2) * .15; if (o.k === 'chest') { const d = model('lid'); d.position.set(0, .52, -.35); m.add(d); } lootG.add(m); props.push({ ...o, loot: true, s: L.len + o.x, o: m }); }
  L.events.forEach((e, i) => { if (S.done[i]) return; if (e.t === 'block') { const m = made(G.world.L.snow ? 'north_drift' : 'barricade'); m.position.set(e.s, 0, 0); G.world.g.add(m); props.push({ block: true, s: e.s, o: m, i }); } if (e.t === 'hooks') G.addHooks(e.s, e.n); });
  if (L.haven) { const h = HAVEN[WORLDS[L.world].id], r = rig(h.rig); r.o.position.set(L.len + 47, GROUND, LANE - .1); G.world.g.add(r.o); G.npc = { r, h, s: L.len + 47 }; }
  G.crew.start(at.leg || L.haven || S.tut !== null || (S.world === 0 && !S.leg) ? null : waiting()); G.jobs.start();
  G.cold = !!WORLDS[L.world].cold; if (S.D < 5) sfx.whistle(); G.state = 'play'; hud.close(); document.body.classList.add('playing'); hud.last = {}; if (G.tut) { const i = S.tut; G.tut.end(); S.tut = i; } G.tut = null; if (S.tut !== null && !side && !at.leg) { if (G.sEnd - S.D > 60) { L.events.forEach((e, i) => { S.done[i] = 1; }); for (const p of props.filter((q) => q.hook)) { p.o.removeFromParent(); p.post.removeFromParent(); } props = props.filter((q) => !q.hook); $('#msg').classList.remove('on'); G.tut = new Tutor(G); } else S.tut = null; }
}
function clearProps() { for (const p of props) { p.o.removeFromParent(); p.post?.removeFromParent(); } props = []; lootG?.removeFromParent(); if (G.npc) { dropRig(G.npc.r); G.npc = null; } }
let envT; function makeEnv() { if (!G.quality || view) return; const s = new THREE.Scene(), k = G.world.sky, u = k.material.uniforms, old = u.uDusk.value; u.uDusk.value = 0; k.position.set(0, 0, 0); scene.remove(k); s.add(k); const gr = new THREE.Mesh(new THREE.CircleGeometry(300, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(G.world.L.ground[0]).multiplyScalar(G.world.S.night ? .1 : .7) })); gr.rotation.x = -Math.PI / 2; gr.position.y = -3; s.add(gr); envT?.dispose(); envT = pm.fromScene(s, .02, 1, 400); scene.add(k); u.uDusk.value = old; scene.environment = envT.texture; scene.environmentIntensity = G.world.S.night ? .7 : .42; }
G.addHooks = (at, n) => { for (let q = 0; q < n; q++) { const s = at + q * 30, a = made('hook'), c = made('coal'); a.position.set(s, -.1, 0); c.position.set(s, 5.75, .2); G.world.g.add(a, c); props.push({ hook: true, s, o: c, post: a }); } };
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
  const L = G.leg; S.stats.legs++; S.again = 0; S.at = 'stop'; S.v = 10; S.gap = Math.max(S.gap, 150); for (const u of S.train) u.fire = 0; G.life.clear(); let letter;
  if (L.side) S.sides++; else if (L.haven) { S.world++; S.leg = 0; S.hp = stat.health(); S.coal = Math.max(S.coal, 26); S.gap = 300; for (const u of S.train) u.hp = Math.max(u.hp, maxHp(u) * .7); } else { letter = LETTERS[WORLDS[L.world].id]?.[S.leg]; S.leg++; }
  G.hold = S.D; S.D = 0; S.push = 0; S.done = {}; S.got = {}; S.bossDead = false; S.haven = false; checkpoint(); save(); fade(() => { if (letter) { G.state = 'menu'; hud.text('Found at the station', [letter], 'Go on', () => stopMenu()); } else stopMenu(); }, 700);
}
G.depart = (track, w) => { S.track = track; S.sw = w; S.at = 'leg'; S.D = 0; S.push = 0; S.done = {}; S.got = {}; S.v = 10; S.fire = Math.max(S.fire, 48); S.warm = 100; checkpoint(); save(); fade(() => begin()); };
G.rebuilt = () => { G.train.build(); hud.build(); G.jobs.start(); };
G.keep = () => { if (G.state === 'title' || G.state === 'load' || S.at !== 'leg') return; S.v = Math.max(3, G.v); save(); };

// ---------- things other files call
G.test = TEST; G.say = (t, s, face) => hud.say(t, s, face);
const tip = (k, t = TIPS[k], s = 5) => { if (S.seen[k]) return false; S.seen[k] = 1; hud.say(t, s); return true; };
const warn = (k, t, s = 4) => { if ((G.warned[k] || -99) > G.t - 14) return; G.warned[k] = G.t; hud.say(t, s); sfx.warn(); };
G.canLeave = () => G.v < 4.6 && S.D > G.sEnd - 40;
G.screen = (x, y, z = 1) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; };
G.got = (o, x, y) => { const t = Object.entries(o).map(([k, n]) => `+${n} ${k === 'coal' ? 'Coal' : MATS[k]}`); if (t.length) hud.pop(...G.screen(x, y), t.join('<br>')); };
G.alarm = (what, i) => { if (what === 'snowed') warn('snowed', TIPS.snowed, 3); if (what === 'fire') warn('fire' + i, `The ${UNITS[S.train[i].k].name.toLowerCase()} ${TIPS.fire}`); };
G.bossDown = () => { S.bossDead = true; const g = give({ gold: 4, gears: 6, iron: 10 }); G.got(g, G.player.x, G.player.y + 2); G.say('It is over. The way to the Haven is free!', 5); G.life.cars.forEach((c) => (c.leave ||= c.t)); G.settle(); save(); };
// the station stands still again
G.settle = () => { if (!G.push) return; G.world.settle(); for (const p of props) if (p.loot) { p.s = G.sEnd + p.x; } lootG.position.x = G.push; if (G.npc) { G.npc.s += G.push; G.npc.r.o.position.x = G.npc.s; } G.push = 0; for (const p of props) if (p.loot) p.o.position.x = p.s - lootG.position.x; };
G.breakBlock = (shot) => { const b = G.block; if (!b) return; G.fx.boom(b.x, 1.2, 0); for (let i = 0; i < 12; i++) G.fx.dust(b.x + Math.random() * 3, 1 + Math.random() * 2, 1, G.world.L.snow ? G.world.L.dust : [.5, .36, .22], { vy: 5 * Math.random(), vx: 6 * Math.random() }); b.p.o.removeFromParent(); props = props.filter((q) => q !== b.p); S.done[b.p.i] = 1; G.block = null; if (shot) G.got(give({ wood: 3 }), Math.min(b.x, 8), 3); };
G.closeMenu = () => { hud.close(); G.state = 'play'; };
G.setLook = (v) => { store('lasttrain_look', v); G.keep(); const u = new URL(location); u.searchParams.delete('look'); location.replace(u); };
G.setQuality = (q) => { store('lasttrain_q', q); G.keep(); const u = new URL(location); u.searchParams.delete('q'); location.replace(u); };

function fail(why) {
  if (G.state !== 'play') return; G.state = 'over'; sfx.lose(); letGo(); if (G.tut) { const i = Math.min(S.tut, 7); G.tut.end(); G.tut = null; S.tut = i; } const D = S.D, r = lose(), T = { dusk: 'The Dusk has caught you', health: 'You passed out', cold: 'You froze', missed: 'The train left without you' }[why]; if (r.how !== 'wagon') G.hold = D;
  const t = r.how === 'station' ? ['You wake up at the last station. What you collected since then is gone. Your wagons and your gear are still there.'] : r.how === 'wagon' ? [`You make it back to the cab. But the ${UNITS[r.unit.k].name.toLowerCase()} at the end of the train is gone.`] : ['There is nothing left behind the engine. You roll back to the last Haven, and people there give you an old wagon.']; save();
  const go = () => { G.state = 'menu'; hud.text(T, t, 'Get up', () => { if (r.how === 'wagon') { G.life.foes.concat().forEach((f) => { f.gone = true; f.car = null; f.r.o.visible = false; dropRig(f.r); }); G.life.foes = []; for (const c of G.life.cars) { c.o.removeFromParent(); if (c.h) dropRig(c.h); } G.life.cars = []; G.life.bombs.forEach((b) => (b.gone = true)); S.D = D; G.rebuilt(); G.player.place(-3.8); G.state = 'play'; if (why === 'missed') G.leaving = true; save(); } else { if (r.how === 'haven') S.at = 'leg'; begin(); } }, why === 'dusk' ? 'lost' : r.how === 'haven' ? 'haven' : ''); }; if (TEST) go(); else { $('#fade').classList.add('red'); setTimeout(() => { $('#fade').classList.remove('red'); go(); }, 1300); }
}

// ---------- what you can do where you stand
function interact(dt) {
  const P = G.player, T = G.train; G.near = null; let n = null;
  const foeNear = G.life.foes.some((f) => !f.car && f.st !== 'dead' && Math.abs(f.x - P.x) < 2 && Math.abs(f.y - P.y) < 1.5);
  if (P.on === 'ground') {
    const s = S.D + P.x; let best = 1.25; for (const p of props) if (p.loot && (p.k === 'crate' || p.k === 'chest') && Math.abs(p.s - s) < best) { best = Math.abs(p.s - s); n = { label: p.k === 'crate' ? 'Open the crate' : 'Open the chest', word: 'Open', hold: p.k === 'crate' ? .45 : 1, done: () => openBox(p) }; }
    if (G.npc && Math.abs(G.npc.s - s) < 1.6) n = { label: `Talk to ${G.npc.h.who}`, word: 'Talk', tap: () => { G.state = 'menu'; hud.text(G.npc.h.who, G.npc.h.lines, 'Goodbye', () => { G.state = 'play'; if (!S.seen['gift' + S.world]) { S.seen['gift' + S.world] = 1; G.got(give({ gears: 3, wood: 8 }), P.x, 2); sfx.chest(); save(); } }, 'haven'); } };
    const gu = G.crew.guest; if (gu && Math.abs(gu.s - s) < 1.7) n = { label: `Take ${CREW[gu.k].name} aboard (${CREW[gu.k].job})`, word: 'Come!', tap: () => { G.crew.join(); save(); } };
    const g = T.gate(P.x); if (!n && g.d < 1 && P.y < .8) n = { label: 'Get on the train', word: 'Get on', tap: () => P.board(g) };
  } else if (P.on === 'train' && P.air < .15 && !foeNear) {
    const g = T.gate(P.x), i = T.unitAt(P.x), u = S.train[i], c = centre(i), lost = maxHp(u) - u.hp, low = P.y < 3;
    if (low && g.d < .75 && (G.canLeave() || G.halt)) n = { label: 'Get off', word: 'Get off', tap: () => P.leave(g) };
    else if (u.fire > 0) n = { label: 'Put out the fire', word: 'Put out', hold: 1.3, act: 'work', done: () => { u.fire = 0; sfx.douse(); for (let q = 0; q < 14; q++) G.fx.steam(c + (Math.random() - .5) * 7, P.y + .5, .5, { vy: 2 }); } };
    else if (low) {
      if (i === 0) { if (G.halt && G.leg.haven) n = { label: 'Pull the whistle and leave', word: 'Leave', hold: .8, done: () => { sfx.whistle(1); endLeg(); } }; else if (P.x > -4.35) { if (S.coal >= 1) n = { label: S.fire > 100 ? 'Hot enough' : 'Shovel coal', word: 'Shovel', hold: .62, act: 'shovel', soft: S.fire > 100, done: () => { S.coal = Math.floor(S.coal); const d = { coal: S.coal, fire: S.fire }; shovel(d, S.gear.shovel); S.coal = d.coal; S.fire = d.fire; S.stats.coal++; sfx.shovel(); G.fx.sparks(-2.9, 1.9, .5, 7, { vx: -3 }); for (let q = 0; q < 3; q++) G.fx.fire(-2.85, 1.7, .3); } }; else n = { label: 'No coal left. Get some at the next station', word: 'Empty', tap: () => sfx.no() }; } }
      if (!n && u.hp > 0 && Math.abs(P.x - c) < 1.7) { if (u.k === 'cannon') { const t = G.life.cannonAim(), k = clamp(1 - (G.cannonT || 0) / UNITS.cannon.load[u.lv - 1]); if (t) n = { label: k < 1 ? 'Loading' : 'Fire the cannon', word: 'Fire', act: 'work', wait: k, hold: .12, soft: k < 1, done: () => { if (G.life.cannon()) G.cannonT = UNITS.cannon.load[u.lv - 1]; } }; } else if (u.k === 'workshop') n = { label: 'Make gear', word: 'Make', tap: () => { G.state = 'menu'; hud.train('gear', G.halt ? 'rest' : null); } }; else if (u.k === 'storage') n = { label: 'Look at the train and the cargo', word: 'Look', tap: () => { G.state = 'menu'; hud.train('wagons', G.halt ? 'rest' : null); } }; else if (u.k === 'sleeper' && S.hp < stat.health() - 1) n = { label: 'Rest', word: 'Rest', hold: 99, rest: 1 }; else n = G.jobs.near(u); }
      if ((!n || (n.soft && u.k === 'engine' && lost > 50)) && lost > 1) { const cost = lvl('workshop') ? .5 : 1, slow = S.mats.wood < 1; n = { label: `Repair the ${UNITS[u.k].name.toLowerCase()}${slow ? ' (slow, no wood)' : ''}`, word: 'Repair', hold: slow ? .9 : .45, act: 'work', done: () => { u.hp = Math.min(maxHp(u), u.hp + 13); G.woodDebt = (G.woodDebt || 0) + (slow ? 0 : cost * .5); while (G.woodDebt >= 1) { G.woodDebt--; S.mats.wood = Math.max(0, S.mats.wood - 1); } sfx.repair(); G.fx.sparks(P.x + P.face * .5, P.y + 1, .9, 4); } }; }
    } else if (lost > 1 && T.roof(P.x) !== null) n = null;
  }
  G.near = n; P.act = ''; if (!n) { G.useP = 0; return; }
  if (n.tap) { G.useP = 0; if (hit('use')) { sfx.ui(); n.tap(); } return; }
  if (inp.use && !n.soft) { P.act = n.act || ''; if (n.act === 'shovel') { P.face = 1; P.x = damp(P.x, -3.5, 8, dt); } if (n.rest) { S.hp = Math.min(stat.health(), S.hp + UNITS.sleeper.rest[lvl('sleeper') - 1] * dt); G.useP = S.hp / stat.health(); if ((G.restT = (G.restT || 0) - dt) < 0) { G.restT = .9; sfx.rest(); } return; } G.useP += dt / n.hold; if (G.useP >= 1) { G.useP = 0; n.done(); } } else { G.useP = n.wait ?? 0; if (n.wait === 1) G.useP = 0; }
}
function openBox(p) { const o = open(p.k, p.id, G.leg.seed, G.leg.world), g = give(o); S.got[p.id] = 1; props = props.filter((q) => q !== p); p.o.removeFromParent(); (p.k === 'crate' ? sfx.crate : sfx.chest)(); for (let i = 0; i < 9; i++) G.fx.dust(p.s - S.D, .4, p.z, [.62, .44, .27], { vy: 3 * Math.random(), vx: 4 * (Math.random() - .5) }); G.got(g, p.s - S.D, 1.3); if (!Object.keys(g).length) hud.say(TIPS.full); }

// ---------- what happens on the way
function events(dt) {
  const L = G.leg, D = S.D, P = G.player, T = G.train;
  L.events.forEach((e, i) => {
    const d = e.s - D;
    if (e.t === 'tunnel') { if (d < 230 && d > 0 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; sfx.whistle(); hud.say(TIPS.tunnel, 4); } }
    else if (e.t === 'bridge') { if (d < 210 && d > 0 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; hud.say(L.world === 1 ? TIPS.bridge : TIPS.bridge0, 5); if (L.world === 1) sfx.warn(); } if (L.world === 1 && d < 0 && D + T.tail < e.s + e.len && G.v > SAFE_BRIDGE + .4) { G.shake = Math.max(G.shake, .3); G.bt = (G.bt || 0) - dt * (G.v / 9); if (G.bt < 0) { G.bt = .55; sfx.creak(); T.hurt((Math.random() * T.n) | 0, 5); warn('fast', 'Too fast for this bridge! {brake} to brake!', 2); } } }
    if (S.done[i]) return;
    if (e.t === 'raid' && d < 0) { S.done[i] = 1; G.life.raid(e); tip(e.by === 'wolves' ? 'wolves' : e.by === 'sled' ? 'sled' : 'raid') || hud.say(e.by === 'wolves' ? 'Wolves!' : e.by === 'sled' ? TIPS.sled : e.by === 'horse' ? 'Riders! They throw dynamite.' : 'Raiders are coming!', 3); }
    else if (e.t === 'hooks' && d < 200 && !G.warned['e' + i]) { G.warned['e' + i] = G.t; tip('hooks', TIPS.hooks, 7) || hud.say('Coal sacks ahead!', 3); } else if (e.t === 'boss' && d < 0) { S.done[i] = 1; S.done.boss = 1; G.life.boss = makeBoss(G, e.boss); sfx.horn(); const b = 'boss-' + e.boss; if (!S.seen[b]) { S.seen[b] = 1; G.state = 'menu'; hud.boss(e.boss, G.life.boss.K.name, e.boss === 'plough' ? TIPS.snow : TIPS.bomb, () => { G.state = 'play'; }); return; } hud.say(G.life.boss.K.name + '!', 3); setTimeout(() => G.life.boss && hud.say(e.boss === 'plough' ? TIPS.snow : TIPS.bomb, 6), TEST ? 0 : 3500); }
  });
  if (G.life.boss?.alive || G.tut?.hold) { const n = G.v * dt; G.push += n; S.push += n; G.sEnd += n; G.world.push(n); lootG.position.x = G.push; if (G.npc) G.npc.r.o.position.x = G.npc.s + G.push; }
  // roadblocks
  const b = props.find((p) => p.block); if (b) { const x = b.s - D; G.block = x < 260 ? { x, p: b } : null; if (x < 240 && !G.warned['b' + b.i]) { G.warned['b' + b.i] = G.t; hud.say(G.world.L.snow ? TIPS.drift : TIPS.block, 5); sfx.warn(); } if (x < 6.8) { const f = clamp((G.v - 5) / 9), pl = lvl('engine') > 2 ? .35 : 1; sfx.crash(); G.shake = 1.2 * f + .2; T.hurt(0, (4 + 38 * f) * pl); G.v *= 1 - .6 * f; if (P.on === 'train' && f > .4) P.vx = 6; G.breakBlock(false); } } else G.block = null;
  // tunnels sweep the roofs
  const inn = (x) => G.world.holes.some(([a, c]) => D + x > a && D + x < c); if (P.y > 3 && P.on !== 'ground' && inn(P.x)) { P.inv = 0; P.hurt(38); const g = T.gate(P.x); P.on = 'train'; P.x = g.x; P.y = 2; P.vy = 0; sfx.crash(); G.shake = 1; } for (const f of G.life.foes) if (!f.car && f.y > 3 && f.st === 'walk' && inn(f.x)) G.life.damage(f, 99, -1);
  // sacks of coal over the roofs
  for (const p of props) if (p.hook && !p.got) { const x = p.s - D; if (Math.abs(x - P.x) < 1.25 && P.y > 4.55 && P.on !== 'ground') { p.got = 1; p.o.removeFromParent(); G.got(give({ coal: 5 }), P.x, P.y + 2); sfx.coal(); } }
  // loot that you just run over
  if (P.on === 'ground') for (const p of [...props]) if (p.loot && p.k !== 'crate' && p.k !== 'chest' && Math.abs(p.s - D - P.x) < .85 && P.y < 1.2) { const g = give({ [p.k]: p.n }); if (Object.keys(g).length) { S.got[p.id] = 1; props = props.filter((q) => q !== p); p.o.removeFromParent(); (p.k === 'coal' ? sfx.coal : sfx.take)(); G.got(g, P.x, 1.8); } else if (!(G.fullT > G.t)) { G.fullT = G.t + 5; hud.say(p.k === 'coal' ? 'The tender is full.' : TIPS.full, 3); } }
}
function station() {
  const L = G.leg, D = S.D, P = G.player, tail = D + G.train.tail, s = G.sEnd; G.crawl = false; if (G.life.boss) return;
  if (D > s - 52 && !G.leaving) { if (L.haven) { G.crawl = true; if (D > s + 58) { if (!G.halt) { G.halt = true; S.haven = true; sfx.arrive(); hud.say(TIPS.haven, 8); save(); } } } else { G.crawl = tail < s + LOOT - 6; if (!G.crawl) { G.leaving = true; sfx.whistle(1); if (P.on === 'ground') hud.say('The train is leaving! Get on!', 4); } } if (!G.warned.st) { G.warned.st = G.t; sfx.bell(); sfx.whistle(1); tip('station', TIPS.station, 9) || hud.say(G.crew.guest ? TIPS.guest : L.haven ? L.name : `${L.name}. Get off and grab what you can!`, 4); } }
  if (P.on === 'ground' && !L.haven && P.x < G.train.tail - (G.leaving ? 20 : 34)) { fail('missed'); return; }
  if (P.on === 'ground' && !L.haven && P.x < G.train.tail + 6 && (G.tailT || 0) < G.t) { G.tailT = G.t + 6; hud.say('That is the last wagon! Get on!', 3); sfx.warn(); }
  if (G.leaving && P.on !== 'ground' && tail > s + LOOT + 22) endLeg();
}
// the cold of the White North
function cold(dt) {
  if (!G.cold) return; const P = G.player, T = G.train, s = S.D + P.x - G.world.shift, roof = P.on !== 'ground' && P.y > 3, i = T.unitAt(P.x), u = S.train[i], out = P.on === 'ground' ? COLD.ground : roof ? COLD.roof : T.roof(P.x) === null ? COLD.open : COLD.inside;
  let k = -out * (G.world.S.night ? COLD.night : 1) * COLD.coat[S.gear.coat - 1] * (S.fed > 0 ? .5 : 1); if (P.on !== 'ground' && !roof) { if (P.x > -6 && S.fire > 5) k = COLD.firebox * clamp(.35 + S.fire / 70); else if (u.k === 'sleeper' && u.hp > 0 && T.roof(P.x) !== null) k = COLD.sleeper; } if (P.on === 'ground' && G.world.fires.some((f) => Math.abs(f - s) < 1.9)) k = COLD.basket; if (G.halt) k = Math.max(k, 6);      // a Haven is warm
  S.warm = clamp(S.warm + k * dt, 0, 100); if (S.D > 60 && S.warm < 97) tip('cold', TIPS.cold, 8); if (S.warm < 30 && k < 0) warn('cold', TIPS.cold2, 4);
  if (S.warm <= 0) { S.hp -= COLD.hurt * dt; G.sinceHit = 0; } if (k > 5 && S.warm < 99 && Math.random() < dt * 5) G.fx.steam(P.x, P.y + 1.5, P.z + .3, { s: .2, a: .25, l: .7 }); if (out > 1 && Math.sin(G.t * 2.4) > .93 && Math.random() < dt * 30) G.fx.steam(P.x + P.face * .4, P.y + 1.55, P.z + .2, { s: .12, a: .4, l: .6, vy: .4, vx: P.face });
}
let saveT = 0, autoT = 0;
function play(dt) {
  const P = G.player; S.stats.time += dt; if (hit('pause')) { G.state = 'menu'; hud.pause(); return; } if (hit('train')) { G.state = 'menu'; hud.train('wagons', G.halt ? 'rest' : null); return; } if (hit('mute')) hud.say(toggleMute() ? 'Sound off' : 'Sound on', 1.5);
  const e = has('engine'), d = { fire: S.fire, coal: S.coal, v: G.v, gap: S.gap, D: S.D }, w = WORLDS[G.leg.world]; G.vent = inp.brake;
  drive(d, { n: S.train.length, engine: e.lv, dead: S.train.filter((u) => u.hp <= 0).length, brake: inp.brake, crawl: G.crawl, halt: G.halt, boost: G.jobs.boost > 0, dusk: stat.dusk(w.dusk), engineHp: e.hp / maxHp(e) }, dt); Object.assign(S, { fire: G.halt ? Math.max(d.fire, 40) : d.fire, gap: d.gap, D: d.D }); G.v = d.v;
  if (d.hot) { G.hotT = (G.hotT || 0) + dt; if (G.hotT > 1.5) G.train.hurt(0, 5 * dt); warn('hot', TIPS.hot, 3); } else G.hotT = 0; if (S.fire < 24 && !G.crawl && !G.halt) warn('low', S.coal < 1 ? 'No coal left! Jump for the sacks, or hope for the next station.' : TIPS.low, 3); if (S.gap < 90 && !G.halt) warn('dusk', TIPS.dusk, 3);
  if (S.gap <= 0) return fail('dusk');
  if (hit('hit')) G.life.attack(); interact(dt); if (G.state !== 'play') return; P.step(dt); G.life.step(dt); G.crew.step(dt); G.jobs.step(dt); events(dt); station(); if (G.state !== 'play') return; G.tut?.step(dt);
  S.train.forEach((u, i) => { if (u.fire > 0) { u.hp = Math.max(0, u.hp - 3 * dt); if (u.hp <= 0) u.fire = 0; } else if (lvl('workshop') > 2 && u.hp > 0) u.hp = Math.min(maxHp(u), u.hp + .9 * dt); });
  G.cannonT = Math.max(0, (G.cannonT || 0) - dt); if (lvl('cannon') > 2 && !G.cannonT && (autoT -= dt) < 0) { autoT = .6; if (G.life.cannon()) G.cannonT = UNITS.cannon.load[2] * 1.8; }
  G.sinceHit += dt; if (G.sinceHit > 7) S.hp = Math.min(stat.health(), S.hp + 1.3 * dt); cold(dt); if (S.hp <= 0 && S.food > 0) { S.food--; S.hp = 40; S.warm = Math.max(S.warm, 40); P.inv = 1.6; sfx.chest(); hud.pop(...G.screen(P.x, P.y + 2), '+40'); hud.say(TIPS.saved, 3); } if (S.hp <= 0) return fail(G.cold && S.warm <= 0 ? 'cold' : 'health'); if ((saveT += dt) > 5) { saveT = 0; G.keep(); }
}
function step(dt) {
  G.t += dt; time.value = G.t; readInput(); wind.value = 1; const P = G.player, T = G.train;
  if (G.state === 'play') play(dt); else if (G.state === 'title') { G.v = 12; S.D += G.v * dt; S.fire = 60; pose(P.r, 'shovel', dt, { p: (G.t * .8) % 1, face: 1 }); P.r.o.position.set(-3.6, FLOOR, .4); G.crew.idle(dt); } else if (G.state === 'menu' && hud.menu && hit('pause') && hud.menu !== 'text' && !hud.stop && hud.menu === 'pause') G.closeMenu(); else if (G.state === 'menu' && hud.menu === 'train' && (!hud.stop || hud.stop === 'rest') && (hit('pause') || hit('train'))) G.closeMenu();
  const live = G.state === 'play' || G.state === 'title', q = live ? dt : 0; const inside = G.state === 'title' ? Math.sin(G.t * .25) > -.2 : P.on !== 'ground' && P.y < 3.2 && P.on !== 'climb' || (P.on === 'climb' && P.y < 2.4);
  if (q && G.world.fires) for (const f of G.world.fires) { const x = f + G.world.shift - S.D; if (x > -70 && x < 40 && Math.random() < q * 22) G.fx.fire(x + (Math.random() - .5) * .3, .75, 2, { s: .35, l: .45, drift: 1 }); if (x > -70 && x < 40 && Math.random() < q * 3) G.fx.smoke(x, 1.4, 2, .5, { s: .3, l: 1.4, a: .3, vy: 1.4, drift: 1 }); }
  if (q) { T.step(q, G.t, G.v, inside, P.x); G.fx.step(q, G.v); } if (G.npc) { const d = P.x - (G.npc.s + G.push - (G.hold ?? S.D)); pose(G.npc.r, 'idle', dt, { face: d < 0 ? -1 : 1 }); }
  if (G.v > 8 && q && Math.random() < q * 5) { G.fx.dust(-Math.random() * T.len, -.2, 1.8, G.world.L.dust, { a: .2 }); }
  // camera
  const g = G.tall, title = G.state === 'title', want = title ? (g ? 46 : 31) : (g ? 37 : P.on === 'ground' ? 25 : inside ? 21.5 : 25) + (G.life.boss ? (g ? 5 : 7) : 0), tx = title ? -12 + Math.sin(G.t * .12) * 5 : P.x + P.face * 1.4 + (G.block && P.y > 3 ? 3 : 0), ty = title ? 3.4 : (P.on === 'ground' ? 2.3 : inside ? 2.75 : 4.6) + (G.life.boss?.K.tall ? .8 : 0); cx = Math.abs(cx - tx) > 40 ? tx : damp(cx, tx, 3.2, dt); cy = damp(cy, ty, 3.5, dt); dist = damp(dist, want, 2.2, dt); G.shake = Math.max(0, G.shake - dt * 2.2); const s = G.shake * G.shake * .22; cam.position.set(cx + (Math.random() - .5) * s, cy + (g ? 4.4 : 2.6) + (Math.random() - .5) * s, dist); cam.lookAt(cx, cy - (g ? 1.4 : 0), 0);
  const D = G.hold ?? S.D, tun = G.world.holes?.some(([a, b]) => D + cx > a && D + cx < b) ? 1 : 0; G.world.frame(dt, G.t, D, cam, cx, S.gap, tun); G.snow.step(G.t, D, cx, G.world.L.snow ? 1 - G.world.dark : 0); G.dusk.step(dt, G.t, Math.min(T.tail + 12 - Math.min(S.gap, 120) * .2 - Math.max(0, S.gap - 120) * .05, G.leg?.haven ? G.sEnd - 34 - D : 99), clamp(1 - S.gap / 200)); if (G.dusk.flash === 1 && S.gap < 260 && live) sfx.thunder(); T.lamp.intensity = damp(T.lamp.intensity, (inside ? 6 : 0) + tun * 9, 6, dt);
  hud.draw(dt); audioFrame(dt, { v: live ? G.v : 0, fire: S.fire / 100, inside, tunnel: tun, dusk: clamp(1 - S.gap / 180), cab: inside && P.x > -7 ? 1 : 0, vent: G.vent && G.state === 'play', fight: G.state === 'play' && G.life.danger, world: G.halt || G.state === 'menu' ? 'haven' : G.world.id, playing: live }); endInput();
}

// ---------- title
function title(had) {
  G.state = 'title'; $('#load').hidden = true; const b = $('#btns'); b.hidden = false; const wo = S.world >= WORLDS.length ? 'Side lines' : `${WORLDS[S.world].name}, leg ${S.leg + 1}`;
  b.innerHTML = had ? `<button class="big" data-go>Continue<small>${wo}</small></button><div class="two"><button data-new>New game</button><button data-learn>Tutorial</button></div>` : '<button class="big" data-new>Start</button><button data-learn>Tutorial</button>';
  b.querySelector('[data-learn]').addEventListener('click', () => { initAudio(); sfx.whistle(); practice.on = true; reset(false); S.tut = 0; start(() => begin()); });
  b.querySelector('[data-go]')?.addEventListener('click', () => { initAudio(); sfx.whistle(); start(() => (S.at === 'stop' ? (begin(), stopMenu()) : begin())); });
  b.querySelector('[data-new]').addEventListener('click', () => { initAudio(); sfx.ui(); b.innerHTML = `${had ? '<p>Your old train will be gone.</p>' : ''}<button class="big" data-d="0">Calm<small>If you fail, you go back to the last station. You lose cargo, never wagons.</small></button><button class="big hard" data-d="1">Hard<small>If you fail, you keep going, but your last wagon is gone for good.</small></button>`; b.querySelectorAll('[data-d]').forEach((q) => q.addEventListener('click', () => { sfx.whistle(); reset(+q.dataset.d); S.tut = 0; start(() => { begin(); G.state = 'menu'; hud.text('Last Train', INTRO, 'Get to work', () => { G.state = 'play'; }, 'hills'); }); })); });
}
function start(then) { fade(() => { $('#screen').hidden = true; $('#ui').hidden = false; then(); if (coarse && innerWidth < innerHeight) hud.say('Turn your phone sideways to see more of your train.', 5); }); }

async function boot() {
  setup(); initInput($('#gl')); await loadAll(['engine', 'wagons', 'people', 'places', 'hills', 'canyon', 'north'], (p) => { $('#load i').style.width = p * 100 + '%'; });
  G.fx = new Puffs(scene, G.quality ? 520 : 260); G.snow = new Snow(scene, G.quality ? 620 : 330); G.dusk = new Dusk(scene, G.quality ? 90 : 55); G.train = new Train(scene, G.fx); G.world = new World(scene, G.quality); G.player = new Player(G); G.life = new Life(G); G.crew = new Crew(G); G.jobs = new Jobs(G); G.hud = hud = new Hud(G);
  const had = restore(), keepS = JSON.stringify(S); if (!had) { S.train = ['engine', 'tender', 'sleeper', 'storage', 'cannon'].map((k) => unit(k)); S.coal = 30; }
  // the title shows your own train on a quiet piece of the line
  const L = makeLeg(7, Math.min(WORLDS.length - 1, S.world), 1, 'quiet'); L.events = []; L.time = 1; L.haven = false; L.loot = []; S.D = 60; begin({ leg: L }); document.body.classList.remove('playing'); const back = () => { for (const k in S) delete S[k]; Object.assign(S, JSON.parse(keepS)); }; G.fromTitle = back;
  resize(); addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { audioSleep(document.hidden); if (document.hidden) { if (G.state === 'play') { G.keep(); G.state = 'menu'; hud.pause(); } } }); addEventListener('pagehide', () => G.keep());
  $('#btns').addEventListener('click', (e) => { if (e.target.closest('[data-go]')) back(); }, true); title(had); if (TEST) window.T = { G, S, step, render, R, inp, hud, begin, start, back, reset, fail, endLeg, stopMenu, WORLDS, props: () => props, give, unit, save, cam, scene };
  let last = performance.now(), slow = 0, n = 0, shown = 0; const loop = (now) => { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, .05); last = now; if (!Q.has('manual')) { step(dt); if (G.state !== 'title' || shown++ < 4 || $('.noart')) render(); }
    if (!TEST && G.state === 'play' && ++n > 60) { slow = slow * .97 + (now - (G.pt || now)) * .03; if (slow > 27 && scaleP > .6 && n > 200) { scaleP -= .12; if (view) view.ss = 1; n = 0; slow = 16; resize(); } } G.pt = now; }; requestAnimationFrame(loop); window.ready = true; hud.preload();
}
boot().catch((e) => { console.error(e); $('#sub').textContent = 'The game could not start: ' + e.message; });
