/* The controls. One rule: round things are for pressing and moving, square things are what you're looking at.
   Every control is a small accelerator: press it and a bead of light runs round its rim. Looks are in ctl.css. */
window.Ctl = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* the arrow is a particle and its track */
  const DRAW = { go: '<circle cx="5" cy="16" r="2.3"/><path d="M11 16h15M18.500 8.500 26 16l-7.500 7.500"/>', get: '<path d="M16 5v14.500M9 13l7 7 7-7M6.500 26.500h19"/>', play: '<path class="solid" d="M11 6.500 25 16 11 25.500Z"/>', out: '<path d="M9.500 22.500 22.500 9.500M12 9h11v11"/>', code: '<path d="M11 9l-7 7 7 7M21 9l7 7-7 7"/>' };
  const ic = n => `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${DRAW[n]}</svg>`, twin = n => ic(n) + ic(n);
  const face = '<svg class="rim" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38"/><circle class="arc" cx="40" cy="40" r="38" pathLength="1"/></svg><i>' + twin('go') + '</i>';
  const orb = (dir, label) => `<button type="button" class="orb" data-dir="${dir}" aria-label="${label}">${face}</button>`;

  /* links that look like buttons get the right icon in a disc of their own */
  const kind = a => { const h = a.getAttribute('href'); return h[0] === '#' ? (h === '#top' ? 'up' : 'down') : h === 'index.html' ? 'left' : /^[\w-]+\.html/.test(h) ? 'right' : /releases/.test(h) ? 'get' : /github\.io/.test(h) ? 'play' : /github\.com\/[^/]+\/./.test(h) ? 'code' : 'out'; };
  const dress = root => { root.querySelectorAll('a.orb:empty').forEach(a => { a.innerHTML = face; }); root.querySelectorAll('#menu .disc:empty, .next .disc:empty, .slab .disc:empty, .door .disc:empty').forEach(d => { d.innerHTML = twin('go'); }); root.querySelectorAll('.go a, #found a, .tools h4 a').forEach(a => { const k = kind(a), old = a.querySelector('.disc'); if (old) old.remove(); const d = el('i', 'disc', twin(/up|down|left|right/.test(k) ? 'go' : k)); d.dataset.dir = k; a.append(d); }); };

  /* the bead: once round the rim for every press */
  const lap = b => { if (still || !b) return; b.classList.remove('lap'); void b.offsetWidth; b.classList.add('lap'); clearTimeout(b._lap); b._lap = setTimeout(() => b.classList.remove('lap'), 900); };
  const ROUND = '.orb, .go a, #found a, #found button, #mixplay, .playit, #open, #dock .here, .solo, .rm-btn, .rm-home, .ways button, #menu a, .next, .slab>a, .in-it a, .tools h4 a, .tools .tap';
  addEventListener('pointerdown', e => lap(e.target.closest?.(ROUND)), { passive: true });
  addEventListener('click', e => { if (!e.detail) lap(e.target.closest?.(ROUND)); });
  addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('.orb, .go a, #found a, .tools h4 a, #open, .next, .slab>a'); if (b && !b.contains(e.relatedTarget)) lap(b); }, { passive: true });

  /* a row of choices: one plate slides to whichever is picked */
  const rail = (box, attr) => { const track = el('i', 'track'), plate = el('i', 'puck'); track.setAttribute('aria-hidden', 'true'); plate.setAttribute('aria-hidden', 'true'); box.classList.add('rail'); box.prepend(track, plate); let had = false;
    const opts = () => [...box.children].filter(x => x.tagName !== 'I'), put = () => { const all = opts(), b = all.find(x => (x.getAttribute(attr) || 'false') !== 'false'); if (!all.length) return; const a = all[0], z = all[all.length - 1]; track.style.left = a.offsetLeft - 5 + 'px'; track.style.width = z.offsetLeft + z.offsetWidth - a.offsetLeft + 10 + 'px';
        plate.style.opacity = b ? 1 : 0; if (!b) { had = false; return; } if (!had) plate.style.transition = 'none'; plate.style.width = b.offsetWidth + 'px'; plate.style.transform = `translateX(${b.offsetLeft}px)`; if (!had) { void plate.offsetWidth; plate.style.transition = ''; had = true; } };
    const edge = () => { const m = box.scrollWidth - box.clientWidth; box.style.setProperty('--l', box.scrollLeft > 6 ? '44px' : '0px'); box.style.setProperty('--r', m - box.scrollLeft > 6 ? '44px' : '0px'); };
    new MutationObserver(put).observe(box, { subtree: true, attributes: true, attributeFilter: [attr] }); new ResizeObserver(() => { had = false; put(); edge(); }).observe(box); box.addEventListener('scroll', edge, { passive: true }); document.fonts?.ready.then(() => { had = false; put(); edge(); }); put(); edge(); };

  /* something that slides sideways gets a beam: a stop for every picture, a bead that shows where you are, and two arrows */
  const beam = (ul, what = 'picture', count = true) => { const li = [...ul.children], n = li.length, nav = el('div', 'nav');
    nav.innerHTML = `${count ? `<span class="count" aria-hidden="true"><b>1</b>of ${n}</span>` : ''}<div class="beam" aria-hidden="true"><u></u>${count ? li.map((_, i) => `<b style="left:${i / (n - 1) * 100}%"></b>`).join('') : ''}<s></s><i></i></div>${orb('left', 'Previous ' + what)}${orb('right', 'Next ' + what)}`; ul.after(nav);
    nav.classList.toggle('many', n > 6); const line = nav.querySelector('.beam'), bead = nav.querySelector('.beam i'), tail = nav.querySelector('.beam s'), done = nav.querySelector('.beam u'), num = nav.querySelector('.count b'), [prev, next] = nav.querySelectorAll('.orb'), stops = line.querySelectorAll('b');
    const max = () => Math.max(1, ul.scrollWidth - ul.clientWidth), pos = () => li.map(x => Math.min(x.offsetLeft - li[0].offsetLeft, max()));
    const at = () => { const s = ul.scrollLeft, p = pos(), m = max(); if (m < 5) return 0; if (s >= m - 3) return n - 1; if (!count) return s / m * (n - 1); let i = 0; while (i < n - 2 && s >= p[i + 1]) i++; return p[i + 1] > p[i] ? i + clamp((s - p[i]) / (p[i + 1] - p[i])) : i; };
    let x = 0, t = 0, run = false;
    const draw = () => { const goal = at() / (n - 1), v = goal - x; x += still ? v : v * .3; t += still ? x - t : (x - t) * .1; const w = line.clientWidth, a = Math.min(x, t), stretch = 1 + Math.min(1.6, Math.abs(v) * 9);
      bead.style.transform = `translateX(${x * w}px) scale(${stretch},${1 / Math.sqrt(stretch)})`; tail.style.transform = `translateX(${a * w}px) scaleX(${Math.abs(x - t) * w})`; tail.style.setProperty('--turn', x >= t ? 1 : -1); done.style.transform = `scaleX(${x})`; stops.forEach((b, i) => b.classList.toggle('on', x >= i / (n - 1) - .02));
      nav.classList.toggle('idle', max() < 5); const i = Math.round(at()); if (num && num.textContent !== String(i + 1)) num.textContent = i + 1; next.style.setProperty('--arc', x);
      if (Math.abs(goal - x) + Math.abs(x - t) > .0008) requestAnimationFrame(draw); else run = false; };
    const wake = () => { if (!run) { run = true; requestAnimationFrame(draw); } };
    const to = left => ul.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
    const step = d => { const p = pos(), s = ul.scrollLeft, m = max(), w = count ? 0 : ul.clientWidth * .75; if (d > 0 ? s > m - 4 : s < 4) return to(d > 0 ? 0 : m);
      if (d > 0) to(w ? Math.min(m, Math.max(...p.filter(v => v <= s + w))) : p.find(v => v > s + 6) ?? m); else to(w ? p.find(v => v >= s - w) ?? 0 : Math.max(0, ...p.filter(v => v < s - 6))); };
    prev.onclick = () => step(-1); next.onclick = () => step(1); ul.addEventListener('scroll', wake, { passive: true }); ul.addEventListener('load', wake, true); new ResizeObserver(wake).observe(ul);
    const scrub = e => { const r = line.getBoundingClientRect(), f = clamp((e.clientX - r.left) / r.width), q = f * (n - 1), p = pos(); if (!count) { ul.scrollLeft = f * max(); return; } const i = Math.min(n - 2, Math.floor(q)); ul.scrollLeft = p[i] + (p[i + 1] - p[i]) * (q - i); };
    line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); ul.style.scrollSnapType = 'none'; line.classList.add('held'); scrub(e); });
    line.addEventListener('pointermove', e => { if (line.hasPointerCapture(e.pointerId)) scrub(e); });
    line.addEventListener('lostpointercapture', () => { line.classList.remove('held'); if (count) to(pos()[Math.round(at())]); setTimeout(() => { ul.style.scrollSnapType = ''; }, 450); });
    if (!still) new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); setTimeout(() => lap(next), 250); } }, { threshold: .9 }).observe(next); wake(); return nav; };

  return { orb, ic, twin, dress, lap, rail, beam, still };
})();
