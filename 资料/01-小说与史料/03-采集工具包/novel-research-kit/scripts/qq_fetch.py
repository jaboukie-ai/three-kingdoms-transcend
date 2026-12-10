# -*- coding: utf-8 -*-
"""QQ 阅读抓取器：按书号抓免费正文，遇付费墙停止，增量写盘。
用法: python qq_fetch.py <qqid> <书名> <最大章数> <输出json>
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

qqid=sys.argv[1]; name=sys.argv[2]; maxn=int(sys.argv[3]); outf=sys.argv[4]
result=[]; short=0
for n in range(1,maxn+1):
    time.sleep(random.uniform(0.5,1.2))
    h=curl(f'https://m.read.qq.com/read/{qqid}/{n}')
    title,text=parse(h)
    if len(text)<500:
        short+=1
        if short>=3 and result:
            print(f'  #{n} 付费墙 STOP',flush=True); break
        continue
    short=0
    result.append({'n':len(result)+1,'title':title or f'第{len(result)+1}章','text':text})
    if len(result)%15==0:
        json.dump({'qqid':qqid,'title':name,'chapters':result},open(outf,'w',encoding='utf-8'),ensure_ascii=False)
        print(f'  ...{len(result)}章',flush=True)
json.dump({'qqid':qqid,'title':name,'chapters':result},open(outf,'w',encoding='utf-8'),ensure_ascii=False)
print(f'DONE {name}: {len(result)}章 -> {outf}',flush=True)
