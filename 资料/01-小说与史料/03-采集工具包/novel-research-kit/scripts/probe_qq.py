# -*- coding: utf-8 -*-
"""批量探测书单中每本书的 QQ 阅读书号：尝试多种映射并核验书名。"""
import re, subprocess, json, os, concurrent.futures, time
BASE=r'C:/Users/admin/WorkBuddy/2026-12-06-22-43-27/.tmp_fetch'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
books=json.load(open(os.path.join(BASE,'book_list.json'),encoding='utf-8'))

def title_of(qid):
    try:
        h=subprocess.run(['curl','-k','-sS','-L','--max-time','12','-A',UA,
                          f'https://m.read.qq.com/detail/{qid}'],capture_output=True,timeout=18).stdout.decode('utf-8','replace')
        m=re.findall(r'og:novel:book_name" content="([^"]*)',h)
        return m[0] if m else None
    except: return None

def norm(s):
    return re.sub(r'[^一-鿿a-zA-Z0-9]','',s or '').lower()

def probe(b):
    qid0=b['qidian_id']; n=int(qid0)
    target=norm(b['title'])
    # 候选偏移
    cands=[qid0, str(n+10000000), str(n+1000000), str(n-1000000),
           str(n+100000000), str(n-10000000), str(n-100000000)]
    seen=set()
    for c in cands:
        if c in seen: continue
        seen.add(c)
        t=title_of(c)
        if t and norm(t)[:6] and (norm(t)[:6] in target or target[:6] in norm(t)):
            return (b['idx'],b['title'][:20],c,t)
    return (b['idx'],b['title'][:20],None,None)

with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
    res=list(ex.map(probe,books))
ok=[r for r in res if r[2]]
print(f'命中 {len(ok)}/{len(res)} 本')
for r in res:
    print(f'  {r[0]:2d} {r[1]:22s} -> {r[2] or "未命中":12s} {r[3] or ""}')
json.dump([{'idx':r[0],'title':r[1],'qqid':r[2]} for r in res if r[2]],
          open(os.path.join(BASE,'qq_mapping.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
