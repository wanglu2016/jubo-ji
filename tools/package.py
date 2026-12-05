#!/usr/bin/env python3
"""打包离线版：download/jubo-ji-site.zip（解压后双击 index.html 即可使用）。"""
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "download" / "jubo-ji-site.zip"

GUIDE = """巨擘纪：全球三十强的商业模式、护城河与变迁（离线版）

使用方法：
1. 解压整个压缩包（不要只拖出 index.html）。
2. 双击 index.html，用浏览器打开即可，不需要联网。

在线版：https://wanglu2016.github.io/jubo-ji/
项目主页：https://github.com/wanglu2016/jubo-ji
数据截至 2026 年 12 月初，仅供学习研究，不构成投资建议。
"""


def main():
    OUT.parent.mkdir(exist_ok=True)
    files = [ROOT / "index.html", ROOT / "README.md", ROOT / "LICENSE"]
    files += sorted(p for p in (ROOT / "assets").rglob("*") if p.is_file())
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f, "jubo-ji/" + f.relative_to(ROOT).as_posix())
        z.writestr("jubo-ji/使用说明.txt", GUIDE)
    print(OUT.relative_to(ROOT), OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
