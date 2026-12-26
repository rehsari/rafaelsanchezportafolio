/* ═══════════════════════════════════════════════════════════════════════
   ARCHIVE VIEWER — one piece of the archive, full size

   It works like the two sets in the header. Opening a piece switches it on: a
   line, and the picture opening out of it. Going to the next one changes the
   channel, with the glitch the homepage's thumbnails and the sets have (the
   steps are js/signal.js's, to the millisecond), and the title lit again. Closing switches it off. If a file is slow there is snow until it lands.

   Previous and next go round whatever the filter is showing, so the run you
   page through is the run you were looking at.

   Plain 2D canvas, because WebGL may not read the pictures when the page is
   opened straight from the folder. It is only there while something changes;
   what you look at is the picture itself.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var box = document.getElementById('lbox');
  if (!box) return;
  var $ = function (s) { return box.querySelector(s); };
  var sheet = $('.lbox-sheet'), media = $('.lbox-media'), glow = $('.lbox-glow'), pic = $('.lbox-img'), film = $('.lbox-vid');
  var tags = $('.lbox-set'), title = $('.lbox-title'), name = title.firstElementChild, desc = $('.lbox-desc'), credit = $('.lbox-credit');
  var count = $('.lbox-count'), prev = $('[data-lb="prev"]'), next = $('[data-lb="next"]');
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var group = [], index = 0, from = null, gen = 0, gone = 0, isOpen = false, started = false;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function of(el, k) { return el.getAttribute('data-lb-' + k) || ''; }
  function face(el) { return of(el, 'vid') ? of(el, 'poster') : of(el, 'src'); }
  /* Plain words, and [words](address) as a link. Built as nodes, so nothing in
     the data is ever read as markup. */
  function write(host, text) {
    host.textContent = '';
    text.split(/(\[[^\]]+\]\(https:[^)\s]+\))/).forEach(function (bit) {
      var m = /^\[(.+)\]\((.+)\)$/.exec(bit);
      if (!m) { if (bit) host.appendChild(document.createTextNode(bit)); return; }
      var a = document.createElement('a');
      a.href = m[2]; a.textContent = m[1]; a.target = '_blank'; a.rel = 'noopener';
      host.appendChild(a);
    });
  }
  /* Capitals, like every other lit heading, except a name that has its own. */
  function caps(t) { return t.replace(/\S+/g, function (w) { return /[a-z][A-Z]/.test(w) ? w : w.toUpperCase(); }); }

  /* ═══ The change ═══ */
  var STOPS = [0.52, 0.25, 0.70, 0.85], EDGES = [0, 0.385, 0.61, 0.775, 1], AT = [0.25, 0.52, 0.70, 0.85], TURN = [1, 0, 2, 3], STEP = 130;
  var LAST = { cut: 790, on: 700, off: 270 }, FADE = 70;
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), q = 1, run = null, raf = 0, snow = null;
  cv.className = 'lbox-signal'; cv.setAttribute('aria-hidden', 'true');

  function hash(a, b) { var v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function noise() {
    if (snow) return;
    snow = canvas(1024, 256); var x = snow.getContext('2d');
    for (var j = 0; j < 256; j++) for (var i = 0, w; i < 1024; i += w) {
      w = 2 + Math.floor(Math.random() * 7); var v = Math.random(); v = Math.round(13 + 204 * v * v);
      x.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.96) + ')'; x.fillRect(i, j, w, 1);
    }
  }
  /* What is showing, where it is showing, and its red and its cyan apart. */
  function grab() {
    var el = film.hidden ? pic : film, r = el.getBoundingClientRect(), src = el;
    if (el === film && film.readyState < 2) src = film._poster;
    var w = src && (src.videoWidth || src.naturalWidth), h = src && (src.videoHeight || src.naturalHeight);
    if (!w || !r.width || !r.height) return null;
    var o = { x: r.left, y: r.top, w: r.width, h: r.height, W: Math.round(r.width * q), H: Math.round(r.height * q) }, k = Math.min(o.W / w, o.H / h);
    o.all = canvas(o.W, o.H); var c = o.all.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, o.W, o.H); c.drawImage(src, (o.W - w * k) / 2, (o.H - h * k) / 2, w * k, h * k);
    [['red', '#f00'], ['cyan', '#0ff']].forEach(function (t) {
      var x = (o[t[0]] = canvas(o.W, o.H)).getContext('2d');
      x.drawImage(o.all, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = t[1]; x.fillRect(0, 0, o.W, o.H);
    });
    return o;
  }
  /* The canvas covers both pictures, which are seldom the same shape. */
  function place(a, b) {
    a = a || b; b = b || a;
    var l = Math.min(a.x, b.x), t = Math.min(a.y, b.y), w = Math.max(a.x + a.w, b.x + b.w) - l, h = Math.max(a.y + a.h, b.y + b.h) - t;
    cv.width = Math.round(w * q); cv.height = Math.round(h * q);
    cv.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + h + 'px';
    [a, b].forEach(function (p) { p.X = Math.round((p.x - l) * q); p.Y = Math.round((p.y - t) * q); });
  }
  function slab(src, p, sy, y, h, dx) {
    g.drawImage(src, 0, sy, p.W, h, p.X + dx, y, p.W, h);
    if (dx > 0) g.drawImage(src, 0, sy, 1, h, p.X, y, dx, h);
    else if (dx < 0) g.drawImage(src, p.W - 1, sy, 1, h, p.X + p.W + dx, y, -dx, h);
  }
  /* Some rows of one picture, inside its own edges. */
  function rows(p, y0, y1, at, n, kick, field) {
    y0 = Math.max(y0, p.Y); y1 = Math.min(y1, p.Y + p.H);
    if (y1 <= y0) return;
    if (kick < 0.02) { g.drawImage(p.all, 0, y0 - p.Y, p.W, y1 - y0, p.X, y0, p.W, y1 - y0); return; }
    var size = Math.round((9 + 16 * hash(n + 1, field)) * q), reach = 64 * q;
    g.save(); g.beginPath(); g.rect(p.X, y0, p.W, y1 - y0); g.clip();
    for (var y = y0; y < y1;) {
      var row = Math.floor(y / size), h = Math.min(y1, (row + 1) * size) - y, away = Math.abs((y + h / 2) / cv.height - at);
      var slip = hash(row + 9, field) > 0.4 ? (hash(row, field) - 0.5) * kick * (0.3 + 0.7 * Math.exp(-away * 9)) * reach : 0;
      var ab = kick * 3 * q + Math.abs(slip) * 0.14, lost = hash(row + 3, field + 5) > 0.66 ? Math.min(1, Math.max(0, (kick - 0.12) / 0.38)) * Math.exp(-away * 5) * 0.82 : 0;
      g.fillStyle = '#000'; g.fillRect(p.X, y, p.W, h);
      g.globalCompositeOperation = 'lighter';
      slab(p.red, p, y - p.Y, y, h, Math.round(slip + ab)); slab(p.cyan, p, y - p.Y, y, h, Math.round(slip - ab));
      g.globalCompositeOperation = 'source-over';
      if (lost > 0.02) { g.globalAlpha = lost; static_(p, y, h, row, field); g.globalAlpha = 1; }
      y += h;
    }
    g.fillStyle = 'rgba(0,0,0,' + Math.min(0.3, kick * 0.4) + ')';
    for (y = y0 - y0 % (3 * q); y < y1; y += 3 * q) g.fillRect(p.X, y, p.W, q);
    g.restore();
  }
  function static_(p, y, h, row, field) {
    var sh = Math.min(256, Math.max(1, h / q / 2)), sw = Math.min(1024, p.W / q);
    g.drawImage(snow, hash(row, field + 2) * (1024 - sw), hash(row, field + 7) * (256 - sh), sw, sh, p.X, y, p.W, h);
  }
  function line(p, y, x0, x1, dark) {
    [[dark, '0,0,0', 0.5, 46], [1, '255,250,240', 0.34, 14]].forEach(function (s) {
      if (!s[0]) return;
      var d = s[3] * q, k = g.createLinearGradient(0, y - d, 0, y + d);
      [[0, 0], [0.3, 0.25], [0.5, 1], [0.7, 0.25], [1, 0]].forEach(function (e) { k.addColorStop(e[0], 'rgba(' + s[1] + ',' + s[2] * e[1] + ')'); });
      g.fillStyle = k; g.fillRect(x0, y - d, x1 - x0, d * 2);
    });
    g.fillStyle = '#fff'; g.fillRect(x0, Math.round(y - q), x1 - x0, 2 * q);
  }

  var DRAW = {
    cut: function (t, field) {
      var H = cv.height, i = Math.floor(t / STEP);
      for (var n = 0; n < 4; n++) {
        var y0 = Math.round(EDGES[n] * H), y1 = Math.round(EDGES[n + 1] * H), age = (t - TURN[n] * STEP) / 1000;
        if (age < 0) { rows(run.a, y0, y1, AT[n], n, 0, field); continue; }
        var kick = Math.exp(-age * 8), wide = 0.42 * (1 - Math.exp(-age * 26));
        var o0 = Math.max(y0, Math.round((AT[n] - wide) * H)), o1 = Math.min(y1, Math.round((AT[n] + wide) * H));
        rows(run.a, y0, o0, AT[n], n, kick, field); rows(run.b, o0, o1, AT[n], n, kick, field); rows(run.a, o1, y1, AT[n], n, kick, field);
      }
      if (i < 4) line(0, STOPS[i] * H, 0, cv.width, 1);
    },
    on: function (t, field) {
      var p = run.b, m = p.Y + p.H / 2, x = 1 - Math.pow(1 - Math.min(1, t / 130), 3), up = t < 130 ? 0 : 1 - Math.pow(1 - Math.min(1, (t - 130) / 190), 3), h = p.H / 2 * up;
      if (up) {
        rows(p, Math.round(m - h), Math.round(m + h), 0.5, 1, Math.exp(-(t - 130) / 1000 * 7), field);
        g.fillStyle = 'rgba(255,250,240,' + 0.5 * Math.exp(-(t - 130) / 60) + ')'; g.fillRect(p.X, m - h, p.W, h * 2);
      }
      if (up < 0.98) [-1, 1].forEach(function (s) { line(0, m + s * h, p.X + p.W / 2 * (1 - x), p.X + p.W / 2 * (1 + x), 0); });
    },
    off: function (t) {
      var p = run.b, m = p.Y + p.H / 2, k = Math.min(1, t / 130), h = Math.max(q, p.H * Math.pow(1 - k, 3)), w = t < 130 ? 1 : 1 - Math.pow((t - 130) / 140, 2);
      /* It goes down to the line without lighting up on the way. */
      if (k < 1) { g.drawImage(p.all, p.X, m - h / 2, p.W, h); g.globalAlpha = k * k; line(0, m, p.X, p.X + p.W, 0); g.globalAlpha = 1; }
      else line(0, m, p.X + p.W / 2 * (1 - w), p.X + p.W / 2 * (1 + w), 0);
    },
    wait: function (t, field) { var p = run.b; if (p.all) g.drawImage(p.all, p.X, p.Y); g.globalAlpha = Math.min(0.9, t / 200); for (var y = 0; y < p.H; y += 24 * q) static_(p, p.Y + y, Math.min(24 * q, p.H - y), y, field); g.globalAlpha = 1; }
  };
  function tick(now) {
    raf = 0;
    if (!run) return;
    var t = Math.max(0, now - run.t0), end = LAST[run.kind] || Infinity;
    if (t >= end) { if (run.kind === 'off') { run = null; cv.remove(); } else stop(); return; }   /* off stays off: the picture is still under there */
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    DRAW[run.kind](t, Math.floor(t / 45) + 1);
    /* The last of it lifts off the real thing. */
    if (run.kind !== 'off' && end - t < FADE) { media.classList.remove('is-cutting'); cv.style.opacity = (end - t) / FADE; }
    raf = requestAnimationFrame(tick);
  }
  function play(kind, a, b) {
    if (still.matches || !b) { stop(); return; }
    noise(); run = { kind: kind, a: a, b: b, t0: performance.now() };
    place(a, b); cv.style.opacity = 1;
    if (!cv.parentNode) box.insertBefore(cv, sheet.nextSibling);
    media.classList.add('is-cutting');
    cancelAnimationFrame(raf); tick(run.t0);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; run = null; cv.remove(); media.classList.remove('is-cutting'); }

  /* ═══ Showing a piece ═══ */
  function swapIn(el, file) {
    var vid = of(el, 'vid');
    film.pause(); film.hidden = !vid;
    if (vid) {
      film.width = file.naturalWidth; film.height = file.naturalHeight; film._poster = file;
      film.poster = file.src; film.src = vid; film.setAttribute('aria-label', of(el, 'alt'));
      film.play().catch(function () {});
      pic.hidden = true;
    } else {
      if (film.src) { film.removeAttribute('src'); film.load(); }
      /* The decoded picture itself goes in, so it has its size at once. */
      file.className = 'lbox-img'; file.alt = of(el, 'alt'); file.hidden = false;
      pic.replaceWith(file); pic = file;
    }
    glow.style.transition = 'none'; glow.classList.remove('is-ready'); glow.src = file.src;
    void glow.offsetWidth; glow.style.transition = ''; glow.classList.add('is-ready');

    tags.textContent = of(el, 'set'); name.textContent = caps(of(el, 'title')); write(desc, of(el, 'desc')); write(credit, of(el, 'credit'));
    title.hidden = !name.textContent;
    if (window.tube && !title.hidden) window.tube.show(title);
  }
  function show(i) {
    if (!group.length) return;
    var n = group.length, mine = ++gen, el, file = new Image();
    index = (i % n + n) % n; el = group[index];
    /* What you pressed answers at once; the picture and its words come together. */
    count.textContent = pad(index + 1) + ' / ' + pad(n);
    var slow = setTimeout(function () {
      if (mine !== gen) return;
      if (!started) media.classList.add('is-waiting');
      var r = media.getBoundingClientRect(), was = started && grab();
      play('wait', null, was || { x: r.left, y: r.top, w: r.width, h: r.height, W: Math.round(r.width * q), H: Math.round(r.height * q) });
    }, 160);
    var landed = false;
    function land() {
      if (landed) return;
      landed = true; clearTimeout(slow);
      if (mine !== gen) return;                    /* you have moved on: this one is late */
      q = Math.min(devicePixelRatio || 1, 2);
      var a = started && !still.matches ? grab() : null;
      stop(); media.classList.remove('is-waiting');
      sheet.scrollTop = 0; swapIn(el, file);
      if (!still.matches) play(a ? 'cut' : 'on', a, grab());
      started = true;
      /* The two either side, so the next change has nothing to wait for. */
      if (n > 1) [index - 1, index + 1].forEach(function (k) { new Image().src = face(group[(k + n) % n]); });
    }
    /* Decoded, so it goes in without a hitch; but once the file is here that is
       only worth a moment's wait, and a browser that is not drawing never says. */
    file.onload = function () { setTimeout(land, 250); };
    file.src = face(el);
    file.decode().then(land, land);
  }

  function open(el) {
    clearTimeout(gone); stop();
    var grid = el.closest('.exp-grid');
    group = grid ? [].slice.call(grid.querySelectorAll('.expcell:not(:disabled)')) : [el];
    from = el; isOpen = true; started = false;
    pic.hidden = film.hidden = true;
    tags.textContent = name.textContent = desc.textContent = credit.textContent = ''; title.hidden = true;
    box.classList.toggle('is-single', group.length < 2);
    prev.disabled = next.disabled = group.length < 2;
    box.hidden = false; void box.offsetWidth; box.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    document.dispatchEvent(new CustomEvent('archive:viewer', { detail: { open: true } }));
    show(group.indexOf(el));
    /* The dialog, not the close button: opening a picture is not the same as
       being about to press Close. */
    box.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; gen++;                         /* retires anything still on its way */
    film.pause();
    if (started) play('off', null, grab()); else stop();
    box.classList.remove('is-open');
    gone = setTimeout(function () {
      box.hidden = true; stop(); pic.hidden = film.hidden = true;
      pic.removeAttribute('src'); glow.removeAttribute('src'); glow.classList.remove('is-ready');
      if (film.src) { film.removeAttribute('src'); film.load(); }
    }, still.matches ? 0 : 420);
    document.body.style.overflow = '';
    document.dispatchEvent(new CustomEvent('archive:viewer', { detail: { open: false } }));
    if (from) from.focus({ preventScroll: true });
    from = null;
  }
  function go(by) { if (group.length > 1) show(index + by); }

  /* ═══ Pointing and keys ═══ */
  document.addEventListener('click', function (e) {
    var t = e.target, item = t.closest && t.closest('.expcell');
    if (item) { open(item); return; }
    if (!isOpen || !t.closest) return;
    var btn = t.closest('[data-lb]');
    if (btn) { if (btn === prev) go(-1); else if (btn === next) go(1); else close(); return; }
    /* Anywhere in here that is not the piece or its words puts it away. */
    if (box.contains(t) && !t.closest('.lbox-img,.lbox-vid,.lbox-cap,.lbox-count')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (!isOpen || (e.target.closest && e.target.closest('input,textarea'))) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); box.focus({ preventScroll: true });
      if (e.key === 'ArrowLeft') go(-1); else go(1);
    } else if (e.key === 'Tab' && (box.contains(e.target) || e.target === document.body)) {
      /* Round and round inside, while it is open. */
      var all = [].filter.call(box.querySelectorAll('button:not(:disabled),video,a[href]'), function (n) { return n.offsetParent !== null; }), at = all.indexOf(document.activeElement);
      if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
    }
  }, true);
  /* A swipe across the piece, where there is no mouse. */
  var tx = 0, ty = 0;
  sheet.addEventListener('touchstart', function (e) { tx = e.touches.length === 1 ? e.touches[0].clientX : NaN; ty = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 2) { if (dx > 0) go(-1); else go(1); }
  }, { passive: true });
  addEventListener('resize', function () { if (run && run.kind !== 'off') stop(); });
})();
