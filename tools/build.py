#!/usr/bin/env python3
"""把 data/ 下的 JSON 合成网站数据（assets/data.js）、每家公司的 Markdown（companies/）、
专题页的 Markdown（docs/outlook.md、docs/china.md）和 README 里的总表。

用法：在仓库根目录运行  python3 tools/build.py
只用 Python 标准库。
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fmt_usd(bn):
    """十亿美元 → 中文金额。"""
    if bn is None:
        return "—"
    if abs(bn) >= 1000:
        return f"{bn / 1000:.2f} 万亿美元"
    yi = bn * 10
    if abs(yi) >= 100:
        return f"{yi:,.0f} 亿美元"
    if abs(yi) >= 10:
        return f"{yi:.0f} 亿美元"
    return f"{yi:.1f} 亿美元"


def latest_point(fin):
    if fin.get("latest") and fin["latest"].get("revenue") is not None:
        lt = fin["latest"]
        return lt["label"], lt["revenue"], lt.get("net")
    for y, r, n in reversed(list(zip(fin["years"], fin["revenue"], fin["net"]))):
        if r is not None:
            return str(y), r, n
    return None, None, None


def derive(c):
    label, rev, net = latest_point(c["fin"])
    c["derived"] = {
        "latest_label": label,
        "latest_revenue": rev,
        "latest_net": net,
        "net_margin": round(net / rev * 100, 1) if (rev and net is not None) else None,
        "moat_avg": round(sum(m["score"] for m in c["now"]["moats"]) / len(c["now"]["moats"]), 1),
        "current_era": c["eras"][-1]["title"],
    }
    return c


TREND = {"up": "变宽", "down": "变窄", "flat": "持平"}
SCEN = [("bull", "乐观"), ("base", "基准"), ("bear", "悲观")]


def company_md(c, patterns, by_id, order):
    d = c["derived"]
    lines = [
        f"# {c['rank']}. {c['name']}" + (f"（{c['name_en']}）" if c["name_en"] not in c["name"] else ""),
        "",
        f"> {c['tagline']}",
        "",
        "| 项目 | 内容 |",
        "|---|---|",
        f"| 市值 / 估值 | {fmt_usd(c['mcap'])}（{c['mcap_note']}） |",
        f"| 代码 | {c['ticker']} |",
        f"| 行业 | {c['sector']} |",
        f"| 总部 / 创立 | {c['hq']}，{c['country']}；{c['founded']} 年 |",
        f"| 当前模式 | {c['archetype']} |",
    ]
    if c["merged_peers"]:
        lines.append(f"| 同类合并 | {'、'.join(c['merged_peers'])} |")
    lines += ["", f"[在网站上查看图表版](https://wanglu2016.github.io/jubo-ji/#/c/{c['id']})", ""]

    lines += ["## 商业模式的变迁", ""]
    for e in c["eras"]:
        to = e["to"] if e["to"] else "至今"
        lines += [
            f"### {e['from']}–{to}　{e['title']}（护城河 {e['moat_score']}/5）",
            "",
            f"- **模式**：{e['model']}",
            f"- **利润引擎**：{e['engine']}",
            f"- **护城河**：{e['moat']}",
        ]
        if e.get("events"):
            lines.append(f"- **大事**：{'；'.join(e['events'])}")
        lines.append("")

    now = c["now"]
    lines += ["## 现在", "", now["summary"], ""]
    for key in ("segments", "regions"):
        s = now.get(key)
        if s:
            lines.append(f"**{s['label']}**：" + "，".join(f"{n} {v}%" for n, v in s["items"]))
            lines.append("")
    lines += ["### 护城河", "", "| 类型 | 内容 | 强度 | 趋势 |", "|---|---|---|---|"]
    for m in now["moats"]:
        lines.append(f"| {m['type']} | {m['label']} | {'●' * m['score']}{'○' * (5 - m['score'])} | {TREND[m['trend']]} |")
    lines.append("")

    fin = c["fin"]
    lines += ["## 盈利能力", "", f"口径：{re.sub(r'[；，]\s*十亿美元', '', fin['basis'])}；金额单位：亿美元", "", "| 年份 | 营收 | 净利润 | 净利率 |", "|---|---|---|---|"]
    rows = list(zip([str(y) for y in fin["years"]], fin["revenue"], fin["net"]))
    if fin.get("latest"):
        rows.append((fin["latest"]["label"], fin["latest"]["revenue"], fin["latest"]["net"]))
    for y, r, n in rows:
        margin = f"{n / r * 100:.1f}%" if (r and n is not None) else "—"
        lines.append(f"| {y} | {fmt_usd(r)} | {fmt_usd(n)} | {margin} |")
    if fin.get("note"):
        lines += ["", f"注：{fin['note']}"]
    lines.append("")

    fu = c["future"]
    lines += ["## 未来", "", fu["thesis"], ""]
    for k, name in SCEN:
        lines.append(f"- **{name}**：{fu[k]}")
    lines += ["", "**值得跟踪的指标**：" + "；".join(fu["watch"]), "", f"**可能的下一种商业模式**：{fu['next_model']}", ""]
    pnames = [patterns[p]["name"] for p in c["patterns"] if p in patterns]
    lines += ["**所属规律**：" + "、".join(pnames), ""]
    lines += ["## 资料来源", ""] + [f"- {s}" for s in c["sources"]] + [""]

    i = order.index(c["id"])
    prev_id = order[i - 1] if i > 0 else None
    next_id = order[i + 1] if i < len(order) - 1 else None
    nav = []
    if prev_id:
        nav.append(f"← [{by_id[prev_id]['name']}]({prev_id}.md)")
    nav.append("[返回总表](../README.md#三十强一览)")
    if next_id:
        nav.append(f"[{by_id[next_id]['name']}]({next_id}.md) →")
    lines += ["---", "", "　|　".join(nav), ""]
    return "\n".join(lines)


def readme_table(companies):
    out = ["| 排名 | 公司 | 行业 | 市值 / 估值 | 当前模式 | 最新营收 | 净利率 |", "|---|---|---|---|---|---|---|"]
    for c in companies:
        d = c["derived"]
        star = "" if c["listed"] else "（未上市）"
        margin = f"{d['net_margin']}%" if d["net_margin"] is not None else "—"
        out.append(
            f"| {c['rank']} | [{c['name']}](companies/{c['id']}.md){star} | {c['sector']} | {fmt_usd(c['mcap'])} | "
            f"{c['archetype']} | {fmt_usd(d['latest_revenue'])}（{d['latest_label']}） | {margin} |"
        )
    return "\n".join(out)


def need_growth(mcap, threshold_now, g, n):
    """缓冲垫：n 年后门槛 = 今天门槛 × (1+g)^n；保住名次至少需要的年化市值增速。"""
    future = threshold_now * (1 + g) ** n
    return (future / mcap) ** (1 / n) - 1


def pct1(v):
    return f"{v * 100:+.1f}%"


def outlook_md(o, by_id):
    g, n = o["default_growth"] / 100, o["default_years"]
    fut = o["base_threshold"] * (1 + g) ** n
    out = [f"# {o['title']}", "", "> 由 `tools/build.py` 根据 `data/outlook.json` 生成。网页版可以调整假设：https://wanglu2016.github.io/jubo-ji/#/outlook", ""]
    out += [p + "\n" for p in o["intro"]]
    out += [f"按默认假设（全球股市名义年增 {o['default_growth']}%、{n} 年），门槛从约 {fmt_usd(o['base_threshold'])} 升到约 {fmt_usd(fut)}。", ""]
    exp = 0
    for t in o["tiers"]:
        exp += t["p"] * len(t["companies"])
        out += [f"## {t['name']}（{t['prob']}）", "", t["desc"], "", "| 公司 | 市值 / 估值 | 保住前 30 所需年化增速 | 理由 |", "|---|---|---|---|"]
        for x in t["companies"]:
            c = by_id[x["id"]]
            out.append(f"| [{c['name']}](../companies/{c['id']}.md) | {fmt_usd(c['mcap'])} | {pct1(need_growth(c['mcap'], o['base_threshold'], g, n))} | {x['why']} |")
        out.append("")
    out += [f"按各档概率加总，预计约 {exp:.1f} 家留在前 30。历史参照：", ""] + ["- " + h for h in o["history"]] + [""]
    out += ["## 谁会补位", ""] + [f"- **{r['name']}**（{r['examples']}）：{r['why']}" for r in o["replacements"]] + [""]
    out += ["## 注意", ""] + ["- " + c for c in o["caveats"]] + [""]
    return "\n".join(out)


VERDICT = {"stay": "大概率留下", "coin": "五五开", "exit": "偏向退出"}


def china_md(ch):
    g, n = ch["default_growth"] / 100, ch["default_years"]
    thr = ch["current"][-1]["mcap"]
    fut = thr * (1 + g) ** n
    out = [f"# {ch['title']}", "", "> 由 `tools/build.py` 根据 `data/china.json` 生成。网页版：https://wanglu2016.github.io/jubo-ji/#/china", "", ch["rule"], ""]
    out += [f"## 现在的 15 强（{ch['snapshot_label']}）", "", f"第 15 名约 {fmt_usd(thr)}；按中国股市名义年增 {ch['default_growth']}% 估算，{n} 年后门槛约 {fmt_usd(fut)}。", ""]
    out += ["| 排名 | 公司 | 行业 | 市值 / 估值 | 合并的同类 | 所需年化增速 | 判断 | 理由 |", "|---|---|---|---|---|---|---|---|"]
    for i, c in enumerate(ch["current"], 1):
        est = "（估算）" if c["est"] else ""
        out.append(f"| {i} | {c['name']}{est} | {c['sector']} | {fmt_usd(c['mcap'])} | {c['merged'] or '—'} | {pct1(need_growth(c['mcap'], thr, g, n))} | {VERDICT[c['verdict']]} | {c['why']} |")
    out += ["", "排在 15 名之后：" + "、".join(f"{x['name']}（{fmt_usd(x['mcap'])}）" for x in ch["next"]) + "。" + ch["next_note"], ""]
    out += ["## 可能新进入的公司", ""] + [f"- **{e['name']}**（把握：{e['conf']}）：{e['why']}" for e in ch["entrants"]] + ["", ch["others"], ""]
    out += [f"## 15 年后的 15 强（推测）", ""] + [f"{i}. {x['name']}" for i, x in enumerate(ch["forecast"], 1)] + [""]
    out += ["## 四个结构性力量", ""]
    for d in ch["drivers"]:
        out += [f"### {d['t']}", "", d["d"], ""]
    out += ["## 注意", ""] + ["- " + c for c in ch["caveats"]] + [""]
    return "\n".join(out)


def main():
    meta = load(DATA / "meta.json")
    pat_list = load(DATA / "patterns.json")
    patterns = {p["id"]: p for p in pat_list}
    companies = [derive(load(p)) for p in sorted((DATA / "companies").glob("*.json"))]
    companies.sort(key=lambda c: c["rank"])
    by_id = {c["id"]: c for c in companies}
    order = [c["id"] for c in companies]

    for p in pat_list:
        p["companies"] = [c["id"] for c in companies if p["id"] in c["patterns"]]

    outlook = load(DATA / "outlook.json")
    china = load(DATA / "china.json")
    tier_ids = [x["id"] for t in outlook["tiers"] for x in t["companies"]]
    assert sorted(tier_ids) == sorted(order), "outlook.json 的四档必须恰好覆盖三十家公司"
    cur_ids = {c["id"] for c in china["current"]} | {e["id"] for e in china["entrants"]}
    assert all(f["id"] in cur_ids for f in china["forecast"]), "china.json 的 forecast 只能引用 current 或 entrants 里的公司"

    bundle = {"meta": meta, "patterns": pat_list, "companies": companies, "outlook": outlook, "china": china}
    js = "/* 由 tools/build.py 生成，请修改 data/ 下的 JSON 后重新运行 */\nwindow.JUBO = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "assets" / "data.js").write_text(js, encoding="utf-8")
    (DATA / "all.json").write_text(json.dumps(bundle, ensure_ascii=False, indent=1), encoding="utf-8")

    out_dir = ROOT / "companies"
    out_dir.mkdir(exist_ok=True)
    for c in companies:
        (out_dir / f"{c['id']}.md").write_text(company_md(c, patterns, by_id, order), encoding="utf-8")

    docs = ROOT / "docs"
    docs.mkdir(exist_ok=True)
    (docs / "outlook.md").write_text(outlook_md(outlook, by_id), encoding="utf-8")
    (docs / "china.md").write_text(china_md(china), encoding="utf-8")

    readme = ROOT / "README.md"
    if readme.exists():
        text = readme.read_text(encoding="utf-8")
        new = re.sub(
            r"(<!-- TABLE:START -->).*?(<!-- TABLE:END -->)",
            lambda m: m.group(1) + "\n" + readme_table(companies) + "\n" + m.group(2),
            text,
            flags=re.S,
        )
        readme.write_text(new, encoding="utf-8")

    print(f"已生成：assets/data.js、data/all.json、companies/*.md（{len(companies)} 家）、docs/outlook.md、docs/china.md")


if __name__ == "__main__":
    main()
