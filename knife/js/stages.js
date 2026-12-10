// Knife Edge – the 20 stages. Each stage is a fixed timeline of hazards, the
// same every attempt, so it can be learned. Arena is 800 x 800, y goes down.
(function (root) {
  'use strict';
  const W = 800, H = 800, TAU = Math.PI * 2;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Builder: small helpers that push hazard templates onto a list.
  function builder(seed) {
    const ev = [];
    const b = {
      ev, r: rng(seed),
      rand(a, c) { return a + (c - a) * b.r(); },
      pick(arr) { return arr[Math.floor(b.r() * arr.length)]; },

      knife(t, x, y, vx, vy, o) {
        o = o || {};
        ev.push({ type: 'knife', t0: t, warn: 0, x, y, vx, vy, gx: o.gx || 0, gy: o.gy || 0, r: o.r || 10 });
      },
      // a ring of n knives flying out from (x,y)
      fan(t, x, y, n, spd, a0, arc) {
        a0 = a0 || 0; arc = arc === undefined ? TAU : arc;
        const full = Math.abs(arc - TAU) < 1e-6;
        for (let i = 0; i < n; i++) {
          const a = a0 + arc * (full ? i / n : (n === 1 ? 0.5 : i / (n - 1)));
          b.knife(t, x, y, Math.cos(a) * spd, Math.sin(a) * spd, { r: 9 });
        }
      },
      // knives aimed at the player at spawn time
      aim(t, x, y, spd, n, spread) {
        n = n || 1; spread = spread || 0;
        for (let i = 0; i < n; i++) {
          const off = n === 1 ? 0 : -spread / 2 + spread * i / (n - 1);
          ev.push({ type: 'knife', t0: t, warn: 0, x, y, vx: 0, vy: 0, gx: 0, gy: 0, r: 9, aim: true, spd, aimOff: off });
        }
      },
      // a row of knives entering from one side, with a gap (0..1) of a given width
      rain(t, side, n, spd, gap, gapW) {
        gapW = gapW === undefined ? 0.2 : gapW;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          if (gap !== null && gap !== undefined && Math.abs(u - gap) < gapW / 2) continue;
          if (side === 'top') b.knife(t, u * W, -20, 0, spd);
          else if (side === 'bottom') b.knife(t, u * W, H + 20, 0, -spd);
          else if (side === 'left') b.knife(t, -20, u * H, spd, 0);
          else b.knife(t, W + 20, u * H, -spd, 0);
        }
      },
      blade(t, o) {
        ev.push({ type: 'blade', t0: t, warn: o.warn === undefined ? 0.9 : o.warn, x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0,
          len: o.len || 300, a: o.a || 0, w: o.w || 0, th: o.th || 8, dur: (o.dur || 4) + (o.warn === undefined ? 0.9 : o.warn) });
      },
      laser(t, o) {
        ev.push({ type: 'laser', t0: t, warn: o.warn === undefined ? 1.1 : o.warn, x: o.x, y: o.y, a: o.a || 0, w: o.w || 0,
          width: o.width || 24, dur: o.dur === undefined ? 0.7 : o.dur });
      },
      vlaser(t, x, o) { b.laser(t, Object.assign({ x, y: H / 2, a: Math.PI / 2 }, o || {})); },
      hlaser(t, y, o) { b.laser(t, Object.assign({ x: W / 2, y, a: 0 }, o || {})); },
      wall(t, o) {
        ev.push({ type: 'wall', t0: t, warn: o.warn === undefined ? 0 : o.warn, x: o.x, y: o.y, w: o.w, h: o.h,
          vx: o.vx || 0, vy: o.vy || 0, dur: o.dur || 8 });
      },
      // a full-width bar coming from the top/bottom/left/right with a gap at pos (0..1)
      gapWall(t, side, pos, size, spd, thick) {
        thick = thick || 34; size = size || 150;
        const dur = (W + 200) / spd;
        if (side === 'top' || side === 'bottom') {
          const y = side === 'top' ? -thick - 10 : H + 10, vy = side === 'top' ? spd : -spd;
          const gx = pos * W - size / 2;
          b.wall(t, { x: -50, y, w: gx + 50, h: thick, vy, dur });
          b.wall(t, { x: gx + size, y, w: W + 50 - gx - size, h: thick, vy, dur });
        } else {
          const x = side === 'left' ? -thick - 10 : W + 10, vx = side === 'left' ? spd : -spd;
          const gy = pos * H - size / 2;
          b.wall(t, { x, y: -50, w: thick, h: gy + 50, vx, dur });
          b.wall(t, { x, y: gy + size, w: thick, h: H + 50 - gy - size, vx, dur });
        }
      },
      ring(t, o) {
        ev.push({ type: 'ring', t0: t, warn: o.warn === undefined ? 0.6 : o.warn, x: o.x, y: o.y, r0: o.r0 || 0, spd: o.spd || 160,
          th: o.th || 10, gaps: o.gaps || [[0, 1]], spin: o.spin || 0, dur: o.dur || 12 });
      },
      homing(t, x, y, o) {
        o = o || {};
        ev.push({ type: 'homing', t0: t, warn: o.warn === undefined ? 0.6 : o.warn, x, y, spd: o.spd || 170, turn: o.turn || 1.5,
          r: 10, dur: (o.dur || 6) + (o.warn === undefined ? 0.6 : o.warn) });
      },
    };
    return b;
  }

  const STAGES = [];
  function stage(id, name, len, hint, build) {
    const b = builder(id.split('-').reduce((a, c) => a * 31 + Number(c), 7));
    build(b);
    b.ev.sort((p, q) => p.t0 - q.t0);
    STAGES.push({ id, name, len, hint, events: b.ev });
  }

  // =====================================================================
  // World 1 – BASICS
  // =====================================================================
  stage('1-1', 'First Cut', 20, 'Move with arrows / WASD, the mouse, or drag anywhere. Don\'t touch anything.', b => {
    for (let i = 0; i < 14; i++) {
      const x = 80 + ((i * 263) % 640);
      b.knife(1.5 + i * 1.25, x, -20, 0, 170);
    }
  });

  stage('1-2', 'Rain', 24, 'Find the gap in each row.', b => {
    const gaps = [0.5, 0.3, 0.7, 0.2, 0.8, 0.5, 0.35, 0.65, 0.15, 0.85, 0.5, 0.25, 0.75];
    gaps.forEach((g, i) => b.rain(1.5 + i * 1.6, 'top', 14, 210, g, 0.24));
  });

  stage('1-3', 'Spin', 26, 'Blades flash before they become dangerous.', b => {
    b.blade(1.5, { x: 400, y: 400, len: 520, w: 0.7, dur: 23, warn: 1.4 });
    for (let i = 0; i < 9; i++) b.knife(5 + i * 2.2, i % 2 ? 60 : 740, -20, 0, 190);
  });

  stage('1-4', 'Crossfire', 26, 'Shift = slow, careful movement on keyboard.', b => {
    const gaps = [0.5, 0.25, 0.75, 0.4, 0.6, 0.2, 0.8, 0.5, 0.3, 0.7, 0.45, 0.55];
    gaps.forEach((g, i) => b.rain(1.5 + i * 1.8, i % 2 ? 'right' : 'left', 14, 230, g, 0.22));
    for (let i = 0; i < 6; i++) b.knife(3 + i * 3.6, 100 + i * 120, -20, 0, 160);
  });

  stage('1-5', 'Bloom', 30, 'Knives fly out in rings. Slip between them.', b => {
    const pts = [[400, 150], [200, 250], [600, 250], [400, 120], [150, 150], [650, 150], [400, 200], [250, 120], [550, 120], [400, 150]];
    pts.forEach((p, i) => b.fan(1.5 + i * 2.6, p[0], p[1], 10 + (i >> 1), 150 + i * 6, i * 0.2));
    b.blade(12, { x: 400, y: 400, len: 360, w: -0.9, dur: 16, warn: 1.2 });
  });

  // =====================================================================
  // World 2 – LASERS
  // =====================================================================
  stage('2-1', 'Warning Lines', 24, 'Thin red line = laser coming. Step out of it.', b => {
    for (let i = 0; i < 16; i++) {
      const v = i % 2 === 0;
      const p = 120 + ((i * 197) % 560);
      if (v) b.vlaser(1.5 + i * 1.3, p, { warn: 1.2 }); else b.hlaser(1.5 + i * 1.3, p, { warn: 1.2 });
    }
  });

  stage('2-2', 'Grid', 26, 'Lots of lasers – one safe lane.', b => {
    for (let i = 0; i < 12; i++) {
      const t = 1.5 + i * 1.9;
      const safe = Math.floor(b.rand(0, 6));
      const vert = i % 2 === 0;
      for (let k = 0; k < 7; k++) {
        if (k === safe || k === safe + 1) continue;
        const p = 57 + k * 114;
        if (vert) b.vlaser(t, p, { warn: 1.2, width: 40 }); else b.hlaser(t, p, { warn: 1.2, width: 40 });
      }
    }
  });

  stage('2-3', 'Sweep', 28, 'A laser that turns. Keep moving around it.', b => {
    b.laser(1.5, { x: 400, y: 400, a: 0, w: 0.55, warn: 1.5, dur: 25, width: 20 });
    for (let i = 0; i < 10; i++) b.fan(5 + i * 2.2, i % 2 ? 120 : 680, i % 3 ? 120 : 680, 6, 140, i);
  });

  stage('2-4', 'Aim', 26, 'These knives fly at where you are. Move after they launch.', b => {
    const src = [[400, -10], [-10, 200], [810, 200], [-10, 600], [810, 600], [400, 810]];
    for (let i = 0; i < 22; i++) {
      const s = src[i % src.length];
      b.aim(1.5 + i * 1.0, s[0], s[1], 300, i > 12 ? 3 : 1, 0.35);
    }
    for (let i = 0; i < 8; i++) (i % 2 ? b.vlaser : b.hlaser)(4 + i * 2.6, 140 + ((i * 233) % 520), { warn: 1.1 });
  });

  stage('2-5', 'Prism', 30, 'Beams that turn. Get on the side they are turning away from.', b => {
    for (let i = 0; i < 4; i++) {
      const left = i % 2 === 0;
      b.laser(1.5 + i * 3.6, { x: left ? 250 : 550, y: 400, a: Math.PI / 2, w: left ? 0.5 : -0.5, warn: 1.3, dur: 2.4, width: 18 });
    }
    for (let i = 0; i < 6; i++) b.aim(3 + i * 2.1, i % 2 ? 0 : 800, 0, 270);
    b.laser(17, { x: 400, y: 250, a: 0, w: 0.5, warn: 1.5, dur: 12, width: 18 });
    for (let i = 0; i < 8; i++) b.fan(18.5 + i * 1.3, i % 2 ? 80 : 720, 720, 5, 150, -Math.PI * (i % 2 ? 0.45 : 0.55), 1.2);
  });

  // =====================================================================
  // World 3 – PRESSURE
  // =====================================================================
  stage('3-1', 'Corridor', 26, 'Walls with one gap. Get to the gap in time.', b => {
    const g = [0.5, 0.3, 0.6, 0.8, 0.55, 0.3, 0.15, 0.4, 0.7, 0.85, 0.6, 0.35];
    g.forEach((p, i) => b.gapWall(1.5 + i * 1.8, i < 6 ? 'top' : (i % 2 ? 'left' : 'top'), p, 160, 230));
  });

  stage('3-2', 'Ripple', 28, 'Rings grow out. Pass through their openings.', b => {
    for (let i = 0; i < 12; i++) {
      const gaps = [[Math.PI / 2 + b.rand(-1.1, 1.1), 1.2]];
      if (i > 5) gaps.push([gaps[0][0] + Math.PI, 0.9]);
      b.ring(1.5 + i * 2.4, { x: i % 3 === 0 ? 400 : (i % 3 === 1 ? 200 : 600), y: 300, spd: 150, gaps, spin: i > 7 ? 0.3 : 0 });
    }
  });

  stage('3-3', 'Crusher', 28, 'The sides close in. Time your space.', b => {
    for (let i = 0; i < 6; i++) {
      const t = 1.5 + i * 4;
      const left = i % 2 === 0;
      b.wall(t, { x: left ? -420 : 820, y: 0, w: 400, h: 800, vx: left ? 140 : -140, dur: 2.2, warn: 0.6 });
      b.wall(t + 2.2, { x: left ? -112 : 512, y: 0, w: 400, h: 800, vx: left ? -170 : 170, dur: 2.4 });
      b.rain(t + 0.8, 'top', 10, 200, left ? 0.75 : 0.25, 0.25);
    }
  });

  stage('3-4', 'Orbit', 30, 'Blades on the move. Read where they will be.', b => {
    b.blade(1.5, { x: 200, y: 200, vx: 15, vy: 15, len: 260, w: 1.2, dur: 26, warn: 1.2 });
    b.blade(1.5, { x: 600, y: 600, vx: -15, vy: -15, len: 260, w: -1.2, dur: 26, warn: 1.2 });
    for (let i = 0; i < 8; i++) b.ring(5 + i * 3, { x: i % 2 ? 100 : 700, y: 400, spd: 150, gaps: [[i % 2 ? 0 : Math.PI, 1.1]] });
  });

  stage('3-5', 'Vise', 32, 'Everything at once – stay calm.', b => {
    const g = [0.5, 0.3, 0.7, 0.45, 0.6, 0.25, 0.75, 0.5];
    g.forEach((p, i) => b.gapWall(1.5 + i * 3.4, i % 2 ? 'left' : 'top', p, 170, 220));
    for (let i = 0; i < 7; i++) b.ring(3 + i * 3.6, { x: 400, y: 400, spd: 160, gaps: [[i * 1.3, 1.0]] });
    for (let i = 0; i < 9; i++) (i % 2 ? b.vlaser : b.hlaser)(4 + i * 3, 120 + ((i * 211) % 560), { warn: 1.1 });
  });

  // =====================================================================
  // World 4 – STORM
  // =====================================================================
  stage('4-1', 'Hunters', 28, 'Orange knives chase you. Make them turn wide.', b => {
    for (let i = 0; i < 9; i++) b.homing(1.5 + i * 2.6, i % 2 ? 60 : 740, i % 3 ? 60 : 740, { spd: 175, turn: 1.3, dur: 5 });
    const gaps = [0.5, 0.3, 0.7, 0.4, 0.6, 0.2, 0.8, 0.5];
    gaps.forEach((p, i) => b.rain(3 + i * 3, 'top', 12, 190, p, 0.28));
  });

  stage('4-2', 'Blender', 28, 'Three blades, one centre.', b => {
    for (let k = 0; k < 3; k++) b.blade(1.5, { x: 400, y: 400, len: 560, a: k * TAU / 6, w: 0.8, dur: 12, warn: 1.4 });
    for (let k = 0; k < 2; k++) b.blade(15.5, { x: 400, y: 400, len: 600, a: k * Math.PI / 2, w: -1.0, dur: 11, warn: 1.2 });
    for (let i = 0; i < 12; i++) b.aim(3 + i * 2, i % 2 ? 0 : 800, i % 4 < 2 ? 0 : 800, 260);
  });

  stage('4-3', 'Tempest', 30, 'Dense rings of knives. Find the lanes.', b => {
    for (let i = 0; i < 16; i++) {
      const p = [[400, 100], [100, 400], [700, 400], [400, 700]][i % 4];
      b.fan(1.5 + i * 1.6, p[0], p[1], 14, 170, i * 0.37);
    }
    for (let i = 0; i < 8; i++) (i % 2 ? b.vlaser : b.hlaser)(5 + i * 2.8, 100 + ((i * 263) % 600), { warn: 1.0, width: 28 });
  });

  stage('4-4', 'Labyrinth', 30, 'Walls, lasers and hunters.', b => {
    const g = [0.5, 0.2, 0.8, 0.35, 0.65, 0.5, 0.25, 0.75, 0.5];
    g.forEach((p, i) => b.gapWall(1.5 + i * 3, ['top', 'left', 'bottom', 'right'][i % 4], p, 170, 210));
    for (let i = 0; i < 5; i++) b.homing(4 + i * 5, i % 2 ? 40 : 760, 400, { spd: 165, turn: 1.2, dur: 4.5 });
    for (let i = 0; i < 8; i++) (i % 2 ? b.hlaser : b.vlaser)(3 + i * 3.3, 130 + ((i * 179) % 540), { warn: 1.0 });
  });

  stage('4-5', 'Knife Edge', 36, 'The final test. Everything you learned.', b => {
    b.blade(1.5, { x: 400, y: 400, len: 520, w: 0.7, dur: 10, warn: 1.4 });
    for (let i = 0; i < 6; i++) b.fan(3 + i * 1.7, i % 2 ? 150 : 650, 120, 12, 160, i * 0.4);
    b.laser(13, { x: 400, y: 400, a: 0, w: -0.6, warn: 1.4, dur: 10, width: 18 });
    for (let i = 0; i < 5; i++) b.ring(14 + i * 2, { x: i % 2 ? 150 : 650, y: 650, spd: 170, gaps: [[-Math.PI / 2 + (i % 2 ? 0.6 : -0.6), 1.0]] });
    for (let i = 0; i < 4; i++) b.homing(15 + i * 2.2, i % 2 ? 40 : 760, 40, { spd: 170, turn: 1.3, dur: 4 });
    const g = [0.5, 0.3, 0.7, 0.4, 0.6];
    g.forEach((p, i) => b.gapWall(25 + i * 2, i % 2 ? 'left' : 'top', p, 160, 240));
    for (let i = 0; i < 8; i++) b.aim(25.5 + i * 1.1, i % 2 ? 0 : 800, 800, 280);
  });

  const WORLDS = [
    { name: 'Basics', color: '#5ee7ff' },
    { name: 'Lasers', color: '#ff4d6d' },
    { name: 'Pressure', color: '#c77dff' },
    { name: 'Storm', color: '#ffb347' },
  ];

  const api = { STAGES, WORLDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KE_STAGES = api;
})(typeof window !== 'undefined' ? window : globalThis);
