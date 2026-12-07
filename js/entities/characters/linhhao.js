/**
 * NHÂN VẬT RAID ĐỘC QUYỀN: ĐÌNH DANH THUẦN
 * js/entities/characters/linhhao.js
 *
 * Nguồn: Biên Niên Sử Gia Tộc Họ Phó: Đại Toàn Thư
 * Vai trò: Chủ Gia Tộc Họ ĐÌNH — Trùm trang trại cá Koi "Thiên Trì Thủy Các" bên bờ Tây Hồ Hàng Châu.
 * Gia huấn: “Cá chép vượt vũ môn hóa rồng — Đứng giữa sóng dữ, nước chảy tiền về.”
 * Trạng thái: ĐỘC QUYỀN CHẾ ĐỘ RAID — Chưa thể sở hữu bằng cách thông thường (có thể thử tự do ở Võ Đường).
 */

(function () {
  function isPvpOnlineMatch() {
    return !!(window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp');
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

  function spawnKoiPool(player, x, y, radius = 148, duration = 4.5) {
    if (!player) return null;
    if (!Array.isArray(player._linhHaoNets)) player._linhHaoNets = [];
    const inPvp = isPvpOnlineMatch();
    const maxPools = inPvp ? 1 : 2;
    while (player._linhHaoNets.length >= maxPools) {
      player._linhHaoNets.shift();
    }
    const maxW = window.stageManager ? window.stageManager.stageWidth - 40 : 2560;
    const gx = Math.max(40, Math.min(maxW, x || player.x || 0));
    const gy = y || player.y || 580;
    const pool = {
      x: gx,
      y: gy,
      radius: inPvp ? Math.min(radius, 128) : radius,
      life: inPvp ? Math.min(duration, 3.4) : duration,
      maxLife: inPvp ? Math.min(duration, 3.4) : duration,
      tickCd: 0.12,
      dmg: inPvp ? 8 : 14
    };
    player._linhHaoNets.push(pool);
    const fx = window.effectManager;
    if (fx) {
      if (typeof fx.createDinhWaterFlowRing === 'function') fx.createDinhWaterFlowRing(gx, gy, pool.radius);
      else if (typeof fx.createShockRing === 'function') fx.createShockRing(gx, gy, '#10b981');
      if (typeof fx.addFloatingText === 'function') {
        fx.addFloatingText('🎏 THIÊN TRÌ THỦY CÁC!', gx, gy - 126, 'crit');
      }
    }
    return pool;
  }

  function updateKoiPools(player, dt, passedEnemies) {
    if (!player || !Array.isArray(player._linhHaoNets) || player._linhHaoNets.length === 0) return;
    const inPvp = isPvpOnlineMatch();
    const targets = collectTargets(player, passedEnemies);
    const fx = window.effectManager;

    for (let i = player._linhHaoNets.length - 1; i >= 0; i--) {
      const pool = player._linhHaoNets[i];
      pool.life -= dt;
      if (pool.life <= 0) {
        player._linhHaoNets.splice(i, 1);
        continue;
      }
      pool.tickCd -= dt;
      if (pool.tickCd <= 0) {
        pool.tickCd = 0.85;
        let hitAny = false;
        for (const e of targets) {
          const dist = Math.hypot((e.x || 0) - pool.x, ((e.y || 580) - pool.y) * 1.45);
          if (dist <= pool.radius) {
            hitAny = true;
            if (typeof e.takeDamage === 'function') {
              e._skipPassiveTrigger = true;
              try {
                if (e.isRemotePlayer) {
                  e.takeDamage(pool.dmg, 0, false, { bypassInvincible: true });
                } else {
                  e.takeDamage(pool.dmg, 0, false);
                }
              } finally {
                e._skipPassiveTrigger = false;
              }
            }
            e.slowTimer = Math.max(e.slowTimer || 0, inPvp ? 1.1 : 1.6);
            e.speedMul = Math.min(e.speedMul || 1, inPvp ? 0.72 : 0.62);
            if (!e.isBoss && !inPvp) {
              e.stunTimer = Math.max(e.stunTimer || 0, 0.32);
            } else if (e.isBoss && typeof e.poise === 'number') {
              e.poise = Math.max(0, e.poise - 4);
            }
            if (fx && typeof fx.createHitSparks === 'function') {
              fx.createHitSparks(e.x, (e.y || 580) - 48, 5, false);
            }
          }
        }
        if (hitAny && fx) {
          if (typeof fx.createDinhWaterFlowRing === 'function') {
            fx.createDinhWaterFlowRing(pool.x, pool.y, pool.radius * 0.72);
          } else if (typeof fx.createShockRing === 'function') {
            fx.createShockRing(pool.x, pool.y, '#10b981');
          }
        }
      }
    }
  }

  function renderKoiPools(player, ctx, camera) {
    if (!player || !Array.isArray(player._linhHaoNets) || player._linhHaoNets.length === 0 || !ctx) return;
    const camX = (camera && camera.x) || 0;
    const camY = (camera && camera.y) || 0;
    const t = (typeof performance !== 'undefined' && performance.now) ? performance.now() * 0.003 : 0;

    ctx.save();
    for (const pool of player._linhHaoNets) {
      if (!pool || pool.life <= 0) continue;
      const sx = pool.x - camX;
      const sy = pool.y - camY;
      const fade = pool.life < 0.55 ? Math.max(0.15, pool.life / 0.55) : 1.0;
      const r = pool.radius || 145;
      const ry = r * 0.28;
      const pulse = 0.72 + 0.28 * Math.sin(t * 2.2 + pool.x * 0.02);

      ctx.save();
      ctx.globalAlpha = 0.88 * fade;

      // Mặt hồ Thủy Các xanh ngọc bích Tây Hồ
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Viền đá phong thủy & gợn sóng thủy ngọc + ánh kim Vũ Môn
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(16, 185, 129, ${0.85 * pulse})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.76)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      const innerWave = 0.28 + ((t * 0.45) % 0.65);
      ctx.strokeStyle = `rgba(167, 243, 208, ${0.42 * (1 - innerWave)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * innerWave, ry * innerWave, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Hai chú cá Koi phong thủy bơi tuần hoàn (Vàng Đỏ & Bạch Kim)
      for (let k = 0; k < 2; k++) {
        const ang = t * 1.65 + k * Math.PI + (pool.x * 0.01);
        const rx = r * 0.54;
        const rry = ry * 0.54;
        const kx = sx + Math.cos(ang) * rx;
        const ky = sy + Math.sin(ang) * rry;
        const tang = Math.atan2(Math.cos(ang) * rry, -Math.sin(ang) * rx);

        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(tang);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = k === 0 ? '#f97316' : '#fef3c7';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = k === 0 ? '#fde047' : '#ef4444';
        ctx.beginPath();
        ctx.ellipse(2.4, -0.5, 3.6, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Đuôi cá Koi uốn sóng
        const wag = Math.sin(t * 7 + k * 2) * 2.4;
        ctx.fillStyle = k === 0 ? '#ef4444' : '#facc15';
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-15, -4.5 + wag);
        ctx.lineTo(-13, wag * 0.5);
        ctx.lineTo(-15, 4.5 + wag);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function triggerWaterFlowWealth(player, hpGain = 18, energyGain = 8) {
    if (!player || player.isDead) return;
    const inPvp = isPvpOnlineMatch();
    const realHp = inPvp ? Math.min(6, hpGain) : hpGain;
    const realEnergy = inPvp ? Math.min(5, energyGain) : energyGain;
    if ((player._teaCalmCd || 0) <= 0 && realHp > 0) {
      player._teaCalmCd = inPvp ? 2.5 : 1.5;
      const before = player.hp || 0;
      player.hp = Math.min(player.maxHp || 1080, before + realHp);
      const healed = Math.max(0, Math.round(player.hp - before));
      if (window.uiManager && typeof window.uiManager.updatePlayerHp === 'function') {
        window.uiManager.updatePlayerHp(player.hp, player.maxHp);
      }
      if (window.effectManager) {
        if (typeof window.effectManager.createDinhWaterFlowRing === 'function') {
          window.effectManager.createDinhWaterFlowRing(player.x, player.y || 580, 66);
        } else if (typeof window.effectManager.createShockRing === 'function') {
          window.effectManager.createShockRing(player.x, player.y || 580, '#10b981');
        }
        if (healed > 0 && typeof window.effectManager.addFloatingText === 'function') {
          window.effectManager.addFloatingText(`💰 NƯỚC CHẢY TIỀN VỀ +${healed} HP`, player.x, (player.y || 580) - 142, 'heal');
        }
      }
    }
    if (typeof player.addEnergy === 'function') player.addEnergy(realEnergy);
    else player.energy = Math.min(player.maxEnergy || 100, (player.energy || 0) + realEnergy);
  }

  window.CharacterRegistry.register({
    id: 'linhhao',
    aliases: ['danhthuan'],
    uiSlotOrder: 10,

    // =========================================================================
    // 1. NGOẠI HÌNH & TRANG PHỤC (ĐÌNH DANH THUẦN — CHỦ GIA TỘC HỌ ĐÌNH)
    // =========================================================================
    appearance: {
      styleKey: 'boss_linhhao',
      style: {
        scale: 1.25,
        archetype: 'steel_butler',
        rig: {
          shW: 11.6, waW: 8.2, hipW: 9.8, chestOut: 12.4,
          thighLen: 26, calfLen: 27, armUpper: 19, armFore: 18,
          spineH: 34.5, neckLen: 14.5, nShX: -4.8, nShY: -2.0, fShX: 4.8, fShY: -1.8,
          hipHalf: 3.8, footPad: 4, headScale: 0.79, limbBulk: 0.96, armBulk: 0.94
        },
        skin: '#efd1ba',
        hair: '#cbd5e1',
        hairStyle: 'slicked',
        jawStyle: 'lean_angular',
        gi: '#064e3b',
        giD: '#022c22',
        giL: '#10b981',
        pants: '#0b1120',
        pantsD: '#020617',
        belt: '#eab308',
        beltD: '#92400e',
        aura: '#10b981',
        under: '#f8fafc',
        suit: true,
        tieColor: '#7f1d1d',
        pocketSquare: '#eab308',
        glasses: true,
        gloves: '#f8fafc',
        weapon: 'steel_umbrella',
        weaponLen: 44,
        shoes: 'dress',
        eyeColor: '#10b981'
      }
    },

    // =========================================================================
    // 2. HỒ SƠ CỐT TRUYỆN (ĐÌNH DANH THUẦN — THIÊN TRÌ THỦY CÁC TÂY HỒ)
    // =========================================================================
    dossier: {
      id: 'linhhao',
      name: 'Đình Danh Thuần',
      title: 'CHỦ GIA TỘC HỌ ĐÌNH — THIÊN TRÌ THỦY CÁC TÂY HỒ',
      faction: 'dinh',
      styleType: 'boss_linhhao',
      portrait: 'boss_linhhao',
      playable: true,
      raidExclusive: true,
      role: 'Chủ Gia Tộc Họ ĐÌNH — trùm trang trại cá Koi phong thủy “Thiên Trì Thủy Các” bên bờ Tây Hồ Hàng Châu, người giữ thế trung lập kiếm lời hàng tỷ tệ giữa sóng ngầm lục đại gia tộc.',
      motive: 'Giữ trọn gia huấn họ ĐÌNH: “Cá chép vượt vũ môn hóa rồng — Đứng giữa sóng dữ, nước chảy tiền về.” Tuyệt đối không để chiến hỏa phá nát trại cá Koi Tây Hồ và bảo hộ em trai Đình Bích Lâm cùng bằng hữu sinh tử.',
      fightingStyle: 'Ô Cán Ngọc Thủy Các kết hợp Thủy Thế Phong Thủy Tây Hồ: điểm mũi ô nhu thuận mà hiểm hóc vào tử huyệt, triệu hồi Hồ Cá Koi Thiên Trì cuốn sóng làm chậm đối thủ rồi hóa long vượt Vũ Môn.',
      strengths: 'Kiểm soát vùng chiến trường & hồi phục bền bỉ: Hồ Cá Koi Thiên Trì [W+U] liên tục cuộn sóng làm chậm & bào mòn Poise; mỗi lần Đỡ hoặc Né chuẩn đều sinh khí thủy ngọc hồi HP & Nộ.',
      weaknesses: 'Lối đánh lấy nhu chế cương, nhịp đầu trận thiên về điều tiết thủy thế nên sát thương bộc phát tức thời vừa phải — cần khéo đặt Hồ Cá Koi và chờ thời cơ vượt Vũ Môn.',
      skills: [
        { name: 'Thủy Các Điểm Huyệt (Bị Động)', desc: 'Mỗi đòn kết chuỗi [J→J], [W+J], [S+J], [Shift+J] dẫn kình thủy ngọc điểm trúng tử huyệt gây Choáng và phá mạnh Poise.' },
        { name: 'Hồ Cá Koi Thiên Trì [W+U]', desc: 'Triệu hồi Hồ Cá Koi phong thủy dưới chân trong 4.5s (tối đa 2 hồ), mỗi 0.85s tung sóng thủy ngọc làm chậm 38% & choáng lính địch.' },
        { name: 'Nước Chảy Tiền Về (Bị Động)', desc: 'Khi Đỡ Hoàn Hảo hoặc Né Đòn [L], thuận theo sóng dữ hồi ngay +18 HP và +8 Năng Lượng.' },
        { name: 'Vũ Môn Hộ Long (<40% HP)', desc: 'Khi sinh lực dưới 40%, tự động kích hoạt Long Lân Hộ Giáp 3.5s và triệu hồi Hồ Cá Koi Thiên Trì quanh người (CD 18s).' },
        { name: 'Thuận Thủy Phản Trảo [U+J] / Phong Thủy Đoạn Ba [U+K]', desc: 'Gạt khóa binh khí bằng cán ô thủy ngọc, phản đâm gây choáng 0.85s hoặc hất sóng Tây Hồ đẩy lùi địch.' },
        { name: 'Cá Chép Vượt Vũ Môn — Hóa Rồng [I]', desc: 'Tuyệt kỹ tối thượng: Mở Hồ Cá Koi Thiên Trì, tung 3 đường Ô Cán Ngọc siêu tốc rồi gọi Kim Long Lý Ngư vượt Vũ Môn nổ tung chiến trường.' }
      ],
      ultimate: { name: 'CÁ CHÉP VƯỢT VŨ MÔN — HÓA RỒNG THỦY CÁC', desc: 'Dẫn thủy thế Tây Hồ thành Hồ Cá Koi Thiên Trì, đâm ba đường điểm huyệt chuẩn xác rồi triệu hồi Kim Long Cá Chép vượt cổng Vũ Môn.' },
      stats: { power: 4, speed: 4, defense: 5, technique: 5, range: 5 },
      relations: [
        { who: 'Đình Bích Lâm', rel: 'Em trai ruột (Nhị Gia Lưu Manh họ Đình) — bề ngoài bất cần đời nhưng luôn được Danh Thuần âm thầm che chở tại Tây Hồ' },
        { who: 'Phó Tiến Đăng', rel: 'Tình báo trưởng họ Phó — hai người phối hợp vạch mặt gián điệp Triệu Hoàng Châu ngay trên bàn tiệc Trại Cá Koi Thiên Trì Thủy Các' },
        { who: 'Phó Văn Anh', rel: 'Bạn sinh tử của em trai Bích Lâm — đối tác trọng yếu giúp Thiên Trì Thủy Các giữ thế trung lập kiếm lời hàng tỷ tệ' },
        { who: 'Đàn Em Họ Phó', rel: 'Đại diện cốt cán họ Phó — đối tác được Chủ Gia Tộc Họ ĐÌNH chọn đứng về phía đại cục khi sóng dữ nổi lên' }
      ],
      events: [
        'Tây Hồ Hàng Châu: Gây dựng trang trại cá Koi phong thủy Thiên Trì Thủy Các, nổi tiếng khắp đại lục với triết lý trung lập sinh tài hàng tỷ tệ.',
        'Đêm tiệc Thiên Trì Thủy Các: Tiếp đãi Phó Tiến Đăng giữa ao cá Koi bạc tỷ, âm thầm khóa đường lui giúp vạch trần gián điệp Triệu Hoàng Châu.'
      ],
      unlock: { type: 'raid', text: 'Độc quyền phần thưởng Chế Độ RAID (Chưa thể sở hữu thông thường)' }
    },

    // =========================================================================
    // 3. THẺ CHỌN NHÂN VẬT (ĐỘC QUYỀN RAID — XEM TRƯỚC & VÕ ĐƯỜNG TỰ DO)
    // =========================================================================
    uiSlot: {
      id: 'linhhao',
      slotName: 'ĐÌNH DANH THUẦN',
      fullName: 'ĐÌNH DANH THUẦN',
      title: 'CHỦ GIA TỘC HỌ ĐÌNH — THIÊN TRÌ THỦY CÁC',
      tagline: 'Cá Chép Vượt Vũ Môn Hóa Rồng — Đứng Giữa Sóng Dữ, Nước Chảy Tiền Về',
      element: '🎏',
      color: '#10b981',
      image: 'assets/images/characters/char_linhhao.png',
      vovinamImage: 'assets/images/characters/char_linhhao_vovinam.png',
      raidExclusive: true,
      shopUnlock: false,
      bio: 'Chủ Gia Tộc Họ ĐÌNH — trùm trang trại cá Koi phong thủy “Thiên Trì Thủy Các” bên bờ Tây Hồ Hàng Châu và là anh trai của Đình Bích Lâm. Khoác âu phục lục bảo viền chỉ vàng cá chép, kính một tròng ánh kim cùng Ô Cán Ngọc Thủy Các, Đình Danh Thuần đứng giữa sóng dữ giang hồ mà vẫn thu lợi hàng tỷ tệ.',
      stats: { power: 88, speed: 86, defense: 96, technique: 99 },
      skills: [
        { key: 'J / K', icon: '☂️', name: 'Thủy Các Điểm Huyệt', desc: 'Dẫn kình thủy ngọc qua mũi ô điểm trúng tử huyệt, đòn kết chuỗi gây Choáng và trừ mạnh Poise.' },
        { key: 'W+U', icon: '🎏', name: 'Hồ Cá Koi Thiên Trì', desc: 'Triệu hồi Hồ Cá Koi phong thủy 4.5s (tối đa 2 hồ), mỗi 0.85s tung sóng làm chậm 38% & choáng kẻ địch bước vào (CD 4.5s).' },
        { key: 'U+J / U+K', icon: '🌊', name: 'Thuận Thủy Phản Trảo', desc: 'Móc cán ô gạt thế binh khí, đâm điểm huyệt choáng 0.85s hoặc hất sóng Tây Hồ đẩy văng đối thủ.' },
        { key: 'I', icon: '🐉', name: 'Cá Chép Vượt Vũ Môn', desc: 'Tuyệt kỹ tối thượng: Mở Hồ Cá Koi Thiên Trì, đâm 3 đường Ô Cán Ngọc siêu tốc rồi gọi Rồng Cá Chép vượt Vũ Môn.' }
      ],
      passives: [
        { icon: '☂️', name: 'Thủy Các Điểm Huyệt', type: 'BỊ ĐỘNG', desc: 'Đòn kết [J→J], [W+J], [S+J], [Shift+J] châm trúng tử huyệt gây Choáng 0.45s (PvP 0.25s) & phá +10 Poise Boss.' },
        { icon: '🎏', name: 'Hồ Cá Koi Thiên Trì', type: 'CHỦ ĐỘNG [W+U]', desc: 'Đặt Hồ Cá Koi Tây Hồ tồn tại 4.5s dưới sàn, cuộn sóng mỗi 0.85s làm chậm 38% & choáng nhẹ mục tiêu (CD 4.5s).' },
        { icon: '💰', name: 'Nước Chảy Tiền Về', type: 'BỊ ĐỘNG', desc: 'Khi Đỡ Hoàn Hảo hoặc Né Đòn [L], đứng vững giữa sóng dữ hồi +18 HP và +8 Năng Lượng.' },
        { icon: '🐉', name: 'Vũ Môn Hộ Long', type: 'BỊ ĐỘNG', desc: 'Khi HP dưới 40%, tự động kích hoạt Long Lân Hộ Giáp 3.5s và bung Hồ Cá Koi Thiên Trì bảo vệ quanh người (CD 18s).' }
      ],
      mechanic: 'Độc quyền chế độ RAID (Chưa thể sở hữu thông thường — Có thể thử tự do ở Võ Đường).',
      quote: '“Cá chép vượt vũ môn hóa rồng — Đứng giữa sóng dữ, nước chảy tiền về.”'
    },

    // =========================================================================
    // 4. CHỈ SỐ CHIẾN ĐẤU & ĐÒN ĐÁNH
    // =========================================================================
    combat: {
      hp: 1080,
      speed: 238,
      runSpeed: 378,
      jumpForce: 525,
      damage: 1.04,
      reach: 1.08,
      knockback: 1.06,
      energyGain: 1.08,
      finisher: 'counter',
      ultimateState: 'ultimate_precision',
      ultimateType: 'precision',
      comboMax: 4,
      counterBonus: 2.15,
      mechanic: 'Thủy Các Điểm Huyệt + Hồ Cá Koi Thiên Trì [W+U] + Nước Chảy Tiền Về khi Đỡ/Né'
    },

    moveOverrides: {
      punch_straight: { damage: 42, width: 72, knockback: 150, energyGain: 9 },
      punch_hook: { damage: 56, width: 82, knockback: 220, energyGain: 12 },
      kick_roundhouse: { damage: 84, width: 90, knockback: 390, knockdown: true, isKick: true, counterType: 'leg', energyGain: 17 },
      uppercut: { damage: 82, width: 76, knockback: 230, knockdown: false, energyGain: 16 },
      elbow_strike: { damage: 72, width: 78, knockback: 210, energyGain: 15 }
    },

    // =========================================================================
    // 4b. HOẠT ẢNH & VŨ KHÍ ĐẶC TRƯNG (ĐÌNH DANH THUẦN — PHONG THÁI THỦY CÁC)
    // =========================================================================
    animation: {
      signatureStates: ['ultimate_precision'],
      trailProfile: {
        primary: '#10b981',
        secondary: '#fde047',
        core: '#d1fae5',
        width: 11,
        dual: false,
        dodgeGhost: 'rgba(16, 185, 129, 0.55)'
      },
      skillCatalog: [
        { id: 'punch_straight', input: 'J', name: 'Thủy Các Điểm Thủy', dur: 0.34, category: 'combo' },
        { id: 'punch_hook', input: 'J → J', name: 'Hoành Ba Khai Thủy', dur: 0.42, category: 'combo' },
        { id: 'kick_push', input: 'K', name: 'Đoạn Thủy Đoản Cước', dur: 0.50, category: 'combo' },
        { id: 'kick_roundhouse', input: 'K → K', name: 'Vũ Môn Toái Ba', dur: 0.58, category: 'combo' },
        { id: 'uppercut', input: 'W + J', name: 'Lý Ngư Dược Môn', dur: 0.50, category: 'special' },
        { id: 'elbow_strike', input: 'S + J', name: 'Tỏa Thủy Thu Thế', dur: 0.46, category: 'special' },
        { id: 'kick_sweep', input: 'S + K', name: 'Cuộn Sóng Tây Hồ', dur: 0.64, category: 'special' },
        { id: 'hook_run', input: 'Shift + J', name: 'Xuyên Ba Trực Kích', dur: 0.48, category: 'special' },
        { id: 'air_punch', input: 'Space + J', name: 'Thủy Các Phi Thích', dur: 0.38, category: 'aerial' },
        { id: 'flying_kick', input: 'Space + K', name: 'Phi Ngư Đoạn Cước', dur: 0.54, category: 'aerial' },
        { id: 'dodge', input: 'L', name: 'Ngự Thủy Thối Bộ', dur: 0.28, category: 'defense' },
        { id: 'counter_hand_strike', input: 'U + J', name: 'Thuận Thủy Phản Trảo', dur: 0.44, category: 'counter' },
        { id: 'counter_leg_strike', input: 'U + K', name: 'Phong Thủy Đoạn Ba', dur: 0.48, category: 'counter' },
        { id: 'boss_riposte', input: 'Finisher', name: 'Đoạt Ba Trấn Thủy', dur: 0.55, category: 'finisher' },
        { id: 'ultimate_precision', input: 'I', name: 'Cá Chép Vượt Vũ Môn — Hóa Rồng', dur: 1.32, category: 'ultimate' }
      ],
      poses: {
        idle(P, { t }) {
          const b = Math.sin(t * 2.6);
          // Phong thái Chủ Gia Tộc Họ Đình: một tay chống ô ngọc trước ngực, tay kia khoan thai sau lưng
          P.torso = 0.03 + 0.012 * b;
          P.head = -0.02 + 0.01 * b;
          P.hx = 0.4 * b;
          P.lift = 0.6 * b;
          P.nT = 0.30 + 0.015 * b; P.nS = -0.34 - 0.015 * b;
          P.fT = -0.26 - 0.015 * b; P.fS = 0.08 + 0.012 * b;
          P.nA = 0.28 + 0.02 * b; P.nE = 1.48;
          P.fA = -0.36; P.fE = 1.65;
          P.grip = -0.78;
          return true;
        },
        punch_straight(P, { U, p }) {
          const s = U.stage5(p, { a: 0.16, c: 0.34, i: 0.56, f: 0.80 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.46 - s.recover * 0.68);
          P.torso = U.lerp(0.04, 0.22, ex);
          P.head = -0.06 * ex;
          P.hx = -3 * s.windup + 6 * ex;
          P.nA = U.lerp(0.32 - 0.58 * s.windup, 1.34, ex);
          P.nE = U.lerp(1.25, 0.06, ex);
          P.fA = U.lerp(-0.25, -0.62, ex); P.fE = 1.55;
          P.grip = U.lerp(-0.25, 0.24, ex);
          P.nT = 0.68 + 0.22 * ex; P.nS = -0.78; P.fT = -0.64; P.fS = 0.18;
          return true;
        },
        punch_hook(P, { U, p }) {
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.10 - 0.14 * s.windup, 0.20, ex);
          P.nA = U.lerp(-0.48 * s.windup + 0.25, 1.42, ex);
          P.nE = U.lerp(1.05, 0.12, ex);
          P.fA = -0.45; P.fE = 1.65;
          P.grip = U.lerp(-0.45, 0.18, ex);
          P.nT = 0.72; P.nS = -0.82; P.fT = -0.58; P.fS = 0.2;
          return true;
        },
        uppercut(P, { U, p }) {
          const s = U.stage5(p, { a: 0.18, c: 0.38, i: 0.60, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.45 - s.recover * 0.68);
          P.torso = U.lerp(0.18, -0.14, ex);
          P.nA = U.lerp(-0.35, 2.05, ex);
          P.nE = U.lerp(1.25, 0.14, ex);
          P.grip = 0.15;
          P.nT = 0.66; P.nS = -0.76; P.fT = -0.56; P.fS = 0.2;
          return true;
        },
        elbow_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.58, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.68);
          P.torso = U.lerp(0.08, 0.28, ex);
          P.nA = U.lerp(0.12 - 0.42 * s.windup, 1.24, ex);
          P.nE = U.lerp(1.0, -1.78, ex);
          P.fA = -0.35; P.fE = 1.6;
          P.grip = -0.2;
          P.nT = 0.78; P.nS = -0.86; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        dodge(P, { U, p }) {
          const w = U.beat(p, 0.04, 0.94, 0.35);
          P.torso = U.lerp(0.06, -0.26, w);
          P.lift = 3 * w;
          P.nA = U.lerp(0.28, -0.24, w); P.nE = 1.55;
          P.fA = -0.45; P.fE = 1.65;
          P.grip = -0.95;
          P.nT = 0.48; P.nS = -0.65; P.fT = -0.58; P.fS = 0.22;
          return true;
        },
        counter_hand_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.16, c: 0.36, i: 0.58, f: 0.82 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.48 - s.recover * 0.70);
          P.torso = U.lerp(-0.10 * s.windup, 0.26, ex);
          P.nA = U.lerp(0.45 - 0.65 * s.windup, 1.48, ex);
          P.nE = U.lerp(1.22, 0.05, ex);
          P.fA = -0.42; P.fE = 1.62;
          P.grip = 0.26 * ex;
          P.nT = 0.74; P.nS = -0.84; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        counter_leg_strike(P, { U, p }) {
          const s = U.stage5(p, { a: 0.18, c: 0.40, i: 0.60, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.42 - s.recover * 0.68);
          P.torso = U.lerp(0.18, -0.32, ex);
          P.nT = U.lerp(0.55, 1.82, ex); P.nS = U.lerp(-0.9, -0.04, ex);
          P.fT = -0.52; P.fS = 0.18;
          P.nA = 0.22; P.nE = 1.62; P.fA = -0.45; P.fE = 1.65;
          return true;
        },
        boss_riposte(P, { U, p }) {
          const s = U.stage5(p, { a: 0.20, c: 0.38, i: 0.62, f: 0.84 });
          const ex = Math.max(0, s.strike + s.overshoot * 0.50 - s.recover * 0.70);
          P.torso = U.lerp(0.06 - 0.14 * s.windup, 0.28, ex);
          P.nA = U.lerp(0.28 - 0.6 * s.windup, 1.46, ex);
          P.nE = U.lerp(1.35, 0.04, ex);
          P.fA = -0.42; P.fE = 1.65;
          P.grip = 0.28 * ex;
          P.nT = 0.78; P.nS = -0.88; P.fT = -0.62; P.fS = 0.2;
          return true;
        },
        ultimate_precision(P, { U, p }) {
          // 1. Nâng gọng kính, thu ô ngọc tụ thủy thế Thiên Trì (0..0.18)
          // 2. Ba đường đâm Thủy Các Xuyên Ba siêu tốc (0.18..0.78)
          // 3. Thu ô thẳng lưng ung dung nhìn cá chép hóa rồng vượt Vũ Môn (0.78..1.0)
          if (p < 0.18) {
            const w = U.easeInOut(p / 0.18);
            P.torso = U.lerp(0.04, -0.10, w);
            P.nA = U.lerp(0.28, -0.42, w); P.nE = U.lerp(1.48, 1.85, w);
            P.fA = U.lerp(-0.36, 0.55, w); P.fE = U.lerp(1.65, 1.75, w);
            P.grip = U.lerp(-0.78, -0.25, w);
            return true;
          }
          if (p < 0.78) {
            const ph = (p - 0.18) / 0.60;
            const cyc = ph * Math.PI * 3;
            const thr = Math.max(0, Math.sin(cyc));
            P.torso = 0.22 + 0.12 * thr;
            P.hx = 5 * thr;
            P.nA = U.lerp(0.25, 1.54, thr);
            P.nE = U.lerp(1.25, 0.04, thr);
            P.fA = -0.52; P.fE = 1.6;
            P.grip = U.lerp(-0.2, 0.28, thr);
            P.nT = 0.78; P.nS = -0.86; P.fT = -0.64; P.fS = 0.2;
            return true;
          }
          const rec = U.easeInOutQuart((p - 0.78) / 0.22);
          P.torso = U.lerp(0.22, 0.03, rec);
          P.nA = U.lerp(1.15, 0.28, rec); P.nE = U.lerp(0.25, 1.48, rec);
          P.fA = -0.36; P.fE = 1.65;
          P.grip = U.lerp(0.15, -0.78, rec);
          P.nT = 0.30; P.nS = -0.34; P.fT = -0.26; P.fS = 0.08;
          return true;
        }
      },
      emitSkillVFX(e, st, prevP, p, fx) {
        const cross = (t) => prevP < t && p >= t;
        const dir = e.facing || 1;
        const gx = e.x || 0, gy = e.y || 580, gz = e.z || 0;

        if (st === 'dodge' && cross(0.08)) {
          if (typeof fx.createDinhWaterFlowRing === 'function') fx.createDinhWaterFlowRing(gx, gy, 56);
        } else if ((st === 'punch_straight' || st === 'punch_hook' || st === 'uppercut' || st === 'elbow_strike' || st === 'hook_run' || st === 'air_punch') && cross(0.32)) {
          const ang = st === 'uppercut' ? -0.45 : (st === 'punch_hook' ? 0.14 : 0);
          if (typeof fx.createDinhWaterThrust === 'function') {
            fx.createDinhWaterThrust(gx + dir * 28, gy + gz - 66, dir, ang, st === 'punch_hook' ? 96 : 82);
          } else if (typeof fx.createSteelUmbrellaThrust === 'function') {
            fx.createSteelUmbrellaThrust(gx + dir * 28, gy + gz - 66, dir, ang, st === 'punch_hook' ? 96 : 82, '#10b981');
          }
          fx.createHitSparks(gx + dir * 56, gy + gz - 66, 8, false);
        } else if ((st === 'counter_hand_strike' || st === 'counter_leg_strike' || st === 'boss_riposte') && cross(0.30)) {
          if (typeof fx.createDinhWaterThrust === 'function') {
            fx.createDinhWaterThrust(gx + dir * 32, gy - 66, dir, 0, 108);
          }
          if (typeof fx.createDinhWaterFlowRing === 'function') {
            fx.createDinhWaterFlowRing(gx + dir * 42, gy, 74);
          }
        } else if (st === 'ultimate_precision') {
          if (cross(0.06) && typeof fx.createDinhWaterFlowRing === 'function') {
            fx.createDinhWaterFlowRing(gx + dir * 60, gy, 155);
          }
          if ((cross(0.24) || cross(0.46) || cross(0.68)) && typeof fx.createDinhWaterThrust === 'function') {
            fx.createDinhWaterThrust(gx + dir * 36, gy - 66, dir, (p - 0.5) * 0.5, 118);
          }
          if (cross(0.76) && typeof fx.createDinhDragonCarpAscent === 'function') {
            fx.createDinhDragonCarpAscent(gx + dir * 44, gy, dir);
          }
        }
      }
    },

    // =========================================================================
    // 5. NỘI TẠI THỰC CHIẾN & HỒ CÁ KOI THIÊN TRÌ THỦY CÁC
    // =========================================================================
    actions: {
      onInput() { return false; },
      onAction() { return false; },
      render() {},
      renderGround: renderKoiPools
    },

    passives: {
      onApply(player) {
        player.passive_oCanThep = true;
        player.passive_luoiDien88 = true;
        player.passive_traLongTinh = true;
        player.passive_tamKhienDaiDuong = true;
        player._linhHaoNets = [];
        player._linhHaoShieldCd = 0;
        player._teaCalmCd = 0;
        player._linhHaoNetCd = 0;
      },
      onUpdate(player, dt, enemies) {
        if (player._linhHaoShieldCd > 0) player._linhHaoShieldCd = Math.max(0, player._linhHaoShieldCd - dt);
        if (player._teaCalmCd > 0) player._teaCalmCd = Math.max(0, player._teaCalmCd - dt);
        if (player._linhHaoNetCd > 0) player._linhHaoNetCd = Math.max(0, player._linhHaoNetCd - dt);

        updateKoiPools(player, dt, enemies);

        // Vũ Môn Hộ Long: <40% HP tự động bật Long Lân Hộ Giáp + bung Hồ Cá Koi Thiên Trì bảo vệ
        if (player.passive_tamKhienDaiDuong && !player.isDead && player.maxHp > 0 && (player.hp / player.maxHp) < 0.40 && (player._linhHaoShieldCd || 0) <= 0) {
          player._linhHaoShieldCd = 18.0;
          if (typeof player.setAuraArmor === 'function') {
            player.setAuraArmor('gold', 3.5, 160, 6);
          }
          spawnKoiPool(player, player.x, player.y, 155, 4.5);
          if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
            window.effectManager.addFloatingText('🐉 VŨ MÔN HỘ LONG!', player.x, (player.y || 580) - 148, 'crit');
          }
        }
      },
      onDodge(player) {
        triggerWaterFlowWealth(player, 18, 8);
      },
      onGuardReflect(defender, attacker) {
        triggerWaterFlowWealth(defender, 18, 8);
        if (attacker && !attacker.isDead) {
          attacker.slowTimer = Math.max(attacker.slowTimer || 0, 1.4);
          attacker.speedMul = Math.min(attacker.speedMul || 1, 0.65);
        }
      },
      onStanceSpecial(player) {
        const noCd = !!(window.trainingManager && window.trainingManager.isActive && window.trainingManager.noCooldown);
        const curCd = Math.max(player._linhHaoNetCd || 0, player.stanceSkillCooldown || 0);
        if (!noCd && curCd > 0) {
          if (window.uiManager && typeof window.uiManager.showToast === 'function') {
            window.uiManager.showToast(`⏳ Hồ Cá Koi Thiên Trì đang hồi (${Math.ceil(curCd)}s)!`);
          }
          return false;
        }
        player._linhHaoNetCd = 4.5;
        player.stanceSkillCooldown = 4.5;
        spawnKoiPool(player, player.x + (player.facing || 1) * 70, player.y || 580, 150, 4.5);
        if (typeof player.addEnergy === 'function') player.addEnergy(6);
        return true;
      },
      onHandCounter(defender, attacker) {
        if (attacker && !attacker.isDead) {
          attacker.stunTimer = Math.max(attacker.stunTimer || 0, 0.85);
          if (attacker.isBoss && typeof attacker.poise === 'number') {
            attacker.poise = Math.max(0, attacker.poise - 20);
          }
        }
        spawnKoiPool(defender, defender.x + (defender.facing || 1) * 56, defender.y || 580, 145, 4.0);
        if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
          window.effectManager.addFloatingText('🌊 THUẬN THỦY PHẢN TRẢO!', (attacker || defender).x, ((attacker || defender).y || 580) - 165, 'crit');
        }
      },
      onLegCounter(defender, attacker) {
        if (attacker && !attacker.isDead) {
          attacker.slowTimer = Math.max(attacker.slowTimer || 0, 2.0);
          attacker.speedMul = Math.min(attacker.speedMul || 1, 0.45);
          if (typeof attacker.vx === 'number') {
            attacker.vx = (defender.facing || 1) * 320;
          }
        }
        if (window.effectManager) {
          if (typeof window.effectManager.createDinhWaterFlowRing === 'function') {
            window.effectManager.createDinhWaterFlowRing((attacker || defender).x, (attacker || defender).y || 580, 130);
          }
          if (typeof window.effectManager.addFloatingText === 'function') {
            window.effectManager.addFloatingText('🎏 PHONG THỦY ĐOẠN BA!', (attacker || defender).x, ((attacker || defender).y || 580) - 165, 'crit');
          }
        }
      },
      onAttackHit(attacker, defender, attackData, combatSystem, hitCtx) {
        if (!defender || defender.isDead || defender._skipPassiveTrigger) return;
        const moveKey = (hitCtx && hitCtx.effectiveMove) || attacker.state || '';
        const inPvp = isPvpOnlineMatch();
        if (moveKey === 'punch_hook' || moveKey === 'uppercut' || moveKey === 'elbow_strike' || moveKey === 'hook_run') {
          defender.stunTimer = Math.max(defender.stunTimer || 0, inPvp ? 0.25 : 0.45);
          if (defender.isBoss && typeof defender.poise === 'number') {
            defender.poise = Math.max(0, defender.poise - (inPvp ? 4 : 10));
          }
          if (window.effectManager && typeof window.effectManager.createDinhWaterThrust === 'function') {
            window.effectManager.createDinhWaterThrust(defender.x - (attacker.facing || 1) * 20, (defender.y || 580) - 64, attacker.facing || 1, 0, 74);
          }
        }
      }
    },

    // =========================================================================
    // 6. TUYỆT KỸ THỰC CHIẾN (CÁ CHÉP VƯỢT VŨ MÔN — HÓA RỒNG THỦY CÁC)
    // =========================================================================
    ultimateRuntime: {
      type: 'precision',
      cinematic: {
        title: 'ĐÌNH DANH THUẦN',
        ult: 'CÁ CHÉP VƯỢT VŨ MÔN — HÓA RỒNG THỦY CÁC',
        color: '#10b981',
        accent: '#fde047',
        style: 'water',
        duration: 1.32
      },
      execute(player, st, dt, enemies, { p, hitEnemy }) {
        const fx = window.effectManager;
        const inPvp = isPvpOnlineMatch();
        const step = Math.floor(p * 4);
        if (step > 0 && step <= 3 && step !== player._ultStep) {
          player._ultStep = step;
          if (step === 1) {
            spawnKoiPool(player, player.x + (player.facing || 1) * 85, player.y || 580, 175, 5.0);
          }
          let target = null;
          let min = 520;
          for (const e of enemies) {
            if (!e || e.isDead) continue;
            const d = Math.hypot(e.x - player.x, (e.y - player.y) * 1.4);
            if (d < min) { min = d; target = e; }
          }
          if (target) {
            const dir = player.facing || 1;
            const maxW = window.stageManager ? window.stageManager.stageWidth - 30 : 2570;
            player.x = Math.max(30, Math.min(maxW, target.x - dir * 58));
            player.y = target.y;
            if (fx) {
              fx.addGhostTrail(player, 'rgba(16, 185, 129, 0.85)');
              if (typeof fx.createDinhWaterThrust === 'function') {
                fx.createDinhWaterThrust(target.x - dir * 16, (target.y || 580) - 66, dir, (step - 2) * 0.25, 118);
              }
              if (typeof fx.createDinhWaterFlowRing === 'function') {
                fx.createDinhWaterFlowRing(target.x, target.y, 92);
              } else {
                fx.createShockRing(target.x, target.y, '#10b981');
              }
            }
            hitEnemy(target, inPvp ? 54 : 70, 9, false);
            target.stunTimer = Math.max(target.stunTimer || 0, inPvp ? 0.35 : 0.70);
            if (target.isBoss && typeof target.poise === 'number') {
              target.poise = Math.max(0, target.poise - 12);
            }
          }
        }
        if (p >= 1) {
          const dir = player.facing || 1;
          spawnKoiPool(player, player.x + dir * 50, player.y || 580, 185, 5.0);
          if (fx) {
            if (typeof fx.createDinhDragonCarpAscent === 'function') {
              fx.createDinhDragonCarpAscent(player.x + dir * 36, player.y || 580, dir);
            }
            fx.createUltimateBlast(player.x + dir * 40, (player.y || 580) - 60, {
              primary: '#10b981',
              secondary: '#fde047',
              flash: '#d1fae5'
            });
            fx.triggerScreenShake(18, 0.42);
            if (typeof fx.addFloatingText === 'function') {
              fx.addFloatingText('🎏 CÁ CHÉP VƯỢT VŨ MÔN!', player.x, (player.y || 580) - 135, 'crit');
            }
          }
          for (const e of enemies) {
            if (e && !e.isDead && Math.hypot(e.x - player.x, (e.y - player.y) * 1.4) <= 270) {
              hitEnemy(e, inPvp ? 78 : 96, 15, true);
              e.slowTimer = Math.max(e.slowTimer || 0, 2.0);
              e.speedMul = Math.min(e.speedMul || 1, 0.55);
            }
          }
          player.setState('idle');
        }
      }
    },

    // =========================================================================
    // 7. ĐỒNG MINH CHI VIỆN: KHÔNG ĐĂNG KÝ LÀM ALLY ĐỘC LẬP (GIỮ NGUYÊN 8 ĐỒNG MINH)
    // =========================================================================
    ally: null
  });
})();
