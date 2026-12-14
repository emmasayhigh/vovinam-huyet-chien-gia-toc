import { SceneManager, FrameInfo } from './SceneManager';
import { AudioEngine, gridKick } from './AudioEngine';
import { DURATION, W, H, clamp } from './util';

/**
 * AppRunner – vòng lặp chính.
 * t = audio.currentTime là NGUỒN SỰ THẬT DUY NHẤT. Mọi thứ trên màn hình = f(t).
 * Khi chưa có audio (hoặc render offline) sẽ dùng đồng hồ ảo / renderAt(t).
 */
export class AppRunner {
  scene = new SceneManager();
  audio = new AudioEngine();
  ctx: CanvasRenderingContext2D;
  playing = false;
  t = 0;
  deterministic = false; // true: kick lấy từ lưới nhịp thay vì AnalyserNode (render từng frame)
  ready = false;
  info?: FrameInfo;
  onFrame?: (info: FrameInfo, t: number, playing: boolean) => void;
  onEnd?: () => void;
  private raf = 0;
  private vWall = 0;
  private vT0 = 0;
  private useVirtual = false;
  private recorder?: MediaRecorder;

  constructor(public canvas: HTMLCanvasElement) {
    canvas.width = W; canvas.height = H;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.deterministic = new URLSearchParams(location.search).has('det');
  }

  async init(onStatus?: (s: string) => void) {
    await this.audio.load(onStatus);
    this.ready = true;
    this.audio.audio.addEventListener('ended', () => this.finish());
    this.renderAt(0);
    this.loop();
  }

  async loadUserAudio(f: File) {
    this.pause();
    this.audio.loadFile(f);
    this.seek(0);
  }

  private audioUsable() { return this.ready && this.audio.audio.readyState >= 2 && !this.useVirtual; }

  async play() {
    if (this.t >= DURATION - 0.05) this.seek(0);
    this.audio.ensureGraph();
    this.playing = true;
    if (this.audioUsable()) {
      try { this.audio.audio.currentTime = this.t; await this.audio.audio.play(); } catch { this.useVirtual = true; }
    } else this.useVirtual = true;
    this.vWall = performance.now(); this.vT0 = this.t;
  }
  pause() {
    this.playing = false;
    this.audio.audio.pause();
  }
  toggle() { return this.playing ? this.pause() : this.play(); }

  seek(t: number) {
    this.t = clamp(t, 0, DURATION);
    if (this.audio.audio.readyState >= 1) this.audio.audio.currentTime = this.t;
    this.vWall = performance.now(); this.vT0 = this.t;
    if (!this.playing) this.renderAt(this.t);
  }

  private finish() {
    this.playing = false; this.audio.audio.pause(); this.t = DURATION;
    this.renderAt(DURATION - 0.01);
    this.onEnd?.();
  }

  /** Render đúng 1 frame tại thời điểm t (không phụ thuộc đồng hồ) – dùng cho Remotion / export từng frame */
  renderAt(t: number, deterministic = true) {
    this.audio.update(t, deterministic, deterministic);
    this.info = this.scene.render(this.ctx, t, this.audio);
    this.onFrame?.(this.info, t, this.playing);
    return this.info;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.playing) {
      this.t = this.useVirtual || !this.audioUsable() ? this.vT0 + (performance.now() - this.vWall) / 1000 : this.audio.audio.currentTime;
      if (this.t >= DURATION - 0.01) { this.finish(); return; }
    } else return; // đang pause: khung hình đứng yên (render qua seek/renderAt)
    this.audio.update(this.t, this.playing, this.deterministic);
    this.info = this.scene.render(this.ctx, this.t, this.audio);
    this.onFrame?.(this.info, this.t, this.playing);
  };

  /** Quay video webm (canvas 60fps + audio) bằng MediaRecorder */
  async startRecording() {
    this.audio.ensureGraph();
    const vs = this.canvas.captureStream(60);
    const tracks = [...vs.getVideoTracks(), ...(this.audio.recDest?.stream.getAudioTracks() ?? [])];
    const stream = new MediaStream(tracks);
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
      a.download = 'vovinam_huyet_chien_gia_toc_opening.webm';
      a.click();
    };
    this.recorder = rec;
    this.seek(0);
    rec.start(1000);
    await this.play();
    const prevEnd = this.onEnd;
    this.onEnd = () => { this.stopRecording(); this.onEnd = prevEnd; };
  }
  stopRecording() {
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.recorder = undefined;
  }
  get recording() { return !!this.recorder; }

  destroy() { cancelAnimationFrame(this.raf); this.pause(); }
}

export { gridKick };
