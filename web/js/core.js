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
        // 世界状态字段（V1）：准入条件、固定在场角色、被拦下时的兜底出口、剧情阶段。
        requires: n.requires ?? null,
        cast: Array.isArray(n.cast) ? n.cast.slice() : [],
        fallback: n.fallback ?? null,
        stage: n.stage ?? null,
        entry: !!n.entry,
        at: n.at ?? null,
        // 街景招牌布局 id：只是呈现开关，不参与剧情判定
        entrances: n.entrances ?? null,
        sourceFile: n.__source || '',
      };
      // 选项上的准入口径也在这里归一，界面只读整理后的结构。
      node.choices = (n.choices || []).map((c) => ({
        ...c,
        requires: c.requires ?? null,
        cast: Array.isArray(c.cast) ? c.cast.slice() : [],
        lockedHint: c.lockedHint || c.disabledHint || '',
        effects: c.effects || [],
      }));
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
      skillCards: mapById(raw.skillCards),
      memoryTypes: mapById(raw.memoryTypes),
      // 通用人物关系动作表（可选）：非剧情对话的人物菜单读它。
      npcActions: raw.npcActions || null,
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

  /**
   * 节点声明的 day 是“至少第几日”，不是“把日历拨回去”。
   * 休息过、走远之后再撞见旧章节的节点，不能把时间倒流。
   */
  function writeDayForward(state, raw) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return false;
    if (state.day != null && n <= Number(state.day)) return false;
    return writeDay(state, n);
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

  /**
   * 内容里写的“时辰名”（节点 time / setVar time）↔ 时辰编号的锚点。
   * 剧情与大地图共用同一个钟：写时辰名只是换个说法写 state.hour，
   * state.time 由 writeHour 派生回标签，两边不会各走一套时间。
   */
  const TIME_LABEL_HOURS = { 夜里: 11, 清晨: 3, 上午: 5, 近午: 6, 午后: 7, 傍晚: 9 };

  /** 时辰编号 → 界面上的时段标签（与 TIME_LABEL_HOURS 可往返）。 */
  function timeOfHour(hour) {
    const h = ((Math.trunc(Number(hour)) % 12) + 12) % 12;
    if (h <= 2) return '夜里';
    if (h <= 4) return '清晨';
    if (h === 5) return '上午';
    if (h === 6) return '近午';
    if (h <= 8) return '午后';
    if (h === 9) return '傍晚';
    return '夜里';
  }

  /** 时辰名 → 时辰编号；不认识的写法返回 null（不拿错标签去改钟）。 */
  function hourOfTimeLabel(label) {
    const key = String(label == null ? '' : label).trim();
    return Object.prototype.hasOwnProperty.call(TIME_LABEL_HOURS, key) ? TIME_LABEL_HOURS[key] : null;
  }

  function writeHour(state, raw) {
    const n = Math.trunc(Number(raw));
    if (!Number.isFinite(n) || n < 0) return false;
    const hour = ((n % 12) + 12) % 12;
    state.hour = hour;
    // 时段标签是派生值：任何一处改时辰，标签都跟着走，不再各存一份。
    const label = timeOfHour(hour);
    state.time = label;
    if (Object.prototype.hasOwnProperty.call(state.vars, 'hour')) state.vars.hour = hour;
    if (Object.prototype.hasOwnProperty.call(state.vars, 'time')) state.vars.time = label;
    return true;
  }

  /** 用内容里的时辰名写钟：认得的标签换算成时辰，再由 writeHour 派生标签。 */
  function writeTimeLabel(state, label) {
    const hour = hourOfTimeLabel(label);
    if (hour == null) return false;
    return writeHour(state, hour);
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
   * 这里只放"运行时状态"，静态配置（职业、技能卡、记忆类型）走内容包新表。
   *   tags          行为标签 { tagId: { day, note } }
   *   career        当前职业 id；'' 表示无职业（身份靠挣，开局无职业）
   *   careerTrail   职业变迁 [{ id, from, to, day }]
   *   transition    转职过渡期 null | { from, to, untilDay }
   *   disguise      伪装状态 null | { tag, untilDay, city }
   *   disguiseTaint 伪装败露记录 { cityId: count }，达阈值后该城永久拒绝潜入
   *   cards         技能卡 { cardId: { day, origin } }；拥有即永久，转职不清
   *   npcMemory     NPC 记忆 { charId: [{ type, weight, day, expireDay, text }] }
   * ------------------------------------------------------------- */
  const DISGUISE_TAINT_LIMIT = 2;

  function emptyNpcState() {
    return {
      tags: {},
      career: '',
      careerTrail: [],
      transition: null,
      disguise: null,
      disguiseTaint: {},
      cards: {},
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

  /* ---------------------------------------------------------------
   * 统一世界状态（V1）
   *
   * 旧问题：剧情只记住“走到哪”（currentNode / visited / 零散 flag），
   * 却没统一记住“发生了什么”——于是刘备死了，第二日仍会走存活线。
   *
   * 这里把三件事分开存，互不冒充：
   *   world.facts       当前事实（谁活着、谁知道什么）
   *   world.events      事件履历（发生过什么，按顺序记，同 id 只记一次）
   *   state.log         给玩家看的日志（台词 / 行动记录）
   *
   * 角色生死只有一处权威：world.characters[canonicalId].alive。
   *   - 没有记录 = 活着（老档不会因为缺字段被判死）
   *   - alive:false 是终态：markCharacterDead 幂等，markCharacterAlive 绝不复活
   *   - 匿名与实名共用一条记录：characters.json 的 canonical 指向同一角色
   * ------------------------------------------------------------- */

  function emptyWorld() {
    return {
      version: 1,
      characters: {},
      events: [],
      facts: {},
      aliases: {},
      progress: { stage: '', stageIndex: -1, reached: {}, nodeId: '' },
    };
  }

  /** 就地补齐世界状态：新局、老档迁移、读档共用；缺什么补什么，不动已有值。 */
  function ensureWorld(state) {
    if (!isRecord(state.world)) state.world = emptyWorld();
    const w = state.world;
    if (!isRecord(w.characters)) w.characters = {};
    if (!Array.isArray(w.events)) w.events = [];
    if (!isRecord(w.facts)) w.facts = {};
    if (!isRecord(w.aliases)) w.aliases = {};
    if (!isRecord(w.progress)) w.progress = emptyWorld().progress;
    const p = w.progress;
    if (!isRecord(p.reached)) p.reached = {};
    if (typeof p.stage !== 'string') p.stage = '';
    if (!Number.isFinite(p.stageIndex)) p.stageIndex = Number(p.stageIndex) || -1;
    if (typeof p.nodeId !== 'string') p.nodeId = '';
    return w;
  }

  /** 角色 id 归一到“同一个人”：liubei_hidden（匿名）与 liubei（实名）共用 liubei。 */
  function canonicalChar(pack, id) {
    if (!id) return '';
    const def = pack && pack.characters ? pack.characters.get(id) : null;
    const base = (def && def.canonical) || id;
    return String(base);
  }

  /** 匿名与实名是同一个人：查询时顺着别名表找到本体。 */
  function worldIdOf(state, charId) {
    const w = ensureWorld(state);
    const key = String(charId == null ? '' : charId);
    if (!key) return '';
    if (w.characters[key] && !w.aliases[key]) return key;
    const alias = w.aliases[key];
    return alias ? String(alias) : key;
  }

  /** 角色是否活着：只有明确记过 alive:false 才算死。 */
  function characterIsAlive(state, charId) {
    const rec = ensureWorld(state).characters[worldIdOf(state, charId)];
    return !(rec && rec.alive === false);
  }

  function characterRecord(state, charId) {
    return ensureWorld(state).characters[worldIdOf(state, charId)] || null;
  }

  /** 剧情阶段顺序由内容包 manifest.stages 定义；没定义时视为无阶段系统。 */
  function stageOrder(pack) {
    const list = pack && pack.manifest ? pack.manifest.stages : null;
    return Array.isArray(list) ? list.map(String) : [];
  }

  function stageIndexOf(pack, stageId) {
    return stageOrder(pack).indexOf(String(stageId == null ? '' : stageId));
  }

  /** 是否已经到达（或越过）某阶段：事件按进度开放的判定口径。 */
  function stageReached(pack, state, stageId) {
    const idx = stageIndexOf(pack, stageId);
    if (idx < 0) return false;
    return ensureWorld(state).progress.stageIndex >= idx;
  }

  /** 推进阶段：只前进，不后退；已到达时只补记录，返回 false。 */
  function reachStage(pack, state, stageId) {
    const idx = stageIndexOf(pack, stageId);
    if (idx < 0) return false;
    const w = ensureWorld(state);
    const day = state.day != null ? state.day : 1;
    if (idx <= w.progress.stageIndex) {
      if (!Object.prototype.hasOwnProperty.call(w.progress.reached, String(stageId))) {
        w.progress.reached[String(stageId)] = day;
      }
      return false;
    }
    w.progress.stageIndex = idx;
    w.progress.stage = String(stageId);
    w.progress.reached[String(stageId)] = day;
    return true;
  }

  function recordWorldEvent(pack, state, ev) {
    if (!ev || !ev.id) return false;
    const w = ensureWorld(state);
    const id = String(ev.id);
    if (w.events.some((e) => e.id === id)) return false;
    w.events.push({
      id,
      kind: ev.kind || 'event',
      day: state.day != null ? state.day : 1,
      hour: state.hour != null ? state.hour : 0,
      location: state.location || '',
      chapter: state.chapter || '',
      node: state.currentNode || '',
      chars: (Array.isArray(ev.chars) ? ev.chars : []).map((c) => canonicalChar(pack, c)),
      text: ev.text || '',
      data: isRecord(ev.data) ? ev.data : null,
    });
    return true;
  }

  function hasWorldEvent(state, eventId) {
    if (!eventId) return false;
    return ensureWorld(state).events.some((e) => e.id === String(eventId));
  }

  /**
   * 记一个人死了：终态、幂等。
   * @returns 是否本次真的记下了（重复调用返回 false）
   */
  function markCharacterDead(pack, state, charId, opts) {
    const o = opts || {};
    const id = canonicalChar(pack, charId);
    if (!id) return false;
    const w = ensureWorld(state);
    const given = String(charId == null ? '' : charId);
    if (given && given !== id) w.aliases[given] = id;
    // 同一身份的所有马甲（匿名/化名）都指向这条记录，查谁都是同一个人
    if (pack && pack.characters && typeof pack.characters.forEach === 'function') {
      pack.characters.forEach((def, key) => {
        if (def && String(def.canonical || '') === id) w.aliases[String(key)] = id;
      });
    }
    const prev = w.characters[id];
    if (prev && prev.alive === false) return false;
    const eventId = o.event || `ev_${id}_died`;
    w.characters[id] = {
      alive: false,
      name: o.name || (pack.characters.get(id) || {}).name || id,
      diedDay: state.day != null ? state.day : 1,
      diedHour: state.hour != null ? state.hour : 0,
      location: state.location || '',
      chapter: state.chapter || '',
      cause: o.cause || 'story',
      eventId,
    };
    recordWorldEvent(pack, state, {
      id: eventId,
      kind: 'death',
      chars: [id],
      text: o.text || `${charName(pack, state, id)}身亡`,
      data: { cause: o.cause || 'story' },
    });
    return true;
  }

  /** 登记“确实活着”的事实；已记死者绝不复活（返回 false）。 */
  function markCharacterAlive(pack, state, charId, opts) {
    const o = opts || {};
    const id = canonicalChar(pack, charId);
    if (!id) return false;
    const w = ensureWorld(state);
    const prev = w.characters[id];
    if (prev && prev.alive === false) return false;
    if (prev && prev.alive === true) return false;
    const given = String(charId == null ? '' : charId);
    if (given && given !== id) w.aliases[given] = id;
    w.characters[id] = {
      alive: true,
      name: o.name || (pack.characters.get(id) || {}).name || id,
      sinceDay: state.day != null ? state.day : 1,
      location: state.location || '',
      cause: o.cause || 'story',
    };
    return true;
  }

  function setWorldFact(state, name, value) {
    if (!name) return false;
    const w = ensureWorld(state);
    const next = value === undefined ? true : value;
    if (Object.prototype.hasOwnProperty.call(w.facts, name) && w.facts[name] === next) return false;
    w.facts[name] = next;
    return true;
  }

  /**
   * 一个节点“可能有谁在场”：显式 cast + 说话人 + present 列表。
   * 用来做准入：死人不该再被拉进现场。
   */
  function castOfNode(pack, node) {
    const out = [];
    const push = (raw) => {
      if (!raw || raw === 'player') return;
      if (!pack.characters.has(raw) && !pack.characters.has(canonicalChar(pack, raw))) return;
      const id = canonicalChar(pack, raw);
      if (!out.includes(id)) out.push(id);
    };
    for (const c of (node && node.cast) || []) push(c);
    if (node && node.speaker) push(node.speaker);
    const present = node && node.present && node.present.characters;
    if (Array.isArray(present)) for (const entry of present) push(entry && entry.char);
    return out;
  }

  function deadCastOf(pack, state, node) {
    return castOfNode(pack, node).filter((id) => !characterIsAlive(state, id));
  }

  /**
   * 统一准入检查：所有入口（节点播放、选项、拜访/聊天、地图行动）在发奖或播放前都要过这里。
   * 返回 { ok, code, reason, dead, fallback }；失败时调用方不许写状态。
   */
  function checkAdmission(pack, state, target) {
    const t = target || {};
    if (t.char) {
      const id = canonicalChar(pack, t.char);
      if (!characterIsAlive(state, id)) {
        return {
          ok: false,
          code: 'dead-character',
          dead: [id],
          reason: `${charName(pack, state, id)}已经不在人世，无法再与你会面。`,
        };
      }
      return { ok: true };
    }

    const choice = t.choice || null;
    if (choice) {
      const dead = (Array.isArray(choice.cast) ? choice.cast : [])
        .map((c) => canonicalChar(pack, c))
        .filter((id) => !characterIsAlive(state, id));
      if (dead.length) {
        return { ok: false, code: 'dead-cast', dead, reason: `${dead.map((id) => charName(pack, state, id)).join('、')}已经不在人世。` };
      }
      if (choice.requires && !evalCondition(pack, state, choice.requires)) {
        return { ok: false, code: 'requirement', reason: choice.lockedHint || '这个选择的前提还没有成立。' };
      }
    }

    const node = t.node || null;
    if (node) {
      const dead = deadCastOf(pack, state, node);
      if (dead.length) {
        return {
          ok: false,
          code: 'dead-cast',
          dead,
          fallback: node.fallback || null,
          reason: `${dead.map((id) => charName(pack, state, id)).join('、')}已经不在人世，这段剧情不该出现。`,
        };
      }
      if (node.requires && !evalCondition(pack, state, node.requires)) {
        return { ok: false, code: 'requirement', fallback: node.fallback || null, reason: '这段剧情的前提还没有成立。' };
      }
      if (node.entry && node.at && state.location !== node.at) {
        return {
          ok: false,
          code: 'location',
          fallback: node.fallback || null,
          reason: `这条路要从${(pack.locations.get(node.at) || {}).name || node.at}进。`,
        };
      }
    }

    return { ok: true };
  }

  /**
   * 读档落点准入：存档停在的节点也得过同一道闸。
   * 死人在场 / 前提不成立 / 入口地点对不上时，先沿节点自带的 fallback 改道；
   * 没有兜底或兜底也绕圈，则判定这份档不能直接接着播（不拿旧档把死人拉回现场）。
   * 只读判断，不改 state；改道由调用方把节点 id 写回存档。
   */
  function resolveSaveLanding(pack, state, fromId) {
    const start = String(fromId || (state && state.currentNode) || '');
    const seen = new Set();
    let id = start;
    for (let hops = 0; hops <= MAX_BRANCH_HOPS; hops += 1) {
      const node = pack.nodes.get(id);
      if (!node) {
        return { ok: false, code: 'missing-node', blockedNode: id, reason: `存档停在已删除的节点 "${id}"，无法读取` };
      }
      const gate = checkAdmission(pack, state, { node });
      if (gate.ok) {
        return { ok: true, nodeId: id, node, redirectedFrom: id === start ? null : start, reason: gate.reason || '' };
      }
      const next = gate.fallback;
      if (!next || !pack.nodes.has(next) || seen.has(next)) {
        return {
          ok: false,
          code: gate.code || 'blocked',
          blockedNode: id,
          dead: gate.dead || [],
          reason: `${gate.reason}（存档停在这段剧情上，没法接着往下走）`,
        };
      }
      seen.add(id);
      id = next;
    }
    return { ok: false, code: 'fallback-loop', blockedNode: start, reason: '存档落点的兜底出口互相绕圈，无法读取' };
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
      world: emptyWorld(),
      pendingChallenge: null,
      pendingResult: null,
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

    // 掷骰：按概率成立（0–1）。每次判定重新掷，给赌局这类真随机分支用。
    if (Object.prototype.hasOwnProperty.call(cond, 'chance')) {
      const p = Number(cond.chance);
      if (!Number.isFinite(p) || p <= 0) return false;
      if (p >= 1) return true;
      return Math.random() < p;
    }

    /* ---- 世界状态条件：生死 / 事件 / 事实 / 阶段 / 地点 ---- */
    if (Object.prototype.hasOwnProperty.call(cond, 'alive')) {
      return characterIsAlive(state, canonicalChar(pack, cond.alive));
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'dead')) {
      return !characterIsAlive(state, canonicalChar(pack, cond.dead));
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'event')) {
      return hasWorldEvent(state, cond.event);
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'noEvent')) {
      return !hasWorldEvent(state, cond.noEvent);
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'fact')) {
      const actual = ensureWorld(state).facts[cond.fact];
      const expected = cond.value === undefined ? true : cond.value;
      return actual === expected;
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'stage')) {
      return stageReached(pack, state, cond.stage);
    }
    if (Object.prototype.hasOwnProperty.call(cond, 'at')) {
      return state.location === cond.at;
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
    // 拥有技能卡：{"card":"zhixue"}；再加 {"usable":true} 还要求此刻用得出（场景/资源/权限）。
    if (Object.prototype.hasOwnProperty.call(cond, 'card')) {
      const id = String(cond.card);
      const owned = !!(state.cards && state.cards[id]);
      if (cond.usable == null) return owned;
      if (!owned) return false;
      return cardUsability(pack, state, id).ok === (cond.usable !== false);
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

  /* ---------------------------------------------------------------
   * 技能卡：12 项技艺是熟练度，技能卡是具体本事。
   * 拥有即永久（转职不忘）；用不用得出看场景、资源与权限三把锁。
   * ------------------------------------------------------------- */

  /** 技能卡名（缺表时回退 id）。 */
  function cardName(pack, id) {
    const def = pack.skillCards && pack.skillCards.get(id);
    return def ? def.name : id;
  }

  function asIdList(value) {
    if (value == null || value === '') return [];
    return (Array.isArray(value) ? value : [value]).map((v) => String(v)).filter(Boolean);
  }

  /** 当前职业授予的权限 id 列表；无职业为空。 */
  function permissionsOf(pack, state) {
    const def = pack.careers && pack.careers.get(state.career || '');
    if (!def) return [];
    return (def.permissions || []).map((p) => (typeof p === 'string' ? p : p && p.id)).filter(Boolean);
  }

  /** 权限 id 的中文名（跨职业查，找不到回退 id）。 */
  function permissionName(pack, id) {
    for (const def of (pack.careers && pack.careers.values()) || []) {
      for (const p of def.permissions || []) {
        if ((typeof p === 'string' ? p : p && p.id) === id) return typeof p === 'string' ? p : p.name || p.id;
      }
    }
    return id;
  }

  /**
   * 这张卡此刻能不能用。三把锁依次查：场景（地点 id）、权限（职业授予）、资源（消耗品）。
   * 返回 { ok, card, reasons, missing }；reasons 是给玩家看的短句，missing 给界面归类。
   */
  function cardUsability(pack, state, id, opts) {
    const o = opts || {};
    const card = pack.skillCards && pack.skillCards.get(id);
    if (!card) return { ok: false, card: null, reasons: ['没有这张卡'], missing: ['card'] };
    if (!state.cards || !state.cards[id]) return { ok: false, card, reasons: ['尚未学会'], missing: ['owned'] };

    const reasons = [];
    const missing = [];

    const scenes = asIdList(card.scene);
    if (scenes.length) {
      const where = o.location != null ? o.location : state.location || '';
      if (!scenes.includes(where)) {
        const names = scenes.map((loc) => (pack.locations.get(loc) || {}).name || loc);
        reasons.push(`只能用在${names.join('、')}`);
        missing.push('scene');
      }
    }

    const needPerms = asIdList(card.permission);
    if (needPerms.length) {
      const own = permissionsOf(pack, state);
      if (!needPerms.some((p) => own.includes(p))) {
        reasons.push(`需要${needPerms.map((p) => permissionName(pack, p)).join('或')}权限`);
        missing.push('permission');
      }
    }

    const res = card.resource;
    if (res && res.item) {
      const need = Math.max(1, Number(res.count) || 1);
      if ((state.items[res.item] || 0) < need) {
        const item = pack.items.get(res.item);
        reasons.push(`需要${item ? item.name : res.item} ×${need}`);
        missing.push('resource');
      }
    }

    return { ok: reasons.length === 0, card, reasons, missing };
  }

  /**
   * 执行效果。返回 { changed, notices, logs, error }，由界面决定怎么显示。
   * notices: { text, important }；logs: { kind, text }。
   * error 不为空时，这一组效果整份作废（调用方在草稿上跑，直接丢弃草稿即可），
   * 典型就是“选项靠一张技能卡成事，卡没用成”：奖励、扣料、跳转都不算数。
   */
  function applyEffects(pack, state, effects, depth) {
    const notices = [];
    const logs = [];
    let changed = false;
    let failure = null;
    // 卡里再嵌 useCard 会套娃；构建期已禁止，这里再兜一层，坏内容也不会把运行打穿。
    if ((depth || 0) > 4) return { changed: false, notices, logs, error: null };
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
          // time 是时辰名的兼容写法：也走同一只钟，不另存一份能跟 hour 打架的标签。
          if (fx.name === 'time') {
            if (!writeTimeLabel(state, value)) break;
            changed = true;
            notice(`${def.name}：${timeOfHour(state.hour)}`, false);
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

        /* ---- 世界状态效果：生死、履历、事实、阶段 ---- */
        // 记死：终态、幂等。已死者不会因为再次触发而“又死一次”，更不会被写活。
        case 'markDead': {
          const id = canonicalChar(pack, fx.char);
          if (!id) break;
          if (!markCharacterDead(pack, state, id, fx)) break;
          changed = true;
          notice(`${charName(pack, state, id)}：身亡`, true);
          log('event', `${charName(pack, state, id)}死了。`);
          break;
        }
        // 登记“确实活着”：只是事实，不是复活开关。
        case 'markAlive': {
          const id = canonicalChar(pack, fx.char);
          if (!id) break;
          if (markCharacterAlive(pack, state, id, fx)) changed = true;
          if (fx.fact && setWorldFact(state, fx.fact, true)) changed = true;
          if (fx.event && recordWorldEvent(pack, state, { id: fx.event, kind: fx.eventKind || 'meet', chars: [id], text: fx.text || '' })) {
            changed = true;
          }
          break;
        }
        case 'recordEvent': {
          if (recordWorldEvent(pack, state, fx)) changed = true;
          break;
        }
        case 'setFact': {
          if (setWorldFact(state, fx.fact || fx.name, fx.value)) changed = true;
          break;
        }
        // 阶段只前进：事件按进度开放的依据。
        case 'reachStage': {
          if (reachStage(pack, state, fx.stage)) {
            changed = true;
            notice(`进度：${fx.label || fx.stage}`, false);
          }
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
        // 设置当前职业：职业只决定身份与权限，不再附带技能或遗产加成。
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
          if (def && def.identity) state.vars.identity = def.identity;
          notice(`身份：${def ? def.name : (to || '无')}`, true);
          const perms = permissionsOf(pack, state);
          if (perms.length) notice(`权限：${perms.map((p) => permissionName(pack, p)).join(' · ')}`, false);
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
        // 技能卡：发放一次。已有则不重复发、不重复提示（同一条线反复给同一张卡只算一次）。
        case 'addSkillCard': {
          const card = pack.skillCards && pack.skillCards.get(fx.id);
          if (!card) break;
          const cards = state.cards || (state.cards = {});
          if (cards[fx.id]) break;
          cards[fx.id] = { day: state.day != null ? state.day : 1, origin: card.origin || '' };
          changed = true;
          const msg = `获得技能卡【${card.name}】`;
          notice(msg, true);
          log('note', msg);
          break;
        }
        // 技能卡：使用。先过场景/权限/资源三把锁，再扣消耗、走卡上写明的效果。
        // 用不出就是“这手做不成”：整组效果作废（由调用方回滚），不发奖也不跳成功节点。
        case 'useCard': {
          const card = pack.skillCards && pack.skillCards.get(fx.id);
          if (!card) {
            failure = { code: 'card-missing', card: fx.id || '', message: '这张技能卡不在内容包里，这一手做不成。' };
            break;
          }
          const usable = cardUsability(pack, state, fx.id, { location: fx.location });
          if (!usable.ok) {
            failure = {
              code: 'card-unusable',
              card: fx.id,
              missing: usable.missing,
              message: `【${card.name}】用不出（${usable.reasons.join('；')}），这一手做不成。`,
            };
            break;
          }
          const res = card.resource;
          if (res && res.item) {
            const need = Math.max(1, Number(res.count) || 1);
            state.items[res.item] = Math.max(0, (state.items[res.item] || 0) - need);
            const item = pack.items.get(res.item);
            notice(`耗去：${item ? item.name : res.item} ×${need}`, false);
          }
          changed = true;
          const inner = applyEffects(pack, state, card.effects || [], (depth || 0) + 1);
          if (inner.error) {
            failure = inner.error;
            break;
          }
          for (const n of inner.notices) notice(`【${card.name}】${n.text}`, n.important);
          for (const l of inner.logs) logs.push(l);
          if (inner.changed) changed = true;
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
      if (failure) break; // 卡没用成：后面的奖励/扣料一律不再执行
    }
    return { changed, notices, logs, error: failure };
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
      // 死人不入场：在场列表与剧情、面板共用同一份生死事实。
      if (!characterIsAlive(state, canonicalChar(pack, entry.char))) continue;
      if (!evalCondition(pack, state, entry.showIf)) continue;
      at.push({ entry, source: 0, order: Number(entry.order) || 0 });
    }
    const temp = state.presentTemp;
    if (temp && temp.location === state.location) {
      for (const entry of temp.characters || []) {
        if (!entry || !entry.char || entry.char === 'player') continue;
        if (!pack.characters.has(entry.char)) continue;
        if (!characterIsAlive(state, canonicalChar(pack, entry.char))) continue;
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


  /* ---------------------------------------------------------------
   * 通用人物关系动作（拜师 / 结拜 / 义父 / 提亲）
   * 只在“非剧情对话”的人物菜单里读这张表；主线剧情节点的选项由内容自己配置。
   * 名分记成 bond_<动作 id>_<角色 id> 的 flag，随存档走，不另立结构。
   * --------------------------------------------------------------- */

  function npcActionDefs(pack) {
    const table = pack && pack.npcActions;
    const list = table && Array.isArray(table.actions) ? table.actions : [];
    return list
      .filter((a) => a && a.id)
      .slice()
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }

  function npcBondFlag(actionId, charId) {
    return `bond_${actionId}_${charId}`;
  }

  function npcBondsOf(pack, state, charId) {
    const id = canonicalChar(pack, charId);
    if (!id) return [];
    return npcActionDefs(pack)
      .filter((a) => !!state.flags[npcBondFlag(a.id, id)])
      .map((a) => ({ id: a.id, label: a.label }));
  }

  /** 把动作文本里的 {name} 换成对方姓名，其余占位交给现有模板渲染。 */
  function renderNpcActionText(pack, state, text, charId) {
    const name = charName(pack, state, charId);
    return renderTemplate(String(text || '').replace(/\{name\}/g, name), (key) =>
      Object.prototype.hasOwnProperty.call(state.vars, key) ? formatValue(state.vars[key]) : null
    );
  }

  /**
   * 某在场人物此刻可走的通用关系动作。
   * 服务性角色、死人一律不给；已成的名分标 done（界面隐藏）；
   * 好感不足不算“禁选”，而是照样能开口、由对方婉拒。
   */
  function npcActionOffers(pack, state, entry) {
    if (!entry || !entry.char) return [];
    const id = canonicalChar(pack, entry.char);
    const def = pack.characters.get(entry.char) || (id ? pack.characters.get(id) : null);
    if (!id || !def || def.service) return [];
    if (!characterIsAlive(state, id)) return [];

    const playerGender = state.vars['player.gender'];
    const friendliness = relationOf(state, id, 'friendliness');
    const flags = state.flags || {};
    return npcActionDefs(pack).map((action) => {
      const done = !!flags[npcBondFlag(action.id, id)];
      const min = Number(action.minFriendliness) || 0;
      let disabledReason = '';
      if (action.requiresOppositeGender) {
        if (!def.gender || !playerGender || def.gender === playerGender) disabledReason = '须为异性';
      }
      if (!disabledReason && action.single) {
        const prefix = `bond_${action.id}_`;
        const taken = Object.keys(flags).some((f) => f.indexOf(prefix) === 0 && f !== npcBondFlag(action.id, id));
        if (taken) disabledReason = action.singleBlockedHint || '已有名分';
      }
      return {
        action,
        done,
        friendliness,
        minFriendliness: min,
        requirementMet: friendliness >= min,
        disabledReason,
        canTry: !done && !disabledReason,
      };
    });
  }

  /** 答应后的效果：加关系、记名分、写日志；不动 identity，免得盖掉职业与主线身份。 */
  function npcActionEffects(pack, state, action, charId) {
    const id = canonicalChar(pack, charId);
    const effects = [];
    const friendliness = Number(action.friendliness) || 0;
    const familiarity = Number(action.familiarity) || 0;
    if (friendliness || familiarity) {
      effects.push({ op: 'addRelation', char: id, friendliness, familiarity });
    }
    effects.push({ op: 'setFlag', name: npcBondFlag(action.id, id) });
    if (action.journal) {
      effects.push({ op: 'journal', text: renderNpcActionText(pack, state, action.journal, id) });
    }
    return effects;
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
    let redirectedFrom = null;

    for (;;) {
      node = pack.nodes.get(startId);
      if (!node) return { ok: false, error: `剧情无法继续：节点 "${startId}" 不存在。` };

      // 统一准入：死人在场的剧情、前提未成立的入口，一律在写状态之前拦下。
      const gate = checkAdmission(pack, state, { node });
      if (!gate.ok) {
        if (gate.fallback && pack.nodes.has(gate.fallback)) {
          if (++hops > MAX_BRANCH_HOPS) {
            return { ok: false, error: `剧情无法继续：节点 "${node.id}" 的兜底出口循环超过 ${MAX_BRANCH_HOPS} 次。` };
          }
          redirectedFrom = redirectedFrom || node.id;
          startId = gate.fallback;
          continue;
        }
        return {
          ok: false,
          error: gate.reason,
          code: gate.code,
          dead: gate.dead || [],
          blockedNode: node.id,
        };
      }

      if (!visiting) {
        state.currentNode = node.id;
        ensureWorld(state).progress.nodeId = node.id;
        if (node.chapter != null) state.chapter = node.chapter;
        if (node.location != null) state.location = node.location;
        if (node.time != null) writeTimeLabel(state, node.time);
        if (node.hour != null) writeHour(state, node.hour);
        // 节点的 day 是“至少第几日”：休息过、走远了再撞见旧章节，时间也不倒流。
        if (node.day != null) writeDayForward(state, node.day);
        if (node.stage) reachStage(pack, state, node.stage);
        if (!state.visited.includes(node.id)) state.visited.push(node.id);
      }

      if (node.onEnter.length) {
        const applied = applyEffects(pack, state, node.onEnter);
        // 进入节点的效果里如果有“卡用不出”之类硬失败，整条路由作废（不写状态）。
        if (applied.error) {
          return { ok: false, error: applied.error.message, code: applied.error.code, blockedNode: node.id };
        }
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
    return { ok: true, node, notices, logs, changed, prevLocation, presentChanged, redirectedFrom };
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
      const world = ensureWorld(draft);
      if (!isRecord(world.characters)) return '剧情无法继续：世界状态（角色生死）异常。';
      for (const [id, rec] of Object.entries(world.characters)) {
        if (!isRecord(rec) || typeof rec.alive !== 'boolean') return `剧情无法继续：角色 "${id}" 的生死记录异常。`;
      }
      if (!Array.isArray(world.events)) return '剧情无法继续：事件履历异常。';
      return null;
    }

    /**
     * 地图 / 面板这类“非剧情”行动也走同一条提交路径：
     * 在草稿上跑完，校验通过才写回；中途任何失败都由调用方抛错，状态一动不动。
     */
    mutate(fn, opts) {
      const o = opts || {};
      const draft = this._draft();
      const prevDay = draft.day;
      const prevHour = draft.hour;
      let extra = null;
      if (typeof fn === 'function') {
        extra = fn(draft) || null;
        if (extra && extra.error) return { ok: false, error: extra.error, code: extra.code || 'blocked' };
      }
      const invalid = this._validate(draft);
      if (invalid) return { ok: false, error: invalid, code: 'invalid' };
      this._commit(draft);
      if (draft.day !== prevDay || draft.hour !== prevHour) {
        this.emit('timeChanged', { day: draft.day, hour: draft.hour, crossed: 0 });
      }
      this.emit('stateChanged');
      return Object.assign({ ok: true }, extra || {});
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
          if (applied.error) {
            // 效果里报上来的 error 可以是短句，也可以是 {code,message}：统一成给玩家看的句子。
            const message = typeof applied.error === 'string' ? applied.error : applied.error.message || '这一步做不成。';
            const code = applied.code || (typeof applied.error === 'object' && applied.error.code) || 'blocked';
            return { ok: false, error: message, code };
          }
        }
      }

      const resolved = resolveRoute(this.pack, draft, nodeId, opts.mode || 'main');
      if (!resolved.ok) {
        return { ok: false, error: resolved.error, code: resolved.code || 'blocked', dead: resolved.dead || [], blockedNode: resolved.blockedNode || null };
      }
      notices.push(...resolved.notices);
      logs.push(...resolved.logs);

      const invalid = this._validate(draft);
      if (invalid) return { ok: false, error: invalid, code: 'invalid' };

      this._commit(draft);
      if (opts.logEntry) this.addLog(opts.logEntry.kind, opts.logEntry.text);
      for (const n of notices) this.emit('notice', n);
      for (const l of logs) this.addLog(l.kind, l.text);
      if (draft.steps !== prevSteps || notices.length || logs.length || resolved.changed) this.emit('stateChanged');
      if (resolved.presentChanged || draft.location !== prevLocation) this.emit('presentChanged');
      if (resolved.redirectedFrom) this.emit('redirected', { from: resolved.redirectedFrom, to: resolved.node.id });
      return { ok: true, node: resolved.node, prevLocation, notices, logs, redirectedFrom: resolved.redirectedFrom || null };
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
     * persist 为 true 时把“已答未结算 + 待展示结果”写进状态，存档后可继续结算（不能重答）。
     * 不传 deferGoto 时保持旧调用语义：在同一方法内原子提交（发奖 + 跳转）。
     */
    answerChallenge(index, options) {
      const active = this.activeNode;
      const ch = active && active.challenge;
      if (!ch || (!this.visiting && this.ended)) return null;
      if (index < 0 || index >= ch.options.length) return null;
      // 已答未结算：不允许重答（读档回来也一样）。
      if (this.state.pendingChallenge && this.state.pendingChallenge.nodeId === active.id) return null;
      const correct = index === Number(ch.answer);
      const outcome = correct ? ch.success : ch.failure;
      if (!outcome || !outcome.goto || !this.pack.nodes.has(outcome.goto)) return null;
      // 结算前先过准入：落点若有死人、或前提不成立，这题不许答，奖励也不会发。
      const target = this.pack.nodes.get(outcome.goto);
      const gate = checkAdmission(this.pack, this.state, { node: target });
      if (!gate.ok) {
        this.emit('blocked', gate.reason);
        return null;
      }
      const verdict = correct ? '（答对）' : '（答错）';
      const token = `challenge-${++this._challengeTokenSeq}`;
      const text = outcome.text ? this.render(outcome.text) : '';
      this._pendingChallenge = {
        token,
        nodeId: active.id,
        visiting: this.visiting,
        correct,
        outcome,
        skill: ch.skill,
        text,
        logText: `${ch.title || '挑战'}${verdict}：${ch.options[index]}`,
      };
      const result = { correct, outcome, token, text };
      if (options && options.persist) {
        // 只登记“这一题已经答过了 + 要展示什么”，不含任何奖励；
        // 结算仍由 commitChallenge 一次性完成，读档只恢复结果页，不重跑发奖。
        this.state.pendingChallenge = {
          nodeId: active.id,
          index,
          correct,
          visiting: !!this.visiting,
          answeredAt: Date.now(),
        };
        this.state.pendingResult = {
          nodeId: active.id,
          index,
          correct,
          text,
          goto: outcome.goto,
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
          delete draft.pendingResult; // 结果页也不必再展示：奖励已随这次提交发过一次
          const merged = { notices: [], logs: [], changed: false };
          const collect = (r) => {
            if (r.error) {
              merged.error = r.error.message;
              merged.code = r.error.code;
              return false;
            }
            merged.notices.push(...r.notices);
            merged.logs.push(...r.logs);
            merged.changed = merged.changed || r.changed;
            return true;
          };
          if (txn.correct && txn.skill && this.pack.skills.has(txn.skill)) {
            if (!collect(applyEffects(this.pack, draft, [{ op: 'addSkillExp', skill: txn.skill, amount: 1 }]))) return merged;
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
    visit(talkNodeId, charId) {
      const node = this.pack.nodes.get(talkNodeId);
      if (!node) {
        this.emit('blocked', `找不到聊天节点 "${talkNodeId}"。`);
        return false;
      }
      // 死人不能再被拉进对话：入口先过同一道准入。
      if (charId) {
        const gate = checkAdmission(this.pack, this.state, { char: charId });
        if (!gate.ok) {
          this.emit('blocked', gate.reason);
          return false;
        }
      }
      const gate = checkAdmission(this.pack, this.state, { node });
      if (!gate.ok) {
        this.emit('blocked', gate.reason);
        return false;
      }
      // 嵌套保护：已在拜访态则先退出，避免覆盖 mainNodeId
      if (this.visiting) this.endVisit();
      this.mainNodeId = this.state.currentNode;
      this.visiting = true;
      this.emit('visitStarted');
      // 首次交谈才建立关系：关系记录、见面事实、见面事件与开场节点同一次提交。
      const who = charId || (node.speaker !== 'player' ? node.speaker : '');
      this.visitEnter(talkNodeId, who);
      return true;
    }

    /** 拜访态内的节点推进（分支路由照常，落点不写主线状态）。 */
    visitEnter(nodeId, charId) {
      const who = canonicalChar(this.pack, charId || '');
      const res = this.transact(nodeId, {
        mode: 'visit',
        onDraft: who
          ? (draft) => {
              // 没有关系记录 = 还没真正打过交道；第一次聊天才落这条记录。
              if (!draft.relations[who]) draft.relations[who] = { familiarity: 0, friendliness: 0 };
              setWorldFact(draft, `met_${who}`, true);
              recordWorldEvent(this.pack, draft, {
                id: `ev_met_${who}`,
                kind: 'meet',
                chars: [who],
                text: `第一次与${charName(this.pack, draft, who)}交谈。`,
              });
              return null;
            }
          : null,
      });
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
      // 读档 / 告辞回主线也要过准入：落点有死人、前提不成立、入口地点不对，
      // 先沿 fallback 改道（跟正常跳转同一口径），没路可走就不恢复。
      const landing = resolveSaveLanding(this.pack, this.state, node.id);
      if (!landing.ok) {
        this.emit('blocked', landing.reason);
        return false;
      }
      return this._restoreToNode(landing.node, landing.redirectedFrom);
    }

    /** restoreTo 的实现主体：落点已经过准入，这里只负责把游标与待结算状态摆回去。 */
    _restoreToNode(node, redirectedFrom) {
      this._pendingChallenge = null;
      this.current = node;
      // 状态里的 currentNode 必须跟画面一致，否则读档 / ?shot= 深链之后
      // 再存档会把「上一个节点」写进去，读回来就停在错误位置。
      this.state.currentNode = node.id;
      if (redirectedFrom) {
        if (node.chapter != null) this.state.chapter = node.chapter;
        if (node.location != null) this.state.location = node.location;
        this.emit('redirected', { from: redirectedFrom, to: node.id });
      }
      this.ended = !!node.ending;

      const pending = this.state.pendingChallenge;
      if (pending && typeof pending === 'object' && pending.nodeId === node.id && node.challenge) {
        const correct = !!pending.correct;
        const outcome = correct ? node.challenge.success : node.challenge.failure;
        if (outcome && outcome.goto && this.pack.nodes.has(outcome.goto)) {
          const chosen = Number.isInteger(pending.index) ? node.challenge.options[pending.index] : null;
          const saved = this.state.pendingResult;
          const restoredText = saved && saved.nodeId === node.id && typeof saved.text === 'string'
            ? saved.text
            : (outcome.text ? this.render(outcome.text) : '');
          this._pendingChallenge = {
            token: `challenge-${++this._challengeTokenSeq}`,
            nodeId: node.id,
            visiting: false,
            correct,
            outcome,
            skill: node.challenge.skill,
            text: restoredText,
            logText: `${node.challenge.title || '挑战'}${correct ? '（答对）' : '（答错）'}${chosen ? `：${chosen}` : ''}`,
            restored: true,
          };
          this.emit('challengeRestored', this._pendingChallenge);
        } else {
          // 档里记着“已答”，但内容已经把这一题改废了：清掉标记，避免永远卡在结果页。
          delete this.state.pendingChallenge;
          delete this.state.pendingResult;
        }
      }
      this.emit('nodeEntered', node);
      return true;
    }

    /** 待展示的挑战结果（读档只恢复这一段文字，不重跑奖励）。 */
    get pendingResult() {
      const r = this.state.pendingResult;
      return r && typeof r === 'object' ? r : null;
    }

    isVisible(choice) {
      return evalCondition(this.pack, this.state, choice.showIf);
    }

    /** 选项是否可用：内容条件 + 统一准入（死人在场 / 前提未成立都算不可用）。 */
    isEnabled(choice) {
      if (!choice) return false;
      if (!evalCondition(this.pack, this.state, choice.enabledIf)) return false;
      return checkAdmission(this.pack, this.state, { choice, node: this.activeNode }).ok;
    }

    /** 不可用的原因：界面只负责显示，判断归引擎。 */
    lockReason(choice) {
      if (!choice) return '';
      if (!evalCondition(this.pack, this.state, choice.enabledIf)) return choice.disabledHint || '';
      const gate = checkAdmission(this.pack, this.state, { choice, node: this.activeNode });
      return gate.ok ? '' : gate.reason;
    }

    /**
     * 在场项当前可送的礼物：配置由 SG.giftsFor 合并，过滤规则归引擎。
     * 与旧 UI 行为一致：背包数量 > 0、once 未锁、showIf 成立。
     */
    availableGifts(entry) {
      if (!entry || !entry.char) return [];
      const state = this.state;
      // 死人不收礼：入口处就断掉。
      if (!characterIsAlive(state, canonicalChar(this.pack, entry.char))) return [];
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
      if (!characterIsAlive(this.state, canonicalChar(this.pack, entry.char))) {
        return { ok: false, reason: `${charName(this.pack, this.state, entry.char)}已经不在人世。` };
      }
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
      if (result.error) return { ok: false, reason: result.error, code: result.code };
      return { ok: true, gift, item: itemId, char: entry.char, effects, result };
    }

    /** 非剧情对话的人物菜单：这一刻能提的通用关系动作（界面只读）。 */
    npcActions(entry) {
      return npcActionOffers(this.pack, this.state, entry);
    }

    /**
     * 在人物菜单里提一桩通用关系动作（拜师 / 结拜 / 义父 / 提亲）。
     * 好感够：答应并写关系、名分、日志；不够：对方婉拒，状态一点不动。
     * 返回 { ok, accepted, line, notices, ... }，失败时带 reason。
     */
    performNpcAction(entry, actionId) {
      if (!entry || !entry.char) return { ok: false, reason: '没有可提亲事的对象' };
      const id = canonicalChar(this.pack, entry.char);
      if (!id || !characterIsAlive(this.state, id)) {
        return { ok: false, reason: `${charName(this.pack, this.state, id || entry.char)}已经不在人世。` };
      }
      const offer = this.npcActions(entry).find((o) => o.action.id === actionId);
      if (!offer) return { ok: false, reason: '这个人物没有这条交情可走。' };
      if (offer.done) return { ok: false, reason: '你们之间已经有这层名分了。' };
      if (offer.disabledReason) return { ok: false, reason: offer.disabledReason };

      let notices = [];
      if (offer.requirementMet) {
        const res = this.apply(npcActionEffects(this.pack, this.state, offer.action, id));
        if (res.error) return { ok: false, reason: res.error, code: res.code };
        notices = res.notices;
      }
      return {
        ok: true,
        accepted: offer.requirementMet,
        action: offer.action,
        char: id,
        name: charName(this.pack, this.state, id),
        line: renderNpcActionText(this.pack, this.state, offer.requirementMet ? offer.action.accept : offer.action.refuse, id),
        friendliness: relationOf(this.state, id, 'friendliness'),
        minFriendliness: offer.minFriendliness,
        notices,
      };
    }

    addLog(kind, text) {
      const entry = { kind, text };
      this.state.log.push(entry);
      this.emit('logged', entry);
    }

    /**
     * 一次性提交一组效果：结果、日志、奖励在同一次状态更新里落定。
     * 任何一步失败都不写状态（送礼、面板行动都走这里）。
     */
    apply(effects) {
      const notices = [];
      const logs = [];
      const res = this.mutate((draft) => {
        const r = applyEffects(this.pack, draft, effects || []);
        // 卡用不出这类硬失败：草稿直接丢弃，日志也不写。
        if (r.error) return { error: r.error.message, code: r.error.code };
        notices.push(...r.notices);
        logs.push(...r.logs);
        for (const l of r.logs) draft.log.push(l);
        return { changed: r.changed };
      });
      if (!res.ok) return { changed: false, notices: [], logs: [], error: res.error, code: res.code };
      for (const n of notices) this.emit('notice', n);
      for (const l of logs) this.emit('logged', l);
      return { changed: res.changed !== false, notices, logs };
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

    /**
     * 界面唯一入口：界面只描述“我要做什么”，准入、结算、提交都在这里统一做。
     * 返回 { ok, error }；失败时状态一定没有变化。
     */
    request(action) {
      const a = action || {};
      const fail = (error, code) => ({ ok: false, error: error || '这个行动现在做不了。', code: code || 'blocked' });
      switch (a.type) {
        case 'choose': {
          const active = this.activeNode;
          const choice = active && (active.choices || []).find((c) => c.id === a.id);
          if (!choice) return fail('没有这个选项。', 'missing');
          if (!this.isVisible(choice)) return fail('这个选项现在不出现。', 'hidden');
          if (!this.isEnabled(choice)) return fail(this.lockReason(choice), 'locked');
          if (!this.choose(choice)) return fail('这一步走不通。', 'blocked');
          return { ok: true };
        }
        case 'continue':
          if (!this.continue()) return fail('这里没有可继续的内容。', 'blocked');
          return { ok: true };
        case 'challenge': {
          const res = this.answerChallenge(a.index, { deferGoto: !!a.defer, persist: !!a.persist });
          if (!res) return fail('这道题现在不能作答。', 'blocked');
          return { ok: true, result: res };
        }
        case 'settle':
          if (!this.commitChallenge(a.token)) return fail('结算失败，状态未变。', 'blocked');
          return { ok: true };
        case 'goto':
          if (!this.goTo(a.node)) return fail('这个去处现在进不去。', 'blocked');
          return { ok: true };
        case 'talk':
          if (!this.visit(a.node, a.char)) return fail('这段对话现在进不去。', 'blocked');
          return { ok: true };
        case 'gift': {
          const r = this.giveGift(a.entry, a.item);
          return r.ok ? { ok: true, result: r } : fail(r.reason, r.code);
        }
        case 'npcAction': {
          const r = this.performNpcAction(a.entry, a.action);
          return r.ok ? { ok: true, result: r } : fail(r.reason, r.code);
        }
        case 'endVisit':
          this.endVisit();
          return { ok: true };
        default:
          return fail(`未知行动：${a.type || '（空）'}`, 'unknown');
      }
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

  /**
   * 旧档里“人物事实”的补记规则：manifest.legacyFacts 打底，
   * 再并上所有 saveMigrations.*.characterFacts（老内容版本升上来同一套）。
   * 跟版本号无关：一份旧档只要没有对应人物的生死记录，就该按旧线索补上，
   * 否则“谁已经死了”会漏记，读档后死人又被拉回现场。
   */
  function legacyFactRules(pack) {
    const out = {};
    const manifest = pack && pack.manifest;
    if (!manifest) return out;
    if (isRecord(manifest.legacyFacts)) {
      for (const [charId, rule] of Object.entries(manifest.legacyFacts)) {
        if (isRecord(rule)) out[charId] = rule;
      }
    }
    const table = manifest.saveMigrations;
    if (isRecord(table)) {
      for (const rule of Object.values(table)) {
        if (!isRecord(rule) || !isRecord(rule.characterFacts)) continue;
        for (const [charId, facts] of Object.entries(rule.characterFacts)) {
          if (!isRecord(facts)) continue;
          // 版本规则更具体，后写覆盖公共 legacyFacts 的同名字段。
          out[charId] = Object.assign({}, out[charId] || {}, facts);
        }
      }
    }
    return out;
  }

  /**
   * 把旧档里的 flag 线索补成统一生死记录。
   * 只处理“还没这条记录”的人物：已记过生死的一根手指不动，死了的更不会被写活。
   * @returns {{applied: string[], skipped: string[]}}
   */
  function applyLegacyFacts(pack, state) {
    const rules = legacyFactRules(pack);
    const applied = [];
    const skipped = [];
    const world = ensureWorld(state);
    for (const [charId, rule] of Object.entries(rules)) {
      const id = canonicalChar(pack, charId);
      if (!id) continue;
      if (world.characters[id]) {
        skipped.push(id);
        continue;
      }
      const opts = { cause: rule.cause || 'legacy', event: rule.event, text: rule.text };
      if (rule.deadIfFlag && state.flags && state.flags[rule.deadIfFlag]) {
        if (markCharacterDead(pack, state, charId, opts)) applied.push(id);
      } else if (rule.aliveIfFlag && state.flags && state.flags[rule.aliveIfFlag]) {
        if (markCharacterAlive(pack, state, charId, opts)) applied.push(id);
      } else {
        skipped.push(id);
      }
    }
    return { applied, skipped };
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
      // 各城货源：库存随存档走，坏数据（非数字 / 负数）不接。
      if (m.markets != null) {
        if (!isRecord(m.markets)) return '存档大地图集市库存（mapState.markets）损坏，无法读取';
        for (const [cityId, book] of Object.entries(m.markets)) {
          if (!isRecord(book)) return `存档集市库存「${cityId}」损坏，无法读取`;
          for (const [item, stock] of Object.entries(book)) {
            if (!isFiniteNumber(stock) || stock < 0) return `存档集市库存「${cityId}.${item}」损坏，无法读取`;
          }
        }
      }
    }
    // NPC / 身份系统字段（V2.1）：只校验存在的，缺失由 ensureNpcState 补齐。
    if (state.tags != null && !isRecord(state.tags)) return '存档行为标签（tags）损坏，无法读取';
    if (state.career != null && typeof state.career !== 'string') return '存档职业（career）损坏，无法读取';
    if (state.careerTrail != null && !Array.isArray(state.careerTrail)) return '存档 NPC 字段「careerTrail」损坏，无法读取';
    if (state.cards != null) {
      if (!isRecord(state.cards)) return '存档技能卡（cards）损坏，无法读取';
      for (const [id, rec] of Object.entries(state.cards)) {
        if (!isRecord(rec) || !isFiniteNumber(rec.day)) return `存档技能卡「${id}」损坏，无法读取`;
      }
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

    /* ---- 统一世界状态（V1）：生死、履历、事实、进度 ---- */
    if (state.world != null) {
      const w = state.world;
      if (!isRecord(w)) return '存档世界状态（world）损坏，无法读取';
      if (!isRecord(w.characters)) return '存档角色生死表（world.characters）损坏，无法读取';
      for (const [id, rec] of Object.entries(w.characters)) {
        if (!isRecord(rec) || typeof rec.alive !== 'boolean') return `存档角色「${id}」的生死记录损坏，无法读取`;
        if (rec.alive === false && rec.diedDay != null && !isFiniteNumber(rec.diedDay)) {
          return `存档角色「${id}」的死亡日期损坏，无法读取`;
        }
      }
      if (!Array.isArray(w.events)) return '存档事件履历（world.events）损坏，无法读取';
      for (const e of w.events) {
        if (!isRecord(e) || typeof e.id !== 'string' || !isFiniteNumber(e.day)) return '存档事件履历条目损坏，无法读取';
        if (e.chars != null && (!Array.isArray(e.chars) || e.chars.some((c) => typeof c !== 'string'))) {
          return '存档事件履历的人物引用损坏，无法读取';
        }
      }
      if (w.facts != null && !isRecord(w.facts)) return '存档世界事实（world.facts）损坏，无法读取';
      if (w.progress != null) {
        const p = w.progress;
        if (!isRecord(p) || typeof p.stage !== 'string' || !isFiniteNumber(p.stageIndex)) {
          return '存档剧情进度（world.progress）损坏，无法读取';
        }
        if (p.reached != null && !isRecord(p.reached)) return '存档剧情进度（world.progress.reached）损坏，无法读取';
      }
    }

    // 未结算 / 待展示的挑战：只是标记，结构与节点对得上就行。
    if (state.pendingChallenge != null) {
      const p = state.pendingChallenge;
      if (!isRecord(p) || typeof p.nodeId !== 'string' || !Number.isInteger(p.index) || typeof p.correct !== 'boolean') {
        return '存档待结算挑战（pendingChallenge）损坏，无法读取';
      }
    }
    if (state.pendingResult != null) {
      const r = state.pendingResult;
      if (!isRecord(r) || typeof r.nodeId !== 'string' || typeof r.text !== 'string' || typeof r.goto !== 'string') {
        return '存档待展示结果（pendingResult）损坏，无法读取';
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
    if (state.hour != null && (typeof state.hour !== 'number' || !Number.isFinite(state.hour))) {
      return '存档时辰数据损坏，无法读取';
    }

    // 内容版本放在结构之后判：一份坏档先报“哪里坏了”，再谈版本，别拿版本盖住真正的问题。
    // 最早那版 web（formatVersion "1"）的档没有 packVersion：结构已经全过，按同包处理，
    // 再由 legacyFacts / ensure* 把缺的世界状态、时辰、生死补上——不能因为缺版本号就整份丢掉。
    if (!gotPack && !legacyFormat) {
      return `存档缺少内容包版本，无法判断是否可迁移（当前内容包 v${expectedPack || '未知'}）`;
    }
    if (gotPack && gotPack !== expectedPack) {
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
    // 世界状态同理：老档没有 world 就从零补，已有的一根手指都不动。
    ensureWorld(state);
    // 时辰只有 state.hour 一个权威：旧档只存了“上午”这种标签时按标签还原，
    // 两者都有时以 hour 为准把标签写回一致，免得剧情与地图各走一套时间。
    if (state.hour == null) {
      const byLabel = hourOfTimeLabel(state.time);
      writeHour(state, byLabel == null ? 4 : byLabel);
    } else {
      writeHour(state, state.hour);
    }
    if (state.pendingChallenge === undefined) state.pendingChallenge = null;
    if (state.pendingResult === undefined) state.pendingResult = null;

    // 迁移规则里声明的人物事实：把旧档的 flag 补成统一的生死记录，
    // 这样“匿名/实名”两条旧线索落到同一个角色 id 上。
    // 注意这里不吃 version 条件：旧档只要没有该人物的生死记录就补，
    // 否则同一份内容跨了两版、或版本被改写过，死者会被漏记。
    applyLegacyFacts(pack, state);

    // 迁移完才检查落点：改名映射之后仍然找不到，说明这份档真的读不了。
    if (!pack.nodes.has(state.currentNode)) {
      return `存档停在已删除的节点 "${state.currentNode}"，无法读取`;
    }

    // 落点也得过剧情准入：死人已在场、前提不成立、入口地点不对，
    // 先沿节点自带 fallback 改道；没有命路宁可不读，也不把死人拉回现场。
    const landing = resolveSaveLanding(pack, state, state.currentNode);
    if (!landing.ok) return landing.reason;
    if (landing.redirectedFrom) {
      state.currentNode = landing.nodeId;
      const node = landing.node;
      if (node.chapter != null) state.chapter = node.chapter;
      if (node.location != null) state.location = node.location;
      data.__landing = { from: landing.redirectedFrom, to: landing.nodeId, reason: landing.reason || '' };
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
  SG.writeTimeLabel = writeTimeLabel;
  SG.hourOfTimeLabel = hourOfTimeLabel;
  SG.timeOfHour = timeOfHour;
  SG.TIME_LABEL_HOURS = TIME_LABEL_HOURS;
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
  SG.npcActionOffers = npcActionOffers;
  SG.npcBondsOf = npcBondsOf;
  SG.validateSave = validateSave;
  SG.resolveSaveLanding = resolveSaveLanding;
  SG.applyLegacyFacts = applyLegacyFacts;
  SG.legacyFactRules = legacyFactRules;
  SG.StoryEngine = StoryEngine;
  SG.MAX_BRANCH_HOPS = MAX_BRANCH_HOPS;
  // 统一世界状态（V1）：生死、事实、履历、进度、准入
  SG.emptyWorld = emptyWorld;
  SG.ensureWorld = ensureWorld;
  SG.canonicalChar = canonicalChar;
  SG.characterIsAlive = characterIsAlive;
  SG.characterRecord = characterRecord;
  SG.markCharacterDead = markCharacterDead;
  SG.markCharacterAlive = markCharacterAlive;
  SG.recordWorldEvent = recordWorldEvent;
  SG.hasWorldEvent = hasWorldEvent;
  SG.setWorldFact = setWorldFact;
  SG.reachStage = reachStage;
  SG.stageReached = stageReached;
  SG.stageOrder = stageOrder;
  SG.castOfNode = castOfNode;
  SG.deadCastOf = deadCastOf;
  SG.checkAdmission = checkAdmission;
  SG.writeDayForward = writeDayForward;
  // NPC / 身份系统（V2.1）
  SG.ensureNpcState = ensureNpcState;
  SG.emptyNpcState = emptyNpcState;
  SG.cardName = cardName;
  SG.cardUsability = cardUsability;
  SG.permissionsOf = permissionsOf;
  SG.permissionName = permissionName;
  SG.DISGUISE_TAINT_LIMIT = DISGUISE_TAINT_LIMIT;
})(typeof globalThis !== 'undefined' ? globalThis : this);
