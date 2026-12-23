/* Live previews for the front page: every app shows, by moving, what it is. Self-running and hands-off.
   Peeks.NAME(el) fills el and returns { play(), rest() } (and seek(seconds), for looking at one moment).
   The box needs a size from the page. Everything drawn is a function of the clock, so rest() freezes it completely. */
(() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ramp = (t, a, d) => clamp((t - a) / d), soft = v => v * v * (3 - 2 * v), out = v => 1 - (1 - v) ** 3;
  const spring = v => v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.exp(-6.5 * v) * Math.cos(8 * v);
  const $ = (r, q) => r.querySelector(q), $$ = (r, q) => [...r.querySelectorAll(q)];
  const css = (e, o) => { for (const k in o) if (e.style[k] !== o[k]) e.style[k] = o[k]; };
  const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const html = (e, s) => { if (e._h !== s) e.innerHTML = e._h = s; };
  const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';

  /* a canvas that stays sharp at any size */
  const pen = c => { const x = c.getContext('2d'), s = { x, w: 0, h: 0, c, d: 1 }; s.fit = () => { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (w !== s.w || h !== s.h || d !== s.d) { s.w = w; s.h = h; s.d = d; c.width = Math.max(1, w * d); c.height = Math.max(1, h * d); x.setTransform(d, 0, 0, d, 0, 0); return true; } return false; }; return s; };

  /* the clock. step(dt) moves a model on (optional), draw(t) shows time t */
  const run = (el, name, label, inner, { start, rest: good, reset, step, draw, size }) => {
    el.classList.add('pk', 'pk-' + name); el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
    el.innerHTML = `<div class="pk-in" aria-hidden="true">${inner}</div>`;
    let t = 0, raf = 0, last = 0, made = false;
    const seek = to => { t = 0; reset?.(); if (step) for (let left = to; left > 1e-4; left -= 1 / 30) { t += Math.min(1 / 30, left); step(Math.min(1 / 30, left), t); } t = to; draw(t); };
    const frame = now => { const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; t += dt; step?.(dt, t); draw(t); raf = requestAnimationFrame(frame); };
    const api = {
      play() { if (still || raf) return; last = performance.now(); raf = requestAnimationFrame(frame); },
      rest() { cancelAnimationFrame(raf); raf = 0; }, seek };
    const lay = () => { if (!el.clientWidth) return; size?.(); if (!made) { made = true; seek(still ? good ?? start : start); } else if (step && size) seek(t); else draw(t); };
    /* wait for the caller to take hold of the parts, then lay out, and again whenever the size changes */
    queueMicrotask(() => { lay(); new ResizeObserver(lay).observe(el); document.fonts?.ready.then(() => { if (made) { size?.(); seek(t); } }); });
    return api;
  };

  /* a little window of the app's own, floating on the page */
  const win = (title, body, bar = '') => `<div class="pk-w"><div class="pk-bar"><i></i><b>${title}</b>${bar}</div><div class="pk-b">${body}</div></div>`;

  /* ================= Undertone: you talk, tidy text gets written ================= */
  const SAID = [
    ['doctor okonkwo said the otorhinolaryngologist cannot see us until thursday the fourteenth so tell marguerite and her sister to bring the spare key the blue umbrella and honestly a much bigger car',
      'Dr. Okonkwo said the otorhinolaryngologist cannot see us until Thursday the 14th, so tell Marguerite and her sister to bring the spare key, the blue umbrella and, honestly, a much bigger car.'],
    ['can priyanka bring the extension cord two folding chairs and the gooseberry chutney to the allotment by quarter to seven or should thaddeus collect them on the way',
      'Can Priyanka bring the extension cord, two folding chairs and the gooseberry chutney to the allotment by 6:45, or should Thaddeus collect them on the way?']];

  function undertone(el) {
    const GAP = .17, T0 = .9, CPS = 29, HOLD = 3.2;
    const P = SAID.map(([raw, neat]) => {
      const words = raw.split(' '), said = words.map((w, i) => .15 + i * GAP + (i % 5 === 4 ? .06 : 0));
      /* what tidying added: capitals, punctuation, and the date or time written as figures */
      const marks = [...neat].map((c, i) => /[A-Z,.?:]/.test(c) || /\d/.test(c) || (/[th]/.test(c) && /\d[th]{1,2}$/.test(neat.slice(0, i + 1))));
      let at = T0; const typed = [...neat].map((c, i) => { at += 1 / CPS + (',.?'.includes(neat[i - 1] || '·') ? .09 : 0); return at; });
      return { words, said, neat, marks, typed, len: at + HOLD };
    });
    const TOTAL = P.reduce((a, p) => a + p.len, 0);
    let wave, raw, box, chars = [], caret, shown = -1;
    const build = k => { if (shown === k) return; shown = k; const p = P[k];
      raw.innerHTML = p.words.map(w => `<span>${w}</span>`).join(' ');
      let n = 0; box.innerHTML = p.neat.split(' ').map(w => `<span class="pk-wd">${[...w].map(c => `<s data-i="${n++}">${c}</s>`).join('')}</span>${(n++, '')}`).join(' ') + '<em></em>';
      chars = []; $$(box, 's').forEach(s => { chars[+s.dataset.i] = s; }); caret = $(box, 'em'); };
    const size = () => { if (!box) return; const k = shown < 0 ? 0 : shown, stage = $(el, '.pk-say'), win_ = $(el, '.pk-type'); const W = el.clientWidth;
      /* as large as will fit above the page's colour */
      let f = clamp(W * .037, 22, 56); const fits = () => { el.style.setProperty('--f', f + 'px'); let ok = true; for (let i = 0; i < P.length; i++) { shown = -1; build(i); if (stage.scrollHeight > stage.clientHeight + 1 || win_.scrollWidth > win_.clientWidth + 1) ok = false; } return ok; };
      while (!fits() && f > 17) f -= 1; shown = -1; build(k); };
    const api = run(el, 'undertone', 'Undertone: somebody talks, and tidy text with capitals and punctuation is typed as they speak',
      `<div class="pk-say"><canvas></canvas><p class="pk-raw"></p><div class="pk-type"><div class="pk-title"><i></i><i></i><i></i><span>Message</span></div><p class="pk-text"></p></div></div>`,
      { start: 4.1, rest: P[0].len - 1, size, draw(T) {
        let t = T % TOTAL, k = 0; while (t >= P[k].len) t -= P[k++].len; const p = P[k]; build(k);
        const fade = Math.min(ramp(t, 0, .25) + (T < P[0].len ? 1 : 0), 1 - ramp(t, p.len - .3, .3));
        css(box, { opacity: String(fade) }); css(raw, { opacity: String(fade) });
        $$(raw, 'span').forEach((s, i) => { const a = still ? 1 : out(ramp(t, p.said[i], .22)); css(s, { opacity: String(a), transform: `translateY(${(1 - a) * 7}px)`, color: !still && t >= p.said[i] && t < p.said[i] + .3 ? '#ffeee2' : '' }); });
        let n = 0; while (n < p.neat.length && p.typed[n] <= t) n++;
        chars.forEach((s, i) => { if (!s) return; css(s, { visibility: i < n ? 'visible' : 'hidden' }); if (!p.marks[i]) return; const age = t - p.typed[i], g = still ? .55 : age < 0 ? 0 : 1 - soft(ramp(age, .9, .9)); css(s, { backgroundColor: `rgba(255,178,62,${(.7 * g).toFixed(2)})`, color: g > .3 ? '#7a0f4d' : '' }); });
        /* the caret sits after the last letter typed */
        let last = n - 1; while (last >= 0 && !chars[last]) last--; const c = chars[last], at = c || chars[0];
        if (at) css(caret, { transform: `translate(${at.offsetLeft + (c ? at.offsetWidth : 0) + (c && n - 1 > last ? parseFloat(getComputedStyle(box).fontSize) * .24 : 0)}px,${at.offsetTop}px)`, height: at.offsetHeight + 'px', opacity: n < p.neat.length || Math.floor(t * 2) % 2 === 0 || still ? String(fade) : '0' });
        /* the voice: each word swells the wave */
        wave.fit(); const { x, w, h } = wave; x.clearRect(0, 0, w, h); const talking = t < p.said.at(-1) + .4;
        const amp = u => { let a = .06; for (let i = 0; i < p.said.length; i++) { const d = u - p.said[i]; if (d > -.12 && d < .4) a = Math.max(a, (.45 + .55 * Math.abs(Math.sin(i * 2.4 + 1))) * Math.exp(-(((d - .07) / .11) ** 2))); } return a; };
        const N = Math.round(w / 9), now = amp(t); x.fillStyle = '#ffeee2';
        for (let i = 0; i < N; i++) { const m = i / (N - 1), env = Math.sin(Math.PI * m) ** .8, a = still ? .5 * Math.abs(Math.sin(i * .5) * Math.cos(i * .17)) + .08 : amp(t - Math.abs(m - .5) * .9) * (.62 + .38 * Math.abs(Math.sin(i * 1.7 + t * 9))), bh = Math.max(3, a * env * h); x.globalAlpha = .35 + .65 * Math.min(1, a * 1.4) * (talking || still ? 1 : .4); x.beginPath(); x.roundRect(i * (w - 4) / (N - 1), (h - bh) / 2, 4, bh, 2); x.fill(); }
        x.globalAlpha = 1;
      } });
    wave = pen($(el, 'canvas')); raw = $(el, '.pk-raw'); box = $(el, '.pk-text');
    return api;
  }

  /* ================= Headsup ================= */
  const GO = '#17945a', LATE = '#d8323c', NIGHT = '#4a6fe0';
  /* the words are Headsup's own; the drive is made up */
  const ALERTS = [['Slow traffic', '7:08 AM', 'Office +14 min · leave by 7:46 AM', '42 min · usually 28 · Crash', LATE],
    ['Cleared up', '7:31 AM', 'Office cleared up · leave by 8:00 AM', '28 min · back to normal', GO],
    ['Evening heads-up', '8:00 PM', 'Tomorrow: snow likely 6–9am', 'Office · usually leave 8:00 AM · allow extra time', NIGHT]];
  const alertHTML = a => `<span class="pk-who"><i></i><b>Headsup</b><em>${a[0]}</em><time>${a[1]}</time></span><strong>${a[2].split(' · ').map(p => `<span>${p.replace(/(snow likely) /, '$1\u00a0')}</span>`).join('\u00a0· ')}</strong><p>${a[3]}</p>`;

  function headsup(el, kind) { return kind === 'small' ? headsupSmall(el) : headsupScene(el); }

  function headsupSmall(el) {
    let card, strip, note, shown = -1; const EACH = 3.6;
    const api = run(el, 'hsmall', 'Headsup: alerts that say when to leave, for slow traffic, a road clearing up and snow tomorrow',
      `<div class="pk-w"><div class="pk-note"></div><canvas></canvas></div>`,
      { start: 1.4, rest: 1.4, draw(t) {
        const k = still ? 0 : Math.floor(t / EACH) % 3, u = still ? 2 : t % EACH, a = ALERTS[k];
        if (shown !== k) { shown = k; note.innerHTML = alertHTML(a); note.style.setProperty('--s', a[4]); }
        const i = t < EACH ? 1 : spring(ramp(u, 0, .8));
        css(note, { transform: `translateY(${(i - 1) * 16}px)`, opacity: String(Math.min(1, i * 1.4, 1 - ramp(u, EACH - .22, .22))) });
        strip.fit(); const { x, w, h } = strip; x.clearRect(0, 0, w, h); const y = h / 2, x0 = 24, x1 = w - 24, night = k === 2;
        x.lineCap = 'round'; const line = (a_, b, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(a_, y); x.lineTo(b, y); x.stroke(); };
        if (h > 44) { x.fillStyle = night ? '#e3e9fa' : '#f0efe4'; x.beginPath(); x.roundRect(0, 0, w, h, 8); x.fill(); x.fillStyle = night ? '#d3dbf3' : '#e5e2d3'; const bh = h / 2 - 16; if (bh > 6) for (let n = 0; n < 5; n++) { const bx = 8 + n * (w - 16) / 5, bw = (w - 16) / 5 - 6; x.beginPath(); x.roundRect(bx, 6, bw, bh, 4); x.roundRect(bx, h - 6 - bh, bw, bh, 4); x.fill(); } } line(x0, x1, night ? '#c3cdee' : '#d9d7ca', 11); line(x0, x1, '#fff', 8); if (!night) line(x0, x1, k === 0 ? '#9fd4b6' : GO, 3);
        const jam = x0 + (x1 - x0) * .62;
        if (k === 0) line(jam - (x1 - x0) * .24, jam, LATE, 9);
        const car = (px, c) => { x.fillStyle = c; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(px - 6, y - 4.5, 12, 9, 3); x.fill(); x.stroke(); };
        for (let n = 0; n < 4; n++) { const m = ((t * (night ? .07 : .14) + n / 4) % 1); if (k === 0) { const px = x0 + m * (x1 - x0); car(Math.min(px, jam - n * 14 - 4), '#2b2f36'); } else car(x0 + m * (x1 - x0), '#2b2f36'); }
        if (k === 0) { x.fillStyle = LATE; x.beginPath(); x.arc(jam + 9, y, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(jam + 8, y - 3.5, 2, 4); x.fillRect(jam + 8, y + 1.5, 2, 2); }
        if (night) { x.fillStyle = NIGHT; for (let n = 0; n < 14; n++) { const px = (n * 61.8 % 100) / 100 * w, py = ((n * 37 % 100) / 100 + t * .25) % 1 * h; x.beginPath(); x.arc(px, py, 1.4, 0, 7); x.fill(); } }
        const pin = (px, home) => { x.fillStyle = '#17191d'; x.beginPath(); x.arc(px, y, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; if (home) { x.beginPath(); x.moveTo(px - 5, y); x.lineTo(px, y - 5); x.lineTo(px + 5, y); x.lineTo(px + 3.5, y); x.lineTo(px + 3.5, y + 4); x.lineTo(px - 3.5, y + 4); x.lineTo(px - 3.5, y); x.fill(); } else for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) x.fillRect(px - 3.5 + q * 4, y - 5 + r * 3.6, 3, 2.4); };
        pin(12, true); pin(w - 12, false);
      } });
    card = $(el, '.pk-w'); note = $(el, '.pk-note'); strip = pen($(el, 'canvas'));
    return api;
  }

  function headsupScene(el) {
    const LOOP = 16.5, CLEAR = 7, SNOW = 11.4;
    let S, note, main, detour, k = 1, lands = [], cars = [], side = [], flakes = [], next = 0, turn = 0, red = 0, way = 0, dark = 0, shown = -1, noteH = 150, v0 = 100;
    const curve = (pts, n = 60) => { const p = []; for (let j = 0; j + 3 < pts.length; j += 3) for (let i = j ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t, [a, b, c, d] = pts.slice(j, j + 4); p.push([0, 1].map(q => u * u * u * a[q] + 3 * u * u * t * b[q] + 3 * u * t * t * c[q] + t * t * t * d[q])); }
      let l = 0; const at = p.map((q, i) => l += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0);
      const pos = s => { let lo = 1, hi = at.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (at[m] < s) lo = m + 1; else hi = m; } const f = clamp((s - at[lo - 1]) / (at[lo] - at[lo - 1] || 1)), a = p[lo - 1], b = p[lo]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
      return { p, at, l, pos }; };
    const trace = (x, r, a = 0, b = r.l) => { if (b <= a) return; x.beginPath(); const [px, py] = r.pos(a); x.moveTo(px, py); for (let i = 0; i < r.p.length; i++) if (r.at[i] > a && r.at[i] < b) x.lineTo(...r.p[i]); const [qx, qy] = r.pos(b); x.lineTo(qx, qy); x.stroke(); };
    const stroke = (x, r, w, c, a, b) => { x.lineCap = x.lineJoin = 'round'; x.lineWidth = w; x.strokeStyle = c; trace(x, r, a, b); };

    /* the map underneath: streets, blocks, a park, a river and trees, painted once for day and once for night */
    const paintLand = night => { const c = document.createElement('canvas'), x = c.getContext('2d'), { w, h, d } = S; c.width = w * d; c.height = h * d; x.scale(d, d);
      const C = night ? { land: '#232c49', block: '#2c3759', edge: '#36426a', street: '#3d4a76', park: '#263f4c', tree: '#2f5460', water: '#1a2242' } : { land: '#f1f0e6', block: '#e6e3d5', edge: '#dcd8c7', street: '#fdfcf8', park: '#dbe8cd', tree: '#b9d3a6', water: '#cfe2ee' };
      x.fillStyle = C.land; x.fillRect(0, 0, w, h); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const cell = 108 * k + 8; x.save(); x.translate(w / 2, h / 2); x.rotate(-.09); x.translate(-w / 2, -h / 2);
      for (let gy = -cell * 2; gy < h + cell * 2; gy += cell * .8) for (let gx = -cell * 2; gx < w + cell * 2; gx += cell) { const park = rnd() < .12; if (park) { x.fillStyle = C.park; x.beginPath(); x.roundRect(gx, gy, cell - 14 * k, cell * .8 - 14 * k, 12 * k); x.fill(); x.fillStyle = C.tree; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(gx + 10 * k + rnd() * (cell - 36 * k), gy + 10 * k + rnd() * (cell * .8 - 36 * k), (5 + rnd() * 5) * k, 0, 7); x.fill(); } continue; }
          const bw = (cell - 14 * k), bh = cell * .8 - 14 * k, cut = .35 + rnd() * .3; for (const [a, b, u, v] of rnd() < .5 ? [[0, 0, bw * cut - 3, bh], [bw * cut + 3, 0, bw * (1 - cut) - 3, bh]] : [[0, 0, bw, bh * cut - 3], [0, bh * cut + 3, bw, bh * (1 - cut) - 3]]) { x.fillStyle = C.block; x.strokeStyle = C.edge; x.lineWidth = 1; x.beginPath(); x.roundRect(gx + a, gy + b, u, v, 6 * k); x.fill(); x.stroke(); } }
      x.strokeStyle = C.street; x.lineWidth = 7 * k; for (let gy = -cell * 2; gy < h + cell * 2; gy += cell * 2.4) { x.beginPath(); x.moveTo(-w, gy - 7 * k); x.lineTo(w * 2, gy - 7 * k); x.stroke(); } for (let gx = -cell * 2; gx < w + cell * 2; gx += cell * 3) { x.beginPath(); x.moveTo(gx - 7 * k, -h); x.lineTo(gx - 7 * k, h * 2); x.stroke(); }
      x.restore(); const river = curve([[w * .36, -40], [w * .27, h * .24], [w * .44, h * .4], [w * .36, h * .62], [w * .3, h * .76], [w * .42, h * .9], [w * .38, h + 40]]); stroke(x, river, 40 * k + 8, C.water);
      return c; };

    const size = () => { if (!S) return; S.fit(); const { w, h } = S; if (!w) return; k = clamp(Math.min(w / 1100, h / 720) * 1.15, .62, 1.5);
      noteH = note.offsetHeight || 150; const top = note.offsetTop + noteH, bot = h * .58, H = Math.max(110, bot - top), P = (a, b) => [a * w, top + b * H];
      main = curve([P(-.06, .88), P(.12, .88), P(.2, .9), P(.3, .76), P(.42, .58), P(.52, .66), P(.62, .68), P(.76, .72), P(.76, .36), P(.89, .34), P(.95, .33), P(.99, .33), P(1.06, .33)]);
      const sAt = fx => { let s = 0; while (s < main.l && main.pos(s)[0] < fx * w) s += 4; return s; };
      const s1 = sAt(.27), s2 = sAt(.87), a = main.pos(s1), b = main.pos(s2);
      detour = curve([[a[0], a[1]], [a[0] + w * .08, a[1] - H * .14], P(.34, .13), P(.52, .15), P(.68, .17), P(.78, .02), [b[0], b[1]]]);
      main.sc = sAt(.62); main.s1 = s1; main.s2 = s2; main.home = sAt(w < 600 ? .11 : .09); main.office = sAt(w < 600 ? .89 : .91); v0 = main.l / 9;
      lands = [paintLand(false), paintLand(true)]; };

    const spacing = () => 25 * k;
    const advance = (list, road, dt, stop) => { for (let i = 0; i < list.length; i++) { const q = list[i], f = list[i - 1], was = q.s; q.v = Math.min(v0 * q.k, q.v + v0 * 1.3 * dt); let s = was + q.v * dt; if (f) s = Math.min(s, f.s - spacing()); if (stop != null && was <= stop + 1) s = Math.min(s, stop); s = Math.max(was, s); q.v = Math.min(q.v, (s - was) / (dt || 1) + v0 * .02); q.s = s; } while (list[0] && list[0].s > road.l) list.shift(); };
    const sim = (dt, T) => { const bad = T < CLEAR; if (!main) return;
      if ((next -= dt) < 0 && !(cars.length && cars.at(-1).s < spacing())) { const q = { s: 0, v: v0, k: .9 + (turn * .37 % .2) }; turn++; cars.push(q); next = [.42, .55, .38, .62, .46][turn % 5]; }
      if (bad && T > 2.6) for (let i = cars.length - 1; i >= 0; i--) { const q = cars[i]; if (!q.seen && q.s >= main.s1) { q.seen = 1; if (q.s < main.s1 + spacing() && (turn++ % 3)) { cars.splice(i, 1); side.push({ ...q, s: 0 }); } } }
      cars.sort((a, b) => b.s - a.s); advance(cars, main, dt, bad ? main.sc - 24 * k : null); advance(side, { l: 1e9 }, dt);
      side = side.filter(q => { if (q.s < detour.l) return true; cars.push({ s: main.s2, v: q.v, k: q.k, seen: 1 }); return false; }); };
    const reset = () => { cars = []; side = []; next = 0; turn = 0; if (!main) return; for (let i = 0; i < 360; i++) sim(1 / 30, CLEAR + 1); };

    const draw = t => { if (!main) return; if (S.fit()) size(); const T = t % LOOP, { x, w, h } = S, bad = T < CLEAR, snow = T >= SNOW;
      const which = bad ? 0 : snow ? 2 : 1, since = bad ? T - .5 : snow ? T - SNOW - .3 : T - CLEAR - .4;
      dark = soft(ramp(T, SNOW, 1.2)) * (1 - soft(ramp(T, LOOP - .9, .9)));
      red = bad ? soft(ramp(T, .7, 1)) : 1 - soft(ramp(T, CLEAR, .8)); if (t < LOOP && T < 1) red = soft(ramp(T, .7, 1));
      way = bad ? soft(ramp(T, 2.6, 1.3)) : 1; const wayA = bad ? 1 : 1 - soft(ramp(T, CLEAR, 1));
      /* the alert */
      const a = ALERTS[which], key = since < 0 ? (which + 2) % 3 : which; if (shown !== key) { shown = key; note.innerHTML = alertHTML(ALERTS[key]); note.style.setProperty('--s', ALERTS[key][4]); }
      const drop = since < 0 || still ? 1 : spring(ramp(since, 0, .9)); css(note, { transform: `translate(-50%,${(drop - 1) * 34}px) scale(${.96 + .04 * drop})`, opacity: String(since < 0 ? 1 - ramp(since, -.25, .25) : Math.min(1, drop * 1.3)) });
      x.clearRect(0, 0, w, h); x.drawImage(lands[0], 0, 0, w, h); if (dark > .01) { x.globalAlpha = dark; x.drawImage(lands[1], 0, 0, w, h); x.globalAlpha = 1; }
      const night = dark > .5, edge = night ? '#141b33' : '#c4c1b1', face = night ? '#55638f' : '#ffffff';
      stroke(x, detour, 17 * k, edge); stroke(x, main, 30 * k, edge); stroke(x, detour, 13 * k, face); stroke(x, main, 25 * k, face);
      stroke(x, main, 5 * k, night ? '#8da0d6' : '#8fceab');
      if (way > 0 && wayA > 0) { x.globalAlpha = wayA; stroke(x, detour, 7 * k, GO, 0, detour.l * way); x.globalAlpha = 1; }
      /* the queue turns the road red back from the crash */
      const last = cars.filter(q => q.s <= main.sc && q.v < v0 * .35).at(-1), tail = last ? last.s : main.sc - 80 * k;
      if (red > 0) { x.globalAlpha = red * .2; stroke(x, main, 44 * k, LATE, Math.max(0, tail - 14 * k), main.sc); x.globalAlpha = red; stroke(x, main, 25 * k, '#f0525b', Math.max(0, tail - 14 * k), main.sc); x.globalAlpha = 1; }
      const car = (road, q) => { const [px, py, r] = road.pos(q.s); x.save(); x.translate(px, py); x.rotate(r); if (dark > .4) { x.fillStyle = 'rgba(255,233,160,.22)'; x.beginPath(); x.moveTo(8 * k, -3 * k); x.lineTo(34 * k, -10 * k); x.lineTo(34 * k, 10 * k); x.lineTo(8 * k, 3 * k); x.fill(); }
        x.fillStyle = night ? '#eef2ff' : '#23272f'; x.strokeStyle = night ? '#141b33' : '#fff'; x.lineWidth = 2 * k; x.beginPath(); x.roundRect(-9.5 * k, -6.5 * k, 19 * k, 13 * k, 4.5 * k); x.stroke(); x.fill(); x.fillStyle = night ? '#4a5580' : '#aebdd0'; x.beginPath(); x.roundRect(1 * k, -4.5 * k, 4 * k, 9 * k, 1.5 * k); x.fill();
        if (red > .5 && q.v < v0 * .2 && q.s <= main.sc) { x.fillStyle = '#ff2f3d'; x.fillRect(-10 * k, -5 * k, 2.5 * k, 3.4 * k); x.fillRect(-10 * k, 1.6 * k, 2.5 * k, 3.4 * k); } x.restore(); };
      cars.forEach(q => car(main, q)); side.forEach(q => car(detour, q));
      if (red > 0) { const [px, py, r] = main.pos(main.sc), p = still ? .4 : t % 1.5 / 1.5; x.save(); x.globalAlpha = red; x.strokeStyle = `rgba(216,50,60,${(1 - p) * red})`; x.lineWidth = 3; x.beginPath(); x.arc(px, py, (16 + p * 34) * k, 0, 7); x.stroke(); x.fillStyle = LATE; x.strokeStyle = '#fff'; x.lineWidth = 3 * k; x.beginPath(); x.arc(px, py, 16 * k, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(px - 2.2 * k, py - 9 * k, 4.4 * k, 11 * k, 2 * k); x.fill(); x.beginPath(); x.arc(px, py + 6.5 * k, 2.6 * k, 0, 7); x.fill(); x.restore(); }
      /* the two ends */
      const place = (s, name, home) => { const [px, py] = main.pos(s), R = 25 * k, y = py - 44 * k; x.save(); x.shadowColor = '#0004'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.fillStyle = '#17191d'; x.beginPath(); x.arc(px, y, R, 0, 7); x.fill(); x.beginPath(); x.moveTo(px - 9 * k, y + R - 4 * k); x.lineTo(px, y + R + 11 * k); x.lineTo(px + 9 * k, y + R - 4 * k); x.fill(); x.restore();
        x.fillStyle = '#fff'; if (home) { x.beginPath(); x.moveTo(px - 13 * k, y - k); x.lineTo(px, y - 13 * k); x.lineTo(px + 13 * k, y - k); x.lineTo(px + 9 * k, y - k); x.lineTo(px + 9 * k, y + 11 * k); x.lineTo(px - 9 * k, y + 11 * k); x.lineTo(px - 9 * k, y - k); x.fill(); x.fillStyle = '#17191d'; x.fillRect(px - 3 * k, y + 3 * k, 6 * k, 8 * k); } else { x.fillRect(px - 9 * k, y - 13 * k, 18 * k, 25 * k); x.fillStyle = dark > .5 ? '#ffd36b' : '#17191d'; for (let i = 0; i < 9; i++) x.fillRect(px - 6 * k + i % 3 * 4.6 * k, y - 9.5 * k + (i / 3 | 0) * 6 * k, 2.8 * k, 3.4 * k); }
        const fs = Math.max(15, 17 * k); x.font = `700 ${fs}px Lexend, sans-serif`; const tw = x.measureText(name).width, ly = py + 20 * k; x.fillStyle = night ? '#eef2ff' : '#17191d'; x.beginPath(); x.roundRect(px - tw / 2 - 9, ly, tw + 18, fs + 10, (fs + 10) / 2); x.fill(); x.fillStyle = night ? '#17191d' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, px, ly + fs / 2 + 6); x.textAlign = 'start'; x.textBaseline = 'alphabetic'; };
      place(main.home, 'Home', true); place(main.office, 'Office', false);
      if (dark > .02) { while (flakes.length < 150) { const i = flakes.length; flakes.push([(i * .618034) % 1, (i * .754877) % 1, .5 + (i * .569) % 1]); } x.fillStyle = '#fff'; for (const [fx, fy, s] of flakes) { x.globalAlpha = .8 * dark; x.beginPath(); x.arc(((fx + .012 * Math.sin(t * 1.3 + s * 9)) * w + w) % w, (fy + t * .055 * s) % 1 * h, 1.7 * s * Math.max(.8, k), 0, 7); x.fill(); } x.globalAlpha = 1; }
    };
    const api = run(el, 'headsup', 'Headsup: a crash jams the road from home to the office, and a phone alert says when to leave; later it clears, and snow is forecast',
      `<canvas></canvas><div class="pk-alert"></div>`, { start: 4.6, rest: 4.6, size, reset, step: (dt, t) => sim(dt, t % LOOP), draw });
    S = pen($(el, 'canvas')); note = $(el, '.pk-alert'); note.innerHTML = alertHTML(ALERTS[0]); note.style.setProperty('--s', LATE);
    return api;
  }

  /* ================= Remedy ================= */
  function remedy(el) {
    const steps = [['Restore point made', 0], ['1.8 GB of junk cleared', 14], ['14 tweaks for this Windows', 13], ['Three apps nobody asked for, gone', 5], ['DNS refreshed', 1]], LOOP = 9.2;
    let num, arc, li, card;
    const api = run(el, 'remedy', 'Remedy: one click cleans and repairs a PC, and its health score climbs from 61 to 94',
      win('Remedy', `<div class="pk-dial"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50"/><circle class="pk-arc" cx="60" cy="60" r="50" pathLength="100"/></svg><p><b>61</b><span>health</span></p></div><ol>${steps.map(s => `<li><i>${TICK}</i><span>${s[0]}</span></li>`).join('')}</ol>`),
      { start: 3.1, rest: 7, draw(t) {
        const u = t % LOOP; let v = 61;
        li.forEach((l, i) => { const at = .7 + i * 1.05, done = u >= at + .65; v += steps[i][1] * soft(ramp(u, at + .65, .6)); const c = done ? 'done' : u >= at ? 'busy' : ''; if (l.className !== c) l.className = c; css($(l, 'i'), { transform: c === 'busy' ? `rotate(${u * 420 % 360}deg)` : done ? `scale(${.6 + .4 * spring(ramp(u, at + .65, .6))})` : 'none' }); });
        v = mix(v, 61, soft(ramp(u, LOOP - .7, .6))); text(num, String(Math.round(v))); css(arc, { strokeDasharray: `${v.toFixed(1)} 100` }); card.style.setProperty('--h', `hsl(${mix(30, 158, clamp((v - 61) / 30)).toFixed(0)} 78% 60%)`);
        css($(card, 'ol'), { opacity: String(1 - ramp(u, LOOP - .5, .3) + ramp(u, LOOP - .15, .15)) });
      } });
    card = $(el, '.pk-w'); num = $(el, '.pk-dial b'); arc = $(el, '.pk-arc'); li = $$(el, 'li');
    return api;
  }

  /* ================= Thermals ================= */
  function thermals(el) {
    const S = [['CPU', 53, 91], ['GPU', 46, 84], ['SSD', 40, 52], ['Board', 34, 43]], LOOP = 12;
    const heat = u => u < 1.2 ? 0 : u < 8.6 ? 1 - Math.exp(-(u - 1.2) / 1.9) : (1 - Math.exp(-7.4 / 1.9)) * Math.exp(-(u - 8.6) / 1.1);
    const temp = (i, t) => Math.round((mix(S[i][1], S[i][2], heat((t % LOOP + LOOP) % LOOP)) + 1.6 * Math.sin(t * 1.7 + i * 2) + Math.sin(t * 4.1 + i)) * 1.8 + 32);
    const tone = v => v >= 194 ? '#ff6a57' : v >= 176 ? '#ffa53a' : '#ffd98a';
    let rows, pens, fan, rpm, tag;
    const api = run(el, 'thermals', 'Thermals: the PC\'s sensors warm up as a game starts, turning amber then red, and the fan speeds up',
      win('Thermals', `${S.map(s => `<div class="pk-sen"><span>${s[0]}</span><canvas></canvas><b></b></div>`).join('')}<div class="pk-fan"><svg viewBox="-50 -50 100 100"><circle r="47"/><g>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path transform="rotate(${i * 360 / 7})" d="M-3-10C-2-24 4-36 17-41 24-36 22-20 8-7Z"/>`).join('')}</g><circle r="11"/></svg><b></b><span></span></div>`),
      { start: 4.6, rest: 7.6, draw(t) {
        const u = t % LOOP, h = heat(u);
        rows.forEach((r, i) => { const v = temp(i, Math.floor(t * 4) / 4), b = $(r, 'b'); text(b, v + '°F'); css(b, { color: tone(v) }); const p = pens[i]; p.fit(); const { x, w, h: H } = p; if (!w) return; x.clearRect(0, 0, w, H); x.beginPath(); for (let k = 0; k <= 40; k++) { const at = t - (40 - k) * .12, y = H - 2 - clamp((temp(i, at) - 80) / 125) * (H - 4); k ? x.lineTo(k / 40 * w, y) : x.moveTo(0, y); } x.strokeStyle = x.fillStyle = tone(v); x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(); x.lineTo(w, H); x.lineTo(0, H); x.globalAlpha = .16; x.fill(); x.globalAlpha = 1; });
        const turn = t * 140 + (u < 1.2 ? 0 : u < 8.6 ? 620 * (u - 1.2 - 1.9 * (1 - Math.exp(-(u - 1.2) / 1.9))) : 3400 + 620 * 1.1 * (1 - Math.exp(-(u - 8.6) / 1.1)));
        fan.setAttribute('transform', `rotate(${(turn % 360).toFixed(1)})`); text(rpm, Math.round(mix(780, 2150, h) / 10) * 10 + ' rpm'); text(tag, u >= 1.2 && u < 8.6 ? 'In a game' : 'Just browsing');
      } });
    rows = $$(el, '.pk-sen'); pens = rows.map(r => pen($(r, 'canvas'))); fan = $(el, 'g'); rpm = $(el, '.pk-fan b'); tag = $(el, '.pk-fan span');
    return api;
  }

  /* ================= Nook ================= */
  function nook(el) {
    const TH = [['Cozy', '#F5B45F', '#231B16'], ['Mint', '#A8F3D0', '#17201E'], ['Ocean', '#81C7FF', '#141D2A'], ['Violet', '#C0A4FF', '#20192D'], ['Amber', '#F3C375', '#251E16'], ['Rose', '#F4A3BB', '#291B24']], EACH = 4.4;
    let card, panel, cur;
    const api = run(el, 'nook', 'Nook: a launcher slides out of the edge of the screen, in a new colour each time',
      `<div class="pk-w"><div class="pk-desk"><div class="pk-doc"><i></i><i></i><i></i><i></i></div><div class="pk-task"><i></i><i></i><i></i></div><div class="pk-panel"><span class="pk-tab"></span><p>Find your place…</p><ul><li>Projects</li><li>Music</li><li>Lab server</li><li>Downloads</li></ul><div class="pk-dots">${TH.map(t => `<i style="background:${t[1]}"></i>`).join('')}</div></div><svg class="pk-cur" viewBox="0 0 24 24"><path d="M4 2l15 11.5-7 .8 3.8 6.7-3.2 1.7-3.7-6.8L4 21Z"/></svg></div></div>`,
      { start: 2, rest: 2, draw(t) {
        const n = Math.floor(t / EACH), u = t % EACH, th = TH[n % TH.length];
        card.style.setProperty('--a', th[1]); card.style.setProperty('--d', th[2]);
        const open = spring(ramp(u, .8, .85)) * (1 - soft(ramp(u, EACH - .55, .45)));
        css(panel, { transform: `translateX(${((1 - open) * 100).toFixed(2)}%)` });
        const reach = soft(ramp(u, .1, .65)), into = soft(ramp(u, 1.7, .8)), away = soft(ramp(u, EACH - 1, .7));
        const x = mix(mix(mix(30, 93, reach), 74, into), 30, away), y = mix(mix(mix(74, 48, reach), 56, into), 74, away);
        css(cur, { left: x + '%', top: y + '%' });
        $$(card, 'li').forEach((l, i) => { const on = open > .9 && i === Math.min(3, Math.floor(ramp(u, 1.9, 1.6) * 3)) && u > 1.9; if (l.classList.contains('on') !== on) l.classList.toggle('on', on); });
        $$(card, '.pk-dots i').forEach((d, i) => d.classList.toggle('on', i === n % TH.length));
      } });
    card = $(el, '.pk-w'); panel = $(el, '.pk-panel'); cur = $(el, '.pk-cur');
    return api;
  }

  /* ================= Atlas ================= */
  function atlas(el) {
    const WORD = 'stagehnad', LOOP = 7.6; let typed, caret, rows;
    const badge = n => `<em class="${n ? 'ok' : 'risk'}"><i class="y"></i><i${n ? ' class="y"' : ''}></i><i></i>${n ? 'On 2 drives' : 'Only on Laptop'}</em>`;
    const api = run(el, 'atlas', 'Atlas: a misspelled search still finds the right file, and shows how many drives it is on',
      win('Atlas', `<label><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span class="pk-typed"></span><i class="pk-caret"></i></label><ul><li><div><b>Stagehand</b><span>Code · 2026 · 812 MB</span></div>${badge(true)}</li><li><div><b>stagehand-logo.png</b><span>Photos · 2025 · 2 MB</span></div>${badge(false)}</li></ul>`),
      { start: 3.4, rest: 3.4, draw(t) {
        const u = t % LOOP, gone = u > LOOP - .5, n = gone ? 0 : Math.round(clamp((u - .4) / .17, 0, WORD.length));
        text(typed, WORD.slice(0, n)); css(caret, { opacity: n > 0 && n < WORD.length || Math.floor(t * 2) % 2 === 0 || still ? '1' : '0' });
        rows.forEach((r, i) => { const a = gone ? 0 : spring(ramp(u, .4 + .17 * 6 + i * .22, .7)); css(r, { opacity: String(Math.min(1, a)), transform: `translateY(${(1 - a) * 12}px)` }); });
      } });
    typed = $(el, '.pk-typed'); caret = $(el, '.pk-caret'); rows = $$(el, 'li');
    return api;
  }

  /* ================= Courier ================= */
  function courier(el) {
    const NX = 9, NY = 7, N = NX * NY, R = .085, FLY = .75, CUT = 3.1, BACK = 5, K = Math.floor((CUT - .3 - FLY) / R) + 1, END = BACK + (N - K) * R + FLY, LOOP = END + 2.4;
    const left = n => n < K ? .3 + n * R : BACK + (n - K) * R;
    const photo = (i, j) => Math.hypot(i - 6, j - 2) < 1.4 ? '#ffd36b' : j > 4.4 + Math.sin(i * .9) ? '#3b86a8' : j > 3 + Math.sin(i * .65 + 2) * 1.2 ? '#e0708a' : `hsl(${mix(268, 18, j / 4.5).toFixed(0)} 74% 66%)`;
    let S, say;
    const api = run(el, 'courier', 'Courier: a photo crosses from your PC to a friend\'s in scrambled blocks, the line breaks, and it carries on where it stopped',
      win('Courier', `<canvas></canvas><p></p>`),
      { start: 2, rest: END + 1, draw(t) {
        const u = t % LOOP, cut = u >= CUT && u < BACK; let got = 0;
        S.fit(); const { x, w, h } = S; if (!w) return; x.clearRect(0, 0, w, h);
        const cell = Math.max(2, Math.min(w * .33 / NX, (h - (h < 80 ? 14 : 30)) / NY)), pw = cell * NX, ph = cell * NY, y = Math.max(5, (h - (h < 80 ? 10 : 28) - ph) / 2 + 3), a = 7, b = w - pw - 7, my = y + ph / 2;
        const xa = a + pw + 8, xb = b - 8, m = (xa + xb) / 2; x.lineWidth = 2.5; x.lineCap = 'round'; x.strokeStyle = cut ? '#ff9a9a' : '#ffffff77'; x.setLineDash([2, 7]); x.lineDashOffset = -t * 26; x.beginPath(); x.moveTo(xa, my); x.lineTo(cut ? m - 14 : xb, my); if (cut) { x.moveTo(m + 14, my); x.lineTo(xb, my); } x.stroke(); x.setLineDash([]);
        if (cut) { x.strokeStyle = '#ff9a9a'; x.beginPath(); x.moveTo(m - 6, my - 6); x.lineTo(m + 6, my + 6); x.moveTo(m + 6, my - 6); x.lineTo(m - 6, my + 6); x.stroke(); }
        const pc = (px, name) => { x.fillStyle = '#220b38'; x.beginPath(); x.roundRect(px - 5, y - 5, pw + 10, ph + 10, 6); x.fill(); x.fillRect(px + pw / 2 - 3, y + ph + 5, 6, 5); x.fillRect(px + pw / 2 - 14, y + ph + 9, 28, 3); x.fillStyle = '#fff'; x.font = '600 13px Atkinson, sans-serif'; x.textAlign = 'center'; if (h >= 80) x.fillText(name, px + pw / 2, y + ph + 26); };
        pc(a, 'You'); pc(b, 'Ada');
        const fade = 1 - ramp(u, LOOP - .4, .4), fly = [];
        for (let n = 0; n < N; n++) { const i = n % NX, j = n / NX | 0, sent = u >= left(n) && !(cut && n >= K), here = sent && u >= left(n) + FLY; x.fillStyle = photo(i, j); x.globalAlpha = sent ? .25 : 1; x.fillRect(a + i * cell, y + j * cell, cell - .8, cell - .8); x.globalAlpha = 1; x.fillStyle = '#ffffff17'; x.fillRect(b + i * cell, y + j * cell, cell - .8, cell - .8); if (here) { got++; x.globalAlpha = fade; x.fillStyle = photo(i, j); x.fillRect(b + i * cell, y + j * cell, cell - .8, cell - .8); x.globalAlpha = 1; } else if (sent) fly.push(n); }
        for (const n of fly) { const i = n % NX, j = n / NX | 0, e = soft(clamp((u - left(n)) / FLY)), X = mix(a + i * cell, b + i * cell, e), Y = y + j * cell + (my - cell / 2 - y - j * cell) * Math.sin(Math.PI * e) * .9, z = Math.max(cell, 7); x.fillStyle = `hsl(${(n * 77 + t * 420 | 0) % 360} 62% 72%)`; x.fillRect(X, Y, z - .8, z - .8); x.fillStyle = '#2a0f45'; for (let g = 0; g < 4; g++) if ((n * 31 + g * 17 + (t * 12 | 0) * 7) % 3) x.fillRect(X + .6 + g % 2 * z / 2, Y + .6 + (g / 2 | 0) * z / 2, z / 2 - 2, z / 2 - 2); }
        const pct = Math.round(got / N * 100); html(say, got >= N ? '<b>Ada has <span>lake-trip.jpg</span><em>it</em>.</b><span> Every block checked.</span>' : cut ? `<b class="bad">Ada dropped off<span> at ${pct}%</span>.</b><span> Trying again…</span>` : u >= BACK && u < BACK + 1.5 ? `<b>Back on.</b><span> Carrying on from ${Math.round(K / N * 100)}%</span>` : `<b>Sending<span> lake-trip.jpg</span></b> · ${pct}%`);
      } });
    S = pen($(el, 'canvas')); say = $(el, '.pk-b p');
    return api;
  }

  /* ================= Glimpse ================= */
  function glimpse(el) {
    const LOOP = 8.2, DRAG = .7, REC = 1.6, STOP = 4.4;
    let S, hint;
    const api = run(el, 'glimpse', 'Glimpse: a box is dragged around part of the screen, it records, and the clip pops out ready to paste',
      `<div class="pk-w"><canvas></canvas><p></p></div>`,
      { start: 3.2, rest: 6.6, draw(t) {
        const u = t % LOOP, base = t - u; S.fit(); const { x, w, h } = S; if (!w) return;
        const area = [w * .09, h * .1, w * .62, h * .7];
        const desk = T => { x.fillStyle = '#4a4390'; x.fillRect(0, 0, w, h); x.fillStyle = '#3c5b8a'; x.beginPath(); x.moveTo(0, h * .66); x.quadraticCurveTo(w * .4, h * .42, w, h * .74); x.lineTo(w, h); x.lineTo(0, h); x.fill();
          const wx = w * .13 + Math.sin(T * .8) * w * .025, wy = h * .15 + Math.cos(T * .8) * h * .02, ww = w * .53, wh = h * .6; x.save(); x.shadowColor = '#0007'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.fillStyle = '#10142a'; x.beginPath(); x.roundRect(wx, wy, ww, wh, 8); x.fill(); x.restore();
          x.fillStyle = '#ffffff20'; x.beginPath(); x.roundRect(wx, wy, ww, 17, [8, 8, 0, 0]); x.fill(); x.fillStyle = '#ffffff90'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(wx + 9 + i * 9, wy + 8.5, 2.6, 0, 7); x.fill(); }
          const cx = wx + ww / 2, cy = wy + 17 + (wh - 17) / 2, m = Math.min(ww, (wh - 17) * 1.5); x.fillStyle = '#ffcf5c'; x.beginPath(); x.arc(cx, cy, m * .065, 0, 7); x.fill();
          [[.2, 2.3, '#7cc7ff', .03], [.31, 1.5, '#ff8d6b', .042], [.42, .95, '#7cf2b0', .055]].forEach(([r, v, col, z], i) => { const R = r * m; x.strokeStyle = '#ffffff2a'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, R, R * .6, 0, 0, 7); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(cx + Math.cos(T * v * 1.4 + i * 2) * R, cy + Math.sin(T * v * 1.4 + i * 2) * R * .6, z * m, 0, 7); x.fill(); }); };
        x.clearRect(0, 0, w, h); desk(t);
        const pull = out(ramp(u, .5, DRAG)), recording = u >= REC && u < STOP, [ax, ay, aw, ah] = area;
        if (u >= .5 && u < STOP) { const bw = Math.max(2, aw * pull), bh = Math.max(2, ah * pull); x.fillStyle = '#0a0b1690'; x.beginPath(); x.rect(0, 0, w, h); x.rect(ax, ay, bw, bh); x.fill('evenodd'); x.strokeStyle = recording ? '#ff4d5e' : '#fff'; x.lineWidth = 2.5; x.strokeRect(ax, ay, bw, bh); x.fillStyle = x.strokeStyle; for (const [px, py] of [[ax, ay], [ax + bw, ay], [ax, ay + bh], [ax + bw, ay + bh]]) x.fillRect(px - 3.5, py - 3.5, 7, 7);
          if (recording) { const ty = Math.min(h - 26, ay + ah + 7); x.fillStyle = '#0a0b16'; x.beginPath(); x.roundRect(ax, ty, 66, 22, 11); x.fill(); x.fillStyle = '#ff4d5e'; x.globalAlpha = .65 + .35 * Math.cos((u - REC) * 4); x.beginPath(); x.arc(ax + 13, ty + 11, 5.5, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '700 13px Atkinson, sans-serif'; x.fillText('0:0' + Math.floor(u - REC), ax + 25, ty + 15.5); } }
        if (u >= STOP) { const p = spring(ramp(u, STOP, .9)) * (1 - soft(ramp(u, LOOP - .35, .35))), cw = w * .66, ch = cw * ah / aw, k = Math.min(1, (h - 46) / ch), W = cw * k, H = ch * k, px = mix(ax, w - W - 12, p), py = mix(ay, h - H - 34, p), s = mix(aw / W, 1, p);
          x.save(); x.translate(px, py); x.scale(s, s); x.globalAlpha = Math.min(1, p * 3); x.shadowColor = '#000a'; x.shadowBlur = 20; x.shadowOffsetY = 8; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-4, -4, W + 8, H + 8, 8); x.fill(); x.shadowColor = '#0000'; x.beginPath(); x.roundRect(0, 0, W, H, 5); x.clip();
          const at = base + REC + ((u - STOP) % (STOP - REC)); x.scale(W / aw, H / ah); x.translate(-ax, -ay); desk(at); x.restore();
          x.globalAlpha = Math.max(0, Math.min(1, p)); x.font = '700 13px Atkinson, sans-serif'; const label = 'Your clip, ready to paste', lw = x.measureText(label).width + 18, lx = Math.max(6, w - lw - 8); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(lx, h - 27, lw, 22, 11); x.fill(); x.fillStyle = '#2d2a52'; x.fillText(label, lx + 9, h - 11.5); x.globalAlpha = 1; }
      } });
    S = pen($(el, 'canvas'));
    return api;
  }

  /* ================= TV Dashboard ================= */
  function tvdashboard(el) {
    const src = el.dataset.img || 'img/s/tv-launch.webp', LOOP = 9;
    /* what the phone presses, and when */
    const PRESS = [[1, 'up'], [1.8, 'up'], [3.2, 'off'], [5.4, 'off'], [6.7, 'mute'], [8.1, 'mute']];
    let card, keys, shot, black, osd, vol, num, tap;
    const api = run(el, 'tvdash', 'TV Dashboard: buttons pressed on a phone change the TV beside it, such as volume, mute and picture off',
      `<div class="pk-set"><div class="pk-tele"><div class="pk-screen"><img src="${src}" alt=""><div class="pk-black">Sound on, picture off</div><div class="pk-osd"><span>Volume</span><i><u></u></i><b></b></div></div></div><div class="pk-fone"><div class="pk-live"><img src="${src}" alt=""></div><span class="pk-key" data-k="down">Vol −</span><span class="pk-key" data-k="up">Vol +</span><span class="pk-key wide" data-k="mute">Mute</span><span class="pk-key wide" data-k="off">Picture off</span><i class="pk-tap"></i></div></div>`,
      { start: 2, rest: 2, draw(t) {
        const u = t % LOOP, pressed = PRESS.filter(p => u >= p[0]);
        const level = 12 + pressed.filter(p => p[1] === 'up').length * 3 - 6 * soft(ramp(u, LOOP - .4, .4)), muted = pressed.filter(p => p[1] === 'mute').length % 2 === 1, off = pressed.filter(p => p[1] === 'off').length % 2 === 1;
        const shownVol = muted ? 0 : level;
        const last = pressed.at(-1), seen = last && u - last[0] < 1.25 && last[1] !== 'off';
        css(osd, { opacity: String(still ? 1 : seen ? Math.min(1, ramp(u, last[0], .15), 1 - ramp(u, last[0] + 1, .25)) || (last[0] === 1.8 ? 1 - ramp(u, 2.8, .25) : 0) : 0) });
        css(vol, { width: clamp(shownVol / 30) * 100 + '%' }); text(num, muted ? 'Muted' : String(Math.round(level)));
        const dim = soft(off ? ramp(u, 3.2, .35) : u >= 5.4 ? 1 - ramp(u, 5.4, .35) : 0); css(black, { opacity: String(dim) });
        css(shot, { transform: `scale(${1.02 + .05 * Math.sin(t * .35)}) translateY(${Math.sin(t * .6) * .8}%)` });
        keys.forEach(k => { const hit = pressed.some(p => p[1] === k.dataset.k && u - p[0] < .3), on = k.dataset.k === 'off' && off || k.dataset.k === 'mute' && muted; css(k, { transform: hit ? 'scale(.9)' : 'none' }); k.classList.toggle('on', hit || on); });
        /* a fingertip travels to the next button */
        const next = PRESS.find(p => p[0] > u - .25) || PRESS[0], prev = PRESS[PRESS.indexOf(next) - 1] || PRESS.at(-1), of = k => keys.find(q => q.dataset.k === k);
        const a = of(prev[1]), b = of(next[1]), m = soft(ramp(u, next[0] - .55, .45));
        const cx = q => q.offsetLeft + q.offsetWidth * (q.classList.contains('wide') ? .86 : .66), cy = q => q.offsetTop + q.offsetHeight * .6;
        css(tap, { left: mix(cx(a), cx(b), m) + 'px', top: mix(cy(a), cy(b), m) + 'px', transform: `translate(-50%,-50%) scale(${1 - .3 * Math.max(0, 1 - Math.abs(u - next[0] - .08) / .16)})`, opacity: still ? '0' : '1' });
      } });
    card = $(el, '.pk-set'); keys = $$(el, '.pk-key'); shot = $(el, '.pk-screen img'); black = $(el, '.pk-black'); osd = $(el, '.pk-osd'); vol = $(el, 'u'); num = $(el, '.pk-osd b'); tap = $(el, '.pk-tap');
    return api;
  }

  window.Peeks = { undertone, headsup, remedy, thermals, nook, atlas, courier, glimpse, tvdashboard };
})();
