/* 桃园四档结局 · 真实点击走一遍
 * 运行：node tools/qa-routes.mjs
 * 覆盖：R1 活线满好感共誓 / R2a 满好感拒盟 / R2b 活线低好感 /
 *       R3 死线高好感（关羽为长）/ R4 死线低好感（独立行事）
 * 每档从标题页开新档，按「路线要点 + 好感最大化/最小化」策略自动选择，
 * 走到底后核对 ending 节点 / 档位 / 身份 / 关键 flag / 历史偏移。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DEAD = {
  first_choice: '上前与兵痞理论',
  county_city_hub: '进【乞所】',
  shelter_menu: '【休息一日】',
  shelter_sit2: '【休息一日】',
  dead2_board_ask: '我不怕死',
  dead2_manor: '冲上去按住伤口',
};
const ALIVE = {
  first_choice: '救人！背起汉子',
  rescue_choice: '拜为义父',
  day2_help_choice: '上前止血',
  county_city_hub: '进【乞所】',
  shelter_menu: '【休息一日】',
  shelter_sit2: '【休息一日】',
  talk_liubei_clinic_2: '问他的伤势',
};

const routes = [
  { tag: 'R1 活线·满好感·共誓', forced: ALIVE, affinity: 'max', invite: 'join', expect: 'ending_four' },
  { tag: 'R2a 活线·满好感·拒盟', forced: ALIVE, affinity: 'max', invite: 'decline', expect: 'ending_three' },
  { tag: 'R2b 活线·低好感', forced: ALIVE, affinity: 'min', invite: 'join', expect: 'ending_three' },
  { tag: 'R3 死线·高好感', forced: DEAD, affinity: 'max', invite: 'join', expect: 'ending_oath_brothers' },
  { tag: 'R4 死线·低好感', forced: DEAD, affinity: 'min', invite: 'join', expect: 'ending_solo' },
];

const results = [];
let port = 9401;

for (const route of routes) {
  const cdp = await launch({ url: `${base}?instant=1`, width: 1440, height: 900, port: port++ });
  await sleep(500);
  try {
    await cdp.evalJS(`document.getElementById('title-start').click()`);
    await sleep(300);
    await cdp.evalJS(`(() => { const n = document.getElementById('name-input'); if (n) n.value = '阿验'; })()`);
    await cdp.evalJS(`(() => { const b = document.getElementById('creation-start'); if (b) b.click(); })()`);
    await sleep(400);

    const out = await cdp.evalJS(
      `(async () => {
        const sg = window.__SG;
        const nap = (ms) => new Promise((r) => setTimeout(r, ms));
        const forced = ${JSON.stringify(route.forced)};
        const affinity = ${JSON.stringify(route.affinity)};
        const invite = ${JSON.stringify(route.invite)};
        const trace = [];
        const picks = [];
        let stuck = 0, last = '';
        const score = (c) => {
          let s = 0;
          for (const e of (c.effects || [])) {
            if (e.op !== 'addRelation') continue;
            s += e.friendliness || 0;
            s += (e.familiarity || 0) * 0.05;
          }
          return s;
        };
        const clickable = (k) => { const b = sg.app.choiceButtons[k]; return !!(b && !b.disabled); };
        for (let i = 0; i < 6000; i++) {
          if (sg.app.mode === 'ending') {
            const st = sg.state();
            return {
              ok: true, i,
              node: sg.app.node && sg.app.node.id,
              title: document.getElementById('ending-title').textContent,
              rank: document.getElementById('ending-rank').textContent,
              identity: st.vars.identity, endingRankVar: st.vars.ending_rank,
              historyDrift: st.vars.history_drift, gold: st.vars.gold, prestige: st.vars.prestige,
              rel: { liubei: st.relations.liubei, zhangfei: st.relations.zhangfei, guanyu: st.relations.guanyu },
              flags: Object.keys(st.flags).filter((k) => /sworn|duel|lone|nameless|stayed|saved_liubei/.test(k)),
              picks, trace: trace.slice(-14),
            };
          }
          if (sg.app.confirmOpen) { document.getElementById('confirm-ok').click(); await nap(20); continue; }
          if (sg.app.modalOpen) { document.getElementById('modal-close').click(); await nap(20); continue; }
          if (sg.app.beat) { await nap(320); continue; }
          if (sg.app.typing) { sg.finishTyping(); await nap(20); continue; }
          if (sg.app.engine && sg.app.engine.pendingChallenge) { sg.advance(); await nap(25); continue; }
          const n = sg.app.node;
          if (!n) { await nap(20); continue; }
          if (trace[trace.length - 1] !== n.id) trace.push(n.id);
          if (n.id === last) stuck++; else { stuck = 0; last = n.id; }
          if (stuck > 200) return { ok: false, stuckAt: n.id, picks, trace: trace.slice(-14) };
          if (n.ending) {
            const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('落款'));
            if (b) { b.click(); await nap(140); }
            continue;
          }
          if (n.challenge) {
            const total = (n.challenge.options || []).length;
            const ans = typeof n.challenge.answer === 'number' ? n.challenge.answer : 0;
            let idx = affinity === 'max' ? ans : (ans + 1) % Math.max(total, 1);
            if (!clickable(idx)) idx = sg.app.choiceButtons.findIndex((b) => b && !b.disabled);
            if (idx < 0) { await nap(30); continue; }
            picks.push(n.id + ' -> #' + idx);
            sg.choose(idx);
            await nap(150);
            continue;
          }
          const vis = (n.choices || []).filter((c) => sg.app.engine.isVisible(c));
          if (vis.length) {
            let idx = -1;
            const want = forced[n.id];
            if (n.id === 'ty_four_invite') {
              const kw = invite === 'join' ? '共誓' : '不入';
              idx = vis.findIndex((c) => (c.text || '').includes(kw));
            } else if (want) {
              idx = vis.findIndex((c) => (c.text || '').includes(want));
            }
            if (idx < 0) {
              const order = vis.map((c, k) => ({ k, s: score(c) }));
              order.sort((a, b) => (affinity === 'max' ? b.s - a.s : a.s - b.s));
              idx = order[0].k;
            }
            if (!clickable(idx)) idx = sg.app.choiceButtons.findIndex((b) => b && !b.disabled);
            if (idx < 0) { await nap(30); continue; }
            picks.push(n.id + ' -> ' + (vis[idx] ? vis[idx].text : '#' + idx));
            sg.choose(idx);
            await nap(120);
            continue;
          }
          if (n.next) { sg.advance(); await nap(25); continue; }
          await nap(25);
        }
        return { ok: false, reason: 'iterations', picks, trace: trace.slice(-14) };
      })()`,
      true,
    );
    const pass = out && out.ok && out.node === route.expect;
    results.push({ tag: route.tag, pass, expect: route.expect, out });
    console.log(`${pass ? 'PASS' : 'FAIL'} ${route.tag} :: ${JSON.stringify(out)}`);
  } finally {
    await cdp.close();
  }
}

const bad = results.filter((r) => !r.pass);
console.log(`\n${results.length - bad.length}/${results.length} 通过`);
process.exit(bad.length ? 1 : 0);
