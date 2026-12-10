#!/usr/bin/env node
/**
 * 用项目专用 Chrome 配置静默访问免费出图站点，让登录 cookie 续期。
 *
 * 由 refresh.ps1 调用，不直接给用户跑。产物：
 *   .local/imagegen/status.json   每个站点的登录态（只记 cookie 名称，不记值）
 *   .local/imagegen/refresh.log   Node 端日志
 *   .local/imagegen/shots/*.jpg   可选截图（--shots）
 *
 * 设计约束：
 *   - 不导出 cookie 值，不写账号信息；
 *   - 站点失败不影响其他站点；
 *   - Chrome 退出前发 Browser.close，让 cookie 落盘。
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, '..', '..');
const CONFIG_PATH = path.join(HERE, 'sites.json');
const LOCAL = path.join(ROOT, '.local', 'imagegen');
const LOG_PATH = path.join(LOCAL, 'refresh.log');
const STATUS_PATH = path.join(LOCAL, 'status.json');
const SHOTS_DIR = path.join(LOCAL, 'shots');

const argv = process.argv.slice(2);
const wantShots = argv.includes('--shots');
const onlySite = (() => {
  const i = argv.indexOf('--site');
  return i >= 0 ? argv[i + 1] : null;
})();

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);
  try {
    fs.appendFileSync(LOG_PATH, line + '\n', 'utf8');
  } catch {
    /* 日志写不进去不影响刷新 */
  }
}

function readConfig() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  if (!Array.isArray(cfg.sites) || cfg.sites.length === 0) {
    throw new Error('sites.json 没有配置任何站点');
  }
  return cfg;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('找不到 Chrome，请安装 Google Chrome 或设置 CHROME_PATH');
}

async function fetchJson(url, timeoutMs = 3000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

/** 极简 CDP 客户端：只需 send，浏览器事件用轮询替代。 */
async function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  let seq = 0;

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('连接 CDP 超时')), 10000);
    ws.addEventListener(
      'open',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    ws.addEventListener(
      'error',
      () => {
        clearTimeout(timer);
        reject(new Error('CDP WebSocket 连接失败'));
      },
      { once: true },
    );
  });

  ws.addEventListener('message', (event) => {
    let msg;
    try {
      msg = JSON.parse(typeof event.data === 'string' ? event.data : '');
    } catch {
      return;
    }
    if (!msg.id || !pending.has(msg.id)) return;
    const { resolve, reject, timer } = pending.get(msg.id);
    pending.delete(msg.id);
    clearTimeout(timer);
    if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
    else resolve(msg.result);
  });

  return {
    send(method, params = {}, timeoutMs = 30000) {
      const id = ++seq;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP 超时：${method}`));
        }, timeoutMs);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    },
  };
}

async function waitForDevToolsPort(portFile, child, getExit) {
  for (let i = 0; i < 160; i++) {
    if (fs.existsSync(portFile)) {
      const lines = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (lines.length >= 2 && Number(lines[0]) > 0) {
        return { port: Number(lines[0]), wsPath: lines[1] };
      }
    }
    if (getExit() !== null) throw new Error(`Chrome 提前退出（code=${getExit()}）`);
    await sleep(250);
  }
  throw new Error('等待 Chrome DevToolsActivePort 超时');
}

async function waitForPageTarget(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`);
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch {
      /* Chrome 还没开始监听 */
    }
    await sleep(250);
  }
  throw new Error('没有找到可用的页面 target');
}

async function waitForReady(cdp, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const result = await cdp.send(
        'Runtime.evaluate',
        { expression: 'document.readyState', returnByValue: true },
        5000,
      );
      const state = result.result?.value;
      if (state && state !== 'loading') return true;
    } catch {
      /* 页面跳转中，重试 */
    }
    await sleep(500);
  }
  return false;
}

async function evaluateJson(cdp, expression) {
  const result = await cdp.send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise: true },
    10000,
  );
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || '页面脚本执行失败');
  }
  return result.result?.value;
}

function isLoginUrl(url) {
  return /login\.live\.com|passport|\/login|signin|sign-in/i.test(url || '');
}

async function checkSite(cdp, site) {
  const targetUrl = site.refreshUrl || site.url;
  const started = Date.now();
  const out = {
    id: site.id,
    name: site.name,
    url: site.url,
    refreshUrl: targetUrl,
    finalUrl: '',
    title: '',
    reachable: false,
    cookieCount: 0,
    authCookies: [],
    loginPage: false,
    loggedIn: false,
    elapsedMs: 0,
    error: null,
  };

  try {
    await cdp.send('Page.navigate', { url: targetUrl }, 30000);
    await waitForReady(cdp, 30000);
    await sleep(site.settleMs ?? 2500);

    const info = await evaluateJson(
      cdp,
      `(() => {
        const text = document.body ? document.body.innerText : '';
        return { url: location.href, title: document.title, text: text.slice(0, 800) };
      })()`,
    );
    out.finalUrl = info?.url || '';
    out.title = info?.title || '';
    out.loginPage = isLoginUrl(out.finalUrl);

    const { cookies } = await cdp.send(
      'Network.getCookies',
      { urls: [site.url, targetUrl].filter(Boolean) },
      15000,
    );
    out.cookieCount = cookies.length;
    const names = new Set(cookies.filter((c) => c.value).map((c) => c.name));
    out.authCookies = [...new Set((site.authCookies || []).filter((name) => names.has(name)))];
    // 只记名称，方便排查登录态；不记录 cookie 值。
    out.cookieNames = [...names].sort();

    const lowerText = (info?.text || '').slice(0, 600);
    const signInText = /(sign in to continue|登录以继续|请先登录|扫码登录|手机号登录)/i.test(lowerText);
    out.loggedIn = out.authCookies.length > 0 && !out.loginPage;

    if (site.id === 'bing') {
      // Bing 的 _U 在部分未登录会话里也可能存在，页面文案作为辅助判断
      if (signInText) out.loggedIn = false;
    }

    out.textSample = lowerText.slice(0, 240);
    out.reachable = true;

    if (wantShots) {
      try {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 55 }, 15000);
        const file = path.join(SHOTS_DIR, `${site.id}.jpg`);
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        out.screenshot = file;
      } catch {
        /* 截图失败不影响状态 */
      }
    }
  } catch (error) {
    out.error = error.message;
  }

  out.elapsedMs = Date.now() - started;
  return out;
}

async function main() {
  fs.mkdirSync(LOCAL, { recursive: true });
  if (wantShots) fs.mkdirSync(SHOTS_DIR, { recursive: true });

  const config = readConfig();
  const sites = onlySite ? config.sites.filter((s) => s.id === onlySite) : config.sites;
  if (sites.length === 0) throw new Error(`未知站点：${onlySite}`);

  const chrome = findChrome();
  const profile = path.resolve(ROOT, config.profileDir || '.local/imagegen/chrome-profile');
  fs.mkdirSync(profile, { recursive: true });

  const portFile = path.join(profile, 'DevToolsActivePort');
  try {
    fs.unlinkSync(portFile);
  } catch {
    /* 没有旧文件 */
  }

  log(`启动 Chrome：${chrome}`);
  log(`配置目录：${profile}`);

  const child = spawn(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      `--user-data-dir=${profile}`,
      '--remote-debugging-port=0',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
  );

  let exitCode = null;
  let stderr = '';
  child.on('exit', (code) => {
    exitCode = code;
  });
  child.stderr?.on('data', (chunk) => {
    stderr = (stderr + chunk.toString()).slice(-2000);
  });

  const results = [];
  let fatal = null;
  let cdp = null;

  try {
    const { port } = await waitForDevToolsPort(portFile, child, () => exitCode);
    const page = await waitForPageTarget(port);
    cdp = await connectCdp(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');

    for (const site of sites) {
      log(`检查 ${site.name}：${site.refreshUrl || site.url}`);
      const result = await checkSite(cdp, site);
      results.push(result);
      log(
        `${site.name} -> reachable=${result.reachable} loggedIn=${result.loggedIn} ` +
          `auth=[${result.authCookies.join(',')}] cookies=${result.cookieCount}` +
          (result.error ? ` error=${result.error}` : ''),
      );
    }
  } catch (error) {
    fatal = error;
    log(`致命错误：${error.message}`);
    if (stderr.trim()) log(`Chrome stderr：${stderr.trim()}`);
  } finally {
    if (cdp) {
      try {
        await cdp.send('Browser.close', {}, 5000);
      } catch {
        /* 浏览器可能已经关闭 */
      }
      cdp.close();
    }
    await sleep(1200);
    if (exitCode === null) child.kill();
  }

  const status = {
    schemaVersion: 1,
    checkedAt: new Date().toISOString(),
    chrome,
    profile,
    sites: results,
    summary: {
      total: results.length,
      loggedIn: results.filter((r) => r.loggedIn).length,
      reachable: results.filter((r) => r.reachable).length,
      failed: results.filter((r) => r.error).length,
    },
    fatal: fatal ? fatal.message : null,
  };
  fs.writeFileSync(STATUS_PATH, JSON.stringify(status, null, 2) + '\n', 'utf8');
  log(`状态已写入：${STATUS_PATH}`);

  if (fatal) process.exit(1);
  if (results.length > 0 && results.every((r) => r.error)) process.exit(2);
  process.exit(0);
}

main().catch((error) => {
  log(`未捕获错误：${error.stack || error.message}`);
  process.exit(1);
});
