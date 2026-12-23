/* The front page's stage: which app is up depends on how far you have scrolled. Each one's film is fetched just before its turn and only runs while it shows. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], show = $('#show'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin = $('.pin', show), acts = $$('.run', show), beads = $('.beads', show), phone = matchMedia('(max-width:760px)'); let at = -1, near = false, seen = false;
  show.style.setProperty('--n', acts.length);
  beads.innerHTML = acts.map(a => `<button type="button" aria-label="${a.dataset.n}"><span>${a.dataset.n}</span></button>`).join('');

  /* the small live scenes: made once, just before you get to them */
  const peek = el => el._p ??= window.Peeks?.[el.dataset.peek]?.(el, el.closest('.run') ? undefined : 'small') || { play() { }, rest() { } };

  const fetchFilm = v => { if (v.src) return; const s = phone.matches; v.poster = (s && v.dataset.still) || v.dataset.poster; if (still) return; v.src = (s && v.dataset.small) || v.dataset.src; v.preload = 'auto'; };
  const run = (a, go) => { $$('video', a).forEach(v => { if (go) { fetchFilm(v); if (!still) v.play().catch(() => { }); } else if (v.src) v.pause(); }); $$('.peek', a).forEach(p => go ? peek(p).play() : p._p?.rest()); };
  const place = () => { const r = show.getBoundingClientRect(), H = pin.offsetHeight; return { top: r.top + scrollY, step: (show.offsetHeight - H) / (acts.length - 1), seen: r.top < innerHeight * .8 && r.bottom > innerHeight * .25, near: r.top < innerHeight * 2 }; };
  const look = () => { const p = place(), i = Math.max(0, Math.min(acts.length - 1, Math.round((scrollY - p.top) / p.step)));
    if (i !== at) { const was = acts[at]; at = i; acts.forEach((a, k) => { a.classList.toggle('up', k <= i); a.classList.toggle('on', k === i); }); if (was) setTimeout(() => { if (acts[at] !== was) run(was, false); }, 850);
      const s = getComputedStyle(acts[i]); show.style.background = s.backgroundColor; beads.style.color = s.color; beads.style.setProperty('--low', $('.slab', acts[i]).offsetHeight + 'px'); $$('button', beads).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); near = false; seen && run(acts[i], true); }
    if (p.seen !== seen) { seen = p.seen; run(acts[at], seen); }
    if (p.near && !near) { near = true; [acts[at], acts[at + 1]].forEach(a => { if (!a) return; $$('video', a).forEach(fetchFilm); $$('.peek', a).forEach(peek); }); } };
  let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; look(); }); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  beads.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = $$('button', beads).indexOf(b), p = place(); scrollTo({ top: p.top + i * p.step, behavior: still || Math.abs(i - at) > 1 ? 'instant' : 'smooth' }); });
  look(); requestAnimationFrame(() => requestAnimationFrame(() => pin.classList.add('live')));

  const bits = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? peek(e.target).play() : e.target._p?.rest()), { rootMargin: '10% 0px' });
  $$('#bench .peek').forEach(b => bits.observe(b)); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); $$('#bench .peek').forEach(peek); } }, { rootMargin: '900px' }).observe($('#bench'));
})();
