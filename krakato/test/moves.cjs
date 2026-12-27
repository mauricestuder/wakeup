// node krakato/test/moves.cjs [--write] : where is the fist, foot, tongue or ball of every attack while it can hit? --write puts it into js/reach.js, so the rules always fit the picture.
// Without --write it checks that js/reach.js is still right, that nobody floats or sinks into the floor, and that light, medium and heavy get longer.
const { chromium } = require('playwright'), { serve } = require('./shot.cjs'), fs = require('fs'), path = require('path'), W = process.argv.includes('--write'), file = path.join(__dirname, '../js/reach.js');
(async () => {
  const [s, url] = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(url + 'test/moves.html?w=quibbo&a=lp&t=0'); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 60000 });
  const out = await p.evaluate(async () => {
    const [{ LIMB }, { act, state, M, S }, { sample, pose, AT }, { readFigure, Quibbo, HEIGHT, TONGUE }, { Glubbok }, { Golem, SIZE }, THREE] = await Promise.all(['../js/data.js', '../js/moves.js', '../js/pose.js', '../js/figure.js', '../js/slime.js', '../js/golem.js', 'three'].map((f) => import(f))), R = {}, bad = [], P = pose({}), v = new THREE.Vector3();
    for (const w of ['quibbo', 'glubbok', 'rukko']) {
      const f = w === 'quibbo' ? new Quibbo(await readFigure('../models/quibbo.bin')) : w === 'rukko' ? new Golem() : new Glubbok(), k = w === 'quibbo' ? HEIGHT : w === 'rukko' ? SIZE : 1, r = f.rig; R[w] = {};
      for (const [id, limb] of Object.entries(LIMB[w])) {
        let far = -9, lo = 9, hi = -9, low = 9; const slime = w === 'glubbok', stone = w === 'rukko', both = limb.length > 5 ? [limb] : null;
        for (const t of [0, .25, .5, .75, 1]) {
          sample(P, act(w, id), t); f.o.position.y = id[0] === 'j' ? 1 : 0; f.apply(P); const i = limb.slice(-1) === 'R' ? 1 : 0, part = limb.slice(0, -1);
          const spot = (q, z, y, rad) => { far = Math.max(far, z * k); lo = Math.min(lo, (y - rad) * k); hi = Math.max(hi, (y + rad) * k); };
          if (part === 'hand') { const c = r.s['hand' + limb.slice(-1)], a = r.p[limb]; v.copy(r.L[limb.slice(-1)].hd).applyQuaternion(r.w[limb]); const l = (slime ? .22 : stone ? .27 : .13) * c; spot(0, a.z + v.z * l, a.y + v.y * l * .5, (slime ? .14 : stone ? .17 : .08) * c); }
          else if (part === 'foot') { const c = r.s[limb], a = r.p[limb]; v.copy(r.p['toe' + limb.slice(-1)]).sub(a); if (slime && a.y < .3) v.y = 0; spot(0, Math.max(a.z, a.z + v.z * 1.3) + (slime ? .12 : stone ? .08 : .0) * c, a.y + v.y * .4, (slime ? .14 : stone ? .13 : .09) * c); }
          else if (limb === 'tongue') { const q = f.tongue.tip; spot(0, q.z, q.y, .10); }
          else if (limb === 'ball') { stone ? spot(0, .62, .55, .55) : spot(0, .74, .40, .42); }
          else if (limb === 'rock') spot(0, .95, .7, .34);
          else if (limb === 'none') spot(0, .4, .2, .2);
          if (id[0] !== 'j' && id !== 'dsp' && id !== 'su6' && id !== 'roll') low = Math.min(low, Math.min(r.p.footL.y - r.at.footL.y * (slime || stone ? 1 : r.big[1]), r.p.footR.y - r.at.footR.y * (slime || stone ? 1 : r.big[1])));
        }
        R[w][id] = [far, Math.max(0, lo), hi].map((x) => +x.toFixed(2)); if (low > .16 && low < 9) bad.push(`${w} ${id} floats ${low.toFixed(2)}`); if (low < -.10) bad.push(`${w} ${id} is in the floor ${low.toFixed(2)}`);
      }
    }
    // the hands of frog and golem never go through each other, his head, his body or his legs, in no motion
    for (const [who, f, max] of [['quibbo', new Quibbo(await readFigure('../models/quibbo.bin')), .05], ['rukko', new Golem(), .09]]) for (const [set, of] of [[M, act], [S, state]]) for (const id of Object.keys(set[who])) { if (['roll', 'intro'].includes(id)) continue; let deep = 0, at = 0; for (let t = set === M ? -1 : 0; t <= (set === M ? 2 : 1); t += .025) { sample(P, of(who, id), t); f.apply(P); const x = f.rig.apart(0); if (x > deep) { deep = x; at = t; } } if (deep > max) bad.push(`${who} ${id}: a hand goes ${(deep * 100).toFixed(0)} cm into him at ${at.toFixed(2)}`); }
    return { R, bad };
  });
  const { R, bad } = out; for (const w in R) { for (const c of ['', 'c', 'j']) for (const l of 'pk') { const [a, m, h] = ['l', 'm', 'h'].map((q) => R[w][c + q + l]); if (!a) continue; if (m[0] < a[0] - .02 && c !== 'j') bad.push(`${w} ${c}m${l} is shorter than ${c}l${l}: ${m[0]} ${a[0]}`); } }
  if (W) { fs.writeFileSync(file, '// Made by test/moves.cjs --write from the real poses. How far each attack goes, and from which to which height, in metres.\nexport const REACH = {\n' + Object.entries(R).map(([w, m]) => `  ${w}: { ${Object.entries(m).map(([k, x]) => `${k}: [${x.join(', ')}]`).join(', ')} },`).join('\n') + '\n};\n'); console.log('written'); }
  else { const { REACH } = await import(file); for (const w in R) for (const k in R[w]) { const a = R[w][k], c = REACH[w][k]; if (!c || a.some((x, i) => Math.abs(x - c[i]) > .06)) bad.push(`${w} ${k}: the rules say ${c}, the picture says ${a}`); } }
  for (const w in R) console.log(w, Object.entries(R[w]).map(([k, x]) => k + ' ' + x.join('/')).join('  ')); console.log(bad.length ? bad.length + ' problems:\n' + bad.join('\n') : 'all attacks fit the picture'); await b.close(); s.close(); process.exit(bad.length && !W ? 1 : 0);
})();
