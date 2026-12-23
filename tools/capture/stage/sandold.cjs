// The January sand toy, stepped by hand and filmed cell for cell (10x, nearest neighbour).
// Usage: node sandold.cjs <url of a served copy of dist/sand.html>
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../src/img/stage');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ reducedMotion: 'reduce' });
  // the page lights the cabin as it loads; here it is lit on camera instead, so you see the whole house burn
  await p.route('**/sandsim.js', async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('paint(122, 11, FIRE, 4);', '').replace('for (let i = 0; i < 14; i++) tick();', '') }); });
  await p.goto(process.argv[2]); await p.waitForFunction(() => window.OldSand);
  const L = 9, FPS = 24, K = Math.round(.6 * FPS), N = L * FPS + K;
  const frames = [];
  for (let f = 0; f < N; f++) {
    const cells = await p.evaluate(f => {
      const S = window.OldSand, H = 160;
      // one tick (4 steps) a frame: a little under half the page's pace, so there is time to watch
      const age = 90 + f;
      S.paint(82 + Math.round(3 * Math.sin(age / 30)), H - 6, 10, 2); if (age % 2 === 0) S.paint(34, H - 24, 20, 1);
      if (f === 62) S.paint(111, 12, 32, 5);
      for (let k = 0; k < 4; k++) S.step();
      return Array.from(S.cells);
    }, f);
    frames.push(cells);
  }
  await b.close();
  const C = { 0: [0,0,0], 1: [130,130,130], 2: [120,80,40], 10: [220,200,120], 11: [90,90,90], 20: [80,140,220], 21: [70,70,20], 22: [90,220,90], 23: [240,90,20], 30: [170,170,170], 31: [60,60,60], 32: [255,160,40], 40: [40,200,60] };
  // 160 x 160: the top 20 rows of sky go, 20 rows of dark go under the floor, for the caption
  const picture = c => { const out = Buffer.alloc(160 * 160 * 3); for (let row = 0; row < 140; row++) { const y = 139 - row; for (let x = 0; x < 160; x++) out.set(C[c[x + y * 160]], (row * 160 + x) * 3); } return out; };
  const pics = frames.map(picture);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '160x160', '-r', String(FPS), '-i', '-',
    '-vf', 'scale=1600:1600:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-threads', '2', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', OUT + '/sandold.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = K; i < N; i++) {
    let px = pics[i];
    const into = i - (N - K);
    if (into >= 0) { const a = (into + 1) / K; px = Buffer.from(px.map((v, j) => Math.round(v * (1 - a) + pics[K][j] * a))); }
    ff.stdin.write(px);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', OUT + '/sandold.mp4', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '85', OUT + '/sandold.webp']);
})();
