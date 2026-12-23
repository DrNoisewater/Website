const { chromium } = require('playwright'); const fs = require('fs'); const { spawn } = require('child_process');
const AU = 1.581e-5;
const PH = !!process.env.PH, OUT = PH ? 'frames_s' : 'frames';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), ss = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
// monotone cubic through [t, v] keys
function curve(K) {
  const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return t => { let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = cl((t - K[i][0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
const LOGD = curve([[0, -8.68], [1.0, -8.45], [1.85, -5.9], [2.8, -4.25], [4.1, -3.05], [4.8, -.4], [5.4, 1.7], [5.9, 3.5], [6.8, 5.0], [7.7, 5.25], [8.15, 7.1], [8.6, 9.0], [9.6, 9.65], [10.5, 11.14], [11.2, 11.22], [12.0, 11.24]]);
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: { width: PH ? 640 : 1280, height: 800 }, deviceScaleFactor: 1 });
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.addInitScript(() => { window.__t = 1000; const real = performance.now.bind(performance); performance.now = () => window.__t; });
  await pg.goto('http://localhost:5199/', { timeout: 60000 });
  await pg.addStyleTag({ content: 'body>*:not(#c){display:none!important}#c{display:block!important}' });
  await pg.waitForFunction(() => window.deepfield && deepfield.ready && deepfield.ready().comp && deepfield.ready().sf, null, { timeout: 120000, polling: 500 });
  const info = await pg.evaluate(() => { const d = window.deepfield; const g = id => [...d.byId(id).pos];
    d.sim.speed = 0; return { earth: g('earth'), sun: g('sun'), mw: g('milkyway'), t: d.sim.t }; });
  const E = info.earth, S = info.sun, M = info.mw;
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // ecliptic north in the scene, from two Earth positions a quarter year apart
  const E2 = await pg.evaluate(async () => { const s = await import('/src/solar.js'); const d = window.deepfield; s.updateOrbits(d.objs, d.byId, d.sim.t + 91); const p = [...d.byId('earth').pos]; s.updateOrbits(d.objs, d.byId, d.sim.t); return p; });
  const nEc = norm(cross(E.map((x, i) => x - S[i]), E2.map((x, i) => x - S[i])));
  const sunDir = norm(S.map((x, i) => x - E[i]));
  const side = norm(cross(sunDir, nEc));
  const vEarth = norm(sunDir.map((x, i) => x * .6 + side[i] * .79 + nEc[i] * .12));
  const vSol = norm(nEc.map((x, i) => x * .8 + side[i] * .6));
  const vMW = norm([.45, .78, .42]), vWeb = norm([.2, .45, .87]);
  const mix = (a, b, k) => norm(a.map((x, i) => x * (1 - k) + b[i] * k));
  const state = t => {
    const L = LOGD(t), a = ss((L - Math.log10(AU) + .5) / 1.2), b = ss((L - 3.7) / 1.25), c = ss((L - 5.9) / 1.3);
    let F = E.map((x, i) => x + (S[i] - x) * a);
    F = F.map((x, i) => x + (M[i] - x) * b); F = F.map((x, i) => x + (S[i] - x) * c);
    let v = mix(vEarth, vSol, ss((L + 7.6) / 3)); v = mix(v, vMW, ss((L + 1.5) / 4.5)); v = mix(v, vWeb, ss((L - 6) / 2.5));
    return { F, logD: L + (PH ? .13 * ss((L - 4) / .6) * (1 - ss((L - 6) / 1)) : 0), yaw: Math.atan2(v[0], v[2]) + .025 * t, pitch: Math.asin(cl(v[1], -1, 1)) };
  };
  const step = async (t, o) => pg.evaluate(([o, ms]) => { window.__t = ms; deepfield.film(o); deepfield.step(ms); }, [o, 100000 + t * 1000]);
  await pg.evaluate(() => { const c = deepfield.cam; c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .09, innerWidth, innerHeight); c.updateProjectionMatrix(); });
  // warm up every scale so textures, galaxies and the web get built
  for (const t of [0, 0, 3.2, 4.4, 5.9, 7.4, 8.4, 10.1, 11.6]) for (let k = 0; k < 8; k++) await step(t, state(t));
  for (let k = 0; k < 30; k++) await step(0, state(0));
  await pg.waitForTimeout(3000);
  for (let k = 0; k < 25; k++) await step(0, state(0));
  console.log('ready', JSON.stringify(await pg.evaluate(() => deepfield.ready())));
  const mode = process.argv[2];
  if (mode === 'test') {
    for (const t of process.argv.slice(3).map(Number)) { await step(t, state(t)); await step(t, state(t)); const t0 = Date.now(); await pg.screenshot({ path: `t_${t}.png` }); console.log(t, state(t).logD.toFixed(2), Date.now() - t0); }
  } else {
    fs.mkdirSync(OUT, { recursive: true }); const N = 288;
    for (let f = 0; f < N; f++) { await step(f / 24, state(f / 24)); await pg.screenshot({ path: `${OUT}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 }); if (f % 24 === 0) console.log(f, new Date().toISOString()); }
    console.log('DONE');
  }
  await br.close();
})();
