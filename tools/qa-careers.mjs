/* 五条职业路线 · 真实点击走一遍（技能卡版）
 * 运行：node tools/qa-careers.mjs
 *
 * 覆盖：官阶 / 山匪 / 世家 / 游侠 / 道士 各一条“通过试探 → 转职 → 过渡期 →
 *       用掉本职业第一张卡 → 二次转职 → 旧卡不忘、权限换了 → 结局”。
 * 断言：ending 节点、最终职业、身份名、技能卡清单（含旧职业卡仍在），
 *       以及同一条路线上没有重复发放（cards 是对象，键唯一）。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'file:///' + path.join(root, 'web', 'index.html').replace(/\\/g, '/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const routes = [
  {
    tag: '官阶',
    hubPick: '寻访【机缘】',
    hubChoice: '入仕途',
    probes: { guan_probe: 'shoulder' },
    expectEnding: 'ending_guan_defected',
    expectCareer: 'shanfei',
    expectIdentity: '寨中弟兄',
    expectCards: ['xingjun', 'jiedao'],
  },
  {
    tag: '山匪',
    hubPick: '出城寻【黑风寨】',
    hubChoice: null,
    probes: { sf_probe_offer: 'rob' },
    expectEnding: 'ending_official',
    expectCareer: 'guan',
    expectIdentity: '书吏',
    expectCards: ['jiedao', 'xingjun'],
  },
  {
    tag: '世家',
    hubPick: '寻访【机缘】',
    hubChoice: '投世家',
    probes: { shijia_probe: 'justice' },
    expectEnding: 'ending_shijia_defected',
    expectCareer: 'youxia',
    expectIdentity: '江湖客',
    expectCards: ['shouzu', 'zhangyi'],
  },
  {
    tag: '游侠',
    hubPick: '寻访【机缘】',
    hubChoice: '做游侠',
    probes: { youxia_probe: 'help' },
    expectEnding: 'ending_youxia_defected',
    expectCareer: 'shijia',
    expectIdentity: '庄客',
    expectCards: ['zhangyi', 'shouzu'],
  },
  {
    tag: '道士',
    hubPick: '寻访【机缘】',
    hubChoice: '求道',
    probes: { daoshi_probe: 'sincerity' },
    expectEnding: 'ending_daoshi_defected',
    expectCareer: 'guan',
    expectIdentity: '书吏',
    expectCards: ['huafu', 'liandan', 'xingjun'],
  },
];

const results = [];
let port = 9521;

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
        const route = ${JSON.stringify(route)};
        const trace = [];
        let stuck = 0, last = '';
        const clickable = (k) => { const b = sg.app.choiceButtons[k]; return !!(b && !b.disabled); };
        const pickBy = (vis, id, textIncludes) => {
          if (id) { const i = vis.findIndex((c) => c.id === id); if (i >= 0) return i; }
          if (textIncludes) { const i = vis.findIndex((c) => (c.text || '').includes(textIncludes)); if (i >= 0) return i; }
          return -1;
        };
        for (let i = 0; i < 3000; i++) {
          if (sg.app.mode === 'ending') {
            const st = sg.state();
            const cards = Object.keys(st.cards || {});
            return {
              ok: true, i,
              node: sg.app.node && sg.app.node.id,
              career: st.career,
              identity: st.vars.identity,
              cards,
              careerTrail: (st.careerTrail || []).map((t) => t.to),
              gold: st.vars.gold, prestige: st.vars.prestige, infamy: st.vars.infamy,
              trace: trace.slice(-18),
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
          if (stuck > 200) return { ok: false, stuckAt: n.id, trace: trace.slice(-18) };
          if (n.ending) {
            const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('落款'));
            if (b) { b.click(); await nap(140); }
            continue;
          }
          if (n.challenge) {
            const total = (n.challenge.options || []).length;
            const ans = typeof n.challenge.answer === 'number' ? n.challenge.answer : 0;
            let idx = ans;
            if (!clickable(idx)) idx = sg.app.choiceButtons.findIndex((b) => b && !b.disabled);
            if (idx < 0) { await nap(30); continue; }
            sg.choose(idx);
            await nap(150);
            continue;
          }
          const vis = (n.choices || []).filter((c) => sg.app.engine.isVisible(c));
          if (vis.length) {
            let idx = -1;
            if (n.id === 'county_city_hub') idx = pickBy(vis, null, route.hubPick);
            else if (n.id === 'career_hub') idx = pickBy(vis, null, route.hubChoice);
            else if (route.probes[n.id]) idx = pickBy(vis, route.probes[n.id]);
            else if (/_transition_period$/.test(n.id)) idx = pickBy(vis, 'endure');
            else if (/_career_life$/.test(n.id) || n.id === 'sf_bandit_life') {
              // 走二次转职：优先带“转职”提示的那一项，其次 defect/amnesty
              idx = vis.findIndex((c) => (c.hint || '').includes('转职'));
              if (idx < 0) idx = pickBy(vis, 'defect') >= 0 ? pickBy(vis, 'defect') : pickBy(vis, 'amnesty');
            } else if (/_second_offer$/.test(n.id)) idx = pickBy(vis, 'accept');
            else if (/_errand$|_raid$|_rent$|_deed$|_talisman$|_alchemy$/.test(n.id)) {
              // 卡面演示节点：先试着用卡，用不出就走另一条
              idx = vis.findIndex((c) => /_use$/.test(c.id));
              if (idx < 0) idx = vis.findIndex((c) => !/_use$/.test(c.id));
            }
            if (idx < 0) idx = 0;
            if (!clickable(idx)) idx = sg.app.choiceButtons.findIndex((b) => b && !b.disabled);
            if (idx < 0) { await nap(30); continue; }
            sg.choose(idx);
            await nap(120);
            continue;
          }
          if (n.next) { sg.advance(); await nap(25); continue; }
          await nap(25);
        }
        return { ok: false, reason: 'iterations', trace: trace.slice(-18) };
      })()`,
      true,
    );

    let pass = !!(out && out.ok && out.node === route.expectEnding);
    const failures = [];
    if (pass) {
      if (out.career !== route.expectCareer) { pass = false; failures.push(`职业 ${out.career} ≠ ${route.expectCareer}`); }
      if (out.identity !== route.expectIdentity) { pass = false; failures.push(`身份 ${out.identity} ≠ ${route.expectIdentity}`); }
      const missing = route.expectCards.filter((id) => !out.cards.includes(id));
      if (missing.length) { pass = false; failures.push(`少卡：${missing.join('、')}`); }
      if (out.cards.length !== new Set(out.cards).size) { pass = false; failures.push('卡清单出现重复键'); }
    }
    results.push({ tag: route.tag, pass, expect: route.expectEnding, out, failures });
    const detail = pass
      ? `职业=${out.career} 身份=${out.identity} 卡=${out.cards.join('/')} 转职轨迹=${(out.careerTrail || []).join('→')}`
      : `期望 ${route.expectEnding}，结果 ${JSON.stringify({ node: out && out.node, stuckAt: out && out.stuckAt, failures })}`;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${route.tag}：${detail}`);
  } catch (err) {
    results.push({ tag: route.tag, pass: false, error: String(err && err.message ? err.message : err) });
    console.log(`FAIL ${route.tag}：${err && err.message ? err.message : err}`);
  } finally {
    await cdp.close();
  }
}

const bad = results.filter((r) => !r.pass);
console.log(`\n${results.length - bad.length}/${results.length} 通过`);
process.exit(bad.length ? 1 : 0);
