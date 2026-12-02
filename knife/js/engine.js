// Knife Edge – simulation. No DOM, so it also runs in Node (for the test bot).
// Everything runs in "stage time" at a fixed 120 Hz step. Playing at a higher
// speed just runs more steps per real second, so a stage plays exactly the same
// at 2.0x as at 1.0x – only faster.
(function (root) {
  'use strict';

  const DT = 1 / 120;
  const W = 800, H = 800;          // arena size
  const PR = 5;                    // player hitbox radius
  const SPEED = 330;               // keyboard speed (units per stage second)
  const SLOW = 150;                // with Shift / slow mode
  const POINTER_SPEED = 560;       // max speed when following mouse / touch

  // ---------- geometry helpers
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy;
    let u = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    const qx = ax + dx * u - px, qy = ay + dy * u - py;
    return Math.sqrt(qx * qx + qy * qy);
  }
  function lineDist(px, py, x, y, a) {
    // distance from point to infinite line through (x,y) with angle a
    return Math.abs((px - x) * Math.sin(a) - (py - y) * Math.cos(a));
  }
  function circleRect(px, py, r, x, y, w, h) {
    const cx = px < x ? x : px > x + w ? x + w : px;
    const cy = py < y ? y : py > y + h ? y + h : py;
    const dx = px - cx, dy = py - cy;
    return dx * dx + dy * dy < r * r;
  }
  function angDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ---------- hazards
  // Each hazard has t0 (spawn time), warn (harmless telegraph time) and an end.
  // geom(h, t) fills in the current shape; hit(h, x, y) tests the player.
  function geom(h, t) {
    const lt = t - h.t0;              // local time since spawn
    h.lt = lt;
    h.live = lt >= h.warn;
    switch (h.type) {
      case 'blade': {
        const cx = h.x + h.vx * lt, cy = h.y + h.vy * lt;
        const a = h.a + h.w * lt;
        const hx = Math.cos(a) * h.len / 2, hy = Math.sin(a) * h.len / 2;
        h.cx = cx; h.cy = cy; h.ang = a;
        h.ax = cx - hx; h.ay = cy - hy; h.bx = cx + hx; h.by = cy + hy;
        h.gone = lt > h.dur;
        break;
      }
      case 'knife': {
        h.cx = h.x + h.vx * lt + 0.5 * h.gx * lt * lt;
        h.cy = h.y + h.vy * lt + 0.5 * h.gy * lt * lt;
        h.ang = lt * 9;
        const m = 140;
        h.gone = lt > 0.5 && (h.cx < -m || h.cx > W + m || h.cy < -m || h.cy > H + m) || lt > 30;
        break;
      }
      case 'laser': {
        const al = Math.max(0, lt - h.warn);
        h.ang = h.a + h.w * al;
        h.cx = h.x; h.cy = h.y;
        h.gone = lt > h.warn + h.dur;
        break;
      }
      case 'wall': {
        h.rx = h.x + h.vx * lt; h.ry = h.y + h.vy * lt;
        h.gone = lt > h.dur;
        break;
      }
      case 'ring': {
        h.r = Math.max(0, h.r0 + h.spd * Math.max(0, lt - h.warn));
        h.cx = h.x; h.cy = h.y;
        h.rot = h.spin * lt;
        h.gone = lt > h.dur || h.r > 1250;
        break;
      }
      case 'homing': {
        // position is integrated in update(); here only the lifetime
        h.gone = lt > h.dur;
        break;
      }
    }
  }

  function hit(h, x, y) {
    if (!h.live) return false;
    switch (h.type) {
      case 'blade': return segDist(x, y, h.ax, h.ay, h.bx, h.by) < h.th / 2 + PR;
      case 'knife': {
        const dx = x - h.cx, dy = y - h.cy, r = h.r + PR;
        return dx * dx + dy * dy < r * r;
      }
      case 'laser': return lineDist(x, y, h.x, h.y, h.ang) < h.width / 2 + PR;
      case 'wall': return circleRect(x, y, PR, h.rx, h.ry, h.w, h.h);
      case 'ring': {
        const dx = x - h.cx, dy = y - h.cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(d - h.r) >= h.th / 2 + PR) return false;
        const a = Math.atan2(dy, dx);
        const slack = d > 1 ? PR / d : 0;
        for (const g of h.gaps) {
          if (Math.abs(angDiff(a, g[0] + h.rot)) < g[1] / 2 - slack) return false;
        }
        return true;
      }
      case 'homing': {
        const dx = x - h.cx, dy = y - h.cy, r = h.r + PR;
        return dx * dx + dy * dy < r * r;
      }
    }
    return false;
  }

  // Turn a template from the stage list into a live hazard.
  function spawn(s, tp) {
    const h = Object.assign({}, tp);
    if (h.aim) {
      // aimed at where the player is right now
      const a = Math.atan2(s.py - h.y, s.px - h.x) + (h.aimOff || 0);
      h.vx = Math.cos(a) * h.spd; h.vy = Math.sin(a) * h.spd;
    }
    if (h.type === 'homing') {
      h.cx = h.x; h.cy = h.y;
      const a = Math.atan2(s.py - h.y, s.px - h.x);
      h.dir = a;
    }
    return h;
  }

  // ---------- run state
  function createRun(stage, opts) {
    opts = opts || {};
    const s = {
      stage, t: 0, i: 0, hz: [],
      px: W / 2, py: H * 0.75,
      dead: false, won: false, god: !!opts.god,
    };
    if (opts.startAt) {
      // practice: fast-forward to a point in the stage while invulnerable
      const end = stage.len * opts.startAt;
      s.god = true;
      while (s.t < end) step(s, null);
      s.god = !!opts.god;
      // keep only hazards that are not right on top of the start spot
      s.px = W / 2; s.py = H * 0.75;
      s.hz = s.hz.filter(h => { geom(h, s.t); return !hit(h, s.px, s.py); });
    }
    return s;
  }

  function clone(s) {
    const c = Object.assign({}, s);
    c.hz = s.hz.map(h => (h.type === 'homing' ? Object.assign({}, h) : h));
    return c;
  }

  // input: { mx, my, slow } (keyboard direction, length <= 1)
  //     or { tx, ty }       (pointer target in arena units)
  function step(s, input) {
    if (s.dead || s.won) return;
    s.t += DT;
    const ev = s.stage.events;
    while (s.i < ev.length && ev[s.i].t0 <= s.t) s.hz.push(spawn(s, ev[s.i++]));

    // player
    if (input) {
      if (input.tx !== undefined) {
        const dx = input.tx - s.px, dy = input.ty - s.py;
        const d = Math.sqrt(dx * dx + dy * dy);
        const m = POINTER_SPEED * DT;
        if (d <= m) { s.px = input.tx; s.py = input.ty; } else { s.px += dx / d * m; s.py += dy / d * m; }
      } else {
        const sp = (input.slow ? SLOW : SPEED) * DT;
        s.px += (input.mx || 0) * sp; s.py += (input.my || 0) * sp;
      }
      s.px = Math.max(PR, Math.min(W - PR, s.px));
      s.py = Math.max(PR, Math.min(H - PR, s.py));
    }

    // hazards
    let keep = false;
    const hz = s.hz;
    for (let k = 0; k < hz.length; k++) {
      const h = hz[k];
      if (h.type === 'homing') {
        const lt = s.t - h.t0;
        if (lt >= h.warn) {
          const want = Math.atan2(s.py - h.cy, s.px - h.cx);
          const d = angDiff(want, h.dir), mt = h.turn * DT;
          h.dir += d > mt ? mt : d < -mt ? -mt : d;
          h.cx += Math.cos(h.dir) * h.spd * DT;
          h.cy += Math.sin(h.dir) * h.spd * DT;
        }
      }
      geom(h, s.t);
      if (h.gone) { keep = true; continue; }
      if (!s.god && hit(h, s.px, s.py)) { s.dead = true; s.killer = h; }
    }
    if (keep) s.hz = hz.filter(h => !h.gone);
    if (!s.dead && s.t >= s.stage.len) s.won = true;
  }

  const api = { DT, W, H, PR, SPEED, SLOW, POINTER_SPEED, createRun, step, clone, geom, hit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KE = api;
})(typeof window !== 'undefined' ? window : globalThis);
