/* Puzzle Dojo Hash Router */
(function (global) {
  'use strict';
  var PD = global.PD;
  var currentCleanup = null;

  function parseHash() {
    var raw = (location.hash || '#/').slice(1);
    if (!raw.startsWith('/')) raw = '/' + raw;
    var qIdx = raw.indexOf('?');
    var path = qIdx === -1 ? raw : raw.slice(0, qIdx);
    var queryStr = qIdx === -1 ? '' : raw.slice(qIdx + 1);
    var params = {};
    if (queryStr) {
      queryStr.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        var k = eq === -1 ? pair : pair.slice(0, eq);
        var v = eq === -1 ? '' : pair.slice(eq + 1);
        try { params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch {}
      });
    }
    return { path: path, params: params };
  }

  function buildUrl(path, params) {
    var parts = [];
    if (params) {
      for (var k in params) {
        if (params[k] != null && params[k] !== '') {
          parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
        }
      }
    }
    return '#' + path + (parts.length ? '?' + parts.join('&') : '');
  }

  function updateNavActive(path) {
    var links = document.querySelectorAll('[data-nav]');
    links.forEach(function (a) {
      var target = a.getAttribute('data-nav');
      var active = target === '/' ? path === '/' : path === target || path.indexOf(target + '/') === 0;
      a.classList.toggle('active', active);
    });
  }

  function dispatch() {
    if (typeof currentCleanup === 'function') {
      try { currentCleanup(); } catch (e) { console.error(e); }
      currentCleanup = null;
    }
    var main = document.getElementById('app-main');
    if (!main) return;
    var parsed = parseHash();
    var path = parsed.path;
    var params = parsed.params;
    updateNavActive(path);

    var views = PD.views || {};
    var cleanup = null;

    if (path === '/' || path === '') {
      cleanup = views.home && views.home(main, params);
    } else if (path === '/puzzles') {
      cleanup = views.browse && views.browse(main, params);
    } else if (path.indexOf('/p/') === 0) {
      var pid = decodeURIComponent(path.slice(3));
      cleanup = views.detail && views.detail(main, pid, params);
    } else if (path === '/learn') {
      cleanup = views.learn && views.learn(main, null);
    } else if (path.indexOf('/learn/') === 0) {
      var tech = decodeURIComponent(path.slice(7));
      cleanup = views.learn && views.learn(main, tech);
    } else if (path === '/practice') {
      cleanup = views.practice && views.practice(main, params);
    } else if (path === '/flashcards') {
      cleanup = views.flashcards && views.flashcards(main, params);
    } else if (path === '/companies') {
      cleanup = views.companies && views.companies(main);
    } else if (path === '/sims') {
      cleanup = views.sims && views.sims(main);
    } else if (path === '/progress') {
      cleanup = views.progress && views.progress(main);
    } else if (path === '/about') {
      cleanup = views.about && views.about(main);
    } else {
      main.innerHTML = '<div class="card"><h2>Page not found</h2><p class="muted">Route <code>' + PD.esc(path) + '</code> does not exist.</p><a class="btn btn-primary" href="#/">Back Home</a></div>';
    }

    currentCleanup = typeof cleanup === 'function' ? cleanup : null;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  PD.router = {
    go: function (path, params) {
      location.hash = buildUrl(path, params);
    },
    url: buildUrl,
    parse: parseHash,
    refresh: dispatch,
    init: function () {
      window.addEventListener('hashchange', dispatch);
      dispatch();
    },
  };
})(window);
