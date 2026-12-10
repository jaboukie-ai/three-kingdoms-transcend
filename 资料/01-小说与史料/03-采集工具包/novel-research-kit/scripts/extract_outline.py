# -*- coding: utf-8 -*-
"""从参考资料提取《黄巾求生指南》前300章剧情还原，生成独立大纲文件。
内容性质：AI 生成的剧情脉络还原与缩略，非小说原文照搬，用于游戏策划参考。
"""
import re, os

SRC = r'D:\sanguochuanyuelu\资料\02-AI参考资料\03-题材素材\穿越三国游戏素材全集.md'
OUT = r'D:\sanguochuanyuelu\资料\01-小说与史料\02-网文研究资料\剧情大纲\黄巾求生指南_前300章剧情大纲.md'

lines = open(SRC, encoding='utf-8').read().split('\n')
start = 2115 - 1  # 第三部分开始

chapters = []
cur = None
for i in range(start, len(lines)):
    l = lines[i]
    m = re.match(r'^#{4,5}\s+第\s*(\d+)\s*章\s*(.*)', l)
    if m:
        if cur:
            chapters.append(cur)
        cur = {'num': int(m.group(1)), 'title': m.group(2).strip(), 'plot': '', 'value': ''}
    elif cur:
        if l.startswith('▸'):
            cur['value'] += l.lstrip('▸ ').strip()
        elif l.strip() and not l.startswith('#') and not l.startswith('---') and not l.startswith('|'):
            cur['plot'] += l.strip()
        elif '前 300 章剧情脉络总览' in l:
            # 到达附录总览，停止收集正文
            if cur:
                chapters.append(cur)
                cur = None
            break
if cur:
    chapters.append(cur)

# 校验
assert len(chapters) == 300, f'章节数异常 {len(chapters)}'
assert [c['num'] for c in chapters] == list(range(1, 301)), '编号不连续'

out = []
out.append('# 《黄巾求生指南》前 300 章剧情大纲')
out.append('')
out.append('> **内容性质**：本大纲为 AI 生成的剧情脉络还原与缩略，非小说原文照搬，')
out.append('> 来源为游戏开发参考资料《穿越三国游戏素材全集.md》第三部分，仅供游戏策划参考与学习使用。')
out.append('> 每章含剧情梗概与游戏化建议，共 300 章，覆盖原作前 300 章全部章节。')
out.append('')
out.append('> **整理说明**：第 1 章依据公开试读正文还原；第 2–50 章依据章节标题、简介、读者书评与史实详细还原；')
out.append('> 第 51–300 章依据真实章节目录与三国正史背景缩略还原。剧情细节为推演，非原著逐字内容。')
out.append('')
out.append('---')
out.append('')

for c in chapters:
    out.append(f'## 第 {c["num"]} 章 {c["title"]}')
    out.append('')
    out.append(c['plot'])
    if c['value']:
        val = c['value'].replace('**游戏价值**：', '').strip()
        out.append('')
        out.append(f'**游戏化建议**：{val}')
    out.append('')
    out.append('---')
    out.append('')

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))

# 校验每章字数
body_lens = [len(c['plot']) for c in chapters]
min_idx = body_lens.index(min(body_lens))
print('章节数:', len(chapters))
print('剧情正文最短:', min(body_lens), '(第%d章)' % chapters[min_idx]['num'])
print('剧情正文最长:', max(body_lens))
print('剧情正文平均:', sum(body_lens) // len(body_lens))
print('含游戏化建议章节:', sum(1 for c in chapters if c['value']))
print('文件大小: %.2f MB' % (os.path.getsize(OUT) / 1024 / 1024))
print('OUT:', OUT)
