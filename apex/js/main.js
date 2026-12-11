import * as THREE from '../vendor/three.module.min.js';
import { buildTrackData, locate, SURF } from './trackData.js';
import { buildWorld } from './world.js';
import { Car, SPEC } from './car.js';
import { createCarModel, drawDisplay } from './model.js';
import { CarAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const STORE = 'apex.jura.v1';
const SET_STORE = 'apex.settings.v1';

// ---------- renderer / scene
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c3d5e4', 350, 5200);
scene.background = new THREE.Color('#c3d5e4');

const sunDir = new THREE.Vector3(-0.45, 0.75, 0.48).normalize();
const sun = new THREE.DirectionalLight('#fff4e2', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 300 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#bcd6f0', '#56633f', 1.0));

const td = buildTrackData();
const world = buildWorld(scene, td, renderer);
void world;

// ---------- car + models
const car = new Car(td);
const player = createCarModel();
player.helmet.forEach((h) => (h.visible = false));
scene.add(player.root);
const ghost = createCarModel({ ghost: true });
ghost.root.visible = false;
scene.add(ghost.root);

const head = new THREE.Object3D();
head.position.set(0, 0.84, -0.24);
head.rotation.y = Math.PI;
player.body.add(head);
const camera = new THREE.PerspectiveCamera(60, 1, 0.04, 12000);
camera.rotation.x = -0.085;
head.add(camera);

// ---------- settings + records
const defaults = { abs: true, tc: true, autoGear: true, steerAssist: true, fov: 60, ghost: true, muted: false };
// storage may be missing or throw (private mode, sandboxed frames): never let that stop the game
const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch (e) { return fb; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* not saved */ } };
let settings = { ...defaults, ...load(SET_STORE, {}) };
const saveSettings = () => store(SET_STORE, settings);
let rec = load(STORE, null) || { best: null, bestSectors: [null, null, null], lapSectors: null, profile: null, ghost: null };
const saveRec = () => store(STORE, rec);

const audio = new CarAudio();
audio.muted = settings.muted;

// ---------- input
const keys = new Set();
const ctl = { throttle: 0, brake: 0, steer: 0 };
const pressed = (...c) => c.some((k) => keys.has(k));
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (state !== 'drive') {
    if (state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
    return;
  }
  switch (e.code) {
    case 'KeyE': car.shift(1); break;
    case 'KeyQ': car.shift(-1); break;
    case 'KeyR': restart(); break;
    case 'KeyT': rejoin(); break;
    case 'KeyG': settings.ghost = !settings.ghost; saveSettings(); flash(settings.ghost ? 'Ghost on' : 'Ghost off', 1.2); break;
    case 'KeyM': settings.muted = !settings.muted; audio.setMuted(settings.muted); saveSettings(); break;
    case 'Escape': case 'KeyP': pause(); break;
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (state === 'drive') pause(); });

function updateControls(dt) {
  const thrT = pressed('ArrowUp', 'KeyW') ? 1 : 0;
  const brkT = pressed('ArrowDown', 'KeyS', 'Space') ? 1 : 0;
  const stT = (pressed('ArrowLeft', 'KeyA') ? 1 : 0) - (pressed('ArrowRight', 'KeyD') ? 1 : 0);
  ctl.throttle += Math.sign(thrT - ctl.throttle) * Math.min(Math.abs(thrT - ctl.throttle), (thrT > ctl.throttle ? 5 : 9) * dt);
  ctl.brake += Math.sign(brkT - ctl.brake) * Math.min(Math.abs(brkT - ctl.brake), (brkT > ctl.brake ? 7 : 10) * dt);
  const v = car.speed();
  const rate = (stT === 0 || Math.sign(stT) !== Math.sign(ctl.steer)) ? 4.5 : 3.2 / (1 + v / 70);
  ctl.steer += Math.sign(stT - ctl.steer) * Math.min(Math.abs(stT - ctl.steer), rate * dt);
}

// ---------- timing
const N = td.N;
let simT = 0;
const timing = {
  phase: 'out', lapStart: 0, invalid: false, sector: 0, sectorStart: 0, sectors: [null, null, null],
  profile: new Float32Array(N).fill(-1), ghost: [], ghostNext: 0, lapNo: 0,
};
let last = null;
const fmt = (t) => {
  if (t == null) return '-:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};

function startLap(tCross) {
  timing.phase = 'lap'; timing.lapStart = tCross; timing.invalid = false;
  timing.sector = 0; timing.sectorStart = tCross; timing.sectors = [null, null, null];
  timing.profile.fill(-1); timing.ghost = []; timing.ghostNext = 0; timing.lapNo++;
  hud.sectorsDirty = true;
}

function finishLap(tCross) {
  const lap = tCross - timing.lapStart;
  timing.sectors[2] = tCross - timing.sectorStart;
  sectorDone(2);
  last = { lap, invalid: timing.invalid };
  if (!timing.invalid && (rec.best == null || lap < rec.best)) {
    const improvement = rec.best == null ? null : rec.best - lap;
    rec.best = lap;
    rec.lapSectors = timing.sectors.slice();
    // profile: fill any gaps
    const pr = Array.from(timing.profile);
    for (let i = 1; i < N; i++) if (pr[i] < 0) pr[i] = pr[i - 1];
    rec.profile = pr.map((x) => Math.round(x * 1000) / 1000);
    rec.ghost = timing.ghost.map((x) => Math.round(x * 100) / 100);
    saveRec();
    flash(`NEW BEST LAP  ${fmt(lap)}${improvement != null ? `  (−${improvement.toFixed(3)})` : ''}`, 3.5, 'purple');
  } else if (timing.invalid) {
    flash(`Lap ${fmt(lap)} — invalid`, 2.5, 'red');
  } else {
    flash(`Lap ${fmt(lap)}  (+${(lap - rec.best).toFixed(3)})`, 2.5);
  }
  startLap(tCross);
}

function sectorDone(k) {
  const t = timing.sectors[k];
  if (!timing.invalid && (rec.bestSectors[k] == null || t < rec.bestSectors[k])) { rec.bestSectors[k] = t; saveRec(); }
  hud.sectorsDirty = true;
}

function invalidate(reason) {
  if (timing.phase !== 'lap' || timing.invalid) return;
  timing.invalid = true;
  flash(reason, 2.2, 'red');
}

function timingStep(prevI, prevS, dt) {
  const i = car.loc.i, s = car.loc.s;
  const fwd = car.vx > 0.5;
  // finish line
  if (fwd && prevI > N - 80 && i < 80) {
    const frac = (td.length - prevS) / Math.max(1e-6, (s + td.length - prevS));
    const tCross = simT - dt + dt * Math.min(1, Math.max(0, frac));
    if (timing.phase === 'out') { startLap(tCross); flash('Timing started', 1.5); }
    else if (timing.sector === 2) finishLap(tCross);
    else { invalidate('Missed a sector — lap invalid'); startLap(tCross); }
    return;
  }
  if (timing.phase !== 'lap') return;
  const lapT = simT - timing.lapStart;
  // sectors
  for (const k of [1, 2]) {
    const b = td.sectors[k];
    if (timing.sector === k - 1 && prevI < b && i >= b && i - prevI < 80) {
      timing.sectors[k - 1] = simT - timing.sectorStart;
      timing.sectorStart = simT; timing.sector = k;
      sectorDone(k - 1);
    }
  }
  const mi = Math.floor(s);
  if (mi >= 0 && mi < N && timing.profile[mi] < 0) timing.profile[mi] = lapT;
  if (car.offTrack) invalidate('Track limits — lap invalidated');
  // ghost recording at 30 Hz
  while (lapT >= timing.ghostNext) {
    timing.ghost.push(car.x, car.y, car.z, car.psi, car.pitch);
    timing.ghostNext += 1 / 30;
  }
}

function deltaNow() {
  if (timing.phase !== 'lap' || !rec.profile) return null;
  const s = car.loc.s;
  const f = Math.floor(s), t = s - f;
  const a = rec.profile[f % N], b = rec.profile[(f + 1) % N];
  if (a == null || a < 0) return null;
  const ref = f + 1 >= N ? a : a + (b - a) * t;
  return (simT - timing.lapStart) - ref;
}

// ---------- actions
let state = 'menu';
function placeAtStart() {
  car.reset(td.startIndex);
  ctl.throttle = ctl.brake = ctl.steer = 0;
  timing.phase = 'out'; timing.invalid = false; timing.sectors = [null, null, null]; timing.lapNo = 0;
  hud.sectorsDirty = true;
}
function restart() { placeAtStart(); last = null; flash('Out lap — cross the line to start timing', 2.5); }
function rejoin() {
  const L = locate(td, car.x, car.z, -1);
  car.reset(L.i, Math.max(-3, Math.min(3, L.d * 0.2)), 0);
  invalidate('Rejoined — lap invalidated');
}
function pause() { state = 'pause'; $('pause').hidden = false; }
function resume() { state = 'drive'; $('pause').hidden = true; lastFrame = performance.now(); }

// ---------- HUD
const hud = { sectorsDirty: true, msgT: 0 };
function flash(text, secs = 2, kind = '') {
  const el = $('msg');
  el.textContent = text; el.className = 'msg show ' + kind;
  hud.msgT = secs;
}
function renderSectors() {
  const els = document.querySelectorAll('.sec');
  els.forEach((el, k) => {
    const t = timing.phase === 'lap' ? timing.sectors[k] : null;
    el.className = 'sec';
    if (t == null) { el.querySelector('b').textContent = '—'; return; }
    el.querySelector('b').textContent = t.toFixed(3);
    if (timing.invalid) el.classList.add('bad');
    else if (rec.bestSectors[k] != null && t <= rec.bestSectors[k] + 1e-6) el.classList.add('purple');
    else if (rec.lapSectors && t < rec.lapSectors[k]) el.classList.add('green');
    else el.classList.add('yellow');
  });
}

// minimap
const mm = $('minimap'), mg = mm.getContext('2d');
let mmBase = null, mmTf = null;
function buildMinimap() {
  const W = mm.width, H = mm.height, pad = 14;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, td.px[i]); x1 = Math.max(x1, td.px[i]); z0 = Math.min(z0, td.pz[i]); z1 = Math.max(z1, td.pz[i]); }
  const sc = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (z1 - z0));
  const ox = (W - (x1 - x0) * sc) / 2, oz = (H - (z1 - z0) * sc) / 2;
  mmTf = (x, z) => [ox + (x - x0) * sc, oz + (z - z0) * sc];
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const g = off.getContext('2d');
  g.lineJoin = 'round';
  const path = () => { g.beginPath(); for (let i = 0; i <= N; i += 4) { const [x, y] = mmTf(td.px[i % N], td.pz[i % N]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 7; path(); g.stroke();
  g.strokeStyle = '#e8ecf1'; g.lineWidth = 3; path(); g.stroke();
  // sector colours on top
  const cols = ['#ff5a1f', '#3ab0ff', '#f5c400'];
  for (let k = 0; k < 3; k++) {
    const a = td.sectors[k], b = k < 2 ? td.sectors[k + 1] : N;
    g.strokeStyle = cols[k]; g.lineWidth = 1.5; g.beginPath();
    for (let i = a; i <= b; i += 4) { const [x, y] = mmTf(td.px[i % N], td.pz[i % N]); i === a ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  }
  const [fx, fy] = mmTf(td.px[0], td.pz[0]);
  g.fillStyle = '#fff'; g.fillRect(fx - 1.5, fy - 6, 3, 12);
  mmBase = off;
}
function drawMinimap(gp) {
  mg.clearRect(0, 0, mm.width, mm.height);
  mg.drawImage(mmBase, 0, 0);
  if (gp) { const [x, y] = mmTf(gp[0], gp[2]); mg.fillStyle = '#58d5ff'; mg.beginPath(); mg.arc(x, y, 4, 0, 7); mg.fill(); }
  const [x, y] = mmTf(car.x, car.z);
  mg.fillStyle = '#ff5a1f'; mg.strokeStyle = '#fff'; mg.lineWidth = 2;
  mg.beginPath(); mg.arc(x, y, 5, 0, 7); mg.fill(); mg.stroke();
}

// ---------- ghost
function ghostPose() {
  if (!settings.ghost || timing.phase !== 'lap' || !rec.ghost) return null;
  const t = (simT - timing.lapStart) * 30;
  const n = rec.ghost.length / 5;
  const i = Math.floor(t);
  if (i >= n - 1) return null;
  const f = t - i, A = i * 5, B = A + 5, G = rec.ghost;
  let dpsi = G[B + 3] - G[A + 3];
  while (dpsi > Math.PI) dpsi -= 2 * Math.PI; while (dpsi < -Math.PI) dpsi += 2 * Math.PI;
  return [G[A] + (G[B] - G[A]) * f, G[A + 1] + (G[B + 1] - G[A + 1]) * f, G[A + 2] + (G[B + 2] - G[A + 2]) * f, G[A + 3] + dpsi * f, G[A + 4]];
}

// ---------- pose the 3D car
function poseModel(m, x, y, z, psi, pitch, roll) {
  m.root.position.set(x, y, z);
  m.root.rotation.set(0, psi, 0);
  m.body.rotation.set(pitch, 0, roll, 'YXZ');
}

// ---------- main loop
const DT = 1 / 240;
let acc = 0, lastFrame = performance.now(), dispT = 0, hudT = 0;
let shakeT = 0;
const assists = () => ({ abs: settings.abs, tc: settings.tc, autoGear: settings.autoGear, steerAssist: settings.steerAssist });

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  const driving = state === 'drive';
  if (driving) {
    acc += dt * (window.__apexTimeScale || 1);
    const as = assists();
    while (acc >= DT) {
      updateControls(DT);
      if (window.__apexAuto) window.__apexAuto(ctl, car, td);
      const prevI = car.loc.i, prevS = car.loc.s;
      car.step(DT, ctl, as);
      simT += DT;
      timingStep(prevI, prevS, DT);
      if (car.hit > 0.15) shakeT = Math.max(shakeT, car.hit * 0.5);
      acc -= DT;
    }
  }

  // player model
  poseModel(player, car.x, car.y, car.z, car.psi, car.pitch, car.roll);
  for (const w of player.wheels) {
    if (w.front) w.steerG.rotation.y = car.delta;
    w.spinG.rotation.x = car.wheelSpin;
  }
  if (player.wheelRig) player.wheelRig.userData.spin.rotation.z = -ctl.steer * 1.35;

  // head: vibration at speed and on kerbs, plus a small g-force lean
  const v = car.speed();
  const vib = (driving ? 1 : 0) * (0.0006 * Math.min(1, v / 80) + 0.004 * car.bump * Math.min(1, v / 15) + shakeT * 0.02);
  shakeT = Math.max(0, shakeT - dt);
  head.position.set(-car.ayL * 0.0009 + (Math.random() - 0.5) * vib, 0.84 + (Math.random() - 0.5) * vib * 1.5, -0.24 - car.axL * 0.0012);

  // ghost
  const gp = ghostPose();
  if (gp) {
    poseModel(ghost, gp[0], gp[1], gp[2], gp[3], gp[4], 0);
    const dist = Math.hypot(gp[0] - car.x, gp[2] - car.z);
    ghost.root.visible = dist > 4;
    ghost.root.traverse((o) => { if (o.material) o.material.opacity = 0.32 * Math.min(1, (dist - 4) / 10); });
    for (const w of ghost.wheels) w.spinG.rotation.x = (simT * 70) % 6.28;
  } else ghost.root.visible = false;

  // sun follows the car for crisp shadows
  sun.target.position.set(car.x, car.y, car.z);
  sun.position.set(car.x + sunDir.x * 120, car.y + sunDir.y * 120, car.z + sunDir.z * 120);

  // steering wheel display (~25 Hz)
  dispT -= dt;
  const delta = deltaNow();
  if (dispT <= 0 && player.display) {
    dispT = 0.04;
    drawDisplay(player.display, {
      rpm: car.rpm, gear: car.gear + 1, kmh: v * 3.6, delta,
      limiter: car.limiterOn, abs: settings.abs, tc: settings.tc, auto: settings.autoGear,
      invalid: timing.invalid && timing.phase === 'lap',
      lapText: timing.phase === 'lap' ? fmt(simT - timing.lapStart) : 'OUT LAP',
    });
  }

  // HUD (~15 Hz)
  hudT -= dt;
  if (hudT <= 0) {
    hudT = 0.066;
    $('lapTime').textContent = timing.phase === 'lap' ? fmt(simT - timing.lapStart) : 'OUT LAP';
    $('lapTime').classList.toggle('bad', timing.invalid && timing.phase === 'lap');
    $('best').textContent = fmt(rec.best);
    $('last').textContent = last ? fmt(last.lap) + (last.invalid ? ' ✕' : '') : '-:--.---';
    $('lapNo').textContent = timing.phase === 'lap' ? `LAP ${timing.lapNo}` : 'OUT LAP';
    drawMinimap(gp);
  }
  if (hud.sectorsDirty) { renderSectors(); hud.sectorsDirty = false; }
  if (hud.msgT > 0) { hud.msgT -= dt; if (hud.msgT <= 0) $('msg').classList.remove('show'); }

  const surfs = car.surf;
  audio.update({
    rpm: car.rpm, throttle: ctl.throttle, speed: v, slip: car.slip, paused: !driving,
    kerb: surfs.filter((s) => s === SURF.KERB).length / 2, gravel: surfs.filter((s) => s === SURF.GRAVEL).length / 4,
  });

  renderer.render(scene, camera);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- menu wiring
function syncMenu() {
  for (const k of ['abs', 'tc', 'autoGear', 'steerAssist', 'ghost']) $('opt-' + k).checked = settings[k];
  $('opt-fov').value = settings.fov; $('fovVal').textContent = settings.fov + '°';
  $('menuBest').textContent = rec.best ? fmt(rec.best) : 'no lap yet';
}
for (const k of ['abs', 'tc', 'autoGear', 'steerAssist', 'ghost']) {
  $('opt-' + k).addEventListener('change', (e) => { settings[k] = e.target.checked; saveSettings(); });
}
$('opt-fov').addEventListener('input', (e) => { settings.fov = +e.target.value; $('fovVal').textContent = settings.fov + '°'; saveSettings(); resize(); });
$('drive').addEventListener('click', () => {
  audio.start(); audio.setMuted(settings.muted);
  $('menu').hidden = true; state = 'drive'; lastFrame = performance.now(); acc = 0;
  restart();
});
$('resume').addEventListener('click', resume);
$('restartBtn').addEventListener('click', () => { resume(); restart(); });
$('menuBtn').addEventListener('click', () => { $('pause').hidden = true; state = 'menu'; syncMenu(); $('menu').hidden = false; });
let resetArmed = 0;
$('resetBest').addEventListener('click', () => {
  // two clicks instead of confirm(), which sandboxed frames block
  if (Date.now() - resetArmed > 3000) { resetArmed = Date.now(); $('resetBest').textContent = 'Click again to delete'; setTimeout(() => ($('resetBest').textContent = 'Delete best lap'), 3000); return; }
  resetArmed = 0; $('resetBest').textContent = 'Delete best lap';
  rec = { best: null, bestSectors: [null, null, null], lapSectors: null, profile: null, ghost: null };
  saveRec(); syncMenu();
});

buildMinimap();
syncMenu();
placeAtStart();
resize();
$('loading').hidden = true;
requestAnimationFrame(frame);

// for automated testing
window.__apex = { scene, player, ghost, car, td, timing, ctl, settings, SPEC, keys, get state() { return state; }, get simT() { return simT; } };
