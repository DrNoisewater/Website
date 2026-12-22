// one page per run of this script: PAGE=songs,lessons,...
const fs = require('fs');
const OUT = '/home/claude/shots/stagehand2';
const S = JSON.parse(fs.readFileSync('/home/claude/song/song.json', 'utf8'));
const HIDE = '.lvup,.toasts,.toast,.enc,.enc-bubble,.enc-fx,.sw-badge,.cameo.sync-cameo,.sync-cameo,.hw-rig,.pv-bar,.hw-score>:nth-child(n+4){display:none!important}.hw-top .hw-split:has(.hw-vr){display:none!important}.highway.hw-quiet .hw-top,.highway.hw-quiet .hw-bottom,.highway.hw-quiet .hw-dock{opacity:1!important}';
module.exports = async ({ page, base }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.addInitScript(() => {
    localStorage.setItem('stagehand.highway', JSON.stringify({ syncChecked: true, venue: 'festival', lyrics: true, part: 'lead', showFps: false, detect: true, watch: false }));
    localStorage.setItem('stagehand.hwlook.v1', JSON.stringify({ gfx: { preset: 'high', fpsCap: 0 } }));
    localStorage.setItem('stagehand.sing', JSON.stringify({ level: 'medium', look: 'bars', tipSeen: true, notes: { 'demo-song': 'chart' } }));
    localStorage.setItem('stagehand.guide', '1');
    const port = { id: 'p1', name: 'Digital Piano', manufacturer: '', type: 'input', state: 'connected', connection: 'open', open: async () => port, close: async () => port, addEventListener(t, f) { if (t === 'midimessage') window.__midi = f; }, removeEventListener() {}, set onmidimessage(f) { window.__midi = f; }, get onmidimessage() { return window.__midi; } };
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([['p1', port]]), outputs: new Map(), addEventListener() {}, removeEventListener() {}, onstatechange: null });
    const realNow = performance.now.bind(performance), realRAF = window.requestAnimationFrame.bind(window), realCancel = window.cancelAnimationFrame.bind(window);
    const C = (window.__clock = { on: false, now: 0, q: new Map(), id: 1e9 });
    performance.now = () => (C.on ? C.now : realNow());
    window.requestAnimationFrame = (f) => (C.on ? (C.q.set(++C.id, f), C.id) : realRAF((t) => (C.on ? C.q.set(++C.id, f) : f(t))));
    window.cancelAnimationFrame = (i) => (C.q.delete(i) || realCancel(i));
    C.realRAF = realRAF; C.realNow = realNow;
  });
  // (the real preload hands back envelopes and pieces.js reads them raw: unwrap here so the sheet music shows)
  await page.addInitScript(() => { const P = window.stagehand && window.stagehand.pieces; if (!P) return; for (const k of Object.keys(P)) { const f = P[k]; P[k] = async (...a) => { const r = await f(...a); return r && r.__sh ? r.value : r; }; } });
  await page.goto(`${base}/src/renderer/index.html`);
  await page.waitForTimeout(3500);
  const esc = async () => { await page.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()); document.body.classList.remove('modal-open'); }); };
  await page.addStyleTag({ content: HIDE });
  await esc();
  const ctx = {
    page, S, esc, HIDE,
    go: async (p, ms = 3000) => { await page.evaluate(async (p) => (await import('./js/store.js')).setPage(p), p); await page.waitForTimeout(ms); await esc(); },
    shot: async (n) => { await page.mouse.move(1599, 999); await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 120000 }); console.log('SHOT', n); },
    text: () => page.evaluate(() => document.querySelector('#app').innerText.slice(0, 1500)),
  };
  // take over the song clock, then walk it: the views show exactly the moment asked for
  ctx.clock = () => page.evaluate(async () => {
    const { engine } = await import('./js/stage.js');
    engine.pause();
    window.__T = -2;
    Object.defineProperty(engine, 'position', { configurable: true, get: () => window.__T });
    Object.defineProperty(engine, 'playing', { configurable: true, get: () => true, set: () => {} });
    Object.defineProperty(engine, 'speed', { configurable: true, get: () => window.__speed || 1, set: () => {} });
    const C = window.__clock;
    C.base = C.realNow() + 100; C.now = C.base; C.on = true;
    window.__step = async (t) => {
      window.__T = t; C.now = C.base + (t + 2) * 1000;
      const q = [...C.q.values()]; C.q.clear();
      for (const f of q) f(C.now);
      await new Promise((r) => C.realRAF(() => r()));
    };
  });
  ctx.walk = async (from, to, dt = 1 / 20) => { for (let t = from; t < to; t += dt) await page.evaluate((t) => window.__step(t), t); await page.evaluate((t) => window.__step(t), to); await page.waitForTimeout(600); await page.evaluate((t) => window.__step(t), to + 0.001); };
  ctx.open = async (mode, id = 'demo-song') => {
    await page.evaluate(async ([id, mode]) => { const a = await import('./js/actions.js'); a.playAs(id, mode).catch((e) => console.error(e.message)); }, [id, mode]);
    await page.waitForFunction(() => { const h = document.querySelector('.highway'); return h && !h.hidden && h.__hw && h.__hw.tab; }, null, { timeout: 90000 });
    await page.waitForTimeout(7000);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('stagehand:preview-venue', { detail: 'festival' })));
    await page.waitForTimeout(2000);
    await esc();
  };
  for (const name of process.env.PAGES.split(',')) {
    try { await require(`./shots-pages.js`)[name](ctx); } catch (e) { console.log('FAILED', name, e.message.split('\n')[0]); }
  }
};
