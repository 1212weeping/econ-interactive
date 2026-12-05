/* ==========================================================
   站点交互：目录 / 搜索 / 名词 / 练习 / 错题本 / 导图
   ========================================================== */
(function () {
  var $ = function (s, p) { return (p || document).querySelector(s); };
  var $$ = function (s, p) { return Array.prototype.slice.call((p || document).querySelectorAll(s)); };
  var LS_KEY = 'ch14_study_v1';
  var LS_OLD = 'ch23_study_v1';

  /* ---------- 状态持久化 ---------- */
  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY) || localStorage.getItem(LS_OLD);
      return JSON.parse(raw) || {};
    } catch (e) { return {}; }
  }
  function saveState(s) { try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) {} }
  var ST = loadState();
  ST.ans = ST.ans || {};
  ST.wrong = ST.wrong || [];
  ST.stars = ST.stars || [];

  /* =========================================================
     1. 目录
     ========================================================== */
  var sections = $$('.sec').filter(function (s) { return s.id; });
  var nav = $('#snav');
  var groups = [
    { ch: '0', label: '导论　经济学研究什么', num: '00' },
    { ch: '1', label: '第 1 章　需求、供给与均衡价格', num: '01' },
    { ch: '2', label: '第 2 章　消费者选择', num: '02' },
    { ch: '3', label: '第 3 章　企业的生产和成本', num: '03' },
    { ch: '4', label: '第 4 章　完全竞争市场', num: '04' },
    { ch: '5', label: '第 5 章　不完全竞争市场', num: '05' },
    { ch: 'x', label: '总览与练习', num: '99' }
  ];
  function chOf(sec) {
    if (sec.id === 'quiz' || sec.id === 'glossary' || sec.id === 'wrongbook') return 'x';
    var c = sec.getAttribute('data-ch');
    return (c === '0' || c === '1' || c === '2' || c === '3' || c === '4' || c === '5') ? c : 'x';
  }
  groups.forEach(function (g) {
    var list = sections.filter(function (s) { return chOf(s) === g.ch; });
    if (!list.length) return;
    var head = document.createElement('div');
    head.className = 'sgroup';
    head.innerHTML = '<span class="num">' + g.num + '</span>' + g.label;
    nav.appendChild(head);
    list.forEach(function (s) {
      var a = document.createElement('a');
      a.className = 'slink';
      a.href = '#' + s.id;
      a.setAttribute('data-target', s.id);
      var t = s.getAttribute('data-title') || s.id;
      var m = t.match(/^([\d.]+)\s*(.*)$/);
      a.innerHTML = m ? '<span class="t">' + m[1] + '</span>' + m[2] : t;
      if (m && m[1]) a.innerHTML = m[2] + '<span class="t">' + m[1] + '</span>';
      nav.appendChild(a);
    });
  });

  var links = $$('.slink');
  function setActive(id) {
    links.forEach(function (l) { l.classList.toggle('on', l.getAttribute('data-target') === id); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      var vis = es.filter(function (e) { return e.isIntersecting; });
      if (vis.length) setActive(vis[0].target.id);
    }, { rootMargin: '-72px 0px -70% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* =========================================================
     2. 章节筛选
     ========================================================== */
  function applyCh(ch) {
    $$('.chpill button').forEach(function (x) {
      x.classList.toggle('on', x.getAttribute('data-ch') === ch);
    });
    sections.forEach(function (s) {
      var c = chOf(s);
      s.style.display = (ch === 'all' || c === ch || c === 'x') ? '' : 'none';
    });
    // 章节封面不是 .sec，得单独按 id 藏，否则选第 1 章时四个封面还都戳在那
    $$('.chap').forEach(function (c) {
      var n = (c.id || '').replace(/^ch/, '');
      c.style.display = (ch === 'all' || n === ch) ? '' : 'none';
    });
    // 已经通过欢迎页选过章了，全站大横幅就别再顶在最前面
    var hero = $('.hero');
    if (hero) hero.style.display = (ch === 'all') ? '' : 'none';
    var crumb = $('.crumb b');
    if (crumb) crumb.textContent = (ch === 'all') ? '导论 + 第 1–4 章' : (ch === '0' ? '导论' : ('第 ' + ch + ' 章'));
    $$('.sgroup').forEach(function (g) { g.style.display = ''; });
    $$('.slink').forEach(function (l) {
      var s = document.getElementById(l.getAttribute('data-target'));
      l.style.display = s && s.style.display === 'none' ? 'none' : '';
    });
    $$('.sgroup').forEach(function (g) {
      var nx = g.nextElementSibling, any = false;
      while (nx && !nx.classList.contains('sgroup')) {
        if (nx.classList.contains('slink') && nx.style.display !== 'none') any = true;
        nx = nx.nextElementSibling;
      }
      if (!any) g.style.display = 'none';
    });
  }
  function firstSecOf(ch) {
    for (var i = 0; i < sections.length; i++) {
      if (chOf(sections[i]) === ch) return sections[i];
    }
    return null;
  }
  function scrollToSec(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 70;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  $$('.chpill button').forEach(function (b) {
    b.addEventListener('click', function () {
      applyCh(b.getAttribute('data-ch'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // 树图里点到「被章节筛选藏起来」的节点（比如关系树里跨到别章）：先切章，再滚过去
  document.addEventListener('mtree:jump', function (e) {
    var t = document.getElementById(e.detail);
    if (!t) return;
    var ch = chOf(t);
    applyCh(ch === 'x' ? 'all' : ch);
    setTimeout(function () { scrollToSec(t); }, 80);
  });

  /* =========================================================
     2.5 入场仪式：Welcome → 选章
     ========================================================== */
  var gate = $('#gate');
  if (gate) {
    function setStage(s) { gate.setAttribute('data-stage', s); }
    function openGate(s) {
      gate.classList.remove('out');
      gate.style.display = '';
      gate.scrollTop = 0;
      setStage(s || 'pick');
      document.body.classList.add('gate-open');
    }
    function closeGate() {
      gate.classList.add('out');
      document.body.classList.remove('gate-open');
      setTimeout(function () {
        if (gate.classList.contains('out')) gate.style.display = 'none';
      }, 620);
    }
    var startBtn = $('#gwStart');
    if (startBtn) startBtn.addEventListener('click', function () { setStage('pick'); });

    $$('.gp-row').forEach(function (row) {
      row.addEventListener('click', function () {
        var ch = row.getAttribute('data-ch');
        closeGate();
        applyCh(ch);
        var target = document.getElementById('ch' + ch) || firstSecOf(ch);
        if (target) setTimeout(function () { scrollToSec(target); }, 160);
      });
    });
    var allBtn = $('.gp-all');
    if (allBtn) allBtn.addEventListener('click', function () {
      closeGate();
      applyCh('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.addEventListener('keydown', function (e) {
      if (gate.classList.contains('out') || gate.style.display === 'none') return;
      if (gate.getAttribute('data-stage') !== 'welcome') return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStage('pick'); }
    });

    var brand = $('.brand');
    if (brand) {
      brand.setAttribute('title', '回到欢迎页，换一章');
      brand.addEventListener('click', function () { openGate('pick'); });
    }
  }

  /* =========================================================
     3. 搜索
     ========================================================== */
  var INDEX = [];
  sections.forEach(function (s) {
    var title = s.getAttribute('data-title') || '';
    var clone = s.cloneNode(true);
    // 树图数据是内嵌 JSON + SVG 文字，别混进搜索正文
    $$('.fig, .quiz, .mind, .mtree, .case, script', clone).forEach(function (n) { n.remove(); });
    var txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
    INDEX.push({ type: '知识点', id: s.id, title: title, text: txt.slice(0, 1400) });
  });
  if (window.TERMS) TERMS.forEach(function (t) {
    INDEX.push({ type: '名词', id: 'glossary', term: t.id, title: t.term + '（' + t.en + '）', text: t.def });
  });
  if (window.BANK) BANK.forEach(function (q, i) {
    INDEX.push({ type: '题目', id: 'quiz', qid: q.id, title: q.stem.slice(0, 46) + (q.stem.length > 46 ? '…' : ''), text: q.stem + ' ' + q.exp });
  });

  var input = $('#search'), panel = $('#sres'), actIdx = -1, results = [];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function hi(s, kw) {
    var e = esc(s);
    if (!kw) return e;
    var re = new RegExp('(' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return e.replace(re, '<mark>$1</mark>');
  }
  function doSearch(kw) {
    kw = kw.trim();
    results = [];
    if (kw.length < 1) { panel.classList.remove('show'); return; }
    var low = kw.toLowerCase();
    INDEX.forEach(function (it) {
      var hay = (it.title + ' ' + it.text).toLowerCase();
      var pos = hay.indexOf(low);
      if (pos < 0) return;
      var raw = (it.title + ' ' + it.text);
      var start = Math.max(0, pos - 26);
      var snippet = raw.slice(start, start + 84);
      results.push({ it: it, snippet: (start > 0 ? '…' : '') + snippet });
    });
    results.sort(function (a, b) {
      var order = { '知识点': 0, '名词': 1, '题目': 2 };
      return order[a.it.type] - order[b.it.type];
    });
    renderResults(kw);
  }
  function renderResults(kw) {
    if (!results.length) {
      panel.innerHTML = '<div class="empty">没有找到「' + esc(kw) + '」<br><span style="font-size:11.5px">试试「补偿线」「MRTS」「规模经济」</span></div>';
      panel.classList.add('show'); return;
    }
    var out = '', last = '', n = 0;
    results.forEach(function (r, i) {
      if (n >= 18) return; n++;
      if (r.it.type !== last) { out += '<div class="rg">' + r.it.type + '</div>'; last = r.it.type; }
      out += '<a class="ritem" data-i="' + i + '" href="#' + r.it.id + '">' +
        '<div class="rt"><span class="ty">' + r.it.type + '</span>' + hi(r.it.title, kw) + '</div>' +
        '<div class="rs">' + hi(r.snippet, kw) + '</div></a>';
    });
    panel.innerHTML = out;
    panel.classList.add('show');
    actIdx = -1;
    $$('.ritem', panel).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        goResult(parseInt(a.getAttribute('data-i'), 10));
      });
    });
  }
  function goResult(i) {
    var r = results[i]; if (!r) return;
    panel.classList.remove('show'); input.blur();
    if (r.it.type === '题目') {
      document.getElementById('quiz').scrollIntoView({ behavior: 'smooth' });
      setTimeout(function () { openQuestion(r.it.qid); }, 400);
    } else if (r.it.type === '名词') {
      var t = TERMS.filter(function (x) { return x.id === r.it.term; })[0];
      document.getElementById('glossary').scrollIntoView({ behavior: 'smooth' });
      setTimeout(function () { showTip(t, $('#g_' + t.id) || $('#glossary'), true); }, 420);
    } else {
      var el = document.getElementById(r.it.id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      flash(r.it.id);
    }
  }
  function flash(id) {
    var el = document.getElementById(id); if (!el) return;
    el.style.transition = 'background .5s';
    el.style.background = '#15262b';
    setTimeout(function () { el.style.background = ''; }, 900);
  }
  input.addEventListener('input', function () { doSearch(input.value); });
  input.addEventListener('focus', function () { if (input.value.trim()) doSearch(input.value); });
  input.addEventListener('keydown', function (e) {
    var items = $$('.ritem', panel);
    if (e.key === 'ArrowDown') { e.preventDefault(); actIdx = Math.min(items.length - 1, actIdx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); actIdx = Math.max(0, actIdx - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); goResult(actIdx < 0 ? 0 : parseInt(items[actIdx].getAttribute('data-i'), 10)); return; }
    else if (e.key === 'Escape') { panel.classList.remove('show'); input.blur(); return; }
    items.forEach(function (x, i) { x.classList.toggle('act', i === actIdx); });
    if (items[actIdx]) items[actIdx].scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.searchwrap')) panel.classList.remove('show');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); input.focus(); }
  });

  /* =========================================================
     4. 名词卡
     ========================================================== */
  var tip = document.createElement('div'); tip.className = 'tip';
  document.body.appendChild(tip);
  var tipAnchor = null;
  function showTip(t, anchor, autoMore) {
    if (!t) return;
    tip.innerHTML = '<div class="th"><b>' + t.term + '</b><span>' + (t.en || '') + '</span></div>' +
      '<p>' + t.def + '</p>' + (t.more ? '<div class="more">' + t.more + '</div>' : '');
    tip.classList.add('show');
    tipAnchor = anchor;
    var r = anchor.getBoundingClientRect();
    var w = Math.min(340, window.innerWidth - 24);
    tip.style.width = w + 'px';
    var left = r.left + r.width / 2 - w / 2;
    left = Math.max(12, Math.min(window.innerWidth - w - 12, left));
    var top = r.bottom + 10;
    var th = tip.offsetHeight || 120;
    if (top + th > window.innerHeight - 12) top = Math.max(12, r.top - th - 10);
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function hideTip() { tip.classList.remove('show'); tipAnchor = null; }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('.term');
    if (el) {
      e.preventDefault();
      var t = (window.TERMS || []).filter(function (x) { return x.id === el.getAttribute('data-term'); })[0];
      if (t) { showTip(t, el); return; }
    }
    if (!e.target.closest('.tip') && !e.target.closest('.gitem')) hideTip();
  });
  window.addEventListener('scroll', hideTip, { passive: true });

  var gwrap = $('#glossaryGrid');
  if (gwrap && window.TERMS) {
    gwrap.innerHTML = TERMS.map(function (t) {
      return '<div class="gitem" id="g_' + t.id + '" data-term="' + t.id + '"><b>' + t.term + '<span class="ch">第' + t.ch + '章</span></b><span>' + t.def + '</span></div>';
    }).join('');
    gwrap.addEventListener('click', function (e) {
      var it = e.target.closest('.gitem'); if (!it) return;
      var t = TERMS.filter(function (x) { return x.id === it.getAttribute('data-term'); })[0];
      showTip(t, it);
    });
    var gf = $('#gfilter');
    if (gf) gf.addEventListener('input', function () {
      var k = gf.value.trim().toLowerCase();
      $$('.gitem', gwrap).forEach(function (it) {
        var t = TERMS.filter(function (x) { return x.id === it.getAttribute('data-term'); })[0];
        var hit = !k || (t.term + t.def + (t.en || '')).toLowerCase().indexOf(k) >= 0;
        it.style.display = hit ? '' : 'none';
      });
    });
  }

  /* =========================================================
     5. 思维导图
     ========================================================== */
  var mind = $('#mind');
  if (mind) {
    $$('.mrow .car', mind).forEach(function (c) {
      c.addEventListener('click', function () {
        var row = c.parentNode, kids = row.nextElementSibling;
        if (!kids || !kids.classList.contains('mkids')) return;
        kids.classList.toggle('off');
        c.classList.toggle('open', !kids.classList.contains('off'));
      });
    });
    $$('.jump', mind).forEach(function (j) {
      j.addEventListener('click', function () {
        var t = document.getElementById(j.getAttribute('data-jump'));
        if (t) { t.scrollIntoView({ behavior: 'smooth' }); flash(t.id); }
      });
    });
    $$('[data-mind]', mind).forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-mind');
        var trees = $$('.mroot > .mnode', mind);
        if (m === 'all' || m === 'none') {
          $$('.mkids', mind).forEach(function (k) { k.classList.toggle('off', m === 'none'); });
          $$('.car', mind).forEach(function (c) { c.classList.toggle('open', m === 'all'); });
          $$('.mroot > .mnode', mind).forEach(function (n) { n.style.display = ''; });
        } else {
          trees.forEach(function (n, i) {
            var want = (m === 'c2' && i === 0) || (m === 'c3' && i === 1);
            n.style.display = want ? '' : 'none';
            if (want) {
              $$('.mkids', n).forEach(function (k) { k.classList.remove('off'); });
              $$('.car', n).forEach(function (c) { c.classList.add('open'); });
            }
          });
        }
      });
    });
  }

  /* =========================================================
     6. 练习
     ========================================================== */
  var TOPICS = {
    /* 导论 */
    xiquexing: ['稀缺与选择', '0'], jihuichengben: ['机会成本', '0'], ppf: ['生产可能性边界', '0'],
    tizhi: ['经济体制', '0'], weiguan: ['微观与宏观', '0'], fangfa: ['研究方法', '0'], moxing: ['经济模型', '0'],
    /* 第 1 章 */
    xuqiu: ['需求与需求量', '1'], gongji: ['供给与供给量', '1'], junheng: ['市场均衡', '1'],
    tandxing: ['弹性', '1'], ganyu: ['价格干预', '1'], shuishou: ['税收归宿', '1'], zhuwang: ['蛛网模型', '1'],
    /* 第 2 章 */
    mu: ['效用与 MU', '2'], zong: ['总效用', '2'], opt: ['效用最大化', '2'], ic: ['无差异曲线', '2'],
    budget: ['预算线', '2'], eq: ['消费者均衡', '2'], eff: ['两种效应', '2'], risk: ['不确定性', '2'],
    /* 第 3 章 */
    firm: ['企业', '3'], prod: ['生产函数', '3'], srprod: ['短期生产', '3'], lrprod: ['长期生产', '3'],
    srcost: ['短期成本', '3'], lrcost: ['长期成本', '3'],
    /* 第 4 章 */
    shichang: ['市场结构', '4'], shouyi: ['收益', '4'], pmax: ['利润最大化', '4'], duanqi: ['短期均衡', '4'],
    tingye: ['停业决策', '4'], gygq: ['供给曲线', '4'], shengyu: ['剩余与效率', '4'], changqi: ['长期均衡', '4'],
    longduan: ['垄断', '5'], qishi: ['价格歧视', '5'], longduanjingzheng: ['垄断竞争', '5'],
    guatou: ['寡头', '5'], gunuo: ['古诺模型', '5'], siweiqi: ['斯威齐模型', '5'],
    kaateer: ['卡特尔', '5'], boyi: ['博弈论', '5'], bijiao: ['市场比较', '5']
  };
  var KIND = { single: '单选题', multi: '多选题', judge: '判断题' };
  var q = { list: [], pos: 0, sel: [], shown: false, filter: 'all' };

  function wrongCount() { return ST.wrong.length; }
  function updateStats() {
    var done = Object.keys(ST.ans).length;
    var ok = Object.keys(ST.ans).filter(function (k) { return ST.ans[k] === 1; }).length;
    $('#q_done').textContent = done;
    $('#q_total').textContent = BANK.length;
    $('#q_acc').textContent = done ? Math.round(ok / done * 100) + '%' : '—';
    $('#q_wrong').textContent = wrongCount();
    var fab = $('#fab_n'); if (fab) { fab.textContent = wrongCount(); fab.classList.toggle('show', wrongCount() > 0); }
    var bar = $('#q_bar'); if (bar) bar.style.width = (BANK.length ? done / BANK.length * 100 : 0) + '%';
    var wb = $('#d_count'); if (wb) wb.textContent = wrongCount() + ' 题';
  }
  function buildList() {
    var f = q.filter;
    q.list = BANK.filter(function (x) {
      if (f === 'c0') return x.ch === '0';
      if (f === 'c1') return x.ch === '1';
      if (f === 'c2') return x.ch === '2';
      if (f === 'c3') return x.ch === '3';
      if (f === 'c4') return x.ch === '4';
      if (f === 'c5') return x.ch === '5';
      if (f === 'cls') return x.src === '经典例题';
      if (f === 'err') return x.src === '易错题';
      if (f === 'wrong') return ST.wrong.indexOf(x.id) >= 0;
      if (f === 'star') return ST.stars.indexOf(x.id) >= 0;
      return true;
    });
    q.pos = 0; q.sel = []; q.shown = false;
    renderQ();
  }
  function curQ() { return q.list[q.pos]; }
  function renderQ() {
    var el = $('#quizBox'); if (!el) return;
    var item = curQ();
    if (!item) {
      $('#q_stem').innerHTML = '<span style="color:var(--tx3)">这个筛选下暂时没有题目。</span>';
      $('#q_opts').innerHTML = '';
      $('#q_idx').textContent = '';
      $('#q_src').textContent = ''; $('#q_topic').textContent = ''; $('#q_kind').textContent = '';
      $('#q_bar').style.width = '0';
      return;
    }
    var t = TOPICS[item.topic] || ['其他', item.ch];
    $('#q_src').textContent = item.src;
    $('#q_src').className = 'bd' + (item.src === '易错题' ? '' : ' s');
    $('#q_topic').textContent = t[0];
    $('#q_kind').textContent = KIND[item.kind] || '';
    $('#q_idx').textContent = '第 ' + (q.pos + 1) + ' / ' + q.list.length + ' 题';
    $('#q_stem').textContent = item.stem;
    $('#q_opts').innerHTML = item.opts.map(function (o, i) {
      return '<button class="opt" data-i="' + i + '"><span class="k">' + 'ABCDEF'[i] + '</span><span>' + o + '</span></button>';
    }).join('');
    $$('.opt', $('#q_opts')).forEach(function (b) {
      b.addEventListener('click', function () { pick(parseInt(b.getAttribute('data-i'), 10)); });
    });
    q.sel = []; q.shown = false;
    var prev = ST.ans[item.id];
    if (prev !== undefined) {
      $('#q_stem').insertAdjacentHTML('beforeend', '<div style="font-size:11.5px;color:var(--tx3);margin-top:10px">上次作答：' + (prev ? '正确' : '错误') + '（可重做）</div>');
    }
    updateNav();
  }
  function pick(i) {
    var item = curQ(); if (!item || q.shown) return;
    if (item.kind === 'multi') {
      var k = q.sel.indexOf(i);
      if (k >= 0) q.sel.splice(k, 1); else q.sel.push(i);
    } else q.sel = [i];
    $$('.opt', $('#q_opts')).forEach(function (b, j) { b.classList.toggle('sel', q.sel.indexOf(j) >= 0); });
    $('#q_confirm').classList.add('on');
  }
  function grade() {
    var item = curQ(); if (!item || q.shown) return;
    if (!q.sel.length) { shake(); return; }
    var ok = q.sel.length === item.ans.length && q.sel.every(function (i) { return item.ans.indexOf(i) >= 0; });
    q.shown = true;
    $$('.opt', $('#q_opts')).forEach(function (b, j) {
      b.classList.remove('sel');
      if (item.ans.indexOf(j) >= 0) b.classList.add('right');
      else if (q.sel.indexOf(j) >= 0) b.classList.add('wrong');
      var mk = b.querySelector('.mk'); if (mk) mk.textContent = '';
    });
    ST.ans[item.id] = ok ? 1 : 0;
    if (ok) {
      var k = ST.wrong.indexOf(item.id);
      if (k >= 0) ST.wrong.splice(k, 1);
    } else if (ST.wrong.indexOf(item.id) < 0) ST.wrong.push(item.id);
    saveState(ST); updateStats(); renderDrawer();
    showSheet(item, ok);
  }
  function shake() {
    var b = $('#q_confirm');
    b.style.transform = 'translateX(3px)'; setTimeout(function () { b.style.transform = ''; }, 120);
    b.textContent = '先选一个选项'; setTimeout(function () { b.textContent = '确认答案'; }, 1100);
  }
  function showSheet(item, ok) {
    var sh = $('#sheet');
    $('#sh_v').className = 'verdict ' + (ok ? 'ok' : 'no');
    $('#sh_v').innerHTML = '<span class="badge">' + (ok ? '正确' : '再想想') + '</span>' + (ok ? '答对了' : '这道错了，看解析');
    $('#sh_exp').innerHTML = item.exp;
    $('#sh_diag').innerHTML = item.trap || '暂无';
    $('#sh_ans').innerHTML = item.ans.map(function (i) { return 'ABCDEF'[i]; }).join('、') +
      '　' + item.ans.map(function (i) { return item.opts[i]; }).join(' ／ ');
    sh.classList.add('show');
    updateNav();
  }
  function updateNav() {
    var item = curQ();
    $('#q_prev').disabled = q.pos <= 0;
    $('#q_next').disabled = q.pos >= q.list.length - 1;
    $('#q_confirm').textContent = q.shown ? '已看解析' : '确认答案';
    $('#q_confirm').classList.toggle('on', !q.shown);
    if (item) $('#q_bar').style.width = ((q.pos + 1) / q.list.length * 100) + '%';
  }
  function nextQ() { if (q.pos < q.list.length - 1) { q.pos++; $('#sheet').classList.remove('show'); renderQ(); } }
  function prevQ() { if (q.pos > 0) { q.pos--; $('#sheet').classList.remove('show'); renderQ(); } }
  function openQuestion(id) {
    var idx = q.list.findIndex(function (x) { return x.id === id; });
    if (idx < 0) { q.filter = 'all'; reconnectFilter(); buildList(); idx = q.list.findIndex(function (x) { return x.id === id; }); }
    q.pos = Math.max(0, idx); renderQ();
  }
  function reconnectFilter() {
    $$('.qf').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === q.filter); });
  }

  if ($('#quizBox')) {
    $$('.qf').forEach(function (b) {
      b.addEventListener('click', function () {
        q.filter = b.getAttribute('data-f');
        $$('.qf').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        buildList();
      });
    });
    $('#q_confirm').addEventListener('click', grade);
    $('#q_next').addEventListener('click', nextQ);
    $('#q_prev').addEventListener('click', prevQ);
    $('#sh_close').addEventListener('click', function () { $('#sheet').classList.remove('show'); });
    $('#sh_x').addEventListener('click', function () { $('#sheet').classList.remove('show'); });
    $('#sh_next').addEventListener('click', nextQ);
    $('#sh_similar').addEventListener('click', function () {
      var item = curQ(); if (!item) return;
      var pool = BANK.filter(function (x) { return x.topic === item.topic && x.id !== item.id && ST.wrong.indexOf(x.id) < 0; });
      if (!pool.length) pool = BANK.filter(function (x) { return x.topic === item.topic && x.id !== item.id; });
      if (!pool.length) return;
      var p = pool[Math.floor(Math.random() * pool.length)];
      q.filter = 'all'; reconnectFilter(); buildList();
      q.pos = q.list.findIndex(function (x) { return x.id === p.id; });
      $('#sheet').classList.remove('show');
      renderQ();
    });
    buildList(); updateStats();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $('#sheet').classList.remove('show'); hideTip(); closeDrawer(); }
    if (e.key === 'ArrowRight' && e.altKey) nextQ();
    if (e.key === 'ArrowLeft' && e.altKey) prevQ();
  });

  /* =========================================================
     7. 错题本
     ========================================================== */
  function renderDrawer() {
    var box = $('#dbody'); if (!box) return;
    if (!ST.wrong.length) {
      box.innerHTML = '<div class="dempty">错题本是空的。<br>做错的题会自动收进来，答对同题会自动移出。</div>';
    } else {
      box.innerHTML = ST.wrong.map(function (id) {
        var it = BANK.filter(function (x) { return x.id === id; })[0];
        if (!it) return '';
        var t = TOPICS[it.topic] || ['', it.ch];
        return '<div class="witem"><div class="wt">' + it.stem + '</div>' +
          '<div class="wm"><span>第' + it.ch + '章</span><span>' + t[0] + '</span><span>' + (KIND[it.kind] || '') + '</span></div>' +
          '<div class="wa"><button class="btn" data-redo="' + id + '">重做</button><button class="btn" data-rm="' + id + '">标记已掌握</button></div></div>';
      }).join('');
      $$('[data-redo]', box).forEach(function (b) {
        b.addEventListener('click', function () {
          openQuestion(b.getAttribute('data-redo'));
          closeDrawer();
          document.getElementById('quiz').scrollIntoView({ behavior: 'smooth' });
        });
      });
      $$('[data-rm]', box).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-rm');
          ST.wrong = ST.wrong.filter(function (x) { return x !== id; });
          saveState(ST); updateStats(); renderDrawer();
          if (q.filter === 'wrong') buildList();
        });
      });
    }
    var dc = $('#d_count'); if (dc) dc.textContent = ST.wrong.length + ' 题';
  }
  function openDrawer() { $('#drawer').classList.add('show'); $('#overlay').classList.add('show'); renderDrawer(); }
  function closeDrawer() { $('#drawer').classList.remove('show'); $('#overlay').classList.remove('show'); }
  if ($('#fab')) $('#fab').addEventListener('click', openDrawer);
  if ($('#d_close')) $('#d_close').addEventListener('click', closeDrawer);
  if ($('#overlay')) $('#overlay').addEventListener('click', closeDrawer);
  $$('.js-wrong').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openDrawer(); }); });
  renderDrawer();

  /* =========================================================
     8. 移动端侧栏
     ========================================================== */
  var side = $('#side'), mask = $('#sideMask');
  function closeSide() { side.classList.remove('show'); mask.classList.remove('show'); }
  if ($('#hb')) $('#hb').addEventListener('click', function () {
    side.classList.toggle('show'); mask.classList.toggle('show');
  });
  if (mask) mask.addEventListener('click', closeSide);
  links.forEach(function (l) { l.addEventListener('click', function () { if (window.innerWidth < 1080) closeSide(); }); });

  /* =========================================================
     9. 两个小计算器
     ========================================================== */
  $$('[data-widget]').forEach(function (w) {
    var kind = w.getAttribute('data-widget');
    var outs = {};
    $$('[data-out]', w).forEach(function (o) { outs[o.getAttribute('data-out')] = o; });
    function val(k) { var i = w.querySelector('[data-k="' + k + '"]'); return i ? parseFloat(i.value) : 0; }
    function paint() {
      $$('input[data-k]', w).forEach(function (i) {
        var o = i.parentNode.querySelector('output');
        if (o) o.textContent = i.value.indexOf('.') >= 0 ? parseFloat(i.value).toFixed(2) : i.value;
      });
    }
    if (kind === 'elast') {
      function calc() {
        var a = val('a'), b = val('b'), p = val('p');
        var Q = a - b * p;
        if (Q <= 0.0001) {
          outs.elastres.innerHTML = '价格 ' + p.toFixed(1) + ' 元已经高到 <b>Q＝' + a + '−' + b + '×' + p.toFixed(1) +
            '≤0</b>：这个价位上没人买，需求量为零，弹性无从谈起。<br>' +
            '<span style="color:var(--tx3);font-size:12px">把价格拖低到 ' + (a / b).toFixed(2) + ' 元以下再看。</span>';
          return;
        }
        var E = b * p / Q;
        var Q2 = Math.max(0, a - b * (p + 1));
        var Earc = b * (2 * p + 1) / (Q + Q2);
        var TR = p * Q, TR2 = (p + 1) * Q2;
        var judge = E > 1.02 ? '<b style="color:#d0a25f">富有弹性</b>（|E|＞1）'
          : (E < 0.98 ? '<b style="color:#6fae88">缺乏弹性</b>（|E|＜1）' : '<b>单位弹性</b>（|E|＝1）');
        var dir = Math.abs(TR2 - TR) < 1e-6 ? '涨价 1 元总收入不变——正好落在收入极大值上'
          : (TR2 > TR ? '涨价 1 元 TR 反而上升 → 说明现在处在缺乏弹性段，该提价'
            : '涨价 1 元 TR 下降 → 处在富有弹性段，该降价（薄利多销）');
        outs.elastres.innerHTML =
          'Q＝α−βP＝' + a + '−' + b + '×' + p.toFixed(1) + '＝<b>' + Q.toFixed(2) + '</b>　｜　' +
          'E<sub>p</sub>＝β·P/Q＝' + b + '×' + p.toFixed(1) + '/' + Q.toFixed(2) + '≈<b>' + E.toFixed(2) + '</b>　⇒　' + judge +
          '<div style="margin-top:6px">弧弹性（P 与 P＋1 用中点法）≈<b>' + Earc.toFixed(2) + '</b></div>' +
          '<div style="margin-top:6px">TR＝' + p.toFixed(1) + '×' + Q.toFixed(2) + '＝<b>' + TR.toFixed(1) + '</b>；' +
          '若 P 涨到 ' + (p + 1).toFixed(1) + '，TR＝<b>' + TR2.toFixed(1) + '</b>　→　' + dir + '。</div>' +
          '<div style="margin-top:6px;color:var(--tx3);font-size:12px">中点：P＝' + (a / b / 2).toFixed(2) +
          '、Q＝' + (a / 2).toFixed(1) + ' 处 |E| 恰为 1；往左上走弹性变大，往右下走变小。</div>';
      }
      $$('input[data-k]', w).forEach(function (i) { i.addEventListener('input', function () { paint(); calc(); }); });
      paint(); calc();
    }
    if (kind === 'tax') {
      function calc() {
        var ed = val('ed'), es = val('es');
        var cs = es / (es + ed);          // 消费者承担
        var ps = ed / (es + ed);          // 生产者承担
        var odd = Math.abs(cs - ps) < 0.02;
        var who = odd ? '两边弹性接近，税负基本对半分——这就是教材思考题里 |E<sub>d</sub>|＝E<sub>s</sub>＝1.5 的情形'
          : (cs > ps ? '需求弹性小于供给弹性，买方跑不掉，<b>消费者担得多</b>'
            : '供给弹性小于需求弹性，卖方跑不掉，<b>生产者担得多</b>');
        outs.taxres.innerHTML =
          '消费者承担 <b>' + (cs * 100).toFixed(0) + '%</b>　｜　生产者承担 <b>' + (ps * 100).toFixed(0) + '%</b>' +
          '<div style="margin-top:6px">每 100 元税：买方多付 <b>' + (cs * 100).toFixed(0) + '</b> 元，卖方少得 <b>' +
          (ps * 100).toFixed(0) + '</b> 元。</div>' +
          '<div style="margin-top:6px">' + who + '。</div>' +
          '<div style="margin-top:6px;color:var(--tx3);font-size:12px">份额＝E<sub>s</sub>/(E<sub>s</sub>＋|E<sub>d</sub>|)＝' +
          es.toFixed(2) + '/(' + es.toFixed(2) + '＋' + ed.toFixed(2) + ')。弹性越小 → 越难调整 → 担得越多。</div>';
      }
      $$('input[data-k]', w).forEach(function (i) { i.addEventListener('input', function () { paint(); calc(); }); });
      paint(); calc();
    }
    if (kind === 'mup') {
      function calc() {
        var r1 = val('mu1') / val('p1'), r2 = val('mu2') / val('p2');
        outs.r1.querySelector('b') ? outs.r1.querySelector('b').textContent = r1.toFixed(1) : outs.r1.textContent = r1.toFixed(1);
        outs.r2.querySelector('b') ? outs.r2.querySelector('b').textContent = r2.toFixed(1) : outs.r2.textContent = r2.toFixed(1);
        var msg;
        if (Math.abs(r1 - r2) < 0.05) msg = '两侧相等 ⇒ 达到均衡，不必再挪钱。此时花在两种商品上的最后一元钱，带来的边际效用一样。';
        else if (r1 > r2) msg = '商品 1 每元钱更值（' + r1.toFixed(1) + ' ＞ ' + r2.toFixed(1) + '）：应增加 Q₁、减少 Q₂，Q₁ 的 MU 会随数量下降，直到两边相等。';
        else msg = '商品 2 每元钱更值（' + r2.toFixed(1) + ' ＞ ' + r1.toFixed(1) + '）：应增加 Q₂、减少 Q₁，直到两边相等。';
        outs.mupres.textContent = msg;
      }
      $$('input[data-k]', w).forEach(function (i) { i.addEventListener('input', function () { paint(); calc(); }); });
      paint(); calc();
    }
    if (kind === 'cd') {
      function calc() {
        var a = val('alpha'), b = val('beta'), k = a + b;
        var q2 = Math.pow(2, k);
        var judge = k > 1.001 ? '规模报酬递增' : (k < 0.999 ? '规模报酬递减' : '规模报酬不变');
        outs.cdres.innerHTML =
          'α＋β＝<b>' + k.toFixed(2) + '</b>　⇒　L、K 同时翻倍时，产量变为 2<sup>' + k.toFixed(2) + '</sup>＝<b>' + q2.toFixed(2) + ' 倍</b>　⇒　<b>' + judge + '</b>。' +
          '<div style="margin-top:6px;color:var(--tx3);font-size:12px">看的是 α＋β 与 1 的大小，不是与 0 的距离：α＋β＝1.1 是递增，α＋β＝0.9 才是递减。</div>';
      }
      $$('input[data-k]', w).forEach(function (i) { i.addEventListener('input', function () { paint(); calc(); }); });
      paint(); calc();
    }
  });

  /* ==========================================================
     AI 学习老师：悬浮球 + 流式对话
     后端走本机 ai_proxy（DeepSeek key 只留本机，永不进页面）
     ========================================================== */
  var AI_BASE = 'http://127.0.0.1:8899';
  /* 线上通道：发布到 WorkBuddy 站点后走平台云服务（免密钥，要求登录） */
  var AI_CLOUD = {
    endpoint: 'https://micro-econ.app.workbuddy.host',
    publishableKey: 'wbpk_pwG9e8aNZUSBdlj48KFCgU_LJ5zZRFUj4PMLq8p4AJvLbzwn3akvSJh',
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth'
  };
  var aiCloudHost = false, aiCloudClient = null, aiCloudUser = null, aiCloudBusy = false;
  try { aiCloudHost = location.hostname === new URL(AI_CLOUD.endpoint).hostname; } catch (e) {}
  var aiBall = $('#ai_ball'), aiPanel = $('#ai_panel'), aiMask = $('#ai_mask');
  var aiLog = $('#ai_log'), aiForm = $('#ai_form'), aiInput = $('#ai_input');
  var aiSend = $('#ai_send'), aiStatus = $('#ai_status'), aiCtxBar = $('#ai_ctxbar');
  var aiModels = $('#ai_models');
  var aiMode = 'checking', aiHasKey = false, aiHist = [], aiBusy = false, aiSetupShown = false;
  /* 模型选择：deepseek-chat（快）/ deepseek-reasoner（带思维链，慢但深） */
  var AI_MODELS = { 'deepseek-chat': 'Chat', 'deepseek-reasoner': 'Reasoner' };
  var aiModel = 'deepseek-chat';
  try {
    var savedModel = localStorage.getItem('ai_model');
    if (savedModel && AI_MODELS[savedModel]) aiModel = savedModel;
  } catch (e) {}

  function aiPaintModel() {
    if (!aiModels) return;
    var btns = aiModels.querySelectorAll('.ai-mbtn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-m') === aiModel);
    }
  }
  function aiSetModel(m) {
    if (!AI_MODELS[m] || m === aiModel) return;
    aiModel = m;
    try { localStorage.setItem('ai_model', m); } catch (e) {}
    aiPaintModel();
    if (aiMode === 'local' && aiHasKey) {
      aiSetStatus(m === 'deepseek-reasoner' ? 'DeepSeek Reasoner · 想得更慢更细' : 'DeepSeek · 已就绪', 'ai-ok');
    }
  }

  function aiScroll() { if (aiLog) aiLog.scrollTop = aiLog.scrollHeight; }

  function aiSetStatus(text, cls) {
    if (!aiStatus) return;
    aiStatus.textContent = text;
    aiStatus.className = cls || '';
  }

  /* 判断学生此刻正在看哪一节，给 AI 当上下文 */
  function aiContext() {
    var secs = $$('.sec').filter(function (s) { return s.style.display !== 'none'; });
    var best = null, bestD = 1e9, vh = window.innerHeight;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.bottom < 40 || r.top > vh - 30) continue;
      var d = Math.abs(r.top - 70);
      if (d < bestD) { bestD = d; best = secs[i]; }
    }
    if (!best) return null;
    var ch = best.getAttribute('data-ch') || '';
    var title = best.getAttribute('data-title') || '';
    var h = best.querySelector('h2, h3');
    var head = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
    var body = (best.innerText || best.textContent || '').replace(/\s+/g, ' ').trim();
    if (body.length > 760) body = body.slice(0, 760) + '…';
    return { ch: ch, title: title, head: head, body: body };
  }

  function aiCtxText(ctx) {
    if (!ctx) return '';
    var label = '第 ' + ctx.ch + ' 章 · ' + ctx.title + (ctx.head ? '｜' + ctx.head : '');
    return label + '\n' + ctx.body;
  }

  function aiCtxLabel(ctx) {
    if (!ctx) return '';
    return '正在结合：第 ' + ctx.ch + ' 章 · ' + ctx.title + (ctx.head ? ' · ' + ctx.head : '');
  }

  /* 极简 markdown：只认 **加粗**、`代码`、换行，够了 */
  /* 行内标记：加粗 / 斜体 / 行内代码（输入已转义） */
  function aiInline(s) {
    return s
      .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>');
  }

  /* 块级渲染：识别 ①②③ / - / 1. 的分点，以及 ### 小标题，其余按普通段落 */
  function aiFmt(t) {
    var esc = String(t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var lines = esc.split('\n'), out = '';
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i], m;
      if (!ln.trim()) { out += '<div class="ai-gap"></div>'; continue; }
      m = ln.match(/^\s*(?:([①②③④⑤⑥⑦⑧⑨⑩])|([-•·])\s+|(\d{1,2})[.、)]\s+)(.*)$/);
      if (m) {
        var mk = m[1] || m[2] || (m[3] + '.');
        out += '<div class="ai-li"><em>' + mk + '</em><span>' + aiInline(m[4]) + '</span></div>';
        continue;
      }
      m = ln.match(/^\s*#{2,4}\s+(.*)$/);
      if (m) { out += '<div class="ai-h4">' + aiInline(m[1]) + '</div>'; continue; }
      out += '<div class="ai-ln">' + aiInline(ln) + '</div>';
    }
    return out;
  }

  function aiBubble(role) {
    var wrap = document.createElement('div');
    wrap.className = 'ai-m ' + (role === 'user' ? 'u' : 'a');
    var bub = document.createElement('div');
    bub.className = 'bub';
    wrap.appendChild(bub);
    aiLog.appendChild(wrap);
    aiScroll();
    return bub;
  }

  function aiErr(msg) {
    var d = document.createElement('div');
    d.className = 'ai-err';
    d.textContent = msg;
    aiLog.appendChild(d);
    aiScroll();
  }

  /* 探测本机代理：超时 1.6s，没起来就安静地降级 */
  function aiProbe() {
    return new Promise(function (resolve) {
      var ctl = new AbortController();
      var t = setTimeout(function () { ctl.abort(); resolve(null); }, 1600);
      fetch(AI_BASE + '/api/health', { signal: ctl.signal, cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { clearTimeout(t); resolve(j); })
        .catch(function () { clearTimeout(t); resolve(null); });
    });
  }

  /* 没配 key 时，直接在面板里给一个粘贴框，省得去翻文件夹 */
  function aiShowSetup() {
    if (!aiLog || aiSetupShown || $('#ai_setup')) return;
    aiSetupShown = true;
    var box = document.createElement('div');
    box.className = 'ai-setup';
    box.id = 'ai_setup';
    box.innerHTML =
      '<p>先贴一次你自己的 <b>DeepSeek Key</b>。它只写进这台电脑的本地文件，不会上传、不会进网页。</p>' +
      '<div class="row">' +
      '<input type="password" id="ai_key_in" placeholder="sk-..." autocomplete="off" spellcheck="false">' +
      '<button type="button" id="ai_key_save">保存</button>' +
      '</div>' +
      '<div class="hint" id="ai_key_hint">还没有 key？<a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener">去 DeepSeek 官网申请</a>，充几十块能用很久。</div>';
    aiLog.appendChild(box);
    aiScroll();

    var inp = $('#ai_key_in'), btn = $('#ai_key_save'), hint = $('#ai_key_hint');
    function save() {
      var k = (inp.value || '').trim();
      if (!k) { hint.textContent = '先把 key 粘进去。'; return; }
      btn.disabled = true; btn.textContent = '验证中…';
      fetch(AI_BASE + '/api/setkey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: k })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) {
          aiHasKey = true; aiMode = 'local';
          aiSetStatus('DeepSeek · 已就绪', 'ai-ok');
          box.innerHTML = '<p class="good">已保存 —— ' + (j.message || '可以开始提问了') + '</p>';
          aiScroll();
          setTimeout(function () {
            if (box.parentNode) box.parentNode.removeChild(box);
            aiSetupShown = false;
          }, 1800);
        } else {
          btn.disabled = false; btn.textContent = '保存';
          hint.textContent = (j && j.message) || '保存失败，再试一次。';
        }
      }).catch(function () {
        btn.disabled = false; btn.textContent = '保存';
        hint.textContent = '连不上本地 AI 服务，确认它是启动的。';
      });
    }
    btn.addEventListener('click', save);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
    });
    setTimeout(function () { inp.focus(); }, 120);
  }

  /* ---------- 线上通道：平台云服务（免密钥，需登录） ---------- */
  function aiLoadCloudSDK() {
    if (window.WorkBuddyCloud) return Promise.resolve(window.WorkBuddyCloud);
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js';
      s.async = true;
      s.onload = function () {
        window.WorkBuddyCloud ? resolve(window.WorkBuddyCloud) : reject(new Error('SDK 未加载'));
      };
      s.onerror = function () { reject(new Error('SDK 加载失败')); };
      document.head.appendChild(s);
    });
  }

  function aiCloudInit() {
    if (aiCloudClient) return Promise.resolve(aiCloudClient);
    return aiLoadCloudSDK().then(function (WB) {
      aiCloudClient = WB.createWorkBuddyCloud({
        endpoint: AI_CLOUD.endpoint,
        oauthRelayBaseUrl: AI_CLOUD.oauthRelayBaseUrl,
        publishableKey: AI_CLOUD.publishableKey
      });
      return aiCloudClient;
    });
  }

  function aiCloudState() {
    return aiCloudInit().then(function (c) {
      return c.auth.getSession().then(function (r) {
        aiCloudUser = (r && r.data && r.data.session) ? r.data.session : null;
        return aiCloudUser;
      });
    }).catch(function () { return null; });
  }

  function aiCloudLogin() {
    return aiCloudInit().then(function (c) {
      var back = new URL(location.href);
      back.pathname = '/';
      ['code', 'state', 'provider'].forEach(function (k) { back.searchParams.delete(k); });
      return c.auth.signInWithOAuth({ provider: 'workbuddy', redirectTo: back.toString() });
    }).then(function (res) {
      if (res && res.error) throw new Error(res.error.message || '登录发起失败');
      if (res && res.data && res.data.url) location.assign(res.data.url);
    }).catch(function (e) {
      aiErr('登录没打开：' + (e && e.message ? e.message : '未知错误') +
        '。线上版需要登录才能提问；也可以用桌面版（本地 DeepSeek）。');
    });
  }

  /* OAuth 回到页面时收尾：清掉地址栏参数，再恢复会话 */
  function aiHandleCloudCallback() {
    if (!aiCloudHost) return Promise.resolve(false);
    var url = new URL(location.href);
    if (!url.searchParams.has('code') && !url.searchParams.has('error')) return Promise.resolve(false);
    return aiCloudInit().then(function (c) {
      return c.auth.handleWorkBuddyCallback().then(function () {
        ['code', 'state', 'provider'].forEach(function (k) { url.searchParams.delete(k); });
        history.replaceState(null, '', url.toString());
        return true;
      });
    }).catch(function () { return false; });
  }

  function aiCloudPanel() {
    if ($('#ai_cloud_setup')) return;
    var box = document.createElement('div');
    box.className = 'ai-setup';
    box.id = 'ai_cloud_setup';
    box.innerHTML =
      '<p>线上版用平台模型，<b>登录后就能问</b>，不需要任何 API Key。</p>' +
      '<div class="row"><button type="button" id="ai_wb_login">使用 WorkBuddy 登录</button></div>' +
      '<div class="hint" id="ai_wb_hint">登录一次，这台设备就记住了。桌面版可以直接用自己的 DeepSeek Key，不必登录。</div>';
    aiLog.appendChild(box);
    aiScroll();
    var btn = $('#ai_wb_login');
    btn.addEventListener('click', function () {
      btn.disabled = true; btn.textContent = '正在跳转…'; aiCloudLogin();
    });
  }



  /* 状态总判：本地代理优先，其次线上云服务 */
  function aiRefreshStatus() {
    return aiProbe().then(function (j) {
      if (j && j.ok) {
        aiMode = 'local'; aiHasKey = !!j.hasKey;
      if (aiModels) aiModels.classList.remove('hide');
        if (aiHasKey) aiSetStatus('DeepSeek · 已就绪', 'ai-ok');
        else {
          aiSetStatus('服务已连上，还差一步：填 Key', 'ai-warn');
          aiShowSetup();
        }
        return;
      }
      // 本地没有 → 看是不是发布后的线上域名
      if (aiCloudHost) {
        return aiCloudState().then(function (user) {
          if (user) {
            aiMode = 'cloud'; aiHasKey = true;
            if (aiModels) aiModels.classList.add('hide');
            aiSetStatus('已登录 · 平台模型', 'ai-ok');
          } else {
            aiMode = 'cloud'; aiHasKey = false;
            aiSetStatus('线上版 · 登录后就能问', 'ai-warn');
            aiCloudPanel();
          }
        });
      }
      aiMode = 'off'; aiHasKey = false;
      aiSetStatus('未检测到 AI 服务', 'ai-err');
    });
  }

  function aiOpen() {
    aiPanel.classList.add('show');
    aiMask.classList.add('show');
    document.body.classList.add('ai-open');
    aiScroll();
    if (aiMode === 'off' || aiMode === 'checking') aiRefreshStatus();
    setTimeout(function () { if (aiInput) aiInput.focus(); }, 260);
  }

  function aiClose() {
    aiPanel.classList.remove('show');
    aiMask.classList.remove('show');
    document.body.classList.remove('ai-open');
  }

  function aiAutoGrow() {
    if (!aiInput) return;
    aiInput.style.height = 'auto';
    aiInput.style.height = Math.min(aiInput.scrollHeight, 120) + 'px';
  }

  /* 流式请求：DeepSeek 吐一段、页面显示一段 */
  async function aiStream(messages, ctxText, bub) {
    var res = await fetch(AI_BASE + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages, context: ctxText, model: aiModel })
    });
    if (!res.ok) {
      var hint = '请求失败（' + res.status + '）';
      try { var j = await res.json(); if (j && j.message) hint = j.message; } catch (e) {}
      throw new Error(hint);
    }

    bub.innerHTML = '';
    var thinkBox = null, thinkTx = null, bodyEl = null, reasoning = '';

    function ensureThink() {
      if (thinkBox) return thinkBox;
      thinkBox = document.createElement('div');
      thinkBox.className = 'ai-think open';
      var th = document.createElement('div');
      th.className = 'th';
      th.innerHTML = '<span class="dotp"></span><span>思考过程</span><span class="st">推理中…</span>';
      thinkTx = document.createElement('div');
      thinkTx.className = 'tx';
      thinkBox.appendChild(th);
      thinkBox.appendChild(thinkTx);
      th.addEventListener('click', function () { thinkBox.classList.toggle('open'); });
      bub.appendChild(thinkBox);
      return thinkBox;
    }
    function ensureBody() {
      if (bodyEl) return bodyEl;
      bodyEl = document.createElement('div');
      bodyEl.className = 'ai-body';
      bub.appendChild(bodyEl);
      return bodyEl;
    }
    function collapseThink() {
      if (!thinkBox || !thinkBox.classList.contains('open')) return;
      thinkBox.classList.remove('open');
      thinkBox.classList.add('done');
      var st = thinkBox.querySelector('.st');
      if (st) st.textContent = '已完成 · 点开看推理';
    }

    if (!res.body || !res.body.getReader) {
      var all = await res.json();
      var msg = all && all.choices && all.choices[0] && all.choices[0].message;
      var txt0 = msg && msg.content ? msg.content : '';
      if (msg && msg.reasoning_content) {
        ensureThink();
        thinkTx.textContent = msg.reasoning_content;
        collapseThink();
      }
      ensureBody().innerHTML = aiFmt(txt0);
      return txt0;
    }

    var reader = res.body.getReader(), dec = new TextDecoder('utf-8');
    var buf = '', full = '', truncated = false;
    for (;;) {
      var step = await reader.read();
      if (step.done) break;
      buf += dec.decode(step.value, { stream: true });
      var nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        var line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line || line.charAt(0) === ':') continue;
        if (line.indexOf('data:') !== 0) continue;
        var data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          var jj = JSON.parse(data);
          var ch1 = jj.choices && jj.choices[0];
          if (ch1 && ch1.finish_reason === 'length') truncated = true;
          var d0 = ch1 && ch1.delta;
          if (!d0) continue;
          if (d0.reasoning_content) {
            reasoning += d0.reasoning_content;
            ensureThink();
            thinkTx.textContent = reasoning;
            aiScroll();
          }
          if (d0.content) {
            full += d0.content;
            collapseThink();
            ensureBody().innerHTML = aiFmt(full) + '<span class="cur"></span>';
            aiScroll();
          }
        } catch (e) {}
      }
    }
    collapseThink();
    ensureBody().innerHTML = aiFmt(full);
    if (truncated) {
      var tb = document.createElement('div');
      tb.className = 'ai-trunc';
      tb.textContent = '（这段被模型的单次输出上限切断了，不是我故意收口。说「继续」我就接着往下讲。）';
      bub.appendChild(tb);
    }
    aiScroll();
    return full;
  }

  /* 线上通道的流式调用：平台模型，免密钥 */
  async function aiCloudStream(messages, ctxText, bub) {
    var c = await aiCloudInit();
    var models = [];
    try { models = await c.llm.models.list(); } catch (e) { models = []; }
    var pick = null;
    for (var i = 0; i < models.length; i++) {
      if (models[i] && models[i].disabled !== true) { pick = models[i]; break; }
    }
    var modelId = pick ? (pick.id || pick.name) : 'auto';

    var AI_RULES = [
      '你的定位是"把知识点讲透"，不是"给个结论就走"。回答要有结构、有展开、有教材之外的延伸。',
      '',
      '【回答结构】默认按这个骨架组织，可按题型裁剪：',
      '**一句话结论**：先用一句话把核心答案说清。',
      '**展开**：用 ①②③ 分点讲机制、前提、为什么，每点一行，必要时每点补一句解释。',
      '**例子**：给一个校园或生活场景（奶茶店、食堂、宿舍、拼车、演唱会门票、拼多多），把抽象概念落下来。',
      '**延伸**：明确标注"延伸"，补充教材没写但有用的东西——现实案例、政策、常见误解、和相邻章节的联系，或"放宽某个假设会怎样"。',
      '',
      '【篇幅】没有字数上限，讲完为止：简单问题别注水，复杂机制可以一直展开，需要就写到两三千字。唯一标准是学生看完真的懂了。',
      '【计算题】必须给：① 用到的公式（写清符号含义）；② 分步代入数字，编号列出；③ 最终答案加粗；④ 一句直觉解释这个数意味着什么。',
      '【格式】前端只认这些标记：**加粗** 做小标题和关键词；①②③ 或 1. 2. 3. 分点；空行分段。禁止用 # 标题、表格、``` 代码块。',
      '【边界】你是完整的 AI，不是教材朗读器。教材是主线（术语、符号、章节坐标跟它对），但学生问到教材外的内容，照常回答，别拿"教材没讲"搪塞；超出教材的部分放进【延伸】并说明是延伸即可。',
      '【纠偏】如果问题里含错误理解，第一句先点破，再解释为什么错。',
      '【语气】讲得清楚、愿意多讲两句的学长。不说"很高兴为您解答"，不复述问题，不闲聊堆字。'
    ].join('\n');

    var sys = '你是「微观经济学互动学习站」里的 AI 学习老师，名字叫「weepseek」。' +
      '学生正在自学马工程《西方经济学》微观部分（导论 + 第1–5章）。\n\n' + AI_RULES +
      (ctxText ? ('\n\n【学生当前正在看的章节】\n' + ctxText) : '');

    var msgs = [{ role: 'system', content: sys }].concat(messages);
    var full = '';
    for await (var chunk of c.llm.chat.completions.create({
      model: modelId,
      messages: msgs,
      stream: true,
      temperature: 0.65
      /* 不设 max_tokens，交给平台默认策略，避免把长回答截断 */
    })) {
      var ch0 = chunk && chunk.choices && chunk.choices[0];
      var d = ch0 && ch0.delta ? ch0.delta.content : '';
      if (d) { full += d; bub.innerHTML = aiFmt(full) + '<span class="cur"></span>'; aiScroll(); }
    }
    bub.innerHTML = aiFmt(full);
    aiScroll();
    return full;
  }

  async function aiAsk(text) {
    text = (text || '').trim();
    if (!text || aiBusy) return;
    if (aiMode === 'off' || aiMode === 'checking') await aiRefreshStatus();

    if (aiMode === 'off') {
      aiErr('没连上 AI 服务。桌面版：用桌面快捷方式打开会自动启动本地代理；也可以双击 MicroEconApp\\run_ai_proxy.vbs 手动启动。线上版：需要用发布后的链接打开。');
      return;
    }
    if (!aiHasKey) {
      if (aiMode === 'cloud') {
        aiErr('线上版要登录才能提问。点上面的「使用 WorkBuddy 登录」，登录后再问。');
        aiCloudPanel();
      } else {
        aiErr('还差一步：把 DeepSeek 的 Key 粘进上面的输入框点「保存」就行。');
        aiShowSetup();
      }
      return;
    }

    aiInput.value = ''; aiAutoGrow();
    aiBusy = true; if (aiSend) aiSend.disabled = true;
    aiBubble('user').innerHTML = aiFmt(text);

    var ctx = aiContext();
    aiCtxBar.textContent = aiCtxLabel(ctx);
    aiCtxBar.classList.toggle('show', !!ctx);

    aiHist.push({ role: 'user', content: text });
    if (aiHist.length > 16) aiHist = aiHist.slice(-16);

    var bub = aiBubble('a');
    bub.innerHTML = '<span class="cur"></span>';
    try {
      var payload = aiHist.slice();
      var out = (aiMode === 'cloud')
        ? await aiCloudStream(payload, aiCtxText(ctx), bub)
        : await aiStream(payload, aiCtxText(ctx), bub);
      if (out) { aiHist.push({ role: 'assistant', content: out }); if (aiHist.length > 16) aiHist = aiHist.slice(-16); }
      else { bub.innerHTML = '(这次没返回内容，再问一遍试试)'; aiHist.pop(); }
    } catch (e) {
      if (bub.parentNode) bub.parentNode.removeChild(bub);
      aiErr(e && e.message ? e.message : '请求出错');
      aiHist.pop();
    } finally {
      aiBusy = false; if (aiSend) aiSend.disabled = false;
      if (aiInput) aiInput.focus();
    }
  }

  if (aiModels) {
    aiModels.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== aiModels && !(t.className && String(t.className).indexOf('ai-mbtn') >= 0)) t = t.parentNode;
      if (!t || t === aiModels) return;
      aiSetModel(t.getAttribute('data-m'));
    });
    aiPaintModel();
  }
  if (aiBall) aiBall.addEventListener('click', aiOpen);
  if (aiMask) aiMask.addEventListener('click', aiClose);
  var aiCloseBtn = $('#ai_close');
  if (aiCloseBtn) aiCloseBtn.addEventListener('click', aiClose);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aiPanel && aiPanel.classList.contains('show')) aiClose();
  });
  if (aiForm) {
    aiForm.addEventListener('submit', function (e) {
      e.preventDefault();
      aiAsk(aiInput ? aiInput.value : '');
    });
  }
  if (aiInput) {
    aiInput.addEventListener('input', aiAutoGrow);
    aiInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); aiAsk(aiInput.value); }
    });
  }
  $$('#ai_qk button').forEach(function (b) {
    b.addEventListener('click', function () { aiAsk(b.getAttribute('data-q')); });
  });

  /* 页面开好先静默探一次；若是线上登录跳回来，先收尾再探 */
  if (aiCloudHost) {
    aiHandleCloudCallback().then(function (done) { if (done) aiRefreshStatus(); });
  }
  setTimeout(aiRefreshStatus, 900);

  /* 小工具：答题卡按钮状态 */
  window.addEventListener('scroll', function () {
    if (document.activeElement === input) return;
  }, { passive: true });
})();
