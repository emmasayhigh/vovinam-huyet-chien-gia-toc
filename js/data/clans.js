/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/data/clans.js - Hệ thống Phân Loại Gia Tộc (6 Thế Lực) & Cơ Chế "Duyên Gia Tộc" (Team Synergy PvE)
 *
 * Nguồn cốt truyện: Biên Niên Sử Gia Tộc Họ Phó & Đoạn Nghĩa Đài
 * Nguyên tắc cân bằng:
 *  - Chỉ áp dụng cho PvE (Cốt truyện, Võ Đường, Co-op); tự động tắt trong PvP 1v1 để bảo đảm công bằng.
 *  - Không ghi đè chỉ số gốc / nội tại nhân vật (dùng bộ nhân synergy* tách biệt, an toàn khi reset).
 */

(function () {
  const CHAR_ALIASES = {
    hero_nghi: 'nghi',
    ally_bichlam: 'bichlam',
    boss_huavudai: 'huavudai',
    boss_dinhan: 'dinhan',
    boss_hoanganh: 'hoanganh',
    boss_dunghai: 'dunghai',
    boss_giangmanh: 'giangmanh',
    boss_haclang: 'haclang',
    boss_thietquyen: 'thietquyen',
    boss_huyetanh: 'huyetanh',
    boss_longvuong: 'longvuong',
    boss_vinhtam: 'vinhtam',
    boss_vananh: 'vananh',
    boss_tiendang: 'tiendang',
    boss_thienkhanh: 'thienkhanh',
    boss_linhhao: 'danhthuan',
    linhhao: 'danhthuan',
    boss_danhthuan: 'danhthuan',
    boss_daotu: 'daotu'
  };

  function resolveCharId(id) {
    if (!id) return '';
    const key = String(id).trim();
    return CHAR_ALIASES[key] || key;
  }

  // =========================================================================
  // 1. HỆ THỐNG 6 GIA TỘC CHÍNH THỨC
  // =========================================================================
  const CLANS = {
    vovinam: {
      id: 'vovinam',
      name: 'Việt Võ Đạo — Vovinam',
      short: 'Vovinam',
      badge: '★ VOVINAM',
      crest: '★',
      color: '#0088ff',
      secondary: '#38bdf8',
      motto: 'Bàn tay thép đặt lên trái tim từ ái',
      desc: 'Môn phái chính nghĩa lấy thân pháp, đòn chân kẹp cổ và tinh thần thượng võ làm gốc.'
    },
    pho: {
      id: 'pho',
      name: 'Gia Tộc Họ Phó',
      short: 'Họ Phó',
      badge: '⬡ HỌ PHÓ',
      crest: '⬡',
      color: '#f59e0b',
      secondary: '#fde047',
      motto: 'Quyền lực tạo nên giá trị — Huyết thống, Trí tuệ, Đoàn kết, Vươn tầm thế giới',
      desc: 'Đế chế công nghệ Thượng Hải - Thâm Quyến: Tứ Trụ Hoàng Kim, Quản Gia Ngô Nhị Linh Hạo & Thần Binh Hoàng Anh.'
    },
    ngo: {
      id: 'ngo',
      name: 'Gia Tộc Họ Ngô',
      short: 'Họ Ngô',
      badge: '◆ HỌ NGÔ',
      crest: '◆',
      color: '#38bdf8',
      secondary: '#94a3b8',
      motto: 'Ngô Sơn Ấn Vũ, Thâm Bất Khả Trắc — Tình Đoạn Nghĩa Tuyệt, Kiếm Định Càn Khôn',
      desc: 'Thế lực ẩn mình Tô Châu cùng Giang Mạnh, Dương Mẫn, Mạnh Cường & Thái Cực Điếu Pháp Ngô Đào Tử.'
    },
    trieu: {
      id: 'trieu',
      name: 'Gia Tộc Họ Triệu',
      short: 'Họ Triệu',
      badge: '♛ HỌ TRIỆU',
      crest: '♛',
      color: '#d4a017',
      secondary: '#c1121f',
      motto: 'Thiên Hạ Triệu Gia Vạn Đại Trường Tồn — Một ấn lệnh ban ra, trăm họ phải cúi đầu',
      desc: 'Cựu hoàng tộc Bắc Kinh nắm giữ cận vệ Thiết Bích và bí mật Huyết Thư Cao Thúy Chi.'
    },
    dinh: {
      id: 'dinh',
      name: 'Gia Tộc Họ Đình',
      short: 'Họ Đình',
      crest: '✧',
      badge: '✧ HỌ ĐÌNH',
      color: '#10b981',
      secondary: '#fde047',
      motto: 'Thiên Trì Thủy Các — Cá chép vượt vũ môn hóa rồng',
      desc: 'Gia tộc phong thủy nắm giữ Trại Cá Koi Thiên Trì Thủy Các bên bờ Tây Hồ: “Đứng giữa sóng dữ, nước chảy tiền về.”'
    },
    hua: {
      id: 'hua',
      name: 'Hắc Đạo — Mạng Lưới Ngầm',
      short: 'Hắc Đạo',
      badge: '◈ HẮC ĐẠO',
      crest: '◈',
      color: '#ef4444',
      secondary: '#f97316',
      motto: 'Hứa Gia & Tà Đạo Bùa Ngải — Khế ước bóng tối',
      desc: 'Tập hợp thế lực ngầm của Hứa Vũ Đại cùng tà sư bùa ngải và tứ đại hung đồ hắc ám.'
    }
  };

  // =========================================================================
  // 2. PHÂN LOẠI GIA TỘC TOÀN BỘ NHÂN VẬT (11 VÕ SĨ CHƠI ĐƯỢC + TRỢ CHIẾN + BOSS)
  // =========================================================================
  const CHARACTER_CLAN_MAP = {
    nghi: {
      clanId: 'vovinam',
      rank: 'Tuyền Phong Vovinam',
      originNote: 'Truyền nhân môn phái Việt Võ Đạo'
    },
    danempho: {
      clanId: 'pho',
      rank: 'Đàn Em Cốt Cán — Kiến Trúc Sư Hệ Thống Họ Phó',
      originNote: 'Kiến trúc sư Lục Gia Chủy Tầng 88'
    },
    vananh: {
      clanId: 'pho',
      rank: 'Anh Hai — Tứ Trụ Họ Phó',
      originNote: 'Nắm kho vàng dự trữ & quân đoàn hậu phương thép'
    },
    tiendang: {
      clanId: 'pho',
      rank: 'Anh Ba — Tứ Trụ Họ Phó',
      originNote: 'Tiên phong M&A quốc tế & tình báo Tây Hồ'
    },
    hoanganh: {
      clanId: 'pho',
      rank: 'Lão Nhị — Trấn Thủ Đại Sơn (Họ Phó)',
      originNote: 'Mãnh tướng trường đao trấn giữ Thập Vạn Đại Sơn'
    },
    dunghai: {
      clanId: 'pho',
      rank: 'Huyết Thống Họ Phó (Bị Khai Trừ)',
      originNote: 'Cựu thành viên họ Phó mang mối thù nội tộc'
    },
    danhthuan: {
      clanId: 'dinh',
      rank: 'Chủ Gia Tộc Họ ĐÌNH — Trùm Trại Cá Koi',
      originNote: 'Chủ nhân Thiên Trì Thủy Các bên bờ Tây Hồ, nho nhã thâm trầm'
    },
    giangmanh: {
      clanId: 'ngo',
      rank: 'Gia Chủ Họ Ngô',
      originNote: 'Lãnh đạo thế lực bóng tối Tây Hồ & Thiết Sa Chưởng'
    },
    daotu: {
      clanId: 'ngo',
      rank: 'Họ Hàng Xa Họ Ngô — Thợ Câu Hồ Tây',
      originNote: 'Cao thủ Thái Cực Điếu Pháp khuất phục con cá vạn cân'
    },
    dinhan: {
      clanId: 'trieu',
      rank: 'Cận Vệ Thiết Bích Họ Triệu',
      originNote: 'Hộ pháp Kim Cang & lời thề Huyết Thư Cao Thúy Chi'
    },
    vinhtam: {
      clanId: 'trieu',
      rank: 'Thủ Lĩnh Triệu Gia',
      originNote: 'Người nắm giữ hồ sơ mật cựu hoàng tộc'
    },
    bichlam: {
      clanId: 'dinh',
      rank: 'Du Hiệp Họ Đình',
      originNote: 'Mãnh tướng bến cảng & bạn sinh tử tại Ma Cao'
    },
    huavudai: {
      clanId: 'hua',
      rank: 'Ông Trùm Mạng Lưới Hứa Gia',
      originNote: 'Chủ soái mạng lưới ngầm Đông Nam Á'
    },
    thienkhanh: {
      clanId: 'hua',
      rank: 'Tà Sư Bùa Ngải (Hắc Đạo / Triệu Môn)',
      originNote: 'Đàn tràng Kiếm Xu Thiêu Hồn hợp tác cùng thế lực ngầm'
    },
    haclang: {
      clanId: 'hua',
      rank: 'Tứ Trụ Hắc Đạo — Sói Đêm',
      originNote: 'Thủ lĩnh quân ngầm Hứa Gia'
    },
    thietquyen: {
      clanId: 'hua',
      rank: 'Tứ Trụ Hắc Đạo — Thiết Quyền',
      originNote: 'Võ sĩ thiết giáp Mạng Lưới Ngầm'
    },
    huyetanh: {
      clanId: 'hua',
      rank: 'Tứ Trụ Hắc Đạo — Huyết Ảnh',
      originNote: 'Sát thủ song kiếm Hứa Gia'
    },
    longvuong: {
      clanId: 'hua',
      rank: 'Tứ Trụ Hắc Đạo — Long Vương',
      originNote: 'Ám chủ võ đài ngầm Hứa Gia'
    }
  };

  // =========================================================================
  // 3. DANH SÁCH DUYÊN GIA TỘC THEO CỐT TRUYỆN (BẢO ĐẢM FULL 11 VÕ SĨ)
  // =========================================================================
  // Mỗi cặp được sắp xếp đối xứng theo khóa "<idA>+<idB>" (chữ cái tăng dần)
  const LORE_DUOS = [
    {
      pair: ['vananh', 'bichlam'],
      id: 'macau_sworn_brothers',
      name: 'Bạn Sinh Tử Ma Cao',
      icon: '🥃',
      color: '#f59e0b',
      lore: 'Cạn whisky khói & đột kích hầm máy chủ Ma Cao — luôn giữ lưng cho nhau.',
      stats: { energyGainMul: 1.15, counterMulBonus: 1.12, guardDodgeEnergyBonus: 3 }
    },
    {
      pair: ['dinhan', 'hoanganh'],
      id: 'cao_thuy_chi_oath',
      name: 'Huyết Thư Sơn Hà',
      icon: '📜',
      color: '#d4a017',
      lore: 'Liên kết qua Huyết Thư Cao Thúy Chi — Thiết bích họ Triệu hợp lực cùng Trấn Thủ Đại Sơn.',
      stats: { poiseDmgMul: 1.22, dmgReductionAdd: 0.08 }
    },
    {
      pair: ['tiendang', 'danempho'],
      id: 'pho_twin_command',
      name: 'Song Mãnh Lục Gia Chủy',
      icon: '💠',
      color: '#38bdf8',
      lore: 'Đàn Em Họ Phó điều khiển dòng tiền, Em Ba Tiến Đăng mở đường tiên phong M&A.',
      stats: { cooldownMul: 0.85, dmgMulAdd: 0.10 }
    },
    {
      pair: ['tiendang', 'giangmanh'],
      id: 'west_lake_intel',
      name: 'Bóng Đêm Tây Hồ',
      icon: '❄️',
      color: '#38bdf8',
      lore: 'Phối hợp tình báo Tây Hồ — né đòn cắt lưới phản gián mượt mà.',
      stats: { cooldownMul: 0.85, energyGainMul: 1.15 }
    },
    {
      pair: ['vananh', 'danempho'],
      id: 'tower88_bastion',
      name: 'Hậu Phương Tầng 88',
      icon: '🪙',
      color: '#fbbf24',
      lore: 'Anh Hai Văn Anh gác súng bảo vệ Đàn Em Họ Phó — thép bọc hoàng kim.',
      stats: { dmgReductionAdd: 0.10, poiseDmgMul: 1.15 }
    },
    {
      pair: ['hoanganh', 'danempho'],
      id: 'ten_thousand_mountains',
      name: 'Đại Sơn Quy Tụ',
      icon: '⛰️',
      color: '#f59e0b',
      lore: 'Đoàn xe rạng sáng lên Thập Vạn Đại Sơn nghênh đón lão nhị Hoàng Anh.',
      stats: { dmgMulAdd: 0.10, poiseDmgMul: 1.15 }
    },
    {
      pair: ['dunghai', 'hoanganh'],
      id: 'broken_blade_kin',
      name: 'Nghịch Lân Đoạn Tình',
      icon: '🗡️',
      color: '#84cc16',
      lore: 'Huynh đệ đồng tộc một thời nay cùng trút sát khí lên kẻ cản đường.',
      stats: { dmgMulAdd: 0.12, cooldownMul: 0.90 }
    },
    {
      pair: ['dunghai', 'huavudai'],
      id: 'underground_pact',
      name: 'Khế Ước Bóng Tối',
      icon: '🩸',
      color: '#f43f5e',
      lore: 'Mười ngàn quân ngầm đổi lấy mảnh hồ sơ — song đao lạnh lẽo không nương tay.',
      stats: { dmgMulAdd: 0.12, energyGainMul: 1.12 }
    },
    {
      pair: ['nghi', 'bichlam'],
      id: 'harbor_brothers',
      name: 'Huynh Đệ Bến Cảng',
      icon: '🌪️',
      color: '#22c55e',
      lore: 'Tuyền phong Vovinam sánh vai cùng lãng tử bến cảng — thân pháp như gió.',
      stats: { speedMulAdd: 0.08, energyGainMul: 1.15 }
    },
    {
      pair: ['nghi', 'huavudai'],
      id: 'secret_dossier_trust',
      name: 'Chân Lý Hồ Sơ Mật',
      icon: '📁',
      color: '#ef4444',
      lore: 'Một người giữ di nguyện thầy, một người giữ nửa mảnh sự thật.',
      stats: { dmgMulAdd: 0.10, counterMulBonus: 1.15 }
    },
    {
      pair: ['nghi', 'danempho'],
      id: 'quantum_vovinam',
      name: 'Chiến Hữu Tầng 88',
      icon: '⚡',
      color: '#00d2ff',
      lore: 'Công nghệ xung điện của Đàn Em Họ Phó tiếp sức cho cước pháp Vovinam.',
      stats: { cooldownMul: 0.88, energyGainMul: 1.12 }
    },
    {
      pair: ['bichlam', 'huavudai'],
      id: 'macau_contract',
      name: 'Giao Kèo Bến Cảng',
      icon: '◈',
      color: '#a855f7',
      lore: 'Tự do đổi bằng một trận đánh sòng phẳng giữa hai kẻ ngang tàng.',
      stats: { dmgMulAdd: 0.10, counterMulBonus: 1.15 }
    },
    {
      pair: ['bichlam', 'dunghai'],
      id: 'harbor_storm_blades',
      name: 'Phong Đao Bến Cảng',
      icon: '⚔️',
      color: '#10b981',
      lore: 'Cuồng phong quyền cước hợp kích cùng song đao tàn nhẫn — tốc chiến tốc thắng.',
      stats: { speedMulAdd: 0.08, dmgMulAdd: 0.10 }
    },
    {
      pair: ['dinhan', 'bichlam'],
      id: 'iron_wall_wanderer',
      name: 'Thiết Bích Du Hiệp',
      icon: '🛡️',
      color: '#d97706',
      lore: 'Khiên vàng họ Triệu che chắn cho bước đột kích ngang tàng của Bích Lâm.',
      stats: { dmgReductionAdd: 0.06, poiseDmgMul: 1.15 }
    },
    {
      pair: ['giangmanh', 'danempho'],
      id: 'west_lake_chess',
      name: 'Bàn Cờ Tây Hồ',
      icon: '♟️',
      color: '#38bdf8',
      lore: 'Hai gia chủ Họ Ngô và Họ Phó bắt tay tính kế trên bàn cờ đại cục.',
      stats: { poiseDmgMul: 1.18, cooldownMul: 0.90 }
    },
    {
      pair: ['giangmanh', 'huavudai'],
      id: 'mist_network',
      name: 'Mạng Lưới Đêm Sương',
      icon: '🌫️',
      color: '#64748b',
      lore: 'Sương lạnh phủ kín đường hầm ngầm — đòn phản kích ẩn giấu sát cơ.',
      stats: { dmgMulAdd: 0.12, energyGainMul: 1.12 }
    },
    {
      pair: ['vinhtam', 'dinhan'],
      id: 'trieu_imperial_shield',
      name: 'Hoàng Tộc Thiết Bích',
      icon: '♛',
      color: '#d4a017',
      lore: 'Chủ nhân Triệu Gia cùng tấm khiên Thiết Bích trung thành tuyệt đối.',
      stats: { dmgReductionAdd: 0.10, poiseDmgMul: 1.20 }
    },
    {
      pair: ['vinhtam', 'hoanganh'],
      id: 'mountain_wealth_clash',
      name: 'Nghịch Duyên Thập Vạn Sơn',
      icon: '💼',
      color: '#f59e0b',
      lore: 'Quyền lực kim tiền Triệu Gia song hành cùng thiết quyền trấn sơn Họ Phó.',
      stats: { dmgMulAdd: 0.10, energyGainMul: 1.15 }
    },
    {
      pair: ['thienkhanh', 'huavudai'],
      id: 'altar_dark_syndicate',
      name: 'Đàn Tràng Hắc Đạo',
      icon: '🔥',
      color: '#dc2626',
      lore: 'Bùa ngải tà thuật cộng hưởng hỏa lực mạng lưới ngầm không đáy.',
      stats: { energyGainMul: 1.15, dmgMulAdd: 0.10 }
    },
    {
      pair: ['thienkhanh', 'dinhan'],
      id: 'yin_yang_trieu',
      name: 'Âm Dương Triệu Môn',
      icon: '☯️',
      color: '#d97706',
      lore: 'Kiếm xu hỏa ngục đối ứng Kim Cang Thiết Bích — nghiền nát thế thủ đối phương.',
      stats: { poiseDmgMul: 1.18, counterMulBonus: 1.10 }
    },
    {
      pair: ['thienkhanh', 'giangmanh'],
      id: 'frost_demon_flame',
      name: 'Hàn Băng Lửa Quỷ',
      icon: '🜂',
      color: '#ef4444',
      lore: 'Băng hàn Họ Ngô gặp lửa bùa Thiên Khánh tạo cộng hưởng dị lực.',
      stats: { dmgMulAdd: 0.12, cooldownMul: 0.88 }
    },
    {
      pair: ['danhthuan', 'danempho'],
      id: 'tower_88_guardians',
      name: 'Thủy Các & Lục Gia Chủy',
      icon: '🎏',
      color: '#10b981',
      lore: 'Thiên Trì Thủy Các và Lục Gia Chủy giữ thế cân bằng đại cục: nước chảy tiền về, phong thủy hợp lực.',
      stats: { dmgReductionAdd: 0.10, cooldownMul: 0.88, energyGainMul: 1.12 }
    },
    {
      pair: ['danhthuan', 'vananh'],
      id: 'tea_and_habana',
      name: 'Cá Chép Vượt Sóng Dữ',
      icon: '🐉',
      color: '#f59e0b',
      lore: 'Chủ nhân Thủy Các bắt tay cùng Anh Hai hậu phương thép — đứng giữa sóng dữ, tiền tài vẫn chảy về.',
      stats: { dmgReductionAdd: 0.08, counterMulBonus: 1.14 }
    },
    {
      pair: ['danhthuan', 'tiendang'],
      id: 'tower_88_intel_grid',
      name: 'Bàn Tiệc Thiên Trì Thủy Các',
      icon: '🏯',
      color: '#38bdf8',
      lore: 'Chính tại Trại cá Koi họ Đình bên Tây Hồ, Tiến Đăng đã đặt tập sao kê vạch mặt gián điệp Triệu Hoàng Châu.',
      stats: { poiseDmgMul: 1.18, cooldownMul: 0.90 }
    },
    {
      pair: ['danhthuan', 'bichlam'],
      id: 'dinh_elder_and_prodigy',
      name: 'Song Huynh Đệ Họ Đình',
      icon: '✧',
      color: '#10b981',
      lore: 'Đại huynh nho nhã thâm trầm giữ Thiên Trì Thủy Các cùng nhị đệ ngang tàng xăm rồng vượt sóng.',
      stats: { dmgMulAdd: 0.10, poiseDmgMul: 1.15 }
    },
    {
      pair: ['danhthuan', 'huavudai'],
      id: 'ash_of_talisman',
      name: 'Thế Trung Lập Tỷ Tệ',
      icon: '💰',
      color: '#eab308',
      lore: 'Thiên Trì Thủy Các giữ thế trung lập kiếm lời hàng tỷ tệ, khiến mọi thế lực ngầm đều phải dè chừng.',
      stats: { counterMulBonus: 1.15, energyGainMul: 1.12 }
    },
    {
      pair: ['daotu', 'dunghai'],
      id: 'west_lake_exile_pact',
      name: 'Đồng Minh Bẫy Tây Hồ',
      icon: '🎣',
      color: '#14b8a6',
      lore: 'Tri kỷ từ 7 năm lưu đày Hắc Long Giang — Dung Hải dẫn đường, Đào Tử giăng dây câu bẫy.',
      stats: { dmgMulAdd: 0.12, cooldownMul: 0.88 }
    },
    {
      pair: ['daotu', 'giangmanh'],
      id: 'ngo_distant_bloodline',
      name: 'Huyết Mạch Thất Lạc Họ Ngô',
      icon: '☯️',
      color: '#38bdf8',
      lore: 'Dù nhánh gia phả thất lạc, Thái Cực Điếu Pháp và Hàn Băng Chưởng đều chung gốc thâm sâu.',
      stats: { poiseDmgMul: 1.18, energyGainMul: 1.12 }
    },
    {
      pair: ['daotu', 'huavudai'],
      id: 'underwater_contract',
      name: 'Thỏa Thuận Ngầm Đáy Hồ',
      icon: '🪝',
      color: '#ef4444',
      lore: 'Thợ câu giật cá dưới mặt hồ tĩnh, ông trùm hắc đạo thu lưới trên bờ.',
      stats: { counterMulBonus: 1.14, dmgMulAdd: 0.08 }
    },
    {
      pair: ['daotu', 'danempho'],
      id: 'old_rivalry_bait',
      name: 'Oan Gia Tuổi Thơ Thượng Hải',
      icon: '🌊',
      color: '#f59e0b',
      lore: 'Khi kẻ từng bắt nạt thuở nhỏ buộc phải phối hợp cùng kiến trúc sư họ Phó trên bàn cờ mới.',
      stats: { energyGainMul: 1.15, cooldownMul: 0.90 }
    }
  ];

  const DUO_INDEX = {};
  for (const duo of LORE_DUOS) {
    const key = [duo.pair[0], duo.pair[1]].sort().join('+');
    DUO_INDEX[key] = duo;
  }

  function formatEffectsSummary(stats) {
    if (!stats) return '';
    const parts = [];
    if (stats.dmgMulAdd) parts.push(`+${Math.round(stats.dmgMulAdd * 100)}% Sát thương`);
    if (stats.dmgReductionAdd) parts.push(`-${Math.round(stats.dmgReductionAdd * 100)}% ST nhận`);
    if (stats.energyGainMul && stats.energyGainMul > 1) parts.push(`+${Math.round((stats.energyGainMul - 1) * 100)}% Hồi Nộ`);
    if (stats.poiseDmgMul && stats.poiseDmgMul > 1) parts.push(`+${Math.round((stats.poiseDmgMul - 1) * 100)}% Phá Poise`);
    if (stats.cooldownMul && stats.cooldownMul < 1) parts.push(`-${Math.round((1 - stats.cooldownMul) * 100)}% Hồi chiêu`);
    if (stats.counterMulBonus && stats.counterMulBonus > 1) parts.push(`+${Math.round((stats.counterMulBonus - 1) * 100)}% Phản Đòn`);
    if (stats.speedMulAdd) parts.push(`+${Math.round(stats.speedMulAdd * 100)}% Tốc độ`);
    if (stats.guardDodgeEnergyBonus) parts.push(`+${stats.guardDodgeEnergyBonus} Nộ khi Đỡ/Né`);
    return parts.join(' • ');
  }

  function getClan(clanId) {
    return CLANS[clanId] || CLANS.vovinam;
  }

  function getCharacterClan(charId) {
    const id = resolveCharId(charId);
    const entry = CHARACTER_CLAN_MAP[id];
    if (entry) {
      const clan = getClan(entry.clanId);
      return {
        charId: id,
        clanId: clan.id,
        clan,
        clanName: clan.name,
        short: clan.short,
        badge: clan.badge,
        crest: clan.crest,
        color: clan.color,
        rank: entry.rank,
        originNote: entry.originNote
      };
    }
    // Fallback suy luận từ CHARACTERS[id].faction nếu có
    const c = (typeof window !== 'undefined' && window.CHARACTERS) ? window.CHARACTERS[id] : null;
    const fac = c && c.faction;
    let fallbackClanId = 'vovinam';
    if (fac === 'phogia' || fac === 'pho') fallbackClanId = 'pho';
    else if (fac === 'ngo') fallbackClanId = 'ngo';
    else if (fac === 'trieu') fallbackClanId = 'trieu';
    else if (fac === 'doclap' || fac === 'dinh') fallbackClanId = 'dinh';
    else if (fac === 'hua' || fac === 'trieugia') fallbackClanId = 'hua';
    const clan = getClan(fallbackClanId);
    return {
      charId: id,
      clanId: clan.id,
      clan,
      clanName: clan.name,
      short: clan.short,
      badge: clan.badge,
      crest: clan.crest,
      color: clan.color,
      rank: (c && c.title) || clan.name,
      originNote: clan.desc
    };
  }

  function matchesClanFilter(charId, filterKey) {
    const key = String(filterKey || 'all').toLowerCase();
    if (key === 'all') return true;
    const info = getCharacterClan(charId);
    if (key === 'phogia' || key === 'pho') return info.clanId === 'pho';
    if (key === 'trieugia' || key === 'trieu') return info.clanId === 'trieu';
    if (key === 'ngo') return info.clanId === 'ngo';
    if (key === 'dinh' || key === 'doclap') return info.clanId === 'dinh';
    if (key === 'hua' || key === 'hadao') return info.clanId === 'hua';
    if (key === 'vovinam') return info.clanId === 'vovinam';
    if (key === 'other') return info.clanId !== 'pho';
    return info.clanId === key;
  }

  function getRecommendedAllies(heroId, limit = 4) {
    const hid = resolveCharId(heroId);
    const allyPool = ['bichlam', 'hoanganh', 'dunghai', 'dinhan', 'huavudai', 'giangmanh', 'danempho'];
    const heroClan = getCharacterClan(hid);
    const results = [];
    for (const aid of allyPool) {
      if (aid === hid) continue;
      const key = [hid, aid].sort().join('+');
      const duo = DUO_INDEX[key];
      if (duo) {
        results.push({ allyId: aid, type: 'lore', priority: 2, name: duo.name, effects: formatEffectsSummary(duo.stats) });
        continue;
      }
      const allyClan = getCharacterClan(aid);
      if (heroClan.clanId === allyClan.clanId) {
        results.push({
          allyId: aid,
          type: 'clan',
          priority: 1,
          name: `Huyết Mạch ${heroClan.short}`,
          effects: heroClan.clanId === 'pho' ? '+8% Sát thương • +10% Phá Poise' : '+8% Sát thương • +10% Hồi Nộ'
        });
      }
    }
    results.sort((a, b) => b.priority - a.priority);
    return limit > 0 ? results.slice(0, limit) : results;
  }

  function resolveSynergy(heroId, allyId) {
    const hid = resolveCharId(heroId);
    const aid = resolveCharId(allyId);
    const recommended = getRecommendedAllies(hid, 3);

    if (!hid || !aid || aid === 'auto') {
      return {
        active: false,
        tier: 'auto',
        heroId: hid,
        allyId: aid || 'auto',
        name: 'TỰ ĐỘNG THEO HỒI',
        icon: '⭐',
        color: '#38bdf8',
        lore: 'Kích hoạt Duyên Gia Tộc ngay khi đồng minh cốt truyện xuất chiến hợp cặp.',
        summary: 'Chờ ghép cặp theo hồi',
        recommended
      };
    }

    if (aid === 'none') {
      return {
        active: false,
        tier: 'solo',
        heroId: hid,
        allyId: 'none',
        name: 'ĐỘC HÀNH BẢN LĨNH',
        icon: '⚔️',
        color: '#94a3b8',
        lore: 'Một mình đối trận không nhận trợ lực hay cộng hưởng gia tộc.',
        summary: 'Thử thách solo thuần túy',
        recommended
      };
    }

    if (hid === aid) {
      return {
        active: false,
        tier: 'invalid',
        heroId: hid,
        allyId: aid,
        name: 'KHÔNG THỂ TỰ CHI VIỆN',
        icon: '⚠️',
        color: '#94a3b8',
        lore: 'Võ sĩ chính không thể tự làm đồng minh của bản thân.',
        summary: 'Chọn đồng minh khác',
        recommended
      };
    }

    const pairKey = [hid, aid].sort().join('+');
    const duo = DUO_INDEX[pairKey];
    if (duo) {
      return {
        active: true,
        tier: 'lore_duo',
        id: duo.id,
        heroId: hid,
        allyId: aid,
        name: duo.name.toUpperCase(),
        icon: duo.icon,
        color: duo.color,
        lore: duo.lore,
        stats: Object.assign({}, duo.stats),
        summary: formatEffectsSummary(duo.stats),
        recommended
      };
    }

    const heroClan = getCharacterClan(hid);
    const allyClan = getCharacterClan(aid);
    if (heroClan.clanId === allyClan.clanId) {
      const stats = heroClan.clanId === 'pho'
        ? { dmgMulAdd: 0.08, poiseDmgMul: 1.10 }
        : { dmgMulAdd: 0.08, energyGainMul: 1.10 };
      return {
        active: true,
        tier: 'same_clan',
        id: 'same_clan_' + heroClan.clanId,
        heroId: hid,
        allyId: aid,
        name: `HUYẾT MẠCH ${heroClan.short.toUpperCase()}`,
        icon: heroClan.crest,
        color: heroClan.color,
        lore: `Hai cao thủ cùng huyết mạch ${heroClan.clanName} cộng hưởng khí thế áp đảo chiến trường.`,
        stats,
        summary: formatEffectsSummary(stats),
        recommended
      };
    }

    return {
      active: false,
      tier: 'unpaired',
      heroId: hid,
      allyId: aid,
      name: 'CHI VIỆN ĐỘC LẬP',
      icon: '🤝',
      color: '#cbd5e1',
      lore: 'Hỗ trợ thực chiến tiêu chuẩn. Ghép đúng bạn đồng hành để mở khóa Duyên Gia Tộc!',
      summary: 'Chưa có Duyên đặc biệt',
      recommended
    };
  }

  function resolveEffectiveAllyForStage(heroId, selectedAlly, stageData, allyManager) {
    const hid = resolveCharId(heroId);
    const rawAlly = selectedAlly || 'auto';
    if (rawAlly === 'none') return 'none';
    if (rawAlly !== 'auto' && resolveCharId(rawAlly) !== hid) {
      return resolveCharId(rawAlly);
    }
    const storyAlly = stageData && stageData.storyAlly ? resolveCharId(stageData.storyAlly) : null;
    if (storyAlly && storyAlly !== hid) return storyAlly;
    if (allyManager && typeof allyManager.getBestAvailableAlly === 'function') {
      const best = allyManager.getBestAvailableAlly(hid);
      if (best && resolveCharId(best) !== hid) return resolveCharId(best);
    }
    return null;
  }

  function resetPlayerSynergy(player) {
    if (!player) return;
    player.synergyDmgMul = 1.0;
    player.synergyDmgReduction = 0;
    player.synergyEnergyRate = 1.0;
    player.synergyPoiseMul = 1.0;
    player.synergyCooldownMul = 1.0;
    player.synergyCounterMul = 1.0;
    player.synergySpeedMul = 1.0;
    player.synergyGuardDodgeEnergy = 0;
    player._clanSynergy = null;
  }

  function applyPlayerSynergy(player, allyId, opts = {}) {
    if (!player) return null;
    resetPlayerSynergy(player);

    const isPvp = (typeof opts.isPvp === 'boolean')
      ? opts.isPvp
      : !!(typeof window !== 'undefined' && window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp');
    if (isPvp) return null;

    const heroId = player.charId || player.characterId;
    const syn = resolveSynergy(heroId, allyId);
    if (!syn || !syn.active || !syn.stats) return syn;

    const st = syn.stats;
    player.synergyDmgMul = 1 + (st.dmgMulAdd || 0);
    player.synergyDmgReduction = Math.max(0, Math.min(0.25, st.dmgReductionAdd || 0));
    player.synergyEnergyRate = st.energyGainMul || 1.0;
    player.synergyPoiseMul = st.poiseDmgMul || 1.0;
    player.synergyCooldownMul = st.cooldownMul || 1.0;
    player.synergyCounterMul = st.counterMulBonus || 1.0;
    player.synergySpeedMul = 1 + (st.speedMulAdd || 0);
    player.synergyGuardDodgeEnergy = st.guardDodgeEnergyBonus || 0;
    player._clanSynergy = syn;
    return syn;
  }

  const ClanSystem = {
    CLANS,
    CHARACTER_CLAN_MAP,
    LORE_DUOS,
    resolveCharId,
    getClan,
    getCharacterClan,
    matchesClanFilter,
    getRecommendedAllies,
    resolveSynergy,
    resolveEffectiveAllyForStage,
    resetPlayerSynergy,
    applyPlayerSynergy,
    formatEffectsSummary
  };

  if (typeof window !== 'undefined') {
    window.CLANS = CLANS;
    window.CHARACTER_CLAN_MAP = CHARACTER_CLAN_MAP;
    window.CLAN_DUO_SYNERGIES = LORE_DUOS;
    window.ClanSystem = ClanSystem;
  }
  if (typeof global !== 'undefined') {
    global.CLANS = CLANS;
    global.CHARACTER_CLAN_MAP = CHARACTER_CLAN_MAP;
    global.CLAN_DUO_SYNERGIES = LORE_DUOS;
    global.ClanSystem = ClanSystem;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ClanSystem;
  }
})();
