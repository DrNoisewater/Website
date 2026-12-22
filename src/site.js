{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, GH = `https://github.com/${window.OWNER}/`, G = window.Grains, T = window.ELEMENTS, tint = window.TINT, C = window.Ctl;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* ---------- the apps with a stage of their own: name, symbol, colour, two track colours, glow ---------- */
  const APPS = [
    ['stagehand', 'Stagehand', 'Sh', '#ff7a45', 'Learn to play and sing', '#ffe9c4', '#2a0f05', 0],
    ['deepfield', 'Deepfield', 'Df', '#8fb4ff', 'Fly through the known universe', '#8fb4ff', '#ffe3b0', .7],
    ['gamenight', 'Game Night', 'Gn', '#4fc08d', `${window.GAMECOUNT} party games on the TV`, '#ffe9b8', '#f1b94a', 0],
    ['pizzasim', 'Pizza SIM', 'Pz', '#ff6a55', 'Run a pizza shop', '#ffd257', '#fff1d6', 0],
    ['uptime', 'Uptime', 'Up', '#8b8cff', 'From a closet to a data center', '#6ff0c2', '#a9b4ff', .4],
    ['magnitude', 'Magnitude', 'Mg', '#f4c95d', 'The size of everything', '#d63a25', '#1d4db0', 0],
    ['undertone', 'Undertone', 'Ut', '#f09a5c', 'Talk, and it types', '#f09a5c', '#c47bff', .5],
    ['fengshui', 'FengShui', 'Fg', '#e7d9c3', 'Try layouts before you move a thing', '#a63c22', '#4d6b4f', 0]];
  const PLACES = [...APPS, ['tools', 'Tools', '8', '#1fc98a', 'Eight small tools for PC and home'], ['first', 'First projects', '1', '#f4f3ee', 'Eight classics from the early days'], ['table', 'All projects', String(T.length), '#f2b928', 'Everything, in the order it was made']];
  $$('[data-el]').forEach(b => { const i = T.findIndex(e => e.s === b.dataset.el); b.innerHTML = `<small>${i + 1}</small>${b.dataset.el}`; b.setAttribute('aria-hidden', 'true'); });

  /* ---------- top bar ---------- */
  $('#apps').innerHTML = APPS.map(p => `<a href="#${p[0]}" style="--c:${p[3]}"><b>${p[2]}</b><span>${p[1]}</span></a>`).join('');
  const nav = $('#bar nav'), menu = $('#menu'), opener = $('#open');
  nav.innerHTML = PLACES.filter(p => p[0] !== 'first').map(p => `<a href="#${p[0]}">${p[1]}</a>`).join('');
  menu.innerHTML = PLACES.map((p, i) => `<a href="#${p[0]}" style="--c:${p[3]};--i:${i}"><b aria-hidden="true">${p[2]}</b><span><strong>${p[1]}</strong><span>${p[4]}</span></span><i class="disc">${C.twin('go')}</i></a>`).join('');
  C.rail(nav, 'aria-current'); C.dress(document); $$('.rx i').forEach(i => { if (i.textContent === '→') i.innerHTML = C.ic('go'); });
  const toggle = open => { menu.hidden = !open; opener.setAttribute('aria-expanded', open); $('span', opener).textContent = open ? 'Close' : 'Menu'; root.style.overflow = open ? 'hidden' : ''; where(true); };
  opener.onclick = () => toggle(menu.hidden); menu.onclick = e => { if (e.target.closest('a')) toggle(false); }; addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); opener.focus(); } });

  /* ---------- where you are: the bead along the top bar, the plate on the names, and the dock on phones ---------- */
  const dock = $('#dock'), STOPS = [['top', 'The top', 'Nw', '#f2b928'], ...PLACES];
  dock.innerHTML = C.orb('up', 'Previous app') + '<button type="button" class="here" aria-label="Open the menu"><b class="sq"></b><b class="nm"></b><i class="way"><i></i></i></button>' + C.orb('down', 'Next app');
  const [dUp, dDown] = $$('.orb', dock), dName = $('.nm', dock), dWay = $('.way i', dock), dSq = $('.sq', dock), pathLine = $('#path s'), pathBead = $('#path i'); let spot = -1, px = 0, pRun = false;
  const slide = () => { const goal = Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)), v = goal - px; px += still ? v : v * .16; const s = 1 + Math.min(9, Math.abs(v) * 26); pathLine.style.transform = `scaleX(${px})`; pathBead.style.transform = `translateX(${px * root.clientWidth}px) scaleX(${s})`; if (Math.abs(goal - px) > .0004) requestAnimationFrame(slide); else pRun = false; };
  function where(force) { const H = innerHeight, tops = STOPS.map(p => $('#' + p[0]).getBoundingClientRect().top); let i = 0; tops.forEach((t, k) => { if (t < H * .5) i = k; });
    if (!pRun) { pRun = true; requestAnimationFrame(slide); }
    const end = (tops[i + 1] ?? $('#end').getBoundingClientRect().top) - H * .5, len = end - (tops[i] - H * .5), way = Math.max(0, Math.min(1, 1 - end / len)); dWay.style.transform = `scaleX(${way})`; dDown.style.setProperty('--arc', way); 
    if (i !== spot) { const p = STOPS[i], was = spot; spot = i; $$('a', nav).forEach(a => a.hash === '#' + p[0] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $$('a', menu).forEach(a => a.toggleAttribute('data-here', a.hash === '#' + p[0]));
      dock.style.setProperty('--c', p[3]); nav.style.setProperty('--c', p[3]); dSq.textContent = p[2]; dName.innerHTML = `<span>${p[1]}</span>`; dName.className = 'nm ' + (i > was ? 'up' : 'dn'); }
    /* the dock stays out of the way at the very top, over the table (which has its own card there) and while the menu is open */
    dock.classList.toggle('away', !menu.hidden || (i === 0 && scrollY < H * .35) || i === STOPS.length - 1); }
  addEventListener('scroll', () => where(), { passive: true }); addEventListener('resize', () => where()); 
  dUp.onclick = () => { const el = $('#' + STOPS[spot][0]), inside = el.getBoundingClientRect().top < -innerHeight * .3; jump(STOPS[Math.max(0, spot - (inside ? 0 : 1))][0]); }; dDown.onclick = () => jump(STOPS[Math.min(STOPS.length - 1, spot + 1)][0]); $('.here', dock).onclick = () => toggle(true);

  /* ---------- links inside the page land exactly on the thing, and light it up ---------- */
  const land = (el, how) => { const r = el.getBoundingClientRect(), H = innerHeight, card = !el.matches('section, footer'), top = r.top + scrollY - (card ? Math.max(76, 60 + (H - 60 - r.height) / 2) : el.id === 'top' ? 0 : 60); scrollTo({ top: Math.max(0, top), behavior: how }); return top; };
  const jump = id => { const el = document.getElementById(id); if (!el) return false; const far = Math.abs(el.getBoundingClientRect().top) > innerHeight * 3; let mine = true; const stop = () => { mine = false; }; for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, stop, { once: true, passive: true });
    land(el, far || still ? 'instant' : 'smooth'); if (far) for (const t of [120, 400, 900]) setTimeout(() => mine && land(el, 'instant'), t);
    if (!el.matches('section, footer')) { el.classList.remove('spot'); void el.offsetWidth; el.classList.add('spot'); setTimeout(() => el.classList.remove('spot'), 3200); } history.replaceState(null, '', '#' + id); return true; };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && !e.metaKey && !e.ctrlKey && jump(a.hash.slice(1))) { e.preventDefault(); if (!menu.hidden) toggle(false); } });

  where();

  /* ---------- pictures: all of them are the real apps running ---------- */
  const dim = n => window.SIZES[n] ? ` width="${window.SIZES[n][0]}" height="${window.SIZES[n][1]}"` : '';
  const pic = (src, alt) => `<img${dim(src)} src="img/s/${src}.webp" loading="lazy" alt="${esc(alt)}">`;
  for (const [id, list] of Object.entries(window.REELS)) { const ul = $(`#${id} ul`); if (!ul) continue;
    ul.innerHTML = list.map(([src, cap]) => `<li><figure>${pic(src, cap)}<figcaption>${esc(cap)}</figcaption></figure></li>`).join('');
    C.beam(ul); }
  /* feature cards: side by side on a big screen, a row to swipe on a phone */
  $$('.feats').forEach(ul => { ul.innerHTML = window.FEATURES[ul.dataset.f].map(([src, head, text, w]) => `<li style="--w:${w}"><figure>${pic(src, head)}</figure><h4>${esc(head)}</h4><p>${esc(text)}</p></li>`).join(''); C.beam(ul, 'feature'); });
  $$('.switch').forEach(box => { const list = window.SWITCH[box.dataset.s] || [], two = list.some(x => x.phone); let at = 0;
    box.innerHTML = `<div class="tabs" role="tablist">${list.map((x, i) => `<button type="button" role="tab" data-i="${i}">${esc(x.tab)}</button>`).join('')}</div><figure><div class="duo${two ? '' : ' one'}"><div class="mat" data-src="img/s/${list[0].picture}.webp"><img${dim(list[0].picture)} alt=""></div>${two ? `<div class="ph"><img${dim(list[0].phone)} alt=""></div>` : ''}</div><figcaption></figcaption></figure>`;
    const [a, b] = $$('.duo img', box), cap = $('figcaption', box), paint = () => { const x = list[at]; a.src = `img/s/${x.picture}.webp`; a.alt = `${x.tab}, on the big screen`; if (b) { b.src = `img/s/${x.phone}.webp`; b.alt = `${x.tab}, on a phone`; } cap.textContent = x.caption; $$('[role=tab]', box).forEach((t, i) => t.setAttribute('aria-selected', i === at)); };
    box.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (!t || +t.dataset.i === at) return; at = +t.dataset.i; paint(); t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); });
    paint(); C.rail($('.tabs', box), 'aria-selected');
    /* on a phone you can also swipe the picture */
    let sx = null, sy; const fig = $('figure', box); fig.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    fig.addEventListener('touchend', e => { if (sx === null) return; const t = e.changedTouches[0], dx = t.clientX - sx; sx = null; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(t.clientY - sy) * 1.6) return; $$('[role=tab]', box)[(at + (dx < 0 ? 1 : -1) + list.length) % list.length].click(); }, { passive: true }); });
  $('#games').innerHTML = window.GAMES.map(g => `<div><h4>${esc(g.name)}<span>${g.list.length}</span></h4><ul>${g.list.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('');

  /* ---------- silent films play only while you can see them ---------- */
  const films = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !still) { v.preload = 'auto'; v.play().catch(() => { v.controls = true; }); } else v.pause(); if (still) v.controls = true; }), { rootMargin: '10% 0px' });
  $$('video.loop').forEach(v => films.observe(v));

  /* ---------- one song, three ways: three films of the same song, kept on the same second ---------- */
  /* a film with sound: one button, one line of words, and tabs if there's more than one way to see it */
  const player = (box, words, way) => { const film = $('.film', box), vids = Object.fromEntries($$('video', box).map(v => [v.dataset.v, v])); let on = false;
    film.insertAdjacentHTML('beforeend', '<button type="button" class="playit"><span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d=""/></svg><em style="font-style:normal"></em></span></button>'); film.insertAdjacentHTML('afterend', '<div class="line"><i></i></div><p class="say"></p>');
    const play = $('.playit', box), label = $('em', play), line = $('.line i', box), say = $('.say', box);
    const icon = d => { $('path', play).setAttribute('d', d); };
    const paint = () => { $$('[role=tab]', box).forEach(t => { const y = t.dataset.v === way; t.setAttribute('aria-selected', y); const m = $('small', t); if (m) m.textContent = y ? (on ? 'Playing now' : 'Selected') : 'Tap to switch'; }); for (const [k, v] of Object.entries(vids)) v.classList.toggle('on', k === way); say.textContent = words[way]; box.classList.toggle('on', on); label.textContent = on ? 'Pause' : 'Play with sound'; icon(on ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 3l16 9-16 9z'); play.setAttribute('aria-label', on ? 'Pause the song' : 'Play the song'); };
    /* some hosts can't jump inside a film, so there the whole file is fetched first */
    const meta = v => v.readyState ? Promise.resolve() : new Promise(z => { v.addEventListener('loadedmetadata', z, { once: true }); v.addEventListener('error', z, { once: true }); v.preload = 'auto'; v.load(); });
    const seek = async (v, t) => { await meta(v); if (t > .2 && !(v.seekable.length && v.seekable.end(v.seekable.length - 1) > t) && !v.src.startsWith('blob:')) { try { const b = await (await fetch(v.src)).blob(); v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); await meta(v); } catch { } } try { v.currentTime = Math.min(t, (v.duration || 99) - .1); } catch { } };
    addEventListener('nw-sound', e => { if (e.detail !== box && on) { on = false; vids[way].pause(); paint(); } });
    const start = async () => { on = true; paint(); window.dispatchEvent(new CustomEvent('nw-sound', { detail: box })); if (!box.dataset.told) { box.dataset.told = 1; box.classList.add('tell'); setTimeout(() => box.classList.remove('tell'), 5000); } for (const v of Object.values(vids)) if (v !== vids[way] && v.preload !== 'auto') { v.preload = 'auto'; v.load(); } /* inside the tap, so phones allow their sound later */ vids[way].preload = 'auto'; try { await vids[way].play(); } catch { if (vids[way].paused) { on = false; paint(); } } };
    play.onclick = () => { reveal(film); if (on) { on = false; vids[way].pause(); paint(); } else start(); };
    box.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (!t || t.dataset.v === way) return; const old = vids[way], v = vids[way = t.dataset.v], at = old.currentTime;
old.pause(); paint(); seek(v, at).then(() => { if (v !== vids[way]) return; if (on) start(); }); });
    for (const v of Object.values(vids)) { v.addEventListener('ended', () => { if (v !== vids[way]) return; on = false; v.currentTime = 0; paint(); }); v.addEventListener('timeupdate', () => { if (v === vids[way]) line.style.transform = `scaleX(${v.currentTime / (v.duration || 1)})`; }); }
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) { on = false; vids[way].pause(); paint(); } }).observe(box); paint(); };
  player($('#song'), window.SONG, 'guitar'); player($('#vr'), window.SONG, 'vr'); player($('#levels'), window.SONG, 'medium'); C.rail($('#levels .sets'), 'aria-selected');

  /* ---------- the pedal wall ---------- */
  const pedals = ['quack', 'gremlin', 'blorp', 'haunt', 'invader', 'croak', 'caterwaul', 'saturn', 'confetti', 'phoenix', 'fossil', 'bifrost', 'charmer', 'eventhorizon', 'gobble', 'kitsune', 'boing', 'glitchcraft', 'slug', 'raijin', 'blender', 'olympus', 'howlback', 'icarus', 'parasite', 'selene', 'fenrir', 'anansi', 'carousel', 'nothing'];
  $('#wall').innerHTML = pedals.map(p => { const n = p === 'eventhorizon' ? 'Event Horizon' : p[0].toUpperCase() + p.slice(1); return `<li><button type="button" data-p="${p}" aria-label="Stomp ${n}"><img src="img/lab/${p}.webp" alt="${n} pedal" loading="lazy"></button></li>`; }).join('');
  C.beam($('#wall'), 'pedals', false);
  /* a real guitar lick, sent through a different kind of effect for each pedal */
  let ac, lick; const pluck = async i => { const p = pedals[i]; if (p === 'nothing') return; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); try { lick ||= await ac.decodeAudioData(await (await fetch('audio/lick.mp3')).arrayBuffer()); } catch { return; }
    const n = ac.currentTime, s = ac.createBufferSource(), v = ac.createGain(), osc = (hz, to, amt) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.value = amt; o.connect(g); g.connect(to); o.start(n); o.stop(n + 3); }; s.buffer = lick; v.gain.value = .8; let e = s; const add = x => { e.connect(x); e = x; return x; }, kind = i % 6;
    if (kind === 0) { const f = add(ac.createBiquadFilter()); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(350, n); for (let k = 0; k < 6; k++) { f.frequency.linearRampToValueAtTime(2300, n + .13 + k * .27); f.frequency.linearRampToValueAtTime(380, n + .27 + k * .27); } v.gain.value = 1.6; }
    else if (kind === 1) { const r = add(ac.createGain()); r.gain.value = .15; osc(92 + i * 9, r.gain, .85); }
    else if (kind === 2) { s.playbackRate.value = .5; const f = add(ac.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 1500; }
    else if (kind === 3) { const d = ac.createDelay(1), g = ac.createGain(); d.delayTime.value = .19; g.gain.value = .55; s.connect(d); d.connect(g); g.connect(d); g.connect(v); }
    else if (kind === 4) { const r = add(ac.createGain()); r.gain.value = .5; osc(9, r.gain, .5); s.detune && osc(5.5, s.detune, 70); }
    else { s.playbackRate.value = 2; const t = ac.createBufferSource(), g = ac.createGain(); t.buffer = lick; g.gain.value = .6; t.connect(g); g.connect(v); t.start(n); }
    e.connect(v); v.connect(ac.destination); s.start(n); };
  $('#wall').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 130); pluck(pedals.indexOf(b.dataset.p)); });

  /* ---------- particles: objects on stages, then pictures landing pixel by pixel ---------- */
  const specs = $$('.spec').map(el => { const a = APPS.find(x => x[0] === el.closest('section').id); return { el, id: el.dataset.g, o: { ca: rgb(a[5]), cb: rgb(a[6]), glow: a[7] } }; });
  const ring = $('#ring'), hero = { el: ring, id: 'lab', o: { ca: [1, .82, .36], cb: [.95, .97, 1], glow: .6 } };
  const boom = ([x, y]) => { const f = $('#flash'), [px, py] = G.toPx([x, y]); f.style.transform = `translate(${px}px,${py}px)`; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
  let intro = false, making = null;
  const reveal = m => { if (!m) return; m.classList.remove('wait'); m.dataset.done = 1; if (making === m) making = null; };
  const over = y => { $('#grains').style.zIndex = y ? 3 : ''; };
  /* build a picture out of particles, then let the real one take over */
  function build(m) { if (!G || still || intro) return reveal(m); if (making && making !== m) reveal(making); making = m; m.classList.add('wait'); over(true); const id = 'screen:' + m.dataset.src, a = APPS.find(x => x[0] === m.closest('section').id);
    G.show(id, m, { again: true, ca: rgb(a[5]), cb: rgb(a[3]), glow: 0, done() { if (making !== m) return; reveal(m); setTimeout(() => { if (G.current?.el === m) { G.hide(); setTimeout(() => { G.drop(id); if (!making) over(false); }, 400); } ask(); }, 380); } });
    clearTimeout(m._t); m._t = setTimeout(() => reveal(m), 3200); }
  const mats = $$('.mat[data-src]').filter(m => !m.closest('#fengshui'));
  const pick = () => { const H = innerHeight; let best = null, bv = 0;
    if (!G || intro) return;
    for (const s of [hero, ...specs]) { const r = s.el.getBoundingClientRect(), v = Math.max(0, Math.min(H, r.bottom) - Math.max(60, r.top)) / Math.min(r.height, H - 60); if (v > bv) { bv = v; best = s; } if (r.top < H * 2 && r.bottom > -H) G.load(s.id).catch(() => { }); }
    if (!still) for (const m of mats) { if (m.dataset.done) continue; const r = m.getBoundingClientRect(); if (r.bottom < 0) { reveal(m); continue; }
      if (r.top > H * .96 && r.top < H * 1.5) { m.classList.add('wait'); G.load('screen:' + m.dataset.src).catch(() => reveal(m)); }
      else if (r.top < H && Math.min(H, r.bottom) - Math.max(0, r.top) > Math.min(r.height, H) * .34 && making !== m && !(best && bv > .6)) return m.classList.contains('wait') ? build(m) : reveal(m); }
    if (making) { const r = making.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) return; reveal(making); }
    over(false); if (best && bv > .4) { if (best === hero) { const h = lab.now; G.show(h ? h.id : 'lab', ring, h ? h.o : hero.o); } else G.show(best.id, best.el, best.o); }
    else if (bv < .12 && G.current && !G.kind(G.current.id).startsWith('screen')) G.hide(); };
  let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; pick(); }); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  /* tap an object to smash it, drag to turn it */
  if (G) for (const s of [...specs, hero]) { const el = s.el; if (s !== hero) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `Smash the ${el.dataset.n}`); el.title = 'Tap to smash, drag to turn'; }
    let x = null, moved = 0, v = 0; const again = () => { if (!still && !G.busy) { const c = G.current; if (c && c.el === el && s !== hero) G.show(s.id, el, { ...s.o, again: true, pace: 'tap' }); } };
    el.addEventListener('pointerdown', e => { x = e.clientX; moved = 0; v = 0; G.st.held = true; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; moved += Math.abs(d); v = d; G.turn(d * .011); });
    const up = e => { if (x === null) return; x = null; G.st.held = false; if (moved > 6) G.fling(v * .35); else if (e.type === 'pointerup') again(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); again(); } }); }

  /* ---------- the collider: a toy, never the only way to see something ---------- */
  const lab = { now: null };
  { const btn = $('#smash'), ready = $('#ready'), card = $('#found'), top = $('#top'), own = { Sh: 'skull', Df: 'galaxy', Gn: 'dice', Pz: 'pizza', Up: 'racks', Mg: 'orbital', Ut: 'voice', Fg: 'room' }; let bag = [];
    const draw = () => { if (!bag.length) { bag = T.map(e => [Math.random() - (own[e.s] ? .35 : 0), e]).sort((a, b) => b[0] - a[0]).map(x => x[1]); if (!draw.once) { draw.once = 1; bag.push(bag.splice(bag.findIndex(e => e.s === 'Sh'), 1)[0]); } } return bag.pop(); };
    const tell = e => { card.style.setProperty('--c', tint[e.c]); $('.tile', card).innerHTML = `<small>${T.indexOf(e) + 1}</small>${esc(e.s)}`; $('strong', card).textContent = e.n; const a = $('a', card); a.href = e.a ? '#' + e.a : e.u || GH + e.r; a.textContent = e.a ? 'See it' : 'Open it'; C.dress(card); ready.hidden = true; card.hidden = false; top.classList.remove('boom'); };
    let e = null, state = 'idle', level = 0, held = false, target;
    const smash = () => { state = 'boom'; held = false; top.classList.add('boom'); btn.style.setProperty('--c', 0); const c = rgb(tint[target.c]), o = { ca: c, cb: [1, .9, .62], glow: .55, pace: 'crash', org: () => G.front(ring), boom, done() { state = 'done'; if (lab.now) delete lab.now.o.org; } }; lab.now = { id: e, o };
      G.show(e, ring, o); setTimeout(() => G.charge(0), 250); setTimeout(() => tell(target), still ? 0 : 1500); };
    const tick = t0 => { let last = t0; const f = now => { if (state !== 'charge') return; level = Math.min(1, level + (now - last) / 1150); last = now; btn.style.setProperty('--c', level); $('span', btn).textContent = level < 1 ? 'Speeding up' : held ? 'Let go' : 'Smash'; if (level >= 1 && !held) return smash(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
    const charge = h => { if (state === 'charge' || state === 'boom') return; target = draw(); e = own[target.s] || `tile:${target.s}:${tint[target.c]}:${T.indexOf(target) + 1}:${target.n}`; G.load(e).catch(() => { }); held = h; if (still) return smash(); state = 'charge'; level = 0; G.charge(1); tick(performance.now()); };
    if (G) {
      btn.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); btn.setPointerCapture?.(ev.pointerId); charge(true); }); btn.addEventListener('contextmenu', ev => ev.preventDefault());
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(k, () => { held = false; });
      btn.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) { ev.preventDefault(); charge(true); } }); btn.addEventListener('keyup', () => { held = false; }); btn.addEventListener('blur', () => { held = false; });
      $('#again').addEventListener('click', () => { if (state !== 'done' && !still) return; card.hidden = true; ready.hidden = false; $('span', btn).textContent = 'Hold to smash'; lab.now = null; state = 'idle'; G.show('lab', ring, { ...hero.o, pace: "object", done() { charge(false); } }); });
    } }

  /* ---------- the mixer: five parts of the song, all on one clock ---------- */
  { const box = $('#mixer'), lanes = $('#lanes'), play = $('#mixplay'), say = $('#mixsay'), P = window.STEMS.peaks, LEN = window.STEMS.length, on = {}, gain = {}, buf = {};
    const about = { guitar: ['Guitar', '#f4591f'], bass: ['Bass', '#f2b928'], drums: ['Drums', '#5cc8ff'], vocals: ['Vocals', '#ff7ab0'], piano: ['Piano', '#5fe0a0'] }, names = Object.keys(about);
    lanes.innerHTML = names.map(k => { const h = P[k], d = h.map((v, i) => `M${i * 4 + 2} ${30 - Math.max(1.2, v * .28)}V${30 + Math.max(1.2, v * .28)}`).join(''), w = c => `<svg class="${c}" viewBox="0 0 ${h.length * 4} 60" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
      return `<div class="lane" data-k="${k}" style="--c:${about[k][1]}"><button type="button" class="sw" aria-pressed="true"><i></i><b>${about[k][0]}</b><small></small></button><div class="wave" aria-hidden="true">${w('all')}<div class="gone">${w('done')}</div></div><button type="button" class="solo" aria-label="Only ${about[k][0]}">Only</button></div>`; }).join('');
    let c, out, src = [], t0 = 0, at = 0, going = false, busy = false; names.forEach(k => { on[k] = true; });
    const hear = () => names.forEach(k => { const l = $(`[data-k=${k}]`, lanes); l.classList.toggle('off', !on[k]); $('.sw', l).setAttribute('aria-pressed', on[k]); $('small', l).textContent = on[k] ? 'On' : 'Off'; $('.solo', l).setAttribute('aria-pressed', on[k] && names.every(n => n === k || !on[n])); gain[k]?.gain.setTargetAtTime(on[k] ? 1 : 0, c.currentTime, .015); });
    const words = { guitar: 'Your turn: the guitar is out, so play it yourself.', vocals: 'Your turn: the singers are out, so sing it yourself.', piano: 'Your turn: the piano is out, so play it yourself.', bass: 'The bass is out. Grab one and play it yourself.', drums: 'No drums. You keep the time.' };
    const tellMix = () => { const off = names.filter(k => !on[k]), only = names.filter(k => on[k]); say.textContent = !off.length ? 'All five parts are playing together.' : only.length === 1 ? `Only the ${about[only[0]][0].toLowerCase()}.` : !only.length ? 'Everything is off. Turn a part back on.' : off.length === 1 ? words[off[0]] : `Playing ${only.map(k => about[k][0].toLowerCase()).join(' and ')}.`; $$('#sets button').forEach(b => b.setAttribute('aria-pressed', names.every(k => on[k] === want(b.dataset.on, k)))); };
    const want = (q, k) => q === '*' ? true : q[0] === '-' ? k !== q.slice(1) : q.split(',').includes(k);
    const icon = () => { $('path', play).setAttribute('d', going ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 3l16 9-16 9z'); $('span', play).textContent = busy ? 'Loading' : going ? 'Pause' : 'Play the parts'; };
    const now = () => going ? Math.min(LEN, at + c.currentTime - t0) : at;
    const stop = keep => { if (going) { at = keep ? now() : 0; going = false; src.forEach(s => { s.onended = null; try { s.stop(); } catch { } }); src = []; } box.style.setProperty('--p', at / LEN); icon(); };
    const draw = () => { if (!going) return; box.style.setProperty('--p', now() / LEN); requestAnimationFrame(draw); };
    const start = async () => { if (busy) return; c ||= new (window.AudioContext || window.webkitAudioContext)(); c.resume?.(); window.dispatchEvent(new CustomEvent('nw-sound', { detail: box }));
      if (!out) { out = c.createDynamicsCompressor(); out.threshold.value = -9; out.ratio.value = 6; out.attack.value = .004; out.release.value = .15; out.connect(c.destination); for (const k of names) { gain[k] = c.createGain(); gain[k].connect(out); } }
      if (!buf.guitar) { busy = true; icon(); try { await Promise.all(names.map(async k => { buf[k] = await c.decodeAudioData(await (await fetch(`audio/stem-${k}.mp3`)).arrayBuffer()); })); } catch { say.textContent = 'The parts could not load. Check your connection and try again.'; delete buf.guitar; busy = false; icon(); return; } busy = false; }
      if (at >= LEN - .2) at = 0; t0 = c.currentTime + .06; src = names.map(k => { const s = c.createBufferSource(); s.buffer = buf[k]; s.connect(gain[k]); s.start(t0, at); return s; }); going = true; src[0].onended = () => { if (going) stop(false); }; hear(); tellMix(); icon(); draw(); };
    play.onclick = () => going ? stop(true) : start();
    const set = q => { names.forEach(k => { on[k] = want(q, k); }); hear(); tellMix(); if (!going) start(); };
    lanes.addEventListener('click', e => { const l = e.target.closest('.lane'); if (!l) return; const k = l.dataset.k; if (e.target.closest('.solo')) return set(on[k] && names.every(n => n === k || !on[n]) ? '*' : k); on[k] = !on[k]; hear(); tellMix(); });
    $('#sets').addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(b.dataset.on); });
    addEventListener('nw-sound', e => { if (e.detail !== box) stop(true); }); new IntersectionObserver(([e]) => { if (!e.isIntersecting && going) stop(true); }).observe(box);
    $$('.sw small', lanes).forEach(x => { x.textContent = 'On'; }); $('#sets button').setAttribute('aria-pressed', true); C.rail($('#sets'), 'aria-pressed'); }

  /* ---------- opening: the badge is drawn, then turns out to be made of particles ---------- */
  const sp = $('#splash'); $$('.spec').forEach(e => { e.style.minHeight = ''; });
  if (root.classList.contains('seen') || !G) { sp.remove(); pick(); }
  else { intro = true; root.style.overflow = 'hidden'; G.load('lab').catch(() => { });
    let done = false; const end = async () => { if (done) return; done = true; const w = Math.min(root.clientWidth * .78, innerHeight * .72), r = ring.getBoundingClientRect(), wide = Math.min(r.width * .46, r.height * .8);
      await Promise.race([G.load('lab').catch(() => { }), new Promise(z => setTimeout(z, 1500))]); root.style.overflow = ''; intro = false;
      Object.assign(G.st, { cur: { id: 'lab', el: ring, ...hero.o }, next: null, b: 1, x: 1, al: 1, fade: 0, zoom: (w / 2 * .985) / (wide * .47) }); G.wake(); sp.classList.add('out'); setTimeout(() => sp.remove(), 800); pick(); try { sessionStorage.setItem('nw-seen', '1'); } catch { } };
    sp.addEventListener('pointerdown', end); addEventListener('keydown', end, { once: true }); setTimeout(end, 2700); }

  /* ---------- magnitude ladder (sizes and words from the app) ---------- */
  const mag = $('#mag'), rung = () => { const [n, p, t] = window.RUNGS[mag.value]; $('#pow').innerHTML = `10<sup>${String(p).replace('-', '−')}</sup>`; $('#magn').textContent = n; $('#magt').textContent = t; mag.setAttribute('aria-valuetext', `${n}, ten to the ${p} metres`); }; mag.addEventListener('input', rung); rung();

  /* ---------- undertone types what it hears ---------- */
  { const said = $('#said'), typed = $('#typed'), sT = said.textContent, tT = typed.textContent;
    if (!still) new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); typed.style.minHeight = typed.offsetHeight + 'px'; said.style.minHeight = said.offsetHeight + 'px'; const ws = sT.split(' '); let i = 0; said.textContent = typed.textContent = ''; const a = setInterval(() => { said.textContent = ws.slice(0, ++i).join(' '); if (i >= ws.length) { clearInterval(a); let k = 0; setTimeout(() => { const b = setInterval(() => { typed.textContent = tT.slice(0, k += 2); if (k >= tT.length) clearInterval(b); }, 24); }, 420); } }, 165); }, { threshold: .5 }).observe($('#talk')); }

  /* ---------- the sample room ---------- */
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); window.Room?.mount($('#room'), 'img/room/'); } }, { rootMargin: '900px' }).observe($('#room'));

  /* ---------- thermals: a sample reading that wanders ---------- */
  { const temps = [['CPU', 54, '#ffb24a'], ['GPU', 61, '#ff8a4a'], ['SSD', 41, '#ffd98a'], ['Board', 36, '#ffd98a']], box = $('#temps');
    box.innerHTML = temps.map(([n]) => `<div><span>${n}</span><i></i><span></span></div>`).join('') + '<small>Sample readings</small>';
    const heat = () => temps.forEach((t, i) => { const v = Math.round(t[1] + 5 * Math.sin(Date.now() / 2300 + i * 2) + 2 * Math.sin(Date.now() / 900 + i)), d = box.children[i]; d.style.setProperty('--v', v / 90); d.style.setProperty('--h', t[2]); d.lastChild.textContent = v + '°C'; }); heat(); if (!still) setInterval(heat, 1100); }

  /* ---------- first experiments ---------- */
  document.fonts.ready.then(() => $$('#mosaic figure').forEach(f => Sims.mount(f, f.dataset.k)));

  /* ---------- the table ---------- */
  const cells = $('#cells'), about = $('#about');
  cells.innerHTML = T.map((e, i) => `<button type="button" data-i="${i}" aria-pressed="false" aria-label="${esc(e.n)}" style="--c:${tint[e.c]}"><small>${i + 1}</small><b>${esc(e.s)}</b><i>${esc(e.n).replace(/([a-z])([A-Z])/g, '$1<wbr>$2')}</i></button>`).join('') + '<button type="button" class="bench" data-i="x" aria-pressed="false" aria-label="Private projects"><small>?</small><b>··</b><i>Sealed</i></button>';
  const tell = i => { $$('button', cells).forEach(b => b.setAttribute('aria-pressed', b.dataset.i === String(i))); if (i === 'x') { about.innerHTML = '<b>Sealed</b><p>A few private experiments are not ready for daylight.</p>'; return; }
    const e = T[i], day = new Date(e.d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); about.innerHTML = `<b>${esc(e.n)}</b><p>${esc(e.t)} Built with ${esc(e.k)}, started ${day}.</p><div class="go">${e.a ? `<a href="#${e.a}">See it</a>` : `<a href="${esc(e.u || GH + e.r)}">${e.u ? 'Open it' : 'Code'}</a>`}</div>`; C.dress(about); };
  cells.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tell(b.dataset.i === 'x' ? 'x' : +b.dataset.i); });
  tell(T.findIndex(e => e.s === 'Sh'));
}
