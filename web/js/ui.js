/* ==========================================================================
 * 界面层：只订阅引擎事件，负责把节点画成对话卡 / 独白卡 / 旁白卡，并处理输入。
 * 布局约定（按需求）：
 *   - 全屏单画面，无滚动条；
 *   - 右上角只有【功能】；
 *   - 右下角只有一张对话框卡片，卡片上方挂说话人签；
 *   - 旁白改用屏幕中央偏下的横卡；出现旁白时对话框整组消失；
 *   - 内心独白（voice: "thought"）也是居中卡，但无框无底色，只留浅灰斜体楷书；
 *   - 三者只出现一个，或都不出现。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = root.SG;
  if (!SG) return;

  const app = {
    pack: null,
    engine: null,
    audio: null,
    mode: 'title', // title | creation | game | ending
    playerName: '无名客',
    gender: 'male',
    cardKind: 'narration',
    node: null,
    nodeSeq: 0,
    beat: false,
    typing: false,
    typewriter: null,
    choiceButtons: [],
    entrancePlan: null, // 招牌计划 {signs: Map<id,el>, missing: [id]}
    lastLocation: null,
    lastDay: null,
    ending: null,
    menuOpen: false,
    modalOpen: false,
    confirmOpen: false,
    modalMode: 'save',
    instant: false,
    speed: 'normal',
    preview: false, // URL 调试深链启动：只读/写独立内存存档，绝不碰正式槽位
    _swallowAdvance: false,
    _saveState: 'ok', // ok | memory | none —— 与角标一一对应
    _writeDegraded: false, // 正式档写入未落盘时常驻提示
    _memoryReason: '',
    // 在场人物系统
    presentEntries: [], // 当前渲染的在场项（SG.presentList 结果）
    presentSig: '', // 卡片条内容签名：没变就不重建
    presentFrame: 0, // 同一帧合并刷新的 rAF 句柄
    presentFor: null, // 人物菜单/送礼/详情当前服务的在场项
    detailReturnEntry: null, // 详情是人物菜单的下一级，关闭时据此回退（规格 §3.2/§4.4）
  };

  const E = {};
  let titleNoteDefault = '';
  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const isTouch = () => !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
  const tapText = (desktop, touch) => (isTouch() ? touch : desktop);

  // ---------- 小工具 ----------

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function firstChar(s) {
    const t = String(s || '').trim();
    return t ? Array.from(t)[0] : '？';
  }

  function fmtTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function paragraphsHtml(text) {
    return String(text || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join('');
  }

  function showOverlay(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function hideOverlay(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  // ---------- 行动派发 ----------

  /**
   * 界面唯一的行动出口：界面只说“我要做什么”，
   * 准入、结算、发奖、写状态全部由引擎在一次提交里完成。
   * 失败时状态一定没变，这里只负责把原因显示出来。
   */
  function dispatch(action) {
    if (!app.engine) return { ok: false, error: '还没有开局' };
    const res = app.engine.request(action);
    if (!res.ok && res.error) toast(res.error, true);
    return res;
  }

  function toast(text, important) {
    if (!text) return;
    const layer = E.toastLayer;
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'toast' + (important ? ' toast--important' : '');
    el.textContent = text;
    layer.appendChild(el);
    while (layer.children.length > 3) layer.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 320);
    }, 2600);
  }

  // ---------- 存档状态常驻提示 ----------

  /**
   * 角标常驻，不用一次性 toast：只要写档没落盘就一直提醒玩家。
   * 三种状态必须一眼分得清：
   *   正式存档可写          → 不亮角标
   *   仅本页保存（有内存副本）→ 「仅本页保存，关闭页面后丢失」
   *   没有保存（连内存都没有）→ 「未保存」
   */
  function syncSaveBadges() {
    if (E.previewBadge) E.previewBadge.hidden = !app.preview;
    if (!E.storageBadge) return;
    const state = app._saveState; // ok | memory | none
    E.storageBadge.hidden = !state || state === 'ok' || app.preview;
    if (state === 'none') {
      E.storageBadge.textContent = `未保存（${app._memoryReason || '存档失败'}）`;
      E.storageBadge.dataset.state = 'none';
    } else if (state === 'memory') {
      E.storageBadge.textContent = `仅本页保存，关闭页面后丢失（${app._memoryReason || '本机存储写入失败'}）`;
      E.storageBadge.dataset.state = 'memory';
    }
  }

  /** 仅本页：数据在内存副本里，刷新即失。 */
  function markMemoryOnly(reason) {
    app._saveState = 'memory';
    app._writeDegraded = true;
    app._memoryReason = reason || '本机存储写入失败';
    syncSaveBadges();
  }

  /** 没有保存：连内存副本都没留下，玩家必须知道这次白写了。 */
  function markNoSave(reason) {
    app._saveState = 'none';
    app._writeDegraded = true;
    app._memoryReason = reason || '存档失败';
    syncSaveBadges();
  }

  function clearMemoryOnly() {
    app._saveState = 'ok';
    app._writeDegraded = false;
    app._memoryReason = '';
    syncSaveBadges();
  }

  /**
   * 统一的写档结果处理：所有存盘路径（自动档 / 手动档）都走这里，
   * 免得一处说“已保存”、另一处其实只落到内存。
   */
  function reportSaveResult(res, label) {
    if (!res || !res.ok) {
      markNoSave((res && res.error) || '存档失败');
      toast(`${label}没有保存：${(res && res.error) || '未知错误'}`, true);
      return 'none';
    }
    if (res.persisted) {
      if (!app.preview) clearMemoryOnly();
      return 'ok';
    }
    if (res.storedInMemory) {
      if (!app.preview) markMemoryOnly(res.error);
      return 'memory';
    }
    markNoSave(res.error || '存档失败');
    return 'none';
  }

  function setPreviewMode(on) {
    app.preview = !!on;
    SG.SaveStore.setPreviewMode(app.preview);
    syncSaveBadges();
  }

  // ---------- 打字机 ----------
  // 实现搬到了 stage.js：打字机、定时器、残留遮罩都由演出层统一收口，
  // 这里只留一个引用，界面不再自己管动画生命周期。
  const Typewriter = SG.Stage.Typewriter;

  // ---------- 当前卡片 ----------
  // 三种卡：对话（右下角、带框）/ 内心独白（居中、无框无底色）/ 旁白（居中、带框）。
  // 同一时刻最多出现一张，group 是那张卡真正被 hidden 的外壳。
  const CARD_KINDS = ['dialogue', 'thought', 'narration'];

  function cardOf(kind) {
    if (kind === 'dialogue') {
      return { panel: E.dialoguePanel, group: E.dialogueGroup, text: E.dialogueText, actions: E.dialogueActions, hint: E.dialogueHint };
    }
    if (kind === 'thought') {
      return { panel: E.thoughtPanel, group: E.thoughtPanel, text: E.thoughtText, actions: E.thoughtActions, hint: E.thoughtHint };
    }
    return { panel: E.narrationPanel, group: E.narrationPanel, text: E.narrationText, actions: E.narrationActions, hint: E.narrationHint };
  }

  function currentCard() {
    return cardOf(CARD_KINDS.includes(app.cardKind) ? app.cardKind : 'narration');
  }

  function activePanel() {
    return currentCard().panel;
  }

  function activeText() {
    return currentCard().text;
  }

  function activeActions() {
    return currentCard().actions;
  }

  function activeHint() {
    return currentCard().hint;
  }

  function activeNext() {
    const panel = activePanel();
    return panel ? panel.querySelector('.panel__next') : null;
  }

  function setHint(text) {
    const el = activeHint();
    if (!el) return;
    el.dataset.base = text || '';
    el.textContent = el.dataset.base;
    requestAnimationFrame(refreshHint);
    setTimeout(refreshHint, 160);
  }

  /** 内容超出卡片时给出可滑动提示，并给底部加渐隐，避免“看着像被截断”。 */
  function refreshHint() {
    const el = activeHint();
    const panel = activePanel();
    if (!el || !panel) return;
    const body = panel.querySelector('.panel__body');
    const acts = panel.querySelector('.story-actions');
    const bodyOverflow = !!body && body.scrollHeight > body.clientHeight + 4;
    const actsOverflow = !!acts && acts.scrollHeight > acts.clientHeight + 4;
    const overflow = bodyOverflow || actsOverflow;
    panel.classList.toggle('has-overflow', overflow);
    panel.classList.toggle('has-actions-overflow', actsOverflow);
    const base = el.dataset.base || '';
    el.textContent = overflow ? (base ? `${base} · 上下滑动` : '上下滑动') : base;
  }

  function setNext(on) {
    const el = activeNext();
    if (el) el.classList.toggle('is-off', !on);
  }

  function clearActions() {
    if (E.dialogueActions) E.dialogueActions.innerHTML = '';
    if (E.thoughtActions) E.thoughtActions.innerHTML = '';
    if (E.narrationActions) E.narrationActions.innerHTML = '';
    // 选项浮层独立于三张卡片：每次换节点都清空并收起，避免上一幕的选项残留
    if (E.choiceActions) E.choiceActions.innerHTML = '';
    if (E.choiceFloat) E.choiceFloat.hidden = true;
    app.choiceButtons = [];
    app.entrancePlan = null;
  }

  /** 把一个选项按钮挂到悬空浮层；键盘 1..n 仍按挂载顺序对应 app.choiceButtons。 */
  function mountChoice(btn) {
    if (E.choiceActions) {
      E.choiceActions.appendChild(btn);
      if (E.choiceFloat) E.choiceFloat.hidden = false;
    }
  }

  /**
   * 把选项浮层钉在当前卡片正上方：正文卡片高度随内容变化，
   * 用实际量到的卡片顶边定位，浮层才不会压住正文，也不会被正文挤出屏幕。
   */
  function layoutChoiceFloat() {
    const f = E.choiceFloat;
    if (!f || f.hidden) return;
    const panel = activePanel();
    const acts = E.choiceActions;
    if (!panel || !acts) return;
    const r = panel.getBoundingClientRect();
    if (!r.height) return;
    const gap = 14;
    const top = Math.max(16, r.top - gap);
    // 水平跟随当前卡片：对话卡靠右、旁白/独白居中，都对齐各自的宽度
    f.style.left = `${r.left}px`;
    f.style.right = 'auto';
    f.style.width = `${r.width}px`;
    f.style.bottom = `${Math.max(0, window.innerHeight - top)}px`;
    // 浮层最多占用卡片上方到屏幕顶端的空间，超出部分自身滚动
    acts.style.maxHeight = `${Math.max(120, top - 20)}px`;
  }

  // ---------- 街景招牌（地点入口叠在建筑上） ----------

  /** 选项文案 -> 招牌上的短名：优先取【】里的地名，没有再退回整句。 */
  function signLabelOf(choice) {
    const raw = app.engine ? app.engine.render(choice.text || '') : choice.text || '';
    const flat = normalize(raw);
    const m = flat.match(/[【「]([^】」]+)[】」]/);
    const label = (m ? m[1] : flat).replace(/\s/g, '');
    // 竖排招牌一到四字最好看，超了就留前四个字
    return Array.from(label).slice(0, 4).join('') || '去处';
  }

  function signHintOf(choice, enabled) {
    const src = !enabled && choice.disabledHint ? choice.disabledHint : choice.hint;
    return src ? normalize(app.engine.render(src)) : '';
  }

  function normalize(text) {
    if (SG.EffectParser && SG.EffectParser.normalizeText) return SG.EffectParser.normalizeText(text);
    return String(text == null ? '' : text);
  }

  /**
   * 节点声明了 entrances 就用招牌当入口，否则收起招牌层。
   * 没有坐标的入口不会消失：记在 app.entrancePlan.missing 里，由 renderActions 画成普通按钮。
   * @returns {boolean} 是否已切成招牌模式
   */
  function syncEntrances(node) {
    const ent = SG.Entrances;
    app.entrancePlan = null;
    if (!ent) return false;
    const choices = node ? visibleChoices(node) : [];
    if (!node || !ent.has(node.entrances) || !choices.length) {
      ent.hide();
      return false;
    }
    const items = choices.map((c) => {
      const enabled = app.engine ? app.engine.isEnabled(c) : true;
      return { id: c.id || '', choice: c, label: signLabelOf(c), hint: signHintOf(c, enabled), enabled };
    });
    const res = ent.show(node.entrances, items, (item) => {
      if (!item.enabled) {
        toast(item.hint || '此处眼下还去不得', true);
        return;
      }
      app.audio.choice();
      dispatch({ type: 'choose', id: item.choice.id });
    });
    if (!res || !res.signs.size) return false;
    app.entrancePlan = res;
    return true;
  }

  function entrancesActive() {
    return !!(SG.Entrances && SG.Entrances.isActive());
  }

  function scrollCardTop() {
    const panel = activePanel();
    if (!panel) return;
    const body = panel.querySelector('.panel__body');
    if (body) body.scrollTop = 0;
    const acts = panel.querySelector('.story-actions');
    if (acts) acts.scrollTop = 0;
  }

  function setCard(kind) {
    app.cardKind = CARD_KINDS.includes(kind) ? kind : 'narration';
    // 独白时让场景退到“回忆”里（CSS 压暗），字才读得清
    document.body.classList.toggle('is-thought', app.cardKind === 'thought');
    for (const k of CARD_KINDS) {
      const c = cardOf(k);
      if (c.panel) c.panel.classList.remove('has-overflow');
      if (k === app.cardKind) continue;
      if (c.group) c.group.hidden = true;
      if (c.text) c.text.innerHTML = '';
      if (c.actions) c.actions.innerHTML = '';
    }
    const cur = currentCard();
    if (cur.group) cur.group.hidden = false;
  }

  // ---------- 说话人 / 立绘 ----------

  function resolvePortrait(character, variant) {
    const list = (character && character.portraits) || [];
    let p = variant ? list.find((x) => x.id === variant) : null;
    if (!p) p = list.find((x) => x.default) || list[0];
    if (!p) return null;
    return SG.Assets ? SG.Assets.portraitPath(encodeURI(p.image)) : 'assets/' + encodeURI(p.image);
  }

  function makeMedallion(char, color) {
    const med = document.createElement('div');
    med.className = 'medallion';
    if (color) med.style.borderColor = color;
    const span = document.createElement('span');
    span.textContent = char || '？';
    med.appendChild(span);
    return med;
  }

  function renderSpeaker(node) {
    let name = '';
    let title = '';
    let color = '';
    let url = null;
    let medalChar = '';

    const speakerChar = app.pack.characters.get(node.speaker);
    if (node.speaker === 'player') {
      name = app.playerName || '你';
      color = 'var(--vermillion-2)';
      medalChar = firstChar(name);
    } else if (speakerChar) {
      name = speakerChar.name;
      title = speakerChar.title || '';
      color = speakerChar.color || '';
      medalChar = firstChar(speakerChar.name);
    } else {
      name = node.speaker;
      medalChar = firstChar(node.speaker);
    }
    // 主角同样按节点 portrait 取立绘；没有登记肖像时 resolvePortrait 返回 null，自然回退文字圆章
    if (speakerChar) url = resolvePortrait(speakerChar, node.portrait);

    E.speakerName.textContent = name;
    E.speakerTitle.textContent = title;
    E.speakerTag.style.setProperty('--tag-dot', color || 'var(--gold-2)');

    const key = url || `medal:${medalChar}:${color}`;
    if (E.portraitSlot.dataset.key === key) return;
    E.portraitSlot.dataset.key = key;
    E.portraitSlot.innerHTML = '';

    if (url) {
      // 慢图先用文字圆章顶着：立绘首次用到才请求，图到了且说话人没换再替换。
      const medal = makeMedallion(medalChar, color);
      E.portraitSlot.appendChild(medal);
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.onload = () => {
        if (E.portraitSlot.dataset.key !== key) return; // 说话人已换，旧图不许顶上
        E.portraitSlot.innerHTML = '';
        E.portraitSlot.appendChild(img);
      };
      img.onerror = () => {
        /* 留圆章 */
      };
      img.src = url;
    } else {
      E.portraitSlot.appendChild(makeMedallion(medalChar, color));
    }
  }

  // ---------- 在场人物系统 ----------
  // 卡片条是独立 HUD 层，不进 CARD_KINDS、不参与 setCard() 互斥；
  // 人物菜单 / 送礼 / 详情复用同一层 openModal，任一时刻最多一个。

  function presentStripVisible() {
    return app.mode === 'game' && !!app.presentEntries.length && !app.menuOpen && !app.modalOpen && !app.confirmOpen && !app.ending;
  }

  /** 根据当前模式/模态/拜访态同步卡片条显隐与置灰。 */
  function syncPresentStrip() {
    const el = E.presentStrip;
    if (!el) return;
    const visible = presentStripVisible();
    el.hidden = !visible;
    document.body.classList.toggle('is-visiting', !!(app.engine && app.engine.visiting));
    if (visible) {
      // 拜访态 / 独白时不可点：置灰并撤掉 Tab 焦点
      const inert = !!(app.engine && app.engine.visiting) || app.cardKind === 'thought';
      el.classList.toggle('is-inert', inert);
      el.querySelectorAll('.present-card').forEach((b) => {
        b.tabIndex = inert ? -1 : 0;
      });
    }
  }

  /**
   * 求当前在场列表并重绘卡片条。
   * 两道闸：同一帧内的多次请求合并成一次 DOM 重建；内容签名没变就一个节点都不动。
   * （一次翻页会连着来 presentChanged + stateChanged + nodeEntered，不合并就是三遍。）
   */
  function renderPresentStrip() {
    if (!app.engine || !app.pack) {
      app.presentEntries = [];
      app.presentSig = '';
      app.presentStrip.innerHTML = '';
      syncPresentStrip();
      return;
    }
    const entries = SG.presentList(app.pack, app.engine.state);
    app.presentEntries = entries;
    const sig = entries.map((e) => `${e.char}|${e.label || ''}|${e.portrait || ''}`).join(',');
    syncPresentStrip();
    if (sig === app.presentSig) return; // 内容没变：不重建
    app.presentSig = sig;

    if (!entries.length) {
      if (app.presentFrame) cancelAnimationFrame(app.presentFrame);
      app.presentFrame = 0;
      E.presentStrip.innerHTML = '';
      return;
    }
    if (app.presentFrame) cancelAnimationFrame(app.presentFrame);
    app.presentFrame = requestAnimationFrame(() => {
      app.presentFrame = 0;
      paintPresentStrip(entries);
      syncPresentStrip();
    });
  }

  /** 真正重建卡片条 DOM（只由 renderPresentStrip 调度，一帧最多一次）。 */
  function paintPresentStrip(entries) {
    const el = E.presentStrip;
    if (!el) return;
    const frag = document.createDocumentFragment();
    for (const entry of entries) frag.appendChild(makePresentCard(entry));
    el.innerHTML = '';
    el.appendChild(frag);
  }

  function makePresentCard(entry) {
    const char = app.pack.characters.get(entry.char);
    const name = char ? char.name : entry.char;
    const label = entry.label || (char && char.title) || '';
    const color = (char && char.color) || '';
    const medalChar = firstChar(name);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'present-card';
    btn.dataset.char = entry.char;
    btn.setAttribute('aria-label', `与${name}互动`);

    const face = document.createElement('span');
    face.className = 'present-card__face';
    const url = char ? resolvePortrait(char, entry.portrait) : null;
    if (url) {
      // 卡片条只有几十像素，先用圆章顶上，图到了再换，避免人物条整排空着等图。
      face.appendChild(makeMedallion(medalChar, color));
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.onload = () => {
        if (!face.isConnected) return; // 卡片条已重绘，旧元素作废
        face.innerHTML = '';
        face.appendChild(img);
      };
      img.onerror = () => {
        /* 留圆章 */
      };
      img.src = url;
    } else {
      face.appendChild(makeMedallion(medalChar, color));
    }
    btn.appendChild(face);

    const meta = document.createElement('span');
    meta.className = 'present-card__meta';
    const nameEl = document.createElement('span');
    nameEl.className = 'present-card__name';
    nameEl.textContent = name;
    meta.appendChild(nameEl);
    if (label) {
      const labelEl = document.createElement('span');
      labelEl.className = 'present-card__label';
      labelEl.textContent = label;
      meta.appendChild(labelEl);
    }
    btn.appendChild(meta);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (app.engine && app.engine.visiting) return; // 拜访态卡片条不可点
      app.audio && app.audio.choice();
      openCharacterMenu(entry);
    });
    return btn;
  }

  function relationOfEntry(charId) {
    if (!app.engine) return { familiarity: 0, friendliness: 0 };
    const rel = app.engine.state.relations[charId] || {};
    return { familiarity: rel.familiarity || 0, friendliness: rel.friendliness || 0 };
  }

  function portraitHtml(entry, big) {
    const char = app.pack.characters.get(entry.char);
    const name = char ? char.name : entry.char;
    const color = (char && char.color) || '';
    const url = char ? resolvePortrait(char, entry.portrait) : null;
    if (!url) return `<div class="present-detail__medallion"><div class="medallion" style="border-color:${escapeHtml(color)}"><span>${escapeHtml(firstChar(name))}</span></div></div>`;
    const cls = big ? 'present-detail__portrait present-detail__portrait--big' : 'present-detail__portrait';
    return `<div class="${cls}"><img src="${escapeHtml(url)}" alt="${escapeHtml(name)}" data-fallback-char="${escapeHtml(firstChar(name))}" data-fallback-color="${escapeHtml(color)}"></div>`;
  }

  function bindPortraitFallback(scope) {
    scope.querySelectorAll('.present-detail__portrait img').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          const wrap = img.parentElement;
          if (!wrap) return;
          wrap.innerHTML = `<div class="medallion" style="border-color:${img.dataset.fallbackColor || ''}"><span>${escapeHtml(img.dataset.fallbackChar || '？')}</span></div>`;
        },
        { once: true }
      );
    });
  }

  /** 人物菜单：标题＝角色名，头部＝立绘＋身份＋关系一行。 */
  function openCharacterMenu(entry) {
    const char = app.pack.characters.get(entry.char);
    if (!char) return;
    app.presentFor = entry;
    const name = char.name;
    const title = entry.label || char.title || '';
    const rel = relationOfEntry(entry.char);
    const hasTalk = !!(entry.talkNode && app.pack.nodes.has(entry.talkNode));
    const gifts = app.engine ? app.engine.availableGifts(entry) : [];
    // 通用关系动作只属于“非剧情对话”的人物菜单；服务性角色引擎直接不给。
    const bonds = app.engine ? SG.npcBondsOf(app.pack, app.engine.state, entry.char) : [];
    const bondOffers = app.engine ? app.engine.npcActions(entry).filter((o) => !o.done) : [];

    const talkDisabled = !hasTalk;
    const giftDisabled = gifts.length === 0;
    const bondButtons = bondOffers
      .map((o) => {
        const a = o.action;
        const note = o.disabledReason || `友好 ${o.friendliness}/${o.minFriendliness}`;
        return `<button class="btn btn--wide present-menu__btn" type="button" data-act="bond" data-bond="${escapeHtml(a.id)}" ${
          o.disabledReason ? 'disabled' : ''
        }><span>${escapeHtml(a.label)}</span><small>${escapeHtml(note)}</small></button>`;
      })
      .join('');
    const bondLine = bonds.length
      ? `<div class="present-menu__bonds">名分：${bonds.map((b) => escapeHtml(b.label)).join('、')}</div>`
      : '';
    const body = `
      <div class="present-menu__head">
        ${portraitHtml(entry, false)}
        <div class="present-menu__id">
          <div class="present-menu__name">${escapeHtml(name)}</div>
          <div class="present-menu__title">${escapeHtml(title)}</div>
          <div class="present-menu__rel">熟悉 ${rel.familiarity} · 友好 ${rel.friendliness}</div>
          ${bondLine}
        </div>
      </div>
      <div class="present-menu__actions">
        <button class="btn btn--wide present-menu__btn" type="button" data-act="talk" ${talkDisabled ? 'disabled' : ''}>
          <span>聊天</span>${talkDisabled ? '<small>此刻无话可说</small>' : ''}
        </button>
        <button class="btn btn--wide present-menu__btn" type="button" data-act="gift" ${giftDisabled ? 'disabled' : ''}>
          <span>送礼</span>${giftDisabled ? '<small>囊中羞涩</small>' : ''}
        </button>
        ${bondButtons}
        <button class="btn btn--wide btn--ghost present-menu__btn" type="button" data-act="detail"><span>查看详情</span></button>
      </div>`;
    openModal(escapeHtml(name), body, 'modal--present');
    bindPortraitFallback(E.modalBody);
    E.modalBody.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        if (act === 'talk') startVisit(entry);
        else if (act === 'gift') openGiftModal(entry);
        else if (act === 'bond') proposeNpcAction(entry, b.dataset.bond);
        else if (act === 'detail') openDetailModal(entry);
      });
    });
  }

  /** 通用关系动作：先确认，再由引擎判好感；答应/婉拒都用对方的口吻回一句。 */
  function proposeNpcAction(entry, actionId) {
    if (!app.engine || !entry) return;
    const offer = app.engine.npcActions(entry).find((o) => o.action.id === actionId);
    const char = app.pack.characters.get(entry.char);
    if (!offer || !char) return;
    askConfirm(`向${char.name}提「${offer.action.label}」？`, offer.action.label).then((ok) => {
      if (!ok) return;
      const res = dispatch({ type: 'npcAction', entry, action: actionId });
      if (!res.ok) return;
      renderPresentStrip();
      openNpcActionResult(entry, res.result);
    });
  }

  /** 动作结果：答应就列关系变化，婉拒就点明差多少友好度；关掉回人物菜单。 */
  function openNpcActionResult(entry, result) {
    if (!result) return;
    const char = app.pack.characters.get(entry.char);
    const name = char ? char.name : result.name;
    const rel = relationOfEntry(result.char);
    const chips = (result.notices || [])
      .filter((n) => n && n.text)
      .map((n) => `<span class="chip">${escapeHtml(n.text)}</span>`)
      .join('');
    const verdict = result.accepted ? '应下了' : '婉拒了';
    const body = `
      <div class="present-detail npc-action-result">
        ${portraitHtml(entry, false)}
        <div class="present-detail__info">
          <div class="present-detail__name">${escapeHtml(name)}</div>
          <div class="present-detail__title">${escapeHtml(result.action.label)} · ${verdict}</div>
          <p class="npc-action__line">${escapeHtml(result.line)}</p>
          ${
            result.accepted
              ? `<div class="chip-row">${chips}</div><p class="empty-note">此刻友好 ${rel.friendliness}。</p>`
              : `<p class="empty-note">友好 ${result.friendliness}/${result.minFriendliness}，还没到开口的时候。</p>`
          }
        </div>
      </div>`;
    openModal(`${escapeHtml(result.action.label)} · ${escapeHtml(name)}`, body, 'modal--present-detail');
    bindPortraitFallback(E.modalBody);
    // 结果关掉后回到人物菜单：名分与按钮都按新状态重算。
    app.detailReturnEntry = entry;
  }

  /** 送礼模态：列出本次可送物品（每件送 1），二次确认后结算。 */
  function openGiftModal(entry) {
    const char = app.pack.characters.get(entry.char);
    const gifts = app.engine ? app.engine.availableGifts(entry) : [];
    app.presentFor = entry;
    if (!char) return;
    if (!gifts.length) {
      toast('囊中羞涩，没有可送的东西', false);
      openCharacterMenu(entry);
      return;
    }
    const rows = gifts
      .map((g) => {
        const item = app.pack.items.get(g.item);
        const count = app.engine.state.items[g.item] || 0;
        const name = item ? item.name : g.item;
        const fx = [];
        if (g.friendliness) fx.push(`友好 +${g.friendliness}`);
        if (g.familiarity) fx.push(`熟悉 +${g.familiarity}`);
        const once = g.once ? ' · 仅此一次' : '';
        return `<button class="gift-row" type="button" data-item="${escapeHtml(g.item)}">
          <span class="gift-row__name">${escapeHtml(name)} <small>×${count} · 送 1</small></span>
          <span class="gift-row__fx">${escapeHtml(fx.join('，') + once)}</span>
        </button>`;
      })
      .join('');
    const body = `<p class="modal-intro">挑一件送给${escapeHtml(char.name)}。每次只送一件。</p><div class="gift-list">${rows}</div>`;
    openModal('送礼 · ' + escapeHtml(char.name), body, 'modal--gift');
    E.modalBody.querySelectorAll('.gift-row').forEach((b) => {
      b.addEventListener('click', () => {
        const itemId = b.dataset.item;
        const g = gifts.find((x) => x.item === itemId);
        if (!g) return;
        const item = app.pack.items.get(itemId);
        askConfirm(`把「${item ? item.name : itemId}」送给${char.name}？`, '送').then((ok) => {
          if (!ok) return;
          const res = dispatch({ type: 'gift', entry, item: itemId });
          if (!res.ok) return;
          renderPresentStrip(); // 本次交互完成后统一重算，避免点击目标中途消失（规格 §6.8）
          openCharacterMenu(entry); // 回人物菜单便于查看变化 / 连送
        });
      });
    });
  }

  /** 查看详情：大立绘 + 简介 + 好感进度条（纯展示，不改状态）。 */
  function openDetailModal(entry) {
    const char = app.pack.characters.get(entry.char);
    if (!char) return;
    app.presentFor = entry;
    const name = char.name;
    const title = entry.label || char.title || '';
    const desc = char.desc || '';
    const rel = relationOfEntry(entry.char);
    const max = app.pack.rules.relationMax || 100;
    const familiarPct = Math.max(0, Math.min(100, (rel.familiarity / max) * 100));
    const friendPct = Math.max(0, Math.min(100, (rel.friendliness / max) * 100));
    const bonds = app.engine ? SG.npcBondsOf(app.pack, app.engine.state, entry.char) : [];
    const body = `
      <div class="present-detail">
        ${portraitHtml(entry, true)}
        <div class="present-detail__info">
          <div class="present-detail__name">${escapeHtml(name)}</div>
          <div class="present-detail__title">${escapeHtml(title)}</div>
          <p class="present-detail__desc">${escapeHtml(desc)}</p>
          <div class="present-detail__bars">
            <div class="present-bar"><span class="present-bar__k">熟悉</span><span class="present-bar__track"><span class="present-bar__fill" style="--v:${familiarPct.toFixed(1)}%"></span></span><span class="present-bar__v">${rel.familiarity}</span></div>
            <div class="present-bar"><span class="present-bar__k">友好</span><span class="present-bar__track"><span class="present-bar__fill present-bar__fill--red" style="--v:${friendPct.toFixed(1)}%"></span></span><span class="present-bar__v">${rel.friendliness}</span></div>
          </div>
          ${bonds.length ? `<div class="present-menu__bonds">名分：${bonds.map((b) => escapeHtml(b.label)).join('、')}</div>` : ''}
        </div>
      </div>`;
    openModal(escapeHtml(name) + ' · 详情', body, 'modal--present-detail');
    bindPortraitFallback(E.modalBody);
    // 详情从人物菜单点进来，关掉时退回菜单而不是把整层模态都关掉。
    app.detailReturnEntry = entry;
  }

  /** 进入拜访态：关闭人物菜单，调用引擎 visit，显示对话卡。 */
  function startVisit(entry) {
    if (!entry.talkNode || !app.engine) return;
    closeModal();
    app.presentFor = null;
    dispatch({ type: 'talk', node: entry.talkNode, char: entry.char });
  }

  /** 告辞：退出拜访态。 */
  function leaveVisit() {
    if (app.engine && app.engine.visiting) dispatch({ type: 'endVisit' });
  }

  // ---------- 节点渲染 ----------

  function engineOf() {
    return app.engine;
  }

  /** 只在真正进入剧情时露出右上角【功能】；标题、创建、结局都不显示，避免透出。 */
  function setGameChrome(visible) {
    if (!E.functionBtn) return;
    E.functionBtn.hidden = !visible;
    if (!visible) {
      toggleMenu(false);
      if (SG.Entrances) SG.Entrances.hide();
    }
    syncPresentStrip();
  }

  async function showNode(node) {
    if (!node || !app.engine) return;
    let seq = ++app.nodeSeq;
    setGameChrome(true);
    app.node = node;
    // 待结算的挑战事务由引擎持有（app.engine.pendingChallenge），界面不再自存一份，
    // 免得演出收尾与读档各清一次、状态对不上。
    app.ending = node.ending || app.ending;
    app.mode = 'game';

    const state = app.engine.state;
    const visiting = !!(app.engine && app.engine.visiting);
    const loc = node.location || state.location;
    if (loc && !visiting) {
      if (loc !== app.lastLocation) {
        // 场景切换即作废上一场景的在途演出：递增 seq、停 typewriter、清 beat/typing。
        // 当前 showNode 同步接续，不受影响（seq 跟进新值）。
        resetNodeFlow();
        seq = app.nodeSeq;
        SG.Scenes.show(loc);
        app.lastLocation = loc;
        showSceneBanner(node);
      } else if (app.engine.gameDay !== app.lastDay) {
        showSceneBanner(node);
      }
    }
    app.lastDay = app.engine.gameDay;
    prefetchNextScene(node);

    // 先解析演出：去掉标记后正文可能整段为空，这类节点不该留下空白卡片
    const parsed = SG.EffectParser.parseEffects(app.engine.render(node.text || ''));
    const cleanText = parsed.cleanText;
    const effects = parsed.effects;
    const hasText = !!cleanText.trim();
    const hasChoices = visibleChoices(node).length > 0;
    const hasInteraction = !!(node.ending || node.challenge || hasChoices);

    clearActions();
    // 街上的去处：有 entrances 的节点把选项换成建筑上的招牌，正文先打着字，招牌已在画上
    syncEntrances(node);

    // 纯演出节点（只有音效/画面/动作提示，没有正文也没有选项）：
    // 收起卡片，让画面和声音自己说话，演出完自动翻到下一节点。
    if (!hasText && !hasInteraction) {
      app.beat = true;
      app.typewriter && app.typewriter.stop();
      app.typing = false;
      hideCards();
      setHint('');
      setNext(false);
      await runEffects(effects);
      if (seq !== app.nodeSeq) return;
      await new Promise((r) => setTimeout(r, 320));
      if (seq !== app.nodeSeq) return;
      app.beat = false;
      if (app.engine && !app.engine.ended && node.next) dispatch({ type: 'continue' });
      return;
    }
    app.beat = false;

    if (node.voice === 'thought' || parsed.thought) {
      // 内心独白：不占说话人签和立绘，只留一行浮在画面上的心声
      setCard('thought');
    } else if (node.speaker) {
      setCard('dialogue');
      renderSpeaker(node);
    } else {
      setCard('narration');
    }
    markTextless(!hasText);

    setNext(false);
    scrollCardTop();
    await renderText(node, cleanText, effects, seq);
  }

  /** 节点里玩家真正能选的选项（已按条件过滤）。 */
  function visibleChoices(node) {
    return (node.choices || []).filter((c) => !app.engine || app.engine.isVisible(c));
  }

  /**
   * 执行一节点的演出；失败只告警，不阻塞剧情。
   * 取消与否交给演出层：Stage.play 记下当下纪元，reset() 之后剩下的音效和画面自动停。
   */
  function runEffects(effects) {
    if (!effects || !effects.length) return Promise.resolve(true);
    return SG.Stage.play(effects, {
      audio: app.audio,
      scenes: SG.Scenes,
      engine: app.engine,
    }).catch((err) => {
      console.warn('[Effect] 执行失败', err);
      return true;
    });
  }

  /** 纯演出节点：三张卡片都收起。 */
  function hideCards() {
    document.body.classList.remove('is-thought');
    for (const k of CARD_KINDS) {
      const c = cardOf(k);
      if (c.group) c.group.hidden = true;
    }
  }

  /** 只有动作提示、没有正文的节点：卡片保留（用于选项/按钮），收起空的正文区。 */
  function markTextless(on) {
    for (const k of CARD_KINDS) {
      const c = cardOf(k);
      if (c.panel) c.panel.classList.toggle('is-textless', !!on);
    }
  }

  async function renderText(node, cleanText, effects, seq) {
    const el = activeText();
    const text = cleanText == null ? '' : cleanText;
    const fx = effects || [];

    app.typewriter && app.typewriter.stop();
    el.innerHTML = '';
    app.typing = true;
    setHint(tapText('点击显示全文', '轻点显示全文'));
    setNext(false);

    // 演出与文字并行：正文立刻开始出现，音效/震屏在后台跑，
    // 不再让一条“音效 1 秒”把正文拖延一秒。
    const fxPromise = runEffects(fx);

    if (!text.trim()) {
      app.typing = false;
      renderActions();
      refreshHint();
      fxPromise.catch(() => {});
      return;
    }

    app.typewriter = new Typewriter({
      container: el,
      text,
      speed: app.instant ? 'instant' : app.speed,
      // 心声不逐字打出来：整段浮现才像“心里忽然明白”，也让中文断行能整体平衡
      instant: app.instant || app.cardKind === 'thought',
      onDone: () => {
        if (seq != null && seq !== app.nodeSeq) return;
        app.typing = false;
        renderActions();
      },
    });

    if (app.typing) {
      setHint(tapText('点击显示全文', '轻点显示全文'));
      setNext(false);
    }
    fxPromise.catch(() => {});
  }

  function finishTyping() {
    if (app.typewriter && !app.typewriter.done) app.typewriter.finish();
  }

  function renderActions() {
    const node = app.node;
    const box = activeActions();
    if (!node || !box) return;
    box.innerHTML = '';
    app.choiceButtons = [];

    // 拜访态：选项区顶部常驻【告辞】按钮，点击退出拜访回场景。
    if (app.engine && app.engine.visiting) {
      const leave = document.createElement('button');
      leave.type = 'button';
      leave.className = 'btn btn--ghost btn--wide visit-leave';
      leave.textContent = '告辞 · 离开对话';
      leave.addEventListener('click', (e) => {
        e.stopPropagation();
        app.audio && app.audio.choice();
        leaveVisit();
      });
      box.appendChild(leave);
      // 拜访终点叶子只有告辞一个动作，直接返回
      if (node.visitEnd) {
        setHint('点击告辞回到场景 · 按 Esc 亦可');
        setNext(false);
        return;
      }
    }

    if (node.ending) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--primary btn--wide';
      btn.textContent = '落款 · 看结局';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        app.audio.stamp();
        showEnding(node.ending);
      });
      box.appendChild(btn);
      setHint('这一程到此为止');
      setNext(false);
      return;
    }

    if (node.challenge) {
      renderChallenge(node.challenge, box);
      setHint(tapText('选一个答案', '轻点一个答案'));
      setNext(false);
      return;
    }

    const visible = (node.choices || []).filter((c) => app.engine.isVisible(c));
    if (visible.length) {
      const plan = app.entrancePlan;
      if (plan && plan.signs && plan.signs.size) {
        // 招牌 + 缺坐标的回退按钮：顺序一律按内容里的选项顺序，
        // 数字键 1..n 与屏幕上看得见的入口逐个对应（不多不少）。
        app.choiceButtons = [];
        visible.forEach((choice) => {
          const el = plan.signs.get(choice.id || '');
          if (el) {
            app.choiceButtons.push(el);
            return;
          }
          const btn = makeChoiceButton(choice, app.choiceButtons.length);
          mountChoice(btn);
        });
        setHint(tapText('点街上的招牌', '轻点招牌进店'));
        setNext(false);
        // 正文打完卡片才到最终高度，这时再钉一次招牌，免得压在字上
        SG.Entrances.place();
        layoutChoiceFloat();
        return;
      }
      visible.forEach((choice, i) => {
        mountChoice(makeChoiceButton(choice, i));
      });
      // 选项已独立悬空，无需再用底部文案提示「怎么选」；正文溢出时仍会自动补「上下滑动」
      setHint('');
      setNext(false);
      layoutChoiceFloat();
      return;
    }

    if (node.next) {
      setHint(tapText('点击继续 · Enter', '轻点继续'));
      setNext(true);
      return;
    }

    setHint('');
    setNext(false);
  }

  function makeChoiceButton(choice, index) {
    const enabled = app.engine.isEnabled(choice);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice';
    btn.style.setProperty('--i', String(index));
    btn.disabled = !enabled;
    btn.dataset.choice = choice.id;

    const num = document.createElement('span');
    num.className = 'choice__num';
    num.textContent = String(index + 1);

    const body = document.createElement('span');
    body.className = 'choice__body';

    const text = document.createElement('span');
    text.className = 'choice__text';
    const rawLabel = app.engine.render(choice.text);
    text.textContent =
      SG.EffectParser && SG.EffectParser.normalizeText
        ? SG.EffectParser.normalizeText(rawLabel)
        : rawLabel;
    body.appendChild(text);

    // 选项只留正文：hint / disabledHint 不再排成按钮下方的小字，卡片更干净。
    // 灰显项的原因保留为悬停提示，鼠标停上去仍能知道差什么，但不占版面。
    if (!enabled && choice.disabledHint) {
      const locked = normalize(app.engine.render(choice.disabledHint));
      if (locked) btn.title = locked;
    }

    btn.appendChild(num);
    btn.appendChild(body);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!enabled) return;
      app.audio.choice();
      dispatch({ type: 'choose', id: choice.id });
    });
    app.choiceButtons.push(btn);
    return btn;
  }

  /** 当前节点上待结算的挑战事务：唯一来源是引擎（读档恢复的也在里面）。 */
  function pendingTxn() {
    const p = app.engine && app.engine.pendingChallenge;
    return p && app.node && p.nodeId === app.node.id ? p : null;
  }

  function renderChallenge(ch, box) {
    const pending = pendingTxn();
    if (pending) {
      // 已答未结算（例如读档回来）：只给“继续结算”，选项不再出现，重答这条路是关死的。
      renderPendingChallenge(ch, pending, box);
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'challenge';

    const head = document.createElement('div');
    head.className = 'challenge__head';
    if (ch.title) {
      const title = document.createElement('div');
      title.className = 'challenge__title';
      title.textContent = ch.title;
      head.appendChild(title);
    }
    if (ch.prompt) {
      const prompt = document.createElement('div');
      prompt.className = 'challenge__prompt';
      prompt.textContent = app.engine.render(ch.prompt);
      head.appendChild(prompt);
    }
    wrap.appendChild(head);

    const list = document.createElement('div');
    list.className = 'challenge__options';
    ch.options.forEach((option, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      btn.style.setProperty('--i', String(i));
      const num = document.createElement('span');
      num.className = 'choice__num';
      num.textContent = String(i + 1);
      const text = document.createElement('span');
      text.className = 'choice__text';
      text.textContent = app.engine.render(option);
      const body = document.createElement('span');
      body.className = 'choice__body';
      body.appendChild(text);
      btn.appendChild(num);
      btn.appendChild(body);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        answerChallenge(i);
      });
      app.choiceButtons.push(btn);
      list.appendChild(btn);
    });
    wrap.appendChild(list);
    box.appendChild(wrap);
  }

  /**
   * 已答未结算：把“已经答过”摊开给玩家看，只留一个继续按钮。
   * 读档、切场景、刷新之后都走这里，所以不存在“重选一次再领奖”。
   */
  function renderPendingChallenge(ch, pending, box) {
    const wrap = document.createElement('div');
    wrap.className = 'challenge challenge--pending';
    const head = document.createElement('div');
    head.className = 'challenge__head';
    if (ch.title) {
      const title = document.createElement('div');
      title.className = 'challenge__title';
      title.textContent = ch.title;
      head.appendChild(title);
    }
    const note = document.createElement('div');
    note.className = 'challenge__prompt';
    // 有存档里的结果文字就原样恢复：只恢复“看到什么”，不重播动画、不重发奖励。
    const restored = app.engine && app.engine.pendingResult;
    const savedText = restored && restored.nodeId === app.node.id ? restored.text : '';
    note.textContent = savedText
      || `本题已作答（${pending.correct ? '答对' : '答错'}），结果待结算：不能重选，点「继续」结算奖励。`;
    if (savedText) {
      const tip = document.createElement('div');
      tip.className = 'challenge__prompt';
      tip.textContent = `本题已作答（${pending.correct ? '答对' : '答错'}），结果待结算：不能重选，点「继续」结算奖励。`;
      head.appendChild(note);
      head.appendChild(tip);
    } else {
      head.appendChild(note);
    }
    wrap.appendChild(head);

    const list = document.createElement('div');
    list.className = 'challenge__options';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice choice--pending';
    btn.style.setProperty('--i', '0');
    const num = document.createElement('span');
    num.className = 'choice__num';
    num.textContent = '→';
    const text = document.createElement('span');
    text.className = 'choice__text';
    text.textContent = '继续（结算这题的结果）';
    const body = document.createElement('span');
    body.className = 'choice__body';
    body.appendChild(text);
    btn.appendChild(num);
    btn.appendChild(body);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      app.audio.choice();
      if (!dispatch({ type: 'settle', token: pending.token }).ok) toast('挑战结算失败，状态未变，请再试一次', true);
    });
    app.choiceButtons.push(btn);
    list.appendChild(btn);
    wrap.appendChild(list);
    box.appendChild(wrap);
  }

  async function answerChallenge(index) {
    const ch = app.node && app.node.challenge;
    if (!ch) return;
    if (pendingTxn()) return; // 已经答过，等结算
    const outcomePreview = index === Number(ch.answer) ? ch.success : ch.failure;
    const hasText = !!(outcomePreview && outcomePreview.text);
    app.audio.choice();
    // 引擎只登记待提交事务：不发奖、不跳节点。有结果文字时把“已答”写进状态，
    // 这样这一页存了档、刷新回来也是同一个结果页，而不是重新出现选项。
    const answered = dispatch({ type: 'challenge', index, defer: true, persist: hasText });
    const result = answered && answered.ok ? answered.result : null;
    if (!result) return;
    const outcome = result.outcome;
    if (!outcome || !result.token) return;

    // 没有结果文字：点击选项即视为“继续”，立刻原子提交（结算后统一走一次自动存档）。
    if (!hasText) {
      if (!dispatch({ type: 'settle', token: result.token }).ok) toast('挑战结算失败，状态未变，请再试一次', true);
      return;
    }

    // 唯一一次自动存档：把“已答未结算”落进自动档（结算时会再存一次终态）。
    autosaveNow(); // 已答未结算：立刻落盘，刷新回来仍是结果页
    clearActions();
    const el = activeText();
    el.innerHTML = '';
    app.typing = true;
    setHint(tapText('点击显示全文', '轻点显示全文'));
    setNext(false);
    app.typewriter && app.typewriter.stop();

    const rawText = app.engine.render(outcome.text);
    const { cleanText, effects } = SG.EffectParser.parseEffects(rawText);

    if (effects.length > 0) {
      await SG.EffectParser.executeEffects(effects, {
        audio: app.audio,
        scenes: SG.Scenes,
        engine: app.engine,
      });
    }

    app.typewriter = new Typewriter({
      container: el,
      text: cleanText,
      speed: app.instant ? 'instant' : app.speed,
      instant: app.instant,
      onDone: () => {
        app.typing = false;
        setHint(tapText('点击继续 · Enter', '轻点继续'));
        setNext(true);
      },
    });
    if (app.typing) {
      setHint(tapText('点击显示全文', '轻点显示全文'));
      setNext(false);
    }
    scrollCardTop();
  }

  // ---------- 场景名 ----------

  function showSceneBanner(node) {
    const state = app.engine.state;
    const loc = state.location ? app.pack.locations.get(state.location) : null;
    const name = loc ? loc.name : state.chapter || '';
    if (!name) return;
    const meta = [];
    const day = app.engine.gameDay;
    if (day != null) meta.push(`第${day}日`);
    if (state.time) meta.push(state.time);
    E.bannerName.textContent = name;
    E.bannerMeta.textContent = meta.join(' · ');
    E.sceneBanner.classList.remove('is-show');
    void E.sceneBanner.offsetWidth;
    E.sceneBanner.classList.add('is-show');
  }

  // ---------- 前进 ----------

  function advance() {
    if (app.mode !== 'game') return;
    if (app.beat) return; // 纯演出节点进行中，不允许点击抢跑
    if (app.menuOpen || app.modalOpen || app.confirmOpen) return;
    if (app.typing) {
      finishTyping();
      return;
    }
    // 待结算的挑战由引擎持有（读档恢复的也在），界面只负责把“继续”交回去。
    const pending = app.engine && app.engine.pendingChallenge;
    if (pending && app.node && pending.nodeId === app.node.id) {
      if (!dispatch({ type: 'settle', token: pending.token }).ok) toast('挑战结算失败，状态未变，请再试一次', true);
      return;
    }
    const node = app.node;
    if (!node) return;
    // 拜访态：终点叶子点画面＝告辞；其余节点照常推进（引擎走 visitEnter，不写主线存档）
    if (app.engine && app.engine.visiting) {
      if (node.visitEnd) {
        leaveVisit();
        return;
      }
      if (node.next) dispatch({ type: 'continue' });
      return;
    }
    if (node.ending) {
      showEnding(node.ending);
      return;
    }
    if (node.next && !app.engine.ended) dispatch({ type: 'continue' });
  }

  // ---------- 结局 ----------

  /** 结局正文比卡片高时，底部留一层淡出，让“下面还有”看得出来。 */
  function syncEndingFade() {
    const box = E.endingText;
    if (!box) return;
    const rest = box.scrollHeight - box.clientHeight - box.scrollTop;
    box.classList.toggle('is-more', rest > 6);
    if (E.endingMore) E.endingMore.hidden = rest <= 6;
  }

  function showEnding(ending) {
    if (!ending) return;
    app.mode = 'ending';
    setGameChrome(false);
    app.typewriter && app.typewriter.stop();
    const eng = app.engine;
    E.endingTitle.textContent = eng.render(ending.title || '');
    const rank = ending.rank ? eng.render(ending.rank) : '';
    E.endingRank.textContent = rank;
    E.endingText.innerHTML = paragraphsHtml(eng.render(ending.text || ''));
    E.endingText.scrollTop = 0;
    showOverlay('ending-screen');
    syncEndingFade();
    requestAnimationFrame(syncEndingFade);
    setTimeout(syncEndingFade, 150);
    app.audio.stamp();
    autosaveNow(); // 结局落款：立刻落盘
  }

  /** 换局/读档/回标题/换场景时清掉演出状态，避免上一幕的自动前进与音效把新局拖走。 */
  function resetNodeFlow() {
    app.nodeSeq++;
    app.beat = false;
    app.typing = false;
    if (app.typewriter) app.typewriter.stop();
    app.typewriter = null;
    // 演出层一次清干净：定时器、残留遮罩、在途效果（含延迟音效）
    SG.Stage.reset();
    // 背景那边同样作废在途图片请求，旧图不许覆盖新场景
    if (SG.Scenes) SG.Scenes.cancel();
  }

  function startNewGame(name, gender) {
    // 若由调试深链进入，预览开关必须已在 handleQuery 中设置；这里兜底同步给 SaveStore。
    SG.SaveStore.setPreviewMode(app.preview);
    const pc = app.pack.playerCreation || {};
    const finalName = (name || '').trim() || pc.defaultName || '无名客';
    app.playerName = finalName;
    app.gender = gender || pc.defaultGender || 'male';
    const state = SG.newState(app.pack, app.playerName, app.gender);
    app.engine = new SG.StoryEngine(app.pack, state);
    bindEngine(app.engine);
    session.begin(app.pack, app.engine);
    hideOverlay('title-screen');
    hideOverlay('creation-screen');
    hideOverlay('ending-screen');
    closeModal();
    app.mode = 'game';
    app.lastLocation = null;
    app.lastDay = null;
    app.ending = null;
    app.presentEntries = [];
    app.presentFor = null;
    document.body.classList.remove('is-visiting');
    resetNodeFlow();
    app.engine.start();
    autosave();
  }

  function loadState(data, info) {
    const state = data.state;
    // 先失效旧局的所有在途演出，再改状态 / 换引擎，避免旧续段把读档后的画面拖走。
    resetNodeFlow();
    // 读档也得过剧情准入：落点有死人、前提不成立时先沿兜底改道；
    // 改不了就整份不读，绝不把死人拉回现场。此时旧引擎/旧画面一根手指没动。
    const landing = SG.resolveSaveLanding
      ? SG.resolveSaveLanding(app.pack, state, state.currentNode)
      : { ok: true };
    if (!landing.ok) {
      toast(`读档失败：${landing.reason}`, true);
      return false;
    }
    if (landing.redirectedFrom) {
      state.currentNode = landing.nodeId;
      if (landing.node.chapter != null) state.chapter = landing.node.chapter;
      if (landing.node.location != null) state.location = landing.node.location;
    }
    // 老档若缺少 state.day，用镜像值做一次性迁移；之后界面只读 state.day。
    if (state.day == null && typeof state.vars.day === 'number' && Number.isFinite(state.vars.day) && state.vars.day > 0) {
      state.day = state.vars.day;
    }
    // 防御：临时班底与存档场景不符时清空，防止跨场景残留（规格 §5.2）
    if (state.presentTemp && state.presentTemp.location !== state.location) state.presentTemp = null;
    app.playerName = SG.playerNameOf(state) || '无名客';
    app.gender = state.vars['player.gender'] || 'male';
    app.engine = new SG.StoryEngine(app.pack, state);
    bindEngine(app.engine);
    session.begin(app.pack, app.engine);
    hideOverlay('title-screen');
    hideOverlay('creation-screen');
    hideOverlay('ending-screen');
    closeModal();
    app.mode = 'game';
    app.lastLocation = null;
    app.lastDay = null;
    app.presentEntries = [];
    app.presentFor = null;
    document.body.classList.remove('is-visiting');
    app.ending = state.currentNode && app.pack.nodes.get(state.currentNode)?.ending;
    const ok = app.engine.restoreTo(state.currentNode);
    if (!ok) {
      toast('读档失败：存档所在的剧情前提前不成立（人物已不在 / 条件不满足）', true);
      return false;
    }
    autosave();
    if (data.__migrated) toast(`旧版存档已迁移：${data.__migrated.from} → ${data.__migrated.to}`, false);
    const landed = data.__landing || (landing.redirectedFrom ? { to: landing.nodeId } : null);
    if (landed) {
      const node = app.pack.nodes.get(landed.to);
      const where = node && node.chapter ? `「${node.chapter}」` : '安全的下一段';
      toast(`存档原来的场面已不成立，已改落到${where}`, true);
    }
    if (info && info.volatile) toast('这份存档只在本页内存里（未写入本机）', true);
    toast('已读档', false);
    return true;
  }

  function bindEngine(engine) {
    engine.on('nodeEntered', (node) => {
      // 主线节点才自动存档；拜访态不走这里（走 visitNodeEntered），存档位置永远写主线。
      showNode(node);
      renderPresentStrip();
      autosave();
    });
    engine.on('visitStarted', () => {
      syncPresentStrip();
    });
    engine.on('visitNodeEntered', (node) => {
      // 拜访态：渲染对话卡，但不自动存档、不改场景横幅逻辑外的状态
      showNode(node);
      syncPresentStrip();
    });
    engine.on('visitReachedEnd', () => {
      // 终点叶子：确保卡片条保持置灰，告辞按钮由 renderActions 渲染
      syncPresentStrip();
    });
    engine.on('visitEnded', () => {
      syncPresentStrip();
    });
    engine.on('presentChanged', () => {
      renderPresentStrip();
    });
    engine.on('stateChanged', () => {
      // 送礼/聊天效果可能改变 showIf（flag/物品/关系）→ 重算在场列表
      if (app.engine) renderPresentStrip();
    });
    engine.on('notice', (n) => toast(n.text, n.important));
    engine.on('blocked', (message) => toast(message, true));
    engine.on('gameEnded', (ending) => {
      app.ending = ending;
    });
  }

  function currentSummary() {
    if (app.node && app.node.ending) return `结局 · ${app.engine.render(app.node.ending.title)}`;
    return app.engine ? app.engine.sceneSummary : '';
  }

  /**
   * 存档调度：写档时机、合并与结果判读都在这里，界面只负责把结果说给玩家听。
   * 一次有效提交只自动存档一次——同一轮里连着的多个事件会被 Session 合并。
   */
  const session = new SG.Session({
    summarize: () => currentSummary(),
    onResult: (res) => {
      if (app.preview) return; // 预览态的结果由预览文案统一说明
      if (!res || !res.ok) {
        markNoSave((res && res.error) || '自动存档失败');
        return;
      }
      if (res.persisted) clearMemoryOnly();
      else if (res.storedInMemory) markMemoryOnly(res.error);
      else markNoSave(res.error || '自动存档失败');
    },
  });

  function autosave() {
    if (!app.engine) return;
    // 待结算的挑战由引擎随状态一起保存（pendingChallenge），不再跳过写档；
    // 读回后也只可能继续结算一次，不会重选或重复发奖。
    session.save('auto');
  }

  /** 必须立刻落盘的时刻：已答未结算、结局落款。 */
  function autosaveNow() {
    if (!app.engine) return;
    session.saveNow('auto');
  }

  // ---------- 标题 / 创建 ----------

  function refreshTitle() {
    // “继续上次”只认正式槽位；预览态下也绝不把内存预览档显示为正式进度。
    const latest = SG.SaveStore.latest(app.pack, { mode: 'formal' });
    const btn = E.titleContinue;
    if (latest) {
      btn.disabled = false;
      btn.textContent = latest.day != null ? `继续上次 · 第${latest.day}日` : '继续上次';
      btn.dataset.slot = latest.slot;
    } else {
      btn.disabled = true;
      btn.textContent = '继续上次';
      delete btn.dataset.slot;
    }
    if (app.preview) {
      E.titleNote.textContent = '预览模式 · 仅内存保存 · 不影响正式存档；「继续上次」只读取正式存档。';
    } else if (!SG.SaveStore.readable) {
      E.titleNote.textContent = '当前浏览器禁用了本地存储（读写都不行）；本次游玩可用，但关掉页面后存档会丢失。';
    } else if (!SG.SaveStore.writable) {
      E.titleNote.textContent = '本机存储只读：旧档还能读，「继续上次」可用，但新进度只会存在内存里，关掉页面就丢。';
    } else {
      E.titleNote.textContent = titleNoteDefault;
    }
  }

  function openCreation() {
    const pc = app.pack.playerCreation || {};
    app.mode = 'creation';
    setGameChrome(false);
    E.creationTitle.textContent = pc.title || '开辟你的道路';
    E.creationPrompt.textContent = pc.namePrompt || '你叫什么名字？';
    E.nameInput.value = pc.defaultName || '无名客';
    E.nameInput.placeholder = pc.defaultName || '无名客';
    app.gender = pc.defaultGender || 'male';
    renderGender();
    hideOverlay('title-screen');
    showOverlay('creation-screen');
    setTimeout(() => {
      E.nameInput.focus();
      E.nameInput.select();
    }, 120);
  }

  function renderGender() {
    const pc = app.pack.playerCreation || {};
    const options = pc.genderOptions || [
      { id: 'male', label: '男' },
      { id: 'female', label: '女' },
    ];
    E.genderRow.innerHTML = '';
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gender-btn' + (opt.id === app.gender ? ' is-on' : '');
      btn.textContent = opt.label;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', opt.id === app.gender ? 'true' : 'false');
      btn.addEventListener('click', () => {
        app.gender = opt.id;
        app.audio.click();
        renderGender();
      });
      E.genderRow.appendChild(btn);
    }
  }

  function returnToTitle() {
    const go = () => {
      // 先退出拜访态（规格 §6.7）：静默清理，不触发 restoreTo 的重绘
      if (app.engine && app.engine.visiting) {
        app.engine.visiting = false;
        app.engine.visitNode = null;
        app.engine.mainNodeId = null;
      }
      document.body.classList.remove('is-visiting');
      // 待结算挑战已随状态保存（pendingChallenge），回标题前照常写一次自动档：
      // 重新读回来仍停在结果页，能且只能结算一次。
      if (app.engine) autosaveNow();
      // 会话交还：先 flush 再解绑，避免排队中的写档落空
      session.end();
      app.engine = null;
      app.node = null;
      app.ending = null;
      app.mode = 'title';
      app.presentEntries = [];
      app.presentFor = null;
      setGameChrome(false);
      resetNodeFlow();
      hideCards();
      E.dialogueText.innerHTML = '';
      E.thoughtText.innerHTML = '';
      E.narrationText.innerHTML = '';
      clearActions();
      markTextless(false);
      hideOverlay('ending-screen');
      hideOverlay('creation-screen');
      closeModal();
      toggleMenu(false);
      SG.Scenes.show('taoyuan');
      showOverlay('title-screen');
      refreshTitle();
    };
    if (app.engine) {
      const msg = pendingTxn()
        ? '返回标题？这题已答、还没领奖：待结算状态会随自动存档保留，读回来只能继续结算，不能重答。'
        : app.preview
          ? '返回标题？预览进度只保存在内存中，不会写入正式存档。'
          : '返回标题？当前进度会写入自动存档。';
      askConfirm(msg, '返回标题').then((ok) => {
        if (ok) go();
      });
    } else {
      go();
    }
  }

  // ---------- 菜单 ----------

  function toggleMenu(open) {
    const next = !!open;
    if (next === app.menuOpen) return;
    app.menuOpen = next;
    E.functionMenu.hidden = !next;
    E.functionBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  function handleMenu(action) {
    app.audio.click();
    switch (action) {
      case 'save':
        toggleMenu(false);
        openSaveModal('save');
        break;
      case 'load':
        toggleMenu(false);
        openSaveModal('load');
        break;
      case 'stats':
        toggleMenu(false);
        openStats();
        break;
      case 'journal':
        toggleMenu(false);
        openJournal();
        break;
      case 'sound': {
        const on = app.audio.toggle();
        E.soundState.textContent = on ? '开' : '关';
        toast(on ? '音效已开启' : '音效已关闭', false);
        break;
      }
      case 'worldmap':
        toggleMenu(false);
        openWorldMap();
        break;
      case 'title':
        toggleMenu(false);
        returnToTitle();
        break;
      default:
        break;
    }
  }

  // ---------- 弹窗 ----------

  const FOCUSABLE_SELECTOR =
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let modalReturnFocus = null;

  /** 把 Tab 限制在当前面板内；Esc 仍交给全局 onEsc 处理。 */
  function trapModalTab(e) {
    if (!app.modalOpen || app.confirmOpen || e.key !== 'Tab') return;
    const items = Array.from(E.modalPanel.querySelectorAll(FOCUSABLE_SELECTOR))
      .filter((el) => !el.disabled && el.getClientRects().length > 0);
    if (!items.length) {
      e.preventDefault();
      E.modalPanel.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (!E.modalPanel.contains(active)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && (active === first || active === E.modalPanel)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function syncModalChrome() {
    document.body.classList.toggle('is-modal-open', !!(app.modalOpen || app.confirmOpen));
    if (E.presentStrip) syncPresentStrip();
  }

  function openModal(title, bodyHtml, extraClass) {
    // 换一扇窗就等于离开上一级：详情回退标记只在 openDetailModal 里重新种下。
    app.detailReturnEntry = null;
    // 只在首次打开时记下真正的触发元素；连续刷新同一弹窗不会覆盖它。
    const active = document.activeElement;
    const visibleOpener =
      active && active !== document.body && !E.modal.contains(active) && !E.confirm.contains(active) && active.getClientRects().length > 0
        ? active
        : E.functionBtn && !E.functionBtn.hidden
          ? E.functionBtn
          : null;
    if (!app.modalOpen && visibleOpener) modalReturnFocus = visibleOpener;
    E.modalTitle.innerHTML = title;
    E.modalBody.innerHTML = bodyHtml || '';
    E.modalPanel.className = 'modal__panel' + (extraClass ? ' ' + extraClass : '');
    if (!E.modalPanel.hasAttribute('tabindex')) E.modalPanel.setAttribute('tabindex', '-1');
    app.modalOpen = true;
    E.modal.hidden = false;
    syncModalChrome();
    const first = E.modalPanel.querySelector(FOCUSABLE_SELECTOR);
    (first || E.modalPanel).focus();
  }

  function closeModal() {
    const back = app.detailReturnEntry;
    app.detailReturnEntry = null;
    app.modalOpen = false;
    E.modal.hidden = true;
    E.modalBody.innerHTML = '';
    syncModalChrome();
    // 详情 → 人物菜单：退回上一级，菜单仍在（规格 §3.2/§4.4）。
    // 角色已不在场（换地点/剧情推进）就不回退，直接关闭整层。
    if (back && app.mode === 'game' && (app.presentEntries || []).some((e) => e.char === back.char)) {
      const keepFocus = modalReturnFocus;
      openCharacterMenu(back);
      modalReturnFocus = keepFocus;
      return;
    }
    if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function openStats() {
    if (!app.engine) return;
    const state = app.engine.state;
    const pack = app.pack;
    const parts = [];

    const meta = [app.engine.sceneSummary];
    if (state.time) meta.push(state.time);
    if (state.chapter) meta.push(state.chapter);
    parts.push(`<p class="modal-intro">${escapeHtml(meta.filter(Boolean).join(' · '))}　行程 ${state.steps} 步</p>`);

    // ---- 身份与权限：职业只决定身份与权限，技能卡能不能用就看这三项 ----
    const careerDef = pack.careers && pack.careers.get(state.career || '');
    const perms = SG.permissionsOf(pack, state);
    const idRows = [];
    idRows.push(
      `<div class="stat-row"><span class="stat-row__k">当前身份</span><span class="stat-row__v">${
        careerDef ? escapeHtml(careerDef.name) + (careerDef.identity ? ' · ' + escapeHtml(careerDef.identity) : '') : '无'
      }</span></div>`
    );
    if (perms.length) {
      idRows.push(`<div class="chip-row">${perms.map((p) => `<span class="chip">${escapeHtml(SG.permissionName(pack, p))}</span>`).join('')}</div>`);
      idRows.push('<p class="empty-note">技能卡用不用得出，先看这几种权限。</p>');
    } else {
      idRows.push('<p class="empty-note">尚无身份，也就没有官面上的权限。</p>');
    }
    parts.push(sectionHtml('身份', idRows.join(''), '份'));

    const vars = [];
    for (const [id, def] of pack.variables) {
      if (!def.display) continue;
      // 身份在下面单独一节显示（还带权限），行囊里不再重复一行。
      if (id === 'identity') continue;
      const value = Object.prototype.hasOwnProperty.call(state.vars, id) ? state.vars[id] : def.start;
      vars.push(`<div class="stat-row"><span class="stat-row__k">${escapeHtml(def.name)}</span><span class="stat-row__v">${escapeHtml(SG.formatValue(value))}</span></div>`);
    }
    parts.push(sectionHtml('行囊', vars.join(''), '值'));

    const skills = [];
    for (const [id, skill] of pack.skills) {
      const st = state.skills[id] || { exp: 0 };
      const max = skill.maxLevel || 10;
      const lv = SG.levelFor(st.exp, pack.rules.skillExpPerLevel, max);
      const per = pack.rules.skillExpPerLevel;
      const inLevel = st.exp - (lv - 1) * per;
      const ratio = lv >= max ? 1 : Math.max(0, Math.min(1, inLevel / per));
      const expText = lv >= max ? '满级' : `${SG.formatValue(inLevel)}/${per}`;
      skills.push(
        `<div class="skill"><div class="skill__top"><span class="skill__name">${escapeHtml(skill.name)}</span><span class="skill__lv">Lv ${lv} · ${expText}</span></div><div class="skill__bar"><div class="skill__fill" style="--v:${ratio.toFixed(3)}"></div></div></div>`
      );
    }
    parts.push(sectionHtml('技艺', `<div class="skill-grid">${skills.join('')}</div>`, '艺'));

    // ---- 技能卡：拥有即永久；卡面只写真正会生效的效果，此刻用不用得出如实标 ----
    const cards = [];
    for (const id of Object.keys(state.cards || {})) {
      const card = pack.skillCards && pack.skillCards.get(id);
      if (!card) continue;
      const use = SG.cardUsability(pack, state, id);
      const fx = cardEffectText(pack, card);
      const cost = card.resource && card.resource.item
        ? `耗 ${escapeHtml((pack.items.get(card.resource.item) || {}).name || card.resource.item)} ×${Math.max(1, Number(card.resource.count) || 1)}`
        : '';
      const meta = [fx, cost].filter(Boolean).join(' · ');
      cards.push(
        `<div class="scard${use.ok ? '' : ' scard--locked'}">` +
          `<div class="scard__top"><span class="scard__name">${escapeHtml(card.name)}</span><span class="scard__origin">${escapeHtml(originLabel(card.origin))}</span></div>` +
          (meta ? `<div class="scard__fx">${meta}</div>` : '') +
          `<div class="scard__state">${use.ok ? '此刻可用' : '此刻不可用：' + escapeHtml(use.reasons.join('；'))}</div>` +
        `</div>`
      );
    }
    parts.push(
      sectionHtml(
        '技能卡',
        cards.length
          ? `<div class="scard-grid">${cards.join('')}</div><p class="empty-note">卡面数值即实际生效值；转职不会遗忘，但权限不对就用不出。</p>`
          : '<p class="empty-note">还没学会什么具体的本事。拜师、当差、动手去做，都会留下卡。</p>',
        '卡'
      )
    );

    const rels = [];
    for (const [id, rel] of Object.entries(state.relations)) {
      if (!rel || (!rel.familiarity && !rel.friendliness)) continue;
      const name = id === 'player' ? app.playerName : pack.characters.get(id)?.name || id;
      const color = pack.characters.get(id)?.color;
      rels.push(
        `<div class="stat-row"><span class="stat-row__k"><span class="rel-dot" style="background:${escapeHtml(color || '#b98b45')}"></span>${escapeHtml(name)}</span><span class="stat-row__v">熟悉 ${rel.familiarity} · 友好 ${rel.friendliness}</span></div>`
      );
    }
    parts.push(sectionHtml('人脉', rels.length ? `<div class="stat-grid">${rels.join('')}</div>` : '<p class="empty-note">尚未结识任何人。这一趟，你还没和谁真正说上话。</p>', '缘'));

    const items = [];
    for (const [id, count] of Object.entries(state.items)) {
      if (!count || count <= 0) continue;
      const item = pack.items.get(id);
      if (!item) continue;
      items.push(
        `<div class="stat-row"><span class="stat-row__k">${escapeHtml(item.name)}</span><span class="stat-row__v">${count > 1 ? '×' + count : item.kind === 'technique' ? '技艺' : '×1'}</span></div>`
      );
    }
    parts.push(sectionHtml('物件', items.length ? `<div class="stat-grid">${items.join('')}</div>` : '<p class="empty-note">两手空空。乱世里，这不算好事，也不算最坏。</p>', '物'));

    openModal('人物', parts.join(''), 'modal--stats');
  }

  const ORIGIN_LABELS = { career: '职业经历', mentor: '拜师', practice: '实践', story: '特殊剧情' };

  function originLabel(origin) {
    return ORIGIN_LABELS[origin] || '来历不明';
  }

  /** 卡面效果文字：从真正会被执行的效果表里生成，不另写一套说明。 */
  function cardEffectText(pack, card) {
    const out = [];
    for (const fx of card.effects || []) {
      if (!fx || !fx.op) continue;
      if (fx.op === 'addVar' || fx.op === 'setVar') {
        const def = pack.variables.get(fx.name);
        const name = def ? def.name : fx.name;
        const amount = fx.op === 'addVar' ? Number(fx.amount) : Number(fx.value);
        if (!Number.isFinite(amount)) continue;
        out.push(`${name} ${amount >= 0 ? '+' : '−'}${SG.formatValue(Math.abs(amount))}`);
      } else if (fx.op === 'addSkillExp') {
        const skill = pack.skills.get(fx.skill);
        out.push(`${skill ? skill.name : fx.skill} 经验 +${SG.formatValue(Math.abs(Number(fx.amount) || 0))}`);
      } else if (fx.op === 'addItem' || fx.op === 'removeItem') {
        const item = pack.items.get(fx.item);
        const n = Math.max(1, Number(fx.count) || 1);
        out.push(`${fx.op === 'addItem' ? '得' : '失去'}${item ? item.name : fx.item}${n > 1 ? ' ×' + n : ''}`);
      } else if (fx.op === 'addTag') {
        out.push(`标签：${fx.label || fx.tag}`);
      }
    }
    return escapeHtml(out.join(' · '));
  }

  function sectionHtml(title, content, sealText) {
    return `<section class="stat-section"><h3 class="stat-section__title"><span class="seal">${escapeHtml(sealText || '')}</span>${escapeHtml(title)}</h3>${content}</section>`;
  }

  function openJournal() {
    if (!app.engine) return;
    const log = app.engine.state.log || [];
    const kindMap = { choice: '择', journal: '记', note: '闻' };
    const intro = `<p class="modal-intro">${escapeHtml(app.engine.sceneSummary)} · 共 ${log.length} 条</p>`;
    if (!log.length) {
      openModal('旅程日志', `${intro}<p class="empty-note">还没有记录。你才刚踏上这条路。</p>`, 'modal--journal');
      return;
    }
    const items = log
      .map((entry) => {
        const kind = entry.kind || 'note';
        const label = kindMap[kind] || '闻';
        return `<div class="log-item log-item--${escapeHtml(kind)}"><span class="log-item__kind">${label}</span><span>${escapeHtml(entry.text || '')}</span></div>`;
      })
      .join('');
    openModal('旅程日志', `${intro}<div class="log-list">${items}</div>`, 'modal--journal');
    requestAnimationFrame(() => {
      E.modalBody.scrollTop = E.modalBody.scrollHeight;
    });
  }

  // ---------- 存读档 ----------

  const SLOT_NAMES = { auto: '自动', 1: '一', 2: '二', 3: '三', 4: '四' };

  function openSaveModal(mode) {
    if (!app.engine && mode === 'save') {
      toast('还没有进行中的游戏', true);
      return;
    }
    app.modalMode = mode;
    // 标题页没有进行中的一局：读档弹窗仍可用，但“导出当前存档”这类依赖当前进度的操作要藏起来。
    const fromTitle = !app.engine;
    const caps = SG.SaveStore.capabilities();
    // 写不进去 ≠ 读不出来：这里分别说明，别把“只读”说成“没有存档”。
    const degraded = caps.readable && !caps.writable && !app.preview;
    const unreadable = !caps.readable && !app.preview;
    const list = SG.SaveStore.listMetas(app.pack);
    const rows = list
      .map((meta) => {
        const slot = meta.slot;
        const isAuto = slot === 'auto';
        const name = isAuto ? '自动' : `存档${SLOT_NAMES[slot] || slot}`;
        const has = !meta.error;
        let summary;
        let sub;
        if (has) {
          summary = meta.label || '（无摘要）';
          sub = `${fmtTime(meta.savedAt)} · 第${meta.day == null ? '?' : meta.day}日 · ${meta.chapter || '未命名章节'} · v${meta.packVersion || '?'}`;
          if (meta.volatile) sub = `仅本页内存副本（未写入本机） · ${sub}`;
          if (meta.migrated) sub = `已从 v${meta.migrated.from} 迁移 · ${sub}`;
        } else if (meta.status === 'corrupt') {
          summary = '损坏档位（禁止读取）';
          sub = meta.error || '存档数据无法解析';
        } else if (meta.status === 'incompatible') {
          summary = '版本不兼容（禁止读取）';
          sub = meta.error || '存档版本与当前运行时不一致';
        } else if (meta.status === 'invalid') {
          summary = '存档数据异常（禁止读取）';
          sub = meta.error || '存档结构校验未通过';
        } else {
          summary = '空档位';
          sub = isAuto ? '每次翻页自动写入' : '尚无记录';
        }
        if (degraded && has) sub = `仅本页可写（本机只读，读得到旧档） · ${sub}`;
        const actions = [];
        if (mode === 'load') {
          actions.push(`<button class="btn btn--small" data-act="load" data-slot="${escapeHtml(slot)}" ${has ? '' : 'disabled'}>读取</button>`);
        } else if (!isAuto) {
          const label = unreadable ? '临时存档' : degraded ? (has ? '临时覆盖' : '临时存档') : (has ? '覆盖' : '存档');
          actions.push(`<button class="btn btn--small btn--primary" data-act="save" data-slot="${escapeHtml(slot)}">${label}</button>`);
        }
        if (has && !isAuto) {
          actions.push(`<button class="btn btn--small btn--ghost btn--danger" data-act="delete" data-slot="${escapeHtml(slot)}">${degraded || unreadable ? '清除内存档' : '删除'}</button>`);
        }
        return `<div class="slot${isAuto ? ' slot--auto' : ''}">
          <div class="slot__no">${escapeHtml(name)}</div>
          <div class="slot__info">
            <div class="slot__summary${has ? '' : ' slot__summary--empty'}">${escapeHtml(summary)}</div>
            <div class="slot__meta">${escapeHtml(sub)}</div>
          </div>
          <div class="slot__actions">${actions.join('')}</div>
        </div>`;
      })
      .join('');

    const degradedIntro = '本机存储不可写（但旧档仍能读）：本次存档只保存在内存中，未写入本机，关闭页面后即丢失；请勿依赖这些槽位长期保存。';
    const unreadableIntro = '本机存储完全不可用（读写都被拒绝）：只能在本页内存里游玩，关闭页面后一切丢失。';
    const baseIntro =
      mode === 'save'
        ? unreadable
          ? unreadableIntro
          : degraded
            ? degradedIntro
            : '自动存档会在每次翻页时写入。手动存档不限个数，可点「另存新档」多存几份，保存在这台电脑的浏览器里。'
        : unreadable
          ? `本机存储读不出来，没有可读取的存档。${unreadableIntro}`
          : fromTitle
            ? '从标题读档：选择一份存档直接开始；自动存档排在最前，手动存档按编号排列。版本不兼容或损坏的档位一律禁止读取。'
            : degraded
              ? `选择一个存档读取。读取会替换当前进度，未保存的进度不会保留。版本不兼容或损坏的档位一律禁止读取。${degradedIntro}`
              : '选择一个存档读取。读取会替换当前进度，未保存的进度不会保留。版本不兼容或损坏的档位一律禁止读取。';
    const intro = [
      app.preview ? '预览模式：下面的槽位只保存在内存中，不会写入正式存档。' : '',
      pendingTxn() ? '这题已答、还没领奖：待结算状态会随档保存，读回来只能继续结算，不能重答。' : '',
      baseIntro,
    ].filter(Boolean).join(' ');
    const footHint = app.preview
      ? '预览档只在本页内存中，关闭页面即丢失；正式存档未被触碰。'
      : fromTitle
        ? '从标题读档时可「导入存档文件」开始游戏；「导出」需先进入一局游戏。'
        : unreadable
          ? '读写都不可用：只能用「导出当前存档」把进度带走。'
          : degraded
            ? '仅本页可写，未写入本机，关闭页面后丢失；请用「导出当前存档」长期保存。'
            : '存档只在本机浏览器内。清理浏览器数据会一并清除；换设备请用「导出 / 导入」。';
    const foot = `<div class="save-foot">
      ${fromTitle ? '' : '<button class="btn btn--small" data-act="export">导出当前存档</button>'}
      <button class="btn btn--small" data-act="import">导入存档文件</button>
      ${mode === 'save' ? '<button class="btn btn--small btn--primary" data-act="save-new">另存新档</button>' : ''}
      <span class="save-foot__hint">${footHint}</span>
    </div>`;
    openModal(mode === 'save' ? '存档' : '读档', `<p class="modal-intro">${escapeHtml(intro)}</p>${rows}${foot}`, 'modal--save');

    E.modalBody.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => onSlotAction(btn.dataset.act, btn.dataset.slot));
    });
  }

  function onSlotAction(action, slot) {
    if (action === 'save-new') {
      const next = SG.SaveStore.nextSlotId ? SG.SaveStore.nextSlotId(app.pack) : '1';
      const res = SG.SaveStore.write(app.pack, next, app.engine.state, currentSummary());
      const outcome = reportSaveResult(res, '存档' + (SLOT_NAMES[next] || next));
      if (app.preview) toast('预览模式：已保存到内存，不影响正式存档', false);
      else if (outcome === 'ok') toast('已另存为「存档' + (SLOT_NAMES[next] || next) + '」', false);
      else if (outcome === 'memory') toast('仅存入本页内存：' + res.error, true);
      app.audio.stamp();
      openSaveModal('save');
      return;
    }
    if (action === 'save') {
      // 已答未结算也允许存：引擎把待结算状态一并写进档里，读回来只能继续结算。
      const existing = SG.SaveStore.meta(app.pack, slot);
      const doSave = () => {
        const res = SG.SaveStore.write(app.pack, slot, app.engine.state, currentSummary());
        const outcome = reportSaveResult(res, `存档${SLOT_NAMES[slot] || slot}`);
        if (app.preview) toast('预览模式：已保存到内存，不影响正式存档', false);
        else if (outcome === 'ok') toast(`已存档到「存档${SLOT_NAMES[slot] || slot}」`, false);
        else if (outcome === 'memory') toast(`仅存入本页内存：${res.error}`, true);
        app.audio.stamp();
        openSaveModal('save');
      };
      if (!existing.error) {
        askConfirm(`覆盖「存档${SLOT_NAMES[slot] || slot}」？`, '覆盖').then((ok) => {
          if (ok) doSave();
        });
      } else {
        doSave();
      }
      return;
    }

    if (action === 'load') {
      const got = SG.SaveStore.read(app.pack, slot);
      if (got.error) {
        toast(got.error, true);
        return;
      }
      const label = slot === 'auto' ? '自动存档' : `存档${SLOT_NAMES[slot] || slot}`;
      // 读档动作在弹窗函数之外，这里按会话状态判断标题态（此时 app.engine 还没被换掉）。
      const prompt = !app.engine ? `读取「${label}」，从这份存档开始？` : `读取「${label}」？当前进度会被替换。`;
      askConfirm(prompt, '读取').then((ok) => {
        if (ok) loadState(got.data, got);
      });
      return;
    }

    if (action === 'delete') {
      askConfirm(`删除「存档${SLOT_NAMES[slot] || slot}」？此操作不可撤销。`, '删除').then((ok) => {
        if (!ok) return;
        SG.SaveStore.remove(app.pack, slot);
        toast('存档已删除', false);
        openSaveModal(app.modalMode);
      });
      return;
    }

    if (action === 'export') {
      if (!app.engine) return;
      const text = SG.SaveStore.exportText(app.pack, app.engine.state);
      const blob = new Blob([text], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sanguo-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('存档文件已导出', false);
      return;
    }

    if (action === 'import') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        let text = '';
        try {
          text = await file.text();
        } catch {
          toast('读取文件失败', true);
          return;
        }
        const got = SG.SaveStore.importText(app.pack, text);
        if (got.error) {
          toast(got.error, true);
          return;
        }
        askConfirm('读取这份外部存档？当前进度会被替换。', '读取').then((ok) => {
          if (ok) loadState(got.data, got);
        });
      });
      input.click();
    }
  }

  // ---------- 确认框 ----------

  let confirmResolve = null;

  function askConfirm(text, okLabel) {
    return new Promise((resolve) => {
      confirmResolve = resolve;
      E.confirmText.textContent = text;
      E.confirmOk.textContent = okLabel || '确定';
      app.confirmOpen = true;
      E.confirm.hidden = false;
      syncModalChrome();
      setTimeout(() => E.confirmOk.focus(), 50);
    });
  }

  function resolveConfirm(value) {
    if (!confirmResolve) return;
    const resolve = confirmResolve;
    confirmResolve = null;
    app.confirmOpen = false;
    E.confirm.hidden = true;
    syncModalChrome();
    resolve(value);
  }

  // ---------- 输入绑定 ----------

  function onEsc() {
    if (app.confirmOpen) {
      resolveConfirm(false);
      return;
    }
    if (app.modalOpen) {
      closeModal();
      return;
    }
    if (app.menuOpen) {
      toggleMenu(false);
      return;
    }
    // 拜访态 Esc = 告辞（规格 §4.4）；在人物菜单/送礼/详情模态时，先由上面的 modalOpen 分支关闭模态
    if (app.engine && app.engine.visiting) {
      leaveVisit();
      return;
    }
    if (app.mode === 'creation') {
      hideOverlay('creation-screen');
      app.mode = 'title';
      showOverlay('title-screen');
      refreshTitle();
    }
  }

  function bindEvents() {
    E.functionBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      app.audio.unlock();
      toggleMenu(!app.menuOpen);
    });

    E.functionMenu.addEventListener('click', (e) => {
      const item = e.target.closest('.menu-item');
      if (!item) return;
      handleMenu(item.dataset.action);
    });

    // 菜单外点击：先收起菜单，并吞掉这次点击，避免顺手翻页
    document.addEventListener(
      'click',
      (e) => {
        if (!app.menuOpen) return;
        if (e.target.closest('#function-menu') || e.target.closest('#function-btn')) return;
        toggleMenu(false);
        app._swallowAdvance = true;
      },
      true
    );

    // 点击画面/卡片继续
    E.app.addEventListener('click', (e) => {
      if (app._swallowAdvance) {
        app._swallowAdvance = false;
        return;
      }
      if (app.mode !== 'game') return;
      if (app.menuOpen || app.modalOpen || app.confirmOpen) return;
      if (e.target.closest('button, input, a, .overlay, #function-menu, .speaker-tag, .portrait-slot')) return;
      advance();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        onEsc();
        return;
      }
      if (app.mode !== 'game') return;
      if (app.modalOpen || app.menuOpen || app.confirmOpen) return;
      const onButton = e.target && e.target.closest && e.target.closest('button');
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        if (onButton) return;
        e.preventDefault();
        advance();
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const btn = app.choiceButtons[idx];
        if (btn && !btn.disabled) {
          e.preventDefault();
          btn.click();
        }
      }
    });

    // 模态焦点陷阱：只在模态打开且确认框未接管时生效。
    document.addEventListener('keydown', trapModalTab);

    document.addEventListener('pointerdown', () => app.audio.unlock(), { once: true });
    window.addEventListener('resize', () => {
      refreshHint();
      layoutChoiceFloat();
    });

    // 弹窗背板点击关闭
    E.modal.addEventListener('click', (e) => {
      if (e.target === E.modal) closeModal();
    });
    E.modalClose.addEventListener('click', () => closeModal());

    E.confirmCancel.addEventListener('click', () => resolveConfirm(false));
    E.confirmOk.addEventListener('click', () => resolveConfirm(true));
    E.confirm.addEventListener('click', (e) => {
      if (e.target === E.confirm) resolveConfirm(false);
    });

    // 标题
    E.titleStart.addEventListener('click', () => {
      app.audio.click();
      openCreation();
    });
    E.titleContinue.addEventListener('click', () => {
      const slot = E.titleContinue.dataset.slot;
      if (!slot) return;
      const got = SG.SaveStore.read(app.pack, slot, { mode: 'formal' });
      if (got.error) {
        toast(got.error, true);
        refreshTitle();
        return;
      }
      app.audio.click();
      loadState(got.data, got);
    });
    // 标题页“读档”：直接复用游戏内那套存档列表弹窗，自动档 + 全部手动档都可选。
    E.titleLoad.addEventListener('click', () => {
      app.audio.click();
      openSaveModal('load');
    });

    // 创建
    E.creationBack.addEventListener('click', () => {
      app.audio.click();
      hideOverlay('creation-screen');
      app.mode = 'title';
      showOverlay('title-screen');
      refreshTitle();
    });
    E.creationStart.addEventListener('click', () => {
      app.audio.click();
      startNewGame(E.nameInput.value, app.gender);
    });
    E.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        startNewGame(E.nameInput.value, app.gender);
      }
    });

    // 结局
    E.endingRestart.addEventListener('click', () => {
      app.audio.click();
      startNewGame(app.playerName, app.gender);
    });
    E.endingLoad.addEventListener('click', () => {
      app.audio.click();
      openSaveModal('load');
    });
    if (E.endingWorldmap) E.endingWorldmap.addEventListener('click', () => { app.audio.click(); openWorldMap(); });
    const mapCloseBtn = document.getElementById('map-close');
    if (mapCloseBtn) mapCloseBtn.addEventListener('click', () => { app.audio.click(); closeWorldMap(); });
    E.endingTitleBtn.addEventListener('click', () => {
      app.audio.click();
      returnToTitle();
    });
  }

  // ---------- 启动 ----------

  function cacheEls() {
    E.app = document.getElementById('app');
    E.sceneRoot = document.getElementById('scene-root');
    E.presentStrip = document.getElementById('present-strip');
    E.sceneBanner = document.getElementById('scene-banner');
    E.bannerName = E.sceneBanner.querySelector('.scene-banner__name');
    E.bannerMeta = E.sceneBanner.querySelector('.scene-banner__meta');

    E.functionBtn = document.getElementById('function-btn');
    E.functionMenu = document.getElementById('function-menu');
    E.soundState = document.getElementById('sound-state');

    E.dialogueGroup = document.getElementById('dialogue-group');
    E.dialoguePanel = document.getElementById('dialogue-panel');
    E.dialogueText = document.getElementById('dialogue-text');
    E.dialogueActions = document.getElementById('dialogue-actions');
    E.dialogueHint = document.getElementById('dialogue-hint');
    E.portraitSlot = document.getElementById('portrait-slot');
    E.speakerTag = document.getElementById('speaker-tag');
    E.speakerName = document.getElementById('speaker-name');
    E.speakerTitle = document.getElementById('speaker-title');

    E.narrationPanel = document.getElementById('narration-panel');
    E.narrationText = document.getElementById('narration-text');
    E.narrationActions = document.getElementById('narration-actions');
    E.narrationHint = document.getElementById('narration-hint');

    E.thoughtPanel = document.getElementById('thought-panel');
    E.thoughtText = document.getElementById('thought-text');
    E.thoughtActions = document.getElementById('thought-actions');
    E.thoughtHint = document.getElementById('thought-hint');

    E.choiceFloat = document.getElementById('choice-float');
    E.choiceActions = document.getElementById('choice-actions');

    E.toastLayer = document.getElementById('toast-layer');
    E.previewBadge = document.getElementById('preview-badge');
    E.storageBadge = document.getElementById('storage-badge');

    E.titleScreen = document.getElementById('title-screen');
    E.titleStart = document.getElementById('title-start');
    E.titleContinue = document.getElementById('title-continue');
    E.titleLoad = document.getElementById('title-load');
    E.titleNote = document.getElementById('title-screen').querySelector('.title-note');
    titleNoteDefault = E.titleNote ? E.titleNote.textContent : '';

    E.creationScreen = document.getElementById('creation-screen');
    E.creationTitle = document.getElementById('creation-title');
    E.creationPrompt = document.getElementById('creation-prompt');
    E.nameInput = document.getElementById('name-input');
    E.genderRow = document.getElementById('gender-row');
    E.creationBack = document.getElementById('creation-back');
    E.creationStart = document.getElementById('creation-start');

    E.modal = document.getElementById('modal');
    E.modalPanel = E.modal.querySelector('.modal__panel');
    E.modalTitle = document.getElementById('modal-title');
    E.modalBody = document.getElementById('modal-body');
    E.modalClose = document.getElementById('modal-close');

    E.endingScreen = document.getElementById('ending-screen');
    E.endingTitle = document.getElementById('ending-title');
    E.endingRank = document.getElementById('ending-rank');
    E.endingText = document.getElementById('ending-text');
    E.endingMore = document.getElementById('ending-more');
    E.endingText.addEventListener('scroll', syncEndingFade, { passive: true });
    window.addEventListener('resize', () => {
      if (app.mode === 'ending') syncEndingFade();
    });
    E.endingRestart = document.getElementById('ending-restart');
    E.endingWorldmap = document.getElementById('ending-worldmap');
    E.endingLoad = document.getElementById('ending-load');
    E.endingTitleBtn = document.getElementById('ending-title-btn');

    E.confirm = document.getElementById('confirm');
    E.confirmText = document.getElementById('confirm-text');
    E.confirmOk = document.getElementById('confirm-ok');
    E.confirmCancel = document.getElementById('confirm-cancel');
  }

  /**
   * 空闲时预取“下一幕”的背景（只取当前视口那一档）。
   * 立绘不再整库预载：12 张立绘 ≈ 22 MiB，冷启动根本不该花在这上面；
   * 谁先上场谁才请求，慢的话先用文字圆章顶着。
   */
  function prefetchNextScene(node) {
    if (!node || !SG.Scenes || !SG.Scenes.prefetch) return;
    const nextId = node.next;
    const next = nextId ? app.pack.nodes.get(nextId) : null;
    const loc = next && next.location;
    if (loc && loc !== app.lastLocation) SG.Scenes.prefetch(loc);
  }

  function exposeDebug() {
    root.__SG = {
      app,
      advance,
      finishTyping,
      choose(i) {
        const btn = app.choiceButtons[i];
        if (btn && !btn.disabled) btn.click();
      },
      openStats,
      openJournal,
      openSaveModal,
      showEnding,
      state() {
        return app.engine ? app.engine.state : null;
      },
      node() {
        return app.node;
      },
      // 在场人物系统调试接口（供冒烟测试）
      renderPresentStrip,
      presentList() {
        return app.engine ? SG.presentList(app.pack, app.engine.state).map((e) => e.char) : [];
      },
      openCharacterMenu,
      startVisit,
      leaveVisit,
      isVisiting() {
        return !!(app.engine && app.engine.visiting);
      },
      /** 测试用：把玩家直接置入某地点节点并执行其 present（走正常 enterNode 流程）。 */
      goNode(id) {
        if (!app.engine || !app.pack.nodes.has(id)) return false;
        app.engine.enterNode(id);
        return true;
      },
      /** 调试：查看 / 提交当前待结算挑战（验证原子提交）。 */
      pendingToken() {
        const p = pendingTxn();
        return p ? p.token : null;
      },
      commitChallenge(token) {
        return app.engine ? app.engine.commitChallenge(token) : false;
      },
      debugSetPreview(on) {
        setPreviewMode(on);
        refreshTitle();
        return app.preview;
      },
    };
  }

  function handleQuery() {
    const q = new URLSearchParams(location.search);
    // 任何调试深链参数驱动的启动都进入预览态：正式存档既不被读也不被写。
    const debugKeys = ['shot', 'panel', 'instant', 'speed', 'name', 'gender', 'ending', 'menu'];
    if (debugKeys.some((key) => q.has(key))) setPreviewMode(true);
    if (q.get('instant') === '1') app.instant = true;
    if (q.get('speed')) app.speed = q.get('speed');
    const shot = q.get('shot');
    const panel = q.get('panel');

    if (shot && app.pack.nodes.has(shot)) {
      startNewGame(q.get('name') || '测试者', q.get('gender') || 'male');
      app.engine.restoreTo(shot);
      const node = app.pack.nodes.get(shot);
      // 仅调试深链预览还原节点声明的天数；restoreTo 本体不改，避免正式读档被节点 day 覆写。
      if (node && node.day != null) {
        SG.writeDay(app.engine.state, node.day);
        app.lastDay = app.engine.gameDay;
        showSceneBanner(node); // restoreTo 时横幅已按旧天数渲染过，这里用新天数刷新
      }
      if (q.get('ending') === '1') {
        if (node && node.ending) showEnding(node.ending);
      }
    } else if (panel === 'creation') {
      hideOverlay('title-screen');
      openCreation();
    } else if (panel) {
      startNewGame('测试者', 'male');
    }

    if (panel === 'stats') openStats();
    else if (panel === 'journal') openJournal();
    else if (panel === 'save') openSaveModal('save');
    else if (panel === 'load') openSaveModal('load');

    if (q.get('menu') === '1') toggleMenu(true);
    if (app.preview) refreshTitle();
  }

  /** 把内容包 manifest.theme 映射为 CSS 自定义属性；缺字段时 CSS 里有纸墨默认值兜底。 */
  function applyTheme(theme) {
    if (!theme || !root.document) return;
    const style = document.documentElement.style;
    const colors = theme.colors || {};
    const map = {
      '--sg-accent': colors.accent,
      '--sg-bg-top': colors.backgroundTop,
      '--sg-bg-bottom': colors.backgroundBottom,
      '--sg-panel': colors.panel,
      '--sg-text': colors.text,
      '--sg-muted': colors.muted,
    };
    for (const [name, value] of Object.entries(map)) {
      if (value != null && value !== '') style.setProperty(name, String(value));
    }
    if (Array.isArray(theme.fontFamily) && theme.fontFamily.length) {
      const families = theme.fontFamily
        .map((name) => `"${String(name).replace(/"/g, '')}"`)
        .join(', ');
      style.setProperty('--sg-font', families);
    }
  }


  function ensureAutosaveTimer() {
    if (app._autoSaveTimer) return;
    app._autoSaveTimer = setInterval(() => {
      if (app.engine && app.mode !== 'title') session.saveNow('auto');
    }, 600000);
  }

  function worldMapResult(result) {
    if (!result) return;
    const title = result.title || '';
    const lines = (result.lines || []).filter(Boolean);
    const body = (title ? title + '\n' : '') + lines.join('\n');
    if (body) toast(body, !!result.dead);
    if (result.dead) app.mode = 'ending';
    autosave();
  }

  function openWorldMap() {
    if (!app.engine || !SG.WorldMapLoader) { toast('目前还没有可打开的天下', true); return; }
    hideOverlay('ending-screen');
    ensureAutosaveTimer();
    app.mode = 'map';
    setGameChrome(false);
    SG.WorldMapLoader.open({
      state: app.engine.state,
      pack: app.pack,
      engine: app.engine,
      onResult: worldMapResult,
    }).then((wm) => {
      if (!wm) { toast('天下舆图没有加载出来', true); if (app.mode === 'map') app.mode = app.ending ? 'ending' : 'game'; return; }
      if (SG.WorldMapView) SG.WorldMapView.open({ wm, pack: app.pack, engine: app.engine, onResult: worldMapResult });
    }).catch(() => { toast('天下舆图没有加载出来', true); if (app.mode === 'map') app.mode = app.ending ? 'ending' : 'game'; });
  }

  function closeWorldMap() {
    if (SG.WorldMapView) SG.WorldMapView.close();
    if (SG.WorldMapLoader) SG.WorldMapLoader.close();
    const el = document.getElementById('worldmap');
    if (el) el.hidden = true;
    if (app._autoSaveTimer) { clearInterval(app._autoSaveTimer); app._autoSaveTimer = null; }
    app.mode = app.ending ? 'ending' : 'game';
    if (app.mode === 'ending') showOverlay('ending-screen'); else setGameChrome(true);
  }

  function boot() {
    cacheEls();
    const packs = root.SG_CONTENT_PACKS || {};
    const raw = packs.sanguo;
    if (!raw) {
      const fatal = document.getElementById('fatal');
      fatal.hidden = false;
      fatal.innerHTML =
        '<div><strong>内容数据没有加载。</strong><br>请确认 <code>web/data/sanguo.js</code> 存在。<br>若刚改过剧情，运行 <code>node tools/build-web-content.mjs</code> 重新生成。</div>';
      return;
    }

    app.pack = SG.buildPack(raw);
    applyTheme(raw.manifest && raw.manifest.theme);
    SG.Scenes.configure(app.pack);
    // 呈现词表（场景别名 / 音效 / 画面 / 招牌坐标）跟着内容包走
    if (SG.EffectParser && SG.EffectParser.configure) SG.EffectParser.configure(app.pack);
    if (SG.Entrances && SG.Entrances.configure) SG.Entrances.configure(app.pack);
    app.audio = new SG.AudioEngine();
    // 扩展音效引擎：添加剧情专用音效方法
    if (SG.EffectParser && SG.EffectParser.extendAudioEngine) {
      SG.EffectParser.extendAudioEngine(SG.AudioEngine);
    }
    app.instant = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    SG.Scenes.init(E.sceneRoot);
    SG.Scenes.show('taoyuan');
    bindEvents();
    refreshTitle();
    exposeDebug();
    handleQuery();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => refreshHint());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
