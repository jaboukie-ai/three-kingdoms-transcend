/* ==========================================================================
 * 街景招牌（entrances）
 * 把节点 choices 里的地点入口叠到街景画片对应建筑的上方，替代选项列表。
 * 这里只管“摆在哪、长什么样、点下去”，条件判定/禁用提示/跳转仍走引擎 choices。
 * 内容侧：节点写 "entrances": "street_market" 即启用（见 schema/story-node.schema.json）。
 * ========================================================================== */
(function () {
  const SG = (window.SG = window.SG || {});

  // 画片基准尺寸：所有招牌坐标都以桌面整幅图 1920×1080 的像素记
  const BASE_W = 1920;
  const BASE_H = 1080;

  // 三端画片规格与 scenes.js 里 <picture> 的 media 分支一一对应，顺序不可乱
  const VARIANTS = [
    { query: '(max-aspect-ratio: 4/5)', w: 1080, h: 1920, table: 'narrow' },
    { query: '(max-width: 1024px)', w: 1366, h: 768, table: 'wide' },
    { query: '', w: 1920, h: 1080, table: 'wide' },
  ];

  /**
   * 招牌坐标 [x, y]：招牌顶边中心点在基准图上的像素位置（y 往下长）。
   * wide   —— 桌面 / 平板（16:9 画片，同一幅图的两档尺寸）
   * narrow —— 竖屏手机（phone.png 是整图中段裁切，可见基准 x 约 656–1264）
   * 键是选项 id，改剧情里 choice 的 id 时这里要一起改。
   */
  const LAYOUTS = {
    street_market: {
      wide: {
        go_brothel: [215, 350],
        go_clinic: [900, 620],
        go_shelter: [150, 745],
        go_house: [700, 400],
        go_inner: [1150, 262],
        go_exit: [1352, 240],
        go_inn: [1700, 415],
        go_tavern: [1560, 620],
        go_casino: [1850, 530],
      },
      narrow: {
        go_inner: [900, 275],
        go_exit: [1165, 258],
        go_house: [830, 400],
        go_brothel: [740, 470],
        go_shelter: [712, 618],
        go_clinic: [880, 636],
        go_inn: [1060, 480],
        go_tavern: [1130, 575],
        go_casino: [1195, 500],
      },
    },
  };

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

  /** 当前生效的画片规格 + 基准图到屏幕的映射（cover 居中裁切，与 .scene-bg-image 一致）。 */
  function metrics() {
    const { vw, vh } = viewport();
    let spec = VARIANTS[VARIANTS.length - 1];
    for (const v of VARIANTS) {
      if (!v.query || window.matchMedia(v.query).matches) {
        spec = v;
        break;
      }
    }
    const cover = Math.max(vw / spec.w, vh / spec.h); // 画片像素 -> 屏幕像素
    const art = Math.max(spec.w / BASE_W, spec.h / BASE_H); // 基准图 -> 画片像素
    return {
      table: spec.table,
      k: art * cover, // 基准图 -> 屏幕像素
      offX: (vw - spec.w * cover) / 2,
      offY: (vh - spec.h * cover) / 2,
      originX: (BASE_W - spec.w / art) / 2, // 画片左缘在基准图上的 x
      originY: (BASE_H - spec.h / art) / 2,
      vw,
      vh,
    };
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
    const layout = LAYOUTS[state.layoutId];
    if (!layout) return;
    const m = metrics();
    const table = layout[m.table] || layout.wide || {};
    const card = cardRect();
    state.layer.style.setProperty('--k', m.k.toFixed(4));

    for (const entry of state.entries) {
      const el = entry.el;
      const pos = table[entry.item.id] || (layout.wide || {})[entry.item.id];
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
   * 摆出一组招牌。
   * @param {string} layoutId   画片布局 id（内容侧 node.entrances）
   * @param {Array}  items      [{ id, label, hint, enabled }]
   * @param {Function} onPick   点击回调，收到同一个 item
   * @returns {HTMLElement[]}   按钮列表，顺序与 items 一致（数字键 1–9 靠它映射）
   */
  function show(layoutId, items, onPick) {
    if (!layoutId || !LAYOUTS[layoutId] || !items || !items.length) {
      hide();
      return [];
    }
    state.gen += 1;
    const layer = ensureLayer();
    layer.classList.remove('is-out');
    layer.innerHTML = '';
    state.layoutId = layoutId;
    state.entries = [];
    state.buttons = [];

    items.forEach((item, i) => {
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
    });

    layer.hidden = false;
    document.body.classList.add('is-hub');
    place();
    return state.buttons.slice();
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

  let raf = 0;
  function relayout() {
    if (!state.layoutId) return;
    if (raf) return;
    raf = window.requestAnimationFrame(() => {
      raf = 0;
      place();
    });
  }

  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout).catch(() => {});

  SG.Entrances = {
    has: (id) => !!(id && LAYOUTS[id]),
    show,
    hide,
    place,
    isActive: () => !!(state.layoutId && state.layer && !state.layer.hidden),
    buttons: () => state.buttons.slice(),
  };
})();
