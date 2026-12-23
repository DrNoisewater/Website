// Uptime (github.com/DrNoisewater/Uptime-Game): a slow camera move in the closet, the garage and the data center,
// interface hidden, time stepped by hand. Usage:
//   node uptime.cjs <folder with Uptime-Game's index.html> <three.js r170 build folder> <scratch folder> [probe|film] [wide|tall]
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../src/img/stage');
const [game, three, scratch, mode = '', only = ''] = process.argv.slice(2);
const probe = mode === 'probe';
const FPS = 24, SHOT = 72; // three seconds each

// which room, what fills the spots, and the camera from -> to: [around, down, distance, look-at]
// wide = the 2560x1120 film, tall = the 1080x1350 one (framed on its own). Spots fill up while you watch.
const SHOTS = [
  { name: 'Closet', loc: 0, fill: ['cluster', 'pi5', 'minipc', 'pi4', 'nas', 'laptop', 'tower', 'pi5', 'cluster'],
    wide: { a: [.34, 1.24, 4.9, [0, .98, -.2]], b: [.56, 1.22, 4.6, [0, .98, -.2]] },
    tall: { a: [.20, 1.26, 5.6, [0, 1.0, -.2]], b: [.40, 1.24, 5.3, [0, 1.0, -.2]] } },
  { name: 'Garage', loc: 2, fill: { shelf: ['rig', 'tower', 'nas', 'rig'], rack: ['r640', 'gpu', 'epyc', 'stor', 'arm', 'r620', 'gpu', 'r640', 'epyc', 'stor', 'r620', 'gpu'] },
    wide: { a: [.66, 1.08, 11.0, [0, .3, -.1]], b: [.46, 1.10, 10.3, [0, .3, -.1]] },
    tall: { a: [.66, 1.02, 15.4, [0, .3, -.2]], b: [.50, 1.04, 14.6, [0, .3, -.2]] } },
  { name: 'Data center', loc: 4, fill: { rack: ['gpu8', 'liq', 'gpu8', 'asic', 'liq', 'gpu8'] },
    wide: { a: [.22, 1.00, 15.6, [0, -.3, -.6]], b: [.48, 1.02, 14.0, [0, -.3, -.6]] },
    tall: { a: [.20, .92, 22, [0, 0, -.6]], b: [.40, .94, 20.6, [0, 0, -.6]] } },
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function film(name, W, H, shape, limit) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    p.on('pageerror', e => console.log('page:', e.message));
    await p.route('http://game/**', r => {
      const f = new URL(r.request().url()).pathname.slice(1) || 'index.html';
      if (f === 'index.html') return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(game, f), 'utf8')
        .replace('window.__ready=true;', 'window.__g={S,LOCS,M,CAM,ensureRoom,showRoom,syncRoom,camApply,UPI,rooms:()=>ROOMS};window.__ready=true;') });
      return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(three, f)) });
    });
    await p.route(u => !u.href.startsWith('http://game/'), r => r.abort());
    await p.addInitScript(() => {
      window.__THREE_URLS = ['http://game/three.module.min.js'];
      let now = 0, queue = [];
      performance.now = () => now;
      window.requestAnimationFrame = f => { queue.push(f); return queue.length; };
      window.__step = ms => { now += ms; const q = queue; queue = []; q.forEach(f => f(now)); };
    });
    await p.goto('http://game/');
    p.on('console', m => m.type() !== 'log' && probe && console.log(m.text().slice(0, 200)));
    await p.waitForFunction(() => window.__g, null, { polling: 500, timeout: 20000 }).catch(async e => { console.log(await p.evaluate(() => [document.querySelector('#loadMsg')?.textContent, typeof window.__THREE_URLS, window.__ready])); throw e; });
    await p.addStyleTag({ content: 'body *:not(#c):not(:has(#c)){display:none!important}' });
    let n = 0; const dir = `${scratch}/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (const s of SHOTS) {
      const info = await p.evaluate(s => {
        const G = window.__g, L = G.LOCS[s.loc], st = G.S.locs[L.id];
        st.un = true; st.up = L.up.map(u => u.id); st.sl = {}; G.ensureRoom(s.loc); G.syncRoom(s.loc);
        const R = G.rooms()[s.loc], used = {}, plan = [];
        R.slots.forEach(sl => {
          const list = Array.isArray(s.fill) ? s.fill : s.fill[sl.kind]; if (!list) return;
          const k = used[sl.kind] = (used[sl.kind] || 0); used[sl.kind]++;
          plan.push([sl.id, list[k % list.length]]);
        });
        G.showRoom(s.loc, true);
        window.__fill = count => { // the first `count` machines are in
          for (const [id, m] of plan.slice(0, count)) st.sl[id] = st.sl[id] || { m, on: 1, f: 0 };
          G.syncRoom(s.loc);
          R.slots.forEach(sl => { sl.ghost.visible = false; }); // empty-spot outlines are interface too
        };
        return { spots: plan.length };
      }, s);
      const have = Math.round(info.spots * .35), cam = s[shape];
      let had = -1;
      const t0 = Date.now();
      for (let f = 0; f < SHOT; f++) {
        // machines arrive one after another between 0.4 and 2.4 seconds
        const count = have + Math.round((info.spots - have) * Math.min(1, Math.max(0, (f - 10) / 48)));
        if (probe && f !== 4 && f !== SHOT - 1) continue;
        const u = f / (SHOT - 1), mix = i => cam.a[i] + (cam.b[i] - cam.a[i]) * u;
        await p.evaluate(({ count, th, ph, r, t }) => {
          if (count !== null) window.__fill(count);
          const C = window.__g.CAM;
          for (const c of [C, C.c]) { c.th = th; c.ph = ph; c.r = r; c.t.set(...t); }
          window.__step(1000 / 24);
        }, { count: count === had ? null : count, th: mix(0), ph: mix(1), r: mix(2), t: cam.a[3] });
        had = count;
        await p.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.png` });
      }
      console.log(name, s.name, 'starts at', ((n - (probe ? 2 : SHOT)) / FPS).toFixed(2), 's;', ((Date.now() - t0) / 1000 / (probe ? 2 : SHOT)).toFixed(1), 's a frame');
    }
    await p.close();
    if (probe) return;
    // quick cuts between the rooms; the end fades into the start (the film starts 0.3 s into the closet)
    const L = n / FPS, tmp = `${scratch}/${name}.mp4`;
    const graph = `[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,split[a][b];[a]trim=start=0.3,setpts=PTS-STARTPTS,fps=24[m];[b]trim=0:0.3,setpts=PTS-STARTPTS,fps=24[h];[m][h]xfade=duration=0.3:offset=${(L - .6).toFixed(3)},format=yuv420p[v]`;
    let crf = 22;
    do { execFileSync('ffmpeg', ['-v', 'error', '-y', '-r', String(FPS), '-i', `${dir}/%04d.png`, '-filter_complex', graph, '-map', '[v]', '-c:v', 'libx264', '-threads', '2', '-preset', 'slow', '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', tmp]); crf += 2; } while (fs.statSync(tmp).size > limit);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '85', `${scratch}/${name}.webp`]);
    for (const e of ['mp4', 'webp']) fs.copyFileSync(`${scratch}/${name}.${e}`, `${OUT}/${name}.${e}`);
    console.log(name, n, fs.statSync(tmp).size);
  }
  if (only !== 'tall') await film(probe ? 'probe-w' : 'uptime', 2560, 1120, 'wide', 5_000_000);
  if (only !== 'wide') await film(probe ? 'probe-s' : 'uptime-s', 1080, 1350, 'tall', 2_500_000);
  await b.close();
})();
