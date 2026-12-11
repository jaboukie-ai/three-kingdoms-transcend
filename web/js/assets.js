/* ==========================================================================
 * 图片加载层
 * 目标：冷启动不再把整套美术搬下来。
 *   - 背景一次只请求“当前视口适用”的那一档，缺其它尺寸不影响显示；
 *   - 立绘首次用到才请求；
 *   - 慢图先留替代画（场景是 SVG，人物是文字圆章），图到了再换；
 *   - 请求带令牌，晚到的旧图不得覆盖新场景。
 * 纯函数部分（variantNameFor / cropFor）不碰 DOM，Node 测试可直接用。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  /**
   * 三端画片规格 —— 背景裁切与街景招牌共用这一份配置，别再各写一套。
   * name 对应 assets/backgrounds/<dir>/<name>.webp；table 是招牌坐标表名。
   */
  const VARIANTS = [
    { name: 'phone', query: '(max-aspect-ratio: 4/5)', w: 1080, h: 1920, table: 'narrow' },
    { name: 'tablet', query: '(max-width: 1024px)', w: 1366, h: 768, table: 'wide' },
    { name: 'desktop', query: '', w: 1920, h: 1080, table: 'wide' },
  ];
  const BASE_W = 1920;
  const BASE_H = 1080;

  /** 视口 -> 画片档名。与 VARIANTS 的 media 条件等价，写成纯函数便于测试。 */
  function variantNameFor(vw, vh) {
    const w = Number(vw) || BASE_W;
    const h = Number(vh) || BASE_H;
    if (w / h <= 4 / 5) return 'phone';
    if (w <= 1024) return 'tablet';
    return 'desktop';
  }

  function variantSpec(name) {
    return VARIANTS.find((v) => v.name === name) || VARIANTS[VARIANTS.length - 1];
  }

  function viewportSize() {
    if (typeof window === 'undefined' || !window.innerWidth) return { w: BASE_W, h: BASE_H };
    return {
      w: window.innerWidth || document.documentElement.clientWidth || BASE_W,
      h: window.innerHeight || document.documentElement.clientHeight || BASE_H,
    };
  }

  function currentVariant() {
    const { w, h } = viewportSize();
    return variantSpec(variantNameFor(w, h));
  }

  /**
   * 画片在屏幕上的映射（cover 居中裁切）。
   * 招牌按它把基准图坐标换算到屏幕像素，不再自己推一遍公式。
   */
  function cropFor(spec, vw, vh) {
    const s = spec || currentVariant();
    const w = Number(vw) || BASE_W;
    const h = Number(vh) || BASE_H;
    const cover = Math.max(w / s.w, h / s.h); // 画片像素 -> 屏幕像素
    const art = Math.max(s.w / BASE_W, s.h / BASE_H); // 基准图 -> 画片像素
    return {
      table: s.table,
      variant: s.name,
      k: art * cover, // 基准图 -> 屏幕像素
      offX: (w - s.w * cover) / 2,
      offY: (h - s.h * cover) / 2,
      originX: (BASE_W - s.w / art) / 2, // 画片左缘在基准图上的 x
      originY: (BASE_H - s.h / art) / 2,
      vw: w,
      vh: h,
    };
  }

  /* ---------------------------- 资源命名 ---------------------------- */

  let imageFormat = 'webp';

  /** 由内容包注入：构建时若没能生成 WebP，就整体退回 PNG。 */
  function configure(pack) {
    const manifest = (pack && pack.manifest) || {};
    const fmt = manifest.assets && manifest.assets.imageFormat;
    imageFormat = fmt === 'png' ? 'png' : 'webp';
    backgroundDirs.clear();
    for (const loc of (pack && pack.locations && pack.locations.values()) || []) {
      if (loc && loc.id && loc.backgroundImage) backgroundDirs.set(loc.id, String(loc.backgroundImage));
    }
  }

  const backgroundDirs = new Map();

  function withFormat(pathWithoutExt, format) {
    const fmt = format || imageFormat;
    return `${pathWithoutExt}.${fmt}`;
  }

  /** 地点 -> 该地点背景图目录名（内容包 locations[].backgroundImage，缺省用地点 id）。 */
  function backgroundDir(locationId) {
    return backgroundDirs.get(locationId) || locationId;
  }

  /** 某一档背景图的相对路径（不含扩展名之外的推导）。 */
  function backgroundPath(locationId, variantName, format) {
    return withFormat(`assets/backgrounds/${backgroundDir(locationId)}/${variantName || currentVariant().name}`, format);
  }

  /** 立绘：内容包写的是 .png 源路径，按构建产物的格式换扩展名。 */
  function portraitPath(imagePath, format) {
    if (!imagePath) return null;
    return withFormat(`assets/${String(imagePath).replace(/\.(png|jpe?g|webp)$/i, '')}`, format);
  }

  /* ---------------------------- 加载 ---------------------------- */

  const cache = new Map(); // url -> { promise, img, state }
  const requested = []; // 供测试断言“只请求了该请求的”

  function load(url, opts) {
    if (!url) return Promise.reject(new Error('empty url'));
    const cached = cache.get(url);
    if (cached) return cached.promise;
    if (typeof Image === 'undefined') return Promise.reject(new Error('no Image'));

    requested.push(url);
    const img = new Image();
    const entry = { img, state: 'loading', promise: null };
    entry.promise = new Promise((resolve, reject) => {
      img.onload = () => {
        entry.state = 'loaded';
        resolve(img);
      };
      img.onerror = () => {
        entry.state = 'failed';
        cache.delete(url); // 失败不缓存，允许下次重试（换场景回来还能再试一次）
        reject(new Error(`图片加载失败：${url}`));
      };
    });
    if (opts && opts.decoding) img.decoding = opts.decoding;
    img.src = url;
    cache.set(url, entry);
    return entry.promise;
  }

  /** 预取：只在空闲时做，失败静默。用于“下一幕”背景。 */
  function prefetch(url) {
    if (!url) return;
    const run = () => {
      load(url).catch(() => {});
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 600);
  }

  function isLoaded(url) {
    const e = cache.get(url);
    return !!(e && e.state === 'loaded');
  }

  const Assets = {
    VARIANTS,
    BASE_W,
    BASE_H,
    variantNameFor,
    variantSpec,
    currentVariant,
    cropFor,
    configure,
    backgroundDir,
    backgroundPath,
    portraitPath,
    load,
    prefetch,
    isLoaded,
    get format() {
      return imageFormat;
    },
    /** 测试与调试：本次会话真正发出的图片请求。 */
    get requested() {
      return requested.slice();
    },
    resetStats() {
      requested.length = 0;
    },
  };

  SG.Assets = Assets;
  SG.VIEWPORT_SPEC = { VARIANTS, BASE_W, BASE_H };
})(typeof globalThis !== 'undefined' ? globalThis : this);
