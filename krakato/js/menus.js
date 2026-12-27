// All pages of the sketchbook. Every page is a list of rows of real buttons: arrow keys or WASD move, Enter or Space chooses, Esc goes back. The mouse and Tab work too.
import { FIGHTERS, LEVEL, WHO } from './data.js';
import { COL, arrow, box, dashes, disc, drawLogo, frame, key, marks, mask, swash, tape, underline } from './art.js';
import { PLACES, fetchPlace } from './stage.js';
import { S, foe, others, save } from './state.js';
import { mixer, mute, muted } from './audio.js'; import { sfx } from './sounds.js';
import { dev } from './boxes.js';
const item = (id, text, o = {}) => `<button class="item ${o.cls || ''}" data-id="${id}">${swash(o.c || COL.yellow, o.seed || 3, { dry: .8 })}${dashes()}${dashes()}<b>${text}</b>${o.box ? box(o.seed) : ''}</button>`;
// in practice, everywhere else only for developers, see boxes.js
const boxText = () => (S.boxes ? 'Hide hitboxes' : 'Show hitboxes'), boxItem = (train) => (dev || train ? item('boxes', boxText(), { seed: 10 }) : ''), boxRow = (train) => (dev || train ? [['boxes']] : []);
const back = (t = 'Back') => `<button class="back" data-id="back">${key('Esc')} ${t}</button>`;
const special = (w, i) => { const [n, t] = WHO[w].special[i]; return `<b>${n}</b><p>${t}</p>`; };
// what stands next to the fighters: on the first page, and under the names
const NOTE = { quibbo: 'all legs,<br>no patience', glubbok: 'do not shake<br>his hand', rukko: 'slept 300 years,<br>still grumpy' }, ROLE = { quibbo: 'Frog: light and quick', glubbok: 'Slime: a bit of both', rukko: 'Golem: slow, hits hard' }, SPOT = { quibbo: ['#f0cf96', '#fae7c6'], glubbok: ['#cfdca2', '#e2ebc8'], rukko: ['#ecc3cf', '#f8dfe6'] };
const face = (w, s = 'ok') => `<span class="face">${disc(SPOT[w][1])}<img src="img/${w}-${s}.webp" alt=""></span>`;
const HOW = ['Stands', 'Blocks', 'Crouches', 'Jumps'];
export const DUMMY = ['stand', 'block', 'crouch', 'jump'];
const K = (...a) => a.map((t) => key(t)).join('');
const BASIC = `<h3>Moves</h3><div>${K('A', 'D')}</div><span><b>Walk</b>Twice quickly: dash</span><div>${K('W', 'S')}</div><span><b>Jump, crouch</b></span><div>${K('Back')}</div><span><b>Block</b>Walk away from the enemy. Crouch against low kicks</span><h3>Attacks</h3><div>${K('U', 'I', 'O')}</div><span><b>Punch</b>Light, medium, heavy</span><div>${K('J', 'K', 'L')}</div><span><b>Kick</b>Light, medium, heavy</span><div>${K('U')}+${K('J')}</div><span><b>Throw</b>Beats blocking</span>`;
const SPECIAL = (w) => `<div>${key('Space', 1)}</div><span><b>${WHO[w].special[0][0]}</b>${WHO[w].special[0][1]}</span><div>${K('S')}+${key('Space', 1)}</div><span><b>${WHO[w].special[1][0]}</b>${WHO[w].special[1][1]}</span><div>${key('E')}</div><span><b>${WHO[w].super[0]}</b>${WHO[w].super[1]}</span>`;
export const moveList = (w) => `<div class="moves">${BASIC}<h3>${WHO[w].name}</h3>${SPECIAL(w)}</div>`;
const volume = () => `<div class="vol">${[['music', 'Music'], ['sfx', 'Fight sounds'], ['crowd', 'Crowd']].map(([k, t]) => `<label for="v-${k}">${t}</label><input type="range" id="v-${k}" data-vol="${k}" min="0" max="100" step="5" value="${Math.round(S.opt[k] * 100)}" style="--v:${S.opt[k] * 100}%">`).join('')}</div>`;

export class Menus {
  // app: { play(o), scene(name), pick(i), resume(), leave(), again(), wipe(fn) }
  constructor(root, app) {
    this.o = root; this.app = app; this.rows = []; this.at = [0, 0]; this.stack = []; this.name = ''; this.busy = 0; this.sel = {}; document.documentElement.style.setProperty('--mask', mask);
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b || performance.now() - this.busy < 260) return; this.focus(b, true); this.press(b); });
    root.addEventListener('pointermove', (e) => { if (!e.movementX && !e.movementY) return; const b = e.target.closest('[data-id]'); if (b) this.focus(b); }); root.addEventListener('focusin', (e) => { const b = e.target.closest('[data-id], [data-vol]'); if (b) this.focus(b, true); });
    root.addEventListener('input', (e) => { const k = e.target.dataset.vol; if (!k) return; S.opt[k] = e.target.value / 100; e.target.style.setProperty('--v', e.target.value + '%'); save(); mixer(); if (k === 'sfx') sfx.hit(1); else sfx.tick(); });
    addEventListener('resize', () => this.logo());
  }
  logo() { const c = this.o.querySelector('.logo canvas'); if (c) drawLogo(c, c.clientWidth || 600, 'full'); }
  // builds a page. rows: list of lists of data-id; start: where the brush is
  page(name, html, rows, start) { this.name = name; this.still = name === 'phone' || name === 'watch'; this.stack = []; this.o.innerHTML = `<section class="screen" id="${name}">${html}</section>`; this.root = this.o.firstChild; this.setRows(rows, start); this.logo(); }
  setRows(rows, start) { this.rows = rows.map((r) => r.map((id) => this.root.querySelector(`[data-id="${id}"], [data-vol="${id}"]`))); this.el = null; const s = start && this.rows.flat().find((e) => (e.dataset.id || e.dataset.vol) === start); this.focus(s || this.rows[0][0], false, true); }
  focus(b, own, quiet) {
    // with a finger there is nothing to walk over: the brush stays where it is
    if (this.still) { this.el = b; return; }
    const y = this.rows.findIndex((r) => r.includes(b)); if (y < 0 || b === this.el) return; this.at = [y, this.rows[y].indexOf(b)]; this.el?.classList.remove('on'); this.el?.previousElementSibling?.classList?.remove?.('on'); this.el = b; b.classList.add('on'); if (b.dataset.vol) b.previousElementSibling.classList.add('on'); this.chosen(b); if (!own) b.focus({ preventScroll: true }); if (!quiet) sfx.move();
  }
  // moving over a fighter only colours him in. The check mark comes with a click or Enter, and then it stays, whatever the brush does. sel: what has a check mark on this visit
  chosen(b) { const id = b.dataset.id; if (this.name !== 'select' || !FIGHTERS.includes(id)) return; for (const p of this.root.querySelectorAll('.pick')) p.classList.toggle('on', p === b); this.app.pick(FIGHTERS.indexOf(id)); }
  marks() {
    const q = this.sel, C = this.name === 'phone' ? ['p:' + S.place] : [q.who, q.p && 'p:' + q.p, q.f && 'f:' + q.f, q.l != null && 'l:' + q.l, S.adapt && 'adapt']; for (const b of this.root.querySelectorAll('.pick, .card, .levels .item, [data-id=adapt]')) { const on = C.includes(b.dataset.id); b.classList.toggle('set', on); if (this.name === 'phone') b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    const n = this.need(), t = this.root.querySelector('.need'); if (t) t.textContent = n ? n[1] : ''; this.root.querySelector('.start')?.classList.toggle('ready', !n);
  }
  // what still has no check mark: its row, and what to say
  need() { const q = this.sel; return !q.p ? [0, 'Choose an arena'] : !q.f ? [1, 'Choose your enemy'] : q.l == null ? [2, this.train ? 'What should the enemy do?' : 'Choose how strong'] : null; }
  key(code, e) {
    if (!this.root || !this.o.firstChild) return; const go = { ArrowUp: [-1, 0], KeyW: [-1, 0], ArrowDown: [1, 0], KeyS: [1, 0], ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1] }[code];
    if (go) { e?.preventDefault(); const vol = this.el?.dataset.vol; if (go[1] && vol) { this.el.value = +this.el.value + go[1] * 5; this.el.dispatchEvent(new Event('input', { bubbles: true })); return; } let [y, x] = this.at; if (go[0]) { y = (y + go[0] + this.rows.length) % this.rows.length; const old = this.rows[y].find((b) => b.classList.contains('set')); x = old ? this.rows[y].indexOf(old) : Math.min(x, this.rows[y].length - 1); } else x = Math.max(0, Math.min(this.rows[y].length - 1, x + go[1])); this.focus(this.rows[y][x]); return; }
    if (['Enter', 'NumpadEnter', 'Space', 'KeyU', 'KeyJ'].includes(code)) { e?.preventDefault(); if (this.el && !this.el.dataset.vol) { this.busy = performance.now(); this.press(this.el); } return; } if (code === 'Escape' || code === 'Backspace') { e?.preventDefault(); this.back(); }
  }
  // goes to the chosen button of another row
  down(y) { this.focus(this.rows[y].find((q) => q.classList.contains('set')) || this.rows[y][0], false, true); }
  back() { if (this.stack.length) return this.close(); const f = { select: () => this.title(), place: () => this.select(this.train, false, true), result: () => this.title() }[this.name]; if (f) { sfx.back(); this.app.wipe(f); } }
  press(b) {
    const id = b.dataset.id, A = this.app, W = (f) => { sfx.pick(); A.wipe(f); }; if (A.wiping) return; if (id === 'back') return this.back();
    if (id === 'fight') return W(() => this.select(false)); if (id === 'train') return W(() => this.select(true)); if (id === 'learn') return W(() => this.select(false, true)); if (id === 'help') { sfx.pick(); return this.help(); } if (id === 'sound') { sfx.pick(); return this.sound(); }
    if (id === 'boxes') { sfx.pick(); return A.boxes(); } if (this.still) return this.tap(id, b); if (id === 'adapt') { S.adapt = !S.adapt; save(); sfx.pick(); return this.marks(); } if (FIGHTERS.includes(id)) { this.sel.who = S.who = id; if (this.sel.f === id) this.sel.f = null; this.marks(); save(); A.shown?.(id); if (this.learn) { sfx.start(); return A.play({ learn: true }); } return W(() => this.place()); }
    const v = id.slice(2), keys = performance.now() - this.busy < 260, next = (y) => { this.marks(); if (keys) this.down(y); };        // with the keyboard the brush goes on to the next row by itself
    if (id.startsWith('p:')) { this.sel.p = S.place = v; sfx.place(v === 'temple'); return next(1); } if (id.startsWith('f:')) { this.sel.f = S.foe = v; sfx.greet(FIGHTERS.indexOf(v)); return next(2); }
    if (id.startsWith('l:')) { this.sel.l = +v; if (this.train) this.how = +v; else S.level = +v; sfx.level(+v); this.marks(); if (keys) this.focus(this.rows[2].at(-1), false, true); return; }
    if (id === 'go') { const n = this.need(); if (n) { sfx.back(); const r = this.rows[n[0]].filter((q) => q !== b); this.focus(r[0], false, true); for (const q of r) { q.classList.remove('ask'); void q.offsetWidth; q.classList.add('ask'); } return; } save(); sfx.start(); return A.play({ train: this.train, how: this.how }); }
    if (id === 'again') { sfx.start(); return A.again(); } if (id === 'other') return W(() => { A.leave(); this.select(this.train, this.learn); }); if (id === 'home') return W(() => { A.leave(); this.title(); }); if (id === 'resume') { sfx.back(); return A.resume(); }
  }
  // the pages on a phone: choose an arena, watch two bots
  tap(id, b) {
    const A = this.app, show = () => { save(); return A.play({ watch: true }); }; if (id === 'mute') { mute(!muted()); b.querySelector('b').textContent = this.loud(); sfx.pick(); return; } id === 'watch' || id === 'again' ? sfx.start() : id === 'arena' || id.startsWith('p:') ? sfx.place(id === 'p:temple' || (id === 'arena' && S.place === 'ring')) : sfx.pick();
    if (id.startsWith('p:')) { S.place = id.slice(2); save(); this.marks(); fetchPlace(S.place).catch(() => {}); return; } if (id === 'watch' || id === 'again') return show(); if (id === 'arena') { S.place = S.place === 'ring' ? 'temple' : 'ring'; return show(); }
    if (id === 'halt') { const h = A.halt(); b.querySelector('b').textContent = h ? 'Go on' : 'Stop'; b.classList.toggle('on', h); return; } if (id === 'home') return A.wipe(() => { A.leave(); this.title(); });
  }
  boxes() { for (const b of this.o.querySelectorAll('[data-id=boxes] b')) b.textContent = boxText(); }
  loud() { return muted() ? 'Sound on' : 'Sound off'; }
  phone() {
    this.app.scene('phone'); const C = (id, i) => `<button class="card ${i ? 'r' : 'l'}" data-id="p:${id}">${frame(410, 300, { w: 7, seed: i + 4 })}<span class="pic"><img src="img/${id}-ink.webp" alt=""><img class="c" src="img/${id}.webp" alt=""></span>${box(i + 3)}<h2>${PLACES[id][0]}</h2></button>`;
    this.page('phone', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1><div class="show">${item('watch', 'Watch a fight', { cls: 'main on', seed: 4 })}<div class="cards">${C('ring', 0)}${C('temple', 1)}</div><p>To fight yourself, open this page on a PC with a keyboard.</p></div>`, [['watch'], ['p:ring', 'p:temple']]); this.marks();
  }
  watch() { this.page('watch', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1><div class="panel">${frame(400, 500, { w: 6, seed: 9 })}</div><div class="bar">${frame(900, 90, { w: 5, seed: 8, j: 4 })}${item('halt', 'Stop', { seed: 4 })}${item('arena', 'Other arena', { seed: 6 })}${item('mute', this.loud(), { seed: 8 })}${item('home', 'Menu', { seed: 12 })}${boxItem()}</div><p class="turn">Turn your phone for a bigger picture</p>`, [['halt', 'arena', 'mute', 'home'], ...boxRow()]); }
  // the bots are done: who has won, and the next fight
  watched(r) {
    const d = document.createElement('div'); d.className = 'won'; d.innerHTML = `${swash('#1a1613', 7, { dry: .35, w: 90 })}<h2 class="co" style="color:${COL[r.who]}">${WHO[r.who].name} wins!</h2><q>${r.say}</q>`; this.root.append(d);
    const b = this.root.querySelector('[data-id=halt]'); b.dataset.id = 'again'; b.classList.add('on'); b.querySelector('b').textContent = 'Next fight';
  }
  title() {
    if (this.app.phone) return this.phone();
    this.app.scene('title'); this.page('title', `<h1 class="logo"><canvas role="img" aria-label="Krakato"></canvas></h1>
<nav aria-label="Main menu">${item('fight', 'Fight', { cls: 'main', seed: 4 })}${item('learn', 'Tutorial', { seed: 6 })}${item('train', 'Practice', { seed: 7 })}${item('help', 'How to play', { seed: 9 })}${item('sound', 'Sound', { seed: 12 })}${boxItem()}</nav>
${this.app.pair.map((n, i) => `<p class="note n${i + 1}"><strong>${WHO[FIGHTERS[n]].name}</strong><br>${NOTE[FIGHTERS[n]]}${n === 2 ? '' : i ? arrow({ p: [[92, 4], [84, 22], [66, 40], [38, 48]], h1: [[52, 38], [43, 43], [36, 48]], h2: [[50, 57], [43, 53], [36, 48]] }) : arrow({ p: [[8, 4], [16, 22], [34, 40], [62, 48]], h1: [[48, 38], [57, 43], [64, 48]], h2: [[50, 57], [57, 53], [64, 48]] })}</p>`).join('')}`, [['fight'], ['learn'], ['train'], ['help'], ['sound'], ...boxRow()]);
  }
  // keep: back from the next page, so the check marks are still there
  select(train, learn, keep) {
    if (!keep) this.sel = {}; this.train = !!train; this.learn = !!learn; this.app.scene('select'); const P = (w, i) => { const q = WHO[w], s = q.stats, c = COL[w]; return `<button class="pick" style="--i:${i}" data-id="${w}" aria-label="${q.name}, ${ROLE[w]}. Speed ${s.speed}, power ${s.power}, reach ${s.reach} of 5">${box(i + 5)}<span class="info"><h2>${q.name}</h2><p class="who">${ROLE[w]}</p><span class="cols"><span>${['speed', 'power', 'reach'].map((k, n) => `<span class="stat"><span>${k[0].toUpperCase() + k.slice(1)}</span>${marks(s[k], c, n + i * 3 + 1)}</span>`).join('')}</span><span><span class="spec">${special(w, 0)}</span><span class="spec">${special(w, 1)}</span></span></span></span></button>`; };
    this.page('select', `<h2 class="head">${learn ? 'Who do you want to learn?' : 'Choose your fighter'}</h2>${FIGHTERS.map(P).join('')}<div class="foot">${back()}<span class="hint">${key('Enter', 1)} Choose</span></div>`, [FIGHTERS], S.who); this.marks();
  }
  place() {
    this.how ??= 0; this.app.scene('place'); const C = (id, i) => `<button class="card ${i ? 'r' : 'l'}" data-id="p:${id}">${frame(410, 270, { w: 4.5, seed: i + 4 })}${tape(i + 2)}${dashes()}<span class="pic"><img src="img/${id}-ink.webp" alt=""><img class="c" src="img/${id}.webp" alt=""></span>${box(i + 3)}<h2>${PLACES[id][0]}</h2><p>${PLACES[id][1]}</p></button>`;
    const L = this.train ? HOW : LEVEL; this.page('place', `<h2 class="head">${this.train ? 'Practice' : 'Choose the arena'}</h2>${C('ring', 0)}${C('temple', 1)}<div class="levels foes"><span>Against</span>${others().map((w, i) => item('f:' + w, WHO[w].name, { seed: i + 20, box: 1 }).replace('<b>', face(w) + '<b>')).join('')}</div><div class="levels${this.train ? ' four' : ''}"><span>${this.train ? 'Enemy' : 'Computer'}</span>${L.map((t, i) => item('l:' + i, t, { seed: i + 14, box: 1 })).join('')}</div><div class="start">${item('go', this.train ? 'Start' : 'Fight!', { cls: 'go', c: COL.yellow, seed: 5 })}<p class="need" role="status"></p></div><div class="foot">${back()}${this.train ? boxItem(true) : item('adapt', 'Adaptive enemy<small>learns how you fight</small>', { seed: 23, box: 1 })}</div>`, [['p:ring', 'p:temple'], others().map((w) => 'f:' + w), [...L.map((_, i) => 'l:' + i), 'go'], ...(this.train ? boxRow(true) : [['adapt']])], 'p:' + (this.sel.p || S.place)); this.marks();
  }
  // a sheet of paper on top of everything
  sheet(html, rows, start) { this.stack.push({ rows: this.rows, el: this.el, root: this.root, old: document.activeElement }); const d = document.createElement('div'); d.className = 'veil'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.innerHTML = `<div class="sheet">${frame(780, 480, { w: 5, seed: 6 })}${tape(7)}${html}</div>`; this.o.append(d); this.root = d; this.setRows(rows, start); }
  close() { const s = this.stack.pop(); if (!s) return; sfx.back(); const d = this.root; this.root = s.root; this.rows = s.rows; this.el = null; d.remove(); if (d.dataset.done) { this.o.innerHTML = ''; this.app.wipe(() => { this.app.leave(); this.title(); }); return; } if (d.dataset.pause) { this.o.innerHTML = ''; this.root = null; this.rows = []; this.app.resume(); return; } if (s.el) this.focus(s.el, false, true); }
  help() { this.sheet(`<h2>How to play</h2><div class="two">${BASIC.split('<h3>').slice(1).map((t) => `<div class="moves"><h3>${t}</div>`).join('')}</div><div class="three">${FIGHTERS.map((w, i) => `<div><div class="hero"><i>${swash(SPOT[w][0], 4 + i, { w: 84, dry: 1.4 })}</i>${face(w, 'win')}<h3>${WHO[w].name}</h3></div><div class="moves">${SPECIAL(w)}</div></div>`).join('')}</div><p class="tipp">Every hit fills the bar under your health, faster when you get hit. Full? Press E!</p><div class="end">${back('Close')}</div>`, [['back']]); this.root.firstChild.classList.add('wide'); }
  sound() { this.sheet(`<h2>Sound</h2><div class="one">${volume()}</div><div class="end">${back('Close')}</div>`, [['music'], ['sfx'], ['crowd'], ['back']]); this.root.firstChild.classList.add('small'); }
  pause(w, train) { this.o.innerHTML = ''; this.root = this.o; this.rows = []; this.el = null; this.stack = []; this.name = 'pause'; this.sheet(`<h2>Pause</h2><div class="cols"><div class="list">${item('resume', 'Continue', { seed: 4 })}${item('again', 'Start again', { seed: 6 })}${item('other', 'Other fighter', { seed: 8 })}${item('sound', 'Sound', { seed: 10 })}${boxItem(train)}${item('home', 'Main menu', { seed: 12 })}</div>${moveList(w)}</div>`, [['resume'], ['again'], ['other'], ['sound'], ...boxRow(train), ['home']]); this.root.dataset.pause = 1; }
  // the tutorial is over
  learned(w) { this.clear(); this.root = this.o; this.name = 'learned'; this.sheet(`<h2>You know it all!</h2><p class="end-text">${WHO[w].name} is ready for a real fight. Start on Easy and block a lot.</p><div class="list row">${item('fight', 'Fight', { seed: 4 })}${item('train', 'Practice', { seed: 7 })}${item('home', 'Menu', { seed: 12 })}</div>`, [['fight', 'train', 'home']]); this.root.dataset.done = 1; this.root.firstChild.classList.add('small'); }
  result(r) {
    this.train = this.learn = false; this.page('result', `<div class="result"><div class="won">${swash('#1a1613', 7, { dry: .35, w: 84 })}<h1 class="co" style="color:${r.won ? COL.yellow : '#cfc4b4'}">${r.won ? 'You win!' : 'You lose'}</h1></div><div class="page">${frame(400, 210, { w: 5, seed: 9 })}${tape(4)}<q>${r.say}</q>${r.learned ? `<p class="learned">${r.learned}</p>` : ''}<dl><div><dt>Longest combo</dt><dd>${r.best}</dd></div><div><dt>Hits</dt><dd>${r.hits}</dd></div><div><dt>Blocked</dt><dd>${r.blocks}</dd></div><div><dt>${LEVEL[r.level]}</dt><dd>${r.score}</dd></div></dl><div class="list">${item('again', 'Rematch', { seed: 4 })}${item('other', 'Other fighter', { seed: 8 })}${item('home', 'Menu', { seed: 12 })}</div></div></div>`, [['again', 'other', 'home']]);
  }
  clear() { this.o.innerHTML = ''; this.root = null; this.rows = []; this.stack = []; this.el = null; this.name = ''; }
}
