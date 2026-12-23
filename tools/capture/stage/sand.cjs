// 3D Sand for the stage: pour, dig, water, meteor, on the whole tank. 1800x1400 = viewport 900x700 at scale 2.
// node sand.cjs <3DSand/web> <frame folder> [scale] [step]     (quick look: scale 0.5, step 6). Films are made with loop.sh.
// FROM=95 TO=175 saves only those frames (by their real number), so four can run at once: 0-95, 95-175, 175-235, 235-276.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , ROOT, OUT, SCALE = '2', STEP = '1'] = process.argv, N = +(process.env.N || 276);
const FROM = +(process.env.FROM || 0), TO = +(process.env.TO || N);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const ACTS = String.raw`
const L = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const E = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
window.at = (x, y) => ({ x: SX * x, y: SY * y, z: hAt(SX * x, SY * y) });
const drag = (x, y) => { act = { hit: at(x, y), prev: act?.prev }; };
const use = k => { endTool(); setGroup(TOOLS.find(g => g.o.some(o => o[0] === k)).k); setTool(k); };
const heap = f => [.33 + .012 * Math.cos(f / 7), .5 + .016 * Math.sin(f / 7)];
// the trench: from the heap, snaking to the far end
const trench = u => [L(.3, .84, u), .5 + .2 * Math.sin(u * Math.PI * 1.6)];
let ptr = [.34, .5], from = null;
const glide = (f, a, b, to) => { if (f === a) from = [...ptr]; if (f >= a && f <= b) { const u = E((f - a) / (b - a)); ptr = [L(from[0], to[0], u), L(from[1], to[1], u)]; } };
use('pour'); setSand(6);
window.act_ = f => {
  cam.az = cam.az2 = -1.34 + .0004 * f; cam.el = cam.el2 = .74; cam.z = cam.z2 = ZOOM; shift = shift2; base = base2;
  let down = 0;
  if (f < 66) { ptr = heap(f); drag(...ptr); down = 1; }
  if (f === 66) use('dig');
  glide(f, 66, 74, trench(0));
  if (f >= 75 && f < 135) { ptr = trench(((f - 75) % 30) / 29); if ((f - 75) % 30 === 0) act = null; drag(...ptr); down = 1; }
  if (f === 135) use('stream');
  glide(f, 135, 143, trench(.04));
  if (f >= 144 && f < 206) { ptr = trench(.04); drag(...ptr); down = 1; }
  if (f === 206) use('meteor');
  glide(f, 206, 218, [.62, .5]);
  if (f === 219) { startTool({ hit: at(.62, .5) }); down = 1; }
  if (f >= 219 && f < 224) down = 1;
  return { ptr, down, steps: f < 66 || (f >= 144 && f < 206) ? 3 : f % 4 === 3 ? 2 : 1 };
};
`;
const ARROW = 'M0 0v34l8.5-7.8 5.8 13.6 6.5-2.7-5.8-13.3h12z';
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await br.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: +SCALE }); p.on('pageerror', e => console.log('ERR', e.message));
    // the same dice for every frame, so that parts filmed by different runs meet
    await p.addInitScript(() => { let s = 1; window.seed = n => { s = (n + 2) * 7919 % 2147483647; for (let i = 0; i < 8; i++) s = (s * 16807) % 2147483647; }; seed(0); Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
    await p.goto(`http://127.0.0.1:${srv.address().port}/?test&dpr=${SCALE}`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
    await p.evaluate(ARROW => { document.body.classList.add('bare'); const u = document.querySelector('#unfull'); if (u) u.style.display = 'none'; touched = true;
      window.run = (n, draw) => { blind = !draw; for (let i = 0; i < n; i++) frame(1 / 30); };
      const o = document.createElement('canvas');
      // the picture, with a mouse pointer where the hand is (the app draws none of its own)
      window.grab = (ptr, down) => { blind = false; dirty = 24; frame(1 / 240); const v = document.querySelector('#view'); o.width = v.width; o.height = v.height; const g = o.getContext('2d'); g.drawImage(v, 0, 0);
        const h = at(ptr[0], ptr[1]), P = [h.x, h.y, h.z, 1], c = i => P.reduce((s, x, j) => s + VP[j * 4 + i] * x, 0), w = c(3), x = (c(0) / w + 1) / 2 * o.width, y = (1 - c(1) / w) / 2 * o.height, k = o.width / 900;
        g.save(); g.translate(x, y); g.scale(k, k);
        if (down) { g.beginPath(); g.ellipse(0, 0, 30, 19, 0, 0, 7); g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.stroke(); }
        const a = new Path2D(ARROW); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.lineJoin = 'round'; g.fillStyle = '#fff'; g.fill(a); g.shadowColor = 'transparent'; g.lineWidth = 2.4; g.strokeStyle = '#1b1410'; g.stroke(a);
        g.restore(); return o.toDataURL('image/jpeg', .96).split(',')[1]; };
      buildTank('small'); setScene('flat'); setLight(.24); setSand(0); size(); frameTank(); base = base2;
    }, ARROW);
    await p.evaluate(([S, Z]) => eval(S.replace(/ZOOM/g, Z)), [ACTS, +(process.env.ZOOM || .92)]);
    for (let i = 0; i < 30; i++) await p.evaluate(i => { seed(1000 + i); act_(0); act = null; grab(ptr, false); }, i);
    fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now();
    for (let f = 0; f < TO; f++) {
      const save = f >= FROM && f % +STEP === 0, draw = save || (f >= FROM - 6 && f < FROM);
      const data = await p.evaluate(([f, draw]) => { seed(f); const s = act_(f); run(s.steps, false);
        if (draw) return grab(s.ptr, s.down);
        blind = true; dirty = 24; frame(1 / 240); return null; }, [f, draw]); // the same small step grab() takes
      if (save) fs.writeFileSync(path.join(OUT, String(f / +STEP | 0).padStart(4, '0') + '.jpg'), Buffer.from(data, 'base64'));
      if (f % 24 === 0) console.log(f, (Date.now() - t0) / 1000 | 0);
    }
    console.log('DONE');
  } catch (e) { console.log('FAIL', e.stack); }
  await br.close(); srv.close();
});
