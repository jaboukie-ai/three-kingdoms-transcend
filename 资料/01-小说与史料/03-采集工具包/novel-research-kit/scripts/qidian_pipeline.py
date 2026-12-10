# -*- coding: utf-8 -*-
"""起点移动端：抓目录 + 抓正文。用法：
   python qidian_pipeline.py catalog <书号> <输出json>
   python qidian_pipeline.py chapters <书号> <目录json> <输出正文json> <最大章数>
"""
import re, subprocess, json, sys, time, random, html

UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
BASE = 'https://m.qidian.com'

def curl(url):
    return subprocess.run(['curl','-k','-sS','-L','--max-time','22','-A',UA,url],
                          capture_output=True, timeout=30).stdout.decode('utf-8','replace')

def get_catalog(bookid):
    h = curl(f'{BASE}/book/{bookid}/catalog')
    # 提取章ID（去重，保序）
    ids = re.findall(r'//m\.qidian\.com/chapter/'+bookid+r'/(\d+)/?', h)
    uniq = []
    for x in ids:
        if x not in uniq: uniq.append(x)
    # 尝试提取标题：从 JSON 数据里找 chapterName
    titles = re.findall(r'"chapterName":"([^"]+)"', h)
    return [{'id': i, 'title': html.unescape(titles[k]) if k < len(titles) else ''}
            for k, i in enumerate(uniq)]

def extract_text(h):
    # 起点正文在 <p> 标签中
    ps = re.findall(r'<p[^>]*>(.*?)</p>', h, re.S)
    parts = []
    for x in ps:
        t = html.unescape(re.sub(r'<[^>]+>', '', x)).strip()
        if t: parts.append(t)
    text = '\n'.join(parts)
    # 剔除尾部 App 引导语
    text = re.sub(r'上起点App查看全部.*$', '', text, flags=re.S).strip()
    return text

def get_chapter(bookid, cid):
    time.sleep(random.uniform(2.5, 4.5))
    h = curl(f'{BASE}/chapter/{bookid}/{cid}/')
    m = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
    title = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip() if m else ''
    return extract_text(h), title

mode = sys.argv[1]
if mode == 'catalog':
    bookid = sys.argv[2]; out = sys.argv[3]
    cats = get_catalog(bookid)
    json.dump({'bookid': bookid, 'chapters': cats}, open(out,'w',encoding='utf-8'), ensure_ascii=False)
    print(f'CATALOG {bookid}: {len(cats)} chapters -> {out}')
    for c in cats[:3]: print('  ', c)
elif mode == 'chapters':
    bookid = sys.argv[2]; catf = sys.argv[3]; out = sys.argv[4]; maxn = int(sys.argv[5])
    cats = json.load(open(catf,encoding='utf-8'))['chapters'][:maxn]
    result = []
    short_streak = 0
    for k, c in enumerate(cats, 1):
        t, ch_title = get_chapter(bookid, c['id'])
        if len(t) < 500:
            short_streak += 1
            print(f'#{k} {c["id"]}: SHORT ({len(t)}字) streak={short_streak}')
            # 前几章可能是公告，跳过；连续3章短才算到付费墙
            if short_streak >= 3 and result:
                print('PAYWALL reached - STOP')
                break
            continue
        short_streak = 0
        title = ch_title or c['title'] or f'第{len(result)+1}章'
        result.append({'n': len(result)+1, 'title': title, 'text': t})
        print(f'#{len(result)} {title[:24]}: {len(t)}字')
    json.dump({'bookid': bookid, 'chapters': result}, open(out,'w',encoding='utf-8'), ensure_ascii=False)
    print(f'DONE: {len(result)} chapters -> {out}')
