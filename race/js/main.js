// Late Brake: boot, menus, game loop, camera and HUD.
import * as THREE from '../vendor/three.module.min.js';
import { TRACKS, TUNNEL } from './tracks.js';
import { generateTrack } from './trackgen.js';
import { Race, DT } from './race.js';
import { buildWorld } from './world.js';
import { CarModel, COLORS } from './carModel.js';
import { Input, isTouch } from './input.js';
import * as audio from './audio.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

// ---------- saved settings and records
const SAVE_KEY = 'latebrake-v1';
const defaults = {
  track: 'alpen', laps: 3, difficulty: 'medium', color: 0,
  assists: { abs: true, tc: true, steer: true },
  steerMode: 'drag', quality: isTouch ? 'low' : 'high', volume: 0.7, unit: 'kmh',
  records: {}, // trackId → { lap, race: { [laps]: time } }
};
let save = structuredClone(defaults);
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* private mode */ }
save.assists = { ...defaults.assists, ...save.assists };
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } };

// ---------- renderer
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2600);
// Soft light from behind the camera so the cars never turn into black boxes.
const fill = new THREE.DirectionalLight(0xffffff, 0.4);
scene.add(fill, fill.target);

function applyQuality() {
  const hi = save.quality === 'high';
  renderer.setPixelRatio(Math.min(devicePixelRatio, hi ? 2 : 1.25));
  renderer.shadowMap.enabled = hi;
  resize();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- state
const trackCache = new Map();
const getTrack = (id) => {
  if (!trackCache.has(id)) trackCache.set(id, generateTrack(TRACKS.find((t) => t.id === id)));
  return trackCache.get(id);
};
let world = null, race = null, models = [], track = null;
let mode = 'menu'; // menu | loading | race | paused | results
let lastLights = 0, finishShown = false, resetCool = 0, msgT = 0, lastImpact = 0;

const input = new Input({ onPause: () => togglePause(), onReset: () => resetPlayer() });
input.setMode(save.steerMode);

// ---------- screens
const screens = ['sTitle', 'sTracks', 'sSettings', 'sPause', 'sResults', 'sLoading'];
let settingsBack = 'sTitle';
function show(id) {
  for (const s of screens) $(s).hidden = s !== id;
  $('hud').hidden = !(mode === 'race' || mode === 'paused');
  document.body.classList.toggle('racing', mode === 'race');
}

// ---------- menus
$('bPlay').onclick = () => { audio.initAudio(); buildTrackCards(); show('sTracks'); };
$('bSettings').onclick = () => { settingsBack = 'sTitle'; syncSettings(); show('sSettings'); };
$('bBack1').onclick = () => show('sTitle');
$('bBack2').onclick = () => show(settingsBack);
$('bStart').onclick = () => { audio.initAudio(); startRace(); };
$('bResume').onclick = () => togglePause();
$('bRestart').onclick = () => startRace();
$('bQuit').onclick = () => quitToMenu();
$('bPauseSettings').onclick = () => { settingsBack = 'sPause'; syncSettings(); show('sSettings'); };
$('bAgain').onclick = () => startRace();
$('bTracks').onclick = () => { quitToMenu(); buildTrackCards(); show('sTracks'); };
if (isTouch) $('keysHelp').innerHTML = 'Left thumb: drag to steer · right thumb: <b>GAS</b> and <b>BRAKE</b>. Hold brake when stopped to reverse. ↺ puts you back on the track.<br>Brake <b>before</b> the corner, not in it.';
else $('setSteerMode').style.display = 'none';

function seg(el, items, cur, onPick) {
  el.innerHTML = '';
  for (const [v, label] of items) {
    const b = document.createElement('button');
    b.textContent = label; b.className = String(v) === String(cur) ? 'on' : '';
    b.onclick = () => { onPick(v); for (const x of el.children) x.className = ''; b.className = 'on'; };
    el.appendChild(b);
  }
}

const fmt = (t) => {
  if (!isFinite(t)) return '–';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
};

function drawOutline(cv, tr, color = '#fff') {
  const g = cv.getContext('2d');
  const w = cv.width = cv.clientWidth * 2 || 320, h = cv.height = cv.clientHeight * 2 || 200;
  const b = tr.bounds, pad = 16;
  const sc = Math.min((w - 2 * pad) / (b.maxX - b.minX), (h - 2 * pad) / (b.maxZ - b.minZ));
  const ox = (w - (b.maxX - b.minX) * sc) / 2, oz = (h - (b.maxZ - b.minZ) * sc) / 2;
  g.clearRect(0, 0, w, h);
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < tr.n; i += 2) {
    const x = ox + (tr.x[i] - b.minX) * sc, y = oz + (tr.z[i] - b.minZ) * sc;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 9; g.stroke();
  g.strokeStyle = color; g.lineWidth = 4; g.stroke();
  const x0 = ox + (tr.x[0] - b.minX) * sc, y0 = oz + (tr.z[0] - b.minZ) * sc;
  g.fillStyle = '#ff4b2b'; g.beginPath(); g.arc(x0, y0, 7, 0, Math.PI * 2); g.fill();
}

function buildTrackCards() {
  const wrap = $('trackCards');
  wrap.innerHTML = '';
  for (const def of TRACKS) {
    const tr = getTrack(def.id);
    const rec = save.records[def.id] || {};
    const card = document.createElement('button');
    card.className = 'card' + (save.track === def.id ? ' sel' : '');
    card.innerHTML = `<canvas></canvas><b class="it">${def.name}</b><p>${def.desc}</p>
      <div class="rec"><span>${(tr.length / 1000).toFixed(2)} km</span><span>Best lap ${fmt(rec.lap ?? Infinity)}</span></div>`;
    card.onclick = () => { save.track = def.id; persist(); for (const c of wrap.children) c.classList.remove('sel'); card.classList.add('sel'); };
    wrap.appendChild(card);
    requestAnimationFrame(() => drawOutline(card.querySelector('canvas'), tr));
  }
  seg($('optLaps'), [[1, '1'], [2, '2'], [3, '3'], [5, '5']], save.laps, (v) => { save.laps = +v; persist(); });
  seg($('optDiff'), [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], save.difficulty, (v) => { save.difficulty = v; persist(); });
  const sw = $('optColor'); sw.innerHTML = '';
  COLORS.forEach((c, k) => {
    const b = document.createElement('button');
    b.className = 'sw' + (k === save.color ? ' on' : '');
    b.style.background = '#' + c.hex.toString(16).padStart(6, '0');
    b.title = c.name;
    b.onclick = () => { save.color = k; persist(); for (const x of sw.children) x.classList.remove('on'); b.classList.add('on'); };
    sw.appendChild(b);
  });
}

function syncSettings() {
  document.querySelectorAll('.tog').forEach((t) => {
    const k = t.dataset.k;
    t.classList.toggle('on', !!save.assists[k]);
    t.onclick = () => {
      save.assists[k] = !save.assists[k]; persist();
      t.classList.toggle('on', save.assists[k]);
      if (race) race.player.assists[k] = save.assists[k];
    };
  });
  const segFrom = (el, cur, fn) => el.querySelectorAll('button').forEach((b) => {
    b.className = b.dataset.v === cur ? 'on' : '';
    b.onclick = () => { fn(b.dataset.v); el.querySelectorAll('button').forEach((x) => (x.className = '')); b.className = 'on'; persist(); };
  });
  segFrom($('optSteer'), save.steerMode, (v) => { save.steerMode = v; input.setMode(v); });
  segFrom($('optQuality'), save.quality, (v) => { save.quality = v; applyQuality(); });
  segFrom($('optUnit'), save.unit, (v) => { save.unit = v; });
  const vol = $('optVol'); vol.value = save.volume;
  vol.oninput = () => { save.volume = +vol.value; audio.setVolume(save.volume); persist(); };
}

// ---------- race setup
function clearRace() {
  if (world) world.dispose();
  for (const m of models) scene.remove(m.root);
  models = []; world = null; race = null;
  if (headlight) { scene.remove(headlight); scene.remove(headlight.target); headlight = null; }
}

let headlight = null;
function startRace() {
  mode = 'loading';
  show('sLoading');
  audio.quiet();
  setTimeout(() => {
    disposeMenu();
    clearRace();
    track = getTrack(params.get('track') || save.track);
    world = buildWorld(scene, track, save.quality, renderer);
    renderer.toneMappingExposure = world.theme.exposure;
    race = new Race(track, { laps: params.has('laps') ? +params.get('laps') : save.laps, difficulty: save.difficulty, assists: { ...save.assists }, playerAuto: params.has('auto') });
    const others = COLORS.map((c, k) => k).filter((k) => k !== save.color);
    race.cars.forEach((car, k) => {
      const col = car.isPlayer ? COLORS[save.color].hex : COLORS[others[k % others.length]].hex;
      car.color = '#' + col.toString(16).padStart(6, '0');
      const m = new CarModel(col, { shadows: save.quality === 'high' });
      scene.add(m.root); models.push(m); m.sync(car);
    });
    if (world.theme.night) {
      headlight = new THREE.SpotLight(0xfff1d6, 60, 90, 0.5, 0.5, 1.2);
      scene.add(headlight); scene.add(headlight.target);
    }
    race.onGo = () => { audio.beep(true); flash('GO!', 'go', 1.2); };
    race.onLap = (car, lap) => {
      if (!car.isPlayer || lap >= race.laps) return;
      const last = car.lapTimes[car.lapTimes.length - 1];
      flash(lap === race.laps - 1 ? 'Final lap' : `Lap ${lap + 1}`, '', 1.6, last);
    };
    race.onFinish = (car, place) => {
      if (!car.isPlayer) return;
      flash(`P${place}`, place === 1 ? 'go' : '', 3.5);
      finishShown = true;
      setTimeout(showResults, 3800);
    };
    lastLights = 0; finishShown = false; resetCool = 0; lastImpact = 0;
    camState.init = false;
    mode = 'race';
    show(null);
    drawMinimapBase();
    race.startLights();
    window.__lb = { race, track, camera, world };
  }, 30);
}

function quitToMenu() {
  mode = 'menu';
  audio.quiet();
  clearRace();
  show('sTitle');
}

function togglePause() {
  if (mode === 'race') { mode = 'paused'; audio.suspend(true); show('sPause'); }
  else if (mode === 'paused') { mode = 'race'; audio.suspend(false); show(null); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'race') togglePause(); });

function resetPlayer() {
  if (mode !== 'race' || !race || race.phase !== 'racing' || resetCool > 0) return;
  const car = race.player;
  const lat = Math.max(-track.halfWidth + 2, Math.min(track.halfWidth - 2, car.q.lat));
  car.place(car.q.s, lat);
  resetCool = 2;
}

function flash(text, cls = '', dur = 1.5, lapTime) {
  const m = $('msg');
  m.innerHTML = text + (lapTime ? `<div style="font-size:.4em;color:var(--acc2)">${fmt(lapTime)}</div>` : '');
  m.className = 'show ' + cls;
  msgT = dur;
}

function showResults() {
  if (!race) return;
  mode = 'results';
  audio.quiet();
  const res = race.results();
  const me = res.findIndex((r) => r.isPlayer) + 1;
  $('resTitle').textContent = me === 1 ? 'You win!' : `You finished P${me}`;
  const p = race.player;
  const rec = save.records[track.def.id] || (save.records[track.def.id] = { lap: Infinity, race: {} });
  const notes = [];
  if (p.best < (rec.lap ?? Infinity)) { rec.lap = p.best; notes.push('New best lap!'); }
  const prevRace = rec.race[race.laps] ?? Infinity;
  if (p.finished && p.finishTime < prevRace) { rec.race[race.laps] = p.finishTime; notes.push(`New best ${race.laps}-lap race!`); }
  persist();
  $('resTable').innerHTML = res.map((r, k) => `<tr class="${r.isPlayer ? 'me' : ''}"><td class="p">${k + 1}</td>
    <td><span class="dot" style="background:${r.color}"></span>${r.name}</td>
    <td class="t">${r.est ? '+' : ''}${fmt(r.time)}</td><td class="t" style="color:var(--dim)">best ${fmt(r.best)}</td></tr>`).join('');
  $('resNote').innerHTML = notes.map((n) => `<div class="newrec">${n}</div>`).join('') +
    `<div style="color:var(--dim);font-size:13px;margin-top:6px">Track records: lap ${fmt(rec.lap)} · ${race.laps}-lap race ${fmt(rec.race[race.laps] ?? Infinity)}</div>`;
  show('sResults');
}

// ---------- minimap
const mm = $('minimap'), mg = mm.getContext('2d');
let mmBase = null, mmT = null;
function drawMinimapBase() {
  const W = mm.width, H = mm.height, b = track.bounds, pad = 22;
  const sc = Math.min((W - 2 * pad) / (b.maxX - b.minX), (H - 2 * pad) / (b.maxZ - b.minZ));
  const ox = (W - (b.maxX - b.minX) * sc) / 2, oz = (H - (b.maxZ - b.minZ) * sc) / 2;
  mmT = (x, z) => [ox + (x - b.minX) * sc, oz + (z - b.minZ) * sc];
  mmBase = document.createElement('canvas'); mmBase.width = W; mmBase.height = H;
  const g = mmBase.getContext('2d');
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < track.n; i += 2) { const [x, y] = mmT(track.x[i], track.z[i]); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath();
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 12; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.stroke();
  const [sx, sy] = mmT(track.x[0], track.z[0]);
  g.fillStyle = '#fff'; g.fillRect(sx - 6, sy - 6, 12, 12);
}
function drawMinimap() {
  mg.clearRect(0, 0, mm.width, mm.height);
  mg.drawImage(mmBase, 0, 0);
  for (const car of race.cars.slice().sort((a) => (a.isPlayer ? 1 : -1))) {
    const [x, y] = mmT(car.x, car.z);
    mg.fillStyle = car.color; mg.strokeStyle = car.isPlayer ? '#fff' : '#000'; mg.lineWidth = car.isPlayer ? 4 : 2;
    mg.beginPath(); mg.arc(x, y, car.isPlayer ? 11 : 8, 0, Math.PI * 2); mg.fill(); mg.stroke();
  }
}

// ---------- chase camera
const camState = { init: false, yaw: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0 };
const tmpQ = {};
function updateCamera(dt) {
  const car = race.player;
  const sp = Math.abs(car.u);
  // Look a little along the direction of travel when sliding.
  const velYaw = sp > 3 ? Math.atan2(...car.worldVel()) : car.h;
  const dyaw = Math.atan2(Math.sin(velYaw - car.h), Math.cos(velYaw - car.h));
  const targetYaw = car.h + (car.u > 0 ? dyaw * 0.5 : 0);
  if (!camState.init) camState.yaw = targetYaw;
  camState.yaw += Math.atan2(Math.sin(targetYaw - camState.yaw), Math.cos(targetYaw - camState.yaw)) * Math.min(1, dt * 6);
  const back = 6.4 + sp * 0.03, up = 2.15 + sp * 0.01;
  const tx = car.x - Math.sin(camState.yaw) * back, tz = car.z - Math.cos(camState.yaw) * back;
  let ty = car.y + up;
  // Stay inside the barriers, above the ground and under tunnel roofs.
  track.query(tx, tz, car.q.index, tmpQ);
  let cx = tx, cz = tz;
  const lim = track.wall - 0.5;
  if (Math.abs(tmpQ.lat) > lim) {
    const over = Math.abs(tmpQ.lat) - lim, s = Math.sign(tmpQ.lat);
    cx -= -tmpQ.tz * s * over; cz -= tmpQ.tx * s * over;
  }
  ty = Math.max(ty, tmpQ.y + 1.2, world.terrainHeight(cx, cz) + 1.0);
  if ((car.q.flag & TUNNEL) || (tmpQ.flag & TUNNEL)) ty = Math.min(ty, Math.max(car.y, tmpQ.y) + 5.2);
  const target = new THREE.Vector3(cx, ty, cz);
  if (!camState.init) { camState.pos.copy(target); camState.init = true; }
  camState.pos.lerp(target, Math.min(1, dt * 12));
  camera.position.copy(camState.pos);
  if (camState.shake > 0) {
    const s = camState.shake * 0.08;
    camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s;
    camState.shake = Math.max(0, camState.shake - dt * 4);
  }
  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  camState.look.set(car.x + fx * 4, car.y + 1.1, car.z + fz * 4);
  camera.lookAt(camState.look);
  const aspectBoost = camera.aspect < 1 ? 14 : 0;
  camera.fov = 60 + Math.min(16, sp * 0.16) + aspectBoost;
  camera.updateProjectionMatrix();
}

// ---------- HUD
const hud = {
  pos: $('pos'), lap: $('lap'), cur: $('tCur'), last: $('tLast'), best: $('tBest'), speed: $('speed'), gear: $('gear'),
  rpm: $('rpm').firstElementChild, lights: $('lights'), stand: $('standings'), fAbs: $('fAbs'), fTc: $('fTc'), fEsc: $('fEsc'),
};
let standT = 0;
function updateHud(dt) {
  const p = race.player, L = track.length;
  const place = race.positionOf(p);
  hud.pos.innerHTML = `${place}<small>/${race.cars.length}</small>`;
  const lap = Math.min(race.laps, Math.max(1, Math.floor(p.dist / L) + 1));
  hud.lap.textContent = p.finished ? 'Finished' : `Lap ${lap}/${race.laps}`;
  hud.cur.textContent = fmt(race.phase === 'racing' || race.phase === 'done' ? (p.finished ? p.finishTime : race.time) : 0);
  hud.last.textContent = fmt(p.lapTimes[p.lapTimes.length - 1] ?? Infinity);
  hud.best.textContent = fmt(p.best);
  const v = save.unit === 'mph' ? p.kmh / 1.609 : p.kmh;
  hud.speed.textContent = Math.round(v);
  hud.speed.nextElementSibling.textContent = save.unit === 'mph' ? 'mph' : 'km/h';
  hud.gear.textContent = p.reverse ? 'R' : (Math.abs(p.u) < 0.5 && p.input.throttle < 0.1 ? 'N' : p.gear);
  hud.rpm.style.width = `${Math.min(100, (p.rpm / 7400) * 100)}%`;
  const A = p.assists;
  hud.fAbs.style.opacity = A.abs ? 1 : 0.3; hud.fTc.style.opacity = A.tc ? 1 : 0.3; hud.fEsc.style.opacity = A.steer ? 1 : 0.3;
  hud.fAbs.classList.toggle('on', !!p.absActive); hud.fTc.classList.toggle('on', A.tc && p.spin > 0.05); hud.fEsc.classList.toggle('on', !!p.esc);
  // Start lights.
  hud.lights.hidden = race.phase !== 'lights';
  if (race.phase === 'lights') {
    [...hud.lights.children].forEach((el, k) => el.classList.toggle('on', k < race.lights));
    if (race.lights > lastLights) audio.beep(false);
  }
  world.gantryLights.forEach((m, k) => m.material.color.setHex(race.phase === 'lights' && k < race.lights ? 0xff2020 : (race.phase === 'racing' && race.time < 3 ? 0x20ff60 : 0x220404)));
  lastLights = race.lights;
  // Standings (refresh a few times a second).
  standT -= dt;
  if (standT <= 0) {
    standT = 0.25;
    const lead = race.order[0];
    hud.stand.innerHTML = race.order.map((c, k) => {
      const gap = k === 0 ? '' : c.finished ? '' : `+${Math.max(0, (lead.dist - c.dist) / Math.max(15, Math.abs(c.u))).toFixed(1)}`;
      return `<div class="${c.isPlayer ? 'me' : ''}"><b>${k + 1}</b><i style="background:${c.color}"></i>${c.name}<em>${gap}</em></div>`;
    }).join('');
  }
  // Messages.
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').className = ''; }
  if (p.wrongT > 1.2 && !finishShown && msgT <= 0) { $('msg').textContent = 'Wrong way'; $('msg').className = 'show warn'; msgT = 0.3; }
}

// ---------- main loop
let acc = 0, lastT = performance.now(), fpsN = 0, fpsT = 0;
const showFps = params.has('fps');
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now;
  if (dt > 0.1) dt = 0.1;
  if (mode === 'race' && race) {
    const inp = input.update(dt);
    if (!race.playerAuto && !race.player.finished) Object.assign(race.player.input, inp);
    if (resetCool > 0) resetCool -= dt;
    acc += dt * (params.has('fast') ? 4 : 1);
    while (acc >= DT) { race.step(); acc -= DT; }
    // Hits: sound and camera shake.
    const p = race.player;
    if (p.impact > 2.5 && now - lastImpact > 150) { audio.hit(p.impact); camState.shake = Math.min(1.5, p.impact * 0.12); lastImpact = now; }
    for (const c of race.cars) c.impact = 0;
    race.cars.forEach((c, k) => models[k].sync(c));
    updateCamera(dt);
    world.follow(p.x, p.y, p.z);
    fill.intensity = world.theme.night ? 1.4 : 0.45;
    fill.position.copy(camera.position).y += 3;
    fill.target.position.set(p.x, p.y, p.z);
    if (headlight) {
      const fx = Math.sin(p.h), fz = Math.cos(p.h);
      headlight.position.set(p.x + fx * 1.8, p.y + 1.0, p.z + fz * 1.8);
      headlight.target.position.set(p.x + fx * 20, p.y - 0.5, p.z + fz * 20);
    }
    // Nearest rival for the second engine voice.
    let nb = null, nd = Infinity;
    for (const c of race.cars) if (!c.isPlayer) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < nd) { nd = d; nb = c; } }
    audio.updateAudio(p, nb, nd);
    updateHud(dt);
    drawMinimap();
  } else if (mode === 'menu' && !race) {
    // Slow orbit of the selected track behind the menus.
    menuOrbit(dt);
  }
  if (world || mode === 'menu') renderer.render(scene, camera);
  if (showFps) { fpsN++; fpsT += dt; if (fpsT > 0.5) { $('fps').textContent = `${Math.round(fpsN / fpsT)} fps`; fpsN = 0; fpsT = 0; } }
}

// Menu background: a world of the last-picked track, slowly orbiting.
let menuWorld = null, menuAng = 0, menuTrackId = null;
function menuOrbit(dt) {
  const id = save.track;
  if (menuTrackId !== id) {
    if (menuWorld) menuWorld.dispose();
    const tr = getTrack(id);
    menuWorld = buildWorld(scene, tr, 'low', renderer);
    renderer.toneMappingExposure = menuWorld.theme.exposure;
    menuTrackId = id; menuWorld.track = tr;
  }
  const tr = menuWorld.track;
  menuAng += dt * 0.025;
  const s = (menuAng / (Math.PI * 2)) * tr.length;
  const p = tr.pointAt(s, 0), ahead = tr.pointAt(s + 40, 0);
  camera.position.set(p.x - p.tz * 30 + Math.sin(menuAng * 3) * 10, p.y + 14, p.z + p.tx * 30);
  camera.lookAt(ahead.x, ahead.y + 2, ahead.z);
  camera.fov = 60; camera.updateProjectionMatrix();
}
const origStart = startRace;
// Free the menu backdrop before building the race world.
function disposeMenu() { if (menuWorld) { menuWorld.dispose(); menuWorld = null; menuTrackId = null; } }
$('bStart').onclick = () => { audio.initAudio(); disposeMenu(); origStart(); };
$('bAgain').onclick = () => { disposeMenu(); origStart(); };
$('bRestart').onclick = () => { disposeMenu(); origStart(); };

// ---------- boot
applyQuality();
audio.setVolume(save.volume);
show('sTitle');
requestAnimationFrame(frame);
if (params.has('go')) { disposeMenu(); origStart(); }
