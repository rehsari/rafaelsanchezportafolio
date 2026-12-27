/* The hero's backdrop: js/crt-warp.js with this page's settings. The lockup and
   the scroll cue have painted by the time it runs. Without WebGL2 the hero is
   the page's own dark backdrop. */
(function () {
  var host = document.getElementById('hero-crt');
  if (!host || !window.CRTWarp) return;

  /* The component's own defaults, with only the five props that set the look.
     The phosphor is dark enough on its own to sit behind a headline, so
     nothing else is pulled down to compensate — earlier attempts to dim it
     with brightness and vignette just underexposed the picture and took the
     cursor warp with it.
     changeOnClick is off: the hero is something to read, not a screen to play
     with, and a full-page roll and static burst on any stray click in the
     headline area was more interruption than it was worth. */
  /* No power-on of its own: on a first visit the boot screen breaks away onto this
     picture, and coming back it carries on from where it was left. */
  var back = !!window.rcsSkipBoot, at = 0;
  try { at = back ? parseFloat(sessionStorage.getItem('hero-at')) || 0 : 0; } catch (e) {}

  var crt = window.CRTWarp(host, {
    color: '#1d0005',
    backgroundColor: '#120f17',
    mask: 'aperture',
    curvature: 0.25,
    persistence: 0.4,
    intro: false,
    startAt: at,
    changeOnClick: false,
    /* The cursor drags the beam and pulls the red, green and blue guns apart
       as it goes, which is where the colour in this comes from. It scales the
       swirl and the gun separation together, and the separation is a
       multiplier on the colour levels, so past roughly 1.1 the channels clip
       and the picture breaks into hard red and blue lobes instead of a tint.
       Held just above the stock 0.5: enough presence to read as a magnet,
       still inside the range where it stays a tint. */
    mouseStrength: 0.75,
    dpr: 1.75,
    restFps: 30
  });

  if (!crt) return;
  window.heroCRT = crt;
  addEventListener('pagehide', function () {
    try {
      var small = document.createElement('canvas');
      small.width = 320; small.height = Math.round(320 * host.clientHeight / host.clientWidth) || 200;
      crt.paintOnce();                       /* a WebGL canvas can only be read in the turn it was drawn */
      small.getContext('2d').drawImage(crt.canvas, 0, 0, small.width, small.height);
      sessionStorage.setItem('hero-pic', small.toDataURL('image/jpeg', 0.7));
      sessionStorage.setItem('hero-at', crt.at().toFixed(2));
    } catch (e) {}
  });

  /* columns is a fixed cell count across the canvas, not a cell size, so the
     blocks grow with the hero: 80 reads as fine texture in the component's own
     ~1000px demo box and as coarse tiles across a 1900px full-bleed one. Tied
     to a target block width instead, so the picture keeps the same density at
     any viewport. Quantised to steps of 8 because a change here reallocates
     the plasma framebuffers, which is not worth doing for every pixel of a
     drag. Nothing on this canvas needs 60fps on a battery, either. */
  var narrow = matchMedia('(max-width: 760px)');
  function fit() {
    crt.setOptions({
      columns: Math.round(host.clientWidth / 13 / 8) * 8,
      fps: narrow.matches ? 30 : 60
    });
  }
  narrow.addEventListener('change', fit);
  addEventListener('resize', fit);
  fit();

  /* One still frame now, for the boot screen to copy. The clock stays there
     until the glass goes, so the moving picture picks up from that frame. */
  crt.paintOnce();
  var booted = !document.documentElement.classList.contains('rcs-booting');
  if (booted) crt.start();
  else window.startHeroCRT = function () { crt.start(); };
})();
