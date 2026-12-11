/* 存储降级 / 版本迁移 / 事务回滚 · Node 测试
 * 运行：node web/tests/save.test.cjs
 *
 * 覆盖：
 *  1. 启动时 localStorage 对象本身抛异常（隐私模式 / 站点禁存储）
 *  2. 启动时读得到、写被拒（只读存储）
 *  3. 运行中写入超额（QuotaExceeded）：本槽内存、旧档仍可读、内存副本优先
 *  4. 连信封都造不出来（序列化失败）：「没有保存」，不是「仅本页保存」
 *  5. 旧格式 / 同包旧内容版本迁移（含节点改名）；跨包、未知格式、无法迁移一律拒绝
 *  6. 迁移失败不碰原档与当前自动档
 *  7. 跳转失败（无效节点 / 自动分支循环）整体回滚，奖励不落袋
 *  8. 旅行抵达：位置与 state.day 同一次提交，交通规则由引擎给
 */
'use strict';

const assert = require('node:assert');
const path = require('node:path');

global.window = global;
require(path.join(__dirname, '..', 'data', 'sanguo.js'));
require(path.join(__dirname, '..', 'js', 'core.js'));
require(path.join(__dirname, '..', 'js', 'save.js'));

const SG = global.SG;
let passed = 0;
const ok = (name) => {
  passed += 1;
  console.log(`  ✓ ${name}`);
};

/* ---------------------------- 测试替身 ---------------------------- */

/** 一个能正常存取、可随时改成抛错的 localStorage 替身。 */
function makeStorage(options) {
  const opts = options || {};
  const store = new Map();
  const quotaErr = () => {
    const err = new Error('quota');
    err.name = 'QuotaExceededError';
    return err;
  };
  const securityErr = () => {
    const err = new Error('SecurityError: storage is read-only');
    err.name = 'SecurityError';
    return err;
  };
  const ls = {
    failRead: !!opts.failRead,
    failWrite: !!opts.failWrite,
    writeError: opts.writeError || 'security', // 只读存储抛 SecurityError，超额抛 QuotaExceededError
    failKeys: null, // Set：只对某些键写失败（模拟单槽超额）
    writes: 0,
    setItem(k, v) {
      if (this.failWrite) throw this.writeError === 'quota' ? quotaErr() : securityErr();
      if (this.failKeys && this.failKeys.has(String(k))) throw quotaErr();
      this.writes += 1;
      store.set(String(k), String(v));
    },
    getItem(k) {
      if (this.failRead) throw new Error('SecurityError');
      return store.has(String(k)) ? store.get(String(k)) : null;
    },
    removeItem(k) {
      store.delete(String(k));
    },
    key(i) {
      if (this.failKeyIndex) throw new Error('SecurityError');
      const list = [...store.keys()];
      return i >= 0 && i < list.length ? list[i] : null;
    },
    get length() {
      if (this.failLength) throw new Error('SecurityError');
      return store.size;
    },
    keys: () => [...store.keys()],
    raw: store,
  };
  return ls;
}

function freshRuntime(ls) {
  // 每个场景都要换一次 localStorage 对象，让 SaveStore 重新探测能力
  global.localStorage = ls;
  SG.SaveStore.resetProbe();
  SG.SaveStore.setPreviewMode(false);
  SG.SaveStore.clearAll(null);
}

function newGame(name) {
  const pack = SG.buildPack(global.SG_CONTENT_PACKS.sanguo);
  const state = SG.newState(pack, name || '测试者', 'male');
  const engine = new SG.StoryEngine(pack, state);
  engine.start();
  return { pack, state, engine };
}

/* ---------------------------- 1. 启动时取不到 localStorage ---------------------------- */
{
  const original = Object.getOwnPropertyDescriptor(global, 'localStorage');
  Object.defineProperty(global, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('SecurityError: storage blocked');
    },
  });
  SG.SaveStore.resetProbe();

  const { pack, state } = newGame('禁存储');
  const caps = SG.SaveStore.capabilities();
  assert.strictEqual(caps.readable, false, '取对象都抛异常时必须判定为不可读');
  assert.strictEqual(caps.writable, false);

  const written = SG.SaveStore.write(pack, 1, state, '禁存储档');
  assert.strictEqual(written.ok, true, '取不到存储也要开得下去：写回内存副本');
  assert.strictEqual(written.persisted, false);
  assert.strictEqual(written.storedInMemory, true, '「仅本页保存」必须明确');
  assert.ok(written.error && written.error.includes('内存'), `文案要说清只在本页：${written.error}`);

  const back = SG.SaveStore.read(pack, 1);
  assert.ok(back.data, '本页内存副本仍可读');
  assert.strictEqual(back.source, 'memory');
  assert.strictEqual(back.volatile, true, '读回来的要标记为「没落盘」');

  // 还原成一个可写属性，后面的用例各自装自己的替身
  Object.defineProperty(global, 'localStorage', { configurable: true, writable: true, value: undefined });
  ok('启动时取 localStorage 对象即抛异常：读写判定为不可用、存档退回内存、文案说到「仅本页」');
}

/* ---------------------------- 2. 只读存储：读得到、写不了 ---------------------------- */
{
  const ls = makeStorage({ failWrite: true });
  freshRuntime(ls);

  const { pack, state } = newGame('只读');
  // 先塞一份“别人写好的旧档”进底层 store（绕过 setItem 的失败）
  const legacySave = SG.SaveStore.write(pack, 1, state, '旧档');
  assert.strictEqual(legacySave.persisted, false);

  const caps = SG.SaveStore.capabilities();
  assert.strictEqual(caps.readable, true, '写被拒不代表读不了');
  assert.strictEqual(caps.writable, false, '写能力要单独判定');
  assert.strictEqual(SG.SaveStore.available, false, '整体仍报告“不可写”');

  const w = SG.SaveStore.write(pack, 2, state, '新档');
  assert.strictEqual(w.persisted, false);
  assert.strictEqual(w.storedInMemory, true);
  assert.ok(/只读|写入/.test(w.error), `文案要说明是写不进去：${w.error}`);
  assert.strictEqual(SG.SaveStore.meta(pack, 2).data.summary, '新档', '内存副本要能读回来');
  ok('只读存储：读能力保持、写能力单列为 false，写入退回内存并说清原因');
}

/* ---------------------------- 3. 运行中单槽超额 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('超额');

  const first = SG.SaveStore.write(pack, 1, state, '槽一正式档');
  assert.strictEqual(first.persisted, true);
  const slot1Key = SG.SaveStore.keyFor(pack, 1);

  // 只让 2 号槽写失败（模拟这一档太大 / 配额刚好用完）
  ls.failKeys = new Set([SG.SaveStore.keyFor(pack, 2)]);
  state.vars.gold = 999;
  const second = SG.SaveStore.write(pack, 2, state, '槽二超额档');
  assert.strictEqual(second.persisted, false);
  assert.strictEqual(second.storedInMemory, true);
  assert.ok(/空间不足|内存/.test(second.error), `超额要说清只在本页：${second.error}`);

  // 其它旧档继续可读（而且读的是本机那份）
  const older = SG.SaveStore.read(pack, 1);
  assert.ok(older.data, '单槽超额不得牵连其它槽位');
  assert.strictEqual(older.data.summary, '槽一正式档');
  assert.strictEqual(older.source, 'storage');
  assert.ok(ls.raw.has(slot1Key));

  // 内存副本优先于同槽的旧持久档
  const slot2 = SG.SaveStore.read(pack, 2);
  assert.strictEqual(slot2.data.summary, '槽二超额档');
  assert.strictEqual(slot2.source, 'memory', '同槽内存副本必须压过旧持久档');

  // 磁盘恢复后重新写一次，内存副本应让位给真档
  ls.failKeys = null;
  const third = SG.SaveStore.write(pack, 2, state, '槽二补写');
  assert.strictEqual(third.persisted, true);
  const reread = SG.SaveStore.read(pack, 2);
  assert.strictEqual(reread.source, 'storage');
  assert.strictEqual(reread.volatile, false);
  ok('运行中单槽超额：只有该槽退内存、其它旧档照读、内存副本优先、恢复后回写正式档');
}

/* ---------------------------- 4. 序列化失败 = 没有保存 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('序列化');
  const cyclic = { a: null };
  cyclic.a = cyclic;
  const before = state.vars.gold;
  state.vars.gold = cyclic; // 不可 JSON 化的状态
  const res = SG.SaveStore.write(pack, 3, state, '坏档');
  assert.strictEqual(res.ok, false, '序列化失败必须报“没有保存”');
  assert.strictEqual(res.storedInMemory, false, '这时连内存副本都没有');
  assert.ok(res.error && res.error.includes('没有'), `文案要说到“没有保存”：${res.error}`);
  state.vars.gold = before;
  ok('状态无法序列化：明确报“没有保存”，不当成“仅本页保存”');
}

/* ---------------------------- 5. 版本迁移 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('迁移');

  // 5.1 同包旧内容版本 + 节点改名：迁移规则由「当前内容包」显式声明
  const raw = global.SG_CONTENT_PACKS.sanguo;
  const currentPack = SG.buildPack({
    ...raw,
    manifest: {
      ...raw.manifest,
      saveMigrations: { '0.2.0': { renameNodes: { old_tavern_node: 'day2_arrive' }, dropVars: ['legacy_flag'] } },
    },
  });
  const moved = SG.newState(currentPack, '迁移者', 'male');
  moved.currentNode = 'old_tavern_node';
  moved.vars.legacy_flag = 1;
  const env = {
    formatVersion: SG.SUPPORTED_FORMAT_VERSION,
    packId: currentPack.id,
    packVersion: '0.2.0',
    savedAt: new Date().toISOString(),
    summary: '旧版本档',
    state: moved,
  };
  const migrated = SG.SaveStore.importText(currentPack, JSON.stringify(env));
  assert.ok(!migrated.error, `同包旧版本应可迁移：${migrated.error}`);
  assert.strictEqual(migrated.data.state.currentNode, 'day2_arrive', '节点改名映射要生效');
  assert.strictEqual(migrated.data.__migrated.from, '0.2.0');
  assert.strictEqual(migrated.data.state.vars.legacy_flag, undefined, '废弃变量按规则丢弃');

  // 5.2 没有迁移规则的旧内容版本：拒绝，且说清楚是内容包版本
  const noRule = { ...env, packVersion: '0.0.9' };
  const rejected = SG.SaveStore.importText(currentPack, JSON.stringify(noRule));
  assert.ok(rejected.error && rejected.error.includes('内容包版本'), rejected.error);

  // 5.3 跨包：拒绝
  const cross = { ...env, packId: 'another_pack' };
  const crossErr = SG.SaveStore.importText(currentPack, JSON.stringify(cross));
  assert.ok(crossErr.error && crossErr.error.includes('另一个内容包'), crossErr.error);

  // 5.4 未知格式：拒绝
  const badFormat = { ...env, formatVersion: '9.9' };
  const fmtErr = SG.SaveStore.importText(currentPack, JSON.stringify(badFormat));
  assert.ok(fmtErr.error && fmtErr.error.includes('格式版本'), fmtErr.error);

  // 5.5 嵌套字段损坏：拒绝
  const brokenNested = JSON.parse(JSON.stringify({ ...env, packVersion: currentPack.version }));
  brokenNested.state.relations = { guanyu: { familiarity: 'x', friendliness: 0 } };
  const nestedErr = SG.SaveStore.importText(currentPack, JSON.stringify(brokenNested));
  assert.ok(nestedErr.error && nestedErr.error.includes('关系'), nestedErr.error);

  const brokenLog = JSON.parse(JSON.stringify({ ...env, packVersion: currentPack.version }));
  brokenLog.state.log = [{ kind: 'choice' }];
  const logErr = SG.SaveStore.importText(currentPack, JSON.stringify(brokenLog));
  assert.ok(logErr.error && logErr.error.includes('日志'), logErr.error);

  const brokenItems = JSON.parse(JSON.stringify({ ...env, packVersion: currentPack.version }));
  brokenItems.state.items = { medicine: -3 };
  const itemErr = SG.SaveStore.importText(currentPack, JSON.stringify(brokenItems));
  assert.ok(itemErr.error && itemErr.error.includes('物品'), itemErr.error);
  assert.ok(pack.id === currentPack.id);
  ok('同包旧版本按显式规则迁移（含节点改名）；无规则 / 跨包 / 未知格式 / 嵌套字段损坏一律拒绝');
}

/* ---------------------------- 6. 迁移失败不碰原档 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('迁移回滚');

  // 先写一份正常的自动档
  const good = SG.SaveStore.write(pack, 'auto', state, '好档');
  assert.strictEqual(good.persisted, true);
  const autoKey = SG.SaveStore.keyFor(pack, 'auto');
  const autoRawBefore = ls.raw.get(autoKey);

  // 再塞一份“旧版本但内部损坏”的档：读它会失败
  const broken = JSON.parse(JSON.stringify(good.data));
  broken.packVersion = '0.2.0';
  broken.state.steps = 'x';
  ls.raw.set(SG.SaveStore.keyFor(pack, 1), JSON.stringify(broken));

  const got = SG.SaveStore.read(pack, 1);
  assert.ok(got.error && got.error.includes('步数'), got.error);
  assert.strictEqual(got.status, 'corrupt', '结构损坏要归类为“损坏”，不要被版本问题盖住');

  // 迁移在副本上做：坏档的原文没被改写，自动档一个字节没动
  assert.strictEqual(ls.raw.get(SG.SaveStore.keyFor(pack, 1)), JSON.stringify(broken), '损坏档不得被迁移就地改写');
  assert.strictEqual(ls.raw.get(autoKey), autoRawBefore, '当前自动档不得被碰');
  assert.strictEqual(SG.SaveStore.read(pack, 'auto').data.summary, '好档');
  ok('迁移在副本上执行：损坏档不被改写、自动档不受牵连');
}

/* ---------------------------- 7. 跳转失败整体回滚 ---------------------------- */
{
  const { pack, state } = newGame('回滚');

  // 7.1 无效节点：choose 返回 false，状态一点没动
  assert.ok(state.currentNode);
  const before = JSON.stringify(state);
  const phantom = { id: 'phantom_choice', text: '跳向不存在的节点', goto: 'no_such_node', effects: [{ op: 'addVar', name: 'gold', amount: 500 }] };
  const fakeNode = { ...pack.nodes.get(state.currentNode), choices: [phantom] };
  pack.nodes.set(fakeNode.id, fakeNode);
  const chosen = newGame('回滚2').engine;
  // 用一个独立引擎，避免动到全局包里的其它节点
  const r = (() => {
    const bundle = newGame('回滚3');
    const nodeId = bundle.state.currentNode;
    const node = bundle.pack.nodes.get(nodeId);
    const testNode = { ...node, choices: [phantom] };
    bundle.pack.nodes.set(nodeId, testNode);
    const snapshot = JSON.stringify(bundle.state);
    const okChoose = bundle.engine.choose(phantom);
    return { okChoose, unchanged: JSON.stringify(bundle.state) === snapshot, gold: bundle.state.vars.gold };
  })();
  assert.strictEqual(r.okChoose, false, '无效跳转必须返回 false');
  assert.strictEqual(r.unchanged, true, '跳转失败时状态必须原样保留（奖励不得先落袋）');
  assert.strictEqual(state.vars.gold, 0);
  assert.ok(chosen);
  pack.nodes.delete(fakeNode.id);

  // 7.2 自动分支循环：超过上限即失败，且不留下半截效果
  const loopBundle = newGame('循环');
  const lp = loopBundle.pack;
  lp.nodes.set('loop_a', {
    id: 'loop_a', chapter: null, location: null, day: null, time: null, speaker: null, voice: null,
    portrait: null, text: '', onEnter: [{ op: 'addVar', name: 'gold', amount: 100 }],
    branches: [{ if: null, goto: 'loop_b' }], next: null, choices: [], challenge: null,
    ending: null, present: null, visitEnd: false, entrances: null, sourceFile: '',
  });
  lp.nodes.set('loop_b', {
    id: 'loop_b', chapter: null, location: null, day: null, time: null, speaker: null, voice: null,
    portrait: null, text: '', onEnter: [], branches: [{ if: null, goto: 'loop_a' }],
    next: null, choices: [], challenge: null, ending: null, present: null, visitEnd: false,
    entrances: null, sourceFile: '',
  });
  const goldBefore = loopBundle.state.vars.gold;
  const snapshot = JSON.stringify(loopBundle.state);
  const entered = loopBundle.engine.enterNode('loop_a');
  assert.strictEqual(entered, false, '分支循环必须判失败');
  assert.strictEqual(JSON.stringify(loopBundle.state), snapshot, '循环失败不得留下任何效果');
  assert.strictEqual(loopBundle.state.vars.gold, goldBefore);

  // 7.3 挑战结算跳转失败：不发奖、事务保留（可重试）
  const quiz = newGame('挑战回滚');
  assert.ok(quiz.engine.restoreTo('ty_quiz_1'));
  const answered = quiz.engine.answerChallenge(0, { deferGoto: true });
  assert.ok(answered && answered.token);
  const quizNode = quiz.pack.nodes.get('ty_quiz_1');
  const goodGoto = quizNode.challenge.success.goto;
  quizNode.challenge.success.goto = 'missing_node';
  const beforeCommit = JSON.stringify(quiz.state);
  const committed = quiz.engine.commitChallenge(answered.token);
  assert.strictEqual(committed, false, '跳转无效时挑战不得提交');
  assert.strictEqual(JSON.stringify(quiz.state), beforeCommit, '失败时技能经验 / 关系 / 步数都不得变化');
  quizNode.challenge.success.goto = goodGoto;
  assert.strictEqual(quiz.engine.commitChallenge(answered.token), true, '修好跳转后同一事务可再提交一次');
  assert.strictEqual(quiz.state.steps, 1);
  ok('无效节点 / 自动分支循环 / 挑战结算跳转失败：一律整体回滚，奖励不落袋，事务可重试');
}

/* ---------------------------- 8. 旅行抵达：位置与日期一次提交 ---------------------------- */
{
  const { pack, state, engine } = newGame('旅行');
  // 交通规则归引擎
  assert.strictEqual(SG.travelHours(9, 'road'), 1, '9 里官道 = 1 时辰');
  assert.strictEqual(SG.travelHours(10, 'road'), 2);
  assert.strictEqual(SG.travelHours(30, 'trail'), Math.ceil(30 / 6.5));
  assert.strictEqual(SG.travelHours(30, 'trail', { horseBonus: 0.15 }), Math.round(Math.ceil(30 / 6.5) * 0.85));
  assert.strictEqual(SG.travelHours(30, 'trail', { forced: true }), Math.round(Math.ceil(30 / 6.5) * 0.7));

  const day0 = state.day;
  const hour0 = state.hour == null ? 0 : state.hour;
  const res = engine.arrive({ mapNode: 'zhuo', hours: 5 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(state.mapState.node, 'zhuo', '抵达要写位置');
  const expectedTotal = day0 * 12 + hour0 + 5;
  assert.strictEqual(res.day, Math.floor(expectedTotal / 12), '日期由 state.day 统一给出');
  assert.strictEqual(state.day, res.day, '不另设一套游戏日期');
  assert.strictEqual(state.vars.day, state.day, 'vars.day 只是镜像');

  // 跨日：一次抵达就落到下一天
  const crossed = engine.arrive({ mapNode: 'zhuo', hours: 13 });
  assert.ok(crossed.crossed >= 1, '跨日要如实报告');
  assert.strictEqual(state.vars.day, state.day);
  ok('旅行抵达：位置与 state.day 同一次提交，交通规则由引擎给，vars.day 仅作镜像');
}

/* ---------------------------- 9. 手动档不限个数 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('多档');

  // 9.1 存到超出 1..4 的槽位：能列出、能读回、latest 能选中它
  const auto = SG.SaveStore.write(pack, 'auto', state, '自动档');
  assert.strictEqual(auto.persisted, true);
  state.vars.gold = 777;
  const big = SG.SaveStore.write(pack, '7', state, '七号档');
  assert.strictEqual(big.ok, true);
  assert.strictEqual(big.persisted, true, '新槽位应能真正写进本机');

  const slots = SG.SaveStore.slotsFor(pack);
  assert.deepStrictEqual(slots, ['auto', '7'], "实际存在的槽位是 ['auto','7']");
  assert.strictEqual(slots[0], 'auto', 'auto 永远排第一');

  const list = SG.SaveStore.listMetas(pack);
  const names = list.map((m) => m.slot);
  assert.deepStrictEqual(names, ['auto', '1', '2', '3', '4', '7'], 'listMetas = 真实槽位 + 预置 1..4，按数字升序');
  assert.strictEqual(list[list.length - 1].label, '七号档', '超出 1..4 的档也要列出来');

  const back7 = SG.SaveStore.read(pack, '7');
  assert.ok(back7.data, 'read(pack, 7) 要能读回');
  assert.strictEqual(back7.data.summary, '七号档');
  assert.strictEqual(back7.data.state.vars.gold, 777);

  // 让 7 号档成为最新（savedAt 靠后），latest 必须选中它而不是 auto
  const env7 = JSON.parse(ls.raw.get(SG.SaveStore.keyFor(pack, '7')));
  env7.savedAt = new Date(Date.now() + 60 * 1000).toISOString();
  ls.raw.set(SG.SaveStore.keyFor(pack, '7'), JSON.stringify(env7));
  const newest = SG.SaveStore.latest(pack);
  assert.ok(newest, 'latest 必须能选中');
  assert.strictEqual(newest.slot, '7', 'latest 要遍历发现的槽位，不能只看固定的 1..4');
  assert.strictEqual(newest.label, '七号档');
  ok('另存到 7 号档：listMetas 列出、read 读回、latest 选中（最新档不被预置槽位框住）');
}

/* ---------------------------- 10. nextSlotId 不复用被删的号 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('编号');

  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '1', '没有任何手动档时下一个是 1');

  for (const slot of ['1', '2', '3', '4', '5']) SG.SaveStore.write(pack, slot, state, `档${slot}`);
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '6', '现有最大 5，下一个是 6');

  // 删掉中间的 3 号：下一个仍应是 6（不复用 3）
  SG.SaveStore.remove(pack, '3');
  assert.strictEqual(SG.SaveStore.read(pack, '3').empty, true, '3 号确实删掉了');
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '6', '删掉中间档后不得复用它的号');

  // 再删掉 4 号，最大号仍是 5：下一个还是 6
  SG.SaveStore.remove(pack, '4');
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '6', '连续删中间档也不往回填');

  // 删掉最大号 5：按「剩余最大 +1」回落，此时 3/4/5 都空着，仍给 6 之外的最小安全号
  SG.SaveStore.remove(pack, '5');
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '3', '删掉最大号后按剩余最大（2）+1');

  // 有 7 号时以 7 为准
  SG.SaveStore.write(pack, '7', state, '七');
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '8', '超出 1..4 的数字槽位同样参与取最大');
  ok('nextSlotId：空档给 1、取现有最大号 +1、删中间档不复用旧号、非预置号同样参与');
}

/* ---------------------------- 11. clearAll 清掉新槽位 ---------------------------- */
{
  const ls = makeStorage();
  freshRuntime(ls);
  const { pack, state } = newGame('清档');

  for (const slot of ['auto', '1', '4', '7', '12']) SG.SaveStore.write(pack, slot, state, `档${slot}`);
  const newKeys = ['auto', '1', '4', '7', '12'].map((s) => SG.SaveStore.keyFor(pack, s));
  const legacyKey = SG.SaveStore.legacyKeyFor('7');
  ls.raw.set(legacyKey, ls.raw.get(SG.SaveStore.keyFor(pack, '7'))); // 旧键里也留一份
  for (const key of newKeys) assert.ok(ls.raw.has(key), `清档前应存在：${key}`);
  assert.ok(ls.raw.has(legacyKey), '旧键也塞了一份');

  SG.SaveStore.clearAll(pack);

  for (const key of newKeys) assert.strictEqual(ls.raw.has(key), false, `clearAll 必须连新槽位键一起删掉：${key}`);
  assert.strictEqual(ls.raw.has(legacyKey), false, '旧键兼容路径也要清');
  assert.deepStrictEqual(SG.SaveStore.slotsFor(pack), ['auto'], '清完后只剩 auto（自动档语义上始终存在）');
  assert.strictEqual(SG.SaveStore.read(pack, '7').empty, true);
  assert.strictEqual(SG.SaveStore.read(pack, '12').empty, true);
  ok('clearAll：连 7 / 12 这种超出 1..4 的槽位（含旧键）一起从存储里真正清掉');
}

/* ---------------------------- 12. 内存降级路径下的槽位发现 ---------------------------- */
{
  const ls = makeStorage({ failWrite: true });
  freshRuntime(ls);
  const { pack, state } = newGame('降级');

  const w = SG.SaveStore.write(pack, '9', state, '内存九号');
  assert.strictEqual(w.persisted, false);
  assert.strictEqual(w.storedInMemory, true);

  // localStorage 全不可用时，仅凭内存副本也要发现槽位
  const blocked = makeStorage({ failRead: true });
  global.localStorage = blocked;
  SG.SaveStore.resetProbe();
  assert.deepStrictEqual(SG.SaveStore.slotsFor(pack), ['auto', '9'], '内存降级下也能发现槽位');
  assert.strictEqual(SG.SaveStore.nextSlotId(pack), '10');
  const list = SG.SaveStore.listMetas(pack);
  assert.strictEqual(list[list.length - 1].slot, '9', '降级下的新档也要出现在列表里');
  assert.strictEqual(SG.SaveStore.latest(pack).slot, '9');

  // length / key(i) 抛异常时不得崩，仍返回已收集到的部分
  const partial = makeStorage();
  partial.failLength = true;
  global.localStorage = partial;
  SG.SaveStore.resetProbe();
  // 这时存储整个读不到，只剩上一步留在内存里的 9 号档
  assert.deepStrictEqual(SG.SaveStore.slotsFor(pack), ['auto', '9'], 'length 抛异常也要返回部分结果而不是抛');

  // key(i) 抛异常同样只跳到下一格
  const badKey = makeStorage();
  global.localStorage = badKey;
  SG.SaveStore.resetProbe();
  badKey.raw.set(SG.SaveStore.keyFor(pack, '3'), 'anything');
  badKey.failKeyIndex = true;
  assert.deepStrictEqual(SG.SaveStore.slotsFor(pack), ['auto', '9'], 'key(i) 抛异常不得让整次发现失败');
  ok('内存降级 + length/key(i) 抛异常：discoverSlots 只凭内存键发现槽位，异常全部吞掉不抛');
}

console.log(`\n全部通过：${passed} 组断言。`);
