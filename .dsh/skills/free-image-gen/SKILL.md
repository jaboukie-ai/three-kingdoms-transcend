---
name: free-image-gen
description: 当《三国穿越录》需要 AI 绘制人物肖像、立绘、场景背景等图片时使用。首选用本机「豆包工作」桌面端自动出图（tools/doubao-desktop），网页版/即梦/Bing 作为备用，包含提示词、出图规格、去水印、登记和验收流程。
---

# AI 出图（项目技能）

## 这个技能解决什么

项目里凡是需要 AI 画图的地方——人物立绘、任务肖像、场景背景、道具图——**先走本机「豆包工作」桌面端**，由脚本自动贴提示词、取回原图；不先动付费 API。客户端不行时，再依次用豆包网页版、即梦、Bing Image Creator。

```text
1. 豆包工作（桌面端，自动）  tools/doubao-desktop/     ← 默认
2. 豆包网页版                 https://www.doubao.com/
3. 即梦                       https://jimeng.jianying.com/
4. Bing Image Creator         https://www.bing.com/images/create
```

前一站能出合格图就停，不要"四家都跑一遍比稿"。都不行（登录不上、审核不过、额度用尽、风格始终不合格）才回退到内置 `generate_image` 等方案，并把原因写进对应资产的生成记录。

> 免费额度、排队时间、审核规则由站点随时调整，以实际显示为准；本技能只约定"先试哪家、怎么留痕"。

---

## 一、各渠道定位

| 顺序 | 渠道 | 入口 | 强项 | 登录方式 |
| --- | --- | --- | --- | --- |
| 1 | 豆包工作（桌面端） | 本机已安装的程序；脚本 `tools/doubao-desktop/` | 中文提示词理解好，能自动批量出图、直接下载原图 | 程序里登录一次，长期有效 |
| 2 | 豆包网页版 | <https://www.doubao.com/> | 与客户端同源，适合偶发单张 | 手机号 / 抖音扫码 |
| 3 | 即梦 | <https://jimeng.jianying.com/> | 画面完成度高，适合风格化场景、立绘 | 手机号 / 剪映账号 |
| 4 | Bing Image Creator | <https://www.bing.com/images/create> | 英文提示词稳定，适合构图探索 | Microsoft 账号（需国际网络） |

**区域限制**：Bing Image Creator 未对大陆/港澳开放；被重定向到 `cn.bing.com` 或返回 404 时视为不可用，直接跳过，不阻塞任务。

---

## 二、首选：豆包工作桌面端（自动）

详细接口、异常与替换说明见 [`tools/doubao-desktop/README.md`](../../tools/doubao-desktop/README.md)。日常只需要记住四步：

```bash
# 1) 启动专用实例（不碰你正在用的豆包窗口；只需一次，之后一直开着）
node tools/doubao-desktop/driver.mjs launch

# 2) 出一张：贴提示词 → 等图 → 下载原图
node tools/doubao-desktop/generate.mjs \
  --prompt-file content/sanguo/backgrounds/street_market/prompt.txt \
  --name street_market \
  --out .local/doubao-desktop/out

# 3) 去水印（裁底边）+ 16:9 + 1920x1080
python tools/doubao-desktop/trim.py .local/doubao-desktop/out/street_market.png \
  content/sanguo/backgrounds/street_market/background.png

# 4) 批量（自动跳过已有 background.png 的场景）
node tools/doubao-desktop/batch.mjs
```

要点：

- 使用**独立配置目录** `.local/doubao-desktop/profile`，与日常豆包互不影响；首次需要用户本人登录一次。
- 脚本走的是程序正常界面：聚焦输入框、粘贴、回车、等"已完成图片生成"、按图片地址下载。
- 豆包原图右下角带"豆包 AI 生成"水印，`trim.py` 默认裁掉底部 5% 高度；若水印更高，加 `--bottom 0.07`。
- 额度有限：`generate.mjs` 退出码 3 表示疑似额度/风控限制，`batch.mjs` 会停止后续生成，**不要反复重试**，等次日额度或换渠道。

---

## 三、备用：网页通道（登录态保活）

只有客户端不可用时才用。三站在一个**项目专用 Chrome 配置**里登录，不污染日常浏览器。

| 项目 | 值 |
| --- | --- |
| 配置目录 | `.local/imagegen/chrome-profile/`（已 gitignore） |
| 打开登录窗口 | `powershell -ExecutionPolicy Bypass -File tools/imagegen/browser.ps1` |
| 只打开某一站 | 末尾加 `-Site jimeng` 或 `-Site doubao`；只开 Bing 加 `-BingOnly` |
| 登录态状态 | `.local/imagegen/status.json` |
| 后台保活 | Windows 计划任务 `Sanguo-FreeImage-CookieRefresh`，每 6 小时刷新一次 |

- 首次：运行登录窗口 → **用户本人手动登录** → 关掉窗口 → 跑一次 `refresh.ps1` 确认 `loggedIn: true`。
- cookie 等同账号凭据：只留在 `.local/imagegen/`，不导出、不提交、不发外部服务；`status.json` 只记 cookie 名称，不记值。
- 人工出图后同样按第四节登记与验收。

---

## 四、出图流程

### 4.1 人物立绘（运行时已支持）

完整格式契约见 `docs/立绘资产规范.md`，这里只列顺序：

1. **读母版**：`content/sanguo/portraits/prompt-template.md`，按填空规则写 `prompt.txt`。
2. **出图**：优先 `tools/doubao-desktop/generate.mjs`；客户端不可用时再用网页三站。竖幅 4:5、纯白背景。
3. **后期**：裁成 4:5、纯白背景（#FFFFFF），去掉水印/文字/边框/投影；处理方式写进 `portrait.json` 的 `notes`。
4. **落盘**：`content/<包>/portraits/<角色id>/<变体id>/portrait.png`。
5. **登记**：`portrait.json` 的 `status` 改 `done`，`model.provider` 写实际渠道（如 `豆包工作（桌面端）`、`豆包`、`即梦`），`model.name` 写页面显示的模型名，`seed` 不支持就留 `null`，`generatedAt` 写日期。
6. **接入**：`characters.json` 的 `portraits` 登记变体；剧情节点用 `"portrait": "<变体id>"` 指定。
7. **验收**：
   ```bash
   python tools/prepare-web-portraits.py
   node tools/build-web-content.mjs
   ```
   打开 `web/index.html` 走到该角色台词，确认立绘头肩完整、透明底干净、没被台词框挡脸。

### 4.2 场景背景（运行时已支持）

目录、母版、登记字段和验收清单见 `content/sanguo/backgrounds/README.md`，这里只列顺序：

1. **读母版**：`content/sanguo/backgrounds/prompt-template.md`，写 `backgrounds/<背景id>/prompt.txt`。
2. **出图**：一次补齐多张用 `node tools/doubao-desktop/batch.mjs`（自动跳过已有 `background.png` 的场景，逐张出图、去水印、登记）；单张用 `node tools/doubao-desktop/generate.mjs --prompt-file ... --name <背景id>`；横幅 16:9。
3. **去水印 + 定尺**：batch 自动调用；手动时 `python tools/doubao-desktop/trim.py <原图> content/sanguo/backgrounds/<背景id>/background.png`。
4. **登记**：batch 自动写；手动时把 `background.json` 的 `status` 改 `generated`，写 `model.*`、`generatedAt`、`notes`。
5. **接入**：`locations.json` 对应地点填 `backgroundImage`（通常与文件夹同名）。
6. **验收**：
   ```bash
   python tools/prepare-web-backgrounds.py
   node tools/build-web-content.mjs
   ```
   生成网页三端规格并打包；打开 `web/index.html` 切场景、切桌面/手机宽度检查核心元素没被裁掉。图片、提示词、模型记录三者需齐全。

提示词里写清：时代/地域、场景类型、必有的功能场所与道具、留白区域（给对话框/立绘让位）、禁止文字与水印。

---

## 五、提示词与验收要点

**人物立绘硬约束（运行时依赖）：**

- 竖幅 4:5，建议 1024×1280，高度不超过 1400。
- 纯白背景 #FFFFFF，平整无纹理；渐变、纸纹、烟雾、投影都会让自动抠白失败。
- 单人半身、居中、头与双肩完整；下巴以下留够身子（底边会被台词框压约 26 px）。
- 无文字、无边框、无水印、无地面、无场景、无多余手指、无 Q 版比例。

**通用负面约束（每次出图都带上）：**

```text
无文字，无水印，无边框，无签名，无投影，纸纹很淡，无过度饱和，无塑料质感，无畸形肢体，无多余手指
```

**验收清单：**

| 检查项 | 合格标准 |
| --- | --- |
| 画幅 | 4:5（立绘）/ 16:9（背景） |
| 背景 | 立绘纯白无纹理；背景无文字水印 |
| 构图 | 头肩完整，人物不被台词框挡脸 |
| 风格 | 与同批资产一致，不串风格 |
| 记录 | 图、prompt.txt、JSON 记录三者齐全且模型信息真实 |
| 校验 | `node tools/build-web-content.mjs` 打包通过，且打开 `web/index.html` 立绘/背景正常显示、无缺项 |

---

## 六、失败与回退

| 情况 | 处理 |
| --- | --- |
| 客户端没启动 / 端口连不上 | 跑 `node tools/doubao-desktop/driver.mjs launch` |
| 客户端额度用尽（退出码 3） | 停止批量，改用网页版或即梦；不要反复重试 |
| 客户端界面改版找不到输入框 | `shot` 截图确认新界面，改 `generate.mjs` 的选择器 |
| 网页某站登录失效 | 让用户用专用浏览器重新登录；不要用脚本代登录 |
| 提示词被审核拒绝 | 去掉暴力、血腥、真实人物姓名等敏感描述；仍不过就换站 |
| 免费额度用尽 / 排队过长 | 直接换下一渠道，不反复重试 |
| 出图始终不符合风格 | 先改提示词和参考图；两轮仍不合格再换渠道 |
| 下载图有水印 | 客户端图用 `trim.py` 裁掉底边；网页图优先换站 |
| 所有免费渠道都不可用 | 记录原因，才回退到内置 `generate_image`，并写清为什么没用免费渠道 |

---

## 七、这个技能不负责什么

- 不负责账号登录本身：客户端首次登录、网页扫码都由用户完成，不索要账号密码、不碰验证码。
- 不绕过站点额度、验证码或风控；额度用尽就换渠道或等下一次。
- 不负责训练模型或批量爬取。
- 不负责把图裁成三端规格或打包：那由 `tools/prepare-web-backgrounds.py` 与 `tools/build-web-content.mjs` 完成。
- 不把 cookie、账号、截图上传到任何外部服务。
