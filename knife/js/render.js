// Knife Edge – drawing. Neon look on a dark arena.
(function () {
  'use strict';
  const W = 800, H = 800;

  const particles = [];
  function burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random());
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.5, age: 0, color });
    }
  }

  function line(ctx, ax, ay, bx, by, width, color, alpha) {
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawBlade(ctx, h, t) {
    if (!h.live) {
      const p = h.lt / h.warn;
      const blink = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(h.lt * 22));
      ctx.setLineDash([10, 10]);
      line(ctx, h.ax, h.ay, h.bx, h.by, 2 + 4 * p, '#e9f2ff', blink * p + 0.1);
      ctx.setLineDash([]);
      return;
    }
    ctx.lineCap = 'round';
    line(ctx, h.ax, h.ay, h.bx, h.by, h.th + 14, '#7fe8ff', 0.16);
    line(ctx, h.ax, h.ay, h.bx, h.by, h.th, '#dfe8f2');
    line(ctx, h.ax, h.ay, h.bx, h.by, 2, '#ffffff');
    ctx.fillStyle = '#5ee7ff';
    ctx.beginPath(); ctx.arc(h.cx, h.cy, h.th * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'butt';
  }

  function drawStar(ctx, x, y, r, ang, fill, core) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r * 0.38 : r * 1.25;
      const a = i * Math.PI / 4;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLaser(ctx, h) {
    const dx = Math.cos(h.ang) * 1300, dy = Math.sin(h.ang) * 1300;
    const ax = h.x - dx, ay = h.y - dy, bx = h.x + dx, by = h.y + dy;
    if (!h.live) {
      const p = h.lt / h.warn;
      const blink = (Math.floor(h.lt * (6 + p * 14)) % 2) ? 0.9 : 0.35;
      line(ctx, ax, ay, bx, by, h.width * p, '#ff2d55', 0.10);
      line(ctx, ax, ay, bx, by, 1.5, '#ff4d6d', blink);
      return;
    }
    const fade = Math.min(1, (h.warn + h.dur - h.lt) / 0.12);
    line(ctx, ax, ay, bx, by, h.width + 18, '#ff2d55', 0.18 * fade);
    line(ctx, ax, ay, bx, by, h.width, '#ff3b5c', 0.9 * fade);
    line(ctx, ax, ay, bx, by, h.width * 0.35, '#fff0f3', fade);
  }

  function drawWall(ctx, h) {
    if (!h.live) {
      ctx.globalAlpha = 0.3 + 0.3 * Math.sin(h.lt * 20);
      ctx.strokeStyle = '#d07bff'; ctx.lineWidth = 2;
      ctx.strokeRect(h.rx, h.ry, h.w, h.h);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = 'rgba(199,125,255,0.22)';
    ctx.fillRect(h.rx - 5, h.ry - 5, h.w + 10, h.h + 10);
    ctx.fillStyle = '#9d4edd';
    ctx.fillRect(h.rx, h.ry, h.w, h.h);
    ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 2;
    ctx.strokeRect(h.rx + 1, h.ry + 1, h.w - 2, h.h - 2);
  }

  function drawRing(ctx, h) {
    if (h.r <= 0 && !h.live) {
      const p = h.lt / h.warn;
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(h.lt * 25);
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(h.x, h.y, 6 + 20 * (1 - p), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      // show where the openings will be
      for (const g of h.gaps) {
        const a = g[0] + h.rot;
        line(ctx, h.x, h.y, h.x + Math.cos(a) * 60, h.y + Math.sin(a) * 60, 3, '#ffffff', 0.6);
      }
      return;
    }
    // draw the ring as arcs between the gaps
    const gs = h.gaps.map(g => [g[0] + h.rot - g[1] / 2, g[0] + h.rot + g[1] / 2]).sort((a, b) => a[0] - b[0]);
    ctx.lineCap = 'round';
    for (const pass of [[h.th + 12, 'rgba(76,201,240,0.18)'], [h.th, '#4cc9f0'], [2, '#e8fbff']]) {
      ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
      for (let i = 0; i < gs.length; i++) {
        const from = gs[i][1];
        let to = i + 1 < gs.length ? gs[i + 1][0] : gs[0][0] + Math.PI * 2;
        if (to <= from) continue;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, from, to); ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  }

  function drawHoming(ctx, h) {
    if (!h.live) {
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(h.lt * 25);
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(h.cx, h.cy, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.save(); ctx.translate(h.cx, h.cy); ctx.rotate(h.dir);
    ctx.fillStyle = 'rgba(255,179,71,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---------- main draw
  // view: { s, ox, oy } – arena units to CSS pixels
  function draw(ctx, cw, ch, view, run, o) {
    o = o || {};
    const accent = o.accent || '#5ee7ff';
    ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(0, 0, cw, ch);

    let sx = 0, sy = 0;
    if (o.shake > 0) { sx = (Math.random() - 0.5) * o.shake; sy = (Math.random() - 0.5) * o.shake; }
    ctx.setTransform(o.dpr * view.s, 0, 0, o.dpr * view.s, o.dpr * (view.ox + sx), o.dpr * (view.oy + sy));

    // arena
    ctx.fillStyle = '#0c0f18';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 50; i < W; i += 50) { ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.moveTo(0, i); ctx.lineTo(W, i); }
    ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();

    if (run) {
      const t = run.t;
      // draw order: telegraphs first, then live hazards
      for (const pass of [0, 1]) {
        for (const h of run.hz) {
          if (h.lt === undefined) continue;
          if ((pass === 0) === h.live) continue;
          switch (h.type) {
            case 'blade': drawBlade(ctx, h, t); break;
            case 'knife': drawStar(ctx, h.cx, h.cy, h.r, h.ang, '#e6edf5', '#ff4d6d'); break;
            case 'laser': drawLaser(ctx, h); break;
            case 'wall': drawWall(ctx, h); break;
            case 'ring': drawRing(ctx, h); break;
            case 'homing': drawHoming(ctx, h); break;
          }
        }
      }

      // player
      if (!run.dead || o.showDeadShip) {
        const trail = o.trail || [];
        const col = o.skin || '#5ee7ff';
        for (let i = 0; i < trail.length; i++) {
          const p = trail[i], k = (i + 1) / trail.length;
          ctx.globalAlpha = k * 0.35;
          ctx.fillStyle = o.trailColor || col;
          ctx.beginPath(); ctx.arc(p[0], p[1], 3 + 7 * k, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(run.px, run.py);
        ctx.fillStyle = col; ctx.globalAlpha = 0.18;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.rotate(o.tilt || 0);
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(11, 9); ctx.lineTo(0, 4); ctx.lineTo(-11, 9); ctx.closePath();
        ctx.fill();
        ctx.restore();
        // the real hitbox
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(run.px, run.py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#07080d'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }

    // particles
    const dt = o.dt || 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
      if (p.age > p.life) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // border
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
    ctx.strokeRect(-1.5, -1.5, W + 3, H + 3);
    ctx.globalAlpha = 1;

    if (o.flash > 0) {
      ctx.fillStyle = o.flashColor || '#ff2d55';
      ctx.globalAlpha = o.flash;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  window.KR = { draw, burst, particles };
})();
