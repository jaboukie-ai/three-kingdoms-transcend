# -*- coding: utf-8 -*-
"""给每本书 README 的字数补上单位「字」。"""
import io
import os
import re

ROOT = r'D:\sanguochuanyuelu\小说\01-公版原典'
n = 0
for dp, dn, fn in os.walk(ROOT):
    for f in fn:
        if f != 'README.md':
            continue
        p = os.path.join(dp, f)
        t = io.open(p, encoding='utf-8').read()
        t2 = re.sub(r'全书字数：约 ([0-9,]+)(\s*\n)', r'全书字数：约 \1 字\2', t)
        if t2 != t:
            io.open(p, 'w', encoding='utf-8', newline='\n').write(t2)
            n += 1
print('patched', n)
