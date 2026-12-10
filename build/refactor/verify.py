# -*- coding: utf-8 -*-
"""重构后核对：文件不丢、分卷逐字无损、链接可解析。"""
import hashlib
import json
import os
import re
import sys

SRC = r'D:\sanguochuanyuelu\小说'
NEW = sys.argv[1] if len(sys.argv) > 1 else r'D:\sanguochuanyuelu\小说'
BUILD = r'D:\sanguochuanyuelu\build\refactor'

SEP_RE = re.compile(r'(?m)^=+\s*$')
BLANK_RE = re.compile(r'\n{3,}')


def normalize(t):
    t = SEP_RE.sub('', t)
    t = BLANK_RE.sub('\n\n', t)
    return t.strip('\n')


def read(p):
    with open(p, 'r', encoding='utf-8-sig') as f:
        return f.read()


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for c in iter(lambda: f.read(1 << 20), b''):
            h.update(c)
    return h.hexdigest()


def split_book(text):
    pat = re.compile(r'(?m)^##[ \t]*[^\n]*$')
    ms = list(pat.finditer(text))
    if not ms:
        return text, []
    pre = text[:ms[0].start()]
    segs = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(text)
        segs.append(text[m.start():end])
    return pre, segs


books = json.load(open(os.path.join(BUILD, 'catalog_books.json'), encoding='utf-8'))
manifest = json.load(open(os.path.join(BUILD, 'manifest_before.json'), encoding='utf-8'))

errors = []
checked = 0

# 1) 每个原文件都能在新树里找到同哈希副本
old_to_new = {}
for b in books:
    t = b['title']
    old_to_new[t + '.txt'] = os.path.join(NEW, b['fullText'].replace('/', os.sep))
    old_to_new['三国史料野史传记/' + t + '.txt'] = os.path.join(NEW, b['fullText'].replace('/', os.sep))

old_to_new.update({
    '黄巾求生指南_前300章剧情大纲.md': os.path.join(NEW, '02-网文研究资料', '剧情大纲', '黄巾求生指南_前300章剧情大纲.md'),
    '其他网络小说_剧情大纲.md': os.path.join(NEW, '02-网文研究资料', '剧情大纲', '其他网络小说_剧情大纲.md'),
    '起点三国穿越小说_免费章节剧情总结.md': os.path.join(NEW, '02-网文研究资料', '剧情大纲', '起点三国穿越小说_免费章节剧情总结.md'),
    '网络小说正版阅读清单.md': os.path.join(NEW, '02-网文研究资料', '书单', '网络小说正版阅读清单.md'),
    '说明.md': os.path.join(NEW, '00-索引', '存档', '说明-2026-12-09.md'),
})

for item in manifest['files']:
    rel = item['rel']
    newp = old_to_new.get(rel)
    if newp is None and rel.startswith('novel-research-kit/'):
        newp = os.path.join(NEW, '03-采集工具包', 'novel-research-kit', rel[len('novel-research-kit/'):].replace('/', os.sep))
    if newp is None:
        errors.append('NO MAPPING: ' + rel)
        continue
    if not os.path.isfile(newp):
        errors.append('MISSING: ' + rel + ' -> ' + newp)
        continue
    if sha(newp) != item['sha256'] and not rel.startswith('novel-research-kit/') and rel != '说明.md':
        errors.append('HASH DIFF: ' + rel)
    checked += 1

# 2) 分卷：逐篇拼回去必须等于原书（忽略分隔线与多余空行）
for b in books:
    book_dir = os.path.join(NEW, b['path'].replace('/', os.sep))
    full = os.path.join(book_dir, b['title'] + '.txt')
    text = read(full)
    pre, segs = split_book(text)
    part_files = sorted(
        f for f in os.listdir(os.path.join(book_dir, '分卷')) if f.endswith('.md')
    )
    if len(part_files) != len(segs):
        errors.append('PART COUNT: %s %d != %d' % (b['title'], len(part_files), len(segs)))
        continue
    bodies = []
    for name in part_files:
        pt = read(os.path.join(book_dir, '分卷', name))
        m = re.match(r'^---\n.*?\n---\n\n', pt, re.S)
        if not m:
            errors.append('FRONTMATTER: %s/%s' % (b['title'], name))
            continue
        bodies.append(pt[m.end():])
    if normalize(''.join(bodies)) != normalize(''.join(segs)):
        errors.append('CONTENT DIFF: ' + b['title'])

# 3) 每个 README 的相对链接都能落到真实文件
link_re = re.compile(r'\]\(<([^>]+)>\)|\]\(([^)\s]+)\)')
for root, dirs, files in os.walk(NEW):
    for f in files:
        if not f.endswith('.md'):
            continue
        p = os.path.join(root, f)
        txt = read(p)
        for m in link_re.finditer(txt):
            target = (m.group(1) or m.group(2)).split('#')[0]
            if not target or target.startswith('http') or ':' in target:
                continue
            dest = os.path.normpath(os.path.join(os.path.dirname(p), target))
            if not os.path.exists(dest):
                errors.append('BROKEN LINK: %s -> %s' % (os.path.relpath(p, NEW), target))

print('files checked:', checked, '/', len(manifest['files']))
print('errors:', len(errors))
for e in errors[:40]:
    print(' -', e)
if errors:
    sys.exit(1)
