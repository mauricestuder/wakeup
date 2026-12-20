// Sticky Fingers: a keyboard-only cartoon museum heist.
import * as THREE from 'three';
import { loadAll, part } from './assets.js';
import { input } from './input.js';
import { buildWorld, roomAt, drawMinimap, collide } from './world.js';
import { LOOT, TOTAL_LOOT, GUARDS, FUSE, ESCAPE, VAN, START } from './level.js';
import { Player } from './player.js';
import { Guard } from './guards.js';
import { Security, POWER_OFF_TIME } from './security.js';
import { initAudio, sfx, startMusic, stopMusic, updateMusic, setIntensity, toggleMute, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const money = (v) => '$' + v.toLocaleString('en-US');
const MAX_CATCHES = 3;
const ALARM_TIME = 20;
const STARS = [8000, 20000, 32000];

// ---------- renderer, scene, camera ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141019);
scene.fog = new THREE.Fog(0x141019, 30, 60);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
const CAM_OFFSET = new THREE.Vector3(0, 17, 10.5);
const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x3a3048, 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep about the same amount of museum visible on tall screens
  camera.fov = w / h < 1 ? 60 : 42;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- game ----------
const game = {
  state: 'loading', player: null, guards: [], sec: null, loot: [],
  alarmT: 0, alarmPos: { x: 0, z: 0 }, catches: 0, time: 0, spotted: false,
  room: null, grab: null, stateT: 0,
};
let worldRefs;
let best = JSON.parse(localStorage.getItem('heist_best') || 'null');

async function boot() {
  await loadAll((p) => { $('loadbar').style.width = (p * 100).toFixed(0) + '%'; });
  worldRefs = buildWorld(scene);
  game.player = new Player(scene);
  game.guards = GUARDS.map((d) => new Guard(scene, d, $('bubbles')));
  game.sec = new Security(scene);
  for (const def of LOOT) {
    const o = part(def.n === 'necklace' ? 'props' : 'loot', def.n);
    o.scale.setScalar(def.s || 1);
    scene.add(o);
    const l = { def, obj: o, glass: worldRefs.glass[def.id] || null, carried: false, spin: Math.random() * 6 };
    game.loot.push(l);
  }
  resetLoot();
  game.mapScale = drawMinimap($('mapbase'));
  $('loading').classList.add('hidden');
  showMenu();
  requestAnimationFrame(loop);
}

function resetLoot() {
  for (const l of game.loot) {
    const d = l.def;
    l.carried = false;
    l.x = d.x; l.z = d.z;
    l.ix = d.ix ?? d.x; l.iz = d.iz ?? d.z;
    l.obj.position.set(d.x, d.y, d.z);
    l.obj.rotation.set(0, 0, 0);
    l.obj.visible = true;
    l.onFloor = false;
    if (l.glass) l.glass.position.y = 0;
  }
}

function newGame() {
  game.catches = 0;
  game.time = 0;
  game.spotted = false;
  game.alarmT = 0;
  game.sec.reset();
  resetRound();
  worldRefs.van.position.set(VAN.x, 0, VAN.z);
  worldRefs.van.getObjectByName('hatch').rotation.x = 0;
  worldRefs.garage.position.y = 0;
  setState('play');
  startMusic();
  toast('Steal the loot, then get to the van in the Loading Dock!', 4);
}

function resetRound() {
  game.player.reset();
  game.guards.forEach((g) => g.reset());
  resetLoot();
  game.alarmT = 0;
  game.grab = null;
  game.room = null;
  updateHud();
}

function setState(s) {
  game.state = s;
  game.stateT = 0;
  for (const id of ['menu', 'pause', 'busted', 'results']) $(id).classList.add('hidden');
  if (s === 'menu') $('menu').classList.remove('hidden');
  if (s === 'paused') $('pause').classList.remove('hidden');
  if (s === 'busted') $('busted').classList.remove('hidden');
  if (s === 'results') $('results').classList.remove('hidden');
  $('hud').classList.toggle('hidden', s === 'menu' || s === 'loading');
}

function showMenu() {
  setState('menu');
  $('best').textContent = best ? `Best heist: ${money(best.money)} ${'★'.repeat(best.stars)}${'☆'.repeat(3 - best.stars)}` : 'No heists yet. Time to change that.';
  // menu camera looks at the van
  camera.position.set(VAN.x - 10, 16, VAN.z + 8);
  camera.lookAt(VAN.x - 6, 0, VAN.z - 6);
}

// called by guards and security
game.caught = (guard) => {
  if (game.state !== 'play') return;
  guard.say(['Got you!', 'Nice try!', 'Not today!'][(Math.random() * 3) | 0], 2, 'bang');
  game.catches++;
  sfx.caught();
  setState('busted');
  const lost = game.player.value;
  $('busted-msg').textContent = game.catches >= MAX_CATCHES
    ? 'Third time caught. The heist is over!'
    : `${guard.def.name} put ${lost ? money(lost) + ' of loot' : 'you'} back. Catches: ${game.catches} / ${MAX_CATCHES}`;
};
game.onSpotted = () => { game.spotted = true; };
game.triggerAlarm = (x, z, why) => {
  if (game.alarmT <= 0) toast(why + ' ALARM!', 2.5);
  game.alarmT = ALARM_TIME;
  game.alarmPos = { x, z };
};
let toastT = 0;
function toast(text, t = 2.2) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  toastT = t;
}
game.toast = toast;

// ---------- interaction ----------
function findInteract() {
  const p = game.player.pos;
  let best = null, bd = 1.5;
  for (const l of game.loot) {
    if (l.carried) continue;
    const d = Math.hypot(l.ix - p.x, l.iz - p.z);
    if (d < bd) { bd = d; best = { kind: 'loot', loot: l, time: l.def.grab || 0.7 }; }
  }
  if (game.sec.powerOn) {
    const d = Math.hypot(FUSE.x - p.x, FUSE.iz - p.z);
    if (d < bd) { bd = d; best = { kind: 'fuse', time: 1.0 }; }
  }
  if (Math.hypot(ESCAPE.x - p.x, ESCAPE.z - p.z) < ESCAPE.r) best = { kind: 'van' };
  return best;
}

function interactLabel(it) {
  if (!it) return '';
  if (it.kind === 'loot') {
    const d = it.loot.def;
    return `<b>Hold E</b> grab ${d.name} · <span class="gold">${money(d.value)}</span> · ${d.weight} kg`;
  }
  if (it.kind === 'fuse') return '<b>Hold E</b> cut the power (lasers + cameras off for 30 s)';
  if (it.kind === 'van') return game.player.carried.length
    ? `<b>Press E</b> escape with <span class="gold">${money(game.player.value)}</span>`
    : '<b>Press E</b> escape with nothing? (go get some loot!)';
  return '';
}

function takeLoot(l) {
  const pl = game.player;
  l.carried = true;
  l.obj.visible = false;
  if (l.glass) l.glass.userData.lift = 1;
  pl.carried.push(l);
  pl.updateSack();
  pl.pop();
  sfx.grab();
  floatText(`+${money(l.def.value)}`, pl.pos);
  if (l.def.id === 'diamond') toast('THE DIAMOND! Now get out of here!', 2.5);
}

function dropHeaviest() {
  const pl = game.player;
  if (!pl.carried.length) return;
  let k = 0;
  pl.carried.forEach((l, i) => { if (l.def.weight > pl.carried[k].def.weight) k = i; });
  const l = pl.carried.splice(k, 1)[0];
  l.carried = false;
  l.onFloor = true;
  const bx = pl.pos.x - Math.sin(pl.heading) * 0.7, bz = pl.pos.z - Math.cos(pl.heading) * 0.7;
  const p = { x: bx, z: bz };
  collide(p, 0.25);
  l.x = l.ix = p.x; l.z = l.iz = p.z;
  l.obj.position.set(p.x, 0, p.z);
  l.obj.rotation.set(l.def.n === 'painting' ? -Math.PI / 2 : 0, pl.heading, 0);
  if (l.def.n === 'painting') l.obj.position.y = 0.08;
  l.obj.visible = true;
  pl.updateSack();
  sfx.drop();
  floatText(`dropped ${l.def.name}`, pl.pos, 'small');
}

const floats = [];
function floatText(text, pos, cls = '') {
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.textContent = text;
  $('bubbles').appendChild(el);
  floats.push({ el, x: pos.x, z: pos.z, t: 0 });
}

// ---------- escape ----------
let escapeAnim = null;
function startEscape() {
  setState('escaping');
  game.player.hidden = true;
  escapeAnim = { t: 0 };
  sfx.escape();
}
function updateEscape(dt) {
  const e = escapeAnim; e.t += dt;
  const van = worldRefs.van, hatch = van.getObjectByName('hatch');
  const pl = game.player;
  if (e.t < 0.5) { hatch.rotation.x = Math.min(1.7, e.t * 5); pl.pos.z += (ESCAPE.z + 0.6 - pl.pos.z) * dt * 6; pl.sync(); }
  else if (e.t < 0.6) pl.char.root.visible = false;
  else if (e.t < 1.0) hatch.rotation.x = Math.max(0, 1.7 - (e.t - 0.6) * 5);
  if (e.t > 0.4) worldRefs.garage.position.y = Math.min(2.4, (e.t - 0.4) * 2.5);
  if (e.t > 1.1) {
    const v = (e.t - 1.1) * 9;
    van.position.z = VAN.z + v * (e.t - 1.1);
    for (const w of ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR']) van.getObjectByName(w).rotateY(dt * v * 3);
  }
  if (e.t > 2.8) showResults();
}

function showResults() {
  stopMusic();
  setState('results');
  const pl = game.player;
  const v = pl.value;
  const stars = STARS.filter((s) => v >= s).length;
  const ghost = !game.spotted;
  $('res-money').textContent = money(v);
  $('res-stars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('');
  const items = pl.carried.map((l) => `<li>${l.def.name} <span class="gold">${money(l.def.value)}</span></li>`).join('');
  const m = Math.floor(game.time / 60), s = Math.floor(game.time % 60).toString().padStart(2, '0');
  $('res-list').innerHTML = items || '<li>Nothing. The van ride was nice, though.</li>';
  $('res-extra').innerHTML = `Time ${m}:${s} · Caught ${game.catches}× · ${money(v)} of ${money(TOTAL_LOOT)}`
    + (ghost ? '<br><span class="badge">👻 GHOST: nobody ever chased you!</span>' : '');
  const title = stars === 3 ? 'Legendary heist!' : stars === 2 ? 'Great heist!' : stars === 1 ? 'Not bad!' : 'Well... you escaped.';
  $('res-title').textContent = title;
  const isBest = !best || v > best.money || (v === best.money && game.time < best.time);
  if (isBest && v > 0) {
    best = { money: v, stars, time: game.time };
    localStorage.setItem('heist_best', JSON.stringify(best));
    $('res-extra').innerHTML += '<br><span class="badge">NEW BEST!</span>';
  }
}

function failGame() {
  stopMusic();
  setState('results');
  $('res-title').textContent = 'Heist failed!';
  $('res-money').textContent = '$0';
  $('res-stars').innerHTML = '<span>★</span><span>★</span><span>★</span>';
  $('res-list').innerHTML = '<li>The guards caught you three times. They are very proud of themselves.</li>';
  $('res-extra').textContent = 'Tip: hold Shift to sneak, and watch the yellow view cones.';
}

// ---------- HUD ----------
const tmpV = new THREE.Vector3();
function project(x, y, z) {
  tmpV.set(x, y, z).project(camera);
  return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight, on: tmpV.z < 1 };
}

function updateHud() {
  const pl = game.player;
  $('h-money').textContent = money(pl.value);
  $('h-items').textContent = pl.carried.length ? pl.carried.map((l) => l.def.name.replace(/Painting /, '')).join(', ') : 'empty sack';
  const wf = pl.weightFactor;
  $('h-weight').style.width = ((1 - wf) / 0.45 * 100).toFixed(0) + '%';
  $('h-catches').innerHTML = Array.from({ length: MAX_CATCHES }, (_, i) => `<span class="${i < game.catches ? 'used' : ''}">🎭</span>`).join('');
}

function updateFrameHud(dt) {
  // detection meter = most suspicious guard or camera
  let s = game.sec.maxSusp, chase = false;
  for (const g of game.guards) { s = Math.max(s, g.susp); if (g.state === 'chase' || g.state === 'alert') chase = true; }
  $('h-detect-fill').style.width = (s * 100).toFixed(0) + '%';
  $('h-detect').className = 'meter ' + (chase ? 'chase' : s > 0.3 ? 'warn' : '');
  $('h-detect-label').textContent = chase ? 'CHASED! RUN!' : s > 0.3 ? 'Suspicious...' : 'Unseen';
  setIntensity(chase || game.alarmT > 0 ? 1 : 0);
  // status line
  const parts = [];
  if (game.alarmT > 0) parts.push(`<span class="red">🚨 ALARM ${Math.ceil(game.alarmT)}s</span>`);
  if (!game.sec.powerOn) parts.push(`<span class="blue">⚡ Power off ${Math.ceil(game.sec.powerT)}s</span>`);
  $('h-status').innerHTML = parts.join(' ');
  document.body.classList.toggle('alarm', game.alarmT > 0);
  // prompt
  const it = game.state === 'play' ? findInteract() : null;
  $('prompt').innerHTML = interactLabel(it);
  $('prompt').classList.toggle('hidden', !it);
  const ring = $('grabring');
  if (game.grab) {
    ring.classList.remove('hidden');
    ring.style.setProperty('--p', (game.grab.t / game.grab.time * 100).toFixed(0));
    const sp = project(game.player.pos.x, 2.2, game.player.pos.z);
    ring.style.left = sp.x + 'px'; ring.style.top = sp.y + 'px';
  } else ring.classList.add('hidden');
  // bubbles above guards
  for (const g of game.guards) {
    const b = g.bubble;
    if (!b.textContent) { b.style.display = 'none'; continue; }
    const sp = project(g.pos.x, 2.4, g.pos.z);
    b.style.display = sp.on ? 'block' : 'none';
    b.style.left = sp.x + 'px'; b.style.top = sp.y + 'px';
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.t += dt;
    const sp = project(f.x, 2.2 + f.t * 1.2, f.z);
    f.el.style.left = sp.x + 'px'; f.el.style.top = sp.y + 'px';
    f.el.style.opacity = Math.min(1, 2.5 - f.t * 1.6);
    if (f.t > 1.5) { f.el.remove(); floats.splice(i, 1); }
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show'); }
  drawMap();
}

function drawMap() {
  const c = $('map'), g = c.getContext('2d'), s = game.mapScale;
  g.drawImage($('mapbase'), 0, 0);
  const dot = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x * s, z * s, r, 0, Math.PI * 2); g.fill(); };
  for (const l of game.loot) if (!l.carried) dot(l.x, l.z, 3, '#ffd23a');
  g.fillStyle = '#4aa8ff';
  g.fillRect((VAN.x - 1) * s, (VAN.z - 2.3) * s, 2 * s, 4.6 * s);
  dot(FUSE.x, FUSE.z + 0.6, 2.5, game.sec.powerOn ? '#4dff6a' : '#ff4040');
  for (const gd of game.guards) dot(gd.pos.x, gd.pos.z, 3, gd.state === 'chase' ? '#ff3b3b' : '#f4f4f4');
  const p = game.player.pos;
  dot(p.x, p.z, 4, '#ff5fd2');
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(p.x * s, p.z * s, 6, 0, Math.PI * 2); g.stroke();
}

// ---------- main loop ----------
const camTarget = new THREE.Vector3(START.x, 0, START.z);
let last = performance.now(), alarmBeep = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.stateT += dt;
  const pl = game.player;

  // global keys
  if (input.pressed('KeyM')) { initAudio(); toast(toggleMute() ? 'Sound off' : 'Sound on', 1); }
  if (game.state === 'menu') {
    if (input.pressed('Enter', 'Space')) { initAudio(); newGame(); }
  } else if (game.state === 'play') {
    if (input.pressed('Escape', 'KeyP')) setState('paused');
    if (input.pressed('KeyR')) newGame();
  } else if (game.state === 'paused') {
    if (input.pressed('Escape', 'KeyP', 'Enter')) setState('play');
    if (input.pressed('KeyR')) newGame();
    if (input.pressed('KeyQ')) { stopMusic(); showMenu(); }
  } else if (game.state === 'busted') {
    if (game.stateT > 2.2) {
      if (game.catches >= MAX_CATCHES) failGame();
      else { resetRound(); setState('play'); }
    }
  } else if (game.state === 'results') {
    if (game.stateT > 0.8 && input.pressed('Enter', 'KeyR', 'Space')) newGame();
    if (game.stateT > 0.8 && input.pressed('Escape')) showMenu();
  }

  const playing = game.state === 'play';
  if (playing) {
    game.time += dt;
    // grabbing / using
    const it = findInteract();
    if (it && it.kind === 'van' && input.pressed('KeyE')) startEscape();
    else if (it && it.kind !== 'van' && input.use()) {
      if (!game.grab || game.grab.target !== (it.loot || 'fuse')) game.grab = { target: it.loot || 'fuse', t: 0, time: it.time, tick: 0 };
      game.grab.t += dt;
      game.grab.tick -= dt;
      if (game.grab.tick <= 0) { game.grab.tick = 0.12; sfx.grabTick(); }
      // face the thing
      const tx = it.kind === 'loot' ? it.loot.x : FUSE.x, tz = it.kind === 'loot' ? it.loot.z : FUSE.z;
      pl.heading = Math.atan2(tx - pl.pos.x, tz - pl.pos.z);
      if (game.grab.t >= game.grab.time) {
        if (it.kind === 'loot') takeLoot(it.loot);
        else { game.sec.cutPower(); toast('Power cut! Lasers and cameras are off for 30 s.', 2.5); pl.pop(); }
        game.grab = null;
        updateHud();
      }
    } else game.grab = null;
    if (input.pressed('KeyQ')) { dropHeaviest(); updateHud(); }

    if (game.alarmT > 0) {
      game.alarmT -= dt;
      alarmBeep -= dt;
      if (alarmBeep <= 0) { alarmBeep = 0.45; sfx.alarm(); }
      if (game.alarmT <= 0) toast('Alarm is off. Phew.', 1.6);
    }
    const room = roomAt(pl.pos.x, pl.pos.z);
    if (room && room !== game.room) { game.room = room; $('room').textContent = room.name; $('room').classList.remove('pop'); void $('room').offsetWidth; $('room').classList.add('pop'); }
  }
  if (game.state !== 'menu' && game.state !== 'loading') {
    const busy = playing || game.state === 'busted' || game.state === 'escaping';
    if (game.state !== 'paused' && game.state !== 'results') {
      if (game.state !== 'escaping') pl.update(dt, input, { frozen: !playing, grabbing: !!game.grab });
      for (const g of game.guards) g.update(dt, game);
      game.sec.update(dt, game);
      if (game.state === 'escaping') updateEscape(dt);
    }
    // loot glints and lifting glass
    for (const l of game.loot) {
      if (l.glass && l.glass.userData.lift) l.glass.position.y += (0.75 - l.glass.position.y) * Math.min(1, dt * 6);
      if (!l.carried && !l.onFloor && (l.def.n === 'diamond' || l.def.n === 'crown')) l.obj.rotation.y += dt * 1.2;
    }
    // camera follow
    const lead = busy ? 0.5 : 0;
    camTarget.x += (pl.pos.x + pl.vel.x * lead - camTarget.x) * Math.min(1, dt * 4);
    camTarget.z += (pl.pos.z + pl.vel.z * lead - camTarget.z) * Math.min(1, dt * 4);
    if (game.state === 'escaping') { camTarget.x += (VAN.x - camTarget.x) * dt * 2; camTarget.z += (worldRefs.van.position.z - camTarget.z) * dt * 2; }
    camera.position.copy(camTarget).add(CAM_OFFSET);
    camera.lookAt(camTarget.x, 0, camTarget.z - 0.5);
    updateFrameHud(dt);
  } else if (game.state === 'menu') {
    const t = now / 1000;
    camera.position.set(VAN.x - 8 + Math.sin(t * 0.2) * 6, 15, VAN.z + 6);
    camera.lookAt(VAN.x - 6, 0, VAN.z - 8);
    for (const g of game.guards) g.update(dt, game);
    game.sec.update(dt, game);
  }
  sun.position.set(camTarget.x - 8, 25, camTarget.z + 6);
  sun.target.position.set(camTarget.x, 0, camTarget.z);
  hemi.intensity = game.sec && !game.sec.powerOn ? 1.0 : 1.6;
  sun.intensity = game.sec && !game.sec.powerOn ? 0.7 : 1.5;
  updateMusic();
  renderer.render(scene, camera);
  input.endFrame();
  requestAnimationFrame(loop);
}

$('mute').textContent = isMuted() ? '🔇 M' : '🔊 M';
addEventListener('keydown', (e) => { if (e.code === 'KeyM') setTimeout(() => { $('mute').textContent = isMuted() ? '🔇 M' : '🔊 M'; }, 0); });

boot().catch((e) => {
  console.error(e);
  $('loading').innerHTML = `<p>Could not load the game: ${e.message}</p>`;
});
window.__game = game; // for tests
