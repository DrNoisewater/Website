// Films and pictures of Rube Works. The game is stepped frame by frame, because software 3D is slow.
// node shoot.cjs <rubeworks/web> <out folder> title|puzzle|stills [step]     (step > 1: a quick test with every step-th frame saved)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , ROOT, OUT, WHAT, STEP = '1'] = process.argv, FPS = 24;
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const BARE = '#app>*:not(#cv),#menu{display:none!important}';

async function game(w, h, dpr = 1, ui = false, q = 'rich') {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  p.on('pageerror', e => console.log('ERROR', e.message));
  await p.addInitScript(() => { localStorage.setItem('contraption.met', '1'); localStorage.setItem('contraption.opt', JSON.stringify({ sound: false, letters: false, quality: 'fast' })); });
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
  await p.evaluate(() => __cw.hold(() => {}));
  if (!ui) await p.addStyleTag({ content: BARE });
  await p.evaluate(q => { const s = __cw.st; s.pr = devicePixelRatio; s.size(); s.setQuality(q); }, q);
  return { b, p };
}
const save = (name, url) => fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
const grab = "document.getElementById('cv').toDataURL('image/jpeg',.95)";
const num = n => String(n).padStart(4, '0') + '.jpg';

async function title() {
  const { b, p } = await game(1280, 720);
  await p.evaluate(() => __cw.titleUp());
  let n = 0, t = Date.now(), fin = 0;
  for (; n < 420; n++) {
    const want = n % +STEP === 0;
    const r = await p.evaluate(([want, grab, FPS]) => { const R = __cw.st.render; if (!want) __cw.st.render = () => {}; __cw.titleFrame(1 / FPS); __cw.st.render = R; return { url: want ? eval(grab) : '', fin: __cw.title.fin }; }, [want, grab, FPS]);
    if (want) save(num(n), r.url);
    if (r.fin && !fin) { fin = n; console.log('all lit at frame', n); }
    if (fin && n > fin + FPS * 3.5) break;
    if (n % 48 === 0) console.log(n, ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
  console.log('frames', n); await b.close();
}

// Level 4, "Need for speed": the missing piece is the steep rail in front of the loop.
async function puzzle() {
  const { b, p } = await game(1280, 800);
  await p.evaluate(() => {
    __cw.play('speed');
    const l = __cw.game.l, st = __cw.st, kit = l.kit.find(k => k.id === 'k1'), [x, y] = l.sol.k1;
    // the camera: the whole machine, with the piece already counted in
    const q = __cw.putPiece({ ...kit }, 0, 0); q.x = x; q.y = y; __cw.settle(q); __cw.rebuild();
    const B = [...__cw.views.values()].map(v => v.box()).reduce((a, c) => a.union(c));
    const f = st.fit(B, 1.04, { t: 24, b: 24, l: 16, r: 16 });
    window.cam = u => { Object.assign(st.g, f, { az: 0.1 - 0.16 * u, po: 0.09, z: 1 }); Object.assign(st.c, st.g); st.eye = null; st.place(true); };
    window.piece = { q: __cw.mach.parts.find(m => m.id === 'k1'), x, y };
    window.lift = h => { const q = piece.q, v = __cw.views.get('k1'); q.y = piece.y + h; v.place(q); v.poseEdit(); return v; };
  });
  const T = Math.round(FPS * 13), shot = async n => { if (n % +STEP === 0) save(num(n), await p.evaluate(([u, grab]) => { cam(u); __cw.st.render(); return eval(grab); }, [n / T, grab])); };
  const hide = on => p.evaluate(on => { const v = __cw.views.get('k1'); v.root.visible = v.world.visible = !on; }, on);
  let n = 0;
  await hide(true);
  for (; n < FPS * 2.2; n++) await shot(n);
  await hide(false);
  const fall = Math.round(FPS * 1.1);
  for (let i = 0; i <= fall; i++, n++) { const u = i / fall; await p.evaluate(h => lift(h), 5 * (1 - u) ** 3); await shot(n); }
  for (let i = 0; i < FPS * 0.5; i++, n++) await shot(n);
  await p.evaluate(() => { __cw.run(); __cw.pb.cam = 'free'; });
  let done = 0;
  for (; n < T + FPS * 3; n++) {
    const r = await p.evaluate(([FPS, u]) => { __cw.runFrame(1 / FPS); cam(u); return { ended: !!__cw.pb.ended, t: __cw.pb.t }; }, [FPS, Math.min(1, n / T)]);
    await shot(n);
    if (r.ended && !done) { done = n; console.log('solved at frame', n, r.t); }
    if (done && n > done + FPS * 1.2) break;
  }
  console.log('frames', n, 'stars', await p.evaluate(() => __cw.stars.speed)); await b.close();
}

let port;
const srv = http.createServer((q, r) => { fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  port = srv.address().port; fs.mkdirSync(OUT, { recursive: true });
  try { await ({ title, puzzle, stills: () => require('./stills.cjs')({ game, save, grab, OUT }) })[WHAT](); } catch (e) { console.log('FAIL', e.stack); }
  srv.close(); process.exit(0);
});
