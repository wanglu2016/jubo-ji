#!/usr/bin/env python3
"""按页面实际用字裁剪思源字体，生成 assets/fonts/*.woff2 和 fonts.css。

用法：python3 tools/subset_fonts.py <noto-cjk 仓库目录>
需要 fonttools（含 brotli）：pip install fonttools brotli
noto-cjk 只需取三个文件：
  Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf
  Sans/SubsetOTF/SC/NotoSansSC-Regular.otf
  Sans/SubsetOTF/SC/NotoSansSC-Medium.otf
每次修改 data/ 并运行 build.py 后，如果出现新的汉字，需要重新运行本脚本。
"""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "assets" / "fonts"

FACES = [
    ("Jubo Serif", 600, "Serif/SubsetOTF/SC/NotoSerifSC-SemiBold.otf", "jubo-serif-600.woff2"),
    ("Jubo Sans", 400, "Sans/SubsetOTF/SC/NotoSansSC-Regular.otf", "jubo-sans-400.woff2"),
    ("Jubo Sans", 500, "Sans/SubsetOTF/SC/NotoSansSC-Medium.otf", "jubo-sans-500.woff2"),
]


def charset():
    chars = set(chr(c) for c in range(0x20, 0x7F))
    chars |= set("“”‘’—–…·、。，；：？！（）【】「」《》％＋－×÷▲▼■●○←→／　℃·")
    for rel in ["index.html", "assets/app.js", "assets/data.js"]:
        chars |= set((ROOT / rel).read_text(encoding="utf-8"))
    return "".join(sorted(c for c in chars if c >= " "))


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = pathlib.Path(sys.argv[1])
    FONTS.mkdir(parents=True, exist_ok=True)
    text_file = FONTS / "charset.txt"
    text_file.write_text(charset(), encoding="utf-8")
    css = []
    for family, weight, rel, out in FACES:
        subprocess.run([
            "pyftsubset", str(src / rel),
            f"--text-file={text_file}", "--flavor=woff2", "--layout-features=*",
            f"--output-file={FONTS / out}",
        ], check=True)
        css.append(
            "@font-face {\n"
            f'  font-family: "{family}";\n'
            f"  font-weight: {weight};\n"
            "  font-style: normal;\n"
            "  font-display: swap;\n"
            f'  src: url("{out}") format("woff2");\n'
            "}\n"
        )
    (FONTS / "fonts.css").write_text("/* 由 tools/subset_fonts.py 生成：思源字体按页面用字裁剪，SIL OFL 1.1 */\n" + "\n".join(css), encoding="utf-8")
    print("字符数", len(text_file.read_text(encoding="utf-8")))
    for _, _, _, out in FACES:
        print(out, (FONTS / out).stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
