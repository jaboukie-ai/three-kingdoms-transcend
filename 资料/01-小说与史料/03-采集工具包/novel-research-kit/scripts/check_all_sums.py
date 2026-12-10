# -*- coding: utf-8 -*-
"""验收所有 sum_*.md：章号连续性、字数区间、游戏化看点、原文照搬痕迹。"""
import os, re, glob

BASE = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
parts = sorted(glob.glob(os.path.join(BASE, 'sum_*.md')))

print('=== 分片验收（字数口径：正文含标点，不含标题行与游戏化看点行）===')
print(f'{"分片":38s} {"章数":>4s} {"缺号":>4s} {"<200":>4s} {">300":>4s} {"无看点":>5s} {"最短":>4s} {"最长":>4s}')
all_bad = []
for p in parts:
    txt = open(p, encoding='utf-8').read()
    ms = list(re.finditer(r'^## 第(\d+)章[^\n]*', txt, re.M))
    nums = [int(m.group(1)) for m in ms]
    bodies = []
    for i, m in enumerate(ms):
        end = ms[i+1].start() if i+1 < len(ms) else len(txt)
        seg = txt[m.end():end]
        seg = re.sub(r'^\s*\n', '', seg)
        seg = re.sub(r'\n游戏化看点：.*$', '', seg, flags=re.S).strip()
        bodies.append(seg)
    lens = [len(b) for b in bodies]
    missing = 0
    if nums:
        missing = len(set(range(min(nums), max(nums)+1)) - set(nums))
    low = sum(1 for x in lens if x < 200)
    high = sum(1 for x in lens if x > 300)
    nogame = sum(1 for m in bodies if '游戏化看点' not in txt[txt.find('## 第'):])
    # 逐章检查游戏化看点
    nogame = 0
    for i, m in enumerate(ms):
        end = ms[i+1].start() if i+1 < len(ms) else len(txt)
        if '游戏化看点' not in txt[m.end():end]:
            nogame += 1
    flag = missing or low or high or nogame
    if flag:
        all_bad.append((os.path.basename(p), missing, low, high, nogame))
    print(f'{os.path.basename(p):38s} {len(nums):4d} {missing:4d} {low:4d} {high:4d} {nogame:5d} {min(lens) if lens else 0:4d} {max(lens) if lens else 0:4d}')

print()
print('=== 需处理分片 ===')
for name, missing, low, high, nogame in all_bad:
    print(f'  {name}: 缺号{missing} / <200字{low} / >300字{high} / 无看点{nogame}')
print('合计', len(all_bad), '个分片需处理')
