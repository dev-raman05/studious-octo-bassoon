(function (global) {
  'use strict';
  var PD = global.PD;

  PD.sims.register('burning-rope', {
    title: 'Non-Uniform Burning Ropes (45-Min Timer)',
    description: 'Each rope takes 60 minutes to burn end-to-end (possibly unevenly). Light ends of Rope A and Rope B to measure exactly 45 minutes.',
    mount: function (container) {
      var t = 0;
      var running = false;
      var timer = null;
      var ropes = [
        { name: 'Rope A', left: 0, right: 100, litL: false, litR: false },
        { name: 'Rope B', left: 0, right: 100, litL: false, litR: false },
      ];
      var log = ['Click "Light Left" or "Light Right" on either rope, then advance time!'];

      function stopAnim() {
        if (timer) { clearInterval(timer); timer = null; }
        running = false;
      }

      function reset() {
        stopAnim();
        t = 0;
        ropes = [
          { name: 'Rope A', left: 0, right: 100, litL: false, litR: false },
          { name: 'Rope B', left: 0, right: 100, litL: false, litR: false },
        ];
        log = ['Reset ropes to 0 min. Tip: light Rope A on BOTH ends + Rope B on ONE end at t=0.'];
        render();
      }

      function stepMinutes(dt) {
        for (var m = 0; m < dt; m++) {
          var anyBurning = false;
          ropes.forEach(function (r) {
            if (r.left >= r.right) return;
            var rate = (r.litL ? 1 : 0) + (r.litR ? 1 : 0);
            if (!rate) return;
            anyBurning = true;
            var step = 100 / 60;
            if (r.litL) r.left = Math.min(r.right, r.left + step);
            if (r.litR) r.right = Math.max(r.left, r.right - step);
            if (r.left >= r.right) {
              r.litL = false; r.litR = false;
              log.unshift('🔥 ' + r.name + ' finished burning completely at t = ' + (t + 1) + ' min!');
            }
          });
          if (!anyBurning) { stopAnim(); break; }
          t++;
        }
        render();
      }

      function runOptimal() {
        reset();
        ropes[0].litL = true;
        ropes[0].litR = true;
        ropes[1].litL = true;
        log.unshift('t=0: Lit Rope A (both ends) and Rope B (left end).');
        running = true;
        timer = setInterval(function () {
          if (t === 30 && ropes[1].left < ropes[1].right && !ropes[1].litR) {
            ropes[1].litR = true;
            log.unshift('t=30: Rope A finished! Immediately lit Rope B right end too.');
          }
          if (t >= 45 || (!ropes[0].litL && !ropes[0].litR && !ropes[1].litL && !ropes[1].litR)) {
            stopAnim();
            render();
            return;
          }
          stepMinutes(1);
        }, 120);
        render();
      }

      function render() {
        var rHtml = ropes.map(function (r, idx) {
          var done = r.left >= r.right;
          return '<div style="margin-bottom:14px">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
              '<strong>' + r.name + (done ? ' (Burned out)' : '') + '</strong>' +
              '<div style="display:flex;gap:6px">' +
                '<button type="button" class="btn btn-sm ' + (r.litL ? 'btn-warn' : '') + '" data-light="' + idx + '-L" ' + (done || r.litL ? 'disabled' : '') + '>' + (r.litL ? '🔥 Lit L' : 'Light Left') + '</button>' +
                '<button type="button" class="btn btn-sm ' + (r.litR ? 'btn-warn' : '') + '" data-light="' + idx + '-R" ' + (done || r.litR ? 'disabled' : '') + '>' + (r.litR ? '🔥 Lit R' : 'Light Right') + '</button>' +
              '</div>' +
            '</div>' +
            '<div style="height:18px;border-radius:999px;background:rgba(255,255,255,0.06);border:1px solid var(--border);position:relative;overflow:hidden">' +
              '<div style="position:absolute;top:0;bottom:0;left:' + r.left + '%;width:' + Math.max(0, r.right - r.left) + '%;background:linear-gradient(90deg,#f59e0b,#d97706);border-radius:999px"></div>' +
            '</div>' +
          '</div>';
        }).join('');

        container.innerHTML =
          '<div class="sim-controls">' +
            '<span class="badge ' + (t === 45 ? 'badge-solved' : 'badge-sim') + '">Clock: ' + t + ' min</span>' +
            '<button type="button" class="btn btn-sm" data-step="5">+5 min</button>' +
            '<button type="button" class="btn btn-sm" data-step="15">+15 min</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="opt">Animate 45-Min Solution</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Reset</button>' +
          '</div>' +
          '<div class="sim-stage">' + rHtml + '</div>' +
          '<div class="sim-log">' + log.slice(0, 10).map(PD.esc).join('<br>') + '</div>';

        container.querySelectorAll('[data-light]').forEach(function (b) {
          b.addEventListener('click', function () {
            var parts = b.dataset.light.split('-');
            var r = ropes[Number(parts[0])];
            if (parts[1] === 'L') r.litL = true;
            else r.litR = true;
            log.unshift('t=' + t + ': Lit ' + r.name + ' (' + parts[1] + ' end).');
            render();
          });
        });
        container.querySelectorAll('[data-step]').forEach(function (b) {
          b.addEventListener('click', function () { stopAnim(); stepMinutes(Number(b.dataset.step)); });
        });
        container.querySelector('[data-act="opt"]').addEventListener('click', runOptimal);
        container.querySelector('[data-act="reset"]').addEventListener('click', reset);
      }

      render();
      return stopAnim;
    }
  });
})(window);
