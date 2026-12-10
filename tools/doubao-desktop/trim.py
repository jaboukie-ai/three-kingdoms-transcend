#!/usr/bin/env python3
"""把豆包工作导出的原图处理成项目用的 1920x1080 背景图，或 1024x1280 竖幅立绘。

做两件事：
1. 去掉右下角的"豆包 AI 生成"水印 —— 裁掉最下面一小条（默认 5% 高度）；
2. 按 --aspect 裁成严格 16:9 或 4:5 并缩放：背景 1920x1080 / 立绘 1024x1280。

用法：
  python tools/doubao-desktop/trim.py 原图 输出/background.png [--bottom 0.05]
  python tools/doubao-desktop/trim.py 原图 输出/portrait.png --aspect portrait

竖图从顶部对齐裁 4:5（保留头顶），避免居中裁切切掉人物头部。
默认底部裁 5%：豆包水印贴在底边，裁掉即可；若构图底部很关键，可用 --bottom 0.03 试。
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from PIL import Image

LANDSCAPE = (1920, 1080)
PORTRAIT = (1024, 1280)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--bottom", type=float, default=0.05, help="底部裁掉的高度占比，默认 5%%")
    ap.add_argument("--aspect", choices=["landscape", "portrait"], default="landscape",
                    help="landscape=16:9 背景图；portrait=4:5 竖幅立绘")
    args = ap.parse_args()

    src, dst = Path(args.src), Path(args.dst)
    im = Image.open(src).convert("RGB")
    sw, sh = im.size
    cut = int(sh * args.bottom)
    body = im.crop((0, 0, sw, sh - cut))
    bwd, bht = body.size

    W, H = PORTRAIT if args.aspect == "portrait" else LANDSCAPE
    target_ratio = W / H
    if bwd / bht > target_ratio:
        # 太宽：左右居中裁
        nw = int(round(bht * target_ratio))
        left = (bwd - nw) // 2
        body = body.crop((left, 0, left + nw, bht))
    else:
        # 太高：立绘从顶部对齐（保住头顶），背景居中
        nh = int(round(bwd / target_ratio))
        top = 0 if args.aspect == "portrait" else max(0, (bht - nh) // 2)
        body = body.crop((0, top, bwd, top + nh))

    out = body.resize((W, H), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, optimize=True)
    print(f"[trim] {src.name} {sw}x{sh} -> {dst} {W}x{H}（底部裁 {cut}px）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
