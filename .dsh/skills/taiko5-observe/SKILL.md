---
name: taiko5-observe
description: 深度观察《太阁立志传5》（D:\Games\Taiko5）的叙事与玩法，为《三国穿越录》的"少旁白、多对话"改写收集证据。包含可复用的截图/OCR/点击工具链、坐标换算规则、存档与防丢档纪律，以及中断点和下一步。
---

# 太阁立志传5 体验观察（可续跑手册）

## 这个技能是干什么的

用户要把 《三国穿越录》(`D:\sanguochuanyuelu`) 的叙事风格改成《太阁立志传5》的样子：
**旁白尽可能少，人物对话尽可能多**。

为了有依据地改，需要先在真机上把太阁5玩进去、截图、记录它到底怎么讲故事的。

**本技能记录：已经做到哪、用过哪些脚本、坐标怎么算、怎么存档防丢档、下一步从哪继续。**

---

## 一、最重要的两条纪律（上次踩过的坑）

### 1. 每 10 分钟必须存档一次

上次把游戏玩到"序章结束、升为足轻组头、进入清洲城自由行动"，
结果**一次误点让游戏进程直接退出，全部进度清零**，只能从主菜单重来。

**规则（必须执行）：**
- 每推进约 10 分钟游戏内容，立刻在游戏内存档一次。
- 存档后立刻跑 `savecheck.ps1 -Watch` 确认真的写盘了（见下）。
- 长流程（评定、合战、剧情事件）**进入前**先存一次，别等做完再存。
- 批量推进（`run.ps1 -Count 10`）每跑完一批就存一次，不要连续跑几十步。

存档文件位置（已确认存在）：

```
C:\Users\admin\Documents\Koei\Taikou Risshiden5\SAVEDATA\savedata.tr5
```

#### 存档验证工具 `savecheck.ps1`

```powershell
# 存档前：记录当前状态作为基线
powershell -NoProfile -ExecutionPolicy Bypass -File .\savecheck.ps1 -Baseline

# 游戏内存档后：检查文件是否真的变了
powershell -NoProfile -ExecutionPolicy Bypass -File .\savecheck.ps1 -Watch
```

`-Watch` 会输出 `RESULT: SAVE_DETECTED` 或 `RESULT: NO_CHANGE`。
**看到 `NO_CHANGE` 就说明存档没成功，必须重来**，不要凭感觉认为存上了。

> 注意：截至中断时（2026-12-09 09:19）`savedata.tr5` 是 24576 字节、
> 修改时间 08:26:52，**从未在游戏内成功存档过**。
> 已建立基线 `last-save.txt`。下次第一件事就是找到存档入口并验证一次。

### 2. 绝对不要在主画面右键

太阁5 的**右键会弹出系统菜单，里面就有「結束」（退出游戏）**。
上次在 (400,300) 右键，弹出的菜单被我下一次点击命中「結束」，游戏当场退出。

**规则：**
- 只用左键单击推进对话。
- 不要右键"试探"界面。
- 不要在没确认位置的情况下连续点击屏幕中心——那个位置经常是菜单。

---

## 二、环境事实（已实测，别再重新试错）

| 项目 | 实测值 |
| --- | --- |
| 游戏目录 | `D:\Games\Taiko5` |
| 主程序 | `D:\Games\Taiko5\Taikou5.exe` |
| 进程名 | `Taikou5` |
| 窗口类名 | `KOEI_TAIKOU5_FRAMEWINDOW` |
| 窗口标题 | `太閤立志傳Ｖ` |
| 客户区（游戏画面） | **800×600**（这是唯一有效的坐标空间） |
| 整窗尺寸 | 806×690：左/右/下边框各 3px，**标题栏 87px** |
| 客户区原点 | **会变！** 窗口可被拖动/系统摆放，实测曾在 (228,982)。**永远用 `ClientToScreen` 现算，绝不假定 (0,0)** |
| 显示器 | `\\.\DISPLAY2`，物理 1256×2480，**200% 缩放**，逻辑 628×1240 |
| 语言 | 繁体中文（Big5 时代产物） |
| 兼容性设置 | 已永久加 `~ HIGHDPIAWARE`，否则老游戏会因缩放报"需要 800×600 以上显示能力" |

### 坐标系（这条最容易搞错，务必按此理解）

- 截图 `shots/*.png` 一律是 **800×600**，就是客户区。
- **截图里的像素坐标 = 客户区坐标 = 点击坐标，1:1 直接换算，没有偏移。**
- 标题栏那 87px 不在客户区里，`Save-Shot` 和 `Click-Game` 都用 `ClientToScreen` 现算原点，已经扣掉了。
- 之前怀疑"截图和点击差 90px"是误判，实际是右键误触「結束」导致的问题。
- 窗口可能被系统摆到屏幕任意位置（实测曾在 225,895）。**不要硬编码屏幕坐标**，
  需要几何信息就用 `geometry.ps1`（输出窗口矩形、客户区尺寸、客户区屏幕原点、四边非客户区宽度）。

> 唯一例外：`wins.ps1` 不做 DPI 声明，它报告的 `client=400x300` 是**逻辑像素**，不是真实尺寸。
> 判断尺寸一律用 `info.ps1`（内部调用了 `SetProcessDpiAwarenessContext(-4)`）。

### 屏幕文字的两个可读区域（OCR 稳定命中）

| 区域 | 坐标 | 内容 |
| --- | --- | --- |
| 说话人姓名框 | y≈478–494，x≈667–744 | 谁在说话，例如「前田利家」 |
| 对话正文 | y≈510–578，x≈432–666 | 每页 2–3 行，每行 ≤ 26 字左右 |
| 顶部 HUD | y≈16–78 | 姓名、官职、日期、金钱、所在城/町 |
| 左上角日期块 | y≈110–150，x≈12–95 | 「到評定召開 剩下 N 天」 |
| 右下/底部按钮 | y≈380–600 | 「出去」「自宅」「功能」等 |

---

## 三、工具链（全部在 `D:\sanguochuanyuelu\资料\04-过程记录\太阁5体验记录\`）

### 主控脚本 `taiko.ps1`（最常用，先 dot-source 它）

```powershell
cd 'D:\sanguochuanyuelu\资料\04-过程记录\太阁5体验记录'
powershell -NoProfile -ExecutionPolicy Bypass -Command ". .\taiko.ps1; Step-Game -Name '名字' -DelayMs 1200"
```

提供这些函数：

| 函数 | 作用 |
| --- | --- |
| `Resize-Game` | 把窗口拉回 800×600 客户区（`Step-Game` 每次自动调用） |
| `Save-Shot -Name x` | 存 `shots\x.png`，800×600 |
| `Click-Game -X -Y -DelayMs` | 左键单击客户区坐标 (X,Y) |
| `Send-GameKey -Key -DelayMs` | 发按键，支持 `ENTER`/`ESC`/`SPACE`/`UP`/`DOWN`/`LEFT`/`RIGHT`/单字符 |
| `Get-OcrText -Image -Lang -Scale` | 对 png 做 OCR，输出 `[y=.. x=..] 文本` |
| `Step-Game -Name [-X -Y] [-Key] [-DelayMs] [-NoOcr] [-NoClick]` | **一步 = 动作 + 截图 + OCR + 追加日志** |

`Step-Game` 每次都会往 `transcript.md` 追加一段：

```
## 步骤名  (HH:mm:ss)  click(735,391)

  - (y=391 x=735) 出去
```

### 批量推进 `run.ps1`

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\run.ps1 -Tag h -Count 6 -Start 1 -DelayMs 1400
powershell -NoProfile -ExecutionPolicy Bypass -File .\run.ps1 -Tag k -Count 3 -Key ESC
```

只打印每步的 `SAY`（y≥440 且 x>380 的对话）和 `OPT`（y 200–380 的选择项），别的噪声不打印。
**注意**：`run.ps1` 是 ASCII 源码，不含中文，改它时别加中文。

### OCR 三件套

| 脚本 | 用途 |
| --- | --- |
| `ocr.ps1 -Image -Lang zh-Hant-HK -Scale N [-X0 -Y0 -W -H]` | 常规整屏/裁切识别，带坐标 |
| `ocr_words.ps1 -Image -Scale N` | 输出**每行的包围盒** `[x1,y1 - x2,y2] 文本`，用来定位按钮该点哪里 |
| `ocr_enhance.ps1 -Image -Gamma 0.4..0.6 -Scale 4 [-Invert] [-Grayscale]` | 暗色地图/半透明菜单的增强识别 |
| `ocr_rot.ps1 -Image -Angle 90` | 竖排文字旋转后识别（**实测对主菜单竖排无效，别指望**） |

**经验值：**
- 对话文字 `Scale 2`～`3` 最稳。
- 暗底界面先 `-Gamma 0.45`，再 `Scale 4`。
- 裁切区域识别比整屏识别更准，例如姓名框：`-X0 620 -Y0 430 -W 180 -H 170`。

### 辅助脚本

| 脚本 | 用途 |
| --- | --- |
| `info.ps1` | **唯一可信的尺寸/窗口信息来源**：进程、hwnd、客户区、整窗、截图尺寸 |
| `geometry.ps1` | 精确几何：窗口矩形、客户区尺寸、**客户区在屏幕上的原点**、四边非客户区宽度 |
| `probe.ps1 -Image -Grid 8` | 把图切成 N×N 平均色块（十六进制）。**模型看不了图时，用它判断画面是黑屏、白窗还是正常场景** |
| `rclick.ps1 -X -Y` | 右键。**危险，只在明确需要时用**（弹出的菜单含「結束」） |
| `hotkey.ps1 -Keys 'ALT+F'` | 发组合键 |
| `imgsize.ps1 -Image` | 读 png 宽高 |
| `savecheck.ps1 -Baseline / -Watch` | 存档基线记录与验证（见第一章） |
| `wins.ps1` | 枚举窗口（注意 DPI 失真，见上） |
| `capture.ps1` / `resize.ps1` / `printwin.ps1` / `post.ps1` / `input.ps1` / `input2.ps1` / `record.ps1` / `step.ps1` / `auto.ps1` / `langs.ps1` | 早期探索用的旧脚本，多数已被 `taiko.ps1` 取代。其中 **`record.ps1` 和 `step.ps1` 的源码里写死了乱码路径（各 18 个非 ASCII 字节），已失效，不要用**。其余为纯 ASCII，但功能都已被 `taiko.ps1` 覆盖 |

### 脚本编写的硬约束（血泪）

1. **所有 `.ps1` 源码必须纯 ASCII。** Windows PowerShell 5.1 按 ANSI 读脚本，源码里的中文字面量会变乱码，然后报
   `Missing ')' in method call` / `Missing closing '}' in statement block`。
   中文只能出现在**运行时生成的文件**（`transcript.md`）里。
2. 用 `powershell -NoProfile -ExecutionPolicy Bypass -File xxx.ps1` 调用。
   **不要在 `-Command` 里写 `\` 续行或转义 `$_`**，会解析失败。
3. 本机**没有装 `pwsh`**，只有 Windows PowerShell 5.1。
4. **`[System.IO.File]::ReadAllBytes('相对路径')` 不认 `cd`。** .NET 的当前目录和 PowerShell 的
   `Set-Location` 是两套东西。要做字节级检查必须传绝对路径，否则会误报"文件不存在"。
5. **中文路径下的脚本用 `$PSScriptRoot` 定位自己**，不要写死绝对路径。

---

## 四、当前进度与中断点

### 已经完成

- 游戏已装好并能启动（见 `D:\Games\Taiko5\使用说明.md`）。
- 完整走过一遍**序章「木下藤吉郎篇」**：
  KOEI 标志 → 开场 → 主菜单 → 选剧本 → 选主角 → 得知被提拔为足轻组头 →
  与 **前田利家 / 柴田胜家 / 佐佐成政 / 宁宁** 的对话 → **评定（评议会）机制讲解** →
  与宁宁的婚约对话 → 升格 → 进入清洲城 → 自由行动 → 走出自宅进入清洲之町（看到 NPC「松井友」）。
- 截图 **171 张**在 `shots/`，OCR 全文在 `transcript.md`（约 49 KB）。
- 确认了**存档目录**位置，并已建立存档基线（但还没在游戏内实际存档验证）。
- 确认了界面坐标、OCR 参数、按钮位置等全部实测数据。
- 确认了**右上角「情報」「功能」两个按钮**存在，但点击后暂无有效响应，原因未查明。

### 中断在哪

游戏进程（pid 11748）**当前停在主菜单**（画面 OCR：`重新開始` / `卡一覽` / `合戰指南` / `結束`）。
上一轮的进度**没有存档，已丢失**。

**重要教训**：主菜单是竖排美术字，OCR 几乎无解（试过放大到 6 倍、裁剪、旋转 90°，都读不出）。
不要试图 OCR 主菜单——**直接按已知顺序点**：主菜单里「重新開始」大概在屏幕左侧中上、
「卡一覽」在更上方。点错了就用 `Step-Game -NoClick` 截图确认，再修正。

### 下一步（按顺序做）

1. **先解决存档**（最高优先级）：进游戏，找到存档入口（菜单栏「檔案(F)」或城内菜单），
   存一次档，跑 `savecheck.ps1 -Watch` 确认 `RESULT: SAVE_DETECTED`，
   然后把"从哪进、点哪个坐标"补进本文件。
2. 重走序章把进度补回来（约 15–20 分钟点击量）。
   **用 `run.ps1 -Count 10` 分批推进，每批结束存档一次。**
3. 继续探索**没看过**的部分（每进入一个新界面先存一次档）：
   - 评定（评议会）的实际开会流程
   - 内政（开发、治水、商业）
   - 外出/地图移动、进入其他城与町
   - 战斗/合战
   - 商店、道场、技能学习
   - 情报、功能（右上角两个按钮）
   - 自宅菜单（右下角）
4. 写观察报告 `资料/04-过程记录/太阁5体验记录/叙事模式观察报告.md`：
   旁白与对话的比例、场景节奏、对话框规范、选项呈现方式。
5. 对比《三国穿越录》现有 87 个剧情节点，提出改写方案，**经用户确认后**再动内容包并更新 `README.md`。

---

## 五、已经拿到的叙事观察（可直接用于报告）

这部分是真正要交付给用户的东西，摘录自 OCR 实际文本，不是推测。

### 1. 几乎没有第三人称旁白

整段序章（约 90 个画面）里，第三人称叙述只出现在**极其有限的几个位置**：

- **居中、纯文字、无立绘的过场页**（人物小传），例如木下藤吉郎的：
  > 「生於尾張國中村。是戰國第一出人頭地之人。」
  > 「以其八面玲瓏的口舌之才及不受常理拘束的豐富想像力而嶄露頭角。獲得了其主·織田信長的莫大信賴，從一介士卒晉昇為堂堂的一國大名。在信長歿後，他便以疾風怒濤之勢取得了天下。」

  这是**唯一**大段旁白，且被明确框定为"人物传记页"，与剧情场景完全分开。

- 其余 95% 以上的画面都是**对话框 + 姓名框**。

### 2. 剧情完全靠短对话推进

每页 1–3 行，一行十几个字，说话人名字单独放在右下角框里。
人物互相打断、抢话，节奏极快：

> 前田利家：「記得評定召開的時候不要遲到啊！」
> 宁宁：「原來是藤吉郎大人呀？」
> 木下藤吉郎：「啊，是寧寧小姐……」
> 木下藤吉郎：「嚇到了寧寧小姐你，」

连**游戏机制教学**都不是旁白说明，而是**借 NPC 的嘴讲出来**：

> 前田利家：「你知道評定是什麼嗎？」

（然后给出选项，玩家选"知道/不知道"，再由利家继续讲。）

### 3. 主角内心独白写成第一人称

偶尔出现主角自己嘀咕式的内心话，仍放在对话框里，用第一人称：

> 木下藤吉郎：「可是，我對出遠門也不是很有經驗……該怎麼辦才好呢？」

而不是「藤吉郎心想，他对出远门没有经验」。

### 4. 选项直接以句子形式出现在场景中

不是弹菜单，而是在画面上直接列出可选地点/行动，例如地图上：
「清洲城」「清洲之町」「那古野城」，
下方再给「指定目的地」「在原地待命」「返回本據地」这类行动选项。

### 5. 界面信息的呈现惯例

- 时间推进用「到評定召開 剩下 N 天」这种**倒计时**表达，而不是叙事描述。
- 状态（姓名/官职/俸禄/功勋/名声）全部塞在顶部 HUD，不占用剧情画面。

---

## 六、给《三国穿越录》改写的直接结论（待用户确认后执行）

1. 把现有旁白段落改写成**人物对白**，尤其是设定说明类内容，交给角色说出来。
2. 每页对白控制在 **1–3 行、每行 ≤ 20 字**，一屏只讲一个意思。
3. 保留**少量**居中过场页，只用于：人物小传、时间大跨度跳转、章节标题。**不要**用旁白写过程。
4. 主角的心理活动用**第一人称自言自语**放在对话框里，不用第三人称叙述。
5. 选项直接写成角色会说的句子，不要写成系统提示。

---

## 七、快速恢复操作（下轮开局照抄）

```powershell
# 0. 看现在是什么状态
cd 'D:\sanguochuanyuelu\资料\04-过程记录\太阁5体验记录'
powershell -NoProfile -ExecutionPolicy Bypass -File .\info.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\geometry.ps1

# 1. 游戏没开就启动
Get-Process -Name Taikou5 -ErrorAction SilentlyContinue   # 先看有没有在跑
Start-Process -FilePath 'D:\Games\Taiko5\Taikou5.exe' -WorkingDirectory 'D:\Games\Taiko5'
Start-Sleep -Seconds 8

# 2. 截一张看当前画面
powershell -NoProfile -ExecutionPolicy Bypass -Command ". .\taiko.ps1; Step-Game -Name 'now' -NoClick"

# 3. 定位按钮坐标（要精确点某个字时）
powershell -NoProfile -ExecutionPolicy Bypass -File .\ocr_words.ps1 -Image shots\now.png -Scale 3

# 4. 批次推进对话
powershell -NoProfile -ExecutionPolicy Bypass -File .\run.ps1 -Tag n -Count 10 -Start 1 -DelayMs 1400

# 5. 存档验证（每批之后必做）
powershell -NoProfile -ExecutionPolicy Bypass -File .\savecheck.ps1 -Baseline   # 存档前
# ...在游戏内存档...
powershell -NoProfile -ExecutionPolicy Bypass -File .\savecheck.ps1 -Watch      # 存档后
```

### 交付物清单（本轮已产出，勿重复创建）

| 文件 | 作用 |
| --- | --- |
| `资料/04-过程记录/太阁5体验记录/shots/*.png` | 171 张过程截图 |
| `资料/04-过程记录/太阁5体验记录/transcript.md` | 全部 OCR 文本 + 每步时间与动作 |
| `资料/04-过程记录/太阁5体验记录/last-save.txt` | 存档基线（`savecheck -Baseline` 生成） |
| `.dsh/skills/taiko5-observe/SKILL.md` | 本文件 |

### 绝对不要再做的事

1. 不要右键试探界面（会弹出含「結束」的菜单，关掉游戏）。
2. 不要连续跑几十步不存档。
3. 不要在 `.ps1` 源码里写中文。
4. 不要试图 OCR 主菜单的竖排美术字。
5. 不要没确认就声称截图里看到了什么——本会话的模型读不了图，只能靠 OCR 文本和 `probe.ps1` 色块。
