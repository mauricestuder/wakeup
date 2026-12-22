// The game as players get it (no test mode, real time): start, end of a leg, next leg, losing. Checks what is on the screen.
// node train/test/live.cjs [url]     without a url it serves this folder
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MT = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const url = process.argv[2] || `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }), errs = []; p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto(url + '?q=0'); await p.click('#btns [data-new]'); await p.click('#btns [data-d="0"]'); await p.click('#menu [data-go]'); await p.waitForSelector('.playing #ui'); await p.keyboard.down('KeyE'); await p.waitForFunction(() => +document.querySelector('#coal b').textContent < 23); await p.keyboard.up('KeyE'); console.log('  ok   start and shovel');
  await p.evaluate(() => dispatchEvent(new Event('pagehide'))); const L = await p.evaluate(async () => { const { makeLeg } = await import(new URL('js/route.js', location.href.split('?')[0])); const s = JSON.parse(localStorage.lasttrain_v1); const l = makeLeg(s.seed, 0, 0, 'main'); return [l.len, s.D]; });
  // the save goes in after the old page has written its own
  const put = async (o) => { await p.goto(url + 'js/data.js'); await p.evaluate((q) => { const s = JSON.parse(localStorage.lasttrain_v1); Object.assign(s, q); localStorage.lasttrain_v1 = JSON.stringify(s); }, o); await p.goto(url + '?q=0'); await p.click('#btns [data-go]'); };
  await put({ D: L[0] + 104, v: 9, fire: 80, done: { 0: 1, 1: 1 } }); await p.waitForSelector('#menu .sheet'); await p.click('#menu [data-go]'); await p.click('#menu [data-track]'); await p.waitForSelector('.playing #ui'); await p.waitForSelector('#menu', { state: 'hidden' }); console.log('  ok   end of a leg, letter, choice, next leg');
  await p.waitForTimeout(1500); await put({ gap: 3, fire: 0, v: 4, D: 60 }); await p.waitForSelector('#menu .text, #menu.text'); const t = await p.textContent('#menu h2'); await p.click('#menu [data-go]'); await p.waitForSelector('#menu', { state: 'hidden' }); console.log('  ok   losing:', t);
  console.log(errs.length ? ' FAIL  ' + errs.join(' | ') : '  ok   no errors'); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
})().catch((e) => { console.log(' FAIL ', e.message.slice(0, 600)); process.exit(1); });
