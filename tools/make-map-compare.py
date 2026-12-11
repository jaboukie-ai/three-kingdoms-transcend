"""生成三格对比图：原型骨架 / 新底图 / 叠加对照，供人眼判断地形是否对位。

用法：
  python tools/make-map-compare.py
输出：
  资料/03-设计草稿/三国地图/生成图/_底图对比.png
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
PROTO = ROOT / ".local" / "refs" / "geo.png"
NEW = ROOT / ".local" / "doubao-desktop" / "out" / "shenzhou-v1.png"
OVERLAY = ROOT / "资料" / "03-设计草稿" / "三国地图" / "生成图" / "_坐标对照2.png"
OUT = ROOT / "资料" / "03-设计草稿" / "三国地图" / "生成图" / "_底图对比.png"

CELL = 700
GAP = 16
LABEL_H = 46


def font(size: int):
    for name in ("msyh.ttc", "simhei.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def fit(path: Path, size: int) -> Image.Image:
    im = Image.open(path).convert("RGB")
    im.thumbnail((size, size), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size), (244, 236, 216))
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


def main() -> int:
    for p in (PROTO, NEW, OVERLAY):
        if not p.exists():
            print(f"缺少 {p}", file=sys.stderr)
            return 1

    f = font(26)
    cells = [
        ("① 坐标骨架（原型，位置准确）", PROTO),
        ("② 豆包新底图（只有地形）", NEW),
        ("③ 57 据点叠在 ② 上", OVERLAY),
    ]
    W = len(cells) * CELL + (len(cells) + 1) * GAP
    H = LABEL_H + CELL + GAP * 2
    out = Image.new("RGB", (W, H), (252, 248, 238))
    d = ImageDraw.Draw(out)

    for i, (label, path) in enumerate(cells):
        x = GAP + i * (CELL + GAP)
        d.text((x + 6, 12), label, font=f, fill=(50, 34, 18))
        out.paste(fit(path, CELL), (x, LABEL_H))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, optimize=True)
    print(f"已生成 {OUT}  {W}x{H}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
