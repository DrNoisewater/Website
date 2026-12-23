window.pourAt = (cx, cy, r, f) => { const a = f / 9; act = { hit: at(cx + r * Math.cos(a), cy + r * Math.sin(a)), prev: act?.prev }; };
// a small heap is already there when the film starts, sand still falling
for (let i = 0; i < 90; i++) { pourAt(.5, .5, .03, i); run(1, false); }
window.press = (k, x, y) => { endTool(); setGroup(TOOLS.find(g => g.o.some(o => o[0] === k)).k); setTool(k); startTool({ hit: at(x, y) }); };
window.act_ = f => {
  const t = f / 24;
  look(-1.32 + .022 * t, .58, 1.12);
  if (f < 80) pourAt(.5, .5, .03, f + 90);
  if (f === 80) endTool();
  if (f === 92) press('castle', .5, .52);
  if (f === 118) press('tower', .24, .42);
  if (f === 130) press('tower', .76, .62);
  if (f === 164) press('meteor', .5, .52);
};
