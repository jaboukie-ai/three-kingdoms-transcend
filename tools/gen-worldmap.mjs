#!/usr/bin/env node
/**
 * 从设计原型 资料/03-设计草稿/三国地图/index.html 提取据点与道路，
 * 按「城 / 庄 / 寨 / 名胜」四类归并，生成 content/sanguo/worldmap.json。
 *
 * 归并规则见 design/features/world-map/01-design-spec.md §2.1：
 *   城 city   -> 城 city      （州治、郡治）
 *   县 county -> 并入最近的城
 *   集坊 market -> 并入最近的城
 *   关隘 pass  -> 并入最近的城
 *   府邸 clan -> 庄 manor
 *   寨 fort   -> 寨 fort
 *   名胜 site -> 名胜 site
 *
 * 里程 li = round(球面公里 × 2)（汉制 1 里 ≈ 0.42 km，取整为便于读）。
 * 时辰消耗由运行时按 li / 里每时辰 计算，不写死。
 *
 * 用法：node tools/gen-worldmap.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PROTO = path.join(root, '资料', '03-设计草稿', '三国地图', 'index.html');
const OUT = path.join(root, 'content', 'sanguo', 'worldmap.json');

const CHECK_ONLY = process.argv.includes('--check');

if (!fs.existsSync(PROTO)) {
  console.error(`找不到原型：${PROTO}`);
  process.exit(1);
}

const html = fs.readFileSync(PROTO, 'utf8');

function sliceArray(name) {
  const start = html.indexOf(`const ${name} = [`);
  if (start < 0) throw new Error(`原型里找不到 const ${name}`);
  let i = html.indexOf('[', start);
  let depth = 0;
  let inStr = null;
  for (let p = i; p < html.length; p++) {
    const ch = html[p];
    if (inStr) {
      if (ch === '\\') { p++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    // 跳过注释
    if (ch === '/' && html[p + 1] === '/') { p = html.indexOf('\n', p); if (p < 0) break; continue; }
    if (ch === '/' && html[p + 1] === '*') { p = html.indexOf('*/', p); if (p < 0) break; p++; continue; }
    if (ch === '[') depth++;
    else if (ch === ']') { depth--; if (depth === 0) return html.slice(i, p + 1); }
  }
  throw new Error(`const ${name} 的数组没有闭合`);
}

function evalLiteral(src, label) {
  // 原型是纯数据字面量，用 Function 求值即可（不执行任何外部代码）。
  try {
    return new Function(`"use strict"; return ${src};`)();
  } catch (err) {
    throw new Error(`${label} 求值失败：${err.message}`);
  }
}

const SITES = evalLiteral(sliceArray('SITES'), 'SITES');
const ROADS = evalLiteral(sliceArray('ROADS'), 'ROADS');

// ---------- 几何 ----------
const R = 6371;
const rad = Math.PI / 180;
function kmBetween(a, b) {
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function liOf(km) {
  return Math.max(10, Math.round((km * 2) / 10) * 10);
}

// ---------- 四类归并 ----------
const KEEP = {
  city: 'city',
  clan: 'manor',
  manor: 'manor',
  fort: 'fort',
  site: 'site',
};

/**
 * 原型把部分「郡治 / 国治」标成了 county，但它们在本作规则里就是城。
 * 只有真正的属县才并入最近的城，郡治一律立点。
 */
const PROMOTE_TO_CITY = new Set([
  // 幽州五郡治（胜负条件需要幽州八城）
  'yuyang', 'shanggu', 'daijun', 'youbeiping', 'liaoxi',
  // 冀州郡国治（本次深做区，商队与物价要有据点承载）
  'changshan', 'zhongshan', 'hejian', 'julu', 'handan',
]);

/** 立点判定：city 与提升后的郡治立点为城，其余按 KEEP 处理。 */
function nodeTypeOf(s) {
  if (s.t === 'city') return 'city';
  if (PROMOTE_TO_CITY.has(s.id)) return 'city';
  return KEEP[s.t] || null;
}

const cities = SITES.filter((s) => nodeTypeOf(s) === 'city');
if (!cities.length) throw new Error('原型里没有城，无法归并县与集坊');

const byId = new Map(SITES.map((s) => [s.id, s]));

/** 县 / 集坊 / 关隘 落到最近的城；其他类型保持自身。 */
const resolved = new Map();
const mergedInto = new Map(); // 被并入的旧 id -> 城 id
for (const s of SITES) {
  if (nodeTypeOf(s)) {
    resolved.set(s.id, s.id);
    continue;
  }
  let best = null;
  let bestKm = Infinity;
  for (const c of cities) {
    const km = kmBetween(s, c);
    if (km < bestKm) { bestKm = km; best = c; }
  }
  resolved.set(s.id, best.id);
  mergedInto.set(s.id, best.id);
}

// ---------- 州的产出品（按史料与方物，不逐城考订） ----------
// 名称即界面显示的商品名，id 用英文短名。
const PROVINCE_GOODS = {
  幽州: [
    { item: 'horse', stock: 30, demand: 25 },
    { item: 'fur', stock: 45, demand: 20 },
    { item: 'grain', stock: 70, demand: 90 },
  ],
  冀州: [
    { item: 'grain', stock: 150, demand: 60 },
    { item: 'cloth', stock: 90, demand: 50 },
    { item: 'iron', stock: 40, demand: 45 },
  ],
  并州: [
    { item: 'horse', stock: 40, demand: 20 },
    { item: 'iron', stock: 50, demand: 30 },
    { item: 'grain', stock: 50, demand: 70 },
  ],
  青州: [
    { item: 'salt', stock: 120, demand: 40 },
    { item: 'cloth', stock: 110, demand: 45 },
    { item: 'grain', stock: 80, demand: 70 },
  ],
  兖州: [
    { item: 'grain', stock: 130, demand: 60 },
    { item: 'cloth', stock: 70, demand: 55 },
    { item: 'salt', stock: 60, demand: 50 },
  ],
  徐州: [
    { item: 'grain', stock: 120, demand: 55 },
    { item: 'cloth', stock: 85, demand: 50 },
    { item: 'salt', stock: 70, demand: 45 },
  ],
  豫州: [
    { item: 'grain', stock: 140, demand: 65 },
    { item: 'cloth', stock: 80, demand: 50 },
    { item: 'iron', stock: 45, demand: 40 },
  ],
  司隶: [
    { item: 'silk', stock: 60, demand: 80 },
    { item: 'grain', stock: 100, demand: 110 },
    { item: 'iron', stock: 55, demand: 50 },
  ],
  荆州: [
    { item: 'grain', stock: 160, demand: 55 },
    { item: 'wood', stock: 90, demand: 35 },
    { item: 'silk', stock: 50, demand: 60 },
  ],
  扬州: [
    { item: 'salt', stock: 140, demand: 45 },
    { item: 'silk', stock: 70, demand: 65 },
    { item: 'grain', stock: 130, demand: 50 },
  ],
  益州: [
    { item: 'silk', stock: 90, demand: 70 },
    { item: 'iron', stock: 60, demand: 45 },
    { item: 'grain', stock: 120, demand: 50 },
  ],
  凉州: [
    { item: 'horse', stock: 70, demand: 30 },
    { item: 'fur', stock: 60, demand: 25 },
    { item: 'iron', stock: 40, demand: 35 },
  ],
};

// ---------- 山寨的史实特殊条件（无则 null） ----------
const FORT_SPECIAL = {
  heishan: { var: 'prestige', gte: 60, text: '张燕黑山军众至百万，须先有足够名声' },
  baibo: { var: 'prestige', gte: 45, text: '白波谷据险自重，须先有声望' },
  chaohu: { var: 'gold', gte: 200, text: '巢湖水寨倚水为生，须以厚利动之' },
};

// ---------- 隐藏名胜的解锁条件（无则公开） ----------
const SITE_HIDDEN = {
  longzhong: { var: 'prestige', gte: 40 },
  chibi: { var: 'prestige', gte: 50 },
  changban: { var: 'prestige', gte: 30 },
  jieting: { var: 'prestige', gte: 45 },
};

// ---------- 名胜产出 ----------
const SITE_LOOT = {
  lousang: { kind: 'blessing', text: '桑下旧碑' },
  guangzong: { kind: 'formation', text: '太平要术残页' },
  jieqiao: { kind: 'formation', text: '白马阵图' },
  guandu: { kind: 'logistics', text: '鸿沟漕运图' },
  longzhong: { kind: 'formation', text: '隆中兵略' },
  chibi: { kind: 'formation', text: '火攻残卷' },
  changban: { kind: 'horse', text: '的卢马种' },
  jieting: { kind: 'iron', text: '陇右铁矿石' },
  guangzong2: { kind: 'medicine', text: '太平医经残卷' },
};
const DEFAULT_SITE_LOOT = { kind: 'medicine', text: '古方残卷' };

// ---------- 生成节点 ----------
const MAP_NODES = [];
const seen = new Set();
for (const s of SITES) {
  const keep = nodeTypeOf(s);
  if (!keep) continue;
  const id = s.id;
  if (seen.has(id)) continue;
  seen.add(id);

  const node = {
    id,
    name: s.n,
    type: keep,
    province: s.z,
    lon: Math.round(s.lon * 100) / 100,
    lat: Math.round(s.lat * 100) / 100,
    size: s.s || 1,
    desc: s.d || '',
  };
  if (s.home) node.home = true;

  if (keep === 'city') {
    const garrison = { 3: 70, 2: 50, 1: 35 }[node.size] || 35;
    node.garrison = garrison;
    node.owner = 'han';
    node.products = JSON.parse(JSON.stringify(PROVINCE_GOODS[s.z] || PROVINCE_GOODS['司隶']));
  }
  if (keep === 'manor') {
    node.support = 0;
    node.products = (PROVINCE_GOODS[s.z] || PROVINCE_GOODS['司隶'])
      .slice(0, 2)
      .map((p) => ({ ...p, stock: Math.round(p.stock * 0.4), demand: Math.round(p.demand * 0.4) }));
  }
  if (keep === 'fort') {
    node.threat = 2;
    node.recruits = 60;
    node.payback = 0;
    node.special = FORT_SPECIAL[id] || null;
  }
  if (keep === 'site') {
    node.hidden = !!SITE_HIDDEN[id];
    if (node.hidden) node.unlockIf = SITE_HIDDEN[id];
    node.dug = false;
    node.loot = SITE_LOOT[id] || DEFAULT_SITE_LOOT;
  }
  MAP_NODES.push(node);
}

// ---------- 道路 ----------
const SPEED_RANK = { water: 0, road: 1, trail: 2, plank: 3 }; // 越小越快
const edgeMap = new Map();
for (const [a0, b0, t] of ROADS) {
  const a = resolved.get(a0);
  const b = resolved.get(b0);
  if (!a || !b || a === b) continue;
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  const A = byId.get(a);
  const B = byId.get(b);
  if (!A || !B) continue;
  const li = liOf(kmBetween(A, B));
  const prev = edgeMap.get(key);
  if (!prev) {
    edgeMap.set(key, { a, b, road: t, li });
    continue;
  }
  // 重复边：保留更快的路况；同路况保留更短里程
  const better =
    SPEED_RANK[t] < SPEED_RANK[prev.road] ||
    (SPEED_RANK[t] === SPEED_RANK[prev.road] && li < prev.li);
  if (better) edgeMap.set(key, { a, b, road: t, li });
}

const MAP_ROADS = [...edgeMap.values()];

// ---------- 连通性检查 ----------
function connectedCount(nodes, edges) {
  if (!nodes.length) return 0;
  const adj = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    adj.get(e.a)?.push(e.b);
    adj.get(e.b)?.push(e.a);
  }
  const start = nodes[0].id;
  const seenN = new Set([start]);
  const q = [start];
  while (q.length) {
    const cur = q.shift();
    for (const nx of adj.get(cur) || []) {
      if (!seenN.has(nx)) { seenN.add(nx); q.push(nx); }
    }
  }
  return seenN.size;
}
const conn = connectedCount(MAP_NODES, MAP_ROADS);

const out = {
  formatVersion: '0.1',
  kind: 'worldmap',
  generatedBy: 'tools/gen-worldmap.mjs',
  source: '资料/03-设计草稿/三国地图/index.html',
  projection: { lon0: 101.5, lat0: 42.2, k: 65.88, cos: 0.832 },
  speed: { road: 9, trail: 6.5, water: 11.5, plank: 4.5 },
  victory: { province: '幽州', need: 6, cities: ['zhuojun', 'ji', 'yuyang', 'shanggu', 'daijun', 'youbeiping', 'liaoxi', 'liaodong'] },
  nodes: MAP_NODES,
  roads: MAP_ROADS,
};

if (CHECK_ONLY) {
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
  if (!old) { console.error('还没有生成 worldmap.json'); process.exit(1); }
  const same = JSON.stringify(old.nodes) === JSON.stringify(MAP_NODES) &&
    JSON.stringify(old.roads) === JSON.stringify(MAP_ROADS);
  if (!same) { console.error('worldmap.json 与原型不同步，请重新生成'); process.exit(1); }
  console.log('worldmap.json 与原型一致');
  process.exit(0);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');

const stat = fs.statSync(OUT);
console.log(`据点 ${MAP_NODES.length} 个，道路 ${MAP_ROADS.length} 条，连通 ${conn}/${MAP_NODES.length}`);
console.log(`输出 ${path.relative(root, OUT)}（${(stat.size / 1024).toFixed(1)} KB）`);
const byType = MAP_NODES.reduce((m, n) => ((m[n.type] = (m[n.type] || 0) + 1), m), {});
console.log('类型分布：', byType);
if (conn !== MAP_NODES.length) {
  console.warn(`警告：有 ${MAP_NODES.length - conn} 个据点不连通`);
}
