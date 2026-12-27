/* ═══════════════════════════════════════════════════════════════════════
   SIGNAL — how a project card changes from its thumbnail to its first clip

   The card has always done this with a white line that jumps to four heights
   and then a cross-fade. The line still jumps to the same four at the same
   pace, but it climbs: it starts at the foot of the card, where the words are,
   and is up and away from them by the time they have arrived to be read. It
   runs behind them, and starts where they end. And now it is what brings the
   clip in: where it
   lands, that strip of the screen opens on the new picture, slips sideways
   with its colours apart, drops a few rows to snow, and locks. Four landings
   and the clip is there. Everything the line has not reached yet stays exactly
   where it was.

     cardSignal.cut(card, from, to)   from the .card-bg to a .card-preview node
     cardSignal.stop(card)            the pointer has left

   With `to` the same as `from` the strips slip and settle and nothing changes,
   for a card with no clips or one whose clip is still loading. From one clip to
   the next, and on the way out, the card cross-fades as it always did.

   The page swaps the pictures at once underneath; this covers the swap, and
   draws nothing at any other time.

   Plain 2D canvas on purpose. WebGL may not read an image that came from a
   file:// page, so with index.html opened straight from the folder every card
   with a still in it lost the effect. A 2D canvas may always draw one; it just
   can't be read back, and nothing here reads.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var grid = document.querySelector('.projects-grid');
  if (!grid) return;

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function hash(a, b) { var v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }

  /* ── Reading a picture off the page ──
     Whatever CSS is showing in the card right now, crop, zoom and all, drawn
     into a canvas the size of the card, so the first and last frames sit
     exactly on the real thing. */
  var images = {}, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function image(url) {
    if (images[url]) return images[url];
    var im = images[url] = new Image();
    /* Kept unpacked, or the first hover stops to do it. Not on a phone, which
       would rather have the memory. */
    im.onload = function () {
      if (mouse && window.createImageBitmap) createImageBitmap(im).then(function (b) { im.ready = b; }, function () {});
    };
    im.src = url;
    return im;
  }
  function urlOf(cs) { var m = /url\(["']?(.+?)["']?\)/.exec(cs.backgroundImage); return m && m[1]; }
  function source(el) {
    var v = el.tagName === 'VIDEO' ? el : el.querySelector('video'), cs = getComputedStyle(v || el);
    if (v) {
      if (v.readyState >= 2) return { el: v, m: v, w: v.videoWidth, h: v.videoHeight, fit: cs.objectFit, pos: cs.objectPosition };
      var p = v.poster && image(v.poster);
      return p && p.complete && p.naturalWidth ? { el: v, m: p.ready || p, w: p.naturalWidth, h: p.naturalHeight, fit: cs.objectFit, pos: cs.objectPosition } : null;
    }
    if (el.tagName === 'IMG') return el.naturalWidth ? { el: el, m: el, w: el.naturalWidth, h: el.naturalHeight, fit: cs.objectFit, pos: cs.objectPosition } : null;
    var u = urlOf(cs), im = u && image(u);
    return im && im.complete && im.naturalWidth ? { el: el, m: im.ready || im, w: im.naturalWidth, h: im.naturalHeight, fit: cs.backgroundSize, pos: cs.backgroundPosition } : null;
  }
  function offset(p, room, k) { return /%$/.test(p) ? room * parseFloat(p) / 100 : (parseFloat(p) || 0) * k; }
  function grade(el) {
    var f = getComputedStyle(el.closest('.card-preview') || el).filter, b = /brightness\(([\d.]+)/.exec(f), s = /saturate\(([\d.]+)/.exec(f);
    return [b ? +b[1] : 1, s ? +s[1] : 1];
  }
  /* pic is three canvases: the picture as the card shows it, and its red and
     its cyan on their own, which add back up to it when they line up. */
  function compose(run, el, pic) {
    var s = source(el);
    if (!s) return false;
    var c = run.box, r = s.el.getBoundingClientRect(), k = s.el.offsetWidth ? r.width / s.el.offsetWidth : 1;
    var z = (s.fit === 'contain' ? Math.min : Math.max)(r.width / s.w, r.height / s.h), w = s.w * z, h = s.h * z, pos = s.pos.split(' ');
    var g = pic.all.getContext('2d'), q = run.dpr, W = pic.all.width, H = pic.all.height, f = grade(el);
    g.setTransform(1, 0, 0, 1, 0, 0);
    var ground = getComputedStyle(el).backgroundColor;
    g.fillStyle = /, 0\)$/.test(ground) ? run.ground : ground;
    g.fillRect(0, 0, W, H);
    g.setTransform(q, 0, 0, q, (r.left - c.left) * q, (r.top - c.top) * q);
    g.drawImage(s.m, offset(pos[0], r.width - w, k), offset(pos[1] || '50%', r.height - h, k), w, h);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (f[0] < 1) { g.fillStyle = 'rgba(0,0,0,' + (1 - f[0]) + ')'; g.fillRect(0, 0, W, H); }
    if (f[1] < 1) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,' + (1 - f[1]) + ')'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    [[pic.red, '#f00'], [pic.cyan, '#0ff']].forEach(function (t) {
      var x = t[0].getContext('2d');
      x.globalCompositeOperation = 'copy'; x.drawImage(pic.all, 0, 0);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = t[1]; x.fillRect(0, 0, W, H);
    });
    return true;
  }

  /* ── The two textures ── snow, and the headings' beam lines. */
  var snow, beams;
  function textures() {
    if (snow) return;
    snow = canvas(1024, 256); beams = canvas(1, 6);
    var g = snow.getContext('2d'), b = beams.getContext('2d'), x, y, w, v;
    for (y = 0; y < 256; y++) for (x = 0; x < 1024; x += w) {
      w = 2 + Math.floor(Math.random() * 7); v = Math.random(); v = Math.round(13 + 204 * v * v);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.96) + ')'; g.fillRect(x, y, w, 1);
    }
    for (y = 0; y < 6; y++) { b.fillStyle = 'rgba(0,0,0,' + (0.15 - 0.15 * Math.cos((y + 0.5) / 6 * 6.28318)) + ')'; b.fillRect(0, y, 1, 1); }
  }

  /* ── The event ── in milliseconds. The screen is four strips, one round each
     height the line stops at; TURN is when each one's turn comes. */
  var STOPS = [0.85, 0.70, 0.52, 0.25], EDGES = [0, 0.385, 0.61, 0.775, 1], AT = [0.25, 0.52, 0.70, 0.85], TURN = [3, 2, 1, 0];
  var STEP = 130, SETTLE = 270, FADE = 70, LENGTH = STEP * STOPS.length + SETTLE;

  /* Some rows of a picture, moved sideways, with the edge pixel carried into
     the gap that leaves. */
  function slab(g, src, y, h, dx, W) {
    g.drawImage(src, 0, y, W, h, dx, y, W, h);
    if (dx > 0) g.drawImage(src, 0, y, 1, h, 0, y, dx, h);
    else if (dx < 0) g.drawImage(src, W - 1, y, 1, h, W + dx, y, -dx, h);
  }
  function rows(run, pic, y0, y1, n, kick, field) {
    var g = run.g, q = run.dpr, W = run.cv.width, H = run.cv.height;
    if (y1 <= y0) return;
    if (kick < 0.02) { g.drawImage(pic.all, 0, y0, W, y1 - y0, 0, y0, W, y1 - y0); return; }
    var size = Math.round((7 + 14 * hash(n + 1, field)) * q), reach = 38 * q * Math.min(1.7, Math.max(1, run.box.width / 460));
    for (var y = y0; y < y1;) {
      var row = Math.floor(y / size), h = Math.min(y1, (row + 1) * size) - y, away = Math.abs((y + h / 2) / H - AT[n]);
      /* A few uneven rows slip, most of them close to the line, */
      var slip = hash(row + 9, field) > 0.4 ? (hash(row, field) - 0.5) * kick * (0.3 + 0.7 * Math.exp(-away * 9)) * reach : 0;
      /* with red and cyan either side of where they should be, */
      var ab = kick * 2.4 * q + Math.abs(slip) * 0.16;
      g.fillStyle = '#000'; g.fillRect(0, y, W, h);
      g.globalCompositeOperation = 'lighter';
      slab(g, pic.red, y, h, Math.round(slip + ab), W);
      slab(g, pic.cyan, y, h, Math.round(slip - ab), W);
      g.globalCompositeOperation = 'source-over';
      /* and some lose the signal altogether. Bending a picture only shows where
         it has edges; snow is there whatever is underneath. */
      var gone = hash(row + 3, field + 5) > 0.66 ? Math.min(1, Math.max(0, (kick - 0.12) / 0.38)) * Math.exp(-away * 5) * 0.82 : 0;
      if (gone > 0.02) {
        var sh = Math.max(1, h / q / 2), sw = Math.min(1024, W / q);
        g.globalAlpha = gone;
        g.drawImage(snow, hash(row, field + 2) * (1024 - sw), hash(row, field + 7) * (256 - sh), sw, sh, 0, y, W, h);
        g.globalAlpha = 1;
      }
      y += h;
    }
  }

  /* How far across the card the words reach at a given height. Asked afresh
     every time, because the title is still scrambling. */
  var span = document.createRange();
  function words(run, y) {
    var x = 0, at = run.box.top + y;
    run.type.forEach(function (n) {
      span.selectNodeContents(n);
      [].forEach.call(span.getClientRects(), function (b) { if (b.width && at > b.top - 5 && at < b.bottom + 5) x = Math.max(x, b.right - run.box.left + 16); });
    });
    return Math.min(x, run.box.width);
  }

  var runs = [], raf = 0;
  function draw(run, now) {
    var t = Math.max(0, now - run.t0), g = run.g, W = run.cv.width, H = run.cv.height, q = run.dpr;
    if (t >= LENGTH) return false;
    run.box = run.card.getBoundingClientRect();
    if (!compose(run, run.from, run.a)) return false;
    var b = run.to !== run.from && compose(run, run.to, run.b) ? run.b : run.a;
    var i = Math.floor(t / STEP), on = i < STOPS.length, y = on ? STOPS[i] * run.box.height : 0, field = Math.floor(t / 45) + 1;
    for (var n = 0; n < 4; n++) {
      var y0 = Math.round(EDGES[n] * H), y1 = Math.round(EDGES[n + 1] * H), age = (t - TURN[n] * STEP) / 1000;
      if (age < 0) { rows(run, run.a, y0, y1, n, 0, field); continue; }
      /* The strip opens from the line outwards. */
      var kick = Math.exp(-age * 8), open = 0.42 * (1 - Math.exp(-age * 26));
      var o0 = Math.max(y0, Math.round((AT[n] - open) * H)), o1 = Math.min(y1, Math.round((AT[n] + open) * H));
      rows(run, run.a, y0, o0, n, kick, field);
      rows(run, b, o0, o1, n, kick, field);
      rows(run, run.a, o1, y1, n, kick, field);
      if (kick > 0.02) {
        g.globalAlpha = Math.min(1, kick * 1.3); g.fillStyle = run.beams;
        g.setTransform(1, 0, 0, q / 2, 0, 0); g.fillRect(0, y0 / (q / 2), W, (y1 - y0) / (q / 2)); g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
      }
    }
    /* It only gives way while it is stopped at one height, never creeps back. */
    if (run.stop !== i) { run.stop = i; run.x = 0; }
    var x = run.x = on ? Math.max(run.x, words(run, y)) : 0;
    if (on) {
      /* The line darkens what it crosses, so it reads on white too. */
      [['0,0,0', 0.5, 46], ['255,250,240', 0.3, 12, x * q]].forEach(function (s) {
        var c = y * q, d = s[2] * q, k = g.createLinearGradient(0, c - d, 0, c + d);
        [[0, 0], [0.3, 0.25], [0.5, 1], [0.7, 0.25], [1, 0]].forEach(function (e) { k.addColorStop(e[0], 'rgba(' + s[0] + ',' + s[1] * e[1] + ')'); });
        g.fillStyle = k; g.fillRect(s[3] || 0, c - d, W, d * 2);
      });
    }
    if (LENGTH - t < FADE) {
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = 'rgba(0,0,0,' + (LENGTH - t) / FADE + ')'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    }
    /* The white line itself. */
    run.line.style.left = x + 'px';
    run.line.style.transform = 'translateY(' + Math.round(y) + 'px)';
    run.line.style.opacity = on ? 1 : 0;
    return true;
  }
  function end(run) {
    if (runs.indexOf(run) >= 0) runs.splice(runs.indexOf(run), 1);
    clearTimeout(run.gone);
    run.cv.remove(); run.line.remove();
    if (run.card._signal === run) { run.card._signal = null; run.card.classList.remove('is-cutting'); }
  }
  function tick(now) {
    raf = 0;
    runs.slice().forEach(function (r) { if (!draw(r, now)) end(r); });
    if (runs.length) raf = requestAnimationFrame(tick);
  }

  window.cardSignal = {
    cut: function (card, from, to) {
      if (!source(from)) return;
      textures();
      if (card._signal) end(card._signal);
      var box = card.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      var run = card._signal = { card: card, from: from, to: to, dpr: dpr, t0: performance.now(), ground: getComputedStyle(card).backgroundColor };
      var W = Math.round(box.width * dpr), H = Math.round(box.height * dpr);
      run.cv = canvas(W, H); run.g = run.cv.getContext('2d'); run.beams = run.g.createPattern(beams, 'repeat');
      run.a = { all: canvas(W, H), red: canvas(W, H), cyan: canvas(W, H) };
      run.b = { all: canvas(W, H), red: canvas(W, H), cyan: canvas(W, H) };
      run.cv.className = 'card-signal'; run.cv.setAttribute('aria-hidden', 'true');
      run.line = document.createElement('i'); run.line.className = 'card-line';
      card.insertBefore(run.cv, card.querySelector('.card-ov'));
      card.insertBefore(run.line, card.querySelector('.card-info'));
      run.type = card.querySelectorAll('.card-name,.card-desc');
      card.classList.add('has-signal', 'is-cutting');
      if (!draw(run, run.t0)) { end(run); return; }
      runs.push(run);
      if (!raf) raf = requestAnimationFrame(tick);
    },
    /* Left half way through: hold what is showing and let it fade off the
       thumbnail, rather than finish a change nobody is there for. */
    stop: function (card) {
      var run = card._signal;
      if (!run || run.gone) return;
      if (runs.indexOf(run) >= 0) runs.splice(runs.indexOf(run), 1);
      run.line.remove(); run.cv.style.opacity = 0;
      run.gone = setTimeout(function () { end(run); }, 260);
    }
  };

  /* Have the snow drawn and the thumbnails decoded before the first hover: under
     the boot screen, or as the grid comes near on a visit without one. */
  function warm() { textures(); grid.querySelectorAll('.card-bg').forEach(source); }
  window.cardSignal.warm = warm;
  new IntersectionObserver(function (es, ob) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    ob.disconnect();
    (window.requestIdleCallback || setTimeout)(warm);
  }, { rootMargin: '600px' }).observe(grid);
})();
