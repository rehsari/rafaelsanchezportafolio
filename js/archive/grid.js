/* ═══════════════════════════════
   RENDER
   The page is built from window.EXPLORATION so adding work means adding one
   line to js/exploration-data.js and nothing else.
═══════════════════════════════ */
(function () {
  var data = window.EXPLORATION;
  if (!data) return;

  /* One span per word. The space between them is a real one, so it still
     reads, copies and announces as two words. */
  (function () {
    var h1 = document.getElementById('exp-title');
    h1.textContent = '';
    data.title.split(' ').forEach(function (word, i) {
      if (i) h1.appendChild(document.createTextNode(' '));
      var span = document.createElement('span');
      span.textContent = word;
      h1.appendChild(span);
    });
  })();
  document.title = 'Design Archive \u2014 Rafael C. Sanchez';

  /* ── The standfirst ──
     Assembled rather than assigned, because a link back to the case studies
     follows the line. Text nodes and a real <a>, not innerHTML: the data file
     is a list of work, and nothing in it should be able to become markup.

     It is the page's only route back to the case studies — the closer that
     used to sit at the foot of the sheet said the same thing with the same
     words, and two of those is one too many. */
  (function () {
    var host = document.getElementById('exp-standfirst');
    var line = document.createElement('span');
    line.className = 'exp-tagline';
    line.textContent = data.standfirst || '';
    host.appendChild(line);
    if (data.standfirstLink) {
      var a = document.createElement('a');
      a.className = 'exp-standfirst-link';
      a.href = window.siteHref(data.standfirstLinkHref || '/#works');
      /* The arrow is held against the last word by keeping the two in one
         unbroken run. A hard space alone does not do it: the arrow is an
         inline-block, and a line may break in front of one of those whatever
         stands before it. The variation selector keeps it a typographic arrow
         rather than letting a platform promote it to a colour emoji. */
      var cut = data.standfirstLink.lastIndexOf(' ') + 1;
      a.appendChild(document.createTextNode(data.standfirstLink.slice(0, cut)));
      var tail = document.createElement('span');
      tail.style.whiteSpace = 'nowrap';
      tail.appendChild(document.createTextNode(data.standfirstLink.slice(cut) + '\u00A0'));
      var arr = document.createElement('span');
      arr.className = 'exp-arr';
      arr.setAttribute('aria-hidden', 'true');
      arr.textContent = '\u2197\uFE0E';
      tail.appendChild(arr);
      a.appendChild(tail);
      host.appendChild(a);
      host.appendChild(document.createTextNode(data.standfirstTail || ''));
    }
  })();

  /* ── Fitting the title ──
     The letters are measured, not their boxes: every glyph carries a sliver of
     space either side of it, and at this size that sliver stands the D
     in from the text below it. So the size is solved from the ink and the bearing is pulled back out.
     Not before the display face has landed: until then the sheet's own figure is
     right and the stand-in's would not be. Again on resize. */
  (function () {
    var host = document.querySelector('.exp-line'), copy = host && host.parentNode;
    var h1 = document.getElementById('exp-title');
    var words = h1.querySelectorAll('span');
    var g = document.createElement('canvas').getContext('2d');
    if (!host || !g) return;
    var TRACK = -0.01;   /* .exp-title's letter-spacing */
    function ink(text) {
      var m = g.measureText(text);
      var lead = -m.actualBoundingBoxLeft / 1000;
      return { lead: lead, adv: m.width / 1000 + TRACK * text.length,
               right: m.actualBoundingBoxRight / 1000 + TRACK * (text.length - 1) };
    }
    function fit() {
      var W = host.clientWidth;
      if (!W) return;
      var cs = getComputedStyle(h1);
      g.font = cs.fontStyle + ' ' + cs.fontWeight + ' 1000px ' + cs.fontFamily;
      var x = 0, lead = 0, right = 0;
      var space = g.measureText(' ').width / 1000 + TRACK;
      words.forEach(function (w, i) {
        var m = ink(w.textContent);
        if (!i) lead = m.lead;
        right = x + m.right;
        x += m.adv + space;
      });
      var size = W / (right - lead);
      copy.style.setProperty('--title-fs', size.toFixed(2) + 'px');   /* the line under it is sized off this */
      h1.style.setProperty('--title-nudge', (-lead * size).toFixed(2) + 'px');
    }
    function watch() {
      fit();
      if (!('ResizeObserver' in window)) return;
      var lastW = host.clientWidth;
      new ResizeObserver(function () {
        var w = host.clientWidth;
        if (w === lastW) return;
        lastW = w;
        fit();
      }).observe(host);
    }
    if (document.fonts && document.fonts.load) document.fonts.load('italic 700 100px "dharma-gothic-e"').then(watch, watch);
    else watch();
  })();

  var grid = document.getElementById('exp-grid');
  var tagHost = document.getElementById('exp-tags');
  var countEl = document.getElementById('exp-count');
  var items = data.items || [];
  var tags = data.tags || [];

  /* ── Cells ── */
  items.forEach(function (it, i) {
    var cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'expcell' + (it.featured ? ' expcell--feat' : '');
    /* --i, the cell's step in its row's reveal, is set by layout() instead:
       it is a column position, and nothing here knows yet which column this
       piece lands in. */
    if (it.ratio) cell.style.setProperty('--ar', it.ratio);
    if (it.whole) { cell.classList.add('expcell--whole'); cell.style.background = it.whole; }
    cell.dataset.tags = (it.tags || []).join(' ');

    var label = it.title ? it.title + '. ' + it.alt : it.alt;
    cell.setAttribute('aria-label', 'View larger: ' + (it.label ? it.label + '. ' : '') + label);
    /* The piece's tags, named rather than coded, for the line the viewer sets
       above the title when the piece is open. */
    cell.setAttribute('data-lb-set', (it.tags || []).map(function (id) {
      var t = tags.filter(function (x) { return x.id === id; })[0];
      return t ? t.name : id;
    }).join(' / '));
    cell.setAttribute('data-lb-title', it.title || '');
    /* The written note when there is one, otherwise the alt text, which is
       already an accurate account of what is in the frame. */
    cell.setAttribute('data-lb-desc', it.desc || it.alt || '');
    cell.setAttribute('data-lb-credit', it.credit || '');
    cell.setAttribute('data-lb-alt', it.alt || '');
    cell.setAttribute('data-lb-pos', it.cardPos || 'center');

    if (it.vid) {
      cell.setAttribute('data-lb-vid', it.fullVid || it.vid);
      cell.setAttribute('data-lb-poster', it.fullPoster || it.poster || '');
      var v = document.createElement('video');
      v.src = it.vid;
      if (it.poster) v.poster = it.poster;
      v.muted = true; v.loop = true; v.playsInline = true;
      v.autoplay = true; v.preload = 'metadata';
      v.setAttribute('aria-hidden', 'true');
      cell.appendChild(v);
    } else {
      cell.setAttribute('data-lb-src', it.src);
      var img = document.createElement('img');
      img.src = it.src;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      cell.appendChild(img);
    }

    /* The cards' corner arrow. Decoration on top of a cell that is already
       a button with its own label, so it is hidden from the reader rather
       than announced as a second thing to press. The variation selector
       holds U+2197 to its text glyph; without it iOS renders a colour
       emoji. */
    var arr = document.createElement('span');
    arr.className = 'expcell-arr';
    arr.setAttribute('aria-hidden', 'true');
    arr.textContent = '\u2197\uFE0E';
    cell.appendChild(arr);

    if (it.label) {
      var flag = document.createElement('span');
      flag.className = 'expcell-flag';
      flag.setAttribute('aria-hidden', 'true');   /* said in the cell's own label */
      flag.textContent = it.label;
      cell.appendChild(flag);
    }

    grid.appendChild(cell);
  });

  var cells = Array.prototype.slice.call(grid.children);

  /* ── Laying out the sheet ──
     This used to hand every cell a width from the data and a height from its
     own ratio and let `grid-auto-flow: dense` sort out the packing. Dense can
     only drop a later cell into a hole it actually fits in, and with two
     plates of different ratios above a stream of squares and 3:4 frames there
     was never a cell the right shape for the hole, so the sheet shipped with a
     334x280 void in the middle of it and the Arduino video starting a column
     in from an edge everything above and below it was flush to.

     So nothing flows any more. The pieces are grouped into bands whose widths
     sum to the full column count exactly, and every cell is given explicit
     start lines on both axes. A hole is not something to pack around at that
     point, it is structurally unreachable.

     The freedom to do this comes from `object-fit: cover` on every picture in
     here: the ratio in the data chooses the shape of the box, not the crop of
     the image, which is cut to whatever box it lands in either way. So the box
     shapes are free to be whatever makes a row close.

     Heights stay arithmetic — a known number of equal columns inside a known
     content box — rather than a read of offsetHeight, which would be fifteen
     forced reflows a resize. */
  /* GAP duplicates --exp-hang, which the CSS also sets. The two have to agree
     to the pixel or the bands stop closing flat; change one, change the other.
     ROW is the 4px row track .exp-grid.is-masonry declares. */
  var ROW = 4, GAP = 3, BASE = 12, UNIT = ROW + GAP;

  /* What a piece wants to stand at a given pixel width. */
  function natural(it, w) {
    var r = (it.ratio || '3 / 4').split('/');
    return w / (parseFloat(r[0]) / parseFloat(r[1]));
  }
  /* Row tracks are 4px under a GAP-px gutter, so a cell spanning n of them
     stands UNIT*n - GAP tall, and the span that best reaches a height h is the
     inverse. */
  function rowsFor(h) { return Math.max(1, Math.round((h + GAP) / UNIT)); }

  /* ── The band plan ──
     Each featured plate claims the next four ordinary pieces as the mates that
     stack beside it; whatever ordinary work is left once the plates are served
     runs as plain rows underneath. Written against the data's own order rather
     than hard-coded indices, so adding a piece still only means adding a line
     to js/exploration-data.js.

     A plate with fewer than four pieces left to pair with is not a band, so it
     falls back to a full-width row — the one case that cannot leave a hole. */
  var bands = (function () {
    var feats = [], ords = [], out = [], oi = 0;
    items.forEach(function (it, i) { (it.featured ? feats : ords).push(i); });
    feats.forEach(function (f) {
      if (ords.length - oi >= 4) { out.push({ plate: f, mates: ords.slice(oi, oi + 4) }); oi += 4; }
      else out.push({ full: f });
    });
    var rest = ords.slice(oi);
    if (rest.length) out.push({ rows: rest });
    return out;
  })();

  function layout() {
    var cs = getComputedStyle(grid);
    var cols = parseInt(cs.getPropertyValue('--cols'), 10) || BASE;
    var inner = grid.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (!inner) return;
    var colW = (inner - GAP * (cols - 1)) / cols;
    /* A band needs a half and two quarters of the column count to be whole
       numbers. Twelve is; the two and the one the breakpoints drop to are not,
       and below four columns there is no room for a plate with company beside
       it anyway, so those lay out as flat rows. */
    var banded = cols >= 4 && cols % 4 === 0;
    var row = 1, side = 0;

    function w(span) { return span * colW + GAP * (span - 1); }
    function place(i, col, span, rowStart, rowSpan, stagger) {
      var c = cells[i];
      c.style.gridColumn = col + ' / span ' + span;
      c.style.gridRow = rowStart + ' / span ' + rowSpan;
      /* Which step of the row's reveal this cell is on. Derived from where it
         ended up rather than from its index in the data, so the stagger runs
         left to right across what is actually on screen. */
      c.style.setProperty('--i', stagger);
    }

    /* How many pieces the next row takes. Three and five both make a row of
       three, which leaves a clean pair behind instead of stranding one piece
       on a line of its own. */
    function chunkOf(r) {
      if (!banded) return Math.min(cols, r);
      if (r <= 3) return r;
      if (r === 5) return 3;
      return 4;
    }
    /* How that row divides the columns. Every option closes on the full width
       exactly — 3+3+3+3, 3+6+3, 6+6, 12 — which is the whole point. */
    function spansFor(n) {
      /* One column each, except for a piece left on its own at the end of the
         stream — on a tablet that is a cell in column one and a column of dead
         page beside it, so it takes the width instead. */
      if (!banded) return n === 1 ? [cols] : [1, 1];
      if (n === 1) return [cols];
      if (n === 2) return [cols / 2, cols / 2];
      if (n === 3) return [cols / 4, cols / 2, cols / 4];
      return [cols / 4, cols / 4, cols / 4, cols / 4];
    }

    function runRows(list) {
      var k = 0;
      while (k < list.length) {
        var n = chunkOf(list.length - k);
        var group = list.slice(k, k + n);
        var spans = spansFor(n);
        /* One height for the row: the mean of what its members want at the
           widths they were handed. A row of squares comes out shorter than a
           row of 3:4 frames, which is where the vertical rhythm comes from,
           and every member still lands on the same closing line. */
        var want = 0;
        group.forEach(function (i, j) { want += natural(items[i], w(spans[j])); });
        var rows = rowsFor(want / n);
        var col = 1;
        group.forEach(function (i, j) { place(i, col, spans[j], row, rows, j); col += spans[j]; });
        row += rows;
        k += n;
      }
    }

    function fullRow(i) {
      var rows = rowsFor(natural(items[i], w(cols)));
      place(i, 1, cols, row, rows, 0);
      row += rows;
    }

    bands.forEach(function (b) {
      if (b.rows) { runRows(b.rows); return; }
      if (b.full !== undefined) { fullRow(b.full); return; }
      if (!banded) { fullRow(b.plate); runRows(b.mates); return; }

      /* The band itself: a plate half the sheet wide, four mates stacked two
         by two beside it. The plate is forced to exactly twice a mate's row
         span, which makes both sides 14Nc - 3 px tall to the pixel, so the
         band closes flat rather than leaving a step for the next row to flow
         around. The plate's own ratio sets that figure, so it keeps its shape
         and the mates take theirs from it. */
      var plateSpan = cols / 2, mateSpan = cols / 4;
      var mateRows = rowsFor((natural(items[b.plate], w(plateSpan)) - GAP) / 2);
      var plateCol = side ? 1 + plateSpan : 1;
      var mateCol  = side ? 1 : 1 + plateSpan;
      place(b.plate, plateCol, plateSpan, row, mateRows * 2, side ? 2 : 0);
      b.mates.forEach(function (i, j) {
        place(i, mateCol + (j % 2) * mateSpan, mateSpan,
              row + (j > 1 ? mateRows : 0), mateRows,
              (side ? 0 : 1) + (j % 2));
      });
      row += mateRows * 2;
      /* The second plate takes the other side, so two bands read as one
         composition rather than as a template run twice. */
      side ^= 1;
    });

    grid.classList.add('is-masonry');
  }
  layout();

  /* ── When to run it again ──
     Every height in here is derived from the grid's own inner width, so the
     thing to watch is that width and not the window. They are not the same
     event: opening NIBBLE-LM pushes the body over by 420px, which narrows the
     grid by a third without the window changing size at all, and a resize
     listener sleeps straight through it. The spans then stay sized for the old
     width and every cell stands a couple of hundred pixels too tall, so each
     image letterboxes inside its own frame.

     A ResizeObserver on the grid catches that, a window resize, and a
     scrollbar arriving through one mechanism, which is one fewer thing to keep
     in step than three listeners would be.

     Guarded on width, because layout() sets row spans and so changes the
     grid's height, which the observer would report back as another change.
     Width is the only input the arithmetic actually reads, so ignoring
     height-only reports ends the loop without needing to debounce it. */
  var lastW = 0;
  new ResizeObserver(function () {
    var w = grid.clientWidth;
    if (w === lastW) return;
    lastW = w;
    layout();
  }).observe(grid);

  /* The columns are declared in px-free terms but the ratios are not, so a
     late webfont can move the arithmetic without moving the width the observer
     watches. One more pass after load costs nothing and settles it. */
  addEventListener('load', layout);

  /* ── Filter ──
     Dimming rather than hiding, and so nothing here touches the layout: the
     sheet you are looking at stays the sheet you are looking at, the cells
     keep their decoded images and the reveal they have already earned, and
     the piece under your cursor does not move out from under it.

     Disabling the misses is what does the work. It takes them out of the tab
     order and off the pointer in one attribute, and the CSS hangs the scrim
     on :disabled, so there is one source of truth for "this one is out"
     rather than a class and a behaviour to keep in step.

     The selection is a set, not a single id, and the chips toggle: pressing
     Design and then Illustration shows both, rather than Illustration
     replacing Design. Union and not intersection, because a piece carries
     several tags and an intersecting filter on a fifteen-item archive mostly
     returns nothing — two presses and you are looking at an empty sheet. Union
     means every press can only ever add work to the page, which is the right
     direction for a browse control.

     "All" is not stored. It is the empty set, read back out: nothing selected
     is the same thing as everything shown, so there is one piece of state to
     keep rather than a flag that has to agree with a list. That also gives the
     exits for free — pressing All clears the set, and turning off the last lit
     tag lands in the same place rather than on an empty grid. */
  var buttons = [];
  var picked = [];

  function apply() {
    var shown = 0;
    cells.forEach(function (cell) {
      var hit = !picked.length || cell.dataset.tags.split(' ').some(function (t) {
        return picked.indexOf(t) > -1;
      });
      cell.disabled = !hit;
      if (hit) shown++;
    });
    buttons.forEach(function (b) {
      var on = b.dataset.tag === 'all' ? !picked.length
                                       : picked.indexOf(b.dataset.tag) > -1;
      b.setAttribute('aria-pressed', String(on));
    });
    countEl.textContent = shown + (shown === 1 ? ' piece' : ' pieces');
    /* The letters of the title hold whatever this leaves. */
    document.dispatchEvent(new CustomEvent('archive:filter', { detail: { tags: picked.slice() } }));
  }

  function toggle(id) {
    if (id === 'all') { picked = []; }
    else {
      var at = picked.indexOf(id);
      if (at > -1) picked.splice(at, 1); else picked.push(id);
    }
    apply();
  }

  [{ id: 'all', name: 'All' }].concat(tags).forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'exp-tag';
    b.dataset.tag = t.id;
    b.textContent = t.name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { toggle(t.id); });
    tagHost.appendChild(b);
    buttons.push(b);
  });

  apply();
})();

/* ═══════════════════════════════
   CELL REVEAL
   Each cell is observed once and then released, so a long page is not
   holding an observer per tile for the whole session.
═══════════════════════════════ */
(function () {
  var cells = document.querySelectorAll('.expcell');
  if (!cells.length) return;
  if (!('IntersectionObserver' in window)) {
    cells.forEach(function (c) { c.classList.add('on'); });
    return;
  }
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('on');
      obs.unobserve(e.target);
    });
  /* The home page's figure, so a piece of work crosses into view here at the
     same point a project card does there. Ten percent of a cell rather than
     the first pixel of one, which on a plate nearly nine hundred pixels tall
     is still only ninety — it arrives early, it just stops arriving while it
     is technically offscreen. */
  }, { threshold: 0.1 });
  cells.forEach(function (c) { obs.observe(c); });
})();

/* Phones play the sheet's films one at a time (js/reel.js). */
Reel.scan(document.getElementById('exp-grid'));
