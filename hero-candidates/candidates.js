/* ─────────────────────────────────────────────────────────────────────
   HERO BACKGROUND CANDIDATES  ·  evaluation only, not shipped

   Each candidate is init(canvas, hero) -> { destroy }.
   All are original implementations. No third-party code is bundled, so
   there is no license to carry. They follow the same rules the shipped
   field already follows: DPR-aware, IntersectionObserver-gated, paused
   on hidden tabs, and a single static paint under reduced motion.

   Palette is held to the site's: white at low alpha, #e00000 as the
   only accent, nothing else.
   ───────────────────────────────────────────────────────────────────── */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Shared harness: sizing, pointer, visibility gating, teardown.
     Candidates only supply step(ctx, W, H, mx, my, t). */
  function mount(canvas, hero, step, staticStep) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, mx = -9999, my = -9999;
    var boxLeft = 0, boxTop = 0, raf = null, active = true, dead = false;

    function measure() {
      var r = canvas.getBoundingClientRect();
      boxLeft = r.left; boxTop = r.top;
    }
    function resize() {
      W = canvas.offsetWidth; H = canvas.offsetHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measure();
      if (dead) return;
      if (REDUCE) paintStill();
    }
    function paintStill() {
      ctx.clearRect(0, 0, W, H);
      (staticStep || step)(ctx, W, H, -9999, -9999, 0);
    }

    function frame(now) {
      raf = null;
      if (dead || !active || document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      step(ctx, W, H, mx, my, now * 0.001);
      raf = requestAnimationFrame(frame);
    }
    function schedule() {
      if (raf === null && active && !document.hidden && !dead && !REDUCE) {
        raf = requestAnimationFrame(frame);
      }
    }

    var io = new IntersectionObserver(function (e) {
      active = e[0].isIntersecting; schedule();
    }, { threshold: 0 });
    io.observe(canvas);

    function onMove(e) { mx = e.clientX - boxLeft; my = e.clientY - boxTop; }
    function onTouch(e) { mx = e.touches[0].clientX - boxLeft; my = e.touches[0].clientY - boxTop; }
    function onLeave() { mx = -9999; my = -9999; }

    hero.addEventListener('mousemove', onMove, { passive: true });
    hero.addEventListener('mouseleave', onLeave);
    hero.addEventListener('touchmove', onTouch, { passive: true });
    hero.addEventListener('touchend', onLeave);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', measure, { passive: true });
    document.addEventListener('visibilitychange', schedule);

    resize();
    if (REDUCE) paintStill(); else schedule();

    return {
      /* Evaluation hook only. Renders one frame synchronously, bypassing rAF
         and the hidden-tab guard, so a headless preview can screenshot it. */
      tick: function (t) {
        ctx.clearRect(0, 0, W, H);
        step(ctx, W, H, mx, my, t || 0);
      },
      setPointer: function (x, y) { mx = x; my = y; },
      destroy: function () {
        dead = true;
        if (raf !== null) cancelAnimationFrame(raf);
        io.disconnect();
        hero.removeEventListener('mousemove', onMove);
        hero.removeEventListener('mouseleave', onLeave);
        hero.removeEventListener('touchmove', onTouch);
        hero.removeEventListener('touchend', onLeave);
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', measure);
        document.removeEventListener('visibilitychange', schedule);
        ctx.clearRect(0, 0, W, H);
      }
    };
  }

  /* Smooth value noise. One hash, bilinear blend, no tables. Cheap enough
     to call a few hundred times a frame. */
  function hash(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi);
    var c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  /* ═══ B · DOT MATRIX ════════════════════════════════════════════════
     A regular measured grid of dots. Idle it reads as graph paper at the
     edge of visibility. Near the cursor dots swell, brighten and push
     outward, so the interaction is legible without anything moving on
     its own. The most "instrument panel" of the three, and the cheapest:
     nothing animates unless the pointer is in the hero.                */
  function dotMatrix(canvas, hero) {
    var SPACING = 34, R = 180;
    return mount(canvas, hero, function (ctx, W, H, mx, my) {
      var cols = Math.ceil(W / SPACING), rows = Math.ceil(H / SPACING);
      var ox = (W - (cols - 1) * SPACING) / 2;
      var oy = (H - (rows - 1) * SPACING) / 2;
      var hot = mx > -9000;

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var x = ox + c * SPACING, y = oy + r * SPACING;
          var size = 0.9, alpha = 0.10;

          if (hot) {
            var dx = x - mx, dy = y - my;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d < R) {
              var f = 1 - d / R;
              f = f * f;
              x += (dx / (d || 1)) * f * 16;
              y += (dy / (d || 1)) * f * 16;
              size = 0.9 + f * 2.1;
              alpha = 0.10 + f * 0.45;
            }
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y, size, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (hot) {
        var g = ctx.createRadialGradient(mx, my, 0, mx, my, R * 0.9);
        g.addColorStop(0, 'rgba(224,0,0,0.055)');
        g.addColorStop(1, 'rgba(224,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - R, my - R, R * 2, R * 2);
      }
    });
  }

  /* ═══ C · CURL FLOW ═════════════════════════════════════════════════
     Particles advect along a slowly rotating noise field and leave short
     tails. The field drifts on its own, so the hero is alive before the
     pointer arrives; the cursor pushes particles off their streamlines
     and they ease back. Organic rather than technical, and the only one
     of the three that reads as motion design.                          */
  function curlFlow(canvas, hero) {
    var N = 240, SCALE = 0.0022, SPEED = 26, R = 170;
    var P = [];
    for (var i = 0; i < N; i++) {
      P.push({ x: Math.random(), y: Math.random(), px: 0, py: 0,
               life: Math.random() * 140, a: 0.05 + Math.random() * 0.22 });
    }
    var seeded = false;

    return mount(canvas, hero, function (ctx, W, H, mx, my, t) {
      if (!seeded) {
        for (var k = 0; k < P.length; k++) { P[k].px = P[k].x * W; P[k].py = P[k].y * H; }
        seeded = true;
      }
      var hot = mx > -9000;
      ctx.lineCap = 'round';

      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var x = p.x * W, y = p.y * H;

        // Field angle from drifting noise
        var ang = noise(x * SCALE, y * SCALE + t * 0.06) * TAU * 2;
        var vx = Math.cos(ang) * SPEED, vy = Math.sin(ang) * SPEED;

        if (hot) {
          var dx = x - mx, dy = y - my;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d > 0 && d < R) {
            var f = (1 - d / R); f = f * f;
            vx += (dx / d) * f * 320;
            vy += (dy / d) * f * 320;
          }
        }

        var nx = x + vx * 0.016, ny = y + vy * 0.016;

        /* Travel per frame is sub-pixel, so the stroke is drawn as a fixed
           tail along the field direction rather than as the step itself.
           Speed and visible length are separate concerns. */
        var mag = Math.sqrt(vx * vx + vy * vy) || 1;
        var TAIL = 9;
        ctx.globalAlpha = p.a;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - (vx / mag) * TAIL * 0.5, y - (vy / mag) * TAIL * 0.5);
        ctx.lineTo(x + (vx / mag) * TAIL * 0.5, y + (vy / mag) * TAIL * 0.5);
        ctx.stroke();

        p.x = nx / W; p.y = ny / H;
        // Respawn on exit or old age, so streamlines keep refreshing
        if (--p.life < 0 || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
          p.x = Math.random(); p.y = Math.random(); p.life = 90 + Math.random() * 160;
        }
      }
      ctx.globalAlpha = 1;

      if (hot) {
        var g = ctx.createRadialGradient(mx, my, 0, mx, my, R);
        g.addColorStop(0, 'rgba(224,0,0,0.05)');
        g.addColorStop(1, 'rgba(224,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - R, my - R, R * 2, R * 2);
      }
    });
  }

  /* ═══ D · REFINED GRID ══════════════════════════════════════════════
     The shipped idea, tightened. Two grids at different densities and
     alphas give the field depth instead of one flat plane, the warp
     falls off on a smooth curve rather than a hard radius, and the
     particles sit on a slow parallax so the hero breathes when idle.
     Closest to what is live now, which is the point.                   */
  function refinedGrid(canvas, hero) {
    var NEAR = { cols: 16, rows: 10, a: 0.045, push: 58 };
    var FAR  = { cols: 32, rows: 20, a: 0.018, push: 26 };
    var N = 70, P = [];
    for (var i = 0; i < N; i++) {
      var o = 0.06 + Math.random() * 0.26;
      P.push({ x: Math.random(), y: Math.random(),
               vx: (Math.random() - 0.5) * 0.00024,
               vy: (Math.random() - 0.5) * 0.00024,
               s: 0.8 + Math.random() * 1.5, o: o, bo: o,
               depth: 0.4 + Math.random() * 0.6 });
    }

    function grid(ctx, W, H, mx, my, cfg) {
      var radius = Math.min(W, H) * 0.3;
      var hot = mx > -9000;
      ctx.strokeStyle = 'rgba(255,255,255,' + cfg.a + ')';
      ctx.lineWidth = 0.8;

      var warp = function (bx, by) {
        if (!hot) return [bx, by];
        var dx = bx - mx, dy = by - my;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 0 || d >= radius) return [bx, by];
        // Smoothstep falloff: no visible edge where the warp stops.
        var f = 1 - d / radius;
        f = f * f * (3 - 2 * f);
        return [bx + (dx / d) * f * cfg.push, by + (dy / d) * f * cfg.push];
      };

      var r, c, pt;
      for (r = 0; r <= cfg.rows; r++) {
        ctx.beginPath();
        for (c = 0; c <= cfg.cols; c++) {
          pt = warp((c / cfg.cols) * W, (r / cfg.rows) * H);
          if (c === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }
      for (c = 0; c <= cfg.cols; c++) {
        ctx.beginPath();
        for (r = 0; r <= cfg.rows; r++) {
          pt = warp((c / cfg.cols) * W, (r / cfg.rows) * H);
          if (r === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }
    }

    return mount(canvas, hero, function (ctx, W, H, mx, my, t) {
      grid(ctx, W, H, mx, my, FAR);
      grid(ctx, W, H, mx, my, NEAR);

      var hot = mx > -9000;
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var px = p.x * W, py = p.y * H;
        // Idle drift, scaled by depth so the field has parallax
        px += Math.sin(t * 0.18 + i) * 4 * p.depth;
        py += Math.cos(t * 0.14 + i * 1.7) * 3 * p.depth;

        var pulled = false;
        if (hot) {
          var dx = px - mx, dy = py - my;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d > 0 && d < 150) {
            var f = 1 - d / 150;
            px += (dx / d) * f * 34 * p.depth;
            py += (dy / d) * f * 34 * p.depth;
            p.o = Math.min(0.72, p.bo + f * 0.5);
            pulled = true;
          }
        }
        if (!pulled) p.o += (p.bo - p.o) * 0.05;

        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = 1; else if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1; else if (p.y > 1) p.y = 0;

        ctx.globalAlpha = p.o;
        ctx.beginPath();
        ctx.arc(px, py, p.s * p.depth, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (hot) {
        var g = ctx.createRadialGradient(mx, my, 0, mx, my, 160);
        g.addColorStop(0, 'rgba(224,0,0,0.07)');
        g.addColorStop(1, 'rgba(224,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - 160, my - 160, 320, 320);
      }
    });
  }

  /* ═══ A · CURRENT (port) ════════════════════════════════════════════
     The shipped field, reimplemented on the same harness purely so it can
     be ticked and screenshotted next to the others. Values copied exactly:
     14x9 grid at 0.035, 90 particles, 130px influence, 160px red glow.  */
  function currentField(canvas, hero) {
    var COLS = 14, ROWS = 9, GLOW_R = 160, INFLUENCE = 130;
    var N = 90, P = [];
    for (var i = 0; i < N; i++) {
      var o = 0.08 + Math.random() * 0.27;
      P.push({ x: Math.random(), y: Math.random(),
               vx: (Math.random() - 0.5) * 0.0006,
               vy: (Math.random() - 0.5) * 0.0006,
               s: 1 + Math.random() * 1.5, o: o, bo: o });
    }
    return mount(canvas, hero, function (ctx, W, H, mx, my) {
      var hot = mx > -9000;
      var radius = Math.min(W, H) * 0.22;
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 0.8;

      function warp(bx, by) {
        if (!hot) return [bx, by];
        var dx = bx - mx, dy = by - my;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 0 || d >= radius) return [bx, by];
        var f = 1 - d / radius;
        var repel = f * f * 55;
        return [bx + (dx / d) * repel, by + (dy / d) * repel];
      }
      var r, c, pt;
      for (r = 0; r <= ROWS; r++) {
        ctx.beginPath();
        for (c = 0; c <= COLS; c++) {
          pt = warp((c / COLS) * W, (r / ROWS) * H);
          if (c === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }
      for (c = 0; c <= COLS; c++) {
        ctx.beginPath();
        for (r = 0; r <= ROWS; r++) {
          pt = warp((c / COLS) * W, (r / ROWS) * H);
          if (r === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }

      if (hot) {
        var g = ctx.createRadialGradient(mx, my, 0, mx, my, GLOW_R);
        g.addColorStop(0, 'rgba(224,0,0,0.07)');
        g.addColorStop(1, 'rgba(224,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(mx - GLOW_R, my - GLOW_R, GLOW_R * 2, GLOW_R * 2);
      }

      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < P.length; i++) {
        var p = P[i], px = p.x * W, py = p.y * H, pulled = false;
        if (hot) {
          var dx = px - mx, dy = py - my;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d > 0 && d < INFLUENCE) {
            var f = 1 - d / INFLUENCE;
            px += (dx / d) * f * 30; py += (dy / d) * f * 30;
            p.o = Math.min(0.7, p.bo + f * 0.5); pulled = true;
          }
        }
        if (!pulled) p.o += (p.bo - p.o) * 0.05;
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = 1; else if (p.x > 1) p.x = 0;
        if (p.y < 0) p.y = 1; else if (p.y > 1) p.y = 0;
        ctx.globalAlpha = p.o;
        ctx.beginPath(); ctx.arc(px, py, p.s, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  }

  root.HeroCandidates = {
    currentField: currentField,
    dotMatrix: dotMatrix,
    curlFlow: curlFlow,
    refinedGrid: refinedGrid
  };
})(window);
