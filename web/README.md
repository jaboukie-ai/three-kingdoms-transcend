# 网页版《三国穿越录》· 序章

这是《三国穿越录》的**唯一运行时**：纯静态网页，不需要安装、不需要服务器、不需要联网，双击 `index.html` 就能玩。剧情数据来自 `content/sanguo/`，经 `tools/build-web-content.mjs` 打包进本目录。

- 入口：`web/index.html`
- 剧情：`content/sanguo/`（改后需重新打包，见第五节）
- 运行时：原生 JavaScript，无框架、无构建步骤
- 存档：浏览器 `localStorage`，可导出 / 导入 JSON

---

## 一、怎么打开

### 电脑

1. 双击 `D:\sanguochuanyuelu\web\index.html`。
2. 浏览器打开后点「开始新游戏」，输入姓名、选性别，点「入世」。
3. 点击对话框 / 按 `Enter` / 空格继续；点选项或按数字键 `1–9` 选择。
4. 右上角「功能」：存档、读档、人物、旅程日志、音效开关、返回标题。

> 推荐 Chrome / Edge 最新版。Firefox 也可运行；Safari 未做过完整验证。
> 如果双击后白屏：右键 `index.html` →「打开方式」→ Chrome / Edge；仍白屏请看本文「六、常见问题」。

### 手机 / 平板

把 `web/` 整个文件夹拷到手机（或在电脑上开一个本地服务器，让手机访问同一 Wi-Fi），用手机浏览器打开 `index.html`。

- 竖屏、横屏都做了适配；轻点对话框继续，轻点选项做选择。
- 页面本身不滚动；长正文在卡片内部滑动，底部会提示「上下滑动」。

### 可选：本地服务器

`file://` 直接打开即可。若你的浏览器对本地文件限制较严，可在项目根目录运行：

```powershell
python -m http.server 8080
```

然后打开 `http://127.0.0.1:8080/web/index.html`。不需要 Node、不需要安装依赖。

---

## 二、界面规则（本版的设计约束）

这是按需求刻意定死的布局，不是临时样式：

- **全屏单画面**：`100dvh`，页面无滚动条，适配桌面与移动端。
- **没有顶部标题栏、没有左侧常驻信息栏、没有方案切换栏。**
- **右上角只有一个【功能】按钮**，点开后是纵向菜单；菜单本身是浮层。
- **右下角只有一张对话卡**：
  - 角色说话时，卡片右上方是人物立绘，卡片上沿挂「说话人签」（姓名 + 身份）；
  - 玩家说话时没有立绘，用姓名圆章代替。
- **旁白不挂签、不显示立绘、不显示对话框**：旁白卡出现在屏幕中央偏下，整组对话框（立绘 + 签 + 卡）隐藏。
- **内心独白（节点 `voice: "thought"`）也不挂签、不显示立绘**：文字浮在画面中央，**无对话框边框、无底色、无投影**，用浅灰月色斜体楷体（`--font-display`）+ 柔光墨影；独白出现时场景会压暗一档（`body.is-thought`），像退进回忆里，浅灰字才读得清；心声整段浮现、不逐字打字，中文断行不会在打字过程中来回跳。与旁白卡的区别就是“没框 + 灰字斜体 + 画面变暗”，一眼能分清“在想”还是“在说”。
- 对话框组、独白卡、旁白卡**同一时刻最多出现一个**；三者都没有时只显示场景。
- 选项 / 挑战按钮固定在卡片底部动作区，正文再长也不会把选项滚出屏幕。

美术方向参考《太阁立志传 5》：

- 米黄纸底、墨线、朱红印章、暗金内框；
- 场景优先用 AI 手绘背景图（`content/sanguo/backgrounds/`，1990 年代 PC 游戏水粉风），缺图时回退低饱和水墨程序化 SVG；
- 人物立绘沿用项目已有的 AI 水墨立绘，已抠成透明底。**新立绘、新背景都优先用豆包工作桌面端自动出图**（`tools/doubao-desktop/`），客户端不可用时再用 豆包网页版 → 即梦 → Bing，流程见 `.dsh/skills/free-image-gen/SKILL.md`；背景图规范见 `content/sanguo/backgrounds/README.md`。

---

## 三、目录结构

```text
web/
├─ index.html            页面骨架（唯一入口）
├─ css/
│  ├─ base.css           全屏、纸纹、场景层、基础排版
│  ├─ theme.css          纸面板、按钮、选项、印章、表单等视觉组件
│  └─ game.css           布局、立绘、对话框、菜单、弹层、响应式
├─ js/
│  ├─ core.js            剧情引擎（条件、效果、变量、技能、关系、结局）
│  ├─ save.js            存档槽、localStorage、导出 / 导入
│  ├─ scenes.js          场景层：背景图优先，缺图回退程序化 SVG
│  ├─ audio.js           WebAudio 音效
│  └─ ui.js              界面渲染、输入、标题 / 创建 / 结局 / 弹窗
├─ data/
│  └─ sanguo.js          由 content/sanguo 生成的内容包（勿手改）
├─ assets/portraits/     透明底立绘（构建时从 content/sanguo/portraits 抠图）
├─ assets/backgrounds/   场景背景图三端规格（prepare-web-backgrounds.py 裁切后由构建复制）
└─ tests/                浏览器内的引擎测试页（可选）
```

---

## 四、模块说明

### 4.1 `web/index.html`

| 项 | 内容 |
| --- | --- |
| 职责 | 唯一页面骨架：场景层、右上功能按钮与菜单、对话组、独白卡、旁白卡、标题页、角色创建、弹窗、结局页、提示层 |
| 不负责 | 不写业务规则、不内联大段脚本；所有逻辑在 `js/` |
| 对外接口 | 通过元素 id 被 `ui.js` 读取；无对外 API |
| 依赖 | `css/*.css`、`data/sanguo.js`、`js/*.js`（按顺序加载） |
| 数据 | 无 |
| 异常 | 任一脚本 404 会白屏；控制台会显示加载失败 |
| 验证 | 直接打开；标题页应出现「三国穿越录」与「开始新游戏」 |
| 修改 | 改结构时同步更新 `ui.js` 里的 `E` 元素表与 CSS 选择器 |

### 4.2 `web/css/base.css`

| 项 | 内容 |
| --- | --- |
| 职责 | 全屏布局、字体栈、纸纹、场景层、暗角、滚动条隐藏、可访问性基础 |
| 不负责 | 不定义具体组件皮肤（在 `theme.css`）与具体页面布局（在 `game.css`） |
| 关键约束 | `html, body` 固定 `100%`/`100dvh`，`overflow: hidden`；移动端禁止双击缩放与橡皮筋滚动 |
| 验证 | 任意页面都不应出现页面级滚动条 |
| 修改 | 改字体或底色会影响全部界面 |

### 4.3 `web/css/theme.css`

| 项 | 内容 |
| --- | --- |
| 职责 | 纸面板、暗金内框、朱红按钮、选项、说话人签、印章、输入框、技能条、菜单项等组件外观 |
| 不负责 | 不决定组件放在屏幕哪里 |
| 关键约束 | 颜色集中在 `:root` 变量；字体使用系统宋体 / 楷体，不加载网络字体；独白色 `--thought-ink` / `--thought-ink-soft` 也定在 `:root` |
| 验证 | 打开任意弹窗与对话卡，边框、纸纹、按钮状态应一致 |

### 4.4 `web/css/game.css`

| 项 | 内容 |
| --- | --- |
| 职责 | 页面级布局：场景、功能按钮/菜单、对话框组、立绘、说话人签、独白卡、旁白卡、标题、创建、结局、弹窗、响应式断点 |
| 关键约束 | 对话框组 `bottom` 右下；旁白卡 `bottom: 17vh` 中央；独白卡居中偏上 `bottom: 26vh`（只定位置，框与底色在 `theme.css` 里被去掉）；卡片 `max-height` 限制；正文滚动、动作区固定；`@media (max-width: 560px)` 与 `@media (max-height: 520px)` 两套移动规则 |
| 验证 | 桌面 1600×900、平板 1024×768、手机 390×844、小屏 360×640、横屏 844×390 均无页面滚动且卡片在屏内 |
| 修改 | 改卡片高度时同时检查动作区与正文滚动，避免选项被裁 |

### 4.5 `web/js/core.js`

| 项 | 内容 |
| --- | --- |
| 职责 | 剧情引擎：内容包解析、初始状态、条件求值、效果应用、节点进入、选项、挑战、结局、存档校验 |
| 对外接口 | 全局 `SG` 上挂 `buildPack`、`newState`、`StoryEngine`、`evalCondition`、`applyEffects`、`validateSave`、`formatValue`、`renderTemplate` 等 |
| 依赖 | 只依赖 `window.SG_CONTENT_PACKS` 的内容数据，不依赖 DOM |
| 数据 | 状态对象含 `player`、`flags`、`vars`、`skills`、`items`、`relations`、`log`、`current`、`day/time` 等；不直接写存储 |
| 异常 | 未知节点、无效选项、条件引用缺失会抛错；`validateSave` 对坏档返回错误列表 |
| 验证 | `node web/tests/engine.test.cjs`（纯 Node，无需浏览器） |
| 修改 | 改条件/效果语义必须同步 `docs/内容格式v0.1.md` 与 `web/tests/engine.test.cjs`，避免行为与契约分叉 |

### 4.6 `web/js/save.js`

| 项 | 内容 |
| --- | --- |
| 职责 | 存档槽管理：自动存档 + 4 个手动槽；localStorage 读写；坏档校验；导出 / 导入 JSON |
| 对外接口 | `SG.SaveStore`：`write(pack, slot, state, summary)`、`read(pack, slot)`、`listMetas(pack)`、`latest(pack)`、`remove(slot)`、`exportText(pack, state)`、`importText(pack, text)`、`available` |
| 依赖 | `core.js` 的 `validateSave`、`formatValue` |
| 数据 | key 前缀 `sanguo.web.save.v1.`；槽位 `auto`、`1`–`4`；值为 `{formatVersion, packId, packVersion, savedAt, summary, state}` |
| 异常 | localStorage 不可用时退回内存存储（关页即丢），界面会提示；导入非法 JSON / 版本不符会拒绝并提示 |
| 验证 | 冒烟测试覆盖手动存档、读档确认、读档回节点；导出/导入可在功能菜单里人工验证 |
| 修改 | 改存档结构时提升 `version` 并在 `validateSave` 里兼容旧档 |

### 4.7 `web/js/scenes.js`

| 项 | 内容 |
| --- | --- |
| 职责 | 场景层。优先加载 `web/assets/backgrounds/<背景id>/` 的 AI 背景图（`<picture>` 按屏幕比例选 desktop / tablet / phone 三端之一）；缺图或加载失败时回退 SVG 程序化绘制 15 个场景（官道、街市、医馆、乱葬岗、招贤榜、酒肆、桃园、客栈、青楼、民房、内城、城门、涿县酒肆、赌场、乞所） |
| 对外接口 | `SG.Scenes.init(root)`、`SG.Scenes.show(key, {instant})`、`SG.Scenes.specFor(key)`、`SG.SCENE_NAMES`；SVG 版每幕是 `{art(t), particles, wash}` |
| 依赖 | 背景图由 `tools/build-web-content.mjs` 复制进来；无图时全部内联 SVG，离线可用 |
| 数据 | 无持久化 |
| 异常 | 未知场景退回 `zhuo_road`；背景图 1.5 秒未加载完先显示 SVG，加载成功再替换；图片 404 直接回退 SVG，不报错 |
| 验证 | 桌面（1440×900）与手机（390×844）截图：有图时用图、无图时 SVG；`node --check web/js/scenes.js` |
| 修改 | 换美术：放图到 `content/sanguo/backgrounds/<id>/background.png` 并跑裁切/构建脚本；改 SVG 则替换 `SCENES`，保持 `show` 接口不变 |

### 4.8 `web/js/audio.js`

| 项 | 内容 |
| --- | --- |
| 职责 | WebAudio 合成音效：点击、翻页、盖章、选择、提示；音效开关持久化 |
| 对外接口 | `SG.Audio`：`unlock()`、`click()`、`page()`、`stamp()`、`choice()`、`toggle()`、`enabled` |
| 依赖 | 浏览器 WebAudio；首次交互后才创建 AudioContext |
| 数据 | localStorage key `sanguo.web.sound` |
| 异常 | 浏览器阻止自动播放时静默失败，不影响剧情 |
| 验证 | 点功能菜单「音效」应能开关；点击按钮有轻响 |
| 修改 | 加 BGM 时保持静音默认与开关入口 |

### 4.9 `web/js/effects.js`（演出解析）

| 项 | 内容 |
| --- | --- |
| 职责 | 把剧情文本里的演出标记翻译成真实的声音与画面：`【音效：…】` 交给 WebAudio 合成、`【画面：…】` 触发过渡/震动/闪光、`【场景转场：…】` 切场景、`【动作提示：…】` 触发动作类动画；同时把这些标记从正文里删掉，玩家只看到干净的台词 |
| 对外接口 | `SG.EffectParser`：`parseEffects(text)` → `{ cleanText, effects, thought }`、`stripThoughtTags(text)`、`executeEffects(effects, ctx)`、`normalizeText(text)`、`extendAudioEngine(SG.Audio)`；映射表 `SOUND_MAP` / `VISUAL_MAP` / `SCENE_MAP` 可扩展 |
| 标记语法 | 标记必须整段用 `【类别：内容】` 包住，类别为「音效 / 画面 / 场景转场 / 动作提示」；同段文本里可以出现多个，执行顺序即出现顺序 |
| 其它标记 | `【剧情判定：…】【道具触发：…】【状态变化：…】【获得：…】【失去：…】【战斗判定：…】【提示：…】` 只去掉标签、内容留作正文；整行 `【地名】` 去掉方括号当小标题，行内 `【客栈】` 换成「客栈」，选项按钮文案同样处理 |
| 旧写法兼容 | 正文行首的 `（心里）`/`（内心）`/`（心想）`/`（暗想）`/`（暗道）`/`（OS）` 会被剥掉，`parseEffects` 回 `thought: true`，`ui.js` 据此走独白样式；新内容请写 `voice: "thought"`，不要再把标记塑进正文 |
| 依赖 | `web/js/audio.js`（音效）、`web/js/scenes.js`（场景切换）；视觉过渡用 CSS 动画与 Web Animations API，不引第三方库 |
| 数据 | 不读写存档；纯函数解析 + 副作用执行，无全局状态 |
| 异常 | 单个特效执行失败只 `console.warn`，不阻断剧情；未命中映射表的音效回退为轻响，未命中场景关键词则不切场景（交给节点自身的 `location`） |
| 验证 | `node tools/verify-effects.mjs`（扫描全部剧情，列出纯演出节点、无效特效/场景、正文残留标记）；`node tools/verify-performance.mjs`（真实 Chrome 验证黑转白、空白卡片、标记泄漏、连点 70 次） |
| 修改 | 新增音效/画面/场景时只改三张映射表；改标记语法要同步 `MARKER_RE` 与 `docs/内容格式v0.1.md`；改独白前缀词表要同步 `THOUGHT_TAG_RE` 与 `docs/内容格式v0.1.md` §5.5 |

**纯演出节点（重点）**：正文去掉标记后为空、且没有选项/挑战/结局的节点（例如「纯黑缓慢淡入白光」「失控驿马直冲过来」），不会留一张空白卡片——`ui.js` 会收起对话组与旁白卡，把声音和画面演完，再自动进入下一节点（约 0.3 秒后翻页）。这类节点必须有 `next`，否则会停在无卡片的画面上；`tools/verify-effects.mjs` 会逐个检查。

### 4.10 `web/js/ui.js`

| 项 | 内容 |
| --- | --- |
| 职责 | 所有界面行为：打字机、对话/独白/旁白三卡互斥（`setCard()` 收 `dialogue` / `thought` / `narration`）、立绘与说话人签（主角也按节点 `portrait` 取立绘，无图才回退文字圆章）、选项/挑战、标题、创建、结局、功能菜单、存档/人物/日志弹窗、输入绑定、自动存档、调试参数；并负责演出编排（先解析 `effects.js`，纯演出节点收卡自动前进、无正文但有选项时收起空正文区） |
| 对外接口 | `SG.boot()`；调试用 `window.__SG`（`app`、`startNewGame`、`loadState`、`choose`、`advance`、`returnToTitle`） |
| 依赖 | `core.js`、`save.js`、`scenes.js`、`audio.js`、`effects.js` |
| 数据 | 只经 `SaveStore` 读写存档；不直接碰 localStorage |
| 异常 | 节点引用坏、立绘缺失时退回文字圆章并在控制台告警，不崩页面 |
| 验证 | `node tools/web-smoke.mjs`（真实 Chrome 点击 + 截图）与 `node tools/web-mobile-test.mjs`（触摸/横屏/小屏） |
| 修改 | 改卡片结构时同步 `E` 表、CSS 与两个测试脚本 |

### 4.11 `web/data/sanguo.js`

| 项 | 内容 |
| --- | --- |
| 职责 | 打包后的内容：`window.SG_CONTENT_PACKS.sanguo = { manifest, characters, skills, items, locations, story }` |
| 来源 | `content/sanguo/manifest.json` + 各 JSON + `story/*.json` |
| 生成 | `node tools/build-web-content.mjs`（会校验节点引用、条件/效果结构，失败则非零退出） |
| 约束 | **不要手改**；改内容请改 `content/sanguo/` 后重新生成 |
| 验证 | 生成脚本会打印节点数、连接数、输出体积；失败会指出文件与字段 |

### 4.12 `web/assets/portraits/`

| 项 | 内容 |
| --- | --- |
| 职责 | 网页版透明底立绘，按 `角色/变体/portrait.png` 组织；现有 12 张、覆盖全部角色，主角含「现代短袖 / 破旧布衣」两阶段 |
| 来源 | `content/sanguo/portraits/` 的白底 PNG，经 `tools/prepare-web-portraits.py` 去白底、裁边 |
| 约束 | 运行时不联网；`ui.js` 按角色 `portraits` 字段与 `wounded` 状态选图 |
| 验证 | 立绘不应出现白底方块；发丝与刀柄高光允许少量残留 |
| 修改 | 换图后重跑抠图脚本；不要直接覆盖 `content/` 原图 |

### 4.13 `web/tests/`

| 项 | 内容 |
| --- | --- |
| 职责 | 纯 Node 引擎测试：条件、效果、两条主线、全部节点可达、存档校验、立绘文件检查 |
| 依赖 | `../data/sanguo.js`、`../js/core.js`、`../js/save.js` |
| 验证 | `node web/tests/engine.test.cjs`，输出「全部通过：11 组断言」 |

### 4.14 `tools/build-web-content.mjs`

| 项 | 内容 |
| --- | --- |
| 职责 | 读取 `content/sanguo/`，校验并生成 `web/data/sanguo.js` |
| 用法 | `node tools/build-web-content.mjs` |
| 输出 | 节点数、连接数、体积；成功退出码 0 |
| 异常 | 缺文件、坏 JSON、坏引用时打印文件与字段并以非零退出 |

### 4.15 `tools/prepare-web-portraits.py`

| 项 | 内容 |
| --- | --- |
| 职责 | 把白底立绘转成透明 PNG：从四边泛洪去白底，保留画面内部白色高光；再做 1px 羽化与裁边 |
| 用法 | `python tools/prepare-web-portraits.py`（需要 Pillow + numpy） |
| 输出 | 覆盖 `web/assets/portraits/**/portrait.png` |
| 已知限制 | 原图是 JPEG 压缩的白底，发丝边缘可能残留极浅白边；刀柄高光等封闭白色会被保留 |
| 修改 | 换角色图后重跑；不要手抠单张，否则下次生成会被覆盖 |

### 4.16 测试脚本

| 脚本 | 用途 | 命令 |
| --- | --- | --- |
| `web/tests/engine.test.cjs` | 纯 Node 引擎测试：条件、效果、两条主线、全部节点可达、存档校验、立绘文件齐全 | `node web/tests/engine.test.cjs` |
| `tools/web-smoke.mjs` | 真实 Chrome：标题、创建、对话、独白、旁白、选项、菜单、人物、存档、读档、结局、手机布局；输出截图 | `node tools/web-smoke.mjs` |
| `tools/web-mobile-test.mjs` | 真实触摸：轻点继续、轻点选项、360×640 / 844×390 / 1024×768 布局 | `node tools/web-mobile-test.mjs` |
| `tools/verify-effects.mjs` | 剧情文本体检：统计纯演出节点、纯选项节点、特效与场景分布，报出无效种类和会漏到正文的标记 | `node tools/verify-effects.mjs` |
| `tools/verify-performance.mjs` | 真实 Chrome 演出验收：黑幕淡入白光、场景出现、纯演出节点不显示空白卡、制作标记不外泄、连点 70 次无空白卡/无报错 | `node tools/verify-performance.mjs` |
| `tools/cdp.mjs` | 极简 Chrome DevTools Protocol 封装，供上面几个浏览器测试复用 | 被调用 |

浏览器测试会启动本机 Chrome / Edge 的无头实例，使用临时用户目录，不碰你的日常浏览器数据。截图输出到 `build/web-shots/`；演出验收的截图在 `build/perf-shots/`（这两个目录都是可再生成的，已在 `.gitignore` 里排除）。

---

## 五、内容与剧情

- 内容包：`content/sanguo/manifest.json`，`story/` 下按章分文件。
- 节点字段：`id`、`speaker`、`portrait`、`text`、`choices`、`next`、`effects`、`conditions`、`challenge`、`ending` 等，完整契约见 `docs/内容格式v0.1.md` 与 `schema/`。
- 序章共 137 个节点、1 个结局节点；救人线接桃园，拦官军线以「野民」身份入城，继续涿县城探索。乞所休息后会经过 `shelter_clothes_change` 节点，主角由现代短袖换成破旧布衣。
- 玩家姓名与性别只影响称呼和少量分支，不改变主线。
- 条件 / 效果语义由 `core.js` 实现；`skill levelGte` 按技能等级比较（不是经验值）。

改剧情后必须重新生成网页数据：

```powershell
node tools/build-web-content.mjs
```

然后刷新浏览器。若不重新生成，网页仍读旧的 `web/data/sanguo.js`。

---

## 六、常见问题

**打开是白屏。**
先看浏览器控制台（F12）。常见原因：`web/js/*.js` 或 `web/data/sanguo.js` 没跟 `index.html` 一起拷走；或浏览器禁止本地脚本。确认 `web/` 目录结构完整，或改用本地服务器方式打开。

**字体不对 / 像宋体。**
网页使用系统字体栈：楷体（标题）、宋体/思源宋体（正文）。没装楷体的系统会退回宋体，不影响可读性，也不联网加载字体。

**存档在哪？换电脑怎么办？**
存在当前浏览器的 `localStorage`，按浏览器 + 文件路径隔离。换浏览器、换电脑、清理浏览器数据都会丢失。用「功能 → 存档 → 导出当前存档」保存 JSON，在新环境「导入存档文件」恢复。

**手机上没有声音。**
iOS / Android 要求用户先触摸页面才允许音频。点一下屏幕再开音效即可；剧情不依赖声音。

**立绘边缘有白边。**
原图是白底 JPEG，抠图对发丝和半透明水痕有极限。可换更干净的原图，或调 `tools/prepare-web-portraits.py` 的阈值后重跑；不要手改单张。

**为什么没有背景音乐？**
本版只做了轻量操作音效，避免无授权音乐与额外体积。BGM 可在 `audio.js` 里扩展，保持默认静音与开关。

**手机横屏时字很小。**
横屏矮屏优先保证选项完整，正文会缩小；这是有意的取舍。需要更大字可把手机竖回来。

---

## 七、已知限制

- 只在 Windows 上的 Chrome / Edge 无头与有头环境验证过；Safari、Firefox、旧版 Android WebView 未完整验证。
- 立绘是「白底转透明」而不是专业抠图，深色衣服边缘在浅色背景上可能有一圈极淡白边。
- 场景默认是程序化 SVG；放入 AI 背景图后自动改用背景图，但**15 张图尚未全部出图**，此时按场景逐张回退。
- 没有 BGM、没有语音、没有过场动画。
- 存档是浏览器本地存储，不是云存档；清理浏览器数据会丢失，需手动导出备份。
- 没有 PWA / 离线安装清单；离线可用是因为所有资源都在本地文件夹，不是 Service Worker。
- 没有多语言；界面与剧情均为简体中文。

---

## 八、维护者须知

- 网页版的数据来自 `content/`，运行时在 `web/js/`。改内容格式时先改 `docs/内容格式v0.1.md` 与 `schema/`，再同步 `web/js/core.js`（执行）与 `tools/build-web-content.mjs`（打包校验）。
- 内容改动后必须重新打包：`node tools/build-web-content.mjs`，否则网页仍读旧数据。
- 新增场景：在 `scenes.js` 的 `SCENES` 里加一项程序化画法；若已有背景图，把图放进 `content/sanguo/backgrounds/<id>/`，在 `locations.json` 填 `backgroundImage`，跑 `prepare-web-backgrounds.py` + `build-web-content.mjs` 即可。
- 新增角色立绘：先按 `.dsh/skills/free-image-gen/SKILL.md` 的免费顺序（豆包 → 即梦 → Bing Image Creator）出白底 4:5 图，放进 `content/sanguo/portraits/<id>/<variant>/portrait.png`，跑 `prepare-web-portraits.py`，再在角色 JSON 里登记。
- 新增场景背景：按 `content/sanguo/backgrounds/README.md` 出 16:9 1920×1080 图，写 `prompt.txt` 与 `background.json`，再跑上面两步。
- 新增界面组件：先加 `theme.css` 的组件样式，再在 `game.css` 里排版，最后在 `ui.js` 里绑定；不要写内联样式。
- 新增一种卡片（如内心独白）：在 `index.html` 里加一张 `panel--xxx` 卡，在 `ui.js` 的 `CARD_KINDS` / `cardOf()` 里登记，在 `showNode()` 里定拉何选卡；样式上先回掉 `theme.css` 的 `.panel` 纸框，再在 `game.css` 定位置。
- 改过 `css/` 或 `js/` 里的文件，记得把 `index.html` 里对应的 `?v=` 升一位（现在三个 css 与四个 js 共用版本号），否则老玩家浏览器拿着缓存里的旧样式，会出现“代码对了但看上去没变”。
- 任何布局改动后，至少跑：
  ```powershell
  node web/tests/engine.test.cjs
  node tools/build-web-content.mjs
  node tools/web-smoke.mjs
  node tools/web-mobile-test.mjs
  ```
- 交付前检查：无页面滚动、无 404、无控制台报错、标题/创建/对话/独白/旁白/选项/菜单/存档/读档/结局/手机竖屏/手机横屏全部走一遍。
