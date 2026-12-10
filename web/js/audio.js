/* ==========================================================================
 * 音效：用 WebAudio 合成，不加载任何音频文件
 * 只有很轻的翻纸、落子、印章声，默认开启，可在「功能 → 音效」关闭。
 * ========================================================================== */
(function (root) {
  'use strict';
  const SG = (root.SG = root.SG || {});
  const KEY = 'sanguo.web.sound';

  class AudioEngine {
    constructor() {
      this.enabled = true;
      try {
        this.enabled = root.localStorage?.getItem(KEY) !== 'off';
      } catch {
        this.enabled = true;
      }
      this.ctx = null;
      this.noise = null;
      this.mutedByPolicy = false;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) {
        this.mutedByPolicy = true;
        return;
      }
      try {
        this.ctx = new Ctx();
        const len = Math.floor(this.ctx.sampleRate * 0.12);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        this.noise = buf;
      } catch {
        this.mutedByPolicy = true;
      }
    }

    tone(freq, dur, type, gain) {
      if (!this.enabled || !this.ctx) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain || 0.05, t0 + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    paper() {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = 0.8;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(0.035, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
      src.connect(filter).connect(amp).connect(this.ctx.destination);
      src.start(t0);
    }

    click() {
      this.paper();
      this.tone(720, 0.05, 'triangle', 0.028);
    }

    choice() {
      this.paper();
      this.tone(520, 0.06, 'triangle', 0.04);
      this.tone(780, 0.09, 'sine', 0.03);
    }

    stamp() {
      if (!this.enabled || !this.ctx) return;
      this.tone(180, 0.16, 'sine', 0.08);
      this.tone(420, 0.1, 'triangle', 0.03);
    }

    toggle() {
      this.enabled = !this.enabled;
      try {
        root.localStorage?.setItem(KEY, this.enabled ? 'on' : 'off');
      } catch {
        /* 忽略 */
      }
      if (this.enabled) {
        this.unlock();
        this.click();
      }
      return this.enabled;
    }
  }

  SG.AudioEngine = AudioEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
