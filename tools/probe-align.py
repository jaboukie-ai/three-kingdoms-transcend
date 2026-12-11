"""定量检查新底图与原型坐标骨架的贴合度。

做法：把「原型线稿」（geo 参考图）与新底图各自降采样成同一尺寸的勾勒图，
在若干候选的「地理范围映射」下比较墨线重合度，取最优解。
它能回答两个问题：
  1. 新底图的地理范围是否与原型一致（整体缩放/平移是否吻合）；
  2. 若不一致，最优映射的参数是多少（可直接写进渲染层做校正）。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PROTO = ROOT / ".local" / "refs" / "geo.png"
NEW = ROOT / ".local" / "doubao-desktop" / "out" / "shenzhou-v1.png"


def ink_map(path: Path, size: int = 512) -> np.ndarray:
    im = Image.open(path).convert("L")
    im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    # 纸底偏亮，墨线偏暗 → 取暗度作为"墨量"
    a = 255.0 - a
    a = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    if a.max() > 0:
        a = a / a.max()
    return a


def score(ref: np.ndarray, img: np.ndarray) -> float:
    # 归一化互相关
    r = ref - ref.mean()
    i = img - img.mean()
    den = (np.linalg.norm(r) * np.linalg.norm(i))
    if den < 1e-6:
        return -1.0
    return float((r * i).sum() / den)


def main() -> int:
    if not PROTO.exists() or not NEW.exists():
        print("缺少参考图", file=sys.stderr)
        return 1

    ref = ink_map(PROTO)
    base = ink_map(NEW)
    print(f"原型墨量均值 {ref.mean():.4f}；新图墨量均值 {base.mean():.4f}")

    # 1) 直接比较（假设地理范围完全相同）
    s0 = score(ref, base)
    print(f"直接叠加相似度 {s0:.4f}")

    # 2) 搜索「新图在世界坐标中的裁切窗口」：把新图某个子矩形拉伸到原型范围
    size = ref.shape[0]
    best = (-2.0, None)
    for scale in np.arange(0.70, 1.31, 0.05):          # 视窗相对新图的大小
        crop = int(round(size * scale))
        if crop < 64 or crop > size:
            continue
        for cx in np.arange(0.0, 0.36, 0.06):
            for cy in np.arange(0.0, 0.36, 0.06):
                left = int((size - crop) * cx)
                top = int((size - crop) * cy)
                win = base[top:top + crop, left:left + crop]
                if win.shape[0] < 32:
                    continue
                win_r = np.asarray(Image.fromarray((win * 255).astype(np.uint8))
                                   .resize((size, size), Image.LANCZOS)).astype(np.float32) / 255.0
                s = score(ref, win_r)
                if s > best[0]:
                    best = (s, {"scale": float(scale), "left": left / size, "top": top / size})

    print(f"最优窗口相似度 {best[0]:.4f}  参数 {best[1]}")
    if best[0] <= s0 + 0.02:
        print("结论：新底图地理范围与原型基本一致（无需校正窗口）。")
    else:
        print("结论：新底图地理范围与原型不同，需要按上面的参数做校正。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
