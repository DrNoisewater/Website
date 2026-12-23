/* The January 2026 sand toy, running in the page. A line for line port of SandSim.cs from the Unity app:
   the same materials, colors, weights, movement, heat, fire, acid, lava and growth, and the same round brush.
   Only the box is smaller (160 by 160 instead of 256 by 256) so it stays smooth on a phone. y = 0 is the floor. */
/* waits for the controls, which the page loads after this file */
addEventListener('DOMContentLoaded', () => {
  const box = document.querySelector('#old'); if (!box) return;
  const cv = box.querySelector('canvas'), C = window.Ctl, still = C.still;
  const W = 160, H = 160, N = W * H, AMB = 20, SMOKE_LIFE = 180, STEPS = 4, BRUSH = 4;
  const EMPTY = 0, STONE = 1, WOOD = 2, SAND = 10, ASH = 11, WATER = 20, OIL = 21, ACID = 22, LAVA = 23, STEAM = 30, SMOKE = 31, FIRE = 32, PLANT = 40;
  const SOLID = 0, POWDER = 1, LIQUID = 2, GAS = 3, SPECIAL = 4, ORGANIC = 5;

  const P = [];
  const prop = (t, state, density, viscosity, color, o) => { P[t] = { state, density, viscosity, color, flammable: false, fuel: 0, ignite: 0, cool: 1, boil: 0, vapor: 0, condense: 0, into: 0, solidify: 0, solid: 0, ...o }; };
  prop(EMPTY, SOLID, 0, 0, [0, 0, 0]);
  prop(STONE, SOLID, 240, 255, [130, 130, 130]);
  prop(WOOD, SOLID, 140, 255, [120, 80, 40], { flammable: true, fuel: 28, ignite: 180 });
  prop(SAND, POWDER, 160, 180, [220, 200, 120]);
  prop(ASH, POWDER, 80, 160, [90, 90, 90]);
  prop(WATER, LIQUID, 120, 30, [80, 140, 220], { boil: 100, vapor: STEAM, condense: 70, into: WATER });
  prop(OIL, LIQUID, 90, 60, [70, 70, 20], { flammable: true, fuel: 22, ignite: 160 });
  prop(ACID, LIQUID, 115, 40, [90, 220, 90]);
  prop(LAVA, LIQUID, 200, 120, [240, 90, 20], { solidify: 220, solid: STONE });
  prop(STEAM, GAS, 20, 0, [170, 170, 170], { condense: 70, into: WATER });
  prop(SMOKE, GAS, 25, 0, [60, 60, 60]);
  prop(FIRE, SPECIAL, 5, 0, [255, 160, 40], { fuel: 18 });
  prop(PLANT, ORGANIC, 130, 255, [40, 200, 60], { flammable: true, fuel: 20, ignite: 170 });

  const cells = new Uint8Array(N), temp = new Int16Array(N), life = new Uint8Array(N), stamp = new Int32Array(N);
  let now = 1, phase = 0;
  const rnd = Math.random, dirOf = () => rnd() < .5 ? -1 : 1, inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  const done = i => stamp[i] === now, mark = i => { stamp[i] = now; };
  const set = (i, t, tm, lf) => { cells[i] = t; temp[i] = tm; life[i] = lf; };
  const clear = () => { cells.fill(0); life.fill(0); temp.fill(AMB); stamp.fill(0); now = 1; phase = 0; };

  const paint = (gx, gy, type, r = BRUSH) => {
    for (let y = Math.max(0, gy - r); y <= Math.min(H - 1, gy + r); y++) for (let x = Math.max(0, gx - r); x <= Math.min(W - 1, gx + r); x++) {
      if ((x - gx) ** 2 + (y - gy) ** 2 > r * r) continue;
      const i = x + y * W;
      if (type === LAVA) set(i, type, 600, 0); else if (type === FIRE) set(i, type, 450, 20); else if (type === STEAM) set(i, type, 110, 0); else if (type === SMOKE) set(i, type, 80, SMOKE_LIFE); else set(i, type, AMB, 0);
    }
  };

  const swap = (a, b) => { const c = cells[a], t = temp[a], l = life[a]; set(a, cells[b], temp[b], life[b]); set(b, c, t, l); mark(a); mark(b); return true; };
  const intoEmpty = (x, y, tx, ty) => { if (!inside(tx, ty)) return false; const a = x + y * W, b = tx + ty * W; if (done(a) || done(b) || cells[b]) return false; set(b, cells[a], temp[a], life[a]); set(a, EMPTY, AMB, 0); mark(a); mark(b); return true; };
  /* heavier sinks */
  const sink = (x, y, tx, ty, p) => { if (!inside(tx, ty)) return false; const a = x + y * W, b = tx + ty * W; if (done(a) || done(b)) return false; const t = cells[b]; if (!t) return swap(a, b); const d = P[t]; return d.state !== SOLID && p.density > d.density && swap(a, b); };
  /* lighter rises */
  const rise = (x, y, tx, ty, p) => { if (!inside(tx, ty)) return false; const a = x + y * W, b = tx + ty * W; if (done(a) || done(b)) return false; const t = cells[b]; if (!t) return swap(a, b); const d = P[t]; return d.state !== SOLID && d.state !== POWDER && p.density < d.density && swap(a, b); };
  const gasSide = (x, y, tx, ty, p) => { if (!inside(tx, ty)) return false; const a = x + y * W, b = tx + ty * W; if (done(a) || done(b)) return false; const t = cells[b]; if (!t) return swap(a, b); const d = P[t]; return d.state === GAS && p.density < d.density && swap(a, b); };

  const powder = (x, y, p) => {
    if (y < 1 || sink(x, y, x, y - 1, p)) return;
    const d = dirOf(); if (sink(x, y, x + d, y - 1, p) || sink(x, y, x - d, y - 1, p)) return;
    if (rnd() < .15) intoEmpty(x, y, x + d, y) || intoEmpty(x, y, x - d, y);
  };

  const score = (tx, y, p) => {
    if (tx < 0 || tx >= W) return -1e9; const i = tx + y * W; if (done(i)) return -1e9; const t = cells[i];
    if (t && !(P[t].state !== SOLID && p.density > P[t].density)) return -1e9;
    const supported = y === 0 || cells[i - W] !== EMPTY; let drop = 0;
    for (let yy = y - 1; yy >= 0 && drop < 4; yy--) { if (cells[tx + yy * W]) break; drop++; }
    return drop * 6 + (drop === 0 && supported ? 3 : 0) + (t ? 0 : 1);
  };
  const liquid = (x, y, p) => {
    if (y > 0) { if (sink(x, y, x, y - 1, p)) return; const d = dirOf(); if (sink(x, y, x + d, y - 1, p) || sink(x, y, x - d, y - 1, p)) return; }
    const chance = Math.min(1, .18 + (1 - p.viscosity / 255) * .65) * .8;
    if (rnd() > chance) return;
    const d = dirOf(), a = x + d, b = x - d; let as = score(a, y, p), bs = score(b, y, p); const aOk = as > -1e9, bOk = bs > -1e9;
    if (!aOk && !bOk) return;
    as += (rnd() * 2) | 0; bs += (rnd() * 2) | 0;
    if (aOk && (!bOk || as >= bs)) { if (sink(x, y, a, y, p)) return; if (bOk) sink(x, y, b, y, p); return; }
    if (bOk) { if (sink(x, y, b, y, p)) return; if (aOk) sink(x, y, a, y, p); }
  };

  const gas = (x, y, t, p) => {
    if (y + 1 >= H) return;
    const d = dirOf(), meander = (t === SMOKE ? .28 : .18) * .8, a = x + y * W, up = a + W;
    const blocked = done(a) || done(up) || (cells[up] !== EMPTY && (P[cells[up]].state === SOLID || P[cells[up]].state === POWDER || p.density >= P[cells[up]].density));
    if (!blocked && rnd() < meander && (gasSide(x, y, x + d, y, p) || gasSide(x, y, x - d, y, p))) return;
    if (rise(x, y, x, y + 1, p) || rise(x, y, x + d, y + 1, p) || rise(x, y, x - d, y + 1, p)) return;
    if (gasSide(x, y, x + d, y, p) || gasSide(x, y, x - d, y, p)) return;
    if (rnd() < .03 && y > 0) intoEmpty(x, y, x + d, y - 1) || intoEmpty(x, y, x - d, y - 1);
  };

  const heatAt = (x, y, h) => { if (!inside(x, y)) return; const i = x + y * W; if (cells[i]) temp[i] = Math.min(900, temp[i] + (h >> 1)); };
  const emitHeat = (x, y, h) => { const i = x + y * W; temp[i] = Math.min(900, temp[i] + h); heatAt(x + 1, y, h); heatAt(x - 1, y, h); heatAt(x, y + 1, h); heatAt(x, y - 1, h); };
  const is = (x, y, t) => inside(x, y) && cells[x + y * W] === t;
  const touches = (x, y, t) => is(x + 1, y, t) || is(x - 1, y, t) || is(x, y + 1, t) || is(x, y - 1, t);

  const ignite = (x, y) => {
    if (!inside(x, y)) return; const i = x + y * W, t = cells[i]; if (!t) return; const p = P[t]; if (!p.flammable) return;
    temp[i] = Math.min(900, temp[i] + 25);
    if (temp[i] >= p.ignite && rnd() < .25) { set(i, FIRE, Math.max(temp[i], 350), p.fuel || 18); mark(i); }
  };
  const flame = (x, y, tx, ty) => {
    if (!inside(tx, ty)) return false; const a = x + y * W, b = tx + ty * W; if (done(a) || done(b)) return false;
    const d = cells[b]; if (d !== EMPTY && d !== SMOKE && d !== STEAM) return false;
    set(b, FIRE, Math.max(temp[a], 300), life[a]); set(a, SMOKE, Math.max(temp[a], 90), SMOKE_LIFE); mark(a); mark(b); return true;
  };
  const fire = (x, y) => {
    const i = x + y * W; if (!life[i]) life[i] = 18; else life[i]--;
    emitHeat(x, y, 35);
    ignite(x + 1, y); ignite(x - 1, y); ignite(x, y + 1); ignite(x, y - 1);
    const d = dirOf(); if (y + 1 < H && (flame(x, y, x, y + 1) || flame(x, y, x + d, y + 1) || flame(x, y, x - d, y + 1))) return;
    if (!life[i]) { set(i, SMOKE, Math.max(temp[i], 80), SMOKE_LIFE); mark(i); }
  };
  const plant = (x, y) => {
    if (rnd() > .02 || !touches(x, y, WATER) || y + 1 >= H) return;
    const u = x + (y + 1) * W; if (cells[u]) return; set(u, PLANT, AMB, 0); mark(u);
  };

  const corrode = i => {
    const x = i % W, y = (i / W) | 0, r = (rnd() * 4) | 0;
    for (let k = 0; k < 4; k++) {
      const d = (r + k) & 3, nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (!inside(nx, ny)) continue; const n = nx + ny * W, t = cells[n]; if (t === EMPTY || t === ACID) continue;
      let eat = t === PLANT || t === WOOD ? 45 : t === SAND || t === ASH ? 20 : t === STONE ? 6 : 10;
      if (temp[i] > 60) eat = Math.min(80, eat + 10);
      if (((rnd() * 100) | 0) < eat) { set(n, EMPTY, AMB, 0); if (rnd() < .1 && ny + 1 < H && !cells[n + W]) set(n + W, SMOKE, 70, SMOKE_LIFE); }
      break;
    }
  };
  const boilAway = (x, y) => { if (!is(x, y, WATER)) return; const i = x + y * W; set(i, STEAM, Math.max(temp[i], 120), 0); };

  /* heat and cooling: what boils, condenses, sets, catches fire or gets eaten */
  const thermal = () => {
    for (let i = 0; i < N; i++) {
      const t = cells[i];
      if (!t) { if (temp[i] > AMB) temp[i]--; else if (temp[i] < AMB) temp[i]++; continue; }
      const p = P[t]; let c = temp[i];
      if (c > AMB) c = Math.max(AMB, c - p.cool); else if (c < AMB) c++;
      temp[i] = c;
      if (p.boil && c >= p.boil) { cells[i] = p.vapor; life[i] = 0; continue; }
      if (p.condense && p.state === GAS && c <= p.condense) { cells[i] = p.into; life[i] = 0; continue; }
      if (p.solidify && p.state === LIQUID && c <= p.solidify) { cells[i] = p.solid; life[i] = 0; continue; }
      if (p.flammable && c >= p.ignite && rnd() < .1) { set(i, FIRE, Math.max(c, 350), p.fuel || 18); continue; }
      if (t === ACID && rnd() < .2) corrode(i);
      if (t === LAVA) { const x = i % W, y = (i / W) | 0; emitHeat(x, y, 25); if (touches(x, y, WATER)) { boilAway(x + 1, y); boilAway(x - 1, y); boilAway(x, y + 1); boilAway(x, y - 1); temp[i] = Math.max(AMB, temp[i] - 30); } }
    }
  };

  const update = (x, y) => { const i = x + y * W, t = cells[i]; if (!t || done(i)) return; const p = P[t];
    if (p.state === ORGANIC) plant(x, y); else if (p.state === POWDER) powder(x, y, p); else if (p.state === LIQUID) liquid(x, y, p); };
  const updateAir = (x, y) => { const i = x + y * W, t = cells[i]; if (!t || done(i)) return; const p = P[t];
    if (p.state === GAS) {
      if (t === SMOKE) { if (!life[i]) life[i] = SMOKE_LIFE; if (!--life[i]) { set(i, EMPTY, AMB, 0); mark(i); return; } }
      gas(x, y, t, p);
    } else if (t === FIRE) fire(x, y);
  };
  const step = () => {
    now++;
    for (let y = 0; y < H; y++) { if (rnd() < .5) for (let x = 0; x < W; x++) update(x, y); else for (let x = W - 1; x >= 0; x--) update(x, y); }
    for (let y = H - 1; y >= 0; y--) { if (rnd() < .5) for (let x = 0; x < W; x++) updateAir(x, y); else for (let x = W - 1; x >= 0; x--) updateAir(x, y); }
    if (++phase >= 3) { phase = 0; thermal(); }
  };

  /* ---------- the little scene it opens with ---------- */
  const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x + y * W, t, AMB, 0); };
  let age = 0;
  const scene = () => {
    clear(); age = 0;
    fill(0, 0, W - 1, 3, STONE);
    fill(4, 4, 7, 34, STONE); fill(58, 4, 61, 28, STONE); fill(8, 4, 57, 22, WATER); fill(8, 4, 57, 6, SAND);
    for (const [x, h] of [[13, 9], [14, 14], [21, 7], [45, 12], [46, 8], [52, 10]]) fill(x, 7, x, 7 + h, PLANT);
    /* a log cabin on the right */
    fill(108, 4, 113, 40, WOOD); fill(142, 4, 147, 40, WOOD); fill(104, 41, 151, 46, WOOD); fill(114, 4, 141, 7, WOOD);
    for (let k = 0; k < 16; k++) fill(108 + k, 47 + k, 147 - k, 47 + k, k % 5 === 4 ? STONE : WOOD);
    for (let y = 0; y < 22; y++) fill(66 + y, 4 + y, 100 - y, 4 + y, SAND);
    fill(16, 96, 52, 99, STONE);
    for (let i = 0; i < 90; i++) tick();
    paint(122, 11, FIRE, 4);
    for (let i = 0; i < 14; i++) tick();
  };
  /* sand keeps trickling and water keeps dripping until somebody takes over */
  const tick = () => {
    if (!mine) { age++; if (age < 900) { paint(82 + Math.round(3 * Math.sin(age / 30)), H - 6, SAND, 2); if (age % 2 === 0) paint(34, H - 24, WATER, 1); } }
    for (let k = 0; k < STEPS; k++) step();
  };

  /* ---------- on the page ---------- */
  const x = cv.getContext('2d'), img = x.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  const color = new Uint32Array(41); P.forEach((p, t) => { const [r, g, b] = p.color; color[t] = (255 << 24 | b << 16 | g << 8 | r) >>> 0; });
  cv.width = W; cv.height = H;
  const draw = () => { for (let y = 0; y < H; y++) { const from = y * W, to = (H - 1 - y) * W; for (let i = 0; i < W; i++) px[to + i] = color[cells[from + i]]; } x.putImageData(img, 0, 0); };

  let mine = false, type = SAND, hold = null, on = false, raf = 0, last = 0, acc = 0, awake = 0;
  const loop = t => {
    raf = 0; if (!on || document.hidden) return;
    acc = Math.min(3, acc + Math.min(.1, (t - last) / 1000) * 60); last = t;
    const began = performance.now();
    for (; acc >= 1; acc--) { if (hold) paint(hold[0], hold[1], type); tick(); if (performance.now() - began > 14) { acc = 0; break; } }
    if (!mine && !still && age > 2400) scene();
    draw();
    if (still && !hold && --awake < 0) return;
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const at = e => { const r = cv.getBoundingClientRect(), c = v => Math.max(0, Math.min(W - 1, v | 0)); return [c((e.clientX - r.left) / r.width * W), c((1 - (e.clientY - r.top) / r.height) * H)]; };
  cv.addEventListener('pointerdown', e => { if (e.button) return; mine = true; hold = at(e); awake = 600; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); paint(hold[0], hold[1], type); draw(); wake(); });
  cv.addEventListener('pointermove', e => { if (hold) hold = at(e); });
  for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(v, () => { hold = null; });
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') hold = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  const picks = [...box.querySelectorAll('.picks button')];
  box.querySelectorAll('.picks > div').forEach(row => C.rail(row, 'aria-pressed'));
  picks.forEach(b => b.addEventListener('click', () => { type = +b.dataset.t; picks.forEach(o => o.setAttribute('aria-pressed', o === b)); }));
  box.querySelector('.clear').addEventListener('click', e => { mine = true; clear(); draw(); C.lap(e.currentTarget); });

  scene(); draw();
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !still) wake(); if (!on) { cancelAnimationFrame(raf); raf = 0; } }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !still) wake(); });
  window.OldSand = { paint, step, clear, cells };
});
