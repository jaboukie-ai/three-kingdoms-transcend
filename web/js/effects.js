/* ==========================================================================
 * 效果解析与执行：解析文本中的 【音效】【画面】【场景转场】【动作提示】 标记
 * 并执行对应的实际音效、视觉特效、场景切换
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});

  // 效果标记正则
  const MARKER_RE = /【\s*(音效|画面|场景转场|动作提示)\s*[:：]\s*([^】]+)】/g;

  // 非演出的制作指令（如【剧情判定：…】【道具触发：…】）：只剥离标签，内容留作正文
  const DIRECTIVE_RE =
    /【\s*(?:剧情判定|道具触发|状态变化|获得|失去|战斗判定|提示)\s*[:：]\s*([^】]*)】/g;

  // 旧写法：作者把内心活动直接写成 “（心里）……”。玩家看到这种制作标记会出戏，
  // 于是在解析时剥掉前缀，只留下文字本身，由 UI 按“内心独白”样式呈现。
  // 新内容请改用节点的 voice: "thought" 字段（见 docs/内容格式v0.1.md §5.1）。
  const THOUGHT_TAG_RE = /^\s*[（(]\s*(?:心里|内心|心中|心想|暗想|暗道|OS|os)\s*[)）]\s*/;

  /** 文本里是否带旧的内心独白前缀；带则顺手剥掉。返回 { text, thought }。 */
  function stripThoughtTags(text) {
    const lines = String(text == null ? '' : text).split('\n');
    let thought = false;
    const kept = lines.map((line) => {
      if (!THOUGHT_TAG_RE.test(line)) return line;
      thought = true;
      return line.replace(THOUGHT_TAG_RE, '');
    });
    return { text: kept.join('\n'), thought };
  }

  // 音效映射表：文本关键词 -> AudioEngine 方法
  // 词表属于题材内容，来自内容包 presentation.sounds；这里只是没有内容包时的兜底。
  const DEFAULT_SOUND_MAP = {
    // 环境/氛围
    '耳鸣': 'tinnitus',
    '意识苏醒': 'awakening',
    '马蹄声': 'horseHooves',
    '急促马蹄': 'horseHoovesFast',
    '烈马嘶鸣': 'horseNeigh',
    '马蹄重击': 'horseImpact',
    '人群惊呼': 'crowdGasp',
    '人马摔倒': 'fallImpact',
    '盔甲磕碰': 'armorClank',
    '泥土飞溅': 'mudSplash',
    '死寂': 'silence',
    '医馆': 'clinicAmbience',
    '街市': 'marketAmbience',
    '夜晚': 'nightAmbience',
    '风声': 'wind',
    '雨声': 'rain',
    '火把': 'torch',
    '敲门': 'knock',
    '推门': 'doorOpen',
    '关门': 'doorClose',
    '翻纸': 'paper',
    '印章': 'stamp',
    '落子': 'click',
    '选项': 'choice',
    // 通用
    '默认': 'click',
  };

  // 视觉特效映射表
  const DEFAULT_VISUAL_MAP = {
    '纯黑缓慢淡入白光': { type: 'fadeIn', from: 'black', to: 'white', duration: 1500 },
    '场景现世': { type: 'fadeIn', from: 'black', duration: 1000 },
    '淡出': { type: 'fadeOut', duration: 800 },
    '淡入': { type: 'fadeIn', duration: 800 },
    '震动': { type: 'shake', intensity: 10, duration: 500 },
    '剧烈震动': { type: 'shake', intensity: 20, duration: 800 },
    '闪白': { type: 'flash', color: 'white', duration: 200 },
    '闪红': { type: 'flash', color: 'red', duration: 300 },
    '闪黑': { type: 'flash', color: 'black', duration: 200 },
    '模糊': { type: 'blur', amount: 5, duration: 1000 },
    '聚焦': { type: 'focus', duration: 500 },
  };

  // 场景转场映射
  const DEFAULT_SCENE_MAP = {
    '集坊医馆': 'clinic',
    '医馆': 'clinic',
    '乱葬岗': 'graveyard',
    '当夜': 'street_market',
    '涿县街市': 'street_market',
    '街市': 'street_market',
    '屋檐下': 'street_market',
    '次日清晨': 'county_exit',
    '涿县城门': 'county_exit',
    '城门': 'county_exit',
    '官道': 'zhuo_road',
    '涿县城外官道': 'zhuo_road',
    '张飞庄前酒肆': 'tavern',
    '酒肆': 'tavern',
    '涿县客栈': 'county_inn',
    '客栈': 'county_inn',
    '涿县青楼': 'county_brothel',
    '青楼': 'county_brothel',
    '涿县民房': 'county_house',
    '民房': 'county_house',
    '涿县内城': 'county_inner',
    '内城': 'county_inner',
    '桃园': 'taoyuan',
    '赌场': 'county_casino',
    '乞所': 'county_shelter',
  };

  // 生效的词表：内容包给了就用内容包的，没给就用上面的兜底。
  let SOUND_MAP = DEFAULT_SOUND_MAP;
  let VISUAL_MAP = DEFAULT_VISUAL_MAP;
  let SCENE_MAP = DEFAULT_SCENE_MAP;

  /**
   * 注入内容包的呈现词表。题材相关的地名别名、音效/画面词都在内容里，
   * 换一个题材只要换 presentation.json，不用动代码。
   */
  function configure(pack) {
    const p = (pack && pack.presentation) || {};
    SOUND_MAP = p.sounds && Object.keys(p.sounds).length ? p.sounds : DEFAULT_SOUND_MAP;
    VISUAL_MAP = p.visuals && Object.keys(p.visuals).length ? p.visuals : DEFAULT_VISUAL_MAP;
    SCENE_MAP = p.sceneAliases && Object.keys(p.sceneAliases).length ? p.sceneAliases : DEFAULT_SCENE_MAP;
  }

  /**
   * 解析文本中的效果标记
   * @param {string} text 原始文本
   * @returns {Object} { cleanText, effects: Array<{type, params}>, thought: boolean }
   *   thought 为 true 表示正文里有旧的“（心里）”前缀，已帮你剥掉，由 UI 走独白样式
   */
  // 作者用【】包住地名/事物（【客栈】【内城】）：正文里换成中文引号，
  // 单独成行的则直接去掉方括号当小标题。选项按钮的文案也走这里。
  function normalizeText(input) {
    return String(input == null ? '' : input)
      .replace(/^【([^【】:：]{1,20})】$/gm, (whole, body) => String(body || '').trim())
      .replace(/【([^【】:：]{1,20})】/g, (whole, body) => `「${String(body || '').trim()}」`);
  }

  function parseEffects(text) {
    if (!text) return { cleanText: '', effects: [], thought: false };

    const effects = [];
    let cleanText = text;
    let match;

    // 重置正则的 lastIndex
    MARKER_RE.lastIndex = 0;

    while ((match = MARKER_RE.exec(text)) !== null) {
      const [fullMatch, category, content] = match;
      const trimmedContent = content.trim();

      // 从干净文本中移除这个标记
      cleanText = cleanText.replace(fullMatch, '');

      let effect = null;

      switch (category) {
        case '音效':
          effect = parseSoundEffect(trimmedContent);
          break;
        case '画面':
          effect = parseVisualEffect(trimmedContent);
          break;
        case '场景转场':
          effect = parseSceneTransition(trimmedContent);
          break;
        case '动作提示':
          effect = parseActionHint(trimmedContent);
          break;
      }

      if (effect) {
        effects.push(effect);
      }
    }

    // 清理多余的换行
    cleanText = cleanText.replace(/\n{3,}/g, '\n\n').trim();

    // 其余“制作指令”型标记（剧情判定 / 道具触发 / 状态变化 …）：
    // 去掉标签、把内容留作正文，既不让玩家看到制作标记，也不丢信息。
    // 例如 【剧情判定：救治时机彻底延误】 → 救治时机彻底延误
    cleanText = cleanText
      .replace(DIRECTIVE_RE, (whole, body) => String(body || '').trim())
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    cleanText = normalizeText(cleanText);

    // 旧的“（心里）”前缀在这里收尾：标记已剥掉，独白样式交给 UI 判断
    const tagged = stripThoughtTags(cleanText);
    cleanText = tagged.text.replace(/\n{3,}/g, '\n\n').trim();

    return { cleanText, effects, thought: tagged.thought };
  }

  function parseSoundEffect(content) {
    // 尝试匹配映射表
    for (const [keyword, method] of Object.entries(SOUND_MAP)) {
      if (content.includes(keyword)) {
        return { type: 'sound', method, raw: content };
      }
    }
    // 默认播放轻微点击声
    return { type: 'sound', method: 'click', raw: content };
  }

  function parseVisualEffect(content) {
    for (const [keyword, config] of Object.entries(VISUAL_MAP)) {
      if (content.includes(keyword)) {
        // 注意：config.type 表示特效种类（fadeIn/shake/...），不能让它覆盖外层的
        // type:'visual'。之前写法 spread 后 type 被覆盖，执行器按 effect.type 分发
        // 时匹配不到任何分支，所有画面特效被静默跳过。
        const { type: kind, ...rest } = config;
        return { type: 'visual', kind, ...rest, raw: content };
      }
    }
    return null;
  }

  function parseSceneTransition(content) {
    for (const [keyword, sceneId] of Object.entries(SCENE_MAP)) {
      if (content.includes(keyword)) {
        return { type: 'scene', sceneId, raw: content };
      }
    }
    // 没匹配到就交给节点自身的 location 字段处理，避免猜出无效场景 id 误切场景
    return null;
  }

  function parseActionHint(content) {
    // 动作提示不再显示在文本中，但可以触发特定的视觉反馈
    // 例如：角色移动、受伤、倒地等
    const actionLower = content.toLowerCase();

    if (actionLower.includes('冲') || actionLower.includes('奔') || actionLower.includes('跑')) {
      return { type: 'visual', kind: 'shake', intensity: 8, duration: 400, raw: content };
    }
    if (actionLower.includes('推开') || actionLower.includes('撞') || actionLower.includes('磕')) {
      return { type: 'visual', kind: 'shake', intensity: 15, duration: 600, raw: content };
    }
    if (actionLower.includes('倒地') || actionLower.includes('重伤') || actionLower.includes('不动')) {
      return { type: 'visual', kind: 'flash', color: 'red', duration: 300, raw: content };
    }
    if (actionLower.includes('泥土') || actionLower.includes('飞溅')) {
      return { type: 'visual', kind: 'flash', color: '#c9ae83', duration: 200, raw: content };
    }
    if (actionLower.includes('死寂') || actionLower.includes('畏缩') || actionLower.includes('无人敢')) {
      return { type: 'visual', kind: 'fadeOut', duration: 500, raw: content };
    }
    if (actionLower.includes('背起') || actionLower.includes('半拖半抱') || actionLower.includes('走')) {
      return { type: 'visual', kind: 'shake', intensity: 5, duration: 300, raw: content };
    }
    if (actionLower.includes('翻过来') || actionLower.includes('看了一眼')) {
      return { type: 'visual', kind: 'focus', duration: 400, raw: content };
    }
    if (actionLower.includes('手法干净利落') || actionLower.includes('血慢慢止住')) {
      return { type: 'visual', kind: 'flash', color: '#2f6b4f', duration: 500, raw: content };
    }
    if (actionLower.includes('撑着想坐起来') || actionLower.includes('郑重坐正')) {
      return { type: 'visual', kind: 'focus', duration: 400, raw: content };
    }
    if (actionLower.includes('磕了三个头')) {
      return { type: 'visual', kind: 'shake', intensity: 10, duration: 800, raw: content };
    }
    if (actionLower.includes('数钱') || actionLower.includes('放到你手心里')) {
      return { type: 'sound', method: 'coin', raw: content };
    }

    return { type: 'actionHint', raw: content }; // 仅记录，不执行特效
  }

  /**
   * 执行效果列表
   * @param {Array} effects 效果数组
   * @param {Object} context 执行上下文 { audio, scenes, engine, isLive }
   *   isLive：可选中止钩子。切场景 / 读档 / 回标题后返回 false，
   *   剩下的音效与画面就不再放，避免上一幕的声音盖到新场景上。
   */
  async function executeEffects(effects, context) {
    const { audio, scenes, engine } = context;
    const live = () => (typeof context.isLive === 'function' ? context.isLive() : true);

    for (const effect of effects) {
      if (!live()) return;
      try {
        switch (effect.type) {
          case 'sound':
            if (audio && typeof audio[effect.method] === 'function') {
              audio[effect.method]();
            } else if (audio && typeof audio.click === 'function') {
              audio.click(); // 回退
            }
            break;

          case 'visual':
            await executeVisualEffect(effect, scenes);
            break;

          case 'scene':
            if (scenes && effect.sceneId && typeof scenes.show === 'function') {
              scenes.show(effect.sceneId);
              // 等待场景转场完成
              await sleep(700);
            }
            break;

          case 'actionHint':
            // 动作提示不执行特效，仅作记录
            console.debug('[Action]', effect.raw);
            break;
        }
      } catch (err) {
        console.warn('[Effect] 执行失败:', effect, err);
      }
    }
  }

  /**
   * 执行单条画面特效。
   * 约定：effect.kind 是特效种类（fadeIn/fadeOut/shake/flash/blur/focus），
   * effect.duration 为毫秒，其余字段是该特效的参数。
   */
  function executeVisualEffect(effect) {
    const { kind, duration = 500, ...params } = effect;

    return new Promise((resolve) => {
      const app = document.getElementById('app');
      if (!app) {
        resolve();
        return;
      }

      switch (kind) {
        case 'fadeIn':
          {
            // 语义：先用 from 色铺满屏幕，再缓慢过渡到 to 色（“纯黑缓慢淡入白光”），
            // 最后淡出露出下面已经摆好的场景。用 Web Animations 而不是 CSS transition，
            // 避免同时改 background-color 和 opacity 时两者的 transition 互相覆盖。
            const from = params.from || 'black';
            const to = params.to || null;
            const overlay = createOverlay(from);
            overlay.style.transition = 'none';
            overlay.style.opacity = '1';
            app.appendChild(overlay);

            const canAnimate = typeof overlay.animate === 'function';
            const shifts = canAnimate && to && to !== from;
            if (shifts) {
              overlay.animate(
                [{ backgroundColor: from }, { backgroundColor: to }],
                { duration, easing: 'ease-in', fill: 'forwards' }
              );
            }

            setTimeout(() => {
              if (canAnimate) {
                overlay.animate(
                  [{ opacity: 1 }, { opacity: 0 }],
                  { duration: 420, easing: 'ease-in', fill: 'forwards' }
                );
                setTimeout(() => {
                  overlay.remove();
                  resolve();
                }, 430);
              } else {
                overlay.style.transition = 'opacity 420ms ease-in';
                void overlay.offsetWidth;
                overlay.style.opacity = '0';
                setTimeout(() => {
                  overlay.remove();
                  resolve();
                }, 440);
              }
            }, shifts ? duration + 120 : duration);
          }
          break;

        case 'fadeOut':
          {
            // 场景压暗再恢复（昏过去 / 死寂）
            const color = params.color || 'black';
            const overlay = createOverlay(color);
            overlay.style.transition = 'none';
            overlay.style.opacity = '0';
            app.appendChild(overlay);

            const rise = Math.max(160, Math.round(duration * 0.45));
            const upEnd = Math.min(0.6, Math.max(0.15, rise / Math.max(1, duration)));

            if (typeof overlay.animate === 'function') {
              overlay.animate(
                [
                  { opacity: 0, offset: 0 },
                  { opacity: 1, offset: upEnd },
                  { opacity: 1, offset: 0.82 },
                  { opacity: 0, offset: 1 },
                ],
                { duration, easing: 'ease-in-out', fill: 'forwards' }
              );
              setTimeout(() => {
                overlay.remove();
                resolve();
              }, duration + 40);
            } else {
              overlay.style.transition = `opacity ${rise}ms ease-in`;
              void overlay.offsetWidth;
              overlay.style.opacity = '1';
              setTimeout(() => {
                overlay.style.opacity = '0';
                setTimeout(() => {
                  overlay.remove();
                  resolve();
                }, rise + 40);
              }, Math.max(rise, duration - rise));
            }
          }
          break;

        case 'shake':
          {
            const intensity = params.intensity || 10;
            app.classList.add('shake');
            app.style.setProperty('--shake-intensity', `${intensity}px`);
            setTimeout(() => {
              app.classList.remove('shake');
              resolve();
            }, duration);
          }
          break;

        case 'flash':
          {
            const color = params.color || 'white';
            const overlay = document.createElement('div');
            overlay.className = 'flash-overlay';
            overlay.style.background = color;
            app.appendChild(overlay);
            requestAnimationFrame(() => overlay.classList.add('show'));
            setTimeout(() => {
              overlay.classList.remove('show');
              setTimeout(() => overlay.remove(), 200);
              resolve();
            }, duration);
          }
          break;

        case 'blur':
          {
            const amount = params.amount || 5;
            const sceneRoot = document.getElementById('scene-root');
            if (sceneRoot) {
              sceneRoot.style.filter = `blur(${amount}px)`;
              setTimeout(() => {
                sceneRoot.style.filter = '';
                resolve();
              }, duration);
            } else {
              resolve();
            }
          }
          break;

        case 'focus':
          {
            const sceneRoot = document.getElementById('scene-root');
            if (sceneRoot) {
              sceneRoot.style.filter = 'blur(0)';
              resolve();
            } else {
              resolve();
            }
          }
          break;

        default:
          resolve();
      }
    });
  }

  function createOverlay(color) {
    const overlay = document.createElement('div');
    overlay.className = 'effect-overlay';
    if (color === 'black') {
      overlay.style.background = '#000';
    } else if (color === 'white') {
      overlay.style.background = '#fff';
    } else {
      overlay.style.background = color;
    }
    return overlay;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // 扩展 AudioEngine 的音效方法
  function extendAudioEngine(AudioEngine) {
    const proto = AudioEngine.prototype;

    // 耳鸣/意识苏醒 - 高频衰减音
    proto.tinnitus = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(8000, t0);
      osc.frequency.exponentialRampToValueAtTime(2000, t0 + 2);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(8000, t0);
      filter.frequency.exponentialRampToValueAtTime(500, t0 + 2);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(0.08, t0 + 0.1);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 2);
      osc.connect(filter).connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 2.1);
    };

    proto.awakening = function () {
      if (!this.enabled || !this.ctx) return;
      this.tinnitus();
      setTimeout(() => this.paper(), 500);
      setTimeout(() => this.tone(440, 0.5, 'sine', 0.05), 1000);
    };

    // 马蹄声
    proto.horseHooves = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      const play = (delay, freq, gain) => {
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0 + delay);
        amp.gain.setValueAtTime(0.0001, t0 + delay);
        amp.gain.exponentialRampToValueAtTime(gain, t0 + delay + 0.01);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.1);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.12);
      };
      // 节奏：咚...咚...咚咚咚
      play(0, 180, 0.1);
      play(0.4, 160, 0.08);
      play(0.8, 150, 0.07);
      play(1.0, 170, 0.09);
      play(1.15, 180, 0.1);
      play(1.3, 190, 0.1);
    };

    proto.horseHoovesFast = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        const delay = i * 0.12;
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160 + i * 5, t0 + delay);
        amp.gain.setValueAtTime(0.0001, t0 + delay);
        amp.gain.exponentialRampToValueAtTime(0.08, t0 + delay + 0.005);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.08);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.09);
      }
    };

    // 烈马嘶鸣
    proto.horseNeigh = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, t0);
      osc.frequency.exponentialRampToValueAtTime(1200, t0 + 0.3);
      osc.frequency.exponentialRampToValueAtTime(400, t0 + 0.8);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, t0);
      filter.Q.value = 3;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(0.12, t0 + 0.05);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 1);
      osc.connect(filter).connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.1);
    };

    // 马蹄重击地面
    proto.horseImpact = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      // 低频重击
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(60, t0);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(0.15, t0 + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.35);
      // 配合噪声
      if (this.noise) {
        const src = this.ctx.createBufferSource();
        const filter = this.ctx.createBiquadFilter();
        const amp2 = this.ctx.createGain();
        src.buffer = this.noise;
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        amp2.gain.setValueAtTime(0.08, t0);
        amp2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        src.connect(filter).connect(amp2).connect(this.ctx.destination);
        src.start(t0);
      }
    };

    // 人群惊呼
    proto.crowdGasp = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 5; i++) {
        const delay = i * 0.08;
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600 + Math.random() * 400, t0 + delay);
        amp.gain.setValueAtTime(0.0001, t0 + delay);
        amp.gain.exponentialRampToValueAtTime(0.04, t0 + delay + 0.02);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.4);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + delay);
        osc.stop(t0 + delay + 0.45);
      }
    };

    // 摔倒/撞击
    proto.fallImpact = function () {
      if (!this.enabled || !this.ctx) return;
      this.horseImpact(); // 复用重击
      setTimeout(() => this.tone(200, 0.2, 'triangle', 0.06), 100);
    };

    // 盔甲磕碰
    proto.armorClank = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800 + i * 200, t0 + i * 0.05);
        amp.gain.setValueAtTime(0.0001, t0 + i * 0.05);
        amp.gain.exponentialRampToValueAtTime(0.06, t0 + i * 0.05 + 0.01);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.05 + 0.15);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + i * 0.05);
        osc.stop(t0 + i * 0.05 + 0.18);
      }
    };

    // 泥土飞溅
    proto.mudSplash = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      if (this.noise) {
        const src = this.ctx.createBufferSource();
        const filter = this.ctx.createBiquadFilter();
        const amp = this.ctx.createGain();
        src.buffer = this.noise;
        filter.type = 'bandpass';
        filter.frequency.value = 800;
        filter.Q.value = 1.5;
        amp.gain.setValueAtTime(0.05, t0);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
        src.connect(filter).connect(amp).connect(this.ctx.destination);
        src.start(t0);
      }
      this.tone(300, 0.1, 'triangle', 0.04);
    };

    // 死寂 - 停止所有声音，播放极轻的环境音
    proto.silence = function () {
      if (!this.enabled || !this.ctx) return;
      // 这里可以添加一个极轻的"耳鸣"持续音表示死寂
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(100, t0);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(0.005, t0 + 1);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 3);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 3.1);
    };

    // 医馆环境音
    proto.clinicAmbience = function () {
      if (!this.enabled || !this.ctx) return;
      this.paper();
      setTimeout(() => this.tone(300, 0.5, 'sine', 0.02), 300);
    };

    // 街市环境音
    proto.marketAmbience = function () {
      if (!this.enabled || !this.ctx) return;
      this.click();
      setTimeout(() => this.tone(250, 0.3, 'triangle', 0.03), 200);
      setTimeout(() => this.tone(400, 0.2, 'sine', 0.02), 500);
    };

    // 夜晚环境音
    proto.nightAmbience = function () {
      if (!this.enabled || !this.ctx) return;
      this.tone(120, 1, 'sine', 0.01);
      setTimeout(() => this.tone(180, 0.8, 'triangle', 0.008), 1000);
    };

    // 风声
    proto.wind = function () {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const amp = this.ctx.createGain();
      src.buffer = this.noise;
      filter.type = 'bandpass';
      filter.frequency.value = 400;
      filter.Q.value = 0.5;
      amp.gain.setValueAtTime(0.02, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 2);
      src.connect(filter).connect(amp).connect(this.ctx.destination);
      src.start(t0);
      src.stop(t0 + 2.1);
    };

    // 雨声
    proto.rain = function () {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const amp = this.ctx.createGain();
      src.buffer = this.noise;
      filter.type = 'highpass';
      filter.frequency.value = 2000;
      amp.gain.setValueAtTime(0.03, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 3);
      src.connect(filter).connect(amp).connect(this.ctx.destination);
      src.start(t0);
      src.stop(t0 + 3.1);
    };

    // 火把声
    proto.torch = function () {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const amp = this.ctx.createGain();
      src.buffer = this.noise;
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      filter.Q.value = 2;
      amp.gain.setValueAtTime(0.04, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      src.connect(filter).connect(amp).connect(this.ctx.destination);
      src.start(t0);
      src.stop(t0 + 1.6);
    };

    // 敲门
    proto.knock = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, t0 + i * 0.3);
        amp.gain.setValueAtTime(0.0001, t0 + i * 0.3);
        amp.gain.exponentialRampToValueAtTime(0.08, t0 + i * 0.3 + 0.01);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.3 + 0.15);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + i * 0.3);
        osc.stop(t0 + i * 0.3 + 0.18);
      }
    };

    // 开门
    proto.doorOpen = function () {
      if (!this.enabled || !this.ctx) return;
      this.tone(150, 0.3, 'triangle', 0.05);
      setTimeout(() => this.tone(300, 0.2, 'sine', 0.03), 150);
    };

    // 关门
    proto.doorClose = function () {
      if (!this.enabled || !this.ctx) return;
      this.tone(100, 0.2, 'triangle', 0.06);
      setTimeout(() => this.tone(80, 0.3, 'sine', 0.04), 100);
    };

    // 硬币/钱币声
    proto.coin = function () {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200 + i * 200, t0 + i * 0.12);
        amp.gain.setValueAtTime(0.0001, t0 + i * 0.12);
        amp.gain.exponentialRampToValueAtTime(0.08, t0 + i * 0.12 + 0.005);
        amp.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.12 + 0.1);
        osc.connect(amp).connect(this.ctx.destination);
        osc.start(t0 + i * 0.12);
        osc.stop(t0 + i * 0.12 + 0.12);
      }
    };
  }

  // 导出
  SG.EffectParser = {
    configure,
    parseEffects,
    normalizeText,
    stripThoughtTags,
    executeEffects,
    extendAudioEngine,
    MARKER_RE,
    THOUGHT_TAG_RE,
    // 词表可能被内容包换掉，用 getter 保证读到的永远是最新那份
    get SOUND_MAP() {
      return SOUND_MAP;
    },
    get VISUAL_MAP() {
      return VISUAL_MAP;
    },
    get SCENE_MAP() {
      return SCENE_MAP;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);