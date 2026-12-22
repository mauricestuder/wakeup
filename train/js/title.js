// The picture behind the title: one small pixel picture, drawn again about 14 times a second with a little life in it.
// art/title-mask.png: red 3 = fire light in the windows, green = how much a flash lights the clouds.
const cv = document.querySelector('#art'), logo = document.querySelector('.title h1 img'), box = document.querySelector('#screen'), W = 416, H = 234;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
cv.width = W; cv.height = H; const sc = cv.getContext('2d'); // the browser makes it bigger with hard pixels (image-rendering)
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H); };
let src, out, base, sparks = [], next = 1.2, flash = null, layout = '';

function fit() {
  const w = innerWidth, h = innerHeight, tall = w / h < 1.35, key = w + 'x' + h + '@' + devicePixelRatio; if (key === layout) return; layout = key;
  // wide: fill the screen, keep the engine on the right. Tall: the engine on top, the title and buttons under it.
  const s = tall ? Math.max(w / W, Math.min(w / 204, h * (h < 640 ? .48 : .62) / H)) : Math.max(w / W, h / H), iw = W * s, ih = H * s;
  cv.style.cssText = `width:${iw}px;height:${ih}px;left:${w - iw}px;top:${tall ? 0 : (h - ih) * .7}px`; box.classList.toggle('tall', tall); box.style.setProperty('--art', ih + 'px');
  // the logo only in whole steps, so all its pixels are the same size
  const room = Math.min(tall ? w - 40 : w * .43, w > 1100 ? 530 : 440), high = h * (tall ? .28 : h < 460 ? .36 : .44), d = devicePixelRatio, n = Math.max(1, Math.floor(Math.min(room / 258, high / 157) * d)); logo.style.width = 258 * n / d + 'px';
}
// Everything that moves is drawn on its own, on top of the still picture (art/title.py took it out of the drawing), so nothing else can move with it.
const rgb = (h) => parseInt(h.slice(5, 7) + h.slice(3, 5) + h.slice(1, 3), 16) | 0xff000000, ramp = (t) => t.split(' ').map(rgb);
// from dark to light. Near the chimney the sun shines on the smoke, far behind it is in the storm
const SMOKE = [ramp('#6b4656 #9a6d70 #c99380 #e8b48c #fbd9a4'), ramp('#5a3e54 #86606c #b1827e #d29d87 #edc096'), ramp('#46324a #6b4d64 #8d6875 #a87f82 #bd9389'), ramp('#38283f #533c57 #6d5069 #836376 #93727f'), ramp('#241a2f #30233c #3d2d48 #4a3854 #56425e')];
const STEAM = [ramp('#8a6470 #b98a84 #dba98f #f0c4a0 #fbe3bd'), ramp('#6b4d64 #97717a #bd9088 #d8ab93 #ecc7a4'), ramp('#46324a #634860 #806070 #987681 #aa868b')];
const SCARF = ramp('#3a0f1e #8f1c2c #c92a35 #ec4a45'), N = W * H, depth = new Float32Array(N), tone = new Int8Array(N), who = new Uint8Array(N);
const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
// a heap of balls, lit from the right and above. Where two meet, the nearer one is in front: that makes clouds
const heap = { x0: W, x1: 0, y0: H, y1: 0 };
const clear = () => { depth.fill(-1e9); heap.x0 = W; heap.x1 = heap.y1 = 0; heap.y0 = H; };
function ball(cx, cy, r, z, dark, top, bottom, my = cy, mr = 1e9) {
  if (r < .7) return; const x0 = Math.max(1, Math.ceil(cx - r)), x1 = Math.min(W - 2, Math.floor(cx + r)), y0 = Math.max(top, Math.ceil(cy - r)), y1 = Math.min(bottom, Math.floor(cy + r)); if (x0 > x1 || y0 > y1) return;
  heap.x0 = Math.min(heap.x0, x0); heap.x1 = Math.max(heap.x1, x1); heap.y0 = Math.min(heap.y0, y0); heap.y1 = Math.max(heap.y1, y1);
  // my, mr: middle and size of the whole cloud. Its top is lighter and its belly darker
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x - cx) / r, dy = (y - cy) / r, q = 1 - dx * dx - dy * dy; if (q < 0) continue; const h = Math.sqrt(q), i = y * W + x, d = z + h * r; if (d <= depth[i]) continue; depth[i] = d; const l = dx * .46 - dy * .62 + h * .3 - (y - my) / mr * .5; tone[i] = l > .74 ? 4 : l > .4 ? 3 : l > .04 ? 2 : l > -.38 ? 1 : 0; who[i] = dark; }
}
function paint(o32, ramps, edge) {
  const { x0, x1, y0, y1 } = heap; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (depth[i] < -1e8) continue; const c = ramps[who[i]], rim = edge && (depth[i - 1] < -1e8 || depth[i + 1] < -1e8 || depth[i - W] < -1e8 || depth[i + W] < -1e8); o32[i] = rim ? edge[who[i]] : c[tone[i]]; }
}
const EDGE = ramp('#4a2f45 #432b42 #38263c #2b1e33 #231a2e');
// the way of the smoke: out of the chimney, up, and back over the train into the storm
const PATH = [[338, 80, 6], [335, 73, 8], [322, 68, 11], [302, 66, 14], [276, 65, 17], [246, 69, 17], [216, 76, 17], [186, 83, 15], [158, 90, 12], [134, 94, 8], [112, 97, 0]];
const along = (k) => { const f = clamp(k) * (PATH.length - 1), i = Math.min(PATH.length - 2, f | 0), q = f - i; return PATH[i].map((v, n) => mix(v, PATH[i + 1][n], q)); };
const shade = (x) => (x > 280 ? 0 : x > 232 ? 1 : x > 188 ? 2 : x > 150 ? 3 : 4);
function smoke(o32, t) {
  const every = .52, life = 8.5; clear();
  for (let n = Math.ceil((t - life) / every); n * every <= t; n++) {
    const a = (t - n * every) / life, [x, y, r] = along(a ** .88), up = (rnd(n) - .5) * r * .3, d = shade(x), low = x > 322 ? 81 : H;
    ball(x, y + up, r * .8, 0, d, 1, low, y, r); // one puff: a ball with a crown of smaller ones that turns slowly
    for (let q = 0; q < 7; q++) { const w = t * .16 + n * 2 + q * .9 + rnd(n * 7 + q) * .5, s = r * (.3 + rnd(n * 5 + q) * .24), out = r * (.62 + rnd(n * 11 + q) * .2), bx = x + Math.cos(w) * out * 1.15; ball(bx, y + up + Math.sin(w) * out * .86, s, r * (.1 + rnd(n * 3 + q) * .45), shade(bx + rnd(n + q * 13) * 26 - 13), 1, low, y, r); }
  }
  paint(o32, SMOKE, EDGE);
}
// steam at the wheels: comes out low, rolls back along the rails and is gone
const JETS = [[341, 191, 5.5, 34], [309, 191, 6, 40], [272, 191, 7.5, 60], [244, 190, 9, 66], [214, 190, 8, 64], [184, 189, 6, 54]];
function steam(o32, t) {
  clear(); JETS.forEach(([x, y, r, far], j) => { const every = .2, life = 1.5; for (let n = Math.ceil((t - life) / every - j * .37); (n + j * .37) * every <= t; n++) { const a = (t - (n + j * .37) * every) / life, k = n * 9 + j * 57, s = r * Math.sin(Math.PI * Math.min(1, a * .82 + .16)) * (.6 + rnd(k) * .45), px = x - a * far * (.8 + rnd(k + 1) * .4), py = y - 1 - s * .35 - a * 6 * rnd(k + 2), d = px > 225 ? 0 : px > 170 ? 1 : 2; ball(px, py, s, rnd(k + 3) * 4, d, 150, 192); ball(px + s * .7, py + s * .3, s * .6, 2 + rnd(k + 4) * 4, d, 150, 192); } });
  paint(o32, STEAM, null);
}
// the scarf: a strip of cloth, tied at the neck, the wave runs to its two ends
function scarf(o32, t) {
  const put = (x, y, c) => { o32[y * W + x] = SCARF[c]; };
  for (const [len, ph, dy, back] of [[24, -1.5, 2.5, 1], [32, 0, -3.5, 0]]) for (let s = 0; s <= len; s++) {
    const k = s / len, x = 250 - s, at = s * .27 - t * 8 + ph, y = 124.5 + dy * k * k + Math.sin(at) * 3 * k ** .8 + Math.sin(s * .12 - t * 2.7) * 1.2 * k, h = k > .93 ? 1 : k > .6 ? 2 : k > .25 ? 3 : 4, y0 = Math.round(y - h / 2), fold = Math.cos(at) * Math.min(1, k * 3); // where the cloth turns away from the sun it is darker
    put(x, y0 - 1, 0); put(x, y0 + h, 0); for (let q = 0; q < h; q++) put(x, y0 + q, back || fold < -.55 ? 1 : fold > .45 && q < h - 1 ? 3 : q === h - 1 && h > 2 ? 1 : 2); if (s === len) put(x - 1, y0, 0);
  }
}
// a new bolt every time: it falls from the clouds, breaks to the side and grows branches
function strike() {
  const list = new Map(), x0 = 18 + Math.random() * 165, y0 = 18 + Math.random() * 40, put = (x, y, s) => { x |= 0; y |= 0; const i = y * W + x; if (x > 1 && x < 225 && y > 1 && glow[i] > 20) list.set(i, Math.max(s, list.get(i) || 0)); };
  const arm = (x, y, dir, n, s) => { while (n > 0) { const l = 4 + Math.random() * 8, nx = x + dir * l * (.3 + Math.random() * .7) + (Math.random() - .5) * 9, ny = y + l * (.5 + Math.random() * .6), m = Math.max(Math.abs(nx - x), Math.abs(ny - y)) | 0; for (let q = 0; q <= m; q++) put(mix(x, nx, q / m), mix(y, ny, q / m), s); x = nx; y = ny; n -= l; if (s > .5 && Math.random() < .42) arm(x, y, Math.random() < .5 ? -1.3 : 1.3, 8 + Math.random() * 20, .45); } };
  arm(x0, y0, Math.random() < .5 ? -.7 : .7, 50 + Math.random() * 55, 1); const near = [], pts = [...list.keys()].filter((_, n) => n % 5 === 0).map((i) => [i % W, (i / W) | 0]);
  for (let y = 0; y < 184; y++) for (let x = 0; x < 250; x++) { const i = y * W + x; if (!glow[i]) continue; let d = 1e9; for (const [a, b] of pts) d = Math.min(d, (a - x) ** 2 + (b - y) ** 2); d = Math.sqrt(d); if (d < 85) near.push(i, (1 - d / 85) ** 1.6 * glow[i] / 255); } return { list, near, t: 0 };
}
let fire, glow;
function prepare(img, mask) {
  src = pixels(img); const m = pixels(mask).data; base = new Uint32Array(src.data.buffer); out = sc.createImageData(W, H); fire = []; glow = new Uint8Array(N); for (let i = 0; i < N; i++) { if (m[i * 4] === 3) fire.push(i); glow[i] = m[i * 4 + 1]; }
}
const light = (o, i, r, g, b) => { i *= 4; o[i] = Math.min(255, o[i] + r); o[i + 1] = Math.min(255, o[i + 1] + g); o[i + 2] = Math.min(255, o[i + 2] + b); };
function draw(t, dt) {
  const o = out.data, o32 = new Uint32Array(o.buffer); o32.set(base); t += 20;
  if (!still && t - 20 > next) { flash = strike(); next = t - 20 + 3 + Math.random() * 5; }
  if (flash) { flash.t += dt; const k = flash.t, f = k < .09 ? 1 : k < .17 ? .3 : k < .26 ? .9 : Math.max(0, .8 * (1 - (k - .26) / .55)), c = src.data, { list, near } = flash; if (f <= 0) flash = null; else { const lv = Math.ceil(f * 6) / 6; for (let n = 0; n < near.length; n += 2) { const q = near[n] * 4, s = near[n + 1] * lv; light(o, near[n], Math.max(0, c[q] - 22) * 1.8 * s, Math.max(0, c[q + 1] - 18) * 1.7 * s, Math.max(0, c[q + 2] - 32) * 1.9 * s); } if (k < .5) for (const [i, s] of list) o32[i] = s > .5 ? (k < .26 ? 0xfffff0fb : 0xfff58be0) : (k < .26 ? 0xfff58be0 : 0xffb0488f); } }
  const heat = Math.round(Math.sin(t * 5) * 2 + Math.sin(t * 13.7) * 2) * 6; for (const i of fire) light(o, i, heat, heat * .8, heat * .2); // the fire only gets brighter and darker
  smoke(o32, t); steam(o32, t); scarf(o32, t);
  if (!still && Math.random() < dt * 5) sparks.push({ x: 332 + Math.random() * 12, y: 79, vx: -24 - Math.random() * 34, vy: -12 - Math.random() * 16, l: 1 + Math.random() * 1.6 });
  for (const s of sparks) { s.l -= dt; s.x += s.vx * dt; s.y += (s.vy + Math.sin(t * 6 + s.x * .2) * 9) * dt; const x = s.x | 0, y = s.y | 0; if (x > 0 && y > 0 && x < W && y < H) o32[y * W + x] = s.l > .9 ? 0xff61e7fe : s.l > .4 ? 0xff2276f7 : 0xff3326a2; }
  sparks = sparks.filter((s) => s.l > 0); sc.putImageData(out, 0, 0);
}

Promise.all([load('art/title.png'), load('art/title-mask.png')]).then(([a, b]) => {
  prepare(a, b); let last = 0, t = 0, was = '';
  const loop = (now) => { if (box.hidden) return; requestAnimationFrame(loop); fit(); const dt = Math.min(.12, (now - last) / 1000); if (dt < .068 && was === layout) return; if (still && was === layout) return; last = now; t += dt; was = layout; draw(t, dt); };
  requestAnimationFrame(loop); cv.classList.add('on'); window.titleArt = { draw, strike: () => { flash = strike(); } };
}).catch(() => box.classList.add('noart')); // without the picture the title shows your train, as before
