/* Puzzle Dojo Core Runtime — Classic global namespace (works on file:// & GitHub Pages) */
(function (global) {
  'use strict';

  var PD = (global.PD = global.PD || {});
  PD._content = PD._content || {};
  PD._contentCallbacks = PD._contentCallbacks || {};
  PD._sims = PD._sims || {};

  // Called by docs/data/content/<id>.js
  PD.content = function (id, data) {
    PD._content[id] = data;
    var cbs = PD._contentCallbacks[id];
    if (cbs && cbs.length) {
      delete PD._contentCallbacks[id];
      for (var i = 0; i < cbs.length; i++) {
        try { cbs[i](null, data); } catch (e) { console.error(e); }
      }
    }
  };

  PD.loadContent = function (id, cb) {
    if (PD._content[id]) {
      cb(null, PD._content[id]);
      return;
    }
    if (!PD._contentCallbacks[id]) {
      PD._contentCallbacks[id] = [];
      var script = document.createElement('script');
      script.src = 'data/content/' + encodeURIComponent(id) + '.js';
      script.async = true;
      script.onerror = function () {
        var list = PD._contentCallbacks[id] || [];
        delete PD._contentCallbacks[id];
        var err = new Error('Failed to load puzzle content: ' + id);
        for (var i = 0; i < list.length; i++) {
          try { list[i](err, null); } catch (e) { console.error(e); }
        }
      };
      document.head.appendChild(script);
    }
    PD._contentCallbacks[id].push(cb);
  };

  PD.sims = {
    register: function (id, spec) {
      PD._sims[id] = spec;
    },
    get: function (id) {
      return PD._sims[id] || null;
    },
    list: function () {
      return Object.keys(PD._sims).map(function (id) {
        return { id: id, spec: PD._sims[id] };
      });
    },
  };

  PD.esc = function (str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  PD.el = function (tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'className') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k === 'text') node.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'dataset' && typeof v === 'object') {
          for (var dk in v) node.dataset[dk] = v[dk];
        } else {
          node.setAttribute(k, v === true ? '' : String(v));
        }
      }
    }
    if (children != null) {
      var list = Array.isArray(children) ? children : [children];
      for (var i = 0; i < list.length; i++) {
        var ch = list[i];
        if (ch == null || ch === false) continue;
        if (typeof ch === 'string' || typeof ch === 'number') {
          node.appendChild(document.createTextNode(String(ch)));
        } else {
          node.appendChild(ch);
        }
      }
    }
    return node;
  };

  PD.formatDuration = function (sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  };

  // Category gradient + SVG thumbnail fallback
  var CAT_THEME = {
    'Analytical / Mathematical': ['#7c5cff', '#22d3ee', 'M18 46L30 22l12 24H18zm12-16l-6 12h12l-6-12z'],
    'Logical': ['#ec4899', '#8b5cf6', 'M30 16a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'],
    'Arrangement': ['#f59e0b', '#ef4444', 'M16 18h11v11H16V18zm17 0h11v11H33V18zM16 35h11v11H16V35zm17 0h11v11H33V35z'],
    'Shape-based': ['#10b981', '#06b6d4', 'M30 15l15 26H15L30 15z'],
    'Probability': ['#6366f1', '#ec4899', 'M18 18h24v24H18V18zm6 6a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm12 12a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm-6-6a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'],
    'Lateral Thinking': ['#f97316', '#facc15', 'M30 15a10 10 0 0 1 6 18v4H24v-4a10 10 0 0 1 6-18zm-4 26h8v3h-8v-3z'],
    'Estimation (Fermi)': ['#14b8a6', '#3b82f6', 'M16 42h28v3H16v-3zm4-10h5v8h-5v-8zm8-8h5v16h-5V24zm8-6h5v22h-5V18z'],
    'Programming Puzzles': ['#3b82f6', '#a855f7', 'M24 22l-8 8 8 8m12-16l8 8-8 8m-4-18l-4 20'],
    'Mechanical': ['#eab308', '#f97316', 'M30 22a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],
    'General': ['#64748b', '#94a3b8', 'M30 16a14 14 0 1 0 0 28 14 14 0 0 0 0-28z'],
  };

  PD.cardArtSvg = function (category, title) {
    var theme = CAT_THEME[category] || CAT_THEME['General'];
    var c1 = theme[0], c2 = theme[1], path = theme[2];
    var hash = 0;
    var s = String(title || category || '');
    for (var i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
    var deg = Math.abs(hash) % 360;
    return (
      '<svg class="card-art" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><linearGradient id="g' + Math.abs(hash) + '" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(' + (deg % 90) + ')">' +
      '<stop offset="0%" stop-color="' + c1 + '" stop-opacity="0.28"/>' +
      '<stop offset="100%" stop-color="' + c2 + '" stop-opacity="0.16"/>' +
      '</linearGradient></defs>' +
      '<rect width="60" height="60" rx="14" fill="url(#g' + Math.abs(hash) + ')"/>' +
      '<path d="' + path + '" fill="none" stroke="' + c1 + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  };

  // Homemade canvas confetti celebration
  PD.confetti = function () {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var colors = ['#7c5cff', '#22d3ee', '#10b981', '#f59e0b', '#ec4899', '#ffffff'];
    var parts = [];
    for (var i = 0; i < 95; i++) {
      parts.push({
        x: canvas.width * (0.2 + Math.random() * 0.6),
        y: canvas.height * 0.35,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 13 - 3,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        life: 0,
      });
    }
    var frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.vx *= 0.99;
        p.rot += p.vr;
        p.life++;
        var alpha = Math.max(0, 1 - p.life / 85);
        if (alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }
      if (alive && frame < 90) requestAnimationFrame(tick);
      else canvas.remove();
    }
    requestAnimationFrame(tick);
  };

  PD.byId = function (id) {
    var list = global.PD_INDEX || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  };
})(window);
