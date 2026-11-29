(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('mutilated-chessboard', {
    title: 'Mutilated Chessboard Parity Proof',
    description: 'An 8x8 chessboard has opposite corners (both light) removed, leaving 62 squares. Toggle removed squares to see why 31 dominoes cannot cover 32 dark + 30 light.',
    mount: function (container) {
      var removed = { '0,0': true, '7,7': true };

      function toggle(r, c) {
        var k = r + ',' + c;
        if (removed[k]) delete removed[k];
        else removed[k] = true;
        render();
      }

      function render() {
        var light = 0, dark = 0;
        var cells = '';
        for (var r = 0; r < 8; r++) {
          for (var c = 0; c < 8; c++) {
            var isLight = (r + c) % 2 === 0;
            var isRem = !!removed[r + ',' + c];
            if (!isRem) {
              if (isLight) light++;
              else dark++;
            }
            var bg = isRem
              ? 'rgba(239,68,68,0.28)'
              : isLight ? 'rgba(226,232,240,0.9)' : '#1e293b';
            var fg = isRem ? '#f87171' : isLight ? '#0f172a' : '#e2e8f0';
            cells += '<button type="button" data-sq="' + r + ',' + c + '" style="aspect-ratio:1/1;border:1px solid var(--border);border-radius:4px;background:' + bg + ';color:' + fg + ';font-size:0.72rem;font-weight:700;cursor:pointer;padding:0">' +
              (isRem ? '✕' : isLight ? 'L' : 'D') + '</button>';
          }
        }
        var total = light + dark;
        var evenTotal = total % 2 === 0;
        var possible = evenTotal && light === dark;

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm" data-act="corners">Opposite Corners (Classic)</button>' +
            '<button type="button" class="btn btn-sm" data-act="adj">Adjacent Corners</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="full">Full 8×8</button>' +
            '<span class="badge">Light: ' + light + '</span>' +
            '<span class="badge">Dark: ' + dark + '</span>' +
            '<span class="badge ' + (possible ? 'badge-solved' : 'badge-hard') + '">' + (possible ? '✓ Balanced (Coverable)' : '✕ Impossible (' + light + 'L vs ' + dark + 'D)') + '</span>' +
          '</div>' +
          '<div class="sim-stage"><div style="display:grid;grid-template-columns:repeat(8,minmax(0,36px));gap:3px;justify-content:center">' + cells + '</div></div>' +
          '<div class="sim-log">Every 1×2 domino covers exactly 1 Light and 1 Dark square. Removing two opposite corners removes two squares of the SAME color, leaving 32 of one color and 30 of the other — making a domino tiling mathematically impossible!</div>';

        container.querySelectorAll('[data-sq]').forEach(function (b) {
          b.addEventListener('click', function () {
            var p = b.dataset.sq.split(',');
            toggle(Number(p[0]), Number(p[1]));
          });
        });
        container.querySelector('[data-act="corners"]').addEventListener('click', function () {
          removed = { '0,0': true, '7,7': true }; render();
        });
        container.querySelector('[data-act="adj"]').addEventListener('click', function () {
          removed = { '0,0': true, '0,7': true }; render();
        });
        container.querySelector('[data-act="full"]').addEventListener('click', function () {
          removed = {}; render();
        });
      }

      render();
      return function () {};
    }
  });
})(window);
