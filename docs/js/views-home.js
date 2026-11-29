/* Puzzle Dojo — Shared View Helpers & Home Dashboard */
(function (global) {
  'use strict';
  var PD = global.PD;
  PD.views = PD.views || {};

  PD.views.puzzleCard = function (p) {
    var store = PD.store;
    var solved = store.isSolved(p.id);
    var bookmarked = store.isBookmarked(p.id);
    var cat = (p.categories && p.categories[0]) || 'General';
    var thumbHtml = p.thumb
      ? '<img class="card-thumb" src="' + PD.esc(p.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=PD.cardArtSvg(\'' + PD.esc(cat).replace(/'/g, '') + '\',\'' + PD.esc(p.title).replace(/'/g, '') + '\')">'
      : PD.cardArtSvg(cat, p.title);

    var badges = [];
    if (p.difficulty) badges.push('<span class="badge badge-' + PD.esc(p.difficulty) + '">' + PD.esc(p.difficulty) + '</span>');
    if (p.mostAsked) badges.push('<span class="badge badge-top">Top #' + p.mostAsked + '</span>');
    if (p.sim) badges.push('<span class="badge badge-sim">⚡ Interactive Sim</span>');
    if (solved) badges.push('<span class="badge badge-solved">✓ Solved</span>');

    var techBadges = (p.techniques || []).slice(0, 2).map(function (t) {
      return '<span class="badge">' + PD.esc(t) + '</span>';
    }).join('');

    var card = document.createElement('article');
    card.className = 'card card-hover puzzle-card reveal';
    card.tabIndex = 0;
    card.setAttribute('role', 'link');
    card.innerHTML =
      '<div class="puzzle-card-head">' +
        thumbHtml +
        '<div style="min-width:0;flex:1">' +
          '<h3 class="puzzle-card-title">' + PD.esc(p.title) + '</h3>' +
          '<div class="badges">' + badges.join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<p class="puzzle-card-summary">' + PD.esc(p.summary || '') + '</p>' +
      '<div class="puzzle-card-foot">' +
        '<span class="badges">' + techBadges + '</span>' +
        '<span>' + (bookmarked ? '🔖 ' : '') + PD.esc(cat) + '</span>' +
      '</div>';

    card.addEventListener('click', function () {
      PD.router.go('/p/' + encodeURIComponent(p.id));
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        PD.router.go('/p/' + encodeURIComponent(p.id));
      }
    });
    return card;
  };

  function dailyPuzzle(list) {
    if (!list.length) return null;
    var d = new Date();
    var seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var idx = seed % list.length;
    return list[idx];
  }

  PD.views.home = function (main) {
    var list = global.PD_INDEX || [];
    var prog = PD.store.getAll();
    var solvedCount = Object.keys(prog.solved || {}).length;
    var simCount = list.filter(function (p) { return !!p.sim; }).length;
    var dueIds = PD.store.getDueReviews();
    var lastId = PD.store.getLastPuzzle();
    var lastPuzzle = lastId ? PD.byId(lastId) : null;
    var potd = dailyPuzzle(list);

    var catCounts = {};
    var techCounts = {};
    list.forEach(function (p) {
      (p.categories || []).forEach(function (c) { catCounts[c] = (catCounts[c] || 0) + 1; });
      (p.techniques || []).forEach(function (t) { techCounts[t] = (techCounts[t] || 0) + 1; });
    });

    var top10 = list
      .filter(function (p) { return p.mostAsked != null; })
      .sort(function (a, b) { return a.mostAsked - b.mostAsked; });

    main.innerHTML = '';

    // Hero
    var hero = document.createElement('section');
    hero.className = 'hero reveal';
    hero.innerHTML =
      '<div class="card hero-main">' +
        '<span class="badge badge-top" style="margin-bottom:10px">Interview Puzzle Mastery</span>' +
        '<h1 class="grad-title">Train Your Logic. Crack Every Interview Puzzle.</h1>' +
        '<p class="muted" style="margin:0 0 16px">Master ' + list.length + ' curated GeeksforGeeks &amp; classic FAANG/Quant puzzles with progressive hints, step-by-step mental models, spaced repetition, and ' + PD.sims.list().length + ' interactive simulators across ' + simCount + ' puzzles.</p>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
          '<a class="btn btn-primary" href="#/practice">🎯 Start Mock Interview</a>' +
          '<a class="btn" href="#/puzzles">📚 Browse All Puzzles</a>' +
          '<a class="btn btn-ghost" href="#/learn">🧭 How to Solve</a>' +
          (lastPuzzle ? '<a class="btn btn-ghost" href="#/p/' + encodeURIComponent(lastPuzzle.id) + '">▶ Continue: ' + PD.esc(lastPuzzle.title) + '</a>' : '') +
        '</div>' +
        '<div class="stats-row">' +
          '<div class="stat-box"><div class="stat-val">' + list.length + '</div><div class="stat-lbl">Total Puzzles</div></div>' +
          '<div class="stat-box"><div class="stat-val" style="color:var(--good)">' + solvedCount + '</div><div class="stat-lbl">Solved</div></div>' +
          '<div class="stat-box"><div class="stat-val" style="color:var(--warn)">' + (prog.streak && prog.streak.count || 0) + 'd</div><div class="stat-lbl">Daily Streak</div></div>' +
          '<div class="stat-box"><div class="stat-val" style="color:var(--accent-2)">' + dueIds.length + '</div><div class="stat-lbl">Review Due</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="card" id="potd-slot">' +
        '<div class="badges" style="margin-bottom:8px"><span class="badge badge-sim">✨ Puzzle of the Day</span>' +
          (potd && potd.difficulty ? '<span class="badge badge-' + PD.esc(potd.difficulty) + '">' + PD.esc(potd.difficulty) + '</span>' : '') +
        '</div>' +
        (potd
          ? '<h2 style="margin:6px 0 8px;font-size:1.25rem">' + PD.esc(potd.title) + '</h2>' +
            '<p class="muted" style="font-size:0.92rem;margin:0 0 14px">' + PD.esc(potd.summary) + '</p>' +
            '<div class="badges" style="margin-bottom:16px">' + (potd.techniques || []).map(function (t) { return '<span class="badge">' + PD.esc(t) + '</span>'; }).join('') + '</div>' +
            '<a class="btn btn-primary" href="#/p/' + encodeURIComponent(potd.id) + '">Solve Today\'s Puzzle →</a>'
          : '<p class="muted">No puzzles loaded yet.</p>') +
      '</div>';
    main.appendChild(hero);

    // Review due section
    if (dueIds.length) {
      var dueHeader = PD.el('h2', { className: 'section-title' }, [
        '🔁 Spaced Review Due (' + dueIds.length + ')',
        PD.el('a', { className: 'btn btn-sm btn-ghost', href: '#/flashcards' }, 'Practice Flashcards →')
      ]);
      main.appendChild(dueHeader);
      var dueGrid = PD.el('div', { className: 'grid grid-3' });
      dueIds.slice(0, 3).forEach(function (id) {
        var p = PD.byId(id);
        if (p) dueGrid.appendChild(PD.views.puzzleCard(p));
      });
      main.appendChild(dueGrid);
    }

    // Top 10 Most Asked
    if (top10.length) {
      main.appendChild(PD.el('h2', { className: 'section-title' }, [
        '🔥 Top Most-Asked Interview Puzzles',
        PD.el('a', { className: 'btn btn-sm btn-ghost', href: '#/puzzles?sort=mostAsked' }, 'View All →')
      ]));
      var topGrid = PD.el('div', { className: 'grid grid-3' });
      top10.slice(0, 6).forEach(function (p) { topGrid.appendChild(PD.views.puzzleCard(p)); });
      main.appendChild(topGrid);
    }

    // Categories
    main.appendChild(PD.el('h2', { className: 'section-title' }, '📂 Explore by Category'));
    var catGrid = PD.el('div', { className: 'grid grid-4' });
    Object.keys(catCounts).sort(function (a, b) { return catCounts[b] - catCounts[a]; }).forEach(function (cat) {
      var tile = PD.el('a', {
        className: 'card card-hover reveal',
        href: PD.router.url('/puzzles', { cat: cat }),
        style: 'display:flex;align-items:center;gap:12px;text-decoration:none'
      }, [
        PD.el('div', { html: PD.cardArtSvg(cat, cat) }),
        PD.el('div', {}, [
          PD.el('div', { style: 'font-weight:700;color:var(--text)', text: cat }),
          PD.el('div', { className: 'muted', style: 'font-size:0.82rem', text: catCounts[cat] + ' puzzles' })
        ])
      ]);
      catGrid.appendChild(tile);
    });
    main.appendChild(catGrid);

    // Techniques
    main.appendChild(PD.el('h2', { className: 'section-title' }, [
      '🧠 Core Problem-Solving Techniques',
      PD.el('a', { className: 'btn btn-sm btn-ghost', href: '#/learn' }, 'Full Field Guide →')
    ]));
    var techWrap = PD.el('div', { className: 'chips-scroll' });
    Object.keys(techCounts).sort(function (a, b) { return techCounts[b] - techCounts[a]; }).forEach(function (t) {
      techWrap.appendChild(PD.el('a', {
        className: 'chip',
        href: '#/learn/' + encodeURIComponent(t),
        text: t + ' (' + techCounts[t] + ')'
      }));
    });
    main.appendChild(techWrap);
  };
})(window);
