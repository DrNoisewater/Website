/* The front page's stage: which app is up depends on how far you have scrolled. Each one's film is fetched just before its turn and only runs while it shows. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], show = $('#show'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin = $('.pin', show), acts = $$('.run', show), beads = $('.beads', show), phone = matchMedia('(max-aspect-ratio:1/1)'); let at = -1, near = false, seen = false;
  show.style.setProperty('--n', acts.length);
  acts.forEach((a, k) => { const s = document.createElement('i'); s.className = 'stop'; s.style.setProperty('--k', k); show.append(s); });
  beads.innerHTML = acts.map(a => `<button type="button" aria-label="${a.dataset.n}"><span>${a.dataset.n}</span></button>`).join('');

  /* the tab on a film: what it shows right now, from data-cues="[[second, name, size], ...]" */
  $$('.cap', show).forEach(c => { const v = $('video:last-of-type', c.parentNode), cues = JSON.parse(c.dataset.cues); let k = -1;
    const set = () => { let n = 0; cues.forEach((q, i) => { if (q[0] <= v.currentTime + .15) n = i; }); if (n === k) return; k = n; c.replaceChildren(); c.classList.remove('new'); void c.offsetWidth; c.classList.add('new');
      const b = document.createElement('b'); b.textContent = cues[n][1]; c.append(b); if (cues[n][2]) { const s = document.createElement('span'); s.textContent = cues[n][2]; c.append(s); } };
    set(); v.addEventListener('timeupdate', set); });

  /* the small live scenes: made once, just before you get to them */
  const peek = el => el._p ??= window.Peeks?.[el.dataset.peek]?.(el, el.closest('.run,.tv') ? undefined : 'small') || { play() { }, rest() { } };

  const fetchFilm = v => { if (v.src) return; const s = phone.matches; v.poster = (s && v.dataset.still) || v.dataset.poster; if (still) return; v.src = (s && v.dataset.small) || v.dataset.src; v.preload = 'auto'; };
  const run = (a, go) => { $$('video', a).forEach(v => { if (go) { fetchFilm(v); if (!still) v.play().catch(() => { }); } else if (v.src) v.pause(); }); $$('.peek', a).forEach(p => go ? peek(p).play() : p._p?.rest()); };
  const place = () => { const r = show.getBoundingClientRect(), H = pin.offsetHeight; return { top: r.top + scrollY, step: (show.offsetHeight - H) / (acts.length - 1), seen: r.top < innerHeight * .8 && r.bottom > innerHeight * .25, near: r.top < innerHeight * 2 }; };
  /* One push, one app: however hard you flick, a swipe, a push on the wheel or a key moves exactly one app on. `aim` is the app that is up; scrolling left over from a push is put back to it. */
  const last = acts.length - 1, now = () => performance.now(), go = (top, how = 'instant') => scrollTo({ top, behavior: still ? 'instant' : how });
  const inside = p => scrollY > p.top - 2 && scrollY < p.top + last * p.step + 2;
  let aim = 0, was = null, hold = 0, going = 0, felt = -1e4, stepped = -1e4;
  const settle = p => { const y = scrollY - p.top, t = now();
    if (!inside(p)) { was = false; return aim = y < 0 ? 0 : last; }
    if (was === false && t - felt < 3000) { aim = y < last * p.step / 2 ? 0 : last; hold = t + 300; stepped = t; } /* just scrolled in: stop at the first one you meet */
    was = true; if (t < going) return aim;
    if (t > hold) return aim = Math.max(0, Math.min(last, Math.round(y / p.step)));
    if (Math.abs(y - aim * p.step) > 2) { hold = t + 200; go(p.top + aim * p.step); }
    return aim; };
  const to = k => { const p = place(), far = !inside(p); aim = k; hold = now() + 300; if (far) going = now() + 700; go(p.top + k * p.step, far ? 'smooth' : 'instant'); look(); };
  const leave = d => { const p = place(); going = now() + 700; hold = 0; go(d < 0 ? Math.max(0, p.top - innerHeight) : p.top + show.offsetHeight, 'smooth'); };
  const turn = d => { const p = place(), k = aim + d; if (now() < going) return;
    if (!inside(p)) { const above = scrollY < p.top; return above === d > 0 ? to(above ? 0 : last) : leave(d); }
    k < 0 || k > last ? leave(d) : to(k); };

  const look = () => { const p = place(), i = settle(p);
    if (i !== at) { const was = acts[at]; at = i; acts.forEach((a, k) => { a.classList.toggle('up', k <= i); a.classList.toggle('on', k === i); }); if (was) setTimeout(() => { if (acts[at] !== was) run(was, false); }, 850);
      const s = getComputedStyle(acts[i]); show.style.background = s.backgroundColor; beads.style.color = s.color; beads.style.setProperty('--low', $('.slab', acts[i]).offsetHeight + 'px'); $$('button', beads).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); near = false; seen && run(acts[i], true); }
    if (p.seen !== seen) { seen = p.seen; run(acts[at], seen); }
    if (p.near && !near) { near = true; [acts[at], acts[at + 1]].forEach(a => { if (!a) return; $$('video', a).forEach(fetchFilm); $$('.peek', a).forEach(peek); }); } };
  let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; look(); }); } };
  addEventListener('scroll', ask, { passive: true });
  let size = [innerWidth, pin.offsetHeight].join(); addEventListener('resize', () => { const s = [innerWidth, pin.offsetHeight].join(); if (s !== size && was) { const p = place(); hold = now() + 300; go(p.top + aim * p.step); } size = s; ask(); });
  beads.addEventListener('click', e => { const b = e.target.closest('button'); if (b) to($$('button', beads).indexOf(b)); });
  ['touchmove', 'touchend', 'wheel'].forEach(n => addEventListener(n, e => { felt = e.timeStamp; }, { passive: true }));

  /* a finger: the stage does its own turning, home.css keeps the browser from scrolling here */
  const zoomed = () => visualViewport?.scale > 1.02; let x0 = 0, y0 = null, swiped = -1e4;
  pin.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches.length > 1 || zoomed() ? null : e.touches[0].clientY; }, { passive: true });
  pin.addEventListener('touchmove', e => { if (e.touches.length > 1 || zoomed()) { y0 = null; return; } if (e.cancelable) e.preventDefault(); if (y0 === null) return;
    const x = Math.abs(e.touches[0].clientX - x0), y = e.touches[0].clientY - y0; if (Math.abs(y) > 28 && Math.abs(y) > x) { y0 = null; swiped = now(); turn(y < 0 ? 1 : -1); } }, { passive: false });
  pin.addEventListener('click', e => { if (now() - swiped < 500) { e.preventDefault(); e.stopPropagation(); } }, true);
  visualViewport?.addEventListener('resize', () => { pin.style.touchAction = zoomed() ? 'auto' : ''; });

  /* a wheel or a trackpad: after you let go, a trackpad keeps sending smaller and smaller pushes, and those don't count */
  let before = 0, usual = 0, sum = 0, fresh = false;
  pin.addEventListener('wheel', e => { const t = e.timeStamp; if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || t >= going && !inside(place())) return; if (e.cancelable) e.preventDefault();
    const d = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1), quiet = t - felt > 160, harder = d > usual * 1.6 && d > 20, notch = d === before && d >= 80;
    if (quiet || (harder || notch) && t - stepped > 400) { if (!fresh) sum = 0; fresh = true; } if (fresh) sum += Math.sign(e.deltaY) * d;
    usual = quiet ? d : usual * .6 + d * .4; before = d; hold = Math.max(hold, t + 200);
    if (fresh && t - stepped > 450 && Math.abs(sum) >= 24) { const way = Math.sign(sum); fresh = false; sum = 0; stepped = t; turn(way); } }, { passive: false });

  /* the keys that scroll */
  let pressed = -1e4; addEventListener('keydown', e => { const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]; if (!d) return; felt = now();
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,#menu') || e.key === ' ' && e.target.closest?.('a,button') || !inside(place())) return;
    e.preventDefault(); if (e.repeat && now() - pressed < 450) return; pressed = now(); turn(d); });
  look(); requestAnimationFrame(() => requestAnimationFrame(() => pin.classList.add('live')));

  const bits = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? peek(e.target).play() : e.target._p?.rest()), { rootMargin: '10% 0px' });
  $$('#bench .peek').forEach(b => bits.observe(b)); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); $$('#bench .peek').forEach(peek); } }, { rootMargin: '900px' }).observe($('#bench'));
})();
