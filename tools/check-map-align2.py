"""把 57 个据点按真实坐标叠到新底图上，生成对照图，供人眼判断地形是否对位。

用法：
  python tools/check-map-align.py --base <底图> --out <输出>

默认底图是新生成的 shenzhou-v1.png，默认输出 _坐标对照2.png。
底图与原型坐标空间同为「正方形 + 同一套地理范围」的假设下直接缩放叠加；
若底图地理范围不同，先改 --extent 再跑。
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SITES_JSON = ROOT / "content" / "sanguo" / "worldmap.json"

# 与原型 index.html 一致（权威投影参数，勿改）
PROJ = {"lon0": 101.5, "lat0": 42.2, "k": 65.88, "cos": 0.832}
CANVAS = (1260, 1140)  # 原型坐标空间


def px(lon: float, lat: float) -> tuple[float, float]:
    return (
        (lon - PROJ["lon0"]) * PROJ["k"] * PROJ["cos"],
        (PROJ["lat0"] - lat) * PROJ["k"],
    )


def load_font(size: int):
    for name in ("msyh.ttc", "simhei.ttf", "simsun.ttc", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


TYPE_STYLE = {
    "city": ("#c0392b", "circle"),
    "fort": ("#8e44ad", "square"),
    "manor": ("#2c7a4b", "triangle"),
    "site": ("#1f6feb", "diamond"),
}
TYPE_NAME = {"city": "城", "fort": "寨", "manor": "庄", "site": "名胜"}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=str(ROOT / ".local" / "doubao-desktop" / "out" / "shenzhou-v1.png"))
    ap.add_argument("--out", default=str(ROOT / "资料" / "03-设计草稿" / "三国地图" / "生成图" / "_坐标对照2.png"))
    ap.add_argument("--labels", action="store_true", default=True)
    ap.add_argument("--no-grid", action="store_true")
    args = ap.parse_args()

    base_path = Path(args.base)
    if not base_path.exists():
        print(f"底图不存在：{base_path}", file=sys.stderr)
        return 1

    data = json.loads(SITES_JSON.read_text(encoding="utf-8"))
    nodes = data["nodes"]

    im = Image.open(base_path).convert("RGB")
    W, H = im.size
    # 底图裁掉底部水印条后，与坐标空间等比对应
    draw = ImageDraw.Draw(im, "RGBA")

    sx = W / CANVAS[0]
    sy = H / CANVAS[1]

    def P(lon: float, lat: float) -> tuple[float, float]:
        x, y = px(lon, lat)
        return x * sx, y * sy

    font = load_font(max(11, int(W / 90)))
    small = load_font(max(10, int(W / 110)))

    # 经纬网
    if not args.no_grid:
        for lon in range(102, 125, 2):
            a = P(lon, 42.4)
            b = P(lon, 27.9)
            draw.line([a, b], fill=(120, 90, 60, 70), width=1)
            draw.text((a[0] + 2, a[1] + 2), f"{lon}°E", font=small, fill=(120, 90, 60, 170))
        for lat in range(28, 43, 2):
            a = P(102.3, lat)
            b = P(123.5, lat)
            draw.line([a, b], fill=(120, 90, 60, 70), width=1)
            draw.text((a[0] + 2, a[1] + 2), f"{lat}°N", font=small, fill=(120, 90, 60, 170))

    # 道路
    by_id = {n["id"]: n for n in nodes}
    for r in data["roads"]:
        a, b = by_id.get(r["a"]), by_id.get(r["b"])
        if not a or not b:
            continue
        pa, pb = P(a["lon"], a["lat"]), P(b["lon"], b["lat"])
        draw.line([pa, pb], fill=(90, 70, 40, 90), width=max(1, int(W / 900)))

    # 据点
    for n in nodes:
        cx, cy = P(n["lon"], n["lat"])
        color, shape = TYPE_STYLE.get(n["type"], ("#555", "circle"))
        r = max(5, int(W / 220))
        if shape == "circle":
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color, outline=(255, 255, 255), width=2)
        elif shape == "square":
            draw.rectangle([cx - r, cy - r, cx + r, cy + r], fill=color, outline=(255, 255, 255), width=2)
        elif shape == "triangle":
            draw.polygon([(cx, cy - r), (cx - r, cy + r), (cx + r, cy + r)], fill=color, outline=(255, 255, 255))
        else:
            draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=color, outline=(255, 255, 255))

        if n["type"] == "city":
            tx, ty = cx + r + 3, cy - r
            draw.text((tx, ty), n["name"], font=font, fill=(40, 25, 10), stroke_width=3, stroke_fill=(255, 255, 255))

    # 图例
    lx, ly = int(W * 0.03), int(H * 0.03)
    box_w, box_h = int(W * 0.22), int(W * 0.135)
    draw.rectangle([lx, ly, lx + box_w, ly + box_h], fill=(255, 250, 235, 220), outline=(120, 90, 60), width=2)
    ty = ly + 8
    draw.text((lx + 10, ty), f"据点 {len(nodes)} 个", font=font, fill=(60, 40, 20))
    ty += int(W / 60)
    for t, (c, sh) in TYPE_STYLE.items():
        draw.rectangle([lx + 10, ty + 3, lx + 10 + 14, ty + 17], fill=c)
        cnt = sum(1 for n in nodes if n["type"] == t)
        draw.text((lx + 32, ty), f"{TYPE_NAME[t]} {cnt}", font=font, fill=(60, 40, 20))
        ty += int(W / 70)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)
    print(f"已生成 {out}  {W}x{H}")
    print("底图地理范围按与原型同一范围处理；若底图范围不同，对照会整体偏移。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
