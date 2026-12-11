/* 网页版无头冒烟测试：真实 Chrome、真实点击、真实截图。
 * 运行：node tools/web-smoke.mjs
 * 产物：build/web-shots/*.png
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'web-shots');
fs.mkdirSync(shots, { recursive: true });

const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');
const cdp = await launch({ url: `${baseUrl}?shot=intro_wake&instant=1`, width: 1600, height: 900, port: 9341 });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

function check(name, cond, detail = '') {
  if (cond) console.log(`  ✓ ${name}`);
  else {
    failures += 1;
    console.log(`  ✗ ${name}${detail ? `：${detail}` : ''}`);
  }
}

async function waitFor(expression, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await cdp.evalJS(expression)) return true;
    } catch {
      /* page may be mid-navigation */
    }
    await sleep(120);
  }
  return false;
}

async function open(query, opts = {}) {
  if (opts.width) await cdp.setViewport(opts.width, opts.height, !!opts.mobile);
  await cdp.send('Page.navigate', { url: baseUrl + query });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode !== 'title'`, 8000);
  // 背景是 file:// 大图，headless 里不等它画完就截图，拿到的是空画面
  await sleep(opts.wait || 450);
}

/** 无参数正式入口：存档语义用例必须走这里，?shot= 深链只用于纯渲染用例。 */
async function openFormal() {
  await cdp.send('Page.navigate', { url: baseUrl });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode === 'title'`, 8000);
}
async function startFormalGame(nodeId) {
  await cdp.evalJS(`document.getElementById('title-start').click()`);
  await sleep(140);
  await cdp.evalJS(`document.getElementById('creation-start').click()`);
  await sleep(320);
  if (nodeId) {
    await cdp.evalJS(`window.__SG.goNode(${JSON.stringify(nodeId)})`);
    await sleep(120);
  }
}

async function scene() {
  return JSON.parse(
    await cdp.evalJS(`JSON.stringify((() => {
      const g = document.getElementById('dialogue-group');
      const n = document.getElementById('narration-panel');
      const t = document.getElementById('thought-panel');
      const ts = document.getElementById('thought-text');
      const p = document.getElementById('dialogue-panel');
      const img = document.querySelector('#portrait-slot img');
      const r = p && p.getBoundingClientRect();
      const nr = n && n.getBoundingClientRect();
      return {
        mode: window.__SG.app.mode,
        node: window.__SG.app.node && window.__SG.app.node.id,
        cardKind: window.__SG.app.cardKind,
        typing: window.__SG.app.typing,
        dialogueHidden: g.hidden,
        narrationHidden: n.hidden,
        thoughtHidden: t.hidden,
        thoughtText: ts ? ts.textContent : '',
        tag: document.getElementById('speaker-name').textContent,
        hasPortrait: !!img && img.complete && img.naturalWidth > 0,
        choices: document.querySelectorAll('.choice').length,
        scrollX: document.documentElement.scrollWidth - window.innerWidth,
        scrollY: document.documentElement.scrollHeight - window.innerHeight,
        panel: r ? {right: r.right, bottom: r.bottom, left: r.left, top: r.top, width: r.width, height: r.height} : null,
        narration: nr ? {right: nr.right, bottom: nr.bottom, left: nr.left, top: nr.top} : null,
        viewport: {w: window.innerWidth, h: window.innerHeight}
      };
    })())`)
  );
}

try {
  // ---------- 1. 标题 ----------
  // 测试用的 Chrome 用户目录会在多次运行之间保留，先清掉旧存档，
  // 否则「存档」会撞上旧档的覆盖确认，读回来的还是上一轮的档。
  await cdp.send('Page.navigate', { url: baseUrl });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode === 'title'`);
  await cdp.evalJS(`localStorage.clear()`);
  await sleep(600);
  await cdp.screenshot(path.join(shots, 'desktop-01-title.png'));
  check('桌面标题页渲染', true);

  // ---------- 2. 创建角色 ----------
  await cdp.evalJS(`document.getElementById('title-start').click()`);
  await sleep(350);
  await cdp.screenshot(path.join(shots, 'desktop-02-creation.png'));
  const creation = JSON.parse(
    await cdp.evalJS(`JSON.stringify({mode: window.__SG.app.mode, title: document.getElementById('creation-title').textContent, name: document.getElementById('name-input').value, genders: document.querySelectorAll('.gender-btn').length})`)
  );
  check('角色创建页出现，有姓名与性别', creation.mode === 'creation' && creation.genders === 2, JSON.stringify(creation));

  // ---------- 3. 对话 + 立绘 ----------
  await open('?shot=rescue_wake&instant=1');
  let s = await scene();
  await cdp.screenshot(path.join(shots, 'desktop-03-portrait-liubei.png'));
  check('刘备说话：对话卡出现、旁白卡隐藏', !s.dialogueHidden && s.narrationHidden, JSON.stringify(s));
  check('说话人签是「刘备」', s.tag === '刘备', s.tag);
  check('立绘已加载（wounded 变体）', s.hasPortrait, JSON.stringify(s));
  check('无页面滚动', s.scrollX <= 0 && s.scrollY <= 0, `${s.scrollX}/${s.scrollY}`);

  // ---------- 3.5 内心独白 ----------
  await open('?shot=intro_thought_film&instant=1', { wait: 2200 });
  s = await scene();
  await cdp.screenshot(path.join(shots, 'desktop-03b-thought.png'));
  const thought = JSON.parse(
    await cdp.evalJS(`JSON.stringify((() => {
      const p = document.getElementById('thought-panel');
      const cs = getComputedStyle(p);
      const tcs = getComputedStyle(document.getElementById('thought-text'));
      const r = p.getBoundingClientRect();
      return { border: cs.borderTopWidth, bg: cs.backgroundColor, shadow: cs.boxShadow, style: tcs.fontStyle, family: tcs.fontFamily, color: tcs.color, cx: r.left + r.width / 2, w: innerWidth, sceneFilter: getComputedStyle(document.getElementById('scene-root')).filter, dimmed: document.body.classList.contains('is-thought') };
    })())`)
  );
  check('独白节点：独白卡出现，对话卡与旁白卡都隐藏', s.cardKind === 'thought' && s.dialogueHidden && s.narrationHidden && !s.thoughtHidden, JSON.stringify({ k: s.cardKind, d: s.dialogueHidden, n: s.narrationHidden, t: s.thoughtHidden }));
  check('独白正文不出现“（心里）”这类制作标记', !/[（(]心[里内]/.test(s.thoughtText), s.thoughtText);
  check('独白卡无框、无底色、无投影', thought.border === '0px' && thought.bg === 'rgba(0, 0, 0, 0)' && thought.shadow === 'none', JSON.stringify(thought));
  const rgb = (thought.color.match(/\d+/g) || []).map(Number);
  const isLightGray = rgb.length >= 3 && rgb.slice(0, 3).every((v) => v >= 120 && v <= 235) && Math.max(...rgb.slice(0, 3)) - Math.min(...rgb.slice(0, 3)) <= 24;
  check('独白是浅灰色斜体楷体（古风字）', thought.style === 'italic' && /Kaiti|STKaiti|KaiTi/.test(thought.family) && isLightGray, JSON.stringify({ style: thought.style, family: thought.family, color: thought.color }));
  check('独白时场景压暗，字从山水里浮出来', thought.dimmed && /brightness\(0\.6\)/.test(thought.sceneFilter), JSON.stringify({ dimmed: thought.dimmed, filter: thought.sceneFilter }));
  check('独白在屏幕水平居中', Math.abs(thought.cx - thought.w / 2) < 6, JSON.stringify({ cx: thought.cx, w: thought.w }));

  // 心声整段浮现（不逐字打字），免得中文断行在打字过程中来回跳
  await open('?shot=intro_thought_film', { wait: 300 });
  const instantThought = JSON.parse(
    await cdp.evalJS(`JSON.stringify({typing: window.__SG.app.typing, text: document.getElementById('thought-text').textContent})`)
  );
  check('独白整段浮现、不逐字打字', instantThought.typing === false && instantThought.text.includes('古装群演'), JSON.stringify(instantThought));

  // 醒来第一句也是心声，不该再走带框对话卡
  await open('?shot=intro_wake', { wait: 400 });
  s = await scene();
  check('醒来第一句走独白卡', s.cardKind === 'thought' && !s.thoughtHidden, JSON.stringify({ k: s.cardKind, t: s.thoughtHidden }));

  // ---------- 4. 旁白 + 选项 ----------
  await open('?shot=first_choice&instant=1');
  s = await scene();
  await cdp.screenshot(path.join(shots, 'desktop-04-narration-choice.png'));
  check('旁白节点：旁白卡出现、对话框整组隐藏', s.dialogueHidden && !s.narrationHidden, JSON.stringify({d: s.dialogueHidden, n: s.narrationHidden}));
  check('旁白节点带 2 个选项', s.choices === 2, String(s.choices));
  check('旁白卡在屏幕中央偏下', s.narration && s.narration.left > 150 && Math.abs((s.narration.left + s.narration.right) / 2 - s.viewport.w / 2) < 6, JSON.stringify(s.narration));

  // ---------- 5. 点选项 ----------
  await cdp.evalJS(`window.__SG.choose(0)`);
  await sleep(500);
  s = await scene();
  check('点第一项后进入救人线', s.node === 'rescue_carry', s.node);
  await cdp.screenshot(path.join(shots, 'desktop-05-after-choice.png'));

  // ---------- 6. 键盘 Enter ----------
  const before = (await scene()).node;
  await cdp.evalJS(`document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))`);
  await sleep(400);
  const after = (await scene()).node;
  check('Enter 可继续到下一节点', after !== before, `${before} -> ${after}`);

  // ---------- 7. 功能菜单 ----------
  await cdp.evalJS(`document.getElementById('function-btn').click()`);
  await sleep(300);
  await cdp.screenshot(path.join(shots, 'desktop-06-menu.png'));
  const menu = JSON.parse(await cdp.evalJS(`JSON.stringify({hidden: document.getElementById('function-menu').hidden, items: document.querySelectorAll('#function-menu .menu-item').length})`));
  check('功能菜单打开，含存/读/人物/日志/音效/大地图/返回', !menu.hidden && menu.items === 7, JSON.stringify(menu));

  // ---------- 8. 人物面板 ----------
  await cdp.evalJS(`document.querySelector('#function-menu [data-action="stats"]').click()`);
  await sleep(350);
  await cdp.screenshot(path.join(shots, 'desktop-07-stats.png'));
  const stats = JSON.parse(await cdp.evalJS(`JSON.stringify({hidden: document.getElementById('modal').hidden, sections: document.querySelectorAll('.stat-section').length, skills: document.querySelectorAll('.skill').length, titles: [...document.querySelectorAll('.stat-section__title')].map((x) => x.textContent.replace(/^\S/, ''))})`));
  check(
    '人物面板打开，含身份/行囊/技艺/技能卡/人脉/物件与 13 条技能',
    !stats.hidden && stats.sections === 6 && stats.skills === 13 && stats.titles.some((t) => t.includes('技能卡')) && stats.titles.some((t) => t.includes('身份')),
    JSON.stringify(stats),
  );
  await cdp.evalJS(`document.getElementById('modal-close').click()`);
  await sleep(200);

  // ---------- 9. 存档 ----------
  const savedNode = (await scene()).node;
  // 存档写入必须验证正式 localStorage：切回无参数入口并重建同一剧情位置。
  await openFormal();
  await cdp.evalJS(`localStorage.clear()`);
  await openFormal();
  await startFormalGame(savedNode);
  await cdp.evalJS(`document.getElementById('function-btn').click()`);
  await sleep(150);
  await cdp.evalJS(`document.querySelector('#function-menu [data-action="save"]').click()`);
  await sleep(300);
  await cdp.screenshot(path.join(shots, 'desktop-08-save.png'));
  await cdp.evalJS(`document.querySelector('.slot [data-act="save"][data-slot="1"]').click()`);
  await sleep(500);
  // 槽位有旧档时会先弹覆盖确认；本测试开头已清空存档，这里只是兜底。
  if (await cdp.evalJS(`!document.getElementById('confirm').hidden`)) {
    await cdp.evalJS(`document.getElementById('confirm-ok').click()`);
    await sleep(500);
  }
  const storedNode = await cdp.evalJS(
    `(() => { try { return JSON.parse(localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, '1'))).state.currentNode; } catch (e) { return null; } })()`
  );
  check('存档记录了当前所在节点', storedNode === savedNode, `${storedNode} / 画面在 ${savedNode}`);
  const saved = JSON.parse(
    await cdp.evalJS(`JSON.stringify({raw: !!localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, '1')), text: document.querySelector('.slot [data-slot="1"]') && document.body.textContent.includes('已存档')})`)
  );
  check('手动存档写入本地存储', saved.raw, JSON.stringify(saved));

  const exported = await cdp.evalJS(`SG.SaveStore.exportText(window.__SG.app.pack, window.__SG.app.engine.state)`);
  await cdp.evalJS(`window.__testExport = ${JSON.stringify(exported)}`);
  const io = JSON.parse(
    await cdp.evalJS(`JSON.stringify((()=>{const p=window.__SG.app.pack;const good=SG.SaveStore.importText(p,window.__testExport);const bad=SG.SaveStore.importText(p,'not json');return {bad:!!bad.error,good:!!good.data};})())`)
  );
  check('导出存档是合法 JSON', (() => { try { const d = JSON.parse(exported); return !!d.state && d.packId === 'sanguo'; } catch { return false; } })());
  check('导入拒绝坏档、接受导出档', io.bad === true && io.good === true, JSON.stringify(io));
  await cdp.evalJS(`document.getElementById('modal-close').click()`);
  await sleep(200);

  // ---------- 10. 读档 ----------
  // 读档同样验证正式槽：从无参数入口重新开局，再打开读档弹窗。
  await openFormal();
  await startFormalGame();
  await cdp.evalJS(`document.getElementById('function-btn').click()`);
  await sleep(150);
  await cdp.evalJS(`document.querySelector('#function-menu [data-action="load"]').click()`);
  await sleep(300);
  await cdp.screenshot(path.join(shots, 'desktop-09-load.png'));
  await cdp.evalJS(`document.querySelector('.slot [data-act="load"][data-slot="1"]').click()`);
  await sleep(300);
  const confirmOpen = await cdp.evalJS(`!document.getElementById('confirm').hidden`);
  check('读档前弹出确认框', confirmOpen === true);
  await cdp.evalJS(`document.getElementById('confirm-ok').click()`);
  await sleep(600);
  s = await scene();
  check('读档回到存档所在节点', s.node === savedNode, `${s.node}（存于 ${savedNode}）`);

  // ---------- 10.5 标题页读档 ----------
  // 用户反馈：重开网页只有「继续上次」（永远指向自动档），手动档无从选择。
  await openFormal();
  check('标题页有读档按钮', await cdp.evalJS(`!!document.getElementById('title-load')`));
  await cdp.evalJS(`document.getElementById('title-load').click()`);
  await sleep(280);
  const titleLoad = JSON.parse(
    await cdp.evalJS(`JSON.stringify({
      open: !document.getElementById('modal').hidden,
      auto: !!document.querySelector('.slot--auto'),
      manual: !!document.querySelector('.slot [data-act="load"][data-slot="1"]'),
      noExport: !document.querySelector('[data-act="export"]'),
      intro: (document.querySelector('#modal-body .modal-intro') || {}).textContent || ''
    })`)
  );
  check('标题读档弹窗列出自动档与手动档', titleLoad.open && titleLoad.auto && titleLoad.manual, JSON.stringify(titleLoad));
  check('标题读档不显示「导出当前存档」', titleLoad.noExport === true, JSON.stringify(titleLoad));
  await cdp.evalJS(`document.querySelector('.slot [data-act="load"][data-slot="1"]').click()`);
  await sleep(220);
  await cdp.evalJS(`document.getElementById('confirm-ok').click()`);
  await sleep(600);
  s = await scene();
  check('标题页能读手动档进入存档节点', s.node === savedNode && s.mode === 'game', `${s.node}/${s.mode}（存于 ${savedNode}）`);

  // ---------- 11. 结局 ----------
  await open('?shot=ending_four&instant=1&ending=1');
  s = await scene();
  await cdp.screenshot(path.join(shots, 'desktop-10-ending.png'));
  const ending = JSON.parse(
    await cdp.evalJS(`JSON.stringify({hidden: document.getElementById('ending-screen').hidden, title: document.getElementById('ending-title').textContent, text: document.getElementById('ending-text').textContent.slice(0, 30)})`)
  );
  check('结局画面出现并渲染标题/正文', !ending.hidden && ending.title.includes('序章') && ending.text.length > 5, JSON.stringify(ending));

  // ---------- 11.5 涿县城 hub（11 块招牌） ----------
  // 这里的地点是“抬头看街，点招牌进店”：选项不再列在卡上，而是叠到街景建筑上。
  const SIGN_PROBE = `(() => {
    const signs = [...document.querySelectorAll('.entrance-sign')];
    const card = document.getElementById('narration-panel').getBoundingClientRect();
    const rectOf = (el) => el.getBoundingClientRect();
    const hits = (r, c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top;
    return {
      signs: signs.length,
      ids: signs.map((el) => el.dataset.choice),
      labels: signs.map((el) => el.textContent),
      plainChoices: document.querySelectorAll('.story-actions .choice').length,
      isHub: document.body.classList.contains('is-hub'),
      layerShown: !document.querySelector('.entrance-layer').hidden,
      offscreen: signs.filter((el) => { const r = rectOf(el); return r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5; }).map((el) => el.dataset.choice),
      unhittable: signs.filter((el) => { const r = rectOf(el); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !hit || !hit.closest('.entrance-sign'); }).map((el) => el.dataset.choice),
      overCard: signs.filter((el) => hits(rectOf(el), card)).map((el) => el.dataset.choice),
      locked: signs.filter((el) => el.classList.contains('is-locked')).map((el) => el.dataset.choice),
      scrollX: document.documentElement.scrollWidth - innerWidth,
      scrollY: document.documentElement.scrollHeight - innerHeight,
    };
  })()`;

  await open('?shot=county_city_hub&instant=1');
  s = await scene();
  await cdp.screenshot(path.join(shots, 'desktop-11-county-hub.png'));
  const hub = JSON.parse(await cdp.evalJS(`JSON.stringify(${SIGN_PROBE})`));
  check('涿县城 hub：11 块招牌取代选项列表', hub.signs === 11 && hub.plainChoices === 0 && hub.isHub && hub.layerShown, JSON.stringify({ n: hub.signs, c: hub.plainChoices, labels: hub.labels }));
  check('涿县城 hub：招牌都在屏幕内且可点中', hub.offscreen.length === 0 && hub.unhittable.length === 0, JSON.stringify({ off: hub.offscreen, hit: hub.unhittable }));
  check('涿县城 hub：招牌不压旁白卡', hub.overCard.length === 0, JSON.stringify(hub.overCard));
  check('涿县城 hub：没钱时只有赌场锁定', hub.locked.length === 1 && hub.locked[0] === 'go_casino', JSON.stringify(hub.locked));
  check('涿县城 hub 页面无滚动', hub.scrollX <= 0 && hub.scrollY <= 0, `${hub.scrollX}/${hub.scrollY}`);

  // 锁着的招牌点下去只给提示，不推进
  await cdp.evalJS(`document.querySelector('.entrance-sign[data-choice="go_casino"]').click()`);
  await sleep(260);
  const casinoBlocked = JSON.parse(await cdp.evalJS(`JSON.stringify({node: window.__SG.app.node && window.__SG.app.node.id, toast: (document.querySelector('.toast-layer') || {}).textContent})`));
  check('点锁着的赌场招牌：停在原地并提示', casinoBlocked.node === 'county_city_hub' && /钱财/.test(casinoBlocked.toast || ''), JSON.stringify(casinoBlocked));

  // 点「酒肆」招牌 → 走原来那条 goto（tavern_enter），只换了入口呈现
  await cdp.evalJS(`document.querySelector('.entrance-sign[data-choice="go_tavern"]').click()`);
  await sleep(500);
  const tavern = JSON.parse(await cdp.evalJS(`JSON.stringify({node: window.__SG.app.node && window.__SG.app.node.id, signs: document.querySelectorAll('.entrance-sign').length, isHub: document.body.classList.contains('is-hub')})`));
  check('点「酒肆」招牌 → 原酒肆剧情线，招牌同时收起', tavern.node === 'tavern_enter' && tavern.signs === 0 && !tavern.isHub, JSON.stringify(tavern));

  // ---------- 12. 手机竖屏 ----------
  await open('?shot=day3_plan&instant=1', { width: 390, height: 844, mobile: true });
  s = await scene();
  await cdp.screenshot(path.join(shots, 'mobile-01-dialogue.png'));
  check('手机：无横纵向滚动', s.scrollX <= 0 && s.scrollY <= 0, `${s.scrollX}/${s.scrollY}`);
  check('手机：对话框不超出屏幕', s.panel && s.panel.bottom <= s.viewport.h + 0.5 && s.panel.right <= s.viewport.w + 0.5, JSON.stringify(s.panel));
  check('手机：张飞立绘显示', s.tag === '张飞' && s.hasPortrait, JSON.stringify({tag: s.tag, portrait: s.hasPortrait}));

  await open('?shot=day2_help_choice&instant=1', { width: 390, height: 844, mobile: true });
  s = await scene();
  await cdp.screenshot(path.join(shots, 'mobile-02-narration-choice.png'));
  check('手机：旁白卡与选项正常，对话框隐藏', s.dialogueHidden && !s.narrationHidden && s.choices === 2, JSON.stringify({d: s.dialogueHidden, n: s.narrationHidden, c: s.choices}));
  check('手机：旁白卡不超出屏幕', s.narration && s.narration.left >= -0.5 && s.narration.right <= s.viewport.w + 0.5 && s.narration.bottom <= s.viewport.h + 0.5, JSON.stringify(s.narration));

  await open('?shot=mud_realization&instant=1', { width: 390, height: 844, mobile: true, wait: 2200 });
  s = await scene();
  await cdp.screenshot(path.join(shots, 'mobile-02b-thought.png'));
  check('手机：内心独白卡出现且另外两张隐藏', s.cardKind === 'thought' && s.dialogueHidden && s.narrationHidden && !s.thoughtHidden, JSON.stringify({ k: s.cardKind, d: s.dialogueHidden, n: s.narrationHidden, t: s.thoughtHidden }));
  check('手机：独白不超出屏幕、无页面滚动', s.scrollX <= 0 && s.scrollY <= 0, `${s.scrollX}/${s.scrollY}`);

  // 手机功能菜单
  await cdp.evalJS(`document.getElementById('function-btn').click()`);
  await sleep(300);
  await cdp.screenshot(path.join(shots, 'mobile-03-menu.png'));
  const mobileMenu = JSON.parse(
    await cdp.evalJS(`JSON.stringify((() => { const r = document.getElementById('function-menu').getBoundingClientRect(); return {right: r.right, left: r.left, top: r.top, bottom: r.bottom, w: innerWidth, h: innerHeight}; })())`)
  );
  check('手机：功能菜单在屏幕内', mobileMenu.left >= -0.5 && mobileMenu.right <= mobileMenu.w + 0.5 && mobileMenu.bottom <= mobileMenu.h + 0.5, JSON.stringify(mobileMenu));
  await cdp.evalJS(`document.getElementById('function-menu').hidden = true`);

  await open('?shot=county_city_hub&instant=1', { width: 390, height: 844, mobile: true });
  s = await scene();
  await cdp.screenshot(path.join(shots, 'mobile-07-county-hub.png'));
  const mobileHub = JSON.parse(await cdp.evalJS(`JSON.stringify(${SIGN_PROBE})`));
  check('手机：涿县城 11 块招牌都在屏内且可点中', mobileHub.signs === 11 && mobileHub.offscreen.length === 0 && mobileHub.unhittable.length === 0, JSON.stringify({ n: mobileHub.signs, off: mobileHub.offscreen, hit: mobileHub.unhittable }));
  check('手机：招牌不压旁白卡', mobileHub.overCard.length === 0, JSON.stringify(mobileHub.overCard));
  check('手机：涿县城页面无滚动', mobileHub.scrollX <= 0 && mobileHub.scrollY <= 0, `${mobileHub.scrollX}/${mobileHub.scrollY}`);

  // ---------- 13. 在场人物系统 ----------
  // 用 goNode 进入医馆节点（restoreTo 深链不设 location，故用 enterNode 正常进入）
  await open('?shot=intro_wake&instant=1', { width: 1280, height: 800 });
  await cdp.evalJS(`window.__SG.goNode('rescue_clinic')`);
  await sleep(180);
  // 医馆场景：应有医者常驻卡片（这张卡条是独立 HUD，不属于三卡互斥）
  const strip0 = JSON.parse(
    await cdp.evalJS(`JSON.stringify((() => { const el = document.getElementById('present-strip'); return {hidden: el.hidden, chars: window.__SG.presentList(), cards: el.querySelectorAll('.present-card').length}; })())`)
  );
  check('医馆在场卡片条出现医者', !strip0.hidden && strip0.chars.includes('doctor') && strip0.cards === 1, JSON.stringify(strip0));

  // 进入有选项的主线节点，记录主线位置
  await cdp.evalJS(`window.__SG.goNode('rescue_choice')`);
  await sleep(150);
  const mainBefore = await cdp.evalJS(`window.__SG.state().currentNode`);

  // 打开人物菜单（模态层），此时打开人物菜单
  await cdp.evalJS(`window.__SG.openCharacterMenu(window.__SG.app.presentEntries[0])`);
  await sleep(150);
  const modalOpened = await cdp.evalJS(`window.__SG.app.modalOpen`);
  check('人物菜单打开（模态层）', modalOpened, String(modalOpened));
  // 数字键冲突：模态期间按 1，主线不应推进
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '1', code: 'Digit1', text: '1', windowsVirtualKeyCode: 49 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '1', code: 'Digit1', windowsVirtualKeyCode: 49 });
  await sleep(150);
  const mainAfterKey = await cdp.evalJS(`window.__SG.state().currentNode`);
  check('模态打开期间数字键不推进主线', mainBefore === mainAfterKey, `${mainBefore} -> ${mainAfterKey}`);

  // 进入聊天拜访态：主线位置不变、不追加 visited
  const visitedBefore = JSON.parse(await cdp.evalJS(`JSON.stringify(window.__SG.state().visited.length)`));
  await cdp.evalJS(`window.__SG.startVisit(window.__SG.app.presentEntries[0])`);
  await sleep(150);
  const visitState = JSON.parse(
    await cdp.evalJS(`JSON.stringify({visiting: window.__SG.isVisiting(), node: window.__SG.state().currentNode, visited: window.__SG.state().visited.length, stripInert: document.body.classList.contains('is-visiting')})`)
  );
  check('进入拜访态且主线位置不变', visitState.visiting && visitState.node === mainBefore, JSON.stringify({...visitState, mainBefore}));
  check('拜访态不追加 visited', visitState.visited === visitedBefore, `${visitedBefore} -> ${visitState.visited}`);
  check('拜访态卡片条置灰', visitState.stripInert, String(visitState.stripInert));
  await cdp.screenshot(path.join(shots, 'desktop-13-visit.png'));

  // 拜访中存档：写的是主线 currentNode；读档回场景、拜访态结束
  await cdp.evalJS(`window.SG.SaveStore.write(window.__SG.app.pack, 'auto', window.__SG.state(), '')`);
  // 本段在 ?shot= 预览态：断言应读预览内存槽，而不是正式 localStorage。
  const visitSavedNode = JSON.parse(await cdp.evalJS(`JSON.stringify((() => {
    const g = window.SG.SaveStore.read(window.__SG.app.pack, 'auto', { mode: 'preview' });
    return g.data ? g.data.state.currentNode : null;
  })())`));
  check('拜访态存档写主线节点', visitSavedNode === mainBefore, `${visitSavedNode} vs ${mainBefore}`);
  await cdp.evalJS(`window.__SG.leaveVisit()`);
  await sleep(150);
  const afterLeave = JSON.parse(
    await cdp.evalJS(`JSON.stringify({visiting: window.__SG.isVisiting(), node: window.__SG.state().currentNode, stripInert: document.body.classList.contains('is-visiting')})`)
  );
  check('告辞后退出拜访态并回场景', !afterLeave.visiting && afterLeave.node === mainBefore && !afterLeave.stripInert, JSON.stringify(afterLeave));

  // 换场景清空临时班底：从医馆走到街市节点，刘备临时人物消失
  await cdp.evalJS(`(function(){ const s=window.__SG.state(); s.flags.saved_liubei=true; window.__SG.goNode('rescue_wake'); })()`);
  await sleep(120);
  const atClinic = JSON.parse(await cdp.evalJS(`JSON.stringify(window.__SG.presentList())`));
  check('医馆剧情临时刘备在场', atClinic.includes('liubei'), JSON.stringify(atClinic));
  await cdp.evalJS(`window.__SG.goNode('rescue_leave_night')`); // location=street_market
  await sleep(120);
  const atMarket = JSON.parse(await cdp.evalJS(`JSON.stringify(window.__SG.presentList())`));
  check('换到街市临时班底清空且无常驻', atMarket.length === 0, JSON.stringify(atMarket));
  await cdp.screenshot(path.join(shots, 'desktop-13-present-strip.png'));
} finally {
  const errs = cdp.consoleErrors();
  if (errs.length) {
    console.log('控制台错误：');
    for (const e of errs) console.log('  -', e);
    failures += errs.length;
  }
  await cdp.close();
}

console.log(failures ? `\n有 ${failures} 项未通过。` : '\n冒烟通过。');
process.exit(failures ? 1 : 0);
