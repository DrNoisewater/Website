// The pictures of 3D Sand's page. SAND_APP=path/to/index.html node tools/capture/sand/shots.cjs [name ...]
const open = require('./open.cjs'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..'), only = process.argv.slice(2);
const cam = (az, el, z) => { T.cam.az = T.cam.az2 = az; T.cam.el = T.cam.el2 = el; T.cam.z = T.cam.z2 = z; };
const SHOTS = {
  async river(p) { await p.evaluate(() => { T.buildTank('large'); T.setScene('river'); T.setLight(.28); cam(-1.44, .80, 1.12); run(240, false); }); },
  async meteor(p) { await p.evaluate(() => { T.buildTank('small'); T.setScene('volcano'); T.setLight(.7); cam(-1.32, .55, 1.2); run(90, false); T.setTool('meteor'); const [x, y] = T.S; T.startTool({ hit: { x: x * .66, y: y * .40, z: T.hAt(x * .66, y * .40) } }); run(13, false); }); },
  async castle(p) { await p.evaluate(() => { T.buildTank('small'); T.setScene('flat'); T.setLight(.2); cam(-1.45, .72, 1.3);
    const s = T.S, press = (k, fx, fy) => { T.setTool(k); T.startTool({ hit: { x: s[0] * fx, y: s[1] * fy, z: T.hAt(s[0] * fx, s[1] * fy) } }); run(40, false); };
    run(30, false); press('castle', .30, .70); press('tower', .72, .70); press('pyramid', .76, .42);
    const w = document.querySelector('#word'); w.value = 'SAND'; w.dispatchEvent(new Event('input', { bubbles: true })); press('word', .45, .30); }); },
  async photo(p) { await p.evaluate(() => { T.buildTank('small'); T.setScene('flat'); T.setLight(.45); cam(-1.5708, 1.45, 1.02); run(20, false); T.setTool('mandala'); });
    await p.evaluate(() => T.setTool('photo')); await p.setInputFiles('#file', path.join(root, 'src/img/nw-logo.webp')); await p.waitForTimeout(1500); await p.evaluate(() => run(150, false)); },
  async night(p) { await p.evaluate(() => { T.buildTank('small'); T.setScene('island'); T.setLight(.72); cam(-1.32, .5, 1.2); run(60, false); }); },
  async zen(p) { await p.evaluate(() => { T.buildTank('large'); T.setScene('zen'); T.setLight(.3); cam(-1.44, .92, 1.15); run(20, false); const [x, y] = T.S; T.setTool('rake');
    for (const [fy, amp] of [[.16, .04]]) { let prev; for (let i = 0; i <= 70; i++) { const u = .08 + .84 * i / 70, hx = x * u, hy = y * (fy + amp * Math.sin(u * 7)); T.act = { hit: { x: hx, y: hy, z: T.hAt(hx, hy) }, ...(T.act || {}) }; T.act.hit = { x: hx, y: hy, z: T.hAt(hx, hy) }; run(1, false); } T.endTool(); }
    run(20, false); }); },
};
(async () => {
  for (const [name, make] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const { p, close } = await open(1200, 840);
    await p.evaluate(`window.cam = ${cam}`); await make(p);
    fs.writeFileSync(path.join(root, `shots/sand-${name}.jpg`), Buffer.from(await p.evaluate(() => { T.skip = false; T.setSize(1); for (let i = 0; i < 1; i++) T.frame(1 / 30); return document.querySelector('#view').toDataURL('image/jpeg', .9).split(',')[1]; }), 'base64'));
    console.log(name); await close();
  }
})();
