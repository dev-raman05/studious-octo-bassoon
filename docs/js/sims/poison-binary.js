(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('poison-binary', {
    title: 'Poisoned Bottle Binary Bitmask Lab',
    description: 'Pick any poisoned bottle (0–15 or 0–999) and see how binary encoding identifies it in a single round using log2(N) testers.',
    mount: function (container) {
      var bits = 4; // 16 bottles, 4 rats (or 10 bits -> 1000 bottles)
      var poisoned = 11;
      var tested = false;

      function render() {
        var n = bits === 4 ? 16 : 1000;
        if (poisoned >= n) poisoned = n - 1;
        var binStr = poisoned.toString(2).padStart(bits, '0');

        var ratsHtml = '';
        for (var b = bits - 1; b >= 0; b--) {
          var dies = ((poisoned >> b) & 1) === 1;
          ratsHtml += '<div style="padding:8px 10px;border-radius:10px;text-align:center;min-width:68px;border:1px solid ' +
            (tested ? (dies ? 'var(--bad)' : 'var(--good)') : 'var(--border)') +
            ';background:' + (tested ? (dies ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.12)') : 'var(--surface)') + '">' +
            '<div style="font-size:1.15rem">' + (tested ? (dies ? '💀' : '🐭') : '🧪') + '</div>' +
            '<div style="font-size:0.78rem;font-weight:700">Rat ' + b + ' (2^' + b + ')</div>' +
            '<div style="font-size:0.75rem" class="muted">bit = ' + (tested ? (dies ? '1' : '0') : '?') + '</div>' +
          '</div>';
        }

        var bottlesHtml = '';
        if (bits === 4) {
          bottlesHtml = '<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin-top:12px">';
          for (var i = 0; i < 16; i++) {
            var isP = i === poisoned;
            bottlesHtml += '<button type="button" class="btn btn-sm ' + (isP ? 'btn-bad' : '') + '" data-bot="' + i + '" style="flex-direction:column;padding:6px 2px">' +
              '<strong>#' + i + '</strong><span style="font-size:0.68rem;font-family:var(--mono)">' + i.toString(2).padStart(4, '0') + '</span></button>';
          }
          bottlesHtml += '</div>';
        } else {
          bottlesHtml = '<div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
            '<label>Poisoned Bottle (0–999): <input id="p-num" type="number" min="0" max="999" value="' + poisoned + '" class="input" style="width:100px;display:inline-block"></label>' +
            '<button type="button" class="btn btn-sm" data-act="rand">Random Bottle</button>' +
            '<span class="badge">Binary: <code>' + binStr + '</code></span>' +
          '</div>';
        }

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm ' + (bits === 4 ? 'btn-primary' : '') + '" data-bits="4">16 Bottles (4 Rats)</button>' +
            '<button type="button" class="btn btn-sm ' + (bits === 10 ? 'btn-primary' : '') + '" data-bits="10">1000 Bottles (10 Rats)</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="test">Run Single Round Test</button>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' + ratsHtml + '</div>' +
            (tested ? '<div style="text-align:center;margin-top:12px"><span class="badge badge-solved">Decoded Binary ' + binStr + '₂ = Bottle #' + poisoned + '</span></div>' : '') +
            bottlesHtml +
          '</div>' +
          '<div class="sim-log">Each bottle number is written in binary. Rat k drinks a drop from bottle i iff bit k of i is 1. After 1 round, reading dead=1 / alive=0 reconstructs the exact poisoned bottle!</div>';

        container.querySelectorAll('[data-bits]').forEach(function (b) {
          b.addEventListener('click', function () { bits = Number(b.dataset.bits); tested = false; render(); });
        });
        container.querySelector('[data-act="test"]').addEventListener('click', function () { tested = true; render(); });
        container.querySelectorAll('[data-bot]').forEach(function (b) {
          b.addEventListener('click', function () { poisoned = Number(b.dataset.bot); tested = true; render(); });
        });
        var inp = container.querySelector('#p-num');
        if (inp) inp.addEventListener('change', function () { poisoned = Math.max(0, Math.min(999, Number(inp.value) || 0)); tested = true; render(); });
        var rnd = container.querySelector('[data-act="rand"]');
        if (rnd) rnd.addEventListener('click', function () { poisoned = Math.floor(Math.random() * 1000); tested = true; render(); });
      }

      render();
      return function () {};
    }
  });
})(window);
