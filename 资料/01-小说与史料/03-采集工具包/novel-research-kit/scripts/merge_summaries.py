# -*- coding: utf-8 -*-
"""合并各子 Agent 产出的章节总结 md 文件，生成最终的起点三国穿越小说剧情总结合集。"""
import os, re, json, glob

BASE = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\02-网文研究资料\剧情大纲\起点三国穿越小说_免费章节剧情总结.md'

books = json.load(open(os.path.join(BASE, 'book_list.json'), encoding='utf-8'))
by_idx = {b['idx']: b for b in books}

# 查找所有 sum_*.md 分片
parts = sorted(glob.glob(os.path.join(BASE, 'sum_*.md')))
print('找到分片', len(parts))
for p in parts:
    print('  ', os.path.basename(p), os.path.getsize(p)//1024, 'KB')

# 按书分组：文件名 sum_<slug>_<start>_<end>.md
# 我们用 bookid 命名：sum_<bookid>_<start>_<end>.md
groups = {}
for p in parts:
    name = os.path.basename(p)[4:-3]  # 去掉 sum_ 和 .md
    m = re.match(r'(\d+)_(\d+)_(\d+)$', name)
    if m:
        bid, s, e = m.group(1), int(m.group(2)), int(m.group(3))
    elif name.startswith('wuren_'):
        # 第一本书的别名：sum_wuren_<start>_<end>.md
        mm = re.match(r'wuren_(\d+)_(\d+)$', name)
        if not mm:
            print('  跳过无法解析:', name)
            continue
        bid, s, e = '1036888441', int(mm.group(1)), int(mm.group(2))
    else:
        print('  跳过无法解析:', name)
        continue
    groups.setdefault(bid, []).append((s, e, p))

lines = []
lines.append('# 起点三国穿越小说·免费章节剧情总结合集')
lines.append('')
lines.append('> **整理说明**：本合集汇总多部起点三国穿越题材小说的**公开免费章节**剧情总结，'
             '供《三国穿越录》游戏策划参考。内容是对章节脉络的概括性整理，'
             '**非小说原文照搬**，不含任何付费章节正文。')
lines.append('>')
lines.append('> 每章 200-300 字，讲清核心事件、人物关系变化与情节推进作用，'
             '并附游戏化看点。免费章节范围以抓取时平台实际可完整阅读的正文为准'
             '（起点标注的免费章数可能因平台策略调整而变化）。')
lines.append('')
lines.append('__STAT__')
lines.append('')
lines.append('---')
lines.append('')

total_chapters = 0
book_titles = []
for b in books:
    bid = b['qidian_id']
    if bid not in groups:
        continue
    segs = sorted(groups[bid])
    contents = []
    for s, e, p in segs:
        txt = open(p, encoding='utf-8').read()
        # 去掉分片文件自己的标题与引言（取第一个 ## 之后的内容）
        idx = txt.find('\n## ')
        if idx >= 0:
            txt = txt[idx+1:]
        contents.append(txt.strip())
    body = '\n\n'.join(contents)
    nch = len(re.findall(r'^## 第', body, re.M))
    total_chapters += nch
    book_titles.append(b['title'])
    lines.append(f'## 《{b["title"]}》')
    lines.append('')
    qqsrc = os.path.join(BASE, f'qq_{bid}.json')
    src = 'QQ阅读公开章节页' if os.path.exists(qqsrc) else '起点公开免费章节'
    lines.append(f'作者：{b["author"]}　|　书号：{bid}　|　免费章节总结：{nch} 章　|　来源：{src}')
    if b.get('note'):
        lines.append('')
        lines.append(f'简介：{b["note"]}')
    lines.append('')
    lines.append(body)
    lines.append('')
    lines.append('---')
    lines.append('')
    print(f'{b["title"][:26]:28s} {nch} 章')

# 更新头部统计
lines = [f'共收录 {len(groups)} 部作品、{total_chapters} 章剧情总结。' if x == '__STAT__' else x for x in lines]

open(OUT, 'w', encoding='utf-8').write('\n'.join(lines))
print()
print('输出:', OUT)
print('大小 %.2f MB' % (os.path.getsize(OUT)/1024/1024))
print('作品', len(groups), '总章节', total_chapters)
