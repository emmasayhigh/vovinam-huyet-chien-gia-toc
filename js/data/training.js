/**
 * VOVINAM: HUYET CHIEN GIA TOC
 * js/data/training.js - Du lieu vo si va bai khao hach Vo Duong.
 *
 * Chi chua du lieu UI/gameplay; logic nam trong js/ui/training/*.
 */

// =========================================================================
// DANH SÁCH CAO THỦ LUYỆN VÕ (100% MỞ KHÓA TRONG VÕ ĐƯỜNG)
// =========================================================================
const TRAINING_CHARACTERS = [
  {
    id: 'nghi',
    name: 'Ngô Nhất Nghị',
    shortName: 'Nghị',
    title: 'Sát Thần Việt Võ Đạo',
    faction: 'Vovinam',
    badge: '★ VOVINAM',
    icon: '🥋',
    color: '#00d2ff',
    image: 'assets/images/characters/char_hero_nghi.png',
    desc: 'Đòn chân kẹp cổ, combo liên hoàn, chưởng sấm sét'
  },
  {
    id: 'dinhan',
    name: 'Triệu Đình An',
    shortName: 'Đình An',
    title: 'Thiết Bích Cận Vệ',
    faction: 'Họ Triệu',
    badge: '♛ TRIỆU GIA',
    icon: '🛡️',
    color: '#d4a017',
    image: 'assets/images/characters/char_dinhan.png',
    desc: 'Kim Cang Hộ Thể, Đỡ đòn phản chấn, Thủ cực kỳ vững'
  },
  {
    id: 'vinhtam',
    name: 'Triệu Vinh Tâm',
    shortName: 'Vinh Tâm',
    title: 'Thủ Lĩnh Triệu Gia',
    faction: 'Họ Triệu',
    badge: '♛ TRIỆU GIA',
    icon: '💼',
    color: '#d8a74c',
    image: 'assets/images/characters/char_vinhtam.png',
    desc: 'Ném vali tiền, xì hơi đẩy lùi và gọi trực thăng thả ba siêu xe'
  },
  {
    id: 'hoanganh',
    name: 'Phó Đặng Hoàng Anh',
    shortName: 'Hoàng Anh',
    title: 'Trấn Thủ Đại Sơn',
    faction: 'Họ Phó',
    badge: '⬡ PHÓ GIA',
    icon: '⛰️',
    color: '#f59e0b',
    image: 'assets/images/characters/char_hoanganh.png',
    desc: 'Trường đao trảm lôi, Super Armor càn quét diện rộng'
  },
  {
    id: 'bichlam',
    name: 'Đình Bích Lâm',
    shortName: 'Bích Lâm',
    title: 'Đồng Minh Ngang Tàng',
    clanId: 'dinh',
    faction: 'Họ Đình',
    badge: '✧ HỌ ĐÌNH',
    icon: '🌪️',
    color: '#22c55e',
    image: 'assets/images/characters/char_bichlam.png',
    desc: 'Cuồng phong quyền cước, áp sát tốc độ, phản công đẩy văng'
  },
  {
    id: 'dunghai',
    name: 'Phó Dung Hải',
    shortName: 'Dung Hải',
    title: 'Kẻ Bị Khai Trừ',
    clanId: 'pho',
    faction: 'Họ Phó (Khai Trừ)',
    badge: '⬡ HỌ PHÓ',
    icon: '🗡️',
    color: '#84cc16',
    image: 'assets/images/characters/char_dunghai.png',
    desc: 'Song đao xuất huyết, phi tiêu tầm xa, biến ảo khôn lường'
  },
  {
    id: 'huavudai',
    name: 'Hứa Vũ Đại',
    shortName: 'Vũ Đại',
    title: 'Ông Trùm Mạng Lưới Ngầm',
    clanId: 'hua',
    faction: 'Hắc Đạo',
    badge: '◈ HẮC ĐẠO',
    icon: '👑',
    color: '#ef4444',
    image: 'assets/images/characters/char_huavudai.png',
    desc: 'Quyền trượng trấn áp, hào quang lãnh tụ, triệu hồi hỏa lực'
  },
  {
    id: 'giangmanh',
    name: 'Ngô Giang Mạnh',
    shortName: 'Giang Mạnh',
    title: 'Gia Chủ Bóng Tối',
    faction: 'Họ Ngô',
    badge: '◆ NGÔ GIA',
    icon: '❄️',
    color: '#38bdf8',
    image: 'assets/images/characters/char_giangmanh.png',
    desc: 'Thiết sa chưởng, kiếm khí băng hàn, phản công trừng phạt'
  },
  {
    id: 'vananh',
    name: 'Phó Văn Anh',
    shortName: 'Văn Anh',
    title: 'Anh Hai — Hậu Phương Thép',
    faction: 'Họ Phó',
    badge: '⬡ PHÓ GIA',
    icon: '🪙',
    color: '#f59e0b',
    image: 'assets/images/characters/char_vananh.png',
    desc: 'Thiết quyền Habana, gác súng giảm thanh, giáp hậu phương thép'
  },
  {
    id: 'tiendang',
    name: 'Phó Tiến Đăng',
    shortName: 'Tiến Đăng',
    title: 'Anh Ba — Tiên Phong Tác Chiến',
    faction: 'Họ Phó',
    badge: '⬡ PHÓ GIA',
    icon: '💎',
    color: '#38bdf8',
    image: 'assets/images/characters/char_tiendang.png',
    desc: 'Combo 5 nhịp tốc độ cao, lướt xuyên lưng, bẫy ngược phản gián'
  },
  {
    id: 'thienkhanh',
    name: 'Châu Ngọc Thiên Khánh',
    shortName: 'Thiên Khánh',
    title: 'Tà Sư Bùa Ngải — Kiếm Xu Thiêu Hồn',
    clanId: 'hua',
    faction: 'Hắc Đạo • Triệu Môn',
    badge: '◈ HẮC ĐẠO',
    icon: '🔥',
    color: '#dc2626',
    image: 'assets/images/characters/char_thienkhanh.png',
    desc: 'Múa Kiếm Xu rực lửa, triệu hồi Hỏa Âm Binh, khắc hiệu ứng Thiêu Đốt'
  },
  {
    id: 'danhthuan',
    name: 'Đình Danh Thuần',
    shortName: 'Danh Thuần',
    title: 'Chủ Gia Tộc Họ ĐÌNH — Thiên Trì Thủy Các (Thử Raid)',
    clanId: 'dinh',
    faction: 'Họ Đình',
    badge: '✧ HỌ ĐÌNH',
    icon: '🎏',
    color: '#10b981',
    image: 'assets/images/characters/char_danhthuan.png',
    desc: 'Hồ Cá Koi Thiên Trì [W+U], Nước Chảy Tiền Về & Cá Chép Vượt Vũ Môn'
  },
  {
    id: 'daotu',
    name: 'Ngô Đào Tử',
    shortName: 'Đào Tử',
    title: 'Thợ Câu Hồ Tây — Thái Cực Điếu Pháp (Thử Raid)',
    clanId: 'ngo',
    faction: 'Họ Ngô',
    badge: '❖ HỌ NGÔ',
    icon: '🎣',
    color: '#14b8a6',
    image: 'assets/images/characters/char_daotu.png',
    desc: 'Thái Cực Mượn Lực, Quăng Mồi Kéo Giật [W+U] & Khuất Phục Cá Vạn Cân'
  }
];

// Bổ sung clanId chuẩn hóa cho toàn bộ danh sách Võ Đường
for (const c of TRAINING_CHARACTERS) {
  if (!c.clanId && typeof ClanSystem !== 'undefined' && ClanSystem.getCharacterClan) {
    c.clanId = ClanSystem.getCharacterClan(c.id).clanId;
  } else if (!c.clanId) {
    if (c.faction === 'Họ Phó') c.clanId = 'pho';
    else if (c.faction === 'Họ Triệu') c.clanId = 'trieu';
    else if (c.faction === 'Họ Ngô') c.clanId = 'ngo';
    else if (c.faction === 'Vovinam') c.clanId = 'vovinam';
  }
}

// Bảo đảm không bao giờ bị trùng lặp ID võ sĩ (Unique Deduplication)
const _dedupMap = new Map();
for (const c of TRAINING_CHARACTERS) {
  if (!_dedupMap.has(c.id)) _dedupMap.set(c.id, c);
}
const UNIQUE_TRAINING_CHARACTERS = Array.from(_dedupMap.values());

if (typeof window !== 'undefined') {
  window.TRAINING_CHARACTERS = UNIQUE_TRAINING_CHARACTERS;
}
if (typeof global !== 'undefined') {
  global.TRAINING_CHARACTERS = UNIQUE_TRAINING_CHARACTERS;
}

const TRAINING_DRILLS = [
      {
        id: 'drill_move_attack',
        title: 'BÀI 1: DI CHUYỂN & TẤN CÔNG CƠ BẢN',
        desc: 'Làm quen bộ pháp và đòn quyền cước Vovinam.',
        keys: '<kbd>A</kbd> <kbd>D</kbd> <kbd>W</kbd> <kbd>S</kbd> + Đấm <kbd>J</kbd> (3 lần) & Đá <kbd>K</kbd> (3 lần)',
        target: 6,
        type: 'combo_count',
        dummyMode: 'idle',
        hint: 'Bấm W/S để di chuyển theo chiều sâu sàn đấu. Bấm J để đấm thẳng, K để đá tống.'
      },
      {
        id: 'drill_dodge',
        title: 'BÀI 2: NÉ THÂN PHÁP (PERFECT DODGE)',
        desc: 'Nhìn nhịp chuẩn bị của đối thủ, bấm Né đúng lúc để kích hoạt Thân Pháp Vô Lỗi.',
        keys: 'Bấm <kbd>L</kbd> (hoặc <kbd>Shift</kbd>) khi thanh nhịp chuyển sang VÙNG HOÀN HẢO',
        target: 3,
        type: 'dodge_count',
        dummyMode: 'telegraph_hand',
        hint: 'Khi mộc nhân chuẩn bị vung tay (thanh đỏ đầy), bấm L ngay tức thì để né hoàn hảo!'
      },
      {
        id: 'drill_counter_hand',
        title: 'BÀI 3: ĐỠ & PHẢN ĐÒN TAY VOVINAM',
        desc: 'Đón đầu đòn đấm của đối thủ bằng thế bắt tay / chỏ lật phá thế.',
        keys: 'Nhấn <kbd>U</kbd> + <kbd>J</kbd> khi mộc nhân vung đòn tay',
        target: 2,
        type: 'counter_hand_count',
        dummyMode: 'telegraph_hand',
        hint: 'Quan sát vệt sáng tay đối thủ, bấm đồng thời U và J để phản đòn tay.'
      },
      {
        id: 'drill_counter_leg',
        title: 'BÀI 4: GẠT & PHẢN ĐÒN CHÂN VOVINAM',
        desc: 'Gạt cước đối thủ và quét ngã phá trụ cực kỳ uy lực.',
        keys: 'Nhấn <kbd>U</kbd> + <kbd>K</kbd> khi mộc nhân vung đòn chân',
        target: 2,
        type: 'counter_leg_count',
        dummyMode: 'telegraph_leg',
        hint: 'Quan sát mộc nhân chuẩn bị đá quét, nhấn U và K để gạt chân quét ngã!'
      },
      {
        id: 'drill_combos',
        title: 'BÀI 5: BỘ PHÁP LIÊN HOÀN COMBO',
        desc: 'Thực hiện các chuỗi liên hoàn quyền cước: J -> J -> K hoặc J -> K -> K.',
        keys: '<kbd>J</kbd> → <kbd>J</kbd> → <kbd>K</kbd> (Liên Hoàn Quyền Cước)',
        target: 2,
        type: 'combos_executed',
        dummyMode: 'idle',
        hint: 'Đánh nhịp nhàng từng đòn một để chuỗi combo kết nối dứt khoát!'
      },
      {
        id: 'drill_ultimate',
        title: 'BÀI 6: TUYỆT KỸ VOVINAM (LONG HỔ XUẤT SƠN)',
        desc: 'Tập trung nội lực Vovinam và giải phóng toàn bộ sát thương hủy diệt.',
        keys: 'Nhấn <kbd>I</kbd> khi thanh năng lượng sáng rực 100%',
        target: 1,
        type: 'ultimate_hit',
        dummyMode: 'idle',
        hint: 'Thanh năng lượng đã được nạp đầy sẵn. Nhấn phím I để kích hoạt tuyệt kỹ!'
      },
      {
        id: 'drill_ally',
        title: 'BÀI 7: GỌI ĐỒNG MINH HỖ TRỢ CHIẾN ĐẤU',
        desc: 'Hợp đồng tác chiến cùng chiến hữu trên chiến trường.',
        keys: 'Nhấn <kbd>H</kbd> hoặc <kbd>T</kbd> để triệu hồi đồng minh chi viện',
        target: 1,
        type: 'ally_summon',
        dummyMode: 'idle',
        hint: 'Bấm phím H hoặc T để đồng minh xuất trận cùng bạn tung đòn liên kết!'
      }
    ];

window.TRAINING_DRILLS = TRAINING_DRILLS;
