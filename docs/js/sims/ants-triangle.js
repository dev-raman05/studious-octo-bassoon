(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('ants-triangle', {
    title: 'Ants on a Polygon Collision Lab',
    description: 'Simulate N ants on the corners of a triangle (or n-gon) choosing random directions. Compare empirical survival against 2 / 2^n.',
    mount: function (container) {
      var sides = 3;
      var trials = 0;
      var safe = 0;
      var lastDirs = ['CW', 'CW', 'CCW'];

      function runBatch(count) {
        for (var t = 0; t < count; t++) {
          var dirs = [];
          var first = Math.random() < 0.5 ? 0 : 1;
          dirs.push(first);
          var allSame = true;
          for (var i = 1; i < sides; i++) {
            var d = Math.random() < 0.5 ? 0 : 1;
            dirs.push(d);
            if (d !== first) allSame = false;
          }
          trials++;
          if (allSame) safe++;
          if (t === count - 1) lastDirs = dirs.map(function (x) { return x === 0 ? 'CW' : 'CCW'; });
        }
        render();
      }

      function render() {
        var theory = (2 / Math.pow(2, sides)) * 100;
        var emp = trials ? (safe / trials) * 100 : 0;
        var allSame = lastDirs.every(function (d) { return d === lastDirs[0]; });

        var corners = lastDirs.map(function (d, i) {
          return '<div style="padding:8px 12px;border-radius:10px;border:1px solid ' + (allSame ? 'var(--good)' : 'var(--bad)') + ';background:var(--surface);text-align:center">' +
            '<div style="font-weight:700">Ant ' + (i + 1) + '</div>' +
            '<div>' + (d === 'CW' ? '↻ CW' : '↺ CCW') + '</div>' +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Polygon: <select id="ant-n" class="select" style="width:auto;display:inline-block">' +
              [3, 4, 5, 6].map(function (v) { return '<option value="' + v + '"' + (v === sides ? ' selected' : '') + '>' + v + '-gon (' + v + ' ants)</option>'; }).join('') +
            '</select></label>' +
            '<button type="button" class="btn btn-sm" data-run="1">Run 1 Trial</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-run="1000">Simulate 1,000 Trials</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:14px">' + corners + '</div>' +
            '<div style="text-align:center;margin-bottom:12px">' +
              (trials ? '<span class="badge ' + (allSame ? 'badge-solved' : 'badge-hard') + '">Last Trial: ' + (allSame ? 'No Collision (All ' + lastDirs[0] + ')' : 'Collision!') + '</span>' : '<span class="muted">Run a trial to test!</span>') +
            '</div>' +
            '<div class="stats-row" style="grid-template-columns:repeat(3,1fr)">' +
              '<div class="stat-box"><div class="stat-val">' + trials + '</div><div class="stat-lbl">Total Trials</div></div>' +
              '<div class="stat-box"><div class="stat-val" style="color:var(--accent-2)">' + emp.toFixed(2) + '%</div><div class="stat-lbl">Observed Safe (' + safe + ')</div></div>' +
              '<div class="stat-box"><div class="stat-val" style="color:var(--good)">' + theory.toFixed(2) + '%</div><div class="stat-lbl">Theory (2 / 2^' + sides + ')</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="sim-log">Out of 2^' + sides + ' = ' + Math.pow(2, sides) + ' equally likely direction assignments, only 2 avoid collisions (all clockwise or all counter-clockwise). Hence P(no collision) = 2 / 2^' + sides + ' = ' + (theory / 100).toFixed(4) + '.</div>';

        container.querySelector('#ant-n').addEventListener('change', function (e) {
          sides = Number(e.target.value);
          trials = 0; safe = 0;
          lastDirs = new Array(sides).fill('CW');
          render();
        });
        container.querySelectorAll('[data-run]').forEach(function (b) {
          b.addEventListener('click', function () { runBatch(Number(b.dataset.run)); });
        });
        container.querySelector('[data-act="reset"]').addEventListener('click', function () {
          trials = 0; safe = 0; render();
        });
      }

      render();
      return function () {};
    }
  });
})(window);
