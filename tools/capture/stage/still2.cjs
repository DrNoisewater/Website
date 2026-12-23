const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const br = await chromium.launch(); const sizes = {};
  for (const [fmt, vp] of [['w', { width: 1600, height: 700 }], ['s', { width: 800, height: 1000 }]]) {
    const pg = await br.newPage({ viewport: vp, deviceScaleFactor: 2 });
    for (const id of ['whale', 'ant', 'blood', 'dna', 'atom']) {
      await pg.goto('http://localhost:5198/lab.html#' + id); await pg.reload(); await pg.waitForTimeout(1200);
      await pg.evaluate(id => { const MG = window.MG, s = MG.STATIONS.find(s => s.id === id); s.labels = () => []; s.caption = () => ''; MG.draw.text = () => {}; MG.draw.arrow = () => {};
        const d = s.draw; s.draw = v => { window.__w = v.mpp * v.W; return d(v); }; const g = document.getElementById('t-grid'); if (g.checked) g.click(); }, id);
      await pg.addStyleTag({ content: '#top,#ladder,#panel,#dock,#sname,#scap,#mtip,#ruler{display:none!important}#main,#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;border:0!important;border-radius:0!important;margin:0!important}' });
      await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await pg.waitForTimeout(1000);
      sizes[fmt + id] = await pg.evaluate(() => window.__w);
      await pg.screenshot({ path: `lab${fmt}_${id}.png` });
    }
    await pg.close();
  }
  console.log(JSON.stringify(sizes)); fs.writeFileSync('sizes.json', JSON.stringify(sizes)); await br.close();
})();
