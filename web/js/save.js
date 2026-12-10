/* ==========================================================================
 * 存档 / 读档
 * - 正式槽位写 localStorage；不可用时退回内存并明确报告 persisted=false。
 * - 预览模式（?shot= / ?panel= 等调试深链）使用独立内存 Map，永不碰正式槽位。
 * - 槽位：auto（自动）, 1, 2, 3, 4。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  const PREFIX = 'sanguo.web.save.v1.';
  const SLOTS = ['auto', '1', '2', '3', '4'];
  /** 运行时支持的格式版本：以 core.js 钉定的常量为准，防止两份实现分叉。 */
  const FORMAT_VERSION = SG.SUPPORTED_FORMAT_VERSION || '0.1';

  const REASON_PREVIEW = '预览模式：仅内存保存，不影响正式存档';
  const REASON_NO_STORAGE = '浏览器本地存储不可用，已退回内存保存，关闭页面后会丢失';
  const REASON_READBACK = '存档写入后回读校验不一致，已退回内存保存，关闭页面后会丢失';

  const memory = new Map(); // 正式档在 localStorage 不可用时的降级存储
  const previewMemory = new Map(); // 预览专用，独立命名空间，永不写 localStorage
  let previewMode = false;
  let storageOk = null;
  let storageLs;

  function storage() {
    const ls = root.localStorage;
    // 测试环境里 localStorage 可能后装/被替换，换对象时重新探测。
    if (ls !== storageLs) {
      storageLs = ls;
      storageOk = null;
    }
    if (storageOk === false) return null;
    try {
      const probe = '__sanguo_probe__';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      storageOk = true;
      return ls;
    } catch {
      storageOk = false;
      return null;
    }
  }

  function keyOf(slot) {
    return `${PREFIX}${slot}`;
  }

  function usePreview(opts) {
    if (opts && Object.prototype.hasOwnProperty.call(opts, 'mode')) return opts.mode === 'preview';
    return previewMode;
  }

  function readRaw(key, opts) {
    if (usePreview(opts)) return previewMemory.get(key) || null;
    const ls = storage();
    if (!ls) return memory.get(key) || null;
    try {
      return ls.getItem(key);
    } catch {
      return null;
    }
  }

  function writeRaw(key, value) {
    // 预览态绝不调用 storage()，连探测 key 都不写。
    if (previewMode) {
      previewMemory.set(key, value);
      return { persisted: false, error: REASON_PREVIEW };
    }
    const ls = storage();
    if (!ls) {
      memory.set(key, value);
      return { persisted: false, error: REASON_NO_STORAGE };
    }
    try {
      ls.setItem(key, value);
      if (ls.getItem(key) !== value) throw new Error('readback mismatch');
      // 一旦本机恢复正常写入，内存降级副本不再需要参与读取。
      memory.delete(key);
      return { persisted: true, error: null };
    } catch {
      memory.set(key, value);
      storageOk = false;
      return { persisted: false, error: REASON_READBACK };
    }
  }

  function removeRaw(key) {
    if (previewMode) {
      previewMemory.delete(key);
      return;
    }
    const ls = storage();
    if (ls) {
      try { ls.removeItem(key); } catch { /* ignore */ }
    }
    memory.delete(key);
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function makeSave(pack, state, summary) {
    return {
      formatVersion: FORMAT_VERSION,
      packId: pack.id,
      packVersion: pack.version,
      savedAt: new Date().toISOString(),
      summary: summary || '',
      state: cloneState(state),
    };
  }

  function statusOfError(error, empty) {
    if (empty) return 'empty';
    if (!error) return 'ok';
    if (String(error).includes('版本')) return 'incompatible';
    if (String(error).includes('解析') || String(error).includes('损坏')) return 'corrupt';
    return 'invalid';
  }

  /** 返回 {ok, persisted, error, data, slot, preview}；UI 必须按 persisted 决定是否显示持续提示。 */
  function write(pack, slot, state, summary) {
    let data;
    try {
      data = makeSave(pack, state, summary);
      const json = JSON.stringify(data);
      const result = writeRaw(keyOf(slot), json);
      return {
        ok: true,
        persisted: !!result.persisted,
        error: result.error || null,
        data,
        slot: String(slot),
        preview: previewMode,
      };
    } catch (err) {
      return {
        ok: false,
        persisted: false,
        error: `存档写入失败：${(err && err.message) || err}`,
        data: null,
        slot: String(slot),
        preview: previewMode,
      };
    }
  }

  function read(pack, slot, opts) {
    const raw = readRaw(keyOf(slot), opts);
    if (!raw) return { error: '空档位', empty: true, status: 'empty', data: null };
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return { error: '存档损坏，无法解析 JSON', empty: false, status: 'corrupt', data: null };
    }
    const err = SG.validateSave(pack, data);
    if (err) return { error: err, empty: false, status: statusOfError(err, false), data: null };
    return { error: null, empty: false, status: 'ok', data };
  }

  function meta(pack, slot, opts) {
    const got = read(pack, slot, opts);
    const d = got.data;
    return {
      ...got,
      data: d || null,
      label: d ? d.summary || '' : '',
      savedAt: d ? d.savedAt : null,
      day: d && d.state ? d.state.day : null,
      chapter: d && d.state ? d.state.chapter || '' : '',
      packVersion: d ? d.packVersion : null,
      steps: d && d.state ? d.state.steps : null,
    };
  }

  function listMetas(pack, opts) {
    return SLOTS.map((slot) => ({ slot, ...meta(pack, slot, opts) }));
  }

  function latest(pack, opts) {
    let best = null;
    for (const slot of SLOTS) {
      const m = meta(pack, slot, opts);
      if (m.error) continue;
      const t = Date.parse(m.savedAt || '') || 0;
      if (!best || t > best.t) best = { slot, t, ...m };
    }
    return best;
  }

  function remove(slot) {
    removeRaw(keyOf(slot));
  }

  function clearAll() {
    for (const slot of SLOTS) remove(slot);
  }

  function exportText(pack, state) {
    return JSON.stringify(makeSave(pack, state, ''), null, 2);
  }

  function importText(pack, text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { error: '不是有效的存档文件（JSON 解析失败）', status: 'corrupt', data: null };
    }
    const err = SG.validateSave(pack, data);
    if (err) return { error: err, status: statusOfError(err, false), data: null };
    return { error: null, status: 'ok', data };
  }

  /** 预览态开关：开启后所有读写都走独立内存 Map，正式槽位不可能被触碰。 */
  function setPreviewMode(on) {
    previewMode = !!on;
    return previewMode;
  }

  SG.SaveStore = {
    SLOTS,
    FORMAT_VERSION,
    setPreviewMode,
    write,
    read,
    meta,
    listMetas,
    latest,
    remove,
    clearAll,
    exportText,
    importText,
    get available() {
      // 预览态连 localStorage 探测都不做；正式态才报告本机存储能力。
      return previewMode ? false : storage() !== null;
    },
    get usedMemory() {
      return previewMode || storageOk === false;
    },
    get isPreview() {
      return previewMode;
    },
    get previewMode() {
      return previewMode;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
