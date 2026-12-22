// Retakes the screenshots of the apps that run in a browser, from their live pages, into shots/.
// Run: npm run shoot                 everything
//      npm run shoot -- magnitude    one app
// To add an app: add an entry to APPS. Each step is one picture: a name, and what to do before taking it.
// SHOOT_FROM=/folder/with/repos takes them from local copies instead of the live pages.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
const cfg = JSON.parse(await readFile(new URL('../content/projects.json', import.meta.url), 'utf8')), local = process.env.SHOOT_FROM, only = process.argv.slice(2);
const click = (...s) => async p => { for (const q of s) { await p.waitForSelector(q, { state: 'attached', timeout: 60000 }); await p.evaluate(x => document.querySelector(x).click(), q); await p.waitForTimeout(3000); } };
const hash = h => async p => { await p.evaluate(x => { location.hash = x; }, h); };

const APPS = {
  magnitude: { repo: 'Magnitude', wait: 5000, steps: [
    ['magnitude-universe', hash('universe')], ['magnitude-earth', hash('earth')], ['magnitude-whale', hash('whale')], ['magnitude-dna', hash('dna')], ['magnitude-atom', hash('atom')]] },
  'magnitude-phone': { repo: 'Magnitude', phone: true, wait: 5000, steps: [['magnitude-phone', hash('sun')]] },
  uptime: { repo: 'Uptime-Game', wait: 5000, steps: [['uptime-closet', click('#startBtn')]] },
  /* a late save, so the pictures show the far end of the game */
  'uptime-late': { repo: 'Uptime-Game', wait: 7000, before: p => p.addInitScript(() => { const fill = (kinds, racks, n = 10) => Object.fromEntries([...racks].flatMap((r, i) => Array.from({ length: n }, (_, j) => [r + j, { m: kinds[(i * 3 + j) % kinds.length], on: 1, f: 0 }]))), room = (up, sl) => ({ un: true, up: up.split(' '), sl, T: 24, tol: 100, trip: false, down: 0, upt: 1 });
      if (!localStorage.getItem('uptime-c2c-v2')) localStorage.setItem('uptime-c2c-v2', JSON.stringify({ v: 2, money: 4.2e7, life: 9e8, tp: 240, rep: 5, inc: 0, cur: 4, t: Date.now(), aitV: 1, tech: 'linux cable ebay surge label ssh docker compose nginx monitoring gpus liquid asic ml'.split(' '),
        locs: { closet: room('door fan eth shelf vent ups foam switch circuit', { s4: { m: 'pi4', on: 1, f: 0 } }), basement: room('boxfan rack c20 ups ac tenG c2 foam fiber mini', fill(['r640', 'epyc'], 'a', 6)), garage: room('exhaust cable ac panel fiber aisle gen rackB ac2 service', fill(['epyc', 'gpu', 'r640'], 'ab')), colo: room('remote xc whip cageB rdhx ip cageC whip2', fill(['sled', 'gpu8', 'epyc'], 'abc')), dc: room('buildC crah gen sub buildE dlc dark buildG sub2', fill(['gpu8', 'liq', 'asic', 'sled'], 'abcdefgh')) } })); }), steps: [
    ['uptime-datacenter', click('#startBtn')], ['uptime-garage', click('[data-loc="2"]')], ['uptime-tree', click('#treeBtn')]] },
  deepfield: { repo: 'Deepfield', wait: 15000, ready: () => window.deepfield, hide: 'header.top,#chips,#panel,footer.hud,#toast,#fh,#labels{display:none!important}', steps: ['Saturn', 'Solar System', 'Milky Way', 'Pillars of Creation', 'Observable Universe'].map(n => ['deepfield-' + n.toLowerCase().split(' ').pop(), async p => { await p.fill('#q', n); await p.waitForTimeout(1500); await p.press('#q', 'Enter'); await p.waitForTimeout(2000); await p.waitForFunction(() => !window.deepfield.dbg().anim, null, { timeout: 180000 }); }]) },
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
let base = `https://${cfg.owner.toLowerCase()}.github.io`, srv;
if (local) { srv = createServer(async (q, r) => { let f = decodeURIComponent(q.url.split(/[?#]/)[0]); if (f.endsWith('/')) f += 'index.html'; try { const b = await readFile(join(local, f)); r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0); base = `http://127.0.0.1:${srv.address().port}`; }

const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
for (const [name, a] of Object.entries(APPS)) {
  if (only.length && !only.some(o => name.startsWith(o))) continue;
  const p = await b.newPage(a.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  try {
    if (process.env.THREE_DIR) await p.route(/(jsdelivr|unpkg|cdnjs)[^?]*three[^?]*\.js/, async (r, q) => { const f = q.url().replace(/^.*?three(?:@|\.js\/)[^/]+\//, ''); try { await r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: await readFile(join(process.env.THREE_DIR, f)) }); } catch { await r.abort(); } });
    await a.before?.(p); await p.goto(`${base}/${a.repo}/`, { timeout: 90000 }); if (a.ready) await p.waitForFunction(a.ready, null, { timeout: 180000 });
    await p.waitForTimeout(a.wait); if (a.hide) await p.addStyleTag({ content: a.hide });
    for (const [file, act] of a.steps) { try { await act(p); await p.waitForTimeout(a.wait); await p.screenshot({ path: new URL(`../shots/${file}.jpg`, import.meta.url).pathname, type: 'jpeg', quality: 92, timeout: 120000 }); await rm(new URL(`../shots/${file}.png`, import.meta.url), { force: true }); console.log('took', file); } catch (e) { failed++; console.log(`::warning::${file}: ${e.message.split('\n')[0]}. Keeping the old picture.`); } }
  } catch (e) { failed++; console.log(`::warning::${name}: ${e.message.split('\n')[0]}. Keeping the old pictures.`); }
  await p.close();
}
await b.close(); srv?.close(); console.log(failed ? `${failed} could not be taken` : 'All taken');
