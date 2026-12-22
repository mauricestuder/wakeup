// Keyboard, mouse and touch. Everything ends up in `inp`.
export const inp = { mx: 0, my: 0, jump: false, use: false, hit: false, brake: false, touch: matchMedia('(pointer:coarse)').matches, pressed: new Set(), stick: null };
export const K = new Set(); const hold = {};
const MAP = { Space: 'jump', KeyE: 'use', KeyF: 'hit', KeyR: 'bow', KeyN: 'line', KeyB: 'train', Escape: 'pause', KeyM: 'mute', Enter: 'enter' };
export const letGo = () => { K.clear(); for (const k in hold) hold[k] = false; inp.stick = null; document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on')); };
export function initInput(cv) {
  addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && !e.target.closest?.('button')) e.preventDefault(); if (e.repeat) return; K.add(e.code); inp.touch = false; if (MAP[e.code]) inp.pressed.add(MAP[e.code]); });
  addEventListener('keyup', (e) => K.delete(e.code)); addEventListener('blur', letGo);
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { inp.touch = false; if (e.button === 0) { inp.pressed.add('hit'); } else if (e.button === 2) inp.pressed.add('bow'); return; } inp.touch = true; if (e.clientX < innerWidth * .5 && !inp.stick) { cv.setPointerCapture?.(e.pointerId); inp.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; } });
  cv.addEventListener('pointermove', (e) => { const s = inp.stick; if (s?.id !== e.pointerId) return; const R = 50; let x = e.clientX - s.x0, y = e.clientY - s.y0; const l = Math.hypot(x, y); if (l > R) { s.x0 += x * (1 - R / l) * .5; s.y0 += y * (1 - R / l) * .5; x *= R / l; y *= R / l; } s.x = x / R; s.y = y / R; });
  const up = (e) => { if (inp.stick?.id === e.pointerId) inp.stick = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => { inp.pressed.add(b.dataset.act); b.blur(); }));
  document.querySelectorAll('#touch [data-k]').forEach((b) => {
    const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); inp.touch = e.pointerType !== 'mouse' || inp.touch; hold[k] = true; inp.pressed.add(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* */ } });
    b.addEventListener('touchend', (e) => e.preventDefault()); b.addEventListener('contextmenu', (e) => e.preventDefault()); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { hold[k] = false; b.classList.remove('on'); });
  });
}
const k = (...c) => c.some((q) => K.has(q));
export function readInput() {
  let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0); const s = inp.stick;
  if (s) { x = Math.abs(s.x) > .28 ? Math.sign(s.x) * Math.min(1, Math.abs(s.x) * 1.25) : 0; y = Math.abs(s.y) > .55 && Math.abs(s.y) > Math.abs(s.x) * .8 ? -Math.sign(s.y) : 0; }
  inp.mx = x; inp.my = y; inp.use = k('KeyE') || !!hold.use; inp.brake = k('KeyQ') || !!hold.brake; document.body.classList.toggle('touching', inp.touch);
}
export const hit = (n) => inp.pressed.has(n);
export const endInput = () => inp.pressed.clear();
