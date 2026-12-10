/* ==========================================================================
 * 存档 / 读档
 * 浏览器存在 localStorage；隐私模式或禁用存储时退化为内存存档并提示一次。
 * 槽位：auto（自动）, 1, 2, 3, 4。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  const PREFIX = 'sanguo.web.save.v1.';
  const SLOTS = ['auto', '1', '2', '3', '4'];
  const memory = new Map();
  let storageOk = null;

  function storage() {
    if (storageOk === false) return null;
    try {
      const ls = root.localStorage;
      if (!ls) throw new Error('no localStorage');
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

  function readRaw(key) {
    const ls = storage();
    if (!ls) return memory.get(key) || null;
    try {
      return ls.getItem(key);
    } catch {
      return null;
    }
  }

  function writeRaw(key, value) {
    const ls = storage();
    if (!ls) {
      memory.set(key, value);
      return;
    }
    try {
      ls.setItem(key, value);
    } catch {
      // 容量满或被拒绝：落回内存，至少本局还能读
      memory.set(key, value);
      storageOk = false;
    }
  }

  function removeRaw(key) {
    const ls = storage();
    if (ls) {
      try { ls.removeItem(key); } catch { /* ignore */ }
    }
    memory.delete(key);
  }

  function keyOf(slot) {
    return `${PREFIX}${slot}`;
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function makeSave(pack, state, summary) {
    return {
      formatVersion: '1',
      packId: pack.id,
      packVersion: pack.version,
      savedAt: new Date().toISOString(),
      summary: summary || '',
      state: cloneState(state),
    };
  }

  function write(pack, slot, state, summary) {
    const data = makeSave(pack, state, summary);
    writeRaw(keyOf(slot), JSON.stringify(data));
    return data;
  }

  function read(pack, slot) {
    const raw = readRaw(keyOf(slot));
    if (!raw) return { error: '空档位', empty: true };
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return { error: '存档损坏，无法解析' };
    }
    const err = SG.validateSave(pack, data);
    if (err) return { error: err };
    return { data };
  }

  function meta(pack, slot) {
    const got = read(pack, slot);
    if (got.error) return got;
    const d = got.data;
    return {
      data: d,
      label: d.summary || '',
      savedAt: d.savedAt,
      day: d.state.day,
      chapter: d.state.chapter || '',
      packVersion: d.packVersion,
      steps: d.state.steps,
    };
  }

  function listMetas(pack) {
    return SLOTS.map((slot) => ({ slot, ...meta(pack, slot) }));
  }

  function latest(pack) {
    let best = null;
    for (const slot of SLOTS) {
      const m = meta(pack, slot);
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
      return { error: '不是有效的存档文件（JSON 解析失败）' };
    }
    const err = SG.validateSave(pack, data);
    if (err) return { error: err };
    return { data };
  }

  SG.SaveStore = {
    SLOTS,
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
      return storage() !== null;
    },
    get usedMemory() {
      return storageOk === false;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
