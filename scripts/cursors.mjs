/* The pointers, drawn a square at a time. Writes css/cursor.css.
   Change a drawing here, then: node scripts/cursors.mjs
     X  black edge      o  lit      .  nothing
   They are lit the way the page's titles are (js/tube.js): a bright line and one
   a shade under it, and the least bit of light round the outside.
   That halo takes a square on every side, and 21 squares is the most a pointer
   may be: browsers drop bigger ones near the edge of the window. So a drawing
   can be 19 either way. Each hot spot is the square that does the clicking. */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const ART = {
  arrow: { hot: [0, 0], sys: 'default', map: `
X..........
XX.........
XoX........
XooX.......
XoooX......
XooooX.....
XoooooX....
XooooooX...
XoooooooX..
XooooooooX.
XoooooXXXXX
XooXooX....
XoXXooX....
XX..XooX...
X...XooX...
.....XooX..
.....XXX...` },
  hand: { hot: [4, 0], sys: 'pointer', map: `
....XX..........
...XooX.........
...XooX.........
...XooX.........
...XooXXX.......
...XooXooXXX....
...XooXooXooXX..
...XooXooXooXoX.
XX.XooXooXooXooX
XooXooooooooXooX
XoooXooooooooooX
.XooXooooooooooX
..XoooooooooooX.
..XoooooooooooX.
...XooooooooooX.
....XooooooooX..
....XXXXXXXXXX..` },
  press: { hot: [4, 0], sys: 'pointer', map: `
................
................
................
....XX..........
...XooXXX.......
...XooXooXXX....
...XooXooXooXX..
...XooXooXooXoX.
XX.XooXooXooXooX
XooXooooooooXooX
XoooXooooooooooX
.XooXooooooooooX
..XoooooooooooX.
..XoooooooooooX.
...XooooooooooX.
....XooooooooX..
....XXXXXXXXXX..` },
  grab: { hot: [8, 8], sys: 'grab', map: `
.......XX........
...XX.XooXXX.....
..XooXXooXooX....
..XooXXooXooXXX..
..XooXXooXooXooX.
...XooXooXooXooX.
.XXXooXooXooXooX.
XooXXoooooooooooX
XoooXoooooooooooX
.XooooooooooooooX
..XoooooooooooooX
..XooooooooooooX.
....XoooooooooX..
....XXXXXXXXXXX..` },
  grabbing: { hot: [8, 8], sys: 'grabbing', map: `
.................
.................
.................
.................
....XX.XX.XX.....
...XooXooXooXXX..
...XooXooXooXooX.
..XXooooooooXooX.
.XooXoooooooooooX
.XooooooooooooooX
.XooooooooooooooX
..XooooooooooooX.
....XoooooooooX..
....XXXXXXXXXXX..` },
  text: { hot: [4, 8], sys: 'text', map: `
XXXX.XXXX
XoooXoooX
XXXoooXXX
..XXoXX..
...XoX...
...XoX...
...XoX...
...XoX...
...XoX...
...XoX...
...XoX...
...XoX...
...XoX...
..XXoXX..
XXXoooXXX
XoooXoooX
XXXX.XXXX` },
};
const BRIGHT = [255, 255, 255, 255], DIM = [226, 228, 236, 255], EDGE = [0, 0, 0, 255], NONE = [0, 0, 0, 0];
const HALO = a => [214, 224, 255, Math.round(a * 255)];

/* Rows of colours from a drawing, with its halo round it. */
function light(map) {
  const src = map.trim().split('\n'), w = Math.max(...src.map(r => r.length)), h = src.length;
  if (w > 19 || h > 19) throw new Error(`${w} by ${h} is too big`);
  const at = (x, y) => (src[y] || '')[x] || '.', solid = (x, y) => at(x, y) !== '.';
  return Array.from({ length: h + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => {
    const x = i - 1, y = j - 1, c = at(x, y);
    if (c === 'X') return EDGE;
    if (c === 'o') return y % 2 ? DIM : BRIGHT;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) return HALO(0.1);
    return NONE;
  }));
}
/* The spark: five short strokes that leave the fingertip, a frame at a time. */
const TAP = { size: 27, frames: 5 };
function tap() {
  const { size: n, frames } = TAP, mid = n >> 1;
  const out = Array.from({ length: n }, () => Array(n * frames).fill(NONE));
  const ray = [[3, 5], [4, 8], [6, 10], [9, 11], [11, 12]];           /* from, to */
  for (let f = 0; f < frames; f++) {
    const on = new Set();
    for (const [dx, dy] of [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]]) {
      const k = dx && dy ? 0.72 : 1;
      for (let d = Math.round(ray[f][0] * k); d < Math.round(ray[f][1] * k); d++) on.add(`${mid + dx * d},${mid + dy * d}`);
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (on.has(`${x},${y}`)) out[y][f * n + x] = y % 2 ? DIM : BRIGHT;
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on.has(`${x + a},${y + b}`))) out[y][f * n + x] = EDGE;
    }
  }
  return out;
}

const crcs = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcs[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
export function png(rows, k) {
  const w = rows[0].length, h = rows.length, raw = Buffer.alloc((w * k * 4 + 1) * h * k);
  for (let y = 0, p = 0; y < h * k; y++) { p++; for (let x = 0; x < w * k; x++, p += 4) raw.set(rows[y / k | 0][x / k | 0], p); }
  const head = Buffer.alloc(13); head.writeUInt32BE(w * k, 0); head.writeUInt32BE(h * k, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const url = (rows, k) => `url(data:image/png;base64,${png(rows, k).toString('base64')})`;
const vars = f => Object.entries(ART).map(([n, a]) => `    --cur-${n}: ${f(a)}, ${a.sys};`).join('\n');
const fine = '(hover: hover) and (pointer: fine) and (prefers-contrast: no-preference) and (forced-colors: none)';

export { ART, TAP, light, tap };
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('../css/cursor.css', import.meta.url), `/* ═══════════════════════════════════════════════════════════════════════
   POINTERS — written by scripts/cursors.mjs, change them there

   The shapes everybody already knows, off an old computer. Each one means
   one thing:
     arrow      nothing to press here
     hand       press it; the finger goes down when you do, and it sparks
     open hand  drag it; the hand closes when you do
     bar        type here

   They are the system's own pointer wearing a picture, so there is nothing
   to lag behind the hand. White with a black edge reads on anything, and what
   tells them apart is the shape. Someone who has asked
   their computer for more contrast gets the computer's own pointers.

   Anything new that can be pressed: cursor: var(--cur-hand, pointer).
═══════════════════════════════════════════════════════════════════════ */
@media ${fine} {
  :root {
${vars(a => `${url(light(a.map), 1)} ${a.hot.map(n => n + 1).join(' ')}`)}
  }
}
/* Sharp screens: every square is three of the screen's dots. */
@media ${fine} and (min-resolution: 1.5dppx) {
  :root {
${vars(a => `-webkit-image-set(${url(light(a.map), 3)} 2x) ${a.hot.map(n => Math.round((n + 1.5) * 1.5)).join(' ')}`)}
  }
}
html { cursor: var(--cur-arrow, auto); }
a[href], button, summary, label, [role="button"] { cursor: var(--cur-hand, pointer); }
:is(a[href], button, summary, label, [role="button"], .pcard):active { cursor: var(--cur-press, pointer); }
button:disabled, button:disabled:active, .pcard.coming-soon:active { cursor: var(--cur-arrow, default); }
/* Not faded in yet, so there is nothing there to press. */
.pcard.reveal:not(.on), .expcell:not(.on) { cursor: var(--cur-arrow, default); }
input, textarea, [contenteditable] { cursor: var(--cur-text, text); }

/* The spark under a press: js/pointer.js puts it at the fingertip. */
.tap {
  position: fixed; z-index: 10003; width: ${TAP.size * 1.5}px; height: ${TAP.size * 1.5}px;
  margin: ${-TAP.size * .75}px 0 0 ${-TAP.size * .75}px; pointer-events: none;
  background: ${url(tap(), 1)} 0 0 / ${TAP.frames * 100}% 100% no-repeat; image-rendering: pixelated;
  animation: tap 0.24s steps(${TAP.frames}, jump-none) both;
}
@keyframes tap { to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .tap { display: none; } }
`);
