// Doing nothing must never win: with and without crew, with a weak and a strong train, also after many tries.   node train/test/idle.cjs [world]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MT = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), worlds = process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3, 4], SETS = { crew: [1, 1, 0], strong: [3, 1, 0], strongalone: [3, 0, 0], lostoften: [1, 1, 7], alone: [1, 0, 0] }; let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
  await p.goto(`http://localhost:${srv.address().port}/?test&manual&q=0`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  for (const w of worlds) for (const [set, [lv, crew, again]] of Object.entries(SETS)) for (const l of [2]) for (const h of [0, 1]) {
    const r = await p.evaluate(([w, l, h, lv, crew, again]) => { const { S, G } = T; T.reset(h); Object.assign(S, { world: w, leg: l, seed: 5 }); S.train = ['engine', 'tender', 'sleeper', 'storage', 'workshop', 'cannon', 'lookout', 'generator'].map((k) => T.unit(k, lv)); S.again = again; if (crew) S.crew = ['mia', 'finn', 'otto', 'rosa']; document.querySelector('#screen').hidden = true; T.begin(); G.state = 'play';
      let t = 0, min = 999, why = ''; const say = G.hud.text.bind(G.hud); G.hud.text = (a, ...q) => { why ||= a; return say(a, ...q); }; while (G.state === 'play' && t < 600) { T.step(1 / 30); t += 1 / 30; min = Math.min(min, S.gap); } G.hud.text = say; const o = { t: Math.round(t), D: S.D | 0, len: G.sEnd | 0, min: min | 0, coal: S.coal, hp: S.hp | 0, state: G.state, why }; G.closeMenu?.(); return o; }, [w, l, h, lv, crew, again]);
    if (/Found|station|letter/i.test(r.why) || r.t >= 600) bad++;
    console.log(`w${w} ${set} leg${l} ${h ? 'hard' : 'calm'}`, JSON.stringify(r));
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
