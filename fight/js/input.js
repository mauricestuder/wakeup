// Keyboard, touch and gamepad. read() gives what sim.js wants for one step.
export const touch = { on: matchMedia('(pointer:coarse)').matches };
const K = new Set(), hold = {}, KEY = { KeyJ: 'lp', KeyK: 'hp', KeyU: 'lk', KeyI: 'hk', KeyO: 'th', KeyL: 'block', Space: 'sp', ShiftLeft: 'block', ShiftRight: 'block' }; let queue = [], stick = null, sp = 0, onKey = () => {};
export const letGo = () => { K.clear(); queue = []; sp = 0; for (const k in hold) hold[k] = false; stick = null; knob(); document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on')); };
// names of the buttons, for texts
export const KEYS = { lp: ['J', 'Punch'], hp: ['K', 'Heavy Punch'], lk: ['U', 'Kick'], hk: ['I', 'Heavy Kick'], block: ['L', 'Block'], th: ['O', 'Block + Punch'], sp: ['Space', 'Special'], su: ['hold Space', 'hold Special'], fwd: ['toward', 'toward'], back: ['away', 'away'], down: ['S', 'down'], up: ['W', 'up'], x: ['A / D', 'the stick'] };
export const say = (k) => KEYS[k][touch.on ? 1 : 0];
const push = (k) => { if (k === 'lp' && (hold.block || K.has('KeyL') || K.has('ShiftLeft') || K.has('ShiftRight'))) k = 'th'; if (k === 'sp') sp = 1; else if (k !== 'block') queue.push(k); };
let el; function knob() { if (!el) return; el.classList.toggle('on', !!stick); if (stick) { el.style.left = stick.x0 + 'px'; el.style.top = stick.y0 + 'px'; el.firstElementChild.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; } else { el.style.left = el.style.top = ''; el.firstElementChild.style.transform = ''; } }
export function initInput(cv, key) {
  onKey = key; el = document.getElementById('stick');
  addEventListener('keydown', (e) => { if (e.target.matches?.('input,select')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !e.target.closest?.('button')) (e.cancelable && e.preventDefault()); if (e.repeat) return; if (touch.on) { touch.on = false; document.body.classList.remove('touching'); } K.add(e.code); if (KEY[e.code]) push(KEY[e.code]); onKey(e.code, e); });
  addEventListener('keyup', (e) => K.delete(e.code)); addEventListener('blur', letGo);
  const area = document.getElementById('area'); area.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; seen(); if (!stick) { try { area.setPointerCapture(e.pointerId); } catch { /* */ } stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; knob(); } });
  area.addEventListener('pointermove', (e) => { const s = stick; if (s?.id !== e.pointerId) return; const R = 46; let x = e.clientX - s.x0, y = e.clientY - s.y0; const l = Math.hypot(x, y); if (l > R) { s.x0 += x * (1 - R / l) * .6; s.y0 += y * (1 - R / l) * .6; x *= R / l; y *= R / l; } s.x = x / R; s.y = y / R; knob(); });
  const up = (e) => { if (stick?.id === e.pointerId) { stick = null; knob(); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(t, up); addEventListener('contextmenu', (e) => { if (!e.target.closest?.('a')) (e.cancelable && e.preventDefault()); });
  document.querySelectorAll('#touch [data-k]').forEach((b) => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { (e.cancelable && e.preventDefault()); seen(e); hold[k] = true; push(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* */ } }); b.addEventListener('touchend', (e) => (e.cancelable && e.preventDefault())); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { hold[k] = false; b.classList.remove('on'); }); });
  document.body.classList.toggle('touching', touch.on);
}
const seen = (e) => { if (e && e.pointerType === 'mouse') return; if (!touch.on) { touch.on = true; document.body.classList.add('touching'); } };
const k = (...c) => c.some((q) => K.has(q)), PAD = { 2: 'lp', 3: 'hp', 0: 'lk', 1: 'hk', 5: 'sp', 4: 'th' }, was = {};
// full: is the power bar full? Then a short press is the special and a long one the super
export function read(full) {
  let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0), block = k('KeyL', 'ShiftLeft', 'ShiftRight') || !!hold.block, held = k('Space') || !!hold.sp; const s = stick;
  if (s) { x = Math.abs(s.x) > .34 ? Math.sign(s.x) : 0; y = s.y < -.62 ? 1 : s.y > .5 ? -1 : 0; if (y < 0 && Math.abs(s.x) < .5) x = 0; }
  const g = navigator.getGamepads?.()?.[0]; if (g) { const b = (i) => !!g.buttons[i]?.pressed; if (b(14) || g.axes[0] < -.4) x = -1; if (b(15) || g.axes[0] > .4) x = 1; if (b(12) || g.axes[1] < -.6) y = 1; if (b(13) || g.axes[1] > .5) y = -1; if (b(7) || b(6)) block = true; if (b(5)) held = true; for (const i in PAD) { if (b(i) && !was[i]) push(PAD[i]); was[i] = b(i); } }
  if (sp) { if (!full) { queue.push('sp'); sp = 0; } else if (!held) { queue.push('sp'); sp = 0; } else if (++sp > 13) { queue.push('su'); sp = 0; } }
  const press = queue; queue = []; return { x, y, block, press };
}
