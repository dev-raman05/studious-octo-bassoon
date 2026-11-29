(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('bridge-torch', {
    title: 'Torch & Bridge Crossing (17-Min Optimal)',
    description: 'Cross 4 people (1, 2, 5, 10 min) over a bridge at night with 1 torch and max 2 people per trip. Try to beat 17 minutes!',
    mount: function (container) {
      var people = [
        { id: 'A', name: 'Runner A', time: 1 },
        { id: 'B', name: 'Runner B', time: 2 },
        { id: 'C', name: 'Walker C', time: 5 },
        { id: 'D', name: 'Slow D', time: 10 },
      ];
      var left = ['A', 'B', 'C', 'D'];
      var right = [];
      var torchSide = 'L';
      var selected = [];
      var elapsed = 0;
      var log = ['Goal: get everyone to the Right bank in <= 17 minutes.'];
      var timer = null;

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function byId(id) {
        for (var i = 0; i < people.length; i++) if (people[i].id === id) return people[i];
        return null;
      }

      function cross() {
        if (!selected.length || selected.length > 2) return;
        var maxT = 0;
        var names = [];
        selected.forEach(function (id) {
          var p = byId(id);
          if (p.time > maxT) maxT = p.time;
          names.push(p.id + '(' + p.time + ')');
        });
        if (torchSide === 'L') {
          left = left.filter(function (id) { return selected.indexOf(id) === -1; });
          right = right.concat(selected);
          torchSide = 'R';
          log.unshift('→ Crossed ' + names.join(' & ') + ' (+' + maxT + 'm)');
        } else {
          right = right.filter(function (id) { return selected.indexOf(id) === -1; });
          left = left.concat(selected);
          torchSide = 'L';
          log.unshift('← Returned ' + names.join(' & ') + ' (+' + maxT + 'm)');
        }
        elapsed += maxT;
        selected = [];
        render();
      }

      function reset() {
        stopAnim();
        left = ['A', 'B', 'C', 'D'];
        right = [];
        torchSide = 'L';
        selected = [];
        elapsed = 0;
        log = ['Reset. Move 1 or 2 people from the side holding the torch.'];
        render();
      }

      function playOptimal() {
        reset();
        var moves = [
          ['A', 'B'],
          ['A'],
          ['C', 'D'],
          ['B'],
          ['A', 'B'],
        ];
        var step = 0;
        timer = setInterval(function () {
          if (step >= moves.length) { stopAnim(); return; }
          selected = moves[step++].slice();
          cross();
        }, 700);
      }

      function bankHtml(ids, side) {
        var active = torchSide === side;
        return '<div style="flex:1;min-width:170px;padding:12px;border-radius:12px;border:1px solid ' + (active ? 'var(--accent-2)' : 'var(--border)') + ';background:var(--surface)">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:8px"><strong>' + (side === 'L' ? 'Left Bank' : 'Right Bank') + '</strong>' + (active ? '<span class="badge badge-sim">🔦 Torch</span>' : '') + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            (ids.length ? ids.map(function (id) {
              var p = byId(id);
              var isSel = selected.indexOf(id) !== -1;
              return '<button type="button" class="btn btn-sm ' + (isSel ? 'btn-primary' : '') + '" data-pid="' + id + '" ' + (!active ? 'disabled' : '') + '>' + p.id + ' (' + p.time + 'm)</button>';
            }).join('') : '<span class="muted">Empty</span>') +
          '</div>' +
        '</div>';
      }

      function render() {
        var won = right.length === 4;
        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="cross" ' + (!selected.length ? 'disabled' : '') + '>' + (torchSide === 'L' ? 'Cross Right →' : '← Return Left') + '</button>' +
            '<button type="button" class="btn btn-sm" data-act="opt">Reveal Optimal (17m)</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
            '<span class="badge ' + (won ? (elapsed <= 17 ? 'badge-solved' : 'badge-medium') : '') + '">Elapsed: ' + elapsed + ' min</span>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:12px;align-items:stretch;flex-wrap:wrap">' +
              bankHtml(left, 'L') +
              '<div style="display:flex;align-items:center;justify-content:center;padding:8px;font-weight:700;color:var(--muted)">═══ 🌉 ═══</div>' +
              bankHtml(right, 'R') +
            '</div>' +
            (won ? '<div style="margin-top:12px;text-align:center"><strong>' + (elapsed <= 17 ? '🎉 Optimal 17 minutes achieved!' : 'Everyone crossed in ' + elapsed + ' min — try pairing 5 and 10 together!') + '</strong></div>' : '') +
          '</div>' +
          '<div class="sim-log">' + log.slice(0, 12).map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-pid]').forEach(function (b) {
          b.addEventListener('click', function () {
            stopAnim();
            var id = b.dataset.pid;
            var i = selected.indexOf(id);
            if (i !== -1) selected.splice(i, 1);
            else if (selected.length < 2) selected.push(id);
            render();
          });
        });
        container.querySelector('[data-act="cross"]').addEventListener('click', function () { stopAnim(); cross(); });
        container.querySelector('[data-act="reset"]').addEventListener('click', reset);
        container.querySelector('[data-act="opt"]').addEventListener('click', playOptimal);
      }

      render();
      return stopAnim;
    }
  });
})(window);
