// The pictures of the menus, taken in the game itself: the two postcards and the heads.  node build/pictures.cjs <folder for the raw pictures>, then build/pictures.py
const { chromium } = require('playwright'), { serve } = require('../test/shot.cjs'), out = process.argv[2];
(async () => {
  const [s, url] = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const take = async (name, page, w, h, k = 1) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: k }), p = await c.newPage(); p.on('pageerror', (e) => { console.log(name, e.message); process.exitCode = 1; }); await p.goto(url + 'test/' + page); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 90000 }); await p.screenshot({ path: `${out}/${name}.png`, omitBackground: true }); await c.close(); console.log(name); };
  const list = process.argv[3] === 'heads' ? [] : ['ring', 'temple'].map((n) => [n, `arena.html?p=${n}&none=1&h=${n === 'ring' ? 4.9 : 4.7}`, 1280, 688]); for (const w of ['quibbo', 'glubbok']) for (const q of ['ok', 'hurt', 'tired', 'win']) list.push([`${w}-${q}`, `heads.html?w=${w}&s=${q}`, 280, 280]);
  while (list.length) await Promise.all(list.splice(0, 3).map((a) => take(...a))); await b.close(); s.close();
})();
