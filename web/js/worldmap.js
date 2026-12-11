/* ============================================================================
 * worldmap.js —— 大地图运行时
 * 规则依据：design/features/world-map/01-design-spec.md
 *
 * 职责：
 *   1. 把 worldmap.json 的据点投到「神州舆图」底图上，画道路、商队、玩家。
 *   2. 处理移动、时辰消耗、据点内的操作（住店/医馆/集市/募兵/攻城/招安/挖掘…）。
 *   3. 商队、山寨、名胜的每日推进与结算。
 *   4. 把结果交给 ui.js 以「结果卡」呈现；本模块不直接碰对话卡 DOM。
 *
 * 边界：
 *   - 不出现任何具体人物（立绘、台词、好感对象）。
 *   - 不实现战斗操作界面，只做判定与文字结果。
 *   - 所有数值读写走 state.vars / state.flags / state.mapState，不另立全局状态。
 * ========================================================================== */
(function (global) {
  'use strict';

  const SG = global.SG || (global.SG = {});

  /* ---------------------------- 常量 ---------------------------- */

  /** 里每时辰。与 worldmap.json 的 speed 对齐，缺省时用这里。 */
  const DEFAULT_SPEED = { road: 9, trail: 6.5, water: 11.5, plank: 4.5 };
  const ROAD_NAMES = { road: '官道', trail: '小道', water: '水路', plank: '栈道' };
  const ROAD_DANGER = { road: 0.08, trail: 0.18, water: 0.10, plank: 0.22 };
  const TYPE_NAMES = { city: '城', manor: '庄', fort: '寨', site: '名胜' };

  /**
   * 序章四档结局对应的落点。键是 ending_rank 的取值（content/story/04_day3.json）。
   * 四处必须各不相同，且都在幽、冀两州之内——结局正文写了人往哪去，就从哪落脚。
   *   桃园四结义：随刘备北上投刘焉 → 蓟（幽州治所）
   *   桃园三结义：独自去过范阳、代郡 → 代郡
   *   关羽为长：入黄巾营寨，冀州腹地 → 巨鹿
   *   独立行事：分粟南行，七日入黄巾营 → 邺城
   */
  const TERMINUS_BY_RANK = {
    桃园四结义: 'ji',
    桃园三结义: 'daijun',
    关羽为长: 'julu',
    独立行事: 'ye',
  };
  /** 没有结局档位时（调试/旧档）的回退落点。 */
  const DEFAULT_TERMINUS = 'zhuojun';

  /* ---------------------------- 小工具 ---------------------------- */

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rnd = () => Math.random();
  const int = (n) => Math.trunc(Number(n) || 0);

  function moneyName() { return '钱'; }

  /** 把 {a,b,li} 的边表建成邻接索引。 */
  function buildAdjacency(roads) {
    const adj = new Map();
    for (const e of roads) {
      if (!adj.has(e.a)) adj.set(e.a, []);
      if (!adj.has(e.b)) adj.set(e.b, []);
      adj.get(e.a).push({ to: e.b, road: e.road, li: e.li });
      adj.get(e.b).push({ to: e.a, road: e.road, li: e.li });
    }
    return adj;
  }

  /* ---------------------------- 引擎 ---------------------------- */

  class WorldMap {
    /**
     * @param {object} opts
     * @param {object} opts.data      worldmap.json
     * @param {object} opts.state     游戏状态（StoryEngine 的 state，共用）
     * @param {object} opts.pack      内容包（要 manifest.variables 做数值截断）
     * @param {function} opts.onResult 结果回调 (result) => void
     */
    constructor(opts) {
      this.data = opts.data;
      this.state = opts.state;
      this.pack = opts.pack;
      this.onResult = opts.onResult || function () {};
      // 有剧情引擎时，抵达的位置与日期交给引擎一次提交（不另设一套日期）
      this.engine = opts.engine || null;
      // 行动批处理：一次行动的全部写入都落在同一份草稿上，成功才整体提交。
      this._batch = null;
      this.timer = 0;

      this.nodes = new Map(this.data.nodes.map((n) => [n.id, n]));
      this.adj = buildAdjacency(this.data.roads || []);
      this.speed = Object.assign({}, DEFAULT_SPEED, this.data.speed || {});
      this.victory = this.data.victory || null;

      this.ensureMapState();
    }

    /* ---------- 状态 ---------- */

    /** 当前全局状态：批处理里是草稿，批处理外是唯一状态对象本身。 */
    _s() {
      return this._batch || this.state;
    }

    /**
     * 一次地图行动 = 一次状态提交。
     * 引擎在时：整段逻辑跑在草稿上，失败（缺钱、缺兵、无路）就整份丢弃，
     * 不会出现“扣了钱没办成事”的半成品；成功才一次写回并通知界面。
     */
    perform(id, arg) {
      const run = () => {
        switch (id) {
          case 'rest': return this.rest();
          case 'heal': return this.heal();
          case 'recruit': return this.recruit();
          case 'scout': return this.scout();
          case 'dig': return this.dig(arg);
          case 'attack': return this.attack(arg);
          case 'suppress': return this.suppress(arg);
          case 'pacify': return this.pacify(arg);
          case 'manor_support': return this.manorSupport(arg);
          case 'escort': return this.escort(arg);
          case 'raid': return this.raid(arg);
          case 'travel': return this.travel(arg && arg.to, arg);
          case 'trade': return this.trade(arg && arg.node, arg && arg.item, arg && arg.qty, !!(arg && arg.buy));
          default: return { ok: false, reason: `未知行动：${id}` };
        }
      };
      if (!this.engine || typeof this.engine.mutate !== 'function') return run();

      const prev = this._batch;
      let out = null;
      const res = this.engine.mutate((draft) => {
        this._batch = draft;
        try {
          out = run();
        } finally {
          this._batch = prev;
        }
        if (out && out.ok === false) return { error: out.reason || '做不到', code: 'blocked' };
        return { data: out };
      });
      if (!res.ok) return { ok: false, reason: res.error, code: res.code };
      return out || { ok: true };
    }

    /**
     * 地图状态放在 state.mapState：
     *   node      玩家当前所在据点
     *   caravans  商队数组
     *   buffs     已获得的战略物被动（kind 列表）
     *   digged    已挖过的名胜 id
     *   wins      已归附的城 id
     *   markets   各城货源 { 城 id: { 货 id: 存量 } }——库存跟人走，随存档读回
     */
    ensureMapState() {
      const s = this._s();
      if (!s.mapState || typeof s.mapState !== 'object') {
        s.mapState = {};
      }
      const m = s.mapState;
      if (!m.node || !this.nodes.has(m.node)) {
        m.node = this.startNodeOf();
      }
      if (!Array.isArray(m.caravans)) m.caravans = this.spawnCaravans();
      if (!Array.isArray(m.buffs)) m.buffs = [];
      if (!Array.isArray(m.digged)) m.digged = [];
      if (!Array.isArray(m.wins)) m.wins = [];
      if (!m.markets || typeof m.markets !== 'object' || Array.isArray(m.markets)) m.markets = {};
      this.seedMarkets(m.markets);
      if (typeof m.startedDay !== 'number') m.startedDay = this._s().day || 1;
      return m;
    }

    /** 货源补底：只补没记过的货，已有存量（买过卖过、被山寨劫过）一根手指不动。 */
    seedMarkets(markets) {
      for (const n of this.data.nodes) {
        if (!Array.isArray(n.products) || !n.products.length) continue;
        const own = markets[n.id] || (markets[n.id] = {});
        for (const p of n.products) {
          if (typeof own[p.item] === 'number' && Number.isFinite(own[p.item])) continue;
          own[p.item] = Math.max(0, int(p.stock));
        }
      }
      return markets;
    }

    mapState() { return this.ensureMapState(); }

    /** 序章结局落在哪个据点出发。 */
    startNodeOf() {
      const rank = this._s().vars && this._s().vars.ending_rank;
      const id = TERMINUS_BY_RANK[rank] || DEFAULT_TERMINUS;
      return this.nodes.has(id) ? id : this.data.nodes[0].id;
    }

    here() { return this.nodes.get(this.mapState().node); }

    /** 某个据点的动态状态（城是否已归附等）。 */
    nodeState(id) {
      const n = this.nodes.get(id);
      if (!n) return null;
      const m = this.mapState();
      const out = Object.assign({}, n);
      if (n.type === 'city') {
        out.owner = m.wins.includes(id) ? 'player' : (n.owner || 'han');
        out.garrison = this.garrisonOf(id);
      }
      if (n.type === 'fort') {
        out.threat = this.threatOf(id);
        out.owned = !!(this._s().flags && this._s().flags['fort_owned_' + id]);
      }
      if (n.type === 'site') {
        out.dug = m.digged.includes(id);
        out.revealed = this.isRevealed(n);
      }
      return out;
    }

    /* ---------- 数值 ---------- */

    num(key, fallback) {
      const vars = this._s().vars;
      const v = vars ? vars[key] : null;
      return typeof v === 'number' && Number.isFinite(v) ? v : (fallback || 0);
    }

    /** 走 addVar 的同一套截断规则，保证与内容包一致。 */
    change(key, delta) {
      const def = this.pack && this.pack.variables ? this.pack.variables.get(key) : null;
      const cur = this.num(key, 0);
      let next = cur + (Number(delta) || 0);
      if (def) {
        if (def.min != null) next = Math.max(Number(def.min), next);
        if (def.max != null) next = Math.min(Number(def.max), next);
      }
      next = Math.round(next * 100) / 100;
      if (next === cur) return 0;
      this._s().vars[key] = next;
      return next - cur;
    }

    /* ---------- 兵粮/血条派生 ---------- */

    garrisonOf(id) {
      const n = this.nodes.get(id);
      if (!n) return 0;
      const bump = this.intFlag('garrison_bump_' + id);
      return Math.max(1, int(n.garrison) + bump);
    }

    threatOf(id) {
      const n = this.nodes.get(id);
      if (!n) return 1;
      return clamp(int(this.intFlag('fort_threat_' + id)) || int(n.threat) || 1, 1, 5);
    }

    intFlag(key) {
      const flags = this._s().flags;
      const v = flags ? flags[key] : null;
      return typeof v === 'number' ? v : 0;
    }

    setFlagNum(key, v) {
      const s = this._s();
      if (!s.flags) s.flags = {};
      s.flags[key] = int(v);
    }

    /** 名胜的被动加成总和，用百分比小数返回。 */
    buffBonus(kind) {
      const m = this.mapState();
      let total = 0;
      for (const b of m.buffs) if (b.kind === kind) total += b.amount || 0;
      return total;
    }

    /** 我军势：兵力 × (1 + 名望/200) × (1 + 军阵加成)。 */
    ourStrength() {
      const troops = this.num('troops', 0);
      const prestige = this.num('prestige', 0);
      const bonus = 1 + this.buffBonus('formation');
      return Math.max(1, troops * (1 + prestige / 200) * bonus);
    }

    /* ---------- 时间 ---------- */

    /** 推进时辰并做跨日结算，返回结算摘要。 */
    passTime(hours) {
      const crossed = SG.advanceHours ? SG.advanceHours(this._s(), hours) : 0;
      const summary = { hours: int(hours), crossedDays: crossed, notices: [] };
      for (let i = 0; i < crossed; i++) {
        this.dailyTick(summary.notices);
      }
      return summary;
    }

    /**
     * 抵达：位置与时间一次写清。
     * 有引擎就把「所在据点 + state.day/hour」交给引擎的 arrive() 一笔提交，
     * 没有引擎（单测 / 离线工具）才退回 advanceHours——日期始终只有 state.day 一个来源。
     */
    arrive(toId, hours) {
      let crossed = 0;
      if (this._batch) {
        // 批处理里：位置与时间写在同一份草稿上，等整段行动成功后一起提交。
        const s = this._s();
        if (!s.mapState || typeof s.mapState !== 'object') s.mapState = {};
        s.mapState.node = String(toId);
        crossed = SG.advanceHours ? SG.advanceHours(s, hours) : 0;
      } else if (this.engine && typeof this.engine.arrive === 'function') {
        const res = this.engine.arrive({ mapNode: toId, hours });
        if (!res || !res.ok) return { hours: int(hours), crossedDays: 0, notices: [], error: (res && res.error) || '抵达失败' };
        crossed = Number(res.crossed) || 0;
      } else {
        this.mapState().node = toId;
        crossed = SG.advanceHours ? SG.advanceHours(this.state, hours) : 0;
      }
      const notices = [];
      for (let i = 0; i < crossed; i++) this.dailyTick(notices);
      return { hours: int(hours), crossedDays: crossed, notices };
    }

    /* ---------- 进出场 ---------- */

    /** 进入舆图：动画只在这时才开始跑，退出即停。 */
    enter() {
      this._alive = true;
      if (this.timer) return this;
      this.timer = setInterval(() => {
        if (!this._alive) return;
        if (typeof this.onFrame === 'function') this.onFrame();
      }, 1000);
      return this;
    }

    /** 退出舆图：停掉动画/定时器，别让它在后台继续烧帧。 */
    exit() {
      this._alive = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = 0;
      }
      return this;
    }

    /** 一日结束的固定结算：恶名衰减、粮草、商队、山寨。 */
    dailyTick(notices) {
      // 1. 恶名衰减
      const infamy = this.num('infamy', 0);
      if (infamy > 0) this.change('infamy', -1);

      // 2. 粮草消耗：每 100 兵每日 1 粮
      const troops = this.num('troops', 0);
      const provisions = this.num('provisions', 0);
      if (troops > 0) {
        const need = Math.max(1, Math.ceil(troops / 100));
        const eat = Math.min(provisions, need);
        if (eat > 0) this.change('provisions', -eat);
        if (eat < need) {
          const lost = Math.ceil(troops * 0.05);
          this.change('troops', -lost);
          this.change('prestige', -1);
          notices.push(`断粮：逃散 ${lost} 兵，名望 −1`);
        }
      }

      // 3. 商队前进
      this.moveCaravans(notices);

      // 4. 山寨
      this.tickForts(notices);
    }

    /* ---------- 移动 ---------- */

    /** 从当前据点出发，算出到邻点的时辰消耗。规则由引擎给，这里只问一句。 */
    travelCost(fromId, edge) {
      const cost = SG.travelHours
        ? SG.travelHours(edge.li, edge.road, { speed: this.speed, horseBonus: this.buffBonus('horse') })
        : Math.max(1, Math.ceil(edge.li / (this.speed[edge.road] || DEFAULT_SPEED.road)));
      return cost;
    }

    /** 当前据点的可去之处。 */
    destinations() {
      const from = this.mapState().node;
      const list = (this.adj.get(from) || []).map((e) => {
        const target = this.nodes.get(e.to);
        return {
          id: e.to,
          name: target ? target.name : e.to,
          type: target ? target.type : '',
          typeName: target ? TYPE_NAMES[target.type] || '' : '',
          road: e.road,
          roadName: ROAD_NAMES[e.road] || e.road,
          li: e.li,
          hours: this.travelCost(from, e),
        };
      });
      list.sort((a, b) => a.hours - b.hours);
      return list;
    }

    /**
     * 移动到邻点。急行军折 30% 时辰、每时辰扣 1 血。
     * 返回 { ok, reason, result }。
     */
    travel(toId, opts) {
      const options = opts || {};
      const from = this.mapState().node;
      const edge = (this.adj.get(from) || []).find((e) => e.to === toId);
      if (!edge) return { ok: false, reason: '没有直通的路' };

      const target = this.nodes.get(toId);
      if (!target) return { ok: false, reason: '据点不存在' };

      // 宵禁时进城 → 允许到达，但设施关闭，由 UI 提示
      let hours = this.travelCost(from, edge);
      const forced = !!options.forced;
      if (forced) {
        // 急行军折 30% 时辰（规则同样由引擎算），每省下 1 个时辰扣 1 血
        const after = SG.travelHours
          ? SG.travelHours(edge.li, edge.road, { speed: this.speed, horseBonus: this.buffBonus('horse'), forced: true })
          : Math.max(1, Math.round(hours * 0.7));
        const bite = hours - after;
        this.change('hp', -bite);
        hours = after;
      }

      // 野外遭遇判定（到点之前）
      const encounter = this.rollEncounter(edge.road, forced);

      // 抵达：位置 + 时间一笔提交（有引擎时走 engine.arrive）
      const summary = this.arrive(toId, hours);
      const lines = [`从${this.nodes.get(from).name}出发，走了 ${hours} 个时辰（${ROAD_NAMES[edge.road]} ${edge.li} 里）。`];
      if (forced) lines.push('急行军，人马俱疲，血条下降。');
      for (const n of summary.notices) lines.push(n);

      // 遭遇战结果
      let dead = false;
      if (encounter.hit) {
        const fight = this.resolveFieldBattle(encounter.threat);
        lines.push(fight.text);
        dead = this.num('hp', 0) <= 0;
      }

      const arrived = this.nodes.get(toId);
      lines.push(`到${arrived.name}。${SG.timeLabel ? SG.timeLabel(this._s()) : ''}`);

      const result = {
        title: `行至${arrived.name}`,
        lines,
        dead,
        kind: 'travel',
      };
      this.onResult(result);
      return { ok: true, result, dead };
    }

    /** 野外遭遇：返回 { hit, threat, kind }。 */
    rollEncounter(road, forced) {
      const danger = (ROAD_DANGER[road] || 0.1) * (1 + this.num('infamy', 0) / 100);
      const curfew = SG.isCurfew && SG.isCurfew(this.state) ? 2 : 1;
      const p = clamp(danger * curfew * (forced ? 1.3 : 1), 0, 0.85);
      if (rnd() >= p) return { hit: false };
      const roll = rnd();
      const kind = roll < 0.6 ? 'bandit' : roll < 0.85 ? 'beast' : 'patrol';
      const threat = kind === 'bandit' ? 2 + Math.floor(rnd() * 3)
        : kind === 'beast' ? 1 + Math.floor(rnd() * 2)
          : 2 + Math.floor(rnd() * 2);
      return { hit: true, threat, kind };
    }

    /** 野外二态战斗。返回 { win, text }。 */
    resolveFieldBattle(threat) {
      const ours = this.ourStrength();
      const theirs = threat * (1 + this.num('infamy', 0) / 100) * 10;
      const p = ours / (ours + theirs);
      const win = rnd() < p;

      if (win) {
        const hpLoss = 5 + threat;
        const troopLoss = Math.ceil(this.num('troops', 0) * 0.05);
        this.change('hp', -hpLoss);
        this.change('troops', -troopLoss);
        this.change('prestige', 2);
        this.change('gold', threat * 3);
        return {
          win: true,
          text: `遭遇恶战。你胜了：血条 −${hpLoss}，折兵 ${troopLoss}，名望 +2，得钱 ${threat * 3}。`,
        };
      }

      // 战败：自己出钱求对方饶命（用户裁决 D3，取代旧"且战且退"）。
      // 求饶成功率随钱财充足而升高、随威胁升高而降低；失败则血条归零 → 死局。
      // 不做"被俘"中间态，也不引入赎身 NPC 谈判链。
      const gold = this.num('gold', 0);
      const ransom = threat * 8; // 求饶要价
      const payoff = Math.min(gold, ransom);
      const pMercy = clamp(0.35 + payoff / (ransom * 2) - threat * 0.03, 0.15, 0.9);
      const spared = rnd() < pMercy;
      if (spared) {
        // 饶命成功：钱被夺走大半，保留残血（轻伤），折兵。
        const troopLoss = Math.ceil(this.num('troops', 0) * 0.15);
        this.change('gold', -payoff);
        this.change('troops', -troopLoss);
        this.change('hp', -(3 + threat));
        return {
          win: false,
          text: `力不能敌，你捧出 ${payoff} 钱求饶，对方收钱放你一命：失钱 ${payoff}，折兵 ${troopLoss}，血条 −${3 + threat}。`,
        };
      }
      // 求饶失败：当场身死。血条归零交给上层统一的死局出口。
      this.change('gold', -payoff);
      this.change('hp', -(this.num('hp', 0) + 1)); // 确保归零
      return {
        win: false,
        text: `你出钱求饶，对方却不肯留命：失钱 ${payoff}，身死。`,
      };
    }

    /* ---------- 城 ---------- */

    /** 买价：base × (1 + demand/(stock+10))。 */
    priceBuy(entry) {
      const base = 10;
      return Math.max(1, Math.round(base * (1 + entry.demand / (entry.stock + 10))));
    }

    /** 卖价：base × (0.6 + stock/(stock+demand+10))。 */
    priceSell(entry) {
      const base = 10;
      return Math.max(1, Math.round(base * (0.6 + entry.stock / (entry.stock + entry.demand + 10))));
    }

    /**
     * 据点商品表：每项带当前库存（存在 state.mapState.markets，随存档走），价格按库存实时算。
     */
    productsOf(id) {
      const n = this.nodes.get(id);
      if (!n || !Array.isArray(n.products)) return [];
      const book = this.mapState().markets[id] || {};
      return n.products.map((p) => {
        const base = Math.max(0, int(p.stock));
        return {
          item: p.item,
          demand: Math.max(0, int(p.demand)),
          get stock() {
            return typeof book[p.item] === 'number' && Number.isFinite(book[p.item]) ? book[p.item] : base;
          },
          set stock(v) {
            book[p.item] = Math.max(0, int(v));
          },
        };
      });
    }

    /** 按州把某类据点的库存打折（山寨劫掠用）：走同一本账，不碰静态内容。 */
    shrinkStock(province, ratio) {
      for (const c of this.data.nodes) {
        if (c.type !== 'city' || c.province !== province) continue;
        for (const entry of this.productsOf(c.id)) {
          entry.stock = Math.max(0, Math.round(entry.stock * ratio));
        }
      }
    }

    /** 玩家身上某件货物的数量。粮属于军需，走 provisions；其余走 state.items。 */
    stockOf(item) {
      if (item === 'grain') return this.num('provisions', 0);
      const items = this._s().items || {};
      return Math.max(0, int(items[item]));
    }

    /** 收发货物：粮换军需，其余记到 state.items（与剧情里的 addItem 同一本账）。 */
    addStock(item, n) {
      if (item === 'grain') {
        this.change('provisions', n * 5);
        return;
      }
      const s = this._s();
      if (!s.items) s.items = {};
      const cur = Math.max(0, int(s.items[item]));
      s.items[item] = Math.max(0, cur + n);
    }

    trade(id, item, qty, buy) {
      const list = this.productsOf(id);
      const entry = list.find((p) => p.item === item);
      if (!entry) return { ok: false, reason: '此地不卖这个' };
      const n = Math.max(1, int(qty));
      const unit = buy ? this.priceBuy(entry) : this.priceSell(entry);
      const total = unit * n;

      if (buy) {
        if (this.num('gold', 0) < total) return { ok: false, reason: `钱不够，需要 ${total}` };
        if (entry.stock < n) return { ok: false, reason: `存货只剩 ${entry.stock}` };
        this.change('gold', -total);
        entry.stock -= n;
        this.addStock(item, n);
        return { ok: true, text: `买入 ${item === 'grain' ? n * 5 + ' 粮草' : n + ' 件'}，花 ${total} 钱。` };
      }

      // 卖：必须有货。粮走 provisions，其余走 state.items，两者之前是两套数，不能混着判。
      const have = this.stockOf(item);
      if (have < n) return { ok: false, reason: `你只有 ${have} 可卖` };
      this.change('gold', total);
      entry.stock += n;
      this.addStock(item, -n);
      return { ok: true, text: `卖出 ${item === 'grain' ? n * 5 + ' 粮草' : n + ' 件'}，得 ${total} 钱。` };
    }

    /** 城内设施：住店。 */
    rest() {
      if (this.num('gold', 0) < 3) return { ok: false, reason: '钱不够' };
      this.change('gold', -3);
      this.change('hp', 30);
      this.passTime(4);
      return { ok: true, text: '歇了半日。血条 +30，花 3 钱。', hours: 4 };
    }

    heal() {
      if (this.num('gold', 0) < 5) return { ok: false, reason: '钱不够' };
      this.change('gold', -5);
      this.change('hp', 20);
      return { ok: true, text: '医馆敷了药。血条 +20，花 5 钱。' };
    }

    /** 募兵：2 钱一兵，上限 = 名望 × 2。 */
    recruit() {
      const cap = this.num('prestige', 0) * 2;
      const cur = this.num('troops', 0);
      const room = Math.floor(cap - cur);
      if (room <= 0) return { ok: false, reason: `名望只够养 ${Math.floor(cap)} 兵，先攒名望` };
      const afford = Math.floor(this.num('gold', 0) / 2);
      const n = Math.min(room, afford, 20);
      if (n <= 0) return { ok: false, reason: '钱不够募兵' };
      this.change('gold', -n * 2);
      this.change('troops', n);
      return { ok: true, text: `募得 ${n} 兵，花 ${n * 2} 钱。`, troops: n };
    }

    /** 打探消息：花 1 钱，揭示附近隐藏名胜。 */
    scout() {
      if (this.num('gold', 0) < 1) return { ok: false, reason: '钱不够' };
      this.change('gold', -1);
      const here = this.mapState().node;
      const found = [];
      for (const n of this.data.nodes) {
        if (n.type !== 'site' || !n.hidden) continue;
        if (this.isRevealed(n)) continue;
        const near = (this.adj.get(here) || []).some((e) => e.to === n.id);
        if (near || rnd() < 0.35) {
          this.mapState().digged && null;
          this.reveal(n);
          found.push(n.name);
        }
      }
      return {
        ok: true,
        text: found.length ? `打听到：${found.join('、')}。` : '没打听到有用的消息。',
        found,
      };
    }

    /* ---------- 名胜 ---------- */

    isRevealed(n) {
      if (!n.hidden) return true;
      const flags = this._s().flags || {};
      const flag = flags['site_known_' + n.id];
      if (flag) return true;
      const cond = n.unlockIf;
      if (!cond) return true;
      if (cond.var && cond.gte != null && this.num(cond.var, 0) >= cond.gte) return true;
      return false;
    }

    reveal(n) {
      const s = this._s();
      if (!s.flags) s.flags = {};
      s.flags['site_known_' + n.id] = true;
    }

    /** 挖掘名胜：3 时辰，血条 −5，20% 陷阱 −15。 */
    dig(id) {
      const n = this.nodes.get(id || this.mapState().node);
      if (!n || n.type !== 'site') return { ok: false, reason: '这里没有可挖的东西' };
      const m = this.mapState();
      if (m.digged.includes(n.id)) return { ok: false, reason: '这里已经挖过了' };
      if (!this.isRevealed(n)) return { ok: false, reason: '你还没听说过这个地方' };

      this.change('hp', -5);
      this.passTime(3);
      const lines = ['掘了三时辰，血条 −5。'];

      const trapped = rnd() < 0.2;
      if (trapped) {
        this.change('hp', -15);
        lines.push('土里塌下一角，血条又 −15。');
      }
      if (this.num('hp', 0) <= 0) {
        lines.push('你倒在坑边，再没起来。');
        const result = { title: '死局', lines, dead: true, kind: 'dig' };
        this.onResult(result);
        return { ok: true, dead: true, result };
      }

      m.digged.push(n.id);
      const loot = n.loot || { kind: 'medicine', text: '古方残卷' };
      this.applyLoot(loot, lines);

      const result = { title: `挖出${loot.text}`, lines, kind: 'dig' };
      this.onResult(result);
      return { ok: true, result };
    }

    applyLoot(loot, lines) {
      const m = this.mapState();
      switch (loot.kind) {
        case 'formation':
          m.buffs.push({ kind: 'formation', amount: 0.1, text: loot.text });
          lines.push(`军势 +10%（永久）。`);
          break;
        case 'iron':
          m.buffs.push({ kind: 'iron', amount: 0.2, text: loot.text });
          lines.push('本州各城产出 +20%（永久）。');
          break;
        case 'horse':
          m.buffs.push({ kind: 'horse', amount: 0.15, text: loot.text });
          lines.push('赶路省时 15%（永久）。');
          break;
        case 'medicine':
          m.buffs.push({ kind: 'medicine', amount: 10, text: loot.text });
          this.change('hp', 15);
          lines.push('血条 +15，上限提高 10。');
          break;
        case 'logistics':
          m.buffs.push({ kind: 'logistics', amount: 0.2, text: loot.text });
          lines.push('粮草消耗 −20%（永久）。');
          break;
        default:
          m.buffs.push({ kind: 'blessing', amount: 0, text: loot.text });
          lines.push('得一件旧物，记在心里。');
      }
    }

    /* ---------- 攻城 ---------- */

    /** 攻打一座城。返回结果卡数据。 */
    attack(id) {
      const n = this.nodeState(id);
      if (!n || n.type !== 'city') return { ok: false, reason: '这里不是城' };
      if (n.owner === 'player') return { ok: false, reason: '此城已归附' };
      const troops = this.num('troops', 0);
      if (troops < 20) return { ok: false, reason: '兵力不足 20，不成军势' };

      const ours = this.ourStrength();
      const theirs = n.garrison * 1.2;
      const p = ours / (ours + theirs);
      const win = rnd() < p;

      const lines = [`你以 ${troops} 兵攻${n.name}（守军 ${n.garrison}）。`];
      let dead = false;

      if (win) {
        const loss = Math.ceil(troops * 0.15);
        this.change('troops', -loss);
        this.change('provisions', -10);
        this.change('prestige', 8);
        this.change('infamy', 2);
        this.mapState().wins.push(id);
        lines.push(`城破。折兵 ${loss}，耗粮 10，名望 +8，恶名 +2。`);
        lines.push(`${n.name}归附。`);
        // 其余城警觉
        for (const other of this.data.nodes) {
          if (other.type !== 'city' || other.id === id) continue;
          this.setFlagNum('garrison_bump_' + other.id, this.intFlag('garrison_bump_' + other.id) + 5);
        }
        lines.push('其余各城闻讯增兵。');
      } else {
        const loss = Math.ceil(troops * 0.25);
        this.change('troops', -loss);
        this.change('hp', -25);
        this.change('provisions', -5);
        this.change('prestige', -3);
        lines.push(`城未下。折兵 ${loss}，血条 −25，耗粮 5，名望 −3。`);
        dead = this.num('hp', 0) <= 0;
        if (dead) lines.push('你伤重不治。');
      }

      const result = {
        title: win ? `${n.name}易主` : `${n.name}未下`,
        lines,
        dead,
        kind: 'attack',
        win,
      };
      this.onResult(result);
      const victory = this.checkVictory();
      if (victory) this.onResult(victory);
      return { ok: true, result, dead };
    }

    /** 幽州 6 城归附即胜。 */
    checkVictory() {
      const vic = this.victory;
      if (!vic || !Array.isArray(vic.cities)) return null;
      if (this._s().flags && this._s().flags['victory_reached']) return null;
      const wins = this.mapState().wins;
      const owned = vic.cities.filter((id) => wins.includes(id));
      if (owned.length < (vic.need || 6)) return null;
      if (!this._s().flags) this._s().flags = {};
      this._s().flags['victory_reached'] = true;
      const names = owned.map((id) => (this.nodes.get(id) || {}).name || id);
      return {
        title: '幽州已定',
        lines: [
          `${owned.length} 城归附：${names.join('、')}。`,
          '幽州八城，已取其大半。',
          `名望 ${this.num('prestige', 0)}，兵力 ${this.num('troops', 0)}，粮草 ${this.num('provisions', 0)}。`,
          '你可以继续走，也可以就此收手。',
        ],
        kind: 'victory',
        important: true,
      };
    }

    /* ---------- 山寨 ---------- */

    /** 剿寨。 */
    suppress(id) {
      const n = this.nodeState(id);
      if (!n || n.type !== 'fort') return { ok: false, reason: '这里不是寨' };
      const threat = n.threat;
      const need = threat * 30;
      if (this.num('troops', 0) < need) {
        return { ok: false, reason: `兵力不足，需 ${need}` };
      }
      const ours = this.ourStrength();
      const theirs = threat * 25;
      const win = rnd() < ours / (ours + theirs);
      const lines = [`你以 ${this.num('troops', 0)} 兵攻寨（威胁 ${threat}）。`];

      if (win) {
        const gain = threat * 5;
        this.change('prestige', 5);
        this.change('infamy', 1);
        this.change('provisions', gain);
        this.setFlagNum('fort_cleared_' + id, this._s().day || 1);
        this.setFlagNum('fort_threat_' + id, 0);
        lines.push(`寨破。名望 +5，恶名 +1，缴粮 ${gain}。`);
      } else {
        const loss = Math.ceil(this.num('troops', 0) * 0.2);
        this.change('troops', -loss);
        this.change('hp', -20);
        lines.push(`攻不下。折兵 ${loss}，血条 −20。`);
      }
      const dead = this.num('hp', 0) <= 0;
      const result = { title: win ? '寨已破' : '寨未破', lines, dead, kind: 'suppress', win };
      this.onResult(result);
      return { ok: true, result, dead };
    }

    /** 招安条件检查，返回 { ok, unmet: [] }。 */
    canPacify(id) {
      const n = this.nodeState(id);
      if (!n || n.type !== 'fort') return { ok: false, unmet: ['不是山寨'] };
      const threat = n.threat;
      const unmet = [];
      const prestige = this.num('prestige', 0);
      const infamy = this.num('infamy', 0);
      const gold = this.num('gold', 0);
      const prov = this.num('provisions', 0);

      const needPrestige = threat * 15;
      const needGold = threat * 20;
      const needProv = threat * 10;

      if (prestige < needPrestige) unmet.push(`名望 ${prestige}，需 ${needPrestige}`);
      if (infamy > 20) unmet.push(`恶名 ${infamy}，须 ≤ 20`);
      if (gold < needGold) unmet.push(`钱 ${gold}，需 ${needGold}`);
      if (prov < needProv) unmet.push(`粮草 ${prov}，需 ${needProv}`);
      if (n.special) {
        const cond = n.special;
        if (cond.var && cond.gte != null && this.num(cond.var, 0) < cond.gte) {
          unmet.push(`${cond.text}（${cond.var} 需 ${cond.gte}）`);
        }
      }
      const cd = this.intFlag('fort_pacify_cd_' + id);
      if (cd && (this._s().day || 1) < cd) {
        unmet.push(`招安冷却至第 ${cd} 日`);
      }
      return { ok: unmet.length === 0, unmet, threat, needPrestige, needGold, needProv };
    }

    pacify(id) {
      const chk = this.canPacify(id);
      if (!chk.ok) return { ok: false, reason: chk.unmet.join('；'), unmet: chk.unmet };
      const n = this.nodeState(id);
      const threat = n.threat;
      this.change('gold', -(threat * 20));
      this.change('provisions', -(threat * 10));
      this.change('troops', n.recruits || threat * 20);
      this.change('prestige', 10);
      this.change('infamy', 3);
      this.setFlagNum('fort_owned_' + id, 1);
      const result = {
        title: '寨众归心',
        lines: [
          `以钱 ${threat * 20}、粮草 ${threat * 10} 说动寨众。`,
          `得兵 ${n.recruits || threat * 20}，名望 +10，恶名 +3。`,
          '这处山寨从此听你号令。',
        ],
        kind: 'pacify',
        win: true,
      };
      this.onResult(result);
      return { ok: true, result };
    }

    /** 每日山寨推进：刷新、涨威胁、劫掠。 */
    tickForts(notices) {
      const day = this._s().day || 1;
      for (const n of this.data.nodes) {
        if (n.type !== 'fort') continue;
        if (this._s().flags && this._s().flags['fort_owned_' + n.id]) continue;

        const clearedDay = this.intFlag('fort_cleared_' + n.id);
        if (clearedDay) {
          // 已剿：30 日内不刷新，之后按概率再生
          if (day - clearedDay < 30) continue;
          if (rnd() < 0.06) {
            this.setFlagNum('fort_cleared_' + n.id, 0);
            this.setFlagNum('fort_threat_' + n.id, 1);
            notices.push(`${n.name}又聚起了人。`);
          }
          continue;
        }

        // 威胁度每 15 日 +1
        if (day % 15 === 0) {
          const t = this.threatOf(n.id);
          if (t < 5) this.setFlagNum('fort_threat_' + n.id, t + 1);
        }
        // 劫掠
        const t = this.threatOf(n.id);
        if (rnd() < t * 0.01) {
          notices.push(`${n.name}下山劫掠。`);
          // 该州各城库存 −10%（只动存档里的货源，不改静态表）
          this.shrinkStock(n.province, 0.9);
        }
      }
    }

    /* ---------- 田庄 ---------- */

    /** 田庄好感（存在 flags 里，随存档走）。 */
    supportOf(id) {
      return this.intFlag('manor_support_' + id);
    }

    /**
     * 拜访田庄：一次拿一份人情。好感隔日才回，不能反复刷。
     * 好感越高，施舍的粮越多；满 3 之后再访，庄主改送你一份礼物。
     */
    manorSupport(id) {
      const n = this.nodeState(id || this.mapState().node);
      if (!n || n.type !== 'manor') return { ok: false, reason: '这里不是田庄' };
      const day = this._s().day || 1;
      const last = this.intFlag('manor_visit_day_' + n.id);
      if (last === day) return { ok: false, reason: '今日已经拜访过了' };

      const before = this.supportOf(n.id);
      const support = Math.min(3, before + 1);
      this.setFlagNum('manor_support_' + n.id, support);
      this.setFlagNum('manor_visit_day_' + n.id, day);
      this.change('prestige', 1);
      this.passTime(2);

      const lines = [`在${n.name}坐了两个时辰，庄主留了一顿饭。`, '名望 +1。'];
      if (support >= 3) {
        if (!this.intFlag('manor_gift_' + n.id)) {
          this.setFlagNum('manor_gift_' + n.id, 1);
          this.change('provisions', 20);
          lines.push('庄主认了你这号人，赠粮 20。');
        } else {
          this.change('provisions', 10);
          lines.push('熟人待遇，赠粮 10。');
        }
      } else {
        this.change('provisions', 5);
        lines.push('临行塞了 5 粮。');
      }

      const result = {
        title: `拜访${n.name}`,
        lines,
        kind: 'manor',
        support,
      };
      this.onResult(result);
      return { ok: true, result, support };
    }

    /* ---------- 商队 ---------- */

    spawnCaravans() {
      const list = [];
      const byProvince = new Map();
      for (const n of this.data.nodes) {
        if (n.type !== 'city') continue;
        if (!byProvince.has(n.province)) byProvince.set(n.province, []);
        byProvince.get(n.province).push(n.id);
      }
      let i = 0;
      for (const [province, cities] of byProvince) {
        if (cities.length < 2) continue;
        const route = cities.slice(0, 3);
        list.push({
          id: 'caravan_' + (++i),
          province,
          route,
          pos: route[0],
          cargo: 20 + Math.floor(rnd() * 30),
          guard: 5 + Math.floor(rnd() * 10),
        });
      }
      return list;
    }

    moveCaravans(notices) {
      const m = this.mapState();
      for (const c of m.caravans) {
        const idx = c.route.indexOf(c.pos);
        if (idx < 0) { c.pos = c.route[0]; continue; }
        c.pos = c.route[(idx + 1) % c.route.length];
      }
    }

    /** 护商：与商队同据点时可用。 */
    escort(caravanId) {
      const m = this.mapState();
      const c = m.caravans.find((x) => x.id === caravanId);
      if (!c) return { ok: false, reason: '没有这支商队' };
      const here = m.node;
      const idx = c.route.indexOf(here);
      if (idx < 0 || c.pos !== here) return { ok: false, reason: '商队不在此处' };
      const payoff = c.cargo * 2;
      this.change('gold', payoff);
      this.change('prestige', 3);
      // 护到下一站
      c.pos = c.route[(idx + 1) % c.route.length];
      return { ok: true, text: `护送商队到下一站。名望 +3，得钱 ${payoff}。` };
    }

    /** 劫商：兵力需达护卫两倍。 */
    raid(caravanId) {
      const m = this.mapState();
      const c = m.caravans.find((x) => x.id === caravanId);
      if (!c) return { ok: false, reason: '没有这支商队' };
      if (c.pos !== m.node) return { ok: false, reason: '商队不在此处' };
      if (this.num('troops', 0) < c.guard * 2) {
        return { ok: false, reason: `兵力不足，需 ${c.guard * 2}` };
      }
      const take = c.cargo * 4;
      this.change('gold', take);
      this.change('infamy', 10);
      c.cargo = Math.max(1, Math.round(c.cargo / 2));
      // 该州各城增兵
      for (const n of this.data.nodes) {
        if (n.type !== 'city' || n.province !== c.province) continue;
        this.setFlagNum('garrison_bump_' + n.id, this.intFlag('garrison_bump_' + n.id) + 3);
      }
      return { ok: true, text: `劫得 ${take} 钱。恶名 +10，${c.province}各城增兵。` };
    }

    /** 当前据点能做的全部操作，供 UI 渲染按钮。 */
    actionsAt(id) {
      const n = this.nodeState(id || this.mapState().node);
      if (!n) return [];
      const acts = [];
      if (n.type === 'city') {
        const owned = n.owner === 'player';
        acts.push({ id: 'rest', label: '住店', hint: '3 钱 · 血条 +30 · 过 4 时辰' });
        acts.push({ id: 'heal', label: '医馆', hint: '5 钱 · 血条 +20' });
        acts.push({ id: 'market', label: '集市', hint: '买卖货物' });
        acts.push({ id: 'recruit', label: '募兵', hint: '2 钱一兵 · 受名望限制' });
        acts.push({ id: 'scout', label: '打探消息', hint: '1 钱 · 找隐藏名胜' });
        if (!owned) acts.push({ id: 'attack', label: '攻城', hint: `守军 ${n.garrison}` });
        else acts.push({ id: 'owned', label: '已归附', hint: '此城听你号令', disabled: true });
      } else if (n.type === 'manor') {
        acts.push({ id: 'manor_support', label: '拜访田庄', hint: `好感 ${this.supportOf(n.id)}/3 · 得粮与名望` });
        acts.push({ id: 'market', label: '交易', hint: '收购其产出' });
      } else if (n.type === 'fort') {
        if (n.owned) acts.push({ id: 'owned', label: '已归你', hint: '寨众已附', disabled: true });
        else {
          acts.push({ id: 'suppress', label: '剿寨', hint: `需兵 ${n.threat * 30}` });
          acts.push({ id: 'pacify', label: '招安', hint: '需名望·低恶名·钱粮' });
          acts.push({ id: 'attack_fort_skip', label: '结盟', hint: '名望 30 · 恶名 ≤40', disabled: true });
        }
      } else if (n.type === 'site') {
        if (n.dug) acts.push({ id: 'owned', label: '已挖过', hint: '只剩土坑', disabled: true });
        else if (!n.revealed) acts.push({ id: 'scout', label: '打探消息', hint: '1 钱 · 或提高名望' });
        else acts.push({ id: 'dig', label: '挖掘', hint: '3 时辰 · 血条 −5' });
      }
      // 商队相关
      const m = this.mapState();
      for (const c of m.caravans) {
        if (c.pos !== id && c.pos !== m.node) continue;
        acts.push({ id: 'escort', label: '护送商队', hint: `得钱 ${c.cargo * 2} · 名望 +3`, caravan: c.id });
        acts.push({ id: 'raid', label: '劫商队', hint: `需兵 ${c.guard * 2} · 恶名 +10`, caravan: c.id });
      }
      return acts;
    }
  }

  /* ---------------------------- 导出 ---------------------------- */

  SG.WorldMap = WorldMap;
  SG.WORLD = {
    TYPE_NAMES,
    ROAD_NAMES,
    ROAD_DANGER,
    DEFAULT_SPEED,
    TERMINUS_BY_RANK,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
