/* ═══════════════════════════════════════════════════════════════════════
   NIBBLE-LM - portfolio assistant

   Loaded by index.html and archive.html. Pair it with css/nibble.css
   and the markup block both pages carry: #nibble-trigger, #nibble-backdrop,
   #nibble-panel, and the snake modal below them.

   It used to live inline in index.html, which was fine while it was only
   on index.html. Two pages wanting the same assistant is the point at
   which a second copy stops being duplication and starts being a second
   thing to remember to fix, so it moved out here instead — the same move
   crt-warp.js and exploration-data.js already made.

   Nothing in here assumes the home page. The two things that are only true
   there, the project cards and the case-study modal, are reached through
   lookups that are allowed to come back empty.

   `page` is home, or archive where there is an archive grid. It goes
   to the API as pageContext.current_page, with what is open and where the
   visitor has got to in it, so "why did he do this" has an answer.

   Going somewhere is goTo(target): a case study, a section of one, a piece
   of the archive, a part of the page. When the target is on the other page
   the browser goes there and that page's copy of this script finishes the
   job, with the conversation carried over (see "Between pages").
════════════════════════════════════════════════════════════════════════ */
(function() {
  var page = document.getElementById('exp-grid') ? 'archive' : 'home';
  var trigger = document.getElementById('nibble-trigger');
  var panel   = document.getElementById('nibble-panel');
  var backdrop = document.getElementById('nibble-backdrop');
  var closeBtn = document.getElementById('nibble-close');
  var bodyEl  = document.getElementById('nibble-body');
  var input   = document.getElementById('nibble-input');
  var sendBtn = document.getElementById('nibble-send');
  var modalEl = document.getElementById('modal');
  var live    = document.getElementById('nibble-live');
  var still   = matchMedia('(prefers-reduced-motion: reduce)');

  var history = [];
  var lastProject = null;            /* the card pressed last; see reading() */
  /* The order the project cards actually appear in on the page. Read from the
     DOM so reordering the grid reorders Nibble's recommendations too. */
  var homepageOrder = [].map.call(
    document.querySelectorAll('.pcard[data-project]'),
    function(card) { return card.getAttribute('data-project'); }
  );
  var inFlight = false;
  var greeted = false;
  var initialSuggestionsEl = null;
  var assistantReplyCount = 0;   // counts real API replies, not the greeting
  var usedSuggestions = [];

  /* What to ask, all of it answerable from what Nibble has been given. In a
     case study or on a piece of the archive the questions are about that. */
  var QUESTIONS = {
    home: [
      "What should I look at first?",
      "Show me his strongest product work",
      "What's his most technical project?",
      "Which project best shows his research?",
      "Show me a project with measurable impact",
      "What tools does he work in?",
      "Does he write code himself?",
      "Where has he worked before?",
      "Does he have accessibility work?",
      "What's in the Design Archive?",
      "Which project would you show a hiring manager?"
    ],
    project: [
      "What was the hardest decision here?",
      "How was this researched?",
      "What did Rafael do himself on this?",
      "What would he do differently?",
      "How did this turn out?",
      "What else has he done like this?"
    ],
    piece: [
      "How was this made?",
      "What else has he made like this?"
    ],
    archive: [
      "What does he make for fun?",
      "How does the Spider-Man mask work?",
      "Does he take photos?",
      "Has he done any electronics?",
      "Which case study should I start with?"
    ]
  };

  function pickSuggestions(n) {
    var at = reading(), pool = QUESTIONS[at.current_project_id ? 'project' : at.current_piece ? 'piece' : page] || QUESTIONS.home;
    var fresh = function(q) { return usedSuggestions.indexOf(q) === -1; };
    var avail = pool.filter(fresh);
    if (avail.length < n) avail = avail.concat(QUESTIONS[page].filter(function(q) { return fresh(q) && avail.indexOf(q) === -1; }));
    if (avail.length < n) { usedSuggestions = []; avail = pool.slice(); }
    var picked = [];
    while (picked.length < n && avail.length) picked.push(avail.splice(Math.floor(Math.random() * avail.length), 1)[0]);
    usedSuggestions = usedSuggestions.concat(picked);
    return picked;
  }

  /* The name a section or a piece goes by. scripts/build-nibble.mjs has the
     same function, which is how the two agree. */
  function slug(s) { return String(s).toLowerCase().replace(/&amp;/g, ' ').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  /* What is on the screen now. Asked of the page each time, since a case study
     can be left by its button, its contents, Escape or the browser's Back. */
  function reading() {
    var open = modalEl && modalEl.classList.contains('open') ? lastProject : null;
    var row = open && modalEl.querySelector('.toc-item.active .toc-item-t');
    var box = page === 'archive' && document.getElementById('lbox'), name = box && box.classList.contains('is-open') && document.getElementById('lbox-title');
    return {
      current_page: page,
      current_project_id: open,
      current_section: row ? slug(row.textContent) : null,
      current_piece: name ? slug(name.textContent) : null,
      homepage_order: homepageOrder
    };
  }

  /* Nibble presence — smoothly re-light the header + big-body dots to
     a new state instead of hard-switching CSS animations. Fades to a
     dim opacity, swaps the data-state after ~140ms, fades back in. */
  function setPresenceState(newState) {
    var els = document.querySelectorAll('.nibble-header .nibble-dots');
    els.forEach(function(el) {
      if (el.getAttribute('data-state') === newState) return;
      el.style.opacity = '0.35';
      setTimeout(function() {
        el.setAttribute('data-state', newState);
        el.style.opacity = '';
      }, 140);
    });
  }

  /* Terminal-style typing. On each new word we pulse the header +
     presence dots together for ~180ms. The pulse fires at the first
     character of a word so the flash coincides with the word appearing
     — one blink per word, driven by the text itself. */
  function speakPulse() {
    var dots = document.querySelectorAll('.nibble-header .nibble-dots[data-state="typing"] .ndr i');
    dots.forEach(function(d) { d.classList.add('spk'); });
    setTimeout(function() {
      dots.forEach(function(d) { d.classList.remove('spk'); });
    }, 180);
  }
  /* Keep the newest line in view, unless the visitor has scrolled up to read. */
  function near() { return bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 90; }
  function follow(always) { if (always || near()) bodyEl.scrollTop = bodyEl.scrollHeight; }
  /* Asked before it goes in: something tall is out of reach once it has. */
  function add(el) { var was = near(); bodyEl.appendChild(el); follow(was); }

  /* Terminal typer. Drains a buffer that can still be growing, so the same
     implementation handles a fixed string (greeting, easter eggs) and a live
     token stream from the API. push() as text arrives, end() when the source
     is finished; onDone fires once, after the last character is painted.
     onType, if given, hears how much is showing after every character, and
     the panel does not scroll along: the greeting has its room already. */
  function createTyper(el, onDone, onType) {
    var buf = '', shown = 0;
    var ended = false, draining = false, fired = false;
    var atWordStart = true; // first character starts a word

    function finish() {
      if (fired) return;
      fired = true;
      el.classList.remove('is-typing');
      live.textContent = el.textContent;        /* read out once, whole */
      if (onDone) onDone();
    }
    el.classList.add('is-typing');

    /* Everything there is, at once. */
    function all() {
      el.textContent += buf.slice(shown); shown = buf.length;
      if (onType) onType(shown); else follow();
    }

    function pump() {
      if (still.matches) all();
      if (shown >= buf.length) {
        draining = false;
        if (ended) finish();
        return;
      }
      draining = true;
      var ch = buf.charAt(shown++);
      var isSpace = (ch === ' ' || ch === '\n' || ch === '\t');
      if (atWordStart && !isSpace) {
        speakPulse();
        atWordStart = false;
      }
      if (isSpace) atWordStart = true;
      el.textContent += ch;
      if (onType) onType(shown); else follow();

      var delay;
      if (ch === ' ') {
        delay = 16;
      } else if (ch === '.' || ch === '!' || ch === '?') {
        delay = 160;
      } else if (ch === ',' || ch === ';' || ch === ':') {
        delay = 90;
      } else if (ch === '\n') {
        delay = 140;
      } else {
        delay = 8 + Math.random() * 12;
      }
      /* Stay caught up with generation. If tokens are arriving faster than the
         typing rhythm, compress the delay so the animation never becomes the
         bottleneck it used to be when it ran after the full response landed. */
      var backlog = buf.length - shown;
      if (backlog > 160) delay = Math.min(delay, 3);
      else if (backlog > 80) delay = Math.min(delay, 6);
      else if (backlog > 40) delay = Math.min(delay, 10);

      setTimeout(pump, delay);
    }

    return {
      push: function(text) {
        if (!text) return;
        buf += text;
        if (!draining) pump();
      },
      end: function() {
        ended = true;
        if (!draining) finish();
      },
      flush: function() { if (!fired) all(); }
    };
  }

  function addAssistantMessage(content, onDone) {
    clearInitialSuggestions();
    var el = document.createElement('div');
    el.className = 'nibble-msg assistant';
    bodyEl.appendChild(el);
    var typer = createTyper(el, onDone);
    typer.push(content);
    typer.end();
    return el;
  }

  /* The greeting is typed out, and what to ask is there from the start. */
  var GREETING = "Hey. NibbleLM here. I only know what's on this portfolio, but that turns out to be a lot: Rafael's projects, how he thinks, where he's worked. Where do you want to start?";
  var intro = document.createElement('div');
  intro.className = 'nibble-intro';
  intro.innerHTML = '<p class="nibble-msg assistant"><span class="nibble-said"></span><span class="nibble-left" aria-hidden="true"></span></p>';
  bodyEl.appendChild(intro);
  var said = intro.querySelector('.nibble-said'), left = intro.querySelector('.nibble-left');
  var greetTyper = null;
  left.textContent = GREETING;       /* unseen, and holding the room it will take */

  function greet() {
    if (greeted) return;
    greeted = true;
    if (inFlight) return;
    setPresenceState('typing');
    greetTyper = createTyper(said, function() {
      greetTyper = null;
      if (!inFlight) setPresenceState('idle');
    }, function(n) { left.textContent = GREETING.slice(n); });
    greetTyper.push(GREETING);
    greetTyper.end();
    renderInitialSuggestions();
  }

  function ask(q, into, done) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = q;
    b.addEventListener('click', function() { if (inFlight) return; if (done) done(); sendMessage(q); });
    into.appendChild(b);
  }

  function renderInitialSuggestions() {
    var wrap = document.createElement('div');
    wrap.className = 'nibble-suggested';
    var at = reading();
    wrap.setAttribute('data-for', at.current_project_id || at.current_piece || page);
    var label = document.createElement('div');
    label.className = 'section-label';
    label.textContent = 'Try';
    wrap.appendChild(label);
    pickSuggestions(3).forEach(function(q) { ask(q, wrap); });
    intro.appendChild(wrap);
    initialSuggestionsEl = wrap;
  }

  /* Opened again somewhere else before anything was asked. */
  function refreshSuggestions() {
    if (!initialSuggestionsEl || history.length) return;
    var at = reading(), now = (at.current_project_id || at.current_piece || page);
    if (initialSuggestionsEl.getAttribute('data-for') === now) return;
    clearInitialSuggestions();
    renderInitialSuggestions();
  }

  function clearInitialSuggestions() {
    if (initialSuggestionsEl && initialSuggestionsEl.parentNode) {
      initialSuggestionsEl.parentNode.removeChild(initialSuggestionsEl);
    }
    initialSuggestionsEl = null;
  }

  /* Follow-up chips — render after every other real assistant reply,
     so the visitor gets fresh ideas without being funneled every turn. */
  function renderFollowup() {
    var picks = pickSuggestions(2);
    if (!picks.length) return;
    var wrap = document.createElement('div');
    wrap.className = 'nibble-followup';
    picks.forEach(function(q) { ask(q, wrap, function() { wrap.remove(); }); });
    add(wrap);
  }

  /* Which case study is the one that is open. reading() asks whether one is. */
  document.querySelectorAll('.pcard').forEach(function(card) {
    card.addEventListener('click', function() { lastProject = card.getAttribute('data-project'); }, true);
  });

  /* Where an answer came from, as places to go: the same buttons as the
     questions, with the cards' arrow for the ones that leave. */
  function renderLinks(items) {
    var wrap = document.createElement('div');
    wrap.className = 'nibble-followup nibble-links';
    items.slice(0, 2).forEach(function(it) {
      var b = document.createElement(it.target === 'resume' ? 'a' : 'button'), arrow = document.createElement('span');
      if (it.target === 'resume') { b.href = 'resume/Rafael-Sanchez-Resume.pdf'; b.target = '_blank'; b.rel = 'noopener'; }
      else { b.type = 'button'; b.addEventListener('click', function() { goTo(it.target, it.find); }); }
      b.setAttribute('data-target', it.target);
      b.textContent = it.label;
      arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '\u2197\uFE0E';
      b.appendChild(arrow);
      wrap.appendChild(b);
    });
    add(wrap);
  }

  /* What can be seen of the page, for css/phone.css: an iPhone's keyboard takes
     a part of the screen the page is never told about. Left alone while someone
     is pinched in to read. */
  var seen = window.visualViewport;
  function fitScreen() {
    var open = document.body.classList.contains('nibble-open');
    if (open && seen.scale > 1.01) return;
    var up = open && Math.max(window.innerHeight, document.documentElement.clientHeight) - seen.height > 80, end = near();
    if (up) {
      panel.style.setProperty('--vv-h', Math.round(seen.height) + 'px');
      panel.style.setProperty('--vv-top', Math.max(0, Math.round(seen.offsetTop)) + 'px');
    } else {
      panel.style.removeProperty('--vv-h'); panel.style.removeProperty('--vv-top');
    }
    if (open) follow(end);
  }
  if (seen) { seen.addEventListener('resize', fitScreen); seen.addEventListener('scroll', fitScreen); }

  /* Panel open/close */
  function openPanel() {
    document.body.classList.add('nibble-open');
    panel.setAttribute('aria-hidden', 'false');
    /* Not on a phone: the keyboard would come up over the greeting. */
    if (matchMedia('(hover: hover)').matches) setTimeout(function() { input.focus(); }, 220);
    if (!greeted) setTimeout(greet, 260); else refreshSuggestions();
  }
  function closePanel() {
    if (panel.contains(document.activeElement)) document.activeElement.blur();
    document.body.classList.remove('nibble-open');
    panel.setAttribute('aria-hidden', 'true');
  }
  trigger.addEventListener('click', openPanel);
  closeBtn.addEventListener('click', closePanel);
  backdrop.addEventListener('click', closePanel);
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && document.body.classList.contains('nibble-open') && !document.body.classList.contains('snake-open')) closePanel();
  });

  /* Input handling. SEND lights once there is something to send. */
  function fit() {
    input.style.height = 'auto';
    if (input.value) input.style.height = Math.min(input.scrollHeight - 14, 120) + 'px';   /* its padding */
    sendBtn.classList.toggle('is-ready', !!input.value.trim());
  }
  input.addEventListener('input', fit);
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      var text = input.value.trim();
      if (text) sendMessage(text);
    }
  });
  sendBtn.addEventListener('click', function() {
    var text = input.value.trim();
    if (text) sendMessage(text);
  });

  /* Rendering */
  function addMessage(role, content) {
    clearInitialSuggestions();
    if (greetTyper) greetTyper.flush();
    var el = document.createElement('div');
    el.className = 'nibble-msg ' + role;
    el.textContent = content;
    bodyEl.appendChild(el);
    follow(true);
    return el;
  }
  function addTyping() {
    var el = document.createElement('div');
    el.className = 'nibble-typing';
    /* Nibble, thinking, where its answer is about to be. */
    var dots = panel.querySelector('.nibble-header .nibble-dots').cloneNode(true);
    dots.className = 'nibble-dots is-md';
    dots.setAttribute('data-state', 'loading');
    dots.style.opacity = '';
    el.appendChild(dots);
    bodyEl.appendChild(el);
    follow(true);
    return el;
  }

  /* ─── EASTER EGGS ────────────────────────────────────────────────
     Intercepted entirely on the client. Two hidden things:
       1. Shiny mode — flips the accent from red to cyan
       2. Nibble Snake — opens a canvas minigame overlay
     Trigger phrases pattern-match on user input; if hit, we skip the
     API call, add a user message + Nibble reply, and render special
     chip buttons that run local actions instead of sending messages. */
  /* Menu trigger — vague/curious asks that reveal the chip menu */
  var EGG_MENU    = /(easter[\s-]?eggs?|\b(?:website|site|nibble)(?:'s|\u2019s|s)? secrets?\b|any (?:secrets?|surprises?)|hidden|surprise me|show me something (?:cool|hidden|weird|fun|special)|anything (?:cool|hidden|secret|fun|special))/i;
  /* Direct triggers — skip the menu, run the action right away */
  var EGG_SHINY   = /\bshiny(\s+(?:mode|version|one))?\b|\bcyan(\s+(?:mode|version))?\b/i;
  var EGG_SNAKE   = /\b(?:nibble\s+)?snake\b|\bplay\s+snake\b|\bminigame\b/i;
  var SHINY_OFF   = /(go back|revert|turn (?:it|shiny) off|make it red|undo shiny|normal (?:mode|colou?r)|red again|un[- ]?shiny)/i;

  function pushUser(text) {
    input.value = ''; fit();
    addMessage('user', text);
    history.push({ role: 'user', content: text });
    setPresenceState('typing');
  }

  function maybeEasterEgg(text) {
    // Shiny revert takes priority if it's currently on
    if (document.body.classList.contains('shiny') && SHINY_OFF.test(text)) {
      pushUser(text);
      addAssistantMessage("Back to red. Nothing to see here.", function() {
        disableShinyMode();
        setPresenceState('idle');
      });
      return true;
    }
    // Direct: snake
    if (EGG_SNAKE.test(text)) {
      pushUser(text);
      addAssistantMessage("Alright. Booting Nibble Snake. Try not to eat yourself.", function() {
        setPresenceState('idle');
        if (window.NibbleSnake) window.NibbleSnake.open();
      });
      return true;
    }
    // Direct: shiny
    if (EGG_SHINY.test(text)) {
      pushUser(text);
      if (document.body.classList.contains('shiny')) {
        addAssistantMessage("Already shiny. Say 'go back' to return to red.", function() { setPresenceState('idle'); });
      } else {
        addAssistantMessage("Flipping the accent. Everything red is now cyan. Say 'go back' to undo.", function() {
          document.body.classList.add('shiny');
          setPresenceState('idle');
        });
      }
      return true;
    }
    // Menu: vague hint
    if (EGG_MENU.test(text)) {
      pushUser(text);
      addAssistantMessage(
        "OK, I'm not really supposed to show these, but there are two hidden things around here. Pick one?",
        function() {
          setPresenceState('idle');
          renderEggChips();
        }
      );
      return true;
    }
    return false;
  }

  function renderEggChips() {
    var wrap = document.createElement('div');
    wrap.className = 'nibble-followup';
    [
      { label: 'Try shiny mode',     run: enableShinyMode },
      { label: 'Play Nibble Snake',  run: openSnake }
    ].forEach(function(egg) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = egg.label;
      b.addEventListener('click', function() {
        wrap.parentNode && wrap.parentNode.removeChild(wrap);
        egg.run();
      });
      wrap.appendChild(b);
    });
    bodyEl.appendChild(wrap);
    follow(true);
  }

  function enableShinyMode() {
    document.body.classList.add('shiny');
    setPresenceState('typing');
    addAssistantMessage(
      "Done. Everything red is now cyan. Say 'go back' when you want the red back, or just refresh the page.",
      function() { setPresenceState('idle'); }
    );
  }

  function disableShinyMode() {
    document.body.classList.remove('shiny');
  }

  function openSnake() {
    setPresenceState('typing');
    addAssistantMessage(
      "Loading Nibble Snake. Try not to eat yourself.",
      function() {
        setPresenceState('idle');
        if (window.NibbleSnake) window.NibbleSnake.open();
      }
    );
  }

  /* Send */
  function sendMessage(text) {
    if (inFlight) return;
    if (maybeEasterEgg(text)) return;
    inFlight = true;
    sendBtn.disabled = true;

    input.value = ''; fit();

    var asked = addMessage('user', text);
    history.push({ role: 'user', content: text });

    setPresenceState('loading');

    var typing = addTyping();

    /* The endpoint streams SSE. We open the reply bubble on the first token
       and feed the typer as text arrives, so typing overlaps generation
       instead of starting after it. */
    var typer = null, acc = '', toolCall = null, links = null, failed = false;

    function ensureBubble() {
      if (typer) return;
      if (typing) { typing.remove(); typing = null; }
      setPresenceState('typing');
      clearInitialSuggestions();
      var el = document.createElement('div');
      el.className = 'nibble-msg assistant';
      bodyEl.appendChild(el);
      typer = createTyper(el, onTyped);
    }

    function onTyped() {
      setPresenceState('idle');
      assistantReplyCount++;
      if (toolCall) {
        var to = toolCall.args.target || toolCall.args.project_id, find = toolCall.args.find;
        if (toolCall.name === 'open_project') addProject(toolCall.args.project_id);
        /* A short beat to take in why, then it goes there by itself. */
        setTimeout(function() { goTo(to, find); }, 550);
      } else if (links) {
        renderLinks(links);
      } else if (assistantReplyCount % 2 === 1) {
        /* More to ask, every other turn, when there is nowhere to point. */
        renderFollowup();
      }
    }

    function fail(message) {
      if (failed) return;
      failed = true;
      if (typing) { typing.remove(); typing = null; }
      var note = addMessage('error', message), again = document.createElement('button');
      live.textContent = message;
      again.type = 'button'; again.textContent = 'Try again';
      again.addEventListener('click', function() {
        if (inFlight) return;
        /* The question goes back in as if it had never been sent. */
        var last = history[history.length - 1];
        if (last && last.role === 'user' && last.content === text) history.pop();
        note.remove(); asked.remove();
        sendMessage(text);
      });
      note.appendChild(again); follow(true);
      setPresenceState('idle');
    }

    function handleEvent(ev) {
      if (ev.t === 'delta') {
        ensureBubble();
        acc += ev.v;
        typer.push(ev.v);
      } else if (ev.t === 'tool') {
        toolCall = { name: ev.name, args: ev.args || {} };
      } else if (ev.t === 'links') {
        if (ev.items && ev.items.length) links = ev.items;
      } else if (ev.t === 'error') {
        if (ev.partial && typer) {
          /* Text is already on screen and may be useful. Keep it, mark it as
             interrupted, and don't throw an error bubble over the top. */
          typer.push('\u2026');
          if (acc.trim()) history.push({ role: 'assistant', content: acc });
          typer.end();
        } else {
          fail(ev.message || 'NibbleLM lost its train of thought. Try again.');
        }
      } else if (ev.t === 'done') {
        /* A reply cut off by the token cap must not look finished. */
        if (typer && (ev.ended === 'length' || ev.ended === 'incomplete')) {
          typer.push('\u2026');
        }
        if (acc.trim()) history.push({ role: 'assistant', content: acc });
        if (typer) typer.end();
      }
    }

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history,
        pageContext: reading()
      })
    })
    .then(function(res) {
      var isStream = (res.headers.get('content-type') || '').indexOf('text/event-stream') !== -1;
      if (!res.ok || !res.body || !isStream) {
        /* Errors (rate limit, bad key, upstream down) still come back as JSON. */
        return res.json().catch(function() { return {}; }).then(function(data) {
          fail((data && data.error) || 'Something went sideways. Try again.');
        });
      }

      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buf = '';

      function read() {
        return reader.read().then(function(chunk) {
          if (chunk.done) {
            if (typer) typer.end();
            else if (!failed) {
              if (typing) { typing.remove(); typing = null; }
              setPresenceState('idle');
            }
            return;
          }
          buf += decoder.decode(chunk.value, { stream: true });
          var lines = buf.split('\n');
          buf = lines.pop() || '';
          lines.forEach(function(line) {
            line = line.trim();
            if (line.indexOf('data:') !== 0) return;
            var payload = line.slice(5).trim();
            if (!payload) return;
            var ev;
            try { ev = JSON.parse(payload); } catch (e) { return; }
            handleEvent(ev);
          });
          return read();
        });
      }
      return read();
    })
    .catch(function() {
      fail('NibbleLM lost connection. Try again in a moment.');
    })
    .then(function() {
      inFlight = false;
      sendBtn.disabled = false;
    });
  }

  /* What Nibble opens is left in the conversation as that project's own card,
     to get back to. The archive page has no cards to read these off. */
  var CARDS = {
    resources: ['RESOURCES ON SNAPCHAT', 'Product / UX', 'SnapR_Thumbnail.png'],
    pantri:    ['PANTRI', 'Product Design', 'pantri-thumb.jpg'],
    pixelgame: ["CALLISTO'S RETRIBUTION", 'UX / Game Design', 'callisto-card.webp'],
    nibble:    ['NIBBLE AI ASSISTANT', 'AI / Systems', 'nibble-home-poster.jpg'],
    herway:    ['HER-WAY', 'UX / Interaction', 'herway-thumb.jpg'],
    dreamwave: ['DREAMWAVE STUDIO', 'Creative Tools / 3D', 'glitterbomb-card.webp'],
    shiroiblock: ['SHIROI BLACK', 'Visual Identity', 'shiroi-thumb-poster.jpg'],
    modulecraft: ['MODULECRAFT', 'Product Design', 'modulecraft-thumb.jpg'],
    blocal:    ['B LOCAL LA', 'Web / UX Design', 'blocal-thumb.jpg']
  };
  function addProject(id) {
    var c = CARDS[id];
    if (!c) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'nibble-card'; b.setAttribute('data-card', id);
    b.setAttribute('aria-label', 'Open ' + c[0]);
    b.innerHTML = '<img alt=""><span class="nibble-card-cat"></span><span class="nibble-card-name"></span>';
    b.children[0].src = 'images/' + c[2];
    b.children[1].textContent = c[1]; b.children[2].textContent = c[0];
    b.addEventListener('click', function() { goTo(id); });
    add(b);
  }

  /* ═══ Going there ════════════════════════════════════════════════════
     A target is a case study (pantri), a section of one (pantri#the-sticker),
     the archive, a piece in it (archive#lattice), one of its filters
     (archive?photos), or a part of the page: work, about, contact.
     `find` is the heading inside the section the answer was about. */
  function goTo(target, find) {
    target = String(target || '');
    var parts = target.split('#'), archive = /^archive\b/.test(target), project = !archive && !/^(work|about|contact)$/.test(target);
    if ((project || target === 'work') && page === 'archive') return leaveFor(target, find, false);
    if (archive && page !== 'archive') return leaveFor(target, find, true);
    /* With no room for both (css/nibble.css), it would open behind the panel. */
    if (matchMedia('(max-width: 1199px)').matches) closePanel();
    if (project) openAt(parts[0], parts[1], find);
    else if (archive) showPiece(target, parts[1]);
    else leaveCase(function() { toElement(document.getElementById(target === 'work' ? 'works' : target)); });
  }

  function toElement(el) {
    /* Under the bar, and in the archive under the filters as well. */
    var over = [].reduce.call(document.querySelectorAll('#mainnav,.exp-filters'), function(h, n) { return h + n.offsetHeight; }, 0);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - over, behavior: still.matches ? 'auto' : 'smooth' });
  }

  /* The card runs the real open: the case study, scroll lock, history entry. */
  function openAt(id, section, find) {
    var card = document.querySelector('.pcard[data-project="' + id + '"]');
    if (!card) return;
    var there = reading().current_project_id === id;
    if (!there) card.click();
    if (!section) return;
    var tries = 0;
    (function look() {
      var el = there || modalEl.classList.contains('open') ? sectionEl(section, find) : null;
      if (!el) { if (tries++ < 30) setTimeout(look, 60); return; }
      setTimeout(function() { intoView(el, there); }, there ? 0 : 320);
    })();
  }
  function sectionEl(section, find) {
    var sec = [].filter.call(modalEl.querySelectorAll('section.tocsec[data-toc-label]'), function(s) { return slug(s.getAttribute('data-toc-label')) === section; })[0];
    if (!sec) return null;
    /* The heading, or the button of one that folds. Not the first in a section:
       that is where the section starts anyway. */
    var want = find && slug(find), heads = want ? [].slice.call(sec.querySelectorAll('h4,.decision-title')) : [], i = heads.map(function(h) { return slug(h.textContent); }).indexOf(want);
    if (i < 0) return sec;
    var fold = heads[i].closest('.decision-item');
    if (fold && !fold.classList.contains('open')) { var b = fold.querySelector('.decision-trigger'); if (b) b.click(); }
    return i ? heads[i].closest('.moment-item') || fold || heads[i] : sec;
  }
  /* Pictures above it are still arriving when a case study has just opened, so
     it is put right again until it settles or the visitor scrolls. */
  var trip = 0;                      /* a newer one calls off the last */
  function intoView(el, smooth) {
    var stop = false, n = 0, mine = ++trip;
    var gap = function() { return el.getBoundingClientRect().top - modalEl.getBoundingClientRect().top - 72; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function(t) { modalEl.addEventListener(t, function() { stop = true; }, { once: true, passive: true }); });
    modalEl.scrollBy({ top: gap(), behavior: smooth && !still.matches ? 'smooth' : 'instant' });
    setTimeout(function again() {
      if (stop || mine !== trip || !el.isConnected || !modalEl.classList.contains('open')) return;
      if (Math.abs(gap()) > 6) modalEl.scrollBy({ top: gap(), behavior: 'instant' });
      if (n++ < 24) setTimeout(again, 250);
    }, smooth ? 900 : 200);
  }
  /* Out of a case study the way its own button does it, and on from there. */
  function leaveCase(then) {
    if (!modalEl || !modalEl.classList.contains('open')) return then();
    document.getElementById('mclose').click();
    setTimeout(then, 480);
  }

  function showPiece(target, piece) {
    var kind = target.split('?')[1], box = document.getElementById('lbox');
    if (box && box.classList.contains('is-open')) box.querySelector('[data-lb="close"]').click();
    if (!piece) {
      var tag = document.querySelector('.exp-tag[data-tag="' + (kind || 'all') + '"]');
      if (tag && tag.getAttribute('aria-pressed') !== 'true') {
        if (kind) document.querySelector('.exp-tag[data-tag="all"]').click();
        tag.click();
      }
      return toElement(document.getElementById('exp-grid'));
    }
    var cell = [].filter.call(document.querySelectorAll('.expcell'), function(c) { return slug(c.getAttribute('data-lb-title')) === piece; })[0];
    if (!cell) return;
    if (cell.disabled) document.querySelector('.exp-tag[data-tag="all"]').click();
    setTimeout(function() { cell.click(); }, box && !box.hidden ? 460 : 0);
  }

  /* ═══ Between pages ══════════════════════════════════════════════════
     The home page and the archive are two pages. The conversation goes from
     one to the other for as long as the tab is open, and so does the one
     place Nibble was asked to go. An address is never read to open a case
     study (see PROJECT URLS in index.html), so this is the only way in. */
  var KEEP = 'nibble-chat', GO = 'nibble-go';
  function store(k, v) { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch (e) {} }
  function stored(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }

  function leaveFor(target, find, archive) {
    store(GO, { target: target, find: find, at: Date.now(), open: matchMedia('(min-width: 1200px)').matches });
    var link = document.querySelector(archive ? 'a[href*="archive"]' : 'a.nav-logo');
    var href = link && link.getAttribute('href');
    if (!href || href === '#') href = archive ? '/archive' : '/';
    location.href = href;
  }
  addEventListener('pagehide', function() { store(KEEP, history.slice(-12)); });

  function restore(list) {
    if (!Array.isArray(list) || !list.length) return;
    greeted = true;
    said.textContent = GREETING; left.textContent = '';
    list.forEach(function(m) {
      if (!m || typeof m.content !== 'string') return;
      history.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content });
      addMessage(m.role === 'assistant' ? 'assistant' : 'user', m.content);
    });
  }
  restore(stored(KEEP));

  var go = stored(GO);
  store(GO, null);
  if (go && typeof go.target === 'string' && Date.now() - go.at < 20000) {
    if (go.open) { openPanel(); follow(true); }
    addEventListener('load', function() { setTimeout(function() { goTo(go.target, go.find); }, 350); });
  }

})();

/* ═══════════════════════════════════════════════════════════════════
   NIBBLE SNAKE - easter egg minigame
   Self-contained. Exposes window.NibbleSnake.open() / .close().
   Grid: 20x20 cells. Snake segments render as nibble dots (circles)
   using the current --accent so shiny mode carries into the game.
   Controls: arrow keys, WASD, and swipe on touch devices.
═══════════════════════════════════════════════════════════════════ */
(function() {
  var COLS = 20, ROWS = 20;
  var overlay  = document.getElementById('nibble-snake');
  var backdrop = document.getElementById('nibble-snake-backdrop');
  var canvas   = document.getElementById('ns-canvas');
  var scoreEl  = document.getElementById('ns-score');
  var statusEl = document.getElementById('ns-status');
  var closeBtn = document.getElementById('ns-close');
  if (!overlay || !canvas) return;
  var ctx = canvas.getContext('2d');

  var snake, dir, nextDir, food, timer, score, cell, gameOver;
  var TICK_MS = 130;
  var STATUS_RUN  = '> RUNNING - ARROWS / WASD / SWIPE';
  var STATUS_DEAD = '> DEAD - TAP OR ANY KEY TO REPLAY';

  function resize() {
    // Match backing store to CSS size for crisp rendering
    var rect = canvas.getBoundingClientRect();
    var size = Math.floor(Math.min(rect.width, rect.height));
    canvas.width = size;
    canvas.height = size;
    cell = size / COLS;
    draw();
  }

  function reset() {
    snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
    dir = {x:1, y:0};
    nextDir = dir;
    score = 0;
    gameOver = false;
    spawnFood();
    updateScore();
  }

  function spawnFood() {
    while (true) {
      var f = {x: Math.floor(Math.random()*COLS), y: Math.floor(Math.random()*ROWS)};
      var hit = false;
      for (var i = 0; i < snake.length; i++) {
        if (snake[i].x === f.x && snake[i].y === f.y) { hit = true; break; }
      }
      if (!hit) { food = f; return; }
    }
  }

  function tick() {
    if (gameOver) return;
    dir = nextDir;
    var head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
    // wall collision
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) return end();
    // self collision
    for (var i = 0; i < snake.length; i++) {
      if (snake[i].x === head.x && snake[i].y === head.y) return end();
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++;
      updateScore();
      spawnFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function accent() {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e00000';
  }

  function draw() {
    var a = accent();
    // background
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // faint grid dots
    ctx.fillStyle = 'rgba(232,228,220,0.05)';
    for (var i = 0; i < COLS; i++) {
      for (var j = 0; j < ROWS; j++) {
        ctx.fillRect(i*cell + cell/2 - 1, j*cell + cell/2 - 1, 1.5, 1.5);
      }
    }
    // food (pulsing halo)
    ctx.fillStyle = a;
    dot(food.x, food.y, cell * 0.32);
    ctx.globalAlpha = 0.25;
    dot(food.x, food.y, cell * 0.5);
    ctx.globalAlpha = 1;
    // snake — head brighter, tail fades
    for (var k = 0; k < snake.length; k++) {
      var alpha = k === 0 ? 1 : Math.max(0.35, 1 - k * 0.045);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a;
      dot(snake[k].x, snake[k].y, k === 0 ? cell * 0.38 : cell * 0.32);
    }
    ctx.globalAlpha = 1;
    /* Game-over state now speaks through the terminal status line
       below the canvas — see setStatus() — so the canvas itself
       stays clean and readable. */
  }

  function setStatus(text, dead) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('dead', !!dead);
  }

  function dot(cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx*cell + cell/2, cy*cell + cell/2, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateScore() {
    // Snake starts at length 3, so LEN reads more naturally than SCORE
    scoreEl.textContent = String(snake ? snake.length : 3).padStart(3, '0');
  }

  function end() {
    gameOver = true;
    stop();
    draw();
    setStatus(STATUS_DEAD, true);
  }

  function start() {
    stop();
    timer = setInterval(tick, TICK_MS);
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function open() {
    document.body.classList.add('snake-open');
    overlay.setAttribute('aria-hidden', 'false');
    setStatus(STATUS_RUN, false);
    // Wait two frames — the modal transitions in (visibility + transform),
    // and we need the canvas box to have a real width before we measure.
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        reset();
        resize();  // resize also draws
        start();
      });
    });
  }
  function close() {
    stop();
    document.body.classList.remove('snake-open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  function restart() {
    reset();
    draw();
    start();
    setStatus(STATUS_RUN, false);
  }

  function setDir(d) {
    // block reversing into yourself
    if (d.x === -dir.x && d.y === -dir.y) return;
    nextDir = d;
  }

  // Keyboard
  document.addEventListener('keydown', function(e) {
    if (!document.body.classList.contains('snake-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (gameOver) { restart(); e.preventDefault(); return; }
    var k = e.key;
    if (k === 'ArrowUp'    || k === 'w' || k === 'W') { setDir({x:0,y:-1}); e.preventDefault(); }
    else if (k === 'ArrowDown'  || k === 's' || k === 'S') { setDir({x:0,y:1});  e.preventDefault(); }
    else if (k === 'ArrowLeft'  || k === 'a' || k === 'A') { setDir({x:-1,y:0}); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { setDir({x:1,y:0});  e.preventDefault(); }
  });

  // Touch / swipe
  var touchStart = null;
  canvas.addEventListener('touchstart', function(e) {
    if (gameOver) { restart(); return; }
    var t = e.touches[0];
    touchStart = {x: t.clientX, y: t.clientY};
  }, {passive: true});
  canvas.addEventListener('touchmove', function(e) {
    if (!touchStart) return;
    e.preventDefault(); // stop page scroll while playing
  }, {passive: false});
  canvas.addEventListener('touchend', function(e) {
    if (!touchStart) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchStart.x;
    var dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return; // tap, not swipe
    if (Math.abs(dx) > Math.abs(dy)) setDir({x: dx > 0 ? 1 : -1, y: 0});
    else                             setDir({x: 0, y: dy > 0 ? 1 : -1});
  });

  // Close button + backdrop click both dismiss the modal
  closeBtn.addEventListener('click', close);
  if (backdrop) backdrop.addEventListener('click', close);

  // Handle viewport changes
  window.addEventListener('resize', function() {
    if (document.body.classList.contains('snake-open')) resize();
  });

  window.NibbleSnake = { open: open, close: close };
})();
