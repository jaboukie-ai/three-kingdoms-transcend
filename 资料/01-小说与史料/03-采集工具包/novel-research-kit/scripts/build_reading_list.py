# -*- coding: utf-8 -*-
"""从 AI 参考资料中提取网络小说书单，生成带正版阅读入口的清单（不下载任何正文）。"""
import re, os

SRC = r'D:\sanguochuanyuelu\资料\02-AI参考资料\03-题材素材\穿越三国游戏素材全集.md'
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\02-网文研究资料\书单\网络小说正版阅读清单.md'

lines = open(SRC, encoding='utf-8').read().split('\n')

# 按章节标题划分平台归属
SECTIONS = [
    (56, 114, '起点中文网'),
    (114, 164, '番茄小说'),
    (164, 176, '飞卢小说网'),
    (176, 196, '八一中文网/免费站（注意：多为盗版聚合站，建议转正版平台）'),
    (196, 297, '黄巾题材专题'),
]

BOOKS = []


def clean(s):
    s = re.sub(r'\*\*', '', s).strip()
    s = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', s)  # 去掉 markdown 链接
    return s.strip()


for start, end, platform in SECTIONS:
    for i in range(start - 1, min(end - 1, len(lines))):
        line = lines[i]
        if not line.startswith('|'):
            continue
        cells = [clean(c) for c in line.strip().strip('|').split('|')]
        if len(cells) < 3:
            continue
        if cells[0] in ('书名', '') or set(cells[0]) <= set('-: '):
            continue
        # 跳过非书目表格（状态行等）
        if cells[0] in ('状态', '项目', '别名', '作者', '平台', '金手指', '类型', '题材', '类别'):
            continue
        if cells[1] in ('代表作品', '作者', '书名', '平台'):
            continue
        title = cells[0]
        author = cells[1] if len(cells) > 1 else ''
        # 排除非书目表格（套路分类表等）：作者列含书名号，或作者为空/占位
        if '《' in author or '》' in author or not author or author in ('—', '-'):
            continue
        if any(k in title for k in ('流', '系统', '视角', '题材')) and len(title) < 14 and '三国' not in title:
            continue
        # 判断列结构：有平台列的是 5 列，否则 4 列
        if len(cells) >= 5 and cells[2] in ('起点', '番茄', '飞卢', '八一中文网'):
            plat = {'起点': '起点中文网', '番茄': '番茄小说', '飞卢': '飞卢小说网',
                    '八一中文网': '八一中文网/免费站'}[cells[2]]
            status = cells[3]
            desc = cells[4]
        else:
            plat = platform
            status = cells[2] if len(cells) > 2 else ''
            desc = cells[3] if len(cells) > 3 else ''
        if not title or len(title) > 60:
            continue
        BOOKS.append({'title': title, 'author': author, 'platform': plat,
                      'status': status, 'desc': desc})

# 书名规范化去重（去别名括注）
def key(b):
    t = re.sub(r'[（(].*?[)）]', '', b['title'])
    t = re.sub(r'[^一-龥A-Za-z0-9]', '', t)
    return t

seen = {}
for b in BOOKS:
    k = key(b)
    if not k:
        continue
    if k in seen:
        # 保留信息更全的
        if len(b['desc']) > len(seen[k]['desc']):
            seen[k] = b
    else:
        seen[k] = b

books = list(seen.values())

# 平台统计
from collections import Counter
cnt = Counter(b['platform'] for b in books)

PORTALS = {
    '起点中文网': 'https://www.qidian.com/',
    '番茄小说': 'https://fanqienovel.com/',
    '飞卢小说网': 'https://www.faloo.com/',
    '八一中文网/免费站（注意：多为盗版聚合站，建议转正版平台）': 'https://www.qidian.com/',
}

out = []
out.append('# 网络小说正版阅读清单')
out.append('')
out.append('> 来源：AI 生成的参考资料《穿越三国游戏素材全集.md》书单，未经逐条核实。')
out.append('> 本清单**只提供书目与正版阅读入口，不含任何正文下载**。')
out.append('> 这些都是仍在版权保护期内的当代网文，请通过正版渠道阅读。')
out.append('')
out.append(f'共收录 **{len(books)}** 本（已按书名去重）。平台分布：' +
           '、'.join(f'{k} {v} 本' for k, v in cnt.most_common()))
out.append('')
out.append('## 正版阅读入口')
out.append('')
out.append('| 平台 | 入口 | 说明 |')
out.append('| --- | --- | --- |')
out.append('| 起点中文网 | https://www.qidian.com/ | 大部分书目在此，网页/App 搜索书名 |')
out.append('| 番茄小说 | https://fanqienovel.com/ | 免费阅读+广告模式，App 搜书名 |')
out.append('| QQ阅读 | https://www.qqread.com/ | 阅文系，可搜到多数起点书 |')
out.append('| 微信读书 | https://weread.qq.com/ | 部分书有上架 |')
out.append('| 飞卢小说网 | https://www.faloo.com/ | 飞卢系书目正版站 |')
out.append('')
out.append('> 八一中文网等免费站多为盗版聚合站，资料本身已提示版权与安全风险，'
           '建议不要在那些站点下载 TXT。')
out.append('')
out.append('## 书目明细')
out.append('')

# 按平台分组输出
groups = {}
for b in books:
    groups.setdefault(b['platform'], []).append(b)

for plat, bs in sorted(groups.items(), key=lambda x: -len(x[1])):
    out.append(f'### {plat}（{len(bs)} 本）')
    out.append('')
    out.append('| 书名 | 作者 | 状态/体量 | 核心设定与看点 |')
    out.append('| --- | --- | --- | --- |')
    for b in bs:
        def cell(s):
            return s.replace('|', '｜').replace('\n', ' ')
        out.append(f'| {cell(b["title"])} | {cell(b["author"])} | {cell(b["status"])} | {cell(b["desc"][:120])} |')
    out.append('')

out.append('---')
out.append('')
out.append('## 说明')
out.append('')
out.append('- 书名、作者、状态均来自 AI 生成的参考资料，**未经逐条核实**，可能存在错误或同书异名。')
out.append('- 资料中部分条目已标注同书异名（如《赤旗天下》=《赤色洪流》），本清单尽量保留原始书名。')
out.append('- 想读某一本，请复制书名到上述正版平台搜索框；不要在免费下载站获取 TXT。')
out.append('- 与本书单配套的《三国演义》《三国志》《后汉书》《资治通鉴》为公版古籍，全文已下载在同目录下。')

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))

print('books:', len(books))
for k, v in cnt.most_common():
    print(' ', k, v)
print('size:', os.path.getsize(OUT))
print('OUT:', OUT)
