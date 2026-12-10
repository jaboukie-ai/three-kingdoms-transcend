# -*- coding: utf-8 -*-
"""修复华阳国志/东观汉记：正文是 h1 后的裸文本节点，非 <p> 包裹。
重新抓取并用改进提取器覆盖写回。"""
import json, re, html, subprocess, time, os

TMP = r'C:\Users\admin\WorkBuddy\2026-12-06-22-43-27\.tmp_fetch'
ROOT = r'D:\sanguochuanyuelu\资料\01-小说与史料'
GROUP = {'华阳国志': '03-编年·方志·辑佚', '东观汉记': '03-编年·方志·辑佚'}
BASE = 'https://wenshuoge.com'
UA = 'Mozilla/5.0'
FIX = {
    10300: ('华阳国志', '东晋·常璩 撰。记载巴蜀地区历史地理与人物，含大量蜀汉史料，十二卷。'),
    10308: ('东观汉记', '东汉官修，多人撰。东汉起居注与列传辑佚，三国人物先世史料。'),
}

def curl(url, retry=4):
    for i in range(retry):
        r = subprocess.run(['curl','-k','-sS','-L','--max-time','40','-A',UA,url],
                           capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 100:
            return r.stdout
        time.sleep(1.5*(i+1))
    return None

def get_index(bid):
    page = curl(f'{BASE}/book/{bid}/').decode('utf-8','replace')
    m = re.search(r'(/api/v2/reader/\d+/[0-9a-f]+/index)', page)
    return json.loads(curl(BASE + m.group(1)).decode('utf-8','replace'))

def extract_text(h):
    """兼容两种结构：<p>包裹的段落，以及 h1 后的裸文本节点。"""
    # 情形1：有 <p> 标签 → 用原逻辑
    if re.search(r'<p[^>]*>', h):
        parts = re.findall(r'<(h[1-3]|p)[^>]*>(.*?)</\1>', h, re.S)
        out = []
        for tag, inner in parts:
            t = html.unescape(re.sub(r'<[^>]+>', '', inner))
            t = re.sub(r'\s+', '', t).strip()
            if not t:
                continue
            out.append(f'\n【{t}】\n' if tag == 'h1' else (f'\n{t}\n' if tag.startswith('h') else t))
        result = '\n'.join(out)
        if len(result) > 200:
            return result
    # 情形2：h1 后是裸文本 → 去标签后取全部文本，按 h 标记分段
    h = re.sub(r'<h1[^>]*>(.*?)</h1>', r'\n【\1】\n', h, flags=re.S)
    h = re.sub(r'<(h2|h3)[^>]*>(.*?)</\1>', r'\n\2\n', h, flags=re.S)
    h = re.sub(r'<br\s*/?>', '\n', h)
    text = html.unescape(re.sub(r'<[^>]+>', '', h))
    text = re.sub(r'[ \t]+', '', text)
    text = re.sub(r'\n{3,}', '\n\n', text).strip()
    return text

for bid, (title, desc) in FIX.items():
    print(f'\n=== 修复 {title} (book {bid}) ===', flush=True)
    idx = get_index(bid)
    chapters = idx.get('chapters', [])
    rev = idx['revisionId']
    contents = []
    for n, ch in enumerate(chapters, 1):
        bu = ch.get('bodyUrl')
        if not bu:
            bu = f'/api/v2/reader/{bid}/{rev}/chapters/{ch["id"]}/{ch.get("part",0)}/original.html'
        raw = curl(BASE + bu)
        if raw is None:
            print(f'  #{n} 抓取失败', flush=True)
            continue
        text = extract_text(raw.decode('utf-8','replace'))
        if len(text) < 50:
            print(f'  #{n} 正文过短({len(text)})，仍写入', flush=True)
        contents.append((ch.get('title', f'第{n}'), text))
        time.sleep(0.15)

    outdir = os.path.join(ROOT, '01-公版原典', GROUP[title], title)
    os.makedirs(outdir, exist_ok=True)
    outpath = os.path.join(outdir, f'{title}.txt')
    header = (f'《{title}》\n{desc}\n\n'
              '【说明】本书为公有领域古籍，全文取自公开数字化的公版书平台 wenshuoge.com，'
              '仅供个人研读与游戏开发参考。\n'
              f'共 {len(contents)} 卷/章。\n\n' + '=' * 40 + '\n\n')
    with open(outpath, 'w', encoding='utf-8') as f:
        f.write(header)
        for ctitle, text in contents:
            f.write(f'## {ctitle}\n\n{text}\n\n')
            f.write('=' * 40 + '\n\n')
    print(f'DONE {title}: {len(contents)}章 {os.path.getsize(outpath)//1024}KB', flush=True)
