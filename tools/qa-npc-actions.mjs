/* 通用人物关系动作 · 真实点击验收
 * 运行：node tools/qa-npc-actions.mjs
 * 覆盖：
 *   N1 人物菜单：四项通用动作齐全；服务性角色（医者）没有通用动作
 *   N2 好感不足的「拜为义父」不是禁用，而是对方婉拒（状态不动）
 *   N3 唯一名分：已有义父时其他角色的「拜为义父」禁用
 *   N4 好感够：答应后写关系 / 名分 / 日志，按钮收起并显示名分
 *   N5 提亲：同性禁用；异性且好感够才答应，并记婚约
 *   N6 序章剧情对话：拜为义父一律婉拒，回到原选项，义父选项不再出现
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'file:///' + path.join(root, 'web', 'index.html').split(String.fromCharCode(92)).join('/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];

function record(id, title, pass, detail) {
  results.push({ id, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} [${id}] ${title} :: ${detail == null ? '' : JSON.stringify(detail)}`);
}

async function waitFor(cdp, expr, timeout = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await cdp.evalJS(expr)) return true;
    await sleep(60);
  }
  return false;
}

const cdp = await launch({ url: `${base}?instant=1`, width: 1440, height: 900, port: 9481 });
await sleep(500);
const ev = (expr) => cdp.evalJS(expr);
const evJson = (expr) => cdp.evalJS(expr, true);

async function openClinicWithLiubei() {
  await cdp.send('Page.navigate', { url: `${base}?shot=first_choice&instant=1` });
  await waitFor(cdp, `window.__SG && window.__SG.app.mode === 'game' && window.__SG.app.node && window.__SG.app.node.id === 'first_choice'`);
  await sleep(160);
  await ev(`window.__SG.choose(0)`); // 救人
  await sleep(120);
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await sleep(120);
  await ev(`window.__SG.goNode('rescue_wake')`);
  await sleep(220);
  await ev(`window.__SG.state().items.medicine = 1; window.__SG.renderPresentStrip();`);
  await sleep(80);
}

async function openMenu(charId) {
  await ev(`document.querySelector('.present-card[data-char="${charId}"]').click()`);
  await sleep(140);
}

async function clickBond(actionId) {
  await ev(`document.querySelector('#modal-body [data-act="bond"][data-bond="${actionId}"]').click()`);
  await sleep(120);
  const confirmOpen = await ev(`window.__SG.app.confirmOpen`);
  if (confirmOpen) {
    await ev(`document.getElementById('confirm-ok').click()`);
    await sleep(180);
  }
}

async function closeModal() {
  await ev(`document.getElementById('modal-close').click()`);
  await sleep(120);
}

try {
  await openClinicWithLiubei();
  await openMenu('liubei');

  const n1 = await evJson(`(() => {
    const btns = [...document.querySelectorAll('#modal-body [data-act]')];
    const bond = btns.filter(b => b.dataset.act === 'bond').map(b => ({
      id: b.dataset.bond,
      label: b.querySelector('span').textContent.trim(),
      disabled: b.disabled,
      note: (b.querySelector('small') || {}).textContent || '',
    }));
    return { title: document.getElementById('modal-title').textContent, bond };
  })()`);
  record('N1a', '刘备人物菜单出现拜师/结拜/义父/提亲四项',
    n1.title.includes('刘备') && n1.bond.map((b) => b.id).join(',') === 'mentor,sworn,adopt,betroth',
    n1.bond);

  // 医者是服务性角色：没有通用动作
  await closeModal();
  await openMenu('doctor');
  const n1b = await evJson(`(() => ({
    title: document.getElementById('modal-title').textContent,
    bonds: document.querySelectorAll('#modal-body [data-act="bond"]').length,
    acts: [...document.querySelectorAll('#modal-body [data-act]')].map(b => b.dataset.act),
  }))()`);
  await closeModal();
  record('N1b', '服务性角色（医者）不出现通用关系动作',
    n1b.title.includes('医者') && n1b.bonds === 0 && n1b.acts.includes('talk'), n1b);

  // 好感不足：义父照样能开口，由刘备婉拒，状态一点不动
  await openMenu('liubei');
  await clickBond('adopt');
  const n2 = await evJson(`(() => {
    const body = document.getElementById('modal-body').textContent;
    const st = window.__SG.state();
    return {
      title: document.getElementById('modal-title').textContent,
      body,
      flag: !!st.flags.bond_adopt_liubei,
      friend: st.relations.liubei.friendliness,
      journal: st.log.filter(l => l.text.includes('义父')).length,
    };
  })()`);
  record('N2', '好感不足时拜义父被婉拒：不记名分、不改友好、不写日志',
    n2.body.includes('婉拒了') && n2.body.includes('还没到开口的时候') && !n2.flag && n2.friend === 0 && n2.journal === 0,
    { title: n2.title, friend: n2.friend, flag: n2.flag });

  // 唯一名分：已有义父时，另一位角色的义父按钮禁用
  await closeModal();
  await ev(`window.__SG.state().flags.bond_adopt_zhangfei = true; window.__SG.renderPresentStrip();`);
  await sleep(80);
  await openMenu('liubei');
  const n3 = await evJson(`(() => {
    const b = [...document.querySelectorAll('#modal-body [data-act="bond"]')].find(x => x.dataset.bond === 'adopt');
    return { disabled: b.disabled, note: (b.querySelector('small') || {}).textContent || '' };
  })()`);
  record('N3', '已有义父时其他角色的拜义父禁用并说明原因',
    n3.disabled && n3.note.includes('已有义父'), n3);
  await closeModal();
  await ev(`delete window.__SG.state().flags.bond_adopt_zhangfei; window.__SG.renderPresentStrip();`);
  await sleep(80);

  // 好感够：答应并写关系 / 名分 / 日志，回到菜单后按钮收起、显示名分
  await ev(`window.__SG.state().relations.liubei.friendliness = 50; window.__SG.renderPresentStrip();`);
  await sleep(80);
  await openMenu('liubei');
  await clickBond('adopt');
  const n4 = await evJson(`(() => {
    const body = document.getElementById('modal-body').textContent;
    const st = window.__SG.state();
    return {
      body,
      flag: !!st.flags.bond_adopt_liubei,
      friend: st.relations.liubei.friendliness,
      journal: st.log.filter(l => l.text.includes('拜刘备为义父')).length,
    };
  })()`);
  await closeModal(); // 结果弹窗 → 人物菜单
  const n4b = await evJson(`(() => ({
    menu: !!document.querySelector('#modal-body .present-menu__actions'),
    hasAdopt: !!document.querySelector('#modal-body [data-act="bond"][data-bond="adopt"]'),
    bonds: (document.querySelector('#modal-body .present-menu__bonds') || {}).textContent || '',
    modalOpen: window.__SG.app.modalOpen,
    hidden: document.getElementById('modal').hidden,
    title: document.getElementById('modal-title').textContent,
    present: window.__SG.presentList(),
    visiting: window.__SG.isVisiting(),
    mode: window.__SG.app.mode,
  }))()`);
  record('N4', '好感够时拜义父应下：名分/友好/日志都落定，回菜单后按钮收起并显示名分',
    n4.body.includes('应下了') && n4.flag && n4.friend === 60 && n4.journal === 1
      && n4b.menu && !n4b.hasAdopt && n4b.bonds.includes('拜为义父'),
    { friend: n4.friend, flag: n4.flag, journal: n4.journal, bonds: n4b.bonds });

  // 提亲：同性禁用；异性 + 好感 60 才答应
  const n5a = await evJson(`(() => {
    const b = [...document.querySelectorAll('#modal-body [data-act="bond"]')].find(x => x.dataset.bond === 'betroth');
    return b ? { disabled: b.disabled, note: (b.querySelector('small') || {}).textContent || '' } : null;
  })()`);
  await closeModal();
  await ev(`window.__SG.state().vars['player.gender'] = 'female'; window.__SG.state().relations.liubei.friendliness = 60; window.__SG.renderPresentStrip();`);
  await sleep(80);
  await openMenu('liubei');
  await clickBond('betroth');
  const n5b = await evJson(`(() => {
    const st = window.__SG.state();
    const body = document.getElementById('modal-body').textContent;
    return { body, flag: !!st.flags.bond_betroth_liubei, journal: st.log.filter(l => l.text.includes('提亲')).length };
  })()`);
  record('N5', '提亲同性禁用；异性且好感够才应下并记婚约',
    n5a && n5a.disabled && n5a.note.includes('须为异性') && n5b.body.includes('应下了') && n5b.flag && n5b.journal === 1,
    { same: n5a, opposite: { flag: n5b.flag, journal: n5b.journal } });

  // 序章剧情对话：拜为义父走好感判定，一律婉拒后回到原选项
  await cdp.send('Page.navigate', { url: `${base}?shot=rescue_choice&instant=1` });
  await waitFor(cdp, `window.__SG && window.__SG.app.mode === 'game' && window.__SG.app.node && window.__SG.app.node.id === 'rescue_choice'`);
  await sleep(180);
  await ev(`window.__SG.choose(1)`); // 拜为义父
  await waitFor(cdp, `window.__SG.app.node && window.__SG.app.node.id === 'rescue_adopt_refused'`);
  await sleep(160);
  await ev(`window.__SG.finishTyping(); window.__SG.advance()`); // 听完婉拒
  await sleep(160);
  await ev(`window.__SG.finishTyping(); window.__SG.advance()`); // 回到原选项
  await waitFor(cdp, `window.__SG.app.node && window.__SG.app.node.id === 'rescue_choice'`);
  const n6 = await evJson(`(() => {
    const st = window.__SG.state();
    const node = window.__SG.app.node;
    const adopt = (node.choices || []).find(c => c.id === 'adopt');
    return {
      node: node.id,
      choices: (node.choices || []).map(c => c.id),
      hasAdopt: !!adopt,
      refused: !!st.flags.liubei_refused_adopt,
      friend: st.relations.liubei.friendliness,
      identity: st.vars.identity,
      adoptVisible: !!(adopt && window.__SG.app.engine.isVisible(adopt)),
    };
  })()`);
  record('N6', '序章剧情对话拜义父：好感不足被婉拒，回到原选项且义父选项消失',
    n6.node === 'rescue_choice'
      && n6.refused && n6.friend === 20 && n6.identity === '来历不明之人' && n6.adoptVisible === false,
    n6);
} finally {
  await cdp.close();
}

const bad = results.filter((r) => !r.pass);
console.log('');
console.log(`${results.length - bad.length}/${results.length} 通过`);
process.exit(bad.length ? 1 : 0);
