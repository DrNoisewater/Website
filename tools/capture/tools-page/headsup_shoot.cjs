// Pictures of the sample Headsup for the Tools page. Usage: headsup_shoot.js <copy of Headsup> <work folder> <out folder>
const { chromium } = require('playwright'); const fs = require('fs');
const [APP, WORK, OUT] = process.argv.slice(2), B = 'http://127.0.0.1:8712';
(async () => {
  const name = /COOKIE\s*=\s*"([^"]+)"/.exec(fs.readFileSync(APP + '/headsup/auth.py', 'utf8'))[1];
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark', timezoneId: 'America/New_York' });
  await c.addCookies([{ name, value: fs.readFileSync(WORK + '/session', 'utf8'), url: B }]);
  const p = await c.newPage(); const wait = ms => p.waitForTimeout(ms);
  await p.goto(B + '/'); await wait(1500);
  await p.screenshot({ path: OUT + '/status.png', fullPage: true });
  await p.locator('#tabs button[data-tab="people"]').click(); await wait(1500);
  await p.locator('.collapsible .head').first().click(); await wait(1500);
  await p.setViewportSize({ width: 800, height: 900 }); await wait(800);
  let box = await p.locator('.week').first().boundingBox();   // just the morning, so the labels stay readable
  await p.screenshot({ path: OUT + '/week.png', fullPage: true, clip: { x: box.x, y: box.y + await p.evaluate(() => scrollY), width: box.width, height: box.height * .48 } });
  await p.setViewportSize({ width: 560, height: 900 });
  await p.locator('#tabs button[data-tab="status"]').click(); await wait(1500);
  await p.locator('.rcard').filter({ hasText: 'Office' }).first().click(); await wait(1500);
  await p.addStyleTag({ content: '.chartwrap svg text{font-size:18px}' }); // the chart's small labels, made readable at picture size
  box = await p.locator('.modal').boundingBox();   // the chart and its key, without the title
  await p.screenshot({ path: OUT + '/history.png', clip: { x: box.x + 12, y: box.y + 66, width: box.width - 24, height: 236 } });
  await p.keyboard.press('Escape'); await p.goto(B + '/'); await wait(800);
  await p.locator('#tabs button[data-tab="notify"]').click(); await wait(2000);
  await p.screenshot({ path: OUT + '/notify.png', fullPage: true });
  await p.setViewportSize({ width: 520, height: 844 }); await wait(800);
  await p.addStyleTag({ content: '.phone{background:#171a21!important}' });
  // tap the alerts open to show their buttons
  for (const [i, file] of [[0, 'night'], [3, 'slow']]) {
    const n = p.locator('.phone .note').nth(i); await n.click(); await wait(600);
    await n.screenshot({ path: OUT + '/' + file + '.png' });
  }
  await br.close();
})();
