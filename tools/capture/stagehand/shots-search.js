// (rename to .cjs to run it) Discover: one word that finds many well-known artists (names only), a few songs ticked, ready to get.
// The answers are typed in here, because MusicBrainz can't be reached from a cloud session. None of these are on Stagehand's list of paid songs (officiallist.js).
//   SH_AUDIT=/path/to/shots-search.cjs node test/e2e/ui3-chromium.js native/build/stagehand-audio-fake <out>
const path = require('path');
module.exports = async ({ page, outDir }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.addStyleTag({ content: '.lvup,.toasts,.toast,.enc,.enc-bubble,.enc-fx{display:none!important}' });
  await page.evaluate(async () => {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()); document.body.classList.remove('modal-open');
    localStorage.setItem('stagehand.cfExplained', '1'); localStorage.setItem('stagehand.finderExplained', '1');
    const { api } = await import('./js/api.js'); 
    const row = (title, artist, album, year, m, sec) => ({ artist, artistId: artist, title, album, year, length: (m * 60 + sec) * 1000, have: false, songId: null });
    const who = (name, type, country) => ({ id: name, name, type, country, disambiguation: '' });
    api.discover.wanted = async () => []; api.discover.recent = async () => [];
    api.discover.search = async (q) => ({ query: q, artists: [who('Black Sabbath', 'Group', 'GB'), who('The Black Keys', 'Group', 'US'), who('The Black Crowes', 'Group', 'US')], songs: [
      row('Back in Black', 'AC/DC', 'Back in Black', 1980, 4, 15), row('Paint It Black', 'The Rolling Stones', 'Aftermath', 1966, 3, 22), row('Fade to Black', 'Metallica', 'Ride the Lightning', 1984, 6, 57),
      row('Back to Black', 'Amy Winehouse', 'Back to Black', 2006, 4, 1), row('Man in Black', 'Johnny Cash', 'Man in Black', 1971, 2, 52), row('Blackbird', 'The Beatles', 'The Beatles', 1968, 2, 18),
      row('Black or White', 'Michael Jackson', 'Dangerous', 1991, 4, 15), row('Black Magic Woman', 'Santana', 'Abraxas', 1970, 5, 16)] });
    const D = await import('./js/discover.js'); D.open('search'); document.getElementById('search').value = 'black'; D.setQuery('black', { now: true });
  });
  await page.waitForTimeout(1500);
  for (const i of [0, 2, 4]) await page.locator('#discover .dv-table.songs .dv-row:not(.head):not(.have)').nth(i).click({ position: { x: 300, y: 14 } });
  await page.waitForTimeout(1200);
  await page.mouse.move(1279, 5);
  // from the page's title down to the bar with the ticked songs
  const box = await page.evaluate(() => { const t = [...document.querySelectorAll('#discover h1')].find((h) => /Results/i.test(h.textContent)).getBoundingClientRect(), r = document.querySelector('#discover .dv-table.songs').getBoundingClientRect(), b = document.querySelector('.dv-selbar').getBoundingClientRect(); return { x: r.left - 20, y: t.top - 3, width: r.width + 40, height: b.bottom - t.top + 17 }; });
  console.log(JSON.stringify(box));
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 2 } });
  require('fs').writeFileSync(path.join(outDir, 'search.png'), Buffer.from(data, 'base64')); console.log('SHOT');
};
