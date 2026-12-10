/* ==========================================================================
 * 《三国穿越录》网页运行时 · 核心层
 * 纯函数与状态模型，不碰 DOM。浏览器与 Node 测试共用。
 * 语义以 docs/内容格式v0.1.md 为准；技能条件 levelGte 按“等级”比较（不是经验值）。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  const MAX_BRANCH_HOPS = 64;
  const PLACEHOLDER = /\{([a-z][a-z0-9_.]*)\}/g;
  /** 运行时支持的存档格式版本（与内容包 manifest.formatVersion 对齐）。 */
  const SUPPORTED_FORMAT_VERSION = '0.1';

  /** 30 -> "30"；30.5 -> "30.5"；最多两位小数。 */
  function formatValue(value) {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return '0';
      if (Number.isInteger(value)) return String(value);
      return String(Math.round(value * 100) / 100);
    }
    if (value == null) return '';
    if (typeof value === 'boolean') return value ? '是' : '否';
    return String(value);
  }

  function renderTemplate(text, resolver) {
    if (!text || text.indexOf('{') < 0) return text || '';
    return String(text).replace(PLACEHOLDER, (whole, name) => {
      const v = resolver(name);
      return v == null ? whole : v;
    });
  }

  /** 内容包规则默认值，与 docs/内容格式v0.1.md 一致。 */
  function rulesOf(manifest) {
    const r = manifest.rules || {};
    return {
      skillExpPerLevel: Number(r.skillExpPerLevel) || 10,
      relationMax: r.relationMax == null ? 100 : Number(r.relationMax),
      relationMin: r.relationMin == null ? -100 : Number(r.relationMin),
    };
  }

  function levelFor(exp, expPerLevel, maxLevel) {
    const per = expPerLevel > 0 ? expPerLevel : 1;
    const max = maxLevel > 0 ? maxLevel : 10;
    if (!(exp > 0)) return 1;
    return Math.min(max, 1 + Math.floor(exp / per));
  }

  function clamp(v, min, max) {
    if (min != null && v < min) v = min;
    if (max != null && v > max) v = max;
    return v;
  }

  function clampRelation(v, rules) {
    return clamp(v, rules.relationMin, rules.relationMax);
  }

  /** 把内容包的原始 JSON 整理成运行时好用的结构。 */
  function buildPack(raw) {
    const manifest = raw.manifest;
    const variables = new Map();
    for (const def of manifest.variables || []) variables.set(def.id, def);

    const mapById = (arr) => {
      const m = new Map();
      for (const item of arr || []) m.set(item.id, item);
      return m;
    };

    const nodes = new Map();
    for (const n of raw.story || []) {
      const node = {
        id: n.id,
        chapter: n.chapter ?? null,
        location: n.location ?? null,
        day: n.day ?? null,
        time: n.time ?? null,
        speaker: n.speaker ?? null,
        voice: n.voice ?? null,
        portrait: n.portrait ?? null,
        text: n.text ?? '',
        onEnter: n.onEnter || [],
        branches: n.branches || [],
        next: n.next ?? null,
        choices: n.choices || [],
        challenge: n.challenge ?? null,
        ending: n.ending ?? null,
        present: n.present ?? null,
        visitEnd: !!n.visitEnd,
        // 街景招牌布局 id：只是呈现开关，不参与剧情判定
        entrances: n.entrances ?? null,
        sourceFile: n.__source || '',
      };
      nodes.set(node.id, node);
    }

    return {
      id: manifest.id,
      title: manifest.title,
      subtitle: manifest.subtitle || '',
      version: manifest.version || '',
      description: manifest.description || '',
      manifest,
      startNode: manifest.startNode,
      playerCreation: manifest.playerCreation || null,
      theme: manifest.theme || null,
      rules: rulesOf(manifest),
      variables,
      characters: mapById(raw.characters),
      skills: mapById(raw.skills),
      items: mapById(raw.items),
      locations: mapById(raw.locations),
      nodes,
    };
  }

  /**
   * 天数唯一权威写入口：只写 state.day，vars.day 仅作为内容兼容镜像。
   * 非法值（非数字 / 非正数）一律忽略，避免把界面天数推进到 NaN。
   */
  function writeDay(state, raw) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return false;
    state.day = n;
    if (Object.prototype.hasOwnProperty.call(state.vars, 'day')) state.vars.day = n;
    return true;
  }

  /** 新开一局：变量取定义初值，技能全 0；天数从 vars.day 初值落到 state.day。 */
  function newState(pack, playerName, genderId) {
    const vars = {};
    for (const [id, def] of pack.variables) {
      vars[id] = def.kind === 'number' ? Number(def.start) || 0 : def.start == null ? '' : String(def.start);
    }
    const skills = {};
    for (const id of pack.skills.keys()) skills[id] = { exp: 0 };
    if (playerName != null && Object.prototype.hasOwnProperty.call(vars, 'player.name')) vars['player.name'] = playerName;
    if (genderId != null && Object.prototype.hasOwnProperty.call(vars, 'player.gender')) vars['player.gender'] = genderId;
    const state = {
      currentNode: '',
      chapter: null,
      location: null,
      time: null,
      day: null,
      vars,
      flags: {},
      skills,
      relations: {},
      items: {},
      presentTemp: null,
      visited: [],
      log: [],
      steps: 0,
    };
    writeDay(state, vars.day);
    return state;
  }

  function findVariable(pack, name) {
    return pack.variables.get(name) || null;
  }

  function variableValue(state, name) {
    return Object.prototype.hasOwnProperty.call(state.vars, name) ? state.vars[name] : null;
  }

  function compareValues(actual, op, expected) {
    const aNum = typeof actual === 'number';
    const eNum = typeof expected === 'number';
    if (aNum && eNum) {
      switch (op) {
        case 'gte': return actual >= expected;
        case 'gt': return actual > expected;
        case 'lte': return actual <= expected;
        case 'lt': return actual < expected;
        case 'eq': return Math.abs(actual - expected) < 1e-9;
        case 'ne': return Math.abs(actual - expected) >= 1e-9;
        default: return false;
      }
    }
    if (op === 'eq') return actual === expected;
    if (op === 'ne') return actual !== expected;
    return false;
  }

  function compareOpOf(cond) {
    for (const key of ['gte', 'gt', 'lte', 'lt', 'eq', 'ne']) {
      if (Object.prototype.hasOwnProperty.call(cond, key)) return key;
    }
    return null;
  }

  function relationOf(state, charId, kind) {
    const rel = state.relations[charId];
    if (!rel) return 0;
    return kind === 'friendliness' ? rel.friendliness : rel.familiarity;
  }

  /** 按内容格式 §6 判断条件；无条件视为成立。 */
  function evalCondition(pack, state, cond) {
    if (cond == null) return true;
    if (Array.isArray(cond)) return cond.every((c) => evalCondition(pack, state, c));

    if (cond.all) return cond.all.every((c) => evalCondition(pack, state, c));
    if (cond.any) return cond.any.some((c) => evalCondition(pack, state, c));
    if (cond.not) return !evalCondition(pack, state, cond.not);

    if (Object.prototype.hasOwnProperty.call(cond, 'flag')) {
      const expected = cond.value !== false;
      return (state.flags[cond.flag] || false) === expected;
    }

    if (Object.prototype.hasOwnProperty.call(cond, 'var')) {
      const actual = variableValue(state, cond.var);
      const op = compareOpOf(cond);
      if (op == null) return false;
      return compareValues(actual == null ? 0 : actual, op, cond[op]);
    }

    if (Object.prototype.hasOwnProperty.call(cond, 'skill')) {
      const st = state.skills[cond.skill];
      if (!st) return false;
      const skill = pack.skills.get(cond.skill);
      const maxLevel = skill && skill.maxLevel ? skill.maxLevel : 10;
      if (Object.prototype.hasOwnProperty.call(cond, 'levelGte')) {
        return levelFor(st.exp, pack.rules.skillExpPerLevel, maxLevel) >= Number(cond.levelGte);
      }
      if (Object.prototype.hasOwnProperty.call(cond, 'expGte')) {
        return st.exp >= Number(cond.expGte);
      }
      const op = compareOpOf(cond);
      return op == null ? false : compareValues(st.exp, op, cond[op]);
    }

    if (Object.prototype.hasOwnProperty.call(cond, 'item')) {
      const need = cond.countGte == null ? 1 : Number(cond.countGte);
      return (state.items[cond.item] || 0) >= need;
    }

    if (Object.prototype.hasOwnProperty.call(cond, 'rel')) {
      const kind = cond.kind === 'friendliness' ? 'friendliness' : 'familiarity';
      const op = compareOpOf(cond);
      if (op == null) return false;
      return compareValues(relationOf(state, cond.rel, kind), op, cond[op]);
    }

    return false;
  }

  function sign(n) {
    return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
  }

  function charName(pack, state, id) {
    if (id === 'player') return playerNameOf(state);
    const c = pack.characters.get(id);
    return c ? c.name : id;
  }

  function playerNameOf(state) {
    return variableValue(state, 'player.name') == null ? '' : formatValue(variableValue(state, 'player.name'));
  }

  /**
   * 执行效果。返回 { changed, notices, logs }，由界面决定怎么显示。
   * notices: { text, important }；logs: { kind, text }。
   */
  function applyEffects(pack, state, effects) {
    const notices = [];
    const logs = [];
    let changed = false;
    const notice = (text, important) => notices.push({ text, important: !!important });
    const log = (kind, text) => logs.push({ kind, text });
    const render = (text) =>
      renderTemplate(text, (name) => (Object.prototype.hasOwnProperty.call(state.vars, name) ? formatValue(state.vars[name]) : null));

    for (const fx of effects || []) {
      if (!fx || !fx.op) continue;
      switch (fx.op) {
        case 'setVar': {
          const def = findVariable(pack, fx.name);
          if (!def) break;
          // day 是 state.day 的专属通道；vars.day 只保留只读镜像，绝不驱动界面。
          if (fx.name === 'day') {
            if (!writeDay(state, fx.value)) break;
            changed = true;
            if (def.display) notice(`${def.name}：${formatValue(state.day)}`, !!def.display);
            break;
          }
          const value = def.kind === 'number' ? (typeof fx.value === 'number' ? fx.value : Number(fx.value) || 0) : formatValue(fx.value);
          state.vars[fx.name] = value;
          changed = true;
          if (def.kind === 'string') notice(`${def.name}：${formatValue(value)}`, !!def.display);
          break;
        }
        case 'addVar': {
          const def = findVariable(pack, fx.name);
          if (!def || def.kind !== 'number') break;
          if (fx.name === 'day') {
            const delta = Number(fx.amount);
            if (!Number.isFinite(delta)) break;
            const current = state.day != null ? Number(state.day) : Number(state.vars.day) || 0;
            const next = clamp(current + delta, def.min == null ? null : Number(def.min), def.max == null ? null : Number(def.max));
            if (Math.abs(next - current) < 1e-9 || !writeDay(state, next)) break;
            changed = true;
            if (def.display) notice(`${def.name} ${delta >= 0 ? '+' : '−'}${formatValue(Math.abs(delta))}`, false);
            break;
          }
          const current = typeof state.vars[fx.name] === 'number' ? state.vars[fx.name] : 0;
          const next = clamp(current + Number(fx.amount), def.min == null ? null : Number(def.min), def.max == null ? null : Number(def.max));
          if (Math.abs(next - current) < 1e-9) break;
          state.vars[fx.name] = next;
          changed = true;
          if (def.display) notice(`${def.name} ${Number(fx.amount) >= 0 ? '+' : '−'}${formatValue(Math.abs(Number(fx.amount)))}`, false);
          break;
        }
        case 'setFlag': {
          state.flags[fx.name] = fx.value !== false;
          changed = true;
          break;
        }
        case 'addSkillExp': {
          const skill = pack.skills.get(fx.skill);
          const st = state.skills[fx.skill];
          if (!skill || !st) break;
          const maxLevel = skill.maxLevel || 10;
          const before = levelFor(st.exp, pack.rules.skillExpPerLevel, maxLevel);
          st.exp = Math.max(0, st.exp + Number(fx.amount));
          const after = levelFor(st.exp, pack.rules.skillExpPerLevel, maxLevel);
          changed = true;
          if (Math.abs(Number(fx.amount)) > 1e-9) {
            notice(`${skill.name} 经验 ${Number(fx.amount) >= 0 ? '+' : '−'}${formatValue(Math.abs(Number(fx.amount)))}`, false);
          }
          if (after > before) {
            const msg = `【${skill.name}】升至 ${after} 级`;
            notice(msg, true);
            log('note', msg);
          }
          break;
        }
        case 'addItem': {
          const item = pack.items.get(fx.item);
          if (!item) break;
          state.items[fx.item] = (state.items[fx.item] || 0) + Math.max(1, Number(fx.count) || 1);
          const msg = `获得：${item.name}${Number(fx.count) > 1 ? ` ×${fx.count}` : ''}`;
          changed = true;
          notice(msg, true);
          log('note', msg);
          break;
        }
        case 'removeItem': {
          const item = pack.items.get(fx.item);
          if (!item) break;
          const current = state.items[fx.item] || 0;
          const left = Math.max(0, current - (Number(fx.count) || 1));
          if (left === current) break;
          state.items[fx.item] = left;
          const msg = `失去：${item.name}${current - left > 1 ? ` ×${current - left}` : ''}`;
          changed = true;
          notice(msg, false);
          log('note', msg);
          break;
        }
        case 'addRelation': {
          const rel = state.relations[fx.char] || (state.relations[fx.char] = { familiarity: 0, friendliness: 0 });
          const familiarity = Number(fx.familiarity) || 0;
          const friendliness = Number(fx.friendliness) || 0;
          rel.familiarity = Math.round(clampRelation(rel.familiarity + familiarity, pack.rules));
          rel.friendliness = Math.round(clampRelation(rel.friendliness + friendliness, pack.rules));
          changed = true;
          const parts = [];
          if (familiarity) parts.push(`熟悉度 ${sign(familiarity)}`);
          if (friendliness) parts.push(`友好度 ${sign(friendliness)}`);
          if (parts.length) notice(`${charName(pack, state, fx.char)}：${parts.join('，')}`, friendliness !== 0);
          break;
        }
        case 'notify': {
          notice(render(fx.text), true);
          break;
        }
        case 'journal': {
          log('journal', render(fx.text));
          break;
        }
        default:
          break;
      }
    }
    return { changed, notices, logs };
  }

  /**
   * 求当前"在场人物"最终列表（规格 §2.3）。
   * 在场列表 = 去重( 地点常驻(过滤 showIf) ⊕ presentTemp.characters(过滤 showIf) )
   * 优先级 priority = order + 来源权重（剧情临时 +10、地点常驻 +0）；同源列表靠后者胜。
   * 排序：常驻在前、临时在后；同来源按 order 升序，再按声明顺序。
   * 返回的是在场项原对象引用（不含 source/priority），UI 只读。
   */
  function presentList(pack, state) {
    const at = [];
    const loc = state.location ? pack.locations.get(state.location) : null;
    for (const entry of (loc && loc.presentCharacters) || []) {
      if (!entry || !entry.char || entry.char === 'player') continue;
      if (!pack.characters.has(entry.char)) continue;
      if (!evalCondition(pack, state, entry.showIf)) continue;
      at.push({ entry, source: 0, order: Number(entry.order) || 0 });
    }
    const temp = state.presentTemp;
    if (temp && temp.location === state.location) {
      for (const entry of temp.characters || []) {
        if (!entry || !entry.char || entry.char === 'player') continue;
        if (!pack.characters.has(entry.char)) continue;
        if (!evalCondition(pack, state, entry.showIf)) continue;
        at.push({ entry, source: 1, order: Number(entry.order) || 0 });
      }
    }

    const winner = new Map();
    at.forEach((item, idx) => {
      const prev = winner.get(item.entry.char);
      if (!prev) {
        winner.set(item.entry.char, { ...item, idx });
        return;
      }
      const pNew = item.order + item.source * 10;
      const pOld = prev.order + prev.source * 10;
      if (pNew > pOld || (pNew === pOld && idx >= prev.idx)) winner.set(item.entry.char, { ...item, idx });
    });

    return [...winner.values()]
      .sort((a, b) => {
        if (a.source !== b.source) return a.source - b.source;
        if (a.order !== b.order) return a.order - b.order;
        return a.idx - b.idx;
      })
      .map((x) => x.entry);
  }

  /** 合并某在场项的礼物配置：角色 gifts 打底，在场项 gifts 按 item 覆盖（规格 §2.5）。 */
  function giftsFor(pack, entry) {
    const char = entry ? pack.characters.get(entry.char) : null;
    const map = new Map();
    for (const g of (char && char.gifts) || []) if (g && g.item) map.set(g.item, g);
    for (const g of (entry && entry.gifts) || []) if (g && g.item) map.set(g.item, g);
    return [...map.values()];
  }

  /** 剧情执行器：事件驱动，界面只订阅，不改规则。 */
  class StoryEngine {
    constructor(pack, state) {
      this.pack = pack;
      this.state = state;
      this.current = null;
      this.ended = false;
      this._handlers = new Map();
      // 拜访态：聊天用的独立剧情游标，不改写主线存档状态
      this.visiting = false;
      this.visitNode = null;
      this.mainNodeId = null;
      // 挑战原子提交：答题只登记事务，点“继续”时一次性发奖 + 跳转 + 存盘。
      this._pendingChallenge = null;
      this._challengeTokenSeq = 0;
    }

    on(type, handler) {
      if (!this._handlers.has(type)) this._handlers.set(type, []);
      this._handlers.get(type).push(handler);
      return () => {
        const arr = this._handlers.get(type) || [];
        const i = arr.indexOf(handler);
        if (i >= 0) arr.splice(i, 1);
      };
    }

    emit(type, payload) {
      for (const fn of this._handlers.get(type) || []) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[engine] ${type} 监听器出错`, err);
        }
      }
    }

    get playerName() {
      return playerNameOf(this.state);
    }

    /** 界面/摘要/日志读取天数的唯一入口。 */
    get gameDay() {
      const day = this.state.day;
      return typeof day === 'number' && Number.isFinite(day) && day > 0 ? day : null;
    }

    /** 活动节点：拜访态用拜访游标，主线用主游标。所有推进方法都读它。 */
    get activeNode() {
      return this.visiting ? this.visitNode : this.current;
    }

    render(text) {
      return renderTemplate(text, (name) =>
        Object.prototype.hasOwnProperty.call(this.state.vars, name) ? formatValue(this.state.vars[name]) : null
      );
    }

    get sceneSummary() {
      const parts = [];
      if (this.state.day != null) parts.push(`第${this.state.day}日`);
      const loc = this.state.location ? this.pack.locations.get(this.state.location) : null;
      if (loc) parts.push(loc.name);
      else if (this.state.chapter) parts.push(this.state.chapter);
      return parts.length ? parts.join(' · ') : this.pack.title;
    }

    start() {
      this.ended = false;
      this._pendingChallenge = null; // 换局即作废未提交事务
      this.enterNode(this.pack.startNode);
    }

    /** 选择选项；不可见或不可用返回 false。 */
    choose(choice) {
      const active = this.activeNode;
      if (!active || (!this.visiting && this.ended)) return false;
      if (!active.choices.includes(choice)) return false;
      if (!this.isVisible(choice) || !this.isEnabled(choice)) return false;
      this.state.steps++;
      const where = active.chapter ? `【${active.chapter}】` : '';
      this.addLog('choice', `${where}${this.render(choice.text)}`);
      if ((choice.effects || []).length) this.apply(choice.effects);
      this._enter(choice.goto);
      return true;
    }

    /** 点击“继续”。 */
    continue() {
      const active = this.activeNode;
      if (!active || (!this.visiting && this.ended) || !active.next) return false;
      this.state.steps++;
      this._enter(active.next);
      return true;
    }

    /**
     * 回答挑战题：只判定结果并登记待提交事务，绝不施加任何状态变更。
     * deferGoto 为 true 时由界面先展示结果文字，点“继续”再 commitChallenge(token)。
     * 不传 deferGoto 时保持旧调用语义：在同一方法内原子提交（发奖 + 跳转）。
     */
    answerChallenge(index, options) {
      const ch = this.activeNode && this.activeNode.challenge;
      if (!ch || (!this.visiting && this.ended)) return null;
      if (index < 0 || index >= ch.options.length) return null;
      const correct = index === Number(ch.answer);
      const outcome = correct ? ch.success : ch.failure;
      if (!outcome || !outcome.goto || !this.pack.nodes.has(outcome.goto)) return null;
      const verdict = correct ? '（答对）' : '（答错）';
      const token = `challenge-${++this._challengeTokenSeq}`;
      this._pendingChallenge = {
        token,
        nodeId: this.activeNode.id,
        visiting: this.visiting,
        correct,
        outcome,
        skill: ch.skill,
        logText: `${ch.title || '挑战'}${verdict}：${ch.options[index]}`,
      };
      const result = { correct, outcome, token };
      if (!(options && options.deferGoto)) this.commitChallenge(token);
      return result;
    }

    /**
     * 原子提交挑战结果：一次性发奖、记日志、跳转；同一 token 只允许提交一次。
     * 失败返回 false（事务不存在 / token 不匹配 / 剧情位置已变），绝不重复发奖。
     */
    commitChallenge(token) {
      const txn = this._pendingChallenge;
      if (!txn || !token || txn.token !== token) return false;
      const active = this.visiting ? this.visitNode : this.current;
      if (!active || active.id !== txn.nodeId || !!this.visiting !== !!txn.visiting) {
        this._pendingChallenge = null;
        return false;
      }
      // 先取出并清除，避免监听器重入造成二次发奖。
      this._pendingChallenge = null;
      this.state.steps++;
      this.addLog('choice', txn.logText);
      if (txn.correct && txn.skill && this.pack.skills.has(txn.skill)) {
        this.apply([{ op: 'addSkillExp', skill: txn.skill, amount: 1 }]);
      }
      if ((txn.outcome.effects || []).length) this.apply(txn.outcome.effects);
      this.emit('challengeCommitted', { token, correct: txn.correct, outcome: txn.outcome });
      this._enter(txn.outcome.goto);
      return true;
    }

    /** 供界面在展示挑战结果后跳转。 */
    goTo(nodeId) {
      this._enter(nodeId);
    }

    /**
     * 统一入口：拜访态用 visitEnter，主线用 enterNode。
     * 拜访链上的 next / branches / choices / challenge 复用同一套路由，
     * 但绝不写主线状态、绝不追加 visited、绝不处理 present。
     */
    _enter(nodeId) {
      if (this.visiting) this.visitEnter(nodeId);
      else this.enterNode(nodeId);
    }

    /**
     * 进入拜访态（规格 §2.4）：显示 talkNode 对话卡、执行 onEnter，
     * 但保存主线 currentNode，不写 visited、不改 location/day/time、不处理 present。
     */
    visit(talkNodeId) {
      const node = this.pack.nodes.get(talkNodeId);
      if (!node) {
        this.emit('blocked', `找不到聊天节点 "${talkNodeId}"。`);
        return false;
      }
      // 嵌套保护：已在拜访态则先退出，避免覆盖 mainNodeId
      if (this.visiting) this.endVisit();
      this.mainNodeId = this.state.currentNode;
      this.visiting = true;
      this.emit('visitStarted');
      this.visitEnter(talkNodeId);
      return true;
    }

    /** 拜访态内的节点推进（分支路由照常，落点不写主线状态）。 */
    visitEnter(nodeId) {
      let node = null;
      let hops = 0;
      for (;;) {
        node = this.pack.nodes.get(nodeId);
        if (!node) {
          this.emit('blocked', `聊天无法继续：节点 "${nodeId}" 不存在。`);
          this.endVisit();
          return;
        }
        // 拜访态不写 currentNode / location / day / time，也不追加 visited
        if (node.onEnter.length) this.apply(node.onEnter);

        let routed = false;
        for (const branch of node.branches) {
          if (!evalCondition(this.pack, this.state, branch.if)) continue;
          nodeId = branch.goto;
          routed = true;
          break;
        }
        if (routed) {
          if (++hops > MAX_BRANCH_HOPS) {
            this.emit('blocked', `聊天无法继续：节点 "${node.id}" 的自动分支循环超过 ${MAX_BRANCH_HOPS} 次。`);
            this.endVisit();
            return;
          }
          continue;
        }
        break;
      }
      this.visitNode = node;
      // 拜访态用独立事件重绘对话卡；UI 绑定它时不做自动存档。
      this.emit('visitNodeEntered', node);
      // visitEnd 是终点叶子：数据正确时不会有 next/choices，这里仅做兜底提示。
      if (node.visitEnd) this.emit('visitReachedEnd', node);
    }

    /** 告辞 / visitEnd：退出拜访态，恢复到进入前的场景节点，不重放 onEnter。 */
    endVisit() {
      if (!this.visiting) return false;
      const main = this.mainNodeId;
      this.visiting = false;
      this.mainNodeId = null;
      this.visitNode = null;
      this.emit('visitEnded');
      if (!main) return true;
      return this.restoreTo(main);
    }

    /** 读档后恢复到指定节点，不重放 onEnter；旧的待提交挑战一律作废。 */
    restoreTo(nodeId) {
      const node = this.pack.nodes.get(nodeId);
      if (!node) return false;
      this._pendingChallenge = null;
      this.current = node;
      // 状态里的 currentNode 必须跟画面一致，否则读档 / ?shot= 深链之后
      // 再存档会把「上一个节点」写进去，读回来就停在错误位置。
      this.state.currentNode = node.id;
      this.ended = !!node.ending;
      this.emit('nodeEntered', node);
      return true;
    }

    isVisible(choice) {
      return evalCondition(this.pack, this.state, choice.showIf);
    }

    isEnabled(choice) {
      return evalCondition(this.pack, this.state, choice.enabledIf);
    }

    /**
     * 在场项当前可送的礼物：配置由 SG.giftsFor 合并，过滤规则归引擎。
     * 与旧 UI 行为一致：背包数量 > 0、once 未锁、showIf 成立。
     */
    availableGifts(entry) {
      if (!entry || !entry.char) return [];
      const state = this.state;
      return giftsFor(this.pack, entry).filter((gift) => {
        if (!gift || !gift.item) return false;
        if ((state.items[gift.item] || 0) <= 0) return false;
        if (gift.once && state.flags[`gift_${entry.char}_${gift.item}`]) return false;
        return evalCondition(this.pack, state, gift.showIf);
      });
    }

    /**
     * 原子送礼：先校验可用礼物，再一次性执行扣物 + 加关系 + 可选 once 锁。
     * 复用 apply()，notice / logged / stateChanged 事件照常发出。
     * 返回 {ok, reason} 或 {ok:true, gift, item, char, effects, result}。
     */
    giveGift(entry, itemId) {
      if (!entry || !entry.char) return { ok: false, reason: '没有可送礼的对象' };
      const gift = this.availableGifts(entry).find((g) => g.item === itemId);
      if (!gift) return { ok: false, reason: '这件礼物当前不可送（数量不足、条件未满足或已送过）' };
      const effects = [
        { op: 'removeItem', item: itemId, count: 1 },
        {
          op: 'addRelation',
          char: entry.char,
          friendliness: Number(gift.friendliness) || 0,
          familiarity: Number(gift.familiarity) || 0,
        },
      ];
      // flag 命名沿用 gift_<char>_<item>，保证旧档行为不断裂。
      if (gift.once) effects.push({ op: 'setFlag', name: `gift_${entry.char}_${itemId}` });
      const result = this.apply(effects);
      return { ok: true, gift, item: itemId, char: entry.char, effects, result };
    }

    addLog(kind, text) {
      const entry = { kind, text };
      this.state.log.push(entry);
      this.emit('logged', entry);
    }

    apply(effects) {
      const result = applyEffects(this.pack, this.state, effects);
      for (const n of result.notices) this.emit('notice', n);
      for (const l of result.logs) this.addLog(l.kind, l.text);
      if (result.changed) this.emit('stateChanged');
      return result;
    }

    /** 处理节点的 present 声明（规格 §2.2）。visit 拜访态不调用本方法。 */
    applyPresent(present) {
      if (!present || typeof present !== 'object') return;
      // 整条声明的开关：不满足则本次声明不生效
      if (!evalCondition(this.pack, this.state, present.showIf)) return;
      const mode = present.mode || 'set';
      const declared = (present.characters || []).filter(
        (c) => c && c.char && c.char !== 'player' && this.pack.characters.has(c.char)
      );
      if (mode === 'clear') {
        this.state.presentTemp = null;
        return;
      }
      if (mode === 'add') {
        const base =
          this.state.presentTemp && this.state.presentTemp.location === this.state.location
            ? this.state.presentTemp.characters.map((x) => ({ ...x }))
            : [];
        for (const entry of declared) {
          const i = base.findIndex((x) => x.char === entry.char);
          if (i >= 0) base[i] = { ...entry };
          else base.push({ ...entry });
        }
        this.state.presentTemp = { location: this.state.location, characters: base };
        return;
      }
      // set（默认）：同 char 后者覆盖（构建脚本会把数组内重复当错误，运行时兜底）
      const seen = new Map();
      for (const entry of declared) seen.set(entry.char, { ...entry });
      this.state.presentTemp = { location: this.state.location, characters: [...seen.values()] };
    }

    enterNode(nodeId) {
      let node = null;
      let hops = 0;
      const prevLocation = this.state.location;
      for (;;) {
        node = this.pack.nodes.get(nodeId);
        if (!node) {
          this.emit('blocked', `剧情无法继续：节点 "${nodeId}" 不存在。`);
          return;
        }
        this.state.currentNode = node.id;
        if (node.chapter != null) this.state.chapter = node.chapter;
        if (node.location != null) this.state.location = node.location;
        if (node.time != null) this.state.time = node.time;
        if (node.day != null) writeDay(this.state, node.day);
        if (!this.state.visited.includes(node.id)) this.state.visited.push(node.id);

        if (node.onEnter.length) this.apply(node.onEnter);

        let routed = false;
        for (const branch of node.branches) {
          if (!evalCondition(this.pack, this.state, branch.if)) continue;
          nodeId = branch.goto;
          routed = true;
          break;
        }
        if (routed) {
          if (++hops > MAX_BRANCH_HOPS) {
            this.emit('blocked', `剧情无法继续：节点 "${node.id}" 的自动分支循环超过 ${MAX_BRANCH_HOPS} 次。`);
            return;
          }
          continue;
        }
        break;
      }

      this.current = node;

      // ===== 在场人物生命周期钩子（规格 §2.2）=====
      // 换场景即清空临时班底（临时人物是"场景级"的，随场景切换而散）
      if (this.state.location !== prevLocation) this.state.presentTemp = null;
      // 处理最终停留节点的 present 声明
      this.applyPresent(node.present);
      // 通知 UI 重绘在场人物卡片条（不重放、不影响三卡互斥）
      this.emit('presentChanged');

      if (node.ending) {
        this.ended = true;
        this.emit('gameEnded', node.ending);
      }
      this.emit('nodeEntered', node);
    }
  }

  function isRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  /**
   * 存档校验 + 旧档安全迁移。
   * - formatVersion='1'（上一版 web 运行时）在结构可辨认时自动迁移：补 state.day、写回当前 formatVersion。
   * - 真正损坏 / 跨内容包 / 版本仍对不上 / 关键字段非法的档一律拒绝，不强制读取。
   * 迁移在原地修改 data，因此 validateSave 单测可直接断言迁移结果。
   */
  function validateSave(pack, data) {
    if (!isRecord(data)) return '存档内容为空或格式错误，无法读取';
    if (!isRecord(data.state)) return '存档缺少状态数据，无法读取';

    const gotFormat = data.formatVersion == null ? '' : String(data.formatVersion);
    if (!gotFormat) return `存档缺少格式版本，无法读取（当前支持 v${SUPPORTED_FORMAT_VERSION}）`;
    const legacy = gotFormat === '1';
    if (!legacy && gotFormat !== SUPPORTED_FORMAT_VERSION) {
      return `存档格式版本不兼容（存档 v${gotFormat}，当前运行时支持 v${SUPPORTED_FORMAT_VERSION}），无法读取`;
    }
    const packFormat = pack && pack.manifest && pack.manifest.formatVersion ? String(pack.manifest.formatVersion) : SUPPORTED_FORMAT_VERSION;
    if (packFormat !== SUPPORTED_FORMAT_VERSION) {
      return `内容包格式版本不兼容（内容包 v${packFormat}，运行时支持 v${SUPPORTED_FORMAT_VERSION}），无法读取`;
    }

    const gotPack = data.packVersion == null ? '' : String(data.packVersion);
    const expectedPack = pack && pack.version != null ? String(pack.version) : '';
    if (!gotPack || gotPack !== expectedPack) {
      return `存档内容包版本不匹配（存档 v${gotPack || '未知'}，当前 v${expectedPack || '未知'}），无法读取`;
    }
    if (data.packId && String(data.packId) !== String(pack.id)) {
      return `存档属于另一个内容包（${data.packId}），无法读取`;
    }

    const state = data.state;
    for (const key of ['vars', 'flags', 'skills', 'relations', 'items']) {
      if (!isRecord(state[key])) return `存档状态字段「${key}」损坏，无法读取`;
    }
    for (const key of ['visited', 'log']) {
      if (!Array.isArray(state[key])) return `存档状态字段「${key}」损坏，无法读取`;
    }
    if (typeof state.steps !== 'number' || !Number.isFinite(state.steps) || state.steps < 0) {
      return '存档步数数据损坏，无法读取';
    }
    if (typeof state.currentNode !== 'string' || !state.currentNode) return '存档没有当前节点，无法读取';
    if (!pack.nodes.has(state.currentNode)) return `存档停在已删除的节点 "${state.currentNode}"，无法读取`;

    // 旧档只在“结构可辨认”之后才动刀：无 day 时从 vars.day 补，缺失或非正数则回落到第 1 日。
    if (legacy && (!Object.prototype.hasOwnProperty.call(state, 'day') || state.day == null)) {
      const mirrored = Number(state.vars.day);
      writeDay(state, Number.isFinite(mirrored) && mirrored > 0 ? mirrored : 1);
    }
    if (!Object.prototype.hasOwnProperty.call(state, 'day')) return '存档缺少天数状态（state.day），无法读取';
    if (state.day !== null && (typeof state.day !== 'number' || !Number.isFinite(state.day) || state.day <= 0)) {
      return '存档天数数据损坏，无法读取';
    }
    if (legacy) data.formatVersion = SUPPORTED_FORMAT_VERSION;
    return null;
  }

  SG.formatValue = formatValue;
  SG.renderTemplate = renderTemplate;
  SG.buildPack = buildPack;
  SG.newState = newState;
  SG.writeDay = writeDay;
  SG.SUPPORTED_FORMAT_VERSION = SUPPORTED_FORMAT_VERSION;
  SG.evalCondition = evalCondition;
  SG.applyEffects = applyEffects;
  SG.levelFor = levelFor;
  SG.clampRelation = clampRelation;
  SG.playerNameOf = playerNameOf;
  SG.presentList = presentList;
  SG.giftsFor = giftsFor;
  SG.validateSave = validateSave;
  SG.StoryEngine = StoryEngine;
  SG.MAX_BRANCH_HOPS = MAX_BRANCH_HOPS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
