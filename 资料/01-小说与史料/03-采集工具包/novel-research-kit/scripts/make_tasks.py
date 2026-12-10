# -*- coding: utf-8 -*-
"""为已抓取的书自动生成总结任务分片（每片约 40-45 章），并输出派发清单。"""
import json, os, sys

BASE = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
books = json.load(open(os.path.join(BASE,'book_list.json'), encoding='utf-8'))
SLICE = 45

todo = []
for b in books:
    bid = b['qidian_id']
    if bid == '1036888441':
        continue  # 第一本已用别名分片完成
    qd = os.path.join(BASE, f'qd_{bid}.json')
    if not os.path.exists(qd):
        continue
    d = json.load(open(qd, encoding='utf-8'))
    chs = d.get('chapters', [])
    if len(chs) < 5:
        continue
    # 已存在的总结分片
    done = [f for f in os.listdir(BASE)
            if f.startswith(f'sum_{bid}_') and f.endswith('.md')]
    n_slices = (len(chs) + SLICE - 1) // SLICE
    if len(done) >= n_slices:
        print(f'DONE {b["idx"]:2d} {b["title"][:20]} ({len(chs)}章, {len(done)}片)')
        continue
    for i in range(n_slices):
        s = i*SLICE + 1
        e = min((i+1)*SLICE, len(chs))
        sumf = os.path.join(BASE, f'sum_{bid}_{s}_{e}.md')
        if os.path.exists(sumf):
            continue
        taskf = os.path.join(BASE, f'task_{bid}_{s}_{e}.json')
        json.dump({'bookid':bid,'chapters':chs[s-1:e]},
                  open(taskf,'w',encoding='utf-8'), ensure_ascii=False)
        todo.append({'idx':b['idx'],'title':b['title'],'bid':bid,
                     's':s,'e':e,'n':e-s+1,'task':taskf,'sum':sumf})

print(f'\n待生成总结分片 {len(todo)} 个，覆盖章节 {sum(t["n"] for t in todo)}')
for t in todo:
    print(f'  {t["idx"]:2d} {t["title"][:20]:22s} 章{t["s"]:3d}-{t["e"]:3d} ({t["n"]}章)')

json.dump(todo, open(os.path.join(BASE,'pending_tasks.json'),'w',encoding='utf-8'),
          ensure_ascii=False, indent=1)
