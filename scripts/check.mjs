// Stops a broken page from going out. Run: node scripts/check.mjs   (add --look to open every page in Chrome and save pictures in look/)
import { readFile, access, readdir, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
const dist = new URL('../dist/', import.meta.url), bad = [], data = await readFile(new URL('data.js', dist), 'utf8');
const names = (await readdir(dist)).filter(f => f.endsWith('.html')), pages = Object.fromEntries(await Promise.all(names.map(async f => [f, await readFile(new URL(f, dist), 'utf8')])));
const w = {}; new Function('window', data)(w);
const there = f => access(new URL(f, dist)).then(() => true, () => false);

/* every file a page asks for */
const files = new Set(), idsOf = {};
for (const [f, html] of Object.entries(pages)) {
  for (const [, u] of html.matchAll(/(?:src|poster|data-src|data-small|data-still|data-poster|srcset)="([^"#:]+)"/g)) files.add(u); for (const [, u] of html.matchAll(/<link [^>]*href="([^"#:]+)"/g)) files.add(u);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); idsOf[f] = new Set(ids); ids.forEach((x, i) => { if (ids.indexOf(x) !== i) bad.push(`${f}: the id "${x}" is used twice`); });
}
for (const l of Object.values(w.REELS)) for (const p of l) files.add(`img/s/${p[0]}.webp`); for (const l of Object.values(w.FEATURES)) for (const p of l) files.add(`img/s/${p[0]}.webp`); for (const l of Object.values(w.SWITCH)) for (const p of l) for (const f of [p.picture, p.phone]) if (f) files.add(`img/s/${f}.webp`);
for (const k of Object.keys(w.STEMS.peaks)) files.add(`audio/stem-${k}.mp3`);
for (const h of ['crash', 'hat', 'snare', 'tom1', 'tom2', 'floor', 'ride', 'kick']) for (const v of ['soft', 'hard']) files.add(`audio/kit/${h}-${v}.mp3`); files.add('drums.json'); /* the kit on the Drums page */
for (const d of ['lab', 'gear']) for (const f of await readdir(new URL(`img/${d}/`, dist))) if (f !== 'nothing.webp') files.add(`audio/pedals/${f.replace('.webp', '')}.mp3`); /* every pedal but Nothing has a sound */
for (const f of files) if (!await there(f)) bad.push('missing file: ' + f);

/* every link between the pages, and that every page can be reached from the front page */
const lands = (from, u) => { const [f, id] = u.split('#'), to = f || from; if (!pages[to]) bad.push(`${from}: link to nowhere: ${u}`); else if (id && !idsOf[to].has(id)) bad.push(`${from}: ${to} has no spot called "${id}"`); return to; };
const next = Object.fromEntries(Object.entries(pages).map(([f, html]) => [f, [...html.matchAll(/<a\b[^>]* href="((?:[\w-]+\.html)?(?:#[\w-]+)?)"/g)].map(m => lands(f, m[1]))]));
const seen = new Set(['index.html']); for (const f of seen) (next[f] || []).forEach(t => seen.add(t)); for (const f of names) if (!seen.has(f)) bad.push('no way to get to ' + f);
for (const a of w.APPS) if (!pages[a.id + '.html']) bad.push(`${a.name} has no page`);
if (w.GAMECOUNT < 11) bad.push('the list of games came out short: ' + w.GAMECOUNT);
for (const e of w.ELEMENTS) { if (e.h) lands('the table', e.h); if (!e.d) bad.push(`${e.n}: no start date`); }
const syms = w.ELEMENTS.map(e => e.s); syms.forEach((s, i) => { if (syms.indexOf(s) !== i) bad.push('symbol used twice: ' + s); });
if (/\{\{|\[\[\w+\]\]/.test(Object.values(pages).join('') + data)) bad.push('a {{word}} was not filled in');

if (process.argv.includes('--look')) {
  const { chromium } = await import('playwright-core'), type = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = createServer(async (q, r) => { const f = decodeURIComponent(q.url.split(/[?#]/)[0].slice(1)) || 'index.html'; try { const b = await readFile(new URL(f, dist)); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await mkdir(new URL('../look/', import.meta.url), { recursive: true });
  const jobs = names.flatMap(f => [['phone', 390, 780], ['small', 360, 640], ['desktop', 1280, 800]].map(x => [f, ...x]));
  const open = async ([f, name, width, height]) => {
    const at = `${f} (${name})`, p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => bad.push(`${at}: ${e.message}`)); p.on('response', r => { if (r.status() === 404 && !r.url().includes('favicon')) bad.push(`${at}: 404 ${r.url()}`); });
    await p.addInitScript(() => { try { sessionStorage.setItem('nw-seen', '1'); } catch { } });
    await p.goto(`http://127.0.0.1:${srv.address().port}/${f}`); await p.waitForTimeout(1200);
    const s = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, gl: !document.documentElement.classList.contains('nogl'), cells: document.querySelector('#cells')?.children.length ?? 99, shape: document.querySelector('.spec')?.dataset.g }));
    if (s.wide) bad.push(at + ': the page scrolls sideways'); if (!s.gl) bad.push(at + ': the particles did not start'); if (s.cells < 20) bad.push(at + ': the table is empty');
    if (name !== 'small') { if (s.gl && s.shape) await p.evaluate(g => Grains.debug(g, document.querySelector('.spec'), { t: 3 }), s.shape); await p.screenshot({ path: new URL(`../look/${f.replace('.html', '')}-${name}.png`, import.meta.url).pathname }); }
    await p.close();
  };
  await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) await open(j).catch(e => bad.push(`${j[0]} (${j[1]}): ${e.message.split('\n')[0]}`)); }));
  await b.close(); srv.close();
}
if (bad.length) { console.error('Not ready:\n- ' + [...new Set(bad)].join('\n- ')); process.exit(1); }
console.log(`Checked: ${names.length} pages, ${files.size} files, ${w.ELEMENTS.length} projects, all good.`);
