# -*- coding: utf-8 -*-
"""生成 catalog.json、00-索引/书目总表.md、分类 README。"""
import hashlib
import json
import os

NEW = r'D:\sanguochuanyuelu\小说_new'
BUILD = r'D:\sanguochuanyuelu\build\refactor'
TODAY = '2026-12-09'

books = json.load(open(os.path.join(BUILD, 'catalog_books.json'), encoding='utf-8'))

DERIVED = [
    dict(id='outline-huangjin', title='黄巾求生指南_前300章剧情大纲.md',
         path='02-网文研究资料/剧情大纲/黄巾求生指南_前300章剧情大纲.md',
         type='逐章剧情大纲', coverage='《黄巾求生指南》前 300 章',
         note='AI 生成的剧情还原与缩略，非原文照搬，供游戏策划参考'),
    dict(id='outline-others', title='其他网络小说_剧情大纲.md',
         path='02-网文研究资料/剧情大纲/其他网络小说_剧情大纲.md',
         type='台账扩写大纲', coverage='82 本三国穿越网文，718 个节点',
         note='基于资料台账字段重组，非逐章正文还原、非原文照搬'),
    dict(id='outline-qidian', title='起点三国穿越小说_免费章节剧情总结.md',
         path='02-网文研究资料/剧情大纲/起点三国穿越小说_免费章节剧情总结.md',
         type='免费章节总结', coverage='10 部作品，742 章公开免费章节',
         note='对平台公开免费章节的概括性整理，不含付费章节正文'),
    dict(id='reading-list', title='网络小说正版阅读清单.md',
         path='02-网文研究资料/书单/网络小说正版阅读清单.md',
         type='书单', coverage='81 本当代网文的正版入口',
         note='仅书目与正版链接，无任何正文'),
]


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for c in iter(lambda: f.read(1 << 20), b''):
            h.update(c)
    return h.hexdigest()


def read(p):
    with open(p, 'r', encoding='utf-8-sig') as f:
        return f.read()


def num(n):
    return format(n, ',')


for d in DERIVED:
    p = os.path.join(NEW, d['path'].replace('/', os.sep))
    t = read(p)
    d['chars'] = len(t)
    d['bytes'] = os.path.getsize(p)
    d['sha256'] = sha(p)
    d['license'] = '非原文照搬（梗概/书单）'
    d['reliability'] = 'ai-derived'

GROUPS = [
    ('01-演义', '演义', '文学作品，不是史实。找名场面的文学写法、台词腔调、情节顺序。'),
    ('02-正史', '正史', '纪传体正史，人物与事件的第一手骨架。写人物小传优先用这里，并注明卷名。'),
    ('03-编年·方志·辑佚', '编年·方志·辑佚', '编年史、地方志、辑佚。核对事件先后、地理与蜀汉/荆州细节。'),
    ('04-野史·笔记', '野史·笔记', '野史与笔记小说。人物性情、轶事、志怪奇遇的素材，可信度低于正史。'),
    ('05-传记·文集', '传记·文集', '人物传记与文集。配角原型、地方人物、诸葛亮第一手文字。'),
]

by_group = {}
for b in books:
    by_group.setdefault(b['collection'].split('/')[-1], []).append(b)

# ---------- catalog.json ----------
catalog = {
    'schema': 'novel-library/1',
    'generatedAt': TODAY,
    'root': '小说',
    'readme': 'README.md',
    'summary': '《三国穿越录》剧情开发用的小说与史料资料库：17 部公版古籍（%d 卷/篇，约 %s 字）+ 4 份网文研究资料 + 1 个采集工具包。' % (
        sum(b['sections']['count'] for b in books), num(sum(b['chars'] for b in books))),
    'howToUse': [
        '先读 README.md 的「按问题找资料」，再打开目录里对应那本书的 README.md 定位卷次，最后只读分卷/下那个文件。',
        '整本 <书名>.txt 是唯一权威原文；分卷/*.md 是逐字拆出的派生文件，开头 --- 之间是元数据。',
        '01-公版原典 可直接引用（注明书名+卷次）；02-网文研究资料 是 AI 整理，只作套路参考，引用须标「未核实」。',
    ],
    'collections': [
        {'id': '00', 'path': '00-索引', 'title': '索引与说明', 'description': '书目总表、来源与版权、旧版说明存档。'},
        {'id': '01', 'path': '01-公版原典', 'title': '公版原典', 'description': '公有领域古籍原文，按体裁分五类、每书独立目录、整本+分卷。'},
        {'id': '02', 'path': '02-网文研究资料', 'title': '网文研究资料', 'description': 'AI 整理的当代网文剧情梗概与正版书单，无原文。'},
        {'id': '03', 'path': '03-采集工具包', 'title': '采集工具包', 'description': 'novel-research-kit：抓取公版书、整理剧情大纲的脚本与踩坑记录。'},
    ],
    'groups': [{'path': g[0], 'title': g[1], 'description': g[2],
                'books': [b['title'] for b in by_group.get(g[0], [])]} for g in GROUPS],
    'books': [{k: b[k] for k in ('id', 'title', 'author', 'era', 'genre', 'reliability',
                                 'license', 'source', 'collection', 'path', 'fullText',
                                 'sections', 'chars', 'bytes', 'sha256', 'notes')} for b in books],
    'derived': [{k: d[k] for k in ('id', 'title', 'path', 'type', 'coverage', 'note',
                                   'license', 'reliability', 'chars', 'bytes', 'sha256')} for d in DERIVED],
    'tools': [{
        'path': '03-采集工具包/novel-research-kit',
        'title': 'novel-research-kit',
        'description': '小说资料收集与整理工具包：版权边界、站点解析、公版抓取、剧情大纲生成、免费章节总结流水线。',
        'readme': '03-采集工具包/novel-research-kit/README.md',
    }],
}
with open(os.path.join(NEW, 'catalog.json'), 'w', encoding='utf-8') as f:
    json.dump(catalog, f, ensure_ascii=False, indent=1)

# ---------- 00-索引/书目总表.md ----------
L = ['# 书目总表', '',
     '> 由 `catalog.json` 同一份数据生成。按体裁分类；「卷/篇」是该书在库里的分卷文件数。',
     '',
     '| 分类 | 书名 | 作者 / 时代 | 体裁 | 卷/篇 | 字数 | 入口 |',
     '| --- | --- | --- | --- | --- | --- | --- |']
for gpath, gtitle, _ in GROUPS:
    for b in by_group.get(gpath, []):
        link = '../' + b['path'] + '/README.md'
        L.append('| %s | %s | %s | %s | %d | %s | [%s](<%s>) |' % (
            gtitle, b['title'], b['author'], b['genre'], b['sections']['count'],
            num(b['chars']), b['title'], link))
L += ['', '## 网文研究资料（AI 整理，非原文）', '',
      '| 文件 | 类型 | 覆盖范围 | 字数 | 入口 |',
      '| --- | --- | --- | --- | --- |']
for d in DERIVED:
    L.append('| %s | %s | %s | %s | [%s](<../%s>) |' % (
        d['title'], d['type'], d['coverage'], num(d['chars']), d['title'], d['path']))
L += ['', '## 采集工具包', '',
      '- [novel-research-kit](<../03-采集工具包/novel-research-kit/README.md>)：公版书抓取、剧情大纲生成、免费章节总结的脚本与踩坑记录。', '']
with open(os.path.join(NEW, '00-索引', '书目总表.md'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(L))

# ---------- 01-公版原典/README.md ----------
L = ['# 公版原典（古籍原文）', '',
     '> 全部为公有领域古籍，直接取自公开数字化站点（文硕阁 wenshuoge.com、sanguo.5000yan.com），未改写。',
     '> 共 %d 部、%d 卷/篇、约 %s 字。整本原文与分卷文件内容一致，整本为准。' % (
         len(books), sum(b['sections']['count'] for b in books), num(sum(b['chars'] for b in books))),
     '',
     '## 分类与使用场景', '',
     '| 分类 | 收什么 | 什么时候用 |',
     '| --- | --- | --- |']
for gpath, gtitle, gdesc in GROUPS:
    names = '、'.join(b['title'] for b in by_group.get(gpath, []))
    L.append('| [%s](<%s>) | %s | %s |' % (gtitle, gpath, names, gdesc))
L += ['', '## 每本书的目录结构', '',
      '```text',
      '<分类>/<书名>/',
      '├── README.md      # 作者、体裁、来源、内容定位、全卷目录',
      '├── <书名>.txt     # 整本原文（唯一权威版本，未改动）',
      '└── 分卷/          # 按原书卷/回拆开的单篇，正文逐字保留',
      '```',
      '',
      '## 阅读纪律', '',
      '1. 先读具体书的 `README.md` 目录，定位到卷/回，再读 `分卷/` 下对应文件；不要整本通读。',
      '2. 引用时写清「书名·卷/回名」。演义情节（《三国演义》）不得当作史实写入人物小传。',
      '3. 分卷文件开头的 `---` 是元数据，正文从其后的 `##` 标题开始。',
      '4. 要改内容，只改整本 txt，再重新拆分；不要单独修改分卷文件。',
      '']
with open(os.path.join(NEW, '01-公版原典', 'README.md'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(L))
print('catalog + indexes written')
