/* ==========================================================================
 * 天下舆图入口（按需加载）
 * 舆图带 57 个据点 / 82 条道路的规则与数据，不是每局都看，没必要进首屏。
 * 这里只做两件事：第一次真要打开时才注入 js/worldmap.js；
 * 退出时把舆图自己的定时器/动画停掉（WorldMap.exit）。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  let loading = null;
  let current = null;

  /** 内容包里的舆图数据（build-web-content.mjs 从 content/sanguo/worldmap.json 注入）。 */
  function worldData() {
    const packs = root.SG_CONTENT_PACKS || {};
    const pack = packs.sanguo || {};
    return pack.worldmap || null;
  }

  /** 需要时才加载 worldmap.js；重复调用共用同一个 Promise。 */
  function ensure() {
    if (SG.WorldMap) return Promise.resolve(SG.WorldMap);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'js/worldmap.js?v=2'; // 改 worldmap.js 时同步升这个号
      script.defer = true;
      script.onload = () => resolve(SG.WorldMap || null);
      script.onerror = () => {
        loading = null;
        reject(new Error('舆图模块加载失败'));
      };
      document.head.appendChild(script);
    });
    return loading;
  }

  /**
   * 打开舆图：加载模块 + 建实例 + enter()（动画从这一刻才开始）。
   * @param {Object} opts { state, pack, engine, onResult }
   * @returns {Promise<WorldMap|null>}
   */
  async function open(opts) {
    const WorldMap = await ensure();
    const data = worldData();
    if (!WorldMap || !data) return null;
    if (current) close();
    const o = opts || {};
    current = new WorldMap({
      data,
      state: o.state,
      pack: o.pack,
      engine: o.engine || null,
      onResult: o.onResult,
    });
    current.enter();
    return current;
  }

  /** 关闭舆图：停动画，放掉实例。 */
  function close() {
    if (current) {
      current.exit();
      current = null;
    }
  }

  SG.WorldMapLoader = {
    ensure,
    open,
    close,
    worldData,
    get current() {
      return current;
    },
    get loaded() {
      return !!SG.WorldMap;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
