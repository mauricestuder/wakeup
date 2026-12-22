// Keyboard, mouse and two thumbs. Everything ends up in `inp`.
export const inp = { mx: 0, mz: 0, dx: 0, dy: 0, quiet: false, touch: false, pressed: new Set(), stick: null };
const K = new Set(), MAP = { KeyE: 'use', KeyF: 'stone', KeyC: 'crank', Tab: 'book', KeyJ: 'book', Escape: 'pause', KeyP: 'pause', KeyM: 'mute', Enter: 'enter', Space: 'enter' };
let look = null, cv, quietOn = false, fresh = false; // fresh: the browser has just taken the mouse
export const locked = () => document.pointerLockElement === cv;
export const lock = () => { if (!inp.touch && cv && !locked()) { try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed right now */ } } };
export const unlock = () => { if (locked()) document.exitPointerLock(); };
export function initInput(canvas, playing) {
  cv = canvas;
  addEventListener('keydown', (e) => { if (MAP[e.code] && !e.repeat) inp.pressed.add(MAP[e.code]); K.add(e.code); if (playing()) { inp.touch = false; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); } });
  addEventListener('keyup', (e) => K.delete(e.code)); addEventListener('blur', () => K.clear());
  document.addEventListener('pointerlockchange', () => { fresh = locked(); if (!locked() && playing()) inp.pressed.add('unlocked'); });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { if (fresh || Math.abs(e.movementX) > 500) { fresh = false; return; } /* that first jump would spin the view */ if (locked() || look?.id === e.pointerId) { inp.dx += e.movementX; inp.dy += e.movementY; } return; }
    if (inp.stick?.id === e.pointerId) stick(e); else if (look?.id === e.pointerId) { inp.dx += (e.clientX - look.x) * 2.1; inp.dy += (e.clientY - look.y) * 2.1; look.x = e.clientX; look.y = e.clientY; }
  });
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { if (!playing()) return; if (locked()) { if (e.button === 0) inp.pressed.add('use'); } else { lock(); look = { id: e.pointerId }; } return; }
    inp.touch = true; cv.setPointerCapture?.(e.pointerId); if (e.clientX < innerWidth * .42 && !inp.stick) inp.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  const up = (e) => { if (inp.stick?.id === e.pointerId) inp.stick = null; if (look?.id === e.pointerId) look = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll('#touch [data-k]').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); inp.touch = true; if (b.dataset.k === 'quiet') { quietOn = !quietOn; b.classList.toggle('on', quietOn); } else inp.pressed.add(b.dataset.k); }); b.addEventListener('touchend', (e) => e.preventDefault()); });
}
function stick(e) { const s = inp.stick, R = 54; let x = e.clientX - s.x0, y = e.clientY - s.y0; const l = Math.hypot(x, y); if (l > R) { s.x0 += x * (1 - R / l) * .5; s.y0 += y * (1 - R / l) * .5; x *= R / l; y *= R / l; } s.x = x / R; s.y = y / R; }
const k = (...c) => c.some((q) => K.has(q));
export function readInput() {
  let x = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), z = (k('KeyS') ? 1 : 0) - (k('KeyW') ? 1 : 0);
  if (inp.stick) { x = Math.abs(inp.stick.x) > .12 ? inp.stick.x : 0; z = Math.abs(inp.stick.y) > .12 ? inp.stick.y : 0; }
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } inp.mx = x; inp.mz = z; inp.quiet = k('ShiftLeft', 'ShiftRight', 'ControlLeft') || (inp.touch && quietOn);
  inp.dx += ((k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0)) * 14; inp.dy += ((k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0)) * 9; document.body.classList.toggle('touching', inp.touch);
}
export const hit = (n) => inp.pressed.has(n);
export const endInput = () => { inp.pressed.clear(); inp.dx = inp.dy = 0; };
