/* Two made-up homes to try feng shui layouts in: the place you live now, and one to move to with the same furniture. Room.mount(el, base) with base = the folder url, e.g. "img/room/". */
(function () {
  'use strict';
  var SIN = Math.sin(35 * Math.PI / 180);
  // item: [x, z, turn]  (feet from the far corner; turn in degrees)
  var LAYOUTS = [
    { n: 'Before', note: 'The so-so start: sofa adrift, desk turned away from the door.', at: {
      sofa: [7, 5, 0], armchair: [12.25, 4.75, 270], coffee: [6.75, 8.25, 0], rug: [6.75, 8.25, 0], desk: [2.25, 9.25, 90], chair: [3.5, 8.75, 270],
      bookshelf: [.75, 2, 90], lamp: [7, 11.25, 0], plant: [13, 11, 0], fountain: [1, 4.75, 0], cat: [9.5, 9.5, 0] } },
    { n: 'Command position', note: 'Sofa against a wall, desk across the room facing the door.', at: {
      sofa: [4.75, 1.75, 0], armchair: [4.75, 8.75, 180], coffee: [4.75, 4.75, 0], rug: [4.75, 5, 0], desk: [11, 9, 0], chair: [11.5, 10, 180],
      bookshelf: [.75, 1.75, 90], lamp: [7, 11.25, 0], plant: [13, 5.5, 0], fountain: [1, 6.25, 0], cat: [2.25, 9.75, 0] } },
    { n: 'Open flow', note: 'Big pieces pushed to the edges, a clear way through the middle.', at: {
      sofa: [1.75, 5.5, 90], armchair: [5, 10.25, 180], coffee: [4.75, 5.5, 90], rug: [6, 5.5, 0], desk: [11, 9.5, 0], chair: [11.5, 10.75, 180],
      bookshelf: [5, .75, 0], lamp: [1, 1, 0], plant: [13.25, 5.5, 0], fountain: [8, 1, 0], cat: [7, 7.25, 0] } },
    { n: 'Five elements', note: 'Water by the entry side, fire across from it, earth in the middle.', at: {
      sofa: [5, 8, 180], armchair: [1.75, 4.25, 90], coffee: [5.25, 4.5, 0], rug: [5.25, 4.75, 0], desk: [11.25, 8, 0], chair: [11.75, 9, 180],
      bookshelf: [.75, 1.5, 90], lamp: [7, 11.25, 0], plant: [13, 11, 0], fountain: [7, 1, 0], cat: [3, 10.75, 0] } }
  ];
  var MOVED = [
    { n: 'As it is now', note: 'Your furniture, moved in exactly where it stood. Does it still work here?' },
    { n: 'Command position', note: 'Sofa on the long wall, desk facing the new door.', at: {
      sofa: [1.75, 4.75, 90], armchair: [8.5, 5, 270], coffee: [4.75, 4.75, 90], rug: [4.75, 4.75, 0], desk: [9.75, 11.25, 90], chair: [10.75, 10.75, 270], bookshelf: [2, .55, 0], lamp: [11.25, 6.75, 90], plant: [9.25, 1, 0], fountain: [6.5, 1.75, 0], cat: [6.75, 7.5, 90] } },
    { n: 'Open flow', note: 'Sofa under the window, a clear way in from the door.', at: {
      sofa: [5.5, 1.75, 0], armchair: [10.25, 5, 270], coffee: [5.5, 4.75, 0], rug: [5.5, 4.75, 0], desk: [9.5, 11, 90], chair: [10.5, 10.5, 270], bookshelf: [.75, 5, 90], lamp: [1, 1, 90], plant: [9.75, 1.25, 0], fountain: [1, 8, 0], cat: [7.25, 7, 90] } },
    { n: 'Five elements', note: 'The sofa looks back at the long wall, with light across from the door.', at: {
      sofa: [8, 5, 270], armchair: [4.25, 1.75, 0], coffee: [4.5, 5.25, 90], rug: [4.5, 5.25, 0], desk: [8, 11.25, 90], chair: [9, 10.75, 270], bookshelf: [1.5, .75, 0], lamp: [11.25, 7, 90], plant: [10.75, 1.25, 0], fountain: [1, 7, 0], cat: [10.75, 3, 90] } }
  ];
  // each home: its walls and door, and where a bagua zone sits (c from the right of the door, r away from it)
  var HOMES = [
    { n: 'Your place now', room: 'room', door: { x: 12, z: 0, zone: [10.5, 0, 13.5, 3] }, layouts: LAYOUTS, cell: function (c, r, R) { return [c * R.w / 3, r * R.d / 3]; } },
    { n: 'A new home', room: 'room2', door: { x: 0, z: 12, zone: [0, 10.5, 3, 13.5] }, layouts: MOVED, cell: function (c, r, R) { return [r * R.w / 3, (2 - c) * R.d / 3]; } }
  ];
  // bagua, read from the door: [name, column along x, row along z]
  var ZONES = [['Helpful people', 0, 0], ['Career', 1, 0], ['Wisdom', 2, 0], ['Children', 0, 1], ['Health', 1, 1], ['Family', 2, 1],
    ['Love', 0, 2], ['Fame', 1, 2], ['Wealth', 2, 2]];

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  }
  function turnPoint(x, z, r) { var a = r * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [x * c + z * s, -x * s + z * c]; }
  function turnBox(b, r) { var p = turnPoint(b[0], b[1], r), q = turnPoint(b[2], b[3], r); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }
  function hits(a, b) { return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .08 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .08; }

  function build(host, base, M) {
    var home = 0, H = HOMES[0], R = M.room, K = M.ppf * Math.SQRT1_2, items = [], layout = 0, baguaOn = false, kept = [];
    var root = el('div', 'rm-root');
    var homes = el('div', 'rm-homes', root); homes.setAttribute('role', 'group'); homes.setAttribute('aria-label', 'Home');
    var doors = HOMES.map(function (h, i) { var b = el('button', 'rm-home', homes); b.type = 'button'; el('b', '', b, h.n); el('span', '', b, i ? 'Move in and see' : 'Try a new layout'); b.onclick = function () { move(i); }; return b; });
    var bar = el('div', 'rm-bar', root); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Layouts to try');
    var chips = LAYOUTS.map(function (L, i) {
      var b = el('button', 'rm-btn', bar, L.n); b.type = 'button'; b.onclick = function () { apply(i, true); }; return b;
    });
    var bag = el('button', 'rm-btn rm-toggle', bar, 'Bagua map'); bag.type = 'button'; bag.setAttribute('aria-pressed', 'false');
    var head = el('div', 'rm-head', root), scoreBox = el('div', 'rm-score', head); scoreBox.setAttribute('role', 'status');
    var note = el('p', 'rm-note', head);
    var stage = el('div', 'rm-stage', root);
    stage.style.aspectRatio = R.imgw + ' / ' + R.imgh;
    var bgs = HOMES.map(function (h, i) { var b = el('img', 'rm-bg', stage); b.src = base + M[h.room].img; b.alt = i ? 'A second sample room, with the door and window on other walls' : 'A sample room with one window and one door, drawn from above at an angle'; b.draggable = false; b.style.opacity = i ? 0 : 1; return b; });

    function scr(x, z) { return [R.ox + (x - z) * K, R.oy + (x + z) * K * SIN]; }
    var NS = 'http://www.w3.org/2000/svg';
    var grid = document.createElementNS(NS, 'svg'); grid.setAttribute('class', 'rm-grid'); grid.setAttribute('viewBox', '0 0 ' + R.imgw + ' ' + R.imgh); grid.setAttribute('aria-hidden', 'true'); stage.appendChild(grid);
    var labels = el('div', 'rm-labels', stage);
    var cells = ZONES.map(function (z, i) { var p = document.createElementNS(NS, 'polygon'); p.setAttribute('class', i % 2 ? 'rm-zone rm-zone-b' : 'rm-zone'); grid.appendChild(p); return [p, el('span', 'rm-label', labels, z[0])]; });
    function drawZones() { grid.setAttribute('viewBox', '0 0 ' + R.imgw + ' ' + R.imgh); ZONES.forEach(function (z, i) {
      var o = H.cell(z[1], z[2], R), x0 = o[0], z0 = o[1], x1 = x0 + R.w / 3, z1 = z0 + R.d / 3, c = scr((x0 + x1) / 2, (z0 + z1) / 2), s = cells[i][1];
      cells[i][0].setAttribute('points', [scr(x0, z0), scr(x1, z0), scr(x1, z1), scr(x0, z1)].map(String).join(' ')); s.style.left = c[0] / R.imgw * 100 + '%'; s.style.top = c[1] / R.imgh * 100 + '%'; }); }
    drawZones();
    bag.onclick = function () { baguaOn = !baguaOn; bag.setAttribute('aria-pressed', baguaOn); stage.classList.toggle('rm-bagua', baguaOn); };

    var panel = el('div', 'rm-panel', root);
        var num = el('b', 'rm-num', scoreBox); el('span', 'rm-of', scoreBox, 'out of 100');
    var list = el('ul', 'rm-checks', panel);
    var CHECKS = [['sofa', 'Sofa backs onto a wall', 25], ['desk', 'Desk can see the door', 25], ['door', 'Doorway is clear', 20],
      ['plant', 'Plant in Family or Wealth', 15], ['lamp', 'Lamp in the Fame area', 15]];
    var rows = CHECKS.map(function (c) {
      var li = el('li', 'rm-check', list), mark = el('i', 'rm-mark', li); mark.setAttribute('aria-hidden', 'true');
      el('span', '', li, c[1]); var sr = el('span', 'rm-sr', li); return { li: li, sr: sr };
    });
    var bump = el('p', 'rm-bump', panel, 'Some things are bumping into each other: 10 points off.');
    el('p', 'rm-help', panel, 'Drag the furniture. Tap a piece to turn it. Keys: Tab, arrows, R.');

    M.items.forEach(function (def, n) {
      var it = { def: def, x: 0, z: 0, r: 0, nodes: [] };
      var count = def.parts ? def.parts[0].length : 1;
      for (var p = 0; p < count; p++) {
        var img = el('img', 'rm-art', stage); img.alt = ''; img.draggable = false;
        var hit = el('button', 'rm-hit', stage); hit.type = 'button';
        if (p) { hit.tabIndex = -1; hit.setAttribute('aria-hidden', 'true'); }
        else hit.setAttribute('aria-label', def.name + (def.round ? '. Arrows move it.' : '. Arrows move it, R turns it.'));
        var node = { it: it, p: p, img: img, hit: hit }; it.nodes.push(node); wire(node);
      }
      items.push(it);
      def.sprites.concat([].concat.apply([], def.parts || [])).forEach(function (s) { new Image().src = base + s.src; });
    });

    function by(k) { return items.filter(function (i) { return i.def.key === k; })[0]; }
    function ri(it) { return it.def.round ? 0 : it.r / 90; }
    function sprite(node) { var d = node.it.def; return d.parts ? d.parts[ri(node.it)][node.p] : d.sprites[ri(node.it)]; }
    function localBoxes(it) { var d = it.def; return d.parts ? d.parts[0].map(function (s) { return s.box; }) : [[-d.w / 2, -d.d / 2, d.w / 2, d.d / 2]]; }
    function boxes(it) { return localBoxes(it).map(function (b) { var t = turnBox(b, it.r); return [t[0] + it.x, t[1] + it.z, t[2] + it.x, t[3] + it.z]; }); }
    function clamp(it) {
      var b = boxes(it), x0 = Math.min.apply(0, b.map(function (q) { return q[0]; })), z0 = Math.min.apply(0, b.map(function (q) { return q[1]; }));
      var x1 = Math.max.apply(0, b.map(function (q) { return q[2]; })), z1 = Math.max.apply(0, b.map(function (q) { return q[3]; }));
      if (x0 < 0) it.x -= x0; if (x1 > R.w) it.x -= x1 - R.w; if (z0 < 0) it.z -= z0; if (z1 > R.d) it.z -= z1 - R.d;
    }

    // back-to-front order from the floor boxes
    function order() {
      var all = [];
      items.forEach(function (it) { var b = boxes(it); it.nodes.forEach(function (n) { n.box = b[n.p]; all.push(n); }); });
      function behind(a, b) {
        var A = a.box, B = b.box, ab = A[2] <= B[0] + .08 || A[3] <= B[1] + .08, ba = B[2] <= A[0] + .08 || B[3] <= A[1] + .08;
        if (ab !== ba) return ab;
        return A[0] + A[1] + A[2] + A[3] < B[0] + B[1] + B[2] + B[3];
      }
      var flat = all.filter(function (n) { return n.it.def.flat; }), rest = all.filter(function (n) { return !n.it.def.flat; }), out = [], seen = new Set();
      rest.sort(function (a, b) { return behind(a, b) ? -1 : 1; });
      (function () { rest.forEach(function visit(n) { if (seen.has(n)) return; seen.add(n); rest.forEach(function (m) { if (m !== n && behind(m, n)) visit(m); }); out.push(n); }); })();
      flat.concat(out).forEach(function (n, i) { n.img.style.zIndex = 10 + i; n.hit.style.zIndex = 60 + i; });
    }

    function place(it) {
      var s0 = scr(it.x, it.z), scale = stage.clientWidth / R.imgw || 1;
      it.nodes.forEach(function (n) {
        var s = sprite(n), l = s0[0] - s.ax, t = s0[1] - s.ay, w = s.w, h = s.h;
        if (n.img.getAttribute('data-src') !== s.src) { n.img.src = base + s.src; n.img.setAttribute('data-src', s.src); }
        n.img.style.left = l / R.imgw * 100 + '%'; n.img.style.top = t / R.imgh * 100 + '%'; n.img.style.width = w / R.imgw * 100 + '%';
        var min = 44 / scale;
        if (w < min || h < min) { // small pieces get a finger-sized target
          var W = Math.max(w, min), H = Math.max(h, min); l -= (W - w) / 2; t -= (H - h) / 2; w = W; h = H; n.hit.style.clipPath = 'none';
        } else n.hit.style.clipPath = 'polygon(' + s.hit.map(function (q) { return q[0] + '% ' + q[1] + '%'; }).join(',') + ')';
        n.hit.style.left = l / R.imgw * 100 + '%'; n.hit.style.top = t / R.imgh * 100 + '%';
        n.hit.style.width = w / R.imgw * 100 + '%'; n.hit.style.height = h / R.imgh * 100 + '%';
      });
    }

    function inside(it, c, r) { var o = H.cell(c, r, R); return it.x >= o[0] - .01 && it.x <= o[0] + R.w / 3 + .01 && it.z >= o[1] - .01 && it.z <= o[1] + R.d / 3 + .01; }
    function judge() {
      var bad = new Set();
      items.forEach(function (a, i) {
        items.slice(i + 1).forEach(function (b) {
          if (a.def.flat || b.def.flat) return;
          if (boxes(a).some(function (p) { return boxes(b).some(function (q) { return hits(p, q); }); })) { bad.add(a); bad.add(b); }
        });
      });
      items.forEach(function (it) { it.nodes.forEach(function (n) { n.img.classList.toggle('rm-bad', bad.has(it)); }); });
      var sofa = by('sofa'), desk = by('desk'), plant = by('plant'), lamp = by('lamp');
      var back = sofa.def.d / 2 + .5, f = turnPoint(0, 1, desk.r), vx = H.door.x - desk.x, vz = H.door.z - desk.z;
      var ok = {
        sofa: (sofa.r === 0 && sofa.z <= back) || (sofa.r === 90 && sofa.x <= back),
        desk: -(f[0] * vx + f[1] * vz) / Math.hypot(vx, vz) > .2,
        door: !items.some(function (it) { return !it.def.flat && boxes(it).some(function (b) { return hits(b, H.door.zone); }); }),
        plant: inside(plant, 2, 1) || inside(plant, 2, 2),
        lamp: inside(lamp, 1, 2)
      };
      var score = 0;
      CHECKS.forEach(function (c, i) {
        var y = !!ok[c[0]]; if (y) score += c[2];
        rows[i].li.classList.toggle('rm-yes', y); rows[i].sr.textContent = y ? ': yes' : ': not yet';
      });
      if (bad.size) score = Math.max(0, score - 10);
      bump.hidden = !bad.size;
      if (num.textContent !== String(score)) num.textContent = score;
    }

    function update() { items.forEach(place); order(); judge(); }
    function mark(i) {
      layout = i; chips.forEach(function (c, k) { c.setAttribute('aria-pressed', k === i); });
      note.textContent = i < 0 ? 'Your own layout.' : H.layouts[i].note;
    }
    var glideTimer;
    function apply(i, glide) {
      clearTimeout(glideTimer);
      stage.classList.toggle('rm-glide', glide && !matchMedia('(prefers-reduced-motion: reduce)').matches);
      items.forEach(function (it) { var a = (H.layouts[i].at || kept[home])[it.def.key]; it.x = a[0]; it.z = a[1]; it.r = a[2]; clamp(it); });
      mark(i); update();
      glideTimer = setTimeout(function () { stage.classList.remove('rm-glide'); }, 800);
    }
    // carry everything over to the other home, exactly as it stands
    function move(i) {
      if (i === home) return;
      var at = {}; items.forEach(function (it) { at[it.def.key] = [it.x, it.z, it.r]; });
      if (home === 0) kept[1] = at; else at = null;
      var back = home === 0 ? { at: at, layout: layout } : null; if (back) move.back = back;
      home = i; H = HOMES[i]; R = M[H.room]; bgs.forEach(function (b, k) { b.style.opacity = k === i ? 1 : 0; }); drawZones();
      doors.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); }); chips.forEach(function (c, k) { c.textContent = H.layouts[k].n; });
      if (i) apply(0, true); else { stage.classList.add('rm-glide'); items.forEach(function (it) { var a = move.back.at[it.def.key]; it.x = a[0]; it.z = a[1]; it.r = a[2]; }); mark(move.back.layout); update(); setTimeout(function () { stage.classList.remove('rm-glide'); }, 800); }
    }
    function touched() { stage.classList.remove('rm-glide'); mark(-1); }
    function turn(it) { if (it.def.round) return; touched(); it.r = (it.r + 90) % 360; clamp(it); update(); }

    function wire(node) {
      var it = node.it, hit = node.hit, drag = null;
      function lift(on) { it.nodes.forEach(function (n) { n.img.classList.toggle('rm-lift', on); }); }
      hit.addEventListener('pointerdown', function (e) {
        if (e.button || drag) return;
        e.preventDefault(); hit.setPointerCapture(e.pointerId); stage.classList.remove('rm-glide');
        drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: it.x, z: it.z, moved: false };
      });
      hit.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.px, dy = e.clientY - drag.py;
        if (!drag.moved) { if (Math.hypot(dx, dy) < 6) return; drag.moved = true; touched(); lift(true); }
        var s = R.imgw / stage.clientWidth, a = dx * s / K, b = dy * s / (K * SIN);
        it.x = Math.round((drag.x + (a + b) / 2) * 4) / 4; it.z = Math.round((drag.z + (b - a) / 2) * 4) / 4;
        clamp(it); place(it); order(); judge();
      });
      function end(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var tap = !drag.moved && e.type === 'pointerup'; drag = null; lift(false);
        if (tap) turn(it);
      }
      hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end); hit.addEventListener('lostpointercapture', end);
      hit.addEventListener('click', function (e) { if (e.detail === 0) turn(it); }); // keyboard and screen readers
      hit.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 1 : .25, m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (m) { e.preventDefault(); touched(); it.x += m[0] * step; it.z += m[1] * step; clamp(it); update(); }
        else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); turn(it); }
      });
      hit.addEventListener('focus', function () { if (hit.matches(':focus-visible')) it.nodes.forEach(function (n) { n.img.classList.add('rm-focus'); }); });
      hit.addEventListener('blur', function () { it.nodes.forEach(function (n) { n.img.classList.remove('rm-focus'); }); });
    }

    doors[0].setAttribute('aria-pressed', 'true'); doors[1].setAttribute('aria-pressed', 'false');
    host.textContent = ''; host.appendChild(root);
    apply(0, false);
    if (window.ResizeObserver) new ResizeObserver(function () { items.forEach(place); }).observe(stage);
  }

  window.Room = {
    mount: function (host, base) {
      return fetch(base + 'manifest.json').then(function (r) { if (!r.ok) throw new Error('room: ' + r.status); return r.json(); })
        .then(function (M) { [M.room, M.room2].forEach(function (r) { r.imgw = r.pw; r.imgh = r.ph; }); build(host, base, M); });
    }
  };
})();
