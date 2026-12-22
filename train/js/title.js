// The picture behind the title: one small pixel picture, drawn again about 14 times a second with a little life in it.
// art/title-mask.png says what moves: 1 smoke, 2 steam at the wheels, 3 fire, 4 storm sky, 10 and up lightning bolts.
const cv = document.querySelector('#art'), logo = document.querySelector('.title h1 img'), box = document.querySelector('#screen'), W = 416, H = 234;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
cv.width = W; cv.height = H; const sc = cv.getContext('2d'); // the browser makes it bigger with hard pixels (image-rendering)
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H); };
let src, out, base, moving, bolts, boltAt, sparks = [], next = 1.2, flash = null, layout = '';

function fit() {
  const w = innerWidth, h = innerHeight, tall = w / h < 1.35, key = w + 'x' + h + '@' + devicePixelRatio; if (key === layout) return; layout = key;
  // wide: fill the screen, keep the engine on the right. Tall: the engine on top, the title and buttons under it.
  const s = tall ? Math.max(w / W, Math.min(w / 204, h * (h < 640 ? .48 : .62) / H)) : Math.max(w / W, h / H), iw = W * s, ih = H * s;
  cv.style.cssText = `width:${iw}px;height:${ih}px;left:${w - iw}px;top:${tall ? 0 : (h - ih) * .7}px`; box.classList.toggle('tall', tall); box.style.setProperty('--art', ih + 'px');
  // the logo only in whole steps, so all its pixels are the same size
  const room = Math.min(tall ? w - 40 : w * .43, w > 1100 ? 530 : 440), high = h * (tall ? .28 : h < 460 ? .36 : .44), d = devicePixelRatio, n = Math.max(1, Math.floor(Math.min(room / 258, high / 157) * d)); logo.style.width = 258 * n / d + 'px';
}
function prepare(img, mask) {
  src = pixels(img); const m = pixels(mask).data; base = new Uint32Array(src.data.buffer); out = sc.createImageData(W, H); const kind = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) kind[i] = m[i * 4];
  moving = { smoke: [], fire: [], kind }; bolts = {};
  for (let i = 0; i < W * H; i++) { const k = kind[i]; if (k === 1 || k === 2) moving.smoke.push(i); else if (k === 3) moving.fire.push(i); else if (k > 9) (bolts[k] ||= []).push(i); }
  // how strongly each bolt lights the clouds around it
  boltAt = Object.values(bolts).map((list) => { const near = []; for (let y = 0; y < 190; y++) for (let x = 0; x < 230; x++) { const i = y * W + x; if (kind[i] !== 4 && kind[i] < 10) continue; let d = 1e9; for (const j of list) { const dx = x - j % W, dy = y - (j / W | 0), q = dx * dx + dy * dy; if (q < d) d = q; } d = Math.sqrt(d); if (d < 70) near.push(i, (1 - d / 70) ** 1.3); } return { list, near }; });
}
const light = (o, i, r, g, b) => { i *= 4; o[i] = Math.min(255, o[i] + r); o[i + 1] = Math.min(255, o[i + 1] + g); o[i + 2] = Math.min(255, o[i + 2] + b); };

function draw(t, dt) {
  const o = out.data, o32 = new Uint32Array(o.buffer), { smoke, fire, kind } = moving; o32.set(base);
  // smoke and steam roll to the left inside their outline: two copies, half a turn apart, take over from each other
  for (const i of smoke) {
    const x = i % W, y = (i / W) | 0, k = kind[i], sp = k === 1 ? 11 : 9, c = t * (k === 1 ? .42 : .9) + Math.sin(x * .05) * .12, a = c % 1, b = (c + .5) % 1, w = Math.abs(a * 2 - 1), th = src.data[i * 4 + 1] / 255; // bright parts change first, so whole puffs change and not single pixels
    const f = w > .15 + th * .7 ? b : a, dx = Math.round((f - .5) * sp), dy = Math.round(Math.sin(x * .16 + t * 1.3) * (k === 1 ? 1.2 : .7) - (k === 1 ? (f - .5) * 2 : 0)); let j = i + dx - dy * W; if (kind[j] !== k) j = i + (dx >> 1); if (kind[j] === k) o32[i] = base[j];
  }
  // the fire in the cab
  const heat = Math.sin(t * 9) * 9 + Math.sin(t * 23.7) * 9;
  for (const i of fire) { const x = i % W, y = (i / W) | 0, j = i + W * Math.round(1.5 + Math.sin(x * 1.7 + t * 7) * 1.6 + Math.sin(y * .8 + t * 11)); if (kind[j] === 3) o32[i] = base[j]; light(o, i, heat, heat * .7, 0); }
  // the scarf in the wind
  for (let x = 219; x < 247; x++) { const amp = Math.min(1.7, (247 - x) / 10), d = Math.round(Math.sin(x * .42 + t * 9) * amp); if (d) for (let y = 119; y < 134; y++) o32[y * W + x] = base[(y + d) * W + x]; }
  // lightning: the bolts are dark until one strikes
  for (const b of boltAt) for (const i of b.list) { const q = i * 4; o[q] *= .62; o[q + 1] *= .7; o[q + 2] *= .66; }
  if (!still && t > next) { flash = { b: boltAt[Math.random() * boltAt.length | 0], t: 0 }; next = t + 2.5 + Math.random() * 4.5; }
  // the clouds light up, the dark between them stays dark
  if (flash) { flash.t += dt; const f = Math.max(0, 1 - flash.t / .7) * (flash.t > .12 && flash.t < .2 ? .45 : 1), { list, near } = flash.b; for (let n = 0; n < near.length; n += 2) { const s = near[n + 1] * f; const q = near[n] * 4, c = src.data; if (s) light(o, near[n], Math.max(0, c[q] - 26) * 1.7 * s, Math.max(0, c[q + 1] - 20) * 1.8 * s, Math.max(0, c[q + 2] - 36) * 1.7 * s); } for (const i of list) light(o, i, 190 * f, 170 * f, 200 * f); if (!f) flash = null; }
  // sparks out of the chimney
  if (!still && Math.random() < dt * 7) sparks.push({ x: 334 + Math.random() * 10, y: 80, vx: -24 - Math.random() * 34, vy: -12 - Math.random() * 16, l: 1 + Math.random() * 1.6 });
  for (const s of sparks) { s.l -= dt; s.x += s.vx * dt; s.y += (s.vy + Math.sin(t * 6 + s.x * .2) * 9) * dt; const x = s.x | 0, y = s.y | 0; if (x > 0 && y > 0 && x < W && y < H) o32[y * W + x] = s.l > .9 ? 0xff61e7fe : s.l > .4 ? 0xff2276f7 : 0xff3326a2; }
  sparks = sparks.filter((s) => s.l > 0);
  sc.putImageData(out, 0, 0);
}

Promise.all([load('art/title.png'), load('art/title-mask.png')]).then(([a, b]) => {
  prepare(a, b); let last = 0, t = 0, was = '';
  const loop = (now) => { if (box.hidden) return; requestAnimationFrame(loop); fit(); const dt = Math.min(.12, (now - last) / 1000); if (dt < .068 && was === layout) return; if (still && was === layout) return; last = now; t += dt; was = layout; draw(t, dt); };
  requestAnimationFrame(loop); cv.classList.add('on'); window.titleArt = { draw, strike: (n) => { flash = { b: boltAt[n], t: 0 }; } };
}).catch(() => box.classList.add('noart')); // without the picture the title shows your train, as before
