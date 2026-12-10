# -*- coding: utf-8 -*-
"""探测起点书号在 QQ 阅读的对应书号：尝试 原号/+10亿/-10亿 三种映射。"""
import re, subprocess, json, sys, concurrent.futures

CANDIDATES = {
    '1036888441': '三国:开局误认吕布为岳父',
    '1042126535': '糟了,我成吕布了!',
    '1044227850': '穿越吕布:草根活该被看不起?',
    '1038754582': '三国:穿越吕布之横扫天下',
    '1041052448': '三国:吾乃吕布!',
    '1045183003': '三国吕布:从夺得徐州开始',
    '1044268305': '三国:开局吕布,我成了东汉魅魔',
    '1045721803': '三国:穿越吕布,开局迎娶蔡文姬',
    '1040488992': '人中吕布,匡扶汉室',
    '1051299787': '三国:我帮刘备谋天下那些年',
    '1049913631': '三国:这个吕布太喜爱种田了',
    '1043062680': '三国:开局向昭烈帝自曝穿越',
    '1041044557': '三国:我转投刘备,老曹你哭什么',
    '3664970': '三国之席卷天下II',
}
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'

def fetch(qid):
    url = f'https://m.read.qq.com/detail/{qid}'
    try:
        out = subprocess.run(['curl','-k','-sS','-L','--max-time','18','-A',UA,url],
                             capture_output=True, timeout=25).stdout.decode('utf-8','replace')
        m = re.search(r'og:novel:book_name" content="([^"]+)', out)
        if m:
            return m.group(1).strip()
    except Exception:
        pass
    return None

def probe(item):
    qid, name = item
    n = int(qid)
    variants = [str(n), str(n + 10000000), str(n + 100000000), str(n - 10000000)]
    seen = set()
    for v in variants:
        if v in seen: continue
        seen.add(v)
        title = fetch(v)
        if title:
            return (qid, name, v, title)
    return (qid, name, None, None)

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
    results = list(ex.map(probe, CANDIDATES.items()))

for qid, name, qqid, title in results:
    status = f'QQ={qqid} title={title}' if qqid else '未命中'
    print(f'{qid} {name[:22]:24s} -> {status}')

json.dump([{'qid':q,'name':n,'qqid':qq,'title':t} for q,n,qq,t in results],
          open(r'C:/Users/admin/WorkBuddy/2026-12-06-22-43-27/.tmp_fetch/book_mapping.json','w',encoding='utf-8'),
          ensure_ascii=False, indent=1)
