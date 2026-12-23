const { chromium } = require('playwright'); const fs = require('fs');
const N = 228, mode = process.argv[2];
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 800, height: 1000 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5197/?test&dpr=1'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { document.body.classList.add('bare'); document.querySelector('#unfull').style.display = 'none'; touched = true;
    window.run = (n, draw) => { blind = !draw; for (let i = 0; i < n; i++) frame(1 / 30); };
    window.grab = () => { blind = false; dirty = 24; frame(1 / 240); return document.querySelector('#view').toDataURL('image/jpeg', .96).split(',')[1]; };
    buildTank('small'); setScene('flat'); setLight(.24); setSand(0); size(); frameTank(); base = base2;
    window.look = (az, el, z) => { cam.az = cam.az2 = az; cam.el = cam.el2 = el; cam.z = cam.z2 = z; shift = shift2 = .2; };
    window.at = (x, y) => ({ x: SX * x, y: SY * y, z: hAt(SX * x, SY * y) });
  });
  console.log(await p.evaluate(() => JSON.stringify({ S: typeof S !== 'undefined' && S, SX, SY, home: cam.home, base: base2, sand: typeof SANDS !== 'undefined' && SANDS.map(s => s.n || s[0]) })));
  await p.evaluate(SCRIPT => eval(SCRIPT), fs.readFileSync(__dirname + '/sandact.js', 'utf8'));
  fs.mkdirSync('sframes', { recursive: true }); const tests = process.argv.slice(3).map(Number);
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    const want = mode === 'full' || tests.includes(f);
    const data = await p.evaluate(([f, want]) => { act_(f); run(f % 4 === 3 ? 2 : 1, false); return want ? grab() : null; }, [f, want]);
    if (data) fs.writeFileSync(`sframes/${mode === 'full' ? '' : 't'}${String(f).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64'));
    if (f % 24 === 0) console.log(f, (Date.now() - t0) / 1000 | 0);
    if (mode !== 'full' && f >= Math.max(...tests)) break;
  }
  console.log('DONE'); await br.close();
})();
