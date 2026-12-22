// Turns every picture in shots/ into a small web one in src/img/s/. Run: npm run pictures
// shots/pizza-kitchen.png (or .jpg) becomes src/img/s/pizza-kitchen.webp, 1600 px wide at most.
import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const from = new URL('../shots/', import.meta.url), to = new URL('../src/img/s/', import.meta.url), book = new URL('../content/pictures.json', import.meta.url); await mkdir(to, { recursive: true });
let done = {}; try { done = JSON.parse(await readFile(book, 'utf8')); } catch { } /* fingerprints, so only new or changed pictures are made again */
let n = 0; const now = {};
for (const f of (await readdir(from)).sort()) {
  if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
  const raw = await readFile(new URL(f, from)), print = createHash('sha1').update(raw).digest('hex').slice(0, 12), out = new URL(f.replace(/\.\w+$/, '.webp'), to); now[f] = print;
  if (done[f] === print && await access(out).then(() => true, () => false)) continue;
  await sharp(raw).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80, effort: 6 }).toFile(out.pathname); n++; console.log(f);
}
/* sizes, so the page keeps its shape while pictures load and links land in the right place */
const sizes = {}; for (const [dir, pre] of [[to, 's/'], [new URL('../src/img/', import.meta.url), '']]) for (const f of (await readdir(dir)).filter(f => f.endsWith('.webp')).sort()) { const m = await sharp(new URL(f, dir).pathname).metadata(); sizes[pre + f.replace('.webp', '')] = [m.width, m.height]; }
await writeFile(new URL('../content/sizes.json', import.meta.url), JSON.stringify(sizes).replace(/\],/g, '],\n ') + '\n');
await writeFile(book, JSON.stringify(now, null, 1) + '\n');
console.log(n ? `${n} pictures made` : 'No new pictures in shots/');
