/* 独立第三方 QA 验收：在场人物系统（严守真 / quality-lead）
 * 只读取与驱动页面，不修改任何产品代码。产物：build/qa-shots/
 * 运行：node tools/qa-acceptance.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'qa-shots');
fs.mkdirSync(shots, { recursive: true });
const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');

const cdp = await launch({ url: baseUrl + '?shot=intro_wake&instant=1', width: 1440, height: 900, port: 9371 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];

function record(id, name, pass, evidence = '') {
  const ok = !!pass;
  results.push({ id, name, pass: ok, evidence });
  console.log(`${ok ? 'PASS' : 'FAIL'} [${id}] ${name}${evidence ? ' :: ' + evidence : ''}`);
}
const S = (v) => (v == null ? '' : String(v));

async function ev(expr) { return cdp.evalJS(expr); }
async function evAsync(expr) { return cdp.evalJS(expr, true); }
async function evJson(expr) {
  const s = await cdp.evalJS(`JSON.stringify(${expr})`);
  return s == null ? null : JSON.parse(s);
}
async function waitFor(expr, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await ev(expr)) return true; } catch { /* nav */ }
    await sleep(100);
  }
  return false;
}
async function open(query = '', opts = {}) {
  if (opts.width) await cdp.setViewport(opts.width, opts.height, !!opts.mobile);
  await cdp.send('Page.navigate', { url: baseUrl + query });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode !== 'title'`);
  await sleep(opts.wait ?? 320);
}
async function gotoTitle() {
  await cdp.send('Page.navigate', { url: baseUrl });
  await waitFor(`document.readyState === 'complete' && window.__SG && window.__SG.app.mode === 'title'`);
  await sleep(200);
}
async function shot(name) { await cdp.screenshot(path.join(shots, name)); }
async function digit(n) {
  const code = 'Digit' + n, vk = 48 + n;
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: String(n), code, text: String(n), windowsVirtualKeyCode: vk });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: String(n), code, windowsVirtualKeyCode: vk });
}

/** 走救人线（真实选择置位 saved_liubei），再进入医馆 rescue_wake 触发 present。 */
async function setupClinicWithLiubei() {
  await open('?shot=first_choice&instant=1');
  await ev(`window.__SG.choose(0)`);
  await sleep(70);
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await sleep(70);
  await ev(`window.__SG.goNode('rescue_wake')`);
  await sleep(140);
}
async function openLiubeiMenu() {
  await ev(`document.querySelector('.present-card[data-char="liubei"]').click()`);
  await sleep(110);
}
async function closeModal() {
  await ev(`document.getElementById('modal-close').click()`);
  await sleep(80);
}

try {
  /* ==================== A. 核心玩法真实性 ==================== */

  // ---- A1 医馆卡片条：医者 + 带伤刘备、wounded 立绘、状态小字 ----
  await setupClinicWithLiubei();
  const a1 = await evJson(`(() => {
    const el = document.getElementById('present-strip');
    const cards = [...el.querySelectorAll('.present-card')];
    const l = cards.find(c => c.dataset.char === 'liubei');
    const d = cards.find(c => c.dataset.char === 'doctor');
    const img = l && l.querySelector('img');
    return {
      hidden: el.hidden,
      chars: window.__SG.presentList(),
      cardCount: cards.length,
      order: cards.map(c => c.dataset.char),
      liubeiLabel: l && l.querySelector('.present-card__label') && l.querySelector('.present-card__label').textContent,
      doctorLabel: d && d.querySelector('.present-card__label') && d.querySelector('.present-card__label').textContent,
      liubeiPortrait: img ? img.getAttribute('src') : null,
      liubeiLoaded: img ? (img.complete && img.naturalWidth > 0) : false,
      node: window.__SG.app.node.id,
      location: window.__SG.state().location,
      saved: !!window.__SG.state().flags.saved_liubei
    };
  })()`);
  await shot('a1-clinic-strip-desktop.png');
  record('A1a', '医馆出现医者+带伤刘备两张卡',
    a1.chars.includes('doctor') && a1.chars.includes('liubei') && a1.cardCount === 2,
    `order=${a1.order.join(',')} node=${a1.node} loc=${a1.location} saved=${a1.saved}`);
  record('A1b', '刘备立绘为 wounded 变体且已加载',
    /wounded/i.test(S(a1.liubeiPortrait)) && a1.liubeiLoaded,
    `src=${a1.liubeiPortrait} loaded=${a1.liubeiLoaded}`);
  record('A1c', '状态小字正确（医者=坐堂医者 / 刘备=重伤卧榻）',
    a1.doctorLabel === '坐堂医者' && a1.liubeiLabel === '重伤卧榻',
    `医者=${a1.doctorLabel} 刘备=${a1.liubeiLabel}`);

  // ---- A2 点刘备卡：人物菜单三项 + 四项通用关系动作（先给一件礼物，否则按规格送礼按钮会禁用） ----
  await ev(`(function(){ window.__SG.state().items.medicine = 1; window.__SG.renderPresentStrip(); })()`);
  await sleep(60);
  await openLiubeiMenu();
  const a2 = await evJson(`(() => {
    const btns = [...document.querySelectorAll('#modal-body [data-act]')].map(b => ({
      act: b.dataset.act,
      bond: b.dataset.bond || '',
      label: (b.querySelector('span') || b).textContent.trim(),
      note: (b.querySelector('small') || {}).textContent || '',
      disabled: b.disabled,
    }));
    return { modalHidden: document.getElementById('modal').hidden, title: document.getElementById('modal-title').textContent, btns, modalOpen: window.__SG.app.modalOpen };
  })()`);
  await shot('a2-character-menu.png');
  const acts = a2.btns.map((b) => b.act);
  const bonds = a2.btns.filter((b) => b.act === 'bond');
  const betroth = a2.btns.find((b) => b.bond === 'betroth');
  record('A2', '点刘备卡弹出菜单：聊天/送礼/详情 + 拜师/结拜/义父/提亲四项，同性提亲禁用',
    !a2.modalHidden && a2.title.includes('刘备') && ['talk', 'gift', 'detail'].every((x) => acts.includes(x))
      && bonds.length === 4 && !!betroth && betroth.disabled,
    `title=${a2.title} acts=${acts.join(',')} betroth=${betroth ? betroth.disabled : 'missing'}`);

  // ---- A2b 服务性角色（医者）不出现通用关系动作 ----
  await closeModal();
  await ev(`document.querySelector('.present-card[data-char="doctor"]').click()`);
  await sleep(110);
  const a2b = await evJson(`(() => {
    const btns = [...document.querySelectorAll('#modal-body [data-act]')];
    return { title: document.getElementById('modal-title').textContent, bonds: btns.filter(b => b.dataset.act === 'bond').length, acts: btns.map(b => b.dataset.act) };
  })()`);
  await closeModal();
  record('A2b', '服务性角色（医者）菜单不出现通用关系动作',
    a2b.title.includes('医者') && a2b.bonds === 0 && a2b.acts.includes('talk'),
    JSON.stringify(a2b));

  // ---- A2c 好感不足不是禁用：按钮仍可点，按钮下方写明当前/门槛 ----
  await openLiubeiMenu();
  const a2c = await evJson(`(() => {
    const b = [...document.querySelectorAll('#modal-body [data-act="bond"]')].find(x => x.dataset.bond === 'adopt');
    return b ? { disabled: b.disabled, note: (b.querySelector('small') || {}).textContent || '', friend: window.__SG.state().relations.liubei.friendliness } : null;
  })()`);
  await closeModal();
  record('A2c', '好感不足时义父按钮仍可点（由对方婉拒），并显示友好度进度',
    !!a2c && !a2c.disabled && a2c.note.includes('友好') && a2c.note.includes('50'),
    JSON.stringify(a2c));

  // ---- A3 聊天：拜访态 / 告辞 / 存档安全 / 不追加 visited / 数字键交给拜访链 ----
  await closeModal();
  await openLiubeiMenu();
  const mainNode = await ev(`window.__SG.state().currentNode`);
  const visitedBefore = await evJson(`window.__SG.state().visited.length`);
  await ev(`document.querySelector('#modal-body [data-act="talk"]').click()`);
  await sleep(140);
  const v0 = await evJson(`({ visiting: window.__SG.isVisiting(), node: window.__SG.app.node.id, main: window.__SG.state().currentNode, visited: window.__SG.state().visited.length, inert: document.body.classList.contains('is-visiting') })`);
  await shot('a3-visit-entrance.png');
  record('A3a', '聊天进入 talk_liubei_clinic_1 拜访态，主线位置不变、不追加 visited、卡片条置灰',
    v0.visiting && v0.node === 'talk_liubei_clinic_1' && v0.main === mainNode && v0.visited === visitedBefore && v0.inert,
    JSON.stringify({ ...v0, mainNode, visitedBefore }));

  await ev(`window.__SG.finishTyping(); window.__SG.advance()`);
  await sleep(130);
  const v1 = await ev(`window.__SG.app.node.id`);
  await digit(1);
  await sleep(160);
  const v2 = await ev(`window.__SG.app.node.id`);
  record('A3b', '聊天链可推进，拜访态数字键 1 交给拜访链选项（问伤势）',
    v1 === 'talk_liubei_clinic_2' && v2 === 'talk_liubei_ask_wound',
    `${v1} ->(key1) ${v2}`);

  await ev(`window.__SG.finishTyping(); window.__SG.advance()`);
  await sleep(130);
  const v3 = await ev(`window.__SG.app.node.id`);
  const hasLeave = await ev(`!!document.querySelector('.visit-leave')`);
  record('A3c', '抵达 visitEnd 叶子 talk_liubei_clinic_end 且有【告辞】按钮',
    v3 === 'talk_liubei_clinic_end' && hasLeave,
    `node=${v3} leaveBtn=${hasLeave}`);

  await ev(`window.SG.SaveStore.write(window.__SG.app.pack, 'auto', window.__SG.state(), 'qa-visit')`);
  // 本段由 ?shot= 进入预览态：断言读预览内存槽，而不是正式 localStorage。
  const savedNode = await evJson(`(() => {
    const g = window.SG.SaveStore.read(window.__SG.app.pack, 'auto', { mode: 'preview' });
    return g.data ? g.data.state.currentNode : null;
  })()`);
  record('A3d', '拜访态自动存档写的是主线 currentNode（非聊天节点）',
    savedNode === mainNode, `saved=${savedNode} main=${mainNode}`);

  await ev(`window.__SG.leaveVisit()`);
  await sleep(150);
  const afterLeave = await evJson(`(() => ({
    visiting: window.__SG.isVisiting(), node: window.__SG.app.node.id,
    main: window.__SG.state().currentNode, visited: window.__SG.state().visited.length,
    inert: document.body.classList.contains('is-visiting'),
    cardsClickable: [...document.querySelectorAll('.present-card')].every(b => b.tabIndex === 0)
  }))()`);
  await shot('a3-after-leave.png');
  record('A3e', '告辞后回原场景节点、卡片条恢复可点、visited 未增加',
    !afterLeave.visiting && afterLeave.node === mainNode && afterLeave.main === mainNode && !afterLeave.inert && afterLeave.cardsClickable && afterLeave.visited === visitedBefore,
    JSON.stringify(afterLeave));

  // ---- A4 送礼：清单 / removeItem / 好感 / once 防刷 ----
  await ev(`(function(){ const s = window.__SG.state(); s.items.medicine = 2; s.items.fruit_gift = 1; window.__SG.renderPresentStrip(); })()`);
  await sleep(80);
  await openLiubeiMenu();
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(130);
  const gifts1 = await evJson(`[...document.querySelectorAll('.gift-row')].map(b => b.dataset.item)`);
  await shot('a4-gift-list.png');
  record('A4a', '背包有物品时列出可送礼清单（medicine + fruit_gift）',
    gifts1.includes('medicine') && gifts1.includes('fruit_gift'), `gifts=${gifts1.join(',')}`);

  const beforeGift = await evJson(`({ med: window.__SG.state().items.medicine || 0, friend: (window.__SG.state().relations.liubei||{}).friendliness || 0, familiar: (window.__SG.state().relations.liubei||{}).familiarity || 0, log: window.__SG.state().log.length })`);
  await ev(`document.querySelector('.gift-row[data-item="medicine"]').click()`);
  await sleep(110);
  const confirmShown = await ev(`!document.getElementById('confirm').hidden`);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(220);
  const afterGift = await evJson(`({ med: window.__SG.state().items.medicine || 0, friend: (window.__SG.state().relations.liubei||{}).friendliness || 0, familiar: (window.__SG.state().relations.liubei||{}).familiarity || 0, flag: !!window.__SG.state().flags.gift_liubei_medicine, log: window.__SG.state().log.length, menuBack: !!document.querySelector('#modal-body [data-act="gift"]') })`);
  await shot('a4-gift-after-once.png');
  record('A4b', '送 medicine：二次确认后 removeItem -1、友好 +8、熟悉 +1、置 once 标记',
    confirmShown && afterGift.med === beforeGift.med - 1 && afterGift.friend === beforeGift.friend + 8 && afterGift.familiar === beforeGift.familiar + 1 && afterGift.flag && afterGift.menuBack,
    `before=${JSON.stringify(beforeGift)} after=${JSON.stringify(afterGift)}`);

  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(120);
  const gifts2 = await evJson(`[...document.querySelectorAll('.gift-row')].map(b => b.dataset.item)`);
  record('A4c', 'once 礼物送过后不再出现（防刷），可重复礼物仍在',
    !gifts2.includes('medicine') && gifts2.includes('fruit_gift'), `giftsAfter=${gifts2.join(',')}`);

  // ---- A5 查看详情：纯展示不改状态 ----
  await closeModal();
  await openLiubeiMenu();
  const snapBefore = await ev(`JSON.stringify(window.__SG.state())`);
  await ev(`document.querySelector('#modal-body [data-act="detail"]').click()`);
  await sleep(130);
  const detail = await evJson(`(() => {
    const img = document.querySelector('.present-detail__portrait img');
    const bars = [...document.querySelectorAll('.present-bar__v')].map(e => e.textContent);
    return { hasImg: !!img, src: img ? img.getAttribute('src') : null, imgLoaded: img ? (img.complete && img.naturalWidth > 0) : false,
      desc: document.querySelector('.present-detail__desc') && document.querySelector('.present-detail__desc').textContent, bars };
  })()`);
  await shot('a5-detail.png');
  await closeModal();
  const snapAfter = await ev(`JSON.stringify(window.__SG.state())`);
  record('A5a', '详情显示 wounded 大立绘+简介+两条好感条',
    detail.hasImg && /wounded/i.test(S(detail.src)) && detail.imgLoaded && !!S(detail.desc).length && detail.bars.length === 2,
    JSON.stringify({ src: detail.src, loaded: detail.imgLoaded, descLen: S(detail.desc).length, bars: detail.bars }));
  record('A5b', '查看详情前后 state（vars/relations/items/flags/visited）完全不变',
    snapBefore === snapAfter, snapBefore === snapAfter ? '快照一致' : '快照发生变化');

  // ---- A6 场景隔离：换到街市临时卡消失 ----
  await ev(`window.__SG.goNode('rescue_leave_night')`);
  await sleep(150);
  const a6 = await evJson(`({ chars: window.__SG.presentList(), cards: document.querySelectorAll('.present-card').length, loc: window.__SG.state().location, temp: window.__SG.state().presentTemp })`);
  await shot('a6-market-no-strip.png');
  record('A6', '离开医馆到街市，刘备临时卡消失且街市无常驻人物',
    a6.chars.length === 0 && a6.cards === 0 && a6.loc === 'street_market',
    `chars=${a6.chars.join(',')} loc=${a6.loc}`);

  // ---- A7 数字键冲突：三种模态期间屏蔽主线，关闭后恢复 ----
  // rescue_choice 自身无 location 字段，需先回到 clinic 场景才有常驻人物
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await sleep(70);
  await ev(`window.__SG.goNode('rescue_choice')`);
  await sleep(140);
  await ev(`(function(){ window.__SG.state().items.wine_gift = 1; window.__SG.renderPresentStrip(); })()`);
  await sleep(80);
  const mainChoiceNode = await ev(`window.__SG.state().currentNode`);
  // 人物菜单
  await ev(`window.__SG.openCharacterMenu(window.__SG.app.presentEntries[0])`);
  await sleep(100);
  await digit(1);
  await sleep(120);
  const afterMenuKey = await ev(`window.__SG.state().currentNode`);
  record('A7a', '人物菜单打开时按 1 不推进主线',
    mainChoiceNode === 'rescue_choice' && afterMenuKey === mainChoiceNode, `${mainChoiceNode} -> ${afterMenuKey}`);
  // 送礼模态
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(110);
  await digit(1);
  await sleep(110);
  const afterGiftKey = await ev(`window.__SG.state().currentNode`);
  record('A7b', '送礼模态打开时按 1 不推进主线',
    afterGiftKey === mainChoiceNode, `${mainChoiceNode} -> ${afterGiftKey}`);
  await shot('a7-gift-modal-numberkey.png');
  // 详情模态
  await closeModal();
  await ev(`window.__SG.openCharacterMenu(window.__SG.app.presentEntries[0])`);
  await sleep(90);
  await ev(`document.querySelector('#modal-body [data-act="detail"]').click()`);
  await sleep(110);
  await digit(1);
  await sleep(110);
  const afterDetailKey = await ev(`window.__SG.state().currentNode`);
  record('A7c', '详情模态打开时按 1 不推进主线',
    afterDetailKey === mainChoiceNode, `${mainChoiceNode} -> ${afterDetailKey}`);
  // 关闭后恢复（详情→人物菜单→整层：逐级退出，直到模态真的消失）
  await closeModal();
  if (await ev(`window.__SG.app.modalOpen`)) await closeModal();
  await sleep(80);
  await digit(1);
  await sleep(180);
  const afterRestore = await ev(`window.__SG.state().currentNode`);
  record('A7d', '关闭模态后主线数字键恢复正常（按 1 选择救人线第一个选项）',
    afterRestore !== mainChoiceNode, `${mainChoiceNode} -> ${afterRestore}`);

  /* ==================== B. 边界与回归 ==================== */

  // ---- B8 拦官军线：saved_liubei 不成立，医馆无刘备卡 ----
  await open('?shot=first_choice&instant=1');
  await ev(`window.__SG.choose(1)`);
  await sleep(100);
  const confrontFlag = await ev(`!!window.__SG.state().flags.saved_liubei`);
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await sleep(70);
  await ev(`window.__SG.goNode('rescue_wake')`);
  await sleep(130);
  const b8 = await evJson(`({ chars: window.__SG.presentList(), saved: !!window.__SG.state().flags.saved_liubei })`);
  await shot('b8-confront-no-liubei.png');
  record('B8', '拦官军线（刘备死）saved_liubei 不成立，医馆无刘备卡（showIf 生效）',
    confrontFlag === false && b8.saved === false && !b8.chars.includes('liubei') && b8.chars.includes('doctor'),
    `flag=${confrontFlag} chars=${b8.chars.join(',')}`);

  // ---- B9 送完后：囊中羞涩 / 无负数 ----
  await ev(`(function(){ const s = window.__SG.state(); s.flags.saved_liubei = true; s.items.medicine = 1; s.items.fruit_gift = 0; window.__SG.goNode('rescue_clinic'); window.__SG.goNode('rescue_wake'); window.__SG.renderPresentStrip(); })()`);
  await sleep(140);
  await openLiubeiMenu();
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(110);
  const b9list = await evJson(`[...document.querySelectorAll('.gift-row')].map(b => b.dataset.item)`);
  await ev(`document.querySelector('.gift-row[data-item="medicine"]').click()`);
  await sleep(100);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(200);
  const b9 = await evJson(`(() => {
    const gb = document.querySelector('#modal-body [data-act="gift"]');
    return { med: window.__SG.state().items.medicine, fruit: window.__SG.state().items.fruit_gift || 0,
      giftDisabled: gb ? gb.disabled : null, giftText: gb ? gb.textContent.trim() : null };
  })()`);
  await shot('b9-gift-empty.png');
  record('B9a', '送完最后一件的物品数量截断到 0，不出现负数',
    b9.med === 0 && b9.fruit === 0, `medicine=${b9.med} fruit=${b9.fruit}`);
  record('B9b', '无货可送时送礼按钮禁用并显示「囊中羞涩」',
    b9.giftDisabled === true && S(b9.giftText).includes('囊中羞涩'), JSON.stringify(b9));

  // ---- B10 拜访态中途返回标题再进游戏 ----
  // 本用例断言正式 localStorage 与标题「继续上次」，改用无参数入口重建场景；
  // ?shot= 预览态的存档只在内存，不能拿来验证正式槽位。
  await gotoTitle();
  await ev(`localStorage.clear()`);
  await ev(`document.getElementById('title-start').click()`);
  await sleep(140);
  await ev(`document.getElementById('creation-start').click()`);
  await sleep(320);
  await ev(`(function(){ const s = window.__SG.state(); s.flags.saved_liubei = true; window.__SG.goNode('rescue_clinic'); window.__SG.goNode('rescue_wake'); })()`);
  await sleep(160);
  await ev(`window.__SG.startVisit(window.__SG.app.presentEntries.find(e => e.char === 'liubei'))`);
  await sleep(120);
  const b10Main = await ev(`window.__SG.state().currentNode`);
  await ev(`document.getElementById('function-btn').click()`);
  await sleep(90);
  await ev(`document.querySelector('#function-menu [data-action="title"]').click()`);
  await sleep(110);
  const b10Confirm = await ev(`!document.getElementById('confirm').hidden`);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(220);
  const b10Title = await evJson(`({ mode: window.__SG.app.mode, visiting: window.__SG.isVisiting(), hasContinue: !document.getElementById('title-continue').disabled, visitingClass: document.body.classList.contains('is-visiting') })`);
  const b10Auto = await evJson(`(() => {
    const raw = [...Object.keys(localStorage)].filter((k) => /sanguo\.web\.save\.v2\..*\.auto$/.test(k)).map((k) => localStorage.getItem(k))[0];
    return raw ? JSON.parse(raw).state.currentNode : null;
  })()`);
  await shot('b10-return-title.png');
  record('B10a', '拜访态返回标题：退出拜访态、自动存档仍写主线节点',
    b10Confirm && b10Title.mode === 'title' && !b10Title.visiting && !b10Title.visitingClass && b10Auto === b10Main,
    `title=${JSON.stringify(b10Title)} auto=${b10Auto} main=${b10Main}`);
  await ev(`document.getElementById('title-continue').click()`);
  await sleep(280);
  const b10Resume = await evJson(`({ mode: window.__SG.app.mode, node: window.__SG.app.node.id, visiting: window.__SG.isVisiting() })`);
  await shot('b10-resumed-game.png');
  record('B10b', '再进游戏停在主线场景节点而非聊天节点',
    b10Resume.mode === 'game' && b10Resume.node === b10Main && !b10Resume.visiting,
    JSON.stringify(b10Resume));

  // ---- B11 旧存档兼容：无 presentTemp 字段 ----
  await open('?shot=rescue_clinic&instant=1');
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await sleep(90);
  // 本用例验证「正式槽位中的旧档」可读；临时切回正式存储视图再操作 localStorage。
  await ev(`window.__SG.debugSetPreview(false)`);
  const b11prep = await evJson(`(() => {
    const pack = window.__SG.app.pack, st = window.__SG.state();
    const d = JSON.parse(window.SG.SaveStore.exportText(pack, st));
    delete d.state.presentTemp;
    localStorage.setItem(window.SG.SaveStore.keyFor(pack, 1), JSON.stringify(d));
    return { hadField: 'presentTemp' in d.state, node: d.state.currentNode, loc: d.state.location };
  })()`);
  await ev(`document.getElementById('function-btn').click()`);
  await sleep(90);
  await ev(`document.querySelector('#function-menu [data-action="load"]').click()`);
  await sleep(130);
  await ev(`document.querySelector('.slot [data-act="load"][data-slot="1"]').click()`);
  await sleep(100);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(280);
  const b11 = await evJson(`({ mode: window.__SG.app.mode, node: window.__SG.app.node.id, chars: window.__SG.presentList(), temp: window.__SG.state().presentTemp })`);
  await shot('b11-old-save.png');
  record('B11', '无 presentTemp 字段的旧档可正常导入：不报错、无临时人物、常驻人物正常',
    b11prep.hadField === false && b11.mode === 'game' && b11.chars.includes('doctor') && !b11.chars.includes('liubei'),
    `prep=${JSON.stringify(b11prep)} loaded=${JSON.stringify(b11)}`);

  // ---- B12 主线走通：标题→创建→救人→桃园结局 ----
  await gotoTitle();
  await ev(`localStorage.clear()`);
  await sleep(150);
  await ev(`document.getElementById('title-start').click()`);
  await sleep(150);
  await ev(`document.getElementById('creation-start').click()`);
  await sleep(300);
  const b12 = await evAsync(`(async () => {
    const sg = window.__SG;
    const nap = ms => new Promise(r => setTimeout(r, ms));
    const trace = [];
    let stuck = 0, last = '';
    for (let i = 0; i < 3000; i++) {
      if (sg.app.mode === 'ending') return { ok: true, i, tail: trace.slice(-20) };
      if (sg.app.confirmOpen) { document.getElementById('confirm-ok').click(); await nap(20); continue; }
      if (sg.app.modalOpen) { document.getElementById('modal-close').click(); await nap(20); continue; }
      if (sg.app.beat) { await nap(360); continue; } // 纯演出节点靠自身计时自动翻页，advance 会被忽略
      if (sg.app.typing) { sg.finishTyping(); await nap(20); continue; }
      if (sg.app.engine && sg.app.engine.pendingChallenge) { sg.advance(); await nap(25); continue; } // 挑战结果 deferGoto
      const n = sg.app.node;
      if (!n) { await nap(20); continue; }
      if (trace.length === 0 || trace[trace.length - 1] !== n.id) trace.push(n.id);
      if (n.id === last) stuck++; else { stuck = 0; last = n.id; }
      if (stuck > 120) return { ok: false, stuckAt: n.id, i, tail: trace.slice(-20) };
      if (n.ending) {
        const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('落款'));
        if (b) { b.click(); await nap(90); continue; }
      }
      const chBtn = document.querySelector('.challenge__options .choice');
      if (chBtn && !chBtn.disabled) { chBtn.click(); await nap(120); continue; }
      const visible = [...document.querySelectorAll('#choice-actions .choice, #narration-actions .choice, #dialogue-actions .choice')].filter(b => !b.disabled);
      if (visible.length) { visible[0].click(); await nap(25); continue; }
      // 有 entrances 的节点（涿县城 hub）选项渲染成场景招牌，不在 narration-actions 里
      const signs = (sg.app.choiceButtons || []).filter(b => !b.disabled && b.classList.contains('entrance-sign'));
      if (signs.length) { signs[0].click(); await nap(25); continue; }
      if (n.next) { sg.advance(); await nap(25); continue; }
      await nap(25);
    }
    return { ok: false, reason: 'iterations', node: sg.app.node && sg.app.node.id, tail: trace.slice(-20) };
  })()`);
  await shot('b12-ending.png');
  record('B12', '标题→创建→救人→桃园结局完整走通',
    b12 && b12.ok === true, JSON.stringify(b12));

  /* ==================== C. 三端布局 ==================== */
  for (const [w, h, mobile, tag] of [[1440, 900, false, 'desktop'], [390, 844, true, 'mobile'], [844, 390, true, 'landscape']]) {
    await open('?shot=first_choice&instant=1', { width: w, height: h, mobile });
    await ev(`(function(){ const s = window.__SG.state(); s.flags.saved_liubei = true; window.__SG.goNode('rescue_clinic'); window.__SG.goNode('rescue_wake'); })()`);
    await sleep(260);
    const L = await evJson(`(() => {
      const el = document.getElementById('present-strip');
      const sr = el.getBoundingClientRect();
      const cards = [...el.querySelectorAll('.present-card')].map(c => { const r = c.getBoundingClientRect(); return { char: c.dataset.char, x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
      const dp = document.getElementById('dialogue-panel');
      const dr = dp.hidden ? null : dp.getBoundingClientRect();
      const np = document.getElementById('narration-panel');
      const nr = np.hidden ? null : np.getBoundingClientRect();
      const lab = document.querySelector('.present-card__label');
      const nm = document.querySelector('.present-card__name');
      return {
        hidden: el.hidden, cards,
        strip: { x: sr.x, y: sr.y, right: sr.right, bottom: sr.bottom },
        dialogue: dr ? { x: dr.x, y: dr.y, right: dr.right, bottom: dr.bottom } : null,
        narration: nr ? { x: nr.x, y: nr.y, right: nr.right, bottom: nr.bottom } : null,
        scrollX: document.documentElement.scrollWidth - innerWidth,
        scrollY: document.documentElement.scrollHeight - innerHeight,
        vw: innerWidth, vh: innerHeight,
        labelDisplay: lab ? getComputedStyle(lab).display : null,
        labelFont: lab ? getComputedStyle(lab).fontSize : null,
        nameText: nm ? nm.textContent : null,
        nameFont: nm ? getComputedStyle(nm).fontSize : null
      };
    })()`);
    await shot(`c13-${tag}-strip.png`);
    const inScreen = L.cards.every((c) => c.x >= -0.5 && c.y >= -0.5 && c.right <= L.vw + 0.5 && c.bottom <= L.vh + 0.5);
    const touchOk = L.cards.every((c) => c.w >= 44 && c.h >= 44);
    const overlap = (a, b) => a && b && !(a.right <= b.x || a.x >= b.right || a.bottom <= b.y || a.y >= b.bottom);
    const noOverlap = !overlap(L.strip, L.dialogue) && !overlap(L.strip, L.narration);
    record(`C13-${tag}-a`, `${w}×${h} 卡片条在屏内、不溢出、页面无滚动`,
      !L.hidden && L.cards.length === 2 && inScreen && L.scrollX <= 0 && L.scrollY <= 0,
      `cards=${L.cards.length} inScreen=${inScreen} scroll=${L.scrollX}/${L.scrollY}`);
    record(`C13-${tag}-b`, `${w}×${h} 卡片点击区≥44×44px`,
      touchOk, L.cards.map((c) => `${c.char}:${c.w.toFixed(0)}×${c.h.toFixed(0)}`).join(' '));
    record(`C13-${tag}-c`, `${w}×${h} 卡片条不遮挡对话卡/旁白卡`,
      noOverlap, `strip=${JSON.stringify(L.strip)} dialogue=${JSON.stringify(L.dialogue)} narration=${JSON.stringify(L.narration)}`);
    record(`C13-${tag}-d`, `${w}×${h} 卡片文字可读（名字/状态）`,
      !!S(L.nameText).length && parseFloat(L.nameFont) > 0 && (L.labelDisplay === 'none' || parseFloat(L.labelFont) > 0),
      `name=${L.nameText}(${L.nameFont}) labelDisplay=${L.labelDisplay} labelFont=${L.labelFont}`);
  }

  /* ==================== E. 额外边界（实现者 happy path 之外） ==================== */

  // E1 送礼二次确认点取消：不扣物品 / 不加好感 / 不置 flag
  await setupClinicWithLiubei();
  await ev(`(function(){ const s = window.__SG.state(); s.items.medicine = 1; s.items.fruit_gift = 0; window.__SG.renderPresentStrip(); })()`);
  await sleep(80);
  await openLiubeiMenu();
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(100);
  const e1Before = await evJson(`({ med: window.__SG.state().items.medicine || 0, friend: (window.__SG.state().relations.liubei||{}).friendliness || 0, flag: !!window.__SG.state().flags.gift_liubei_medicine })`);
  await ev(`document.querySelector('.gift-row[data-item="medicine"]').click()`);
  await sleep(100);
  await ev(`document.getElementById('confirm-cancel').click()`);
  await sleep(150);
  const e1After = await evJson(`({ med: window.__SG.state().items.medicine || 0, friend: (window.__SG.state().relations.liubei||{}).friendliness || 0, flag: !!window.__SG.state().flags.gift_liubei_medicine })`);
  record('E1', '送礼确认点「取消」不扣物品、不加好感、不置 once 标记',
    JSON.stringify(e1Before) === JSON.stringify(e1After), `before=${JSON.stringify(e1Before)} after=${JSON.stringify(e1After)}`);

  // E2 去重：常驻 + 剧情临时同 char，剧情临时胜出且只一张卡
  await setupClinicWithLiubei();
  await ev(`(function(){ const s = window.__SG.state(); s.presentTemp.characters.push({ char: 'doctor', label: '临时坐堂', talkNode: 'talk_doctor_clinic_1', order: 5 }); window.__SG.renderPresentStrip(); })()`);
  await sleep(110);
  const e2 = await evJson(`({ chars: window.__SG.presentList(), labels: [...document.querySelectorAll('.present-card')].map(c => { const l = c.querySelector('.present-card__label'); return l ? l.textContent : null; }) })`);
  record('E2', '常驻+剧情同 id 去重：剧情临时胜出且只出现一张卡',
    e2.chars.filter((c) => c === 'doctor').length === 1 && e2.labels.includes('临时坐堂'), JSON.stringify(e2));

  // E3 showIf 实时重算：flag 翻转即时增删卡片
  await setupClinicWithLiubei();
  const e3a = await ev(`window.__SG.presentList().includes('liubei')`);
  await ev(`(function(){ window.__SG.state().flags.saved_liubei = false; window.__SG.renderPresentStrip(); })()`);
  await sleep(100);
  const e3b = await ev(`window.__SG.presentList().includes('liubei')`);
  await ev(`(function(){ window.__SG.state().flags.saved_liubei = true; window.__SG.renderPresentStrip(); })()`);
  await sleep(100);
  const e3c = await ev(`window.__SG.presentList().includes('liubei')`);
  record('E3', 'showIf 每次渲染实时求值：flag 翻转即时增删刘备卡',
    e3a && !e3b && e3c, `${e3a} -> ${e3b} -> ${e3c}`);

  // E4a 关闭详情的返回路径（规格 §3.2 / §4.4：关详情回人物菜单，再关才关整层）
  await setupClinicWithLiubei();
  await ev(`(function(){ window.__SG.state().items.medicine = 1; window.__SG.renderPresentStrip(); })()`);
  await sleep(60);
  await openLiubeiMenu();
  await ev(`document.querySelector('#modal-body [data-act="detail"]').click()`);
  await sleep(100);
  const e4detail = await evJson(`({ modalOpen: window.__SG.app.modalOpen, detail: !!document.querySelector('#modal-body .present-detail'), bars: document.querySelectorAll('#modal-body .present-bar').length })`);
  await closeModal();
  const e4a = await evJson(`({ modalOpen: window.__SG.app.modalOpen, menuBack: !!document.querySelector('#modal-body [data-act="talk"]') && !!document.querySelector('#modal-body [data-act="detail"]') })`);
  await closeModal();
  const e4shut = await evJson(`({ modalOpen: window.__SG.app.modalOpen, bodyLen: document.getElementById('modal-body').innerHTML.length, hidden: document.getElementById('modal').hidden })`);
  record('E4a', '关闭详情回人物菜单，再关一次才关整层（规格 §3.2/§4.4）',
    e4detail.modalOpen && e4detail.detail && e4detail.bars === 2 && e4a.modalOpen && e4a.menuBack && !e4shut.modalOpen && e4shut.hidden && e4shut.bodyLen === 0,
    `detail=${JSON.stringify(e4detail)} back=${JSON.stringify(e4a)} shut=${JSON.stringify(e4shut)}`);

  // E4b 拜访态 Esc = 告辞
  await openLiubeiMenu();
  await ev(`document.querySelector('#modal-body [data-act="talk"]').click()`);
  await sleep(100);
  const e4before = await ev(`window.__SG.isVisiting()`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(160);
  const e4after = await ev(`window.__SG.isVisiting()`);
  record('E4b', '拜访态按 Esc 等于告辞、退出拜访态', e4before && !e4after, `${e4before} -> ${e4after}`);

  // E5 拜访态中途读档：结束拜访、回主线场景节点
  await setupClinicWithLiubei();
  const e5main = await ev(`window.__SG.state().currentNode`);
  await ev(`window.SG.SaveStore.write(window.__SG.app.pack, '2', window.__SG.state(), 'qa-e5')`);
  await ev(`window.__SG.startVisit(window.__SG.app.presentEntries.find(e => e.char === 'liubei'))`);
  await sleep(100);
  await ev(`document.getElementById('function-btn').click()`);
  await sleep(80);
  await ev(`document.querySelector('#function-menu [data-action="load"]').click()`);
  await sleep(120);
  await ev(`document.querySelector('.slot [data-act="load"][data-slot="2"]').click()`);
  await sleep(100);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(280);
  const e5 = await evJson(`({ mode: window.__SG.app.mode, node: window.__SG.app.node.id, visiting: window.__SG.isVisiting(), main: '${e5main}' })`);
  record('E5', '拜访态中途读档：结束拜访态并回到存档主线场景节点',
    e5.mode === 'game' && e5.node === e5main && !e5.visiting, JSON.stringify(e5));

  // E6 player 误写进在场项应被过滤
  await setupClinicWithLiubei();
  await ev(`(function(){ window.__SG.state().presentTemp.characters.push({ char: 'player' }); window.__SG.renderPresentStrip(); })()`);
  await sleep(100);
  const e6 = await ev(`window.__SG.presentList()`);
  record('E6', '在场项误写 player 被过滤，不显示自己的卡片',
    !e6.includes('player'), `chars=${e6.join(',')}`);

  // E7 无效 portrait 变体兜底到角色默认立绘
  await ev(`(function(){ const s = window.__SG.state(); const li = s.presentTemp.characters.find(x => x.char === 'liubei'); if (li) li.portrait = '__nonexistent__'; window.__SG.renderPresentStrip(); })()`);
  await sleep(110);
  const e7 = await evJson(`(() => { const c = document.querySelector('.present-card[data-char="liubei"]'); const img = c && c.querySelector('img'); return { hasImg: !!img, src: img ? img.getAttribute('src') : null, medallion: !!(c && c.querySelector('.medallion')) }; })()`);
  record('E7', '在场项 portrait 写无效变体时兜底到默认立绘（不报错）',
    e7.hasImg && /young/.test(S(e7.src)), JSON.stringify(e7));

  // E8 手机竖屏真实触摸卡片打开菜单
  await open('?shot=first_choice&instant=1', { width: 390, height: 844, mobile: true });
  await ev(`(function(){ const s = window.__SG.state(); s.flags.saved_liubei = true; window.__SG.goNode('rescue_clinic'); window.__SG.goNode('rescue_wake'); })()`);
  await sleep(220);
  const tapPt = await evJson(`(() => { const c = document.querySelector('.present-card[data-char="liubei"]'); const b = c.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tapPt.x, y: tapPt.y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  await sleep(40);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(170);
  const e8 = await evJson(`({ modalOpen: window.__SG.app.modalOpen, title: document.getElementById('modal-title').textContent })`);
  await shot('e8-mobile-touch-menu.png');
  record('E8', '手机竖屏真实触摸刘备卡可打开人物菜单',
    e8.modalOpen && e8.title.includes('刘备'), JSON.stringify(e8));

  // E9 键盘聚焦 + Enter 激活卡片
  await open('?shot=first_choice&instant=1', { width: 1440, height: 900 });
  await ev(`(function(){ const s = window.__SG.state(); s.flags.saved_liubei = true; window.__SG.goNode('rescue_clinic'); window.__SG.goNode('rescue_wake'); })()`);
  await sleep(190);
  await ev(`document.querySelector('.present-card[data-char="liubei"]').focus()`);
  const focused = await ev(`document.activeElement && document.activeElement.dataset.char`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await sleep(180);
  const e9 = await evJson(`({ modalOpen: window.__SG.app.modalOpen, title: document.getElementById('modal-title').textContent })`);
  await shot('e9-keyboard-menu.png');
  record('E9', '卡片可键盘聚焦且 Enter 激活（键盘无障碍）',
    focused === 'liubei' && e9.modalOpen && e9.title.includes('刘备'), `focus=${focused} ${JSON.stringify(e9)}`);

  // ---- F1 身份与技能卡面板：只写实际生效的效果，用不用得出如实标 ----
  await open('?shot=first_choice&instant=1', { width: 1440, height: 900 });
  await ev(`(function(){
    const s = window.__SG.state();
    s.career = 'guan'; s.vars.identity = '书吏';
    s.cards = { xingjun: { day: 1, origin: 'career' }, haoling: { day: 1, origin: 'story' }, zhixue: { day: 1, origin: 'practice' } };
    s.items.medicine = 0; s.location = 'county_inner';
    document.getElementById('function-btn').click();
  })()`);
  await sleep(120);
  await ev(`document.querySelector('#function-menu [data-action="stats"]').click()`);
  await sleep(1000);
  const f1 = await evJson(`(() => {
    const secs = [...document.querySelectorAll('.stat-section')];
    const idSec = secs.find((x) => x.textContent.includes('身份'));
    const cardSec = secs.find((x) => x.textContent.includes('技能卡'));
    const cards = [...document.querySelectorAll('.scard')].map((c) => ({
      name: c.querySelector('.scard__name').textContent,
      fx: (c.querySelector('.scard__fx') || {}).textContent || '',
      state: c.querySelector('.scard__state').textContent,
      locked: c.classList.contains('scard--locked'),
    }));
    return { idText: idSec ? idSec.textContent : '', chips: [...document.querySelectorAll('.chip')].map((x) => x.textContent), cards };
  })()`);
  await ev(`document.getElementById('modal-body').scrollTop = 2000`);
  await sleep(180);
  await shot('f1-identity-cards.png');
  const card = (name) => f1.cards.find((c) => c.name === name) || {};
  const guan = card('行军');
  const ling = card('号令');
  const zhi = card('止血');
  record('F1a', '人物面板显示身份与职业授予的权限',
    f1.chips.includes('调度') && f1.chips.includes('传令') && S(f1.idText).includes('书吏'), JSON.stringify({ chips: f1.chips }));
  record('F1b', '技能卡面板按当前状态如实标注可用/不可用，不写未生效的效果',
    guan.locked && S(guan.state).includes('只能用在') && guan.fx.includes('粮草 +2') &&
      !ling.locked && S(ling.state).includes('此刻可用') && ling.fx.includes('名望 +4') &&
      zhi.locked && S(zhi.state).includes('需要伤药'),
    JSON.stringify(f1.cards));
  await ev(`document.getElementById('modal-close').click()`);
  await sleep(120);

  const errs = cdp.consoleErrors();
  record('CONSOLE', '全程无 JS 控制台错误', errs.length === 0, errs.slice(0, 5).join(' | '));
} catch (err) {
  record('FATAL', '脚本执行异常', false, String(err && err.stack || err));
} finally {
  fs.writeFileSync(path.join(shots, 'results.json'), JSON.stringify(results, null, 2));
  console.log(`\n结果：${results.filter((r) => r.pass).length}/${results.length} 通过；明细见 ${path.join(shots, 'results.json')}`);
  await cdp.close();
}
