// Drawings for the menus, made with the pen: the page of the sketchbook, brush strokes, dashes, frames. As SVG, so they are sharp at every size.
import { INK, PAPER, brush, curve, path, Pen, rnd, stroke } from './pen.js';
import { logo } from './logo.js';
export const COL = { orange: '#d9602f', yellow: '#f2bf4b', quibbo: '#e9a63f', glubbok: '#8bb23a', rukko: '#d6588c', plum: '#8f7aa3', cream: '#fff6df', sand: '#e4d6bb' };
export const svg = (w, h, inner, o = '') => `<svg viewBox="0 0 ${w} ${h}" ${o} aria-hidden="true" focusable="false">${inner}</svg>`;
const P = (d, c = INK, o = '') => `<path d="${d}" fill="${c}" ${o}/>`;
export const line = (p, w, o = {}) => stroke(curve(p, false, 5), w, o);
// a wide brush stroke that fills its box
export const swash = (c, seed = 1, o = {}) => svg(400, 100, P(brush([[8, 56], [200, 46], [392, 52]], o.w || 78, { seed, dry: o.dry ?? .6, n: 13 }), c), 'preserveAspectRatio="none" class="swash"');
// the three ink dashes from the picture: the sign for "chosen"
export const dashes = () => svg(60, 60, P(line([[52, 9], [36, 5], [17, 4]], 6.5, { a: .9, b: .1, seed: 4, end: .6 }) + line([[44, 29], [27, 28], [5, 30]], 7.5, { a: .9, b: .1, seed: 5, end: .6 }) + line([[52, 49], [36, 54], [18, 58]], 6.5, { a: .9, b: .1, seed: 6, end: .6 })), 'class="dashes"');
// a box to tick: every choice has one, the chosen one gets a thick green tick
export const box = (seed = 1) => { const R = rnd(seed + 20), q = (x, y) => [x + (R() - .5) * 4, y + (R() - .5) * 4], c = [q(9, 13), q(48, 12), q(49, 51), q(10, 52)], t = [[15, 31], [28, 46], [61, 3]]; return svg(64, 60, P(path(c.map(([x, y]) => [x, y, 1])), '#fffaf0') + P(c.map((a, i) => { const b = c[(i + 1) % 4]; return line([a, [(a[0] + b[0]) / 2 + R() - .5, (a[1] + b[1]) / 2 + R() - .5], b], 4.6, { a: .9, b: .7, seed: i + seed }); }).join('')) + `<g class="tick">${P(line([t[0], t[1], [43, 24], t[2]], 16, { a: .6, b: .5, seed }))}${P(line([[17, 32], [28, 43], [43, 23], [58, 7]], 8.5, { a: .6, b: .4, seed }), '#8bb23a')}</g>`, 'class="box"'); };
// a hand-drawn frame. Two lines that do not quite meet, like a box drawn in a hurry
export function frame(w, h, o = {}) { const R = rnd(o.seed || 3), j = (o.j ?? 3), lw = o.w || 5, q = (x, y) => [x + (R() - .5) * j, y + (R() - .5) * j], m = lw * .9, d = [[q(m - 3, m), q(w / 2, m - 1), q(w - m + 4, m)], [q(w - m, m - 4), q(w - m + 1, h / 2), q(w - m, h - m + 4)], [q(w - m + 3, h - m), q(w / 2, h - m + 1), q(m - 4, h - m)], [q(m, h - m + 3), q(m - 1, h / 2), q(m, m - 3)]].map((p, i) => line(p, lw, { seed: i + (o.seed || 1) * 5, a: .5, b: .3, end: .08 })).join(''); return svg(w, h, (o.fill ? `<path d="M${m} ${m}H${w - m}V${h - m}H${m}Z" fill="${o.fill}"/>` : '') + P(d, o.c || INK), 'preserveAspectRatio="none" class="frame"'); }
export const underline = (c = INK, seed = 2) => svg(300, 16, P(line([[3, 9], [90, 6], [200, 10], [297, 6]], 6, { seed, a: .5, b: .05 }), c), 'preserveAspectRatio="none" class="under"');
export const arrow = (o = {}) => svg(100, 60, P(line(o.p || [[6, 10], [40, 14], [70, 28], [90, 50]], 4, { a: .6, b: .5, seed: 8 }) + line(o.h1 || [[72, 48], [82, 50], [92, 53]], 4, { a: .5, b: .6, seed: 9 }) + line(o.h2 || [[93, 32], [93, 42], [91, 53]], 4, { a: .5, b: .6, seed: 10 })), 'class="arrow"');
// five marks for speed, power and reach: brush dabs, the rest only a pencil line
export const marks = (n, c, seed = 1) => svg(250, 40, Array.from({ length: 5 }, (_, i) => { const x = 10 + i * 48, p = [[x, 33], [x + 8, 18], [x + 21, 5]], on = i < n; return on ? P(line(p.map(([a, b], k) => [a + (k ? 1 : 0), b]), 25, { a: .55, b: .6, v: .12, seed: i + seed * 7 }), INK) + P(line([[x + 2.4, 30], [x + 9, 18], [x + 19, 8]], 15.5, { a: .5, b: .6, v: .14, seed: i + seed * 3 }), c) : P(line([[x + 1, 32], [x + 9, 18], [x + 21, 7]], 3.4, { a: .3, b: .1, seed: i }), '#a89c8e'); }).join(''), 'class="marks"');
export const tape = (seed = 1) => { const R = rnd(seed), z = (x) => Array.from({ length: 7 }, (_, i) => [x + (i % 2 ? 3 : -3) + R() * 2, i * 6.6, 1]); return svg(130, 40, P(path([...z(6).reverse(), ...z(124)]), '#e8d9a8', 'opacity=".86"') + P(line([[4, 1], [60, 2], [126, 1]], 1.6) + line([[4, 39], [60, 38], [126, 39]], 1.6), '#9b8a62'), 'class="tape"'); };
// a blot of ink for the clock
export const blot = (seed = 5) => { const R = rnd(seed), p = []; for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283, r = 41 + (R() - .5) * 5 + (R() < .16 ? 7 : 0); p.push([50 + Math.cos(t) * r, 50 + Math.sin(t) * r]); } return svg(100, 100, P(path(curve(p, true, 4))) + P('M8 82a3.4 3.4 0 1 0 .1 0ZM93 20a2.6 2.6 0 1 0 .1 0Z'), 'class="blot"'); };
// round won: a star, empty or coloured in
export const medal = (c) => { const p = Array.from({ length: 10 }, (_, i) => { const t = -1.57 + i * .6283, r = i % 2 ? 10.5 : 22; return [25 + Math.cos(t) * r + (i % 3) * .6, 26 + Math.sin(t) * r, 1]; }), q = curve([...p, p[0], p[1]], false, 4); return svg(50, 50, P(path(p), c || '#f5eee3') + P(stroke(q, 4.6, { a: .8, b: .6, v: .2 })), 'class="medal"'); };
// the bar for the super move: --p says how full it is
export const power = (seed = 3) => svg(300, 30, P(brush([[4, 15], [150, 14], [296, 15]], 25, { seed, dry: .2, n: 7 })) + P(brush([[8, 15], [150, 14], [292, 15]], 15.5, { seed: seed + 1, dry: .1, n: 5 }), '#e4d6bb') + `<g class="fill">${P(brush([[8, 15], [150, 14], [292, 15]], 15.5, { seed: seed + 1, dry: .1, n: 5 }), 'currentColor')}${P(line([[16, 11], [120, 9], [280, 11]], 3, { a: .1, b: .1, seed }), 'rgba(255,255,255,.55)')}</g>`, 'preserveAspectRatio="none"');
export const key = (t, wide) => `<kbd${wide ? ' class="wide"' : ''}>${t}</kbd>`;
// a mask with a rough right edge, for colouring in pictures
export const mask = (() => { const R = rnd(12); let y = 0; const p = [[0, 0]]; const e = []; while (y < 100) { e.push([800 + R() * 190, y], [800 + R() * 60, y + 1.5]); y += 2 + R() * 4; } p.push(...e, [800, 100], [0, 100]); return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${path(p)}"/></svg>`)}")`; })();

// ---- the page itself ----
export function paper(cv, o = {}) {
  const k = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k), Q = new Pen(W, H, 5), X = Q.x, u = Math.min(W / 100, H / 56.25); Q.fill([[0, 0], [W, 0], [W, H], [0, H]], PAPER);
  // soft stains, fibres of the paper, a few specks
  for (const [x, y, r, c] of [[.12, .82, 15, '#f0e7d8'], [.84, .16, 18, '#f1e8da'], [.62, .92, 13, '#f1e9db'], [.36, .1, 10, '#f2eadd']]) { const p = []; for (let i = 0; i < 11; i++) { const t = i / 11 * 6.283, q = r * u * Q.r(.72, 1.1); p.push([x * W + Math.cos(t) * q * 1.4, y * H + Math.sin(t) * q]); } Q.fill(curve(p, true, 14), c); }
  X.globalAlpha = .5; for (let i = 0; i < 420; i++) { const x = Q.R() * W, y = Q.R() * H, a = Q.R() * 6.283, l = u * Q.r(.2, 1.1); X.fillStyle = i % 3 ? '#e9dfcd' : '#fbf6ec'; X.fill(new Path2D(stroke([[x, y], [x + Math.cos(a) * l * .5 + 1, y + Math.sin(a) * l * .5], [x + Math.cos(a + .5) * l, y + Math.sin(a + .5) * l]], u * .07, { seed: i }))); } X.globalAlpha = 1; for (let i = 0; i < 60; i++) { X.fillStyle = '#d8cab2'; X.beginPath(); X.arc(Q.R() * W, Q.R() * H, u * Q.r(.02, .07), 0, 7); X.fill(); }
  // the wire on the left side
  const n = Math.max(9, Math.round(H / (u * 5.1))), gap = H / n; X.fillStyle = '#e6dbc7'; X.fillRect(0, 0, u * 1.15, H); Q.line([[u * 1.15, -9], [u * 1.2, H / 2], [u * 1.12, H + 9]], u * .13, '#b9ab95', { a: 1, b: 1 });
  for (let i = 0; i < n; i++) { const y = (i + .5) * gap; Q.oval(u * 2.35, y, u * .62, u * .62, { c: '#3a322c', w: 0, n: 9 }); Q.oval(u * 2.44, y + u * .10, u * .5, u * .47, { c: '#5a4e45', w: 0, n: 9 }); for (const d of [-.17, .17]) { const p = [[u * 2.4, y + d * u], [u * 1.5, y - u * .62 + d * u], [u * .3, y - u * .5 + d * u], [-u * .8, y + d * u]]; Q.line(p, u * .30, INK, { a: 1, b: 1, v: .06 }); Q.line(p, u * .15, '#b9b4ac', { a: 1, b: 1, v: .06 }); } }
  // the edge of the pages below, and pencil lines of the artist
  for (const [d, c] of [[.55, '#cdbfa8'], [.95, '#a99b86']]) Q.line([[W - d * u, -9], [W - (d + .1) * u, H * .5], [W - d * u, H + 9]], u * .10, c, { a: 1, b: 1 }); for (const [d, c] of [[.5, '#cdbfa8'], [.9, '#a99b86']]) Q.line([[u * 3, H - d * u], [W * .5, H - (d + .08) * u], [W, H - d * u]], u * .10, c, { a: 1, b: 1 });
  cv.width = W; cv.height = H; cv.getContext('2d').drawImage(Q.c, 0, 0);
}
export function drawLogo(cv, cssW, look) { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(cssW * k), Q = new Pen(w, Math.round(w * .284), 3); logo(Q, w * .012, w * .030, w * .962, { look }); cv.width = Q.w; cv.height = Q.h; cv.getContext('2d').drawImage(Q.c, 0, 0); }
// the brush that changes the page: rough bands of ink that run over the screen
export const bands = () => Array.from({ length: 7 }, (_, i) => `<i style="--i:${[2, 0, 4, 1, 5, 3, 6][i]};top:${i * 14.6 - 2}%">${svg(1300, 200, P(brush([[20, 100], [650, i % 2 ? 90 : 112], [1280, 100]], 178, { seed: i + 3, dry: 1.4, n: 15 })) + P('M130 20H1170V180H130Z'), 'preserveAspectRatio="none"')}</i>`).join('');
// the round spot of colour behind a head
export const disc = (c) => { const R = rnd(21), p = Array.from({ length: 20 }, (_, i) => { const t = i / 20 * 6.283, r = 43 + (R() - .5) * 3; return [50 + Math.cos(t) * r, 50 + Math.sin(t) * r]; }), q = curve(p, true, 4); return svg(100, 100, P(path(q), c) + P(stroke([...q, ...q.slice(0, 6)], 6, { a: .6, b: .4, v: .3, seed: 3 })), 'class="disc"'); };
