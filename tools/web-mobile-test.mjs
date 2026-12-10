/* 手机/平板/横屏的真实触摸冒烟测试。
 * 运行：node tools/web-mobile-test.mjs
 * 产物：build/web-shots/mobile-*.png / landscape-*.png / tablet-*.png
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'web-shots');
const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');
const cdp = await launch({ url: `${baseUrl}?shot=intro_wake&instant=1`, width: 390, height: 844, port: 9361 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

function check(name, cond, detail = '') {
  if (cond) console.log(`  ✓ ${name}`);
  else {
    failures += 1;
    console.log(`  ✗ ${name}${detail ? `：${detail}` : ''}`);
  }
}

async function waitFor(expression, timeout = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await cdp.evalJS(expression)) return true;
    } catch {
      /* navigation */
    }
    await sleep(100);
  }
  return false;
}

async function open(query, width, height) {
  await cdp.setViewport(width, height, true);
  await cdp.send('Page.navigate', { url: baseUrl + query });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode !== 'title'`);
  await sleep(500);
}

async function rect(selector) {
  return JSON.parse(
    await cdp.evalJS(`JSON.stringify((()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};})())`)
  );
}

async function tap(x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  await sleep(40);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(320);
}

async function node() {
  return cdp.evalJS(`window.__SG.app.node && window.__SG.app.node.id`);
}

try {
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  // ---------- 竖屏轻点继续 ----------
  await open('?shot=intro_wake&instant=1', 390, 844);
  const before = await node();
  const p = await rect('#dialogue-panel');
  await tap(p.x + p.w / 2, p.y + p.h / 2);
  const after = await node();
  check('手机轻点对话框可继续', after !== before, `${before} -> ${after}`);

  // ---------- 竖屏轻点选项 ----------
  await open('?shot=first_choice&instant=1', 390, 844);
  const c1 = await rect('.choice');
  await tap(c1.x + c1.w / 2, c1.y + c1.h / 2);
  check('手机轻点选项可做出选择', (await node()) === 'rescue_carry', await node());
  await cdp.screenshot(path.join(shots, 'mobile-04-touch-choice.png'));

  // ---------- 四个选项：手机竖屏与横屏 ----------
  for (const [w, h, tag] of [[390, 844, 'mobile-06-four-choices'], [844, 390, 'landscape-02-four-choices']]) {
    await open('?shot=tavern_menu&instant=1', w, h);
    const four = JSON.parse(
      await cdp.evalJS(`JSON.stringify((()=>{const cs=[...document.querySelectorAll('.choice')];const el=document.getElementById('narration-panel').hidden?document.getElementById('dialogue-actions'):document.getElementById('narration-actions');const a=el.getBoundingClientRect();const last=cs[cs.length-1].getBoundingClientRect();return {count:cs.length,lastBottom:last.bottom,actionsBottom:a.bottom,actionsTop:a.top,actionsScroll:el.scrollHeight,actionsClient:el.clientHeight};})())`)
    );
    check(`${w}×${h} 四个选项全部可见`, four.count === 4 && four.lastBottom <= four.actionsBottom + 0.5, JSON.stringify(four));
    await cdp.screenshot(path.join(shots, `${tag}.png`));
  }

  // ---------- 竖屏小屏 360x640 ----------
  await open('?shot=day3_plan&instant=1', 360, 640);
  const small = JSON.parse(
    await cdp.evalJS(`JSON.stringify({scrollX:document.documentElement.scrollWidth-innerWidth,scrollY:document.documentElement.scrollHeight-innerHeight,panel:document.getElementById('dialogue-panel').getBoundingClientRect().toJSON()})`)
  );
  check('360×640 无滚动', small.scrollX <= 0 && small.scrollY <= 0, `${small.scrollX}/${small.scrollY}`);
  check('360×640 对话框在屏内', small.panel.bottom <= 641 && small.panel.right <= 361, JSON.stringify(small.panel));
  await cdp.screenshot(path.join(shots, 'mobile-05-small.png'));

  // ---------- 横屏 844x390 ----------
  await open('?shot=day2_help_choice&instant=1', 844, 390);
  const land = JSON.parse(
    await cdp.evalJS(`JSON.stringify({scrollX:document.documentElement.scrollWidth-innerWidth,scrollY:document.documentElement.scrollHeight-innerHeight,n:document.getElementById('narration-panel').getBoundingClientRect().toJSON(),p:document.getElementById('dialogue-panel').getBoundingClientRect().toJSON()})`)
  );
  check('横屏 844×390 无滚动', land.scrollX <= 0 && land.scrollY <= 0, `${land.scrollX}/${land.scrollY}`);
  check('横屏旁白卡在屏内', land.n.top >= -0.5 && land.n.bottom <= 391 && land.n.right <= 845, JSON.stringify(land.n));
  await cdp.screenshot(path.join(shots, 'landscape-01-narration.png'));

  // ---------- 平板 1024x768 ----------
  await open('?shot=rescue_wake&instant=1', 1024, 768);
  const tab = JSON.parse(
    await cdp.evalJS(`JSON.stringify({scrollX:document.documentElement.scrollWidth-innerWidth,scrollY:document.documentElement.scrollHeight-innerHeight,p:document.getElementById('dialogue-panel').getBoundingClientRect().toJSON(),img:(()=>{const i=document.querySelector('#portrait-slot img');return i?{w:i.naturalWidth,h:i.naturalHeight}:null})()})`)
  );
  check('平板 1024×768 无滚动', tab.scrollX <= 0 && tab.scrollY <= 0, `${tab.scrollX}/${tab.scrollY}`);
  check('平板对话卡在屏内', tab.p.bottom <= 769 && tab.p.right <= 1025, JSON.stringify(tab.p));
  await cdp.screenshot(path.join(shots, 'tablet-01-dialogue.png'));

  // ---------- 轻点功能按钮 ----------
  await cdp.evalJS(`document.getElementById('function-btn').click()`);
  await sleep(250);
  const menu = await rect('#function-menu');
  check('功能菜单在屏内', menu && menu.x >= -0.5 && menu.right <= 1024.5 && menu.bottom <= 768.5, JSON.stringify(menu));
} finally {
  const errs = cdp.consoleErrors();
  if (errs.length) {
    console.log('控制台错误：');
    for (const e of errs) console.log('  -', e);
    failures += errs.length;
  }
  await cdp.close();
}

console.log(failures ? `\n有 ${failures} 项未通过。` : '\n手机/横屏测试通过。');
process.exit(failures ? 1 : 0);
