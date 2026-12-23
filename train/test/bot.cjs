// A bot plays the whole game with the real keys, leg after leg, and reports everything strange on the way.
// node train/test/bot.cjs [calm|hard] [seed] [seconds] [reload]     WORLD=2 starts in the third world with a decent train
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MT = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
const hard = process.argv[2] === 'hard', seed = +process.argv[3] || 1, limit = (+process.argv[4] || 75) * 1000;
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), bad = [];
  p.on('pageerror', (e) => bad.push('ERROR ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', (m) => { if (m.type() === 'error') bad.push('CONSOLE ' + m.text().slice(0, 200)); });
  const open = async () => { await p.goto(`http://localhost:${srv.address().port}/?test&manual&q=0`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); };
  await open(); await p.evaluate(([h, s, w]) => { T.reset(h); T.S.seed = s; if (w) { T.S.world = w; T.S.train = ['engine', 'tender', 'sleeper', 'storage', 'workshop', 'cannon'].map((k) => T.unit(k, k === 'engine' ? 2 : 1)); Object.assign(T.S.gear, { wrench: 2, bow: 1, shovel: 2 }); } T.save(); }, [hard, seed, +process.env.WORLD || 0]); await open();
  const install = () => p.evaluate(async () => {
    const { K, inp } = await import(new URL('js/input.js', location.href.split('?')[0])), D = await import(new URL('js/data.js', location.href.split('?')[0])), St = await import(new URL('js/state.js', location.href.split('?')[0]));
    const G = T.G, S = T.S, W = window.W = { log: [], says: {}, lost: {}, foeT: new Map(), stuck: 0 }; const say = G.hud.say.bind(G.hud); G.hud.say = (t, s) => { W.says[t] = (W.says[t] || 0) + 1; say(t, s); };
    document.querySelector('#screen').hidden = true; document.querySelector('#ui').hidden = false; T.back(); T.begin(); if (S.at === 'stop') T.stopMenu();
    const st0 = G.odd.start.bind(G.odd); G.odd.start = (k) => { (W.odds ||= {})[k] = (W.odds[k] || 0) + 1; return st0(k); };
    const strange = (t) => { t = `w${S.world} leg${S.leg} D${S.D | 0}: ${t}`; if (W.log.length < 40 && !W.log.some((q) => q.split(': ')[1] === t.split(': ')[1])) W.log.push(t); };
    const tap = (k) => inp.pressed.add(k); let n = 0; const pulse = (k) => { if (n % 8 < 5) K.add(k); };
    const go = (x, tol = .35) => { const d = x - G.player.x; if (Math.abs(d) > tol) K.add(d > 0 ? 'KeyD' : 'KeyA'); return Math.abs(d) <= tol; };
    const clampX = (x) => Math.max(G.train.tail, Math.min(-6, x)); const gate = (x) => G.train.gate(x), lad = (i) => -5.78 - 8 * i;
    const level = (roof) => { const P = G.player; W.dir = roof; if (P.on === 'climb') { K.add(roof ? 'KeyW' : 'KeyS'); return false; } if (roof === P.y > 3) return true; let i = gate(P.x).i; if (roof && i === 1 && G.train.n > 3) i = 2; if (go(lad(i), .3)) pulse(roof ? 'KeyW' : 'KeyS'); return false; };
    const menu = () => {
      const m = document.querySelector('#menu'); if (G.hud.menu === 'text') { const h = m.querySelector('h2')?.textContent || ''; if (/^Mission/.test(h)) { W.jobs ||= {}; const q = m.querySelector('p b').textContent; (W.jobs[q] ||= [0, 0])[/done/.test(h) ? 0 : 1]++; } m.querySelector('[data-deal]:not([disabled])')?.click(); if (G.hud.menu !== 'text') return; m.querySelector('[data-go]').click(); return; }
      if (G.hud.menu === 'train') { if (!G.hud.stop) { m.querySelector('[data-x]').click(); return; }
        for (const [tab, sel] of [['wagons', '[data-unit]:not([disabled])'], ['gear', '[data-gear]:not([disabled])']]) { G.hud.train(tab, G.hud.stop); for (let i = 0; i < 4; i++) { const q = document.querySelector('#menu ' + sel); if (!q) break; q.click(); } }
        G.hud.train('track', G.hud.stop); const c = document.querySelectorAll('#menu [data-track]'); if (!c.length) strange('no track to choose'); c[S.leg % c.length].click(); return; }
      strange('menu open: ' + G.hud.menu); G.closeMenu();
    };
    const play = () => {
      const P = G.player, t = G.train, L = G.leg, ev = L.events.filter((e, i) => !S.done[i]).map((e) => ({ ...e, d: e.s - S.D })); 
      const foes = G.life.foes.filter((f) => !f.car && f.st === 'walk'), tun = L.events.some((e) => e.t === 'tunnel' && e.s - S.D < 170 && e.s + e.len > S.D + t.tail - 5);
      if (L.world === 1 && L.events.some((e) => e.t === 'bridge' && !e.burn && e.s - S.D < 45 && e.s + e.len > S.D + t.tail) && G.v > 8.5) K.add('KeyQ'); if (G.block && G.block.x < 50 && G.v > 6) K.add('KeyQ'); if (S.fire > 97) K.add('KeyQ');
      if (P.on === 'ground') { const s = S.D + P.x; if (P.x < t.tail + 14 && !G.halt || G.leaving) { if (go(gate(P.x + 2).x, .8)) K.add('KeyW'); return; } if (G.halt) { if (G.npc && !S.seen['gift' + S.world]) { if (go(G.npc.s - S.D, 1)) tap('use'); } else if (go(gate(P.x).x, .8)) K.add('KeyW'); return; }
        if (G.cold && S.warm < 42 || W.fireT) { W.fireT = S.warm < 85; const f = G.world.fires.map((q) => q + G.world.shift - S.D).sort((a, c) => Math.abs(a - P.x) - Math.abs(c - P.x))[0]; if (f !== undefined && f - P.x > -12 && f - P.x < 25) go(f, 1); else { W.fireT = 0; if (go(gate(P.x + 1).x, .8)) K.add('KeyW'); } return; }
        const gu = G.crew.guest; if (gu && gu.s > s - 4 && gu.s - s < 14) { if (go(gu.s - S.D, 1)) tap('use'); return; }
        const sp = G.spots.here(5); if (sp && P.x > t.tail + 16) { if (go(G.spots.at(sp) - S.D, .7)) K.add('KeyE'); return; }
        const l = T.props().filter((q) => q.loot && q.s > s - 3 && q.s - S.D < 6).sort((a, c) => a.s - c.s)[0]; if (l) { if (go(l.s - S.D, .7)) K.add('KeyE'); } else if (go(gate(P.x).x, .8)) K.add('KeyW'); return; }
      if (G.cold && P.on === 'train') { if (S.warm < 25) W.chill = 1; if (S.warm > 85 || !W.chill) W.chill = 0; else if (!foes.some((f) => Math.abs(f.x - P.x) < 3 && Math.abs(f.y - P.y) < 1.5)) { if (level(false)) { const z = S.train.findIndex((u) => u.k === 'sleeper' && u.hp > 0), sx = -10 - (z - 1) * 8; if (z > 0 && Math.abs(sx - P.x) < Math.abs(-4 - P.x)) go(sx, 2); else go(-4.2, .8); } return; } }
      const bomb = G.life.bombs.filter((q) => q.st !== 'back' && Math.abs(q.x - P.x) < 9)[0];
      { const od = G.odd.L.find((q) => q.near && (q.there || q.k === 'bomb' || q.k === 'runaway' && q.x > t.tail && q.x < 2)); if (od && P.on === 'train' && !foes.length && !tun) { const at = od.k === 'bomb' ? od.x : gate(clampX(od.x)).x; if (level(false) && go(at, 1)) { if (G.near?.tap) tap('use'); else K.add('KeyE'); } return; } }
      if (P.on === 'climb') { K.add(W.dir && !tun ? 'KeyW' : 'KeyS'); return; }
      if (foes.length) { const f = foes.sort((a, c) => Math.abs(a.x - P.x) + Math.abs(a.y - P.y) * 4 - Math.abs(c.x - P.x) - Math.abs(c.y - P.y) * 4)[0]; if (!(tun && f.y > 3) && (Math.abs(f.y - P.y) < 1.5 || level(f.y > 3))) { go(f.x, 1.2); if (Math.abs(f.x - P.x) < 2) tap('hit'); return; } if (!tun) return; }
      const slow = K.has('KeyQ') || (L.world === 1 && L.events.some((e) => e.t === 'bridge' && !e.burn && e.s - S.D < 60 && e.s + e.len > S.D + t.tail)); 
      const h = T.props().find((q) => q.hook && !q.got && q.s - S.D < 190 && q.s - S.D > P.x - 2); if (h && !tun && !slow && S.fire > 22 && S.coal < St.stat.coal() - 4) { if (level(true)) { go(-18.8, 2); if (h.s - S.D - P.x < G.v * .27 + .6) tap('jump'); } return; }
      if (S.fire < (slow ? 12 : 50) && S.coal >= 1) { if (level(false) && go(-3.6, .5)) K.add('KeyE'); return; }
      if (G.life.boss?.alive && !tun) { if (level(true)) { if (bomb) { go(bomb.x, 1.4); if (Math.abs(bomb.x - P.x) < 2.2) tap('hit'); } else go(-18.8, 2); } return; }
      const fi = S.train.findIndex((u) => u.fire > 0); if (fi >= 0) { if (level(false) && t.unitAt(P.x) !== fi) go(fi ? -10 - (fi - 1) * 8 : -4.8, 1); else if (P.y < 3 && P.on === 'train') K.add('KeyE'); return; }
      const vi = G.vines.on ? S.train.findIndex((u) => u.vine > .5) : -1; if (vi > 0 && !tun) { if (level(false) && t.unitAt(P.x) !== vi) go(-10 - (vi - 1) * 8, 2); else if (P.y < 3 && P.on === 'train') K.add('KeyE'); return; }
      if (G.canLeave() && !G.leaving && !G.halt && S.gap > 60) { if (level(false) && go(gate(P.x).x, .6)) pulse('KeyS'); return; }
      if (G.halt) { if (G.npc && !S.seen['gift' + S.world]) { if (level(false) && go(gate(P.x).x, .6)) pulse('KeyS'); } else if (level(false) && go(-3.8)) K.add('KeyE'); return; }
      if (!slow && S.fire < 70 && S.coal >= 1) { if (level(false) && go(-3.6, .5)) K.add('KeyE'); return; }
      const w = S.train.findIndex((u) => St.wear(u)); if (w >= 0) { if (level(false) && go(w ? -10 - (w - 1) * 8 + 2 : -4.8, .8)) K.add('KeyE'); return; } level(false);
    };
    let last = '', same = 0, hx = 0, ht = 0;
    W.run = (ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { n++;
      K.clear(); const D0 = S.D, st = G.state, P = G.player; if (st === 'play') play(); else if (st === 'menu') { menu(); }
      const f0 = S.stats.falls; T.step(1 / 30); if (G.storm.on) W.sg = Math.min(W.sg ?? 999, S.gap); else if (W.sg !== undefined) { (W.near ||= []).push(Math.round(W.sg)); W.sg = undefined; } if (S.stats.falls > f0) { const why = document.querySelector('#menu h2')?.textContent; const q = `w${S.world}.${S.leg} ${why} at ${(D0 / 100 | 0) * 100}`; W.lost[q] = (W.lost[q] || 0) + 1; } if (n % 400 === 0) T.render();
      for (const [k, v] of Object.entries({ x: P.x, y: P.y, z: P.z, D: S.D, fire: S.fire, coal: S.coal, gap: S.gap, hp: S.hp, warm: S.warm, v: G.v, sEnd: G.sEnd })) if (!Number.isFinite(v)) { strange('not a number: ' + k); return 'stop'; }
      for (const k in S.mats) if (S.mats[k] < 0 || S.mats[k] % 1 || S.mats[k] > St.stat.cap()) strange(`cargo ${k} is ${S.mats[k]}`); if (S.coal > St.stat.coal() + .01) strange('more coal than fits ' + S.coal + '/' + St.stat.coal());
      if (P.y < -.5) strange('player under the ground'); if (P.on === 'train' && P.y < 1) strange('player below the floor'); if (G.state === 'play' && P.on !== 'ground' && (P.x < G.train.tail - .6 || P.x > 4.5)) strange('player off the train');
      if (new Set(S.train.map((u) => u.k)).size !== S.train.length) strange('two of the same wagon ' + S.train.map((u) => u.k));
      for (const f of G.life.foes) { if (!Number.isFinite(f.x + f.y)) strange('foe position'); if (f.st === 'walk') { const q = W.foeT.get(f) || 0; W.foeT.set(f, q + 1); if (q === 30 * 120) strange(`foe ${f.kind} alive for 2 min at x${f.x.toFixed(1)} y${f.y.toFixed(1)}, you x${P.x.toFixed(1)} y${P.y.toFixed(1)} ${P.on}`); } }
      if (G.life.cars.some((c) => c.t > 90)) strange('attackers beside the train for 90 s');
      if (G.state === 'play' && S.D > G.sEnd + 230) { strange(`far past the station (${(S.D - G.sEnd) | 0} m), boss ${!!G.life.boss}`); return 'stop'; }
      const key = `${S.world},${S.leg},${S.sides},${S.stats.falls}`; if (key !== last) { last = key; same = 0; } else if (++same > 30 * 700) { strange(`no progress for 700 s: ${G.state} ${G.hud.menu} halt${G.halt} P ${P.on} ${P.x.toFixed(1)},${P.y.toFixed(1)} fire${S.fire | 0} coal${S.coal | 0} v${G.v.toFixed(1)}`); return 'stop'; }
      if (S.world >= T.WORLDS.length && S.sides >= 3) return 'done'; } return 'more'; };
  });
  await install(); const t0 = Date.now(), all = {}; let r = 'more', log = [], prev = '', reloads = 0, geo = [];
  while (r === 'more' && Date.now() - t0 < limit) { r = await p.evaluate('W.run(2500)'); const q = await p.evaluate(`({ log: W.log, says: W.says, near: W.near || [], jobs: W.jobs, odds: W.odds, lost: W.lost, hard: T.S.hard, k: 'w' + T.S.world + ' leg' + T.S.leg, falls: T.S.stats.falls, time: T.S.stats.time / 60, n: T.S.train.map((u) => u.k + u.lv).join(' '), geo: T.R.info.memory.geometries, tex: T.R.info.memory.textures, st: T.G.state, boss: !!T.G.life.boss })`); log = q.log;
    if (q.k !== prev) { prev = q.k; geo.push(q.geo); console.log(`${q.k}  ${q.time.toFixed(0)} min, lost ${q.falls}x${q.hard ? ' (hard)' : ''}, ${q.n}, geometries ${q.geo}`); } all.q = q; if (process.argv[5] === 'reload' && q.st === 'play' && r === 'more') { bad.push(...log); reloads++; await p.evaluate('T.G.keep()'); await open(); await install(); } }
  console.log(r, 'reloads', reloads, 'lost:', JSON.stringify(all.q.lost)); const many = Object.entries(all.q.says).sort((a, c) => c[1] - a[1]).slice(0, 8); { const n = all.q.near.sort((a, c) => a - c); console.log(`the Dusk raced up ${n.length} times and came as close as (m): ${n[0]} / ${n[n.length >> 1]} / ${n[n.length - 1]}`); } console.log('missions done / failed:', JSON.stringify(all.q.jobs || {}), 'surprises:', JSON.stringify(all.q.odds || {})); console.log('messages:', many.map(([t, n]) => `${n}x ${t.slice(0, 50)}`).join(' | ')); for (const x of [...new Set([...bad, ...log])]) console.log(' STRANGE ', x); if (!bad.length && !log.length) console.log('  ok   nothing strange'); await b.close(); srv.close(); process.exit(bad.length + log.length ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
