/* 巨擘纪 — 页面逻辑（无依赖，数据来自 assets/data.js） */
(function () {
  "use strict";
  var D = window.JUBO;
  if (!D) { document.getElementById("app").textContent = "数据文件 assets/data.js 未加载。"; return; }
  var META = D.meta, PATTERNS = D.patterns, COS = D.companies;
  var BY = {}; COS.forEach(function (c) { BY[c.id] = c; });
  var PAT = {}; PATTERNS.forEach(function (p) { PAT[p.id] = p; });
  var NOW = 2026.92;
  var REPO = "https://github.com/wanglu2016/jubo-ji";
  var SHORT = { alphabet: "谷歌", berkshire: "伯克希尔", samsung: "三星", micron: "美光", exxon: "埃克森美孚", cocacola: "可口可乐", jnj: "强生", tsmc: "台积电" };
  var app = document.getElementById("app");
  var tip = document.getElementById("tip");

  /* ---------- 工具 ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function short(c) { return SHORT[c.id] || c.name.replace(/（.*?）/g, ""); }
  function fmtUSD(bn) {
    if (bn == null) return "—";
    var a = Math.abs(bn);
    if (a >= 1000) return (bn / 1000).toFixed(2) + " 万亿美元";
    var yi = bn * 10;
    if (Math.abs(yi) >= 100) return Math.round(yi).toLocaleString("zh-CN") + " 亿美元";
    if (Math.abs(yi) >= 10) return Math.round(yi) + " 亿美元";
    return yi.toFixed(1) + " 亿美元";
  }
  function fmtYi(bn) { // 只要数字（亿美元）
    if (bn == null) return "—";
    var yi = bn * 10;
    return Math.abs(yi) >= 100 ? Math.round(yi).toLocaleString("zh-CN") : (Math.abs(yi) >= 10 ? String(Math.round(yi)) : yi.toFixed(1));
  }
  function pct(v) { return v == null ? "—" : (v > 0 ? "" : "") + v.toFixed(1) + "%"; }
  function secIndex(s) { return META.sectors.indexOf(s) + 1; }
  function secColor(s) { return "var(--sec-" + secIndex(s) + ")"; }
  function ramp(score) { return "var(--s" + Math.max(1, Math.min(5, score)) + ")"; }
  function seriesColor(i) { return "var(--sec-" + ((i % 8) + 1) + ")"; }
  function svgEl(tag, attrs, inner) {
    var s = "<" + tag;
    for (var k in attrs) if (attrs[k] != null) s += " " + k + '="' + esc(attrs[k]) + '"';
    return s + ">" + (inner || "") + "</" + tag + ">";
  }
  function setTitle(t) { document.title = t ? t + "｜巨擘纪" : "巨擘纪｜全球三十强的商业模式、护城河与变迁"; }
  function eraTo(e) { return e.to == null ? "至今" : e.to; }

  /* ---------- 提示框 ---------- */
  function showTip(evt, html) {
    tip.innerHTML = html; tip.hidden = false;
    var pt = evt.touches ? evt.touches[0] : evt;
    var x = pt.clientX, y = pt.clientY;
    if (x == null) { var r = evt.target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, x + 14));
    var top = y - h - 12; if (top < 8) top = y + 18;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hideTip() { tip.hidden = true; }
  function bindTips(root) {
    root.querySelectorAll("[data-tip]").forEach(function (el) {
      var h = el.getAttribute("data-tip");
      el.addEventListener("mousemove", function (e) { showTip(e, h); });
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", function (e) { showTip(e, h); });
      el.addEventListener("blur", hideTip);
      el.addEventListener("touchstart", function (e) { showTip(e, h); }, { passive: true });
    });
  }
  document.addEventListener("scroll", hideTip, { passive: true });

  /* ---------- 地层图：三十家公司的商业模式时间轴 ---------- */
  function strataSVG(list, width) {
    var W = Math.max(width, 330);
    var mobile = W < 700;
    var labelW = mobile ? 84 : 120, right = 14, top = 26;
    var rowH = mobile ? 17 : 20, barH = rowH - 6;
    var plotW = W - labelW - right;
    var Y0 = 1790, BRK = mobile ? 1975 : 1960, Y1 = 2030, cut = mobile ? 0.1 : 0.17;
    function x(y) {
      return y < BRK ? labelW + (y - Y0) / (BRK - Y0) * plotW * cut
        : labelW + plotW * cut + (y - BRK) / (Y1 - BRK) * plotW * (1 - cut);
    }
    var H = top + list.length * rowH + 6;
    var out = [];
    out.push(svgEl("rect", { x: x(Y0), y: top - 4, width: x(BRK) - x(Y0), height: H - top + 2, class: "compress", rx: 3 }));
    var ticks = mobile ? [1800, 1980, 2000, 2020] : [1800, 1850, 1900, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
    var ax = [];
    ticks.forEach(function (t) {
      var tx = x(t);
      ax.push(svgEl("line", { x1: tx, x2: tx, y1: top - 4, y2: H - 2 }));
      ax.push(svgEl("text", { x: tx, y: 12, "text-anchor": "middle" }, String(t)));
    });
    out.push(svgEl("g", { class: "axis" }, ax.join("")));
    list.forEach(function (c, i) {
      var y = top + i * rowH;
      out.push(svgEl("circle", { cx: 5, cy: y + barH / 2, r: 3.5, fill: secColor(c.sector) }));
      out.push(svgEl("text", { x: 14, y: y + barH / 2 + 4, class: "row-label", "data-go": c.id, style: mobile ? "font-size:11px" : null }, esc(short(c))));
      c.eras.forEach(function (e, j) {
        var x1 = x(e.from), x2 = x(e.to == null ? NOW : e.to + 1);
        var gap = j < c.eras.length - 1 ? 2 : 0;
        var w = Math.max(2, x2 - x1 - gap);
        var tipHtml = esc(c.name) + "　" + e.from + "–" + eraTo(e) + "<b>" + esc(e.title) + "</b><span class=\"muted\">护城河 " + e.moat_score + "/5　" + esc(e.engine) + "</span>";
        out.push(svgEl("rect", {
          x: x1.toFixed(1), y: y, width: w.toFixed(1), height: barH, rx: 2,
          fill: ramp(e.moat_score), class: "band", tabindex: "0", role: "link",
          "aria-label": c.name + " " + e.from + "–" + eraTo(e) + " " + e.title,
          "data-tip": tipHtml, "data-go": c.id
        }));
      });
    });
    var nx = x(NOW);
    out.push(svgEl("g", { class: "now" }, svgEl("line", { x1: nx, x2: nx, y1: top - 8, y2: H - 2 }) + svgEl("text", { x: nx, y: 22, "text-anchor": "end", dx: -4 }, "今天")));
    return svgEl("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "三十家公司各阶段商业模式的时间轴，颜色越深代表护城河越强" }, out.join(""));
  }
  function wireGo(root) {
    root.querySelectorAll("[data-go]").forEach(function (el) {
      el.addEventListener("click", function () { location.hash = "#/c/" + el.getAttribute("data-go"); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter") location.hash = "#/c/" + el.getAttribute("data-go"); });
    });
  }
  function rampLegend() {
    var s = '<span class="legend" aria-label="护城河强度图例">护城河弱';
    for (var i = 1; i <= 5; i++) s += '<span class="sw" style="background:' + ramp(i) + '"></span>';
    return s + "强</span>";
  }

  /* ---------- 首页 ---------- */
  var home = { order: "rank", sector: null, key: "rank", dir: 1 };
  function sortedForStrata() {
    var list = COS.filter(function (c) { return !home.sector || c.sector === home.sector; });
    if (home.order === "founded") list.sort(function (a, b) { return a.founded - b.founded || a.rank - b.rank; });
    else if (home.order === "sector") list.sort(function (a, b) { return secIndex(a.sector) - secIndex(b.sector) || a.rank - b.rank; });
    else list.sort(function (a, b) { return a.rank - b.rank; });
    return list;
  }
  function renderHome() {
    setTitle("");
    var total = COS.reduce(function (s, c) { return s + c.mcap; }, 0);
    var oldest = COS.reduce(function (a, c) { return c.founded < a.founded ? c : a; });
    var youngest = COS.reduce(function (a, c) { return c.founded > a.founded ? c : a; });
    var html = '<div class="wrap">' +
      '<section class="hero">' +
      '<div class="hero-title"><h1>巨擘纪</h1><p>全球三十强的商业模式、护城河与变迁</p></div>' +
      '<div class="hero-body">' +
      "<h2>三十家公司，最老的创立于 " + oldest.founded + " 年，最年轻的只有 " + (2026 - youngest.founded) + " 岁。它们都换过不止一次赚钱的方式。</h2>" +
      '<p class="lede">每一行是一家公司，每一段色块是它的一种商业模式，颜色越深代表当时的护城河越强。点击色块或公司名，查看它的过去、现在和未来的几种可能。三十家合计市值约 ' + (total / 1000).toFixed(1) + " 万亿美元（截至 " + esc(META.snapshot_label) + "）。</p>" +
      '<div class="toolbar"><span class="seg" role="group" aria-label="排序方式">' +
      '<button data-order="rank">按市值</button><button data-order="founded">按创立年份</button><button data-order="sector">按行业</button>' +
      "</span>" + rampLegend() + "</div>" +
      '<div class="strata-box strata" id="strata"></div>' +
      '<p class="note">1960 年以前的时间轴已压缩显示（浅灰底）。</p>' +
      "</div></section>" +
      '<section class="section" id="list"><div class="section-head"><h2>三十强一览</h2><p>点击表头排序，点击任一行进入公司页面。</p></div>' +
      '<div class="chips" id="chips"></div>' +
      '<div class="table-box"><table class="grid" id="tbl"></table></div>' +
      '<p class="note">市值为上市公司 ' + esc(META.snapshot_label) + ' 的市值；斜纹条表示未上市公司的估算值。「最新营收」取最近一个完整财年，Anthropic 为 2026 年上半年。</p></section>' +
      '<section class="section"><div class="section-head"><h2>二十多年前的巨头去哪了</h2><p>回看历史，是预测未来最便宜的方法。</p></div>' + historyHTML() + "</section>" +
      '<section class="section"><div class="section-head"><h2>从三十家公司里看到的规律</h2><p>商业模式的变迁并不随机，下面这些路径反复出现。</p></div>' + patternTeaser() + "</section>" +
      "</div>";
    app.innerHTML = html;
    app.querySelectorAll("[data-order]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-order") === home.order));
      b.addEventListener("click", function () { home.order = b.getAttribute("data-order"); app.querySelectorAll("[data-order]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); drawStrata(); });
    });
    drawChips(); drawStrata(); drawTable();
  }
  function drawStrata() {
    var box = document.getElementById("strata"); if (!box) return;
    box.innerHTML = strataSVG(sortedForStrata(), box.clientWidth);
    bindTips(box); wireGo(box);
  }
  function drawChips() {
    var box = document.getElementById("chips");
    var counts = {}; COS.forEach(function (c) { counts[c.sector] = (counts[c.sector] || 0) + 1; });
    var s = '<button class="chip" data-sec="">全部 ' + COS.length + "</button>";
    META.sectors.forEach(function (sec) { s += '<button class="chip" data-sec="' + esc(sec) + '"><i class="dot" style="background:' + secColor(sec) + '"></i>' + esc(sec) + " " + (counts[sec] || 0) + "</button>"; });
    box.innerHTML = s;
    box.querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.getAttribute("data-sec") || null) === home.sector));
      b.addEventListener("click", function () { home.sector = b.getAttribute("data-sec") || null; drawChips(); drawStrata(); drawTable(); });
    });
  }
  var COLS = [
    { k: "rank", t: "排名", v: function (c) { return c.rank; } },
    { k: "name", t: "公司", v: function (c) { return c.name_en; } },
    { k: "sector", t: "行业", v: function (c) { return secIndex(c.sector); }, m: true },
    { k: "mcap", t: "市值 / 估值", v: function (c) { return c.mcap; }, r: true },
    { k: "model", t: "当前模式", v: function (c) { return c.archetype; }, m: true },
    { k: "rev", t: "最新营收", v: function (c) { return c.derived.latest_revenue; }, r: true },
    { k: "margin", t: "净利率", v: function (c) { return c.derived.net_margin == null ? -1e9 : c.derived.net_margin; }, r: true },
    { k: "moat", t: "护城河均分", v: function (c) { return c.derived.moat_avg; }, r: true, m: true }
  ];
  function drawTable() {
    var tbl = document.getElementById("tbl"); if (!tbl) return;
    var col = COLS.filter(function (x) { return x.k === home.key; })[0];
    var list = COS.filter(function (c) { return !home.sector || c.sector === home.sector; });
    list.sort(function (a, b) { var va = col.v(a), vb = col.v(b); return (va > vb ? 1 : va < vb ? -1 : 0) * home.dir; });
    var maxM = Math.max.apply(null, COS.map(function (c) { return c.mcap; }));
    var h = "<thead><tr>" + COLS.map(function (x) {
      var sort = x.k === home.key ? (home.dir > 0 ? "ascending" : "descending") : null;
      return '<th class="' + (x.r ? "r" : "") + (x.m ? " hide-m" : "") + '" scope="col"><button data-k="' + x.k + '"' + (sort ? ' aria-sort="' + sort + '"' : "") + ">" + x.t + "</button></th>";
    }).join("") + "</tr></thead><tbody>";
    list.forEach(function (c) {
      var d = c.derived;
      var w = Math.max(2, c.mcap / maxM * 110);
      h += '<tr data-go="' + c.id + '" tabindex="0">' +
        '<td class="num rank">' + c.rank + "</td>" +
        '<td><a class="co-name" href="#/c/' + c.id + '">' + esc(c.name) + "</a>" + (c.listed ? "" : '<span class="tag-private">未上市</span>') + (c.name.indexOf(c.name_en) < 0 ? '<span class="co-en">' + esc(c.name_en) + "</span>" : "") + "</td>" +
        '<td class="hide-m nw"><span class="dot" style="background:' + secColor(c.sector) + '"></span> ' + esc(c.sector) + "</td>" +
        '<td class="r"><span class="bar-cell"><span class="num nw" style="flex:1;text-align:right">' + fmtUSD(c.mcap) + '</span><span class="bar' + (c.listed ? "" : " est") + '" style="width:' + w.toFixed(0) + 'px"></span></span></td>' +
        "<td class=\"hide-m\">" + esc(c.archetype) + "</td>" +
        '<td class="r num nw">' + fmtUSD(d.latest_revenue) + '<span class="co-en">' + esc(d.latest_label) + "</span></td>" +
        '<td class="r num">' + pct(d.net_margin) + "</td>" +
        '<td class="r num hide-m">' + d.moat_avg.toFixed(1) + "</td></tr>";
    });
    tbl.innerHTML = h + "</tbody>";
    tbl.querySelectorAll("th button").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-k");
        if (home.key === k) home.dir = -home.dir; else { home.key = k; home.dir = (k === "rank" || k === "name" || k === "sector" || k === "model") ? 1 : -1; }
        drawTable();
      });
    });
    tbl.querySelectorAll("tr[data-go]").forEach(function (tr) {
      tr.addEventListener("click", function (e) { if (e.target.tagName !== "A") location.hash = "#/c/" + tr.getAttribute("data-go"); });
      tr.addEventListener("keydown", function (e) { if (e.key === "Enter") location.hash = "#/c/" + tr.getAttribute("data-go"); });
    });
  }
  function historyHTML() {
    var s = '<div class="history">';
    META.history.forEach(function (h) {
      var inN = h.items.filter(function (i) { return i.status === "in"; }).length;
      var mN = h.items.filter(function (i) { return i.status === "merged"; }).length;
      s += "<div><h3>" + esc(h.label) + '的前 ' + h.items.length + ' 名</h3><p class="src">' + esc(h.source) + "</p><ol>";
      h.items.forEach(function (i) {
        s += '<li class="' + i.status + '"><span class="nm">' + esc(i.name) + (i.mcap ? '<span class="co-en">当时约 ' + fmtUSD(i.mcap) + "</span>" : "") + '</span><span class="st">' + esc(i.today) + "</span></li>";
      });
      s += '</ol><p class="summary">' + inN + " 家今天仍在前 30" + (mN ? "，" + mN + " 家因同类合并被归入其他公司" : "") + "。</p></div>";
    });
    return s + '</div><p class="note">二十多年里，前十名中的能源、电信与综合企业大多退场，平台与半导体公司上位。仍然留下的公司里，微软、苹果、沃尔玛都至少换过一次主要的利润引擎。</p>';
  }
  function patternTeaser() {
    var s = '<div class="pattern-links">';
    PATTERNS.forEach(function (p) { s += '<a href="#/patterns/' + p.id + '">' + esc(p.name) + "（" + p.companies.length + "）</a>"; });
    return s + '</div><p class="note"><a href="#/patterns">查看全部规律与护城河矩阵</a>　<a href="#/method">如何用这些规律推演未来</a></p>';
  }

  /* ---------- 公司页 ---------- */
  function renderCompany(c) {
    setTitle(c.name);
    var i = COS.indexOf(c), prev = COS[i - 1], next = COS[i + 1];
    var h = '<div class="wrap">';
    h += '<header class="co-head"><div><div class="crumbs"><a href="#/">三十强</a>　/　' + esc(c.sector) + "</div>" +
      "<h1>" + esc(c.name) + (c.name.indexOf(c.name_en) < 0 ? "<small>" + esc(c.name_en) + "</small>" : "") + "</h1>" +
      '<p class="tagline">' + esc(c.tagline) + "</p></div>" +
      '<div class="co-rank"><b class="num">' + c.rank + "</b><span>按市值 / 估值排名</span></div></header>";
    h += '<dl class="facts">' +
      fact(c.listed ? "市值" : "估值（粗估）", fmtUSD(c.mcap)) + fact("当前模式", c.archetype) + fact("代码", c.ticker) +
      fact("总部", c.hq + "，" + c.country) + fact("创立", c.founded + " 年") + "</dl>";
    h += '<p class="note">' + esc(c.mcap_note) + "。</p>";
    if (c.merged_peers.length) h += '<p class="merged">同类合并：' + esc(c.merged_peers.join("、")) + "与本公司商业模式极其相似，本项目只保留一家。</p>";

    // 变迁
    h += '<section class="section"><div class="section-head"><h2>商业模式的变迁</h2><p>' + c.eras.length + " 个阶段，色块颜色表示当时护城河的强弱。</p></div>";
    h += '<div class="chart-box" id="era-strip"></div><ol class="eras">';
    c.eras.forEach(function (e) {
      h += '<li class="era"><div class="yrs num">' + e.from + "–" + eraTo(e) + "<span>护城河 " + scoreHTML(e.moat_score) + "</span></div><div>" +
        "<h3>" + esc(e.title) + "</h3><dl><dt>怎么赚钱</dt><dd>" + esc(e.model) + "</dd><dt>利润引擎</dt><dd>" + esc(e.engine) + "</dd><dt>护城河</dt><dd>" + esc(e.moat) + "</dd></dl>" +
        (e.events && e.events.length ? '<ul class="events">' + e.events.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        "</div></li>";
    });
    h += "</ol></section>";

    // 现在
    h += '<section class="section"><div class="section-head"><h2>现在</h2></div><div class="prose"><p>' + esc(c.now.summary) + "</p></div>";
    h += '<div class="cols"><div>';
    if (c.now.segments) h += stackHTML(c.now.segments);
    if (c.now.regions) h += stackHTML(c.now.regions);
    if (!c.now.segments && !c.now.regions) h += '<p class="note">该公司未披露可靠的收入结构。</p>';
    h += '</div><div><h4 class="block-title">护城河（1–5 分，箭头为近年趋势）</h4><ul class="moats">';
    c.now.moats.forEach(function (m) {
      h += '<li><span><span class="lbl">' + esc(m.label) + '</span><span class="typ">' + esc(m.type) + "</span></span>" + scoreHTML(m.score, true) + trendHTML(m.trend) + "</li>";
    });
    h += "</ul></div></div></section>";

    // 盈利
    h += '<section class="section"><div class="section-head"><h2>盈利能力</h2><p>' + esc(basisText(c.fin.basis)) + "</p></div>";
    h += '<div class="cols"><div><div class="chart-legend"><span><i class="sw" style="background:var(--series-rev)"></i>营收</span><span><i class="sw" style="background:var(--series-net)"></i>净利润</span><span>单位：亿美元</span></div><div class="chart-box" id="fin-chart"></div></div>' +
      '<div><h4 class="block-title">净利率</h4><div class="chart-box" id="margin-chart"></div></div></div>';
    if (c.fin.note) h += '<p class="note">' + esc(c.fin.note) + "</p>";
    h += '<p><button class="linkbtn" id="toggle-table" aria-expanded="false">查看数据表</button></p><div id="fin-table" hidden>' + finTable(c) + "</div></section>";

    // 未来
    var f = c.future;
    h += '<section class="section"><div class="section-head"><h2>未来</h2><p>三种情景，以及判断哪一种正在发生的指标。</p></div>' +
      '<p class="thesis">' + esc(f.thesis) + "</p>" +
      '<div class="scen"><div><h3>乐观情景</h3><p>' + esc(f.bull) + "</p></div><div><h3>基准情景</h3><p>" + esc(f.base) + "</p></div><div><h3>悲观情景</h3><p>" + esc(f.bear) + "</p></div></div>" +
      '<h4 class="block-title" style="margin-top:24px">值得跟踪的指标</h4><ul class="watch">' + f.watch.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" +
      '<div class="next-model"><b>可能的下一种商业模式</b>' + esc(f.next_model) + "</div>" +
      '<h4 class="block-title" style="margin-top:24px">它身上体现的规律</h4><div class="pattern-links">' +
      c.patterns.map(function (p) { return PAT[p] ? '<a href="#/patterns/' + p + '">' + esc(PAT[p].name) + "</a>" : ""; }).join("") + "</div></section>";

    h += '<section class="section"><h2 style="font-size:18px">资料来源</h2><ul class="sources">' + c.sources.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<p class="note">发现错误？欢迎在 <a href="' + REPO + "/blob/main/data/companies/" + c.id + '.json">GitHub 上修改这家公司的数据</a>。</p></section>';

    h += '<nav class="pager" aria-label="上一家与下一家">' +
      (prev ? '<a href="#/c/' + prev.id + '"><small>上一家　第 ' + prev.rank + " 名</small>" + esc(prev.name) + "</a>" : "<span></span>") +
      (next ? '<a class="nx" href="#/c/' + next.id + '"><small>下一家　第 ' + next.rank + " 名</small>" + esc(next.name) + "</a>" : "") + "</nav>";
    h += "</div>";
    app.innerHTML = h;
    drawEraStrip(c); drawFin(c); drawMargin(c);
    var tg = document.getElementById("toggle-table"), tb = document.getElementById("fin-table");
    tg.addEventListener("click", function () { tb.hidden = !tb.hidden; tg.setAttribute("aria-expanded", String(!tb.hidden)); tg.textContent = tb.hidden ? "查看数据表" : "收起数据表"; });
    bindTips(app);
  }
  function basisText(b) { return b.replace(/[；，]\s*十亿美元/g, "").replace(/，十亿美元/g, ""); }
  function fact(k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; }
  function scoreHTML(n, labelled) {
    var s = '<span class="score" role="img" aria-label="' + n + ' 分（满分 5）">';
    for (var i = 1; i <= 5; i++) s += '<i style="' + (i <= n ? "background:" + ramp(n) : "") + '"></i>';
    return s + "</span>" + (labelled ? "" : "");
  }
  function trendHTML(t) {
    var m = { up: ["▲", "变宽"], down: ["▼", "变窄"], flat: ["■", "持平"] }[t];
    return '<span class="trend ' + t + '">' + m[0] + " " + m[1] + "</span>";
  }
  function stackHTML(seg) {
    var bar = "", keys = "";
    seg.items.forEach(function (it, i) {
      var col = seriesColor(i);
      bar += '<span style="width:' + it[1] + "%;background:" + col + '" data-tip="' + esc(esc(it[0]) + "<b>" + it[1] + "%</b>") + '" tabindex="0" aria-label="' + esc(it[0] + " " + it[1] + "%") + '"></span>';
      keys += '<span><i class="dot" style="background:' + col + '"></i> ' + esc(it[0]) + "<b class=\"num\">" + it[1] + "%</b></span>";
    });
    return '<div class="stack"><h4>' + esc(seg.label) + '</h4><div class="bar">' + bar + '</div><div class="keys">' + keys + "</div></div>";
  }
  function finPoints(c) {
    var f = c.fin, pts = f.years.map(function (y, i) { return { label: String(y), rev: f.revenue[i], net: f.net[i] }; });
    if (f.latest) pts.push({ label: f.latest.label, rev: f.latest.revenue, net: f.latest.net, latest: true });
    return pts;
  }
  function finTable(c) {
    var s = '<table class="data-table"><thead><tr><th>年份</th><th>营收（亿美元）</th><th>净利润（亿美元）</th><th>净利率</th></tr></thead><tbody>';
    finPoints(c).forEach(function (p) {
      var m = (p.rev && p.net != null) ? (p.net / p.rev * 100) : null;
      s += "<tr><td>" + esc(p.label) + '</td><td class="num">' + fmtYi(p.rev) + '</td><td class="num">' + fmtYi(p.net) + '</td><td class="num">' + pct(m) + "</td></tr>";
    });
    return s + "</tbody></table>";
  }
  function niceTicks(min, max, n) {
    var span = max - min || 1, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    var err = span / n / step; if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var t = [], v = Math.floor(min / step) * step;
    for (; v <= max + step * 0.5; v += step) t.push(Math.round(v * 1e6) / 1e6);
    return t;
  }
  function barPath(x, y0, y1, w, r) { // 只把远离基线的一端做圆角
    var up = y1 < y0, h = Math.abs(y1 - y0); r = Math.min(r, h, w / 2);
    if (h < 0.5) return "";
    if (up) return "M" + x + "," + y0 + "V" + (y1 + r) + "Q" + x + "," + y1 + " " + (x + r) + "," + y1 + "H" + (x + w - r) + "Q" + (x + w) + "," + y1 + " " + (x + w) + "," + (y1 + r) + "V" + y0 + "Z";
    return "M" + x + "," + y0 + "V" + (y1 - r) + "Q" + x + "," + y1 + " " + (x + r) + "," + y1 + "H" + (x + w - r) + "Q" + (x + w) + "," + y1 + " " + (x + w) + "," + (y1 - r) + "V" + y0 + "Z";
  }
  function drawFin(c) {
    var box = document.getElementById("fin-chart"), pts = finPoints(c);
    var W = 560, H = 270, L = 52, R = 8, T = 18, B = 30, pw = W - L - R, ph = H - T - B;
    var vals = []; pts.forEach(function (p) { if (p.rev != null) vals.push(p.rev); if (p.net != null) vals.push(p.net); });
    var vmax = Math.max.apply(null, vals.concat([0])), vmin = Math.min.apply(null, vals.concat([0]));
    var ticks = niceTicks(vmin, vmax, 4); vmin = Math.min(vmin, ticks[0]); vmax = Math.max(vmax, ticks[ticks.length - 1]);
    function y(v) { return T + (vmax - v) / (vmax - vmin) * ph; }
    var gw = pw / pts.length, bw = Math.min(30, gw * 0.3), s = [];
    var g = []; ticks.forEach(function (t) { g.push(svgEl("line", { x1: L, x2: W - R, y1: y(t), y2: y(t) })); });
    s.push(svgEl("g", { class: "grid" }, g.join("")));
    var a = []; ticks.forEach(function (t) { a.push(svgEl("text", { x: L - 6, y: y(t) + 4, "text-anchor": "end" }, (t * 10).toLocaleString("zh-CN"))); });
    pts.forEach(function (p, i) { a.push(svgEl("text", { x: L + gw * i + gw / 2, y: H - 10, "text-anchor": "middle" }, p.label)); });
    s.push(svgEl("g", { class: "axis" }, a.join("")));
    pts.forEach(function (p, i) {
      var cx = L + gw * i + gw / 2;
      if (p.rev != null) s.push(svgEl("path", { d: barPath(cx - bw - 1, y(0), y(p.rev), bw, 4), fill: "var(--series-rev)" }));
      if (p.net != null) s.push(svgEl("path", { d: barPath(cx + 1, y(0), y(p.net), bw, 4), fill: p.net < 0 ? "var(--neg)" : "var(--series-net)" }));
      var m = (p.rev && p.net != null) ? pct(p.net / p.rev * 100) : "—";
      var th = esc(p.label) + (p.latest ? "（最新）" : "") + "<b>营收 " + fmtUSD(p.rev) + "</b>净利润 " + fmtUSD(p.net) + "<br>净利率 " + m;
      s.push(svgEl("rect", { x: L + gw * i, y: T, width: gw, height: ph, fill: "transparent", "data-tip": th, tabindex: "0", "aria-label": p.label + " 营收 " + fmtUSD(p.rev) + " 净利润 " + fmtUSD(p.net) }));
    });
    var last = pts[pts.length - 1];
    if (last.rev != null) s.push(svgEl("text", { class: "lbl", x: L + gw * (pts.length - 0.5) - bw / 2 - 1, y: y(last.rev) - 5, "text-anchor": "middle" }, fmtYi(last.rev)));
    if (last.net != null) s.push(svgEl("text", { class: "lbl", x: L + gw * (pts.length - 0.5) + bw / 2 + 1, y: last.net >= 0 ? y(last.net) - 5 : y(last.net) + 13, "text-anchor": "middle" }, fmtYi(last.net)));
    s.push(svgEl("line", { class: "zero", x1: L, x2: W - R, y1: y(0), y2: y(0) }));
    box.innerHTML = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": c.name + " 营收与净利润" }, s.join(""));
  }
  function drawMargin(c) {
    var box = document.getElementById("margin-chart"), pts = finPoints(c).map(function (p) {
      return { label: p.label, m: (p.rev && p.net != null) ? p.net / p.rev * 100 : null };
    });
    var shown = pts.filter(function (p) { return p.m != null && Math.abs(p.m) <= 100; });
    var hiddenN = pts.filter(function (p) { return p.m != null && Math.abs(p.m) > 100; }).length;
    if (shown.length < 2) {
      box.innerHTML = '<p class="note">' + (hiddenN ? "亏损远超营收，净利率没有比较意义；请看左侧的营收与亏损绝对值。" : "可比年份不足，暂不绘制。") + "</p>";
      return;
    }
    var W = 560, H = 270, L = 44, R = 30, T = 18, B = 30, pw = W - L - R, ph = H - T - B;
    var vals = shown.map(function (p) { return p.m; });
    var ticks = niceTicks(Math.min(0, Math.min.apply(null, vals)), Math.max(10, Math.max.apply(null, vals)), 4);
    var vmin = ticks[0], vmax = ticks[ticks.length - 1];
    function y(v) { return T + (vmax - v) / (vmax - vmin) * ph; }
    var gw = pw / pts.length;
    function x(i) { return L + gw * i + gw / 2; }
    var s = [], g = [], a = [];
    ticks.forEach(function (t) { g.push(svgEl("line", { x1: L, x2: W - R, y1: y(t), y2: y(t) })); a.push(svgEl("text", { x: L - 6, y: y(t) + 4, "text-anchor": "end" }, t + "%")); });
    pts.forEach(function (p, i) { a.push(svgEl("text", { x: x(i), y: H - 10, "text-anchor": "middle" }, p.label)); });
    s.push(svgEl("g", { class: "grid" }, g.join(""))); s.push(svgEl("g", { class: "axis" }, a.join("")));
    s.push(svgEl("line", { class: "zero", x1: L, x2: W - R, y1: y(0), y2: y(0) }));
    var d = "", started = false;
    pts.forEach(function (p, i) {
      if (p.m == null || Math.abs(p.m) > 100) { started = false; return; }
      d += (started ? "L" : "M") + x(i).toFixed(1) + "," + y(p.m).toFixed(1); started = true;
    });
    s.push(svgEl("path", { d: d, fill: "none", stroke: "var(--accent)", "stroke-width": 2, "stroke-linejoin": "round" }));
    pts.forEach(function (p, i) {
      if (p.m == null || Math.abs(p.m) > 100) return;
      s.push(svgEl("circle", { cx: x(i), cy: y(p.m), r: 4.5, fill: "var(--accent)", stroke: "var(--surface)", "stroke-width": 2 }));
      s.push(svgEl("rect", { x: x(i) - gw / 2, y: T, width: gw, height: ph, fill: "transparent", "data-tip": esc(p.label) + "<b>净利率 " + pct(p.m) + "</b>", tabindex: "0", "aria-label": p.label + " 净利率 " + pct(p.m) }));
    });
    var lastShown = null; pts.forEach(function (p, i) { if (p.m != null && Math.abs(p.m) <= 100) lastShown = i; });
    if (lastShown != null) s.push(svgEl("text", { class: "lbl", x: x(lastShown), y: y(pts[lastShown].m) - 10, "text-anchor": "middle" }, pct(pts[lastShown].m)));
    box.innerHTML = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": c.name + " 净利率" }, s.join("")) +
      (hiddenN ? '<p class="note">有 ' + hiddenN + " 个年份亏损超过营收，未在图中画出。</p>" : "");
  }
  function drawEraStrip(c) {
    var box = document.getElementById("era-strip"), n = c.eras.length;
    var W = 1000, H = 64, gap = 3, w = (W - gap * (n - 1)) / n, s = [];
    c.eras.forEach(function (e, i) {
      var x = i * (w + gap), dark = e.moat_score >= 4;
      s.push(svgEl("rect", { x: x, y: 0, width: w, height: 40, rx: 4, fill: ramp(e.moat_score), "data-tip": e.from + "–" + eraTo(e) + "<b>" + esc(e.title) + "</b>护城河 " + e.moat_score + "/5", tabindex: "0", "aria-label": e.from + "–" + eraTo(e) + " " + e.title }));
      s.push(svgEl("text", { x: x + 10, y: 25, style: "font-size:15px;fill:" + (dark ? "var(--surface)" : "var(--ink)") + ";pointer-events:none" }, esc(e.title)));
      s.push(svgEl("text", { x: x, y: 58, style: "font-size:12px;fill:var(--ink-3)" }, String(e.from)));
    });
    box.innerHTML = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "各阶段商业模式（等宽排列，不代表时长）", preserveAspectRatio: "none", style: "height:64px" }, s.join("")) +
      '<p class="note">各阶段等宽排列，便于阅读；真实时长见首页时间轴。</p>';
  }

  /* ---------- 规律页 ---------- */
  function renderPatterns(focus) {
    setTitle("规律");
    var types = META.moat_types;
    var strong = types.map(function (t) {
      return { t: t, n: COS.filter(function (c) { return c.now.moats.some(function (m) { return m.type === t && m.score >= 4; }); }).length };
    }).sort(function (a, b) { return b.n - a.n; });
    var h = '<div class="wrap"><section class="section"><div class="section-head"><h2>商业模式变迁的规律</h2></div>' +
      '<div class="prose"><p>把三十家公司放在一起看，同样的路径反复出现：产品长成平台、一次性销售变成订阅、自用能力变成对外出售的基础设施……认出一家公司正走在哪条路径上，就能大致判断它下一步会怎么变。</p></div>' +
      '<div class="pattern-links">' + PATTERNS.map(function (p) { return '<a href="#/patterns/' + p.id + '">' + esc(p.name) + "</a>"; }).join("") + "</div></section>";
    h += '<section class="section"><div class="section-head"><h2>护城河矩阵</h2><p>每格为该类护城河的最高分（1–5），空格表示不是这家公司的主要护城河。</p></div>' +
      '<p class="note" style="margin:0 0 10px">评分 4 分及以上最常见的护城河：' + strong.slice(0, 4).map(function (x) { return esc(x.t) + "（" + x.n + " 家）"; }).join("、") + "。</p>" +
      '<div class="toolbar">' + rampLegend() + '</div><div class="heat-box">' + heatHTML() + "</div></section>";
    h += '<section class="section"><ol class="patterns">';
    PATTERNS.forEach(function (p) {
      h += '<li class="pattern" id="p-' + p.id + '"><div><h3>' + esc(p.name) + '</h3><p class="short">' + esc(p.short) + "</p></div>" +
        '<div class="body"><p>' + esc(p.mechanism) + '</p><h4 class="block-title">早期信号</h4><ul>' + p.signals.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        '<p class="lesson">' + esc(p.lesson) + '</p><div class="cos">' +
        p.companies.map(function (id) { var c = BY[id]; return '<a href="#/c/' + id + '"><i class="dot" style="background:' + secColor(c.sector) + '"></i>' + esc(c.name) + "</a>"; }).join("") +
        "</div></div></li>";
    });
    h += "</ol></section></div>";
    app.innerHTML = h;
    bindTips(app);
    if (focus) { var el = document.getElementById("p-" + focus); if (el) setTimeout(function () { el.scrollIntoView(); }, 0); }
  }
  function heatHTML() {
    var types = META.moat_types;
    var s = '<table class="heat"><thead><tr><th></th>' + types.map(function (t) { return '<th scope="col">' + esc(t) + "</th>"; }).join("") + "</tr></thead><tbody>";
    COS.forEach(function (c) {
      s += '<tr><th class="co" scope="row"><a href="#/c/' + c.id + '">' + esc(short(c)) + "</a></th>";
      types.forEach(function (t) {
        var ms = c.now.moats.filter(function (m) { return m.type === t; });
        if (!ms.length) { s += '<td aria-label="无"></td>'; return; }
        var v = Math.max.apply(null, ms.map(function (m) { return m.score; }));
        var th = esc(c.name) + "　" + esc(t) + "<b>" + v + " 分</b>" + ms.map(function (m) { return esc(m.label); }).join("；");
        s += '<td class="v' + v + '" style="background:' + ramp(v) + '" data-tip="' + esc(th) + '" tabindex="0" aria-label="' + esc(c.name + " " + t + " " + v + " 分") + '">' + v + "</td>";
      });
      s += "</tr>";
    });
    return s + "</tbody></table>";
  }

  /* ---------- 方法页 ---------- */
  function renderMethod() {
    setTitle("方法");
    var h = '<div class="wrap"><section class="section"><div class="section-head"><h2>如何推演一家公司的未来</h2><p>我们不做点位预测，而是用下面六步把问题拆开。</p></div><ol class="steps">';
    META.framework.forEach(function (f) { h += "<li><div><h3>" + esc(f.q) + "</h3><p>" + esc(f.a) + "</p></div></li>"; });
    h += "</ol></section>";
    h += '<section class="section"><h2>口径与方法</h2><ul class="plain">' + META.method.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul></section>";
    h += '<section class="section"><div class="section-head"><h2>同类合并</h2><p>商业模式极其相似的公司只保留一家。</p></div><table class="simple"><thead><tr><th>保留</th><th>合并</th><th class="r">被合并者市值</th><th>理由</th></tr></thead><tbody>';
    META.dedup.forEach(function (d) { h += '<tr><td><a href="#/c/' + d.kept + '">' + esc(BY[d.kept].name) + "</a></td><td>" + esc(d.merged) + '</td><td class="r num">' + fmtUSD(d.mcap) + "</td><td>" + esc(d.reason) + "</td></tr>"; });
    h += '</tbody></table><p class="note">OpenAI 与 Anthropic 同为前沿 AI 实验室，但前者以消费者订阅和广告为主、后者以企业 API 为主，收入结构差异较大，因此两家都保留。</p></section>';
    h += '<section class="section"><div class="section-head"><h2>落选的边界公司</h2><p>去重后排在第 30 名之后，市值与第 30 名相差不大。</p></div><table class="simple"><thead><tr><th>公司</th><th class="r">市值 / 估值</th><th>说明</th></tr></thead><tbody>';
    META.boundary.forEach(function (b) { h += "<tr><td>" + esc(b.name) + '</td><td class="r num">' + fmtUSD(b.mcap) + "</td><td>" + esc(b.note) + "</td></tr>"; });
    h += "</tbody></table></section>";
    h += '<section class="section"><h2>参与改进</h2><div class="prose"><p>所有数据都存放在仓库的 <code>data/companies/</code> 目录里，每家公司一个 JSON 文件。修改后运行 <code>python3 tools/build.py</code>，网站和 Markdown 页面会自动更新。欢迎通过 <a href="' + REPO + '">GitHub</a> 提交更正、补充资料来源，或增加新的历史阶段。</p>' +
      "<p>本项目的护城河评分与未来情景是基于公开信息的分析框架，仅供学习研究，不构成任何投资建议。</p></div></section></div>";
    app.innerHTML = h;
  }

  /* ---------- 路由 ---------- */
  function route() {
    hideTip();
    var parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean);
    var page = "home";
    if (parts[0] === "c" && BY[parts[1]]) { page = "company"; renderCompany(BY[parts[1]]); }
    else if (parts[0] === "patterns") { page = "patterns"; renderPatterns(parts[1]); }
    else if (parts[0] === "method") { page = "method"; renderMethod(); }
    else renderHome();
    document.querySelectorAll(".nav a").forEach(function (a) {
      var p = a.getAttribute("data-page");
      if (p === page || (p === "home" && page === "company")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (!(page === "patterns" && parts[1])) window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(drawStrata, 150); });
  route();
})();
