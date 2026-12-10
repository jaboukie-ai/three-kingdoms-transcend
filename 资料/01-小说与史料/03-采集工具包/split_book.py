# -*- coding: utf-8 -*-
"""把一本公版古籍 TXT 拆成「整本 + 分卷/ + README.md」。

用法：
    python split_book.py <原文.txt> <目标目录> --title 三国志 --author "西晋·陈寿" \
        --genre "纪传体断代史" --unit 卷 --source wenshuoge.com [--notes "内容定位"]

约定（和资料库现有结构一致）：
- 原文按行首 `## ` 标题切分，标题行及其后正文逐字保留；
- 分卷文件名 `001_卷名.md`，开头 8 行 `---` 元数据，正文从 `##` 开始；
- 拆完会自检：把分卷正文拼回去，必须与原文一致（忽略 `====` 分隔线与多余空行），否则报错退出；
- 整本 TXT 原样复制为 `<目标目录>/<title>.txt`，作为唯一权威原文。
"""
import argparse
import os
import re
import shutil
import sys

SEP_RE = re.compile(r'(?m)^=+\s*$')
BLANK_RE = re.compile(r'\n{3,}')


def normalize(text):
    return BLANK_RE.sub('\n\n', SEP_RE.sub('', text)).strip('\n')


def sanitize(name):
    name = re.sub(r'[\\/:*?"<>|\r\n\t]', ' ', name).replace('\u3000', ' ')
    name = re.sub(r'\s+', '-', name.strip()).lstrip('●·. ').strip('.- ')
    return name[:60].rstrip('.- ')


def quote(s):
    return '"' + str(s).replace('\\', '\\\\').replace('"', '\\"') + '"'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('txt', help='公版古籍 TXT 原文')
    ap.add_argument('outdir')
    ap.add_argument('--title', required=True)
    ap.add_argument('--author', default='')
    ap.add_argument('--genre', default='')
    ap.add_argument('--unit', default='卷')
    ap.add_argument('--source', default='')
    ap.add_argument('--notes', default='')
    a = ap.parse_args()

    with open(a.txt, 'r', encoding='utf-8-sig', newline='') as f:
        text = f.read()

    pat = re.compile(r'(?m)^##[ \t]*[^\n]*$')
    ms = list(pat.finditer(text))
    if not ms:
        sys.exit('没有找到 `## ` 卷/回标题，无法拆分：' + a.txt)
    preamble = text[:ms[0].start()]
    segs = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(text)
        segs.append((m.group(0)[2:].strip().lstrip('● ').strip(), text[m.start():end]))

    os.makedirs(a.outdir, exist_ok=True)
    os.makedirs(os.path.join(a.outdir, '分卷'), exist_ok=True)
    shutil.copy2(a.txt, os.path.join(a.outdir, a.title + '.txt'))

    used = set()
    parts = []
    for idx, (heading, seg) in enumerate(segs, 1):
        name = '%03d_%s.md' % (idx, sanitize(heading) or ('第%03d%s' % (idx, a.unit)))
        if name.lower() in used:
            name = '%03d_%s-%d.md' % (idx, sanitize(heading), idx)
        used.add(name.lower())
        fm = '\n'.join([
            '---',
            'book: ' + quote(a.title),
            'section: ' + quote(heading),
            'index: %d' % idx,
            'total: %d' % len(segs),
            'author: ' + quote(a.author),
            'genre: ' + quote(a.genre),
            'source: ' + quote(a.source),
            'license: "公有领域（Public Domain）"',
            'chars: %d' % len(seg),
            '---',
            '',
            '',
        ])
        with open(os.path.join(a.outdir, '分卷', name), 'w', encoding='utf-8', newline='') as f:
            f.write(fm + seg)
        parts.append((idx, heading, name, len(seg)))

    # 自检：拼回去必须等于原文
    rebuilt = preamble + ''.join(seg for _, seg in segs)
    if normalize(rebuilt) != normalize(text):
        sys.exit('自检失败：分卷无法还原原文，已中止')
    check = []
    for idx, heading, name, chars in parts:
        with open(os.path.join(a.outdir, '分卷', name), 'r', encoding='utf-8-sig', newline='') as f:
            t = f.read()
        m = re.match(r'^---\n.*?\n---\n\n', t, re.S)
        if not m:
            sys.exit('自检失败：分卷缺少元数据 ' + name)
        check.append(t[m.end():])
    if normalize(''.join(check)) != normalize(''.join(seg for _, seg in segs)):
        sys.exit('自检失败：写出的分卷与原文不一致，已中止')

    lines = [
        '# ' + a.title, '',
        '> ' + a.genre + ' ｜ ' + a.author,
        '> 来源：' + a.source + ' ｜ 版权：公有领域 ｜ 全书字数：约 %s 字' % format(len(text), ','),
        '',
        '## 怎么用', '',
        '- 全书原文：[' + a.title + '.txt](' + a.title + '.txt)，未做任何改动。',
        '- 按' + a.unit + '读：[`分卷/`](分卷)，一篇一个文件，正文逐字保留；文件开头的 `---` 只是元数据，正文从 `##` 标题开始。',
        '- 只想查某个片段时，先看下面的目录定位' + a.unit + '名，再读对应文件，不必读整本。',
        '',
        '## 内容定位', '',
        a.notes or '（待补充：这本书讲什么、适合用来做什么。）',
        '',
        '## 目录（共 %d %s）' % (len(parts), a.unit), '',
        '| # | ' + a.unit + '名 | 字数 | 文件 |',
        '| --- | --- | --- | --- |',
    ]
    for idx, heading, name, chars in parts:
        lines.append('| %d | %s | %s | [%s](分卷/%s) |' % (
            idx, heading.replace('|', '\\|'), format(chars, ','), name, name))
    lines += ['', '> 分卷由 `split_book.py` 按原书' + a.unit + '次自动拆分；整本 `' + a.title + '.txt` 为唯一权威原文，二者内容一致。', '']
    with open(os.path.join(a.outdir, 'README.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines))

    print('OK: %s -> %d %s, 自检通过' % (a.outdir, len(parts), a.unit))


if __name__ == '__main__':
    main()
