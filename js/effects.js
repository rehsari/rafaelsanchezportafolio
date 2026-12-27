/* ═══════════════════════════════════════════════════════════════════════
   EFFECTS — the NIBBLE-LM button and the contact section. Both pages.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── NIBBLE-LM button ── go near it and Nibble says what it is for, typed out
     and with its dots lighting once a word, as it talks in the panel
     (js/nibble.js). A click carries the conversation on in there. */
  var LINE = 'Ask me anything about Rafael\u2019s work.';
  function nibble() {
    var btn = document.getElementById('nibble-trigger');
    if (!btn) return;
    var dots = btn.querySelector('.nibble-dots'), say, said, left, timer;
    var still = matchMedia('(prefers-reduced-motion: reduce)');
    function add(cls, into) { var el = document.createElement('span'); el.className = cls; el.setAttribute('aria-hidden', 'true'); return into.appendChild(el); }
    function build() {
      add('nib-lock', btn);
      say = add('nib-say', btn); said = add('nib-said', say); left = add('nib-left', say);
      void btn.offsetWidth;                      /* so both have somewhere to come from */
    }
    /* The rest of the line is there but unseen, so words never jump rows. */
    function show(n) { said.textContent = LINE.slice(0, n); left.textContent = LINE.slice(n); }
    function pulse() {
      var all = dots.querySelectorAll('i');
      all.forEach(function (d) { d.classList.add('spk'); });
      setTimeout(function () { all.forEach(function (d) { d.classList.remove('spk'); }); }, 130);
    }
    function wake() {
      if (btn.classList.contains('is-awake')) return;
      if (!say) build();
      btn.classList.add('is-awake');
      clearTimeout(timer);
      if (still.matches) { show(LINE.length); return; }
      show(0); dots.setAttribute('data-state', 'typing');
      var n = 0;
      timer = setTimeout(function type() {
        if (!n || LINE[n - 1] === ' ') pulse();
        show(++n);
        if (n < LINE.length) timer = setTimeout(type, 20);
        else timer = setTimeout(function () { dots.setAttribute('data-state', 'idle'); }, 260);
      }, 140);
    }
    function rest() {
      if (btn.matches(':focus-visible') && !document.body.classList.contains('nibble-open')) return;
      clearTimeout(timer); btn.classList.remove('is-awake'); dots.setAttribute('data-state', 'idle');
    }
    btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') wake(); });
    btn.addEventListener('pointerleave', rest);
    btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) wake(); });
    btn.addEventListener('blur', rest);
    btn.addEventListener('click', function () { setTimeout(rest, 400); });
  }
  /* On the archive page the button comes after this script. */
  if (document.getElementById('nibble-trigger')) nibble();
  else document.addEventListener('DOMContentLoaded', nibble);

  /* ── Contact ── the page ends on the screen it opened on: the header's plasma
     with the header's own settings (see #hero-crt in index.html). Keep the two
     in step. */
  var contact = document.getElementById('contact');
  if (!contact || !window.CRTWarp) return;
  var crt = null, built = false;
  function build() {
    if (built) return;
    built = true;
    var host = document.createElement('div');
    host.className = 'contact-crt'; host.setAttribute('aria-hidden', 'true');
    contact.insertBefore(host, contact.firstChild);
    crt = window.CRTWarp(host, {
      color: '#1d0005', backgroundColor: '#120f17', mask: 'aperture',
      curvature: 0.25, persistence: 0.4, changeOnClick: false, mouseStrength: 0.75, dpr: 1.75, restFps: 30
    });
    if (!crt) { host.remove(); return; }
    var narrow = matchMedia('(max-width: 760px)');
    var fit = function () {
      crt.setOptions({ columns: Math.round(host.clientWidth / 13 / 8) * 8, fps: narrow.matches ? 30 : 60 });
    };
    addEventListener('resize', fit); fit(); crt.start();
  }
  /* The boot screen calls this. Drawing one frame is what makes the browser
     finish the shaders. Not on a phone, which would rather have the memory. */
  window.warmContact = function () {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    build();
    if (crt) crt.paintOnce();
  };
  /* Everyone else: a phone, or a visit with no boot screen. */
  new IntersectionObserver(function (es, ob) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    ob.disconnect();
    if (!built) (window.requestIdleCallback || setTimeout)(build);
  }, { rootMargin: '1200px' }).observe(contact);
})();
