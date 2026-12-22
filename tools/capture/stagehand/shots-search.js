// (rename to .cjs to run it) Discover: search results with traditional songs, a few ticked, ready to get.
//   SH_AUDIT=/path/to/shots-search.cjs node test/e2e/ui3-chromium.js native/build/stagehand-audio-fake <out>
const path = require('path');
module.exports = async ({ page, outDir }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 1280, height: 910 });
  await page.addStyleTag({ content: '.lvup,.toasts,.toast,.enc,.enc-bubble,.enc-fx{display:none!important}' });
  await page.evaluate(async () => {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()); document.body.classList.remove('modal-open');
    localStorage.setItem('stagehand.cfExplained', '1'); localStorage.setItem('stagehand.finderExplained', '1');
    const { api } = await import('./js/api.js'); const { state } = await import('./js/store.js'); const mine = [...state.songs.values()][0] || {};
    const row = (title, sec, have) => ({ artist: 'Traditional', artistId: 'mb-1', title, album: 'Folk songs', length: sec * 1000, have: !!have, songId: have ? mine.id : null });
    api.discover.wanted = async () => []; api.discover.recent = async () => [];
    api.discover.search = async (q) => ({ query: q, artists: [], songs: [row('Drunken Sailor', 151), row('Drunken Sailor (reel)', 188), row('What Shall We Do with the Drunken Sailor', 174), row('The Drunken Sailor and Other Shanties', 243), row('Drunken Sailor (slow air)', 226)] });
    const D = await import('./js/discover.js'); D.open('search'); document.getElementById('search').value = 'drunkin sailer'; D.setQuery('drunkin sailer', { now: true });
  });
  await page.waitForTimeout(1500);
  for (const i of [0, 2]) await page.locator('#discover .dv-table.songs .dv-row:not(.head):not(.have)').nth(i).click({ position: { x: 300, y: 14 } });
  await page.waitForTimeout(1200);
  await page.mouse.move(1279, 5);
  // from the page's title down to the bar with the ticked songs
  const box = await page.evaluate(() => { const t = [...document.querySelectorAll('#discover h1')].find((h) => /Results/i.test(h.textContent)).getBoundingClientRect(), r = document.querySelector('#discover .dv-table.songs').getBoundingClientRect(), b = document.querySelector('.dv-selbar').getBoundingClientRect(); return { x: r.left - 20, y: t.top - 3, width: r.width + 40, height: b.bottom - t.top + 17 }; });
  console.log(JSON.stringify(box));
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 2 } });
  require('fs').writeFileSync(path.join(outDir, 'search.png'), Buffer.from(data, 'base64')); console.log('SHOT');
};
