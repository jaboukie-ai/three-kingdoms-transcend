# `tools/imagegen` — 网页出图登录保活（备用通道）

> 模块定位：当本机「豆包工作」客户端不可用时，给网页版出图提供可执行的登录态与 cookie 保活工具。主力通道见 [`tools/doubao-desktop`](../doubao-desktop/README.md)。
> 出图规范与站点顺序见项目技能 [`.dsh/skills/free-image-gen/SKILL.md`](../../.dsh/skills/free-image-gen/SKILL.md)。

## 1. 这个模块做什么

- 规定网页备用的尝试顺序：**豆包 → 即梦 → Bing Image Creator**。
- 用一份**项目专用 Chrome 配置**登录三个站点，不碰用户的日常浏览器。
- 每 6 小时静默访问三站一次，让登录 cookie 续期，降低长期不用后掉登录的概率。
- 把每个站点的登录状态写进 `.local/imagegen/status.json`，供 Agent 和用户检查。

**不负责**：自动生成图片、自动点页面、绕过登录/验证码、导出 cookie、把图片接入运行时。生成仍由人在浏览器里完成。

## 2. 文件与职责

| 文件 | 职责 |
| --- | --- |
| `sites.json` | 站点顺序、网址、刷新用网址、登录 cookie 名称、刷新间隔 |
| `browser.ps1` | 打开专用 Chrome 窗口，供用户手动登录（可 `-BingOnly`，或 `-Site jimeng` 只开一站） |
| `refresh.mjs` | 用 CDP 驱动无头 Chrome 访问站点，统计 cookie 名称、判断登录态、写 `status.json` |
| `refresh.ps1` | 刷新入口：检查专用配置是否被占用、清理僵死进程、调用 `refresh.mjs`、写日志 |
| `install-task.ps1` | 注册 / 查询 / 删除 Windows 计划任务 `Sanguo-FreeImage-CookieRefresh` |

## 3. 对外接口（命令）

```powershell
# 打开登录窗口（三站；只开 Bing 加 -BingOnly，只开即梦用 -Site jimeng）
powershell -ExecutionPolicy Bypass -File tools/imagegen/browser.ps1

# 立即刷新一次（-Shots 会额外保存页面截图）
powershell -ExecutionPolicy Bypass -File tools/imagegen/refresh.ps1

# 注册每 6 小时的计划任务（-RunNow 注册后立即跑一次）
powershell -ExecutionPolicy Bypass -File tools/imagegen/install-task.ps1

# 删除计划任务
powershell -ExecutionPolicy Bypass -File tools/imagegen/install-task.ps1 -Remove
```

`refresh.mjs` 也可直接运行：

```powershell
node tools/imagegen/refresh.mjs [--site bing] [--shots]
```

退出码：`0` 正常（允许个别站点失败）；`1` 致命错误（Chrome 起不来、配置坏）；`2` 所有站点都失败。

## 4. 依赖

| 依赖 | 要求 |
| --- | --- |
| Windows | 计划任务与 DPAPI cookie 都依赖 Windows 用户会话 |
| Google Chrome | 默认从 `Program Files` 查找；可用 `CHROME_PATH` 覆盖 |
| Node.js | 22+（使用全局 `WebSocket` 与 `fetch`；本项目验证环境为 Node 24） |
| PowerShell | Windows PowerShell 5.1 或 PowerShell 7 |
| 网络 | 豆包、即梦需能直连；Bing Image Creator 未对大陆/港澳开放，需要国际网络，不可用时按顺序跳过 |

不依赖 npm 包，不需要 `playwright` / `puppeteer`。

## 5. 配置与数据

`tools/imagegen/sites.json`：

| 字段 | 说明 |
| --- | --- |
| `profileDir` | 专用 Chrome 配置目录，相对仓库根；默认 `.local/imagegen/chrome-profile` |
| `refreshIntervalHours` | 计划任务间隔，默认 6 小时 |
| `sites[].id` | `doubao` / `jimeng` / `bing` |
| `sites[].url` | 展示与登录入口 |
| `sites[].refreshUrl` | 后台刷新实际访问的地址 |
| `sites[].authCookies` | 判定登录态用的 cookie 名称（只看名称和值是否存在，不记录值） |
| `sites[].loginHint` | 给用户看的登录方式说明 |

生成的数据（全部在 `.local/`，已被 git 忽略）：

```text
.local/imagegen/
├── chrome-profile/     # 登录态；等同账号凭据，禁止提交/外传
├── status.json         # 每站登录态、cookie 名称、时间
├── refresh.log         # 刷新日志
└── shots/              # 可选截图（--shots）
```

## 6. 运行机制

1. `refresh.ps1` 读取 `sites.json`，算出专用配置目录。
2. 若发现该配置目录已被**可见浏览器**占用：记录 `skip` 并退出 0（避免两个 Chrome 抢配置）。
3. 若发现有**无头进程**：10 分钟内的视为正在刷新，跳过；超过 10 分钟的视为僵死，强杀后重试。
4. 启动 `chrome --headless=new --remote-debugging-port=0 --user-data-dir=<专用配置>`。
5. `refresh.mjs` 从 `DevToolsActivePort` 取调试端口，逐站导航、等待加载、读取 cookie 名称和页面文案。
6. 发送 `Browser.close` 让 Chrome 正常退出，cookie 落盘。
7. 写 `status.json` 与日志。

登录态判定：

- 页面没有跳到登录页，且 `authCookies` 中至少一个 cookie 存在且非空 → `loggedIn: true`。
- Bing 的 `_U` 在部分未登录会话里也可能出现，因此额外用页面文案（如"登录以继续 / Sign in to continue"）否决。
- `status.json` 保留 `finalUrl`、`title`、`textSample`，判定不确定时可人工看。

## 7. 异常行为

| 情况 | 表现 | 处理 |
| --- | --- | --- |
| 找不到 Chrome | 退出码 1，日志写 `找不到 Chrome` | 安装 Chrome 或设 `CHROME_PATH` |
| 找不到 Node | 退出码 1，日志写 `node.exe not found` | 安装 Node.js 并加入 PATH |
| 登录窗口开着 | 日志 `skip: interactive browser is open`，退出 0 | 关闭窗口后等下一次，或手动跑 `refresh.ps1` |
| 某个站点超时/被墙 | 该站 `reachable: false` + `error`，其他站继续 | 看日志；必要时换网络 |
| Bing 跳到 `cn.bing.com` 或 404 | 该站 `loggedIn: false` | Bing Image Creator 未对大陆/港澳开放，需国际网络；不可用时跳过，优先豆包/即梦 |
| 登录失效 | 该站 `loggedIn: false` | 用 `browser.ps1` 重新登录 |
| 计划任务没跑 | `status.json` 的 `checkedAt` 长期不变 | `schtasks /Query /TN Sanguo-FreeImage-CookieRefresh /V /FO LIST` 查状态 |
| 配置目录损坏 | Chrome 启动失败 | 关闭浏览器，备份后删除 `.local/imagegen/chrome-profile`，重新登录 |

## 8. 验证方式

```powershell
# 1. 配置能解析
Get-Content tools/imagegen/sites.json -Raw | ConvertFrom-Json | Out-Null

# 2. 无头刷新能跑通（未登录也应返回 0，并在 status.json 里给出 loggedIn:false）
powershell -ExecutionPolicy Bypass -File tools/imagegen/refresh.ps1
Get-Content .local/imagegen/status.json -Raw

# 3. 计划任务已注册
schtasks /Query /TN Sanguo-FreeImage-CookieRefresh /V /FO LIST
```

验收标准：

- `status.json` 的 `checkedAt` 是本次时间；
- 三个站点都有 `reachable` 字段（失败也有 `error`）；
- 登录成功后对应站点 `loggedIn: true`，`authCookies` 非空；
- 计划任务存在且下一次运行时间在 6 小时内。

本机验证（2026-12-09）：

- 手动刷新后：豆包 `loggedIn: true`、即梦 `loggedIn: true`、Bing `loggedIn: false`（被重定向到 `cn.bing.com`，区域限制）。
- 手动触发计划任务后 `Last Result: 0`，日志正常写入，任务下一次运行时间在 6 小时内。

## 9. 修改与替换

| 要改什么 | 改哪里 | 注意 |
| --- | --- | --- |
| 调整站点顺序/网址 | `sites.json` | 顺序即优先级；同步改技能与 `docs/立绘资产规范.md` |
| 调整刷新间隔 | `sites.json` 的 `refreshIntervalHours` → 重新跑 `install-task.ps1` | 任务不会自动读取新间隔 |
| 增加新站点 | `sites.json` 增加条目 | 需要给 `authCookies` 和 `refreshUrl`，并确认不需要验证码 |
| 换浏览器 | 改 `refresh.mjs` / `browser.ps1` 的查找逻辑 | 不同浏览器配置目录不通用，别混用 |
| 去掉计划任务 | `install-task.ps1 -Remove` | 只删任务，不删登录态 |

**安全约定（必须保持）**：

- `status.json` 只写 cookie 名称与数量，绝不写 cookie 值；
- 不把 `chrome-profile/`、`status.json`、截图提交到仓库或发给外部服务；
- 登录、验证码、付费墙必须由用户手动完成，脚本只访问公开页面。
