# -*- coding: utf-8 -*-
"""探测文硕阁书库中三国相关公版史料/野史/传记的可用条目。"""
import subprocess, re, html, time, urllib.parse

UA = 'Mozilla/5.0'

def curl(url, retry=3):
    for i in range(retry):
        r = subprocess.run(['curl','-k','-sS','-L','--max-time','25','-A',UA,url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 500:
            return r.stdout.decode('utf-8','replace')
        time.sleep(1.2*(i+1))
    return ''

# 候选书目：三国史料、野史、人物传记、相关典籍
CANDS = [
    '华阳国志', '后汉纪', '东观汉记', '汉末英雄记', '英雄记',
    '魏略', '江表传', '九州春秋', '献帝春秋', '山阳公载记',
    '曹瞒传', '襄阳记', '零陵先贤传', '先贤行状', '高士传',
    '世说新语', '搜神记', '博物志', '拾遗记', '异苑',
    '人物志', '典论', '中论', '昌言', '申鉴',
    '诸葛亮集', '曹操集', '曹植集', '阮籍集', '嵇康集',
    '水经注', '洛阳伽蓝记', '齐民要术', '三国志集解',
    '汉纪', '前汉纪', '续汉志', '后汉书补逸', '三国志辨误',
    ' disabilities',
]

results = {}
for kw in CANDS:
    if not kw.strip() or kw.startswith(' '):
        continue
    url = 'https://wenshuoge.com/search?q=' + urllib.parse.quote(kw)
    h = curl(url)
    # 每个结果块：<a class="search-result-link" href="/book/ID/..."> ... <h2 class="result-title">...</h2> ... <span class="result-author">...</span>
    blocks = re.split(r'<li class="search-result"', h)
    clean = []
    seen = set()
    for b in blocks[1:]:
        lm = re.search(r'href="(/book/(\d+)/[^"]*)"', b)
        tm = re.search(r'<h2 class="result-title">(.*?)</h2>', b, re.S)
        am = re.search(r'<span class="result-author">(.*?)</span>', b, re.S)
        if not lm or not tm:
            continue
        link = lm.group(1)
        title = html.unescape(re.sub(r'<[^>]+>','',tm.group(1))).strip()
        author = html.unescape(re.sub(r'<[^>]+>','',am.group(1))).strip() if am else ''
        if link in seen:
            continue
        seen.add(link)
        clean.append((link, title, author))
    results[kw] = clean
    flag = 'OK' if clean else '--'
    print(f'[{flag}] {kw}: {len(clean)} 条')
    for link, title, author in clean[:3]:
        print(f'      {link:14s} {title[:30]:32s} {author[:12]}')
    time.sleep(0.3)

import json
json.dump(results, open('source_probe.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('\n结果已存 source_probe.json')
