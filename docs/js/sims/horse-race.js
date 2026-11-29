(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('horse-race', {
    title: '25 Horses in 7 Races Animator',
    description: 'Watch how 5 group races, 1 champions race, and 1 final tie-breaker race pinpoint the exact top 3 fastest horses out of 25.',
    mount: function (container) {
      var grid = [];
      var phase = 0; // 0=unshuffled, 1..5=group races, 6=winners race, 7=final race
      var timer = null;
      var log = [];

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function initHorses() {
        stopAnim();
        var speeds = [];
        for (var i = 1; i <= 25; i++) speeds.push(i);
        for (var k = speeds.length - 1; k > 0; k--) {
          var j = Math.floor(Math.random() * (k + 1));
          var t = speeds[k]; speeds[k] = speeds[j]; speeds[j] = t;
        }
        grid = [];
        for (var r = 0; r < 5; r++) {
          grid.push(speeds.slice(r * 5, r * 5 + 5).map(function (spd, c) {
            return { label: String.fromCharCode(65 + r) + (c + 1), speed: spd, row: r };
          }));
        }
        phase = 0;
        log = ['25 horses assigned hidden speeds (25 = fastest, 1 = slowest). Click Step or Auto-Run!'];
        render();
      }

      function doStep() {
        if (phase < 5) {
          var r = phase;
          grid[r].sort(function (a, b) { return b.speed - a.speed; });
          phase++;
          log.unshift('Race ' + phase + ' (Group ' + String.fromCharCode(65 + r) + '): ranked ' + grid[r].map(function (h) { return h.label + '(' + h.speed + ')'; }).join(' > '));
        } else if (phase === 5) {
          // Race 6: race the 5 group winners (col 0) and reorder rows by winner speed
          grid.sort(function (ra, rb) { return rb[0].speed - ra[0].speed; });
          phase = 6;
          log.unshift('Race 6 (5 Champions): ' + grid.map(function (row) { return row[0].label + '(' + row[0].speed + ')'; }).join(' > ') + '. Overall #1 is ' + grid[0][0].label + '!');
        } else if (phase === 6) {
          phase = 7;
          var candidates = [grid[0][1], grid[0][2], grid[1][0], grid[1][1], grid[2][0]];
          candidates.sort(function (a, b) { return b.speed - a.speed; });
          log.unshift('Race 7 (Finalists ' + candidates.map(function (h) { return h.label; }).join(', ') + '): #2 = ' + candidates[0].label + ', #3 = ' + candidates[1].label + '!');
        }
        render();
      }

      function autoRun() {
        stopAnim();
        if (phase >= 7) initHorses();
        timer = setInterval(function () {
          if (phase >= 7) { stopAnim(); return; }
          doStep();
        }, 650);
      }

      function render() {
        var contenders = [];
        if (phase === 7) {
          var cands = [grid[0][1], grid[0][2], grid[1][0], grid[1][1], grid[2][0]].sort(function (a, b) { return b.speed - a.speed; });
          contenders = [grid[0][0].label, cands[0].label, cands[1].label];
        }

        var rowsHtml = grid.map(function (row, rIdx) {
          var raced = (phase > rIdx && phase <= 5) || phase >= 6;
          return '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">' +
            '<span class="badge" style="min-width:74px;justify-content:center">' + (phase >= 6 ? 'Rank ' + (rIdx + 1) : 'Grp ' + String.fromCharCode(65 + rIdx)) + '</span>' +
            row.map(function (h, cIdx) {
              var isTop3 = contenders.indexOf(h.label) !== -1;
              var isRace7Cand = phase === 6 && ((rIdx === 0 && (cIdx === 1 || cIdx === 2)) || (rIdx === 1 && cIdx <= 1) || (rIdx === 2 && cIdx === 0));
              var isChamp = phase >= 6 && rIdx === 0 && cIdx === 0;
              var elim = phase >= 6 && !isChamp && !isTop3 && !isRace7Cand && (rIdx >= 3 || rIdx + cIdx >= 3);
              var bg = isTop3 || isChamp ? 'rgba(16,185,129,0.22)' : isRace7Cand ? 'rgba(34,211,238,0.18)' : 'var(--surface)';
              var border = isTop3 || isChamp ? 'var(--good)' : isRace7Cand ? 'var(--accent-2)' : 'var(--border)';
              return '<div style="flex:1;min-width:58px;padding:7px 4px;border-radius:8px;text-align:center;border:1px solid ' + border + ';background:' + bg + ';opacity:' + (elim ? '0.35' : '1') + '">' +
                '<div style="font-weight:700;font-size:0.85rem">' + h.label + '</div>' +
                '<div class="muted" style="font-size:0.72rem">' + (raced ? '⚡ ' + h.speed : '?') + '</div>' +
              '</div>';
            }).join('') +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="step" ' + (phase >= 7 ? 'disabled' : '') + '>Next Race (' + phase + '/7)</button>' +
            '<button type="button" class="btn btn-sm" data-act="auto">Auto-Run All 7 Races</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reshuffle Horses</button>' +
          '</div>' +
          '<div class="sim-stage">' + rowsHtml +
            (phase === 7 ? '<div style="margin-top:10px;text-align:center"><span class="badge badge-solved">Top 3 Fastest: ' + contenders.join(' → ') + '</span></div>' : '') +
          '</div>' +
          '<div class="sim-log">' + log.slice(0, 10).map(PD.esc).join('<br>') + '</div>';

        container.querySelector('[data-act="step"]').addEventListener('click', function () { stopAnim(); doStep(); });
        container.querySelector('[data-act="auto"]').addEventListener('click', autoRun);
        container.querySelector('[data-act="reset"]').addEventListener('click', initHorses);
      }

      initHorses();
      return stopAnim;
    }
  });
})(window);
