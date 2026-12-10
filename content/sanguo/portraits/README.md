# 立绘资源目录（三国序章）

一张立绘一个文件夹，**不要合并**：

```text
portraits/<角色id>/<变体id>/
├── portrait.png      # 生成出来的图（4:5 竖幅、纯白背景）
├── prompt.txt        # 这张图的完整提示词（母版见 prompt-template.md）
└── portrait.json     # 生成记录：用了哪个模型、什么时候、种子
```

`characters.json` 里负责把变体登记给运行时：

```json
"portraits": [
  { "id": "young",   "image": "portraits/liubei/young/portrait.png",   "label": "青年·落魄仁厚", "default": true },
  { "id": "wounded", "image": "portraits/liubei/wounded/portrait.png", "label": "额角带血·勉力端坐" }
]
```

剧情节点里用 `portrait` 指定变体（不写就用 `default: true` 的那张）：

```json
{ "id": "rescue_wake", "speaker": "liubei", "portrait": "wounded", "text": "恩公。……" }
```

现有 12 张：

- 内置 ImageGen 生成的 6 张（刘备 young/wounded、关羽 default、张飞 default/laugh、医者 default）：原图 1024x1280，右下角有水印，裁成 944x1180 @(40,0) 保持 4:5。
- 豆包工作桌面端生成的 6 张（主角 modern_tee/ragged_cloth、路边小贩、骑马兵痞、路人百姓、买鞋汉子）：原图 1330x1773 / 1373x1717 / 正方形 1536x1536 不等，统一裁底边去水印后转 1024x1280。主角两张用逐字相同的五官描述保持同脸；买鞋汉子就是刘备，与 `liubei/young` 是同一张脸、只换衣服道具。

**新图与重画优先用豆包工作桌面端自动出图**：

```bash
node tools/doubao-desktop/generate.mjs --prompt-file <本目录>/prompt.txt --name <角色>_<变体> --aspect portrait --out .local/doubao-desktop/out
python tools/doubao-desktop/trim.py .local/doubao-desktop/out/<角色>_<变体>.png <本目录>/portrait.png --aspect portrait
```

`--aspect portrait` 让脚本接收 4:5 竖幅或正方形返回图（横幅背景图仍用默认 landscape）。客户端不可用时再用 豆包网页版 → 即梦 → Bing Image Creator，登录和 cookie 保活见 `tools/imagegen/`。完整流程见 `.dsh/skills/free-image-gen/SKILL.md`。换模型重画时在 `portrait.json` 的 `model` 与 `notes` 里写清渠道、时间、种子和后期处理。

约定与生成流程见 `docs/立绘资产规范.md`；抠图并打包到网页用：

```bash
python tools/prepare-web-portraits.py
node tools/build-web-content.mjs
```
