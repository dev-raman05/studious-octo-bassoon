(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('gold-bar', {
    title: '7-Unit Gold Rod (Binary Cuts 1, 2, 4)',
    description: 'Cut a 7-unit gold rod with only 2 cuts into pieces of length 1, 2, and 4. Slide through Days 1–7 to watch the binary give-and-take schedule.',
    mount: function (container) {
      var day = 1;
      var schedule = [
        { day: 1, action: 'Give [1]', emp: [1], boss: [2, 4] },
        { day: 2, action: 'Give [2], take back [1]', emp: [2], boss: [1, 4] },
        { day: 3, action: 'Give [1]', emp: [1, 2], boss: [4] },
        { day: 4, action: 'Give [4], take back [1, 2]', emp: [4], boss: [1, 2] },
        { day: 5, action: 'Give [1]', emp: [1, 4], boss: [2] },
        { day: 6, action: 'Give [2], take back [1]', emp: [2, 4], boss: [1] },
        { day: 7, action: 'Give [1]', emp: [1, 2, 4], boss: [] },
      ];

      function pieceHtml(len) {
        return '<div style="width:' + (len * 36) + 'px;height:34px;border-radius:8px;background:linear-gradient(135deg,#fbbf24,#d97706);color:#111827;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin:4px;box-shadow:0 4px 12px rgba(245,158,11,0.3)">' + len + 'u</div>';
      }

      function render() {
        var row = schedule[day - 1];
        var bin = day.toString(2).padStart(3, '0');
        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.9rem;display:flex;align-items:center;gap:10px;flex:1;min-width:220px">' +
              '<strong>Day ' + day + ' / 7</strong>' +
              '<input id="gb-day" type="range" min="1" max="7" value="' + day + '" style="flex:1">' +
            '</label>' +
            '<div style="display:flex;gap:4px">' +
              [1, 2, 3, 4, 5, 6, 7].map(function (d) {
                return '<button type="button" class="btn btn-sm ' + (d === day ? 'btn-primary' : '') + '" data-d="' + d + '">' + d + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="text-align:center;margin-bottom:12px">' +
              '<span class="badge badge-sim">Day ' + day + ' in binary = <code>' + bin + '</code> (4·' + bin[0] + ' + 2·' + bin[1] + ' + 1·' + bin[2] + ')</span>' +
              '<div style="margin-top:8px;font-weight:700">Action: ' + PD.esc(row.action) + '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
              '<div class="stat-box"><strong>Employer Holds (' + row.boss.reduce(function (a, b) { return a + b; }, 0) + 'u)</strong><div style="margin-top:8px;min-height:44px">' + (row.boss.length ? row.boss.map(pieceHtml).join('') : '<span class="muted">None</span>') + '</div></div>' +
              '<div class="stat-box" style="border-color:var(--good)"><strong>Employee Holds (' + day + 'u)</strong><div style="margin-top:8px;min-height:44px">' + row.emp.map(pieceHtml).join('') + '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="sim-log">With 2 cuts, you get 3 pieces. Choosing powers of 2 (1, 2, 4) lets the employee represent every integer 1..7 by trading smaller pieces back for larger ones!</div>';

        container.querySelector('#gb-day').addEventListener('input', function (e) { day = Number(e.target.value); render(); });
        container.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () { day = Number(b.dataset.d); render(); });
        });
      }

      render();
      return function () {};
    }
  });
})(window);
