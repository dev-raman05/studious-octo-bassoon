(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('river-crossing', {
    title: 'River Crossing Puzzle Simulator',
    description: 'Cross safely in either Farmer-Wolf-Goat-Cabbage or Missionaries & Cannibals mode without leaving an unsafe bank.',
    mount: function (container) {
      var mode = 'fwgc'; // fwgc | mc
      var state = null;
      var moves = 0;
      var log = [];

      function init(m) {
        mode = m || mode;
        moves = 0;
        if (mode === 'fwgc') {
          state = { boat: 'L', L: { F: 1, W: 1, G: 1, C: 1 }, R: { F: 0, W: 0, G: 0, C: 0 } };
          log = ['Move Farmer + at most 1 item per trip. Never leave Wolf+Goat or Goat+Cabbage alone.'];
        } else {
          state = { boat: 'L', L: { M: 3, C: 3 }, R: { M: 0, C: 0 } };
          log = ['Move 1 or 2 people per trip. Cannibals can never outnumber Missionaries on either bank.'];
        }
        render();
      }

      function checkLoss() {
        var other = state.boat === 'L' ? 'R' : 'L';
        var b = state[other];
        if (mode === 'fwgc') {
          if (b.W && b.G) return '🐺 Wolf ate the 🐐 Goat on the ' + (other === 'L' ? 'Left' : 'Right') + ' bank!';
          if (b.G && b.C) return '🐐 Goat ate the 🥬 Cabbage on the ' + (other === 'L' ? 'Left' : 'Right') + ' bank!';
        } else {
          if ((state.L.M > 0 && state.L.C > state.L.M) || (state.R.M > 0 && state.R.C > state.R.M)) {
            return '⚠️ Cannibals outnumbered Missionaries on one bank!';
          }
        }
        return null;
      }

      function isWin() {
        if (mode === 'fwgc') return state.R.F && state.R.W && state.R.G && state.R.C;
        return state.R.M === 3 && state.R.C === 3;
      }

      function moveFwgc(cargo) {
        if (checkLoss() || isWin()) return;
        var from = state.boat;
        var to = from === 'L' ? 'R' : 'L';
        if (cargo && !state[from][cargo]) return;
        state[from].F = 0; state[to].F = 1;
        if (cargo) { state[from][cargo]--; state[to][cargo]++; }
        state.boat = to;
        moves++;
        log.unshift('Move ' + moves + ': Farmer' + (cargo ? ' + ' + cargo : ' alone') + ' → ' + (to === 'R' ? 'Right' : 'Left'));
        render();
      }

      function moveMc(dm, dc) {
        if (checkLoss() || isWin()) return;
        var from = state.boat;
        var to = from === 'L' ? 'R' : 'L';
        if (state[from].M < dm || state[from].C < dc) return;
        state[from].M -= dm; state[from].C -= dc;
        state[to].M += dm; state[to].C += dc;
        state.boat = to;
        moves++;
        log.unshift('Move ' + moves + ': Boat carried ' + dm + 'M, ' + dc + 'C → ' + (to === 'R' ? 'Right' : 'Left'));
        render();
      }

      function render() {
        var loss = checkLoss();
        var win = !loss && isWin();

        var bankHtml = function (side) {
          var s = state[side];
          var icons = mode === 'fwgc'
            ? (s.F ? '🧑‍🌾 Farmer ' : '') + (s.W ? '🐺 Wolf ' : '') + (s.G ? '🐐 Goat ' : '') + (s.C ? '🥬 Cabbage' : '')
            : '😇'.repeat(s.M) + ' ' + '😈'.repeat(s.C) + ' (' + s.M + 'M, ' + s.C + 'C)';
          return '<div class="stat-box" style="flex:1;min-width:170px;border-color:' + (state.boat === side ? 'var(--accent-2)' : 'var(--border)') + '">' +
            '<strong>' + (side === 'L' ? 'Left Bank' : 'Right Bank') + (state.boat === side ? ' · ⛵ Boat' : '') + '</strong>' +
            '<div style="font-size:1.05rem;margin-top:8px;min-height:30px">' + (icons.trim() || '<span class="muted">Empty</span>') + '</div>' +
          '</div>';
        };

        var controls = '';
        if (mode === 'fwgc') {
          var cur = state[state.boat];
          controls =
            '<button type="button" class="btn btn-sm" data-fw="">Farmer Alone</button>' +
            (cur.W ? '<button type="button" class="btn btn-sm" data-fw="W">Take 🐺 Wolf</button>' : '') +
            (cur.G ? '<button type="button" class="btn btn-sm" data-fw="G">Take 🐐 Goat</button>' : '') +
            (cur.C ? '<button type="button" class="btn btn-sm" data-fw="C">Take 🥬 Cabbage</button>' : '');
        } else {
          var b = state[state.boat];
          [[1, 0, '1M'], [2, 0, '2M'], [0, 1, '1C'], [0, 2, '2C'], [1, 1, '1M + 1C']].forEach(function (opt) {
            if (b.M >= opt[0] && b.C >= opt[1]) {
              controls += '<button type="button" class="btn btn-sm" data-mc="' + opt[0] + ',' + opt[1] + '">Send ' + opt[2] + '</button>';
            }
          });
        }

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm ' + (mode === 'fwgc' ? 'btn-primary' : '') + '" data-mode="fwgc">Wolf, Goat, Cabbage</button>' +
            '<button type="button" class="btn btn-sm ' + (mode === 'mc' ? 'btn-primary' : '') + '" data-mode="mc">3 Missionaries &amp; 3 Cannibals</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
            '<span class="badge">Moves: ' + moves + '</span>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px">' + bankHtml('L') + bankHtml('R') + '</div>' +
            (loss ? '<div style="color:var(--bad);font-weight:700;margin-bottom:10px">' + loss + '</div>' : '') +
            (win ? '<div style="color:var(--good);font-weight:700;margin-bottom:10px">🎉 Everyone crossed safely in ' + moves + ' moves!</div>' : '') +
            '<div class="sim-controls">' + (loss || win ? '<button type="button" class="btn btn-primary btn-sm" data-act="reset">Play Again</button>' : controls) + '</div>' +
          '</div>' +
          '<div class="sim-log">' + log.slice(0, 10).map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-mode]').forEach(function (b) {
          b.addEventListener('click', function () { init(b.dataset.mode); });
        });
        container.querySelectorAll('[data-act="reset"]').forEach(function (b) {
          b.addEventListener('click', function () { init(mode); });
        });
        container.querySelectorAll('[data-fw]').forEach(function (b) {
          b.addEventListener('click', function () { moveFwgc(b.dataset.fw); });
        });
        container.querySelectorAll('[data-mc]').forEach(function (b) {
          b.addEventListener('click', function () {
            var p = b.dataset.mc.split(',');
            moveMc(Number(p[0]), Number(p[1]));
          });
        });
      }

      init('fwgc');
      return function () {};
    }
  });
})(window);
