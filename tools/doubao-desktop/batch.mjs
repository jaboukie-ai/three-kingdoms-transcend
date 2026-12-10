/* 批量生成所有"还没有 background.png"的场景背景图。
 *
 * 流程：generate.mjs（出图+下载）→ trim.py（去水印、1920x1080）→ 更新 background.json。
 * 遇到额度/风控类失败会停下来，不反复硬试。
 *
 * 用法：node tools/doubao-desktop/batch.mjs [--only id1,id2] [--limit N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const BG_DIR = path.join(ROOT, 'content', 'sanguo', 'backgrounds');
const OUT = path.join(ROOT, '.local', 'doubao-desktop', 'out');

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const only = arg('only');
const limit = Number(arg('limit', '0'));
const ids = fs
  .readdirSync(BG_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .filter((id) => fs.existsSync(path.join(BG_DIR, id, 'prompt.txt')))
  .filter((id) => !fs.existsSync(path.join(BG_DIR, id, 'background.png')))
  .filter((id) => (only ? only.split(',').includes(id) : true))
  .sort();

const queue = limit > 0 ? ids.slice(0, limit) : ids;
console.log(`[batch] 待生成 ${queue.length} 张：${queue.join(', ')}`);

const results = [];
for (const id of queue) {
  const t0 = Date.now();
  const gen = spawnSync(
    process.execPath,
    [path.join(ROOT, 'tools', 'doubao-desktop', 'generate.mjs'),
      '--prompt-file', path.join(BG_DIR, id, 'prompt.txt'),
      '--name', id, '--out', OUT, '--timeout', '360'],
    { encoding: 'utf8', timeout: 480000 }
  );
  const line = (gen.stdout || '').trim().split('\n').pop();
  let info = null;
  try { info = JSON.parse(line); } catch { /* ignore */ }

  if (!info || !info.ok) {
    const code = gen.status;
    console.log(`[batch] ${id} 失败(code=${code})：${(gen.stderr || '').trim().slice(0, 200)}`);
    results.push({ id, ok: false, code });
    if (code === 3) {
      console.log('[batch] 疑似额度/风控限制，停止后续生成');
      break;
    }
    continue;
  }

  const trim = spawnSync('python', [path.join(ROOT, 'tools', 'doubao-desktop', 'trim.py'),
    info.file, path.join(BG_DIR, id, 'background.png')], { encoding: 'utf8' });
  if (trim.status !== 0) {
    console.log(`[batch] ${id} 裁切失败：${(trim.stderr || '').trim().slice(0, 200)}`);
    results.push({ id, ok: false, code: 'trim' });
    continue;
  }

  const jf = path.join(BG_DIR, id, 'background.json');
  const rec = JSON.parse(fs.readFileSync(jf, 'utf8'));
  rec.status = 'generated';
  rec.model = { provider: '豆包工作（桌面端）', name: '自动（豆包图像生成）', version: '站点默认', mode: 'text-to-image', seed: null };
  rec.generatedAt = new Date().toISOString().slice(0, 10);
  rec.notes = '桌面端自动化生成；原图已裁去底部水印并缩放为 1920x1080';
  fs.writeFileSync(jf, JSON.stringify(rec, null, 2) + '\n', 'utf8');

  const secs = Math.round((Date.now() - t0) / 1000);
  console.log(`[batch] ${id} 完成 ${secs}s`);
  results.push({ id, ok: true, seconds: secs });
}

const done = results.filter((r) => r.ok).length;
console.log(`[batch] 结束：成功 ${done}，失败 ${results.length - done}`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'batch-result.json'), JSON.stringify(results, null, 2));
