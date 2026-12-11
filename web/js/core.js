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
      // NPC / 身份系统静态表（V2.1）：全部可选，老内容包无这些字段时为空表。
      careers: mapById(raw.careers),
      legacies: mapById(raw.legacies),
      memoryTypes: mapById(raw.memoryTypes),
      // 呈现层词表（场景别名 / 音效 / 画面 / 招牌坐标）随内容包走，代码里只留兜底默认。
      presentation: raw.presentation || {},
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

  /* ---------------------------------------------------------------
   * 时辰（大地图时间尺度）
   * 一日十二时辰，编号 0–11。state.hour 是唯一权威，vars.hour 只做镜像。
   * 时辰溢出时天数 +1，并回传跨过的天数，交给过日结算使用。
   * ------------------------------------------------------------- */

  const HOUR_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const HOUR_PERIODS = ['夜半', '鸡鸣', '平旦', '日出', '食时', '隅中', '日中', '日昳', '晡时', '日入', '黄昏', '人定'];
  /** 宵禁时辰：进不了城、野外遭遇加倍。 */
  const CURFEW_HOURS = new Set([0, 1, 2, 10, 11]);

  function writeHour(state, raw) {
    const n = Math.trunc(Number(raw));
    if (!Number.isFinite(n) || n < 0) return false;
    const hour = ((n % 12) + 12) % 12;
    state.hour = hour;
    if (Object.prototype.hasOwnProperty.call(state.vars, 'hour')) state.vars.hour = hour;
    return true;
  }

  function hourName(hour) {
    const h = ((Math.trunc(Number(hour)) % 12) + 12) % 12;
    return `${HOUR_NAMES[h]}时`;
  }

  /** 界面上的一行时间：第 3 日 · 酉时。 */
  function timeLabel(state) {
    const day = state && state.day != null ? state.day : 1;
    const hour = state && state.hour != null ? state.hour : 0;
    return `第 ${day} 日 · ${hourName(hour)}`;
  }

  /**
   * 推进时辰。返回跨过的天数（0 表示没跨日），便于调用方做过日结算。
   * 不写 vars.day 以外的镜像；day 仍走 writeDay。
   */
  function advanceHours(state, hours) {
    const step = Math.trunc(Number(hours));
    if (!Number.isFinite(step) || step === 0) return 0;
    const cur = state.hour == null ? 0 : Number(state.hour) || 0;
    const curDay = state.day == null ? 1 : Number(state.day) || 1;
    const total = curDay * 12 + cur + step;
    let day = Math.floor(total / 12);
    let hour = total % 12;
    if (hour < 0) { hour += 12; day -= 1; }
    if (day < 1) day = 1;
    const crossed = Math.max(0, day - curDay);
    writeHour(state, hour);
    if (day !== curDay) writeDay(state, day);
    return crossed;
  }

  function isCurfew(state) {
    const hour = state && state.hour != null ? Number(state.hour) : 0;
    return CURFEW_HOURS.has(((hour % 12) + 12) % 12);
  }

  /* ---------------------------- 交通规则 ---------------------------- */

  /** 每时辰走多少里（缺省值；内容包 worldmap.speed 可覆盖）。 */
  const ROAD_SPEED = { road: 9, trail: 6.5, water: 11.5, plank: 4.5 };

  /**
   * 赶路要几个时辰 —— 规则归引擎，舆图只负责画。
   * @param {number} li      里程
   * @param {string} road    路种：road / trail / water / plank
   * @param {Object} [opts]  { speed: 覆盖表, horseBonus: 良马加成 %, forced: 急行军 }
   */
  function travelHours(li, road, opts) {
    const o = opts || {};
    const table = o.speed || ROAD_SPEED;
    const perHour = Number(table[road]) || Number(ROAD_SPEED[road]) || ROAD_SPEED.road;
    const miles = Math.max(0, Number(li) || 0);
    let hours = Math.max(1, Math.ceil(miles / perHour));
    const horse = Math.min(0.5, Math.max(0, Number(o.horseBonus) || 0));
    if (horse > 0) hours = Math.max(1, Math.round(hours * (1 - horse)));
    if (o.forced) hours = Math.max(1, Math.round(hours * 0.7));
    return hours;
  }

  /* ---------------------------------------------------------------
   * NPC / 身份系统状态（V2.1）
   *
   * 全部是可选字段：老内容包、老存档不含它们时行为完全不变。
   * 这里只放"运行时状态"，静态配置（职业、遗产、记忆类型）走内容包新表。
   *   tags          行为标签 { tagId: { day, note } }
   *   career        当前职业 id；'' 表示无职业（身份靠挣，开局无职业）
   *   careerTrail   职业变迁 [{ id, from, to, day }]
   *   transition    转职过渡期 null | { from, to, untilDay }
   *   disguise      伪装状态 null | { tag, untilDay, city }
   *   disguiseTaint 伪装败露记录 { cityId: count }，达阈值后该城永久拒绝潜入
   *   legacies      生效遗产 [{ id, from, to, weight, day }]，最多 2 条
   *   legacyRetired 已淘汰遗产 [{ id, from, to, weight, day, retiredDay }]
   *   npcMemory     NPC 记忆 { charId: [{ type, weight, day, expireDay, text }] }
   * ------------------------------------------------------------- */
  const NPC_LEGACY_LIMIT = 2;
  const DISGUISE_TAINT_LIMIT = 2;

  function emptyNpcState() {
    return {
      tags: {},
      career: '',
      careerTrail: [],
      transition: null,
      disguise: null,
      disguiseTaint: {},
      legacies: [],
      legacyRetired: [],
      npcMemory: {},
    };
  }

  /** 就地补齐 NPC 状态字段：新局与旧档迁移共用，缺什么补什么，不动已有值。 */
  function ensureNpcState(state) {
    const defs = emptyNpcState();
    for (const key of Object.keys(defs)) {
      if (!Object.prototype.hasOwnProperty.call(state, key) || state[key] == null) {
        state[key] = defs[key];
      }
    }
    return state;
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
      hour: null,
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
    Object.assign(state, emptyNpcState());
    writeDay(state, vars.day);
    writeHour(state, vars.hour != null ? vars.hour : 4);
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

    /* ---- NPC / 身份系统条件（V2.1）---- */
    // 当前职业等于某 id。'' 表示无职业。eq/ne 之外的比较键也支持（按字符串）。
    if (Object.prototype.hasOwnProperty.call(cond, 'career')) {
      const actual = state.career || '';
      const op = compareOpOf(cond);
      if (op == null) return actual === String(cond.career);
      return compareValues(actual, op, cond[op]);
    }
    // 拥有行为标签：{"tag":"chenhuo_dajie"}
    if (Object.prototype.hasOwnProperty.call(cond, 'tag')) {
      return Object.prototype.hasOwnProperty.call(state.tags || {}, cond.tag);
    }
    // 拥有某条生效遗产：{"legacy":"xingjun_buzhen"}
    if (Object.prototype.hasOwnProperty.call(cond, 'legacy')) {
      return (state.legacies || []).some((l) => l.id === cond.legacy);
    }
    // 处于转职过渡期：{"transition":true} / {"transition":false}
    if (Object.prototype.hasOwnProperty.call(cond, 'transition')) {
      const inTransition = !!state.transition;
      return inTransition === (cond.transition !== false);
    }
    // 当前伪装标签：{"disguise":"shangdui_wei"}；{"disguise":true} 判有无
    if (Object.prototype.hasOwnProperty.call(cond, 'disguise')) {
      const d = state.disguise;
      if (cond.disguise === true) return !!d;
      if (cond.disguise === false) return !d;
      return !!d && d.tag === cond.disguise;
    }
    // NPC 记忆：{"memory":{"char":"liubei","type":"jiu_en"}} 或 {"memory":{"char":"liubei"}}
    if (Object.prototype.hasOwnProperty.call(cond, 'memory')) {
      const m = cond.memory || {};
      const list = (state.npcMemory || {})[m.char] || [];
      if (m.type) return list.some((e) => e.type === m.type);
      return list.length > 0;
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

  /** 遗产名（优先内容表，缺失时回退 id）。 */
  function legacyName(pack, id) {
    const def = pack.legacies && pack.legacies.get(id);
    return def ? def.name : id;
  }

  /**
   * 挂载一条遗产，满 NPC_LEGACY_LIMIT 条时自动淘汰一条【旧】遗产。
   * 返回 { added, retired }；added=true 表示确实新增（同 id 已存在则不重复加）。
   * 口径（V2.1 §3.2）：新遗产必定保留；剔除的是旧遗产里权重最低者，
   * 权重相同则先入先出（最早 day 者退）。这样"新转职所得"不会被立刻淘汰。
   */
  function attachLegacy(pack, state, entry, day) {
    const list = state.legacies || (state.legacies = []);
    if (list.some((l) => l.id === entry.id)) return { added: false, retired: null };
    const rec = {
      id: entry.id,
      from: entry.from || '',
      to: entry.to || '',
      weight: Number(entry.weight) || 0,
      day,
    };
    list.push(rec);
    let retired = null;
    if (list.length > NPC_LEGACY_LIMIT) {
      // 只在"除刚加入的 rec 之外"的旧遗产里找最弱者，保证新遗产在位。
      const oldOnes = list.filter((l) => l !== rec);
      let weakest = oldOnes[0];
      for (const a of oldOnes) {
        if (a.weight < weakest.weight || (a.weight === weakest.weight && a.day < weakest.day)) weakest = a;
      }
      const idx = list.indexOf(weakest);
      if (idx >= 0) list.splice(idx, 1);
      weakest.retiredDay = day;
      (state.legacyRetired || (state.legacyRetired = [])).push(weakest);
      retired = weakest;
    }
    return { added: true, retired };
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
            // display 只管「人物面板要不要列这一项」，不管「日期变了要不要告诉玩家」。
            notice(`${def.name}：${formatValue(state.day)}`, false);
            break;
          }
          const value = def.kind === 'number' ? (typeof fx.value === 'number' ? fx.value : Number(fx.value) || 0) : formatValue(fx.value);
          // hour 与 day 同理：state.hour 才是权威，vars.hour 只是镜像。
          if (fx.name === 'hour') {
            if (!writeHour(state, value)) break;
            changed = true;
            notice(`${def.name}：${hourName(state.hour)}`, false);
            break;
          }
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
            // 见上：日期推进始终给一条提示，与面板是否列出 天数 无关。
            notice(`${def.name} ${delta >= 0 ? '+' : '−'}${formatValue(Math.abs(delta))}`, false);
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

        /* ---- NPC / 身份系统效果（V2.1）---- */
        // 行为标签：加一次记一次获得日；重复加不覆盖原日期（保留最早"沾染"时点）。
        case 'addTag': {
          if (!fx.tag) break;
          const tags = state.tags || (state.tags = {});
          const day = state.day != null ? state.day : 1;
          if (!Object.prototype.hasOwnProperty.call(tags, fx.tag)) {
            tags[fx.tag] = { day, note: fx.note || '' };
          }
          changed = true;
          notice(`获得标签：${fx.label || fx.tag}`, false);
          break;
        }
        case 'removeTag': {
          const tags = state.tags || (state.tags = {});
          if (!Object.prototype.hasOwnProperty.call(tags, fx.tag)) break;
          delete tags[fx.tag];
          changed = true;
          notice(`失去标签：${fx.label || fx.tag}`, false);
          break;
        }
        // 设置当前职业；from/to 只写变迁轨迹，不在这里触发遗产（遗产由 addLegacy 显式挂载）。
        case 'setCareer': {
          const to = fx.career == null ? '' : String(fx.career);
          const from = state.career || '';
          if (from === to) break;
          state.career = to;
          (state.careerTrail || (state.careerTrail = [])).push({
            id: to, from, to,
            day: state.day != null ? state.day : 1,
          });
          changed = true;
          const def = pack.careers && pack.careers.get(to);
          notice(`身份：${def ? def.name : (to || '无')}`, true);
          break;
        }
        // 转职过渡期：开始（from/to/days）或结束。
        case 'startTransition': {
          const day = state.day != null ? state.day : 1;
          const days = Math.max(1, Number(fx.days) || 3);
          state.transition = {
            from: fx.from || state.career || '',
            to: fx.to || '',
            untilDay: day + days - 1,
          };
          changed = true;
          notice(`转职过渡：${days} 日`, false);
          break;
        }
        case 'endTransition': {
          if (!state.transition) break;
          state.transition = null;
          changed = true;
          notice('过渡期结束', false);
          break;
        }
        // 伪装：开始（tag/days/city）或清除。
        case 'startDisguise': {
          if (!fx.tag) break;
          const day = state.day != null ? state.day : 1;
          const days = Math.max(1, Number(fx.days) || 1);
          state.disguise = {
            tag: fx.tag,
            untilDay: day + days - 1,
            city: fx.city || (state.mapState && state.mapState.node) || '',
          };
          changed = true;
          notice(`伪装：${fx.label || fx.tag}（${days} 日）`, false);
          break;
        }
        case 'endDisguise': {
          if (!state.disguise) break;
          state.disguise = null;
          changed = true;
          break;
        }
        // 伪装败露：给该城记一次污点，清除当前伪装。达阈值后该城永久拒绝潜入。
        case 'taintDisguise': {
          const city = fx.city || (state.disguise && state.disguise.city) || '';
          const taint = state.disguiseTaint || (state.disguiseTaint = {});
          if (city) taint[city] = (taint[city] || 0) + 1;
          state.disguise = null;
          changed = true;
          const blocked = !!city && taint[city] >= DISGUISE_TAINT_LIMIT;
          notice(blocked ? '身份败露：此城从此拒绝潜入' : '身份败露', true);
          break;
        }
        // 遗产：挂载一条（带 from/to/weight），满 2 条自动淘汰最弱者。
        case 'addLegacy': {
          if (!fx.id) break;
          const day = state.day != null ? state.day : 1;
          const res = attachLegacy(pack, state, fx, day);
          if (!res.added) break;
          changed = true;
          notice(`遗产：${legacyName(pack, fx.id)}`, true);
          if (res.retired) {
            notice(`遗产淘汰：${legacyName(pack, res.retired.id)}（权重较低）`, false);
            log('note', `遗产淘汰：${legacyName(pack, res.retired.id)}`);
          }
          break;
        }
        // NPC 记忆：给某 NPC 追加一条记忆，按内容包 memoryTypes 的规则定权重与过期。
        case 'addMemory': {
          if (!fx.char || !fx.type) break;
          const mem = state.npcMemory || (state.npcMemory = {});
          const list = mem[fx.char] || (mem[fx.char] = []);
          const day = state.day != null ? state.day : 1;
          const rule = pack.memoryTypes && pack.memoryTypes.get(fx.type);
          const weight = fx.weight || (rule && rule.weight) || 'low';
          const ttl = fx.expireDays != null ? Number(fx.expireDays)
            : rule && rule.expireDays != null ? Number(rule.expireDays)
              : (weight === 'high' ? 0 : 30); // 高权重永久，其余 30 日淡化
          list.push({
            type: fx.type,
            weight,
            day,
            expireDay: ttl > 0 ? day + ttl - 1 : 0, // 0 = 永久
            text: fx.text || (rule && rule.text) || '',
          });
          changed = true;
          break;
        }
        // 记忆时效结算：按当前日淡化中低权重、已过期的记忆；高权重与恩情永久。
        case 'decayMemory': {
          const day = state.day != null ? state.day : 1;
          let removed = 0;
          for (const charId of Object.keys(state.npcMemory || {})) {
            const kept = (state.npcMemory[charId] || []).filter((e) => {
              if (e.weight === 'high') return true;
              if (!e.expireDay) return true;
              if (day > e.expireDay) { removed++; return false; }
              return true;
            });
            state.npcMemory[charId] = kept;
          }
          if (removed) changed = true;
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

  /**
   * 在给定 state（草稿）上解析整条跳转链：
   * 写节点元信息 → 跑 onEnter → 跟自动分支（带循环上限）→ 处理在场人物。
   * 只改传进来的 state，不发行、不存档；失败时由调用方整份丢弃。
   */
  function resolveRoute(pack, state, startId, mode) {
    const visiting = mode === 'visit';
    const notices = [];
    const logs = [];
    const prevLocation = state.location;
    let changed = false;
    let node = null;
    let hops = 0;

    for (;;) {
      node = pack.nodes.get(startId);
      if (!node) return { ok: false, error: `剧情无法继续：节点 "${startId}" 不存在。` };

      if (!visiting) {
        state.currentNode = node.id;
        if (node.chapter != null) state.chapter = node.chapter;
        if (node.location != null) state.location = node.location;
        if (node.time != null) state.time = node.time;
        if (node.day != null) writeDay(state, node.day);
        if (node.hour != null) writeHour(state, node.hour);
        if (!state.visited.includes(node.id)) state.visited.push(node.id);
      }

      if (node.onEnter.length) {
        const applied = applyEffects(pack, state, node.onEnter);
        notices.push(...applied.notices);
        logs.push(...applied.logs);
        changed = changed || applied.changed;
      }

      let routed = false;
      for (const branch of node.branches) {
        if (!evalCondition(pack, state, branch.if)) continue;
        startId = branch.goto;
        routed = true;
        break;
      }
      if (routed) {
        if (++hops > MAX_BRANCH_HOPS) {
          return { ok: false, error: `剧情无法继续：节点 "${node.id}" 的自动分支循环超过 ${MAX_BRANCH_HOPS} 次。` };
        }
        continue;
      }
      break;
    }

    // 在场人物生命周期（规格 §2.2）：拜访态不处理 present。
    let presentChanged = false;
    if (!visiting) {
      if (state.location !== prevLocation) {
        state.presentTemp = null;
        presentChanged = true;
      }
      if (applyPresentTo(pack, state, node.present)) presentChanged = true;
    }
    return { ok: true, node, notices, logs, changed, prevLocation, presentChanged };
  }

  /** 处理节点的 present 声明（规格 §2.2），返回是否有变化。 */
  function applyPresentTo(pack, state, present) {
    if (!present || typeof present !== 'object') return false;
    if (!evalCondition(pack, state, present.showIf)) return false;
    const mode = present.mode || 'set';
    const declared = (present.characters || []).filter((c) => c && c.char && c.char !== 'player' && pack.characters.has(c.char));
    if (mode === 'clear') {
      state.presentTemp = null;
      return true;
    }
    if (mode === 'add') {
      const base = state.presentTemp && state.presentTemp.location === state.location
        ? state.presentTemp.characters.map((x) => ({ ...x }))
        : [];
      for (const entry of declared) {
        const i = base.findIndex((x) => x.char === entry.char);
        if (i >= 0) base[i] = { ...entry };
        else base.push({ ...entry });
      }
      state.presentTemp = { location: state.location, characters: base };
      return true;
    }
    // set（默认）：同 char 后者覆盖（构建脚本会把数组内重复当错误，运行时兜底）
    const seen = new Map();
    for (const entry of declared) seen.set(entry.char, { ...entry });
    state.presentTemp = { location: state.location, characters: [...seen.values()] };
    return true;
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

    /** 深拷贝当前状态：事务在副本上跑，失败一点痕迹都不留。 */
    _draft() {
      return JSON.parse(JSON.stringify(this.state));
    }

    /** 一次提交：把草稿写回 this.state（保持对象引用，界面与存档共享同一份）。 */
    _commit(draft) {
      const s = this.state;
      for (const key of Object.keys(s)) if (!(key in draft)) delete s[key];
      Object.assign(s, draft);
    }

    /** 提交前最后一道校验：宁可拒绝，也不把半成品写进存档。 */
    _validate(draft) {
      if (!this.pack.nodes.has(draft.currentNode)) return `剧情无法继续：节点 "${draft.currentNode}" 不存在。`;
      if (!Number.isFinite(draft.steps) || draft.steps < 0) return '剧情无法继续：步数状态异常。';
      if (draft.day != null && (!Number.isFinite(draft.day) || draft.day <= 0)) return '剧情无法继续：天数状态异常。';
      return null;
    }

    /**
     * 统一状态提交。挑战结算、普通跳转、旅行抵达都走这一条：
     *   1) 在草稿上应用效果（选项效果 / 奖励 / 步数）；
     *   2) 在草稿上解析完整跳转链（含自动分支，带循环上限）；
     *   3) 校验草稿——任何一步失败，原状态一动不动，返回 {ok:false}；
     *   4) 成功后一次性写回，再发事件（界面刷新与存档都跟在事件后面）。
     */
    transact(nodeId, opts) {
      opts = opts || {};
      const draft = this._draft();
      const notices = [];
      const logs = [];
      const prevLocation = draft.location;
      const prevSteps = draft.steps;

      if (typeof opts.onDraft === 'function') {
        const applied = opts.onDraft(draft);
        if (applied) {
          if (applied.notices) notices.push(...applied.notices);
          if (applied.logs) logs.push(...applied.logs);
          if (applied.error) return { ok: false, error: applied.error };
        }
      }

      const resolved = resolveRoute(this.pack, draft, nodeId, opts.mode || 'main');
      if (!resolved.ok) return { ok: false, error: resolved.error };
      notices.push(...resolved.notices);
      logs.push(...resolved.logs);

      const invalid = this._validate(draft);
      if (invalid) return { ok: false, error: invalid };

      this._commit(draft);
      if (opts.logEntry) this.addLog(opts.logEntry.kind, opts.logEntry.text);
      for (const n of notices) this.emit('notice', n);
      for (const l of logs) this.addLog(l.kind, l.text);
      if (draft.steps !== prevSteps || notices.length || logs.length || resolved.changed) this.emit('stateChanged');
      if (resolved.presentChanged || draft.location !== prevLocation) this.emit('presentChanged');
      return { ok: true, node: resolved.node, prevLocation, notices, logs };
    }

    /** 提交成功后收尾：定游标、发到达事件。 */
    _afterEnter(node) {
      if (this.visiting) {
        this.visitNode = node;
        this.emit('visitNodeEntered', node);
        if (node.visitEnd) this.emit('visitReachedEnd', node);
        return;
      }
      this.current = node;
      this.ended = !!node.ending;
      if (node.ending) this.emit('gameEnded', node.ending);
      this.emit('nodeEntered', node);
    }

    /** 选择选项；不可见、不可用或跳转失败都返回 false，且不改状态。 */
    choose(choice) {
      const active = this.activeNode;
      if (!active || (!this.visiting && this.ended)) return false;
      if (!active.choices.includes(choice)) return false;
      if (!this.isVisible(choice) || !this.isEnabled(choice)) return false;
      const where = active.chapter ? `【${active.chapter}】` : '';
      const res = this.transact(choice.goto, {
        mode: this.visiting ? 'visit' : 'main',
        logEntry: { kind: 'choice', text: `${where}${this.render(choice.text)}` },
        onDraft: (draft) => {
          draft.steps++;
          return applyEffects(this.pack, draft, choice.effects || []);
        },
      });
      if (!res.ok) {
        this.emit('blocked', res.error);
        return false;
      }
      this._afterEnter(res.node);
      return true;
    }

    /** 点击“继续”。 */
    continue() {
      const active = this.activeNode;
      if (!active || (!this.visiting && this.ended) || !active.next) return false;
      const res = this.transact(active.next, {
        mode: this.visiting ? 'visit' : 'main',
        onDraft: (draft) => {
          draft.steps++;
        },
      });
      if (!res.ok) {
        this.emit('blocked', res.error);
        return false;
      }
      this._afterEnter(res.node);
      return true;
    }

    /**
     * 回答挑战题：只判定结果并登记待提交事务，绝不施加任何状态变更。
     * deferGoto 为 true 时由界面先展示结果文字，点“继续”再 commitChallenge(token)。
     * persist 为 true 时把“已答未结算”写进状态，存档后可继续结算（不能重答）。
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
      if (options && options.persist) {
        // 只登记“这一题已经答过了”，不含任何奖励；结算仍由 commitChallenge 一次性完成。
        this.state.pendingChallenge = {
          nodeId: this.activeNode.id,
          index,
          correct,
          visiting: !!this.visiting,
          answeredAt: Date.now(),
        };
      }
      if (!(options && options.deferGoto)) this.commitChallenge(token);
      return result;
    }

    /**
     * 原子提交挑战结果：一次性发奖、记日志、跳转；同一 token 只允许提交一次。
     * 失败返回 false 且状态不变（事务保留，可重试），绝不重复发奖。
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
      const res = this.transact(txn.outcome.goto, {
        mode: txn.visiting ? 'visit' : 'main',
        logEntry: { kind: 'choice', text: txn.logText },
        onDraft: (draft) => {
          draft.steps++;
          delete draft.pendingChallenge; // 结算完成即清掉“已答未结算”标记
          const merged = { notices: [], logs: [], changed: false };
          const collect = (r) => {
            merged.notices.push(...r.notices);
            merged.logs.push(...r.logs);
            merged.changed = merged.changed || r.changed;
          };
          if (txn.correct && txn.skill && this.pack.skills.has(txn.skill)) {
            collect(applyEffects(this.pack, draft, [{ op: 'addSkillExp', skill: txn.skill, amount: 1 }]));
          }
          collect(applyEffects(this.pack, draft, txn.outcome.effects || []));
          return merged;
        },
      });
      if (!res.ok) {
        // 跳转解析失败：状态没动，事务退回，玩家可以再试一次。
        this._pendingChallenge = txn;
        this.emit('blocked', res.error);
        return false;
      }
      this.emit('challengeCommitted', { token, correct: txn.correct, outcome: txn.outcome });
      this._afterEnter(res.node);
      return true;
    }

    /** 供界面在展示挑战结果后跳转。 */
    goTo(nodeId) {
      const res = this.transact(nodeId, { mode: this.visiting ? 'visit' : 'main' });
      if (!res.ok) {
        this.emit('blocked', res.error);
        return false;
      }
      this._afterEnter(res.node);
      return true;
    }

    /**
     * 旅行抵达：位置与时间一次写清。日期只有 state.day 一个来源（advanceHours 负责），
     * 舆图不再自己算一套“游戏第几天”。
     */
    arrive(input) {
      const opts = input || {};
      const draft = this._draft();
      delete draft.pendingChallenge;
      if (opts.mapNode) {
        draft.mapState = draft.mapState && typeof draft.mapState === 'object' ? draft.mapState : {};
        draft.mapState.node = String(opts.mapNode);
      }
      const hours = Number(opts.hours) || 0;
      const crossed = hours ? advanceHours(draft, hours) : 0;
      const invalid = this._validate(draft);
      if (invalid) return { ok: false, error: invalid };
      this._commit(draft);
      this.emit('stateChanged');
      this.emit('timeChanged', { day: draft.day, hour: draft.hour, crossed });
      return { ok: true, day: draft.day, hour: draft.hour, crossed, mapNode: opts.mapNode || null };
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
      const res = this.transact(nodeId, { mode: 'visit' });
      if (!res.ok) {
        this.emit('blocked', res.error);
        this.endVisit();
        return;
      }
      this.visitNode = res.node;
      this.emit('visitNodeEntered', res.node);
      // visitEnd 是终点叶子：数据正确时不会有 next/choices，这里仅做兜底提示。
      if (res.node.visitEnd) this.emit('visitReachedEnd', res.node);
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

    /**
     * 读档后恢复到指定节点，不重放 onEnter；旧的待提交挑战一律作废。
     * 但存档里若带着“已答未结算”，这里会重建一份新 token 的待提交事务：
     * 界面于是只给“继续结算”，重答这条路走不通，奖励也只会发一次。
     */
    restoreTo(nodeId) {
      const node = this.pack.nodes.get(nodeId);
      if (!node) return false;
      this._pendingChallenge = null;
      this.current = node;
      // 状态里的 currentNode 必须跟画面一致，否则读档 / ?shot= 深链之后
      // 再存档会把「上一个节点」写进去，读回来就停在错误位置。
      this.state.currentNode = node.id;
      this.ended = !!node.ending;

      const pending = this.state.pendingChallenge;
      if (pending && typeof pending === 'object' && pending.nodeId === node.id && node.challenge) {
        const correct = !!pending.correct;
        const outcome = correct ? node.challenge.success : node.challenge.failure;
        if (outcome && outcome.goto && this.pack.nodes.has(outcome.goto)) {
          const chosen = Number.isInteger(pending.index) ? node.challenge.options[pending.index] : null;
          this._pendingChallenge = {
            token: `challenge-${++this._challengeTokenSeq}`,
            nodeId: node.id,
            visiting: false,
            correct,
            outcome,
            skill: node.challenge.skill,
            logText: `${node.challenge.title || '挑战'}${correct ? '（答对）' : '（答错）'}${chosen ? `：${chosen}` : ''}`,
            restored: true,
          };
          this.emit('challengeRestored', this._pendingChallenge);
        }
      }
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
      if (applyPresentTo(this.pack, this.state, present)) this.emit('presentChanged');
    }

    enterNode(nodeId) {
      const res = this.transact(nodeId, { mode: 'main' });
      if (!res.ok) {
        // 跳转失败：状态原样保留，界面上只提示，不发奖、不推进。
        this.emit('blocked', res.error);
        return false;
      }
      this._afterEnter(res.node);
      return true;
    }

    /** 待提交的挑战事务（读档恢复的也算）；界面据此渲染“继续结算”。 */
    get pendingChallenge() {
      return this._pendingChallenge;
    }
  }

  function isRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  function isScalar(value) {
    return value == null || typeof value === 'string' || typeof value === 'boolean' || isFiniteNumber(value);
  }

  /**
   * 内容包给出的迁移规则：manifest.saveMigrations["<旧内容版本>"] = {
   *   renameNodes: { 旧节点 id: 新节点 id },
   *   dropVars: [已废弃变量 id],
   *   note: '给玩家看的说明',
   * }。
   * 没有对应规则的老版本不猜，直接拒绝。
   */
  function migrationRuleFor(pack, fromVersion) {
    const table = pack && pack.manifest && pack.manifest.saveMigrations;
    if (!table || !fromVersion) return null;
    if (!Object.prototype.hasOwnProperty.call(table, String(fromVersion))) return null;
    const rule = table[String(fromVersion)];
    return isRecord(rule) ? rule : null;
  }

  /** 嵌套字段逐个校验：坏一处就整档拒绝，别把半坏的状态读进运行时。 */
  function validateNestedState(state) {
    for (const key of ['vars', 'flags']) {
      for (const [name, value] of Object.entries(state[key])) {
        if (!isScalar(value)) return `存档状态字段「${key}.${name}」损坏，无法读取`;
      }
    }
    for (const [id, st] of Object.entries(state.skills)) {
      if (!isRecord(st) || !isFiniteNumber(st.exp) || st.exp < 0) return `存档技能「${id}」的数据损坏，无法读取`;
    }
    for (const [id, rel] of Object.entries(state.relations)) {
      if (!isRecord(rel) || !isFiniteNumber(rel.familiarity) || !isFiniteNumber(rel.friendliness)) {
        return `存档关系「${id}」的数据损坏，无法读取`;
      }
    }
    for (const [id, count] of Object.entries(state.items)) {
      if (!isFiniteNumber(count) || count < 0) return `存档物品「${id}」的数量损坏，无法读取`;
    }
    for (const id of state.visited) {
      if (typeof id !== 'string') return '存档足迹（visited）里有非字符串节点 id，损坏';
    }
    for (const entry of state.log) {
      if (!isRecord(entry) || typeof entry.kind !== 'string' || typeof entry.text !== 'string') {
        return '存档日志（log）有条目损坏，无法读取';
      }
    }
    if (state.presentTemp != null) {
      const temp = state.presentTemp;
      if (!isRecord(temp) || !Array.isArray(temp.characters)) return '存档在场人物（presentTemp）损坏，无法读取';
      if (temp.location != null && typeof temp.location !== 'string') return '存档在场人物地点损坏，无法读取';
      for (const entry of temp.characters) {
        if (!isRecord(entry) || typeof entry.char !== 'string') return '存档在场人物条目损坏，无法读取';
      }
    }
    if (state.mapState != null) {
      const m = state.mapState;
      if (!isRecord(m)) return '存档大地图状态（mapState）损坏，无法读取';
      for (const key of ['caravans', 'buffs', 'digged', 'wins']) {
        if (m[key] != null && !Array.isArray(m[key])) return `存档大地图字段「${key}」损坏，无法读取`;
      }
      if (m.node != null && typeof m.node !== 'string') return '存档大地图所在地损坏，无法读取';
    }
    // NPC / 身份系统字段（V2.1）：只校验存在的，缺失由 ensureNpcState 补齐。
    if (state.tags != null && !isRecord(state.tags)) return '存档行为标签（tags）损坏，无法读取';
    if (state.career != null && typeof state.career !== 'string') return '存档职业（career）损坏，无法读取';
    for (const key of ['careerTrail', 'legacies', 'legacyRetired']) {
      if (state[key] != null && !Array.isArray(state[key])) return `存档 NPC 字段「${key}」损坏，无法读取`;
    }
    if (state.transition != null && (!isRecord(state.transition) || typeof state.transition.untilDay !== 'number')) {
      return '存档转职过渡期（transition）损坏，无法读取';
    }
    if (state.disguise != null && (!isRecord(state.disguise) || typeof state.disguise.tag !== 'string')) {
      return '存档伪装状态（disguise）损坏，无法读取';
    }
    if (state.disguiseTaint != null && !isRecord(state.disguiseTaint)) return '存档伪装败露记录（disguiseTaint）损坏，无法读取';
    if (state.npcMemory != null && !isRecord(state.npcMemory)) return '存档 NPC 记忆（npcMemory）损坏，无法读取';
    if (state.npcMemory != null) {
      for (const entries of Object.values(state.npcMemory)) {
        if (!Array.isArray(entries)) return '存档 NPC 记忆条目损坏，无法读取';
        for (const e of entries) {
          if (!isRecord(e) || typeof e.type !== 'string' || !isFiniteNumber(e.day)) {
            return '存档 NPC 记忆条目损坏，无法读取';
          }
        }
      }
    }
    return null;
  }

  /**
   * 存档校验 + 旧档安全迁移。
   *
   * 两条版本轴分开判：
   *  - formatVersion：信封结构。当前只支持 v0.1；上一版 web 的 '1' 可升上来。
   *  - packId / packVersion：内容包身份与内容版本。同包老版本必须有显式迁移规则
   *    （manifest.saveMigrations），否则拒绝——不猜、不硬读。
   * 跨包、结构损坏、无法迁移一律拒绝。
   *
   * 迁移只在“结构全部通过”之后才动数据；调用方（SaveStore）传入的是副本，
   * 所以失败时盘上的原档与当前自动档都不会被碰。
   */
  function validateSave(pack, data) {
    if (!isRecord(data)) return '存档内容为空或格式错误，无法读取';
    if (!isRecord(data.state)) return '存档缺少状态数据，无法读取';

    const gotFormat = data.formatVersion == null ? '' : String(data.formatVersion);
    if (!gotFormat) return `存档缺少格式版本，无法读取（当前支持 v${SUPPORTED_FORMAT_VERSION}）`;
    const legacyFormat = gotFormat === '1';
    if (!legacyFormat && gotFormat !== SUPPORTED_FORMAT_VERSION) {
      return `存档格式版本不兼容（存档 v${gotFormat}，当前运行时支持 v${SUPPORTED_FORMAT_VERSION}），无法读取`;
    }
    const packFormat = pack && pack.manifest && pack.manifest.formatVersion ? String(pack.manifest.formatVersion) : SUPPORTED_FORMAT_VERSION;
    if (packFormat !== SUPPORTED_FORMAT_VERSION) {
      return `内容包格式版本不兼容（内容包 v${packFormat}，运行时支持 v${SUPPORTED_FORMAT_VERSION}），无法读取`;
    }

    if (data.packId && pack && String(data.packId) !== String(pack.id)) {
      return `存档属于另一个内容包（${data.packId}），无法读取`;
    }

    const gotPack = data.packVersion == null ? '' : String(data.packVersion);
    const expectedPack = pack && pack.version != null ? String(pack.version) : '';
    let migration = null;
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

    const nestedError = validateNestedState(state);
    if (nestedError) return nestedError;

    if (!Object.prototype.hasOwnProperty.call(state, 'day')) {
      // 旧格式没有 state.day：结构已通过，可以从镜像补一次；补不出来就回落到第 1 日。
      if (!legacyFormat) return '存档缺少天数状态（state.day），无法读取';
      const mirrored = Number(state.vars.day);
      writeDay(state, Number.isFinite(mirrored) && mirrored > 0 ? mirrored : 1);
    }
    if (state.day !== null && (typeof state.day !== 'number' || !Number.isFinite(state.day) || state.day <= 0)) {
      return '存档天数数据损坏，无法读取';
    }

    // 内容版本放在结构之后判：一份坏档先报“哪里坏了”，再谈版本，别拿版本盖住真正的问题。
    if (!gotPack) {
      return `存档缺少内容包版本，无法判断是否可迁移（当前内容包 v${expectedPack || '未知'}）`;
    }
    if (gotPack !== expectedPack) {
      const rule = migrationRuleFor(pack, gotPack);
      if (!rule) {
        return `存档内容包版本不兼容（存档 v${gotPack}，当前 v${expectedPack || '未知'}），且没有可选用的迁移规则，无法读取`;
      }
      migration = rule;
    }

    /* ---- 到这里结构才算过关：下面开始按规则迁移（只动副本） ---- */
    let migratedFrom = null;

    if (migration) {
      const renames = isRecord(migration.renameNodes) ? migration.renameNodes : {};
      const rename = (id) => (typeof renames[id] === 'string' ? renames[id] : id);
      state.currentNode = rename(state.currentNode);
      state.visited = state.visited.map(rename);
      if (Array.isArray(migration.dropVars)) {
        for (const name of migration.dropVars) delete state.vars[name];
      }
      migratedFrom = gotPack;
    }
    if (legacyFormat) migratedFrom = migratedFrom || gotFormat;

    // NPC / 身份系统字段：老档缺这些字段是正常情况（新增可选字段），
    // 结构已全部校验通过后就地补齐空结构，行为与补齐前完全一致。
    ensureNpcState(state);

    // 迁移完才检查落点：改名映射之后仍然找不到，说明这份档真的读不了。
    if (!pack.nodes.has(state.currentNode)) {
      return `存档停在已删除的节点 "${state.currentNode}"，无法读取`;
    }

    if (legacyFormat) data.formatVersion = SUPPORTED_FORMAT_VERSION;
    if (migratedFrom) data.__migrated = { from: migratedFrom, to: expectedPack || SUPPORTED_FORMAT_VERSION };
    return null;
  }

  SG.formatValue = formatValue;
  SG.renderTemplate = renderTemplate;
  SG.buildPack = buildPack;
  SG.newState = newState;
  SG.writeDay = writeDay;
  SG.writeHour = writeHour;
  SG.advanceHours = advanceHours;
  SG.hourName = hourName;
  SG.timeLabel = timeLabel;
  SG.isCurfew = isCurfew;
  SG.travelHours = travelHours;
  SG.ROAD_SPEED = ROAD_SPEED;
  SG.HOUR_NAMES = HOUR_NAMES;
  SG.HOUR_PERIODS = HOUR_PERIODS;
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
  // NPC / 身份系统（V2.1）
  SG.ensureNpcState = ensureNpcState;
  SG.emptyNpcState = emptyNpcState;
  SG.attachLegacy = attachLegacy;
  SG.NPC_LEGACY_LIMIT = NPC_LEGACY_LIMIT;
  SG.DISGUISE_TAINT_LIMIT = DISGUISE_TAINT_LIMIT;
})(typeof globalThis !== 'undefined' ? globalThis : this);
