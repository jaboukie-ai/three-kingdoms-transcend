# 场景背景资产目录

> 读者：画图/写提示词的作者，以及代跑生成的 AI。
> **出图渠道：首选豆包工作桌面端（`tools/doubao-desktop/`，自动批量出图）；客户端不可用时再按 豆包网页版 → 即梦 → Bing Image Creator**。完整流程见 `.dsh/skills/free-image-gen/SKILL.md`。
> 格式契约在 `docs/内容格式v0.1.md` §4.7–4.8（待补充）；本文只讲**怎么生产一张背景图、怎么登记、怎么验**。

---

## 1. 目录结构

```text
content/sanguo/backgrounds/
├── README.md                 # 本文件
├── prompt-template.md        # 提示词母版（填空规则）
├── zhuo_road/                # 背景 id：涿县城外官道
│   ├── background.png        # 基准大图 1920x1080 (16:9)
│   ├── prompt.txt            # 完整提示词
│   └── background.json       # 生成记录：站点、模型、时间、后期处理
├── street_market/            # 背景 id：涿县街市
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── clinic/                   # 背景 id：集坊医馆
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── graveyard/                # 背景 id：乱葬岗
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── notice_board/             # 背景 id：城门榜下
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── tavern/                   # 背景 id：张飞庄前酒肆
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── taoyuan/                  # 背景 id：桃园
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_inn/               # 背景 id：客栈
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_brothel/           # 背景 id：青楼
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_tavern/            # 背景 id：酒肆
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_house/             # 背景 id：民房
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_casino/            # 背景 id：赌场
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_shelter/           # 背景 id：乞所
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
├── county_inner/             # 背景 id：内城
│   ├── background.png
│   ├── prompt.txt
│   └── background.json
└── county_exit/              # 背景 id：出城
    ├── background.png
    ├── prompt.txt
    └── background.json
```

路径规则：`backgrounds/<背景id>/`，背景 id 必须是 `^[a-z][a-z0-9_]*$`，与 `locations.json` 里的 `id` 完全一致。

---

## 2. 图片规格（运行时依赖，不能改）

| 项目 | 要求 | 原因 |
| --- | --- | --- |
| 画幅 | **横幅 16:9**，基准 **1920×1080** | 全屏背景，后续自动裁剪三端规格 |
| 背景 | **无特殊要求**，但**不得有文字、水印、边框、签名、投影、纸张纹理** | 裁剪与显示时会暴露这些瑕疵 |
| 安全区 | 核心元素水平 540–1380px，垂直 270–810px（以 1920 宽为基准） | 保证电脑/平板/手机三端裁剪后核心内容完整 |
| 留白带 | 上下各 15%（约 162px）预留天空/地面过渡 | 对话框、UI 覆盖不遮挡核心内容 |
| 地平线 | 画面 55%–60% 处（约 594–648px） | 立绘站位对齐，透视一致性 |

生成提示词的母版与填空规则见 `prompt-template.md`。

---

## 3. prompt.txt

- 内容：**一行完整提示词**，从母版填空而来，不写"同上"、不留空方括号。
- 语言：中文（豆包工作客户端 / 豆包 / 即梦对中文长提示词稳定；Bing 建议翻成英文，硬约束不变）。
- 修改提示词后必须重新生成图片，并更新 `background.json` 的 `generatedAt` 与 `seed`，否则记录与图不符。

---

## 4. background.json（生成记录）

运行时**不读**这个文件；它是给作者和审阅者看的生成记录。未生成的背景图保持 `status: "pending"`、`model` 留空。

生成完成后应长这样：

```json
{
  "schemaVersion": 1,
  "id": "street_market",
  "label": "涿县街市",
  "image": "background.png",
  "promptFile": "prompt.txt",
  "aspect": "16:9",
  "size": "1920x1080",
  "status": "done",
  "model": {
    "provider": "豆包",
    "name": "Seedream 5.5",
    "version": "",
    "mode": "text-to-image",
    "seed": 1234567890
  },
  "generatedAt": "2026-12-10T14:05:00+08:00",
  "notes": "第二版；第一版远景透视崩了。裁剪安全区已验证。"
}
```

| 字段 | 说明 |
| --- | --- |
| `id` | 全局唯一，与文件夹名、`locations.json` 的 `backgroundImage` 一致 |
| `label` | 给作者看的说明，界面不显示 |
| `image` / `promptFile` | 相对本文件夹的文件名 |
| `status` | `pending`（未生成）/ `done`（已生成可用）/ `rejected`（不合格待重画） |
| `model.provider` / `name` / `version` | **必填**，写清用的哪个模型与版本；换模型重画要更新。渠道写法：桌面端填 `豆包工作（桌面端）`；网页站填 `豆包` / `即梦` / `Bing Image Creator`，`name` 写页面显示的模型名（如 `Seedream 5.5`），`version` 可留空 |
| `model.mode` | `text-to-image` / `image-to-image`（改图时写 `image-to-image` 并在 `notes` 里写参考图） |
| `model.seed` | 能记就记，便于复现；模型不支持种子则留 `null` |
| `generatedAt` | ISO 8601 带时区 |

---

## 5. 登记到内容包

`locations.json` 中为每个地点增加 `backgroundImage` 字段：

```json
{
  "id": "street_market",
  "name": "涿县街市",
  "region": "涿县",
  "backgroundImage": "street_market"
}
```

运行时根据 `location.backgroundImage` 加载对应背景图。

---

## 6. 生产流程（每张背景图照做）

1. 从母版复制、填空，写入 `backgrounds/<背景id>/prompt.txt`。
2. 出图（见技能 `free-image-gen`）：首选 `node tools/doubao-desktop/generate.mjs --prompt-file <本目录>/prompt.txt --name <背景id>`，再用 `python tools/doubao-desktop/trim.py <原图> <本目录>/background.png` 裁掉水印并转 1920×1080；客户端不可用时按 豆包网页版 → 即梦 → Bing 人工出图。换渠道或换模型重画时更新 `background.json`。
3. 填 `background.json`：`status` 改 `done`，写 `model.*`、`generatedAt`、`seed`。
4. 在 `locations.json` 的对应地点里登记 `backgroundImage`。
5. 裁剪并打包：
   ```bash
   python tools/prepare-web-backgrounds.py
   node tools/build-web-content.mjs
   ```
   图片、提示词、模型记录三者需齐全，发布前必须 0 缺项。
6. 预览验证：打开 `web/index.html` 进入对应场景，分别在桌面宽度和手机宽度（浏览器开发者工具切换设备）检查核心元素没有被裁掉。

---

## 7. 运行时怎么处理这些图

- **构建时裁切**：先跑 `python tools/prepare-web-backgrounds.py` 从 1920×1080 原图裁出三端规格（desktop 1920×1080、tablet 1366×768、phone 1080×1920）写入 `web/assets/backgrounds/<背景id>/`；再跑 `node tools/build-web-content.mjs` 复制进网页内容包。网页用 `<picture>` 按屏幕比例选图。
- **无图不报错**：背景图缺失时界面回退 SVG 程序化场景，剧情照常推进；打包脚本只给警告。
- **不读 background.json**：模型、种子、提示词只用于生产管理，不进游戏。
- **不要手改 web/assets**：三端规格图由脚本从 `content/` 原图生成，每次跑 `prepare-web-backgrounds.py` 会覆盖。

---

## 8. 常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 手机竖屏核心建筑被裁掉 | 核心元素超出安全区（水平 540–1380px） | 重画并把主体放入安全区 |
| 画面上方天空被对话框挡住关键元素 | 关键元素放在上 15% 留白带 | 重画时上方留足过渡带，核心元素下移 |
| 立绘站位与地面透视不符 | 地平线不在 55%–60% | 重画调整地平线位置 |
| 背景图有水印/文字 | 出图站点自带水印 | 优先换站或换生成方式；不要用去水印工具处理他人版权素材 |
| 校验报 `background_missing` | 地点指定的 `backgroundImage` 在 `backgrounds/` 下不存在 | 对齐 `backgroundImage` 与文件夹名，或补齐背景图资产 |