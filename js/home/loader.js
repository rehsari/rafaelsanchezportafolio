/* The boot screen, which js/rcs-boot.js draws. First in the body, so it is up
   while everything under it is still arriving. */
(function () {
  if (window.rcsSkipBoot || !window.RCSBoot) return;

  /* ── The lettering on the glass ──
     The chrome is drawn live by a shader, on a canvas nothing else can read, so
     the loader never had the real letters to work with. This is them: the still
     of that same metal, taken at the moment it starts from, with the name, the
     outline row and the line under it over the top. */
  var lettering = (function () {
    var svg, pic, art = {}, asked = {};

    function bake(el, w, h, done) {
      el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      el.setAttribute('width', w); el.setAttribute('height', h);
      [].forEach.call(el.querySelectorAll('.lk-glitch, animateTransform'), function (n) { n.remove(); });
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'), g = c.getContext('2d');
        c.width = w; c.height = h; g.drawImage(im, 0, 0, w, h);
        done(c); RCSBoot.touch();
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el));
    }
    function need(kind) {
      var r = svg.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * k), h = Math.round(r.height * k);
      var key = kind + w; if (!w || asked[key]) return; asked[key] = 1;
      var el = svg.cloneNode(true);
      el.querySelector('.lk-name-wrap').setAttribute('fill', getComputedStyle(svg.querySelector('.lk-name-wrap')).fill);
      if (kind === 'metal') [].forEach.call(el.querySelectorAll('.lk-art > g:not(.lk-flat):not(.rs-designer)'), function (n) { n.remove(); });
      bake(el, w, h, function (c) { art[kind] = c; });
    }
    return {
      paint: function (ctx, images) {
        if (!svg) {                  /* not there until that much of the page has been read */
          svg = document.querySelector('svg.lockup'); pic = document.querySelector('.lk-still');
          if (!pic) { svg = null; return; }
          pic.addEventListener('load', function () { RCSBoot.touch(); });
        }
        var metal = images && pic.complete && pic.naturalWidth, kind = metal ? 'metal' : 'flat', r = svg.getBoundingClientRect(), m;
        need(kind);
        if (metal) { m = pic.getBoundingClientRect(); ctx.drawImage(pic, m.left, m.top, m.width, m.height); }
        if (art[kind]) ctx.drawImage(art[kind], r.left, r.top, r.width, r.height);
      }
    };
  })();

  /* Both of the page's canvases, once: each holds one still frame until the
     glass goes. A WebGL canvas can only be read in the turn it was drawn. */
  function backdrop(ctx, W, H) {
    var back = document.getElementById('bg-canvas');
    if (back && back.width) {
      ctx.globalAlpha = parseFloat(getComputedStyle(back).opacity);
      ctx.drawImage(back, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (window.heroCRT) window.heroCRT.paintOnce();
    var field = document.querySelector('#hero-crt > canvas');
    if (field && field.width && field.offsetParent) {
      var r = field.getBoundingClientRect();
      ctx.drawImage(field, r.left, r.top, r.width, r.height);
    }
  }

  RCSBoot.init({
    background: '#080808',           /* --bg */
    /* Whichever face the titles use has to be in before the picture is
       painted, or every heading reflows a beat after the glass goes. */
    fonts: ['500 20px "Barlow Condensed"', '40px "dharma-gothic-e"', '40px "Bebas Neue"', '12px "Space Mono"'],
    /* The hero's heavy parts are worth waiting for, so readiness is wired by
       hand, in js/home/ready.js. maxWait is the backstop if any of it never resolves. */
    autoReady: false,
    maxWait: 5,
    drawBackground: backdrop,
    drawOver: function (ctx, W, H, images) { lettering.paint(ctx, images); },

    /* The glass is about to go, and everything held still under it picks up
       from the frame that is on it. */
    onReveal: function () {
      window.rcsRevealed = true;
      if (window.startHeroMetal) window.startHeroMetal();
      if (window.startBackdrop) window.startBackdrop();
      if (window.startHeroCRT) window.startHeroCRT();
    },
    /* On a very slow line the glass can go before the rest of the page has been
       read; js/home/ready.js then does this itself. */
    onDone: function () { if (window.afterBoot) afterBoot(); }
  });
})();
