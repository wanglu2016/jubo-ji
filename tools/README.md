# 工具说明

## 运行顺序

1. 修改 `data/` 下的 JSON（见下方字段说明）。
2. 在仓库根目录运行：

   ```bash
   python3 tools/build.py
   ```

   生成 `assets/data.js`（网站数据）、`data/all.json`（合并数据）、`companies/*.md`（每家公司的 Markdown），并刷新 `README.md` 中 `<!-- TABLE:START -->` 与 `<!-- TABLE:END -->` 之间的总表。只用 Python 标准库。

3. 如果新内容里出现了网站上从未用过的汉字，重新裁剪字体：

   ```bash
   pip install fonttools brotli
   python3 tools/subset_fonts.py <noto-cjk 目录>
   ```

   `<noto-cjk 目录>` 是 [notofonts/noto-cjk](https://github.com/notofonts/noto-cjk) 的本地副本，只需要其中三个文件：
   `Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf`、`Sans/SubsetOTF/SC/NotoSansSC-Regular.otf`、`Sans/SubsetOTF/SC/NotoSansSC-Medium.otf`。
   可以用稀疏克隆只下载这三个文件：

   ```bash
   git clone --depth 1 --filter=blob:none --sparse https://github.com/notofonts/noto-cjk.git
   cd noto-cjk
   git sparse-checkout set --no-cone /Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf /Sans/SubsetOTF/SC/NotoSansSC-Regular.otf /Sans/SubsetOTF/SC/NotoSansSC-Medium.otf
   ```

   不重新裁剪也能用：缺字会由系统字体补上，只是字形不统一。

4. 重新打包离线版（可选）：

   ```bash
   python3 tools/package.py
   ```

## 公司文件字段（data/companies/*.json）

| 字段 | 含义 |
|---|---|
| `id` | 英文标识，也是文件名和网址 `#/c/<id>` |
| `rank` | 去重后的市值 / 估值排名 |
| `name` / `name_en` / `ticker` | 中文名、英文名、股票代码（未上市写「未上市」） |
| `country` / `hq` / `founded` | 国家或地区、总部、创立年份 |
| `sector` | 行业，必须是 `data/meta.json` 中 `sectors` 之一 |
| `listed` | 是否上市 |
| `mcap` / `mcap_note` | 市值或估值（十亿美元）及口径说明 |
| `archetype` / `tagline` | 当前商业模式的短标签、一句话概括 |
| `merged_peers` | 因商业模式极其相似而合并、未单独列出的公司 |
| `eras[]` | 历史阶段：`from`、`to`（至今写 `null`）、`title`、`model`（怎么赚钱）、`engine`（利润引擎）、`moat`（护城河）、`moat_score`（1–5）、`events`（大事） |
| `now.summary` | 现状概述 |
| `now.segments` / `now.regions` | 收入结构 / 地区结构：`label` 与 `items`（`[名称, 百分比]`，合计约 100），可为 `null` |
| `now.moats[]` | 护城河：`type`（必须是 `meta.json` 中 `moat_types` 之一）、`label`、`score`（1–5）、`trend`（`up` / `down` / `flat`） |
| `fin` | 财务：`basis`（口径），`years`、`revenue`、`net`（十亿美元，等长数组，未知写 `null`），`latest`（可选的最新财年或半年），`note` |
| `future` | `thesis`（核心判断）、`bull` / `base` / `bear`（三种情景）、`watch`（观察指标）、`next_model`（可能的下一种商业模式） |
| `patterns` | 体现的规律，对应 `data/patterns.json` 中的 `id` |
| `sources` | 资料来源 |

## 其他数据文件

- `data/patterns.json`：14 条商业模式变迁规律（机制、早期信号、启示）。
- `data/outlook.json`：15 年推演页。`base_threshold` 是今天第 30 名的市值（十亿美元），`default_growth`、`default_years` 是滑块默认值；`tiers` 的四档必须恰好覆盖三十家公司（`build.py` 会检查），`p` 是该档留下的概率，用于加总预期留下的家数。
- `data/china.json`：中国 15 强页。`current` 是今天的 15 家（`verdict` 为 `stay` / `coin` / `exit`，`est` 表示估算值）；`entrants` 是新进入候选；`forecast` 是 15 年后的名单，只能引用 `current` 或 `entrants` 里的 `id`，可用 `short` 给手机屏幕提供短名。
- `data/meta.json`：快照日期、行业与护城河分类、排名与去重口径、边界公司、历史排名对照、推演框架。
