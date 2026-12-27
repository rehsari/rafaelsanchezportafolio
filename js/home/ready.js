/* The boot screen's other half: what it waits for, and what happens on a visit
   without it. The loader itself is js/home/loader.js. Last on the page, because
   it starts things every other script has set up. */
/* ═══════════════════════════════
   AFTER BOOT
   The boot screen in js/rcs-boot.js owns the reveal now. These are the
   things the old loader did on its way out that have nothing to do with
   its visuals, so they run from the boot screen's onDone instead.
═══════════════════════════════ */
var bootedOnce = false;

function afterBoot() {
  if (bootedOnce) return;
  bootedOnce = true;
  var heroCueEl = document.getElementById('hero-scroll-cue');
  if (heroCueEl) heroCueEl.classList.add('in');
  /* Any leftover project address is tidied back to the homepage */
  resetProjectUrl();
}

(function () {
  /* Two ways the page runs without a loading screen: it has already played this
     session, or the loader never arrived. Both land here, and both want the same
     thing — nothing held back, everything that onReveal and onDone would have
     started running now instead. */
  if (window.rcsSkipBoot || !window.RCSBoot) {
    /* The cover in <head> gives up on its own at 9s, but there's no reason to
       sit on black for that long. */
    document.documentElement.classList.remove('rcs-booting');
    if (window.startHeroMetal) window.startHeroMetal();
    if (window.startBackdrop) window.startBackdrop();
    if (window.startHeroCRT) window.startHeroCRT();
    afterBoot();
    if (document.readyState === 'complete') cardFilms.open();
    else addEventListener('load', cardFilms.open);
    return;
  }

  if (window.rcsRevealed && !RCSBoot.running) afterBoot();

  /* The liquid metal module resolves this once the lockup is genuinely metal,
     or once it has given up and kept the flat artwork. It's created here
     because this plain script runs before that module does. */
  var metalReady = new Promise(function (res) { window.heroMetalSettled = res; });

  /* The cards' thumbnails, so none of them fills in as it is scrolled to. */
  var stills = Promise.all([].map.call(document.querySelectorAll('.pcard'), function (card) {
    var film = card.querySelector('video.card-bg, .card-bg video'), bg = card.querySelector('.card-bg');
    var url = film ? film.poster : (/url\("?(.+?)"?\)/.exec(bg ? getComputedStyle(bg).backgroundImage : '') || [])[1];
    return url && new Promise(function (res) {
      var im = new Image(); im.onload = im.onerror = res; im.src = url;
    });
  }));
  /* Only for as long as the loader would have been up anyway. */
  var inTime = Promise.race([stills, new Promise(function (res) { setTimeout(res, 2500); })]);
  inTime.then(cardFilms.open);
  stills.then(function () { if (window.cardSignal && !window.rcsRevealed) cardSignal.warm(); });

  /* The contact section's screen is built now. Its shaders hold the graphics
     chip for a fifth of a second, which under the loader nobody sees and half
     way down the page was a visible catch in the scroll. */
  var warmed = metalReady.then(function () {
    if (window.warmContact && !window.rcsRevealed) window.warmContact();
  });

  /* Readiness. The bar holds short of 100 ("Waiting") until all of it lands:
     the lockup has resolved one way or the other, the webfonts are in, and the
     two jobs above are done. The cards' films are not waited for: their
     posters hold the place. Failures resolve rather than reject: nothing here
     is allowed to strand anyone on the loader. */
  var go = (function () {
    var called = false;
    return function () { if (!called) { called = true; RCSBoot.ready(); } };
  })();

  Promise.all([
    warmed, inTime,
    document.fonts ? document.fonts.ready : Promise.resolve()
  ]).then(go, go);

  /* Second backstop. maxWait only advances while the loader's own loop is
     running, so a timer covers the case where it isn't. */
  setTimeout(go, 5000);
})();
