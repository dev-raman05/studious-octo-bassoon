(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('tower-of-hanoi', {
    title: 'Tower of Hanoi Interactive & Auto-Solver',
    description: 'Move all disks from Peg A to Peg C without ever placing a larger disk onto a smaller one. Compare your moves with the optimal 2^N - 1 bound.',
    mount: function (container) {
      var n = 4;
      var pegs = [[], [], []];
      var selectedPeg = null;
      var moves = 0;
      var timer = null;
      var statusMsg = 'Click a source peg, then click a destination peg.';

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function reset() {
        stopAnim();
        pegs = [[], [], []];
        for (var d = n; d >= 1; d--) pegs[0].push(d);
        selectedPeg = null;
        moves = 0;
        statusMsg = 'Move all ' + n + ' disks to Peg C in ' + (Math.pow(2, n) - 1) + ' moves.';
        render();
      }

      function moveDisk(from, to) {
        if (from === to || !pegs[from].length) return false;
        var disk = pegs[from][pegs[from].length - 1];
        var topTo = pegs[to].length ? pegs[to][pegs[to].length - 1] : Infinity;
        if (disk > topTo) {
          statusMsg = 'Illegal move: disk ' + disk + ' cannot sit on smaller disk ' + topTo + '.';
          return false;
        }
        pegs[from].pop();
        pegs[to].push(disk);
        moves++;
        statusMsg = 'Moved disk ' + disk + ' from Peg ' + 'ABC'[from] + ' → Peg ' + 'ABC'[to] + '.';
        return true;
      }

      function autoSolve() {
        reset();
        var plan = [];
        function hanoi(k, a, c, b) {
          if (k === 0) return;
          hanoi(k - 1, a, b, c);
          plan.push([a, c]);
          hanoi(k - 1, b, c, a);
        }
        hanoi(n, 0, 2, 1);
        var idx = 0;
        timer = setInterval(function () {
          if (idx >= plan.length) { stopAnim(); return; }
          var mv = plan[idx++];
          moveDisk(mv[0], mv[1]);
          render();
        }, Math.max(120, Math.min(480, Math.floor(4500 / plan.length))));
      }

      function render() {
        var opt = Math.pow(2, n) - 1;
        var won = pegs[2].length === n;
        var colors = ['#7c5cff', '#22d3ee', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#eab308'];

        var pegsHtml = pegs.map(function (stack, pIdx) {
          var isSel = selectedPeg === pIdx;
          var disksHtml = '';
          for (var i = stack.length - 1; i >= 0; i--) {
            var d = stack[i];
            var wPct = 28 + (d / n) * 68;
            disksHtml += '<div style="width:' + wPct + '%;height:18px;border-radius:6px;background:' + colors[(d - 1) % colors.length] + ';margin:3px auto 0;text-align:center;font-size:0.72rem;font-weight:800;color:#fff;line-height:18px">' + d + '</div>';
          }
          return '<button type="button" data-peg="' + pIdx + '" style="flex:1;min-width:130px;min-height:165px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:10px 8px;border-radius:12px;cursor:pointer;background:var(--surface);border:2px solid ' + (isSel ? 'var(--accent-2)' : 'var(--border)') + '">' +
            '<div style="width:100%;display:flex;flex-direction:column;justify-content:flex-end;min-height:125px">' + disksHtml + '</div>' +
            '<div style="width:100%;height:5px;background:var(--border-strong);border-radius:4px;margin-top:6px"></div>' +
            '<div style="margin-top:6px;font-weight:700;font-size:0.85rem">Peg ' + 'ABC'[pIdx] + (isSel ? ' (Picked)' : '') + '</div>' +
          '</button>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Disks: <select id="h-n" class="select" style="width:auto;display:inline-block">' +
              [3, 4, 5, 6, 7].map(function (v) { return '<option value="' + v + '"' + (v === n ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
            '</select></label>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="auto">Auto-Solve (2^' + n + '-1 = ' + opt + ')</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
            '<span class="badge ' + (won ? 'badge-solved' : '') + '">Moves: ' + moves + ' / ' + opt + '</span>' +
          '</div>' +
          '<div class="sim-stage"><div style="display:flex;gap:12px;flex-wrap:wrap">' + pegsHtml + '</div>' +
            (won ? '<div style="margin-top:10px;text-align:center"><strong>🎉 Solved in ' + moves + ' moves' + (moves === opt ? ' (Optimal!)' : '') + '!</strong></div>' : '') +
          '</div>' +
          '<div class="sim-log">' + PD.esc(statusMsg) + '</div>';

        container.querySelector('#h-n').addEventListener('change', function (e) { n = Number(e.target.value); reset(); });
        container.querySelector('[data-act="auto"]').addEventListener('click', autoSolve);
        container.querySelector('[data-act="reset"]').addEventListener('click', reset);
        container.querySelectorAll('[data-peg]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            stopAnim();
            var idx = Number(btn.dataset.peg);
            if (selectedPeg === null) {
              if (pegs[idx].length) selectedPeg = idx;
            } else if (selectedPeg === idx) {
              selectedPeg = null;
            } else {
              moveDisk(selectedPeg, idx);
              selectedPeg = null;
            }
            render();
          });
        });
      }

      reset();
      return stopAnim;
    }
  });
})(window);
