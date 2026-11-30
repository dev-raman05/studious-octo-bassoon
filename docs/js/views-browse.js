/* Puzzle Dojo — Browse & Filter View (Debounced + Paginated for Zero Lag) */
(function (global) {
  'use strict';
  var PD = global.PD;
  PD.views = PD.views || {};

  var PAGE_SIZE = 36;

  PD.views.browse = function (main, params) {
    var list = global.PD_INDEX || [];
    var state = {
      q: params.q || '',
      cat: params.cat || '',
      diff: params.diff || '',
      tech: params.tech || '',
      company: params.company || '',
      status: params.status || '',
      sort: params.sort || 'mostAsked',
      simOnly: params.sim === '1',
      limit: PAGE_SIZE,
    };

    var searchTimer = null;

    var cats = Array.from(new Set(list.flatMap(function (p) { return p.categories || []; }))).sort();
    var techs = Array.from(new Set(list.flatMap(function (p) { return p.techniques || []; }))).sort();
    var companies = Array.from(new Set(list.flatMap(function (p) { return p.companies || []; }))).sort();

    main.innerHTML = '';
    main.appendChild(PD.el('h1', { className: 'grad-title', text: 'Puzzle Library' }));
    main.appendChild(PD.el('p', { className: 'muted', style: 'margin-top:0' }, [
      'Filter by category, difficulty, technique, or company. Press ',
      PD.el('span', { className: 'kbd', text: '/' }),
      ' anywhere to jump to search.'
    ]));

    var bar = document.createElement('div');
    bar.className = 'filter-bar';
    bar.innerHTML =
      '<input id="browse-search" class="input" type="search" placeholder="Search title, insight, technique, company..." value="' + PD.esc(state.q) + '">' +
      '<select id="f-cat" class="select"><option value="">All Categories</option>' +
        cats.map(function (c) { return '<option value="' + PD.esc(c) + '"' + (state.cat === c ? ' selected' : '') + '>' + PD.esc(c) + '</option>'; }).join('') +
      '</select>' +
      '<select id="f-diff" class="select"><option value="">All Difficulties</option>' +
        ['easy', 'medium', 'hard'].map(function (d) { return '<option value="' + d + '"' + (state.diff === d ? ' selected' : '') + '>' + d[0].toUpperCase() + d.slice(1) + '</option>'; }).join('') +
      '</select>' +
      '<select id="f-tech" class="select"><option value="">All Techniques</option>' +
        techs.map(function (t) { return '<option value="' + PD.esc(t) + '"' + (state.tech === t ? ' selected' : '') + '>' + PD.esc(t) + '</option>'; }).join('') +
      '</select>' +
      '<select id="f-sort" class="select">' +
        '<option value="mostAsked"' + (state.sort === 'mostAsked' ? ' selected' : '') + '>Sort: Most Asked</option>' +
        '<option value="alpha"' + (state.sort === 'alpha' ? ' selected' : '') + '>Sort: A → Z</option>' +
        '<option value="diff"' + (state.sort === 'diff' ? ' selected' : '') + '>Sort: Easiest First</option>' +
        '<option value="sim"' + (state.sort === 'sim' ? ' selected' : '') + '>Sort: Interactive First</option>' +
      '</select>' +
      '<button type="button" id="f-reset" class="btn btn-ghost">Clear</button>';
    main.appendChild(bar);

    var quickChips = document.createElement('div');
    quickChips.className = 'chips-scroll';
    quickChips.innerHTML =
      '<button type="button" class="chip' + (state.status === '' && !state.simOnly ? ' active' : '') + '" data-qstatus="">All</button>' +
      '<button type="button" class="chip' + (state.status === 'unsolved' ? ' active' : '') + '" data-qstatus="unsolved">Unsolved</button>' +
      '<button type="button" class="chip' + (state.status === 'solved' ? ' active' : '') + '" data-qstatus="solved">Solved</button>' +
      '<button type="button" class="chip' + (state.status === 'bookmarked' ? ' active' : '') + '" data-qstatus="bookmarked">Bookmarked</button>' +
      '<button type="button" class="chip' + (state.simOnly ? ' active' : '') + '" data-qsim="1">⚡ Has Simulator</button>' +
      (state.company ? '<span class="chip active">Company: ' + PD.esc(state.company) + ' <button type="button" id="clr-comp" style="background:none;border:none;cursor:pointer;padding:0 0 0 4px">✕</button></span>' : '') +
      '<select id="f-company" class="select" style="width:auto;padding:5px 12px;font-size:0.86rem"><option value="">Filter by Company...</option>' +
        companies.map(function (c) { return '<option value="' + PD.esc(c) + '"' + (state.company === c ? ' selected' : '') + '>' + PD.esc(c) + '</option>'; }).join('') +
      '</select>';
    main.appendChild(quickChips);

    var countLine = PD.el('div', { className: 'muted', style: 'margin-bottom:14px;font-size:0.95rem' });
    main.appendChild(countLine);

    var grid = PD.el('div', { className: 'grid grid-3' });
    main.appendChild(grid);

    var pager = PD.el('div', { className: 'pager-bar' });
    main.appendChild(pager);

    var diffRank = { easy: 1, medium: 2, hard: 3 };
    var currentFiltered = [];

    function appendCards(startIdx, endIdx) {
      var frag = document.createDocumentFragment();
      for (var i = startIdx; i < endIdx; i++) {
        frag.appendChild(PD.views.puzzleCard(currentFiltered[i]));
      }
      grid.appendChild(frag);
    }

    function renderPager(renderedCount, totalCount) {
      pager.innerHTML = '';
      if (renderedCount >= totalCount) return;
      var remaining = totalCount - renderedCount;
      var nextBatch = Math.min(PAGE_SIZE, remaining);
      var btnMore = PD.el('button', {
        type: 'button',
        className: 'btn btn-primary',
        text: 'Load ' + nextBatch + ' More (' + renderedCount + ' / ' + totalCount + ' shown)'
      });
      btnMore.addEventListener('click', function () {
        var prev = state.limit;
        state.limit = Math.min(totalCount, prev + PAGE_SIZE);
        appendCards(prev, state.limit);
        countLine.textContent = 'Showing ' + state.limit + ' of ' + totalCount + ' matching puzzles (' + list.length + ' total)';
        renderPager(state.limit, totalCount);
      });
      var btnAll = PD.el('button', {
        type: 'button',
        className: 'btn btn-ghost',
        text: 'Show All (' + totalCount + ')'
      });
      btnAll.addEventListener('click', function () {
        var prev = state.limit;
        state.limit = totalCount;
        appendCards(prev, totalCount);
        countLine.textContent = 'Showing ' + totalCount + ' of ' + list.length + ' puzzles';
        renderPager(totalCount, totalCount);
      });
      pager.appendChild(btnMore);
      pager.appendChild(btnAll);
    }

    function renderGrid(resetLimit) {
      if (resetLimit !== false) state.limit = PAGE_SIZE;
      var q = state.q.trim().toLowerCase();
      var filtered = list.filter(function (p) {
        if (q && (p.searchText || p.title.toLowerCase()).indexOf(q) === -1) return false;
        if (state.cat && (p.categories || []).indexOf(state.cat) === -1) return false;
        if (state.diff && p.difficulty !== state.diff) return false;
        if (state.tech && (p.techniques || []).indexOf(state.tech) === -1) return false;
        if (state.company && (p.companies || []).indexOf(state.company) === -1) return false;
        if (state.simOnly && !p.sim) return false;
        if (state.status === 'solved' && !PD.store.isSolved(p.id)) return false;
        if (state.status === 'unsolved' && PD.store.isSolved(p.id)) return false;
        if (state.status === 'bookmarked' && !PD.store.isBookmarked(p.id)) return false;
        return true;
      });

      filtered.sort(function (a, b) {
        if (state.sort === 'alpha') return a.title.localeCompare(b.title);
        if (state.sort === 'diff') return (diffRank[a.difficulty] || 2) - (diffRank[b.difficulty] || 2) || a.title.localeCompare(b.title);
        if (state.sort === 'sim') return (b.sim ? 1 : 0) - (a.sim ? 1 : 0) || a.title.localeCompare(b.title);
        if (a.mostAsked != null && b.mostAsked != null) return a.mostAsked - b.mostAsked;
        if (a.mostAsked != null) return -1;
        if (b.mostAsked != null) return 1;
        return (b.sim ? 1 : 0) - (a.sim ? 1 : 0) || a.title.localeCompare(b.title);
      });

      currentFiltered = filtered;
      grid.innerHTML = '';
      if (!filtered.length) {
        countLine.textContent = 'Showing 0 of ' + list.length + ' puzzles';
        pager.innerHTML = '';
        grid.innerHTML = '<div class="card" style="grid-column:1/-1"><strong>No puzzles match those filters.</strong> <button type="button" class="btn btn-sm" id="empty-reset">Reset Filters</button></div>';
        var er = document.getElementById('empty-reset');
        if (er) er.addEventListener('click', resetAll);
        return;
      }

      var showCount = Math.min(state.limit, filtered.length);
      countLine.textContent = showCount < filtered.length
        ? 'Showing ' + showCount + ' of ' + filtered.length + ' matching puzzles (' + list.length + ' total)'
        : 'Showing ' + filtered.length + ' of ' + list.length + ' puzzles';
      appendCards(0, showCount);
      renderPager(showCount, filtered.length);
    }

    function syncUrl() {
      history.replaceState(null, '', PD.router.url('/puzzles', {
        q: state.q || null,
        cat: state.cat || null,
        diff: state.diff || null,
        tech: state.tech || null,
        company: state.company || null,
        status: state.status || null,
        sort: state.sort !== 'mostAsked' ? state.sort : null,
        sim: state.simOnly ? '1' : null,
      }));
    }

    function resetAll() {
      state = { q: '', cat: '', diff: '', tech: '', company: '', status: '', sort: 'mostAsked', simOnly: false, limit: PAGE_SIZE };
      PD.router.go('/puzzles');
    }

    document.getElementById('browse-search').addEventListener('input', function (e) {
      state.q = e.target.value;
      if (searchTimer) clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        syncUrl();
        renderGrid(true);
      }, 120);
    });
    document.getElementById('f-cat').addEventListener('change', function (e) {
      state.cat = e.target.value; syncUrl(); renderGrid(true);
    });
    document.getElementById('f-diff').addEventListener('change', function (e) {
      state.diff = e.target.value; syncUrl(); renderGrid(true);
    });
    document.getElementById('f-tech').addEventListener('change', function (e) {
      state.tech = e.target.value; syncUrl(); renderGrid(true);
    });
    document.getElementById('f-sort').addEventListener('change', function (e) {
      state.sort = e.target.value; syncUrl(); renderGrid(true);
    });
    document.getElementById('f-company').addEventListener('change', function (e) {
      state.company = e.target.value; PD.router.go('/puzzles', {
        q: state.q, cat: state.cat, diff: state.diff, tech: state.tech, company: state.company, status: state.status, sort: state.sort, sim: state.simOnly ? '1' : ''
      });
    });
    document.getElementById('f-reset').addEventListener('click', resetAll);
    var clrComp = document.getElementById('clr-comp');
    if (clrComp) clrComp.addEventListener('click', function () { state.company = ''; PD.router.go('/puzzles', { q: state.q, cat: state.cat, diff: state.diff, tech: state.tech }); });

    quickChips.querySelectorAll('[data-qstatus]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.status = btn.dataset.qstatus;
        if (state.status === '') state.simOnly = false;
        quickChips.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
        btn.classList.add('active');
        syncUrl(); renderGrid(true);
      });
    });
    quickChips.querySelector('[data-qsim]').addEventListener('click', function (e) {
      state.simOnly = !state.simOnly;
      e.currentTarget.classList.toggle('active', state.simOnly);
      syncUrl(); renderGrid(true);
    });

    renderGrid(true);
    return function cleanup() {
      if (searchTimer) clearTimeout(searchTimer);
    };
  };
})(window);
