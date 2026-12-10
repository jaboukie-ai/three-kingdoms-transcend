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
    pending: null,
    choiceButtons: [],
    lastLocation: null,
    lastDay: null,
    ending: null,
    menuOpen: false,
    modalOpen: false,
    confirmOpen: false,
    modalMode: 'save',
    instant: false,
    speed: 'normal',
    _swallowAdvance: false,
    _storageWarned: false,
    // 在场人物系统
    presentEntries: [], // 当前渲染的在场项（SG.presentList 结果）
    presentFor: null, // 人物菜单/送礼/详情当前服务的在场项
  };

  const E = {};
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

  // ---------- 打字机 ----------

  class Typewriter {
    constructor({ container, text, speed, instant, onDone }) {
      this.container = container;
      this.onDone = onDone;
      this.done = false;
      this.raf = 0;
      this.acc = 0;
      this.last = 0;
      this.paras = [];
      this.pi = 0;
      this.total = 0;
      const cps = { slow: 26, normal: 42, fast: 72 }[speed] || 42;
      this.baseDelay = 1000 / cps;
      this.build(text);
      if (this.total === 0) {
        this.done = true;
        if (onDone) onDone();
        return;
      }
      if (instant) {
        this.finish();
        return;
      }
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }

    build(text) {
      this.container.innerHTML = '';
      this.paras = [];
      this.total = 0;
      const lines = String(text == null ? '' : text).split('\n');
      for (const raw of lines) {
        if (!raw.trim()) {
          const blank = document.createElement('p');
          blank.className = 'blank-line';
          this.container.appendChild(blank);
          continue;
        }
        const p = document.createElement('p');
        if (raw.trim().startsWith('【')) p.className = 'stage-line';
        this.container.appendChild(p);
        this.paras.push({ el: p, text: raw, shown: 0 });
        this.total += raw.length;
      }
    }

    current() {
      return this.paras[this.pi] || null;
    }

    delayFor(ch) {
      let ms = this.baseDelay;
      if (ch && '。！？…'.includes(ch)) ms += 170;
      else if (ch && '，；：、'.includes(ch)) ms += 65;
      return ms;
    }

    reveal() {
      const p = this.current();
      if (!p) {
        this.finish();
        return;
      }
      p.shown += 1;
      p.el.textContent = p.text.slice(0, p.shown);
      if (p.shown >= p.text.length) {
        this.pi += 1;
        this.acc += 45;
        if (this.pi >= this.paras.length) this.finish();
      }
    }

    tick = (ts) => {
      if (this.done) return;
      const dt = Math.min(90, ts - this.last);
      this.last = ts;
      this.acc += dt;
      let guard = 0;
      while (!this.done && this.acc >= this.delayFor(this.current() ? this.current().text[this.current().shown] : '') && guard < 90) {
        this.acc -= this.delayFor(this.current() ? this.current().text[this.current().shown] : '');
        this.reveal();
        guard += 1;
      }
      if (!this.done) this.raf = requestAnimationFrame(this.tick);
    };

    finish() {
      if (this.done) return;
      this.done = true;
      cancelAnimationFrame(this.raf);
      for (const p of this.paras) p.el.textContent = p.text;
      if (this.onDone) this.onDone();
    }

    stop() {
      this.done = true;
      cancelAnimationFrame(this.raf);
    }
  }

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
    app.choiceButtons = [];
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
    return p ? 'assets/' + encodeURI(p.image) : null;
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
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener(
        'error',
        () => {
          E.portraitSlot.innerHTML = '';
          E.portraitSlot.appendChild(makeMedallion(medalChar, color));
        },
        { once: true }
      );
      E.portraitSlot.appendChild(img);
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

  /** 求当前在场列表并重绘卡片条（每次渲染 / 状态变化都会调用）。 */
  function renderPresentStrip() {
    if (!app.engine || !app.pack) {
      app.presentEntries = [];
      syncPresentStrip();
      return;
    }
    const entries = SG.presentList(app.pack, app.engine.state);
    app.presentEntries = entries;
    const el = E.presentStrip;
    if (!el) return;
    if (!entries.length) {
      el.innerHTML = '';
      syncPresentStrip();
      return;
    }
    const frag = document.createDocumentFragment();
    for (const entry of entries) {
      frag.appendChild(makePresentCard(entry));
    }
    el.innerHTML = '';
    el.appendChild(frag);
    syncPresentStrip();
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
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener(
        'error',
        () => {
          face.innerHTML = '';
          face.appendChild(makeMedallion(medalChar, color));
        },
        { once: true }
      );
      face.appendChild(img);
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

  /** 在场项当前可送的礼物（背包 count>0、showIf 成立、未被 once 锁死）。 */
  function availableGifts(entry) {
    if (!app.engine) return [];
    const state = app.engine.state;
    return SG.giftsFor(app.pack, entry).filter((g) => {
      if (!g || !g.item) return false;
      if ((state.items[g.item] || 0) <= 0) return false;
      // once 礼物送过后锁死
      if (g.once && state.flags['gift_' + entry.char + '_' + g.item]) return false;
      return SG.evalCondition(app.pack, state, g.showIf);
    });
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
    const gifts = availableGifts(entry);

    const talkDisabled = !hasTalk;
    const giftDisabled = gifts.length === 0;
    const body = `
      <div class="present-menu__head">
        ${portraitHtml(entry, false)}
        <div class="present-menu__id">
          <div class="present-menu__name">${escapeHtml(name)}</div>
          <div class="present-menu__title">${escapeHtml(title)}</div>
          <div class="present-menu__rel">熟悉 ${rel.familiarity} · 友好 ${rel.friendliness}</div>
        </div>
      </div>
      <div class="present-menu__actions">
        <button class="btn btn--wide present-menu__btn" type="button" data-act="talk" ${talkDisabled ? 'disabled' : ''}>
          <span>聊天</span>${talkDisabled ? '<small>此刻无话可说</small>' : ''}
        </button>
        <button class="btn btn--wide present-menu__btn" type="button" data-act="gift" ${giftDisabled ? 'disabled' : ''}>
          <span>送礼</span>${giftDisabled ? '<small>囊中羞涩</small>' : ''}
        </button>
        <button class="btn btn--wide btn--ghost present-menu__btn" type="button" data-act="detail"><span>查看详情</span></button>
      </div>`;
    openModal(escapeHtml(name), body, 'modal--present');
    bindPortraitFallback(E.modalBody);
    E.modalBody.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        if (act === 'talk') startVisit(entry);
        else if (act === 'gift') openGiftModal(entry);
        else if (act === 'detail') openDetailModal(entry);
      });
    });
  }

  /** 送礼模态：列出本次可送物品（每件送 1），二次确认后结算。 */
  function openGiftModal(entry) {
    const char = app.pack.characters.get(entry.char);
    const gifts = availableGifts(entry);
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
          const effects = [
            { op: 'removeItem', item: itemId, count: 1 },
            { op: 'addRelation', char: entry.char, friendliness: Number(g.friendliness) || 0, familiarity: Number(g.familiarity) || 0 },
          ];
          if (g.once) effects.push({ op: 'setFlag', name: 'gift_' + entry.char + '_' + itemId });
          app.engine.apply(effects);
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
        </div>
      </div>`;
    openModal(escapeHtml(name) + ' · 详情', body, 'modal--present-detail');
    bindPortraitFallback(E.modalBody);
  }

  /** 进入拜访态：关闭人物菜单，调用引擎 visit，显示对话卡。 */
  function startVisit(entry) {
    if (!entry.talkNode || !app.engine) return;
    closeModal();
    app.presentFor = null;
    app.engine.visit(entry.talkNode);
  }

  /** 告辞：退出拜访态。 */
  function leaveVisit() {
    if (app.engine && app.engine.visiting) app.engine.endVisit();
  }

  // ---------- 节点渲染 ----------

  function engineOf() {
    return app.engine;
  }

  /** 只在真正进入剧情时露出右上角【功能】；标题、创建、结局都不显示，避免透出。 */
  function setGameChrome(visible) {
    if (!E.functionBtn) return;
    E.functionBtn.hidden = !visible;
    if (!visible) toggleMenu(false);
    syncPresentStrip();
  }

  async function showNode(node) {
    if (!node || !app.engine) return;
    const seq = ++app.nodeSeq;
    setGameChrome(true);
    app.node = node;
    app.pending = null;
    app.ending = node.ending || app.ending;
    app.mode = 'game';

    const state = app.engine.state;
    const visiting = !!(app.engine && app.engine.visiting);
    const loc = node.location || state.location;
    if (loc && !visiting) {
      if (loc !== app.lastLocation) {
        SG.Scenes.show(loc);
        app.lastLocation = loc;
        showSceneBanner(node);
      } else if (state.day !== app.lastDay) {
        showSceneBanner(node);
      }
    }
    app.lastDay = state.day;

    // 先解析演出：去掉标记后正文可能整段为空，这类节点不该留下空白卡片
    const parsed = SG.EffectParser.parseEffects(app.engine.render(node.text || ''));
    const cleanText = parsed.cleanText;
    const effects = parsed.effects;
    const hasText = !!cleanText.trim();
    const hasChoices = visibleChoices(node).length > 0;
    const hasInteraction = !!(node.ending || node.challenge || hasChoices);

    clearActions();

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
      if (app.engine && !app.engine.ended && node.next) app.engine.continue();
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

  /** 执行一节点的演出；失败只告警，不阻塞剧情。 */
  function runEffects(effects) {
    if (!effects || !effects.length) return Promise.resolve();
    return SG.EffectParser.executeEffects(effects, {
      audio: app.audio,
      scenes: SG.Scenes,
      engine: app.engine,
    }).catch((err) => console.warn('[Effect] 执行失败', err));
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
      setHint(tapText('选一个答案 · 按数字键亦可', '轻点一个答案'));
      setNext(false);
      return;
    }

    const visible = (node.choices || []).filter((c) => app.engine.isVisible(c));
    if (visible.length) {
      visible.forEach((choice, i) => {
        box.appendChild(makeChoiceButton(choice, i));
      });
      setHint(tapText('按数字键 1–9 选择', '轻点一个选项'));
      setNext(false);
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

    const rawHint =
      !enabled && choice.disabledHint ? app.engine.render(choice.disabledHint) : choice.hint ? app.engine.render(choice.hint) : '';
    const hintText = SG.EffectParser && SG.EffectParser.normalizeText ? SG.EffectParser.normalizeText(rawHint) : rawHint;
    if (hintText) {
      const hint = document.createElement('span');
      hint.className = 'choice__hint' + (!enabled ? ' choice__hint--locked' : '');
      hint.textContent = enabled ? hintText : `（${hintText}）`;
      body.appendChild(hint);
    }

    btn.appendChild(num);
    btn.appendChild(body);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!enabled) return;
      app.audio.choice();
      app.engine.choose(choice);
    });
    app.choiceButtons.push(btn);
    return btn;
  }

  function renderChallenge(ch, box) {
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

  async function answerChallenge(index) {
    const ch = app.node && app.node.challenge;
    if (!ch) return;
    app.audio.choice();
    const result = app.engine.answerChallenge(index, { deferGoto: true });
    if (!result) return;
    const outcome = result.outcome;
    if (!outcome) return;

    if (!outcome.text) {
      app.engine.goTo(outcome.goto);
      return;
    }

    app.pending = { goto: outcome.goto };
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
    if (state.day != null) meta.push(`第${state.day}日`);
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
    if (app.pending) {
      const goto = app.pending.goto;
      app.pending = null;
      app.engine.goTo(goto);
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
      if (node.next) app.engine.continue();
      return;
    }
    if (node.ending) {
      showEnding(node.ending);
      return;
    }
    if (node.next && !app.engine.ended) app.engine.continue();
  }

  // ---------- 结局 ----------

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
    showOverlay('ending-screen');
    app.audio.stamp();
    autosave();
  }

  /** 换局/读档/回标题时清掉演出状态，避免上一次的“纯演出自动前进”把新局拖走。 */
  function resetNodeFlow() {
    app.nodeSeq++;
    app.beat = false;
    app.typing = false;
    if (app.typewriter) app.typewriter.stop();
    app.typewriter = null;
  }

  function startNewGame(name, gender) {
    const pc = app.pack.playerCreation || {};
    const finalName = (name || '').trim() || pc.defaultName || '无名客';
    app.playerName = finalName;
    app.gender = gender || pc.defaultGender || 'male';
    const state = SG.newState(app.pack, app.playerName, app.gender);
    app.engine = new SG.StoryEngine(app.pack, state);
    bindEngine(app.engine);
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

  function loadState(data) {
    const state = data.state;
    // 防御：临时班底与存档场景不符时清空，防止跨场景残留（规格 §5.2）
    if (state.presentTemp && state.presentTemp.location !== state.location) state.presentTemp = null;
    app.playerName = SG.playerNameOf(state) || '无名客';
    app.gender = state.vars['player.gender'] || 'male';
    app.engine = new SG.StoryEngine(app.pack, state);
    bindEngine(app.engine);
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
    resetNodeFlow();
    const ok = app.engine.restoreTo(state.currentNode);
    if (!ok) {
      toast('读档失败：找不到存档所在的剧情节点', true);
      return;
    }
    autosave();
    toast('已读档', false);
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

  function autosave() {
    if (!app.engine) return;
    try {
      SG.SaveStore.write(app.pack, 'auto', app.engine.state, currentSummary());
    } catch (err) {
      if (!app._storageWarned) {
        app._storageWarned = true;
        toast('浏览器不允许本地存储，本局存档只保留在内存中', true);
      }
    }
  }

  // ---------- 标题 / 创建 ----------

  function refreshTitle() {
    const latest = SG.SaveStore.latest(app.pack);
    const btn = E.titleContinue;
    if (latest) {
      btn.disabled = false;
      btn.textContent = latest.day ? `继续上次 · 第${latest.day}日` : '继续上次';
      btn.dataset.slot = latest.slot;
    } else {
      btn.disabled = true;
      btn.textContent = '继续上次';
      delete btn.dataset.slot;
    }
    if (!SG.SaveStore.available) {
      E.titleNote.textContent = '当前浏览器禁用了本地存储；本次游玩可用，但关掉页面后存档会丢失。';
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
      if (app.engine) autosave();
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
      askConfirm('返回标题？当前进度会写入自动存档。', '返回标题').then((ok) => {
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
      case 'title':
        toggleMenu(false);
        returnToTitle();
        break;
      default:
        break;
    }
  }

  // ---------- 弹窗 ----------

  function syncModalChrome() {
    document.body.classList.toggle('is-modal-open', !!(app.modalOpen || app.confirmOpen));
    if (E.presentStrip) syncPresentStrip();
  }

  function openModal(title, bodyHtml, extraClass) {
    E.modalTitle.innerHTML = title;
    E.modalBody.innerHTML = bodyHtml || '';
    E.modalPanel.className = 'modal__panel' + (extraClass ? ' ' + extraClass : '');
    app.modalOpen = true;
    E.modal.hidden = false;
    syncModalChrome();
  }

  function closeModal() {
    app.modalOpen = false;
    E.modal.hidden = true;
    E.modalBody.innerHTML = '';
    syncModalChrome();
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

    const vars = [];
    for (const [id, def] of pack.variables) {
      if (!def.display) continue;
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
    const list = SG.SaveStore.listMetas(app.pack);
    const rows = list
      .map((meta) => {
        const slot = meta.slot;
        const isAuto = slot === 'auto';
        const name = isAuto ? '自动' : `存档${SLOT_NAMES[slot] || slot}`;
        const has = !meta.error;
        const summary = has ? meta.label || '（无摘要）' : '空档位';
        const sub = has
          ? `${fmtTime(meta.savedAt)} · 第${meta.day == null ? '?' : meta.day}日 · ${meta.chapter || '未命名章节'} · v${meta.packVersion || '?'}`
          : isAuto
            ? '每次翻页自动写入'
            : '尚无记录';
        const actions = [];
        if (mode === 'load') {
          actions.push(`<button class="btn btn--small" data-act="load" data-slot="${escapeHtml(slot)}" ${has ? '' : 'disabled'}>读取</button>`);
        } else if (!isAuto) {
          actions.push(`<button class="btn btn--small btn--primary" data-act="save" data-slot="${escapeHtml(slot)}">${has ? '覆盖' : '存档'}</button>`);
        }
        if (has && !isAuto) {
          actions.push(`<button class="btn btn--small btn--ghost btn--danger" data-act="delete" data-slot="${escapeHtml(slot)}">删除</button>`);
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

    const intro =
      mode === 'save'
        ? '自动存档会在每次翻页时写入。手动存档共四个位置，保存在这台电脑的浏览器里。'
        : '选择一个存档读取。读取会替换当前进度，未保存的进度不会保留。';
    const foot = `<div class="save-foot">
      <button class="btn btn--small" data-act="export">导出当前存档</button>
      <button class="btn btn--small" data-act="import">导入存档文件</button>
      <span class="save-foot__hint">存档只在本机浏览器内。清理浏览器数据会一并清除；换设备请用「导出 / 导入」。</span>
    </div>`;
    openModal(mode === 'save' ? '存档' : '读档', `<p class="modal-intro">${escapeHtml(intro)}</p>${rows}${foot}`, 'modal--save');

    E.modalBody.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => onSlotAction(btn.dataset.act, btn.dataset.slot));
    });
  }

  function onSlotAction(action, slot) {
    if (action === 'save') {
      const existing = SG.SaveStore.meta(app.pack, slot);
      const doSave = () => {
        SG.SaveStore.write(app.pack, slot, app.engine.state, currentSummary());
        app.audio.stamp();
        toast(`已存档到「存档${SLOT_NAMES[slot] || slot}」`, false);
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
      askConfirm(`读取「${slot === 'auto' ? '自动存档' : `存档${SLOT_NAMES[slot] || slot}`}」？当前进度会被替换。`, '读取').then((ok) => {
        if (ok) loadState(got.data);
      });
      return;
    }

    if (action === 'delete') {
      askConfirm(`删除「存档${SLOT_NAMES[slot] || slot}」？此操作不可撤销。`, '删除').then((ok) => {
        if (!ok) return;
        SG.SaveStore.remove(slot);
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
          if (ok) loadState(got.data);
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

    document.addEventListener('pointerdown', () => app.audio.unlock(), { once: true });
    window.addEventListener('resize', () => refreshHint());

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
      const got = SG.SaveStore.read(app.pack, slot);
      if (got.error) {
        toast(got.error, true);
        refreshTitle();
        return;
      }
      app.audio.click();
      loadState(got.data);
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

    E.toastLayer = document.getElementById('toast-layer');

    E.titleScreen = document.getElementById('title-screen');
    E.titleStart = document.getElementById('title-start');
    E.titleContinue = document.getElementById('title-continue');
    E.titleNote = document.getElementById('title-screen').querySelector('.title-note');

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
    E.endingRestart = document.getElementById('ending-restart');
    E.endingLoad = document.getElementById('ending-load');
    E.endingTitleBtn = document.getElementById('ending-title-btn');

    E.confirm = document.getElementById('confirm');
    E.confirmText = document.getElementById('confirm-text');
    E.confirmOk = document.getElementById('confirm-ok');
    E.confirmCancel = document.getElementById('confirm-cancel');
  }

  function preloadPortraits() {
    for (const character of app.pack.characters.values()) {
      for (const p of character.portraits || []) {
        const img = new Image();
        img.src = 'assets/' + encodeURI(p.image);
      }
    }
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
    };
  }

  function handleQuery() {
    const q = new URLSearchParams(location.search);
    if (q.get('instant') === '1') app.instant = true;
    if (q.get('speed')) app.speed = q.get('speed');
    const shot = q.get('shot');
    const panel = q.get('panel');

    if (shot && app.pack.nodes.has(shot)) {
      startNewGame(q.get('name') || '测试者', q.get('gender') || 'male');
      app.engine.restoreTo(shot);
      if (q.get('ending') === '1') {
        const node = app.pack.nodes.get(shot);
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
    app.audio = new SG.AudioEngine();
    // 扩展音效引擎：添加剧情专用音效方法
    if (SG.EffectParser && SG.EffectParser.extendAudioEngine) {
      SG.EffectParser.extendAudioEngine(SG.AudioEngine);
    }
    app.instant = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    SG.Scenes.init(E.sceneRoot);
    SG.Scenes.show('taoyuan');
    preloadPortraits();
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
