// Bảng palette + trang bị của đủ 29 model (bám sát sheet reference).
export type HairStyle = 'short' | 'spiky' | 'long' | 'topknot' | 'bald' | 'bun' | 'swept';
export type Hat = 'none' | 'conical' | 'helm' | 'plumeHelm' | 'feathered' | 'headband' | 'bandana' | 'hardhat' | 'visor';
export type BodyStyle = 'gi' | 'suit' | 'robe' | 'vest' | 'armor' | 'sleeveless' | 'tunic';
export type Weapon =
  | 'none' | 'hoe' | 'dual' | 'claw' | 'sword' | 'ice' | 'koi' | 'rod' | 'coin' | 'mace' | 'case'
  | 'baton' | 'blade' | 'riot' | 'chain' | 'darts' | 'daggers' | 'gauntlet' | 'tablet' | 'lighter' | 'energy';
export type Side = 'pho' | 'dinh' | 'ngo' | 'trieu' | 'neutral' | 'boss' | 'enemy';

export interface CharDef {
  id: string;
  name: string;
  sub: string;
  side: Side;
  scale: number;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  hat: Hat;
  hatColor: string;
  body: BodyStyle;
  top: string;
  trim: string;
  pants: string;
  boots: string;
  belt: string;
  sash?: string; // dải đai buông dài
  sleeves: boolean;
  glove?: string;
  scarf?: string;
  cape?: string;
  backItem?: 'basket' | 'roundHat' | 'none';
  eye: string;
  shades?: boolean;
  mask?: string;
  weapon: Weapon;
  weaponB?: Weapon;
  shield?: 'hex';
  aura: string;
  beads?: boolean;
  cross?: boolean;
  emblem?: string;
  stripe?: string; // sọc quần
  armorPlate?: string;
}

const base: Omit<CharDef, 'id' | 'name' | 'sub'> = {
  side: 'enemy', scale: 1, skin: '#d9a679', hair: '#15110f', hairStyle: 'short', hat: 'none', hatColor: '#333',
  body: 'vest', top: '#444', trim: '#888', pants: '#333', boots: '#111', belt: '#222', sleeves: true, eye: '#111',
  weapon: 'none', aura: '#4aa3ff',
};
const C = (id: string, name: string, sub: string, o: Partial<CharDef>): CharDef => ({ ...base, id, name, sub, ...o });

export const CHARACTERS: Record<string, CharDef> = {};
const add = (c: CharDef) => (CHARACTERS[c.id] = c);

// ============ NHÂN VẬT CHÍNH & CÁC GIA TỘC (14) ============
add(C('player', 'Ngô Nhất Nghị', 'Việt Võ Đạo (NV Chính)', {
  side: 'ngo', body: 'gi', top: '#1c3f9e', trim: '#d6242c', pants: '#1a2f78', stripe: '#f2c230', belt: '#d6242c', sash: '#d6242c',
  boots: '#10162e', hair: '#0e0e12', hairStyle: 'spiky', aura: '#38a8ff', emblem: '#d6242c', scale: 1,
}));
add(C('npc_danempho', 'Đàn Em Họ Phó', 'Tình Báo / Công Nghệ', {
  side: 'pho', body: 'suit', top: '#1e2c42', trim: '#3ad0ff', pants: '#161d2b', boots: '#0c0f16', belt: '#3ad0ff',
  hair: '#b9c4d6', hairStyle: 'swept', aura: '#3ad0ff', weapon: 'tablet', scale: 0.96,
}));
add(C('boss_vananh', 'Phó Văn Anh', 'Anh Hai • Hậu Phương Thép', {
  side: 'pho', body: 'robe', top: '#14090d', trim: '#e0b030', pants: '#2a0e18', boots: '#0c0608', belt: '#8e1b3b',
  cape: '#16090f', hair: '#0c0a0a', hairStyle: 'topknot', aura: '#f0b43a', weapon: 'lighter', scale: 1.04, sash: '#8e1b3b',
}));
add(C('boss_tiendang', 'Phó Tiến Đăng', 'Anh Ba • Tiên Phong M&A', {
  side: 'pho', body: 'robe', top: '#10151e', trim: '#38d6ff', pants: '#0f131b', boots: '#07090d', belt: '#38d6ff',
  hair: '#0a0a0e', hairStyle: 'spiky', aura: '#27c8ff', weapon: 'energy', glove: '#38d6ff', scale: 1.02,
}));
add(C('boss_hoanganh', 'Phó Đặng Hoàng Anh', 'Cuốc Sắt 38kg • Đại Sơn', {
  side: 'pho', body: 'tunic', top: '#6d6a3a', trim: '#b99b4f', pants: '#4a4b2c', boots: '#3a2a1a', belt: '#7a2b1f',
  hair: '#1a120c', hairStyle: 'short', hat: 'conical', hatColor: '#c9a24a', backItem: 'basket', aura: '#f0b43a', weapon: 'hoe',
  skin: '#c9946a', scale: 1.1,
}));
add(C('boss_dunghai', 'Phó Dung Hải', 'Ám Sát • Hắc Long Giang', {
  side: 'trieu', body: 'armor', top: '#15151a', trim: '#8a8a95', pants: '#101014', boots: '#08080a', belt: '#b01822',
  scarf: '#d4202c', hat: 'bandana', hatColor: '#d4202c', hair: '#050507', hairStyle: 'short', aura: '#ff3a4a', weapon: 'dual',
  weaponB: 'dual', eye: '#ff2030', armorPlate: '#34343c', scale: 1.0,
}));
add(C('boss_bichlam', 'Đình Bích Lâm', 'Nhị Gia Họ Đình • Tây Hồ', {
  side: 'dinh', body: 'sleeveless', top: '#1fa05a', trim: '#8cf0b0', pants: '#127a44', boots: '#0a3a22', belt: '#0c5a34',
  hair: '#0d0d10', hairStyle: 'bun', aura: '#2fe0a0', glove: '#e8e4d4', weapon: 'gauntlet', scale: 1.0,
}));
add(C('boss_danhthuan', 'Đình Danh Thuần', 'Chủ Gia Tộc Họ Đình', {
  side: 'dinh', body: 'robe', top: '#145a3c', trim: '#3ad0a0', pants: '#0e3e2a', boots: '#082418', belt: '#e0e0d0',
  hair: '#e4e8ee', hairStyle: 'long', aura: '#22d6b0', weapon: 'koi', scale: 1.04,
}));
add(C('npc_huavudai', 'Hứa Vũ Đại', 'Ông Trùm Mạng Lưới Ngầm', {
  side: 'trieu', body: 'robe', top: '#14121a', trim: '#8a1a30', pants: '#17131c', boots: '#07060a', belt: '#5a1020',
  cape: '#4a0e1c', hair: '#0a0a0a', hairStyle: 'swept', aura: '#b0203a', scale: 1.0,
}));
add(C('boss_thienkhanh', 'Châu Ngọc Thiên Khánh', 'Tà Sư • Kiếm Xu Bùa Ngải', {
  side: 'trieu', body: 'robe', top: '#7a1018', trim: '#e8b42a', pants: '#2a0a10', boots: '#120508', belt: '#e8b42a',
  cape: '#5a0c14', hat: 'feathered', hatColor: '#b01822', hair: '#0a0808', hairStyle: 'long', aura: '#ff4a2a', weapon: 'coin', scale: 1.06,
}));
add(C('boss_giangmanh', 'Ngô Giang Mạnh', 'Chủ Tộc Họ Ngô • Hàn Kiếm', {
  side: 'trieu', body: 'robe', top: '#e8f0ff', trim: '#4a8ae0', pants: '#cfe0f8', boots: '#3a5a9a', belt: '#2a5ab0',
  cape: '#9cc4f4', hair: '#f2f5fa', hairStyle: 'long', aura: '#7ac8ff', weapon: 'ice', scale: 1.06,
}));
add(C('boss_daotu', 'Ngô Đào Tử', 'Thái Cực Điều Pháp', {
  side: 'ngo', body: 'tunic', top: '#1f8a68', trim: '#58d6a8', pants: '#146a52', boots: '#2a3a2a', belt: '#f2d02a', sash: '#f2d02a',
  hair: '#101412', hairStyle: 'short', backItem: 'roundHat', hatColor: '#c8a050', aura: '#38e0b0', weapon: 'rod', scale: 1.0,
}));
add(C('boss_dinhan', 'Triệu Đình An', 'Đại Tướng Triệu Gia', {
  side: 'trieu', body: 'armor', top: '#b01820', trim: '#f0bc2a', pants: '#8a1218', boots: '#c9951e', belt: '#f0bc2a',
  hat: 'plumeHelm', hatColor: '#d4a02a', hair: '#1a0e0a', hairStyle: 'short', aura: '#ffb02a', weapon: 'mace', shield: 'hex',
  cape: '#8a0f18', armorPlate: '#e0a82a', scale: 1.14,
}));
add(C('boss_vinhtam', 'Triệu Vinh Tâm', 'Chủ Tộc Họ Triệu (Boss Hồi 1)', {
  side: 'trieu', body: 'robe', top: '#2a0a14', trim: '#f2c230', pants: '#1a0a10', boots: '#0a0508', belt: '#f2c230', sash: '#f2c230',
  hair: '#e6e6ee', hairStyle: 'swept', aura: '#ffcc33', weapon: 'case', beads: true, scale: 1.06, cape: '#3a0c1a',
}));

// ============ BOSS HỒI I (4) ============
add(C('boss_haclang', 'Đao Thủ Hắc Lang', 'Boss Màn 1 • Cửa Ngõ', {
  side: 'boss', body: 'vest', top: '#4a1218', trim: '#d02a34', pants: '#1c1014', boots: '#0a0608', belt: '#d02a34',
  hat: 'bandana', hatColor: '#d02a34', hair: '#0a0a0a', hairStyle: 'short', aura: '#ff3040', weapon: 'claw', scale: 1.06,
}));
add(C('boss_thietquyen', 'Võ Sĩ Thiết Quyền', 'Boss Màn 2 • Kho Thép', {
  side: 'boss', body: 'armor', top: '#3a3420', trim: '#d4b030', pants: '#1a1812', boots: '#e8e8e8', belt: '#d4b030',
  mask: '#222', hair: '#0a0a0a', hairStyle: 'bald', aura: '#e8d030', weapon: 'gauntlet', glove: '#f0f0f0', armorPlate: '#8a7a2a',
  skin: '#c0905c', scale: 1.14,
}));
add(C('boss_huyetanh', 'Đội Trưởng Huyết Ảnh', 'Boss Màn 3 • Hành Lang', {
  side: 'boss', body: 'vest', top: '#7a1030', trim: '#ff4a7a', pants: '#a01838', boots: '#1a0a10', belt: '#ff4a7a',
  hat: 'bandana', hatColor: '#d02a5a', mask: '#d02a5a', hair: '#0a0a0a', hairStyle: 'short', aura: '#ff3a7a', weapon: 'daggers', weaponB: 'daggers', scale: 1.0,
}));
add(C('boss_longvuong', 'Long Vương', 'Boss Màn 4 • Kho Ngầm', {
  side: 'boss', body: 'robe', top: '#14121a', trim: '#f2c230', pants: '#14121a', boots: '#07060a', belt: '#f2c230', sash: '#f2c230',
  hair: '#f2f2f6', hairStyle: 'long', aura: '#ffd02a', scale: 1.1, cape: '#1c1a24',
}));

// ============ KẺ ĐỊCH & VỆ SĨ (11) ============
add(C('thug', 'Côn Đồ Hắc Đạo', 'thug', {
  body: 'vest', top: '#7a4a2c', trim: '#e07a2a', pants: '#8a4a20', boots: '#1a1210', belt: '#e07a2a', hat: 'bandana', hatColor: '#e07a2a',
  weapon: 'blade', aura: '#ff8a2a',
}));
add(C('enemy_guard', 'Vệ Sĩ Triệu Gia', 'enemy_guard', {
  body: 'suit', top: '#5a3a24', trim: '#d09a3a', pants: '#3a2a1c', boots: '#120c08', belt: '#d09a3a', shades: true, aura: '#d09a3a',
}));
add(C('enemy_dodger', 'Võ Sĩ Né Đòn', 'enemy_dodger', {
  body: 'vest', top: '#c0307a', trim: '#ff7ab8', pants: '#e04a98', boots: '#f0f0f0', belt: '#ff7ab8', hair: '#1a0a14', hairStyle: 'bun', aura: '#ff4aa0',
}));
add(C('enemy_baton', 'Lính Côn Tác Chiến', 'enemy_baton', {
  body: 'vest', top: '#4a4a52', trim: '#f2c230', pants: '#e07a20', boots: '#1a1a1e', belt: '#f2c230', hat: 'hardhat', hatColor: '#f2c230',
  weapon: 'baton', aura: '#ff9a20',
}));
add(C('enemy_blade', 'Đao Thủ Huyết Hẻm', 'enemy_blade', {
  body: 'vest', top: '#6a1a22', trim: '#d8d8d8', pants: '#3a1a1e', boots: '#120808', belt: '#d8d8d8', weapon: 'blade', aura: '#ff4a4a',
}));
add(C('enemy_shield', 'Vệ Binh Khiên Thép', 'enemy_shield', {
  body: 'armor', top: '#2a6a4a', trim: '#6af0b0', pants: '#1a4a34', boots: '#0a1a12', belt: '#6af0b0', hat: 'helm', hatColor: '#38c08a',
  weapon: 'riot', aura: '#38e0a0', armorPlate: '#3a8a6a',
}));
add(C('enemy_armored', 'Hộ Vệ Thiết Giáp', 'enemy_armored', {
  body: 'armor', top: '#5a6068', trim: '#9aa4ae', pants: '#3a4048', boots: '#14181c', belt: '#f2c230', hat: 'visor', hatColor: '#6a7078',
  aura: '#8ab8d8', armorPlate: '#7a828c', scale: 1.1,
}));
add(C('enemy_thrower', 'Lính Ném Ám Khí', 'enemy_thrower', {
  body: 'vest', top: '#5a5a62', trim: '#f2d02a', pants: '#3a3a42', boots: '#14141a', belt: '#f2d02a', weapon: 'darts', aura: '#f2d02a',
}));
add(C('enemy_brawler', 'Quyền Thủ Đường Phố', 'enemy_brawler', {
  body: 'sleeveless', top: '#2a2a32', trim: '#29a8ff', pants: '#29a8ff', boots: '#f0f0f0', belt: '#f0f0f0', glove: '#f0f0f0', aura: '#29a8ff',
}));
add(C('enemy_grabber', 'Sát Thủ Xích Sắt', 'enemy_grabber', {
  body: 'vest', top: '#3a4a7a', trim: '#38a8ff', pants: '#2a2a42', boots: '#101018', belt: '#38a8ff', hat: 'bandana', hatColor: '#3a5ad0',
  weapon: 'chain', aura: '#3a7aff',
}));
add(C('enemy_medic', 'Quân Y Hắc Đạo', 'enemy_medic', {
  body: 'vest', top: '#7a2a4a', trim: '#f0f0f0', pants: '#e08ab0', boots: '#2a1018', belt: '#f0f0f0', cross: true, hair: '#2a1018', hairStyle: 'bun',
  aura: '#4aff9a',
}));

export const CHAR_IDS = Object.keys(CHARACTERS);
