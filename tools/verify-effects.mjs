/*
 * 校验演出标记的解析结果，避免“空白卡片 / 演出不触发”回归。
 * 运行：node tools/verify-effects.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../web/js/effects.js');
const P = globalThis.SG.EffectParser;

const STORY = 'content/sanguo/story';
const validKinds = new Set(['fadeIn', 'fadeOut', 'shake', 'flash', 'blur', 'focus']);
const validScenes = new Set(Object.values(P.SCENE_MAP));

const beats = [];
const textless = [];
const problems = [];
const unknownMarkers = [];
const legacyTags = [];
const thoughts = [];
const kinds = {};
const scenesUsed = {};

for (const file of readdirSync(STORY).filter((f) => f.endsWith('.json')).sort()) {
  const data = JSON.parse(readFileSync(join(STORY, file), 'utf8'));
  const nodes = Array.isArray(data) ? data : data.nodes || [];
  for (const node of nodes) {
    const raw = node.text || '';
    const { cleanText, effects, thought } = P.parseEffects(raw);
    const id = `${file}:${node.id}`;
    const isThought = node.voice === 'thought' || thought === true;
    if (isThought) thoughts.push(id);
    // 正文里还写着（心里）：样式能兼容，但源文件应该改成 voice: "thought"
    if (thought && node.voice !== 'thought') legacyTags.push(id);
    if (cleanText.match(/[（(]\s*(心里|内心|心中|心想|暗想|暗道)\s*[)）]/)) {
      problems.push(`${id} 剥完标记后正文仍残留“（心里）”一类字样`);
    }
    const hasText = !!cleanText.trim();
    const choices = (node.choices || []).length;
    const hasInteraction = !!(node.ending || node.challenge || choices);

    for (const e of effects) {
      if (e.type === 'visual') {
        kinds[e.kind] = (kinds[e.kind] || 0) + 1;
        if (!validKinds.has(e.kind)) problems.push(`${id} 无效特效种类 ${e.kind}`);
      }
      if (e.type === 'scene') {
        scenesUsed[e.sceneId] = (scenesUsed[e.sceneId] || 0) + 1;
        if (!validScenes.has(e.sceneId)) problems.push(`${id} 无效场景 ${e.sceneId}`);
      }
    }

    // 去掉已识别标记后仍残留的【...】，说明标记词没被覆盖，会原样显示给玩家
    const leftover = cleanText.match(/【[^】]*】/g);
    if (leftover) unknownMarkers.push(`${id} 残留 ${leftover.join(' ')}`);

    if (!hasText && !hasInteraction) {
      beats.push({ id, next: node.next || null, fx: effects.length });
      if (!node.next) problems.push(`${id} 纯演出节点没有 next，会卡死`);
      if (node.ending) problems.push(`${id} 纯演出节点同时是结局`);
    }
    if (!hasText && hasInteraction) textless.push({ id, choices, challenge: !!node.challenge });
  }
}

console.log(`纯演出节点（收卡片+自动前进）: ${beats.length}`);
for (const b of beats) console.log(`  - ${b.id} → next=${b.next} 特效=${b.fx}`);
console.log(`\n无正文但有交互的节点（保留卡片、隐藏空正文区）: ${textless.length}`);
for (const t of textless) console.log(`  - ${t.id} choices=${t.choices} challenge=${t.challenge}`);
console.log(`\n内心独白节点（voice: thought 或旧前缀）: ${thoughts.length}`);
for (const t of thoughts) console.log(`  - ${t}`);
if (legacyTags.length) {
  console.log(`\n旧写法（正文里写（心里））建议改为 voice: "thought": ${legacyTags.length}`);
  for (const t of legacyTags) console.log('  ~ ' + t);
}

console.log('\n特效种类统计:', kinds);
console.log('场景转场统计:', scenesUsed);

if (unknownMarkers.length) {
  console.log('\n残留未识别标记（会显示在正文里）:');
  for (const u of unknownMarkers) console.log('  ! ' + u);
}
if (problems.length) {
  console.log('\n问题:');
  for (const p of problems) console.log('  x ' + p);
  process.exitCode = 1;
} else {
  console.log('\n没有发现结构性问题。');
}
