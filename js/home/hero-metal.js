/* Liquid metal on the lockup: Paper Shaders, in js/paper-liquid-metal.js. All of
   it is off the critical path. The still has already painted by the time this
   runs, and if any step fails the page keeps it. */
(function () {
  var lockup = document.querySelector('.hero-lockup');
  var host   = document.querySelector('.lk-metal');
  if (!lockup || !host) return;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var metalSpeed = reduce ? 0 : 0.56;

  // The boot screen's onReveal calls this. Safe before the mount exists and
  // safe to call twice, so neither order of events matters.
  window.startHeroMetal = function () {
    if (window.heroMetal) window.heroMetal.setSpeed(metalSpeed);
  };

  // The boot screen holds its readiness open until the lockup is real metal
  // (or until we've given up on it). Either way this gets called exactly once.
  function settle() {
    var done = window.heroMetalSettled;
    if (done) { window.heroMetalSettled = null; done(); }
  }

  function load(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      if (src.indexOf('blob:')) img.crossOrigin = 'anonymous';   // matches its preload in <head>
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error('could not load ' + src)); };
      img.src = src;
    });
  }

  function start() {
    import('../paper-liquid-metal.js').then(function (paper) {
      // The shader reads each letter's bevel out of a texture: a distance-to-edge
      // field solved inside every glyph. That solve is a heavy CPU pass, a few
      // hundred milliseconds on a phone, and it always gives the same answer, so
      // the answer is kept in lockup-metal.webp. If lockup-shape.svg ever changes,
      // delete that file (this then solves it live) and save a new one from
      // paper.toProcessedLiquidMetal('images/lockup-shape.svg').
      return load('images/lockup-metal.webp').catch(function () {
        return paper.toProcessedLiquidMetal('images/lockup-shape.svg').then(function (out) {
          var url = URL.createObjectURL(out.pngBlob);
          return load(url).finally(function () { URL.revokeObjectURL(url); });
        });
      })
        .then(function (img) {
          window.heroMetal = new paper.ShaderMount(
            host,
            paper.liquidMetalFragmentShader,
            {
              u_image: img,
              // Transparent, so the starfield behind the hero still reads
              // through the counters of the letters.
              u_colorBack: paper.getShaderColorFromString('#00000000'),
              u_colorTint: paper.getShaderColorFromString('#ffffff'),
              u_contour: 1,
              u_distortion: 0.47,
              u_softness: 0.1,
              u_repetition: 2,
              u_shiftRed: 1,
              u_shiftBlue: 0.28,
              u_angle: 360,
              u_isImage: true,
              u_shape: 0,
              // The canvas and the shape share an aspect ratio, so contain at
              // scale 1 lands the artwork on the box exactly.
              u_fit: paper.ShaderFitOptions.contain,
              u_scale: 1, u_rotation: 0,
              u_offsetX: 0, u_offsetY: 0,
              u_originX: 0.5, u_originY: 0.5,
              u_worldWidth: 0, u_worldHeight: 0
            },
            undefined,
            // Speed 0 tears down the rAF loop entirely rather than animating at
            // zero, so reduced motion costs nothing per frame. The frame offset
            // holds it at a point where the metal has already flowed, instead of
            // the flat first frame.
            //
            // It also mounts at 0 while the boot screen is up, so the shader
            // isn't animating behind a cover nobody can see through. The real
            // speed is handed back in the boot screen's onReveal. Without the
            // boot screen (replays, a failed load) it starts straight away.
            // 5200 is also the moment lockup-still.webp was taken at, so the
            // live metal carries on from the still, whether that was on the
            // page or on the boot screen's glass.
            0,
            5200,
            // The shader reads each bevel with screen-space derivatives, so the
            // bevel widens as the canvas shrinks. Left at 1, the lockup on a
            // phone renders coarse enough that the dark band swallows the
            // hollow "DESIGNER & ARTIST" strokes and the line stops being
            // readable. This floor is relative to devicePixelRatio, so it buys
            // resolution back on small viewports where the canvas is cheap
            // anyway; the pixel cap below is what actually holds the ceiling on
            // a large display. Phone lands near 0.4MP, desktop clamps at 1.44MP.
            3,
            1600 * 900,
            ['u_image']
          );

          // The most expensive thing in the hero, and it flows slowly, so it is
          // drawn 30 times a second. The flow runs on the clock, so its speed
          // is unchanged; the resolution is left alone because the bevel
          // depends on it.
          var metal = window.heroMetal;

          // A phone takes the GPU back from a page left in the background, and
          // the canvas comes back blank. The still steps in until it is rebuilt.
          var pane = host.querySelector('canvas');
          pane.addEventListener('webglcontextlost', function (e) {
            e.preventDefault();
            lockup.classList.remove('is-metal', 'is-live');
            window.heroStill();
          });
          pane.addEventListener('webglcontextrestored', function () {
            metal.dispose(); pane.remove(); start();
          });
          metal.requestRender = function () {
            if (metal.rafId !== null) cancelAnimationFrame(metal.rafId);
            metal.rafId = requestAnimationFrame(function (now) {
              if (now - metal.lastRenderTime < 32) metal.requestRender();
              else metal.render(now);
            });
          };

          // The flat lockup is only retired once the shader canvas has actually
          // been given a size. Mounting can succeed while the canvas never gets
          // measured — Safari is where that happens — and hiding the artwork on
          // mount alone would leave the hero blank rather than merely un-metal.
          // ResizeObserver delivers that size asynchronously, hence the poll.
          var tries = 0;
          (function confirmPainted() {
            var c = host.querySelector('canvas');
            if (c && c.width > 0 && c.height > 0) {
              lockup.classList.add('is-metal');
              // Two layers of the same edge look bolder than one, so the still
              // leaves once the live metal has finished fading in over it.
              setTimeout(function () { if (lockup.classList.contains('is-metal')) lockup.classList.add('is-live'); }, 520);
              // If the tear has already started (or there was never a boot
              // screen) the shader has to pick up its own speed, because
              // onReveal has been and gone.
              if (window.rcsRevealed ||
                  !document.documentElement.classList.contains('rcs-booting')) {
                window.startHeroMetal();
              }
              settle();
            } else if (++tries < 30) {
              requestAnimationFrame(confirmPainted);
            } else {
              console.warn('Liquid metal canvas never got a size, keeping the flat lockup.');
              settle();
            }
          })();
        });
    }).catch(function (err) {
      console.warn('Liquid metal unavailable, keeping the still.', err);
      window.heroStill();
      settle();
    });
  }

  // Normally this waits for a genuinely idle slot so the solve never competes
  // with first paint. Under the boot screen there is no idle slot — its own rAF
  // loop keeps the main thread busy, so requestIdleCallback would sit on its
  // 2.5s timeout and the lockup would miss the tear. The boot screen is also
  // the one moment where the solve is free, since nothing of the page is
  // visible yet, so start it immediately instead.
  if (window.RCSBoot) start();
  else if (window.requestIdleCallback) requestIdleCallback(function () { start(); }, { timeout: 2500 });
  else addEventListener('load', function () { setTimeout(start, 300); });
})();
