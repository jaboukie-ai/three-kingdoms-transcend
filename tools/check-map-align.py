"""把 worldmap.json 的据点投到 神州舆图.png 上，输出对照图供人工核对。

底图是艺术稿（3:2），原型坐标空间是 1260x1140。两套比例不同，
所以这里按「底图整幅铺满坐标空间」做等比拉伸对齐，只用于检查相对方位。
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP_JSON = os.path.join(ROOT, "content", "sanguo", "worldmap.json")
BASE = os.path.join(ROOT, "资料", "03-设计草稿", "三国地图", "生成图", "神州舆图.png")
OUT = os.path.join(ROOT, "资料", "03-设计草稿", "三国地图", "生成图", "_坐标对照.png")

# 原型投影
LON0, LAT0, K, COS = 101.5, 42.2, 65.88, 0.832
# 原型 SVG 坐标空间
VIEW_W, VIEW_H = 1260, 1140


def px(lon, lat):
    return ((lon - LON0) * K * COS, (LAT0 - lat) * K)


COLORS = {
    "city": (138, 43, 29),
    "manor": (78, 110, 60),
    "fort": (150, 70, 20),
    "site": (44, 90, 130),
}
NAMES = {"city": "城", "manor": "庄", "fort": "寨", "site": "名胜"}


def font(size):
    for cand in (
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\simhei.ttf",
        r"C:\Windows\Fonts\simsun.ttc",
    ):
        if os.path.exists(cand):
            try:
                return ImageFont.truetype(cand, size)
            except Exception:
                pass
    return ImageFont.load_default()


def main():
    with open(MAP_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)

    base = Image.open(BASE).convert("RGB")
    W, H = base.size
    scale_x = W / VIEW_W
    scale_y = H / VIEW_H

    draw = ImageDraw.Draw(base, "RGBA")
    f_big = font(26)
    f_mid = font(19)
    f_small = font(15)

    # 画出投影网格，便于比对底图地名
    for lon in range(102, 125, 2):
        x = px(lon, 30)[0] * scale_x
        draw.line([(x, 0), (x, H)], fill=(90, 70, 40, 40), width=1)
        draw.text((x + 3, 6), str(lon), font=f_small, fill=(70, 50, 25, 170))
    for lat in range(28, 43, 2):
        y = px(110, lat)[1] * scale_y
        draw.line([(0, y), (W, y)], fill=(90, 70, 40, 40), width=1)
        draw.text((4, y + 1), str(lat), font=f_small, fill=(70, 50, 25, 170))

    # 道路
    idx = {n["id"]: n for n in data["nodes"]}
    for r in data["roads"]:
        a, b = idx.get(r["a"]), idx.get(r["b"])
        if not a or not b:
            continue
        x1, y1 = px(a["lon"], a["lat"])
        x2, y2 = px(b["lon"], b["lat"])
        draw.line(
            [(x1 * scale_x, y1 * scale_y), (x2 * scale_x, y2 * scale_y)],
            fill=(120, 95, 55, 150),
            width=2,
        )

    # 据点
    for n in data["nodes"]:
        x, y = px(n["lon"], n["lat"])
        x *= scale_x
        y *= scale_y
        col = COLORS.get(n["type"], (0, 0, 0))
        r = 9 if n["type"] == "city" else 6
        if n["type"] == "city":
            draw.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=(250, 245, 230), width=2)
        elif n["type"] == "site":
            draw.polygon([(x, y - r - 2), (x + r + 1, y), (x, y + r + 2), (x - r - 1, y)],
                         fill=col, outline=(250, 245, 230))
        elif n["type"] == "fort":
            draw.rectangle([x - r, y - r, x + r, y + r], fill=col, outline=(250, 245, 230), width=2)
        else:
            draw.regular_polygon((x, y, r + 1), 3, fill=col, outline=(250, 245, 230))

        label = n["name"]
        bbox = draw.textbbox((0, 0), label, font=f_mid)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.text((x - tw / 2, y + r + 3), label, font=f_mid,
                  fill=(38, 28, 16), stroke_width=3, stroke_fill=(250, 245, 230))

    # 图例
    lx, ly = 24, H - 150
    draw.rectangle([lx - 10, ly - 10, lx + 300, ly + 128], fill=(250, 245, 230, 215),
                   outline=(120, 95, 55), width=2)
    draw.text((lx, ly - 4), "据点类型", font=f_big, fill=(60, 42, 20))
    for i, (t, c) in enumerate(COLORS.items()):
        yy = ly + 34 + i * 24
        draw.ellipse([lx + 4, yy + 3, lx + 16, yy + 15], fill=c)
        draw.text((lx + 26, yy), f"{NAMES[t]}（{t}）", font=f_mid, fill=(60, 42, 20))
    draw.text((lx + 150, ly + 34), f"共 {len(data['nodes'])} 点", font=f_mid, fill=(60, 42, 20))
    draw.text((lx + 150, ly + 58), f"道路 {len(data['roads'])} 条", font=f_mid, fill=(60, 42, 20))
    draw.text((lx + 150, ly + 82), "底图：神州舆图（艺术稿）", font=f_small, fill=(90, 70, 45))

    base.save(OUT, "PNG")
    print(f"已输出 {OUT}（{base.size[0]}x{base.size[1]}）")

    # 统计：有多少点落在底图范围内
    outside = []
    for n in data["nodes"]:
        x, y = px(n["lon"], n["lat"])
        if not (0 <= x <= VIEW_W and 0 <= y <= VIEW_H):
            outside.append((n["name"], round(x), round(y)))
    if outside:
        print("越界的据点：")
        for o in outside:
            print("  ", o)
    else:
        print("全部据点在坐标空间内")


if __name__ == "__main__":
    sys.exit(main())
