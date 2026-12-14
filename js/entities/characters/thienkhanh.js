/**
 * NHÂN VẬT: CHÂU NGỌC THIÊN KHÁNH (HUYẾT TÀ ĐẠO SĨ — KIẾM XU THIÊU HỒN)
 * js/entities/characters/thienkhanh.js
 * Nguồn: Biên Niên Sử Gia Tộc Họ Phó: Huyết Chiến Đại Lục (Hồi 3 & Hồi 8)
 * Mở khóa: Siêu phẩm Độc Quyền Cửa Hàng Gia Tộc (12.000 Vàng)
 */

(function () {
  function igniteTarget(attacker, target, tickDmg = 14, duration = 3.6) {
    if (!target || target.isDead) return;
    if (window.combatSystem && typeof window.combatSystem.applyBurn === 'function') {
      window.combatSystem.applyBurn(target, !(attacker && attacker.isEnemy), tickDmg, duration);
    } else {
      target.burnTimer = Math.max(target.burnTimer || 0, duration);
      target.burnDmg = Math.max(target.burnDmg || 0, tickDmg);
      target.burnTickTimer = target.burnTickTimer || 0.25;
    }
  }

  function isPvpOnlineMatch() {
    return !!(window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp');
  }

  function isThanTrungSkin(entity) {
    return !!(entity && (
      entity.equippedSkin === 'thantrung' ||
      (window.CharacterRegistry && typeof window.CharacterRegistry.getEquippedSkin === 'function' && window.CharacterRegistry.getEquippedSkin(entity) === 'thantrung')
    ));
  }

  function isQuyDaXoaSkin(entity) {
    return !!(entity && (
      entity.equippedSkin === 'quydaxoa' ||
      (window.CharacterRegistry && typeof window.CharacterRegistry.getEquippedSkin === 'function' && window.CharacterRegistry.getEquippedSkin(entity) === 'quydaxoa')
    ));
  }

  function spawnTaoistFiend(owner, x, y, life = 6.5, dmg = 26) {
    if (!owner) return null;
    if (!Array.isArray(owner._summonedFiends)) owner._summonedFiends = [];
    const inPvp = isPvpOnlineMatch();
    const maxFiends = inPvp ? 2 : 3;
    const resolvedLife = inPvp ? Math.min(life, 4.5) : life;
    const resolvedDmg = inPvp ? Math.min(dmg, 14) : Math.min(dmg, 22);
    const isCrow = isThanTrungSkin(owner);
    const isNgaQuy = isQuyDaXoaSkin(owner);
    // Tối đa 2 Âm Binh Hỏa / Quạ / Ngạ Quỷ trong PvP (3 trong PvE): nếu đầy thì thay con cũ nhất
    while (owner._summonedFiends.length >= maxFiends) {
      const oldest = owner._summonedFiends.shift();
      if (oldest) oldest.life = 0;
    }
    const fiend = {
      id: `fiend_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      x: x + (owner.facing || 1) * 44,
      y: y || 580,
      facing: owner.facing || 1,
      life: resolvedLife,
      maxLife: resolvedLife,
      dmg: resolvedDmg,
      attackCd: 0.12,
      slashTimer: 0,
      summonKind: isNgaQuy ? 'ngaquy' : (isCrow ? 'crow' : 'imp'),
      seed: Math.random() * 10
    };
    owner._summonedFiends.push(fiend);

    const fx = window.effectManager;
    if (fx) {
      if (typeof fx.createTaoistFiend === 'function') fx.createTaoistFiend(fiend);
      if (typeof fx.createShockRing === 'function') fx.createShockRing(fiend.x, fiend.y, isCrow ? '#9333ea' : '#dc2626');
      if (typeof fx.createHitSparks === 'function') fx.createHitSparks(fiend.x, fiend.y - 45, 10, true);
      if (typeof fx.addFloatingText === 'function') {
        fx.addFloatingText(
          isNgaQuy ? '👹 TRIỆU HỒI NGẠ QUỶ!' : (isCrow ? '🦅 TRIỆU HỒI QUẠ THẦN TRÙNG!' : '👹 TRIỆU HỒI HỎA ÂM BINH!'),
          fiend.x, fiend.y - 120, 'crit'
        );
      }
    }
    return fiend;
  }

  function triggerHapTinhSiphon(player, target, hpGain = 13, energyGain = 5, bonusBurnDmg = 0) {
    if (!player || player.isDead || !player.passive_huyetAnHapTinh) return;
    const inPvp = isPvpOnlineMatch();
    const finalHpGain = inPvp ? Math.min(5, hpGain) : Math.min(13, hpGain);
    const healCd = inPvp ? 1.65 : 0.80;
    if ((player._hapTinhHealCd || 0) <= 0 && finalHpGain > 0) {
      player._hapTinhHealCd = healCd;
      const healed = Math.min(Math.max(0, (player.maxHp || 980) - (player.hp || 0)), finalHpGain);
      player.hp = Math.min(player.maxHp || 980, (player.hp || 0) + finalHpGain);
      if (typeof player.addEnergy === 'function') player.addEnergy(energyGain);
      else player.energy = Math.min(player.maxEnergy || 100, (player.energy || 0) + energyGain);
      if (window.uiManager && typeof window.uiManager.updatePlayerHp === 'function') {
        window.uiManager.updatePlayerHp(player.hp, player.maxHp);
      }
      if (healed > 0 && window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
        window.effectManager.addFloatingText(`🩸 +${healed} HP`, player.x, (player.y || 580) - 135, 'heal');
      }
    }
    const finalBonusDmg = inPvp ? Math.min(4, bonusBurnDmg) : bonusBurnDmg;
    if (finalBonusDmg > 0 && target && !target.isDead && typeof target.takeDamage === 'function') {
      target._skipPassiveTrigger = true;
      try {
        if (target.isRemotePlayer) {
          target.takeDamage(finalBonusDmg, 0, false, { bypassInvincible: true });
        } else {
          target.takeDamage(finalBonusDmg, 0, false);
        }
      } finally {
        target._skipPassiveTrigger = false;
      }
    }
  }

  function getFiendTargets(player, passedEnemies = null) {
    const targets = [];
    const pushIfValid = (t) => {
      if (!t || t === player || t.isDead || (t.hp !== undefined && t.hp <= 0)) return;
      if (!targets.includes(t)) targets.push(t);
    };
    if (Array.isArray(passedEnemies)) {
      passedEnemies.forEach(pushIfValid);
    }
    if (window.game && Array.isArray(window.game.enemies)) {
      window.game.enemies.forEach(pushIfValid);
    }
    if (window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp' && window.onlineManager.remotePlayer) {
      pushIfValid(window.onlineManager.remotePlayer);
    }
    if (window.game && window.game.remotePlayer) {
      pushIfValid(window.game.remotePlayer);
    }
    return targets;
  }

  function updateFiends(player, dt, passedEnemies = null) {
    if (!player || !Array.isArray(player._summonedFiends) || !player._summonedFiends.length) return;
    const targets = getFiendTargets(player, passedEnemies);
    const fx = window.effectManager;

    for (let i = player._summonedFiends.length - 1; i >= 0; i--) {
      const f = player._summonedFiends[i];
      f.life -= dt;
      if (f.slashTimer > 0) f.slashTimer = Math.max(0, f.slashTimer - dt);
      if (f.attackCd > 0) f.attackCd = Math.max(0, f.attackCd - dt);
      if (f.life <= 0) {
        player._summonedFiends.splice(i, 1);
        continue;
      }

      // Tìm kẻ địch / đối thủ PvP gần nhất để lao tới truy sát & thiêu đốt
      let nearest = null;
      let bestDist = Infinity;
      for (const t of targets) {
        const ty = t.y || 580;
        const d = Math.hypot((t.x || 0) - f.x, (ty - f.y) * 1.25);
        if (d < bestDist) {
          bestDist = d;
          nearest = t;
        }
      }

      if (nearest) {
        const tx = nearest.x || 0;
        const ty = nearest.y || 580;
        const dx = tx - f.x;
        const dy = ty - f.y;
        f.facing = dx >= 0 ? 1 : -1;
        const inAttackRange = Math.abs(dx) <= 76 && Math.abs(dy) <= 52;
        if (!inAttackRange) {
          const speed = 400;
          const dist = Math.hypot(dx, dy) || 1;
          f.x += (dx / dist) * speed * dt;
          f.y += (dy / dist) * (speed * 0.85) * dt;
          f.y = Math.max(500, Math.min(650, f.y));
        } else if (f.attackCd <= 0) {
          const inPvp = isPvpOnlineMatch();
          f.attackCd = inPvp ? 1.05 : 0.78;
          f.slashTimer = 0.28;
          const dmg = inPvp ? Math.min(14, f.dmg || 14) : (f.dmg || 22);
          const wasBurning = (nearest.burnTimer || 0) > 0;
          const targetEvading = nearest.isRemotePlayer && (nearest.state === 'dodge' || nearest.state === 'knockdown' || nearest.state === 'getup' || (nearest.invincibleTimer || 0) > 0);
          if (!targetEvading) {
            if (typeof nearest.takeDamage === 'function') {
              if (nearest.isRemotePlayer) {
                nearest.takeDamage(dmg, f.facing * 4, false);
              } else {
                nearest.takeDamage(dmg, f.facing * 5, false);
              }
            } else {
              nearest.hp = Math.max(0, (nearest.hp || 0) - dmg);
              if ((nearest.hp || 0) <= 0 && !nearest.isDead) {
                nearest.hp = 0;
                nearest.isDead = true;
                nearest.isAttacking = false;
                if (typeof nearest.setState === 'function') nearest.setState('knockdown', 1.0);
              }
            }
            igniteTarget(player, nearest, inPvp ? 8 : 12, inPvp ? 2.6 : 3.2);
            if (wasBurning) {
              triggerHapTinhSiphon(player, nearest, inPvp ? 4 : 8, 2, 0);
            }
          }
          if (fx) {
            if (f.summonKind === 'ngaquy' && typeof fx.createOniKatanaSmear === 'function') {
              fx.createOniKatanaSmear(f.x + f.facing * 24, f.y - 44, f.facing, (Math.random() - 0.5) * 0.65, 62, Math.random() > 0.5);
            } else if (typeof fx.createFlameCoinSlash === 'function') {
              fx.createFlameCoinSlash(
                f.x + f.facing * 24,
                f.y - 44,
                f.facing,
                (Math.random() - 0.5) * 0.6,
                52,
                f.summonKind === 'crow' ? { theme: 'void' } : null
              );
            }
            if (!targetEvading) {
              if (typeof fx.createHitSparks === 'function') fx.createHitSparks(tx, ty - 64, 7, true);
              if (typeof fx.addFloatingText === 'function') {
                fx.addFloatingText(
                  f.summonKind === 'ngaquy' ? `🩸 NGẠ QUỶ CÀO (-${dmg})` : (f.summonKind === 'crow' ? `🦅 QUẠ MỔ (-${dmg})` : `🔥 ÂM BINH TRẢM (-${dmg})`),
                  tx,
                  ty - 110,
                  'crit'
                );
              }
            }
          }
        }
      } else {
        // Không có mục tiêu: lơ lửng hộ vệ bên cạnh Thiên Khánh
        const guardX = player.x - (player.facing || 1) * 58;
        const guardY = (player.y || 580) - 4;
        const dx = guardX - f.x;
        const dy = guardY - f.y;
        if (Math.hypot(dx, dy) > 12) {
          f.x += dx * Math.min(1, 5.5 * dt);
          f.y += dy * Math.min(1, 5.5 * dt);
        }
        f.facing = player.facing || 1;
      }
    }
  }

  window.CharacterRegistry.register({
    id: 'thienkhanh',
    uiSlotOrder: 9,

    // =========================================================================
    // 1. NGOẠI HÌNH & TRANG PHỤC (STYLE_DEFS)
    // =========================================================================
    appearance: {
      styleKey: 'boss_thienkhanh',
      style: {
        scale: 1.24,
        archetype: 'crimson_coin_taoist',
        rig: {
          shW: 11.4, waW: 8.0, hipW: 9.6, chestOut: 12.2,
          thighLen: 26, calfLen: 27, armUpper: 19, armFore: 18,
          spineH: 34.0, neckLen: 14.5, nShX: -4.8, nShY: -2.2, fShX: 4.8, fShY: -1.8,
          hipHalf: 3.8, footPad: 4, headScale: 0.80, limbBulk: 0.97, armBulk: 0.94
        },
        skin: '#f3d2bd',
        hair: '#090d16',
        hairStyle: 'thienkhanh_topknot',
        jawStyle: 'lean_angular',
        gi: '#881337',
        pants: '#475569',
        belt: '#090d16',
        aura: '#ef4444',
        under: '#1e293b',
        wideSleeves: true,
        coinVeil: true,
        taoistQuiver: true,
        weapon: 'coin_sword',
        shoes: 'bandage_wraps',
        glowingEyes: '#ef4444',
        eyeColor: '#dc2626'
      }
    },

    // =========================================================================
    // 2. HỒ SƠ CỐT TRUYỆN (ROSTER DOSSIER)
    // =========================================================================
    dossier: {
      id: 'thienkhanh',
      name: 'Châu Ngọc Thiên Khánh',
      title: 'TÀ SƯ BÙA NGẢI — KIẾM XU THIÊU HỒN',
      faction: 'trieugia',
      styleType: 'boss_thienkhanh',
      portrait: 'boss_thienkhanh',
      playable: true,
      role: 'Đàn em thân cận thứ hai dưới trướng Hứa Vũ Đại (sau Ngô Nhất Nghị) — Lãng khách kiêm thầy cúng tà đạo thu giá cắt cổ và tay hòm chìa khóa công ty bình phong thường xuyên biển thủ công quỹ.',
      motive: 'Ghen tức kẻ từng bị mình bắt nạt thuở nhỏ là Phó Mộc Đăng nay đứng trên đỉnh cao đế chế; lập trận pháp yểm bùa tầng 88 Lục Gia Chủy đồng thời cắt xén công quỹ Hứa Vũ Đại để bỏ túi riêng.',
      fightingStyle: 'Múa Kiếm Xu Đồng Cháy xé không khí với tầm quét rộng, khắc ấn Thiêu Đốt rút sinh lực liên tục và triệu hồi Hỏa Âm Binh truy sát mục tiêu.',
      strengths: 'Áp đảo chiến trường đa mục tiêu: Hỏa Âm Binh tự động đuổi theo kẻ địch gây sát thương kép và cộng dồn Thiêu Đốt cực rát.',
      weaknesses: 'Thân pháp thiên về tà thuật khiến giáp thịt khá mỏng (980 HP & nội tại Tà Thuật Phản Phệ nhận +10% sát thương phải chịu), cần tận dụng Huyết Ấn Hấp Tinh để hồi phục.',
      skills: [
        { name: 'Nghiệp Hỏa Thiêu Đốt (Nội Tại)', desc: 'Mỗi đòn Kiếm Xu đánh trúng đốt cháy mục tiêu bằng lửa âm phủ (🔥 Thiêu Đốt 3.0s, rút sinh lực liên tục).' },
        { name: 'Huyết Ấn Hấp Tinh (Nội Tại Mới)', desc: 'Đánh trúng hoặc Âm Binh cào kẻ địch đang Thiêu Đốt sẽ bùng nổ +12% hỏa sát, đồng thời hồi +12–16 HP và +3–5 Năng Lượng.' },
        { name: 'Tà Thuật Phản Phệ (Nhược Điểm)', desc: 'Cơ thể bị tà chú bào mòn nhẹ — chỉ nhận thêm +10% sát thương từ mọi đòn đánh phải chịu.' },
        { name: 'Triệu Hồi Hỏa Âm Binh (Tích Chiêu & W+U)', desc: 'Mỗi 4 nhát kiếm hoặc kích hoạt [W+U] (hồi 3.5s) / [U+J] gọi ngay Hỏa Âm Binh truy sát và thiêu đốt kẻ thù (tối đa 3 Âm Binh).' },
        { name: 'Bùa Lửa Hoán Ảnh [L]', desc: 'Lướt né hóa tàn ảnh hỏa phù gây cháy xung quanh vị trí cũ.' },
        { name: 'Huyết Đạo Luân Hồi Trảm [I]', desc: 'Tuyệt kỹ: Múa kiếm xu rực lửa triệu hồi đồng loạt 3 Hỏa Âm Binh và quét kiếm hỏa toàn màn hình.' }
      ],
      ultimate: { name: 'HUYẾT ĐẠO LUÂN HỒI TRẢM', desc: 'Xoay tít thanh Kiếm Xu Đồng rực cháy, triệu hồi 3 Hỏa Âm Binh âm ti và kết liễu bằng bão hỏa phù rực đỏ.' },
      stats: { power: 5, speed: 4, defense: 3, technique: 5, range: 5 },
      relations: [
        { who: 'Hứa Vũ Đại', rel: 'Ông chủ từng tin dùng Thiên Khánh cầm quỹ rửa tiền — nhưng nổi điên khi bị hắn cắt xén biển thủ sau lưng' },
        { who: 'Phó Mộc Đăng', rel: 'Kẻ từng bị Thiên Khánh & Ngô Đào Tử bắt nạt năm xưa, nay tự tay ném xấp sao kê biển thủ bóc trần tội ác của hắn' },
        { who: 'Ngô Nhị Linh Hạo', rel: 'Đại Quản Gia Tầng 88 — người đốt tro tàn lá bùa đỏ và bẻ gãy cuộc tập kích đêm mưa của Thiên Khánh' },
        { who: 'Ngô Đào Tử & Phó Dung Hải', rel: 'Đồng lõa trong âm mưu phục kích Phó Mộc Đăng bên bờ Tây Hồ' }
      ],
      events: [
        'Hồi III: Thời niên thiếu cùng Ngô Đào Tử bắt nạt Phó Mộc Đăng; sau sa cơ hóa thầy cúng bùa ngải giá cắt cổ dưới trướng Hứa Vũ Đại.',
        'Hồi VI: Cắt xén công quỹ thuê tin tặc tập kích Tầng 88 Lục Gia Chủy nhưng bị Đại Quản Gia Ngô Nhị Linh Hạo quét sạch.',
        'Hồi VIII: Bị Phó Mộc Đăng ném tập sao kê biển thủ & tội tiếp tay Tây Hồ ngay tại Thượng Hải, cùng Hứa Vũ Đại sa lưới.'
      ],
      unlock: { type: 'shop', currency: 'gold', price: 12000, text: 'Siêu Phẩm Độc Quyền Cửa Hàng Gia Tộc (12.000 Vàng)' }
    },

    // =========================================================================
    // 3. THẺ CHỌN NHÂN VẬT & CỬA HÀNG (SIÊU ĐẮT 12.000 VÀNG)
    // =========================================================================
    uiSlot: {
      id: 'thienkhanh',
      slotName: 'THIÊN KHÁNH',
      fullName: 'CHÂU NGỌC THIÊN KHÁNH',
      title: 'TÀ SƯ BÙA NGẢI — KIẾM XU THIÊU HỒN',
      tagline: 'Múa Kiếm Xu Đồng Đỏ — Gọi Hỏa Âm Binh — Thiêu Đốt Bất Tận',
      element: '🔥',
      color: '#dc2626',
      image: 'assets/images/characters/char_thienkhanh.png',
      vovinamImage: 'assets/images/characters/char_thienkhanh_vovinam.png',
      shopUnlock: true,
      shopCurrency: 'gold',
      shopPrice: 12000,
      bio: 'Đàn em thân cận thứ hai dưới trướng Hứa Vũ Đại và kẻ từng bắt nạt Phó Mộc Đăng thuở nhỏ. Khoác trường bào phong trần giả làm thầy cúng bùa ngải giá cắt cổ, Thiên Khánh nắm quỹ công ty bình phong nhưng thường xuyên cắt xén biển thủ — trước khi bị Phó Mộc Đăng vạch trần cả sao kê lẫn âm mưu Tây Hồ.',
      stats: { power: 96, speed: 90, defense: 74, technique: 99 },
      skills: [
        { key: 'J / K', icon: '🗡️', name: 'Múa Kiếm Xu Hỏa Diễm', desc: 'Chuỗi múa Kiếm Xu tầm rộng kèm kiếm khí xu đồng rực lửa, khắc hiệu ứng Thiêu Đốt.' },
        { key: 'W+U', icon: '👹', name: 'Tà Sư Kết Ấn', desc: 'Niệm bùa triệu hồi 1 Hỏa Âm Binh truy sát & thiêu đốt địch trong 6.2s, đồng thời hồi +8 Năng Lượng (CD 3.5s).' },
        { key: 'U+J / U+K', icon: '🔥', name: 'Phản Chú Hỏa Ngục', desc: 'Phản đòn tức thì gọi thêm 1 Hỏa Âm Binh hỗ trợ chiến đấu và bùng nổ hỏa luân.' },
        { key: 'I', icon: '🌋', name: 'Huyết Đạo Luân Hồi Trảm', desc: 'Tuyệt kỹ tối thượng: Múa kiếm xu hủy diệt + triệu hồi đội quân 3 Hỏa Âm Binh thiêu rụi chiến trường.' }
      ],
      passives: [
        { icon: '🔥', name: 'Nghiệp Hỏa Kiếm Xu', type: 'BỊ ĐỘNG', desc: 'Đòn Kiếm Xu đánh trúng đốt cháy mục tiêu bằng hiệu ứng 🔥 THIÊU ĐỐT (rút 12 ST/nhịp trong 3.0s).' },
        { icon: '👹', name: 'Quỷ Môn Triệu Hoán', type: 'BỊ ĐỘNG & [W+U]', desc: 'Mỗi đòn thứ 4 trong chuỗi hoặc [W+U] (hồi 3.5s) triệu hồi Hỏa Âm Binh đuổi chém & thiêu đốt kẻ thù (tối đa 3 Âm Binh).' },
        { icon: '🩸', name: 'Huyết Ấn Hấp Tinh', type: 'BỊ ĐỘNG MỚI', desc: 'Đánh hoặc Âm Binh cào trúng mục tiêu đang 🔥 THIÊU ĐỐT gây thêm hỏa sát, hồi +12–16 HP và +3–5 Năng Lượng.' },
        { icon: '⚠️', name: 'Tà Thuật Phản Phệ', type: 'NHƯỢC ĐIỂM', desc: 'Cơ thể chịu phản phệ tà thuật đã được tiết chế — chỉ nhận thêm +10% sát thương phải chịu.' }
      ],
      mechanic: 'Kiếm Xu + Hỏa Âm Binh truy sát + Huyết Ấn Hấp Tinh hồi phục — chỉ nhận +10% sát thương.',
      quote: '“Nghe tiếng đồng xu va nhau trong biển lửa chưa? Đó là khúc cầu siêu cho linh hồn ngươi đấy!”'
    },

    // =========================================================================
    // 4. CHỈ SỐ CHIẾN ĐẤU & SÁT THƯƠNG ĐÒN ĐÁNH
    // =========================================================================
    combat: {
      hp: 980,
      speed: 245,
      runSpeed: 390,
      jumpForce: 530,
      damage: 1.07,
      reach: 1.08,
      knockback: 1.05,
      energyGain: 1.12,
      finisher: 'counter',
      ultimateState: 'ultimate_precision',
      ultimateType: 'precision',
      comboMax: 4,
      counterBonus: 1.78,
      mechanic: 'Kiếm Xu, Hấp Tinh Tiết Chế & Hỏa Âm Binh — Nhận +10% Sát Thương Phải Chịu'
    },

    moveOverrides: {
      punch_straight: { damage: 42, width: 96, knockback: 145, energyGain: 10 },
      punch_hook: { damage: 56, width: 108, knockback: 210, energyGain: 13 },
      kick_push: { damage: 58, width: 100, knockback: 245, isKick: true, counterType: 'leg', energyGain: 13 },
      kick_roundhouse: { damage: 82, width: 114, knockback: 380, knockdown: true, isKick: true, counterType: 'leg', energyGain: 17 },
      uppercut: { damage: 70, width: 102, knockback: 290, launch: true, energyGain: 15 },
      wk: { damage: 72, width: 106, knockback: 315, isKick: true, counterType: 'leg', energyGain: 15 }
    },

    // =========================================================================
    // 4b. HOẠT ẢNH MÚA KIẾM XU ĐỒNG (SWORD DANCE POSES)
    // =========================================================================
    animation: {
      signatureStates: ['ultimate_precision'],
      trailProfile: {
        primary: '#f97316',
        secondary: '#dc2626',
        core: '#fef08a',
        width: 11,
        dual: false,
        dodgeGhost: 'rgba(220, 38, 38, 0.55)'
      },
      skillCatalog: [
        { id: 'punch_straight', input: 'J', name: 'Hoành Xu Trảm', dur: 0.34, category: 'combo' },
        { id: 'punch_hook', input: 'J → J', name: 'Nghiệp Hỏa Kiếm Vũ', dur: 0.42, category: 'combo' },
        { id: 'kick_push', input: 'K', name: 'Phi Hạc Đạp Hỏa', dur: 0.50, category: 'combo' },
        { id: 'kick_roundhouse', input: 'K → K', name: 'Hồi Toàn Xu Kích', dur: 0.58, category: 'combo' },
        { id: 'wk', input: 'W + K', name: 'Đằng Không Phần Thiên', dur: 0.50, category: 'special' },
        { id: 'uppercut', input: 'W + J', name: 'Thăng Long Hỏa Kiếm', dur: 0.50, category: 'special' },
        { id: 'elbow_strike', input: 'S + J', name: 'Án Kiếm Xu Chú', dur: 0.44, category: 'special' },
        { id: 'kick_sweep', input: 'S + K', name: 'Tảo Địa Hỏa Viêm', dur: 0.62, category: 'special' },
        { id: 'dodge', input: 'L', name: 'Hỏa Phù Ảo Ảnh', dur: 0.28, category: 'defense' },
        { id: 'counter_hand_strike', input: 'U + J', name: 'Phản Chú: Gọi Quỷ Trảm', dur: 0.44, category: 'counter' },
        { id: 'counter_leg_strike', input: 'U + K', name: 'Phản Chú: Xích Hỏa Luân', dur: 0.48, category: 'counter' },
        { id: 'ultimate_precision', input: 'I', name: 'Tuyệt Kỹ: Huyết Đạo Luân Hồi Trảm', dur: 1.30, category: 'ultimate' }
      ],
      poses: {
        idle(P, { t, e }) {
          if (isQuyDaXoaSkin(e)) {
            // Quỷ Dạ Xoa: Thế đứng Chúa Tể Hỏa Ngục điềm tĩnh, vai mở rộng uy nghiêm, tay phải sẵn sàng rút Katana
            const b = Math.sin(t * 1.65);
            P.torso = 0.03 + 0.010 * b;
            P.head = -0.02 + 0.008 * b;
            P.hx = 0;
            P.lift = 0.65 * b;
            P.nT = 0.32 + 0.010 * b; P.nS = -0.38 - 0.010 * b;
            P.fT = -0.26 - 0.010 * b; P.fS = 0.10 + 0.010 * b;
            P.nA = -0.26 + 0.016 * b; P.nE = 0.94 - 0.014 * b;
            P.fA = 0.28 + 0.014 * b; P.fE = 1.14;
            P.grip = -0.78;
            return true;
          }
          const b = Math.sin(t * 3.1);
          P.torso = 0.05 + 0.015 * b;
          P.head = -0.02 + 0.01 * b;
          P.hx = Math.sin(t * 1.5) * 0.6;
          P.lift = Math.sin(t * 3.1) * 1.0;
          P.nT = 0.34 + 0.02 * b; P.nS = -0.46 - 0.02 * b;
          P.fT = -0.28 - 0.02 * b; P.fS = 0.12 + 0.02 * b;
          // Tay phải cầm Kiếm Xu chếch ra trước sẵn sàng múa kiếm, tay trái kết kiếm ấn giơ cao
          P.nA = 0.36 + 0.04 * b; P.nE = 0.72 - 0.03 * b;
          P.fA = 1.25 + 0.04 * b; P.fE = 1.15;
          P.grip = -0.28;
          return true;
        },
        run(P, { t, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Quỷ Dạ Xoa: Bước lướt săn mồi hạ trọng tâm thấp, lưỡi Katana xuôi ra sau chuẩn bị trảm
          const c = Math.sin(t * 10.5);
          const s = Math.cos(t * 10.5);
          P.torso = 0.22 + 0.025 * Math.abs(c);
          P.head = -0.11;
          P.lift = -Math.abs(c) * 3.0;
          P.nT = 0.66 * c; P.nS = -0.48 - 0.40 * Math.max(0, -s);
          P.fT = -0.66 * c; P.fS = -0.48 - 0.40 * Math.max(0, s);
          P.nA = -0.68 + 0.05 * c; P.nE = 0.22; P.grip = -0.48;
          P.fA = 0.30 - 0.05 * c; P.fE = 1.14;
          return true;
        },
        punch_straight(P, { U, p, e }) {
          const s = U.stage5(p, { a: 0.18, c: 0.36, i: 0.56, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.45 - s.recover * 0.65);
          if (isQuyDaXoaSkin(e)) {
            // Quỷ Dạ Xoa [J]: Cú rút kiếm Iaido thu vai lấy đà rồi chém ngang sắc lạnh, giữ follow-through rồi thu vỏ
            P.torso = 0.04 - 0.12 * s.windup + 0.16 * ex - 0.06 * s.recover;
            P.head = -0.03;
            P.hx = -3 * s.windup + 7 * ex;
            P.lift = 2.5 * s.windup - 3 * ex;
            P.nA = U.lerp(-0.48 - 0.18 * s.windup, 1.24, ex);
            P.nE = U.lerp(1.16, 0.10, ex);
            P.grip = U.lerp(-0.92, -0.18, ex);
            P.fA = 0.26 - 0.08 * ex; P.fE = 1.15;
            P.nT = U.lerp(0.42, 0.56, ex); P.nS = U.lerp(-0.52, -0.66, ex);
            P.fT = -0.46; P.fS = 0.16;
            return true;
          }
          // Chém ngang thanh Kiếm Xu rực lửa từ sau vút qua trước
          P.torso = 0.08 - 0.18 * s.windup + 0.20 * ex;
          P.hx = -3 * s.windup + 7 * ex;
          P.nA = U.lerp(1.48, -0.32, ex);
          P.nE = U.lerp(0.82, 0.08, ex);
          P.grip = U.lerp(0.25, -0.65, ex);
          P.fA = U.lerp(1.32, 0.85, ex); P.fE = 1.05;
          P.nT = 0.65; P.nS = -0.78; P.fT = -0.58; P.fS = 0.22;
          return true;
        },
        punch_hook(P, { U, p, e }) {
          const s = U.stage5(p, { a: 0.18, c: 0.36, i: 0.58, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.65);
          if (isQuyDaXoaSkin(e)) {
            // Quỷ Dạ Xoa [J->J]: Giơ cao Katana trên đỉnh vai lấy lực -> chém bổ chéo Kesa-giri cực nặng dìm gối
            P.torso = -0.06 * s.windup + 0.22 * ex - 0.08 * s.recover;
            P.head = -0.02 + 0.06 * ex;
            P.hx = -2 * s.windup + 8 * ex;
            P.lift = -3 * s.windup + 6 * ex;
            P.nA = U.lerp(1.88, -0.34, ex);
            P.nE = U.lerp(0.48, 0.14, ex);
            P.grip = U.lerp(0.32, -0.70, ex);
            P.fA = U.lerp(0.55, 0.22, ex); P.fE = 1.12;
            P.nT = U.lerp(0.46, 0.64, ex); P.nS = U.lerp(-0.54, -0.74, ex);
            P.fT = -0.50; P.fS = 0.18;
            return true;
          }
          // Múa kiếm xoay chéo nghịch tay + tay trái tung bùa
          P.torso = 0.12 - 0.20 * s.windup + 0.18 * ex;
          P.nA = U.lerp(-0.45, 1.55, ex);
          P.nE = U.lerp(0.45, 0.12, ex);
          P.grip = U.lerp(-0.55, 0.35, ex);
          P.fA = 1.28; P.fE = 0.55;
          P.nT = 0.72; P.nS = -0.84; P.fT = -0.62; P.fS = 0.24;
          return true;
        },
        kick_push(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Quỷ Dạ Xoa [K]: Co gối lấy đà -> Đạp thẳng tống xung kích dung nham đầy uy lực
          const s = U.stage5(p, { a: 0.20, c: 0.38, i: 0.58, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.45 - s.recover * 0.68);
          P.torso = 0.08 * s.windup - 0.22 * ex;
          P.head = 0.04 * ex;
          P.hx = -2 * s.windup + 6 * ex;
          P.lift = 2 * s.windup - 3 * ex;
          P.nT = U.lerp(0.88 * s.windup, 1.56, ex);
          P.nS = U.lerp(-1.45 * s.windup, 0.02, ex);
          P.nF = -0.22 * ex;
          P.fT = -0.34; P.fS = 0.14;
          P.nA = U.lerp(-0.28, -0.45, ex); P.nE = 0.92; P.grip = -0.78;
          P.fA = U.lerp(0.32, 0.85, ex); P.fE = U.lerp(1.10, 0.52, ex);
          return true;
        },
        uppercut(P, { U, p, e }) {
          const s = U.stage5(p, { a: 0.18, c: 0.36, i: 0.56, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.5 - s.recover * 0.65);
          if (isQuyDaXoaSkin(e)) {
            // Gyaku-kesa: Hất ngược kiếm từ bao hông lên thanh thoát, dáng đứng vững chãi
            P.torso = 0.06 - 0.11 * ex; P.lift = -4 * ex;
            P.nA = U.lerp(-0.42, 1.88, ex); P.nE = U.lerp(0.76, 0.12, ex);
            P.grip = U.lerp(-0.45, -0.18, ex);
            P.fA = 0.28; P.fE = 1.06;
            P.nT = 0.56; P.nS = -0.66; P.fT = -0.40; P.fS = 0.14;
            return true;
          }
          // Hất Kiếm Xu từ thấp chém vút lên trời mở vòng tròn lửa
          P.torso = -0.14 * ex; P.lift = -10 * ex;
          P.nA = U.lerp(-0.55, 2.35, ex); P.nE = U.lerp(0.95, 0.08, ex);
          P.grip = U.lerp(0.3, -0.4, ex);
          P.fA = 1.15; P.fE = 0.65;
          P.nT = 0.85; P.nS = -1.0; P.fT = -0.52; P.fS = 0.18;
          return true;
        },
        kick_roundhouse(P, { U, p, e }) {
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.58, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          if (isQuyDaXoaSkin(e)) {
            // Quỷ Dạ Xoa [K->K]: Xoay hông nặng quét cước vòng lửa quật ngang kết hợp vung kiếm giữ thăng bằng
            P.torso = U.lerp(0.14 * s.windup, -0.26, ex);
            P.head = -0.04;
            P.hx = -3 * s.windup + 5 * ex;
            P.lift = 3 * s.windup - 7 * ex;
            P.nT = U.lerp(0.54, 1.82, ex); P.nS = U.lerp(-1.25, 0.04, ex); P.nF = -0.28 * ex;
            P.fT = -0.36; P.fS = 0.14;
            P.nA = U.lerp(-0.34, 1.32, ex); P.nE = U.lerp(0.95, 0.18, ex); P.grip = U.lerp(-0.72, -0.25, ex);
            P.fA = U.lerp(0.26, -0.42, ex); P.fE = 0.96;
            return true;
          }
          // Xoay người vung cả Kiếm Xu lẫn tà áo bào đỏ quét ngang
          P.torso = U.lerp(0.24 * s.windup, -0.34, ex);
          P.lift = 4 * s.windup - 9 * ex;
          P.nT = U.lerp(0.65, 1.98, ex); P.nS = U.lerp(-1.45, 0.04, ex);
          P.fT = -0.38; P.fS = 0.16;
          P.nA = U.lerp(0.2, 1.38, ex); P.nE = 0.18; P.grip = -0.45;
          P.fA = -0.65 * ex; P.fE = 0.4;
          return true;
        },
        counter_hand_strike(P, { U, p, e }) {
          const s = U.stage5(p, { a: 0.16, c: 0.34, i: 0.54, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.52 - s.recover * 0.65);
          if (isQuyDaXoaSkin(e)) {
            // Quỷ Vương Phản Trảm (U+J): Hạ gối nén Iaijutsu rồi bùng nổ vung Katana xé chữ X + vuốt quỷ
            P.torso = U.lerp(0.28, -0.10, ex); P.lift = U.lerp(6, -5, ex); P.hx = -2 * s.windup + 8 * ex;
            P.nA = U.lerp(-0.68, 1.48, ex); P.nE = U.lerp(1.26, 0.06, ex); P.grip = U.lerp(-0.95, -0.18, ex);
            P.fA = U.lerp(0.28, 1.54, ex); P.fE = U.lerp(1.16, 0.32, ex);
            P.nT = U.lerp(0.58, 0.72, ex); P.nS = U.lerp(-0.70, -0.82, ex); P.fT = -0.56; P.fS = 0.20;
            return true;
          }
          // Rút Kiếm Xu đâm xuyên kết ấn triệu hồi
          P.torso = 0.22 * ex; P.hx = 8 * ex;
          P.nA = U.lerp(-0.58, 1.32, ex); P.nE = U.lerp(1.25, 0.02, ex); P.grip = -0.42;
          P.fA = 1.65; P.fE = 0.42;
          P.nT = 0.88; P.nS = -0.94; P.fT = -0.74; P.fS = 0.22;
          return true;
        },
        counter_leg_strike(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Quỷ Luân Hồi Cước (U+K): Đá xoay ngang trời phóng Xích Hỏa Luân kết hợp chém cân bằng
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.60, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.50 - s.recover * 0.65);
          P.torso = U.lerp(0.18, -0.36, ex);
          P.head = -0.05;
          P.lift = U.lerp(3, -11, ex); P.hx = 6 * ex;
          P.nT = U.lerp(0.48, 1.84, ex); P.nS = U.lerp(-1.18, 0.04, ex); P.nF = -0.38 * ex;
          P.fT = -0.40; P.fS = 0.15;
          P.nA = U.lerp(-0.36, 1.42, ex); P.nE = 0.16; P.grip = U.lerp(-0.72, -0.20, ex);
          P.fA = U.lerp(0.28, -0.66, ex); P.fE = 0.74;
          return true;
        },
        dodge(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Quỷ Ảnh Thuấn Bộ (L): Hạ thân cực thấp xé tà khí, tay giữ chuôi Katana tra bao, tay trước che nửa mặt nạ Dạ Xoa
          const w = U.beat(p, 0.04, 0.96, 0.32);
          P.torso = U.lerp(0.18, 0.48, w);
          P.head = -0.24 * w;
          P.lift = 8 * w;
          P.hx = 6 * w;
          P.nT = U.lerp(0.56, 1.02, w); P.nS = U.lerp(-0.78, -1.46, w);
          P.fT = U.lerp(-0.48, -0.84, w); P.fS = 0.30;
          P.nA = U.lerp(-0.26, -0.66, w); P.nE = U.lerp(0.95, 1.34, w); P.grip = -0.94;
          P.fA = U.lerp(0.28, 1.12, w); P.fE = 1.50;
          return true;
        },
        elbow_strike(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // S+J Quỷ Dạ Xoa: Thu khuỷu lấy lực -> Thúc chuôi Katana & cùi chỏ phá giáp đầy uy lực
          const s = U.stage5(p, { a: 0.18, c: 0.36, i: 0.56, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.65);
          P.torso = 0.10 - 0.10 * s.windup + 0.24 * ex;
          P.hx = -3 * s.windup + 8 * ex;
          P.lift = 3 * s.windup - 3 * ex;
          P.nA = U.lerp(-0.46, 1.24, ex); P.nE = U.lerp(1.22, -1.62, ex); P.grip = -0.84;
          P.fA = U.lerp(0.32, 0.56, ex); P.fE = 1.28;
          P.nT = U.lerp(0.50, 0.68, ex); P.nS = -0.76; P.fT = -0.54; P.fS = 0.18;
          return true;
        },
        wk(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // W+K Quỷ Dạ Xoa: Bật nhảy lấy thế bổ dọc Sky Rend kết hợp đạp cước giáng xuống mặt đất
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.68);
          P.torso = U.lerp(0.14 * s.windup, -0.22, ex);
          P.lift = 3 * s.windup - 11 * ex;
          P.hx = 5 * ex;
          P.nT = U.lerp(0.46, 1.62, ex); P.nS = U.lerp(-1.24, 0.02, ex); P.nF = 0.34 * ex;
          P.fT = -0.44; P.fS = 0.16;
          P.nA = U.lerp(1.75, -0.42, ex); P.nE = U.lerp(0.42, 0.16, ex); P.grip = U.lerp(0.28, -0.55, ex);
          P.fA = 0.36; P.fE = 1.08;
          return true;
        },
        air_punch(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Space+J Quỷ Dạ Xoa: Không Trung Quỷ Trảm — chém xéo gọn giữa không trung
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.45 - s.recover * 0.64);
          P.torso = U.lerp(0.06, 0.26, ex);
          P.head = -0.06;
          P.nT = 0.62; P.nS = -0.92; P.fT = -0.32; P.fS = -0.42;
          P.nA = U.lerp(1.62, -0.32, ex); P.nE = U.lerp(0.42, 0.14, ex); P.grip = U.lerp(0.24, -0.60, ex);
          P.fA = 0.28; P.fE = 1.15;
          return true;
        },
        flying_kick(P, { U, p, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Space+K Quỷ Dạ Xoa: Không Trảm Quỷ Ảnh — lao vút vừa phi cước vừa vung Katana theo đường xé gió
          const s = U.stage5(p, { a: 0.15, c: 0.34, i: 0.62, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.42 - s.recover * 0.65);
          P.torso = U.lerp(0.10, -0.30, ex);
          P.head = 0.08 * ex;
          P.nT = U.lerp(0.55, 1.54, ex); P.nS = U.lerp(-1.25, 0.04, ex); P.nF = 0.32 * ex;
          P.fT = -0.58; P.fS = -0.54;
          P.nA = U.lerp(-0.35, 1.28, ex); P.nE = 0.20; P.grip = -0.36;
          P.fA = -0.55 * ex; P.fE = 0.72;
          return true;
        },
        ultimate_precision(P, { U, p, e }) {
          if (isQuyDaXoaSkin(e)) {
            if (p < 0.16) {
              // Giai đoạn A — Awakening: Hạ trọng tâm, cúi nhẹ đầu, tay siết chuôi kiếm mở Hỏa Ngục
              const k = U.easeOut(Math.min(1, p / 0.16));
              P.torso = U.lerp(0.03, 0.18, k);
              P.head = U.lerp(-0.02, 0.12, k);
              P.lift = U.lerp(0, 6, k);
              P.nA = U.lerp(-0.26, -0.58, k);
              P.nE = U.lerp(0.94, 1.28, k);
              P.grip = U.lerp(-0.78, -0.96, k);
              P.fA = 0.32; P.fE = 1.22;
              P.nT = 0.48; P.nS = -0.58; P.fT = -0.40; P.fS = 0.16;
              return true;
            }
            if (p >= 0.72) {
              // Giai đoạn D — Aftermath (Nōtō): Đứng thẳng uy quyền, từ từ tra Katana vào bao trong lúc vạn trảm kích nổ!
              const k = U.easeOut(Math.min(1, (p - 0.72) / 0.20));
              P.torso = U.lerp(0.10, 0.02, k);
              P.head = U.lerp(-0.02, 0.03, k);
              P.lift = U.lerp(-2, 0, k);
              P.nA = U.lerp(0.95, -0.32, k);
              P.nE = U.lerp(0.24, 1.24, k);
              P.grip = U.lerp(-0.28, -1.0, k);
              P.fA = U.lerp(0.36, 0.30, k);
              P.fE = 1.18;
              P.nT = 0.30; P.nS = -0.36;
              P.fT = -0.24; P.fS = 0.09;
              return true;
            }
            // Giai đoạn B-C — Infernal Domain Strikes: 3 nhát Iaido dứt khoát có độ nặng riêng biệt
            const beat = ((p - 0.16) / 0.56) * 3;
            const local = beat - Math.floor(beat);
            const swing = Math.sin(local * Math.PI);
            const stepIdx = Math.min(2, Math.floor(beat));
            const alt = stepIdx % 2 === 0 ? 1 : -1;
            P.torso = 0.06 + (stepIdx === 1 ? 0.14 : 0.09) * swing;
            P.head = -0.04;
            P.hx = 5 * swing;
            P.lift = -3.5 * swing;
            P.nA = 0.38 + alt * 1.06 * swing; P.nE = 0.20 + 0.36 * (1 - swing);
            P.grip = -0.36 + alt * 0.32 * swing;
            P.fA = 0.28; P.fE = 1.12;
            P.nT = 0.48; P.nS = -0.56;
            P.fT = -0.40; P.fS = 0.14;
            return true;
          }
          // Múa kiếm xu luân hồi liên hoàn trong bão lửa
          const s = U.stage5(p, { a: 0.12, c: 0.28, i: 0.72, f: 0.88 });
          const spinWave = Math.sin(p * Math.PI * 6);
          P.torso = 0.18 * spinWave;
          P.lift = -12 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
          P.nA = 0.85 + 1.35 * spinWave; P.nE = 0.24; P.grip = -0.4 + 0.5 * spinWave;
          P.fA = 1.45 - 0.6 * spinWave; P.fE = 0.55;
          P.nT = 0.65 + 0.45 * Math.abs(spinWave); P.nS = -0.75;
          P.fT = -0.65; P.fS = 0.25;
          return true;
        },
        victory_quydaxoa(P, { U, p, t, e }) {
          if (!isQuyDaXoaSkin(e)) return false;
          // Pha 1 (0 -> 0.16): Đứng bất động đầy áp đảo, đầu hơi cúi, sát khí bao trùm
          // Pha 2 (0.16 -> 0.32): Từ từ ngẩng đầu nhìn thẳng đầy uy quyền rồi giơ cao Katana tích tụ hỏa ngục
          // Pha 3 (0.32 -> 0.42): Bổ dọc cắm thẳng lưỡi Katana sâu xuống mặt đất -> nứt dung nham + Cổng Địa Ngục
          // Pha 4 (0.42 -> 1.00): Chống tay lên chuôi kiếm hiên ngang giữa biển lửa, bầy quỷ trồi lên rồi tan biến
          if (p < 0.16) {
            const k = U.easeOut(Math.min(1, p / 0.10));
            P.torso = U.lerp(0.08, 0.05, k);
            P.head = U.lerp(0.08, 0.12, k);
            P.lift = U.lerp(-2, 0, k);
            P.nA = U.lerp(-0.18, -0.24, k);
            P.nE = U.lerp(0.95, 0.90, k);
            P.grip = U.lerp(-0.85, -0.76, k);
            P.fA = 0.26; P.fE = 1.15;
            P.nT = 0.42; P.nS = -0.50; P.fT = -0.34; P.fS = 0.14;
            return true;
          }
          if (p < 0.32) {
            const k = U.easeOut((p - 0.16) / 0.16);
            P.torso = U.lerp(0.05, -0.07, k);
            P.head = U.lerp(0.12, -0.08, k);
            P.lift = U.lerp(0, 3, k);
            P.nA = U.lerp(-0.24, -1.94, k);
            P.nE = U.lerp(0.90, 0.52, k);
            P.grip = U.lerp(-0.76, 2.88, k);
            P.fA = 0.26; P.fE = 1.15;
            P.nT = 0.45; P.nS = -0.54; P.fT = -0.36; P.fS = 0.14;
            return true;
          }
          if (p < 0.42) {
            const k = U.easeInCubic((p - 0.32) / 0.10);
            P.torso = U.lerp(-0.07, 0.14, k);
            P.head = U.lerp(-0.08, 0.08, k);
            P.lift = U.lerp(3, -6, k);
            P.nA = U.lerp(-1.94, 0.22, k);
            P.nE = U.lerp(0.52, 0.34, k);
            P.grip = U.lerp(2.88, -1.90, k);
            P.fA = 0.22; P.fE = 1.10;
            P.nT = U.lerp(0.45, 0.58, k); P.nS = U.lerp(-0.54, -0.66, k);
            P.fT = -0.44; P.fS = 0.18;
            return true;
          }
          const b = Math.sin(t * 2.1) * 0.012;
          P.torso = 0.12 + b;
          P.head = -0.02 + b * 0.5;
          P.lift = -6 + b * 8;
          P.nA = 0.22 - b * 0.4; P.nE = 0.34; P.grip = -1.90 - b * 0.6;
          P.fA = 0.24; P.fE = 1.12;
          P.nT = 0.58; P.nS = -0.66; P.fT = -0.44; P.fS = 0.18;
          return true;
        }
      },
      emitSkillVFX(e, st, prevP, p, fx) {
        const cross = (t) => prevP < t && p >= t;
        const dir = e.facing || 1;
        const gx = e.x || 0, gy = e.y || 580;
        const isVoid = isThanTrungSkin(e);
        const isOni = isQuyDaXoaSkin(e);
        const slashOpts = isVoid ? { theme: 'void' } : null;
        if (st === 'dodge' && cross(0.06)) {
          if (isOni) {
            fx.createOniShadowStep?.(gx, gy, dir);
            fx.createOniInfernalSlash?.(gx, gy - 58, dir, -0.32, 92, false, 'light');
            window.audioManager?.playOniShadowStep?.();
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx, gy - 50, dir, 0.2, 54, slashOpts);
          }
          if (isVoid) {
            if (typeof fx.createThanTrungCursedMoon === 'function') fx.createThanTrungCursedMoon(gx, gy, 76, false);
            if (typeof fx.createThanTrungCrowFlock === 'function') fx.createThanTrungCrowFlock(gx, gy - 55, dir, 0.9);
          }
          fx.createHitSparks(gx, gy - 45, isOni ? 12 : 9, true);
        } else if ((st === 'punch_straight' || st === 'punch_hook' || st === 'elbow_strike') && cross(0.32)) {
          if (isOni) {
            if (st === 'punch_straight') {
              fx.createOniInfernalSlash?.(gx + dir * 44, gy - 66, dir, 0.16, 108, false, 'light');
              window.audioManager?.playOniBladeSlash?.('light');
            } else if (st === 'punch_hook') {
              fx.createOniAbyssalCleave?.(gx + dir * 24, gy, dir, 1.05);
              window.audioManager?.playOniBladeSlash?.('heavy');
            } else if (st === 'elbow_strike') {
              fx.createOniGuardBreakerBurst?.(gx + dir * 32, gy - 62, dir, 1.06);
              window.audioManager?.playOniInfernalImpact?.('heavy');
            }
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx + dir * 48, gy - 68, dir, st === 'punch_hook' ? -0.32 : 0.18, 72, slashOpts);
          }
          if (isVoid) {
            if (typeof fx.createDimensionalSlash === 'function') {
              fx.createDimensionalSlash(gx + dir * 64, gy - 68, st === 'punch_hook' ? -0.45 : 0.22, 130, '#9333ea', { darkCore: true, width: 5.5 });
            }
            if (st === 'punch_hook' && typeof fx.createThanTrungCrowFlock === 'function') {
              fx.createThanTrungCrowFlock(gx + dir * 45, gy - 68, dir, 0.92);
            }
          }
        } else if (st === 'uppercut' && cross(0.32)) {
          if (isOni && typeof fx.createOniDemonUppercutHand === 'function') {
            fx.createOniDemonUppercutHand(gx + dir * 56, gy, dir, 1.15);
            fx.createOniKatanaSmear?.(gx + dir * 42, gy - 72, dir, -0.62, 114, false);
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx + dir * 52, gy - 72, dir, -0.55, 86, slashOpts);
          }
          if (isVoid) {
            if (typeof fx.createDimensionalSlash === 'function') {
              fx.createDimensionalSlash(gx + dir * 68, gy - 72, -0.62 * dir, 155, '#a855f7', { darkCore: true, width: 6.2 });
            }
            if (typeof fx.createThanTrungCrowFlock === 'function') {
              fx.createThanTrungCrowFlock(gx + dir * 48, gy - 70, dir, 1.05);
            }
          }
          fx.createHitSparks(gx + dir * 54, gy - 70, 10, true);
        } else if (st === 'kick_sweep' && cross(0.30)) {
          if (isOni && typeof fx.createOniDemonPushHand === 'function') {
            fx.createOniDemonPushHand(gx + dir * 32, gy - 58, dir, 1.15);
          }
          fx.createHitSparks(gx + dir * 54, gy - 54, 10, true);
        } else if (st === 'air_punch' && cross(0.28)) {
          if (isOni) {
            fx.createOniInfernalSlash?.(gx + dir * 42, gy - 66, dir, 0.42, 98, false, 'light');
            window.audioManager?.playOniBladeSlash?.('light');
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx + dir * 44, gy - 66, dir, 0.35, 72, slashOpts);
          }
          fx.createHitSparks(gx + dir * 40, gy - 62, 8, true);
        } else if (st === 'flying_kick' && cross(0.26)) {
          if (isOni && typeof fx.createOniDemonAerialSlash === 'function') {
            fx.createOniDemonAerialSlash(gx + dir * 32, gy - 68, dir, 1.18);
            window.audioManager?.playOniBladeSlash?.('heavy');
          }
          fx.createHitSparks(gx + dir * 42, gy - 64, 9, true);
        } else if ((st === 'kick_push' || st === 'kick_roundhouse' || st === 'wk') && cross(0.34)) {
          if (isOni) {
            const isWkVariant = (st === 'wk' || e._moveVariant === 'wk');
            if (isWkVariant) {
              fx.createOniSkyRend?.(gx + dir * 22, gy, dir, 1.10);
              window.audioManager?.playOniBladeSlash?.('heavy');
              window.audioManager?.playOniInfernalImpact?.('medium');
            } else if (st === 'kick_roundhouse') {
              fx.createOniHellfireSweep?.(gx + dir * 24, gy, dir, 118);
              window.audioManager?.playOniBladeSlash?.('sweep');
            } else {
              fx.createOniInfernalThrust?.(gx + dir * 34, gy - 62, dir, 1.05);
              window.audioManager?.playOniInfernalImpact?.('medium');
            }
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx + dir * 52, gy - 72, dir, -0.55, 86, slashOpts);
          }
          if (isVoid) {
            if (typeof fx.createDimensionalSlash === 'function') {
              fx.createDimensionalSlash(gx + dir * 68, gy - 72, -0.62 * dir, 155, '#a855f7', { darkCore: true, width: 6.2 });
            }
            if (typeof fx.createThanTrungCrowFlock === 'function') {
              fx.createThanTrungCrowFlock(gx + dir * 48, gy - 70, dir, 1.05);
            }
          }
          fx.createHitSparks(gx + dir * 54, gy - 70, 10, true);
        } else if ((st === 'counter_hand_strike' || st === 'counter_leg_strike' || st === 'boss_riposte') && cross(0.28)) {
          if (isOni) {
            if (st === 'counter_leg_strike') {
              fx.createOniHellWheel?.(gx + dir * 32, gy, dir, 108);
              fx.createOniDemonAerialSlash?.(gx + dir * 42, gy - 64, dir, 1.18);
            } else {
              fx.createOniDemonCrossClaw?.(gx + dir * 56, gy, dir, 1.12);
              fx.createOniInfernalSlash?.(gx + dir * 52, gy - 66, dir, 0.08, 124, false, 'heavy');
            }
            window.audioManager?.playOniBladeSlash?.('counter');
          } else if (typeof fx.createFlameCoinSlash === 'function') {
            fx.createFlameCoinSlash(gx + dir * 56, gy - 66, dir, 0, 95, slashOpts);
          }
          if (isVoid) {
            if (typeof fx.createDimensionalSlash === 'function') {
              fx.createDimensionalSlash(gx + dir * 62, gy - 66, -0.35, 175, '#9333ea', { darkCore: true, width: 6.8 });
            }
            if (typeof fx.createThanTrungCrowFlock === 'function') {
              fx.createThanTrungCrowFlock(gx + dir * 48, gy - 66, dir, 1.15);
            }
          }
          fx.createShockRing(gx + dir * 40, gy, isVoid ? '#9333ea' : '#dc2626');
        } else if (st === 'ultimate_precision') {
          if (isOni && cross(0.02)) {
            fx.triggerOniInfernalDomain?.('ultimate', 2.45);
            fx.createGroundCrack?.(gx, gy, 72, '#dc2626');
            window.audioManager?.playOniInfernalRumble?.();
            window.game?.triggerCamPunch?.(1.06, 0.22, gx, gy);
          }
          if (cross(0.05) && isVoid && typeof fx.createThanTrungCursedMoon === 'function') {
            fx.createThanTrungCursedMoon(gx + dir * 65, gy, 148, true);
          }
          if (isOni && cross(0.73)) {
            fx.createShockRing(gx + dir * 18, gy - 52, '#facc15');
            window.audioManager?.playOniSheathClick?.();
            if (typeof fx.addFloatingText === 'function') {
              fx.addFloatingText('🗡️ TRA KIẾM...', gx, gy - 125, 'ultimate');
            }
          }
          if (!isOni && (cross(0.15) || cross(0.45) || cross(0.75))) {
            if (typeof fx.createFlameCoinSlash === 'function') {
              fx.createFlameCoinSlash(gx + dir * 56, gy - 72, dir, (p - 0.5) * 1.4, 118, slashOpts);
            }
            if (isVoid && typeof fx.createDimensionalSlash === 'function') {
              const baseX = gx + dir * 75;
              const baseY = gy - 72;
              fx.createDimensionalSlash(baseX, baseY, (p - 0.5) * 1.8, 250, '#9333ea', { darkCore: true, width: 7.5 });
              fx.createDimensionalSlash(baseX + dir * 24, baseY - 14, -(p - 0.5) * 1.6 - 0.65, 220, '#a855f7', { darkCore: true, width: 6.8 });
            }
          }
        } else if (st === 'victory_quydaxoa' && isOni) {
          if (cross(0.02)) {
            fx.triggerOniInfernalDomain?.('victory', 5.2);
            window.audioManager?.playOniInfernalRumble?.();
          }
          if (cross(0.18)) {
            fx.createOniHellGateSummon?.(gx - dir * 18, gy, dir);
          }
          if (cross(0.41)) {
            if (typeof fx.triggerOniCrimsonScreen === 'function') {
              fx.triggerOniCrimsonScreen(0.50);
            }
            if (typeof fx.triggerFlash === 'function') {
              fx.triggerFlash('#ef4444', 0.36);
            }
            if (typeof fx.triggerScreenShake === 'function') {
              fx.triggerScreenShake(12, 0.34);
            }
            if (typeof fx.createGroundCrack === 'function') {
              fx.createGroundCrack(gx + dir * 24, gy, 96, '#dc2626');
            }
            window.audioManager?.playOniVictoryRoar?.();
          }
          if (cross(0.50)) {
            if (typeof fx.createOniVictoryDemons === 'function') {
              fx.createOniVictoryDemons(gx, gy, dir);
            }
            if (typeof fx.addFloatingText === 'function') {
              fx.addFloatingText('👹 QUỶ DẠ XOA — CHÚA TỂ HỎA NGỤC!', gx, gy - 148, 'ultimate');
            }
          }
        }
      }
    },

    // =========================================================================
    // 5. NỘI TẠI THỰC CHIẾN (THIÊU ĐỐT & TRIỆU HỒI HỎA ÂM BINH)
    // =========================================================================
    passives: {
      onApply(player) {
        player.passive_nghiepHoaKiemXu = true;
        player.passive_trieuHoiAmBinh = true;
        player.passive_taThuatPhanPhe = true;
        player.passive_huyetAnHapTinh = true;
        player.incomingDamageMul = 1.10;
        player._summonedFiends = [];
        player._thienKhanhHitSeq = 0;
        player._fiendSummonFlashTimer = 0;
        player._fiendSummonCd = 0;
        player._hapTinhHealCd = 0;
      },
      onUpdate(player, dt, enemies) {
        if (player._fiendSummonCd > 0) player._fiendSummonCd = Math.max(0, player._fiendSummonCd - dt);
        if (player._fiendSummonFlashTimer > 0) player._fiendSummonFlashTimer = Math.max(0, player._fiendSummonFlashTimer - dt);
        if (player._hapTinhHealCd > 0) player._hapTinhHealCd = Math.max(0, player._hapTinhHealCd - dt);
        if (isQuyDaXoaSkin(player) && !player.isDead) {
          const isDashing = player.state === 'run' || (player.state === 'walk' && Math.abs(player.vx || 0) > 250);
          if (isDashing && (player.z || 0) === 0 && window.effectManager) {
            player._oniRunFxTimer = (player._oniRunFxTimer || 0) - dt;
            if (player._oniRunFxTimer <= 0) {
              player._oniRunFxTimer = 0.08;
              window.effectManager.addGhostTrail(player, 'rgba(220, 38, 38, 0.62)');
              window.effectManager.createOniRunEmber?.(player.x, player.y || 580, player.facing || 1);
            }
          } else {
            player._oniRunFxTimer = 0;
            if (player.state === 'idle' && (player.z || 0) === 0 && window.effectManager && typeof window.effectManager._pushOniParticle === 'function') {
              player._oniIdleEmberTimer = (player._oniIdleEmberTimer || 0) - dt;
              if (player._oniIdleEmberTimer <= 0) {
                player._oniIdleEmberTimer = 0.36;
                window.effectManager._pushOniParticle({
                  x: (player.x || 0) + (Math.random() - 0.5) * 44,
                  y: (player.y || 580) - 8 - Math.random() * 68,
                  vx: (Math.random() - 0.5) * 0.6,
                  vy: -0.9 - Math.random() * 1.1,
                  size: 1.8 + Math.random() * 1.8,
                  color: Math.random() > 0.35 ? '#ea580c' : '#fef08a',
                  alpha: 0.85,
                  life: 0.45,
                  maxLife: 0.45,
                  gravity: -0.02
                });
              }
            }
          }
        }
        updateFiends(player, dt, enemies);
      },
      onDodge(player) {
        // Bùa lửa nổ nhẹ quanh chỗ cũ khi né [L], đốt cháy địch áp sát
        const enemies = getFiendTargets(player);
        for (const e of enemies) {
          if (Math.hypot(e.x - player.x, (e.y - player.y) * 1.35) <= 135) {
            igniteTarget(player, e, 12, 3.0);
          }
        }
        if (isQuyDaXoaSkin(player) && window.effectManager) {
          window.effectManager.createOniShadowStep?.(player.x, player.y || 580, player.facing || 1);
          window.effectManager.addGhostTrail(player, 'rgba(220, 38, 38, 0.72)');
          window.effectManager.addFloatingText?.('👹 QUỶ ẢNH THUẤN BỘ!', player.x, (player.y || 580) - 145, 'dodge');
        } else if (isThanTrungSkin(player) && window.effectManager) {
          if (typeof window.effectManager.createThanTrungCursedMoon === 'function') {
            window.effectManager.createThanTrungCursedMoon(player.x, player.y || 580, 78, false);
          }
          if (typeof window.effectManager.addFloatingText === 'function') {
            window.effectManager.addFloatingText('🪶 TÀN ẢNH QUẠ ĐEN!', player.x, (player.y || 580) - 145, 'dodge');
          }
        }
      },
      onDodgeFollowup(player, btn) {
        if (btn === 'K') {
          player.startAttack('kick_roundhouse', 0.48, 220);
        } else {
          player.startAttack('punch_hook', 0.42, 260);
        }
        if (window.effectManager) {
          if (isQuyDaXoaSkin(player)) {
            if (btn === 'K') {
              window.effectManager.createOniHellfireSweep?.(player.x + (player.facing || 1) * 28, player.y || 580, player.facing || 1, 108);
            } else {
              window.effectManager.createOniAbyssalCleave?.(player.x + (player.facing || 1) * 26, player.y || 580, player.facing || 1, 1.04);
            }
            window.audioManager?.playOniBladeSlash?.('heavy');
            window.effectManager.addFloatingText?.(btn === 'K' ? '👹 DẠ XOA TRẢM CƯỚC!' : '👹 ĐOẠN HỒN TRẢM!', player.x, (player.y || 580) - 148, 'crit');
          } else if (typeof window.effectManager.createFlameCoinSlash === 'function') {
            window.effectManager.createFlameCoinSlash(
              player.x + (player.facing || 1) * 44,
              (player.y || 580) - 64,
              player.facing || 1,
              0.15,
              78,
              isThanTrungSkin(player) ? { theme: 'void' } : null
            );
          }
        }
        return true;
      },
      onStanceSpecial(player) {
        // [W+U] Tà Sư Kết Ấn: Hồi chiêu 3.5s (trừ khi bật Không Hồi Chiêu trong Võ Đường)
        const noCd = !!(window.trainingManager && window.trainingManager.isActive && window.trainingManager.noCooldown);
        const curCd = Math.max(player._fiendSummonCd || 0, player.stanceSkillCooldown || 0);
        if (!noCd && curCd > 0) {
          if (window.uiManager && typeof window.uiManager.showToast === 'function') {
            window.uiManager.showToast(`⏳ Ấn Bùa Hỏa đang hồi (${Math.ceil(curCd)}s)!`);
          }
          return false;
        }
        player._fiendSummonCd = 3.5;
        player.stanceSkillCooldown = 3.5;
        player._fiendSummonFlashTimer = 0.55;
        if (isQuyDaXoaSkin(player) && window.effectManager) {
          window.effectManager.createOniHellGateSummon?.(player.x, player.y || 580, player.facing || 1);
          window.audioManager?.playOniInfernalRumble?.();
        } else if (isThanTrungSkin(player) && window.effectManager) {
          if (typeof window.effectManager.createThanTrungCursedMoon === 'function') {
            window.effectManager.createThanTrungCursedMoon(player.x, player.y || 580, 94, false);
          }
          if (typeof window.effectManager.createThanTrungCrowFlock === 'function') {
            window.effectManager.createThanTrungCrowFlock(player.x, (player.y || 580) - 62, player.facing || 1, 1.05);
          }
        }
        spawnTaoistFiend(player, player.x, player.y, 6.2, 22);
        if (typeof player.addEnergy === 'function') player.addEnergy(8);
        return true;
      },
      onHandCounter(defender, attacker) {
        defender._fiendSummonFlashTimer = 0.55;
        spawnTaoistFiend(defender, defender.x, defender.y, 6.5, 22);
        if (isQuyDaXoaSkin(defender) && window.effectManager) {
          const tx = attacker ? attacker.x : (defender.x + (defender.facing || 1) * 56);
          const ty = attacker ? (attacker.y || 580) : (defender.y || 580);
          window.effectManager.createOniDemonCrossClaw?.(tx, ty, defender.facing || 1, 1.18);
          window.effectManager.addFloatingText?.('👹 QUỶ VƯƠNG PHẢN TRẢM!', tx, ty - 150, 'crit');
        }
        if (attacker && !attacker.isDead) {
          igniteTarget(defender, attacker, 13, 3.5);
          attacker.stunTimer = Math.max(attacker.stunTimer || 0, 0.75);
        }
      },
      onLegCounter(defender, attacker) {
        if (attacker && !attacker.isDead) {
          igniteTarget(defender, attacker, 13, 3.5);
          attacker.slowTimer = Math.max(attacker.slowTimer || 0, 2.0);
          attacker.speedMul = Math.min(attacker.speedMul || 1, 0.45);
        }
        if (window.effectManager) {
          const tx = (attacker ? attacker.x : (defender.x + (defender.facing || 1) * 44));
          const ty = (attacker ? (attacker.y || 580) : (defender.y || 580));
          if (isQuyDaXoaSkin(defender)) {
            window.effectManager.createOniHellWheel?.(tx, ty, defender.facing || 1, 108);
            window.effectManager.createOniDemonAerialSlash?.(tx, ty - 65, defender.facing || 1, 1.18);
            window.effectManager.addFloatingText?.('👹 XÍCH HỎA QUỶ LUÂN!', tx, ty - 150, 'crit');
          } else if (typeof window.effectManager.createFlameCoinSlash === 'function') {
            window.effectManager.createFlameCoinSlash(
              defender.x + (defender.facing || 1) * 44,
              (defender.y || 580) - 65,
              defender.facing || 1,
              0.25,
              92,
              isThanTrungSkin(defender) ? { theme: 'void' } : null
            );
          }
        }
      },
      onAttackHit(attacker, defender) {
        if (!defender || defender.isDead || defender._skipPassiveTrigger) return;
        const inPvp = isPvpOnlineMatch();
        const alreadyBurning = (defender.burnTimer || 0) > 0;
        igniteTarget(attacker, defender, inPvp ? 8 : 12, inPvp ? 2.5 : 3.0);
        if (alreadyBurning) {
          triggerHapTinhSiphon(attacker, defender, inPvp ? 5 : 13, inPvp ? 3 : 5, inPvp ? 4 : 8);
        }
        // Bảo vệ tuyệt đối S+K (kick_sweep) & W+J (uppercut): không thêm hiệu ứng hoặc âm thanh mới khi đánh trúng từ 2 chiêu này
        if (isQuyDaXoaSkin(attacker) && attacker.state !== 'uppercut' && attacker.state !== 'kick_sweep') {
          const isHeavyOni = (attacker.state === 'punch_hook' || attacker.state === 'kick_roundhouse' || attacker.state === 'elbow_strike' || attacker._moveVariant === 'wk');
          window.effectManager?.createOniImpactEmber?.(defender.x, (defender.y || 580) - 62, attacker.facing || 1, isHeavyOni);
          window.audioManager?.playOniInfernalImpact?.(isHeavyOni ? 'heavy' : 'medium');
        }
        const nextSeq = ((attacker._thienKhanhHitSeq || 0) + 1);
        if (nextSeq >= 4) {
          attacker._thienKhanhHitSeq = 0;
          attacker._fiendSummonFlashTimer = 0.55;
          spawnTaoistFiend(attacker, attacker.x, attacker.y, inPvp ? 4.5 : 6.0, inPvp ? 14 : 22);
        } else {
          attacker._thienKhanhHitSeq = nextSeq;
          attacker._fiendSummonFlashTimer = 0;
        }
      }
    },

    // =========================================================================
    // 6. TUYỆT KỸ THỰC CHIẾN (ULTIMATE: HUYẾT ĐẠO LUÂN HỒI TRẢM)
    // =========================================================================
    ultimateRuntime: {
      type: 'precision',
      cinematic: {
        title: 'CHÂU NGỌC THIÊN KHÁNH',
        ult: 'HUYẾT ĐẠO LUÂN HỒI TRẢM',
        color: '#dc2626',
        accent: '#facc15',
        style: 'fire',
        duration: 1.30
      },
      execute(player, st, dt, enemies, { p, hitEnemy }) {
        const fx = window.effectManager;
        const isVoid = isThanTrungSkin(player);
        const isOni = isQuyDaXoaSkin(player);
        const step = Math.floor(p * 4);
        if (step > 0 && step <= 3 && step !== player._ultStep) {
          player._ultStep = step;
          // Mỗi nhịp của Tuyệt Kỹ gọi 1 Quạ Đen / Hỏa Âm Binh lao ra chiến đấu!
          spawnTaoistFiend(player, player.x + (step - 2) * 32, player.y, 7.0, 24);

          let target = null;
          let min = 560;
          for (const e of enemies) {
            if (!e || e.isDead) continue;
            const d = Math.hypot(e.x - player.x, (e.y - player.y) * 1.4);
            if (d < min) { min = d; target = e; }
          }
          if (target) {
            if (isOni) {
              // Quỷ Dạ Xoa (CHUẨN 100% NON-P2W): Giữ nguyên tầm 560, vị trí lướt, sát thương 64/82 & thiêu đốt y hệt bản gốc;
              // nâng cấp trình diễn Infernal Domain + nhát chém phân tầng lửa dung nham & ghim dấu trảm chờ nổ lúc tra kiếm!
              const dir = player.facing || 1;
              if (fx) {
                fx.addGhostTrail(player, 'rgba(220, 38, 38, 0.85)');
                if (step === 2 && typeof fx.createOniAbyssalCleave === 'function') {
                  fx.createOniAbyssalCleave(target.x - dir * 16, target.y || 580, dir, 1.18);
                } else if (typeof fx.createOniInfernalSlash === 'function') {
                  const airAng = step === 1 ? -0.38 : -0.06;
                  fx.createOniInfernalSlash(target.x - dir * 18, (target.y || 580) - 66, dir, airAng, 122, step === 3, 'heavy');
                }
                if (typeof fx.createOniPinnedSlash === 'function') {
                  const ang = step === 1 ? -0.48 : (step === 2 ? 0.52 : -0.18);
                  fx.createOniPinnedSlash(target, dir, ang, step);
                }
                fx.createShockRing(target.x, target.y, '#ef4444');
                window.audioManager?.playOniBladeSlash?.('heavy');
              }
              const maxW = window.stageManager ? window.stageManager.stageWidth - 30 : 2570;
              player.x = Math.max(30, Math.min(maxW, target.x - dir * 62));
              player.y = target.y;
              hitEnemy(target, isPvpOnlineMatch() ? 64 : 82, 10, false);
              igniteTarget(player, target, isPvpOnlineMatch() ? 8 : 13, 3.2);
            } else {
              if (fx) {
                fx.addGhostTrail(player, isVoid ? 'rgba(147, 51, 234, 0.85)' : 'rgba(220, 38, 38, 0.85)');
                if (typeof fx.createFlameCoinSlash === 'function') {
                  fx.createFlameCoinSlash(target.x, (target.y || 580) - 60, player.facing || 1, (step % 2 ? 0.35 : -0.35), 110, isVoid ? { theme: 'void' } : null);
                }
                if (isVoid && typeof fx.createDimensionalSlash === 'function') {
                  const ty = (target.y || 580) - 62;
                  fx.createDimensionalSlash(target.x, ty, -0.52 + (step - 1) * 0.25, 250, '#9333ea', { darkCore: true, width: 7.5 });
                  fx.createDimensionalSlash(target.x + 12, ty - 14, 0.72 - (step - 1) * 0.2, 230, '#a855f7', { darkCore: true, width: 7.0 });
                  fx.createDimensionalSlash(target.x - 10, ty + 8, (step % 2 ? 1.38 : -1.32), 205, '#7c3aed', { darkCore: true, width: 6.4 });
                }
                if (isVoid && typeof fx.createThanTrungCrowFlock === 'function') {
                  fx.createThanTrungCrowFlock(target.x, (target.y || 580) - 64, player.facing || 1, 1.25);
                }
                fx.createShockRing(target.x, target.y, isVoid ? '#9333ea' : '#f97316');
              }
              const maxW = window.stageManager ? window.stageManager.stageWidth - 30 : 2570;
              player.x = Math.max(30, Math.min(maxW, target.x - (player.facing || 1) * 62));
              player.y = target.y;
              hitEnemy(target, isPvpOnlineMatch() ? 64 : 82, 10, false);
              igniteTarget(player, target, isPvpOnlineMatch() ? 8 : 13, 3.2);
            }
          } else if (isVoid && fx && typeof fx.createDimensionalSlash === 'function') {
            const cx = player.x + (player.facing || 1) * 110;
            const cy = (player.y || 580) - 68;
            fx.createDimensionalSlash(cx, cy, (step % 2 ? 0.55 : -0.55), 255, '#9333ea', { darkCore: true, width: 7.4 });
            fx.createDimensionalSlash(cx + (player.facing || 1) * 35, cy - 16, (step % 2 ? -0.9 : 0.9), 225, '#a855f7', { darkCore: true, width: 6.8 });
            if (typeof fx.createThanTrungCrowFlock === 'function') {
              fx.createThanTrungCrowFlock(cx, cy, player.facing || 1, 1.2);
            }
          } else if (isOni && fx) {
            const dir = player.facing || 1;
            if (step === 2 && typeof fx.createOniAbyssalCleave === 'function') {
              fx.createOniAbyssalCleave(player.x + dir * 48, player.y || 580, dir, 1.15);
            } else if (typeof fx.createOniInfernalSlash === 'function') {
              fx.createOniInfernalSlash(player.x + dir * 58, (player.y || 580) - 68, dir, step === 3 ? 0.24 : -0.34, 122, step === 3, 'heavy');
            }
            window.audioManager?.playOniBladeSlash?.('heavy');
          }
        }
        if (p >= 1) {
          if (isOni && fx) {
            if (typeof fx.detonateOniPinnedSlashes === 'function') {
              fx.detonateOniPinnedSlashes();
            }
            fx.createGroundCrack?.(player.x + (player.facing || 1) * 44, player.y || 580, 104, '#ea580c');
            window.audioManager?.playOniInfernalImpact?.('ultimate');
            if (typeof fx.addFloatingText === 'function') {
              fx.addFloatingText('💥 VẠN TRẢM ĐOẠN HỒN!', player.x, (player.y || 580) - 135, 'crit');
            }
          }
          if (fx) {
            if (isVoid && typeof fx.createDimensionalSlash === 'function') {
              const bx = player.x + (player.facing || 1) * 70;
              const by = (player.y || 580) - 66;
              if (typeof fx.createThanTrungCrowFlock === 'function') {
                fx.createThanTrungCrowFlock(bx - 35, by, 1, 1.4);
                fx.createThanTrungCrowFlock(bx + 35, by, -1, 1.4);
              }
              const voidAngles = [-0.28, 0.42, -0.88, 1.05, 0.08, -1.42];
              voidAngles.forEach((ang, idx) => {
                fx.createDimensionalSlash(
                  bx + (idx - 2.5) * 26,
                  by + (idx % 2 === 0 ? -12 : 10),
                  ang,
                  275 + (idx % 3) * 28,
                  idx % 2 === 0 ? '#9333ea' : '#a855f7',
                  { darkCore: true, width: 8.2 }
                );
              });
            }
            fx.createUltimateBlast(player.x + (player.facing || 1) * 40, (player.y || 580) - 60, isVoid ? {
              primary: '#09090b',
              secondary: '#a855f7',
              flash: '#7c3aed'
            } : (isOni ? {
              primary: '#dc2626',
              secondary: '#ffffff',
              flash: '#ef4444'
            } : {
              primary: '#dc2626',
              secondary: '#facc15',
              flash: '#f97316'
            }));
            fx.triggerScreenShake(isOni ? 22 : 18, 0.45);
          }
          for (const e of enemies) {
            if (e && !e.isDead && Math.hypot(e.x - player.x, (e.y - player.y) * 1.4) <= 280) {
              if (isOni && fx && typeof fx.createOniJudgmentBarrage === 'function') {
                fx.createOniJudgmentBarrage(e.x, (e.y || 580) - 62, 16);
              }
              hitEnemy(e, isPvpOnlineMatch() ? 90 : 112, 16, true);
              igniteTarget(player, e, isPvpOnlineMatch() ? 9 : 14, 3.5);
            }
          }
          player.setState('idle');
        }
      }
    },

    // =========================================================================
    // 7. HỆ THỐNG ĐỒNG MINH CHI VIỆN (ALLY SUPPORT)
    // =========================================================================
    ally: {
      profile: {
        id: 'thienkhanh',
        name: 'Châu Ngọc Thiên Khánh',
        title: 'Tà Sư Bùa Ngải',
        icon: '🔥',
        role: 'Kiếm Xu & Triệu Hồi Âm Binh',
        roleColor: '#dc2626',
        styleType: 'boss_thienkhanh',
        speed: 225,
        dmg: 86,
        hp: 1080,
        quote: '“Nghe tiếng đồng xu va nhau trong biển lửa chưa?”',
        activeSkill: {
          name: 'Triệu Hoán Hỏa Âm Binh',
          cd: '5.5s',
          desc: 'Đốt cháy toàn bộ kẻ địch xung quanh bằng hiệu ứng Thiêu Đốt và phá rối đội hình.'
        },
        passiveAura: {
          name: 'Nghiệp Hỏa Bùa Ngải',
          desc: 'Cộng thêm +12% sát thương cho mọi đòn đánh của người chơi.'
        },
        coopSkill: {
          name: 'Song Kiếm Hỏa Ngục',
          desc: 'Vung Kiếm Xu thiêu rụi toàn bộ mục tiêu trong tầm rộng.'
        }
      },
      coopBaseDamage: 290,
      onUpdate(ally, dt, player, enemies) {
        if (player) {
          player.allyDamageBuff = Math.max(player.allyDamageBuff || 1, 1.12);
        }
        if (ally.specialTimer >= 5.5) {
          ally.specialTimer = 0;
          if (window.effectManager) {
            window.effectManager.createShockRing(ally.x, ally.y, '#dc2626');
            window.effectManager.addFloatingText('🔥 TÀ SƯ THIÊU ĐỐT!', ally.x, ally.y - 145, 'crit');
          }
          (enemies || []).forEach((e) => {
            if (e && !e.isDead && Math.hypot(e.x - ally.x, e.y - ally.y) <= 260) {
              e.takeDamage(54, 0, false);
              igniteTarget(ally, e, 14, 3.2);
            }
          });
        }
      },
      onBasicAttack(ally, target, dmg, isBossTarget) {
        target.takeDamage(dmg, isBossTarget ? 0 : ally.facing * 5, false);
        igniteTarget(ally, target, 12, 2.8);
        if (window.audioManager) window.audioManager.playPunchHit();
        if (window.effectManager) {
          window.effectManager.createHitSparks(target.x, target.y - 68, 9, true);
        }
      }
    }
  });
})();
