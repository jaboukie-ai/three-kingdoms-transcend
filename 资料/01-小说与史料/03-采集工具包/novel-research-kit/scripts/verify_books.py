# -*- coding: utf-8 -*-
"""验证候选公版书的 reader API 可用性与章节规模。"""
import subprocess, re, json, time

BASE = 'https://wenshuoge.com'
UA = 'Mozilla/5.0'

def curl(url, retry=3):
    for i in range(retry):
        r = subprocess.run(['curl','-k','-sS','-L','--max-time','35','-A',UA,url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 100:
            return r.stdout.decode('utf-8','replace')
        time.sleep(1.5*(i+1))
    return ''

BOOKS = [
    (10300, '华阳国志', '常璩'),
    (10201, '后汉纪', '袁宏'),
    (10308, '东观汉记', '多人'),
    (10059, '后汉书补逸', '姚之骃'),
    (10238, '汉末英雄记', '王粲'),
    (10298, '九州春秋', '司马彪'),
    (9436,  '汉晋春秋', '习凿齿'),
    (9528,  '襄阳耆旧记', '习凿齿'),
    (10262, '高士传', '皇甫谧'),
    (4,     '世说新语', '刘义庆'),
    (69,    '搜神记', '干宝'),
    (162,   '博物志', '张华'),
    (3876,  '诸葛亮集', '诸葛亮'),
]

print(f'{"id":>6s} {"书名":12s} {"章节":>5s} {"首章标题":20s} 状态')
valid = []
for bid, title, author in BOOKS:
    page = curl(f'{BASE}/book/{bid}/')
    m = re.search(r'(/api/v2/reader/\d+/[0-9a-f]+/index)', page)
    if not m:
        print(f'{bid:6d} {title:12s} {"-":>5s} {"":20s} ✗无reader')
        continue
    idx_raw = curl(BASE + m.group(1))
    try:
        data = json.loads(idx_raw)
    except Exception:
        print(f'{bid:6d} {title:12s} {"-":>5s} {"":20s} ✗index非JSON')
        continue
    chs = data.get('chapters', [])
    first = chs[0].get('title','') if chs else ''
    print(f'{bid:6d} {title:12s} {len(chs):5d} {first[:20]:20s} ✓')
    valid.append({'id':bid,'title':title,'author':author,'chapters':len(chs),
                  'index_url':m.group(1)})
    time.sleep(0.2)

json.dump(valid, open('valid_books.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'\n可用 {len(valid)} 本，已存 valid_books.json')
