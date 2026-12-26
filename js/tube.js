/* ═══════════════════════════════════════════════════════════════════════
   TUBE — the glass over the site's big headings

   Lit type with beam lines three pixels apart, a fine colour grille, red and
   cyan a hair out of register, a halo on the glass and a slight bow.

     .section-title, .contact-title   the big headings
     .exp-title, .exp-tagline         DESIGN ARCHIVE and its line, on /exploration
     .about-frame img                 the portrait, in its own colours
     .lbox-title                      the piece's name, in the archive's viewer

   The real heading stays in the page, laid out, selectable and read aloud; it
   is only made transparent once the tube has drawn it. One WebGL2 context
   draws every surface in turn and each is copied to a 2D canvas of its own.
   They are drawn as they arrive and then left alone, so at rest this costs
   nothing. The archive's title does not arrive at all: people switch between
   the two pages, so it is simply there, lit, from its first drawing. The contact heading also breaks into red phosphor under the
   pointer, and heals behind it. Without WebGL2 the headings and photograph simply show.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var hosts = [].slice.call(document.querySelectorAll('.section-title,.contact-title,.exp-title,.exp-tagline,.about-frame'));
  if (!hosts.length && !document.querySelector('.lbox-title')) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var THERE = '.exp-title,.exp-tagline';
  var PAD = 44;                                  /* room for the halo, page px */

  var VS = '#version 300 es\nout vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(vUv.x*2.-1.,1.-vUv.y*2.,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;\n' +
    'in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uSize;uniform float uTime,uDpr,uKick,uBeam,uBreak;uniform sampler2D uBrush;\n' +
    'float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}\n' +
    'vec4 S(vec2 p){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec4(0.);return textureLod(uTex,p,0.);}\n' +
    'void main(){\n' +
    '  vec2 c=vUv*2.-1.;c.y*=1.+.016*c.x*c.x;c.x*=1.+.004*c.y*c.y;\n' +
    '  vec2 uv=c*.5+.5;float y=uv.y*uSize.y;\n' +
    /* the sync fault it arrives with: a few rows at a time, in hard steps */
    '  float gt=floor(uTime*16.),row=floor(uv.y*mix(5.,16.,hash(vec2(gt,4.2))));\n' +
    '  float g=step(1.-.5*uKick,hash(vec2(row,gt)))*step(.02,uKick);\n' +
    '  float th=(hash(vec2(row*1.7,gt+3.))-.5)*g*uKick;\n' +
    '  uv.x+=(th*70.+(hash(vec2(floor(y/3.),floor(uTime*30.)))-.5)*uKick*4.)/uSize.x;\n' +
    '  float ab=(.55+uKick*3.+abs(th)*22.)/uSize.x;\n' +
    /* Where the pointer has been, nine-pixel blocks of raw phosphor: how much
       of a letter is in the block decides how brightly it burns. */
    '  float brk=0.;vec4 em=vec4(0.);\n' +
    '  if(uBreak>.5){vec2 k=floor(uv*uSize/9.),at=(k+.5)*9./uSize;brk=step(hash(k)*.7+.15,texture(uBrush,at).r);\n' +
    '    if(brk>.5){int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);ivec2 q=ivec2(k)&3;\n' +
    '      float v=floor(textureLod(uTex,at,log2(9.*uDpr)).a*3.+(float(b[q.y*4+q.x])+.5)/16.)/3.;vec3 ink=vec3(.878,0.,0.);\n' +
    '      em=vec4(v<.5?ink*.5:v<.8?ink:mix(ink,vec3(1.,.86,.78),.6),1.)*step(.2,v);}}\n' +
    '  vec4 r=S(uv-vec2(ab,0.)),m=S(uv),b=S(uv+vec2(ab,0.));\n' +
    '  if(brk>.5)r=m=b=em;\n' +
    '  vec3 col=vec3(r.r,m.g,b.b);float a=max(max(r.a,m.a),b.a);\n' +
    '  vec3 bl=textureLod(uTex,uv,3.).rgb*.30+textureLod(uTex,uv,4.5).rgb*.34+textureLod(uTex,uv,6.).rgb*.36;\n' +
    '  float lum=dot(col,vec3(.3,.59,.11)),beam=.5+.5*cos(6.28318*y/3.);\n' +
    '  col*=mix(1.,beam*1.32+.24,mix(.42,.17,lum));\n' +
    '  float t=mod(floor(gl_FragCoord.x/max(1.,floor(uDpr+.5))),3.);\n' +
    '  col*=mix(vec3(1.),vec3(t<.5?1.3:.85,t>.5&&t<1.5?1.3:.85,t>1.5?1.3:.85),.30);\n' +
    '  vec3 glow=(bl*bl*.55+bl*.16)*(1.-.88*a);glow*=mix(vec3(1.),vec3(1.,.3,.26),brk);col+=glow;\n' +
    '  o=vec4(col,max(a,min(1.,max(glow.r,max(glow.g,glow.b)))));\n' +
    /* and the beam that writes it on, from the top */
    '  float s=uBeam-vUv.y;o*=step(0.,s);o.rgb+=o.a*.5*exp(-max(s,0.)*22.)*step(uBeam,1.3);}';

  var glc, gl, prog, U = {};
  function start() {
    if (gl !== undefined) return !!gl;
    glc = document.createElement('canvas');
    gl = glc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }) || null;
    if (!gl) return false;
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
      var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('[tube]', gl.getProgramInfoLog(p)); gl = null; return false; }
    prog = p; gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
    ['uSize', 'uTime', 'uDpr', 'uKick', 'uBeam', 'uBreak', 'uBrush'].forEach(function (k) { U[k] = gl.getUniformLocation(p, k); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.uniform1i(U.uBrush, 1);
    glc.addEventListener('webglcontextlost', function () {
      cancelAnimationFrame(raf); raf = 0; gl = null;
      all.forEach(function (s) { s.cv.remove(); s.host.classList.remove('is-tube'); });
      all = [];
    });
    return true;
  }

  var all = [], raf = 0, last = 0;

  /* The heading's own glyphs, read off the page one by one, so the tube's copy
     lands on the pixels the real one is holding. */
  function glyphs(h) {
    var out = [], range = document.createRange(), node;
    var walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, {
      acceptNode: function (t) { return t.parentElement.closest('.gh') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    while ((node = walk.nextNode())) for (var i = 0; i < node.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      out.push([node.data[i], range.getBoundingClientRect(), node.parentElement]);
    }
    return out;
  }

  function measure(s) {
    var box = s.host.getBoundingClientRect(), src = document.createElement('canvas'), g = src.getContext('2d');
    if (!box.width || !box.height) return false;
    var dpr = s.dpr = Math.min(devicePixelRatio || 1, 2), l = 0, t = 0, w = box.width, h = box.height;
    if (s.photo) {
      src.width = Math.round(w * dpr); src.height = Math.round(h * dpr);
      var im = s.photo, k = Math.max(src.width / im.naturalWidth, src.height / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
      var pos = getComputedStyle(im).objectPosition.split(' ').map(parseFloat);
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, (src.width - iw) * (isNaN(pos[0]) ? 50 : pos[0]) / 100, (src.height - ih) * (isNaN(pos[1]) ? 50 : pos[1]) / 100, iw, ih);
    } else {
      var gs = glyphs(s.host);
      if (!gs.length) return false;
      l = Math.min.apply(0, gs.map(function (x) { return x[1].left; })) - box.left - PAD;
      t = Math.min.apply(0, gs.map(function (x) { return x[1].top; })) - box.top - PAD;
      w = Math.ceil(Math.max.apply(0, gs.map(function (x) { return x[1].right; })) - box.left + PAD - l);
      h = Math.ceil(Math.max.apply(0, gs.map(function (x) { return x[1].bottom; })) - box.top + PAD - t);
      src.width = Math.round(w * dpr); src.height = Math.round(h * dpr);
      var cs = getComputedStyle(s.host);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = getComputedStyle(document.body).color;
      /* The archive title's two words are different sizes. */
      var of = null, up = 0;
      gs.forEach(function (x) {
        if (x[2] !== of) { of = x[2]; g.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + getComputedStyle(of).fontSize + ' ' + cs.fontFamily; up = g.measureText('H').fontBoundingBoxAscent; }
        g.fillText(x[0], x[1].left - box.left - l, x[1].top - box.top - t + up);
      });
    }
    s.cv.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + h + 'px';
    s.l = l; s.t = t; s.w = w; s.h = h; s.brush = null; s.brushing = false; s.cv.width = src.width; s.cv.height = src.height;
    if (!s.tex) s.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    return true;
  }

  function draw(s, now) {
    var W = s.cv.width, H = s.cv.height;
    if (glc.width < W) glc.width = W;
    if (glc.height < H) glc.height = H;
    gl.viewport(0, 0, W, H);
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.uniform2f(U.uSize, s.w, s.h); gl.uniform1f(U.uDpr, s.dpr);
    gl.uniform1f(U.uTime, now / 1000 % 1000); gl.uniform1f(U.uKick, s.kick); gl.uniform1f(U.uBeam, s.beam);
    gl.uniform1f(U.uBreak, s.brushing ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var g = s.cv.getContext('2d');
    g.clearRect(0, 0, W, H);
    g.drawImage(glc, 0, glc.height - H, W, H, 0, 0, W, H);
  }

  function tick(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000), more = false; last = now;
    all.forEach(function (s) {
      if (!s.live) return;
      s.beam = Math.min(2, s.beam + dt * 3.4);
      s.kick = s.kick < 0.02 ? 0 : s.kick * Math.exp(-dt * 6);
      if (s.brushing) fade(s, dt);
      s.live = s.kick > 0 || s.beam < 1.4 || s.brushing;
      draw(s, now);
      more = more || s.live;
    });
    if (more) raf = requestAnimationFrame(tick);
  }
  function kick(s, k) {
    s.kick = Math.max(s.kick, k); wake(s);
  }
  function wake(s) {
    s.live = true;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  /* Where the pointer has been, on a six-pixel grid. It presses in at once and
     takes most of a second to heal, so moving leaves a trail. */
  var REACH = 84, HEAL = 0.9;
  function press(s, x, y) {
    if (!s.brush) { s.bw = Math.ceil(s.w / 6); s.bh = Math.ceil(s.h / 6); s.brush = new Float32Array(s.bw * s.bh); s.bytes = new Uint8Array(s.bw * s.bh); }
    var R = REACH / 6, hit = false; x /= 6; y /= 6;
    for (var j = Math.max(0, Math.floor(y - R)); j < Math.min(s.bh, y + R); j++)
      for (var i = Math.max(0, Math.floor(x - R)); i < Math.min(s.bw, x + R); i++) {
        var v = Math.min(1, (1 - Math.hypot(i - x, j - y) / R) * 1.9), k = j * s.bw + i;
        if (v > s.brush[k]) { s.brush[k] = v; hit = true; }
      }
    if (hit) { s.brushing = true; wake(s); }
  }
  function fade(s, dt) {
    s.brushing = false;
    for (var i = 0; i < s.brush.length; i++) {
      var v = s.brush[i] = Math.max(0, s.brush[i] - dt / HEAL);
      s.bytes[i] = v * 255; if (v > 0) s.brushing = true;
    }
    gl.activeTexture(gl.TEXTURE1);
    if (!s.btex) s.btex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, s.btex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, s.bw, s.bh, 0, gl.RED, gl.UNSIGNED_BYTE, s.bytes);
    gl.activeTexture(gl.TEXTURE0);
  }

  function mount(host) {
    if (!start()) return;
    var cv = document.createElement('canvas');
    cv.className = 'tube'; cv.setAttribute('aria-hidden', 'true');
    var there = still.matches || host.matches(THERE);
    var s = { host: host, cv: cv, photo: host.querySelector(':scope > img'), beam: there ? 2 : 0, kick: 0, live: false, seen: false };
    if (!measure(s)) return;
    host.appendChild(cv); host.classList.add('is-tube'); all.push(s);
    if (there) draw(s, 0);
    var size = function () { return host.clientWidth + 'x' + host.clientHeight; }, was = size();
    var again = function () { if (gl && measure(s)) draw(s, 0); };
    new ResizeObserver(function () { if (size() !== was) { was = size(); if (host.clientWidth) again(); } }).observe(host);
    /* The display face can land after the first drawing. */
    if (!s.photo && document.fonts) document.fonts.addEventListener('loadingdone', again);
    if (there) return;
    new IntersectionObserver(function (es) {
      s.seen = es[es.length - 1].isIntersecting;
      if (s.seen && !s.on) { s.on = true; kick(s, s.photo ? 0.7 : 1); }
    }, { threshold: 0.2 }).observe(host);
    /* The contact heading has always torn once every nine seconds. */
    if (host.matches('.contact-title')) setInterval(function () { if (gl && s.seen && !document.hidden) kick(s, 0.7); }, 9000);
    if (host.matches('.contact-title') && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      (host.closest('section') || host).addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !gl || s.beam < 1.4) return;
        var b = host.getBoundingClientRect();
        press(s, e.clientX - b.left - s.l, e.clientY - b.top - s.t);
      }, { passive: true });
    }
  }

  /* For a heading whose words change (js/archive-viewer.js): writes the new
     ones on. */
  window.tube = { show: function (host) {
    var s = all.filter(function (x) { return x.host === host; })[0];
    if (!s) { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { if (!all.some(function (x) { return x.host === host; })) mount(host); }); return; }
    if (!gl || !measure(s)) return;
    if (still.matches) { draw(s, 0); return; }
    s.beam = 0; kick(s, 1);
  } };

  /* Built just before it is needed, and not before the face has loaded. */
  hosts.forEach(function (h) {
    /* Not kept waiting for faces it does not use. */
    if (h.matches(THERE) && document.fonts) {
      var c = getComputedStyle(h), go = function () { mount(h); };
      document.fonts.load(c.fontStyle + ' ' + c.fontWeight + ' 100px ' + c.fontFamily).then(go, go);
      return;
    }
    new IntersectionObserver(function (es, ob) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      ob.disconnect();
      var im = h.querySelector(':scope > img');
      (im ? (im.loading = 'eager', im.decode()) : document.fonts ? document.fonts.ready : Promise.resolve())
        .then(function () { mount(h); }).catch(function () {});
    }, { rootMargin: '500px' }).observe(h);
  });
})();
