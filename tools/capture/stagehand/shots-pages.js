module.exports = {
  songs: async ({ go, shot, page }) => {
    await page.addStyleTag({ content: '.cols{grid-template-columns:44px minmax(230px,2.4fr) minmax(96px,1fr) 96px 172px 104px 46px 58px 92px!important}.cols>:nth-child(4),.cols>:nth-child(5){display:none!important}' });
    await go('songs', 4000);
    await page.locator('.row', { hasText: 'Amazing Grace' }).first().click();
    await page.waitForTimeout(2500);
    await shot('songs');
  },
  pianolib: async ({ go, shot }) => { await go('piano', 6000); await shot('pianolib'); },
  progress: async ({ go, shot }) => { await go('progress', 5000); await shot('progress'); },
  coach: async ({ go, shot, page }) => { await go('coach', 6000); await shot('coach'); },
  jam: async ({ go, shot }) => { await go('play', 6000); await shot('jam'); },
};

// every note counts as hit except the ones chosen to be missed
const judgeAll = (page) => page.evaluate(async () => {
  const { Judge } = await import('./js/detect.js');
  window.__miss = window.__miss || ((tg, i) => i === 4 || i === 11);
  Judge.prototype.push = function () {};
  Judge.prototype._judge = function (t) {
    const T = this.targets;
    while (this.next < T.length && T[this.next].t + 0.04 < t) {
      const tg = T[this.next], i = this.next++;
      if (tg.linked) { const p = this.state.get(tg.parent); if (p) this.state.set(tg.id, { ...p, linked: true }); continue; }
      if (this.state.has(tg.id)) continue;
      const hit = !window.__miss(tg, i);
      this.state.set(tg.id, { result: hit ? 'hit' : 'miss', at: t, cents: hit ? 4 : null, offset: hit ? ((i * 7) % 21) - 10 : null });
      this.judged++;
      if (hit) { this.hits++; this.streak++; this.best = Math.max(this.best, this.streak); } else this.streak = 0;
      this.events.push({ id: tg.id, hit });
    }
  };
});
module.exports.scoring = async ({ page, open, clock, walk, shot }) => {
  await judgeAll(page);
  await open('guitar');
  await clock();
  await walk(-1, 14.45);
  console.log('judge', await page.evaluate(() => { const J = document.querySelector('.highway').__hw.sing && window.__shHighway.judge(); return J ? `${J.hits}/${J.judged} streak ${J.streak}` : 'none'; }));
  await shot('scoring');
};
module.exports.scorecard = async ({ page, open, clock, walk, shot }) => {
  await judgeAll(page);
  await open('guitar');
  await clock();
  // the whole run at once: a few early slips and a harder chorus
  await page.evaluate(() => { window.__miss = (tg, i) => (tg.t >= 16 && tg.t < 28.8 ? i % 7 === 3 : i % 37 === 11); });
  await walk(-1, 3);
  await walk(3, 31.35, 0.25);
  console.log('judge', await page.evaluate(() => { const H = document.querySelector('.highway').__hw; const J = window.__shHighway.judge(); if (!J) return 'none'; J.tick(40); H.showCard(); return `${J.hits}/${J.judged}`; }));
  await page.waitForTimeout(500);
  for (let i = 0; i < 20; i++) await page.evaluate(() => window.__step(31.35));
  await page.waitForTimeout(2500);
  await shot('scorecard');
};
module.exports.karaoke = async ({ page, S, open, clock, walk, shot }) => {
  await page.evaluate(async (S) => {
    window.__NOFAST = true;
    const { mic } = await import('./js/mic.js');
    Object.defineProperty(mic, 'on', { configurable: true, get: () => true, set: () => {} });
    mic.start = async () => true; mic.stop = () => {};
    mic.read = () => { const t = (window.__T ?? -2) - 0.06; const n = S.vocals.find((v) => t >= v.t + 0.02 && t < v.t + v.d); return n ? { voiced: true, midi: n.midi + 0.1 * Math.sin(t * 34), level: 0.12 } : { voiced: false, midi: null, level: 0.004 }; };
  }, S);
  await open('karaoke');
  await clock();
  await walk(2, 11.9);
  await shot('karaoke');
};
module.exports.sheet = async ({ page, open, clock, walk, shot }) => {
  await page.evaluate(() => localStorage.setItem('stagehand.keys', JSON.stringify({ look: 'both', pianistFirst: true, backdrop: 'dark', glow: 'high' })));
  await page.evaluate(async () => { const P = await import('./js/pieces.js'); const all = await P.pieces(); const p = all.find((x) => /Maple Leaf/.test(x.title)) || all[0]; document.querySelector('.highway'); P.playPiece(p); });
  await page.waitForTimeout(12000);
  await page.addStyleTag({ content: '.pk-now,.pk-score,.ptone,.pk-badge{display:none!important}' });
  await page.evaluate(() => { document.querySelector('.highway').__hw.keys.watchGhost(false); });
  await page.evaluate(async () => { const { engine } = await import('./js/stage.js'); const H = document.querySelector('.highway'); });
  await clock();
  await walk(5, 12.3);
  await shot('sheet');
};
module.exports.repeater = async ({ page, open, clock, walk, shot }) => {
  await judgeAll(page);
  await open('guitar');
  await page.evaluate(async () => { const st = await import('./js/stage.js'); st.engine.setSpeed(0.8); window.__speed = 0.8; st.repeat.start({ start: 16, end: 28.8, label: 'Chorus 1' }); st.repeat.setTrainer(true); st.engine.setSpeed(0.8); });
  await clock();
  await walk(15.2, 19.3);
  console.log('speed', await page.evaluate(() => (document.querySelector('.hw-rep-bar') || {}).innerText));
  await shot('repeater');
};
module.exports.lessons = async ({ page, go, shot }) => {
  await page.evaluate(async () => {
    const L = await import('./js/lessons.js');
    const acc = [[0.98, 0.95, 0.93], [0.97, 0.92, 0.82], [0.99, 0.9], [0.94, 0.78], [0.91]];
    const all = L.lessonsFor('guitar');
    const p = {};
    all.slice(0, 9).forEach((l, i) => { const a = acc[Math.min(acc.length - 1, Math.floor(i / 2))]; p[l.id] = Object.fromEntries(a.map((x, k) => [k + 1, x])); });
    localStorage.setItem('stagehand.lessons', JSON.stringify(p));
    localStorage.setItem('stagehand.coachTab', 'path');
  });
  await go('coach', 4000);
  await page.locator('.co-wrap button', { hasText: /^Path$/ }).first().click();
  await page.waitForTimeout(3000);
  await shot('lessons');
};
module.exports.createtone = async ({ page, go, shot, esc }) => {
  await go('tones', 3000);
  await page.evaluate(async () => (await import('./js/rigroom.js')).openRig({ kind: 'guitar' }));
  await page.waitForTimeout(3000);
  const add = async (shelf, n) => { await page.locator(`.rr-shelf:has-text("${shelf}")`).first().click(); await page.waitForTimeout(500); await page.locator('.rr-grid .rr-card:not(.other)').nth(n).click(); await page.waitForTimeout(800); };
  await add('Drive', 1); await add('Drive', 3); await add('Wah', 0); await add('Delay', 0); await add('Reverb', 1); await add('Rack', 0);
  await page.waitForTimeout(2500);
  await page.locator('input.rr-name').fill('Sailor Fuzz');
  await page.getByText('Captain', { exact: false }).first().click().catch((e) => console.log('speed pedal click FAIL', e.message));
  await page.mouse.click(1287, 430);
  await page.waitForTimeout(3000);
  await shot('createtone');
};
module.exports.keys = async ({ page, clock, walk, shot }) => {
  await page.evaluate(() => localStorage.setItem('stagehand.keys', JSON.stringify({ look: 'both', pianistFirst: true, wait: true, glow: 'high', hear: false })));
  await page.evaluate(async () => { const P = await import('./js/pieces.js'); const all = await P.pieces(); const p = all.find((x) => /Ode to Joy/i.test(x.title)) || all.find((x) => /Elise/i.test(x.title)) || all[0]; P.playPiece(p); });
  await page.waitForTimeout(14000);
  await page.addStyleTag({ content: '.pk-now,.ptone,.pk-badge{display:none!important}' });
  await clock();
  // pause and play go through the step clock, so the app's own wait can hold the song
  await page.evaluate(async () => { const { engine } = await import('./js/stage.js'); window.__paused = false; Object.defineProperty(engine, 'playing', { configurable: true, get: () => !window.__paused, set: () => {} }); engine.pause = () => { window.__paused = true; }; engine.play = async () => { window.__paused = false; }; });
  const info = await page.evaluate(async () => {
    const K = document.querySelector('.highway').__hw.keys.state;
    const held = [];
    const times = [...new Set(K.notes.map((n) => Math.round(n.t * 100) / 100))];
    const stopAt = times.find((t) => t > 8) ?? times[times.length - 1];
    for (let t = -1; t < stopAt + 1 && !(window.__paused && t >= stopAt - 0.1); t += 1 / 30) {
      if (window.__paused) t -= 1 / 30;
      await window.__step(t);
      for (const n of K.notes) if (n.t <= t + 0.01 && n.t < stopAt - 0.05 && !n.__sent) { n.__sent = true; window.__midi({ data: new Uint8Array([0x90, n.midi, 88]), timeStamp: performance.now() }); held.push(n); }
      for (const n of held.splice(0)) { if (t > n.t + Math.min(n.d, 0.4)) window.__midi({ data: new Uint8Array([0x80, n.midi, 0]), timeStamp: performance.now() }); else held.push(n); }
      if (window.__paused && t < stopAt - 0.1) { window.__paused = false; }
    }
    return { stopAt, paused: window.__paused, stuck: !!K.stuck, t: window.__T };
  });
  console.log('keys', JSON.stringify(info));
  for (let i = 0; i < 15; i++) await page.evaluate(() => window.__step(window.__T));
  await page.waitForTimeout(800);
  await shot('keys');
  await page.locator('.hw-top button').nth(8).click({ timeout: 8000, force: true });
  await page.waitForTimeout(1500);
  console.log('keys menu', await page.getByText('Wait for me', { exact: true }).isVisible().catch(() => false));
  await shot('keys-menu');
};
