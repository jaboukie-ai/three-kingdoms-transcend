# -*- coding: utf-8 -*-
"""QQ 阅读串行抓取器（断点续跑）：已有数据从末尾继续，遇短内容自动退避重试。
用法: python qq_fetch2.py <qqid> <书号key> <目标章数> <输出json>
"""
import re, subprocess, json, os, sys, time, random, html
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
def curl(url):
    return subprocess.run(['curl','-k','-sS','-L','--max-time','18','-A',UA,url],
                          capture_output=True,timeout=25).stdout.decode('utf-8','replace')
def parse(h):
    m=re.search(r'<div id="chapterContent"[^>]*>(.*?)</div>',h,re.S)
    tm=re.search(r'<h1[^>]*>(.*?)</h1>',h,re.S)
    title=html.unescape(re.sub(r'<[^>]+>','',tm.group(1))).strip() if tm else ''
    if not m: return title,''
    ps=re.findall(r'<p[^>]*>(.*?)</p>',m.group(1),re.S)
    txt='\n'.join(html.unescape(re.sub(r'<[^>]+>','',x)).strip() for x in ps if x.strip())
    return title, re.sub(r'\n{3,}','\n\n',txt).strip()

qqid, key, maxn, outf = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
result=[]
if os.path.exists(outf):
    try: result=json.load(open(outf,encoding='utf-8')).get('chapters',[])
    except: pass
start=len(result)+1
print(f'{key}: 已有{len(result)}章, 从{start}续抓到{maxn}',flush=True)
backoff=0
for n in range(start,maxn+1):
    if backoff>0:
        time.sleep(backoff); backoff=0
    h=curl(f'https://m.read.qq.com/read/{qqid}/{n}')
    title,text=parse(h)
    if len(text)<500:
        # 退避重试 2 次
        ok=False
        for _ in range(2):
            time.sleep(6+random.uniform(0,4))
            h=curl(f'https://m.read.qq.com/read/{qqid}/{n}')
            title,text=parse(h)
            if len(text)>=500: ok=True; break
        if not ok:
            print(f'  #{n} 短内容(重试后仍短) -> 判定付费墙 STOP',flush=True); break
    result.append({'n':n,'title':title or f'第{n}章','text':text})
    if n%15==0:
        json.dump({'qqid':qqid,'chapters':result},open(outf,'w',encoding='utf-8'),ensure_ascii=False)
        print(f'  ...{len(result)}章',flush=True)
    time.sleep(random.uniform(1.0,1.8))
json.dump({'qqid':qqid,'chapters':result},open(outf,'w',encoding='utf-8'),ensure_ascii=False)
print(f'DONE {key}: {len(result)}章',flush=True)
