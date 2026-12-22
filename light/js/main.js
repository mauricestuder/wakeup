// Last Light: start, game loop, trips, taking things, the lantern going out, the end of part 1.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/post/EffectComposer.js';
import { RenderPass } from '../vendor/post/RenderPass.js';
import { UnrealBloomPass } from '../vendor/post/UnrealBloomPass.js';
import { OutputPass } from '../vendor/post/OutputPass.js';
import { loadAll, model } from './assets.js';
import { makeNoise, U } from './fog.js';
import { World, gone } from './world.js';
import { Player } from './player.js';
import { Lantern } from './lantern.js';
import { Life } from './creatures.js';
import { Home, H0 } from './home.js';
import { Hud, pics } from './hud.js';
import { POSTS, ROAD, PLACES, NODES, CRATES, height, roadX, inShore } from './map.js';
import { MATS, UP, POST_OIL, DARK, NOISE, LISTENER, STONES } from './data.js';
import { S, restore, save, reset, lvl, stat, room, give, count, list, status, buy, load, store } from './state.js';
import { FINDS, CALLS, INTRO, WAKE, END1 } from './story.js';
import { initInput, readInput, inp, hit, endInput, lock, unlock } from './input.js';
import { initAudio, audioFrame, sfx, toggleMute, isMuted } from './audio.js';
import { damp, clamp, lerp, smooth } from './noise.js';

const $ = (q) => document.querySelector(q), Q = new URLSearchParams(location.search), TEST = Q.has('test'), coarse = matchMedia('(pointer:coarse)').matches;
const G = { state: 'title', t: 0, open: 6, quality: Q.has('q') ? +Q.get('q') : load('lastlight_q', coarse ? 1 : 2), prompt: '', indoors: true, touch: coarse, dark: 0, stones: [], clear: 0, end: 0, fall: 0 };
let R, scene, cam, comp, bloom, hemi, sky, near, world, player, lantern, life, home, hud, black = 1, blackTo = 0;
const at = (d) => Math.hypot(player.p.x, player.p.z) < d;

function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][G.quality]); R.setPixelRatio(pr); R.setSize(w, h); comp?.setPixelRatio(pr); comp?.setSize(w, h);
  cam.aspect = w / h; cam.fov = w < h ? 78 : 66; cam.updateProjectionMatrix(); world.motes.uniforms.uPx.value = h * pr;
}
function setup() {
  R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: G.quality === 0, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = G.quality > 1; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(66, 1, .05, 700); scene.add(cam); hemi = new THREE.HemisphereLight('#8fb2c0', '#2a3234', .9); sky = new THREE.DirectionalLight('#a9c6d6', .5); sky.position.set(35, 60, 80); near = new THREE.PointLight('#ffb264', 0, 18, 1.4); scene.add(hemi, sky, near); makeNoise();
}
function composer() {
  if (!G.quality) return; const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: G.quality > 1 ? 4 : 2 }); comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .7, .8); comp.addPass(bloom); comp.addPass(new OutputPass());
}
function render() { R.info.reset(); comp ? comp.render() : R.render(scene, cam); }
// small pictures of the materials for the display
function thumbs() { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, .1, 10), o = U.uOpen.value, w = U.uLit.value; U.uOpen.value = 99; U.uLit.value = 0; s.add(new THREE.HemisphereLight('#fff6e4', '#6a6a70', 3.4)); const l = new THREE.DirectionalLight('#fff', 2.4); l.position.set(-2, 3, 2); s.add(l); R.setPixelRatio(1); R.setSize(80, 80, false); R.setClearColor(0, 0); for (const k of ['wood', 'scrap', 'oil', 'rope']) { const m = model(k); m.rotation.y = .5; s.add(m); const b = new THREE.Box3().setFromObject(m), q = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()).length(); c.position.set(q.x, q.y + z * .8, q.z + z * 1.7); c.lookAt(q); R.render(s, c); pics[k] = R.domElement.toDataURL(); s.remove(m); } U.uOpen.value = o; U.uLit.value = w; }

// ---- things you can do. Each: x, z, y (height above the ground), label, word for the button, act
const L = [];
function things() {
  const add = (o) => L.push(o), w = world;
  for (const n of w.nodes) add({ x: n.x, z: n.z, y: n.y + .15, r: 2.5, ok: () => !gone(n), label: () => (room() > 0 ? `Take ${MATS[n.k].name.toLowerCase()}` : 'Your backpack is full'), word: 'Take', act: () => { if (room() < 1) { sfx.full(); G.say('Your backpack is full. Bring everything home.'); return; } S.taken[n.id] = S.trips; give(S.bag, n.k); sfx.take(n.k); G.noise(NOISE.take); G.fly(n); if (room() < 1) G.say('Your backpack is full now.'); } });
  for (const c of w.crates) add({ x: c.x, z: c.z, y: c.y + .5, r: 2.4, ok: () => !S.crates[c.id], label: () => (lvl('pry') ? 'Pry the crate open' : 'Nailed shut. You need a pry bar'), word: 'Open', act: () => { if (!lvl('pry')) { sfx.no(); return; } if (room() < 1) { sfx.full(); G.say('Your backpack is full.'); return; } const got = {}; let lost = 0; for (const m in c.got) for (let i = 0; i < c.got[m]; i++) if (room() > 0) { give(S.bag, m); give(got, m); } else lost++; S.crates[c.id] = 1; sfx.crate(); G.noise(NOISE.crate); G.say(`In the crate: ${list(got)}${lost ? '. The rest does not fit' : ''}.`, 5); } });
  for (const p of w.posts) add({ x: p.x, z: p.z, y: p.y + 1.6, r: 2.6, ok: () => !S.posts[p.id] || (!S.used[p.id] && S.fuel < .97), label: () => (S.posts[p.id] ? 'Fill your lantern' : (S.bag.oil || 0) >= POST_OIL ? `Light the lamp (${POST_OIL} oil)` : `A dead lamp. It needs ${POST_OIL} oil from your backpack`), word: 'Light', act: () => { if (S.posts[p.id]) { lantern.post(p.id); sfx.light(); G.say('A quarter of a tank. This lamp helps you once per trip.'); return; } if ((S.bag.oil || 0) < POST_OIL) { sfx.no(); return; } give(S.bag, 'oil', -POST_OIL); S.posts[p.id] = 1; lantern.post(p.id); sfx.light(); G.noise(NOISE.post); G.say('The lamp burns again. It will stay on, and nothing likes to come near it.', 5); save(); } });
  for (const d of w.doors) add({ x: d.x, z: d.z, y: d.y, r: 2.5, ok: () => !S.crates[d.id], label: () => (lvl('pry') ? 'Force the door' : 'The door sticks. You need a pry bar'), word: 'Open', act: () => { if (!lvl('pry')) { sfx.no(); return; } S.crates[d.id] = 1; sfx.crate(); sfx.creak(); G.noise(NOISE.crate); } });
  for (const f of FINDS) add({ x: f.x, z: f.z, y: (f.home ? H0 : world.floor(f.x, f.z)) + f.y, r: 2.5, find: f, ok: () => !S.finds[f.id] && (f.id !== 'note' || S.lamp), label: () => f.label, word: 'Look', act: () => { G.read(f); } });
  add({ x: 2.75, z: 2.6, y: H0 + .9, r: 2.6, ok: () => !S.lamp, label: () => 'Light the lamp', word: 'Light', act: () => { S.lamp = true; sfx.light(); home.refresh(); save(); G.say('That is better.'); } });
  add({ x: 0, z: -4.1, y: H0 + 1.1, r: 2.5, ok: () => S.lamp, label: () => 'Workbench', word: 'Make', act: () => G.menu('Lantern') });
  add({ x: 3.05, z: -2.85, y: H0 + 1, r: 2.3, ok: () => S.lamp, label: () => (lvl('work') ? 'Workshop' : 'Broken workshop'), word: 'Look', act: () => G.menu(lvl('work') ? 'Gear' : 'Lighthouse') });
  add({ x: 4.05, z: -.35, y: H0 + 1.15, r: 2.3, ok: () => S.lamp, label: () => (!lvl('radio') ? 'Broken radio' : home.waiting() ? 'Answer the radio' : 'The radio only hisses'), word: 'Radio', act: () => { if (!lvl('radio')) G.menu('Lighthouse'); else if (home.waiting()) G.call(); else sfx.static(); } });
  add({ x: -1.75, z: -4.1, y: H0 + 1.4, r: 2, ok: () => S.lamp, label: () => 'Ladder to the great lamp', word: 'Look', act: () => G.menu('Lighthouse') });
}
function look() {
  G.near = null; let best = .55; const c = cam.position, d = cam.getWorldDirection(new THREE.Vector3());
  for (const o of L) { const x = o.x - c.x, z = o.z - c.z, h = Math.hypot(x, z); if (h > o.r || !o.ok()) continue; const y = o.y - c.y, l = Math.hypot(h, y), dot = (x * d.x + y * d.y + z * d.z) / l, flat = (x * d.x + z * d.z) / (h || 1) / (Math.hypot(d.x, d.z) || 1), s = Math.max(dot, flat - .22) - h * .06; if (h > .5 && s < best) continue; if (h <= .5 && best > .9) continue; best = Math.max(s, .55); G.near = o; }
  G.prompt = G.near ? G.near.label() : ''; G.word = G.near?.word;
}
// ---- used by the other files
G.say = (t, s) => hud.say(t, s);
G.noise = (r, x = player.p.x, z = player.p.z) => { if (!G.indoors) life.noise(x, z, r); };
G.muted = isMuted; G.mute = toggleMute;
G.canHurt = () => G.state === 'play' && !G.indoors && !G.fall && !G.end && lantern.lit > 0 && !hud.reading;
G.flying = []; G.fly = (n) => { const o = model(n.k); o.position.copy(n.o.position); o.rotation.copy(n.o.rotation); scene.add(o); G.flying.push({ o, a: o.position.clone(), t: 0 }); };
G.menu = (tab) => { if (G.state !== 'play') return; G.state = 'menu'; hud.menu(tab); sfx.ui(); unlock(); };
G.closeMenu = () => { hud.close(); G.state = 'play'; lock(); };
G.setting = (id, v) => { if (id === 'look') { player.sens = v; store('lastlight_look', v); } else if (id === 'gfx') { store('lastlight_q', v); save(); clearTimeout(G.rl); G.rl = setTimeout(() => { const u = new URL(location); u.searchParams.delete('q'); location.replace(u); }, 600); } };
G.newGame = () => { reset(); G.noSave = 1; location.reload(); };
G.read = (f) => { S.finds[f.id] = 1; save(); hud.open(f.name, [{ text: f.text, after: f.after }], () => { if (Object.keys(S.finds).length === FINDS.length) G.say('You have found everything on the Shore.', 5); }); };
G.call = () => { const i = S.calls, c = CALLS[i]; sfx.static(); hud.open('', c.lines.map(([who, text]) => ({ who, text })), () => { S.calls++; S.callTrip = S.trips; S.heard[i] = 1; sfx.click(); save(); }, 'radio'); };
G.made = (k) => { home.refresh(); hud.draw(); if (k === 'beam') { hud.close(); G.state = 'play'; sfx.beam(); G.say('Far above you something heavy begins to turn. Go outside.', 7); S.told.sea = 0; lock(); return; } sfx.make(); if (k === 'work') G.say('Now you can make gear.'); if (!S.want) { const n = ['work', 'bag', 'pry', 'radio', 'tank', 'burner', 'crank', 'beam', 'boots'].find((q) => status(q) === 'missing' || status(q) === 'ready'); if (n) S.want = n; hud.draw(); } save(); };
G.grabbed = () => { S.fuel = Math.max(0, S.fuel - LISTENER.cost); player.shake = 1; sfx.grab(); G.say(S.fuel > 0 ? 'It crashed into you. Oil runs out of the lantern!' : 'It crashed into you. The lantern is empty!', 5); };

// ---- trips
function leave() { S.out = true; S.crank = false; S.used = {}; S.stones = STONES; lantern.refill(1); G.tripT = 0; if (!S.told.out) { S.told.out = 1; G.say('Follow the path. Watch your lantern.', 5); } save(); }
function arrive(carried) {
  const had = count(S.bag); if (S.out && (had || G.tripT > 25 || carried)) S.trips++; S.out = false; const l = list(S.bag); for (const m in S.bag) give(S.mats, m, S.bag[m]); S.bag = {}; lantern.refill(1); lantern.dark = 0; S.pos = null;
  if (had) { sfx.store(); if (!carried) G.say(`Into the chest: ${l}.`, 4); } if (home.waiting() && !carried) setTimeout(() => G.state === 'play' && G.say('The radio is blinking.', 5), had ? 4200 : 0); save();
}
function fall() {                                    // the lantern is out and nobody came to light it. Or somebody did
  G.fall = 1; blackTo = 1; sfx.tall(); setTimeout(() => { for (const m in S.bag) { S.bag[m] = Math.ceil(S.bag[m] / 2); } const kept = list(S.bag), t = WAKE[S.falls % WAKE.length]; S.falls++; arrive(true); player.place(-2.6, -.2, -Math.PI / 2 - .35); hud.open('', [{ text: t }, { text: kept ? `Half of what you carried is gone. In the chest: ${kept}.` : 'You did not lose anything. You had nothing to lose.' }], () => { G.fall = 0; blackTo = 0; lock(); }, 'black'); }, TEST ? 60 : 1900);
}
function ending() {                                  // the man on the road
  G.end = .001; const x = roadX(ROAD.end - 21), z = ROAD.end - 21; life.tall.stay = 1; life.tall.show(x, z, 999); life.tall.wave = 0; sfx.bell(); G.say('', .1);
}
function endFrame(dt) {
  G.end += dt; const e = G.end, T = life.tall; T.on = 9; T.wave = clamp((e - 7) / 2.2); G.openFog = smooth(0, 5, e) * (1 - smooth(13, 16, e)); const P = player.p, a = Math.atan2(-(T.p.x - P.x), -(T.p.z - P.z)); player.yaw += Math.atan2(Math.sin(a - player.yaw), Math.cos(a - player.yaw)) * Math.min(1, dt * 1.6); player.pitch = damp(player.pitch, .09, 1.6, dt);
  if (e > 5 && !G.b2) { G.b2 = 1; sfx.tall(); } if (e > 14 && blackTo < 1) blackTo = 1; if (e > 17 && !G.e3) { G.e3 = 1; T.on = 0; T.stay = 0; S.end1 = true; hud.open('', [...END1.map((t) => ({ text: t })), { text: ['End of part 1', 'The village comes next. Your save stays, and the shore is still open.'] }], () => { G.end = 0; G.openFog = 0; G.e3 = G.b2 = 0; arrive(false); player.place(0, 1.5, 0); blackTo = 0; lock(); }, 'black'); }
}

// ---- the loop
const V = new THREE.Vector3();
function step(dt) {
  readInput(); G.t += dt; U.uT.value = G.t; if (inp.touch !== G.touch && (inp.touch || inp.mx || inp.mz)) G.touch = inp.touch; if (hit('mute')) toggleMute();
  const play = G.state === 'play', free = play && !hud.reading && !G.fall && !G.end;
  if (hud.reading) { if (hit('use') || hit('enter')) hud.go(); if (hit('pause')) inp.pressed.delete('pause'); }
  else if (G.state === 'menu') { if (hit('pause') || hit('book') || (hit('use') && hud.kind === 'bench')) G.closeMenu(); inp.pressed.clear(); }
  else if (free && (hit('pause') || (hit('unlocked') && !TEST))) { G.state = 'menu'; hud.pause(); unlock(); save(); } else if (free && hit('book')) { G.state = 'menu'; hud.menu('Journal'); unlock(); }
  if (G.state !== 'menu') {
    if (!free) { inp.mx = inp.mz = 0; inp.dx = inp.dy = 0; }
    if (G.state !== 'title') player.update(dt, inp, G); else titleCam();
    const p = player.p; if (free) {
      S.time += dt; const was = G.indoors; G.indoors = at(5.2); if (was && !G.indoors && !S.lamp) { player.p.z = 4.6; G.indoors = true; G.say('It is too dark out there. First light the lamp on the table.'); }
      if (S.out) { G.tripT = (G.tripT || 0) + dt; if (at(4.6)) arrive(); } else if (!at(6.2)) leave();
      look(); if (hit('use') && G.near) G.near.act(); if (hit('crank') || (hit('use') && !G.near && S.fuel <= 0)) { if (S.fuel <= 0 && lantern.startCrank()) { sfx.crank(); G.say('45 seconds. Run home, or to a lamp.', 4); } }
      if (hit('stone') && !G.indoors) toss(); if (G.wet && !S.told.wet) { S.told.wet = 1; G.say('The water is ice cold. Not without boots.'); } G.wet = 0;
      if (S.out && p.z < ROAD.z - 4 && Math.abs(p.x - ROAD.x) < 30) { if (!lvl('beam')) { p.z = ROAD.z - 4; if (!(G.wall > G.t)) { G.wall = G.t + 6; G.say('The fog stands here like a wall. A stronger light could push it back.', 5); } } else if (p.z < ROAD.end && !S.end1) ending(); else if (p.z < ROAD.end - 4) p.z = ROAD.end - 4; }
      if (lvl('beam') && !S.told.sea && p.z > 26 && G.clear > .8) { S.told.sea = 1; world.under.visible = true; G.under = 0; sfx.whale(); setTimeout(() => G.say('Far out, something moved. It was longer than a ship.', 6), 3500); save(); }
    } else { G.prompt = ''; if (G.end) endFrame(dt); }
    if (G.under !== undefined && G.under < 16) { G.under += dt; world.under.position.y = -12 + 11 * smooth(0, 5, G.under) * (1 - smooth(9, 15, G.under)); world.under.position.x = 20 + G.under * 3; if (G.under >= 16) world.under.visible = false; }
    lantern.update(dt, G.t, p, S.out, free, G.indoors, cam); if (lantern.warn) { lantern.warn = 0; sfx.low(); G.say('The lantern is getting low. Turn back.', 4); }
    if (lantern.just) { lantern.just = 0; G.say(lvl('crank') && !S.crank ? (G.touch ? 'The lantern is out! Use the hand crank.' : 'The lantern is out! Press C for the hand crank.') : 'The lantern is out. Find a light. Any light.', 5); }
    G.dark = lantern.dark; if (free && lantern.dark > 0) { const q = POSTS.find((o) => S.posts[o.id] && !S.used[o.id] && Math.hypot(o.x - p.x, o.z - p.z) < 3); if (q) { lantern.post(q.id); sfx.light(); G.say('The lamp gave you a little of its fire.'); } G.foot = (G.foot || 0) - dt; if (lantern.dark > 5 && G.foot < 0) { G.foot = 1.15; sfx.heavy(clamp((lantern.dark - 4) / 9)); } if (lantern.dark > DARK) fall(); }
    life.update(dt, G); for (const s of G.stones) { s.v.y -= 11 * dt; s.o.position.addScaledVector(s.v, dt); const h = height(s.o.position.x, s.o.position.z); if (s.o.position.y < h) { s.end = 1; if (h > -.05) sfx.stone(); G.noise(NOISE.stone, s.o.position.x, s.o.position.z); s.o.position.y = h + .04; } } G.stones = G.stones.filter((s) => { if (s.end) { s.k = (s.k || 0) + dt; if (s.k > 20) scene.remove(s.o); return false; } return true; });
    G.flying = G.flying.filter((f) => { f.t += dt * 3.4; const k = Math.min(1, f.t), e = k * k; V.set(player.p.x, player.y + .9, player.p.z); f.o.position.lerpVectors(f.a, V, e); f.o.position.y += Math.sin(k * 3.14) * .3; f.o.scale.setScalar(1.15 * (1 - e * .8)); if (k >= 1) scene.remove(f.o); return k < 1; });
  }
  air(dt); world.update(dt, G.t, player.p, G.open, G.clear); home.update(dt, G.t, player.p); black = damp(black, blackTo, 2.6, dt); $('#black').style.opacity = clamp(Math.max(black, lantern.dark > 0 && !G.fall ? lantern.fear * .82 : 0));
  if (G.state !== 'title') hud.update(dt); $('#ui').classList.toggle('off', G.state === 'menu' || !!G.end || !!G.fall); const p = player.p; audioFrame(dt, { where: G.indoors ? 'home' : G.clear > .6 ? 'clear' : 'out', sea: smooth(6, 48, p.z) , danger: G.state === 'play' ? life.danger : 0, fear: lantern.fear, lit: lantern.lit, playing: G.state === 'play' });
  if (G.state === 'play' && !hud.reading && !G.fall && !G.end && (G.sv = (G.sv || 0) + dt) > 6) { G.sv = 0; keep(); } endInput();
}
function keep() { if (G.noSave || G.fall || G.end) return; S.pos = S.out ? [player.p.x, player.p.z, player.yaw] : null; save(); }
function toss() { if (!S.stones) { G.say('No more stones in your pocket.'); return; } S.stones--; const o = model('stone'), d = cam.getWorldDirection(new THREE.Vector3()); o.position.copy(cam.position).addScaledVector(d, .4); scene.add(o); G.stones.push({ o, v: d.multiplyScalar(13).add(new THREE.Vector3(0, 3, 0)) }); sfx.throw(); }
function titleCam() { const a = G.t * .035 + .55; cam.position.set(Math.sin(a) * 31, H0 + 5 + Math.sin(G.t * .1), Math.cos(a) * 31); cam.lookAt(cam.aspect > 1 ? -5 : 0, H0 + (cam.aspect > 1 ? 11 : 8), 0); player.hand.visible = false; }
// fog, colours and the lights that are not the lantern
function air(dt) {
  const p = G.state === 'title' ? cam.position : player.p, title = G.state === 'title', c = lvl('beam') ? inShore(p.z) : 0; G.clear = damp(G.clear, c, .7, dt); const o = G.openFog || 0;
  if (title) { U.uOpen.value = 22; U.uLit.value = 0; } G.open = U.uOpen.value; const spots = [[0, 0, 19, S.lamp ? 1 : .4], ...POSTS.map((q) => [q.x, q.z, 13, S.posts[q.id] ? 1 : 0])]; let k = 0; spots.forEach((s, i) => { U.uSpots.value[i].set(...s); k = Math.max(k, s[3] * (1 - smooth(s[2] * .35, s[2], Math.hypot(p.x - s[0], p.z - s[1])))); });
  const far = smooth(40, 190, Math.hypot(p.x, p.z)); U.uDens.value = title ? .028 : lerp(lerp(.125 + far * .035, .06, k), .0065, Math.max(G.clear, 0)) * (1 - o * .86) ; U.uClear.value = G.clear * (1 - o);
  U.uFog.value.set('#5d7c8a').lerp(V2.set('#3d5868'), far * .55).lerp(V2.set('#46626f'), G.clear * .6); U.uFogUp.value.set('#2c4553').lerp(V2.set('#203441'), far); hemi.intensity = G.indoors && !title ? .34 : lerp(.95, 1.15, G.clear); sky.intensity = G.indoors && !title ? 0 : lerp(.4, 1.1, G.clear);
  let b = null, bd = 28; if (S.lamp) { const d = Math.hypot(p.x, p.z); if (d < 28) { b = G.indoors ? [0, H0 + 2.7, .3, 17] : [1, H0 + 2.4, 6.6, 15]; bd = d; } } for (const q of world.posts) if (S.posts[q.id]) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = [q.x, q.y + 2.15, q.z, 20]; } }
  if (b) { near.position.set(b[0], b[1], b[2]); near.intensity = damp(near.intensity, b[3] * (.95 + .05 * Math.sin(G.t * 8)), 5, dt); } else near.intensity = damp(near.intensity, 0, 5, dt);
  if (title) lantern.l.intensity = 0; else player.hand.visible = !G.fall && lantern.open > 0; player.flame.visible = lantern.lit > .05; player.shine.material.opacity = lantern.lit * .75; player.flame.scale.setScalar(.6 + lantern.lit * .5);
}
const V2 = new THREE.Color();

function begin(fresh) {
  initAudio(); sfx.ui(); $('#screen').classList.add('gone'); $('#ui').hidden = false; G.state = 'play'; player.hand.visible = true; hud.close();
  if (S.out && S.pos) { player.place(...S.pos); G.indoors = false; G.tripT = 30; } else { S.out = false; player.place(0, 2.6, 0); G.indoors = true; }
  if (fresh) { player.place(0, 3.4, 0); black = blackTo = 1; hud.open('', INTRO.map((t) => ({ text: t })), () => { blackTo = 0; lock(); G.say(G.touch ? 'Left thumb walks, right thumb looks.' : 'WASD to walk, mouse to look, E to use things.', 6); }, 'black'); } else { black = 1; blackTo = 0; lock(); }
}
function title(had) {
  $('#load').hidden = true; const b = $('#btns'); b.hidden = false; b.innerHTML = had ? '<button class="go" data-go>Continue</button><button data-new>New game</button>' : '<button class="go" data-new>Start</button>';
  b.addEventListener('click', (e) => { const t = e.target; if (t.dataset.go !== undefined) begin(false); else if (t.dataset.new !== undefined) { if (had && !t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Really delete your game?'; return; } reset(); home.refresh(); begin(true); } }); blackTo = 0;
}
async function start() {
  try { setup(); } catch (e) { $('#sub').textContent = 'This game needs WebGL, and your browser does not offer it.'; $('#load').hidden = true; return; }
  try { await loadAll((p) => { $('#load i').style.width = p * 80 + '%'; }); } catch (e) { $('#sub').textContent = 'The models could not be loaded. Check your connection and reload the page.'; console.error(e); return; }
  await new Promise((r) => setTimeout(r, 30)); const had = restore(); G.hud = hud = new Hud(G); thumbs(); G.world = world = new World(scene, G.quality); G.player = player = new Player(cam, world); G.lantern = lantern = new Lantern(scene, G.quality); G.life = life = new Life(scene); G.home = home = new Home(scene, world); things(); composer(); initInput($('#gl'), () => G.state === 'play'); resize(); addEventListener('resize', resize);
  addEventListener('pagehide', () => { if (G.state !== 'title') keep(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !TEST) { keep(); if (!hud.reading && !G.fall && !G.end) { G.state = 'menu'; hud.pause(); } } });
  if (coarse) inp.touch = true; $('#load i').style.width = '100%'; title(had);
  if (TEST) { window.T = { G, S, U, L, step, render, R, cam, inp, scene, world, player, lantern, life, home, hud, begin, save, reset, stat, lvl, buy, status, fall, NODES, CRATES, POSTS, PLACES, FINDS, MATS, UP }; if (Q.has('manual')) { window.ready = true; return; } }
  let last = performance.now(), slow = 0, n = 0; const loop = (now) => { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, .05); last = now; step(dt); render(); if (!TEST && G.state === 'play' && ++n > 90) { slow = slow * .98 + (dt > .034 ? .02 : 0); if (slow > .75 && G.quality > 0 && !G.told) { G.told = 1; store('lastlight_q', G.quality - 1); G.say('This runs slowly here. Next time the game starts with simpler graphics.', 6); } } }; requestAnimationFrame(loop);
}
start();
