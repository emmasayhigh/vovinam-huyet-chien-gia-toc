/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/data/skins.js - Kho Dữ Liệu & Đăng Ký Trang Phục Nhân Vật (SkinRegistry)
 *
 * Tách riêng toàn bộ định nghĩa Skin khỏi UI Cửa Hàng, Kho Đồ và CharacterSelect
 * để về sau chỉ cần gọi SkinRegistry.register(charId, {...}) là tự động đồng bộ mọi nơi!
 */
(function (root) {
  const SKIN_TIERS = {
    pham: {
      id: 'pham',
      tier: 'PHÀM PHẨM • BẢN SẮC',
      badgeClass: 'default',
      rarity: 'default',
      shopRoleSub: 'TRANG PHỤC PHÀM PHẨM • BẢN SẮC',
      themeClass: 'theme-default'
    },
    linh: {
      id: 'linh',
      tier: 'LINH PHẨM • LAM ĐẠO',
      badgeClass: 'vovinam',
      rarity: 'rare',
      shopRoleSub: 'TRANG PHỤC LINH PHẨM • VÕ PHỤC',
      themeClass: 'theme-rare'
    },
    dia: {
      id: 'dia',
      tier: 'ĐỊA PHẨM • TUYỆT KỸ',
      badgeClass: 'epic',
      rarity: 'epic',
      shopRoleSub: 'TRANG PHỤC ĐỊA PHẨM • ĐẶC BIỆT',
      themeClass: 'theme-epic'
    },
    thien: {
      id: 'thien',
      tier: 'THẦN PHẨM • TÔNG SƯ',
      badgeClass: 'legendary',
      rarity: 'legendary',
      shopRoleSub: 'TRANG PHỤC THẦN PHẨM • TÔNG SƯ',
      themeClass: 'theme-legendary'
    },
    chiton: {
      id: 'chiton',
      tier: '🔥 CHÍ TÔN PHẨM • HUYẾT LONG',
      badgeClass: 'mythic namcheo',
      rarity: 'mythic',
      shopRoleSub: 'TRANG PHỤC CHÍ TÔN PHẨM (ĐỎ) • ĐỔI HOẠT CẢNH & THỦY QUÁI',
      themeClass: 'theme-mythic'
    }
  };

  const DEFAULT_SKIN_PROFILES = {
    nghi: {
      name: 'Lam Võ Phục Chính Thống',
      tier: 'MẶC ĐỊNH • VIỆT VÕ ĐẠO',
      badgeClass: 'vovinam',
      rarity: 'default',
      fx: ['Lam Võ Phục', 'Hoàng Đai Vovinam', 'Đòn Chân Kẹp'],
      sub: 'Võ phục Vovinam truyền thống kèm phù hiệu Việt Võ Đạo — Trang phục chuẩn của Ngô Nhất Nghị',
      toast: '🥋 Trang phục chuẩn Lam Võ Phục Việt Võ Đạo!'
    },
    bichlam: {
      name: 'Thanh Phong Thiết Quyền',
      sub: 'Võ phục lục chiến không tay kèm băng quấn cổ tay chiến thuật',
      fx: ['Lục Chiến Y', 'Thần Phong Trảo']
    },
    huavudai: {
      name: 'Âu Phục Ông Trùm',
      sub: 'Bộ vest đen thêu rồng quyền lực kết hợp trượng đầu rồng bạc',
      fx: ['Âu Phục Hắc Long', 'Thiết Trượng']
    },
    dinhan: {
      name: 'Thiết Giáp Chùy Vương',
      sub: 'Chiến giáp Phụng Hoàng, Chùy Gai Càn Quét & Khiên Hỏa Liên',
      fx: ['Chiến Giáp Đỏ', 'Chùy Gai & Khiên']
    },
    hoanganh: {
      name: 'Sơn Cước Thiết Cuốc',
      sub: 'Võ phục sơn trang dã chiến cùng Thiết Cuốc Càn Quét hạng nặng',
      fx: ['Sơn Trang Y', 'Thiết Cuốc Bạt Sơn']
    },
    dunghai: {
      name: 'Huyết Ảnh Song Đao',
      sub: 'Dạ hành phục sát thủ khăn đỏ cùng cặp Song Đoản Đao sắc bén',
      fx: ['Dạ Hành Giáp', 'Song Đoản Đao']
    },
    giangmanh: {
      name: 'Hàn Băng Kiếm Chủ',
      sub: 'Trường bào tông chủ thêu bạc cùng Hàn Băng Đao tuyệt sát',
      fx: ['Trường Bào Bạc', 'Hàn Băng Đao']
    },
    vananh: {
      name: 'Âu Phục Hắc Kim Habana',
      sub: 'Vest 3 mảnh Lục Gia Chủy, áo khoác đen gác súng & xì gà Habana',
      fx: ['Kho Vàng Họ Phó', 'Súng Giảm Thanh']
    },
    tiendang: {
      name: 'Lễ Phục Tiên Phong M&A',
      sub: 'Chiến bào thâu tóm quốc tế viền bạc cùng găng chiến thuật Lượng Tử',
      fx: ['Tiên Phong Ninh Ba', 'Bẫy Ngược Tây Hồ']
    },
    thienkhanh: {
      name: 'Huyết Bào Tà Sư Kiếm Xu',
      sub: 'Đạo bào huyết sắc thêu kim văn, mạng che đồng xu cổ & Kiếm Xu Đồng Đỏ bùng lửa',
      fx: ['Kiếm Xu Rực Lửa', 'Hỏa Âm Binh']
    },
    danhthuan: {
      name: 'Cẩm Bào Thủy Các Thiên Trì',
      sub: 'Âu phục lụa ngọc bích thêu vảy cá Koi vàng, kính một tròng ánh kim & Tán Cán Thép',
      fx: ['Thiên Trì Thủy Các', 'Cá Chép Vượt Vũ Môn']
    },
    daotu: {
      name: 'Áo Thợ Câu Thái Cực Điếu Pháp',
      sub: 'Nón lá thợ câu, võ phục xanh ngọc thắt đai Âm Dương & Cần Câu Trúc Đen vạn cân',
      fx: ['Cần Câu Thái Cực', 'Thủy Quái Vạn Cân']
    }
  };

  // Kho Skin Đặc Biệt / Cửa Hàng theo charId -> Array<SkinDef>
  const CUSTOM_SKINS = {};
  // Kho cấu hình đồ họa / hoạt ảnh / cinematic của từng Skin khi render in-game
  const RUNTIME_SKIN_STYLES = {};

  function resolveSlot(slotOrCharId) {
    if (!slotOrCharId) return null;
    if (typeof slotOrCharId === 'object') return slotOrCharId;
    const id = String(slotOrCharId);
    const slots = root.CHAR_SLOTS || [];
    return slots.find((s) => s.id === id) || { id, image: 'assets/images/characters/char_hero_nghi.png' };
  }

  class SkinRegistry {
    constructor() {
      this.tiers = SKIN_TIERS;
      this.defaults = DEFAULT_SKIN_PROFILES;
      this.customByChar = CUSTOM_SKINS;
      this.runtimeStyles = RUNTIME_SKIN_STYLES;
    }

    /**
     * Đăng ký cấu hình ngoại hình / vệt đòn / cinematic runtime cho 1 Skin (tách hoàn toàn khỏi file nhân vật).
     */
    registerRuntimeStyle(charId, skinId, config) {
      if (!charId || !skinId || !config) return null;
      if (!this.runtimeStyles[charId]) this.runtimeStyles[charId] = {};
      const entry = Object.assign({}, config);
      this.runtimeStyles[charId][skinId] = entry;
      this.applyToCharacterRegistry(charId);
      return entry;
    }

    getRuntimeStyle(charId, skinId) {
      if (!charId || !skinId) return null;
      return (this.runtimeStyles[charId] && this.runtimeStyles[charId][skinId]) || null;
    }

    /**
     * Bơm cấu hình runtime skin vào CharacterRegistry khi game khởi chạy (an toàn nếu chạy unit test đơn lẻ).
     */
    applyToCharacterRegistry(targetCharId) {
      if (!root.CharacterRegistry || typeof root.CharacterRegistry.get !== 'function') return;
      const charIds = targetCharId ? [targetCharId] : Object.keys(this.runtimeStyles);
      for (const charId of charIds) {
        const def = root.CharacterRegistry.get(charId);
        const bySkin = this.runtimeStyles[charId];
        if (!def || !bySkin) continue;
        for (const skinId of Object.keys(bySkin)) {
          const cfg = bySkin[skinId];
          if (!cfg) continue;
          if (cfg.isVovinamOverride || skinId === 'vovinam') {
            if (!def.appearance) def.appearance = {};
            if (cfg.style) def.appearance.vovinamSkin = Object.assign({}, cfg.style);
          } else {
            if (!def.appearance) def.appearance = {};
            if (!def.appearance.skins) def.appearance.skins = {};
            if (cfg.style) def.appearance.skins[skinId] = Object.assign({}, cfg.style);
          }
          if (cfg.trailProfile) {
            if (!def.animation) def.animation = {};
            if (!def.animation.skinTrailProfiles) def.animation.skinTrailProfiles = {};
            def.animation.skinTrailProfiles[skinId] = Object.assign({}, cfg.trailProfile);
          }
          if (cfg.cinematic && def.ultimateRuntime) {
            if (!def.ultimateRuntime.skinCinematics) def.ultimateRuntime.skinCinematics = {};
            def.ultimateRuntime.skinCinematics[skinId] = Object.assign({}, cfg.cinematic);
          }
        }
      }
    }

    /**
     * Đăng ký thêm Skin mới cho bất kỳ nhân vật nào mà không cần sửa code UI.
     */
    register(charId, skinDef) {
      if (!charId || !skinDef || !skinDef.id) return;
      if (!this.customByChar[charId]) this.customByChar[charId] = [];
      const list = this.customByChar[charId];
      const idx = list.findIndex((s) => s.id === skinDef.id);
      const normalized = Object.assign({ charId }, skinDef);
      if (idx >= 0) list[idx] = normalized;
      else list.push(normalized);
      return normalized;
    }

    /**
     * Trả về đầy đủ danh sách skin của 1 nhân vật (Mặc định + Lam Phục Vovinam + Custom/Shop Skins).
     */
    getForCharacter(slotOrCharId) {
      const slot = resolveSlot(slotOrCharId);
      if (!slot || slot.isLocked) return [];

      if (slot.id === 'nghi') {
        const d = this.defaults.nghi;
        const nghiSkins = [
          {
            id: 'default',
            charId: 'nghi',
            name: d.name,
            tier: d.tier,
            badgeClass: d.badgeClass,
            rarity: d.rarity,
            image: slot.image,
            fx: d.fx.slice(),
            sub: d.sub,
            toast: d.toast
          }
        ];
        const extras = this.customByChar.nghi || [];
        for (const ex of extras) {
          if (ex && !ex.hidden) {
            nghiSkins.push(Object.assign({}, ex, {
              image: ex.image || slot[`${ex.id}Image`] || slot.image
            }));
          }
        }
        return nghiSkins;
      }

      const defMeta = this.defaults[slot.id] || {
        name: 'Trang Phục Mặc Định',
        sub: 'Ngoại hình và vũ khí nguyên bản theo cốt truyện',
        fx: ['Nguyên Bản']
      };
      const pham = this.tiers.pham;
      const linh = this.tiers.linh;

      const skins = [
        {
          id: 'default',
          charId: slot.id,
          name: defMeta.name,
          tier: pham.tier,
          badgeClass: pham.badgeClass,
          rarity: pham.rarity,
          image: slot.image,
          fx: (defMeta.fx || ['Nguyên Bản']).slice(),
          sub: defMeta.sub,
          toast: '👕 Đã chuyển về Trang Phục Mặc Định!'
        },
        {
          id: 'vovinam',
          charId: slot.id,
          name: 'Võ Phục Vovinam Chính Thống',
          tier: linh.tier,
          badgeClass: linh.badgeClass,
          rarity: linh.rarity,
          image: slot.vovinamImage || (slot.id !== 'nghi' ? `assets/images/characters/char_${slot.id}_vovinam.png` : slot.image),
          fx: ['Lam Võ Phục', 'Phù Hiệu Vovinam', 'Giữ Nguyên Bộ Chiêu Gốc'],
          sub: 'Lam Võ Phục truyền thống kèm phù hiệu Việt Võ Đạo — Thuần thay đổi trang phục bên ngoài, giữ nguyên 100% chiêu thức và phong cách chiến đấu riêng',
          toast: '🥋 Đã trang bị Lam Võ Phục Vovinam Chính Thống!'
        }
      ];

      const extras = this.customByChar[slot.id] || [];
      for (const ex of extras) {
        if (ex && !ex.hidden) {
          skins.push(Object.assign({}, ex, {
            image: ex.image || slot[`${ex.id}Image`] || slot.image
          }));
        }
      }
      return skins;
    }

    getSkin(slotOrCharId, skinId = 'default') {
      const list = this.getForCharacter(slotOrCharId);
      return list.find((sk) => sk.id === skinId) || list[0] || null;
    }

    resolveImage(slotOrCharId, skinId = 'default') {
      const slot = resolveSlot(slotOrCharId);
      if (!slot) return 'assets/images/characters/char_hero_nghi.png';
      const found = this.getSkin(slot, skinId);
      if (found && found.image) return found.image;
      return slot.image || 'assets/images/characters/char_hero_nghi.png';
    }

    getBannerSkins() {
      return Object.values(this.customByChar).flat()
        .filter(skin => skin.bannerOrder && !skin.hidden)
        .sort((a, b) => a.bannerOrder - b.bannerOrder);
    }

    /**
     * Lấy toàn bộ trang phục đang mở bán tại Khu Skin (tự động render ra Cửa Hàng).
     */
    getShopSkins() {
      const out = [];
      Object.keys(this.customByChar).forEach((charId) => {
        const slot = resolveSlot(charId);
        const list = this.customByChar[charId] || [];
        for (const sk of list) {
          if (sk && sk.shopSkin && !sk.hidden) {
            out.push(Object.assign({}, sk, {
              charId,
              heroName: (slot && (slot.fullName || slot.slotName)) || charId.toUpperCase(),
              image: sk.image || (slot && (slot[`${sk.id}Image`] || slot.image)) || 'assets/images/characters/char_hero_nghi.png'
            }));
          }
        }
      });
      return out;
    }
  }

  const registry = new SkinRegistry();

  // Đăng ký trang phục đặc biệt hiện có vào SkinRegistry (sau này thêm skin chỉ cần thêm tại đây)
  registry.register('bichlam', {
    id: 'namcheo',
    name: 'Ông Năm Chèo — Thủy Bá Bến Cảng',
    shortName: 'Ông Năm Chèo 🌊',
    tier: SKIN_TIERS.chiton.tier,
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_bichlam_namcheo.png',
    styleKey: 'bichlam_namcheo',
    shopSkin: true,
    shopKey: 'skin_bichlam_namcheo',
    shopCurrency: 'diamond',
    shopPrice: 150,
    shopRibbon: '🔥 CHÍ TÔN PHẨM • ĐÌNH BÍCH LÂM',
    shopRoleSub: SKIN_TIERS.chiton.shopRoleSub,
    quote: '“Sông Cửu Long cuộn sóng dữ — một mái chèo định giang sơn bến cảng!”',
    bio: 'Trang phục bậc Chí Tôn Phẩm cho Đình Bích Lâm: Đeo đôi Bao Tay Đầu Cá Sấu Đỏ Mũi hầm hố, mọi chiêu đấm/đá/né đều bung vảy nước & ngàm Cá Sấu Đớp Mồi; Tuyệt Kỹ [I] sở hữu 2 DẠNG (Dạng 1: Cưỡi Thuyền Tam Bản Cá Sấu 5 Chân • Dạng 2 [hoặc bấm S+I]: Ông Năm Chèo Cưỡi Sóng Thần Khổng Lồ mang Cá Sấu bên trong)!',
    skillsGrid: [
      { key: 'Ngoại Hình', name: 'Bao Tay Đầu Cá Sấu Đỏ Mũi' },
      { key: 'J / S+J / U+J', name: 'Ngàm Bao Tay Cá Sấu & Đuôi Thủy Triều' },
      { key: 'I (Dạng 1)', name: 'Cưỡi Thuyền Tam Bản Cá Sấu 5 Chân' },
      { key: 'I / S+I (Dạng 2)', name: 'Sóng Thần Ông Năm Chèo — Cá Sấu Trong Sóng' }
    ],
    passiveNote: {
      icon: '🌊',
      title: 'Trang Phục 2 Dạng Tuyệt Kỹ & Bao Tay Cá Sấu:',
      desc: 'Bấm [I] luân phiên 2 Dạng Tuyệt Kỹ (hoặc giữ [S+I] để gọi thẳng Sóng Thần Cá Sấu), kèm hiệu ứng Bao Tay Đầu Cá Sấu táp mồi, Đuôi Cá Sấu quất nước & Giáp Vảy Cá Sấu 5 Chân!'
    },
    fx: ['🔥 Chí Tôn Phẩm (Đỏ)', '🐊 Bao Tay Đầu Cá Sấu + Vảy Thủy Triều', '🌊 2 Dạng Ulti: Thuyền Tam Bản & Sóng Thần Cá Sấu'],
    sub: 'Trang phục Chí Tôn Phẩm trong Cửa Hàng: Bà Ba Chàm, Khăn Rằn & Bao Tay Đầu Cá Sấu Đỏ Mũi; 2 Dạng Tuyệt Kỹ [I / S+I] gồm Cưỡi Thuyền Cá Sấu 5 Chân và Cưỡi Sóng Thần bên trong là Cá Sấu khổng lồ!',
    toast: '🌊 Đã trang bị Ông Năm Chèo — Bao Tay Cá Sấu & Song Dạng Tuyệt Kỹ!'
  });

  registry.register('bichlam', {
    id: 'namcheo_v2',
    name: 'Ông Năm Chèo V2 — Thủy Tôn Năm Chân',
    shortName: 'Ông Năm Chèo V2 🐊',
    tier: SKIN_TIERS.chiton.tier,
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_bichlam_namcheo_v2.jpg',
    styleKey: 'bichlam_namcheo_v2',
    shopSkin: true,
    shopKey: 'skin_bichlam_namcheo_v2',
    shopCurrency: 'diamond',
    shopPrice: 4000,
    shopRibbon: '🐊 CHÍ TÔN PHẨM V2 • ĐÌNH BÍCH LÂM',
    shopRoleSub: 'TRANG PHỤC CHÍ TÔN PHẨM (ĐỎ) • HÓA THÂN CÁ SẤU 5 CHÂN & SIÊU SÓNG THẦN',
    quote: '“Ngũ túc thủy tôn xuất hải — một tiếng gầm gọi đàn cá sấu dậy sóng trời nam!”',
    bio: 'Phiên bản nâng cấp Chí Tôn hoàn toàn mới cho Đình Bích Lâm (4.000 Kim Cương): Giáp vảy cá sấu ngọc bích khảm vàng, toàn bộ chiêu thức [J/K/W+J/S+J/W+K/S+K/Shift+J/Space+J/Space+K/L/W+U/U+J/U+K] đều có hoạt ảnh & hiệu ứng hàm cá sấu thủy long riêng biệt. Tuyệt kỹ [I] mở nền Bến Sông Nước, hóa thân thành Cá Sấu 5 Chân dẫn đầu đàn anh em cá sấu và Siêu Sóng Thần Cá Sấu càn quét; Chiến thắng nhảy lên biến thành Cá Sấu 5 Chân lao xuống biển cực hoành tráng!',
    skillsGrid: [
      { key: 'Toàn Bộ Chiêu', name: 'Hàm Cá Sấu Thủy Long & Sóng Ngọc Bích (J/K/W+J/S+J/W+K/Space/L/W+U/U+J/U+K)' },
      { key: 'Tuyệt Kỹ [I]', name: 'Nền Bến Sông Nước + Hóa Cá Sấu 5 Chân + Đàn Cá Sấu + Siêu Sóng Thần' },
      { key: 'Chiến Thắng', name: 'Nhảy Lên Hóa Cá Sấu 5 Chân Lao Ùm Xuống Biển' },
      { key: 'Ngoại Hình', name: 'Giáp Vảy Ngọc Bích Khảm Vàng & Găng Móng Cá Sấu Thủy Quang' }
    ],
    passiveNote: {
      icon: '🐊',
      title: 'Trang Phục Chí Tôn V2 — Hóa Thân Cá Sấu 5 Chân & Siêu Sóng Thần:',
      desc: 'Tái tạo toàn diện hoạt ảnh & hiệu ứng ảnh sprite riêng cho mọi đòn đánh, tuyệt kỹ [I] hiện nền Bến Sông Nước cùng đàn cá sấu & sóng thần khổng lồ, chiến thắng hóa cá sấu nhảy xuống biển (giữ nguyên 100% chỉ số gốc, không P2W).'
    },
    fx: ['🐊 Chí Tôn V2 (4.000💎)', '🌊 Hóa Cá Sấu 5 Chân + Đàn Cá Sấu + Siêu Sóng Thần', '🏮 Nền Bến Sông Nước + Chiến Thắng Nhảy Biển'],
    sub: 'Siêu phẩm Chí Tôn V2 (4.000 Kim Cương): Bộ hiệu ứng & animation riêng cho toàn bộ chiêu thức, chiêu [I] hiện nền Bến Sông Nước, biến thành Cá Sấu 5 Chân cùng đàn anh em cá sấu & Siêu Sóng Thần, chiến thắng hóa cá sấu nhảy xuống biển!',
    toast: '🐊 Đã trang bị Ông Năm Chèo V2 — Ngũ Túc Thủy Tôn!'
  });

  // Cấu hình runtime của các Skin đặc biệt (tách khỏi js/entities/characters/ để dễ mở rộng)
  registry.registerRuntimeStyle('bichlam', 'namcheo', {
    style: {
      gi: '#0f4c5c',
      giD: '#082f3a',
      giL: '#2dd4bf',
      pants: '#132a38',
      pantsD: '#091620',
      belt: '#0284c7',
      beltD: '#075985',
      beltTrim: '#facc15',
      cuffTrim: '#eab308',
      under: '#082f3a',
      sleeveless: false,
      vest: false,
      bareBiceps: false,
      crimsonScarf: true,
      scarfColor: '#0ea5e9',
      stripedWraps: true,
      wrapColor: '#38bdf8',
      crocGauntlets: true,
      shoes: 'brawler_boots',
      shoeColor: '#0c4a6e',
      eyeColor: '#0ea5e9',
      aura: '#0ea5e9'
    },
    trailProfile: {
      primary: '#0ea5e9',
      secondary: '#facc15',
      core: '#e0f2fe',
      width: 14,
      dual: true,
      dodgeGhost: 'rgba(14, 165, 233, 0.58)'
    },
    cinematic: {
      title: 'THẦN THOẠI SSS • ÔNG NĂM CHÈO',
      ult: 'CỬU LONG CUỘN SÓNG — THUYỀN CÁ SẤU 5 CHÂN',
      color: '#ef4444',
      accent: '#0ea5e9',
      style: 'wind',
      duration: 1.4,
      altTsunami: {
        title: '🌊 THẦN THOẠI SSS • SÓNG THẦN ÔNG NĂM CHÈO',
        ult: 'ĐẠI HỒNG THỦY — CƯỠI SÓNG THẦN CÁ SẤU 5 CHÂN',
        color: '#06b6d4',
        accent: '#ef4444',
        style: 'wind',
        duration: 1.48
      }
    }
  });

  registry.registerRuntimeStyle('bichlam', 'namcheo_v2', {
    style: {
      gi: '#11181c',
      giD: '#070b0e',
      giL: '#10b981',
      pants: '#131b21',
      pantsD: '#090e12',
      belt: '#0d9488',
      beltD: '#065f46',
      beltTrim: '#facc15',
      cuffTrim: '#facc15',
      under: '#0b1318',
      hair: '#141b20',
      hairStyle: 'spiky',
      sleeveless: false,
      vest: false,
      bareBiceps: false,
      crimsonScarf: false,
      stripedWraps: false,
      crocGauntlets: true,
      namCheoV2Armor: true,
      shoes: 'brawler_boots',
      shoeColor: '#0f3d36',
      eyeColor: '#5efce8',
      aura: '#2dd4bf'
    },
    trailProfile: {
      primary: '#10b981',
      secondary: '#facc15',
      core: '#ccfbf1',
      width: 15,
      dual: true,
      dodgeGhost: 'rgba(16, 185, 129, 0.65)'
    },
    cinematic: {
      title: '🐊 CHÍ TÔN PHẨM • ÔNG NĂM CHÈO V2',
      ult: 'NGŨ TÚC THỦY TÔN — ĐÀN CÁ SẤU & SIÊU SÓNG THẦN',
      color: '#10b981',
      accent: '#facc15',
      style: 'wind',
      duration: 1.5
    }
  });

  registry.registerRuntimeStyle('thienkhanh', 'vovinam', {
    isVovinamOverride: true,
    style: {
      archetype: 'vovinam_master',
      gi: '#234a9c',
      giD: '#152e66',
      giL: '#3b82f6',
      pants: '#214594',
      pantsD: '#132a5e',
      belt: '#151821',
      beltD: '#090b10',
      beltTrim: '#eab308',
      cuffTrim: '#9b2226',
      legStripe: '#d4a017',
      thighDragon: true,
      bareVChest: true,
      patch: true,
      nameTag: true,
      wideSleeves: false,
      coinVeil: true,
      taoistQuiver: false,
      weapon: 'coin_sword',
      shoes: 'kungfu',
      aura: '#38bdf8'
    }
  });

  // =========================================================================
  // TRANG PHỤC CHÍ TÔN PHẨM MỚI: THẦN TRÙNG (THIÊN KHÁNH) & CHÓ ĐỘI NÓN (HỨA VŨ ĐẠI)
  // =========================================================================
  registry.register('thienkhanh', {
    id: 'thantrung',
    name: 'Thần Trùng — Hắc Ám Tử Thần',
    shortName: 'Thần Trùng 🖤',
    tier: SKIN_TIERS.dia.tier,
    tierKey: 'dia',
    badgeClass: SKIN_TIERS.dia.badgeClass,
    rarity: SKIN_TIERS.dia.rarity,
    themeClass: SKIN_TIERS.dia.themeClass,
    image: 'assets/images/characters/char_thienkhanh_thantrung.png',
    styleKey: 'thienkhanh_thantrung',
    shopSkin: false,
    shopKey: 'skin_thienkhanh_thantrung',
    bannerOrder: 4,
    bannerName: 'Thần Trùng',
    shopCurrency: 'diamond',
    shopPrice: 120,
    shopRibbon: '💜 ĐỊA PHẨM • CHÂU NGỌC THIÊN KHÁNH',
    shopRoleSub: 'TRANG PHỤC ĐỊA PHẨM (TÍM) • HẮC NGUYỆT U MINH & BẦY QUẠ TỬ THẦN',
    quote: '“Vầng Hắc Nguyệt treo cao — đàn Quạ Thần Trùng xé toạc không gian và linh hồn kẻ bội tín!”',
    bio: 'Phiên bản nâng cấp Thần Phẩm Hắc Ám cho Châu Ngọc Thiên Khánh: khoác áo trùm đen viền tím U Minh rụng lông quạ kèm Linh Quạ hộ vệ sau vai; đòn đánh tung Bầy Quạ Đen Xé Gió, né/W+U mở Hắc Nguyệt Phong Ấn và Tuyệt Kỹ (I) triệu hồi Cự Quạ Thần Trùng dưới Vầng Hắc Nguyệt tung bão trảm không gian Đen-Tím!',
    skillsGrid: [
      { key: 'W+U / Đòn 4', name: 'Hắc Nguyệt Kết Ấn & Quạ Tam Trảo' },
      { key: 'J / K', name: 'Bầy Quạ Đen & Lông Vũ U Minh' },
      { key: 'L / U+K', name: 'Tàn Ảnh Quạ Đen & Bùa Tang Tím' },
      { key: 'I', name: 'Cự Quạ Hắc Nguyệt — Bão Trảm Không Gian' }
    ],
    passiveNote: {
      icon: '🦅',
      title: 'Nâng Cấp Thần Trùng — Bầy Quạ & Hắc Nguyệt:',
      desc: 'Quạ Hộ Vệ bay cạnh vai + lông quạ đen-tím trên áo; mỗi nhát kiếm phóng Đàn Quạ Đen, [L]/[W+U] mở Trận Đồ Hắc Nguyệt, và Tuyệt Kỹ (I) treo Hắc Nguyệt U Minh cùng bóng Cự Quạ Thần Trùng tung bão trảm Đen-Tím!'
    },
    fx: ['🦅 Linh Quạ Sau Vai & Lông Vũ Đen-Tím', '🌙 Trận Đồ Hắc Nguyệt [L / W+U]', '⚡ Ulti: Cự Quạ Hắc Nguyệt & Bão Trảm Không Gian'],
    sub: 'Trang phục Thần Phẩm nâng cấp toàn diện: Linh Quạ hộ vệ sau vai, lông quạ rụng bay khi vung kiếm, Quạ Tam Trảo đuổi chém, Hắc Nguyệt U Minh ở [L]/[W+U] và Tuyệt Kỹ (I) treo Cự Quạ Hắc Nguyệt tung bão trảm không gian Đen-Tím!',
    toast: '🦅 Đã trang bị: Thần Trùng Nâng Cấp — Hắc Nguyệt Tử Thần!'
  });

  registry.registerRuntimeStyle('thienkhanh', 'thantrung', {
    style: {
      archetype: 'crimson_coin_taoist',
      thanTrungHood: true,
      thanTrungFeathers: true,
      thanTrungCrowFamiliar: true,
      coinVeil: false,
      taoistQuiver: false,
      cape: true,
      hairStyle: 'none',
      skin: '#07060b',
      skinL: '#151320',
      skinD: '#030306',
      hair: '#07060b',
      gi: '#0c0a14',
      giD: '#040308',
      giL: '#2e1065',
      coatColor: '#09090d',
      coatD: '#030306',
      coatTrim: '#a855f7',
      liningColor: '#4c1d95',
      pants: '#0f0d1a',
      pantsD: '#05040a',
      belt: '#050408',
      beltD: '#000000',
      beltTrim: '#c084fc',
      under: '#1e1b4b',
      cuffTrim: '#9333ea',
      cuffRedEmbroidery: false,
      wideSleeves: true,
      weapon: 'coin_sword',
      weaponVoid: true,
      weaponLen: 48,
      shoes: 'kungfu',
      shoeColor: '#050408',
      eyeColor: '#c084fc',
      glowingEyes: '#a855f7',
      aura: '#9333ea'
    },
    trailProfile: {
      primary: '#09090b',
      secondary: '#9333ea',
      core: '#e9d5ff',
      width: 15,
      dual: true,
      darkVoid: true,
      dodgeGhost: 'rgba(126, 34, 206, 0.65)'
    },
    cinematic: {
      title: 'HẮC ÁM THẦN TRÙNG • THIÊN KHÁNH',
      ult: 'HẮC TỬ LUÂN HỒI — VÔ ẢNH TRẢM ĐEN TÍM',
      color: '#9333ea',
      accent: '#09090b',
      style: 'dark',
      duration: 1.35
    }
  });

  // =========================================================================
  // 8. CHÂU NGỌC THIÊN KHÁNH — SKIN CHÍ TÔN PHẨM (ĐỎ): QUỶ DẠ XOA
  // =========================================================================
  registry.register('thienkhanh', {
    id: 'quydaxoa',
    name: 'Quỷ Dạ Xoa — Nhất Đao Đoạn Hồn',
    shortName: 'Quỷ Dạ Xoa 👹',
    tier: SKIN_TIERS.chiton.tier,
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_thienkhanh_quydaxoa.png',
    styleKey: 'thienkhanh_quydaxoa',
    shopSkin: true,
    shopKey: 'skin_thienkhanh_quydaxoa',
    shopCurrency: 'diamond',
    shopPrice: 3000,
    shopRibbon: '👹 CHÍ TÔN PHẨM • CHÂU NGỌC THIÊN KHÁNH',
    shopRoleSub: 'TRANG PHỤC CHÍ TÔN (ĐỎ) • MẶT NẠ DẠ XOA, KATANA & TRẢM ĐOẠN HỒN',
    quote: '“Kiếm ra khỏi vỏ — nhát chém ghim hồn; kiếm tra vào bao — máu nhuộm nhật thực!”',
    bio: 'Chí Tôn Phẩm dành cho Châu Ngọc Thiên Khánh: khoác mặt nạ Quỷ Dạ Xoa đỏ rực với cặp sừng quỷ cong vút, mái tóc bạc tung bay và bộ giáp Samurai Đỏ-Vàng quấn thừng hoàng kim cùng thanh Katana mạ vàng. Mọi chiêu thức thức tỉnh Quỷ Thủ Địa Ngục và Tuyệt Kỹ Iaijutsu Cutscene ghim nhát chém chờ khoảnh khắc đút kiếm vào bao mới kích nổ toàn bộ sát thương!',
    skillsGrid: [
      { key: 'W+J / S+K', name: 'Quỷ Trảo Địa Ngục & Dạ Xoa Đẩy Chưởng' },
      { key: 'U+J / U+K', name: 'Quỷ Vương Phản Trảm (Vuốt X) & Xích Hỏa Quỷ Luân' },
      { key: 'L / Space+K', name: 'Quỷ Ảnh Thuấn Bộ (Mặt Nạ Dạ Xoa) & Không Trảm Quỷ Ảnh' },
      { key: 'I (Ulti)', name: 'Cutscene Nhất Đao Đoạn Hồn — Tra Kiếm Nổ Sát Thương' }
    ],
    passiveNote: {
      icon: '👹',
      title: 'Chiêu Thức Dạ Xoa & Cơ Chế Tra Kiếm Kích Nổ:',
      desc: 'W+J gọi Bàn Tay Quỷ trồi từ đất đấm tung; S+K phóng Bàn Tay Quỷ đẩy thẳng; Space+K vung Không Trảm Dạ Xoa. Tuyệt Kỹ (I) mở Cutscene Quỷ Dạ Xoa, lướt chém ghim dấu trảm lên kẻ địch rồi đồng loạt kích nổ đúng khoảnh khắc tra Katana vào bao (tổng sát thương giữ nguyên chuẩn cân bằng).'
    },
    fx: ['👹 Bàn Tay Quỷ Địa Ngục [W+J] & [S+K]', '⚔️ Không Trảm Quỷ Ảnh [Space+K]', '🎬 Cutscene Dạ Xoa + Tra Kiếm Nổ Sát Thương [I]'],
    sub: 'Trang phục Chí Tôn Đỏ Độc Quyền: Mặt nạ Quỷ Dạ Xoa song sừng đỏ, tóc bạc bay, giáp Samurai đỏ-vàng thừng hoàng kim, 3 hiệu ứng Quỷ Thủ / Không Trảm riêng và Tuyệt Kỹ Cutscene Iaijutsu tra kiếm kích nổ nhát chém!',
    toast: '👹 Đã trang bị Chí Tôn: Quỷ Dạ Xoa — Nhất Đao Đoạn Hồn!'
  });

  registry.registerRuntimeStyle('thienkhanh', 'quydaxoa', {
    style: {
      archetype: 'crimson_coin_taoist',
      oniArmor: true,
      oniMask: true,
      oniHorns: true,
      thanTrungHood: false,
      thanTrungFeathers: false,
      thanTrungCrowFamiliar: false,
      coinVeil: false,
      taoistQuiver: false,
      cape: true,
      hairStyle: 'oni_silver_mane',
      skin: '#e5b89c',
      skinL: '#f3d1bc',
      skinD: '#b98365',
      hair: '#f1f5f9',
      gi: '#15192b',
      giD: '#0b0e19',
      giL: '#991b1b',
      coatColor: '#991b1b',
      coatD: '#450a0a',
      coatTrim: '#facc15',
      liningColor: '#312e81',
      pants: '#1e1b38',
      pantsD: '#0f0d1f',
      belt: '#eab308',
      beltD: '#854d0e',
      beltTrim: '#fef08a',
      under: '#0f172a',
      cuffTrim: '#facc15',
      cuffRedEmbroidery: true,
      wideSleeves: false,
      weapon: 'oni_katana',
      weaponVoid: false,
      weaponLen: 50,
      shoes: 'kungfu',
      shoeColor: '#1c1917',
      eyeColor: '#facc15',
      jawStyle: 'sharp',
      aura: '#ef4444',
      glow: true
    },
    trailProfile: {
      primary: '#991b1b',
      secondary: '#ea580c',
      core: '#fef08a',
      width: 16,
      dual: true,
      dodgeGhost: 'rgba(185, 28, 28, 0.72)'
    },
    cinematic: {
      title: 'QUỶ DẠ XOA • CHÂU NGỌC THIÊN KHÁNH',
      ult: 'NHẤT ĐAO ĐOẠN HỒN',
      color: '#dc2626',
      accent: '#facc15',
      style: 'oni_demon',
      duration: 1.48
    }
  });

  registry.register('huavudai', {
    id: 'chodoinon',
    name: 'Chó Trắng Mũi Đỏ Đội Nón',
    shortName: 'Chó Đội Nón 🐶',
    tier: SKIN_TIERS.dia.tier,
    tierKey: 'dia',
    badgeClass: SKIN_TIERS.dia.badgeClass,
    rarity: SKIN_TIERS.dia.rarity,
    themeClass: SKIN_TIERS.dia.themeClass,
    image: 'assets/images/characters/char_huavudai_chodoinon.png',
    styleKey: 'huavudai_chodoinon',
    shopSkin: true,
    shopKey: 'skin_huavudai_chodoinon',
    shopCurrency: 'diamond',
    shopPrice: 90,
    shopRibbon: '💜 ĐỊA PHẨM • HỨA VŨ ĐẠI',
    shopRoleSub: 'TRANG PHỤC ĐỊA PHẨM (TÍM) • MÕM CHÓ TRỒI LÊN CẮN',
    quote: '“Trăng đỏ mái ngói xưa — nón mê che mặt, gậy gỗ chống thềm, nanh trắng mũi đỏ xé xác kẻ thù!”',
    bio: 'Trang phục Chí Tôn Phẩm truyền thuyết kinh dị dân gian cho Hứa Vũ Đại: hóa thân Chó Trắng Mũi Đỏ đi hai chân đội nón lá rách cầm gậy gỗ; khi kích hoạt Tuyệt Kỹ (I), 3 mõm Chó Trắng Mũi Đỏ khổng lồ mọc trồi lên từ mặt đất ngoạm cắn mục tiêu!',
    skillsGrid: [
      { key: 'J / W+J', name: 'Quất Gậy Gỗ Dân Gian' },
      { key: 'K / W+K', name: 'Độc Cước Bạch Khuyển' },
      { key: 'U+J / U+K', name: 'Phản Đòn Nanh Trắng' },
      { key: 'I', name: 'Mõm Chó Trắng Mọc Lên Cắn' }
    ],
    passiveNote: {
      icon: '🐶',
      title: 'Thay Đổi Tuyệt Kỹ Độc Quyền:',
      desc: 'Tạo hình Chó Trắng Mũi Đỏ đội nón lá cầm gậy gỗ; Tuyệt Kỹ (I) triệu hồi 3 mõm chó trắng mũi đỏ trồi từ đất lên cắn nát đội hình địch!'
    },
    fx: ['🔥 Chí Tôn Phẩm (Đỏ)', '🐶 Hóa Thân Chó Trắng Mũi Đỏ', '🦷 Ulti: Mõm Chó Mọc Lên Cắn'],
    sub: 'Trang phục Chí Tôn Phẩm (Bậc Đỏ tối thượng) trong Cửa Hàng: hóa thân Chó Trắng Mũi Đỏ đội nón mê cầm gậy gỗ, Tuyệt Kỹ (I) gọi 3 mõm chó trắng khổng lồ mọc lên từ mặt đất ngoạm cắn mục tiêu!',
    toast: '🐶 Đã trang bị: Chó Trắng Mũi Đỏ Đội Nón!'
  });

  registry.registerRuntimeStyle('huavudai', 'chodoinon', {
    style: {
      archetype: 'patriarch_draped_suit',
      dogHead: true,
      dogFurSkin: true,
      dogTail: true,
      conicalHat: true,
      woodCane: true,
      cane: true,
      suit: false,
      vest: false,
      drapedOvercoat: false,
      tieColor: null,
      pocketSquare: null,
      beard: false,
      glasses: false,
      hairStyle: 'none',
      skin: '#f1f5f9',
      skinL: '#ffffff',
      skinD: '#cbd5e1',
      hair: '#f8fafc',
      gi: '#f1f5f9',
      giD: '#94a3b8',
      giL: '#ffffff',
      pants: '#e2e8f0',
      pantsD: '#94a3b8',
      belt: '#451a03',
      beltD: '#271004',
      beltTrim: '#dc2626',
      under: '#cbd5e1',
      cuffTrim: '#94a3b8',
      shoes: 'barefoot',
      shoeColor: '#e2e8f0',
      eyeColor: '#dc2626',
      aura: '#ef4444'
    },
    trailProfile: {
      primary: '#ef4444',
      secondary: '#f8fafc',
      core: '#ffffff',
      width: 14,
      dual: true,
      dodgeGhost: 'rgba(248, 250, 252, 0.55)'
    },
    cinematic: {
      title: 'CHÍ TÔN PHẨM • CHÓ ĐỘI NÓN MÊ',
      ult: 'BẠCH KHUYỂN MŨI ĐỎ — ĐỊA NGỤC TRỒI NANH',
      color: '#dc2626',
      accent: '#f8fafc',
      style: 'command',
      duration: 1.35
    }
  });

  // =========================================================================
  // TRANG PHỤC CHÍ TÔN PHẨM: HỔ XÁM SƠN LÂM (NGÔ NHẤT NGHỊ)
  // =========================================================================
  registry.register('nghi', {
    id: 'hoxam',
    name: 'Hổ Xám Sơn Lâm — Bạch Hổ Quyền',
    shortName: 'Hổ Xám 🐯',
    tier: SKIN_TIERS.thien.tier,
    tierKey: 'thien',
    badgeClass: SKIN_TIERS.thien.badgeClass,
    rarity: SKIN_TIERS.thien.rarity,
    themeClass: SKIN_TIERS.thien.themeClass,
    image: 'assets/images/characters/char_nghi_hoxam.png',
    styleKey: 'nghi_hoxam',
    shopSkin: false,
    shopKey: 'skin_nghi_hoxam',
    bannerOrder: 3,
    bannerName: 'Hổ Xám',
    shopCurrency: 'diamond',
    shopPrice: 90,
    shopRibbon: '💛 THẦN PHẨM • NGÔ NHẤT NGHỊ',
    shopRoleSub: 'TRANG PHỤC THẦN PHẨM (VÀNG) • HỔ XÁM VỒ MỒI & ĐẤM HỔ NGOẠM',
    quote: '“Khoác da hổ xám, giữ trọn hình nhân — một quyền tung ra mãnh hổ gầm vang!”',
    bio: 'Trang phục Chí Tôn Phẩm dành riêng cho Ngô Nhất Nghị: giữ nguyên dung mạo võ sĩ Việt Võ Đạo, khoác bộ võ phục da Hổ Xám vằn đen oai phong; mỗi cú đấm tung ra bóng Hổ Xám ngoạm mồi và Tuyệt Kỹ (I) lao vồ như mãnh hổ kèm linh thú Hổ Xám vồ phía sau!',
    skillsGrid: [
      { key: 'J / W+J / Shift+J', name: 'Quyền Cước Hổ Xám Ngoạm' },
      { key: 'U+J / W+U', name: 'Mãnh Hổ Hộ Thân & Phản Trảo' },
      { key: 'W+K', name: 'Song Phi Mãnh Hổ Vồ' },
      { key: 'I', name: 'Tuyệt Kỹ: Mãnh Hổ Xuất Sơn Vồ' }
    ],
    passiveNote: {
      icon: '🐯',
      title: 'Thay Đổi Toàn Bộ Hiệu Ứng Hổ Xám:',
      desc: 'Đấm thường & Đấm Móc tung ra Mõm Hổ Xám Ngoạm; Tuyệt Kỹ (I) biến thành dáng Vồ Như Hổ có Bóng Hổ Xám khổng lồ lao vồ phía sau!'
    },
    fx: ['🔥 Chí Tôn Phẩm (Đỏ)', '🐯 Võ Phục Da Hổ Xám', '🦷 Đấm Ra Hổ Ngoạm + Ulti Hổ Vồ'],
    sub: 'Trang phục Chí Tôn Phẩm (Bậc Đỏ tối thượng) cho Ngô Nhất Nghị: khoác chiến phục họa tiết da Hổ Xám vằn đen (vẫn giữ hình người), đấm ra Hổ Xám ngoạm và Tuyệt Kỹ vồ như hổ có Hổ Xám vồ sau lưng!',
    toast: '🐯 Đã trang bị: Hổ Xám Sơn Lâm — Ngô Nhất Nghị!'
  });

  registry.registerRuntimeStyle('nghi', 'hoxam', {
    style: {
      archetype: 'vovinam_master',
      tigerPelt: true,
      tigerFurCollar: true,
      tigerStripes: true,
      baggyPants: true,
      bareVChest: true,
      bareForearms: true,
      patch: false,
      nameTag: false,
      thighDragon: false,
      gi: '#9ca3af',
      giD: '#4b5563',
      giL: '#d1d5db',
      pants: '#6b7280',
      pantsD: '#374151',
      belt: '#18181b',
      beltD: '#09090b',
      beltTrim: '#e5e7eb',
      cuffTrim: '#1f2937',
      legStripe: '#18181b',
      shoes: 'kungfu',
      shoeColor: '#18181b',
      eyeColor: '#d97706',
      aura: '#e2e8f0'
    },
    trailProfile: {
      primary: '#cbd5e1',
      secondary: '#18181b',
      core: '#ffffff',
      width: 15,
      dual: true,
      dodgeGhost: 'rgba(203, 213, 225, 0.56)'
    },
    cinematic: {
      title: 'CHÍ TÔN PHẨM • HỔ XÁM SƠN LÂM',
      ult: 'MÃNH HỔ XUẤT SƠN — BẠCH HỔ VỒ MỒI',
      color: '#e2e8f0',
      accent: '#f59e0b',
      style: 'lightning',
      duration: 1.4
    }
  });

  // =========================================================================
  // TRANG PHỤC CHÍ TÔN PHẨM: THUỒNG LUỒNG THỦY QUÁI (PHÓ VĂN ANH)
  // =========================================================================
  registry.register('vananh', {
    id: 'thuongluong',
    name: 'Thuồng Luồng — Đại Hải Thủy Quái',
    shortName: 'Thuồng Luồng 🐉',
    tier: SKIN_TIERS.chiton.tier,
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_vananh_thuongluong.png',
    styleKey: 'vananh_thuongluong',
    shopSkin: false,
    shopKey: 'skin_vananh_thuongluong',
    bannerOrder: 1,
    bannerName: 'Thuồng Luồng',
    shopCurrency: 'diamond',
    shopPrice: 150,
    shopRibbon: '🌊 CHÍ TÔN PHẨM • PHÓ VĂN ANH',
    shopRoleSub: 'TRANG PHỤC CHÍ TÔN PHẨM (ĐỎ) • HÓA THUỒNG LUỒNG PHI XUYÊN & ĐẬP ĐẤT',
    quote: '“Sóng biển gầm vang, vây đỏ rẽ nước — ta hóa Thuồng Luồng càn quét cả chiến trường!”',
    bio: 'Trang phục Chí Tôn Phẩm truyền thuyết thủy quái Việt Nam dành riêng cho Phó Văn Anh: khoác bộ chiến phục da Thuồng Luồng vảy xanh ngọc lục bảo viền vây đỏ rực và đuôi giao long; toàn bộ chiêu thức bùng nổ hải lưu bọt sóng, Tuyệt Kỹ (I) hóa thân thành Thuồng Luồng khổng lồ phi xuyên siêu nhanh qua kẻ địch, vút bay lên trời rồi lao đầu đập nát mặt đất!',
    skillsGrid: [
      { key: 'J / K / Đòn 4', name: 'Thủy Lân Trọng Quyền & Thủy Tiễn' },
      { key: 'L', name: 'Lặn Sóng Ảo Ảnh Thuồng Luồng' },
      { key: 'U+J / U+K', name: 'Long Vĩ Quất Sóng & Vảy Đỏ Phản Kích' },
      { key: 'I', name: 'Hóa Thuồng Luồng: Phi Xuyên — Vút Trời — Đập Đất' }
    ],
    passiveNote: {
      icon: '🐉',
      title: 'Biến Hình Tuyệt Kỹ Thuồng Luồng 3 Pha:',
      desc: 'Giữ hình dáng Phó Văn Anh mặc bộ đồ Thuồng Luồng vảy xanh ngọc vây đỏ; khi tung Tuyệt Kỹ (I) hóa hẳn thành Thuồng Luồng khổng lồ phi siêu nhanh xuyên qua kẻ địch, bay vút lên trời rồi lao đập mạnh xuống đất tạo sóng thần!'
    },
    fx: ['🌊 Bộ Đồ Thuồng Luồng Vảy Ngọc', '🔴 Vây Đỏ & Hải Lưu Bọt Sóng', '🐉 Ulti: Hóa Thuồng Luồng Phi Xuyên & Đập Đất'],
    sub: 'Trang phục Chí Tôn Phẩm cho Phó Văn Anh: mặc bộ đồ Thuồng Luồng xanh ngọc vây đỏ kèm đuôi thủy quái, đòn đánh tung hải lưu bọt sóng và Tuyệt Kỹ (I) hóa thành Thuồng Luồng phi siêu nhanh xuyên kẻ địch, bay lên trời rồi đập mạnh xuống đất!',
    toast: '🐉 Đã trang bị: Thuồng Luồng — Đại Hải Thủy Quái!'
  });

  registry.registerRuntimeStyle('vananh', 'thuongluong', {
    style: {
      archetype: 'mafia_overcoat',
      serpentSuit: true,
      serpentTail: true,
      serpentSpines: true,
      suit: true,
      drapedOvercoat: false,
      coat: false,
      cigar: false,
      tieColor: '#dc2626',
      leatherBelt: true,
      leatherBeltColor: '#062c30',
      hair: '#0f172a',
      hairStyle: 'slicked',
      gi: '#0f766e',
      giD: '#064e3b',
      giL: '#2dd4bf',
      vestColor: '#0d5e5b',
      pants: '#0b3b44',
      pantsD: '#052229',
      belt: '#dc2626',
      beltD: '#7f1d1d',
      beltTrim: '#38bdf8',
      under: '#082f49',
      cuffTrim: '#ef4444',
      gloves: '#0e4a4f',
      shoes: 'brawler_boots',
      shoeColor: '#062c30',
      eyeColor: '#22d3ee',
      aura: '#06b6d4'
    },
    trailProfile: {
      primary: '#06b6d4',
      secondary: '#dc2626',
      core: '#e0f2fe',
      width: 15,
      dual: true,
      dodgeGhost: 'rgba(6, 182, 212, 0.56)'
    },
    cinematic: {
      title: 'CHÍ TÔN PHẨM • THUỒNG LUỒNG THỦY QUÁI',
      ult: 'HÓA THUỒNG LUỒNG — HẢI KHIẾU GIÁNG ĐỊA',
      color: '#06b6d4',
      accent: '#dc2626',
      style: 'wind',
      duration: 1.45
    }
  });

  // =========================================================================
  // TRANG PHỤC CHÍ TÔN PHẨM: SIÊU TRỘM ÁNH TRĂNG (PHÓ VĂN ANH)
  // =========================================================================
  registry.register('vananh', {
    id: 'sieutrom',
    name: 'Siêu Trộm Ánh Trăng — Ảo Thuật Nguyệt Ảnh',
    shortName: 'Siêu Trộm 🎩',
    tier: SKIN_TIERS.chiton.tier,
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_vananh_sieutrom.jpg',
    styleKey: 'vananh_sieutrom',
    shopSkin: true,
    shopKey: 'skin_vananh_sieutrom',
    shopCurrency: 'diamond',
    shopPrice: 4000,
    shopRibbon: '🌙 CHÍ TÔN PHẨM • PHÓ VĂN ANH',
    shopRoleSub: 'TRANG PHỤC CHÍ TÔN (ĐỎ) • SÚNG BẮN BÀI, BỒ CÂU TRẮNG & CÁNH LƯỢN ÁNH TRĂNG',
    quote: '“Dưới ánh trăng bạc của thành phố đêm — mọi bảo vật và chiến thắng đều thuộc về màn ảo thuật này!”',
    bio: 'Trang phục Chí Tôn Phẩm dành riêng cho Phó Văn Anh: khoác bộ Tuxedo trắng tinh khôi, mũ chóp cao dải lụa tím than, kính đơn tròng ánh lam và áo choàng trắng tung bay. Toàn bộ chiêu thức biến hóa thành ảo thuật lá bài Tây, khói sân khấu và đàn chim bồ câu trắng; Tuyệt Kỹ (I) triệu hồi đường chân trời thành phố đêm ánh trăng cùng bão bài Tây & bồ câu trắng, kèm màn chiến thắng PvP bắn móc bay vút lên trời bung cánh lượn cực bá khí!',
    skillsGrid: [
      { key: 'Chạy / Shift+J', name: 'Ảo Ảnh Lá Bài Bồ Câu & Súng Bài Phóng Quân JOKER' },
      { key: 'W+J / W+K', name: 'Súng Bắn Bài Chùm Quạt & Lốc Bài Bồ Câu' },
      { key: 'U+J / U+K / L', name: 'Phản Kích Joker, Nguyệt Cước Ảo Ảnh & Khói Biến Mất' },
      { key: 'I / Thắng PvP', name: 'Thành Phố Ánh Trăng — Bão Bài & Bắn Móc Bung Cánh Lượn' }
    ],
    passiveNote: {
      icon: '🎩',
      title: 'Ảo Thuật Gia Dưới Ánh Trăng (Non-P2W 100%):',
      desc: 'Giữ nguyên toàn bộ chỉ số & tầm đánh chuẩn của Phó Văn Anh; đổi toàn bộ hoạt ảnh quyền cước thành ảo thuật bài Tây – chim bồ câu trắng – cánh lượn, Tuyệt Kỹ (I) mở nền thành phố đêm mờ ảo và hoạt cảnh chiến thắng PvP bắn móc bay lên trời bung cánh lượn!'
    },
    fx: ['🎩 Tuxedo Trắng, Mũ Chóp Cao & Kính Đơn Tròng', '🃏 Bão Bài Tây, Khói Ảo Thuật & Chim Bồ Câu Trắng', '🌙 Ulti Thành Phố Đêm & Thắng PvP Bắn Móc Bung Cánh Lượn'],
    sub: 'Trang phục Chí Tôn Phẩm cho Phó Văn Anh: bộ Tuxedo trắng, mũ chóp cao, kính đơn tròng & áo choàng trắng; toàn bộ đòn J/K/W+J/W+K/Space+K mang hiệu ứng ảo thuật bài Tây & bồ câu trắng, Tuyệt Kỹ (I) hiện nền thành phố đêm mờ ảo và hoạt cảnh thắng PvP bắn móc bay lên trời bung cánh lượn!',
    toast: '🎩 Đã trang bị: Siêu Trộm Ánh Trăng — Ảo Thuật Nguyệt Ảnh!'
  });

  registry.registerRuntimeStyle('vananh', 'sieutrom', {
    style: {
      archetype: 'mafia_overcoat',
      phantomTopHat: true,
      phantomMonocle: true,
      phantomCardGun: true,
      phantomCape: true,
      suit: true,
      drapedOvercoat: true,
      coat: true,
      coatColor: '#f8fafc',
      coatTrim: '#38bdf8',
      liningColor: '#dbeafe',
      cigar: false,
      facialHair: null,
      under: '#1e3a8a',
      tieColor: '#dc2626',
      leatherBelt: true,
      leatherBeltColor: '#1e293b',
      hair: '#1e293b',
      hairStyle: 'slicked',
      gi: '#f8fafc',
      giD: '#cbd5e1',
      giL: '#ffffff',
      vestColor: '#f8fafc',
      pants: '#e2e8f0',
      pantsD: '#94a3b8',
      belt: '#1e3a8a',
      beltD: '#0f172a',
      beltTrim: '#38bdf8',
      cuffTrim: '#38bdf8',
      gloves: '#ffffff',
      shoes: 'dress',
      shoeColor: '#f1f5f9',
      eyeColor: '#38bdf8',
      aura: '#38bdf8'
    },
    trailProfile: {
      primary: '#e0f2fe',
      secondary: '#38bdf8',
      core: '#ffffff',
      width: 14,
      dual: true,
      dodgeGhost: 'rgba(224, 242, 254, 0.62)'
    },
    cinematic: {
      title: 'CHÍ TÔN PHẨM • SIÊU TRỘM ÁNH TRĂNG',
      ult: 'NGUYỆT ẢNH ẢO THUẬT — BÃO BÀI BỒ CÂU',
      color: '#38bdf8',
      accent: '#f8fafc',
      style: 'wind',
      duration: 1.55
    }
  });

  // =========================================================================
  // TRANG PHỤC CHÍ TÔN PHẨM: NGƯ TINH HẢI QUÁI ĐẠI VIỆT (PHÓ TIẾN ĐĂNG)
  // =========================================================================
  registry.register('tiendang', {
    id: 'ngutinh',
    name: 'Ngư Tinh — Hải Quái Đại Việt',
    shortName: 'Ngư Tinh 🐟',
    tier: SKIN_TIERS.thien.tier,
    tierKey: 'thien',
    badgeClass: SKIN_TIERS.thien.badgeClass,
    rarity: SKIN_TIERS.thien.rarity,
    themeClass: SKIN_TIERS.thien.themeClass,
    image: 'assets/images/characters/char_tiendang_ngutinh.png',
    styleKey: 'tiendang_ngutinh',
    shopSkin: false,
    shopKey: 'skin_tiendang_ngutinh',
    bannerOrder: 2,
    bannerName: 'Ngư Tinh',
    shopCurrency: 'diamond',
    shopPrice: 120,
    shopRibbon: '🐟 THẦN PHẨM • PHÓ TIẾN ĐĂNG',
    shopRoleSub: 'TRANG PHỤC THẦN PHẨM (VÀNG) • NGƯ TINH RƠI CHÌM ĐẤT -> TRỒI CẮN BAY TRỜI',
    quote: '“Ngư Tinh giáng thổ chìm sâu lòng đất — kết ấn nổ vang liền trồi lên cắn nát rồi vút lên trời cao!”',
    bio: 'Trang phục Chí Tôn Phẩm truyền thuyết Lĩnh Nam Chích Quái dành riêng cho Phó Tiến Đăng: khoác bộ chiến phục Ngư Tinh vảy trắng bạc ngọc trai, vây lưng tím hồng rực sáng, đuôi cá rết xương nâu vàng và lá bùa cổ bay phấp phới; đòn đánh tung Hàm Nanh 4 Mắt & Gai Xương Rết, né đòn mở Pháp Trận Bùa Cổ, và Tuyệt Kỹ (I) triệu hồi Ngư Tinh rơi từ trời chìm hẳn xuống đất, rình ngầm suốt 6 nhịp rồi trồi lên cắn ngoạm mạnh xong bay vút lên trời biến mất!',
    skillsGrid: [
      { key: 'Mix-up / J / K', name: 'Hàm Nanh 4 Mắt & Gai Xương Rết' },
      { key: 'L / W+U', name: 'Pháp Trận Bùa Cổ & Ấn Phong Thủy' },
      { key: 'U+J / U+K', name: 'Bẫy Ngược Gai Xương Rết' },
      { key: 'I', name: 'Ngư Tinh: Rơi Chìm Đất — Trồi Cắn — Bay Lên Trời' }
    ],
    passiveNote: {
      icon: '🐟',
      title: 'Tuyệt Kỹ Ngư Tinh 4 Pha (Giữ Nguyên Cân Bằng):',
      desc: 'Khi kích hoạt Tuyệt Kỹ (I), Ngư Tinh khổng lồ rơi từ trên trời xuống 1 lần rồi chìm hẳn xuống lòng đất rình ngầm suốt 6 nhịp dịch chuyển; khi kết thúc chiêu I, Ngư Tinh phá đất trồi lên cắn ngoạm cực mạnh rồi bay thẳng lên trời biến mất!'
    },
    fx: ['🐟 Chiến Phục Ngư Tinh + Bùa Cổ & Gai Rết', '🦷 Hàm Nanh 4 Mắt & Pháp Trận Bùa Vàng', '☄️ Ulti: Ngư Tinh Rơi Chìm Đất -> Trồi Cắn -> Bay Lên Trời'],
    sub: 'Trang phục Chí Tôn Phẩm cho Phó Tiến Đăng: mặc chiến phục Ngư Tinh vảy trắng bạc vây tím đuôi xương rết; Tuyệt Kỹ (I) gọi Ngư Tinh rơi xuống chìm hẳn xuống đất rồi khi kết thúc trồi lên cắn xong bay hẳn lên trời biến mất (chuẩn thông số gốc)!',
    toast: '🐟 Đã trang bị: Ngư Tinh — Hải Quái Đại Việt!'
  });

  registry.registerRuntimeStyle('tiendang', 'ngutinh', {
    style: {
      archetype: 'cyber_trench',
      nguTinhSuit: true,
      nguTinhTail: true,
      nguTinhFin: true,
      nguTinhTalisman: true,
      tactical: true,
      cyberTrench: true,
      coat: true,
      coatColor: '#134e4a',
      coatTrim: '#c084fc',
      liningColor: '#7e22ce',
      leatherBelt: true,
      leatherBeltColor: '#b45309',
      quantumGauntlets: true,
      glowingEyes: '#fbbf24',
      hair: '#0f172a',
      hairStyle: 'windswept',
      jawStyle: 'lean_angular',
      gi: '#e2e8f0',
      giD: '#94a3b8',
      giL: '#f8fafc',
      pants: '#134e4a',
      pantsD: '#042f2e',
      belt: '#d97706',
      beltD: '#92400e',
      under: '#064e3b',
      shoes: 'cyber_boots',
      shoeColor: '#042f2e',
      eyeColor: '#fbbf24',
      aura: '#c084fc'
    },
    trailProfile: {
      primary: '#c084fc',
      secondary: '#2dd4bf',
      core: '#fae8ff',
      width: 15,
      dual: true,
      dodgeGhost: 'rgba(192, 132, 252, 0.56)'
    },
    cinematic: {
      title: 'CHÍ TÔN PHẨM • NGƯ TINH HẢI QUÁI',
      ult: 'NGƯ TINH HIỆN THẾ — HẢI TRIỀU ĐOẠT MỆNH',
      color: '#c084fc',
      accent: '#2dd4bf',
      style: 'lightning',
      duration: 1.5
    }
  });

  // =========================================================================
  // 10. NGÔ ĐÀO TỬ — SKIN THẦN PHẨM (VÀNG): THIÊN VÕNG 2099 — CYBER NGƯ ĐẾ
  // =========================================================================
  registry.register('daotu', {
    id: 'cyberpunk',
    name: 'Thiên Võng 2099 — Cyber Ngư Đế',
    shortName: 'Cyber Ngư Đế ⚡',
    tier: SKIN_TIERS.thien.tier,
    tierKey: 'thien',
    badgeClass: SKIN_TIERS.thien.badgeClass,
    rarity: SKIN_TIERS.thien.rarity,
    themeClass: SKIN_TIERS.thien.themeClass,
    image: 'assets/images/characters/char_daotu_cyberpunk.jpg',
    styleKey: 'daotu_cyberpunk',
    shopSkin: true,
    shopKey: 'skin_daotu_cyberpunk',
    shopCurrency: 'diamond',
    shopPrice: 150,
    shopRibbon: '💛 THẦN PHẨM • NGÔ ĐÀO TỬ',
    shopRoleSub: 'TRANG PHỤC THẦN PHẨM (VÀNG) • CYBERPUNK 2099 • FULL HIỆU ỨNG & CHIẾN THẮNG',
    quote: '“Thiên võng 2099 buông xuống biển số — một đường cước xung kích, một nhát roi plasma, thu gọn cả cơ giáp vạn cân!”',
    bio: 'Trang phục Thần Phẩm (Bậc Vàng) Cyberpunk dành riêng cho Ngô Đào Tử: khoác áo giáp công nghệ hắc diện thạch viền neon lam-tím, thắt đai Thái Cực vàng kim, đội nón lá sợi carbon phát sáng vòng quang học và cầm Cần Câu Plasma Thiên Võng. Toàn bộ đòn đấm, đá, né, phản đòn, Tuyệt Kỹ và Chiến Thắng đều chuyển hóa thành trình diễn Cyberpunk 2099!',
    skillsGrid: [
      { key: 'J / J→J / S+J', name: 'Roi Plasma & Xung Nổ Glitch EMP' },
      { key: 'K / K→K / S+K', name: 'Cước Xung Kích Lục Giác & Vòng Holo Bát Quái' },
      { key: 'L / W+J / W+U', name: 'Thuấn Ảnh Wireframe, Cột Laser & Kéo Mồi Thiên Võng' },
      { key: 'I & Chiến Thắng', name: 'Đô Thị 2099: Cơ Giáp Cá Vạn Cân & Ngư Đế Thăng Hoa' }
    ],
    passiveNote: {
      icon: '⚡',
      title: 'Bộ Hiệu Ứng Cyberpunk Toàn Phần (Non-P2W):',
      desc: 'Đầy đủ hiệu ứng Cyberpunk riêng cho từng đòn đánh tay, đá chân, trên không, né glitch, phản đòn, nội tại EMP Thủy Lôi 3 tầng, Tuyệt Kỹ mở nền Đô Thị Cyberpunk 2099 triệu gọi Cơ Giáp Cá Vạn Cân và màn trình diễn Chiến Thắng riêng cùng Linh Ngư Hologram!'
    },
    fx: ['⚡ Nón Lá Carbon & Cần Câu Plasma 2099', '💥 Full VFX Đấm/Đá/Né/Phản Đòn Cyberpunk', '🏙️ Ulti & Chiến Thắng Đô Thị Cyberpunk + Cơ Giáp Cá Vạn Cân'],
    sub: 'Trang phục Thần Phẩm (Bậc Vàng): Nón lá carbon vòng quang học, Cần Plasma Thiên Võng, full hiệu ứng đấm tay đá chân Cyberpunk, Ulti Đô Thị 2099 + Cơ Giáp Cá Vạn Cân và Victory Emote riêng!',
    toast: '⚡ Đã trang bị Thần Phẩm: Thiên Võng 2099 — Cyber Ngư Đế!'
  });

  registry.registerRuntimeStyle('daotu', 'cyberpunk', {
    style: {
      archetype: 'taichi_angler',
      tactical: true,
      cyberTrench: true,
      coat: true,
      coatColor: '#0b1120',
      coatD: '#050814',
      coatTrim: '#00f5ff',
      liningColor: '#d946ef',
      quantumGauntlets: true,
      wovenHat: true,
      cyberHat: true,
      stripedWraps: true,
      weapon: 'fishing_rod',
      cyberRod: true,
      weaponLen: 56,
      hair: '#0f172a',
      hairStyle: 'slicked',
      jawStyle: 'lean_angular',
      skin: '#e5b996',
      gi: '#090e1a',
      giD: '#04070e',
      giL: '#00f5ff',
      pants: '#0b1120',
      pantsD: '#050814',
      belt: '#facc15',
      beltD: '#a16207',
      beltTrim: '#00f5ff',
      cuffTrim: '#00f5ff',
      under: '#020617',
      shoes: 'cyber_boots',
      shoeColor: '#090e1a',
      eyeColor: '#00f5ff',
      glowingEyes: '#00f5ff',
      aura: '#00f5ff',
      glow: true
    },
    trailProfile: {
      primary: '#00f5ff',
      secondary: '#d946ef',
      core: '#fef08a',
      width: 15,
      dual: true,
      dodgeGhost: 'rgba(0, 245, 255, 0.72)'
    },
    cinematic: {
      title: 'CYBER NGƯ ĐẾ • NGÔ ĐÀO TỬ',
      ult: 'THIÊN VÕNG 2099 — CƠ GIÁP CÁ VẠN CÂN',
      color: '#00f5ff',
      accent: '#d946ef',
      style: 'lightning',
      duration: 1.40
    }
  });

  // =========================================================================
  // TRANG PHỤC PHÀM PHẨM (BẬC THẤP): SƠN PHU KHAI HOANG (PHÓ ĐẶNG HOÀNG ANH)
  // =========================================================================
  registry.register('hoanganh', {
    id: 'sonphu',
    name: 'Sơn Phu Khai Hoang',
    shortName: 'Sơn Phu ⛏️',
    tier: SKIN_TIERS.pham.tier,
    tierKey: 'pham',
    badgeClass: SKIN_TIERS.pham.badgeClass,
    rarity: SKIN_TIERS.pham.rarity,
    themeClass: SKIN_TIERS.pham.themeClass,
    image: 'assets/images/characters/char_hoanganh_sonphu.png',
    styleKey: 'hoanganh_sonphu',
    shopSkin: true,
    shopKey: 'skin_hoanganh_sonphu',
    shopCurrency: 'gold',
    shopPrice: 1200,
    shopRibbon: '⛰️ PHÀM PHẨM • PHÓ ĐẶNG HOÀNG ANH',
    shopRoleSub: 'TRANG PHỤC BẬC THẤP • CHỈ ĐỔI NGOẠI HÌNH',
    quote: '“Áo nâu vai sờn mở lối đại ngàn — cuốc sắt khai hoang dựng nền gia tộc!”',
    bio: 'Trang phục Phàm Phẩm (Bậc Thấp) dành cho Phó Đặng Hoàng Anh: áo tiều phu nâu đất viền vàng nghệ buộc đai vải đỏ sẫm, quần chàm nâu, xà cạp quấn chân vải thô và nón tre đan sau lưng. Thuần thay đổi ngoại hình bên ngoài, giữ nguyên 100% chiêu thức và hiệu ứng gốc.',
    fx: ['⛰️ Phàm Phẩm (Bậc Thấp)', '🪵 Áo Nâu Khai Hoang', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Phàm Phẩm bậc thấp (1.200 Vàng tại Shop): đổi ngoại hình Sơn Phu Khai Hoang áo nâu đất — giữ nguyên 100% chiêu thức & hiệu ứng gốc.',
    toast: '⛏️ Đã trang bị: Sơn Phu Khai Hoang — Phó Đặng Hoàng Anh!'
  });

  registry.registerRuntimeStyle('hoanganh', 'sonphu', {
    style: {
      scale: 1.32,
      archetype: 'mountain_guardian',
      baggyPants: true,
      skin: '#c99468',
      hair: '#1f1812',
      hairStyle: 'hoanganh_buzz',
      jawStyle: 'rugged_square',
      stubbleJaw: true,
      gi: '#9a5226',
      giD: '#5c2d12',
      giL: '#ca8a04',
      pants: '#292524',
      pantsD: '#1c1917',
      belt: '#991b1b',
      beltD: '#450a0a',
      beltTrim: '#d97706',
      wovenHat: true,
      mountainWraps: true,
      sleeveless: true,
      weapon: 'hoe',
      scar: true,
      aura: '#f59e0b',
      under: '#78350f',
      wrapColor: '#d6d3d1',
      shoes: 'shin_wraps',
      shoeColor: '#78350f',
      eyeColor: '#d97706'
    }
  });

  // =========================================================================
  // CÁC TRANG PHỤC PHÀM PHẨM (BẬC THẤP) BỔ SUNG — CHỈ ĐỔI NGOẠI HÌNH
  // =========================================================================
  registry.register('dinhan', {
    id: 'bachhac',
    name: 'Cận Vệ Bạch Hạc',
    shortName: 'Bạch Hạc 🛡️',
    tier: SKIN_TIERS.pham.tier,
    tierKey: 'pham',
    badgeClass: SKIN_TIERS.pham.badgeClass,
    rarity: SKIN_TIERS.pham.rarity,
    themeClass: SKIN_TIERS.pham.themeClass,
    image: 'assets/images/characters/char_dinhan_bachhac.png',
    styleKey: 'dinhan_bachhac',
    shopSkin: true,
    shopKey: 'skin_dinhan_bachhac',
    shopCurrency: 'gold',
    shopPrice: 1200,
    shopRibbon: '🛡️ PHÀM PHẨM • TRIỆU ĐÌNH AN',
    shopRoleSub: 'TRANG PHỤC BẬC THẤP • CHỈ ĐỔI NGOẠI HÌNH',
    quote: '“Giáp sắt sơn bạc thuở mới tòng quân — chưa rực lửa phụng hoàng nhưng lòng chẳng đổi!”',
    bio: 'Trang phục Phàm Phẩm (Bậc Thấp) dành cho Triệu Đình An: chiến giáp vảy sắt xám bạc giản dị của đội cận vệ Triệu gia thời trẻ, áo chàm xám, khiên thép khắc cánh hạc và chùy sắt nguyên bản. Thuần thay đổi ngoại hình bên ngoài, giữ nguyên 100% chiêu thức gốc.',
    fx: ['🛡️ Phàm Phẩm (Bậc Thấp)', '⚪ Giáp Sắt Bạch Hạc', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Phàm Phẩm bậc thấp (1.200 Vàng tại Shop): đổi ngoại hình Cận Vệ Bạch Hạc giáp bạc — giữ nguyên 100% chiêu thức gốc.',
    toast: '🛡️ Đã trang bị: Cận Vệ Bạch Hạc — Triệu Đình An!'
  });

  registry.registerRuntimeStyle('dinhan', 'bachhac', {
    style: {
      scale: 1.34,
      archetype: 'phoenix_general',
      skin: '#d4a179',
      hair: '#1c1917',
      hairStyle: 'buzz',
      jawStyle: 'rugged_square',
      stubbleJaw: true,
      gi: '#cbd5e1',
      giD: '#64748b',
      giL: '#f8fafc',
      pants: '#475569',
      pantsD: '#1e293b',
      belt: '#334155',
      shield: true,
      weapon: 'mace',
      weaponLen: 48,
      armor: true,
      cape: false,
      helmet: 'silver_guard',
      armorTheme: 'silver_guard',
      metal: '#94a3b8',
      aura: '#94a3b8',
      under: '#334155',
      shoes: 'general_greaves',
      eyeColor: '#94a3b8'
    }
  });

  registry.register('dinhan', {
    id: 'loigiap',
    name: 'Tử Lôi Hắc Lân — Lôi Giáp Hộ Vệ',
    shortName: 'Tử Lôi ⚡',
    tier: SKIN_TIERS.dia.tier,
    tierKey: 'dia',
    badgeClass: SKIN_TIERS.dia.badgeClass,
    rarity: SKIN_TIERS.dia.rarity,
    themeClass: SKIN_TIERS.dia.themeClass,
    image: 'assets/images/characters/char_dinhan_loigiap.jpg',
    styleKey: 'dinhan_loigiap',
    shopSkin: false,
    raidSkin: true,
    raidId: 'tu_cam_thanh',
    raidMatId: 'crimson_core',
    raidMatIcon: '💠',
    raidCost: 10,
    shopKey: 'skin_dinhan_loigiap',
    shopRibbon: '⚡ ĐỊA PHẨM (TÍM) • ĐỔI TẠI RAID IV',
    shopRoleSub: 'TRANG PHỤC ĐỊA PHẨM • ĐỘC QUYỀN ĐỘT KÍCH RAID IV',
    quote: '“Thiết giáp đen nhuốm tử lôi — một bước cản vạn quân nơi Tử Cấm Thành!”',
    bio: 'Trang phục Địa Phẩm (Tím) độc quyền đổi tại Raid IV (10 💠 Mảnh Xích Huyết — không bán trong Shop): Triệu Đình An khoác chiến giáp Hắc Lân tím điện cùng khiên Lục Giáp Lôi Ấn và đại chùy dẫn sét, giữ nguyên 100% chỉ số chuẩn thi đấu PvP.',
    fx: ['⚡ Địa Phẩm (Tím)', '💠 Đổi tại Raid IV (10 Mảnh Xích Huyết)', '🛡️ Giáp Hắc Lân & Sấm Tím', '✔ Không Bán Trong Shop (Cân Bằng PvP)'],
    sub: 'Trang phục Địa Phẩm (Đổi 10 💠 Mảnh Xích Huyết ở Raid IV Tử Cấm Thành): ngoại hình Tử Lôi Hắc Lân & hiệu ứng sấm tím đặc trưng — giữ nguyên 100% sát thương gốc.',
    toast: '⚡ Đã trang bị: Tử Lôi Hắc Lân — Triệu Đình An!'
  });

  registry.registerRuntimeStyle('dinhan', 'loigiap', {
    style: {
      scale: 1.34,
      archetype: 'phoenix_general',
      skin: '#d4a179',
      hair: '#0f172a',
      hairStyle: 'buzz',
      jawStyle: 'rugged_square',
      stubbleJaw: true,
      gi: '#1e1b4b',
      giD: '#09071a',
      giL: '#4c1d95',
      pants: '#0f0c29',
      pantsD: '#050411',
      belt: '#7e22ce',
      shield: true,
      weapon: 'mace',
      weaponLen: 50,
      armor: true,
      cape: true,
      helmet: 'violet_thunder',
      armorTheme: 'violet_thunder',
      metal: '#c084fc',
      aura: '#a855f7',
      under: '#312e81',
      shoes: 'general_greaves',
      eyeColor: '#c084fc'
    },
    trailProfile: {
      primary: '#a855f7',
      secondary: '#38bdf8',
      core: '#f5d0fe',
      width: 12,
      dual: true,
      dodgeGhost: 'rgba(168, 85, 247, 0.55)'
    },
    cinematic: {
      title: 'TRIỆU ĐÌNH AN — TỬ LÔI HẮC LÂN',
      ult: 'TỬ LÔI PHÁ TRẬN — HẮC LÂN XUNG KÍCH',
      color: '#a855f7',
      accent: '#38bdf8',
      style: 'lightning',
      duration: 1.35
    }
  });

  registry.register('dunghai', {
    id: 'truongbach',
    name: 'Lữ Khách Trường Bạch',
    shortName: 'Trường Bạch 🐺',
    tier: SKIN_TIERS.pham.tier,
    tierKey: 'pham',
    badgeClass: SKIN_TIERS.pham.badgeClass,
    rarity: SKIN_TIERS.pham.rarity,
    themeClass: SKIN_TIERS.pham.themeClass,
    image: 'assets/images/characters/char_dunghai_truongbach.png',
    styleKey: 'dunghai_truongbach',
    shopSkin: true,
    shopKey: 'skin_dunghai_truongbach',
    shopCurrency: 'gold',
    shopPrice: 1400,
    shopRibbon: '🐺 PHÀM PHẨM • PHÓ DUNG HẢI',
    shopRoleSub: 'TRANG PHỤC BẬC THẤP • CHỈ ĐỔI NGOẠI HÌNH',
    quote: '“Bảy năm tuyết trắng Hắc Long Giang — chỉ còn áo da sờn vai và cặp đoản đao lạnh ngắt.”',
    bio: 'Trang phục Phàm Phẩm (Bậc Thấp) dành cho Phó Dung Hải: áo khoác da nâu viền lông xám vùng Trường Bạch, khăn choàng vải thô màu tro và cặp đoản đao thép xám. Thuần thay đổi ngoại hình bên ngoài, giữ nguyên 100% chiêu thức gốc.',
    fx: ['🐺 Phàm Phẩm (Bậc Thấp)', '🧥 Áo Da Viền Lông', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Phàm Phẩm bậc thấp (1.400 Vàng tại Shop): đổi ngoại hình Lữ Khách Trường Bạch — giữ nguyên 100% chiêu thức gốc.',
    toast: '🐺 Đã trang bị: Lữ Khách Trường Bạch — Phó Dung Hải!'
  });

  registry.registerRuntimeStyle('dunghai', 'truongbach', {
    style: {
      scale: 1.23,
      archetype: 'shinobi_assassin',
      baggyPants: true,
      skin: '#e0b28a',
      hair: '#121318',
      hairStyle: 'dunghai_spiky',
      jawStyle: 'lean_angular',
      gi: '#5c3a21',
      giD: '#3b2413',
      giL: '#854d0e',
      pants: '#292524',
      pantsD: '#1c1917',
      belt: '#57534e',
      crimsonScarf: true,
      scarfColor: '#4b5563',
      shinobiArmor: true,
      weapon: 'twin_daggers',
      aura: '#94a3b8',
      under: '#27272a',
      shoes: 'tabi_guards',
      eyeColor: '#94a3b8'
    }
  });

  registry.register('giangmanh', {
    id: 'macy',
    name: 'Mặc Y Đoạn Nghĩa',
    shortName: 'Mặc Y 🖤',
    tier: SKIN_TIERS.pham.tier,
    tierKey: 'pham',
    badgeClass: SKIN_TIERS.pham.badgeClass,
    rarity: SKIN_TIERS.pham.rarity,
    themeClass: SKIN_TIERS.pham.themeClass,
    image: 'assets/images/characters/char_giangmanh_macy.png',
    styleKey: 'giangmanh_macy',
    shopSkin: true,
    shopKey: 'skin_giangmanh_macy',
    shopCurrency: 'gold',
    shopPrice: 1500,
    shopRibbon: '🖤 PHÀM PHẨM • NGÔ GIANG MẠNH',
    shopRoleSub: 'TRANG PHỤC BẬC THẤP • CHỈ ĐỔI NGOẠI HÌNH',
    quote: '“Chưa vướng phong sương Đoạn Nghĩa Đài — trường bào mực đen giữ trọn phong thái Tô Châu.”',
    bio: 'Trang phục Phàm Phẩm (Bậc Thấp) dành cho Ngô Giang Mạnh: trường bào cổ đứng màu đen tro viền xám giản dị và thanh đao thép rèn mộc mạc. Thuần thay đổi ngoại hình bên ngoài, giữ nguyên 100% chiêu thức gốc.',
    fx: ['🖤 Phàm Phẩm (Bậc Thấp)', '👘 Trường Bào Mặc Y', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Phàm Phẩm bậc thấp (1.500 Vàng tại Shop): đổi ngoại hình Mặc Y Đoạn Nghĩa — giữ nguyên 100% chiêu thức gốc.',
    toast: '🖤 Đã trang bị: Mặc Y Đoạn Nghĩa — Ngô Giang Mạnh!'
  });

  registry.registerRuntimeStyle('giangmanh', 'macy', {
    style: {
      scale: 1.29,
      archetype: 'patriarch_sword_robe',
      skin: '#e2b690',
      hair: '#e2e8f0',
      hairStyle: 'giangmanh_topknot',
      jawStyle: 'elder_dignified',
      gi: '#1f2937',
      giD: '#111827',
      giL: '#6b7280',
      pants: '#111827',
      pantsD: '#090d16',
      belt: '#4b5563',
      beard: true,
      robe: true,
      wideSleeves: true,
      highCollar: true,
      frostBlade: false,
      weapon: 'machete',
      weaponLen: 44,
      aura: '#94a3b8',
      under: '#0f172a',
      shoes: 'patriarch_boots',
      eyeColor: '#cbd5e1'
    }
  });

  registry.register('danhthuan', {
    id: 'thudam',
    name: 'Thủ Đầm Tây Hồ',
    shortName: 'Thủ Đầm 🧥',
    tier: SKIN_TIERS.pham.tier,
    tierKey: 'pham',
    badgeClass: SKIN_TIERS.pham.badgeClass,
    rarity: SKIN_TIERS.pham.rarity,
    themeClass: SKIN_TIERS.pham.themeClass,
    image: 'assets/images/characters/char_danhthuan_thudam.png',
    styleKey: 'danhthuan_thudam',
    shopSkin: false,
    raidSkin: true,
    raidId: 'thuy_cac',
    raidMatId: 'koi_jade',
    raidMatIcon: '🎏',
    raidCost: 6,
    shopKey: 'skin_danhthuan_thudam',
    fx: ['🧥 Phàm Phẩm (Bậc Thấp)', '🎏 Đổi tại Raid I (6 Lệnh Bài Cá Koi)', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Phàm Phẩm (Đổi 6 🎏 Lệnh Bài Cá Koi ở Raid I): áo gió rêu thủy trại, sơ mi trắng cổ mở và ô cán gỗ thường ngày — giữ nguyên 100% chiêu thức gốc.',
    toast: '🧥 Đã trang bị: Thủ Đầm Tây Hồ — Đình Danh Thuần!'
  });

  registry.registerRuntimeStyle('danhthuan', 'thudam', {
    style: {
      scale: 1.25,
      archetype: 'gentleman_umbrella',
      skin: '#efd1ba',
      hair: '#cbd5e1',
      hairStyle: 'slicked',
      jawStyle: 'lean_angular',
      gi: '#4d5d44',
      giD: '#323d2b',
      giL: '#788b6b',
      pants: '#334155',
      pantsD: '#1e293b',
      belt: '#451a03',
      beltD: '#271004',
      aura: '#84cc16',
      under: '#f1f5f9',
      suit: true,
      tieColor: null,
      pocketSquare: null,
      glasses: true,
      gloves: null,
      weapon: 'steel_umbrella',
      weaponLen: 44,
      shoes: 'dress',
      eyeColor: '#10b981'
    }
  });

  registry.register('vinhtam', {
    id: 'noel_santa',
    name: 'Ông Già Noel Đại Gia',
    shortName: 'Noel Đại Gia 🎅',
    tier: '🔥 CHÍ TÔN PHẨM • GIÁNG SINH',
    tierKey: 'chiton',
    badgeClass: SKIN_TIERS.chiton.badgeClass,
    rarity: SKIN_TIERS.chiton.rarity,
    themeClass: SKIN_TIERS.chiton.themeClass,
    image: 'assets/images/characters/char_vinhtam_noel.jpg',
    styleKey: 'vinhtam_noel_santa',
    shopSkin: false,
    eventOnly: true,
    xmasWheelSkin: true,
    shopKey: 'skin_vinhtam_noel_santa',
    fx: [
      '🎅 Chí Tôn Giáng Sinh (Đỏ)',
      '🎁 J/W+J: Ném Quà & Kẹo Noel',
      '❄️ K: Bão Tuyết Chuông Vàng',
      '🦌 I: Xe Tuần Lộc & Chú Lùn Phát Quà',
      '🎄 Màn Chiến Thắng Giáng Sinh'
    ],
    sub: 'Trang phục Chí Tôn Giáng Sinh (Vòng Quay 12 Ô đến 31/12): đại gia khoác bào nhung đỏ viền tuyết trắng, ném hộp quà Noel, bão tuyết chuông vàng & triệu hồi Xe Tuần Lộc + Biệt Đội Chú Lùn!',
    toast: '🎅 Đã trang bị: Ông Già Noel Đại Gia — Triệu Vinh Tâm!'
  });

  registry.registerRuntimeStyle('vinhtam', 'noel_santa', {
    style: {
      scale: 1.44,
      archetype: 'vinhtam',
      rig: { shW: 16, waW: 18, hipW: 15, chestOut: 17, limbBulk: 1.2 },
      skin: '#f0cbb0',
      hair: '#f8fafc',
      hairStyle: 'white',
      gi: '#b91c1c',
      giD: '#7f1d1d',
      giL: '#ef4444',
      pants: '#7f1d1d',
      pantsD: '#450a0a',
      belt: '#fbbf24',
      beltD: '#b45309',
      dragon: false,
      beard: true,
      robe: true,
      aura: '#ef4444',
      under: '#f8fafc',
      cuffTrim: '#f8fafc',
      shoes: 'dress',
      eyeColor: '#fbbf24',
      santaNoelSkin: true
    },
    cinematic: {
      title: 'TRIỆU VINH TÂM • GIÁNG SINH',
      ult: 'XE TUẦN LỘC & CHÚ LÙN PHÁT QUÀ',
      color: '#ef4444',
      accent: '#fbbf24',
      style: 'lightning',
      duration: 1.15
    }
  });

  registry.register('nghi', {
    id: 'noel_winter',
    name: 'Tuần Lộc Đêm Đông',
    shortName: 'Tuần Lộc 🦌',
    tier: SKIN_TIERS.linh.tier,
    tierKey: 'linh',
    badgeClass: SKIN_TIERS.linh.badgeClass,
    rarity: SKIN_TIERS.linh.rarity,
    themeClass: SKIN_TIERS.linh.themeClass,
    image: 'assets/images/characters/char_nghi_noel.jpg',
    styleKey: 'nghi_noel_winter',
    shopSkin: false,
    eventOnly: true,
    xmasGiftSkin: true,
    shopKey: 'skin_nghi_noel_winter',
    fx: ['🦌 Linh Phẩm (Quà 24–25/12)', '🔔 Sừng Tuần Lộc & Chuông Vàng', '✔ Chỉ Đổi Ngoại Hình'],
    sub: 'Trang phục Quà Tặng Giáng Sinh (Nhận miễn phí duy nhất ngày 24 & 25/12): Võ phục Tuần Lộc nâu ấm viền lông kem, sừng tuần lộc & chuông vàng — giữ nguyên 100% chiêu thức gốc.',
    toast: '🦌 Đã trang bị: Tuần Lộc Đêm Đông — Ngô Nhất Nghị!'
  });

  registry.registerRuntimeStyle('nghi', 'noel_winter', {
    style: {
      scale: 1.24,
      archetype: 'vovinam_master',
      skin: '#efc8a8',
      hair: '#0f172a',
      hairStyle: 'spiky',
      jawStyle: 'sharp_youth',
      gi: '#78350f',
      giD: '#451a03',
      giL: '#b45309',
      pants: '#57260b',
      pantsD: '#3b1506',
      belt: '#dc2626',
      beltD: '#991b1b',
      beltTrim: '#fbbf24',
      cuffTrim: '#fef3c7',
      legStripe: '#fde68a',
      bareVChest: false,
      patch: true,
      nameTag: true,
      aura: '#fbbf24',
      under: '#fef3c7',
      shoes: 'barefoot',
      eyeColor: '#38bdf8',
      reindeerAntlers: true,
      noelWinterSkin: true
    }
  });

  registry.applyToCharacterRegistry();

  root.SKIN_TIERS = SKIN_TIERS;
  root.SkinRegistry = registry;
})(typeof window !== 'undefined' ? window : globalThis);
