/* ==========================================================================
 * 演出执行层（Stage）
 * 打字机、文本效果、定时器、残留特效，全归这里管。
 * 界面只管“要演什么”，这里负责“什么时候停”：
 *   切场景 / 读档 / 回标题 → Stage.reset()，旧定时器、旧动画、旧遮罩、延迟音效一起作废。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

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

  // ---------- 定时器与残留 ----------

  const timers = new Set();
  let epoch = 0;

  /** 记账的 setTimeout：reset() 能一次清干净。 */
  function later(fn, ms) {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
    return t;
  }

  /** 画面特效留下的遮罩（effects.js 挂在 #app 上，类名 effect-overlay）。 */
  function clearOverlays() {
    const app = document.getElementById('app');
    if (!app) return;
    for (const el of Array.from(app.children)) {
      if (el.classList && el.classList.contains('effect-overlay')) el.remove();
    }
  }

  /**
   * 作废一切在途演出：定时器、打字机、画面遮罩。
   * 每次切场景 / 读档 / 回标题都要调；epoch 同时让正在 await 的演出续段自己退出。
   */
  function reset() {
    epoch += 1;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    clearOverlays();
    return epoch;
  }

  /** 当前演出纪元：异步续段拿它比对，过期就丢。 */
  function isLive(token) {
    return token == null || token === epoch;
  }

  /**
   * 播一段文本效果。token 用来判断这幕还在不在台上。
   * 返回 true 表示整段演完且仍属当前幕；false 表示中途被 reset 掉。
   */
  async function play(effects, context) {
    const token = epoch;
    const list = effects || [];
    if (!list.length) return isLive(token);
    const parser = SG.EffectParser;
    if (!parser || !parser.executeEffects) return isLive(token);
    await parser.executeEffects(list, {
      ...context,
      isLive: () => isLive(token),
    });
    return isLive(token);
  }

  SG.Stage = {
    Typewriter,
    later,
    reset,
    isLive,
    play,
    clearOverlays,
    get epoch() {
      return epoch;
    },
    get pendingTimers() {
      return timers.size;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
