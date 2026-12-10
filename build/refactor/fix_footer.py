# -*- coding: utf-8 -*-
import io
import os

ROOT = r'D:\sanguochuanyuelu\小说_new\01-公版原典'
OLD = '> 本目录与分卷文件由 `03-采集工具包/refactor` 流程生成；整本 `'
NEW = '> 本目录与分卷文件由资料库重构脚本按原书卷次自动生成；整本 `'

n = 0
for dp, dn, fn in os.walk(ROOT):
    for f in fn:
        if f == 'README.md':
            p = os.path.join(dp, f)
            t = io.open(p, encoding='utf-8').read()
            if OLD in t:
                io.open(p, 'w', encoding='utf-8', newline='\n').write(t.replace(OLD, NEW))
                n += 1
print('patched readmes:', n)
