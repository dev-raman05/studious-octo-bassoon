/* Puzzle Dojo — Mock Interview, Flashcards, Companies, Sims Gallery, Progress & About */
(function (global) {
  'use strict';
  var PD = global.PD;
  PD.views = PD.views || {};

  // 1. Mock Interview (#/practice)
  PD.views.practice = function (main) {
    var list = global.PD_INDEX || [];
    var cats = Array.from(new Set(list.flatMap(function (p) { return p.categories || []; }))).sort();

    var session = null;
    var timerHandle = null;

    function stopTimer() {
      if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    }

    function getPool(diff, cat, includeAll) {
      return list.filter(function (p) {
        if (!includeAll && p.mockReady === false) return false;
        if (diff && p.difficulty !== diff) return false;
        if (cat && (p.categories || []).indexOf(cat) === -1) return false;
        return true;
      });
    }

    function renderSetup() {
      stopTimer();
      main.innerHTML =
        '<h1 class="grad-title">Mock Interview Mode</h1>' +
        '<p class="muted" style="margin-top:0">Simulate a timed interview round with self-contained, vetted interview puzzles. Think out loud, use progressive hints only if stuck, then self-grade your confidence.</p>' +
        '<div class="card reveal" style="max-width:700px">' +
          '<div class="grid grid-2">' +
            '<label><div><strong>Number of Puzzles</strong></div>' +
              '<select id="m-count" class="select" style="margin-top:6px"><option value="3" selected>3 Puzzles</option><option value="5">5 Puzzles</option><option value="8">8 Puzzles</option></select>' +
            '</label>' +
            '<label><div><strong>Minutes per Puzzle</strong></div>' +
              '<select id="m-mins" class="select" style="margin-top:6px"><option value="5">5 min (Sprint)</option><option value="10" selected>10 min (Standard)</option><option value="15">15 min (Deep)</option></select>' +
            '</label>' +
            '<label><div><strong>Difficulty</strong></div>' +
              '<select id="m-diff" class="select" style="margin-top:6px"><option value="">Mixed</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>' +
            '</label>' +
            '<label><div><strong>Category</strong></div>' +
              '<select id="m-cat" class="select" style="margin-top:6px"><option value="">All Categories</option>' +
                cats.map(function (c) { return '<option value="' + PD.esc(c) + '">' + PD.esc(c) + '</option>'; }).join('') +
              '</select>' +
            '</label>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:10px;margin-top:16px;cursor:pointer;font-size:0.95rem">' +
            '<input type="checkbox" id="m-include-all" style="width:18px;height:18px">' +
            '<span>Include visual / niche puzzles (uncheck for pure interview-ready questions)</span>' +
          '</label>' +
          '<div style="margin-top:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">' +
            '<button type="button" id="m-start" class="btn btn-primary">Start Mock Interview →</button>' +
            '<span id="m-pool-info" class="muted" style="font-size:0.9rem"></span>' +
          '</div>' +
        '</div>';

      function refreshPoolInfo() {
        var diff = document.getElementById('m-diff').value;
        var cat = document.getElementById('m-cat').value;
        var inc = document.getElementById('m-include-all').checked;
        var pool = getPool(diff, cat, inc);
        document.getElementById('m-pool-info').textContent = pool.length + ' vetted puzzles available in this pool';
      }
      ['m-diff', 'm-cat', 'm-include-all'].forEach(function (id) {
        document.getElementById(id).addEventListener('change', refreshPoolInfo);
      });
      refreshPoolInfo();

      document.getElementById('m-start').addEventListener('click', function () {
        var count = Number(document.getElementById('m-count').value) || 3;
        var mins = Number(document.getElementById('m-mins').value) || 10;
        var diff = document.getElementById('m-diff').value;
        var cat = document.getElementById('m-cat').value;
        var inc = document.getElementById('m-include-all').checked;
        var pool = getPool(diff, cat, inc);
        if (!pool.length) { alert('No puzzles match those filters.'); return; }
        // Fisher-Yates shuffle copy
        pool = pool.slice();
        for (var i = pool.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }
        session = {
          items: pool.slice(0, Math.min(count, pool.length)),
          idx: 0,
          perSec: mins * 60,
          results: [],
        };
        loadRound();
      });
    }

    function loadRound() {
      stopTimer();
      if (session.idx >= session.items.length) {
        renderSummary();
        return;
      }
      var p = session.items[session.idx];
      main.innerHTML = '<div class="card">Loading question ' + (session.idx + 1) + '...</div>';
      PD.loadContent(p.id, function (err, c) {
        if (err || !c) {
          session.results.push({ puzzle: p, grade: 0, hintsUsed: 0, elapsed: 0 });
          session.idx++;
          loadRound();
          return;
        }
        renderRound(p, c);
      });
    }

    function renderRound(p, c) {
      var remaining = session.perSec;
      var elapsed = 0;
      var hintsUsed = 0;
      var revealed = false;

      main.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px">' +
          '<div><strong>Mock Interview</strong> · Question ' + (session.idx + 1) + ' of ' + session.items.length + '</div>' +
          '<div style="display:flex;gap:10px;align-items:center">' +
            '<span class="stat-box" style="padding:6px 12px">⏱ <strong id="mock-timer">' + PD.formatDuration(remaining) + '</strong></span>' +
            '<button type="button" id="mock-quit" class="btn btn-sm btn-ghost">End Session</button>' +
          '</div>' +
        '</div>' +
        '<div class="card reveal">' +
          '<div class="badges" style="margin-bottom:8px"><span class="badge badge-' + PD.esc(p.difficulty) + '">' + PD.esc(p.difficulty) + '</span>' +
            (p.categories || []).map(function (cat) { return '<span class="badge">' + PD.esc(cat) + '</span>'; }).join('') +
          '</div>' +
          '<h2 style="margin:4px 0 12px">' + PD.esc(p.title) + '</h2>' +
          '<div class="prose">' + (c.problemHtml || '<p>' + PD.esc(p.summary) + '</p>') + '</div>' +
          '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" id="mock-hint" class="btn btn-sm">💡 Hint (0/' + (c.hints || []).length + ')</button>' +
            '<button type="button" id="mock-reveal" class="btn btn-primary btn-sm">Reveal Solution &amp; Grade</button>' +
          '</div>' +
          '<div id="mock-hints"></div>' +
          '<div id="mock-sol" style="display:none;margin-top:16px"></div>' +
        '</div>';

      main.querySelectorAll('.prose img').forEach(function (img) {
        img.loading = 'lazy';
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.addEventListener('error', function () { img.style.display = 'none'; });
      });

      var timerEl = document.getElementById('mock-timer');
      timerHandle = setInterval(function () {
        elapsed++;
        remaining = Math.max(0, remaining - 1);
        if (timerEl) {
          timerEl.textContent = PD.formatDuration(remaining);
          if (remaining === 0) timerEl.style.color = 'var(--bad)';
        }
      }, 1000);

      document.getElementById('mock-quit').addEventListener('click', renderSummary);
      var hintBtn = document.getElementById('mock-hint');
      hintBtn.addEventListener('click', function () {
        var hints = c.hints || [];
        if (hintsUsed >= hints.length) return;
        var box = PD.el('div', { className: 'hint-box', html: '<strong>Hint ' + (hintsUsed + 1) + ':</strong> ' + hints[hintsUsed] });
        document.getElementById('mock-hints').appendChild(box);
        hintsUsed++;
        hintBtn.textContent = '💡 Hint (' + hintsUsed + '/' + hints.length + ')';
        if (hintsUsed >= hints.length) hintBtn.disabled = true;
      });

      document.getElementById('mock-reveal').addEventListener('click', function () {
        if (revealed) return;
        revealed = true;
        stopTimer();
        var solDiv = document.getElementById('mock-sol');
        solDiv.style.display = 'block';
        solDiv.innerHTML =
          '<div class="insight-box"><strong>🔑 Key Insight</strong><div>' + (c.keyInsight || '') + '</div></div>' +
          '<div class="step-box" style="margin-top:10px"><strong>🎯 Answer:</strong> ' + (c.answer || '') + '</div>' +
          '<div style="margin-top:14px"><strong>How did you do?</strong>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
              '<button type="button" class="btn btn-bad btn-sm" data-g="1">Needed Help (Hard)</button>' +
              '<button type="button" class="btn btn-warn btn-sm" data-g="2">Got It Slowly (Okay)</button>' +
              '<button type="button" class="btn btn-good btn-sm" data-g="3">Nailed It (Easy)</button>' +
            '</div>' +
          '</div>';
        solDiv.querySelectorAll('[data-g]').forEach(function (b) {
          b.addEventListener('click', function () {
            var g = Number(b.dataset.g);
            PD.store.setConfidence(p.id, g);
            PD.store.addTime(p.id, elapsed);
            session.results.push({ puzzle: p, grade: g, hintsUsed: hintsUsed, elapsed: elapsed });
            session.idx++;
            loadRound();
          });
        });
      });
    }

    function renderSummary() {
      stopTimer();
      var res = session ? session.results : [];
      var nailed = res.filter(function (r) { return r.grade === 3; }).length;
      main.innerHTML =
        '<h1 class="grad-title">Mock Interview Summary</h1>' +
        '<div class="card reveal">' +
          '<p>Completed <strong>' + res.length + '</strong> puzzles · Nailed <strong>' + nailed + '</strong> cleanly.</p>' +
          '<div style="display:grid;gap:10px;margin:14px 0">' +
            res.map(function (r) {
              var lbl = r.grade === 3 ? 'Nailed It' : r.grade === 2 ? 'Okay' : 'Needed Help';
              var cls = r.grade === 3 ? 'badge-easy' : r.grade === 2 ? 'badge-medium' : 'badge-hard';
              return '<div class="stat-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
                '<a href="#/p/' + encodeURIComponent(r.puzzle.id) + '" style="font-weight:600">' + PD.esc(r.puzzle.title) + '</a>' +
                '<div class="badges"><span class="badge">⏱ ' + PD.formatDuration(r.elapsed) + '</span><span class="badge">Hints: ' + r.hintsUsed + '</span><span class="badge ' + cls + '">' + lbl + '</span></div>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<button type="button" id="m-again" class="btn btn-primary">New Mock Session</button>' +
        '</div>';
      document.getElementById('m-again').addEventListener('click', renderSetup);
    }

    renderSetup();
    return stopTimer;
  };

  // 2. Flashcards (#/flashcards)
  PD.views.flashcards = function (main) {
    var list = global.PD_INDEX || [];
    var dueIds = PD.store.getDueReviews();
    var deck = dueIds.map(PD.byId).filter(Boolean);
    var isDueDeck = deck.length > 0;
    if (!deck.length) {
      deck = list.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 20);
    }
    var idx = 0;

    function renderCard() {
      if (!deck.length) {
        main.innerHTML = '<div class="card"><h2>No cards available</h2></div>';
        return;
      }
      if (idx >= deck.length) idx = 0;
      var p = deck[idx];
      main.innerHTML = '<h1 class="grad-title">Spaced Repetition Flashcards</h1>' +
        '<p class="muted" style="margin-top:0">' + (isDueDeck ? 'Reviewing ' + deck.length + ' due cards' : 'Practicing 20 random puzzles (no cards currently due)') + ' · Card ' + (idx + 1) + ' of ' + deck.length + '</p>' +
        '<div id="fc-wrap" class="card">Loading card...</div>';

      PD.loadContent(p.id, function (err, c) {
        if (err || !c) return;
        var wrap = document.getElementById('fc-wrap');
        if (!wrap) return;
        wrap.outerHTML =
          '<div class="flashcard-scene">' +
            '<div class="flashcard" id="fc-card" tabindex="0" role="button" aria-label="Flip flashcard">' +
              '<div class="card flashcard-face">' +
                '<div>' +
                  '<div class="badges" style="margin-bottom:10px">' +
                    '<span class="badge badge-' + PD.esc(p.difficulty) + '">' + PD.esc(p.difficulty) + '</span>' +
                    (p.techniques || []).map(function (t) { return '<span class="badge">' + PD.esc(t) + '</span>'; }).join('') +
                  '</div>' +
                  '<h2 style="margin:4px 0 10px">' + PD.esc(p.title) + '</h2>' +
                  '<p style="font-size:1rem">' + PD.esc(p.summary) + '</p>' +
                '</div>' +
                '<div class="muted" style="font-size:0.85rem">Click card to reveal Key Insight &amp; Answer ↻</div>' +
              '</div>' +
              '<div class="card flashcard-face flashcard-back" style="border-color:var(--border-strong)">' +
                '<div>' +
                  '<span class="badge badge-sim" style="margin-bottom:8px">Key Insight &amp; Answer</span>' +
                  '<div class="insight-box" style="margin-top:4px">' + (c.keyInsight || '') + '</div>' +
                  '<p style="margin-top:12px"><strong>Answer:</strong> ' + (c.answer || '') + '</p>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
                  '<div style="display:flex;gap:6px">' +
                    '<button type="button" class="btn btn-bad btn-sm" data-rate="1">Again (1d)</button>' +
                    '<button type="button" class="btn btn-warn btn-sm" data-rate="2">Good (3d)</button>' +
                    '<button type="button" class="btn btn-good btn-sm" data-rate="3">Easy (7d)</button>' +
                  '</div>' +
                  '<a class="btn btn-sm btn-ghost" href="#/p/' + encodeURIComponent(p.id) + '">Full Puzzle →</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';

        var card = document.getElementById('fc-card');
        card.addEventListener('click', function (e) {
          if (e.target.closest('button, a')) return;
          card.classList.toggle('flipped');
        });
        card.addEventListener('keydown', function (e) {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            card.classList.toggle('flipped');
          }
        });
        card.querySelectorAll('[data-rate]').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            PD.store.setConfidence(p.id, Number(btn.dataset.rate));
            idx++;
            renderCard();
          });
        });
      });
    }

    renderCard();
  };

  // 3. Companies (#/companies)
  PD.views.companies = function (main) {
    var list = global.PD_INDEX || [];
    var counts = {};
    list.forEach(function (p) {
      (p.companies || []).forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
    });
    var sorted = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); });

    main.innerHTML = '';
    main.appendChild(PD.el('h1', { className: 'grad-title', text: 'Puzzles by Company' }));
    main.appendChild(PD.el('p', { className: 'muted', style: 'margin-top:0', text: sorted.length + ' companies represented across interview puzzle reports.' }));

    var grid = PD.el('div', { className: 'grid grid-4' });
    sorted.forEach(function (c) {
      grid.appendChild(PD.el('a', {
        className: 'card card-hover reveal',
        href: PD.router.url('/puzzles', { company: c }),
        style: 'display:flex;justify-content:space-between;align-items:center;text-decoration:none'
      }, [
        PD.el('strong', { style: 'color:var(--text)', text: c }),
        PD.el('span', { className: 'badge', text: counts[c] })
      ]));
    });
    main.appendChild(grid);
  };

  // 4. Simulators Gallery (#/sims)
  PD.views.sims = function (main) {
    var list = global.PD_INDEX || [];
    var sims = PD.sims.list();
    var simToPuzzle = {};
    list.forEach(function (p) {
      if (p.sim && !simToPuzzle[p.sim]) simToPuzzle[p.sim] = p;
    });

    main.innerHTML = '';
    main.appendChild(PD.el('h1', { className: 'grad-title', text: 'Interactive Puzzle Simulators' }));
    main.appendChild(PD.el('p', { className: 'muted', style: 'margin-top:0', text: 'Experiment with ' + sims.length + ' interactive visual labs — animate algorithms, run Monte Carlo trials, and verify intuition.' }));

    var grid = PD.el('div', { className: 'grid grid-3' });
    sims.forEach(function (s) {
      var p = simToPuzzle[s.id];
      var card = document.createElement('div');
      card.className = 'card card-hover reveal';
      card.style.display = 'flex';
      card.style.flexDirection = 'column';
      card.style.gap = '10px';
      card.innerHTML =
        '<div class="badges"><span class="badge badge-sim">⚡ Simulator</span></div>' +
        '<h3 style="margin:0;font-size:1.08rem">' + PD.esc(s.spec.title) + '</h3>' +
        '<p class="muted" style="margin:0;font-size:0.88rem;flex:1">' + PD.esc(s.spec.description) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-primary btn-sm" data-launch="' + PD.esc(s.id) + '">Open Lab Here</button>' +
          (p ? '<a class="btn btn-sm btn-ghost" href="#/p/' + encodeURIComponent(p.id) + '">Puzzle →</a>' : '') +
        '</div>';
      grid.appendChild(card);
    });
    main.appendChild(grid);

    var sandboxMount = PD.el('div', { id: 'gallery-sim-host', style: 'margin-top:22px' });
    main.appendChild(sandboxMount);

    var activeCleanup = null;
    grid.querySelectorAll('[data-launch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof activeCleanup === 'function') { try { activeCleanup(); } catch {} }
        var spec = PD.sims.get(btn.dataset.launch);
        if (!spec) return;
        sandboxMount.innerHTML = '<div class="sim"><div class="sim-header"><h3>⚡ ' + PD.esc(spec.title) + '</h3><button type="button" id="close-lab" class="btn btn-sm btn-ghost">Close</button></div><div id="lab-inner"></div></div>';
        activeCleanup = spec.mount(document.getElementById('lab-inner'));
        document.getElementById('close-lab').addEventListener('click', function () {
          if (typeof activeCleanup === 'function') { try { activeCleanup(); } catch {} activeCleanup = null; }
          sandboxMount.innerHTML = '';
        });
        sandboxMount.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    return function () {
      if (typeof activeCleanup === 'function') { try { activeCleanup(); } catch {} }
    };
  };

  // 5. Progress Dashboard (#/progress)
  PD.views.progress = function (main) {
    var list = global.PD_INDEX || [];
    var prog = PD.store.getAll();
    var solvedIds = Object.keys(prog.solved || {});
    var bmIds = Object.keys(prog.bookmarks || {});
    var dueIds = PD.store.getDueReviews();

    var catStats = {};
    list.forEach(function (p) {
      (p.categories || []).forEach(function (c) {
        if (!catStats[c]) catStats[c] = { total: 0, solved: 0 };
        catStats[c].total++;
        if (prog.solved[p.id]) catStats[c].solved++;
      });
    });

    function ringSvg(done, total) {
      var r = 26;
      var circ = 2 * Math.PI * r;
      var ratio = total ? done / total : 0;
      var offset = circ * (1 - ratio);
      return '<svg class="ring-svg" viewBox="0 0 64 64">' +
        '<circle class="ring-bg" cx="32" cy="32" r="' + r + '"/>' +
        '<circle class="ring-fg" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '"/>' +
      '</svg>';
    }

    main.innerHTML =
      '<h1 class="grad-title">Your Progress Dashboard</h1>' +
      '<div class="stats-row" style="margin-bottom:20px">' +
        '<div class="stat-box"><div class="stat-val" style="color:var(--good)">' + solvedIds.length + ' / ' + list.length + '</div><div class="stat-lbl">Solved Puzzles</div></div>' +
        '<div class="stat-box"><div class="stat-val" style="color:var(--warn)">' + (prog.streak && prog.streak.count || 0) + ' days</div><div class="stat-lbl">Active Streak</div></div>' +
        '<div class="stat-box"><div class="stat-val" style="color:var(--accent-2)">' + bmIds.length + '</div><div class="stat-lbl">Bookmarked</div></div>' +
        '<div class="stat-box"><div class="stat-val">' + dueIds.length + '</div><div class="stat-lbl">Due for Review</div></div>' +
      '</div>';

    main.appendChild(PD.el('h2', { className: 'section-title', text: 'Category Mastery' }));
    var catGrid = PD.el('div', { className: 'grid grid-3' });
    Object.keys(catStats).sort().forEach(function (c) {
      var st = catStats[c];
      var pct = st.total ? Math.round((st.solved / st.total) * 100) : 0;
      var card = document.createElement('div');
      card.className = 'card ring-wrap reveal';
      card.innerHTML = ringSvg(st.solved, st.total) +
        '<div><strong>' + PD.esc(c) + '</strong><div class="muted" style="font-size:0.85rem">' + st.solved + ' / ' + st.total + ' solved (' + pct + '%)</div></div>';
      catGrid.appendChild(card);
    });
    main.appendChild(catGrid);

    main.appendChild(PD.el('h2', { className: 'section-title', text: '🔖 Bookmarked Puzzles' }));
    if (!bmIds.length) {
      main.appendChild(PD.el('div', { className: 'card muted', text: 'No bookmarked puzzles yet. Open any puzzle and click Bookmark to save it here.' }));
    } else {
      var bmGrid = PD.el('div', { className: 'grid grid-3' });
      bmIds.forEach(function (id) {
        var p = PD.byId(id);
        if (p) bmGrid.appendChild(PD.views.puzzleCard(p));
      });
      main.appendChild(bmGrid);
    }
  };

  // 6. About (#/about)
  PD.views.about = function (main) {
    var list = global.PD_INDEX || [];
    var gfgCount = list.filter(function (p) { return p.source === 'gfg'; }).length;
    var classicCount = list.filter(function (p) { return p.source === 'classic'; }).length;
    main.innerHTML =
      '<h1 class="grad-title">About Puzzle Dojo</h1>' +
      '<div class="card reveal" style="max-width:780px">' +
        '<p><strong>Puzzle Dojo</strong> is an interactive offline-first and GitHub Pages-ready training ground for technical interview puzzles.</p>' +
        '<ul>' +
          '<li><strong>' + gfgCount + '</strong> puzzles indexed from <a href="https://www.geeksforgeeks.org/aptitude/puzzles/" target="_blank" rel="noopener">GeeksforGeeks Puzzles</a></li>' +
          '<li><strong>' + classicCount + '</strong> classic FAANG / Quant / Fermi interview puzzles authored independently</li>' +
          '<li><strong>' + PD.sims.list().length + '</strong> interactive JavaScript visual simulators</li>' +
        '</ul>' +
        '<h3>Attribution &amp; Notice</h3>' +
        '<p class="muted">Puzzle statements and original solutions © GeeksforGeeks, linked per puzzle; hints and walkthroughs are original. All progress, bookmarks, and spaced-repetition schedules are stored locally in your browser via <code>localStorage</code>.</p>' +
        '<div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">' +
          '<button type="button" id="reset-progress" class="btn btn-bad">Reset All Local Progress</button>' +
          '<a class="btn" href="#/puzzles">Back to Library</a>' +
        '</div>' +
      '</div>';

    document.getElementById('reset-progress').addEventListener('click', function () {
      if (confirm('Erase all solved puzzles, confidence scores, bookmarks, and streak data?')) {
        PD.store.reset();
        alert('Progress cleared.');
        PD.router.go('/');
      }
    });
  };
})(window);
