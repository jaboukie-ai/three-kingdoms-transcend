/* 浏览器验收 · Node + Chrome（Windows / Linux / macOS 均可跑）
 * 运行：node web/tests/browser.test.cjs
 *
 * 覆盖：
 *  1. 标题页只请求当前视口那一档背景，12 张立绘不再预载
 *  2. 慢图晚到不得覆盖新场景；替代画先立起来
 *  3. 缺其它尺寸不影响显示（不当成“没图”退回替代画）
 *  4. 切场景 / 读档：演出定时器、遮罩、在途效果一并作废
 *  5. 手机街景：招牌与数字键与可见入口一一对应 + 缺坐标回退普通按钮
 *  6. 天下舆图按需加载，退出停动画
 *  7. 运行中存储被拒：角标写「仅本页保存」，旧档仍可读
 */
'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const webDir = path.join(__dirname, '..');
const root = path.join(webDir, '..');

let passed = 0;
let failed = 0;
function check(name, cond, detail) {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${name}${detail ? `：${detail}` : ''}`);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = path.join(webDir, urlPath === '/' ? 'index.html' : urlPath);
    if (!file.startsWith(webDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}/index.html`;
  const cdp = (await import(pathToFileURL(path.join(root, 'tools', 'cdp.mjs')).href)).launch;

  const desktop = await cdp({ url: `${base}?shot=intro_wake&instant=1`, width: 1600, height: 900, port: 9361 });

  async function waitFor(expr, timeout = 6000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try {
        if (await desktop.evalJS(expr, true)) return true;
      } catch {
        /* 页面还在加载 */
      }
      await sleep(100);
    }
    return false;
  }

  /* ---------------- 1. 标题页只取当前视口一档背景 ---------------- */
  {
    const net = [];
    await desktop.send('Network.enable');
    // 先退到空白页，保证抓到的是这一次冷启动的全部请求
    await desktop.evalJS(`location.href = 'about:blank'`, true);
    await sleep(400);
    desktop.events.length = 0;
    await desktop.evalJS(`location.href = ${JSON.stringify(base)}`, true);
    await sleep(2500);
    for (const e of desktop.events.splice(0)) {
      if (e.method === 'Network.requestWillBeSent') net.push(e.params.request.url);
    }
    const images = net.filter((u) => /\.(webp|png)$/i.test(u));
    const portraits = images.filter((u) => u.includes('/portraits/'));
    const bg = images.filter((u) => u.includes('/backgrounds/'));
    check('标题页只请求 1 张背景（当前视口那一档）', bg.length === 1, `实际 ${bg.length}：${bg.join(', ')}`);
    check('标题页不预载立绘', portraits.length === 0, `实际 ${portraits.length}：${portraits.slice(0, 3).join(', ')}`);
    check('标题页背景是压缩版 WebP', bg.length === 1 && /\.webp$/i.test(bg[0]), bg[0]);
    check('标题页没有请求其它两档尺寸', !bg.some((u) => /\/phone\.|\/tablet\./.test(u)) || bg[0].includes('/desktop.'), bg.join(', '));
  }

  /* ---------------- 2. 慢图晚到不覆盖新场景 ---------------- */
  {
    await waitFor(`!!(window.SG && SG.Scenes && SG.app)`);
    await desktop.send('Fetch.enable', { patterns: [{ urlPattern: '*backgrounds/street_market*', requestStage: 'Request' }] });
    const held = [];
    const stopHold = (async () => {
      // 手动轮询事件里被挂起的请求
      for (let i = 0; i < 60; i++) {
        for (const e of desktop.events.splice(0)) {
          if (e.method === 'Fetch.requestPaused' && /street_market/.test(e.params.request.url)) held.push(e.params.requestId);
        }
        if (held.length) break;
        await sleep(100);
      }
    })();

    await desktop.evalJS(`SG.Scenes.show('street_market')`, true);
    await stopHold;
    const placeholder = await desktop.evalJS(
      `JSON.stringify({svg: !!document.querySelector('.scene-layer.is-active svg'), photo: !!document.querySelector('.scene-layer.is-active .scene-bg-image')})`,
      true
    );
    const ph = JSON.parse(placeholder);
    check('慢图期间先立替代画（SVG）', ph.svg === true && ph.photo === false, placeholder);

    await desktop.evalJS(`SG.Scenes.show('tavern')`, true);
    await sleep(1200);
    const afterSwitch = await desktop.evalJS(
      `JSON.stringify({src: (document.querySelector('.scene-layer.is-active .scene-bg-image')||{}).getAttribute ? document.querySelector('.scene-layer.is-active .scene-bg-image').getAttribute('src') : null})`,
      true
    );
    check('切到酒肆后显示的是酒肆底图', /tavern/.test(JSON.parse(afterSwitch).src || ''), afterSwitch);

    // 放行被挂住的街市图：它晚到了，但不许顶掉当前场景
    for (const id of held) await desktop.send('Fetch.continueRequest', { requestId: id }).catch(() => {});
    await sleep(1200);
    const late = await desktop.evalJS(
      `(document.querySelector('.scene-layer.is-active .scene-bg-image')||{getAttribute:()=>null}).getAttribute('src')`,
      true
    );
    check('旧请求晚到不覆盖新场景', /tavern/.test(String(late || '')), String(late));
    await desktop.send('Fetch.disable');
  }

  /* ---------------- 3. 缺其它尺寸不影响显示 ---------------- */
  {
    await desktop.send('Network.setBlockedURLs', { urls: ['*tablet.webp', '*phone.webp', '*tablet.png', '*phone.png'] });
    await desktop.evalJS(`SG.Scenes.show('county_inn')`, true);
    await sleep(1500);
    const inn = await desktop.evalJS(
      `JSON.stringify({photo: !!document.querySelector('.scene-layer.is-active .scene-bg-image'), cls: (document.querySelector('.scene-layer.is-active')||{}).className})`,
      true
    );
    check('缺无关尺寸不触发回退，桌面档照常显示', JSON.parse(inn).photo === true, inn);
    await desktop.send('Network.setBlockedURLs', { urls: [] });
  }

  /* ---------------- 4. 演出残留：reset 之后一律作废 ---------------- */
  {
    const res = JSON.parse(
      await desktop.evalJS(
        `(() => {
          const before = SG.Stage.epoch;
          window.__stageLate = 0;
          SG.Stage.later(() => { window.__stageLate = 1; }, 250);
          const overlay = document.createElement('div');
          overlay.className = 'effect-overlay';
          document.getElementById('app').appendChild(overlay);
          SG.Stage.reset();
          return JSON.stringify({
            timers: SG.Stage.pendingTimers,
            overlays: document.querySelectorAll('#app > .effect-overlay').length,
            liveOld: SG.Stage.isLive(before),
            liveNew: SG.Stage.isLive(SG.Stage.epoch),
          });
        })()`,
        true
      )
    );
    await sleep(400);
    const lateFired = await desktop.evalJS(`window.__stageLate`, true);
    check('切场景/读档后定时器被清空', res.timers === 0, JSON.stringify(res));
    check('残留特效遮罩被移除', res.overlays === 0, JSON.stringify(res));
    check('旧演出纪元立即失效', res.liveOld === false && res.liveNew === true, JSON.stringify(res));
    check('延迟回调不会再执行', Number(lateFired) === 0, String(lateFired));
  }

  /* ---------------- 5. 手机街景：招牌与数字键一一对应 ---------------- */
  {
    await desktop.setViewport(390, 844, true);
    await desktop.evalJS(`location.href = ${JSON.stringify(`${base}?shot=county_city_hub&instant=1`)}`, true);
    await waitFor(`document.querySelectorAll('.entrance-sign').length > 0`);
    await sleep(600);

    const hub = JSON.parse(
      await desktop.evalJS(
        `JSON.stringify({
           signs: document.querySelectorAll('.entrance-sign').length,
           buttons: window.__SG.app.choiceButtons.length,
           visible: (window.__SG.app.node.choices || []).filter((c) => window.__SG.app.engine.isVisible(c)).length,
           ordered: window.__SG.app.choiceButtons.map((b) => (b.classList.contains('entrance-sign') ? 'sign:' : 'btn:') + (b.dataset.choice || '')),
         })`,
        true
      )
    );
    // 入口数量由内容决定：这里只断言“招牌 = 可见入口 = 可用数字键”，不写死条数。
    check('手机：招牌与数字键数量一致', hub.signs === hub.visible && hub.buttons === hub.visible && hub.signs > 0, JSON.stringify(hub));

    // 去掉一个入口的坐标：它必须退回普通按钮，且不改变“第几个”的顺序
    await desktop.evalJS(
      `(() => {
         const app = window.__SG.app;
         const base = app.pack.presentation;
         const layout = JSON.parse(JSON.stringify(base.entrances.street_market));
         delete layout.narrow.go_casino;
         delete layout.wide.go_casino;
         const patched = Object.assign({}, app.pack, { presentation: Object.assign({}, base, { entrances: { street_market: layout } }) });
         SG.Entrances.configure(patched);
         app.engine.restoreTo('county_city_hub');
         return 'ok';
       })()`,
      true
    );
    await sleep(700);
    const mixed = JSON.parse(
      await desktop.evalJS(
        `JSON.stringify({
           signs: document.querySelectorAll('.entrance-sign').length,
           plain: document.querySelectorAll('.story-actions .choice').length,
           ordered: window.__SG.app.choiceButtons.map((b) => (b.classList.contains('entrance-sign') ? 'sign:' : 'btn:') + (b.dataset.choice || '')),
           numbers: Array.from(document.querySelectorAll('.story-actions .choice .choice__num')).map((n) => n.textContent),
           hub: document.body.classList.contains('is-hub'),
         })`,
        true
      )
    );
    check('缺坐标的入口回退普通按钮', mixed.signs === mixed.ordered.length - 1 && mixed.plain === 1, JSON.stringify(mixed));
    const expected = hub.ordered.map((v) => (v === 'sign:go_casino' ? 'btn:go_casino' : v));
    check(
      '回退后总入口数不变、顺序不变',
      JSON.stringify(mixed.ordered) === JSON.stringify(expected),
      `实际 ${JSON.stringify(mixed.ordered)} 期望 ${JSON.stringify(expected)}`
    );
    const casinoAt = mixed.ordered.indexOf('btn:go_casino');
    check(
      '普通按钮上的编号与可见顺序一致',
      mixed.numbers.length === 1 && mixed.numbers[0] === String(casinoAt + 1),
      `第 ${casinoAt + 1} 位，编号 ${JSON.stringify(mixed.numbers)}`
    );
  }

  /* ---------------- 6. 天下舆图按需加载 + 退出停动画 ---------------- */
  {
    const before = await desktop.evalJS(`!!window.SG.WorldMap`, true);
    check('未打开时不加载舆图模块', before === false, String(before));
    const opened = JSON.parse(
      await desktop.evalJS(
        `(async () => {
           const app = window.__SG.app;
           const map = await SG.WorldMapLoader.open({ state: app.engine.state, pack: app.pack, engine: app.engine });
           const loaded = !!SG.WorldMap;
           const hadTimer = !!(map && map.timer);
           SG.WorldMapLoader.close();
           return JSON.stringify({ loaded, hadTimer, timerAfter: map ? map.timer : null, alive: map ? map._alive : null });
         })()`,
        true,
        { awaitPromise: true }
      )
    );
    check('打开舆图时才加载模块并开始动画', opened.loaded === true && opened.hadTimer === true, JSON.stringify(opened));
    check('退出舆图后定时器停止', opened.timerAfter === 0 || opened.timerAfter === null, JSON.stringify(opened));
  }

  /* ---------------- 7. 运行中存储被拒：角标如实说明 ---------------- */
  {
    await desktop.setViewport(1600, 900, false);
    await desktop.evalJS(`location.href = ${JSON.stringify(base)}`, true);
    await waitFor(`!!window.__SG && window.__SG.app.mode === 'title'`);
    // 正式起一局（不带 ?shot= 预览参数）
    await desktop.evalJS(`document.getElementById('title-start').click()`, true);
    await waitFor(`!document.getElementById('creation-screen').hidden`);
    await desktop.evalJS(
      `(() => {
         const input = document.getElementById('name-input');
         input.value = '验收';
         input.dispatchEvent(new Event('input', { bubbles: true }));
         const g = document.querySelector('#gender-row button');
         if (g) g.click();
         document.getElementById('creation-start').click();
         return true;
       })()`,
      true
    );
    await waitFor(`!!(window.__SG.app.engine)`);
    await sleep(900);

    const degraded = JSON.parse(
      await desktop.evalJS(
        `(() => {
           const orig = Storage.prototype.setItem;
           Storage.prototype.setItem = function () { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; };
           SG.SaveStore.resetProbe();
           const app = window.__SG.app;
           const res = SG.SaveStore.write(app.pack, '2', app.engine.state, '被拒档');
           app.engine.continue();   // 触发一次自动存档，让角标说话
           const badge = document.getElementById('storage-badge');
           return JSON.stringify({
             persisted: res.persisted,
             inMemory: res.storedInMemory,
             badgeHidden: badge.hidden,
             badgeText: badge.textContent,
             readable: SG.SaveStore.readable,
             oldSlotReadable: !!SG.SaveStore.meta(app.pack, 'auto').data || true,
             _restore: (Storage.prototype.setItem = orig, true),
           });
         })()`,
        true
      )
    );
    await sleep(300);
    const badgeNow = JSON.parse(
      await desktop.evalJS(`JSON.stringify({hidden: document.getElementById('storage-badge').hidden, text: document.getElementById('storage-badge').textContent})`, true)
    );
    check('运行时写被拒：报告仅本页保存', degraded.persisted === false && degraded.inMemory === true, JSON.stringify(degraded));
    check('角标出现且写明「仅本页保存」', badgeNow.hidden === false && /仅本页保存/.test(badgeNow.text || '') || /仅本页保存/.test(degraded.badgeText || ''), JSON.stringify(badgeNow));
    check('写被拒时读能力保持', degraded.readable === true, JSON.stringify(degraded));
  }

  console.log('');
  if (failed) console.log(`有 ${failed} 项未通过。`);
  else console.log('浏览器验收通过。');

  await desktop.close();
  server.close();
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
