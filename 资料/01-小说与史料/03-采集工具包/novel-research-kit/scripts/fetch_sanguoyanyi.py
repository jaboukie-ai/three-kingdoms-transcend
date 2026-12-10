# -*- coding: utf-8 -*-
"""抓取公版《三国演义》全文（来源：sanguo.5000yan.com），整理为 TXT。"""
import re, html, time, subprocess, sys, os

BASE = r'https://sanguo.5000yan.com'
TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\01-公版原典\01-演义\三国演义\三国演义.txt'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
IDX = os.path.join(TMP, 'sg_index.html')

h = open(IDX, 'rb').read().decode('utf-8', errors='replace')
links = []
for l in re.findall(r'href="(https://sanguo\.5000yan\.com/\d+\.html)"', h):
    if l not in links:
        links.append(l)
print('chapters:', len(links), flush=True)


def fetch(url, retry=3):
    for i in range(retry):
        r = subprocess.run(['curl', '-k', '-sS', '-L', '--max-time', '30', url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 2000:
            return r.stdout.decode('utf-8', errors='replace')
        print(f'  retry {i+1} for {url} (rc={r.returncode}, size={len(r.stdout)})', flush=True)
        time.sleep(1.5 * (i + 1))
    return None


def extract(page):
    m = re.search(r'<article class="reading-content[^>]*>(.*?)</article>', page, re.S)
    if not m:
        return None, None
    tm = re.search(r'<title>([^<]+)</title>', page)
    title = html.unescape(tm.group(1)).replace(' - 《三国演义》', '').strip() if tm else ''
    body = m.group(1)
    ps = re.findall(r'<p[^>]*>(.*?)</p>', body, re.S)
    paras = []
    for x in ps:
        t = html.unescape(re.sub(r'<[^>]+>', '', x)).strip()
        t = re.sub(r'\s+', '', t)
        if t:
            paras.append(t)
    return title, '\n'.join(paras)


chapters = []
fail = []
for n, url in enumerate(links, 1):
    page = fetch(url)
    if page is None:
        fail.append((n, url))
        continue
    title, text = extract(page)
    if not text:
        fail.append((n, url))
        continue
    chapters.append((title or f'第{n}回', text))
    if n % 10 == 0:
        print(f'fetched {n}/{len(links)}', flush=True)
    time.sleep(0.25)

header = ('《三国演义》\n作者：罗贯中（明）\n\n'
          '【说明】本书为公有领域古典名著，全文取自公开数字化的古籍整理站点 sanguo.5000yan.com，'
          '仅供个人研读与游戏开发参考。\n'
          f'共 {len(chapters)} 回。\n\n' + '=' * 40 + '\n\n')

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(header)
    for title, text in chapters:
        f.write(f'## {title}\n\n{text}\n\n')
        f.write('=' * 40 + '\n\n')

size = os.path.getsize(OUT)
print('DONE. chapters=', len(chapters), 'failed=', len(fail), 'size=', size, flush=True)
if fail:
    print('FAILED:', fail, flush=True)
