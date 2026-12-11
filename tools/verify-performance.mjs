/* 演出与卡片回归测试：真实 Chrome。
 * 目的：确认 ①纯演出节点不再留空白卡片、②“黑转白”真的在跑、③制作标记不再出现在正文。
 * 运行：node tools/verify-performance.mjs
 * 截图：build/perf-shots/*.png
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'perf-shots');
fs.mkdirSync(shots, { recursive: true });
const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');

const cdp = await launch({ url: 'about:blank', width: 1440, height: 860, port: 9351 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

function check(name, cond, detail = '') {
  if (cond) console.log(`  ✓ ${name}`);
  else {
    failures += 1;
    console.log(`  ✗ ${name}${detail ? '：' + detail : ''}`);
  }
}

async function waitFor(expr, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await cdp.evalJS(expr)) return true;
    } catch {
      /* navigating */
    }
    await sleep(100);
  }
  return false;
}

async function open(query) {
  await cdp.send('Page.navigate', { url: baseUrl + query });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode === 'game'`);
  await sleep(120);
}

/** 当前屏幕状态：卡片是否露出、正文多长、有几个按钮、有没有裸露的制作标记。 */
const STATE = `JSON.stringify((() => {
  const app = window.__SG.app;
  const n = document.getElementById('narration-panel');
  const d = document.getElementById('dialogue-panel');
  const g = document.getElementById('dialogue-group');
  const panel = app.cardKind === 'dialogue' ? d : n;
  // 卡片是 position:fixed，offsetParent 恒为 null，不能用它判断可见
  const visible = !!(
    panel &&
    !panel.hidden &&
    getComputedStyle(panel).display !== 'none' &&
    panel.getBoundingClientRect().width > 0
  );
  const textEl = app.cardKind === 'dialogue'
    ? document.getElementById('dialogue-text')
    : document.getElementById('narration-text');
  const body = panel && panel.querySelector('.panel__body');
  const text = (textEl && textEl.textContent || '').trim();
  // 选项容器随版式演进过：story-actions / choice-actions 都算卡内按钮
  // 选项容器随版式演进过：卡内 story-actions 与页面级 choice-actions 都算
  const allButtons =
    (panel ? panel.querySelectorAll('.story-actions button').length : 0) +
    document.querySelectorAll('#choice-actions .choice, .choice-actions .choice').length;
  const buttons =
    (panel ? panel.querySelectorAll('.story-actions button:not([disabled])').length : 0) +
    document.querySelectorAll('#choice-actions .choice:not([disabled]), .choice-actions .choice:not([disabled])').length;
  // 街景招牌也是入口：只在画面上，不在卡片的 .story-actions 里
  const signs = document.querySelectorAll('.entrance-sign').length;
  const signsEnabled = document.querySelectorAll('.entrance-sign:not([disabled]):not(.is-locked)').length;
  const overlays = [...document.querySelectorAll('.effect-overlay')].map(o => ({
    color: getComputedStyle(o).backgroundColor,
    opacity: Number(getComputedStyle(o).opacity),
    anims: o.getAnimations().length,
  }));
  return {
    node: app.node && app.node.id,
    cardKind: app.cardKind,
    visible,
    textLen: text.length,
    text,
    buttons,
    allButtons,
    signs,
    signsEnabled,
    bodyHidden: !!body && getComputedStyle(body).display === 'none',
    groupHidden: !!g && g.hidden,
    narrationHidden: !!n && n.hidden,
    overlays,
    beat: !!app.beat,
    markers: /(音效|动作提示|画面|场景转场|剧情判定|道具触发)\\s*[:：]/.test(text),
  };
})())`;

async function state() {
  return JSON.parse(await cdp.evalJS(STATE));
}

// ---------- 1. 开场“纯黑淡入白光” ----------
console.log('\n[1] intro_black：黑转白演出');
await open('?shot=intro_black&instant=1');
const s1 = await state();
check('暂不显示任何卡片（不出现空白卡）', !s1.visible, JSON.stringify({ visible: s1.visible, textLen: s1.textLen }));
const ov1 = s1.overlays[0];
check('黑幕已铺满，且不透明', !!ov1 && ov1.opacity > 0.95, JSON.stringify(ov1));
const dark = ov1 && ov1.color.match(/\d+/g).slice(0, 3).every((v) => Number(v) < 40);
check('起始接近纯黑', !!dark, ov1 && ov1.color);
check('正在播放动画（黑→白渐变）', !!ov1 && ov1.anims > 0, ov1 && String(ov1.anims));
await cdp.screenshot(path.join(shots, '01-black.png'));

await sleep(900);
const s1b = await state();
const ov2 = s1b.overlays[0];
check('中途仍是同一层黑幕（没有闪回场景）', !!ov2, JSON.stringify(s1b.overlays));
check('中途颜色已从纯黑变亮（向白过渡）', !!ov2 && ov2.color !== 'rgb(0, 0, 0)', ov2 && ov2.color);
await cdp.screenshot(path.join(shots, '02-shift.png'));

let sawWhite = false;
let lastColor = '';
for (let i = 0; i < 25 && !sawWhite; i += 1) {
  const s = await state();
  const o = s.overlays[0];
  if (o) {
    lastColor = o.color;
    const ch = o.color.match(/\d+/g).slice(0, 3).map(Number);
    if (ch.every((v) => v > 180)) sawWhite = true;
  }
  await sleep(100);
}
check('淡出前确实过渡到白光（黑→白完成）', sawWhite, lastColor);

await waitFor(`(window.__SG.app.node && window.__SG.app.node.id) !== 'intro_black'`, 5000);
const s1c = await state();
check('演出结束后自动进入下一节点', s1c.node && s1c.node !== 'intro_black', String(s1c.node));
check('黑幕已移除', s1c.overlays.length === 0, JSON.stringify(s1c.overlays));
await cdp.screenshot(path.join(shots, '03-after.png'));

// ---------- 2. 无正文但有选项：不留空白正文区 ----------
console.log('\n[2] first_choice：只有动作提示 + 选项');
await open('?shot=first_choice&instant=1');
const s2 = await state();
check('卡片可见（要放选项）', s2.visible);
check('选项按钮已渲染', s2.buttons >= 2, String(s2.buttons));
check('空的正文区被收起', s2.bodyHidden);
check('没有裸露的制作标记', !s2.markers, s2.text.slice(0, 60));
await cdp.screenshot(path.join(shots, '04-first-choice.png'));

// ---------- 3. 制作指令不再直接显示 ----------
console.log('\n[3] confront_tag：道具触发指令');
await open('?shot=confront_tag&instant=1');
const s3 = await state();
check('正文保留信息（尸体旁的木牌写着刘备玄德）', s3.text.includes('木牌') && s3.text.includes('刘备'), s3.text.slice(0, 80));
check('没有裸露的“道具触发”字样', !/道具触发/.test(s3.text), s3.text.slice(0, 80));

console.log('\n[4] county_city_hub：城内指路');
await open('?shot=county_city_hub&instant=1');
const s4 = await state();
check('11 块招牌取代选项列表（赌场与机缘等按条件上锁）', s4.signs === 11 && s4.signsEnabled >= 8 && s4.allButtons === 0, `招牌${s4.signs} 可点${s4.signsEnabled} 卡内按钮${s4.allButtons}`);
check('没有裸露的制作标记', !s4.markers);

// ---------- 5. 连续推进：全程不出现空白卡片 ----------
console.log('\n[5] 从开局连点 70 次，检查有无空白卡片/漏出的标记');
await open('?panel=game&instant=1');
const bad = [];
const seen = new Set();
for (let i = 0; i < 70; i += 1) {
  const s = await state();
  seen.add(s.node);
  if (s.visible && s.textLen === 0 && s.buttons === 0 && s.signs === 0) bad.push({ i, node: s.node, kind: s.cardKind });
  if (s.markers) bad.push({ i, node: s.node, markers: s.text.slice(0, 80) });
  if (s.buttons > 0 || s.signsEnabled > 0) await cdp.evalJS('window.__SG.choose(0)');
  else await cdp.evalJS('window.__SG.advance(); window.__SG.finishTyping();');
  await sleep(180);
}
const sEnd = await state();
check('没有空白卡片、没有漏出的标记', bad.length === 0, JSON.stringify(bad.slice(0, 5)));
console.log(`     走过 ${seen.size} 个节点，最后停在 ${sEnd.node}`);
await cdp.screenshot(path.join(shots, '05-walk.png'));

const errors = cdp.consoleErrors();
check('没有脚本报错', errors.length === 0, JSON.stringify(errors.slice(0, 3)));

await cdp.close();
console.log(failures === 0 ? '\n全部通过。' : `\n${failures} 项失败。`);
process.exitCode = failures === 0 ? 0 : 1;
