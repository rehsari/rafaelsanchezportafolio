/* Hero scroll cue — jumps to the works grid, offset for the fixed nav.
   A hand-rolled rAF + per-frame scrollTo loop used to drive this (to get a
   custom easing curve the native `smooth` doesn't offer), but calling
   scrollTo() every animation frame forces the browser to recompute scroll
   position on the main thread each frame — on a page already running a few
   continuous rAF loops (grain, canvas glitch), that contention is what read
   as laggy, not the curve shape. The nav filter links elsewhere on this page
   already scroll to this same #works target with plain native smooth
   scrolling, which the browser hands off to the compositor instead of the
   main thread — matching that proven approach here instead of re-inventing it. */
var heroCue = document.getElementById('hero-scroll-cue');
if (heroCue) {
  heroCue.addEventListener('click', function(e) {
    e.preventDefault();
    var el = document.getElementById('works');
    var navH = document.getElementById('mainnav').offsetHeight;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: el.offsetTop - navH, behavior: reduced ? 'auto' : 'smooth' });
  });
}

/* ═══════════════════════════════
   PARALLAX HERO TEXT
   Eased toward the pointer. It used to be set straight from each mousemove,
   which made the lockup jitter with the hand instead of having any weight.
   Parks itself once it has arrived.
═══════════════════════════════ */
(function() {
  var title = document.querySelector('.hero-lockup'), hero = document.getElementById('hero');
  if (!title || isTouchDevice || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0;
  function frame(now) {
    var k = 1 - Math.exp(-Math.min(50, now - last) / 160);
    last = now; x += (tx - x) * k; y += (ty - y) * k;
    if (Math.abs(tx - x) + Math.abs(ty - y) < 0.05) { x = tx; y = ty; raf = 0; } else raf = requestAnimationFrame(frame);
    title.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
  }
  function to(a, b) { tx = a; ty = b; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  hero.addEventListener('mousemove', function(e) {
    to((e.clientX / window.innerWidth - 0.5) * 14, (e.clientY / window.innerHeight - 0.5) * 7);
  }, { passive: true });
  hero.addEventListener('mouseleave', function() { to(0, 0); });
})();

/* The chrome row's two gradients are SMIL, which keeps running while the hero is
   scrolled past. pauseAnimations() stops both at once. */
(() => {
  const svg = document.querySelector('svg.lockup');
  if (!svg || !svg.pauseAnimations) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) { svg.pauseAnimations(); return; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations())
      .observe(svg);
  }
})();
