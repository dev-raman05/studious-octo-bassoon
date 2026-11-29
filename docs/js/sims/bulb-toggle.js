(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('bulb-toggle', {
    title: '100 Bulbs / Doors Divisor Visualizer',
    description: 'Animate passes 1..N toggling every k-th bulb. Watch why only perfect squares (1, 4, 9, 16, ...) remain ON at the end.',
    mount: function (container) {
      var n = 36;
      var pass = 0;
      var bulbs = new Array(n).fill(false);
      var timer = null;

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function reset() {
        stopAnim();
        pass = 0;
        bulbs = new Array(n).fill(false);
        render();
      }

      function doPass() {
        if (pass >= n) return;
        pass++;
        for (var i = pass; i <= n; i += pass) {
          bulbs[i - 1] = !bulbs[i - 1];
        }
        render();
      }

      function playAll() {
        stopAnim();
        if (pass >= n) reset();
        timer = setInterval(function () {
          if (pass >= n) { stopAnim(); return; }
          doPass();
        }, 120);
      }

      function render() {
        var onList = [];
        for (var i = 0; i < n; i++) if (bulbs[i]) onList.push(i + 1);
        var cells = bulbs.map(function (on, idx) {
          var num = idx + 1;
          var touched = pass > 0 && num % pass === 0;
          var isSq = Math.sqrt(num) % 1 === 0;
          return '<div style="padding:6px 2px;border-radius:8px;text-align:center;font-size:0.78rem;font-weight:700;border:1px solid ' +
            (touched ? 'var(--accent-2)' : isSq && pass === n ? 'var(--good)' : 'var(--border)') +
            ';background:' + (on ? 'rgba(250,204,21,0.25)' : 'var(--surface)') + ';color:' + (on ? '#fde047' : 'var(--muted)') + '">' +
            (on ? '💡' : '·') + ' ' + num + '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<label style="font-size:0.85rem">Bulbs N: <select id="b-n" class="select" style="width:auto;display:inline-block">' +
              [16, 25, 36, 64, 100].map(function (v) { return '<option value="' + v + '"' + (v === n ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
            '</select></label>' +
            '<button type="button" class="btn btn-sm" data-act="step" ' + (pass >= n ? 'disabled' : '') + '>Pass ' + (pass + 1) + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="play">Animate All Passes</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
            '<span class="badge">Pass ' + pass + '/' + n + ' · ON: ' + onList.length + '</span>' +
          '</div>' +
          '<div class="sim-stage"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:5px">' + cells + '</div></div>' +
          '<div class="sim-log">Currently ON (' + onList.length + '): ' + (onList.length ? onList.join(', ') : 'none') + '. Every non-square has paired divisors (d, k/d) that cancel out; only perfect squares have an odd number of divisors!</div>';

        container.querySelector('#b-n').addEventListener('change', function (e) {
          n = Number(e.target.value);
          reset();
        });
        container.querySelector('[data-act="step"]').addEventListener('click', function () { stopAnim(); doPass(); });
        container.querySelector('[data-act="play"]').addEventListener('click', playAll);
        container.querySelector('[data-act="reset"]').addEventListener('click', reset);
      }

      render();
      return stopAnim;
    }
  });
})(window);
