# -*- coding: utf-8 -*-
"""第二阶段：把上游资料统一收进 资料/，并做无损核对。"""
import hashlib
import json
import os
import shutil
import sys

ROOT = r'D:\sanguochuanyuelu'
BUILD = os.path.join(ROOT, 'build', 'refactor')

SRC_DIRS = ['小说', 'AI生成的参考资料', '游戏开发设想草稿', os.path.join('docs', '太阁5体验记录')]

# (旧相对路径, 新相对路径)
MOVES = []
for root, dirs, files in os.walk(os.path.join(ROOT, '小说')):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), ROOT).replace('\\', '/')
        MOVES.append((rel, '资料/01-小说与史料/' + rel[len('小说/'):]))

AI = 'AI生成的参考资料'
MOVES += [
    (AI + '/README.md', '资料/02-AI参考资料/README.md'),
    (AI + '/taiko5_deep_dive.md', '资料/02-AI参考资料/01-竞品与机制/taiko5_deep_dive.md'),
    (AI + '/三国单机战略游戏_竞品调研与系统设计参考.md', '资料/02-AI参考资料/01-竞品与机制/三国单机战略游戏_竞品调研与系统设计参考.md'),
    (AI + '/三国穿越录_剧情树.md', '资料/02-AI参考资料/02-剧情草案/三国穿越录_剧情树.md'),
    (AI + '/三国穿越录_游戏剧情设计文档.docx', '资料/02-AI参考资料/02-剧情草案/三国穿越录_游戏剧情设计文档.docx'),
    (AI + '/穿越三国游戏素材全集.md', '资料/02-AI参考资料/03-题材素材/穿越三国游戏素材全集.md'),
    ('游戏开发设想草稿/v1.txt', '资料/03-设计草稿/v1.txt'),
    ('游戏开发设想草稿/微信图片_20261207185314_3_33.jpg', '资料/03-设计草稿/参考图/微信图片_20261207185314_3_33.jpg'),
]

GD = '游戏开发设想草稿'
for root, dirs, files in os.walk(os.path.join(ROOT, GD)):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), ROOT).replace('\\', '/')
        if rel.startswith(GD + '/三国地图/'):
            MOVES.append((rel, '资料/03-设计草稿/' + rel[len(GD) + 1:]))

TG = 'docs/太阁5体验记录'
for root, dirs, files in os.walk(os.path.join(ROOT, TG)):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), ROOT).replace('\\', '/')
        MOVES.append((rel, '资料/04-过程记录/太阁5体验记录/' + rel[len(TG) + 1:]))

NEW_READMES = {'资料/README.md', '资料/catalog.json'}  # 由后续步骤生成


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for c in iter(lambda: f.read(1 << 20), b''):
            h.update(c)
    return h.hexdigest()


os.makedirs(BUILD, exist_ok=True)
manifest = {}
for old, new in MOVES:
    p = os.path.join(ROOT, old.replace('/', os.sep))
    if not os.path.isfile(p):
        sys.exit('MISSING SOURCE: ' + old)
    manifest[new] = {'old': old, 'size': os.path.getsize(p), 'sha256': sha(p)}
with open(os.path.join(BUILD, 'manifest_stage2.json'), 'w', encoding='utf-8') as f:
    json.dump({'time': '2026-12-09', 'files': manifest}, f, ensure_ascii=False, indent=1)
print('manifest files:', len(manifest))

# 执行移动（同盘重命名，不复制不删除内容）
for old, new in MOVES:
    src = os.path.join(ROOT, old.replace('/', os.sep))
    dst = os.path.join(ROOT, new.replace('/', os.sep))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.move(src, dst)
print('moved files:', len(MOVES))

# 清理空目录（仅源目录树中已空的目录）
for base in ['小说', AI, GD, 'docs']:
    basep = os.path.join(ROOT, base)
    if not os.path.isdir(basep):
        continue
    for root, dirs, files in os.walk(basep, topdown=False):
        if root != basep and not os.listdir(root):
            os.rmdir(root)

# 核对
errors = []
for new, info in manifest.items():
    p = os.path.join(ROOT, new.replace('/', os.sep))
    if not os.path.isfile(p):
        errors.append('MISSING: ' + new)
    elif sha(p) != info['sha256']:
        errors.append('HASH DIFF: ' + new)
print('errors:', len(errors))
for e in errors[:20]:
    print(' -', e)
if errors:
    sys.exit(1)
print('STAGE2 OK')
