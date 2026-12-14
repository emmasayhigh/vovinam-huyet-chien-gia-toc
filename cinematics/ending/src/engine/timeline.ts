// Deterministic Timeline Engine — dựng khung hình hoàn toàn từ audio.currentTime
import { W, H, clamp, lerp, sseg, seg, smooth, makeCanvas, Levels } from './util';
import { SCENES } from './scenes';
import { postProcess, skyPalette } from './fx';
import { CAST } from './castData.js';

export const DURATION = 243;

// ── lời / phụ đề theo timecode ──
export const LYRICS: [number, number, string][] = [
  [19, 25.5, 'Trăng tàn trên sân vắng,'],
  [25.5, 33, 'gió đưa khói bay xa...'],
  [46, 54.5, 'Sau trận cuối bụi rơi trên áo...'],
  [55, 65, 'Triệu Vinh Tâm khép đôi mắt mỏi...'],
  [75, 88, 'Dưới trăng tàn, ai gọi tên ai...'],
  [92, 103, 'Hồi thứ nhất khép nơi đây...'],
  [122, 133.5, 'Bao năm tháng thù sâu như núi,'],
  [134, 146.5, 'một niềm tin lạc giữa đúng và sai...'],
  [150, 163.5, 'Nếu ngày xưa có thể quay lại...'],
  [165, 178.5, 'vào một cuộc chiến không ai muốn...'],
  [182, 194.5, 'Dưới trăng tàn gió cuốn sương bay...'],
  [196, 205, 'Và một hồi sau vẫn còn đây...'],
  [205.5, 211.5, '...mà chuyện chưa yên'],
  [214, 219.5, 'Trăng khuất sau non'],
  [220, 225, 'Khói tan bên thềm'],
  [226, 230.5, 'Hồi thứ nhất khép lại...'],
  [231, 234.5, 'Mà chuyện chưa yên...'],
];

const CAPTIONS: [number, number, string, string][] = [
  [1, 7, 'ĐẠI ĐIỆN TRIỆU GIA', 'Sân vắng hậu chiến'],
  [26.5, 32, 'NGÔ NHẤT NGHỊ', 'Việt Võ Đạo'],
  [35, 42, 'VẬT CHỨNG', 'Huyết Thư & khăn tay lụa của Cao Thúy Chi'],
  [45, 52, 'TRIỆU VINH TÂM · TRIỆU ĐÌNH AN', 'Sau trận quyết đấu cuối cùng'],
  [74, 80, 'HẬU PHƯƠNG HỌ PHÓ', 'Phó Văn Anh · Phó Tiến Đăng'],
  [84, 90, 'ĐÀN EM HỌ PHÓ', 'Tình báo / Công nghệ'],
  [94, 100, 'TÂY HỒ · HÀNG CHÂU', 'Đình Bích Lâm · Đình Danh Thuần'],
  [106, 113, 'HỒI ỨC', 'Khi ân oán chưa đổ máu'],
  [121, 128, 'THẬP VẠN ĐẠI SƠN', 'Phó Đặng Hoàng Anh · Phó Dung Hải'],
  [137, 144, 'GÓC HỒ TĨNH LẶNG', 'Ngô Đào Tử'],
  [149, 156, 'HAI CON ĐƯỜNG', 'Một vầng trăng'],
  [181, 188, 'ĐOẠN NGHĨA ĐÀI · TÔ CHÂU', 'Ngô Giang Mạnh'],
  [193, 199, 'ĐIỆN TỐI', 'Châu Ngọc Thiên Khánh'],
  [203, 209, 'HÀNH LANG KHUẤT', 'Hứa Vũ Đại'],
];

// ── End Credits ──
type CL = { k: 'title' | 'sub' | 'head' | 'name' | 'role' | 'gap' | 'small'; text?: string; h: number };
function buildCredits(): CL[] {
  const L: CL[] = [];
  const add = (k: CL['k'], text: string | undefined, h: number) => L.push({ k, text, h });
  add('title', 'VOVINAM', 74); add('title', 'HUYẾT CHIẾN GIA TỘC', 50); add('gap', '', 14);
  add('sub', 'HỒI I — ĐÊM HẮC LANG & KHO NGẦM', 40); add('gap', '', 70);
  add('head', 'NHÂN VẬT CHÍNH & CÁC GIA TỘC', 54);
  CAST.filter((c: any) => c.group === 'main').forEach((c: any) => { add('name', c.name, 32); add('role', c.role, 28); add('gap', '', 14); });
  add('gap', '', 40); add('head', 'BOSS HỒI I', 54);
  CAST.filter((c: any) => c.group === 'boss1').forEach((c: any) => { add('name', c.name, 32); add('role', c.role, 28); add('gap', '', 14); });
  add('gap', '', 40); add('head', 'KẺ ĐỊCH & VỆ SĨ CÁC PHE', 54);
  CAST.filter((c: any) => c.group === 'enemy').forEach((c: any) => { add('name', c.name, 32); add('role', c.role, 28); add('gap', '', 12); });
  add('gap', '', 40); add('head', 'ÂM NHẠC', 54);
  add('name', 'Ending Theme', 32); add('role', 'Đàn tranh · Nhị hồ · Sáo trúc', 28); add('gap', '', 36);
  add('head', 'DỰNG HÌNH', 54);
  add('name', 'Procedural 2D Skeletal Rig', 32); add('role', 'HTML5 Canvas 2D', 28); add('gap', '', 12);
  add('name', 'Film grain · Soft bloom', 32); add('role', 'Volumetric moon rays · Depth fog', 28); add('gap', '', 36);
  add('head', 'CẢM ƠN', 54);
  add('name', 'Võ đường Vovinam', 32); add('role', 'và tất cả người chơi', 28); add('gap', '', 90);
  add('small', 'TRĂNG KHUẤT SAU NON', 30); add('small', 'KHÓI TAN BÊN THỀM', 30); add('gap', '', 20);
  return L;
}
const CREDITS = buildCredits();
const CREDITS_H = CREDITS.reduce((a, l) => a + l.h, 0);
const CRED_T0 = 2, CRED_T1 = 226;

const SERIF = "'Cormorant Garamond','Palatino Linotype','Book Antiqua',Georgia,'Times New Roman',serif";

export class Renderer {
  canvas: HTMLCanvasElement | any;
  g: any;
  A: any; B: any; ga: any; gb: any;
  q = 1;
  frameCost = 16;
  constructor(canvas: any) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.A = makeCanvas(W, H); this.B = makeCanvas(W, H);
    this.ga = this.A.getContext('2d'); this.gb = this.B.getContext('2d');
  }
  setQuality(q: number) {
    this.q = q;
    this.canvas.width = Math.round(W * q);
    this.canvas.height = Math.round(H * q);
  }

  private drawScene(g: any, idx: number, t: number, lv: Levels) {
    const s = SCENES[idx];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#05060c'; g.fillRect(0, 0, W, H);
    g.save();
    s.draw({ g, t, u: t - s.start, dur: s.end - s.start, lv });
    g.restore();
  }

  render(tIn: number, lv: Levels) {
    const t = clamp(tIn, 0, DURATION - 0.001);
    const g = this.g;
    let idx = SCENES.findIndex((s) => t >= s.start && t < s.end);
    if (idx < 0) idx = SCENES.length - 1;
    const s = SCENES[idx];
    const u = t - s.start;
    const trans = idx > 0 && s.fade > 0 && u < s.fade;
    const k = trans ? smooth(u / s.fade) : 1;
    g.setTransform(this.q, 0, 0, this.q, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (trans) {
      this.drawScene(this.gb, idx - 1, t, lv);
      this.drawScene(this.ga, idx, t, lv);
      g.drawImage(this.B, 0, 0);
      g.globalAlpha = k; g.drawImage(this.A, 0, 0); g.globalAlpha = 1;
    } else {
      this.drawScene(this.ga, idx, t, lv);
      g.drawImage(this.A, 0, 0);
    }
    // ── Color grading ──
    const prev = trans ? SCENES[idx - 1] : null;
    if (s.grade) postProcessGrade(g, s.grade, k);
    if (prev?.grade) postProcessGrade(g, prev.grade, 1 - k);
    const dusk = 1 - sseg(t, 0, 32);
    const pulse = clamp(lv.mid * 0.8 + lv.rms * 0.6);
    postProcess(g, this.canvas, t, {
      bloom: (0.6 + pulse * 0.6) * (s.bloom ?? 1) * (prev?.bloom && trans ? lerp(prev.bloom, s.bloom ?? 1, k) / (s.bloom ?? 1) : 1),
      grain: 0.16, vignette: 0.95,
      grade: '#e0894f', gradeA: 0.2 * dusk, gradeMode: 'soft-light',
    });
    // ── Lớp UI điện ảnh ──
    this.credits(g, t);
    this.captions(g, t);
    this.lyrics(g, t);
    this.finale(g, t);
  }

  private credits(g: any, t: number) {
    const a = sseg(t, CRED_T0, CRED_T0 + 3) * (1 - sseg(t, CRED_T1 - 2, CRED_T1 + 2));
    if (a <= 0.01) return;
    // nền gradient trái, giữ vùng 2/3 phải cho nhân vật
    g.save();
    const bg = g.createLinearGradient(0, 0, 560, 0);
    bg.addColorStop(0, `rgba(3,5,12,${0.62 * a})`); bg.addColorStop(0.7, `rgba(3,5,12,${0.3 * a})`); bg.addColorStop(1, 'rgba(3,5,12,0)');
    g.fillStyle = bg; g.fillRect(0, 0, 560, H);
    const scroll = lerp(0, CREDITS_H + H * 0.9, seg(t, CRED_T0, CRED_T1));
    let y = H + 20 - scroll;
    const X = 70;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const l of CREDITS) {
      const yy = y + l.h * 0.72;
      y += l.h;
      if (yy < -60 || yy > H + 60 || !l.text) continue;
      const edge = Math.min(smooth((yy - 40) / 110), smooth((H - 40 - yy) / 110));
      g.globalAlpha = clamp(edge) * a;
      g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 8;
      let ls = '0px';
      switch (l.k) {
        case 'title': g.font = `600 ${l.h > 60 ? 62 : 36}px ${SERIF}`; g.fillStyle = '#fbbf24'; ls = '6px'; break;
        case 'sub': g.font = `500 17px ${SERIF}`; g.fillStyle = '#cbd5e1'; ls = '3px'; break;
        case 'head': g.font = `600 17px ${SERIF}`; g.fillStyle = '#fbbf24'; ls = '5px'; break;
        case 'name': g.font = `600 24px ${SERIF}`; g.fillStyle = '#e2e8f0'; ls = '1px'; break;
        case 'role': g.font = `italic 400 17px ${SERIF}`; g.fillStyle = 'rgba(203,213,225,0.75)'; ls = '1px'; break;
        case 'small': g.font = `500 15px ${SERIF}`; g.fillStyle = 'rgba(251,191,36,0.8)'; ls = '8px'; break;
      }
      if ('letterSpacing' in g) g.letterSpacing = ls;
      g.fillText(l.text, X, yy);
      if (l.k === 'head') { g.shadowBlur = 0; g.fillStyle = 'rgba(251,191,36,0.4)'; g.fillRect(X, yy + 10, 70, 1.5); }
    }
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
  }

  private captions(g: any, t: number) {
    for (const [a, b, h1, h2] of CAPTIONS) {
      if (t < a || t > b) continue;
      const al = Math.min(sseg(t, a, a + 1), 1 - sseg(t, b - 1, b));
      g.save();
      g.globalAlpha = al * 0.9; g.textAlign = 'right';
      g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 8;
      if ('letterSpacing' in g) g.letterSpacing = '5px';
      g.font = `600 17px ${SERIF}`; g.fillStyle = '#fbbf24'; g.fillText(h1, W - 56, 62);
      if ('letterSpacing' in g) g.letterSpacing = '1px';
      g.font = `italic 400 19px ${SERIF}`; g.fillStyle = '#cbd5e1'; g.fillText(h2, W - 56, 90);
      g.fillStyle = 'rgba(251,191,36,0.5)'; g.fillRect(W - 56 - 60 * al, 100, 60 * al, 1.5);
      g.restore();
    }
  }

  private lyrics(g: any, t: number) {
    for (const [a, b, text] of LYRICS) {
      if (t < a || t > b) continue;
      const al = Math.min(sseg(t, a, a + 0.9), 1 - sseg(t, b - 0.9, b));
      g.save();
      g.globalAlpha = al; g.textAlign = 'center';
      g.font = `italic 500 31px ${SERIF}`;
      if ('letterSpacing' in g) g.letterSpacing = '1.5px';
      g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 14;
      g.fillStyle = '#e2e8f0';
      g.fillText(text, W * 0.64, H - 58 - (1 - al) * 6);
      g.restore();
    }
  }

  private finale(g: any, t: number) {
    const black = sseg(t, 229, 234.5);
    if (black > 0) { g.save(); g.globalAlpha = black; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.restore(); }
    const a1 = sseg(t, 234.5, 238), a2 = sseg(t, 238.8, 241.5);
    if (a1 > 0) {
      g.save(); g.textAlign = 'center';
      g.shadowColor = 'rgba(251,191,36,0.55)'; g.shadowBlur = 24 * a1;
      g.globalAlpha = a1; g.fillStyle = '#f3d98b';
      g.font = `italic 600 40px ${SERIF}`;
      if ('letterSpacing' in g) g.letterSpacing = '7px';
      g.fillText('HỒI THỨ NHẤT KHÉP LẠI — MÀ CHUYỆN CHƯA YÊN', W / 2, H / 2 - 6);
      g.shadowBlur = 0;
      // nét bút thư pháp
      g.strokeStyle = 'rgba(251,191,36,0.55)'; g.lineWidth = 2; g.lineCap = 'round';
      const w = 360 * a1;
      g.beginPath(); g.moveTo(W / 2 - w, H / 2 + 26); g.quadraticCurveTo(W / 2, H / 2 + 20, W / 2 + w, H / 2 + 28); g.stroke();
      g.restore();
    }
    if (a2 > 0) {
      g.save(); g.textAlign = 'center'; g.globalAlpha = a2 * 0.85; g.fillStyle = '#cbd5e1';
      g.font = `italic 400 22px ${SERIF}`;
      if ('letterSpacing' in g) g.letterSpacing = '3px';
      g.fillText('Hẹn gặp lại ở Hồi II: Bến Cảng Tây Hồ & Hồ Sơ M&A', W / 2, H / 2 + 74);
      g.restore();
    }
  }
}

function postProcessGrade(g: any, gr: { color: string; a: number; mode?: string }, k: number) {
  if (k <= 0.01) return;
  g.save(); g.globalCompositeOperation = gr.mode || 'soft-light'; g.globalAlpha = gr.a * k; g.fillStyle = gr.color; g.fillRect(0, 0, W, H); g.restore();
}

export const CHAPTERS = SCENES.map((s) => ({ t: s.start, id: s.id }));
export { skyPalette };
