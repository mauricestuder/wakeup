// node krakato/test/shot.cjs out.png "look.html?m=nico" 1280 720 : a picture of a test page
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', bin: 'application/octet-stream', svg: 'image/svg+xml', css: 'text/css', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
exports.serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURI(q.url.split('?')[0]); let f = u.startsWith('/tmp/') ? u : path.join(root, u); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0, () => ok([s, `http://localhost:${s.address().port}/`])); });
if (require.main === module) (async () => {
  const [out, page, w = 1280, h = 720, dpr = 1] = process.argv.slice(2), [s, url] = await exports.serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  p.on('console', (m) => m.type() === 'error' && console.log(m.text())); p.on('pageerror', (e) => { console.log('ERR', e.message); process.exit(1); }); await p.goto(url + 'test/' + page); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 50000 }).catch(() => console.log('not ready')); await p.screenshot({ path: out }); await b.close(); s.close();
})();
