// The three screens that show lists of songs (Songs, Coach, Progress), with well-known real songs and made-up scores.
// Names only: no covers, logos or lyrics, and none of the songs is on Stagehand's list of paid ones (officiallist.js).
//   python3 ../stage/stagehand-harness.py <clone>; cp this <clone>/test/e2e/film-lists.js
//   SH_LISTS=1 SH_AUDIT=test/e2e/film-lists.js W=1600 H=950 DSF=1.5 OUT=dir node test/e2e/film-harness.js /bin/true dir
const fs = require('fs'), OUT = process.env.OUT || 'out';
// [artist, title, album, year, tuning, seconds, best, part that is played, rating]
const SONGS = [
  ['AC/DC', 'Back in Black', 'Back in Black', 1980, 'E Standard', 255, 0.94, 'lead', 5],
  ['Adele', 'Someone like You', '21', 2011, 'E Standard', 285, 0.90, 'rhythm', 4],
  ['The Beatles', 'Let It Be', 'Let It Be', 1970, 'E Standard', 243, 0.96, 'rhythm', 5],
  ['Billie Eilish', 'Birds of a Feather', 'Hit Me Hard and Soft', 2024, 'E Standard', 210, 0.91, 'rhythm', 4],
  ['Billy Joel', 'Piano Man', 'Piano Man', 1973, 'E Standard', 339, 0.88, 'rhythm', 5],
  ['Daft Punk', 'Get Lucky', 'Random Access Memories', 2013, 'E Standard', 369, 0.93, 'bass', 4],
  ['Dolly Parton', 'Jolene', 'Jolene', 1973, 'E Standard', 162, 0.87, 'lead', 5],
  ['Eagles', 'Hotel California', 'Hotel California', 1976, 'E Standard', 391, 0.82, 'lead', 5],
  ['Elton John', 'Your Song', 'Elton John', 1970, 'E Standard', 241, 0.89, 'rhythm', 4],
  ['Fleetwood Mac', 'Dreams', 'Rumours', 1977, 'E Standard', 257, 0.95, 'bass', 4],
  ['Guns N\u2019 Roses', 'Sweet Child o\u2019 Mine', 'Appetite for Destruction', 1987, 'Eb Standard', 356, 0.79, 'lead', 5],
  ['Harry Styles', 'As It Was', 'Harry\u2019s House', 2022, 'E Standard', 167, 0.92, 'lead', 3],
  ['John Legend', 'All of Me', 'Love in the Future', 2013, 'E Standard', 269, 0.86, 'rhythm', 4],
  ['Led Zeppelin', 'Whole Lotta Love', 'Led Zeppelin II', 1969, 'E Standard', 334, 0.91, 'lead', 5],
  ['Metallica', 'Enter Sandman', 'Metallica', 1991, 'E Standard', 331, 0.93, 'rhythm', 5],
  ['Metallica', 'Master of Puppets', 'Master of Puppets', 1986, 'E Standard', 515, 0.74, 'rhythm', 5],
  ['Michael Jackson', 'Billie Jean', 'Thriller', 1982, 'E Standard', 294, 0.95, 'bass', 5],
  ['Nirvana', 'Smells Like Teen Spirit', 'Nevermind', 1991, 'E Standard', 301, 0.94, 'rhythm', 4],
  ['Olivia Rodrigo', 'drivers license', 'SOUR', 2021, 'E Standard', 242, 0.88, 'rhythm', 3],
  ['Pink Floyd', 'Comfortably Numb', 'The Wall', 1979, 'E Standard', 382, 0.84, 'lead', 5],
  ['Prince', 'Purple Rain', 'Purple Rain', 1984, 'E Standard', 521, 0.90, 'lead', 5],
  ['Taylor Swift', 'Love Story', 'Fearless', 2008, 'E Standard', 235, 0.96, 'rhythm', 4],
  ['The Weeknd', 'Blinding Lights', 'After Hours', 2019, 'E Standard', 200, 0.89, 'bass', 4],
  ['Toto', 'Africa', 'Toto IV', 1982, 'E Standard', 295, 0.83, 'bass', 4],
];
const OFFSETS = { 'E Standard': [0, 0, 0, 0, 0, 0], 'Eb Standard': [-1, -1, -1, -1, -1, -1], 'Drop D': [-2, 0, 0, 0, 0, 0] };
const DAY = 86400000;

// called by the test page before anything reads the library
function fill({ library, stats }) {
  const real = library.snapshot.bind(library), t = real().songs[0];
  const songs = SONGS.map(([artist, title, album, year, tuning, length, , , rating], i) => ({
    ...t, id: `list${i}`, fileName: `list${i}.psarc`, songKey: `List${i}`, title, titleSort: title, artist, artistSort: artist.replace(/^The /, ''), album, albumSort: album, year, length, tuning, official: false,
    addedAt: Date.now() - (20 + i * 3) * DAY, user: { rating, plays: 6 + (i % 9) },
    sections: ['Intro', 'Verse 1', 'Chorus 1', 'Verse 2', 'Solo 1', 'Chorus 2', 'Outro'].map((label, k) => ({ name: label.split(' ')[0].toLowerCase(), label, start: (k * length) / 7, end: ((k + 1) * length) / 7, solo: label === 'Solo 1' })),
    arrangements: t.arrangements.concat({ ...t.arrangements[0], name: 'Bass', type: 'bass' }).map((a) => ({ ...a, id: `${a.type}-list${i}`, notes: a.type === 'vocals' ? 0 : 420, tuningName: a.type === 'vocals' ? null : tuning, tuning: a.type === 'vocals' ? null : a.type === 'bass' ? OFFSETS[tuning].slice(0, 4) : OFFSETS[tuning] })),
  }));
  library.snapshot = () => ({ ...real(), songs: songs.map((s) => ({ ...s })) });
  library.get = (id) => songs.find((s) => s.id === id);
  // months of practice, getting better; each song ends up at its own best
  let r = 7; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const days = +process.env.SH_DAYS || 100;
  for (let d = days; d >= 0; d--) {
    if (d > 7 && rnd() < 0.3) continue;
    for (let k = 0; k < 4; k++) {
      const i = (d * 5 + k * 7) % SONGS.length, [, , , , , length, best, part] = SONGS[i];
      const acc = d < 24 && rnd() < 0.5 ? best : best - 0.03 - (d / days) * 0.2 - rnd() * 0.04;
      const notes = 260 + Math.floor(rnd() * 380);
      stats.log({ songId: `list${i}`, part, seconds: Math.min(length, 340), accuracy: acc, notes, hit: Math.round(notes * acc), full: rnd() < 0.85, speed: 1, bestStreak: 30 + Math.floor(rnd() * 90), at: Date.now() - d * DAY - k * 420000,
        sections: [['Intro', 20, 22], ['Verse 1', 40, 50], ['Chorus 1', 45, 48], ['Solo 1', 22, 40]], kinds: { single: [120, 140], chord: [40, 46], bend: [12, 22], slide: [9, 12], legato: [14, 20] } });
    }
  }
}

module.exports = async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('stagehand.guide', '1'));
  await page.reload(); await page.waitForTimeout(3500);
  const go = async (name, wait) => { await page.evaluate(async (n) => { document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()); (await import('./js/store.js')).setPage(n); }, name); await page.waitForTimeout(wait); await page.addStyleTag({ content: '.toasts,.toast{display:none!important}' }); };
  for (const [name, wait] of [['songs', 5000], ['coach', 7000], ['progress', 7000]]) {
    if (name === 'songs') await page.addStyleTag({ content: '.cols{grid-template-columns:44px minmax(230px,2.4fr) minmax(96px,1fr) 96px 172px 104px 46px 58px 92px!important}.cols>:nth-child(4),.cols>:nth-child(5){display:none!important}' });
    await go(name, wait);
    for (let i = 0; i < 2; i++) { await page.getByRole('button', { name: 'Later', exact: true }).first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); }
    await page.mouse.move(2, 940);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log('SHOT', name);
  }
  process.exit(0);
};
module.exports.fill = fill;
