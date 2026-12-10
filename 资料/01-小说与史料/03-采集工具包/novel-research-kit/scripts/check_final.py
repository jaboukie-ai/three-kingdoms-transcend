# -*- coding: utf-8 -*-
"""最终合集验收：统计作品数/总章数，检查每章字数、连续性与格式。"""
import os, re

OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\02-网文研究资料\剧情大纲\起点三国穿越小说_免费章节剧情总结.md'
txt = open(OUT, encoding='utf-8').read()

books = list(re.finditer(r'^## 《(.+?)》$', txt, re.M))
print('=== 最终合集验收 ===')
print('文件大小 %.2f KB' % (os.path.getsize(OUT)/1024))
print('收录作品', len(books), '部')

total = 0
bad = []
for i, bm in enumerate(books):
    start = bm.end()
    end = books[i+1].start() if i+1 < len(books) else len(txt)
    seg = txt[start:end]
    ms = list(re.finditer(r'^## 第(\d+)章[^\n]*', seg, re.M))
    nums = [int(m.group(1)) for m in ms]
    lens = []
    nogame = 0
    for j, m in enumerate(ms):
        e = ms[j+1].start() if j+1 < len(ms) else len(seg)
        body = seg[m.end():e]
        pure = re.sub(r'\n游戏化看点：.*$', '', body, flags=re.S).strip()
        lens.append(len(pure))
        if '游戏化看点' not in body:
            nogame += 1
    missing = len(set(range(min(nums), max(nums)+1)) - set(nums)) if nums else 0
    low = sum(1 for x in lens if x < 200)
    high = sum(1 for x in lens if x > 300)
    total += len(nums)
    flag = '  ' if not (missing or low or high or nogame) else '⚠️'
    print(f'{flag} {bm.group(1)[:24]:26s} {len(nums):4d}章 缺号{missing} <200:{low} >300:{high} 无看点{nogame} 字数{min(lens) if lens else 0}-{max(lens) if lens else 0}')
    if missing or low or high or nogame:
        bad.append(bm.group(1))

print()
print('总章节', total)
print('问题作品', len(bad), bad if bad else '（无）')
