/* 极简 Chrome DevTools Protocol 客户端：给网页版做无头冒烟测试与截图。
 * 用法：node tools/cdp.mjs <动作> ...
 * 一般由 web-smoke.mjs 调用，不直接给玩家使用。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** 跨平台浏览器候选：Windows / Linux / macOS 都覆盖，允许 CHROME_PATH 覆盖。 */
const CHROME_CANDIDATES = process.platform === 'win32'
  ? [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ]
  : process.platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      ]
    : [
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/snap/bin/chromium',
        '/usr/bin/microsoft-edge',
        '/usr/bin/microsoft-edge-stable',
      ];

export function findBrowser() {
  const override = process.env.CHROME_PATH || process.env.CHROME_BIN;
  if (override && fs.existsSync(override)) return override;
  for (const p of CHROME_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error(
    `找不到 Chrome/Edge（平台 ${process.platform}）：请安装 Chrome，或用环境变量 CHROME_PATH 指向浏览器可执行文件`
  );
}

export async function launch({ url, width = 1600, height = 900, port = 9333, profileDir }) {
  const exe = findBrowser();
  const profile = profileDir || path.join(process.cwd(), 'build', `chrome-${port}`);
  fs.mkdirSync(profile, { recursive: true });
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    '--force-device-scale-factor=1',
    url,
  ];
  const child = spawn(exe, args, { stdio: 'ignore', detached: false });
  const base = `http://127.0.0.1:${port}`;
  let version = null;
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 120));
    try {
      const res = await fetch(`${base}/json/version`);
      if (res.ok) {
        version = await res.json();
        break;
      }
    } catch {
      /* retry */
    }
  }
  if (!version) {
    child.kill();
    throw new Error('Chrome 调试端口没有起来');
  }

  let page = null;
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${base}/json/list`)).json();
    page = list.find((t) => t.type === 'page' && t.url.startsWith('file:') || t.type === 'page');
    if (page && page.webSocketDebuggerUrl) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!page) {
    child.kill();
    throw new Error('找不到页面 target');
  }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) {
      events.push(msg);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  async function evalJS(expression, awaitPromise = false) {
    const res = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
      userGesture: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS 异常：${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ''}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async function screenshot(file) {
    const res = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
    return file;
  }

  async function setViewport(w, h, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 1,
      mobile,
      screenWidth: w,
      screenHeight: h,
    });
    await send('Emulation.setTouchEmulationEnabled', { enabled: !!mobile, maxTouchPoints: mobile ? 5 : 1 });
  }

  async function reload(waitMs = 1500) {
    await send('Page.reload', { ignoreCache: true });
    await new Promise((r) => setTimeout(r, waitMs));
  }

  function consoleErrors() {
    return events
      .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'))
      .map((e) => (e.method === 'Runtime.exceptionThrown' ? e.params.exceptionDetails.text : e.params.args.map((a) => a.value ?? a.description).join(' ')));
  }

  async function close() {
    try {
      ws.close();
    } catch {
      /* ignore */
    }
    try {
      child.kill();
    } catch {
      /* ignore */
    }
  }

  return { send, evalJS, screenshot, setViewport, reload, consoleErrors, events, close, base, port };
}

// 直接运行时做一个诊断
if (process.argv[1] && import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const url = process.argv[2] || 'file:///D:/sanguochuanyuelu/web/index.html';
  const cdp = await launch({ url });
  await new Promise((r) => setTimeout(r, 1200));
  console.log(await cdp.evalJS(`JSON.stringify({
    titleHidden: document.getElementById('title-screen').hidden,
    titleDisplay: getComputedStyle(document.getElementById('title-screen')).display,
    mode: window.__SG && window.__SG.app.mode,
    node: window.__SG && window.__SG.app.node && window.__SG.app.node.id,
    errors: ''
  })`));
  await cdp.close();
}
