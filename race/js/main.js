// Late Brake: boot, menus, game loop, camera and HUD.
import * as THREE from '../vendor/three.module.min.js';
import { TRACKS, TUNNEL } from './tracks.js';
import { generateTrack } from './trackgen.js';
import { Race, DT } from './race.js';
import { buildWorld } from './world.js';
import { CarModel, COLORS } from './carModel.js';
const CAR_NUMBERS = [7, 14, 22, 31, 42, 77, 9, 3];
import { Input, isTouch } from './input.js';
import * as audio from './audio.js';
import { Effects } from './fx.js';
import { buildHazards } from './hazardsView.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

// ---------- saved settings and records
const SAVE_KEY = 'latebrake-v1';
const defaults = {
  track: 'alpen', laps: 3, difficulty: 'medium', color: 0,
  steerMode: 'drag', quality: isTouch ? 'low' : 'high', volume: 0.7, unit: 'kmh',
  records: {}, // trackId → { lap, race: { [laps]: time } }
  coins: 1000, betType: 'win', stake: 100,
};
let save = structuredClone(defaults);
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* private mode */ }
// Lap records from older handling models (realistic, drift) don't compare with F1 grip times.
if (save.handling !== 'f1') { save.records = {}; save.handling = 'f1'; }
delete save.assists;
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
let betMode = false, pendingRace = null;
const bet = { car: null, type: 'win', stake: 0, odds: 1, decided: false, won: false, paid: false };
let lastLights = 0, finishShown = false, resetCool = 0, msgT = 0, lastImpact = 0;

const input = new Input({ onPause: () => togglePause(), onReset: () => resetPlayer() });
input.setMode(save.steerMode);

// ---------- screens
const screens = ['sTitle', 'sTracks', 'sBet', 'sSettings', 'sPause', 'sResults', 'sLoading'];
let settingsBack = 'sTitle';
function show(id) {
  for (const s of screens) $(s).hidden = s !== id;
  $('hud').hidden = !(mode === 'race' || mode === 'paused');
  document.body.classList.toggle('racing', mode === 'race' && !betMode);
  document.body.classList.toggle('watching', betMode && (mode === 'race' || mode === 'paused'));
  $('watchBar').hidden = !betMode;
  $('bRestart').hidden = betMode;
  $('bAgain').firstElementChild.textContent = betMode ? 'Bet again' : 'Race again';
  $('bQuit').firstElementChild.textContent = betMode ? 'Quit (lose bet)' : 'Quit';
  $('coinBadge').textContent = save.coins.toLocaleString('en-US');
}

// ---------- menus
$('bPlay').onclick = () => { audio.initAudio(); betMode = false; buildTrackCards(); show('sTracks'); };
$('bBet').onclick = () => { audio.initAudio(); betMode = true; buildTrackCards(); show('sTracks'); };
$('bBack3').onclick = () => show('sTracks');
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
$('wPause').onclick = () => togglePause();
$('wPrev').onclick = () => watchStep(-1);
$('wNext').onclick = () => watchStep(1);
$('wMine').onclick = () => watch(race?.cars[bet.car]);
addEventListener('keydown', (e) => {
  if (!betMode || mode !== 'race') return;
  if (e.code === 'ArrowLeft') watchStep(-1);
  else if (e.code === 'ArrowRight') watchStep(1);
  else if (e.code === 'ArrowUp' || e.code === 'KeyM') $('wMine').onclick();
});
if (isTouch) $('keysHelp').innerHTML = 'Left thumb: drag to steer · right thumb: <b>GAS</b> and <b>BRAKE</b>. Hold brake when stopped to reverse. ↺ puts you back on the track.<br>Lots of grip, more the faster you go: brake hard before slow bends, carry speed through fast ones.';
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
  $('optDiffWrap').hidden = $('optColorWrap').hidden = betMode;
  $('bStart').firstElementChild.textContent = betMode ? 'Place your bet' : 'Start race';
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
  if (fx) { fx.dispose(); fx = null; }
  if (hazardView) { hazardView.dispose(); hazardView = null; }
}
let fx = null, hazardView = null;

let headlight = null;
function startRace() {
  mode = 'loading';
  show('sLoading');
  audio.quiet();
  setTimeout(() => {
    disposeMenu();
    clearRace();
    track = betMode ? pendingRace.track : getTrack(params.get('track') || save.track);
    world = buildWorld(scene, track, save.quality, renderer);
    renderer.toneMappingExposure = world.theme.exposure;
    race = betMode ? pendingRace : new Race(track, { laps: params.has('laps') ? +params.get('laps') : save.laps, difficulty: save.difficulty, playerAuto: params.has('auto') });
    pendingRace = null;
    fx = new Effects(scene, save.quality, world.theme.dust ?? 0xa08a68);
    if (race.hazards.length) hazardView = buildHazards(scene, track, race.hazards);
    const others = COLORS.map((c, k) => k).filter((k) => k !== save.color);
    race.cars.forEach((car, k) => {
      const col = betMode ? car.hex : car.isPlayer ? COLORS[save.color].hex : COLORS[others[k % others.length]].hex;
      car.color = '#' + col.toString(16).padStart(6, '0');
      car.number = car.isPlayer ? 1 : CAR_NUMBERS[k % CAR_NUMBERS.length];
      const m = new CarModel(col, { shadows: save.quality === 'high', type: track.def.car === 'stock' ? 'stock' : 'f1', number: car.number });
      scene.add(m.root); models.push(m); m.sync(car);
    });
    if (world.theme.night) {
      headlight = new THREE.SpotLight(0xfff1d6, 60, 90, 0.5, 0.5, 1.2);
      scene.add(headlight); scene.add(headlight.target);
    }
    race.onGo = () => { audio.beep(true); flash('GO!', 'go', 1.2); };
    race.onLap = (car, lap) => {
      if (car !== race.player || lap >= race.laps) return;
      const last = car.lapTimes[car.lapTimes.length - 1];
      flash(lap === race.laps - 1 ? 'Final lap' : `Lap ${lap + 1}`, '', 1.6, last);
    };
    race.onFinish = (car, place) => {
      if (betMode) return betFinish(car, place);
      if (!car.isPlayer) return;
      flash(`P${place}`, place === 1 ? 'go' : '', 3.5);
      finishShown = true;
      setTimeout(showResults, 3800);
    };
    lastLights = 0; finishShown = false; resetCool = 0; lastImpact = 0;
    camState.init = false;
    if (betMode) {
      race.player = race.cars[bet.car];
      const c = race.player;
      $('betInfo').innerHTML = `Your bet: <b>${bet.stake}</b> on <span style="color:${c.color}">●</span> ${c.name} · ${bet.type === 'win' ? 'Win' : 'Podium'} · <b>${bet.odds}×</b>`;
      watch(c);
    }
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
  if (betMode) return;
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
  if (betMode) return showBetResults();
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
  for (const car of race.cars.slice().sort((a) => (a === race.player ? 1 : -1))) {
    const [x, y] = mmT(car.x, car.z);
    const me = car === race.player;
    mg.fillStyle = car.color; mg.strokeStyle = me ? '#fff' : '#000'; mg.lineWidth = me ? 4 : 2;
    mg.beginPath(); mg.arc(x, y, me ? 11 : 8, 0, Math.PI * 2); mg.fill(); mg.stroke();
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
  const tall = car.spec.halfLen > 2.3; // stock cars: a bit further back and higher
  const back = (tall ? 7.6 : 6.2) + sp * 0.03, up = (tall ? 2.6 : 1.9) + sp * 0.01;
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
  camState.look.set(car.x + fx * 4, car.y + (tall ? 1.5 : 1.1), car.z + fz * 4);
  camera.lookAt(camState.look);
  const aspectBoost = camera.aspect < 1 ? 14 : 0;
  camera.fov = 60 + Math.min(16, sp * 0.16) + aspectBoost;
  camera.updateProjectionMatrix();
}

// ---------- HUD
const hud = {
  pos: $('pos'), lap: $('lap'), cur: $('tCur'), last: $('tLast'), best: $('tBest'), speed: $('speed'), gear: $('gear'),
  rpm: $('rpm').firstElementChild, lights: $('lights'), stand: $('standings'), tag: $('fxTag'),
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
  hud.rpm.style.width = `${Math.min(100, ((p.rpm - p.spec.idle) / (p.spec.redline - p.spec.idle)) * 100)}%`;
  // NITRO! / OIL! while the car on screen is boosting or sliding; DRAFT while in a slipstream on the oval.
  const tag = p.nitroT > 0 ? 'nitro' : p.oilT > 0 ? 'oil' : p.drafting && track.def.draft && race.phase === 'racing' && p.kmh > 150 ? 'draft' : '';
  if (hud.tag.dataset.k !== tag) {
    hud.tag.dataset.k = tag;
    if (tag) hud.tag.textContent = tag === 'nitro' ? 'Nitro!' : tag === 'oil' ? 'Oil!' : 'Drafting';
    hud.tag.className = 'it' + (tag ? ` on ${tag}` : '');
  }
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
      const cls = (c === race.player ? 'me' : '') + (betMode && c.index === bet.car ? ' bet' : '');
      const push = !betMode || c.finished ? '' : c.nitroT > 0 ? '<s title="Nitro">🚀</s>' : c.pushing ? '<s title="Pushing">⚡</s>' : '';
      return `<div class="${cls}"><b>${k + 1}</b><i style="background:${c.color}"></i>${c.name}${push}<em>${gap}</em></div>`;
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
    race.cars.forEach((c, k) => models[k].sync(c, dt));
    fx.update(dt, race.cars, p);
    hazardView?.update(dt);
    for (const c of race.cars) c.impact = 0;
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
    for (const c of race.cars) if (c !== p) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < nd) { nd = d; nb = c; } }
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
$('bStart').onclick = () => { audio.initAudio(); if (betMode) openBet(); else { disposeMenu(); origStart(); } };
$('bAgain').onclick = () => { if (betMode) { quitToMenu(); openBet(); } else { disposeMenu(); origStart(); } };
$('bBetGo').onclick = () => {
  if (bet.car == null || !pendingRace) return;
  const c = pendingRace.cars[bet.car];
  bet.stake = Math.min(stakeOf(save.stake), save.coins);
  bet.type = save.betType;
  bet.odds = ODDS[bet.type];
  bet.decided = bet.won = bet.paid = false;
  save.coins -= bet.stake; persist();
  disposeMenu(); origStart();
};
$('bRestart').onclick = () => { disposeMenu(); origStart(); };

// ---------- boot
applyQuality();
audio.setVolume(save.volume);
show('sTitle');
requestAnimationFrame(frame);
if (params.has('go')) { disposeMenu(); origStart(); }

// ---------- betting
const BET_COLORS = [0, 1, 2, 3, 6, 7]; // red, blue, yellow, green, orange, purple
const ODDS = { win: 5, podium: 1.8 }; // the same for every driver (fair: 6× and 2×)
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const STAKES = [[10, '10'], [50, '50'], [100, '100'], [250, '250'], ['all', 'All in']];
const stakeOf = (v) => (v === 'all' ? save.coins : +v);

function refill() {
  if (save.coins >= 10) return false;
  save.coins = 200; persist();
  return true;
}

function openBet() {
  mode = 'menu';
  const refilled = refill();
  const tr = getTrack(save.track);
  pendingRace = new Race(tr, { laps: save.laps, spectate: true });
  // Colours are shuffled and the cards are listed by name, so nothing hints at the grid.
  const cols = shuffle(BET_COLORS.slice());
  pendingRace.cars.forEach((c, k) => {
    c.hex = COLORS[cols[k]].hex;
    c.color = '#' + c.hex.toString(16).padStart(6, '0');
  });
  bet.car = null;
  $('betTrack').textContent = `${tr.def.name} · ${save.laps} lap${save.laps > 1 ? 's' : ''}`;
  $('betCoins').textContent = save.coins.toLocaleString('en-US') + (refilled ? '  (free refill!)' : '');
  seg($('optBetType'), [['win', 'Win'], ['podium', 'Podium (top 3)']], save.betType, (v) => { save.betType = v; persist(); renderBet(); });
  seg($('optStake'), STAKES, save.stake, (v) => { save.stake = v; persist(); renderBet(); });
  [...$('optStake').children].forEach((b, k) => { b.disabled = STAKES[k][0] !== 'all' && STAKES[k][0] > save.coins; });
  if (save.stake !== 'all' && save.stake > save.coins) {
    save.stake = 'all';
    [...$('optStake').children].forEach((b, k) => { b.className = STAKES[k][0] === 'all' ? 'on' : ''; });
  }
  renderBet();
  show('sBet');
}

function renderBet() {
  const wrap = $('betCards');
  wrap.innerHTML = '';
  const odds = ODDS[save.betType];
  const byName = pendingRace.cars.map((c, k) => [c, k]).sort((a, b) => a[0].name.localeCompare(b[0].name));
  byName.forEach(([c, k]) => {
    const card = document.createElement('button');
    card.className = 'dcard' + (bet.car === k ? ' sel' : '');
    card.style.setProperty('--c', c.color);
    card.innerHTML = `<b>${c.name}</b><span class="odds">${odds}<small>×</small></span>`;
    card.onclick = () => { bet.car = k; renderBet(); };
    wrap.appendChild(card);
  });
  const stake = Math.min(stakeOf(save.stake), save.coins);
  const c = bet.car != null ? pendingRace.cars[bet.car] : null;
  if (c) {
    $('betSummary').innerHTML = `<b>${stake}</b> on ${c.name} to ${save.betType === 'win' ? 'win' : 'finish in the top 3'} → pays <b>${Math.round(stake * odds)}</b>`;
  } else $('betSummary').textContent = 'Tap a driver to bet on';
  $('bBetGo').disabled = !c;
}

function watch(car) {
  if (!car || !race) return;
  race.player = car;
  camState.init = false;
  $('wName').innerHTML = `<i style="background:${car.color}"></i>${car.name}`;
  $('wMine').hidden = car.index === bet.car;
}
function watchStep(d) {
  if (!race) return;
  const order = race.order, k = order.indexOf(race.player);
  watch(order[(k + d + order.length) % order.length]);
}

function betFinish(car, place) {
  const mine = car.index === bet.car;
  let text = place === 1 ? `${car.name} wins!` : null, cls = '';
  if (!bet.decided && ((bet.type === 'win' && place === 1) || (bet.type === 'podium' && (mine || place === 3)))) {
    bet.decided = true;
    bet.won = mine && place <= (bet.type === 'win' ? 1 : 3);
    text = bet.won ? `Bet won! +${Math.round(bet.stake * bet.odds)}` : 'Bet lost';
    cls = bet.won ? 'go' : 'warn';
  }
  if (text) flash(text, cls, 3.5);
  if (place === 3 && !finishShown) {
    finishShown = true;
    setTimeout(() => { if (race && mode === 'race') showResults(); }, 4500);
  }
}

function showBetResults() {
  const res = race.results();
  const pay = bet.won ? Math.round(bet.stake * bet.odds) : 0;
  if (!bet.paid) { save.coins += pay; bet.paid = true; persist(); }
  $('resTitle').textContent = bet.won ? 'Bet won!' : 'Bet lost';
  $('resTable').innerHTML = res.map((r, k) => `<tr class="${r.index === bet.car ? 'bet' : ''}"><td class="p">${k + 1}</td>
    <td><span class="dot" style="background:${r.color}"></span>${r.name}</td>
    <td class="t">${r.est ? '+' : ''}${fmt(r.time)}</td><td class="t" style="color:var(--dim)">best ${fmt(r.best)}</td></tr>`).join('');
  $('resNote').innerHTML = `<div class="betres ${bet.won ? 'won' : 'lost'}">${bet.won ? `You won ${pay} coins!` : `You lost ${bet.stake} coins`}</div>
    <div style="text-align:center;margin-top:6px">Balance: <span class="coins">${save.coins.toLocaleString('en-US')}</span></div>`;
  show('sResults');
}
