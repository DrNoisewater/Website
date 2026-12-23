// The website's made-up sample room (dist/room.js), alone on a flat background, gliding through its layouts.
// Usage: node fengshui.cjs <url of a served copy of dist/>
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../src/img/stage');
const TMP = fs.mkdtempSync(require('os').tmpdir() + '/fengshui-'); // films land in OUT only when finished
const FPS = 24, GLIDE = 1.4, SLOT = 2.2; // four layouts, ending on the first, so it loops
const ORDER = [1, 2, 3, 0];

async function film(b, base, name, W, H, stageW, top, limit) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto(base + 'index.html');
  await p.setContent(`<!doctype html><base href="${base}"><link rel="stylesheet" href="room.css"><style>
    html,body{margin:0;background:#e7d9c3;overflow:hidden}
    #room .rm-root{max-width:none}
    #room{position:absolute;left:${(W - stageW) / 2}px;top:${top}px;width:${stageW}px}
    .rm-homes,.rm-bar,.rm-head,.rm-panel{display:none!important}
    .rm-art,.rm-hit{transition:left ${GLIDE}s cubic-bezier(.4,0,.2,1),top ${GLIDE}s cubic-bezier(.4,0,.2,1)!important}
  </style><div id="room"></div>`, { waitUntil: 'load' });
  await p.addScriptTag({ url: base + 'room.js' });
  await p.evaluate(() => Room.mount(document.querySelector('#room'), 'img/room/'));
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(1500);
  const out = `${TMP}/${name}.mp4`, tmp = `${TMP}/${name}.raw.mp4`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-r', String(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-threads', '2', '-preset', 'slow', '-crf', '14', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const per = Math.round(SLOT * FPS), lead = 8;
  for (const layout of ORDER) {
    for (let f = 0; f < per; f++) {
      const t = (f - lead) / FPS;
      if (f === lead) {
        await p.evaluate(i => { document.querySelectorAll('.rm-bar .rm-btn')[i].click(); }, layout);
        // let the turned pictures arrive, holding every glide at its start
        await p.evaluate(async () => { document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }); await Promise.all([...document.querySelectorAll('.rm-art')].map(i => i.decode())); });
      }
      if (f >= lead) await p.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), Math.min(t, GLIDE - .001) * 1000);
      if (!ff.stdin.write(await p.screenshot({ type: 'png' }))) await new Promise(r => ff.stdin.once('drain', r));
    }
    await p.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await p.close();
  let crf = 22;
  do { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-c:v', 'libx264', '-threads', '2', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]); crf += 3; } while (fs.statSync(out).size > limit);
  fs.unlinkSync(tmp);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '85', `${TMP}/${name}.webp`]);
  for (const e of ['mp4', 'webp']) fs.copyFileSync(`${TMP}/${name}.${e}`, `${OUT}/${name}.${e}`);
  console.log(name, fs.statSync(out).size);
}

(async () => {
  const base = process.argv[2], b = await chromium.launch();
  // the room is 839 x 788: 85% of the wide film's height; on the phone film its width is the limit
  if (!process.argv[3]) await film(b, base, 'fengshui', 2560, 1120, 1014, 84, 5_000_000);
  await film(b, base, 'fengshui-s', 1080, 1350, 1040, 190, 2_500_000);
  await b.close();
})();
