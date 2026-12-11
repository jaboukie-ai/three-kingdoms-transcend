/* 回归测试 · 读档准入 / 旧档生死补记 / 集市库存 / 时辰 / 赌场 / 重复聊天 / 技能卡回滚
 * 运行：node web/tests/regressions.test.cjs
 *
 * 覆盖（每条对应一个已修的缺陷）：
 *  1. 读档过剧情准入：死人在场的落点沿 fallback 改道，没有兜底就拒绝读档
 *  2. 旧档生死补记与版本号无关：老内容版本的存档也会按 flag 记下死亡
 *  3. 集市库存进存档：买卖后的货源随档走，不再回到内容默认值（不串档）
 *  4. 时辰只有一个权威：state.hour 改，state.time / vars.time 跟着变
 *  5. 赌场：押注先扣钱、结果真随机，旧固定答案的挑战已撤
 *  6. 重复聊天：同一句闲谈谈第二遍不再加好感
 *  7. 技能卡用不出：整笔回滚（不扣资源、不发奖、不跳成功节点）
 */
'use strict';

const assert = require('node:assert');
const path = require('node:path');

global.window = global;
require(path.join(__dirname, '..', 'data', 'sanguo.js'));
require(path.join(__dirname, '..', 'js', 'core.js'));
require(path.join(__dirname, '..', 'js', 'save.js'));
require(path.join(__dirname, '..', 'js', 'worldmap.js'));

const SG = global.SG;
const rawPack = global.SG_CONTENT_PACKS.sanguo;
const pack = SG.buildPack(rawPack);
let passed = 0;
const ok = (name) => {
  passed += 1;
  console.log(`  ✓ ${name}`);
};

/** 一份当前格式的存档信封。 */
function envelope(state, packVersion) {
  return {
    formatVersion: SG.SUPPORTED_FORMAT_VERSION,
    packId: pack.id,
    packVersion: packVersion || pack.version,
    savedAt: new Date().toISOString(),
    summary: '回归档',
    state,
  };
}

function stateAt(nodeId) {
  const state = SG.newState(pack, '测试者', 'male');
  state.currentNode = nodeId;
  state.visited = [nodeId];
  state.location = pack.nodes.get(nodeId) ? pack.nodes.get(nodeId).location : null;
  return state;
}

/* ---------------------------- 1. 读档过剧情准入 ---------------------------- */
{
  // 1.1 落点有死人、但有兜底出口：改到兜底节点，并把改道记进存档
  const dead = stateAt('day2_arrive'); // requires alive:liubei + fallback dead2_board
  SG.markCharacterDead(pack, dead, 'liubei', { cause: 'test' });
  const redirected = SG.SaveStore.importText(pack, JSON.stringify(envelope(dead)));
  assert.ok(!redirected.error, `兜底改道应能读档：${redirected.error}`);
  assert.strictEqual(redirected.data.state.currentNode, 'dead2_board', '死人在场的落点必须改到兜底节点');
  assert.ok(redirected.data.__landing, '改道要留痕，界面据此告诉玩家');
  assert.strictEqual(redirected.data.__landing.from, 'day2_arrive');
  assert.strictEqual(redirected.data.__landing.to, 'dead2_board');

  // 1.2 没有兜底出口：宁可不读，也不把死人拉回现场
  const noFallbackPack = SG.buildPack(rawPack);
  noFallbackPack.nodes.get('day2_arrive').fallback = null;
  const dead2 = stateAt('day2_arrive');
  SG.markCharacterDead(noFallbackPack, dead2, 'liubei', { cause: 'test' });
  const rejected = SG.SaveStore.importText(noFallbackPack, JSON.stringify(envelope(dead2)));
  assert.strictEqual(rejected.data, null, '没有命路的档不得读进来');
  assert.ok(/不在人世/.test(rejected.error || ''), `要说明是谁不在人世：${rejected.error}`);

  // 1.3 引擎层直接恢复到非法落点也挡得住（告辞回主线 / 深链共用这条路径）
  const st = stateAt('county_city_hub');
  SG.markCharacterDead(pack, st, 'liubei', { cause: 'test' });
  const engine = new SG.StoryEngine(pack, st);
  assert.strictEqual(engine.restoreTo('day2_arrive'), true, '有兜底就改道恢复');
  assert.strictEqual(st.currentNode, 'dead2_board', '恢复后落在兜底节点');
  noFallbackPack.nodes.get('day2_arrive').fallback = null;
  const engine2 = new SG.StoryEngine(noFallbackPack, stateAt('county_city_hub'));
  SG.markCharacterDead(noFallbackPack, engine2.state, 'liubei', { cause: 'test' });
  const beforeNode = engine2.state.currentNode;
  assert.strictEqual(engine2.restoreTo('day2_arrive'), false, '没有兜底的非法落点必须拒绝恢复');
  assert.strictEqual(engine2.state.currentNode, beforeNode, '拒绝时状态不动');
  ok('读档准入：死人在场的落点沿 fallback 改道，没有兜底就拒绝，不再“先读进去再说”');
}

/* ---------------------------- 2. 旧档生死补记不看版本号 ---------------------------- */
{
  // 当前版本写出来、但没有统一世界状态的老结构存档（早期 web 版本的样子）
  const old = stateAt('county_city_hub');
  old.flags.nameless_wanderer = true;
  delete old.world;
  const got = SG.SaveStore.importText(pack, JSON.stringify(envelope(old)));
  assert.ok(!got.error, `老结构存档应可读：${got.error}`);
  assert.strictEqual(got.data.state.world.characters.liubei.alive, false, '按旧 flag 补记死亡，不依赖版本迁移规则');
  assert.ok(got.data.state.world.events.some((e) => e.id === 'ev_liubei_died'), '死亡要进事件履历');

  // 存档里已经记过“活着”的，不被旧 flag 翻成死
  const alive = stateAt('county_city_hub');
  alive.flags.nameless_wanderer = true;
  delete alive.world;
  SG.markCharacterAlive(pack, alive, 'liubei', { cause: 'test' });
  const kept = SG.SaveStore.read(pack, 'auto');
  assert.ok(kept); // 只是确保读档路径存在
  const got2 = SG.SaveStore.importText(pack, JSON.stringify(envelope(alive)));
  assert.ok(!got2.error);
  assert.strictEqual(got2.data.state.world.characters.liubei.alive, true, '已有生死记录时不覆盖');

  // 迁移规则里同一条线索也照旧生效（老内容版本升级路径）
  const legacy = stateAt('county_city_hub');
  legacy.flags.nameless_wanderer = true;
  delete legacy.world;
  const migrated = SG.SaveStore.importText(pack, JSON.stringify(envelope(legacy, '0.3.0')));
  assert.ok(!migrated.error, migrated.error);

  // 最早那版 web 的档（formatVersion "1"，没有 packVersion）：不能因为缺版本号就整份丢掉
  const v1 = stateAt('county_city_hub');
  v1.flags.nameless_wanderer = true;
  delete v1.world;
  delete v1.hour;
  delete v1.mapState;
  v1.time = '午后';
  const v1env = { formatVersion: '1', packId: pack.id, savedAt: new Date().toISOString(), summary: 'v1 老档', state: v1 };
  const v1got = SG.SaveStore.importText(pack, JSON.stringify(v1env));
  assert.ok(!v1got.error, `v1 老档应可迁移：${v1got.error}`);
  assert.strictEqual(v1got.data.state.world.characters.liubei.alive, false, 'v1 老档同样补记死亡');
  assert.strictEqual(v1got.data.state.hour, SG.hourOfTimeLabel('午后'), 'v1 老档只有 time 标签，也能还原时辰');
  assert.strictEqual(v1got.data.state.time, '午后');
  assert.ok(v1got.data.__migrated, '迁移要留痕，界面据此提示');
  ok('旧档补记：版本号是否变化都按 flag 补生死，已有记录不覆盖；v1 老档也能读进来');
}

/* ---------------------------- 3. 集市库存进存档 ---------------------------- */
{
  const data = rawPack.worldmap;
  const st = SG.newState(pack, '商人', 'male');
  st.vars.gold = 500;
  const wm = new SG.WorldMap({ data, state: st, pack });
  const here = wm.mapState().node;
  const entry = wm.productsOf(here)[0];
  const base = entry.stock;
  const staticStock = data.nodes.find((n) => n.id === here).products[0].stock;

  const bought = wm.perform('trade', { node: here, item: entry.item, qty: 2, buy: true });
  assert.ok(bought.ok, bought.reason);
  assert.strictEqual(wm.productsOf(here)[0].stock, base - 2, '买 2 件，本地库存 −2');

  // 存档往返：货源跟着走，不回到内容默认值
  const roundTrip = JSON.parse(JSON.stringify(st));
  const wm2 = new SG.WorldMap({ data, state: roundTrip, pack });
  assert.strictEqual(wm2.productsOf(here)[0].stock, base - 2, '读回存档后库存是买过的数，不是默认值');

  // 静态内容表一个字节没动：新开一局还是默认库存（不串档）
  assert.strictEqual(data.nodes.find((n) => n.id === here).products[0].stock, staticStock, '内容表不得被运行时改写');
  const fresh = new SG.WorldMap({ data, state: SG.newState(pack, '新人', 'male'), pack });
  assert.strictEqual(fresh.productsOf(here)[0].stock, staticStock, '新开一局从默认库存起');

  // 山寨劫掠打的也是存档里的账
  wm.shrinkStock(wm.here().province, 0.9);
  assert.ok(wm.productsOf(here)[0].stock <= base - 2, '劫掠只压存档里的存量');
  assert.strictEqual(data.nodes.find((n) => n.id === here).products[0].stock, staticStock);
  ok('集市库存进存档：买卖随档走、静态内容不被改写、新局不串旧货');
}

/* ---------------------------- 4. 时辰只有一个权威 ---------------------------- */
{
  const st = SG.newState(pack, '时辰', 'male');
  assert.strictEqual(st.time, SG.timeOfHour(st.hour), '开局的时段标签由时辰派生');

  SG.writeTimeLabel(st, '午后');
  assert.strictEqual(st.hour, SG.hourOfTimeLabel('午后'));
  assert.strictEqual(st.time, '午后');
  assert.strictEqual(st.vars.time, '午后', 'vars.time 只是镜像');
  assert.strictEqual(st.vars.hour, st.hour);

  const crossed = SG.advanceHours(st, 3);
  assert.strictEqual(crossed, 0);
  assert.strictEqual(st.hour, 10, '午后 +3 时辰 = 戌时');
  assert.strictEqual(st.time, '夜里', '标签跟着时辰走');

  // 剧情节点声明的 time 也写进同一只钟
  const engine = new SG.StoryEngine(pack, SG.newState(pack, '节点时辰', 'male'));
  assert.strictEqual(engine.enterNode('shelter_sit'), true);
  assert.strictEqual(engine.state.hour, SG.hourOfTimeLabel('午后'), '节点 time="午后" 落到未时');
  assert.strictEqual(engine.state.time, '午后');

  // 休息一日的效果（addVar day + setVar time）不再只改标签
  const sleeper = new SG.StoryEngine(pack, SG.newState(pack, '过夜', 'male'));
  sleeper.restoreTo('shelter_menu');
  sleeper.state.vars.gold = 0;
  const dayBefore = sleeper.state.day;
  const rest = pack.nodes.get('shelter_menu').choices.find((c) => c.id === 'shelter_rest');
  assert.strictEqual(sleeper.choose(rest), true);
  assert.strictEqual(sleeper.state.day, dayBefore + 1, '天数照旧推进');
  assert.strictEqual(sleeper.state.hour, SG.hourOfTimeLabel('清晨'), '过夜同时落到清晨时辰');
  assert.strictEqual(sleeper.state.time, '清晨');
  ok('时辰统一：state.hour 唯一权威，state.time / vars.time 都是派生镜像');
}

/* ---------------------------- 5. 赌场 ---------------------------- */
{
  const st = SG.newState(pack, '赌客', 'male');
  st.vars.gold = 100;
  const engine = new SG.StoryEngine(pack, st);
  engine.restoreTo('casino_menu');

  // 旧固定答案的挑战已撤：赌局不再是“看题选答案”
  const rollNode = pack.nodes.get('casino_result_small');
  assert.strictEqual(rollNode.challenge, null, '赌局不再用固定答案的挑战');
  assert.ok(rollNode.branches.length >= 2, '赌局用随机分支决定输赢');
  assert.strictEqual(rollNode.branches[rollNode.branches.length - 1].if, null, '最后一条是无条件兜底');

  const realRandom = Math.random;
  const play = (roll, choiceId) => {
    Math.random = () => roll;
    const choice = pack.nodes.get('casino_menu').choices.find((c) => c.id === choiceId);
    const before = st.vars.gold;
    // 下注（押 5 钱）→ 继续揭碗（随机分支跳输赢）
    const done = engine.choose(choice) && engine.continue();
    Math.random = realRandom;
    return { done, before, after: st.vars.gold, node: st.currentNode };
  };

  // 45% 命中：押 5 扣钱，赢了赔 10 → 净 +5
  const win = play(0.1, 'casino_small');
  assert.strictEqual(win.done, true);
  assert.strictEqual(win.after - win.before, 5, '押 5 赔 10，净赚 5');
  assert.strictEqual(win.node, 'casino_win_small');
  assert.ok(st.log.some((e) => e.text.includes('押上 5 钱')), '押注要记进日志');

  engine.restoreTo('casino_menu');
  const lose = play(0.9, 'casino_small');
  assert.strictEqual(lose.done, true);
  assert.strictEqual(lose.after - lose.before, -5, '庄家通吃，押的 5 钱没了');
  assert.strictEqual(lose.node, 'casino_lose_small');

  // 压大同理（不能只修一半）
  engine.restoreTo('casino_menu');
  const big = play(0.1, 'casino_big');
  assert.strictEqual(big.node, 'casino_win_big');
  ok('赌场：押注先扣、结果随机、赢了只赔 10，固定答案刷钱的路子关掉');
}

/* ---------------------------- 6. 重复聊天 ---------------------------- */
{
  const st = SG.newState(pack, '闲聊', 'male');
  st.location = 'clinic';
  SG.markCharacterAlive(pack, st, 'liubei', { cause: 'test' });
  const engine = new SG.StoryEngine(pack, st);
  engine.restoreTo('county_city_hub');

  const talk = () => {
    assert.strictEqual(engine.visit('talk_liubei_clinic_1', 'liubei'), true);
    engine.continue(); // talk_liubei_clinic_1 → talk_liubei_clinic_2
    const node = pack.nodes.get('talk_liubei_clinic_2');
    const visible = node.choices.filter((c) => engine.isVisible(c)).map((c) => c.id);
    return { visible, node };
  };

  const first = talk();
  assert.deepStrictEqual(first.visible, ['ask_wound', 'say_rest'], '第一次有“问他的伤势”');
  assert.strictEqual(engine.choose(first.node.choices.find((c) => c.id === 'ask_wound')), true);
  const afterFirst = st.relations.liubei.familiarity;
  assert.strictEqual(afterFirst, 1, '第一次问伤势 +1 熟悉度');
  engine.endVisit();

  const second = talk();
  assert.deepStrictEqual(second.visible, ['ask_wound_again', 'say_rest'], '第二次换成“问过了”的那句');
  assert.strictEqual(engine.choose(second.node.choices.find((c) => c.id === 'ask_wound_again')), true);
  assert.strictEqual(st.relations.liubei.familiarity, afterFirst, '同一句闲谈不再刷好感');
  engine.endVisit();
  ok('重复聊天：第一次 +1 熟悉度，之后同一句只走“问过了”，不再刷好感');
}

/* ---------------------------- 7. 技能卡用不出就整笔回滚 ---------------------------- */
{
  const st = stateAt('day2_help_choice');
  st.location = 'tavern';
  st.vars.gold = 0;
  st.cards.zhixue = { day: 1, origin: 'test' }; // 有卡，但没有伤药
  const engine = new SG.StoryEngine(pack, st);
  engine.current = pack.nodes.get('day2_help_choice');
  const snapshot = JSON.stringify(st);

  const res = engine.transact('day2_help_done', {
    onDraft: (draft) => SG.applyEffects(pack, draft, [
      { op: 'addVar', name: 'gold', amount: -5 },
      { op: 'useCard', id: 'zhixue' },
      { op: 'addVar', name: 'gold', amount: 100 },
    ]),
  });
  assert.strictEqual(res.ok, false, '卡用不出时这一步不许提交');
  assert.ok(/止血/.test(res.error || ''), `要说清是哪张卡：${res.error}`);
  assert.strictEqual(JSON.stringify(st), snapshot, '扣钱、发奖、跳转一概不算数');
  assert.strictEqual(st.currentNode, 'day2_help_choice');

  // 补上伤药以后同一笔效果走得通（不是把功能堵死）
  st.items.medicine = 1;
  st.location = 'tavern';
  st.vars.gold = 10; // 先给一点钱，免得扣到 0 被截断，看不出“先扣后加”
  const goldBefore = st.vars.gold;
  const okRes = engine.transact('day2_help_done', {
    onDraft: (draft) => SG.applyEffects(pack, draft, [
      { op: 'addVar', name: 'gold', amount: -5 },
      { op: 'useCard', id: 'zhixue' },
      { op: 'addVar', name: 'gold', amount: 100 },
    ]),
  });
  assert.strictEqual(okRes.ok, true, okRes.error);
  assert.strictEqual(st.vars.gold, goldBefore - 5 + 100, '卡用成了，扣料与奖励一起落地');
  assert.strictEqual(st.items.medicine, 0, '卡面消耗照扣');
  assert.strictEqual(st.vars.prestige >= 2, true, '卡的效果也生效');

  // 场景不锁：把地点换到卡不适用的地方，同样整笔作废
  const wrongPlace = stateAt('day2_help_done');
  wrongPlace.location = 'county_shelter';
  wrongPlace.vars.gold = 0;
  wrongPlace.cards.zhixue = { day: 1, origin: 'test' };
  wrongPlace.items.medicine = 1;
  const engine3 = new SG.StoryEngine(pack, wrongPlace);
  const res3 = engine3.transact('day1_start', {
    onDraft: (draft) => SG.applyEffects(pack, draft, [
      { op: 'useCard', id: 'zhixue' },
      { op: 'addVar', name: 'gold', amount: 50 },
    ]),
  });
  if (pack.nodes.has('day1_start')) {
    assert.strictEqual(res3.ok, false, '场景不对时卡也用不出');
    assert.strictEqual(wrongPlace.items.medicine, 1, '用不出就不许扣资源');
    assert.strictEqual(wrongPlace.vars.gold, 0);
  }
  ok('技能卡回滚：用不出就整笔作废（不扣资源 / 不发奖 / 不跳成功节点），用得成才落地');
}

console.log(`\n全部通过：${passed} 组断言。`);
