/* 网页运行时 · 剧情引擎全路径测试（Node，不需要浏览器）
 * 运行：node web/tests/engine.test.cjs
 */
'use strict';

const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');

global.window = global;
require(path.join(__dirname, '..', 'data', 'sanguo.js'));
require(path.join(__dirname, '..', 'js', 'core.js'));
require(path.join(__dirname, '..', 'js', 'save.js'));

const SG = global.SG;
let passed = 0;
function ok(name) {
  passed += 1;
  console.log(`  ✓ ${name}`);
}

function newGame(name = '测试者', gender = 'male') {
  const pack = SG.buildPack(global.SG_CONTENT_PACKS.sanguo);
  const state = SG.newState(pack, name, gender);
  const engine = new SG.StoryEngine(pack, state);
  const notices = [];
  const logs = [];
  engine.on('notice', (n) => notices.push(n));
  engine.on('logged', (l) => logs.push(l));
  engine.start();
  return { pack, state, engine, notices, logs };
}

function currentHasChoices(engine) {
  const n = engine.current;
  return !!(n && n.choices && n.choices.some((c) => engine.isVisible(c)));
}

function runToChoice(engine, limit = 500) {
  for (let i = 0; i < limit; i++) {
    const n = engine.current;
    if (!n) throw new Error('当前节点为空');
    if (n.ending) return n;
    if (n.challenge) return n;
    if (currentHasChoices(engine)) return n;
    if (n.next) {
      engine.continue();
      continue;
    }
    throw new Error(`节点 ${n.id} 无法继续`);
  }
  throw new Error('超过步数上限');
}

function runUntil(engine, id, limit = 800) {
  for (let i = 0; i < limit; i++) {
    const n = engine.current;
    if (!n) throw new Error('当前节点为空');
    if (n.id === id) return n;
    if (!n.next) throw new Error(`节点 ${n.id} 无法继续到 ${id}`);
    engine.continue();
  }
  throw new Error(`未到达节点 ${id}`);
}

function choose(engine, id) {
  const c = engine.current.choices.find((x) => x.id === id);
  assert.ok(c, `找不到选项 ${id}（当前 ${engine.current.id}）`);
  assert.ok(engine.isVisible(c), `选项 ${id} 不可见`);
  assert.ok(engine.isEnabled(c), `选项 ${id} 不可用`);
  const ok = engine.choose(c);
  assert.ok(ok, `选择 ${id} 失败`);
}

function answer(engine, index) {
  const res = engine.answerChallenge(index, { deferGoto: true });
  assert.ok(res, '答题失败');
  if (res.outcome.text) {
    // 模拟界面先展示结果文字，再继续
    engine.goTo(res.outcome.goto);
  }
  return res;
}

// ---------- 1. 内容包基本结构 ----------
{
  const { pack } = newGame();
  assert.strictEqual(pack.id, 'sanguo');
  assert.ok(pack.nodes.size >= 106, '节点数不应少于原序章');
  assert.ok(pack.nodes.has(pack.startNode));
  assert.strictEqual(pack.rules.skillExpPerLevel, 5);
  ok(`内容包结构：${pack.nodes.size} 个节点、起始节点、规则`);
}

// ---------- 2. 每条连接都存在 ----------
{
  const { pack } = newGame();
  let links = 0;
  for (const node of pack.nodes.values()) {
    if (node.next) {
      assert.ok(pack.nodes.has(node.next), `${node.id} -> next ${node.next}`);
      links++;
    }
    for (const b of node.branches) {
      assert.ok(pack.nodes.has(b.goto), `${node.id} -> branch ${b.goto}`);
      links++;
    }
    for (const c of node.choices) {
      assert.ok(pack.nodes.has(c.goto), `${node.id} -> choice ${c.id} ${c.goto}`);
      links++;
    }
    if (node.challenge) {
      assert.ok(pack.nodes.has(node.challenge.success.goto), `${node.id} -> success`);
      assert.ok(pack.nodes.has(node.challenge.failure.goto), `${node.id} -> failure`);
      links += 2;
    }
  }
  ok(`全部 ${links} 条剧情连接均指向存在的节点`);
}

// ---------- 3. 所有条件与效果都能无异常求值 ----------
{
  const { pack, state, engine } = newGame();
  let conditions = 0;
  let effects = 0;
  for (const node of pack.nodes.values()) {
    for (const c of node.choices) {
      engine.isVisible(c);
      engine.isEnabled(c);
      conditions += 2;
      for (const fx of c.effects || []) effects++;
    }
    for (const b of node.branches) {
      SG.evalCondition(pack, state, b.if);
      conditions++;
    }
    effects += node.onEnter.length;
    if (node.challenge) {
      assert.ok(node.challenge.options.length >= 2);
      assert.ok(node.challenge.answer >= 0 && node.challenge.answer < node.challenge.options.length);
    }
  }
  assert.ok(conditions > 0);
  ok(`条件求值 ${conditions} 次、效果声明 ${effects} 条，无异常`);
}

// ---------- 4. 路线 A：救人 → 拜义父 → 帮庄客 → 请教刀法 → 桃园同席 ----------
{
  const { pack, engine, state } = newGame('阿备', 'male');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'first_choice');
  choose(engine, 'save');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'rescue_choice');
  choose(engine, 'adopt');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  assert.strictEqual(state.vars.identity, '刘备义子');
  choose(engine, 'go_shelter');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'shelter_menu');
  choose(engine, 'shelter_rest');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day2_help_choice');
  choose(engine, 'help');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day3_gy_talk');
  choose(engine, 'sword');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_guest');
  choose(engine, 'join');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_feast');
  choose(engine, 'quiz');
  node = runToChoice(engine);
  assert.ok(node.challenge, '应进入行酒令挑战');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.ok(node.challenge, '应进入第二道行酒令');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ending_demo');
  assert.ok(state.visited.includes('ty_wrap'), '应经过 ty_wrap');
  assert.ok(node.ending);
  assert.strictEqual(node.ending.title, '序章·终');
  assert.strictEqual(state.vars.identity, '桃园第四人');
  assert.strictEqual(state.flags.sworn_fourth, true);
  assert.ok(state.skills.wuyi.exp >= 2, '应获得武艺经验');
  assert.ok(state.relations.zhangfei.friendliness >= 20);
  assert.ok(state.log.length > 0);
  ok('路线 A：救人→义父→帮工→刀法→同席→酒令→结局');
}

// ---------- 5. 路线 B：拦官军 → 刘备死 → 野民身份 → 入涿县城 ----------
{
  const { engine, state } = newGame('阿拦', 'male');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'first_choice');
  choose(engine, 'confront');
  node = runUntil(engine, 'nameless_ending');
  assert.strictEqual(node.id, 'nameless_ending');
  assert.strictEqual(state.vars.identity, '无名野民');
  assert.strictEqual(state.vars.history_drift, 20);
  assert.strictEqual(state.flags.nameless_wanderer, true);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  ok('路线 B：拦官军→埋葬→野民身份→入涿县城');
}

// ---------- 6. 女性分支：义女 ----------
{
  const { engine, state } = newGame('阿女', 'female');
  runToChoice(engine);
  choose(engine, 'save');
  runToChoice(engine);
  choose(engine, 'adopt');
  runToChoice(engine);
  assert.strictEqual(state.vars.identity, '刘备义女');
  ok('女性角色选择拜义父 → 义女');
}

// ---------- 7. 条件语义：levelGte 按等级、expGte 按经验 ----------
{
  const { pack, state } = newGame();
  state.skills.wuyi.exp = 5; // 每级 5 点 → 2 级
  assert.strictEqual(SG.levelFor(5, 5, 10), 2);
  assert.strictEqual(SG.evalCondition(pack, state, { skill: 'wuyi', levelGte: 3 }), false);
  assert.strictEqual(SG.evalCondition(pack, state, { skill: 'wuyi', expGte: 5 }), true);
  state.skills.wuyi.exp = 10; // 3 级
  assert.strictEqual(SG.evalCondition(pack, state, { skill: 'wuyi', levelGte: 3 }), true);
  ok('技能条件：levelGte 按等级比较（修正旧实现按经验比较的问题）');
}

// ---------- 8. 变量格式与模板 ----------
{
  assert.strictEqual(SG.formatValue(30), '30');
  assert.strictEqual(SG.formatValue(30.5), '30.5');
  assert.strictEqual(SG.formatValue(30.456), '30.46');
  assert.strictEqual(SG.renderTemplate('我叫{player.name}，钱财 {gold}。', (n) => (n === 'player.name' ? '阿备' : n === 'gold' ? '30' : null)), '我叫阿备，钱财 30。');
  assert.strictEqual(SG.renderTemplate('未知 {nope}', () => null), '未知 {nope}');
  ok('模板占位符与数值格式');
}

// ---------- 9. 存档往返与损坏检测 ----------
{
  const { pack, engine, state } = newGame('存档测试');
  runToChoice(engine);
  choose(engine, 'save');
  const summary = engine.sceneSummary;
  SG.SaveStore.write(pack, 1, state, summary);
  const got = SG.SaveStore.read(pack, 1);
  assert.ok(!got.error, got.error);
  assert.strictEqual(got.data.state.vars['player.name'], '存档测试');
  assert.strictEqual(got.data.summary, summary);
  assert.strictEqual(got.data.state.currentNode, state.currentNode);

  const bad = SG.SaveStore.importText(pack, '{"state":{"currentNode":"not_exist"}}');
  assert.ok(bad.error);
  const broken = SG.SaveStore.importText(pack, 'not json');
  assert.ok(broken.error);
  ok('存档写入/读取/损坏与非法节点拒绝');
}

// ---------- 10. 立绘文件齐全 ----------
{
  const { pack } = newGame();
  const root = path.join(__dirname, '..');
  let count = 0;
  for (const c of pack.characters.values()) {
    for (const p of c.portraits || []) {
      const file = path.join(root, 'assets', p.image);
      assert.ok(fs.existsSync(file), `缺少立绘 ${file}`);
      count++;
    }
  }
  ok(`立绘文件齐全（${count} 张，已抠透明底）`);
}

// ---------- 11. 全部节点可达（talkNode 聊天链视为额外可达根）----------
{
  const { pack } = newGame();
  const seen = new Set();
  const queue = [pack.startNode];
  // 在场人物 talkNode 作为额外的可达性根：聊天链不从 startNode 进入，但依然是合法入口
  const talkRoots = new Set();
  for (const loc of pack.locations.values()) {
    for (const e of loc.presentCharacters || []) if (e && e.talkNode) talkRoots.add(e.talkNode);
  }
  for (const n of pack.nodes.values()) {
    for (const e of (n.present && n.present.characters) || []) if (e && e.talkNode) talkRoots.add(e.talkNode);
  }
  queue.push(...talkRoots);
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const n = pack.nodes.get(id);
    if (!n) continue;
    if (n.next) queue.push(n.next);
    for (const b of n.branches) queue.push(b.goto);
    for (const c of n.choices) queue.push(c.goto);
    if (n.challenge) {
      queue.push(n.challenge.success.goto, n.challenge.failure.goto);
    }
  }
  const unreachable = [...pack.nodes.keys()].filter((id) => !seen.has(id));
  assert.deepStrictEqual(unreachable, [], `存在不可达节点：${unreachable.join(', ')}`);
  ok(`全部 ${pack.nodes.size} 个节点从起点或聊天入口可达（含 ${talkRoots.size} 个 talkNode 根）`);
}

// ---------- 12. 在场人物系统：buildPack 保留新字段 ----------
{
  const { pack } = newGame();
  const wake = pack.nodes.get('rescue_wake');
  assert.ok(wake.present, 'rescue_wake 应保留 present 字段');
  assert.strictEqual(wake.present.mode, 'set');
  assert.strictEqual(wake.present.characters[0].char, 'liubei');
  const end = pack.nodes.get('talk_liubei_clinic_end');
  assert.strictEqual(end.visitEnd, true, 'visitEnd 应被白名单保留');
  const clinic = pack.locations.get('clinic');
  assert.strictEqual(clinic.presentCharacters[0].char, 'doctor', '地点对象应原样保留 presentCharacters');
  const doctor = pack.characters.get('doctor');
  assert.ok(Array.isArray(doctor.gifts) && doctor.gifts.length === 2, '角色对象应原样保留 gifts');
  ok('buildPack 白名单保留 present / visitEnd / presentCharacters / gifts');
}

// ---------- 13. presentList：过滤 / 去重 / 优先级 / 排序 ----------
{
  const { pack, state } = newGame();
  const mk = (char, order, extra) => Object.assign({ char, order }, extra || {});
  // 地点常驻：clinic(doctor) + 剧情临时(doctor 覆盖 + liubei)
  state.location = 'clinic';
  state.presentTemp = {
    location: 'clinic',
    characters: [
      mk('doctor', 0, { label: '临时医者', talkNode: 'talk_doctor_clinic_1' }),
      mk('liubei', 10, { portrait: 'wounded', label: '重伤卧榻' }),
      mk('player', 0), // 应被过滤
      mk('ghost_char', 0), // 不存在角色，应被过滤
    ],
  };
  const list = SG.presentList(pack, state);
  const ids = list.map((e) => e.char);
  assert.deepStrictEqual(ids, ['doctor', 'liubei'], `去重后应为 doctor+liubei，实际 ${ids}`);
  assert.strictEqual(list[0].label, '临时医者', '剧情临时应覆盖地点常驻同 id 项');
  assert.strictEqual(list[1].portrait, 'wounded');

  // showIf 实时过滤：saved_liubei 未置位 → liubei 消失
  state.presentTemp.characters[1].showIf = { flag: 'saved_liubei' };
  assert.strictEqual(SG.presentList(pack, state).length, 1, 'showIf 为假时 liubei 应被剔除');
  state.flags.saved_liubei = true;
  assert.strictEqual(SG.presentList(pack, state).length, 2, 'showIf 置位后 liubei 应实时出现');

  // 换场景后 presentTemp.location 不符 → 临时班底不生效
  state.location = 'street_market';
  assert.strictEqual(SG.presentList(pack, state).length, 0, '换场景后临时班底不应生效，且街市无常驻');
  ok('presentList：过滤 / 按 char 去重 / 剧情临时覆盖常驻 / showIf 实时 / 场景隔离');
}

// ---------- 14. enterNode 生命周期：set / add / clear / 换场景清空 ----------
{
  const { pack, state, engine } = newGame();
  // 模拟已置身医馆（救人会置位 saved_liubei，此后 rescue_wake 节点带 present）
  state.location = 'clinic';
  state.flags.saved_liubei = true;
  engine.enterNode('rescue_wake');
  assert.ok(state.presentTemp, 'rescue_wake 应生成 presentTemp');
  assert.strictEqual(state.presentTemp.location, 'clinic');
  assert.strictEqual(state.presentTemp.characters[0].char, 'liubei');
  const withLb = SG.presentList(pack, state).map((e) => e.char);
  assert.deepStrictEqual(withLb, ['doctor', 'liubei'], '医馆应有医者+刘备');

  // add：追加一个临时项（用临时角色 vendor_road），且它覆盖同 id 的常驻项
  engine.applyPresent({ mode: 'add', characters: [{ char: 'vendor_road', label: '临时掌柜' }] });
  const afterAdd = SG.presentList(pack, state);
  assert.ok(afterAdd.some((e) => e.char === 'vendor_road' && e.label === '临时掌柜'), 'add 应追加临时项');

  // 换到街市场景的节点 → 临时班底整体清空
  engine.enterNode('rescue_leave_night'); // location: street_market
  assert.strictEqual(state.presentTemp, null, '换场景应清空 presentTemp');
  assert.deepStrictEqual(SG.presentList(pack, state).map((e) => e.char), [], '街市无常驻人物，列表应为空');

  // clear：显式清空
  state.location = 'clinic';
  engine.applyPresent({ mode: 'set', characters: [{ char: 'liubei' }] });
  assert.strictEqual(state.presentTemp.characters.length, 1);
  engine.applyPresent({ mode: 'clear' });
  assert.strictEqual(state.presentTemp, null, 'clear 应清空临时班底');
  ok('enterNode 生命周期：set 生成 / add 追加 / clear 清空 / 换场景清空');
}

// ---------- 15. 拜访态：不写主线状态、不触发 nodeEntered、onEnter 执行、endVisit 恢复 ----------
{
  const { pack, state, engine } = newGame();
  const mainId = state.currentNode;
  const mainVisited = state.visited.slice();
  const mainLoc = state.location;
  let nodeEnteredCount = 0;
  engine.on('nodeEntered', () => { nodeEnteredCount++; });

  assert.strictEqual(engine.visit('talk_liubei_clinic_1'), true);
  assert.strictEqual(engine.visiting, true);
  assert.strictEqual(state.currentNode, mainId, '拜访不应改写主线 currentNode');
  assert.strictEqual(state.location, mainLoc, '拜访不应改写主线 location');
  assert.deepStrictEqual(state.visited, mainVisited, '拜访不应追加 visited');
  assert.strictEqual(nodeEnteredCount, 0, '拜访推进不应 emit nodeEntered（避免界面自动存档）');
  assert.strictEqual(engine.visitNode.id, 'talk_liubei_clinic_1');

  // 推进到 choice 节点，选"问伤势"→ onEnter 加熟悉度，落点 visitEnd
  const relBefore = (state.relations.liubei && state.relations.liubei.familiarity) || 0;
  engine.continue(); // -> talk_liubei_clinic_2
  assert.strictEqual(engine.visitNode.id, 'talk_liubei_clinic_2');
  const ask = engine.visitNode.choices.find((c) => c.id === 'ask_wound');
  engine.choose(ask); // -> talk_liubei_ask_wound (+1 熟悉度) -> next 需 continue
  const relAfter = (state.relations.liubei && state.relations.liubei.familiarity) || 0;
  assert.strictEqual(relAfter, relBefore + 1, '拜访链 onEnter 应正常结算效果');
  assert.strictEqual(state.currentNode, mainId, '拜访链推进后主线位置仍不变');
  engine.continue(); // -> talk_liubei_clinic_end (visitEnd)
  assert.strictEqual(engine.visitNode.visitEnd, true);

  // endVisit 恢复到主线节点，不重放 onEnter，写回主线 currentNode
  let restoredNode = null;
  engine.on('nodeEntered', (node) => { restoredNode = node; });
  assert.strictEqual(engine.endVisit(), true);
  assert.strictEqual(engine.visiting, false);
  assert.strictEqual(state.currentNode, mainId);
  assert.ok(restoredNode && restoredNode.id === mainId, 'endVisit 应 emit nodeEntered 恢复主线画面');
  ok('拜访态：不写主线状态 / 不触发 nodeEntered 自动存档 / 效果照常 / endVisit 恢复');
}

// ---------- 16. 送礼：addRelation 截断 + once 防刷（setFlag + showIf）----------
{
  const { pack, state, engine } = newGame();
  state.items.wine_gift = 2;
  const wine = SG.giftsFor(pack, { char: 'doctor' }).find((g) => g.item === 'wine_gift');
  assert.ok(wine && wine.once === true);
  // 第一次送礼
  engine.apply([
    { op: 'removeItem', item: 'wine_gift', count: 1 },
    { op: 'addRelation', char: 'doctor', friendliness: 10, familiarity: 1 },
    { op: 'setFlag', name: 'gift_doctor_wine_gift' },
  ]);
  assert.strictEqual(state.items.wine_gift, 1);
  assert.strictEqual(state.relations.doctor.friendliness, 10);
  assert.strictEqual(state.flags.gift_doctor_wine_gift, true);
  // once 条目 showIf 因 flag 变假 → 不再出现（simulated 送礼前检查）
  const liuState = newGame().state;
  assert.strictEqual(SG.evalCondition(pack, state, { not: { flag: 'gift_doctor_wine_gift' } }), false, '送过后 once 礼物的 showIf 应变假');
  // 好感上限截断
  engine.apply([{ op: 'addRelation', char: 'doctor', friendliness: 1000 }]);
  assert.strictEqual(state.relations.doctor.friendliness, pack.rules.relationMax, '好感应按 relationMax 截断');
  ok('送礼：removeItem + addRelation + setFlag 防刷 / 好感上限截断');
}

console.log(`\n全部通过：${passed} 组断言。`);
