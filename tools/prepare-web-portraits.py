#!/usr/bin/env python3
"""把 content/sanguo/portraits 下的白色背景立绘抠成透明 PNG，写入 web/assets。

原图不动。网页版需要透明底，才能让立绘自然站在纸面/对话框后面。
生成后可重复运行（幂等）。

用法：python tools/prepare-web-portraits.py
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content" / "sanguo" / "portraits"
DST = ROOT / "web" / "assets" / "portraits"

SENTINEL = (255, 0, 255)
WHITE_THRESHOLD = 46


def key_one(src: Path, dst: Path) -> tuple[int, int]:
    im = Image.open(src).convert("RGBA")
    w, h = im.size
    work = im.convert("RGB")

    # 从四边与中点灌水：把与画面边缘连通的白色纸底标记出来
    seeds = [
        (0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1),
        (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2),
        (w // 4, 0), (w * 3 // 4, 0),
    ]
    for seed in seeds:
        if work.getpixel(seed) == SENTINEL:
            continue
        try:
            ImageDraw.floodfill(work, seed, SENTINEL, thresh=WHITE_THRESHOLD)
        except Exception:
            pass

    arr = np.asarray(work)
    filled = (arr[:, :, 0] > 250) & (arr[:, :, 1] < 10) & (arr[:, :, 2] > 250)
    mask = filled
    if not filled.any():
        # 边缘不是白色，说明这张图已经有底色：原样输出
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, optimize=True)
        return w, h

    alpha = np.where(mask, 0, 255).astype(np.uint8)
    a = Image.fromarray(alpha, "L").filter(ImageFilter.GaussianBlur(1.0))
    # 收缩 1px，消掉纸白描边
    a = a.filter(ImageFilter.MinFilter(3))

    out = im.copy()
    out.putalpha(a)
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, optimize=True)
    return out.size


def main() -> int:
    files = sorted(SRC.rglob("*.png"))
    if not files:
        print(f"[prepare-web-portraits] 没有找到立绘：{SRC}", file=sys.stderr)
        return 1
    total = 0
    for src in files:
        rel = src.relative_to(SRC)
        dst = DST / rel
        size = key_one(src, dst)
        total += 1
        print(f"  {rel} -> {size[0]}x{size[1]}")
    print(f"[prepare-web-portraits] 完成 {total} 张 -> web/assets/portraits")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
