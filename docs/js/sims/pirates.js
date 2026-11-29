(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('pirates', {
    title: 'N Pirates & 100 Gold Coins (Backward Induction)',
    description: 'Compute the exact subgame-perfect Nash equilibrium allocation for N pirates (most senior to junior) splitting C coins.',
    mount: function (container) {
      var nPirates = 5;
      var coins = 100;

      function solvePirates(n, c) {
        // rows[k] = allocation array when k pirates remain (index 0 = proposer = senior of k)
        var history = [];
        var prev = [c];
        history.push({ k: 1, alloc: prev.slice() });
        for (var k = 2; k <= n; k++) {
          // Proposer needs >= ceil(k/2) votes total (including self) -> needs floor(k/2) others
          // Note: tie (50%) passes in classic statement: k=2 -> needs 1 vote (self) => [c, 0].
          var neededOthers = Math.ceil(k / 2) - 1;
          // Sort indices 0..k-2 in prev by cheapest bribe (prev[i] + 1)
          var cands = prev.map(function (val, idx) { return { idx: idx, cost: val + 1 }; });
          cands.sort(function (a, b) { return a.cost - b.cost || b.idx - a.idx; });
          var cur = new Array(k).fill(0);
          var spent = 0;
          for (var m = 0; m < neededOthers; m++) {
            cur[cands[m].idx + 1] = cands[m].cost;
            spent += cands[m].cost;
          }
          if (spent > c) {
            cur = null; // proposer thrown overboard!
          } else {
            cur[0] = c - spent;
          }
          prev = cur || prev;
          history.push({ k: k, alloc: cur });
        }
        return history;
      }

      function render() {
        var rows = solvePirates(nPirates, coins);
        var hdr = '<tr><th>Remaining</th>';
        for (var p = 1; p <= nPirates; p++) hdr += '<th>P' + p + (p === 1 ? ' (Senior)' : p === nPirates ? ' (Junior)' : '') + '</th>';
        hdr += '</tr>';

        var body = rows.map(function (r) {
          var offset = nPirates - r.k;
          var tds = '<td><strong>' + r.k + ' pirate' + (r.k > 1 ? 's' : '') + '</strong></td>';
          for (var col = 0; col < nPirates; col++) {
            if (col < offset) {
              tds += '<td class="muted">—</td>';
            } else if (!r.alloc) {
              tds += '<td style="color:var(--bad)">💀</td>';
            } else {
              var val = r.alloc[col - offset];
              var isProp = col === offset;
              tds += '<td style="font-weight:' + (isProp ? '800' : '500') + ';color:' + (isProp ? 'var(--accent-2)' : val > 0 ? 'var(--good)' : 'var(--muted)') + '">' + val + '</td>';
            }
          }
          return '<tr>' + tds + '</tr>';
        }).join('');

        var topAlloc = rows[rows.length - 1].alloc;
        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Pirates (2–10): <input id="pi-n" type="number" min="2" max="10" value="' + nPirates + '" class="input" style="width:70px;display:inline-block"></label>' +
            '<label style="font-size:0.85rem">Gold Coins: <input id="pi-c" type="number" min="10" max="500" value="' + coins + '" class="input" style="width:84px;display:inline-block"></label>' +
            '<span class="badge badge-solved">Final Proposal: [' + (topAlloc ? topAlloc.join(', ') : 'Thrown Overboard') + ']</span>' +
          '</div>' +
          '<div class="sim-stage"><div class="prose"><table><thead>' + hdr + '</thead><tbody>' + body + '</tbody></table></div></div>' +
          '<div class="sim-log">Backward induction from 1 pirate up to ' + nPirates + ': to buy a vote cheaply, the proposer bribes the pirates who would get 0 coins if the proposal fails (giving them 1 coin each), keeping the rest.</div>';

        container.querySelector('#pi-n').addEventListener('change', function (e) {
          nPirates = Math.max(2, Math.min(10, Number(e.target.value) || 5));
          render();
        });
        container.querySelector('#pi-c').addEventListener('change', function (e) {
          coins = Math.max(10, Math.min(500, Number(e.target.value) || 100));
          render();
        });
      }

      render();
      return function () {};
    }
  });
})(window);
