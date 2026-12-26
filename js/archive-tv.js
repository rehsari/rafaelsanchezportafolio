/* ═══════════════════════════════════════════════════════════════════════
   ARCHIVE TV — the two old sets beside DESIGN ARCHIVE

   One piece of the archive on each, by chance, out of whatever the filters
   are showing: never the same on both, and none again until the rest have been
   on. Point at a set and it slides forward, turns up its brightness and says
   what is on it; press it and the piece opens, through its own cell in the
   grid.

   One WebGL2 canvas, transparent, over the CRT Warp backdrop. The sets are
   modelled and rendered in Blender (blender/archive_tvs.py, render.py), and
   js/archive-tv-model.js holds what comes out: the renders, laid back over a
   light shape so the sets can still turn, and what each quarter of a screen
   throws on its own cabinet, so the plastic takes the colours of the piece that
   is on. The small one is after the Brionvega Algol 11 of 1964. A channel
   changes the way a project card does on the homepage (js/signal.js). Only the glass and the floor are worked out here. It draws only while
   something moves, so at rest it costs nothing.

   There is only room for them on a wide window. Anywhere else, and without
   WebGL2, they are not there at all and nothing is fetched for them. Nothing
   here is announced, because every piece is a labelled button in the grid.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var data = window.EXPLORATION, mast = document.querySelector('.exp-masthead'), stage = document.getElementById('exp-tv');
  if (!data || !mast || !stage) return;
  var cv = stage.querySelector('canvas'), slot = stage.querySelector('.exp-slot'), tip = stage.querySelector('.exp-tip');
  var still = matchMedia('(prefers-reduced-motion: reduce)'), room = matchMedia('(min-width: 1161px)');   /* .exp-tv in exploration.html */

  /* Not built until there is a window wide enough to show it. The pictures and
     the renders are inline copies, because WebGL may not read image files when
     the page is opened straight from the folder. */
  function begin() {
    if (!room.matches) return;
    room.removeEventListener('change', begin);
    var left = 2;
    ['archive-tv-model', 'archive-stills'].forEach(function (name) {
      var js = document.createElement('script');
      js.src = './js/' + name + '.js'; js.onload = js.onerror = function () { if (!--left) build(); }; document.head.appendChild(js);
    });
  }
  room.addEventListener('change', begin); begin();

  function build() {
  var MODEL = window.ARCHIVE_TVS;
  if (!MODEL) return;
  var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return;
  var STILLS = window.ARCHIVE_STILLS || {}, items = data.items || [];

  /* ═══ The two sets ═══
     x is the middle of the set, z how far forward it stands and a how it is
     turned, in units of about seventy-five pixels. All of it as it was in
     Blender when the renders were made. */
  var SETS = MODEL.sets, N = SETS.length, VIEWS = MODEL.views.length, W0 = 7.2, H0 = 3.72, CX = 3.4, CY = 1.75, DIST = 25;
  var V = [], I = [], SV = [], SI = [];     /* cabinets, then glass */
  function bytes(b64) { var t = atob(b64), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  SETS.forEach(function (s, id) {
    s.a *= Math.PI / 180; s.y = 0; s.a0 = s.a;
    var v = new Int16Array(bytes(s.v)), n = new Uint16Array(bytes(s.i)), base = V.length / 6, i;
    /* x, y, z, set, the render that saw it best, what it is (1 the lamp, 2 a side no render saw: dark, 3 the channel dial) */
    for (i = 0; i < v.length; i += 4) V.push(v[i] / 6000, v[i + 1] / 6000, v[i + 2] / 6000, id, v[i + 3] >> 2, v[i + 3] & 3);
    for (i = 0; i < n.length; i++) I.push(base + n[i]);
    /* The glass, bulging. uv is the picture's own, the right way up. */
    var g = s.glass, ox = g[0], oy = g[1], ow = g[2], oh = g[3], bul = g[5], lc = Math.cos(g[6]), ln = Math.sin(g[6]), G = 20, g0 = SV.length / 9;
    for (var gy = 0; gy <= G; gy++) for (var gx = 0; gx <= G; gx++) {
      var u = gx / G * 2 - 1, w = gy / G * 2 - 1, fu = 1 - u * u * 0.55, fw = 1 - w * w * 0.55, nn = norm([bul * 1.1 * u * fw / ow, bul * 1.1 * w * fu / oh, 1]), gv = w * oh, gd = g[4] + bul * (fu * fw - 0.2025);
      SV.push(ox + u * ow, oy + gv * lc + gd * ln, gd * lc - gv * ln, nn[0], nn[1] * lc + nn[2] * ln, nn[2] * lc - nn[1] * ln, id, u * 0.5 + 0.5, 0.5 - w * 0.5);
      if (gx < G && gy < G) { var q = g0 + gy * (G + 1) + gx; SI.push(q, q + 1, q + G + 2, q, q + G + 2, q + G + 1); }
    }
    s.sw = ow * 2; s.sh = oh * 2; s.sx = ox; s.sy = oy;
  });
  function world(s, p, lift) {
    var c = Math.cos(s.a), n = Math.sin(s.a);
    return [s.x + p[0] * c + p[2] * n, s.y + p[1], s.z + (lift || 0) - p[0] * n + p[2] * c];
  }

  /* ═══ Shaders ═══ */
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n#define N ' + N + '\n' +
    'uniform vec4 uSet[N],uSt[N],uLit[N],uScr[N];uniform vec2 uView,uMid;uniform vec4 uCam;uniform float uS,uTime,uDpr,uFlip;\n' +
    'float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}\n' +
    'vec3 turn(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}\n';
  var PROJ =
    'vec4 proj(vec3 p){p.y*=uFlip;p-=vec3(' + CX + ',' + CY + ',-.6);p=turn(p,uCam.x);float c=cos(uCam.y),s=sin(uCam.y);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);\n' +
    '  float w=' + DIST.toFixed(1) + '-p.z;vec2 q=(uMid+vec2(p.x,-p.y)*uS*' + DIST.toFixed(1) + '/w)/uView*2.-1.;return vec4(q.x*w,-q.y*w,(60.+8.)/(60.-8.)*w-2.*60.*8./(60.-8.),w);}\n';
  var LIGHT =
    'vec3 lights(vec3 P,vec3 n,int me){vec3 c=vec3(0.);for(int i=0;i<N;i++){vec4 s=uSet[i],r=uScr[i];vec3 f=turn(vec3(0.,0.,1.),s.w);\n' +
    '  vec3 q=vec3(s.x,s.y+r.y,s.z)+turn(vec3(r.x,0.,0.),s.w)-P;float d2=dot(q,q);q*=inversesqrt(d2);\n' +
    '  c+=uLit[i].rgb*max(dot(n,q)+.06,0.)*max(dot(f,-q)+.10,0.)*r.z*r.w/(d2+.35);}return c;}\n';

  /* The renders are kept as sqrt(c / (1 + c)), which holds the dark and the
     glint on the steel in eight bits. */
  var RENDERS = 'uniform sampler2D uRoom,uGlow;uniform mat4 uMx[' + VIEWS + '];uniform vec3 uQ[N*4];\nvec3 undo(vec3 t){t*=t;return t/(1.004-t);}\n';
  var FADE = 'float a=1.;if(uFlip<0.){a=.60*exp(-vP.y*1.15)*smoothstep(0.,uS*.42,gl_FragCoord.y/uDpr);c*=.8;}o=vec4(c*a,a);}';
  var BODY_V = HEAD + PROJ + 'layout(location=0)in vec3 aP;layout(location=1)in vec3 aM;out vec3 vP,vL;flat out ivec3 vM;\n' +
    'void main(){vM=ivec3(aM+.5);vec4 s=uSet[vM.x];vL=aP;vP=s.xyz+turn(aP,s.w);gl_Position=proj(vP);}';
  var BODY_F = HEAD + RENDERS + 'uniform vec3 uDial;uniform float uTurn;in vec3 vP,vL;flat in ivec3 vM;layout(location=0)out vec4 o;\n' +
    'void main(){vec4 q=uMx[vM.y]*vec4(vL,1.);vec2 u=q.xy/q.w;vec4 st=uSt[vM.x];vec3 c=undo(texture(uRoom,u).rgb)*1.4;\n' +
    /* what its own picture throws on it, a quarter at a time */
    '  vec3 g=vec3(0.);for(int i=0;i<4;i++)g+=uQ[vM.x*4+i]*undo(texture(uGlow,(u+vec2(i&1,i>>1))*.5).rrr);c+=g;\n' +
    /* the channel dial's pointer, which turns */
    '  if(vM.z==3){vec2 d=vL.xy-uDial.xy,e=vec2(cos(uTurn),sin(uTurn));float al=dot(d,e)/uDial.z,ac=abs(dot(d,vec2(-e.y,e.x))),w=fwidth(ac);c=mix(c,vec3(.004),smoothstep(.34,.38,al)*(1.-smoothstep(.012-w*.5,.012+w*.5,ac)));}\n' +
    '  if(vM.z==2)c=vec3(.003);if(vM.z==1)c+=vec3(4.2,.14,.07)*st.x*(1.-st.w);\n' +
    '  c*=mix(.42,1.,st.z);c=c/(1.+c*.35);c=pow(c,vec3(1./2.2));' + FADE;

  var GLASS_V = HEAD + PROJ + 'layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aU;out vec3 vP,vN,vL;out vec2 vU;flat out int vI;\n' +
    'void main(){int i=int(aU.x+.5);vec4 s=uSet[i];vL=aP;vP=s.xyz+turn(aP,s.w);vN=turn(aN,s.w);vU=aU.yz;vI=i;gl_Position=proj(vP);}';
  var LENGTH = 790;                                /* four landings of 130 ms and 270 to settle */
  var GLASS_F = HEAD + '#define LENGTH ' + LENGTH.toFixed(1) + '\nprecision highp sampler2DArray;' + RENDERS + 'uniform vec2 uPan[N];in vec3 vP,vN,vL;in vec2 vU;flat in int vI;uniform sampler2DArray uPics;uniform vec4 uFit[N],uFitWas[N];uniform vec2 uWas[N];uniform int uOn[N];uniform vec3 uEye;layout(location=0)out vec4 o;\n' +
    /* uSt: power, milliseconds since the channel changed, brightness, lost signal. uLit.a: how hard to drive the picture, 0 without one. uWas: the piece that was on, and the same for it. */
    'vec3 pic(vec2 u,bool now){vec4 f=now?uFit[vI]:uFitWas[vI];return texture(uPics,vec3(clamp(u,0.,1.)*f.xy+f.zw,now?float(uOn[vI]):uWas[vI].x)).rgb;}\n' +
    'float rnd(float a,float b){return fract(sin(a*12.9898+b*78.233)*43758.5453);}\n' +
    /* snow is dashes along the beam, never squares */
    'float snow(vec2 px,float f){float y=floor(px.y),w=2.+5.*rnd(y,f),x=floor((px.x+w*rnd(y+3.,f))/w),v=rnd(x+y*1.37,f+y*.11);return .05+.80*v*v;}\n' +
    'void main(){vec4 st=uSt[vI];vec2 u=vU,size=uScr[vI].zw*uS,px=vU*size;float rows=size.y/3.,t=st.y,kick=0.,gone=0.,slip=0.;bool now=true;\n' +
    /* js/signal.js, step for step: a white line lands at four heights, and where
       it lands that strip opens on the new piece, slips with its colours apart,
       loses a few rows to snow, and locks. */
    '  float sc=clamp(size.y/300.,.5,1.);if(t<LENGTH){int n=u.y<.385?0:u.y<.61?1:u.y<.775?2:3;float at=vec4(.25,.52,.70,.85)[n],age=(t-vec4(1.,0.,2.,3.)[n]*130.)/1000.,f=floor(t/45.)+1.+float(vI)*7.;\n' +
    '    if(age<0.)now=false;else{kick=exp(-age*8.)*smoothstep(LENGTH,LENGTH-70.,t);now=abs(u.y-at)<.42*(1.-exp(-age*26.));\n' +
    '      float h=floor((7.+14.*rnd(float(n)+1.,f))*sc+.5),row=floor(px.y/h),away=abs((row+.5)*h/size.y-at);\n' +
    '      slip=rnd(row+9.,f)>.4?(rnd(row,f)-.5)*kick*(.3+.7*exp(-away*9.))*38.*sc:0.;\n' +
    '      gone=rnd(row+3.,f+5.)>.66?clamp((kick-.12)/.38,0.,1.)*exp(-away*5.)*.82:0.;}}\n' +
    '  float ab=max(.0035*size.x,kick*2.4*sc+abs(slip)*.16),gain=now?uLit[vI].a:uWas[vI].y;\n' +
    '  vec3 c=vec3(pic(u-vec2(slip+ab,0.)/size.x,now).r,pic(u-vec2(slip,0.)/size.x,now).g,pic(u-vec2(slip-ab,0.)/size.x,now).b);\n' +
    '  float sn=snow(px,floor(uTime*22.)+float(vI)*7.);c=mix(c,vec3(sn,sn,sn*.96),max(gone,step(gain,.01)));\n' +
    /* nothing to show: dead glass with a little snow on it */
    '  vec3 off=vec3(.030,.028,.036)+vec3(.055,.052,.062)*sn;c=mix(c,off,st.w);\n' +
    '  float lum=dot(c,vec3(.3,.59,.11));c=mix(c,c*c*(3.-2.*c),.45)*1.16*max(gain,.6);\n' +
    '  float fw=fwidth(vU.y)*rows,beam=.5+.5*cos(6.28318*vU.y*rows);c*=mix(1.,beam*1.32+.24,(mix(.40,.16,lum)+kick*.25)*(1.-smoothstep(.45,.9,fw)));\n' +
    '  float m=mod(floor(gl_FragCoord.x/max(1.,floor(uDpr+.5))),3.);c*=mix(vec3(1.),vec3(m<.5?1.3:.85,m>.5&&m<1.5?1.3:.85,m>1.5?1.3:.85),.24);\n' +
    /* the line, dark either side so it reads on a white page too */
    '  if(t<520.){float d=abs(u.y-vec4(.52,.25,.70,.85)[int(t/130.)])*size.y,k=d/(46.*sc),j=d/(12.*sc);c*=1.-.5*(k<.4?mix(1.,.25,k/.4):mix(.25,0.,min(1.,(k-.4)/.6)));\n' +
    '    c=mix(c,vec3(1.,.98,.94),.3*(j<.4?mix(1.,.25,j/.4):mix(.25,0.,min(1.,(j-.4)/.6))));c=mix(c,vec3(1.),1.-smoothstep(.7,1.5,d));}\n' +
    '  vec2 e=abs(vU*2.-1.);c*=1.-.42*pow(max(e.x,e.y),6.)-.16*dot(e,e)*.5;\n' +
    /* power: a line, then the picture opening out of it */
    '  float p=st.x,op=smoothstep(.25,1.,p),y=abs(vU.y-.5)*2.,ln=smoothstep(0.,.25,p)*(1.-smoothstep(.25,.8,p));\n' +
    '  c*=step(y,op+.004)*smoothstep(.2,.45,p);c+=vec3(1.,.96,.9)*ln*exp(-y*y*900.)*step(abs(vU.x-.5)*2.,smoothstep(0.,.22,p))*1.4;c+=ln*op*.35;\n' +
    /* turned up: the middle comes up and the whites stay whites */
    '  c=1.-pow(max(1.-c,0.),vec3(st.z));\n' +
    /* the room in the glass, sliding over it as the set turns */
    '  vec3 n=normalize(vN),v=normalize(uEye-vP);vec4 q=uMx[vI]*vec4(vL,1.);\n' +
    '  c+=undo(texture(uRoom,q.xy/q.w+uPan[vI]).rgb)*.24+vec3(1.,.97,.93)*pow(1.-max(dot(n,v),0.),4.)*.10+vec3(.010,.009,.012);\n' +
    '  ' + FADE;

  /* The floor: what the screens throw on it, and the dark under the sets. */
  var FLOOR_V = HEAD + PROJ + 'out vec3 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vP=vec3(mix(-7.,18.,q.x),0.,mix(-6.,9.,q.y));gl_Position=proj(vP);}';
  var FLOOR_F = HEAD + LIGHT + 'in vec3 vP;layout(location=0)out vec4 o;void main(){vec3 c=lights(vP,vec3(0.,1.,0.),-1)*.16;float dk=0.;\n' +
    '  for(int i=0;i<N;i++){vec4 s=uSet[i],r=uScr[i];vec3 q=turn(vP-vec3(s.x,0.,s.z-1.1),-s.w);vec2 d=max(abs(q.xz)-vec2(r.z*.60,1.05),0.);dk=max(dk,exp(-dot(d,d)*3.2));}\n' +
    '  float yb=gl_FragCoord.y/uDpr;float f=smoothstep(0.,uS*.42,yb)*smoothstep(9.,3.,abs(vP.x-' + CX + '));c=pow(c/(1.+c),vec3(1./2.2))*f;float a=max(dk*.62,.22)*f;o=vec4(c*.62,max(a,max(c.r,max(c.g,c.b))*.8));}';

  var FULL_V = '#version 300 es\nout vec2 vUv;void main(){vUv=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(vUv*2.-1.,0.,1.);}';
  var DOWN_F = '#version 300 es\nprecision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uCut;void main(){vec4 c=vec4(0.);' +
    'for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=texture(uTex,vUv+(vec2(x,y)-.5)*uPx);c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c.rgb*smoothstep(uCut,uCut+.45,l),1.);}';
  var BLUR_F = '#version 300 es\nprecision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=texture(uTex,vUv+uPx*float(i)).rgb*g;w+=g;}o=vec4(c/w,1.);}';
  var OUT_F = '#version 300 es\nprecision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex,uA,uB;void main(){vec4 c=texture(uTex,vUv);vec3 g=texture(uA,vUv).rgb*.34+texture(uB,vUv).rgb*.42;' +
    'c.rgb+=g*max(1.-1.05*c.rgb,0.);o=vec4(c.rgb,max(c.a,min(1.,max(g.r,max(g.g,g.b)))));}';

  function program(vs, fs, name) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn('[tv] ' + name, gl.getShaderInfoLog(o)); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('[tv] ' + name, gl.getProgramInfoLog(p)); return null; }
    var at = {}; p.u = function (k) { return k in at ? at[k] : (at[k] = gl.getUniformLocation(p, k)); };
    return p;
  }
  var pBody = program(BODY_V, BODY_F, 'body'), pGlass = program(GLASS_V, GLASS_F, 'glass'), pFloor = program(FLOOR_V, FLOOR_F, 'floor');
  var pDown = program(FULL_V, DOWN_F, 'down'), pBlur = program(FULL_V, BLUR_F, 'blur'), pOut = program(FULL_V, OUT_F, 'out');
  if (!pBody || !pGlass || !pFloor || !pDown || !pBlur || !pOut) return;

  function mesh(v, i, sizes) {
    var a = gl.createVertexArray(), stride = sizes.reduce(function (x, y) { return x + y; }) * 4, off = 0;
    gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(i), gl.STATIC_DRAW);
    sizes.forEach(function (n, k) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, stride, off); off += n * 4; });
    return { a: a, n: i.length };
  }
  var body = mesh(V, I, [3, 3]), glass = mesh(SV, SI, [3, 3, 3]), none = gl.createVertexArray();
  V = I = SV = SI = null;

  /* ═══ The renders ═══ */
  function skin(src) {
    var im = new Image(), t = gl.createTexture(); im.src = src;
    return im.decode().then(function () {
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      return t;
    });
  }
  var roomT, glowT;

  /* ═══ Pictures ═══ */
  var TEX = 512, pics = gl.createTexture(), pad = document.createElement('canvas'), pen = pad.getContext('2d', { willReadFrequently: true });
  var reel = document.createElement('canvas'), cel = reel.getContext('2d');      /* for film: never read back, so it stays on the graphics card */
  pad.width = pad.height = reel.width = reel.height = TEX;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, pics);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, TEX, TEX, items.length);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  var fit = new Float32Array(N * 4), fitWas = new Float32Array(N * 4), was = new Float32Array(N * 2), setA = new Float32Array(N * 4), stA = new Float32Array(N * 4), litA = new Float32Array(N * 4), scrA = new Float32Array(N * 4);
  var quads = new Float32Array(N * 12), pan = new Float32Array(N * 2), views = new Float32Array([].concat.apply([], MODEL.views));
  /* The picture fills the glass and is cut the way its homepage card is. */
  function frame(s, id) {
    var p = pic[s.i], a = p.w / p.h, b = s.sw / s.sh, kx = Math.min(1, b / a), ky = Math.min(1, a / b), pos = { top: 0.06, bottom: 0.94 }[items[s.i].cardPos];
    fit.set([kx, ky, (1 - kx) / 2, (1 - ky) * (pos === undefined ? 0.5 : pos)], id * 4);
  }
  var pic = [], on = new Int32Array(N);            /* what is known of each piece, and which is on which set */
  function upload(i, src, w, h) {
    try {
      pen.drawImage(src, 0, 0, TEX, TEX);
      var d = pen.getImageData(0, 0, TEX, TEX).data, c = [0, 0, 0], q = [], n = [0, 0, 0, 0], k, j;
      /* the colour of each quarter, for the cabinet, and of the whole, for the floor */
      for (k = 0; k < 12; k++) q.push(0);
      for (k = 0; k < d.length; k += 4 * 97) {
        var at = (k >> 2) % TEX < TEX / 2 ? 0 : 1; if (k >> 2 >= TEX * TEX / 2) at += 2;
        for (j = 0; j < 3; j++) q[at * 3 + j] += Math.pow(d[k + j] / 255, 2.2); n[at]++;
      }
      for (k = 0; k < 12; k++) { q[k] /= n[k / 3 | 0]; c[k % 3] += q[k] / 4; }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, pics);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TEX, TEX, 1, gl.RGBA, gl.UNSIGNED_BYTE, pad);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      /* A white page is turned down and a night shot up, as you would. */
      pic[i] = { w: w, h: h, avg: c, quads: q, gain: Math.min(1.1, Math.pow(0.17 / Math.max(0.02, c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11), 0.24)) };
      return true;
    } catch (e) { return false; }                  /* a file the page may not read: the set shows snow */
  }
  /* A frame of film. Its colours are taken a few times a second, not every
     frame, and eased, so the light it throws does not jump. */
  function roll(f) {
    var i = f.i, v = f.v, p = pic[i];
    if (!p) return upload(i, v, v.videoWidth, v.videoHeight);
    try {
      cel.drawImage(v, 0, 0, TEX, TEX);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, pics);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TEX, TEX, 1, gl.RGBA, gl.UNSIGNED_BYTE, reel);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      if (f.n++ % 8 === 0) {
        pen.drawImage(v, 0, 0, 16, 16);
        var d = pen.getImageData(0, 0, 16, 16).data, q = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], k;
        for (k = 0; k < 1024; k++) if (k % 4 < 3) q[((k >> 2) % 16 < 8 ? 0 : 3) + (k < 512 ? 0 : 6) + k % 4] += Math.pow(d[k] / 255, 2.2) / 64;
        for (k = 0; k < 12; k++) p.quads[k] += (q[k] - p.quads[k]) * 0.35;
        for (k = 0; k < 3; k++) p.avg[k] = (p.quads[k] + p.quads[k + 3] + p.quads[k + 6] + p.quads[k + 9]) / 4;
      }
      return true;
    } catch (e) { return false; }
  }
  function load(i) {
    var it = items[i], src = it.src || it.poster, im = new Image();
    im.src = STILLS[src] || src;
    return im.decode().then(function () { upload(i, im, im.naturalWidth, im.naturalHeight); }).catch(function () {});
  }

  /* ═══ Room ═══ */
  var W = 0, H = 0, DPR = 1, S = 60, mid = [0, 0], msaa, solid, sceneT, sceneF, chain = [];
  function target(w, h) {
    var t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function drop(x) { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }
  function measure() {
    var m = stage.getBoundingClientRect(), r = slot.getBoundingClientRect();
    if (!r.width || !r.height) return;             /* put away: too narrow a window */
    var w = Math.round(m.width), h = Math.round(m.height), dpr = Math.min(devicePixelRatio || 1, 2);
    S = Math.min(r.width / W0, r.height / H0);
    mid = [r.right - m.left - (W0 - CX) * S, r.bottom - m.top - CY * S];
    if (w === W && h === H && dpr === DPR && msaa) { wakeUp(); return; }
    W = w; H = h; DPR = dpr;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (msaa) { gl.deleteRenderbuffer(msaa.c); gl.deleteRenderbuffer(msaa.d); gl.deleteFramebuffer(msaa.f); drop(sceneT); chain.forEach(drop); }
    var n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    msaa = { c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, cv.width, cv.height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msaa.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, cv.width, cv.height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msaa.d);
    sceneT = target(cv.width, cv.height);
    var q = function (k) { return [Math.max(1, cv.width / k | 0), Math.max(1, cv.height / k | 0)]; }, a = q(4), b = q(16);
    chain = [target(a[0], a[1]), target(a[0], a[1]), target(b[0], b[1]), target(b[0], b[1])];
    /* Drawn now, not on the next frame: resizing a canvas empties it. */
    if (lit) render();
    wakeUp();
  }

  /* ═══ State ═══ */
  var REST = [0.10, 0.07], cam = REST.slice(), camTo = REST.slice(), over = -1, lit = false, visible = true, away = false, dial = Math.PI / 2, dialTo = dial, raf = 0, last = 0, clock = 0;
  SETS.forEach(function (s) { s.on = 0; s.wake = 1e9; s.cut = 1e4; s.from = null; s.b = 1; s.lift = 0; s.lost = 0; s.lostTo = 0; s.i = -1; s.next = 1e12; });

  /* ═══ What is on ═══
     Chance, with two rules: the sets never show the same piece, and a piece
     does not come back until the rest have had their turn. Each set keeps its
     own time, so they hardly ever change together. */
  var hold = items.map(function (_, i) { return i; }), pack = [], turn = 0, shown = items.map(function () { return 0; });
  function stay() { return 4800 + Math.random() * 3600; }
  function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function draw() {
    var free = function (i) { return SETS.every(function (s) { return s.i !== i; }); };
    if (!pack.some(free)) {
      /* A new round. What was on longest ago comes in its first half. */
      var all = hold.filter(free).sort(function (a, b) { return shown[a] - shown[b]; }), half = Math.ceil(all.length / 2);
      pack = mix(all.slice(0, half)).concat(mix(all.slice(half)));
    }
    var at = pack.findIndex(free);
    return at < 0 ? -1 : pack.splice(at, 1)[0];
  }
  function put(id, i) {
    var s = SETS[id];
    if (i < 0 || i === s.i) return;
    cut(s, id);
    s.i = i; on[id] = i; shown[i] = ++turn; if (pic[i]) frame(s, id);
    /* twelve stops on the big set's dial; it goes the short way round */
    if (!id) { var a = Math.PI / 2 - i * Math.PI / 6 - dialTo; dialTo += Math.atan2(Math.sin(a), Math.cos(a)); }
    if (over === id) say();
    films(); wakeUp();
  }
  /* A piece that is a film runs for as long as it is on a set, and there is
     anyone to see it. */
  var reels = {}, live = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  function films() {
    var go = lit && visible && !away && !document.hidden && room.matches && !still.matches;
    SETS.forEach(function (s) {
      var it = items[s.i], f = reels[s.i];
      if (!go || !it || !it.vid || f) return;
      f = reels[s.i] = { i: s.i, n: 0, v: document.createElement('video') };
      f.v.muted = f.v.loop = f.v.playsInline = true; f.v.src = it.vid;
      f.v.addEventListener('playing', function () {
        if (!live) { wakeUp(); return; }
        if (f.on) return;
        f.on = true;
        /* drawn when the film has a new frame, and not in between */
        f.v.requestVideoFrameCallback(function next() { if (f.v.paused) { f.on = false; return; } if (!roll(f)) { f.dead = true; f.v.pause(); f.on = false; return; } wakeUp(); f.v.requestVideoFrameCallback(next); });
      });
    });
    Object.keys(reels).forEach(function (i) {
      var f = reels[i], want = go && !f.dead && SETS.some(function (s) { return s.i === f.i; });
      if (want && f.v.paused) f.v.play().catch(function () {}); else if (!want && !f.v.paused) f.v.pause();
    });
  }
  function rolling() { return Object.keys(reels).some(function (i) { return !reels[i].v.paused; }); }
  function rest() { var now = performance.now(); SETS.forEach(function (s, id) { s.next = now + stay() * (id ? 0.6 : 1); }); }
  /* What is on now is what the change starts from. */
  function cut(s, id) {
    if (!lit || still.matches) return;
    s.cut = 0; s.from = pic[s.i]; was[id * 2] = s.i; was[id * 2 + 1] = s.from ? s.from.gain : 0;
    fitWas.set(fit.subarray(id * 4, id * 4 + 4), id * 4);
  }
  function step(dt, now) {
    var busy = false, ease = function (a, b, r) { var v = a + (b - a) * (1 - Math.exp(-dt * r)); if (Math.abs(b - v) < 0.0015) return b; busy = true; return v; };
    if (still.matches) ease = function (a, b) { return b; };
    dial = ease(dial, dialTo, 16);
    cam[0] = ease(cam[0], camTo[0], 5); cam[1] = ease(cam[1], camTo[1], 5);
    SETS.forEach(function (s, id) {
      if (now >= s.wake && s.on < 1) { s.on = still.matches ? 1 : Math.min(1, s.on + dt / 0.55); busy = busy || s.on < 1; }
      else if (s.on < 1 && s.wake < 1e9) busy = true;
      /* The one you point at is turned up. */
      s.b = ease(s.b, over === id ? 1.6 : 1, 9); s.lift = ease(s.lift, over === id ? 1 : 0, 8); s.lost = ease(s.lost, s.lostTo, 7);
      if (s.cut < LENGTH) { s.cut += dt * 1000; busy = true; }
      setA.set([s.x, s.y, s.z + s.lift * 1.1, s.a * (1 - s.lift * 0.7)], id * 4);
      stA.set([s.on, s.cut, s.b, s.lost], id * 4);
      var p = pic[s.i], c = p ? p.avg : [0.2, 0.2, 0.2], f = s.from, to = f ? Math.min(1, s.cut / 520) : 1, e = s.on * (1 - s.lost * 0.97) * s.b * 3.1; if (to < 1) c = c.map(function (v, k) { return f.avg[k] + (v - f.avg[k]) * to; });
      litA.set([c[0] * e, c[1] * e, c[2] * e, p ? p.gain : 0], id * 4);
      /* the cabinet goes from the light of one to the light of the other as the strips come in */
      var g = s.on * (1 - s.lost) * GLOW[id] * s.b; for (var k = 0; k < 12; k++) quads[id * 12 + k] = ((p ? p.quads[k] * p.gain : 0) * to + (f ? f.quads[k] * f.gain : 0) * (1 - to)) * g;
      var turned = cam[0] - REST[0] + (setA[id * 4 + 3] - s.a0); pan[id * 2] = -turned * 0.42; pan[id * 2 + 1] = (cam[1] - REST[1]) * 0.42;
      scrA.set([s.sx, s.sy, s.sw, s.sh], id * 4);
    });
    return busy;
  }

  var GLOW = [1.9, 1.0];
  function common(p, flip) {
    gl.useProgram(p);
    gl.uniform4fv(p.u('uSet[0]'), setA); gl.uniform4fv(p.u('uSt[0]'), stA); gl.uniform4fv(p.u('uLit[0]'), litA); gl.uniform4fv(p.u('uScr[0]'), scrA);
    gl.uniform2f(p.u('uView'), W, H); gl.uniform2f(p.u('uMid'), mid[0], mid[1]); gl.uniform4f(p.u('uCam'), cam[0], cam[1], 0, 0);
    gl.uniform1f(p.u('uS'), S); gl.uniform1f(p.u('uTime'), clock % 100); gl.uniform1f(p.u('uDpr'), DPR); gl.uniform1f(p.u('uFlip'), flip);
    var cy = Math.cos(cam[1]), ex = -Math.sin(cam[0]) * cy * DIST, ez = Math.cos(cam[0]) * cy * DIST;
    gl.uniform3f(p.u('uEye'), CX + ex, CY + Math.sin(cam[1]) * DIST, ez);
  }
  function renders(p) {
    gl.uniformMatrix4fv(p.u('uMx[0]'), false, views); gl.uniform3fv(p.u('uQ[0]'), quads);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, roomT); gl.uniform1i(p.u('uRoom'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glowT); gl.uniform1i(p.u('uGlow'), 2);
  }
  function heap(flip) {
    common(pBody, flip); renders(pBody); gl.uniform3fv(pBody.u('uDial'), MODEL.dial); gl.uniform1f(pBody.u('uTurn'), dial);
    gl.bindVertexArray(body.a); gl.drawElements(gl.TRIANGLES, body.n, gl.UNSIGNED_INT, 0);
    common(pGlass, flip); renders(pGlass); gl.uniform2fv(pGlass.u('uPan[0]'), pan); gl.uniform4fv(pGlass.u('uFit[0]'), fit); gl.uniform1iv(pGlass.u('uOn[0]'), on); gl.uniform4fv(pGlass.u('uFitWas[0]'), fitWas); gl.uniform2fv(pGlass.u('uWas[0]'), was);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pics); gl.uniform1i(pGlass.u('uPics'), 0);
    gl.bindVertexArray(glass.a); gl.drawElements(gl.TRIANGLES, glass.n, gl.UNSIGNED_INT, 0);
  }
  function pass(p, to, texs) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : cv.width, to ? to.h : cv.height);
    gl.useProgram(p); texs.forEach(function (t, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t[1].t); gl.uniform1i(p.u(t[0]), i); });
  }
  function go() { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  function render() {
    if (!msaa) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.f); gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    heap(-1);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    common(pFloor, 1); go();
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    heap(1);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaa.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneT.f);
    gl.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    /* bloom, near and wide */
    [[sceneT, 0, 1, 0.42], [chain[0], 2, 3, 0]].forEach(function (b) {
      var a = chain[b[1]], c = chain[b[2]];
      pass(pDown, a, [['uTex', b[0]]]); gl.uniform2f(pDown.u('uPx'), 2 / b[0].w, 2 / b[0].h); gl.uniform1f(pDown.u('uCut'), b[3] ? b[3] : -1); go();
      pass(pBlur, c, [['uTex', a]]); gl.uniform2f(pBlur.u('uPx'), 1.4 / a.w, 0); go();
      pass(pBlur, a, [['uTex', c]]); gl.uniform2f(pBlur.u('uPx'), 0, 1.4 / a.h); go();
    });
    pass(pOut, null, [['uTex', sceneT], ['uA', chain[0]], ['uB', chain[2]]]); go();
  }

  function tick(now) {
    raf = 0;
    if (!visible || away || document.hidden || !room.matches) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    var busy = step(dt, now);
    if (!live && rolling()) { busy = true; Object.keys(reels).forEach(function (i) { var f = reels[i]; if (!f.v.paused && f.v.readyState > 1 && !roll(f)) { f.dead = true; f.v.pause(); } }); }
    render(); label();
    if (busy) raf = requestAnimationFrame(tick);
  }
  function wakeUp() { if (!raf && lit) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* ═══ Pointing ═══ */
  function toPage(p) {
    var x = p[0] - CX, y = p[1] - CY, z = p[2] + 0.6, c = Math.cos(cam[0]), n = Math.sin(cam[0]), X = x * c + z * n, Z = -x * n + z * c;
    c = Math.cos(cam[1]); n = Math.sin(cam[1]); var Y = y * c - Z * n, w = DIST - (y * n + Z * c);
    return [mid[0] + X * S * DIST / w, mid[1] - Y * S * DIST / w];
  }
  function outline(s, lift) { return [[-s.w / 2, 0, 0], [s.w / 2, 0, 0], [s.w / 2, s.h, 0], [-s.w / 2, s.h, 0]].map(function (p) { return toPage(world(s, p, lift)); }); }
  /* Against where the sets rest, not where they have slid to. They stand in
     front of the bare end of the filter row, so they are found by where they
     are drawn. */
  var filters = document.querySelector('.exp-filters');
  function hit(e) {
    if (!lit || !room.matches || !(mast.contains(e.target) || (filters && filters.contains(e.target))) || e.target.closest('a,h1,button')) return -1;
    var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = -1, z = -9;
    SETS.forEach(function (s, id) {
      if (s.lostTo) return;
      var q = outline(s, 0), inside = true;
      for (var i = 0; i < 4; i++) { var a = q[i], c = q[(i + 1) % 4]; if ((c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]) > 3) inside = false; }
      if (inside && s.z > z) { best = id; z = s.z; }
    });
    return best;
  }
  var tipSet = tip.querySelector('.exp-tip-set'), tipName = tip.querySelector('.exp-tip-name');
  function cellOf(s) { return document.querySelectorAll('#exp-grid .expcell')[s.i]; }
  function say() {
    var s = SETS[over], it = items[s.i], cell = cellOf(s);
    tipSet.textContent = cell ? cell.getAttribute('data-lb-set') : ''; tipName.textContent = it.title || '';
    tip._w = tip.offsetWidth;
  }
  function point(id) {
    if (id === over) return;
    over = id;
    mast.style.cursor = id > -1 ? 'var(--cur-hand, pointer)' : ''; if (filters) filters.style.cursor = mast.style.cursor;
    tip.classList.toggle('on', id > -1);
    if (id > -1) say();
    rest();                                        /* nothing changes under your hand, or just after */
    wakeUp();
  }
  /* The name hangs under its set, off the front edge. */
  function label() {
    var s = SETS[over]; if (!s) return;
    var q = outline(s, s.lift * 1.1), x = Math.max(8, Math.min(W - tip._w - 16, Math.min(q[0][0], q[3][0])));
    tip.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (Math.max(q[0][1], q[1][1]) + 8).toFixed(1) + 'px,0)';
  }
  var at = null;                                   /* where the mouse was last */
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    at = [e.clientX, e.clientY];
    if (!visible || !lit) return;
    var id = e.target.closest ? hit(e) : -1;
    if (mast.contains(e.target) || id > -1) { camTo[0] = REST[0] + (e.clientX / innerWidth - 0.5) * -0.22; camTo[1] = REST[1] + (e.clientY / innerHeight - 0.4) * 0.09; wakeUp(); }
    point(id);
  }, { passive: true });
  /* The page moved and the mouse did not: the set may have gone from under it. */
  addEventListener('scroll', function () {
    if (!at || !visible || !lit || away) return;
    var el = document.elementFromPoint(at[0], at[1]);
    point(el ? hit({ target: el, clientX: at[0], clientY: at[1] }) : -1);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { at = null; camTo = REST.slice(); point(-1); wakeUp(); });
  document.addEventListener('click', function (e) {
    var id = hit(e), cell = id > -1 && cellOf(SETS[id]);
    if (!cell) return;
    /* The page closes the viewer on any click that lands outside it, so this
       one has to be over before the viewer opens. */
    point(-1); setTimeout(function () { cell.click(); }, 0);
  });
  document.addEventListener('archive:filter', function (e) {
    var tags = e.detail.tags, fits = [];
    items.forEach(function (it, i) { if (!tags.length || (it.tags || []).some(function (t) { return tags.indexOf(t) > -1; })) fits.push(i); });
    if (!fits.length) return;
    hold = fits; pack = pack.filter(function (i) { return hold.indexOf(i) > -1; });
    SETS.forEach(function (s, id) {
      s.lostTo = id && hold.length < 2 ? 1 : 0;    /* one piece, and the other set has it */
      if (hold.length < 2) { if (!id) put(0, hold[0]); }
      else if (hold.indexOf(s.i) < 0 || (id && s.i === SETS[0].i)) put(id, draw());
    });
    rest(); wakeUp();
  });

  /* A piece is open over the page (js/archive-viewer.js). */
  document.addEventListener('archive:viewer', function (e) { away = e.detail.open; rest(); films(); if (!away) wakeUp(); });

  /* ═══ Go ═══ */
  new ResizeObserver(measure).observe(stage);
  room.addEventListener('change', function () { films(); wakeUp(); });
  new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; films(); if (visible) wakeUp(); else point(-1); }).observe(mast);
  document.addEventListener('visibilitychange', function () { films(); if (!document.hidden) wakeUp(); });
  cv.addEventListener('webglcontextlost', function () { point(-1); lit = false; films(); cancelAnimationFrame(raf); stage.hidden = true; });
  put(0, draw()); put(1, draw());
  var first = SETS.map(function (s) { return s.i; });
  /* The two that are on first, and then the rest behind them. */
  Promise.all([skin(MODEL.room), skin(MODEL.glow), load(first[0]), load(first[1])]).then(function (t) {
    roomT = t[0]; glowT = t[1]; MODEL.room = MODEL.glow = null;
    var now = performance.now();
    SETS.forEach(function (s, id) { if (pic[s.i]) frame(s, id); s.wake = still.matches ? 0 : now + 150 + id * 260; });
    rest();
    lit = true; measure(); step(0, now); films(); wakeUp();
    (function more(i) { if (first.indexOf(i) > -1) more(i + 1); else if (i < items.length) load(i).then(function () { SETS.forEach(function (s, id) { if (s.i === i && pic[i]) { frame(s, id); wakeUp(); } }); setTimeout(more, 30, i + 1); }); })(0);
  });
  if (!still.matches) setInterval(function () {
    if (lit && visible && !away && room.matches && !document.hidden && over < 0) {
      var now = performance.now(), id = SETS.findIndex(function (s) { return now > s.next && !s.lostTo; });
      if (id > -1) { put(id, draw()); SETS[id].next = now + stay(); }
    }
  }, 400);
  }
})();
