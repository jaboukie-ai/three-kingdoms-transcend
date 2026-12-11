/* ==========================================================================
 * 街景招牌（entrances）
 * 把节点 choices 里的地点入口叠到街景画片对应建筑的上方，替代选项列表。
 * 这里只管“摆在哪、长什么样、点下去”，条件判定/禁用提示/跳转仍走引擎 choices。
 *
 * 坐标属于内容，不属于代码：来自内容包 presentation.entrances[<布局 id>][wide|narrow][<choice id>]。
 * 节点写了 entrances 但某个入口没有坐标时，那个入口由界面退回普通按钮，
 * 不会被“藏起来”——玩家看不见的入口等于不存在。
 * ========================================================================== */
(function () {
  const SG = (window.SG = window.SG || {});

  // 画片规格与裁切由 assets.js 统一给出（背景选图用的是同一份配置）。
  const spec = () => SG.Assets || SG.VIEWPORT_SPEC;
  const BASE_W = 1920;
  const BASE_H = 1080;

  /** 内容包注入的布局表：{ <布局 id>: { wide: {id:[x,y]}, narrow: {...} } } */
  let LAYOUTS = {};

  const state = {
    layer: null,
    layoutId: null,
    entries: [],
    buttons: [],
    gen: 0, // 每次显示/收起自增，用来作废收起的淡出定时器
  };

  const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

  function viewport() {
    return {
      vw: window.innerWidth || document.documentElement.clientWidth || BASE_W,
      vh: window.innerHeight || document.documentElement.clientHeight || BASE_H,
    };
  }

  /** 当前生效的画片规格 + 基准图到屏幕的映射（与 .scene-bg-image 同一套 cover 裁切）。 */
  function metrics() {
    const { vw, vh } = viewport();
    const A = spec();
    if (A && A.cropFor) return A.cropFor(null, vw, vh);
    // assets.js 没装（极端情况）：按桌面档兜底，宁可偏一点也不要错位崩掉
    const cover = Math.max(vw / BASE_W, vh / BASE_H);
    return { table: 'wide', variant: 'desktop', k: cover, offX: 0, offY: 0, originX: 0, originY: 0, vw, vh };
  }

  /** 取某布局在当前视口档位下的坐标表；该档缺项时再看 wide，仍缺就是没坐标。 */
  function tableFor(layoutId, table) {
    const layout = LAYOUTS[layoutId];
    if (!layout) return null;
    return layout[table] || layout.wide || null;
  }

  let raf = 0;
  function relayout() {
    if (!state.layoutId) return;
    if (raf) return;
    raf = window.requestAnimationFrame(() => {
      raf = 0;
      place();
    });
  }

  /** 视口换档：招牌要跟着画片重钉一次（背景自己也是在 resize 时换图）。 */
  function configure(pack) {
    const p = pack && pack.presentation;
    LAYOUTS = (p && p.entrances) || {};
    hide();
    window.addEventListener('resize', relayout);
    window.addEventListener('orientationchange', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout).catch(() => {});
  }

  /** 这个布局里哪些入口有坐标（其余的由界面退回普通按钮）。 */
  function plan(layoutId, items) {
    const table = tableFor(layoutId, metrics().table);
    const signs = new Set();
    const missing = [];
    for (const item of items || []) {
      const id = item && item.id;
      if (id && table && table[id]) signs.add(id);
      else if (id) missing.push(id);
    }
    return { signs, missing };
  }

  function ensureLayer() {
    if (state.layer && state.layer.isConnected) return state.layer;
    const host = document.getElementById('app') || document.body;
    const layer = document.createElement('div');
    layer.className = 'entrance-layer';
    layer.setAttribute('role', 'group');
    layer.setAttribute('aria-label', '街上的去处');
    layer.hidden = true;
    host.appendChild(layer);
    state.layer = layer;
    return layer;
  }

  /** 当前可见卡片的矩形（视口坐标）：招牌不许压在字上，横向真撞上了才往上抬。 */
  function cardRect() {
    let out = null;
    for (const sel of ['.panel--narration', '.panel--dialogue', '.panel--thought']) {
      const el = document.querySelector(sel);
      if (!el || el.hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      out = out
        ? {
            left: Math.min(out.left, r.left),
            top: Math.min(out.top, r.top),
            right: Math.max(out.right, r.right),
            bottom: Math.max(out.bottom, r.bottom),
          }
        : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    }
    return out;
  }

  /** 按当前画片把每块招牌钉到建筑上；窄屏再夹一次，别跑出画面。 */
  function place() {
    if (!state.layer || state.layer.hidden || !state.layoutId) return;
    const m = metrics();
    const table = tableFor(state.layoutId, m.table);
    if (!table) return;
    const card = cardRect();
    state.layer.style.setProperty('--k', m.k.toFixed(4));

    for (const entry of state.entries) {
      const el = entry.el;
      const pos = table[entry.item.id];
      if (!pos) {
        el.hidden = true;
        continue;
      }
      el.hidden = false;
      // 先落位再量尺寸：字号随 --k 变，挂上左/上才能量到真实宽高
      const x = m.offX + (pos[0] - m.originX) * m.k;
      const y = m.offY + (pos[1] - m.originY) * m.k;
      el.style.left = '0px';
      el.style.top = '0px';
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const left = clamp(x, w / 2 + 8, m.vw - w / 2 - 8);
      let top = y;
      // 横向真跟下方卡片撞上了，就把牌子往上收（招牌挂高一点，不换建筑）
      if (card && left - w / 2 < card.right && left + w / 2 > card.left && top + h > card.top) {
        top = card.top - h - 8;
      }
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(clamp(top, 8, m.vh - h - 8))}px`;
    }
  }

  /**
   * 摆出一组招牌。只有拿到坐标的入口才做成招牌；
   * 没有坐标的入口原样返回在 missing 里，交给界面画普通按钮。
   * @param {string} layoutId   画片布局 id（内容侧 node.entrances）
   * @param {Array}  items      [{ id, label, hint, enabled }]
   * @param {Function} onPick   点击回调，收到同一个 item
   * @returns {{signs: Map<string, HTMLElement>, missing: string[], buttons: HTMLElement[]}}
   */
  function show(layoutId, items, onPick) {
    const empty = { signs: new Map(), missing: [], buttons: [] };
    if (!layoutId || !LAYOUTS[layoutId] || !items || !items.length) {
      hide();
      return empty;
    }
    const wanted = plan(layoutId, items);
    if (!wanted.signs.size) {
      // 一个坐标都没有：不接管这一屏，全部回退普通按钮
      hide();
      return { signs: new Map(), missing: wanted.missing, buttons: [] };
    }

    state.gen += 1;
    const layer = ensureLayer();
    layer.classList.remove('is-out');
    layer.innerHTML = '';
    state.layoutId = layoutId;
    state.entries = [];
    state.buttons = [];
    const signs = new Map();

    items.forEach((item, i) => {
      if (!wanted.signs.has(item.id)) return;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'entrance-sign' + (item.enabled ? '' : ' is-locked');
      el.dataset.choice = item.id;
      el.style.setProperty('--i', String(i));
      el.setAttribute('aria-label', item.hint ? `${item.label}——${item.hint}` : item.label);
      if (item.hint) el.title = item.hint;

      const chars = document.createElement('span');
      chars.className = 'entrance-sign__chars';
      chars.setAttribute('aria-hidden', 'true');
      for (const ch of Array.from(item.label || '')) {
        const one = document.createElement('span');
        one.textContent = ch;
        chars.appendChild(one);
      }
      el.appendChild(chars);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onPick) onPick(item);
      });

      layer.appendChild(el);
      state.entries.push({ el, item });
      state.buttons.push(el);
      signs.set(item.id, el);
    });

    layer.hidden = false;
    document.body.classList.add('is-hub');
    place();
    return { signs, missing: wanted.missing, buttons: state.buttons.slice() };
  }

  function hide() {
    state.layoutId = null;
    state.entries = [];
    state.buttons = [];
    document.body.classList.remove('is-hub');
    const layer = state.layer;
    if (!layer || layer.hidden) return;
    // 淡出再撤：招牌是画上的一部分，硬切会跟转场抢眼
    state.gen += 1;
    const gen = state.gen;
    layer.classList.add('is-out');
    window.setTimeout(() => {
      if (gen !== state.gen) return;
      layer.hidden = true;
      layer.innerHTML = '';
      layer.classList.remove('is-out');
    }, 220);
  }

  SG.Entrances = {
    configure,
    has: (id) => !!(id && LAYOUTS[id]),
    plan,
    show,
    hide,
    place,
    isActive: () => !!(state.layoutId && state.layer && !state.layer.hidden),
    buttons: () => state.buttons.slice(),
  };
})();
