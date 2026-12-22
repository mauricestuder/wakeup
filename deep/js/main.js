// Crush Depth: start, camera, game loop, collecting, scanning, photos, dying and winning.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/post/EffectComposer.js';
import { RenderPass } from '../vendor/post/RenderPass.js';
import { UnrealBloomPass } from '../vendor/post/UnrealBloomPass.js';
import { OutputPass } from '../vendor/post/OutputPass.js';
import { loadAll, model } from './assets.js';
import { makeNoise, makeSea, makePuffs, waterColor, U } from './water.js';
import { World } from './world.js';
import { Sub } from './sub.js';
import { Life } from './creatures.js';
import { Base, SITES } from './base.js';
import { Hud } from './hud.js';
import { HOME, OUTPOST, WRECK, STATION, RUBBLE, W, M, density, ground, clearLine, zoneAt } from './map.js';
import { DEPOSITS, CHESTS, VENTS, MATS, CREATURES, ORDER, GEAR } from './data.js';
import { S, restore, save, reset, stat, lvl, progress, sum, give, load, store } from './state.js';
import { initInput, readInput, inp, hit, endInput } from './input.js';
import { initAudio, audioFrame, sfx, toggleMute, isMuted } from './audio.js';
import { rng, damp, clamp, lerp, smooth } from './noise.js';

const $ = (q) => document.querySelector(q), Q = new URLSearchParams(location.search), TEST = Q.has('test');
const coarse = matchMedia('(pointer:coarse)').matches;
let quality = Q.has('q') ? +Q.get('q') : load('crush_q', coarse ? 1 : 2);

const G = { t: 0, red: 0, shake: 0, marks: [], state: 'title', zone: 0, prompt: '', nodes: [], photo: false, scanP: 0, life: { danger: 0 } };
const V = new THREE.Vector3();
let R, scene, cam, comp, sea, world, hemi, sun, base, dist = 32, cx = HOME.x, cy = -20, bloom;

function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][quality]);
  R.setPixelRatio(pr); R.setSize(w, h); comp?.setPixelRatio(pr); comp?.setSize(w, h); cam.aspect = w / h; dist = w / h < 1 ? 40 : 27; cam.updateProjectionMatrix(); G.hud.size();
  sea.snow.uniforms.uPx.value = h * pr / 30; G.puffs.mat.uniforms.uPx.value = h * pr / 620;
}
function setup() {
  R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: quality === 0, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.35; R.shadowMap.enabled = quality > 0; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(37, 1, 1, 260);
  hemi = new THREE.HemisphereLight('#bff4ff', '#1d4a52', 1); sun = new THREE.DirectionalLight('#e8fff4', 1); sun.position.set(-.45, 1, .55); scene.add(hemi, sun);
  makeNoise(); sea = makeSea(scene); G.puffs = makePuffs(scene, quality ? 520 : 260);
  if (quality > 0) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality > 1 ? 4 : 2 });
    comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .6, .82); const hp = bloom.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.);'); comp.addPass(bloom); comp.addPass(new OutputPass());
  }
}
function render() { R.info.reset(); comp ? comp.render() : R.render(scene, cam); }

// ---- things in the world
function placeThings() {
  world.keep.push([HOME.x, HOME.y + 1, 9], [HOME.x - 14, HOME.y + 1, 10], [HOME.x + 14, HOME.y + 1, 10], [HOME.x + 25, HOME.y + 1, 7], [OUTPOST.x, OUTPOST.y + 1, 9]);
  const wr = model('wreck'); wr.scale.setScalar(1.15); wr.rotation.set(.13, -Math.PI / 2 - .28, .1, 'YXZ'); wr.position.set(WRECK.x + 2, WRECK.y - 1.2, -11); scene.add(wr); world.keep.push([WRECK.x, WRECK.y, 12]); G.wreck = wr;
  const st = model('station'); st.position.set(STATION.x, STATION.y - .3, -7); st.scale.setScalar(1.05); scene.add(st); G.station = st; world.keep.push([STATION.x, STATION.y + 1, 11]);
  for (const [x, y] of VENTS) { const g = ground(x, y + 12, -3.5, 26); if (g !== null) { world.fixed('vent', x, g - .2, -3.5, 1, x); (G.vents ||= []).push([x, g + 4, -3.5]); world.keep.push([x, g, 3]); for (let i = 0; i < 4; i++) { const X = x + (i - 1.5) * 1.9, q = ground(X, g + 5, -2 - i % 2 * 3, 9); if (q !== null) world.fixed('worms', X, q, -2 - i % 2 * 3, .9 + i * .12, i); } } }
  for (const [n, x, y, z, s, r] of [['arch', 98, -20, -9, 1.3, .2], ['arch', 158, -44, -10, 1.3, -.2], ['ribs', 170, -285, -8, 1.3, 1.45], ['skull', 187, -285, -5, 1.3, -1.9], ['ribs', 262, -285, -10, 1, 1.7], ['spire1', 262, -176, -14, 1.2, 0], ['spire1', 150, -176, -15, 1.3, 2], ['spire0', 84, -24, -14, .8, 1]]) { const g = ground(x, y + 8, z, 40); if (g !== null) world.fixed(n, x, g - .4, z, s, r); }
  // air plants: a breath of oxygen
  G.air = []; for (const [x, y] of [[92, -20], [130, -30], [176, -50], [212, -70], [272, -88], [326, -98], [140, -84], [262, -115], [300, -160], [160, -170], [92, -172], [66, -230], [120, -275], [180, -275], [250, -275], [336, -224], [206, -210]]) { const g = ground(x, y + 6, -1.2, 40); if (g !== null) { world.fixed('airplant', x, g, -1.2, 1.15, x); world.keep.push([x, g, 2]); G.air.push({ x, y: g + 1.2, cd: 0 }); } }
  // materials
  const r = rng(9), used = [];
  DEPOSITS.forEach(([k, x0, x1, y0, y1, n], di) => { let c = 0; for (let i = 0; i < n * 200 && c < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()); if (density(x, y) < 1.8) continue; const g = ground(x, y, 0, 40); if (g === null || g < y0 - 4 || density(x, g + 2) < 1.05 || (Math.abs(x - HOME.x - 3) < 25 && g > -32) || Math.hypot(x - OUTPOST.x, g - OUTPOST.y) < 7 || used.some((u) => Math.hypot(u[0] - x, u[1] - g) < 2.7)) continue; used.push([x, g]); addNode(`${di}_${c++}`, k, x, g, r); } });
  for (const c of CHESTS) { const g = ground(c.x, c.y, 0, 30); const o = model('chest', {}, true); o.position.set(c.x, g - .05, -.4); o.scale.setScalar(1.25); o.rotation.y = -.35; scene.add(o); G.nodes.push({ id: c.id, chest: c, x: c.x, y: g + .6, o }); world.keep.push([c.x, g, 3]); }
  for (const b of RUBBLE) { const g = new THREE.Group(), q = rng(b.x); for (let i = 0; i < 13; i++) { const m = model('rock' + (i % 4)), a = q() * 6.28, d = Math.sqrt(q()) * b.r * .8; m.position.set(Math.cos(a) * d, Math.sin(a) * d, -q() * 3 + .8); m.scale.setScalar(1.5 + q() * 1.5); m.rotation.set(q() * 6, q() * 6, 0); g.add(m); } g.position.set(b.x, b.y, 0); scene.add(g); b.o = g; }
  for (let i = 0; i < 12; i++) ground(0, 0);
}
function addNode(id, k, x, g, r) { const o = model(k); o.position.set(x, g - .08, -.3); o.scale.setScalar(1.15 + r() * .3); o.rotation.y = r() * 6.28; scene.add(o); G.nodes.push({ id, k, x, y: g + .5, o }); }
const gone = (n) => (n.chest ? S.chests[n.id] : S.taken[n.id] && S.time - S.taken[n.id] < 240);

// ---- picture helpers
G.toScreen = (x, y, z = 0) => { V.set(x, y, z).project(cam); const h = innerHeight; return { x: (V.x * .5 + .5) * innerWidth, y: (-V.y * .5 + .5) * h, k: h / (2 * Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - z)) }; };
const toWorld = (px, py) => { V.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(cam.position); const k = -cam.position.z / V.z; return { x: cam.position.x + V.x * k, y: cam.position.y + V.y * k }; };
G.say = (t, bad) => G.hud.say(t, bad); G.flash = (a) => { G.red = Math.min(1, G.red + a); };
G.fade = (f) => { $('#fade').style.opacity = 1; setTimeout(() => { f(); setTimeout(() => { $('#fade').style.opacity = 0; }, 250); }, 480); };
G.jump = () => { cx = G.sub.x; cy = G.sub.y + 1; camera(0); world.update(cx, cy, 44, 26, 99); };

// ---- actions
function doGrab() {
  const s = G.sub; if (s.docked || s.dead) return;
  const n = G.near; if (!n) return;
  if (n.dock) { base.dock(n.dock); return; } if (n.site) { base.buildOutpost(); return; }
  if (n.crate) { give(S.carry, S.crate.carry); Object.assign(S.film, S.crate.film); S.crate = null; G.crateO.visible = false; sfx.scanned(); G.say('You got your lost cargo back'); save(); return; }
  if (n.rub) { sfx.drill(); s.arm = 1; s.noise = 1; S.rubble[n.rub.id] = 1; G.shake = .5; for (let i = 0; i < 40; i++) G.puffs.add(n.rub.x + (Math.random() - .5) * 8, n.rub.y + (Math.random() - .5) * 8, Math.random() * 2, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 1, .3, 2.4, 1, '#6d6a60', .6, .5); n.rub.o.visible = false; G.say('The way is open'); save(); return; }
  const room = stat.cargo() - sum(S.carry); if (room <= 0) { sfx.full(); G.say('Cargo is full. Bring it to your base', 1); return; }
  s.arm = 1; sfx.grab();
  if (n.chest) { S.chests[n.id] = 1; give(S.carry, n.chest.give); G.say('Treasure: ' + Object.entries(n.chest.give).map(([k, v]) => `${v} ${MATS[k].name.toLowerCase()}`).join(', ')); sfx.scanned(); save(); } else { S.taken[n.id] = S.time || .01; give(S.carry, { [n.k]: Math.min(2, room) }); }
  G.fly.push({ o: n.o, t: 0, x: n.o.position.x, y: n.o.position.y, z: n.o.position.z, s: n.o.scale.x, keep: !!n.chest });
}
G.fly = [];
function doSonar() { const s = G.sub; if (s.bat < 5) { sfx.no(); return; } s.bat -= 5; s.noise = Math.max(s.noise, 1.1 * stat.noise() + .3); sfx.sonar(); G.ping = { x: s.x, y: s.y, t: 0 }; G.marks = [];
  const add = (x, y, c, n, big, near) => { const d = Math.hypot(x - s.x, y - s.y); if (d < 48) { G.marks.push({ x, y, c, n, big, near, t: -d / 30, life: 7 }); sfx.echo(d / 30); } };
  for (const n of G.nodes) if (!gone(n)) add(n.x, n.y, n.chest ? '#ffd24a' : MATS[n.k].color, n.chest ? 'Chest' : '', false, !n.chest); for (const a of G.life.all) add(a.x, a.y, a.danger !== undefined ? '#ff5a48' : S.scans[a.id] ? '#8fb6bf' : '#7affd2', S.scans[a.id] ? '' : a.danger !== undefined ? 'Very large' : 'Unknown', a.d.len > 9); for (const r of RUBBLE) if (!S.rubble[r.id]) add(r.x, r.y, '#c89a6a', 'Loose rocks'); if (S.crate) add(S.crate.x, S.crate.y, '#ff7a6a', 'Your cargo');
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) see(s.x + a * 14, s.y + b * 14); }
const see = (x, y) => { S.seen[((x - W.x0) / 14 | 0) + '_' + ((W.y1 - y) / 14 | 0)] = 1; };
function doShock() { const s = G.sub; if (!S.tech.shock) return; if (s.bat < 15) { sfx.no(); G.say('Not enough battery for a shock', 1); return; } s.bat -= 15; sfx.shock(); G.white = 1; s.noise = 1; for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28; G.puffs.add(s.x + Math.cos(a) * 2, s.y + Math.sin(a) * 1.4, 1, Math.cos(a) * 12, Math.sin(a) * 12, 0, .12, .5, 1, '#aef6ff', 1); } for (const a of G.life.all) if (a.dist < 11 && !a.d.far) a.shocked(G); }
function doKit() { const s = G.sub; if (S.kits < 1 || s.hp >= stat.hull()) { sfx.no(); return; } S.kits--; s.hp = Math.min(stat.hull(), s.hp + 50); sfx.kit(); G.say(`Hull repaired. ${S.kits} kits left`); }

// ---- scanning and photos
function scanning(dt) {
  const s = G.sub; G.canScan = null; let best = null, bd = 1e9;
  for (const a of G.life.all) { const r = a.d.far ? 46 : 9 + a.d.len * .6; if (a.dist > r || a.dist > bd || (S.scans[a.id] && !inp.scan)) continue; const p = G.toScreen(a.x, a.y, a.z); if (p.x < 0 || p.x > innerWidth || p.y < 0 || p.y > innerHeight) continue; if (!a.d.far && !clearLine(s.x, s.y, a.x, a.y)) continue; bd = a.dist + (S.scans[a.id] ? 50 : 0); best = a; }
  if (best && !S.scans[best.id]) G.canScan = best;
  if (inp.scan && best && !s.dead) { if (G.scanT !== best) { G.scanT = best; G.scanP = 0; } const o = G.scanP; G.scanP += dt / best.d.time; if ((o * 8 | 0) !== (G.scanP * 8 | 0) && o < 1) sfx.scanTick(Math.min(1, G.scanP)); if (G.scanP >= 1 && !S.scans[best.id]) { S.scans[best.id] = 1; sfx.scanned(); const u = best.d.unlock; G.say(`New in your book: ${best.d.name}${u ? '. It gave you an idea for new technology' : ''}`); save(); } } else { G.scanT = null; G.scanP = 0; }
}
G.frame = () => { const h = Math.min(innerHeight * .46, innerWidth * .34), w = h * 1.5; return { x: clamp(G.fx - w / 2, 0, innerWidth - w), y: clamp(G.fy - h / 2, 30, innerHeight - h - 34), w, h }; };
G.judge = () => {
  const f = G.frame(); let best = null;
  for (const a of G.life.all) { if (!a.o.visible || a.dist > 60) continue; const p = G.toScreen(a.x, a.y, a.z); if (p.x < f.x || p.x > f.x + f.w || p.y < f.y || p.y > f.y + f.h) continue; if (!a.d.far && !clearLine(G.sub.x, G.sub.y, a.x, a.y)) continue;
    const size = a.d.len * a.sc * p.k / f.w, off = Math.hypot(p.x - f.x - f.w / 2, p.y - f.y - f.h / 2) / f.w, lit = -a.y < 60 || a.d.far || G.sub.inLight(a.x, a.y, .15) || ['jelly', 'glowsquid', 'siphon'].includes(a.id), im = a.id === 'fusilier'; if (!lit && a.id !== 'angler') continue; if (!lit) continue; if (size < .09 && !im) continue;
    const stars = 1 + (size > .27 || im ? 1 : 0) + (off < .2 && size < 1.5 ? 1 : 0), v = stars * 10 + size + (S.photos[a.id] ? 0 : 5); if (!best || v > best.v) best = { a, stars, v }; }
  return best;
};
function shoot() {
  const r = G.judge(), f = G.frame(); render(); const c = document.createElement('canvas'); c.width = 330; c.height = 220; const k = R.domElement.width / innerWidth; c.getContext('2d').drawImage(R.domElement, f.x * k, f.y * k, f.w * k, f.h * k, 0, 0, 330, 220); G.white = .9; sfx.photo(); G.photo = false; G.sub.noise = Math.max(G.sub.noise, .1);
  if (!r) { G.say('Nothing on the photo'); return; } const id = r.a.id, old = Math.max(S.photos[id]?.stars || 0, S.film[id]?.stars || 0); for (let i = 0; i < r.stars; i++) setTimeout(() => sfx.star(i), 250 + i * 170);
  if (r.stars > old) { S.film[id] = { stars: r.stars, img: c.toDataURL('image/jpeg', .72) }; G.say(id === 'angler' ? 'You have it! Now get out of here alive.' : `${r.a.d.name}: ${r.stars} star${r.stars > 1 ? 's' : ''}. Dock to save the photo`); if (id === 'angler') { r.a.aware = Math.max(r.a.aware, .75); } } else G.say(`You already have a ${old} star photo of this one`);
}

// ---- dying and winning
G.die = (why) => {
  const s = G.sub; if (s.dead) return; s.dead = true; s.held = null; sfx.die(); G.photo = false; G.shake = 1; for (let i = 0; i < 60; i++) G.puffs.add(s.x + (Math.random() - .5) * 3, s.y + (Math.random() - .5) * 2, Math.random(), (Math.random() - .5) * 4, Math.random() * 3, 0, .08 + Math.random() * .3, 4);
  let saved = 0; const lost = sum(S.carry) || Object.keys(S.film).length; if (lost) { const k = stat.saved(); let n = 0; for (const q in S.carry) { const c = Math.round(S.carry[q] * k); S.mats[q] = (S.mats[q] || 0) + c; S.carry[q] -= c; n += c; } saved = n; if (sum(S.carry) || Object.keys(S.film).length) S.crate = { x: s.x, y: s.y, carry: S.carry, film: S.film }; } const left = sum(S.carry) || Object.keys(S.film).length; S.carry = {}; S.film = {}; S.out = false; save();
  setTimeout(() => show('dead', why, lost ? `${saved ? `Your crew saved ${saved} pieces. ` : ''}${S.crate && saved ? 'The rest' : 'Your cargo'} floats where you went down.`.replace(/^(Your crew saved \d+ pieces\. ).*/, (m, a) => (left ? m : a)) + (left ? ' Fetch it to get it back.' : '') : 'You were not carrying anything.', [['Wake up at the base', respawn]]), 1900);
};
function respawn() { G.fade(() => { const k = S.at === 'outpost' && S.outpost ? 'outpost' : 'home', s = G.sub; s.dead = false; s.fill(); s.light = true; S.out = true; s.place(SITES[k].x, SITES[k].y + 5); s.hurtT = 9; G.life.calm(); G.red = 0; hide(); G.jump(); }); }
G.win = () => { sfx.win(); const n = Object.keys(S.scans).length; show('win', 'What a photo', `The first picture of the giant anglerfish. The whole world talks about it, and about your base.\n\n${n} of ${ORDER.length} creatures scanned.`, [['Back to the base', () => { hide(); base.open(G.sub.docked === 'home' ? 'build' : 'gear'); }]], S.photos.angler?.img); };
// the last building stands: a slow look at everything you built, then the ending
G.finish = () => { G.tour = 5; $('#menu').hidden = true; sfx.win(); };
function ending() { render(); const c = document.createElement('canvas'), k = R.domElement; c.width = 660; c.height = 372; const w = Math.min(k.width, k.height * 1.774), h = w / 1.774; c.getContext('2d').drawImage(k, (k.width - w) / 2, (k.height - h) / 2, w, h, 0, 0, 660, 372); show('win', 'Your ocean city stands', `You came with one small dome and built all of this.\n\n${S.trips} expeditions, ${Math.floor(S.time / 60)} minutes under water, ${Math.round(S.deepest)} m deepest dive.`, [['Keep building', () => { hide(); base.open('build'); }]], c.toDataURL('image/jpeg', .85)); }

function show(state, title, text, btns, img) {
  G.state = state; $('#ui').hidden = true; $('#over').hidden = true; const e = $('#screen'); e.hidden = false; e.style.opacity = 1; e.querySelector('h1').textContent = title; $('#sub').textContent = text; $('#load').hidden = true; e.classList.toggle('photo', !!img); const b = $('#btns'); b.hidden = false; b.innerHTML = ''; e.querySelector('.shot')?.remove();
  if (img) { const i = new Image(); i.src = img; i.className = 'shot'; i.alt = ''; $('#sub').before(i); }
  btns.forEach(([t, f], i) => { const q = document.createElement('button'); q.textContent = t; if (!i) q.className = 'main'; q.onclick = () => { initAudio(); sfx.ui(); f(q); }; b.append(q); if (!i) q.focus({ preventScroll: true }); });
}
function hide() { G.state = 'play'; const e = $('#screen'); e.style.opacity = 0; e.hidden = true; $('#ui').hidden = $('#over').hidden = false; document.activeElement?.blur(); }
const qn = ['Low', 'Medium', 'High'];
function pause() {
  save(); show('pause', 'Paused', 'WASD drive, mouse aims the light, Shift boost, F light, Q sonar, E grab and dock, R scan, P photo, X shock, H repair, B book, N map', [['Continue', hide], [`Sound: ${isMuted() ? 'off' : 'on'}`, (b) => { b.textContent = `Sound: ${toggleMute() ? 'off' : 'on'}`; }], [`Graphics: ${qn[quality]}`, () => { store('crush_q', (quality + 2) % 3); save(); location.reload(); }], ['Start over', (b) => { if (b.dataset.s) { reset(); location.reload(); } else { b.dataset.s = 1; b.textContent = 'Really delete everything?'; } }]]);
}
function title(had) { show('title', 'Crush Depth', 'Build your home at the bottom of the sea. Everything you need for it lies out there in the dark.', had ? [['Continue', begin], ['New game', (b) => { if (b.dataset.s) { reset(); location.reload(); } else { b.dataset.s = 1; b.textContent = 'Delete the old game?'; } }]] : [['Dive', begin]]); }
function begin() { const k = SITES[S.at === 'outpost' && S.outpost ? 'outpost' : 'home']; G.sub.place(k.x, k.y + 5); if (k !== HOME) G.jump(); hide(); G.zone = -1; if (!S.trips && !S.time) setTimeout(() => G.say(inp.touch || coarse ? 'Left thumb steers. Collect scrap metal and copper for your base' : 'Drive with WASD. Collect scrap metal and copper for your base with E'), 1800); }

// ---- camera
function camera(dt) {
  const s = G.sub, tan = Math.tan(cam.fov * Math.PI / 360), v = base?.viewing || G.tour > 0 ? base.view(tan) : null, a = G.state === 'title' ? 0 : 1, lx = s.docked ? 0 : clamp(s.vx * .55, -7, 7) + Math.cos(s.aim) * 3.4 * a, ly = s.docked ? .8 : clamp(s.vy * .4, -4, 4) + Math.sin(s.aim) * 2.2 + .9;
  cx = dt ? damp(cx, s.x + lx, 2.2, dt) : s.x; cy = dt ? damp(cy, Math.min(-3, s.y + ly), 2.4, dt) : Math.min(-3, s.y + 1);
  const big = G.life.danger > .6 ? 1.14 : s.docked ? .82 : 1; G.zoom = damp(G.zoom ?? 1, big * (S.scans && s.y > -112 && s.x > 135 && s.y < -36 ? 1.1 : 1), 1.2, dt || .01); G.vk = damp(G.vk || 0, v ? 1 : 0, v ? 3 : 4, dt || 1); if (v) G.vt = v; if (G.vk < .001) G.vk = 0; if (G.vt && G.vk) { if (G.tour > 0) { G.vt.x = lerp(G.vt.x, HOME.x + 3, 1); G.vt.d *= .92; } }
  const q = G.vk && G.vt ? G.vk * G.vk * (3 - 2 * G.vk) : 0, D = lerp(dist * G.zoom, G.vt?.d || 0, q), bx = cx, by = cy; if (q) { cx = lerp(cx, G.vt.x, q); cy = lerp(cy, G.vt.y, q); }
  const k = Math.max(s.shake, G.shake) ** 1.5, t = G.t * 31;
  cam.position.set(cx + Math.sin(t) * k * .7, cy + 1.6 + Math.sin(t * 1.3 + 1) * k * .7, D); cam.lookAt(cx + Math.sin(t) * k * .5, cy + Math.sin(t * 1.3 + 1) * k * .5, 0); cam.rotation.z = Math.sin(t * .8) * k * .015 + Math.sin(G.t * .3) * .004; cam.updateMatrixWorld();
  const hh = tan * (D + 26), hw = hh * cam.aspect; G.look = [cx, cy]; cx = bx; cy = by; return [hw, hh];
}
function atmosphere(dt) {
  const y = cam.position.y - 1.6, l = Math.exp(Math.min(0, y + 6) * .021), deep = smooth(-190, -240, y); U.uCam.value.copy(cam.position); U.uNear.value = cam.position.z - 3; U.uDens.value = lerp(.0145, .026, smooth(-30, -130, y)); U.uCaust.value = 1.1;
  hemi.intensity = 1.55 * l + lerp(.8, .85, deep); hemi.color.set('#c8f6ff').lerp(waterColor(y - 4), .28); hemi.groundColor.set('#6f9a90').multiplyScalar(.25 + l * .6); sun.intensity = 2.2 * l + .22; sun.color.set('#fff6dc').lerp(waterColor(y), clamp(-y / 110)); R.toneMappingExposure = lerp(.95, 1.5, smooth(-15, -120, y)); if (bloom) bloom.strength = lerp(.18, .45, smooth(-20, -140, y));
  U.uDim.value = 1; sea.update(cam.position); const s = G.sub, u = sea.snow.uniforms; u.uSub.value.set(s.x + s.face * 1.3, s.y + .8, 0); u.uAim.value.set(Math.cos(s.aim), Math.sin(s.aim)); u.uLit.value = s.lit * clamp(-s.y / 50, .1, 1); u.uRange.value = stat.range() * 1.3;
}

// drones collect while you are out: only what grows in zones you have already reached
function drones(dt) {
  const l = lvl('drones'); if (!l || (S.drone += dt) < [40, 28, 18][l - 1]) return; S.drone = 0;
  const p = ['scrap', 'copper', 'scrap', ...(S.reach > 0 ? ['quartz', 'quartz'] : []), ...(S.reach > 1 ? ['sulphur', 'glowcrystal'] : []), ...(S.reach > 2 ? ['abyssore'] : [])], k = p[Math.random() * p.length | 0]; give(S.mats, { [k]: 1 }); give(S.flown ||= {}, { [k]: 1 });
}

// ---- one step of the game
function step(dt) {
  const s = G.sub, play = G.state === 'play', menu = !$('#menu').hidden; G.t += dt; U.uT.value = G.t; readInput();
  if (menu || !play) { inp.mx = inp.my = 0; inp.boost = inp.scan = false; }
  if (play && hit('pause')) { if (menu) base.back(); else if (G.photo) G.photo = false; else pause(); } else if (G.state === 'pause' && hit('pause')) hide();
  if (hit('mute')) toggleMute();
  if (play) {
    if (!s.docked && !s.dead) { S.time += dt; S.reach = Math.max(S.reach, zoneAt(s.y)); drones(dt); } if (G.tour > 0 && (G.tour -= dt) <= 0) { G.tour = 0; ending(); return; }
    if (hit('book')) { if (menu) base.close(); else if (!s.dead && !s.docked) base.open('book'); } if (hit('map')) { if (menu) base.close(); else if (!s.dead && !s.docked) base.open('map'); }
    if (s.docked) G.marks = [];
    if (menu && s.docked && hit('grab')) base.close();
    else if (!menu && !s.docked && !s.dead) {
      if (hit('light')) { if (s.bat > 0) { s.light = !s.light; sfx.light(s.light); } else sfx.no(); } if (hit('sonar')) doSonar(); if (hit('shock')) doShock(); if (hit('kit')) doKit();
      const was = G.photo; if (hit('photo')) { if (was && inp.touch) shoot(); else { G.photo = !was; G.fx = inp.aim ? inp.px : innerWidth / 2 + s.face * 120; G.fy = inp.aim ? inp.py : innerHeight / 2; if (G.photo) sfx.ui(); } } else if (was && (inp.click || hit('enter'))) shoot(); if (hit('cancel')) G.photo = false;
      if (G.photo) { if (inp.touch && inp.look) { const L = inp.look; G.fx += L.x - L.x0; G.fy += L.y - L.y0; L.x0 = L.x; L.y0 = L.y; } else if (!inp.touch && inp.aim) { G.fx = inp.px; G.fy = inp.py; } G.fx = clamp(G.fx, 0, innerWidth); G.fy = clamp(G.fy, 0, innerHeight); }
    }
  }
  // where the light points
  G.aimAt = null; if (play && !menu) { if (G.photo) G.aimAt = toWorld(G.fx, G.fy); else if (inp.touch) { if (inp.look && Math.hypot(inp.look.x - inp.look.x0, inp.look.y - inp.look.y0) > 12) G.aimAt = { x: s.x + inp.look.x - inp.look.x0, y: s.y - inp.look.y + inp.look.y0 }; } else if (inp.aim && performance.now() - inp.aimT < 5000) G.aimAt = toWorld(inp.px, inp.py); }
  if (G.state !== 'pause') {
    s.update(dt, G); if (s.docked) base.hold(dt); G.life.update(dt, G); if (s.dead) { s.vy = damp(s.vy, -1.6, 1, dt); s.pitch = damp(s.pitch, -.5, .5, dt); }
    for (const v of G.vents || []) if (Math.abs(v[0] - cx) < 45 && Math.abs(v[1] - cy) < 34) { if (Math.random() < dt * 9) G.puffs.add(v[0] + (Math.random() - .5) * .4, v[1], v[2], (Math.random() - .5) * .8, 2.2 + Math.random(), 0, .35, 4.6, 1, '#0c0f10', .6, .6); if (Math.random() < dt * 5) G.puffs.add(v[0], v[1] - .1, v[2], (Math.random() - .5), 2, .3, .06, 1.2, 1, '#ff8a3a', 1); if (Math.hypot(s.x - v[0], s.y - v[1] + 2) < 7 && !s.docked) s.bat = Math.min(stat.battery(), s.bat + dt * 5); }
    for (const a of G.air) { a.cd -= dt; const d = Math.hypot(s.x - a.x, s.y - a.y); if (d < 45 && Math.random() < dt * (a.cd < 0 ? 3 : .3)) G.puffs.add(a.x + (Math.random() - .5), a.y, -1, 0, .8, 0, .08 + Math.random() * .16, 3.5); if (play && !s.dead && a.cd < 0 && d < 3.4 && s.o2 < stat.oxygen() - 10) { a.cd = 50; s.o2 = Math.min(stat.oxygen(), s.o2 + 30); s.choke = 0; sfx.kit(); G.say('Fresh air: +30 s oxygen'); for (let i = 0; i < 18; i++) G.puffs.add(a.x + (Math.random() - .5) * 2, a.y + Math.random(), 0, 0, 1, 0, .1 + Math.random() * .25, 2.5); } }
  }
  // what is in reach
  G.prompt = ''; G.near = null;
  if (play && !s.dead && !s.docked && !menu) {
    const dk = base.near(s); let bd = 4.3, n = null; for (const q of G.nodes) { const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd && !gone(q)) { bd = d; n = q; } }
    if (S.crate && Math.hypot(S.crate.x - s.x, S.crate.y - s.y) < 4.5) { G.near = { crate: 1 }; G.prompt = 'Take your lost cargo (E)'; G.promptWord = 'Take'; } else if (n) { G.near = n; G.prompt = n.chest ? 'Open the chest (E)' : `Grab ${MATS[n.k].name.toLowerCase()} (E)`; G.promptWord = n.chest ? 'Open' : 'Grab'; } else if (dk) { G.near = { dock: dk }; G.prompt = 'Dock (E)'; G.promptWord = 'Dock'; } else if (base.nearSite(s)) { G.near = { site: 1 }; G.prompt = 'Build the outpost here (E)'; G.promptWord = 'Build'; }
    else { const r = RUBBLE.find((q) => !S.rubble[q.id] && Math.hypot(q.x - s.x, q.y - s.y) < q.r + 4.5); if (r) { if (S.tech.drill) { G.near = { rub: r }; G.prompt = 'Drill through the rocks (E)'; G.promptWord = 'Drill'; } else { G.prompt = 'Loose rocks. A drill could open this'; G.promptWord = 'Rocks'; } } }
    if (hit('grab')) doGrab(); if (!G.photo) scanning(dt); else { G.scanT = null; G.canScan = null; }
  } else { G.scanT = null; G.canScan = null; }
  for (const n of G.nodes) if (!n.fly) { const v = Math.abs(n.x - cx) < 50 && Math.abs(n.y - cy) < 36 && !(gone(n) && !n.chest); n.o.visible = v; if (n.chest && gone(n)) n.o.visible = Math.abs(n.x - cx) < 50 && Math.abs(n.y - cy) < 36; }
  G.fly = G.fly.filter((f) => { if (f.keep) return false; f.t += dt * 2.4; const k = Math.min(1, f.t), q = k * k; f.o.visible = true; f.o.position.set(lerp(f.x, s.x + s.face * 1.2, q), lerp(f.y, s.y - .6, q) + Math.sin(k * 3.14) * .6, lerp(f.z, .5, q)); f.o.scale.setScalar(f.s * (1 - q * .85)); if (k >= 1) { f.o.visible = false; f.o.position.set(f.x, f.y, f.z); f.o.scale.setScalar(f.s); return false; } return true; });
  for (const b of RUBBLE) b.o.visible = !S.rubble[b.id] && Math.abs(b.x - cx) < 55 && Math.abs(b.y - cy) < 40; G.wreck.visible = Math.abs(WRECK.x - cx) < 75 && cy > -130; G.station.visible = Math.abs(STATION.x - cx) < 70 && cy < -120 && cy > -225;
  G.crateO.visible = !!S.crate; if (S.crate) { G.crateO.position.set(S.crate.x, S.crate.y + Math.sin(G.t) * .2, 0); G.crateO.rotation.y = G.t * .4; }
  if (G.ping && (G.ping.t += dt) > 2.4) G.ping = null; G.marks = G.marks.filter((m) => (m.t += dt) < m.life); G.shake = Math.max(0, G.shake - dt); G.red = Math.max(0, G.red - dt * 1.4);
  if (G.white) { G.white = Math.max(0, G.white - dt * 3.5); $('#fade').style.cssText = G.white ? `background:#dffaff;opacity:${G.white};transition:none` : ''; }
  base.update(dt, G.t); G.puffs.update(dt);
  const [hw, hh] = camera(dt); G.pend = world.update(G.look[0], G.look[1], hw, hh, G.state === 'title' ? 2 : 1); atmosphere(dt); see(s.x, s.y); if (play) { see(s.x + 9, s.y); see(s.x - 9, s.y); see(s.x, s.y - 9); see(s.x, s.y + 9); const z = zoneAt(s.y); if (z !== G.zone && Math.abs(s.y + [0, 42, 112, 200][Math.max(z, G.zone)] || 9) > 1) { if (z > G.zone || G.zone < 0) G.hud.zone(z); G.zone = z; } }
  if (play) G.hud.update(dt); audioFrame(dt, Math.min(1, Math.hypot(s.vx, s.vy) / 14), s.boosting, s.y, G.life.danger, play); endInput();
  if (play && (G.sv = (G.sv || 0) + dt) > 12) { G.sv = 0; save(); }
}

// small pictures of every animal for the book
function thumbs() {
  G.thumbs = {}; const c = new THREE.PerspectiveCamera(30, 1.5, .1, 100), sc = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(198, 132), buf = new Uint8Array(198 * 132 * 4), wh = new THREE.MeshBasicMaterial({ color: '#fff', side: 2 }), cv = document.createElement('canvas'); cv.width = 198; cv.height = 132; const x = cv.getContext('2d');
  for (const id of ORDER) { const m = model(id); m.rotation.y = -1.35; sc.add(m); const b = new THREE.Box3().setFromObject(m), z = b.getSize(new THREE.Vector3()), q = b.getCenter(new THREE.Vector3()); c.position.set(q.x, q.y, q.z + Math.max(z.x / 1.5, z.y) * 2.15 + z.z / 2); sc.overrideMaterial = wh; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, c); R.readRenderTargetPixels(rt, 0, 0, 198, 132, buf); const im = x.createImageData(198, 132); for (let j = 0; j < 132; j++) im.data.set(buf.subarray(j * 792, j * 792 + 792), (131 - j) * 792); x.putImageData(im, 0, 0); G.thumbs[id] = cv.toDataURL(); sc.remove(m); } R.setRenderTarget(null); rt.dispose();
}

async function start() {
  G.hud = new Hud(G); try { setup(); } catch (e) { $('#sub').textContent = 'This game needs WebGL, and your browser does not offer it.'; $('#load').hidden = true; return; }
  try { await loadAll((p) => { $('#load i').style.width = p * 80 + '%'; }); } catch (e) { $('#sub').textContent = 'The models could not be loaded. Check your connection and reload the page.'; console.error(e); return; }
  const had = restore(); world = new World(scene, quality); G.world = world; placeThings(); G.sub = new Sub(scene, quality); G.base = base = new Base(scene, G); G.life = new Life(scene); G.crateO = model('crate', {}, true); G.crateO.scale.setScalar(1.3); scene.add(G.crateO); thumbs();
  const k = SITES[S.at === 'outpost' && S.outpost ? 'outpost' : 'home']; G.sub.place(k.x + 7, k.y + 8); initInput($('#gl')); resize(); addEventListener('resize', resize); addEventListener('pagehide', () => { if (G.state === 'play') save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !TEST && $('#menu').hidden) pause(); });
  G.jump(); if (coarse) inp.touch = true; $('#load i').style.width = '100%'; title(had && (S.time > 5 || S.trips > 0));
  if (TEST) { window.T = { G, S, step, render, cam, R, inp, scene, world, hide, begin, jump: G.jump, stat }; if (Q.has('manual')) { window.ready = true; return; } }
  let last = performance.now(), slow = 0, frames = 0; const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt * (G.photo ? .4 : 1)); render(); if (!TEST && G.state === 'play' && ++frames > 90) { slow = slow * .98 + (dt > .034 ? .02 : 0); if (slow > .75 && quality > 0 && !G.told) { G.told = 1; store('crush_q', quality - 1); G.say('The game runs slowly here. Graphics will be lower next time you start'); } } }; requestAnimationFrame(loop); window.ready = true;
}
start();
