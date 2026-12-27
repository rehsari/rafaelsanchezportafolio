/* BG CANVAS */
(function() {
  var canvas = document.getElementById('bg-canvas');
  var ctx = canvas.getContext('2d');
  var mx = 0.5, my = 0.5;
  var glitchActive = false, glitchSlices = [];
  var rollY = 0;

  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; drawnAt = 0; }
  var drawnAt = 0, drawnGlitch = null;
  resize();
  /* Setting width/height wipes the canvas, so when there's no loop running
     (reduced motion, or the boot screen still up) the still frame is repainted
     by hand. */
  window.addEventListener('resize', function() {
    resize();
    if (rafId === null) draw();
  });

  document.addEventListener('mousemove', function(e) {
    mx = e.clientX / window.innerWidth;
    my = e.clientY / window.innerHeight;
  });


  function randomGlitch() {
    glitchSlices = [];
    var count = 5 + Math.floor(Math.random() * 7);
    for (var i = 0; i < count; i++) {
      glitchSlices.push({
        y: Math.random() * canvas.height,
        h: 1 + Math.random() * 6,
        w: 80 + Math.random() * 500,
        x: Math.random() * canvas.width,
        alpha: 0.12 + Math.random() * 0.22
      });
    }
    glitchActive = true;
    if (Math.random() > 0.6) {
      setTimeout(function() {
        glitchActive = false;
        setTimeout(function() { glitchActive = true; }, 40);
        setTimeout(function() { glitchActive = false; }, 100);
      }, 60);
    } else {
      setTimeout(function() { glitchActive = false; }, 80 + Math.random() * 140);
    }
  }

  function scheduleGlitch() {
    var delay = 600 + Math.random() * 1800;
    setTimeout(function() { randomGlitch(); scheduleGlitch(); }, delay);
  }

  /* This used to loop unconditionally. Three things now hold it back:
     reduced motion, which gets the warmth and vignette painted once and no
     roll or glitch at all; a hidden tab, since some setups still service rAF
     there and none of it is visible either way; and the boot screen, which
     covers the whole page, so the loop (and the glitch timer that drives it)
     waits for the tear. */
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rafId = null;
  var booted = !document.documentElement.classList.contains('rcs-booting');
  var glitching = false;

  function schedule() {
    if (reduce || !booted || rafId !== null || document.hidden || window.pageCovered) return;
    if (!glitching) { glitching = true; scheduleGlitch(); }
    rafId = requestAnimationFrame(draw);
  }

  document.addEventListener('visibilitychange', schedule);
  window.startBackdrop = function() { booted = true; schedule(); };

  /* The band drifts 13px a second and is almost invisible, so ten pictures a
     second carry it. A glitch starting or ending is drawn on the spot. */
  function draw(now) {
    rafId = null;
    var glitch = glitchActive ? glitchSlices : null;
    if (now && drawnAt && now - drawnAt < 95 && glitch === drawnGlitch) { schedule(); return; }
    var step = now && drawnAt ? Math.min(now - drawnAt, 250) / 1000 : 1 / 60;
    drawnAt = now || 0; drawnGlitch = glitch;
    var w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Phosphor warmth — very faint amber/red center bloom (taste-skill: screen warmth)
    var warmth = ctx.createRadialGradient(w*0.5, h*0.48, 0, w*0.5, h*0.48, h*0.65);
    warmth.addColorStop(0, 'rgba(180,30,0,0.06)');
    warmth.addColorStop(0.5, 'rgba(80,10,0,0.03)');
    warmth.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = warmth;
    ctx.fillRect(0, 0, w, h);

    // CRT vignette — deep corners, crisp falloff (taste-skill: dramatic depth)
    var vig = ctx.createRadialGradient(w*0.5, h*0.5, h*0.15, w*0.5, h*0.5, h*0.9);
    vig.addColorStop(0,   'rgba(0,0,0,0)');
    vig.addColorStop(0.5, 'rgba(0,0,0,0.12)');
    vig.addColorStop(0.8, 'rgba(0,0,0,0.45)');
    vig.addColorStop(1,   'rgba(0,0,0,0.82)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Slow CRT roll band — phosphor refresh line drifting down
    rollY = (rollY + 13.2 * step) % h;
    var roll = ctx.createLinearGradient(0, rollY - 60, 0, rollY + 60);
    roll.addColorStop(0,    'rgba(255,255,255,0)');
    roll.addColorStop(0.3,  'rgba(255,240,220,0.012)');
    roll.addColorStop(0.5,  'rgba(255,240,220,0.028)');
    roll.addColorStop(0.7,  'rgba(255,240,220,0.012)');
    roll.addColorStop(1,    'rgba(255,255,255,0)');
    ctx.fillStyle = roll;
    ctx.fillRect(0, rollY - 60, w, 120);

    // Glitch slices — red/cyan interference blocks
    if (glitchActive) {
      for (var g = 0; g < glitchSlices.length; g++) {
        var sl = glitchSlices[g];
        ctx.fillStyle = 'rgba(220,0,0,' + sl.alpha + ')';
        ctx.fillRect(sl.x, sl.y, sl.w, sl.h);
        ctx.fillStyle = 'rgba(0,220,255,' + (sl.alpha * 0.7) + ')';
        ctx.fillRect(sl.x + 6, sl.y + 1, sl.w * 0.75, sl.h);
        if (sl.alpha > 0.18) {
          ctx.fillStyle = 'rgba(255,255,255,' + (sl.alpha * 0.4) + ')';
          ctx.fillRect(sl.x + 2, sl.y, sl.w * 0.3, sl.h);
        }
      }
    }

    schedule();
  }
  /* Either the loop takes over from here, or one still frame stands in. */
  schedule();
  if (rafId === null) draw();
})();
