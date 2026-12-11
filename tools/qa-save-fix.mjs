/* 独立验收：web 存档隔离 / 写入结果 / 挑战原子提交 / 日期唯一源
 * 严守真（quality-lead）· QA-FIX-01
 * 只驱动页面，不修改任何产品代码。产物：build/qa-shots/sf-*.png + save-fix-results.json
 * 运行：node tools/qa-save-fix.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'qa-shots');
fs.mkdirSync(shots, { recursive: true });
const resultsPath = path.join(shots, 'save-fix-results.json');
const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');

const cdp = await launch({ url: baseUrl, width: 1440, height: 900, port: 9381 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const notes = [];

function check(id, name, pass, evidence = '') {
  const ok = !!pass;
  results.push({ id, name, pass: ok, evidence });
  console.log(`${ok ? 'PASS' : 'FAIL'} [${id}] ${name}${evidence ? ' :: ' + evidence : ''}`);
}
function note(id, text, evidence = '') {
  notes.push({ id, text, evidence });
  console.log(`NOTE [${id}] ${text}${evidence ? ' :: ' + evidence : ''}`);
}
async function ev(expr) { return cdp.evalJS(expr); }
async function evJson(expr) {
  const s = await cdp.evalJS(`JSON.stringify(${expr})`);
  return s == null ? null : JSON.parse(s);
}
async function waitFor(expr, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await ev(expr)) return true; } catch { /* navigating */ }
    await sleep(100);
  }
  return false;
}
async function open(query = '', opts = {}) {
  if (opts.width) await cdp.setViewport(opts.width, opts.height, !!opts.mobile);
  await cdp.send('Page.navigate', { url: baseUrl + query });
  const want = query ? `window.__SG && window.__SG.app.mode !== 'title'` : `window.__SG && window.__SG.app.mode === 'title'`;
  const ok = await waitFor(`document.readyState === 'complete' && ${want}`, 10000);
  if (!ok) throw new Error(`打开 ${query || '(无参数)'} 后未进入预期模式`);
  await sleep(opts.wait ?? 500);
}
async function shot(name) {
  // file:// 背景大图在 headless 里首帧可能未合成，强制等两帧再截图，避免空白证据。
  await cdp.evalJS(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`, true);
  await sleep(1500);
  await cdp.screenshot(path.join(shots, name));
}
async function formalSnapshot() {
  const s = await evJson(`SG.SaveStore.SLOTS.map(s => [s, localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, s))])`);
  return JSON.stringify(s);
}
async function startFormalGame() {
  await ev(`document.getElementById('title-start').click()`);
  await sleep(140);
  await ev(`document.getElementById('creation-start').click()`);
  await sleep(360);
}
async function stateProbe() {
  return evJson(`(() => {
    const s = window.__SG.state();
    return {
      json: JSON.stringify(s), node: s.currentNode, steps: s.steps,
      exp: (s.skills.biancai || {}).exp || 0,
      guan: (s.relations.guanyu || {}).friendliness || 0,
      log: s.log.length, day: s.day, varsDay: s.vars.day,
      token: window.__SG.pendingToken(),
      pending: !!window.__SG.app.pending,
      preview: window.__SG.app.preview,
      previewBadgeHidden: document.getElementById('preview-badge').hidden,
      memoryBadgeHidden: document.getElementById('storage-badge').hidden
    };
  })()`);
}
async function openSaveMenu(kind) {
  await ev(`document.getElementById('function-btn').click()`);
  await sleep(90);
  await ev(`document.querySelector('#function-menu [data-action="${kind}"]').click()`);
  await sleep(120);
}
async function returnToTitle() {
  await ev(`document.getElementById('function-btn').click()`);
  await sleep(90);
  await ev(`document.querySelector('#function-menu [data-action="title"]').click()`);
  await sleep(90);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(200);
}

try {
  /* ============ A. 双击无参数正式入口 ============ */
  await open('');
  await ev(`localStorage.clear()`);
  await open('');
  const aTitle = await evJson(`(() => ({
    previewHidden: document.getElementById('preview-badge').hidden,
    memoryHidden: document.getElementById('storage-badge').hidden,
    contDisabled: document.getElementById('title-continue').disabled
  }))()`);
  check('A0', '正式入口标题：两个角标均不显示、继续按钮禁用（空档）',
    aTitle.previewHidden && aTitle.memoryHidden && aTitle.contDisabled, JSON.stringify(aTitle));

  await startFormalGame();
  const aEntry = await evJson(`(() => {
    const raw = localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'));
    const d = raw ? JSON.parse(raw) : null;
    return {
      node: window.__SG.state().currentNode, raw: !!raw,
      savedNode: d && d.state && d.state.currentNode,
      format: d && d.formatVersion, pack: d && d.packVersion,
      previewHidden: document.getElementById('preview-badge').hidden,
      memoryHidden: document.getElementById('storage-badge').hidden,
      isPreview: window.__SG.app.preview,
      available: window.SG.SaveStore.available,
      usedMemory: window.SG.SaveStore.usedMemory
    };
  })()`);
  check('A1', '双击无参数入口开局写正式 auto 档（格式/内容包版本齐全）',
    aEntry.raw && aEntry.savedNode === aEntry.node && aEntry.format === '0.1' && aEntry.pack === '0.2.0',
    JSON.stringify(aEntry));
  check('A2', '正式入口无预览/仅内存角标，SaveStore 报告本机可用',
    aEntry.previewHidden && aEntry.memoryHidden && !aEntry.isPreview && aEntry.available && !aEntry.usedMemory,
    JSON.stringify(aEntry));
  await shot('sf-a1-formal-entry.png');

  const aWrite = await evJson(`(() => {
    const p = window.__SG.app.pack;
    const r = window.SG.SaveStore.write(p, '4', window.__SG.state(), 'qa-shape');
    const meta = window.SG.SaveStore.meta(p, '4', { mode: 'formal' });
    return { keys: Object.keys(r).sort().join(','), ok: r.ok, persisted: r.persisted, error: r.error, readLabel: meta.label };
  })()`);
  check('A3', 'SaveStore.write 返回 {ok,persisted,error} 且写后回读一致',
    ['ok', 'persisted', 'error'].every((k) => aWrite.keys.split(',').includes(k)) && aWrite.ok === true && aWrite.persisted === true && aWrite.error === null && aWrite.readLabel === 'qa-shape',
    JSON.stringify(aWrite));
  await ev(`window.SG.SaveStore.remove('4')`);

  // 正式态挑战：答题零变更 → 待提交拒存 → 点继续恰好一次发奖
  await ev(`window.__SG.goNode('ty_quiz_1')`);
  await sleep(180);
  const formalAutoBefore = await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'))`);
  const aBefore = await stateProbe();
  await ev(`document.querySelector('.challenge__options .choice').click()`);
  await sleep(220);
  const aAnswered = await stateProbe();
  check('A4', '正式入口答题后零状态变更，仅拿到 token',
    aAnswered.json === aBefore.json && !!aAnswered.token && aAnswered.node === 'ty_quiz_1' && aAnswered.pending,
    `token=${aAnswered.token} node=${aAnswered.node} steps=${aAnswered.steps}`);
  check('A5', '待提交期间自动存档跳过',
    (await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'))`)) === formalAutoBefore);

  await openSaveMenu('save');
  const aSaveIntro = await ev(`document.querySelector('#modal-body .modal-intro').textContent`);
  await ev(`document.querySelector('.slot [data-act="save"][data-slot="1"]').click()`);
  await sleep(180);
  const aSaveToast = await ev(`document.getElementById('toast-layer').textContent`);
  const aSlot1 = await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 1))`);
  check('A6', '待提交期间手动存档被拒绝并给出中文提示',
    aSaveIntro.includes('尚未提交') && aSaveToast.includes('尚未提交') && aSlot1 === null,
    `intro=${aSaveIntro.slice(0, 40)} toast=${aSaveToast.slice(0, 60)}`);
  await ev(`document.getElementById('modal-close').click()`);
  await sleep(100);

  await ev(`window.__SG.advance()`);
  await sleep(220);
  const aCommitted = await stateProbe();
  check('A7', '点继续后恰好一次发奖 + 跳转 ty_quiz_2',
    aCommitted.node === 'ty_quiz_2' && aCommitted.steps === aBefore.steps + 1 &&
    aCommitted.exp === aBefore.exp + 1 && aCommitted.guan === aBefore.guan + 10 && aCommitted.log === aBefore.log + 1,
    `steps ${aBefore.steps}->${aCommitted.steps} exp ${aBefore.exp}->${aCommitted.exp} guanyu ${aBefore.guan}->${aCommitted.guan} node=${aCommitted.node}`);
  const formalAutoAfter = await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'))`);
  const aAutoNode = JSON.parse(formalAutoAfter).state.currentNode;
  check('A8', '提交后正式 auto 档只写一次，落在结果节点', aAutoNode === 'ty_quiz_2' && formalAutoAfter !== formalAutoBefore, aAutoNode);
  const aDup = await evJson(`(() => {
    const before = JSON.stringify(window.__SG.state());
    const ok = window.__SG.commitChallenge(${JSON.stringify(aAnswered.token)});
    return { ok, same: JSON.stringify(window.__SG.state()) === before };
  })()`);
  check('A9', '同一 token 重复提交无效、不重复发奖', aDup.ok === false && aDup.same, JSON.stringify(aDup));
  await shot('sf-a2-formal-challenge.png');

  /* ============ B. ?shot= 预览隔离 ============ */
  const formalBeforePreview = await formalSnapshot();
  await open('?shot=ty_quiz_1&instant=1');
  const b0 = await evJson(`(() => ({
    badge: document.getElementById('preview-badge').textContent.trim(),
    previewHidden: document.getElementById('preview-badge').hidden,
    memoryHidden: document.getElementById('storage-badge').hidden,
    isPreview: window.__SG.app.preview,
    available: window.SG.SaveStore.available,
    node: window.__SG.state().currentNode,
    choices: document.querySelectorAll('.challenge__options .choice').length
  }))()`);
  check('B0', '?shot= 进入预览态并常驻角标（文案精确）',
    !b0.previewHidden && b0.badge === '预览模式 · 仅内存保存 · 不影响正式存档' && b0.isPreview && b0.memoryHidden,
    JSON.stringify(b0));
  check('B1', '?shot=ty_quiz_1 仍正常渲染挑战节点', b0.node === 'ty_quiz_1' && b0.choices >= 2, JSON.stringify(b0));
  const previewMetaBefore = await evJson(`(() => { const m = window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' }); return { savedAt: m.savedAt, node: m.data && m.data.state.currentNode }; })()`);
  check('B2', '预览写入只进内存槽（预览 auto 档存在）', !!previewMetaBefore.savedAt && previewMetaBefore.node === 'ty_quiz_1', JSON.stringify(previewMetaBefore));

  const bBefore = await stateProbe();
  await ev(`document.querySelector('.challenge__options .choice').click()`);
  await sleep(240);
  const bAnswered = await stateProbe();
  const previewMetaAfterAnswer = await evJson(`(() => { const m = window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' }); return { savedAt: m.savedAt, node: m.data && m.data.state.currentNode }; })()`);
  check('B3', '预览答题后零状态变更，仅拿到 token',
    bAnswered.json === bBefore.json && !!bAnswered.token && bAnswered.node === 'ty_quiz_1' && bAnswered.pending,
    `token=${bAnswered.token} steps=${bAnswered.steps}`);
  check('B4', '预览待提交期间自动存档跳过',
    previewMetaAfterAnswer.savedAt === previewMetaBefore.savedAt && previewMetaAfterAnswer.node === 'ty_quiz_1',
    `${previewMetaBefore.savedAt} -> ${previewMetaAfterAnswer.savedAt}`);
  check('B5', '预览答题/待提交全程未触碰正式 localStorage',
    (await formalSnapshot()) === formalBeforePreview);

  await ev(`window.__SG.advance()`);
  await sleep(240);
  const bCommitted = await stateProbe();
  const previewMetaCommitted = await evJson(`(() => { const m = window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' }); return { savedAt: m.savedAt, node: m.data && m.data.state.currentNode, persisted: window.SG.SaveStore.write(window.__SG.app.pack, 'auto', window.__SG.state(), m.label).persisted }; })()`);
  check('B6', '预览点继续后恰好一次发奖 + 跳转',
    bCommitted.node === 'ty_quiz_2' && bCommitted.steps === bBefore.steps + 1 &&
    bCommitted.exp === bBefore.exp + 1 && bCommitted.guan === bBefore.guan + 10,
    `steps ${bBefore.steps}->${bCommitted.steps} exp ${bBefore.exp}->${bCommitted.exp} guanyu ${bBefore.guan}->${bCommitted.guan} node=${bCommitted.node}`);
  check('B7', '预览内存档已更新，且仍报告未落盘',
    previewMetaCommitted.node === 'ty_quiz_2' && previewMetaCommitted.persisted === false,
    JSON.stringify(previewMetaCommitted));
  check('B8', '提交后正式 localStorage 仍完全未变', (await formalSnapshot()) === formalBeforePreview);
  await shot('sf-b2-preview-after-commit.png');

  await returnToTitle();
  const bTitle = await evJson(`(() => {
    const btn = document.getElementById('title-continue');
    return {
      mode: window.__SG.app.mode, preview: window.__SG.app.preview,
      disabled: btn.disabled, slot: btn.dataset.slot || null, label: btn.textContent,
      note: document.querySelector('.title-note').textContent,
      badgeHidden: document.getElementById('preview-badge').hidden
    };
  })()`);
  const formalAuto = JSON.parse(JSON.parse(formalBeforePreview).find(([s]) => s === 'auto')[1]);
  check('B9', '标题「继续上次」只读正式档，不读预览内存档',
    bTitle.mode === 'title' && !bTitle.disabled && bTitle.slot === 'auto' &&
    bTitle.label.includes(`第${formalAuto.state.day}日`) && bTitle.note.includes('预览模式') && !bTitle.badgeHidden,
    `${JSON.stringify(bTitle)} formalDay=${formalAuto.state.day}`);
  await shot('sf-b3-preview-title.png');

  /* ============ C. localStorage 不可用降级 ============ */
  const injected = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(function(){ var orig = Storage.prototype.setItem; Storage.prototype.setItem = function(){ throw new DOMException('QuotaExceededError','QuotaExceededError'); }; })();`,
  });
  await open('');
  const cTitle = await evJson(`({ available: window.SG.SaveStore.available, note: document.querySelector('.title-note').textContent })`);
  check('C0', '本机存储不可用时标题明确提示', cTitle.available === false && cTitle.note.includes('禁用了本地存储'), JSON.stringify(cTitle));
  await startFormalGame();
  const cEntry = await evJson(`(() => ({
    hidden: document.getElementById('storage-badge').hidden,
    text: document.getElementById('storage-badge').textContent.trim(),
    previewHidden: document.getElementById('preview-badge').hidden,
    available: window.SG.SaveStore.available,
    usedMemory: window.SG.SaveStore.usedMemory,
    formalAuto: localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'))
  }))()`);
  check('C1', '存储失败后出现常驻「仅内存保存」角标（非一次性 toast）',
    !cEntry.hidden && cEntry.text.includes('仅内存保存') && cEntry.text.includes('浏览器本地存储不可用') && cEntry.previewHidden,
    JSON.stringify(cEntry));
  check('C2', '存储失败时旧正式槽未被覆盖，SaveStore 报告降级',
    cEntry.formalAuto === formalAutoAfter && !cEntry.available && cEntry.usedMemory,
    `unchanged=${cEntry.formalAuto === formalAutoAfter}`);
  const cWrite = await evJson(`(() => { const r = window.SG.SaveStore.write(window.__SG.app.pack, '4', window.__SG.state(), 'probe'); return { ok: r.ok, persisted: r.persisted, error: r.error }; })()`);
  check('C3', 'write 返回 persisted=false 与明确中文原因',
    cWrite.ok === true && cWrite.persisted === false && /本地存储不可用/.test(cWrite.error || ''), JSON.stringify(cWrite));
  await openSaveMenu('save');
  await ev(`document.querySelector('.slot [data-act="save"][data-slot="1"]').click()`);
  await sleep(180);
  const cManual = await evJson(`(() => ({
    toast: document.getElementById('toast-layer').textContent,
    badgeHidden: document.getElementById('storage-badge').hidden,
    slot1: localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 1))
  }))()`);
  check('C4', '手动存档不谎报「已存档到本机」，角标持续显示',
    cManual.toast.includes('未能写入本机') && !cManual.toast.includes('已存档到') && !cManual.badgeHidden && cManual.slot1 === null,
    JSON.stringify(cManual));
  await shot('sf-c1-memory-only.png');
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: injected.identifier });
  await open('');
  const restored = await evJson(`(() => { try { localStorage.setItem('__qa_probe__','1'); localStorage.removeItem('__qa_probe__'); return true; } catch { return false; } })()`);
  check('C5', '移除故障注入后 localStorage 恢复正常', restored === true);

  /* ============ D. 旧档迁移（v1）+ 版本 / 损坏拦截 ============ */
  await ev(`localStorage.clear()`);
  const valid = JSON.parse(formalAutoAfter);
  const badFormat = { ...valid, formatVersion: '1' };
  const badPack = { ...valid, packVersion: '9.9.9' };
  const badState = JSON.parse(JSON.stringify(valid));
  badState.packId = 'another_pack';
  for (const [slot, obj] of [['1', badFormat], ['3', badPack], ['4', badState]]) {
    await ev(`localStorage.setItem(SG.SaveStore.keyFor(window.__SG.app.pack, ${slot}), ${JSON.stringify(JSON.stringify(obj))})`);
  }
  await ev(`localStorage.setItem(SG.SaveStore.keyFor(window.__SG.app.pack, 2), 'not json')`);
  await open('');
  const d0 = await evJson(`(() => { const b = document.getElementById('title-continue'); return { disabled: b.disabled, slot: b.dataset.slot || null, label: b.textContent }; })()`);
  check('D0', 'v1 旧档安全迁移后标题「继续上次」可用并指向该档',
    !d0.disabled && d0.slot === '1' && d0.label.includes('第1日'), JSON.stringify(d0));
  await ev(`window.__SG.openSaveModal('load')`);
  await sleep(180);
  const d1 = await evJson(`(() => ({
    rows: [...document.querySelectorAll('.slot')].map(r => ({
      slot: r.querySelector('[data-act="load"]').dataset.slot,
      summary: r.querySelector('.slot__summary').textContent.trim(),
      meta: r.querySelector('.slot__meta').textContent.trim(),
      disabled: r.querySelector('[data-act="load"]').disabled
    })),
    intro: document.querySelector('#modal-body .modal-intro').textContent
  }))()`);
  const bySlot = Object.fromEntries(d1.rows.map((r) => [r.slot, r]));
  check('D1', '读档弹窗区分空档 / v1旧档可读 / 损坏 / 内容包版本不匹配 / 跨内容包异常',
    bySlot.auto.summary === '空档位' &&
    bySlot['1'].summary === badFormat.summary && !bySlot['1'].meta.includes('不兼容') &&
    bySlot['2'].summary === '损坏档位（禁止读取）' && bySlot['2'].meta.includes('解析') &&
    bySlot['3'].summary === '版本不兼容（禁止读取）' && bySlot['3'].meta.includes('内容包版本不匹配') &&
    bySlot['4'].summary === '存档数据异常（禁止读取）' && bySlot['4'].meta.includes('另一个内容包'),
    JSON.stringify(d1.rows));
  check('D2', 'v1 旧档槽位可读取，其余坏档位读取按钮均禁用',
    bySlot['1'].disabled === false && ['auto', '2', '3', '4'].every((s) => bySlot[s].disabled === true),
    JSON.stringify(d1.rows.map((r) => [r.slot, r.disabled])));
  const d3 = await evJson(`(() => { const p = window.__SG.app.pack; return window.SG.SaveStore.SLOTS.map(s => {
    const g = window.SG.SaveStore.read(p, s, { mode: 'formal' });
    return { slot: s, status: g.status, error: g.error, format: g.data && g.data.formatVersion, day: g.data && g.data.state && g.data.state.day };
  }); })()`);
  check('D3', 'read：v1 迁移为 ok/0.1，其余坏档返回明确中文错误与 status',
    d3.find((x) => x.slot === '1').status === 'ok' && d3.find((x) => x.slot === '1').error === null &&
    d3.find((x) => x.slot === '1').format === '0.1' && d3.find((x) => x.slot === '1').day === 1 &&
    d3.find((x) => x.slot === '2').status === 'corrupt' &&
    d3.find((x) => x.slot === '3').status === 'incompatible' &&
    d3.find((x) => x.slot === '4').status === 'invalid' &&
    d3.find((x) => x.slot === 'auto').status === 'empty',
    JSON.stringify(d3));
  const d5 = await evJson(`(() => {
    const p = window.__SG.app.pack;
    const legacy = ${JSON.stringify(JSON.stringify({ ...valid, formatVersion: '1', state: { ...valid.state, day: undefined, vars: { ...valid.state.vars, day: 7 } } }))};
    const fallback = ${JSON.stringify(JSON.stringify({ ...valid, formatVersion: '1', state: { ...valid.state, day: undefined, vars: { ...valid.state.vars, day: 0 } } }))};
    const a = window.SG.SaveStore.importText(p, legacy);
    const b = window.SG.SaveStore.importText(p, fallback);
    return {
      a: { status: a.status, format: a.data && a.data.formatVersion, day: a.data && a.data.state.day, varsDay: a.data && a.data.state.vars.day },
      b: { status: b.status, format: b.data && b.data.formatVersion, day: b.data && b.data.state.day }
    };
  })()`);
  check('D5', 'v1 缺 state.day 时从 vars.day 补写并升到 0.1；非法镜像回落第1日',
    d5.a.status === 'ok' && d5.a.format === '0.1' && d5.a.day === 7 && d5.a.varsDay === 7 &&
    d5.b.status === 'ok' && d5.b.format === '0.1' && d5.b.day === 1, JSON.stringify(d5));
  const d6 = await evJson(`(() => {
    const p = window.__SG.app.pack;
    const bad = ${JSON.stringify(JSON.stringify({ ...valid, formatVersion: '9.9' }))};
    const got = window.SG.SaveStore.importText(p, bad);
    return { error: got.error, status: got.status };
  })()`);
  check('D6', '非 v1 的未来格式版本仍严格拒绝', d6.status === 'incompatible' && /格式版本不兼容/.test(d6.error || ''), JSON.stringify(d6));
  const d4 = await evJson(`(() => {
    const p = window.__SG.app.pack;
    const bad = ${JSON.stringify(JSON.stringify({ ...valid, state: { ...valid.state, steps: 'x' } }))};
    const got = window.SG.SaveStore.importText(p, bad);
    return { error: got.error, status: got.status };
  })()`);
  check('D4', '状态形状损坏（步数）也被明确拒绝并给出中文原因',
    !!d4.error && d4.error.includes('步数'), JSON.stringify(d4));
  await shot('sf-d1-version-block.png');
  await ev(`document.getElementById('modal-close').click()`);
  await ev(`localStorage.clear()`);

  /* ============ E. 日期唯一源 ============ */
  await open('?shot=day3_start&instant=1');
  const e0 = await evJson(`(() => {
    const s = window.__SG.state();
    return {
      day: s.day, varsDay: s.vars.day, gameDay: window.__SG.app.engine.gameDay,
      nodeDay: window.__SG.app.pack.nodes.get(s.currentNode).day,
      node: s.currentNode,
      banner: document.querySelector('#scene-banner .scene-banner__meta').textContent.trim(),
      summary: window.__SG.app.engine.sceneSummary
    };
  })()`);
  check('E0', '?shot=day3_start：界面横幅与 state.day 一致（vars.day 镜像）',
    e0.gameDay === e0.day && e0.varsDay === e0.day && e0.banner.includes(`第${e0.day}日`),
    JSON.stringify(e0));
  if (e0.nodeDay != null && e0.nodeDay !== e0.day) {
    note('E0-NOTE', '深链 restoreTo 不重放节点 day 字段：节点声明第3日但预览界面显示第1日；界面与 state.day 自身一致，属预览语义缺口', JSON.stringify(e0));
  }
  await shot('sf-e1-day-node.png');

  await open('?shot=shelter_menu&instant=1');
  const eBefore = await evJson(`(() => { const s = window.__SG.state(); return { day: s.day, varsDay: s.vars.day, gameDay: window.__SG.app.engine.gameDay, banner: document.querySelector('#scene-banner .scene-banner__meta').textContent.trim(), choices: document.querySelectorAll('#narration-actions .choice, #dialogue-actions .choice').length }; })()`);
  await ev(`window.__SG.choose(0)`); // shelter_rest: addVar day +1
  await sleep(220);
  const eAfter = await evJson(`(() => {
    const s = window.__SG.state();
    const m = window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' });
    return {
      day: s.day, varsDay: s.vars.day, gameDay: window.__SG.app.engine.gameDay,
      banner: document.querySelector('#scene-banner .scene-banner__meta').textContent.trim(),
      summary: window.__SG.app.engine.sceneSummary, saveDay: m.day,
      node: s.currentNode, formal: localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 'auto'))
    };
  })()`);
  check('E1', 'addVar day +1：state.day 与 vars.day 同步推进、横幅跟随',
    eAfter.day === eBefore.day + 1 && eAfter.varsDay === eAfter.day && eAfter.gameDay === eAfter.day &&
    eAfter.banner.includes(`第${eAfter.day}日`),
    `day ${eBefore.day}->${eAfter.day} varsDay=${eAfter.varsDay} banner=${eAfter.banner}`);
  check('E2', '存档摘要 / 存档 day 只读 state.day，预览未污染正式槽',
    eAfter.summary.includes(`第${eAfter.day}日`) && eAfter.saveDay === eAfter.day && eAfter.formal === null,
    `summary=${eAfter.summary} saveDay=${eAfter.saveDay}`);
  await shot('sf-e2-day-advance.png');

  /* ============ F. 现有主线可玩 ============ */
  await open('?shot=intro_wake&instant=1');
  const fErr0 = cdp.consoleErrors().length;
  const seen = [];
  for (let i = 0; i < 40 && seen.length < 6; i++) {
    const info = await evJson(`(() => ({ node: window.__SG.app.node && window.__SG.app.node.id, beat: window.__SG.app.beat, typing: window.__SG.app.typing, pending: !!window.__SG.app.pending, mode: window.__SG.app.mode }))()`);
    if (info.node && seen[seen.length - 1] !== info.node) seen.push(info.node);
    if (info.mode !== 'game') break;
    if (info.beat) { await sleep(320); continue; }
    if (info.typing) { await ev(`window.__SG.finishTyping()`); await sleep(30); continue; }
    if (info.pending) { await ev(`window.__SG.advance()`); await sleep(70); continue; }
    await ev(`window.__SG.advance()`);
    await sleep(110);
  }
  check('F1', '现有主线从 intro_wake 起至少推进 5 个节点', seen.length >= 6, seen.join(' -> '));
  const fErrs = cdp.consoleErrors().slice(fErr0);
  check('F2', '主线推进期间无 JS 控制台错误', fErrs.length === 0, fErrs.slice(0, 3).join(' | '));
  await shot('sf-f1-mainline.png');

  const allErrs = cdp.consoleErrors();
  check('Z0', '全程无 JS 控制台错误', allErrs.length === 0, allErrs.slice(0, 5).join(' | '));
} catch (err) {
  check('FATAL', '脚本执行异常', false, String((err && err.stack) || err));
} finally {
  const summary = {
    generatedAt: new Date().toISOString(),
    node: process.version,
    pass: results.filter((r) => r.pass).length,
    total: results.length,
    checks: results,
    notes,
    consoleErrors: cdp.consoleErrors(),
  };
  fs.writeFileSync(resultsPath, JSON.stringify(summary, null, 2));
  console.log(`\n结果：${summary.pass}/${summary.total} 通过；明细 ${resultsPath}`);
  await cdp.close();
  process.exit(summary.pass === summary.total ? 0 : 1);
}
