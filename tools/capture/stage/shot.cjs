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
// [logD, hold seconds, seconds to fly to the next one]
const STOPS = [[-8.58, .8, 1.6], [-2.78, 1.1, 1.1], [1.55, .6, 1.2], [5.12, 1.0, 1.0], [6.2, .8, 1.1], [9.55, .8, 1.0], [11.2, 1.3, 0]];
const KEYS = []; { let t = 0; for (const [L, h, m] of STOPS) { KEYS.push([t, h, L, m]); t += h + m; } }
const DUR = STOPS.reduce((a, s) => a + s[1] + s[2], 0);
const LOGD = t => { for (let i = 0; i < KEYS.length; i++) { const [s, h, L, m] = KEYS[i];
  if (t <= s + h || i === KEYS.length - 1) return L + .06 * cl((t - s) / h, 0, 1);
  if (t < s + h + m) { const u = (t - s - h) / m, k = u * u * u * (u * (u * 6 - 15) + 10), k2 = .3 * u + .7 * k; return L + .06 + (KEYS[i + 1][2] - L - .06) * k2; } } };
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: PH ? { width: 540, height: 675 } : { width: 1280, height: 560 }, deviceScaleFactor: 2 });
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
  const AN = await pg.evaluate(() => [...window.deepfield.byId('andromeda').pos]);
  const d = norm(AN.map((x, i) => x - M[i])), MID = M.map((x, i) => x + (AN[i] - x) * (PH ? .5 : .36));
  let vG = null, best = -1e9;
  for (let y = -3.14; y < 3.14; y += .02) for (let p = -1.3; p < 1.3; p += .02) {
    const v = [Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y)], r = [Math.cos(y), 0, -Math.sin(y)], u = cross(v, r);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const sc = (PH ? Math.abs(dot(d, u)) - 3 * Math.abs(dot(d, r)) : Math.abs(dot(d, r)) - 3 * Math.abs(dot(d, u))) + (PH ? 1.3 * v[1] : .5 * p - .2 * Math.abs(p - .6));
    if (sc > best) { best = sc; vG = v; }
  }
  const state = t => {
    const L = LOGD(t), a = ss((L - Math.log10(AU) + .5) / 1.2), b = ss((L - 3.6) / 1.3), g = ss((L - 5.3) / .85), c = ss((L - 7.2) / 1.6);
    let F = E.map((x, i) => x + (S[i] - x) * a);
    F = F.map((x, i) => x + (M[i] - x) * b); F = F.map((x, i) => x + (MID[i] - x) * g); F = F.map((x, i) => x + (S[i] - x) * c);
    let v = mix(vEarth, vSol, ss((L + 7.6) / 3)); v = mix(v, vMW, ss((L + 1.5) / 4.5)); v = mix(v, vG, ss((L - 5.3) / .85)); v = mix(v, vWeb, ss((L - 7.3) / 1.8));
    return { F, logD: L + (PH ? .2 * ss((L + 5) / 1) + .06 * ss((L - 5.4) / .7) * (1 - ss((L - 7) / 1.2)) : 0), yaw: Math.atan2(v[0], v[2]) + .018 * t, pitch: Math.asin(cl(v[1], -1, 1)) };
  };
  const step = async (t, o) => pg.evaluate(([o, ms]) => { window.__t = ms; deepfield.film(o); deepfield.step(ms); }, [o, 100000 + t * 1000]);
  // warm up every scale so textures, galaxies and the web get built
  let w0 = Date.now(); for (const k of KEYS) for (let i = 0; i < 2; i++) { await step(k[0], state(k[0])); console.log('warm', k[0].toFixed(1), (Date.now() - w0) / 1000 | 0); }
  for (let i = 0; i < 46; i++) { await step(i % 2 ? 0 : KEYS[4][0], state(i % 2 ? 0 : KEYS[4][0])); if ((await pg.evaluate(() => deepfield.ready())).heavy === 0) break; }
  for (let i = 0; i < 8; i++) await step(0, state(0));
  console.log('ready', JSON.stringify(await pg.evaluate(() => deepfield.ready())));
  const mode = process.argv[2];
  if (mode === 'test') {
    for (const t of process.argv.slice(3).map(Number)) { await step(t, state(t)); await step(t, state(t)); const t0 = Date.now(); await pg.screenshot({ path: `t_${t}.png` }); if (t > 8.5 && t < 9) console.log(JSON.stringify(await pg.evaluate(() => ["milkyway", "andromeda", "triangulum"].map(i => { const o = deepfield.byId(i); return [i, Math.round(o.app), o.g.visible, !!o.disc, o.disc && +o.disc.material.opacity.toFixed(2), o.pm && +o.pm.uniforms.uOpacity.value.toFixed(3), o.rp.map(v => +v.toFixed(2))]; })))); console.log(t, DUR, state(t).logD.toFixed(2), Date.now() - t0); }
  } else {
    fs.mkdirSync(OUT, { recursive: true }); const N = Math.round(DUR * 24); const F0 = +(process.env.F0 || 0);
    for (let f = F0; f < Math.min(N, +(process.env.F1 || 1e9)); f++) { await step(f / 24, state(f / 24)); await pg.screenshot({ path: `${OUT}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 }); if (f % 24 === 0) console.log(f, new Date().toISOString()); }
    console.log('DONE');
  }
  await br.close();
})();
