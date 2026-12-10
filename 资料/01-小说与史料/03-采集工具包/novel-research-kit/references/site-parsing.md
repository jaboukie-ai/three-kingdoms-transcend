# 站点解析规则

记录各来源站的 API 端点、HTML 结构与实测特性。站点可能改版，失效时重新抓页面分析。

## 文硕阁（wenshuoge.com）— 公版古籍主力来源

专门收录公共版权书籍的网络图书馆，在线阅读无需登录。

### 搜索
- 端点：`https://wenshuoge.com/search?q=<urlencoded书名>`（参数是 `q`，**不是** `keyword`；用错会返回默认热门书）
- 结果块结构：
  ```
  <li class="search-result">
    <a class="search-result-link" href="/book/10300/...">
      <h2 class="result-title"><mark>华阳国志</mark></h2>
      <span class="result-author">常璩</span>
  ```
- 用 `probe_sources.py` 批量探测，`verify_books.py` 验证章节数。

### Reader API
1. 书籍页 `https://wenshuoge.com/book/<id>/` 里正则提取 reader 索引：
   ```
   (/api/v2/reader/\d+/[0-9a-f]+/index)
   ```
2. 索引 JSON 含 `chapters`（每章 `id`、`title`、`bodyUrl`）与 `revisionId`。
3. 正文：`https://wenshuoge.com/api/v2/reader/<id>/<rev>/chapters/<chapter_id>/<part>/original.html`
   - 若无 `bodyUrl`，按上式拼：`part` 默认 0。

### 正文提取（重要踩坑）
两种结构，必须兼容：
- **结构一**：正文包在 `<p>` 里 → 用 `extract_text` 抓 `<h1/h2/h3/p>` 标签内文本。
- **结构二**（《华阳国志》《东观汉记》）：正文是 `<h1>` 后的**裸文本节点**，无 `<p>` 包裹。普通提取器只会抓到标题，文件只有 1-2 KB。
  - 兼容做法：先把 `<h1>...</h1>` 替换为 `\n【标题】\n`，再去掉所有标签取全文，压缩空格与连续换行。
  - 参考 `fix_two_books.py`。
- 少量 49 字节的短章是有效的卷标题页，不要误判为失败。

### 已验证 book id（2026-12）
三国志 35、后汉书 76、资治通鉴 25、华阳国志 10300、后汉纪 10201、东观汉记 10308、后汉书补逸 10059、汉末英雄记 10238、九州春秋 10298、汉晋春秋 9436、襄阳耆旧记 9528、高士传 10262、世说新语 4、搜神记 69、博物志 162、诸葛亮集 3876。

## 5000yan（sanguo.5000yan.com）— 《三国演义》

- 首页提取 `https://sanguo.5000yan.com/\d+.html` 章节链接。
- 正文容器：`<article class="reading-content">`，取其中 `<p>` 段落。
- 参考 `fetch_sanguoyanyi.py`。
- 踩坑：源站第一百二十回末尾古诗缺字截断，需用 WebSearch 找完整版本手工替换。

## 起点中文网 — 免费章节

- 桌面站 `www.qidian.com` 返回 202 反爬页，改用移动端 `m.qidian.com`。
- 目录：`https://m.qidian.com/book/<bookid>/catalog`，正则提取 `//m.qidian.com/chapter/<bookid>/(\d+)/`。
- 章节：`https://m.qidian.com/chapter/<bookid>/<cid>/`，标题在 `<h1>`，正文在 `<p>`。
- WAF 403 时退避：检测到响应前 600 字符含 `WAF`，暂停 45-65 秒再试（`smart_fetch.py` 的 `polite_get`）。
- 目录页可能返回空标题，从章节页 `<h1>` 补取。

## QQ 阅读（m.read.qq.com）— 起点替代源

- 章节：`https://m.read.qq.com/read/<qqid>/<n>`（n 从 1 递增）。
- 正文容器：`<div id="chapterContent" class="isTxt chapter-content">`，取其中 `<p>`；标题在 `<h1>`。
- 书号映射**不统一**，不能靠固定偏移推算。用 `probe_qq.py` 探测，或用 WebSearch 查。
  - 已验证映射示例：1046888441→《三国：开局误认吕布为岳父》、51052483→《三国：吾乃吕布！》、50489031→《人中吕布，匡扶汉室》、1045852105→《玄德》。
- 并发抓取会被限流（都停在第 30 章，返回短内容）；改串行 + 短内容退避重试（`qq_fetch2.py`）。
- 单独重试被限流的章节通常是完整 2000+ 字正文，说明是限流而非付费墙。

## 付费墙识别

- 完整正文字数通常 >500；付费墙试读片段约 90-110 字。
- 用连续短章计数 `short_streak >= 3` 判定付费墙，避免把公告章/上架感言等短章误判。
- 上架感言等非剧情章：如实标注性质，仍写一条概括（字数凑够），不要伪装成正文章节。
