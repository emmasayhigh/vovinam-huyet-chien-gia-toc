/**
 * NHÂN VẬT RAID ĐỘC QUYỀN: NGÔ ĐÀO TỬ (THÁI CỰC ĐIẾU PHÁP)
 * js/entities/characters/daotu.js
 *
 * Nguồn: Biên Niên Sử Gia Tộc Họ Phó: Huyết Chiến Đại Lục (Hồi 3 & Đoạn Nghĩa Đài)
 * Vai trò: Họ hàng xa họ Ngô, bạn thân Phó Dung Hải — Thợ câu cá sáng tạo Thái Cực Điếu Pháp khuất phục con cá vạn cân.
 * Trạng thái: ĐỘC QUYỀN CHẾ ĐỘ RAID — Chưa thể sở hữu bằng cách thông thường (có thể thử tự do ở Võ Đường).
 */

(function () {
  function isPvpOnlineMatch() {
    return !!(window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp');
  }

  function isCyberpunkSkin(entity) {
    return !!(entity && (
      entity.equippedSkin === 'cyberpunk' ||
      entity.cyberpunkDaoTuSkin === true ||
      (window.CharacterRegistry && typeof window.CharacterRegistry.getEquippedSkin === 'function' && window.CharacterRegistry.getEquippedSkin(entity) === 'cyberpunk')
    ));
  }

  function addDaoTuStack(player, amount = 1) {
    if (!player) return 0;
    const prev = player._daoTuStacks || 0;
    player._daoTuStacks = Math.min(3, prev + amount);
    return player._daoTuStacks;
  }

  function collectTargets(player, passedEnemies = null) {
    const out = [];
    const pushIf = (t) => {
      if (!t || t === player || t.isDead || (t.hp !== undefined && t.hp <= 0)) return;
      if (!out.includes(t)) out.push(t);
    };
    const list = Array.isArray(passedEnemies)
      ? passedEnemies
      : ((window.game && Array.isArray(window.game.enemies)) ? window.game.enemies : []);
    for (const e of list) pushIf(e);
    if (isPvpOnlineMatch() && window.onlineManager && window.onlineManager.remotePlayer) {
      pushIf(window.onlineManager.remotePlayer);
    }
    return out;
  }

  window.CharacterRegistry.register({
    id: 'daotu',
    uiSlotOrder: 11,

    // =========================================================================
    // 1. NGOẠI HÌNH & TRANG PHỤC (THỢ CÂU CÁ HỒ TÂY — NÓN LÁ & CẦN CÂU THÁI CỰC)
    // =========================================================================
    appearance: {
      styleKey: 'boss_daotu',
      style: {
        scale: 1.24,
        archetype: 'taichi_angler',
        rig: {
          shW: 11.4, waW: 8.2, hipW: 9.6, chestOut: 11.8,
          thighLen: 26, calfLen: 27, armUpper: 19, armFore: 18,
          spineH: 33.5, neckLen: 14.0, nShX: -4.6, nShY: -2.0, fShX: 4.6, fShY: -1.8,
          hipHalf: 3.8, footPad: 4, headScale: 0.80, limbBulk: 0.95, armBulk: 0.94
        },
        skin: '#e5b996',
        hair: '#0f172a',
        hairStyle: 'slicked',
        jawStyle: 'lean_angular',
        gi: '#0f766e',
        giD: '#115e59',
        giL: '#2dd4bf',
        pants: '#1e293b',
        pantsD: '#0f172a',
        belt: '#fde047',
        beltD: '#0f172a',
        aura: '#14b8a6',
        under: '#111827',
        wovenHat: true,
        stripedWraps: true,
        weapon: 'fishing_rod',
        weaponLen: 54,
        shoes: 'kungfu',
        eyeColor: '#2dd4bf'
      }
    },

    // =========================================================================
    // 2. HỒ SƠ CỐT TRUYỆN (ROSTER DOSSIER — ĐỘC QUYỀN RAID)
    // =========================================================================
    dossier: {
      id: 'daotu',
      name: 'Ngô Đào Tử',
      title: 'CAO THỦ THÁI CỰC ĐIẾU PHÁP — KHUẤT PHỤC CÁ VẠN CÂN',
      faction: 'ngogia',
      styleType: 'boss_daotu',
      portrait: 'boss_daotu',
      playable: true,
      raidExclusive: true,
      role: 'Họ hàng xa nhánh thất lạc của Ngô Giang Mạnh, thợ câu cá quái kiệt vùng hồ và bạn thân thời lưu đày của Phó Dung Hải.',
      motive: 'Từ thuở nhỏ cùng Thiên Khánh bắt nạt Phó Mộc Đăng; ôm lòng đố kị cũ và tình nghĩa với Dung Hải nên hợp mưu dựng bẫy Tây Hồ nhằm kéo sập đế chế họ Phó.',
      fightingStyle: 'Thái Cực Điếu Pháp: mượn lực nước, nhịp thở và độ dẻo của Cần Câu Trúc Đen để kéo giật con mồi vào tầm sát, tích tầng Khí Thế rồi giật bật thủy quái vạn cân.',
      strengths: 'Bậc thầy kéo giật & điều tiết khoảng cách: [W+U] Quăng Mồi Vạn Cân kéo địch về sát chân, đánh trúng kẻ bị Làm Chậm hồi máu + Nộ + giảm hồi chiêu.',
      weaknesses: 'Ít giáp cứng thuần túy; cần liên tục né/đỡ tích Khí Thế Thái Cực và tận dụng dây câu khống chế để làm chủ nhịp độ.',
      skills: [
        { name: 'Thái Cực Âm Dương Ngư (Bị Động)', desc: 'Mỗi đòn đánh thứ 2, Né [L], Đỡ Hoàn Hảo, [S+J] hoặc [W+U] tích Khí Thế Thái Cực (tối đa 3 tầng). Đủ 3 tầng bộc phá ÂM DƯƠNG THỦY LÔI diện rộng (+42 sát thương chuẩn, -26 Poise Boss, Làm Chậm 45%).' },
        { name: 'Quăng Mồi Vạn Cân [W+U]', desc: 'Quăng xích câu 380px kéo giật tối đa 3 kẻ địch về sát mặt (Boss mất 32 Poise & mở 1.6s sơ hở), gây 76 DMG, Choáng 0.7s, Làm Chậm 45% & +2 tầng Khí Thế (CD 2.8s).' },
        { name: 'Toàn Bộ Bộ Chiêu Thái Cực Điếu Pháp', desc: '[J/J→J] Quất Roi Nước tầm xa kéo địch; [K/K→K] Xoáy Nước Bát Quái hất tung; [W+J] Nhấc Cần Phá Lãng dựng Thủy Trụ; [S+J] Thu Dây Tỏa Mạch choáng + tích Khí; [S+K] Hoành Tảo Ngư Trường; [Shift+J] Phi Tiêu Móc Thép giảm 1s CD [W+U]; [Space+J/K] Thiên Câu & Đạp Lãng.' },
        { name: 'Khí Huyệt Hồi Tức (Bị Động)', desc: 'Đánh trúng kẻ bị Làm Chậm rút 0.9s CD [W+U], hồi +18 HP & +10 Nộ (ICD 0.6s).' },
        { name: 'Lưới Nước Âm Dương (<50% HP)', desc: 'Khi sinh lực dưới 50%, bật Khiên Nước Bất Hoại 3.2s, tích đầy 3 tầng Khí Thế, đẩy lùi & Làm Chậm toàn bộ kẻ địch trong 240px (CD 11s).' },
        { name: 'Thái Cực Điếu Pháp: Đại Hải Cá Vạn Cân [I]', desc: 'Mở Đại Trận Bát Quái hút gom toàn sân qua 4 nhịp xoáy nước rồi giật bật Thủy Quái Cá Vạn Cân nghiền nát mặt hồ, phá sạch Poise & hồi 12% HP.' }
      ],
      ultimate: { name: 'THÁI CỰC ĐIẾU PHÁP — KHUẤT PHỤC CÁ VẠN CÂN', desc: 'Quăng cần vẽ vòng Thái Cực Thủy giữa chiến trường, kéo siết toàn bộ mục tiêu và triệu gọi thủy quái Cá Vạn Cân lao vọt lên kết liễu.' },
      stats: { power: 4, speed: 5, defense: 3, technique: 5, range: 5 },
      relations: [
        { who: 'Phó Dung Hải', rel: 'Bạn thân sinh tử từ những năm Dung Hải lưu đày Hắc Long Giang — cùng lập bẫy Tây Hồ' },
        { who: 'Châu Ngọc Thiên Khánh', rel: 'Bạn cũ thuở nhỏ cùng bắt nạt Phó Mộc Đăng và tiếp tay trong âm mưu Hàng Châu' },
        { who: 'Ngô Giang Mạnh', rel: 'Họ hàng xa cùng gốc họ Ngô — dù nhánh gia phả thất lạc nhưng cùng chung bản tính thâm sâu' },
        { who: 'Phó Mộc Đăng', rel: 'Kẻ mà Đào Tử đố kị từ nhỏ và từng suýt kéo sập tại bẫy Tây Hồ' }
      ],
      events: [
        'Hồi III: Cùng Châu Ngọc Thiên Khánh bắt nạt Phó Mộc Đăng thuở nhỏ; lớn lên ẩn tích thành thợ câu sáng tạo Thái Cực Điếu Pháp khuất phục cá vạn cân.',
        'Hồi VI–VIII: Hợp lực cùng Phó Dung Hải dựng bẫy Tây Hồ trước khi âm mưu bại lộ; bên mặt hồ tĩnh lặng vẫn nhấc cần câu đánh thức thủy quái dưới đáy.'
      ],
      unlock: { type: 'raid', text: 'Độc quyền phần thưởng Chế Độ RAID (Chưa thể sở hữu thông thường)' }
    },

    // =========================================================================
    // 3. THẺ CHỌN NHÂN VẬT (ĐỘC QUYỀN RAID — XEM TRƯỚC & VÕ ĐƯỜNG TỰ DO)
    // =========================================================================
    uiSlot: {
      id: 'daotu',
      slotName: 'NGÔ ĐÀO TỬ',
      fullName: 'NGÔ ĐÀO TỬ',
      title: 'THỢ CÂU HỒ TÂY — THÁI CỰC ĐIẾU PHÁP',
      tagline: 'Mượn Lực Thủy Triều — Quăng Mồi Kéo Giật — Khuất Phục Cá Vạn Cân',
      element: '🎣',
      color: '#14b8a6',
      image: 'assets/images/characters/char_daotu.png',
      vovinamImage: 'assets/images/characters/char_daotu_vovinam.png',
      raidExclusive: true,
      shopUnlock: false,
      bio: 'Họ hàng xa thất lạc của Ngô Giang Mạnh, rời bỏ chốn thị thành sống bằng nghề câu cá và sáng tạo Thái Cực Điếu Pháp đủ sức khuất phục con cá vạn cân dưới đáy hồ. Là bạn thân của Phó Dung Hải và đồng lõa với Thiên Khánh trong âm mưu Tây Hồ — kẻ nắm giữ sợi dây câu khuấy động làn nước tĩnh.',
      stats: { power: 95, speed: 95, defense: 86, technique: 99 },
      skills: [
        { key: 'J / K', icon: '🎣', name: 'Song Tiên & Bát Quái Xoáy Ngư', desc: 'Cần Trúc Đen quất roi nước tầm xa kéo nhẹ địch vào combo; chuỗi [K] mở xoáy nước hất tung & phá Poise.' },
        { key: 'W+J / S+J / S+K', icon: '🌊', name: 'Thủy Trụ • Tỏa Mạch • Hoành Tảo', desc: '[W+J] dựng cột thủy trụ hất tung; [S+J] sóng Âm Dương gây choáng + tích Khí; [S+K] quét sóng rộng 130px.' },
        { key: 'W+U', icon: '🪝', name: 'Quăng Mồi Vạn Cân (Đa Mục Tiêu)', desc: 'Quăng xích câu 380px kéo giật tối đa 3 địch về sát mặt (Boss -32 Poise & mở sơ hở), gây 76 DMG, Choáng & +2 Khí (CD 2.8s).' },
        { key: 'I', icon: '🐋', name: 'Đại Hải Cá Vạn Cân', desc: 'Mở Đại Trận Bát Quái gom địch 4 nhịp xoáy nước rồi giật bật Cá Vạn Cân nghiền nát mặt hồ, phá sạch Poise & hồi 12% HP.' }
      ],
      passives: [
        { icon: '☯️', name: 'Thái Cực Âm Dương Ngư', type: 'BỊ ĐỘNG', desc: 'Mỗi đòn thứ 2, Né [L], Đỡ, [S+J] hoặc [W+U] tích Khí Thế (tối đa 3 tầng); đủ 3 tầng kích nổ ÂM DƯƠNG THỦY LÔI diện rộng (+42 sát thương chuẩn, -26 Poise & Làm Chậm 45%).' },
        { icon: '🪝', name: 'Quăng Mồi Vạn Cân', type: 'CHỦ ĐỘNG [W+U]', desc: 'Kéo giật tối đa 3 địch trong 380px về sát chân (Boss -32 Poise & 1.6s sơ hở), Làm Chậm 45% & +2 Khí (CD 2.8s).' },
        { icon: '💧', name: 'Khí Huyệt Hồi Tức', type: 'BỊ ĐỘNG', desc: 'Đánh trúng kẻ bị Làm Chậm rút 0.9s CD [W+U], hồi +18 HP và +10 Năng Lượng (ICD 0.6s).' },
        { icon: '🌊', name: 'Lưới Nước Âm Dương', type: 'BỊ ĐỘNG', desc: 'Khi HP dưới 50%, bật Khiên Nước 3.2s, tích đầy 3 tầng Khí Thế, đẩy lùi & Làm Chậm toàn bộ địch trong 240px (CD 11s).' }
      ],
      mechanic: 'Độc quyền chế độ RAID (Chưa thể sở hữu thông thường — Có thể thử tự do ở Võ Đường).',
      quote: '“Cá lớn chưa bao giờ chịu nằm yên dưới đáy. Mượn một phần lực nước, giật gọn cả vạn cân!”'
    },

    // =========================================================================
    // 4. CHỈ SỐ CHIẾN ĐẤU & SÁT THƯƠNG
    // =========================================================================
    combat: {
      hp: 1180,
      speed: 244,
      runSpeed: 388,
      jumpForce: 530,
      damage: 1.10,
      reach: 1.14,
      knockback: 1.05,
      energyGain: 1.10,
      finisher: 'counter',
      ultimateState: 'ultimate_bagua_fish',
      ultimateType: 'bagua_fish',
      comboMax: 4,
      counterBonus: 2.0,
      mechanic: 'Thái Cực Âm Dương Ngư (3 tầng nổ Thủy Lôi) + Quăng Mồi Đa Mục Tiêu [W+U] + Khí Huyệt Hồi Tức'
    },

    moveOverrides: {
      punch_straight: { damage: 36, width: 108, knockback: 110, energyGain: 11 },
      punch_hook: { damage: 48, width: 124, knockback: 165, energyGain: 13 },
      kick_push: { damage: 46, width: 112, knockback: 260, isKick: true, counterType: 'leg', energyGain: 13 },
      kick_roundhouse: { damage: 72, width: 126, knockback: 380, knockdown: true, isKick: true, counterType: 'leg', energyGain: 18 },
      uppercut: { damage: 68, width: 110, knockback: 245, knockdown: false, energyGain: 16 },
      elbow_strike: { damage: 58, width: 112, knockback: 165, energyGain: 15 },
      kick_sweep: { damage: 62, width: 132, knockback: 300, knockdown: true, isKick: true, counterType: 'leg', energyGain: 16 },
      hook_run: { damage: 64, width: 120, knockback: 220, energyGain: 15 },
      air_punch: { damage: 46, width: 110, knockback: 170, energyGain: 13 },
      flying_kick: { damage: 64, width: 122, knockback: 320, knockdown: true, isKick: true, counterType: 'leg', energyGain: 16 }
    },

    // =========================================================================
    // 4b. HOẠT ẢNH THÁI CỰC ĐIẾU PHÁP (NGÔ ĐÀO TỬ — CẦN CÂU + VÒNG BÁT QUÁI)
    // =========================================================================
    animation: {
      signatureStates: ['ultimate_bagua_fish'],
      trailProfile: {
        primary: '#14b8a6',
        secondary: '#fde047',
        core: '#ccfbf1',
        width: 11,
        dual: false,
        dodgeGhost: 'rgba(20, 184, 166, 0.55)'
      },
      skillCatalog: [
        { id: 'punch_straight', input: 'J', name: 'Khởi Cần Điểm Thủy', dur: 0.34, category: 'combo' },
        { id: 'punch_hook', input: 'J → J', name: 'Quất Dây Thái Cực', dur: 0.42, category: 'combo' },
        { id: 'kick_push', input: 'K', name: 'Hồ Ba Đạp Thân', dur: 0.50, category: 'combo' },
        { id: 'kick_roundhouse', input: 'K → K', name: 'Xoáy Cần Quét Sóng', dur: 0.58, category: 'combo' },
        { id: 'uppercut', input: 'W + J', name: 'Nhấc Cần Vượt Sóng', dur: 0.50, category: 'special' },
        { id: 'elbow_strike', input: 'S + J', name: 'Rút Dây Thu Thế', dur: 0.46, category: 'special' },
        { id: 'kick_sweep', input: 'S + K', name: 'Quét Dòng Nước Xoáy', dur: 0.64, category: 'special' },
        { id: 'hook_run', input: 'Shift + J', name: 'Phóng Dây Bắt Cá', dur: 0.48, category: 'special' },
        { id: 'air_punch', input: 'Space + J', name: 'Lao Móc Không Trung', dur: 0.38, category: 'aerial' },
        { id: 'flying_kick', input: 'Space + K', name: 'Đạp Sóng Phi Thân', dur: 0.54, category: 'aerial' },
        { id: 'dodge', input: 'L', name: 'Thủy Bộ Mượn Lực', dur: 0.28, category: 'defense' },
        { id: 'counter_hand_strike', input: 'U + J', name: 'Xả Cần Thuận Thế', dur: 0.44, category: 'counter' },
        { id: 'counter_leg_strike', input: 'U + K', name: 'Đạp Sóng Thu Dây', dur: 0.48, category: 'counter' },
        { id: 'boss_riposte', input: 'Finisher', name: 'Đoạt Mệnh Móc Thép', dur: 0.55, category: 'finisher' },
        { id: 'ultimate_bagua_fish', input: 'I', name: 'Bát Quái Điếu Pháp — Cá Vạn Cân', dur: 1.40, category: 'ultimate' }
      ],
      poses: {
        idle(P, { t }) {
          const b = Math.sin(t * 2.6);
          // Dáng thợ câu hạ trọng tâm nhẹ: hai tay giữ cần trúc vươn chéo về trước ngang tầm ngực rất sát & tự nhiên
          P.torso = 0.08 + 0.015 * b;
          P.head = 0.02 + 0.01 * b;
          P.hx = 0.5 * b;
          P.lift = 0.7 * b;
          P.nT = 0.44 + 0.018 * b; P.nS = -0.52 - 0.018 * b;
          P.fT = -0.38 - 0.018 * b; P.fS = 0.14 + 0.015 * b;
          P.nA = 0.52 + 0.025 * b; P.nE = 1.24;
          P.fA = 0.26; P.fE = 1.48;
          P.grip = -0.18 + 0.03 * b;
          return true;
        },
        punch_straight(P, { U, p }) {
          // Châm thẳng mũi cần câu về trước ngang mặt mục tiêu (cánh tay & cần thẳng hàng)
          const s = U.stage5(p, { a: 0.16, c: 0.34, i: 0.56, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.10 - 0.18 * s.windup, 0.28, ex);
          P.hx = -3 * s.windup + 6 * ex;
          P.nA = U.lerp(0.32 - 0.52 * s.windup, 1.46, ex);
          P.nE = U.lerp(1.22, 0.04, ex);
          P.fA = U.lerp(0.28, -0.45, ex); P.fE = 1.50;
          P.grip = U.lerp(-0.22, -0.34, ex);
          P.nT = 0.74 + 0.2 * ex; P.nS = -0.82; P.fT = -0.64; P.fS = 0.18;
          return true;
        },
        punch_hook(P, { U, p }) {
          // Quất cần câu vòng cung rộng từ sau ra trước quét dây thép
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.50 - s.recover * 0.68);
          P.torso = U.lerp(-0.16 * s.windup, 0.32, ex);
          P.nA = U.lerp(-0.68 * s.windup + 0.24, 1.62, ex);
          P.nE = U.lerp(0.88, 0.06, ex);
          P.fA = U.lerp(-0.2, 0.65, ex); P.fE = 1.38;
          P.grip = U.lerp(-0.55, 0.22, ex);
          P.nT = 0.78; P.nS = -0.86; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        uppercut(P, { U, p }) {
          // Dìm chuôi cần xuống thấp rồi giật vọt lên trời như nhấc cá vạn cân
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.32, -0.26, ex);
          P.lift = U.lerp(5 * s.windup, -7 * ex, ex);
          P.nA = U.lerp(0.18, 2.28, ex);
          P.nE = U.lerp(1.05, 0.10, ex);
          P.fA = U.lerp(0.12, 1.45, ex); P.fE = 0.95;
          P.grip = U.lerp(0.28, -0.45, ex);
          P.nT = 0.70; P.nS = -0.80; P.fT = -0.58; P.fS = 0.2;
          return true;
        },
        elbow_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.58, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.68);
          P.torso = U.lerp(0.10, 0.32, ex);
          P.nA = U.lerp(0.22 - 0.45 * s.windup, 1.32, ex);
          P.nE = U.lerp(1.05, -1.65, ex);
          P.fA = -0.25; P.fE = 1.55;
          P.grip = -0.25;
          P.nT = 0.78; P.nS = -0.86; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        dodge(P, { U, p }) {
          const w = U.beat(p, 0.04, 0.94, 0.35);
          P.torso = U.lerp(0.08, -0.28, w);
          P.lift = 4 * w;
          P.nA = U.lerp(0.38, -0.22, w); P.nE = 1.38;
          P.fA = 0.32; P.fE = 1.55;
          P.grip = -0.48;
          P.nT = 0.52; P.nS = -0.68; P.fT = -0.58; P.fS = 0.22;
          return true;
        },
        counter_hand_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.58, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.70);
          P.torso = U.lerp(-0.16 * s.windup, 0.28, ex);
          P.nA = U.lerp(0.45 - 0.65 * s.windup, 1.48, ex);
          P.nE = U.lerp(1.15, 0.04, ex);
          P.fA = -0.35; P.fE = 1.55;
          P.grip = -0.28 * ex;
          P.nT = 0.76; P.nS = -0.86; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        counter_leg_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.18, c: 0.40, i: 0.60, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.42 - s.recover * 0.68);
          P.torso = U.lerp(0.18, -0.34, ex);
          P.nT = U.lerp(0.55, 1.84, ex); P.nS = U.lerp(-0.9, -0.04, ex);
          P.fT = -0.52; P.fS = 0.18;
          P.nA = 0.28; P.nE = 1.52; P.fA = -0.38; P.fE = 1.6;
          return true;
        },
        boss_riposte(P, { U, p }) {
          const s = U.stage5(p, { a: 0.20, c: 0.38, i: 0.62, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.50 - s.recover * 0.70);
          P.torso = U.lerp(0.06 - 0.14 * s.windup, 0.30, ex);
          P.nA = U.lerp(0.32 - 0.6 * s.windup, 1.48, ex);
          P.nE = U.lerp(1.28, 0.04, ex);
          P.fA = -0.38; P.fE = 1.6;
          P.grip = -0.32 * ex;
          P.nT = 0.78; P.nS = -0.88; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        ultimate_bagua_fish(P, { U, p }) {
          // Hoạt ảnh riêng hoàn toàn khác Đình Danh Thuần:
          // 1. (0..0.24): Xoay cổ tay giơ cao cần câu vẽ Vòng Bát Quái trên đầu
          // 2. (0.24..0.72): Hạ tấn thật thấp kiểu Thái Cực Quyền, ngả vai hai tay ghì cong cần kéo siết vòng Bát Quái
          // 3. (0.72..1.0): Bật nhảy ngửa người tung cần kéo ngược lên trời triệu hồi Cá Vạn Cân
          if (p < 0.24) {
            const w = U.easeInOut(p / 0.24);
            const sw = Math.sin(w * Math.PI * 2);
            P.torso = U.lerp(0.08, -0.18, w);
            P.lift = -4 * w;
            P.nA = U.lerp(0.52, 2.35 + 0.25 * sw, w);
            P.nE = U.lerp(1.24, 0.22, w);
            P.fA = U.lerp(0.26, 1.65, w); P.fE = 0.85;
            P.grip = 0.35 * sw;
            P.nT = 0.48; P.nS = -0.62; P.fT = -0.45; P.fS = 0.18;
            return true;
          }
          if (p < 0.72) {
            const ph = (p - 0.24) / 0.48;
            const pull = Math.sin(ph * Math.PI * 2.5);
            // Hạ trọng tâm tấn Thái Cực ghì cần đối trọng
            P.torso = -0.24 - 0.10 * pull;
            P.lift = 10;
            P.hx = -5;
            P.nA = 0.85 + 0.32 * pull;
            P.nE = 0.92 - 0.25 * pull;
            P.fA = 0.65 + 0.28 * pull;
            P.fE = 1.05;
            P.grip = -0.45 - 0.18 * pull;
            P.nT = 0.96; P.nS = -1.25; P.fT = -0.78; P.fS = 0.36;
            return true;
          }
          const launch = U.easeOutBack(U.clamp((p - 0.72) / 0.18), 1.35);
          P.torso = U.lerp(-0.26, -0.42, launch);
          P.lift = U.lerp(8, -18, launch);
          P.nA = U.lerp(0.95, 2.48, launch);
          P.nE = 0.12;
          P.fA = U.lerp(0.75, 1.95, launch); P.fE = 0.35;
          P.grip = -0.52 * launch;
          P.nT = 0.55; P.nS = -0.50; P.fT = -0.52; P.fS = 0.24;
          return true;
        },
        run(P, { t, e }) {
          if (!isCyberpunkSkin(e)) return false;
          // Cyber Ngư Đế: Dáng lướt công nghệ hạ thân thấp, cần plasma kéo xuôi phía sau chuẩn bị vung
          const c = Math.sin(t * 11.2);
          const s = Math.cos(t * 11.2);
          P.torso = 0.24 + 0.03 * Math.abs(c);
          P.head = -0.10;
          P.lift = -Math.abs(c) * 2.8;
          P.nT = 0.68 * c; P.nS = -0.50 - 0.42 * Math.max(0, -s);
          P.fT = -0.68 * c; P.fS = -0.50 - 0.42 * Math.max(0, s);
          P.nA = -0.62 + 0.06 * c; P.nE = 0.26; P.grip = -0.44;
          P.fA = 0.34 - 0.06 * c; P.fE = 1.18;
          return true;
        },
        kick_push(P, { U, p, e }) {
          if (!isCyberpunkSkin(e)) return false;
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.58, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.68);
          P.torso = 0.08 * s.windup - 0.24 * ex;
          P.head = 0.04 * ex;
          P.hx = -2 * s.windup + 6 * ex;
          P.lift = 2 * s.windup - 3 * ex;
          P.nT = U.lerp(0.84 * s.windup, 1.58, ex);
          P.nS = U.lerp(-1.42 * s.windup, 0.02, ex);
          P.nF = -0.24 * ex;
          P.fT = -0.36; P.fS = 0.14;
          P.nA = U.lerp(0.28, -0.42, ex); P.nE = 0.96; P.grip = -0.68;
          P.fA = U.lerp(0.32, 0.92, ex); P.fE = U.lerp(1.12, 0.48, ex);
          return true;
        },
        kick_roundhouse(P, { U, p, e }) {
          if (!isCyberpunkSkin(e)) return false;
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.14 * s.windup, -0.28, ex);
          P.lift = 3 * s.windup - 8 * ex;
          P.nT = U.lerp(0.56, 1.84, ex); P.nS = U.lerp(-1.26, 0.04, ex); P.nF = -0.30 * ex;
          P.fT = -0.38; P.fS = 0.14;
          P.nA = U.lerp(-0.26, 1.34, ex); P.nE = 0.22; P.grip = -0.36;
          P.fA = U.lerp(0.26, -0.48, ex); P.fE = 0.92;
          return true;
        },
        kick_sweep(P, { U, p, e }) {
          if (!isCyberpunkSkin(e)) return false;
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.12, 0.44, ex);
          P.lift = 11 * ex;
          P.nT = U.lerp(0.42, 1.46, ex); P.nS = U.lerp(-1.05, 0.06, ex);
          P.fT = -0.68 * ex; P.fS = 0.22;
          P.nA = U.lerp(0.32, 1.48, ex); P.nE = 0.18; P.grip = -0.38;
          P.fA = -0.45; P.fE = 1.12;
          return true;
        },
        air_punch(P, { U, p, e }) {
          if (!isCyberpunkSkin(e)) return false;
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.64);
          P.torso = U.lerp(0.06, 0.28, ex);
          P.nT = 0.62; P.nS = -0.92; P.fT = -0.32; P.fS = -0.42;
          P.nA = U.lerp(1.58, -0.28, ex); P.nE = U.lerp(0.48, 0.10, ex); P.grip = U.lerp(0.24, -0.58, ex);
          P.fA = 0.28; P.fE = 1.15;
          return true;
        },
        flying_kick(P, { U, p, e }) {
          if (!isCyberpunkSkin(e)) return false;
          const s = U.stage5(p, { a: 0.15, c: 0.34, i: 0.62, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.44 - s.recover * 0.65);
          P.torso = U.lerp(0.10, -0.32, ex);
          P.nT = U.lerp(0.55, 1.56, ex); P.nS = U.lerp(-1.26, 0.04, ex); P.nF = 0.34 * ex;
          P.fT = -0.58; P.fS = -0.54;
          P.nA = U.lerp(-0.32, 1.24, ex); P.nE = 0.22; P.grip = -0.36;
          P.fA = -0.56 * ex; P.fE = 0.72;
          return true;
        },
        victory_daotu_cyberpunk(P, { U, p, t, e }) {
          if (!isCyberpunkSkin(e)) return false;
          // Pha 1 (0 -> 0.22): Xoay cần Plasma ngang trước ngực tạo vòng sóng số
          // Pha 2 (0.22 -> 0.44): Giơ cao rồi cắm thẳng Cần Plasma xuống bệ Thái Cực mở Cổng Neon & Song Ngư Cyber-Koi
          // Pha 3 (0.44 -> 1.00): Một tay chống chuôi cần phát sáng, tay còn lại khẽ chạm vành nón lá Carbon nhìn kiêu hãnh!
          if (p < 0.22) {
            const k = U.easeInOut(p / 0.22);
            const sw = Math.sin(k * Math.PI * 2);
            P.torso = U.lerp(0.08, -0.06, k);
            P.head = 0.04;
            P.lift = 2 * sw;
            P.nA = 0.58 + 0.75 * sw; P.nE = 0.92;
            P.fA = 0.28; P.fE = 1.40;
            P.grip = -0.18 + 0.62 * sw;
            P.nT = 0.44; P.nS = -0.52; P.fT = -0.38; P.fS = 0.14;
            return true;
          }
          if (p < 0.44) {
            const k = U.easeInCubic((p - 0.22) / 0.22);
            P.torso = U.lerp(-0.06, 0.12, k);
            P.head = U.lerp(0.04, -0.04, k);
            P.lift = U.lerp(-4, 4, k);
            P.nA = U.lerp(1.95, 0.28, k); P.nE = U.lerp(0.24, 0.42, k);
            P.grip = U.lerp(2.2, -1.78, k);
            P.fA = U.lerp(0.32, 1.38, k); P.fE = U.lerp(1.36, 1.04, k);
            P.nT = 0.50; P.nS = -0.58; P.fT = -0.42; P.fS = 0.16;
            return true;
          }
          const b = Math.sin(t * 2.2) * 0.012;
          P.torso = 0.10 + b;
          P.head = -0.05 + b * 0.5;
          P.lift = -3 + b * 6;
          P.nA = 0.28 - b * 0.3; P.nE = 0.42; P.grip = -1.78 - b * 0.4;
          // Tay trái đưa lên khẽ chạm vành nón lá Carbon Cyberpunk
          P.fA = 1.38 + b * 0.3; P.fE = 1.06;
          P.nT = 0.50; P.nS = -0.58; P.fT = -0.42; P.fS = 0.16;
          return true;
        }
      },
      emitSkillVFX(e, st, prevP, p, fx) {
        const cross = (t) => prevP < t && p >= t;
        const dir = e.facing || 1;
        const gx = e.x || 0, gy = e.y || 580, gz = e.z || 0;
        const isCyber = isCyberpunkSkin(e);

        if (isCyber) {
          if (st === 'dodge' && cross(0.08)) {
            fx.createCyberGlitchStep?.(gx, gy, dir);
            fx.addGhostTrail?.(e, 'rgba(0, 245, 255, 0.72)');
            window.audioManager?.playCyberGlitch?.();
          } else if (st === 'punch_straight' && cross(0.28)) {
            fx.createCyberLaserWhip?.(gx + dir * 24, gy + gz - 64, dir, 0, 136, '#00f5ff', '#d946ef');
            fx.createCyberHitSparks?.(gx + dir * 82, gy + gz - 64, dir, false);
            window.audioManager?.playCyberZap?.('light');
          } else if (st === 'punch_hook' && cross(0.30)) {
            fx.createCyberPlasmaArc?.(gx + dir * 36, gy + gz - 64, dir, 0.24, 122, false);
            fx.createCyberLaserWhip?.(gx + dir * 24, gy + gz - 58, dir, -0.18, 152, '#00f5ff', '#facc15');
            window.audioManager?.playCyberZap?.('heavy');
          } else if (st === 'uppercut' && cross(0.32)) {
            fx.createCyberDataPillar?.(gx + dir * 68, gy, dir, 1.05);
            fx.createCyberPlasmaArc?.(gx + dir * 34, gy + gz - 72, dir, -0.62, 118, false);
            window.audioManager?.playCyberImpact?.('heavy');
            fx.triggerScreenShake?.(7, 0.18);
          } else if (st === 'elbow_strike' && cross(0.30)) {
            fx.createCyberGlitchBurst?.(gx + dir * 50, gy - 58, dir, 1.04);
            fx.createCyberHoloRing?.(gx + dir * 48, gy, 112, 0.46);
            window.audioManager?.playCyberImpact?.('medium');
          } else if ((st === 'kick_push' || st === 'kick_roundhouse' || st === 'kick_sweep') && cross(0.32)) {
            if (st === 'kick_push') {
              fx.createCyberEmpKick?.(gx + dir * 34, gy + gz - 54, dir, 1.08);
              window.audioManager?.playCyberImpact?.('medium');
            } else {
              fx.createCyberHoloRing?.(gx + dir * 64, gy, st === 'kick_roundhouse' ? 148 : 134, 0.52);
              fx.createCyberPlasmaArc?.(gx + dir * 30, gy + gz - 46, dir, st === 'kick_sweep' ? 0.34 : -0.12, 124, st === 'kick_roundhouse');
              window.audioManager?.playCyberZap?.('heavy');
            }
          } else if ((st === 'hook_run' || st === 'air_punch' || st === 'flying_kick') && cross(0.28)) {
            if (st === 'flying_kick') {
              fx.createCyberEmpKick?.(gx + dir * 30, gy + gz - 56, dir, 1.16);
              fx.createCyberPlasmaArc?.(gx + dir * 32, gy + gz - 62, dir, 0.35, 112, false);
              window.audioManager?.playCyberZap?.('heavy');
            } else {
              fx.createCyberLaserWhip?.(gx + dir * 26, gy + gz - 60, dir, st === 'air_punch' ? 0.46 : 0.08, 158, '#facc15', '#00f5ff');
              window.audioManager?.playCyberZap?.('light');
            }
            fx.createCyberHitSparks?.(gx + dir * 72, gy + gz - 60, dir, true);
          } else if ((st === 'counter_hand_strike' || st === 'counter_leg_strike' || st === 'boss_riposte') && cross(0.28)) {
            fx.createCyberPlasmaArc?.(gx + dir * 40, gy - 66, dir, 0.14, 132, st === 'counter_leg_strike');
            fx.createCyberLaserWhip?.(gx + dir * 28, gy - 66, dir, 0, 165, '#facc15', '#d946ef');
            fx.createCyberHoloRing?.(gx + dir * 55, gy, 138, 0.54);
            window.audioManager?.playCyberZap?.('counter');
          } else if (st === 'ultimate_bagua_fish') {
            if (cross(0.03)) {
              fx.triggerCyberpunkDomain?.('ultimate', 2.65);
              window.audioManager?.playCyberUltimateDrop?.();
            }
            if (cross(0.06)) {
              fx.createCyberBaguaMatrix?.(gx + dir * 80, gy, 235, 1.45);
            }
            if (cross(0.24) || cross(0.46) || cross(0.68) || cross(0.84)) {
              fx.createCyberLaserWhip?.(gx + dir * 32, gy - 66, dir, (p - 0.5) * 0.65, 174, '#00f5ff', '#d946ef');
              window.audioManager?.playCyberZap?.('heavy');
            }
          } else if (st === 'victory_daotu_cyberpunk') {
            if (cross(0.02)) {
              fx.triggerCyberpunkDomain?.('victory', 5.2);
              window.audioManager?.playCyberUltimateDrop?.();
            }
            if (cross(0.24)) {
              fx.createCyberHoloRing?.(gx, gy, 146, 1.6);
              fx.createCyberVictoryKoi?.(gx, gy, dir);
              window.audioManager?.playCyberVictoryChime?.();
            }
            if (cross(0.44)) {
              fx.triggerFlash?.('#00f5ff', 0.28);
              fx.createCyberGlitchBurst?.(gx, gy - 60, dir, 1.1);
              fx.addFloatingText?.('⚡ THIÊN VÕNG 2099 — CYBER NGƯ ĐẾ!', gx, gy - 148, 'ultimate');
            }
          }
          return;
        }

        if (st === 'dodge' && cross(0.08)) {
          if (typeof fx.createTaiChiWaterVortex === 'function') fx.createTaiChiWaterVortex(gx, gy, 84, 0.42);
        } else if (st === 'punch_straight' && cross(0.28)) {
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 24, gy + gz - 64, dir, 0, 128, '#14b8a6');
          }
          fx.createHitSparks(gx + dir * 82, gy + gz - 64, 10, false, ['#14b8a6', '#ccfbf1']);
        } else if (st === 'punch_hook' && cross(0.30)) {
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 26, gy + gz - 66, dir, 0.22, 152, '#2dd4bf');
            fx.createTaiChiFishingWhip(gx + dir * 26, gy + gz - 56, dir, -0.18, 138, '#fde047');
          }
          fx.createShockRing(gx + dir * 88, gy, '#14b8a6');
        } else if (st === 'uppercut' && cross(0.32)) {
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 24, gy + gz - 58, dir, -0.62, 155, '#fde047');
          }
          if (typeof fx.createTaiChiWaterVortex === 'function') fx.createTaiChiWaterVortex(gx + dir * 74, gy, 118, 0.48);
          fx.createShockRing(gx + dir * 74, gy, '#2dd4bf');
          fx.triggerScreenShake?.(6, 0.16);
        } else if (st === 'elbow_strike' && cross(0.30)) {
          if (typeof fx.createTaiChiWaterVortex === 'function') fx.createTaiChiWaterVortex(gx + dir * 48, gy, 110, 0.44);
          fx.createShockRing(gx + dir * 48, gy, '#fde047');
        } else if ((st === 'kick_push' || st === 'kick_roundhouse' || st === 'kick_sweep') && cross(0.32)) {
          if (typeof fx.createTaiChiWaterVortex === 'function') fx.createTaiChiWaterVortex(gx + dir * 68, gy, st === 'kick_roundhouse' ? 148 : 118, 0.50);
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 22, gy + gz - 42, dir, st === 'kick_sweep' ? 0.32 : -0.1, 148, '#2dd4bf');
          }
          fx.createShockRing(gx + dir * 76, gy, '#fde047');
        } else if ((st === 'hook_run' || st === 'air_punch' || st === 'flying_kick') && cross(0.30)) {
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 26, gy + gz - 60, dir, st === 'air_punch' ? 0.48 : 0.08, 158, '#fde047');
          }
          fx.createShockRing(gx + dir * 78, gy, '#14b8a6');
        } else if ((st === 'counter_hand_strike' || st === 'counter_leg_strike' || st === 'boss_riposte') && cross(0.28)) {
          if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 28, gy - 66, dir, 0, 165, '#fde047');
          }
          if (typeof fx.createTaiChiWaterVortex === 'function') fx.createTaiChiWaterVortex(gx + dir * 55, gy, 138, 0.52);
          fx.createShockRing(gx + dir * 48, gy, '#14b8a6');
        } else if (st === 'ultimate_bagua_fish') {
          if (cross(0.06) && typeof fx.createBaguaFishArray === 'function') {
            fx.createBaguaFishArray(gx + dir * 80, gy, 225, 1.42);
          }
          if ((cross(0.24) || cross(0.46) || cross(0.68) || cross(0.84)) && typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(gx + dir * 32, gy - 66, dir, (p - 0.5) * 0.65, 168, '#2dd4bf');
          }
        }
      }
    },

    // =========================================================================
    // 5. NỘI TẠI THỰC CHIẾN (THÁI CỰC MƯỢN LỰC & QUĂNG MỒI KÉO GIẬT [W+U])
    // =========================================================================
    passives: {
      onApply(player) {
        player.passive_muonLucThaiCuc = true;
        player.passive_quangMoiVanCan = true;
        player.passive_khiHuyetHoiTuc = true;
        player.passive_luoiNuocAmDuong = true;
        player._daoTuStacks = 0;
        player._daoTuHitCounter = 0;
        player._daoTuShieldCd = 0;
        player._daoTuHealCd = 0;
        player._daoTuHookCd = 0;
      },
      onUpdate(player, dt, enemies) {
        if (player._daoTuShieldCd > 0) player._daoTuShieldCd = Math.max(0, player._daoTuShieldCd - dt);
        if (player._daoTuHealCd > 0) player._daoTuHealCd = Math.max(0, player._daoTuHealCd - dt);
        if (player._daoTuHookCd > 0) player._daoTuHookCd = Math.max(0, player._daoTuHookCd - dt);

        // Lưới Nước Âm Dương: <50% HP kích hoạt Khiên Nước 3.2s đẩy lùi, tích đầy 3 tầng & làm chậm địch xung quanh
        if (player.passive_luoiNuocAmDuong && !player.isDead && player.maxHp > 0 && (player.hp / player.maxHp) < 0.50 && (player._daoTuShieldCd || 0) <= 0) {
          player._daoTuShieldCd = 11.0;
          addDaoTuStack(player, 3);
          if (typeof player.setAuraArmor === 'function') {
            player.setAuraArmor('white', 3.2, 180, 6);
          }
          const targets = collectTargets(player, enemies);
          for (const e of targets) {
            if (Math.hypot((e.x || 0) - (player.x || 0), ((e.y || 580) - (player.y || 580)) * 1.4) <= 240) {
              e.slowTimer = Math.max(e.slowTimer || 0, 2.5);
              e.speedMul = Math.min(e.speedMul || 1, 0.50);
              const pushDir = (e.x || 0) >= (player.x || 0) ? 1 : -1;
              if (typeof e.vx === 'number') e.vx = pushDir * 330;
            }
          }
          if (window.effectManager) {
            if (isCyberpunkSkin(player)) {
              window.effectManager.createCyberHoloRing?.(player.x, player.y || 580, 195, 0.72);
              window.effectManager.createCyberGlitchBurst?.(player.x, (player.y || 580) - 56, player.facing || 1, 1.15);
              window.audioManager?.playCyberImpact?.('heavy');
              window.effectManager.addFloatingText?.('⚡ KHIÊN THIÊN VÕNG (FULL KHÍ)!', player.x, (player.y || 580) - 148, 'crit');
            } else {
              if (typeof window.effectManager.createTaiChiWaterVortex === 'function') {
                window.effectManager.createTaiChiWaterVortex(player.x, player.y || 580, 195, 0.72);
              }
              if (typeof window.effectManager.addFloatingText === 'function') {
                window.effectManager.addFloatingText('🌊 LƯỚI NƯỚC ÂM DƯƠNG (FULL KHÍ)!', player.x, (player.y || 580) - 148, 'crit');
              }
            }
          }
        }
        if (isCyberpunkSkin(player) && !player.isDead && (player.state === 'run' || (player.state === 'walk' && Math.abs(player.vx || 0) > 250)) && window.effectManager) {
          player._cyberRunFxTimer = (player._cyberRunFxTimer || 0) - dt;
          if (player._cyberRunFxTimer <= 0) {
            player._cyberRunFxTimer = 0.09;
            window.effectManager.addGhostTrail(player, 'rgba(0, 245, 255, 0.58)');
          }
        } else {
          player._cyberRunFxTimer = 0;
        }
      },
      onDodge(player) {
        addDaoTuStack(player, 1);
        if (isCyberpunkSkin(player) && window.effectManager) {
          window.effectManager.createCyberGlitchStep?.(player.x, player.y || 580, player.facing || 1);
          window.effectManager.addFloatingText?.(`⚡ THUẤN ẢNH SỐ (${player._daoTuStacks}/3)`, player.x, (player.y || 580) - 135, 'dodge');
        } else if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
          window.effectManager.addFloatingText(`☯️ MƯỢN LỰC (${player._daoTuStacks}/3)`, player.x, (player.y || 580) - 135, 'dodge');
        }
      },
      onGuardReflect(defender) {
        addDaoTuStack(defender, 1);
        if (isCyberpunkSkin(defender) && window.effectManager) {
          window.effectManager.createCyberHoloRing?.(defender.x, defender.y || 580, 105, 0.44);
          window.effectManager.addFloatingText?.(`⚡ PHẢN HỒI EMP (${defender._daoTuStacks}/3)`, defender.x, (defender.y || 580) - 135, 'dodge');
        } else if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
          window.effectManager.addFloatingText(`☯️ KHÍ THẾ (${defender._daoTuStacks}/3)`, defender.x, (defender.y || 580) - 135, 'dodge');
        }
      },
      onStanceSpecial(player, passedEnemies) {
        const noCd = !!(window.trainingManager && window.trainingManager.isActive && window.trainingManager.noCooldown);
        const curCd = Math.max(player._daoTuHookCd || 0, player.stanceSkillCooldown || 0);
        if (!noCd && curCd > 0) {
          if (window.uiManager && typeof window.uiManager.showToast === 'function') {
            window.uiManager.showToast(`⏳ Quăng Mồi Vạn Cân đang hồi (${Math.ceil(curCd)}s)!`);
          }
          return false;
        }
        player._daoTuHookCd = 2.8;
        player.stanceSkillCooldown = 2.8;

        const dir = player.facing || 1;
        const targets = collectTargets(player, passedEnemies);
        const candidates = [];
        for (const e of targets) {
          const dx = (e.x || 0) - (player.x || 0);
          if (Math.abs(dx) <= 380 && Math.abs((e.y || 580) - (player.y || 580)) <= 96 && dx * dir >= -55) {
            candidates.push({ e, dist: Math.abs(dx) });
          }
        }
        candidates.sort((a, b) => a.dist - b.dist);
        const hookedList = candidates.slice(0, 3).map(c => c.e);

        const fx = window.effectManager;
        const inPvp = isPvpOnlineMatch();
        const isCyber = isCyberpunkSkin(player);
        if (fx) {
          if (isCyber) {
            fx.createCyberLaserWhip?.(player.x + dir * 20, (player.y || 580) - 62, dir, 0, 320, '#00f5ff', '#d946ef');
            fx.createCyberLaserWhip?.(player.x + dir * 20, (player.y || 580) - 52, dir, -0.14, 290, '#facc15', '#00f5ff');
            window.audioManager?.playCyberZap?.('heavy');
          } else if (typeof fx.createTaiChiFishingWhip === 'function') {
            fx.createTaiChiFishingWhip(player.x + dir * 20, (player.y || 580) - 62, dir, 0, 320, '#14b8a6');
            fx.createTaiChiFishingWhip(player.x + dir * 20, (player.y || 580) - 52, dir, -0.14, 290, '#fde047');
          }
        }

        if (hookedList.length > 0) {
          const hookDmg = inPvp ? 46 : 76;
          const maxW = window.stageManager ? window.stageManager.stageWidth - 40 : 2560;
          hookedList.forEach((hooked, idx) => {
            const desiredX = Math.max(40, Math.min(maxW, (player.x || 0) + dir * (66 + idx * 24)));
            const pulledX = window.applyPullToTarget
              ? window.applyPullToTarget(player, hooked, desiredX, { bossPullRatio: 0.55 })
              : (hooked.isBoss ? hooked.x : (hooked.x = desiredX));
            if (typeof hooked.takeDamage === 'function') {
              hooked._skipPassiveTrigger = true;
              try {
                if (hooked.isRemotePlayer) hooked.takeDamage(hookDmg, 0, false, { bypassInvincible: true, pullToX: pulledX });
                else hooked.takeDamage(hookDmg, 0, false);
              } finally {
                hooked._skipPassiveTrigger = false;
              }
            }
            hooked.slowTimer = Math.max(hooked.slowTimer || 0, inPvp ? 1.8 : 2.6);
            hooked.speedMul = Math.min(hooked.speedMul || 1, inPvp ? 0.58 : 0.50);
            if (hooked.isBoss) {
              hooked.poise = Math.max(0, (hooked.poise ?? 100) - 32);
              hooked.weakWindow = Math.max(hooked.weakWindow || 0, 1.6);
            } else {
              hooked.stunTimer = Math.max(hooked.stunTimer || 0, inPvp ? 0.42 : 0.70);
            }
          });
          addDaoTuStack(player, 2);
          if (fx) {
            if (isCyber) {
              fx.createCyberHoloRing?.(player.x + dir * 72, player.y || 580, 128, 0.48);
              fx.addFloatingText?.(hookedList.length > 1 ? `⚡ KÉO LƯỚI SỐ x${hookedList.length} (+2 KHÍ)!` : '⚡ KÉO MỒI THIÊN VÕNG (+2 KHÍ)!', hookedList[0].x, (hookedList[0].y || 580) - 145, 'crit');
            } else {
              fx.createTaiChiWaterVortex?.(player.x + dir * 72, player.y || 580, 128, 0.48);
              fx.addFloatingText?.(hookedList.length > 1 ? `🪝 GIẬT MỒI x${hookedList.length} (+2 KHÍ)!` : '🪝 GIẬT MỒI VẠN CÂN (+2 KHÍ)!', hookedList[0].x, (hookedList[0].y || 580) - 145, 'crit');
            }
          }
        } else if (fx && typeof fx.addFloatingText === 'function') {
          fx.addFloatingText(isCyber ? '⚡ BUÔNG LƯỚI CYBER' : '🎣 QUĂNG CẦN THÁI CỰC', player.x + dir * 60, (player.y || 580) - 135, 'dodge');
        }
        if (typeof player.addEnergy === 'function') player.addEnergy(14);
        return true;
      },
      onHandCounter(defender, attacker) {
        addDaoTuStack(defender, 2);
        defender.hp = Math.min(defender.maxHp || 1180, (defender.hp || 0) + 25);
        if (window.uiManager?.updatePlayerHp) window.uiManager.updatePlayerHp(defender.hp, defender.maxHp);
        if (attacker && !attacker.isDead) {
          attacker.stunTimer = Math.max(attacker.stunTimer || 0, 1.0);
          attacker.slowTimer = Math.max(attacker.slowTimer || 0, 2.4);
          attacker.speedMul = Math.min(attacker.speedMul || 1, 0.50);
        }
        if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
          window.effectManager.addFloatingText('☯️ THÁI CỰC TÁ LỰC (+2 KHÍ)!', (attacker || defender).x, ((attacker || defender).y || 580) - 165, 'crit');
        }
      },
      onLegCounter(defender, attacker) {
        addDaoTuStack(defender, 2);
        defender.hp = Math.min(defender.maxHp || 1180, (defender.hp || 0) + 25);
        if (window.uiManager?.updatePlayerHp) window.uiManager.updatePlayerHp(defender.hp, defender.maxHp);
        if (attacker && !attacker.isDead) {
          attacker.slowTimer = Math.max(attacker.slowTimer || 0, 2.5);
          attacker.speedMul = Math.min(attacker.speedMul || 1, 0.46);
          if (typeof attacker.vx === 'number') attacker.vx = (defender.facing || 1) * 330;
        }
        if (window.effectManager) {
          if (isCyberpunkSkin(defender)) {
            window.effectManager.createCyberHoloRing?.(defender.x, defender.y || 580, 145, 0.52);
            window.effectManager.addFloatingText?.('⚡ CƯỚC XUNG KÍCH (+2 KHÍ)!', defender.x, (defender.y || 580) - 165, 'crit');
          } else {
            if (typeof window.effectManager.createTaiChiWaterVortex === 'function') {
              window.effectManager.createTaiChiWaterVortex(defender.x, defender.y || 580, 145, 0.52);
            }
            if (typeof window.effectManager.addFloatingText === 'function') {
              window.effectManager.addFloatingText('🌊 ĐẠP SÓNG THU DÂY (+2 KHÍ)!', defender.x, (defender.y || 580) - 165, 'crit');
            }
          }
        }
      },
      onAttackHit(attacker, defender) {
        if (!defender || defender.isDead || defender._skipPassiveTrigger) return;
        const inPvp = isPvpOnlineMatch();
        const isCyber = isCyberpunkSkin(attacker);
        const st = attacker.state || '';
        const dir = attacker.facing || 1;
        const fx = window.effectManager;

        if (isCyber && fx) {
          const isHeavy = st === 'punch_hook' || st === 'kick_roundhouse' || st === 'kick_sweep' || st === 'uppercut' || st === 'flying_kick';
          fx.createCyberHitSparks?.(defender.x, (defender.y || 580) - 62, dir, isHeavy);
          window.audioManager?.playCyberImpact?.(isHeavy ? 'heavy' : 'medium');
        }

        // 0. Tích Khí Thế chủ động khi đánh combo (mỗi đòn thứ 2 +1 tầng) & hiệu ứng đặc trưng từng chiêu
        attacker._daoTuHitCounter = (attacker._daoTuHitCounter || 0) + 1;
        if (attacker._daoTuHitCounter % 2 === 0 || st === 'elbow_strike') {
          addDaoTuStack(attacker, 1);
        }
        if (st === 'punch_hook') {
          const maxW = window.stageManager ? window.stageManager.stageWidth - 40 : 2560;
          const desiredX = Math.max(40, Math.min(maxW, (attacker.x || 0) + dir * 74));
          const pulledX = window.applyPullToTarget
            ? window.applyPullToTarget(attacker, defender, desiredX, { bossPullRatio: 0.45 })
            : (!defender.isBoss ? (defender.x = desiredX) : null);
          if (defender.isRemotePlayer && Number.isFinite(pulledX) && window.onlineManager?.isActive && window.onlineManager.mode === 'pvp') {
            const mgr = window.onlineManager;
            mgr.send({
              type: 'pvp_hit',
              epoch: mgr._matchEpoch || 1,
              damage: 0,
              pullToX: Math.round(pulledX)
            });
          }
        } else if (st === 'uppercut') {
          if (defender.isBoss && typeof defender.poise === 'number') defender.poise = Math.max(0, defender.poise - 30);
          else if (typeof defender.vz === 'number') defender.vz = Math.max(defender.vz || 0, 280);
        } else if (st === 'elbow_strike') {
          defender.stunTimer = Math.max(defender.stunTimer || 0, inPvp ? 0.35 : 0.65);
        } else if (st === 'hook_run') {
          if (typeof attacker._daoTuHookCd === 'number') attacker._daoTuHookCd = Math.max(0, attacker._daoTuHookCd - 1.0);
          if (typeof attacker.stanceSkillCooldown === 'number') attacker.stanceSkillCooldown = Math.max(0, attacker.stanceSkillCooldown - 1.0);
        } else if (st === 'kick_sweep') {
          defender.slowTimer = Math.max(defender.slowTimer || 0, 2.2);
          defender.speedMul = Math.min(defender.speedMul || 1, 0.55);
        }

        // 1. Âm Dương Thủy Lôi (đủ 3 tầng bộc phá diện rộng) hoặc tiêu hao 1 tầng nổ sát thương chuẩn
        if ((attacker._daoTuStacks || 0) >= 3) {
          attacker._daoTuStacks = 0;
          const novaDmg = inPvp ? 24 : 42;
          const allTargets = collectTargets(attacker);
          if (!allTargets.includes(defender)) allTargets.push(defender);
          for (const t of allTargets) {
            if (Math.hypot((t.x || 0) - (defender.x || 0), ((t.y || 580) - (defender.y || 580)) * 1.4) <= 170) {
              if (typeof t.takeDamage === 'function') {
                t._skipPassiveTrigger = true;
                try {
                  if (t.isRemotePlayer) t.takeDamage(novaDmg, 0, false, { bypassInvincible: true });
                  else t.takeDamage(novaDmg, 0, false);
                } finally {
                  t._skipPassiveTrigger = false;
                }
              }
              t.slowTimer = Math.max(t.slowTimer || 0, inPvp ? 1.4 : 2.2);
              t.speedMul = Math.min(t.speedMul || 1, inPvp ? 0.64 : 0.55);
              if (t.isBoss && typeof t.poise === 'number') t.poise = Math.max(0, t.poise - (inPvp ? 12 : 26));
            }
          }
          if (fx) {
            if (isCyber) {
              fx.createCyberHoloRing?.(defender.x, defender.y || 580, 160, 0.58);
              fx.createCyberGlitchBurst?.(defender.x, (defender.y || 580) - 58, dir, 1.18);
              fx.createShockRing?.(defender.x, defender.y || 580, '#d946ef');
              fx.addFloatingText?.('⚡ BỘC PHÁ EMP THỦY LÔI!', defender.x, (defender.y || 580) - 155, 'crit');
            } else {
              fx.createTaiChiWaterVortex?.(defender.x, defender.y || 580, 155, 0.55);
              fx.createShockRing?.(defender.x, defender.y || 580, '#fde047');
              fx.addFloatingText?.('☯️ ÂM DƯƠNG THỦY LÔI!', defender.x, (defender.y || 580) - 155, 'crit');
            }
          }
        } else if ((attacker._daoTuStacks || 0) > 0) {
          attacker._daoTuStacks -= 1;
          const burstDmg = inPvp ? 18 : 30;
          if (typeof defender.takeDamage === 'function') {
            defender._skipPassiveTrigger = true;
            try {
              if (defender.isRemotePlayer) defender.takeDamage(burstDmg, 0, false, { bypassInvincible: true });
              else defender.takeDamage(burstDmg, 0, false);
            } finally {
              defender._skipPassiveTrigger = false;
            }
          }
          defender.slowTimer = Math.max(defender.slowTimer || 0, inPvp ? 1.2 : 1.7);
          defender.speedMul = Math.min(defender.speedMul || 1, inPvp ? 0.70 : 0.62);
          if (defender.isBoss && typeof defender.poise === 'number') {
            defender.poise = Math.max(0, defender.poise - (inPvp ? 9 : 18));
          }
          if (fx && typeof fx.createShockRing === 'function') {
            fx.createShockRing(defender.x, defender.y || 580, '#fde047');
          }
        }

        // 2. Khí Huyệt Hồi Tức: đánh trúng kẻ đang Làm Chậm -> hồi HP, Nộ & rút ngắn CD [W+U]
        if (attacker.passive_khiHuyetHoiTuc && (defender.slowTimer || 0) > 0 && (attacker._daoTuHealCd || 0) <= 0) {
          attacker._daoTuHealCd = inPvp ? 1.35 : 0.60;
          const hpGain = inPvp ? 8 : 18;
          const enGain = inPvp ? 6 : 10;
          attacker.hp = Math.min(attacker.maxHp || 1180, (attacker.hp || 0) + hpGain);
          if (typeof attacker.addEnergy === 'function') attacker.addEnergy(enGain);
          else attacker.energy = Math.min(attacker.maxEnergy || 100, (attacker.energy || 0) + enGain);
          if (typeof attacker._daoTuHookCd === 'number' && attacker._daoTuHookCd > 0) {
            attacker._daoTuHookCd = Math.max(0, attacker._daoTuHookCd - 0.9);
          }
          if (typeof attacker.stanceSkillCooldown === 'number' && attacker.stanceSkillCooldown > 0) {
            attacker.stanceSkillCooldown = Math.max(0, attacker.stanceSkillCooldown - 0.9);
          }
          if (window.uiManager && typeof window.uiManager.updatePlayerHp === 'function') {
            window.uiManager.updatePlayerHp(attacker.hp, attacker.maxHp);
          }
        }
      }
    },

    // =========================================================================
    // 6. TUYỆT KỸ THỰC CHIẾN (BÁT QUÁI ĐIẾU PHÁP — KHUẤT PHỤC CÁ VẠN CÂN)
    // =========================================================================
    ultimateRuntime: {
      type: 'bagua_fish',
      cinematic: {
        title: 'NGÔ ĐÀO TỬ',
        ult: 'BÁT QUÁI ĐIẾU PHÁP — KHUẤT PHỤC CÁ VẠN CÂN',
        color: '#14b8a6',
        accent: '#fde047',
        style: 'lightning',
        duration: 1.40
      },
      execute(player, st, dt, enemies, { p, hitEnemy }) {
        const fx = window.effectManager;
        const inPvp = isPvpOnlineMatch();
        const isCyber = isCyberpunkSkin(player);
        const dir = player.facing || 1;
        const step = Math.floor(p * 5);

        if (step > 0 && step <= 4 && step !== player._ultStep) {
          player._ultStep = step;
          if (step === 1 && fx) {
            if (isCyber) {
              fx.triggerCyberpunkDomain?.('ultimate', 2.65);
              fx.createCyberBaguaMatrix?.(player.x + dir * 80, player.y || 580, 235, 1.45);
              window.audioManager?.playCyberUltimateDrop?.();
            } else if (typeof fx.createBaguaFishArray === 'function') {
              fx.createBaguaFishArray(player.x + dir * 80, player.y || 580, 225, 1.42);
            }
          }
          // Bước 1..4: Quăng dây câu gom & quất thủy triều liên hoàn các mục tiêu trong tầm 540px
          let hitAny = false;
          for (const e of enemies) {
            if (!e || e.isDead) continue;
            if (inPvp && e.isRemotePlayer && player._pvpUltZone && window.PlayerUltimate?.isInsidePvpUltZone &&
                !window.PlayerUltimate.isInsidePvpUltZone(player._pvpUltZone, e)) {
              continue;
            }
            const d = Math.hypot((e.x || 0) - (player.x || 0), ((e.y || 580) - (player.y || 580)) * 1.4);
            if (d <= 540) {
              hitAny = true;
              if (step <= 2) {
                const maxW = window.stageManager ? window.stageManager.stageWidth - 40 : 2560;
                const desiredX = Math.max(40, Math.min(maxW, (player.x || 0) + dir * 86));
                if (window.applyPullToTarget) {
                  window.applyPullToTarget(player, e, desiredX, { bossPullRatio: 0.50 });
                } else if (!e.isBoss) {
                  e.x = desiredX;
                }
              }
              e.slowTimer = Math.max(e.slowTimer || 0, 2.6);
              e.speedMul = Math.min(e.speedMul || 1, 0.50);
              hitEnemy(e, inPvp ? 48 : 74, 8, false);
              if (fx) {
                if (isCyber) fx.createCyberLaserWhip?.(player.x + dir * 28, (e.y || 580) - 64, dir, (step - 2.5) * 0.25, 165, '#00f5ff', '#d946ef');
                else if (typeof fx.createTaiChiFishingWhip === 'function') fx.createTaiChiFishingWhip(player.x + dir * 28, (e.y || 580) - 64, dir, (step - 2.5) * 0.25, 155, '#2dd4bf');
              }
            }
          }
          if (!hitAny && fx) {
            if (isCyber) fx.createCyberLaserWhip?.(player.x + dir * 32, (player.y || 580) - 64, dir, (step - 2.5) * 0.24, 165, '#00f5ff', '#d946ef');
            else if (typeof fx.createTaiChiFishingWhip === 'function') fx.createTaiChiFishingWhip(player.x + dir * 32, (player.y || 580) - 64, dir, (step - 2.5) * 0.24, 155, '#2dd4bf');
          }
        }

        if (p >= 1) {
          addDaoTuStack(player, 3);
          const ultHeal = Math.round((player.maxHp || 1180) * (inPvp ? 0.06 : 0.12));
          player.hp = Math.min(player.maxHp || 1180, (player.hp || 0) + ultHeal);
          if (window.uiManager?.updatePlayerHp) window.uiManager.updatePlayerHp(player.hp, player.maxHp);
          const catchX = (player.x || 0) + dir * 98;
          const catchY = player.y || 580;
          if (fx) {
            if (isCyber) {
              fx.createCyberMechaLeviathan?.(catchX, catchY, dir);
              fx.createUltimateBlast(catchX, catchY - 56, {
                primary: '#00f5ff',
                secondary: '#d946ef',
                flash: '#facc15'
              });
              fx.triggerScreenShake(14, 0.42);
              window.audioManager?.playCyberImpact?.('ultimate');
              fx.addFloatingText?.('⚡ CƠ GIÁP CÁ VẠN CÂN 2099!', player.x, catchY - 140, 'crit');
            } else {
              if (typeof fx.createTenThousandPoundCatch === 'function') {
                fx.createTenThousandPoundCatch(catchX, catchY, dir);
              }
              fx.createUltimateBlast(catchX, catchY - 56, {
                primary: '#14b8a6',
                secondary: '#fde047',
                flash: '#ccfbf1'
              });
              fx.triggerScreenShake(22, 0.48);
              if (typeof fx.addFloatingText === 'function') {
                fx.addFloatingText('🐋 ĐẠI HẢI CÁ VẠN CÂN!', player.x, catchY - 140, 'crit');
              }
            }
          }
          for (const e of enemies) {
            if (e && !e.isDead && Math.hypot((e.x || 0) - catchX, ((e.y || 580) - catchY) * 1.4) <= 360) {
              if (e.isBoss && typeof e.poise === 'number') e.poise = 0;
              hitEnemy(e, inPvp ? 108 : 165, 18, true);
            }
          }
          player.setState('idle');
        }
      }
    },

    // =========================================================================
    // 7. HỖ TRỢ ĐỒNG MINH CHI VIỆN (ALLY SYSTEM)
    // =========================================================================
    ally: {
      profile: {
        id: 'daotu',
        name: 'Ngô Đào Tử',
        title: 'Thái Cực Ngư Ông',
        icon: '🎣',
        role: 'Kéo Địch & Hồi Phục',
        roleColor: '#06b6d4',
        styleType: 'boss_daotu',
        speed: 215,
        dmg: 68,
        hp: 1220,
        quote: 'Thả cần câu cá lớn — cứ để lão phu kéo chúng lại gần!',
        activeSkill: {
          name: 'Quăng Mồi Vạn Cân',
          cd: '5.0s',
          desc: 'Quăng cần kéo kẻ địch lại gần, làm chậm và hồi +30 HP cho người chơi.'
        },
        passiveAura: {
          name: 'Thái Cực Ngư Ông',
          desc: 'Tăng +15% sát thương phản đòn khi đồng hành.'
        },
        coopSkill: {
          name: 'Thái Cực Long Câu',
          desc: 'Giật xoáy nước Thái Cực hất tung kẻ địch vào tầm đánh.'
        }
      },
      coopBaseDamage: 235,
      onSpawn(ally, player) {
        if (player) player.allyCounterBuff = Math.max(player.allyCounterBuff || 1, 1.15);
      },
      onUpdate(ally, dt, player, enemies) {
        if (player) player.allyCounterBuff = Math.max(player.allyCounterBuff || 1, 1.15);
        if (ally.specialTimer >= 5.0) {
          ally.specialTimer = 0;
          if (player && player.hp > 0 && player.maxHp > 0) {
            player.hp = Math.min(player.maxHp, player.hp + 30);
          }
          if (window.effectManager) {
            window.effectManager.createShockRing(ally.x, ally.y, '#06b6d4');
            window.effectManager.addFloatingText('🎣 QUĂNG MỒI +30 HP!', ally.x, ally.y - 155, 'heal');
          }
          const g = window.game;
          const minX = g?.arenaLocked ? (g.arenaMinX + 30) : 40;
          const maxX = g?.arenaLocked ? (g.arenaMaxX - 30) : ((window.stageManager?.stageWidth || 2600) - 40);
          const pullTargetX = Math.max(minX, Math.min(maxX, ally.x + (ally.facing || 1) * 80));
          (enemies || []).forEach((e) => {
            if (!e || e.isDead) return;
            const d = Math.hypot((e.x || 0) - ally.x, (e.y || 580) - ally.y);
            if (d < 380) {
              const isBossE = !!(e.isBoss || String(e.type || '').startsWith('boss_'));
              if (!isBossE && typeof e.x === 'number') {
                e.x = Math.max(minX, Math.min(maxX, e.x + (pullTargetX - e.x) * 0.55));
              }
              e.takeDamage(isBossE ? 18 : 32, 0, false);
            }
          });
        }
      },
      onBasicAttack(ally, target, dmg, isBossTarget) {
        target.takeDamage(dmg, isBossTarget ? 0 : (ally.facing || 1) * 4, false);
        if (window.effectManager) {
          window.effectManager.createHitSparks(target.x, (target.y || 580) - 55, 6, false);
        }
      }
    }
  });
})();
