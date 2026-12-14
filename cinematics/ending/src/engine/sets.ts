// Bộ dựng bối cảnh & đạo cụ — mọi thứ vẽ bằng Canvas 2D
import { W, H, hash, rgba, shade, mod, clamp, fbm } from './util';

export function glow(g: any, x: number, y: number, r: number, col: string, a: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}

// ───── kiến trúc ─────
export function drawRoof(g: any, cx: number, y: number, w: number, h: number, col: string, edge = 'rgba(203,213,225,0.35)') {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(cx - w / 2 - 44, y - 22);
  g.quadraticCurveTo(cx - w / 2 + 6, y + 6, cx - w / 2 + 30, y + 6);
  g.lineTo(cx - w * 0.3, y - h);
  g.lineTo(cx + w * 0.3, y - h);
  g.lineTo(cx + w / 2 - 30, y + 6);
  g.quadraticCurveTo(cx + w / 2 - 6, y + 6, cx + w / 2 + 44, y - 22);
  g.quadraticCurveTo(cx + w / 2 + 10, y + 22, cx, y + 20);
  g.quadraticCurveTo(cx - w / 2 - 10, y + 22, cx - w / 2 - 44, y - 22);
  g.closePath(); g.fill();
  g.strokeStyle = edge; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w * 0.3, y - h); g.lineTo(cx + w * 0.3, y - h); g.stroke();
  g.fillStyle = col; g.beginPath(); g.ellipse(cx - w * 0.3 - 4, y - h - 6, 9, 14, -0.3, 0, 7); g.ellipse(cx + w * 0.3 + 4, y - h - 6, 9, 14, 0.3, 0, 7); g.fill();
}

export function drawHall(g: any, x: number, by: number, w: number, h: number, col: string, lit = 0.4, t = 0) {
  g.fillStyle = shade(col, 1.1); g.fillRect(x - w / 2, by - h * 0.5, w, h * 0.5);
  g.fillStyle = shade(col, 0.8); g.fillRect(x - w / 2 - 14, by - 14, w + 28, 14);
  drawRoof(g, x, by - h * 0.5, w + 40, h * 0.42, col);
  drawRoof(g, x, by - h * 0.88, w * 0.62, h * 0.3, shade(col, 0.92));
  // cửa sổ lồng đèn mờ
  for (let i = 0; i < 5; i++) {
    const wx = x - w / 2 + 26 + i * ((w - 52) / 4);
    const fl = 0.7 + 0.3 * Math.sin(t * 3 + i * 2);
    g.fillStyle = `rgba(251,191,36,${0.1 * lit * fl})`; g.fillRect(wx - 9, by - h * 0.4, 18, h * 0.28);
  }
  g.fillStyle = shade(col, 0.6);
  for (let i = 0; i < 6; i++) g.fillRect(x - w / 2 + 8 + i * ((w - 22) / 5), by - h * 0.5, 7, h * 0.5);
}

export function drawPillar(g: any, x: number, by: number, h: number, w: number, o: { broken?: number; t?: number; lit?: string } = {}) {
  const br = o.broken ?? 0;
  const top = by - h * (br ? 1 - br * 0.5 : 1);
  const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  gr.addColorStop(0, '#1a0f16'); gr.addColorStop(0.6, '#3b1c22'); gr.addColorStop(1, '#6b3a3a');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(x - w / 2, by);
  g.lineTo(x - w / 2 + 1, top);
  if (br) { for (let i = 0; i <= 6; i++) g.lineTo(x - w / 2 + (w * i) / 6, top - (i % 2 ? 1 : -0.3) * 14 * hash(i + x)); }
  else g.lineTo(x + w / 2 - 1, top);
  g.lineTo(x + w / 2, by); g.closePath(); g.fill();
  // vết nứt
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.5; g.beginPath();
  let cx = x + (hash(x) - 0.5) * w * 0.5, cy = top + 20;
  g.moveTo(cx, cy);
  for (let i = 0; i < 6; i++) { cx += (hash(x + i) - 0.5) * 10; cy += h * 0.09; g.lineTo(cx, cy); }
  g.stroke();
  g.fillStyle = '#14172a'; g.fillRect(x - w * 0.8, by - 14, w * 1.6, 14); g.fillStyle = 'rgba(203,213,225,0.18)'; g.fillRect(x - w * 0.8, by - 14, w * 1.6, 2);
  g.fillStyle = 'rgba(203,213,225,0.16)'; g.fillRect(x + w / 2 - 4, top, 2.5, by - top - 14);
  if (!br) { g.fillStyle = '#22181c'; g.fillRect(x - w * 0.75, top - 6, w * 1.5, 12); }
  else { // mảnh vỡ rơi
    g.fillStyle = '#2a1519';
    for (let i = 0; i < 4; i++) { const dx = (hash(i + x * 3) - 0.3) * 150; g.beginPath(); g.moveTo(x + dx, by); g.lineTo(x + dx + 12, by - 10 - hash(i) * 14); g.lineTo(x + dx + 26, by); g.fill(); }
  }
}

export function drawFlag(g: any, x: number, topY: number, len: number, t: number, torn = true) {
  g.fillStyle = '#2a1a14'; g.fillRect(x - 3, topY - 10, 6, len + 260);
  const wv = (k: number, y: number) => Math.sin(t * 1.4 + k * 4 + y * 0.012) * (6 + k * 18);
  const w = 130;
  g.beginPath(); g.moveTo(x + 3, topY);
  for (let i = 0; i <= 10; i++) g.lineTo(x + 3 + (w * i) / 10 + wv(i / 10, 0), topY + wv(i / 10, 40) * 0.25 + i * 1.5);
  const bot = topY + len;
  for (let i = 10; i >= 0; i--) {
    const jag = torn ? (hash(i * 3.7 + x) - 0.4) * 46 + (i % 2) * 18 : 0;
    g.lineTo(x + 3 + (w * i) / 10 * (0.9 + 0.1 * (i / 10)) + wv(i / 10, len), bot + jag + wv(i / 10, len) * 0.25);
  }
  g.closePath();
  const gr = g.createLinearGradient(x, topY, x, bot); gr.addColorStop(0, '#7a1a1a'); gr.addColorStop(1, '#2d0d10');
  g.fillStyle = gr; g.fill();
  // rồng vàng sờn
  g.strokeStyle = 'rgba(212,160,23,0.75)'; g.lineWidth = 3.4; g.beginPath();
  for (let i = 0; i <= 14; i++) { const k = i / 14; const px = x + 20 + Math.sin(k * 7) * 30 + k * 20 + wv(k, 0) * 0.5; const py = topY + 14 + k * (len - 40); i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
  g.fillStyle = 'rgba(212,160,23,0.8)'; g.beginPath(); g.arc(x + 28, topY + 22, 5, 0, 7); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(x + 20 + i * 24, topY + 30 + hash(i + x) * (len - 80), 12, 3);
}

export function drawFloor(g: any, y0: number, camX: number, c1 = '#1a2036', c2 = '#0b0f1c', rows = 12, vpY = -400) {
  const gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.fillRect(0, y0, W, H - y0);
  g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.4;
  for (let k = 1; k < rows; k++) { const y = y0 + (H - y0) * Math.pow(k / rows, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const vx = W * 0.5 - camX * 0.9;
  for (let i = -26; i <= 26; i++) {
    const xt = vx + i * 70, k = (H - vpY) / (y0 - vpY);
    g.beginPath(); g.moveTo(xt, y0); g.lineTo(vx + i * 70 * k, H); g.stroke();
  }
  g.strokeStyle = 'rgba(203,213,225,0.07)'; g.beginPath(); g.moveTo(0, y0 + 1); g.lineTo(W, y0 + 1); g.stroke();
  // vết nứt đá
  g.strokeStyle = 'rgba(0,0,0,0.5)';
  for (let i = 0; i < 5; i++) {
    let x = mod(hash(i * 7) * W * 2 - camX, W * 2) - 200, y = y0 + 20 + hash(i * 3) * (H - y0 - 30);
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 7; j++) { x += 20 + hash(i + j) * 30; y += (hash(i * 5 + j) - 0.5) * 22; g.lineTo(x, y); }
    g.stroke();
  }
}

export function drawSteps(g: any, x: number, y: number, w: number, n: number, sh: number, col = '#232842', dir = 1, sd = 12) {
  for (let i = 0; i < n; i++) {
    const yy = y + i * sh, xx = x + dir * i * sd;
    g.fillStyle = shade(col, 1 - i * 0.05); g.fillRect(dir > 0 ? xx : xx - w, yy, w, sh);
    g.fillStyle = 'rgba(203,213,225,0.22)'; g.fillRect(dir > 0 ? xx : xx - w, yy, w, 3);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(dir > 0 ? xx : xx - w, yy + sh - 3, w, 3);
  }
}

export function drawBell(g: any, x: number, y: number, swing: number, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#2a1a14'; g.fillRect(-170, -12, 340, 22);
  g.fillRect(-176, -12, 14, 330); g.fillRect(162, -12, 14, 330);
  g.fillStyle = 'rgba(203,213,225,0.15)'; g.fillRect(-170, -12, 340, 2);
  g.save(); g.rotate(swing);
  g.strokeStyle = '#4a3a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, 46); g.stroke();
  const gr = g.createLinearGradient(-60, 0, 60, 0);
  gr.addColorStop(0, '#5a3d14'); gr.addColorStop(0.35, '#c08a2a'); gr.addColorStop(0.5, '#e6b84a'); gr.addColorStop(1, '#4a300f');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-18, 46); g.quadraticCurveTo(-26, 70, -52, 160); g.quadraticCurveTo(-60, 190, -70, 196); g.lineTo(70, 196); g.quadraticCurveTo(60, 190, 52, 160); g.quadraticCurveTo(26, 70, 18, 46); g.closePath(); g.fill();
  g.fillStyle = '#7a5418'; g.fillRect(-64, 168, 128, 6); g.fillRect(-46, 112, 92, 4);
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(-22, 110, 4, 44, 0.12, 0, 7); g.fill();
  g.fillStyle = '#1a1008'; g.beginPath(); g.ellipse(0, 196, 70, 8, 0, 0, 7); g.fill();
  // chữ khắc mờ
  g.fillStyle = 'rgba(60,35,10,0.6)'; for (let i = 0; i < 5; i++) g.fillRect(-6, 70 + i * 17, 12, 8);
  // vết xước, bụi
  g.strokeStyle = 'rgba(30,20,10,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(24, 120); g.lineTo(34, 150); g.stroke();
  g.restore();
  g.restore();
}

export function drawLantern(g: any, x: number, y: number, t: number, col = '#f59e0b', s = 1, lit = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = '#2a1a14'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, -22); g.stroke();
  const fl = 0.8 + 0.2 * Math.sin(t * 7 + x);
  g.fillStyle = rgba(col, 0.85 * lit); g.beginPath(); g.ellipse(0, 0, 17, 22, 0, 0, 7); g.fill();
  g.fillStyle = '#4a1a14'; g.fillRect(-9, -24, 18, 5); g.fillRect(-9, 19, 18, 5);
  g.restore();
  glow(g, x, y, 130 * s, col, 0.4 * fl * lit);
}

export function drawBrickWall(g: any, x0: number, x1: number, y0: number, y1: number, col = '#2b2330', t = 0, wet = 0.5) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, shade(col, 1.15)); gr.addColorStop(1, shade(col, 0.7));
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5;
  const bh = 26, bw = 64;
  for (let r = 0; r * bh < y1 - y0; r++) {
    const y = y0 + r * bh; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    for (let x = x0 + (r % 2) * (bw / 2); x < x1; x += bw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + bh); g.stroke(); }
  }
  for (let i = 0; i < 40; i++) { const bx = x0 + hash(i * 2) * (x1 - x0), by = y0 + hash(i * 5) * (y1 - y0); g.fillStyle = `rgba(${hash(i) > 0.5 ? '90,100,130' : '0,0,0'},${0.12 * wet})`; g.fillRect(bx, by, bw - 4, bh - 4); }
  // vệt nước chảy
  g.strokeStyle = `rgba(160,180,220,${0.12 * wet})`; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const x = x0 + hash(i * 9) * (x1 - x0); const ys = y0 + hash(i * 4) * 200; const yl = 120 + hash(i) * 260; const k = mod(t * 0.05 + hash(i), 1); g.beginPath(); g.moveTo(x, ys); g.lineTo(x + 2, Math.min(y1, ys + yl * (0.3 + k * 0.7))); g.stroke(); }
}

export function drawLake(g: any, y: number, t: number, top: string, bot: string, moonX: number | null = null, moonA = 0.6, rip = 1) {
  const gr = g.createLinearGradient(0, y, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, y, W, H - y);
  g.strokeStyle = `rgba(203,213,225,${0.08 * rip})`; g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    const yy = y + 6 + Math.pow(i / 26, 1.6) * (H - y);
    g.beginPath();
    for (let x = 0; x <= W; x += 24) { const yv = yy + Math.sin(x * 0.02 + t * 0.9 + i * 1.7) * (1 + i * 0.12); x ? g.lineTo(x, yv) : g.moveTo(x, yv); }
    g.stroke();
  }
  if (moonX !== null) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const yy = y + 4 + i * 11, ww = 90 - i * 3 + Math.sin(t * 1.3 + i) * 14;
      g.fillStyle = `rgba(203,213,225,${moonA * (0.3 - i * 0.012) * (0.6 + 0.4 * Math.sin(t * 2 + i * 1.3))})`;
      g.fillRect(moonX - ww / 2 + Math.sin(t * 0.8 + i) * 8, yy, ww, 3);
    }
    g.restore();
  }
}

export function ripple(g: any, cx: number, cy: number, t: number, t0: number, life = 3, maxR = 90, col = '203,213,225') {
  const a = (t - t0) / life;
  if (a < 0 || a > 1) return;
  for (let k = 0; k < 3; k++) {
    const ak = a - k * 0.12; if (ak < 0) continue;
    g.strokeStyle = `rgba(${col},${0.5 * (1 - ak) * (1 - k * 0.3)})`; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(cx, cy, maxR * ak + 4, (maxR * ak + 4) * 0.28, 0, 0, 7); g.stroke();
  }
}

export function drawKoi(g: any, x: number, y: number, t: number, i: number, glowCol = '#fbbf24', s = 1) {
  const ph = t * 0.6 + i * 2.1;
  const px = x + Math.cos(ph) * 120 * s, py = y + Math.sin(ph * 1.3) * 14 * s;
  const dx = -Math.sin(ph) * 120, ang = dx > 0 ? 0 : Math.PI;
  glow(g, px, py, 44 * s, glowCol, 0.38);
  g.save(); g.translate(px, py); g.scale(1, 0.45); g.rotate(ang);
  g.fillStyle = i % 2 ? '#fb923c' : '#f1f5f9';
  const sw = Math.sin(t * 5 + i) * 5;
  g.beginPath(); g.ellipse(0, 0, 18 * s, 7 * s, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-14 * s, 0); g.lineTo(-30 * s, -8 * s + sw); g.lineTo(-28 * s, 8 * s + sw); g.closePath(); g.fill();
  g.fillStyle = '#7f1d1d'; g.beginPath(); g.ellipse(2 * s, -2 * s, 6 * s, 3 * s, 0, 0, 7); g.fill();
  g.restore();
}

export function drawBoat(g: any, x: number, y: number, t: number, s = 1) {
  g.save(); g.translate(x, y + Math.sin(t * 0.9) * 2.5); g.rotate(Math.sin(t * 0.7) * 0.012); g.scale(s, s);
  const gr = g.createLinearGradient(0, -20, 0, 26); gr.addColorStop(0, '#4a3322'); gr.addColorStop(1, '#1d130c');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-210, -26); g.quadraticCurveTo(-150, 30, -60, 32); g.lineTo(100, 32); g.quadraticCurveTo(190, 26, 250, -34); g.quadraticCurveTo(100, -12, -40, -12); g.quadraticCurveTo(-150, -12, -210, -26); g.closePath(); g.fill();
  g.fillStyle = 'rgba(203,213,225,0.2)'; g.fillRect(-120, -12, 280, 2);
  g.fillStyle = '#2a1b10'; g.fillRect(-30, -22, 90, 8);
  g.restore();
}

export function drawWillow(g: any, x: number, by: number, h: number, t: number, col = '#13261f') {
  g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(x - 10, by); g.quadraticCurveTo(x - 4, by - h * 0.5, x + 8, by - h); g.lineTo(x + 18, by - h); g.quadraticCurveTo(x + 12, by - h * 0.5, x + 12, by); g.fill();
  g.strokeStyle = col; g.lineWidth = 2.2;
  for (let i = 0; i < 28; i++) {
    const sx = x + 10 + (hash(i * 2 + x) - 0.5) * 220, sy = by - h + 10 + hash(i) * 30;
    const L = 120 + hash(i * 3) * 150;
    g.beginPath(); g.moveTo(x + 12, by - h);
    g.quadraticCurveTo(sx, sy, sx + Math.sin(t * 0.8 + i) * 10, sy + L);
    g.stroke();
  }
}

export function drawPagoda(g: any, x: number, by: number, s: number, col: string) {
  g.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    const w = (120 - i * 15) * s, y = by - i * 46 * s;
    g.fillRect(x - w * 0.36, y - 40 * s, w * 0.72, 40 * s);
    drawRoof(g, x, y - 38 * s, w, 14 * s, col, 'rgba(203,213,225,0.15)');
  }
  g.fillRect(x - 2 * s, by - 6 * 46 * s - 40 * s, 4 * s, 36 * s);
}

export function drawBlossomTree(g: any, x: number, by: number, h: number, t: number, a = 1) {
  g.strokeStyle = '#1a1210'; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, by); g.quadraticCurveTo(x - 20, by - h * 0.5, x + 10, by - h * 0.85); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(x, by - h * 0.55); g.quadraticCurveTo(x + 80, by - h * 0.6, x + 150, by - h * 0.8); g.stroke();
  g.beginPath(); g.moveTo(x - 6, by - h * 0.62); g.quadraticCurveTo(x - 80, by - h * 0.7, x - 140, by - h * 0.86); g.stroke();
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 70; i++) {
    const px = x + (hash(i * 3) - 0.5) * 380, py = by - h * (0.7 + hash(i * 5) * 0.35) + (hash(i * 9) - 0.5) * 30;
    g.fillStyle = hash(i) > 0.5 ? 'rgba(249,168,212,0.7)' : 'rgba(253,226,228,0.65)';
    g.beginPath(); g.arc(px + Math.sin(t * 0.6 + i) * 2, py, 6 + hash(i * 7) * 9, 0, 7); g.fill();
  }
  g.restore();
}

// ───── đạo cụ trọng yếu ─────
export function drawHuyetThu(g: any, x: number, y: number, s: number, rot: number, t: number, moon = 0.6) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const w = 280, h = 180;
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(6, h / 2 + 8, w / 2 + 6, 16, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-w / 2, -h / 2);
  for (let i = 0; i <= 14; i++) g.lineTo(-w / 2 + (w * i) / 14, -h / 2 + (hash(i * 3.1) - 0.5) * 6 + Math.sin(i + t * 0.8) * 0.8);
  for (let i = 0; i <= 10; i++) g.lineTo(w / 2 + (hash(i * 1.7) - 0.5) * 7, -h / 2 + (h * i) / 10);
  for (let i = 14; i >= 0; i--) g.lineTo(-w / 2 + (w * i) / 14, h / 2 + (hash(i * 4.4) - 0.5) * 8);
  for (let i = 10; i >= 0; i--) g.lineTo(-w / 2 + (hash(i * 2.3) - 0.5) * 7, -h / 2 + (h * i) / 10);
  g.closePath();
  const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, '#d8c698'); gr.addColorStop(0.5, '#c4ad7a'); gr.addColorStop(1, '#a58b58');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  // vân giấy + ố
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(110,80,40,${0.05 + hash(i) * 0.09})`; g.beginPath(); g.ellipse((hash(i * 3) - 0.5) * w, (hash(i * 7) - 0.5) * h, 20 + hash(i * 5) * 40, 10 + hash(i * 9) * 26, hash(i), 0, 7); g.fill(); }
  // chữ thư pháp máu
  g.strokeStyle = 'rgba(92,16,16,0.85)'; g.lineCap = 'round';
  for (let c = 0; c < 8; c++) {
    const cx = w / 2 - 24 - c * 31;
    const n = 6 + Math.floor(hash(c * 3) * 3);
    for (let r = 0; r < n; r++) {
      const cy = -h / 2 + 18 + r * 19 + (hash(c * 11 + r) - 0.5) * 3;
      g.lineWidth = 1.6 + hash(c + r * 5) * 2;
      g.beginPath(); g.moveTo(cx - 7, cy); g.lineTo(cx + 7, cy + (hash(r + c) - 0.5) * 4);
      if (hash(c * 5 + r) > 0.45) { g.moveTo(cx, cy - 7); g.lineTo(cx + (hash(r) - 0.5) * 6, cy + 7); }
      if (hash(c * 7 + r) > 0.6) { g.moveTo(cx - 5, cy + 5); g.lineTo(cx + 6, cy - 5); }
      g.stroke();
    }
  }
  // vết máu cũ
  for (let i = 0; i < 6; i++) {
    const bx = (hash(i * 13) - 0.5) * w * 0.8, by = (hash(i * 17) - 0.5) * h * 0.8, r = 10 + hash(i * 3) * 28;
    const gg = g.createRadialGradient(bx, by, 0, bx, by, r); gg.addColorStop(0, 'rgba(100,14,14,0.75)'); gg.addColorStop(0.7, 'rgba(120,20,20,0.35)'); gg.addColorStop(1, 'rgba(120,20,20,0)');
    g.fillStyle = gg; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
  }
  // ấn đỏ
  g.fillStyle = 'rgba(153,27,27,0.85)'; g.fillRect(-w / 2 + 28, h / 2 - 54, 30, 30); g.fillStyle = 'rgba(216,198,152,0.8)'; g.fillRect(-w / 2 + 34, h / 2 - 48, 18, 4); g.fillRect(-w / 2 + 40, h / 2 - 48, 3, 18);
  // ánh trăng quét
  const mg = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); mg.addColorStop(0, `rgba(203,213,225,${moon * 0.3})`); mg.addColorStop(0.55, 'rgba(203,213,225,0)');
  g.fillStyle = mg; g.fillRect(-w / 2, -h / 2, w, h);
  g.restore();
  // trục gỗ
  g.fillStyle = '#4a3320'; g.fillRect(-w / 2 - 8, -h / 2 - 8, 16, h + 16); g.fillStyle = '#7a5530'; g.beginPath(); g.arc(-w / 2, -h / 2 - 8, 8, 0, 7); g.arc(-w / 2, h / 2 + 8, 8, 0, 7); g.fill();
  g.restore();
}

export function drawHandkerchief(g: any, x: number, y: number, s: number, rot: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const fl = Math.sin(t * 1.4) * 5;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(4, 64, 100, 14, 0, 0, 7); g.fill();
  g.beginPath();
  g.moveTo(-92, -40); g.quadraticCurveTo(-20, -62 - fl, 90, -50);
  g.quadraticCurveTo(104 + fl, 0, 86, 54);
  g.quadraticCurveTo(10, 70 + fl * 0.5, -96, 52);
  g.quadraticCurveTo(-110, 4, -92, -40); g.closePath();
  const gr = g.createLinearGradient(-90, -50, 90, 60); gr.addColorStop(0, '#f6ebe0'); gr.addColorStop(0.5, '#e9d6c7'); gr.addColorStop(1, '#cdb4a4');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  // nếp gấp lụa
  g.strokeStyle = 'rgba(120,90,70,0.18)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-70, -30); g.quadraticCurveTo(0, 8, 80, 24); g.stroke(); g.beginPath(); g.moveTo(-90, 20); g.quadraticCurveTo(-20, 28, 40, 60); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(-20, -22, 60, 8, 0.15, 0, 7); g.fill();
  // viền chỉ thêu
  g.strokeStyle = 'rgba(190,60,90,0.75)'; g.lineWidth = 1.6; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(-82, -32); g.quadraticCurveTo(-20, -52, 82, -42); g.quadraticCurveTo(94, 0, 78, 46); g.quadraticCurveTo(10, 60, -86, 44); g.quadraticCurveTo(-98, 2, -82, -32); g.stroke(); g.setLineDash([]);
  // hoa thêu
  g.translate(0, 2);
  g.fillStyle = '#2f7d4e'; for (const a of [-0.9, 2.2, 0.4]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(36, 0, 22, 7, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * Math.PI * 2); g.fillStyle = i % 2 ? '#e11d48' : '#be123c'; g.beginPath(); g.ellipse(18, 0, 17, 9, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(253,164,175,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(8, 0); g.lineTo(28, 0); g.stroke(); g.restore(); }
  g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
  g.restore();
  // vết máu nhỏ ở góc
  g.fillStyle = 'rgba(120,20,20,0.5)'; g.beginPath(); g.ellipse(70, 38, 10, 5, 0.3, 0, 7); g.fill();
  g.restore();
}

export function drawBurntNote(g: any, x: number, y: number, rot: number, s: number, t: number, kind = 0) {
  g.save(); g.translate(x, y); g.rotate(rot + Math.sin(t * 1.3 + x) * 0.2); g.scale(s * (0.6 + 0.4 * Math.abs(Math.cos(t * 1.7 + y))), s);
  const w = 54, h = 28;
  g.beginPath(); g.moveTo(-w / 2, -h / 2);
  for (let i = 0; i <= 6; i++) g.lineTo(-w / 2 + (w * i) / 6, -h / 2 + (hash(i + x) > 0.7 ? 5 : 0));
  g.lineTo(w / 2, -h / 2); g.lineTo(w / 2 - (hash(x) > 0.5 ? 12 : 0), h / 2);
  for (let i = 6; i >= 0; i--) g.lineTo(-w / 2 + (w * i) / 6, h / 2 - (hash(i * 2 + y) > 0.55 ? 8 : 0));
  g.closePath();
  g.fillStyle = kind ? '#c9a54a' : '#d4b24a'; g.fill();
  g.strokeStyle = 'rgba(30,10,0,0.8)'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(251,146,60,0.9)'; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = 'rgba(120,53,15,0.8)'; g.fillRect(-14, -4, 28, 2); g.fillRect(-10, 2, 20, 2);
  g.beginPath(); g.arc(0, -h / 2 + 7, 3, 0, 7); g.fill();
  g.restore();
  glow(g, x, y, 30 * s, '#fb923c', 0.25);
}

export function drawGuardHelmet(g: any, x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#a16207'; g.beginPath(); g.ellipse(0, 0, 34, 28, 0, Math.PI, 0); g.lineTo(34, 0); g.lineTo(-34, 0); g.fill();
  g.fillStyle = '#6b4a14'; g.fillRect(-38, -2, 76, 8);
  g.fillStyle = '#d4a017'; g.beginPath(); g.moveTo(-4, -26); g.lineTo(0, -40); g.lineTo(4, -26); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(-10, -16, 9, 3, -0.4, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, -20); g.lineTo(20, -6); g.lineTo(12, 0); g.stroke(); // vết móp
  g.restore();
}

export function drawBrokenShield(g: any, x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#64748b'; g.beginPath(); g.moveTo(-26, -50); g.lineTo(10, -54); g.lineTo(16, -20); g.lineTo(2, -4); g.lineTo(10, 24); g.lineTo(-6, 52); g.lineTo(-30, 46); g.closePath(); g.fill();
  g.fillStyle = '#38bdf8'; g.beginPath(); g.moveTo(-18, -34); g.lineTo(0, -36); g.lineTo(4, -12); g.lineTo(-16, -8); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -36); g.lineTo(-8, -20); g.lineTo(-2, -12); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(-26, -50, 4, 94);
  g.restore();
}

export function drawCrown(g: any, x: number, y: number, s: number, rot: number, t: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(0, 18, 46, 7, 0, 0, 7); g.fill();
  const gr = g.createLinearGradient(-40, 0, 40, 0); gr.addColorStop(0, '#8a6414'); gr.addColorStop(0.5, '#fde68a'); gr.addColorStop(1, '#a87a1a');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-42, 14); g.lineTo(-44, -6); g.lineTo(-28, 4); g.lineTo(-14, -18); g.lineTo(0, 2); g.lineTo(14, -18); g.lineTo(28, 4); g.lineTo(44, -6); g.lineTo(42, 14); g.closePath(); g.fill();
  g.fillStyle = '#b91c1c'; for (const dx of [-26, 0, 26]) { g.beginPath(); g.arc(dx, 7, 4.4, 0, 7); g.fill(); }
  g.fillStyle = '#7a5410'; g.fillRect(-42, 10, 84, 5);
  g.restore();
  const k = 0.5 + 0.5 * Math.sin(t * 1.6);
  glow(g, x + 14 * s, y - 10 * s, 70 * s, '#fde68a', 0.18 + k * 0.22);
  g.save(); g.translate(x + 14 * s, y - 14 * s); g.strokeStyle = `rgba(255,251,220,${0.4 + k * 0.5})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10 * s, 0); g.lineTo(10 * s, 0); g.moveTo(0, -10 * s); g.lineTo(0, 10 * s); g.stroke(); g.restore();
}

export function drawLaptop(g: any, x: number, y: number, s: number, open: number, t: number, glowCol = '#38bdf8') {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#1e293b'; g.beginPath(); g.moveTo(-60, 0); g.lineTo(70, 0); g.lineTo(78, 10); g.lineTo(-52, 10); g.closePath(); g.fill();
  g.fillStyle = '#334155'; g.fillRect(-52, 2, 120, 2);
  // màn hình: open 1 → đứng thẳng; 0 → gập kín
  const ang = open * 1.75;
  g.save(); g.translate(-56, 2); g.transform(1, 0, 0, 1, 0, 0);
  const sh = Math.sin(ang) * 80, sk = -Math.cos(ang) * 28;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(124, 0); g.lineTo(124 + sk, -sh); g.lineTo(sk, -sh); g.closePath();
  g.fillStyle = '#0f172a'; g.fill();
  if (open > 0.1) {
    const sg = g.createLinearGradient(0, -sh, 0, 0); sg.addColorStop(0, rgba(glowCol, 0.5 * open)); sg.addColorStop(1, rgba(glowCol, 0.15 * open));
    g.beginPath(); g.moveTo(8, -4); g.lineTo(116, -4); g.lineTo(116 + sk, -sh + 6); g.lineTo(8 + sk, -sh + 6); g.closePath(); g.fillStyle = sg; g.fill();
    g.fillStyle = rgba('#e0f2fe', 0.5 * open);
    for (let i = 0; i < 6; i++) { const f = i / 6; g.fillRect(16 + sk * (1 - f) * 0.3, -sh * (0.2 + f * 0.7) + 2, 30 + hash(i) * 50, 2.5); }
  }
  g.restore();
  g.restore();
  if (open > 0.05) glow(g, x + 6 * s, y - 40 * s * open, 200 * s, glowCol, 0.3 * open * (0.9 + 0.1 * Math.sin(t * 9)));
}

export function drawFlame(g: any, x: number, y: number, s: number, t: number, c1 = '#a855f7', c2 = '#ef4444', c3 = '#fde68a') {
  g.save(); g.globalCompositeOperation = 'lighter';
  const layers: [string, number, number][] = [[c1, 1, 0.55], [c2, 0.75, 0.75], [c3, 0.4, 0.9]];
  for (const [c, k, a] of layers) {
    for (let i = 0; i < 3; i++) {
      const fl = Math.sin(t * (9 + i * 3) + i * 2) * 4 * s;
      const hgt = (62 + Math.sin(t * 11 + i * 4) * 14) * s * k * (1 - i * 0.18);
      g.fillStyle = rgba(c, a * 0.5);
      g.beginPath(); g.moveTo(x - 14 * s * k, y);
      g.quadraticCurveTo(x - 18 * s * k + fl, y - hgt * 0.5, x + fl * 1.6 + (i - 1) * 4 * s, y - hgt);
      g.quadraticCurveTo(x + 18 * s * k + fl, y - hgt * 0.45, x + 14 * s * k, y);
      g.closePath(); g.fill();
    }
  }
  g.restore();
  glow(g, x, y - 30 * s, 160 * s, c2, 0.35);
}

export function drawTalismanPaper(g: any, x: number, y: number, s: number, t: number, burn: number) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t * 1.1) * 0.03 * (1 - burn * 0.5));
  const w = 54, h = 150, b = burn * h;
  const top = -h / 2;
  g.beginPath(); g.moveTo(-w / 2, top);
  g.lineTo(w / 2, top);
  for (let i = 0; i <= 8; i++) { const yy = top + h - b + (hash(i * 3 + 1) - 0.5) * 10 * (burn > 0 ? 1 : 0); g.lineTo(w / 2 - (w * i) / 8, Math.max(top, yy)); }
  g.closePath();
  g.fillStyle = '#e1c14d'; g.fill();
  g.save(); g.clip();
  g.strokeStyle = '#b91c1c'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const yy = top + 18 + i * 22; g.beginPath(); g.moveTo(-14, yy); g.lineTo(14, yy + (hash(i) - 0.5) * 8); if (hash(i * 4) > 0.4) { g.moveTo(0, yy - 8); g.lineTo(hash(i) * 8 - 4, yy + 8); } g.stroke(); }
  g.fillStyle = 'rgba(30,10,0,0.55)'; g.fillRect(-w / 2, top + h - b - 12, w, 14);
  g.restore();
  g.restore();
  if (burn > 0.02) {
    const fy = y + (h / 2 - b) * s * 1;
    drawFlame(g, x, fy + 6 * s, 0.9 * s, t, '#a855f7', '#ef4444', '#fde68a');
  }
}

export function drawIceRing(g: any, cx: number, cy: number, rx: number, ry: number, k: number, t: number) {
  if (k <= 0) return;
  g.save();
  g.translate(cx, cy);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx * k);
  gr.addColorStop(0, 'rgba(186,230,253,0.5)'); gr.addColorStop(0.85, 'rgba(125,211,252,0.28)'); gr.addColorStop(1, 'rgba(224,242,254,0.7)');
  g.scale(1, ry / rx);
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx * k, 0, 7); g.fill();
  g.strokeStyle = 'rgba(240,249,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, rx * k, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(224,242,254,0.5)'; g.lineWidth = 1.2;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.2; const r = rx * k * (0.5 + hash(i) * 0.5); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); const m = r * 0.6; g.beginPath(); g.moveTo(Math.cos(a) * m, Math.sin(a) * m); g.lineTo(Math.cos(a + 0.3) * (m + 24), Math.sin(a + 0.3) * (m + 24)); g.stroke(); }
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) { const a = hash(i) * 6.28, r = rx * k * hash(i + 4); const tw = Math.max(0, Math.sin(t * 3 + i * 2)); g.fillStyle = `rgba(224,242,254,${0.7 * tw})`; g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * ry / rx, 2.2, 2.2); }
  g.restore();
}

export function drawTerrace(g: any, x0: number, x1: number, y: number, h: number, col = '#1d2740') {
  g.fillStyle = col; g.fillRect(x0, y, x1 - x0, h);
  g.fillStyle = 'rgba(203,213,225,0.2)'; g.fillRect(x0, y, x1 - x0, 3);
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5;
  for (let x = x0; x < x1; x += 70) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.stroke(); }
}

export function drawGrass(g: any, y: number, camX: number, t: number, col = '#1b2a22', dens = 70) {
  g.strokeStyle = col; g.lineWidth = 2;
  for (let i = 0; i < dens; i++) {
    const x = mod(hash(i * 3) * (W + 200) - camX, W + 200) - 100;
    const hh = 10 + hash(i * 7) * 22;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(t * 1.4 + i) * 5, y - hh * 0.6, x + Math.sin(t * 1.4 + i) * 8 + 3, y - hh); g.stroke();
  }
}

export function neonBokeh(g: any, t: number, n: number, y0: number, y1: number, cols: string[], a = 0.35) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = hash(i * 2.2) * W, y = y0 + hash(i * 3.7) * (y1 - y0), r = 14 + hash(i * 5) * 34;
    const fl = 0.7 + 0.3 * Math.sin(t * (1 + hash(i)) + i);
    g.fillStyle = rgba(cols[i % cols.length], a * fl * 0.5);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = rgba(cols[i % cols.length], a * fl); g.lineWidth = 1.2; g.stroke();
  }
  g.restore();
}

export { clamp, fbm };
