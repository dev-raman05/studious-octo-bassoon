(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('hat-parity', {
    title: 'Prisoners Red/Black Hat Parity Protocol',
    description: 'Watch how the back-most prisoner sacrifices a 50/50 guess to broadcast the parity of black hats ahead, saving 100% of the remaining line.',
    mount: function (container) {
      var n = 10;
      var hats = [];
      var guesses = [];
      var stepIdx = 0;

      function generate() {
        hats = [];
        for (var i = 0; i < n; i++) hats.push(Math.random() < 0.5 ? 'B' : 'R'); // 0 = back (tallest), n-1 = front
        guesses = new Array(n).fill(null);
        stepIdx = 0;
        render();
      }

      function step() {
        if (stepIdx >= n) return;
        // Prisoner at stepIdx sees hats[stepIdx+1 .. n-1]
        var seenBlack = 0;
        for (var j = stepIdx + 1; j < n; j++) if (hats[j] === 'B') seenBlack++;
        var parityAhead = seenBlack % 2; // 1 = odd black hats ahead, 0 = even

        if (stepIdx === 0) {
          guesses[0] = parityAhead === 1 ? 'B' : 'R';
        } else {
          // Compare parity announced by prisoner 0 with heard Black guesses (1..stepIdx-1) + seenBlack ahead
          var parity0 = guesses[0] === 'B' ? 1 : 0;
          var heardBlack = 0;
          for (var k = 1; k < stepIdx; k++) if (guesses[k] === 'B') heardBlack++;
          var myBit = (parity0 ^ (heardBlack % 2) ^ parityAhead) & 1;
          guesses[stepIdx] = myBit === 1 ? 'B' : 'R';
        }
        stepIdx++;
        render();
      }

      function runAll() {
        while (stepIdx < n) step();
      }

      function render() {
        var survived = 0;
        for (var i = 0; i < stepIdx; i++) if (guesses[i] === hats[i]) survived++;

        var lineHtml = hats.map(function (h, i) {
          var g = guesses[i];
          var ok = g && g === h;
          return '<div style="padding:8px 6px;border-radius:10px;text-align:center;min-width:64px;border:1px solid ' +
            (g ? (ok ? 'var(--good)' : 'var(--bad)') : 'var(--border)') + ';background:var(--surface)">' +
            '<div style="font-size:0.75rem" class="muted">P' + (i + 1) + (i === 0 ? ' (Back)' : i === n - 1 ? ' (Front)' : '') + '</div>' +
            '<div style="font-size:1.2rem;margin:3px 0">' + (h === 'B' ? '🎩' : '⛑️') + '</div>' +
            '<div style="font-size:0.78rem;font-weight:700">' + h + '</div>' +
            '<div style="font-size:0.72rem;color:' + (g ? (ok ? 'var(--good)' : 'var(--bad)') : 'var(--muted)') + '">' + (g ? 'Said: ' + g : '...') + '</div>' +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<button type="button" class="btn btn-sm" data-act="step" ' + (stepIdx >= n ? 'disabled' : '') + '>Next Prisoner (' + stepIdx + '/' + n + ')</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="all">Run Entire Line</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">New Random Hats</button>' +
            '<span class="badge badge-solved">Saved: ' + survived + ' / ' + stepIdx + '</span>' +
          '</div>' +
          '<div class="sim-stage"><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">' + lineHtml + '</div></div>' +
          '<div class="sim-log">P1 counts black hats ahead (odd → says "B", even → says "R"). Every later prisoner knows the initial parity + all guesses between P1 and themselves + all black hats ahead, uniquely deducing their own hat via XOR parity!</div>';

        container.querySelector('[data-act="step"]').addEventListener('click', step);
        container.querySelector('[data-act="all"]').addEventListener('click', runAll);
        container.querySelector('[data-act="reset"]').addEventListener('click', generate);
      }

      generate();
      return function () {};
    }
  });
})(window);
