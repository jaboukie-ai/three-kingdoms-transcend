"""检查 57 个据点在底图上的落点是否合理（落在海里 = 明显错位）。

同时输出海域 IoU 与分块差异，作为「地形骨架是否对得上」的量化依据。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Windows 控制台默认 GBK，中文与符号会炸；强制 UTF-8 输出
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
PROTO = ROOT / ".local" / "refs" / "geo.png"
NEW = ROOT / ".local" / "doubao-desktop" / "out" / "shenzhou-v1.png"
SITES = ROOT / "content" / "sanguo" / "worldmap.json"

PROJ = {"lon0": 101.5, "lat0": 42.2, "k": 65.88, "cos": 0.832}
CANVAS = (1260.0, 1140.0)
SIZE = 600


def sea_mask(path: Path) -> np.ndarray:
    im = Image.open(path).convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (b - r > 12) & (g - r > 2) & (b > 90) & (r < 220)


def main() -> int:
    pa, pb = sea_mask(PROTO), sea_mask(NEW)
    inter, union = (pa & pb).sum(), (pa | pb).sum()
    print(f"海域占比  原型 {pa.mean()*100:.1f}%   新图 {pb.mean()*100:.1f}%")
    print(f"海域 IoU  {inter/union:.3f}（1.0 = 完全重合）")

    data = json.loads(SITES.read_text(encoding="utf-8"))
    nodes = data["nodes"]

    # 据点 → 底图像素
    hits_sea = []
    for n in nodes:
        x = (n["lon"] - PROJ["lon0"]) * PROJ["k"] * PROJ["cos"] / CANVAS[0] * SIZE
        y = (PROJ["lat0"] - n["lat"]) * PROJ["k"] / CANVAS[1] * SIZE
        xi, yi = int(round(x)), int(round(y))
        if not (0 <= xi < SIZE and 0 <= yi < SIZE):
            hits_sea.append((n["name"], n["type"], "越界"))
            continue
        # 5x5 邻域投票，避免单个像素误判
        y0, y1 = max(0, yi - 2), min(SIZE, yi + 3)
        x0, x1 = max(0, xi - 2), min(SIZE, xi + 3)
        frac = pb[y0:y1, x0:x1].mean()
        if frac > 0.5:
            hits_sea.append((n["name"], n["type"], f"海中 {frac*100:.0f}%"))

    print(f"\n落点检查：{len(nodes)} 个据点中 {len(hits_sea)} 个落在海域或越界")
    for name, t, why in hits_sea:
        print(f"  ✗ {name}（{t}）{why}")
    if not hits_sea:
        print("  ✓ 全部落在陆地上")

    # 分块差异
    print("\n海域占比 原型/新图/差（4x4 分块）：")
    n = 4
    step = SIZE // n
    for by in range(n):
        cells = []
        for bx in range(n):
            sl = (slice(by * step, (by + 1) * step), slice(bx * step, (bx + 1) * step))
            p1, p2 = pa[sl].mean() * 100, pb[sl].mean() * 100
            cells.append(f"{p1:5.1f}/{p2:5.1f}/{p2-p1:+5.1f}")
        print("  " + "  ".join(cells))
    return 0


if __name__ == "__main__":
    sys.exit(main())
