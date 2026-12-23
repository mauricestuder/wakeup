// Everything on top of the picture during a fight.
import { RULE as R } from './data.js';
export const $ = (q) => document.querySelector(q);
const side = [$('#hl'), $('#hr')], set = (o, k, v) => { if (o['_' + k] !== v) { o['_' + k] = v; return true; } return false; };
let callT = 0, tipK = '';
export function start(names, looks, wins) { side.forEach((s, i) => { s.querySelector('b').textContent = names[i]; s.querySelector('img').src = `art/face_${looks[i]}.webp`; s.lag = 1; for (const k of ['_h', '_m', '_w', '_f']) s[k] = null; s.querySelector('.pips').hidden = !wins; }); $('#clock').hidden = !wins; $('#hud').hidden = false; tip(''); for (const c of document.querySelectorAll('.combo')) c.className = c.className.replace(' on', ''); $('#call').className = ''; }
export const hide = () => { $('#hud').hidden = true; };
export function draw(f, dt) {
  f.p.forEach((p, i) => { const s = side[i], h = Math.max(0, p.hp / p.max), m = p.meter / 100; if (p.st !== 'hit' && p.st !== 'fly' && s.lag > h) s.lag = Math.max(h, s.lag - dt * .7); if (s.lag < h) s.lag = h; if (set(s, 'h', Math.round(h * 500))) { s.querySelector('.hp i').style.transform = `scaleX(${h})`; s.querySelector('.hp').classList.toggle('low', h < .25); } if (set(s, 'l', Math.round(s.lag * 500))) s.querySelector('.hp u').style.transform = `scaleX(${s.lag})`; if (set(s, 'm', Math.round(m * 200))) { s.querySelector('.mp i').style.transform = `scaleX(${m})`; s.querySelector('.mp').className = 'mp' + (m >= 1 ? ' full' : m >= .33 ? ' one' : ''); } if (set(s, 'w', p.wins)) s.querySelectorAll('.pips i').forEach((q, j) => q.classList.toggle('on', j < p.wins)); });
  const t = Math.max(0, Math.ceil(f.time / 60)); if (set($('#clock'), 't', t)) { $('#clock').textContent = t; $('#clock').classList.toggle('low', t <= 10); } if (callT > 0 && (callT -= dt) <= 0) $('#call').className = '';
}
export function call(t, sub = '', sec = 1.1, cls = '') { const c = $('#call'); c.innerHTML = `<b>${t}</b>${sub ? `<i>${sub}</i>` : ''}`; c.className = ''; void c.offsetWidth; c.className = 'on ' + cls; callT = sec; }
export function combo(i, n) { const c = $(i ? '#cr' : '#cl'); c.querySelector('b').textContent = n; c.querySelector('i').textContent = n > 7 ? 'Brutal' : n > 5 ? 'Great' : n > 3 ? 'Good' : ''; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('on', 'pop'); clearTimeout(c.t); c.t = setTimeout(() => c.classList.remove('on'), 1100); }
export function word(i, t) { const c = $(i ? '#wr' : '#wl'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
export function shake(i) { const s = side[i].querySelector('.mp'); s.classList.remove('no'); void s.offsetWidth; s.classList.add('no'); }
export function hurt(i) { const s = side[i]; s.classList.remove('hurt'); void s.offsetWidth; s.classList.add('hurt'); }
export function tip(html, done = 0, of = 0) { const t = $('#tip'), k = html + done + of; if (k === tipK) return; tipK = k; t.hidden = !html; t.innerHTML = html ? `<p>${html}</p>${of > 1 ? `<s>${Array.from({ length: of }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</s>` : ''}` : ''; }
