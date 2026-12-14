// Hiệu ứng nền & hậu kỳ 2D — toàn bộ là hàm thuần của thời gian (deterministic, tua được)
import { W, H, hash, fbm, mix, rgba, clamp, lerp, mod, smooth, makeCanvas } from './util';

// ───────── bầu trời hoàng hôn muộn → đêm trăng tàn → bình minh ─────────
const SKY = [
  { t: 0, top: '#2a1f3d', mid: '#7a3b4a', bot: '#e0894f' },
  { t: 25, top: '#1a1a38', mid: '#3a2f55', bot: '#8a4a52' },
  { t: 48, top: '#0b1020', mid: '#141a38', bot: '#2a2a4d' },
  { t: 150, top: '#0b1020', mid: '#16204a', bot: '#2b3358' },
  { t: 178, top: '#070d1c', mid: '#0f1f3a', bot: '#1b3550' },
  { t: 212, top: '#0b1020', mid: '#172447', bot: '#2d3c63' },
  { t: 232, top: '#1b2447', mid: '#4a4468', bot: '#c08a70' },
  { t: 243, top: '#1b2447', mid: '#4a4468', bot: '#c08a70' },
];
export function skyPalette(t: number) {
  let i = 0;
  while (i < SKY.length - 2 && t > SKY[i + 1].t) i++;
  const a = SKY[i], b = SKY[i + 1];
  const k = smooth((t - a.t) / (b.t - a.t));
  return { top: mix(a.top, b.top, k), mid: mix(a.mid, b.mid, k), bot: mix(a.bot, b.bot, k) };
}

export function drawSky(g: any, t: number, o: { horizon?: number; moon?: { x: number; y: number; r: number; full?: boolean; a?: number } | null; stars?: number; pulse?: number; pal?: any } = {}) {
  const pal = o.pal || skyPalette(t);
  const hz = o.horizon ?? 640;
  const gr = g.createLinearGradient(0, 0, 0, hz + 120);
  gr.addColorStop(0, pal.top); gr.addColorStop(0.55, pal.mid); gr.addColorStop(1, pal.bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // sao
  const sa = o.stars ?? clamp((t - 18) / 40) * 0.9;
  if (sa > 0.02) {
    for (let i = 0; i < 90; i++) {
      const x = hash(i * 1.7) * W, y = hash(i * 3.1) * hz * 0.75;
      const tw = 0.5 + 0.5 * Math.sin(t * (0.6 + hash(i) * 1.5) + i);
      g.fillStyle = `rgba(226,232,240,${sa * (0.25 + 0.55 * tw) * (0.4 + hash(i * 9) * 0.6)})`;
      const s = 0.6 + hash(i * 5) * 1.2;
      g.fillRect(x, y, s, s);
    }
  }
  if (o.moon) drawMoon(g, o.moon.x, o.moon.y, o.moon.r, !!o.moon.full, o.pulse ?? 0, o.moon.a ?? 1);
}

export function drawMoon(g: any, x: number, y: number, r: number, full = false, pulse = 0, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(x, y, r * 0.4, x, y, r * (5.5 + pulse * 1.6));
  halo.addColorStop(0, `rgba(203,213,225,${0.32 + pulse * 0.2})`); halo.addColorStop(0.35, 'rgba(148,163,184,0.1)'); halo.addColorStop(1, 'rgba(148,163,184,0)');
  g.fillStyle = halo; g.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  g.restore();
  g.save();
  g.globalAlpha = alpha;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  const mg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  mg.addColorStop(0, '#f1f5f9'); mg.addColorStop(1, '#cbd5e1');
  g.fillStyle = mg;
  if (full) { g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = 'rgba(100,116,139,0.18)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + (hash(i) - 0.5) * r, y + (hash(i + 9) - 0.5) * r, r * (0.1 + hash(i + 3) * 0.14), 0, 7); g.fill(); } }
  else {
    g.beginPath(); g.rect(x - r, y - r, r * 2, r * 2); g.moveTo(x + r * 0.5 + r * 0.86, y - r * 0.12); g.arc(x + r * 0.5, y - r * 0.12, r * 0.86, 0, Math.PI * 2); g.fill('evenodd');
  }
  g.restore();
}

// ───────── dãy núi nhiều lớp ─────────
export function drawRidge(g: any, camX: number, par: number, baseY: number, amp: number, col: string, seed: number, freq = 0.004, snow = false) {
  g.fillStyle = col;
  g.beginPath(); g.moveTo(0, H);
  const pts: number[][] = [];
  for (let x = -20; x <= W + 20; x += 16) {
    const wx = x + camX * par;
    const y = baseY - amp * (fbm(wx * freq, seed) * 1.4 - 0.2) - amp * 0.35 * Math.pow(Math.abs(Math.sin(wx * freq * 0.7 + seed)), 2);
    pts.push([x, y]); g.lineTo(x, y);
  }
  g.lineTo(W + 20, H); g.closePath(); g.fill();
  if (snow) {
    g.fillStyle = 'rgba(226,232,240,0.55)';
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      if (y < baseY - amp * 0.85 && pts[i][1] < pts[i - 1][1] + 1 && pts[i][1] < pts[i + 1][1] + 1) {
        g.beginPath(); g.moveTo(x - 36, y + 28); g.lineTo(x, y); g.lineTo(x + 36, y + 28); g.lineTo(x + 10, y + 20); g.lineTo(x - 6, y + 30); g.closePath(); g.fill();
      }
    }
  }
}

// ───────── sương mù nhiều lớp (depth fog) ─────────
export function drawFog(g: any, t: number, y: number, h: number, col: string, alpha: number, speed = 12, seed = 0, camX = 0, par = 0, n = 9) {
  if (alpha < 0.004) return;
  const span = W * 1.7;
  for (let i = 0; i < n; i++) {
    const r = 260 + hash(i + seed * 7) * 340;
    const x = mod(hash(i * 2.3 + seed) * span + t * speed * (0.6 + hash(i + seed) * 0.8) - camX * par, span) - W * 0.35;
    const yy = y + Math.sin(t * 0.25 + i * 1.7 + seed) * h * 0.18 + (hash(i * 5 + seed) - 0.5) * h * 0.5;
    g.save();
    g.translate(x, yy); g.scale(1, h / r * 0.6);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, rgba(col, alpha)); gr.addColorStop(0.6, rgba(col, alpha * 0.4)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
}

// ───────── god rays (ánh trăng chiếu nghiêng) ─────────
export function drawGodRays(g: any, t: number, sx: number, sy: number, col: string, strength: number, angle = 1.95, spread = 0.5, len = 1500) {
  if (strength < 0.005) return;
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = angle + (i - 4) * spread / 8 + Math.sin(t * 0.17 + i * 1.3) * 0.02;
    const w = 0.02 + hash(i * 3) * 0.035;
    const pulse = 0.55 + 0.45 * Math.sin(t * 0.5 + i * 2.1);
    g.save();
    g.translate(sx, sy); g.rotate(a - Math.PI / 2);
    const gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.18, rgba(col, 0.13 * strength * pulse)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-60, 0); g.lineTo(60, 0); g.lineTo(len * w * 2.6, len); g.lineTo(-len * w * 2.6, len); g.closePath(); g.fill();
    g.restore();
  }
  g.restore();
}

// ───────── hạt: tro tàn / tàn lửa / cánh hoa / tuyết ─────────
export function drawAsh(g: any, t: number, count: number, o: { color?: string; ember?: number; speed?: number; size?: number; seed?: number; camX?: number; par?: number; rise?: number; wind?: number; alpha?: number } = {}) {
  const col = o.color || '#fbbf24';
  const sp = o.speed ?? 1, sz = o.size ?? 1, sd = o.seed ?? 0, wind = o.wind ?? 26;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 1.37 + sd), h2 = hash(i * 2.71 + sd), h3 = hash(i * 4.1 + sd);
    const vy = (8 + h3 * 22) * sp * (o.rise ?? 1);
    const x = mod(h1 * (W + 300) + t * wind * (0.4 + h3) * sp + Math.sin(t * (0.4 + h2) + i) * 26 - (o.camX || 0) * (o.par ?? 0.9), W + 300) - 150;
    const y = mod(h2 * (H + 200) - t * vy, H + 200) - 100;
    const fl = 0.4 + 0.6 * Math.abs(Math.sin(t * (1.2 + h3 * 3) + i));
    const isEmber = h3 > 1 - (o.ember ?? 0.35);
    const r = (0.9 + h2 * 2.2) * sz * (isEmber ? 1 : 0.8);
    const a = (o.alpha ?? 1) * fl * (isEmber ? 0.9 : 0.45);
    const c = isEmber ? col : '#d6d3d1';
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 4);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  }
  g.restore();
}

export function drawPetals(g: any, t: number, count: number, o: { colors?: string[]; seed?: number; camX?: number; par?: number; size?: number; wind?: number; speed?: number; alpha?: number } = {}) {
  const cols = o.colors || ['#fbcfe8', '#f9a8d4', '#fde2e4', '#fecdd3'];
  const sd = o.seed ?? 0, wind = o.wind ?? 34, sz = o.size ?? 1;
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 1.9 + sd), h2 = hash(i * 3.3 + sd), h3 = hash(i * 5.7 + sd);
    const x = mod(h1 * (W + 400) + t * wind * (0.5 + h3) + Math.sin(t * (0.7 + h2) + i * 2) * 50 - (o.camX || 0) * (o.par ?? 1), W + 400) - 200;
    const y = mod(h2 * (H + 200) + t * (16 + h3 * 20) * (o.speed ?? 1), H + 200) - 100;
    const spin = t * (1 + h3 * 2) + i;
    g.save();
    g.translate(x, y); g.rotate(spin * 0.6); g.scale(1, Math.abs(Math.cos(spin)) * 0.8 + 0.2);
    g.globalAlpha = (o.alpha ?? 1) * (0.55 + h2 * 0.4);
    g.fillStyle = cols[i % cols.length];
    const s = (4 + h3 * 4) * sz;
    g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s); g.fill();
    g.restore();
  }
}

export function drawSnow(g: any, t: number, count: number, o: { seed?: number; wind?: number; size?: number; alpha?: number } = {}) {
  const sd = o.seed ?? 0;
  g.save(); g.fillStyle = '#e2e8f0';
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 1.1 + sd), h2 = hash(i * 2.2 + sd), h3 = hash(i * 3.3 + sd);
    const x = mod(h1 * (W + 200) + t * (o.wind ?? 14) * (0.5 + h3) + Math.sin(t * 0.8 + i) * 18, W + 200) - 100;
    const y = mod(h2 * (H + 100) + t * (22 + h3 * 30), H + 100) - 50;
    g.globalAlpha = (o.alpha ?? 1) * (0.3 + h3 * 0.5);
    g.beginPath(); g.arc(x, y, (1 + h2 * 2) * (o.size ?? 1), 0, 7); g.fill();
  }
  g.restore();
}

/** mưa phùn (cảnh phố đêm) */
export function drawRain(g: any, t: number, count: number, alpha = 0.25) {
  g.save(); g.strokeStyle = `rgba(186,200,220,${alpha})`; g.lineWidth = 1;
  for (let i = 0; i < count; i++) {
    const x = mod(hash(i * 1.3) * (W + 200) - t * 60, W + 200) - 100;
    const y = mod(hash(i * 2.9) * H + t * 900 * (0.8 + hash(i) * 0.4), H + 100) - 50;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 20); g.stroke();
  }
  g.restore();
}

/** làn hơi thở trắng: x,y là miệng, hướng dirX */
export function drawBreath(g: any, t: number, x: number, y: number, dirX: number, o: { period?: number; start?: number; end?: number; size?: number; strength?: number } = {}) {
  const per = o.period ?? 4.5, st = o.start ?? 0, en = o.end ?? 1e9;
  if (t < st || t > en) return;
  const sz = o.size ?? 1, ss = o.strength ?? 1;
  for (let c = 0; c < 2; c++) {
    const age = mod(t - st, per) + (c ? per : 0);
    const phase = (t - st) < per && c ? -1 : age;
    if (phase < 0 || age > 3.4) continue;
    const life = age / 3.4;
    const burst = Math.min(1, age / 0.5);
    g.save();
    for (let i = 0; i < 9; i++) {
      const k = i / 9;
      const a = Math.max(0, burst - k * 0.35);
      const px = x + dirX * (age * 24 * (0.4 + k) * sz) + Math.sin(age * 1.1 + i) * 4 * sz;
      const py = y - age * 9 * sz - k * 6 * sz * life + Math.sin(i * 2) * 3;
      const r = (6 + k * 22 + age * 8) * sz;
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      const al = 0.22 * ss * a * (1 - life) * (1 - k * 0.5);
      gr.addColorStop(0, `rgba(236,242,250,${al})`); gr.addColorStop(1, 'rgba(236,242,250,0)');
      g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
    }
    g.restore();
  }
}

/** cột khói bốc lên từ một điểm */
export function drawSmokeColumn(g: any, t: number, x: number, y: number, h: number, alpha = 0.3, seed = 0, color = '#9ca3af') {
  for (let i = 0; i < 14; i++) {
    const age = mod(t * 0.12 + i / 14 + hash(seed) , 1);
    const px = x + Math.sin(age * 6 + i + seed) * (14 + age * 60) + age * 40;
    const py = y - age * h;
    const r = 16 + age * 70;
    const gr = g.createRadialGradient(px, py, 0, px, py, r);
    const a = alpha * Math.sin(age * Math.PI);
    gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
  }
}

// ───────── hậu kỳ ─────────
let bloomC: any = null, bloomG: any = null, bloomC2: any = null, bloomG2: any = null;
let grainC: any[] = [];
let vigC: any = null;

export function initPost() {
  if (bloomC) return;
  bloomC = makeCanvas(W / 8, H / 8); bloomG = bloomC.getContext('2d');
  bloomC2 = makeCanvas(W / 24, H / 24); bloomG2 = bloomC2.getContext('2d');
  for (let k = 0; k < 4; k++) {
    const c = makeCanvas(256, 256); const g = c.getContext('2d');
    const im = g.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const v = Math.floor(hash(i * 0.37 + k * 911) * 255);
      im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    grainC.push(c);
  }
  vigC = makeCanvas(W / 4, H / 4);
  const vg = vigC.getContext('2d');
  const gr = vg.createRadialGradient(W / 8, H / 8, H / 10, W / 8, H / 8, W / 3.1);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.65, 'rgba(2,4,12,0.28)'); gr.addColorStop(1, 'rgba(2,4,12,0.8)');
  vg.fillStyle = gr; vg.fillRect(0, 0, W / 4, H / 4);
}

export function postProcess(g: any, src: any, t: number, o: { bloom: number; grain: number; vignette: number; grade?: string; gradeA?: number; gradeMode?: string; sat?: number }) {
  initPost();
  // soft bloom (hạ mẫu → phóng to mượt)
  if (o.bloom > 0.01) {
    bloomG.globalCompositeOperation = 'copy';
    bloomG.imageSmoothingQuality = 'medium';
    bloomG.drawImage(src, 0, 0, W / 8, H / 8);
    bloomG2.globalCompositeOperation = 'copy';
    bloomG2.drawImage(bloomC, 0, 0, W / 24, H / 24);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.globalAlpha = o.bloom * 0.55; g.drawImage(bloomC, 0, 0, W, H);
    g.globalAlpha = o.bloom * 0.8; g.drawImage(bloomC2, 0, 0, W, H);
    g.restore();
  }
  // color grading
  if (o.grade && (o.gradeA ?? 0) > 0.005) {
    g.save(); g.globalCompositeOperation = (o.gradeMode as any) || 'soft-light'; g.globalAlpha = o.gradeA!; g.fillStyle = o.grade; g.fillRect(0, 0, W, H); g.restore();
  }
  // vignette
  if (o.vignette > 0) { g.save(); g.globalAlpha = o.vignette; g.imageSmoothingEnabled = true; g.drawImage(vigC, 0, 0, W, H); g.restore(); }
  // film grain
  if (o.grain > 0) {
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = o.grain;
    const f = Math.floor(t * 18);
    const c = grainC[f % 4];
    const ox = Math.floor(hash(f * 1.3) * 256), oy = Math.floor(hash(f * 2.7) * 256);
    for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) g.drawImage(c, x, y);
    g.restore();
  }
}

export { lerp };
