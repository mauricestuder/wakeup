// Everything that is text or a button: the display, reading, radio, workbench, journal, pause.
import { MATS, UP, PART } from './data.js';
import { S, lvl, stat, count, status, next, buy } from './state.js';
import { FINDS, goal } from './story.js';
import { sfx } from './audio.js';
const $ = (q) => document.querySelector(q), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pics = {};
const pic = (m) => (pics[m] ? `<img src="${pics[m]}" alt="">` : '');
const set = (e, h) => { if (e.h !== h) { e.h = h; e.innerHTML = h; } };

export class Hud {
  constructor(G) { this.G = G; this.tab = 'Lantern'; this.msgT = 0; $('#menu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.click(b); }); $('#menu').addEventListener('input', (e) => G.setting(e.target.id, +e.target.value)); $('#read').addEventListener('click', () => this.go()); }
  say(t, time = 3.5) { const m = $('#msg'); m.textContent = t; m.classList.add('on'); this.msgT = time; }
  update(dt) {
    const G = this.G; if (this.msgT > 0 && (this.msgT -= dt) <= 0) $('#msg').classList.remove('on');
    const f = G.lantern.crank > 0 ? G.lantern.crank / 45 : S.fuel, sec = Math.ceil(S.fuel * stat.fuel()); $('#oil i').style.height = f * 100 + '%'; $('#oil').classList.toggle('low', f < .25); $('#oil').setAttribute('aria-label', `Lantern ${Math.round(f * 100)} percent`); set($('#time'), `${(sec / 60) | 0}:${String(sec % 60).padStart(2, '0')}`);
    set($('#bag'), `<b>${count(S.bag)} / ${stat.room()}</b>` + Object.keys(MATS).filter((m) => S.bag[m]).map((m) => `<span title="${MATS[m].name}">${pic(m)}${S.bag[m]}</span>`).join(''));
    const w = S.want && status(S.want) !== 'later' && next(S.want); set($('#goal'), `<div>${esc(goal(S))}</div>` + (w ? `<div class="want">${esc(UP[S.want].name)}: ${Object.keys(w.c).map((m) => { const h = (S.mats[m] || 0) + (S.bag[m] || 0); return `<span class="${h >= w.c[m] ? 'ok' : ''}">${pic(m)}${Math.min(h, w.c[m])}/${w.c[m]}</span>`; }).join('')}</div>` : ''));
    const p = $('#prompt'); p.hidden = !G.prompt; if (G.prompt) set(p, (G.touch ? '' : '<kbd>E</kbd>') + esc(G.prompt)); const u = $('#use'); u.classList.toggle('hot', !!G.prompt); set(u, G.prompt ? esc(G.word || 'Use') : 'Use'); set($('#stone'), `Stone ${S.stones}`); $('#crank').hidden = !(lvl('crank') && !S.crank && S.fuel <= 0);
    $('#ui').classList.toggle('in', G.indoors);
  }
  // ---- reading: pages of { who, text, after }. go() shows the next one
  open(title, pages, done, kind = '') { this.pages = pages; this.i = -1; this.done = done; this.title = title; $('#read').className = kind; $('#read').hidden = false; this.ready = 0; this.go(true); }
  go(first) { if (!this.pages || (!first && performance.now() < this.ready)) return; this.ready = performance.now() + 280; this.i++; const p = this.pages[this.i]; if (!p) { const d = this.done; this.pages = null; $('#read').hidden = true; d?.(); return; } $('#read').innerHTML = `<div class="page">${this.title ? `<h2>${esc(this.title)}</h2>` : ''}${p.who !== undefined ? `<h3>${esc(p.who)}</h3>` : ''}${[].concat(p.text).map((t) => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('')}${p.after ? `<p class="after">${esc(p.after)}</p>` : ''}<small>${this.G.touch ? 'Tap' : 'Click or press E'} to go on</small></div>`; if (p.who !== undefined) sfx.voice(p.who, [].concat(p.text).join(' ').split(' ').length); else sfx.page(); }
  get reading() { return !!this.pages; }
  // ---- workbench and journal
  menu(tab) { if (tab) this.tab = tab; this.kind = 'bench'; $('#menu').hidden = false; this.draw(); }
  close() { $('#menu').hidden = true; this.kind = null; }
  get isOpen() { return !!this.kind; }
  draw() {
    const m = $('#menu'), home = this.G.indoors; if (this.kind === 'pause') return this.pause();
    const tabs = [...(home ? ['Lantern', 'Gear', 'Lighthouse'] : []), 'Journal']; if (!tabs.includes(this.tab)) this.tab = 'Journal'; let h = '';
    if (this.tab === 'Journal') { const L = FINDS.filter((f) => S.finds[f.id]); h = L.length ? L.map((f) => `<article class="find"><h3>${esc(f.name)}</h3>${f.text.map((t) => `<p>${esc(t)}</p>`).join('')}<p class="after">${esc(f.after)}</p></article>`).join('') : '<p class="none">Nothing yet. Look around, in here and outside.</p>'; h = `<p class="sum">${L.length} of ${FINDS.length} things found on the Shore</p><div class="finds">${h}</div>`; } else {
      const rank = { ready: 0, missing: 1, locked: 2, later: 3, done: 4 }; h = '<div class="cards">' + Object.keys(UP).filter((k) => UP[k].tab === this.tab).map((k) => [k, status(k)]).sort((a, b) => rank[a[1]] - rank[b[1]]).map(([k, st]) => {
        const u = UP[k], n = next(k), l = lvl(k), many = u.lv.length > 1; if (st === 'done') return `<article class="done"><h3>${u.name}</h3><p>Finished.</p></article>`;
        const cost = Object.keys(n.c).map((q) => MATS[q].zone > PART ? '<span>?</span>' : `<span class="${(S.mats[q] || 0) >= n.c[q] ? 'ok' : ''}">${pic(q)}${S.mats[q] || 0}/${n.c[q]}<em>${MATS[q].name}</em></span>`).join('');
        return `<article class="${st}"><h3>${u.name}${many ? ` ${l + 1}` : ''}</h3><p>${n.t}</p><div class="cost">${cost}</div>${st === 'ready' ? `<button class="go" data-buy="${k}">${u.tab === 'Lighthouse' ? 'Repair' : 'Make'}</button>` : st === 'missing' ? `<button data-want="${k}" class="${S.want === k ? 'on' : ''}">${S.want === k ? 'On your list' : 'Put on my list'}</button>` : `<small>${st === 'locked' ? `First: ${UP[n.need].name}` : 'Needs materials from further away'}</small>`}</article>`;
      }).join('') + '</div>';
    }
    m.innerHTML = `<div class="sheet"><header><nav>${tabs.map((t) => `<button data-tab="${t}" class="${t === this.tab ? 'on' : ''}">${t}</button>`).join('')}</nav><button data-x class="x">Close</button></header>${home && this.tab !== 'Journal' ? `<div class="stash">In the chest: ${Object.keys(MATS).filter((q) => MATS[q].zone <= PART).map((q) => `<span>${pic(q)}${S.mats[q] || 0} <em>${MATS[q].name}</em></span>`).join('')}</div>` : ''}<div class="body">${h}</div></div>`;
  }
  pause() {
    this.kind = 'pause'; const G = this.G; $('#menu').hidden = false;
    $('#menu').innerHTML = `<div class="sheet small"><header><h2>Pause</h2></header><div class="body"><button class="go" data-x>Go on</button><button data-journal>Journal</button><label for="look">Look speed<input id="look" type="range" min=".3" max="2.5" step=".1" value="${G.player.sens}"></label><label for="gfx">Graphics<input id="gfx" type="range" min="0" max="2" step="1" value="${G.quality}"></label><p class="note">${['Low: fastest', 'Medium', 'High: lantern shadows'][G.quality]}. A change reloads the game.</p><button data-mute>${G.muted() ? 'Sound on' : 'Sound off'}</button><button data-new>Start a new game</button>
    <p class="note">${G.touch ? 'Left thumb walks, right thumb looks. Quiet makes you walk slowly without a sound.' : 'WASD walk, mouse look, E use, Shift walk quietly, F throw a stone, C hand crank, Tab journal, M sound.'}</p></div></div>`;
  }
  click(b) {
    const d = b.dataset, G = this.G; if ('x' in d) { sfx.ui(); G.closeMenu(); } else if (d.tab) { this.tab = d.tab; sfx.ui(); this.draw(); } else if (d.want) { S.want = d.want; sfx.ui(); this.draw(); } else if (d.buy) { if (buy(d.buy)) G.made(d.buy); } else if ('mute' in d) { G.mute(); this.pause(); } else if ('journal' in d) this.menu('Journal'); else if ('new' in d) { if (d.sure) G.newGame(); else { d.sure = 1; b.textContent = 'Really? Everything will be gone. Tap again'; b.classList.add('warn'); } }
  }
}
