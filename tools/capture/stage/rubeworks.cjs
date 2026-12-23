// Rube Works for the front page's stage: level "Missing teeth", played with a real mouse and stepped frame by frame.
// node rubeworks.cjs <rubeworks/web> <frame folder> wide|tall [step]   (step > 1: only every step-th frame is saved, for a quick look)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , ROOT, OUT, SHAPE = 'wide', STEP = '1'] = process.argv, FPS = 24, TALL = SHAPE === 'tall';
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const VIEW = TALL ? { width: 540, height: 675 } : { width: 1280, height: 560 };
const CAM = process.env.CAM ? JSON.parse(process.env.CAM) : TALL ? { pad: 0.87, inset: { t: 40, b: 190, l: 0, r: 30 }, az: 0.62, po: 0.14 } : { pad: 1.02, inset: { t: 30, b: 165, l: 40, r: 40 }, az: 0.07, po: 0.09 };
// only the parts tray (two tiles), the Go button and a mouse pointer are left of the interface
const CSS = `#bar,#goal,#b-swap,#tip,#insp,#chip,#end,#run,#bin,#say,#modes,#tabs,#menu,#hud .h{display:none!important}
#app #tray{position:absolute!important;left:${TALL ? 24 : 420}px!important;right:auto!important;top:auto!important;bottom:${TALL ? 34 : 24}px!important;width:auto!important;height:auto!important;padding:12px!important;border-radius:20px!important;display:block!important;box-shadow:0 8px 28px #0c2c2f55!important}
#app #list{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:12px!important;padding:0!important;margin:0!important;width:auto!important;height:auto!important;overflow:visible!important}
#app .pt{flex:0 0 ${TALL ? 130 : 150}px!important}#app .pt canvas{width:${TALL ? 130 : 150}px!important;height:${TALL ? 102 : 116}px!important}#app .pt span{display:none}
#app #go{width:${TALL ? 118 : 130}px!important;height:${TALL ? 118 : 130}px!important;right:${TALL ? 30 : 250}px!important;bottom:${TALL ? 44 : 36}px!important}#app #go span{width:${TALL ? 94 : 104}px!important;height:${TALL ? 94 : 104}px!important;font-size:38px!important}
#ptr{position:fixed;left:0;top:0;z-index:99;pointer-events:none;width:58px;height:68px;filter:drop-shadow(0 3px 4px #0006);transform-origin:2px 2px}
#ring{position:fixed;z-index:98;pointer-events:none;width:56px;height:56px;margin:-28px;border-radius:50%;border:5px solid #fff;box-shadow:0 0 10px #0005;opacity:0}`;
const ARROW = '<svg viewBox="0 0 22 26" width="58" height="68"><path d="M1 1v20l5-4.6 3.4 8 3.8-1.6-3.4-7.8h7z" fill="#fff" stroke="#14262b" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * smooth(u);

async function main(port) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: VIEW, deviceScaleFactor: 2 });
  p.on('pageerror', e => console.log('ERROR', e.message));
  await p.addInitScript(() => { localStorage.setItem('contraption.met', '1'); localStorage.setItem('contraption.opt', JSON.stringify({ sound: false, letters: false, quality: 'fast' })); });
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
  await p.addStyleTag({ content: CSS });
  await p.evaluate(() => { __cw.play('teeth'); const s = __cw.st; s.pr = 2; s.size(); s.setQuality('rich'); });
  await p.waitForTimeout(6000); // the tray's little pictures draw themselves
  await p.evaluate(async ({ CAM, ARROW }) => {
    __cw.hold(() => {});
    const l = __cw.game.l, st = __cw.st, k = l.kit.find(k => k.id === 'k1'), [x, y] = l.sol.k1;
    const q = __cw.putPiece({ ...k }, x, y); __cw.settle(q); __cw.rebuild();
    const B = [...__cw.views.values()].map(v => v.box()).reduce((a, c) => a.union(c));
    window.goal = { x: q.x, y: q.y };
    const M = await import('./js/levels.js'); __cw.play('teeth'); // and take the piece out again
    const f = st.fit(B, CAM.pad, CAM.inset);
    window.aim = () => { Object.assign(st.g, f, { az: CAM.az, po: CAM.po, z: 1 }); Object.assign(st.c, st.g); st.eye = null; st.place(true); };
    aim(); st.render();
    document.body.insertAdjacentHTML('beforeend', `<div id="ring"></div><div id="ptr">${ARROW}</div>`);
  }, { CAM, ARROW });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { aim(); __cw.st.render(); });
  const tile = await p.locator('#list .pt').first().boundingBox(), go = await p.locator('#go').boundingBox();
  const drop = await p.evaluate(() => __cw.st.screen(goal.x, goal.y, 1));
  const A = { x: tile.x + tile.width * 0.55, y: tile.y + tile.height * 0.55 }, G = { x: go.x + go.width * 0.55, y: go.y + go.height * 0.5 };
  // the piece sits on the board a little below the pointer's tip, so the pointer does not hide it
  const D = { x: drop.x, y: drop.y }, S = { x: A.x + (TALL ? 110 : 170), y: VIEW.height - 20 };
  const s = t => Math.round(t * FPS);
  const T = { in: s(0.9), press: s(1.9), lift: s(2.1), drop: s(3.7), up: s(3.9), toGo: s(4.3), click: s(5.3), run: s(5.45) };
  let n = 0, last = null, done = 0, ptr = S;
  for (; n < s(16); n++) {
    // where the pointer is
    if (n < T.in) ptr = S;
    else if (n <= T.press) ptr = { x: mix(S.x, A.x, (n - T.in) / (T.press - T.in)), y: mix(S.y, A.y, (n - T.in) / (T.press - T.in)) };
    else if (n >= T.lift && n <= T.drop) { const u = (n - T.lift) / (T.drop - T.lift); ptr = { x: mix(A.x, D.x, u), y: mix(A.y, D.y, u) }; }
    else if (n >= T.toGo && n <= T.click) { const u = (n - T.toGo) / (T.click - T.toGo); ptr = { x: mix(D.x, G.x, u), y: mix(D.y, G.y, u) }; }
    else if (n > T.run + 12) { const u = (n - T.run - 12) / s(1); ptr = { x: mix(G.x, G.x + 60, u), y: mix(G.y, VIEW.height + 60, u) }; }
    let moved = n === 0 || (n >= T.in && n <= T.click + 8) || (n > T.run && n <= T.run + 12 + s(1));
    if (n >= T.in && n <= T.click) await p.mouse.move(ptr.x, ptr.y);
    if (n === T.press) { await p.mouse.down(); moved = true; }
    if (n === T.up) { await p.mouse.up(); await p.evaluate(() => __cw.select([])); moved = true; }
    if (n === T.click) await p.evaluate(() => document.getElementById('go').classList.add('dn'));
    if (n === T.run) { await p.evaluate(() => { document.getElementById('go').classList.remove('dn'); __cw.run(); __cw.pb.cam = 'free'; }); }
    let ended = false;
    if (n > T.run) { const r = await p.evaluate(dt => { __cw.runFrame(dt); return { ended: !!__cw.pb.ended, t: __cw.pb.t }; }, 1 / FPS); ended = r.ended; moved = true; }
    if (ended && !done) { done = n; console.log('solved at', (n / FPS).toFixed(2), 's'); }
    if (n % +STEP === 0) {
      const down = (n >= T.press && n < T.up) || (n >= T.click && n < T.click + 5), c = n >= T.click ? T.click : T.press, k = (n - c) / 9;
      await p.evaluate(({ ptr, down, k, at }) => {
        const e = document.getElementById('ptr'), r = document.getElementById('ring');
        e.style.transform = `translate(${ptr.x}px,${ptr.y}px) scale(${down ? 0.84 : 1})`;
        r.style.left = at.x + 'px'; r.style.top = at.y + 'px'; r.style.opacity = k >= 0 && k < 1 ? 1 - k : 0; r.style.transform = `scale(${0.4 + Math.max(0, k)})`;
        aim(); __cw.st.render();
      }, { ptr, down, k, at: n >= T.click ? G : A });
      const file = path.join(OUT, String(n / +STEP | 0).padStart(4, '0') + '.jpg');
      if (moved || !last) last = await p.screenshot({ type: 'jpeg', quality: 95, timeout: 120000 });
      fs.writeFileSync(file, last);
    }
    if (process.env.ONE || (done && n >= done + s(1.2))) { n++; break; }
    if (n % 48 === 0) console.log('frame', n);
  }
  console.log('frames', n, 'seconds', (n / FPS).toFixed(2), 'run at', (T.run / FPS).toFixed(2), 'drop at', (T.up / FPS).toFixed(2), 'stars', await p.evaluate(() => JSON.stringify(__cw.stars.teeth)));
  await b.close();
}
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  fs.mkdirSync(OUT, { recursive: true }); try { await main(srv.address().port); } catch (e) { console.log('FAIL', e.stack); } srv.close(); process.exit(0);
});
