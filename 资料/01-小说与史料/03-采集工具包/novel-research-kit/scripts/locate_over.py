# -*- coding: utf-8 -*-
"""定位最终合集里字数 >300 的具体章节。"""
import re
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\02-网文研究资料\剧情大纲\起点三国穿越小说_免费章节剧情总结.md'
txt = open(OUT, encoding='utf-8').read()
books = list(re.finditer(r'^## 《(.+?)》$', txt, re.M))
for i, bm in enumerate(books):
    start = bm.end()
    end = books[i+1].start() if i+1 < len(books) else len(txt)
    seg = txt[start:end]
    ms = list(re.finditer(r'^## 第(\d+)章[^\n]*', seg, re.M))
    for j, m in enumerate(ms):
        e = ms[j+1].start() if j+1 < len(ms) else len(seg)
        body = seg[m.end():e]
        pure = re.sub(r'\n游戏化看点：.*$', '', body, flags=re.S).strip()
        if len(pure) > 300:
            head = seg[m.start():m.end()]
            print(f'{bm.group(1)} | {head} | {len(pure)}字')
