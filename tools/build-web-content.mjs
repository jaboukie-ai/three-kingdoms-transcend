#!/usr/bin/env node
/**
 * 把 content/sanguo 的内容包打包成网页可用的单文件数据。
 *
 * 为什么需要这一步：
 * - 网页要能直接双击 index.html 打开（file:// 协议），此时浏览器不允许 fetch 本地 JSON；
 * - 于是把 JSON 内联成 web/data/sanguo.js，网页用普通 <script> 加载，不依赖服务器。
 *
 * 用法：node tools/build-web-content.mjs
 * 产物：web/data/sanguo.js（覆盖）、web/assets/portraits/**（覆盖）
 *
 * 内容改动后必须重新运行本脚本，网页才会看到新剧情。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packDir = path.join(root, 'content', 'sanguo');
const webDir = path.join(root, 'web');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const exists = (p) => fs.existsSync(p);

function fail(msg) {
  console.error(`[build-web-content] 失败：${msg}`);
  process.exit(1);
}

// ---------- 零依赖 JSON Schema 轻量校验器 ----------
// 只覆盖本项目 schema/ 实际用到的关键字；跨文件 $ref 映射到本地目录，不发网络请求。
const schemaDir = path.join(root, 'schema');
const SCHEMA_URL_PREFIX = 'https://sanguochuanyuelu.local/schema/';
const schemaCache = new Map();
const issues = [];

function loadSchema(file) {
  if (!schemaCache.has(file)) schemaCache.set(file, readJson(file));
  return schemaCache.get(file);
}

function pointerGet(rootDoc, pointer) {
  if (!pointer) return rootDoc;
  let cur = rootDoc;
  for (const raw of pointer.split('/').slice(1)) {
    const key = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (cur == null || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, key)) return undefined;
    cur = cur[key];
  }
  return cur;
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function typeMatches(value, type) {
  switch (type) {
    case 'object': return isPlainObject(value);
    case 'array': return Array.isArray(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'null': return value === null;
    case 'string': return typeof value === 'string';
    case 'boolean': return typeof value === 'boolean';
    default: return true; // 未知类型不误判，交给其余关键字继续校验
  }
}

function schemaErrors(schema, value, at, ctx) {
  if (schema === true || schema == null) return [];
  if (schema === false) return [`${at} 不允许任何值`];
  if (typeof schema !== 'object') return [];
  const errors = [];

  // $ref 优先：本地 #/$defs 或映射到 schema/ 的文件引用。
  if (typeof schema.$ref === 'string') {
    const ref = schema.$ref;
    if (ref.startsWith('#')) {
      const target = pointerGet(ctx.root, ref.slice(1));
      if (target === undefined) errors.push(`${at} 找不到 schema 定义 ${ref}`);
      else errors.push(...schemaErrors(target, value, at, ctx));
      return errors;
    }
    const file = ref.startsWith(SCHEMA_URL_PREFIX)
      ? path.join(schemaDir, ref.slice(SCHEMA_URL_PREFIX.length))
      : path.resolve(path.dirname(ctx.baseFile), ref);
    if (!exists(file)) {
      errors.push(`${at} 找不到 schema 文件 ${ref}`);
      return errors;
    }
    const doc = loadSchema(file);
    errors.push(...schemaErrors(doc, value, at, { baseFile: file, root: doc }));
    return errors;
  }

  if (schema.type != null) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(`${at} 类型应为 ${types.join(' / ')}，实际为 ${Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value}`);
      return errors; // 类型不符时后续关键字没有意义
    }
  }
  if (schema.enum && !schema.enum.some((v) => v === value)) errors.push(`${at} 必须为 ${schema.enum.map((v) => JSON.stringify(v)).join(' / ')} 之一`);
  if (Object.prototype.hasOwnProperty.call(schema, 'const') && value !== schema.const) {
    errors.push(`${at} 必须等于 ${JSON.stringify(schema.const)}`);
  }
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) {
    errors.push(`${at} 不匹配格式 ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum != null && value < schema.minimum) errors.push(`${at} 不能小于 ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) errors.push(`${at} 不能大于 ${schema.maximum}`);
  }

  if (Array.isArray(value)) {
    if (schema.items) {
      value.forEach((item, i) => errors.push(...schemaErrors(schema.items, item, `${at}[${i}]`, ctx)));
    }
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${at} 至少 ${schema.minItems} 项`);
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(`${at} 至多 ${schema.maxItems} 项`);
    if (schema.contains && !value.some((item) => schemaErrors(schema.contains, item, at, ctx).length === 0)) {
      errors.push(`${at} 至少需要一项满足 contains 约束`);
    }
  }

  if (isPlainObject(value)) {
    const props = schema.properties || {};
    for (const key of schema.required || []) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) errors.push(`${at}.${key} 为必填项`);
    }
    for (const key of Object.keys(props)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push(...schemaErrors(props[key], value[key], `${at}.${key}`, ctx));
      }
    }
    // draft 2020-12 的 unevaluatedProperties 在本项目里与 additionalProperties:false 用法一致。
    const extraRule = Object.prototype.hasOwnProperty.call(schema, 'additionalProperties')
      ? schema.additionalProperties
      : schema.unevaluatedProperties;
    if (extraRule === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(props, key)) errors.push(`${at}.${key} 不是允许字段`);
      }
    }
  }

  if (schema.allOf) for (const sub of schema.allOf) errors.push(...schemaErrors(sub, value, at, ctx));
  if (schema.anyOf && !schema.anyOf.some((sub) => schemaErrors(sub, value, at, ctx).length === 0)) {
    errors.push(`${at} 不满足 anyOf 中的任一分支`);
  }
  if (schema.oneOf) {
    const matched = schema.oneOf.filter((sub) => schemaErrors(sub, value, at, ctx).length === 0).length;
    if (matched !== 1) errors.push(`${at} 必须且仅能满足 oneOf 中的一个分支（实际 ${matched} 个）`);
  }
  if (schema.not && schemaErrors(schema.not, value, at, ctx).length === 0) errors.push(`${at} 不应满足 not 约束`);
  return errors;
}

function schemaCheck(label, data, schemaFile) {
  const file = path.join(schemaDir, schemaFile);
  if (!exists(file)) {
    issues.push(`schema 校验 ${label}：找不到 ${path.relative(root, file)}`);
    return;
  }
  const doc = loadSchema(file);
  for (const err of schemaErrors(doc, data, label, { baseFile: file, root: doc })) {
    issues.push(`schema 校验 ${label}（${schemaFile}）：${err}`);
  }
}

const manifestPath = path.join(packDir, 'manifest.json');
if (!exists(manifestPath)) fail('找不到 content/sanguo/manifest.json');

const manifest = readJson(manifestPath);
schemaCheck('manifest.json', manifest, 'manifest.schema.json');
const files = manifest.files || {};
const loadList = (rel) => {
  const p = path.join(packDir, rel);
  if (!exists(p)) fail(`manifest.files 指向的文件不存在：${rel}`);
  return readJson(p);
};

const characters = loadList(files.characters);
const skills = loadList(files.skills);
const items = loadList(files.items);
const locations = loadList(files.locations);

// ---------- NPC / 身份系统三张可选表（V2.1）----------
// 老内容包不含这些键时视为空数组，行为不变；新表按 npc-tables.schema.json 校验。
const loadOptionalList = (rel) => (rel && exists(path.join(packDir, rel)) ? readJson(path.join(packDir, rel)) : []);
const careers = loadOptionalList(files.careers);
const skillCards = loadOptionalList(files.skillCards);
const memoryTypes = loadOptionalList(files.memoryTypes);

// ---------- 通用人物关系动作表（非剧情对话的人物菜单）----------
// 老内容包不含这张表时视为空表，人物菜单只剩聊天 / 送礼 / 详情。
const npcActions = files.npcActions
  ? (exists(path.join(packDir, files.npcActions)) ? readJson(path.join(packDir, files.npcActions)) : null)
  : null;
if (files.npcActions && !npcActions) fail(`manifest.files.npcActions 指向的文件不存在：${files.npcActions}`);
if (npcActions) {
  schemaCheck(files.npcActions, npcActions, 'npc-actions.schema.json');
  if (Array.isArray(npcActions.actions)) {
    const seenActions = new Set();
    for (const [i, action] of npcActions.actions.entries()) {
      if (!action || !action.id) continue;
      if (seenActions.has(action.id)) issues.push(`${files.npcActions}[${i}] 动作 id "${action.id}" 重复`);
      seenActions.add(action.id);
    }
  }
}

// ---------- 呈现层词表：场景别名 / 音效 / 画面 / 招牌坐标 ----------
// 这些是题材相关的东西，属于内容不属于代码；缺文件时运行时用内置默认。
const presentationPath = path.join(packDir, 'presentation.json');
const presentation = exists(presentationPath) ? readJson(presentationPath) : null;
if (presentation) {
  const layouts = presentation.entrances || {};
  for (const [layoutId, layout] of Object.entries(layouts)) {
    for (const table of ['wide', 'narrow']) {
      if (!layout[table]) continue;
      for (const [choiceId, pos] of Object.entries(layout[table])) {
        if (!Array.isArray(pos) || pos.length !== 2 || !pos.every((n) => typeof n === 'number')) {
          fail(`presentation.entrances.${layoutId}.${table}.${choiceId} 必须是 [x, y] 两个数字`);
        }
      }
    }
  }
}

function checkTableRows(rows, rel) {
  if (!Array.isArray(rows)) return; // 顶层数组类型由后续引用校验报错
  rows.forEach((row, i) => schemaCheck(`${rel}[${i}]`, row, 'tables.schema.json'));
}
checkTableRows(characters, files.characters);
checkTableRows(skills, files.skills);
checkTableRows(items, files.items);
checkTableRows(locations, files.locations);

// NPC 系统三张可选表：统一走 npc-tables.schema.json。
const npcTableRows = [
  [careers, files.careers, '职业表'],
  [skillCards, files.skillCards, '技能卡表'],
  [memoryTypes, files.memoryTypes, '记忆类型表'],
];
for (const [rows, rel, label] of npcTableRows) {
  if (!rel) continue;
  if (!Array.isArray(rows)) {
    issues.push(`${label} ${rel} 顶层必须是数组`);
    continue;
  }
  rows.forEach((row, i) => schemaCheck(`${rel}[${i}]`, row, 'npc-tables.schema.json'));
}
// 职业只决定身份与权限：权限 id 全局唯一，技能卡的 permission 只能引用这里的 id。
const careerIds = new Set(careers.map((c) => c.id));
const permissionIds = new Set();
const permissionNames = new Map();
for (const c of careers) {
  for (const perm of c.permissions || []) {
    const id = typeof perm === 'string' ? perm : perm && perm.id;
    if (!id) continue;
    const name = typeof perm === 'string' ? perm : perm.name || perm.id;
    // 同一权限可被多个职业授予（如「调度」官阶与山匪都有），但名字必须一致。
    if (permissionNames.has(id) && permissionNames.get(id) !== name) {
      issues.push(`权限 ${id} 在不同职业里名字不一致：${permissionNames.get(id)} / ${name}`);
    }
    permissionNames.set(id, name);
    permissionIds.add(id);
  }
}

// ---------- 场景背景图：检查三端规格是否就位 ----------
// 三端规格由 tools/prepare-web-backgrounds.py 直接写进 web/assets/backgrounds/<id>/，
// 这里只核对存在性，不再从内容包复制（内容包只留整幅 background.png 作源图）。
const VARIANTS = ['desktop.png', 'tablet.png', 'phone.png'];
const backgroundFiles = [];
for (const loc of locations) {
  if (!loc.backgroundImage) continue;
  const src = path.join(packDir, 'backgrounds', loc.backgroundImage, 'background.png');
  if (!exists(src)) {
    console.warn(`[build-web-content] 背景图不存在（将回退 SVG）：${src}`);
    continue;
  }
  backgroundFiles.push({ id: loc.backgroundImage, src });
}

const bgWebRoot = path.join(webDir, 'assets', 'backgrounds');
fs.mkdirSync(bgWebRoot, { recursive: true });

let prepared = 0;
for (const bg of backgroundFiles) {
  const dstDir = path.join(bgWebRoot, bg.id);
  const missing = VARIANTS.filter((name) => !exists(path.join(dstDir, name)));
  if (missing.length) {
    console.warn(`[build-web-content] ${bg.id}: 缺 ${missing.join('/')}，先运行 python tools/prepare-web-backgrounds.py`);
    continue;
  }
  prepared++;
}

console.log(`[build-web-content] 背景图 ${backgroundFiles.length} 张（三端规格齐全 ${prepared} 张）-> web/assets/backgrounds/`);

// ---------- 压缩版：PNG 源图保留，另出一份 WebP 给网页用 ----------
// 页面冷启动原本要下 30 MiB 图片；WebP 之后同一套画面约 1/10 体积。
// 缺 Pillow 的机器不阻断构建，整体退回 PNG（manifest.assets.imageFormat 决定运行时取哪种）。
let compressed = { ok: false, reason: '' };
try {
  const { spawnSync } = await import('node:child_process');
  const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const res = spawnSync(py, [path.join(root, 'tools', 'compress-web-assets.py')], { encoding: 'utf8' });
  if (res.status === 0) {
    compressed = { ok: true, reason: '' };
    for (const line of String(res.stdout || '').split('\n')) if (line.trim()) console.log(line.replace(/^\s*/, '  '));
  } else {
    compressed = { ok: false, reason: (res.stderr || res.stdout || '').trim().split('\n').pop() || '压缩脚本失败' };
  }
} catch (err) {
  compressed = { ok: false, reason: (err && err.message) || '无法调用 python' };
}
if (!compressed.ok) {
  console.warn(`[build-web-content] 跳过 WebP 压缩（${compressed.reason}）：网页将直接使用 PNG 源图`);
}

/** 每个背景目录都有三档 WebP、每张立绘都有 WebP，才对全站启用 WebP。 */
function detectImageFormat() {
  if (!compressed.ok) return 'png';
  for (const bg of backgroundFiles) {
    for (const name of VARIANTS) {
      if (!exists(path.join(bgWebRoot, bg.id, name.replace(/\.png$/, '.webp')))) return 'png';
    }
  }
  for (const p of portraitFiles) {
    if (!exists(path.join(webDir, 'assets', p.rel.replace(/\.png$/i, '.webp')))) return 'png';
  }
  return 'webp';
}

const storyFiles = Array.isArray(files.story) ? files.story : [files.story];
// ---------- 大地图数据（可选）：content/sanguo/worldmap.json ----------
// 由 tools/gen-worldmap.mjs 从设计原型归并生成；缺失时网页只有序章，不报错。
let worldmap = null;
const worldmapPath = path.join(packDir, 'worldmap.json');
if (exists(worldmapPath)) {
  worldmap = readJson(worldmapPath);
  if (worldmap.kind !== 'worldmap') fail('worldmap.json 的 kind 必须是 "worldmap"');
  if (!Array.isArray(worldmap.nodes) || !worldmap.nodes.length) fail('worldmap.json 缺少 nodes');
  if (!Array.isArray(worldmap.roads)) fail('worldmap.json 缺少 roads');

  const mapIds = new Set();
  for (const n of worldmap.nodes) {
    if (!n.id || typeof n.id !== 'string') issues.push('大地图据点缺少 id');
    else if (mapIds.has(n.id)) issues.push(`大地图据点 id 重复：${n.id}`);
    else mapIds.add(n.id);
    if (!n.name) issues.push(`大地图据点 ${n.id} 缺少 name`);
    if (!['city', 'manor', 'fort', 'site'].includes(n.type)) {
      issues.push(`大地图据点 ${n.id} 的类型非法：${n.type}`);
    }
    if (typeof n.lon !== 'number' || typeof n.lat !== 'number') {
      issues.push(`大地图据点 ${n.id} 缺少经纬度`);
    }
    // 经纬度必须落在原型的投影范围内，否则会画出图外
    if (n.lon < 100 || n.lon > 126 || n.lat < 26 || n.lat > 44) {
      issues.push(`大地图据点 ${n.id} 的经纬度超出范围：${n.lon},${n.lat}`);
    }
  }
  for (const r of worldmap.roads) {
    if (!mapIds.has(r.a) || !mapIds.has(r.b)) {
      issues.push(`大地图道路指向不存在的据点：${r.a} -> ${r.b}`);
    }
    if (!['road', 'trail', 'water', 'plank'].includes(r.road)) {
      issues.push(`大地图道路 ${r.a}-${r.b} 的路况非法：${r.road}`);
    }
    if (!(typeof r.li === 'number' && r.li > 0)) {
      issues.push(`大地图道路 ${r.a}-${r.b} 的里程非法：${r.li}`);
    }
  }
  // 胜负条件里的城必须真的存在且是城
  const vic = worldmap.victory;
  if (vic && Array.isArray(vic.cities)) {
    for (const id of vic.cities) {
      const n = worldmap.nodes.find((x) => x.id === id);
      if (!n) issues.push(`胜负条件指向不存在的据点：${id}`);
      else if (n.type !== 'city') issues.push(`胜负条件里的 ${id} 不是城`);
    }
  }
}

const story = [];
for (const rel of storyFiles) {
  const nodes = loadList(rel);
  if (!Array.isArray(nodes)) fail(`${rel} 顶层必须是数组`);
  nodes.forEach((n, i) => {
    n.__source = rel;
    schemaCheck(`${rel}[${i}]`, n, 'story-node.schema.json');
    story.push(n);
  });
}

// ---------- 基本完整性检查（不替代 SDK 的完整校验，但拦得住会让网页白屏的低级错误） ----------

const legacyThoughtTags = [];
const nodeIds = new Set();
for (const n of story) {
  if (!n.id) issues.push(`剧情节点缺少 id（来自 ${n.__source}）`);
  else if (nodeIds.has(n.id)) issues.push(`剧情节点 id 重复：${n.id}`);
  else nodeIds.add(n.id);
}
// 显式检查入口节点：可达性 BFS 从 startNode 开始，节点不存在时会静默跳过。
if (!manifest.startNode || typeof manifest.startNode !== 'string') {
  issues.push('manifest.startNode 缺失或不是字符串');
} else if (!nodeIds.has(manifest.startNode)) {
  issues.push(`manifest.startNode 指向不存在的节点 "${manifest.startNode}"`);
}

const charIds = new Set(characters.map((c) => c.id));
const skillIds = new Set(skills.map((s) => s.id));
const itemIds = new Set(items.map((i) => i.id));
const locationIds = new Set(locations.map((l) => l.id));
const charById = new Map(characters.map((c) => [c.id, c]));
const itemById = new Map(items.map((i) => [i.id, i]));

// ---------- 技能卡：引用、发放与使用的闭环 ----------
// 口径：技能卡是"具体本事"，拥有即永久；发放点与使用点都要在内容里真实存在，
// 否则卡只是面板上的一行字（违反"只展示已实际生效的效果"）。
const variableIds = new Set((manifest.variables || []).map((v) => v.id));
const cardIds = new Set(skillCards.map((c) => c.id));
const cardById = new Map(skillCards.map((c) => [c.id, c]));
const cardGrants = new Map(); // id -> [{ node, where }]
const cardUses = new Map(); // id -> [{ node, where, location }]
const CARD_EFFECT_OPS = new Set(['setVar', 'addVar', 'setFlag', 'addSkillExp', 'addItem', 'removeItem', 'addRelation', 'notify', 'journal', 'addTag', 'removeTag']);
for (const card of skillCards) {
  const where = `技能卡 ${card.id}`;
  if (card.scene) {
    for (const loc of card.scene) if (!locationIds.has(loc)) issues.push(`${where} 的 scene 引用了不存在地点 ${loc}`);
  }
  for (const perm of (Array.isArray(card.permission) ? card.permission : card.permission ? [card.permission] : [])) {
    if (!permissionIds.has(perm)) issues.push(`${where} 的 permission "${perm}" 不是任何职业授予的权限`);
  }
  if (card.resource && card.resource.item && !itemIds.has(card.resource.item)) {
    issues.push(`${where} 的 resource.item 引用了不存在物品 ${card.resource.item}`);
  }
  if (!Array.isArray(card.effects) || !card.effects.length) {
    issues.push(`${where} 没有任何生效效果（卡面不许只写说明）`);
    continue;
  }
  for (const fx of card.effects) {
    if (!fx || !fx.op) { issues.push(`${where} 的效果缺少 op`); continue; }
    if (fx.op === 'addSkillCard' || fx.op === 'useCard') {
      issues.push(`${where} 的效果里禁止嵌套 ${fx.op}（会套娃）`);
      continue;
    }
    if (!CARD_EFFECT_OPS.has(fx.op)) { issues.push(`${where} 的效果 op "${fx.op}" 不在技能卡允许的效果里`); continue; }
    if (fx.op === 'addVar' && !variableIds.has(fx.name)) issues.push(`${where} 的 addVar 引用了不存在变量 ${fx.name}`);
    if (fx.op === 'setVar' && !variableIds.has(fx.name)) issues.push(`${where} 的 setVar 引用了不存在变量 ${fx.name}`);
    if ((fx.op === 'addItem' || fx.op === 'removeItem') && !itemIds.has(fx.item)) issues.push(`${where} 的 ${fx.op} 引用了不存在物品 ${fx.item}`);
    if (fx.op === 'addSkillExp' && !skillIds.has(fx.skill)) issues.push(`${where} 的 addSkillExp 引用了不存在技能 ${fx.skill}`);
    if (fx.op === 'addRelation' && !charIds.has(fx.char)) issues.push(`${where} 的 addRelation 引用了不存在角色 ${fx.char}`);
  }
}

for (const n of story) {
  const where = `节点 ${n.id}`;
  const groups = [['onEnter', n.onEnter || []], ...(n.choices || []).map((c) => [`choices.${c.id}`, c.effects || []]), ...(n.branches || []).map((b) => ['branches', b.effects || []])];
  if (n.challenge) groups.push(['challenge.success', n.challenge.success?.effects || []], ['challenge.failure', n.challenge.failure?.effects || []]);
  for (const [label, effects] of groups) {
    const seen = new Set();
    for (const fx of effects) {
      if (!fx) continue;
      if (fx.op === 'addSkillCard') {
        if (!cardIds.has(fx.id)) { issues.push(`${where} 的 addSkillCard 引用了不存在技能卡 ${fx.id}`); continue; }
        if (seen.has(fx.id)) issues.push(`${where}.${label} 重复发放同一张技能卡 ${fx.id}（同一处只发一次就够）`);
        seen.add(fx.id);
        if (!cardGrants.has(fx.id)) cardGrants.set(fx.id, []);
        cardGrants.get(fx.id).push({ node: n.id, where: `${where}.${label}` });
      }
      if (fx.op === 'useCard') {
        if (!cardIds.has(fx.id)) { issues.push(`${where} 的 useCard 引用了不存在技能卡 ${fx.id}`); continue; }
        if (!cardUses.has(fx.id)) cardUses.set(fx.id, []);
        cardUses.get(fx.id).push({ node: n.id, where: `${where}.${label}`, location: fx.location || n.location || '' });
      }
    }
  }
}

for (const card of skillCards) {
  const grants = cardGrants.get(card.id) || [];
  const uses = cardUses.get(card.id) || [];
  if (!grants.length) issues.push(`技能卡 ${card.id} 没有任何发放点（addSkillCard）——玩家永远拿不到`);
  if (!uses.length) issues.push(`技能卡 ${card.id} 没有任何使用点（useCard）——卡面效果永远不会生效`);
  for (const use of uses) {
    const scenes = card.scene || [];
    if (scenes.length && use.location && !scenes.includes(use.location)) {
      warn(`技能卡 ${card.id} 在节点 ${use.node} 使用，但该地 ${use.location} 不在 scene 里，会被判为用不出`);
    }
  }
}

// 警告收集（不阻断打包）
const warnings = [];
const warn = (msg) => warnings.push(msg);

// 内容包内被 setFlag（value !== false）置位过的 flag 集合，用于检测"永假 showIf"
const flagsEverSet = new Set();
for (const n of story) {
  const fx = [...(n.onEnter || [])];
  for (const c of n.choices || []) fx.push(...(c.effects || []));
  for (const b of n.branches || []) fx.push(...(b.effects || []));
  if (n.challenge) {
    fx.push(...(n.challenge.success?.effects || []), ...(n.challenge.failure?.effects || []));
  }
  for (const f of fx) if (f && f.op === 'setFlag' && f.value !== false) flagsEverSet.add(f.name);
}

/** 递归收集条件里引用的 flag（规格 §6）。 */
function collectFlags(cond, out) {
  if (!cond || typeof cond !== 'object') return;
  if (cond.all) cond.all.forEach((c) => collectFlags(c, out));
  if (cond.any) cond.any.forEach((c) => collectFlags(c, out));
  if (cond.not) collectFlags(cond.not, out);
  if (Object.prototype.hasOwnProperty.call(cond, 'flag')) out.push(cond.flag);
}

/** 校验一条在场人物项（地点常驻 / 剧情临时共用，规格 §2.0）。 */
function checkPresentEntry(entry, where) {
  if (!entry || typeof entry !== 'object') {
    issues.push(`${where} 的在场人物项不是对象`);
    return;
  }
  if (!entry.char || !charIds.has(entry.char)) {
    issues.push(`${where} 的在场人物 char "${entry.char}" 不存在于 characters.json`);
  } else if (entry.char === 'player') {
    issues.push(`${where} 的在场人物 char 不能是保留 id "player"`);
  } else if (entry.portrait) {
    const c = charById.get(entry.char);
    if (!(c && (c.portraits || []).some((p) => p.id === entry.portrait))) {
      issues.push(`${where} 的人物 ${entry.char} 指定了不存在的立绘变体 ${entry.portrait}`);
    }
  }
  if (entry.talkNode && !nodeIds.has(entry.talkNode)) {
    issues.push(`${where} 的人物 ${entry.char} talkNode 指向不存在的节点 ${entry.talkNode}`);
  }
  if (entry.gifts) {
    if (!Array.isArray(entry.gifts)) issues.push(`${where} 的人物 ${entry.char} gifts 必须是数组`);
    else for (const g of entry.gifts) {
      if (!g || !g.item || !itemIds.has(g.item)) issues.push(`${where} 的人物 ${entry.char} gifts 引用了不存在物品 ${JSON.stringify(g && g.item)}`);
      if (g && g.showIf) checkCondRefs(g.showIf, `${where}/${entry.char}.gifts`);
    }
  }
  if (entry.showIf) {
    checkCondRefs(entry.showIf, `${where}/${entry.char}.showIf`);
    const flags = [];
    collectFlags(entry.showIf, flags);
    for (const f of flags) {
      if (!flagsEverSet.has(f)) warn(`${where} 的人物 ${entry.char} showIf 引用了内容包内从不置位的 flag "${f}"，该人物可能永不出现`);
    }
  }
}

/** 复用现有条件引用校验（item/skill/rel），扩展到 showIf/enabledIf 之外的在场项。 */
function checkCondRefs(cond, where) {
  for (const ref of collectRefs(cond)) {
    if (ref.kind === 'item' && !itemIds.has(ref.id)) issues.push(`${where} 引用了不存在物品 ${ref.id}`);
    if (ref.kind === 'skill' && !skillIds.has(ref.id)) issues.push(`${where} 引用了不存在技能 ${ref.id}`);
    if (ref.kind === 'rel' && !charIds.has(ref.id)) issues.push(`${where} 引用了不存在角色 ${ref.id}`);
  }
}

// ---------- 正文节奏：一屏只讲一件事 ----------
// 玩家在测试里撞到的“大长篇字段”：一个卡片里塞满整段场景描写，读起来像小说，
// 不像对话。运行时只按节点换卡，所以这里在构建时把长度卡死：
// 单段 ≤ 48 字（手机上两三行），整节点 ≤ 100 字（一屏读完）。
// 工资是改内容：断成短句、拆段、或把场景拆成多个节点。
const TEXT_PARAGRAPH_MAX = 48;
const TEXT_TOTAL_MAX = 100;

/** 把制作标记从正文里剥掉，只算玩家真正看得到的字（口径同 web/js/effects.js）。 */
function displayTextOf(text) {
  let s = String(text == null ? '' : text);
  s = s.replace(/【\s*(?:音效|画面|场景转场|动作提示)\s*[:：]\s*[^】]*】/g, '');
  s = s.replace(/【\s*(?:剧情判定|道具触发|状态变化|获得|失去|战斗判定|提示)\s*[:：]\s*([^】]*)】/g, (m, body) => String(body || '').trim());
  s = s
    .split('\n')
    .map((line) => line.replace(/^\s*[（(]\s*(?:心里|内心|心中|心想|暗想|暗道|OS|os)\s*[)）]\s*/, ''))
    .join('\n');
  return s.replace(/\n{3,}/g, '\n\n').trim();
}

for (const n of story) {
  const where = `节点 ${n.id}`;
  if (n.next && !nodeIds.has(n.next)) issues.push(`${where} 的 next 指向不存在的节点 ${n.next}`);
  for (const b of n.branches || []) if (b.goto && !nodeIds.has(b.goto)) issues.push(`${where} 的 branches 指向不存在的节点 ${b.goto}`);
  for (const c of n.choices || []) {
    if (c.goto && !nodeIds.has(c.goto)) issues.push(`${where} 的选项 ${c.id} 指向不存在的节点 ${c.goto}`);
    if (c.showIf || c.enabledIf) {
      for (const cond of [c.showIf, c.enabledIf]) {
        for (const ref of collectRefs(cond)) {
          if (ref.kind === 'item' && !itemIds.has(ref.id)) issues.push(`${where} 的条件引用了不存在物品 ${ref.id}`);
          if (ref.kind === 'skill' && !skillIds.has(ref.id)) issues.push(`${where} 的条件引用了不存在技能 ${ref.id}`);
          if (ref.kind === 'rel' && !charIds.has(ref.id)) issues.push(`${where} 的条件引用了不存在角色 ${ref.id}`);
        }
      }
    }
  }
  if (n.challenge) {
    const ch = n.challenge;
    if (!Array.isArray(ch.options) || ch.options.length < 2) issues.push(`${where} 的挑战选项少于 2 个`);
    if (typeof ch.answer !== 'number' || ch.answer < 0 || ch.answer >= (ch.options || []).length) issues.push(`${where} 的挑战答案下标越界`);
    if (!ch.success || !ch.success.goto) issues.push(`${where} 的挑战缺少 success.goto`);
    if (!ch.failure || !ch.failure.goto) issues.push(`${where} 的挑战缺少 failure.goto`);
    if (ch.success && ch.success.goto && !nodeIds.has(ch.success.goto)) issues.push(`${where} 的挑战 success 指向不存在的节点 ${ch.success.goto}`);
    if (ch.failure && ch.failure.goto && !nodeIds.has(ch.failure.goto)) issues.push(`${where} 的挑战 failure 指向不存在的节点 ${ch.failure.goto}`);
  }
  if (n.speaker && n.speaker !== 'player' && !charIds.has(n.speaker)) issues.push(`${where} 的说话人 ${n.speaker} 不在 characters.json 中`);
  if (n.voice != null && n.voice !== 'thought') issues.push(`${where} 的 voice 只能缺省或 "thought"，当前是 ${JSON.stringify(n.voice)}`);
  if (n.voice === 'thought' && n.portrait) issues.push(`${where} 标了 voice: "thought" 又指定 portrait：内心独白卡不显示立绘`);
  if (n.voice !== 'thought' && /(^|\n)\s*[（(]\s*(心里|内心|心中|心想|暗想|暗道|OS|os)\s*[)）]/.test(n.text || '')) {
    legacyThoughtTags.push(where);
  }
  if (n.location && !locationIds.has(n.location)) issues.push(`${where} 的地点 ${n.location} 不在 locations.json 中`);

  // ---- 正文节奏：防止一屏“大长篇”出戏（规格 §5.1）----
  const shownText = displayTextOf(n.text);
  const shownParas = shownText.split('\n').map((s) => s.trim()).filter(Boolean);
  const shownTotal = shownText.replace(/\s/g, '').length;
  const longestPara = shownParas.reduce((max, p) => Math.max(max, p.replace(/\s/g, '').length), 0);
  if (longestPara > TEXT_PARAGRAPH_MAX) {
    issues.push(`${where} 正文有一段 ${longestPara} 字（上限 ${TEXT_PARAGRAPH_MAX}）：断成短句、拆段或拆节点，别让玩家对着一堵字墙`);
  }
  if (shownTotal > TEXT_TOTAL_MAX) {
    issues.push(`${where} 正文共 ${shownTotal} 字（上限 ${TEXT_TOTAL_MAX}）：拆成多段短句或拆节点，一屏只讲一件事`);
  }
  if (n.portrait) {
    const c = characters.find((x) => x.id === n.speaker);
    if (!c) issues.push(`${where} 指定了立绘变体但说话人不是角色`);
    else if (!(c.portraits || []).some((p) => p.id === n.portrait)) issues.push(`${where} 的立绘变体 ${n.portrait} 不存在于角色 ${n.speaker}`);
  }

  // ---- 在场人物系统：剧情节点 present / visitEnd（规格 §5.4.2 / §5.4.5）----
  if (n.present != null) {
    if (typeof n.present !== 'object' || Array.isArray(n.present)) {
      issues.push(`${where} 的 present 必须是对象`);
    } else {
      const mode = n.present.mode || 'set';
      if (!['set', 'add', 'clear'].includes(mode)) issues.push(`${where} 的 present.mode 只能是 set/add/clear，当前 ${JSON.stringify(mode)}`);
      if (n.present.characters != null) {
        if (!Array.isArray(n.present.characters)) issues.push(`${where} 的 present.characters 必须是数组`);
        else {
          const seen = new Set();
          for (const entry of n.present.characters) {
            if (entry && entry.char) {
              if (seen.has(entry.char)) issues.push(`${where} 的 present.characters 中 char "${entry.char}" 重复（请用 mode:"add" 分两次声明）`);
              seen.add(entry.char);
            }
            checkPresentEntry(entry, `${where}.present`);
          }
        }
      }
      if (n.present.showIf) checkCondRefs(n.present.showIf, `${where}.present.showIf`);
    }
  }

  if (n.visitEnd === true) {
    const forbidden = ['next', 'choices', 'challenge', 'ending', 'present'].filter((k) => n[k] != null && (!Array.isArray(n[k]) || n[k].length));
    if (forbidden.length) issues.push(`${where} 是 visitEnd 终点，不得同时含 ${forbidden.join('/')}`);
    if (n.branches && n.branches.length) issues.push(`${where} 是 visitEnd 终点，不得同时含 branches`);
    if (!n.text || !String(n.text).trim()) issues.push(`${where} 是 visitEnd 终点，必须有 text`);
  }
}

function collectRefs(cond) {
  const out = [];
  const walk = (c) => {
    if (!c || typeof c !== 'object') return;
    if (c.all) c.all.forEach(walk);
    if (c.any) c.any.forEach(walk);
    if (c.not) walk(c.not);
    if (c.item) out.push({ kind: 'item', id: c.item });
    if (c.skill) out.push({ kind: 'skill', id: c.skill });
    if (c.rel) out.push({ kind: 'rel', id: c.rel });
    if (c.alive) out.push({ kind: 'alive', id: c.alive });
    if (c.dead) out.push({ kind: 'dead', id: c.dead });
    if (c.card) out.push({ kind: 'card', id: c.card });
    if (c.at) out.push({ kind: 'at', id: c.at });
    if (c.stage) out.push({ kind: 'stage', id: c.stage });
    if (c.event) out.push({ kind: 'event', id: c.event });
    if (c.noEvent) out.push({ kind: 'event', id: c.noEvent });
  };
  walk(cond);
  return out;
}

// ---------- 在场人物：地点常驻 / 角色礼物 / 访谈链可达性 ----------

// 可"用钱反复购买或反复获得"的物品 id —— 用于警告刷好感的主导策略（规格 §5.4.8）。
// 内容作者可用 manifest.shopItems 显式声明；这里也把 kind=consumable 视为可反复获得。
const shopItemIds = new Set(manifest.shopItems || []);
// 自动识别：某效果组里同时出现"减钱财"与"addItem 该物品" = 可用钱反复购买
for (const n of story) {
  const groups = [
    ...(n.onEnter || []).map((fx) => [fx]),
    ...(n.choices || []).map((c) => c.effects || []),
    ...(n.branches || []).map((b) => b.effects || []),
  ];
  if (n.challenge) groups.push(n.challenge.success?.effects || [], n.challenge.failure?.effects || []);
  // 更宽松：把节点内所有效果合并也检查一次（购买常在 choices.effects 内）
  groups.push((n.onEnter || []).concat(...(n.choices || []).map((c) => c.effects || [])));
  for (const g of groups) {
    const spendsGold = g.some((f) => f && f.op === 'addVar' && f.name === 'gold' && Number(f.amount) < 0);
    if (!spendsGold) continue;
    for (const f of g) if (f && f.op === 'addItem') shopItemIds.add(f.item);
  }
}
const shopishGiftWarned = new Set();

function checkGiftConfig(gifts, where) {
  for (const g of gifts || []) {
    if (!g || !g.item || !itemIds.has(g.item)) {
      issues.push(`${where} 的礼物引用了不存在物品 ${JSON.stringify(g && g.item)}`);
      continue;
    }
    if (g.showIf) checkCondRefs(g.showIf, `${where}/${g.item}.showIf`);
    if (shopItemIds.has(g.item) && g.once !== true && !shopishGiftWarned.has(`${where}/${g.item}`)) {
      shopishGiftWarned.add(`${where}/${g.item}`);
      warn(`${where} 将可反复获得的物品 "${g.item}" 设为可重复礼物且未设 once:true，可能形成刷好感的主导策略`);
    }
  }
}

// 地点常驻人物（规格 §5.4.1 / §5.4.7）
for (const loc of locations) {
  const entries = loc.presentCharacters || [];
  if (!Array.isArray(entries)) {
    issues.push(`地点 ${loc.id} 的 presentCharacters 必须是数组`);
    continue;
  }
  for (const entry of entries) {
    checkPresentEntry(entry, `地点 ${loc.id}.presentCharacters`);
    // 警告7：既无 talkNode 又无可用礼物 → 只能查看详情
    if (entry && entry.char && entry.char !== 'player') {
      const merged = giftsForBuild(charById.get(entry.char), entry);
      if (!entry.talkNode && !merged.length) warn(`${loc.id} 的在场人物 ${entry.char} 既无 talkNode 又无可用礼物，只能查看详情`);
    }
  }
}

// 角色礼物偏好（规格 §5.4.3）
for (const c of characters) {
  if (c.gifts != null && !Array.isArray(c.gifts)) issues.push(`角色 ${c.id} 的 gifts 必须是数组`);
  else checkGiftConfig(c.gifts, `角色 ${c.id}.gifts`);
}

function giftsForBuild(char, entry) {
  const map = new Map();
  for (const g of (char && char.gifts) || []) if (g && g.item) map.set(g.item, g);
  for (const g of (entry && entry.gifts) || []) if (g && g.item) map.set(g.item, g);
  return [...map.values()];
}

// 所有被 talkNode 引用的节点 id（可达性根 + 警告6）
const talkRoots = new Set();
for (const loc of locations) {
  for (const e of loc.presentCharacters || []) if (e && e.talkNode) talkRoots.add(e.talkNode);
}
for (const n of story) {
  const present = n.present;
  if (present && present.characters) {
    for (const e of present.characters) if (e && e.talkNode) talkRoots.add(e.talkNode);
  }
}

// 错误4：每条 talkNode 链必须能走到某个 visitEnd（沿 next/choices/branches 有向可达）
function reachesVisitEnd(startId, visiting) {
  let node = nodeById.get(startId);
  if (!node) return false;
  if (node.visitEnd) return true;
  visiting = visiting || new Set();
  if (visiting.has(startId)) return false; // 环：视为不可达终点
  visiting.add(startId);
  const outs = [];
  if (node.next) outs.push(node.next);
  for (const c of node.choices || []) if (c.goto) outs.push(c.goto);
  for (const b of node.branches || []) if (b.goto) outs.push(b.goto);
  if (node.fallback) outs.push(node.fallback);
  for (const o of outs) if (reachesVisitEnd(o, visiting)) return true;
  visiting.delete(startId);
  return false;
}
const nodeById = new Map(story.map((n) => [n.id, n]));

// ---------- 世界状态准入：角色引用 / 跨入口条件 / 兜底出口 ----------
// 玩家看到的每个入口（节点播放、选项、拜访）都要在运行时过一次准入。
// 这里在构建期把“引用写错”“有条件没出口”“生死线对不上”提前打回，别等玩家卡死。
const stageOrder = Array.isArray(manifest.stages) ? manifest.stages : [];
const stageIds = new Set(stageOrder);

// 匿名/实名共用一个人：canonical 必须指向存在的角色，且不能绕成环。
for (const c of characters) {
  if (!c.canonical) continue;
  if (c.canonical === c.id) issues.push(`角色 ${c.id} 的 canonical 不能指向自己`);
  if (!charIds.has(c.canonical)) issues.push(`角色 ${c.id} 的 canonical "${c.canonical}" 不在 characters.json 中`);
  const seen = new Set([c.id]);
  let cur = charById.get(c.canonical);
  while (cur && cur.canonical) {
    if (seen.has(cur.id)) {
      issues.push(`角色 ${c.id} 的 canonical 链出现环（经 ${cur.id}）`);
      break;
    }
    seen.add(cur.id);
    cur = charById.get(cur.canonical);
  }
}

/** 条件里的世界状态引用：角色、阶段、地点、事件 id。 */
function checkWorldCond(cond, where) {
  const walk = (c, at) => {
    if (!c || typeof c !== 'object') return;
    if (Array.isArray(c.all)) c.all.forEach((x, i) => walk(x, `${at}.all[${i}]`));
    if (Array.isArray(c.any)) c.any.forEach((x, i) => walk(x, `${at}.any[${i}]`));
    if (c.not) walk(c.not, `${at}.not`);
    for (const key of ['alive', 'dead']) {
      if (Object.prototype.hasOwnProperty.call(c, key) && !charIds.has(c[key])) {
        issues.push(`${where} 的 ${at}.${key} 引用了不存在角色 "${c[key]}"`);
      }
    }
    if (Object.prototype.hasOwnProperty.call(c, 'at') && !locationIds.has(c.at)) {
      issues.push(`${where} 的 ${at}.at 引用了不存在地点 "${c.at}"`);
    }
    if (Object.prototype.hasOwnProperty.call(c, 'stage') && stageOrder.length && !stageIds.has(c.stage)) {
      issues.push(`${where} 的 ${at}.stage "${c.stage}" 不在 manifest.stages 中`);
    }
    for (const key of ['event', 'noEvent']) {
      if (Object.prototype.hasOwnProperty.call(c, key) && !String(c[key] || '').trim()) {
        issues.push(`${where} 的 ${at}.${key} 不能为空`);
      }
    }
  };
  walk(cond, where);
}

/** 条件里是否点名了某角色的生死（分流闭环用）。 */
function condMentionsLife(cond, charId) {
  let hit = null;
  const walk = (c) => {
    if (!c || typeof c !== 'object' || hit) return;
    if (Array.isArray(c.all)) c.all.forEach(walk);
    if (Array.isArray(c.any)) c.any.forEach(walk);
    if (c.not) walk(c.not);
    if (c.alive === charId) hit = 'alive';
    else if (c.dead === charId) hit = 'dead';
  };
  walk(cond);
  return hit;
}

const nodeOuts = (n) => {
  const out = [];
  if (n.next) out.push(n.next);
  for (const c of n.choices || []) if (c.goto) out.push(c.goto);
  for (const b of n.branches || []) if (b.goto) out.push(b.goto);
  if (n.fallback) out.push(n.fallback);
  if (n.challenge) {
    if (n.challenge.success?.goto) out.push(n.challenge.success.goto);
    if (n.challenge.failure?.goto) out.push(n.challenge.failure.goto);
  }
  return out;
};

/** 从 nodeId 出发，有限步内能否走到“点名该角色死亡”的节点。 */
function reachesDeadGate(startId, charId, limit = 8) {
  let frontier = [startId];
  const seen = new Set();
  for (let depth = 0; depth < limit && frontier.length; depth++) {
    const next = [];
    for (const id of frontier) {
      if (seen.has(id)) continue;
      seen.add(id);
      const n = nodeById.get(id);
      if (!n) continue;
      if (condMentionsLife(n.requires, charId) === 'dead') return true;
      next.push(...nodeOuts(n));
    }
    frontier = next;
  }
  return false;
}

for (const n of story) {
  const where = `节点 ${n.id}`;

  // 新增字段的引用校验
  for (const c of n.cast || []) {
    if (!charIds.has(c)) issues.push(`${where} 的 cast 引用了不存在角色 "${c}"`);
  }
  if (n.stage && stageOrder.length && !stageIds.has(n.stage)) issues.push(`${where} 的 stage "${n.stage}" 不在 manifest.stages 中`);
  if (n.at && !locationIds.has(n.at)) issues.push(`${where} 的 at 引用了不存在地点 "${n.at}"`);
  if (n.fallback) {
    if (n.fallback === n.id) issues.push(`${where} 的 fallback 指向自己（会死循环）`);
    else if (!nodeIds.has(n.fallback)) issues.push(`${where} 的 fallback 指向不存在的节点 ${n.fallback}`);
  }
  if (n.requires) checkWorldCond(n.requires, `${where}.requires`);

  // 有 cast 就必须声明这个人在不在场：死亡后不该把他再拉进现场
  if ((n.cast || []).length) {
    const guarded = (n.cast || []).every((c) => condMentionsLife(n.requires, c));
    if (!guarded) issues.push(`${where} 声明了 cast（${n.cast.join('、')}），但 requires 没有点名这些角色的生死；死后可能被拉进现场`);
  }

  // 有条件就一定要有出口：被拦下后不能把玩家卡在这里
  const gated = condMentionsLife(n.requires);
  if (gated && !n.fallback && !n.ending && !n.visitEnd) {
    issues.push(`${where} 用 requires 做了${gated === 'alive' ? '存活' : '死亡'}分流，但没有 fallback 兜底出口`);
  }
  // 存活线要有对应的死亡线：否则“死了以后没得走”
  for (const c of n.cast || []) {
    if (condMentionsLife(n.requires, c) === 'alive' && n.fallback && !reachesDeadGate(n.fallback, c)) {
      issues.push(`${where} 的存活线兜底 ${n.fallback} 在 ${c} 死亡时走不到任何死亡线节点`);
    }
    if (condMentionsLife(n.requires, c) === 'dead' && n.fallback && !reachesDeadGate(n.fallback, c)) {
      // 死亡线的兜底通常是“活着的人走的线”，这里不强制，只提示
      warn(`${where} 的死亡线兜底 ${n.fallback} 在 ${c} 存活时不一定走得通，请确认`);
    }
  }

  // 兜底成环：只有互补的“活/死”两条线允许互相兜底
  if (n.fallback) {
    const other = nodeById.get(n.fallback);
    if (other && other.fallback === n.id) {
      const a = condMentionsLife(n.requires);
      const b = condMentionsLife(other.requires);
      if (!(a && b && a !== b)) issues.push(`${where} 与 ${other.id} 互为兜底，但不是互补的存活/死亡线（会死循环）`);
    }
  }

  // 效果里的角色引用
  const effects = [...(n.onEnter || [])];
  for (const c of n.choices || []) effects.push(...(c.effects || []));
  if (n.challenge) effects.push(...(n.challenge.success?.effects || []), ...(n.challenge.failure?.effects || []));
  for (const fx of effects) {
    if (!fx) continue;
    if ((fx.op === 'markDead' || fx.op === 'markAlive') && !charIds.has(fx.char)) {
      issues.push(`${where} 的 ${fx.op} 引用了不存在角色 "${fx.char}"`);
    }
    if (fx.op === 'markDead' && condMentionsLife(n.requires, fx.char) === 'alive') {
      issues.push(`${where} 一边要求 ${fx.char} 活着，一边又把他写死`);
    }
    if (fx.op === 'markAlive' && condMentionsLife(n.requires, fx.char) === 'dead') {
      issues.push(`${where} 一边要求 ${fx.char} 已死，一边又登记他活着`);
    }
    if (fx.op === 'recordEvent' && !String(fx.id || '').trim()) issues.push(`${where} 的 recordEvent 缺少事件 id`);
  }

  // 选项的准入引用
  for (const c of n.choices || []) {
    if (c.requires) checkWorldCond(c.requires, `${where}.choices.${c.id}.requires`);
    for (const id of c.cast || []) if (!charIds.has(id)) issues.push(`${where} 的选项 ${c.id} cast 引用了不存在角色 "${id}"`);
  }
}

for (const rootId of talkRoots) {
  if (!reachesVisitEnd(rootId, new Set())) issues.push(`聊天入口 ${rootId} 的对话链无法到达任何 visitEnd 终点（玩家进聊天后回不来）`);
}

// ---------- 立绘 ----------

// 立绘按原相对路径由 tools/prepare-web-portraits.py 抠底后写入 web/assets，
// 这里只做存在性检查，不复制原图，避免覆盖已抠成透明底的网页素材。
const portraitFiles = [];
for (const c of characters) {
  for (const p of c.portraits || []) {
    if (!p.image) continue;
    const src = path.join(packDir, p.image);
    if (!exists(src)) issues.push(`角色 ${c.id} 的立绘文件不存在：${p.image}`);
    else portraitFiles.push({ rel: p.image, src });
  }
}

// 警告6：从 startNode 不可达的节点；被 talkNode 引用的节点（含其链）视为可达根
const reachable = new Set();
const queue = [manifest.startNode];
while (queue.length) {
  const id = queue.shift();
  if (reachable.has(id)) continue;
  reachable.add(id);
  const n = nodeById.get(id);
  if (!n) continue;
  if (n.next) queue.push(n.next);
  for (const c of n.choices || []) if (c.goto) queue.push(c.goto);
  for (const b of n.branches || []) if (b.goto) queue.push(b.goto);
  if (n.fallback) queue.push(n.fallback);
  if (n.challenge) {
    if (n.challenge.success?.goto) queue.push(n.challenge.success.goto);
    if (n.challenge.failure?.goto) queue.push(n.challenge.failure.goto);
  }
}
// 拜访链上的全部节点（从各 talkRoot 沿 next/choices/branches 可达）整体豁免不可达警告。
const talkReachable = new Set();
const talkQueue = [...talkRoots];
while (talkQueue.length) {
  const id = talkQueue.shift();
  if (talkReachable.has(id)) continue;
  talkReachable.add(id);
  const n = nodeById.get(id);
  if (!n) continue;
  if (n.next) talkQueue.push(n.next);
  for (const c of n.choices || []) if (c.goto) talkQueue.push(c.goto);
  for (const b of n.branches || []) if (b.goto) talkQueue.push(b.goto);
  if (n.fallback) talkQueue.push(n.fallback);
}
for (const n of story) {
  if (!reachable.has(n.id) && !talkReachable.has(n.id)) warn(`节点 ${n.id} 从 startNode 不可达（且不在任何 talkNode 聊天链上）`);
}

if (issues.length) {
  console.error('[build-web-content] 内容校验未通过：');
  for (const it of issues) console.error(`  - ${it}`);
  process.exit(1);
}
if (warnings.length) {
  for (const w of warnings) console.warn(`[build-web-content] 警告：${w}`);
}

// ---------- 写数据 ----------

fs.mkdirSync(path.join(webDir, 'data'), { recursive: true });
// 运行时按这个开关决定取 .webp 还是 .png，避免每张图先失败一次再回退。
const imageFormat = detectImageFormat();
manifest.assets = { imageFormat };
console.log(`[build-web-content] 网页图片格式：${imageFormat}${imageFormat === 'webp' ? '（压缩版；PNG 源图保留在 web/assets 里）' : '（PNG 源图）'}`);
const pack = { manifest, characters, skills, items, locations, story };
if (careers.length) pack.careers = careers;
if (skillCards.length) pack.skillCards = skillCards;
if (memoryTypes.length) pack.memoryTypes = memoryTypes;
if (npcActions) pack.npcActions = npcActions;
if (presentation) pack.presentation = presentation;
if (worldmap) pack.worldmap = worldmap;
const banner = `/* 由 tools/build-web-content.mjs 自动生成，请勿手改。\n * 源目录：content/sanguo\n * 生成时间：${new Date().toISOString()}\n */\n`;
const out = `${banner}window.SG_CONTENT_PACKS = window.SG_CONTENT_PACKS || {};\nwindow.SG_CONTENT_PACKS.sanguo = ${JSON.stringify(pack, null, 2)};\n`;
fs.writeFileSync(path.join(webDir, 'data', 'sanguo.js'), out, 'utf8');

// 立绘由 prepare-web-portraits.py 处理，不再从内容包直接复制
const bytes = Buffer.byteLength(out, 'utf8');
console.log(`[build-web-content] 内容包 ${manifest.id} v${manifest.version}`);
console.log(`  剧情节点 ${story.length} 个，角色 ${characters.length} 个，技能 ${skills.length} 个，物品 ${items.length} 个，地点 ${locations.length} 个`);
if (npcActions && Array.isArray(npcActions.actions)) {
  console.log(`  通用关系动作 ${npcActions.actions.length} 个（人物菜单）`);
}
if (careers.length || skillCards.length || memoryTypes.length) {
  console.log(`  NPC 系统：职业 ${careers.length} 个，技能卡 ${skillCards.length} 张，记忆类型 ${memoryTypes.length} 种`);
}
if (worldmap) {
  const t = worldmap.nodes.reduce((m, n) => ((m[n.type] = (m[n.type] || 0) + 1), m), {});
  console.log(`  大地图 ${worldmap.nodes.length} 个据点（城 ${t.city || 0} / 庄 ${t.manor || 0} / 寨 ${t.fort || 0} / 名胜 ${t.site || 0}），道路 ${worldmap.roads.length} 条`);
}
console.log(`  立绘引用 ${portraitFiles.length} 张（透明底由 python tools/prepare-web-portraits.py 生成）`);
console.log(`  数据 -> web/data/sanguo.js（${(bytes / 1024).toFixed(1)} KB）`);
if (legacyThoughtTags.length) {
  console.warn(`  提示：${legacyThoughtTags.length} 个节点还在正文里写“（心里）”（${legacyThoughtTags.join('、')}），建议改成 voice: "thought"`);
}
