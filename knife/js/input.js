// Knife Edge – input: keyboard, mouse (ship follows the cursor) and touch
// (relative drag: put your finger anywhere, the ship moves by how far you drag).
(function () {
  'use strict';
  const keys = new Set();
  const I = {
    mouse: null,          // { x, y } arena units, when the mouse is being used
    touchId: null, touchStart: null, shipStart: null, touchNow: null,
    sens: 1.4,
    lastDevice: 'keys',
    onKey: null,
  };

  addEventListener('keydown', e => {
    if (e.repeat && keys.has(e.code)) return;
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { I.lastDevice = 'keys'; I.mouse = null; }
    if (I.onKey) I.onKey(e);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  // toArena(clientX, clientY) is set by main.js
  I.toArena = (x, y) => ({ x, y });
  I.scale = 1;

  I.attach = function (el) {
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') {
        const p = I.toArena(e.clientX, e.clientY);
        I.mouse = p; I.lastDevice = 'mouse';
      } else if (e.pointerId === I.touchId) {
        I.touchNow = { x: e.clientX, y: e.clientY };
      }
    });
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') { I.mouse = I.toArena(e.clientX, e.clientY); I.lastDevice = 'mouse'; return; }
      if (I.touchId !== null) return;
      I.touchId = e.pointerId;
      I.touchStart = { x: e.clientX, y: e.clientY };
      I.touchNow = { x: e.clientX, y: e.clientY };
      I.shipStart = null;          // filled in by read() with the ship position
      I.lastDevice = 'touch';
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    });
    const end = e => { if (e.pointerId === I.touchId) { I.touchId = null; I.touchStart = null; } };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('mouseleave', () => { I.mouse = null; });
  };

  // Returns the engine input for this frame. run = current run (for ship position).
  I.read = function (run) {
    let mx = 0, my = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
    if (mx || my) {
      const l = Math.hypot(mx, my);
      return { mx: mx / l, my: my / l, slow: keys.has('ShiftLeft') || keys.has('ShiftRight') };
    }
    if (I.touchId !== null && I.touchStart) {
      if (!I.shipStart) I.shipStart = { x: run.px, y: run.py };
      const k = I.sens / I.scale;
      return { tx: I.shipStart.x + (I.touchNow.x - I.touchStart.x) * k, ty: I.shipStart.y + (I.touchNow.y - I.touchStart.y) * k };
    }
    if (I.mouse && I.lastDevice === 'mouse') return { tx: I.mouse.x, ty: I.mouse.y };
    return { mx: 0, my: 0 };
  };

  // a new run starts: the drag continues from the new ship position
  I.resetDrag = function () {
    if (I.touchId !== null && I.touchNow) { I.touchStart = { x: I.touchNow.x, y: I.touchNow.y }; I.shipStart = null; }
  };

  window.KI = I;
})();
