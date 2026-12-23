// The four pictures under "what you do". Called from shoot.cjs.
module.exports = async ({ game, save, grab, OUT }) => {
  // frames a puzzle, or the run of it at a given second
  const shoot = ([id, sec, az, pad]) => {
    __cw.play(id); const l = __cw.game.l, st = __cw.st;
    for (const [k, [x, y, r]] of Object.entries(l.sol || {})) { const kit = l.kit.find(q => q.id === k), q = __cw.putPiece({ ...kit, r: r ?? kit.r }, 0, 0); q.x = x; q.y = y; __cw.settle(q); }
    for (const [a, b] of l.solw || []) __cw.mach.wires.push({ a, b, k: 'wire', mine: 1 }); __cw.rebuild();
    const B = [...__cw.views.values()].map(v => v.box()).reduce((a, c) => a.union(c));
    const f = st.fit(B, pad, { t: 30, b: 30, l: 30, r: 30 });
    if (sec) { __cw.run(); __cw.pb.cam = 'free'; const R = st.render; st.render = () => {}; for (let t = 0; t < sec; t += 1 / 24) __cw.runFrame(1 / 24); st.render = R; }
    Object.assign(st.g, f, { az, po: 0.12, z: 1 }); Object.assign(st.c, st.g); st.eye = null; st.place(true);
  };
  const which = process.env.ONLY ? process.env.ONLY.split(',') : ['campaign', 'daily', 'endless', 'sandbox'];
  const env = k => process.env[k.toUpperCase()] ? JSON.parse(process.env[k.toUpperCase()]) : null;
  if (which.includes('campaign')) await clean('rube-campaign', [shoot, env('campaign') || ['car', 0, 0.14, 1.04]]);
  if (which.includes('daily')) await clean('rube-daily', [shoot, env('daily') || ['d2026-12-23', 0, -0.14, 1.04]]);
  if (which.includes('endless')) await clean('rube-endless', [shoot, env('endless') || ['e40', 0, 0.16, 1.04]]);
  async function clean(name, [fn, arg]) {
    const { b, p } = await game(1600, 1100);
    await p.evaluate(fn, arg);
    save(name + '.jpg', await p.evaluate(grab => { __cw.st.render(); return eval(grab); }, grab)); await b.close(); console.log(name);
  }
  if (which.includes('sandbox')) {
    // the whole game window: parts on the left, white dots showing where the balls will go
    const { b, p } = await game(1200, 825, 4 / 3, true);
    await p.evaluate(async () => { const { EXAMPLES } = await import('./js/machines.js'); __cw.open(EXAMPLES[3].make(), null); __cw.hold(null); });
    await p.waitForTimeout(20000);
    await p.screenshot({ path: OUT + '/rube-sandbox.jpg', type: 'jpeg', quality: 92, timeout: 120000 }); await b.close(); console.log('rube-sandbox');
  }
};
