// Pictures of TV Dashboard for the Tools page. Usage: tv_shoot.cjs <out folder>
const { chromium } = require('playwright');
const OUT = process.argv[2], B = 'http://127.0.0.1:18896';
(async () => {
  const br = await chromium.launch();
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const p = await c.newPage(); const wait = ms => p.waitForTimeout(ms);
  const clean = () => p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.goto(B + '/'); await wait(1500);
  await p.evaluate(async () => {
    const j = (u, b, method = 'POST') => fetch(u, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    await j('/api/rooms/living/pair', {}); await j('/api/rooms/bedroom/pair', {}); await new Promise(r => setTimeout(r, 800));
    await j('/api/rooms/living/refresh', {}); await j('/api/rooms/bedroom/refresh', {}); await j('/api/rooms/spare/refresh', {});
    await j('/api/rooms/bedroom', { favorites: ['111299001912', '3201907018807', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'] }, 'PATCH');
  });
  await p.reload(); await wait(2500); await clean();
  const sec = title => p.locator('.sec').filter({ has: p.locator(`h3:text-is("${title}")`) }).first();
  await sec('Keyboard').locator('input').fill('space documentaries');
  await p.evaluate(() => document.activeElement.blur());
  await sec('Keyboard').screenshot({ path: OUT + '/keyboard.png' });
  await sec('Inputs').screenshot({ path: OUT + '/inputs.png' });
  await p.locator('.othertvs').screenshot({ path: OUT + '/others.png' });
  await p.screenshot({ path: OUT + '/remote-full.png', fullPage: true });
  const t = await br.newPage({ viewport: { width: 1280, height: 700 } });
  await t.goto(B + '/tv/bedroom'); await t.waitForTimeout(2000); await t.screenshot({ path: OUT + '/tvhome.png' });
  await br.close();
})();
