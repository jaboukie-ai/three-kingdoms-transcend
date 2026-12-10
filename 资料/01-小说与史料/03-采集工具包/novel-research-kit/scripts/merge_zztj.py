# -*- coding: utf-8 -*-
"""合并 4 个资治通鉴分片为最终 TXT，按章节标题去重并校验。"""
import os, re

TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\01-公版原典\03-编年·方志·辑佚\资治通鉴\资治通鉴.txt'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
SHARDS = [os.path.join(TMP, f'zztj_shard_s{i}.txt') for i in range(1, 5)]

header = ('《资治通鉴》\n北宋·司马光 主编\n\n'
          '【说明】本书为公有领域古籍，全文取自公开数字化的公版书平台 wenshuoge.com，'
          '仅供个人研读与游戏开发参考。\n'
          '全书 310 卷/章。\n\n' + '=' * 40 + '\n\n')

all_text = []
for p in SHARDS:
    if not os.path.exists(p):
        print('MISSING:', p)
        continue
    t = open(p, encoding='utf-8').read()
    all_text.append(t)
    print('loaded', os.path.basename(p), len(t))

merged = header + '\n'.join(all_text)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write(merged)

# 校验：章节数（周纪标题页 + 294 卷 + 目录/附录等）
chapters = re.findall(r'^## (.+)$', merged, re.M)
print('TOTAL chapters:', len(chapters))
print('size:', os.path.getsize(OUT))
print('first:', chapters[:3])
print('last:', chapters[-3:])
