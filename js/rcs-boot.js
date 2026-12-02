/*!
 * RCS Boot — analog loading screen for rafaelsanchez.design
 * One centred "Loading ······ 98 %" line on a flashing, glowing old screen,
 * then a glitch tear that hands off to the real page underneath.
 *
 * No dependencies. WebGL with a plain-canvas fallback. Respects prefers-reduced-motion.
 *
 *   RCSBoot.init({ ...options })   start it (call as early as possible)
 *   RCSBoot.ready()                tell it your real assets are loaded (if autoReady:false)
 *   RCSBoot.skip()                 jump to the handoff (also: any key / click)
 *   RCSBoot.replay('full'|'short') play again (for testing)
 *
 * Mark what the handoff should paint with data-crt on your elements:
 *   data-crt            plain text (uses the element's own font, size, colour, letter-spacing)
 *   data-crt="chrome"   chrome gradient headline       data-crt="outline"  outlined headline
 *   data-crt="box"      bordered/filled box            data-crt="rule"     1px line under the element
 *   data-crt="image"    <img> (same origin), inline <svg>, or a 2D <canvas> (e.g. a backdrop)
 *   data-crt="metal"    a WebGL logo (e.g. Paper's liquid metal): paints data-crt-src as a silver stand-in
 *                       in the element's box. data-crt-fit = contain (default) | cover | fill,
 *                       data-crt-scale = same scale the shader uses (default 1).
 *                       Tag the element whose box matches the shader canvas exactly.
 * Tag LEAF elements: text is read from visible text nodes only (sr-only / hidden children are skipped),
 * but tagging an ancestor still paints all of its visible text in one style.
 * Add data-crt-tear to wrappers that should do the little DOM glitch-settle at the end.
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
  fonts: ['500 20px "Barlow Condensed"'],      // FontFace descriptors to wait for before starting (max 1.8s)
  phosphor: '#f4f4f4',
  accent: '#e00000',
  background: null,                 // colour painted behind the page during handoff; default = body background
  drawBackground: null,             // optional (ctx, W, H) => {} to paint grid/stars/etc during handoff
  timeline: {
    full:  { pw:.8,  boot:.55, hand:3.2,  end:4.3 },
    short: { pw:.45, boot:.3,  hand:1.35, end:2.45 }
  },
  rememberSession: true,            // short version for the rest of the browser session
  sessionKey: 'rcs-booted',
  autoReady: true,                  // ready = window load + fonts. Set false and call RCSBoot.ready() yourself
  minHold: 0,                       // extra seconds to hold before handoff (rarely needed)
  zIndex: 2147483646,               // above grain / scanline overlays
  maxWait: 6,                       // seconds: if ready() never comes, go anyway (keeps the whole run under the 9s failsafe)
  onReveal: null,                   // fires when the glitch tear starts: start hero animations here
  onDone: null                      // fires when the loader is fully gone
};

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
let O, site, bootEl, gc, PH, MID, DIM, RED;
const getSite = () => (typeof O.root === 'string' ? document.querySelector(O.root) : O.root) || document.body;   // resolved late: React may mount after init

/* ---------- utils ---------- */
const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
const seg = (t,a,b) => clamp((t-a)/(b-a));
const eIO = k => k<.5 ? 4*k*k*k : 1 - (-2*k+2)**3/2;
const hash = n => { const s = Math.sin(n*12.9898)*43758.5453; return s - Math.floor(s); };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };

/* ---------- styles + overlay (injected) ---------- */
function mount(){
  const st = document.createElement('style');
  st.id = 'rcs-boot-style';
  st.textContent = `
#rcs-boot{position:fixed;inset:0;z-index:${O.zIndex};background:#000;cursor:pointer;touch-action:none}
#rcs-boot.rcs-clear{background:transparent}
#rcs-boot.rcs-gone{display:none}
#rcs-boot canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rcs-tear [data-crt-tear]{animation:rcs-tear .62s steps(1,end) backwards}
.rcs-tear [data-crt-tear]:nth-of-type(2){animation-delay:.04s}
.rcs-tear [data-crt-tear]:nth-of-type(3){animation-delay:.08s}
@keyframes rcs-tear{
  0%{transform:translateX(-2.2vw);clip-path:inset(0 0 58% 0);filter:drop-shadow(-8px 0 rgba(255,255,255,.35))}
  12%{transform:translateX(1.4vw);clip-path:inset(44% 0 0 0)}
  24%{transform:translateX(-.7vw);clip-path:inset(18% 0 30% 0);filter:drop-shadow(-4px 0 rgba(255,255,255,.25))}
  38%{transform:translateX(.4vw);clip-path:inset(0)}
  52%{transform:translateX(-2px);filter:drop-shadow(-1px 0 rgba(255,255,255,.15))}
  66%,100%{transform:none;clip-path:inset(0);filter:none}
}`;
  document.head.appendChild(st);
  bootEl = document.createElement('div'); bootEl.id = 'rcs-boot'; bootEl.setAttribute('aria-hidden', 'true');
  gc = document.createElement('canvas'); bootEl.appendChild(gc);
  document.body.appendChild(bootEl);
}

/* ---------- source canvas: everything is drawn here, then pushed through the screen ---------- */
const src = document.createElement('canvas'), x = src.getContext('2d');
let W = 0, H = 0, SC = 1, DPR = 1;
function size(){
  W = innerWidth; H = innerHeight;
  SC = Math.min(1, Math.sqrt(2.4e6/(W*H)));
  src.width = Math.round(W*SC); src.height = Math.round(H*SC);
  DPR = Math.min(devicePixelRatio || 1, 2);
  gc.width = Math.round(W*DPR); gc.height = Math.round(H*DPR);
  if (gl) glSize();
}
const HAS_LS = 'letterSpacing' in CanvasRenderingContext2D.prototype;
let LS = 0;
function setLS(px){ LS = px || 0; if (HAS_LS) x.letterSpacing = LS + 'px'; }
function tw(str){ return x.measureText(str).width + (HAS_LS ? 0 : LS*[...str].length); }
function text(str, x0, y, stroke){
  if (HAS_LS || !LS){ stroke ? x.strokeText(str, x0, y) : x.fillText(str, x0, y); return; }
  const al = x.textAlign, w = tw(str); let cx = al === 'center' ? x0 - w/2 : (al === 'right' || al === 'end') ? x0 - w : x0;
  x.textAlign = 'left';
  for (const ch of str){ stroke ? x.strokeText(ch, cx, y) : x.fillText(ch, cx, y); cx += x.measureText(ch).width + LS; }
  x.textAlign = al;
}
function bg(){ x.setTransform(SC,0,0,SC,0,0); x.fillStyle = '#000'; x.fillRect(0,0,W,H); x.textAlign = 'left'; x.textBaseline = 'top'; setLS(0); }

/* ---------- the boot screen:  Loading · · · · · · · · 98 % ---------- */
function drawBoot(t, prog, holding){
  bg();
  const mx = Math.max(20, W*.07);
  const fs = clamp(Math.min(W*.0145, H*.027), 14, 24);
  const lw = Math.min(W - 2*mx, fs*15), lx = (W - lw)/2, base = H*.5 + fs*.34, track = fs*.22;
  x.font = `${O.fontWeight} ${fs}px ${O.font}`; x.textBaseline = 'alphabetic'; x.fillStyle = PH;
  setLS(track);
  const wW = tw(O.label);
  text(holding ? O.waitingLabel : O.label, lx, base);
  const pW = tw('100 %');
  text(Math.floor(prog*100) + ' %', lx + lw - pW + track, base);
  setLS(0);
  // leader dots = progress bar, blinking accent at the head
  const a0 = lx + wW + fs*.2, a1 = lx + lw - pW - fs*.35;
  const step = Math.max(6, fs*.36), n = Math.max(4, Math.floor((a1 - a0)/step)), on = Math.round(prog*n), r = Math.max(1.1, fs*.055);
  for (let i=0;i<n;i++){
    const head = i === on - 1 && prog < 1;
    x.fillStyle = head ? (Math.floor(t*8)%2 ? RED : PH) : i < on ? PH : DIM;
    x.beginPath(); x.arc(a0 + i*step + r, base - r, r, 0, 6.2832); x.fill();
  }
}

/* ---------- handoff: paint the real page into the screen from live DOM geometry ---------- */
let ITEMS = [], noImg = false, collected = false;
function sameOrigin(u){ try { const o = new URL(u, location.href); return o.protocol === 'data:' || o.protocol === 'blob:' || o.origin === location.origin; } catch(e){ return false; } }
function metalize(im, w, h, scale, fit){
  // logo image → silver stand-in (contain-fit, centred, scaled), in its own canvas
  const c = document.createElement('canvas'), k = Math.min(2, DPR);
  c.width = Math.max(1, Math.round(w*k)); c.height = Math.max(1, Math.round(h*k));
  const g = c.getContext('2d'), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  if (!iw || !ih) return null;
  let dw, dh;
  if (fit === 'fill'){ dw = c.width*scale; dh = c.height*scale; }
  else { const f = (fit === 'cover' ? Math.max : Math.min)(c.width/iw, c.height/ih) * scale; dw = iw*f; dh = ih*f; }
  const dx = (c.width-dw)/2, dy = (c.height-dh)/2;
  g.drawImage(im, dx, dy, dw, dh);
  g.globalCompositeOperation = 'source-in';
  const gr = g.createLinearGradient(0, dy, 0, dy + dh);
  [[0,'#ffffff'],[.38,'#e6e8ee'],[.5,'#8d929e'],[.56,'#2a2d34'],[.7,'#9ea3ae'],[1,'#ffffff']].forEach(([o,col]) => gr.addColorStop(o,col));
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  return c;
}
function visibleText(el){
  let out = '';
  const tw_ = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw_.nextNode());){
    const p = n.parentElement; if (!p) continue;
    if (p !== el){
      const r = p.getBoundingClientRect(), c = getComputedStyle(p);
      if (r.width <= 1 || r.height <= 1 || c.visibility === 'hidden' || c.opacity === '0' || (c.clip && c.clip !== 'auto')) continue;
    }
    out += n.nodeValue;
  }
  return out.replace(/\s+/g, ' ').trim();
}
function collect(){
  site = getSite();
  ITEMS = [...site.querySelectorAll('[data-crt]')].map(el => {
    const it = { el, kind: el.dataset.crt || 'text', r: el.getBoundingClientRect(), cs: getComputedStyle(el) };
    if (it.kind === 'text' || it.kind === 'chrome' || it.kind === 'outline' || it.kind === 'box') it.text = visibleText(el);
    if (it.kind === 'image'){
      if (el.tagName === 'IMG'){ if (el.complete && sameOrigin(el.currentSrc || el.src)) it.img = el; }
      else if (el.tagName === 'CANVAS'){ it.img = el; }
      else if (el.tagName.toLowerCase() === 'svg'){
        const c = el.cloneNode(true); c.setAttribute('xmlns','http://www.w3.org/2000/svg');
        c.setAttribute('width', it.r.width); c.setAttribute('height', it.r.height);
        c.style.color = it.cs.color; if (!c.getAttribute('color')) c.setAttribute('color', it.cs.color);
        const im = new Image(); im.onload = () => { it.img = im; };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      }
    }
    if (it.kind === 'metal' && el.dataset.crtSrc){
      const im = new Image();
      if (!sameOrigin(el.dataset.crtSrc)) im.crossOrigin = 'anonymous';
      im.onload = () => { it.metal = metalize(im, it.r.width, it.r.height, parseFloat(el.dataset.crtScale) || 1, el.dataset.crtFit || 'contain'); };
      im.src = el.dataset.crtSrc;
    }
    return it;
  }).filter(it => !(noImg && (it.kind === 'image' || it.kind === 'metal'))).filter(it => it.r.width > 0 && it.r.bottom > 0 && it.r.top < H && it.cs.visibility !== 'hidden' && it.cs.display !== 'none');
}
function wrap(txt, w){
  const out = []; let line = '';
  for (const word of txt.split(' ')){ const t = line ? line + ' ' + word : word; if (tw(t) > w && line){ out.push(line); line = word; } else line = t; }
  return out.concat(line);
}
function drawText(it){
  const {el, r, cs, kind} = it, fs = parseFloat(cs.fontSize);
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  setLS(cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing));
  let txt = it.text;
  if (!txt) return;
  if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
  const lh = parseFloat(cs.lineHeight) || fs*1.2;
  const lines = cs.whiteSpace === 'nowrap' ? [txt] : wrap(txt, r.width + 2);
  const pl = parseFloat(cs.paddingLeft) || 0, center = cs.textAlign === 'center';
  x.textBaseline = 'middle'; x.textAlign = center ? 'center' : 'left';
  lines.forEach((ln, i) => {
    const y = r.top + (parseFloat(cs.paddingTop) || 0) + lh*(i + .5), x0 = center ? r.left + r.width/2 : r.left + pl;
    if (kind === 'chrome'){
      const g = x.createLinearGradient(0, y - fs*.42, 0, y + fs*.42);
      [[0,'#fff'],[.3,'#eef0f7'],[.45,'#9399ae'],[.495,'#ffb56e'],[.53,'#222b44'],[.64,'#6b779a'],[.84,'#f3f5ff'],[1,'#fff']].forEach(([o,c]) => g.addColorStop(o,c));
      x.fillStyle = '#232b45'; text(ln, x0, y + fs*.035);
      x.fillStyle = g; text(ln, x0, y);
    } else if (kind === 'outline'){
      x.lineWidth = Math.max(1.5, fs*.012); x.strokeStyle = cs.webkitTextStrokeColor || '#d6d9e3'; text(ln, x0, y, true);
    } else { x.fillStyle = cs.color; text(ln, x0, y); }
  });
  x.textAlign = 'left';
}
function drawLanding(){
  x.setTransform(SC,0,0,SC,0,0);
  x.fillStyle = O.background || getComputedStyle(document.body).backgroundColor || '#0b0b0c';
  if (x.fillStyle === 'rgba(0, 0, 0, 0)') x.fillStyle = '#0b0b0c';
  x.fillRect(0,0,W,H);
  if (O.drawBackground) { try { x.save(); O.drawBackground(x, W, H); x.restore(); } catch(e){} }
  for (const it of ITEMS){
    const {r, cs, kind} = it;
    if (kind === 'rule'){ x.fillStyle = cs.borderBottomColor || 'rgba(255,255,255,.08)'; x.fillRect(0, r.bottom - 1, W, 1); }
    else if (kind === 'image'){ if (it.img) try { x.drawImage(it.img, r.left, r.top, r.width, r.height); } catch(e){} }
    else if (kind === 'metal'){ if (it.metal) x.drawImage(it.metal, r.left, r.top, r.width, r.height); }
    else if (kind === 'box'){
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)'){ x.fillStyle = cs.backgroundColor; x.fillRect(r.left, r.top, r.width, r.height); }
      const bw = parseFloat(cs.borderTopWidth) || 0;
      if (bw){ x.strokeStyle = cs.borderTopColor; x.lineWidth = bw; x.strokeRect(r.left + bw/2, r.top + bw/2, r.width - bw, r.height - bw); }
      if (!it.el.children.length && it.text){ setLS(0); x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.fillStyle = cs.color; x.textAlign = 'center'; x.textBaseline = 'middle'; text(it.text, r.left + r.width/2, r.top + r.height/2); x.textAlign = 'left'; }
    }
    else drawText(it);
  }
  setLS(0);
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
uniform sampler2D uSrc,uPrev;uniform vec2 uSrcRes;uniform vec3 uDecay;
uniform float uSig,uOpen,uOpenX,uLine,uBright,uWob,uAb,uTrack,uGlitch,uRoll,uRollOn,uNoise,uBloom;
vec3 S(vec2 p){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec3(0.);return texture2D(uSrc,p).rgb;}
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
  col+=bl*(uBloom/8.);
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
  gl_FragColor=vec4(c*a,a);
}`;

let gl = null, PA, PB, srcTex, fbo = [], ping = 0;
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
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}
function glInit(){
  gl = gc.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false, preserveDrawingBuffer:false});
  if (!gl) return false;
  try { PA = mkProg(FA); PB = mkProg(FB); } catch(e){ console.warn('[RCSBoot] shader', e); gl = null; return false; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  srcTex = mkTex();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return true;
}
function glSize(){
  fbo.forEach(f => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); });
  fbo = [0,1].map(() => { const t = mkTex(src.width, src.height), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT); return {t, f}; });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function glDraw(u, T, dt){
  gl.bindTexture(gl.TEXTURE_2D, srcTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const A = fbo[ping], B = fbo[1-ping]; ping = 1 - ping;
  // pass A
  gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, src.width, src.height);
  gl.useProgram(PA);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform1i(PA.u('uSrc'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(PA.u('uPrev'), 1);
  gl.uniform2f(PA.u('uSrcRes'), src.width, src.height);
  const f = dt*60, dk = u.decay;
  const dc = (.84**f)*dk; gl.uniform3f(PA.u('uDecay'), dc, dc, dc);
  for (const k of ['Curv','Zoom','Open','OpenX','Line','Bright','Wob','Ab','Track','Glitch','Roll','RollOn','Noise','Bloom','Sig','Bands','Burst']) gl.uniform1f(PA.u('u'+k), u[k]);
  gl.uniform1f(PA.u('uTime'), T);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // pass B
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
let revealed = false;
let P, mode, tl = 0, T = 0, last = 0, speed = 1, running = false, isReady = false, skipReq = false, glitched = false, prog = 0, progAt = -1, raf = 0, readyAt = 0;

function uniforms(){
  const calm = !REDUCE;
  const u = {Curv:0, Zoom:1, Open:1, OpenX:1, Line:0, Bright:1, Wob:0, Ab:1, Track:.2, Glitch:0, Roll:0, RollOn:0, Noise:.3, Bloom:1.05,
             Scan:.45, Vig:.7, Glass:0, Bands:1, Burst:0, Sig:1, Flash:0, Reveal:0, Fade:REDUCE ? 1 : 0, decay:1};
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
    u.decay = 1 - k;
  }
  if (!calm){ u.Glitch = 0; u.Track = 0; u.Ab = 1; u.Flash = 0; u.Burst = 0; u.Bands = 0; u.Sig = ramp; u.Bright = 1; }
  return u;
}

function frame(now){
  if (!running) return;
  raf = requestAnimationFrame(frame);
  const rdt = Math.min(.05, (now - (last || now))/1000); last = now;
  const dt = rdt*speed; T += dt;

  if (!isReady && O.maxWait && T > O.maxWait) api.ready();
  const ok = isReady && T >= readyAt;
  const gate = P.hand - .001;
  if (skipReq && ok && tl < P.hand){ tl = P.hand; skipReq = false; }
  let nt = tl + dt; const holding = !ok && nt >= gate && tl <= gate;
  if (holding) nt = gate; tl = nt;

  if (tl < P.hand){
    const span = P.hand - P.boot, q = Math.floor((tl - P.boot)*14)/14;
    if (q !== progAt){ progAt = q; prog = Math.max(prog, eIO(seg(q, 0, span*.92)) * (ok ? 1 : .97)); }
    drawBoot(tl - P.boot, prog, holding);
  } else {
    if (!collected){ collect(); collected = true; }
    drawLanding();
  }

  if (tl >= P.hand && !revealed){ revealed = true; if (O.onReveal) try { O.onReveal(); } catch(e){} }
  if (tl >= P.hand + .3 && !glitched){
    glitched = true; site.classList.add('rcs-tear'); setTimeout(() => site.classList.remove('rcs-tear'), 900);
    bootEl.classList.add('rcs-clear');
  }

  if (gl){ try { glDraw(uniforms(), T, rdt); }
    catch(e){ if (!noImg){ console.warn('[RCSBoot] skipping un-paintable images', e); noImg = true; ITEMS = ITEMS.filter(it => it.kind !== 'image' && it.kind !== 'metal'); }
              else { console.warn('[RCSBoot]', e); finish(); return; } } }
  else bootEl.style.opacity = String(1 - seg(tl, P.hand, P.end));
  if (tl >= P.end) finish();
}

const block = e => e.preventDefault();
let blocking = false;
function lockScroll(on){
  if (on === blocking) return; blocking = on;
  const f = on ? addEventListener : removeEventListener;
  f('wheel', block, {passive:false}); f('touchmove', block, {passive:false});
}
function finish(){
  running = false; cancelAnimationFrame(raf); lockScroll(false);
  if (!revealed){ revealed = true; if (O.onReveal) try { O.onReveal(); } catch(e){} }   // never leave the hero frozen
  bootEl.classList.add('rcs-gone'); root.classList.remove('rcs-booting'); root.classList.add('rcs-booted');
  if (O.rememberSession) try { sessionStorage.setItem(O.sessionKey, '1'); } catch(e){}
  if (O.onDone) try { O.onDone(); } catch(e){}
}

function start(m, opts = {}){
  mode = m; P = O.timeline[m]; tl = 0; T = 0; last = 0; prog = 0; progAt = -1; ITEMS = []; collected = false; glitched = false; revealed = false; skipReq = false;
  speed = opts.speed || 1; if (opts.ready) isReady = true;
  bootEl.classList.remove('rcs-gone','rcs-clear'); bootEl.style.opacity = '';
  root.classList.add('rcs-booting'); root.classList.remove('rcs-booted');
  if (gl) glSize();
  running = true; lockScroll(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

function init(opts = {}){
  if (O) return api;
  O = Object.assign({}, DEFAULTS, opts, { timeline: Object.assign({}, DEFAULTS.timeline, opts.timeline || {}) });
  PH = O.phosphor; MID = rgba(O.phosphor, .5); DIM = rgba(O.phosphor, .18); RED = O.accent;
  const go = () => {
    mount();
    root.classList.add('rcs-booting');
    size();
    if (!glInit()){ src.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; bootEl.appendChild(src); }
    size();
    bootEl.addEventListener('pointerdown', skip);
    const SCROLL_KEYS = [' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];
    addEventListener('keydown', e => { if (!running) return; if (SCROLL_KEYS.includes(e.key)) e.preventDefault(); if (!e.metaKey && !e.ctrlKey && !e.altKey) skip(); });

    addEventListener('resize', () => { size(); collected = false; });
    let returning = false; if (O.rememberSession) try { returning = sessionStorage.getItem(O.sessionKey) === '1'; } catch(e){}
    const fonts = Promise.all((O.fonts || []).map(f => document.fonts ? document.fonts.load(f).catch(() => {}) : null));
    Promise.race([fonts, new Promise(r => setTimeout(r, 1800))]).then(() => {
      start(returning || REDUCE ? 'short' : 'full');
      if (O.autoReady){
        const done = () => fonts.then(() => api.ready());
        document.readyState === 'complete' ? done() : addEventListener('load', done, {once:true});
      }
    });
    setTimeout(() => { if (!running && root.classList.contains('rcs-booting')) finish(); }, 9000);   // never strand a visitor
  };
  document.body ? go() : document.addEventListener('DOMContentLoaded', go, {once:true});
  return api;
}

const skip = () => { if (running && tl < P.hand) skipReq = true; };
const api = {
  init,
  ready(){ isReady = true; readyAt = T + (O ? O.minHold : 0); },
  skip,
  replay(m = 'full', o = {}){ if (O) start(m === 'short' ? 'short' : 'full', Object.assign({ ready: true }, o)); },
  get running(){ return running; }
};
window.RCSBoot = api;
})();
