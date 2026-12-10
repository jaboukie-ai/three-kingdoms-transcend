# 小说资料收集与整理技能包（novel-research-kit）

这是把《三国穿越录》游戏资料整理过程中用到的**下载方法、剧情总结方法、脚本工具和踩坑经验**固化成的技能包，便于以后同类任务直接复用，也便于换一台机器或换一个 AI 接手。

## 目录结构

```
novel-research-kit/
├── SKILL.md                 # 技能主文档：版权分流 + 四条工作流 + 资源索引
├── references/
│   ├── copyright-boundary.md  # 版权判断规则（最重要，先读）
│   ├── site-parsing.md        # 文硕阁/5000yan/起点/QQ阅读的 API 与 HTML 结构
│   ├── summary-pipeline.md    # 免费章节剧情总结流水线与格式模板
│   └── pitfalls.md            # 反爬、限流、误判、字数口径等踩坑记录
└── scripts/                   # 24 个可复用脚本
    ├── 公版抓取：probe_sources / verify_books / fetch_wenshuoge /
    │             fetch_sanguoyanyi / fetch_zztj_shard / merge_zztj /
    │             fetch_sanguo_sources / fix_two_books
    ├── 资料整理：build_reading_list / extract_outline /
    │             extract_books / generate_outlines
    ├── 网站抓取：book_list / qidian_pipeline / smart_fetch /
    │             qq_fetch / qq_fetch2 / probe_books / probe_qq
    └── 验收合并：make_tasks / merge_summaries / check_all_sums /
                  check_final / locate_over
```

## 如何在 WorkBuddy 中启用

本包放在 `资料/01-小说与史料/03-采集工具包/novel-research-kit/`，**默认不会被自动加载**。想让 WorkBuddy 遇到相关任务时自动调用，任选一种：

1. **复制到用户技能目录**（推荐，对所有项目生效）：
   把整个 `novel-research-kit` 文件夹复制到：
   `C:\Users\admin\.workbuddy\skills\`
2. **复制到项目技能目录**（仅当前工作区生效）：
   复制到当前工作区的 `.workbuddy\skills\` 下。

复制后重启会话即可。也可以不复制，需要时把 `SKILL.md` 的内容贴给 WorkBuddy 参考。

## 换机器使用前必改

脚本内硬编码了本机路径，注释标有 `TMP` / `OUTDIR` 的常量，需改成新环境路径：

- `ROOT`：资料库根目录，默认 `D:\sanguochuanyuelu\资料\01-小说与史料`；公版书按 `GROUP` 表落到 `01-公版原典/<分类>/<书名>/`
- `TMP`：临时工作目录（原为 WorkBuddy 的 `.tmp_fetch`）

## 重要提醒

- **先读版权边界**：公版古籍可下载全文，在版权期内的商业网文只能做正版清单 + 概括性剧情总结，盗版源禁止使用。
- **脚本依赖**：Python 3、`curl`（Windows 下为 Git Bash 自带）。部分站点需联网。
- **站点可能改版**：API 端点与 HTML 结构会变，失效时按 `references/site-parsing.md` 的描述重新抓页面分析。
