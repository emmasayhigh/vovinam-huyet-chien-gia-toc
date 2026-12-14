// 10 phân cảnh của Ending Hồi I — mỗi cảnh là hàm thuần của (t, u)
import { W, H, lerp, clamp, smooth, sseg, seg, mod, hash, mix, rgba, Env } from './util';
import { getActor } from './castData.js';
import { drawActor, mixPose, walkPose, P, pose, Pose } from './rig';
import {
  drawSky, drawRidge, drawFog, drawGodRays, drawAsh, drawPetals, drawSnow, drawRain, drawBreath, drawSmokeColumn, drawMoon,
} from './fx';
import {
  glow, drawHall, drawPillar, drawFlag, drawFloor, drawSteps, drawBell, drawLantern, drawBrickWall, drawLake, ripple, drawKoi, drawBoat,
  drawWillow, drawPagoda, drawBlossomTree, drawHuyetThu, drawHandkerchief, drawBurntNote, drawGuardHelmet, drawBrokenShield, drawCrown,
  drawLaptop, drawTalismanPaper, drawIceRing, drawTerrace, drawGrass, neonBokeh,
} from './sets';

export interface Scene {
  id: string; start: number; end: number; fade: number;
  draw: (e: Env) => void;
  grade?: { color: string; a: number; mode?: string };
  bloom?: number;
}

const GY = 735;
const pul = (e: Env) => clamp(e.lv.mid * 0.9 + e.lv.rms * 0.6);
const nightK = (t: number) => sseg(t, 0, 50);
const nc = (t: number, a: string, b: string) => mix(a, b, nightK(t));
const moonFor = (t: number) => ({ x: 1180, y: lerp(185, 700, sseg(t, 212, 233)), r: 46 });

function A(e: Env, id: string | any, p: Pose, o: any = {}) {
  const d = typeof id === 'string' ? getActor(id) : id;
  return drawActor(e.g, d, p, { t: e.t, tint: '#182050', tintA: 0.2, rim: '#cbd5e1', rimA: 0.32, light: 1, aura: 0.5, x: 0, y: GY, scale: 3, ...o });
}

function zoomAbout(g: any, z: number, fx: number, fy: number) {
  g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy);
}

// ───────── bối cảnh sân điện ─────────
function bgCourtyard(e: Env, camX: number, o: any = {}) {
  const { g, t } = e;
  const mo = o.moon === undefined ? moonFor(t) : o.moon;
  drawSky(g, t, { horizon: 620, moon: mo, pulse: pul(e) });
  drawRidge(g, camX, 0.05, 600, 190, nc(t, '#2a1c33', '#10142a'), 1.3, 0.003, true);
  drawRidge(g, camX, 0.12, 640, 140, nc(t, '#1d1428', '#0c1022'), 4.1, 0.004);
  g.save(); g.translate(-camX * 0.25, 0);
  drawHall(g, 760, 650, 560, 310, nc(t, '#1a1224', '#0b0e1d'), 0.5, t);
  drawHall(g, 1640, 650, 400, 250, nc(t, '#170f20', '#090c19'), 0.3, t);
  g.restore();
  drawFog(g, t, 610, 160, nc(t, '#a06a6a', '#4a5578'), 0.22 * (o.fog ?? 1), 9, 1, camX, 0.2);
  drawFloor(g, o.floorY ?? 700, camX, nc(t, '#352a38', '#1a2038'), nc(t, '#1a1420', '#080b16'));
}

function pillarsRow(e: Env, camX: number, xs: number[], par = 0.6, by = 706, h = 430) {
  const { g, t } = e;
  g.save(); g.translate(-camX * par, 0);
  xs.forEach((x, i) => drawPillar(g, x, by, h, 46, { broken: i % 3 === 1 ? 0.65 : 0, t }));
  g.restore();
}

function ambientFX(e: Env, camX = 0, o: any = {}) {
  const { g, t } = e;
  const m = moonFor(t);
  drawGodRays(g, t, m.x - camX * 0.04, m.y, '#cbd5e1', (o.rays ?? 1) * (0.45 + pul(e) * 0.5) * (t > 20 ? 1 : 0.5), 1.98, 0.55);
  drawAsh(g, t, o.ash ?? 55, { camX, par: 0.9, color: '#fbbf24', ember: 0.3 });
  if (o.petals !== false) drawPetals(g, t, o.petals ?? 10, { camX, par: 1, seed: 4 });
}

// ═════════ 1. [0:00–0:18] SÂN VẮNG HẬU CHIẾN ═════════
function scene1(e: Env) {
  const { g, t, u } = e;
  const k = smooth(u / 18);
  const camX = lerp(0, 820, k);
  g.save();
  zoomAbout(g, 1 + 0.05 * k, W / 2, 560);
  bgCourtyard(e, camX, { moon: { ...moonFor(t), x: 1130 - camX * 0.03, a: 0.5 + 0.5 * seg(u, 0, 8) } });
  pillarsRow(e, camX, [240, 700, 1180, 1640, 2100, 2560]);
  // cờ rồng rách tả tơi
  g.save(); g.translate(-camX * 0.62, 0);
  drawFlag(g, 470, 250, 250, t + 2); drawFlag(g, 1400, 270, 230, t); drawFlag(g, 1880, 240, 260, t + 5);
  g.restore();
  // vật thể sàn (parallax 1.0)
  g.save(); g.translate(-camX, 0);
  drawGuardHelmet(g, 560, 748, 1.1, 0.4); drawGuardHelmet(g, 1420, 790, 1.4, -0.7); drawGuardHelmet(g, 1960, 760, 1.0, 0.2);
  drawBrokenShield(g, 940, 770, 1.2, 1.2); drawBrokenShield(g, 1280, 740, 0.9, -0.5); drawBrokenShield(g, 1800, 800, 1.3, 2.4);
  g.fillStyle = '#1d1520'; g.fillRect(780, 722, 110, 12); g.fillRect(1560, 740, 90, 10); // xà gãy
  for (const sx of [650, 1120, 1700]) drawSmokeColumn(g, t, sx, 730, 300, 0.32, sx);
  g.restore();
  // tiền vàng / trái phiếu cháy dở bay lả tả trên nền đá
  for (let i = 0; i < 16; i++) {
    const wx = mod(hash(i * 3) * 2200 + t * (10 + hash(i) * 14) - camX, 2200) - 300;
    const wy = 500 + hash(i * 7) * 230 + Math.sin(t * 0.6 + i * 2) * 28;
    drawBurntNote(g, wx, wy, hash(i) * 6, 0.9 + hash(i * 5) * 0.8, t + i, i % 2);
  }
  drawFog(g, t, 720, 120, nc(t, '#8a6a70', '#3b4670'), 0.3, 14, 3, camX, 1.0);
  ambientFX(e, camX, { ash: 70 });
  g.restore();
}

// ═════════ 2a. [0:18–0:26] CHUÔNG ĐỒNG ═════════
function scene2a(e: Env) {
  const { g, t, u } = e;
  const z = 1 + 1.35 * smooth(u / 8);
  g.save();
  zoomAbout(g, z, 1050, 360);
  bgCourtyard(e, 600);
  pillarsRow(e, 600, [900, 1300], 0.4);
  drawLantern(g, 760, 330, t, '#f59e0b', 0.9, 0.6);
  drawBell(g, 1050, 150, Math.sin(t * 0.9) * 0.05 + Math.sin(t * 2.1) * 0.01, 1);
  drawFog(g, t, 720, 120, '#4a5578', 0.3, 12, 2);
  ambientFX(e, 0, { ash: 50 });
  g.restore();
}

// ═════════ 2b. [0:26–0:34] NGÔ NHẤT NGHỊ NHÌN TRĂNG TÀN ═════════
function scene2b(e: Env) {
  const { g, t, u } = e;
  g.save();
  zoomAbout(g, 1 + 0.08 * smooth(u / 8), 1020, 420);
  bgCourtyard(e, 300, { moon: { x: 1290, y: 175, r: 54 } });
  pillarsRow(e, 300, [700, 1500, 2000], 0.5);
  const k = sseg(u, 0.5, 4.5);
  const p = mixPose(P.tired, P.lookUp, k);
  p.a1 = lerp(0.08, 0.16, k); p.e1 = lerp(0.2, 1.1, k); // nắm đấm hạ thấp
  const r = A(e, 'player', p, { x: 1000, y: GY, scale: 3.1, rim: '#e2e8f0', rimA: 0.45, wind: 0.2 + 0.15 * Math.sin(t * 0.7), propKind: null }) as any;
  // bụi trên nắm tay
  glow(g, r.hand1.x, r.hand1.y, 26, '#a8a29e', 0.12);
  drawBreath(g, t, r.mouth.x, r.mouth.y, 1, { start: 27.5, period: 5, size: 1.3 });
  drawFog(g, t, 730, 110, '#4a5578', 0.28, 10, 5);
  ambientFX(e, 300, { ash: 50 });
  g.restore();
}

// ═════════ 3. [0:34–0:44] HUYẾT THƯ & KHĂN TAY — CẬN CẢNH ═════════
function scene3(e: Env) {
  const { g, t, u } = e;
  const z = 1 + 0.14 * smooth(u / 10);
  g.save();
  zoomAbout(g, z, 980, 520);
  g.translate(-14 * u * 0.4, 6 * u * 0.2);
  // bậc thềm đá
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#0c1020'); gr.addColorStop(0.32, '#171c33'); gr.addColorStop(0.36, '#262d49'); gr.addColorStop(0.72, '#1e2540'); gr.addColorStop(0.76, '#0d1122'); gr.addColorStop(1, '#080b16');
  g.fillStyle = gr; g.fillRect(-100, -100, W + 200, H + 200);
  g.fillStyle = 'rgba(203,213,225,0.22)'; g.fillRect(-100, H * 0.355, W + 200, 4); g.fillRect(-100, H * 0.755, W + 200, 4);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(300 + i * 420, H * 0.36); g.lineTo(260 + i * 420, H * 0.75); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '120,130,160' : '0,0,0'},0.08)`; g.beginPath(); g.ellipse(hash(i * 3) * W, H * 0.4 + hash(i * 7) * H * 0.34, 20 + hash(i * 9) * 70, 8 + hash(i * 5) * 24, hash(i), 0, 7); g.fill(); }
  // vệt trăng rọi
  g.save(); g.globalCompositeOperation = 'lighter';
  const mx = 1020, my = 560;
  g.translate(mx, my); g.rotate(-0.25); g.scale(1.9, 1);
  const mg = g.createRadialGradient(0, 0, 10, 0, 0, 380); mg.addColorStop(0, `rgba(203,213,225,${0.5 + pul(e) * 0.25})`); mg.addColorStop(0.6, 'rgba(148,163,184,0.16)'); mg.addColorStop(1, 'rgba(148,163,184,0)');
  g.fillStyle = mg; g.fillRect(-400, -400, 800, 800);
  g.restore();
  // khăn tay
  const fl = sseg(u, 3, 6);
  drawHandkerchief(g, 800 + Math.sin(t * 0.8) * 2, 650 - fl * 4, 1.5, 0.28 + Math.sin(t * 1.1) * 0.01, t);
  // Huyết Thư
  drawHuyetThu(g, 1090, 480, 1.9, -0.1, t, 0.6 + pul(e) * 0.3);
  // viền sáng trên cạnh thư
  glow(g, 1090, 480, 420, '#cbd5e1', 0.06);
  g.restore();
  // tàn lửa bay qua khung hình (tiền cảnh mờ)
  drawAsh(g, t, 46, { color: '#fb923c', ember: 0.85, size: 2.4, speed: 2.4, wind: 90, par: 0 });
  drawAsh(g, t * 1.3, 14, { color: '#fde68a', ember: 1, size: 6, speed: 3.4, wind: 150, seed: 9, alpha: 0.4 });
  // dải bokeh tiền cảnh
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const x = mod(hash(i * 2) * W + t * 30, W + 200) - 100, y = 100 + hash(i * 5) * 700; g.fillStyle = `rgba(251,191,36,${0.05 + 0.04 * Math.sin(t + i)})`; g.beginPath(); g.arc(x, y, 40 + hash(i) * 50, 0, 7); g.fill(); }
  g.restore();
  drawFog(g, t, 840, 120, '#334155', 0.28, 8, 6);
}

// ═════════ 4. [0:44–1:12] VERSE 1 — QUỲ GỐI GIỮA SÂN ĐIỆN ═════════
function phoenixHelm(g: any, x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(-10, -22); g.quadraticCurveTo(-50, -50, -64, -10); g.quadraticCurveTo(-30, -26, -6, -14); g.fill();
  g.fillStyle = '#c99a1c'; g.beginPath(); g.ellipse(0, 0, 34, 30, 0, Math.PI, 0); g.lineTo(34, 0); g.lineTo(-34, 0); g.fill();
  g.fillStyle = '#7f1d1d'; g.fillRect(-34, -8, 68, 7);
  g.fillStyle = '#fde68a'; g.beginPath(); g.moveTo(-4, -26); g.lineTo(2, -44); g.lineTo(10, -26); g.fill();
  g.restore();
}

function scene4(e: Env) {
  const { g, t, u } = e;
  const th = lerp(-0.4, 0.4, u / 29);
  const camX = th * 520;
  g.save();
  zoomAbout(g, 1.0 + 0.04 * Math.sin(u / 29 * Math.PI), 1000, 500);
  bgCourtyard(e, camX);
  pillarsRow(e, camX, [200, 640, 1700, 2150], 0.55);
  const cx = 1010;
  const S = (rel: number) => ({ x: cx + rel * Math.cos(th), z: rel * Math.sin(th) });
  const gy = (z: number) => GY + z * 0.06;
  const sc = (z: number) => 3 * (1 + z * 0.0005);
  // Huyết Thư của mẹ bên cạnh Vinh Tâm
  const v = S(0), n = S(-310), a = S(330);
  g.save(); g.translate(v.x + 205 * Math.cos(th), gy(v.z) + 18); g.scale(1, 0.4); drawHuyetThu(g, 0, 0, 0.5, 0, t, 0.5); g.restore();
  // khiên + mũ Phụng Hoàng (Đình An đặt xuống)
  const hx = a.x + 110, hy = gy(a.z) + 10;
  g.save(); g.translate(hx - 40, hy - 10); g.scale(1, 0.75); drawBrokenShield(g, 0, 0, 0.9, 1.55); g.restore();
  const ph = sseg(u, 9.5, 14);
  // Vinh Tâm quỳ sụp
  const vp = mixPose(P.kneel, P.seiza, sseg(u, 0, 6));
  vp.head = lerp(0.45, 0.78, sseg(u, 4, 22)); vp.lean = lerp(0.2, 0.38, sseg(u, 4, 22));
  vp.a1 = 0.55; vp.e1 = 0.9; vp.a2 = 0.45; vp.e2 = 0.7;
  vp.eyes = sseg(t, 46, 62);
  const vdef = { ...getActor('boss_vinhtam'), top: '#c9962b', topAlt: '#7f1d1d', belt: '#7f1d1d' };
  const rv = A(e, vdef, vp, { x: v.x, y: gy(v.z), scale: sc(v.z), dragonRobe: true, skirtMax: 26, propKind: null, wind: 0.05, sx: 0.9 + 0.1 * Math.cos(th) }) as any;
  // chuỗi ngọc buông lơi
  g.save(); g.strokeStyle = 'rgba(253,230,138,0.9)'; g.fillStyle = '#fde68a';
  for (let i = 0; i < 14; i++) { const k = i / 13; const bx = rv.neck.x + 6 + Math.sin(k * 3.1) * 22 + k * 8, by = rv.neck.y + 10 + k * 70 + Math.sin(t * 0.9 + i) * 1; g.beginPath(); g.arc(bx, by, 3.2, 0, 7); g.fill(); }
  g.restore();
  // Đình An: cắm chùy, tháo mũ, cúi đầu
  const rm = sseg(u, 6, 10), rm2 = sseg(u, 14, 17);
  let ap = mixPose(P.plant, pose({ lean: 0.12, head: 0.5, a1: 0.18, e1: 0.2, a2: -0.04, e2: 0.14 }), sseg(u, 12, 22));
  const raise = rm * (1 - rm2);
  ap = { ...ap, a2: lerp(ap.a2, 2.55, raise), e2: lerp(ap.e2, 0.7, raise) };
  const helmOn = u < 11.2;
  A(e, 'boss_dinhan', ap, { x: a.x, y: gy(a.z), scale: sc(a.z) * 0.98, dir: -1, propAng: Math.PI, noHelm: !helmOn, wind: 0.05, rim: '#cbd5e1', light: -1 });
  if (!helmOn) {
    // mũ rơi từ đầu xuống đặt cạnh khiên
    const k = ph;
    const sx0 = a.x - 8, sy0 = gy(a.z) - 380;
    const px = lerp(sx0, hx + 20, k), py = lerp(sy0, hy - 6, k * k) - Math.sin(k * Math.PI) * 30;
    phoenixHelm(g, px, py, 0.8, lerp(0, 0.3, k));
  }
  // Ngô Nhất Nghị: thả lỏng thế thủ, thở ra làn khói trắng
  const relax = sseg(u, 12, 24);
  const np = mixPose(P.guard, P.tired, relax);
  np.head = lerp(0.0, 0.3, relax);
  const rn = A(e, 'player', np, { x: n.x, y: gy(n.z), scale: sc(n.z), wind: 0.15, propKind: null }) as any;
  drawBreath(g, t, rn.mouth.x, rn.mouth.y, 1, { start: 47, period: 5.5, size: 1.4 + 0.8 * seg(u, 18, 24), strength: 1.1 });
  drawFog(g, t, 735, 110, '#3b4670', 0.3, 9, 7, camX, 1);
  ambientFX(e, camX, { ash: 50, petals: 8 });
  g.restore();
}

// ═════════ 5. [1:13–1:44] ĐIỆP KHÚC 1 — VIGNETTE ═════════
function drawCity(e: Env, y: number, camX = 0, lit = 1) {
  const { g, t } = e;
  for (let layer = 0; layer < 2; layer++) {
    let x = -50 - (camX * (0.1 + layer * 0.15)) % 100;
    let i = layer * 100;
    while (x < W + 80) {
      const w = 60 + hash(i * 3) * 90, h = 120 + hash(i * 7) * (260 - layer * 90);
      g.fillStyle = layer ? '#0d1226' : '#0a0e1d';
      g.fillRect(x, y - h, w, h + 200);
      for (let wy = y - h + 14; wy < y - 10; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) {
        if (hash(wx * 0.3 + wy + i) > 0.62) { g.fillStyle = `rgba(${hash(wx) > 0.5 ? '251,191,36' : '125,211,252'},${(0.25 + 0.2 * Math.sin(t + wx)) * lit})`; g.fillRect(wx, wy, 7, 10); }
      }
      x += w + 6; i++;
    }
  }
}

function scene5a(e: Env) { // Văn Anh & Tiến Đăng bên tường gạch ướt mưa
  const { g, t, u } = e;
  drawSky(g, t, { horizon: 600, moon: { x: 1330, y: 150, r: 40 }, pulse: pul(e) });
  drawCity(e, 640, u * 6);
  neonBokeh(g, t, 16, 380, 700, ['#ef4444', '#22d3ee', '#fbbf24', '#a855f7'], 0.4);
  drawFog(g, t, 620, 140, '#3b4670', 0.3, 8, 8);
  // mặt đường ướt
  const gr = g.createLinearGradient(0, 735, 0, H); gr.addColorStop(0, '#171d33'); gr.addColorStop(1, '#070a14');
  g.fillStyle = gr; g.fillRect(0, 735, W, H - 735);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(${['239,68,68', '34,211,238', '251,191,36'][i % 3]},0.07)`; g.fillRect(900 + hash(i) * 650, 740, 18 + hash(i * 3) * 30, 150); }
  g.restore();
  // tường gạch (góc phố) bên trái
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(985, 0); g.lineTo(985, 745); g.lineTo(0, 745); g.clip();
  drawBrickWall(g, 0, 985, 0, 745, '#2b2330', t, 1);
  g.restore();
  g.fillStyle = '#14101a'; g.fillRect(978, 0, 14, 745); g.fillStyle = 'rgba(203,213,225,0.2)'; g.fillRect(978, 0, 3, 745);
  // biển đèn neon mờ
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(244,63,94,${0.18 + 0.08 * Math.sin(t * 7)})`; g.fillRect(1180, 260, 14, 120); glow(g, 1187, 320, 160, '#f43f5e', 0.25); g.restore();
  // Văn Anh dựa lưng, châm điếu thuốc
  const k = sseg(u, 0, 3);
  const vp = pose({ lean: lerp(0.04, -0.17, k), head: lerp(0.2, -0.05, k), a1: lerp(0.1, 0.9, sseg(u, 2, 4.5)), e1: lerp(0.2, 2.05, sseg(u, 2, 4.5)), a2: 0.0, e2: 0.2, t1: 0.15, k1: 0.1, t2: -0.1, k2: 0.2 });
  const rv = A(e, 'boss_vananh', vp, { x: 1030, y: GY, scale: 3.1, wind: 0.05, propKind: null, tint: '#241a40', tintA: 0.25 }) as any;
  // điếu thuốc + tàn đỏ + khói
  if (u > 3) {
    const hx = rv.hand1.x, hy = rv.hand1.y;
    g.strokeStyle = '#e7e5e4'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - 14, hy - 6); g.stroke();
    glow(g, hx + 1, hy + 1, 18, '#ef4444', 0.65 + 0.2 * Math.sin(t * 6));
    drawSmokeColumn(g, t, hx, hy - 4, 90, 0.1, 3, '#cbd5e1');
  }
  // Tiến Đăng chỉnh cổ tay áo
  const fix = Math.sin(t * 1.8) * 0.06;
  const tp = pose({ lean: 0.04, head: 0.38, a1: 0.8 + fix, e1: 1.45, a2: 0.55, e2: 1.0, t1: 0.1, k1: 0.1, t2: -0.1, k2: 0.1 });
  A(e, 'boss_tiendang', tp, { x: 1290, y: GY, scale: 3.1, dir: -1, wind: 0.05, light: -1, propKind: null });
  drawRain(g, t, 120, 0.28);
  drawAsh(g, t, 24, { color: '#fbbf24', ember: 0.2 });
  const rr = A; void rr;
}

function scene5b(e: Env) { // Đàn Em Họ Phó gập laptop, ngước nhìn trăng
  const { g, t, u } = e;
  drawSky(g, t, { horizon: 600, moon: { x: 1250, y: 170, r: 52 }, pulse: pul(e) });
  drawCity(e, 650, u * 4);
  drawFog(g, t, 640, 150, '#3b4670', 0.28, 8, 2);
  // mái nhà thượng
  g.fillStyle = '#10152a'; g.fillRect(0, 770, W, H - 770); g.fillStyle = 'rgba(203,213,225,0.15)'; g.fillRect(0, 770, W, 3);
  g.fillStyle = '#161c34'; g.fillRect(560, 700, 1100, 70); g.fillStyle = 'rgba(203,213,225,0.2)'; g.fillRect(560, 700, 1100, 3);
  // thùng ngồi
  g.fillStyle = '#2a2230'; g.fillRect(960, 668, 210, 102); g.fillStyle = 'rgba(203,213,225,0.2)'; g.fillRect(960, 668, 210, 3);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(966, 676, 198, 88);
  const open = 1 - sseg(u, 0.8, 5.5);
  const look = sseg(u, 5.5, 8.5);
  const base = pose({ lean: 0.1, head: 0.5, a1: 0.7, e1: 0.5, a2: 0.65, e2: 0.5, t1: 1.52, k1: 1.4, t2: 1.42, k2: 1.3 });
  const up = pose({ lean: -0.03, head: -0.55, a1: 0.4, e1: 0.45, a2: 0.4, e2: 0.4, t1: 1.52, k1: 1.4, t2: 1.42, k2: 1.3 });
  const p = mixPose(base, up, look);
  const lx = 1175, ly = 668;
  const lapGlow = open;
  A(e, 'npc_danempho', p, { x: 1030, y: 665, mode: 'hip', scale: 3.1, propKind: null, wind: 0.05, glow: '#38bdf8', glowA: 0.35 * lapGlow, tint: '#182050', tintA: 0.2 });
  drawLaptop(g, lx, ly, 1.15, open, t);
  drawFog(g, t, 790, 90, '#334155', 0.25, 8, 4);
  drawAsh(g, t, 26, { color: '#fbbf24', ember: 0.2 });
}

function scene5c(e: Env) { // Tây Hồ — Bích Lâm & Danh Thuần
  const { g, t, u } = e;
  const camX = u * 8;
  const m = { x: 1180, y: 150, r: 50 };
  drawSky(g, t, { horizon: 600, moon: m, pulse: pul(e) });
  drawRidge(g, camX, 0.05, 600, 140, '#0e1430', 5.2, 0.004);
  drawPagoda(g, 1340 - camX * 0.08, 640, 1.1, '#0a0e22');
  drawRidge(g, camX, 0.12, 650, 90, '#0a0f24', 2.2, 0.006);
  drawFog(g, t, 640, 120, '#3b4670', 0.3, 8, 3, camX, 0.2);
  drawLake(g, 650, t, '#16204a', '#060914', m.x, 0.7);
  // đàn cá Koi phát sáng
  for (let i = 0; i < 7; i++) drawKoi(g, 1230 + (i % 3) * 60, 730 + (i % 4) * 30, t, i, i % 2 ? '#fb923c' : '#e0f2fe');
  // cầu gỗ (bến)
  g.fillStyle = '#2a1d14'; g.fillRect(560, 640, 520, 22);
  g.fillStyle = '#4a3322'; g.fillRect(560, 640, 520, 4);
  g.fillStyle = '#1d140e'; for (let x = 600; x < 1080; x += 110) { g.fillRect(x, 662, 14, 90); }
  g.fillStyle = '#1d140e'; g.fillRect(1062, 560, 14, 100); g.beginPath(); g.arc(1069, 556, 11, 0, 7); g.fill();
  g.strokeStyle = 'rgba(203,213,225,0.1)'; g.lineWidth = 2; for (let x = 580; x < 1060; x += 60) { g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 662); g.stroke(); }
  drawWillow(g, 640 - camX * 0.2, 640, 330, t);
  // Bích Lâm ngồi đá nước
  const sw = Math.sin(t * 1.6);
  const bp = pose({ lean: 0.08, head: 0.3, a1: 0.35, e1: 0.5, a2: 0.2, e2: 0.4, t1: 1.52 + sw * 0.05, k1: 1.42 + sw * 0.28, t2: 1.45, k2: 1.38 + Math.sin(t * 1.6 + 1.2) * 0.25 });
  const rb = A(e, 'boss_bichlam', bp, { x: 1000, y: 620, mode: 'hip', scale: 3.0, propKind: null, wind: 0.04, glow: '#e0f2fe', glowA: 0.12 }) as any;
  ripple(g, rb.foot1.x + 6, rb.foot1.y + 4, t, Math.floor(t / 2.2) * 2.2, 2.4, 110);
  ripple(g, rb.foot2.x + 6, rb.foot2.y + 4, t, Math.floor((t + 0.9) / 2.2) * 2.2 - 0.9, 2.4, 90);
  // Danh Thuần ngắm Koi
  const dp = pose({ lean: 0.12, head: 0.5, a1: -0.15, e1: 0.2, a2: -0.2, e2: 0.2, t1: 0.04, k1: 0.04, t2: -0.06, k2: 0.04 });
  A(e, 'boss_danhthuan', dp, { x: 800, y: 640, scale: 3.05, propKind: 'rod', propAng: 0.1, hideProp: true, wind: 0.12, rim: '#cbd5e1', rimA: 0.35 });
  drawFog(g, t, 760, 90, '#334155', 0.22, 10, 9);
  drawAsh(g, t, 18, { color: '#e0f2fe', ember: 0.4 });
  drawPetals(g, t, 6, { seed: 2 });
}

// ═════════ 6. [1:45–1:59] HỒI ỨC SEPIA-GOLD ═════════
const MEMORY = ['boss_vananh', 'boss_tiendang', 'boss_hoanganh', 'boss_dunghai', 'boss_bichlam', 'boss_danhthuan', 'player', 'boss_giangmanh', 'boss_daotu', 'boss_vinhtam', 'boss_dinhan', 'npc_danempho'];
function scene6(e: Env) {
  const { g, t, u } = e;
  const m = sseg(u, 0, 2.5) * (1 - sseg(u, 10, 14.5));
  bgCourtyard(e, 100, { fog: 1.2 });
  // lớp ấm sepia-gold
  g.save(); g.globalAlpha = 0.85 * m;
  const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, '#6b4a1a'); sg.addColorStop(0.6, '#c58a35'); sg.addColorStop(1, '#4a2e10');
  g.globalCompositeOperation = 'color'; g.fillStyle = sg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.28 * m; g.fillStyle = '#d9a441'; g.fillRect(0, 0, W, H);
  g.restore();
  g.save(); g.globalAlpha = m;
  drawBlossomTree(g, 560, 735, 420, t);
  drawBlossomTree(g, 1500, 735, 380, t + 3);
  drawLantern(g, 860, 300, t, '#fbbf24', 1.0); drawLantern(g, 1160, 260, t, '#fbbf24', 1.1); drawLantern(g, 1420, 330, t, '#fbbf24', 0.9);
  g.restore();
  glow(g, 1000, 420, 520, '#fbbf24', 0.2 * m);
  // bóng dáng các gia tộc năm xưa — chưa đổ máu (wear = 0)
  MEMORY.forEach((id, i) => {
    const row = i < 6 ? 0 : 1;
    const idx = row ? i - 6 : i;
    const x = 690 + idx * 150 + row * 70 + Math.sin(i * 3) * 8;
    const y = row ? 700 : 770;
    const sc = row ? 2.15 : 2.5;
    const fadeI = clamp((u - 1.4 - i * 0.12) * 1.2) * (1 - sseg(u, 9.5 + (i % 6) * 0.45, 12.5 + (i % 6) * 0.45));
    const sm = Math.sin(t * 0.9 + i) * 0.04;
    const pz = pose({ lean: 0.0, head: 0.0 + sm, a1: 0.1 + sm, e1: 0.2, a2: -0.06, e2: 0.15, smile: 0.7, t1: 0.05, k1: 0.05, t2: -0.05, k2: 0.05 });
    A(e, id, pz, { x: x + (1 - fadeI) * -20, y, scale: sc, dir: idx % 2 ? -1 : 1, wear: 0, propKind: id === 'boss_hoanganh' || id === 'boss_dinhan' ? null : null, alpha: fadeI * 0.92, tint: '#d9a441', tintA: 0.5, rim: '#fde68a', rimA: 0.4, aura: 0, shadow: true, wind: 0.05 });
  });
  g.save(); g.globalAlpha = 0.7 * m; drawPetals(g, t, 18, { colors: ['#fde68a', '#f9a8d4'], seed: 11, wind: 20 }); g.restore();
  drawFog(g, t, 700, 180, '#cbd5e1', 0.1 + 0.4 * sseg(u, 8, 14), 12, 3);
  drawFog(g, t, 780, 160, '#94a3b8', 0.1 + 0.5 * sseg(u, 8, 14), 9, 5);
  drawAsh(g, t, 36, { color: '#fbbf24', ember: 0.3 });
}

// ═════════ 7a. [2:00–2:16] CHÂN NÚI THẬP VẠN ĐẠI SƠN ═════════
function drawMountainBG(e: Env, camX: number, moon: any) {
  const { g, t } = e;
  drawSky(g, t, { horizon: 640, moon, pulse: pul(e) });
  drawRidge(g, camX, 0.03, 480, 330, '#1a2038', 3.3, 0.0022, true);
  drawRidge(g, camX, 0.07, 560, 240, '#121830', 6.6, 0.003, true);
  drawRidge(g, camX, 0.14, 650, 140, '#0c1226', 1.7, 0.004);
  // rừng thông
  g.save(); g.fillStyle = '#080d1a';
  for (let i = 0; i < 40; i++) { const x = mod(i * 96 - camX * 0.25, W + 200) - 60, h = 90 + hash(i) * 90; g.beginPath(); g.moveTo(x - 24, 700); g.lineTo(x, 700 - h); g.lineTo(x + 24, 700); g.fill(); }
  g.restore();
  drawFog(g, t, 670, 150, '#4a5578', 0.3, 7, 2, camX, 0.2);
}
function scene7a(e: Env) {
  const { g, t, u } = e;
  const camX = u * 6;
  drawMountainBG(e, camX, { x: 1120, y: 170, r: 48 });
  // nền đất / tuyết tan
  const gr = g.createLinearGradient(0, 700, 0, H); gr.addColorStop(0, '#1b2230'); gr.addColorStop(1, '#0a0d16');
  g.fillStyle = gr; g.fillRect(0, 700, W, H - 700);
  for (let i = 0; i < 14; i++) { const x = mod(hash(i * 3) * 2000 - camX, 2000) - 200, y = 720 + hash(i * 7) * 150; g.fillStyle = `rgba(226,232,240,${0.18 + hash(i) * 0.15})`; g.beginPath(); g.ellipse(x, y, 40 + hash(i * 9) * 90, 6 + hash(i) * 12, 0, 0, 7); g.fill(); }
  drawGrass(g, 735, camX, t, '#16241f', 90);
  glow(g, 1000, 760, 380, '#cbd5e1', 0.05);
  // Hoàng Anh chống cuốc sắt, đặt tay lên vai Dung Hải
  const touch = sseg(u, 4.5, 8);
  const hp = pose({ lean: 0.04, head: 0.16, a1: 0.14, e1: 0.2, a2: lerp(-0.06, 1.28, touch), e2: lerp(0.14, 0.12, touch), t1: 0.06, k1: 0.05, t2: -0.08, k2: 0.05 });
  A(e, 'boss_hoanganh', hp, { x: 1000, y: GY, scale: 3.0, propAng: Math.PI, propHand: 1, wind: 0.2, rim: '#e2e8f0' });
  const dp = pose({ lean: lerp(0.05, 0.1, touch), head: lerp(0.3, 0.55, touch), a1: 0.1, e1: 0.2, a2: -0.06, e2: 0.14, t1: 0.05, k1: 0.05, t2: -0.06, k2: 0.04 });
  A(e, 'boss_dunghai', dp, { x: 1240, y: GY, scale: 3.0, dir: -1, hideProp: true, wind: 0.65 + 0.3 * Math.sin(t * 0.8), light: -1, rimA: 0.28 });
  drawFog(g, t, 760, 100, '#475569', 0.25, 9, 4);
  drawSnow(g, t, 60, { wind: 22 });
  // giọt tuyết tan lấp lánh
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) { const x = 300 + hash(i) * 1200, y = 640 + mod(t * 40 + i * 70, 120); g.fillStyle = 'rgba(186,230,253,0.4)'; g.fillRect(x, y, 1.6, 6); }
  g.restore();
  drawAsh(g, t, 14, { color: '#e2e8f0', ember: 0.1 });
}

// ═════════ 7b. [2:16–2:28] GÓC HỒ — NGÔ ĐÀO TỬ THU CẦN CÂU ═════════
function scene7b(e: Env) {
  const { g, t, u } = e;
  const m = { x: 1230, y: 170, r: 48 };
  drawSky(g, t, { horizon: 580, moon: m, pulse: pul(e) });
  drawRidge(g, u * 4, 0.06, 590, 150, '#101733', 8.1, 0.004);
  drawRidge(g, u * 4, 0.13, 625, 90, '#0b1028', 2.7, 0.006);
  drawFog(g, t, 600, 130, '#4a5578', 0.35, 7, 3);
  drawLake(g, 620, t, '#18234d', '#070a16', m.x, 0.6);
  const fogK = sseg(u, 5, 11.5);
  const drift = u * 5;
  const retract = sseg(u, 1.5, 8);
  const bx = 1030 + drift, by = 700;
  const fadeA = 1 - 0.75 * sseg(u, 8.5, 12);
  g.save(); g.globalAlpha = fadeA;
  const arm1 = lerp(1.0, 0.35, retract);
  const dp = pose({ lean: lerp(0.0, 0.08, retract), head: lerp(0.18, 0.3, retract), a1: arm1, e1: lerp(0.8, 1.5, retract), a2: 0.5, e2: 0.9, t1: 1.45, k1: 2.5, t2: 1.4, k2: 2.4 });
  const rod = lerp(2.15, 2.9, retract);
  A(e, 'boss_daotu', dp, { x: bx - 30, y: by - 44, mode: 'hip', scale: 2.9, propAng: rod, propHand: 1, lineLen: lerp(130, 0, retract), rodBend: lerp(5, 1, retract), wind: 0.1 + fogK * 0.3, alpha: 1 });
  drawBoat(g, bx, by, t, 1.0);
  g.restore();
  // dây câu/gợn
  ripple(g, bx + 300, by + 40, t, Math.floor(t / 2.8) * 2.8, 2.6, 80);
  drawFog(g, t, 700, 120, '#64748b', 0.25 + 0.4 * fogK, 8, 5);
  drawFog(g, t, 760, 140, '#94a3b8', 0.15 + 0.5 * fogK, 6, 6);
  drawFog(g, t, 600, 200, '#64748b', 0.1 + 0.45 * fogK, 10, 7);
  drawAsh(g, t, 16, { color: '#e0f2fe', ember: 0.2 });
}

// ═════════ 8. [2:28–2:59] ĐIỆP KHÚC 2 — SPLIT SCREEN CHÉO ═════════
function stairsDiag(g: any, x0: number, y0: number, dx: number, dy: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * dx, y = y0 + i * dy;
    g.fillStyle = i % 2 ? '#1c223c' : '#202744';
    g.fillRect(x, y, W - x + 100, H - y + 100);
    g.fillStyle = 'rgba(203,213,225,0.25)'; g.fillRect(x, y, W - x + 100, 3);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 3, 4, dy);
  }
}

function scene8(e: Env) {
  const { g, t, u } = e;
  const wipe = sseg(u, 0, 3.2);
  const xt = lerp(1750, 1010, wipe), xb = lerp(1500, 760, wipe);
  // ── PANEL PHẢI: Nhất Nghị xuống bậc thang ──
  const m = { x: 1290, y: 190, r: 74 };
  drawSky(g, t, { horizon: 600, moon: m, pulse: pul(e) });
  drawRidge(g, u * 5, 0.05, 560, 200, '#10163a', 3.9, 0.003);
  drawRidge(g, u * 5, 0.12, 640, 120, '#0b1028', 2.2, 0.005);
  drawFog(g, t, 600, 150, '#4a5578', 0.32, 8, 4);
  drawGodRays(g, t, m.x, m.y, '#cbd5e1', 0.5 + pul(e) * 0.4, 2.15, 0.5);
  const sx0 = 880, sy0 = 560, sdx = 54, sdy = 25;
  stairsDiag(g, sx0, sy0, sdx, sdy, 18);
  const walkK = sseg(u, 3, 19);
  const stairY = (x: number) => sy0 + ((x - sx0) / sdx) * sdy;
  const nx = lerp(1000, 1340, walkK);
  const looking = sseg(u, 20, 23);
  const moving = u > 3 && u < 20;
  const ph = u * 2.2;
  const wp = moving ? walkPose(ph, 0.55, P.tired) : P.tired;
  const finalP = mixPose(wp, pose({ ...P.tired, head: -0.1, lean: 0.06 }), looking);
  const rn = A(e, 'player', finalP, { x: nx, y: stairY(nx) + 6, scale: 3.1, look: looking > 0.5 ? -1 : 1, propKind: null, wind: 0.25, rim: '#e2e8f0', rimA: 0.45 }) as any;
  drawBreath(g, t, rn.mouth.x, rn.mouth.y, looking > 0.5 ? -1 : 1, { start: 150, period: 5.5, size: 1.2 });
  drawFog(g, t, 780, 120, '#3b4670', 0.3, 10, 6);
  // ── PANEL TRÁI: bóng lưng Vinh Tâm khuất dần vào sương ──
  g.save();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(xt, 0); g.lineTo(xb, H); g.lineTo(0, H); g.closePath(); g.clip();
  drawSky(g, t, { horizon: 560, moon: { x: 700, y: 160, r: 48 }, pulse: pul(e) });
  drawRidge(g, 0, 0.0, 560, 170, '#0d1228', 2.9, 0.003);
  drawHall(g, 760, 600, 480, 260, '#0a0d1d', 0.3, t);
  drawFog(g, t, 560, 120, '#5a6488', 0.3, 7, 8);
  drawFloor(g, 610, 0, '#1a2038', '#080b16', 12, -200);
  // đường lát về phía xa
  const wk = sseg(u, 0.5, 28);
  const vx = lerp(560, 760, wk), vy = lerp(720, 610, wk);
  const vsc = lerp(2.7, 1.15, wk);
  const walkP = walkPose(u * 1.9, 0.7, P.tired);
  const sil = 0.15 + 0.7 * wk;
  const dp = pose({ ...walkP, lean: 0.05, head: 0.25, a1: walkP.a1 * 0.6, a2: walkP.a2 * 0.6 });
  const rv = A(e, 'boss_vinhtam', dp, { x: vx, y: vy, scale: vsc, away: 1, wear: 1, propKind: null, wind: 0.1, sil: '#070a16', silA: sil, aura: 0, tint: '#0b1020', tintA: 0.25, light: -1, dragonRobe: false }) as any;
  void rv;
  // vương miện / đai vàng rơi trên thềm đá
  g.save(); g.translate(0, 0);
  drawSteps(g, 440, 790, 560, 3, 28, '#232842', 1, 0);
  const tk = u - 2;
  const fall = clamp(tk / 1.2);
  const bounce = tk > 1.2 ? Math.abs(Math.sin((tk - 1.2) * 4.2)) * 28 * Math.exp(-(tk - 1.2) * 2.2) : 0;
  const cy = lerp(500, 782, fall * fall) - bounce;
  if (tk > 0) drawCrown(g, 700, cy, 1.15, lerp(-0.8, 0.12, fall), t);
  g.restore();
  drawFog(g, t, 640, 150, '#8892b0', 0.1 + 0.55 * wk, 8, 9);
  drawFog(g, t, 700, 130, '#64748b', 0.1 + 0.45 * wk, 7, 10);
  g.restore();
  // đường chéo ánh bạc
  const sh = 0.55 + 0.25 * Math.sin(t * 1.3) + pul(e) * 0.3;
  g.save(); g.globalCompositeOperation = 'lighter';
  const lg = g.createLinearGradient(xt - 50, 0, xt + 50, 0);
  g.strokeStyle = `rgba(203,213,225,${0.7 * sh})`; g.lineWidth = 3; g.beginPath(); g.moveTo(xt, 0); g.lineTo(xb, H); g.stroke();
  g.strokeStyle = `rgba(148,163,184,${0.18 * sh})`; g.lineWidth = 22; g.beginPath(); g.moveTo(xt, 0); g.lineTo(xb, H); g.stroke();
  void lg;
  g.restore();
  // cánh hoa & tro tàn xuyên cả hai khung
  drawPetals(g, t, 34, { seed: 5, wind: 46, size: 1.2 });
  drawAsh(g, t, 60, { color: '#fbbf24', ember: 0.3, wind: 36 });
}

// ═════════ 9a. [3:00–3:12] ĐOẠN NGHĨA ĐÀI TÔ CHÂU — GIANG MẠNH ═════════
function scene9a(e: Env) {
  const { g, t, u } = e;
  const pal = { top: '#050b18', mid: '#0c1a30', bot: '#173049' };
  const m = { x: 1190, y: 210, r: 92, full: true };
  drawSky(g, t, { horizon: 620, moon: m, pulse: pul(e), pal, stars: 0.9 });
  drawRidge(g, u * 3, 0.05, 590, 170, '#0a1426', 3.3, 0.003);
  drawRidge(g, u * 3, 0.1, 640, 100, '#08101e', 7.3, 0.005);
  drawPagoda(g, 1450 - u * 2, 650, 0.9, '#06101e');
  drawFog(g, t, 640, 130, '#5a7a9a', 0.28, 6, 1);
  drawLake(g, 700, t, '#122848', '#050912', m.x, 0.8);
  // đài đá giữa hồ
  drawTerrace(g, 700, 1560, 700, 52, '#1a2742');
  for (let x = 720; x < 1560; x += 110) { g.fillStyle = '#16213a'; g.fillRect(x, 640, 16, 60); g.beginPath(); g.arc(x + 8, 636, 9, 0, 7); g.fill(); }
  g.fillStyle = '#16213a'; g.fillRect(700, 664, 860, 8);
  // vòng nước đóng băng
  const touch = sseg(u, 2.5, 3.5);
  const freeze = sseg(u, 3.2, 9.5);
  drawIceRing(g, 1080, 840, 560, 90, freeze, t);
  const gp = pose({ lean: 0.0, head: -0.05, a1: lerp(0.1, 0.3, touch), e1: lerp(0.25, 0.65, touch), a2: -0.05, e2: 0.14, t1: 0.04, k1: 0.04, t2: -0.04, k2: 0.04 });
  const rg = A(e, 'boss_giangmanh', gp, { x: 1050, y: 700, scale: 3.05, propAng: -1.95, wind: 0.3, tint: '#0a2a5a', tintA: 0.3, rim: '#e0f2fe', rimA: 0.6, light: 1, aura: 1.2 }) as any;
  if (touch > 0.2) { glow(g, rg.hand1.x, rg.hand1.y, 120, '#7dd3fc', 0.5 * Math.min(1, touch) * (0.8 + 0.2 * Math.sin(t * 8))); }
  drawBreath(g, t, rg.mouth.x, rg.mouth.y, 1, { start: 181, period: 5, size: 1.3, strength: 1.4 });
  drawFog(g, t, 790, 100, '#a5c8e8', 0.18 + 0.2 * freeze, 6, 8);
  drawSnow(g, t, 36, { wind: 10, alpha: 0.8, seed: 3 });
}

// ═════════ 9b. [3:12–3:22] LÁ BÙA THIÊN KHÁNH BÙNG CHÁY ═════════
function scene9b(e: Env) {
  const { g, t, u } = e;
  g.fillStyle = '#04050c'; g.fillRect(0, 0, W, H);
  const ig = sseg(u, 2.2, 2.45); // bùng cháy bất ngờ
  const flick = 0.85 + 0.15 * Math.sin(t * 13) + 0.1 * Math.sin(t * 7.3);
  const lightR = (150 + ig * 520 + sseg(u, 3, 9) * 280) * flick;
  // cột hành lang
  const px = [620, 880, 1560, 1840];
  g.fillStyle = '#0c0f1e'; g.fillRect(0, 700, W, H - 700);
  px.forEach((x, i) => drawPillar(g, x, 740, 560, 66 - i * 2, { broken: 0, t }));
  g.fillStyle = 'rgba(30,40,70,0.25)'; g.fillRect(0, 0, W, H);
  // ánh lửa tím đỏ rọi lên cảnh
  g.save(); g.globalCompositeOperation = 'lighter';
  const lg = g.createRadialGradient(1100, 440, 10, 1100, 440, lightR * 1.5);
  lg.addColorStop(0, `rgba(168,85,247,${0.38 * ig * flick})`); lg.addColorStop(0.4, `rgba(190,30,60,${0.22 * ig})`); lg.addColorStop(1, 'rgba(120,20,80,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.restore();
  // sàn phản chiếu
  g.save(); g.globalAlpha = 0.5 * ig; g.globalCompositeOperation = 'lighter';
  const fg = g.createRadialGradient(1100, 760, 10, 1100, 790, 380); fg.addColorStop(0, 'rgba(220,60,120,0.5)'); fg.addColorStop(1, 'rgba(120,20,80,0)');
  g.fillStyle = fg; g.fillRect(500, 700, 1100, 200); g.restore();
  // dây treo + bùa
  g.strokeStyle = '#2a1a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(1100, 0); g.lineTo(1100, 340); g.stroke();
  g.fillStyle = '#2a1a14'; g.fillRect(1060, 330, 80, 8);
  const burn = sseg(u, 2.3, 8.5) * 0.8;
  if (u < 2.3) glow(g, 1100, 430, 50, '#7c3aed', 0.15 + 0.15 * Math.sin(t * 5));
  drawTalismanPaper(g, 1100, 425, 1.5, t, ig > 0.5 ? burn : 0);
  if (ig > 0.01 && ig < 1) { g.fillStyle = `rgba(255,220,255,${0.5 * (1 - ig)})`; g.fillRect(0, 0, W, H); }
  // Thiên Khánh trong bóng tối xa
  const lit = ig * (0.5 + 0.5 * sseg(u, 3, 8));
  A(e, 'boss_thienkhanh', pose({ lean: 0.0, head: -0.05, a1: 0.1, e1: 0.2, a2: -0.04, e2: 0.14 }), { x: 1440, y: 745, scale: 2.4, dir: -1, hideProp: false, propAng: 0.0, sil: '#04050c', silA: 0.85 - 0.5 * lit, tint: '#a855f7', tintA: 0.3 * lit, rim: '#f472b6', rimA: 0.8 * lit, light: -1, aura: 0, wear: 1, wind: 0.1 });
  // tàn lửa bùa bay
  drawAsh(g, t, 50, { color: '#c084fc', ember: 0.9, size: 1.6, speed: 1.5 * (0.2 + ig), rise: 3, wind: 6, alpha: 0.2 + ig * 0.8 });
  drawFog(g, t, 700, 150, '#3b1f5a', 0.2 + 0.2 * ig, 6, 2);
}

// ═════════ 9c. [3:22–3:31] HỨA VŨ ĐẠI — NỤ CƯỜI KHÓ ĐOÁN ═════════
function scene9c(e: Env) {
  const { g, t, u } = e;
  const bgc = g.createLinearGradient(0, 0, 0, H); bgc.addColorStop(0, '#05070f'); bgc.addColorStop(1, '#0a1020');
  g.fillStyle = bgc; g.fillRect(0, 0, W, H);
  // hành lang xa: cột lặp theo phối cảnh
  for (let i = 0; i < 7; i++) {
    const x = 1500 - i * 150 * (1 - i * 0.04), s = 1 - i * 0.12;
    drawPillar(g, x, 740 - i * 8, 560 * s, 60 * s, { t });
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x - 90 * s, 740 - i * 8 - 560 * s - 30, 180 * s, 30 * s);
  }
  // cửa sổ song gỗ — vệt trăng lạnh trên sàn
  g.fillStyle = '#0a0f1e'; g.fillRect(0, 740, W, H - 740);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 560 + i * 210;
    g.fillStyle = `rgba(147,197,253,${0.1 + 0.03 * Math.sin(t + i)})`;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 70, 0); g.lineTo(x + 260, H); g.lineTo(x + 130, H); g.closePath(); g.fill();
  }
  g.restore();
  drawFog(g, t, 700, 160, '#2a3a5a', 0.35, 6, 2);
  const turn = sseg(u, 2.5, 5);
  const smile = sseg(u, 4.5, 7);
  const vp = pose({ lean: 0.03, head: lerp(0.05, -0.02, turn), a1: 0.08, e1: 0.2, a2: -0.06, e2: 0.14, smile, eyes: 0.3 * smile });
  const rv = A(e, 'npc_huavudai', vp, { x: 1140, y: 760, scale: 3.05, look: turn > 0.5 ? -1 : 1, tint: '#05070f', tintA: 0.4 - 0.15 * turn, rim: '#93c5fd', rimA: 0.5, light: -1, aura: 0, propKind: null, wind: 0.05 }) as any;
  // ánh lóe đỏ mờ ở phía xa & ánh mắt
  glow(g, 470, 420, 340, '#be123c', 0.1 + 0.08 * Math.sin(t * 3) * turn);
  glow(g, rv.head.x + (turn > 0.5 ? -14 : 14), rv.head.y - 2, 26, '#fecdd3', 0.25 * smile);
  drawFog(g, t, 780, 100, '#334155', 0.28, 7, 4);
  drawAsh(g, t, 24, { color: '#c084fc', ember: 0.4 });
}

// ═════════ 10a. [3:32–3:42] TRĂNG LẶN — KHÓI TAN BÊN THỀM ═════════
function scene10a(e: Env) {
  const { g, t, u } = e;
  const m = { ...moonFor(t), r: 58 };
  drawSky(g, t, { horizon: 640, moon: m, pulse: pul(e) });
  drawRidge(g, 0, 0, 600, 250, '#0c1128', 4.4, 0.0025, true);
  drawRidge(g, 0, 0, 690, 130, '#080c1e', 9.4, 0.004);
  drawHall(g, 760, 700, 600, 320, '#0a0e1f', 0.25, t);
  drawFloor(g, 730, 0, '#1a2038', '#080b16');
  drawSteps(g, 520, 700, 760, 4, 36, '#1d2441', 1, 0);
  drawPillar(g, 420, 740, 440, 50, { t }); drawPillar(g, 1500, 740, 440, 50, { broken: 0.6, t });
  const smoke = 1 - sseg(u, 0, 10);
  for (const sx of [700, 1000, 1250]) drawSmokeColumn(g, t, sx, 740, 340, 0.45 * smoke, sx);
  drawFog(g, t, 700, 160, '#6b7599', 0.4 * smoke, 12, 3);
  drawFog(g, t, 780, 120, '#4a5578', 0.35 * smoke, 10, 4);
  drawGodRays(g, t, m.x, m.y, '#cbd5e1', 0.4 * (1 - sseg(t, 222, 233)) + pul(e) * 0.2, 2.0, 0.5);
  drawAsh(g, t, 40 * (0.3 + smoke), { color: '#fbbf24', ember: 0.3 });
  drawPetals(g, t, 8, { seed: 7 });
}

// ═════════ 10b. [3:42–4:03] BÌNH MINH SƯỜN NÚI ═════════
function scene10b(e: Env) {
  const { g, t, u } = e;
  const m = { ...moonFor(t), r: 58 };
  const dawn = sseg(t, 222, 238);
  drawSky(g, t, { horizon: 640, moon: m, pulse: pul(e) });
  // dải ánh bình minh mờ sương ở chân trời
  g.save(); g.globalCompositeOperation = 'lighter';
  const hg = g.createLinearGradient(0, 380, 0, 700); hg.addColorStop(0, 'rgba(251,191,36,0)'); hg.addColorStop(1, `rgba(251,191,36,${0.2 + 0.4 * dawn})`);
  g.fillStyle = hg; g.fillRect(0, 380, W, 320);
  glow(g, 1300, 650, 700, '#f59e0b', 0.15 + 0.25 * dawn);
  g.restore();
  drawRidge(g, u * 2, 0.02, 560, 260, mix('#10163a', '#3a2f55', dawn * 0.6), 4.4, 0.0025, true);
  drawRidge(g, u * 2, 0.05, 640, 190, mix('#0c1230', '#2b2650', dawn * 0.6), 11.2, 0.003);
  drawFog(g, t, 640, 160, '#9aa4c4', 0.3 + 0.2 * dawn, 6, 1, 0, 0);
  drawRidge(g, u * 2, 0.1, 700, 130, mix('#0a0e22', '#1c1c3c', dawn * 0.5), 6.1, 0.004);
  drawFog(g, t, 700, 130, '#a8b0cc', 0.28 + 0.2 * dawn, 8, 2);
  // sườn núi nơi Nhất Nghị đứng
  const sg = g.createLinearGradient(0, 740, 0, H); sg.addColorStop(0, '#171d33'); sg.addColorStop(1, '#06080f');
  g.fillStyle = sg;
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, 800); g.quadraticCurveTo(500, 790, 800, 770); g.quadraticCurveTo(1100, 752, 1300, 770); g.quadraticCurveTo(1500, 790, W, 830); g.lineTo(W, H); g.fill();
  g.fillStyle = 'rgba(203,213,225,0.1)'; g.beginPath(); g.moveTo(800, 770); g.quadraticCurveTo(1100, 752, 1300, 770); g.lineTo(1300, 773); g.quadraticCurveTo(1100, 755, 800, 773); g.fill();
  drawGrass(g, 772, 0, t, '#202c26', 50);
  const wind = 0.7 + 0.25 * Math.sin(t * 0.9);
  const p = mixPose(P.tired, pose({ lean: 0.0, head: -0.12, a1: 0.1, e1: 0.2, a2: -0.04, e2: 0.14 }), sseg(u, 2, 7));
  const rn = A(e, 'player', p, { x: 1060, y: 768, scale: 3.25, wind, propKind: null, rim: '#fde68a', rimA: 0.4 * dawn + 0.15, light: 1, tint: '#2a2650', tintA: 0.15, aura: 0.8 }) as any;
  drawBreath(g, t, rn.mouth.x, rn.mouth.y, 1, { start: 224, period: 5.5, size: 1.2 });
  drawFog(g, t, 800, 100, '#8890b0', 0.25 + 0.15 * dawn, 9, 6);
  drawAsh(g, t, 26 * (1 - dawn * 0.5), { color: '#fbbf24', ember: 0.3, wind: 40 });
  drawPetals(g, t, 8, { seed: 9, wind: 60 });
  void drawMoon;
}

export const SCENES: Scene[] = [
  { id: 'courtyard', start: 0, end: 18, fade: 0, draw: scene1 },
  { id: 'bell', start: 18, end: 26, fade: 1.2, draw: scene2a },
  { id: 'player-moon', start: 26, end: 34, fade: 0, draw: scene2b },
  { id: 'huyet-thu', start: 34, end: 44, fade: 0.9, draw: scene3, bloom: 1.3 },
  { id: 'verse1', start: 44, end: 73, fade: 1.4, draw: scene4 },
  { id: 'wall', start: 73, end: 83, fade: 1.2, draw: scene5a },
  { id: 'rooftop', start: 83, end: 93, fade: 1.2, draw: scene5b },
  { id: 'westlake', start: 93, end: 105, fade: 1.2, draw: scene5c },
  { id: 'memory', start: 105, end: 120, fade: 2.2, draw: scene6, bloom: 1.5 },
  { id: 'mountain', start: 120, end: 136, fade: 2.0, draw: scene7a },
  { id: 'boat', start: 136, end: 148, fade: 1.4, draw: scene7b },
  { id: 'split', start: 148, end: 180, fade: 1.0, draw: scene8 },
  { id: 'giangmanh', start: 180, end: 192, fade: 1.6, draw: scene9a, grade: { color: '#1e6a9a', a: 0.25, mode: 'soft-light' } },
  { id: 'talisman', start: 192, end: 202, fade: 0.8, draw: scene9b, grade: { color: '#3b1070', a: 0.2, mode: 'soft-light' } },
  { id: 'vudai', start: 202, end: 212, fade: 0.8, draw: scene9c, grade: { color: '#1e4a8a', a: 0.22, mode: 'soft-light' } },
  { id: 'moonset', start: 212, end: 222, fade: 2.0, draw: scene10a },
  { id: 'dawn', start: 222, end: 243, fade: 2.8, draw: scene10b },
];

export const COLD_RANGE = [180, 212] as const;
export { rgba, mod, H };
