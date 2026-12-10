# -*- coding: utf-8 -*-
"""资治通鉴分片抓取：python fetch_zztj_shard.py <start> <end> <shard_id>
从 zztj_index.json 读取章节，抓取 [start, end) 区间的正文，写入独立分片文件。
"""
import json, re, html, subprocess, time, os, sys

TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
BASE = 'https://wenshuoge.com'
INDEX = os.path.join(TMP, 'zztj_index.json')

start = int(sys.argv[1])
end = int(sys.argv[2])
shard_id = sys.argv[3]
OUT = os.path.join(TMP, f'zztj_shard_{shard_id}.txt')

data = json.load(open(INDEX, encoding='utf-8'))
chapters = data['chapters'][start:end]


def curl(url, retry=3):
    for i in range(retry):
        r = subprocess.run(['curl', '-k', '-sS', '-L', '--max-time', '30', url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) >= 40:
            return r.stdout.decode('utf-8', errors='replace')
        time.sleep(0.8 * (i + 1))
    return None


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


ok = 0
fail = []
with open(OUT, 'w', encoding='utf-8') as f:
    for n, ch in enumerate(chapters, start + 1):
        raw = curl(BASE + ch['bodyUrl'])
        if raw is None:
            fail.append((n, ch['title']))
            continue
        text = extract_text(raw)
        f.write(f'## {ch["title"]}\n\n{text}\n\n' + '=' * 40 + '\n\n')
        ok += 1
        if ok % 15 == 0:
            f.flush()
            print(f'  shard {shard_id}: {ok}/{len(chapters)}', flush=True)
        time.sleep(0.1)

print(f'SHARD {shard_id} DONE: ok={ok} fail={len(fail)} out={OUT} size={os.path.getsize(OUT)}', flush=True)
if fail:
    print('FAILED:', fail, flush=True)
