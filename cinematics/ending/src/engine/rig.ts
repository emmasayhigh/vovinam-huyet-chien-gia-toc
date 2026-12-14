// SkeletalRig 2D thủ tục — dựng nhân vật từ castData + lớp Post-Battle Wear State
import { makeCanvas, hashStr, hash, shade, rgba, mix } from './util';

export type Pose = Record<string, number>;

const THIGH = 44, SHIN = 42, TORSO = 54, NECK = 5, HEADR = 12, UARM = 29, FARM = 27;

const base: Pose = { lean: 0.05, head: 0.14, a1: 0.08, e1: 0.2, a2: -0.06, e2: 0.14, t1: 0.06, k1: 0.05, t2: -0.07, k2: 0.05, eyes: 0, smile: 0 };
export const pose = (p: Partial<Pose>): Pose => ({ ...base, ...p } as Pose);
export const P = {
  stand: pose({}),
  tired: pose({ lean: 0.1, head: 0.28, a1: 0.05, e1: 0.12, a2: -0.04, e2: 0.1 }),
  upright: pose({ lean: 0.0, head: 0.0 }),
  lookUp: pose({ lean: -0.02, head: -0.5, a1: 0.1, e1: 0.5, a2: -0.04, e2: 0.2 }),
  guard: pose({ lean: 0.08, head: 0.0, a1: 1.05, e1: 1.75, a2: 0.95, e2: 1.7, t1: 0.4, k1: 0.25, t2: -0.35, k2: 0.3 }),
  kneel: pose({ lean: 0.2, head: 0.45, a1: 0.3, e1: 0.5, a2: 0.2, e2: 0.4, t1: 1.38, k1: 1.33, t2: -0.25, k2: 1.3 }),
  seiza: pose({ lean: 0.16, head: 0.4, a1: 0.5, e1: 0.8, a2: 0.45, e2: 0.7, t1: 1.28, k1: 2.55, t2: 1.18, k2: 2.5 }),
  sit: pose({ lean: 0.04, head: 0.1, a1: 0.25, e1: 0.5, a2: 0.2, e2: 0.4, t1: 1.52, k1: 1.42, t2: 1.42, k2: 1.32 }),
  plant: pose({ lean: 0.06, head: 0.1, a1: 0.18, e1: 0.2, a2: -0.04, e2: 0.14 }),
};
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const o: Pose = {};
  for (const key in a) o[key] = a[key] + ((b[key] ?? a[key]) - a[key]) * k;
  return o;
}
export function walkPose(ph: number, amp = 1, b: Pose = P.tired): Pose {
  const s = Math.sin(ph), c = Math.cos(ph);
  return {
    ...b,
    t1: s * 0.48 * amp, k1: Math.max(0, c) * 0.85 * amp + 0.05,
    t2: -s * 0.48 * amp, k2: Math.max(0, -c) * 0.85 * amp + 0.05,
    a1: -s * 0.32 * amp + 0.05, e1: 0.18 + Math.max(0, -s) * 0.2,
    a2: s * 0.32 * amp - 0.04, e2: 0.18 + Math.max(0, s) * 0.2,
  };
}


// ───────────────────────── nền tảng vẽ ─────────────────────────
function capsule(g: any, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, col: string) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d, ny = dx / d;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x0 + nx * r0, y0 + ny * r0);
  g.lineTo(x1 + nx * r1, y1 + ny * r1);
  g.lineTo(x1 - nx * r1, y1 - ny * r1);
  g.lineTo(x0 - nx * r0, y0 - ny * r0);
  g.closePath();
  g.fill();
  g.beginPath(); g.arc(x0, y0, r0, 0, 7); g.fill();
  g.beginPath(); g.arc(x1, y1, r1, 0, 7); g.fill();
}

// ───────────────────────── bộ xương ─────────────────────────
function skeleton(_d: any, p: Pose, breath: number, away: number) {
  const xs = away ? 0.32 : 1;
  const lean = p.lean + breath * 0.012;
  const tl = TORSO + breath * 0.9;
  const up = { x: Math.sin(lean), y: -Math.cos(lean) };
  const neck = { x: up.x * tl, y: up.y * tl };
  const sh0 = { x: up.x * (tl - 6), y: up.y * (tl - 6) };
  const ha = lean + p.head;
  const head = { x: neck.x + Math.sin(ha) * (NECK + HEADR * 0.85), y: neck.y - Math.cos(ha) * (NECK + HEADR * 0.85) };
  const sp = away ? 7 : 0;
  const leg = (t: number, k: number, ox: number) => {
    const hip = { x: ox, y: 0 };
    const knee = { x: ox + Math.sin(t) * THIGH * xs, y: Math.cos(t) * THIGH };
    const a = t - k;
    const foot = { x: knee.x + Math.sin(a) * SHIN * xs, y: knee.y + Math.cos(a) * SHIN };
    return { hip, knee, foot, a };
  };
  const arm = (a: number, e: number, ox: number) => {
    const sh = { x: sh0.x + ox, y: sh0.y };
    const el = { x: sh.x + Math.sin(a) * UARM * xs, y: sh.y + Math.cos(a) * UARM };
    const hand = { x: el.x + Math.sin(a + e) * FARM * xs, y: el.y + Math.cos(a + e) * FARM };
    return { sh, el, hand, a: a + e };
  };
  const L1 = leg(p.t1, p.k1, sp * 0.8), L2 = leg(p.t2, p.k2, -sp * 0.8);
  const A1 = arm(p.a1, p.e1, sp), A2 = arm(p.a2, p.e2, -sp);
  const groundY = Math.max(L1.foot.y, L2.foot.y, L1.knee.y, L2.knee.y) + 3;
  return { lean, up, neck, sh0, head, ha, L1, L2, A1, A2, groundY, tl };
}

// ───────────────────────── đầu ─────────────────────────
function hairShape(g: any, style: string, col: string, back: boolean, t: number) {
  g.fillStyle = col;
  const cap = (ext = 0) => {
    g.beginPath();
    g.ellipse(-0.8, -1.6, 10.8 + ext, 11.8, 0, Math.PI * 0.72, Math.PI * 1.86);
    g.quadraticCurveTo(5.5, -6.2, 1, -3.6);
    g.quadraticCurveTo(-4.5, -3, -7.6, 3.2);
    g.closePath();
    g.fill();
  };
  if (back) {
    g.beginPath(); g.ellipse(-0.6, -1.2, 10.8, 12.2, 0, 0, 7); g.fill();
  } else if (style !== 'bald') cap();
  const sway = Math.sin(t * 1.2) * 1.6;
  if (style === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const bx = -7 + i * 3.6;
      g.beginPath(); g.moveTo(bx - 2.6, -10); g.lineTo(bx + 0.5 + sway * 0.2, -19 - (i % 2) * 3); g.lineTo(bx + 3, -10); g.fill();
    }
  } else if (style === 'topknot') {
    g.beginPath(); g.arc(-1, -15.5, 4.6, 0, 7); g.fill();
    g.fillRect(-2, -13, 2.4, 4);
  } else if (style === 'long') {
    g.beginPath();
    g.moveTo(-9, -6); g.quadraticCurveTo(-18 + sway, 8, -14 + sway * 1.5, 30); g.lineTo(-6 + sway, 28);
    g.quadraticCurveTo(-5, 12, -3, 0); g.closePath(); g.fill();
  } else if (style === 'swept') {
    g.beginPath(); g.moveTo(-5, -11); g.quadraticCurveTo(8, -13, 10, -2); g.quadraticCurveTo(4, -6, -3, -6); g.closePath(); g.fill();
  }
}

function drawHead(g: any, d: any, o: any, t: number, pose: Pose, sk: any, back: boolean, wear: number) {
  const { head, ha } = sk;
  g.save();
  g.translate(head.x, head.y);
  const look = o.look ?? 1;
  if (look < 0) { g.rotate(-ha); g.scale(-1, 1); } else g.rotate(ha);
  const skin = d.skin;
  const gear = d.head;
  const hideHelm = o.noHelm && (gear === 'helmet' || gear === 'phoenix');
  const sway = Math.sin(t * 2.1) * 2 + (o.wind || 0) * 4;
  // đuôi băng đô / tóc sau
  if (!back && d.hairStyle === 'long') hairShape(g, 'long', d.hair, false, t);
  if (gear === 'phoenix' && !hideHelm) {
    g.fillStyle = '#b91c1c';
    g.beginPath(); g.moveTo(-3, -20); g.quadraticCurveTo(-20 + sway, -30, -26 + sway * 2, -8); g.quadraticCurveTo(-14, -18, -2, -14); g.fill();
    g.beginPath(); g.moveTo(-3, -20); g.quadraticCurveTo(-14 + sway, -38, -30 + sway * 2, -26); g.quadraticCurveTo(-14, -26, -2, -15); g.fill();
  }
  if ((gear === 'headband' || gear === 'bandana') && d.headColor) {
    g.fillStyle = d.headColor;
    g.beginPath(); g.moveTo(-9, -5); g.quadraticCurveTo(-18 + sway, -2, -26 + sway * 1.6, 4); g.lineTo(-24 + sway * 1.5, 7); g.quadraticCurveTo(-16, 1, -8, -1); g.fill();
    g.beginPath(); g.moveTo(-9, -4); g.quadraticCurveTo(-17 + sway, -8, -24 + sway * 1.6, -9); g.lineTo(-24 + sway, -6); g.quadraticCurveTo(-16, -4, -8, -1); g.fill();
  }
  if (gear === 'mask' && d.headColor) {
    g.fillStyle = d.headColor;
    g.beginPath(); g.moveTo(-9, 2); g.quadraticCurveTo(-16 + sway, 4, -24 + sway * 1.5, 10); g.lineTo(-22 + sway, 12); g.quadraticCurveTo(-14, 6, -8, 6); g.fill();
  }
  // mặt
  if (!back) {
    g.fillStyle = skin;
    g.beginPath(); g.ellipse(0.5, 0.3, 9.4, 11.3, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(8, 4); g.quadraticCurveTo(10.5, 10, 4.5, 12.2); g.lineTo(0, 11); g.fill(); // cằm
    g.beginPath(); g.moveTo(9.2, -1); g.lineTo(11.6, 2.2); g.lineTo(9, 3); g.fill(); // mũi
    g.fillStyle = shade(skin, 0.82);
    g.beginPath(); g.ellipse(-3, 1.4, 1.8, 2.6, 0, 0, 7); g.fill(); // tai
    // mắt
    const ex = 4.6, ey = -1.4;
    if ((pose.eyes ?? 0) > 0.55) {
      g.strokeStyle = '#1a0f0a'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(ex - 2, ey + 0.4); g.quadraticCurveTo(ex, ey + 1.7, ex + 2.2, ey + 0.4); g.stroke();
    } else {
      g.fillStyle = '#f5efe6'; g.beginPath(); g.ellipse(ex, ey, 2.1, 1.5 * (1 - pose.eyes * 1.2), 0, 0, 7); g.fill();
      g.fillStyle = '#140c08'; g.beginPath(); g.ellipse(ex + 0.8, ey, 1.1, 1.1 * (1 - pose.eyes), 0, 0, 7); g.fill();
    }
    g.strokeStyle = shade(d.hair === '#e5e7eb' || d.hair === '#e2e8f0' || d.hair === '#f1f5f9' ? '#6b7280' : d.hair, 1);
    g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(2, -4.4); g.lineTo(7.4, -4.8 + 0.8 + (1 - (pose.smile ?? 0)) * 0.6); g.stroke();
    // miệng
    g.strokeStyle = '#6b2a24'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(4.2, 7); g.quadraticCurveTo(6.6, 7.4 + (pose.smile ?? 0) * 2.4, 8.4, 6.2 - (pose.smile ?? 0) * 1.6); g.stroke();
    // vết xước/bụi trên mặt
    if (wear > 0) {
      g.strokeStyle = rgba('#7f1d1d', 0.55 * wear); g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(3, 3.6); g.lineTo(6.2, 5.2); g.stroke();
      g.fillStyle = rgba('#6b5a48', 0.28 * wear); g.beginPath(); g.ellipse(2, 5, 4.5, 2.4, 0, 0, 7); g.fill();
    }
  }
  // tóc
  hairShape(g, d.hairStyle === 'long' ? 'long-cap' : d.hairStyle, d.hair, back, t);
  if (back && d.hairStyle === 'long') hairShape(g, 'long', d.hair, false, t);
  // đồ đội đầu
  if (gear === 'mask' && d.headColor && !back) {
    g.fillStyle = d.headColor;
    g.beginPath(); g.moveTo(-8, 1); g.lineTo(9.8, 1.4); g.quadraticCurveTo(9, 9, 3, 12.4); g.lineTo(-6, 9); g.closePath(); g.fill();
  }
  if (gear === 'helmet' && !hideHelm) {
    g.fillStyle = d.headColor;
    g.beginPath(); g.ellipse(0, -3.4, 11.6, 10.2, 0, Math.PI, 0); g.lineTo(11.6, -2); g.lineTo(-11.6, -2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(-2, -9, 5, 1.8, -0.3, 0, 7); g.fill();
    g.fillStyle = shade(d.headColor, 0.7); g.fillRect(-12, -3, 24, 2.4);
  }
  if (gear === 'phoenix' && !hideHelm) {
    g.fillStyle = '#c99a1c';
    g.beginPath(); g.ellipse(0, -3.6, 12, 10.8, 0, Math.PI, 0); g.lineTo(12, -1.5); g.lineTo(-12, -1.5); g.closePath(); g.fill();
    g.fillStyle = '#7f1d1d'; g.fillRect(-12, -3.5, 24, 2.2);
    g.fillStyle = '#fde68a'; g.beginPath(); g.moveTo(-1, -14); g.lineTo(3, -22); g.lineTo(6, -13); g.closePath(); g.fill();
    g.fillStyle = '#f5b301'; g.beginPath(); g.ellipse(-9, -4, 3, 7, 0.3, 0, 7); g.fill();
  }
  if (gear === 'plume') {
    g.fillStyle = '#d4a017'; g.beginPath(); g.ellipse(-1, -15, 5, 3, 0, 0, 7); g.fill();
    g.fillStyle = d.headColor;
    g.beginPath(); g.moveTo(-2, -16); g.quadraticCurveTo(-14 + sway, -32, -26 + sway * 2, -20); g.quadraticCurveTo(-12, -22, -1, -14); g.fill();
  }
  if (gear === 'hat') {
    g.fillStyle = d.headColor;
    g.beginPath(); g.ellipse(0, -8, 15, 3.2, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -9, 8.6, 7, 0, Math.PI, 0); g.fill();
  }
  // băng đầu trên trán (wear)
  if (wear > 0 && !back && !gear && hashStr(d.id) % 4 === 1) {
    g.fillStyle = '#d6d3d1'; g.beginPath(); g.moveTo(-9, -6); g.lineTo(10, -5.2); g.lineTo(10, -2.8); g.lineTo(-9, -3.4); g.fill();
    g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(5, -4, 1.3, 0, 7); g.fill();
  }
  g.restore();
}

// ───────────────────────── vũ khí / đạo cụ ─────────────────────────
export function drawProp(g: any, kind: string, hx: number, hy: number, ang: number, t: number, extra: any = {}) {
  g.save();
  g.translate(hx, hy);
  g.rotate(-ang);
  switch (kind) {
    case 'dao': {
      g.fillStyle = '#2a1a12'; g.fillRect(-2, -11, 4, 11);
      g.fillStyle = '#d4a017'; g.beginPath(); g.ellipse(0, 0.5, 5, 1.8, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-2.2, 1); g.quadraticCurveTo(-3, 28, 5, 54); g.lineTo(7.5, 52); g.quadraticCurveTo(4, 26, 2.4, 1); g.closePath();
      g.fillStyle = '#cbd5e1'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(2.2, 3); g.quadraticCurveTo(3.6, 28, 7, 51); g.stroke();
      break;
    }
    case 'knife': {
      g.fillStyle = '#2a1a12'; g.fillRect(-1.8, -7, 3.6, 7);
      g.fillStyle = '#cbd5e1'; g.beginPath(); g.moveTo(-2, 0.5); g.lineTo(0, 24); g.lineTo(2.4, 0.5); g.fill();
      break;
    }
    case 'hoe': {
      g.fillStyle = '#6b4a2a'; g.fillRect(-1.8, -88, 3.6, 150);
      g.save(); g.translate(0, -16); g.fillStyle = '#4b5563';
      g.beginPath(); g.moveTo(-2, 58); g.lineTo(-2, 66); g.lineTo(18, 74); g.lineTo(20, 60); g.lineTo(2, 56); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-2, 60); g.lineTo(-14, 56); g.lineTo(-12, 62); g.lineTo(-2, 66); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(2, 58, 14, 1.4); g.restore();
      break;
    }
    case 'mace': {
      g.fillStyle = '#7a4b1f'; g.fillRect(-2, -88, 4, 144);
      g.fillStyle = '#d4a017';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.beginPath(); g.moveTo(Math.cos(a - 0.2) * 9, 56 + Math.sin(a - 0.2) * 9); g.lineTo(Math.cos(a) * 16, 56 + Math.sin(a) * 16); g.lineTo(Math.cos(a + 0.2) * 9, 56 + Math.sin(a + 0.2) * 9); g.fill();
      }
      g.beginPath(); g.arc(0, 56, 10, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(-3, 53, 3, 0, 7); g.fill();
      break;
    }
    case 'rod': {
      const L = extra.rodLen || 110;
      g.strokeStyle = '#8a6b3f'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(2 + (extra.rodBend || 4), L * 0.5, 0 + (extra.rodBend || 4) * 2.5, L); g.stroke();
      g.fillStyle = '#2a1a12'; g.fillRect(-2.6, -14, 5.2, 15);
      break;
    }
    case 'icesword': {
      g.fillStyle = '#1d4ed8'; g.fillRect(-2, -10, 4, 10);
      g.fillStyle = '#93c5fd'; g.fillRect(-7, 0, 14, 2.4);
      const gr = g.createLinearGradient(0, 2, 0, 78); gr.addColorStop(0, '#e0f2fe'); gr.addColorStop(1, '#7dd3fc');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-3, 2); g.lineTo(0, 80); g.lineTo(3, 2); g.fill();
      g.shadowColor = '#7dd3fc'; g.shadowBlur = 10; g.strokeStyle = 'rgba(224,242,254,0.8)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, 78); g.stroke();
      break;
    }
    case 'talisman': {
      g.fillStyle = '#111'; g.fillRect(-2, -11, 4, 11);
      g.fillStyle = '#d4a017'; g.fillRect(-6, 0, 12, 2.4);
      g.fillStyle = '#f97316';
      g.beginPath(); g.moveTo(-4, 2);
      for (let i = 0; i < 9; i++) { g.lineTo(-7 - (i % 2) * 3, 8 + i * 6); }
      g.lineTo(0, 64); for (let i = 8; i >= 0; i--) { g.lineTo(7 + (i % 2) * 3, 8 + i * 6); } g.lineTo(4, 2); g.closePath(); g.fill();
      g.fillStyle = '#fde047'; g.fillRect(-1, 4, 2, 52);
      g.fillStyle = '#fef08a'; g.fillRect(-3, 20, 6, 10);
      g.fillStyle = '#b91c1c'; g.fillRect(-1, 22, 2, 6);
      break;
    }
    case 'baton': {
      g.fillStyle = '#1f2937'; g.fillRect(-2.4, -8, 4.8, 48);
      g.fillStyle = '#f97316'; g.fillRect(-2.4, 14, 4.8, 4); g.fillRect(-2.4, 26, 4.8, 4);
      break;
    }
    case 'riot': {
      g.fillStyle = '#94a3b8'; g.fillRect(-7, -6, 14, 52);
      g.fillStyle = '#38bdf8'; g.fillRect(-4, 2, 8, 30);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-3, 4, 2, 24);
      break;
    }
    case 'twin': {
      for (const s of [-1, 1]) {
        g.fillStyle = '#cbd5e1'; g.beginPath(); g.moveTo(s * 3 - 1.6, 0); g.lineTo(s * 8, 26); g.lineTo(s * 3 + 1.6, 0); g.fill();
      }
      break;
    }
    case 'chain': {
      g.strokeStyle = '#94a3b8'; g.lineWidth = 1.6;
      for (let i = 0; i < 9; i++) {
        const y = i * 6.4, x = Math.sin(t * 1.4 + i * 0.5) * 2 + i * 0.4;
        g.beginPath(); g.ellipse(x, y, 2.4, 3.4, 0, 0, 7); g.stroke();
      }
      break;
    }
    case 'laptop': {
      g.fillStyle = '#0f172a'; g.fillRect(-2, -8, 5, 22);
      g.fillStyle = '#38bdf8'; g.fillRect(-1, -6, 1, 18);
      break;
    }
    default:
  }
  g.restore();
}

// ───────────────────────── thân / tay / chân ─────────────────────────
function drawLimbArm(g: any, d: any, A: any, far: boolean, o: any, t: number, wear: number, sleeveCol: string, rnd: () => number) {
  const wide = d.outfit === 'robe' ? 1.35 : 1;
  const bl = d.build;
  const k = far ? 0.72 : 1;
  const sleeve = d.outfit === 'tank' ? d.skin : sleeveCol;
  const fore = d.outfit === 'tank' ? d.skin : d.outfit === 'armor' ? d.topAlt : sleeveCol;
  g.save();
  const c1 = shade(sleeve, k), c2 = shade(fore, k);
  capsule(g, A.sh.x, A.sh.y, A.el.x, A.el.y, 5.2 * bl * wide, 4.4 * bl * wide, c1);
  capsule(g, A.el.x, A.el.y, A.hand.x, A.hand.y, 4.4 * bl * wide, 3.4 * bl * (wide > 1 ? 1.15 : 1), c2);
  if (d.outfit === 'robe' || d.outfit === 'coat') {
    g.fillStyle = shade(d.topAlt, k * 0.9); // cổ tay áo viền
    capsule(g, A.hand.x - (A.hand.x - A.el.x) * 0.2, A.hand.y - (A.hand.y - A.el.y) * 0.2, A.hand.x, A.hand.y, 4.2 * bl * wide, 3.6 * bl * wide, shade(d.topAlt, k * 0.9));
  }
  // vết bẩn & rách tay áo
  if (wear > 0 && !far) {
    g.fillStyle = rgba('#5a4a3a', 0.28 * wear);
    g.beginPath(); g.ellipse(A.el.x, A.el.y, 5, 3.4, A.a, 0, 7); g.fill();
    if (d.outfit !== 'tank' && hashStr(d.id) % 2 === 0) { // dải vải rách đung đưa
      const sw = Math.sin(t * 1.7 + 2) * 2.5 + (o.wind || 0) * 3;
      g.fillStyle = shade(sleeveCol, 0.85);
      g.beginPath(); g.moveTo(A.el.x - 3, A.el.y - 4); g.lineTo(A.el.x - 9 + sw, A.el.y + 8); g.lineTo(A.el.x - 6 + sw, A.el.y + 10); g.lineTo(A.el.x - 1, A.el.y - 1); g.fill();
    }
  }
  if (d.prop === 'fists' && !far) { g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(A.hand.x, A.hand.y, 6.2, 0, 7); g.fill(); g.fillStyle = '#e2e8f0'; g.fillRect(A.hand.x - 2, A.hand.y - 5, 3, 2); }
  else { g.fillStyle = shade(d.skin, k); g.beginPath(); g.arc(A.hand.x, A.hand.y, 3.8 * bl, 0, 7); g.fill(); }
  // băng gạc tay (Post-Battle)
  if (wear > 0 && !far && hashStr(d.id) % 3 !== 1) {
    const mx = (A.el.x + A.hand.x) / 2 + (A.hand.x - A.el.x) * 0.05, my = (A.el.y + A.hand.y) / 2;
    g.save(); g.translate(mx, my); g.rotate(-A.a);
    g.fillStyle = '#d6d3d1'; g.fillRect(-4.6, -4.4, 9.2, 9);
    g.strokeStyle = 'rgba(80,70,60,0.5)'; g.lineWidth = 0.7;
    for (let i = -3; i <= 3; i += 2.2) { g.beginPath(); g.moveTo(-4.6, i); g.lineTo(4.6, i + 1.2); g.stroke(); }
    g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(1.6, 2 + rnd() * 1.5, 1.4, 0, 7); g.fill();
    const sw = Math.sin(t * 2.2) * 2.4 + (o.wind || 0) * 3;
    g.fillStyle = '#e7e5e4'; g.beginPath(); g.moveTo(-2, -4); g.quadraticCurveTo(-6 + sw, -10, -4 + sw, -16); g.lineTo(-1.2 + sw, -15); g.quadraticCurveTo(-3, -9, 0, -4); g.fill();
    g.restore();
  }
  g.restore();
}

function drawLimbLeg(g: any, d: any, L: any, far: boolean, wear: number) {
  const bl = d.build;
  const k = far ? 0.7 : 1;
  const pc = shade(d.pants, k);
  capsule(g, L.hip.x, L.hip.y, L.knee.x, L.knee.y, 7.4 * bl, 5.6 * bl, pc);
  capsule(g, L.knee.x, L.knee.y, L.foot.x, L.foot.y, 5.6 * bl, 4.2 * bl, pc);
  if (d.outfit === 'armor') { g.fillStyle = shade(d.topAlt, k * 0.8); g.beginPath(); g.arc(L.knee.x, L.knee.y, 5.6 * bl, 0, 7); g.fill(); }
  if (wear > 0 && !far) {
    g.fillStyle = rgba('#6b5a48', 0.32 * wear); g.beginPath(); g.ellipse(L.knee.x, L.knee.y + 1, 5.4, 4.4, 0, 0, 7); g.fill();
    g.strokeStyle = rgba('#d6d3d1', 0.35 * wear); g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(L.knee.x - 3, L.knee.y + 6); g.lineTo(L.knee.x + 2, L.knee.y + 14); g.stroke();
  }
  // giày
  const fa = L.a;
  const fx = L.foot.x, fy = L.foot.y;
  g.fillStyle = shade(d.shoes, k);
  g.beginPath(); g.ellipse(fx + 4, fy - 0.5, 9, 3.6, Math.max(-0.2, Math.min(0.5, 1.6 - fa * 0.0)) * 0 + 0.0, 0, 7); g.fill();
  g.beginPath(); g.arc(fx, fy - 2, 4.4, 0, 7); g.fill();
}

function drawTorso(g: any, d: any, sk: any, o: any, t: number, wear: number, rnd: () => number, away: number) {
  const bl = d.build * (away ? 1.45 : 1);
  const hw = 8.2 * bl, sw = 10.6 * bl;
  const q = { x: Math.cos(sk.lean), y: Math.sin(sk.lean) };
  const up = sk.up, tl = sk.tl;
  const P1 = (a: number, b: number) => [up.x * a + q.x * b, up.y * a + q.y * b];
  const outline = [P1(0, -hw), P1(tl * 0.42, -hw + 0.6 * bl), P1(tl - 6, -sw - 0.5), P1(tl - 1, -sw * 0.45), P1(tl, sw * 0.35), P1(tl - 6, sw + 1.2 * bl), P1(tl * 0.5, hw + 1.6 * bl), P1(0, hw + 0.6)];
  const top = d.top;
  const wind = o.wind || 0;
  // vạt dài (robe / coat) — vẽ trước thân
  if (d.outfit === 'robe' || d.outfit === 'coat') {
    const full = d.outfit === 'robe' ? 66 : 56;
    const bottom = Math.min(full, o.skirtMax ?? full);
    const spread = 1 + (1 - bottom / full) * 1.1;
    const sw1 = Math.sin(t * 1.3) * 1.6 + wind * 6;
    const jag = (i: number) => (hash(i * 3.3 + hashStr(d.id)) - 0.5) * 3.4 * wear;
    g.fillStyle = shade(top, 0.82);
    g.beginPath();
    g.moveTo(-hw - 1, 0);
    g.lineTo(-hw - 5 * spread + sw1, bottom);
    for (let i = 0; i < 9; i++) g.lineTo(-hw - 5 * spread + (hw * 2 + 10 * spread) * (i / 8) + sw1 * (1 - i / 8), bottom + (i % 2 ? 1 : -1) * 1.4 + jag(i));
    g.lineTo(hw + 2, 0);
    g.closePath(); g.fill();
    // viền áo
    g.fillStyle = shade(d.topAlt, 0.85);
    g.beginPath(); g.moveTo(-hw - 5 * spread + sw1, bottom - 3); for (let i = 0; i < 9; i++) g.lineTo(-hw - 5 * spread + (hw * 2 + 10 * spread) * (i / 8) + sw1 * (1 - i / 8), bottom + (i % 2 ? 1 : -1) * 1.4 + jag(i)); g.lineTo(hw + 5 * spread, bottom - 3); g.closePath(); g.fill();
    // bụi lấm bám gấu áo
    g.fillStyle = rgba('#6b5a48', 0.4 * wear);
    g.beginPath(); g.ellipse(0, bottom - 2, hw + 6 * spread, 5, 0, 0, 7); g.fill();
  }
  // thân
  g.lineJoin = 'round';
  g.fillStyle = d.outfit === 'tank' ? shade(d.top, 1) : top;
  g.beginPath(); outline.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
  g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke();
  // cổ áo chéo
  if (!away) {
    g.strokeStyle = d.topAlt; g.lineWidth = d.outfit === 'tank' ? 0 : 2.2;
    if (d.outfit !== 'tank') { g.beginPath(); const a = P1(tl - 1, -2), b = P1(tl * 0.38, 4.5 * bl); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    if (d.outfit === 'tank') { g.fillStyle = shade(d.skin, 0.95); const a = P1(tl, -3), b = P1(tl - 7, 3); g.beginPath(); g.arc(a[0] + 1, a[1] + 1, 4, 0, 7); g.fill(); void b; }
    // cổ
    g.fillStyle = d.skin; const nk = P1(tl + 1, 0); g.beginPath(); g.ellipse(nk[0], nk[1], 3.8, 4.4, sk.lean, 0, 7); g.fill();
  } else { g.fillStyle = d.skin; const nk = P1(tl + 1, -1); g.beginPath(); g.ellipse(nk[0], nk[1], 3.8, 4.4, sk.lean, 0, 7); g.fill(); }
  // giáp
  if (d.outfit === 'armor') {
    g.fillStyle = d.topAlt;
    g.beginPath(); const c = P1(tl * 0.62, 1); g.ellipse(c[0], c[1], 9 * bl, 14, sk.lean, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(c[0] - 2, c[1] - 4, 3, 7, sk.lean, 0, 7); g.fill();
    const s1 = P1(tl - 5, 0); g.fillStyle = shade(d.topAlt, 0.9); g.beginPath(); g.arc(s1[0], s1[1], 8.4 * bl, 0, 7); g.fill();
    g.fillStyle = shade(d.topAlt, 0.75); for (let i = -1; i <= 1; i++) { g.beginPath(); g.rect(i * 6.4 * bl - 3, 0, 6, 14); g.fill(); }
  }
  if (d.outfit === 'coat') { // vạt trước
    g.fillStyle = shade(top, 1.08); g.beginPath(); g.moveTo(hw + 2, 0); g.lineTo(hw + 6 + wind * 3, 52); g.lineTo(hw - 1, 52); g.lineTo(2, 0); g.closePath(); g.fill();
    g.strokeStyle = d.topAlt; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hw + 2, 0); g.lineTo(hw + 6 + wind * 3, 52); g.stroke();
  }
  // huy hiệu
  if (d.emblem === 'flag' && !away) { const c = P1(tl * 0.68, sw * 0.5); g.save(); g.translate(c[0], c[1]); g.fillStyle = '#dc2626'; g.fillRect(-3.4, -2.5, 6.8, 5); g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 1.3, 0, 7); g.fill(); g.restore(); }
  if (d.emblem === 'cross' && !away) { const c = P1(tl * 0.62, sw * 0.4); g.fillStyle = '#e5e7eb'; g.beginPath(); g.arc(c[0], c[1], 4.2, 0, 7); g.fill(); g.fillStyle = '#16a34a'; g.fillRect(c[0] - 1, c[1] - 3, 2, 6); g.fillRect(c[0] - 3, c[1] - 1, 6, 2); }
  if (o.dragonRobe && !away) { // áo bào rồng vàng nhàu nát
    g.save(); g.clip(); g.restore();
    g.strokeStyle = '#fde68a'; g.lineWidth = 1.6; g.beginPath();
    const a = P1(6, -3); g.moveTo(a[0], a[1]);
    for (let i = 1; i <= 6; i++) { const b = P1(6 + i * 7, Math.sin(i * 1.5) * 5); g.lineTo(b[0], b[1]); }
    g.stroke();
    g.fillStyle = '#fde68a'; const hd = P1(tl * 0.8, 4); g.beginPath(); g.arc(hd[0], hd[1], 2.2, 0, 7); g.fill();
  }
  // Post-Battle wear: vết xước, bụi, máu khô, vết rách
  if (wear > 0) {
    g.fillStyle = rgba('#5a4a3a', 0.3 * wear);
    for (let i = 0; i < 3; i++) { const c = P1(8 + rnd() * (tl - 22), (rnd() - 0.5) * 12 * bl); g.beginPath(); g.ellipse(c[0], c[1], 3 + rnd() * 4, 2 + rnd() * 3, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = rgba('#e7e5e4', 0.4 * wear); g.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) { const a = P1(10 + rnd() * (tl - 24), (rnd() - 0.5) * 14 * bl); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + 4 + rnd() * 3, a[1] + 5 + rnd() * 4); g.stroke(); }
    g.strokeStyle = rgba('#1a0f0a', 0.5 * wear); g.lineWidth = 0.9;
    const r1 = P1(tl - 10, sw * 0.3); g.beginPath(); g.moveTo(r1[0], r1[1]); g.lineTo(r1[0] + 5, r1[1] + 2); g.lineTo(r1[0] + 3, r1[1] + 5); g.stroke(); // vết rách vai
    g.fillStyle = rgba('#7f1d1d', 0.7 * wear);
    for (let i = 0; i < 2; i++) { const c = P1(tl * 0.5 + i * 6, sw * 0.5); g.beginPath(); g.arc(c[0], c[1], 1 + rnd() * 0.8, 0, 7); g.fill(); }
  }
  // đai + đuôi đai (dải đai Vovinam bay nhẹ)
  const wst = P1(2, 0);
  g.fillStyle = d.belt;
  g.save(); g.translate(wst[0], wst[1]); g.rotate(sk.lean);
  g.fillRect(-hw - 0.5, -3.2, hw * 2 + 1.6, 5.2);
  g.restore();
  if (d.beltTail || d.outfit === 'gi') {
    const sw2 = Math.sin(t * 2.3) * 2.5 + wind * 9;
    g.fillStyle = shade(d.belt, 0.92);
    g.beginPath(); g.moveTo(wst[0] - 1, wst[1] - 2);
    g.quadraticCurveTo(wst[0] - 8 - wind * 10, wst[1] + 12, wst[0] - 14 - wind * 18 + sw2, wst[1] + 22 + Math.sin(t * 1.9) * 2);
    g.lineTo(wst[0] - 10 - wind * 16 + sw2, wst[1] + 25); g.quadraticCurveTo(wst[0] - 4, wst[1] + 12, wst[0] + 2, wst[1] + 2); g.fill();
  }
}

function drawScarf(g: any, d: any, sk: any, t: number, wind: number) {
  if (!d.scarf) return;
  const n = sk.neck;
  g.fillStyle = d.scarf;
  const sw = Math.sin(t * 2.4) * 3 + wind * 10;
  g.beginPath(); g.moveTo(n.x - 2, n.y + 1);
  g.quadraticCurveTo(n.x - 14 - wind * 14, n.y + 4 + sw * 0.4, n.x - 28 - wind * 24 + sw, n.y + 14 + Math.sin(t * 1.7) * 3);
  g.lineTo(n.x - 24 - wind * 22 + sw, n.y + 20);
  g.quadraticCurveTo(n.x - 12, n.y + 10, n.x + 2, n.y + 5); g.closePath(); g.fill();
  g.fillRect(n.x - 4, n.y - 1, 10, 4.5);
}

function drawBackItem(g: any, d: any, sk: any) {
  const c = { x: sk.up.x * 30, y: sk.up.y * 30 };
  if (d.back === 'rattan') {
    g.save(); g.translate(c.x - 11, c.y + 1);
    g.fillStyle = '#9a6f2a'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
    g.strokeStyle = '#d6a74c'; g.lineWidth = 1;
    for (let i = -16; i <= 16; i += 4) { g.beginPath(); g.moveTo(i, -Math.sqrt(324 - i * i)); g.lineTo(i, Math.sqrt(324 - i * i)); g.stroke(); g.beginPath(); g.moveTo(-Math.sqrt(324 - i * i), i); g.lineTo(Math.sqrt(324 - i * i), i); g.stroke(); }
    g.strokeStyle = '#5a3d12'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.stroke();
    g.fillStyle = '#5a3d12'; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill();
    g.restore();
  } else if (d.back === 'pipe') {
    g.save(); g.translate(c.x - 7, c.y); g.rotate(0.35);
    g.fillStyle = '#3a2a1a'; g.fillRect(-1.6, -34, 3.2, 70);
    g.fillStyle = '#d4a017'; g.fillRect(-2.2, -10, 4.4, 3); g.fillRect(-2.2, 12, 4.4, 3);
    g.restore();
  }
}

// ───────────────────────── API chính ─────────────────────────
let OC: any = null, OG: any = null;
const OW = 1200, OH = 1000, AXX = 600;

export interface ActorOpts {
  x: number; y: number; scale: number; t: number;
  dir?: number; mode?: 'ground' | 'hip'; away?: number; back?: boolean; look?: number;
  alpha?: number; tint?: string; tintA?: number; rim?: string; rimA?: number; light?: number;
  sil?: string; silA?: number; wear?: number; wind?: number; noHelm?: boolean; dragonRobe?: boolean;
  propAng?: number; propKind?: string | null; propHand?: number; hideProp?: boolean; skirtMax?: number;
  sx?: number; shadow?: boolean; aura?: number; breath?: number; rodBend?: number; lineLen?: number;
  glow?: string; glowA?: number;
}

interface EndingGameRendererApi {
  getStyle: (e: Record<string, unknown>) => Record<string, unknown>;
  render: (ctx: CanvasRenderingContext2D, e: Record<string, unknown>, camera: { x: number; y: number }) => void;
}

const ENDING_GAME_CHAR_MAP: Record<string, { styleType: string; charId?: string }> = {
  player: { styleType: 'player', charId: 'nghi' },
  npc_danempho: { styleType: 'npc_danempho', charId: 'danempho' },
  boss_vananh: { styleType: 'boss_vananh', charId: 'vananh' },
  boss_tiendang: { styleType: 'boss_tiendang', charId: 'tiendang' },
  boss_hoanganh: { styleType: 'boss_hoanganh', charId: 'hoanganh' },
  boss_dunghai: { styleType: 'boss_dunghai', charId: 'dunghai' },
  boss_bichlam: { styleType: 'boss_bichlam', charId: 'bichlam' },
  boss_danhthuan: { styleType: 'boss_danhthuan', charId: 'danhthuan' },
  npc_huavudai: { styleType: 'npc_huavudai', charId: 'huavudai' },
  boss_thienkhanh: { styleType: 'boss_thienkhanh', charId: 'thienkhanh' },
  boss_giangmanh: { styleType: 'boss_giangmanh', charId: 'giangmanh' },
  boss_daotu: { styleType: 'boss_daotu', charId: 'daotu' },
  boss_dinhan: { styleType: 'boss_dinhan', charId: 'dinhan' },
  boss_vinhtam: { styleType: 'boss_vinhtam', charId: 'vinhtam' },
  boss_haclang: { styleType: 'boss_haclang', charId: 'haclang' },
  boss_thietquyen: { styleType: 'boss_thietquyen', charId: 'thietquyen' },
  boss_huyetanh: { styleType: 'boss_huyetanh', charId: 'huyetanh' },
  boss_longvuong: { styleType: 'boss_longvuong', charId: 'longvuong' },
  thug: { styleType: 'thug' },
  enemy_guard: { styleType: 'enemy_guard' },
  enemy_dodger: { styleType: 'enemy_dodger' },
  enemy_baton: { styleType: 'enemy_baton' },
  enemy_blade: { styleType: 'enemy_blade' },
  enemy_shield: { styleType: 'enemy_shield' },
  enemy_armored: { styleType: 'enemy_armored' },
  enemy_thrower: { styleType: 'enemy_thrower' },
  enemy_brawler: { styleType: 'enemy_brawler' },
  enemy_grabber: { styleType: 'enemy_grabber' },
  enemy_medic: { styleType: 'enemy_medic' },
};

function inferEndingGameAnim(p: Pose, t: number): { state: string; timer: number; dur: number; zOffset: number } {
  const legSpread = Math.abs((p.t1 || 0) - (p.t2 || 0));
  if ((p.t1 || 0) > 1.15 && (p.k1 || 0) > 1.2) {
    // Quỳ / ngồi thở dốc hậu chiến
    return { state: 'captive', timer: ((t % 1.2) + 1.2) % 1.2, dur: 1.2, zOffset: 18 };
  }
  if ((p.a1 || 0) > 0.85 && (p.e1 || 0) > 1.4) {
    return { state: 'guard', timer: ((t % 1.0) + 1.0) % 1.0, dur: 1.0, zOffset: 0 };
  }
  if (legSpread > 0.25) {
    return { state: 'walk', timer: ((t % 0.85) + 0.85) % 0.85, dur: 0.85, zOffset: 0 };
  }
  return { state: 'idle', timer: ((t % 1.4) + 1.4) % 1.4, dur: 1.4, zOffset: 0 };
}

export function drawActor(main: any, d: any, p: Pose, o: ActorOpts) {
  if (!OC) { OC = makeCanvas(OW, OH); OG = OC.getContext('2d'); }
  const g = OG;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, OW, OH);
  const t = o.t;
  const seed = hashStr(d.id);
  const breath = Math.sin(t * 1.55 + seed) * (o.breath ?? 1) + Math.sin(t * 0.7 + seed) * 0.25;
  const away = o.away ?? 0;
  const sk = skeleton(d, p, breath, away);
  const dir = o.dir ?? 1;
  const PS = 4 * d.h;
  const sxx = o.sx ?? 1;
  const hipMode = o.mode === 'hip';
  const ay = hipMode ? 600 : 880;
  const wear = o.wear ?? 1;
  let rs = seed + 1;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };

  const winAny = (typeof window !== 'undefined')
    ? (window as unknown as { skeletalRenderer?: EndingGameRendererApi; parent?: { skeletalRenderer?: EndingGameRendererApi } })
    : undefined;
  const gameRenderer = winAny
    ? (winAny.skeletalRenderer || (winAny.parent && winAny.parent !== window ? winAny.parent.skeletalRenderer : undefined))
    : undefined;
  const mappedChar = gameRenderer ? ENDING_GAME_CHAR_MAP[d.id] : undefined;

  if (gameRenderer && mappedChar) {
    const animInfo = inferEndingGameAnim(p, t);
    const rawStyle = gameRenderer.getStyle({ type: mappedChar.styleType, charId: mappedChar.charId });
    const baseScale = typeof rawStyle?.scale === 'number' ? rawStyle.scale : 1.3;
    const renderScale = PS * 1.12 * baseScale;
    const facing = (o.back || away > 0.65) ? (dir === 1 ? -1 : 1) : dir;
    const charY = hipMode ? (ay + 52 * renderScale) : ay;
    const zPos = animInfo.zOffset * PS * 0.6;
    const hideHelm = !!o.noHelm;
    const hideProp = !!o.hideProp;
    const origGetStyle = gameRenderer.getStyle.bind(gameRenderer);

    g.save();
    if (Math.abs(sxx - 1) > 0.02) {
      g.translate(AXX, 0);
      g.scale(sxx, 1);
      g.translate(-AXX, 0);
    }
    if (hideHelm || hideProp) {
      gameRenderer.getStyle = (ent: Record<string, unknown>) => {
        const st = origGetStyle(ent);
        return {
          ...st,
          ...(hideHelm ? { helmet: null } : {}),
          ...(hideProp ? { weapon: null, shield: false, riotShield: false } : {}),
        };
      };
    }
    try {
      const isBoss = mappedChar.styleType.startsWith('boss_');
      gameRenderer.render(g, {
        id: `end_${d.id}`,
        type: mappedChar.styleType,
        styleType: mappedChar.styleType,
        charId: mappedChar.charId,
        characterId: mappedChar.charId,
        isBoss,
        ...(!isBoss && mappedChar.styleType !== 'player' ? { variant: 0 } : {}),
        state: animInfo.state,
        stateTimer: animInfo.timer,
        stateDuration: animInfo.dur,
        animTime: t,
        vx: animInfo.state === 'walk' ? 90 : 0,
        facing,
        armed: !hideProp,
        x: AXX,
        y: charY,
        z: zPos,
        renderScale,
        ...(o.sil && (o.silA ?? 1) >= 0.85 ? { _silhouetteColor: o.sil } : {}),
      }, { x: 0, y: 0 });
    } finally {
      gameRenderer.getStyle = origGetStyle;
    }
    g.restore();
  } else {
    g.save();
    g.translate(AXX, ay);
    g.scale(PS * sxx * dir, PS);
    if (!hipMode) g.translate(0, -sk.groundY + 3);
    g.lineCap = 'round';
    const back = !!o.back || away > 0;
    drawBackItem(g, d, sk);
    if (d.outfit === 'coat' || d.outfit === 'robe') { /* vạt sau vẽ trong torso */ }
    // Tay xa & chân xa
    drawLimbArm(g, d, sk.A2, true, o, t, wear, d.top, rnd);
    drawLimbLeg(g, d, sk.L2, true, wear);
    drawLimbLeg(g, d, sk.L1, false, wear);
    drawTorso(g, d, sk, o, t, wear, rnd, away);
    drawScarf(g, d, sk, t, o.wind || 0);
    drawHead(g, d, o, t, p, sk, back, wear);
    drawLimbArm(g, d, sk.A1, false, o, t, wear, d.top, rnd);
    // vũ khí
    const kind = o.propKind === undefined ? d.prop : o.propKind;
    if (kind && !o.hideProp) {
      const hand = o.propHand === 2 ? sk.A2.hand : sk.A1.hand;
      const ang = o.propAng ?? (kind === 'riot' ? 0 : 0.25 + (o.propHand === 2 ? sk.A2.a : sk.A1.a) * 0.35);
      drawProp(g, kind, hand.x, hand.y, ang, t, { rodBend: o.rodBend, rodLen: 110 });
      if (kind === 'rod' && o.lineLen) {
        const tip = { x: hand.x + Math.sin(ang) * 110 + (o.rodBend || 4) * 2.5 * Math.cos(ang), y: hand.y + Math.cos(ang) * 110 };
        g.strokeStyle = 'rgba(226,232,240,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(tip.x, tip.y); g.quadraticCurveTo(tip.x + 3, tip.y + o.lineLen * 0.5, tip.x + Math.sin(t) * 2, tip.y + o.lineLen); g.stroke();
      }
    }
    g.restore();
  }

  // hậu kỳ trên lớp nhân vật
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  if (wear > 0) {
    const y0 = hipMode ? ay + 20 : ay - 40 * PS * 0.9;
    const gr = g.createLinearGradient(0, y0, 0, y0 + 40 * PS);
    gr.addColorStop(0, 'rgba(120,100,78,0)'); gr.addColorStop(1, `rgba(120,100,78,${0.3 * wear})`);
    g.fillStyle = gr; g.fillRect(0, 0, OW, OH);
  }
  if (o.tint && o.tintA) { g.fillStyle = rgba(o.tint, o.tintA); g.fillRect(0, 0, OW, OH); }
  if (o.rim && o.rimA) {
    const l = o.light ?? 1;
    const gr = g.createLinearGradient(AXX + l * 14 * PS * 1.2, 0, AXX + l * 14 * PS * 0.35, 0);
    gr.addColorStop(0, rgba(o.rim, o.rimA)); gr.addColorStop(1, rgba(o.rim, 0));
    g.fillStyle = gr; g.fillRect(0, 0, OW, OH);
  }
  if (o.glow && o.glowA) { // ánh lửa/ánh sáng từ dưới
    const gr = g.createRadialGradient(AXX, ay + 20, 10, AXX, ay - 60 * PS * 0.3, 70 * PS);
    gr.addColorStop(0, rgba(o.glow, o.glowA)); gr.addColorStop(1, rgba(o.glow, 0));
    g.fillStyle = gr; g.fillRect(0, 0, OW, OH);
  }
  if (o.sil) { g.fillStyle = rgba(o.sil, o.silA ?? 1); g.fillRect(0, 0, OW, OH); }
  g.globalCompositeOperation = 'source-over';

  // vẽ vào khung chính
  const sc = o.scale / 4;
  const mainScaleW = d.h * o.scale;
  if (o.aura && d.aura) {
    const ar = main.createRadialGradient(o.x, o.y - 90 * mainScaleW * 0.5, 4, o.x, o.y - 90 * mainScaleW * 0.5, 130 * mainScaleW * 0.7);
    ar.addColorStop(0, rgba(d.aura, 0.16 * o.aura)); ar.addColorStop(1, rgba(d.aura, 0));
    main.save(); main.globalCompositeOperation = 'lighter'; main.fillStyle = ar; main.fillRect(o.x - 300 * mainScaleW / 3, o.y - 300 * mainScaleW / 3 - 100, 600 * mainScaleW / 3, 600 * mainScaleW / 3); main.restore();
  }
  if (!hipMode && o.shadow !== false) {
    main.save(); main.globalAlpha = 0.38 * (o.alpha ?? 1); main.fillStyle = '#05060c';
    main.beginPath(); main.ellipse(o.x, o.y + 2, 30 * mainScaleW * 0.9, 5 * mainScaleW * 0.8, 0, 0, 7); main.fill(); main.restore();
  }
  main.save();
  main.globalAlpha = o.alpha ?? 1;
  main.imageSmoothingEnabled = true;
  main.imageSmoothingQuality = 'high';
  main.translate(o.x, o.y);
  main.scale(sc, sc);
  main.drawImage(OC, -AXX, -ay);
  main.restore();

  // trả về toạ độ khớp (không gian màn hình) cho hiệu ứng phụ (khói thuốc, hơi thở...)
  const toScreen = (pt: { x: number; y: number }) => {
    const gy = hipMode ? 0 : -sk.groundY + 3;
    return { x: o.x + dir * pt.x * PS * sxx * sc, y: o.y + (pt.y + gy) * PS * sc };
  };
  const hd = sk.head;
  const hang = sk.ha;
  const lk = o.look ?? 1;
  const mouthLocal = { x: hd.x + (Math.cos(hang) * 7 * lk - Math.sin(hang) * -6.8), y: hd.y + (Math.sin(hang) * 7 * lk + Math.cos(hang) * 6.8) };
  const sceneScale = PS * sc; // px / đơn vị
  return {
    head: toScreen(hd), mouth: toScreen({ x: mouthLocal.x, y: mouthLocal.y }), hand1: toScreen(sk.A1.hand), hand2: toScreen(sk.A2.hand),
    foot1: toScreen(sk.L1.foot), foot2: toScreen(sk.L2.foot), shoulder: toScreen(sk.sh0), hip: toScreen({ x: 0, y: 0 }), upS: sceneScale, neck: toScreen(sk.neck),
  };
}

export { mix };
