# -*- coding: utf-8 -*-
"""稳健抓取器：自适应限流 + 增量写盘 + 过滤公告章。
用法: python smart_fetch.py <起始idx> <结束idx>
"""
import re, subprocess, json, os, sys, time, random, html

BASE = r'C:/Users/admin/WorkBuddy/2026-12-06-22-43-27/.tmp_fetch'
HOST = 'https://m.qidian.com'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
books = json.load(open(os.path.join(BASE,'book_list.json'), encoding='utf-8'))

# 公告/非正文章特征
NOTICE = ('关于本书','后记','完本感言','上架感言','请假','新书','感言','停更','说明','求票','书友群','番外说明','作者的话','推书','章推')

def curl(url):
    r = subprocess.run(['curl','-k','-sS','-L','--max-time','20','-A',UA,url],
                       capture_output=True, timeout=28)
    return r.stdout.decode('utf-8','replace')

def get_catalog(bookid):
    h = curl(f'{HOST}/book/{bookid}/catalog')
    if 'WAF' in h[:600]: return None
    ids = re.findall(r'//m\.qidian\.com/chapter/'+bookid+r'/(\d+)/?', h)
    uniq=[]
    for x in ids:
        if x not in uniq: uniq.append(x)
    return uniq

def parse_chapter(h):
    m = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
    title = html.unescape(re.sub(r'<[^>]+>','',m.group(1))).strip() if m else ''
    ps = re.findall(r'<p[^>]*>(.*?)</p>', h, re.S)
    parts=[]
    for x in ps:
        t = html.unescape(re.sub(r'<[^>]+>','',x)).strip()
        if t: parts.append(t)
    text = '\n'.join(parts)
    text = re.sub(r'上起点App查看全部.*$','',text,flags=re.S).strip()
    return title, text

def is_notice(title, text):
    if any(k in title for k in NOTICE): return True
    # 无标题且很短
    if len(text) < 400: return True
    return False

GAP = 1.15          # 基础间隔
backoff_until = [0.0]

def polite_get(url, tries=3):
    for t in range(tries):
        wait = backoff_until[0] - time.time()
        if wait > 0: time.sleep(wait)
        h = curl(url)
        if 'WAF' in h[:600]:
            backoff_until[0] = time.time() + 45 + random.uniform(0,20)
            print('    [WAF] 退避 45s+', flush=True)
            continue
        time.sleep(GAP + random.uniform(0, 0.5))
        return h
    return None

def process(b):
    bid = b['qidian_id']
    catf = os.path.join(BASE, f'cat_{bid}.json')
    outf = os.path.join(BASE, f'qd_{bid}.json')
    # 已有完整数据则跳过
    if os.path.exists(outf):
        try:
            d=json.load(open(outf,encoding='utf-8'))
            if len(d.get('chapters',[])) >= 20:
                print(f'SKIP {b["idx"]} {b["title"][:18]} ({len(d["chapters"])}章)', flush=True)
                return
        except: pass
    # 目录
    if os.path.exists(catf):
        ids = json.load(open(catf,encoding='utf-8')).get('chapters',[])
        ids = [c['id'] if isinstance(c,dict) else c for c in ids]
    else:
        ids = None
    if not ids:
        ids = get_catalog(bid)
        if not ids:
            print(f'  CATALOG FAIL {b["idx"]}', flush=True); return
        json.dump({'bookid':bid,'chapters':[{'id':i,'title':''} for i in ids]},
                  open(catf,'w',encoding='utf-8'),ensure_ascii=False)
    maxn = min(len(ids), b['free_est'] + 12)
    print(f'=== {b["idx"]} {b["title"][:20]} ({bid}) 目录{len(ids)} 目标{maxn} ===', flush=True)
    result=[]
    short_streak=0
    for k, cid in enumerate(ids[:maxn], 1):
        h = polite_get(f'{HOST}/chapter/{bid}/{cid}/')
        if h is None:
            print(f'  #{k} RETRY FAIL', flush=True); continue
        title, text = parse_chapter(h)
        if is_notice(title, text):
            print(f'  #{k} 公告/短 跳过 ({title[:16]})', flush=True); continue
        if len(text) < 500:
            short_streak += 1
            if short_streak >= 3 and result:
                print(f'  #{k} 付费墙边界, STOP', flush=True); break
            continue
        short_streak = 0
        result.append({'n':len(result)+1,'title':title or f'第{len(result)+1}章','text':text})
        if len(result) % 10 == 0:
            json.dump({'bookid':bid,'chapters':result}, open(outf,'w',encoding='utf-8'), ensure_ascii=False)
            print(f'  ...{len(result)}章 (增量写盘)', flush=True)
    json.dump({'bookid':bid,'chapters':result}, open(outf,'w',encoding='utf-8'), ensure_ascii=False)
    print(f'  DONE {b["idx"]}: {len(result)}章 -> {outf}', flush=True)

start=int(sys.argv[1]) if len(sys.argv)>1 else 1
end=int(sys.argv[2]) if len(sys.argv)>2 else len(books)
# 按免费章数升序，优先多完成本数
targets=sorted([b for b in books if start<=b['idx']<=end], key=lambda x:x['free_est'])
for b in targets:
    try: process(b)
    except Exception as e:
        print(f'  ERR {b["idx"]} {str(e)[:80]}', flush=True)
print('SMART FETCH DONE', flush=True)
