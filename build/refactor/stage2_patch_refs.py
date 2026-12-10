# -*- coding: utf-8 -*-
"""第二阶段：更新所有因迁入 资料/ 而失效的路径引用。"""
import io
import os

ROOT = r'D:\sanguochuanyuelu'

FILES = {
    r'.dsh\skills\taiko5-observe\SKILL.md': [
        ('D:\\sanguochuanyuelu\\docs\\太阁5体验记录', 'D:\\sanguochuanyuelu\\资料\\04-过程记录\\太阁5体验记录'),
        ('docs/太阁5体验记录', '资料/04-过程记录/太阁5体验记录'),
    ],
    r'资料\04-过程记录\太阁5体验记录\record.ps1': [
        ('D:\\sanguochuanyuelu\\docs\\太阁5体验记录', 'D:\\sanguochuanyuelu\\资料\\04-过程记录\\太阁5体验记录'),
    ],
    r'资料\04-过程记录\太阁5体验记录\step.ps1': [
        ('D:\\sanguochuanyuelu\\docs\\太阁5体验记录', 'D:\\sanguochuanyuelu\\资料\\04-过程记录\\太阁5体验记录'),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\fetch_wenshuoge.py': [
        ("ROOT = r'D:\\sanguochuanyuelu\\小说'", "ROOT = r'D:\\sanguochuanyuelu\\资料\\01-小说与史料'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\fetch_sanguo_sources.py': [
        ("ROOT = r'D:\\sanguochuanyuelu\\小说'", "ROOT = r'D:\\sanguochuanyuelu\\资料\\01-小说与史料'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\fix_two_books.py': [
        ("ROOT = r'D:\\sanguochuanyuelu\\小说'", "ROOT = r'D:\\sanguochuanyuelu\\资料\\01-小说与史料'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\merge_zztj.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\01-公版原典", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\01-公版原典"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\fetch_sanguoyanyi.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\01-公版原典", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\01-公版原典"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\merge_summaries.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\02-网文研究资料", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\02-网文研究资料"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\check_final.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\02-网文研究资料", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\02-网文研究资料"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\locate_over.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\02-网文研究资料", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\02-网文研究资料"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\build_reading_list.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\02-网文研究资料", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\02-网文研究资料"),
        ("SRC = r'D:\\sanguochuanyuelu\\AI生成的参考资料\\穿越三国游戏素材全集.md'",
         "SRC = r'D:\\sanguochuanyuelu\\资料\\02-AI参考资料\\03-题材素材\\穿越三国游戏素材全集.md'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\extract_outline.py': [
        ("r'D:\\sanguochuanyuelu\\小说\\02-网文研究资料", "r'D:\\sanguochuanyuelu\\资料\\01-小说与史料\\02-网文研究资料"),
        ("SRC = r'D:\\sanguochuanyuelu\\AI生成的参考资料\\穿越三国游戏素材全集.md'",
         "SRC = r'D:\\sanguochuanyuelu\\资料\\02-AI参考资料\\03-题材素材\\穿越三国游戏素材全集.md'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\scripts\extract_books.py': [
        ("SRC = r'D:\\sanguochuanyuelu\\AI生成的参考资料\\穿越三国游戏素材全集.md'",
         "SRC = r'D:\\sanguochuanyuelu\\资料\\02-AI参考资料\\03-题材素材\\穿越三国游戏素材全集.md'"),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\README.md': [
        ('D:\\sanguochuanyuelu\\小说', 'D:\\sanguochuanyuelu\\资料\\01-小说与史料'),
    ],
    r'资料\01-小说与史料\03-采集工具包\novel-research-kit\SKILL.md': [
        ('D:\\sanguochuanyuelu\\小说', 'D:\\sanguochuanyuelu\\资料\\01-小说与史料'),
    ],
    r'资料\01-小说与史料\03-采集工具包\README.md': [
        ('python 小说\\03-采集工具包\\split_book.py 原书.txt 小说\\01-公版原典\\<分类>\\<书名>',
         'python 资料\\01-小说与史料\\03-采集工具包\\split_book.py 原书.txt 资料\\01-小说与史料\\01-公版原典\\<分类>\\<书名>'),
    ],
    r'资料\03-设计草稿\三国地图\地图说明.md': [
        ('`游戏开发设想草稿/微信图片_20261207185314_3_33.jpg`',
         '`资料/03-设计草稿/参考图/微信图片_20261207185314_3_33.jpg`'),
        ('`小说/01-公版原典/`', '`资料/01-小说与史料/01-公版原典/`'),
    ],
    r'资料\01-小说与史料\catalog.json': [
        ('"root": "小说"', '"root": "资料/01-小说与史料"'),
    ],
}

for rel, pairs in FILES.items():
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p):
        raise SystemExit('MISSING FILE: ' + rel)
    t = io.open(p, encoding='utf-8').read()
    for old, new in pairs:
        if old not in t:
            raise SystemExit('NOT FOUND in %s: %r' % (rel, old[:70]))
        t = t.replace(old, new)
    io.open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', rel)
print('DONE')
