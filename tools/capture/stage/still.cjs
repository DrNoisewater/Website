const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1600, height: 1400 }, deviceScaleFactor: 1.5 });
  pg.on('pageerror', e => console.log('ERR', e.message));
  for (const id of ['dna', 'ant', 'redcells', 'blood', 'atom']) {
    await pg.goto('http://localhost:5198/lab.html#' + id); await pg.reload(); await pg.waitForTimeout(1500);
    const ok = await pg.evaluate(id => { const MG = window.MG; const s = MG.STATIONS.find(s => s.id === id); if (!s) return false;
      s.labels = () => []; s.caption = () => ''; MG.draw.text = () => {}; MG.draw.arrow = () => {}; const g = document.getElementById('t-grid'); if (g.checked) g.click(); return true; }, id);
    console.log(id, ok); if (!ok) continue;
    await pg.addStyleTag({ content: '#top,#ladder,#panel,#dock,#sname,#scap,#mtip,#ruler{display:none!important}#main,#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;border:0!important;border-radius:0!important;margin:0!important}' });
    await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await pg.waitForTimeout(1200);
    await pg.screenshot({ path: `lab_${id}.png` });
  }
  await br.close();
})();
