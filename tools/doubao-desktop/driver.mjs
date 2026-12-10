/* 豆包工作（DoubaoWork 桌面端）自动化连接与驱动。
 *
 * 原理：豆包工作是 Chromium 147 内核，用 --remote-debugging-port 启动后
 * 可以用与 Chrome 相同的 DevTools 协议驱动页面，不需要图像识别。
 *
 * 用法（由 tools/doubao-desktop/launch.ps1 或本文件 CLI 调用）：
 *   node tools/doubao-desktop/driver.mjs pages
 *   node tools/doubao-desktop/driver.mjs shot <file>
 *   node tools/doubao-desktop/driver.mjs eval "<js>"
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

export const PORT = Number(process.env.DOUBAO_PORT || 9480);
export const PROFILE = path.join(process.cwd(), '.local', 'doubao-desktop', 'profile');
export const APP_DIR = path.join(os.homedir(), 'AppData', 'Local', 'DoubaoWork', 'Application', 'app');
export const EXE = path.join(APP_DIR, 'DoubaoWork.exe');

export function runningAppProcesses() {
  // 只用于诊断：列出所有 DoubaoWork 进程数（不区分实例）
  return [];
}

export async function launch({ visible = true } = {}) {
  if (!fs.existsSync(EXE)) throw new Error(`找不到豆包工作：${EXE}`);
  fs.mkdirSync(PROFILE, { recursive: true });
  const args = [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,900',
  ];
  const child = spawn(EXE, args, { cwd: APP_DIR, stdio: 'ignore', detached: true });
  child.unref();
  const base = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const res = await fetch(`${base}/json/version`);
      if (res.ok) return await res.json();
    } catch {
      /* 还没起来 */
    }
  }
  throw new Error(`调试端口 ${PORT} 没有起来（可能已有实例占用了该配置目录）`);
}

export async function listPages() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
  return res.json();
}

/** 连接第一个适合操作的页面（优先聊天主界面，其次登录页）。 */
export async function connect({ pageId } = {}) {
  const pages = await listPages();
  const pagePages = pages.filter((p) => p.type === 'page' && p.webSocketDebuggerUrl);
  if (!pagePages.length) throw new Error('没有可操作的页面');
  let page = pageId ? pagePages.find((p) => p.id === pageId) : null;
  if (!page) page = pagePages.find((p) => /chat/.test(p.url)) || pagePages[0];

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method) || []) fn(msg.params);
    }
  });
  /** 注册 CDP 事件监听（如 Page.fileChooserOpened），返回取消函数。 */
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
    return () => listeners.get(method)?.delete(fn);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');

  async function evalJS(expression, awaitPromise = false) {
    const res = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
      userGesture: true,
      timeout: 15000,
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

  return { page, send, evalJS, screenshot, on, close: () => ws.close() };
}

/** 直接调 CDP 的 Input 域输入文本（比改 DOM value 更像真人，React 也能收到）。 */
export async function insertText(conn, text) {
  await conn.send('Input.insertText', { text });
}

export async function clickAt(conn, x, y) {
  await conn.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await conn.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

export async function key(conn, type, keyCode, text) {
  await conn.send('Input.dispatchKeyEvent', { type, key: text || keyCode, windowsVirtualKeyCode: keyCode, code: text || keyCode });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    if (cmd === 'launch') {
      const v = await launch();
      console.log('已启动：', v.Browser, '端口', PORT);
    } else if (cmd === 'pages') {
      for (const p of await listPages()) console.log(p.type, p.id, JSON.stringify(p.title).slice(0, 60), p.url.slice(0, 100));
    } else if (cmd === 'shot') {
      const conn = await connect();
      console.log(await conn.screenshot(rest[0] || `.local/doubao-desktop/shot-${Date.now()}.png`));
      conn.close();
    } else if (cmd === 'eval') {
      const conn = await connect();
      console.log(JSON.stringify(await conn.evalJS(rest.join(' ')), null, 2));
      conn.close();
    } else {
      console.log('用法：node tools/doubao-desktop/driver.mjs <launch|pages|shot <file>|eval <js>>');
    }
  } catch (e) {
    console.error('失败：', e.message);
    process.exitCode = 1;
  }
}
