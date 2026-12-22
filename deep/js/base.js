// The base and the outpost in the world, and the menu you get when you dock.
import * as THREE from 'three';
import { HOME, OUTPOST } from './map.js';
import { MATS, PARTS, OUTPOST_COST, GEAR, TECH, KIT_COST, CREATURES } from './data.js';
import { S, stat, canPay, pay, give, save, sum } from './state.js';
import { model } from './assets.js';
import { mat } from './water.js';
import { sfx } from './audio.js';

const STEP = 6.3, Z = -4.6, $ = (q) => document.querySelector(q);
export const SITES = { home: HOME, outpost: OUTPOST };
export class Base {
  constructor(scene, G) {
    this.scene = scene; this.G = G; this.o = {}; this.tubes = []; this.anim = []; this.fishes = [];
    this.lights = [new THREE.PointLight('#ffc98a', 0, 34, 1.2), new THREE.PointLight('#8ae8ff', 0, 30, 1.2)]; this.lights.forEach((l) => scene.add(l));
    this.refresh(true);
  }
  put(key, name, x, y, z = Z, own = false) { if (this.o[key]) return this.o[key]; const m = model(name, {}, own); m.position.set(x, y - .1, z); this.scene.add(m); this.o[key] = m; return m; }
  refresh(first) {
    this.put('dock', 'dock', HOME.x, HOME.y);
    for (const k in PARTS) {
      const x = HOME.x + PARTS[k].slot * STEP, sk = 'spot_' + k;
      if (S.parts[k]) { if (this.o[sk]) { this.scene.remove(this.o[sk]); delete this.o[sk]; } if (!this.o[k]) { const m = this.put(k, k, x, HOME.y); if (!first) this.anim.push([m, 0]); if (k === 'aquarium') this.fill(m); } } else this.put(sk, 'spot', x, HOME.y);
    }
    this.tubes.forEach((t) => this.scene.remove(t)); this.tubes = [];
    for (const s of [-1, 1]) { let far = 0; for (const k in PARTS) if (S.parts[k] && Math.sign(PARTS[k].slot) === s) far = Math.max(far, Math.abs(PARTS[k].slot)); const n = far * 2; for (let i = 0; i < n; i++) { const t = model('tube'); t.position.set(HOME.x + s * (1.55 + i * 3.15), HOME.y - .1, Z - .1); t.scale.set(1.05, 1, 1); this.scene.add(t); this.tubes.push(t); } }
    if (S.outpost) { if (this.o.spot_out) { this.scene.remove(this.o.spot_out); delete this.o.spot_out; } if (!this.o.out) { const m = this.put('out', 'dock', OUTPOST.x, OUTPOST.y); if (!first) this.anim.push([m, 0]); this.put('out2', 'light', OUTPOST.x + 5.4, OUTPOST.y); } } else this.put('spot_out', 'spot', OUTPOST.x, OUTPOST.y);
  }
  fill(m) {
    for (const id of ['fusilier', 'jelly', 'nautilus', 'dumbo', 'glowsquid', 'viper']) for (let i = 0; i < (id === 'fusilier' ? 3 : 1); i++) { const f = model(id, { move: id === 'jelly' ? 'pulse' : 'swim', amp: .25, spd: 5, wav: 2 }, true); f.scale.setScalar(id === 'fusilier' ? .35 : .3); f.rotation.order = 'YXZ'; m.add(f); this.fishes.push([f, id, Math.random() * 6]); }
  }
  // the dock you are close to
  near(s) { for (const k in SITES) { if (k === 'outpost' && !S.outpost) continue; const b = SITES[k]; if (Math.hypot(s.x - b.x, s.y - b.y - 2.6) < 5.6) return k; } return null; }
  nearSite(s) { return !S.outpost && Math.hypot(s.x - OUTPOST.x, s.y - OUTPOST.y - 2.5) < 7; }
  update(dt, t) {
    for (const a of this.anim) { a[1] = Math.min(1, a[1] + dt * 1.3); const k = 1 - Math.pow(1 - a[1], 3); a[0].scale.set(k, k * (1 + Math.sin(a[1] * 9) * .08 * (1 - a[1])), k); } this.anim = this.anim.filter((a) => a[1] < 1);
    for (const [f, id, p] of this.fishes) { f.visible = !!S.scans[id]; const a = t * .5 + p; f.position.set(Math.cos(a) * 1.8, 2.6 + Math.sin(a * 1.7) * .6, Math.sin(a) * .5); f.rotation.y = -Math.sin(a) > 0 ? -1.57 : 1.57; if (id === 'jelly') f.rotation.y = 0; }
    const s = this.G.sub, o = S.outpost && s.y < -120 ? OUTPOST : HOME; this.lights[0].position.set(o.x - 3, o.y + 4, 1.5); this.lights[1].position.set(o.x + (S.parts.light ? 17 : 6), o.y + 5, 1); let k = Math.min(1, Math.max(.35, -s.y / 60)); if (o === OUTPOST) k = .55; this.lights[0].intensity = 40 * k; this.lights[1].intensity = (S.parts.light || o === OUTPOST ? 46 : 12) * k;
  }
  // ---- docking
  dock(k) {
    const G = this.G, s = G.sub, b = SITES[k]; s.docked = k; S.at = k; this.wait = 0; sfx.dock(); G.life.calm();
    const got = sum(S.carry), film = Object.keys(S.film).length;
    give(S.mats, S.carry); S.carry = {}; S.trips++;
    for (const id in S.film) if (!S.photos[id] || S.film[id].stars > S.photos[id].stars) S.photos[id] = S.film[id]; S.film = {};
    s.fill(); S.kits = Math.max(S.kits, 1); if (got || film) G.say(`${got ? got + (got > 1 ? ' pieces' : ' piece') + ' stored' : ''}${got && film ? ', ' : ''}${film ? film + (film > 1 ? ' photos saved' : ' photo saved') : ''}`); if (!save()) G.say('Your browser does not let me save the game', 1);
    if (S.photos.angler && !S.won) { S.won = true; save(); setTimeout(() => G.win(), 1500); return; }
    this.wait = .85;
  }
  hold(dt) { const s = this.G.sub, b = SITES[s.docked]; if (this.wait > 0 && (this.wait -= dt) <= 0) this.open('build'); s.x += (b.x - 1.2 * s.face - s.x) * Math.min(1, dt * 3); s.y += (b.y + 2.2 - s.y) * Math.min(1, dt * 3); s.vx = s.vy = 0; s.aim *= 1 - dt * 3; if (s.face < 0) s.aim = Math.PI; }
  leave() { const s = this.G.sub; $('#menu').hidden = true; if (!s.docked) return; s.docked = null; s.vy = 5; sfx.dock(); save(); }
  chips(cost) { return Object.entries(cost).map(([k, n]) => `<span class="chip ${(S.mats[k] || 0) >= n ? '' : 'miss'}"><i style="background:${MATS[k].color}"></i>${MATS[k].name} ${Math.min(S.mats[k] || 0, 99)}/${n}</span>`).join(''); }
  card(name, text, cost, id, lock, done) { return `<div class="card ${done ? 'done' : ''}"><div><b>${name}</b><p>${text}</p>${done || !cost ? '' : `<div class="chips">${this.chips(cost)}</div>`}${lock ? `<p class="lock">${lock}</p>` : ''}</div>${done ? '<em>Built</em>' : cost ? `<button data-buy="${id}" ${lock || !canPay(cost) ? 'disabled' : ''}>Build</button>` : ''}</div>`; }
  open(tab) {
    const m = $('#menu'), G = this.G; this.tab = tab; m.hidden = false; const top = m.querySelector('.body')?.scrollTop || 0;
    const T = [['build', 'Base'], ['gear', 'Submarine'], ['book', 'Creature book'], ['map', 'Map']];
    let h = '';
    if (tab === 'build') {
      h = Object.entries(PARTS).sort((a, b) => !!S.parts[a[0]] - !!S.parts[b[0]]).map(([k, p]) => this.card(p.name, p.text, p.cost, 'p:' + k, '', S.parts[k])).join('');
      if (!S.outpost) h += `<p class="hint">You can build a second base deep down in the Midnight Hollow. Look for the glowing ring (${Object.entries(OUTPOST_COST).map(([k, n]) => n + ' ' + MATS[k].name.toLowerCase()).join(', ')} in your cargo or storage).</p>`;
    } else if (tab === 'gear') {
      if (!S.parts.workshop) h = '<p class="hint">Build the workshop first. It costs 4 scrap metal and 2 copper, both lie around on the reef.</p>';
      else {
        for (const [k, g] of Object.entries(GEAR)) { const l = S.gear[k], nx = g.levels[l + 1], need = g.scan?.[l], lock = need && !S.scans[need] ? `Scan first: ${CREATURES[need].name}` : ''; h += nx === undefined ? this.card(`${g.name} ${l + 1}`, `${g.levels[l]} ${g.unit}. Highest level.`, null, '', '', true).replace('Built', 'Max') : this.card(`${g.name} ${l + 2}`, `${g.levels[l]} → ${nx} ${g.unit}`, g.cost[l], 'g:' + k, lock); }
        for (const [k, g] of Object.entries(TECH)) h += this.card(g.name, g.text, g.cost, 't:' + k, S.tech[k] ? '' : !S.parts.lab ? 'Needs the laboratory' : g.scan && !S.scans[g.scan] ? `Scan first: ${CREATURES[g.scan].name}` : '', S.tech[k]);
        h += this.card('Repair kit', `Repairs 50 hull anywhere (H). You have ${S.kits} of 3.`, KIT_COST, 'kit', S.kits >= 3 ? 'You cannot carry more' : '');
      }
    } else if (tab === 'book') h = G.hud.bookHTML(); else h = '<canvas id="mapcv" width="772" height="628"></canvas>';
    m.innerHTML = `<div class="panel"><header><nav>${T.map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav>${S.parts.light && S.outpost && G.sub.docked ? `<button class="go" data-act="travel">Travel to ${G.sub.docked === 'home' ? 'outpost' : 'base'}</button>` : ''}<button class="go main" data-act="leave">${G.sub.docked ? 'Dive' : 'Close'}</button></header>
      ${tab === 'build' || tab === 'gear' ? `<div class="stock">${Object.entries(MATS).map(([k, q]) => `<span class="chip"><i style="background:${q.color}"></i>${q.name} <b>${S.mats[k] || 0}</b></span>`).join('')}</div>` : ''}<div class="body ${tab}">${h}</div></div>`;
    if (tab === 'map') G.hud.drawMap(m.querySelector('#mapcv')); m.querySelector('.body').scrollTop = top;
    m.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { sfx.ui(); this.open(b.dataset.tab); m.querySelector('.body').scrollTop = 0; }));
    m.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => this.buy(b.dataset.buy)));
    m.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => (b.dataset.act === 'travel' ? this.travel() : this.close())));
  }
  close() { $('#menu').hidden = true; if (this.G.sub.docked) this.leave(); }
  travel() { const k = this.G.sub.docked === 'home' ? 'outpost' : 'home'; $('#menu').hidden = true; this.G.fade(() => { this.G.sub.place(SITES[k].x, SITES[k].y + 2.2); this.G.jump(); this.dock(k); }); }
  buy(id) {
    const [a, k] = id.split(':'), cost = a === 'p' ? PARTS[k].cost : a === 'g' ? GEAR[k].cost[S.gear[k]] : a === 't' ? TECH[k].cost : KIT_COST;
    if (!canPay(cost)) { sfx.no(); return; } pay(cost); if (a === 'p') S.parts[k] = 1; else if (a === 'g') S.gear[k]++; else if (a === 't') S.tech[k] = 1; else S.kits++;
    sfx.build(); this.G.sub.fill(); this.refresh(); save(); this.open(this.tab);
  }
  // carry + storage both count for the outpost
  buildOutpost() {
    const have = {}; give(have, S.mats); give(have, S.carry);
    if (!Object.entries(OUTPOST_COST).every(([k, n]) => (have[k] || 0) >= n)) { sfx.no(); this.G.say('The outpost needs ' + Object.entries(OUTPOST_COST).map(([k, n]) => `${n} ${MATS[k].name.toLowerCase()} (${have[k] || 0})`).join(', ')); return; }
    for (const [k, n] of Object.entries(OUTPOST_COST)) { const c = Math.min(n, S.carry[k] || 0); if (c) S.carry[k] -= c; if (n - c) S.mats[k] -= n - c; } S.outpost = true; this.refresh(); sfx.build(); save(); this.G.say('Outpost built. You can dock here now.');
  }
}
