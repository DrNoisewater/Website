// Puts src/ and content/ together into dist/, the finished site. Run: node scripts/build.mjs
import { readFile, writeFile, readdir, rm, cp } from 'node:fs/promises';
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
const esc = t => String(t).replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const setSize = html => html.replace(/<(img|video)\b[^>]*?(?:src|poster)="img\/((?:s\/)?[\w-]+)\.webp"[^>]*>/g, (m, t, n) => / width=/.test(m) || !sizes[n] ? m : m.replace('<' + t, `<${t} width="${sizes[n][0]}" height="${sizes[n][1]}"`));

/* The big names are spelled with real chemical elements, atomic number and all. A letter with no element of its own gets an outlined tile.
   As few of those as possible, then as few tiles as possible. BREAK says where a long name splits in two on a tall screen. */
const TABLE = 'H Hydrogen He Helium Li Lithium Be Beryllium B Boron C Carbon N Nitrogen O Oxygen F Fluorine Ne Neon Na Sodium Mg Magnesium Al Aluminum Si Silicon P Phosphorus S Sulfur Cl Chlorine Ar Argon K Potassium Ca Calcium Sc Scandium Ti Titanium V Vanadium Cr Chromium Mn Manganese Fe Iron Co Cobalt Ni Nickel Cu Copper Zn Zinc Ga Gallium Ge Germanium As Arsenic Se Selenium Br Bromine Kr Krypton Rb Rubidium Sr Strontium Y Yttrium Zr Zirconium Nb Niobium Mo Molybdenum Tc Technetium Ru Ruthenium Rh Rhodium Pd Palladium Ag Silver Cd Cadmium In Indium Sn Tin Sb Antimony Te Tellurium I Iodine Xe Xenon Cs Cesium Ba Barium La Lanthanum Ce Cerium Pr Praseodymium Nd Neodymium Pm Promethium Sm Samarium Eu Europium Gd Gadolinium Tb Terbium Dy Dysprosium Ho Holmium Er Erbium Tm Thulium Yb Ytterbium Lu Lutetium Hf Hafnium Ta Tantalum W Tungsten Re Rhenium Os Osmium Ir Iridium Pt Platinum Au Gold Hg Mercury Tl Thallium Pb Lead Bi Bismuth Po Polonium At Astatine Rn Radon Fr Francium Ra Radium Ac Actinium Th Thorium Pa Protactinium U Uranium Np Neptunium Pu Plutonium Am Americium Cm Curium Bk Berkelium Cf Californium Es Einsteinium Fm Fermium Md Mendelevium No Nobelium Lr Lawrencium Rf Rutherfordium Db Dubnium Sg Seaborgium Bh Bohrium Hs Hassium Mt Meitnerium Ds Darmstadtium Rg Roentgenium Cn Copernicium Nh Nihonium Fl Flerovium Mc Moscovium Lv Livermorium Ts Tennessine Og Oganesson'.split(' '), ATOM = new Map(TABLE.flatMap((x, i) => i % 2 ? [] : [[x.toLowerCase(), { s: x, n: i / 2 + 1, name: TABLE[i + 1] }]]));
const BREAK = { Stagehand: 'Stage|hand', Deepfield: 'Deep|field', Magnitude: 'Magni|tude', Undertone: 'Under|tone', FengShui: 'Feng|Shui' };
const atoms = w => { w = w.toLowerCase(); const best = [{ cost: 0, t: [] }]; for (let i = 1; i <= w.length; i++) for (const n of [2, 1]) { if (i < n) continue; const k = w.slice(i - n, i), a = ATOM.get(k); if (!a && n > 1) continue; const cost = best[i - n].cost + (a ? 1 : 100); if (!best[i] || cost <= best[i].cost) best[i] = { cost, t: [...best[i - n].t, a || { s: k.toUpperCase() }] }; } return best[w.length].t; };
const GAP = .07, SPACE = .42, wide = n => n + (n - 1) * GAP;
const spelled = name => { const real = name.includes(' '), lines = (BREAK[name] || name).split(/[ |]/).map(atoms), n = lines.flat().length, one = lines.reduce((s, l) => s + wide(l.length), 0) + (lines.length - 1) * (real ? SPACE : GAP), two = lines.length > 1 && n > 5; let i = 0;
  return { vars: `--u:${one.toFixed(2)};--v:${(two ? Math.max(...lines.map(l => wide(l.length))) : one).toFixed(2)};--r:${two ? lines.length : 1}`,
    html: v => `<span class="sr">${name}</span><span class="els${two ? ' two' : ''}" aria-hidden="true" style="${v}">${lines.map(l => `<span${real ? ' class="sp"' : ''}>${l.map(a => `<span class="el${a.n ? '' : ' no'}" style="--i:${i++}">${a.n ? `<span class="at">${a.n}</span>` : ''}<span class="sy${a.s.length > 1 ? /[gyp]$/.test(a.s) ? ' s2 dn' : ' s2' : ''}">${a.s}</span>${a.n ? `<span class="nm">${a.name}</span>` : ''}</span>`).join('')}</span>`).join('')}</span>` }; };
const tiles = name => { const s = spelled(name); return s.html(s.vars); };

/* the pages: src/pages/<name>.html becomes <name>.html. The first line of each says what goes round it:
   title, about, credits (names from "credits" in projects.json, or "all"), css and scripts (extra files for this page only) */
const staged = await readdir(new URL('src/img/stage/', root)); /* one picture per app, from the front page's films */
const pages = {};
for (const f of (await readdir(new URL('src/pages/', root))).filter(f => f.endsWith('.html'))) { const raw = await R('src/pages/' + f), m = raw.match(/^<!--(\{.*\})-->\n/); if (!m) throw Error(`${f}: the first line should be <!--{"title": ...}-->`); pages[f.slice(0, -5)] = { ...JSON.parse(m[1]), body: raw.slice(m[0].length) }; }
const file = id => id + '.html', apps = cfg.apps, app = id => apps.find(a => a.id === id), areaOf = id => Object.keys(cfg.chapters).find(k => cfg.chapters[k].some(c => c.id === id)), ownerOf = id => areaOf(id) || (app(id) ? id : '');

/* which page holds which spot: for links, and so that old links to the one long page still arrive */
const spot = {}; for (const [n, p] of Object.entries(pages)) for (const [, id] of p.body.matchAll(/<(?:section|article|figure|div)\b[^>]*? id="([^"]+)"/g)) spot[id] ??= id === n ? file(n) : `${file(n)}#${id}`;
for (const e of E) if (e.a) { if (!spot[e.a]) throw Error(`${e.n}: no page has a spot called "${e.a}"`); e.h = spot[e.a]; delete e.a; }
const moved = Object.fromEntries(Object.entries(spot).filter(([id, u]) => !u.startsWith('index.html') && !pages.index.body.includes(`id="${id}"`)));

const chip = (a, on) => `<a href="${file(a.id)}"${on ? ' aria-current="page"' : ''}>${a.name}</a>`;
const arrow = (dir, a) => `<a class="orb" data-dir="${dir}" href="${file(a.id)}" aria-label="${dir === 'left' ? 'Back to' : 'On to'} ${a.name}"></a>`;
const late = ['tools', 'home']; /* these need ctl.js and site.js first */
const page = (n, p) => {
  const own = ownerOf(n), a = app(own), ch = own && cfg.chapters[own], i = apps.indexOf(a), k = ch ? ch.findIndex(c => c.id === n) : -1, here = ch && k > 0 ? ch[k] : a;
  const home = { id: 'index', name: 'Noisewater Labs', color: '#f2b928' }, later = ch && k < ch.length - 1 ? ch[k + 1] : apps[i + 1] || home, before = ch && k > 0 ? ch[k - 1] : i > 0 ? apps[i - 1] : home, inside = ch && ch.includes(later), shot = [later.id, later.id.split('-').pop()].find(x => staged.includes(x + '.webp'));
  const parts = {
    title: n === 'index' ? p.title : `${p.title} · Noisewater Labs`, about: p.about, search: p.search || p.about, page: n, app: own || '', area: ch ? ' data-area' : '', quiet: n === 'index' ? '' : "sessionStorage.setItem('nw-seen','1'),",
    moved: n === 'index' ? `{const m=${JSON.stringify(moved)}[location.hash.slice(1)];if(m)location.replace(m)}\n` : '',
    styles: ['site', ...(p.css || []), 'ctl', ...(p.css2 || [])].map(c => `<link rel="stylesheet" href="${c}.css">`).join('\n'),
    splash: n === 'index' ? parts0.splash : '',
    menu: [...apps, { id: 'index', hash: '#table', name: 'All projects', symbol: String(E.length), color: '#f2b928', line: 'Everything, in the order it was made' }].map((x, j) => `<a href="${file(x.id)}${x.hash || ''}"${x.id === own ? ' data-here' : ''} style="--c:${x.color};--i:${j}"><b aria-hidden="true">${x.symbol}</b><span><strong>${x.name}</strong><span>${x.line}</span></span><i class="disc"></i></a>`).join(''),
    dock: a ? `<nav id="dock" aria-label="Move between ${ch ? 'chapters' : 'apps'}" style="--c:${a.color}">${arrow('left', before)}<button type="button" class="here" aria-label="Open the menu"><b class="sq">${a.symbol}</b><b class="nm"><span>${here.name === 'Overview' ? a.name : here.name}</span></b><i class="way"><i></i></i></button>${arrow('right', later)}</nav>` : '',
    chapters: ch ? `<nav id="chapters" aria-label="${a.name}"><div class="in"><b>${a.name}</b><div class="stops">${ch.map(c => chip(c, c.id === n)).join('')}</div></div></nav>\n` : '',
    main: a ? p.body.trim().replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/, (m, x, t) => `<h1${x}>${tiles(t)}</h1>`).replace(/<section\b[^>]*>/, '$&<i class="floor" aria-hidden="true"></i>') : p.body.trim().replace(/<h1>(Noisewater Labs)<\/h1>/, (m, t) => `<h1>${tiles(t)}</h1>`).replace(/<article class="run[^>]*? data-n="([^"]+)"(?=>)/g, (m, t) => `${m} style="${spelled(t).vars}"`).replace(/(<article class="run[\s\S]*?<h2>)([^<]+)/g, (m, x, t) => x + tiles(t)).replace(/(<nav class="apps"[^>]*>)<\/nav>/, (m, t) => t + apps.map(x => `<a href="${file(x.id)}" data-grow style="--c:${x.color}"><b>${x.symbol}</b><span>${x.name}</span></a>`).join('') + '</nav>'), /* the floor is the stage's colour, for grow.js */
    next: a ? `<nav class="onward" aria-label="Keep going"><a class="next" data-grow data-to="${later.id}" href="${file(later.id)}" style="--c:${later.color || a.color}${later.ink ? `;--t:${later.ink}` : ''}">${shot ? `<img class="shot" src="img/stage/${shot}.webp" alt="" loading="lazy">` : ''}<span class="in"><small>${inside ? `Next in ${a.name}` : later === home ? 'That was all of them' : 'Next app'}</small><strong>${tiles(later.name)}</strong><span>${later.line || 'Back to the collider, and everything else'}</span><i class="disc"></i></span></a></nav>` : '',
    foot: n === 'index' ? parts0.foot : `<nav class="go" aria-label="Links"><a href="index.html">All the apps</a><a href="https://github.com/${cfg.owner}">Everything on GitHub</a></nav>`,
    credits: (p.credits === 'all' ? Object.keys(cfg.credits) : ['app', ...(p.credits || []), 'type']).map(c => cfg.credits[c]).join(' '),
    scripts: ['data', 'grains', ...(p.scripts || []).filter(x => !late.includes(x)), 'ctl', 'site', ...(p.scripts || []).filter(x => late.includes(x))].map(s => `<script src="${s}.js"></script>`).join('\n') };
  for (const q of ['title', 'about', 'search']) parts[q] = esc(parts[q]);
  return setSize(fill(parts0.shell.replace(/\[\[(\w+)\]\]/g, (m, q) => { if (!(q in parts)) throw Error('shell.html: ' + m); return parts[q]; })));
};
const parts0 = Object.fromEntries(await Promise.all(['shell', 'splash', 'foot'].map(async f => [f, await R(`src/parts/${f}.html`)])));
const data = fill('/* Made by scripts/build.mjs from content/. Edit content/projects.json, not this file. */\n' + Object.entries({ OWNER: cfg.owner, APPS: apps, STAGED: apps.map(a => a.id).filter(id => staged.includes(id + '.webp')), TINT: cfg.families, RUNGS: cfg.ladder, REELS: cfg.pictures, SWITCH: cfg.tabs, FEATURES: cfg.features, SONG: cfg.song, GAMECOUNT: games, GAMES: G, STEMS: stems, SIZES: Object.fromEntries(Object.entries(sizes).filter(([k]) => k.startsWith('s/')).map(([k, v]) => [k.slice(2), v])) }).map(([k, v]) => `window.${k} = ${JSON.stringify(v)};`).join('\n') + '\nwindow.ELEMENTS = [\n' + E.map(e => ' ' + JSON.stringify(e)).join(',\n') + '\n];\n');

const dist = new URL('dist/', root), inner = [new URL('src/pages', root).pathname, new URL('src/parts', root).pathname];
await rm(dist, { recursive: true, force: true }); await cp(new URL('src', root), dist, { recursive: true, filter: f => !inner.includes(f) });
for (const [n, p] of Object.entries(pages)) await writeFile(new URL(file(n), dist), page(n, p));
await writeFile(new URL('data.js', dist), data); await writeFile(new URL('.nojekyll', dist), '');
console.log(`dist/: ${Object.keys(pages).length} pages, ${E.length} projects, ${games} games, ${facts.commits} commits, as of ${facts.asOf}`);
if (fresh.length) console.log('New repos, added with a stand-in line. Write them up in content/projects.json: ' + fresh.join(', '));
if (missing.length) console.log('Listed but not public (or renamed), left out: ' + missing.join(', '));
