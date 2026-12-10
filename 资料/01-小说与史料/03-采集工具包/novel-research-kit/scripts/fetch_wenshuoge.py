# -*- coding: utf-8 -*-
"""从文硕阁公开 API 抓取公版史书全文（三国志/后汉书/资治通鉴），整理为 TXT。
文硕阁（wenshuoge.com）为专门收录公共版权书籍的网络图书馆，在线阅读无需登录。
"""
import json, re, html, subprocess, time, os, sys

TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
ROOT = r'D:\sanguochuanyuelu\资料\01-小说与史料'
GROUP = {'三国志': '02-正史', '后汉书': '02-正史', '资治通鉴': '03-编年·方志·辑佚'}
BASE = 'https://wenshuoge.com'

BOOKS = [
    # (edition_id, 书名, 输出文件名, 简介)
    (35, '三国志', '三国志.txt', '西晋·陈寿 撰，南朝宋·裴松之 注。纪传体断代史，六十五卷。'),
    (76, '后汉书', '后汉书.txt', '南朝宋·范晔 撰。纪传体断代史，记载东汉历史。'),
    (25, '资治通鉴', '资治通鉴.txt', '北宋·司马光 主编。编年体史书，涵盖战国至五代。'),
]


def curl(url, retry=4):
    for i in range(retry):
        r = subprocess.run(['curl', '-k', '-sS', '-L', '--max-time', '40', url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 100:
            return r.stdout
        print(f'  retry {i+1}: {url} (rc={r.returncode}, len={len(r.stdout)})', flush=True)
        time.sleep(1.5 * (i + 1))
    return None


def get_index(edition_id):
    # 从书籍页提取 reader index URL 与 revisionId
    page = curl(f'{BASE}/book/{edition_id}/').decode('utf-8', errors='replace')
    m = re.search(r'(/api/v2/reader/\d+/[0-9a-f]+/index)', page)
    if not m:
        raise RuntimeError(f'未找到 reader index: book {edition_id}')
    data = json.loads(curl(BASE + m.group(1)).decode('utf-8', errors='replace'))
    return data


def extract_text(h):
    # 保留 h1/h2/h3 作为小节标题，p 作为段落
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


for edition_id, title, fname, desc in BOOKS:
    print(f'\n=== {title} (book {edition_id}) ===', flush=True)
    idx = get_index(edition_id)
    chapters = idx.get('chapters', [])
    print(f'chapters: {len(chapters)}  complete={idx.get("complete")}', flush=True)
    if not chapters:
        print('NO CHAPTERS, skip', flush=True)
        continue

    rev = idx['revisionId']
    contents = []
    fail = []
    for n, ch in enumerate(chapters, 1):
        body_url = ch.get('bodyUrl')
        if not body_url:
            body_url = (f'/api/v2/reader/{edition_id}/{rev}/chapters/'
                        f'{ch["id"]}/{ch.get("part", 0)}/original.html')
        raw = curl(BASE + body_url)
        if raw is None:
            fail.append((n, ch.get('title')))
            continue
        text = extract_text(raw.decode('utf-8', errors='replace'))
        if not text:
            fail.append((n, ch.get('title')))
            continue
        contents.append((ch.get('title', f'第{n}'), text))
        if n % 20 == 0:
            print(f'  {n}/{len(chapters)}', flush=True)
        time.sleep(0.15)

    outdir = os.path.join(ROOT, '01-公版原典', GROUP[title], title)
    os.makedirs(outdir, exist_ok=True)
    outpath = os.path.join(outdir, fname)
    header = (f'《{title}》\n{desc}\n\n'
              '【说明】本书为公有领域古籍，全文取自公开数字化的公版书平台 wenshuoge.com，'
              '仅供个人研读与游戏开发参考。\n'
              f'共 {len(contents)} 卷/章。\n\n' + '=' * 40 + '\n\n')
    with open(outpath, 'w', encoding='utf-8') as f:
        f.write(header)
        for ctitle, text in contents:
            f.write(f'## {ctitle}\n\n{text}\n\n')
            f.write('=' * 40 + '\n\n')

    print(f'DONE {title}: chapters={len(contents)} failed={len(fail)} '
          f'size={os.path.getsize(outpath)}', flush=True)
    if fail:
        print('FAILED:', fail[:20], flush=True)

print('\nALL DONE', flush=True)
