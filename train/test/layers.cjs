// Nobody is ever half in front of and half behind something: people and small things are flat layers, and no two of them that meet share a layer;
// and no part of the train cuts through the layers in which people walk.
// node train/test/layers.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MT = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
  p.on('pageerror', (e) => ok(false, 'error: ' + e.message)); await p.goto(`http://localhost:${srv.address().port}/?test&manual&q=0`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  // the train: which parts are inside the layers of the people?
  const cut = await p.evaluate(async () => {
    const at = (f) => import(new URL(f, location.href.split('?')[0])), { parts, has } = await at('js/assets.js'), { LANES: L, UNITS } = await at('js/data.js'), out = [];
    const clip = (tri, lo, hi) => { let P = tri; for (let i = 0; i < 3 && P.length; i++) for (const s of [1, -1]) { const lim = s > 0 ? hi[i] : lo[i], O = []; P.forEach((p, j) => { const q = P[(j + 1) % P.length], a = s * (lim - p[i]), b = s * (lim - q[i]); if (a >= 0) O.push(p); if (a * b < 0) O.push(p.map((w, n) => w + (q[n] - w) * a / (a - b))); }); P = O; } return P; };
    const look = (name, what, lo, hi, dz = 0) => { let n = 0, w = 0; for (const [g, , m] of parts(name)) { if (m === 'paint') continue; const q = g.attributes.position, ix = g.index; for (let i = 0; i < ix.count; i += 3) { const c = clip([0, 1, 2].map((k) => { const v = ix.getX(i + k); return [q.getX(v), q.getY(v), q.getZ(v) + dz]; }), lo, hi); if (c.length) { n++; for (const v of c) w = Math.max(w, v[1] - lo[1]); } } } if (n && w > .15) out.push(`${name} (${what}, up to ${w.toFixed(2)} high)`); };
    const back = L.crew - .14, front = L.in + .03, low = L.roof - L.foe - .17, m = .02;
    for (const k of [...Object.keys(UNITS), 'engine']) { if (!has(k)) continue; const e = k === 'engine'; look(k, 'inside', [e ? -5.9 : -4.1, 1.36, back], [e ? -3.2 : 4.1, 2.95, front]); if (!e && k !== 'cannon' && k !== 'tender') look(k, 'on the roof', [-3.6, 4.3, low], [3.6, 6.05, L.roof + m]); if (k !== 'tender') for (const x of [-4.05, 3.75]) if (!e) look(k, 'on the ladder', [x, 1.4, L.climb - m], [x + .3, 6, L.climb + .13]); }
    look('gun', 'cannon', [-9, 0, low + .9], [9, 9, 9]); look('hook', 'post', [-9, 0, low - L.post], [9, 9, 9]); look('spikes', 'broken roof', [-9, .1, (low + .8) / .7], [9, 9, 9]); look('beams', 'inside, broken', [-9, .3, (back + .3) / .42], [9, 9, 9]); return out;
  });
  ok(!cut.length, 'no part of the train cuts through people' + (cut.length ? ': ' + cut.join(', ') : ''));
  // the game: everything that meets
  for (const w of [0, 1, 2, 3, 4]) {
    const r = await p.evaluate(async (w) => {
      const { LANES: LN } = await import(new URL('js/data.js', location.href.split('?')[0])), hits = {}, kinds = new Set(); T.reset(0); Object.assign(T.S, { world: w, leg: 3, seed: 7 + w, fire: 50, v: 10, coal: 9, hp: 100, crew: ['mia', 'finn', 'otto', 'rosa'] }); T.S.train = ['engine', 'tender', 'sleeper', 'storage', 'cannon', 'lookout', 'crane'].map((k) => T.unit(k)); document.querySelector('#screen').hidden = true; T.begin(); T.G.state = 'play';
      const G = T.G, P = G.player, L = G.life; G.leg.events = [{ t: 'hooks', s: 120, n: 3 }]; G.leg.zeds = 0; T.begin({ leg: G.leg }); G.state = 'play'; const D0 = T.S.D;
      const V = P.r.o.position.constructor, wz = (o) => o.getWorldPosition(new V());
      const see = () => {
        const A = [{ n: 'you', o: P.r.o, h: 3.2, w: .4 }, ...L.foes.filter((f) => f.st === 'walk' && f.t > .8 || f.st === 'ground').map((f) => ({ n: 'foe', o: f.r.o, h: 1.9, w: .4, k: f.kind })), ...G.crew.m.filter((c) => c.st !== 'jump').map((c) => ({ n: 'crew', o: c.r.o, h: 1.9, w: .4 })), ...G.props().map((q) => ({ n: q.hook ? 'sack' : q.k, o: q.o, h: .7, w: .45, still: 1 })), ...G.spots.L.map((q) => ({ n: q.k, o: q.o, h: 1.2, w: .8, still: 1 })), ...L.bombs.filter((q) => q.st === 'lie').map((q) => ({ n: 'bomb', o: q.o, h: .6, w: .3, still: 1 }))]; if (G.crew.guest) A.push({ n: 'guest', o: G.crew.guest.r.o, h: 1.9, w: .4 }); if (G.npc) A.push({ n: 'npc', o: G.npc.r.o, h: 1.9, w: .4 });
        for (const q of A) { q.p = wz(q.o); kinds.add(q.n); } for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.still && b.still || a.n === 'foe' && b.n === 'foe') continue; if (Math.abs(a.p.x - b.p.x) > a.w + b.w || a.p.y > b.p.y + b.h || b.p.y > a.p.y + a.h) continue; if (Math.abs(a.p.z - b.p.z) < .035) hits[[a.n, b.n].join(' + ')] = `${a.p.z.toFixed(2)} / ${b.p.z.toFixed(2)}`; }
      };
      const go = (n, f) => { for (let i = 0; i < n; i++) { T.S.hp = 100; T.S.gap = 250; f?.(i); T.step(1 / 30); G.state = 'play'; see(); } };
      // on the roof under the sacks, with attackers and bombs around you; then inside; then on the ground of the station
      for (const y of [4.2, 1.2]) { for (let i = 0; i < 6; i++) { const e = L.foe(['raider', 'torcher', 'bruiser'][i % 3], -30 + i * 2, y, .3); e.st = 'walk'; e.hp = 9999; e.t = 0; } P.place(-24, y); if (y > 3) for (let i = 0; i < 3; i++) L.bomb(-26 + i, 7, .4, -26 + i * 1.5, null, 'bomb', 4); go(150, (i) => { P.x = -30 + i * .11; if (i % 40 === 0) P.vy = 7; }); for (const e of L.foes) e.gone = true; L.bombs.forEach((q) => { q.gone = true; }); L.step(0); }
      T.S.D = 112; P.place(-18, 4.2); go(160);          // 3.2: as high as you reach when you jump
      T.S.D = G.sEnd - 5; T.step(1 / 60); const at = P.x; go(400, (i) => { T.S.D = G.sEnd + 2; G.v = T.S.v = 0; Object.assign(P, { on: 'ground', y: -.28, z: LN.ground }); P.x = -2 + i * .2; });
      return { hits, kinds: [...kinds] };
    }, w); ok(!Object.keys(r.hits).length, `world ${w}: ${r.kinds.length} kinds, all in their own layer (${r.kinds.join(', ')})` + (Object.keys(r.hits).length ? ' BUT ' + JSON.stringify(r.hits) : ''));
  }
  await b.close(); srv.close(); console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
})();
