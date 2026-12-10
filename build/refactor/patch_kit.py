# -*- coding: utf-8 -*-
"""更新 novel-research-kit 里的硬编码路径，指向重构后的资料库结构。"""
import io
import os
import re

KIT = r'D:\sanguochuanyuelu\小说_new\03-采集工具包\novel-research-kit'
ROOT = r'D:\sanguochuanyuelu\小说'

repl = {
    r'scripts\fetch_wenshuoge.py': [
        ("OUTDIR = r'D:\\sanguochuanyuelu\\小说'\n",
         "ROOT = r'" + ROOT + "'\n"
         "GROUP = {'三国志': '02-正史', '后汉书': '02-正史', '资治通鉴': '03-编年·方志·辑佚'}\n"),
    ],
    r'scripts\fetch_sanguo_sources.py': [
        ("输出到 D:\\sanguochuanyuelu\\小说\\三国史料野史传记\\",
         "输出到 小说\\01-公版原典\\<分类>\\<书名>\\（按 GROUP 归位）"),
        ("OUTDIR = r'D:\\sanguochuanyuelu\\小说\\三国史料野史传记'\n",
         "ROOT = r'" + ROOT + "'\n"
         "GROUP = {'华阳国志': '03-编年·方志·辑佚', '后汉纪': '03-编年·方志·辑佚',\n"
         "         '东观汉记': '03-编年·方志·辑佚', '后汉书补逸': '03-编年·方志·辑佚',\n"
         "         '汉末英雄记': '04-野史·笔记', '九州春秋': '04-野史·笔记',\n"
         "         '汉晋春秋': '04-野史·笔记', '世说新语': '04-野史·笔记',\n"
         "         '搜神记': '04-野史·笔记', '博物志': '04-野史·笔记',\n"
         "         '襄阳耆旧记': '05-传记·文集', '高士传': '05-传记·文集',\n"
         "         '诸葛亮集': '05-传记·文集'}\n"),
    ],
    r'scripts\fix_two_books.py': [
        ("OUTDIR = r'D:\\sanguochuanyuelu\\小说\\三国史料野史传记'\n",
         "ROOT = r'" + ROOT + "'\n"
         "GROUP = {'华阳国志': '03-编年·方志·辑佚', '东观汉记': '03-编年·方志·辑佚'}\n"),
    ],
    r'scripts\merge_zztj.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\资治通鉴.txt'",
         "OUT = r'" + ROOT + "\\01-公版原典\\03-编年·方志·辑佚\\资治通鉴\\资治通鉴.txt'"),
    ],
    r'scripts\fetch_sanguoyanyi.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\三国演义.txt'",
         "OUT = r'" + ROOT + "\\01-公版原典\\01-演义\\三国演义\\三国演义.txt'"),
    ],
    r'scripts\merge_summaries.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\起点三国穿越小说_免费章节剧情总结.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\剧情大纲\\起点三国穿越小说_免费章节剧情总结.md'"),
    ],
    r'scripts\check_final.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\起点三国穿越小说_免费章节剧情总结.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\剧情大纲\\起点三国穿越小说_免费章节剧情总结.md'"),
    ],
    r'scripts\locate_over.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\起点三国穿越小说_免费章节剧情总结.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\剧情大纲\\起点三国穿越小说_免费章节剧情总结.md'"),
    ],
    r'scripts\build_reading_list.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\网络小说正版阅读清单.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\书单\\网络小说正版阅读清单.md'"),
    ],
    r'scripts\extract_outline.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\黄巾求生指南_前300章剧情大纲.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\剧情大纲\\黄巾求生指南_前300章剧情大纲.md'"),
    ],
    r'scripts\generate_outlines.py': [
        ("OUT = r'D:\\sanguochuanyuelu\\小说\\其他网络小说_剧情大纲.md'",
         "OUT = r'" + ROOT + "\\02-网文研究资料\\剧情大纲\\其他网络小说_剧情大纲.md'"),
    ],
    'SKILL.md': [
        ("产物统一放在：`D:\\sanguochuanyuelu\\小说\\`（脚本内硬编码了此路径，换机器需改 `TMP` / `OUTDIR` 常量）。",
         "产物统一放在资料库 `D:\\sanguochuanyuelu\\小说\\`：\n\n"
         "- 公版书 → `01-公版原典/<分类>/<书名>/<书名>.txt`（脚本按 GROUP 表自动建目录）\n"
         "- 网文剧情大纲 / 书单 → `02-网文研究资料/剧情大纲/`、`02-网文研究资料/书单/`\n\n"
         "脚本内硬编码了路径，换机器需改 `ROOT`（或旧脚本的 `TMP` / `OUTDIR`）常量。"),
    ],
    'README.md': [
        ("- `OUTDIR`：产物输出目录（原为 `D:\\sanguochuanyuelu\\小说\\`）",
         "- `ROOT`：资料库根目录，默认 `D:\\sanguochuanyuelu\\小说`；公版书按 `GROUP` 表落到 `01-公版原典/<分类>/<书名>/`\n"
         "- `TMP`：临时工作目录（原为 WorkBuddy 的 `.tmp_fetch`）"),
    ],
}

# 给按书输出处补上建目录与分目录逻辑
extra = {
    r'scripts\fetch_wenshuoge.py': (
        "    outpath = os.path.join(OUTDIR, fname)\n",
        "    outdir = os.path.join(ROOT, '01-公版原典', GROUP[title], title)\n"
        "    os.makedirs(outdir, exist_ok=True)\n"
        "    outpath = os.path.join(outdir, fname)\n"),
    r'scripts\fetch_sanguo_sources.py': (
        "    outpath = os.path.join(OUTDIR, fname)\n",
        "    outdir = os.path.join(ROOT, '01-公版原典', GROUP.get(title, '04-野史·笔记'), title)\n"
        "    os.makedirs(outdir, exist_ok=True)\n"
        "    outpath = os.path.join(outdir, fname)\n"),
    r'scripts\fix_two_books.py': (
        "    outpath = os.path.join(OUTDIR, f'{title}.txt')\n",
        "    outdir = os.path.join(ROOT, '01-公版原典', GROUP[title], title)\n"
        "    os.makedirs(outdir, exist_ok=True)\n"
        "    outpath = os.path.join(outdir, f'{title}.txt')\n"),
}

for rel, pairs in repl.items():
    p = os.path.join(KIT, rel)
    t = io.open(p, encoding='utf-8').read()
    for old, new in pairs:
        if old not in t:
            raise SystemExit('NOT FOUND in %s: %r' % (rel, old[:60]))
        t = t.replace(old, new)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', rel)

for rel, (old, new) in extra.items():
    p = os.path.join(KIT, rel)
    t = io.open(p, encoding='utf-8').read()
    if old not in t:
        raise SystemExit('EXTRA NOT FOUND %s' % rel)
    t = t.replace(old, new)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched(outdir)', rel)

# 输出目录不存在时自动创建（merge/衍生脚本）
for rel in ['scripts\\merge_zztj.py', 'scripts\\fetch_sanguoyanyi.py']:
    p = os.path.join(KIT, rel)
    t = io.open(p, encoding='utf-8').read()
    anchor = 'SHARDS = ' if rel.endswith('merge_zztj.py') else 'BASE = '
    if 'os.makedirs(os.path.dirname(OUT), exist_ok=True)' not in t:
        t = t.replace(anchor, "os.makedirs(os.path.dirname(OUT), exist_ok=True)\n" + anchor, 1)
        io.open(p, 'w', encoding='utf-8', newline='\n').write(t)
        print('mkdir added', rel)
