// Fetches what changes on its own: dates, versions, commits per week and lines of code for every public repo.
// Writes content/live.json. Run: node scripts/collect.mjs   (GH_TOKEN is optional but avoids rate limits)
// Only repos that were pushed since last time are counted again, so a normal run takes seconds.
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const run = promisify(execFile), root = new URL('..', import.meta.url);
const read = async (f, d) => { try { return JSON.parse(await readFile(new URL(f, root), 'utf8')); } catch { return d; } };
const cfg = await read('content/projects.json'), old = await read('content/live.json', { repos: {} }), owner = cfg.owner;

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const api = async path => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch('https://api.github.com' + path, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'noisewater-site', ...(token && { authorization: 'Bearer ' + token }) }, signal: AbortSignal.timeout(30000) });
    if (r.status === 404 || r.status === 409) return null; // no release yet, or an empty repo
    if (r.ok) return r.json();
    if (i === 3) throw Error(`${path}: HTTP ${r.status}`);
    await new Promise(z => setTimeout(z, 3000 * (i + 1)));
  }
};

/* the lab's dashboard already gathers most of this every 3 hours, so start there and fall back to the API */
const viaDashboard = async () => {
  const r = await fetch(`https://raw.githubusercontent.com/${owner}/Dashboard/main/data.json`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Error('dashboard data: HTTP ' + r.status);
  const d = await r.json(), out = {};
  if (Date.now() - new Date(d.generated) > 3 * 864e5) throw Error('dashboard data is older than 3 days');
  for (const v of Object.values(d.repos)) if (!v.priv && !v.fork) out[v.name] = { created: v.created, pushed: v.pushedAt, desc: v.desc || '', pages: !!v.pages, tag: v.release?.tag || '', weeks: v.weeks || [], empty: !v.commit };
  return { at: d.generated, repos: out };
};
const viaApi = async () => {
  const out = {}, sun = new Date(); sun.setUTCHours(0, 0, 0, 0); sun.setUTCDate(sun.getUTCDate() - sun.getUTCDay());
  const start = new Date(sun - 51 * 7 * 864e5);
  for (let p = 1; ; p++) {
    const list = await api(`/users/${owner}/repos?per_page=100&page=${p}`);
    for (const r of list) {
      if (r.private || r.fork) continue;
      const rel = await api(`/repos/${r.full_name}/releases/latest`), weeks = Array(52).fill(0); let empty = false;
      for (let q = 1; ; q++) { const cs = await api(`/repos/${r.full_name}/commits?since=${start.toISOString()}&per_page=100&page=${q}`); if (!cs) { empty = true; break; } for (const c of cs) weeks[Math.min(51, Math.floor((new Date(c.commit.committer.date) - start) / 6048e5))]++; if (cs.length < 100) break; }
      out[r.name] = { created: r.created_at.slice(0, 10), pushed: r.pushed_at, desc: r.description || '', pages: r.has_pages, tag: rel?.tag_name || '', weeks, empty };
    }
    if (list.length < 100) return { at: new Date().toISOString(), repos: out };
  }
};
let src; try { src = await viaDashboard(); } catch (e) { console.log('Using the GitHub API:', e.message); src = await viaApi(); }

/* lines of code: non-blank lines in the project's own source files, libraries and build output left out */
const EXT = ['js', 'mjs', 'cjs', 'ts', 'tsx', 'py', 'go', 'cs', 'xaml', 'cpp', 'c', 'h', 'hpp', 'css', 'html', 'swift', 'kt'];
const SKIP = /(^|\/)(vendor|node_modules|bin|obj|build|dist|third_party|Packages|fixtures|unslop-preview|onnxruntime|TextMesh Pro|TutorialInfo)\/|\.min\.|\.g\.cs|AssemblyInfo/;
/* GitHub's default branch is sometimes an old side branch, so count main whenever there is one */
const git = (dir, ...a) => run('git', ['-C', dir, ...a], { maxBuffer: 1e9 }).then(r => r.stdout, e => { if (e.code === 1) return e.stdout || ''; throw e; });
/* every game in Game Night, by name, in the groups its own lobby uses */
let games = old.games;
const listGames = async dir => { const show = f => git(dir, 'show', 'HEAD:' + f), server = await show('server.js'), groups = [...server.matchAll(/\{ id: '(\w+)', name: '([^']+)' \}/g)].map(m => ({ id: m[1], name: m[2], list: [] })), usual = Object.fromEntries([...(server.match(/DEFAULT_CATEGORY = \{([^}]*)\}/)?.[1] || '').matchAll(/(\w+): '(\w+)'/g)].map(m => [m[1], m[2]]));
  for (const f of (await git(dir, 'ls-tree', '--name-only', 'HEAD', 'games/')).split('\n').filter(f => /\.js$/.test(f))) { const s = await show(f), at = s.search(/^  id: ["']\w+["'],/m), top = at < 0 ? '' : s.slice(at, at + 500), pick = k => top.match(new RegExp(`(?:^|[\\s,])${k}: (["'])(.+?)\\1,`))?.[2].replace(/\\/g, ''), id = pick('id'), name = pick('name'); if (id && name) (groups.find(g => g.id === (pick('category') || usual[id])) || groups.find(g => g.id === 'party')).list.push(name); }
  for (const g of groups) g.list.sort((a, b) => a.localeCompare(b)); return groups.filter(g => g.list.length).map(({ name, list }) => ({ name, list })); };
const study = async name => {
  const dir = await mkdtemp(join(tmpdir(), 'nw-'));
  try {
    const url = `https://github.com/${owner}/${name}`, env = { ...process.env, GIT_TERMINAL_PROMPT: '0' }, clone = (...x) => run('git', ['clone', '-q', '--no-checkout', '--filter=blob:limit=1m', ...x, url, dir], { maxBuffer: 1e9, env });
    await clone('--single-branch', '--branch', 'main').catch(() => clone('--single-branch'));
    const sun = new Date(src.at); sun.setUTCHours(0, 0, 0, 0); sun.setUTCDate(sun.getUTCDate() - sun.getUTCDay()); const start = sun - 51 * 6048e5, weeks = Array(52).fill(0);
    for (const t of (await git(dir, 'log', '--format=%ct')).split('\n')) if (+t * 1000 >= start) weeks[Math.min(51, Math.floor((t * 1000 - start) / 6048e5))]++;
    const out = await git(dir, 'grep', '-I', '-c', '-z', '[^[:space:]]', 'HEAD', '--', ...EXT.map(x => '*.' + x));
    let lines = 0; for (const [, f, n] of out.matchAll(/HEAD:([^\0]+)\0(\d+)\n/g)) if (!SKIP.test(f)) lines += +n;
    let version = ''; try { version = JSON.parse(await git(dir, 'show', 'HEAD:package.json')).version || ''; } catch { }
    if (name === cfg.gamesFrom) games = await listGames(dir);
    return { lines, version, weeks, main: 1 };
  } finally { await rm(dir, { recursive: true, force: true }); }
};
const day0 = s => { const d = new Date(s); d.setUTCHours(0, 0, 0, 0); return d.setUTCDate(d.getUTCDate() - d.getUTCDay()); }; /* the Sunday before */
for (const [name, r] of Object.entries(src.repos)) {
  const was = old.repos[name];
  if (r.empty || cfg.hide.includes(name)) { r.lines = 0; continue; }
  if (was?.pushed === r.pushed && was.lines && was.main && !(name === cfg.gamesFrom && !games)) { Object.assign(r, { lines: was.lines, version: was.version, main: 1 }); const gap = Math.round((day0(src.at) - day0(old.at)) / 6048e5); r.weeks = gap ? [...was.weeks.slice(gap), ...Array(Math.min(52, gap)).fill(0)] : was.weeks; continue; }
  try { Object.assign(r, await study(name)); console.log(`${name}: ${r.lines} lines ${r.version || r.tag}`); }
  catch (e) { console.log(`${name}: could not count (${e.message.split('\n')[0]}), keeping the last figure`); r.lines = was?.lines || 0; r.version = was?.version || ''; }
}
await writeFile(new URL('content/live.json', root), JSON.stringify({ at: src.at, games, repos: src.repos }, null, 1).replace(/\[\s+([\d,\s]+?)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, '') + ']') + '\n');
console.log(`content/live.json: ${Object.keys(src.repos).length} public repos, as of ${src.at}`);
