/* Puzzle Dojo — Learning Framework, Techniques & Cheat Sheet View */
(function (global) {
  'use strict';
  var PD = global.PD;
  PD.views = PD.views || {};

  PD.views.learn = function (main, techniqueId) {
    var guide = global.PD_GUIDE || {};
    var list = global.PD_INDEX || [];

    if (techniqueId) {
      var tInfo = (guide.techniques || {})[techniqueId];
      var matching = list.filter(function (p) {
        return (p.techniques || []).indexOf(techniqueId) !== -1;
      });
      main.innerHTML = '';
      main.appendChild(PD.el('a', { className: 'btn btn-sm btn-ghost', href: '#/learn', style: 'margin-bottom:14px', text: '← Back to Learning Field Guide' }));

      if (!tInfo) {
        main.appendChild(PD.el('div', { className: 'card' }, [
          PD.el('h2', { text: 'Technique: ' + techniqueId }),
          PD.el('p', { className: 'muted', text: matching.length + ' puzzles tagged with this technique.' })
        ]));
      } else {
        var box = document.createElement('section');
        box.className = 'card reveal';
        box.innerHTML =
          '<span class="badge badge-sim" style="margin-bottom:8px">Problem-Solving Pattern</span>' +
          '<h1 class="grad-title" style="font-size:1.9rem">' + PD.esc(tInfo.name) + '</h1>' +
          '<p style="font-size:1.02rem">' + PD.esc(tInfo.approach) + '</p>' +
          '<div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:12px">' +
            '<div class="stat-box" style="flex:1;min-width:220px">' +
              '<div class="stat-lbl" style="margin-bottom:6px">🔍 Signal Words in Problems</div>' +
              '<div class="badges">' + (tInfo.signals || []).map(function (s) { return '<span class="badge">' + PD.esc(s) + '</span>'; }).join('') + '</div>' +
            '</div>' +
            '<div class="stat-box" style="flex:1;min-width:220px">' +
              '<div class="stat-lbl" style="margin-bottom:6px">✨ Classic Example</div>' +
              '<div>' + PD.esc(tInfo.example || '') + '</div>' +
            '</div>' +
          '</div>';
        main.appendChild(box);
      }

      main.appendChild(PD.el('h2', { className: 'section-title' }, 'Puzzles Using ' + (tInfo ? tInfo.name : techniqueId) + ' (' + matching.length + ')'));
      var grid = PD.el('div', { className: 'grid grid-3' });
      matching.forEach(function (p) { grid.appendChild(PD.views.puzzleCard(p)); });
      main.appendChild(grid);
      return;
    }

    // Full Learn Page
    main.innerHTML = '';
    main.appendChild(PD.el('h1', { className: 'grad-title', text: 'How to Crack Any Interview Puzzle' }));
    main.appendChild(PD.el('p', { className: 'muted', style: 'margin-top:0', text: 'A repeatable 7-step framework, interview communication playbook, math cheat sheet, and 21 reusable thinking patterns.' }));

    // 7-step framework
    main.appendChild(PD.el('h2', { className: 'section-title', text: '🧭 The 7-Step Solving Loop' }));
    var fwGrid = PD.el('div', { className: 'grid grid-4' });
    (guide.framework || []).forEach(function (f) {
      fwGrid.appendChild(PD.el('div', { className: 'card reveal' }, [
        PD.el('span', { className: 'badge badge-top', text: f.step }),
        PD.el('h3', { style: 'margin:8px 0 6px;font-size:1rem', text: f.title }),
        PD.el('p', { className: 'muted', style: 'margin:0;font-size:0.86rem', text: f.detail })
      ]));
    });
    main.appendChild(fwGrid);

    // Interview Tips
    main.appendChild(PD.el('h2', { className: 'section-title', text: '🎙 Interview Execution Playbook' }));
    var tipGrid = PD.el('div', { className: 'grid grid-2' });
    (guide.interviewTips || []).forEach(function (tip) {
      tipGrid.appendChild(PD.el('div', { className: 'card reveal' }, [
        PD.el('h3', { style: 'margin:0 0 6px;font-size:1.02rem', text: tip.title }),
        PD.el('p', { className: 'muted', style: 'margin:0;font-size:0.9rem', text: tip.body })
      ]));
    });
    main.appendChild(tipGrid);

    // Cheat Sheet
    main.appendChild(PD.el('h2', { className: 'section-title', text: '📐 Math & Information Theory Cheat Sheet' }));
    var csGrid = PD.el('div', { className: 'grid grid-3' });
    (guide.cheatSheet || []).forEach(function (sec) {
      var ul = PD.el('ul', { style: 'margin:8px 0 0;padding-left:18px;font-size:0.86rem' });
      sec.items.forEach(function (it) {
        ul.appendChild(PD.el('li', { style: 'margin-bottom:5px', text: it }));
      });
      csGrid.appendChild(PD.el('div', { className: 'card reveal' }, [
        PD.el('h3', { style: 'margin:0;font-size:1rem;color:var(--accent-2)', text: sec.title }),
        ul
      ]));
    });
    main.appendChild(csGrid);

    // Techniques taxonomy
    main.appendChild(PD.el('h2', { className: 'section-title', text: '🧠 21 Puzzle Techniques (Click to Drill)' }));
    var techCounts = {};
    list.forEach(function (p) {
      (p.techniques || []).forEach(function (t) { techCounts[t] = (techCounts[t] || 0) + 1; });
    });
    var tGrid = PD.el('div', { className: 'grid grid-3' });
    var techs = guide.techniques || {};
    Object.keys(techs).forEach(function (tid) {
      var t = techs[tid];
      var cnt = techCounts[tid] || 0;
      var card = PD.el('a', {
        className: 'card card-hover reveal',
        href: '#/learn/' + encodeURIComponent(tid),
        style: 'text-decoration:none;display:flex;flex-direction:column;gap:8px'
      }, [
        PD.el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px' }, [
          PD.el('strong', { style: 'color:var(--text)', text: t.name }),
          PD.el('span', { className: 'badge', text: cnt + ' puzzles' })
        ]),
        PD.el('p', { className: 'muted', style: 'margin:0;font-size:0.85rem', text: t.approach }),
        PD.el('div', { className: 'badges' }, (t.signals || []).slice(0, 3).map(function (s) {
          return PD.el('span', { className: 'badge', text: s });
        }))
      ]);
      tGrid.appendChild(card);
    });
    main.appendChild(tGrid);
  };
})(window);
