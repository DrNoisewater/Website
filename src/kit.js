/* The kit on the Drums page. It behaves like Stagehand: hit any piece (tap, click or its key), or "Play along" with the band from "Discipline" and take over from its drummer.
   The drawing is adapted from Stagehand's own (kitsetup.js), the colours and keys are its kitpieces.js, the sounds are real drums (song/kit.py), and the part is content/drums.json. */
(() => {
  const box = document.getElementById('kit'); if (!box) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PIECES = [['crash', 'Crash', '#ff8f3a', 'A', 'KeyA'], ['hat', 'Hi-hat', '#ffd640', 'S', 'KeyS'], ['snare', 'Snare', '#ff4458', 'D', 'KeyD'], ['tom1', 'Tom 1', '#4a8dff', 'J', 'KeyJ'], ['tom2', 'Tom 2', '#22cfa4', 'K', 'KeyK'],
    ['floor', 'Floor tom', '#8be04a', 'L', 'KeyL'], ['ride', 'Ride', '#ff78b4', ';', 'Semicolon'], ['kick', 'Kick', '#b27bff', 'Space', 'Space']].map(([id, name, hex, key, code]) => ({ id, name, hex, key, code, cym: ['crash', 'hat', 'ride'].includes(id) }));
  const by = Object.fromEntries(PIECES.map(p => [p.id, p]));

  /* ---------- the drawing, seen from the stool ---------- */
  const FLOOR = 592;
  const PLACE = { crash: { cx: 212, cy: 132, rx: 140, ry: 48, tilt: -9, tag: [212, 205], pad: 16 }, hat: { cx: 132, cy: 306, rx: 106, ry: 36, tilt: -5, tag: [132, 376], pad: 16 }, snare: { cx: 304, cy: 416, rx: 112, ry: 56, depth: 58, tag: [304, 504] },
    tom1: { cx: 396, cy: 230, rx: 92, ry: 50, depth: 62, tilt: 7, tag: [396, 318] }, tom2: { cx: 606, cy: 230, rx: 100, ry: 54, depth: 70, tilt: -7, tag: [606, 328] }, floor: { cx: 742, cy: 414, rx: 128, ry: 64, depth: 102, tag: [742, 528] },
    ride: { cx: 858, cy: 222, rx: 134, ry: 50, tilt: 10, tag: [872, 298], pad: 16 }, kick: { cx: 512, cy: 424, r: 122, tag: [512, 512] } };
  const ORDER = ['kick', 'crash', 'ride', 'tom1', 'tom2', 'hat', 'floor', 'snare']; /* back to front */
  const mix = (a, b, t) => { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = v(a), y = v(b); return '#' + x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, '0')).join(''); };
  const oval = (cx, cy, rx, ry, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${more}/>`;
  const line = (d, w, color = 'url(#ks-chrome)') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const paints = p => { const c = p.hex, m = mix(c, '#d9b25a', .55);
    return `<linearGradient id="ks-shell-${p.id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(c, '#000000', .72)}"/><stop offset=".22" stop-color="${mix(c, '#000000', .22)}"/><stop offset=".34" stop-color="${mix(c, '#ffffff', .3)}"/><stop offset=".5" stop-color="${mix(c, '#000000', .18)}"/><stop offset="1" stop-color="${mix(c, '#000000', .76)}"/></linearGradient>
      <radialGradient id="ks-metal-${p.id}" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="${mix(m, '#ffffff', .55)}"/><stop offset=".45" stop-color="${m}"/><stop offset="1" stop-color="${mix(m, '#1a1205', .55)}"/></radialGradient>`; };
  const drum = (p, { cx, cy, rx, ry, depth }) => { const u = cy + depth;
    const lugs = [-.78, -.34, .18, .66].map(t => { const x = cx + rx * t, y = cy + ry * Math.sqrt(1 - t * t), w = 9 * Math.sqrt(1 - t * t * .6); return `<rect x="${x - w / 2}" y="${y + depth * .16}" width="${w}" height="${depth * .6}" rx="3" fill="url(#ks-chrome)" opacity=".9"/>`; }).join('');
    return `${oval(cx, u + ry * .55, rx * 1.05, ry * .8, 'fill="#000" opacity=".4"')}<path d="M${cx - rx} ${cy}V${u}A${rx} ${ry} 0 0 0 ${cx + rx} ${u}V${cy}Z" fill="url(#ks-shell-${p.id})"/>${lugs}${line(`M${cx - rx} ${u}A${rx} ${ry} 0 0 0 ${cx + rx} ${u}`, 8)}
      ${oval(cx, cy, rx + 2, ry + 2, 'fill="url(#ks-chrome)"')}${oval(cx, cy, rx - 7, ry - 5, 'fill="#11151a"')}${oval(cx, cy + 1, rx - 10, ry - 7, 'fill="url(#ks-head)"')}
      <g class="ks-lit">${oval(cx, cy + 1, rx - 9, ry - 6, `fill="${p.hex}" opacity=".88"`)}${oval(cx, cy, rx * .4, ry * .4, 'fill="#fff" opacity=".55"')}${oval(cx, cy, rx + 3, ry + 3, `fill="none" stroke="${p.hex}" stroke-width="6"`)}</g>`; };
  const plate = (p, cx, cy, rx, ry) => `${oval(cx, cy + 5, rx, ry, `fill="${mix(p.hex, '#3a2a08', .72)}"`)}${oval(cx, cy, rx, ry, `fill="url(#ks-metal-${p.id})"`)}${[.86, .72, .6, .47].map(k => oval(cx, cy, rx * k, ry * k, 'fill="none" stroke="#3a2a08" stroke-opacity=".3" stroke-width="1.6"')).join('')}
    <path d="M${cx} ${cy}L${cx - rx * .82} ${cy - ry * .5}A${rx} ${ry} 0 0 1 ${cx - rx * .4} ${cy - ry * .88}Z" fill="#fff" opacity=".2"/>${oval(cx, cy, rx, ry, `fill="none" stroke="${mix(p.hex, '#ffffff', .35)}" stroke-width="2.5"`)}`;
  const bell = (p, cx, cy, rx) => `<path d="M${cx - rx * .2} ${cy - 3}C${cx - rx * .17} ${cy - rx * .16} ${cx + rx * .17} ${cy - rx * .16} ${cx + rx * .2} ${cy - 3}Q${cx} ${cy + rx * .05} ${cx - rx * .2} ${cy - 3}Z" fill="url(#ks-metal-${p.id})" stroke="#3a2a08" stroke-opacity=".4"/><rect x="${cx - 6}" y="${cy - rx * .17}" width="12" height="11" rx="4" fill="url(#ks-chrome)"/>`;
  const shine = (p, cx, cy, rx, ry) => `<g class="ks-lit">${oval(cx, cy, rx, ry, `fill="${p.hex}" opacity=".8"`)}${oval(cx, cy, rx * .5, ry * .5, 'fill="#fff" opacity=".5"')}${oval(cx, cy, rx + 3, ry + 3, `fill="none" stroke="${p.hex}" stroke-width="5"`)}</g>`;
  const cymbal = (p, { cx, cy, rx, ry, tilt }) => `<g transform="rotate(${tilt} ${cx} ${cy})"><g class="ks-move" style="transform-origin:${cx}px ${cy}px">${p.id === 'hat' ? plate(p, cx, cy + 16, rx, ry) : ''}${plate(p, cx, cy, rx, ry)}${shine(p, cx, cy, rx, ry)}${bell(p, cx, cy, rx)}${p.id === 'hat' ? line(`M${cx} ${cy - 22}V${cy - 48}`, 5) : ''}</g></g>`;
  const kick = (p, { cx, cy, r }) => `${oval(cx, cy + r, r * 1.2, 26, 'fill="#000" opacity=".5"')}<g class="ks-move" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="url(#ks-shell-${p.id})"/><circle cx="${cx}" cy="${cy}" r="${r - 16}" fill="url(#ks-head)"/><circle cx="${cx}" cy="${cy}" r="${r - 16}" fill="#0b0d12" opacity=".42"/>
    ${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + .3; return `<circle cx="${cx + Math.cos(a) * (r - 8)}" cy="${cy + Math.sin(a) * (r - 8)}" r="6" fill="url(#ks-chrome)"/>`; }).join('')}
    <g class="ks-lit"><circle cx="${cx}" cy="${cy}" r="${r - 16}" fill="${p.hex}" opacity=".82"/><circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="${p.hex}" stroke-width="8"/></g></g>
    ${line(`M${cx - r * .8} ${cy + r * .66}L${cx - r - 34} ${FLOOR}M${cx + r * .8} ${cy + r * .66}L${cx + r + 34} ${FLOOR}`, 9)}<path d="M${cx - 30} ${FLOOR}L${cx - 17} ${FLOOR - 40}H${cx + 17}L${cx + 30} ${FLOOR}Z" fill="url(#ks-chrome)" opacity=".85"/>${line(`M${cx} ${FLOOR - 40}V${cy + 34}`, 7)}${oval(cx, cy + 30, 21, 18, 'fill="#dfe3e8"')}`;
  const stand = (x, y, foot = x) => `${line(`M${x} ${y}L${foot} ${FLOOR - 34}`, 7)}${line(`M${foot} ${FLOOR - 34}L${foot - 40} ${FLOOR}M${foot} ${FLOOR - 34}L${foot + 40} ${FLOOR}M${foot} ${FLOOR - 34}V${FLOOR - 6}`, 5)}`;
  const tag = p => { const [x, y] = PLACE[p.id].tag, k = p.key.toUpperCase(), cap = k.length * 11 + 18, w = p.name.length * 9.6 + cap + 40;
    return `<g class="ks-tag"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="17" class="ks-tag-bg"/><circle cx="${x - w / 2 + 15}" cy="${y}" r="5" fill="${p.hex}"/><text x="${x - w / 2 + 25}" y="${y + 6}">${p.name}</text><rect x="${x + w / 2 - cap - 5}" y="${y - 12}" width="${cap}" height="24" rx="6" class="ks-cap"/><text x="${x + w / 2 - cap / 2 - 5}" y="${y + 6}" class="ks-key">${k}</text></g>`; };
  const piece = id => { const p = by[id], a = PLACE[id], ring = a.r ? oval(a.cx, a.cy, a.r + 14, a.r + 14) : oval(a.cx, a.cy, a.rx + 14, a.ry + 12);
    const body = id === 'kick' ? kick(p, a) : p.cym ? cymbal(p, a) : `<g class="ks-move">${drum(p, a)}</g>`, area = a.r ? oval(a.cx, a.cy, a.r + 12, a.r + 12) : oval(a.cx, a.cy + (a.depth || 0) / 3, a.rx + 8, a.ry + (a.pad || (a.depth || 0) / 3 + 8));
    return `<g class="ks-piece" data-piece="${id}" tabindex="0" role="button" aria-label="${p.name}, key ${p.key === ';' ? 'semicolon' : p.key}" style="--c:${p.hex}"><g${!p.cym && a.tilt ? ` transform="rotate(${a.tilt} ${a.cx} ${a.cy})"` : ''}>${body}<g class="ks-ring">${ring}</g><g class="ks-cues"></g></g><g fill="transparent" class="ks-area">${area}</g></g>`; };
  const svg = `<svg class="ks-kit" viewBox="18 56 986 556" role="group" aria-label="A drum kit, seen from the stool"><defs>
    <linearGradient id="ks-chrome" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="620" spreadMethod="reflect"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".04" stop-color="#8b949d"/><stop offset=".09" stop-color="#dfe4e9"/><stop offset=".14" stop-color="#5d666f"/><stop offset=".2" stop-color="#c9d0d6"/></linearGradient>
    <radialGradient id="ks-head" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f3f1ea"/><stop offset=".7" stop-color="#c9c8c4"/><stop offset="1" stop-color="#8e9096"/></radialGradient>${PIECES.map(paints).join('')}</defs>
    ${oval(500, 520, 500, 90, 'fill="#3a1c22" opacity=".7"')}${stand(212, 140, 190)}${stand(858, 230, 900)}${stand(132, 320, 120)}${stand(304, 470)}${line('M512 320V250M512 262L420 250M512 262L580 250', 9)}${line(`M640 440L628 ${FLOOR}M848 440L862 ${FLOOR}M742 500V${FLOOR - 4}`, 7)}
    <path d="M92 ${FLOOR}L112 ${FLOOR - 36}H146L160 ${FLOOR}Z" fill="url(#ks-chrome)" opacity=".8"/>${ORDER.map(piece).join('')}<g class="ks-tags" aria-hidden="true">${PIECES.map(tag).join('')}</g></svg>`;

  box.innerHTML = `<div class="ks-top"><button type="button" id="kitplay" class="solo"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d=""/></svg><span></span></button><p id="kitsay" role="status"></p></div>${svg}`;
  const $ = s => box.querySelector(s), play = $('#kitplay'), say = $('#kitsay'), kit = $('.ks-kit');
  const parts = Object.fromEntries(PIECES.map(p => [p.id, $(`[data-piece="${p.id}"]`)]));

  /* ---------- sound ---------- */
  let c, out, drums, buffers = {}, going = false, busy = false, you = false, t0 = 0, last = 0, src = [], next = 0, cue = 0, part = [], stems = null, raw = null, used = -1e9, seen = false, run = 0;
  const KINDS = ['guitar', 'bass', 'vocals', 'piano', 'drums']; /* the drums last: the rest is the band */
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.arrayBuffer(); };
  /* the files are fetched as the kit comes near, and turned into sound at the first touch */
  const fetchHits = () => raw ??= Object.fromEntries(PIECES.flatMap(p => ['soft', 'hard'].map(h => [`${p.id}-${h}`, get(`audio/kit/${p.id}-${h}.mp3`).catch(() => null)])));
  const wake = () => { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = c.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 6; out.attack.value = .003; out.release.value = .12; out.connect(c.destination);
      for (const [k, v] of Object.entries(fetchHits())) buffers[k] = v.then(a => a && c.decodeAudioData(a)).then(b => buffers[k] = b, () => null); }
    if (c.state !== 'running') c.resume?.(); };
  const sound = (id, hard) => { const key = `${id}-${hard ? 'hard' : 'soft'}`, b = buffers[key], asked = performance.now();
    const go = b => { const s = c.createBufferSource(); s.buffer = b; s.connect(out); s.start(); };
    if (b?.then) b.then(x => x && performance.now() - asked < 600 && go(x)); else if (b) go(b); };

  /* ---------- what you see ---------- */
  const flash = (id, soft) => { const g = parts[id], p = by[id]; g.classList.add('hit'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('hit'), 120);
    if (still) return; const m = g.querySelector('.ks-move'), s = soft ? .5 : 1; m.getAnimations().forEach(a => a.cancel());
    if (p.cym) m.animate([0, 7, -5, 3, -1.5, 0].map(d => ({ transform: `rotate(${d * s}deg)` })), { duration: id === 'hat' ? 260 : 800, easing: 'ease-out' });
    else m.animate(id === 'kick' ? [{ transform: 'scale(1)' }, { transform: `scale(${1 + .04 * s})` }, { transform: 'scale(1)' }] : [{ transform: 'none' }, { transform: `translateY(${9 * s}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }); };
  const LEAD = .6; /* short, so quick hits don't pile their rings up */
  /* the ring that closes in on the piece a hit is coming to */
  const coming = (id, wait) => { const g = parts[id], ring = g.querySelector('.ks-ring>ellipse').cloneNode(), a = PLACE[id]; ring.style.transformOrigin = `${a.cx}px ${a.cy}px`; g.querySelector('.ks-cues').append(ring);
    if (still) setTimeout(() => ring.remove(), wait * 1000); else ring.animate([{ transform: 'scale(1.75)', opacity: 0 }, { opacity: .45, offset: .5 }, { transform: 'scale(1)', opacity: 1 }], { duration: wait * 1000, easing: 'linear' }).onfinish = () => ring.remove(); };
  const clearCues = () => box.querySelectorAll('.ks-cues').forEach(q => q.replaceChildren());

  const paint = () => { const t = busy ? 'Loading' : going ? 'Stop' : 'Play along'; play.querySelector('span').textContent = t; play.querySelector('path').setAttribute('d', going ? 'M6 5h12v14H6z' : 'M5 3l16 9-16 9z');
    say.textContent = !going ? (matchMedia('(hover:hover)').matches ? 'Hit anything: click a drum, or use the keys on the labels.' : 'Hit anything. Tap a drum or a cymbal.') : you ? 'You\'re the drummer.' : 'The drummer\'s playing. Hit anything to take over.'; box.classList.toggle('you', going && you); };
  /* the song's own drummer steps aside, or comes back */
  const hand = mine => { you = mine; const g = drums.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(mine ? 0 : 1, t + (mine ? .03 : .4));
    if (mine) { cue = next; } else clearCues(); paint(); };
  const tellOthers = () => window.dispatchEvent(new CustomEvent('nw-sound', { detail: box }));
  const hit = (id, hard = true) => { used = performance.now(); wake(); tellOthers(); sound(id, hard); flash(id, !hard); if (going) { last = c.currentTime; if (!you) hand(true); } };

  const stop = () => { run++; busy = false; if (going) { going = false; src.forEach(s => { s.onended = null; try { s.stop(); } catch { } }); src = []; } you = false; clearCues(); paint(); };
  const tick = mine => { if (!going || mine !== run) return; const now = c.currentTime - t0;
    if (you && c.currentTime - last > 6) hand(false);
    while (next < part.length && part[next][0] <= now) { const [t, id, v] = part[next++]; if (!you && now - t < .15) flash(id, v < .6); }
    if (you) while (cue < part.length && part[cue][0] <= now + LEAD) { const [t, id] = part[cue++]; if (t - now > .1) coming(id, t - now); }
    requestAnimationFrame(() => tick(mine)); };
  const start = async () => { wake(); tellOthers(); busy = true; paint(); const mine = ++run;
    try { stems ??= Promise.all([...KINDS.map(async k => c.decodeAudioData(await get(`audio/stem-${k}.mp3`))), fetch('drums.json').then(r => r.json())]); var got = await stems; } catch { stems = null; if (mine !== run) return; busy = false; paint(); say.textContent = 'The song could not load. Check your connection and try again.'; return; }
    if (mine !== run) return; busy = false; part = got[KINDS.length]; next = cue = 0; you = false; going = true; t0 = c.currentTime + .08; drums = c.createGain(); drums.connect(out);
    src = KINDS.map((k, i) => { const s = c.createBufferSource(), g = c.createGain(); g.gain.value = .9; s.buffer = got[i]; s.connect(g); g.connect(k === 'drums' ? drums : out); s.start(t0); return s; }); src[0].onended = () => stop(); paint(); tick(mine); };

  /* ---------- hands ---------- */
  /* the middle of a piece is a hard hit, its edge a soft one */
  const hardness = (g, e) => { const r = g.querySelector('.ks-area>ellipse').getBoundingClientRect(); return Math.hypot((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5) < .34; };
  kit.addEventListener('pointerdown', e => { const g = e.target.closest('.ks-piece'); if (!g || e.button) return; e.preventDefault(); hit(g.dataset.piece, hardness(g, e)); });
  /* a finger on a drum plays it and doesn't drag the page; phones only allow sound once the finger lifts */
  kit.addEventListener('touchstart', e => { if (e.target.closest('.ks-piece')) e.preventDefault(); }, { passive: false });
  for (const k of ['pointerup', 'touchend']) kit.addEventListener(k, () => { if (c && c.state !== 'running') c.resume?.(); });
  play.addEventListener('click', e => { used = performance.now(); if (e.detail) play.blur(); going || busy ? stop() : start(); });
  addEventListener('keydown', e => { if (!seen || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,#menu') || document.getElementById('menu')?.hidden === false) return;
    const on = e.target.closest?.('.ks-piece'), p = on && (e.code === 'Enter' || e.code === 'Space') ? by[on.dataset.piece] : PIECES.find(x => x.code === e.code); if (!p) return;
    if (e.code === 'Space' && !on) { /* Space stays the page's own unless the kit is being played */
      if (!going && performance.now() - used > 12000) return; if (e.target.closest?.('a,button')?.matches(':focus-visible')) return; }
    e.preventDefault(); if (!e.repeat) hit(p.id); });
  addEventListener('nw-sound', e => { if (e.detail !== box && (going || busy)) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (going || busy)) stop(); });
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .35; if (!seen && (going || busy)) stop(); if (!seen) used = -1e9; }, { threshold: [0, .35, .6] }).observe(kit);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fetchHits(); } }, { rootMargin: '900px' }).observe(box);
  paint();
})();
