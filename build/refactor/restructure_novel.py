# -*- coding: utf-8 -*-
"""小说资料库重构脚本（一次性，2026-12-09）。

做四件事：
1. 记录重构前全部文件的 SHA256 清单（供事后核对，确保不丢文件）。
2. 在 小说_new/ 下按「分类 -> 书 -> 分卷」重建目录，整本原文原样保留。
3. 把每本书按原书卷/回拆成单篇 Markdown（正文逐字保留），并生成每本书的 README。
4. 生成 catalog.json 与顶层 README/书目总表。

脚本只复制，不删除任何源文件；源目录 小说/ 在核对通过后才由外层命令替换。
"""
import hashlib
import json
import os
import re
import shutil
import sys

SRC = r'D:\sanguochuanyuelu\小说'
DST = r'D:\sanguochuanyuelu\小说_new'
BUILD = r'D:\sanguochuanyuelu\build\refactor'

TODAY = '2026-12-09'

# ---------------------------------------------------------------------------
# 书目元数据：grouping 是 01-公版原典/ 下的分类目录
# ---------------------------------------------------------------------------
BOOKS = [
    dict(id='sanguo-yanyi', title='三国演义', grouping='01-演义', unit='回',
         author='明·罗贯中', era='明', genre='历史演义（文学创作，非信史）',
         source='sanguo.5000yan.com', chars_note='全 120 回',
         notes='桃园结义、黄巾之乱、三顾茅庐等场面的文学底本。写人物小传时注意与《三国志》区分：演义情节不可当史实。'),
    dict(id='sanguozhi', title='三国志', grouping='02-正史', unit='卷',
         author='西晋·陈寿 撰，南朝宋·裴松之 注', era='西晋', genre='纪传体断代史（正史）',
         source='wenshuoge.com', chars_note='全 65 卷',
         notes='三国人物与事件的第一手正史骨架。裴注含大量补充史料。'),
    dict(id='houhanshu', title='后汉书', grouping='02-正史', unit='卷',
         author='南朝宋·范晔', era='南朝宋', genre='纪传体断代史（正史）',
         source='wenshuoge.com', chars_note='全 130 卷',
         notes='东汉一朝正史，汉末群雄（曹操、袁绍、刘表等）早年事迹的官方底本。'),
    dict(id='zizhitongjian', title='资治通鉴', grouping='03-编年·方志·辑佚', unit='卷',
         author='北宋·司马光 主编', era='北宋', genre='编年体通史',
         source='wenshuoge.com', chars_note='全 310 卷',
         notes='编年体，按时间线还原事件先后最方便；只取汉末三国相关卷即可，不必通读。'),
    dict(id='houhanji', title='后汉纪', grouping='03-编年·方志·辑佚', unit='卷',
         author='东晋·袁宏', era='东晋', genre='编年体东汉史',
         source='wenshuoge.com', chars_note='全 33 卷',
         notes='与《后汉书》互为参照的编年体东汉史。'),
    dict(id='dongguan-hanji', title='东观汉记', grouping='03-编年·方志·辑佚', unit='卷',
         author='东汉官修（多人）', era='东汉', genre='官修纪传体史书（辑佚）',
         source='wenshuoge.com', chars_note='全 25 卷',
         notes='东汉起居注与列传辑佚，可补三国人物先世与家世背景。'),
    dict(id='houhanshu-buyi', title='后汉书补逸', grouping='03-编年·方志·辑佚', unit='卷',
         author='清·姚之骃 辑', era='清', genre='辑佚',
         source='wenshuoge.com', chars_note='全 24 卷',
         notes='《后汉书》散佚条文辑本，含汉末人物佚闻。'),
    dict(id='huayang-guozhi', title='华阳国志', grouping='03-编年·方志·辑佚', unit='卷',
         author='东晋·常璩', era='东晋', genre='地方志',
         source='wenshuoge.com', chars_note='全 14 卷',
         notes='巴蜀史地与人物，补《三国志》蜀汉之缺；荆益地理与蜀汉人物素材。'),
    dict(id='hanmo-yingxiongji', title='汉末英雄记', grouping='04-野史·笔记', unit='卷',
         author='东汉末·王粲', era='东汉末', genre='野史/人物传记辑本',
         source='wenshuoge.com', chars_note='全 1 卷',
         notes='汉末群雄第一手传记辑本，三国人物性格细节的核心野史来源。'),
    dict(id='jiuzhou-chunqiu', title='九州春秋', grouping='04-野史·笔记', unit='卷',
         author='西晋·司马彪', era='西晋', genre='野史辑本',
         source='wenshuoge.com', chars_note='全 1 卷',
         notes='汉末九州史事辑本，多为三国人物轶闻。'),
    dict(id='hanjin-chunqiu', title='汉晋春秋', grouping='04-野史·笔记', unit='卷',
         author='东晋·习凿齿', era='东晋', genre='野史（编年，蜀汉正统）',
         source='wenshuoge.com', chars_note='全 3 卷',
         notes='以蜀汉为正统的汉末三国史，立场与《三国志》相异，适合做阵营叙事参考。'),
    dict(id='shishuo-xinyu', title='世说新语', grouping='04-野史·笔记', unit='篇',
         author='南朝宋·刘义庆', era='南朝宋', genre='笔记小说（轶事）',
         source='wenshuoge.com', chars_note='全 36 篇',
         notes='汉末三国名士言行片段，写人物台词与性情时最好用的一手素材。'),
    dict(id='soushenji', title='搜神记', grouping='04-野史·笔记', unit='卷',
         author='东晋·干宝', era='东晋', genre='志怪笔记',
         source='wenshuoge.com', chars_note='全 20 卷',
         notes='三国民间传说与谶纬故事，适合做奇遇、流言、怪谈类支线。'),
    dict(id='bowuzhi', title='博物志', grouping='04-野史·笔记', unit='卷',
         author='西晋·张华', era='西晋', genre='博物志怪笔记',
         source='wenshuoge.com', chars_note='全 11 卷',
         notes='三国时期地理物产与传闻，可用于道具、风物、异域设定。'),
    dict(id='xiangyang-qiji', title='襄阳耆旧记', grouping='05-传记·文集', unit='卷',
         author='东晋·习凿齿', era='东晋', genre='地方人物传记',
         source='wenshuoge.com', chars_note='全 5 卷',
         notes='汉末三国荆州人物传记，荆州线人物与地方势力参考。'),
    dict(id='gaoshizhuan', title='高士传', grouping='05-传记·文集', unit='卷',
         author='西晋·皇甫谧', era='西晋', genre='人物传记',
         source='wenshuoge.com', chars_note='全 4 卷',
         notes='上古至汉代隐逸高士，可作隐士、方士类配角原型。'),
    dict(id='zhugeliang-ji', title='诸葛亮集', grouping='05-传记·文集', unit='卷',
         author='蜀汉·诸葛亮 撰，清·张澍 辑', era='三国蜀汉', genre='文集',
         source='wenshuoge.com', chars_note='全 4 卷',
         notes='诸葛亮表奏、书信、兵法，诸葛亮相关剧情与台词的第一手依据。'),
]

# 非古籍资料：源文件 -> 目标子目录
DERIVED = [
    ('黄巾求生指南_前300章剧情大纲.md', '02-网文研究资料/剧情大纲',
     '《黄巾求生指南》前 300 章逐章梗概与游戏化建议（AI 整理，需核实）'),
    ('其他网络小说_剧情大纲.md', '02-网文研究资料/剧情大纲',
     '82 本三国穿越网文的前 50 章台账扩写（AI 整理，需核实）'),
    ('起点三国穿越小说_免费章节剧情总结.md', '02-网文研究资料/剧情大纲',
     '10 部起点/QQ 阅读公开免费章节的逐章总结（AI 整理，需核实）'),
    ('网络小说正版阅读清单.md', '02-网文研究资料/书单',
     '81 本当代网文的正版阅读入口清单（仅书目，无正文）'),
]

ARCHIVE_OLD_README = ('说明.md', '00-索引/存档/说明-2026-12-09.md')

TOOLKIT_SRC = 'novel-research-kit'
TOOLKIT_DST = '03-采集工具包/novel-research-kit'

SPLIT_MIN_CHARS = 0  # 全部分卷


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def read_text(path):
    with open(path, 'r', encoding='utf-8-sig', newline='') as f:
        return f.read()


def write_text(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def sanitize(name):
    name = re.sub(r'[\\/:*?"<>|\r\n\t]', ' ', name)
    name = name.replace('\u3000', ' ')
    name = re.sub(r'\s+', '-', name.strip())
    name = name.lstrip('●·. ')
    name = name.strip('.- ')
    return name[:60].rstrip('.- ')


SEP_RE = re.compile(r'(?m)^=+\s*$')
BLANK_RE = re.compile(r'\n{3,}')


def normalize(text):
    """去掉人工分隔线与多余空行，只用于核对拆分是否无损。"""
    text = SEP_RE.sub('', text)
    text = BLANK_RE.sub('\n\n', text)
    return text.strip('\n')


def split_book(text):
    """按 '## ' 标题拆书，返回 (preamble, [(heading, segment)])。segment 含标题行原文。"""
    pattern = re.compile(r'(?m)^##[ \t]*[^\n]*$')
    matches = list(pattern.finditer(text))
    if not matches:
        return text, []
    preamble = text[:matches[0].start()]
    segments = []
    for i, m in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        seg = text[m.start():end]
        heading = m.group(0)[2:].strip().lstrip('● ').strip()
        segments.append((heading, seg))
    return preamble, segments


def yaml_quote(s):
    return '"' + str(s).replace('\\', '\\\\').replace('"', '\\"') + '"'


def fmt_md_link(path):
    return '<' + path + '>' if (' ' in path or '(' in path) else path


def main():
    os.makedirs(BUILD, exist_ok=True)
    # 1) 先做全量清单
    manifest = []
    for root, dirs, files in os.walk(SRC):
        dirs.sort()
        for f in sorted(files):
            p = os.path.join(root, f)
            manifest.append({
                'rel': os.path.relpath(p, SRC).replace('\\', '/'),
                'size': os.path.getsize(p),
                'sha256': sha256(p),
            })
    write_text(os.path.join(BUILD, 'manifest_before.json'),
               json.dumps({'root': SRC, 'time': TODAY, 'files': manifest},
                          ensure_ascii=False, indent=1))
    print('manifest files:', len(manifest))

    if os.path.exists(DST):
        shutil.rmtree(DST)
    os.makedirs(DST)

    catalog_books = []
    total_parts = 0

    # 2) 古籍：复制整本 + 拆分 + 每本书 README
    for b in BOOKS:
        src_full = os.path.join(SRC, b['title'] + '.txt')
        if not os.path.isfile(src_full):
            src_full = os.path.join(SRC, '三国史料野史传记', b['title'] + '.txt')
        if not os.path.isfile(src_full):
            print('MISSING', b['title'])
            sys.exit(2)
        book_dir = os.path.join(DST, '01-公版原典', b['grouping'], b['title'])
        os.makedirs(book_dir, exist_ok=True)
        full_name = b['title'] + '.txt'
        shutil.copy2(src_full, os.path.join(book_dir, full_name))

        text = read_text(src_full)
        preamble, segments = split_book(text)
        rebuild = preamble + ''.join(s for _, s in segments)
        if normalize(rebuild) != normalize(text):
            print('SPLIT MISMATCH', b['title'])
            sys.exit(3)

        parts = []
        used = set()
        for idx, (heading, seg) in enumerate(segments, 1):
            base = sanitize(heading) or ('第%03d%s' % (idx, b['unit']))
            name = '%03d_%s.md' % (idx, base)
            if name.lower() in used:
                name = '%03d_%s-%d.md' % (idx, base, idx)
            used.add(name.lower())
            body = seg
            chars = len(body)
            fm = '\n'.join([
                '---',
                'book: ' + yaml_quote(b['title']),
                'section: ' + yaml_quote(heading),
                'index: %d' % idx,
                'total: %d' % len(segments),
                'author: ' + yaml_quote(b['author']),
                'genre: ' + yaml_quote(b['genre']),
                'source: ' + yaml_quote(b['source']),
                'license: "公有领域（Public Domain）"',
                'chars: %d' % chars,
                '---',
                '',
                '',
            ])
            part_path = os.path.join(book_dir, '分卷', name)
            write_text(part_path, fm + body)
            parts.append({'index': idx, 'heading': heading, 'file': '分卷/' + name, 'chars': chars})
        total_parts += len(parts)

        # 每本书的 README：书目信息 + 卷目录
        rel_book = '01-公版原典/%s/%s' % (b['grouping'], b['title'])
        lines = [
            '# ' + b['title'],
            '',
            '> ' + b['genre'] + ' ｜ ' + b['author'] + ' ｜ ' + b['chars_note'],
            '> 来源：' + b['source'] + ' ｜ 版权：公有领域 ｜ 全书字数：约 %s' % format(len(text), ','),
            '',
            '## 怎么用',
            '',
            '- 全书原文：[' + full_name + '](' + fmt_md_link(full_name) + ')，未做任何改动。',
            '- 按' + b['unit'] + '读：[`分卷/`](分卷)，一篇一个文件，正文逐字保留；文件开头的 `---` 只是一行元数据，正文从 `##` 标题开始。',
            '- 只想查某个片段时，先看下面的目录定位' + b['unit'] + '名，再读对应文件，不必读整本。',
            '',
            '## 内容定位',
            '',
            b['notes'],
            '',
            '## 目录（共 %d %s）' % (len(parts), b['unit']),
            '',
            '| # | ' + b['unit'] + '名 | 字数 | 文件 |',
            '| --- | --- | --- | --- |',
        ]
        for p in parts:
            lines.append('| %d | %s | %s | [%s](%s) |' % (
                p['index'], p['heading'].replace('|', '\\|'),
                format(p['chars'], ','), p['file'].split('/')[-1],
                fmt_md_link(p['file'])))
        lines.append('')
        lines.append('> 本目录与分卷文件由 `03-采集工具包/refactor` 流程生成；整本 `' + full_name + '` 为唯一权威原文，二者内容一致。')
        write_text(os.path.join(book_dir, 'README.md'), '\n'.join(lines))

        catalog_books.append({
            'id': b['id'],
            'title': b['title'],
            'author': b['author'],
            'era': b['era'],
            'genre': b['genre'],
            'reliability': 'primary' if b['grouping'] != '01-演义' else 'literature',
            'license': '公有领域',
            'source': b['source'],
            'collection': '01-公版原典/' + b['grouping'],
            'path': rel_book,
            'fullText': rel_book + '/' + full_name,
            'sections': {'count': len(parts), 'unit': b['unit'], 'dir': rel_book + '/分卷', 'readme': rel_book + '/README.md'},
            'chars': len(text),
            'bytes': os.path.getsize(src_full),
            'sha256': sha256(src_full),
            'notes': b['notes'],
        })

    # 3) 网文资料 + 旧说明归档
    for fname, subdir, desc in DERIVED:
        src = os.path.join(SRC, fname)
        if not os.path.isfile(src):
            print('MISSING', fname)
            sys.exit(4)
        dst_dir = os.path.join(DST, subdir)
        os.makedirs(dst_dir, exist_ok=True)
        shutil.copy2(src, os.path.join(dst_dir, fname))
        print('derived ->', subdir + '/' + fname)

    old_name, archive_rel = ARCHIVE_OLD_README
    src = os.path.join(SRC, old_name)
    if os.path.isfile(src):
        dst = os.path.join(DST, archive_rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)

    # 4) 工具包整体搬入
    src_kit = os.path.join(SRC, TOOLKIT_SRC)
    dst_kit = os.path.join(DST, TOOLKIT_DST)
    if os.path.isdir(src_kit):
        shutil.copytree(src_kit, dst_kit)

    print('books:', len(catalog_books), 'parts:', total_parts)
    with open(os.path.join(BUILD, 'catalog_books.json'), 'w', encoding='utf-8') as f:
        json.dump(catalog_books, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
