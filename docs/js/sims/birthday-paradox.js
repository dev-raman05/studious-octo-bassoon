(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('birthday-paradox', {
    title: 'Birthday Paradox Probability Curve',
    description: 'Adjust room size n to inspect the exact probability of at least one shared birthday, and verify it with Monte Carlo simulations.',
    mount: function (container) {
      var n = 23;
      var mcTrials = 0;
      var mcHits = 0;

      function exactProb(k) {
        if (k <= 1) return 0;
        if (k > 365) return 1;
        var pDiff = 1;
        for (var i = 0; i < k; i++) {
          pDiff *= (365 - i) / 365;
        }
        return 1 - pDiff;
      }

      function runMc(count) {
        for (var t = 0; t < count; t++) {
          var seen = new Set();
          var hit = false;
          for (var i = 0; i < n; i++) {
            var day = Math.floor(Math.random() * 365);
            if (seen.has(day)) { hit = true; break; }
            seen.add(day);
          }
          mcTrials++;
          if (hit) mcHits++;
        }
        render();
      }

      function render() {
        var exact = exactProb(n) * 100;
        var pairs = (n * (n - 1)) / 2;
        var obs = mcTrials ? (mcHits / mcTrials) * 100 : 0;

        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.9rem;display:flex;align-items:center;gap:10px;flex:1;min-width:220px">' +
              '<strong>People n = ' + n + '</strong>' +
              '<input id="bp-n" type="range" min="2" max="80" value="' + n + '" style="flex:1">' +
            '</label>' +
            '<button type="button" class="btn btn-sm" data-set="23">Highlight n = 23 (50.7%)</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-mc="1000">Run 1,000 Rooms</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset MC</button>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div class="stats-row" style="grid-template-columns:repeat(3,1fr);margin-top:0;margin-bottom:14px">' +
              '<div class="stat-box"><div class="stat-val" style="color:var(--good)">' + exact.toFixed(2) + '%</div><div class="stat-lbl">Exact P(shared birthday)</div></div>' +
              '<div class="stat-box"><div class="stat-val" style="color:var(--accent-2)">' + pairs + '</div><div class="stat-lbl">Distinct Pairs n(n-1)/2</div></div>' +
              '<div class="stat-box"><div class="stat-val" style="color:var(--warn)">' + (mcTrials ? obs.toFixed(2) + '%' : '—') + '</div><div class="stat-lbl">Monte Carlo (' + mcHits + '/' + mcTrials + ')</div></div>' +
            '</div>' +
            '<div style="height:16px;background:var(--surface);border-radius:999px;overflow:hidden;border:1px solid var(--border)">' +
              '<div style="height:100%;width:' + exact.toFixed(1) + '%;background:linear-gradient(90deg,var(--accent),var(--accent-2));transition:width .2s"></div>' +
            '</div>' +
            '<div class="muted" style="font-size:0.8rem;margin-top:8px">Why n=23 crosses 50%: 23 people form 23×22/2 = 253 distinct pairs! Each pair fails to match with probability 364/365, and (364/365)^253 ≈ 0.4995.</div>' +
          '</div>' +
          '<div class="sim-log">Exact formula: 1 − ∏(i=0..n−1) (365 − i)/365. At n = 23: 50.73%. At n = 50: 97.04%. At n = 70: 99.92%.</div>';

        container.querySelector('#bp-n').addEventListener('input', function (e) {
          n = Number(e.target.value);
          mcTrials = 0; mcHits = 0;
          render();
        });
        container.querySelector('[data-set="23"]').addEventListener('click', function () {
          n = 23; mcTrials = 0; mcHits = 0; render();
        });
        container.querySelector('[data-mc]').addEventListener('click', function () { runMc(1000); });
        container.querySelector('[data-act="reset"]').addEventListener('click', function () { mcTrials = 0; mcHits = 0; render(); });
      }

      render();
      return function () {};
    }
  });
})(window);
