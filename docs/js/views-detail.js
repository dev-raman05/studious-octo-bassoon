/* Puzzle Dojo — Puzzle Detail & Interactive Training View */
(function (global) {
  'use strict';
  var PD = global.PD;
  PD.views = PD.views || {};

  PD.views.detail = function (main, id) {
    var list = global.PD_INDEX || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { idx = i; break; }
    }
    var p = idx >= 0 ? list[idx] : null;
    if (!p) {
      main.innerHTML = '<div class="card"><h2>Puzzle not found</h2><p class="muted">No puzzle with id <code>' + PD.esc(id) + '</code>.</p><a class="btn btn-primary" href="#/puzzles">Browse Puzzles</a></div>';
      return;
    }

    PD.store.setLastPuzzle(p.id);
    var prevP = idx > 0 ? list[idx - 1] : null;
    var nextP = idx < list.length - 1 ? list[idx + 1] : null;

    var timerSec = 0;
    var timerRunning = true;
    var timerHandle = null;
    var simCleanup = null;
    var keyHandler = null;
    var alive = true;

    main.innerHTML = '<div class="card">Loading puzzle <strong>' + PD.esc(p.title) + '</strong>...</div>';

    PD.loadContent(p.id, function (err, content) {
      if (!alive) return;
      if (err || !content) {
        main.innerHTML = '<div class="card"><h2>Failed to load puzzle content</h2><p class="muted">' + PD.esc(err ? err.message : 'Unknown error') + '</p><a class="btn" href="#/puzzles">Back to Library</a></div>';
        return;
      }
      renderDetail(content);
    });

    function renderDetail(c) {
      var hints = c.hints || [];
      var steps = c.steps || [];
      var revealedHints = 0;
      var revealedSteps = 0;
      var insightShown = false;
      var answerShown = false;

      var solved = PD.store.isSolved(p.id);
      var bookmarked = PD.store.isBookmarked(p.id);
      var conf = PD.store.getConfidence(p.id);

      var badgesHtml =
        (p.categories || []).map(function (cat) { return '<a class="badge" href="' + PD.router.url('/puzzles', { cat: cat }) + '">' + PD.esc(cat) + '</a>'; }).join('') +
        (p.difficulty ? '<span class="badge badge-' + PD.esc(p.difficulty) + '">' + PD.esc(p.difficulty) + '</span>' : '') +
        (p.mostAsked ? '<span class="badge badge-top">Most Asked #' + p.mostAsked + '</span>' : '') +
        (p.sim ? '<span class="badge badge-sim">⚡ Simulator</span>' : '') +
        (p.source === 'classic' ? '<span class="badge">Classic Interview</span>' : '<span class="badge">GeeksforGeeks</span>');

      var compHtml = (p.companies && p.companies.length)
        ? '<div class="badges" style="margin-top:8px"><span class="muted" style="font-size:0.82rem">Asked at:</span> ' +
          p.companies.map(function (co) {
            return '<a class="badge" href="' + PD.router.url('/puzzles', { company: co }) + '">' + PD.esc(co) + '</a>';
          }).join('') + '</div>'
        : '';

      var techHtml = (p.techniques || []).map(function (t) {
        return '<a class="chip" href="#/learn/' + encodeURIComponent(t) + '">' + PD.esc(t) + '</a>';
      }).join('');

      // Related puzzles by shared techniques
      var related = list.filter(function (o) {
        if (o.id === p.id) return false;
        return (o.techniques || []).some(function (t) { return (p.techniques || []).indexOf(t) !== -1; });
      }).slice(0, 3);

      main.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">' +
          '<a class="btn btn-sm btn-ghost" href="#/puzzles">← All Puzzles</a>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
            (prevP ? '<a class="btn btn-sm btn-ghost" href="#/p/' + encodeURIComponent(prevP.id) + '" title="Shortcut: K">← Prev</a>' : '') +
            (nextP ? '<a class="btn btn-sm btn-ghost" href="#/p/' + encodeURIComponent(nextP.id) + '" title="Shortcut: J">Next →</a>' : '') +
          '</div>' +
        '</div>' +

        '<div class="card reveal" style="margin-bottom:18px">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap">' +
            '<div style="flex:1;min-width:240px">' +
              '<div class="badges" style="margin-bottom:8px">' + badgesHtml + '</div>' +
              '<h1 class="grad-title" style="font-size:clamp(1.45rem,2.6vw,2rem);margin-bottom:6px">' + PD.esc(p.title) + '</h1>' +
              compHtml +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
              '<div class="stat-box" style="padding:8px 12px;display:flex;align-items:center;gap:8px">' +
                '<span title="Think-first timer">⏱ <strong id="think-clock">00:00</strong></span>' +
                '<button type="button" id="timer-toggle" class="btn btn-sm btn-ghost">Pause</button>' +
              '</div>' +
              '<button type="button" id="btn-bookmark" class="btn btn-sm">' + (bookmarked ? '🔖 Saved' : '🔖 Bookmark') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="detail-layout">' +
          '<div>' +
            '<section class="card reveal">' +
              '<h2 style="margin-top:0;font-size:1.15rem">Problem Statement</h2>' +
              '<div id="problem-body" class="prose">' + (c.problemHtml || '<p>' + PD.esc(p.summary) + '</p>') + '</div>' +
              '<div class="chips-scroll" style="margin-top:14px;margin-bottom:0">' + techHtml + '</div>' +
            '</section>' +

            (p.sim && PD.sims.get(p.sim)
              ? '<section id="sim-panel" class="sim reveal"><div class="sim-header"><h3>⚡ ' + PD.esc(PD.sims.get(p.sim).title) + '</h3><span class="badge badge-sim">Interactive Lab</span></div><p class="muted" style="margin-top:0;font-size:0.88rem">' + PD.esc(PD.sims.get(p.sim).description) + '</p><div id="sim-mount"></div></section>'
              : '') +

            (c.solutionHtml
              ? '<details class="collapsible"><summary>📜 Original Solution — GeeksforGeeks</summary>' +
                  '<div class="prose" id="orig-sol" style="margin-top:12px">' + c.solutionHtml + '</div>' +
                  (p.url ? '<p class="muted" style="font-size:0.82rem;margin-bottom:0">Source: <a href="' + PD.esc(p.url) + '" target="_blank" rel="noopener">' + PD.esc(p.url) + '</a></p>' : '') +
                '</details>'
              : '') +
          '</div>' +

          '<aside>' +
            '<section class="card reveal">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
                '<h2 style="margin:0;font-size:1.12rem">Guided Dojo</h2>' +
                '<span class="muted" style="font-size:0.76rem"><span class="kbd">H</span> Hint · <span class="kbd">N</span> Step</span>' +
              '</div>' +

              '<div style="margin-top:12px">' +
                '<button type="button" id="btn-hint" class="btn btn-sm"' + (hints.length ? '' : ' disabled') + '>💡 Reveal Hint (0/' + hints.length + ')</button> ' +
                '<button type="button" id="btn-insight" class="btn btn-sm">🔑 Key Insight</button>' +
                '<div id="hints-list"></div>' +
                '<div id="insight-slot"></div>' +
              '</div>' +

              '<hr style="border:none;border-top:1px solid var(--border);margin:16px 0">' +

              '<div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
                  '<strong>Step-by-Step Walkthrough</strong>' +
                  '<button type="button" id="btn-step" class="btn btn-primary btn-sm"' + (steps.length ? '' : ' disabled') + '>Next Step (0/' + steps.length + ')</button>' +
                '</div>' +
                '<div id="steps-list"></div>' +
              '</div>' +

              '<div style="margin-top:14px">' +
                '<button type="button" id="btn-answer" class="btn btn-good btn-sm" style="width:100%">🎯 Reveal Final Answer</button>' +
                '<div id="answer-slot"></div>' +
              '</div>' +

              (c.interviewTip
                ? '<div class="insight-box" style="margin-top:14px"><strong>🎙 Interview Tip</strong><div style="margin-top:4px;font-size:0.9rem">' + c.interviewTip + '</div></div>'
                : '') +

              (c.followUps && c.followUps.length
                ? '<div style="margin-top:14px"><strong style="font-size:0.9rem">Likely Follow-Up Questions</strong><ul style="margin:6px 0 0;padding-left:18px;font-size:0.88rem">' +
                  c.followUps.map(function (f) { return '<li>' + f + '</li>'; }).join('') +
                  '</ul></div>'
                : '') +

              '<hr style="border:none;border-top:1px solid var(--border);margin:16px 0">' +

              '<div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
                  '<strong style="font-size:0.92rem">Track Mastery &amp; Spaced Review</strong>' +
                  '<button type="button" id="btn-solved" class="btn btn-sm ' + (solved ? 'btn-good' : 'btn-primary') + '">' + (solved ? '✓ Solved' : 'Mark Solved') + '</button>' +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                  '<button type="button" class="btn btn-sm btn-bad" data-conf="1">' + (conf === 1 ? '✓ ' : '') + 'Hard (1d)</button>' +
                  '<button type="button" class="btn btn-sm btn-warn" data-conf="2">' + (conf === 2 ? '✓ ' : '') + 'Okay (3d)</button>' +
                  '<button type="button" class="btn btn-sm btn-good" data-conf="3">' + (conf === 3 ? '✓ ' : '') + 'Easy (7d)</button>' +
                '</div>' +
              '</div>' +
            '</section>' +
          '</aside>' +
        '</div>' +

        (related.length
          ? '<h2 class="section-title">🔗 Related Puzzles</h2><div id="related-grid" class="grid grid-3"></div>'
          : '');

      // Harden scraped images: lazy load + no-referrer + hide broken
      main.querySelectorAll('.prose img').forEach(function (img) {
        img.loading = 'lazy';
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.addEventListener('error', function () {
          var fig = img.closest('figure');
          if (fig) fig.style.display = 'none';
          else img.style.display = 'none';
        });
      });

      if (related.length) {
        var rGrid = document.getElementById('related-grid');
        related.forEach(function (rp) { rGrid.appendChild(PD.views.puzzleCard(rp)); });
      }

      // Mount interactive simulator if present
      if (p.sim && PD.sims.get(p.sim)) {
        var mountEl = document.getElementById('sim-mount');
        if (mountEl) {
          simCleanup = PD.sims.get(p.sim).mount(mountEl);
        }
      }

      // Think-first timer
      var clockEl = document.getElementById('think-clock');
      var timerBtn = document.getElementById('timer-toggle');
      timerHandle = setInterval(function () {
        if (timerRunning) {
          timerSec++;
          if (clockEl) clockEl.textContent = PD.formatDuration(timerSec);
        }
      }, 1000);
      timerBtn.addEventListener('click', function () {
        timerRunning = !timerRunning;
        timerBtn.textContent = timerRunning ? 'Pause' : 'Resume';
      });

      // Hint ladder
      var btnHint = document.getElementById('btn-hint');
      var hintsList = document.getElementById('hints-list');
      function revealNextHint() {
        if (revealedHints >= hints.length) return;
        var h = hints[revealedHints++];
        var box = PD.el('div', { className: 'hint-box', html: '<strong>Hint ' + revealedHints + ':</strong> ' + h });
        hintsList.appendChild(box);
        btnHint.textContent = revealedHints >= hints.length
          ? '💡 All Hints Shown (' + hints.length + '/' + hints.length + ')'
          : '💡 Reveal Hint (' + revealedHints + '/' + hints.length + ')';
        if (revealedHints >= hints.length) btnHint.disabled = true;
      }
      btnHint.addEventListener('click', revealNextHint);

      // Key insight
      var btnInsight = document.getElementById('btn-insight');
      var insightSlot = document.getElementById('insight-slot');
      btnInsight.addEventListener('click', function () {
        if (insightShown) return;
        insightShown = true;
        insightSlot.innerHTML = '<div class="insight-box"><strong>🔑 Key Insight</strong><div style="margin-top:4px">' + (c.keyInsight || '') + '</div></div>';
        btnInsight.disabled = true;
      });

      // Step walkthrough
      var btnStep = document.getElementById('btn-step');
      var stepsList = document.getElementById('steps-list');
      function revealNextStep() {
        if (revealedSteps >= steps.length) return;
        var s = steps[revealedSteps++];
        var box = PD.el('div', { className: 'step-box', html: '<span class="step-num">' + revealedSteps + '</span>' + s });
        stepsList.appendChild(box);
        btnStep.textContent = revealedSteps >= steps.length
          ? 'All Steps Shown (' + steps.length + '/' + steps.length + ')'
          : 'Next Step (' + revealedSteps + '/' + steps.length + ')';
        if (revealedSteps >= steps.length) btnStep.disabled = true;
      }
      btnStep.addEventListener('click', revealNextStep);

      // Final answer
      var btnAns = document.getElementById('btn-answer');
      var ansSlot = document.getElementById('answer-slot');
      btnAns.addEventListener('click', function () {
        if (answerShown) return;
        answerShown = true;
        ansSlot.innerHTML = '<div class="insight-box" style="border-color:rgba(16,185,129,0.5)"><strong>🎯 Answer</strong><div style="margin-top:4px">' + (c.answer || '') + '</div></div>';
        btnAns.disabled = true;
      });

      // Bookmark & Solved & Confidence
      var btnBm = document.getElementById('btn-bookmark');
      btnBm.addEventListener('click', function () {
        var nowBm = PD.store.toggleBookmark(p.id);
        btnBm.textContent = nowBm ? '🔖 Saved' : '🔖 Bookmark';
      });

      var btnSolved = document.getElementById('btn-solved');
      function refreshSolvedUi(nowSolved) {
        btnSolved.textContent = nowSolved ? '✓ Solved' : 'Mark Solved';
        btnSolved.className = 'btn btn-sm ' + (nowSolved ? 'btn-good' : 'btn-primary');
      }
      btnSolved.addEventListener('click', function () {
        var nowSolved = PD.store.toggleSolved(p.id);
        refreshSolvedUi(nowSolved);
        if (nowSolved) PD.confetti();
      });

      main.querySelectorAll('[data-conf]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var lvl = Number(btn.dataset.conf);
          PD.store.setConfidence(p.id, lvl);
          refreshSolvedUi(true);
          PD.confetti();
          main.querySelectorAll('[data-conf]').forEach(function (b) {
            var bl = Number(b.dataset.conf);
            var label = bl === 1 ? 'Hard (1d)' : bl === 2 ? 'Okay (3d)' : 'Easy (7d)';
            b.textContent = (bl === lvl ? '✓ ' : '') + label;
          });
        });
      });

      // Keyboard shortcuts: H=hint, N=step, J=next, K=prev
      keyHandler = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (e.target && e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        var k = e.key.toLowerCase();
        if (k === 'h') revealNextHint();
        else if (k === 'n') revealNextStep();
        else if (k === 'j' && nextP) PD.router.go('/p/' + encodeURIComponent(nextP.id));
        else if (k === 'k' && prevP) PD.router.go('/p/' + encodeURIComponent(prevP.id));
      };
      document.addEventListener('keydown', keyHandler);
    }

    return function cleanup() {
      alive = false;
      if (timerHandle) clearInterval(timerHandle);
      if (timerSec > 2) PD.store.addTime(p.id, timerSec);
      if (typeof simCleanup === 'function') {
        try { simCleanup(); } catch (e) { console.error(e); }
      }
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
    };
  };
})(window);
