(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('egg-drop', {
    title: 'Egg Drop Minimax & DP Lab',
    description: 'Test dropping eggs across 100 floors against an adversarial breaking floor, inspect the 14-13-12 sequence, and explore the k-eggs DP table.',
    mount: function (container) {
      var mode = 'play'; // play | dp
      var secret = 1 + Math.floor(Math.random() * 100);
      var eggsLeft = 2;
      var drops = 0;
      var lowSafe = 0;
      var highBreak = 101;
      var history = [];
      var dpK = 2, dpN = 20;

      function minWorstDrops(k, n) {
        var dp = Array.from({ length: k + 1 }, function () { return new Array(n + 1).fill(0); });
        for (var j = 1; j <= n; j++) dp[1][j] = j;
        for (var i = 2; i <= k; i++) {
          for (var f = 1; f <= n; f++) {
            var best = f;
            for (var x = 1; x <= f; x++) {
              var w = 1 + Math.max(dp[i - 1][x - 1], dp[i][f - x]);
              if (w < best) best = w;
            }
            dp[i][f] = best;
          }
        }
        return dp;
      }

      function dropAt(floor) {
        if (eggsLeft <= 0 || lowSafe + 1 >= highBreak) return;
        drops++;
        // Adversarial twist option: keep secret random, or report vs secret
        var broke = floor >= secret;
        if (broke) {
          eggsLeft--;
          if (floor < highBreak) highBreak = floor;
          history.unshift('Drop #' + drops + ' at floor ' + floor + ': 💥 BROKE (eggs left: ' + eggsLeft + ')');
        } else {
          if (floor > lowSafe) lowSafe = floor;
          history.unshift('Drop #' + drops + ' at floor ' + floor + ': ✅ Survived');
        }
        render();
      }

      function resetPlay() {
        secret = 1 + Math.floor(Math.random() * 100);
        eggsLeft = 2;
        drops = 0;
        lowSafe = 0;
        highBreak = 101;
        history = ['New building! Pick a floor (1-100) to test the 14→27→39→50... optimal sequence.'];
        render();
      }

      function render() {
        var solved = lowSafe + 1 === highBreak;
        var outOfEggs = eggsLeft === 0 && !solved;
        var optSeq = [14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100];

        var bodyHtml = '';
        if (mode === 'play') {
          var cells = '';
          for (var f = 1; f <= 100; f++) {
            var bg = 'var(--surface)';
            var col = 'var(--text)';
            if (f <= lowSafe) { bg = 'rgba(16,185,129,0.22)'; col = '#34d399'; }
            else if (f >= highBreak) { bg = 'rgba(239,68,68,0.2)'; col = '#f87171'; }
            var isOpt = optSeq.indexOf(f) !== -1;
            cells += '<button type="button" data-fl="' + f + '" class="btn btn-sm" style="padding:4px 0;font-size:0.75rem;background:' + bg + ';color:' + col + ';border-color:' + (isOpt ? 'var(--accent-2)' : 'var(--border)') + '"' + (solved || outOfEggs ? ' disabled' : '') + '>' + f + '</button>';
          }
          bodyHtml =
            '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;align-items:center">' +
              '<span class="badge">🥚 Eggs: ' + eggsLeft + '/2</span>' +
              '<span class="badge">Drops: ' + drops + ' (Worst-case optimal: 14)</span>' +
              '<span class="badge">Candidate range: ' + (lowSafe + 1) + ' .. ' + (highBreak - 1) + '</span>' +
              (solved ? '<span class="badge badge-solved">Found critical floor = ' + highBreak + ' in ' + drops + ' drops!</span>' : '') +
              (outOfEggs ? '<span class="badge badge-hard">Out of eggs! Critical floor was ' + secret + '</span>' : '') +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px">' + cells + '</div>' +
            '<div class="muted" style="font-size:0.8rem;margin-top:8px">Cyan-outlined floors (14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100) are the optimal first-egg jump sequence guaranteeing ≤ 14 drops.</div>';
        } else {
          var dp = minWorstDrops(dpK, dpN);
          var hdr = '<tr><th>Eggs \\ Floors</th>';
          for (var j = 1; j <= dpN; j++) hdr += '<th>' + j + '</th>';
          hdr += '</tr>';
          var rows = '';
          for (var i = 1; i <= dpK; i++) {
            rows += '<tr><th>' + i + '</th>';
            for (var fl = 1; fl <= dpN; fl++) rows += '<td>' + dp[i][fl] + '</td>';
            rows += '</tr>';
          }
          bodyHtml =
            '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px;align-items:center">' +
              '<label style="font-size:0.85rem">Eggs k: <input id="dp-k" class="input" type="number" min="1" max="5" value="' + dpK + '" style="width:64px;display:inline-block"></label>' +
              '<label style="font-size:0.85rem">Floors n: <input id="dp-n" class="input" type="number" min="5" max="25" value="' + dpN + '" style="width:64px;display:inline-block"></label>' +
              '<span class="badge badge-sim">Worst-case drops(' + dpK + ', ' + dpN + ') = ' + dp[dpK][dpN] + '</span>' +
            '</div>' +
            '<div class="prose"><table><thead>' + hdr + '</thead><tbody>' + rows + '</tbody></table></div>';
        }

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm ' + (mode === 'play' ? 'btn-primary' : '') + '" data-mode="play">100-Floor Interactive</button>' +
            '<button type="button" class="btn btn-sm ' + (mode === 'dp' ? 'btn-primary' : '') + '" data-mode="dp">k-Eggs DP Table</button>' +
            (mode === 'play' ? '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">New Secret Floor</button>' : '') +
          '</div>' +
          '<div class="sim-stage">' + bodyHtml + '</div>' +
          '<div class="sim-log">' + history.slice(0, 10).map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-mode]').forEach(function (b) {
          b.addEventListener('click', function () { mode = b.dataset.mode; render(); });
        });
        container.querySelectorAll('[data-fl]').forEach(function (b) {
          b.addEventListener('click', function () { dropAt(Number(b.dataset.fl)); });
        });
        var rb = container.querySelector('[data-act="reset"]');
        if (rb) rb.addEventListener('click', resetPlay);
        var dk = container.querySelector('#dp-k');
        var dn = container.querySelector('#dp-n');
        if (dk) dk.addEventListener('change', function () { dpK = Math.max(1, Math.min(5, Number(dk.value) || 2)); render(); });
        if (dn) dn.addEventListener('change', function () { dpN = Math.max(5, Math.min(25, Number(dn.value) || 20)); render(); });
      }

      resetPlay();
      return function () {};
    }
  });
})(window);
