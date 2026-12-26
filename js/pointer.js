/* Two small jobs for the pointers in css/cursor.css. */
(function () {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  /* 1. Keep it true. A browser only looks at what is under the pointer when
     the mouse moves. Open a project, scroll, or let a picture load and push the
     page along while the mouse is still, and the hand stays up over nothing.
     So this keeps an eye on the spot the mouse was last seen at. When what is
     there changes, it nudges the browser to look again by changing a cursor of
     its own, on an element with no size and nothing to see. */
  var probe = document.createElement('i'), x = -1, y = -1, was = '', nudges = 0, timer = 0;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;cursor:default';
  document.body.appendChild(probe);
  function under() {
    var e = document.elementFromPoint(x, y), inner;
    while (e && e.shadowRoot && (inner = e.shadowRoot.elementFromPoint(x, y)) && inner !== e) e = inner;
    return e ? getComputedStyle(e).cursor : '';
  }
  function look() {
    var now = under();
    // Three goes, because the first can land in the middle of a slide.
    if (now !== was) { was = now; nudges = 3; }
    if (nudges) { nudges--; probe.style.cursor = probe.style.cursor === 'help' ? 'default' : 'help'; }
  }
  function watch(on) {
    if (on && !timer) timer = setInterval(look, 80);
    if (!on && timer) { clearInterval(timer); timer = 0; }
  }
  function seen(e) { x = e.clientX; y = e.clientY; watch(!document.hidden); }
  addEventListener('mousemove', seen, { capture: true, passive: true });
  addEventListener('mousedown', seen, { capture: true, passive: true });
  // Only a hidden tab stops it. "The mouse has left" is not to be trusted: a
  // browser can say so of a mouse that has not moved.
  document.addEventListener('visibilitychange', function () { watch(!document.hidden && x >= 0); });
  /* A press, a key, Back or a scroll can change the page without changing what
     the spot asks for, so those always get a fresh look. */
  ['click', 'keydown', 'popstate', 'resize', 'scroll'].forEach(function (t) {
    addEventListener(t, function () { nudges = 3; }, { capture: true, passive: true });
  });

  /* 2. The spark when something is pressed: this puts one where the finger is.
     It asks the page what the pointer is showing, so it can never go off on
     something that did not look like it could be pressed. */
  addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button || !e.target.closest) return;
    if (!/pointer$/.test(getComputedStyle(e.target).cursor) || e.target.closest(':disabled')) return;
    var s = document.createElement('i');
    s.className = 'tap'; s.setAttribute('aria-hidden', 'true');
    s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
    s.addEventListener('animationend', function () { s.remove(); });
    setTimeout(function () { s.remove(); }, 600);
    document.body.appendChild(s);
  }, { capture: true, passive: true });
})();
