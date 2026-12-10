# -*- coding: utf-8 -*-
"""从参考资料第二部分提取小说台账数据，供生成剧情大纲使用。
修复点：不同批次节点表列头不统一（章节/阶段/时间线），章节列可能是阿拉伯数字、
中文数字、'开篇'、'—' 等，改用表格上下文识别而非正则猜章节列。
"""
import re, json, os

SRC = r'D:\sanguochuanyuelu\资料\02-AI参考资料\03-题材素材\穿越三国游戏素材全集.md'
OUT = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch\books_data.json'

lines = open(SRC, encoding='utf-8').read().split('\n')
start, end = 275, 2114  # 第二部分范围

books = []
cur = None
uid = 0
table_mode = None  # 'info' | 'node' | None

def flush():
    global cur, table_mode
    if cur:
        books.append(cur)
    cur, table_mode = None, None

for i in range(start, end):
    l = lines[i]
    m = re.match(r'^####\s+(\d+)\.\s+(.+)', l)
    if m:
        flush()
        uid += 1
        cur = {'uid': uid, 'num': int(m.group(1)), 'title': m.group(2).strip(),
               'info': {}, 'core': '', 'nodes': [], 'complete': '', 'value': ''}
        continue
    if cur is None:
        continue

    # 表格模式切换：表头行决定后续行类型
    if l.startswith('|'):
        cells = [c.strip() for c in l.strip().strip('|').split('|')]
        if cells and cells[0] == '项目':
            table_mode = 'info'
            continue
        if cells and cells[0] in ('章节', '阶段', '时间线', '节点', '集数'):
            table_mode = 'node'
            continue
        # 分隔线跳过
        if cells and set(cells[0]) <= set('-: '):
            continue
        if table_mode == 'info' and len(cells) >= 2:
            cur['info'][cells[0]] = cells[1]
            continue
        if table_mode == 'node' and len(cells) >= 2:
            cur['nodes'].append({'chap': cells[0], 'plot': cells[1],
                                 'scene': cells[2] if len(cells) > 2 else '',
                                 'value': cells[3] if len(cells) > 3 else ''})
            continue
        # 无明确表头的表格行不收（避免误收"批次统计表"等汇总表）
        continue

    # 非表格行结束当前表格模式
    if l.strip() and not l.startswith('>'):
        table_mode = None

    if l.startswith('**核心设定**'):
        cur['core'] = l.replace('**核心设定**：', '').strip()
    if l.startswith('**基本信息**') and not cur['core']:
        cur['core'] = l.replace('**基本信息**：', '').strip()
    if l.startswith('**作者背书**'):
        cur['info']['作者背书'] = l.replace('**作者背书**：', '').strip()
    if l.startswith('**资料完整度**'):
        cur['complete'] = l.replace('**资料完整度**：', '').strip()
    if l.startswith('**游戏开发价值**'):
        cur['value'] = l.replace('**游戏开发价值**：', '').strip()

flush()

# 跳过别名条目（明确标注"非独立作品"）与黄巾求生指南（已有专门大纲）
alias = []
filtered = []
for b in books:
    if '黄巾求生指南' in b['title']:
        continue
    if '非独立作品' in b['core'] or '非独立作品' in ' '.join(b['info'].values()):
        alias.append(b['title'])
        continue
    filtered.append(b)
books = filtered

print('书籍数', len(books))
print('节点总数', sum(len(b['nodes']) for b in books))
print('无节点书籍', [(b['num'], b['title'][:25]) for b in books if not b['nodes']])
print('别名跳过', alias)
print('无核心设定', [b['num'] for b in books if not b['core']][:20])
bad = [(b['num'], n) for b in books for n in b['nodes'] if not n['plot']]
print('空剧情节点', len(bad))
# 检查重复编号
from collections import Counter
dup = {k: v for k, v in Counter(b['num'] for b in books).items() if v > 1}
print('重复编号', dup)

json.dump(books, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('saved', OUT, os.path.getsize(OUT))
