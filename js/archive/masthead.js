/* The masthead's backdrop: the home page hero's component and settings, so both
   title bands are lit by the same screen. Without WebGL2 the band stays black. */
(function () {
  var host = document.getElementById('exp-crt');
  if (!host || !window.CRTWarp) return;

  var crt = window.CRTWarp(host, {
    color: '#1d0005',
    backgroundColor: '#120f17',
    mask: 'aperture',
    curvature: 0.25,
    persistence: 0.4,
    changeOnClick: false,
    mouseStrength: 0.75,
    dpr: 1.75,
    restFps: 30,
    /* The component's power-on ramp runs 2.6s, warming and then focusing. On
       the home page that is the first thing you see and it earns the time. Here
       it is the second page of the same site and the tube is already supposed
       to be on, so the ramp just read as the band arriving late every time you
       navigated. Straight to full brightness instead. */
    intro: false
  });
  if (!crt) return;

  /* columns is a cell count across the canvas, not a cell size, so it is tied
     to a target block width to keep the same density at any viewport.
     Quantised to steps of 8 because a change here reallocates the plasma
     framebuffers, which is not worth doing for every pixel of a drag. */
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

  /* One still frame first, so the band is already lit if the loop's power-on
     intro is skipped for reduced motion. The component gates its own tick on
     an IntersectionObserver over the container, so once this band scrolls
     past the top of a long page the shader stops costing anything. */
  crt.paintOnce();
  crt.start();
  /* Nothing to light while a piece is open over it. */
  document.addEventListener('archive:viewer', function (e) { crt.setOptions({ paused: e.detail.open, mouseReact: !e.detail.open }); });
})();
