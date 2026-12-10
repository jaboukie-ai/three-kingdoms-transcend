#!/usr/bin/env python3
"""把 content/sanguo/backgrounds 下的 1920x1080 背景图裁成三端规格，写入 web/assets。

原图不动。网页按设备选择最合适的一张，避免手机竖屏把横图拉变形。
生成后可重复运行（幂等）。

规格（见 content/sanguo/backgrounds/README.md）：
- desktop.png 1920x1080（原图，超过 1920 宽则等比缩小后居中裁切）
- tablet.png  1366x768 （居中裁切）
- phone.png   1080x1920（居中竖向条带，左右各裁约 44%）

用法：python tools/prepare-web-backgrounds.py
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content" / "sanguo" / "backgrounds"
DST = ROOT / "web" / "assets" / "backgrounds"

SPECS = {
    "desktop.png": (1920, 1080),
    "tablet.png": (1366, 768),
    "phone.png": (1080, 1920),
}


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    """等比放大到刚好覆盖 w×h，再从中心裁切。"""
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    nw, nh = max(w, round(sw * scale)), max(h, round(sh * scale))
    resized = im.resize((nw, nh), Image.LANCZOS)
    left = (nw - w) // 2
    top = (nh - h) // 2
    return resized.crop((left, top, left + w, top + h))


def main() -> int:
    files = sorted(SRC.glob("*/background.png"))
    if not files:
        print(f"[prepare-web-backgrounds] 还没有任何背景图：{SRC}", file=sys.stderr)
        print("  先按 README 生成 background.png 再运行本脚本。")
        return 0

    total = 0
    for src in files:
        bg_id = src.parent.name
        dst_dir = DST / bg_id
        dst_dir.mkdir(parents=True, exist_ok=True)
        im = Image.open(src).convert("RGB")
        sw, sh = im.size
        if sw < 1280 or sh < 720:
            print(f"  ! {bg_id}: 原图 {sw}x{sh} 偏小，放大后可能发虚")
        if abs(sw / sh - 16 / 9) > 0.02:
            print(f"  ! {bg_id}: 原图比例 {sw}x{sh} 不是 16:9，将居中裁切")
        for name, (w, h) in SPECS.items():
            cover(im, w, h).save(dst_dir / name, optimize=True)
        total += 1
        print(f"  {bg_id}: {sw}x{sh} -> desktop/tablet/phone")

    print(f"[prepare-web-backgrounds] 完成 {total} 组 -> web/assets/backgrounds")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
