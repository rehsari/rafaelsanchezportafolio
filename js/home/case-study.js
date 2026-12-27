/* ═══════════════════════════════
   MODAL
═══════════════════════════════ */
var modal = document.getElementById('modal');
var mbar = document.getElementById('mbar');
var mtag = document.getElementById('mtag');
var mtitle = document.getElementById('mtitle');
var mmeta = document.getElementById('mmeta');
var mpdf = document.getElementById('mpdf');
var msections = document.getElementById('msections');
var msubtitle = document.getElementById('msubtitle');
var modalHistoryOpen = false;
var modalReturnPosition = { x: 0, y: 0 };
var modalHistoryRestore = false;
var modalBackPending = false;
var modalRevision = 0;
// The portfolio owns scroll restoration while navigating its case-study panels.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function restoreProjectPosition() {
  var revision = modalRevision;
  function restore() {
    if (revision !== modalRevision || modal.classList.contains('open')) return;
    window.scrollTo({ left: modalReturnPosition.x, top: modalReturnPosition.y, behavior: 'instant' });
  }
  restore();
  // Run after popstate's history traversal and layout have completed as well.
  requestAnimationFrame(restore);
}

function disposeCaseStudy() {
  (modal._timers || []).forEach(clearTimeout);
  modal._timers = [];
  (modal._observers || []).forEach(function(observer) { observer.disconnect(); });
  modal._observers = [];
  (modal._cleanups || []).forEach(function(cleanup) { cleanup(); });
  modal._cleanups = [];
  if (modal._tocObs) { modal._tocObs.disconnect(); modal._tocObs = null; }
  modal.querySelectorAll('video').forEach(function(video) { video.pause(); });
  // Remove embedded browsing contexts rather than navigating them to an empty
  // URL, which can interfere with the browser's joint session history.
  modal.querySelectorAll('iframe').forEach(function(frame) { frame.remove(); });
}

document.querySelectorAll('.pcard').forEach(function(card) {
  card.addEventListener('click', function() {
    var id = card.getAttribute('data-project');
    var d = PROJECTS[id];
    if (!d || modalBackPending) return;
    var wasOpen = modal.classList.contains('open');
    if (!wasOpen && !modalHistoryRestore) {
      modalReturnPosition = { x: window.scrollX, y: window.scrollY };
      history.replaceState(Object.assign({}, history.state, {
        portfolio: { view: 'projects', position: modalReturnPosition }
      }), '', homePath());
    }
    disposeCaseStudy();
    modalRevision++;
    var openingRevision = modalRevision;
    function scheduleModal(callback, delay) {
      var timer = setTimeout(function() {
        if (openingRevision === modalRevision && modal.classList.contains('open')) callback();
      }, delay);
      modal._timers.push(timer);
      return timer;
    }
    function observeModal(callback, options) {
      var observer = new IntersectionObserver(callback, options);
      modal._observers.push(observer);
      return observer;
    }

    mbar.style.background = d.accent;
    var accentColors = d.accent.match(/#[0-9a-fA-F]{3,6}/g) || ['#e00000'];
    var accentColor = accentColors[accentColors.length - 1];
    modal.style.setProperty('--project-accent', accentColor);
    modal.style.setProperty('--project-accent-fill', d.accent);
    mtag.textContent = d.tag;
    mtitle.textContent = d.title;

    var timeLabel = d.duration ? 'Duration' : 'Year';
    var timeVal   = d.duration || d.year || '';
    var metaBits = '';
    function metaBit(label, val) {
      return '<div class="mmeta-item"><span class="mmeta-label">' + label + '</span><span class="mmeta-val">' + val + '</span></div>';
    }
    if (timeVal) metaBits += metaBit(timeLabel, timeVal);
    if (d.role)  metaBits += metaBit('Role', d.role);
    if (d.team)  metaBits += metaBit('Team', d.team);
    if (d.tools) metaBits += metaBit('Tools', d.tools);
    if (d.context) metaBits += metaBit('Context', d.context);
    if (d.focus) metaBits += metaBit('Focus', d.focus);
    if (d.status) metaBits += metaBit('Status', d.status);
    mmeta.innerHTML = metaBits;
    if (d.contribution) {
      var contribution = document.createElement('div');
      contribution.className = 'mmeta-item mmeta-contribution';
      var contributionLabel = document.createElement('span');
      contributionLabel.className = 'mmeta-label';
      contributionLabel.textContent = 'My contribution';
      var contributionText = document.createElement('span');
      contributionText.className = 'mmeta-val';
      contributionText.textContent = d.contribution;
      contribution.append(contributionLabel, contributionText);
      mmeta.appendChild(contribution);
    }
    /* A project people can open and use gets its link right under the contribution. */
    if (d.live) {
      var liveItem = document.createElement('div');
      liveItem.className = 'mmeta-item mmeta-live';
      liveItem.innerHTML = '<a class="cs-btn" href="' + d.live + '" target="_blank" rel="noopener">' + (d.liveLabel || 'Open Live Project') + '<span class="cs-btn-arrow">↗&#xFE0E;</span></a>';
      mmeta.appendChild(liveItem);
    }

    /* Cover subtitle — one editorial line under the huge title */
    if (msubtitle) {
      var subtitle = (d.cover && d.cover.subtitle) ? d.cover.subtitle : '';
      msubtitle.textContent = subtitle;
      msubtitle.style.display = subtitle ? 'block' : 'none';
    }

    mpdf.innerHTML = d.caseStudy
      ? '<a class="cs-btn" href="' + d.caseStudy.replace('/preview', '/view') + '" target="_blank" rel="noopener">View Full Case Study<span class="cs-btn-arrow">↗&#xFE0E;</span></a>'
      : '';

    /* Chart builder */
    function buildChartHTML(chart, key, accent) {
      var data = chart.data || [];
      var isPercent = chart.unit === '%';
      var max = chart.max || Math.max.apply(null, data.map(function(d){ return d.v; }));
      var colors = (accent || '').match(/#[0-9a-fA-F]{3,6}/g) || ['#ffffff'];
      var c = colors[colors.length - 1];
      var caption = chart.caption || '';
      var rows = data.map(function(item) {
        var pct = ((item.v / max) * 100).toFixed(2);
        var valStr = isPercent ? item.v + '%' : String(item.v);
        return '<div class="chart-row">' +
          '<span class="chart-lbl">' + item.label.toUpperCase() + '</span>' +
          '<div class="chart-track-wrap">' +
            '<div class="chart-track"><div class="chart-bar" data-pct="' + pct + '" style="background:' + c + ';"></div></div>' +
            '<span class="chart-val" data-val="' + valStr + '">' + (isPercent ? '0%' : '0') + '</span>' +
          '</div>' +
        '</div>';
      }).join('');
      var capHtml = caption ? '<div class="chart-caption">' + caption + '</div>' : '';
      return '<div class="case-chart" data-chart="1">' + rows + capHtml + '</div>';
    }

    function buildDecisionsHTML(decisions, accent) {
      var colors = (accent || '').match(/#[0-9a-fA-F]{3,6}/g) || ['#ffffff'];
      var c = colors[colors.length - 1];
      var html = '<div class="case-decisions">';
      decisions.forEach(function(item, i) {
        var num = (i + 1) < 10 ? '0' + (i + 1) : '' + (i + 1);
        html += '<div class="decision-item">';
        html += '<button class="decision-trigger" data-accent="' + c + '" type="button" style="--project-accent:' + c + '">';
        html += '<span class="decision-n">' + num + '</span>';
        html += '<span class="decision-title">' + item.title + '</span>';
        html += '<span class="decision-icon"></span>';
        html += '</button>';
        var bodyHtml = item.body.split('\n\n').map(function(p) { return '<p class="decision-body">' + p + '</p>'; }).join('');
        html += '<div class="decision-body-wrap"><div class="decision-body-inner">' + bodyHtml + '</div></div>';
        html += '</div>';
      });
      html += '<div class="chart-caption" style="margin-top:16px;">Click any item to expand</div>';
      html += '</div>';
      return html;
    }

    /* ── Template 2.0 renderers ────────────────────────────
       Each returns a full <div class="case-block ..."> so it
       plugs into the existing section list cleanly. */
    function escHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    function buildContextHTML(s) {
      var lead = s.lead ? '<p class="ctx-lead">' + s.lead + '</p>' : '';
      var body = s.body ? s.body.split('\n\n').map(function(p) {
        return '<p class="ctx-body">' + p + '</p>';
      }).join('') : '';
      /* An optional image and headed second half, for a section that needs a
         beat in the middle rather than one block of prose and a closing shot. */
      var midImg = '';
      if (s.midVid) {
        // A real clip gets the lazy player (poster, pause, restart) rather than
        // a bare autoplaying <video>, so a long capture costs nothing until it
        // scrolls into view.
        midImg = '<div class="ctx-mid-media">' + buildPlayerHTML({
          vid: s.midVid,
          poster: s.midPoster, still: s.midStill,
          aspect: s.midAspect, alt: s.midAlt
        }, s.midCaption) + '</div>';
      }
      else if (s.midImg) midImg = '<img class="ctx-mid-img" src="' + s.midImg + '" alt="' + escHtml(s.midAlt || '') + '" loading="lazy">';
      var subhead = s.subhead ? '<h4 class="ctx-subhead">' + s.subhead + '</h4>' : '';
      var body2 = s.body2 ? s.body2.split('\n\n').map(function(p) {
        return '<p class="ctx-body">' + p + '</p>';
      }).join('') : '';
      var why = '';
      if (s.why) {
        why = '<div class="ctx-why">' +
                '<span class="ctx-why-lbl">Why it matters</span>' +
                '<p class="ctx-why-body">' + s.why + '</p>' +
              '</div>';
      }
      var img = '';
      if (s.img) img = '<img class="ctx-img" src="' + s.img + '" alt="' + escHtml(s.alt || s.t || 'context') + '" loading="lazy">';
      // Attribution for a licensed photo, not a decorative caption.
      if (s.img && s.imgCredit) {
        img += '<p class="ctx-credit">' + escHtml(s.imgCredit) + '</p>';
      }
      return '<div class="case-block case-context">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + body + midImg + subhead + body2 + why + img +
      '</div>';
    }

    /* Self-hosted video figure. Emits no src — the controller fills it in
       from data-src once the figure scrolls into view, so nothing is
       downloaded up front. The poster covers the gap. */
    function buildPlayerHTML(item, caption) {
      var ar     = item.aspect || '16 / 9';
      // With motion turned off a clip waits on its poster, so an item can name
      // a `still` that shows the point of it better than its first frame does.
      var frame = (item.still && matchMedia('(prefers-reduced-motion: reduce)').matches) ? item.still : item.poster;
      var poster = frame ? ' poster="' + frame + '"' : '';
      var narrow = item.narrow ? ' vfig--narrow' : '';
      var label  = escHtml(item.alt || item.label || 'Case study video');
      var cap    = caption ? '<figcaption class="vfig-cap">' + caption + '</figcaption>' : '';
      return '<figure class="vfig' + narrow + '" style="--vfig-ar:' + ar + ';">' +
        '<div class="vfig-stage">' +
          '<video class="vfig-video" muted loop playsinline preload="none" ' +
            'data-src="' + item.vid + '"' + poster + ' aria-label="' + label + '"></video>' +
          '<div class="vfig-ctrls">' +
            '<button type="button" class="vfig-btn" data-vact="toggle" aria-label="Pause video">' +
              '<svg class="vfig-ico-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>' +
              '<svg class="vfig-ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>' +
            '</button>' +
            '<button type="button" class="vfig-btn" data-vact="restart" aria-label="Restart video">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1.8L7.2 6 12 10.2V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' + cap +
      '</figure>';
    }

    function buildArtifactsHTML(s) {
      var lead = s.lead ? '<p class="art-lead">' + s.lead + '</p>' : '';
      var items = (s.items || []).map(function(item, i) {
        var num = (i + 1) < 10 ? '0' + (i + 1) : '' + (i + 1);
        var media = '';
        if (item.vid) {
          media = buildPlayerHTML(item, item.caption);
        } else if (item.img) {
          var containCls = item.contain ? ' contain' : '';
          media = '<div class="artifact-media' + containCls + '"><img src="' + item.img + '" alt="' + escHtml(item.label || 'artifact') + '" loading="lazy"></div>';
        }
        var bodyHtml = item.body ? item.body.split('\n\n').map(function(p) {
          return '<p class="artifact-body">' + p + '</p>';
        }).join('') : '';
        return '<div class="artifact-item">' +
          '<div class="artifact-head">' +
            '<span class="artifact-n">A / ' + num + '</span>' +
            (item.label ? '<span class="artifact-label">' + item.label + '</span>' : '') +
          '</div>' +
          bodyHtml +
          media +
          (item.caption && !item.vid ? '<p class="artifact-caption">' + item.caption + '</p>' : '') +
        '</div>';
      }).join('');
      return '<div class="case-block case-artifacts">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + items +
      '</div>';
    }

    function buildMomentsHTML(s) {
      var lead = s.lead ? '<p class="mom-lead">' + s.lead + '</p>' : '';
      // sideMedia: the asset sits in a column next to the decision so it can be
      // watched while the argument is read. The number rail moves inline to buy
      // that column its width. Each asset keeps its own aspect, so the column
      // runs at different heights instead of a repeating filmstrip.
      var side = !!s.sideMedia;
      var items = (s.items || []).map(function(item, i) {
        var num = (i + 1) < 10 ? '0' + (i + 1) : '' + (i + 1);
        var numTag = '<div class="moment-n">Moment - ' + num + '</div>';
        var bodyHtml = (item.body || '').split('\n\n').map(function(p) {
          return '<p class="moment-body">' + p + '</p>';
        }).join('');
        var afterBodyHtml = (item.afterBody || '').split('\n\n').map(function(p) {
          return '<p class="moment-body moment-body--after">' + p + '</p>';
        }).join('');
        // A real clip gets the lazy player (poster, pause, restart) and carries
        // its own aspect ratio, so a square phone recording is not cropped.
        var media = item.vid
          ? '<div class="moment-media moment-media--vid">' + buildPlayerHTML(item, item.caption) + '</div>'
          : buildMedia({ img: item.img, alt: item.alt || item.title }, 'moment-media');
        var cap = (item.caption && !item.vid) ? '<p class="moment-cap">' + item.caption + '</p>' : '';
        var itemSide = side && !item.wide;
        if (!itemSide) {
          return '<div class="moment-item' + (side ? ' moment-item--wide' : '') + '">' + numTag +
            '<div class="moment-body-col">' +
              (item.title ? '<h4 class="moment-title">' + item.title + '</h4>' : '') +
              (item.stance ? '<p class="moment-stance">' + item.stance + '</p>' : '') +
              bodyHtml + media + afterBodyHtml +
            '</div>' +
          '</div>';
        }
        var col = media
          ? '<div class="moment-media-col" style="--m-ar:' + (item.aspect || '4 / 3') + ';">' + media + cap + '</div>'
          : '';
        return '<div class="moment-item' + (col ? ' has-side' : '') + '">' +
          '<div class="moment-body-col">' + numTag +
            (item.title ? '<h4 class="moment-title">' + item.title + '</h4>' : '') +
            (item.stance ? '<p class="moment-stance">' + item.stance + '</p>' : '') +
            bodyHtml +
          '</div>' + col +
        '</div>';
      }).join('');
      return '<div class="case-block case-moments' + (side ? ' case-moments--side' : '') + '">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + items +
      '</div>';
    }

    /* Long-form Vimeo embed. Params trim the player to the basics:
       scrub bar, mute and fullscreen stay; title, byline, portrait,
       badge, picture-in-picture and speed are removed. muted=1 so the
       scroll-triggered autoplay is not blocked by the browser. */
    function buildVimeoHTML(v) {
      if (!v || !v.id) return '';
      var id  = encodeURIComponent(v.id);
      var src = 'https://player.vimeo.com/video/' + id +
        '?title=0&byline=0&portrait=0&badge=0&autopause=0&dnt=1' +
        '&playsinline=1&muted=1&controls=1&pip=0&speed=0';
      var poster = v.fallback ? ' style="--vfig-poster:url(' + v.fallback + ')"' : '';
      var cap = v.caption ? '<figcaption class="vfig-cap">' + v.caption + '</figcaption>' : '';
      return '<figure class="vfig-embed">' +
        '<div class="vimeo-stage"' + poster + '>' +
          '<iframe data-src="' + src + '" title="' + escHtml(v.title || 'Case study video') + '" ' +
            'allow="autoplay; fullscreen; encrypted-media" ' +
            'referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
          '<div class="vimeo-fallback">' +
            '<a href="https://vimeo.com/' + id + '" target="_blank" rel="noopener">Watch on Vimeo</a>' +
          '</div>' +
        '</div>' + cap +
      '</figure>';
    }

    function buildImpactHTML(s) {
      var lead = s.lead ? '<p class="imp-lead">' + s.lead + '</p>' : '';
      var metricsHtml = '';
      if (s.metrics && s.metrics.length) {
        metricsHtml = '<div class="impact-metrics">' +
          s.metrics.map(function(m) {
            return '<div class="impact-metric">' +
              '<span class="impact-metric-v">' + m.v + '</span>' +
              '<span class="impact-metric-lbl">' + m.label + '</span>' +
            '</div>';
          }).join('') +
        '</div>';
      }
      var mediaHtml = buildMedia(s, 'impact-media');
      var stmtHtml = '';
      if (s.statement) {
        var paras = s.statement.split('\n\n').map(function(p) { return '<p>' + p + '</p>'; }).join('');
        stmtHtml = '<div class="impact-statement">' + paras + '</div>';
      }
      return '<div class="case-block case-impact">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + metricsHtml + (s.sourceNote ? '<p class="impact-source">' + escHtml(s.sourceNote) + '</p>' : '') + buildVimeoHTML(s.vimeo) + mediaHtml + stmtHtml +
      '</div>';
    }

    function buildReflectionPromptsHTML(prompts) {
      if (!prompts || !prompts.length) return '';
      return '<div class="reflection-prompts">' +
        prompts.map(function(p) {
          return '<div class="reflection-prompt">' +
            '<span class="reflection-prompt-q">' + p.q + '</span>' +
            '<p class="reflection-prompt-a">' + p.a + '</p>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    /* Memoised: the probe canvas is only ever created once per page. */
    var webglOK = null;
    function hasWebGL() {
      if (webglOK === null) {
        try { webglOK = !!document.createElement('canvas').getContext('webgl'); }
        catch (e) { webglOK = false; }
      }
      return webglOK;
    }
    function buildMedia(item, wrapCls) {
      if (item.vid) return '<div class="' + wrapCls + '"><video data-reel muted loop playsinline' + (item.poster ? ' preload="none" poster="' + item.poster + '"' : ' preload="metadata"') +
        (item.alt ? ' aria-label="' + escHtml(item.alt) + '"' : '') + '><source src="' + item.vid + '" type="video/mp4"></video></div>';
      if (item.img) return '<div class="' + wrapCls + '"><img src="' + item.img + '" alt="' + escHtml(item.alt || item.label || '') + '" loading="lazy"></div>';
      return '';
    }

    function buildHeroHTML(hero) {
      if (!hero) return '';
      var caption = hero.caption ? '<div class="modal-hero-caption">' + hero.caption + '</div>' : '';
      /* Sticker hero — the <shiroi-sticker> web component instead of a flat cover.
         The element is written now and the module is imported after the modal
         paints (see the import beside the #mmeta relocation); until it upgrades,
         an unknown tag is simply an empty inline box, so nothing shifts. */
      if (hero.sticker) {
        var topo = hero.topo ? ' style="background-image:url(' + hero.topo + ')"' : '';
        return '<div class="modal-hero modal-hero--sticker"' + topo + '>' +
          '<shiroi-sticker src="' + hero.sticker + '"' +
            ' finish="' + (hero.finish || 'rare') + '"' +
            (hero.rotate ? ' rotate="' + hero.rotate + '"' : '') +
            (hero.secret === false ? '' : ' secret-finishes') +
            ' aria-label="' + escHtml(hero.alt || '') + '"></shiroi-sticker>' +
          caption +
        '</div>';
      }
      /* Chair hero — the <flatpack-chair> WebGL component. The still render is
         written now and swapped for the component after the modal paints, and
         only on desktop with WebGL (see the import beside the #mmeta
         relocation). Both occupy the same 16:9 box, so the swap shifts
         nothing; if it never happens the still is the hero. */
      if (hero.chair) {
        return '<div class="modal-hero modal-hero--chair">' +
          '<img class="hero-fallback" src="' + hero.img + '" alt="' + escHtml(hero.alt || '') + '" loading="eager">' +
          caption +
        '</div>';
      }
      /* Glitter hero — the viewer is a whole document, not a component, so it
         goes in an iframe and brings its own three.js. Nothing to swap in
         afterwards and nothing to import: the frame is the hero from the
         first paint. The viewer leaves wheel events alone, so the case study
         still scrolls normally when the pointer is over it. */
      if (hero.glitter) {
        return '<div class="modal-hero modal-hero--glitter">' +
          '<iframe src="/glitter-viewer/index.html?v=2"' +
            ' title="' + escHtml(hero.alt || 'Glitter 2K, 3D character') + '"' +
            ' loading="lazy"></iframe>' +
          caption +
        '</div>';
      }
      if (hero.vid) {
        var vidBadge = hero.badge ? '<div class="hero-concept-badge">' + escHtml(hero.badge) + '</div>' : '';
        return '<div class="modal-hero"><video autoplay muted loop playsinline><source src="' + hero.vid + '" type="video/mp4"></video>' + vidBadge + caption + '</div>';
      }
      if (hero.img) {
        var imgBadge = hero.badge ? '<div class="hero-concept-badge">' + escHtml(hero.badge) + '</div>' : '';
        return '<div class="modal-hero"><img src="' + hero.img + '" alt="' + escHtml(hero.alt || '') + '" loading="eager">' + imgBadge + caption + '</div>';
      }
      return '';
    }

    function buildTriadHTML(s) {
      var lead = s.lead ? '<p class="triad-lead ctx-lead">' + s.lead + '</p>' : '';
      /* Prose between the lead and the grid, for a triad whose setup needs more
         than one line without inflating the lead to display size. */
      var body = s.body ? s.body.split('\n\n').map(function(p) {
        return '<p class="ctx-body triad-body-copy">' + p + '</p>';
      }).join('') : '';
      var cells = (s.items || []).map(function(item, i) {
        var num = item.n || 'P / 0' + (i + 1);
        var media = buildMedia({ img: item.img, vid: item.vid, poster: item.poster, alt: item.alt || item.title }, 'triad-media');
        return '<div class="triad-cell">' + media +
          '<span class="triad-n">' + num + '</span>' +
          (item.title ? '<h4 class="triad-title">' + item.title + '</h4>' : '') +
          (item.body  ? '<p class="triad-body">' + item.body + '</p>' : '') +
          (item.credit ? '<p class="triad-credit">' + item.credit + '</p>' : '') +
        '</div>';
      }).join('');
      return '<div class="case-block case-triad">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + body +
        '<div class="triad-grid">' + cells + '</div>' +
      '</div>';
    }

    function buildShowcaseHTML(s) {
      var lead = s.lead ? '<p class="sc-lead ctx-lead">' + s.lead + '</p>' : '';
      var items = (s.items || []).map(function(item, i) {
        var reverse = (i % 2 === 1) ? ' reverse' : '';
        // A real video gets the lazy player (poster + pause/rewind) instead of a
        // bare <video>. It carries its own aspect ratio, so the 4:3 cell is
        // dropped — otherwise a square phone clip would get cropped top and bottom.
        var media = item.vid
          ? '<div class="sc-media sc-media--vid">' + buildPlayerHTML(item) + '</div>'
          : buildMedia(item, 'sc-media');
        var caption = item.caption ? item.caption.split('\n\n').map(function(p) {
          return '<p class="sc-caption">' + p + '</p>';
        }).join('') : '';
        return '<div class="sc-item' + reverse + '">' +
          media +
          '<div class="sc-text">' +
            (item.label ? '<span class="sc-label">' + item.label + '</span>' : '') +
            (item.title ? '<h4 class="sc-title">' + item.title + '</h4>' : '') +
            caption +
          '</div>' +
        '</div>';
      }).join('');
      return '<div class="case-block case-showcase">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead +
        '<div class="showcase-list">' + items + '</div>' +
      '</div>';
    }

    function buildDiagramHTML(s) {
      var lead = s.lead ? '<p class="dia-lead ctx-lead">' + s.lead + '</p>' : '';
      var layers = (s.layers || []).map(function(layer) {
        var chips = (layer.items || []).map(function(it) {
          return '<span class="diagram-chip">' + it + '</span>';
        }).join('');
        return '<div class="diagram-layer">' +
          '<span class="diagram-layer-lbl">' + (layer.title || '') + '</span>' +
          '<div class="diagram-layer-items">' + chips + '</div>' +
        '</div>';
      }).join('');
      var header = '<div class="diagram-header">' +
        '<span class="diagram-title-lbl">' + (s.diagramLabel || 'Framework') + '</span>' +
        (s.diagramSub ? '<span class="diagram-title-val">' + s.diagramSub + '</span>' : '') +
      '</div>';
      var cap = s.caption ? '<div class="diagram-caption">' + s.caption + '</div>' : '';
      return '<div class="case-block case-diagram">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead +
        '<div class="diagram-wrap">' + header +
          '<div class="diagram-layers">' + layers + '</div>' +
        '</div>' + cap +
      '</div>';
    }

    function buildPhotostripHTML(s) {
      var lead = s.lead ? '<p class="ps-lead ctx-lead">' + s.lead + '</p>' : '';
      var body = s.body ? s.body.split('\n\n').map(function(p) {
        return '<p class="case-body ps-body">' + p + '</p>';
      }).join('') : '';
      var cells = (s.items || []).map(function(item) {
        var media = '';
        var caption = item.caption ? '<div class="ps-caption">' + item.caption + '</div>' : '';
        if (item.vid) media = '<video data-reel muted loop playsinline preload="metadata"><source src="' + item.vid + '" type="video/mp4"></video>';
        else if (item.img) media = '<img src="' + item.img + '" alt="' + escHtml(item.caption || '') + '" loading="lazy">';
        return '<div class="ps-cell">' + media + caption + '</div>';
      }).join('');
      return '<div class="case-block case-photostrip">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead + body +
        '<div class="photostrip-grid">' + cells + '</div>' +
      '</div>';
    }

    function buildInsightsHTML(s) {
      var lead = s.lead ? '<p class="in-lead ctx-lead">' + s.lead + '</p>' : '';
      var cells = (s.items || []).map(function(item) {
        return '<div class="insight-cell">' +
          '<span class="insight-k">' + (item.k || '') + '</span>' +
          '<p class="insight-v">' + (item.v || '') + '</p>' +
        '</div>';
      }).join('');
      return '<div class="case-block case-insights">' +
        (s.n ? '<div class="case-num">' + s.n + '</div>' : '') +
        (s.t ? '<h3 class="case-title">' + s.t + '</h3>' : '') +
        lead +
        '<div class="insights-grid">' + cells + '</div>' +
      '</div>';
    }

    function buildDeployHTML(deploy, accent) {
      var colors = (accent || '').match(/#[0-9a-fA-F]{3,6}/g) || ['#ffffff'];
      var c = colors[colors.length - 1];
      var cols = deploy.columns || [];
      var rows = deploy.rows || [];
      var totals = deploy.totals;
      var caption = deploy.caption || '';
      var thead = '<thead><tr>' + cols.map(function(col) {
        return '<th class="' + (col.num ? 'num' : '') + '">' + col.label + '</th>';
      }).join('') + '</tr></thead>';
      var tbody = '<tbody>' + rows.map(function(r) {
        return '<tr>' + cols.map(function(col) {
          var v = r[col.key];
          if (col.day) return '<td class="deploy-day">' + v + '</td>';
          if (col.meta) return '<td class="deploy-meta">' + v + '</td>';
          if (col.method) return '<td class="deploy-method">' + v + '</td>';
          if (col.notes) return '<td class="deploy-notes">' + v + '</td>';
          if (col.num) {
            var cls = 'num';
            if (v === 0 || v === '0') cls += ' zero';
            else if (col.flag) cls += ' flag';
            return '<td class="' + cls + '">' + v + '</td>';
          }
          return '<td>' + v + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
      var tfoot = '';
      if (totals) {
        tfoot = '<tfoot><tr>' + cols.map(function(col) {
          var v = totals[col.key];
          if (v === undefined) return '<td></td>';
          if (col.num) return '<td class="num">' + v + '</td>';
          return '<td>' + v + '</td>';
        }).join('') + '</tr></tfoot>';
      }
      return '<div class="case-deploy" style="--deploy-accent:' + c + '">' +
        '<div class="case-deploy-scroll"><table>' + thead + tbody + tfoot + '</table></div>' +
        (caption ? '<div class="case-deploy-caption">' + caption + '</div>' : '') +
        '</div>';
    }

    /* Sections */
    var sections = d.sections || [];
    /* Build a compact TOC label from the section's title.
       Uses s.tocLabel override if present, otherwise s.t (or a fallback). */
    function tocLabelFor(s, i) {
      if (s.tocLabel) return s.tocLabel;
      if (s.t) {
        // Keep it short — first 3 words max
        var words = String(s.t).trim().split(/\s+/);
        return words.slice(0, 4).join(' ');
      }
      if (s.reflection) return 'Reflection';
      return 'Section ' + (i + 1);
    }
    function tocNumFor(s, i) {
      if (s.n) return s.n;
      return (i + 1) < 10 ? '0' + (i + 1) : '' + (i + 1);
    }

    var buildSectionHtml = function(s, i) {
      if (s.context)    return buildContextHTML(s);
      if (s.artifacts)  return buildArtifactsHTML(s);
      if (s.moments)    return buildMomentsHTML(s);
      if (s.impact)     return buildImpactHTML(s);
      if (s.triad)      return buildTriadHTML(s);
      if (s.showcase)   return buildShowcaseHTML(s);
      if (s.diagram)    return buildDiagramHTML(s);
      if (s.photostrip) return buildPhotostripHTML(s);
      if (s.insights)   return buildInsightsHTML(s);

      // Reflection — renders as a numbered section with italic body + optional prompts
      if (s.reflection) {
        var num = s.n || (i < 9 ? '0' + (i + 1) : '' + (i + 1));
        var paras = (s.body || '').split('\n\n').map(function(p) {
          return '<p class="case-body" style="margin-bottom:20px;font-style:italic;">' + p + '</p>';
        }).join('');
        return '<div class="case-block">' +
          '<div class="case-num">' + num + '</div>' +
          '<h3 class="case-title">REFLECTION</h3>' +
          paras +
          buildReflectionPromptsHTML(s.prompts) +
        '</div>';
      }
      return '<div class="case-block">' +
        '<div class="case-num">' + s.n + '</div>' +
        '<h3 class="case-title">' + s.t + '</h3>' +
        '<p class="case-body">' + s.b + '</p>' +
        (s.img ? '<img class="case-img' + (s.imgContain ? ' contain' : s.imgLight ? ' contain-light' : '') + '" src="' + s.img + '" alt="' + escHtml(s.alt || s.t) + '" loading="lazy"' + '>' : '') +
        (s.img && s.imgCaption ? '<div class="vfig-cap">' + s.imgCaption + '</div>' : '') +
        (s.imgs ? '<div class="case-imgs' + (s.imgsSquare ? ' square' : '') + '" style="--imgs-count:' + s.imgs.length + '">' + s.imgs.map(function(src){ return '<img src="' + src + '" alt="' + s.t + '" loading="lazy">'; }).join('') + '</div>' : '') +
        (s.chart ? buildChartHTML(s.chart, id, d.accent || '') : '') +
        (s.decisions ? buildDecisionsHTML(s.decisions, d.accent || '') : '') +
        (s.deploy ? buildDeployHTML(s.deploy, d.accent || '') : '') +
        '</div>';
    };

    // Hero cover slot — rendered once, above all sections
    var heroHtml = d.hero ? buildHeroHTML(d.hero) : '';

    // Wrap each section in a <section> with data-toc-* attrs for the sidebar scroll-spy
    var sectionsHtml = sections.map(function(s, i) {
      var inner = buildSectionHtml(s, i);
      // tocLabel:false folds this section into the previous TOC entry. The TOC is
      // built from [data-toc-label], so leaving the attribute off drops the row.
      // Scroll-spy ignores it too, which keeps the previous entry highlighted.
      if (s.tocLabel === false) {
        return '<section class="tocsec" id="tocsec-' + i + '">' + inner + '</section>';
      }
      var label = tocLabelFor(s, i);
      var num = tocNumFor(s, i);
      return '<section class="tocsec" id="tocsec-' + i + '" ' +
        'data-toc-label="' + escHtml(label) + '" data-toc-n="' + escHtml(num) + '">' +
        inner + '</section>';
    }).join('');

    sectionsHtml = heroHtml + sectionsHtml;

    // Close button at end of case study
    var accentEnd = (d.accent || '').match(/#[0-9a-fA-F]{3,6}/g) || ['#e8e4dc'];
    var btnAccent = accentEnd[accentEnd.length - 1];
    var backBtnHtml = '<div style="padding:36px 0 32px;"><button class="cs-back-btn" data-accent="' + btnAccent + '">← Back to Projects</button></div>';

    sectionsHtml += backBtnHtml;

    /* If a previous case study relocated #mmeta under its hero (inside msections),
       return it to its original home in .modal-head before we wipe msections — otherwise
       innerHTML would delete #mmeta and hero-less case studies would lose their meta strip. */
    var mmetaEl = document.getElementById('mmeta');
    var modalHead = document.querySelector('#modal .modal-head');
    if (mmetaEl && modalHead && mmetaEl.parentElement !== modalHead) {
      modalHead.appendChild(mmetaEl);
      mmetaEl.classList.remove('modal-meta--below-hero');
    }

    msections.innerHTML = sectionsHtml;
    Reel.scan(msections, modal);

    /* Move the meta strip to sit right under the hero cover (Template 2.5) */
    var heroEl = msections.querySelector('.modal-hero');
    if (mmetaEl && heroEl) {
      mmetaEl.classList.add('modal-meta--below-hero');
      heroEl.insertAdjacentElement('afterend', mmetaEl);
    } else if (mmetaEl) {
      mmetaEl.classList.remove('modal-meta--below-hero');
    }

    /* Sticker hero needs its custom element defined. Imported here rather than
       in <head> so the WebGL component only costs anything on the one project
       that uses it. The module self-registers and is a no-op on re-import, so
       reopening the modal is free. If it fails the tag stays inert and the
       hero is just the topo panel. */
    if (msections.querySelector('shiroi-sticker')) {
      import('../shiroi-sticker.js').catch(function (err) {
        console.warn('[shiroi-sticker] could not load', err);
      });
    }

    /* Chair hero — same deal, with two extra gates. Phones get the still and
       never fetch the module, and so does any desktop without WebGL, so the
       hero can't degrade into an error. The still and the component fill the
       same frame, so replacing one with the other costs no layout shift. */
    var chairHero = msections.querySelector('.modal-hero--chair');
    if (chairHero && window.matchMedia('(min-width: 768px)').matches && hasWebGL()) {
      import('../flatpack-chair.js').then(function () {
        var still = chairHero.querySelector('.hero-fallback');
        if (!still) return;
        var chair = document.createElement('flatpack-chair');
        chair.setAttribute('finish', 'cardboard');
        chair.setAttribute('aria-label', still.alt);
        still.replaceWith(chair);
      }).catch(function (err) {
        console.warn('[flatpack-chair] could not load', err);
      });
    }

    /* Glitter hero — nothing to swap in, the iframe is already the hero. This
       only wires the easter egg: five taps on the character opens clean.html,
       the same model with the effects switched off.

       /glitter-viewer is same-origin, so the counter is a listener added to
       the viewer's document at runtime. Nothing inside that folder is edited.
       A tap is a pointerup that moved less than 6px — otherwise every
       drag-to-rotate would count toward the five. */
    var glitterHero = msections.querySelector('.modal-hero--glitter');
    if (glitterHero) {
      var gvFrame = glitterHero.querySelector('iframe');
      var gvTaps = 0, gvTimer = null, gvX = 0, gvY = 0, gvEgg = null;

      var gvWatch = null;

      var closeEgg = function () {
        if (!gvEgg) return;
        var el = gvEgg;
        gvEgg = null;
        document.removeEventListener('keydown', onEggKey);
        if (gvWatch) { gvWatch.disconnect(); gvWatch = null; }
        el.classList.remove('in');
        /* Drop the iframe on the way out so the second viewer stops running. */
        window.setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 300);
      };

      var onEggKey = function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); closeEgg(); }
      };

      var openEgg = function () {
        if (gvEgg) return;
        gvEgg = document.createElement('div');
        gvEgg.className = 'gv-egg';
        gvEgg.innerHTML =
          '<div class="gv-egg-frame">' +
            '<div class="gv-egg-label">No effects</div>' +
            '<button type="button" class="gv-egg-close" aria-label="Close">Close &times;</button>' +
            '<iframe src="/glitter-viewer/clean.html?v=2" title="Glitter 2K, no effects" loading="lazy"></iframe>' +
          '</div>';
        document.body.appendChild(gvEgg);
        gvEgg.querySelector('.gv-egg-close').addEventListener('click', closeEgg);
        gvEgg.addEventListener('click', function (e) {
          if (e.target === gvEgg) closeEgg();
        });
        document.addEventListener('keydown', onEggKey);

        /* If the case study itself goes away underneath (back button, history),
           the overlay goes with it. Watching the class rather than hooking
           closeModal keeps this entirely additive. */
        var modalEl = document.getElementById('modal');
        if (modalEl && window.MutationObserver) {
          gvWatch = new MutationObserver(function () {
            if (!modalEl.classList.contains('open')) closeEgg();
          });
          gvWatch.observe(modalEl, { attributes: true, attributeFilter: ['class'] });
        }

        requestAnimationFrame(function () {
          if (gvEgg) gvEgg.classList.add('in');
        });
      };

      var armEgg = function (doc) {
        doc.addEventListener('pointerdown', function (e) {
          gvX = e.clientX; gvY = e.clientY;
        }, true);
        doc.addEventListener('pointerup', function (e) {
          if (Math.abs(e.clientX - gvX) > 6 || Math.abs(e.clientY - gvY) > 6) return;
          gvTaps++;
          window.clearTimeout(gvTimer);
          gvTimer = window.setTimeout(function () { gvTaps = 0; }, 1200);
          if (gvTaps >= 5) { gvTaps = 0; openEgg(); }
        }, true);
      };

      if (gvFrame) {
        gvFrame.addEventListener('load', function () {
          try { armEgg(gvFrame.contentDocument); }
          catch (err) { console.warn('[glitter-viewer] egg not armed', err); }
        });
      }
    }

    /* ── Template 2.5: sidebar TOC + scroll-spy ── */
    var tocList = document.getElementById('mtoc-list');
    var tocBackBtn = document.getElementById('mtoc-back');
    var tocSecs = msections.querySelectorAll('section.tocsec[data-toc-label]');
    if (tocList) {
      tocList.innerHTML = Array.prototype.map.call(tocSecs, function(sec) {
        return '<button type="button" class="toc-item glitch-cue" data-target="' + sec.id + '">' +
          '<span class="toc-item-n">' + (sec.getAttribute('data-toc-n') || '') + '</span>' +
          '<span class="toc-item-t">' + sec.getAttribute('data-toc-label') + '</span>' +
        '</button>';
      }).join('');
      /* The rows carry the page's tear: once on hover, and once more at the
         moment scroll-spy moves .active onto a different row. That second one
         is the point — the sidebar's job is to report where you are, and this
         marks the frame where the answer changed. The 1px rule underneath
         still draws itself in over 260ms and says the same thing more slowly,
         which is the part that survives reduced motion. */
      buildGlitch(tocList);
      tocList.querySelectorAll('.toc-item').forEach(function(btn) {
        btn.addEventListener('click', function() {
          var el = document.getElementById(btn.getAttribute('data-target'));
          openToc(false);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      // Mark the first item active by default
      var first = tocList.querySelector('.toc-item');
      if (first) first.classList.add('active');
    }
    tocNow.firstChild.textContent = 'Contents';
    if (tocBackBtn) {
      // Rebind (safe against duplicate listeners since the node is stable in DOM)
      tocBackBtn.onclick = function() { closeModal(); };
    }

    // Scroll-spy — highlight the TOC entry matching the section currently in view
    if (modal._tocObs) { modal._tocObs.disconnect(); modal._tocObs = null; }
    scheduleModal(function() {
      if (!tocSecs.length || !tocList) return;
      var tocItems = tocList.querySelectorAll('.toc-item');
      modal._tocObs = observeModal(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            tocItems.forEach(function(b) {
              var here = b.getAttribute('data-target') === id;
              b.classList.toggle('active', here);
              if (here) tocNow.firstChild.textContent = entry.target.getAttribute('data-toc-label');
            });
          }
        });
      }, { root: modal, threshold: 0, rootMargin: '-30% 0px -60% 0px' });
      tocSecs.forEach(function(sec) { modal._tocObs.observe(sec); });
    }, 60);

    var backBtn = document.querySelector('.cs-back-btn');
    if (backBtn) {
      var btnAcc = backBtn.getAttribute('data-accent') || '#e8e4dc';
      backBtn.addEventListener('mouseenter', function() {
        backBtn.style.borderColor = btnAcc;
        backBtn.style.color = 'var(--text)';
      });
      backBtn.addEventListener('mouseleave', function() {
        backBtn.style.borderColor = '';
        backBtn.style.color = '';
      });
      backBtn.addEventListener('click', function() {
        closeModal();
      });
    }

    modal._cleanups = [];

    // Decision accordion — one open at a time, first open by default
    msections.querySelectorAll('.case-decisions').forEach(function(container) {
      var items = container.querySelectorAll('.decision-item');

      function openItem(item) {
        var accent = item.querySelector('.decision-trigger').getAttribute('data-accent');
        item.classList.add('open');
        item.querySelector('.decision-title').style.color = accent;
        item.querySelector('.decision-n').style.color = accent;
        container.classList.add('decisions-active');
      }

      function closeItem(item) {
        item.classList.remove('open');
        item.querySelector('.decision-title').style.color = '';
        item.querySelector('.decision-n').style.color = '';
      }

      // All closed by default

      items.forEach(function(item) {
        item.querySelector('.decision-trigger').addEventListener('click', function() {
          var isOpen = item.classList.contains('open');
          // Close all
          items.forEach(function(i) { closeItem(i); });
          container.classList.remove('decisions-active');
          // Toggle: if it was closed, open it; if it was open, leave closed
          if (!isOpen) openItem(item);
        });
      });
    });

    /* One history entry covers the whole case-study state, so Back always
       returns to the grid, whether the viewer opened one project or moved
       between several without closing. */
    if (!modalHistoryRestore) {
      var caseState = Object.assign({}, history.state, {
        portfolio: { view: 'caseStudy', id: id, position: modalReturnPosition }
      });
      if (wasOpen) {
        history.replaceState(caseState, '', projectPath(id));
        modalHistoryOpen = true;
      } else {
        history.pushState(caseState, '', projectPath(id));
        modalHistoryOpen = true;
      }
    } else {
      modalHistoryOpen = true;
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    modal.scrollTop = 0;

    /* ── Case-study entry polish ──
       Hero + meta strip animate via CSS keyframes (see .modal-hero / .modal-meta--below-hero). */

    /* ── Case-study scroll reveals ──
       Content settles in as it enters the panel's viewport.

       An earlier version of this hid whole <section>s and had to be pulled:
       the lazy loaders that live inside them (video figures, Figma embeds,
       WebGL heroes) fought with it and content could end up stranded
       invisible. This one is deliberately narrower on all three counts:

         · only leaf-ish content is tagged, never a <section> and never a
           wrapper that owns an iframe, a canvas or a custom element
         · offsets stay at 10-12px, small enough that nothing another
           IntersectionObserver is measuring moves far enough to change
           what that observer sees
         · a failsafe timer force-reveals anything still hidden, so a
           dropped observer callback can never cost the reader content

       Tagging is per section, so each section arrives as one gesture
       rather than one cascade running the length of the page. */
    function attachCaseReveals() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      var TEXT_SEL = '.case-num, .case-title, .case-body, .ctx-lead, .ctx-body, .ctx-why,' +
        '.ctx-subhead, .art-lead, .mom-lead, .imp-lead, .in-lead, .impact-statement,' +
        '.artifact-item, .moment-item, .diagram-layer, .reflection-prompt';
      var MEDIA_SEL = '.ps-cell, .triad-cell, .insight-cell, .impact-metric,' +
        '.case-imgs img, .ctx-img, .ctx-mid-img, .case-img, .artifact-media, .impact-media';
      /* Repeated sibling cells — a research triad, a photo grid, a strip of
         clips. These sit side by side, so they all cross the fold at once
         and the stagger is the only thing separating them; they are read
         one at a time rather than taken in at a glance, and want a slower
         hand-off than body copy. Counted on their own so the section
         heading above them doesn't push the first cell late.

         Only genuinely multi-column containers are listed. .artifact-item
         and .moment-item are vertical stacks, where each row already
         arrives at its own scroll position — adding a queue delay on top
         of that would just make the lower ones feel late. */
      var GRID_SEL = '.triad-cell, .ps-cell, .insight-cell, .impact-metric';
      /* Left alone on purpose. The hero and meta strip have their own entry
         keyframes; .vfig, the charts and the embeds each run their own
         observer and are the pieces the first attempt broke. */
      var SKIP = '.modal-hero, .modal-meta--below-hero, .vfig, .case-chart';
      /* Two block types get a composed entry of their own instead of the
         generic rise, because the generic rise is invisible on them: a
         flow row is too large for 10px to register, and a decisions list
         is a stack of 1px rules where vertical motion barely exists.
         Both are tagged first so the generic pass skips their insides. */
      var CUSTOM = [
        { sel: '.sc-item',       cls: 'cs-rv-flow', step: 0  },
        { sel: '.decision-item', cls: 'cs-rv-dec',  step: 70 }
      ];

      var tagged = [];
      msections.querySelectorAll('section.tocsec').forEach(function(sec) {
        CUSTOM.forEach(function(kind) {
          var j = 0;
          sec.querySelectorAll(kind.sel).forEach(function(el) {
            if (el.closest(SKIP)) return;
            el.classList.add(kind.cls);
            /* Flow rows sit ~96px apart, so each is already its own event
               and a queue delay would only make the lower ones feel late.
               Decision rows are adjacent and want the cascade — capped at
               6 so a long list finishes assembling inside half a second. */
            if (kind.step) el.style.setProperty('--cs-rv-d', (Math.min(j, 6) * kind.step) + 'ms');
            j++;
            tagged.push(el);
          });
        });

        var i = 0, g = 0;
        sec.querySelectorAll(TEXT_SEL + ', ' + MEDIA_SEL).forEach(function(el) {
          if (el.closest(SKIP)) return;
          /* A tagged ancestor already brings this element in with it —
             animating it again would double both offset and delay. */
          if (el.parentElement && el.parentElement.closest('.cs-rv, .cs-rv-flow, .cs-rv-dec')) return;
          el.classList.add('cs-rv');
          if (el.matches(MEDIA_SEL)) el.classList.add('cs-rv--media');
          if (el.matches(GRID_SEL)) {
            /* 120ms apart and capped at 5, so a three-cell research block
               hands off over 240ms and even a six-up grid finishes inside
               600ms. Slow enough to see each cell take its place, short
               enough that the last one isn't still waiting when the reader
               has already got there. */
            el.style.setProperty('--cs-rv-d', (Math.min(g, 5) * 120) + 'ms');
            g++;
          } else {
            /* Prose is taken in as a block, so it keeps the quick 40ms
               hand-off and stops counting at 4. */
            el.style.setProperty('--cs-rv-d', (Math.min(i, 4) * 40) + 'ms');
            i++;
          }
          tagged.push(el);
        });
      });
      if (!tagged.length) return;

      var pending = tagged.slice();
      function reveal(el) {
        el.classList.add('in');
        var at = pending.indexOf(el);
        if (at !== -1) pending.splice(at, 1);
      }
      if (!('IntersectionObserver' in window)) { tagged.forEach(reveal); return; }

      var obs = observeModal(function(entries) {
        entries.forEach(function(entry) {
          if (!entry.isIntersecting) return;
          reveal(entry.target);
          obs.unobserve(entry.target);
        });
        /* Pre-roll. The bottom edge is pushed a quarter-viewport PAST the
           fold so a block starts arriving while it is still below the
           screen and has settled by the time the reader reaches it.
           Triggering on entry instead made content resolve under the
           reader's eye, which reads as a slow page rather than motion. */
      }, { root: modal, threshold: 0, rootMargin: '0px 0px 25% 0px' });
      tagged.forEach(function(el) { obs.observe(el); });

      /* Backstop, not choreography. A plain "reveal everything after N
         seconds" would punish anyone who sits on the hero for a moment, so
         this checks for the actual failure instead: if something the reader
         can already see is still hidden, the observer isn't doing its job —
         drop it and show the whole page rather than strand content.
         Zero-height nodes are ignored; a block hidden at this breakpoint
         isn't evidence of anything. */
      scheduleModal(function() {
        var stranded = pending.some(function(el) {
          var r = el.getBoundingClientRect();
          return r.height > 0 && r.top < modal.clientHeight;
        });
        if (!stranded) return;
        obs.disconnect();
        tagged.forEach(reveal);
      }, 4000);
    }
    scheduleModal(attachCaseReveals, 80);

    /* Animate charts — trigger when chart scrolls into view inside modal */
    function runChartAnim(chartEl) {
      if (chartEl._chartDone) return;
      chartEl._chartDone = true;
      void chartEl.offsetWidth;
      chartEl.classList.add('scanning');
      var bars = chartEl.querySelectorAll('.chart-bar');
      var vals = chartEl.querySelectorAll('.chart-val');
      bars.forEach(function(bar, i) {
        scheduleModal(function() {
          var valEl = vals[i];
          var finalVal = valEl ? valEl.getAttribute('data-val') : '';
          var isPercent = finalVal.indexOf('%') !== -1;
          var target = parseInt(finalVal) || 0;
          var duration = 2000;
          var startTs = null;
          void bar.getBoundingClientRect(); /* force layout right before transition */
          bar.style.width = bar.getAttribute('data-pct') + '%';
          function countUp(ts) {
            if (!startTs) startTs = ts;
            var t = Math.min((ts - startTs) / duration, 1);
            var ease = 1 - Math.pow(1 - t, 3);
            var current = Math.round(ease * target);
            if (valEl) valEl.textContent = isPercent ? current + '%' : String(current);
            if (t < 1) requestAnimationFrame(countUp);
            else if (valEl) valEl.textContent = finalVal;
          }
          requestAnimationFrame(countUp);
        }, 180 + i * 200);
      });
    }
    scheduleModal(function() {
      var charts = msections.querySelectorAll('[data-chart]');
      if (!charts.length) return;
      var chartObs = observeModal(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            runChartAnim(entry.target);
            chartObs.unobserve(entry.target);
          }
        });
      }, { root: modal, threshold: 0.25 });
      charts.forEach(function(c) { chartObs.observe(c); });
    }, 100);

    /* Self-hosted case-study video.
       Fetch the file only when the figure enters view, autoplay it there,
       and pause it on the way out — browsers cap how many videos may play
       at once, so leaving offscreen ones running breaks later playback.
       A manual pause is remembered and survives scrolling. */
    scheduleModal(function() {
      var figs = msections.querySelectorAll('.vfig');
      if (!figs.length) return;
      var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      figs.forEach(function(fig) {
        var video = fig.querySelector('.vfig-video');
        if (!video) return;
        var toggleBtn = fig.querySelector('[data-vact="toggle"]');
        var userPaused = reduceMotion;

        function markPaused(paused) {
          fig.classList.toggle('is-paused', paused);
          if (toggleBtn) toggleBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
        }
        function loadSrc() {
          var src = video.getAttribute('data-src');
          if (!src || video._stand) return;
          /* preload="none" keeps the file off the wire until it is wanted,
             but it also means nothing fetches on its own once src is set.
             Flipping to auto here is what actually starts the download, so
             loadeddata below has something to wait for. */
          video.preload = 'auto';
          video.src = src;
          video.removeAttribute('data-src');
        }
        function start() {
          Reel.play(video).then(function() { if (Reel.refused) fig.classList.add('is-picture'); });
        }
        function play() {
          loadSrc();
          markPaused(false);
          /* Don't call play() before a frame exists. Doing so clears the
             element's show-poster flag, so the poster is dropped while
             there is still nothing to draw and the stage falls back to its
             own flat background — which reads as the video blanking out
             for a second or two rather than loading. Waiting for
             loadeddata keeps the poster up until there is a real frame to
             replace it with. If the file never arrives the poster simply
             stays, which is the right failure too. */
          /* A phone never gets there: it fetches nothing until it is told to
             play. Reel.play keeps the poster up behind the video instead. */
          if (isTouchDevice || Reel.refused || video.readyState >= 2) { start(); return; }
          video.addEventListener('loadeddata', function onData() {
            video.removeEventListener('loadeddata', onData);
            if (!userPaused) start();
          });
        }

        if (reduceMotion) markPaused(true);

        fig.addEventListener('click', function(e) {
          var btn = e.target.closest ? e.target.closest('[data-vact]') : null;
          if (!btn) return;
          if (btn.getAttribute('data-vact') === 'restart') {
            loadSrc();
            video.currentTime = 0;
            userPaused = false;
            play();
          } else if (video.paused) {
            userPaused = false;
            play();
          } else {
            userPaused = true;
            video.pause();
            markPaused(true);
          }
        });

        /* Starting the fetch at the same moment the figure arrives is why the
           poster used to sit there: these files run 1-3 MB, so the download
           is the wait, and the player is doing the right thing by holding the
           poster until a frame exists. The fix is to start earlier, not to
           drop the poster sooner.
           This observer only loads — it never plays — and it stops watching
           after it fires, so the pause-offscreen behaviour below is untouched.
           One screen of margin is deliberate: wide enough that the file is
           usually decoded by the time the figure is reached, tight enough
           that a case study doesn't pull every clip at once. */
        var warmObs = observeModal(function(entries) {
          entries.forEach(function(entry) {
            if (!entry.isIntersecting) return;
            loadSrc();
            warmObs.unobserve(entry.target);
          });
        }, { root: modal, rootMargin: '900px 0px' });
        warmObs.observe(fig);

        var vidObs = observeModal(function(entries) {
          entries.forEach(function(entry) {
            if (entry.isIntersecting) {
              loadSrc();
              if (!userPaused) play();
            } else if (!video.paused) {
              video.pause();
            }
          });
        }, { root: modal, threshold: 0.25 });
        vidObs.observe(fig);
      });
    }, 150);

    /* Long-form Vimeo embed.
       The iframe is fetched as soon as the case study opens so the player
       is warm by the time it is reached, but playback only starts once the
       figure is actually on screen, and always muted. A manual pause is
       remembered so scrolling past does not restart the video. If the
       player never reports ready, the poster is left showing instead. */
    scheduleModal(function() {
      var embeds = msections.querySelectorAll('.vfig-embed');
      if (!embeds.length) return;
      var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var ORIGIN = 'https://player.vimeo.com';

      embeds.forEach(function(fig) {
        var iframe = fig.querySelector('iframe');
        if (!iframe) return;
        /* idle → never started - rolling → playing - parked → we paused it
           on scroll-out - held → the viewer paused it, so leave it alone.
           State is set before every postMessage, so an echoed pause event
           is recognised as ours instead of being read as viewer intent. */
        var state = reduceMotion ? 'held' : 'idle';
        var ready = false, pendingPlay = false, failTimer;

        function post(method, value) {
          if (!iframe.contentWindow) return;
          var msg = { method: method };
          if (value !== undefined) msg.value = value;
          iframe.contentWindow.postMessage(JSON.stringify(msg), ORIGIN);
        }

        function onMsg(e) {
          // Drop the listener once this modal's iframe is gone
          if (!document.contains(iframe)) { window.removeEventListener('message', onMsg); return; }
          if (e.origin !== ORIGIN || e.source !== iframe.contentWindow) return;
          var data;
          try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; }
          catch (err) { return; }
          if (!data) return;
          if (data.event === 'ready') {
            ready = true;
            clearTimeout(failTimer);
            post('addEventListener', 'play');
            post('addEventListener', 'pause');
            if (pendingPlay && state !== 'held') { state = 'rolling'; post('play'); }
            pendingPlay = false;
          } else if (data.event === 'play') {
            state = 'rolling';
          } else if (data.event === 'pause') {
            // Ours already moved to 'parked'; anything else is the viewer
            if (state === 'rolling') state = 'held';
          }
        }
        window.addEventListener('message', onMsg);
        modal._cleanups.push(function() { window.removeEventListener('message', onMsg); });

        var obs = observeModal(function(entries) {
          entries.forEach(function(entry) {
            if (entry.isIntersecting) {
              if (state !== 'idle' && state !== 'parked') return;
              if (ready) { state = 'rolling'; post('play'); } else pendingPlay = true;
            } else {
              pendingPlay = false;
              if (ready && state === 'rolling') { state = 'parked'; post('pause'); }
            }
          });
        }, { root: modal, threshold: 0.4 });
        obs.observe(fig);

        // Warm the player immediately; fall back to the poster if it never loads
        var src = iframe.getAttribute('data-src');
        if (src) { iframe.src = src; iframe.removeAttribute('data-src'); }
        failTimer = scheduleModal(function() {
          if (!ready) fig.classList.add('is-failed');
        }, 8000);
      });
    }, 120);

  });
});

/* Put the address back on the homepage once nothing is open. Closing used to
   leave this entirely to the Back traversal below, so whenever that traversal
   did not land the bar kept naming a case study that was no longer on screen. */
function normalizeClosedUrl() {
  if (modal.classList.contains('open')) return;
  if (!urlRoutingEnabled || location.pathname === '/') return;
  history.replaceState({ portfolio: { view: 'projects', position: modalReturnPosition } }, '', '/');
}

var modalBackTimer = null;

/* The contents, on small screens, drop down from the bar. */
var toc = document.getElementById('mtoc'), tocNow = document.getElementById('mtoc-now');
function openToc(yes) { toc.classList.toggle('is-open', yes); tocNow.setAttribute('aria-expanded', yes); }
tocNow.addEventListener('click', function() { openToc(!toc.classList.contains('is-open')); });
modal.addEventListener('click', function(e) { if (!toc.contains(e.target)) openToc(false); });

function closeModal(fromHistory) {
  if (!modal.classList.contains('open')) return;
  openToc(false);
  var entry = history.state && history.state.portfolio;
  var rewind = !fromHistory && modalHistoryOpen && entry && entry.view === 'caseStudy';
  modalHistoryOpen = false;
  modalRevision++;
  disposeCaseStudy();
  modal.classList.remove('open');
  document.body.style.overflow = '';
  modal.style.removeProperty('--project-accent');
  restoreProjectPosition();
  // Close immediately. History is bookkeeping, not the trigger for dismissal.
  // The guard prevents a double click / repeated Escape from traversing twice.
  if (rewind) {
    modalBackPending = true;
    clearTimeout(modalBackTimer);
    /* modalBackPending blocks card clicks (see the .pcard handler) so a double
       click or a held Escape cannot traverse twice. It is cleared by popstate —
       but a programmatic back does not always produce one. A p5 sketch frame
       adds entries of its own, and some browsers drop the call when it is made
       from inside a click. When that happened the guard stayed latched for the
       rest of the visit and swallowed every later project click, with the
       address still reading the project that had just been closed. */
    modalBackTimer = setTimeout(function() {
      modalBackTimer = null;
      if (!modalBackPending) return;
      modalBackPending = false;
      normalizeClosedUrl();
    }, 400);
    history.back();
  } else if (!fromHistory) {
    normalizeClosedUrl();
  }
}

document.getElementById('mclose').addEventListener('click', function() { closeModal(); });
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeModal();
});
window.addEventListener('popstate', function(event) {
  var entry = event.state && event.state.portfolio;
  var wasPending = modalBackPending;
  clearTimeout(modalBackTimer);
  modalBackTimer = null;
  modalBackPending = false;
  if (entry && entry.position) modalReturnPosition = entry.position;
  if (entry && entry.view === 'caseStudy' && !wasPending) {
    // Forward restores the case study without pushing another history entry.
    var card = document.querySelector('.pcard[data-project="' + entry.id + '"]');
    if (card && PROJECTS[entry.id]) {
      modalHistoryRestore = true;
      try { card.click(); } finally { modalHistoryRestore = false; }
      return;
    }
  }
  closeModal(true);
  if (wasPending || (entry && entry.view === 'projects')) restoreProjectPosition();
});

/* ═══════════════════════════════
   PROJECT URLS
   An open case study shows its own address: /nibble, /pantri, /herway. It is
   written on the way in and cleared on the way out, so the bar always agrees
   with what is on screen — but it is never read back to decide what to open.
   Deliberately one path segment deep. At /work/nibble the browser would
   resolve every relative asset path against /work/, so images and videos
   would 404. At /nibble the base stays the site root and they keep working.

   Opening index.html straight off the disk gives the document an opaque
   origin, and pushState rejects a URL argument there. So addresses are only
   rewritten when the page is actually served. Off a file:// path the history
   entries still work, they just leave the address alone.
═══════════════════════════════ */
var urlRoutingEnabled = location.protocol === 'http:' || location.protocol === 'https:';

/* One case study is filed under the working name it was built with. That reads
   as noise in an address bar, so its link uses the name the work is actually
   presented under. */
var PROJECT_SLUGS = { pixelgame: 'callisto' };

/* An empty string tells pushState to keep the current address. */
function projectPath(id) { return urlRoutingEnabled ? '/' + (PROJECT_SLUGS[id] || id) : ''; }
function homePath() { return urlRoutingEnabled ? '/' : ''; }

/* A project address is only ever written while someone is browsing; it is never
   read back. Arriving on /nibble — a refresh, a bookmark, a return visit —
   starts at the grid, so nobody is dropped back into a case study they had
   already left. The address is rewritten to the homepage straight away, which
   also keeps it from disagreeing with a closed panel. */
function resetProjectUrl() {
  if (!urlRoutingEnabled) return;
  if (location.pathname !== '/') history.replaceState(null, '', '/');
}
