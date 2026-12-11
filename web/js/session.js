/* ==========================================================================
 * 会话控制 + 存档调度（Session）
 * 管三件事：现在有没有一局在玩、这局的状态该不该存、写档结果算哪种。
 * 不碰 DOM：写档结果通过 onResult 回给界面去提示，界面只发操作。
 *
 * 存档调度的一条硬规矩：一次有效提交只自动存档一次。
 * 同一轮事件里（stateChanged / presentChanged / nodeEntered 连着来）多次 request
 * 会被合并成一次写；需要立刻落盘的场合（已答未结算、结局）用 saveNow。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  class Session {
    /**
     * @param {Object} deps
     * @param {(pack, slot, state, summary) => Object} deps.write 实际写档函数（默认 SaveStore.write）
     * @param {() => string} deps.summarize 当前进度摘要
     * @param {(result, reason) => void} deps.onResult 写档结果回调（界面据此提示）
     */
    constructor(deps) {
      const d = deps || {};
      this.writeFn = d.write || ((pack, slot, state, summary) => SG.SaveStore.write(pack, slot, state, summary));
      this.summarize = d.summarize || (() => '');
      this.onResult = d.onResult || null;
      this.pack = null;
      this.engine = null;
      this.slot = 'auto';
      this._pending = false;
      this._flushHandle = null;
      this._flushing = false;
      this.last = null; // 最近一次写档结果
      this.status = 'ok'; // ok | memory | none
      this.reason = '';
    }

    /** 新局或读档后调用：从此这一局归本会话调度。 */
    begin(pack, engine) {
      this.pack = pack;
      this.engine = engine;
      this._pending = false;
      return this;
    }

    /** 回标题 / 结局收尾。 */
    end() {
      this.flush();
      this.engine = null;
      this.pack = null;
      this._pending = false;
    }

    get active() {
      return !!(this.engine && this.pack);
    }

    _stamp(result, reason) {
      this.last = result;
      if (!result || !result.ok) {
        this.status = 'none';
        this.reason = (result && result.error) || '写档失败';
      } else if (result.persisted) {
        this.status = 'ok';
        this.reason = '';
      } else if (result.storedInMemory) {
        // 只落到本页内存：数据还在，但刷新就没了
        this.status = 'memory';
        this.reason = result.error || '本机存储写入失败';
      } else {
        this.status = 'none';
        this.reason = result.error || '写档失败';
      }
      if (this.onResult) {
        try {
          this.onResult(result, reason);
        } catch (err) {
          console.error('[session] onResult 出错', err);
        }
      }
      return result;
    }

    /** 排队写档：同一轮里的多次请求合并成一次。 */
    save(reason) {
      if (!this.active || this._pending) return this.last;
      this._pending = true;
      this._flushHandle = queueMicrotask(() => {
        this._flushHandle = null;
        this._pending = false;
        this.flush(reason);
      });
      return this.last;
    }

    /** 立刻写档（已答未结算、结局这类必须马上落盘的场合）。 */
    saveNow(reason) {
      this._pending = false;
      return this.flush(reason);
    }

    flush(reason) {
      if (!this.active || this._flushing) return this.last;
      this._flushing = true;
      try {
        const result = this.writeFn(this.pack, this.slot, this.engine.state, this.summarize());
        return this._stamp(result, reason || 'auto');
      } catch (err) {
        return this._stamp({ ok: false, error: (err && err.message) || '写档异常' }, reason || 'auto');
      } finally {
        this._flushing = false;
      }
    }
  }

  SG.Session = Session;
})(typeof globalThis !== 'undefined' ? globalThis : this);
