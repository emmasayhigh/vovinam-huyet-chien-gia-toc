// Audio Controller: đồng bộ theo audio.currentTime + Web Audio Analyser.
// - Nếu người dùng nạp file nhạc Ending (hoặc đặt public/audio/ending.mp3) → dùng <audio>.currentTime làm đồng hồ.
// - Nếu chưa có file → nhạc nền tổng hợp (đàn tranh · nhị hồ · sáo trúc) chạy bằng AudioContext.currentTime (cũng deterministic).
import { Levels, hash, clamp, sseg } from './util';

export const DURATION = 243;

interface Note { t: number; d: number; f: number; inst: 'guz' | 'erhu' | 'flute' | 'drone' | 'bell' | 'rumble'; v: number }

const SC = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5];
const ROOTS = [0, 1, 2, 3]; // Dm – F – G – A (chuyển điệu ngũ cung)

function dyn(t: number) {
  if (t < 18) return 0.55 + t / 18 * 0.15;
  if (t < 44) return 0.75;
  if (t < 73) return 0.85;
  if (t < 105) return 1.0;
  if (t < 120) return 0.7;
  if (t < 148) return 0.88;
  if (t < 180) return 1.12;
  if (t < 212) return 0.85;
  return 0.8 * (1 - sseg(t, 232, 243));
}

function buildScore(): Note[] {
  const N: Note[] = [];
  const bar = 4;
  for (let b = 0; b * bar < DURATION; b++) {
    const t0 = b * bar;
    const root = ROOTS[b % 4];
    const dn = dyn(t0);
    // đàn tranh: arpeggio tám nốt
    const sparse = t0 < 18 || (t0 >= 34 && t0 < 44) || (t0 >= 105 && t0 < 120) || t0 >= 212;
    const dense = (t0 >= 73 && t0 < 105) || (t0 >= 148 && t0 < 180);
    const step = dense ? 0.5 : sparse ? 1.0 : 0.75;
    const pat = [0, 2, 4, 5, 4, 2, 3, 1];
    for (let i = 0, tt = 0; tt < bar - 0.01; i++, tt += step) {
      if (sparse && hash(b * 7 + i) < 0.25) continue;
      const idx = clamp(root + 2 + pat[i % pat.length] + (hash(b + i) > 0.8 ? 1 : 0), 0, SC.length - 1);
      N.push({ t: t0 + tt, d: 1.8, f: SC[Math.round(idx)], inst: 'guz', v: (0.16 + 0.08 * hash(b * 3 + i)) * dn });
    }
    N.push({ t: t0, d: 2.2, f: SC[root] * 0.5 * 2, inst: 'guz', v: 0.2 * dn });
    // nhị hồ: câu giai điệu dài
    const erhuOn = t0 >= 8 && t0 < 232 && !(t0 >= 105 && t0 < 120 && b % 2);
    if (erhuOn) {
      const hi = (t0 >= 73 && t0 < 105) || (t0 >= 148 && t0 < 180) ? 3 : 0;
      const a = clamp(Math.round(5 + root + hi + hash(b * 5) * 3), 0, SC.length - 1);
      const c = clamp(a + (hash(b * 9) > 0.5 ? 1 : -1) * (1 + Math.floor(hash(b * 13) * 2)), 0, SC.length - 1);
      N.push({ t: t0 + 0.05, d: 2.4, f: SC[a], inst: 'erhu', v: 0.2 * dn });
      N.push({ t: t0 + 2.5, d: 1.4, f: SC[c], inst: 'erhu', v: 0.17 * dn });
    }
    // sáo trúc
    const fluteOn = (t0 >= 105 && t0 < 120) || (t0 >= 180 && t0 < 212) || (t0 >= 73 && t0 < 105 && b % 2) || t0 >= 220;
    if (fluteOn && b % 2 === 0) {
      const a = clamp(9 + root + Math.floor(hash(b * 17) * 3), 0, SC.length - 1);
      N.push({ t: t0 + 0.4, d: 3.2, f: SC[a], inst: 'flute', v: 0.13 * dn });
    }
    if (b % 8 === 0) N.push({ t: t0, d: 14, f: 73.4, inst: 'drone', v: 0.22 * dn });
  }
  N.push({ t: 19.0, d: 6, f: 196, inst: 'bell', v: 0.4 }, { t: 23.4, d: 6, f: 185, inst: 'bell', v: 0.34 });
  N.push({ t: 194.9, d: 4, f: 55, inst: 'rumble', v: 0.5 });
  N.push({ t: 215.0, d: 8, f: 174, inst: 'bell', v: 0.28 });
  return N.sort((a, b) => a.t - b.t);
}

export class AudioController {
  el: HTMLAudioElement;
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  master: GainNode | null = null;
  bus: GainNode | null = null;
  data = new Uint8Array(512);
  mode: 'synth' | 'file' = 'synth';
  playing = false;
  base = 0;
  startCtx = 0;
  lastSched = 0;
  score = buildScore();
  timer: any = null;
  lv: Levels = { low: 0, mid: 0, high: 0, rms: 0 };
  noise: AudioBuffer | null = null;
  mediaSrc: MediaElementAudioSourceNode | null = null;
  volume = 0.8;
  fileName = '';
  tailT0 = 0;
  perfBase = 0;
  perfStart = 0;

  constructor() {
    this.el = new Audio();
    this.el.preload = 'auto';
    this.el.crossOrigin = 'anonymous';
  }

  ensureCtx() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.82;
    this.master.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = hash(i * 0.731) * 2 - 1;
    this.newBus();
  }

  newBus() {
    if (!this.ctx || !this.master) return;
    if (this.bus) { const old = this.bus; old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); setTimeout(() => old.disconnect(), 400); }
    this.bus = this.ctx.createGain();
    this.bus.connect(this.master);
  }

  /** thử nạp public/audio/ending.mp3 (nếu người làm game đã đặt vào) */
  async tryDefault(): Promise<boolean> {
    for (const name of ['audio/ending.mp3', 'audio/ending.ogg', 'audio/ending.wav', 'ending.mp3']) {
      try {
        const r = await fetch(name, { method: 'HEAD' });
        const ct = r.headers.get('content-type') || '';
        if (r.ok && /audio|ogg|mpeg|octet/.test(ct) && !/html/.test(ct)) { this.useFile(name, name); return true; }
      } catch { /* bỏ qua */ }
    }
    return false;
  }

  useFile(url: string, name: string) {
    this.ensureCtx();
    this.pause();
    this.el.src = url;
    this.fileName = name;
    this.mode = 'file';
    if (!this.mediaSrc && this.ctx && this.master) {
      this.mediaSrc = this.ctx.createMediaElementSource(this.el);
      this.mediaSrc.connect(this.master);
    }
    this.el.load();
    this.seek(0);
  }

  useSynth() {
    this.pause();
    this.mode = 'synth';
    this.fileName = '';
    this.seek(0);
  }

  get time(): number {
    if (this.mode === 'file') {
      if (this.el.ended || (this.el.duration && this.el.currentTime >= this.el.duration - 0.05 && this.el.duration < DURATION - 1)) {
        // nhạc ngắn hơn timeline → tiếp tục bằng đồng hồ hệ thống
        if (this.playing) return Math.min(DURATION, (this.el.duration || 0) + (performance.now() - this.tailT0) / 1000);
        return this.el.duration || 0;
      }
      return this.el.currentTime;
    }
    if (!this.ctx) return this.base;
    if (!this.playing) return this.base;
    return Math.min(DURATION, this.base + (this.ctx.currentTime - this.startCtx));
  }

  async play() {
    this.ensureCtx();
    if (this.ctx!.state !== 'running') await this.ctx!.resume();
    if (this.time >= DURATION - 0.1) this.seek(0);
    this.playing = true;
    if (this.mode === 'file') {
      this.tailT0 = performance.now();
      try { await this.el.play(); } catch { /* chặn autoplay */ }
    } else {
      this.base = this.base; this.startCtx = this.ctx!.currentTime; this.lastSched = this.base - 0.01;
      this.newBus();
      this.timer = setInterval(() => this.schedule(), 90);
      this.schedule();
    }
  }

  pause() {
    if (this.mode === 'synth' && this.playing) this.base = this.time;
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.mode === 'file') this.el.pause();
    if (this.bus && this.ctx) this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  seek(t: number) {
    t = clamp(t, 0, DURATION);
    if (this.mode === 'file') { try { this.el.currentTime = Math.min(t, this.el.duration || t); } catch { /* */ } this.tailT0 = performance.now(); }
    this.base = t;
    if (this.ctx) this.startCtx = this.ctx.currentTime;
    this.lastSched = t - 0.01;
    if (this.mode === 'synth' && this.playing) this.newBus();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  private schedule() {
    if (!this.ctx || !this.playing || this.mode !== 'synth' || !this.bus) return;
    const now = this.time;
    const horizon = now + 0.6;
    for (const n of this.score) {
      if (n.t <= this.lastSched) continue;
      if (n.t > horizon) break;
      const when = this.startCtx + (n.t - this.base);
      if (when < this.ctx.currentTime - 0.05) continue;
      this.voice(n, Math.max(when, this.ctx.currentTime));
    }
    this.lastSched = horizon;
  }

  private voice(n: Note, when: number) {
    const c = this.ctx!, out = this.bus!;
    const g = c.createGain();
    g.connect(out);
    const end = when + n.d;
    if (n.inst === 'guz') {
      const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter();
      o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = n.f; o2.frequency.value = n.f * 2.003;
      f.type = 'lowpass'; f.frequency.setValueAtTime(4200, when); f.frequency.exponentialRampToValueAtTime(900, when + 1.2);
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(n.v, when + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, end);
      const g2 = c.createGain(); g2.gain.value = 0.35;
      o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g);
      o.start(when); o2.start(when); o.stop(end + 0.05); o2.stop(end + 0.05);
    } else if (n.inst === 'erhu') {
      const o = c.createOscillator(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(n.f * 0.96, when); o.frequency.exponentialRampToValueAtTime(n.f, when + 0.14);
      lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, when); lg.gain.linearRampToValueAtTime(n.f * 0.011, when + n.d * 0.5);
      lfo.connect(lg); lg.connect(o.frequency);
      f.type = 'lowpass'; f.frequency.value = 1900; f.Q.value = 1.2;
      f2.type = 'peaking'; f2.frequency.value = 1100; f2.gain.value = 6;
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(n.v, when + 0.18); g.gain.setValueAtTime(n.v * 0.9, end - 0.35); g.gain.linearRampToValueAtTime(0.0001, end);
      o.connect(f); f.connect(f2); f2.connect(g);
      o.start(when); lfo.start(when); o.stop(end + 0.05); lfo.stop(end + 0.05);
    } else if (n.inst === 'flute') {
      const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o.frequency.value = n.f;
      lfo.frequency.value = 4.6; lg.gain.value = n.f * 0.008; lfo.connect(lg); lg.connect(o.frequency);
      const ns = c.createBufferSource(); ns.buffer = this.noise; ns.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = n.f * 2; bp.Q.value = 3;
      const ng = c.createGain(); ng.gain.value = 0.25;
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(n.v, when + 0.35); g.gain.setValueAtTime(n.v, end - 0.6); g.gain.linearRampToValueAtTime(0.0001, end);
      o.connect(g); ns.connect(bp); bp.connect(ng); ng.connect(g);
      o.start(when); lfo.start(when); ns.start(when); o.stop(end + 0.05); lfo.stop(end + 0.05); ns.stop(end + 0.05);
    } else if (n.inst === 'drone') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = n.f;
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(n.v * 0.3, when + 2); g.gain.linearRampToValueAtTime(0.0001, end);
      o.connect(g); o.start(when); o.stop(end + 0.05);
    } else if (n.inst === 'bell') {
      for (const [m, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.9, 0.1]]) {
        const o = c.createOscillator(), gg = c.createGain(); o.type = 'sine'; o.frequency.value = n.f * m;
        gg.gain.setValueAtTime(0.0001, when); gg.gain.linearRampToValueAtTime(n.v * a, when + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, end);
        o.connect(gg); gg.connect(g); o.start(when); o.stop(end + 0.05);
      }
      g.gain.value = 1;
    } else {
      const o = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(n.f, when); o.frequency.exponentialRampToValueAtTime(n.f * 0.6, end);
      f.type = 'lowpass'; f.frequency.value = 220;
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(n.v, when + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(f); f.connect(g); o.start(when); o.stop(end + 0.05);
    }
  }

  /** mức năng lượng (bass / nhị hồ-đàn tranh / sáo trúc) đã làm mượt */
  levels(): Levels {
    let low = 0, mid = 0, high = 0, rms = 0;
    if (this.analyser && this.playing) {
      this.analyser.getByteFrequencyData(this.data as any);
      const avg = (a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += this.data[i]; return s / (b - a) / 255; };
      low = avg(1, 7); mid = avg(7, 60); high = avg(60, 160);
      rms = (low + mid + high) / 3;
    }
    const k = (cur: number, nxt: number) => (nxt > cur ? cur + (nxt - cur) * 0.35 : cur + (nxt - cur) * 0.06);
    this.lv = { low: k(this.lv.low, clamp(low * 1.8)), mid: k(this.lv.mid, clamp(mid * 2.6)), high: k(this.lv.high, clamp(high * 4)), rms: k(this.lv.rms, clamp(rms * 2.6)) };
    return this.lv;
  }
}
