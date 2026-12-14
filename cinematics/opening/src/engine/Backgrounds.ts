import { BgId, Shot } from './TimelineData';
import { CamState } from './Camera2D';
import { Vfx } from './VfxEngine';
import { TAU, clamp, hash, easeOut, rgba, makeCanvas, rng, W, H } from './util';

export interface BgCtx { t: number; lt: number; cam: CamState; shot: Shot; kick: number }

export const GROUND: Record<BgId, number> = {
  mountains: 860, seal: 860, rooftop: 900, holo: 900, stage: 880, alley: 900, vault: 900, prison: 900, lake: 880,
  tunnel: 900, river: 880, terrace: 880, palace: 880, moonline: 880, black: 880, orbit: 860, heli: 880,
};
export const FOG: Partial<Record<BgId, { c: string; a: number; y: number }>> = {
  mountains: { c: '#7f97c4', a: 0.22, y: 760 }, rooftop: { c: '#8a6ac0', a: 0.28, y: 760 }, alley: { c: '#c05060', a: 0.3, y: 780 },
  lake: { c: '#9ab4d8', a: 0.5, y: 760 }, river: { c: '#a8c0e8', a: 0.4, y: 760 }, terrace: { c: '#8a9ac8', a: 0.3, y: 800 },
  tunnel: { c: '#c8a870', a: 0.2, y: 800 }, vault: { c: '#9aa0b0', a: 0.18, y: 800 }, moonline: { c: '#a0b0d8', a: 0.4, y: 800 },
  palace: { c: '#d08a50', a: 0.22, y: 800 }, seal: { c: '#6a9ae0', a: 0.3, y: 800 }, prison: { c: '#905060', a: 0.25, y: 800 }, heli: { c: '#b06a40', a: 0.3, y: 760 },
};

const X0 = -2600, X1 = 4600;
const par = (ctx: CanvasRenderingContext2D, cam: CamState, f: number, fn: () => void) => {
  ctx.save();
  ctx.translate((cam.x - W / 2) * (1 - f), (cam.y - H / 2) * (1 - f));
  fn();
  ctx.restore();
};
function sky(ctx: CanvasRenderingContext2D, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, -400, 0, 1150);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  ctx.fillRect(X0, -1800, X1 - X0, 3600);
}
function stars(ctx: CanvasRenderingContext2D, t: number, n: number, seed: number, ymax = 700) {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * (0.6 + hash(i + seed) * 2) + i));
    const s = 1 + hash(i + seed + 40) * 1.8;
    ctx.fillRect(X0 * 0.4 + hash(i + seed) * 4800, -300 + hash(i + seed + 9) * ymax, s, s);
  }
  ctx.globalAlpha = 1;
}
function moon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, halo = '#9fb8e8') {
  Vfx.glow(ctx, x, y, r * 3.2, halo, 0.5);
  Vfx.glow(ctx, x, y, r * 1.7, '#e8f0ff', 0.35);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#dfe6f2'); g.addColorStop(1, '#b4c0d6');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120,135,165,.22)';
  for (let i = 0; i < 14; i++) { const a = hash(i) * TAU, d = hash(i + 3) * r * 0.8; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.04 + hash(i + 7) * 0.12), 0, TAU); ctx.fill(); }
}
function ridge(ctx: CanvasRenderingContext2D, seed: number, baseY: number, amp: number, col: string, f = 0.0042, sharp = true) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(X0, 1400);
  for (let x = X0; x <= X1; x += 28) {
    let h: number;
    if (sharp) h = (1 - Math.abs(Math.sin(x * f + seed))) * 0.55 + (1 - Math.abs(Math.sin(x * f * 2.7 + seed * 1.7))) * 0.3 + Math.sin(x * f * 6 + seed) * 0.05 + 0.1;
    else h = 0.5 + 0.5 * (Math.sin(x * f + seed) * 0.6 + Math.sin(x * f * 2.3 + seed * 2) * 0.4);
    ctx.lineTo(x, baseY - amp * h * h * 1.4);
  }
  ctx.lineTo(X1, 1400);
  ctx.closePath();
  ctx.fill();
}
function skyline(ctx: CanvasRenderingContext2D, t: number, seed: number, baseY: number, hMin: number, hMax: number, body: string, wins: string[], density = 0.35) {
  let x = -1800, i = 0;
  while (x < 3800) {
    const w = 70 + hash(seed + i) * 120, h = hMin + hash(seed + i + 50) * (hMax - hMin);
    ctx.fillStyle = body;
    ctx.fillRect(x, baseY - h, w, h + 400);
    for (let wy = baseY - h + 16; wy < baseY - 10; wy += 24) {
      for (let wx = x + 9; wx < x + w - 12; wx += 20) {
        const hh = hash(seed + i * 31 + wx * 0.131 + wy * 0.071);
        if (hh < density) {
          ctx.fillStyle = rgba(wins[Math.floor(hh * 977) % wins.length], 0.55 + 0.4 * Math.sin(t * 0.5 + hh * 90));
          ctx.fillRect(wx, wy, 9, 11);
        }
      }
    }
    x += w + hash(seed + i + 8) * 14;
    i++;
  }
}
function neonSign(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, t: number, seed: number) {
  const fl = hash(Math.floor(t * 9) + seed) > 0.12 ? 1 : 0.35;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = c; ctx.shadowBlur = 26;
  ctx.strokeStyle = rgba(c, 0.95 * fl); ctx.lineWidth = 5;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w * 0.2, y + h * 0.3); ctx.lineTo(x + w * 0.8, y + h * 0.3); ctx.moveTo(x + w * 0.2, y + h * 0.7); ctx.lineTo(x + w * 0.65, y + h * 0.7); ctx.stroke();
  ctx.restore();
  Vfx.glow(ctx, x + w / 2, y + h / 2, w * 1.1, c, 0.25 * fl);
}
function floorPlane(ctx: CanvasRenderingContext2D, y0: number, top: string, bot: string) {
  const g = ctx.createLinearGradient(0, y0, 0, y0 + 420);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(X0, y0, X1 - X0, 1400);
}
function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, seed = 0) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const k = 1 + Math.sin(t * 11 + seed + i * 2) * 0.16;
    const g = ctx.createRadialGradient(x, y - 18 * s, 0, x, y - 18 * s, 50 * s * k * (1 - i * 0.25));
    g.addColorStop(0, i === 2 ? 'rgba(255,240,180,.95)' : 'rgba(255,170,60,.75)'); g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 20 * s * k, 22 * s * (1 - i * 0.2), 46 * s * k, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  Vfx.glow(ctx, x, y - 30 * s, 160 * s, '#ff7a2a', 0.4);
}
function pagodaRoof(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, h: number, col: string, trim: string) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 - 40, y + h * 0.15);
  ctx.quadraticCurveTo(cx - w * 0.3, y + h * 0.3, cx, y - h);
  ctx.quadraticCurveTo(cx + w * 0.3, y + h * 0.3, cx + w / 2 + 40, y + h * 0.15);
  ctx.lineTo(cx + w / 2, y + h * 0.35); ctx.lineTo(cx - w / 2, y + h * 0.35);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - w / 2 - 40, y + h * 0.15); ctx.quadraticCurveTo(cx - w * 0.3, y + h * 0.3, cx, y - h); ctx.quadraticCurveTo(cx + w * 0.3, y + h * 0.3, cx + w / 2 + 40, y + h * 0.15); ctx.stroke();
}
function palaceBuilding(ctx: CanvasRenderingContext2D, cx: number, baseY: number, sc: number, t: number, lit = 1) {
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(sc, sc);
  // thân
  ctx.fillStyle = '#2a0c14'; ctx.fillRect(-520, -330, 1040, 330);
  ctx.fillStyle = '#4a1018'; ctx.fillRect(-460, -300, 920, 300);
  // cột đỏ
  for (let i = -4; i <= 4; i++) { const g = ctx.createLinearGradient(i * 100 - 18, 0, i * 100 + 18, 0); g.addColorStop(0, '#6a0e14'); g.addColorStop(0.5, '#c0262c'); g.addColorStop(1, '#5a0a10'); ctx.fillStyle = g; ctx.fillRect(i * 100 - 18, -300, 36, 300); ctx.fillStyle = '#e8b82a'; ctx.fillRect(i * 100 - 22, -306, 44, 10); ctx.fillRect(i * 100 - 22, -14, 44, 14); }
  // cửa sáng
  for (let i = -3; i <= 3; i++) { if (i % 2 === 0) continue; ctx.fillStyle = rgba('#ffb04a', 0.5 * lit + 0.1 * Math.sin(t * 6 + i)); ctx.fillRect(i * 100 - 36, -250, 72, 240); }
  // mái tầng
  pagodaRoof(ctx, 0, -330, 1040, 120, '#1a0a10', '#e8b82a');
  pagodaRoof(ctx, 0, -470, 700, 110, '#1a0a10', '#e8b82a');
  pagodaRoof(ctx, 0, -590, 380, 100, '#1a0a10', '#e8b82a');
  ctx.fillStyle = '#e8b82a'; ctx.beginPath(); ctx.arc(0, -700, 14, 0, TAU); ctx.fill();
  // biển
  ctx.fillStyle = '#c8a020'; ctx.fillRect(-120, -400, 240, 40); ctx.fillStyle = '#4a0a10'; ctx.fillRect(-110, -392, 220, 24);
  ctx.restore();
}

let sealCv: HTMLCanvasElement | null = null;
function getSeal() {
  if (sealCv) return sealCv;
  const c = makeCanvas(560, 620); const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(40, 100, 520, 580);
  gr.addColorStop(0, '#d79a52'); gr.addColorStop(0.5, '#7a4a1e'); gr.addColorStop(1, '#c58a42');
  g.fillStyle = gr; g.beginPath(); g.roundRect(40, 110, 480, 480, 28); g.fill();
  g.beginPath(); g.roundRect(190, 20, 180, 110, 26); g.fill(); // núm ấn
  g.fillStyle = '#5a3414'; g.beginPath(); g.arc(280, 70, 26, 0, TAU); g.fill();
  g.strokeStyle = '#3a200c'; g.lineWidth = 10; g.strokeRect(70, 140, 420, 420);
  g.strokeStyle = '#f0c070'; g.lineWidth = 3; g.strokeRect(86, 156, 388, 388);
  g.fillStyle = '#3a200c';
  for (let i = 0; i < 20; i++) { g.fillRect(100 + i * 18.5, 166, 10, 8); g.fillRect(100 + i * 18.5, 526, 10, 8); g.fillRect(96, 180 + i * 17, 8, 10); g.fillRect(456, 180 + i * 17, 8, 10); }
  g.save(); g.translate(280, 350);
  g.strokeStyle = '#f0c070'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.rotate((i * TAU) / 8); g.fillStyle = i % 2 ? '#3a200c' : '#e8b060'; g.beginPath(); g.ellipse(0, -90, 24, 62, 0, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = '#c0262c'; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.fill();
  g.fillStyle = '#ffe9a0'; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(22, 0, 0, 26); g.quadraticCurveTo(-22, 0, 0, -26); g.fill();
  g.restore();
  const r = rng(5); g.fillStyle = 'rgba(60,140,100,.3)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(50 + r() * 460, 120 + r() * 460, 4 + r() * 14, 0, TAU); g.fill(); }
  sealCv = c;
  return c;
}
const crackSegs = (() => {
  const r = rng(11); const arr: [number, number][][] = [];
  for (let k = 0; k < 9; k++) { let a = (k / 9) * TAU + r() * 0.4, x = 0, y = 0; const pts: [number, number][] = [[0, 0]]; for (let i = 0; i < 9; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 34; y += Math.sin(a) * 34; pts.push([x, y]); } arr.push(pts); }
  return arr;
})();

/* ===================== VẼ NỀN ===================== */
export function drawBackground(ctx: CanvasRenderingContext2D, bg: BgId, o: BgCtx) {
  const { t, cam, shot } = o;
  switch (bg) {
    case 'mountains': {
      sky(ctx, [[0, '#04081a'], [0.45, '#0e1a3a'], [0.75, '#2a3c66'], [1, '#4a5c88']]);
      par(ctx, cam, 0.1, () => { stars(ctx, t, 150, 3, 520); });
      par(ctx, cam, 0.18, () => { moon(ctx, 1230, 300, 270); });
      // dải mây bạc
      par(ctx, cam, 0.22, () => { ctx.fillStyle = 'rgba(190,205,235,.12)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(((hash(i) * 3000 + t * 12 * (1 + hash(i + 2))) % 3600) - 800, 220 + hash(i + 4) * 380, 340, 22, 0, 0, TAU); ctx.fill(); } });
      const cols = ['#6a7ea8', '#4a5e88', '#34466e', '#202e50', '#0e1630'];
      [0.28, 0.4, 0.55, 0.75, 1.0].forEach((f, i) => par(ctx, cam, f, () => ridge(ctx, 3 + i * 2.1, 700 + i * 70, 420 - i * 30, cols[i], 0.0036 + i * 0.0006)));
      break;
    }
    case 'seal': {
      sky(ctx, [[0, '#02040a'], [1, '#0a1220']]);
      const seal = getSeal();
      const age = t - 9.6;
      const p = clamp((t - 8) / 1.6);
      const pulse = 0.6 + o.kick * 0.4;
      Vfx.glow(ctx, 960, 560, 620, '#3a7ae0', 0.25 * pulse);
      ctx.fillStyle = '#05080e'; ctx.fillRect(X0, 880, X1 - X0, 700);
      if (age < 0) {
        ctx.drawImage(seal, 960 - 280, 560 - 310);
        if (p > 0) {
          ctx.save(); ctx.translate(960, 560); ctx.lineJoin = 'round';
          crackSegs.forEach((c, k) => {
            const n = Math.floor(p * (c.length - 1)) + 1;
            ctx.beginPath(); ctx.strokeStyle = '#120804'; ctx.lineWidth = 5; c.slice(0, n + 1).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
            ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = k % 2 ? rgba('#4aa8ff', p) : rgba('#ffd24a', p); ctx.lineWidth = 2; ctx.shadowColor = '#7ac8ff'; ctx.shadowBlur = 14;
            ctx.beginPath(); c.slice(0, n + 1).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
          });
          ctx.restore();
          Vfx.glow(ctx, 960, 560, 220 * p, '#ffd24a', 0.5 * p);
        }
      } else {
        const d = easeOut(age / 1.3) * 340, ang = easeOut(age / 1.6) * 0.45, fall = age * age * 30;
        // luồng khí lam-vàng bùng phát
        const w = 90 + easeOut(age / 1.2) * 460;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        let g = ctx.createLinearGradient(960 - w, 0, 960, 0); g.addColorStop(0, 'rgba(40,120,255,0)'); g.addColorStop(1, 'rgba(120,200,255,.95)');
        ctx.fillStyle = g; ctx.fillRect(960 - w, -1600, w, 3200);
        g = ctx.createLinearGradient(960, 0, 960 + w, 0); g.addColorStop(0, 'rgba(255,220,100,.95)'); g.addColorStop(1, 'rgba(255,150,20,0)');
        ctx.fillStyle = g; ctx.fillRect(960, -1600, w, 3200);
        for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + t * 0.25; ctx.fillStyle = i % 2 ? 'rgba(255,215,110,.10)' : 'rgba(110,190,255,.10)'; ctx.beginPath(); ctx.moveTo(960, 560); ctx.lineTo(960 + Math.cos(a - 0.05) * 2200, 560 + Math.sin(a - 0.05) * 2200); ctx.lineTo(960 + Math.cos(a + 0.05) * 2200, 560 + Math.sin(a + 0.05) * 2200); ctx.fill(); }
        ctx.restore();
        Vfx.glow(ctx, 960, 560, 700, '#ffe08a', 0.45);
        ctx.save(); ctx.translate(960 - d, 560 + fall); ctx.rotate(-ang); ctx.drawImage(seal, 0, 0, 280, 620, -280, -310, 280, 620); ctx.restore();
        ctx.save(); ctx.translate(960 + d, 560 + fall); ctx.rotate(ang); ctx.drawImage(seal, 280, 0, 280, 620, 0, -310, 280, 620); ctx.restore();
      }
      break;
    }
    case 'rooftop': {
      sky(ctx, [[0, '#0a0618'], [0.4, '#241040'], [0.62, '#4a1a5a'], [1, '#14081e']]);
      par(ctx, cam, 0.1, () => stars(ctx, t, 60, 17, 400));
      par(ctx, cam, 0.3, () => skyline(ctx, t, 5, 760, 160, 520, '#1c1238', ['#ffcc66', '#66e0ff', '#ff6aa8'], 0.28));
      par(ctx, cam, 0.55, () => {
        skyline(ctx, t, 21, 840, 220, 640, '#0e0824', ['#ffd070', '#ff4a9a', '#4ad0ff'], 0.3);
        neonSign(ctx, 520, 360, 120, 220, '#ff3a8a', t, 1); neonSign(ctx, 1480, 300, 140, 260, '#3ad0ff', t, 2); neonSign(ctx, 2200, 380, 110, 200, '#ffd02a', t, 3);
      });
      par(ctx, cam, 0.75, () => { ctx.fillStyle = '#080618'; ctx.fillRect(1500, 520, 40, 400); ctx.fillRect(1470, 500, 100, 24); ctx.fillStyle = rgba('#ff2a2a', 0.5 + 0.5 * Math.sin(t * 4)); ctx.beginPath(); ctx.arc(1520, 500, 8, 0, TAU); ctx.fill(); });
      // lan can
      ctx.fillStyle = '#120c28'; ctx.fillRect(X0, 800, X1 - X0, 110);
      ctx.strokeStyle = '#3a2a60'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X0, 800); ctx.lineTo(X1, 800); ctx.stroke();
      ctx.fillStyle = '#1e1640'; for (let x = -1800; x < 3800; x += 120) ctx.fillRect(x, 800, 8, 110);
      Vfx.puddles(ctx, t, { y0: 830, y1: 1300, neon: [{ x: 520, c: '#ff3a8a', w: 200 }, { x: 1480, c: '#3ad0ff', w: 220 }, { x: 960, c: '#ffd02a', w: 160 }, { x: 2200, c: '#ffd02a', w: 160 }], base: '#0c0a1e' });
      break;
    }
    case 'holo': {
      sky(ctx, [[0, '#04101a'], [1, '#08202e']]);
      ctx.strokeStyle = 'rgba(60,200,255,.12)'; ctx.lineWidth = 1;
      par(ctx, cam, 0.8, () => { for (let x = -1500; x < 3600; x += 90) { ctx.beginPath(); ctx.moveTo(x, -400); ctx.lineTo(x, 860); ctx.stroke(); } for (let y = -400; y < 860; y += 90) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); } });
      // máy chủ
      par(ctx, cam, 0.9, () => { for (let i = 0; i < 10; i++) { ctx.fillStyle = '#0a1a28'; ctx.fillRect(-300 + i * 260, 160, 180, 700); for (let k = 0; k < 20; k++) { ctx.fillStyle = rgba(hash(i * 20 + k) > 0.5 ? '#3ad0ff' : '#ffd02a', 0.5 + 0.5 * Math.sin(t * (2 + hash(k)) + k)); ctx.fillRect(-290 + i * 260, 180 + k * 32, 8, 5); ctx.fillRect(-276 + i * 260, 180 + k * 32, 30 + hash(i + k) * 90, 3); } } });
      Vfx.puddles(ctx, t, { y0: 850, y1: 1300, neon: [{ x: 1250, c: '#3ad0ff', w: 520 }], base: '#06141e', ripple: 0 });
      // bản đồ hologram
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const cx = 1250, cy = 800, fl = 0.85 + 0.15 * Math.sin(t * 17);
      Vfx.glow(ctx, cx, cy - 120, 520, '#2ac8ff', 0.28 * fl);
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba('#5ae0ff', 0.55 - i * 0.1); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 330 - i * 70, 82 - i * 17, 0, 0, TAU); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.4; ctx.strokeStyle = 'rgba(90,224,255,.3)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 330, cy + Math.sin(a) * 82); ctx.stroke(); }
      const clans: [string, string][] = [['HỌ NGÔ', '#38a8ff'], ['HỌ TRIỆU', '#ffcc33'], ['HỌ ĐÌNH', '#2fe0a0'], ['HỌ PHÓ', '#f0b43a'], ['HỌ CHÂU', '#ff4a2a'], ['HỌ HỨA', '#b0203a']];
      clans.forEach(([n, c], i) => {
        const a = (i / 6) * TAU - 0.5, px = cx + Math.cos(a) * 250, py = cy + Math.sin(a) * 62, hh = 120 + Math.sin(t * 2 + i) * 14;
        const g = ctx.createLinearGradient(0, py, 0, py - hh); g.addColorStop(0, rgba(c, 0.8)); g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g; ctx.fillRect(px - 10, py - hh, 20, hh);
        ctx.fillStyle = rgba(c, 0.9); ctx.beginPath(); ctx.ellipse(px, py, 22, 6, 0, 0, TAU); ctx.fill();
        ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(c, 1); ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.fillText(n, px, py - hh - 12);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = rgba(c, 0.6); ctx.beginPath(); ctx.moveTo(px, py - hh - 4); ctx.lineTo(cx, cy - 190); ctx.stroke();
      });
      ctx.fillStyle = 'rgba(90,224,255,.9)'; ctx.font = 'bold 26px "Segoe UI", Arial'; ctx.fillText('LỤC ĐẠI GIA TỘC', cx, cy - 215);
      ctx.restore();
      break;
    }
    case 'stage': {
      const c = shot.tint ?? '#38a8ff';
      sky(ctx, [[0, '#04060e'], [1, '#0a0e1c']]);
      const pulse = 0.7 + o.kick * 0.5;
      Vfx.glow(ctx, cam.x, 600, 1000, c, 0.4 * pulse);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.2 + Math.sin(t * 0.4 + i) * 0.05; ctx.fillStyle = rgba(c, 0.06); ctx.beginPath(); ctx.moveTo(cam.x, 0); ctx.lineTo(cam.x + Math.cos(a - 0.04) * 1800, Math.sin(a - 0.04) * -1800 + 880); ctx.lineTo(cam.x + Math.cos(a + 0.04) * 1800, Math.sin(a + 0.04) * -1800 + 880); ctx.fill(); }
      ctx.restore();
      Vfx.puddles(ctx, t, { y0: 850, y1: 1300, neon: [{ x: cam.x, c, w: 600 }], base: '#080c18', ripple: 6 });
      break;
    }
    case 'alley': {
      sky(ctx, [[0, '#14040c'], [0.5, '#2a0a1a'], [1, '#0a0208']]);
      par(ctx, cam, 0.35, () => skyline(ctx, t, 31, 760, 260, 620, '#1a0610', ['#ff5a5a', '#ffb04a'], 0.22));
      par(ctx, cam, 0.7, () => {
        ctx.fillStyle = '#240a14'; ctx.fillRect(X0, 140, X1 - X0, 700);
        ctx.fillStyle = '#3a1020';
        for (let y = 140; y < 840; y += 30) for (let x = -1800 + ((y / 30) % 2) * 45; x < 3800; x += 90) { if (hash(x * 0.1 + y) > 0.55) { ctx.fillStyle = hash(x + y * 3) > 0.5 ? '#3a1020' : '#2e0c1a'; ctx.fillRect(x + 2, y + 2, 86, 26); } }
        neonSign(ctx, 400, 320, 150, 100, '#ff2a4a', t, 4); neonSign(ctx, 1300, 280, 180, 120, '#ff7a2a', t, 5); neonSign(ctx, 2100, 340, 140, 100, '#ff2a4a', t, 6);
        for (let i = 0; i < 12; i++) { const x = -400 + i * 380; ctx.strokeStyle = '#1a0610'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 140); ctx.lineTo(x, 200 + Math.sin(t * 1.5 + i) * 4); ctx.stroke(); ctx.fillStyle = '#c0182a'; ctx.beginPath(); ctx.ellipse(x, 230 + Math.sin(t * 1.5 + i) * 4, 22, 30, 0, 0, TAU); ctx.fill(); Vfx.glow(ctx, x, 230, 120, '#ff3a3a', 0.45); }
      });
      ctx.fillStyle = '#12040a'; ctx.fillRect(X0, 820, X1 - X0, 100);
      Vfx.puddles(ctx, t, { y0: 840, y1: 1300, neon: [{ x: 400, c: '#ff2a4a', w: 200 }, { x: 1300, c: '#ff7a2a', w: 240 }, { x: 2100, c: '#ff2a4a', w: 200 }, { x: 800, c: '#ff3a3a', w: 120 }], base: '#18060e' });
      break;
    }
    case 'vault': {
      sky(ctx, [[0, '#0c0e14'], [1, '#14181f']]);
      par(ctx, cam, 0.8, () => {
        ctx.fillStyle = '#1c222c'; ctx.fillRect(X0, 80, X1 - X0, 760);
        for (let x = -1800; x < 3800; x += 260) {
          ctx.fillStyle = '#242c38'; ctx.fillRect(x, 100, 250, 720); ctx.strokeStyle = '#0a0c10'; ctx.lineWidth = 3; ctx.strokeRect(x, 100, 250, 720);
          ctx.fillStyle = '#10141a'; for (const [rx, ry] of [[12, 112], [226, 112], [12, 796], [226, 796]]) { ctx.beginPath(); ctx.arc(x + rx, ry, 5, 0, TAU); ctx.fill(); }
        }
        ctx.fillStyle = '#3a4252'; ctx.fillRect(X0, 230, X1 - X0, 26); ctx.fillRect(X0, 290, X1 - X0, 14); ctx.fillStyle = '#566074'; ctx.fillRect(X0, 232, X1 - X0, 5);
        for (let x = -1700; x < 3800; x += 520) { ctx.fillStyle = '#e8e4c8'; ctx.fillRect(x - 40, 140, 80, 14); Vfx.glow(ctx, x, 170, 260, '#ffe6a0', 0.35); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,.06)'; ctx.beginPath(); ctx.moveTo(x - 30, 154); ctx.lineTo(x + 30, 154); ctx.lineTo(x + 200, 830); ctx.lineTo(x - 200, 830); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = '#d4a020'; for (let x = -1700; x < 3800; x += 520) { ctx.fillRect(x - 100 + 260, 700, 200, 120); ctx.strokeStyle = '#6a4a10'; ctx.strokeRect(x - 100 + 260, 700, 200, 120); }
      });
      floorPlane(ctx, 840, '#1c212a', '#07090c');
      ctx.strokeStyle = 'rgba(160,180,210,.12)'; ctx.lineWidth = 2; for (let x = -1800; x < 3800; x += 140) { ctx.beginPath(); ctx.moveTo(x, 860); ctx.lineTo(x - (x - cam.x) * 0.5, 1300); ctx.stroke(); }
      Vfx.puddles(ctx, t, { y0: 900, y1: 1300, neon: [{ x: 700, c: '#ffe6a0', w: 240 }, { x: 1700, c: '#ffe6a0', w: 240 }], base: 'rgba(8,10,14,0.6)', ripple: 5 });
      break;
    }
    case 'prison': {
      sky(ctx, [[0, '#0a0408'], [1, '#14080e']]);
      par(ctx, cam, 0.9, () => { ctx.fillStyle = '#1e0c14'; ctx.fillRect(X0, 0, X1 - X0, 880); for (let y = 0; y < 880; y += 34) for (let x = -1800 + (y / 34 % 2) * 40; x < 3800; x += 80) { ctx.fillStyle = hash(x + y * 7) > 0.5 ? '#2a1019' : '#220c14'; ctx.fillRect(x + 2, y + 2, 76, 30); } });
      Vfx.glow(ctx, 960, 200, 700, '#a01830', 0.4 + 0.1 * Math.sin(t * 7));
      ctx.fillStyle = '#0a0408'; ctx.fillRect(X0, 880, X1 - X0, 600);
      break;
    }
    case 'lake': {
      sky(ctx, [[0, '#050a1a'], [0.5, '#12203c'], [0.62, '#2a3a5a'], [1, '#0a1220']]);
      par(ctx, cam, 0.1, () => stars(ctx, t, 90, 29, 460));
      par(ctx, cam, 0.2, () => moon(ctx, 1320, 270, 170));
      par(ctx, cam, 0.35, () => ridge(ctx, 8, 700, 180, '#1a2640', 0.0035, false));
      par(ctx, cam, 0.55, () => ridge(ctx, 14, 720, 110, '#101a30', 0.005, false));
      // mặt hồ
      const g = ctx.createLinearGradient(0, 680, 0, 880); g.addColorStop(0, '#16243e'); g.addColorStop(1, '#070d1a');
      ctx.fillStyle = g; ctx.fillRect(X0, 680, X1 - X0, 260);
      par(ctx, cam, 0.2, () => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let y = 700; y < 900; y += 6) { ctx.fillStyle = rgba('#dfe8ff', 0.28 * (1 - (y - 700) / 220) * (0.6 + 0.4 * Math.sin(y * 0.5 + t * 3))); ctx.fillRect(1320 - 70 + Math.sin(y * 0.2 + t * 1.5) * 12, y, 140 - (y - 700) * 0.2, 3); } ctx.restore(); });
      par(ctx, cam, 0.7, () => { ctx.fillStyle = '#060a14'; ctx.beginPath(); ctx.moveTo(300, 730); ctx.quadraticCurveTo(420, 780, 560, 730); ctx.lineTo(540, 746); ctx.lineTo(320, 746); ctx.fill(); ctx.fillRect(430, 690, 4, 44); });
      // bến gỗ
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(X0, 850, X1 - X0, 600);
      ctx.fillStyle = '#3a2418'; ctx.fillRect(X0, 850, X1 - X0, 16);
      ctx.strokeStyle = '#140a06'; ctx.lineWidth = 3; for (let x = -1800; x < 3800; x += 110) { ctx.beginPath(); ctx.moveTo(x, 866); ctx.lineTo(x - (x - cam.x) * 0.3, 1300); ctx.stroke(); }
      break;
    }
    case 'tunnel': {
      sky(ctx, [[0, '#0e0c0a'], [1, '#1a1612']]);
      par(ctx, cam, 0.85, () => {
        ctx.fillStyle = '#26221e'; ctx.fillRect(X0, 0, X1 - X0, 880);
        for (let x = -1800; x < 3800; x += 480) {
          ctx.fillStyle = '#3a342c'; ctx.beginPath(); ctx.moveTo(x - 220, 880); ctx.lineTo(x - 220, 300); ctx.quadraticCurveTo(x, 40, x + 220, 300); ctx.lineTo(x + 220, 880); ctx.lineTo(x + 170, 880); ctx.lineTo(x + 170, 310); ctx.quadraticCurveTo(x, 110, x - 170, 310); ctx.lineTo(x - 170, 880); ctx.fill();
          ctx.fillStyle = '#12100e'; ctx.fillRect(x - 170, 330, 340, 550);
          ctx.fillStyle = '#fff2c0'; ctx.fillRect(x - 24, 230, 48, 12); Vfx.glow(ctx, x, 250, 240, '#ffc860', 0.45);
        }
        ctx.fillStyle = '#4a4036'; ctx.fillRect(X0, 190, X1 - X0, 20); ctx.fillRect(X0, 230, X1 - X0, 10);
      });
      floorPlane(ctx, 860, '#1e1a16', '#07060a');
      Vfx.puddles(ctx, t, { y0: 900, y1: 1300, neon: [{ x: 700, c: '#ffc860', w: 240 }, { x: 1180, c: '#ffc860', w: 240 }, { x: 1660, c: '#ffc860', w: 240 }], base: 'rgba(10,8,6,.6)', ripple: 6 });
      break;
    }
    case 'river': {
      sky(ctx, [[0, '#060a14'], [0.55, '#16223a'], [1, '#2a3a58']]);
      par(ctx, cam, 0.1, () => { stars(ctx, t, 50, 41, 360); Vfx.glow(ctx, 1500, 240, 420, '#8aa0d0', 0.4); ctx.fillStyle = 'rgba(210,225,255,.85)'; ctx.beginPath(); ctx.arc(1500, 240, 78, 0, TAU); ctx.fill(); });
      par(ctx, cam, 0.3, () => ridge(ctx, 21, 700, 360, '#2a3a5c', 0.004));
      par(ctx, cam, 0.5, () => ridge(ctx, 33, 740, 260, '#16223c', 0.005));
      const g = ctx.createLinearGradient(0, 700, 0, 860); g.addColorStop(0, '#0e1a30'); g.addColorStop(1, '#050a14'); ctx.fillStyle = g; ctx.fillRect(X0, 700, X1 - X0, 200);
      par(ctx, cam, 0.5, () => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let y = 710; y < 850; y += 8) { ctx.fillStyle = rgba('#a0b8e8', 0.22 * (1 - (y - 710) / 150)); ctx.fillRect(1500 - 60 + Math.sin(y * 0.3 + t * 2) * 14, y, 120, 3); } ctx.restore(); });
      // bờ tuyết
      ctx.fillStyle = '#c8d4ea'; ctx.beginPath(); ctx.moveTo(X0, 880); for (let x = X0; x < X1; x += 40) ctx.lineTo(x, 850 + Math.sin(x * 0.01) * 8 + Math.sin(x * 0.037) * 4); ctx.lineTo(X1, 1400); ctx.lineTo(X0, 1400); ctx.fill();
      const sg = ctx.createLinearGradient(0, 850, 0, 1100); sg.addColorStop(0, 'rgba(60,80,130,.55)'); sg.addColorStop(1, 'rgba(10,14,30,.95)'); ctx.fillStyle = sg; ctx.fillRect(X0, 850, X1 - X0, 700);
      par(ctx, cam, 0.9, () => { ctx.strokeStyle = '#080c18'; ctx.lineWidth = 8; ctx.lineCap = 'round'; for (const x of [100, 1750, 2500]) { ctx.beginPath(); ctx.moveTo(x, 860); ctx.quadraticCurveTo(x - 20, 600, x + 10, 420); ctx.moveTo(x - 10, 650); ctx.lineTo(x - 90, 540); ctx.moveTo(x + 5, 520); ctx.lineTo(x + 80, 440); ctx.stroke(); } });
      break;
    }
    case 'terrace': {
      const c = shot.tint ?? '#6a7ac8';
      sky(ctx, [[0, '#05060e'], [0.6, '#10142a'], [1, '#1a1a30']]);
      Vfx.glow(ctx, cam.x, 360, 900, c, 0.28);
      par(ctx, cam, 0.15, () => stars(ctx, t, 60, 51, 400));
      par(ctx, cam, 0.35, () => ridge(ctx, 61, 720, 330, 'rgba(20,24,48,.95)', 0.004));
      par(ctx, cam, 0.85, () => {
        for (let x = -1500; x < 3500; x += 640) {
          const g = ctx.createLinearGradient(x - 40, 0, x + 40, 0); g.addColorStop(0, '#242a3c'); g.addColorStop(0.5, '#4a5272'); g.addColorStop(1, '#1a1e2c');
          ctx.fillStyle = g; ctx.fillRect(x - 40, 200, 80, 680); ctx.fillStyle = '#5a6284'; ctx.fillRect(x - 56, 180, 112, 30); ctx.fillRect(x - 56, 850, 112, 30);
          ctx.fillStyle = '#c0262c'; ctx.fillRect(x + 120, 220, 60, 300); ctx.fillStyle = '#e8b82a'; ctx.fillRect(x + 120, 220, 60, 8);
          ctx.fillStyle = '#1a1e2c'; ctx.fillRect(x + 300, 740, 60, 110); flame(ctx, x + 330, 740, 1, t, x);
        }
      });
      floorPlane(ctx, 850, '#2a3048', '#0a0c18');
      ctx.strokeStyle = 'rgba(180,190,230,.1)'; ctx.lineWidth = 2; for (let x = -1800; x < 3800; x += 160) { ctx.beginPath(); ctx.moveTo(x, 870); ctx.lineTo(x - (x - cam.x) * 0.6, 1300); ctx.stroke(); }
      for (let y = 900; y < 1300; y += 60) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); }
      Vfx.puddles(ctx, t, { y0: 880, y1: 1300, neon: [{ x: cam.x, c, w: 700 }], base: 'rgba(10,12,24,.5)', ripple: 0 });
      break;
    }
    case 'palace': {
      sky(ctx, [[0, '#14040a'], [0.5, '#3a0e14'], [0.8, '#8a2a14'], [1, '#2a0a08']]);
      Vfx.glow(ctx, cam.x + 200, 700, 1100, '#ff6a1a', 0.3);
      par(ctx, cam, 0.25, () => ridge(ctx, 71, 760, 300, '#2a0a10', 0.004));
      par(ctx, cam, 0.5, () => { palaceBuilding(ctx, 600, 860, 0.8, t); palaceBuilding(ctx, 2300, 860, 0.8, t); });
      par(ctx, cam, 0.9, () => { palaceBuilding(ctx, 1450, 880, 1.15, t, 0.7); });
      for (let x = 100; x < 2800; x += 300) { ctx.strokeStyle = '#1a0608'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, 130); ctx.stroke(); ctx.fillStyle = '#c0182a'; ctx.beginPath(); ctx.ellipse(x, 160 + Math.sin(t * 1.4 + x) * 5, 26, 34, 0, 0, TAU); ctx.fill(); Vfx.glow(ctx, x, 160, 130, '#ff3a3a', 0.5); }
      // lan can vàng
      ctx.fillStyle = '#3a0c12'; ctx.fillRect(X0, 800, X1 - X0, 120);
      ctx.fillStyle = '#e8b82a'; ctx.fillRect(X0, 790, X1 - X0, 12);
      for (let x = -1800; x < 3800; x += 70) { ctx.fillStyle = '#c8961e'; ctx.fillRect(x, 802, 14, 70); ctx.beginPath(); ctx.arc(x + 7, 800, 9, 0, TAU); ctx.fill(); }
      floorPlane(ctx, 870, '#5a1218', '#14040a');
      ctx.fillStyle = 'rgba(232,184,42,.55)'; ctx.fillRect(X0, 872, X1 - X0, 5);
      Vfx.puddles(ctx, t, { y0: 900, y1: 1300, neon: [{ x: cam.x, c: '#ff8a2a', w: 800 }], base: 'rgba(60,10,16,.5)', ripple: 0 });
      break;
    }
    case 'moonline': {
      sky(ctx, [[0, '#04061a'], [0.5, '#101a40'], [1, '#2a3560']]);
      par(ctx, cam, 0.1, () => stars(ctx, t, 140, 77, 600));
      par(ctx, cam, 0.25, () => moon(ctx, 960, 330, 400, '#a8c0f0'));
      par(ctx, cam, 0.4, () => ridge(ctx, 91, 780, 300, 'rgba(14,20,50,.9)', 0.0038));
      par(ctx, cam, 0.7, () => ridge(ctx, 95, 840, 140, '#080c22', 0.006, false));
      floorPlane(ctx, 860, '#1a2244', '#04060f');
      ctx.fillStyle = 'rgba(150,175,230,.2)'; ctx.fillRect(X0, 862, X1 - X0, 3);
      // ánh sáng hai phe
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const k = 0.55 + o.kick * 0.2;
      let g = ctx.createRadialGradient(480, 760, 0, 480, 760, 760); g.addColorStop(0, rgba('#38a8ff', 0.55 * k)); g.addColorStop(0.45, rgba('#ffcc33', 0.2 * k)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-400, 0, 1400, 1200);
      g = ctx.createRadialGradient(1440, 760, 0, 1440, 760, 700); g.addColorStop(0, rgba('#ff3a2a', 0.55 * k)); g.addColorStop(0.45, rgba('#ffcc33', 0.2 * k)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(900, 0, 1400, 1200);
      ctx.restore();
      Vfx.puddles(ctx, t, { y0: 880, y1: 1300, neon: [{ x: 960, c: '#a8c0f0', w: 560 }, { x: 480, c: '#38a8ff', w: 360 }, { x: 1440, c: '#ff3a2a', w: 360 }], base: 'rgba(8,10,24,.5)', ripple: 0 });
      break;
    }
    case 'heli': {
      sky(ctx, [[0, '#080408'], [0.5, '#3a0e10'], [0.85, '#c04a14'], [1, '#2a0a06']]);
      Vfx.glow(ctx, 1100, 880, 1200, '#ff7a1a', 0.5);
      par(ctx, cam, 0.4, () => skyline(ctx, t, 83, 900, 200, 560, '#14060a', ['#ff9a2a'], 0.15));
      for (let i = 0; i < 8; i++) { const x = 100 + i * 260, s = (t * 0.1 + hash(i)) % 1; ctx.fillStyle = 'rgba(30,10,10,.5)'; ctx.beginPath(); ctx.ellipse(x + s * 80, 500 - s * 300, 140 + s * 80, 60 + s * 40, 0, 0, TAU); ctx.fill(); }
      palaceBuilding(ctx, 1450, 900, 1.0, t, 1);
      flame(ctx, 1100, 880, 3, t, 1); flame(ctx, 1800, 880, 2.6, t, 2); flame(ctx, 700, 890, 2.2, t, 3);
      // trực thăng + xe rơi
      const lt = o.lt, hx = 600 + lt * 160, hy = 230 + Math.sin(t * 2) * 6;
      ctx.save(); ctx.translate(hx, hy);
      ctx.fillStyle = '#0a0a10'; ctx.beginPath(); ctx.ellipse(0, 0, 120, 44, 0, 0, TAU); ctx.fill();
      ctx.fillRect(100, -12, 190, 16); ctx.fillRect(280, -50, 12, 56);
      ctx.fillStyle = '#6ac0ff'; ctx.beginPath(); ctx.ellipse(-60, -6, 40, 24, 0, Math.PI, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(20,20,30,.8)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -64); ctx.stroke();
      ctx.save(); ctx.translate(0, -64); ctx.scale(Math.cos(t * 50), 1); ctx.fillStyle = 'rgba(10,10,20,.8)'; ctx.fillRect(-300, -4, 600, 8); ctx.restore();
      ctx.strokeStyle = '#d4d4dc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 44); ctx.lineTo(-30, 76 + 0); ctx.moveTo(30, 44); ctx.lineTo(30, 76); ctx.stroke();
      ctx.restore();
      const rel = clamp((lt - 0.4) / 2.6);
      if (rel > 0) {
        const cy = hy + 90 + rel * rel * 760, cx = hx + 10 + rel * 440;
        if (cy < 900) {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(rel * 1.2);
          ctx.fillStyle = '#c0182a'; ctx.beginPath(); ctx.roundRect(-90, -26, 180, 52, 12); ctx.fill(); ctx.fillStyle = '#6ac0ff'; ctx.fillRect(-30, -42, 70, 20);
          ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.arc(-50, 28, 20, 0, TAU); ctx.arc(50, 28, 20, 0, TAU); ctx.fill();
          ctx.restore();
          ctx.strokeStyle = '#999'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy + 76); ctx.lineTo(cx, cy); ctx.stroke();
        }
      }
      floorPlane(ctx, 900, '#2a0c0a', '#0a0304');
      break;
    }
    case 'black': ctx.fillStyle = '#000'; ctx.fillRect(X0, -1800, X1 - X0, 3600); break;
    default: break;
  }
}

/** Lớp tiền cảnh (vẽ sau nhân vật) */
export function drawForeground(ctx: CanvasRenderingContext2D, bg: BgId, _o?: BgCtx) {
  if (bg === 'prison') {
    for (let x = -1800; x < 3800; x += 150) {
      const g = ctx.createLinearGradient(x, 0, x + 22, 0); g.addColorStop(0, '#1a1c22'); g.addColorStop(0.4, '#6a7080'); g.addColorStop(1, '#0a0c10');
      ctx.fillStyle = g; ctx.fillRect(x, -600, 22, 1900);
    }
    ctx.fillStyle = '#14161c'; ctx.fillRect(X0, 120, X1 - X0, 24); ctx.fillRect(X0, 760, X1 - X0, 24);
  }
}

/* ============ PANORAMA 360° cho camera orbit ============ */
const wrapAng = (a: number) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export function drawOrbitBackground(ctx: CanvasRenderingContext2D, t: number, yaw: number, kick: number) {
  const g = ctx.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, '#0a0206'); g.addColorStop(0.5, '#3a0c10'); g.addColorStop(0.85, '#c04a14'); g.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 760);
  const PX = 1150; // px / rad
  const feat = (az: number, fn: (x: number) => void) => { const d = wrapAng(az - yaw); const x = 960 + d * PX; if (x > -900 && x < W + 900) fn(x); };
  // vòm khói
  ctx.fillStyle = 'rgba(30,8,8,.45)';
  for (let i = 0; i < 10; i++) { const x = 960 + wrapAng((i / 10) * TAU - yaw * 0.8) * PX * 0.7; ctx.beginPath(); ctx.ellipse(x, 160 + hash(i) * 200, 260, 70, 0, 0, TAU); ctx.fill(); }
  // trăng đỏ
  feat(Math.PI * 1.2, (x) => { Vfx.glow(ctx, x, 260, 400, '#ff6a3a', 0.4); ctx.fillStyle = '#ffb08a'; ctx.beginPath(); ctx.arc(x, 260, 120, 0, TAU); ctx.fill(); });
  feat(Math.PI * 0.35, (x) => { ctx.fillStyle = '#220a0a'; ctx.beginPath(); ctx.moveTo(x - 700, 720); for (let i = 0; i <= 14; i++) ctx.lineTo(x - 700 + i * 100, 720 - 160 * (1 - Math.abs(Math.sin(i * 1.3 + 2))) - 40); ctx.lineTo(x + 700, 720); ctx.fill(); });
  feat(Math.PI * 1.7, (x) => { ctx.fillStyle = '#220a0a'; ctx.beginPath(); ctx.moveTo(x - 700, 720); for (let i = 0; i <= 14; i++) ctx.lineTo(x - 700 + i * 100, 720 - 200 * (1 - Math.abs(Math.sin(i * 0.9 + 5))) - 30); ctx.lineTo(x + 700, 720); ctx.fill(); });
  // Đại Điện
  feat(0, (x) => { palaceBuilding(ctx, x, 740, 1.15, t, 1); flame(ctx, x - 420, 740, 3.2, t, 1); flame(ctx, x + 430, 740, 3.2, t, 2); flame(ctx, x, 560, 2.2, t, 3); });
  feat(Math.PI * 0.62, (x) => { palaceBuilding(ctx, x, 740, 0.7, t, 0.6); flame(ctx, x + 100, 700, 2.6, t, 4); });
  feat(Math.PI * 0.95, (x) => { palaceBuilding(ctx, x, 740, 0.9, t, 0.6); flame(ctx, x - 200, 700, 3, t, 5); });
  feat(Math.PI * 1.45, (x) => { ctx.fillStyle = '#1a0608'; ctx.fillRect(x - 40, 300, 80, 440); pagodaRoof(ctx, x, 330, 300, 90, '#1a0608', '#e8b82a'); pagodaRoof(ctx, x, 460, 380, 90, '#1a0608', '#e8b82a'); flame(ctx, x, 650, 2.8, t, 6); });
  feat(Math.PI * 1.95, (x) => { palaceBuilding(ctx, x, 740, 0.8, t, 0.5); flame(ctx, x + 150, 700, 2.6, t, 7); });
  Vfx.glow(ctx, 960, 700, 1100, '#ff7a2a', 0.3 + kick * 0.15);
}
