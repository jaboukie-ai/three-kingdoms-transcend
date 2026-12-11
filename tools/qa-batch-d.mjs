/* 批次D 最终质量门：新增能力独立复核 + 四项重试验证 + 打包校验反例
 * 严守真（quality-lead）· BATCH-D
 * 只驱动页面 / QA 沙箱产物，不改产品代码。
 * 产物：build/qa-shots/bd-*.png + build/qa-shots/batch-d-results.json
 * 运行：node tools/qa-batch-d.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'build', 'qa-shots');
fs.mkdirSync(shots, { recursive: true });
const resultsPath = path.join(shots, 'batch-d-results.json');
const baseUrl = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');
const nodeExe = process.execPath;

const cdp = await launch({ url: baseUrl, width: 1440, height: 900, port: 9391 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const errsAtStart = cdp.consoleErrors().length;

function check(id, name, pass, evidence = '') {
  const ok = !!pass;
  results.push({ id, name, pass: ok, evidence });
  console.log(`${ok ? 'PASS' : 'FAIL'} [${id}] ${name}${evidence ? ' :: ' + evidence : ''}`);
}
async function ev(expr, awaitPromise = false) { return cdp.evalJS(expr, awaitPromise); }
async function evJson(expr) {
  const s = await cdp.evalJS(`JSON.stringify(${expr})`);
  return s == null ? null : JSON.parse(s);
}
async function waitFor(expr, timeout = 10000) {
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
  if (!await waitFor(`document.readyState === 'complete' && ${want}`)) throw new Error(`导航失败：${query || '(无参数)'}`);
  await sleep(opts.wait ?? 380);
}
async function shot(name) {
  await cdp.evalJS(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`, true);
  await sleep(1500);
  await cdp.screenshot(path.join(shots, name));
}
async function startFormalGame() {
  await ev(`document.getElementById('title-start').click()`);
  await sleep(140);
  await ev(`document.getElementById('creation-start').click()`);
  await sleep(320);
}
async function formalSnapshot() {
  return JSON.stringify(await evJson(`window.SG.SaveStore.SLOTS.map(s => [s, localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, s))])`));
}
async function key(name, code, vk, modifiers = 0) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: vk, modifiers });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: vk, modifiers });
}

try {
  /* ===== 重试 a：旧档兼容（迁移读取）+ 仍拒绝场景 ===== */
  await open('');
  await ev(`localStorage.clear()`);
  const a0 = await evJson(`(() => {
    const p = window.__SG.app.pack;
    const st = window.SG.newState(p, 'QA旧档', 'male');
    st.currentNode = p.startNode; // 合法存档必须有当前节点
    const valid = JSON.parse(window.SG.SaveStore.exportText(p, st));
    const legacyNoDay = JSON.parse(JSON.stringify(valid));
    legacyNoDay.formatVersion = '1';
    delete legacyNoDay.state.day;
    legacyNoDay.state.vars.day = 7;
    const legacyBadMirror = JSON.parse(JSON.stringify(legacyNoDay));
    legacyBadMirror.state.vars.day = 0;
    const future = { ...valid, formatVersion: '9.9' };
    const badPack = { ...valid, packVersion: '9.9.9' };
    const crossPack = { ...valid, packId: 'another' };
    const str = (x) => JSON.stringify(x);
    const importOne = (x) => { const g = window.SG.SaveStore.importText(p, str(x)); return { status: g.status, error: g.error, day: g.data && g.data.state.day, format: g.data && g.data.formatVersion }; };
    return { migrated: importOne(legacyNoDay), fallback: importOne(legacyBadMirror), future: importOne(future), badPack: importOne(badPack), crossPack: importOne(crossPack), corrupt: window.SG.SaveStore.importText(p, 'not json').status };
  })()`);
  check('A-RETRY-1', '旧档 v1 可读：state.day 从 vars.day 补齐且 formatVersion 升到 0.1',
    a0.migrated.status === 'ok' && a0.migrated.day === 7 && a0.migrated.format === '0.1' &&
    a0.fallback.status === 'ok' && a0.fallback.day === 1, JSON.stringify({ migrated: a0.migrated, fallback: a0.fallback }));
  check('A-RETRY-2', '未来版本 / packVersion 不符 / 跨包 / 损坏 JSON 仍一律拒绝',
    a0.future.status === 'incompatible' && /格式版本不兼容/.test(a0.future.error || '') &&
    a0.badPack.status === 'incompatible' && a0.crossPack.status === 'invalid' && a0.corrupt === 'corrupt',
    JSON.stringify({ future: a0.future.error, badPack: a0.badPack.error, crossPack: a0.crossPack.error, corrupt: a0.corrupt }));
  await shot('bd-a-legacy-migration.png');

  /* ===== 重试 b/c：预览不覆盖 + 奖励不重发 ===== */
  // 先写一份正式档，供「继续上次只读正式档」验证。
  await ev(`(() => {
    const p = window.__SG.app.pack;
    const st = window.SG.newState(p, 'QA正式', 'male');
    st.currentNode = p.startNode;
    window.SG.SaveStore.write(p, '1', st, 'qa-formal');
  })()`);
  const formalBefore = await formalSnapshot();
  await open('?shot=ty_quiz_1&instant=1');
  const b0 = await evJson(`({
    preview: window.__SG.app.preview,
    badge: document.getElementById('preview-badge').textContent.trim(),
    node: window.__SG.state().currentNode,
    previewAuto: window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' }).savedAt
  })`);
  const bBefore = await evJson(`({ json: JSON.stringify(window.__SG.state()), steps: window.__SG.state().steps })`);
  await ev(`document.querySelector('.challenge__options .choice').click()`);
  await sleep(200);
  const bAnswered = await evJson(`({
    json: JSON.stringify(window.__SG.state()), token: window.__SG.pendingToken(), node: window.__SG.state().currentNode,
    previewAuto: window.SG.SaveStore.meta(window.__SG.app.pack, 'auto', { mode: 'preview' }).savedAt
  })`);
  check('B-RETRY-1', '?shot= 预览态常驻角标且答题后零状态变更',
    b0.preview && b0.badge.includes('预览模式 · 仅内存保存') && b0.node === 'ty_quiz_1' &&
    bAnswered.json === bBefore.json && !!bAnswered.token && bAnswered.previewAuto === b0.previewAuto,
    `token=${bAnswered.token} savedAt=${b0.previewAuto}`);
  check('B-RETRY-2', '预览答题/提交前后正式 localStorage 全槽快照字节级一致',
    (await formalSnapshot()) === formalBefore);
  await ev(`window.__SG.advance()`);
  await sleep(220);
  const cAfter = await evJson(`(() => {
    const s = window.__SG.state();
    return { node: s.currentNode, steps: s.steps, exp: (s.skills.biancai || {}).exp || 0, guan: (s.relations.guanyu || {}).friendliness || 0 };
  })()`);
  check('C-RETRY-1', '点继续恰好一次发奖 + 跳转',
    cAfter.node === 'ty_quiz_2' && cAfter.steps === bBefore.steps + 1 && cAfter.exp === 1 && cAfter.guan === 10, JSON.stringify(cAfter));
  const cDup = await evJson(`(() => {
    const token = ${JSON.stringify(bAnswered.token)};
    const e = window.__SG.app.engine;
    const metrics = () => { const s = e.state; return JSON.stringify({ steps: s.steps, exp: (s.skills.biancai || {}).exp || 0, guan: (s.relations.guanyu || {}).friendliness || 0, log: s.log.length }); };
    const before = metrics();
    const dup = e.commitChallenge(token);
    e.restoreTo('ty_quiz_1'); // 读档故意改回节点，只比对奖励数值
    const afterRestore = e.commitChallenge(token);
    return { dup, afterRestore, sameRewards: metrics() === before };
  })()`);
  check('C-RETRY-2', '重复 token / 读档后旧 token 均失效，不重复发奖',
    cDup.dup === false && cDup.afterRestore === false && cDup.sameRewards, JSON.stringify(cDup));
  check('B-RETRY-3', '提交后正式槽仍字节级未变', (await formalSnapshot()) === formalBefore);
  await shot('bd-bc-preview-reward.png');
  await open('');
  const bTitle = await evJson(`(() => { const b = document.getElementById('title-continue'); return { disabled: b.disabled, slot: b.dataset.slot || null }; })()`);
  check('B-RETRY-4', '标题「继续上次」只读正式档（槽位1）', !bTitle.disabled && bTitle.slot === '1', JSON.stringify(bTitle));

  /* ===== 送礼引擎化：UI 端到端 ===== */
  await open('?shot=first_choice&instant=1');
  await ev(`window.__SG.choose(0)`);
  await sleep(80);
  await ev(`window.__SG.goNode('rescue_clinic')`);
  await ev(`window.__SG.goNode('rescue_wake')`);
  await sleep(180);
  await ev(`(function(){
    const s = window.__SG.state(); s.items.medicine = 2; window.__SG.renderPresentStrip();
    const e = window.__SG.app.engine;
    window.__qaGiftCalls = { give: 0, avail: 0 };
    const g = e.giveGift.bind(e), a = e.availableGifts.bind(e);
    e.giveGift = function(){ window.__qaGiftCalls.give++; return g.apply(null, arguments); };
    e.availableGifts = function(){ window.__qaGiftCalls.avail++; return a.apply(null, arguments); };
  })()`);
  await sleep(100);
  await ev(`document.querySelector('.present-card[data-char="liubei"]').click()`);
  await sleep(120);
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(140);
  const g0 = await evJson(`({
    rows: [...document.querySelectorAll('.gift-row')].map(b => b.dataset.item),
    avail: window.__qaGiftCalls.avail,
    before: { med: window.__SG.state().items.medicine, fri: (window.__SG.state().relations.liubei||{}).friendliness || 0, log: window.__SG.state().log.length }
  })`);
  check('GIFT-1', '送礼清单由 engine.availableGifts 驱动（含 medicine / once）',
    g0.rows.includes('medicine') && g0.avail > 0, JSON.stringify(g0));
  await ev(`document.querySelector('.gift-row[data-item="medicine"]').click()`);
  await sleep(90);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(220);
  const g1 = await evJson(`(() => {
    const s = window.__SG.state();
    return {
      med: s.items.medicine, fri: (s.relations.liubei||{}).friendliness || 0, fam: (s.relations.liubei||{}).familiarity || 0,
      flag: !!s.flags.gift_liubei_medicine, log: s.log.length,
      toast: document.getElementById('toast-layer').textContent,
      give: window.__qaGiftCalls.give,
      menuBack: !!document.querySelector('#modal-body [data-act="gift"]')
    };
  })()`);
  check('GIFT-2', '一次送礼经 giveGift 原子结算：扣物 / 好感 / once 锁 / 日志',
    g1.med === g0.before.med - 1 && g1.fri === g0.before.fri + 8 && g1.flag === true &&
    g1.log === g0.before.log + 1 && g1.give === 1 && g1.menuBack,
    JSON.stringify({ med: g1.med, fri: g1.fri, fam: g1.fam, log: g1.log, give: g1.give }));
  const toastCount = (g1.toast.match(/友好度 \+8/g) || []).length;
  check('GIFT-3', '事件 toast 只出现一次（notice 事件复用，无重复 UI 提示）', toastCount === 1, `count=${toastCount} toast=${g1.toast.slice(0, 100)}`);
  await ev(`document.querySelector('#modal-body [data-act="gift"]').click()`);
  await sleep(140);
  const g2 = await evJson(`(() => ({ rows: [...document.querySelectorAll('.gift-row')].map(b => b.dataset.item) }))()`);
  const gReject = await evJson(`(() => {
    const e = window.__SG.app.engine;
    const entry = window.__SG.app.presentEntries.find(x => x.char === 'liubei');
    const before = JSON.stringify(e.state);
    const r = e.giveGift(entry, 'medicine');
    return { ok: r.ok, reason: r.reason, same: JSON.stringify(e.state) === before };
  })()`);
  check('GIFT-4', 'once 礼物再次赠送被拒，列表不再出现且状态零变更',
    !g2.rows.includes('medicine') && gReject.ok === false && !!gReject.reason && gReject.same,
    JSON.stringify({ rows: g2.rows, reject: gReject }));
  await shot('bd-gift-once.png');

  /* ===== 演出取消：切场景 / 读档后旧 beat 不推进 ===== */
  await open('');
  await ev(`localStorage.clear()`);
  await startFormalGame();
  await sleep(40);
  const beat1 = await ev(`window.__SG.app.beat`);
  await ev(`window.__SG.goNode('first_choice')`);
  await sleep(1300);
  const afterSwitch = await evJson(`({ node: window.__SG.app.node && window.__SG.app.node.id, beat: window.__SG.app.beat, seq: window.__SG.app.nodeSeq })`);
  check('BEAT-1', '纯演出节点途中切场景：旧 nodeSeq 续段被丢弃，剧情停在目标节点',
    beat1 === true && afterSwitch.node === 'first_choice' && afterSwitch.beat === false,
    `beatAtStart=${beat1} ${JSON.stringify(afterSwitch)}`);
  await shot('bd-beat-switch.png');
  await ev(`window.SG.SaveStore.write(window.__SG.app.pack, '1', window.__SG.state(), 'qa-beat')`);
  await ev(`window.__SG.goNode('intro_black')`);
  await sleep(30);
  await ev(`window.__SG.openSaveModal('load')`);
  await sleep(90);
  await ev(`document.querySelector('.slot [data-act="load"][data-slot="1"]').click()`);
  await sleep(90);
  await ev(`document.getElementById('confirm-ok').click()`);
  await sleep(1300);
  const afterLoad = await evJson(`({ node: window.__SG.app.node && window.__SG.app.node.id, beat: window.__SG.app.beat, seq: window.__SG.app.nodeSeq })`);
  check('BEAT-2', '纯演出节点途中读档：旧演出不推进，读档回到存档节点',
    afterLoad.node === 'first_choice' && afterLoad.beat === false, JSON.stringify(afterLoad));

  /* ===== 主题由内容包配置 ===== */
  const theme = await evJson(`(() => {
    const c = getComputedStyle(document.documentElement);
    const want = window.__SG.app.pack.manifest.theme;
    return {
      manifest: want.colors,
      accent: c.getPropertyValue('--sg-accent').trim(),
      bgBottom: c.getPropertyValue('--sg-bg-bottom').trim(),
      panel: c.getPropertyValue('--sg-panel').trim(),
      font: c.getPropertyValue('--sg-font').trim(),
      bodyBg: getComputedStyle(document.body).backgroundColor
    };
  })()`);
  check('THEME-1', 'manifest.theme 映射到 --sg-* CSS 变量并被页面实际消费',
    theme.accent === theme.manifest.accent && theme.bgBottom === theme.manifest.backgroundBottom &&
    theme.panel === theme.manifest.panel && /Microsoft YaHei/.test(theme.font),
    JSON.stringify({ accent: theme.accent, want: theme.manifest.accent, font: theme.font.slice(0, 60) }));
  await shot('bd-theme-default.png');

  /* ===== 背景图按 backgroundImage 加载 ===== */
  await ev(`window.SG.Scenes.show('taoyuan')`);
  await sleep(1800);
  const bg = await evJson(`(() => {
    const layer = document.querySelector('#scene-root .scene-layer.is-active');
    return {
      img: layer && layer.querySelector('img.scene-bg-image') ? layer.querySelector('img.scene-bg-image').getAttribute('src') : null,
      svg: !!(layer && layer.querySelector('svg.scene-art')),
      configured: window.__SG.app.pack.locations.get('taoyuan').backgroundImage
    };
  })()`);
  check('BG-1', 'locations[].backgroundImage 决定背景目录，三端图齐时加载 PNG',
    bg.configured === 'taoyuan' && !!bg.img && bg.img.includes(`assets/backgrounds/${bg.configured}/desktop.png`) && !bg.svg,
    JSON.stringify(bg));
  await shot('bd-bg-taoyuan.png');

  /* ===== 手机缺 phone.png 回退 SVG ===== */
  const missingInject = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(function(){
      window.__qaProbes = [];
      var d = Object.getOwnPropertyDescriptor(Image.prototype, 'src');
      if (!d) return;
      Object.defineProperty(Image.prototype, 'src', {
        configurable: true,
        get: function(){ return d.get.call(this); },
        set: function(v){
          var s = String(v);
          window.__qaProbes.push(s);
          if (/phone\\.png(?:\\?|$)/.test(s)) {
            setTimeout(function(){ if (this.onerror) this.onerror(new Event('error')); }.bind(this), 0);
            return;
          }
          d.set.call(this, v);
        }
      });
    })();`,
  });
  await open('?shot=county_city_hub&instant=1', { width: 390, height: 844, mobile: true });
  await ev(`window.SG.Scenes.show('taoyuan')`);
  await sleep(1800);
  const fb = await evJson(`(() => {
    const layer = document.querySelector('#scene-root .scene-layer.is-active');
    return {
      probes: window.__qaProbes.filter(x => x.indexOf('backgrounds/') >= 0),
      svg: !!(layer && layer.querySelector('svg.scene-art')),
      picture: !!(layer && layer.querySelector('picture.scene-picture'))
    };
  })()`);
  check('MOBILE-1', '三端变体任一缺失即回退 SVG（探测覆盖了 phone/tablet/desktop）',
    fb.svg && !fb.picture && ['phone.png', 'tablet.png', 'desktop.png'].every((n) => fb.probes.some((p) => p.includes(n))),
    JSON.stringify(fb));
  await shot('bd-mobile-fallback.png');
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: missingInject.identifier });

  /* ===== 弹窗键盘焦点 ===== */
  await open('');
  await startFormalGame();
  await ev(`document.getElementById('function-btn').focus()`);
  await ev(`document.querySelector('#function-menu [data-action="stats"]').click()`);
  await sleep(160);
  const f0 = await evJson(`({ open: window.__SG.app.modalOpen, inside: document.getElementById('modal').contains(document.activeElement), active: document.activeElement && document.activeElement.id })`);
  let escaped = false;
  for (let i = 0; i < 14; i++) {
    await key('Tab', 'Tab', 9);
    const inside = await ev(`document.getElementById('modal').contains(document.activeElement)`);
    if (!inside) { escaped = true; break; }
  }
  await key('Tab', 'Tab', 9, 8); // Shift+Tab 反向也应在面板内
  const shiftInside = await ev(`document.getElementById('modal').contains(document.activeElement)`);
  await ev(`document.getElementById('modal-close').click()`);
  await sleep(120);
  const f1 = await evJson(`({ open: window.__SG.app.modalOpen, active: document.activeElement && document.activeElement.id })`);
  check('FOCUS-1', '弹窗打开焦点进入面板、Tab/Shift+Tab 不逃逸、关闭归还触发元素',
    f0.open && f0.inside && !escaped && shiftInside && !f1.open && f1.active === 'function-btn',
    JSON.stringify({ f0, escaped, shiftInside, f1 }));
  await shot('bd-focus-return.png');

  /* ===== 替换内容包：旧档拒绝 + 新包开局 + 主题/背景跟随 ===== */
  const oldSaveRaw = await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 1))`);
  if (!oldSaveRaw) await ev(`window.SG.SaveStore.write(window.__SG.app.pack, '1', window.__SG.state(), 'qa-old-pack')`);
  const oldSave = await ev(`localStorage.getItem(SG.SaveStore.keyFor(window.__SG.app.pack, 1))`);
  const packInject = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(function(){
      var holder = {}, stored = null;
      Object.defineProperty(holder, 'sanguo', {
        configurable: true,
        get: function(){ return stored; },
        set: function(raw){
          if (raw && raw.manifest) {
            raw.manifest.id = 'sanguo_alt';
            raw.manifest.version = '0.3.0';
            if (raw.manifest.theme && raw.manifest.theme.colors) raw.manifest.theme.colors.accent = '#123456';
            var loc = (raw.locations || []).find(function(l){ return l.id === 'taoyuan'; });
            if (loc) loc.backgroundImage = 'county_shelter';
          }
          stored = raw;
        }
      });
      Object.defineProperty(window, 'SG_CONTENT_PACKS', { configurable: true, get: function(){ return holder; }, set: function(){} });
    })();`,
  });
  await open('');
  const p0 = await evJson(`(() => ({
    id: window.__SG.app.pack.id, version: window.__SG.app.pack.version,
    accent: getComputedStyle(document.documentElement).getPropertyValue('--sg-accent').trim(),
    cont: document.getElementById('title-continue').disabled,
    rejected: window.SG.validateSave(window.__SG.app.pack, ${oldSave})
  }))()`);
  check('PACK-1', '换包后：id/version 按新包、旧包档被拒、主题跟随新包、标题继续禁用',
    p0.id === 'sanguo_alt' && p0.version === '0.3.0' && p0.accent === '#123456' && p0.cont === true &&
    !!p0.rejected && /内容包/.test(p0.rejected), JSON.stringify(p0));
  await startFormalGame();
  await ev(`window.SG.Scenes.show('taoyuan')`);
  await sleep(1800);
  const p1 = await evJson(`(() => {
    const layer = document.querySelector('#scene-root .scene-layer.is-active');
    const img = layer && layer.querySelector('img.scene-bg-image');
    return { node: window.__SG.app.node && window.__SG.app.node.id, src: img ? img.getAttribute('src') : null, mode: window.__SG.app.mode };
  })()`);
  check('PACK-2', '新包可正常开局且背景按其 backgroundImage 配置渲染，不崩溃',
    p1.mode === 'game' && !!p1.node && !!p1.src && p1.src.includes('assets/backgrounds/county_shelter/desktop.png'), JSON.stringify(p1));
  await shot('bd-alt-pack.png');
  await ev(`window.SG.SaveStore.write(window.__SG.app.pack, '2', window.__SG.state(), 'qa-new-pack')`);
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: packInject.identifier });
  await open('');
  const p2 = await evJson(`(() => ({
    id: window.__SG.app.pack.id, accent: getComputedStyle(document.documentElement).getPropertyValue('--sg-accent').trim(),
    cont: document.getElementById('title-continue').disabled,
    slot: document.getElementById('title-continue').dataset.slot || null,
    altRead: window.SG.SaveStore.read(window.__SG.app.pack, '2', { mode: 'formal' }).status
  }))()`);
  check('PACK-3', '换回原包后主题恢复、旧档重新可读、新包档因跨包被拒',
    p2.id === 'sanguo' && p2.accent === '#8a2b1d' && p2.cont === false && p2.slot === '1' && p2.altRead === 'incompatible',
    JSON.stringify(p2));

  /* ===== 打包 schema / 入口 / 引用负例（Node 沙箱，不碰 content/**） ===== */
  const sandbox = path.join(root, 'build', 'qa-schema-sandbox');
  fs.rmSync(sandbox, { recursive: true, force: true });
  fs.mkdirSync(path.join(sandbox, 'tools'), { recursive: true });
  fs.mkdirSync(path.join(sandbox, 'schema'), { recursive: true });
  fs.mkdirSync(path.join(sandbox, 'content', 'sanguo', 'story'), { recursive: true });
  fs.mkdirSync(path.join(sandbox, 'web'), { recursive: true });
  fs.copyFileSync(path.join(root, 'tools', 'build-web-content.mjs'), path.join(sandbox, 'tools', 'build-web-content.mjs'));
  for (const f of fs.readdirSync(path.join(root, 'schema')).filter((x) => x.endsWith('.json'))) {
    fs.copyFileSync(path.join(root, 'schema', f), path.join(sandbox, 'schema', f));
  }
  const srcContent = path.join(root, 'content', 'sanguo');
  const dstContent = path.join(sandbox, 'content', 'sanguo');
  for (const f of fs.readdirSync(srcContent).filter((x) => x.endsWith('.json'))) fs.copyFileSync(path.join(srcContent, f), path.join(dstContent, f));
  for (const f of fs.readdirSync(path.join(srcContent, 'story')).filter((x) => x.endsWith('.json'))) {
    fs.copyFileSync(path.join(srcContent, 'story', f), path.join(dstContent, 'story', f));
  }
  fs.cpSync(path.join(srcContent, 'portraits'), path.join(dstContent, 'portraits'), { recursive: true });
  const buildScript = path.join(sandbox, 'tools', 'build-web-content.mjs');
  const runBuild = () => spawnSync(nodeExe, [buildScript], { encoding: 'utf8', cwd: root });
  const mf = path.join(dstContent, 'manifest.json');
  const sf = path.join(dstContent, 'story', '01_prologue.json');
  const mfOrig = fs.readFileSync(mf, 'utf8');
  const sfOrig = fs.readFileSync(sf, 'utf8');
  const control = runBuild();
  check('SCHEMA-0', '沙箱基线打包成功（证明负例失败由注入错误引起）', control.status === 0, `exit=${control.status}`);
  let m = JSON.parse(mfOrig); m.startNode = 'no_such_node'; fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  const badStart = runBuild(); fs.writeFileSync(mf, mfOrig);
  check('SCHEMA-1', 'startNode 不存在时打包失败', badStart.status === 1 && /startNode 指向不存在的节点/.test(badStart.stdout + badStart.stderr), `exit=${badStart.status}`);
  m = JSON.parse(mfOrig); m.formatVersion = '9.9'; fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  const badSchema = runBuild(); fs.writeFileSync(mf, mfOrig);
  check('SCHEMA-2', 'schema 类型/取值不符时打包失败', badSchema.status === 1 && /schema 校验/.test(badSchema.stdout + badSchema.stderr), `exit=${badSchema.status}`);
  let s = JSON.parse(sfOrig); s[0].next = 'no_such_node'; fs.writeFileSync(sf, JSON.stringify(s, null, 2));
  const badRef = runBuild(); fs.writeFileSync(sf, sfOrig);
  check('SCHEMA-3', '剧情引用不存在节点时打包失败', badRef.status === 1 && /next 指向不存在的节点/.test(badRef.stdout + badRef.stderr), `exit=${badRef.status}`);

  const errs = cdp.consoleErrors().slice(errsAtStart);
  check('Z0', '全流程无新增 JS 控制台错误', errs.length === 0, errs.slice(0, 5).join(' | '));
} catch (err) {
  check('FATAL', '脚本执行异常', false, String((err && err.stack) || err));
} finally {
  const summary = {
    generatedAt: new Date().toISOString(), node: process.version,
    pass: results.filter((r) => r.pass).length, total: results.length,
    checks: results, consoleErrors: cdp.consoleErrors().slice(errsAtStart),
  };
  fs.writeFileSync(resultsPath, JSON.stringify(summary, null, 2));
  console.log(`\n结果：${summary.pass}/${summary.total} 通过；明细 ${resultsPath}`);
  await cdp.close();
  process.exit(summary.pass === summary.total ? 0 : 1);
}
