/* 图片开销验收：统计标题页与每次切场景的请求数与字节量。
 *
 * 运行（Windows / Linux 均可）：
 *   node tools/perf-images.mjs                 # 用当前 web/ 目录测量
 *   node tools/perf-images.mjs --out docs/perf/after.json
 *   node tools/perf-images.mjs --viewport=phone --out docs/perf/after-phone.json
 *
 * 口径：
 *   - 用本地 http 服务器打开 web/index.html（file:// 下 encodedDataLength 恒为 0，量不到字节）；
 *   - 关闭缓存，保证每次都是冷启动的真实下载量；
 *   - “标题页”= 从导航到标题画面稳定后 2.5s 的全部请求；
 *   - “切场景”= 逐个 show 四个地点，记录每个地点新增的图片请求数与字节量。
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = path.join(root, 'web');

const args = new Map();
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const m = argv[i].match(/^--([^=]+)(?:=(.*))?$/);
  if (!m) continue;
  if (m[2] !== undefined) args.set(m[1], m[2]);
  else if (argv[i + 1] && !argv[i + 1].startsWith('--')) args.set(m[1], argv[++i]);
  else args.set(m[1], '1');
}
const viewport = args.get('viewport') === 'phone' ? 'phone' : 'desktop';
const outFile = args.get('out') || '';
const label = args.get('label') || '';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = urlPath === '/' ? '/index.html' : urlPath;
    const file = path.join(webRoot, rel);
    if (!file.startsWith(webRoot) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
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
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const { server, port } = await startServer();
const baseUrl = `http://127.0.0.1:${port}/index.html`;

const size = viewport === 'phone' ? { width: 390, height: 844, mobile: true } : { width: 1600, height: 900, mobile: false };
const cdp = await launch({ url: 'about:blank', width: size.width, height: size.height, port: 9501 + (viewport === 'phone' ? 1 : 0) });

await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
await cdp.send('Performance.enable');
await cdp.setViewport(size.width, size.height, size.mobile);
// 长任务打点：navigation 前注入，才能抓到首屏
await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__longTasks = []; try { new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__longTasks.push(e.duration); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}`,
});

const started = new Set();
const finished = new Map(); // requestId -> { url, type, bytes }
const resources = new Map();

cdp.events.length = 0;
const pollEvents = async () => {
  for (const e of cdp.events.splice(0)) {
    if (e.method === 'Network.requestWillBeSent') {
      started.add(e.params.requestId);
      resources.set(e.params.requestId, { url: e.params.request.url, type: e.params.type || 'Other', bytes: 0 });
    } else if (e.method === 'Network.responseReceived') {
      const rec = resources.get(e.params.requestId);
      if (rec) {
        rec.type = e.params.type || rec.type;
        rec.mime = e.params.response.mimeType || '';
        rec.status = e.params.response.status;
      }
    } else if (e.method === 'Network.loadingFinished') {
      const rec = resources.get(e.params.requestId);
      if (rec) rec.bytes = e.params.encodedDataLength || 0;
      finished.set(e.params.requestId, rec || { bytes: e.params.encodedDataLength || 0 });
    } else if (e.method === 'Network.loadingFailed') {
      const rec = resources.get(e.params.requestId);
      if (rec) rec.failed = e.params.errorText || 'failed';
    }
  }
};

const snapshot = () => {
  const list = [...resources.entries()].map(([id, r]) => ({ id, ...r }));
  return list;
};

function diff(before, after) {
  const seen = new Set(before.map((r) => r.id));
  const fresh = after.filter((r) => !seen.has(r.id));
  const images = fresh.filter((r) => r.type === 'Image' || /\.(png|jpe?g|webp)$/i.test(r.url));
  const sum = (arr) => arr.reduce((n, r) => n + (r.bytes || 0), 0);
  return {
    requests: fresh.length,
    imageRequests: images.length,
    bytes: sum(fresh),
    imageBytes: sum(images),
    images: images.map((r) => ({ url: r.url.replace(baseUrl.replace('/index.html', ''), ''), bytes: r.bytes || 0, failed: r.failed || null })),
    failed: fresh.filter((r) => r.failed).length,
  };
}

const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MiB`;

// ---------- 阶段 1：标题页冷启动 ----------
await cdp.send('Page.navigate', { url: baseUrl });
const t0 = Date.now();
let ready = false;
for (let i = 0; i < 80; i++) {
  await sleep(100);
  await pollEvents();
  try {
    ready = await cdp.evalJS(`!!(window.__SG && window.__SG.app && window.__SG.app.mode === 'title')`, true);
  } catch {
    ready = false;
  }
  if (ready) break;
}
const timeToTitle = Date.now() - t0;
await sleep(2500);
await pollEvents();
const titleShot = snapshot();
const title = diff([], titleShot);

const longTasks = JSON.parse((await cdp.evalJS(`JSON.stringify(window.__longTasks || [])`, true)) || '[]');
const metrics = await cdp.send('Performance.getMetrics');
const metricOf = (name) => (metrics.metrics.find((m) => m.name === name) || {}).value || 0;

// ---------- 阶段 2：逐个切场景 ----------
const scenes = ['street_market', 'tavern', 'taoyuan', 'county_inn'];
const sceneResults = [];
for (const id of scenes) {
  const before = snapshot();
  await cdp.evalJS(`window.SG.Scenes.show(${JSON.stringify(id)})`, true);
  await sleep(1200);
  await pollEvents();
  const d = diff(before, snapshot());
  sceneResults.push({ scene: id, ...d });
}

// ---------- 阶段 3：立绘（当前视口该显示的那一张） ----------
const beforePortrait = snapshot();
await cdp.evalJS(
  `(() => { const s = window.__SG; if (!s || !s.state || !s.app.pack) return 'no'; const char = s.app.pack.characters.get('zhangfei'); if (!char) return 'no-char'; const node = { speaker: 'zhangfei', portrait: null, text: 'x' }; s.app.engine && s.app.node; return 'ok'; })()`,
  true
);
await cdp.evalJS(`window.SG.Scenes.show('tavern')`, true);
await sleep(600);
await pollEvents();
const portraitShot = diff(beforePortrait, snapshot());

// ---------- 阶段 4：帧间隔（本机 Chrome，不是真机） ----------
await cdp.evalJS(
  `(() => {
     window.__frames = [];
     let last = performance.now();
     const tick = (t) => {
       window.__frames.push(Math.round((t - last) * 10) / 10);
       last = t;
       if (window.__frames.length < 900) requestAnimationFrame(tick);
     };
     requestAnimationFrame(tick);
     return true;
   })()`,
  true
);
await sleep(300);
await cdp.evalJS(`window.__frames.length = 0`, true);
for (const id of ['street_market', 'tavern', 'county_inn']) {
  await cdp.evalJS(`window.SG.Scenes.show(${JSON.stringify(id)})`, true);
  await sleep(500);
}
const frames = JSON.parse((await cdp.evalJS(`JSON.stringify(window.__frames || [])`, true)) || '[]').filter((n) => n > 0);
const sorted = [...frames].sort((a, b) => a - b);
const pick = (p) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] * 10) / 10 : null);
const frameStats = sorted.length
  ? {
      samples: sorted.length,
      p50Ms: pick(0.5),
      p95Ms: pick(0.95),
      maxMs: sorted[sorted.length - 1],
      over33ms: sorted.filter((n) => n > 33).length,
      approxFps: Math.round(1000 / pick(0.5)),
      note: '本机 Chrome 窗口内 rAF 间隔，非真机',
    }
  : { samples: 0, note: '取不到帧数据（可能被后台节流）' };

const result = {
  label: label || (outFile ? path.basename(outFile, '.json') : 'run'),
  viewport,
  measuredAt: new Date().toISOString(),
  timeToTitleMs: timeToTitle,
  longTasks: { count: longTasks.length, totalMs: Math.round(longTasks.reduce((a, b) => a + b, 0)), maxMs: Math.round(Math.max(0, ...longTasks)) },
  performance: {
    taskDurationMs: Math.round(metricOf('TaskDuration') * 1000),
    scriptDurationMs: Math.round(metricOf('ScriptDuration') * 1000),
    layoutDurationMs: Math.round(metricOf('LayoutDuration') * 1000),
    heapUsedMiB: +(metricOf('JSHeapUsedSize') / 1024 / 1024).toFixed(2),
  },
  title: { requests: title.requests, imageRequests: title.imageRequests, bytes: title.bytes, imageBytes: title.imageBytes, images: title.images },
  scenes: sceneResults,
  sceneTotals: {
    requests: sceneResults.reduce((n, r) => n + r.requests, 0),
    imageRequests: sceneResults.reduce((n, r) => n + r.imageRequests, 0),
    bytes: sceneResults.reduce((n, r) => n + r.bytes, 0),
    imageBytes: sceneResults.reduce((n, r) => n + r.imageBytes, 0),
  },
  portraitProbe: { requests: portraitShot.requests, bytes: portraitShot.bytes },
  frames: frameStats,
};

console.log(`\n[perf-images] ${viewport} · ${result.label}`);
console.log(`  标题页：${title.requests} 个请求（图片 ${title.imageRequests} 个）· ${mb(title.bytes)}（图片 ${mb(title.imageBytes)}）· 到标题 ${timeToTitle}ms`);
console.log(`  长任务：${result.longTasks.count} 个 · 合计 ${result.longTasks.totalMs}ms · 最长 ${result.longTasks.maxMs}ms`);
for (const s of sceneResults) {
  console.log(`  切到 ${s.scene}：${s.requests} 个请求（图片 ${s.imageRequests} 个）· ${mb(s.bytes)}`);
}
console.log(`  切场景合计：${result.sceneTotals.requests} 个请求 · ${mb(result.sceneTotals.bytes)}（图片 ${result.sceneTotals.imageRequests} 个 · ${mb(result.sceneTotals.imageBytes)}）`);
console.log(
  frameStats.samples
    ? `  切场景帧间隔（本机 Chrome）：p50 ${frameStats.p50Ms}ms · p95 ${frameStats.p95Ms}ms · 最长 ${frameStats.maxMs}ms · >33ms ${frameStats.over33ms}/${frameStats.samples} 帧`
    : `  帧间隔：${frameStats.note}`
);

if (outFile) {
  const target = path.resolve(root, outFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`  写入 ${path.relative(root, target)}`);
}

await cdp.close();
server.close();
process.exit(0);
