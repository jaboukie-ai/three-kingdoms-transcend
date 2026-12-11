#!/usr/bin/env python3
"""把 web/assets 下已准备好在位图压成 WebP，源图（PNG）原样保留。

为什么在网络层做这件事：
- 背景 PNG 每张 2.1–3.6 MiB、立绘每张 1.5–2.1 MiB，冷启动光图片就 30 MiB；
- 画面本身是厚涂水墨，WebP q78–82 视觉上几乎无损，体积能降到原来的 1/8–1/12；
- 源图保留，想重压、换质量、换格式都还能重来。

产物与源图同目录同名，只换扩展名：
- 背景 desktop/tablet/phone：原尺寸编码（裁切规格仍由 prepare-web-backgrounds.py 决定）
- 立绘：长边缩到 900（页面最大显示 440×540，2x 屏足够），保留 alpha

幂等：输出比源图新就跳过；--force 强制重做。
用法：
  python tools/compress-web-assets.py
  python tools/compress-web-assets.py --force --quality 76
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "web" / "assets"

BACKGROUND_QUALITY = 78
PORTRAIT_QUALITY = 82
PORTRAIT_MAX_EDGE = 900


def kb(n: int) -> str:
    return f"{n / 1024:.0f} KB"


def encode(src: Path, dst: Path, quality: int, max_edge: int | None, force: bool) -> tuple[int, int, str]:
    before = src.stat().st_size
    if not force and dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return before, dst.stat().st_size, "skip"

    im = Image.open(src)
    if max_edge and max(im.size) > max_edge:
        scale = max_edge / max(im.size)
        size = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
        im = im.resize(size, Image.LANCZOS)

    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if has_alpha:
        im = im.convert("RGBA")
        im.save(dst, format="WEBP", quality=quality, method=6, alpha_quality=90)
    else:
        im = im.convert("RGB")
        im.save(dst, format="WEBP", quality=quality, method=6)
    return before, dst.stat().st_size, "ok"


def main() -> int:
    argv = sys.argv[1:]
    force = "--force" in argv
    quality_override = None
    for i, a in enumerate(argv):
        if a == "--quality" and i + 1 < len(argv):
            quality_override = int(argv[i + 1])

    if not ASSETS.exists():
        print(f"[compress-web-assets] 找不到 {ASSETS}，先运行 build-web-content.mjs", file=sys.stderr)
        return 1

    groups = [
        ("背景", sorted((ASSETS / "backgrounds").glob("*/*.png")), BACKGROUND_QUALITY, None),
        ("立绘", sorted((ASSETS / "portraits").rglob("*.png")), PORTRAIT_QUALITY, PORTRAIT_MAX_EDGE),
    ]

    grand_before = grand_after = 0
    for name, files, quality, max_edge in groups:
        q = quality_override or quality
        if not files:
            print(f"  {name}：没有 PNG 可压")
            continue
        before = after = 0
        done = skipped = 0
        for src in files:
            dst = src.with_suffix(".webp")
            b, a, state = encode(src, dst, q, max_edge, force)
            before += b
            after += a
            if state == "ok":
                done += 1
            else:
                skipped += 1
        grand_before += before
        grand_after += after
        ratio = (after / before * 100) if before else 0
        print(f"  {name}：{done} 张新压 / {skipped} 张跳过（q{q}）· {kb(before)} -> {kb(after)}（{ratio:.0f}%）")

    if grand_before:
        print(f"[compress-web-assets] 合计 {kb(grand_before)} -> {kb(grand_after)}（{grand_after / grand_before * 100:.0f}%）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
