# `tools/doubao-desktop` — 用豆包工作桌面端自动出图

> 模块定位：不再依赖浏览器网页版，直接驱动本机「豆包工作」程序出图。
> 适用：场景背景、人物立绘等需要"给一段提示词、拿回一张图"的资产生产。

## 1. 做什么 / 不做什么

**做**

- 用一个**专用配置**启动豆包工作（不碰你日常用的那个窗口），打开调试端口。
- 把提示词输入对话框并发送（走程序里正常的发送流程，不是伪造接口）。
- 等图片生成完，直接从页面拿到原图地址下载到本地。
- 把原图裁掉右下角"豆包 AI 生成"水印、缩放成 1920x1080，交给 `tools/prepare-web-backgrounds.py` 生成三端图。

**不做**

- 不模拟登录、不保管账号密码：专用配置第一次需要你扫码/登录一次，之后程序自己记住。
- 不绕过豆包的额度、验证码或风控。额度用完就是失败，换一天或换渠道。
- 不改动你正在用的豆包工作窗口；两个实例互相独立。

## 2. 文件与职责

| 文件 | 职责 |
| --- | --- |
| `driver.mjs` | 启动专用实例、连接 DevTools 协议、截图、执行 JS。其它脚本都基于它 |
| `generate.mjs` | 输入提示词 → 等图 → 下载原图 |
| `batch.mjs` | 扫描缺图的场景，逐张生成 + 裁切 + 更新 `background.json`；结果写 `.local/doubao-desktop/out/batch-result.json` |
| `trim.py` | 去水印（裁底边）+ 16:9 裁切 + 缩放到 1920x1080 |

## 3. 对外接口

```bash
# 1) 启动专用实例（只需一次；之后程序一直开着即可）
node tools/doubao-desktop/driver.mjs launch

# 2) 看页面是否正常（排错用）
node tools/doubao-desktop/driver.mjs pages
node tools/doubao-desktop/driver.mjs shot .local/doubao-desktop/check.png

# 3) 生成一张（提示词可以是文件，也可以直接给文本）
node tools/doubao-desktop/generate.mjs \
  --prompt-file content/sanguo/backgrounds/street_market/prompt.txt \
  --name street_market \
  --out .local/doubao-desktop/out

# 4) 去水印并转成项目规格（背景 16:9）
python tools/doubao-desktop/trim.py .local/doubao-desktop/out/street_market.png \
  content/sanguo/backgrounds/street_market/background.png

# 4b) 竖幅人物立绘：--aspect portrait，接 4:5 或正方形返回图，输出 1024x1280
node tools/doubao-desktop/generate.mjs --prompt-file content/sanguo/portraits/player/modern_tee/prompt.txt \
  --name player_modern_tee --aspect portrait --out .local/doubao-desktop/out
python tools/doubao-desktop/trim.py .local/doubao-desktop/out/player_modern_tee.png \
  content/sanguo/portraits/player/modern_tee/portrait.png --aspect portrait

# 5) 批量补图（只处理还没有 background.png 的场景；--only a,b 或 --limit N 可收敛）
node tools/doubao-desktop/batch.mjs

# 6) 裁三端 + 构建网页
python tools/prepare-web-backgrounds.py
node tools/build-web-content.mjs
```

`batch.mjs` 遇到退出码 3（额度/风控）会整体停下，不会反复硬试。

`generate.mjs` 输出一行 JSON：`{"ok":true,"file":"...","bytes":3846395,"seconds":47}`。

退出码：`0` 成功；`1` 缺参数；`2` 输入没进编辑框；`3` 页面报失败/额度不足（同时存一张 `*-failed.png`）；`4` 超时（存 `*-timeout.png`）；`5` 下载失败。

## 4. 依赖

| 依赖 | 要求 |
| --- | --- |
| 豆包工作桌面端 | 已安装并能正常登录；默认路径 `%LOCALAPPDATA%\DoubaoWork\Application\app\DoubaoWork.exe` |
| Node.js | 22+（用全局 `WebSocket`、`fetch`；本项目验证环境为 Node 24） |
| Python + Pillow | 跑 `trim.py`；项目自带 Python 环境已包含 |

不需要 npm 包，不需要 Playwright/Puppeteer。

## 5. 配置与数据

| 项 | 位置 / 默认值 | 说明 |
| --- | --- | --- |
| 调试端口 | `9480`，可用环境变量 `DOUBAO_PORT` 覆盖 | 只监听本机 |
| 专用配置目录 | `.local/doubao-desktop/profile` | 独立于你日常的豆包配置；含登录态，**等同凭据，不要外传/提交** |
| 输出目录 | `.local/doubao-desktop/out` | 原图与失败截图 |
| 水印裁切比例 | `trim.py --bottom`，默认 `0.05` | 底部裁 5% 高度 |

以上全部在 `.local/`（已被 git 忽略）。

## 6. 运行机制

1. `driver.mjs launch` 用 `--remote-debugging-port=9480 --user-data-dir=<专用配置>` 启动程序；程序本身是 Chromium 147 内核，因此可以用标准 DevTools 协议操作。
2. `generate.mjs` 先把页面导航回 `doubaowork://doubaowork-chat/chat/`，记录已有图片地址作为基线。
3. 聚焦输入框（`.ProseMirror`），用 `Input.insertText` 输入提示词，回车发送。
4. 每 3 秒检查页面：出现地址不在此前基线里的新 `rc_gen_image` 图片才视为结果（避免抓到旧图或界面插画）。默认只接横幅（宽 ≥1600、比例 >1.55）；`--aspect portrait` 时接竖幅或正方形（宽高均 ≥1000、比例 <1.15）。
5. 用该图片地址 `fetch` 下载原图（约 2048×1152）。
6. `trim.py` 裁掉底边水印条 → 居中裁 16:9 → 缩放 1920x1080。

## 7. 异常行为

| 情况 | 表现 | 处理 |
| --- | --- | --- |
| 没有启动专用实例 | `connect` 报"没有可操作的页面"/端口拒绝 | 先跑 `launch` |
| 首次没登录 | 页面停在登录页，找不到 `.ProseMirror` | 在那个窗口里登录一次（扫码），之后长期有效 |
| 豆包额度用完 | 页面出现"额度/次数已达"，退出码 3 | 等次日额度，或改用网页版/即梦 |
| 生成很慢 | 超过 `--timeout`（默认 300 秒） | 加大超时；或看 `*-timeout.png` 判断是否卡在排队 |
| 抓到旧图 | 一般不会：基线里已有的地址会被排除 | 若复现，先手动开一个新对话再跑 |
| 水印位置变化 | 裁 5% 后仍见水印 | 加大 `--bottom`（如 0.07），或在豆包设置里换无水印导出 |
| 程序更新后界面变了 | 找不到 `.ProseMirror` 或按钮 | 用 `shot` 截图看新界面，改 `generate.mjs` 里的选择器 |

## 8. 验证方式

```bash
# 端口与页面
node tools/doubao-desktop/driver.mjs pages

# 端到端：生成一张测试图（约 30-60 秒）
node tools/doubao-desktop/generate.mjs --text "画一只橘猫趴在窗台上，16:9 横图" --name smoke

# 裁切是否正常（应输出 1920x1080）
python tools/doubao-desktop/trim.py .local/doubao-desktop/out/smoke.png .local/doubao-desktop/out/smoke-1920.png
```

已实测（2026-12-09）：专用实例启动、页面连接、提示词发送、图片回传、下载 2047×1152、去水印裁切 1920×1080、网页端渲染全部通过。

## 9. 修改与替换

- 只改提示词/尺寸：不用动代码，改 `content/sanguo/backgrounds/<id>/prompt.txt`。
- 换生成渠道（即梦/Bing/官方 API）：保留 `trim.py` 与 `prepare-web-backgrounds.py` 的输入输出约定（一张 16:9 原图 → `background.png`），替换 `generate.mjs` 即可。
- 保持约定：`generate.mjs` 只负责"拿到一张原图"，不负责裁切与登记；`trim.py` 只负责几何处理，不改内容。
