// Opens the 3D Sand file (path in SAND_APP) with its test hook, so frames can be drawn one at a time.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
module.exports = async (w, h) => {
  const app = fs.readFileSync(process.env.SAND_APP);
  const s = http.createServer((q, r) => { if (q.url.split('?')[0] !== '/') { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(app); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${s.address().port}/?test&dpr=1`); await p.waitForFunction(() => window.T, null, { timeout: 120000 });
  await p.evaluate(() => { document.body.classList.add('bare'); document.querySelector('#unfull').style.display = 'none'; T.touched = true;
    window.run = (n, draw) => { T.skip = !draw; for (let i = 0; i < n; i++) T.frame(1 / 30); };
    window.grab = () => { T.skip = false; T.frame(1 / 30); return document.querySelector('#view').toDataURL('image/png').split(',')[1]; }; });
  return { p, close: async () => { await b.close(); s.close(); } };
};
