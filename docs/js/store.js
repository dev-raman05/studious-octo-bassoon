/* Puzzle Dojo LocalStorage Progress & Theme Store */
(function (global) {
  'use strict';
  var PD = global.PD;
  var KEY = 'pd-progress';
  var THEME_KEY = 'pd-theme';
  var LAST_KEY = 'pd-last-puzzle';

  var DAY_MS = 24 * 60 * 60 * 1000;
  var REVIEW_DAYS = { 1: 1, 2: 3, 3: 7 };

  function todayStr() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function yesterdayStr() {
    var d = new Date(Date.now() - DAY_MS);
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function defaultData() {
    return {
      solved: {},
      bookmarks: {},
      confidence: {},
      nextReview: {},
      attempts: 0,
      streak: { last: null, count: 0 },
      timeSpent: {},
    };
  }

  var _cache = null;

  function load() {
    if (_cache) return _cache;
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) {
        _cache = defaultData();
        return _cache;
      }
      var parsed = JSON.parse(raw);
      _cache = Object.assign(defaultData(), parsed || {});
      return _cache;
    } catch {
      _cache = defaultData();
      return _cache;
    }
  }

  function save(data) {
    _cache = data;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Could not save progress:', e);
    }
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('storage', function (e) {
      if (e.key === KEY) _cache = null;
    });
  }

  function bumpStreak(data) {
    var t = todayStr();
    var y = yesterdayStr();
    if (data.streak.last === t) return;
    if (data.streak.last === y) data.streak.count = (data.streak.count || 0) + 1;
    else data.streak.count = 1;
    data.streak.last = t;
  }

  PD.store = {
    getAll: function () {
      return load();
    },
    isSolved: function (id) {
      return !!load().solved[id];
    },
    isBookmarked: function (id) {
      return !!load().bookmarks[id];
    },
    getConfidence: function (id) {
      return load().confidence[id] || 0;
    },
    toggleSolved: function (id, forceState) {
      var d = load();
      var next = typeof forceState === 'boolean' ? forceState : !d.solved[id];
      if (next) {
        d.solved[id] = Date.now();
        d.attempts = (d.attempts || 0) + 1;
        if (!d.confidence[id]) {
          d.confidence[id] = 2;
          d.nextReview[id] = Date.now() + REVIEW_DAYS[2] * DAY_MS;
        }
        bumpStreak(d);
      } else {
        delete d.solved[id];
      }
      save(d);
      return next;
    },
    setConfidence: function (id, level) {
      var d = load();
      level = Math.max(1, Math.min(3, Number(level) || 1));
      d.confidence[id] = level;
      d.nextReview[id] = Date.now() + (REVIEW_DAYS[level] || 1) * DAY_MS;
      if (!d.solved[id]) d.solved[id] = Date.now();
      d.attempts = (d.attempts || 0) + 1;
      bumpStreak(d);
      save(d);
      return d;
    },
    toggleBookmark: function (id) {
      var d = load();
      if (d.bookmarks[id]) delete d.bookmarks[id];
      else d.bookmarks[id] = Date.now();
      save(d);
      return !!d.bookmarks[id];
    },
    addTime: function (id, seconds) {
      if (!id || !seconds || seconds <= 0) return;
      var d = load();
      d.timeSpent[id] = (d.timeSpent[id] || 0) + Math.round(seconds);
      save(d);
    },
    getDueReviews: function (now) {
      now = now || Date.now();
      var d = load();
      var out = [];
      for (var id in d.nextReview) {
        if (d.nextReview[id] <= now) out.push(id);
      }
      out.sort(function (a, b) {
        return d.nextReview[a] - d.nextReview[b];
      });
      return out;
    },
    setLastPuzzle: function (id) {
      try { localStorage.setItem(LAST_KEY, id); } catch {}
    },
    getLastPuzzle: function () {
      try { return localStorage.getItem(LAST_KEY) || null; } catch { return null; }
    },
    reset: function () {
      _cache = null;
      try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(LAST_KEY);
      } catch {}
    },
    getTheme: function () {
      try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
    },
    setTheme: function (theme) {
      var t = theme === 'light' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem(THEME_KEY, t); } catch {}
      return t;
    },
    toggleTheme: function () {
      return PD.store.setTheme(PD.store.getTheme() === 'dark' ? 'light' : 'dark');
    },
  };
})(window);
