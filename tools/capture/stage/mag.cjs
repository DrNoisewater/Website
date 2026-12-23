const { chromium } = require('playwright'); const fs = require('fs');
const PH = !!process.env.PH, OUT = PH ? 'mframes_s' : 'mframes';
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
const N = 10, HOLD = [.7, .65, .65, .65, .65, .75, .65, .65, .65, 1.1], MOVE = [1.4, .85, .75, .85, .8, .9, .8, .9, .7], CREEP = .02;
const segs = []; let T = 0; const add = (d, f) => { segs.push([T, d, f]); T += d; };
for (let i = 0; i < N; i++) {
  add(HOLD[i], u => i + CREEP * u);
  if (i < N - 1) add(MOVE[i], u => i + CREEP + (1 - CREEP) * (u * .25 + .75 * sm(u)));
}
const at = t => { const s = segs.find(s => t < s[0] + s[1]) || segs[segs.length - 1]; return Math.min(N - 1, s[2](Math.min(1, (t - s[0]) / s[1]))); };
console.log('holds', segs.filter((_, i) => i % 2 === 0).map(s => s[0].toFixed(2)).join(' '));
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: PH ? { width: 540, height: 675 } : { width: 1280, height: 560 }, deviceScaleFactor: 2 });
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.addInitScript(() => { window.__t = 1000; performance.now = () => window.__t; window.__q = []; window.requestAnimationFrame = f => (window.__q.push(f), 1); localStorage.setItem('magnitude-ref', '0'); });
  await pg.goto('http://localhost:5198/index.html#cmb'); await pg.waitForTimeout(1000);
  const step = x => pg.evaluate(x => { window.__t += 1000 / 24; MG.voyage.set(x); const q = window.__q.splice(0); q.forEach(f => f(window.__t)); }, x);
  for (let i = 0; i < N; i++) { for (let k = 0; k < 6; k++) { await step(i); await pg.waitForTimeout(150); } }
  for (let k = 0; k < 20; k++) await step(0);
  console.log('T', T.toFixed(2));
  if (process.argv[2] === 'test') {
    for (const t of process.argv.slice(3).map(Number)) { for (let k = 0; k < 14; k++) await step(at(t)); await pg.waitForTimeout(100); await step(at(t)); await pg.screenshot({ path: `m_${t}.png` }); }
  } else {
    fs.mkdirSync(OUT, { recursive: true }); const F = Math.round(T * 24);
    for (let f = 0; f < F; f++) { await step(at(f / 24)); await pg.screenshot({ path: `${OUT}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 }); }
    console.log('DONE', F);
  }
  await br.close();
})();
