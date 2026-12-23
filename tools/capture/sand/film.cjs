// The film beside the old one: seven colored sands heap up, water cuts into the heap, a meteor lands.
// SAND_APP=path/to/index.html node tools/capture/sand/film.cjs outdir [every]
// Then: ffmpeg -framerate 20 -i outdir/f%04d.png -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart src/img/sand-new.mp4
const open = require('./open.cjs'), fs = require('fs');
const [, , out, every = 1] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const { p, close } = await open(640, 640);
  await p.evaluate(() => { T.buildTank('small'); T.setScene('flat'); T.setLight(.3); T.setSand(7); T.setTool('pour');
    const s = T.S; window.at = (x, y) => ({ x: s[0] * x, y: s[1] * y, z: T.hAt(s[0] * x, s[1] * y) });
    T.cam.az = T.cam.az2 = -1.32; T.cam.el = T.cam.el2 = .66; T.cam.z = T.cam.z2 = 1.22;
    for (let i = 0; i < 260; i++) { T.act = { hit: at(.5 + .04 * Math.cos(i / 14), .5 + .04 * Math.sin(i / 14)), prev: T.act?.prev }; run(1, false); } });
  // 200 frames at 20 a second; the toy runs at 30 steps a second, so every other film frame takes two
  for (let f = 0; f < 200; f++) {
    await p.evaluate(f => {
      if (f < 70) { const a = f / 14; T.act = { hit: at(.5 + .05 * Math.cos(a), .5 + .05 * Math.sin(a)), prev: T.act?.prev }; }
      if (f === 70) { T.endTool(); T.setTool('stream'); }
      if (f >= 70 && f < 132) { const a = (f - 70) / 30; T.act = { hit: at(.38 + .06 * Math.sin(a), .58), prev: T.act?.prev }; }
      if (f === 132) { T.endTool(); T.setTool('meteor'); }
      if (f === 142) T.startTool({ hit: at(.55, .46) });
      if (f % 2) run(1, false);
    }, f);
    if (f % every === 0) fs.writeFileSync(`${out}/f${String(f).padStart(4, '0')}.png`, Buffer.from(await p.evaluate(() => grab()), 'base64'));
    else await p.evaluate(() => run(1, false));
    if (f % 20 === 0) console.log(f);
  }
  await close();
})();
