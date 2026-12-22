// Keyboard, mouse and touch. Everything ends up in `inp`.
export const inp = { mx: 0, my: 0, px: 0, py: 0, aim: false, boost: false, scan: false, grab: false, touch: false, pressed: new Set(), click: false, stick: null, look: null };
export const K = new Set();
const hold = {};
const MAP = { KeyF: 'light', KeyQ: 'sonar', KeyE: 'grab', KeyP: 'photo', KeyX: 'shock', KeyH: 'kit', KeyB: 'book', KeyN: 'map', Escape: 'pause', KeyM: 'mute', Enter: 'enter' };
export function initInput(cv) {
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    K.add(e.code); inp.touch = false;
    if (MAP[e.code]) inp.pressed.add(MAP[e.code]);
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => K.delete(e.code));
  addEventListener('blur', () => { K.clear(); for (const k in hold) hold[k] = false; });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { inp.px = e.clientX; inp.py = e.clientY; inp.aim = true; inp.aimT = performance.now(); return; }
    if (inp.stick?.id === e.pointerId) stick(e); else if (inp.look?.id === e.pointerId) { inp.look.x = e.clientX; inp.look.y = e.clientY; }
  });
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { if (e.button === 0) inp.click = true; else inp.pressed.add('cancel'); return; }
    inp.touch = true; cv.setPointerCapture?.(e.pointerId);
    if (e.clientX < innerWidth * .45 && !inp.stick) { inp.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; } else inp.look = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
  });
  const up = (e) => { if (inp.stick?.id === e.pointerId) inp.stick = null; if (inp.look?.id === e.pointerId) inp.look = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll('#touch [data-k]').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); inp.touch = true; hold[k] = true; inp.pressed.add(k); b.classList.add('on'); b.setPointerCapture(e.pointerId); });
    b.addEventListener('touchend', (e) => e.preventDefault());   // otherwise the tap also hits the menu that just opened
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { hold[k] = false; b.classList.remove('on'); });
  });
}
function stick(e) {
  const s = inp.stick, R = 56; let x = e.clientX - s.x0, y = e.clientY - s.y0; const l = Math.hypot(x, y);
  if (l > R) { s.x0 += x * (1 - R / l) * .5; s.y0 += y * (1 - R / l) * .5; x *= R / l; y *= R / l; }
  s.x = x / R; s.y = y / R;
}
const k = (...c) => c.some((q) => K.has(q));
export function readInput() {
  let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp', 'Space') ? 1 : 0) - (k('KeyS', 'ArrowDown', 'KeyC') ? 1 : 0);
  if (inp.stick) { x = Math.abs(inp.stick.x) > .15 ? inp.stick.x : 0; y = Math.abs(inp.stick.y) > .15 ? -inp.stick.y : 0; }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  inp.mx = x; inp.my = y;
  inp.boost = k('ShiftLeft', 'ShiftRight') || !!hold.boost; inp.scan = k('KeyR') || !!hold.scan; inp.grab = k('KeyE') || !!hold.grab;
  document.body.classList.toggle('touching', inp.touch);
}
export const hit = (n) => inp.pressed.has(n);
export const endInput = () => { inp.pressed.clear(); inp.click = false; };
