# -*- coding: utf-8 -*-
"""抓取三国相关公版史料/野史/人物传记（文硕阁公开 reader API），整理为 TXT。
输出到 小说/01-公版原典/<分类>/<书名>/（按 GROUP 归位）
支持断点续跑：已完成的书（txt 存在且非空）自动跳过。
"""
import json, re, html, subprocess, time, os, sys

TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
ROOT = r'D:\sanguochuanyuelu\资料\01-小说与史料'
GROUP = {'华阳国志': '03-编年·方志·辑佚', '后汉纪': '03-编年·方志·辑佚',
         '东观汉记': '03-编年·方志·辑佚', '后汉书补逸': '03-编年·方志·辑佚',
         '汉末英雄记': '04-野史·笔记', '九州春秋': '04-野史·笔记',
         '汉晋春秋': '04-野史·笔记', '世说新语': '04-野史·笔记',
         '搜神记': '04-野史·笔记', '博物志': '04-野史·笔记',
         '襄阳耆旧记': '05-传记·文集', '高士传': '05-传记·文集',
         '诸葛亮集': '05-传记·文集'}
BASE = 'https://wenshuoge.com'
UA = 'Mozilla/5.0'

DESC = {
    10300: '东晋·常璩 撰。记载巴蜀地区历史地理与人物，含大量蜀汉史料，十二卷。',
    10201: '东晋·袁宏 撰。编年体东汉史，汉末部分为三国前身的重要史料。',
    10308: '东汉官修，多人撰。东汉起居注与列传辑佚，三国人物先世史料。',
    10059: '清·姚之骃 辑。后汉书散佚条文的辑本，含汉末人物佚闻。',
    10238: '东汉末·王粲 撰。汉末群雄人物传记辑本，三国人物第一手野史。',
    10298: '西晋·司马彪 撰。汉末九州史事辑本，多为三国人物轶闻。',
    9436:  '东晋·习凿齿 撰。以蜀汉为正统的汉末三国史，与陈寿《三国志》立场相异。',
    9528:  '东晋·习凿齿 撰。襄阳地方人物传记，记汉末三国荆州人物。',
    10262: '西晋·皇甫谧 撰。记载上古至汉代隐逸高士传记。',
    4:     '南朝宋·刘义庆 撰。记录汉末至魏晋名士轶事，含大量三国人物片段。',
    69:    '东晋·干宝 撰。志怪小说集，含汉末三国民间传说与谶纬故事。',
    162:   '西晋·张华 撰。博物志怪笔记，含三国时期地理物产与传闻。',
    3876:  '三国蜀·诸葛亮 撰，清·张澍 辑。诸葛亮文集，含表奏、书信、兵法。',
}


def curl(url, retry=4):
    for i in range(retry):
        r = subprocess.run(['curl','-k','-sS','-L','--max-time','40','-A',UA,url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 100:
            return r.stdout
        time.sleep(1.5*(i+1))
    return None


def get_index(book_id):
    page = curl(f'{BASE}/book/{book_id}/').decode('utf-8','replace')
    m = re.search(r'(/api/v2/reader/\d+/[0-9a-f]+/index)', page)
    if not m:
        raise RuntimeError(f'未找到 reader index: book {book_id}')
    return json.loads(curl(BASE + m.group(1)).decode('utf-8','replace'))


def extract_text(h):
    parts = re.findall(r'<(h[1-3]|p)[^>]*>(.*?)</\1>', h, re.S)
    out = []
    for tag, inner in parts:
        t = html.unescape(re.sub(r'<[^>]+>', '', inner))
        t = re.sub(r'\s+', '', t).strip()
        if not t:
            continue
        if tag == 'h1':
            out.append(f'\n【{t}】\n')
        elif tag.startswith('h'):
            out.append(f'\n{t}\n')
        else:
            out.append(t)
    return '\n'.join(out)


valid = json.load(open(os.path.join(TMP, 'valid_books.json'), encoding='utf-8'))

# 命令行可选：只抓指定 id（空格分隔），默认全部
only = set(int(x) for x in sys.argv[1:]) if len(sys.argv) > 1 else None

summary = []
for item in valid:
    bid, title, author = item['id'], item['title'], item['author']
    if only and bid not in only:
        continue
    fname = f'{title}.txt'
    outdir = os.path.join(ROOT, '01-公版原典', GROUP.get(title, '04-野史·笔记'), title)
    os.makedirs(outdir, exist_ok=True)
    outpath = os.path.join(outdir, fname)
    if os.path.exists(outpath) and os.path.getsize(outpath) > 500:
        print(f'SKIP {title}（已存在 {os.path.getsize(outpath)//1024}KB）', flush=True)
        summary.append((title, 'skip', os.path.getsize(outpath)))
        continue

    print(f'\n=== {title} (book {bid}) ===', flush=True)
    try:
        idx = get_index(bid)
    except Exception as e:
        print(f'  取得目录失败: {e}', flush=True)
        summary.append((title, 'FAIL-index', 0))
        continue
    chapters = idx.get('chapters', [])
    if not chapters:
        print('  NO CHAPTERS, skip', flush=True)
        summary.append((title, 'FAIL-empty', 0))
        continue
    rev = idx['revisionId']
    contents = []
    fail = []
    for n, ch in enumerate(chapters, 1):
        body_url = ch.get('bodyUrl')
        if not body_url:
            body_url = (f'/api/v2/reader/{bid}/{rev}/chapters/'
                        f'{ch["id"]}/{ch.get("part", 0)}/original.html')
        raw = curl(BASE + body_url)
        if raw is None:
            fail.append((n, ch.get('title')))
            continue
        text = extract_text(raw.decode('utf-8','replace'))
        if not text:
            fail.append((n, ch.get('title')))
            continue
        contents.append((ch.get('title', f'第{n}'), text))
        if n % 10 == 0:
            print(f'  {n}/{len(chapters)}', flush=True)
        time.sleep(0.15)

    header = (f'《{title}》\n{DESC.get(bid, "")}\n\n'
              '【说明】本书为公有领域古籍，全文取自公开数字化的公版书平台 wenshuoge.com，'
              '仅供个人研读与游戏开发参考。\n'
              f'共 {len(contents)} 卷/章。\n\n' + '=' * 40 + '\n\n')
    with open(outpath, 'w', encoding='utf-8') as f:
        f.write(header)
        for ctitle, text in contents:
            f.write(f'## {ctitle}\n\n{text}\n\n')
            f.write('=' * 40 + '\n\n')
    size = os.path.getsize(outpath)
    print(f'DONE {title}: {len(contents)}章 失败{len(fail)} {size//1024}KB', flush=True)
    if fail:
        print('  FAILED:', fail[:10], flush=True)
    summary.append((title, f'{len(contents)}章/失败{len(fail)}', size))

print('\n=== 汇总 ===', flush=True)
for t, st, sz in summary:
    print(f'  {t:12s} {st:16s} {sz//1024}KB', flush=True)
print('ALL DONE', flush=True)
