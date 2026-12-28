// node test/shot.cjs <folder> [WxH] "name?place=..&clip=..&t=..&yaw=..&pitch=..&far=.." ...   pictures of the real page
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , out, size, ...shots] = process.argv, root = path.join(__dirname, '..'), [w, h] = size.split('x').map(Number);
const type = { html: 'text/html', js: 'text/javascript', glb: 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(shots.map(async s => {
    const p = await b.newPage({ viewport: { width: w, height: h } }), [name, q] = s.split('?');
    p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(name, m.text())); p.on('pageerror', e => console.log(name, 'ERROR', e.message));
    await p.goto(`http://localhost:${srv.address().port}/?${q}`); await p.waitForSelector('body[data-ready]', { timeout: 90000 }).catch(() => console.log(name, 'not ready')); await p.screenshot({ path: `${out}/${name}.png`, timeout: 90000 });
  })); await b.close(); srv.close();
});
