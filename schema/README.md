# schema/ — 内容格式 v0.1 的 JSON Schema（draft 2020-12）
规范以 `docs/内容格式v0.1.md` 为准，若不一致以规范为准。
- `manifest.schema.json`：`manifest.json`。
- `tables.schema.json`：四张数据表的**单行**（`$defs`: character / skill / item / location）；`story-node.schema.json`：单个剧情节点。表文件和 story 文件整体用 `{"type":"array","items":{"$ref": "<对应 schema 的 URL 或路径>"}}` 校验。
- `condition.schema.json`：条件对象；`effect.schema.json`：效果对象（二者由 story-node 引用）。
- `npc-tables.schema.json`：NPC / 身份系统三张可选表的**单行**（`$defs`: career / skillCard / memoryType），对应 `careers.json` / `skillCards.json` / `memoryTypes.json`。
- Python：`pip install jsonschema`，然后 `jsonschema.validate(instance, schema)`；跨文件 `$ref` 需能访问 `https://sanguochuanyuelu.local/schema/`（本地使用时请注册 `Registry` 或把 `$ref` 改为相对路径）。
- VS Code：`.vscode/settings.json` 中加 `"json.schemas": [{"fileMatch": ["manifest.json"], "url": "./schema/manifest.schema.json"}]`，`story/*.json` 同理。
