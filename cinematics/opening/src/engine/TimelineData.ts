import { CamKey, cm } from './Camera2D';

export type BgId =
  | 'mountains' | 'seal' | 'rooftop' | 'holo' | 'stage' | 'alley' | 'vault' | 'prison' | 'lake' | 'tunnel'
  | 'river' | 'terrace' | 'palace' | 'moonline' | 'black' | 'orbit' | 'heli';
export type WeatherId = 'rain' | 'redrain' | 'snow' | 'embers' | 'petals' | 'leaves' | 'money' | 'none';

export interface ActorSpec {
  c: string; // id nhân vật
  x: number; y?: number; s?: number; face?: 1 | -1;
  a: string; t0?: number; spd?: number; // anim, offset, tốc độ
  a2?: string; at2?: number; // anim giai đoạn 2 (bắt đầu tại at2 giây trong shot)
  x1?: number; // vị trí kết thúc shot (nội suy tuyến tính)
  kb?: number; // knockback sau at2
  shade?: number; alpha?: number; glow?: number; ring?: boolean; flame?: boolean;
  trail?: 'hand' | 'foot' | 'weapon' | 'all';
  tc?: string; // màu vệt
  fa?: number; elev?: number; // dành cho orbit 3D
}
export type FxKind = 'shock' | 'slash' | 'flash' | 'impact' | 'ifr' | 'bolt' | 'gold' | 'sparks' | 'rocks' | 'boom' | 'shake' | 'text' | 'talisman';
export interface Fx {
  at: number; k: FxKind; x?: number; y?: number; x2?: number; y2?: number; c?: string; r?: number;
  a0?: number; a1?: number; txt?: string; sz?: number; amp?: number;
}
export interface Shot {
  a: number; b: number; name: string; bg: BgId; cam: CamKey; actors: ActorSpec[]; fx?: Fx[];
  weather?: WeatherId; wind?: number; bars?: number; plate?: string; tint?: string; speed?: boolean;
  eyes?: boolean; orbit?: boolean; shake?: number; fog?: string; dark?: number; hey?: string; bolts?: number; gold?: boolean;
}
export interface Section { a: number; b: number; id: number; name: string }
export interface Lyric { a: number; b: number; text: string }

export const SECTIONS: Section[] = [
  { id: 1, a: 0, b: 18, name: 'Intro Trống Trận & Nhị Hồ' },
  { id: 2, a: 18, b: 34, name: 'Verse Mở' },
  { id: 3, a: 34, b: 47, name: 'Nhịp Sáo Trúc + HÔ "HEY!"' },
  { id: 4, a: 47, b: 69, name: 'Verse 1' },
  { id: 5, a: 69, b: 99, name: 'Điệp Khúc 1 – Sakuga' },
  { id: 6, a: 99, b: 112, name: 'Đoạn Lắng Đàn Tranh & Sáo' },
  { id: 7, a: 112, b: 134, name: 'Verse 2' },
  { id: 8, a: 134, b: 162, name: 'Bridge & Hô Vang' },
  { id: 9, a: 162, b: 193, name: 'Điệp Khúc Cao Trào Cuối' },
  { id: 10, a: 193, b: 208, name: 'Outro & Cú Dập Trống Cuối' },
];

export const LYRICS: Lyric[] = [
  { a: 0, b: 18, text: '♪ Trống trận • Nhị hồ ♪' },
  { a: 18, b: 25, text: 'Trăng treo trên đỉnh núi, gió cuốn bụi đường xa…' },
  { a: 25, b: 34, text: 'Một bóng người lặng đứng, đai đỏ bay trong mưa…' },
  { a: 34, b: 47, text: 'HEY! ♪ (sáo trúc) ♪ HEY!' },
  { a: 47, b: 55, text: 'Từ trong đêm sâu, ai nghe lời thề xưa…' },
  { a: 55, b: 62, text: 'Bước chân không lùi, máu lửa khắc tên nhà…' },
  { a: 62, b: 69, text: 'Sương hồ che bóng kẻ, chờ ngày gươm tuốt ra…' },
  { a: 69, b: 77, text: 'VOVINAM! Sáng lên giữa trời cao…' },
  { a: 77, b: 88, text: 'Một đòn xuyên bóng tối, trăm trận chẳng sờn lòng!' },
  { a: 88, b: 99, text: 'VOVINAM! Sắt đá cũng phải tan!' },
  { a: 99, b: 112, text: '♪ Đàn tranh • Sáo ♪  Tuyết rơi Hắc Long Giang…' },
  { a: 112, b: 120, text: 'Bao năm tháng qua, bao vết thương còn đây…' },
  { a: 120, b: 134, text: 'Máu chung một họ, sao đành nhìn nhau thù…' },
  { a: 134, b: 141, text: 'VOVINAM! HEY! HEY!' },
  { a: 141, b: 150, text: 'Nghe núi gọi, nghe sông vọng…' },
  { a: 150, b: 162, text: 'Trống trận vang rền, gươm sáng đêm dài! HEY! HEY!' },
  { a: 162, b: 172, text: 'VOVINAM! Lửa thiêng vẫn trong tim…' },
  { a: 172, b: 183, text: 'Dẫu trời sập đất rung, ta vẫn đứng hiên ngang!' },
  { a: 183, b: 193, text: 'VOVINAM! Vì một chữ "Nhà" – đốt cháy đêm đen!' },
  { a: 193, b: 207, text: '♪ Nhạc dạo ♪' },
  { a: 207, b: 208, text: '' },
];

export interface TitleCue { a: number; b: number; kind: 'title' | 'logo' }
export const TITLES: TitleCue[] = [
  { a: 9.6, b: 18.2, kind: 'title' },
  { a: 207.0, b: 208.0, kind: 'logo' },
];

/* ---------------- helpers dựng shot ---------------- */
const A = (c: string, x: number, a: string, o: Partial<ActorSpec> = {}): ActorSpec => ({ c, x, a, ...o });
const camKinds = {
  face: () => cm(960, 520, 2.7, 960, 505, 3.1),
  act: () => cm(900, 650, 1.5, 1000, 640, 1.7),
  low: () => cm(960, 780, 1.25, 960, 700, 1.4, -5, 3),
  wide: () => cm(960, 620, 1.1, 960, 600, 1.25),
};
const stage = (a: number, b: number, c: string, kind: keyof typeof camKinds, an: string, o: Partial<ActorSpec> = {}, ex: Partial<Shot> = {}): Shot => ({
  a, b, name: ex.name ?? 'Giới thiệu', bg: 'stage', cam: camKinds[kind](), tint: undefined, speed: kind !== 'face',
  actors: [A(c, 960, an, { ring: true, glow: 0.6, ...o })], ...ex,
});
const B = 0.8;
const shots: Shot[] = [];
const push = (...s: Shot[]) => shots.push(...s);

/* ============ 1. INTRO [0:00–0:17] ============ */
push(
  { a: 0, b: 7, name: 'Thập Vạn Đại Sơn dưới trăng bạc', bg: 'mountains', cam: cm(300, 520, 1.0, 1500, 470, 1.15), actors: [], weather: 'none', bars: 1 },
  {
    a: 7, b: 18, name: 'Ấn triện gia tộc nứt vỡ', bg: 'seal', cam: cm(960, 540, 1.7, 960, 540, 1.05), actors: [], bars: 1, weather: 'embers',
    fx: [
      { at: 1.0, k: 'bolt', x: 960, y: 520, c: '#8ac8ff' }, { at: 1.0, k: 'shake', amp: 10 },
      { at: 1.6, k: 'bolt', x: 900, y: 560, c: '#ffd24a' },
      { at: 2.6, k: 'flash', c: '#bfe6ff' }, { at: 2.6, k: 'shock', x: 960, y: 640, c: '#38a8ff', r: 900 }, { at: 2.6, k: 'shake', amp: 24 },
      { at: 3.0, k: 'shock', x: 960, y: 640, c: '#ffd24a', r: 700 },
    ],
  },
);

/* ============ 2. VERSE MỞ [0:18–0:33] ============ */
push(
  { a: 18, b: 22, name: 'Sân thượng mưa đêm neon', bg: 'rooftop', weather: 'rain', wind: 1.4, cam: cm(900, 640, 1.0, 920, 610, 1.35), actors: [A('player', 900, 'idleBack')], bars: 1 },
  { a: 22, b: 25.5, name: 'Ngô Nhất Nghị ngoảnh mặt', bg: 'rooftop', weather: 'rain', wind: 1.4, cam: cm(920, 610, 1.4, 900, 520, 2.0), actors: [A('player', 900, 'turn')], plate: 'player', fx: [{ at: 2.0, k: 'flash', c: '#d6242c' }] },
  { a: 25.5, b: 28.5, name: 'Ánh mắt Việt Võ Đạo', bg: 'rooftop', weather: 'rain', wind: 1.8, cam: cm(900, 500, 2.6, 900, 490, 3.0), actors: [A('player', 900, 'heroic', { t0: 1 })], bolts: 1 },
  { a: 28.5, b: 31, name: 'Họ Phó – phòng tình báo hologram', bg: 'holo', cam: cm(960, 600, 1.1, 1000, 590, 1.3), actors: [A('npc_danempho', 640, 'pointsMap', { ring: false })], plate: 'npc_danempho' },
  { a: 31, b: 34, name: 'Bản đồ Lục Đại Gia Tộc', bg: 'holo', cam: cm(1150, 520, 1.7, 1180, 500, 2.1), actors: [A('npc_danempho', 640, 'pointsMap')] },
);

/* ============ 3. NHỊP SÁO TRÚC + "HEY!" [0:34–0:46] – cắt mỗi phách 0.8s ============ */
const t3 = (i: number) => 34 + i * B;
push(
  stage(t3(0), t3(1), 'boss_vananh', 'face', 'lighter', { t0: 1.4, flame: true }, { name: 'Phó Văn Anh – bật lửa', plate: 'boss_vananh', hey: 'HEY!' }),
  stage(t3(1), t3(2), 'boss_vananh', 'face', 'lighter', { t0: 2.0, flame: true, x: 960 }, { name: 'Phó Văn Anh – ngọn lửa', cam: cm(1010, 640, 2.8, 1010, 630, 3.2) }),
  stage(t3(2), t3(3), 'boss_vananh', 'act', 'combo', { t0: 0.3, trail: 'all', x: 860, x1: 980 }, { name: 'Phó Văn Anh – rút thế' }),
  stage(t3(3), t3(4), 'boss_vananh', 'low', 'heroic', { x: 960 }, { name: 'Phó Văn Anh – áo choàng', wind: 1.8, fx: [{ at: 0.1, k: 'shock', x: 960, y: 880, c: '#f0b43a', r: 500 }] }),
  stage(t3(4), t3(5), 'boss_tiendang', 'face', 'guard', {}, { name: 'Phó Tiến Đăng', plate: 'boss_tiendang', hey: 'HEY!' }),
  stage(t3(5), t3(6), 'boss_tiendang', 'act', 'punch', { trail: 'hand', tc: '#38d6ff', t0: 0.05 }, { name: 'Phó Tiến Đăng – quyền khí' }),
  stage(t3(6), t3(7), 'boss_tiendang', 'wide', 'spinKick', { trail: 'foot', tc: '#38d6ff', t0: 0.2 }, { name: 'Phó Tiến Đăng – xoay cước', fx: [{ at: 0.3, k: 'slash', x: 1000, y: 700, r: 260, a0: 3.4, a1: 6.0, c: '#38d6ff' }] }),
  stage(t3(7), t3(8), 'boss_hoanganh', 'face', 'hoeCarry', {}, { name: 'Phó Đặng Hoàng Anh', plate: 'boss_hoanganh', hey: 'HEY!' }),
  stage(t3(8), t3(9), 'boss_hoanganh', 'act', 'swingHeavy', { t0: 0.3, spd: 1 }, { name: 'Phó Đặng Hoàng Anh – giương cuốc' }),
  stage(t3(9), t3(10), 'boss_hoanganh', 'wide', 'swingHeavy', { t0: 0.4 }, {
    name: 'Cuốc sắt 38kg vỡ đá',
    fx: [{ at: 0.4, k: 'rocks', x: 1180, y: 860 }, { at: 0.4, k: 'shock', x: 1180, y: 870, c: '#f0b43a', r: 600 }, { at: 0.4, k: 'impact', x: 1180, y: 840 }],
  }),
  stage(t3(10), t3(11), 'boss_hoanganh', 'low', 'swingHeavy', { t0: 1.0 }, { name: 'Cuốc sắt – dư chấn', fx: [{ at: 0, k: 'rocks', x: 1100, y: 860 }] }),
  stage(t3(11), t3(12), 'boss_bichlam', 'face', 'guard', {}, { name: 'Đình Bích Lâm', plate: 'boss_bichlam', hey: 'HEY!' }),
  stage(t3(12), t3(13), 'boss_bichlam', 'act', 'punch', { trail: 'hand', tc: '#2fe0a0', t0: 0.05 }, { name: 'Đình Bích Lâm – băng quấn tay' }),
  stage(t3(13), t3(14), 'boss_bichlam', 'wide', 'spinKick', { trail: 'foot', tc: '#2fe0a0', t0: 0.3 }, { name: 'Đình Bích Lâm – xoay người tung cước', fx: [{ at: 0.2, k: 'slash', x: 1000, y: 720, r: 280, a0: 3.4, a1: 6.2, c: '#2fe0a0' }] }),
  stage(t3(14), t3(15), 'boss_bichlam', 'low', 'spinKick', { trail: 'foot', tc: '#2fe0a0', t0: 0.5 }, { name: 'Đình Bích Lâm – cước', fx: [{ at: 0.1, k: 'shock', x: 960, y: 880, c: '#2fe0a0', r: 500 }] }),
  {
    a: 46, b: 47, name: 'Bốn chiến thần Họ Phó – HEY!', bg: 'stage', tint: '#f0b43a', speed: true, cam: cm(960, 640, 1.0, 960, 630, 1.1), hey: 'HEY!',
    actors: [A('boss_vananh', 560, 'heroic', { ring: true, glow: 0.6 }), A('boss_tiendang', 810, 'heroic', { ring: true, glow: 0.6 }), A('boss_hoanganh', 1110, 'heroic', { ring: true, glow: 0.6, s: 2.0 }), A('boss_bichlam', 1370, 'heroic', { ring: true, glow: 0.6 })],
    fx: [{ at: 0, k: 'flash', c: '#ffffff' }],
  },
);

/* ============ 4. VERSE 1 [0:47–1:08] ============ */
push(
  {
    a: 47, b: 50.2, name: 'Hẻm mưa đỏ – Ngô Nhất Nghị lao xuyên bầy lính', bg: 'alley', weather: 'redrain', wind: 1.4, cam: cm(450, 650, 1.3, 1300, 650, 1.3),
    actors: [
      A('player', 300, 'run', { x1: 1000, a2: 'combo', at2: 1.6, trail: 'all', tc: '#38a8ff' }),
      A('thug', 900, 'guard', { face: -1, a2: 'hit', at2: 1.9, kb: 140 }), A('thug', 1200, 'guard', { face: -1, a2: 'hit', at2: 2.35, kb: 160 }),
      A('enemy_blade', 1480, 'duel', { face: -1, a2: 'fly', at2: 2.8, kb: 220 }),
    ],
    fx: [{ at: 1.9, k: 'sparks', x: 1080, y: 620, c: '#ff8a2a' }, { at: 2.35, k: 'sparks', x: 1250, y: 620, c: '#ff8a2a' }, { at: 2.8, k: 'impact', x: 1400, y: 640 }],
  },
  {
    a: 50.2, b: 52.6, name: 'Kho Ngầm Thép (Màn 1-4)', bg: 'vault', weather: 'none', cam: cm(900, 650, 1.2, 1050, 650, 1.3),
    actors: [
      A('player', 640, 'dodge', { a2: 'combo', at2: 1.0, trail: 'all', tc: '#38a8ff' }),
      A('enemy_blade', 960, 'duel', { face: -1, a2: 'hit', at2: 1.5, kb: 120 }), A('enemy_baton', 1220, 'guard', { face: -1, a2: 'hit', at2: 1.9, kb: 120 }),
      A('enemy_shield', 1460, 'block', { face: -1 }),
    ],
    fx: [{ at: 1.5, k: 'sparks', x: 900, y: 620, c: '#ffd24a' }, { at: 1.9, k: 'sparks', x: 1150, y: 620, c: '#ffd24a' }],
  },
  { a: 52.6, b: 54.4, name: 'Hứa Vũ Đại sau song sắt', bg: 'prison', cam: cm(960, 540, 1.8, 960, 520, 2.1), dark: 0.5, fog: '#7a1a30', actors: [A('npc_huavudai', 960, 'arrogant', { shade: 0.45 })], plate: 'npc_huavudai' },
  {
    a: 54.4, b: 57, name: 'Hẻm mưa đỏ – liên hoàn quyền cước', bg: 'alley', weather: 'redrain', wind: 1.2, cam: cm(900, 650, 1.4, 1000, 620, 1.5, -3, 2),
    actors: [
      A('player', 700, 'combo', { trail: 'all', tc: '#38a8ff', t0: 0.05 }),
      A('thug', 1000, 'guard', { face: -1, a2: 'hit', at2: 0.4, kb: 90 }), A('enemy_blade', 1200, 'duel', { face: -1, a2: 'fly', at2: 1.0, kb: 200 }), A('thug', 1420, 'guard', { face: -1, a2: 'hit', at2: 1.7, kb: 80 }),
    ],
    fx: [{ at: 0.4, k: 'sparks', x: 940, y: 620, c: '#ff8a2a' }, { at: 1.0, k: 'impact', x: 1100, y: 620 }, { at: 1.7, k: 'sparks', x: 1280, y: 620, c: '#ff8a2a' }],
  },
  {
    a: 57, b: 59.4, name: 'Châu Ngọc Thiên Khánh phóng bùa nổ đỏ', bg: 'terrace', tint: '#a01828', weather: 'embers', dark: 0.35, cam: cm(1000, 640, 1.2, 1100, 640, 1.35),
    actors: [A('boss_thienkhanh', 680, 'cast', { trail: 'hand', tc: '#ff4a2a' }), A('thug', 1380, 'guard', { face: -1, a2: 'fly', at2: 1.15, kb: 240 })], plate: 'boss_thienkhanh',
    fx: [{ at: 0.72, k: 'talisman', x: 800, y: 560, x2: 1300, y2: 660, c: '#ff3a2a' }, { at: 1.15, k: 'boom', x: 1330, y: 660, r: 340 }, { at: 1.15, k: 'shock', x: 1330, y: 860, c: '#ff4a2a', r: 480 }, { at: 1.15, k: 'shake', amp: 14 }],
  },
  {
    a: 59.4, b: 62.6, name: 'Kho Ngầm Thép – tổng lực', bg: 'vault', cam: cm(600, 650, 1.2, 1100, 650, 1.35),
    actors: [
      A('player', 380, 'run', { x1: 1000, a2: 'flyKick', at2: 1.2, trail: 'all', tc: '#38a8ff' }),
      A('enemy_shield', 1000, 'block', { face: -1, a2: 'fly', at2: 1.85, kb: 260 }), A('enemy_blade', 1250, 'duel', { face: -1, a2: 'hit', at2: 2.3, kb: 100 }), A('thug', 1500, 'guard', { face: -1 }),
    ],
    fx: [{ at: 1.85, k: 'impact', x: 1050, y: 600 }, { at: 1.85, k: 'shock', x: 1050, y: 860, c: '#38a8ff', r: 460 }],
  },
  {
    a: 62.6, b: 65.4, name: 'Mặt hồ sương đêm – Đình Danh Thuần & Ngô Đào Tử', bg: 'lake', weather: 'petals', cam: cm(960, 620, 1.2, 980, 600, 1.4),
    actors: [A('boss_danhthuan', 760, 'idle', { glow: 0.3 }), A('boss_daotu', 1180, 'idle', { face: -1, glow: 0.3, t0: 1 })], plate: 'boss_danhthuan', dark: 0.25,
  },
  {
    a: 65.4, b: 69, name: 'Hẻm mưa đỏ – xoay cước hạ gục bầy lính', bg: 'alley', weather: 'redrain', wind: 1.5, cam: cm(500, 650, 1.3, 1100, 650, 1.4),
    actors: [
      A('player', 200, 'run', { x1: 1000, a2: 'spinKick', at2: 2.0, trail: 'all', tc: '#ffd24a' }),
      A('thug', 1020, 'guard', { face: -1, a2: 'fly', at2: 2.55, kb: 280 }), A('enemy_baton', 1250, 'guard', { face: -1, a2: 'fly', at2: 2.75, kb: 280 }), A('enemy_blade', 1470, 'guard', { face: -1, a2: 'fly', at2: 2.95, kb: 280 }),
    ],
    fx: [{ at: 2.55, k: 'impact', x: 1090, y: 620 }, { at: 3.5, k: 'flash', c: '#ffffff' }],
  },
);

/* ============ 5. ĐIỆP KHÚC 1 [1:09–1:38] ============ */
const eAt = (id: string, x: number, at: number, kb = 200): ActorSpec => A(id, x, 'guard', { face: -1, a2: 'fly', at2: at, kb });
push(
  {
    a: 69, b: 72.4, name: 'Sakuga – Đòn Chân Kẹp Cổ', bg: 'alley', weather: 'rain', wind: 1.8, bars: 0, speed: true, cam: cm(500, 640, 1.2, 1050, 640, 1.5, -2, 3), hey: 'VOVINAM!',
    actors: [A('player', 400, 'run', { x1: 1100, a2: 'flyKick', at2: 0.3, trail: 'all', tc: '#38a8ff', glow: 0.5 }), eAt('thug', 760, 0.95), eAt('enemy_blade', 900, 1.15), eAt('enemy_baton', 1040, 1.35)],
    fx: [{ at: 0, k: 'flash', c: '#ffffff' }, { at: 0.95, k: 'impact', x: 800, y: 560 }, { at: 1.15, k: 'sparks', x: 940, y: 560, c: '#ffd24a' }, { at: 1.35, k: 'impact', x: 1080, y: 560 }],
  },
  {
    a: 72.4, b: 75, name: 'Sakuga – quyền cận cảnh', bg: 'alley', weather: 'rain', bars: 0, speed: true, cam: cm(930, 600, 2.0, 980, 590, 2.35, 2, -2),
    actors: [A('player', 800, 'punch', { trail: 'hand', tc: '#38a8ff' }), A('enemy_guard', 1010, 'guard', { face: -1, a2: 'hit', at2: 0.35, kb: 20 })],
    fx: [{ at: 0.4, k: 'impact', x: 960, y: 580 }, { at: 0.9, k: 'sparks', x: 960, y: 580, c: '#ffd24a' }, { at: 1.5, k: 'impact', x: 960, y: 580 }, { at: 2.1, k: 'sparks', x: 960, y: 580, c: '#38a8ff' }],
  },
  {
    a: 75, b: 78.6, name: 'Hầm ngầm – Bích Lâm & Văn Anh tựa lưng', bg: 'tunnel', bars: 0, speed: true, cam: cm(910, 650, 1.3, 910, 640, 1.5),
    actors: [
      A('boss_vananh', 945, 'combo', { trail: 'all', tc: '#f0b43a' }), A('boss_bichlam', 875, 'punch', { face: -1, trail: 'all', tc: '#2fe0a0' }),
      A('thug', 1280, 'guard', { face: -1, a2: 'hit', at2: 0.6, kb: 120 }), A('enemy_baton', 540, 'guard', { face: 1, a2: 'fly', at2: 1.2, kb: 160 }), A('enemy_shield', 1480, 'block', { face: -1 }),
    ],
    fx: [{ at: 0.6, k: 'sparks', x: 1180, y: 620, c: '#ffd24a' }, { at: 1.2, k: 'impact', x: 640, y: 620 }, { at: 2.0, k: 'shock', x: 910, y: 880, c: '#2fe0a0', r: 520 }],
  },
  {
    a: 78.6, b: 81.6, name: 'Sakuga – bay người liên hoàn', bg: 'alley', weather: 'rain', bars: 0, speed: true, cam: cm(950, 650, 1.35, 1000, 630, 1.55, -8, 4),
    actors: [
      A('player', 760, 'combo', { trail: 'all', tc: '#38a8ff', glow: 0.5 }), A('thug', 1020, 'guard', { face: -1, a2: 'hit', at2: 0.4, kb: 60 }),
      A('enemy_blade', 1250, 'duel', { face: -1, a2: 'fly', at2: 1.3, kb: 220 }), A('enemy_baton', 480, 'guard', { a2: 'hit', at2: 1.9, kb: 60 }),
    ],
    fx: [{ at: 0.4, k: 'impact', x: 960, y: 600 }, { at: 1.3, k: 'impact', x: 1150, y: 600 }, { at: 2.2, k: 'sparks', x: 700, y: 600, c: '#38a8ff' }],
  },
);
const rap: { c: string; an: string; cam: CamKey; t0: number }[] = [
  { c: 'thug', an: 'kick', cam: cm(920, 620, 2.0, 980, 610, 2.2, 4, 0), t0: 0.15 },
  { c: 'enemy_blade', an: 'flyKick', cam: cm(900, 760, 1.3, 1000, 700, 1.5, -6, 3), t0: 0 },
  { c: 'enemy_shield', an: 'punch', cam: cm(960, 600, 2.3, 1000, 600, 2.6, -3, 2), t0: 0.05 },
  { c: 'enemy_baton', an: 'spinKick', cam: cm(960, 650, 1.6, 960, 650, 1.9, 6, -2), t0: 0.2 },
  { c: 'enemy_armored', an: 'combo', cam: cm(980, 600, 2.0, 940, 590, 2.4, -5, 2), t0: 0.62 },
];
rap.forEach((r, i) => {
  const a = 81.6 + i * B;
  push({
    a, b: a + B, name: `Sakuga – nhịp ${i + 1}/5`, bg: i % 2 ? 'vault' : 'alley', weather: 'rain', bars: 0, speed: true, cam: r.cam,
    actors: [A('player', 800, r.an, { t0: r.t0, trail: 'all', tc: i % 2 ? '#ffd24a' : '#38a8ff', glow: 0.5 }), A(r.c, 1060, 'guard', { face: -1, a2: 'hit', at2: 0.3, kb: 50 })],
    fx: [{ at: 0.3, k: 'impact', x: 1000, y: 620 }, { at: 0.3, k: 'shock', x: 1000, y: 870, c: '#38a8ff', r: 380 }],
  });
});
push(
  {
    a: 85.6, b: 89, name: 'Hầm ngầm – Bích Lâm & Văn Anh chiến đấu', bg: 'tunnel', bars: 0, speed: true, cam: cm(900, 660, 1.2, 1000, 640, 1.45, 3, -2),
    actors: [
      A('boss_bichlam', 760, 'spinKick', { trail: 'foot', tc: '#2fe0a0' }), A('boss_vananh', 1000, 'drawSword', { a2: 'combo', at2: 1.2, trail: 'all', tc: '#f0b43a' }),
      A('enemy_armored', 1180, 'guard', { face: -1, a2: 'hit', at2: 0.6, kb: 70 }), A('enemy_blade', 1420, 'duel', { face: -1, a2: 'fly', at2: 2.0, kb: 200 }),
    ],
    fx: [{ at: 0.6, k: 'impact', x: 1100, y: 640 }, { at: 2.0, k: 'impact', x: 1330, y: 640 }],
  },
  {
    a: 89, b: 93, name: 'Triệu Đình An dựng khiên lục giác', bg: 'terrace', weather: 'embers', cam: cm(960, 650, 1.1, 1000, 620, 1.5),
    actors: [A('boss_hoanganh', 560, 'hoeCarry', { x1: 700 }), A('boss_dinhan', 1280, 'guard', { face: -1, glow: 0.4 })], plate: 'boss_dinhan',
  },
  {
    a: 93, b: 96, name: 'Hoàng Anh giương cuốc 38kg', bg: 'terrace', weather: 'embers', cam: cm(980, 660, 1.5, 1000, 640, 1.8), shake: 3,
    actors: [A('boss_hoanganh', 700, 'swingHeavy', { t0: -0.2, glow: 0.5 }), A('boss_dinhan', 1280, 'block', { face: -1, glow: 0.4 })],
  },
  {
    a: 96, b: 99, name: 'Cuốc sắt nện khiên lục giác – sóng xung kích', bg: 'terrace', weather: 'embers', bars: 0, cam: cm(1000, 640, 1.9, 1000, 650, 1.35),
    actors: [A('boss_hoanganh', 700, 'swingHeavy', { t0: 2.8, spd: 1, glow: 0.6 }), A('boss_dinhan', 1280, 'block', { face: -1, a2: 'hit', at2: 0, kb: 150, glow: 0.4 })],
    fx: [
      { at: 0, k: 'ifr' }, { at: 0, k: 'impact', x: 1160, y: 650 }, { at: 0, k: 'shock', x: 1160, y: 860, c: '#ffcc33', r: 900 }, { at: 0.12, k: 'shock', x: 1160, y: 860, c: '#ff7a2a', r: 700 },
      { at: 0, k: 'rocks', x: 1160, y: 860 }, { at: 0, k: 'shake', amp: 30 }, { at: 0.05, k: 'sparks', x: 1160, y: 650, c: '#ffd24a' }, { at: 0, k: 'text', txt: 'RẦM!', sz: 200, c: '#ffcc33' },
    ],
  },
);

/* ============ 6. ĐOẠN LẮNG [1:39–1:51] ============ */
push(
  {
    a: 99, b: 103.5, name: 'Hắc Long Giang – Phó Dung Hải cô độc', bg: 'river', weather: 'snow', wind: 1.2, bars: 1, fog: '#8aa0c8', cam: cm(900, 620, 1.1, 920, 560, 1.7),
    actors: [A('boss_dunghai', 900, 'heroic', { shade: 0.35 })], plate: 'boss_dunghai',
  },
  {
    a: 103.5, b: 106, name: 'Đôi mắt đỏ rực dưới dải băng trán', bg: 'river', weather: 'snow', wind: 1.2, eyes: true, fog: '#8aa0c8', cam: cm(935, 478, 3.4, 935, 468, 4.0),
    actors: [A('boss_dunghai', 900, 'heroic', { shade: 0.25 })], fx: [{ at: 0.6, k: 'bolt', x: 800, y: 460, c: '#ff3a4a' }],
  },
  {
    a: 106, b: 109.5, name: 'Đoạn Nghĩa Đài – Ngô Giang Mạnh rút hàn kiếm', bg: 'terrace', tint: '#4a8ae0', weather: 'snow', wind: 0.8, fog: '#bfe0ff', cam: cm(900, 640, 1.2, 940, 600, 1.6),
    actors: [A('boss_giangmanh', 900, 'drawSword', { glow: 0.4 })], plate: 'boss_giangmanh',
    fx: [{ at: 1.3, k: 'shock', x: 900, y: 870, c: '#7ac8ff', r: 760 }, { at: 1.3, k: 'flash', c: '#bfe6ff' }, { at: 1.3, k: 'sparks', x: 1010, y: 640, c: '#bfe6ff', r: 0 }],
  },
  {
    a: 109.5, b: 112, name: 'Hàn kiếm tỏa sương giá', bg: 'terrace', tint: '#4a8ae0', weather: 'snow', fog: '#bfe0ff', cam: cm(1050, 640, 2.2, 1030, 620, 2.6),
    actors: [A('boss_giangmanh', 900, 'drawSword', { t0: 1.8, trail: 'weapon', tc: '#7ac8ff' })],
  },
);

/* ============ 7. VERSE 2 [1:52–2:13] ============ */
const guards = (shade: number): ActorSpec[] => [
  A('enemy_guard', 1330, 'idle', { face: -1, y: 800, s: 1.95, shade, t0: 0.3 }), A('enemy_armored', 1470, 'idle', { face: -1, y: 800, s: 1.95, shade, t0: 0.9 }),
  A('enemy_guard', 1610, 'idle', { face: -1, y: 800, s: 1.95, shade, t0: 1.4 }), A('enemy_armored', 1750, 'idle', { face: -1, y: 800, s: 1.95, shade, t0: 0.1 }),
  A('enemy_guard', 1190, 'idle', { face: -1, y: 800, s: 1.95, shade, t0: 1.7 }),
];
push(
  {
    a: 112, b: 118, name: 'Đại Điện – Triệu Vinh Tâm bước ra lan can', bg: 'palace', weather: 'embers', wind: 1.0, bars: 1, cam: cm(950, 740, 1.1, 960, 660, 1.45),
    actors: [...guards(0.3), A('boss_vinhtam', 700, 'walk', { x1: 1000, a2: 'arrogant', at2: 4.3, glow: 0.5 })], plate: 'boss_vinhtam',
  },
  { a: 118, b: 122, name: 'Vinh Tâm ngạo mạn', bg: 'stage', tint: '#ffcc33', speed: false, cam: cm(960, 500, 3.0, 960, 480, 3.3), actors: [A('boss_vinhtam', 960, 'arrogant', { ring: true, glow: 0.7 })] },
  {
    a: 122, b: 125.2, name: 'Triệu Đình An quỳ một gối', bg: 'palace', weather: 'embers', cam: cm(900, 700, 1.4, 900, 650, 1.7),
    actors: [A('boss_dinhan', 900, 'kneelRise', { spd: 0.05, t0: 0.2, glow: 0.4 }), A('boss_vinhtam', 1500, 'arrogant', { face: -1, y: 800, s: 1.9, shade: 0.2 }), ...guards(0.35).slice(0, 2)],
  },
  {
    a: 125.2, b: 128, name: 'Triệu Đình An bật dậy vung chùy', bg: 'palace', weather: 'embers', cam: cm(960, 650, 1.6, 1000, 650, 1.4),
    actors: [A('boss_dinhan', 900, 'kneelRise', { t0: 1.0, glow: 0.6, trail: 'weapon', tc: '#ffcc33' }), A('boss_vinhtam', 1500, 'arrogant', { face: -1, y: 800, s: 1.9, shade: 0.2 }), ...guards(0.35).slice(0, 2)],
    fx: [{ at: 0.82, k: 'slash', x: 1050, y: 700, r: 300, a0: 3.9, a1: 6.1, c: '#ffcc33' }, { at: 0.9, k: 'shock', x: 1050, y: 870, c: '#ffcc33', r: 600 }, { at: 0.9, k: 'shake', amp: 18 }],
  },
  {
    a: 128, b: 131, name: 'Đối đầu gia tộc – Văn Anh vs Vinh Tâm', bg: 'palace', weather: 'rain', wind: 1.4, cam: cm(940, 640, 1.0, 940, 640, 1.2),
    actors: [A('boss_vananh', 560, 'guard', { glow: 0.5 }), A('boss_vinhtam', 1360, 'arrogant', { face: -1, glow: 0.5 })], fx: [{ at: 1.4, k: 'gold', x: 940, y: 0, c: '#ffd24a' }],
  },
  {
    a: 131, b: 134, name: 'Bi kịch Họ Phó – Họ Đình', bg: 'alley', weather: 'redrain', wind: 0.8, dark: 0.2, cam: cm(930, 640, 1.5, 930, 630, 1.15),
    actors: [A('boss_bichlam', 700, 'sad'), A('boss_hoanganh', 960, 'sad', { t0: 0.7 }), A('player', 1220, 'sad', { face: -1, t0: 1.1 })],
  },
);

/* ============ 8. BRIDGE & HÔ VANG [2:14–2:41] – 4 cặp đấu cắt xen mỗi 2 phách ============ */
const camVar = (v: number, base: [number, number]): CamKey => {
  const [bx, by] = base;
  return [cm(bx, by, 1.1, bx + 40, by - 10, 1.25), cm(bx - 20, by, 1.4, bx + 30, by - 10, 1.55, -4, 3), cm(bx, by + 110, 1.5, bx, by + 70, 1.75, 3, -3), cm(bx + 60, by - 20, 1.25, bx - 20, by - 10, 1.6)][v % 4];
};
const bossSeq: [string, string, 'alley' | 'vault'][] = [['boss_haclang', 'duel', 'alley'], ['boss_thietquyen', 'punch', 'vault'], ['boss_huyetanh', 'dualDance', 'alley'], ['boss_longvuong', 'combo', 'vault']];
for (let i = 0; i < 16; i++) {
  const a = 134 + i * 1.6, v = Math.floor(i / 4), pair = i % 4;
  const base = { a, b: a + 1.6, bars: 1 as number, speed: pair !== 1 } as Pick<Shot, 'a' | 'b' | 'bars' | 'speed'>;
  if (pair === 0) {
    const [bid, ban, bg] = bossSeq[v];
    push({ ...base, name: `(a) Nhất Nghị vs ${bid.replace('boss_', '').toUpperCase()}`, bg, weather: 'rain', cam: camVar(v, [940, 650]), plate: bid,
      actors: [A('player', 760, 'combo', { t0: v * 0.2, trail: 'all', tc: '#38a8ff' }), A(bid, 1170, ban, { face: -1, t0: 0.2, trail: 'weapon', tc: '#ff4050', glow: 0.5 })],
      fx: [{ at: 0.5, k: 'sparks', x: 960, y: 600, c: '#ffd24a' }, { at: 1.1, k: 'impact', x: 980, y: 620 }, { at: 0, k: 'text', txt: i === 0 ? 'HEY!' : '', sz: 160, c: '#fff' }] });
  } else if (pair === 1) {
    push({ ...base, name: '(b) Dung Hải song đao vs Giang Mạnh hàn kiếm – bão tuyết', bg: 'river', weather: 'snow', wind: 2.4, fog: '#aac0e8', cam: camVar(v, [940, 640]),
      actors: [A('boss_dunghai', 740, 'dualDance', { t0: v * 0.15, trail: 'weapon', tc: '#ff3a4a' }), A('boss_giangmanh', 1180, 'duel', { face: -1, t0: 0.3 + v * 0.1, trail: 'weapon', tc: '#7ac8ff' })],
      fx: [{ at: 0.4, k: 'slash', x: 960, y: 640, r: 220, a0: 3.5, a1: 5.8, c: '#ff3a4a' }, { at: 0.8, k: 'slash', x: 960, y: 650, r: 220, a0: 5.8, a1: 3.4, c: '#7ac8ff' }, { at: 1.1, k: 'shock', x: 960, y: 870, c: '#bfe6ff', r: 420 }] });
  } else if (pair === 2) {
    push({ ...base, name: '(c) Hoàng Anh đọ lực đại chùy Đình An', bg: 'terrace', weather: 'embers', shake: 4, cam: camVar(v, [950, 650]),
      actors: [A('boss_hoanganh', 800, v % 2 ? 'swingHeavy' : 'lock', { t0: v * 0.4 - 0.2, glow: 0.4 }), A('boss_dinhan', 1130, 'lock', { face: -1, glow: 0.4, trail: 'weapon', tc: '#ffcc33' })],
      fx: [{ at: 0.4, k: 'impact', x: 960, y: 640 }, { at: 0.4, k: 'shock', x: 960, y: 870, c: '#ffcc33', r: 520 }, { at: 0.4, k: 'sparks', x: 960, y: 640, c: '#ffd24a' }] });
  } else {
    push({ ...base, name: '(d) Tiến Đăng né kiếm xu & bùa chú Thiên Khánh', bg: 'terrace', tint: '#a01828', weather: 'embers', dark: 0.25, cam: camVar(v, [950, 650]),
      actors: [A('boss_tiendang', 700, 'dodge', { a2: 'punch', at2: 1.0, trail: 'all', tc: '#38d6ff' }), A('boss_thienkhanh', 1240, 'cast', { face: -1, t0: v * 0.1, trail: 'weapon', tc: '#ffcc33' })],
      fx: [{ at: 0.3, k: 'talisman', x: 1120, y: 600, x2: 760, y2: 650, c: '#ff3a2a' }, { at: 0.75, k: 'sparks', x: 780, y: 650, c: '#ff4a2a' }, { at: 1.1, k: 'slash', x: 980, y: 640, r: 240, a0: 4.0, a1: 2.6, c: '#ffcc33' }] });
  }
}
push({
  a: 159.6, b: 162, name: 'Giao tranh tổng lực 4 cặp – HEY! HEY!', bg: 'stage', tint: '#ff7a2a', speed: true, bars: 1, cam: cm(960, 650, 0.95, 960, 640, 1.08),
  actors: [
    A('player', 160, 'combo', { s: 1.7, trail: 'all', tc: '#38a8ff' }), A('boss_longvuong', 370, 'guard', { s: 1.7, face: -1 }),
    A('boss_dunghai', 640, 'dualDance', { s: 1.7, trail: 'weapon', tc: '#ff3a4a' }), A('boss_giangmanh', 850, 'duel', { s: 1.7, face: -1, trail: 'weapon', tc: '#7ac8ff' }),
    A('boss_hoanganh', 1120, 'lock', { s: 1.6 }), A('boss_dinhan', 1330, 'lock', { s: 1.6, face: -1 }),
    A('boss_tiendang', 1590, 'punch', { s: 1.7, trail: 'hand', tc: '#38d6ff' }), A('boss_thienkhanh', 1800, 'cast', { s: 1.7, face: -1 }),
  ],
  fx: [{ at: 0, k: 'text', txt: 'HEY!', sz: 220, c: '#ffffff' }, { at: 0.8, k: 'text', txt: 'HEY!', sz: 220, c: '#ffcc33' }, { at: 0.8, k: 'impact', x: 960, y: 700 }, { at: 0, k: 'shock', x: 960, y: 880, c: '#ff7a2a', r: 900 }, { at: 1.6, k: 'flash', c: '#ffffff' }],
});

/* ============ 9. ĐIỆP KHÚC CAO TRÀO CUỐI [2:42–3:12] – orbit 360° ============ */
const orbitActors = (): ActorSpec[] => [
  A('player', 0, 'run', { y: 0, fa: 90, trail: 'all', tc: '#38a8ff', glow: 0.7, ring: true, s: 2.5 }),
  A('boss_vananh', -300, 'combo', { y: 140, fa: 90, glow: 0.5, trail: 'all', tc: '#f0b43a' }), A('boss_tiendang', 300, 'punch', { y: 110, fa: 90, glow: 0.5, trail: 'hand', tc: '#38d6ff' }),
  A('boss_hoanganh', -480, 'swingHeavy', { y: 300, fa: 90, glow: 0.5 }), A('boss_bichlam', 470, 'spinKick', { y: 260, fa: 90, glow: 0.5, trail: 'foot', tc: '#2fe0a0' }),
  A('npc_danempho', -140, 'run', { y: -200, fa: 90 }), A('boss_danhthuan', 160, 'duel', { y: -220, fa: 90, trail: 'weapon', tc: '#22d6b0' }),
  A('enemy_guard', -200, 'guard', { y: 520, fa: -90, a2: 'hit', at2: 1, kb: 0 }), A('enemy_armored', 90, 'block', { y: 560, fa: -90 }), A('enemy_blade', 380, 'duel', { y: 520, fa: -90 }),
  A('enemy_shield', -420, 'block', { y: 560, fa: -90 }), A('thug', 620, 'guard', { y: 480, fa: -90 }), A('boss_haclang', -40, 'duel', { y: 740, fa: -90, shade: 0.35 }),
  A('boss_vinhtam', 0, 'throw', { y: 1000, fa: -90, elev: 120, glow: 1, s: 2.4 }),
];
push(
  { a: 162, b: 172, name: 'Camera 360° – lao vào Đại Điện rực lửa', bg: 'orbit', orbit: true, weather: 'embers', bars: 0, speed: true, gold: true, cam: cm(960, 540, 1.0), actors: orbitActors(), hey: 'VOVINAM!', fx: [{ at: 0, k: 'flash', c: '#ffcc33' }, { at: 0, k: 'shock', x: 960, y: 880, c: '#ffcc33', r: 1100 }] },
  { a: 172, b: 176, name: 'Triệu Vinh Tâm tung mưa vali tiền', bg: 'palace', weather: 'money', gold: true, bars: 0, speed: true, cam: cm(1000, 760, 1.15, 1000, 640, 1.5), actors: [A('boss_vinhtam', 1000, 'throw', { glow: 1, ring: true, trail: 'hand', tc: '#ffcc33' }), ...guards(0.4).slice(0, 3)], fx: [{ at: 0.5, k: 'gold', x: 1000, y: 0, c: '#ffd24a' }, { at: 2.4, k: 'gold', x: 800, y: 0, c: '#ffd24a' }] },
  { a: 176, b: 184, name: 'Camera 360° – hào quang Họ Phó áp đảo', bg: 'orbit', orbit: true, weather: 'embers', bars: 0, speed: true, gold: true, cam: cm(960, 540, 1.0), actors: orbitActors(), fx: [{ at: 0, k: 'shock', x: 960, y: 880, c: '#38a8ff', r: 1000 }, { at: 4, k: 'shock', x: 960, y: 880, c: '#ffcc33', r: 1000 }] },
  { a: 184, b: 188, name: 'Trực thăng thả xe', bg: 'heli', weather: 'embers', bars: 0, speed: false, gold: true, cam: cm(960, 540, 1.0, 1000, 600, 1.2), actors: [], fx: [{ at: 3.0, k: 'boom', x: 1100, y: 860, r: 520 }, { at: 3.0, k: 'shock', x: 1100, y: 900, c: '#ff7a2a', r: 900 }, { at: 3.0, k: 'shake', amp: 26 }] },
  { a: 188, b: 193, name: 'Camera 360° khép vòng – cao trào', bg: 'orbit', orbit: true, weather: 'embers', bars: 0, speed: true, gold: true, cam: cm(960, 540, 1.0), actors: orbitActors(), fx: [{ at: 0, k: 'boom', x: 960, y: 760, r: 700 }, { at: 3.9, k: 'ifr' }, { at: 3.9, k: 'impact', x: 960, y: 640 }, { at: 4.2, k: 'flash', c: '#ffffff' }] },
);

/* ============ 10. OUTRO [3:13–3:28] ============ */
const left = ['player', 'npc_danempho', 'boss_vananh', 'boss_tiendang', 'boss_hoanganh', 'boss_bichlam', 'boss_danhthuan', 'boss_daotu'];
const right = ['boss_vinhtam', 'boss_dinhan', 'npc_huavudai', 'boss_dunghai', 'boss_giangmanh', 'boss_thienkhanh'];
const lineup = (): ActorSpec[] => {
  const back: ActorSpec[] = [
    A('boss_haclang', 470, 'idle', { y: 810, s: 2.5, shade: 0.22, face: 1 }), A('boss_thietquyen', 800, 'idle', { y: 810, s: 2.5, shade: 0.22, face: 1 }),
    A('boss_huyetanh', 1150, 'idle', { y: 810, s: 2.5, shade: 0.22, face: -1 }), A('boss_longvuong', 1480, 'idle', { y: 810, s: 2.5, shade: 0.22, face: -1 }),
    ...[250, 640, 960, 1300, 1690].map((x, i) => A(['thug', 'enemy_guard', 'enemy_shield', 'enemy_armored', 'enemy_blade'][i], x, 'idle', { y: 790, s: 1.9, shade: 0.45, face: x < 960 ? 1 : -1, t0: i * 0.3 })),
  ];
  const l = left.map((c, i) => A(c, 115 + i * 112, 'epic', { y: i % 2 ? 880 : 866, s: 1.62, t0: i * 0.37, glow: 0.55, ring: true }));
  const r = right.map((c, i) => A(c, 1090 + i * 118, 'epic', { y: i % 2 ? 880 : 866, s: 1.62, face: -1, t0: i * 0.41, glow: 0.55, ring: true }));
  return [...back, ...l, ...r];
};
push(
  { a: 193, b: 197.6, name: 'Dàn hàng ngang sử thi – phe Họ Phó & Họ Đình', bg: 'moonline', weather: 'petals', wind: 1.4, bars: 1, cam: cm(540, 690, 1.5, 1400, 690, 1.5), actors: lineup() },
  { a: 197.6, b: 203.2, name: '14 nhân vật chính dưới trăng tròn', bg: 'moonline', weather: 'petals', wind: 1.2, bars: 1, cam: cm(960, 690, 1.08, 960, 680, 1.0), actors: lineup() },
  { a: 203.2, b: 207, name: 'Phe Triệu – ánh sáng đỏ-vàng', bg: 'moonline', weather: 'petals', wind: 1.2, bars: 1, cam: cm(960, 680, 1.0, 1180, 640, 1.35), actors: lineup(), fx: [{ at: 3.2, k: 'shake', amp: 6 }] },
  { a: 207, b: 208, name: 'Logo – VOVINAM: HUYẾT CHIẾN GIA TỘC', bg: 'black', bars: 0, cam: cm(960, 540, 1), actors: [], fx: [{ at: 0, k: 'flash', c: '#ffcc33' }] },
);

export const SHOTS: Shot[] = shots.sort((a, b) => a.a - b.a);

export function findShot(t: number): { shot: Shot; index: number } {
  let lo = 0, hi = SHOTS.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (SHOTS[mid].a <= t) lo = mid; else hi = mid - 1;
  }
  return { shot: SHOTS[lo], index: lo };
}
export const findSection = (t: number) => SECTIONS.find((s) => t >= s.a && t < s.b) ?? SECTIONS[SECTIONS.length - 1];
export const findLyric = (t: number) => LYRICS.find((l) => t >= l.a && t < l.b);
