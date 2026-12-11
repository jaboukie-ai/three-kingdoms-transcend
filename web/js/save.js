/* ==========================================================================
 * 存档 / 读档
 *
 * 三条硬规矩：
 *  1. 碰 localStorage 的每一处（取对象、读、写、删）都必须捕获异常。
 *     浏览器可能在启动时就拒（隐私模式 / 站点禁存储），也可能跑到一半才拒（配额）。
 *  2. 读写能力分开判断。写不进去不代表读不出来，旧档还要继续能读。
 *     写入超额只让「本次槽位」退回内存，别的槽位不受牵连；
 *     同一个槽位的内存副本优先于它的旧持久副本（否则刚存的东西会被旧档盖回去）。
 *  3. 失败必须分清「仅本页保存」和「没有保存」：
 *     storedInMemory=true  → 数据在本页内存里，刷新就没了；
 *     ok=false             → 连内存副本都没留下，等于没保存。
 *
 * 版本有两条轴，别混：
 *  - formatVersion：存档信封结构（本文件负责）；
 *  - packId / packVersion：内容包身份与内容版本（core.js 的校验与迁移负责）。
 * 同内容包的老版本按显式迁移规则（manifest.saveMigrations）升上来；
 * 未知格式、跨包、迁移规则缺失的，一律拒绝，绝不“先读进去再说”。
 *
 * 键位：sanguo.web.save.v2.<packId>.<slot>；旧键 sanguo.web.save.v1.<slot> 只读兼容。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  const KEY_PREFIX = 'sanguo.web.save.v2.';
  const LEGACY_PREFIX = 'sanguo.web.save.v1.';
  /**
   * 预置槽位：自动档一个（'auto'，固定唯一）+ 手动档 1..4（开局就有四个空位可存）。
   * 手动档不限个数——玩家可以一直「另存为新档」（'5'、'7'、'12' …）。
   * 真正的槽位列表以 discoverSlots() 扫描结果为准，SLOTS 只负责「预置空位」和旧调用兼容。
   */
  const SLOTS = ['auto', '1', '2', '3', '4'];
  /** 预置的手动槽位（不含自动档）：listMetas 用它补齐「一开始就有几个空位」。 */
  const PRESET_MANUAL_SLOTS = SLOTS.filter((slot) => slot !== 'auto');
  /** 运行时支持的格式版本：以 core.js 钉定的常量为准，防止两份实现分叉。 */
  const FORMAT_VERSION = SG.SUPPORTED_FORMAT_VERSION || '0.1';

  const REASON_PREVIEW = '预览模式：仅内存保存，不影响正式存档';
  const REASON_UNAVAILABLE = '浏览器禁用了本地存储（读取也不可用），已退回内存保存，关闭页面后会丢失';
  const REASON_READONLY = '本地存储只读（写入被拒绝），已退回内存保存，关闭页面后会丢失';
  const REASON_QUOTA = '本机存储空间不足，这一档只保存在内存中，关闭页面后丢失';
  const REASON_WRITE_FAIL = '本机存储写入失败，这一档只保存在内存中，关闭页面后丢失';
  const REASON_NO_MEMORY = '存档失败：既没有写进本机，也没能保留内存副本';

  const memory = new Map(); // 正式档在 localStorage 不可用/超额时的降级存储（按 key）
  const previewMemory = new Map(); // 预览专用，独立命名空间，永不写 localStorage
  let previewMode = false;

  /* ---------------------------- 存储能力 ---------------------------- */

  const caps = {
    ls: undefined, // 上一次看到的 localStorage 对象（换了就重新探测）
    readOk: null,
    writeOk: null,
    readReason: '',
    writeReason: '',
    probed: false,
  };

  /** 连“取 localStorage 对象”本身都可能抛（SecurityError / 被策略拦）。 */
  function localStorageOf() {
    try {
      const ls = root.localStorage;
      return ls || null;
    } catch {
      return null;
    }
  }

  function currentLs() {
    const ls = localStorageOf();
    if (ls !== caps.ls) {
      // 测试会中途换掉 localStorage；换对象就重新判定能力。
      caps.ls = ls;
      caps.probed = false;
      caps.readOk = null;
      caps.writeOk = null;
    }
    return ls;
  }

  function probeRead(ls) {
    if (caps.probed && caps.readOk != null) return caps.readOk;
    caps.probed = true;
    if (!ls) {
      caps.readOk = false;
      caps.readReason = 'unavailable';
      return false;
    }
    try {
      ls.getItem(KEY_PREFIX + '__probe__');
      caps.readOk = true;
      caps.readReason = '';
    } catch (err) {
      caps.readOk = false;
      caps.readReason = 'unavailable';
      caps.lastError = err;
    }
    return caps.readOk;
  }

  /** 写能力单独探测：只读存储里 getItem 正常、setItem 会抛。 */
  function probeWrite(ls) {
    if (caps.writeOk != null && caps.writeProbed) return caps.writeOk;
    caps.writeProbed = true;
    if (!ls) {
      caps.writeOk = false;
      caps.writeReason = 'unavailable';
      return false;
    }
    const probeKey = `${KEY_PREFIX}__probe__`;
    try {
      ls.setItem(probeKey, '1');
      ls.removeItem(probeKey);
      caps.writeOk = true;
      caps.writeReason = '';
    } catch (err) {
      caps.writeOk = false;
      caps.writeReason = quotaLike(err) ? 'quota' : 'readonly';
      caps.lastError = err;
    }
    return caps.writeOk;
  }

  function quotaLike(err) {
    if (!err) return false;
    const name = String(err.name || '');
    const code = Number(err.code);
    return (
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      code === 22 ||
      code === 1014 ||
      /quota/i.test(String(err.message || ''))
    );
  }

  /** 外部（测试 / 诊断）可以在换掉 localStorage 后强制重探。 */
  function resetProbe() {
    caps.probed = false;
    caps.writeProbed = false;
    caps.readOk = null;
    caps.writeOk = null;
    caps.readReason = '';
    caps.writeReason = '';
    caps.ls = undefined;
  }

  /* ---------------------------- 键位 ---------------------------- */

  function packPrefix(pack) {
    const id = pack && pack.id ? String(pack.id) : 'sanguo';
    return `${KEY_PREFIX}${id}.`;
  }

  function keyOf(slot) {
    return `${legacyKeyOf(slot)}`; // 兜底：没有 pack 时仍按旧键读
  }

  function legacyKeyOf(slot) {
    return `${LEGACY_PREFIX}${slot}`;
  }

  /** 新键（按 packId 隔离）+ 旧键（兼容历史存档）。 */
  function keysFor(pack, slot) {
    return [`${packPrefix(pack)}${slot}`, legacyKeyOf(slot)];
  }

  /* ---------------------------- 槽位发现 ---------------------------- */

  /** 纯数字槽位（手动档的常规编号）；'auto' 与别的怪名字不算。 */
  function isNumericSlot(slot) {
    return /^\d+$/.test(slot);
  }

  /** 排序：'auto' 永远第一；数字按数值升序；非数字排在数字之后，按字典序。 */
  function compareSlots(a, b) {
    if (a === b) return 0;
    if (a === 'auto') return -1;
    if (b === 'auto') return 1;
    const na = isNumericSlot(a);
    const nb = isNumericSlot(b);
    if (na && nb) {
      const diff = Number(a) - Number(b);
      if (diff !== 0) return diff;
      return a < b ? -1 : 1; // '7' 与 '07' 数值相同再按字面定序，保证排序稳定
    }
    if (na) return -1;
    if (nb) return 1;
    return a < b ? -1 : 1;
  }

  /** 从一个存储键里取 slot 段（不是本 pack 前缀就忽略）。 */
  function collectSlot(found, key, prefix) {
    if (typeof key !== 'string' || key.indexOf(prefix) !== 0) return;
    const slot = key.slice(prefix.length);
    if (!slot) return;
    found.set(slot, true);
  }

  /**
   * 发现当前 pack 实际存在的手动/自动槽位：扫 localStorage 的新键前缀，
   * 以及内存降级 Map（预览模式只看 previewMemory）。
   * 手动档不限个数，这就是「另存为新档」后能列出来的依据。
   * 任何读取异常都吞掉，返回已收集到的部分，绝不抛。
   */
  function discoverSlots(pack, opts) {
    const prefix = packPrefix(pack);
    const found = new Map();
    found.set('auto', true); // 自动档永远存在（哪怕还没写过）
    if (usePreview(opts)) {
      try {
        for (const key of previewMemory.keys()) collectSlot(found, key, prefix);
      } catch {
        // 内存 Map 本身读不出来：至少还剩 'auto'
      }
    } else {
      try {
        for (const key of memory.keys()) collectSlot(found, key, prefix);
      } catch {
        // 同上
      }
      const ls = currentLs();
      if (ls) {
        // length / key(i) 都可能抛（SecurityError），逐层兜住
        let canEnumerate = false;
        try {
          canEnumerate = typeof ls.key === 'function' && Number.isFinite(Number(ls.length));
        } catch {
          canEnumerate = false;
        }
        if (canEnumerate) {
          try {
            const len = Number(ls.length) || 0;
            for (let i = 0; i < len; i += 1) {
              try {
                collectSlot(found, ls.key(i), prefix);
              } catch {
                // 单个 key(i) 抛：跳过这一格，继续收集
              }
            }
          } catch {
            // 连 length 都取不到：当作没有持久槽位
          }
        } else {
          // 存储对象不支持枚举（极简替身 / 老环境）：按预置槽位逐个探键，
          // 保证「本来就在本机里的预置档」不会因为扫不了键而消失。
          for (const slot of PRESET_MANUAL_SLOTS) {
            try {
              if (ls.getItem(prefix + slot) != null) found.set(slot, true);
            } catch {
              // 单个键读不出来：当作没有这一档
            }
          }
        }
        // 旧键（v1）只读兼容：老玩家升级前只可能用预置的几个槽位，
        // 这里补探一次，免得「继续上次」在升级后突然找不到旧档。
        for (const slot of SLOTS) {
          if (found.has(slot)) continue;
          try {
            if (ls.getItem(legacyKeyOf(slot)) != null) found.set(slot, true);
          } catch {
            // 单个键读不出来：当作没有这一档
          }
        }
      }
    }
    const slots = [...found.keys()];
    slots.sort(compareSlots);
    return slots;
  }

  /**
   * 下一个可用的手动档 id：现有纯数字槽位的最大值 +1（没有就 '1'）。
   * 删掉中间某档后不会复用它的号，避免串档。
   */
  function nextSlotId(pack, opts) {
    const slots = discoverSlots(pack, opts);
    const existing = new Map();
    let max = 0;
    for (const slot of slots) {
      existing.set(slot, true);
      if (!isNumericSlot(slot)) continue;
      const n = Number(slot);
      if (n > max) max = n;
    }
    let next = max + 1;
    while (existing.has(String(next))) next += 1; // 兜底：绝不撞已有键
    return String(next);
  }

  /* ---------------------------- 原始读写 ---------------------------- */

  function usePreview(opts) {
    if (opts && Object.prototype.hasOwnProperty.call(opts, 'mode')) return opts.mode === 'preview';
    return previewMode;
  }

  /**
   * 读一条：内存副本优先（刚写的比盘上的旧档新），其次持久存储。
   * 返回 { value, source }，source ∈ 'memory' | 'storage' | null。
   */
  function readRaw(keys, opts) {
    if (usePreview(opts)) {
      for (const key of keys) {
        if (previewMemory.has(key)) return { value: previewMemory.get(key), source: 'memory' };
      }
      return { value: null, source: null };
    }
    for (const key of keys) {
      if (memory.has(key)) return { value: memory.get(key), source: 'memory' };
    }
    const ls = currentLs();
    if (!ls || !probeRead(ls)) return { value: null, source: null };
    for (const key of keys) {
      try {
        const value = ls.getItem(key);
        if (value != null) return { value, source: 'storage', key };
      } catch {
        // 单键读失败：当作没有这一档，继续看下一个键；不升级成“整机不可用”
      }
    }
    return { value: null, source: null };
  }

  /**
   * 写一条。
   * 返回 { persisted, storedInMemory, error, reason, code }：
   *   persisted=true               → 真写进了本机
   *   persisted=false + memory=true → 仅本页保存（保留内存副本）
   *   ok=false（由调用方合成）      → 没有保存
   */
  function writeRaw(keys, value) {
    const [primary] = keys;
    if (previewMode) {
      previewMemory.set(primary, value);
      return { persisted: false, storedInMemory: true, error: REASON_PREVIEW, code: 'preview' };
    }
    const ls = currentLs();
    if (!ls || !probeWrite(ls)) {
      const code = caps.writeReason || 'unavailable';
      // 读都读不出来时仍保留内存副本：至少这一局能继续玩。
      memory.set(primary, value);
      return {
        persisted: false,
        storedInMemory: true,
        error: code === 'quota' ? REASON_QUOTA : caps.readOk === false ? REASON_UNAVAILABLE : REASON_READONLY,
        code,
      };
    }
    try {
      ls.setItem(primary, value);
      // 回读校验：某些环境 setItem 静默失败（无异常但没写进去）。
      const back = ls.getItem(primary);
      if (back !== value) throw new Error('readback mismatch');
      // 真写进去了：同槽的旧内存副本不再需要参与读取。
      for (const key of keys) memory.delete(key);
      return { persisted: true, storedInMemory: false, error: null, code: 'ok' };
    } catch (err) {
      const quota = quotaLike(err);
      if (!quota) {
        // 非配额失败（只读 / 回读不一致）：记下“写不了”，但读能力不动。
        caps.writeOk = false;
        caps.writeReason = 'readonly';
        caps.lastError = err;
      }
      memory.set(primary, value);
      return {
        persisted: false,
        storedInMemory: true,
        error: quota ? REASON_QUOTA : REASON_WRITE_FAIL,
        code: quota ? 'quota' : 'write-failed',
      };
    }
  }

  function removeRaw(keys) {
    if (previewMode) {
      for (const key of keys) previewMemory.delete(key);
      return { removed: true, persisted: false, error: null };
    }
    let persisted = false;
    let error = null;
    const ls = currentLs();
    if (ls && probeRead(ls)) {
      for (const key of keys) {
        try {
          ls.removeItem(key);
          persisted = true;
        } catch (err) {
          error = (err && err.message) || '删除失败';
        }
      }
    }
    for (const key of keys) memory.delete(key);
    return { removed: true, persisted, error };
  }

  /* ---------------------------- 信封 ---------------------------- */

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  /**
   * 存档信封。formatVersion 管结构，packId/packVersion 管内容包，两者互不代表。
   */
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

  /**
   * 写一档。返回：
   * { ok, persisted, storedInMemory, error, code, data, slot, preview }
   * UI 必须按 persisted / storedInMemory 区分「仅本页保存」与「没有保存」。
   */
  function write(pack, slot, state, summary) {
    let data = null;
    try {
      data = makeSave(pack, state, summary);
    } catch (err) {
      // 连信封都造不出来（状态里有循环引用之类）：没有保存，也没有内存副本。
      return {
        ok: false,
        persisted: false,
        storedInMemory: false,
        error: `${REASON_NO_MEMORY}（${(err && err.message) || err}）`,
        code: 'serialize-failed',
        data: null,
        slot: String(slot),
        preview: previewMode,
      };
    }
    let json;
    try {
      json = JSON.stringify(data);
    } catch (err) {
      return {
        ok: false,
        persisted: false,
        storedInMemory: false,
        error: `${REASON_NO_MEMORY}（${(err && err.message) || err}）`,
        code: 'serialize-failed',
        data: null,
        slot: String(slot),
        preview: previewMode,
      };
    }
    const result = writeRaw(keysFor(pack, slot), json);
    return {
      ok: true,
      persisted: !!result.persisted,
      storedInMemory: !!result.storedInMemory,
      error: result.error || null,
      code: result.code || (result.persisted ? 'ok' : 'memory-only'),
      data,
      slot: String(slot),
      preview: previewMode,
    };
  }

  function read(pack, slot, opts) {
    const raw = readRaw(keysFor(pack, slot), opts);
    if (raw.value == null) return { ok: false, error: '空档位', empty: true, status: 'empty', data: null, source: null };
    let parsed;
    try {
      parsed = JSON.parse(raw.value);
    } catch {
      return { ok: false, error: '存档损坏，无法解析 JSON', empty: false, status: 'corrupt', data: null, source: raw.source };
    }
    // 迁移在副本上做：失败时手上这份原数据（以及盘上的）都不动。
    let copy;
    try {
      copy = JSON.parse(JSON.stringify(parsed));
    } catch {
      return { ok: false, error: '存档内容损坏，无法复制校验', empty: false, status: 'corrupt', data: null, source: raw.source };
    }
    const err = SG.validateSave(pack, copy);
    if (err) return { ok: false, error: err, empty: false, status: statusOfError(err, false), data: null, source: raw.source };
    return {
      ok: true,
      error: null,
      empty: false,
      status: 'ok',
      data: copy,
      source: raw.source,
      // 读到的可能是内存里的降级副本：界面要如实说“这份没写进本机”。
      volatile: raw.source === 'memory',
      migrated: copy.__migrated || null,
    };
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
      stage: d && d.state && d.state.world && d.state.world.progress ? d.state.world.progress.stage || '' : '',
      packVersion: d ? d.packVersion : null,
      steps: d && d.state ? d.state.steps : null,
    };
  }

  /**
   * 存档列表：真实存在的槽位（discoverSlots）+ 预置的 1..4 空位。
   * 既保证「一开始就有四个空位」，又让另存出来的新档（'5'、'7' …）都能列出来。
   */
  function listMetas(pack, opts) {
    const slots = discoverSlots(pack, opts);
    const seen = new Map();
    for (const slot of slots) seen.set(slot, true);
    for (const slot of PRESET_MANUAL_SLOTS) {
      if (!seen.has(slot)) {
        seen.set(slot, true);
        slots.push(slot);
      }
    }
    slots.sort(compareSlots);
    return slots.map((slot) => ({ slot, ...meta(pack, slot, opts) }));
  }

  function latest(pack, opts) {
    let best = null;
    for (const slot of discoverSlots(pack, opts)) {
      const m = meta(pack, slot, opts);
      if (m.error) continue;
      const t = Date.parse(m.savedAt || '') || 0;
      if (!best || t > best.t) best = { slot, t, ...m };
    }
    return best;
  }

  function remove(pack, slot) {
    // 兼容旧调用 remove(slot)：没有 pack 时按旧键删，同时清内存副本。
    const p = pack && pack.id ? pack : null;
    return removeRaw(p ? keysFor(p, slot) : [legacyKeyOf(slot)]);
  }

  function clearAll(pack) {
    // 手动档不限个数：要把另存出来的新槽位一起清掉，不能只清预置的 1..4。
    // 仍然保留 SLOTS 兜底，旧键（v1）里的预置槽位照旧能清掉。
    const slots = discoverSlots(pack || null);
    const seen = new Map();
    for (const slot of slots) seen.set(slot, true);
    for (const slot of SLOTS) {
      if (!seen.has(slot)) {
        seen.set(slot, true);
        slots.push(slot);
      }
    }
    for (const slot of slots) remove(pack || null, slot);
  }

  function exportText(pack, state) {
    return JSON.stringify(makeSave(pack, state, ''), null, 2);
  }

  function importText(pack, text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { error: '不是有效的存档文件（JSON 解析失败）', status: 'corrupt', data: null };
    }
    let copy;
    try {
      copy = JSON.parse(JSON.stringify(parsed));
    } catch {
      return { error: '不是有效的存档文件（内容无法复制）', status: 'corrupt', data: null };
    }
    const err = SG.validateSave(pack, copy);
    if (err) return { error: err, status: statusOfError(err, false), data: null };
    return { error: null, status: 'ok', data: copy };
  }

  /** 预览态开关：开启后所有读写都走独立内存 Map，正式槽位不可能被触碰。 */
  function setPreviewMode(on) {
    previewMode = !!on;
    return previewMode;
  }

  SG.SaveStore = {
    SLOTS,
    FORMAT_VERSION,
    KEY_PREFIX,
    LEGACY_PREFIX,
    setPreviewMode,
    resetProbe,
    write,
    read,
    meta,
    listMetas,
    latest,
    /** 当前内容包真实存在的槽位（'auto' 第一，其余数字升序）。手动档不限个数。 */
    slotsFor: discoverSlots,
    /** 下一个可用的手动档 id（现有数字最大号 +1，不复用被删的号）。 */
    nextSlotId,
    remove,
    clearAll,
    exportText,
    importText,
    /** 本机存储能力快照（读写分开报告）。 */
    capabilities() {
      if (previewMode) return { available: false, readable: false, writable: false, preview: true, readReason: '', writeReason: '' };
      const ls = currentLs();
      const readable = !!ls && probeRead(ls);
      const writable = !!ls && probeWrite(ls);
      return {
        available: readable && writable,
        readable,
        writable,
        preview: false,
        readReason: caps.readReason,
        writeReason: caps.writeReason,
      };
    },
    get available() {
      const c = this.capabilities();
      return !!(c.readable && c.writable);
    },
    get readable() {
      return this.capabilities().readable;
    },
    get writable() {
      return this.capabilities().writable;
    },
    get usedMemory() {
      return previewMode || memory.size > 0;
    },
    get memoryKeys() {
      return [...memory.keys()];
    },
    get isPreview() {
      return previewMode;
    },
    get previewMode() {
      return previewMode;
    },
    // 兼容旧引用
    keyOf,
    /** 当前内容包在指定槽位的键（按 packId 隔离；旧键见 LEGACY_PREFIX）。 */
    keyFor(pack, slot) {
      return `${packPrefix(pack)}${slot}`;
    },
    legacyKeyFor: legacyKeyOf,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
