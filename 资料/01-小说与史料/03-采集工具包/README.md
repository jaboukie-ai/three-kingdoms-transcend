# 采集工具包

> 这里放的是「怎么把这些资料找回来」的工具，不是资料本身。
> 脚本默认把产物写回本资料库的对应目录，详见 `novel-research-kit/README.md`。

## split_book.py（新增书时用）

把一本公版古籍 TXT 拆成「整本 + 分卷/ + README.md」，与库内现有 17 本书结构一致，自带无损自检。

```bat
python 资料\01-小说与史料\03-采集工具包\split_book.py 原书.txt 资料\01-小说与史料\01-公版原典\<分类>\<书名> ^
  --title 书名 --author "作者·朝代" --genre "体裁" --unit 卷 --source wenshuoge.com ^
  --notes "这本书讲什么、适合做剧情里的什么"
```

成功后目录为：`<书名>.txt`（原样）、`分卷/001_卷名.md`（逐字保留）、`README.md`（书目信息 + 全卷目录）。
拆完记得在 `小说/catalog.json` 与 `小说/00-索引/书目总表.md` 登记。

## novel-research-kit

[novel-research-kit](novel-research-kit/README.md)：本次资料收集用到的下载、整理与总结技能包。

- `SKILL.md`：版权分流 + 四条工作流（公版抓取 / 正版书单 / 剧情大纲 / 免费章节总结）
- `references/`：版权边界、站点解析、总结流水线、踩坑记录
- `scripts/`：24 个可复用脚本

## 产物落点（重构后的路径）

| 脚本 | 产物 |
| --- | --- |
| `fetch_wenshuoge.py` / `fetch_sanguo_sources.py` / `fix_two_books.py` | `../01-公版原典/<分类>/<书名>/<书名>.txt` |
| `fetch_sanguoyanyi.py` | `../01-公版原典/01-演义/三国演义/三国演义.txt` |
| `merge_zztj.py` | `../01-公版原典/03-编年·方志·辑佚/资治通鉴/资治通鉴.txt` |
| `extract_outline.py` / `generate_outlines.py` / `merge_summaries.py` | `../02-网文研究资料/剧情大纲/` |
| `build_reading_list.py` | `../02-网文研究资料/书单/网络小说正版阅读清单.md` |

## 注意

- 抓回来的整本写入后，需按各书 `README.md` 的目录格式重新分卷（当前分卷由重构流程生成）。
- 脚本内的 `ROOT` / `TMP` 是本机路径，换机器要改。
- 只抓公版古籍；在版权期内的网文只能做书单与梗概，禁止下载正文。
