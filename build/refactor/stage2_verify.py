# -*- coding: utf-8 -*-
"""第二阶段最终检查：链接、残留旧路径、JSON、Python 语法。"""
import ast
import io
import json
import os
import re

ROOT = r'D:\sanguochuanyuelu'
SKIP = {'.nuget', 'build', '.dsh'}

link_re = re.compile(r'\]\(<([^>]+)>\)|\]\(([^)\s]+)\)')
errors = []
checked_links = 0

for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if d not in SKIP]
    for f in fn:
        if not f.endswith('.md'):
            continue
        p = os.path.join(dp, f)
        rel = os.path.relpath(p, ROOT)
        t = io.open(p, encoding='utf-8').read()
        for m in link_re.finditer(t):
            tgt = (m.group(1) or m.group(2)).split('#')[0]
            if not tgt or tgt.startswith('http') or ':' in tgt:
                continue
            dest = os.path.normpath(os.path.join(dp, tgt))
            checked_links += 1
            if not os.path.exists(dest):
                errors.append('BROKEN LINK %s -> %s' % (rel, tgt))

# 旧路径残留（排除历史记录与 build）
stale_patterns = ['游戏开发设想草稿/', 'AI生成的参考资料/', 'docs/太阁5体验记录', 'docs\\太阁5体验记录']
stale = []
for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if d not in SKIP]
    for f in fn:
        if not f.endswith(('.md', '.json', '.py', '.ps1', '.txt')):
            continue
        p = os.path.join(dp, f)
        rel = os.path.relpath(p, ROOT)
        if rel.startswith('资料\\01-小说与史料\\00-索引\\重构记录'):
            continue
        t = io.open(p, encoding='utf-8', errors='replace').read()
        for pat in stale_patterns:
            if pat in t:
                stale.append((rel, pat))

# JSON 可解析
for p in ['资料/catalog.json', '资料/01-小说与史料/catalog.json']:
    try:
        json.load(io.open(os.path.join(ROOT, p), encoding='utf-8'))
    except Exception as e:
        errors.append('JSON %s: %s' % (p, e))

# Python 语法
for dp, dn, fn in os.walk(os.path.join(ROOT, '资料', '01-小说与史料', '03-采集工具包')):
    for f in fn:
        if f.endswith('.py'):
            p = os.path.join(dp, f)
            try:
                ast.parse(io.open(p, encoding='utf-8').read())
            except Exception as e:
                errors.append('PY %s: %s' % (os.path.relpath(p, ROOT), e))

print('links checked:', checked_links)
print('errors:', len(errors))
for e in errors[:30]:
    print(' -', e)
print('stale refs:', len(stale))
for s in stale[:30]:
    print(' ~', s[0], '<-', s[1])
if errors:
    raise SystemExit(1)
