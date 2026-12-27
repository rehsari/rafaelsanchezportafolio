/* ═══════════════════════════════════════════════════════════════════════
   REEL — plays the site's silent clips, on phones too. Both pages.

   An iPhone in Low Power Mode will not start a video by itself, however
   muted. Safari leaves it on its first frame under a large play button that
   can't be relied on to hide. (Instagram's own browser has no such rule,
   which is why the same page played from a link there.)

   The rule is about videos, not pictures, and Safari will show an mp4 as a
   picture: moving, silent, looping. So when a clip is refused, a picture of
   the same file takes its place, and the play button goes with the video.
   A browser that can't do that is left with the poster.

     Reel.refused            this browser is not starting videos right now
     Reel.play(video)        start a silent clip, or put its picture up
     Reel.picture(src, still) an <img> that shows the still, then the clip
     Reel.scan(root, pane)    look after every autoplaying clip in there, and every
                             <video data-reel>, which is only fetched as it nears
                             the screen; pane is what scrolls, if not the page
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var Reel = window.Reel = { refused: false }, minded = [], asked = [];
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  function srcOf(v) { var s = v.querySelector('source'); return v.getAttribute('src') || (s && s.getAttribute('src')) || v.getAttribute('data-src') || ''; }

  Reel.picture = function (src, poster) {
    var im = document.createElement('img'), film = new Image();
    im.alt = ''; im.decoding = 'async';
    if (poster) im.src = poster;
    im.roll = function () {
      if (im.rolling) return;
      im.rolling = true;
      film.onload = function () { im.src = src; };       /* not until it is all here: no blank between */
      film.src = src;
    };
    return im;
  };

  /* The picture takes the video's place in the page: its class, its inline
     style, its crop, and the share of its parent it was filling. */
  function standIn(v) {
    if (v._stand || !srcOf(v) || !v.parentNode) return;
    var im = v._stand = Reel.picture(srcOf(v), v.getAttribute('poster')), cs = getComputedStyle(v), p = v.parentNode;
    im.className = v.className; im.style.cssText = v.style.cssText;
    im.alt = v.getAttribute('aria-label') || '';
    var wide = !p.clientWidth || Math.abs(v.offsetWidth - p.clientWidth) < 2, tall = p.clientHeight && Math.abs(v.offsetHeight - p.clientHeight) < 2;
    im.style.objectFit = cs.objectFit; im.style.objectPosition = cs.objectPosition; im.style.display = 'block';
    im.style.maxHeight = cs.maxHeight; im.style.aspectRatio = cs.aspectRatio;
    if (wide) im.style.width = '100%';
    if (tall) im.style.height = '100%';
    if (cs.position === 'absolute') { im.style.position = 'absolute'; im.style.inset = '0'; }
    var fig = v.closest('.vfig');
    if (fig) fig.classList.add('is-picture');            /* nothing to pause */
    p.insertBefore(im, v.nextSibling);
    v.pause(); v.removeAttribute('autoplay'); v.style.display = 'none';
    near.observe(im);
  }
  /* The file is only fetched as the picture comes up to the screen. */
  var near = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); if (!still.matches) e.target.roll(); } });
  }, { rootMargin: '300px' });

  function refuse() {
    if (Reel.refused) return;
    Reel.refused = true;
    minded.forEach(standIn); minded = [];
    asked.forEach(function (f) { f(); });
  }
  Reel.onrefuse = function (f) { asked.push(f); };

  Reel.play = function (v) {
    if (Reel.refused) { standIn(v); return Promise.resolve(); }
    v.muted = true;
    /* Asking a video to play drops its poster at once, frame or no frame.
       Kept behind it, there is no gap on the way to the first one. */
    if (v.poster && !v.style.backgroundImage) v.style.background = 'url("' + v.poster + '") ' + getComputedStyle(v).objectPosition + ' / cover no-repeat';
    var p = v.play();
    return p && p.catch ? p.catch(function (e) { if (e && e.name === 'NotAllowedError') { refuse(); standIn(v); } }) : Promise.resolve();
  };

  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (!v.isConnected) { seen.unobserve(v); return; }
      v._seen = e.isIntersecting;
      if (Reel.refused) { seen.unobserve(v); return; }
      if (e.isIntersecting) { if (v.paused && !still.matches) Reel.play(v); } else if (!v.paused) v.pause();
    });
  }, { threshold: 0.05 });

  var ahead = null;
  function fetchSoon(pane) {
    if (ahead) ahead.disconnect();
    ahead = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (!e.isIntersecting) return;
        ahead.unobserve(v);
        if (Reel.refused || still.matches || v.preload === 'auto') return;
        v.preload = 'auto';
        if (v.paused && v.readyState < 3) v.load();
      });
    }, { root: pane || null, rootMargin: '900px 0px' });
    return ahead;
  }

  Reel.scan = function (root, pane) {
    var soon = fetchSoon(pane);
    minded = minded.filter(function (v) { return v.isConnected; });
    [].forEach.call(root.querySelectorAll(Reel.refused ? 'video' : 'video[autoplay],video[data-reel]'), function (v) {
      if (v.controls) return;
      if (Reel.refused) { standIn(v); return; }
      minded.push(v); seen.observe(v);
      if (v.hasAttribute('data-reel')) soon.observe(v);
    });
  };

  /* Coming back to the tab, a phone leaves everything paused. */
  function wake() { if (!document.hidden && !Reel.refused) minded.forEach(function (v) { if (v.isConnected && v._seen && v.paused && !still.matches) Reel.play(v); }); }
  document.addEventListener('visibilitychange', wake);
  addEventListener('pageshow', wake);

  /* Find out before anything is on screen: ask a clip of nothing to play. */
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || /^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
    var ask = document.createElement('video');
    ask.muted = true; ask.playsInline = true; ask.setAttribute('playsinline', ''); ask.setAttribute('muted', '');
    ask.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMrbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAAZAAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAlV0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAAZAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAGQAAAAAAABAAAAAAHNbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAEABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABeG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAThzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2Mi4yOC4xMDEgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAK/+EAFmdCwArZHsBEAAADAAQAAAMAKDxImSABAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAADLwAAAAAAAAABhzdHRzAAAAAAAAAAEAAAACAAAIAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAACAAAAAQAAABxzdHN6AAAAAAAAAAAAAAACAAACgwAAAAkAAAAUc3RjbwAAAAAAAAABAAADWwAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjIuMTIuMTAxAAAACGZyZWUAAAKUbWRhdAAAAnAGBf//bNxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjUgcjMyMjMgMDQ4MGNiMCAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjUgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDE6MHgxMTEgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTAgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MCB3ZWlnaHRwPTAga2V5aW50PTI1MCBrZXlpbnRfbWluPTUgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD00MCByYz1jcmYgbWJ0cmVlPTEgY3JmPTIzLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAwAIAAAAALZYiEBDyYoAA0G4AAAAAFQZo4H+o=';
    var a = ask.play();
    if (a && a.catch) a.catch(function (e) { if (e && e.name === 'NotAllowedError') refuse(); });
  }
})();
