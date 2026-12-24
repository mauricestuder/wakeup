// node fight/test/art.cjs [out folder] [outfits] : draws the crowd and the portraits (PNG), people/art.sh makes the webp files
const { chromium } = require('playwright'), fs = require('fs'), { serve } = require('./shot.cjs'), out = process.argv[2] || '.';
(async () => {
  const [s, url] = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.goto(url + 'test/art.html'); await p.waitForFunction(() => document.title === 'ok'); const save = (n, d) => fs.writeFileSync(`${out}/${n}.png`, Buffer.from(d.split(',')[1], 'base64'));
  const FIT = process.argv[3] ? [1, 2, 3] : [0]; if (!process.argv[3]) save('crowd', await p.evaluate(() => crowd()));
  for (const [n, st, c] of [['nico', 'boxer', '#ff6a50'], ['yara', 'thai', '#40e0d0'], ['bruno', 'wrestler', '#70a0ff'], ['kenji', 'karate', '#fff0d0'], ['dario', 'boxer', '#ffa050'], ['lena', 'thai', '#c090ff'], ['otto', 'wrestler', '#e0d060'], ['jun', 'karate', '#70b0ff'], ['zoe', 'thai', '#ffe050'], ['viktor', 'boxer', '#ff5040'], ['mei', 'karate', '#ff6070'], ['mayor', 'boxer', '#d0c0a0']]) for (const f of FIT) if (!f || !['dario', 'lena', 'otto', 'jun'].includes(n)) save('face_' + n + (f ? '_' + f : ''), await p.evaluate((q) => face(...q), [n, st, c, f]));
  await b.close(); s.close();
})();
