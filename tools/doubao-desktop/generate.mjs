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
import { connect } from './driver.mjs';

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const outDir = path.resolve(arg('out', '.local/doubao-desktop/out'));
const name = arg('name', `img-${Date.now()}`);
const promptFile = arg('prompt-file');
const text = promptFile ? fs.readFileSync(promptFile, 'utf8').trim() : arg('text');
const timeoutSec = Number(arg('timeout', '300'));
const aspect = arg('aspect', 'landscape'); // landscape=背景图；portrait=4:5 竖幅立绘
if (!['landscape', 'portrait'].includes(aspect)) {
  console.error('--aspect 只支持 landscape 或 portrait');
  process.exit(1);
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
  if (/生成失败|无法生成|额度|次数已达|频率|稍后再试/.test(lastTail)) {
    console.error('页面报告失败：' + lastTail.replace(/\n/g, ' ').slice(-200));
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
