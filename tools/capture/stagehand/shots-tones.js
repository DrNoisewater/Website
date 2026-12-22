// (rename to .cjs to run it) The piano sounds, and a song's own tone on the board (made up for the demo song).
//   SH_AUDIT=/path/to/shots-tones.cjs node test/e2e/ui3-chromium.js native/build/stagehand-audio-fake <out>
const path = require('path');
module.exports = async ({ page, outDir }) => {
  page.on('pageerror', (e) => console.log('ERR', e.message));
  // only the part that is wanted, at twice the size, so it is sharp on every screen
  const shot = async (n, x, y, width, height) => { await page.mouse.move(1599, 5); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x, y, width, height, scale: 2 } }); require('fs').writeFileSync(path.join(outDir, `${n}.png`), Buffer.from(data, 'base64')); console.log('SHOT', n); };
  const esc = () => page.evaluate(() => { document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()); document.body.classList.remove('modal-open'); });
  const go = async (p, ms) => { await page.evaluate(async (p) => (await import('./js/store.js')).setPage(p), p); await page.waitForTimeout(ms); await esc(); };
  await page.setViewportSize({ width: 1600, height: 1000 });
  const cdp = await page.context().newCDPSession(page);
  await page.addStyleTag({ content: '.lvup,.toasts,.toast,.enc,.enc-bubble,.enc-fx{display:none!important}' });
  await esc();
  await go('piano', 4000);
  await page.locator('[data-panel=sound]').first().click();
  await page.waitForTimeout(800);
  await page.locator('#pn-panel button', { hasText: /^Stagehand$/ }).click();
  await page.waitForTimeout(800);
  await page.locator('#pn-panel button', { hasText: /^Electric piano$/ }).click();
  await page.waitForTimeout(1500);
  await shot('sh-pianosounds', 1012, 264, 560, 558);
  await go('tones', 1500);
  await page.evaluate(async () => (await import('./js/rigroom.js')).openRig({ title: "The song's tone", tone: { name: 'Drunken Sailor: chorus', kind: 'guitar', gear: [
    { slot: 'pre', order: 0, key: 'Pedal_VintageDistortion', knobs: { Gain: 66, Tone: 60 } }, { slot: 'pre', order: 1, key: 'Pedal_Phaser', knobs: { Rate: 34 } },
    { slot: 'amp', order: 2, key: 'Amp_MarshallJCM800', knobs: { PreAmp: 58, Bass: 48, Mid: 74, Treble: 52, Presence: 44 } }, { slot: 'post', order: 3, key: 'Pedal_AnalogueDelay', knobs: { Time: 400, Feedback: 34, Mix: 30 } },
    { slot: 'cab', order: 4, key: 'Cab_Marshall1960a_57_Cone', knobs: {} }] } }));
  await page.waitForTimeout(5000);
  await shot('sh-songtone', 180, 117, 1250, 429);
};
