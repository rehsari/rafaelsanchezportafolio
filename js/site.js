/* What both pages do: the nav, the menu, focus rings, reveals, the text tear and
   the email address. Loaded once the page's own markup is in, and before that
   page's scripts, which use isTouchDevice, siteHref and buildGlitch. */
var isTouchDevice = !matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ═══════════════════════════════
   INPUT MODALITY
   Which focus rings the stylesheet is allowed to draw.

   :focus-visible is the obvious tool and it is the wrong one for the two
   places that move focus in code. Safari counts a programmatic focus() as a
   keyboard focus, so the ring meant for keyboard users was showing up after
   an ordinary mouse click: on the lightbox close button the moment it opened,
   and on the gallery cell the lightbox hands focus back to when it closes.
   Chrome hides it because it carries the last real interaction forward.

   So the modality is tracked here, and those rings are gated on
   html.nav-keys. Nobody navigating by key loses anything; the mouse stops
   being mistaken for a keyboard. Everything else on the page is still on
   :focus-visible, because nothing else has its focus set for it.
═══════════════════════════════ */
(function() {
  var root = document.documentElement;
  document.addEventListener('keydown', function(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Enter' ||
        e.key === ' ' || e.key.indexOf('Arrow') === 0) {
      root.classList.add('nav-keys');
    }
  }, true);
  document.addEventListener('pointerdown', function() {
    root.classList.remove('nav-keys');
  }, true);
})();

/* ═══════════════════════════════
   FILE:// LINK FALLBACK
   Served over http(s) the site uses
   clean root-relative addresses — /, /#works, /#contact — and Vercel rewrites them.
   Opened straight off the disk there is no site root for those to resolve
   against, so they become real relative paths instead.

   Published as a function as well as run over the markup, because
   js/archive/grid.js builds a link of its own and it needs the same treatment. Off
   file:// it is the identity, so the caller never has to ask which it is.
═══════════════════════════════ */
window.siteHref = function (href) { return href; };
if (location.protocol === 'file:') (function () {
  function rel(href) {
    if (!href || href.charAt(0) !== '/') return href;
    var hash = '', i = href.indexOf('#');
    if (i > -1) { hash = href.slice(i); href = href.slice(0, i); }
    var p = href.slice(1);
    if (!p) p = 'index.html';
    else if (p.indexOf('.') === -1) p += '.html';
    return p + hash;
  }
  window.siteHref = rel;
  document.querySelectorAll('a[href^="/"]').forEach(function (a) {
    a.setAttribute('href', rel(a.getAttribute('href')));
  });
})();

/* ═══════════════════════════════
   HAMBURGER MENU
═══════════════════════════════ */
(function() {
  var hamburger = document.getElementById('hamburger');
  var mobileMenu = document.getElementById('mobile-menu');

  function closeMobileMenu() {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', function() {
    var isOpen = mobileMenu.classList.contains('open');
    if (isOpen) {
      closeMobileMenu();
    } else {
      hamburger.classList.add('open');
      hamburger.setAttribute('aria-expanded', 'true');
      mobileMenu.classList.add('open');
      mobileMenu.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  });

  document.querySelectorAll('.mob-link').forEach(function(a) {
    a.addEventListener('click', closeMobileMenu);
  });
  document.getElementById('mob-close').addEventListener('click', closeMobileMenu);
})();


/* ═══════════════════════════════
   SCROLL REVEAL
═══════════════════════════════ */
(function() {
  var els = document.querySelectorAll('.reveal');
  /* The archive's own title is one of these, so with no observer to bring them
     in, everything is simply already there. */
  if (!('IntersectionObserver' in window)) {
    els.forEach(function(el) { el.classList.add('on'); });
    return;
  }
  var obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) e.target.classList.add('on');
    });
  }, { threshold: 0.1 });
  els.forEach(function(el) { obs.observe(el); });
})();

/* ── Nav caret ──
   The hover indicator is one element shared by the row, so the hovered item
   has to tell it where to stand. Measured with offsetLeft against the <ul>
   rather than getBoundingClientRect: the value is a static layout offset that
   survives scrolling and never needs recomputing, and the only thing written
   back is a custom property, so nothing here can trigger a reflow mid-hover.
   The caret is an <li> because a <ul> may only parent list items — being
   absolutely positioned takes it out of the flex flow, so it adds no gap. */
(function () {
  var list = document.querySelector('.nav-links');
  if (!list) return;

  var caret = document.createElement('li');
  caret.className = 'nav-caret';
  caret.setAttribute('aria-hidden', 'true');
  var blink = document.createElement('i');
  caret.appendChild(blink);
  list.appendChild(caret);

  var links = list.querySelectorAll('a');

  /* Rebuild each label as one real span plus three ghost strips. Built here
     rather than written into the markup so the four copies can't drift apart
     during an edit, and so the nav degrades to plain links if this never
     runs. The ghosts are aria-hidden, which a pseudo-element could not be —
     that is the whole reason they are elements at all. */
  links.forEach(function (a) {
    var label = a.textContent.trim();
    a.textContent = '';
    var core = document.createElement('span');
    core.className = 'nl-core';
    core.textContent = label;
    a.appendChild(core);
    ['a', 'b', 'c'].forEach(function (band) {
      var g = document.createElement('span');
      g.className = 'nl-gh nl-gh-' + band;
      g.setAttribute('aria-hidden', 'true');
      g.textContent = label;
      a.appendChild(g);
    });
  });

  var placed = false;

  function moveTo(a, travel) {
    var x = a.offsetLeft - 11;  /* caret width + the gap it holds off the label */
    if (!travel || !placed) {
      caret.classList.add('is-placing');
      caret.style.setProperty('--caret-x', x + 'px');
      void caret.offsetWidth;   /* commit the jump before the transition returns */
      caret.classList.remove('is-placing');
    } else {
      caret.style.setProperty('--caret-x', x + 'px');
    }
    /* Phase reset on every arrival, including moves between items. Carrying
       the cycle across a move meant the caret could land mid-dim and read as
       half-broken on arrival; restarting means it is always lit the moment it
       reaches an item, which is the frame that matters. */
    blink.style.animation = 'none';
    void blink.offsetWidth;
    blink.style.animation = '';
    caret.classList.add('is-on');
    placed = true;
  }

  function park() {
    caret.classList.remove('is-on');
    placed = false;
  }

  links.forEach(function (a) {
    a.addEventListener('pointerenter', function () { moveTo(a, true); });
    /* Focus is keyboard-driven, so the caret lands rather than travels —
       tabbing wants position reported immediately, not animated. */
    a.addEventListener('focus', function () { moveTo(a, false); });
    a.addEventListener('blur', park);
  });
  list.addEventListener('pointerleave', park);
})();

/* ── Nav icon tear ──
   Same split the labels get, applied to the marks on either end of the bar:
   three clones of the icon, each clipped to a band and thrown sideways. No
   caret for these — the caret reports a position within a row of options,
   and the logo and the social links aren't options in that row. */
(function () {
  var marks = document.querySelectorAll('#mainnav .nav-logo, #mainnav .nav-social a');

  marks.forEach(function (a) {
    var svg = a.querySelector('svg');
    if (!svg) return;
    a.classList.add('nav-glitch');

    ['a', 'b', 'c'].forEach(function (band) {
      var ghost = svg.cloneNode(true);
      /* An svg's .className is an SVGAnimatedString and read-only, so the
         class has to go on as an attribute. */
      ghost.setAttribute('class', 'nl-gh nl-gh-' + band);
      ghost.setAttribute('aria-hidden', 'true');
      /* The boot screen measures [data-crt] to paint its stand-ins; cloned
         copies would have it measuring the logo four times. */
      ghost.removeAttribute('data-crt');
      a.appendChild(ghost);
    });
  });
})();

/* ── Text tear ──
   Same build again, for text rather than marks. Anything carrying .glitch or
   .glitch-cue gets two copies of its own markup laid over it, clipped to the
   top and bottom half; the CSS decides whether they loop or fire once.

   Copies rather than a repeat of the string, because a copy lays out the way
   the original lays out. "WHO<br>I AM" is two lines and the sidebar's rows
   are a number and a label on two grid columns; a flat string would be
   neither, and the bands would be clipping a different shape to the one they
   sit on.

   aria-hidden, so each one is still announced once. The copies are stripped
   of ids too: nothing tearing today has one, but an id inside a heading is a
   single edit away and duplicates are a quiet bug.

   Called again whenever markup appears that was not here at boot — the case
   study sidebar is rebuilt per project — so it skips anything already done. */
function buildGlitch(root) {
  (root || document).querySelectorAll('.glitch, .glitch-cue').forEach(function (el, i) {
    if (el.dataset.gh) return;
    el.dataset.gh = '1';

    /* Read once, up front. Appending the first copy would otherwise put it
       inside what the second one copies. */
    var src = el.innerHTML;
    /* Authored line breaks become block spans so the CSS can band each line
       on its own. Only when there are some: wrapping a row that already has
       a grid inside it would collapse the grid into one cell, and a single
       line does not need the extra box. A line the browser wraps by itself
       still sits in one span and takes one band across both of its rows. */
    var hasLines = /<br\s*\/?>/i.test(src);
    if (hasLines) {
      src = src.split(/<br\s*\/?>/i).map(function (l) {
        return '<span class="gh-l">' + l + '</span>';
      }).join('');
    }

    ['a', 'b'].forEach(function (band) {
      var ghost = document.createElement('span');
      ghost.className = 'gh gh-' + band + (hasLines ? ' is-lines' : '');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.innerHTML = src;
      ghost.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      /* Staggers the looping headings so no two tear on the same frame. The
         delay is negative, which starts each one part-way into the loop
         rather than holding it back, so nothing waits on the others before
         its first burst.

         Loops only. A negative delay longer than the duration on a
         single-iteration animation means it has already finished at the
         moment it starts, so putting this on a .glitch-cue row would have
         left it stuck on its last frame and the tear would never show. */
      if (el.classList.contains('glitch')) ghost.style.animationDelay = (-2.4 * i) + 's';
      el.appendChild(ghost);
    });
  });
}
buildGlitch();

/* ═══════════════════════════════
   EMAIL OBFUSCATION
═══════════════════════════════ */
(function() {
  var u = 'ra.carbajalsa';
  var d = 'gmail' + '.' + 'com';
  var e = u + '\u0040' + d;
  document.querySelectorAll('[data-mailto]').forEach(function(el) {
    el.href = 'mailto:' + e;
    if (el.hasAttribute('data-mailto-text')) el.innerHTML = e + ' ↗&#xFE0E;';
  });
})();
