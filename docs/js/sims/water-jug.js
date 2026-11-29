(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('water-jug', {
    title: 'Water Jug State-Space Explorer',
    description: 'Configure two jug capacities and a target volume. Fill, empty, and pour manually — or let BFS animate the shortest optimal sequence.',
    mount: function (container) {
      var capA = 5, capB = 3, target = 4;
      var a = 0, b = 0, moves = 0;
      var logLines = ['Goal: measure ' + target + 'L using ' + capA + 'L and ' + capB + 'L jugs.'];
      var timer = null;

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function log(msg) {
        logLines.unshift(msg);
        if (logLines.length > 20) logLines.length = 20;
      }

      function gcd(x, y) { return y ? gcd(y, x % y) : x; }

      function solveBfs(cA, cB, tgt) {
        if (tgt > Math.max(cA, cB) || tgt % gcd(cA, cB) !== 0) return null;
        var q = [{ a: 0, b: 0, path: [] }];
        var seen = { '0,0': true };
        while (q.length) {
          var cur = q.shift();
          if (cur.a === tgt || cur.b === tgt) return cur.path;
          var nexts = [
            { a: cA, b: cur.b, desc: 'Fill Jug A (' + cA + 'L)' },
            { a: cur.a, b: cB, desc: 'Fill Jug B (' + cB + 'L)' },
            { a: 0, b: cur.b, desc: 'Empty Jug A' },
            { a: cur.a, b: 0, desc: 'Empty Jug B' },
            {
              a: cur.a - Math.min(cur.a, cB - cur.b),
              b: cur.b + Math.min(cur.a, cB - cur.b),
              desc: 'Pour A → B',
            },
            {
              a: cur.a + Math.min(cur.b, cA - cur.a),
              b: cur.b - Math.min(cur.b, cA - cur.a),
              desc: 'Pour B → A',
            },
          ];
          for (var i = 0; i < nexts.length; i++) {
            var n = nexts[i];
            var k = n.a + ',' + n.b;
            if (!seen[k]) {
              seen[k] = true;
              q.push({ a: n.a, b: n.b, path: cur.path.concat([n]) });
            }
          }
        }
        return null;
      }

      function applyMove(na, nb, desc) {
        if (na === a && nb === b) return;
        a = na; b = nb; moves++;
        log('Move ' + moves + ': ' + desc + ' → (' + a + 'L, ' + b + 'L)');
        render();
      }

      function jugVisual(val, cap, name) {
        var pct = cap ? Math.round((val / cap) * 100) : 0;
        var isTarget = val === target;
        return '<div style="display:flex;flex-direction:column;align-items:center;gap:6px">' +
          '<div style="width:92px;height:140px;border:3px solid ' + (isTarget ? 'var(--good)' : 'var(--border-strong)') + ';border-top:none;border-radius:0 0 14px 14px;position:relative;overflow:hidden;background:var(--surface)">' +
            '<div style="position:absolute;bottom:0;left:0;right:0;height:' + pct + '%;background:linear-gradient(180deg,var(--accent-2),var(--accent));transition:height .25s"></div>' +
            '<div style="position:relative;z-index:1;text-align:center;padding-top:48px;font-weight:800;text-shadow:0 1px 4px rgba(0,0,0,.6)">' + val + ' / ' + cap + 'L</div>' +
          '</div>' +
          '<strong>' + name + '</strong>' +
        '</div>';
      }

      function render() {
        var won = a === target || b === target;
        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Jug A <input type="number" min="1" max="20" value="' + capA + '" data-cfg="a" class="input" style="width:64px;display:inline-block"></label>' +
            '<label style="font-size:0.85rem">Jug B <input type="number" min="1" max="20" value="' + capB + '" data-cfg="b" class="input" style="width:64px;display:inline-block"></label>' +
            '<label style="font-size:0.85rem">Target <input type="number" min="1" max="20" value="' + target + '" data-cfg="t" class="input" style="width:64px;display:inline-block"></label>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="bfs">Show Optimal (BFS)</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:28px;justify-content:center;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px">' +
              jugVisual(a, capA, 'Jug A') +
              jugVisual(b, capB, 'Jug B') +
            '</div>' +
            '<div style="text-align:center;margin-bottom:10px">' +
              (won ? '<span class="badge badge-solved">Target ' + target + 'L reached in ' + moves + ' moves!</span>' : '<span class="muted">Moves: ' + moves + ' — Target: ' + target + 'L</span>') +
            '</div>' +
            '<div class="sim-controls" style="justify-content:center">' +
              '<button type="button" class="btn btn-sm" data-op="fillA">Fill A</button>' +
              '<button type="button" class="btn btn-sm" data-op="fillB">Fill B</button>' +
              '<button type="button" class="btn btn-sm" data-op="pourAB">Pour A → B</button>' +
              '<button type="button" class="btn btn-sm" data-op="pourBA">Pour B → A</button>' +
              '<button type="button" class="btn btn-sm" data-op="emptyA">Empty A</button>' +
              '<button type="button" class="btn btn-sm" data-op="emptyB">Empty B</button>' +
            '</div>' +
          '</div>' +
          '<div class="sim-log">' + logLines.map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-cfg]').forEach(function (inp) {
          inp.addEventListener('change', function () {
            stopAnim();
            var v = Math.max(1, Math.min(20, parseInt(inp.value, 10) || 1));
            if (inp.dataset.cfg === 'a') capA = v;
            if (inp.dataset.cfg === 'b') capB = v;
            if (inp.dataset.cfg === 't') target = v;
            a = 0; b = 0; moves = 0;
            logLines = ['Configured Jug A=' + capA + 'L, Jug B=' + capB + 'L, Target=' + target + 'L.'];
            render();
          });
        });

        var ops = {
          fillA: function () { applyMove(capA, b, 'Fill Jug A'); },
          fillB: function () { applyMove(a, capB, 'Fill Jug B'); },
          emptyA: function () { applyMove(0, b, 'Empty Jug A'); },
          emptyB: function () { applyMove(a, 0, 'Empty Jug B'); },
          pourAB: function () { var d = Math.min(a, capB - b); applyMove(a - d, b + d, 'Pour A → B'); },
          pourBA: function () { var d = Math.min(b, capA - a); applyMove(a + d, b - d, 'Pour B → A'); },
        };
        container.querySelectorAll('[data-op]').forEach(function (btn) {
          btn.addEventListener('click', function () { stopAnim(); ops[btn.dataset.op](); });
        });

        container.querySelector('[data-act="reset"]').addEventListener('click', function () {
          stopAnim(); a = 0; b = 0; moves = 0;
          logLines = ['Reset jugs to (0L, 0L).'];
          render();
        });

        container.querySelector('[data-act="bfs"]').addEventListener('click', function () {
          stopAnim();
          a = 0; b = 0; moves = 0;
          var path = solveBfs(capA, capB, target);
          if (!path) {
            log('Impossible! Target must be <= max capacity and divisible by gcd(' + capA + ', ' + capB + ') = ' + gcd(capA, capB) + '.');
            render();
            return;
          }
          log('BFS found shortest solution in ' + path.length + ' steps:');
          render();
          var stepIdx = 0;
          timer = setInterval(function () {
            if (stepIdx >= path.length) {
              stopAnim();
              return;
            }
            var step = path[stepIdx++];
            applyMove(step.a, step.b, step.desc);
          }, 650);
        });
      }

      render();
      return stopAnim;
    }
  });
})(window);
