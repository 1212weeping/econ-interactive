/* ==========================================================
   树状图引擎（纯 SVG，数据驱动，横向树）
   - 根在左，枝叶向右生长
   - 折叠时重新布局（子树不占位）
   - 叶子可点击跳正文，分支可收起/展开
   ========================================================== */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var C = {
    line2: '#3a4f66',
    tx3: '#6b7d92',
    teal: '#69a8a1'
  };
  var LV_COL = ['#e2ebf5', '#a8c9c6', '#93a8bd', '#7f93a9', '#7286a0'];
  var LV_BG = ['#1b2b39', '#15222c', '#121c25', '#101821', '#0e151d'];
  var LV_BRD = ['#4a7a72', '#31514f', '#2b3d50', '#263546', '#22303c'];

  function E(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  var BW = 176, BH = 34, HX = 44, PAD = 14;
  var LEAF_H = BH + 10, GAP1 = 20, GAP2 = 9;

  // 折行：优先在空格/运算符处断开，避免把公式切碎
  function wrapLines(txt, maxChars) {
    var s = String(txt);
    if (s.length <= maxChars) return [s];
    var best = -1, bestScore = -1;
    for (var i = 4; i < Math.min(s.length - 1, maxChars + 5); i++) {
      var ch = s[i], sc = 0;
      if (ch === ' ') sc = 6;
      else if ('→⇒'.indexOf(ch) >= 0) sc = 5;
      else if ('＝=≠<＞'.indexOf(ch) >= 0) sc = 4;
      else if ('／/+＋'.indexOf(ch) >= 0) sc = 3;
      else if ('−-，、；：'.indexOf(ch) >= 0) sc = 2;
      if (sc > bestScore || (sc === bestScore && Math.abs(i - maxChars) < Math.abs(best - maxChars))) {
        bestScore = sc; best = i;
      }
    }
    if (bestScore >= 2) {
      var sp = s[best] === ' ';
      var a = s.slice(0, sp ? best : best + 1).trim();
      var b = s.slice(best + 1).trim();
      if (a && b) return [a, b];
    }
    return [s.slice(0, maxChars), s.slice(maxChars)];
  }

  function draw(root, collapsed) {
    var g = E('g', {});
    var edges = [], all = [];

    // 1) 高度（考虑折叠）
    function dfs(n, depth) {
      n._d = depth;
      all.push(n);
      var kids = n.children || [];
      n._open = kids.length > 0 && !collapsed[n.id];
      if (!n._open) { n._h = LEAF_H; return LEAF_H; }
      var gap = depth === 0 ? GAP1 : GAP2, h = 0;
      kids.forEach(function (k, i) { h += dfs(k, depth + 1); if (i) h += gap; });
      n._h = h;
      return h;
    }
    dfs(root, 0);

    var maxD = 0;
    all.forEach(function (n) { maxD = Math.max(maxD, n._d); });
    var W = maxD * (BW + HX) + BW + PAD * 2;
    var H = Math.max(root._h + PAD * 2, 160);
    function X(d) { return PAD + d * (BW + HX); }

    // 2) 放置
    function place(n, top) {
      n._x = X(n._d);
      n._y = top + n._h / 2 - BH / 2;
      if (!n._open) return;
      var y = top, gap = n._d === 0 ? GAP1 : GAP2;
      n.children.forEach(function (k, i) {
        place(k, y);
        y += k._h + gap;
        edges.push([n, k]);
      });
    }
    place(root, PAD);

    // 3) 连线
    edges.forEach(function (e) {
      var x1 = e[0]._x + BW, y1 = e[0]._y + BH / 2;
      var x2 = e[1]._x, y2 = e[1]._y + BH / 2;
      var mx = x1 + (x2 - x1) * 0.55;
      E('path', {
        d: 'M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2,
        fill: 'none', stroke: C.line2, 'stroke-width': 1.4, opacity: .8
      }, g);
    });

    // 4) 节点
    all.forEach(function (n) {
      var isRoot = n === root;
      var lvl = Math.min(n._d, LV_COL.length - 1);
      var box = E('g', { 'data-node': n.id, style: 'cursor:' + (n.jump || (n.children || []).length ? 'pointer' : 'default') }, g);
      E('rect', {
        x: n._x, y: n._y, width: BW, height: BH, rx: 8,
        fill: LV_BG[lvl], stroke: LV_BRD[lvl], 'stroke-width': isRoot ? 1.6 : 1.1
      }, box);

      var lines = wrapLines(n.label, 12);
      var fs = lines.length > 1 ? 11.5 : 12.6;
      var lh = fs + 4;
      var y0 = n._y + BH / 2 - (lines.length - 1) * lh / 2 + fs * 0.35;
      lines.forEach(function (ln, i) {
        E('text', {
          x: n._x + BW / 2, y: y0 + i * lh,
          fill: LV_COL[lvl], 'font-size': fs,
          'text-anchor': 'middle', 'font-weight': isRoot ? 600 : 400
        }, box).textContent = ln;
      });

      if (n.tag && !isRoot) {
        E('text', {
          x: n._x + 3, y: n._y - 4,
          fill: C.tx3, 'font-size': 8.5, 'letter-spacing': '.06em'
        }, box).textContent = n.tag;
      }
      if ((n.children || []).length) {
        E('text', {
          x: n._x + 7, y: n._y + BH - 7,
          fill: C.teal, 'font-size': 11, 'font-weight': 700
        }, box).textContent = collapsed[n.id] ? '+' : '−';
      }
      // 可跳转标记：右下角小圆点
      if (n.jump) {
        E('circle', { cx: n._x + BW - 7, cy: n._y + BH - 7, r: 2.2, fill: LV_BRD[lvl] }, box);
      }
    });

    return { g: g, W: W, H: H, all: all };
  }

  function mount(rootEl) {
    var jsonEl = document.getElementById(rootEl.getAttribute('data-tree'));
    if (!jsonEl) return;
    var data;
    try { data = JSON.parse(jsonEl.textContent); } catch (e) { return; }

    var body = rootEl.querySelector('.mtree-body');
    var ctl = rootEl.querySelector('.mtree-ctl');

    var svg = E('svg', { class: 'mtree-svg' });
    svg.style.fontFamily = "-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";
    body.appendChild(svg);

    var collapsed = {};
    var state = { W: 0, H: 0 };
    var scale = 1, minS = 0.35, maxS = 2.2, fit = 1;

    function applyScale() {
      svg.style.width = Math.round(state.W * scale) + 'px';
      svg.style.height = Math.round(state.H * scale) + 'px';
    }

    function jumpTo(id) {
      var t = document.getElementById(id);
      if (!t) return;
      // 目标被章节筛选藏起来了（比如关系树里点到别章）→ 交给 app.js 先切章
      if (getComputedStyle(t).display === 'none') {
        document.dispatchEvent(new CustomEvent('mtree:jump', { detail: id }));
        return;
      }
      t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      t.style.transition = 'background .5s';
      t.style.background = '#15262b';
      setTimeout(function () { t.style.background = ''; }, 900);
    }

    function redraw(keepScale) {
      svg.innerHTML = '';
      var res = draw(data, collapsed);
      state.W = res.W; state.H = res.H;
      svg.setAttribute('viewBox', '0 0 ' + res.W + ' ' + res.H);
      svg.appendChild(res.g);

      if (!keepScale) {
        // 按容器实际宽度算缩放，避免固定 700 估宽导致右侧大片空白
        var avail = Math.max(260, (body.clientWidth || 700) - 32);
        fit = Math.max(0.35, Math.min(1, avail / res.W));
        scale = fit;
      }
      applyScale();

      res.all.forEach(function (n) {
        var el = res.g.querySelector('[data-node="' + n.id + '"]');
        if (!el) return;
        el.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var hasKids = (n.children || []).length > 0;
          if (hasKids) {
            collapsed[n.id] = !collapsed[n.id];
            redraw(true);
          } else if (n.jump) {
            jumpTo(n.jump);
          }
        });
      });
    }

    // 默认折叠二级及以下：根 + 一级分支可见
    (function initCollapse() {
      (function walk(n) {
        var kids = n.children || [];
        if (n !== data && kids.length) collapsed[n.id] = true;
        kids.forEach(walk);
      })(data);
    })();

    redraw(false);

    if (ctl) {
      ctl.querySelectorAll('[data-tc]').forEach(function (b) {
        b.addEventListener('click', function () {
          var a = b.getAttribute('data-tc');
          if (a === 'all') { collapsed = {}; redraw(true); }
          else if (a === 'none') {
            (function walk(n) {
              var kids = n.children || [];
              if (n !== data && kids.length) collapsed[n.id] = true;
              kids.forEach(walk);
            })(data);
            redraw(true);
          }
          else if (a === 'in') { scale = Math.min(maxS, scale + 0.2); applyScale(); }
          else if (a === 'out') { scale = Math.max(minS, scale - 0.2); applyScale(); }
          else if (a === 'reset') { scale = fit; applyScale(); }
        });
      });
    }
  }

  function initAll() {
    document.querySelectorAll('.mtree[data-tree]').forEach(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
