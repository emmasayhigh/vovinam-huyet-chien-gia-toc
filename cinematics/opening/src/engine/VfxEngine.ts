import { W, H, TAU, clamp, lerp, hash, easeOut, rgba, makeCanvas, rng } from './util';

type V = [number, number];
const fogCache = new Map<string, HTMLCanvasElement>();

/** Toàn bộ hiệu ứng đều là hàm thuần của t -> tua tiến/lùi không lệch. */
export const Vfx = {
  fogSprite(color: string) {
    let c = fogCache.get(color);
    if (c) return c;
    c = makeCanvas(1400, 360);
    const g = c.getContext('2d')!;
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      const x = r() * 1400, y = 90 + r() * 180, rad = 90 + r() * 170;
      for (const dx of [-1400, 0, 1400]) {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
        gr.addColorStop(0, rgba(color, 0.32));
        gr.addColorStop(1, rgba(color, 0));
        g.fillStyle = gr;
        g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
      }
    }
    fogCache.set(color, c);
    return c;
  },

  /** Sương mù parallax nhiều lớp (mặc định 4) */
  fog(ctx: CanvasRenderingContext2D, t: number, o: { color?: string; alpha?: number; y?: number; layers?: number; speed?: number } = {}) {
    const color = o.color ?? '#9fb4d8', n = o.layers ?? 4, base = o.alpha ?? 0.5, y0 = o.y ?? 640;
    const spr = Vfx.fogSprite(color);
    ctx.save();
    for (let l = 0; l < n; l++) {
      const sc = 1.1 + l * 0.45;
      const w = 1400 * sc, h = 360 * sc;
      const sp = (14 + l * 20) * (o.speed ?? 1) * (l % 2 ? -1 : 1);
      const off = (((t * sp) % w) + w) % w;
      ctx.globalAlpha = clamp(base * (0.45 + l * 0.2));
      const y = y0 - h * 0.55 + l * 55;
      for (let x = -off - w; x < W + w; x += w) ctx.drawImage(spr, x, y, w + 1, h);
    }
    ctx.restore();
  },

  rain(ctx: CanvasRenderingContext2D, t: number, o: { n?: number; color?: string; angle?: number; speed?: number; len?: number; alpha?: number; w?: number } = {}) {
    const n = o.n ?? 420, ang = o.angle ?? 0.28, sp = o.speed ?? 2.1, len = o.len ?? 70;
    ctx.save();
    ctx.strokeStyle = rgba(o.color ?? '#b8cff0', o.alpha ?? 0.5);
    ctx.lineWidth = o.w ?? 1.5;
    ctx.beginPath();
    const H1 = H + 240;
    for (let i = 0; i < n; i++) {
      const s = (hash(i + 9) + t * sp * (0.75 + 0.5 * hash(i + 3))) % 1;
      const y = s * H1 - 120;
      const x = hash(i) * (W + 900) - 450 + y * ang;
      const l = len * (0.6 + 0.8 * hash(i + 21));
      ctx.moveTo(x, y);
      ctx.lineTo(x - ang * l, y - l);
    }
    ctx.stroke();
    ctx.restore();
  },

  snow(ctx: CanvasRenderingContext2D, t: number, o: { n?: number; alpha?: number; color?: string; wind?: number } = {}) {
    const n = o.n ?? 380;
    ctx.save();
    ctx.fillStyle = rgba(o.color ?? '#ffffff', o.alpha ?? 0.85);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const z = 0.3 + hash(i + 11) * 0.9;
      const y = (hash(i + 2) * H + t * 55 * z) % (H + 20) - 10;
      const x = ((hash(i) * W + Math.sin(t * 0.7 + i) * 28 + t * (o.wind ?? 40) * z) % (W + 40) + W + 40) % (W + 40) - 20;
      const r = 1 + z * 2.6;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  },

  embers(ctx: CanvasRenderingContext2D, t: number, o: { n?: number; color?: string; speed?: number } = {}) {
    const n = o.n ?? 90;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const sp = (0.08 + hash(i + 4) * 0.14) * (o.speed ?? 1);
      const s = (hash(i + 7) + t * sp) % 1;
      const y = H + 20 - s * (H + 120);
      const x = hash(i) * W + Math.sin(t * 1.3 + i * 2.1) * 40 + s * 120;
      const a = (1 - s) * (0.5 + 0.5 * Math.sin(t * 9 + i));
      ctx.fillStyle = rgba(hash(i + 1) > 0.5 ? (o.color ?? '#ff8a2a') : '#ffd36a', clamp(a));
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + hash(i + 9) * 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },

  /** lá trúc / cánh hoa rơi */
  petals(ctx: CanvasRenderingContext2D, t: number, o: { n?: number; kind?: 'leaf' | 'petal'; alpha?: number } = {}) {
    const n = o.n ?? 40;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const sp = 0.05 + hash(i + 3) * 0.08;
      const s = (hash(i + 1) + t * sp) % 1;
      const y = -30 + s * (H + 60);
      const x = ((hash(i) * W + Math.sin(t * 0.9 + i) * 90 + s * 260) % (W + 80)) - 40;
      const a = t * (1 + hash(i + 6) * 2) + i;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(a * 1.3)));
      ctx.globalAlpha = o.alpha ?? 0.85;
      if (o.kind === 'petal') {
        ctx.fillStyle = hash(i + 8) > 0.5 ? '#ffb0c4' : '#ff7a96';
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 4, 0, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = hash(i + 8) > 0.5 ? '#6aa84a' : '#4a8a3a';
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(0, -5, 12, 0); ctx.quadraticCurveTo(0, 5, -12, 0); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  },

  /** Mưa vali / tiền vàng: bắt đầu tại t0 */
  money(ctx: CanvasRenderingContext2D, t: number, t0: number, n = 70) {
    const u = t - t0;
    if (u < 0) return;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const delay = hash(i + 5) * 3;
      const k = u - delay;
      if (k < 0) continue;
      const x = hash(i) * W + Math.sin(k * 2 + i) * 40;
      const y = -60 + k * (320 + hash(i + 2) * 260);
      if (y > H + 60) continue;
      const a = k * (2 + hash(i + 8) * 4);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.scale(1, Math.abs(Math.cos(a * 0.7)) * 0.8 + 0.2);
      if (i % 5 === 0) { ctx.fillStyle = '#f2c230'; ctx.fillRect(-14, -10, 28, 20); ctx.strokeStyle = '#7a4a10'; ctx.strokeRect(-14, -10, 28, 20); }
      else { ctx.fillStyle = '#7ac07a'; ctx.fillRect(-16, -8, 32, 16); ctx.strokeStyle = '#f2e08a'; ctx.lineWidth = 2; ctx.strokeRect(-12, -5, 24, 10); }
      ctx.restore();
    }
    ctx.restore();
  },

  /** Sàn ướt có phản chiếu đèn neon + gợn nước */
  puddles(ctx: CanvasRenderingContext2D, t: number, o: { y0: number; y1: number; x0?: number; x1?: number; neon: { x: number; c: string; w?: number }[]; base?: string; ripple?: number }) {
    const x0 = o.x0 ?? -900, x1 = o.x1 ?? W + 900;
    const g = ctx.createLinearGradient(0, o.y0, 0, o.y1);
    g.addColorStop(0, o.base ?? '#0b1020');
    g.addColorStop(1, '#03050a');
    ctx.fillStyle = g;
    ctx.fillRect(x0, o.y0, x1 - x0, o.y1 - o.y0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const nn of o.neon) {
      const w = nn.w ?? 140;
      const gg = ctx.createLinearGradient(0, o.y0, 0, o.y1);
      gg.addColorStop(0, rgba(nn.c, 0.5));
      gg.addColorStop(1, rgba(nn.c, 0));
      ctx.fillStyle = gg;
      for (let y = o.y0; y < o.y1; y += 5) {
        const k = (y - o.y0) / (o.y1 - o.y0);
        const wob = Math.sin(y * 0.09 + t * 2.4 + nn.x) * (4 + 14 * k);
        ctx.globalAlpha = (1 - k) * (0.55 + 0.45 * Math.sin(y * 0.4 + t * 6));
        ctx.fillRect(nn.x - w / 2 * (0.4 + k) + wob, y, w * (0.4 + k), 3);
      }
    }
    ctx.globalAlpha = 1;
    const nr = o.ripple ?? 16;
    for (let i = 0; i < nr; i++) {
      const ph = (t * 0.7 + hash(i)) % 1;
      const cx = x0 + hash(i + 3) * (x1 - x0), cy = o.y0 + 14 + hash(i + 8) * (o.y1 - o.y0 - 20);
      ctx.strokeStyle = rgba('#cfe6ff', (1 - ph) * 0.4);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx, cy, ph * 70, ph * 14, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  },

  glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  },

  /** Vệt kiếm/quyền bezier phát sáng (lighter): arc quét từ a0->a1 theo k (0..1) */
  slash(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a0: number, a1: number, k: number, color: string, width = 40, squash = 1) {
    if (k < 0 || k > 1) return;
    const head = lerp(a0, a1, easeOut(clamp(k / 0.45)));
    const tail = lerp(a0, a1, easeOut(clamp((k - 0.1) / 0.8)));
    if (Math.abs(head - tail) < 0.01) return;
    const N = 24;
    const outer: V[] = [], inner: V[] = [];
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const a = lerp(tail, head, f);
      const wv = width * Math.sin(Math.PI * f) * (1 - k * 0.6);
      outer.push([x + Math.cos(a) * r, y + Math.sin(a) * r * squash]);
      inner.push([x + Math.cos(a) * (r - wv), y + Math.sin(a) * (r - wv) * squash]);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - k * 0.8;
    ctx.shadowColor = color; ctx.shadowBlur = 24;
    ctx.fillStyle = rgba(color, 0.85);
    ctx.beginPath();
    outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    for (let i = N; i >= 0; i--) ctx.quadraticCurveTo(inner[i][0], inner[i][1], inner[i][0], inner[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.shadowBlur = 8;
    ctx.beginPath(); outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    ctx.restore();
  },

  /** vệt mờ theo quỹ đạo điểm (ghost trail) – pts[0]=hiện tại ... pts[n]=cũ nhất */
  trail(ctx: CanvasRenderingContext2D, pts: V[], color: string, width: number, alpha = 0.9) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const k = 1 - i / (pts.length - 1);
      ctx.strokeStyle = rgba(color, alpha * k * k);
      ctx.lineWidth = width * k;
      ctx.shadowColor = color; ctx.shadowBlur = 14 * k;
      ctx.beginPath();
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
      ctx.stroke();
    }
    ctx.restore();
  },

  /** vòng sóng xung kích elip 2.5D */
  shockwave(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, color: string, maxR = 520) {
    if (k < 0 || k > 1) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const kk = clamp(k - i * 0.07) ;
      if (kk <= 0) continue;
      const r = maxR * easeOut(kk);
      ctx.strokeStyle = rgba(i === 0 ? '#ffffff' : color, (1 - kk) * 0.9);
      ctx.lineWidth = (1 - kk) * (22 - i * 6) + 1;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.26, 0, 0, TAU); ctx.stroke();
    }
    const g = ctx.createRadialGradient(x, y, 0, x, y, maxR * 0.5 * easeOut(k) + 1);
    g.addColorStop(0, rgba(color, (1 - k) * 0.5)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3); ctx.translate(-x, -y);
    ctx.fillRect(x - maxR, y - maxR, maxR * 2, maxR * 2);
    ctx.restore();
    ctx.restore();
  },

  /** sét tử lôi / sấm vàng */
  lightning(ctx: CanvasRenderingContext2D, t: number, x0: number, y0: number, x1: number, y1: number, seed: number, color = '#c9a8ff', width = 5) {
    const fl = Math.floor(t * 28);
    const pts: V[] = [[x0, y0]];
    const N = 16;
    for (let i = 1; i < N; i++) {
      const k = i / N;
      const off = (hash(seed * 13 + i * 5.3 + fl * 0.7) - 0.5) * 150 * Math.sin(Math.PI * k) + (hash(seed + i) - 0.5) * 40;
      pts.push([lerp(x0, x1, k) + off, lerp(y0, y1, k) + (hash(seed * 3 + i + fl) - 0.5) * 20]);
    }
    pts.push([x1, y1]);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    const draw = (col: string, w: number, blur: number) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = color; ctx.shadowBlur = blur;
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    };
    draw(rgba(color, 0.55), width * 3, 36);
    draw(rgba(color, 0.95), width, 18);
    draw('#ffffff', width * 0.4, 6);
    for (let b = 0; b < 3; b++) {
      const bi = 3 + Math.floor(hash(seed + b * 9) * 9);
      const p = pts[bi]; const dir = hash(seed + b * 5) > 0.5 ? 1 : -1;
      ctx.strokeStyle = rgba(color, 0.8); ctx.lineWidth = width * 0.5; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      let qx = p[0], qy = p[1];
      for (let j = 0; j < 4; j++) { qx += dir * (20 + hash(seed + b + j + fl) * 40); qy += 25 + hash(seed + b * 2 + j) * 40; ctx.lineTo(qx, qy); }
      ctx.stroke();
    }
    ctx.restore();
  },

  speedLines(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, o: { n?: number; color?: string; alpha?: number; inner?: number } = {}) {
    const n = o.n ?? 60, fl = Math.floor(t * 24);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(o.color ?? '#ffffff', o.alpha ?? 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = hash(i * 1.7 + fl * 0.37) * TAU;
      const r0 = (o.inner ?? 420) + hash(i + fl) * 380, r1 = r0 + 280 + hash(i + 4 + fl) * 700;
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.7);
    }
    ctx.stroke();
    ctx.restore();
  },

  sparks(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, color: string, n = 36, seed = 1, speed = 520) {
    if (k < 0 || k > 1) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = hash(seed * 7 + i) * TAU, sp = speed * (0.35 + hash(seed + i * 3) * 0.9);
      const d = sp * easeOut(k);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8 + 300 * k * k;
      const d0 = sp * easeOut(Math.max(0, k - 0.06));
      ctx.strokeStyle = rgba(i % 3 ? color : '#ffffff', (1 - k) * 0.95);
      ctx.lineWidth = 2.6 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0 * 0.8 + 300 * Math.max(0, k - 0.06) ** 2);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    ctx.restore();
  },

  debris(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, n = 22, seed = 3) {
    if (k < 0 || k > 1.2) return;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const vx = (hash(seed + i) - 0.5) * 900, vy = -380 - hash(seed + i * 2) * 520;
      const px = x + vx * k, py = y + vy * k + 1500 * k * k;
      const s = 6 + hash(seed + i * 5) * 16;
      ctx.save(); ctx.translate(px, py); ctx.rotate(k * (hash(i) - 0.5) * 18);
      ctx.globalAlpha = clamp(1.2 - k);
      ctx.fillStyle = hash(i + 2) > 0.5 ? '#6a6a74' : '#4a4a54';
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.5); ctx.lineTo(s * 0.8, -s * 0.7); ctx.lineTo(s, s * 0.6); ctx.lineTo(-s * 0.4, s); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },

  explosion(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, r = 260, color = '#ff6a1a') {
    if (k < 0 || k > 1) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rr = r * easeOut(k);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, rgba('#fff4c0', (1 - k) * 1.0));
    g.addColorStop(0.35, rgba(color, (1 - k) * 0.85));
    g.addColorStop(1, rgba('#801000', 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    ctx.restore();
  },

  vignette(ctx: CanvasRenderingContext2D, strength = 0.6, pulse = 0, color = '0,0,0') {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
    g.addColorStop(0, `rgba(${color},0)`);
    g.addColorStop(1, `rgba(${color},${clamp(strength + pulse * 0.35)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },

  /** impactFrame: đảo ngược tương phản đen-trắng */
  impactFrame(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (typeof (ctx as any).filter === 'string') {
      const c = ctx.canvas;
      const tmp = makeCanvas(c.width, c.height);
      tmp.getContext('2d')!.drawImage(c, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      (ctx as any).filter = 'grayscale(1) contrast(4) brightness(1.1) invert(1)';
      ctx.drawImage(tmp, 0, 0);
      (ctx as any).filter = 'none';
    } else {
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    ctx.restore();
  },
};
