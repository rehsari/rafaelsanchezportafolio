/*!
 * RCS Boot — analog loading screen for rafaelsanchez.design
 *
 * One centred "Loading ······ 98 %" line on a flashing, glowing old screen,
 * then a glitch tear that breaks away, block by block, onto the real page.
 *
 * The glitch is the page: it is painted from the live DOM, and the hero's
 * chrome lettering, which is drawn by a shader this can't read, is painted from
 * a picture of that same chrome (see js/home/loader.js). The black
 * cover goes the moment the glitch starts, so what is behind a missing block is
 * the site and never an empty screen.
 *
 * No dependencies. WebGL, with a plain fade without it. Respects
 * prefers-reduced-motion.
 *
 *   RCSBoot.init({ ...options })   start it (call as early as possible)
 *   RCSBoot.ready()                the real assets are loaded (if autoReady:false)
 *   RCSBoot.touch()                something the picture is made of has arrived
 *   RCSBoot.skip()                 jump to the glitch (also: any key / click)
 *   RCSBoot.replay('full'|'short') play again (for testing)
 *
 * The picture is painted from the live page. Mark what goes in it:
 *   data-crt            plain text (the element's own font, size, colour, spacing)
 *   data-crt="box"      bordered/filled box      data-crt="rule"   a bar with a line under it
 *   data-crt="image"    <img> (same origin), inline <svg> or 2D <canvas>
 *   data-crt="dots"     little round children, each in its own colour
 */
(function () {
'use strict';
if (window.RCSBoot) return;

const DEFAULTS = {
  root: null,                       // element to scan for [data-crt]; default document.body
  label: 'Loading',
  waitingLabel: 'Waiting',
  font: '"Barlow Condensed", "Arial Narrow", sans-serif',
  fontWeight: 500,
  fonts: ['500 20px "Barlow Condensed"'],      // waited for before starting (max 1.8s)
  phosphor: '#f4f4f4',
  accent: '#e00000',
  background: null,                 // colour behind the page; default = body background
  drawBackground: null,             // (ctx, W, H) => {} backdrops, under everything tagged
  drawOver: null,                   // (ctx, W, H, images) => {} artwork, over everything tagged; images is false where local pictures can't be read
  timeline: {                       // seconds: picture holds, count starts, glitch, glass gone
    full:  { pw:.8,  boot:.55, hand:3.2,  end:4.3 },
    short: { pw:.45, boot:.3,  hand:1.35, end:2.45 }
  },
  rememberSession: true,
  sessionKey: 'rcs-booted',
  autoReady: true,                  // ready = window load + fonts. Set false and call RCSBoot.ready() yourself
  zIndex: 2147483646,               // above grain / scanline overlays
  maxWait: 6,                       // seconds after the page has been read: if ready() never comes, go anyway
  giveUp: 9,                        // seconds in all, however little of the page has come
  onReveal: null,                   // the page under the glass should start moving
  onDone: null                      // the glass is gone
};

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
let O, bootEl, gc;
const getSite = () => (typeof O.root === 'string' ? document.querySelector(O.root) : O.root) || document.body;

/* ---------- utils ---------- */
const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
const seg = (t,a,b) => clamp((t-a)/(b-a));
const eIO = k => k<.5 ? 4*k*k*k : 1 - (-2*k+2)**3/2;
const hash = n => { const s = Math.sin(n*12.9898)*43758.5453; return s - Math.floor(s); };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };
const call = f => { if (f) try { return f(); } catch(e){ console.warn('[RCSBoot]', e); } };

/* ---------- overlay ---------- */
function mount(){
  const st = document.createElement('style');
  st.id = 'rcs-boot-style';
  st.textContent = `
#rcs-boot{position:fixed;inset:0;z-index:${O.zIndex};background:#000;cursor:var(--cur-hand,pointer);touch-action:none}
#rcs-boot.rcs-clear{background:transparent}
#rcs-boot.rcs-gone{display:none}
#rcs-boot canvas{position:absolute;inset:0;width:100%;height:100%;display:block}`;
  document.head.appendChild(st);
  bootEl = document.createElement('div'); bootEl.id = 'rcs-boot'; bootEl.setAttribute('aria-hidden', 'true');
  gc = document.createElement('canvas'); bootEl.appendChild(gc);
  document.body.appendChild(bootEl);
}

/* ---------- two sources: the line, the page ---------- */
const osd = document.createElement('canvas');
let page = document.createElement('canvas');
let x = page.getContext('2d');                 // whichever is being drawn into
let W = 0, H = 0, DPR = 1, PS = 1;
function size(){
  W = innerWidth; H = innerHeight;
  DPR = Math.min(devicePixelRatio || 1, 2);
  PS = Math.min(DPR, Math.sqrt((matchMedia('(pointer: coarse)').matches ? 1.6e6 : 3.2e6)/(W*H)));
  gc.width = Math.round(W*DPR); gc.height = Math.round(H*DPR);
  page.width = Math.round(W*PS); page.height = Math.round(H*PS);
  layoutLine();
  if (gl) glSize();
}
const HAS_LS = 'letterSpacing' in CanvasRenderingContext2D.prototype;
let LS = 0;
function setLS(px){ LS = px || 0; if (HAS_LS) x.letterSpacing = LS + 'px'; }
function tw(str){ return x.measureText(str).width + (HAS_LS ? 0 : LS*[...str].length); }
function text(str, x0, y){
  if (HAS_LS || !LS){ x.fillText(str, x0, y); return; }
  const al = x.textAlign, w = tw(str); let cx = al === 'center' ? x0 - w/2 : x0;
  x.textAlign = 'left';
  for (const ch of str){ x.fillText(ch, cx, y); cx += x.measureText(ch).width + LS; }
  x.textAlign = al;
}

/* ---------- the line:  Loading · · · · · · · · 98 % ---------- */
const L = {};
function layoutLine(){
  L.fs = clamp(Math.min(W*.0145, H*.027), 14, 24);
  L.w = Math.min(W - 2*Math.max(20, W*.07), L.fs*15); L.pad = L.fs;
  L.box = [Math.round((W - L.w)/2 - L.pad), Math.round(H/2 - L.fs*1.5), Math.round(L.w + L.pad*2), Math.round(L.fs*3)];
  osd.width = L.box[2]*DPR; osd.height = L.box[3]*DPR; L.key = '';
}
function drawLine(t, prog, holding){
  const blink = Math.floor(t*8)%2, key = Math.floor(prog*100) + '|' + (prog < 1 && blink) + '|' + holding;
  if (key === L.key) return false;
  L.key = key;
  x = osd.getContext('2d');
  x.setTransform(DPR,0,0,DPR,0,0); x.clearRect(0, 0, L.box[2], L.box[3]);
  const fs = L.fs, x0 = L.pad, base = fs*1.84;
  x.font = `${O.fontWeight} ${fs}px ${O.font}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = O.phosphor;
  setLS(fs*.22);
  text(holding ? O.waitingLabel : O.label, x0, base);
  // the figures keep to columns of their own, so nothing shuffles as they turn
  const dw = tw('0'), pc = tw('%') - fs*.22, n0 = x0 + L.w - pc - fs*.3 - dw*3;
  [...String(Math.floor(prog*100)).padStart(3, ' ')].forEach((d, i) => { if (d !== ' ') text(d, n0 + dw*(i + 1) - tw(d), base); });
  text('%', x0 + L.w - pc, base);
  const a0 = x0 + tw(O.label) + fs*.2, a1 = n0 - fs*.2;
  setLS(0);
  // leader dots = the bar, blinking accent at its head
  const step = Math.max(6, fs*.36), n = Math.max(4, Math.floor((a1 - a0)/step)), on = Math.round(prog*n), r = Math.max(1.1, fs*.055);
  for (let i=0;i<n;i++){
    const head = i === on - 1 && prog < 1;
    x.fillStyle = head && blink ? O.accent : i < on ? O.phosphor : rgba(O.phosphor, .18);
    x.beginPath(); x.arc(a0 + i*step + r, base - r, r, 0, 6.2832); x.fill();
  }
  return true;
}

/* ---------- the page, painted from live DOM geometry ---------- */
let ITEMS = [], noImg = false, dirty = false, paintedAt = -9;
function sameOrigin(u){ try { const o = new URL(u, location.href); return o.protocol === 'data:' || o.protocol === 'blob:' || o.origin === location.origin; } catch(e){ return false; } }
function visibleText(el){
  let s = '';
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());){
    const p = n.parentElement; if (!p) continue;
    if (p !== el){
      const r = p.getBoundingClientRect(), c = getComputedStyle(p);
      if (r.width <= 1 || r.height <= 1 || c.visibility === 'hidden' || c.opacity === '0' || (c.clip && c.clip !== 'auto')) continue;
    }
    s += n.nodeValue;
  }
  return s.replace(/\s+/g, ' ').trim();
}
function collect(){
  ITEMS = [...getSite().querySelectorAll('[data-crt]')].map(el => {
    const it = { el, kind: el.dataset.crt || 'text', r: el.getBoundingClientRect(), cs: getComputedStyle(el), a: 1 };
    for (let p = el; p && p !== document.body; p = p.parentElement) it.a *= parseFloat(getComputedStyle(p).opacity);
    if (it.kind === 'text' || it.kind === 'box') it.text = visibleText(el);
    if (it.kind === 'image'){
      if (el.tagName === 'IMG'){ if (el.complete && sameOrigin(el.currentSrc || el.src)) it.img = el; }
      else if (el.tagName === 'CANVAS') it.img = el;
      else if (el.tagName.toLowerCase() === 'svg' && it.r.width){
        const c = el.cloneNode(true); c.setAttribute('xmlns','http://www.w3.org/2000/svg');
        c.setAttribute('width', it.r.width*2); c.setAttribute('height', it.r.height*2);
        c.setAttribute('color', it.cs.color); c.style.color = it.cs.color;
        const im = new Image(); im.onload = () => { it.img = im; dirty = true; };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      }
    }
    return it;
  }).filter(it => it.r.width > 0 && it.r.bottom > 0 && it.r.top < H && it.cs.visibility !== 'hidden');
  dirty = true;
}
function drawText({r, cs, text: txt}){
  if (!txt) return;
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  setLS(cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing));
  if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
  const m = x.measureText('H'), up = m.fontBoundingBoxAscent, dn = m.fontBoundingBoxDescent;
  x.textBaseline = 'alphabetic'; x.fillStyle = cs.color;
  text(txt, r.left + (parseFloat(cs.paddingLeft) || 0), r.top + r.height/2 + (up - dn)/2);
}
function paintPage(){
  dirty = false; paintedAt = T;
  x = page.getContext('2d');
  x.setTransform(PS,0,0,PS,0,0); x.globalAlpha = 1; x.textAlign = 'left';
  x.fillStyle = O.background || '#0b0b0c'; x.fillRect(0,0,W,H);
  if (O.drawBackground){ x.save(); call(() => O.drawBackground(x, W, H)); x.restore(); }
  for (const it of ITEMS){
    const {r, cs, kind} = it;
    x.globalAlpha = it.a;
    if (kind === 'rule'){
      x.fillStyle = cs.backgroundColor; x.fillRect(r.left, r.top, r.width, r.height);
      if (parseFloat(cs.borderBottomWidth)){ x.fillStyle = cs.borderBottomColor; x.fillRect(r.left, r.bottom - 1, r.width, 1); }
    }
    else if (kind === 'image'){ if (it.img && !(noImg && it.el.tagName === 'IMG')) try { x.drawImage(it.img, r.left, r.top, r.width, r.height); } catch(e){} }
    else if (kind === 'dots') it.el.querySelectorAll('i').forEach(i => {
      const b = i.getBoundingClientRect(), c = getComputedStyle(i);
      x.globalAlpha = it.a*parseFloat(c.opacity); x.fillStyle = c.backgroundColor;
      x.beginPath(); x.arc(b.left + b.width/2, b.top + b.height/2, b.width/2, 0, 6.2832); x.fill();
    });
    else if (kind === 'box'){
      x.fillStyle = cs.backgroundColor; x.fillRect(r.left, r.top, r.width, r.height);
      const bw = parseFloat(cs.borderTopWidth) || 0;
      if (bw){ x.strokeStyle = cs.borderTopColor; x.lineWidth = bw; x.strokeRect(r.left + bw/2, r.top + bw/2, r.width - bw, r.height - bw); }
      if (!it.el.children.length) drawText(it);
    }
    else drawText(it);
  }
  x.globalAlpha = 1; setLS(0);
  if (O.drawOver){ x.save(); call(() => O.drawOver(x, W, H, !noImg)); x.restore(); }
}

/* ================= WebGL: the tube ================= */
const VS = `attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;uniform float uCurv,uZoom,uTime;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
uniform float uBands,uBurst;
// old-screen light flashes: bands pop in/out at random heights, in bursts; thin lines roll while lit
vec3 flash(float y,float t){
  float g=max(uBurst,step(.72,h(vec2(floor(t*.8),9.))));
  float wide=0.,thin=0.;
  for(int i=0;i<4;i++){
    float f=float(i);
    float k=floor(t*(1.8+f*.7)+f*.37);
    float on=step(mix(.93,.6,g),h(vec2(f*7.1,k)));
    float c=h(vec2(f*3.3,k+.5));
    float hh=mix(.012,.085,h(vec2(f*1.9,k+1.)));
    wide+=on*smoothstep(hh,hh*.4,abs(y-c))*mix(.05,.15,h(vec2(f,k+3.)));
  }
  for(int i=0;i<5;i++){
    float f=float(i)+10.;
    float k=floor(t*(1.6+float(i)*.5)+f*.21);
    float on=step(mix(.9,.62,g),h(vec2(f*5.7,k)));
    float c=fract(h(vec2(f*2.1,k+.5))-t*(.03+.03*h(vec2(f,1.))));
    float d=(y-c)/.0016;
    thin+=on*exp(-d*d)*mix(.12,.38,h(vec2(f,k+2.)));
  }
  return vec3(wide,thin,g);
}
vec2 warp(vec2 uv){vec2 c=uv*2.-1.;c/=uZoom;float k=.12*uCurv;c.x*=1.+k*c.y*c.y;c.y*=1.+k*1.4*c.x*c.x;c/=1.+k*1.4;return c*.5+.5;}
`;
// pass A: signal → phosphor (geometry, sync faults, chroma, bloom, persistence)
const FA = HEAD + `
uniform sampler2D uSrc,uPrev;uniform vec2 uSrcRes;uniform vec3 uDecay;uniform vec4 uRect;uniform float uMono;
uniform float uSig,uOpen,uOpenX,uLine,uBright,uWob,uAb,uTrack,uGlitch,uRoll,uRollOn,uNoise,uBloom;
// the line fills only its own box of the screen, the page all of it
vec3 S(vec2 p){p=(p-uRect.xy)/uRect.zw;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec3(0.);return texture2D(uSrc,p).rgb;}
void main(){
  vec2 w0=warp(vUv),w=w0;
  w.x=.5+(w.x-.5)/max(uOpenX,.002);
  w.y=.5+(w.y-.5)/max(uOpen,.002);
  w+=uWob*.012*vec2(sin(w.y*14.+uTime*31.),sin(w.x*11.-uTime*23.));
  float fy=fract(w.y+uRoll);
  float blank=uRollOn*step(.93,fy);
  w.y=mix(w.y,fy/.93,uRollOn);
  float tick=floor(uTime*30.);
  float ln=floor(w.y*uSrcRes.y*.5);
  w.x+=(h(vec2(ln,tick))-.5)*.0022*uTrack;
  float bp=1.-fract(uTime*.17+.3),bd=(w.y-bp)*26.;
  float band=exp(-bd*bd)*uTrack;
  w.x+=band*(h(vec2(ln*3.1,tick))-.5)*.035;
  vec3 fb=flash(w0.y,uTime);
  w.x+=uBands*fb.x*(h(vec2(floor(uTime*6.),floor(w0.y*40.)))-.5)*.05;
  float gt=floor(uTime*16.);
  float rows=mix(9.,44.,h(vec2(gt,4.2)));
  float row=floor(w.y*rows);
  float g=step(1.-.55*uGlitch,h(vec2(row,gt)))*step(.001,uGlitch);
  float gx=h(vec2(row*1.7,gt+3.))-.5;
  w.x+=g*gx*.22*uGlitch;
  vec2 o=vec2((uAb-1.)*.0022+g*.014,0.);
  vec3 col=S(w);
  col=max(col,S(w-o)*.32);                       // monochrome ghost echo (signal reflection), no colour split
  vec2 px=1./uSrcRes;vec3 bl=vec3(0.);
  for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 v=vec2(cos(a),sin(a))*px;
    bl+=S(w+v*3.)*.42+S(w+v*9.)*.33+S(w+v*22.)*.25;}
  // only what is lit throws a glow, so the page's dark stays dark
  bl=bl/8.;col+=max(bl-.11*uMono,0.)*uBloom;
  // no colour on the tube: it is what the page brings with it
  col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),uMono);
  col*=uBright*uSig*(1.-blank);
  float ly0=(w0.y-.5)/(uOpen*.5+.004);float lg=exp(-ly0*ly0)*smoothstep(uOpenX*.5+.01,uOpenX*.5-.01,abs(w0.x-.5));
  col+=uLine*lg*pow(1.-uOpen,2.)*1.4;
  float sn=h(vUv*uSrcRes+fract(uTime*7.)*100.);
  col+=(sn-.5)*.07*uNoise+band*sn*.22;
  vec3 prev=texture2D(uPrev,vUv).rgb;
  gl_FragColor=vec4(max(col,prev*uDecay),1.);
}`;
// pass B: phosphor → glass (beam-profile scanlines, aperture grille, tube, reflection, reveal)
const FB = HEAD + `
uniform sampler2D uPh;uniform vec2 uRes;uniform float uScan,uMask,uVig,uGlass,uFlash,uReveal,uFade,uDpr;
void main(){
  vec2 w=warp(vUv);
  vec3 c=texture2D(uPh,vUv).rgb;
  float lum=clamp(dot(c,vec3(.3,.59,.11)),0.,1.);
  float lines=uRes.y/(3.*uDpr);
  float fy=fract(w.y*lines)-.5;
  float bw=mix(.2,.52,sqrt(lum));
  float beam=exp(-(fy*fy)/(bw*bw));
  c*=mix(1.,beam*1.65,uScan);
  vec2 cc=w*2.-1.;
  float r=.085;vec2 q=abs(cc)-(1.-r);
  float dd=length(max(q,0.))-r;
  float tube=1.;
  c*=tube;
  // flashing light bands + whole-screen flicker during bursts
  vec3 fb=flash(w.y,uTime);
  float fk=h(vec2(floor(uTime*12.),1.7))-.5;
  c=c*(1.+uBands*(fb.x*2.5+fk*.05*fb.z))+uBands*(fb.x+fb.y)*(.85+.3*fk);
  float vig=pow(clamp(16.*w.x*w.y*(1.-w.x)*(1.-w.y),0.,1.),.28);
  c*=mix(1.,vig,uVig);
  float gr=smoothstep(1.15,0.,length(cc-vec2(-.5,.62)));
  c+=uGlass*tube*((.04*gr*gr+.008)+smoothstep(-.07,0.,dd)*.028);
  c*=1.+.018*sin(uTime*377.)*uScan;
  c=clamp(c+uFlash,0.,1.);
  vec2 bb=floor(gl_FragCoord.xy/(uDpr*vec2(72.,14.)));
  float thr=mix(h(bb+.37),h(vec2(bb.y,9.1)),.55);
  float a=1.-smoothstep(thr-.03,thr+.03,uReveal*1.12-.06);
  a=mix(a,1.-uReveal,uFade);
  // a block flares as it lets go
  c+=.22*exp(-abs(uReveal*1.12-.06-thr)*26.)*(1.-uFade)*step(.002,uReveal);
  gl_FragColor=vec4(c*a,a);
}`;

let gl = null, PA, PB, T_page, T_osd, sig = [], ping = 0;
function mkProg(fs){
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS],[gl.FRAGMENT_SHADER, fs]]){
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const cache = {};
  p.u = n => cache[n] ?? (cache[n] = gl.getUniformLocation(p, n));
  return p;
}
function mkTex(w, h){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w || 1, h || 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}
function glInit(){
  gl = gc.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false, depth:false});
  if (!gl) return false;
  try { PA = mkProg(FA); PB = mkProg(FB); } catch(e){ console.warn('[RCSBoot] shader', e); gl = null; return false; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  T_page = mkTex(); T_osd = mkTex();
  gc.addEventListener('webglcontextlost', () => { gl = null; if (running) finish(); });
  return true;
}
function target(w, h){
  const t = mkTex(w, h), f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
  return {t, f, w, h};
}
function glSize(){
  sig.forEach(f => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); });
  sig = [0,1].map(() => target(page.width, page.height));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function upload(tex, src){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
function glDraw(u, dt, page){
  const A = sig[ping], B = sig[1-ping]; ping = 1 - ping;
  gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h);
  gl.useProgram(PA);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, page ? T_page : T_osd); gl.uniform1i(PA.u('uSrc'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(PA.u('uPrev'), 1);
  const [bx, by, bw, bh] = page ? [0, 0, W, H] : L.box;
  gl.uniform4f(PA.u('uRect'), bx/W, 1 - (by + bh)/H, bw/W, bh/H);
  gl.uniform2f(PA.u('uSrcRes'), W, H);
  const dc = (.84**(dt*60))*u.decay; gl.uniform3f(PA.u('uDecay'), dc, dc, dc);
  for (const k of ['Curv','Zoom','Open','OpenX','Line','Bright','Wob','Ab','Track','Glitch','Roll','RollOn','Noise','Bloom','Sig','Bands','Burst','Mono']) gl.uniform1f(PA.u('u'+k), u[k]);
  gl.uniform1f(PA.u('uTime'), T);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gc.width, gc.height);
  gl.useProgram(PB);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(PB.u('uPh'), 0);
  gl.uniform2f(PB.u('uRes'), gc.width, gc.height);
  for (const k of ['Curv','Zoom','Scan','Vig','Glass','Flash','Reveal','Fade','Bands','Burst']) gl.uniform1f(PB.u('u'+k), u[k]);
  gl.uniform1f(PB.u('uDpr'), DPR); gl.uniform1f(PB.u('uTime'), T);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ================= director ================= */
let P, clock = 0, wanted = 0, tl = 0, T = 0, last = 0, speed = 1, running = false, isReady = false, skipReq = false, locked = false, live = false, prog = 0, raf = 0;

function uniforms(){
  const calm = !REDUCE;
  const u = {Curv:0, Zoom:1, Open:1, OpenX:1, Line:0, Bright:1, Wob:0, Ab:1, Track:.2, Glitch:0, Roll:0, RollOn:0, Noise:.3, Bloom:1.05,
             Scan:.45, Vig:.7, Glass:0, Bands:1, Burst:0, Sig:1, Flash:0, Reveal:0, Fade:REDUCE ? 1 : 0, Mono:0, decay:1};
  // POWER: dead screen → static + band bursts → the picture stutters on and off until it holds
  const ramp = seg(tl, P.pw*.18, P.pw), tick = Math.floor(T*20);
  if (ramp < 1){
    const r = hash(tick + .7);
    u.Sig = tl < P.pw*.18 ? 0 : r < ramp*1.15 ? 1 : (hash(tick + 3.1) < .35 ? .4 : 0);
    u.Burst = 1 - ramp*ramp;
    u.Noise = .3 + 1.1*(1 - ramp);
    u.Track = .2 + 1.6*(1 - ramp);
    u.Glitch = hash(tick + 5.3) > .7 ? .35*(1 - ramp) : 0;
    u.Bright = 1 + .5*(1 - ramp)*(hash(tick + 9.9) > .6 ? 1 : 0);
    if (tl > P.pw*.18 && tl < P.pw*.18 + .05) u.Flash = .14;
  }
  // HAND: glitch burst, then the screen flattens into the real page
  const hd = tl - P.hand;
  if (hd >= 0){
    const burst = 1 - seg(hd, 0, .3), k = eIO(seg(hd, .1, .72));
    u.Glitch = burst; u.Track = .2 + 2.2*burst; u.Burst = burst;
    u.Ab = (1 + 5*burst) * (1 - k);
    u.Curv = 0; u.Vig = .7*(1 - k); u.Noise = .3*(1 - k); u.Bloom = 1.05*(1 - k*.85); u.Bands = 1 - k;
    u.Scan = .45*(1 - eIO(seg(hd, .22, .85)));
    u.Reveal = eIO(seg(hd, .3, (P.end - P.hand) - .12));
    u.Flash = .18*Math.exp(-hd*14);
    u.decay = 1 - k; u.Mono = 1;
  }
  if (!calm){ u.Glitch = 0; u.Track = 0; u.Ab = 1; u.Flash = 0; u.Burst = 0; u.Bands = 0; u.Sig = ramp; u.Bright = 1; }
  return u;
}

function frame(now){
  if (!running) return;
  raf = requestAnimationFrame(frame);
  const gone = (now - (last || now))/1000, dt = Math.min(.12, gone)*speed; last = now; T += dt;
  if ((clock += Math.min(1, gone)) > 13){ finish(); return; }     // a machine that can't draw this should not have to
  /* It never counts further than has really arrived, and never gives up on a
     page that is still being read until giveUp. */
  const reading = document.readyState === 'loading', cap = isReady ? 1 : reading ? .58 : .97;
  if (!reading && !isReady) wanted += dt;
  if (!isReady && ((O.maxWait && wanted > O.maxWait) || T > O.giveUp)) api.ready();
  if (skipReq && isReady && tl < P.hand){ tl = P.hand; prog = 1; skipReq = false; }
  // short of 100 until everything has really arrived
  const wait = P.hand - .22, holding = !isReady && tl + dt >= wait;
  tl = holding && tl < P.hand ? wait : tl + dt;
  if (tl < P.hand) prog = Math.max(prog, Math.min(prog + dt*2.6, cap, eIO(seg(tl, P.boot, P.boot + (P.hand - P.boot)*.92))));

  if (tl >= P.hand && !locked){
    locked = true; prog = 1;
    root.classList.remove('rcs-booting'); root.classList.add('rcs-booted');   // the page is dressed under the glass
    bootEl.classList.add('rcs-clear');
  }
  if (tl >= P.hand + .28 && !live){ live = true; call(O.onReveal); }

  const turned = drawLine(T, prog, holding);
  if (gl) try {
    if (turned) upload(T_osd, osd);
    if (dirty && (T - paintedAt > .2 || locked)){
      paintPage();
      try { upload(T_page, page); }
      catch(e){                      // opened from a folder: its pictures can't be read, its lettering can
        if (noImg) throw e;
        noImg = true; page = document.createElement('canvas'); page.width = Math.round(W*PS); page.height = Math.round(H*PS);
        paintPage(); upload(T_page, page);
      }
    }
    glDraw(uniforms(), dt, locked);
  } catch(e){ console.warn('[RCSBoot]', e); finish(); return; }
  else plain();
  if (tl >= P.end) finish();
}
/* no WebGL: the same line on black, and a fade */
function plain(){
  const c = gc.getContext('2d'); if (!c) return;
  c.fillStyle = '#000'; c.fillRect(0, 0, gc.width, gc.height);
  if (tl < P.hand) c.drawImage(osd, L.box[0]*DPR, L.box[1]*DPR);
  bootEl.style.opacity = String(1 - seg(tl, P.hand, P.end));
}

const block = e => e.preventDefault();
let blocking = false;
function lockScroll(on){
  if (on === blocking) return; blocking = on;
  const f = on ? addEventListener : removeEventListener;
  f('wheel', block, {passive:false}); f('touchmove', block, {passive:false});
}
const remember = () => { if (O.rememberSession) try { sessionStorage.setItem(O.sessionKey, '1'); } catch(e){} };
function finish(){
  running = false; cancelAnimationFrame(raf); lockScroll(false);
  bootEl.classList.add('rcs-gone'); root.classList.remove('rcs-booting'); root.classList.add('rcs-booted');
  if (!live){ live = true; call(O.onReveal); }                 // never leave the hero frozen
  remember();
  release();
  call(O.onDone);
}
/* Full-screen textures nobody will look at again. size() makes them anew for a replay. */
function release(){
  if (gl) try {
    sig.forEach(f => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }); sig = [];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T_page);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  } catch(e){}
  gc.width = gc.height = page.width = page.height = 1;
}

function start(m, opts = {}){
  P = O.timeline[m]; tl = 0; T = 0; last = 0; prog = 0; clock = wanted = 0; locked = live = skipReq = false; paintedAt = -9; L.key = '';
  speed = opts.speed || 1; if (opts.ready) isReady = true;
  bootEl.classList.remove('rcs-gone','rcs-clear'); bootEl.style.opacity = '';
  root.classList.add('rcs-booting'); root.classList.remove('rcs-booted');
  if (gl) glSize();
  collect();
  running = true; lockScroll(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

function init(opts = {}){
  if (O) return api;
  O = Object.assign({}, DEFAULTS, opts, { timeline: Object.assign({}, DEFAULTS.timeline, opts.timeline || {}) });
  const go = () => {
    mount();
    root.classList.add('rcs-booting');
    glInit(); size(); lockScroll(true);
    bootEl.addEventListener('pointerdown', skip);
    const SCROLL_KEYS = [' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];
    addEventListener('keydown', e => { if (!running) return; if (SCROLL_KEYS.includes(e.key)) e.preventDefault(); if (!e.metaKey && !e.ctrlKey && !e.altKey) skip(); });
    addEventListener('resize', () => { if (running){ size(); collect(); } });
    /* Leaving part way through counts as having seen it, and a browser that kept
       the page as it was left must not carry on playing it on the way back. */
    addEventListener('pagehide', remember);
    addEventListener('pageshow', e => { if (e.persisted && (running || root.classList.contains('rcs-booting'))) finish(); });
    let returning = false; if (O.rememberSession) try { returning = sessionStorage.getItem(O.sessionKey) === '1'; } catch(e){}
    const fonts = Promise.all((O.fonts || []).map(f => document.fonts ? document.fonts.load(f).catch(() => {}) : null));
    Promise.race([fonts, new Promise(r => setTimeout(r, 1800))]).then(() => {
      if (root.classList.contains('rcs-booted')) return;   // already let go
      start(returning || REDUCE ? 'short' : 'full');
      if (O.autoReady){
        const done = () => fonts.then(() => api.ready());
        document.readyState === 'complete' ? done() : addEventListener('load', done, {once:true});
      }
    });
    setTimeout(() => { if (!running && root.classList.contains('rcs-booting')) finish(); }, 9000);   // never strand a visitor
  };
  document.addEventListener('DOMContentLoaded', () => { if (running) collect(); }, {once:true});   // all of the page is there to measure
  document.body ? go() : document.addEventListener('DOMContentLoaded', go, {once:true});
  return api;
}

const skip = () => { if (running && tl < P.hand) skipReq = true; };
const api = {
  init,
  ready(){ if (!isReady && running) collect(); isReady = true; },   // measured again now the type is in
  touch(){ dirty = true; },
  skip,
  replay(m = 'full', o = {}){ if (O){ size(); start(m === 'short' ? 'short' : 'full', Object.assign({ ready: true }, o)); } },
  get running(){ return running; }
};
window.RCSBoot = api;
})();
