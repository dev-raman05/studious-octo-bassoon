(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('balance-scale', {
    title: 'Two-Pan Balance Scale (8 Balls & 12 Coins)',
    description: 'Practice solving the 8-balls (2 weighings, heavier) and 12-coins (3 weighings, unknown heavy or light) puzzles by placing items on pans.',
    mount: function (container) {
      var mode = '8balls'; // 8balls | 12coins
      var count = 8;
      var badIdx = 0;
      var badDir = 1; // +1 heavy, -1 light
      var leftPan = [];
      var rightPan = [];
      var weighings = 0;
      var lastResult = 'Place equal counts on Left and Right pans, then click Weigh.';
      var log = [];

      function newPuzzle(newMode) {
        mode = newMode || mode;
        count = mode === '8balls' ? 8 : 12;
        badIdx = Math.floor(Math.random() * count);
        badDir = mode === '8balls' ? 1 : (Math.random() < 0.5 ? 1 : -1);
        leftPan = [];
        rightPan = [];
        weighings = 0;
        lastResult = mode === '8balls'
          ? 'Find the 1 heavy ball out of 8 in <= 2 weighings.'
          : 'Find the 1 counterfeit coin out of 12 (heavier OR lighter) in <= 3 weighings.';
        log = [lastResult];
        render();
      }

      function assign(idx, pan) {
        leftPan = leftPan.filter(function (x) { return x !== idx; });
        rightPan = rightPan.filter(function (x) { return x !== idx; });
        if (pan === 'L') leftPan.push(idx);
        else if (pan === 'R') rightPan.push(idx);
        render();
      }

      function weigh() {
        if (!leftPan.length || !rightPan.length) return;
        weighings++;
        var wL = leftPan.length * 10 + (leftPan.indexOf(badIdx) !== -1 ? badDir : 0);
        var wR = rightPan.length * 10 + (rightPan.indexOf(badIdx) !== -1 ? badDir : 0);
        var res = wL > wR ? '⬅️ Left Pan is HEAVIER' : wR > wL ? '➡️ Right Pan is HEAVIER' : '⚖️ BALANCED (Equal)';
        lastResult = 'Weighing #' + weighings + ': [' + leftPan.map(function (i) { return i + 1; }).join(',') + '] vs [' + rightPan.map(function (i) { return i + 1; }).join(',') + '] → ' + res;
        log.unshift(lastResult);
        render();
      }

      function render() {
        var limit = mode === '8balls' ? 2 : 3;
        var itemsHtml = '';
        for (var i = 0; i < count; i++) {
          var inL = leftPan.indexOf(i) !== -1;
          var inR = rightPan.indexOf(i) !== -1;
          itemsHtml += '<div style="padding:8px;border-radius:10px;background:var(--surface);border:1px solid ' + (inL ? 'var(--accent)' : inR ? 'var(--accent-2)' : 'var(--border)') + ';text-align:center">' +
            '<div style="font-weight:700;margin-bottom:6px">#' + (i + 1) + '</div>' +
            '<div style="display:flex;gap:4px;justify-content:center">' +
              '<button type="button" class="btn btn-sm ' + (inL ? 'btn-primary' : '') + '" data-put="' + i + '-L" style="padding:3px 7px">L</button>' +
              '<button type="button" class="btn btn-sm ' + (!inL && !inR ? 'btn-ghost' : '') + '" data-put="' + i + '-O" style="padding:3px 7px">Off</button>' +
              '<button type="button" class="btn btn-sm ' + (inR ? 'btn-primary' : '') + '" data-put="' + i + '-R" style="padding:3px 7px">R</button>' +
            '</div>' +
          '</div>';
        }

        var guessOpts = '';
        for (var g = 0; g < count; g++) guessOpts += '<option value="' + g + '">#' + (g + 1) + '</option>';

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm ' + (mode === '8balls' ? 'btn-primary' : '') + '" data-mode="8balls">8 Balls (2 Weighings)</button>' +
            '<button type="button" class="btn btn-sm ' + (mode === '12coins' ? 'btn-primary' : '') + '" data-mode="12coins">12 Coins (3 Weighings)</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="weigh" ' + (!leftPan.length || !rightPan.length ? 'disabled' : '') + '>⚖️ Weigh Pans</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="clear">Clear Pans</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">New Secret</button>' +
            '<span class="badge ' + (weighings <= limit ? '' : 'badge-hard') + '">Weighings: ' + weighings + ' / ' + limit + '</span>' +
          '</div>' +
          '<div class="sim-stage">' +
            '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px">' +
              '<div class="stat-box" style="flex:1"><strong>Left Pan (' + leftPan.length + '):</strong> ' + (leftPan.length ? leftPan.map(function (i) { return '#' + (i + 1); }).join(', ') : 'empty') + '</div>' +
              '<div class="stat-box" style="flex:1"><strong>Right Pan (' + rightPan.length + '):</strong> ' + (rightPan.length ? rightPan.map(function (i) { return '#' + (i + 1); }).join(', ') : 'empty') + '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;margin-bottom:14px">' + itemsHtml + '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
              '<strong>Submit Guess:</strong>' +
              '<select id="bs-guess" class="select" style="width:auto">' + guessOpts + '</select>' +
              (mode === '12coins' ? '<select id="bs-dir" class="select" style="width:auto"><option value="1">Heavier</option><option value="-1">Lighter</option></select>' : '') +
              '<button type="button" class="btn btn-good btn-sm" data-act="guess">Check Answer</button>' +
              '<span id="bs-feedback" style="font-weight:700"></span>' +
            '</div>' +
          '</div>' +
          '<div class="sim-log">' + log.slice(0, 10).map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-mode]').forEach(function (b) {
          b.addEventListener('click', function () { newPuzzle(b.dataset.mode); });
        });
        container.querySelectorAll('[data-put]').forEach(function (b) {
          b.addEventListener('click', function () {
            var parts = b.dataset.put.split('-');
            assign(Number(parts[0]), parts[1]);
          });
        });
        container.querySelector('[data-act="weigh"]').addEventListener('click', weigh);
        container.querySelector('[data-act="clear"]').addEventListener('click', function () { leftPan = []; rightPan = []; render(); });
        container.querySelector('[data-act="reset"]').addEventListener('click', function () { newPuzzle(mode); });
        container.querySelector('[data-act="guess"]').addEventListener('click', function () {
          var g = Number(container.querySelector('#bs-guess').value);
          var dirEl = container.querySelector('#bs-dir');
          var d = dirEl ? Number(dirEl.value) : 1;
          var fb = container.querySelector('#bs-feedback');
          if (g === badIdx && d === badDir) {
            fb.style.color = 'var(--good)';
            fb.textContent = '🎉 Correct! #' + (badIdx + 1) + (badDir > 0 ? ' (Heavier)' : ' (Lighter)') + ' in ' + weighings + ' weighings!';
          } else {
            fb.style.color = 'var(--bad)';
            fb.textContent = 'Not quite — keep testing!';
          }
        });
      }

      newPuzzle('8balls');
      return function () {};
    }
  });
})(window);
