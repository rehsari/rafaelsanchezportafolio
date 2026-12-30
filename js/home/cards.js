/* The cards' films, fetched one at a time and top to bottom, so they never
   crowd out the thumbnails or each other. The boot screen opens the queue once
   the thumbnails are in; a card that is nearly on screen skips it. The video
   element does its own fetching: a fetch() beside it downloads the file twice.
   They are marked data-reel, not autoplay, which would start all of them the
   moment the page is read, whatever preload says. */
var cardFilms = (function() {
  var line = [], busy = null, opened = false, conn = navigator.connection;
  var thrifty = !!conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''));
  function get(v) {
    if (v.preload === 'auto') return;
    v.preload = 'auto';
    if (v.paused && v.readyState < 3) v.load();
  }
  function next() {
    if (!opened || busy || !line.length) return;
    var v = busy = line.shift(), timer;
    function done() { if (busy === v) { clearTimeout(timer); busy = null; next(); } }
    if (v.readyState >= 4) { done(); return; }
    v.addEventListener('canplaythrough', done, { once: true });
    timer = setTimeout(done, 8000);          /* one that never comes holds nobody up */
    get(v);
  }
  return {
    add: function(v) { if (!thrifty) { line.push(v); next(); } },
    get: get,
    open: function() { opened = true; next(); }
  };
})();

/* The nav's "Selected Work" link scrolls to the grid rather than jumping, and
   offsets for the fixed nav so the section label isn't hidden under the bar. */
document.querySelectorAll('.nav-links a[href="#works"], .mobile-menu a[href="#works"]').forEach(function(a) {
  a.addEventListener('click', function(e) {
    e.preventDefault();
    var el = document.getElementById('works');
    var navH = document.getElementById('mainnav').offsetHeight;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: el.offsetTop - navH, behavior: reduced ? 'auto' : 'smooth' });
  });
});

/* ═══════════════════════════════
   TITLE SCRAMBLE ON CARD HOVER
═══════════════════════════════ */
var CHARS = '!<>-_\\/[]{}=+*^?#$%@&ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
/* Video thumbnails — play only when visible, pause when off screen */
var cardVideos = document.querySelectorAll('video.card-bg, .card-bg video');
/* ═══════════════════════════════
   CARD HOVER PREVIEW
   Two jobs, both pointer-only:

   1. Measure --desc-h so the CSS can lift the lockup by exactly the height
      of its own description. The sentence wraps differently on a span 3 than
      on a span 8, and differently again once Space Mono swaps in, so this is
      measured and re-measured, never hardcoded.

   2. Rotate a short playlist of clips under the hovered card.

   ── WHICH MEDIA QUALIFIES (the threshold, for future projects) ──
   A clip earns a place in a card playlist only if all of these hold:

     ASPECT   width / height <= 1.10. Square or taller. A wide asset is a
              banner, a deck slide or a full desktop capture; cropping one
              into a card throws away the half that carried the point.
              RELAXED TIER: where the strict gate leaves a project with
              fewer than two items, <= 1.25 is allowed. Shiroi Black's
              lettering clip (1.23) and DreamWave's editor (1.18) come in
              this way, and at those ratios the crop is actually gentler
              than a square's, because the cards themselves are landscape.
              Nothing above 1.25 is used anywhere.
     SUBJECT  filename does not read as layout rather than product:
              overview / banner / header / hero / strip / collage /
              presentation / world / scope / demo.
     WEIGHT   <= 2400 KB. Nothing here loads until first hover, but one
              hover should not cost more than a scroll.
     RESOLUTION  short edge >= 700px, or it goes soft on a feature card.

   NOTE ON MEASURING: `mdls` prints kMDItemPixelHeight before
   kMDItemPixelWidth. Read the ratio off videoWidth/videoHeight in the
   browser before trusting it, or the gate inverts.

   Then the mix:
     - Video first. Images fill in, at most one per three-item playlist, and
       only where the still earns it (Her-Way's transit photo is the only
       frame in that project showing the place instead of the interface).
     - ESCAPE HATCH: a project with fewer than two qualifying videos falls
       back to images and ignores the mix rule — ModuleCraft has no footage
       at all. A project with fewer than two qualifying items of any kind
       gets no playlist and keeps its single thumbnail.

   ── TIMING ──
   2500ms per clip with a 600ms crossfade. Long enough to read one moment,
   short enough that a typical two-second hover only ever sees part of the
   set, which is the point: the card should raise a question, not answer it.
═══════════════════════════════ */

/* ── TOP TRIM ──────────────────────────────────────────────────
   Rows to drop off the top of a clip, keyed by filename. Every
   DreamWave capture begins with a light grey band — the host page
   showing above the app, caught by the recorder — running the
   full width of the first rows.

   It only shows up on the CARD, which crops from the top edge
   down, so the band lands right on the card's top edge as a grey
   line. The case study doesn't need this: it shows each clip
   whole, with the band too small to read at that size, and
   touching it there changed framing that was already right.

   Each number is measured off that clip's own first frame: the
   count of rows before the dark viewport starts, so the band goes
   and no part of the interface goes with it. Re-measure if a clip
   is re-exported. These are the only captures with the band in
   them — Callisto's are clean, its card needed framing instead. */
var MEDIA_TOP_TRIM = {
  'dreamwave-demo.mp4':      10,
  'dreamwave-flow-01.mp4':   9,
  'dreamwave-flow-02.mp4':   9,
  'dreamwave-flow-03.mp4':   9,
  'dreamwave-moment-01.mp4': 8,
  'dreamwave-moment-03.mp4': 9
};
function mediaTopTrim(src) {
  return MEDIA_TOP_TRIM[String(src || '').split('/').pop()] || 0;
}

(function() {
  /* js/signal.js brings the first clip in. It loads before this and is simply
     not there on anything that can't run it, where the fade below does it. */
  var signal = window.cardSignal;
  function arrive(card, state) {
    if (!signal || state.arrived || !card.classList.contains('is-previewing') || state.index < 0) return;
    state.arrived = true;
    signal.cut(card, card.querySelector('.card-bg'), state.nodes[state.index]);
  }

  var PREVIEWS = {
    /* 3 videos, 1080x1080 — the tab, the org page, the testimonials. */
    resources:   ['videos/snap-entry-points.mp4', 'videos/snap-resources-tab.mp4', 'videos/snap-testimonials.mp4'],
    /* Receipt scan first: it is the part of Pantri nobody expects. */
    pantri:      ['videos/pantri-checkout.mp4', 'videos/pantri-cooking.mp4', 'videos/pantri-freshness.mp4'],
    pixelgame:   ['videos/callisto-moment-dash.mp4?v=2', 'videos/callisto-moment-build.mp4?v=2', 'videos/callisto-moment-floor.mp4?v=2'],
    nibble:      ['videos/nibble-flow-01.mp4', 'videos/nibble-flow-02.mp4', 'videos/nibble-flow-03.mp4'],
    /* The one still in a video playlist — see the mix note above. */
    herway:      ['videos/herway-moment-01.mp4', 'images/herway-moment-02.jpg', 'videos/herway-moment-05.mp4'],
    /* One look per clip, so every change of look is the playlist's own
       dissolve and never a hard cut. The pose eases there and back inside each,
       and the grey edge is already cropped off, so none needs a top trim. */
    dreamwave:   ['videos/dreamwave-card-tape.mp4', 'videos/dreamwave-card-comic.mp4', 'videos/dreamwave-card-pixel.mp4', 'videos/dreamwave-card-neon.mp4'],
    /* Relaxed tier for the lettering clip, which is also the thumbnail, so the
       folded render, the only qualifying still, goes first. */
    shiroiblock: ['images/shiroi-folded-card.jpg', 'images/shiroi-thumb.mp4'],
    /* Its own pages at 960px wide, no laptop, so the words can be read. All
       three open on a photo with the headline in the same place and drift at
       the same speed, so a dissolve changes the page and nothing jumps. */
    blocal:      ['videos/blocal-card-home.mp4', 'videos/blocal-card-directory.mp4', 'videos/blocal-card-events.mp4'],
    /* Escape hatch: no footage at all. Chair in use, then how it was made. */
    modulecraft: ['images/modulecraft-outdoor.jpg', 'images/modulecraft-lasercut.jpg', 'images/modulecraft-pieces.jpg']
  };

  var HOLD_MS = 2500;
  var FADE_MS = 600;

  if (!window.matchMedia) return;
  var touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;

  var cards = Array.prototype.slice.call(document.querySelectorAll('.pcard'));
  if (!cards.length) return;

  /* ── 1. Lockup lift height, and the eyebrow height it collapses by ── */
  function measure(card) {
    var desc = card.querySelector('.card-desc');
    if (desc) card.style.setProperty('--desc-h', desc.offsetHeight + 'px');

    var cat = card.querySelector('.card-cat');
    /* Skip a hovered card: its eyebrow is mid-collapse and would measure 0,
       which would freeze it closed for good. */
    if (cat && !card.matches(':hover')) {
      /* Drop the variable first so height falls back to auto — otherwise this
         just reads back the value set on the previous pass and never picks up
         the webfont's real metrics. */
      card.style.removeProperty('--cat-h');
      card.style.setProperty('--cat-h', cat.offsetHeight + 'px');
    }
  }
  cards.forEach(measure);
  /* Space Mono changes the wrap, so the first measurement is provisional. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function() { cards.forEach(measure); });
  }
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function(entries) {
      entries.forEach(function(entry) {
        var card = entry.target.closest('.pcard');
        /* Only .card-desc is observed, and it does not resize on hover, so
           this fires on viewport changes — where the eyebrow's clamped size
           has moved too and needs re-reading. */
        if (card) measure(card);
      });
    });
    cards.forEach(function(card) {
      var desc = card.querySelector('.card-desc');
      if (desc) ro.observe(desc);
    });
  }

  /* ── 2. Clip rotation ──
     Looping video is decorative motion, so reduced-motion and metered or
     slow connections get the lockup reveal and nothing else. */
  var conn = navigator.connection;
  var clips = !matchMedia('(prefers-reduced-motion: reduce)').matches &&
              !(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));

  /* ── No pointer, no hover ──
     On a phone the card passing the middle of the screen is the one being
     looked at, so that is the one that comes alive: same line, same clips,
     same sentence as a hover. It has to stay there a moment first, so
     scrolling past sets nothing off. */
  if (touch) {
    var middle = [], panel = document.getElementById('modal');
    var on = function(card) {
      card.classList.add('is-live');
      if (clips) enter(card);
    };
    var off = function(card) {
      clearTimeout(card._live);
      if (!card.classList.contains('is-live')) return;
      card.classList.remove('is-live');
      leave(card);
    };
    var settle = function(card) { clearTimeout(card._live); card._live = setTimeout(on, 220, card); };
    var idle = function() { return panel.classList.contains('open') || document.hidden; };
    var line = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        middle = middle.filter(function(c) { return c !== e.target; });
        if (!e.isIntersecting) { off(e.target); return; }
        middle.push(e.target);
        if (!idle()) settle(e.target);
      });
    }, { rootMargin: '-52% 0px -47.9% 0px' });
    cards.forEach(function(card) { line.observe(card); });
    /* Nothing runs behind an open case study, or in a tab nobody is on. */
    var check = function() { middle.forEach(idle() ? off : settle); };
    new MutationObserver(check).observe(panel, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', check);
    /* Refused part-way: build the stack again out of pictures. */
    if (clips) Reel.onrefuse(function() {
      cards.forEach(function(card) {
        var state = states.get(card), wrap = card.querySelector('.card-preview');
        if (!state) return;
        off(card); clearTimeout(state.teardown); states.delete(card); wrap.remove();
      });
      check();
    });
  }
  if (!clips) return;

  function isVideo(src) { return /\.mp4(?=\?|$)/i.test(src); }

  /* Lift a clip so its dead top rows clear the card.

     object-fit: cover scales the source by whichever of the two ratios is
     larger, and that same factor turns a count of source rows into rendered
     pixels. A negative length in object-position then offsets the image's top
     edge from the box's, which hides exactly that much.

     That alone is only safe when the clip overflows the card vertically, and
     it doesn't always: the cards are different widths, so a clip can end up
     cropped side to side and fitted top to bottom, with no spare height at
     all. Lifting it then just opens a gap along the bottom edge. Where that
     would happen, scale the picture up from the top by the shortfall — under
     1% — so there is something to lift into. Both are read off the element,
     so this stays right at every breakpoint and card size. */
  function applyTrim(v) {
    var rows = +v.dataset.trim;
    var vw = v.videoWidth || v.naturalWidth, vh = v.videoHeight || v.naturalHeight;
    if (!rows || !vw || !vh) return;
    var w = v.clientWidth, h = v.clientHeight;
    if (!w || !h) return;
    var cover = Math.max(w / vw, h / vh);
    var fill  = cover * (vh - rows);
    var grow  = fill < h ? h / fill : 1;
    v.style.objectPosition  = '50% ' + (-(rows * cover)).toFixed(2) + 'px';
    v.style.transform       = grow > 1 ? 'scale(' + grow.toFixed(5) + ')' : '';
    v.style.transformOrigin = '50% 0%';
  }

  addEventListener('resize', function() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.card-preview [data-trim]'), applyTrim);
  });

  function buildStack(card, list) {
    var wrap = document.createElement('div');
    wrap.className = 'card-preview';
    var nodes = list.map(function(src) {
      if (!isVideo(src)) {
        var img = document.createElement('div');
        img.style.backgroundImage = 'url("' + src + '")';
        wrap.appendChild(img);
        return img;
      }
      if (Reel.refused) {
        var film = Reel.picture(src, src.replace(/\.mp4(?=\?|$)/i, '-poster.jpg'));
        film.dataset.trim = mediaTopTrim(src) || '';
        film.addEventListener('load', function() { applyTrim(film); });
        wrap.appendChild(film);
        return film;
      }
      var v = document.createElement('video');
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      /* The poster gives the crossfade something to land on while the clip
         is still buffering, so a first hover never dissolves into black. */
      v.poster = src.replace(/\.mp4(?=\?|$)/i, '-poster.jpg');
      v.preload = 'none';
      /* Lift the picture by exactly the height those dead rows occupy once
         the clip has been scaled to cover the card, so the band sits just
         above the top edge and nothing else moves. A negative length in
         object-position is the whole trick: it offsets the image's top edge
         from the box's, which is precisely what's wanted and leaves the
         layout, the fit and the hover zoom alone.

         The offset is in rendered pixels, so it depends on the card's size
         and has to be recomputed when that changes. */
      var trim = mediaTopTrim(src);
      if (trim) {
        v.dataset.trim = trim;
        v.addEventListener('loadedmetadata', function() { applyTrim(v); });
      }
      v.src = src;
      wrap.appendChild(v);
      return v;
    });
    /* Before the gradient so the wash still sits over the clip, after the
       thumbnail so it covers it. */
    card.insertBefore(wrap, card.querySelector('.card-ov'));
    return nodes;
  }

  /* Pull the next clip while the current one plays — the crossfade only
     looks like a dissolve if both sides already have pixels. */
  function warm(node) {
    if (node.tagName === 'VIDEO') {
      if (node.preload !== 'auto') { node.preload = 'auto'; node.load(); }
    } else if (node.roll) {
      node.still = node; node.roll();
    } else if (!node.dataset.warm) {
      node.dataset.warm = '1';
      var url = /url\("(.+)"\)/.exec(node.style.backgroundImage);
      if (url) { node.still = new Image(); node.still.src = url[1]; }
    }
  }

  var states = new WeakMap();

  function step(card, state, force) {
    var prev = state.index;
    var next = (state.index + 1) % state.nodes.length;
    var node = state.nodes[next];

    /* Never hand the card to a clip that has nothing to paint yet. An
       unbuffered <video> renders its poster, so the rotation would cut from
       live footage to a still frame and sit there for as long as the file
       takes to arrive — which is the thumbnail flash. warm() only reaches one
       step ahead, and on the heavier captures that head start isn't enough.
       So stay on the clip that is already playing, and swap the moment there
       is a real frame to swap to. The timeout is a floor, not a target: if
       the file is genuinely that slow the poster is the honest fallback, and
       the rotation shouldn't stall on it forever. */
    if (!force && !touch && node.tagName === 'VIDEO' && node.readyState < 2) {
      warm(node);
      clearTimeout(state.timer);
      clearTimeout(state.wait);
      var resume = function(timedOut) {
        clearTimeout(state.wait);
        node.removeEventListener('loadeddata', onData);
        if (state.hovering) step(card, state, timedOut === true);
      };
      var onData = function() { resume(false); };
      node.addEventListener('loadeddata', onData);
      state.wait = setTimeout(function() { resume(true); }, 1500);
      return;
    }

    state.index = next;
    if (prev >= 0) {
      /* Hand the outgoing clip to the layer below and let it sit there at full
         opacity until the incoming one has finished covering it. */
      var outgoing = state.nodes[prev];
      outgoing.classList.remove('is-active');
      outgoing.classList.add('is-prev');
      setTimeout(function() {
        /* Guard: on a fast rotation this node may already be on top again. */
        if (!outgoing.classList.contains('is-active')) outgoing.classList.remove('is-prev');
      }, FADE_MS);
    }
    node.classList.remove('is-prev');
    node.classList.add('is-active');
    arrive(card, state);

    if (node.tagName === 'VIDEO') {
      /* Only if it has moved: a seek, even to where it already is, leaves the
         clip with no frame to show, and enter() then sat out its full 700ms. */
      if (node.currentTime) node.currentTime = 0;
      Reel.play(node);
    }
    /* Stop decoding whatever just faded out. */
    if (prev >= 0 && state.nodes[prev].tagName === 'VIDEO') {
      var out = state.nodes[prev];
      setTimeout(function() {
        if (!out.classList.contains('is-active')) out.pause();
      }, FADE_MS);
    }
    warm(state.nodes[(state.index + 1) % state.nodes.length]);

    clearTimeout(state.timer);
    state.timer = setTimeout(function() { step(card, state); }, HOLD_MS);
  }

  function enter(card) {
    var state = states.get(card);
    if (!state) {
      var list = PREVIEWS[card.getAttribute('data-project')];
      if (!list || list.length < 2) return;
      state = { nodes: buildStack(card, list), index: -1, timer: null, teardown: null };
      states.set(card, state);
    }
    clearTimeout(state.teardown);
    state.hovering = true;
    state.index = -1;
    step(card, state);

    /* Hold the fade-in until there is a real frame to show. Until then the
       card's own thumbnail stays visible, so a cold hover reads as a slower
       dissolve rather than a flash of nothing. */
    var first = state.nodes[0], video = first.tagName === 'VIDEO';
    if (!video) warm(first);
    if (video ? first.readyState < 2 : !(first.still.complete && first.still.naturalWidth)) {
      var show = function() { if (state.hovering) { card.classList.add('is-previewing'); arrive(card, state); } };
      (video ? first : first.still).addEventListener(video ? 'loadeddata' : 'load', show, { once: true });
      setTimeout(show, 700);
    } else {
      card.classList.add('is-previewing');
      arrive(card, state);
    }
    /* The clip is still on its way: the line runs over the thumbnail alone, so
       the card answers the pointer at once either way. */
    if (signal && !state.arrived) signal.cut(card, card.querySelector('.card-bg'), card.querySelector('.card-bg'));
  }

  function leave(card) {
    var state = states.get(card);
    if (!state) return;
    state.hovering = false;
    clearTimeout(state.timer);
    clearTimeout(state.wait);
    card.classList.remove('is-previewing');
    state.arrived = false;
    if (signal) signal.stop(card);
    /* Let the stack finish fading before tearing it down, otherwise the last
       clip visibly cuts out mid-fade. */
    state.teardown = setTimeout(function() {
      state.nodes.forEach(function(node) {
        node.classList.remove('is-active');
        node.classList.remove('is-prev');
        if (node.tagName === 'VIDEO') { node.pause(); node.currentTime = 0; }
      });
      state.index = -1;
    }, 520);
  }

  /* A card that scrolls under a resting pointer has not been pointed at. Told
     apart by waiting for the page to be still, so scrolling past the grid
     draws nothing and fetches nothing. */
  var scrolledAt = -1e9, QUIET = 120;
  addEventListener('scroll', function() { scrolledAt = performance.now(); }, { passive: true });
  function onHover(card, on, off) {
    var timer = 0, live = false;
    function settle() {
      var still = performance.now() - scrolledAt;
      if (still < QUIET) { timer = setTimeout(settle, QUIET - still + 10); return; }
      live = true; on();
    }
    card.addEventListener('pointerenter', function() { clearTimeout(timer); settle(); });
    card.addEventListener('pointerleave', function() { clearTimeout(timer); if (live) { live = false; off(); } });
  }

  if (!touch) cards.forEach(function(card) {
    if (!PREVIEWS[card.getAttribute('data-project')]) {
      /* No clips to change to: the line, and the thumbnail as it was. */
      var bg = card.querySelector('.card-bg');
      if (signal && bg) {
        onHover(card, function() { signal.cut(card, bg, bg); }, function() { signal.stop(card); });
      }
      return;
    }
    onHover(card, function() { enter(card); }, function() { leave(card); });
  });
})();

function setVideoSpeed(v) {
  var src = v.src || v.getAttribute('src') || '';
  if (src.indexOf('callisto') !== -1 || src.indexOf('shiroi') !== -1 || src.indexOf('nibble-home') !== -1) {
    v.playbackRate = 1;
  } else if (src.indexOf('glitterbomb') !== -1) {
    v.playbackRate = 1;
  } else {
    v.playbackRate = 1.5;
  }
}

if ('IntersectionObserver' in window) {
  var videoObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      var v = entry.target;
      v._onscreen = entry.isIntersecting;
      if (entry.isIntersecting && !window.pageCovered) {
        if (v.duration && v.currentTime >= v.duration - 0.3) v.currentTime = 0;
        Reel.play(v).then(function() { setVideoSpeed(v); });
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.1 });
  var filmObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (!entry.isIntersecting) return;
      filmObserver.unobserve(entry.target);
      cardFilms.get(entry.target);
    });
  }, { rootMargin: '400px 0px' });

  cardVideos.forEach(function(v) {
    if (isTouchDevice) return;                       /* js/reel.js plays them there */

    /* Desktop: played by the IntersectionObserver, looped below */
    v.removeAttribute('loop');

    cardFilms.add(v);
    filmObserver.observe(v);
    v.addEventListener('loadedmetadata', function() {
      v.currentTime = 0.001;
    });
    v.addEventListener('ended', function() {
      v.currentTime = 0;
      v.play().catch(function(){});
    });
    v.addEventListener('timeupdate', function() {
      if (v.duration && v.currentTime >= v.duration - 0.2) {
        v.currentTime = 0;
        v.play().catch(function(){});
      }
    });
    videoObserver.observe(v);
  });
} else {
  /* Fallback for browsers without IntersectionObserver */
  cardVideos.forEach(function(v) {
    v.playbackRate = 2;
    v.addEventListener('loadedmetadata', function() { v.playbackRate = 2; });
  });
}

if (isTouchDevice) Reel.scan(document.querySelector('.projects-grid'));

/* An open case study covers the whole page, so everything moving behind it
   rests: the hero's two shaders, the backdrop and the cards' films. It stops
   once the panel has finished sliding in, and is going again before the panel
   starts to leave. */
(function() {
  var panel = document.getElementById('modal'), timer;
  function rest() {
    window.pageCovered = true;
    if (window.heroMetal) window.heroMetal.setSpeed(0);
    if (!isTouchDevice) cardVideos.forEach(function(v) { v.pause(); });
  }
  function wake() {
    if (!window.pageCovered) return;
    window.pageCovered = false;
    if (window.startHeroMetal) window.startHeroMetal();
    if (window.startBackdrop) window.startBackdrop();
    if (!isTouchDevice) cardVideos.forEach(function(v) {
      if (v._onscreen) Reel.play(v).then(function() { setVideoSpeed(v); });
    });
  }
  new MutationObserver(function() {
    clearTimeout(timer);
    if (panel.classList.contains('open')) timer = setTimeout(rest, 750); else wake();
  }).observe(panel, { attributes: true, attributeFilter: ['class'] });
})();

function scramble(el) {
  var orig = el.getAttribute('data-orig') || el.textContent;
  el.setAttribute('data-orig', orig);
  /* A fast re-hover would otherwise start a second interval on top of the
     first: both write frames to the same node, and whichever finishes first
     drops .is-scrambling while the other is still running — exactly when the
     wrap bug comes back. One run per element. */
  if (el._scrambleIv) clearInterval(el._scrambleIv);
  el.classList.add('is-scrambling');
  var frame = 0, total = 14;
  el._scrambleIv = setInterval(function() {
    el.textContent = orig.split('').map(function(ch, i) {
      if (ch === ' ' || ch === '—' || ch === '/') return ch;
      if (i < (frame / total) * orig.length) return orig[i];
      return CHARS[Math.floor(Math.random() * CHARS.length)];
    }).join('');
    frame++;
    if (frame > total) {
      clearInterval(el._scrambleIv);
      el._scrambleIv = null;
      el.textContent = orig;
      el.classList.remove('is-scrambling');
    }
  }, 28);
}
/* Never on touch: a phone sends this on the way to a tap, sees the page change
   under it, takes it for a menu opening, and holds the tap back. */
if (!isTouchDevice) document.querySelectorAll('.pcard').forEach(function(card) {
  card.addEventListener('mouseenter', function() {
    var n = card.querySelector('.card-name');
    if (n) scramble(n);
  });
});
