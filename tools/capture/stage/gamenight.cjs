// Game Night (github.com/DrNoisewater/GameNight): the same moment on the TV (1920x1080) and on the player's phone
// (780x1688). A finger really works the phone (the dot shows where it is), three quick games, made-up players,
// both clocks stepped together. Usage: node gamenight.cjs <GameNight folder> <scratch folder> [probe]
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../src/img/stage');
const [game, scratch, probe] = process.argv.slice(2);
const PORT = 8611, B = `http://localhost:${PORT}`, FPS = 24, NAMES = ['Ada', 'Max', 'Juno', 'Theo'];
const wait = ms => new Promise(r => setTimeout(r, ms));

// finger(page) gives a list of [frame, 'down' | 'move' | 'up', x, y]; after the last 'up' the server is frozen
const box = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); if (!b) throw new Error('not found: ' + sel); return b; };
const glide = (from, to, x0, y0, x1, y1) => Array.from({ length: to - from + 1 }, (_, i) => {
  const u = i / (to - from), e = u * u * (3 - 2 * u); return [from + i, 'move', x0 + (x1 - x0) * e, y0 + (y1 - y0) * e];
});
const SHOTS = [
  { game: 'pool', seats: 2, frames: 92, async finger(p) { // pull the power bar down and let go
    const b = await box(p, '.plp-main > :nth-child(2)'), x = b.x + b.width / 2, y0 = b.y + 30, y1 = b.y + b.height - 8;
    return [[8, 'down', x, y0], ...glide(9, 26, x, y0, x, y1), [30, 'up', x, y1]];
  } },
  { game: 'spinsolve', seats: 4, frames: 78, async finger(p) { // press Spin
    const b = await box(p, 'button:has-text("Spin the wheel")'), x = b.x + b.width / 2, y = b.y + b.height / 2;
    return [[10, 'down', x, y], [17, 'up', x, y]];
  } },
  { game: 'darts', seats: 2, frames: 96, async finger(p) { // drag the cross-hair to treble 20, then flick
    const c = await box(p, '.dp canvas'), x = c.x + c.width / 2, y = c.y + c.height / 2, t20 = y - c.height / 2 * .47;
    const pad = await box(p, 'text=Flick up to throw'), px = c.x + c.width / 2, py = pad.y + pad.height / 2 + 30;
    return [[6, 'down', x, y], ...glide(7, 24, x, y, x, t20), [27, 'up', x, t20],
      [38, 'down', px, py], [39, 'move', px, py - 14], [40, 'move', px, py - 48], [41, 'move', px, py - 100], [42, 'up', px, py - 100]];
  } },
];

// one drawing per filmed frame is enough (software WebGL is slow)
const oneDraw = () => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 40); window.cancelAnimationFrame = t => clearTimeout(t); };

async function post(url, body) { const r = await fetch(B + url, { method: 'POST', body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(url + ' ' + JSON.stringify(j)); return j; }

(async () => {
  const server = spawn('node', ['server.js'], { cwd: game, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    await wait(1500);
    const dirs = ['gamenight', 'gamenight-phone'].map(n => `${scratch}/${n}`);
    for (const d of dirs) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
    let n = 0;
    for (const s of SHOTS) {
      const tvc = await b.newContext({ viewport: { width: 1920, height: 1080 } });
      const tv = await tvc.newPage(); await tv.clock.install(); await tv.addInitScript(oneDraw);
      await tv.goto(B + '/tv.html'); await tv.waitForSelector('.game-card');
      const code = await tv.evaluate(() => JSON.parse(localStorage.getItem('gn.tv')).code);
      const pids = [];
      for (const name of NAMES.slice(0, s.seats)) pids.push((await post(`/api/rooms/${code}/join`, { name, kind: 'phone' })).pid);
      const act = (pid, action) => post(`/api/rooms/${code}/action`, { pid, action });
      const phones = [];
      for (const pid of pids) { // every seat has its own phone page, so whoever goes first can be filmed
        const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
        await c.addInitScript(([code, pid]) => { localStorage.setItem('gn.pid.' + code, pid); localStorage.setItem('gn.lastRoom', code); }, [code, pid]);
        const p = await c.newPage(); await p.clock.install(); await p.addInitScript(oneDraw); await p.goto(`${B}/play.html?room=${code}`);
        phones.push({ c, p, pid });
      }
      await wait(800);
      await act(pids[0], { type: 'start', game: s.game, seats: pids, options: { bots: 0 } });
      await wait(probe ? 4000 : 6000);
      // whose turn: the server only says so to the players, so read it off a player's stream
      const turn = await tv.evaluate(async ([code, pid]) => new Promise(done => {
        const es = new EventSource(`/api/rooms/${code}/stream?role=player&pid=${pid}`);
        es.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state' && m.view) { es.close(); done(m.view.current || m.view.turnOf); } };
      }), [code, pids[0]]);
      const me = phones.find(x => x.pid === turn) || phones[0];
      for (const x of phones) if (x !== me) await x.c.close();
      await wait(500);
      const pages = [tv, me.p];
      // the finger: a soft dot that follows the real pointer
      await me.p.evaluate(() => {
        const d = document.createElement('div'); d.id = 'finger';
        d.style.cssText = 'position:fixed;left:-99px;top:-99px;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.42);border:3px solid #fff;box-shadow:0 2px 14px rgba(0,0,0,.6);z-index:2147483647;pointer-events:none;opacity:0';
        document.documentElement.appendChild(d);
      });
      for (const p of pages) {
        await p.evaluate(() => { document.getElementById('toasts')?.remove(); });
        await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 5000);
        await p.evaluate(() => { window.__seen = new WeakMap(); document.getAnimations().forEach(a => { window.__seen.set(a, a.currentTime || 0); a.pause(); }); });
      }
      await tv.mouse.move(1919, 1079);
      const moves = await s.finger(me.p), last = moves[moves.length - 1][0];
      const dot = (x, y, o) => me.p.evaluate(([x, y, o]) => { const d = document.getElementById('finger'); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.opacity = o; }, [x, y, o]);
      const step = async (p, ms) => {
        await p.clock.runFor(ms);
        await p.evaluate(ms => document.getAnimations().forEach(a => {
          const t = window.__seen.has(a) ? window.__seen.get(a) + ms : 0; window.__seen.set(a, t); a.pause(); a.currentTime = t;
        }), ms);
      };
      let lift = 1e9, down = false;
      for (let f = 0; f < s.frames; f++) {
        for (const [at, what, x, y] of moves) if (at === f) {
          if (what === 'down') { await me.p.mouse.move(x, y); await me.p.mouse.down(); down = true; await dot(x, y, 1); }
          else if (what === 'move') { await me.p.mouse.move(x, y); await dot(x, y, 1); }
          else { await me.p.mouse.up(); down = false; lift = f; await dot(x, y, .6); }
        }
        if (f === lift + 3) await dot(-99, -99, 0);
        await Promise.all(pages.map(p => step(p, f % 3 ? 42 : 41)));
        if (f === last) { await wait(900); server.kill('SIGSTOP'); } // nothing more arrives: both screens play this out on their own clocks
        else if (f < last) await wait(60);
        if (!probe || f % 6 === 0 || f === last) for (let k = 0; k < 2; k++) await pages[k].screenshot({ path: `${dirs[k]}/${String(n).padStart(4, '0')}.png` });
        n++;
      }
      console.log(s.game, 'filmed');
      server.kill('SIGCONT');
      await me.c.close(); await tvc.close();
    }
    if (probe) return;
    const L = n / FPS;
    for (const [k, name] of ['gamenight', 'gamenight-phone'].entries()) {
      const tmp = `${scratch}/${name}.mp4`, limit = k ? 1_500_000 : 4_000_000;
      // quick cuts between games; the end fades into the start
      const graph = `[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,split[a][b];[a]trim=start=0.3,setpts=PTS-STARTPTS,fps=24[m];[b]trim=0:0.3,setpts=PTS-STARTPTS,fps=24[h];[m][h]xfade=duration=0.3:offset=${(L - .6).toFixed(3)},format=yuv420p[v]`;
      let crf = 22;
      do { execFileSync('ffmpeg', ['-v', 'error', '-y', '-r', String(FPS), '-i', `${dirs[k]}/%04d.png`, '-filter_complex', graph, '-map', '[v]', '-c:v', 'libx264', '-threads', '2', '-preset', 'slow', '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', tmp]); crf += 2; } while (fs.statSync(tmp).size > limit);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '85', `${scratch}/${name}.webp`]);
    }
    for (const f of ['gamenight.mp4', 'gamenight.webp', 'gamenight-phone.mp4', 'gamenight-phone.webp']) { fs.copyFileSync(`${scratch}/${f}`, `${OUT}/${f}`); console.log(f, fs.statSync(`${OUT}/${f}`).size); }
  } finally { server.kill('SIGCONT'); server.kill(); await b.close(); }
})();
