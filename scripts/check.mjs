// Stops a broken page from going out. Run: node scripts/check.mjs   (add --look to open it in Chrome and save pictures)
import { readFile, access, readdir, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
const dist = new URL('../dist/', import.meta.url), bad = [], html = await readFile(new URL('index.html', dist), 'utf8'), data = await readFile(new URL('data.js', dist), 'utf8');
const w = {}; new Function('window', data)(w);
const there = f => access(new URL(f, dist)).then(() => true, () => false);
const files = new Set([...html.matchAll(/(?:src|poster)="([^"#:]+)"/g)].map(m => m[1])); for (const l of Object.values(w.REELS)) for (const p of l) files.add(`img/s/${p[0]}.webp`); for (const l of Object.values(w.FEATURES)) for (const p of l) files.add(`img/s/${p[0]}.webp`); for (const l of Object.values(w.SWITCH)) for (const p of l) for (const f of [p.picture, p.phone]) if (f) files.add(`img/s/${f}.webp`);
for (const [, f] of html.matchAll(/data-src="([^"]+)"/g)) files.add(f);
for (const k of Object.keys(w.STEMS.peaks)) files.add(`audio/stem-${k}.mp3`);
for (const d of ['lab', 'gear']) for (const f of await readdir(new URL(`img/${d}/`, dist))) if (f !== 'nothing.webp') files.add(`audio/pedals/${f.replace('.webp', '')}.mp3`); /* every pedal but Nothing has a sound */
for (const f of files) if (!await there(f)) bad.push('missing file: ' + f);
const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
for (const [, a] of html.matchAll(/href="#([^"]+)"/g)) if (!ids.has(a)) bad.push('link to nowhere: #' + a);
if (w.GAMECOUNT < 11) bad.push('the list of games came out short: ' + w.GAMECOUNT);
for (const e of w.ELEMENTS) { if (e.a && !ids.has(e.a)) bad.push(`${e.n}: there is no section "${e.a}"`); if (!e.d) bad.push(`${e.n}: no start date`); }
const syms = w.ELEMENTS.map(e => e.s); syms.forEach((s, i) => { if (syms.indexOf(s) !== i) bad.push('symbol used twice: ' + s); });
if (/\{\{/.test(html + data)) bad.push('a {{word}} was not filled in');

if (process.argv.includes('--look')) {
  const { chromium } = await import('playwright-core'), type = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = createServer(async (q, r) => { const f = decodeURIComponent(q.url.split(/[?#]/)[0].slice(1)) || 'index.html'; try { const b = await readFile(new URL(f, dist)); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await mkdir(new URL('../look/', import.meta.url), { recursive: true });
  for (const [name, width, height] of [['phone', 390, 780], ['desktop', 1280, 800]]) {
    const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => bad.push(`${name}: ${e.message}`)); p.on('response', r => { if (r.status() === 404 && !r.url().includes('favicon')) bad.push(`${name}: 404 ${r.url()}`); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html#stagehand`); await p.waitForTimeout(2500);
    const s = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, gl: !document.documentElement.classList.contains('nogl'), cells: document.querySelectorAll('#cells button').length }));
    if (s.wide) bad.push(name + ': the page scrolls sideways'); if (!s.gl) bad.push(name + ': the particles did not start'); if (s.cells < 20) bad.push(name + ': the table is empty');
    if (s.gl) await p.evaluate(() => Grains.debug('skull', document.querySelector('#stagehand .spec'), { t: 3 }));
    await p.screenshot({ path: new URL(`../look/${name}.png`, import.meta.url).pathname }); await p.close();
  }
  await b.close(); srv.close();
}
if (bad.length) { console.error('Not ready:\n- ' + [...new Set(bad)].join('\n- ')); process.exit(1); }
console.log(`Checked: ${files.size} files, ${w.ELEMENTS.length} projects, all good.`);
