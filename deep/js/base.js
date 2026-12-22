// Your base: the buildings in the world, building mode (choose, place, upgrade, move) and the menu you get when you dock.
import * as THREE from 'three';
import { HOME, OUTPOST } from './map.js';
import { MATS, PARTS, STAGES, SLOTS, OUTPOST_COST, GEAR, TECH, KIT_COST, CREATURES } from './data.js';
import { S, stat, lvl, baseLevel, progress, canPay, pay, give, save, sum } from './state.js';
import { model } from './assets.js';
import { sfx } from './audio.js';

const BIG = 1.5, STEP = 6.3 * BIG, Z = -7, FLOOR2 = 6.2 * BIG, $ = (q) => document.querySelector(q);
export const SITES = { home: HOME, outpost: OUTPOST };
const V = new THREE.Vector3();
const col = (slot) => +slot.slice(1), up = (slot) => slot[0] === 'u';
const pos = (slot) => ({ x: HOME.x + col(slot) * STEP, y: HOME.y + (up(slot) ? FLOOR2 : 0) });
// how many buildings stand wrong: nothing below them, or something on top of the tower
const wrong = (sp) => { const at = {}; for (const k in sp) at[sp[k]] = k; let n = 0; for (const s in at) { if (up(s) && !at['g' + col(s)]) n++; if (up(s) && at['g' + col(s)] === 'light') n++; } return n; };

export class Base {
  constructor(scene, G) {
    this.scene = scene; this.G = G; this.o = {}; this.level = {}; this.tubes = []; this.anim = []; this.fishes = []; this.drones = []; this.place = null; this.sel = null; this.report = '';
    this.lights = [new THREE.PointLight('#ffc98a', 0, 34, 1.2), new THREE.PointLight('#8ae8ff', 0, 30, 1.2)]; this.lights.forEach((l) => scene.add(l));
    this.rings = Object.fromEntries(SLOTS.map((s) => { const m = model('spot'), p = pos(s); m.position.set(p.x, p.y, Z); m.scale.setScalar(BIG); m.visible = false; scene.add(m); return [s, m]; }));
    this.refresh(true);
  }
  put(key, name, x, y) { if (this.o[key]) return this.o[key]; const m = model(name); if (name === 'deck') m.traverse((q) => { q.castShadow = false; }); m.position.set(x, y - .1, Z); m.scale.setScalar(BIG); this.scene.add(m); this.o[key] = m; return m; }
  drop(key) { if (this.o[key]) { this.scene.remove(this.o[key]); delete this.o[key]; } }
  refresh(first) {
    this.put('dock', 'dock', HOME.x, HOME.y);
    const used = new Set();
    for (const k in PARTS) {
      const l = lvl(k); if (!l) { this.drop(k); this.level[k] = 0; continue; }
      const s = S.spots[k], p = pos(s), fresh = !this.o[k], m = this.put(k, k, p.x, p.y);
      if (up(s)) used.add('deck' + col(s));
      if (fresh && k === 'aquarium') this.fill(m);
      if (!m.position.equals(V.set(p.x, p.y - .1, Z))) { m.position.copy(V); this.pop(m); }
      const was = this.level[k] || 1; for (let i = Math.max(2, was + (fresh ? 0 : 1)); i <= l; i++) { const q = model('plinth' + i); q.traverse((e) => { e.castShadow = false; }); q.position.y = i > 2 ? .25 : 0; m.add(q); }
      if (!first && (fresh || was < l)) this.pop(m); this.level[k] = l;
    }
    for (const s of SLOTS) if (up(s)) { const d = 'deck' + col(s); if (used.has(d)) { const f = !this.o[d]; const m = this.put(d, 'deck', pos(s).x, HOME.y); if (f && !first) this.pop(m); } else this.drop(d); }
    this.tubes.forEach((t) => this.scene.remove(t)); this.tubes = [];
    for (const s of [-1, 1]) { let far = 0; for (const k in PARTS) if (S.parts[k] && Math.sign(col(S.spots[k])) === s) far = Math.max(far, Math.abs(col(S.spots[k]))); for (let i = 0; i < far * 2; i++) { const t = model('tube'); t.position.set(HOME.x + s * (1.55 + i * 3.15) * BIG, HOME.y - .1, Z - .1); t.traverse((q) => { q.castShadow = false; }); t.scale.set(1.05 * BIG, BIG, BIG); this.scene.add(t); this.tubes.push(t); } }
    while (lvl('drones') && this.drones.length < lvl('drones') + 1) { const m = model('drone'); m.scale.setScalar(1.4); this.scene.add(m); this.drones.push(m); }
    if (S.outpost) { this.drop('spot_out'); if (!this.o.out) { const m = this.put('out', 'dock', OUTPOST.x, OUTPOST.y); if (!first) this.pop(m); this.put('out2', 'light', OUTPOST.x + 8.1, OUTPOST.y); } } else this.put('spot_out', 'spot', OUTPOST.x, OUTPOST.y);
  }
  pop(m) { this.anim.push([m, 0]); }
  fill(m) {
    for (const id of ['fusilier', 'jelly', 'nautilus', 'dumbo', 'glowsquid']) for (let i = 0; i < (id === 'fusilier' ? 3 : 1); i++) { const f = model(id, { move: id === 'jelly' ? 'pulse' : 'swim', amp: .25, spd: 5, wav: 2 }, true); f.scale.setScalar(id === 'fusilier' ? .35 : .3); f.rotation.order = 'YXZ'; m.add(f); this.fishes.push([f, id, Math.random() * 6]); }
  }
  // the dock you are close to
  near(s) { for (const k in SITES) { if (k === 'outpost' && !S.outpost) continue; const b = SITES[k]; if (Math.hypot(s.x - b.x, s.y - b.y - 3.4) < 6.6) return k; } return null; }
  nearSite(s) { return !S.outpost && Math.hypot(s.x - OUTPOST.x, s.y - OUTPOST.y - 2.5) < 7; }
  update(dt, t) {
    for (const a of this.anim) { a[1] = Math.min(1, a[1] + dt * 1.3); const k = (1 - Math.pow(1 - a[1], 3)) * BIG; a[0].scale.set(k, k * (1 + Math.sin(a[1] * 9) * .08 * (1 - a[1])), k); } this.anim = this.anim.filter((a) => a[1] < 1);
    for (const [f, id, p] of this.fishes) { f.visible = !!S.scans[id]; const a = t * .5 + p; f.position.set(Math.cos(a) * 1.8, 2.6 + Math.sin(a * 1.7) * .6, Math.sin(a) * .5); f.rotation.y = -Math.sin(a) > 0 ? -1.57 : 1.57; if (id === 'jelly') f.rotation.y = 0; }
    // drones fly out over the reef and come back
    if (this.drones.length) { const b = pos(S.spots.drones); this.drones.forEach((m, i) => { const q = (t * .045 + i / this.drones.length) % 1, w = Math.sin(q * Math.PI), d = i % 2 ? 1 : -1, k = Math.min(1, w * 5); m.visible = q > .02 && q < .98; m.position.set(b.x + d * w * 40, b.y + 3 + k * 4 + w * 6 + Math.sin(t + i) * .4, Z + 1.5 - w * 6); m.rotation.y = (q < .5 ? d : -d) * 1.3 * k; }); }
    const s = this.G.sub, o = S.outpost && s.y < -120 ? OUTPOST : HOME; this.lights[0].position.set(o.x - 7, o.y + 7, 3); this.lights[1].position.set(o.x + 13, o.y + 9, 3); const k = o === OUTPOST ? .55 : Math.min(1, Math.max(.35, -s.y / 60)), n = o === OUTPOST ? 1 : Math.min(1, Object.keys(S.parts).length / 6); this.lights[0].intensity = 70 * k; this.lights[1].intensity = (20 + 55 * n) * k;
    this.spots();
  }
  // ---- building mode: the camera shows the whole base next to the panel
  get viewing() { return this.G.sub?.docked === 'home' && this.tab === 'build' && !$('#menu').hidden; }
  view(tan) {
    const w = innerWidth, h = innerHeight, side = w > h, pw = side ? Math.min(400, w * .44) : 0, ph = side ? 0 : h * .47; let a = -1, b = 1, top = 11;
    for (const s of SLOTS) if (Object.values(S.spots).includes(s) || (this.place && this.fits(this.place, s))) { a = Math.min(a, col(s)); b = Math.max(b, col(s)); if (up(s)) top = 20.5; }
    const x0 = HOME.x + (a - .75) * STEP, x1 = HOME.x + (b + .75) * STEP, upp = Math.max((x1 - x0) / (w - pw - 16), (top + 3) / (h - ph - 30));
    return { x: (x0 + x1) / 2 + pw / 2 * upp, y: Math.min(HOME.y + (top - 3) / 2 - ph / 2 * upp + .8, 1 - upp * h / 2), d: Math.max(22, upp * h / (2 * tan) + Z) };
  }
  fits(k, slot) {
    const sp = { ...S.spots }, old = sp[k]; if (old === slot) return false; const who = Object.keys(sp).find((q) => sp[q] === slot);
    if (who) { if (!old) return false; sp[who] = old; } sp[k] = slot; return wrong(sp) <= wrong(S.spots);
  }
  spots() {
    const v = this.viewing, e = $('#spots'); document.body.classList.toggle('building', v); for (const s of SLOTS) this.rings[s].visible = !!(v && this.place && this.fits(this.place, s) && !Object.values(S.spots).includes(s));
    if (!v || !e) return;
    for (const b of e.children) { const p = pos(b.dataset.s), q = this.G.toScreen(p.x, p.y + 3.4, Z), z = STEP * q.k * .92; b.style.cssText = `left:${q.x}px;top:${q.y}px;width:${z}px;height:${z * .9}px`; }
  }
  // ---- docking
  dock(k) {
    const G = this.G, s = G.sub, b = SITES[k]; s.docked = k; S.at = k; this.wait = 0; this.place = this.sel = null; sfx.dock(); G.life.calm();
    const film = Object.keys(S.film).length, list = (o) => Object.entries(o).filter((e) => e[1]).map(([q, n]) => `${n} ${MATS[q].name.toLowerCase()}`).join(', ');
    const got = list(S.carry), dr = list(S.flown || {}); give(S.mats, S.carry); S.carry = {}; S.flown = {}; if (S.out) S.trips++; S.out = false;
    for (const id in S.film) if (!S.photos[id] || S.film[id].stars > S.photos[id].stars) S.photos[id] = S.film[id]; S.film = {};
    this.report = got || dr || film ? `<b>Back from expedition ${S.trips}</b>${got ? `You brought ${got}.` : ''}${dr ? ` Your drones brought ${dr}.` : ''}${film ? ` ${film} ${film > 1 ? 'photos' : 'photo'} saved.` : ''}` : '';
    s.fill(); S.kits = Math.max(S.kits, 1); if (!save()) G.say('Your browser does not let me save the game', 1);
    if (S.photos.angler && !S.won) { S.won = true; save(); setTimeout(() => G.win(), 1500); return; }
    this.wait = .85;
  }
  hold(dt) { const s = this.G.sub, b = SITES[s.docked]; if (this.wait > 0 && (this.wait -= dt) <= 0) this.G.fade(() => { if (s.docked) this.G.inside.enter(s.docked); }); s.x += (b.x - 1.2 * s.face - s.x) * Math.min(1, dt * 3); s.y += (b.y + 2.9 - s.y) * Math.min(1, dt * 3); s.vx = s.vy = 0; s.aim *= 1 - dt * 3; if (s.face < 0) s.aim = Math.PI; }
  leave() { const s = this.G.sub; $('#menu').hidden = true; this.place = this.sel = null; if (!s.docked) return; this.G.inside.exit(); s.docked = null; s.vy = 5; S.out = true; if (S.fed) { S.fed = false; s.o2 += 30; } sfx.dock(); save(); }
  // Esc: first out of placing, then out of the menu
  back() { if (this.viewing && (this.place || this.sel)) { this.place = this.sel = null; this.open('build'); } else this.close(); }
  chips(cost) { return Object.entries(cost).map(([k, n]) => `<span class="chip ${(S.mats[k] || 0) >= n ? '' : 'miss'}"><i style="background:${MATS[k].color}"></i>${MATS[k].name} ${Math.min(S.mats[k] || 0, 99)}/${n}</span>`).join(''); }
  card(name, text, cost, id, lock, done, word = 'Build') {
    const track = cost && !lock && !canPay(cost) && /^[pg]:/.test(id), on = S.want === id;
    return `<div class="card ${done ? 'done' : ''}"><div><b>${name}</b><p>${text}</p>${done || !cost ? '' : `<div class="chips">${this.chips(cost)}</div>`}${lock ? `<p class="lock">${lock}</p>` : ''}</div>${done ? '<em>Built</em>' : !cost ? '' : track ? `<button class="want ${on ? 'on' : ''}" data-want="${id}">${on ? 'Your goal' : 'Set as goal'}</button>` : `<button data-buy="${id}" ${lock || !canPay(cost) ? 'disabled' : ''}>${word}</button>`}</div>`;
  }
  // why a building cannot be upgraded yet
  lock(k) { const l = lvl(k); return l && baseLevel() < l + 1 ? `Needs base level ${l + 1}` : ''; }
  buildHTML() {
    const L = baseLevel(), st = STAGES[Math.min(L, STAGES.length) - 1], pc = Math.round(progress() * 100);
    if (this.place) return `<h2>Choose a spot</h2><p class="hint">Tap a glowing ring to put the ${PARTS[this.place].name.toLowerCase()} there. You can build on top of other buildings.</p><button data-act="cancel">Cancel</button>`;
    if (this.sel) { const k = this.sel, p = PARTS[k], l = lvl(k), nx = p.cost[l]; return `<h2>${p.name}</h2><p class="hint">Level ${l} of ${p.cost.length}. ${p.text(l)}</p>${nx ? this.card(`Upgrade to level ${l + 1}`, p.text(l + 1), nx, 'p:' + k, this.lock(k), false, 'Upgrade') : ''}<div class="row"><button data-act="move">Move</button><button data-act="cancel">Back</button></div>`; }
    let h = `${this.report ? `<p class="report">${this.report}</p>` : ''}<h2>${L > STAGES.length ? 'Your base is complete' : `Base level ${L}: ${st.name}`}</h2><div class="prog"><i style="width:${pc}%"></i></div>`;
    if (L <= STAGES.length) h += st.parts.filter((k) => !lvl(k)).map((k) => this.card(PARTS[k].name, PARTS[k].text(1), PARTS[k].cost[0], 'p:' + k)).join('');
    if (Object.keys(S.parts).length) h += `<p class="hint">${L > STAGES.length && pc === 100 ? 'Every building has its highest level. Tap one to move it.' : 'Tap a building to upgrade or move it. A green arrow means you can pay for the upgrade.'}</p>`;
    if (!S.outpost && L > 2) h += `<p class="hint">You can also build an outpost in the Midnight Hollow, at the glowing ring: ${Object.entries(OUTPOST_COST).map(([k, n]) => n + ' ' + MATS[k].name.toLowerCase()).join(', ')}.</p>`;
    return h;
  }
  gearHTML() {
    if (!lvl('workshop')) return '<p class="hint">Build the workshop first. Then you can improve your submarine here.</p>';
    let h = '';
    for (const [k, g] of Object.entries(GEAR)) { const l = S.gear[k], nx = g.levels[l + 1], need = g.scan?.[l], lock = lvl('workshop') < l + 1 ? `Needs workshop level ${l + 1}` : need && !S.scans[need] ? `Scan first: ${CREATURES[need].name}` : ''; h += nx === undefined ? this.card(`${g.name} ${l + 1}`, `${g.levels[l]} ${g.unit}. Highest level.`, null, '', '', true).replace('Built', 'Max') : this.card(`${g.name} ${l + 2}`, `${g.levels[l]} → ${nx} ${g.unit}`, g.cost[l], 'g:' + k, lock); }
    return h + this.card('Repair kit', `Repairs 50 hull anywhere (H). You have ${S.kits} of 3.`, KIT_COST, 'kit', S.kits >= 3 ? 'You cannot carry more' : '');
  }
  techHTML() {
    let h = '';
    for (const [k, g] of Object.entries(TECH)) h += this.card(g.name, g.text, g.cost, 't:' + k, S.tech[k] ? '' : lvl('lab') < g.lab ? (g.lab > 1 ? `Needs laboratory level ${g.lab}` : 'Needs the laboratory') : g.scan && !S.scans[g.scan] ? `Scan first: ${CREATURES[g.scan].name}` : '', S.tech[k]);
    return h;
  }
  open(tab) {
    const m = $('#menu'), G = this.G, dk = G.sub.docked, same = this.tab === tab && !m.hidden; this.tab = tab; m.hidden = false; const top = same && !this.place && !this.sel ? m.querySelector('.body')?.scrollTop || 0 : 0, own = tab === 'build';
    const T = [...(dk === 'home' ? [['build', 'Base']] : []), ...(dk ? [['gear', 'Submarine']] : []), ...(dk && lvl('lab') ? [['tech', 'Research']] : []), ['book', 'Book'], ['map', 'Map']];
    const h = own ? this.buildHTML() : tab === 'gear' ? this.gearHTML() : tab === 'tech' ? this.techHTML() : tab === 'book' ? G.hud.bookHTML() : '<canvas id="mapcv" width="772" height="628"></canvas>';
    let sp = ''; if (own) for (const s of SLOTS) { const k = Object.keys(S.spots).find((q) => S.spots[q] === s); if (this.place ? this.fits(this.place, s) : k) sp += `<button data-s="${s}" class="${this.place ? 'free' : k === this.sel ? 'sel' : ''}" aria-label="${k ? PARTS[k].name : 'Free building spot'}">${this.place ? (k ? 'Swap' : '+') : `<span>${PARTS[k].name}</span>${PARTS[k].cost[lvl(k)] && !this.lock(k) && canPay(PARTS[k].cost[lvl(k)]) ? '<u>▲</u>' : ''}`}</button>`; }
    m.className = own ? 'side' : '';
    m.innerHTML = `${own ? `<div id="spots">${sp}</div>` : ''}<div class="panel"><header><nav>${T.map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav>${S.parts.light && S.outpost && dk ? `<button class="go" data-act="travel">To the ${dk === 'home' ? 'outpost' : 'base'}</button>` : ''}${dk ? '<button class="go main" data-act="leave">Dive</button>' : ''}<button class="x" data-act="close" aria-label="Close">✕</button></header>
      ${own || tab === 'gear' || tab === 'tech' ? `<div class="stock">${Object.entries(MATS).filter(([k]) => S.mats[k] !== undefined).map(([k, q]) => `<span class="chip"><i style="background:${q.color}"></i>${q.name} <b>${S.mats[k] || 0}</b></span>`).join('') || 'Your storage is empty. Bring materials from an expedition.'}</div>` : ''}<div class="body ${tab}">${h}</div></div>`;
    if (tab === 'map') G.hud.drawMap(m.querySelector('#mapcv')); m.querySelector('.body').scrollTop = top; this.spots();
    const on = (q, f) => m.querySelectorAll(`[data-${q}]`).forEach((b) => (b.onclick = () => f(b.dataset[q])));
    on('tab', (t) => { sfx.ui(); this.place = this.sel = null; this.open(t); });
    on('buy', (id) => { if (id[0] === 'p' && !lvl(id.slice(2))) { this.place = id.slice(2); sfx.ui(); this.open('build'); } else this.buy(id); });
    on('want', (id) => { S.want = S.want === id ? null : id; sfx.ui(); save(); this.open(tab); });
    on('s', (s) => this.tap(s));
    on('act', (a) => { if (a === 'travel') this.travel(); else if (a === 'leave') this.dive(); else if (a === 'close') { sfx.ui(); this.close(); } else { if (a === 'move') { this.place = this.sel; this.sel = null; } else this.place = this.sel = null; sfx.ui(); this.open('build'); } });
  }
  tap(s) {
    const k = Object.keys(S.spots).find((q) => S.spots[q] === s);
    if (!this.place) { this.sel = this.sel === k ? null : k; sfx.ui(); this.open('build'); return; }
    const p = this.place; if (!this.fits(p, s)) { sfx.no(); return; } this.place = null;
    if (!lvl(p)) { this.buy('p:' + p, s); return; }
    if (k) S.spots[k] = S.spots[p]; S.spots[p] = s; sfx.build(); this.refresh(); this.G.inside.build(); save(); this.open('build');
  }
  close() { $('#menu').hidden = true; this.place = this.sel = null; }
  dive() { if (this.G.busy) return; this.close(); sfx.hatch(); this.G.fade(() => { this.leave(); this.G.jump(); }); }
  travel() { const k = this.G.sub.docked === 'home' ? 'outpost' : 'home'; $('#menu').hidden = true; this.G.fade(() => { this.G.inside.exit(); this.G.sub.place(SITES[k].x, SITES[k].y + 2.9); this.G.jump(); this.dock(k); }); }
  buy(id, slot) {
    const [a, k] = id.split(':'), cost = a === 'p' ? PARTS[k].cost[lvl(k)] : a === 'g' ? GEAR[k].cost[S.gear[k]] : a === 't' ? TECH[k].cost : KIT_COST, L = baseLevel();
    if (!cost || !canPay(cost) || (a === 'p' && this.lock(k))) { sfx.no(); return; }
    if (a === 'p' && !lvl(k)) { slot ||= [PARTS[k].slot, ...SLOTS].find((s) => this.fits(k, s)); if (!slot) { sfx.no(); return; } S.spots[k] = slot; }
    pay(cost); if (a === 'p') S.parts[k] = lvl(k) + 1; else if (a === 'g') S.gear[k]++; else if (a === 't') S.tech[k] = 1; else S.kits++;
    if (S.want === id) S.want = null; this.report = ''; sfx.build(); this.G.sub.fill(); this.refresh(); this.G.inside?.build(); save(); this.open(this.tab); const n = baseLevel();
    if (n > L) { sfx.scanned(); if (n > STAGES.length) { S.built = true; save(); this.G.finish(); } else this.G.say(`Base level ${n}: ${STAGES[n - 1].name}. New buildings are ready`); }
  }
  // carry + storage both count for the outpost
  buildOutpost() {
    const have = {}; give(have, S.mats); give(have, S.carry);
    if (!Object.entries(OUTPOST_COST).every(([k, n]) => (have[k] || 0) >= n)) { sfx.no(); this.G.say('The outpost needs ' + Object.entries(OUTPOST_COST).map(([k, n]) => `${n} ${MATS[k].name.toLowerCase()} (${have[k] || 0})`).join(', ')); return; }
    for (const [k, n] of Object.entries(OUTPOST_COST)) { const c = Math.min(n, S.carry[k] || 0); if (c) S.carry[k] -= c; if (n - c) S.mats[k] -= n - c; } S.outpost = true; this.refresh(); sfx.build(); save(); this.G.say('Outpost built. You can dock here now.');
  }
}
