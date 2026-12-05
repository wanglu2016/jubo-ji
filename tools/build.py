#!/usr/bin/env python3
"""把 data/ 下的 JSON 合成网站数据（assets/data.js）、每家公司的 Markdown（companies/）和 README 里的总表。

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

    bundle = {"meta": meta, "patterns": pat_list, "companies": companies}
    js = "/* 由 tools/build.py 生成，请修改 data/ 下的 JSON 后重新运行 */\nwindow.JUBO = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "assets" / "data.js").write_text(js, encoding="utf-8")
    (DATA / "all.json").write_text(json.dumps(bundle, ensure_ascii=False, indent=1), encoding="utf-8")

    out_dir = ROOT / "companies"
    out_dir.mkdir(exist_ok=True)
    for c in companies:
        (out_dir / f"{c['id']}.md").write_text(company_md(c, patterns, by_id, order), encoding="utf-8")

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

    print(f"已生成：assets/data.js、data/all.json、companies/*.md（{len(companies)} 家）")


if __name__ == "__main__":
    main()
