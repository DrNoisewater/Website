// HANDOVER (untested draft). Serve 3DSand's web/ on :5197, then: node sand.cjs test 0 60 110 ... | full. 1800x1400 = viewport 900x700 at scale 2.
// Note: tools need setGroup before setTool; size globals are SX, SY.
const { chromium } = require('playwright'); const fs = require('fs');
const N = 276, F0 = 0, mode = process.argv[2];
const SANDACT = String.raw`
// Pour, Dig, Water, Meteor. Film frames at 24 a second.
const L = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
window.drag = (x, y) => { act = { hit: at(x, y), prev: act?.prev }; };
window.use = k => { endTool(); setGroup(TOOLS.find(g => g.o.some(o => o[0] === k)).k); setTool(k); };
use('pour'); for (let i = 0; i < 70; i++) { drag(.5 + .025 * Math.cos(i / 9), .5 + .025 * Math.sin(i / 9)); run(1, false); }
// the trench: an S from the front left to the back right, through the heap
const trench = u => [L(.14, .86, u), .5 + .2 * Math.sin(u * Math.PI * 2)];
window.act_ = f => {
  cam.az = cam.az2 = -1.30 + .00025 * f; cam.el = cam.el2 = .72; cam.z = cam.z2 = .9; shift = shift2;
  if (f < 66) drag(.5 + .025 * Math.cos(f / 9), .5 + .025 * Math.sin(f / 9));
  if (f === 66) use('dig');
  if (f >= 68 && f < 132) drag(...trench(((f - 68) % 32) / 31));
  if (f === 100) endTool();
  if (f === 134) use('stream');
  if (f >= 136 && f < 196) drag(...trench(.05));
  if (f === 198) use('meteor');
  if (f === 204) startTool({ hit: at(.56, .46) });
};
`;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5197/?test&dpr=2'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.evaluate(() => { document.body.classList.add('bare'); document.querySelector('#unfull').style.display = 'none'; touched = true;
    window.run = (n, draw) => { blind = !draw; for (let i = 0; i < n; i++) frame(1 / 30); };
    window.grab = () => { blind = false; dirty = 24; frame(1 / 240); return document.querySelector('#view').toDataURL('image/jpeg', .96).split(',')[1]; };
    buildTank('small'); setScene('flat'); setLight(.24); setSand(0); size(); frameTank(); base = base2;
    
    window.at = (x, y) => ({ x: SX * x, y: SY * y, z: hAt(SX * x, SY * y) });
  });
  console.log(await p.evaluate(() => JSON.stringify({ S: typeof S !== 'undefined' && S, SX, SY, home: cam.home, base: base2, sand: typeof SANDS !== 'undefined' && SANDS.map(s => s.n || s[0]) })));
  await p.evaluate(SCRIPT => eval(SCRIPT), SANDACT);
  fs.mkdirSync('sframes', { recursive: true }); const tests = process.argv.slice(3).map(Number);
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    const want = mode === 'full' || tests.includes(f);
    const data = await p.evaluate(([f, want]) => { act_(f); run(f % 4 === 3 ? 2 : 1, false); return want ? grab() : null; }, [f, want]);
    if (data) fs.writeFileSync(`sframes/${mode === 'full' ? '' : 't'}${String(f).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64'));
    if (want || f % 24 === 0) console.log(f, (Date.now() - t0) / 1000 | 0);
    if (mode !== 'full' && f >= Math.max(...tests)) break;
  }
  console.log('DONE'); await br.close();
})();
