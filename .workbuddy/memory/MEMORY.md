# 项目长期记忆（《三国穿越录》）

- 项目定位：现代人穿越 184 年涿郡的分支叙事 RPG；根 README §4 是架构约定（内容/运行时/工具/商业服务分层，内容开放、商业单独授权）。
- 技术路线（2026-12-10 起）：**已全面转 web，Godot 路线全部删除**。唯一运行时是纯静态网页 `web/`（原生 JS，双击 `web/index.html` 即玩，零安装/零服务器/零联网）。内容包为纯 JSON（`docs/内容格式v0.1.md`），运行时不写死题材。
- 已删除（2026-12-10）：`runtime/`、`sdk/`、`tools/ContentTool/`、`vendor/`（Godot 安装包）、`examples/starport/`、`build/shots/`、`.nuget/`、`play.bat`、`run_checks.bat`、`setup-dev.ps1`、`.local/paths.cmd`、`schema/bundle.schema.json`（.gpack 格式）。保险备份在项目外 `D:/_sanguo_godot_backup_20261210`（268MB，用户不知情）。
- 关键约定：改内容格式必须同步 `docs/内容格式v0.1.md`、`schema/`、`web/js/core.js`、`tools/build-web-content.mjs`；改内容后必须跑 `node tools/build-web-content.mjs` 重新打包，否则网页读旧数据；改存档结构需提升 `save.js` 的 version 并在 `core.js` 的 `validateSave` 兼容旧档。
- 立绘约定：角色多立绘写在 `characters.portraits`，节点用 `portrait` 指定变体；图放 `content/<pack>/portraits/<角色>/<变体>/`（portrait.png + prompt.txt + portrait.json 记录模型/时间/种子）。图片必须纯白底、4:5；由 `tools/prepare-web-portraits.py` 构建时抠透明底写入 `web/assets/portraits/`，无图退回文字徽章。规范见 `docs/立绘资产规范.md`。
- 出图约定：人物肖像、场景背景等需要 AI 出图时，首选用本机「豆包工作」桌面端自动出图（`tools/doubao-desktop/`，驱动专用实例 + 去水印 + 批量）；客户端不可用时再用网页版，顺序为豆包 → 即梦 → Bing Image Creator，登录与 cookie 保活用 `tools/imagegen/`。流程与提示词规范见 `.dsh/skills/free-image-gen/SKILL.md`。场景背景已接入网页版（`web/assets/backgrounds/`，缺图回退 SVG）。
- 验证入口：`node web/tests/engine.test.cjs`（11 组断言）+ `node tools/build-web-content.mjs`（打包校验）；浏览器验收 `tools/web-smoke.mjs`、`tools/web-mobile-test.mjs`、`tools/verify-performance.mjs`（需 Node 22+）。本机 node 在 `C:/Program Files/nodejs/node.exe`。
- 用户偏好：非技术用户，先说结论与影响；喜欢结构化表格与"已有/计划"诚实标注；允许用低成本子 Agent（hy4-flash 等）做低难度任务，核心由主 Agent 把关。
- 资料可信度：`资料/02-AI参考资料/` 默认不可信，史实以 `资料/01-小说与史料/` 的公版典籍为准，演义与信史分开写。
- 资料区结构（2026-12-09 两次整理）：仓库根 `资料/` 下分 `01-小说与史料`（入口 README + catalog.json；古籍在 `01-公版原典/<体裁>/<书名>/`，整本 `<书名>.txt` + `分卷/*.md`；网文资料在 `02-网文研究资料`；采集脚本在 `03-采集工具包`）、`02-AI参考资料`（竞品/剧情草案/题材素材）、`03-设计草稿`（v1.txt、三国地图、参考图）、`04-过程记录`（太阁5观察）。改书只改整本 txt 再重新拆分。
