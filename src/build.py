import json, os, io, re

d = os.path.dirname(os.path.abspath(__file__))
def rd(p):
    return io.open(os.path.join(d, p), encoding='utf-8').read()

css = rd('style.css')
ch0 = rd('ch0.html')
ch1 = rd('ch1.html')
ch2 = rd('ch2.html')
ch3 = rd('ch3.html')
ch4 = rd('ch4.html')
ch5 = rd('ch5.html')
mind = rd('mindmap.html')
figs = rd('figs.js')
mtree = rd('mindtree.js')
app = rd('app.js')

terms = json.load(open(os.path.join(d, 'terms.json'), encoding='utf-8'))
qnew = json.load(open(os.path.join(d, 'qnew.json'), encoding='utf-8'))
ch2bank = json.load(open(os.path.join(d, '../bank_ch2_clean.json'), encoding='utf-8'))
for q in ch2bank:
    q['ch'] = '2'
qadd = json.load(open(os.path.join(d, 'qadd.json'), encoding='utf-8'))
q14 = json.load(open(os.path.join(d, 'q14.json'), encoding='utf-8'))
q0 = json.load(open(os.path.join(d, 'q0.json'), encoding='utf-8'))
q5 = json.load(open(os.path.join(d, 'q5.json'), encoding='utf-8'))
q1 = [x for x in q14 if x['ch'] == '1']
q4 = [x for x in q14 if x['ch'] == '4']
bank = q0 + q1 + ch2bank + qnew + qadd + q4 + q5

def nsec(s):
    return len(re.findall(r'<section class="sec" id="s', s))

nsec_all = nsec(ch0) + nsec(ch1) + nsec(ch2) + nsec(ch3) + nsec(ch4) + nsec(ch5)
nfig = len(re.findall(r'^  FIGS\.[A-Za-z0-9_]+ = \{', figs, re.M))
nterm = {c: sum(1 for t in terms if t['ch'] == c) for c in ('0', '1', '2', '3', '4', '5')}

# ---------- 入场仪式：Welcome 屏 + 选章屏 ----------
nsec_ch = {'0': nsec(ch0), '1': nsec(ch1), '2': nsec(ch2), '3': nsec(ch3), '4': nsec(ch4), '5': nsec(ch5)}
nbank_ch = {c: sum(1 for q in bank if q['ch'] == c) for c in '012345'}

CHAPTERS = [
    ('0', '导论：经济学研究什么', '稀缺 · 机会成本 · 生产可能性边界 · 微观与宏观 · 研究方法'),
    ('1', '需求、供给与均衡价格', '价格怎么定 · 需求规律 · 弹性 · 税收归宿 · 蛛网'),
    ('2', '消费者选择', '人怎么选 · 效用 · 无差异曲线 · 预算约束 · 风险'),
    ('3', '企业的生产和成本', '厂怎么产 · 生产函数 · 边际报酬 · 短期与长期成本'),
    ('4', '完全竞争市场', '价怎么接 · MR＝MC · 停业点 · 长期零利润'),
    ('5', '不完全竞争市场', '垄断 · 价格歧视 · 垄断竞争 · 寡头 · 博弈论'),
]
rows = '\n'.join(
    '        <button class="gp-row" data-ch="%s">\n'
    '          <span class="gp-n">0%s</span>\n'
    '          <span class="gp-t"><b>%s</b><i>%s</i></span>\n'
    '          <span class="gp-m">%d 节<b>·</b>%d 题</span>\n'
    '          <span class="gp-a">&#8594;</span>\n'
    '        </button>' % (c, c, name, kw, nsec_ch[c], nbank_ch[c])
    for c, name, kw in CHAPTERS)

gate = """<div class="gate" id="gate" data-stage="welcome" role="dialog" aria-modal="true" aria-label="欢迎页与章节选择">
  <div class="gate-bg" aria-hidden="true">
    <svg class="gchart" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="gGrid" width="92" height="92" patternUnits="userSpaceOnUse">
          <path d="M92 0H0V92" fill="none" stroke="#141f2b" stroke-width="1"></path>
        </pattern>
        <radialGradient id="gGlow" cx="50%%" cy="48%%" r="46%%">
          <stop offset="0" stop-color="#4e8f88" stop-opacity=".15"></stop>
          <stop offset="1" stop-color="#4e8f88" stop-opacity="0"></stop>
        </radialGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#gGrid)" opacity=".72"></rect>
      <rect width="1440" height="900" fill="url(#gGlow)"></rect>
      <text x="116" y="148" fill="#354a5e" font-size="15" font-family="Georgia,serif">P</text>
      <text x="1296" y="808" fill="#354a5e" font-size="15" font-family="Georgia,serif">Q</text>
      <line class="gl dem" x1="150" y1="150" x2="1290" y2="770"></line>
      <line class="gl sup" x1="150" y1="770" x2="1290" y2="150"></line>
    </svg>
  </div>

  <div class="gate-inner">
    <div class="gw">
      <div class="gw-kicker">Microeconomics &#183; CH.0 &#8212; CH.5</div>
      <h2 class="gw-title">Welcome to<em>Economic World</em></h2>
      <p class="gw-sub">六章 %d 节、%d 张能动手的图。<br>
        稀缺怎么变成价格，人怎么选、厂怎么产、市场怎么收场、不完全竞争怎么定价。</p>
      <div class="gw-cta">
        <button class="gw-btn" id="gwStart"><span>Start Enjoying</span><i>&#8594;</i></button>
      </div>
      <div class="gw-hint">按 <kbd>Enter</kbd> 直接开始 &#183; 进去后点左上角标题可随时换章</div>
    </div>

    <div class="gpick">
      <div class="gp-h"><span>Choose a chapter</span><b>想学哪一章，就点哪一章</b></div>
      <div class="gp-list">
%s
      </div>
      <div class="gp-foot"><button class="gp-all" data-ch="all">不挑章，直接从全站总览看起 &#8594;</button></div>
    </div>
  </div>
  <div class="gate-foot">马工程《西方经济学》&#160;&#183;&#160;导论 + 第 1&#8211;5 章&#160;&#183;&#160;%d 节&#160;&#183;&#160;%d 张交互图&#160;&#183;&#160;%d 道题</div>
</div>
""" % (nsec_all, nfig, rows, nsec_all, nfig, len(bank))

data = "var TERMS = " + json.dumps(terms, ensure_ascii=False, indent=0) + ";\n"
data += "var BANK = " + json.dumps(bank, ensure_ascii=False, indent=0) + ";\n"

hero = """
<header class="hero" id="top">
  <div class="kicker">微观经济学 · 期末复习站 · 含导论</div>
  <h1>稀缺与选择<i class="sep">·</i>需求与供给<i class="sep">·</i>消费者选择<i class="sep">·</i>生产与成本<i class="sep">·</i>完全竞争<i class="sep">·</i>不完全竞争
    <span>导论 + 第 1–5 章 ・ 一套打通「为什么选」「怎么定价」「怎么买」「怎么产」「怎么卖」「怎么定价权」的互动笔记</span>
  </h1>
  <p>不是把课件搬上来，而是把六章的推导链拆成可动手的部分：<b>%d 张能播放、能暂停、能调参数的图</b>，
  <b>每章开头一张本章地图、末尾一张六章关系图</b>，<b>一个贯穿全站的柠檬水摊案例</b>，<b>点击即解释的名词</b>，以及<b>%d 道会告诉你错在哪的题</b>。左侧目录与顶部搜索，随查随跳。</p>
  <div class="meta">
    <span><b>6</b> 章 · %d 节</span>
    <span><b>%d</b> 张交互图</span>
    <span><b>%d</b> 道题</span>
    <span><b>%d</b> 条名词</span>
    <span>教材口径：马工程《西方经济学》</span>
  </div>
</header>
""" % (nfig, len(bank), nsec_all, nfig, len(bank), len(terms))

glossary = """
<section class="sec" id="glossary" data-ch="0" data-title="名词解析">
  <div class="sec-h"><span class="n">GLOSSARY</span><h3>名词解析：点一下，出定义</h3></div>
  <p class="lead">正文里所有<span style="color:#a9cfca;border-bottom:1px dashed #3f6a64">带虚线的词</span>都可以点。这里再把导论与四章的名词集中排一遍，考前扫读用。</p>
  <div style="position:relative;max-width:420px;margin:6px 0 4px">
    <input id="gfilter" class="search" placeholder="筛选名词，如「弹性」「停业」「规模」…" style="padding-left:14px">
  </div>
  <div class="glossary" id="glossaryGrid"></div>
</section>
"""

quiz = """
<section class="sec" id="quiz" data-ch="0" data-title="例题闯关">
  <div class="sec-h"><span class="n">QUIZ</span><h3>例题闯关：你选，我判，当场讲</h3><span class="star">%d 题</span></div>
  <p class="lead">经典例题取自导论与四章课件的随堂练习与教材思考题，易错题专挑概念边界。多选题要全选对才算对；做错自动进错题本。</p>

  <div class="quiz" id="quizBox">
    <div class="qtop">
      <button class="qf on" data-f="all">全部</button>
      <button class="qf" data-f="c0">导论</button>
      <button class="qf" data-f="c1">第 1 章</button>
      <button class="qf" data-f="c2">第 2 章</button>
      <button class="qf" data-f="c3">第 3 章</button>
      <button class="qf" data-f="c4">第 4 章</button>
      <button class="qf" data-f="c5">第 5 章</button>
      <button class="qf" data-f="cls">经典例题</button>
      <button class="qf" data-f="err">易错题</button>
      <button class="qf" data-f="wrong">只练错题</button>
      <div class="qstat">已答 <b id="q_done">0</b>/<b id="q_total">0</b>　正确率 <b id="q_acc">—</b>　错题 <b id="q_wrong">0</b></div>
    </div>
    <div class="qprog" id="q_prog"><i id="q_bar"></i></div>
    <div class="qbody">
      <div class="qmeta"><span class="bd" id="q_src">经典例题</span><span id="q_topic"></span><span id="q_kind"></span><span id="q_idx" style="margin-left:auto"></span></div>
      <div class="qstem" id="q_stem">加载中…</div>
      <div class="opts" id="q_opts"></div>
    </div>
    <div class="qact">
      <button class="btn" id="q_prev">← 上一题</button>
      <button class="btn on" id="q_confirm">确认答案</button>
      <span class="sp"></span>
      <span style="font-size:11.5px;color:var(--tx3)">提示：Alt + ← / → 可切题</span>
      <button class="btn" id="q_next">下一题 →</button>
    </div>
  </div>

  <div class="grid2" style="margin-top:16px">
    <div class="card">
      <h4>三轮刷法</h4>
      <p><b>第一轮（学完当天）</b>：全部做一遍，错的不看解析先自己想 30 秒，再看错项诊断。<br>
      <b>第二轮（次日）</b>：点「只练错题」，把错题本清到 0。清不掉的说明概念没通，不是记性问题。<br>
      <b>第三轮（考前）</b>：只看解析里的诊断与每节末尾的易错清单，一小时过完四章。</p>
    </div>
    <div class="card">
      <h4>错题本</h4>
      <p>右下角的悬浮按钮随时可以打开。做错自动收录，答对同题自动移出；支持「重做」与「标记已掌握」。</p>
      <p class="note">记录存在浏览器本地（localStorage），换设备或清缓存会重置。</p>
      <button class="btn js-wrong" id="openWrong" style="margin-top:6px">打开错题本</button>
    </div>
  </div>
</section>
""" % len(bank)

footer = """
<footer class="end">
  <b>资料来源</b>：《微观经济学导论（学生用）》43 页课件、《第一章 需求、供给和均衡价格（学生用）》、《第二章 消费者选择（学生用）》118 页课件、
  《第三章 企业的生产和成本（学生用）》122 页课件、《第四章 完全竞争市场（正式采用）》课件、《第五章 不完全竞争市场（学生用）》课件；
  概念、公式与数字口径均以马工程《西方经济学》教材为准。<br>
  <b>技术说明</b>：全部图表为手绘 SVG，动画由原生 JS 驱动，无外部依赖；答题与错题记录仅存于本机浏览器。<br>
  <b>怎么用</b>：第 1 章定「价格怎么来」，第 2 章拆「买方」，第 3 章拆「卖方」，第 4 章看「完全竞争怎么收场」，第 5 章看「不完全竞争怎么定价、怎么失真」。
</footer>
"""

html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5">
<meta name="theme-color" content="#0b1017">
<title>微观经济学 导论+第1–5章 · 稀缺 · 供需 · 消费者 · 成本 · 完全竞争 · 不完全竞争</title>
<style>
%s
</style>
</head>
<body data-page-node-id="MMINQSKwLZ247Z9bHGoZzO" class="gate-open">

%s

<aside class="side" id="side">
  <div class="brand">
    <h1>微观经济学 · 学习站</h1>
    <div class="sub">CH.0—CH.5 / 马工程</div>
    <div class="dotline"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div>
  </div>
  <nav class="snav" id="snav"></nav>
  <div class="sfoot">
    <button class="js-wrong">错题本</button>
    <button onclick="document.getElementById('quiz').scrollIntoView({behavior:'smooth'})">去刷题</button>
  </div>
</aside>
<div class="side-mask" id="sideMask"></div>

<div class="top">
  <div class="topin">
    <button class="hb" id="hb" aria-label="目录">☰</button>
    <div class="crumb">微观经济学 · <b>导论 + 第 1–5 章</b></div>
    <div class="searchwrap">
      <span class="sicon">⌕</span>
      <input class="search" id="search" placeholder="搜索知识点、名词、题目…" autocomplete="off">
      <span class="skbd">/</span>
      <div class="sres" id="sres"></div>
    </div>
    <div class="chpill">
      <button data-ch="all" class="on">全部</button>
      <button data-ch="0">导论</button>
      <button data-ch="1">第 1 章</button>
      <button data-ch="2">第 2 章</button>
      <button data-ch="3">第 3 章</button>
      <button data-ch="4">第 4 章</button>
      <button data-ch="5">第 5 章</button>
    </div>
  </div>
</div>

<div class="wrap">
  <div class="main">
    %s
    %s
    %s
    %s
    %s
    %s
    %s
    %s
    %s
  </div>
</div>

<button class="fab" id="fab" aria-label="打开错题本">✎<span class="n" id="fab_n">0</span></button>

<div class="drawer" id="drawer">
  <div class="dh">
    <h4>错题本</h4><span class="n" id="d_count">0 题</span>
    <button class="sheet-x" id="d_close" style="margin-left:auto">✕</button>
  </div>
  <div class="dbody" id="dbody"></div>
</div>
<div class="overlay" id="overlay"></div>

<button class="ai-ball" id="ai_ball" aria-label="问 AI 学习老师" title="问 AI 老师">
  <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
    <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6z" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".85"/>
    <path d="M9.3 9.3a2.75 2.75 0 0 1 5.35.85c0 1.85-2.65 2.2-2.65 3.75" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="12" cy="17.1" r="1.05" fill="currentColor"/>
  </svg>
  <span class="ai-tag" id="ai_tag">AI</span>
</button>

<div class="ai-mask" id="ai_mask"></div>

<aside class="ai-panel" id="ai_panel" role="dialog" aria-modal="true" aria-label="AI 学习老师">
  <header class="ai-h">
    <div class="ai-ava" aria-hidden="true">W</div>
    <div class="ai-ht">
      <b>AI 老师 · weepseek</b>
      <span id="ai_status">正在连接…</span>
    </div>
    <button class="ai-x" id="ai_close" aria-label="收起">&#10005;</button>
  </header>
  <div class="ai-log" id="ai_log">
    <div class="ai-hi">
      <p>我是 weepseek，本站的 AI 学习老师。你正在翻哪一节，我就顺着那一节讲——不用另贴上下文。</p>
      <div class="ai-qk" id="ai_qk">
        <button type="button" data-q="这一节的核心结论是什么？用一句话说清楚。">这节核心是啥</button>
        <button type="button" data-q="当前这一页的图怎么看？把每条曲线、每个交点分别代表什么讲一遍。">这图怎么看</button>
        <button type="button" data-q="举一个校园生活里的例子，帮我理解这一节。">来个生活例子</button>
      </div>
    </div>
  </div>
  <div class="ai-ctxbar" id="ai_ctxbar"></div>
  <div class="ai-models" id="ai_models">
    <span class="ai-ml">模型</span>
    <button type="button" class="ai-mbtn on" data-m="deepseek-chat">Chat<em>快</em></button>
    <button type="button" class="ai-mbtn" data-m="deepseek-reasoner">Reasoner<em>推理深</em></button>
  </div>
  <form class="ai-in" id="ai_form">
    <textarea id="ai_input" rows="1" placeholder="哪里不懂就问，比如：为什么 MR 在扭折点断开了？" aria-label="提问内容"></textarea>
    <button type="submit" id="ai_send" aria-label="发送">
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M4 12l15-7-4.5 7L19 19z" fill="currentColor"/></svg>
    </button>
  </form>
</aside>

<div class="sheet" id="sheet">
  <div class="sheet-in">
    <div class="sheet-h">
      <div class="verdict ok" id="sh_v"></div>
      <button class="sheet-x" id="sh_x">✕</button>
    </div>
    <div class="sheet-sec"><div class="lb">解析</div><div class="tx" id="sh_exp"></div></div>
    <div class="sheet-sec diag"><div class="lb">错项诊断</div><div class="tx" id="sh_diag"></div></div>
    <div class="sheet-sec"><div class="lb">正确答案</div><div class="tx" id="sh_ans"></div></div>
    <div class="sheet-line"></div>
    <div class="sheet-act">
      <button class="btn" id="sh_similar">同类型再来一题</button>
      <button class="btn" id="sh_next">下一题 →</button>
      <button class="btn" id="sh_close">收起</button>
    </div>
  </div>
</div>

<script>
%s
%s
%s
%s
</script>
</body>
</html>
""" % (css, gate, hero, ch0, ch1, ch2, ch3, ch4, ch5, mind, glossary + quiz + footer, data, figs, mtree, app)

out = os.path.join(d, 'index.html')
io.open(out, 'w', encoding='utf-8', newline='\n').write(html)
print('built', out, len(html), 'chars')
print('bank', len(bank), 'terms', len(terms), 'sections', nsec_all, 'figs', nfig)
print('terms by ch', nterm)
