(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('monty-hall', {
    title: 'Monty Hall Probability Lab',
    description: 'Pick a door, watch Monty open a goat door, then decide whether to stick or switch. Run 1,000 automated trials to see the 1/3 vs 2/3 convergence.',
    mount: function (container) {
      var stats = { stickWins: 0, stickTotal: 0, switchWins: 0, switchTotal: 0 };
      var round = null;
      var timers = [];

      function newRound() {
        round = {
          prize: Math.floor(Math.random() * 3),
          pick: null,
          revealed: null,
          finalPick: null,
          phase: 'pick', // pick | decide | done
        };
        render();
      }

      function pickDoor(i) {
        if (round.phase !== 'pick') return;
        round.pick = i;
        var goatDoors = [0, 1, 2].filter(function (d) { return d !== round.prize && d !== round.pick; });
        round.revealed = goatDoors[Math.floor(Math.random() * goatDoors.length)];
        round.phase = 'decide';
        render();
      }

      function finishRound(shouldSwitch) {
        if (round.phase !== 'decide') return;
        var other = [0, 1, 2].filter(function (d) { return d !== round.pick && d !== round.revealed; })[0];
        round.finalPick = shouldSwitch ? other : round.pick;
        round.phase = 'done';
        var won = round.finalPick === round.prize;
        if (shouldSwitch) {
          stats.switchTotal++;
          if (won) stats.switchWins++;
        } else {
          stats.stickTotal++;
          if (won) stats.stickWins++;
        }
        render();
      }

      function runBatch(n) {
        for (var i = 0; i < n; i++) {
          var prize = Math.floor(Math.random() * 3);
          var pick = Math.floor(Math.random() * 3);
          var stratSwitch = i % 2 === 0;
          if (stratSwitch) {
            stats.switchTotal++;
            if (pick !== prize) stats.switchWins++;
          } else {
            stats.stickTotal++;
            if (pick === prize) stats.stickWins++;
          }
        }
        render();
      }

      function pct(w, t) {
        return t ? ((w / t) * 100).toFixed(1) + '%' : '0.0%';
      }

      function render() {
        var stickPct = stats.stickTotal ? (stats.stickWins / stats.stickTotal) * 100 : 0;
        var switchPct = stats.switchTotal ? (stats.switchWins / stats.switchTotal) * 100 : 0;
        var doorsHtml = [0, 1, 2].map(function (i) {
          var isPicked = round.pick === i;
          var isRevealed = round.revealed === i;
          var isFinal = round.finalPick === i;
          var showPrize = round.phase === 'done' && i === round.prize;
          var showGoat = isRevealed || (round.phase === 'done' && i !== round.prize);
          var label = showPrize ? '🚗 CAR!' : showGoat ? '🐐 Goat' : '🚪 Door ' + (i + 1);
          var border = isFinal ? 'var(--good)' : isPicked ? 'var(--accent)' : 'var(--border)';
          var bg = isRevealed ? 'rgba(239,68,68,0.12)' : showPrize ? 'rgba(16,185,129,0.18)' : 'var(--surface)';
          var disabled = round.phase !== 'pick' ? 'disabled' : '';
          return '<button type="button" class="btn" data-door="' + i + '" ' + disabled +
            ' style="min-width:110px;min-height:94px;flex-direction:column;border-width:2px;border-color:' + border + ';background:' + bg + '">' +
            '<span style="font-size:1.3rem">' + label.split(' ')[0] + '</span>' +
            '<span>' + (showPrize ? 'CAR!' : showGoat ? 'Goat' : 'Door ' + (i + 1)) + '</span>' +
            (isPicked && round.phase !== 'done' ? '<span class="badge">Your Pick</span>' : '') +
            '</button>';
        }).join('');

        var actionHtml = '';
        if (round.phase === 'pick') {
          actionHtml = '<span>Step 1: Click any door to make your initial pick.</span>';
        } else if (round.phase === 'decide') {
          var other = [0, 1, 2].filter(function (d) { return d !== round.pick && d !== round.revealed; })[0];
          actionHtml = '<span>Monty opened Door ' + (round.revealed + 1) + ' (Goat). Stay on Door ' + (round.pick + 1) + ' or switch to Door ' + (other + 1) + '?</span> ' +
            '<button type="button" class="btn btn-ghost" data-act="stick">Stick (Door ' + (round.pick + 1) + ')</button> ' +
            '<button type="button" class="btn btn-primary" data-act="switch">Switch (Door ' + (other + 1) + ')</button>';
        } else {
          var won = round.finalPick === round.prize;
          actionHtml = '<strong style="color:' + (won ? 'var(--good)' : 'var(--bad)') + '">' +
            (won ? 'You won the car!' : 'You got a goat!') +
            '</strong> <button type="button" class="btn btn-primary btn-sm" data-act="next">Next Round</button>';
        }

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="run1000">Simulate 1,000 Trials</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset Stats</button>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-bottom:14px">' + doorsHtml + '</div>' +
            '<div style="text-align:center;margin-bottom:16px">' + actionHtml + '</div>' +
            '<div style="display:grid;gap:10px">' +
              '<div>' +
                '<div style="display:flex;justify-content:space-between;font-size:0.85rem"><span>Stick Strategy (' + stats.stickWins + '/' + stats.stickTotal + ')</span><strong>' + pct(stats.stickWins, stats.stickTotal) + ' (Theory: 33.3%)</strong></div>' +
                '<div style="height:12px;background:var(--surface);border-radius:999px;overflow:hidden;border:1px solid var(--border)"><div style="height:100%;width:' + stickPct + '%;background:var(--warn);transition:width .25s"></div></div>' +
              '</div>' +
              '<div>' +
                '<div style="display:flex;justify-content:space-between;font-size:0.85rem"><span>Switch Strategy (' + stats.switchWins + '/' + stats.switchTotal + ')</span><strong>' + pct(stats.switchWins, stats.switchTotal) + ' (Theory: 66.7%)</strong></div>' +
                '<div style="height:12px;background:var(--surface);border-radius:999px;overflow:hidden;border:1px solid var(--border)"><div style="height:100%;width:' + switchPct + '%;background:var(--good);transition:width .25s"></div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sim-log">Why switching wins 2/3 of the time: your initial pick has only a 1/3 chance of hiding the car and a 2/3 chance of hiding a goat. Monty always removes a remaining goat, concentrating that entire 2/3 probability onto the single unopened alternative door.</div>';

        container.querySelectorAll('[data-door]').forEach(function (btn) {
          btn.addEventListener('click', function () { pickDoor(Number(btn.dataset.door)); });
        });
        var stickBtn = container.querySelector('[data-act="stick"]');
        if (stickBtn) stickBtn.addEventListener('click', function () { finishRound(false); });
        var switchBtn = container.querySelector('[data-act="switch"]');
        if (switchBtn) switchBtn.addEventListener('click', function () { finishRound(true); });
        var nextBtn = container.querySelector('[data-act="next"]');
        if (nextBtn) nextBtn.addEventListener('click', newRound);
        container.querySelector('[data-act="run1000"]').addEventListener('click', function () { runBatch(1000); });
        container.querySelector('[data-act="reset"]').addEventListener('click', function () {
          stats = { stickWins: 0, stickTotal: 0, switchWins: 0, switchTotal: 0 };
          newRound();
        });
      }

      newRound();
      return function cleanup() {
        timers.forEach(clearTimeout);
      };
    }
  });
})(window);
