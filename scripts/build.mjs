// Puts src/ and content/ together into dist/, the finished site. Run: node scripts/build.mjs
import { readFile, writeFile, rm, cp } from 'node:fs/promises';
const root = new URL('..', import.meta.url), R = f => readFile(new URL(f, root), 'utf8');
const cfg = JSON.parse(await R('content/projects.json')), live = JSON.parse(await R('content/live.json'));
const day = d => new Date(d.length < 11 ? d + 'T12:00Z' : d), at = day(live.at), nice = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });

/* the table: everything in projects.json, plus any new public repo nobody has written up yet */
const parent = n => cfg.sameProject[n] || n, first = {};
for (const [n, r] of Object.entries(live.repos)) if (r.created && (!first[parent(n)] || r.created < first[parent(n)])) first[parent(n)] = r.created;
const known = new Set(cfg.projects.map(p => p.repo)), used = new Set(cfg.projects.map(p => p.symbol)), missing = [];
const E = cfg.projects.filter(p => live.repos[p.repo] || (missing.push(p.repo), false)).map(p => { const r = live.repos[p.repo]; return { n: p.name, s: p.symbol, r: p.repo, c: p.family, l: Math.max(1, r.lines), d: first[p.repo], k: p.made, t: p.line, a: p.section, u: p.link }; });
const fresh = [];
if (cfg.addNewReposToTable) for (const [n, r] of Object.entries(live.repos)) {
  if (known.has(n) || cfg.hide.includes(n) || cfg.sameProject[n] || r.empty || !r.lines) continue;
  const name = n.replace(/[-_]v?\d[\d.]*$/, '').replace(/[-_]+/g, ' '), L = name.replace(/[^a-z]/gi, '');
  const s = [...L.slice(1)].map(c => L[0].toUpperCase() + c.toLowerCase()).find(x => !used.has(x)) || L[0].toUpperCase(); used.add(s); fresh.push(n);
  E.push({ n: name, s, r: n, c: 'new', l: r.lines, d: r.created, k: 'New', t: r.desc || 'Fresh out of the lab.', u: r.pages ? `https://${cfg.owner.toLowerCase()}.github.io/${n}/` : undefined });
}
E.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

/* the games inside Game Night, by name, read from its code by collect.mjs */
const G = live.games || [], games = G.reduce((n, g) => n + g.list.length, 0);

/* words like {{count}} or {{Stagehand.version}}, in index.html and in projects.json */
const W = Array(52).fill(0); for (const r of Object.values(live.repos)) (r.weeks || []).forEach((v, i) => { W[i] += v; });
const ver = r => (r.version || r.tag || '').replace(/^v/, '');
const facts = { count: E.length, games, commits: W.reduce((a, b) => a + b).toLocaleString('en-US'), asOf: nice(at), lines: E.reduce((a, e) => a + e.l, 0).toLocaleString('en-US') };
const word = k => { if (k in facts) return facts[k]; const [n, f] = k.split('.'); if (n === 'cap') return cfg.captions[f]; const r = live.repos[n]; if (!r) throw Error(`{{${k}}}: no public repo called ${n}`);
  if (f === 'version') return ver(r).split('.').slice(0, 2).join('.'); if (f === 'weeks') return Math.max(1, Math.round((day(r.pushed) - day(first[n])) / 6048e5)); if (f === 'lines') return r.lines.toLocaleString('en-US'); throw Error(`{{${k}}}: unknown`); };
const fill = s => s.replace(/\{\{([\w.-]+)\}\}/g, (m, k) => word(k));
const sizes = JSON.parse(await R('content/sizes.json')), stems = JSON.parse(await R('content/stems.json'));
const html = fill(await R('src/index.html')).replace(/<(img|video)\b[^>]*?(?:src|poster)="img\/((?:s\/)?[\w-]+)\.webp"[^>]*>/g, (m, t, n) => / width=/.test(m) || !sizes[n] ? m : m.replace('<' + t, `<${t} width="${sizes[n][0]}" height="${sizes[n][1]}"`));
const data = fill('/* Made by scripts/build.mjs from content/. Edit content/projects.json, not this file. */\n' + Object.entries({ OWNER: cfg.owner, TINT: cfg.families, RUNGS: cfg.ladder, REELS: cfg.pictures, SWITCH: cfg.tabs, FEATURES: cfg.features, SONG: cfg.song, GAMECOUNT: games, GAMES: G, STEMS: stems, SIZES: Object.fromEntries(Object.entries(sizes).filter(([k]) => k.startsWith('s/')).map(([k, v]) => [k.slice(2), v])) }).map(([k, v]) => `window.${k} = ${JSON.stringify(v)};`).join('\n') + '\nwindow.ELEMENTS = [\n' + E.map(e => ' ' + JSON.stringify(e)).join(',\n') + '\n];\n');

await rm(new URL('dist', root), { recursive: true, force: true }); await cp(new URL('src', root), new URL('dist', root), { recursive: true });
await writeFile(new URL('dist/index.html', root), html); await writeFile(new URL('dist/data.js', root), data); await writeFile(new URL('dist/.nojekyll', root), '');
console.log(`dist/: ${E.length} projects, ${games} games, ${facts.commits} commits, as of ${facts.asOf}`);
if (fresh.length) console.log('New repos, added with a stand-in line. Write them up in content/projects.json: ' + fresh.join(', '));
if (missing.length) console.log('Listed but not public (or renamed), left out: ' + missing.join(', '));
