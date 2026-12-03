/* ==========================================================
   第2–3章 动画图解引擎（纯 SVG，无依赖）
   ========================================================== */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var C = {
    axis: '#3a4f66', grid: '#1a2632', tx: '#93a4b8', tx2: '#6b7d92', tx3: '#8798ac',
    gold: '#d0a25f', teal: '#69a8a1', blue: '#6f9ed6', red: '#d07c6d',
    green: '#6fae88', gray: '#8fa1b6', purple: '#a08cc4', pink: '#c98f9b'
  };

  function E(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function TX(parent, x, y, s, o) {
    o = o || {};
    var n = E('text', {
      x: x, y: y, fill: o.fill || C.tx, 'font-size': o.fs || 11,
      'text-anchor': o.a || 'start', 'font-weight': o.w || 400,
      opacity: o.op == null ? 1 : o.op
    }, parent);
    n.textContent = s;
    return n;
  }
  function LN(p, x1, y1, x2, y2, o) {
    o = o || {};
    return E('line', {
      x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.c || C.axis,
      'stroke-width': o.w || 1.4, 'stroke-dasharray': o.d || '',
      'stroke-linecap': 'round', opacity: o.op == null ? 1 : o.op
    }, p);
  }
  function smooth(pts) {
    if (pts.length < 3) return 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join('L');
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function frame(svg, o) {
    var g = E('g', {}, svg), x = o.x, y = o.y, w = o.w, h = o.h, xmax = o.xmax, ymax = o.ymax;
    function X(v) { return x + v / xmax * w; }
    function Y(v) { return y + h - v / ymax * h; }
    (o.xticks || []).forEach(function (v) {
      E('line', { x1: X(v), y1: y, x2: X(v), y2: y + h, stroke: C.grid, 'stroke-width': 1 }, g);
      TX(g, X(v), y + h + 15, v, { fs: 10, fill: C.tx2, a: 'middle' });
    });
    (o.yticks || []).forEach(function (v) {
      E('line', { x1: x, y1: Y(v), x2: x + w, y2: Y(v), stroke: C.grid, 'stroke-width': 1 }, g);
      TX(g, x - 7, Y(v) + 3.5, v, { fs: 10, fill: C.tx2, a: 'end' });
    });
    E('line', { x1: x, y1: y + h, x2: x + w + 14, y2: y + h, stroke: C.axis, 'stroke-width': 1.2 }, g);
    E('line', { x1: x, y1: y + h, x2: x, y2: y - 10, stroke: C.axis, 'stroke-width': 1.2 }, g);
    E('path', { d: 'M' + (x + w + 14) + ' ' + (y + h) + 'l-7 -3.5v7z', fill: C.axis }, g);
    E('path', { d: 'M' + x + ' ' + (y - 10) + 'l-3.5 7h7z', fill: C.axis }, g);
    if (o.xlab) TX(g, x + w + 22, y + h + 15, o.xlab, { fs: 11.5, fill: C.tx });
    if (o.ylab) TX(g, x - 2, y - 14, o.ylab, { fs: 11.5, fill: C.tx, a: 'middle' });
    return { X: X, Y: Y, g: g, x: x, y: y, w: w, h: h };
  }
  function dot(p, x, y, col, r) {
    return E('circle', { cx: x, cy: y, r: r || 4, fill: col, stroke: '#0d151e', 'stroke-width': 1.5 }, p);
  }
  function lbl(p, x, y, s, col, anchor) {
    var t = TX(p, x, y, s, { fs: 11, fill: col || C.tx3, a: anchor || 'start', w: 600 });
    t.setAttribute('paint-order', 'stroke');
    t.setAttribute('stroke', '#0d151e');
    t.setAttribute('stroke-width', '3');
    return t;
  }

  var FIGS = {};

  /* ---------------- 图 1：TU / MU ---------------- */
  FIGS.tu = {
    w: 820, h: 400, dur: 7000, t0: 3/7,
    anim: { k: 'q', from: 0, to: 7 },
    params: [{ k: 'q', label: '已吃（盒）', min: 0, max: 7, step: 1, v: 0 }],
    build: function (svg, P) {
      var TU = [0, 10, 18, 24, 28, 30, 30, 29], MU = [null, 10, 8, 6, 4, 2, 0, -1];
      var A = { x: 80, y: 38, w: 660, h: 150 }, B = { x: 80, y: 232, w: 660, h: 104 };
      var gA = E('g', {}, svg), gB = E('g', {}, svg);
      var X = function (q) { return A.x + q / 8 * A.w; };
      var YA = function (u) { return A.y + A.h - u / 32 * A.h; };
      var YB = function (m) { return B.y + B.h - (m + 3) / 13 * B.h; };
      // 网格
      [0, 8, 16, 24, 32].forEach(function (v) { LN(gA, A.x, YA(v), A.x + A.w, YA(v), { c: C.grid, w: 1 }); TX(gA, A.x - 8, YA(v) + 3, v, { fs: 9.5, fill: C.tx2, a: 'end' }); });
      [0, 2, 4, 6, 8].forEach(function (q) { LN(gA, X(q), A.y, X(q), A.y + A.h, { c: C.grid, w: 1 }); });
      LN(gA, A.x, A.y + A.h, A.x + A.w + 12, A.y + A.h, { c: C.axis, w: 1.2 });
      LN(gA, A.x, A.y + A.h, A.x, A.y - 8, { c: C.axis, w: 1.2 });
      TX(gA, A.x - 2, A.y - 12, 'TU', { fs: 11.5, fill: C.gold, w: 700 });
      TX(gA, A.x + A.w + 14, A.y + A.h + 4, 'Q', { fs: 11, fill: C.tx2 });
      // MU 面板
      [ -2, 0, 4, 8, 12].forEach(function (v) { if (v >= -3) { LN(gB, B.x, YB(v), B.x + B.w, YB(v), { c: v === 0 ? '#2e4155' : C.grid, w: 1 }); TX(gB, B.x - 8, YB(v) + 3, v, { fs: 9.5, fill: C.tx2, a: 'end' }); } });
      for (var q = 0; q <= 8; q++) LN(gB, X(q), B.y - 6, X(q), B.y + B.h, { c: C.grid, w: 1 });
      LN(gB, B.x, B.y + B.h, B.x + B.w + 12, B.y + B.h, { c: C.axis, w: 1.2 });
      LN(gB, B.x, B.y + B.h, B.x, B.y - 8, { c: C.axis, w: 1.2 });
      TX(gB, B.x - 2, B.y - 12, 'MU', { fs: 11.5, fill: C.teal, w: 700 });
      TX(gB, B.x + B.w + 14, B.y + B.h + 4, 'Q', { fs: 11, fill: C.tx2 });
      // TU 曲线（单独一个组，便于用裁剪做"逐盒展开"）
      var gTU = E('g', {}, svg);
      var pts = TU.map(function (v, i) { return [X(i), YA(v)]; });
      E('path', { d: smooth(pts), fill: 'none', stroke: C.gold, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, gTU);
      var cp = E('clipPath', { id: 'tuclip' }, svg);
      var cprect = E('rect', { x: A.x - 4, y: A.y - 24, width: 0, height: A.h + 48 }, cp);
      gTU.setAttribute('clip-path', 'url(#tuclip)');
      // MU 柱与折线
      var bars = [], dots = [];
      for (var i = 1; i <= 7; i++) {
        var h = YB(0) - YB(MU[i]);
        var r = E('rect', { x: X(i) - 17, y: Math.min(YB(0), YB(MU[i])), width: 34, height: Math.abs(h), rx: 2, fill: MU[i] < 0 ? '#8a4f47' : '#2b5c58', opacity: 0 }, gB);
        bars.push(r);
        dots.push(dot(gB, X(i), YB(MU[i]), MU[i] < 0 ? C.red : C.teal, 3.2));
      }
      var muPts = [];
      for (var i = 1; i <= 7; i++) muPts.push([X(i), YB(MU[i])]);
      var muLine = E('path', { d: smooth(muPts), fill: 'none', stroke: C.teal, 'stroke-width': 1.8, opacity: .85 }, gB);
      // 游标
      var vline = LN(svg, 0, 0, 0, 0, { c: '#4a6b86', w: 1, d: '4 4' });
      var dA = dot(svg, 0, 0, C.gold, 4.5), dB = dot(svg, 0, 0, C.teal, 4.5);
      var tagA = lbl(svg, 0, 0, '', C.gold), tagB = lbl(svg, 0, 0, '', C.teal);
      var ann = lbl(svg, X(6) + 8, YA(30) - 10, 'MU＝0，TU 到顶', C.tx3);
      ann.setAttribute('opacity', 0);

      return {
        render: function (t) {
          var q = P.q;
          cprect.setAttribute('width', Math.max(0, X(q) - A.x + 4));
          for (var i = 1; i <= 7; i++) {
            bars[i - 1].setAttribute('opacity', q >= i ? 1 : 0);
            dots[i - 1].setAttribute('opacity', q >= i ? 1 : 0);
          }
          var mx = X(q), tu = TU[q] || 0, mu = (q >= 1 ? MU[q] : null);
          vline.setAttribute('x1', mx); vline.setAttribute('x2', mx);
          vline.setAttribute('y1', A.y - 4); vline.setAttribute('y2', B.y + B.h);
          vline.setAttribute('opacity', q > 0 ? .75 : 0);
          dA.setAttribute('cx', mx); dA.setAttribute('cy', YA(tu)); dA.setAttribute('opacity', q > 0 ? 1 : 0);
          dB.setAttribute('cx', mx); dB.setAttribute('cy', YB(mu == null ? 0 : mu)); dB.setAttribute('opacity', q > 0 ? 1 : 0);
          tagA.setAttribute('x', mx + 8); tagA.setAttribute('y', YA(tu) - 8);
          tagA.textContent = q > 0 ? 'TU=' + tu : '';
          tagB.setAttribute('x', mx + 8); tagB.setAttribute('y', YB(mu == null ? 0 : mu) + (mu < 0 ? 14 : -8));
          tagB.textContent = q > 0 ? 'MU=' + mu : '';
          ann.setAttribute('opacity', q >= 6 ? 1 : 0);
        },
        info: function () {
          var q = P.q, tu = TU[q] || 0, mu = q >= 1 ? MU[q] : null;
          var msg;
          if (q === 0) msg = '还没开始吃：TU＝0，MU 无从谈起。';
          else if (mu > 0) msg = 'MU＝' + mu + ' ＞ 0，TU 还在上升；但 MU 比上一盒小 ⇒ TU 上升得越来越慢。';
          else if (mu === 0) msg = 'MU＝0：这是 TU 的最高点（30）。再吃一盒就要倒扣了。';
          else msg = 'MU＝' + mu + ' ＜ 0：总效用反而从 30 降到 29 —— 边际量为负，总量必降。';
          return '<b>第 ' + q + ' 盒</b>　TU＝<span class="k">' + tu + '</span>　MU＝<span class="k">' + (mu == null ? '—' : mu) + '</span>　' + msg;
        }
      };
    }
  };

  /* ---------------- 图 2：无差异曲线 + MRS ---------------- */
  FIGS.ic = {
    w: 820, h: 420, dur: 7000, t0: 0.55,
    anim: { k: 'q1', from: 1.8, to: 8 },
    params: [
      { k: 'q1', label: '奶茶 Q₁', min: 1.5, max: 8, step: 0.1, v: 1.8 },
      { k: 'u0', label: '效用水平 U₀', min: 24, max: 48, step: 1, v: 36 }
    ],
    build: function (svg, P, ctx) {
      var F = frame(svg, { x: 78, y: 40, w: 650, h: 320, xmax: 9, ymax: 9, xticks: [0, 2, 4, 6, 8], yticks: [0, 2, 4, 6, 8], xlab: 'Q₁ 奶茶', ylab: 'Q₂ 咖啡' });
      var g = F.g;
      // U ＝ Q₁·Q₂（效用水平），故 Q₂ ＝ U / Q₁
      function dOf(U) {
        var pts = [];
        for (var q = 0.85; q <= 8.95; q += 0.12) {
          var v = U / q;
          if (v <= 8.95) pts.push([F.X(q), F.Y(v)]);
        }
        return smooth(pts);
      }
      var g1 = E('path', { d: dOf(P.u0 * 0.62), fill: 'none', stroke: C.gray, 'stroke-width': 1.4, opacity: .18 }, g);
      var main = E('path', { d: dOf(P.u0), fill: 'none', stroke: C.teal, 'stroke-width': 2.6 }, g);
      var g2 = E('path', { d: dOf(P.u0 * 1.24), fill: 'none', stroke: C.gray, 'stroke-width': 1.4, opacity: .18 }, g);
      var tan = LN(g, 0, 0, 0, 0, { c: C.gold, w: 1.6, d: '6 4' });
      var pt = dot(g, 0, 0, C.teal, 5.5);
      var tag = lbl(g, 0, 0, '', C.gold);
      var v1 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var v2 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var uTag = TX(g, 0, 0, '', { fs: 11, fill: C.teal, w: 600, a: 'end' });
      var note = TX(g, F.x + 14, F.y + F.h - 10, '曲线越来越平 ⇒ MRS 递减 ⇒ 凸向原点', { fs: 11.5, fill: C.tx3 });

      return {
        render: function () {
          var U = P.u0, q = P.q1;
          var qMin = U / 8.75;              // 保证点落在图内（Q₂ ≤ 8.75）
          if (q < qMin) { q = Math.ceil(qMin * 10) / 10; if (ctx && ctx.setParam) ctx.setParam('q1', q); else P.q1 = q; }
          var v = U / q;
          main.setAttribute('d', dOf(U));
          g1.setAttribute('d', dOf(U * 0.62));
          g2.setAttribute('d', dOf(U * 1.24));
          var x0 = F.X(q), y0 = F.Y(v);
          var mrs = U / (q * q);
          pt.setAttribute('cx', x0); pt.setAttribute('cy', y0);
          var L = Math.min(1.15, q * 0.45);
          tan.setAttribute('x1', F.X(q - L)); tan.setAttribute('y1', F.Y(v + mrs * L));
          tan.setAttribute('x2', F.X(q + L)); tan.setAttribute('y2', F.Y(v - mrs * L));
          v1.setAttribute('x1', x0); v1.setAttribute('y1', y0); v1.setAttribute('x2', x0); v1.setAttribute('y2', F.y + F.h);
          v2.setAttribute('x1', F.x); v2.setAttribute('y1', y0); v2.setAttribute('x2', x0); v2.setAttribute('y2', y0);
          tag.setAttribute('x', x0 + 10); tag.setAttribute('y', y0 - 12);
          tag.textContent = 'MRS＝' + mrs.toFixed(2);
          uTag.setAttribute('x', F.X(U / 8.75) + 8);
          uTag.setAttribute('y', F.Y(8.75) - 6);
          uTag.setAttribute('text-anchor', 'end');
          uTag.textContent = 'U₀＝' + U + '（Q₁·Q₂）';
        },
        info: function () {
          var U = P.u0, q = P.q1, v = U / q, mrs = U / (q * q);
          return '组合 (Q₁, Q₂)＝(<span class="k">' + q.toFixed(1) + '</span>, <span class="k">' + v.toFixed(2) + '</span>)　' +
            '切线斜率 ＝ −' + mrs.toFixed(2) + ' ⇒ MRS₁₂＝<span class="k">' + mrs.toFixed(2) + '</span>。' +
            'Q₁ 越多，能替代的 Q₂ 越少 —— 这就是 MRS 递减。';
        }
      };
    }
  };

  /* ---------------- 图 3：预算线 ---------------- */
  FIGS.budget = {
    w: 820, h: 400, dur: 5000,
    params: [
      { k: 'm', label: '收入 m', min: 72, max: 216, step: 6, v: 144, unit: ' 元' },
      { k: 'p1', label: '奶茶 P₁', min: 4, max: 16, step: 1, v: 8, unit: ' 元' },
      { k: 'p2', label: '咖啡 P₂', min: 6, max: 24, step: 1, v: 12, unit: ' 元' }
    ],
    buttons: [
      { label: '收入 144→180', set: { m: 180, p1: 8, p2: 12 } },
      { label: '奶茶 8→4', set: { m: 144, p1: 4, p2: 12 } },
      { label: '全部 ×1.25', set: { m: 180, p1: 10, p2: 15 } },
      { label: '重置', set: { m: 144, p1: 8, p2: 12 } }
    ],
    build: function (svg, P) {
      var F = frame(svg, { x: 78, y: 36, w: 650, h: 310, xmax: 40, ymax: 24, xticks: [0, 10, 20, 30, 40], yticks: [0, 6, 12, 18, 24], xlab: 'Q₁ 奶茶（杯）', ylab: 'Q₂ 咖啡（杯）' });
      var g = F.g;
      var base = LN(g, 0, 0, 0, 0, { c: C.blue, w: 1.5, op: .5 });
      var cur = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.6 });
      var pA = dot(g, 0, 0, C.blue, 3.4), pB = dot(g, 0, 0, C.blue, 3.4);
      var tA = lbl(g, 0, 0, '', C.blue), tB = lbl(g, 0, 0, '', C.blue);
      var tEq = TX(g, F.x + 14, F.y + 26, '', { fs: 13, fill: C.tx });
      var tSlope = TX(g, F.x + 14, F.y + 46, '', { fs: 12, fill: C.tx3 });
      var tArea = TX(g, F.x + 14, F.y + 66, '', { fs: 12, fill: C.tx3 });
      var bad = TX(g, F.x + F.w - 10, F.y + 26, '', { fs: 12, fill: C.gold, a: 'end', w: 600 });

      function drawBase() {
        var x0 = 144 / 8, y0 = 144 / 12;
        base.setAttribute('x1', F.X(0)); base.setAttribute('y1', F.Y(y0));
        base.setAttribute('x2', F.X(x0)); base.setAttribute('y2', F.Y(0));
        pA.setAttribute('cx', F.X(x0)); pA.setAttribute('cy', F.Y(0));
        pB.setAttribute('cx', F.X(0)); pB.setAttribute('cy', F.Y(y0));
        tA.setAttribute('x', F.X(x0) + 6); tA.setAttribute('y', F.Y(0) + 16); tA.textContent = '18';
        tB.setAttribute('x', F.X(0) + 6); tB.setAttribute('y', F.Y(y0) - 6); tB.textContent = '12';
        tA.setAttribute('opacity', .55); tB.setAttribute('opacity', .55);
      }
      return {
        render: function () {
          drawBase();
          var x0 = P.m / P.p1, y0 = P.m / P.p2;
          cur.setAttribute('x1', F.X(0)); cur.setAttribute('y1', F.Y(y0));
          cur.setAttribute('x2', F.X(x0)); cur.setAttribute('y2', F.Y(0));
          tEq.textContent = P.p1 + 'Q₁ + ' + P.p2 + 'Q₂ = ' + P.m;
          tSlope.textContent = '斜率 = −P₁/P₂ = −' + (P.p1 / P.p2).toFixed(2) + '　横截距 ' + x0.toFixed(1) + '　纵截距 ' + y0.toFixed(1);
          var same = (P.m === 180 && P.p1 === 10 && P.p2 === 15);
          tArea.textContent = '线上＝钱刚好花完；线内＝还有钱没花；线外＝买不起';
          bad.textContent = same ? '⚠ 收入与价格同比例上涨：线一动不动' : '';
        },
        info: function () {
          var x0 = P.m / P.p1, y0 = P.m / P.p2;
          var d = (P.m === 180 && P.p1 === 10 && P.p2 === 15) ? '所有价格与收入同比例 ×1.25，t 全部约掉，预算集不变——这就是"名义变量同比例变动没有实际影响"。' :
            (P.p1 === 4 ? '只有 P₁ 下降：线绕纵截距外转，斜率变平，横截距从 18 扩到 ' + x0.toFixed(0) + '。' :
              (P.m === 180 ? '只有 m 增加：整条线平行外移，斜率不变。' : '当前预算线：' + P.p1 + 'Q₁ + ' + P.p2 + 'Q₂ = ' + P.m + '。'));
          return d;
        }
      };
    }
  };

  /* ---------------- 图 4：消费者均衡 + 收入扩展线 ---------------- */
  FIGS.eq = {
    w: 820, h: 410, dur: 6500, t0: 0.5,
    anim: { k: 'm', from: 96, to: 192 },
    params: [{ k: 'm', label: '收入 m', min: 96, max: 192, step: 8, v: 96, unit: ' 元' }],
    build: function (svg, P) {
      var F = frame(svg, { x: 78, y: 36, w: 650, h: 320, xmax: 26, ymax: 17, xticks: [0, 6, 12, 18, 24], yticks: [0, 4, 8, 12, 16], xlab: 'Q₁ 奶茶', ylab: 'Q₂ 咖啡' });
      var g = F.g;
      function ic(U, col, op, w) {
        var pts = [];
        for (var q = 0.7; q <= 25; q += 0.4) {
          var v = U * U / q;
          if (v <= 16.6) pts.push([F.X(q), F.Y(v)]);
        }
        return E('path', { d: smooth(pts), fill: 'none', stroke: col, 'stroke-width': w || 2.2, opacity: op == null ? 1 : op }, g);
      }
      var ics = [ic(6, C.gray, .16, 1.4), ic(9, C.gray, .16, 1.4), ic(12, C.gray, .16, 1.4)];
      var thisIC = ic(9, C.teal, 1, 2.6);
      var bud = LN(g, 0, 0, 0, 0, { c: C.blue, w: 2.4 });
      var path = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2, d: '6 4' });
      var p1 = dot(g, 0, 0, C.blue, 3.4), p2 = dot(g, 0, 0, C.blue, 3.4);
      var pt = dot(g, 0, 0, C.gold, 5.4);
      var tag = lbl(g, 0, 0, '', C.gold);
      var v1 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var v2 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var eqTag = TX(g, F.x + 14, F.y + 24, '', { fs: 13, fill: C.tx });
      var pathTag = TX(g, F.X(14.5), F.Y(11.2), '收入-消费扩展线', { fs: 11.5, fill: C.gold, w: 600 });

      return {
        render: function () {
          var m = P.m, T = m / 16, Cq = m / 24, U = Math.sqrt(T * Cq);
          // 当前无差异曲线
          var pts = [];
          for (var q = 0.7; q <= 25; q += 0.3) {
            var v = U * U / q;
            if (v <= 16.6) pts.push([F.X(q), F.Y(v)]);
          }
          thisIC.setAttribute('d', smooth(pts));
          bud.setAttribute('x1', F.X(0)); bud.setAttribute('y1', F.Y(m / 12));
          bud.setAttribute('x2', F.X(m / 8)); bud.setAttribute('y2', F.Y(0));
          p1.setAttribute('cx', F.X(m / 8)); p1.setAttribute('cy', F.Y(0));
          p2.setAttribute('cx', F.X(0)); p2.setAttribute('cy', F.Y(m / 12));
          var x0 = F.X(T), y0 = F.Y(Cq);
          pt.setAttribute('cx', x0); pt.setAttribute('cy', y0);
          v1.setAttribute('x1', x0); v1.setAttribute('y1', y0); v1.setAttribute('x2', x0); v1.setAttribute('y2', F.y + F.h);
          v2.setAttribute('x1', F.x); v2.setAttribute('y1', y0); v2.setAttribute('x2', x0); v2.setAttribute('y2', y0);
          tag.setAttribute('x', x0 + 9); tag.setAttribute('y', y0 - 10);
          tag.textContent = 'E(' + T.toFixed(1) + ', ' + Cq.toFixed(1) + ')';
          path.setAttribute('x1', F.X(0)); path.setAttribute('y1', F.Y(0));
          path.setAttribute('x2', F.X(13.4)); path.setAttribute('y2', F.Y(13.4 * 2 / 3));
          eqTag.textContent = '8Q₁ + 12Q₂ = ' + m + '　⇒　Q₁=' + T.toFixed(1) + '，Q₂=' + Cq.toFixed(1);
        },
        info: function () {
          return '收入 <span class="k">' + P.m + ' 元</span>：均衡在 Q₁＝' + (P.m / 16).toFixed(1) + '、Q₂＝' + (P.m / 24).toFixed(1) +
            '。收入提高时两个量同比例增加，切点沿一条过原点的射线移动 —— 这条轨迹就是扩展线。';
        }
      };
    }
  };

  /* ---------------- 图 5：价格扩展线 → 需求曲线 ---------------- */
  FIGS.pcc = {
    w: 820, h: 490, dur: 7000, t0: 0.5,
    anim: { k: 'p1', from: 12, to: 4 },
    params: [{ k: 'p1', label: '奶茶价格 P₁', min: 4, max: 12, step: 0.5, v: 12, unit: ' 元' }],
    build: function (svg, P) {
      var T = frame(svg, { x: 78, y: 34, w: 600, h: 224, xmax: 40, ymax: 14, xticks: [0, 10, 20, 30, 40], yticks: [0, 4, 8, 12], xlab: 'Q₁ 奶茶', ylab: 'Q₂' });
      var B = frame(svg, { x: 78, y: 318, w: 600, h: 130, xmax: 40, ymax: 14, xticks: [0, 10, 20, 30, 40], yticks: [0, 4, 8, 12], xlab: 'Q₁ 奶茶', ylab: 'P₁' });
      TX(svg, 700, 150, '上：Q₁–Q₂ 平面', { fs: 11, fill: C.tx2 });
      TX(svg, 700, 166, '价格扩展线', { fs: 11, fill: C.gold });
      TX(svg, 700, 400, '下：Q₁–P₁ 平面', { fs: 11, fill: C.tx2 });
      TX(svg, 700, 416, '需求曲线', { fs: 11, fill: C.teal });

      var budgetLines = [], pts = [], demPts = [], demDots = [];
      [12, 8, 6, 4].forEach(function (p, i) {
        budgetLines.push(E('line', { x1: 0, y1: 0, x2: 0, y2: 0, stroke: C.blue, 'stroke-width': 1.5, opacity: .45 }, T.g));
      });
      // 需求曲线 Q=72/P
      var dpts = [];
      for (var q = 6; q <= 36; q += 0.5) dpts.push([B.X(q), B.Y(72 / q)]);
      E('path', { d: smooth(dpts), fill: 'none', stroke: C.teal, 'stroke-width': 2.4 }, B.g);
      for (var i = 0; i < 4; i++) demDots.push(dot(B.g, 0, 0, C.teal, 3.4));
      var curB = LN(T.g, 0, 0, 0, 0, { c: C.gold, w: 2.4 });
      var curP = dot(T.g, 0, 0, C.gold, 5);
      var curD = dot(B.g, 0, 0, C.gold, 5);
      var dropL = LN(svg, 0, 0, 0, 0, { c: '#4a6b86', w: 1, d: '3 3' });
      var tagT = lbl(T.g, 0, 0, '', C.gold);
      var tagB = lbl(B.g, 0, 0, '', C.gold);
      var pcc = TX(T.g, 0, 0, '价格扩展线：C＝6 水平', { fs: 11, fill: C.gold, w: 600 });
      var read = TX(B.g, B.x + 34, B.y - 10, '', { fs: 12, fill: C.tx });

      return {
        render: function () {
          var p = P.p1, Tq = 72 / p, Cq = 6;
          [12, 8, 6, 4].forEach(function (pp, i) {
            var l = budgetLines[i];
            l.setAttribute('x1', T.X(0)); l.setAttribute('y1', T.Y(12));
            l.setAttribute('x2', T.X(144 / pp)); l.setAttribute('y2', T.Y(0));
            if (144 / pp > 40) { var yv = 12 * (1 - 40 / (144 / pp)); l.setAttribute('x2', T.X(40)); l.setAttribute('y2', T.Y(yv)); }
          });
          budgetLines.forEach(function (l, i) { l.setAttribute('opacity', Math.abs([12, 8, 6, 4][i] - p) < .3 ? 0 : .35); });
          curB.setAttribute('x1', T.X(0)); curB.setAttribute('y1', T.Y(12));
          curB.setAttribute('x2', T.X(144 / p)); curB.setAttribute('y2', T.Y(0));
          curP.setAttribute('cx', T.X(Tq)); curP.setAttribute('cy', T.Y(Cq));
          curD.setAttribute('cx', B.X(Tq)); curD.setAttribute('cy', B.Y(p));
          [12, 8, 6, 4].forEach(function (pp, i) {
            var d = demDots[i];
            d.setAttribute('cx', B.X(72 / pp)); d.setAttribute('cy', B.Y(pp));
            d.setAttribute('opacity', Math.abs(pp - p) < .3 ? 0 : .5);
          });
          dropL.setAttribute('x1', T.X(Tq)); dropL.setAttribute('y1', T.Y(Cq));
          dropL.setAttribute('x2', T.X(Tq)); dropL.setAttribute('y2', B.Y(p));
          tagT.setAttribute('x', T.X(Tq) + 8); tagT.setAttribute('y', T.Y(Cq) - 9);
          tagT.textContent = 'E(' + Tq.toFixed(1) + ', 6)';
          tagB.setAttribute('x', B.X(Tq) + 8); tagB.setAttribute('y', B.Y(p) - 8);
          tagB.textContent = 'P₁=' + p.toFixed(1) + '，Q₁=' + Tq.toFixed(1);
          pcc.setAttribute('x', T.X(23)); pcc.setAttribute('y', T.Y(6) - 8);
          read.textContent = 'Q₁ = 72 / P₁　（柯布-道格拉斯需求函数，价格与数量反向）';
        },
        info: function () {
          var p = P.p1, q = 72 / p;
          return '价格 P₁ 从 12 降到 ' + p.toFixed(1) + '：预算线绕纵截距外转，切点从 Q₁=6 移到 Q₁=' + q.toFixed(1) +
            '。把每个切点的 Q₁ 竖直落下、配上对应的 P₁，就得到下面那条向右下倾斜的需求曲线。';
        }
      };
    }
  };

  /* ---------------- 图 6：替代效应与收入效应 ---------------- */
  FIGS.effect = {
    w: 820, h: 480, dur: 9000,
    steps: ['初始均衡', '价格下降', '补偿线', '收入效应'],
    params: [{ k: 'mode', label: '商品类型', min: 0, max: 2, step: 1, v: 0 }],
    modes: [{ label: '正常品', v: 0 }, { label: '低档品', v: 1 }, { label: '吉芬商品', v: 2 }],
    build: function (svg, P, ctx) {
      var F = frame(svg, { x: 78, y: 88, w: 660, h: 292, xmax: 40, ymax: 14, xticks: [0, 10, 20, 30, 40], yticks: [0, 4, 8, 12], xlab: 'Q₁ 奶茶', ylab: 'Q₂ 咖啡' });
      var g = F.g;
      function icPath(U) {
        var pts = [];
        for (var q = 0.6; q <= 39; q += 0.4) {
          var v = U * U / q;
          if (v <= 13.6) pts.push([F.X(q), F.Y(v)]);
        }
        return smooth(pts);
      }
      var U0 = Math.sqrt(54);
      var i1 = E('path', { d: icPath(U0), fill: 'none', stroke: C.teal, 'stroke-width': 2.4 }, g);
      var i2u = E('path', { d: icPath(U0), fill: 'none', stroke: C.purple, 'stroke-width': 2.4, opacity: 0 }, g);
      var b1 = LN(g, 0, 0, 0, 0, { c: C.blue, w: 2.4 });
      var b2 = LN(g, 0, 0, 0, 0, { c: C.red, w: 2.4 });
      var bc = LN(g, 0, 0, 0, 0, { c: C.green, w: 2, d: '7 5' });
      var e1 = dot(g, 0, 0, C.blue, 5.4), e1p = dot(g, 0, 0, C.green, 5.4), e2 = dot(g, 0, 0, C.red, 5.4);
      var l1 = lbl(g, 0, 0, 'E₁', C.blue), l1p = lbl(g, 0, 0, "E₁′", C.green), l2 = lbl(g, 0, 0, 'E₂', C.red);
      var tan1 = LN(g, 0, 0, 0, 0, { c: C.blue, w: 1, d: '2 3', op: .55 });
      var tan2 = LN(g, 0, 0, 0, 0, { c: C.red, w: 1, d: '2 3', op: .55 });
      // 底部效应条
      var barY = 402, UXB = F.w / 40;
      E('line', { x1: F.x, y1: barY, x2: F.x + F.w, y2: barY, stroke: '#243343', 'stroke-width': 1 }, g);
      [0, 10, 20, 30, 40].forEach(function (v) {
        LN(g, F.X(v), barY - 4, F.X(v), barY + 4, { c: '#3a4f66', w: 1 });
      });
      var segS = E('rect', { x: 0, y: barY - 7, width: 0, height: 14, rx: 3, fill: '#2f5f59' }, g);
      var segI = E('rect', { x: 0, y: barY - 7, width: 0, height: 14, rx: 3, fill: '#6b5228' }, g);
      var tS = TX(g, 0, barY - 14, '', { fs: 10.5, fill: '#8fd0c7', a: 'middle', w: 600 });
      var tBase = TX(g, F.X(9), barY - 14, '初始 Q₁ = 9', { fs: 10.5, fill: '#8aa6c4', a: 'middle' });
      var baseTick = LN(g, F.X(9), barY - 7, F.X(9), barY + 7, { c: C.blue, w: 2 });
      var tI = TX(g, 0, barY + 32, '', { fs: 10.5, fill: '#e0c084', a: 'middle', w: 600 });
      var head = TX(g, F.x, 22, '', { fs: 12.5, fill: C.tx, w: 600 });
      var subT = TX(g, F.x, 44, '', { fs: 11.5, fill: C.tx3 });

      // 三种类型的 E₂
      var E2T = [18, 11.5, 8];
      var names = ['正常品', '普通低档品', '吉芬商品'];
      var desc = [
        '替代 +3.73，收入 +5.27，总效应 +9.00：两者同向叠加。',
        '替代 +3.73，收入 −1.23，总效应 +2.50：替代占优，曲线仍右下倾斜。',
        '替代 +3.73，收入 −4.73，总效应 −1.00：收入占优，需求曲线反转。'
      ];

      return {
        render: function (t) {
          var mode = P.mode, T2 = E2T[mode], C2 = (144 - 4 * T2) / 12;
          var U2 = Math.sqrt(T2 * C2);
          var st = Math.min(3, Math.floor(t * 3.999));
          var local = t * 3.999 - st;
          var s1 = 9, c1 = 6, c1p = 4.243, t1p = 12.728;
          var effectS = t1p - s1, effectI = T2 - t1p, effectT = T2 - s1;
          // 预算线
          b1.setAttribute('x1', F.X(0)); b1.setAttribute('y1', F.Y(12));
          b1.setAttribute('x2', F.X(18)); b1.setAttribute('y2', F.Y(0));
          var xInt = st === 0 ? 18 : 36;
          b2.setAttribute('x1', F.X(0)); b2.setAttribute('y1', F.Y(12));
          b2.setAttribute('x2', F.X(xInt)); b2.setAttribute('y2', F.Y(0));
          b2.setAttribute('opacity', st >= 1 ? 1 : 0);
          // 两条无差异曲线
          var Udraw = st === 0 ? U0 : (st === 1 ? U0 + (U2 - U0) * Math.min(1, local) : U2);
          i2u.setAttribute('d', icPath(Udraw));
          i2u.setAttribute('opacity', st >= 1 ? 1 : 0);
          // 补偿线
          var cCost = 4 * t1p + 12 * c1p;
          bc.setAttribute('x1', F.X(0)); bc.setAttribute('y1', F.Y(cCost / 12));
          bc.setAttribute('x2', F.X(cCost / 4)); bc.setAttribute('y2', F.Y(0));
          bc.setAttribute('opacity', st >= 2 ? 1 : 0);
          // 点
          e1.setAttribute('cx', F.X(s1)); e1.setAttribute('cy', F.Y(c1));
          l1.setAttribute('x', F.X(s1) - 22); l1.setAttribute('y', F.Y(c1) + 4);
          e1p.setAttribute('cx', F.X(t1p)); e1p.setAttribute('cy', F.Y(c1p));
          l1p.setAttribute('x', F.X(t1p) + 8); l1p.setAttribute('y', F.Y(c1p) + 16);
          e1p.setAttribute('opacity', st >= 2 ? 1 : 0); l1p.setAttribute('opacity', st >= 2 ? 1 : 0);
          e2.setAttribute('cx', F.X(T2)); e2.setAttribute('cy', F.Y(C2));
          l2.setAttribute('x', F.X(T2) + 9); l2.setAttribute('y', F.Y(C2) + 4);
          e2.setAttribute('opacity', st >= 3 ? 1 : 0); l2.setAttribute('opacity', st >= 3 ? 1 : 0);
          // 切线（示意）
          tan1.setAttribute('x1', F.X(s1 - 2.2)); tan1.setAttribute('y1', F.Y(c1 + 1.47));
          tan1.setAttribute('x2', F.X(s1 + 2.2)); tan1.setAttribute('y2', F.Y(c1 - 1.47));
          tan2.setAttribute('x1', F.X(T2 - 2.2)); tan2.setAttribute('y1', F.Y(C2 + (4 / 12) * 2.2));
          tan2.setAttribute('x2', F.X(T2 + 2.2)); tan2.setAttribute('y2', F.Y(C2 - (4 / 12) * 2.2));
          tan2.setAttribute('opacity', st >= 3 ? .55 : 0);
          // 条
          segS.setAttribute('x', F.X(s1)); segS.setAttribute('width', Math.max(0, effectS * UXB));
          segS.setAttribute('opacity', st >= 2 ? 1 : 0);
          segI.setAttribute('x', F.X(Math.min(t1p, T2))); segI.setAttribute('width', st >= 3 ? Math.abs(effectI) * UXB : 0);
          segI.setAttribute('fill', effectI >= 0 ? '#6b5228' : '#6b3a32');
          segI.setAttribute('opacity', st >= 3 ? 1 : 0);
          tS.setAttribute('x', F.X(s1) + effectS * UXB / 2); tS.setAttribute('opacity', st >= 2 ? 1 : 0);
          tS.textContent = '替代 ' + (effectS >= 0 ? '+' : '') + effectS.toFixed(2);
          tI.setAttribute('x', F.X(Math.min(t1p, T2)) + Math.abs(effectI) * UXB / 2); tI.setAttribute('opacity', st >= 3 ? 1 : 0);
          tI.textContent = '收入 ' + (effectI >= 0 ? '+' : '') + effectI.toFixed(2);
          tBase.setAttribute('opacity', st < 2 ? 1 : 0);
          baseTick.setAttribute('opacity', st < 2 ? 1 : 0);
          head.textContent = names[mode] + '　—　' + ['① I₁ 与 U₁ 切于 E₁', '② P₁ 下降，预算线外转', '③ 插入补偿线，切出 E₁′', '④ 平移补偿线，落到 E₂'][st];
          subT.textContent = desc[mode];
        },
        info: function () {
          var T2 = E2T[P.mode], C2 = (144 - 4 * T2) / 12;
          return '替代效应 <b>' + (12.728 - 9 >= 0 ? '+' : '') + (12.728 - 9).toFixed(2) + '</b>（永远为正）；收入效应 <b>' + (T2 - 12.728 >= 0 ? '+' : '') + (T2 - 12.728).toFixed(2) +
            '</b>；总效应 <b>' + (T2 - 9 >= 0 ? '+' : '') + (T2 - 9).toFixed(2) + '</b>。' +
            (P.mode === 2 ? '收入效应强于替代效应，总效应为负 —— 这就是吉芬商品。' : P.mode === 1 ? '收入效应反向但弱于替代效应，总效应仍为正。' : '两个效应同向，总效应最强。');
        }
      };
    }
  };

  /* ---------------- 图 7：风险态度 ---------------- */
  FIGS.risk = {
    w: 820, h: 420,
    params: [{ k: 'p', label: '高收益概率 α', min: 0.1, max: 0.9, step: 0.05, v: 0.5 }],
    modes: [{ label: '风险厌恶', v: 'av' }, { label: '风险中性', v: 'neu' }, { label: '风险喜好', v: 'lov' }],
    build: function (svg, P, ctx) {
      var F = frame(svg, { x: 80, y: 40, w: 640, h: 300, xmax: 8000, ymax: 320, xticks: [0, 2000, 4000, 6000, 8000], yticks: [0, 100, 200, 300], xlab: '收入（元）', ylab: '效用' });
      var g = F.g;
      var curve = E('path', { d: '', fill: 'none', stroke: C.teal, 'stroke-width': 2.6 }, g);
      var chord = LN(g, F.X(2000), F.Y(160), F.X(6000), F.Y(260), { c: C.gray, w: 1.6, d: '6 5' });
      var aDot = dot(g, F.X(2000), F.Y(160), C.teal, 5), cDot = dot(g, F.X(6000), F.Y(260), C.teal, 5);
      var bDot = dot(g, 0, 0, C.gold, 5.4), dDot = dot(g, 0, 0, C.gray, 5);
      var vline = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var la = lbl(g, F.X(2000) + 8, F.Y(160) - 10, 'A（2000，160）', C.teal);
      var lc = lbl(g, F.X(6000) + 8, F.Y(260) - 10, 'C（6000，260）', C.teal);
      var lb = lbl(g, 0, 0, '', C.gold), ld = lbl(g, 0, 0, '', C.gray);
      var tag = TX(g, F.x + 12, F.y + 24, '', { fs: 11.5, fill: C.tx });
      var cmp = TX(g, F.x + 12, F.y + 46, '', { fs: 12.5, fill: C.gold, w: 600 });

      function uAt(x, mode) {
        var s = Math.max(0, Math.min(1, (x - 2000) / 4000));
        var chordV = 160 + 100 * (x - 2000) / 4000;
        if (mode === 'neu') return chordV;
        if (mode === 'av') return chordV - 34 * Math.sin(Math.PI * s);
        return chordV + 24 * Math.sin(Math.PI * s);
      }
      function curveOf(mode) {
        var pts = [];
        for (var x = 1400; x <= 6600; x += 100) pts.push([F.X(x), F.Y(uAt(x, mode))]);
        return smooth(pts);
      }
      return {
        render: function () {
          var mode = P.mode || 'av', p = P.p;
          var EQ = p * 6000 + (1 - p) * 2000;
          var uEQ = uAt(EQ, mode);
          var eu = p * 260 + (1 - p) * 160;
          curve.setAttribute('d', curveOf(mode));
          chord.setAttribute('opacity', mode === 'neu' ? .25 : 1);
          vline.setAttribute('x1', F.X(EQ)); vline.setAttribute('x2', F.X(EQ));
          vline.setAttribute('y1', F.Y(0)); vline.setAttribute('y2', F.Y(Math.max(uEQ, eu) + 30));
          bDot.setAttribute('cx', F.X(EQ)); bDot.setAttribute('cy', F.Y(uEQ));
          dDot.setAttribute('cx', F.X(EQ)); dDot.setAttribute('cy', F.Y(eu));
          lb.setAttribute('x', F.X(EQ) + 9); lb.setAttribute('y', F.Y(uEQ) - 9);
          lb.textContent = 'B：u(EQ)=' + uEQ.toFixed(0);
          ld.setAttribute('x', F.X(EQ) + 9); ld.setAttribute('y', F.Y(eu) + 17);
          ld.textContent = 'D：U(Q)=' + eu.toFixed(0);
          tag.textContent = 'α=' + p.toFixed(2) + '　EQ=' + EQ.toFixed(0) + ' 元　u(EQ)=' + uEQ.toFixed(0) + '　期望效用 U(Q)=' + eu.toFixed(0);
          var names = { av: '风险厌恶', neu: '风险中性', lov: '风险喜好' };
          var rel = mode === 'av' ? 'B 在 D 上方 ⇒ U(Q)＜u(EQ)：愿付保费换确定' : mode === 'neu' ? 'B 与 D 重合 ⇒ U(Q)＝u(EQ)：只看期望值' : 'B 在 D 下方 ⇒ U(Q)＞u(EQ)：宁愿赌一把';
          cmp.textContent = names[mode] + '　' + rel;
        },
        info: function () {
          var p = P.p, EQ = p * 6000 + (1 - p) * 2000, eu = p * 260 + (1 - p) * 160;
          var names = { av: '风险厌恶', neu: '风险中性', lov: '风险喜好' };
          return '赌博：' + (p * 100).toFixed(0) + '% 拿 6000、' + ((1 - p) * 100).toFixed(0) + '% 拿 2000 ⇒ EQ＝' + EQ.toFixed(0) +
            '，期望效用 U(Q)＝' + eu.toFixed(0) + '。' + names[P.mode] + '者看 B 与 D 谁高：B 是 u(EQ)，D 是 U(Q)。';
        }
      };
    }
  };

  /* ---------------- 图 8：短期生产 TP/AP/MP ---------------- */
  FIGS.srprod = {
    w: 820, h: 470, dur: 8000, t0: 0.5,
    anim: { k: 'L', from: 0, to: 8 },
    params: [{ k: 'L', label: '劳动 L（人）', min: 0, max: 8, step: 1, v: 0 }],
    build: function (svg, P) {
      var TP = [0, 1000, 2500, 3500, 4300, 4700, 4800, 4800, 4700];
      var MP = [null, 1000, 1500, 1000, 800, 400, 100, 0, -100];
      var AP = [null, 1000, 1250, 1166.7, 1075, 940, 800, 685.7, 587.5];
      var A = { x: 82, y: 36, w: 640, h: 190 }, B = { x: 82, y: 290, w: 640, h: 120 };
      var X = function (l) { return A.x + l / 8.6 * A.w; };
      var YA = function (v) { return A.y + A.h - v / 5000 * A.h; };
      var YB = function (v) { return B.y + B.h - (v + 200) / 1800 * B.h; };
      var gA = E('g', {}, svg), gB = E('g', {}, svg);
      // 阶段背景
      var st1 = E('rect', { x: X(0), y: A.y, width: X(2.4) - X(0), height: A.h, fill: '#16221f', opacity: .7 }, gA);
      var st2 = E('rect', { x: X(2.4), y: A.y, width: X(7) - X(2.4), height: A.h, fill: '#1b2331', opacity: .7 }, gA);
      var st3 = E('rect', { x: X(7), y: A.y, width: X(8.6) - X(7), height: A.h, fill: '#241a18', opacity: .7 }, gA);
      TX(gA, X(1.2), A.y - 6, 'Ⅰ', { fs: 11, fill: '#5f8f86', a: 'middle' });
      TX(gA, X(4.7), A.y - 6, 'Ⅱ 合理投入区', { fs: 11, fill: '#7d93ad', a: 'middle' });
      TX(gA, X(7.9), A.y - 6, 'Ⅲ', { fs: 11, fill: '#a07164', a: 'middle' });
      [0, 1000, 2000, 3000, 4000, 5000].forEach(function (v) { LN(gA, A.x, YA(v), A.x + A.w, YA(v), { c: C.grid, w: 1 }); TX(gA, A.x - 8, YA(v) + 3, v === 0 ? '0' : v / 1000 + 'k', { fs: 9.5, fill: C.tx2, a: 'end' }); });
      for (var l = 0; l <= 8; l++) LN(gA, X(l), A.y, X(l), A.y + A.h, { c: C.grid, w: 1 });
      LN(gA, A.x, A.y + A.h, A.x + A.w + 12, A.y + A.h, { c: C.axis, w: 1.2 });
      LN(gA, A.x, A.y + A.h, A.x, A.y - 8, { c: C.axis, w: 1.2 });
      TX(gA, A.x - 2, A.y - 12, 'TP', { fs: 12, fill: C.gold, w: 700 });
      TX(gA, A.x + A.w + 14, A.y + A.h + 4, 'L', { fs: 10.5, fill: C.tx2 });
      [0, 500, 1000, 1500].forEach(function (v) { LN(gB, B.x, YB(v), B.x + B.w, YB(v), { c: v === 0 ? '#2e4155' : C.grid, w: 1 }); TX(gB, B.x - 8, YB(v) + 3, v, { fs: 9.5, fill: C.tx2, a: 'end' }); });
      for (var l = 0; l <= 8; l++) LN(gB, X(l), B.y - 6, X(l), B.y + B.h, { c: C.grid, w: 1 });
      LN(gB, B.x, B.y + B.h, B.x + B.w + 12, B.y + B.h, { c: C.axis, w: 1.2 });
      LN(gB, B.x, B.y + B.h, B.x, B.y - 8, { c: C.axis, w: 1.2 });
      TX(gB, B.x - 2, B.y - 12, 'AP / MP', { fs: 12, fill: C.teal, w: 700 });
      TX(gB, B.x + B.w + 14, B.y + B.h + 4, 'L', { fs: 10.5, fill: C.tx2 });
      [0, 2, 4, 6, 8].forEach(function (v) { TX(gB, X(v), B.y + B.h + 16, v, { fs: 9.5, fill: C.tx2, a: 'middle' }); });

      var tpPts = TP.map(function (v, i) { return [X(i), YA(v)]; });
      var tpPath = E('path', { d: smooth(tpPts), fill: 'none', stroke: C.gold, 'stroke-width': 2.6 }, gA);
      var apPts = [], mpPts = [];
      for (var i = 1; i <= 8; i++) { apPts.push([X(i), YB(AP[i])]); mpPts.push([X(i), YB(MP[i])]); }
      var apPath = E('path', { d: smooth(apPts), fill: 'none', stroke: C.teal, 'stroke-width': 2.2 }, gB);
      var mpPath = E('path', { d: smooth(mpPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.2 }, gB);
      // 关键点标记
      var l0 = LN(gA, X(2), A.y, X(2), A.y + A.h, { c: '#6b5a3a', w: 1, d: '2 3', op: .8 });
      var l1 = LN(gB, X(2.4), B.y - 4, X(2.4), B.y + B.h, { c: '#3f6a64', w: 1, d: '2 3', op: .8 });
      var l2 = LN(gB, X(7), B.y - 4, X(7), B.y + B.h, { c: '#6b3a32', w: 1, d: '2 3', op: .8 });
      TX(gA, X(2) + 5, A.y + 34, 'L₀ 拐点', { fs: 9.5, fill: '#a98d5c' });
      TX(gB, X(2.4) + 4, B.y + 22, 'L₁ MP=AP', { fs: 9.5, fill: '#7fb3ab' });
      TX(gB, X(7) + 4, B.y + 40, 'L₂ MP=0', { fs: 9.5, fill: '#c08c7d' });
      // 游标
      var vl = LN(svg, 0, 0, 0, 0, { c: '#4a6b86', w: 1, d: '4 4' });
      var dT = dot(svg, 0, 0, C.gold, 4.6), dA = dot(svg, 0, 0, C.teal, 4.2), dM = dot(svg, 0, 0, C.blue, 4.2);
      var tagT = lbl(svg, 0, 0, '', C.gold);
      var read = TX(gB, B.x + 128, B.y - 14, '', { fs: 11.5, fill: C.tx });

      return {
        render: function () {
          var l = P.L, x = X(l);
          vl.setAttribute('x1', x); vl.setAttribute('x2', x); vl.setAttribute('y1', A.y - 4); vl.setAttribute('y2', B.y + B.h);
          vl.setAttribute('opacity', l > 0 ? .8 : 0);
          var tp = TP[l] || 0;
          dT.setAttribute('cx', x); dT.setAttribute('cy', YA(tp)); dT.setAttribute('opacity', l > 0 ? 1 : 0);
          tagT.setAttribute('x', x + 8); tagT.setAttribute('y', YA(tp) - 9); tagT.textContent = l > 0 ? 'TP=' + tp : '';
          var apv = l > 0 ? AP[l] : null, mpv = l > 0 ? MP[l] : null;
          dA.setAttribute('cx', x); dA.setAttribute('cy', YB(apv || 0)); dA.setAttribute('opacity', apv ? 1 : 0);
          dM.setAttribute('cx', x); dM.setAttribute('cy', YB(mpv == null ? 0 : mpv)); dM.setAttribute('opacity', mpv == null ? 0 : 1);
          var stage = l === 0 ? '—' : (l <= 2 ? '第一阶段（AP 递增，不该停）' : l < 7 ? '第二阶段（合理投入区）' : l === 7 ? '第二阶段末端（MP=0，TP 最高）' : '第三阶段（MP<0，绝不该进）');
          read.textContent = 'AP=' + (apv == null ? '—' : apv.toFixed(0)) + '　MP=' + (mpv == null ? '—' : mpv) + '　' + (apv == null ? '' : (mpv > apv ? 'MP＞AP' : 'MP＜AP'));
        },
        info: function () {
          var l = P.L;
          if (l === 0) return '把 L 从 0 加到 1，TP 从 0 升到 1000，MP＝1000 —— 第一个人带来的增量最大之一。';
          var stage = l <= 2 ? '第一阶段' : l < 7 ? '第二阶段（合理投入区）' : l === 7 ? '第二阶段末端' : '第三阶段';
          return 'L＝' + l + '：TP＝' + TP[l] + '，AP＝' + AP[l].toFixed(1) + '，MP＝' + MP[l] +
            '。处于<b>' + stage + '</b>。' + (MP[l] > AP[l] ? 'MP＞AP，平均产量还在上升。' : MP[l] > 0 ? 'MP＜AP 但 MP＞0，平均产量下降、总产量仍在增。' : 'MP≤0，总产量不再增加。');
        }
      };
    }
  };

  /* ---------------- 图 9：等产量线与 MRTS ---------------- */
  FIGS.isoquant = {
    w: 820, h: 420, dur: 6500, t0: 0.33,
    anim: { k: 'L', from: 3, to: 9 },
    params: [{ k: 'L', label: '劳动 L', min: 3, max: 9, step: 0.1, v: 3 }],
    build: function (svg, P) {
      var F = frame(svg, { x: 78, y: 38, w: 640, h: 320, xmax: 12, ymax: 12, xticks: [0, 3, 6, 9, 12], yticks: [0, 3, 6, 9, 12], xlab: '劳动 L', ylab: '资本 K' });
      var g = F.g;
      function dOf(Q) {
        var pts = [];
        for (var l = 0.8; l <= 11.8; l += 0.12) {
          var k = Q * Q / l;
          if (k <= 11.8) pts.push([F.X(l), F.Y(k)]);
        }
        return smooth(pts);
      }
      E('path', { d: dOf(4), fill: 'none', stroke: C.gray, 'stroke-width': 1.3, opacity: .16 }, g);
      E('path', { d: dOf(5), fill: 'none', stroke: C.gray, 'stroke-width': 1.3, opacity: .16 }, g);
      var main = E('path', { d: dOf(6), fill: 'none', stroke: C.teal, 'stroke-width': 2.6 }, g);
      E('path', { d: dOf(7), fill: 'none', stroke: C.gray, 'stroke-width': 1.3, opacity: .16 }, g);
      var tan = LN(g, 0, 0, 0, 0, { c: C.gold, w: 1.6, d: '6 4' });
      var pt = dot(g, 0, 0, C.teal, 5.4);
      var tag = lbl(g, 0, 0, '', C.gold);
      var v1 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var v2 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var qTag = TX(g, F.x + 12, F.y + 24, 'Q₀＝6：L·K＝36', { fs: 12.5, fill: C.tx });
      var note = TX(g, F.x + 12, F.y + 46, 'MRTS ＝ MPₗ / MPₖ ＝ K / L', { fs: 11.5, fill: C.tx3 });

      return {
        render: function () {
          var L = P.L, K = 36 / L, mrs = K / L;
          main.setAttribute('d', dOf(6));
          var x0 = F.X(L), y0 = F.Y(K);
          pt.setAttribute('cx', x0); pt.setAttribute('cy', y0);
          var d = 1.5;
          tan.setAttribute('x1', F.X(L - d)); tan.setAttribute('y1', F.Y(K + mrs * d));
          tan.setAttribute('x2', F.X(L + d)); tan.setAttribute('y2', F.Y(K - mrs * d));
          v1.setAttribute('x1', x0); v1.setAttribute('y1', y0); v1.setAttribute('x2', x0); v1.setAttribute('y2', F.y + F.h);
          v2.setAttribute('x1', F.x); v2.setAttribute('y1', y0); v2.setAttribute('x2', x0); v2.setAttribute('y2', y0);
          tag.setAttribute('x', x0 + 9); tag.setAttribute('y', y0 - 10);
          tag.textContent = 'MRTS=' + mrs.toFixed(2);
        },
        info: function () {
          var L = P.L, K = 36 / L, mrs = K / L;
          return '在 (L, K)＝(' + L.toFixed(1) + ', ' + K.toFixed(1) + ') 处：MRTS＝MPₗ/MPₖ＝K/L＝<span class="k">' + mrs.toFixed(2) +
            '</span>。L 越多、K 越少，分子小分母大，MRTS 必降 —— 所以等产量线越来越平。';
        }
      };
    }
  };

  /* ---------------- 图 10：等成本线 ---------------- */
  FIGS.isocost = {
    w: 820, h: 400, dur: 6000, t0: 0.5,
    anim: { k: 'C', from: 48, to: 144 },
    params: [
      { k: 'C', label: '总成本 C', min: 48, max: 192, step: 6, v: 48, unit: ' 元' },
      { k: 'w', label: '工资 w', min: 2, max: 12, step: 1, v: 4, unit: ' 元' },
      { k: 'r', label: '租金 r', min: 4, max: 24, step: 2, v: 8, unit: ' 元' }
    ],
    build: function (svg, P) {
      var F = frame(svg, { x: 78, y: 38, w: 640, h: 300, xmax: 48, ymax: 24, xticks: [0, 12, 24, 36, 48], yticks: [0, 6, 12, 18, 24], xlab: '劳动 L', ylab: '资本 K' });
      var g = F.g;
      var base = LN(g, 0, 0, 0, 0, { c: C.blue, w: 1.4, op: .45 });
      var cur = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.6 });
      var pa = dot(g, 0, 0, C.blue, 3.2), pb = dot(g, 0, 0, C.blue, 3.2);
      var eq = TX(g, F.x + 12, F.y + 24, '', { fs: 13, fill: C.tx });
      var sl = TX(g, F.x + 12, F.y + 44, '', { fs: 12, fill: C.tx3 });

      function drawBase() {
        base.setAttribute('x1', F.X(0)); base.setAttribute('y1', F.Y(96 / 8));
        base.setAttribute('x2', F.X(96 / 4)); base.setAttribute('y2', F.Y(0));
        pa.setAttribute('cx', F.X(24)); pa.setAttribute('cy', F.Y(0));
        pb.setAttribute('cx', F.X(0)); pb.setAttribute('cy', F.Y(12));
        pa.setAttribute('opacity', .5); pb.setAttribute('opacity', .5);
      }
      return {
        render: function () {
          drawBase();
          var L = P.C / P.w, K = P.C / P.r;
          cur.setAttribute('x1', F.X(0)); cur.setAttribute('y1', F.Y(K));
          cur.setAttribute('x2', F.X(L)); cur.setAttribute('y2', F.Y(0));
          eq.textContent = P.w + 'L + ' + P.r + 'K = ' + P.C;
          sl.textContent = '横截距 ' + L.toFixed(1) + '，纵截距 ' + K.toFixed(1) + '，斜率 −w/r ＝ −' + (P.w / P.r).toFixed(2);
        },
        info: function () {
          return 'C＝wL＋rK：成本 ' + P.C + ' 元、w＝' + P.w + '、r＝' + P.r + ' ⇒ 全雇人可雇 ' + (P.C / P.w).toFixed(1) +
            ' 人，全买资本可买 ' + (P.C / P.r).toFixed(1) + ' 单位。只有 C 变 → 平移；只有 w 变 → 绕纵截距旋转。';
        }
      };
    }
  };

  /* ---------------- 图 11：最优组合 + 扩展线 ---------------- */
  FIGS.opt = {
    w: 820, h: 440, dur: 6000, t0: 0.10,
    anim: { k: 'ratio', from: 0.3, to: 2 },
    params: [{ k: 'ratio', label: '要素比价 w/r', min: 0.3, max: 2, step: 0.1, v: 0.5 }],
    buttons: [{ label: 'w/r＝0.5', set: { ratio: 0.5 } }, { label: 'w/r＝1', set: { ratio: 1 } }, { label: 'w/r＝2', set: { ratio: 2 } }],
    build: function (svg, P) {
      var F = frame(svg, { x: 78, y: 102, w: 640, h: 296, xmax: 22, ymax: 18, xticks: [0, 6, 12, 18], yticks: [0, 6, 12, 18], xlab: '劳动 L', ylab: '资本 K' });
      var g = F.g;
      // 等产量线 Q=6：K=36/L
      var isoPts = [];
      for (var l = 2; l <= 21; l += 0.2) { var k = 36 / l; if (k <= 17.8) isoPts.push([F.X(l), F.Y(k)]); }
      E('path', { d: smooth(isoPts), fill: 'none', stroke: C.teal, 'stroke-width': 2.8 }, g);
      TX(g, F.X(19), F.Y(36 / 19) - 10, 'Q₀＝6', { fs: 11.5, fill: C.teal, w: 600 });
      var exPath = LN(g, 0, 0, 0, 0, { c: C.gold, w: 1.6, d: '6 4', op: .75 });
      var lineLo = LN(g, 0, 0, 0, 0, { c: C.gray, w: 1.4, op: .38, d: '5 4' });
      var lineHi = LN(g, 0, 0, 0, 0, { c: C.gray, w: 1.4, op: .38, d: '5 4' });
      var lineC = LN(g, 0, 0, 0, 0, { c: C.blue, w: 2.4 });
      var pt = dot(g, 0, 0, C.gold, 5.4);
      var tag = lbl(g, 0, 0, '', C.gold);
      var v1 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var v2 = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var eqT = TX(g, F.x, 22, '', { fs: 13, fill: C.tx, w: 600 });
      var cond = TX(g, F.x, 44, '切点条件：MRTS ＝ MPₗ/MPₖ ＝ w/r', { fs: 12, fill: C.gold });
      var note = TX(g, F.x, 64, '技术上的替换比 ＝ 市场上的比价；成本更高的平行线会切出两个点，都是浪费。', { fs: 11.5, fill: C.tx3 });

      function seg(el, C0) {
        var m = P.ratio, l1 = 0, k1 = C0;
        if (k1 > 17.7) { l1 = (C0 - 17.7) / m; k1 = 17.7; }
        var l2 = C0 / m, k2 = 0;
        if (l2 > 21.5) { l2 = 21.5; k2 = Math.max(0, C0 - m * 21.5); }
        el.setAttribute('x1', F.X(l1)); el.setAttribute('y1', F.Y(k1));
        el.setAttribute('x2', F.X(l2)); el.setAttribute('y2', F.Y(k2));
      }
      return {
        render: function () {
          var ratio = P.ratio, L = Math.sqrt(36 / ratio), K = 36 / L;
          var Cstar = ratio * L + K;
          seg(lineC, Cstar); seg(lineHi, Cstar * 1.32); seg(lineLo, Cstar * 0.68);
          var x0 = F.X(L), y0 = F.Y(K);
          pt.setAttribute('cx', x0); pt.setAttribute('cy', y0);
          tag.setAttribute('x', x0 + 9); tag.setAttribute('y', y0 - 10);
          tag.textContent = 'E(' + L.toFixed(1) + ', ' + K.toFixed(1) + ')';
          v1.setAttribute('x1', x0); v1.setAttribute('y1', y0); v1.setAttribute('x2', x0); v1.setAttribute('y2', F.y + F.h);
          v2.setAttribute('x1', F.x); v2.setAttribute('y1', y0); v2.setAttribute('x2', x0); v2.setAttribute('y2', y0);
          var lEnd = Math.min(21, 16.5 / ratio);
          exPath.setAttribute('x1', F.X(0)); exPath.setAttribute('y1', F.Y(0));
          exPath.setAttribute('x2', F.X(lEnd)); exPath.setAttribute('y2', F.Y(ratio * lEnd));
          eqT.textContent = 'w/r＝' + ratio.toFixed(1) + '　⇒　最优 (L, K)＝(' + L.toFixed(1) + ', ' + K.toFixed(1) + ')，最低成本 C*＝' + Cstar.toFixed(1);
        },
        info: function () {
          var ratio = P.ratio, L = Math.sqrt(36 / ratio), K = 36 / L;
          return 'w/r＝' + ratio.toFixed(1) + '：最优组合在 MRTS＝K/L＝w/r 处 ⇒ L＝' + L.toFixed(1) + '、K＝' + K.toFixed(1) +
            '，最低成本 C*＝' + (ratio * L + K).toFixed(1) + '。工资相对变贵（w/r 上升）时，组合沿等产量线向左上滑动，用资本替代劳动。';
        }
      };
    }
  };

  /* ---------------- 图 12：短期成本曲线 ---------------- */
  FIGS.srcost = {
    w: 820, h: 460, dur: 8000, t0: 0.44,
    anim: { k: 'Q', from: 8, to: 47 },
    params: [{ k: 'Q', label: '产量 Q（百杯）', min: 8, max: 47, step: 1, v: 8 }],
    build: function (svg, P) {
      var data = [[10, 90.0, 30.0, 30.0, 60.0], [25, 48.0, 24.0, 20.0, 24.0], [35, 42.9, 25.7, 30.0, 17.1], [43, 41.9, 27.9, 37.5, 14.0], [47, 44.7, 31.9, 75.0, 12.8]];
      var F = frame(svg, { x: 80, y: 40, w: 630, h: 330, xmax: 52, ymax: 100, xticks: [0, 10, 20, 30, 40, 50], yticks: [0, 20, 40, 60, 80, 100], xlab: '产量 Q（百杯）', ylab: '元 / 百杯' });
      var g = F.g;
      function series(idx, col, w, dash) {
        var pts = data.map(function (d) { return [F.X(d[0]), F.Y(d[idx])]; });
        return E('path', { d: smooth(pts), fill: 'none', stroke: col, 'stroke-width': w || 2.2, 'stroke-dasharray': dash || '' }, g);
      }
      var ac = series(1, C.blue, 2.4);
      var avc = series(2, C.teal, 2.2);
      var mc = series(3, C.red, 2.2);
      var afc = series(4, C.gray, 1.8, '5 4');
      // AC / AVC / MC 最低点
      var acMin = dot(g, F.X(43), F.Y(41.9), C.blue, 4.5);
      var avcMin = dot(g, F.X(25), F.Y(24.0), C.teal, 4.5);
      LN(g, F.x + F.w - 108, F.y + 20, F.X(43) + 4, F.Y(41.9) - 4, { c: '#5a7a9c', w: 1, d: '2 3', op: .45 });
      LN(g, F.x + F.w - 116, F.y + 38, F.X(25) + 4, F.Y(24.0) - 4, { c: '#5a7a9c', w: 1, d: '2 3', op: .45 });
      TX(g, F.x + F.w - 6, F.y + 19, 'AC 最低点（Q≈43）', { fs: 10.5, fill: '#9dbde3', a: 'end' });
      TX(g, F.x + F.w - 6, F.y + 37, 'AVC 最低点（Q≈25）', { fs: 10.5, fill: '#8fd0c7', a: 'end' });
      var vl = LN(svg, 0, 0, 0, 0, { c: '#4a6b86', w: 1, d: '4 4' });
      var dA = dot(svg, 0, 0, C.blue, 4.2), dV = dot(svg, 0, 0, C.teal, 4.2), dM = dot(svg, 0, 0, C.red, 4.2), dF = dot(svg, 0, 0, C.gray, 3.6);
      var read = TX(g, F.x + 12, F.y + 22, '', { fs: 12, fill: C.tx });
      // 数据点
      data.forEach(function (d) {
        dot(g, F.X(d[0]), F.Y(d[1]), C.blue, 3);
        dot(g, F.X(d[0]), F.Y(d[2]), C.teal, 3);
        if (d[3] <= 100) dot(g, F.X(d[0]), F.Y(d[3]), C.red, 3);
      });
      return {
        render: function () {
          var q = P.Q, x = F.X(q);
          vl.setAttribute('x1', x); vl.setAttribute('x2', x); vl.setAttribute('y1', F.y); vl.setAttribute('y2', F.y + F.h);
          function interp(idx) {
            for (var i = 0; i < data.length - 1; i++) {
              if (q >= data[i][0] && q <= data[i + 1][0]) {
                var r = (q - data[i][0]) / (data[i + 1][0] - data[i][0]);
                return data[i][idx] + (data[i + 1][idx] - data[i][idx]) * r;
              }
            }
            return data[q < data[0][0] ? 0 : data.length - 1][idx];
          }
          var a = interp(1), v = interp(2), m = q >= 47 ? 75 : interp(3), f = 600 / q;
          [dA, dV, dM, dF].forEach(function (d) { d.setAttribute('cx', x); });
          dA.setAttribute('cy', F.Y(a)); dV.setAttribute('cy', F.Y(v)); dM.setAttribute('cy', F.Y(Math.min(96, m))); dF.setAttribute('cy', F.Y(f));
          read.textContent = 'Q=' + q + '：AC=' + a.toFixed(1) + '　AVC=' + v.toFixed(1) + '　AFC=' + f.toFixed(1) + '　MC=' + m.toFixed(1);
          ac.setAttribute('stroke-width', q > 43 ? 3 : 2.4);
        },
        info: function () {
          var q = P.Q;
          var msg = q < 25 ? 'MC 还在下降或刚转向：这是 MP 仍较高、边际报酬还没走到头的阶段。'
            : q < 43 ? 'MC 已高于 AVC 但低于 AC：AVC 被抬起，AC 还在被 AFC 的下降拖着往下走。'
              : 'MC 已高于 AC：再增产只会把平均成本抬高 —— "薄利多销"到这里就到边界了。';
          return 'Q＝' + q + ' 百杯时，AC＝' + (q > 43 ? '41.9→44.7' : '介于 48 与 41.9 之间') + '。' + msg;
        }
      };
    }
  };

  /* ---------------- 图 13：长期 LAC 包络线 ---------------- */
  FIGS.lrac = {
    w: 820, h: 450, dur: 9000,
    steps: ['一家店', '两家店', '三家店', '无数条 → LAC'],
    params: [],
    build: function (svg, P) {
      var F = frame(svg, { x: 80, y: 90, w: 630, h: 296, xmax: 60, ymax: 64, xticks: [0, 10, 20, 30, 40, 50, 60], yticks: [0, 20, 40, 60], xlab: '产量 Q', ylab: '单位成本' });
      var g = F.g;
      function lac(q) { return 36 + 0.02 * Math.pow(q - 32, 2); }
      function sac(q, q0) { return lac(q) + 0.02 * Math.pow(q - q0, 2); }
      function pathOf(fn, col, op, w) {
        var pts = [];
        for (var q = 6; q <= 58; q += 0.5) pts.push([F.X(q), F.Y(fn(q))]);
        return E('path', { d: smooth(pts), fill: 'none', stroke: col, 'stroke-width': w || 2, opacity: op == null ? 1 : op }, g);
      }
      var s1 = pathOf(function (q) { return sac(q, 18); }, C.gray, 1, 2);
      var s2 = pathOf(function (q) { return sac(q, 32); }, C.gray, 1, 2);
      var s3 = pathOf(function (q) { return sac(q, 46); }, C.gray, 1, 2);
      var many = [];
      [10, 24, 39, 53].forEach(function (q0) { many.push(pathOf(function (q) { return sac(q, q0); }, C.gray, .18, 1.2)); });
      var l = pathOf(lac, C.teal, 1, 2.8);
      // 切点
      var t1 = dot(g, F.X(18), F.Y(sac(18, 18)), C.teal, 4.2);
      var t2 = dot(g, F.X(32), F.Y(sac(32, 32)), C.teal, 4.2);
      var t3 = dot(g, F.X(46), F.Y(sac(46, 46)), C.teal, 4.2);
      // 各 SAC 最低点（空心菱形）
      function diamond(q0) {
        var q = q0 === 18 ? 25 : q0 === 32 ? 32 : 39;
        var x = F.X(q), y = F.Y(sac(q, q0));
        return E('path', { d: 'M' + x + ' ' + (y - 4.5) + 'l4.5 4.5l-4.5 4.5l-4.5 -4.5z', fill: 'none', stroke: '#8fa1b6', 'stroke-width': 1.2, opacity: .8 }, g);
      }
      var dia = [diamond(18), diamond(32), diamond(46)];
      var lab = [
        TX(g, F.X(4.4), F.Y(56), 'SAC₁（一家店）', { fs: 10, fill: C.tx3 }),
        TX(g, F.X(39), F.Y(42), 'SAC₂（两家店）', { fs: 10, fill: C.tx3 }),
        TX(g, F.X(50), F.Y(48), 'SAC₃（三家店）', { fs: 10, fill: C.tx3 })
      ];
      var ltag = TX(g, F.X(47), F.Y(lac(47)) + 4, 'LAC', { fs: 12, fill: C.teal, w: 700 });
      // 切线标注
      var tanTag = TX(g, F.X(18), F.Y(sac(18, 18)) + 22, '切点≠最低点', { fs: 10, fill: C.gold });
      var head = TX(g, F.x, 22, '', { fs: 12.5, fill: C.tx, w: 600 });
      var sub = TX(g, F.x, 44, '', { fs: 11.5, fill: C.tx3 });
      return {
        render: function (t) {
          var st = Math.min(3, Math.floor(t * 3.999));
          s1.setAttribute('opacity', st >= 0 ? 1 : 0);
          s2.setAttribute('opacity', st >= 1 ? 1 : 0);
          s3.setAttribute('opacity', st >= 2 ? 1 : 0);
          many.forEach(function (m) { m.setAttribute('opacity', st >= 3 ? .16 : 0); });
          l.setAttribute('opacity', st >= 3 ? 1 : 0);
          [t1, t2, t3].forEach(function (d, i) { d.setAttribute('opacity', st >= i + 1 ? 1 : 0); });
          lab.forEach(function (L0, i) { L0.setAttribute('opacity', st >= i ? 1 : 0); });
          dia.forEach(function (D0, i) { D0.setAttribute('opacity', st >= i ? .8 : 0); });
          tanTag.setAttribute('opacity', st >= 3 ? 1 : 0);
          ltag.setAttribute('opacity', st >= 3 ? 1 : 0);
          head.textContent = ['第一步：只有一家店，SAC₁ 是唯一选择', '第二步：需求上来，可以开两家，选成本更低的那条', '第三步：三家店，包络越来越低', '第四步：无数个规模 ⇒ LAC 是包络线，只在切点相切'][st];
          sub.textContent = st < 3 ? '规模可选的越多，同一产量下的最低成本就越低' : '切点一般不是各 SAC 的最低点——比的是同一产量下不同规模，不是同一条曲线的谷底';
        },
        info: function () {
          return 'LAC 与 SAC₁ 切于 Q=18（SAC₁ 自己的最低点在 Q=25 的右侧），与 SAC₂ 切于其最低点 Q=32，与 SAC₃ 切于 Q=46（其最低点在 Q=39）。<b>包络 ≠ 各谷底连线</b>。';
        }
      };
    }
  };

  /* ==========================================================
     播放器
     ========================================================== */
  function fmt(v) { return (Math.abs(v) >= 10 || v % 1 === 0) ? String(Math.round(v * 100) / 100) : v.toFixed(2); }

  function mount(root) {
    var def = FIGS[root.getAttribute('data-fig')];
    if (!def) return;
    var body = root.querySelector('.fig-body');
    var ctl = root.querySelector('.fig-ctl');
    var stateEl = root.querySelector('.fig-state');
    var svg = E('svg', { viewBox: '0 0 ' + def.w + ' ' + def.h, preserveAspectRatio: 'xMidYMid meet' });
    svg.style.fontFamily = "-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";
    body.appendChild(svg);
    var P = {};
    (def.params || []).forEach(function (p) { P[p.k] = p.v; });
    if (def.modes) P.mode = def.modes[0].v;

    var ctx = {
      setParam: function (k, v) {
        P[k] = v;
        var s = ctl.querySelector('[data-k="' + k + '"]');
        if (s) { s.value = v; if (s.parentNode.querySelector('output')) s.parentNode.querySelector('output').textContent = fmt(v); }
      }
    };
    var api = def.build(svg, P, ctx);
    var t = (def.t0 == null ? 0 : def.t0), playing = false, speed = 1, last = 0, raf = 0;

    // 控制条
    var tl = document.createElement('div'); tl.className = 'tline';
    tl.innerHTML =
      '<button class="btn ic" data-a="reset" title="回到开头">⟲</button>' +
      '<button class="btn ic" data-a="prev" title="上一步">‹</button>' +
      '<button class="btn ic" data-a="play" title="播放/暂停">▶</button>' +
      '<button class="btn ic" data-a="next" title="下一步">›</button>' +
      '<input class="rng" type="range" min="0" max="1000" value="0" step="1">' +
      '<span class="tm">0.0s</span>' +
      '<div class="spd"><button data-s="0.5">0.5×</button><button data-s="1" class="on">1×</button><button data-s="2">2×</button></div>';
    ctl.appendChild(tl);
    var scrub = tl.querySelector('input');
    var tm = tl.querySelector('.tm');
    var playBtn = tl.querySelector('[data-a="play"]');

    if (def.steps) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;width:100%';
      def.steps.forEach(function (s, i) {
        var b = document.createElement('button');
        b.className = 'btn'; b.textContent = ('①②③④⑤⑥⑦⑧⑨⑩'[i] || (i + 1) + '.') + ' ' + s;
        b.addEventListener('click', function () { t = i / (def.steps.length - 1); draw(); });
        row.appendChild(b);
      });
      ctl.appendChild(row);
    }
    if (def.modes) {
      var row2 = document.createElement('div');
      row2.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;width:100%';
      def.modes.forEach(function (m) {
        var b = document.createElement('button');
        b.className = 'btn' + (m.v === P.mode ? ' on' : ''); b.textContent = m.label;
        b.addEventListener('click', function () {
          P.mode = m.v;
          row2.querySelectorAll('.btn').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          draw();
        });
        row2.appendChild(b);
      });
      ctl.appendChild(row2);
    }
    if (def.buttons) {
      var row3 = document.createElement('div');
      row3.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;width:100%';
      def.buttons.forEach(function (b) {
        var el = document.createElement('button');
        el.className = 'btn'; el.textContent = b.label;
        el.addEventListener('click', function () { animateTo(b.set); });
        row3.appendChild(el);
      });
      ctl.appendChild(row3);
    }
    if (def.params && def.params.length) {
      var sl = document.createElement('div'); sl.className = 'sliders';
      def.params.forEach(function (p) {
        if (p.k === 'mode') return;
        var d = document.createElement('div'); d.className = 'sld';
        d.innerHTML = '<label>' + p.label + '</label><input class="rng" type="range" data-k="' + p.k + '" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + p.v + '"><output>' + fmt(p.v) + (p.unit || '') + '</output>';
        var inp = d.querySelector('input'), out = d.querySelector('output');
        inp.addEventListener('input', function () {
          var v = parseFloat(inp.value);
          P[p.k] = v;
          out.textContent = fmt(v) + (p.unit || '');
          if (def.anim && def.anim.k === p.k) {
            t = Math.max(0, Math.min(1, (v - def.anim.from) / (def.anim.to - def.anim.from)));
            sync();
          }
          draw();
        });
        sl.appendChild(d);
      });
      ctl.appendChild(sl);
    }

    function sync() {
      scrub.value = Math.round(t * 1000);
      var d = (def.dur || 6000) / 1000;
      tm.textContent = (t * d).toFixed(1) + 's';
    }
    function draw() {
      if (def.anim) {
        var v = def.anim.from + (def.anim.to - def.anim.from) * t;
        var step = null;
        (def.params || []).forEach(function (p) { if (p.k === def.anim.k) step = p.step; });
        if (step) v = Math.round(v / step) * step;
        ctx.setParam(def.anim.k, v);
      }
      api.render(t);
      stateEl.innerHTML = api.info ? api.info(t) : '';
    }
    function loop(ts) {
      if (!playing) return;
      if (!last) last = ts;
      var dt = ts - last; last = ts;
      t += dt / (def.dur || 6000) * speed;
      if (t >= 1) { t = 1; playing = false; playBtn.textContent = '▶'; playBtn.classList.remove('on'); }
      draw(); sync();
      if (playing) raf = requestAnimationFrame(loop);
    }
    function play() {
      if (t >= 1) t = 0;
      playing = !playing; last = 0;
      playBtn.textContent = playing ? '❚❚' : '▶';
      playBtn.classList.toggle('on', playing);
      if (playing) raf = requestAnimationFrame(loop);
      else cancelAnimationFrame(raf);
    }
    function animateTo(obj) {
      var from = {};
      Object.keys(obj).forEach(function (k) { from[k] = P[k]; });
      var t0 = performance.now(), dur = 520;
      (function step(now) {
        var a = Math.min(1, (now - t0) / dur);
        a = 1 - Math.pow(1 - a, 3);
        Object.keys(obj).forEach(function (k) {
          if (typeof obj[k] !== 'number') return;
          P[k] = from[k] + (obj[k] - from[k]) * a;
          ctx.setParam(k, Math.round(P[k] * 100) / 100);
        });
        draw();
        if (a < 1) requestAnimationFrame(step);
        else { Object.keys(obj).forEach(function (k) { P[k] = obj[k]; ctx.setParam(k, obj[k]); }); draw(); }
      })(t0);
    }

    tl.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a');
      if (a === 'play') play();
      else if (a === 'reset') { t = 0; draw(); sync(); }
      else if (a === 'next') {
        var st = def.steps ? def.steps.length : 4;
        t = Math.min(1, Math.floor(t * (st - 1) + 0.001 + 1) / (st - 1));
        draw(); sync();
      }
      else if (a === 'prev') {
        var st2 = def.steps ? def.steps.length : 4;
        t = Math.max(0, Math.ceil(t * (st2 - 1) - 0.001 - 1) / (st2 - 1));
        draw(); sync();
      }
    });
    tl.querySelectorAll('[data-s]').forEach(function (b) {
      b.addEventListener('click', function () {
        speed = parseFloat(b.getAttribute('data-s'));
        tl.querySelectorAll('[data-s]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
    });
    scrub.addEventListener('input', function () { t = parseFloat(scrub.value) / 1000; draw(); sync(); });

    draw(); sync();
  }

  function boot() {
    document.querySelectorAll('.fig[data-fig]').forEach(function (el) { mount(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* ================= 导论：稀缺、选择与循环 ================= */

  /* 图 0-1：生产可能性边界 */
  FIGS.c0ppf = {
    w: 860, h: 470,
    params: [
      { k: 'g', label: '大炮产量（门）', min: 0, max: 100, step: 5, v: 40 },
      { k: 'b', label: '黄油产量（吨）', min: 0, max: 110, step: 5, v: 70 }
    ],
    modes: [
      { label: '机会成本递增（凹向原点）', v: 0 },
      { label: '机会成本不变（直线）', v: 1 },
      { label: '经济增长：边界外移', v: 2 }
    ],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 88, y: 122, w: 650, h: 300, xmax: 115, ymax: 115,
        xticks: [0, 20, 40, 60, 80, 100], yticks: [0, 20, 40, 60, 80, 100],
        xlab: '大炮（门）', ylab: '黄油（吨）'
      });
      var g = F.g;
      var BP = [[0, 100], [20, 96], [40, 88], [60, 76], [80, 60], [100, 36]];

      // 机会成本递增：过这 6 个点的平滑曲线；不变：两端点连线
      var incPts = BP.map(function (p) { return [F.X(p[0]), F.Y(p[1])]; });
      var linPts = [[F.X(0), F.Y(100)], [F.X(100), F.Y(36)]];
      var incPath = E('path', { d: smooth(incPts), fill: 'none', stroke: C.teal, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, g);
      var linPath = E('path', { d: 'M' + linPts[0][0] + ' ' + linPts[0][1] + 'L' + linPts[1][0] + ' ' + linPts[1][1], fill: 'none', stroke: C.orange || C.gold, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }, g);
      // 增长后的边界
      var growPts = BP.map(function (p) { return [F.X(Math.min(113, p[0] + 8)), F.Y(Math.min(113, p[1] + 10))]; });
      var growPath = E('path', { d: smooth(growPts), fill: 'none', stroke: C.gold, 'stroke-width': 2.6, 'stroke-dasharray': '7 5' }, g);

      var shade = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.red, opacity: .16 }, g);
      var guide = LN(g, 0, 0, 0, 0, { c: C.gold, w: 1.2, d: '4 4' });
      var aDot = dot(g, 0, 0, C.gold, 6);
      var aLab = lbl(g, 0, 0, 'A', C.gold);
      var aVal = TX(g, 0, 0, '', { fs: 10.5, fill: C.gold, a: 'end' });
      var tag = TX(g, 0, 0, '', { fs: 11.5, fill: C.red, w: 600 });

      var head = TX(g, F.x, 26, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 48, '', { fs: 11.5, fill: C.tx3 });

      var incL = lbl(g, F.X(82), F.Y(38), '机会成本递增', C.teal);
      var linL = lbl(g, F.X(56), F.Y(52), '机会成本不变', C.gold);
      var growL = lbl(g, F.X(90), F.Y(74), '增长后', C.gold);
      var eDot0 = dot(g, F.X(0), F.Y(100), C.teal, 3.4);
      var eDot1 = dot(g, F.X(100), F.Y(36), C.teal, 3.4);

      function bAt(gg) {
        if (P.mode === 1) return 100 - 0.64 * gg;
        for (var i = 0; i < BP.length - 1; i++) {
          if (gg >= BP[i][0] && gg <= BP[i + 1][0]) {
            var k = (gg - BP[i][0]) / (BP[i + 1][0] - BP[i][0]);
            return BP[i][1] + k * (BP[i + 1][1] - BP[i][1]);
          }
        }
        return BP[BP.length - 1][1];
      }
      function gAt(bb) {
        var lo = 0, hi = 100;
        for (var i = 0; i < 40; i++) {
          var mid = (lo + hi) / 2;
          if (bAt(mid) > bb) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
      }

      return {
        render: function () {
          var gg = P.g, bb = P.b;
          var b0 = bAt(gg);
          var isInc = P.mode === 0, isLin = P.mode === 1, isGrow = P.mode === 2;

          incPath.setAttribute('opacity', isLin ? 0 : (isGrow ? .38 : 1));
          linPath.setAttribute('opacity', isLin ? 1 : 0);
          growPath.setAttribute('opacity', isGrow ? 1 : 0);
          incL.setAttribute('opacity', isLin ? 0 : (isGrow ? .5 : 1));
          linL.setAttribute('opacity', isLin ? 1 : 0);
          growL.setAttribute('opacity', isGrow ? 1 : 0);
          eDot0.setAttribute('opacity', isLin ? 0 : 1);
          eDot1.setAttribute('opacity', isLin ? 0 : 1);

          var curveB = isGrow ? Math.min(113, b0 + 10) : b0;
          aDot.setAttribute('cx', F.X(gg)); aDot.setAttribute('cy', F.Y(bb));
          aLab.setAttribute('x', F.X(gg) + 10); aLab.setAttribute('y', F.Y(bb) - 9);
          aVal.setAttribute('x', F.X(gg) - 9); aVal.setAttribute('y', F.Y(bb) + 4);
          aVal.textContent = '(' + gg.toFixed(0) + ', ' + bb.toFixed(0) + ')';

          var diff = bb - curveB;
          if (Math.abs(diff) <= 2.6) {
            // 边界上
            shade.setAttribute('opacity', 0);
            guide.setAttribute('opacity', 0);
            tag.setAttribute('x', Math.min(F.X(gg) + 10, F.x + F.w - 230)); tag.setAttribute('y', F.Y(bb) - 30);
            tag.setAttribute('fill', C.teal);
            tag.textContent = '在边界上：有效率，资源刚好用完';
            head.textContent = 'A 在 PPF 上 —— 生产有效率';
            sub.textContent = '要黄油多一点，就必须少造几门炮，没有免费的空间。有效不等于最合意，选哪一点还要看偏好。';
          } else if (diff < 0) {
            // 内部：无效率
            var gx = gAt(bb);
            shade.setAttribute('x', F.X(gg));
            shade.setAttribute('y', F.Y(bb) - 9);
            shade.setAttribute('width', Math.max(0, F.X(gx) - F.X(gg)));
            shade.setAttribute('height', 18);
            shade.setAttribute('opacity', .18);
            guide.setAttribute('x1', F.X(gg)); guide.setAttribute('y1', F.Y(bb));
            guide.setAttribute('x2', F.X(gx)); guide.setAttribute('y2', F.Y(bb));
            guide.setAttribute('opacity', 1);
            tag.setAttribute('x', Math.min(F.X(gg) + 6, F.x + F.w - 205));
            tag.setAttribute('y', F.Y(bb) + 30);
            tag.setAttribute('fill', C.red);
            tag.textContent = '可再多产 ' + Math.max(0, gx - gg).toFixed(0) + ' 门炮，不用牺牲黄油';
            head.textContent = 'A 在边界内 —— 有资源闲置或低效率';
            sub.textContent = '这是"免费的午餐"唯一可能出现的位置：不放弃任何东西，就能把产量往上推到边界。';
          } else {
            // 外部：不可得
            shade.setAttribute('opacity', 0);
            guide.setAttribute('opacity', 0);
            tag.setAttribute('x', Math.min(F.X(gg) + 10, F.x + F.w - 210)); tag.setAttribute('y', F.Y(bb) + 22);
            tag.setAttribute('fill', C.red);
            tag.textContent = '差 ' + (bb - curveB).toFixed(0) + ' 吨，现有资源下做不到';
            head.textContent = 'A 在边界外 —— 现有条件下不可能';
            sub.textContent = '要想到达这里，只能资源增加或技术进步，让整条边界外移（切到第三个模式看）。';
          }
        },
        info: function () {
          var b0 = bAt(P.g);
          var curveB = P.mode === 2 ? Math.min(113, b0 + 10) : b0;
          var rel = P.b - curveB;
          var where = Math.abs(rel) <= 2.6 ? '刚好在边界上（有效率）' : (rel < 0 ? '在边界内（资源未充分利用）' : '在边界外（不可得）');
          var extra = P.mode === 1
            ? '机会成本不变：每多 1 门炮固定放弃 0.64 吨黄油，所以是一条直线。'
            : (P.mode === 2 ? '技术进步或资源增加，整条边界向外移；如果只提升一种产品的能力，就是偏向型外移。' : '机会成本递增：每多 20 门炮，放弃的黄油从 4 吨涨到 24 吨，所以曲线越往右越陡。');
          return '当前 (大炮 ' + P.g + ', 黄油 ' + P.b + ') —— ' + where + '。该产量下边界允许的黄油是 ' + curveB.toFixed(0) + ' 吨。' + extra;
        }
      };
    }
  };

  /* 图 0-2：循环流向图 */
  FIGS.c0flow = {
    w: 860, h: 440, dur: 9000, t0: 0,
    steps: ['要素市场', '产品市场', '加上政府'],
    build: function (svg, P) {
      var g = E('g', {}, svg);

      function box(cx, cy, w, h, title, sub, col) {
        var grp = E('g', {}, g);
        E('rect', {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 8,
          fill: '#121d28', stroke: col, 'stroke-width': 1.6
        }, grp);
        TX(grp, cx, sub ? cy - 3 : cy + 4, title, { fs: 14, fill: '#dae5f0', a: 'middle', w: 700 });
        if (sub) TX(grp, cx, cy + 17, sub, { fs: 10.5, fill: C.tx3, a: 'middle' });
        return grp;
      }
      function arrow(x1, y1, x2, y2, col, w, op) {
        var grp = E('g', { opacity: op == null ? 1 : op }, g);
        LN(grp, x1, y1, x2, y2, { c: col, w: w });
        var ang = Math.atan2(y2 - y1, x2 - x1), s = 6.5;
        E('path', {
          d: 'M' + x2 + ' ' + y2 +
            ' L' + (x2 - s * Math.cos(ang - .45)).toFixed(1) + ' ' + (y2 - s * Math.sin(ang - .45)).toFixed(1) +
            ' L' + (x2 - s * Math.cos(ang + .45)).toFixed(1) + ' ' + (y2 - s * Math.sin(ang + .45)).toFixed(1) + 'z',
          fill: col
        }, grp);
        return grp;
      }
      function band(x, y, w, h, label, col) {
        var grp = E('g', {}, g);
        E('rect', { x: x, y: y, width: w, height: h, rx: 6, fill: col, opacity: .06 }, grp);
        E('rect', { x: x, y: y, width: w, height: h, rx: 6, fill: 'none', stroke: col, 'stroke-opacity': .28, 'stroke-dasharray': '5 5' }, grp);
        TX(grp, x + 12, y + 16, label, { fs: 10.5, fill: col, w: 600, op: .85 });
        return grp;
      }

      // 两个主体
      box(108, 235, 152, 130, '居民户', '家庭 · 要素所有者', C.teal);
      box(752, 235, 152, 130, '企　业', '厂商 · 生产者', C.gold);

      // 上通道：要素市场
      band(206, 96, 448, 112, '要素市场', C.teal);
      var a1 = arrow(186, 132, 672, 132, C.teal, 2);
      var a2 = arrow(672, 180, 186, 180, C.gold, 2);
      TX(g, 430, 122, '劳动 · 土地 · 资本 · 企业家才能', { fs: 11, fill: C.teal, a: 'middle', w: 600 });
      TX(g, 430, 200, '工资 · 地租 · 利息 · 利润', { fs: 11, fill: C.gold, a: 'middle', w: 600 });

      // 下通道：产品市场
      band(206, 268, 448, 112, '产品市场', C.gold);
      var a3 = arrow(672, 304, 186, 304, C.gold, 2);
      var a4 = arrow(186, 352, 672, 352, C.teal, 2);
      var gBotLab = E('g', {}, g);
      TX(gBotLab, 430, 294, '商品与服务', { fs: 11, fill: C.gold, a: 'middle', w: 600 });
      TX(gBotLab, 430, 372, '消费支出', { fs: 11, fill: C.teal, a: 'middle', w: 600 });

      // 政府：嵌在两条通道之间
      var gGov = E('g', {}, g);
      var gInner = gGov;
      var oldG = g;
      g = gInner;
      var govBox = box(430, 238, 150, 46, '政　府', '税收 ↔ 购买', C.purple);
      g = oldG;
      gGov.appendChild(govBox);
      var l1 = LN(gGov, 430, 215, 430, 208, { c: C.purple, w: 1.4, d: '3 3' });
      var l2 = LN(gGov, 430, 261, 430, 268, { c: C.purple, w: 1.4, d: '3 3' });
      gGov.setAttribute('opacity', 0);

      var head = TX(g, 24, 32, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, 24, 54, '', { fs: 11.5, fill: C.tx3 });
      TX(g, 836, 32, '实物 →　货币 ←', { fs: 10.5, fill: C.tx2, a: 'end' });

      return {
        render: function (t) {
          var o2 = Math.min(1, Math.max(0, (t - 0.40) / 0.16));
          var o3 = Math.min(1, Math.max(0, (t - 0.82) / 0.16));
          a1.setAttribute('opacity', 1); a2.setAttribute('opacity', 1);
          a3.setAttribute('opacity', o2); a4.setAttribute('opacity', o2);
          gBotLab.setAttribute('opacity', o2);
          gGov.setAttribute('opacity', o3);
          l1.setAttribute('opacity', o3); l2.setAttribute('opacity', o3);

          if (t < 0.34) {
            head.textContent = '第一幕 · 要素市场：居民户把「能力」卖给企业';
            sub.textContent = '实物（劳动、土地、资本、才能）向右流，货币（工资、地租、利息、利润）反向流回。这一圈决定「为谁生产」。';
          } else if (t < 0.74) {
            head.textContent = '第二幕 · 产品市场：企业把「东西」卖给居民户';
            sub.textContent = '商品与服务向左流回居民户，消费支出反向流回企业。这一圈决定「生产什么」，价格就在这里形成。';
          } else {
            head.textContent = '第三幕 · 加上政府：漏出与注入要平衡';
            sub.textContent = '政府收税（漏出）再购买与转移支付（注入）；居民储蓄（漏出）经银行变成企业投资（注入）。两边失衡，总需求就收缩或扩张。';
          }
        },
        info: function (t) {
          if (t < 0.34) return '要素市场：居民户是<b>卖方</b>，企业是<b>买方</b>。工资、地租、利息、利润都是要素的<b>价格</b>——第 3 章讲成本时，它们就是企业的支出。';
          if (t < 0.74) return '产品市场：企业是<b>卖方</b>，居民户是<b>买方</b>。第 1 章的需求曲线来自左边这户人家，供给曲线来自右边这家企业。';
          return '完整版有四个部门：居民户、企业、政府、国外。<b>漏出</b>＝储蓄＋税收＋进口，<b>注入</b>＝投资＋政府支出＋出口。宏观经济学就是研究这两边怎么平衡。';
        }
      };
    }
  };

  /* ================= 第 1 章：需求、供给与均衡 ================= */

  /* 图 1-1：需求曲线的 α 与 β */
  FIGS.c1demand = {
    w: 820, h: 450, dur: 6000, t0: 0.5,
    anim: { k: 'p', from: 0, to: 14 },
    params: [
      { k: 'a', label: 'α（最大需求量）', min: 10, max: 32, step: 1, v: 23 },
      { k: 'b', label: 'β（价格敏感度）', min: 0.5, max: 3, step: 0.1, v: 1.5 },
      { k: 'p', label: '价格 P（元）', min: 0, max: 15, step: 0.5, v: 8 }
    ],
    buttons: [
      { label: 'α＝30：整线右移', set: { a: 30 } },
      { label: 'β＝3：更平缓', set: { b: 3 } },
      { label: '还原 23 / 1.5', set: { a: 23, b: 1.5 } }
    ],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 104, w: 640, h: 296, xmax: 36, ymax: 18,
        xticks: [0, 6, 12, 18, 24, 30, 36], yticks: [0, 3, 6, 9, 12, 15, 18],
        xlab: 'Q 需求量', ylab: 'P 价格'
      });
      var g = F.g;
      var line = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
      var dQ = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var dP = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var pt = dot(g, 0, 0, C.gold, 5.6);
      var tag = lbl(g, 0, 0, '', C.gold);
      var tQ = TX(g, 0, 0, '', { fs: 10.5, fill: C.blue, a: 'middle' });
      var tP = TX(g, 0, 0, '', { fs: 10.5, fill: C.blue, a: 'end' });
      var eq = TX(g, F.x, 24, '', { fs: 14, fill: C.teal, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var tip = TX(g, F.x, 68, 'α 在横轴（管位置，动它就是"需求的变动"）；β 管陡缓（动它是绕截距旋转，反应更敏感）。', { fs: 11.5, fill: C.tx2 });

      return {
        render: function () {
          var a = P.a, b = P.b, pMax = a / b;
          // 裁剪到画框内
          var pA = Math.min(pMax, 18), qA = Math.max(0, a - b * pA);
          var qB = Math.min(a, 36), pB = Math.max(0, (a - qB) / b);
          line.setAttribute('x1', F.X(qA)); line.setAttribute('y1', F.Y(pA));
          line.setAttribute('x2', F.X(qB)); line.setAttribute('y2', F.Y(pB));

          var p = Math.min(P.p, pMax), q = Math.max(0, a - b * p);
          pt.setAttribute('cx', F.X(q)); pt.setAttribute('cy', F.Y(p));
          tag.setAttribute('x', F.X(q) + 10); tag.setAttribute('y', F.Y(p) - 10);
          tag.textContent = '(' + q.toFixed(1) + ', ' + p.toFixed(1) + ')';

          dQ.setAttribute('x1', F.X(q)); dQ.setAttribute('y1', F.Y(p));
          dQ.setAttribute('x2', F.X(q)); dQ.setAttribute('y2', F.y + F.h);
          dP.setAttribute('x1', F.x); dP.setAttribute('y1', F.Y(p));
          dP.setAttribute('x2', F.X(q)); dP.setAttribute('y2', F.Y(p));
          tQ.setAttribute('x', F.X(q)); tQ.setAttribute('y', F.y + F.h + 34);
          tQ.textContent = 'Q＝' + q.toFixed(1);
          tP.setAttribute('x', F.x - 10); tP.setAttribute('y', F.Y(p) + 4);
          tP.textContent = 'P＝' + p.toFixed(1);

          eq.textContent = 'Qᵈ ＝ ' + a + ' − ' + b.toFixed(1) + 'P';
          sub.textContent = '横轴截距 α＝' + a + '（P＝0 时最大需求量）　纵轴截距 α/β＝' + pMax.toFixed(2) + '（再贵没人买）　图形斜率 −1/β＝' + (-1 / b).toFixed(2);
        },
        info: function () {
          var a = P.a, b = P.b, p = Math.min(P.p, a / b), q = Math.max(0, a - b * p);
          return 'α＝' + a + '、β＝' + b.toFixed(1) + '：P＝' + p.toFixed(1) + ' 时 Q＝<span class="k">' + q.toFixed(1) +
            '</span>。β 越大曲线越平缓，同样降价 1 元，需求量增加 ' + b.toFixed(1) + ' 千克——这就是"对价格更敏感"，也是弹性更大的图形来源。';
        }
      };
    }
  };

  /* 图 1-7：点动 vs 线动 */
  FIGS.c1shift = {
    w: 820, h: 440, dur: 7000, t0: 0.5,
    steps: ['初始：一条线', '① 自身价格变 → 沿曲线走', '② 他因变 → 整条线平移'],
    modes: [{ label: '需求（买方）', v: 0 }, { label: '供给（卖方）', v: 1 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 100, w: 640, h: 292, xmax: 36, ymax: 16,
        xticks: [0, 6, 12, 18, 24, 30, 36], yticks: [0, 4, 8, 12, 16],
        xlab: 'Q 数量', ylab: 'P 价格'
      });
      var g = F.g;
      var base = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
      var moved = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.8, d: '7 5', op: 0 });
      var pt = dot(g, 0, 0, C.red, 5.6);
      var pt2 = dot(g, 0, 0, C.gold, 4.4);
      var tag = lbl(g, 0, 0, '', C.red);
      var arr = E('path', { d: '', fill: 'none', stroke: C.gold, 'stroke-width': 2 }, g);
      var arrH = E('path', { d: '', fill: C.gold }, g);
      var head = TX(g, F.x, 24, '', { fs: 14, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var cmt = TX(g, F.x, 70, '', { fs: 12, fill: C.gold });
      var l0 = TX(g, 0, 0, '', { fs: 12, fill: C.teal, w: 600 });

      return {
        render: function (t) {
          var isD = P.mode === 0;
          // 需求：Q=30-2P；供给：Q=4+2P
          // 端点严格按方程裁到画框内：Q=30+shift-2P（需求）／Q=4+shift+2P（供给）
          function ends(shift, el) {
            var sx, sy, ex, ey;
            if (isD) {
              var q0 = 30 + shift;
              sx = 0; sy = q0 / 2;                       // Q=0 处
              if (sy > 16) { sy = 16; sx = Math.max(0, q0 - 32); }
              ex = q0; ey = 0;                           // P=0 处
              if (q0 > 36) { ex = 36; ey = (q0 - 36) / 2; }
            } else {
              var qb = 4 + shift;
              sx = Math.max(0, qb); sy = qb >= 0 ? 0 : -qb / 2;
              ex = 36; ey = (36 - qb) / 2;
              if (ey > 16) { ey = 16; ex = Math.min(36, qb + 32); }
            }
            el.setAttribute('x1', F.X(sx)); el.setAttribute('y1', F.Y(sy));
            el.setAttribute('x2', F.X(ex)); el.setAttribute('y2', F.Y(ey));
          }
          var stage = t < 0.25 ? 0 : (t < 0.75 ? 1 : 2);
          ends(0, base);
          moved.setAttribute('opacity', stage === 2 ? 1 : 0);
          ends(isD ? 8 : -6, moved);

          if (stage === 0) {
            pt.setAttribute('opacity', 0); pt2.setAttribute('opacity', 0);
            tag.textContent = ''; arr.setAttribute('d', ''); arrH.setAttribute('d', '');
            head.textContent = isD ? '需求曲线：Qᵈ ＝ 30 − 2P' : '供给曲线：Qˢ ＝ 4 + 2P';
            sub.textContent = isD ? '"需求"是一整条关系，不是某一天的成交量。' : '供给与需求镜像同构：价格与供给量同方向变动。';
            l0.setAttribute('x', F.X(2)); l0.setAttribute('y', F.Y(15));
            l0.textContent = isD ? 'D' : 'S';
          } else if (stage === 1) {
            var u = (t - 0.25) / 0.5;
            var p = isD ? 12 - 4 * u : 3 + 4 * u;
            var q = isD ? 30 - 2 * p : 4 + 2 * p;
            pt.setAttribute('opacity', 1); pt2.setAttribute('opacity', 0);
            pt.setAttribute('cx', F.X(q)); pt.setAttribute('cy', F.Y(p));
            tag.setAttribute('x', F.X(q) + 10); tag.setAttribute('y', F.Y(p) - 10);
            tag.textContent = '(' + q.toFixed(0) + ', ' + p.toFixed(0) + ')';
            arr.setAttribute('d', '');
            cmt.textContent = isD ? '价格动 ⇒ 点沿同一条 D 移动 ⇒ 需求量变化' : '价格动 ⇒ 点沿同一条 S 移动 ⇒ 供给量变化';
            head.textContent = isD ? 'P 从 12 降到 8' : 'P 从 3 升到 7';
            sub.textContent = isD ? '需求量 6 → 14：这是"需求量"的变动。' : '供给量 10 → 18：这是"供给量"的变化。';
            l0.textContent = isD ? 'D' : 'S'; l0.setAttribute('x', F.X(2)); l0.setAttribute('y', F.Y(15));
          } else {
            pt.setAttribute('opacity', .5); pt2.setAttribute('opacity', 0);
            tag.textContent = ''; arrH.setAttribute('d', '');
            cmt.textContent = isD ? '收入↑/偏好↑ ⇒ D 右移 ⇒ 需求增加（线动）' : '成本↑/技术退步 ⇒ S 左移 ⇒ 供给减少（线动）';
            head.textContent = isD ? '整条线右移 8 个单位' : '整条线左移 6 个单位';
            sub.textContent = isD ? '同一价格下，需求量从 14 变成 22 —— 这才是"需求的变动"。' : '同一价格下，供给量从 14 变成 8 —— 这才是"供给的变动"。';
            var ax1 = isD ? 24 : 30, ax2 = isD ? 32 : 22, ay = isD ? 13 : 11;
            arr.setAttribute('d', 'M' + F.X(ax1) + ' ' + F.Y(ay) + ' L' + F.X(ax2) + ' ' + F.Y(ay));
            arrH.setAttribute('d', 'M' + F.X(ax2) + ' ' + F.Y(ay) +
              'l' + (isD ? -7 : 7) + ' -4v8z');
            arrH.setAttribute('opacity', 1);
            l0.textContent = isD ? 'D₁' : 'S₁';
            l0.setAttribute('x', F.X(isD ? 24 : 4)); l0.setAttribute('y', F.Y(14));
          }
        },
        info: function (t) {
          var stage = t < 0.25 ? 0 : (t < 0.75 ? 1 : 2);
          var isD = P.mode === 0;
          if (stage === 0) return '这是' + (isD ? '需求曲线' : '供给曲线') + '本身。它描述的是一整组"价格—数量"关系，不是某一次买卖。';
          if (stage === 1) return '自身价格变化只会让你' + (isD ? '<b>沿同一条曲线</b>滑动：价格降、需求量增。' : '<b>沿同一条曲线</b>滑动：价格升、供给量增。') + '曲线位置没动，动的只是点。';
          return '收入、偏好、成本、技术这些"他因"变了，才让<b>整条曲线搬家</b>：' + (isD ? '右移＝需求增加。' : '左移＝供给减少。') + '题目里只要出现"别的因素"，就先想线动。';
        }
      };
    }
  };

  /* 图 1-9 / 1-10：均衡与超额供求 */
  FIGS.c1eq = {
    w: 820, h: 450, dur: 7000, t0: 0.5,
    anim: { k: 'p', from: 8, to: 4 },
    params: [{ k: 'p', label: '市场价格 P', min: 1, max: 9, step: 0.5, v: 7 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 108, w: 640, h: 288, xmax: 26, ymax: 10,
        xticks: [0, 5, 10, 15, 20, 25], yticks: [0, 2, 4, 6, 8, 10],
        xlab: 'Q 数量', ylab: 'P 价格'
      });
      var g = F.g;
      var PE = 4, QE = 12;
      var shade = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.red, opacity: .16 }, g);
      var dLine = LN(g, F.X(0), F.Y(10), F.X(20), F.Y(0), { c: C.teal, w: 2.8 });
      var sLine = LN(g, F.X(4), F.Y(0), F.X(26), F.Y(11), { c: C.gold, w: 2.8 });
      var pLine = LN(g, 0, 0, 0, 0, { c: C.blue, w: 2, d: '7 5' });
      var eDot = dot(g, F.X(QE), F.Y(PE), C.purple, 6);
      var eLab = lbl(g, F.X(QE) + 10, F.Y(PE) - 8, 'E', C.purple);
      var dDot = dot(g, 0, 0, C.teal, 4.6), sDot = dot(g, 0, 0, C.gold, 4.6);
      var qTag = TX(g, 0, 0, '', { fs: 10.5, fill: C.blue, a: 'middle' });
      var pTag = TX(g, 0, 0, '', { fs: 11, fill: C.blue, a: 'end' });
      var head = TX(g, F.x, 24, '', { fs: 14, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 12, fill: C.tx3 });
      var gap = TX(g, 0, 0, '', { fs: 11.5, fill: C.red, a: 'middle' });
      var dLab = TX(g, F.X(21), F.Y(1), 'D', { fs: 12, fill: C.teal, w: 700 });
      var sLab = TX(g, F.X(25), F.Y(10.4), 'S', { fs: 12, fill: C.gold, w: 700 });

      return {
        render: function () {
          var p = P.p;
          var qd = Math.max(0, 20 - 2 * p), qs = Math.max(0, 4 + 2 * p);
          pLine.setAttribute('x1', F.x); pLine.setAttribute('y1', F.Y(p));
          pLine.setAttribute('x2', F.x + F.w); pLine.setAttribute('y2', F.Y(p));
          var lo = Math.min(qd, qs), hi = Math.max(qd, qs);
          shade.setAttribute('x', F.X(lo)); shade.setAttribute('y', F.Y(p));
          shade.setAttribute('width', Math.max(0, F.X(hi) - F.X(lo))); shade.setAttribute('height', 0);
          shade.setAttribute('height', Math.max(0, F.y + F.h - F.Y(p)));
          shade.setAttribute('opacity', Math.abs(qd - qs) > .2 ? .16 : 0);
          dDot.setAttribute('cx', F.X(qd)); dDot.setAttribute('cy', F.Y(p));
          sDot.setAttribute('cx', F.X(qs)); sDot.setAttribute('cy', F.Y(p));
          qTag.setAttribute('x', F.X((qd + qs) / 2)); qTag.setAttribute('y', F.Y(p) + 20);
          qTag.textContent = 'Δ＝' + Math.abs(qd - qs).toFixed(0);
          pTag.setAttribute('x', F.x - 10); pTag.setAttribute('y', F.Y(p) + 4);
          pTag.textContent = 'P＝' + p.toFixed(1);
          var d = Math.abs(p - PE);
          if (d < .3) {
            head.textContent = 'P ＝ Pᴇ ＝ 4：既无短缺，也无过剩';
            sub.textContent = 'Qᵈ＝Qˢ＝12。价格不再变动，这个点就是均衡点 E。';
            gap.textContent = '';
          } else if (p > PE) {
            head.textContent = 'P＝' + p.toFixed(1) + ' 高于均衡价：超额供给 ' + (qs - qd).toFixed(0);
            sub.textContent = '货压在手里，卖方主动降价 → 价格下行，直到 4 元。';
            gap.textContent = '过剩 → 降价';
            gap.setAttribute('fill', C.red);
            gap.setAttribute('x', F.X((qd + qs) / 2)); gap.setAttribute('y', F.Y(p) - 10);
          } else {
            head.textContent = 'P＝' + p.toFixed(1) + ' 低于均衡价：超额需求 ' + (qd - qs).toFixed(0);
            sub.textContent = '买不到货，买方加价抢购 → 价格上行，直到 4 元。';
            gap.textContent = '短缺 → 涨价';
            gap.setAttribute('fill', C.green);
            gap.setAttribute('x', F.X((qd + qs) / 2)); gap.setAttribute('y', F.Y(p) - 10);
          }
        },
        info: function () {
          var p = P.p, qd = Math.max(0, 20 - 2 * p), qs = Math.max(0, 4 + 2 * p);
          if (Math.abs(p - 4) < .3) return 'P＝4 恰好是交点：Qᵈ＝Qˢ＝<span class="k">12</span>。市场既没有排队的买者，也没有卖不掉的货，价格没有变动的动力。';
          return 'P＝' + p.toFixed(1) + '：Qᵈ＝' + qd.toFixed(0) + '，Qˢ＝' + qs.toFixed(0) + '，缺口 ' + Math.abs(qd - qs).toFixed(0) +
            '。' + (p > 4 ? '供给方之间开始压价，价格向下走。' : '买方之间开始抬价，价格向上走。') + '注意：<b>实际成交量取短边</b>，等于 ' + Math.min(qd, qs).toFixed(0) + '。';
        }
      };
    }
  };

  /* 图 1-13：点弹性沿直线变化 + 总收益 */
  FIGS.c1elast = {
    w: 820, h: 480, dur: 9000, t0: 0.35,
    anim: { k: 'q', from: 2, to: 22 },
    params: [{ k: 'q', label: '需求量 Q（千克）', min: 1, max: 22, step: 0.5, v: 12 }],
    build: function (svg, P) {
      var A = frame(svg, {
        x: 80, y: 96, w: 640, h: 200, xmax: 26, ymax: 18,
        xticks: [0, 6, 12, 18, 24], yticks: [0, 6, 12, 18],
        xlab: 'Q', ylab: 'P'
      });
      var B = frame(svg, {
        x: 80, y: 372, w: 640, h: 88, xmax: 26, ymax: 100,
        xticks: [0, 6, 12, 18, 24], yticks: [0, 50, 100],
        xlab: 'Q', ylab: 'TR'
      });
      var ga = A.g, gb = B.g;
      var alpha = 23, beta = 1.5;
      function Pof(q) { return Math.max(0, (alpha - q) / beta); }
      function TRof(q) { return q * Pof(q); }

      var dLine = LN(ga, A.X(0), A.Y(alpha / beta), A.X(alpha), A.Y(0), { c: C.teal, w: 2.8 });
      var mid = LN(ga, A.X(11.5), A.Y(0), A.X(11.5), A.Y(Pof(11.5)), { c: '#3d5670', w: 1, d: '3 3' });
      var midDot = dot(ga, A.X(11.5), A.Y(Pof(11.5)), C.purple, 5);
      var midLab = lbl(ga, A.X(11.5) + 8, A.Y(Pof(11.5)) - 8, '中点 |Ep|＝1', C.purple);
      var pt = dot(ga, 0, 0, C.gold, 6);
      var tag = lbl(ga, 0, 0, '', C.gold);
      var vq = LN(ga, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var vp = LN(ga, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var head = TX(ga, A.x, 22, '', { fs: 13, fill: C.tx, w: 600 });

      var pts = [];
      for (var q = 0.5; q <= 23; q += 0.5) pts.push([B.X(q), B.Y(TRof(q))]);
      var trPath = E('path', { d: smooth(pts), fill: 'none', stroke: C.gold, 'stroke-width': 2.4 }, gb);
      var trDot = dot(gb, 0, 0, C.gold, 5);
      var trLine = LN(gb, 0, 0, 0, 0, { c: '#5a7a9c', w: 1, d: '3 3' });
      var trLab = TX(gb, 0, 0, '', { fs: 10.5, fill: C.gold, a: 'middle' });
      var read = TX(gb, A.x + A.w - 6, B.y + 14, '', { fs: 11.5, fill: C.tx2, a: 'end' });

      return {
        render: function () {
          var q = P.q, p = Pof(q), ep = beta * p / q, tr = q * p;
          pt.setAttribute('cx', A.X(q)); pt.setAttribute('cy', A.Y(p));
          tag.setAttribute('x', A.X(q) + 9); tag.setAttribute('y', A.Y(p) - 9);
          tag.textContent = '(' + q.toFixed(1) + ', ' + p.toFixed(2) + ')';
          vq.setAttribute('x1', A.X(q)); vq.setAttribute('y1', A.Y(p));
          vq.setAttribute('x2', A.X(q)); vq.setAttribute('y2', A.y + A.h);
          vp.setAttribute('x1', A.x); vp.setAttribute('y1', A.Y(p));
          vp.setAttribute('x2', A.X(q)); vp.setAttribute('y2', A.Y(p));
          trDot.setAttribute('cx', B.X(q)); trDot.setAttribute('cy', B.Y(tr));
          trLine.setAttribute('x1', B.X(q)); trLine.setAttribute('y1', B.Y(0));
          trLine.setAttribute('x2', B.X(q)); trLine.setAttribute('y2', B.Y(tr));
          trLab.setAttribute('x', B.X(q)); trLab.setAttribute('y', B.Y(tr) - 8);
          trLab.textContent = 'TR＝' + tr.toFixed(1);
          var verdict = ep > 1.02 ? '富有弹性' : (ep < .98 ? '缺乏弹性' : '单位弹性');
          head.textContent = '|Ep| ＝ β·P/Q ＝ 1.5 × ' + p.toFixed(2) + ' / ' + q.toFixed(1) + ' ＝ ' + ep.toFixed(2) + '　（' + verdict + '）';
          read.textContent = 'TR 在 Q＝11.5 处最大（88.2），正好是 |Ep|＝1 的位置';
        },
        info: function () {
          var q = P.q, p = Pof(q), ep = beta * p / q, tr = q * p;
          var v = ep > 1.02 ? '富有弹性' : (ep < .98 ? '缺乏弹性' : '单位弹性');
          return 'Q＝' + q.toFixed(1) + '、P＝' + p.toFixed(2) + '：点弹性 |Ep|＝<span class="k">' + ep.toFixed(2) + '</span>，属于<b>' + v +
            '</b>；总收益 TR＝' + tr.toFixed(1) + '。' +
            (ep > 1 ? '此时降价能增收——量的增幅超过价的跌幅。' : ep < 1 ? '此时降价反而减收——量的增幅追不上价的跌幅。' : '此时 TR 达到最大，涨价降价都不增收。');
        }
      };
    }
  };

  /* 图 1-22：税收楔子与税负分摊 */
  FIGS.c1tax = {
    w: 820, h: 460, dur: 6000, t0: 0.4,
    anim: { k: 'T', from: 0, to: 5 },
    params: [{ k: 'T', label: '单位税 T（元）', min: 0, max: 6, step: 0.5, v: 2 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 106, w: 640, h: 286, xmax: 140, ymax: 30,
        xticks: [0, 20, 40, 60, 80, 100, 120, 140], yticks: [0, 5, 10, 15, 20, 25, 30],
        xlab: 'Q', ylab: 'P（元）'
      });
      var g = F.g;
      var dLine = LN(g, F.X(0), F.Y(25), F.X(140), F.Y(25 - 0.15 * 140), { c: C.teal, w: 2.8 });
      var sLine = LN(g, F.X(0), F.Y(5), F.X(140), F.Y(5 + 0.05 * 140), { c: C.gold, w: 2.8 });
      var stLine = LN(g, 0, 0, 0, 0, { c: C.red, w: 2.6, d: '7 5' });
      var cRect = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.blue, opacity: .26 }, g);
      var pRect = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.green, opacity: .24 }, g);
      var e0 = dot(g, F.X(100), F.Y(10), C.purple, 5.4);
      var e1 = dot(g, 0, 0, C.red, 5.4);
      var l0 = lbl(g, F.X(100) + 8, F.Y(10) - 8, 'E', C.purple);
      var l1 = lbl(g, 0, 0, "E′", C.red);
      var pbLine = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var psLine = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var pbTx = TX(g, 0, 0, '', { fs: 10.5, fill: C.blue, a: 'end' });
      var psTx = TX(g, 0, 0, '', { fs: 10.5, fill: C.green, a: 'end' });
      var peTx = TX(g, 0, 0, 'Pᴇ＝10', { fs: 10.5, fill: C.purple, a: 'end' });
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var cLab = lbl(g, 0, 0, '', '#9dbde3', 'middle');
      var pLab = lbl(g, 0, 0, '', '#8fd0c7', 'middle');

      return {
        render: function () {
          var T = P.T;
          var Q = 100 - 5 * T;
          var Pb = 25 - 0.15 * Q;
          var Ps = Pb - T;
          stLine.setAttribute('x1', F.X(0)); stLine.setAttribute('y1', F.Y(5 + T));
          stLine.setAttribute('x2', F.X(140)); stLine.setAttribute('y2', F.Y(5 + T + 0.05 * 140));
          stLine.setAttribute('opacity', T > 0 ? 1 : 0);
          e1.setAttribute('cx', F.X(Q)); e1.setAttribute('cy', F.Y(Pb));
          e1.setAttribute('opacity', T > 0 ? 1 : 0);
          l1.setAttribute('x', F.X(Q) + 9); l1.setAttribute('y', F.Y(Pb) - 8);
          l1.setAttribute('opacity', T > 0 ? 1 : 0);
          // 两个矩形
          cRect.setAttribute('x', F.X(0)); cRect.setAttribute('y', F.Y(Pb));
          cRect.setAttribute('width', F.X(Q) - F.X(0)); cRect.setAttribute('height', Math.max(0, F.Y(10) - F.Y(Pb)));
          cRect.setAttribute('opacity', T > 0 ? .26 : 0);
          pRect.setAttribute('x', F.X(0)); pRect.setAttribute('y', F.Y(10));
          pRect.setAttribute('width', F.X(Q) - F.X(0)); pRect.setAttribute('height', Math.max(0, F.Y(Ps) - F.Y(10)));
          pRect.setAttribute('opacity', T > 0 ? .24 : 0);
          pbLine.setAttribute('x1', F.x); pbLine.setAttribute('y1', F.Y(Pb));
          pbLine.setAttribute('x2', F.X(Q)); pbLine.setAttribute('y2', F.Y(Pb));
          psLine.setAttribute('x1', F.x); psLine.setAttribute('y1', F.Y(Ps));
          psLine.setAttribute('x2', F.X(Q)); psLine.setAttribute('y2', F.Y(Ps));
          // 税楔很薄时三个价格挨得太近，标签上下错开：Pb 贴线上方、Ps 贴线下方
          pbTx.setAttribute('x', F.x - 10); pbTx.setAttribute('y', F.Y(Pb) - 3);
          pbTx.textContent = 'Pb＝' + Pb.toFixed(2);
          psTx.setAttribute('x', F.x - 10); psTx.setAttribute('y', F.Y(Ps) + 13);
          psTx.textContent = 'Ps＝' + Ps.toFixed(2);
          peTx.setAttribute('opacity', 0);
          cLab.setAttribute('x', F.X(Q * 0.34));
          cLab.setAttribute('y', F.Y(Pb + (10 - Pb) * 0.3) + 4);
          cLab.textContent = T > 0.4 ? '买方承担 ' + ((Pb - 10) * Q).toFixed(0) + ' 元（' + (100 * (Pb - 10) / T).toFixed(0) + '%）' : '';
          pLab.setAttribute('x', F.X(Q * 0.72));
          pLab.setAttribute('y', F.Y(Ps + (10 - Ps) * 0.7) + 4);
          pLab.textContent = T > 0.4 ? '卖方承担 ' + ((10 - Ps) * Q).toFixed(0) + ' 元（' + (100 * (10 - Ps) / T).toFixed(0) + '%）' : '';
          head.textContent = 'T ＝ ' + T.toFixed(1) + ' 元／单位：成交量从 100 降到 ' + Q.toFixed(0);
          sub.textContent = T > 0
            ? '买者实付 ' + Pb.toFixed(2) + '，卖者净得 ' + Ps.toFixed(2) + '，两者之差正好是 T。'
            : '把税率拖到 0，就是税前均衡：Pᴇ＝10、Qᴇ＝100。';
        },
        info: function () {
          var T = P.T, Q = 100 - 5 * T, Pb = 25 - 0.15 * Q, Ps = Pb - T;
          if (T < .01) return '税前均衡：Qᴇ＝<span class="k">100</span>，Pᴇ＝<span class="k">10</span> 元。此时需求弹性 0.67、供给弹性 2——买方更"躲不开"。';
          return 'T＝' + T.toFixed(1) + '：Q′＝' + Q.toFixed(0) + '，买者付 <span class="k">' + Pb.toFixed(2) + '</span>，卖者得 <span class="k">' + Ps.toFixed(2) +
            '</span>。税收总额 ' + (T * Q).toFixed(0) + ' 元，买方担 ' + ((Pb - 10) * Q).toFixed(0) + '（' + (100 * (Pb - 10) / T).toFixed(0) +
            '%）、卖方担 ' + ((10 - Ps) * Q).toFixed(0) + '（' + (100 * (10 - Ps) / T).toFixed(0) + '%）。弹性小的那方多掏钱。';
        }
      };
    }
  };

  /* 图 1-20 / 1-21：支持价格与限制价格 */
  FIGS.c1price = {
    w: 820, h: 450, dur: 6000, t0: 0.5,
    anim: { k: 'px', from: 4, to: 7 },
    params: [{ k: 'px', label: '管制价格 P', min: 1, max: 9, step: 0.5, v: 6 }],
    modes: [{ label: '支持价格（地板价）', v: 0 }, { label: '限制价格（天花板价）', v: 1 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 106, w: 640, h: 286, xmax: 26, ymax: 10,
        xticks: [0, 5, 10, 15, 20, 25], yticks: [0, 2, 4, 6, 8, 10],
        xlab: 'Q', ylab: 'P'
      });
      var g = F.g, PE = 4, QE = 12;
      var dLine = LN(g, F.X(0), F.Y(10), F.X(20), F.Y(0), { c: C.teal, w: 2.8 });
      var sLine = LN(g, F.X(4), F.Y(0), F.X(26), F.Y(11), { c: C.gold, w: 2.8 });
      var eDot = dot(g, F.X(QE), F.Y(PE), C.purple, 5.6);
      var eLab = lbl(g, F.X(QE) + 9, F.Y(PE) - 8, 'E', C.purple);
      var pxLine = LN(g, 0, 0, 0, 0, { c: C.red, w: 2.4 });
      var shade = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.red, opacity: .18 }, g);
      var dDot = dot(g, 0, 0, C.teal, 4.4), sDot = dot(g, 0, 0, C.gold, 4.4);
      var gapTx = TX(g, 0, 0, '', { fs: 11.5, fill: C.red, a: 'middle', w: 600 });
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var pxTx = TX(g, 0, 0, '', { fs: 10.5, fill: C.red, a: 'end' });
      var dL = TX(g, F.X(20.4), F.Y(0.6), 'D', { fs: 12, fill: C.teal, w: 700 });
      var sL = TX(g, F.X(25), F.Y(10.2), 'S', { fs: 12, fill: C.gold, w: 700 });

      return {
        render: function () {
          var px = P.px, isFloor = P.mode === 0;
          var qd = Math.max(0, 20 - 2 * px), qs = Math.max(0, 4 + 2 * px);
          pxLine.setAttribute('x1', F.x); pxLine.setAttribute('y1', F.Y(px));
          pxLine.setAttribute('x2', F.x + F.w); pxLine.setAttribute('y2', F.Y(px));
          pxTx.setAttribute('x', F.x - 10); pxTx.setAttribute('y', F.Y(px) + 4);
          pxTx.textContent = (isFloor ? 'P₁＝' : 'P₁＝') + px.toFixed(1);
          dDot.setAttribute('cx', F.X(qd)); dDot.setAttribute('cy', F.Y(px));
          sDot.setAttribute('cx', F.X(qs)); sDot.setAttribute('cy', F.Y(px));
          var binds = isFloor ? px > PE : px < PE;
          var lo = Math.min(qd, qs), hi = Math.max(qd, qs);
          shade.setAttribute('x', F.X(lo)); shade.setAttribute('y', F.Y(px));
          shade.setAttribute('width', Math.max(0, F.X(hi) - F.X(lo)));
          shade.setAttribute('height', Math.max(0, F.y + F.h - F.Y(px)));
          shade.setAttribute('fill', isFloor ? C.red : C.green);
          shade.setAttribute('opacity', binds ? .18 : 0);
          gapTx.setAttribute('x', F.X((lo + hi) / 2)); gapTx.setAttribute('y', F.Y(px) - 10);
          if (!binds) {
            head.textContent = isFloor ? '价格托在均衡价之上才叫"地板价"——现在这条线在 E 下面，不起作用' : '价格压在均衡价之下才叫"天花板价"——现在这条线在 E 上面，不起作用';
            sub.textContent = '没有约束力时，市场照旧回到 4 元、12 件。';
            gapTx.textContent = '无约束力';
            gapTx.setAttribute('fill', C.tx3);
          } else if (isFloor) {
            head.textContent = '支持价格 P₁＝' + px.toFixed(1) + ' ＞ Pᴇ：超额供给 ' + (qs - qd).toFixed(0);
            sub.textContent = '卖不掉的部分只能由政府采购、补贴出口或限产消化——这是"地板价"的代价。';
            gapTx.textContent = '过剩 ' + (qs - qd).toFixed(0) + ' → 政府收购';
            gapTx.setAttribute('fill', C.red);
          } else {
            head.textContent = '限制价格 P₁＝' + px.toFixed(1) + ' ＜ Pᴇ：超额需求 ' + (qd - qs).toFixed(0);
            sub.textContent = '短缺不会消失，只会换形式：排队、配给、凭票、抽签，以及黑市高价。';
            gapTx.textContent = '短缺 ' + (qd - qs).toFixed(0) + ' → 排队／黑市';
            gapTx.setAttribute('fill', C.green);
          }
        },
        info: function () {
          var px = P.px, isFloor = P.mode === 0;
          var qd = Math.max(0, 20 - 2 * px), qs = Math.max(0, 4 + 2 * px);
          var binds = isFloor ? px > 4 : px < 4;
          if (!binds) return '这条管制线落在均衡价的' + (isFloor ? '下方' : '上方') + '，与市场结果不冲突，所以<b>没有实际约束力</b>，价格仍然是 4 元。';
          return (isFloor ? '支持价格' : '限制价格') + ' P＝' + px.toFixed(1) + '：Qᵈ＝' + qd.toFixed(0) + '、Qˢ＝' + qs.toFixed(0) +
            '，' + (isFloor ? '供给比需求多 ' + (qs - qd).toFixed(0) + '，出现过剩。' : '需求比供给多 ' + (qd - qs).toFixed(0) + '，出现短缺与黑市。') +
            '实际成交量取短边 ' + Math.min(qd, qs).toFixed(0) + '。';
        }
      };
    }
  };

  /* 图 1-25：蛛网模型三种形态 */
  FIGS.c1cobweb = {
    w: 820, h: 460, dur: 8000, t0: 0.6,
    steps: ['第 1 期', '第 2 期', '第 3 期', '第 4 期', '第 5 期', '第 6 期'],
    modes: [
      { label: '收敛 β=2＞δ=1', v: 0 },
      { label: '发散 β=1＜δ=2', v: 1 },
      { label: '封闭 β=δ=1', v: 2 }
    ],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 80, y: 104, w: 640, h: 300, xmax: 14, ymax: 9,
        xticks: [0, 2, 4, 6, 8, 10, 12, 14], yticks: [0, 3, 6, 9],
        xlab: 'Q 数量', ylab: 'P 价格'
      });
      var g = F.g;
      var dLine = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
      var sLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.8 });
      var path = E('path', { d: '', fill: 'none', stroke: C.red, 'stroke-width': 2, opacity: .9 }, g);
      var eDot = dot(g, 0, 0, C.purple, 5.2);
      var eLab = lbl(g, 0, 0, 'E', C.purple);
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var read = TX(g, F.x, 70, '', { fs: 11.5, fill: C.gold });
      var seq = [];

      function params() {
        if (P.mode === 0) return { b: 2, d: 1, a: 10, g: 0 };
        if (P.mode === 1) return { b: 1, d: 2, a: 10, g: 0 };
        return { b: 1, d: 1, a: 10, g: 0 };
      }

      return {
        render: function (t) {
          var m = params(), b = m.b, d = m.d, a = m.a, gm = m.g;
          // 需求 P = (a - Q)/b；供给 P = (Q - gm)/d，均裁剪到画框
          var pTop = Math.min(a / b, 9);
          var qAtTop = a - b * pTop;
          var qRight = Math.min(a, 14), pRight = Math.max(0, (a - qRight) / b);
          dLine.setAttribute('x1', F.X(Math.max(0, qAtTop))); dLine.setAttribute('y1', F.Y(pTop));
          dLine.setAttribute('x2', F.X(qRight)); dLine.setAttribute('y2', F.Y(pRight));
          // 供给 P=(Q-gm)/d：上端在 P=9 处，横坐标 Q=d*9+gm，超出画框则裁到 14
          var qStop = Math.min(14, d * 9 + gm);
          var pStop = (qStop - gm) / d;
          var pS0 = Math.max(0, (0 - gm) / d);
          sLine.setAttribute('x1', F.X(0)); sLine.setAttribute('y1', F.Y(pS0));
          sLine.setAttribute('x2', F.X(qStop)); sLine.setAttribute('y2', F.Y(pStop));
          // 均衡：a - bP = dP + gm
          var QE = (a * d + b * gm) / (b + d);
          var PE = (a - QE) / b;
          eDot.setAttribute('cx', F.X(QE)); eDot.setAttribute('cy', F.Y(PE));
          eLab.setAttribute('x', F.X(QE) + 8); eLab.setAttribute('y', F.Y(PE) - 8);
          // 序列
          var k = Math.round(t * 5);
          // 起点价格按情形设定：收敛型从高位起步才看得出螺旋；发散/封闭型用教材的 P0=3
          var p = P.mode === 0 ? 7.5 : 3, dstr = 'M' + F.X(0) + ' ' + F.Y(p);
          seq = [p];
          for (var i = 1; i <= k; i++) {
            var q = d * p + gm;                        // 本期供给量（由上一期价格决定）
            if (q < 0) q = 0;
            var np = (a - q) / b;                      // 本期价格由需求决定
            if (q > 14 || np < 0 || np > 9) {          // 越出画框就停笔，别画到坐标轴外面
              dstr += ' L' + F.X(Math.min(q, 14)) + ' ' + F.Y(p);
              break;
            }
            dstr += ' L' + F.X(q) + ' ' + F.Y(p);
            dstr += ' L' + F.X(q) + ' ' + F.Y(np);
            p = np; seq.push(p);
          }
          path.setAttribute('d', dstr);
          var trend = P.mode === 0 ? '震荡收敛到均衡' : (P.mode === 1 ? '越震越远（发散）' : '等幅震荡（封闭）');
          head.textContent = (P.mode === 0 ? 'β＝2 ＞ δ＝1' : (P.mode === 1 ? 'β＝1 ＜ δ＝2' : 'β＝δ＝1')) + '：' + trend;
          sub.textContent = '均衡 P*＝' + PE.toFixed(2) + '　当前第 ' + (k + 1) + ' 期价格 P＝' + p.toFixed(2);
          read.textContent = '价格序列：' + seq.map(function (v) { return v.toFixed(2); }).join(' → ');
        },
        info: function () {
          var m = params();
          if (P.mode === 0) return 'β＞δ：需求方对价格的反应更大，价格一旦偏离就被拉回来。<b>收敛型蛛网</b>，现实里对应"猪周期会自己平复"的情形。';
          if (P.mode === 1) return 'β＜δ：供给方反应更猛，价格被越推越远。<b>发散型蛛网</b>——负价格是模型外推的结果，现实中会被停产打断。';
          return 'β＝δ：两方反应一样大，价格在两点之间来回跳，永不收敛。<b>封闭型蛛网</b>，是临界情形。';
        }
      };
    }
  };

  /* 谷贱伤农 */
  FIGS.c1harvest = {
    w: 820, h: 460, dur: 6000, t0: 0.5,
    anim: { k: 'dQ', from: 0, to: 40 },
    params: [{ k: 'dQ', label: '丰收幅度（亿斤）', min: 0, max: 40, step: 5, v: 20 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 84, y: 106, w: 636, h: 292, xmax: 320, ymax: 8,
        xticks: [0, 50, 100, 150, 200, 250, 300], yticks: [0, 2, 4, 6, 8],
        xlab: 'Q（亿斤）', ylab: 'P（元/斤）'
      });
      var g = F.g;
      var dLine = LN(g, F.X(0), F.Y(7), F.X(280), F.Y(7 - 0.025 * 280), { c: C.teal, w: 2.8 });
      var s1 = LN(g, F.X(0), F.Y(1.6), F.X(300), F.Y(1.6 + 0.002 * 300), { c: C.gold, w: 2.6 });
      var s2 = LN(g, 0, 0, 0, 0, { c: C.blue, w: 2.6, d: '7 5' });
      var loss = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.red, opacity: .24 }, g);
      var gain = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.green, opacity: .26 }, g);
      var e1 = dot(g, F.X(200), F.Y(2), C.gold, 5.4), e2 = dot(g, 0, 0, C.blue, 5.4);
      var l1 = lbl(g, F.X(200) - 44, F.Y(2) + 18, 'E₁', C.gold), l2 = lbl(g, 0, 0, 'E₂', C.blue);
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var big = TX(g, F.x, 70, '', { fs: 12, fill: C.red });
      var lossTx = TX(g, 0, 0, '', { fs: 10.5, fill: '#e0a496', a: 'middle' });
      var gainTx = TX(g, 0, 0, '', { fs: 10.5, fill: '#9ad0b0', a: 'middle' });

      return {
        render: function () {
          var dQ = P.dQ;
          var i2 = 1.6 - 0.027 * dQ;
          s2.setAttribute('x1', F.X(0)); s2.setAttribute('y1', F.Y(i2));
          s2.setAttribute('x2', F.X(300)); s2.setAttribute('y2', F.Y(i2 + 0.002 * 300));
          s2.setAttribute('opacity', dQ > 0 ? 1 : 0);
          var Q2 = 200 + dQ, P2 = 7 - 0.025 * Q2;
          e2.setAttribute('cx', F.X(Q2)); e2.setAttribute('cy', F.Y(P2));
          e2.setAttribute('opacity', dQ > 0 ? 1 : 0);
          l2.setAttribute('x', F.X(Q2) + 8); l2.setAttribute('y', F.Y(P2) + 16);
          l2.setAttribute('opacity', dQ > 0 ? 1 : 0);
          // 降价损失 (P1-P2)*Q1
          loss.setAttribute('x', F.X(0)); loss.setAttribute('y', F.Y(2));
          loss.setAttribute('width', F.X(200)); loss.setAttribute('height', Math.max(0, F.Y(P2) - F.Y(2)));
          loss.setAttribute('opacity', dQ > 0 ? .24 : 0);
          gain.setAttribute('x', F.X(200)); gain.setAttribute('y', F.Y(P2));
          gain.setAttribute('width', Math.max(0, F.X(Q2) - F.X(200)));
          gain.setAttribute('height', Math.max(0, F.Y(0) - F.Y(P2)));
          gain.setAttribute('opacity', dQ > 0 ? .26 : 0);
          var TR1 = 2 * 200, TR2 = P2 * Q2;
          lossTx.setAttribute('x', F.X(100)); lossTx.setAttribute('y', F.Y((2 + P2) / 2) + 4);
          lossTx.textContent = '掉价损失 ' + ((2 - P2) * 200).toFixed(0);
          gainTx.setAttribute('x', F.X((200 + Q2) / 2)); gainTx.setAttribute('y', F.Y(P2 / 2) + 4);
          gainTx.textContent = dQ > 0 ? '增量收入 ' + (P2 * dQ).toFixed(0) : '';
          head.textContent = '丰收 ' + dQ + ' 亿斤：价格 ' + (dQ ? '2.00 → ' + P2.toFixed(2) + ' 元' : '仍在 2.00 元');
          sub.textContent = '需求缺乏弹性（|Ed|≈0.4）：量只增 ' + (dQ ? (100 * dQ / 200).toFixed(0) : 0) + '%，价格却跌 ' + (dQ ? (100 * (2 - P2) / 2).toFixed(0) : 0) + '%。';
          big.textContent = dQ > 0 ? '总收入 ' + TR1 + ' → ' + TR2.toFixed(0) + '，减少 ' + (TR1 - TR2).toFixed(0) + ' 亿元（' + (100 * (TR2 - TR1) / TR1).toFixed(1) + '%）' : '总收入 400 亿元';
        },
        info: function () {
          var dQ = P.dQ, Q2 = 200 + dQ, P2 = 7 - 0.025 * Q2, TR1 = 400, TR2 = P2 * Q2;
          if (!dQ) return '丰收前：P＝2.00、Q＝200，总收入 <span class="k">400</span> 亿元。';
          return '丰收 ' + dQ + ' 亿斤后：P＝' + P2.toFixed(2) + '、Q＝' + Q2 + '，总收入 <span class="k">' + TR2.toFixed(0) + '</span> 亿元，比原来少了 ' + (TR1 - TR2).toFixed(0) +
            ' 亿元。原因：数量增幅 ' + (100 * dQ / 200).toFixed(0) + '% ＜ 价格跌幅 ' + (100 * (2 - P2) / 2).toFixed(0) + '%——因为 |Ed|＜1 时，量增永远追不上价跌。';
        }
      };
    }
  };

  /* ================= 第 4 章：完全竞争市场 ================= */

  /* 图 4-1 / 4-2：收益曲线 */
  FIGS.c4rev = {
    w: 820, h: 470, dur: 6000, t0: 0.35,
    anim: { k: 'q', from: 10, to: 110 },
    params: [{ k: 'q', label: '产量 Q', min: 10, max: 110, step: 5, v: 50 }],
    modes: [{ label: '完全竞争（P 不变）', v: 0 }, { label: '不完全竞争（P 递减）', v: 1 }],
    build: function (svg, P) {
      var A = frame(svg, {
        x: 84, y: 104, w: 636, h: 180, xmax: 120, ymax: 120,
        xticks: [0, 30, 60, 90, 120], yticks: [0, 40, 80, 120],
        xlab: 'Q', ylab: 'P / MR'
      });
      var B = frame(svg, {
        x: 84, y: 352, w: 636, h: 98, xmax: 120, ymax: 7000,
        xticks: [0, 30, 60, 90, 120], yticks: [0, 3500, 7000],
        xlab: 'Q', ylab: 'R'
      });
      var ga = A.g, gb = B.g;
      var priceLine = LN(ga, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
      var mrLine = LN(ga, 0, 0, 0, 0, { c: C.gold, w: 2.4, d: '7 5' });
      var pDot = dot(ga, 0, 0, C.teal, 5.4), mDot = dot(ga, 0, 0, C.gold, 5);
      var vq = LN(ga, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var pTx = TX(ga, 0, 0, '', { fs: 11, fill: C.teal }), mTx = TX(ga, 0, 0, '', { fs: 11, fill: C.gold });
      var head = TX(ga, A.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(ga, A.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var notes = TX(ga, A.x, 68, '', { fs: 11.5, fill: C.tx2 });
      var rPath = E('path', { d: '', fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, gb);
      var rDot = dot(gb, 0, 0, C.blue, 5);
      var rTx = TX(gb, 0, 0, '', { fs: 11, fill: C.blue, a: 'end' });

      function Rof(q) { return P.mode === 0 ? 55 * q : 100 * q - 0.5 * q * q; }
      function Pof(q) { return P.mode === 0 ? 55 : 100 - 0.5 * q; }
      function MRof(q) { return P.mode === 0 ? 55 : 100 - q; }

      return {
        render: function () {
          var q = P.q, p = Pof(q), mr = MRof(q), r = Rof(q);
          priceLine.setAttribute('x1', A.X(0)); priceLine.setAttribute('y1', A.Y(p));
          priceLine.setAttribute('x2', A.X(120)); priceLine.setAttribute('y2', A.Y(Pof(120)));
          mrLine.setAttribute('x1', A.X(0)); mrLine.setAttribute('y1', A.Y(MRof(0)));
          mrLine.setAttribute('x2', A.X(110)); mrLine.setAttribute('y2', A.Y(MRof(110)));
          pDot.setAttribute('cx', A.X(q)); pDot.setAttribute('cy', A.Y(p));
          mDot.setAttribute('cx', A.X(q)); mDot.setAttribute('cy', A.Y(mr));
          vq.setAttribute('x1', A.X(q)); vq.setAttribute('y1', A.Y(0));
          vq.setAttribute('x2', A.X(q)); vq.setAttribute('y2', B.y + B.h);
          pTx.setAttribute('x', A.X(q) + 8); pTx.setAttribute('y', A.Y(p) - 8);
          pTx.textContent = 'P＝' + p.toFixed(1);
          mTx.setAttribute('x', A.X(q) + 8); mTx.setAttribute('y', A.Y(mr) + 16);
          mTx.textContent = 'MR＝' + mr.toFixed(1);
          var pts = [];
          for (var i = 0; i <= 120; i += 4) pts.push([B.X(i), B.Y(Math.max(0, Rof(i)))]);
          rPath.setAttribute('d', smooth(pts));
          rDot.setAttribute('cx', B.X(q)); rDot.setAttribute('cy', B.Y(r));
          rTx.setAttribute('x', B.X(q) - 8); rTx.setAttribute('y', B.Y(r) - 8);
          rTx.textContent = 'R＝' + r.toFixed(0);
          if (P.mode === 0) {
            head.textContent = '完全竞争：需求线水平 ⇒ AR＝MR＝P';
            sub.textContent = '价格 55 元不随产量变，R＝55Q 是一条过原点的直线。';
            notes.textContent = '同一价格上，需求线、AR 线、MR 线三合一（式 4.8、4.9）。';
          } else {
            head.textContent = '不完全竞争：需求线右下倾斜 ⇒ MR＜P';
            sub.textContent = 'P＝100−0.5Q，MR＝100−Q。差额 0.5Q 就是"给全部产量降价的损失"。';
            notes.textContent = 'Q＝' + q + ' 处，MR 比 P 少了 ' + (p - mr).toFixed(1) + ' 元；Q 越大，缺口越大。';
          }
        },
        info: function () {
          var q = P.q, p = Pof(q), mr = MRof(q), r = Rof(q);
          if (P.mode === 0) return 'Q＝' + q + '：P＝AR＝MR＝<span class="k">55</span>，R＝<span class="k">' + r + '</span>。三线合一是完全竞争独有的，因为 dP/dQ＝0，第二项消失。';
          return 'Q＝' + q + '：P＝' + p.toFixed(1) + '，MR＝<span class="k">' + mr.toFixed(1) + '</span>，AR 仍等于 P。MR 比 P 少 ' + (p - mr).toFixed(1) +
            ' 元——这就是"想多卖就得给全部产量降价"的代价。AR＝P 是通则，MR＝P 才是特例。';
        }
      };
    }
  };

  /* 图 4-3：利润最大化 */
  FIGS.c4pmax = {
    w: 820, h: 480, dur: 7000, t0: 0.35,
    anim: { k: 'q', from: 10, to: 95 },
    params: [{ k: 'q', label: '产量 Q', min: 10, max: 100, step: 1, v: 45 }],
    build: function (svg, P) {
      var A = frame(svg, {
        x: 84, y: 104, w: 636, h: 176, xmax: 110, ymax: 7200,
        xticks: [0, 25, 50, 75, 100], yticks: [0, 2000, 4000, 6000],
        xlab: 'Q', ylab: '元'
      });
      var B = frame(svg, {
        x: 84, y: 350, w: 636, h: 96, xmax: 110, ymax: 240,
        xticks: [0, 25, 50, 75, 100], yticks: [0, 80, 160, 240],
        xlab: 'Q', ylab: 'MC / MR'
      });
      var ga = A.g, gb = B.g;
      var P0 = 55;
      function TC(q) { return 0.015 * q * q * q - 1.5 * q * q + 60 * q + 800; }
      function R(q) { return P0 * q; }
      function MC(q) { return 0.045 * q * q - 3 * q + 60; }

      var tcPts = [], rPts = [], mcPts = [];
      for (var i = 0; i <= 110; i += 2) {
        tcPts.push([A.X(i), A.Y(Math.min(7200, TC(i)))]);
        rPts.push([A.X(i), A.Y(R(i))]);
        mcPts.push([B.X(i), B.Y(Math.min(240, Math.max(0, MC(i))))]);
      }
      E('path', { d: smooth(tcPts), fill: 'none', stroke: C.gold, 'stroke-width': 2.6 }, ga);
      E('path', { d: smooth(rPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.6 }, ga);
      E('path', { d: smooth(mcPts), fill: 'none', stroke: C.pink, 'stroke-width': 2.6 }, gb);
      var mrLine = LN(gb, B.X(0), B.Y(P0), B.X(110), B.Y(P0), { c: C.teal, w: 2.4 });
      var starDot = dot(gb, B.X(64.96), B.Y(P0), C.teal, 5.6);
      var starLab = lbl(gb, B.X(64.96) + 8, B.Y(P0) - 10, 'Q*≈64.96', C.teal);
      var gap = LN(ga, 0, 0, 0, 0, { c: C.teal, w: 2.2 });
      var gDot1 = dot(ga, 0, 0, C.blue, 4.6), gDot2 = dot(ga, 0, 0, C.gold, 4.6);
      var gLab = TX(ga, 0, 0, '', { fs: 11.5, fill: C.teal, w: 600 });
      var head = TX(ga, A.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(ga, A.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var bHead = TX(gb, B.x, 24, '', { fs: 12, fill: C.tx2 });
      var read = TX(gb, B.x + B.w - 6, B.y + 14, '', { fs: 11.5, fill: C.tx2, a: 'end' });

      return {
        render: function () {
          var q = P.q, tc = TC(q), r = R(q), pi = r - tc, mc = MC(q);
          gap.setAttribute('x1', A.X(q)); gap.setAttribute('y1', A.Y(Math.min(7200, tc)));
          gap.setAttribute('x2', A.X(q)); gap.setAttribute('y2', A.Y(r));
          gDot1.setAttribute('cx', A.X(q)); gDot1.setAttribute('cy', A.Y(r));
          gDot2.setAttribute('cx', A.X(q)); gDot2.setAttribute('cy', A.Y(Math.min(7200, tc)));
          gLab.setAttribute('x', A.X(q) + 8); gLab.setAttribute('y', A.Y((Math.min(7200, tc) + r) / 2) + 4);
          gLab.textContent = 'π＝' + pi.toFixed(0);
          head.textContent = 'Q＝' + q + '：R＝' + r.toFixed(0) + '，C＝' + tc.toFixed(0) + '，π＝' + pi.toFixed(0);
          sub.textContent = '两条线的垂直距离就是利润，最大距离处两条线的斜率相等（MR＝MC）。';
          bHead.textContent = 'MR＝55、MC＝0.045Q²−3Q+60';
          read.textContent = '当前 MC＝' + mc.toFixed(1) + '　MR−MC＝' + (P0 - mc).toFixed(1) + (P0 - mc > 0 ? '（还能增产）' : (P0 - mc < 0 ? '（应当减产）' : '（正好）'));
        },
        info: function () {
          var q = P.q, pi = R(q) - TC(q), mc = MC(q);
          return 'Q＝' + q + '：π＝<span class="k">' + pi.toFixed(0) + '</span>，此时 MC＝' + mc.toFixed(1) + '，MR＝55。' +
            (55 - mc > 1 ? 'MR＞MC，再做一件还能增利——继续增产。' : (55 - mc < -1 ? 'MR＜MC，多做一件要亏——应当减产。' : '正好 MR＝MC，这就是最优产量。')) +
            '解方程 0.045Q²−3Q+60＝55 得 Q*≈64.96，对应最大利润 1093。';
        }
      };
    }
  };

  /* 图 4-5：短期均衡三种盈亏 */
  FIGS.c4sr = {
    w: 820, h: 470, dur: 6000, t0: 0.4,
    anim: { k: 'p', from: 25, to: 62 },
    params: [{ k: 'p', label: '市场价格 P', min: 20, max: 70, step: 0.25, v: 55 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 84, y: 104, w: 636, h: 292, xmax: 110, ymax: 80,
        xticks: [0, 25, 50, 75, 100], yticks: [0, 20, 40, 60, 80],
        xlab: 'Q', ylab: 'P / AC / MC'
      });
      var g = F.g;
      function AC(q) { return q > 0 ? 0.015 * q * q - 1.5 * q + 60 + 800 / q : 0; }
      function MC(q) { return 0.045 * q * q - 3 * q + 60; }
      function curve(fn) {
        var pts = [], started = false;
        for (var q = 1; q <= 110; q += 1) {
          var v = fn(q);
          if (v > 80 || v < 0) { if (started) break; else continue; }
          started = true;
          pts.push([F.X(q), F.Y(v)]);
        }
        return pts;
      }
      var acPts = curve(AC), mcPts = curve(MC);
      E('path', { d: smooth(acPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, g);
      E('path', { d: smooth(mcPts), fill: 'none', stroke: C.pink, 'stroke-width': 2.4 }, g);
      var rect = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.green, opacity: .22 }, g);
      var pLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.4 });
      var pDot = dot(g, 0, 0, C.gold, 5.4), aDot = dot(g, 0, 0, C.blue, 4.8);
      var vDot = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
      var lab = lbl(g, 0, 0, '', C.gold);
      var aLab = lbl(g, 0, 0, '', '#9dbde3');
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var judge = TX(g, F.x, 68, '', { fs: 12, fill: C.gold, w: 600 });

      return {
        render: function () {
          var p = P.p;
          var disc = 9 + 0.18 * (p - 60);
          var q = disc > 0 ? (3 + Math.sqrt(disc)) / 0.09 : 0;
          q = Math.min(q, 110);
          var ac = AC(q);
          pLine.setAttribute('x1', F.x); pLine.setAttribute('y1', F.Y(p));
          pLine.setAttribute('x2', F.x + F.w); pLine.setAttribute('y2', F.Y(p));
          pDot.setAttribute('cx', F.X(q)); pDot.setAttribute('cy', F.Y(p));
          aDot.setAttribute('cx', F.X(q)); aDot.setAttribute('cy', F.Y(Math.min(80, ac)));
          vDot.setAttribute('x1', F.X(q)); vDot.setAttribute('y1', F.Y(0));
          vDot.setAttribute('x2', F.X(q)); vDot.setAttribute('y2', F.Y(p));
          lab.setAttribute('x', F.X(q) + 9); lab.setAttribute('y', F.Y(p) - 9);
          lab.textContent = 'P＝' + p.toFixed(1) + '，Q*＝' + q.toFixed(1);
          aLab.setAttribute('x', F.X(q) + 9); aLab.setAttribute('y', F.Y(Math.min(80, ac)) + 15);
          aLab.textContent = 'AC＝' + ac.toFixed(2);
          var diff = p - ac, pi = diff * q;
          rect.setAttribute('x', F.x); rect.setAttribute('width', F.X(q) - F.x);
          rect.setAttribute('y', F.Y(Math.max(p, ac)));
          rect.setAttribute('height', Math.max(0, F.Y(Math.min(p, ac)) - F.Y(Math.max(p, ac))));
          rect.setAttribute('fill', pi >= 0 ? C.green : C.red);
          rect.setAttribute('opacity', Math.abs(pi) > 5 ? .2 : 0);
          if (diff > .15) {
            head.textContent = 'P＝' + p.toFixed(1) + ' ＞ AC：盈利 ' + pi.toFixed(0);
            sub.textContent = '单位利润 ' + diff.toFixed(2) + ' 元 × 产量 ' + q.toFixed(1) + ' = 那块绿色矩形的面积。';
            judge.textContent = '价格高于 AC 最低点 → 有超额利润';
          } else if (diff < -.15) {
            head.textContent = 'P＝' + p.toFixed(1) + ' ＜ AC：亏损 ' + Math.abs(pi).toFixed(0);
            sub.textContent = '单位亏损 ' + Math.abs(diff).toFixed(2) + ' 元 × 产量 ' + q.toFixed(1) + ' = 红色矩形的面积。';
            judge.textContent = '价格低于 AC → 亏损，但仍可能要生产（看 AVC）';
          } else {
            head.textContent = 'P＝' + p.toFixed(1) + ' ＝ AC 最低点：不盈不亏';
            sub.textContent = '只得到全部正常利润，经济利润为零。这是进出的临界。';
            judge.textContent = 'P＝AC 最低点 → 经济利润为零';
          }
        },
        info: function () {
          var p = P.p, disc = 9 + 0.18 * (p - 60);
          var q = Math.min(110, disc > 0 ? (3 + Math.sqrt(disc)) / 0.09 : 0);
          var ac = AC(q), pi = (p - ac) * q;
          return 'P＝' + p.toFixed(2) + '：Q* 由 P＝MC 得 <span class="k">' + q.toFixed(1) + '</span>，AC(Q*)＝' + ac.toFixed(2) +
            '，单位差额 ' + (p - ac).toFixed(2) + '，总盈亏 <span class="k">' + pi.toFixed(0) + '</span>。' +
            '注意：<b>产量由边际量（P＝MC）定，盈亏由平均量（P 与 AC 比）定</b>，两件事不能混。';
        }
      };
    }
  };

  /* 图 4-6：停业点 */
  FIGS.c4shut = {
    w: 820, h: 480, dur: 6000, t0: 0.45,
    anim: { k: 'p', from: 33, to: 17 },
    params: [{ k: 'p', label: '市场价格 P', min: 12, max: 40, step: 0.5, v: 26 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 84, y: 116, w: 636, h: 280, xmax: 110, ymax: 60,
        xticks: [0, 25, 50, 75, 100], yticks: [0, 15, 30, 45, 60],
        xlab: 'Q', ylab: 'P / AC / AVC'
      });
      var g = F.g;
      function AVC(q) { return 0.015 * q * q - 1.5 * q + 60; }
      function AC(q) { return q > 0 ? AVC(q) + 800 / q : 0; }
      function MC(q) { return 0.045 * q * q - 3 * q + 60; }
      // 只画落在画框内的那一段：越出上边界就停笔，别在顶部画一条假的平台
      function curve(fn) {
        var pts = [], started = false;
        for (var q = 1; q <= 110; q += 1) {
          var v = fn(q);
          if (v > 60 || v < 0) { if (started) break; else continue; }
          started = true;
          pts.push([F.X(q), F.Y(v)]);
        }
        return pts;
      }
      var avcPts = curve(AVC), acPts = curve(AC), mcPts = curve(MC);
      E('path', { d: smooth(avcPts), fill: 'none', stroke: C.teal, 'stroke-width': 2.4 }, g);
      E('path', { d: smooth(acPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, g);
      E('path', { d: smooth(mcPts), fill: 'none', stroke: C.pink, 'stroke-width': 2.4 }, g);
      var red = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.red, opacity: .24 }, g);
      var green = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.green, opacity: .22 }, g);
      var pLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.4 });
      var pDot = dot(g, 0, 0, C.gold, 5.2), hDot = dot(g, F.X(50), F.Y(22.5), C.red, 5.4);
      var hLab = lbl(g, F.X(50) + 8, F.Y(22.5) - 8, 'H 停业点 22.5', C.red);
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var c1 = TX(g, 0, 0, '', { fs: 10.5, fill: '#e0a496', a: 'end', w: 600 });
      var c2 = TX(g, 0, 0, '', { fs: 10.5, fill: '#8fd0c7', a: 'middle', w: 600 });
      var verdict = TX(g, F.x, 92, '', { fs: 13, fill: C.gold, w: 700 });

      return {
        render: function () {
          var p = P.p;
          var disc = 9 + 0.18 * (p - 60);
          var q = disc > 0 ? Math.min(110, (3 + Math.sqrt(disc)) / 0.09) : 0;
          var ac = AC(q), av = AVC(q);
          pLine.setAttribute('x1', F.x); pLine.setAttribute('y1', F.Y(p));
          pLine.setAttribute('x2', F.x + F.w); pLine.setAttribute('y2', F.Y(p));
          pDot.setAttribute('cx', F.X(q)); pDot.setAttribute('cy', F.Y(p));
          var lossRun = Math.max(0, (ac - p) * q);
          red.setAttribute('x', F.x); red.setAttribute('width', Math.max(0, F.X(q) - F.x));
          red.setAttribute('y', F.Y(Math.max(p, ac)));
          red.setAttribute('height', Math.max(0, F.Y(Math.min(p, ac)) - F.Y(Math.max(p, ac))));
          red.setAttribute('opacity', lossRun > 5 ? .24 : 0);
          // 停产损失 = FC = 800，图上用 (AC-AVC)*q 表示
          green.setAttribute('x', F.x); green.setAttribute('width', Math.max(0, F.X(q) - F.x));
          green.setAttribute('y', F.Y(Math.min(60, ac)));
          green.setAttribute('height', Math.max(0, F.Y(Math.min(60, av)) - F.Y(Math.min(60, ac))));
          green.setAttribute('opacity', lossRun > 5 && q > 0 ? .22 : 0);
          c1.setAttribute('x', F.X(q) - 12); c1.setAttribute('y', F.Y(p) - 8);
          c1.textContent = lossRun > 5 ? '续产亏损 (AC−P)Q＝' + lossRun.toFixed(0) : '';
          c2.setAttribute('x', F.X(q * 0.5)); c2.setAttribute('y', F.Y(av) - 8);
          c2.textContent = (lossRun > 5 && Math.abs(av - ac) > .3) ? '停产损失＝FC 800' : '';
          head.textContent = 'P＝' + p.toFixed(1) + '　Q*＝' + q.toFixed(1) + '　AC＝' + ac.toFixed(2) + '　AVC＝' + av.toFixed(2);
          sub.textContent = '红块减绿块＝(P−AVC)·Q：只要 P＞AVC，续产就能补回一部分 FC。';
          if (p > 22.6) {
            verdict.textContent = lossRun < 800 ? '续产亏 ' + lossRun.toFixed(0) + ' ＜ 停产亏 800 → 继续生产' : '续产亏 ' + lossRun.toFixed(0) + ' ＞ 800 → 停产';
            verdict.setAttribute('fill', lossRun < 800 ? C.green : C.red);
          } else if (p > 22.3) {
            verdict.textContent = 'P＝AVC 最低点：续产亏 800 ＝ 停产亏 800，临界';
            verdict.setAttribute('fill', C.gold);
          } else {
            verdict.textContent = 'P ＜ AVC 最低点 → 必须停产（亏得比 FC 还多）';
            verdict.setAttribute('fill', C.red);
          }
        },
        info: function () {
          var p = P.p, disc = 9 + 0.18 * (p - 60);
          var q = disc > 0 ? Math.min(110, (3 + Math.sqrt(disc)) / 0.09) : 0;
          var ac = AC(q), av = AVC(q);
          var run = Math.max(0, (ac - p) * q);
          if (p > 22.4) {
            return 'P＝' + p.toFixed(2) + '：续产亏损 <span class="k">' + run.toFixed(0) + '</span>，停产亏损 800。' +
              (run < 800 ? '续产更划算——每卖一件能补回 ' + (p - av).toFixed(2) + ' 元固定成本。' : '已经不如停产。');
          }
          return 'P＝' + p.toFixed(2) + ' 已低于 AVC 最低点 22.5：卖一件连可变成本都收不回，每件倒贴 ' + (av - p).toFixed(2) + ' 元，必须停产。但注意<b>停产 ≠ 退出</b>。';
        }
      };
    }
  };

  /* 图 4-11 / 4-12：长期均衡 */
  FIGS.c4lr = {
    w: 820, h: 470, dur: 7000, t0: 0.45,
    anim: { k: 'p', from: 42, to: 30 },
    params: [{ k: 'p', label: '市场价格 P', min: 20, max: 48, step: 0.5, v: 38 }],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 84, y: 116, w: 636, h: 280, xmax: 90, ymax: 60,
        xticks: [0, 15, 30, 45, 60, 75, 90], yticks: [0, 15, 30, 45, 60],
        xlab: 'Q', ylab: 'P / LAC / LMC'
      });
      var g = F.g;
      function LAC(q) { var d = q - 40; return 30 + 0.01 * d * d; }
      function LMC(q) { var d = q - 40; return 30 + 0.03 * d * d; }
      function curve(fn, hi) {
        var pts = [], started = false;
        for (var q = 1; q <= (hi || 90); q += 1) {
          var v = fn(q);
          if (v > 60 || v < 0) { if (started) break; else continue; }
          started = true;
          pts.push([F.X(q), F.Y(v)]);
        }
        return pts;
      }
      var lacPts = curve(LAC), lmcPts = curve(LMC);
      E('path', { d: smooth(lacPts), fill: 'none', stroke: C.teal, 'stroke-width': 2.8 }, g);
      E('path', { d: smooth(lmcPts), fill: 'none', stroke: C.pink, 'stroke-width': 2.4 }, g);
      var minDot = dot(g, F.X(40), F.Y(30), C.purple, 5.6);
      var minLab = lbl(g, F.X(40) + 8, F.Y(30) + 16, 'P*＝LAC 最低点 30', C.purple);
      var pLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.4 });
      var pDot = dot(g, 0, 0, C.gold, 5.2);
      var rect = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.green, opacity: .22 }, g);
      var qEdge = LN(g, 0, 0, 0, 0, { c: C.green, w: 1.4, d: '4 3' });
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var arrow = TX(g, 0, 0, '', { fs: 13, fill: C.gold, w: 700, a: 'middle' });
      var read = TX(g, F.x, 92, '', { fs: 12, fill: C.gold, w: 600 });

      return {
        render: function () {
          var p = P.p;
          var q = 40 + Math.sqrt(Math.max(0, (p - 30) / 0.03));
          q = Math.min(q, 90);
          var lac = LAC(q), pi = (p - lac) * q;
          pLine.setAttribute('x1', F.x); pLine.setAttribute('y1', F.Y(p));
          pLine.setAttribute('x2', F.x + F.w); pLine.setAttribute('y2', F.Y(p));
          pDot.setAttribute('cx', F.X(q)); pDot.setAttribute('cy', F.Y(p));
          rect.setAttribute('x', F.x); rect.setAttribute('width', F.X(q) - F.x);
          rect.setAttribute('y', F.Y(Math.max(p, lac)));
          rect.setAttribute('height', Math.max(0, F.Y(Math.min(p, lac)) - F.Y(Math.max(p, lac))));
          rect.setAttribute('fill', pi >= 0 ? C.green : C.red);
          rect.setAttribute('opacity', Math.abs(pi) > 10 ? .22 : 0);
          // 利润矩形的右边界画一条竖线，避免看起来铺满整幅图
          qEdge.setAttribute('x1', F.X(q)); qEdge.setAttribute('x2', F.X(q));
          qEdge.setAttribute('y1', F.Y(p)); qEdge.setAttribute('y2', F.Y(lac));
          qEdge.setAttribute('opacity', Math.abs(pi) > 10 ? .75 : 0);
          head.textContent = 'P＝' + p.toFixed(1) + '　产量 Q*＝' + q.toFixed(1) + '　LAC＝' + lac.toFixed(2);
          sub.textContent = '盈亏＝(P − LAC)·Q*，长期经济利润为 ' + pi.toFixed(0) + '。';
          if (pi > 10) {
            arrow.setAttribute('x', F.X(72)); arrow.setAttribute('y', F.Y(56));
            arrow.textContent = 'π＞0 → 企业进入 → 供给右移 → 价格下移 ↓';
            arrow.setAttribute('fill', C.green);
            read.textContent = '进入会一直持续到 P 落到 30 元、经济利润为零。';
          } else if (pi < -10) {
            arrow.setAttribute('x', F.X(72)); arrow.setAttribute('y', F.Y(56));
            arrow.textContent = 'π＜0 → 企业退出 → 供给左移 → 价格上移 ↑';
            arrow.setAttribute('fill', C.red);
            read.textContent = '退出会一直持续到 P 回到 30 元。';
          } else {
            arrow.setAttribute('x', F.X(72)); arrow.setAttribute('y', F.Y(56));
            arrow.textContent = 'π＝0 → 不进不出，长期均衡';
            arrow.setAttribute('fill', C.purple);
            read.textContent = '此时 P＝LMC＝LAC＝SMC＝SAC，生产在 LAC 最低点。';
          }
        },
        info: function () {
          var p = P.p, q = Math.min(90, 40 + Math.sqrt(Math.max(0, (p - 30) / 0.03)));
          var lac = LAC(q), pi = (p - lac) * q;
          if (pi > 10) return 'P＝' + p.toFixed(2) + '：正的经济利润 ' + pi.toFixed(0) + ' 元会吸引新企业进入，行业供给增加，价格被压下来。';
          if (pi < -10) return 'P＝' + p.toFixed(2) + '：亏损 ' + Math.abs(pi).toFixed(0) + ' 元会让在位企业退出，供给减少，价格被抬上去。';
          return 'P＝30 ＝ LAC 最低点：经济利润为零，进出停止。<b>完整等式</b> P＝LMC＝LAC＝SMC＝SAC 在这里同时成立。';
        }
      };
    }
  };

  /* 图 4-13 ~ 4-15：长期供给曲线三种形状 */
  FIGS.c4ls = {
    w: 820, h: 440, dur: 5000, t0: 0.5,
    modes: [
      { label: '成本递增：LS 上倾', v: 0 },
      { label: '成本不变：LS 水平', v: 1 },
      { label: '成本递减：LS 下倾', v: 2 }
    ],
    build: function (svg, P) {
      var F = frame(svg, {
        x: 84, y: 110, w: 636, h: 278, xmax: 70, ymax: 55,
        xticks: [0, 15, 30, 45, 60], yticks: [0, 15, 30, 45],
        xlab: 'Q 行业总量', ylab: 'P 长期'
      });
      var g = F.g;
      var ls = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.8 });
      var aDot = dot(g, F.X(22), F.Y(30), C.purple, 5.6);
      var aLab = lbl(g, F.X(22) - 14, F.Y(30) + 20, 'A', C.purple);
      var bDot = dot(g, 0, 0, C.gold, 5.6);
      var bLab = lbl(g, 0, 0, 'B', C.gold);
      var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
      var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
      var note = TX(g, F.x, 70, '', { fs: 11.5, fill: C.tx2 });
      var aT = TX(g, F.X(0) + 6, F.Y(30) - 8, 'P₀＝30', { fs: 10.5, fill: C.purple });
      var dash = LN(g, F.x, F.Y(30), F.x + F.w, F.Y(30), { c: '#3d5670', w: 1, d: '4 4', op: .7 });

      return {
        render: function () {
          var q1 = 22, p1 = 30, q2 = 50;
          var p2 = P.mode === 0 ? 44 : (P.mode === 1 ? 30 : 18);
          ls.setAttribute('x1', F.X(q1)); ls.setAttribute('y1', F.Y(p1));
          ls.setAttribute('x2', F.X(q2)); ls.setAttribute('y2', F.Y(p2));
          bDot.setAttribute('cx', F.X(q2)); bDot.setAttribute('cy', F.Y(p2));
          bLab.setAttribute('x', F.X(q2) + 8); bLab.setAttribute('y', F.Y(p2) - 8);
          ls.setAttribute('stroke', P.mode === 0 ? C.gold : (P.mode === 1 ? C.gray : C.blue));
          if (P.mode === 0) {
            head.textContent = '成本递增行业：行业扩张推高要素价格，LAC 整体上移';
            sub.textContent = 'A（P₀＝30）→ 需求上升使价格到 P₁，有利润 → 企业进入 → 要素涨价 → 新均衡停在更高的 P₁＝44。';
            note.textContent = '所以 LS 向右上方倾斜；价格上涨的那部分，最终变成了要素所有者的报酬。';
          } else if (P.mode === 1) {
            head.textContent = '成本不变行业：要素价格不随行业规模变化';
            sub.textContent = '进入使供给增加、价格回落，一直回到原来的 30 元——LAC 没有移动。';
            note.textContent = 'LS 是水平线。这是"简单水平加总"成立的那个特例，现实中很少见。';
          } else {
            head.textContent = '成本递减行业：行业扩张反而降低单位成本（外部经济）';
            sub.textContent = '运输条件改善、配套产业成熟 → 要素价格不升反降 → LAC 下移 → 新均衡价格只有 18 元。';
            note.textContent = 'LS 向右下方倾斜：价格更低、供给更多。形状反常，但逻辑成立。';
          }
        },
        info: function () {
          if (P.mode === 0) return '要素价格上升 → LAC 上移 → 新均衡价格更高 → <b>LS 上倾</b>。这是最常见的成本递增行业（教材图 4-13）。';
          if (P.mode === 1) return '要素价格不变 → LAC 不动 → 价格回到原点 → <b>LS 水平</b>。只有在"行业对要素市场影响可忽略"时才成立。';
          return '要素价格反向下行（外部经济）→ LAC 下移 → 新均衡价格更低 → <b>LS 下倾</b>（教材图 4-14）。';
        }
      };
    }
  };

/* ==========================================================
   第 5 章 不完全竞争市场 —— 追加交互图
   追加到 figs.js 的 FIGS 定义之后（注入锚点：在 "/* ================= 第 5 章" 之前）
   ========================================================== */

/* 图 5-2：垄断的需求曲线、MR 与总收益 */
  FIGS.c5mr = {
  w: 820, h: 470, dur: 6000, t0: 0.35,
  anim: { k: 'q', from: 1, to: 9 },
  params: [{ k: 'q', label: '产量 Q', min: 0, max: 10, step: 0.5, v: 2 }],
  build: function (svg, P) {
    var a = 10, b = 1;
    var A = frame(svg, { x: 84, y: 104, w: 636, h: 190, xmax: 10, ymax: 11,
      xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 2, 4, 6, 8, 10], xlab: 'Q', ylab: 'P / MR' });
    var B = frame(svg, { x: 84, y: 356, w: 636, h: 96, xmax: 10, ymax: 30,
      xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 15, 30], xlab: 'Q', ylab: 'R' });
    var ga = A.g, gb = B.g;
    function Pof(q) { return a - b * q; }
    function MRof(q) { return a - 2 * b * q; }
    function Rof(q) { return a * q - b * q * q; }

    var dLine = LN(ga, A.X(0), A.Y(a), A.X(10), A.Y(0), { c: C.teal, w: 2.8 });
    var mrLine = LN(ga, A.X(0), A.Y(a), A.X(5), A.Y(0), { c: C.gold, w: 2.4, d: '7 5' });
    var pDot = dot(ga, 0, 0, C.teal, 5.4), mDot = dot(ga, 0, 0, C.gold, 5);
    var vq = LN(ga, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
    var pTx = TX(ga, 0, 0, '', { fs: 11, fill: C.teal }), mTx = TX(ga, 0, 0, '', { fs: 11, fill: C.gold });
    var dLab = lbl(ga, A.X(9.4), A.Y(0.6) + 4, 'd＝AR＝P', C.teal);
    var mrLab = lbl(ga, A.X(4.6), A.Y(1) + 16, 'MR', C.gold);
    var rPath = E('path', { d: '', fill: 'none', stroke: C.blue, 'stroke-width': 2.4 }, gb);
    var rDot = dot(gb, 0, 0, C.blue, 5);
    var rTx = TX(gb, 0, 0, '', { fs: 11, fill: C.blue, a: 'end' });
    var head = TX(ga, A.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(ga, A.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var notes = TX(ga, A.x, 68, '', { fs: 11.5, fill: C.tx2 });

    var pts = [];
    for (var i = 0; i <= 10; i += 0.25) pts.push([B.X(i), B.Y(Rof(i))]);
    rPath.setAttribute('d', smooth(pts));

    return {
      render: function () {
        var q = P.q, p = Pof(q), mr = MRof(q), r = Rof(q);
        pDot.setAttribute('cx', A.X(q)); pDot.setAttribute('cy', A.Y(p));
        mDot.setAttribute('cx', A.X(q)); mDot.setAttribute('cy', A.Y(Math.max(0, mr)));
        vq.setAttribute('x1', A.X(q)); vq.setAttribute('y1', A.Y(10));
        vq.setAttribute('x2', A.X(q)); vq.setAttribute('y2', B.y + B.h);
        pTx.setAttribute('x', A.X(q) + 8); pTx.setAttribute('y', A.Y(p) - 8);
        pTx.textContent = 'P＝' + p.toFixed(1);
        mTx.setAttribute('x', A.X(q) + 8); mTx.setAttribute('y', A.Y(Math.max(0, mr)) + 16);
        mTx.textContent = 'MR＝' + mr.toFixed(1);
        rDot.setAttribute('cx', B.X(q)); rDot.setAttribute('cy', B.Y(r));
        rTx.setAttribute('x', B.X(q) - 8); rTx.setAttribute('y', B.Y(r) - 8);
        rTx.textContent = 'R＝' + r.toFixed(1);
        head.textContent = 'P＝α−βQ（α＝10，β＝1）：MR＝α−2βQ，斜率是需求线的两倍';
        sub.textContent = '多卖一件只多得 P，却让原来 Q 件都便宜 β 元——MR 比 P 少 βQ。';
        notes.textContent = q < 5 ? 'MR＞0：R 还在升。' : (q === 5 ? 'MR＝0：R 到顶（25）。' : 'MR＜0：多卖反减收益。');
      },
      info: function () {
        var q = P.q, p = Pof(q), mr = MRof(q), r = Rof(q);
        var seg = q < 5 ? 'MR＞0，R 上升' : (q === 5 ? 'MR＝0，R 最大 α²/4β＝25' : 'MR＜0，R 下降');
        return 'Q＝' + q + '：P＝<span class="k">' + p.toFixed(1) + '</span>，MR＝<span class="k">' + mr.toFixed(1) + '</span>，R＝' + r.toFixed(1) + '。' +
          seg + '。价格降 1，MR 降 2——快一倍。';
      }
    };
  }
};

/* 图 5-3/5-4：垄断短期均衡（盈利 vs 亏损） */
  FIGS.c5sr = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'a', from: 9, to: 15 },
  params: [{ k: 'a', label: '需求截距 α（需求高低）', min: 8, max: 16, step: 0.5, v: 13 }],
  modes: [{ label: '需求高（盈利）', v: 0 }, { label: '需求低（亏损）', v: 1 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 16, ymax: 18,
      xticks: [0, 4, 8, 12, 16], yticks: [0, 5, 10, 15], xlab: 'Q', ylab: 'P / AC / MC' });
    var g = F.g;
    function AC(q) { return q > 0 ? 0.5 * q + 8 / q + 2 : 0; }
    function MC(q) { return q + 2; }
    function Pof(q) { return (P.mode === 0 ? 14 : 10) - q; }  // 需求线：α−βQ，β=1
    function MRof(q) { return (P.mode === 0 ? 14 : 10) - 2 * q; }
    function qEq() { return (P.mode === 0 ? 14 : 10) - 2 * 0; } // 占位

    var dLine = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
    var mrLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.2, d: '7 5' });
    var acPts = [], mcPts = [];
    for (var q = 1; q <= 16; q += 0.2) {
      var acv = AC(q), mcv = MC(q);
      if (acv <= 18) acPts.push([F.X(q), F.Y(acv)]);
      if (mcv <= 18) mcPts.push([F.X(q), F.Y(mcv)]);
    }
    E('path', { d: smooth(acPts), fill: 'none', stroke: C.blue, 'stroke-width': 2.6 }, g);
    E('path', { d: smooth(mcPts), fill: 'none', stroke: C.pink, 'stroke-width': 2.6 }, g);
    var acLab = lbl(g, F.X(13.5), F.Y(AC(13.5)) - 12, 'AC', C.blue);
    var mcLab = lbl(g, F.X(15), F.Y(MC(15)) + 14, 'MC', C.pink);
    var dLab = lbl(g, 0, 0, 'd＝AR', C.teal);
    var mrLab = lbl(g, 0, 0, 'MR', C.gold);
    var eqDot = dot(g, 0, 0, C.teal, 5.6);
    var pDot = dot(g, 0, 0, C.teal, 5.6);
    var cDot = dot(g, 0, 0, C.blue, 5);
    var vline = LN(g, 0, 0, 0, 0, { c: '#3d5670', w: 1, d: '3 3' });
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x + F.w - 4, F.y + 16, '', { fs: 11.5, fill: C.tx2, a: 'end' });

    return {
      render: function () {
        var mode = P.mode, A0 = mode === 0 ? 14 : 10;
        var qE = (A0 - 2) / 2;  // MR=MC: A0-2q = q+2 => A0-2 = 3q => q=(A0-2)/3? 见下修正
        // 重算：MR = A0 - 2q, MC = q + 2, 令相等：A0-2q = q+2 => A0-2 = 3q => q=(A0-2)/3
        qE = (A0 - 2) / 3;
        var pE = A0 - qE, acE = AC(qE);
        dLine.setAttribute('x1', F.X(0)); dLine.setAttribute('y1', F.Y(A0));
        dLine.setAttribute('x2', F.X(A0)); dLine.setAttribute('y2', F.Y(0));
        mrLine.setAttribute('x1', F.X(0)); mrLine.setAttribute('y1', F.Y(A0));
        mrLine.setAttribute('x2', F.X(A0 / 2)); mrLine.setAttribute('y2', F.Y(0));
        dLab.setAttribute('x', F.X(A0 - 1)); dLab.setAttribute('y', F.Y(A0 - (A0 - 1)) - 8);
        mrLab.setAttribute('x', F.X(A0 / 2 - 0.5)); mrLab.setAttribute('y', F.Y(1) + 18);
        eqDot.setAttribute('cx', F.X(qE)); eqDot.setAttribute('cy', F.Y(MC(qE)));
        pDot.setAttribute('cx', F.X(qE)); pDot.setAttribute('cy', F.Y(pE));
        cDot.setAttribute('cx', F.X(qE)); cDot.setAttribute('cy', F.Y(acE));
        vline.setAttribute('x1', F.X(qE)); vline.setAttribute('y1', F.Y(pE));
        vline.setAttribute('x2', F.X(qE)); vline.setAttribute('y2', F.Y(acE));
        var pi = (pE - acE) * qE;
        head.textContent = mode === 0 ? '需求高：MR＝MC 定 Q₀，向上读 P₀，盈利' : '需求低：同样的步骤，但 P₀ 低于 AC，亏损';
        sub.textContent = 'Q₀＝' + qE.toFixed(2) + '，P₀＝' + pE.toFixed(2) + '，AC(Q₀)＝' + acE.toFixed(2);
        read.textContent = pi >= 0 ? 'π＝(P−AC)·Q＝' + pi.toFixed(2) + '＞0（盈利）' : '亏损＝(AC−P)·Q＝' + (-pi).toFixed(2) + '（但 P＞AVC 仍应继续生产）';
      },
      info: function () {
        var mode = P.mode, A0 = mode === 0 ? 14 : 10;
        var qE = (A0 - 2) / 3, pE = A0 - qE, acE = AC(qE), pi = (pE - acE) * qE;
        return 'Q₀＝<span class="k">' + qE.toFixed(2) + '</span>（由 MR＝MC），P₀＝' + pE.toFixed(2) + '（沿需求线读），AC＝' + acE.toFixed(2) + '。' +
          (pi >= 0 ? 'π＝<span class="k">' + pi.toFixed(2) + '</span>＞0：外矩形减下矩形，正利润。' : '亏损＝' + (-pi).toFixed(2) + '：P₀ 低于 AC。但停不停产只看 AVC。') +
          ' 注意价格不能取 MR 或 MC 的高度，必须从需求曲线上读。';
      }
    };
  }
};

/* 图 5-8~5-11：价格歧视（统一 vs 一级/二级/三级） */
  FIGS.c5pd = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'n', from: 0, to: 3 },
  params: [{ k: 'n', label: '分档数（0＝统一）', min: 0, max: 3, step: 1, v: 0 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 10, ymax: 10,
      xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 2, 4, 6, 8, 10], xlab: 'Q', ylab: 'P' });
    var g = F.g;
    var dLine = LN(g, F.X(0), F.Y(10), F.X(10), F.Y(0), { c: C.teal, w: 2.8 });
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x, 68, '', { fs: 11.5, fill: C.tx2 });
    // 统一价矩形 + 消费者剩余
    var uniRect = E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.gold, opacity: 0.28, stroke: C.gold, 'stroke-width': 1 }, g);
    var csTri = E('path', { d: '', fill: C.blue, opacity: 0.22 }, g);
    // 分档台阶（用 rect 数组）
    var steps = [];
    for (var i = 0; i < 3; i++) {
      steps.push(E('rect', { x: 0, y: 0, width: 0, height: 0, fill: C.gold, opacity: 0.4, stroke: C.gold, 'stroke-width': 1 }, g));
    }
    var dLab = lbl(g, F.X(9.4), F.Y(0.6) + 4, 'd（需求）', C.teal);

    return {
      render: function () {
        var n = P.n;
        if (n === 0) {
          // 统一定价：P=5，Q=5
          var p0 = 5, q0 = 5;
          uniRect.setAttribute('x', F.X(0)); uniRect.setAttribute('y', F.Y(p0));
          uniRect.setAttribute('width', F.X(q0) - F.X(0)); uniRect.setAttribute('height', F.Y(0) - F.Y(p0));
          csTri.setAttribute('d', 'M' + F.X(0) + ' ' + F.Y(10) + ' L' + F.X(q0) + ' ' + F.Y(p0) + ' L' + F.X(q0) + ' ' + F.Y(10) + ' Z');
          steps.forEach(function (s) { s.setAttribute('opacity', 0); });
          head.textContent = '统一定价：一个价 P＝5，Q＝5';
          sub.textContent = '金色矩形＝企业收益，蓝色三角＝消费者剩余（没拿走）。';
          read.textContent = '企业拿走矩形的钱，剩余三角留在消费者手里。';
        } else {
          uniRect.setAttribute('opacity', 0);
          csTri.setAttribute('opacity', 0);
          // 分 n 档：每档宽度 10/n，价格取该档右端需求高度
          var w = 10 / n;
          for (var i = 0; i < 3; i++) {
            if (i < n) {
              var qRight = (i + 1) * w;
              var pRight = 10 - qRight;
              steps[i].setAttribute('x', F.X(i * w));
              steps[i].setAttribute('y', F.Y(pRight));
              steps[i].setAttribute('width', F.X(w) - F.X(0));
              steps[i].setAttribute('height', F.Y(0) - F.Y(pRight));
              steps[i].setAttribute('opacity', 0.45);
            } else {
              steps[i].setAttribute('opacity', 0);
            }
          }
          head.textContent = n === 3 ? '一级/分到每一单位：把剩余几乎拿光' : '二级：分 ' + n + ' 堆，每堆一个价';
          sub.textContent = n === 3 ? '价格贴着需求曲线走，消费者剩余被全部转为收益。' : '前段升价、后段降价，销量与收益一起扩大。';
          read.textContent = n === 3 ? '最后一单位价＝成本，反而恢复效率（P＝MC）。' : '最后一堆的价仍高于成本，达不到经济效率。';
        }
      },
      info: function () {
        var n = P.n;
        if (n === 0) return '统一定价：只有一个价格，企业拿走矩形收益，<b>消费者剩余（蓝三角）完好</b>。这是效率损失最大的情形——P 高于 MC。';
        if (n === 3) return '分到每一单位（一级）：价格贴着需求曲线，消费者剩余被<b>全部</b>转为收益。产量推到 P＝MC，反而<b>恢复了效率</b>，但现实做不到。';
        return '二级价格歧视：分 ' + n + ' 堆，每堆取该档末端的意愿支付。拿走大部分剩余（还剩 a、e、h），但最后一堆价仍高于成本。';
      }
    };
  }
};

/* 图 5-13：垄断竞争的 dd 与 DD 两条需求曲线 */
  FIGS.c5dd = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'p', from: 12, to: 6 },
  params: [{ k: 'p', label: '初始价格 P', min: 6, max: 14, step: 0.5, v: 10 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 20, ymax: 16,
      xticks: [0, 5, 10, 15, 20], yticks: [0, 4, 8, 12, 16], xlab: 'Q', ylab: 'P' });
    var g = F.g;
    var p0 = 10, q0 = 10;
    // dd（别人不跟，平缓）：过 (q0, p0)，斜率 -0.5 => P = 15 - 0.5Q
    // DD（大家都跟，陡峭）：过 (q0, p0)，斜率 -1.5 => P = 25 - 1.5Q
    var ddLine = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
    var DDLine = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.6 });
    var ddLab = lbl(g, 0, 0, "dd′（别人不跟）", C.teal);
    var DDLab = lbl(g, 0, 0, "DD′（大家都跟）", C.gold);
    var pt = dot(g, 0, 0, C.pink, 6);
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x, 68, '', { fs: 11.5, fill: C.tx2 });

    function X(q) { return F.X(q); }
    function Y(p) { return F.Y(p); }

    return {
      render: function () {
        var p = P.p;
        // 交于 (q0, p)
        var qnow = 10 + (10 - p) * 2; // 让交点随 p 移动（示意）
        // dd: P = p + 0.5*(q0 - q) => 过 (q0,p) 斜率 -0.5；DD 斜率 -1.5
        var ddA = p + 0.5 * q0, ddB = 0.5;
        var DDA = p + 1.5 * q0, DDB = 1.5;
        ddLine.setAttribute('x1', X(0)); ddLine.setAttribute('y1', Y(ddA));
        ddLine.setAttribute('x2', X(ddA / ddB)); ddLine.setAttribute('y2', Y(0));
        DDLine.setAttribute('x1', X(0)); DDLine.setAttribute('y1', Y(DDA));
        DDLine.setAttribute('x2', X(DDA / DDB)); DDLine.setAttribute('y2', Y(0));
        ddLab.setAttribute('x', X(ddA / ddB - 1)); ddLab.setAttribute('y', Y(ddB * 1) + 14);
        DDLab.setAttribute('x', X(DDA / DDB - 0.8)); DDLab.setAttribute('y', Y(DDB * 1) - 8);
        pt.setAttribute('cx', X(q0)); pt.setAttribute('cy', Y(p));
        head.textContent = '同一次降价，卖多卖少取决于别人跟不跟';
        sub.textContent = '当前价 ' + p + ' 元：dd′ 平缓（弹性大），DD′ 陡峭（弹性小）。';
        read.textContent = 'dd 管"想卖多少"，DD 管"实际卖出多少"——两把尺子各管一段。';
      },
      info: function () {
        return 'dd′（别人不跟）弹性大、曲线平缓，降价能抢很多顾客；DD′（大家都跟）弹性小、曲线陡峭，一起降价各自只多卖一点。' +
          '短期均衡时 dd 沿 DD 下移，直到两者的交点落在 MR＝MC 的产量上。';
      }
    };
  }
};

/* 图 5-15：古诺模型——三种市场的产量比较 */
  FIGS.c5cournot = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'n', from: 1, to: 3 },
  params: [{ k: 'n', label: '市场企业数（示意）', min: 1, max: 3, step: 1, v: 2 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 14, ymax: 14,
      xticks: [0, 2, 4, 6, 8, 10, 12], yticks: [0, 4, 8, 12], xlab: 'Q', ylab: 'P' });
    var g = F.g;
    var a = 12, b = 1;
    var dLine = LN(g, F.X(0), F.Y(a), F.X(a), F.Y(0), { c: C.teal, w: 2.8 });
    var mrLine = LN(g, F.X(0), F.Y(a), F.X(a / 2), F.Y(0), { c: C.gold, w: 2.2, d: '7 5' });
    var dLab = lbl(g, F.X(11), F.Y(1) + 4, 'D：P＝12−Q', C.teal);
    var mrLab = lbl(g, F.X(5.2), F.Y(2) + 16, 'MR', C.gold);
    // 三个市场均衡点
    var pts = [];
    var labels = ['垄断 Q＝6', '双寡头 Q＝8', '完全竞争 Q＝12'];
    var colors = [C.pink, C.gold, C.blue];
    var dots = [], labs = [];
    for (var i = 0; i < 3; i++) {
      dots.push(dot(g, 0, 0, colors[i], 6));
      labs.push(lbl(g, 0, 0, labels[i], colors[i]));
    }
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x, 68, '', { fs: 11.5, fill: C.tx2 });

    var data = [
      { n: 1, Q: 6, P: 6, name: '垄断（一家）' },
      { n: 2, Q: 8, P: 4, name: '双寡头·古诺（两家）' },
      { n: 3, Q: 12, P: 0, name: '完全竞争（无穷多家）' }
    ];

    return {
      render: function () {
        var cur = data[P.n - 1];
        for (var i = 0; i < 3; i++) {
          var d = data[i];
          dots[i].setAttribute('cx', F.X(d.Q)); dots[i].setAttribute('cy', F.Y(d.P));
          labs[i].setAttribute('x', F.X(d.Q) + 6);
          labs[i].setAttribute('y', F.Y(d.P) - (i === 1 ? 12 : 6));
          dots[i].setAttribute('opacity', i === P.n - 1 ? 1 : 0.35);
          labs[i].setAttribute('opacity', i === P.n - 1 ? 1 : 0.35);
        }
        head.textContent = cur.name + '：Q＝' + cur.Q + '，P＝' + cur.P;
        sub.textContent = '同一条需求线 P＝12−Q、同一套成本（MC＝0），只换市场上的企业数目。';
        read.textContent = P.n === 1 ? 'MR＝MC＝0 → Q＝α/2β＝6' : (P.n === 2 ? '联立反应函数 → Q₁＝Q₂＝α/3β，合计 8' : 'P＝MC＝0 → Q＝α/β＝12');
      },
      info: function () {
        var cur = data[P.n - 1];
        return cur.name + '：总产量 <span class="k">' + cur.Q + '</span>，价格 ' + cur.P + '。企业数目越少，产量越低、价格越高。' +
          '古诺每家产量是垄断的 2/3，价格是垄断的 2/3——寡头离垄断已经很近了。';
      }
    };
  }
};

/* 图 5-16：斯威齐扭折需求曲线与价格刚性 */
  FIGS.c5sweezy = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'mc', from: 1, to: 3.5 },
  params: [{ k: 'mc', label: '边际成本 MC（水平）', min: 0.5, max: 9, step: 0.25, v: 2 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 16, ymax: 16,
      xticks: [0, 4, 8, 12, 16], yticks: [0, 4, 8, 12, 16], xlab: 'Q', ylab: 'P / MC' });
    var g = F.g;
    var pk = 8, qk = 8; // 扭折点 B（现行价格 P0）
    // 上半段 AB（涨价，对手不跟 → 销量掉得多 → 需求平缓）：P = 12 − 0.5Q
    // 下半段 BC（降价，对手都跟 → 多卖不了多少 → 需求陡峭）：P = 15.2 − 0.9Q
    function upperP(q) { return 12 - 0.5 * q; }
    function lowerP(q) { return 15.2 - 0.9 * q; }
    function upperMR(q) { return 12 - q; }       // 上半 MR，斜率 2×0.5 = 1
    function lowerMR(q) { return 15.2 - 1.8 * q; } // 下半 MR，斜率 2×0.9 = 1.8

    var upper = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
    var lower = LN(g, 0, 0, 0, 0, { c: C.teal, w: 2.8 });
    var mrUp = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.2, d: '6 4' });
    var mrLo = LN(g, 0, 0, 0, 0, { c: C.gold, w: 2.2, d: '6 4' });
    var kink = dot(g, F.X(qk), F.Y(pk), C.pink, 6);
    var mcLine = LN(g, 0, 0, 0, 0, { c: C.pink, w: 2.4 });
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x, 68, '', { fs: 11.5, fill: C.tx2 });
    var kLab = lbl(g, F.X(qk) + 6, F.Y(pk) - 10, '扭折点 B（现行价）', C.pink);
    var b1Lab = lbl(g, F.X(qk) - 6, F.Y(upperMR(qk)) - 8, 'B₁', C.gold, 'end');
    var b2Lab = lbl(g, F.X(qk) - 6, F.Y(lowerMR(qk)) + 6, 'B₂', C.gold, 'end');

    // MR 断口：上半 MR(8)=12−8=4（B₁ 在上），下半 MR(8)=15.2−14.4=0.8（B₂ 在下）
    // MC 落在 [B₂, B₁]=[0.8, 4] 这个垂直断口内，产量价格都不变 → 价格刚性
    return {
      render: function () {
        upper.setAttribute('x1', F.X(0)); upper.setAttribute('y1', F.Y(upperP(0)));
        upper.setAttribute('x2', F.X(qk)); upper.setAttribute('y2', F.Y(pk));
        lower.setAttribute('x1', F.X(qk)); lower.setAttribute('y1', F.Y(pk));
        lower.setAttribute('x2', F.X(16)); lower.setAttribute('y2', F.Y(lowerP(16)));
        mrUp.setAttribute('x1', F.X(0)); mrUp.setAttribute('y1', F.Y(upperMR(0)));
        mrUp.setAttribute('x2', F.X(qk)); mrUp.setAttribute('y2', F.Y(upperMR(qk)));
        mrLo.setAttribute('x1', F.X(qk)); mrLo.setAttribute('y1', F.Y(lowerMR(qk)));
        mrLo.setAttribute('x2', F.X(16)); mrLo.setAttribute('y2', F.Y(lowerMR(16)));
        mcLine.setAttribute('x1', F.X(0)); mcLine.setAttribute('y1', F.Y(P.mc));
        mcLine.setAttribute('x2', F.X(16)); mcLine.setAttribute('y2', F.Y(P.mc));
        var inGap = P.mc >= lowerMR(qk) && P.mc <= upperMR(qk);
        head.textContent = '涨价没人跟（上段平），降价大家都跟（下段陡）——需求在现行价扭折';
        sub.textContent = 'MR 断成两截：B₁在上、B₂在下，中间是垂直断口。';
        read.textContent = inGap ? 'MC＝' + P.mc + ' 落在断口 [0.8, 4] 内：价格产量都不动（刚性）。' : 'MC 超出断口：均衡才会移动。';
      },
      info: function () {
        var inGap = P.mc >= lowerMR(qk) && P.mc <= upperMR(qk);
        return 'MC＝<span class="k">' + P.mc + '</span>' + (inGap ? ' 落在 MR 断口 [0.8, 4] 内，产量与价格都不变——这就是价格刚性。' : ' 已超出断口范围，价格才会调整。') +
          ' 断口来自"降价跟、涨价不跟"的反应不对称。';
      }
    };
  }
};

/* 图 5-19：垄断的无谓损失三角 */
  FIGS.c5dwl = {
  w: 820, h: 470, dur: 6000, t0: 0.4,
  anim: { k: 'mc', from: 2, to: 8 },
  params: [{ k: 'mc', label: '边际成本 MC（常数）', min: 1, max: 9, step: 0.5, v: 4 }],
  build: function (svg, P) {
    var F = frame(svg, { x: 84, y: 104, w: 636, h: 300, xmax: 12, ymax: 12,
      xticks: [0, 3, 6, 9, 12], yticks: [0, 3, 6, 9, 12], xlab: 'Q', ylab: 'P' });
    var g = F.g;
    var a = 12;
    var dLine = LN(g, F.X(0), F.Y(12), F.X(12), F.Y(0), { c: C.teal, w: 2.8 });
    var mrLine = LN(g, F.X(0), F.Y(12), F.X(6), F.Y(0), { c: C.gold, w: 2.2, d: '7 5' });
    var mcLine = LN(g, 0, 0, 0, 0, { c: C.pink, w: 2.4 });
    var dLab = lbl(g, F.X(11), F.Y(1) + 4, 'D', C.teal);
    var mrLab = lbl(g, F.X(5.4), F.Y(2) + 14, 'MR', C.gold);
    var mDot = dot(g, 0, 0, C.pink, 6);   // 垄断点 (Qm, Pm)
    var cDot = dot(g, 0, 0, C.blue, 6);   // 竞争点 (Qc, Pc)
    var dwl = E('path', { d: '', fill: C.red, opacity: 0.3, stroke: C.red, 'stroke-width': 1.5 }, g);
    var head = TX(g, F.x, 24, '', { fs: 13.5, fill: C.tx, w: 700 });
    var sub = TX(g, F.x, 46, '', { fs: 11.5, fill: C.tx3 });
    var read = TX(g, F.x, 68, '', { fs: 11.5, fill: C.tx2 });
    var mLab = lbl(g, 0, 0, '垄断', C.pink);
    var cLab = lbl(g, 0, 0, '效率点', C.blue);

    return {
      render: function () {
        var mc = P.mc;
        // 垄断：MR=MC => 12-2Q=mc => Qm=(12-mc)/2, Pm=12-Qm
        var Qm = (12 - mc) / 2, Pm = 12 - Qm;
        // 竞争：P=MC => Qc=12-mc, Pc=mc
        var Qc = 12 - mc, Pc = mc;
        mcLine.setAttribute('x1', F.X(0)); mcLine.setAttribute('y1', F.Y(mc));
        mcLine.setAttribute('x2', F.X(12)); mcLine.setAttribute('y2', F.Y(mc));
        mDot.setAttribute('cx', F.X(Qm)); mDot.setAttribute('cy', F.Y(Pm));
        cDot.setAttribute('cx', F.X(Qc)); cDot.setAttribute('cy', F.Y(Pc));
        mLab.setAttribute('x', F.X(Qm) - 8); mLab.setAttribute('y', F.Y(Pm) - 10);
        cLab.setAttribute('x', F.X(Qc) + 4); cLab.setAttribute('y', F.Y(Pc) + 14);
        // 无谓损失三角：顶点 (Qm,Pm)，水平边到 (Qc,Pc) 与 (Qc,Pm)
        dwl.setAttribute('d', 'M' + F.X(Qm) + ' ' + F.Y(Pm) + ' L' + F.X(Qc) + ' ' + F.Y(Pc) + ' L' + F.X(Qc) + ' ' + F.Y(Pm) + ' Z');
        head.textContent = '垄断少生产的那一段（Qm→Qc），就是无谓损失';
        sub.textContent = '垄断 Qm＝' + Qm.toFixed(1) + '、Pm＝' + Pm.toFixed(1) + '；效率点 Qc＝' + Qc.toFixed(1) + '、Pc＝' + mc.toFixed(1);
        read.textContent = '红色三角＝社会凭空丢掉的总剩余，它不是"垄断利润"。';
      },
      info: function () {
        var mc = P.mc, Qm = (12 - mc) / 2, Pm = 12 - Qm, Qc = 12 - mc;
        var dwlArea = (Qc - Qm) * (Pm - mc) / 2;
        return '垄断产量 Qm＝<span class="k">' + Qm.toFixed(1) + '</span> 小于效率产量 Qc＝' + Qc.toFixed(1) + '，无谓损失≈<span class="k">' + dwlArea.toFixed(2) + '</span>。' +
          'P＞MC 的缺口越大，三角越大。垄断利润是转移，无谓损失是净消失——两码事。';
      }
    };
  }
};


  window.__FIGS = FIGS;
})();
