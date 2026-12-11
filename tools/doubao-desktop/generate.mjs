/* 用豆包工作桌面端生成一张（或多张）图片。
 *
 * 前提：先启动专用实例 —— node tools/doubao-desktop/driver.mjs launch（端口 9480）。
 *
 * 用法：
 *   node tools/doubao-desktop/generate.mjs --prompt-file content/sanguo/backgrounds/street_market/prompt.txt --out .local/doubao-desktop/out --name street_market
 *   node tools/doubao-desktop/generate.mjs --text "画一只猫" --name test
 *
 * 输出：一张原图（保留豆包右下角水印），交给 tools/doubao-desktop/trim.py 去水印并裁成 1920x1080。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { connect } from './driver.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const outDir = path.resolve(arg('out', '.local/doubao-desktop/out'));
const name = arg('name', `img-${Date.now()}`);
const promptFile = arg('prompt-file');
const text = promptFile ? fs.readFileSync(promptFile, 'utf8').trim() : arg('text');
const timeoutSec = Number(arg('timeout', '300'));
const aspect = arg('aspect', 'landscape'); // landscape=16:9 背景；portrait=4:5 立绘；square=1:1；map=3:2 横版地图
if (!['landscape', 'portrait', 'square', 'map'].includes(aspect)) {
  console.error('--aspect 只支持 landscape / portrait / square / map');
  process.exit(1);
}
const refs = [];
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--ref' && process.argv[i + 1]) refs.push(path.resolve(process.argv[i + 1]));
}
for (const f of refs) {
  if (!fs.existsSync(f)) {
    console.error(`参考图不存在：${f}`);
    process.exit(1);
  }
}
if (!text) {
  console.error('缺少 --prompt-file 或 --text');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const conn = await connect();
const { evalJS, screenshot, send } = conn;

async function waitFor(cond, ms, step = 500) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await cond()) return true;
    await sleep(step);
  }
  return false;
}

/** 页面里所有"生成结果图"的地址（豆包生成图固定走 rc_gen_image）。 */
const LIST_SRC = `(()=>[...document.querySelectorAll('img')]
  .map(i=>i.currentSrc||i.src)
  .filter(u=>/rc_gen_image/.test(u)))()`;

// 1. 新对话
await send('Page.navigate', { url: 'doubaowork://doubaowork-chat/chat/' });
await waitFor(async () => evalJS("!!document.querySelector('.ProseMirror')"), 20000);
await sleep(1200);
const before = new Set(await evalJS(LIST_SRC));

// 1.5 上传参考图（若有）
// 豆包用 Electron 原生文件对话框，CDP 的 DOM.setFileInputFiles 拿不到它；
// 所以这里走真实操作：点附件按钮 → 菜单点「上传文件或图片」→ 在弹出的系统对话框里粘路径。
if (refs.length) {
  const clickReal = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
    await sleep(120);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(100);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };

  for (const ref of refs) {
    // 菜单可能已经开着（上一张图之后），先按 Esc 关掉再重新开
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(400);

    const btn = await evalJS(`(()=>{
      const b=document.querySelector('[data-testid=upload_file_button]');
      if(!b) return null;
      const r=b.getBoundingClientRect();
      return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};
    })()`);
    if (!btn) {
      console.error('找不到附件按钮 upload_file_button（界面可能已改版）');
      process.exit(6);
    }
    await clickReal(btn.x, btn.y);
    await sleep(1200);

    const findItem = () => evalJS(`(()=>{
      const t=[...document.querySelectorAll('div,button,li,span')]
        .filter(n=>{
          const s=(n.innerText||'').trim();
          return s==='上传文件或图片' && n.children.length<=2;
        });
      if(!t.length) return null;
      const r=t[t.length-1].getBoundingClientRect();
      return r.width>0 ? {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)} : null;
    })()`);
    let item = await findItem();
    if (!item) await waitFor(async () => { item = await findItem(); return !!item; }, 6000, 400);
    if (!item) {
      console.error('附件菜单里没找到「上传文件或图片」');
      await screenshot(path.join(outDir, `${name}-nomenu.png`));
      process.exit(6);
    }

    await clickReal(item.x, item.y);
    await sleep(2500);

    const up = spawnSync('powershell', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(ROOT, 'tools', 'doubao-desktop', 'upload-ref.ps1'),
      '-Path', ref,
    ], { encoding: 'utf8' });
    if (up.status !== 0) {
      console.error('参考图没有进入对话：' + (up.stdout || up.stderr || '').trim());
      await screenshot(path.join(outDir, `${name}-ref-failed.png`));
      process.exit(6);
    }
    await sleep(3500);
    const attached = await evalJS(`document.querySelectorAll('.ProseMirror img, [class*=attach] img').length`);
    console.log(`参考图已附加：${path.basename(ref)}（页面内图片 ${attached}）`);
    if (!attached) {
      console.error('提示：页面内没有检测到图片元素，可能仍在上传或界面结构不同');
      await screenshot(path.join(outDir, `${name}-ref-check.png`));
    }
  }
  await sleep(1500);
}

// 2. 输入并发送
await evalJS("(()=>{const el=document.querySelector('.ProseMirror'); el.focus(); return true;})()");
await send('Input.insertText', { text });
await sleep(600);
const typed = await evalJS("(()=>{const el=document.querySelector('.ProseMirror'); return (el.innerText||'').length;})()");
if (typed < 10) {
  console.error(`输入没有进入编辑框（长度 ${typed}）`);
  process.exit(2);
}
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', windowsVirtualKeyCode: 13, code: 'Enter' });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', windowsVirtualKeyCode: 13, code: 'Enter' });

// 3. 等新图出现：横幅要求宽 >=1600 且比例 >1.55；
// 立绘要求宽高均 >=1000 且比例 <1.15 —— 豆包有时给 4:5 竖图，有时给正方形，两者都要接住
const shapeExpr = aspect === 'portrait'
  ? 'i.naturalHeight>=1000 && i.naturalWidth>=1000 && i.naturalWidth/i.naturalHeight<1.15'
  : aspect === 'square'
    ? 'i.naturalWidth>=900 && Math.abs(i.naturalWidth/i.naturalHeight-1)<0.12'
    : aspect === 'map'
      ? 'i.naturalWidth>=1400 && i.naturalWidth/i.naturalHeight>1.35 && i.naturalWidth/i.naturalHeight<1.80'
      : 'i.naturalWidth>=1600 && i.naturalWidth/i.naturalHeight>1.55';
const started = Date.now();
let url = null;
let lastTail = '';
while ((Date.now() - started) / 1000 < timeoutSec) {
  await sleep(3000);
  const state = await evalJS(`(()=>{
    const imgs=[...document.querySelectorAll('img')]
      .filter(i=>{const u=i.currentSrc||i.src; if(!/rc_gen_image/.test(u)) return false;
        return ${shapeExpr};})
      .map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight}));
    return {srcs: imgs, tail:(document.body.innerText||'').slice(-300)};
  })()`);
  lastTail = state.tail || '';
  const fresh = (state.srcs || []).find((s) => !before.has(s.src));
  if (fresh) {
    url = fresh.src;
    break;
  }
  // 只在「本轮生成失败」时才判失败：豆包正文常出现「失败」二字（如「排查失败原因」），
  // 所以只认明确的失败话术，并且只看尾部状态区，不看整段正文。
  const tail = (lastTail.split('\n').filter(Boolean).slice(-4).join(' ')).trim();
  if (/生成失败[，,]?\s*(点击|请|可以)?重试|无法生成图片|次数已达上限|今日额度|频率限制|稍后再试|违反.*规范/.test(tail)) {
    console.error('页面报告失败：' + tail.slice(-200));
    await screenshot(path.join(outDir, `${name}-failed.png`));
    process.exit(3);
  }
}

if (!url) {
  await screenshot(path.join(outDir, `${name}-timeout.png`));
  console.error(`等待 ${timeoutSec}s 没有拿到图片；页面尾部文字：` + lastTail.replace(/\n/g, ' ').slice(-200));
  process.exit(4);
}

// 4. 下载原图（按文件头选扩展名，豆包有时返回 jpeg）
fs.mkdirSync(outDir, { recursive: true });
const res = await fetch(url);
if (!res.ok) {
  console.error('下载失败 HTTP ' + res.status);
  process.exit(5);
}
const buf = Buffer.from(await res.arrayBuffer());
const isPng = buf[0] === 0x89 && buf[1] === 0x50;
const file = path.join(outDir, `${name}.${isPng ? 'png' : 'jpg'}`);
fs.writeFileSync(file, buf);
console.log(JSON.stringify({ ok: true, file, bytes: buf.length, seconds: Math.round((Date.now() - started) / 1000) }));
// 连接保持着页面 WebSocket，不主动退出进程会一直挂着，导致批量脚本卡死
await sleep(150);
process.exit(0);
