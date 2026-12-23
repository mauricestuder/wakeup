// The little train in the menu. It is a picture of the real one, cut into its wagons, and every wagon can be dragged to another place or onto another wagon
import { S, stat, columns, canStack, bases, putUp, place } from './state.js';
import { UNITS, WAGONS } from './data.js';
import { UP, ROOF, PITCH } from './train.js';
import { sfx } from './audio.js';

const LOW = -.15;                                       // the lowest point that is drawn (metres)
// el: where it goes. photo: (pixels per metre, w, h, LOW) => picture. done(stacked): something has moved
export function yard(el, { photo, can, done }) {
  const C = []; for (const u of S.train) u.up ? C[C.length - 1].push(u) : C.push([u]);
  const m = C.length, NOSE = S.train[0].lv > 2 ? 13.2 : 11.8, tall = canStack() || S.train.some((u) => u.up), room = tall && can && m < stat.pull() && C.some((c) => c[1]), dpr = devicePixelRatio || 1, s = Math.min(14, el.clientWidth / (PITCH * (m - 1 + room) + NOSE)); if (!(s > 0)) return;
  const f = Math.max(1, Math.floor(s * dpr / 9)), n = Math.floor(PITCH * s * dpr / f), px = PITCH / n, q = f / dpr, w = n * (m - 1) + Math.ceil(NOSE / px), h = Math.ceil(((tall ? 9.1 : 6) - LOW) / px), cut = Math.round((ROOF + .03 - LOW) / px), shot = photo(px, w, h, LOW);
  const W = n * q, E = W * (m - 1), F = UP / px * q, box = document.createElement('div'), P = []; box.className = 'rail'; box.style.width = w * q + 'px'; box.style.height = h * q + 'px'; el.replaceChildren(box); el.classList.toggle('can', !!can); if (room) box.style.left = W / 2 + 'px';
  const mark = document.createElement('i'); mark.hidden = true; box.append(mark);
  C.forEach((c, i) => c.forEach((u, up) => {
    const b = document.createElement('div'), v = document.createElement('canvas'), x = i ? n * (m - 1 - i) : n * (m - 1), y0 = up ? cut : 0, y1 = c[1] && !up ? cut : h; v.width = i ? n : w - n * (m - 1); v.height = y1 - y0; v.getContext('2d').drawImage(shot, x, h - y1, v.width, v.height, 0, 0, v.width, v.height);
    b.append(v); b.className = 'car'; b.dataset.car = u.k; b.title = UNITS[u.k].name; b.setAttribute('aria-label', UNITS[u.k].name + (up ? `, on top of ${UNITS[c[0].k].name}` : '')); Object.assign(b.style, { left: x * q + 'px', bottom: y0 * q + 'px', width: v.width * q + 'px', height: v.height * q + 'px' }); box.append(b); const p = { b, u, i, up }; P.push(p);
    if (!can || !i) return; b.classList.add('free'); b.tabIndex = 0; b.setAttribute('role', 'button'); b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); grab(p, e); });
    b.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.code]; if (!d || up || i + d < 1 || i + d >= m) return; e.preventDefault(); place(u.k, i + d); done(false, u.k, true); });
  }));
  function grab(p, e) {
    const lone = !C[p.i][1] || p.up, mine = P.filter((o) => (p.up ? o === p : o.i === p.i)), rest = C.map((_, i) => i).filter((i) => p.up || i !== p.i), k = p.u.k, ok = lone && WAGONS.includes(k) ? bases(k).map((u) => u.k) : [], id = e.pointerId, X = e.clientX, Y = e.clientY; let on = false, want = null;
    try { p.b.setPointerCapture(id); } catch { /* */ }
    const move = (e) => {
      if (e.pointerId !== id) return; const dx = e.clientX - X, dy = e.clientY - Y; if (!on && Math.hypot(dx, dy) < 6) return; if (!on) { on = true; sfx.ui(); mine.forEach((o) => o.b.classList.add('held')); }
      for (const o of mine) o.b.style.transform = `translate(${dx}px, ${dy}px)`;
      const j = Math.max(1, Math.round((E - (E - (p.i - .5) * W + dx)) / W + .5)), high = (p.up ? F : 0) - dy > F * .5, r = Math.min(j, rest.length - 1), base = high && r > 0 ? C[rest[r]][0].k : null; want = null;
      if (base && ok.includes(base)) want = { base, j: r }; else if (p.up ? !high && columns() < stat.pull() : true) want = { at: Math.min(j, rest.length), j: Math.min(j, rest.length) };
      const at = want ? want.at ?? 99 : p.up ? 99 : p.i; for (const o of P) if (!mine.includes(o)) { const i = rest.indexOf(o.i), to = i >= at ? i + 1 : i; o.b.style.transform = to === o.i ? '' : `translateX(${(o.i - to) * W}px)`; }
      mark.hidden = !want; if (want) Object.assign(mark.style, { left: E - want.j * W + 'px', width: W + 'px', bottom: (want.base ? cut * q : 0) + 'px', height: (want.base ? F : cut * q) * (C[p.i][1] && !p.up ? 1.7 : 1) + 'px' });
    };
    const end = (e) => {
      if (e.pointerId !== id) return; for (const t of ['pointermove', 'pointerup', 'pointercancel']) p.b.removeEventListener(t, t === 'pointermove' ? move : end); mark.hidden = true; for (const o of P) { o.b.classList.remove('held'); o.b.style.transform = ''; } if (!on) return;
      if (e.type === 'pointercancel') return; if (!want) return sfx.no(); if (want.base ? p.up && C[p.i][0].k === want.base : !p.up && want.at === p.i) return; const o = want.base ? putUp(k, want.base) : place(k, want.at); if (o) done(!!want.base || !!p.up, k); else sfx.no();
    };
    p.b.addEventListener('pointermove', move); p.b.addEventListener('pointerup', end); p.b.addEventListener('pointercancel', end);
  }
}
