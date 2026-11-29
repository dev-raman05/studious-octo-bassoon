/* Puzzle Dojo App Bootstrap */
(function (global) {
  'use strict';
  var PD = global.PD;

  function syncThemeButton() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var theme = PD.store.getTheme();
    btn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    btn.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme');
  }

  function init() {
    PD.store.setTheme(PD.store.getTheme());
    syncThemeButton();

    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        PD.store.toggleTheme();
        syncThemeButton();
      });
    }

    // Global '/' shortcut focuses browse search or jumps to browse
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      var search = document.getElementById('browse-search');
      if (search) {
        search.focus();
      } else {
        PD.router.go('/puzzles');
        setTimeout(function () {
          var s = document.getElementById('browse-search');
          if (s) s.focus();
        }, 50);
      }
    });

    PD.router.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
