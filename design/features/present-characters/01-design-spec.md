# 在场人物系统 · 设计规格 v0.1（待评审）

> 功能代号：`present-characters`　｜　内容格式契约：`docs/内容格式v0.1.md`（**不升版本**，见 §5）  
> 适用运行时：纯静态网页 `web/`（原生 JS，无框架、无服务器、无联网）  
> 本文只做设计，不含代码；实现落在 Task #2。文中所有 JSON 片段均可直接复制进对应文件。



---

## 1. 功能总览

**玩家视角一句话价值**：走进医馆、酒肆等任何场景，左上角就能看见"此刻谁在这里"，点一下头像即可**聊天、送礼、查看人物详情**——把"剧情里提到的人"变成"你随时能搭话的人"。

**借鉴《太阁立志传 5》的点（只借鉴机制，不搬美术）**：

| 太阁5 的做法                    | 本系统在 v0.1 的落地                                                   |
| -------------------------- | --------------------------------------------------------------- |
| 在町/城内走动，设施里常驻人物，靠近可交谈      | 地点常驻 NPC + 剧情临时在场人物，合并成左上角卡片条                                   |
| 与武将"交谈/赠礼/攀关系"，好感与礼物偏好因人而异 | 【聊天】进入角色专属对话；【送礼】按角色偏好加好感；复用现有 `relations`                      |
| 人物关系网靠一次次见面、送礼积累           | 好感写回现有 `state.relations.familiarity/friendliness`，人物弹窗与旅程日志自然呈现 |
| 人物有身份、立绘、当下状态              | 卡片显示头像＋姓名＋状态小字（如"重伤卧榻"），复用现有立绘变体系统                              |

**设计支柱对齐**：本功能服务于"分支叙事 + 人物养成"，但**不改变主线路由、不制造主导策略**（送礼有克制，见 §3.4），是纯增量层。

---

## 2. 数据模型

### 2.0 统一的"在场人物项"（PresentCharacter）

地点常驻与剧情临时**共用同一个对象结构**，便于合并：

| 字段         | 必需 | 类型        | 说明                                               |
| ---------- | -- | --------- | ------------------------------------------------ |
| `char`     | 是  | id        | 角色 id，须存在于 `characters.json`；`player` 保留 id 会被忽略 |
| `portrait` | 否  | id        | 立绘变体 id（§4.5），覆盖该角色默认立绘；无效值回落默认                  |
| `label`    | 否  | string    | 卡片上的状态小字，如"坐堂""重伤卧榻"；缺省显示角色 `title`              |
| `talkNode` | 否  | node id   | 【聊天】入口剧情节点；无则不显示该按钮                              |
| `gifts`    | 否  | array     | 送礼覆盖/补充（见 §2.6）；与 `characters[].gifts` 合并        |
| `showIf`   | 否  | condition | 条件（§6），**每次渲染实时求值**；不满足则不显示该人物                   |
| `order`    | 否  | number    | 排序权重，小者靠左；缺省 0                                   |

### 2.1 地点常驻人物 —— 加在 `locations.json`

给 `locations.json` 的行新增**可选**字段 `presentCharacters`（数组）。老地点无此字段 = 无常驻人物，行为不变。

```jsonc
// content/sanguo/locations.json —— clinic 行（在原对象上加 presentCharacters）
{
  "id": "clinic",
  "name": "集坊医馆",
  "region": "幽州涿郡",
  "backgroundImage": "clinic",
  "presentCharacters": [
    {
      "char": "doctor",
      "label": "坐堂医者",
      "talkNode": "talk_doctor_clinic_1",
      "order": 0
    }
  ]
}
```

```jsonc
// county_tavern 行
{
  "id": "county_tavern",
  "name": "酒肆",
  "region": "涿县城内",
  "backgroundImage": "county_tavern",
  "presentCharacters": [
    { "char": "vendor_road", "label": "掌柜", "talkNode": "talk_vendor_tavern_1" }
  ]
}
```

### 2.2 剧情节点临时在场人物 —— 加在 story 节点

给剧情节点新增**可选**字段 `present`（对象）：

| 字段           | 必需 | 类型        | 说明                                               |
| ------------ | -- | --------- | ------------------------------------------------ |
| `mode`       | 否  | enum      | `"set"`（默认，替换本章临时班底）/ `"add"`（追加）/ `"clear"`（清空） |
| `showIf`     | 否  | condition | 整条声明的开关；不满足则本次声明不生效                              |
| `characters` | 否  | array     | 在场人物项数组（结构同 §2.0）                                |

生命周期（**关键**）：

1. 进入节点时按 §5.1 路由流程，先设 `location`。若 `location` 与上一步不同，**先清空临时班底**（临时人物是"场景级"的，换场景即散）。
2. 再执行 `present`：`set` 替换、`add` 追加（按 `char` 去重，新声明覆盖旧的）、`clear` 清空。
3. 临时班底存入 `state.presentTemp`（见 §5.2），随存档保存、读档恢复；其中每项的 `showIf` 在**每次渲染时重新求值**，因此"拿到某物后某人出现"可动态生效。
4. `visit`（聊天拜访态，见 §2.5）**不处理** `present`，聊天不会改动场景班底。

**救刘备支线（医馆 wounded）落地写法** —— 在 `rescue_wake` 节点加 `present`，一次性声明、后续医馆节点自动延续，直到 `rescue_leave_night` 换到街市时自动清空：

```jsonc
// content/sanguo/story/01_prologue.json —— rescue_wake 节点，仅列出新增字段
{
  "id": "rescue_wake",
  "speaker": "liubei",
  "portrait": "wounded",
  "text": "恩公。\n备，姓刘，名备，字玄德，涿县人。今日若非恩公，备已死在道旁。\n敢问恩公高姓大名？",
  "onEnter": [
    { "op": "addRelation", "char": "liubei", "familiarity": 5 },
    { "op": "journal", "text": "在医馆得知救下的汉子是刘备。" }
  ],
  "present": {
    "mode": "set",
    "characters": [
      {
        "char": "liubei",
        "portrait": "wounded",
        "label": "重伤卧榻",
        "talkNode": "talk_liubei_clinic_1",
        "showIf": { "flag": "saved_liubei" },
        "order": 10
      }
    ]
  },
  "next": "rescue_recognize"
}
```

> 说明：本支线 `saved_liubei` 在 `first_choice` 已置位，`showIf` 成立。不写 `showIf` 也可；写上是为了示范"出场时机可控"。若玩家走"拦官军"线，该节点根本不会到达，刘备不会出现在医馆——符合剧情。

### 2.3 合并 / 去重 / 过滤 / 优先级规则

```
在场列表 = 去重( 地点常驻(过滤 showIf)  ⊕  state.presentTemp.characters(过滤 showIf) )
```

- **过滤**：逐项 `SG.evalCondition(pack, state, entry.showIf)`，假则剔除；剔除 `char === "player"`。
- **去重**：按 `char` id。冲突时取 `priority` 高者；`priority` = `entry.order` 缺省 0，再加来源权重（剧情临时 +10、地点常驻 +0）。即**剧情临时 > 地点常驻**；同源则列表靠后者胜。
- **字段取值**：胜出项的 `portrait / label / talkNode / gifts` 整体生效（不逐字段混合），避免语义不清。
- **排序**：先按来源（常驻在前、临时在后），同来源按 `order` 升序，再按声明顺序。这样医者固定在最左，刘备出现在其后。
- **实时性**：`state.presentTemp` 内的 `showIf` 每次渲染重算；地点常驻的 `showIf` 同样重算。

### 2.4 【聊天】—— 复用 story 节点 + 拜访态

**决策：复用 story 节点（`talkNode`），不另造对话格式。** 理由：立绘/打字机/说话人签/选项/效果全部已有，太阁5式的"专属对话"天然就是一段分支剧情；内容作者写聊天和写主线用同一套语法。

为避免聊天改写主线存档位置，引入**拜访态（visit mode）**：

- 新增节点可选字段 `visitEnd: true`（布尔）——标记这段对话的终点叶子。约定：`visitEnd` 节点只有 `text`（＋可选 `onEnter`），**不得**有 `next / choices / challenge / ending`；`present` 在拜访态被忽略。
- 引擎行为（实现层语义，变量名由实现者定）：
  - `visit(nodeId)`：进入拜访态，显示该节点的对话卡与立绘，执行 `onEnter` 效果，但**不写** `state.currentNode`、**不追加** `visited`、**不触发**主线自动存档。
  - 拜访态内的 `next / branches / choices / challenge` 照常求值、照常应用效果，但路由始终留在拜访态。
  - 到达 `visitEnd` 节点，或玩家点【告辞】，退出拜访态：把画面恢复到进入前的场景节点（用 `restoreTo(mainNode)` 语义，不重放 `onEnter`），卡片条恢复可点。
  - **存档安全**：拜访态期间自动存档写的是主线 `currentNode`，不是聊天节点；读档回到场景，聊天被遗忘（可接受，文档中声明）。

**完整聊天链示例** —— 新建 `content/sanguo/story/06_present_talk.json`：

```jsonc
[
  {
    "id": "talk_liubei_clinic_1",
    "chapter": "访·医馆",
    "location": "clinic",
    "speaker": "liubei",
    "portrait": "wounded",
    "text": "恩公……来得正好。备这身伤，倒药钱倒不急。",
    "next": "talk_liubei_clinic_2"
  },
  {
    "id": "talk_liubei_clinic_2",
    "speaker": "liubei",
    "portrait": "wounded",
    "text": "敢问恩公，何以救一个素不相识的人？",
    "choices": [
      { "id": "ask_wound", "text": "问他的伤势", "hint": "关心一句，不图回报", "goto": "talk_liubei_ask_wound" },
      { "id": "say_rest", "text": "劝他好生将养", "goto": "talk_liubei_clinic_end" }
    ]
  },
  {
    "id": "talk_liubei_ask_wound",
    "speaker": "liubei",
    "portrait": "wounded",
    "text": "皮肉伤罢了。些许药末，敷几日就好。\n倒是你，衣衫单薄，这涿县的秋风可不好受。",
    "onEnter": [
      { "op": "addRelation", "char": "liubei", "familiarity": 1 },
      { "op": "journal", "text": "在医馆与刘备闲谈，问起他的伤。" }
    ],
    "next": "talk_liubei_clinic_end"
  },
  {
    "id": "talk_liubei_clinic_end",
    "speaker": "liubei",
    "portrait": "wounded",
    "visitEnd": true,
    "text": "恩公自便。备在此处养伤，想来对谈有期。"
  },
  {
    "id": "talk_doctor_clinic_1",
    "location": "clinic",
    "speaker": "doctor",
    "text": "又来了？药钱先搁柜上。",
    "next": "talk_doctor_clinic_end"
  },
  {
    "id": "talk_doctor_clinic_end",
    "speaker": "doctor",
    "visitEnd": true,
    "text": "医者只管治伤。旁的，老朽不多问。"
  },
  {
    "id": "talk_vendor_tavern_1",
    "location": "county_tavern",
    "speaker": "vendor_road",
    "text": "客官面生。吃酒五钱一碗，打听消息另算——不过今儿个，看你顺眼，先赊你一句：城外不太平。",
    "next": "talk_vendor_tavern_end"
  },
  {
    "id": "talk_vendor_tavern_end",
    "speaker": "vendor_road",
    "visitEnd": true,
    "text": "内城榜文挂着呢。有路引，才进得去。"
  }
]
```

> 别忘了把新文件登记到 `manifest.json` 的 `files.story` 数组（见 §7.4）。`talk_*` 节点只能从 `talkNode` 到达，构建脚本应把"被任一 `talkNode` 引用的节点"也当作可达性根，避免误报不可达（见 §5.4）。

### 2.5 【送礼】—— 复用 `items` 与 `relations`

**礼物偏好配置在角色表**（`characters.json` 行新增**可选** `gifts`），在场项可用同名 `gifts` 覆盖/补充：

| 字段             | 必需 | 说明                                                                 |
| -------------- | -- | ------------------------------------------------------------------ |
| `item`         | 是  | 物品 id，须存在于 `items.json`；**kind 不限**（`gift` 只是语义标记），可为现有 `medicine` |
| `friendliness` | 否  | 每送 1 单位增加的友好度，缺省 0                                                 |
| `familiarity`  | 否  | 每送 1 单位增加的熟悉度，缺省 1                                                 |
| `once`         | 否  | `true` = 该角色此物终身只能送一次；缺省 false                                     |
| `showIf`       | 否  | 该礼物条目是否出现（如配合 `once` 的标记条件）                                        |

合并规则：在场项有 `gifts` 时，与角色 `gifts` 按 `item` 去重合并，**在场项覆盖同 id 的角色配置**（场景特供）。

```jsonc
// characters.json —— doctor 行新增 gifts（示意，字段追加到现有对象）
{
  "id": "doctor",
  "name": "医者",
  "gifts": [
    { "item": "wine_gift", "friendliness": 10, "familiarity": 1, "once": true },
    { "item": "medicine", "friendliness": 3, "familiarity": 1 }
  ]
}
```

```jsonc
// characters.json —— liubei 行新增 gifts
{
  "id": "liubei",
  "name": "刘备",
  "gifts": [
    { "item": "medicine", "friendliness": 8, "familiarity": 1, "once": true,
      "showIf": { "not": { "flag": "gift_liubei_medicine" } } },
    { "item": "fruit_gift", "friendliness": 5, "familiarity": 1 }
  ]
}
```

**"已送过"的实现不新增状态字段**：确认送礼时，除 `addRelation` 外再执行 `{ "op": "setFlag", "name": "gift_<char>_<item>" }`；`once:true` 的条目用 `showIf: { "not": { "flag": "gift_<char>_<item>" } }` 自行隐藏。命名约定：`gift_` + 角色 id + `_` + 物品 id（下划线连接）。

### 2.6 【查看详情】—— 纯展示，零新增字段

数据来源全部现成：`characters.json` 的 `name / title / desc / color / portraits`，加 `state.relations[char]` 的 `familiarity / friendliness`（缺省 0）。展示当前在场项解析出的那张立绘（大图），底部两条好感进度条（上限取 `rules.relationMax`）。已成的名分（`bond_*`）在好感条下方以「名分：…」一行显示。点击详情不改动任何状态。

### 2.7 【拜师 / 结拜 / 义父 / 提亲】—— 非剧情对话的通用关系动作

这四项只属于**非剧情对话**：点在场人物卡片 → 人物菜单。主线剧情节点里的选项仍由剧情自己配置，不出现这组按钮。

- 数据在 `content/sanguo/npcActions.json`（`manifest.files.npcActions`），运行时只读这一份；门槛：拜师 30 / 结拜 40 / 义父 50 / 提亲 60 友好度。
- **好感不足不是禁用**：按钮照常可点，点了由对方开口婉拒（状态不变）；按钮下方写明「友好 当前/门槛」。同性 / 未登记性别的目标，提亲置灰并注明「须为异性」。
- **答应**：写关系、`bond_<动作>_<角色>` 名分 flag 与旅程日志；不动 `identity`。义父、婚约是全局唯一名分，已有则其他角色置灰。
- **服务性角色**（`service: true`，如医者、酒肆小二）整组不出现，只留聊天 / 送礼 / 详情。
- 结果用一层结果模态回一句对方的话：答应列关系变化，婉拒点明差多少友好度；关闭回人物菜单。

---

## 3. 交互流程规格

### 3.1 主流程

```
进入场景（有在场人物）
  → 左上角显示卡片条（头像＋名字＋状态小字）
  → 点击/回车激活某卡
  → 弹出【人物菜单】模态（复用 openModal，标题＝角色名，头部＝立绘＋身份＋关系一行）
       ├─【聊天】→ 拜访态，播放 talkNode 链 → 告辞/visitEnd → 回场景
       ├─【送礼】→ 送礼模态（本次可送物品列表）→ 选一个 → 二次确认
       │            → applyEffects([removeItem, addRelation, (setFlag)])
       │            → 刷新关系与列表 → 关闭，回场景
       ├─【拜师 / 结拜 / 义父 / 提亲】→ 二次确认 → 引擎判好感
       │      ├─ 够：写关系 + `bond_*` 名分 + 日志 → 结果模态
       │      └─ 不够：对方婉拒，状态不变 → 结果模态
       │      → 关闭结果回人物菜单（按钮与名分按新状态重算）
       └─【查看详情】→ 详情模态（立绘大图＋简介＋好感条）→ 关闭，回场景
```


### 3.2 三条分支的细节与返回路径

| 分支   | 前置                        | 状态变更                                                                                     | 返回                                                     |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 聊天   | `talkNode` 存在且目标节点存在      | 仅拜访链节点上的 `onEnter`/选项/挑战效果；**主线位置不变**                                                    | 【告辞】按钮或 `visitEnd` 节点 → `restoreTo(mainNode)`，重绘原卡与卡片条 |
| 送礼   | 至少一件"该角色接受且背包 count>0"的物品 | `removeItem`(count 1) ＋ `addRelation`(配置值) ＋ `once` 时 `setFlag`；`engine.apply` 自动生成提示/日志 | 确认后关闭送礼模态，回到人物菜单或场景（建议回人物菜单，便于连送/查看变化）                 |
| 查看详情 | 恒可用                       | 无                                                                                        | 关闭模态，回人物菜单                                             |

### 3.3 数值规则建议（送礼）

| 礼物类型    | 示例                | friendliness | familiarity | 次数              |
| ------- | ----------------- | ------------ | ----------- | --------------- |
| 角色偏爱·稀有 | 医者←浊酒、刘备←伤药、张飞←佳酿 | +8 ~ +12     | +1          | `once:true`（防刷） |
| 通用小礼    | 鲜果、现有 `medicine`  | +3 ~ +5      | +1          | 可重复             |

- 单位：**每送 1 件**结算一次；v0.1 不做数量选择器（每次只送 1 件，按钮上显示持有数，如"伤药 ×2 · 送 1"）。
- 好感上限遵循 `rules.relationMax`（100）/ `relationMin`（-100），由现有 `addRelation` 自动截断。
- **经济红线**：`once:true` 必配，否则玩家可反复买药刷满好感，形成主导策略；构建脚本对"可购买/可重复获得物品被设为可重复礼物"给警告（§5.4）。

### 3.4 拜访态与模态的互斥

- 人物菜单、送礼、详情都是 `openModal` 管理的**同一层模态**，任一时刻最多一个；打开新的先 `closeModal`。
- 拜访态用对话卡（不是模态）呈现，此时卡片条置灰且 `pointer-events:none`，防止误触；【告辞】按钮常驻在选项区上方。
- 拜访态期间**禁止**主线自动存档覆盖位置（见 §2.4）。

---

## 4. UI / UX 规格

### 4.1 视觉与布局（沿用太阁5视觉体系，不引入新美术方向）

- 在 `web/index.html` 场景层之后新增容器：`<div id="present-strip" class="present-strip" hidden></div>`；由 `ui.js` 的 `E` 表登记。
- 位置：`position:fixed; top:16px; left:16px;`（避让右上角【功能】按钮与 `scene-banner` 的 `top:20vh`）。层级在场景之上、对话卡之下（建议 z-index 30 左右）。
- 单卡 `present-card`：复用 `--panel` 米黄纸底、暗金内框、墨线；头像用 `resolvePortrait()` 得到的立绘缩略图，无图回退 `.medallion` 文字圆章（`ui.js` 已有，见 §4.5 复用点）。名字取角色 `name`（`player` 已被过滤），状态小字取 `label` 或 `title`，用小号 `--muted` 色。
- 统一用 `theme.css` 的组件 token（`--gold-2`、`--vermillion-2`、`--panel`、`--muted`），**不要写内联样式**；样式加在 `theme.css`（皮肤）＋ `game.css`（定位/响应式），符合维护者须知（README §八）。


### 4.2 多人物排列 / 移动端

- 横向 flex 排列，`gap:8px`，卡片定宽约 72px；`overflow-x:auto` 并隐藏滚动条（同 `base.css` 的滚动条隐藏策略）。
- 小屏 `@media (max-width:560px)`：卡片缩到 ~60px、字号下调，仍单行可横滑；`@media (max-height:520px)`（横屏矮屏）进一步压缩高度，保证不遮挡对话卡。
- 点击目标不小于 44×44px（触摸友好）。

### 4.3 与现有卡片的互斥关系

| 场景 | 卡片条 |
| --- | --- |
| 标题 / 创建 / 结局（`setGameChrome(false)`） | 隐藏 |
| 常规游戏、有地点、有在场人物 | 显示 |
| 对话 / 旁白卡显示时 | 显示（HUD 层，不参与三卡互斥） |
| 内心独白（`body.is-thought`） | 置灰 `opacity:.35`、`pointer-events:none`，保证独白可读 |
| 纯演出 beat（`hideCards()`） | 保留（HUD，不干扰演出） |
| 任一模态打开（`body.is-modal-open`） | 隐藏或置灰置底，避免叠层 |
| 拜访态 | 置灰不可点，【告辞】出现 |

> 卡片条是**独立 HUD 层**，不是 `CARD_KINDS` 的第四种卡，不进入 `setCard()` 的互斥集合——这一点要在实现时明确，避免把 `hideCards()` 误改成连卡片条一起隐藏。

### 4.4 键盘 / 触摸

- 卡片是 `<button>`：Tab/Shift+Tab 可聚焦，Enter/Space 激活；`:focus-visible` 用暗金描边。
- 菜单按钮同样可 Tab 聚焦；Esc 逐层关闭（详情→菜单→关闭；拜访态 Esc＝告辞）。
- **数字键冲突**：主线用 `1–9` 选选项。约定——人物菜单 / 送礼 / 详情模态打开期间，屏蔽主线的数字键选择；拜访态把数字键交给拜访链选项。关闭后恢复。
- 触摸：轻点卡片即打开菜单，菜单按钮纵向堆叠，长按不出系统菜单（`user-select:none`）。

---

## 5. 格式兼容与校验

### 5.1 formatVersion 结论：**不升版本（仍为 `"0.1"`）**

理由（对应 §10）：本次新增的 `locations[].presentCharacters`、`story[].present / visitEnd`、`characters[].gifts`、`state.presentTemp` **全部是可选字段**，旧内容包不含这些字段时行为与现在完全一致；旧运行时遇到它们按"未知字段忽略"处理即可，不构成向后不兼容。未改任何既有字段含义、未删除字段、未改存档必填结构。

### 5.2 对存档的影响

- 新增**可选**状态字段 `state.presentTemp`：`null` 或 `{ "location": <地点id>, "characters": [ 在场人物项… ] }`。
- `newState()` 初始化为 `null`；旧存档无此字段 → 视为 `null`（无临时人物），**无需迁移脚本**。
- `validateSave()` 不必改（只校验 packId 与 currentNode）；但新增一条**防御**：若 `presentTemp.location` 与存档 `state.location` 不一致，读档后清空 `presentTemp`，防止跨场景残留。
- 导出/导入旧档照常工作；`formatVersion`、packVersion 均不变。

### 5.3 ⚠️ 最高优先级实现陷阱：`buildPack()` 的节点字段白名单

`web/js/core.js` 的 `buildPack()` 用**显式白名单**重建节点对象（现有 `id/chapter/location/…/sourceFile`）。新增的节点字段 `present`、`visitEnd` **若不加入该白名单，运行时会被静默丢弃**——内容配得再对也不生效，且构建脚本不会报错。实现 Task #2 时必须：

1. 在 `buildPack()` 节点重建处加入 `present: n.present ?? null`、`visitEnd: !!n.visitEnd`；
2. 地点对象走 `mapById(raw.locations)` 保留原对象，`presentCharacters` 自动带过去，无需改；角色 `gifts` 同理；
3. `newState()` 加 `presentTemp: null`；
4. `enterNode()` 加 §2.2 的生命周期钩子（换场景清空 → 处理 `present` → 触发 UI 重绘事件）。

> 内容格式是唯一契约：改动须同步 `docs/内容格式v0.1.md` §4.4/§5.1/§8、`schema/tables.schema.json`（location 与 character 行）、`schema/story-node.schema.json`（`present`、`visitEnd`）、`web/js/core.js`、`tools/build-web-content.mjs`。

### 5.4 `tools/build-web-content.mjs` 建议新增校验

**错误（阻断打包）**
1. `locations[].presentCharacters[]` 与 `story[].present.characters[]` 的 `char` 必须存在于角色表，且不得为 `player`；`portrait` 必须是该角色已有变体 id；`talkNode` 必须指向存在的节点。
2. `present.mode` 只能是 `set/add/clear`；`visitEnd:true` 的节点不得同时有 `next/choices/challenge/ending/present`，且必须有 `text`。
3. `gifts[].item` 必须存在于 `items.json`；`showIf` 走现有条件结构校验器。
4. `visitEnd` 节点只能由拜访链到达：**每条 `talkNode` 链必须能走到某个 `visitEnd`**（沿 `next/choices/branches` 有向可达），否则玩家进聊天后回不来。
5. 同一 `present.characters` 数组内 `char` 重复 → 报错（提示用 `mode:"add"` 分两次声明）。

**警告（不阻断）**
6. 被任一 `talkNode` 引用的节点不计入"从 startNode 不可达"的警告（否则 `talk_*` 会被误报）。
7. 在场人物既无 `talkNode` 又无可用礼物 → 提示"该人物只能查看详情"。
8. 礼物条目指向"可在商店用钱反复购买"的物品且未设 `once:true` → 提示可能形成刷好感的主导策略。
9. `present` 声明了但 `showIf` 永假（引用了内容包内从不置位的 flag）→ 提示。

### 5.5 验收自检（实现后至少跑）

```
node web/tests/engine.test.cjs
node tools/build-web-content.mjs
node tools/web-smoke.mjs
node tools/web-mobile-test.mjs
```
外加手工：医馆进/出 NPC 增减、送礼刷好感失败（once）、聊天中途存档读档回场景、矮屏横屏不遮挡对话卡。改过 css/js 记得升 `web/index.html` 的 `?v=` 版本号（README §八）。

---

## 6. 边界情况

| # | 情况 | 表现/处理 |
| --- | --- | --- |
| 1 | 人物无任何立绘或图片缺失 | `resolvePortrait()` 返回 null → 卡片与详情用 `.medallion` 首字圆章（复用现有回退） |
| 2 | 在场项 `portrait` 写了不存在的变体 | 构建报错（§5.4.1）；运行时兜底到角色默认立绘 |
| 3 | 背包礼物不足 / 送完最后一辆 | 送礼列表只列 `count>0` 的物品；确认时再校验一次；`removeItem` 现有实现会把数量截断到 0，不会为负 |
| 4 | 同一人物多立绘状态（青年/带伤） | 在场项 `portrait:"wounded"` 决定卡片、详情、聊天立绘；缺省用角色 `default` |
| 5 | 重复人物（常驻＋剧情同 id） | 按 §2.3 优先级去重，剧情临时胜出，卡片只出现一次 |
| 6 | 无聊天内容 / 无可用礼物 | 对应按钮禁用并显示 `disabledHint`（"此刻无话可说"／"囊中羞涩"）；【查看详情】恒可用 |
| 7 | 拜访态中途存档、读档或返回标题 | 存档写主线位置；读档回场景、拜访态结束；`returnToTitle()` 先退出拜访态再清场 |
| 8 | 送礼导致 `showIf` 变化（人物应消失） | 本次交互完成后再统一重算在场列表，避免点击目标在操作中途消失 |
| 9 | 换场景时临时人物残留 | `enterNode()` 检测 `location` 变化即清空 `presentTemp`（§2.2） |
| 10 | `player` 被误写进在场项 | 过滤掉，不显示自己的卡片 |

---

## 7. 本次内容配置清单

### 7.1 地点 × 人物（用现有角色 id）

| 地点 id | 人物 | 来源 | 立绘/状态 | talkNode |
| --- | --- | --- | --- | --- |
| `clinic` | `doctor` 医者 | 地点常驻 | 默认 / "坐堂医者" | `talk_doctor_clinic_1` |
| `clinic` | `liubei` 刘备 | 剧情临时（`rescue_wake`） | `wounded` / "重伤卧榻" | `talk_liubei_clinic_1` |
| `county_tavern` | `vendor_road` 掌柜 | 地点常驻 | 默认 / "掌柜" | `talk_vendor_tavern_1` |
| `tavern`（张飞庄前酒肆） | `zhangfei` 张飞 | 地点常驻（前瞻，Demo 未用到也无副作用） | 默认 / "庄主" | 二期再配（本期可留空，仅"查看详情"） |

> 街市 `street_market` 本期不配常驻人物：它是枢纽选项节点，画面以场景为主，避免与九宫格选项争抢注意力（认知过载红线）。

### 7.2 救刘备支线医馆刘备（wounded）—— 配法小结

- 在 `rescue_wake` 节点加 `present`（§2.2 的 JSON），`portrait:"wounded"`、`label:"重伤卧榻"`、`talkNode:"talk_liubei_clinic_1"`、`showIf:{flag:"saved_liubei"}`。
- 后续 `rescue_recognize … rescue_choice` 等医馆节点**无需重复声明**，由 `state.presentTemp` 延续。
- 到 `rescue_leave_night`（`location:"street_market"`）换场景时自动清空；`rescue_adopt` / `rescue_demand` 分支同理（其终点节点也换到街市/县城）。
- 详情与聊天立绘都用 `wounded`，与节点 `portrait` 一致。

### 7.3 建议新增的礼物物品（内容新增，非格式变更）

```jsonc
// 追加到 content/sanguo/items.json 数组
{ "id": "wine_gift",  "name": "一坛浊酒", "desc": "街市酒肆打的散酒，待客或送礼都拿得出手。", "kind": "gift" },
{ "id": "fruit_gift", "name": "一篮鲜果", "desc": "时令果子，寻常却讨喜。", "kind": "gift" }
```
> 若团队希望"零新增物品"，也可只给角色配现有 `medicine`（kind=consumable），送礼系统不强制 `kind:"gift"`。但要有酒馆送礼的实感，建议至少加 `wine_gift`。

### 7.4 manifest 登记新剧情文件

```jsonc
// content/sanguo/manifest.json → files.story 数组末尾追加
"story/06_present_talk.json"
```

### 7.5 完整新增文件清单

| 文件 | 动作 |
| --- | --- |
| `content/sanguo/story/06_present_talk.json` | 新建，内容见 §2.4 |
| `content/sanguo/locations.json` | `clinic`、`county_tavern`（、`tavern`）加 `presentCharacters` |
| `content/sanguo/story/01_prologue.json` | `rescue_wake` 加 `present` |
| `content/sanguo/characters.json` | `doctor`、`liubei`（、`zhangfei`）加 `gifts` |
| `content/sanguo/items.json` | 追加 `wine_gift`、`fruit_gift` |
| `content/sanguo/manifest.json` | `files.story` 追加新文件 |
| `docs/内容格式v0.1.md` / `schema/*.json` | 同步可选字段契约（§5.3） |

---

## 附：设计取舍与已知风险（供评审拍板）

1. **拜访态 vs 内联对话**：本规格选"复用 story 节点 + 拜访态"，功能最强、内容最统一，但引擎改动最大（新增 `visit()` 语义与 `visitEnd`）。若实现期风险过高，备选是把 `talkNode` 改为内联 `talkLines:[{speaker,portrait,text,effects?}]`，由 UI 本地逐条播放、不碰引擎——功能退化为线性对话，但零引擎改动。**这是唯一需要用户/主理人拍板的架构取舍**，建议先按主方案做，卡住再降级。
2. **临时人物存进存档**：换来"场景班底跨节点/跨读档延续"，代价是 `state` 多一个可选字段。已设计为无迁移、旧档兼容。
3. **数字键冲突**是测试最易漏的点（主线选项与人物菜单都吃 `1–9`），务必在 web-smoke 补一例。
4. **buildPack 白名单漏字段**是本功能最隐蔽的坑：内容全对但"什么也不显示"，务必先改 `core.js` 再验证。

> 本文为设计稿，非需求定稿；上面第 1 条与数值表（§3.3）请主理人/用户确认后再进入实现。
