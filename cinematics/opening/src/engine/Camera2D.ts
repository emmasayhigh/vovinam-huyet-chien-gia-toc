import { W, H, clamp, lerp, smooth, hash } from './util';

export interface CamKey {
  x: [number, number];
  y: [number, number];
  z: [number, number];
  r: [number, number];
  ease?: 'lin' | 'smooth' | 'out';
}

/** helper tạo keyframe camera: cm(x0,y0,z0, x1,y1,z1, r0,r1) */
export function cm(
  x0: number, y0: number, z0: number,
  x1 = x0, y1 = y0, z1 = z0,
  r0 = 0, r1 = r0,
  ease: CamKey['ease'] = 'smooth'
): CamKey {
  return { x: [x0, x1], y: [y0, y1], z: [z0, z1], r: [r0, r1], ease };
}

export interface CamState {
  x: number;
  y: number;
  zoom: number;
  roll: number; // radian
  shakeX: number;
  shakeY: number;
  bars: number; // 0..1 (1 = đủ 2.39:1)
  blurX: number; // vận tốc camera -> motion blur trail
  blurY: number;
  impact: boolean;
}

export function sampleCam(k: CamKey, u: number): { x: number; y: number; zoom: number; roll: number } {
  const e = k.ease === 'lin' ? clamp(u) : k.ease === 'out' ? 1 - Math.pow(1 - clamp(u), 2) : smooth(u);
  return {
    x: lerp(k.x[0], k.x[1], e),
    y: lerp(k.y[0], k.y[1], e),
    zoom: lerp(k.z[0], k.z[1], e),
    roll: (lerp(k.r[0], k.r[1], e) * Math.PI) / 180,
  };
}

/** Chiều cao thanh letterbox (px) để đạt khung 2.39:1 khi bars=1 */
export const BAR_FULL = (H - W / 2.39) / 2;

export class Camera2D {
  state: CamState = {
    x: W / 2, y: H / 2, zoom: 1, roll: 0,
    shakeX: 0, shakeY: 0, bars: 1, blurX: 0, blurY: 0, impact: false,
  };

  /** Rung camera deterministic theo t: biên độ amp (px) */
  static shake(t: number, amp: number): [number, number] {
    const s = Math.floor(t * 60);
    return [(hash(s * 3.1) - 0.5) * 2 * amp, (hash(s * 7.7 + 5) - 0.5) * 2 * amp];
  }

  apply(ctx: CanvasRenderingContext2D) {
    const s = this.state;
    ctx.translate(W / 2 + s.shakeX, H / 2 + s.shakeY);
    ctx.rotate(s.roll);
    ctx.scale(s.zoom, s.zoom);
    ctx.translate(-s.x, -s.y);
  }

  /** world -> screen */
  project(wx: number, wy: number): [number, number] {
    const s = this.state;
    const dx = (wx - s.x) * s.zoom;
    const dy = (wy - s.y) * s.zoom;
    const c = Math.cos(s.roll), sn = Math.sin(s.roll);
    return [W / 2 + s.shakeX + dx * c - dy * sn, H / 2 + s.shakeY + dx * sn + dy * c];
  }

  drawBars(ctx: CanvasRenderingContext2D) {
    const h = BAR_FULL * clamp(this.state.bars);
    if (h < 0.5) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, h);
    ctx.fillRect(0, H - h, W, h);
  }
}
