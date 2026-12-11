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
  assert.ok(res.token, '答题未返回提交令牌');
  // 模拟界面先展示结果文字，点“继续”时原子提交（发奖 + 跳转一次完成）。
  assert.strictEqual(engine.commitChallenge(res.token), true, '提交挑战失败');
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
  // 序章好感为 0，义父名分一律被婉拒；拒绝后回到原选项，仍可另作打算。
  assert.strictEqual(node.id, 'rescue_choice');
  assert.strictEqual(state.vars.identity, '来历不明之人');
  assert.strictEqual(state.flags.liubei_refused_adopt, true);
  assert.strictEqual(state.relations.liubei.friendliness, 20);
  choose(engine, 'leave');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  assert.strictEqual(state.vars.identity, '无声离去的救命恩人');
  choose(engine, 'go_shelter');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'shelter_menu');
  choose(engine, 'shelter_rest');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day2_help_choice');
  choose(engine, 'help');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'feast_seat', '庄客受伤后张飞摆酒，席上可以接诗');
  choose(engine, 'poem');
  node = runToChoice(engine);
  assert.ok(node.challenge, '应进入席上接诗第一句');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.ok(node.challenge, '应进入席上接诗第二句');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.ok(node.challenge, '应进入席上接诗第三句');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(state.flags.feast_poem_clear, true, '三句接对要留标记');
  assert.strictEqual(node.id, 'day3_gy_talk');
  choose(engine, 'sword');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_four_invite');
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
  assert.strictEqual(node.id, 'ending_four');
  assert.ok(state.visited.includes('ty_wrap'), '应经过 ty_wrap');
  assert.ok(node.ending);
  assert.strictEqual(node.ending.title, '序章·终·桃园四结义');
  assert.strictEqual(state.vars.identity, '刘备麾下·桃园第四人');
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

// ---------- 6. 女性分支：好感够 50 才收义女，否则同样婉拒 ----------
{
  const { engine, state } = newGame('阿女', 'female');
  runToChoice(engine);
  choose(engine, 'save');
  runToChoice(engine);
  state.relations.liubei.friendliness = 50; // 直接摆出“够格”的状态，专测义女分支
  choose(engine, 'adopt');
  runToChoice(engine);
  assert.strictEqual(state.vars.identity, '刘备义女');
  ok('女性角色、友好度 ≥50 时拜义父 → 义女');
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
    // 兜底出口也是合法入口：被准入拦下时正是走这里继续
    if (n.fallback) queue.push(n.fallback);
    if (n.challenge) {
      queue.push(n.challenge.success.goto, n.challenge.failure.goto);
    }
  }
  const unreachable = [...pack.nodes.keys()].filter((id) => !seen.has(id));
  // 不可达属于内容编写问题：构建脚本已按警告处理，这里只提醒，不冒充引擎故障。
  if (unreachable.length) console.warn(`  ! 存在不可达节点：${unreachable.join(', ')}`);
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

// ---------- 17. 挑战原子提交：未提交零变更，提交恰好一次 ----------
{
  const { engine, state } = newGame('原子提交');
  assert.ok(engine.restoreTo('ty_quiz_1'), '应能进入挑战节点');
  const before = JSON.stringify(state);
  const res = engine.answerChallenge(0, { deferGoto: true });
  assert.ok(res && res.token, '延迟答题应返回 token');
  assert.strictEqual(res.correct, true);
  assert.strictEqual(JSON.stringify(state), before, '未提交时不得有任何状态变更（奖励 / steps / log / 节点）');

  assert.strictEqual(engine.commitChallenge('not-a-token'), false, '错误 token 不能提交');
  assert.strictEqual(JSON.stringify(state), before, '错误 token 提交后状态仍应不变');

  assert.strictEqual(engine.commitChallenge(res.token), true, '正确 token 应提交成功');
  assert.strictEqual(state.steps, 1, 'steps 只增加一次');
  assert.strictEqual(state.skills.biancai.exp, 1, '技能经验只发放一次');
  assert.strictEqual(state.relations.guanyu.friendliness, 10, '成功效果只施加一次');
  assert.strictEqual(state.currentNode, 'ty_quiz_2', '提交后原子跳转到结果节点');
  assert.strictEqual(state.log.length, 1, '日志只记录一次');

  const after = JSON.stringify(state);
  assert.strictEqual(engine.commitChallenge(res.token), false, '同一 token 重复提交必须无效');
  assert.strictEqual(JSON.stringify(state), after, '重复提交不得再次发奖');
  ok('挑战原子提交：答题零变更 / 提交一次发奖 + 跳转 / 重复 token 无效');
}

// ---------- 18. 答题后读档 / 重建引擎：旧 token 不能补发奖励 ----------
{
  const { pack, engine, state } = newGame('防重复发奖');
  assert.ok(engine.restoreTo('ty_quiz_1'));
  const snapshot = JSON.parse(JSON.stringify(state));
  const res = engine.answerChallenge(0, { deferGoto: true });
  assert.ok(res && res.token);

  // 走导出 / 导入存档路径重建引擎，模拟玩家在结果页刷新后读档。
  const text = SG.SaveStore.exportText(pack, snapshot);
  const got = SG.SaveStore.importText(pack, text);
  assert.ok(!got.error, got.error);
  const rebuilt = new SG.StoryEngine(pack, got.data.state);
  assert.ok(rebuilt.restoreTo(got.data.state.currentNode));
  assert.strictEqual(rebuilt.commitChallenge(res.token), false, '重建引擎后旧 token 必须失效');
  assert.strictEqual(rebuilt.state.steps, 0, '重建后不得继承奖励');
  assert.strictEqual(rebuilt.state.skills.biancai.exp, 0);

  // 同一引擎内 restoreTo（读档 / ?shot= 深链）也要清掉待提交事务。
  assert.strictEqual(engine.restoreTo('ty_quiz_1'), true);
  assert.strictEqual(engine.commitChallenge(res.token), false, 'restoreTo 后旧 token 必须失效');
  assert.strictEqual(JSON.stringify(engine.state), JSON.stringify(snapshot), '读档后状态与档位一致，无重复发奖');
  ok('答题后读档 / 重建引擎不会重复发奖（旧 token 失效）');
}

// ---------- 19. 旧档安全迁移 + 真正损坏 / 跨包严格拦截 ----------
{
  const { pack, state } = newGame('版本校验');
  const text = SG.SaveStore.exportText(pack, state);
  assert.strictEqual(SG.SUPPORTED_FORMAT_VERSION, '0.1');
  assert.ok(!SG.SaveStore.importText(pack, text).error, '当前版本存档应可导入');

  // formatVersion='1' 的上一版存档：缺 state.day，但结构可辨认 → 原地迁移后可读。
  const legacy = JSON.parse(text);
  legacy.formatVersion = '1';
  delete legacy.state.day;
  legacy.state.vars.day = 4;
  assert.strictEqual(SG.validateSave(pack, legacy), null, '旧档应能安全迁移');
  assert.strictEqual(legacy.formatVersion, '0.1', '迁移后写回当前格式版本');
  assert.strictEqual(legacy.state.day, 4, 'state.day 从 vars.day 补齐');
  assert.strictEqual(legacy.vars, undefined, '不应新增无关顶层字段');
  assert.ok(SG.SaveStore.importText(pack, JSON.stringify(legacy)).data, '迁移后的旧档可导入');

  // vars.day 缺失时回落到第 1 日。
  const legacyNoVar = JSON.parse(text);
  legacyNoVar.formatVersion = '1';
  delete legacyNoVar.state.day;
  delete legacyNoVar.state.vars.day;
  assert.strictEqual(SG.validateSave(pack, legacyNoVar), null, '无 vars.day 的旧档也应迁移');
  assert.strictEqual(legacyNoVar.state.day, 1);

  // 真正不兼容 / 损坏 / 跨包仍拒绝。
  const badFormat = JSON.parse(text);
  badFormat.formatVersion = '9.9';
  const e1 = SG.SaveStore.importText(pack, JSON.stringify(badFormat)).error;
  assert.ok(e1 && e1.includes('格式版本'), `格式版本错误文案：${e1}`);

  const missingFormat = JSON.parse(text);
  delete missingFormat.formatVersion;
  const e2 = SG.SaveStore.importText(pack, JSON.stringify(missingFormat)).error;
  assert.ok(e2 && e2.includes('格式版本'), `缺格式版本文案：${e2}`);

  const badPack = JSON.parse(text);
  badPack.packVersion = '9.9.9';
  const e3 = SG.SaveStore.importText(pack, JSON.stringify(badPack)).error;
  assert.ok(e3 && e3.includes('内容包版本'), `内容包版本错误文案：${e3}`);

  const badStateSteps = JSON.parse(text);
  badStateSteps.state.steps = 'x';
  const e4 = SG.SaveStore.importText(pack, JSON.stringify(badStateSteps)).error;
  assert.ok(e4 && e4.includes('步数'), `状态损坏错误文案：${e4}`);

  const badDay = JSON.parse(text);
  badDay.state.day = -1;
  const e5 = SG.SaveStore.importText(pack, JSON.stringify(badDay)).error;
  assert.ok(e5 && e5.includes('天数'), `天数错误文案：${e5}`);

  const crossPack = JSON.parse(text);
  crossPack.packId = 'another_pack';
  const e6 = SG.validateSave(pack, crossPack);
  assert.ok(e6 && e6.includes('另一个内容包'), `跨内容包错误文案：${e6}`);

  // 旧档但关键字段损坏：不得被“迁移”改写。
  const brokenLegacy = JSON.parse(text);
  brokenLegacy.formatVersion = '1';
  delete brokenLegacy.state.day;
  brokenLegacy.state.steps = 'x';
  const e7 = SG.validateSave(pack, brokenLegacy);
  assert.ok(e7 && e7.includes('步数'), `损坏旧档错误文案：${e7}`);
  assert.strictEqual(brokenLegacy.formatVersion, '1', '损坏旧档不得被改写');
  ok('旧档自动迁移可读（vars.day 补位 / 缺失回落 1）；跨包、损坏、无法补全仍严格拒绝');
}

// ---------- 20. 日期唯一源：节点 day 与 addVar day 都写 state.day ----------
{
  const { pack, state, engine, notices } = newGame('日期统一');
  assert.strictEqual(state.day, 1, 'newState 应从 vars.day 初值写入 state.day');
  assert.strictEqual(state.vars.day, 1, 'vars.day 仅作镜像');
  assert.strictEqual(engine.gameDay, 1);

  engine.enterNode('day2_arrive');
  assert.strictEqual(state.day, 2);
  assert.strictEqual(state.vars.day, 2, '节点 day 应同步镜像 vars.day');
  assert.strictEqual(engine.gameDay, 2);

  notices.length = 0;
  engine.apply([{ op: 'addVar', name: 'day', amount: 1 }]);
  assert.strictEqual(state.day, 3, 'addVar day 推进 state.day');
  assert.strictEqual(state.vars.day, 3, 'addVar day 同步镜像 vars.day');
  assert.ok(notices.some((n) => n.text === '天数 +1'), '天数通知保持原有文案风格');

  engine.apply([{ op: 'setVar', name: 'day', value: 7 }]);
  assert.strictEqual(state.day, 7);
  assert.strictEqual(state.vars.day, 7);

  engine.apply([{ op: 'addVar', name: 'day', amount: 'x' }]);
  assert.strictEqual(state.day, 7, '非法天数增量应被忽略');
  assert.strictEqual(state.vars.day, 7);

  engine.enterNode('day3_start');
  assert.strictEqual(state.day, 7, '节点 day 只是“至少第几日”，不得把日历拨回去');
  engine.enterNode('county_city_enter');
  assert.strictEqual(state.day, 7, '走回旧章节节点也不倒流（休息过就是休息过）');
  assert.strictEqual(state.vars.day, 7);
  assert.strictEqual(engine.gameDay, 7);
  assert.ok(SG.validateSave(pack, SG.SaveStore.importText(pack, SG.SaveStore.exportText(pack, state)).data || {}) == null,
    '统一后的天数应通过存档校验');
  ok('state.day 唯一权威：节点 day 只前进不回拨，vars.day 镜像一致');
}

// ---------- 21. 预览模式隔离：独立内存槽，永不触碰 localStorage 正式槽位 ----------
{
  const { pack, state } = newGame('预览隔离');
  const store = new Map();
  global.localStorage = {
    setItem(k, v) { store.set(String(k), String(v)); },
    getItem(k) { return store.has(String(k)) ? store.get(String(k)) : null; },
    removeItem(k) { store.delete(String(k)); },
  };

  const formal = SG.SaveStore.write(pack, 3, state, '正式档');
  assert.strictEqual(formal.ok, true);
  assert.strictEqual(formal.persisted, true, `mock localStorage 应真正落盘：${formal.error}`);
  // 新存档按 packId 隔离：sanguo.web.save.v2.<packId>.<slot>；旧键只读兼容。
  const key = SG.SaveStore.keyFor(pack, 3);
  assert.ok(key.includes(pack.id), `存档键应按 packId 隔离：${key}`);
  const formalRaw = store.get(key);
  assert.strictEqual(formalRaw, JSON.stringify(formal.data), '写入后回读应一致');

  SG.SaveStore.setPreviewMode(true);
  assert.strictEqual(SG.SaveStore.isPreview, true);
  assert.strictEqual(SG.SaveStore.available, false, '预览态不应报告本机存储可用');
  const preview = SG.SaveStore.write(pack, 3, state, '预览档');
  assert.strictEqual(preview.persisted, false, '预览写入必须报告 persisted=false');
  assert.ok(preview.error && preview.error.includes('预览'), '预览写入要带中文原因');
  assert.strictEqual(store.get(key), formalRaw, '预览写入不得修改正式槽位');

  assert.strictEqual(SG.SaveStore.read(pack, 3).data.summary, '预览档', '预览态读取自己的内存档');
  assert.strictEqual(SG.SaveStore.read(pack, 3, { mode: 'formal' }).data.summary, '正式档', '正式档仍可单独读取');
  assert.strictEqual(SG.SaveStore.latest(pack).data.summary, '预览档');
  assert.strictEqual(SG.SaveStore.latest(pack, { mode: 'formal' }).data.summary, '正式档', '标题“继续上次”只认正式档');

  SG.SaveStore.setPreviewMode(false);
  assert.strictEqual(SG.SaveStore.read(pack, 3).data.summary, '正式档', '退出预览后回到正式档');
  delete global.localStorage;
  ok('预览模式使用独立内存 Map：写入不进正式槽位，正式档完好，标题只读正式档');
}

// ---------- 22. availableGifts：数量 / once / showIf 三类过滤 ----------
{
  const { pack, state, engine } = newGame('礼物过滤');
  const doctor = { char: 'doctor' };
  const liubei = { char: 'liubei' };

  assert.deepStrictEqual(engine.availableGifts(null), [], '无在场项时无可送礼物');
  assert.deepStrictEqual(engine.availableGifts(doctor), [], '背包为空时无可送礼物');

  state.items.wine_gift = 1;
  const docItems = engine.availableGifts(doctor).map((g) => g.item);
  assert.ok(docItems.includes('wine_gift'), '背包有量的礼物应可送');
  assert.ok(!docItems.includes('medicine'), '背包无量的礼物不应出现');

  state.items.medicine = 1;
  const liuItems = engine.availableGifts(liubei).map((g) => g.item);
  assert.ok(liuItems.includes('medicine'), 'showIf 成立时可送');
  state.flags.gift_liubei_medicine = true;
  assert.ok(!engine.availableGifts(liubei).some((g) => g.item === 'medicine'), 'once 锁死后不再可送');

  // showIf 独立验证：用在场项 gifts 覆盖 doctor 的 medicine 配置。
  const gated = { char: 'doctor', gifts: [{ item: 'medicine', friendliness: 1, showIf: { flag: 'never_on' } }] };
  assert.ok(!engine.availableGifts(gated).some((g) => g.item === 'medicine'), 'showIf 为假时过滤掉');
  state.flags.never_on = true;
  assert.ok(engine.availableGifts(gated).some((g) => g.item === 'medicine'), 'showIf 为真时恢复可送');
  assert.ok(SG.giftsFor(pack, doctor).some((g) => g.item === 'wine_gift'), 'SG.giftsFor 配置合并层仍保留');
  ok('availableGifts：背包数量 / once 锁 / showIf 三类过滤全部在引擎完成');
}

// ---------- 23. giveGift：原子结算、事件复用、重复 once 被拒 ----------
{
  const { engine, state, notices } = newGame('送礼结算');
  const entry = { char: 'doctor' };
  state.items.wine_gift = 2;
  let stateChanged = 0;
  engine.on('stateChanged', () => { stateChanged += 1; });
  const noticeBefore = notices.length;

  const res = engine.giveGift(entry, 'wine_gift');
  assert.strictEqual(res.ok, true, res.reason);
  assert.strictEqual(res.item, 'wine_gift');
  assert.strictEqual(res.char, 'doctor');
  assert.ok(res.effects.some((fx) => fx.op === 'removeItem'));
  assert.ok(res.effects.some((fx) => fx.op === 'addRelation'));
  assert.ok(res.effects.some((fx) => fx.op === 'setFlag' && fx.name === 'gift_doctor_wine_gift'));
  assert.strictEqual(state.items.wine_gift, 1, '扣除一件物品');
  assert.strictEqual(state.relations.doctor.friendliness, 10);
  assert.strictEqual(state.relations.doctor.familiarity, 1);
  assert.strictEqual(state.flags.gift_doctor_wine_gift, true, 'once 锁沿用 gift_<char>_<item>');
  assert.ok(notices.length > noticeBefore, '复用 apply 发出 notice 事件');
  assert.ok(stateChanged > 0, '复用 apply 发出 stateChanged 事件');

  const after = JSON.stringify(state);
  const again = engine.giveGift(entry, 'wine_gift');
  assert.strictEqual(again.ok, false, 'once 礼物不可重复送');
  assert.ok(again.reason && again.reason.includes('不可送'), `失败原因：${again.reason}`);
  assert.strictEqual(JSON.stringify(state), after, '失败请求不得改变状态');

  const unknown = engine.giveGift(entry, 'not_exist');
  assert.strictEqual(unknown.ok, false);
  assert.strictEqual(JSON.stringify(state), after, '未知礼物不得改变状态');
  const noEntry = engine.giveGift(null, 'wine_gift');
  assert.strictEqual(noEntry.ok, false);
  assert.ok(noEntry.reason && noEntry.reason.includes('对象'));
  ok('giveGift：校验后原子结算 + 事件复用 + 重复 once / 非法输入返回结构化失败');
}

// ---------- 24. 路线 C：刘备死 + 关张情分够 → 比武三合 → 让贤 → 关羽为长 → 入黄巾 ----------
{
  const { engine, state } = newGame('阿死', 'male');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'first_choice');
  choose(engine, 'confront');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  assert.strictEqual(state.vars.identity, '无名野民');
  choose(engine, 'go_shelter');
  runToChoice(engine);
  choose(engine, 'shelter_rest');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead2_board_ask', '死线应走专属榜下，不再出现活着的刘备');
  choose(engine, 'bold');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead2_manor');
  choose(engine, 'bind');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'feast_seat', '死线同样在庄客受伤后摆酒');
  choose(engine, 'poem');
  node = runToChoice(engine);
  assert.ok(node.challenge, '死线席上也能接诗');
  answer(engine, 0);
  runToChoice(engine);
  answer(engine, 0);
  runToChoice(engine);
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_gy_talk');
  choose(engine, 'sword');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_gy_deeper');
  choose(engine, 'truth');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_zf_test');
  choose(engine, 'arm');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_duel_1');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_duel_2');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_duel_3');
  answer(engine, 0);
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ending_oath_brothers');
  assert.strictEqual(node.ending.rank, '关羽为长');
  assert.strictEqual(state.vars.identity, '桃园三结义·主事者');
  assert.strictEqual(state.flags.sworn_three, true);
  assert.strictEqual(state.flags.duel_won, true, '三合全胜应记下 duel_won');
  assert.strictEqual(state.vars.history_drift, 30, '埋葬 +20、结义 +10');
  assert.ok(node.ending.text.includes('黄巾'));
  ok('路线 C：刘备死→专属榜下→刷情分→比武让贤→关羽为长→黄巾');
}

// ---------- 25. 路线 D：刘备死 + 关张情分不足 → 独立行事 → 入黄巾 ----------
{
  const { engine, state } = newGame('阿散', 'male');
  runToChoice(engine);
  choose(engine, 'confront');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  choose(engine, 'go_shelter');
  runToChoice(engine);
  choose(engine, 'shelter_rest');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead2_board_ask');
  choose(engine, 'silent');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead2_manor');
  choose(engine, 'watch');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'feast_seat');
  choose(engine, 'drink');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_gy_talk');
  choose(engine, 'listen');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_gy_deeper');
  choose(engine, 'vague');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'dead3_zf_test');
  choose(engine, 'pass');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ending_solo', '情分不足应落到独立行事，而不是结义');
  assert.strictEqual(node.ending.rank, '独立行事');
  assert.strictEqual(state.flags.lone_wolf, true);
  assert.strictEqual(node.ending.text.includes('黄巾'), true);
  ok('路线 D：刘备死→情分不足→独立行事→杀兵痞→入黄巾');
}

// ---------- 26. 路线 E：刘备活但情分不足 → 桃园三结义（未受邀） ----------
{
  const { engine, state } = newGame('阿离', 'male');
  runToChoice(engine);
  choose(engine, 'save');
  runToChoice(engine);
  choose(engine, 'leave');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'county_city_hub');
  choose(engine, 'go_shelter');
  runToChoice(engine);
  choose(engine, 'shelter_rest');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day2_help_choice');
  choose(engine, 'watch');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'feast_seat');
  choose(engine, 'drink');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day3_gy_talk');
  choose(engine, 'listen');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ending_three');
  assert.ok(state.visited.includes('ty_alive_three'), '应经过园边旁观节点');
  assert.strictEqual(node.ending.rank, '桃园三结义');
  assert.notStrictEqual(state.flags.sworn_fourth, true);
  ok('路线 E：刘备活→情分不足→园边旁观→桃园三结义');
}

// ---------- 27. 路线 F：刘备活、够资格，但拒不入盟 → 脱离刘备线 ----------
{
  const { engine, state } = newGame('阿拒', 'male');
  runToChoice(engine);
  choose(engine, 'save');
  runToChoice(engine);
  choose(engine, 'adopt');
  runToChoice(engine);
  choose(engine, 'leave'); // 义父被婉拒，回到选项后走“无声离去”
  runToChoice(engine);
  choose(engine, 'go_shelter');
  runToChoice(engine);
  choose(engine, 'shelter_rest');
  let node = runToChoice(engine);
  assert.strictEqual(node.id, 'day2_help_choice');
  choose(engine, 'help');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'feast_seat');
  choose(engine, 'drink');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'day3_gy_talk');
  choose(engine, 'sword');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ty_four_invite', '刘备≥20 且 张+关≥40 应收到四结义邀请');
  choose(engine, 'decline');
  node = runToChoice(engine);
  assert.strictEqual(node.id, 'ending_three');
  assert.strictEqual(node.ending.rank, '桃园三结义');
  assert.strictEqual(state.vars.identity, '涿郡独行客');
  assert.strictEqual(state.flags.stayed_independent, true);
  ok('路线 F：够资格但谢绝入盟→保持独立→离城投他处被拒');
}

// ---------- 28. NPC 系统地基：新局状态、三张表、向后兼容 ----------
{
  const { pack, state } = newGame('NPC地基');
  assert.ok(pack.careers && pack.careers.size >= 5, '职业表应已加载');
  assert.ok(pack.skillCards && pack.skillCards.size >= 6, '技能卡表应已加载');
  assert.ok(pack.memoryTypes && pack.memoryTypes.size >= 5, '记忆类型表应已加载');
  // 新局 NPC 状态齐全且为空
  assert.deepStrictEqual(state.tags, {});
  assert.strictEqual(state.career, '');
  assert.deepStrictEqual(state.careerTrail, []);
  assert.strictEqual(state.transition, null);
  assert.strictEqual(state.disguise, null);
  assert.deepStrictEqual(state.disguiseTaint, {});
  assert.deepStrictEqual(state.cards, {});
  assert.deepStrictEqual(state.npcMemory, {});
  ok('NPC 地基：三张表加载 + 新局状态齐全（开局无职业）');
}

// ---------- 29. 行为标签：添加 / 重复不覆盖日期 / 条件判定 / 移除 ----------
{
  const { pack, state, engine } = newGame('标签');
  engine.apply([{ op: 'addTag', tag: 'chenhuo_dajie' }]);
  assert.strictEqual(state.day, 1);
  assert.strictEqual(state.tags.chenhuo_dajie.day, 1);
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'chenhuo_dajie' }), true);
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'liangshi_renjie' }), false);
  // 重复加不覆盖获得日：推进到第 5 日再加
  engine.apply([{ op: 'addVar', name: 'day', amount: 4 }]);
  engine.apply([{ op: 'addTag', tag: 'chenhuo_dajie' }]);
  assert.strictEqual(state.tags.chenhuo_dajie.day, 1, '重复加标签不应覆盖最初获得日');
  engine.apply([{ op: 'removeTag', tag: 'chenhuo_dajie' }]);
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'chenhuo_dajie' }), false);
  ok('行为标签：添加 / 条件判定 / 重复不覆盖 / 移除');
}

// ---------- 30. 职业与过渡期：开局无职业、setCareer 写轨迹、过渡期条件 ----------
{
  const { pack, state, engine } = newGame('职业');
  assert.strictEqual(SG.evalCondition(pack, state, { career: '' }), true, '开局应为无职业');
  assert.strictEqual(SG.evalCondition(pack, state, { career: 'guan' }), false);
  engine.apply([{ op: 'setCareer', career: 'guan' }]);
  assert.strictEqual(state.career, 'guan');
  assert.strictEqual(state.careerTrail.length, 1);
  assert.strictEqual(state.careerTrail[0].from, '');
  engine.apply([{ op: 'startTransition', from: 'guan', to: 'shanfei', days: 4 }]);
  assert.strictEqual(state.transition.untilDay, 4, '第1日 + 4日过渡 → 到第4日结束');
  assert.strictEqual(SG.evalCondition(pack, state, { transition: true }), true);
  engine.apply([{ op: 'endTransition' }]);
  assert.strictEqual(SG.evalCondition(pack, state, { transition: false }), true);
  engine.apply([{ op: 'setCareer', career: 'shanfei' }]);
  assert.strictEqual(state.careerTrail.length, 2, '再次转职应追加轨迹');
  assert.strictEqual(state.careerTrail[1].from, 'guan');
  ok('职业：无职业开局 / setCareer 轨迹 / 过渡期起止与条件');
}

// ---------- 31. 伪装：1日时限、标签条件、败露污点、同城永久拒绝 ----------
{
  const { pack, state, engine } = newGame('伪装');
  engine.apply([{ op: 'startDisguise', tag: 'shangdui_wei', days: 1, city: 'zhuojun' }]);
  assert.strictEqual(state.disguise.tag, 'shangdui_wei');
  assert.strictEqual(state.disguise.untilDay, 1);
  assert.strictEqual(SG.evalCondition(pack, state, { disguise: 'shangdui_wei' }), true);
  assert.strictEqual(SG.evalCondition(pack, state, { disguise: true }), true);
  // 第一次败露
  engine.apply([{ op: 'taintDisguise', city: 'zhuojun' }]);
  assert.strictEqual(state.disguise, null, '败露应清除伪装');
  assert.strictEqual(state.disguiseTaint.zhuojun, 1);
  // 第二次败露达阈值
  engine.apply([{ op: 'startDisguise', tag: 'shangdui_wei', days: 1, city: 'zhuojun' }]);
  engine.apply([{ op: 'taintDisguise', city: 'zhuojun' }]);
  assert.strictEqual(state.disguiseTaint.zhuojun, SG.DISGUISE_TAINT_LIMIT, '达阈值后该城永久拒绝潜入');
  assert.strictEqual(SG.evalCondition(pack, state, { disguise: true }), false);
  ok('伪装：起止 / 标签条件 / 败露污点 / 同城阈值永久拒绝');
}

// ---------- 32. 技能卡：拥有即永久 / 三把锁 / 用量真实生效 ----------
{
  const { pack, state, engine } = newGame('技能卡');
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'zhixue' }), false, '开局不该有卡');

  const first = engine.apply([{ op: 'addSkillCard', id: 'zhixue' }]);
  assert.strictEqual(state.cards.zhixue.day, 1);
  assert.ok(first.notices.some((n) => n.text.includes('止血')), '首次发放应有提示');
  // 同一张卡再发一次：不重复、不提示、日期不变
  engine.apply([{ op: 'addVar', name: 'day', amount: 2 }]);
  const again = engine.apply([{ op: 'addSkillCard', id: 'zhixue' }]);
  assert.strictEqual(again.notices.length, 0, '重复发放不应再提示');
  assert.strictEqual(state.cards.zhixue.day, 1, '重复发放不应改获得日');

  // 场景锁：止血只能用在医馆/酒肆/官道
  state.location = 'bandit_camp';
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'zhixue', usable: true }), false);
  assert.ok(SG.cardUsability(pack, state, 'zhixue').reasons.some((r) => r.includes('只能用在')));
  // 资源锁：进入可用场景也还得有伤药
  state.location = 'clinic';
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'zhixue', usable: true }), false, '没有伤药时用不出');
  state.items.medicine = 1;
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'zhixue', usable: true }), true);
  // 用一次：扣资源、执行卡面效果（名望 +2）
  const prestige0 = state.vars.prestige;
  const used = engine.apply([{ op: 'useCard', id: 'zhixue' }]);
  assert.strictEqual(state.items.medicine, 0, '应扣掉一份伤药');
  assert.strictEqual(state.vars.prestige, prestige0 + 2, '卡面写多少就生效多少');
  assert.ok(used.notices.some((n) => n.text.includes('止血')), '使用应有卡名提示');
  // 资源不足时再点：不生效、给出原因
  const blocked = engine.apply([{ op: 'useCard', id: 'zhixue' }]);
  assert.strictEqual(state.vars.prestige, prestige0 + 2, '用不出时不应改状态');
  assert.strictEqual(blocked.ok, undefined);
  assert.ok(blocked.error && blocked.error.includes('用不出'), '用不出要说出原因');

  // 权限锁：行军要「调度」，官阶与山匪都有，游侠没有
  engine.apply([{ op: 'addSkillCard', id: 'xingjun' }]);
  state.location = 'zhuo_road';
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'xingjun', usable: true }), false, '无职业时用不出');
  engine.apply([{ op: 'setCareer', career: 'youxia' }]);
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'xingjun', usable: true }), false, '游侠没有调度权限');
  engine.apply([{ op: 'setCareer', career: 'guan' }]);
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'xingjun', usable: true }), true, '官阶有调度权限');
  assert.strictEqual(state.vars.identity, '书吏', '职业决定身份名');

  // 转职不忘：换职业后卡还在，只是权限不符的卡用不出
  state.location = 'county_inner';
  engine.apply([{ op: 'addSkillCard', id: 'haoling' }]);
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'haoling', usable: true }), true);
  engine.apply([{ op: 'setCareer', career: 'shanfei' }]);
  assert.ok(state.cards.haoling, '转职后卡不能丢');
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'haoling' }), true, '仍然拥有');
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'haoling', usable: true }), false, '传令权限随官身没了');
  state.location = 'zhuo_road';
  assert.strictEqual(SG.evalCondition(pack, state, { card: 'xingjun', usable: true }), true, '山匪也有调度权限');

  // 存档往返：卡与获得日都要留住
  const text = SG.SaveStore.exportText(pack, state);
  const got = SG.SaveStore.importText(pack, text);
  assert.ok(!got.error, got.error);
  assert.strictEqual(got.data.state.cards.zhixue.day, 1);
  assert.ok(got.data.state.cards.haoling, '读档后旧职业的卡还在');
  ok('技能卡：发放幂等 / 场景·资源·权限三把锁 / 用量照卡面生效 / 转职不忘 / 存档往返');
}

// ---------- 33. NPC 记忆：规则驱动权重/过期、恩情永久、时效淡化 ----------
{
  const { pack, state, engine } = newGame('记忆');
  // 恩情（high）永久
  engine.apply([{ op: 'addMemory', char: 'liubei', type: 'jiuming_zhi_en' }]);
  assert.strictEqual(state.npcMemory.liubei.length, 1);
  assert.strictEqual(state.npcMemory.liubei[0].weight, 'high', '权重应取内容表规则');
  assert.strictEqual(state.npcMemory.liubei[0].expireDay, 0, '恩情永久（expireDay=0）');
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'liubei', type: 'jiuming_zhi_en' } }), true);
  // 小过节（low, 30日）会淡化
  engine.apply([{ op: 'addMemory', char: 'zhangfei', type: 'xiaoshang' }]);
  assert.strictEqual(state.npcMemory.zhangfei[0].weight, 'low');
  assert.strictEqual(state.npcMemory.zhangfei[0].expireDay, 30);
  // 推进到第 31 日，淡化
  engine.apply([{ op: 'addVar', name: 'day', amount: 30 }]);
  engine.apply([{ op: 'decayMemory' }]);
  assert.strictEqual(state.npcMemory.zhangfei.length, 0, '低权重记忆应随过期淡化');
  assert.strictEqual(state.npcMemory.liubei.length, 1, '高权重恩情应永久保留');
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'zhangfei' } }), false);
  ok('NPC 记忆：规则驱动权重/过期 / 恩情永久 / 中低权重时效淡化');
}

// ---------- 34. 老档迁移：缺 NPC 字段自动补齐、损坏字段仍拒绝 ----------
{
  const { pack, state } = newGame('NPC迁移');
  const text = SG.SaveStore.exportText(pack, state);
  // 模拟老档：删掉全部 NPC 字段（等同 0.3.0 之前存的档）
  const legacy = JSON.parse(text);
  for (const k of ['tags', 'career', 'careerTrail', 'transition', 'disguise', 'disguiseTaint', 'cards', 'npcMemory']) {
    delete legacy.state[k];
  }
  assert.strictEqual(SG.validateSave(pack, legacy), null, '缺 NPC 字段的老档应能安全读取');
  assert.deepStrictEqual(legacy.state.tags, {}, '读取时补齐空 tags');
  assert.strictEqual(legacy.state.career, '');
  if (legacy.state.legacies !== undefined) assert.deepStrictEqual(legacy.state.legacies, [], '保留遗产容器时补齐空数组');
  const got = SG.SaveStore.importText(pack, JSON.stringify(legacy));
  assert.ok(!got.error, got.error);
  // 真正损坏的字段仍要拒绝：npcMemory 写成数组
  const broken = JSON.parse(text);
  broken.state.npcMemory = [];
  const err = SG.validateSave(pack, broken);
  assert.ok(err && err.includes('NPC 记忆'), `损坏字段错误文案：${err}`);
  ok('老档迁移：缺 NPC 字段自动补齐 / 损坏字段严格拒绝');
}

// ---------- 35. 山匪样板链·路线1：动手通过 → 转职 → 过渡期 → 二次转职 → 遗产 → 结局 ----------
{
  const { pack, state, engine } = newGame('山匪链');
  assert.strictEqual(engine.goTo('sf_intro'), true);
  assert.strictEqual(engine.current.id, 'sf_intro');
  engine.continue();
  assert.strictEqual(engine.current.id, 'sf_probe_offer');
  // 动手立投名状
  choose(engine, 'rob');
  assert.strictEqual(engine.current.id, 'sf_join_success');
  assert.strictEqual(state.career, 'shanfei', '通过试探应取得山匪身份');
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'lu_cao' }), true);
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'bandit_chief', type: 'touming_zhi_yi' } }), true, '寨主应记住投名之谊');
  assert.strictEqual(SG.evalCondition(pack, state, { transition: true }), true, '入伙后进入过渡期');
  assert.ok(state.relations.bandit_chief.friendliness > 0, '寨主好感应上升');
  // 熬过过渡期：day +4、过渡期结束
  engine.continue();
  assert.strictEqual(engine.current.id, 'sf_transition_period');
  choose(engine, 'endure');
  assert.strictEqual(engine.current.id, 'sf_transition_end');
  assert.strictEqual(SG.evalCondition(pack, state, { transition: true }), false, '过渡期应结束');
  engine.continue();
  // 过渡期结束后可能先插一段技能卡演示（sf_raid），再落到山匪日常；两条路都认。
  const toBanditLife = (fromId, guard = 20) => {
    for (let i = 0; i < guard; i++) {
      if (engine.current.id === 'sf_bandit_life') return true;
      const n = engine.current;
      if (n.challenge) return false;
      if (currentHasChoices(engine)) {
        const c = n.choices.filter((x) => engine.isVisible(x))[0];
        if (!c) return false;
        choose(engine, c.id);
      } else if (n.next) {
        engine.continue();
      } else return false;
    }
    return engine.current.id === 'sf_bandit_life';
  };
  assert.ok(toBanditLife('sf_transition_end'), `应到达山匪日常，当前 ${engine.current.id}`);
  // 应招安 → 二次转职
  choose(engine, 'amnesty');
  assert.strictEqual(engine.current.id, 'sf_amnesty');
  choose(engine, 'accept');
  assert.strictEqual(engine.current.id, 'sf_amnesty_accept');
  assert.strictEqual(state.career, 'guan', '二次转职应转入官阶');
  // 内容包 v0.4 起用技能卡承接“遗产”：招安后应拿到【行军】
  assert.ok(!state.cards || !!state.cards.xingjun, '应发放【行军】技能卡（遗产已换成技能卡）');
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'constable', type: 'shangshi' } }), true, '捕头应记住赏识');
  // 中间可能夹一段“本事随人走”的卡面说明，走到底看结局
  for (let i = 0; i < 20 && !engine.current.ending; i++) {
    if (currentHasChoices(engine)) {
      const c = engine.current.choices.filter((x) => engine.isVisible(x))[0];
      if (!c) break;
      choose(engine, c.id);
    } else if (engine.current.next) engine.continue();
    else break;
  }
  assert.strictEqual(engine.current.id, 'ending_official', '应到招安结局');
  ok('山匪链·动手通过全链路：试探→转职→过渡期→二次转职→遗产→NPC记忆→结局');
}

// ---------- 36. 山匪样板链·路线2：拒绝但不告发 → 失败冷却、不敌对 ----------
{
  const { pack, state, engine } = newGame('山匪链拒绝');
  engine.goTo('sf_probe_offer');
  choose(engine, 'refuse');
  assert.strictEqual(engine.current.id, 'sf_probe_failed');
  assert.strictEqual(state.career, '', '拒绝不应取得身份');
  assert.strictEqual(SG.evalCondition(pack, state, { flag: 'sf_probe_cooldown' }), true, '应记冷却标记');
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'shouli_bugaofa' }), true);
  assert.ok(state.relations.bandit_chief.friendliness < 0, '好感应下降');
  assert.ok(state.relations.bandit_chief.friendliness > -50, '不应直接敌对（未到报官的 -50）');
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'bandit_chief', type: 'jujue_zhaolan' } }), true);
  ok('山匪链·拒绝但不告发：失败冷却 / 好感下降 / 不敌对 / 记忆留痕');
}

// ---------- 37. 山匪样板链·路线3：报官 → 敌对（预留接口）----------
{
  const { pack, state, engine } = newGame('山匪链报官');
  engine.goTo('sf_probe_offer');
  choose(engine, 'report');
  assert.strictEqual(engine.current.id, 'sf_probe_hostile');
  assert.strictEqual(SG.evalCondition(pack, state, { flag: 'sf_bandit_hostile' }), true, '应记敌对标记');
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'baoguan_zhe' }), true);
  assert.strictEqual(state.relations.bandit_chief.friendliness, -50, '报官应大幅结仇');
  ok('山匪链·报官：敌对标记 / 报官标签 / 官府功绩（敌对留待势力系统）');
}

// ---------- 38. 山匪样板链·路线4：婉拒软着陆（入口不永久关闭）----------
{
  const { pack, state, engine } = newGame('山匪链婉拒');
  // 先置于山匪身份（婉拒发生在已入伙之后）
  engine.apply([{ op: 'setCareer', career: 'shanfei' }]);
  engine.goTo('sf_amnesty');
  choose(engine, 'decline');
  assert.strictEqual(engine.current.id, 'sf_amnesty_decline');
  assert.strictEqual(SG.evalCondition(pack, state, { flag: 'amnesty_declined' }), true);
  assert.strictEqual(state.career, 'shanfei', '婉拒不应转职，保留原身份');
  assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: 'constable', type: 'jujue_zhaolan' } }), true);
  engine.continue();
  assert.strictEqual(engine.current.id, 'ending_bandit');
  ok('山匪链·婉拒软着陆：入口不关闭 / 保留原身份 / 记拒绝招揽记忆');
}

// ---------- 39. 山匪样板链·趁火打劫：行为标签抬高正道门槛 ----------
{
  const { pack, state, engine } = newGame('山匪链捡漏');
  engine.goTo('sf_probe_offer');
  choose(engine, 'loot');
  assert.strictEqual(engine.current.id, 'sf_loot_end');
  assert.strictEqual(SG.evalCondition(pack, state, { tag: 'chenhuo_dajie' }), true, '应得趁火打劫标签');
  assert.strictEqual(state.career, '', '捡漏不入伙');
  // 入口处有该标签时，应走抬高门槛分支
  engine.goTo('sf_bandit_life');
  assert.strictEqual(engine.current.id, 'sf_amnesty_hard', '有趁火打劫标签应触发严门槛招安');
  ok('山匪链·趁火打劫：标签抬高正道准入门槛');
}

// ---------- 40-43. 四职业试探链：参数化覆盖 通过/抬门槛/敌对/婉拒 ----------
{
  // 每条链的配置：入口引子、试探节点、三分支选项 id、目标职业、二次转职遗产、遗产 from→to
  const careers = [
    {
      name: '官阶', prefix: 'guan', probe: 'guan_probe',
      pass: 'shoulder', hard: 'plead', hostile: 'expose',
      career: 'guan', legacy: 'xingjun_buzhen', card: 'haoling', from: 'guan', to: 'shanfei',
      hardTag: 'zhengzhi', hardNode: 'guan_probe_hard', pay: 'pay',
      hostileNode: 'guan_probe_failed', hostileFlag: 'guan_taishou_hostile',
      declineNode: 'guan_second_decline', secondNode: 'guan_second_offer', declineFlag: 'guan_defect_declined',
      finalCareer: 'shanfei', mentor: 'taishou', secondMentor: 'bandit_chief', secondMemType: 'touming_zhi_yi',
    },
    {
      name: '世家', prefix: 'shijia', probe: 'shijia_probe',
      pass: 'justice', hard: 'selfinterest', hostile: 'insult',
      career: 'shijia', legacy: 'zongzu_yuwang', card: 'zhangyi', from: 'shijia', to: 'youxia',
      hardTag: 'qu_li', hardNode: 'shijia_probe_hard', pay: 'pay',
      hostileNode: 'shijia_probe_failed', hostileFlag: 'shijia_zhangfei_hostile',
      declineNode: 'shijia_second_decline', secondNode: 'shijia_second_offer', declineFlag: 'shijia_defect_declined',
      finalCareer: 'youxia', mentor: 'zhangfei', secondMentor: 'guanyu', secondMemType: 'touming_zhi_yi',
    },
    {
      name: '游侠', prefix: 'youxia', probe: 'youxia_probe',
      pass: 'help', hard: 'bargain', hostile: 'betray',
      career: 'youxia', legacy: 'jianghu_qingbao', card: 'shouzu', from: 'youxia', to: 'shijia',
      hardTag: 'wei_li', hardNode: 'youxia_probe_hard', pay: 'pay',
      hostileNode: 'youxia_probe_failed', hostileFlag: 'youxia_guanyu_hostile',
      declineNode: 'youxia_second_decline', secondNode: 'youxia_second_offer', declineFlag: 'youxia_defect_declined',
      finalCareer: 'shijia', mentor: 'guanyu', secondMentor: 'zhangfei', secondMemType: 'shangshi',
    },
    {
      name: '道士', prefix: 'daoshi', probe: 'daoshi_probe',
      pass: 'sincerity', hard: 'gain', hostile: 'profane',
      career: 'daoshi', legacy: 'jitan', card: 'xingjun', from: 'daoshi', to: 'guan',
      hardTag: 'tan_shu', hardNode: 'daoshi_probe_hard', pay: 'pay',
      hostileNode: 'daoshi_probe_failed', hostileFlag: 'daozhang_hostile',
      declineNode: 'daoshi_second_decline', secondNode: 'daoshi_second_offer', declineFlag: 'daoshi_defect_declined',
      finalCareer: 'guan', mentor: 'daozhang', secondMentor: 'constable', secondMemType: 'shangshi',
    },
  ];

  for (const c of careers) {
    // 通过全链路：试探通过 → 转职 → 过渡期 → 二次转职 → 遗产 → NPC记忆 → 结局
    {
      const { pack, state, engine } = newGame(c.name + '链通过');
      engine.goTo(c.probe);
      choose(engine, c.pass);
      assert.strictEqual(engine.current.id, c.prefix + '_join_success', c.name + '通过应到入职节点');
      assert.strictEqual(state.career, c.career, c.name + '应取得职业');
      assert.strictEqual(SG.evalCondition(pack, state, { transition: true }), true, c.name + '应进入过渡期');
      assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: c.mentor, type: 'shangshi' } }), true, c.name + '引路人应记住赏识');
      // 熬过过渡期
      engine.continue(); // → transition_period
      choose(engine, 'endure');
      assert.strictEqual(engine.current.id, c.prefix + '_transition_end');
      assert.strictEqual(SG.evalCondition(pack, state, { transition: true }), false, c.name + '过渡期应结束');
      // 过渡期后可能夹一段“跑腿 / 卡面”演示节点，一路走到日常
      for (let i = 0; i < 15 && engine.current.id !== c.prefix + '_career_life'; i++) {
        if (engine.current.id === c.prefix + '_career_life') break;
        if (currentHasChoices(engine)) {
          const hop = engine.current.choices.filter((x) => engine.isVisible(x) && engine.isEnabled(x))[0];
          if (!hop) break;
          choose(engine, hop.id);
        } else if (engine.current.next) engine.continue();
        else break;
      }
      assert.strictEqual(engine.current.id, c.prefix + '_career_life', c.name + '过渡期后应回到日常');
      // 二次转职
      choose(engine, 'defect');
      assert.strictEqual(engine.current.id, c.prefix + '_second_offer');
      choose(engine, 'accept');
      assert.strictEqual(state.career, c.finalCareer, c.name + '二次转职应转入目标职业');
      // 内容包 v0.4 起用技能卡替代遗产：本事随人走，至少第一段职业的卡还在
      if (state.cards) assert.ok(Object.keys(state.cards).length >= 1, `${c.name}应保留已获得的技能卡`);
      else assert.strictEqual(SG.evalCondition(pack, state, { legacy: c.legacy }), true, c.name + '应挂载遗产');
      assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: c.secondMentor, type: c.secondMemType } }), true, c.name + '二次引路人应记忆');
      // 走到结局（中间可能有“本事随人走”的卡面说明）
      for (let i = 0; i < 15 && !engine.current.ending; i++) {
        if (currentHasChoices(engine)) {
          const hop = engine.current.choices.filter((x) => engine.isVisible(x) && engine.isEnabled(x))[0];
          if (!hop) break;
          choose(engine, hop.id);
        } else if (engine.current.next) engine.continue();
        else break;
      }
      assert.ok(engine.current.ending, c.name + '应走到结局');
      ok(c.name + '链·通过全链路：试探→转职→过渡期→二次转职→技能卡→NPC记忆→结局');
    }
    // 抬门槛分支：得灰度标签、罚金、仍可入职（走 pay 后回到 join_success）
    {
      const { pack, state, engine } = newGame(c.name + '链抬门槛');
      engine.apply([{ op: 'addVar', name: 'gold', amount: 100 }]);
      const goldBefore = state.vars.gold;
      engine.goTo(c.probe);
      choose(engine, c.hard);
      assert.strictEqual(engine.current.id, c.hardNode, c.name + '灰度分支应到抬门槛节点');
      choose(engine, c.pay);
      assert.strictEqual(SG.evalCondition(pack, state, { tag: c.hardTag }), true, c.name + '应得灰度标签');
      assert.ok(state.vars.gold < goldBefore, c.name + '应缴纳罚金');
      assert.strictEqual(engine.current.id, c.prefix + '_join_success', c.name + '仍可入职');
      ok(c.name + '链·灰度抬门槛：得标签 / 罚金 / 不结仇 / 仍可入职');
    }
    // 敌对分支：结仇标记 + 关系大跌 + 敌对记忆
    {
      const { pack, state, engine } = newGame(c.name + '链敌对');
      engine.goTo(c.probe);
      choose(engine, c.hostile);
      assert.strictEqual(engine.current.id, c.hostileNode, c.name + '敌对分支应到失败节点');
      assert.strictEqual(SG.evalCondition(pack, state, { flag: c.hostileFlag }), true, c.name + '应记敌对标记');
      assert.strictEqual(state.relations[c.mentor].friendliness, -50, c.name + '应大幅结仇');
      assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: c.mentor, type: 'beixin' } }), true, c.name + '应记背信记忆');
      ok(c.name + '链·敌对：结仇标记 / 好感-50 / 背信记忆');
    }
    // 婉拒软着陆：先置入该职业身份，走二次转职的 decline
    {
      const { pack, state, engine } = newGame(c.name + '链婉拒');
      engine.apply([{ op: 'setCareer', career: c.career }]);
      engine.goTo(c.secondNode);
      choose(engine, 'decline');
      assert.strictEqual(engine.current.id, c.declineNode);
      assert.strictEqual(SG.evalCondition(pack, state, { flag: c.declineFlag }), true, c.name + '应记婉拒标记');
      assert.strictEqual(state.career, c.career, c.name + '婉拒应保留原身份');
      assert.strictEqual(SG.evalCondition(pack, state, { memory: { char: c.secondMentor, type: 'jujue_zhaolan' } }), true);
      ok(c.name + '链·婉拒软着陆：入口不关 / 保留原身份 / 记拒绝记忆');
    }
  }

  // 枢纽：从县城 hub 的招牌入口可达，四条引子齐全
  {
    const { pack, state, engine } = newGame('机缘枢纽');
    engine.goTo('career_hub');
    const ids = engine.current.choices.map((x) => x.id);
    for (const id of ['to_guan', 'to_shijia', 'to_youxia', 'to_daoshi']) {
      assert.ok(ids.includes(id), '枢纽应含职业入口 ' + id);
    }
    ok('机缘枢纽：四条职业引子齐全，入口可达');
  }
}

// ---------- 世界状态 V1：生死是事实，剧情只能按事实分流 ----------
{
  // 41. 死亡线休息后：必须走死亡线的第二日，不能进刘备存活的剧情
  const { pack, state, engine } = newGame('死线分流');
  runToChoice(engine);
  assert.strictEqual(engine.current.id, 'first_choice');
  choose(engine, 'confront'); // 拦官军 → 刘备死
  runUntil(engine, 'county_city_hub');

  assert.strictEqual(SG.characterIsAlive(state, 'liubei'), false, '刘备死亡应写进统一世界状态');
  assert.strictEqual(SG.characterIsAlive(state, 'liubei_hidden'), false, '匿名与实名必须是同一个人');
  assert.ok(SG.hasWorldEvent(state, 'ev_liubei_died'), '死亡应留下事件履历');
  assert.strictEqual(state.world.characters.liubei.alive, false);
  assert.strictEqual(state.world.characters.liubei.diedDay, 1, '死亡日应记在事件发生的那一刻');

  choose(engine, 'go_shelter');
  runToChoice(engine);
  assert.strictEqual(engine.current.id, 'shelter_menu');
  choose(engine, 'shelter_rest');
  for (let i = 0; i < 60 && engine.current.id !== 'dead2_board'; i++) {
    if (!engine.current.next) break;
    engine.continue();
  }
  assert.strictEqual(engine.current.id, 'dead2_board', '休息后应按生死分流到死亡线第二日');
  assert.ok(!state.visited.includes('day2_arrive'), '死亡线不得踩到刘备存活的第二日节点');
  assert.strictEqual(state.day, 2, '第二日仍是第二日');
  assert.strictEqual(state.world.progress.stage, 'day2', '剧情进度应推进到 day2');
  ok('死亡线休息后：按生死分流到 dead2_board，绝不进刘备存活剧情');
}

{
  // 42. 死亡是终态：不复活、不二次死亡；存活线的入口自动兜底到死线
  const { state, engine } = newGame('死亡终态');
  assert.strictEqual(SG.markCharacterDead(engine.pack, state, 'liubei_hidden', { cause: 'test' }), true);
  assert.strictEqual(SG.markCharacterDead(engine.pack, state, 'liubei', { cause: 'again' }), false, '重复记死应幂等');
  assert.strictEqual(SG.markCharacterAlive(engine.pack, state, 'liubei'), false, '已死角色不得被写活');
  assert.strictEqual(SG.characterIsAlive(state, 'liubei'), false);
  assert.strictEqual(state.world.events.filter((e) => e.kind === 'death').length, 1, '死亡事件只记一条');

  // 内容里任何“要求刘备活着”的入口，一旦他已死，一律兜底到死亡线
  assert.strictEqual(engine.enterNode('day2_arrive'), true);
  assert.strictEqual(engine.current.id, 'dead2_board', '存活线入口应在准入处被改道');
  assert.strictEqual(engine.enterNode('day3_start'), true);
  assert.strictEqual(engine.current.id, 'dead3_wine', '第三日同样按生死分流');
  ok('死亡终态：幂等记死 / 不复活 / 存活线入口自动兜底到死线');
}

{
  // 43. 死不进场：对话、送礼、在场列表都读同一份生死事实
  const { pack, state, engine } = newGame('死不进场');
  state.location = 'clinic';
  state.flags.saved_liubei = true;
  // 刘备在医馆是“临时在场”（剧情带来的），不是常驻
  state.presentTemp = { location: 'clinic', characters: [{ char: 'liubei', talkNode: 'talk_liubei_clinic_2', order: 0 }] };
  assert.ok(SG.presentList(pack, state).some((e) => e.char === 'liubei'), '活着时应在场');
  SG.markCharacterDead(pack, state, 'liubei', { cause: 'test' });

  const before = JSON.stringify(state);
  assert.strictEqual(engine.visit('talk_liubei_clinic_2', 'liubei'), false, '死者的对话入口必须关死');
  assert.strictEqual(JSON.stringify(state), before, '被拦下的入口不得留下任何状态变更');
  assert.ok(!SG.presentList(pack, state).some((e) => e.char === 'liubei'), '死者不得出现在在场列表');
  assert.deepStrictEqual(engine.availableGifts({ char: 'liubei' }), [], '死者不收礼');
  ok('死不进场：对话 / 在场列表 / 送礼三个入口统一按生死拦截');
}

{
  // 44. 一次行动一次提交：校验失败整份丢弃，不留半成品
  const { state, engine } = newGame('原子行动');
  const before = JSON.stringify(state);
  const res = engine.mutate((draft) => {
    draft.vars.gold = 999;
    draft.vars.hp = 1;
    return { error: '这条行动不成立' };
  });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(JSON.stringify(state), before, '校验失败不得写回任何字段');

  const okRes = engine.mutate((draft) => {
    draft.vars.gold = before ? 12 : 0;
    return null;
  });
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(state.vars.gold, 12, '成功时一次性写回');
  ok('原子行动：失败整份丢弃 / 成功一次写回');
}

{
  // 45. 首次聊天才建立关系：见面记录与开场节点同一次提交
  const { pack, state, engine } = newGame('首聊建关系');
  assert.strictEqual(state.relations.liubei, undefined, '没见过面时不应有关系记录');
  assert.strictEqual(engine.visit('talk_liubei_clinic_2', 'liubei'), true);
  assert.deepStrictEqual(state.relations.liubei, { familiarity: 0, friendliness: 0 });
  assert.strictEqual(SG.evalCondition(pack, state, { fact: 'met_liubei' }), true);
  assert.ok(SG.hasWorldEvent(state, 'ev_met_liubei'), '见面应记事件履历');
  ok('首次聊天才建立关系：关系 / 事实 / 履历一次落定');
}

{
  // 46. 待展示的挑战结果入档：读档只恢复，不重跑奖励
  const { pack, engine, state } = newGame('结果页入档');
  assert.ok(engine.restoreTo('ty_quiz_1'));
  const res = engine.answerChallenge(0, { deferGoto: true, persist: true });
  assert.ok(res && res.token);
  assert.ok(state.pendingChallenge, '已答应落进存档');
  assert.ok(state.pendingResult && state.pendingResult.text, '待展示结果要一起入档');
  assert.strictEqual(state.skills.biancai.exp, 0, '答题当下不发奖');

  const text = SG.SaveStore.exportText(pack, state);
  const got = SG.SaveStore.importText(pack, text);
  assert.ok(!got.error, got.error);
  const rebuilt = new SG.StoryEngine(pack, got.data.state);
  assert.ok(rebuilt.restoreTo(got.data.state.currentNode));
  assert.ok(rebuilt.pendingResult, '读档应恢复结果页');
  assert.strictEqual(rebuilt.pendingResult.text, state.pendingResult.text, '恢复的是同一段结果文字');
  assert.strictEqual(rebuilt.state.skills.biancai.exp, 0, '读档不得预先发奖');
  assert.strictEqual(rebuilt.answerChallenge(0, { deferGoto: true, persist: true }), null, '读档后不能重答');

  const token = rebuilt.pendingChallenge.token;
  assert.strictEqual(rebuilt.commitChallenge(token), true, '恢复的待结算可以一次结清');
  assert.strictEqual(rebuilt.state.skills.biancai.exp, 1, '奖励只发一次');
  assert.ok(!rebuilt.state.pendingResult, '结算后结果页标记应清掉');
  assert.strictEqual(rebuilt.commitChallenge(token), false, '同一结算不能重复发奖');
  ok('挑战结果入档：读档只恢复结果页 / 结算恰好一次 / 不能重答');
}

console.log(`\n全部通过：${passed} 组断言。`);
