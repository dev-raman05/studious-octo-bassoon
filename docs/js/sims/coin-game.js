(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('coin-game', {
    title: '2-Player Ends Coin Game (Odd/Even Parity)',
    description: 'Play against the computer by picking either end coin from an even-length row. Discover why Player 1 can always guarantee >= half the sum!',
    mount: function (container) {
      var coins = [];
      var p1 = 0, p2 = 0;
      var turn = 1; // 1=human, 2=cpu
      var timer = null;

      function stopAnim() {
        if (timer) { clearTimeout(timer); timer = null; }
      }

      function newGame() {
        stopAnim();
        coins = [];
        for (var i = 0; i < 8; i++) coins.push(1 + Math.floor(Math.random() * 15));
        p1 = 0; p2 = 0; turn = 1;
        render();
      }

      function oddEvenSums(arr) {
        var evenIdx = 0, oddIdx = 0;
        for (var i = 0; i < arr.length; i++) {
          if (i % 2 === 0) evenIdx += arr[i];
          else oddIdx += arr[i];
        }
        return { evenIdx: evenIdx, oddIdx: oddIdx };
      }

      function pickEnd(side) {
        if (turn !== 1 || !coins.length) return;
        var val = side === 'L' ? coins.shift() : coins.pop();
        p1 += val;
        if (!coins.length) { turn = 0; render(); return; }
        turn = 2;
        render();
        timer = setTimeout(cpuMove, 450);
      }

      function cpuMove() {
        if (!coins.length) return;
        // Greedy DP optimal response
        var n = coins.length;
        var dp = Array.from({ length: n }, function () { return new Array(n).fill(0); });
        for (var len = 1; len <= n; len++) {
          for (var l = 0; l + len - 1 < n; l++) {
            var r = l + len - 1;
            var takeL = coins[l] - (l + 1 <= r ? dp[l + 1][r] : 0);
            var takeR = coins[r] - (l <= r - 1 ? dp[l][r - 1] : 0);
            dp[l][r] = Math.max(takeL, takeR);
          }
        }
        var chooseL = coins[0] - (n > 1 ? dp[1][n - 1] : 0) >= coins[n - 1] - (n > 1 ? dp[0][n - 2] : 0);
        p2 += chooseL ? coins.shift() : coins.pop();
        turn = coins.length ? 1 : 0;
        render();
      }

      function render() {
        var sums = oddEvenSums(coins);
        var coinsHtml = coins.map(function (c, i) {
          var isEnd = i === 0 || i === coins.length - 1;
          var isEven = i % 2 === 0;
          return '<div style="width:52px;height:52px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;border:2px solid ' +
            (isEnd ? 'var(--accent-2)' : 'var(--border)') + ';background:' + (isEven ? 'rgba(124,92,255,0.2)' : 'rgba(245,158,11,0.18)') + '">' +
            '<span>' + c + '</span>' +
            '<span style="font-size:0.62rem" class="muted">' + (isEven ? 'E' : 'O') + '</span>' +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-primary btn-sm" data-pick="L" ' + (turn !== 1 || !coins.length ? 'disabled' : '') + '>Take Left End</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-pick="R" ' + (turn !== 1 || !coins.length ? 'disabled' : '') + '>Take Right End</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">New Coins</button>' +
            '<span class="badge">You: ' + p1 + '</span>' +
            '<span class="badge">Computer: ' + p2 + '</span>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:12px">' + (coinsHtml || '<strong>Game Over! ' + (p1 >= p2 ? '🎉 You won or tied!' : 'Computer won this round!') + '</strong>') + '</div>' +
            (coins.length ? '<div style="text-align:center" class="muted">Remaining Even-index sum (purple): <strong>' + sums.evenIdx + '</strong> · Odd-index sum (gold): <strong>' + sums.oddIdx + '</strong></div>' : '') +
          '</div>' +
          '<div class="sim-log">Winning Strategy: On turn 1 (even length), compare the sum of Even-indexed vs Odd-indexed coins. Force the opponent to always see an odd-length row whose endpoints have the opposite parity, guaranteeing you capture the entire larger color!</div>';

        container.querySelectorAll('[data-pick]').forEach(function (b) {
          b.addEventListener('click', function () { pickEnd(b.dataset.pick); });
        });
        container.querySelector('[data-act="reset"]').addEventListener('click', newGame);
      }

      newGame();
      return stopAnim;
    }
  });
})(window);
