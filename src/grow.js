/* Going from page to page: the coloured card you tapped swells up into the next page's stage, and shrinks back on the way home.
   This has to run before the page is first drawn, so it sits in the head. Browsers that can't do it just change pages. */
(() => {
  const here = u => new URL(u, location.href).pathname.replace(/index\.html$/, ''), seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const card = url => [...document.querySelectorAll('a[data-grow]')].find(a => here(a.href) === here(url) && seen(a));
  const name = (el, n) => { if (el) el.style.viewTransitionName = n; }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  addEventListener('pageswap', e => { if (!e.viewTransition || !e.activation) return; if (still) return e.viewTransition.skipTransition();
    const c = card(e.activation.entry.url), floor = document.querySelector('.floor'), up = floor && seen(floor); try { sessionStorage.setItem('nw-grow', c ? 'in' : up ? 'out' : ''); } catch { }
    if (c) name(c, 'floor'); else if (up) name(floor, 'floor'); });
  addEventListener('pagereveal', e => { if (!e.viewTransition) return; let how = ''; try { how = sessionStorage.getItem('nw-grow'); } catch { } const from = window.navigation?.activation?.from?.url, floor = document.querySelector('.floor'), words = document.querySelector('.stage');
    const c = how === 'out' && from ? card(from) : null, set = how === 'in' && floor ? [[floor, 'floor'], [words, 'words']] : c ? [[c, 'floor']] : []; set.forEach(([el, n]) => name(el, n));
    const clear = () => set.forEach(([el]) => name(el, '')); e.viewTransition.finished.then(clear, clear); });
})();
