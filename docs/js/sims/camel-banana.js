(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('camel-banana', {
    title: 'Camel & 3000 Bananas Shuttle Optimizer',
    description: 'Visualize why intermediate drop-off checkpoints at 200 km and 533.33 km maximize delivered bananas (533 bananas out of 3,000).',
    mount: function (container) {
      var totalBananas = 3000;
      var dist = 1000;
      var cap = 1000;

      function computeStages() {
        var remaining = totalBananas;
        var pos = 0;
        var stages = [];
        while (remaining > cap && pos < dist) {
          var trips = Math.ceil(remaining / cap);
          var costPerKm = 2 * trips - 1;
          var nextDrop = remaining - (trips - 1) * cap;
          var dx = Math.min(dist - pos, nextDrop / costPerKm);
          var lost = dx * costPerKm;
          stages.push({
            from: pos,
            to: pos + dx,
            dx: dx,
            trips: trips,
            costPerKm: costPerKm,
            startB: remaining,
            endB: remaining - lost,
          });
          pos += dx;
          remaining -= lost;
        }
        if (pos < dist) {
          var finalLoss = dist - pos;
          stages.push({
            from: pos,
            to: dist,
            dx: finalLoss,
            trips: 1,
            costPerKm: 1,
            startB: remaining,
            endB: Math.max(0, remaining - finalLoss),
          });
        }
        return stages;
      }

      function render() {
        var stages = computeStages();
        var delivered = Math.floor(stages[stages.length - 1].endB);

        var bars = stages.map(function (s, idx) {
          var widthPct = (s.dx / dist) * 100;
          return '<div style="flex:0 0 ' + Math.max(8, widthPct).toFixed(1) + '%;padding:10px;border-radius:10px;background:var(--surface);border:1px solid var(--border-strong)">' +
            '<div style="font-size:0.75rem;color:var(--accent-2);font-weight:700">Stage ' + (idx + 1) + '</div>' +
            '<div style="font-size:0.85rem;font-weight:700">' + s.from.toFixed(1) + ' → ' + s.to.toFixed(1) + ' km</div>' +
            '<div class="muted" style="font-size:0.76rem">Burn: ' + s.costPerKm + ' / km</div>' +
            '<div style="font-size:0.8rem;margin-top:4px">' + Math.round(s.startB) + ' → <strong>' + Math.round(s.endB) + '</strong></div>' +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Bananas: <input id="cb-b" type="number" min="1000" max="6000" step="500" value="' + totalBananas + '" class="input" style="width:90px;display:inline-block"></label>' +
            '<label style="font-size:0.85rem">Distance (km): <input id="cb-d" type="number" min="200" max="2000" step="100" value="' + dist + '" class="input" style="width:85px;display:inline-block"></label>' +
            '<label style="font-size:0.85rem">Carry Cap: <input id="cb-c" type="number" min="500" max="2000" step="100" value="' + cap + '" class="input" style="width:85px;display:inline-block"></label>' +
            '<span class="badge badge-solved">Max Delivered: ' + delivered + ' bananas</span>' +
          '</div>' +
          '<div class="sim-stage"><div style="display:flex;gap:8px;flex-wrap:wrap">' + bars + '</div></div>' +
          '<div class="sim-log">Why 200 km and 533.3 km? While stockpile > 2000, moving 1 km forward costs 5 bananas/km (3 forward + 2 back). Drop down to 2000 at 200 km (cost 5/km), then 1000 at 533.3 km (cost 3/km), leaving 1000 bananas for the final 466.7 km walk!</div>';

        container.querySelector('#cb-b').addEventListener('change', function (e) { totalBananas = Math.max(500, Number(e.target.value) || 3000); render(); });
        container.querySelector('#cb-d').addEventListener('change', function (e) { dist = Math.max(100, Number(e.target.value) || 1000); render(); });
        container.querySelector('#cb-c').addEventListener('change', function (e) { cap = Math.max(200, Number(e.target.value) || 1000); render(); });
      }

      render();
      return function () {};
    }
  });
})(window);
