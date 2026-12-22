// Is anything missing in the picture? Draws random moments twice, once with only what is in frame and once with everything, and compares every pixel: node test/view.cjs W H [seed] [moments]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MT = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' }; const [W, H, seed, N] = [+process.argv[2] || 1280, +process.argv[3] || 720, +process.argv[4] || 1, +process.argv[5] || 60];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/?test&manual&q=${process.env.Q || 2}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  const r = await p.evaluate(async ({ N, seed }) => {
    let a = seed * 7919; const rnd = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }, pick = (l) => l[rnd() * l.length | 0], gl = T.R.getContext(), W = T.G.world, out = { bad: [], tris: 0, all: 0, calls: 0, builds: 0, frames: 0 };
    document.querySelector('#screen').hidden = true; const shot = () => { T.render(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
    const D = () => T.G.hold ?? T.S.D, take = W.view.take.bind(W.view); W.view.take = (...q) => { out.builds++; take(...q); };
    for (let i = 0; i < N; i++) {
      if (i % 4 === 0) { T.reset(0); const w = i / 4 % 3; Object.assign(T.S, { world: w, leg: rnd() * 6 | 0, seed: rnd() * 1e6 | 0, coal: 60, seen: { 'boss-chief': 1, 'boss-iron': 1, 'boss-plough': 1 } }); T.S.train = ['engine', 'tender', 'sleeper', 'storage', 'workshop', 'cannon', 'lookout'].slice(0, 3 + rnd() * 5 | 0).map((k) => T.unit(k)); T.begin(); T.S.gap = 480; }
      const L = T.G.leg, ev = pick(L.events.filter((e) => ['bridge', 'tunnel'].includes(e.t))); T.S.D = rnd() < .3 ? L.len - 40 + rnd() * 100 : ev && rnd() < .5 ? ev.s - 50 + rnd() * 120 : rnd() * L.len; L.events.forEach((e, j) => { T.S.done[j] = 1; }); const P = T.G.player, n = T.S.train.length; P.x = -4 - rnd() * (n * 9); P.y = rnd() < .5 ? 4.12 : 1.2; T.G.v = 12; T.G.state = 'play';
      // the picture may come at any moment of the choice: ride on a little, with the camera moving
      for (let q = 0, m = 3 + rnd() * 40; q < m; q++) { T.S.hp = 100; T.S.gap = 480; T.S.fire = 80; T.step(1 / 40); out.frames++; if (T.G.state !== 'play') { T.hud.close?.(); T.G.state = 'play'; } }
      const one = shot(); out.tris += T.R.info.render.triangles; out.calls = Math.max(out.calls, T.R.info.render.calls); W.all = true; W.view.on = false; W.update(D(), T.cam); const two = shot(); out.all += T.R.info.render.triangles; W.all = false; W.view.on = false; W.update(D(), T.cam);
      let bad = 0; for (let q = 0; q < one.length; q += 4) if (Math.abs(one[q] - two[q]) + Math.abs(one[q + 1] - two[q + 1]) + Math.abs(one[q + 2] - two[q + 2]) > 6) bad++; if (bad) out.bad.push([T.S.world, T.S.leg, T.S.seed, Math.round(T.S.D), Math.round(P.x), bad]);
    }
    out.tris = Math.round(out.tris / N); out.all = Math.round(out.all / N); return out;
  }, { N, seed });
  const ok = !r.bad.length && !errs.length; console.log(ok ? '  ok  ' : ' FAIL ', `${W}x${H}: ${N} moments, nothing missing`, JSON.stringify(r), errs.slice(0, 3)); await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})().catch((e) => { console.log(' FAIL ', e.message.slice(0, 600)); process.exit(1); });
