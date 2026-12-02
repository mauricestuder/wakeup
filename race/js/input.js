// Keyboard, gamepad and touch → { throttle, brake, steer, drift } for the player.
// On touch, holding DRIFT also gives full gas, so one thumb can do both.
export const isTouch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const approach = (v, t, up, down) => (v < t ? Math.min(t, v + up) : Math.max(t, v - down));

export class Input {
  constructor({ onPause, onReset }) {
    this.keys = new Set();
    this.out = { throttle: 0, brake: 0, steer: 0, drift: false };
    this.touch = { steer: 0, gas: false, brake: false, drift: false, left: false, right: false, active: false };
    this.mode = 'drag'; // touch steering: 'drag' | 'buttons'
    this.onPause = onPause; this.onReset = onReset;
    this.padPrev = [];

    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Escape' || e.code === 'KeyP') this.onPause();
      if (e.code === 'KeyR') this.onReset();
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    if (isTouch) this.initTouch();
  }

  initTouch() {
    document.body.classList.add('touch');
    const ui = document.getElementById('touchUI');
    const stick = document.getElementById('steerGuide'), knob = document.getElementById('steerKnob');
    const gas = document.getElementById('tGas'), brk = document.getElementById('tBrake'), dft = document.getElementById('tDrift');
    const left = document.getElementById('tLeft'), right = document.getElementById('tRight');
    const roles = new Map(); // touch id → role
    let steerId = null, sx = 0;
    const RANGE = Math.min(110, innerWidth * 0.12);

    const hit = (el, t) => {
      const r = el.getBoundingClientRect(), pad = 14;
      return t.clientX >= r.left - pad && t.clientX <= r.right + pad && t.clientY >= r.top - pad && t.clientY <= r.bottom + pad;
    };
    const pedalAt = (t) => (hit(gas, t) ? 'gas' : hit(dft, t) ? 'drift' : hit(brk, t) ? 'brake' : null);
    const refresh = () => {
      const T = this.touch;
      T.gas = false; T.brake = false; T.drift = false; T.left = false; T.right = false;
      for (const role of roles.values()) {
        if (role === 'gas') T.gas = true;
        if (role === 'brake') T.brake = true;
        if (role === 'drift') T.drift = true;
        if (role === 'left') T.left = true;
        if (role === 'right') T.right = true;
      }
      gas.classList.toggle('on', T.gas); brk.classList.toggle('on', T.brake); dft.classList.toggle('on', T.drift);
      left.classList.toggle('on', T.left); right.classList.toggle('on', T.right);
    };
    const btn = (sel, fn) => document.querySelector(sel).addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
    btn('#tPause', () => this.onPause());
    btn('#tReset', () => this.onReset());

    ui.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.touch.active = true;
      for (const t of e.changedTouches) {
        const ped = pedalAt(t);
        if (ped) { roles.set(t.identifier, ped); continue; }
        if (this.mode === 'buttons') {
          if (hit(left, t)) roles.set(t.identifier, 'left');
          else if (hit(right, t)) roles.set(t.identifier, 'right');
          continue;
        }
        if (t.clientX < innerWidth * 0.5 && steerId === null) {
          steerId = t.identifier; sx = t.clientX;
          roles.set(t.identifier, 'steer');
          stick.style.display = 'block';
          stick.style.left = `${sx}px`; stick.style.top = `${t.clientY}px`;
          knob.style.transform = 'translateX(0px)';
        }
      }
      refresh();
    }, { passive: false });

    ui.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const role = roles.get(t.identifier);
        if (role === 'steer') {
          const dx = clamp(t.clientX - sx, -RANGE, RANGE);
          this.touch.steer = dx / RANGE;
          knob.style.transform = `translateX(${dx}px)`;
        } else if (role === 'gas' || role === 'brake' || role === 'drift') {
          // Slide between the pedals without lifting.
          const ped = pedalAt(t);
          if (ped) roles.set(t.identifier, ped);
        }
      }
      refresh();
    }, { passive: false });

    const end = (e) => {
      for (const t of e.changedTouches) {
        if (roles.get(t.identifier) === 'steer') { steerId = null; this.touch.steer = 0; stick.style.display = 'none'; }
        roles.delete(t.identifier);
      }
      refresh();
    };
    ui.addEventListener('touchend', end);
    ui.addEventListener('touchcancel', end);
  }

  setMode(mode) {
    this.mode = mode;
    document.body.classList.toggle('btnSteer', mode === 'buttons');
  }

  // Called once per frame.
  update(dt) {
    const k = this.keys, o = this.out;
    let thr = (k.has('KeyW') || k.has('ArrowUp')) ? 1 : 0;
    let brk = (k.has('KeyS') || k.has('ArrowDown')) ? 1 : 0;
    let st = ((k.has('KeyD') || k.has('ArrowRight')) ? 1 : 0) - ((k.has('KeyA') || k.has('ArrowLeft')) ? 1 : 0);
    let drift = k.has('Space') || k.has('ShiftLeft') || k.has('ShiftRight');
    let analogSteer = null, analogThr = null, analogBrk = null;

    // Gamepad (standard mapping).
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const ax = p.axes[0] || 0;
      if (Math.abs(ax) > 0.08) analogSteer = Math.sign(ax) * ((Math.abs(ax) - 0.08) / 0.92) ** 1.4;
      const rt = p.buttons[7]?.value || 0, lt = p.buttons[6]?.value || 0;
      if (rt > 0.02 || p.buttons[0]?.pressed) analogThr = Math.max(rt, p.buttons[0]?.pressed ? 1 : 0);
      if (lt > 0.02 || p.buttons[2]?.pressed) analogBrk = Math.max(lt, p.buttons[2]?.pressed ? 1 : 0);
      if (p.buttons[1]?.pressed || p.buttons[5]?.pressed || p.buttons[4]?.pressed) drift = true;
      const pressed = (i) => p.buttons[i]?.pressed && !this.padPrev[i];
      if (pressed(9)) this.onPause();
      if (pressed(3)) this.onReset();
      this.padPrev = p.buttons.map((b) => b.pressed);
      break;
    }

    // Touch.
    const T = this.touch;
    if (T.gas) thr = 1;
    if (T.brake) brk = 1;
    if (T.drift) { drift = true; thr = 1; }
    if (this.mode === 'buttons') { if (T.left || T.right) st = (T.right ? 1 : 0) - (T.left ? 1 : 0); }
    else if (T.steer !== 0) analogSteer = Math.sign(T.steer) * Math.abs(T.steer) ** 1.25;

    // Digital inputs ramp like a real foot / hand would.
    o.throttle = analogThr ?? approach(o.throttle, thr, dt * 7, dt * 10);
    o.brake = analogBrk ?? approach(o.brake, brk, dt * 8, dt * 12);
    if (analogSteer !== null) o.steer = analogSteer;
    else {
      const back = Math.sign(st) !== Math.sign(o.steer) ? 7 : 3.2;
      o.steer = approach(o.steer, st, dt * (st === 0 ? 5 : back), dt * (st === 0 ? 5 : back));
    }
    o.drift = drift;
    return o;
  }
}
