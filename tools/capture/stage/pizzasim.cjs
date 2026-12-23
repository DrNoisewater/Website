// Pizza SIM for the stage: the title screen's busy demo shop, stepped frame by frame, interface hidden.
// Build the game (dist/index.html), then: ENV=1020 WARM=285 CAM=<json> node pizzasim.cjs <PizzaSim/dist/index.html> <frame folder> wide|tall film; then sh loop.sh
// wide CAM={"distance":20.8,"yaw":0.3,"pitch":0.93,"target":[0,0.6,1.0]}  tall CAM={"distance":31}
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , GAME, OUT, SHAPE = 'wide', MODE = 'test'] = process.argv, FPS = 24, TALL = SHAPE === 'tall';
const VIEW = TALL ? { width: 540, height: 675 } : { width: 1280, height: 560 };
const E = process.env;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: VIEW, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.route(/^https?:/, r => r.abort());
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; window.__q = []; window.__t = 1000; window.requestAnimationFrame = cb => __q.push(cb);
    window.__step = (n, dt, draw) => { const w = window.pizza.world, R = w.renderer, r = R.render; if (!draw) R.render = () => {}; for (let i = 0; i < n; i++) { __t += dt; const q = __q.splice(0); q.forEach(f => f(__t)); } R.render = r; }; });
  await p.goto('file://' + path.resolve(GAME)); await p.waitForFunction('window.pizza');
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas#world,canvas{visibility:visible!important}' });
  await p.waitForTimeout(1000); await p.evaluate(() => { const w = window.pizza.world; w.opts.maxDpr = 2; w.opts.shadows = true; w.opts.detail = true; w.resize(); w.renderer.setShadowSize?.(2048); });
  const info = await p.evaluate(() => { const a = window.pizza, c = a.world.controls; return { canv: [...document.querySelectorAll('canvas')].map(c => c.id + ' ' + c.width + 'x' + c.height), goal: c.goal, keys: Object.keys(a.world) }; });
  console.log(JSON.stringify(info));
  await p.evaluate(([cam, warm, env]) => { const a = window.pizza, c = a.world.controls; c.autoRotate = 0; a.world.envOverride = env; c.reset(); Object.assign(c.goal, cam); c.yaw = c.goal.yaw; c.pitch = c.goal.pitch; c.distance = c.goal.distance; c.target = [...c.goal.target]; __step(warm, 100, false); }, [JSON.parse(E.CAM || '{}'), +(E.WARM || 300), E.ENV ? +E.ENV : null]);
  const info2 = () => p.evaluate(() => { const d = window.pizza.demo, st = d.stores[0]; const c = {}; st.customers.forEach(x => c[x.state] = (c[x.state] || 0) + 1); return JSON.stringify({ min: d.minute, c, orders: st.orders.length, floats: window.pizza.world.floaters.length }); });
  console.log(await info2());
  if (MODE === 'test') { await p.evaluate(() => __step(2, 1000 / 24, true)); await p.screenshot({ path: path.join(OUT, 'test.jpg'), type: 'jpeg', quality: 90 }); }
  else {
    const N = Math.round(FPS * +(E.SEC || 9.5)); let t = Date.now();
    for (let n = 0; n < N; n++) { await p.evaluate(() => __step(1, 1000 / 24, true)); await p.screenshot({ path: path.join(OUT, String(n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 95, timeout: 120000 }); if (n % 24 === 0) console.log(n, ((Date.now() - t) / 1000 | 0) + 's', await info2()); }
  }
  await b.close();
})();
