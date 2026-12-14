import { BEAT, DURATION, hash, clamp } from './util';

/** Cú đập trống deterministic theo lưới nhịp 0.8s – dùng khi pause / render offline */
export function gridKick(t: number) {
  const ph = ((t % BEAT) + BEAT) % BEAT;
  return Math.exp(-ph * 6.5);
}

export class AudioEngine {
  audio = new Audio();
  actx?: AudioContext;
  analyser?: AnalyserNode;
  private bins?: Uint8Array<ArrayBuffer>;
  private src?: MediaElementAudioSourceNode;
  recDest?: MediaStreamAudioDestinationNode;
  bass = 0;
  kick = 0;
  private avg = 0;
  private lastT = 0;
  source: 'none' | 'file' | 'synth' = 'none';
  private objUrl?: string;

  constructor() {
    this.audio.preload = 'auto';
    this.audio.crossOrigin = 'anonymous';
  }

  /** Thử nạp public/audio/opening.mp3; nếu không có -> tổng hợp nhạc demo 3:28 */
  async load(onStatus?: (s: string) => void) {
    try {
      const res = await fetch('audio/opening.mp3', { method: 'HEAD' });
      const ct = res.headers.get('content-type') ?? '';
      if (res.ok && (ct.startsWith('audio') || ct.includes('mpeg') || ct.includes('octet'))) {
        this.audio.src = 'audio/opening.mp3';
        this.source = 'file';
        onStatus?.('Đã nạp audio/opening.mp3');
        return;
      }
    } catch { /* bỏ qua */ }
    onStatus?.('Đang tổng hợp nhạc demo (trống trận • nhị hồ • sáo)…');
    await this.useSynth();
    onStatus?.('Nhạc demo sẵn sàng');
  }

  async useSynth() {
    const blob = await synthOpening();
    this.setBlob(blob);
    this.source = 'synth';
  }

  loadFile(file: File) {
    this.setBlob(file);
    this.source = 'file';
  }

  private setBlob(b: Blob) {
    if (this.objUrl) URL.revokeObjectURL(this.objUrl);
    this.objUrl = URL.createObjectURL(b);
    this.audio.src = this.objUrl;
    this.audio.load();
  }

  /** Phải gọi trong thao tác người dùng (click Play) */
  ensureGraph() {
    if (!this.actx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.actx = new AC();
      this.analyser = this.actx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.6;
      this.bins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.src = this.actx.createMediaElementSource(this.audio);
      this.src.connect(this.analyser);
      this.analyser.connect(this.actx.destination);
      this.recDest = this.actx.createMediaStreamDestination();
      this.src.connect(this.recDest);
    }
    if (this.actx.state === 'suspended') this.actx.resume();
  }

  /** Đọc biên độ bass/drum 20–160Hz -> kick envelope */
  update(t: number, playing: boolean, deterministic: boolean) {
    const dt = clamp(Math.abs(t - this.lastT), 0, 0.1);
    this.lastT = t;
    if (deterministic || !this.analyser || !this.bins) {
      this.kick = playing || deterministic ? gridKick(t) : 0;
      this.bass = this.kick;
      return;
    }
    if (!playing) { this.kick = Math.max(0, this.kick - 0.05); this.bass *= 0.9; return; }
    this.analyser.getByteFrequencyData(this.bins);
    const hz = this.actx!.sampleRate / this.analyser.fftSize;
    const a = Math.max(1, Math.floor(20 / hz)), b = Math.ceil(160 / hz);
    let sum = 0;
    for (let i = a; i <= b; i++) sum += this.bins[i];
    const lvl = sum / ((b - a + 1) * 255);
    this.bass = this.bass * 0.5 + lvl * 0.5;
    this.avg = this.avg * 0.96 + lvl * 0.04;
    if (lvl > this.avg * 1.18 && lvl > 0.35) this.kick = 1;
    else this.kick = Math.max(0, this.kick - dt * 4.2);
  }
}

/* ===================== TỔNG HỢP NHẠC DEMO ===================== */
async function synthOpening(): Promise<Blob> {
  const sr = 22050;
  const OAC = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const off: OfflineAudioContext = new OAC(1, sr * DURATION, sr);
  const master = off.createGain();
  master.gain.value = 0.85;
  const comp = off.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(off.destination);

  const nb = off.createBuffer(1, sr, sr);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = hash(i * 0.37) * 2 - 1;

  const env = (g: GainNode, t: number, a: number, peak: number, d: number) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  const kick = (t: number, v = 1) => {
    const o = off.createOscillator(), g = off.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
    env(g, t, 0.004, v, 0.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
    const n = off.createBufferSource(), ng = off.createGain(), f = off.createBiquadFilter();
    n.buffer = nb; f.type = 'lowpass'; f.frequency.value = 900; env(ng, t, 0.002, v * 0.35, 0.08);
    n.connect(f); f.connect(ng); ng.connect(master); n.start(t); n.stop(t + 0.12);
  };
  const noise = (t: number, v: number, freq: number, d: number, type: BiquadFilterType = 'bandpass', q = 1) => {
    const n = off.createBufferSource(), g = off.createGain(), f = off.createBiquadFilter();
    n.buffer = nb; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, 0.003, v, d); n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + d + 0.1);
  };
  const gong = (t: number, v = 0.6, len = 4) => {
    [98, 147, 196.5, 247, 311].forEach((fq, i) => {
      const o = off.createOscillator(), g = off.createGain();
      o.type = 'sine'; o.frequency.value = fq * (1 + i * 0.003);
      env(g, t, 0.01, (v / (i + 1.4)), len); o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.2);
    });
    noise(t, v * 0.25, 3000, 0.6, 'highpass');
  };
  const tone = (t: number, f: number, d: number, v: number, type: OscillatorType, cut = 2400, vib = 0) => {
    const o = off.createOscillator(), g = off.createGain(), lp = off.createBiquadFilter();
    o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
    if (vib) {
      const l = off.createOscillator(), lg = off.createGain();
      l.frequency.value = 5.2; lg.gain.value = f * 0.012 * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.3);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.12, d * 0.3));
    g.gain.setValueAtTime(v, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
    o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.3);
  };
  const pluck = (t: number, f: number, v: number, d = 0.7) => {
    const o = off.createOscillator(), g = off.createGain(), o2 = off.createOscillator();
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.01;
    env(g, t, 0.004, v, d); o.connect(g); o2.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.1); o2.start(t); o2.stop(t + d + 0.1);
  };
  const hey = (t: number, v = 0.5) => {
    noise(t, v, 950, 0.32, 'bandpass', 2.2);
    const o = off.createOscillator(), g = off.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(260, t + 0.2);
    const f = off.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 2;
    env(g, t, 0.02, v * 0.5, 0.3); o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
  };

  const D = 146.83;
  const pent = [1, 1.1892, 1.3348, 1.4983, 1.7818]; // D minor pentatonic (xấp xỉ)
  const nt = (i: number, oct: number) => D * pent[((i % 5) + 5) % 5] * Math.pow(2, oct + Math.floor(i / 5));
  const beats = Math.floor(DURATION / BEAT);
  const sec = (t: number) =>
    t < 18 ? 0 : t < 34 ? 1 : t < 47 ? 2 : t < 69 ? 3 : t < 99 ? 4 : t < 112 ? 5 : t < 134 ? 6 : t < 162 ? 7 : t < 193 ? 8 : 9;

  for (let b = 0; b < beats; b++) {
    const t = b * BEAT;
    if (t >= 207) break;
    const s = sec(t);
    const bar = b % 4;
    switch (s) {
      case 0: // intro trống trận tăng dần
        if (t < 8) { if (b % 2 === 0) kick(t, 0.5 + t / 20); }
        else if (t < 17.6) { kick(t, 0.9); if (t > 12) kick(t + BEAT / 2, 0.45); noise(t, 0.12, 4000, 0.08, 'highpass'); }
        break;
      case 1: kick(t, bar === 0 ? 1 : 0.6); if (bar % 2 === 1) noise(t, 0.28, 1900, 0.16); break;
      case 2: kick(t, 0.9); noise(t + BEAT / 2, 0.14, 4000, 0.05, 'highpass'); if (bar % 2 === 1) noise(t, 0.35, 1900, 0.16); break;
      case 3: kick(t, 0.95); if (bar % 2 === 1) noise(t, 0.35, 1900, 0.16); kick(t + BEAT * 0.75, 0.3); break;
      case 4: case 8:
        kick(t, 1); kick(t + BEAT / 2, 0.55); if (bar % 2 === 1) noise(t, 0.45, 1800, 0.2); noise(t + BEAT / 4, 0.1, 5000, 0.04, 'highpass');
        if (bar === 0 && s === 8) gong(t, 0.4, 3);
        break;
      case 5: if (bar === 0) kick(t, 0.35); break;
      case 6: if (bar % 2 === 0) kick(t, 0.8); else kick(t, 0.4); break;
      case 7: kick(t, 1); if (bar % 2 === 1) noise(t, 0.5, 1700, 0.2); if (bar % 2 === 0) kick(t + BEAT / 2, 0.5); break;
      case 9: if (t < 204) kick(t, 0.9 - (t - 193) * 0.02); else if (b % 2 === 0) kick(t, 0.9); break;
    }
    // giai điệu
    const r = (n: number) => hash(b * 7.13 + n);
    if (s === 0 && b % 4 === 0 && t > 2) tone(t, nt(Math.floor(r(1) * 5), 1), 3, 0.17, 'sawtooth', 1500, 1); // nhị hồ kéo dài
    if (s === 1 || s === 3 || s === 6) {
      tone(t, nt(Math.floor(r(2) * 6), 1), BEAT * 0.9, 0.12, 'sawtooth', 1700, 0.8);
      pluck(t + BEAT / 2, nt(Math.floor(r(3) * 6), 2), 0.12);
    }
    if (s === 2) for (let k = 0; k < 4; k++) tone(t + k * 0.2, nt(Math.floor(r(k + 4) * 7), 2), 0.18, 0.1, 'triangle', 4000, 0.4); // sáo trúc nhanh
    if (s === 4 || s === 8) {
      tone(t, nt(Math.floor(r(5) * 6) + 2, 1), BEAT * 0.95, 0.14, 'sawtooth', 2600, 1);
      for (let k = 0; k < 2; k++) pluck(t + k * 0.4, nt(Math.floor(r(k + 6) * 7), 2), 0.13);
    }
    if (s === 5) { for (let k = 0; k < 2; k++) pluck(t + k * 0.4, nt(Math.floor(r(k + 8) * 8), 2), 0.2, 1.4); if (bar === 0) tone(t, nt(Math.floor(r(9) * 3), 2), 3.2, 0.1, 'sine', 3000, 1); }
    if (s === 7) { tone(t, nt(Math.floor(r(10) * 6) + 1, 1), BEAT * 0.95, 0.12, 'sawtooth', 2000, 0.8); if (b % 2 === 0) hey(t, 0.3); }
    if (s === 9) { if (bar === 0) tone(t, nt(Math.floor(r(11) * 4), 1), 3.2, 0.14, 'sawtooth', 1800, 1); }
    // drone
    if (b % 8 === 0 && s !== 5) tone(t, D / 2, 6.4, 0.1, 'sine', 400);
  }
  // các điểm nhấn
  gong(0.05, 0.6, 5);
  for (const t of [34, 37.2, 39.6, 42.8, 46, 69, 99.1, 134, 162.4, 193]) hey(t, 0.5);
  for (let t = 134; t < 160; t += 1.6) hey(t, 0.35);
  gong(69, 0.7); gong(96, 0.8); gong(134, 0.6); gong(162, 0.8); gong(193, 0.5);
  [8, 9.6, 10.4, 11.2, 12, 12.8, 13.6, 14.4, 15.2, 16].forEach((t) => { kick(t, 1); noise(t, 0.2, 2500, 0.2); });
  kick(96, 1); noise(96, 0.6, 600, 0.6, 'lowpass');
  // cú dập trống cuối 3:27
  kick(207, 1.2); kick(207, 1); gong(207, 0.9, 1.0); noise(207, 0.5, 2000, 0.8, 'lowpass');
  gong(206.6, 0.3, 1);

  const buf = await off.startRendering();
  return encodeWav(buf.getChannelData(0), sr);
}

function encodeWav(data: Float32Array, sr: number): Blob {
  const n = data.length;
  const ab = new ArrayBuffer(44 + n * 2);
  const v = new DataView(ab);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return new Blob([ab], { type: 'audio/wav' });
}
