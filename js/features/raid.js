/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/features/raid.js - Khu Vực RAID Trực Quan (Solo & Online 2P theo Biên Niên Sử 3)
 * Lưu ý thiết kế: CHỈ mở khóa tướng độc quyền Raid (danhthuan, daotu). Tướng cốt truyện & shop KHÔNG đổi qua Raid.
 */

(function () {
  const RAID_ZONES = [
    {
      id: 'thuy_cac',
      badge: 'RAID I • HỌ ĐÌNH',
      name: 'THIÊN TRÌ THỦY CÁC (TÂY HỒ)',
      subtitle: 'Bảo vệ trại cá Koi trước quân đòi nợ & Long Vương',
      bannerImg: 'assets/images/maps/world_1.jpg',
      zoneAvatar: 'assets/images/characters/char_danhthuan.png',
      accent: '#10b981',
      materialId: 'koi_jade',
      materialName: 'Lệnh Bài Cá Koi',
      materialIcon: '🎏',
      arenaStage: 9,
      stages: [
        {
          title: 'Ải 1: Bến Thuyền',
          desc: 'Tay sai & Hắc Đạo',
          avatar: 'assets/images/cards/card_pvp_event.jpg',
          enemies: [
            { type: 'thug', x: 760, faction: 'trieu' },
            { type: 'blade', x: 860, faction: 'hua' },
            { type: 'thrower', x: 950, faction: 'trieu' },
            { type: 'baton', x: 1030, faction: 'hua' }
          ]
        },
        {
          title: 'Ải 2: Thiết Quyền',
          desc: 'Phó Trùm Thiết Quyền',
          avatar: 'assets/images/cards/card_map_expand.jpg',
          bossClass: 'BossThietQuyen',
          bossName: 'Võ Sĩ Thiết Quyền',
          bossTitle: 'Phó Trùm Phá Đầm Tây Hồ',
          bossHpScale: 0.72,
          escorts: [{ type: 'shield', x: 960, faction: 'hua' }]
        },
        {
          title: 'Ải 3: Long Vương',
          desc: 'Trùm Cuối Thủy Các',
          avatar: 'assets/images/cards/card_bossrush_arena.jpg',
          bossClass: 'BossLongVuong',
          bossName: 'Long Vương',
          bossTitle: 'Trùm Đột Kích Thiên Trì',
          bossHpScale: 0.85,
          escorts: [{ type: 'guard', x: 980, faction: 'trieu' }]
        }
      ],
      unlockTargets: [
        { charId: 'danhthuan', cost: 12, label: 'ĐÌNH DANH THUẦN — Gia Chủ Họ ĐÌNH' }
      ],
      unlockSkins: [
        { charId: 'danhthuan', skinId: 'thudam', cost: 6, label: 'SKIN THỦ ĐẦM TÂY HỒ — Đình Danh Thuần', image: 'assets/images/characters/char_danhthuan_thudam.png' }
      ],
      exchangeReward: { cost: 6, gold: 800, diamonds: 35 }
    },
    {
      id: 'doan_nghia',
      badge: 'RAID II • HỌ NGÔ',
      name: 'ĐOẠN NGHĨA ĐÀI & HỒ TÂY',
      subtitle: 'Sương mù Tô Châu & bí kỹ Thái Cực Điếu Pháp',
      bannerImg: 'assets/images/maps/world_4.jpg',
      zoneAvatar: 'assets/images/characters/char_daotu.png',
      accent: '#14b8a6',
      materialId: 'taichi_hook',
      materialName: 'Ấn Tín Thái Cực',
      materialIcon: '🎣',
      arenaStage: 20,
      stages: [
        {
          title: 'Ải 1: Hoa Viên',
          desc: 'Ám vệ Song Đao',
          avatar: 'assets/images/cards/card_map_expand.jpg',
          enemies: [
            { type: 'dodger', x: 760, faction: 'ngo' },
            { type: 'blade', x: 850, faction: 'ngo' },
            { type: 'brawler', x: 940, faction: 'ngo' },
            { type: 'dodger', x: 1030, faction: 'ngo' }
          ]
        },
        {
          title: 'Ải 2: Dung Hải',
          desc: 'Phó Trùm Song Đao',
          avatar: 'assets/images/characters/char_dunghai.png',
          bossClass: 'BossDungHai',
          bossName: 'Phó Dung Hải',
          bossTitle: 'Song Đao Hắc Long Giang',
          bossHpScale: 0.78,
          escorts: [{ type: 'thrower', x: 970, faction: 'ngo' }]
        },
        {
          title: 'Ải 3: Giang Mạnh',
          desc: 'BOSS Gia Chủ Họ Ngô',
          avatar: 'assets/images/characters/char_giangmanh.png',
          bossClass: 'BossGiangManh',
          bossName: 'Ngô Giang Mạnh',
          bossTitle: 'Đoạn Nghĩa Võ Thần',
          bossHpScale: 0.85,
          escorts: []
        }
      ],
      unlockTargets: [
        { charId: 'daotu', cost: 12, label: 'NGÔ ĐÀO TỬ — Thái Cực Điếu Pháp' }
      ],
      exchangeReward: { cost: 6, gold: 800, diamonds: 35 }
    },
    {
      id: 'ban_ngoc',
      badge: 'RAID III • KHO BÁU',
      name: 'BÀN NGỌC BA PHE & KIM TIÊM',
      subtitle: 'Hộ tống y quán Bảo Tử Mặc — Săn rương Vàng & Kim Cương',
      bannerImg: 'assets/images/maps/world_2.jpg',
      zoneAvatar: 'assets/images/cards/card_ho_pho.jpg',
      accent: '#38bdf8',
      materialId: 'jade_covenant',
      materialName: 'Ngọc Ấn Giao Ước',
      materialIcon: '🪬',
      arenaStage: 12,
      stages: [
        {
          title: 'Ải 1: Y Quán',
          desc: 'Chủ nợ phá y quán',
          avatar: 'assets/images/cards/card_ho_pho.jpg',
          enemies: [
            { type: 'thug', x: 740, faction: 'hua' },
            { type: 'baton', x: 840, faction: 'hua' },
            { type: 'dodger', x: 930, faction: 'hua' },
            { type: 'thrower', x: 1020, faction: 'hua' }
          ]
        },
        {
          title: 'Ải 2: Huyết Ảnh',
          desc: 'Đánh tráo ngọc cổ',
          avatar: 'assets/images/effects/than_trung_crow.png',
          bossClass: 'BossHuyetAnh',
          bossName: 'Đội Trưởng Huyết Ảnh',
          bossTitle: 'Sát Thủ Đánh Tráo Ngọc Cổ',
          bossHpScale: 0.90,
          escorts: [{ type: 'blade', x: 970, faction: 'hua' }]
        },
        {
          title: 'Ải 3: Hắc Lang',
          desc: 'Đao Phủ Hội Hứa',
          avatar: 'assets/images/effects/nga_quy_fiend.png',
          bossClass: 'BossHacLang',
          bossName: 'Đao Thủ Hắc Lang',
          bossTitle: 'Đao Phủ Hội Hứa Vũ Đại',
          bossHpScale: 1.15,
          escorts: [{ type: 'shield', x: 980, faction: 'hua' }]
        }
      ],
      // Chỉ tướng độc quyền Raid mới mở khóa ở Raid — tuyệt đối KHÔNG đổi tướng cốt truyện
      unlockTargets: [],
      exchangeReward: { cost: 6, gold: 1250, diamonds: 55 }
    },
    {
      id: 'tu_cam_thanh',
      badge: 'RAID IV • TỔNG PHẢN CÔNG',
      name: 'TỬ CẤM THÀNH & HẦM MA CAO',
      subtitle: 'Xuyên phá máy chủ Ma Cao — Kho báu đại gia tộc',
      bannerImg: 'assets/images/maps/world_5.jpg',
      zoneAvatar: 'assets/images/characters/char_vinhtam.png',
      accent: '#f59e0b',
      materialId: 'crimson_core',
      materialName: 'Mảnh Xích Huyết',
      materialIcon: '💠',
      arenaStage: 17,
      stages: [
        {
          title: 'Ải 1: Hầm Ma Cao',
          desc: 'Phó Trùm Hắc Lang',
          avatar: 'assets/images/effects/vinhtam_helicopter.png',
          bossClass: 'BossHacLang',
          bossName: 'Đao Thủ Hắc Lang',
          bossTitle: 'Lính Đánh Thuê Ma Cao',
          bossHpScale: 0.95,
          escorts: [
            { type: 'thrower', x: 940, faction: 'hua' },
            { type: 'shield', x: 1020, faction: 'hua' }
          ]
        },
        {
          title: 'Ải 2: Đình An',
          desc: 'Thiết Bích Hộ Vệ',
          avatar: 'assets/images/characters/char_dinhan.png',
          bossClass: 'BossDinhAn',
          bossName: 'Triệu Đình An',
          bossTitle: 'Nhị Gia Thiết Bích',
          bossHpScale: 0.80,
          escorts: [{ type: 'armored', x: 970, faction: 'trieu' }]
        },
        {
          title: 'Ải 3: Vinh Tâm',
          desc: 'Bá Chủ Đại Điện',
          avatar: 'assets/images/characters/char_vinhtam.png',
          bossClass: 'BossVinhTam',
          bossName: 'Triệu Vinh Tâm',
          bossTitle: 'Bá Chủ Đại Điện Bắc Kinh',
          bossHpScale: 0.88,
          escorts: []
        }
      ],
      unlockTargets: [],
      unlockSkins: [
        { charId: 'dinhan', skinId: 'loigiap', cost: 10, label: '⚡ SKIN TỬ LÔI HẮC LÂN (TÍM) — Triệu Đình An', image: 'assets/images/characters/char_dinhan_loigiap.jpg' }
      ],
      exchangeReward: { cost: 6, gold: 1800, diamonds: 80 }
    }
  ];

  const RAID_DIFFICULTIES = [
    { id: 'normal', name: 'THƯỜNG', desc: '1.0× HP', hpMul: 1.0, speedMul: 1.0, dropQty: 3, gold: 400, diamonds: 15 },
    { id: 'elite', name: 'TINH ANH', desc: '1.35× HP', hpMul: 1.35, speedMul: 1.1, dropQty: 5, gold: 750, diamonds: 28 },
    { id: 'nightmare', name: 'ÁC MỘNG', desc: '1.7× HP', hpMul: 1.7, speedMul: 1.2, dropQty: 8, gold: 1200, diamonds: 45 }
  ];

  const ENEMY_CLASS_MAP = {
    thug: () => window.EnemyThug || window.BaseEnemy,
    blade: () => window.EnemyBlade || window.BaseEnemy,
    thrower: () => window.EnemyThrower || window.BaseEnemy,
    baton: () => window.EnemyBaton || window.BaseEnemy,
    dodger: () => window.EnemyDodger || window.BaseEnemy,
    brawler: () => window.EnemyBrawler || window.BaseEnemy,
    guard: () => window.EnemyGuard || window.BaseEnemy,
    shield: () => window.EnemyShield || window.BaseEnemy,
    armored: () => window.EnemyArmored || window.BaseEnemy
  };

  const BOSS_CLASS_MAP = {
    BossHacLang: () => window.BossHacLang,
    BossThietQuyen: () => window.BossThietQuyen,
    BossHuyetAnh: () => window.BossHuyetAnh,
    BossLongVuong: () => window.BossLongVuong,
    BossBichLam: () => window.BossBichLam || window.BossBichlam,
    BossDungHai: () => window.BossDungHai,
    BossHoangAnh: () => window.BossHoangAnh,
    BossDinhAn: () => window.BossDinhAn,
    BossVinhTam: () => window.BossVinhTam,
    BossGiangManh: () => window.BossGiangManh
  };

  class RaidManager {
    constructor() {
      this.modal = null;
      this.selectedRaidId = RAID_ZONES[0].id;
      this.selectedDiffId = 'normal';
      this.selectedHeroId = 'nghi';
      this.selectedAllyId = 'auto';
      this.playMode = 'solo'; // 'solo' | 'coop'
      this.activeRaid = null;
      this.lastLootSummary = null;
      this._returnToOnline = false;
      this._returnToCharSelect = false;
      this._advanceTimer = null;
      this._postVictoryTimer = null;
    }

    getZones() {
      return RAID_ZONES;
    }

    getDifficulties() {
      return RAID_DIFFICULTIES;
    }

    getZone(raidId) {
      return RAID_ZONES.find((z) => z.id === raidId) || RAID_ZONES[0];
    }

    getDifficulty(diffId) {
      return RAID_DIFFICULTIES.find((d) => d.id === diffId) || RAID_DIFFICULTIES[0];
    }

    getMaterialBalance(matId) {
      const sm = window.saveManager;
      if (!sm || typeof sm.getRaidMaterial !== 'function') return 0;
      return sm.getRaidMaterial(matId);
    }

    _resolveDefaultOwnedHero() {
      const sm = window.saveManager;
      const saved = (sm && sm.data && sm.data.selectedCharacter) || 'nghi';
      if (!sm || typeof sm.isCharacterUnlocked !== 'function') return saved;
      if (sm.isCharacterUnlocked(saved)) return saved;
      const first = (window.CHAR_SLOTS || []).find((s) => s && !s.isLocked && sm.isCharacterUnlocked(s.id));
      return (first && first.id) || 'nghi';
    }

    _getHeroPortrait(charId) {
      const slot = (window.CHAR_SLOTS || []).find((s) => s && s.id === charId);
      return (slot && slot.image) || 'assets/images/characters/char_hero_nghi.png';
    }

    _syncHostRoomConfig() {
      const om = window.onlineManager;
      if (om && om.room && om.room.mode === 'raid' && om.slot === 1) {
        om.raidId = this.selectedRaidId;
        om.diffId = this.selectedDiffId;
        om.send({
          type: 'update_lobby',
          mode: 'raid',
          raidId: this.selectedRaidId,
          diffId: this.selectedDiffId,
          charId: this.selectedHeroId,
          allyId: this.selectedAllyId
        });
      }
    }

    openModal(opts = {}) {
      if (typeof opts.returnToOnline === 'boolean') this._returnToOnline = opts.returnToOnline;
      if (typeof opts.returnToCharSelect === 'boolean') this._returnToCharSelect = opts.returnToCharSelect;
      if (opts.playMode === 'coop' || opts.playMode === 'solo') this.playMode = opts.playMode;
      if (opts.focusCharId) {
        const matchZone = RAID_ZONES.find((z) =>
          (z.unlockTargets || []).some((t) => t.charId === opts.focusCharId)
        );
        if (matchZone) this.selectedRaidId = matchZone.id;
      }
      this.selectedHeroId = this._resolveDefaultOwnedHero();
      if (window.saveManager && window.saveManager.data && window.saveManager.data.selectedAlly) {
        this.selectedAllyId = window.saveManager.data.selectedAlly;
      }

      if (window.uiCore && typeof window.uiCore.hideAllModals === 'function') {
        window.uiCore.hideAllModals(['raid-modal']);
      }
      this.createModalDOM();
      if (!this.modal) return;
      if (window.uiCore && typeof window.uiCore.showModal === 'function') {
        window.uiCore.showModal(this.modal);
      } else {
        this.modal.classList.remove('hidden');
      }
      this.render();
    }

    closeModal(opts = {}) {
      const returnParent = opts.returnToParent !== false;
      if (this.modal) {
        if (window.uiCore && typeof window.uiCore.hideModal === 'function') {
          window.uiCore.hideModal(this.modal);
        } else {
          this.modal.classList.add('hidden');
        }
      }
      if (!returnParent) return;
      if (this._returnToOnline && window.onlineManager && typeof window.onlineManager.openModal === 'function') {
        this._returnToOnline = false;
        window.onlineManager.openModal();
      } else if (this._returnToCharSelect && window.menuManager && typeof window.menuManager.openCharSelect === 'function') {
        this._returnToCharSelect = false;
        window.menuManager.openCharSelect();
      }
    }

    createModalDOM() {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      const existing = document.getElementById('raid-modal');
      if (existing) {
        this.modal = existing;
        return;
      }
      const modal = document.createElement('div');
      modal.id = 'raid-modal';
      modal.className = 'modal-overlay hidden';
      modal.innerHTML = `
        <div class="modal-card wide-card raid-modal-card">
          <button class="modal-close-icon" id="btn-raid-close-x" aria-label="Đóng">&times;</button>
          <div class="raid-header">
            <div class="raid-title-group">
              <span class="raid-kicker">🐉 KHU VỰC ĐỘT KÍCH GIA TỘC • BIÊN NIÊN SỬ 3</span>
              <h2 class="raid-title">RAID MODE — VƯỢT ẢI SĂN ĐỒ</h2>
            </div>
            <div id="raid-bag-bar" class="raid-bag-bar"></div>
          </div>

          <div id="raid-result-banner" class="raid-result-banner hidden"></div>

          <div class="raid-main-grid">
            <div id="raid-zones-col" class="raid-zones-col"></div>
            <div id="raid-detail-col" class="raid-detail-col"></div>
          </div>

          <div class="raid-footer">
            <button id="btn-raid-back" class="btn btn-secondary" type="button">◀ QUAY LẠI</button>
            <div style="display:flex; gap:8px; align-items:center;">
              <span id="raid-clear-summary" style="font-size:11.5px; color:#cbd5e1;"></span>
              <button id="btn-raid-launch" class="btn btn-primary raid-launch-btn" type="button">⚔️ BẮT ĐẦU SOLO (3 ẢI)</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      this.modal = modal;

      const closeX = document.getElementById('btn-raid-close-x');
      const backBtn = document.getElementById('btn-raid-back');
      const launchBtn = document.getElementById('btn-raid-launch');
      if (closeX) closeX.addEventListener('click', () => this.closeModal());
      if (backBtn) backBtn.addEventListener('click', () => this.closeModal());
      if (launchBtn) {
        launchBtn.addEventListener('click', () => {
          const om = window.onlineManager;
          if (this.playMode === 'coop' && om && om.room && om.room.mode === 'raid') {
            if (om.slot === 1) {
              om.syncLobbyProfile();
              om.send({ type: 'start_match' });
            }
            return;
          }
          this.launchRaid(this.selectedRaidId, this.selectedDiffId);
        });
      }
    }

    renderOnlineRoomSection() {
      if (!this.modal || this.modal.classList.contains('hidden')) return;
      if (this.playMode === 'coop') {
        const om = window.onlineManager;
        if (om && om.room && om.room.mode === 'raid' && om.room.raidId && om.slot !== 1) {
          this.selectedRaidId = om.room.raidId;
          if (om.room.diffId) this.selectedDiffId = om.room.diffId;
        }
        this.render();
      }
    }

    render() {
      if (!this.modal || typeof document === 'undefined') return;
      const sm = window.saveManager;
      const om = window.onlineManager;
      const zone = this.getZone(this.selectedRaidId);
      const diff = this.getDifficulty(this.selectedDiffId);

      // 1. Top Bag Bar
      const bagBar = document.getElementById('raid-bag-bar');
      if (bagBar) {
        bagBar.innerHTML = RAID_ZONES.map((z) => {
          const qty = this.getMaterialBalance(z.materialId);
          return `<span class="raid-mat-pill" title="${z.materialName}">${z.materialIcon} <strong>${qty}</strong></span>`;
        }).join('');
      }

      // 2. Victory Summary Banner
      const bannerEl = document.getElementById('raid-result-banner');
      if (bannerEl) {
        if (this.lastLootSummary) {
          const r = this.lastLootSummary;
          bannerEl.classList.remove('hidden');
          bannerEl.innerHTML = `
            <span>🏆 <strong>THẮNG ${r.zoneName} [${r.diffName}] • HẠNG ${r.rank} (${r.timeStr})</strong> — +${r.dropQty} ${r.matIcon}, +${r.gold}🪙, +${r.diamonds}💎</span>
            <button id="btn-raid-dismiss-loot" class="btn btn-sm btn-secondary" type="button">✕</button>
          `;
          const disBtn = document.getElementById('btn-raid-dismiss-loot');
          if (disBtn) {
            disBtn.onclick = () => {
              this.lastLootSummary = null;
              this.render();
            };
          }
        } else {
          bannerEl.classList.add('hidden');
        }
      }

      // 3. Back button label
      const backBtn = document.getElementById('btn-raid-back');
      if (backBtn) {
        backBtn.textContent = this._returnToOnline
          ? '◀ QUAY LẠI ĐẤU ONLINE'
          : (this._returnToCharSelect ? '◀ QUAY LẠI CHỌN TƯỚNG' : '◀ ĐÓNG');
      }

      // 4. Left Visual Zone Cards
      const zonesCol = document.getElementById('raid-zones-col');
      if (zonesCol) {
        zonesCol.innerHTML = '';
        RAID_ZONES.forEach((z) => {
          const qty = this.getMaterialBalance(z.materialId);
          const clearInfo = (sm && sm.data && sm.data.raidClears && sm.data.raidClears[z.id]) || null;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `raid-zone-card${z.id === zone.id ? ' active' : ''}`;
          card.setAttribute('data-raid-id', z.id);
          if (z.bannerImg) card.style.backgroundImage = `url('${z.bannerImg}')`;

          const target = (z.unlockTargets || [])[0];
          const targetBadge = target
            ? `<span class="raid-zone-mini-hero"><img src="${this._getHeroPortrait(target.charId)}" alt="">${target.charId === 'danhthuan' ? 'Danh Thuần' : 'Đào Tử'}</span>`
            : `<span class="raid-zone-mini-hero">🪙 Kho Báu</span>`;

          card.innerHTML = `
            <img class="raid-zone-thumb" src="${z.zoneAvatar}" alt="${z.name}">
            <div class="raid-zone-info">
              <div class="raid-zone-top">
                <span class="raid-zone-badge">${z.badge}</span>
                <span style="font-size:10px; white-space:nowrap; flex-shrink:0; color:${clearInfo ? '#86efac' : '#cbd5e1'};">${clearInfo ? `✓ ${clearInfo.count} lần` : '3 Ải'}</span>
              </div>
              <div class="raid-zone-title">${z.materialIcon} ${z.name}</div>
              <div class="raid-zone-drop">
                <span>${z.materialIcon} Có: ${qty}</span>
                ${targetBadge}
              </div>
            </div>
          `;
          card.addEventListener('click', () => {
            this.selectedRaidId = z.id;
            this._syncHostRoomConfig();
            this.render();
          });
          zonesCol.appendChild(card);
        });
      }

      // 5. Right Column: Compact Visual Detail + Mode (Solo / Online 2P)
      const detailCol = document.getElementById('raid-detail-col');
      if (detailCol) {
        const curMat = this.getMaterialBalance(zone.materialId);
        const stagesHtml = zone.stages.map((st, idx) => `
          <div class="raid-stage-visual-card${idx === zone.stages.length - 1 ? ' boss-final' : ''}">
            <img class="raid-stage-avatar" src="${st.avatar || zone.zoneAvatar}" alt="">
            <div class="raid-stage-meta">
              <strong>${st.title}</strong>
              <span>${st.desc}</span>
            </div>
          </div>
        `).join('');

        const diffsHtml = RAID_DIFFICULTIES.map((d) => `
          <button type="button" class="raid-diff-btn${d.id === diff.id ? ' active' : ''}" data-raid-diff="${d.id}">
            <strong>${d.name} • +${d.dropQty} ${zone.materialIcon}</strong>
            <span>${d.desc} • +${d.gold}🪙 +${d.diamonds}💎</span>
          </button>
        `).join('');

        const unlockItems = (zone.unlockTargets || []).map((t) => {
          const isOwned = sm && typeof sm.isCharacterUnlocked === 'function' && sm.isCharacterUnlocked(t.charId);
          const pct = Math.min(100, Math.round((curMat / t.cost) * 100));
          const canUnlock = !isOwned && curMat >= t.cost;
          const img = this._getHeroPortrait(t.charId);
          return `
            <div class="raid-unlock-item">
              <img class="raid-unlock-avatar" src="${img}" alt="${t.charId}">
              <div class="raid-unlock-meta">
                <strong>${t.label}</strong>
                <span>${isOwned ? '✔ Đã sở hữu (Vào được PvP 1v1)' : `Độc quyền Raid: ${curMat} / ${t.cost} ${zone.materialIcon} ${zone.materialName}`}</span>
                ${isOwned ? '' : `<div class="raid-prog-track"><div class="raid-prog-fill" style="width:${pct}%"></div></div>`}
              </div>
              <button type="button" class="btn btn-sm ${isOwned ? 'btn-secondary' : (canUnlock ? 'btn-primary' : 'btn-secondary')}" data-raid-unlock="${t.charId}" data-raid-cost="${t.cost}" ${isOwned || !canUnlock ? 'disabled' : ''}>
                ${isOwned ? '✓ SỞ HỮU' : (canUnlock ? '🔓 MỞ NGAY' : `THIẾU ${t.cost - curMat}`)}
              </button>
            </div>
          `;
        }).join('');

        const unlockSkinItems = (zone.unlockSkins || []).map((sk) => {
          const isOwned = sm && typeof sm.isSkinUnlocked === 'function' && sm.isSkinUnlocked(sk.charId, sk.skinId);
          const pct = Math.min(100, Math.round((curMat / sk.cost) * 100));
          const canUnlock = !isOwned && curMat >= sk.cost;
          const img = sk.image || this._getHeroPortrait(sk.charId);
          return `
            <div class="raid-unlock-item">
              <img class="raid-unlock-avatar" src="${img}" alt="${sk.skinId}">
              <div class="raid-unlock-meta">
                <strong>${sk.label}</strong>
                <span>${isOwned ? '✔ Đã sở hữu trang phục' : `Skin Phàm Phẩm: ${curMat} / ${sk.cost} ${zone.materialIcon} ${zone.materialName}`}</span>
                ${isOwned ? '' : `<div class="raid-prog-track"><div class="raid-prog-fill" style="width:${pct}%"></div></div>`}
              </div>
              <button type="button" class="btn btn-sm ${isOwned ? 'btn-secondary' : (canUnlock ? 'btn-primary' : 'btn-secondary')}" data-raid-skin-unlock="${sk.charId}:${sk.skinId}" data-raid-cost="${sk.cost}" ${isOwned || !canUnlock ? 'disabled' : ''}>
                ${isOwned ? '✓ SỞ HỮU' : (canUnlock ? '👕 ĐỔI SKIN' : `THIẾU ${sk.cost - curMat}`)}
              </button>
            </div>
          `;
        }).join('');

        const ex = zone.exchangeReward;
        const canExchange = ex && curMat >= ex.cost;
        const exchangeHtml = ex ? `
          <div class="raid-unlock-item" style="border-style:dashed;">
            <img class="raid-unlock-avatar" src="assets/images/cards/card_bossrush_arena.jpg" alt="Kho Báu">
            <div class="raid-unlock-meta">
              <strong>🎁 RƯƠNG TÀI NGUYÊN: ${ex.cost} ${zone.materialIcon} → +${ex.gold}🪙 &amp; +${ex.diamonds}💎</strong>
              <span>Đổi ${zone.materialName} (Đang có: ${curMat}) lấy tài nguyên nâng cấp gia tộc</span>
            </div>
            <button type="button" class="btn btn-sm ${canExchange ? 'btn-primary' : 'btn-secondary'}" id="btn-raid-exchange" ${canExchange ? '' : 'disabled'}>
              ${canExchange ? `ĐỔI (-${ex.cost} ${zone.materialIcon})` : `CẦN ${ex.cost} ${zone.materialIcon}`}
            </button>
          </div>
        ` : '';

        const allSlots = (window.CHAR_SLOTS || []).filter((s) => s && !s.isLocked);
        const heroOptions = allSlots.map((s) => {
          const owned = !sm || typeof sm.isCharacterUnlocked !== 'function' || sm.isCharacterUnlocked(s.id);
          const selected = s.id === this.selectedHeroId ? ' selected' : '';
          const dis = owned ? '' : ' disabled';
          return `<option value="${s.id}"${selected}${dis}>${owned ? s.fullName || s.slotName : `🔒 ${s.fullName || s.slotName}`}</option>`;
        }).join('');

        const allies = [
          { id: 'auto', name: '✦ Tự Động Theo Hồi' },
          { id: 'bichlam', name: '❖ Đình Bích Lâm' },
          { id: 'hoanganh', name: '◈ Phó Đặng Hoàng Anh' },
          { id: 'dunghai', name: '⚔ Phó Dung Hải' },
          { id: 'dinhan', name: '🛡 Triệu Đình An' },
          { id: 'huavudai', name: '⚜ Hứa Vũ Đại' },
          { id: 'giangmanh', name: '❄ Ngô Giang Mạnh' },
          { id: 'danempho', name: '⚡ Đàn Em Họ Phó' },
          { id: 'nghi', name: '🐉 Ngô Nhất Nghị' },
          { id: 'vananh', name: '🔫 Phó Văn Anh' },
          { id: 'daotu', name: '🎣 Ngô Đào Tử' },
          { id: 'none', name: '✵ Độc Hành' }
        ];
        const allyOptions = allies.map((a) => {
          const unlocked = !sm || typeof sm.isAllyUnlocked !== 'function' || sm.isAllyUnlocked(a.id);
          const dis = unlocked ? '' : ' disabled';
          const sel = a.id === this.selectedAllyId ? ' selected' : '';
          return `<option value="${a.id}"${sel}${dis}>${unlocked ? a.name : `🔒 ${a.name}`}</option>`;
        }).join('');

        // Online 2P Raid Room HTML
        const inRaidRoom = !!(om && om.room && om.room.mode === 'raid');
        const raidRooms = (om && Array.isArray(om.rooms) ? om.rooms : []).filter((r) => r && r.mode === 'raid' && r.status === 'waiting');
        let coopSectionHtml = '';
        if (this.playMode === 'coop') {
          if (inRaidRoom) {
            const players = om.room.players || [];
            const p1 = players.find((p) => p.slot === 1);
            const p2 = players.find((p) => p.slot === 2);
            const me = players.find((p) => p.slot === om.slot);
            const myReady = !!(me && me.ready);
            const renderSlot = (p, title) => p ? `
              <div class="raid-coop-slot">
                <img src="${this._getHeroPortrait(p.charId)}" alt="">
                <div class="raid-coop-slot-meta">
                  <strong>${title}: ${p.name}</strong>
                  <span>${(window.CHARACTERS && window.CHARACTERS[p.charId] && window.CHARACTERS[p.charId].name) || p.charId} • ${p.ready ? '✅ Sẵn sàng' : '⏳ Chờ'}</span>
                </div>
              </div>` : `
              <div class="raid-coop-slot">
                <div class="raid-coop-slot-meta">
                  <strong>${title}: Đang chờ bạn...</strong>
                  <span>Gửi mã #${om.room.code} cho bạn bè vào phòng</span>
                </div>
              </div>`;
            coopSectionHtml = `
              <div class="raid-coop-panel">
                <div class="raid-coop-bar">
                  <span class="raid-zone-badge">PHÒNG RAID #${om.room.code}</span>
                  <button type="button" id="btn-raid-copy-code" class="btn btn-sm btn-secondary">📋 Copy Mã #${om.room.code}</button>
                  <button type="button" id="btn-raid-ready-toggle" class="btn btn-sm ${myReady ? 'btn-primary' : 'btn-secondary'}">${myReady ? '✓ ĐÃ SẴN SÀNG' : '⏳ SẴN SÀNG'}</button>
                  <button type="button" id="btn-raid-leave-room" class="btn btn-sm btn-secondary">🚪 Rời Phòng</button>
                </div>
                <div class="raid-coop-slots">
                  ${renderSlot(p1, '👑 P1')}
                  ${renderSlot(p2, '🤝 P2')}
                </div>
              </div>
            `;
          } else {
            const roomPills = raidRooms.length
              ? raidRooms.map((r) => `<button type="button" class="btn btn-sm btn-secondary" data-raid-join-code="${r.code}">🐉 #${r.code} (${r.hostName || 'P1'})</button>`).join('')
              : '<span style="font-size:11px; color:#94a3b8;">Chưa có phòng Raid công khai — hãy bấm Mở Phòng Raid!</span>';
            coopSectionHtml = `
              <div class="raid-coop-panel">
                <div class="raid-coop-bar">
                  <button type="button" id="btn-raid-create-room" class="btn btn-sm btn-primary">➕ MỞ PHÒNG RAID ONLINE</button>
                  <input id="raid-join-code-input" class="online-input" style="max-width:130px; padding:4px 8px; font-size:12px;" maxlength="6" placeholder="Mã phòng...">
                  <button type="button" id="btn-raid-join-code" class="btn btn-sm btn-secondary">🔑 VÀO PHÒNG</button>
                  <button type="button" id="btn-raid-refresh-rooms" class="btn btn-sm btn-secondary">↻</button>
                </div>
                <div class="raid-coop-room-pills">${roomPills}</div>
              </div>
            `;
          }
        }

        detailCol.innerHTML = `
          <div class="raid-visual-hero-banner" style="background-image:url('${zone.bannerImg}')">
            <div class="raid-vhb-left">
              <h3>${zone.materialIcon} ${zone.name}</h3>
              <p>${zone.subtitle}</p>
            </div>
            <div class="raid-vhb-right">
              <span class="raid-zone-badge">Rơi ${diff.dropQty} ${zone.materialIcon} • +${diff.gold}🪙</span>
            </div>
          </div>
          <div class="raid-stages-visual-strip">${stagesHtml}</div>
          <div class="raid-diff-row">${diffsHtml}</div>
          <div class="raid-unlock-box">
            ${unlockItems}
            ${unlockSkinItems}
            ${exchangeHtml}
          </div>
          <div class="raid-play-section">
            <div class="raid-mode-tabs">
              <button type="button" class="raid-mode-tab${this.playMode === 'solo' ? ' active' : ''}" data-raid-playmode="solo">⚔️ ĐI 1 MÌNH (SOLO)</button>
              <button type="button" class="raid-mode-tab${this.playMode === 'coop' ? ' active' : ''}" data-raid-playmode="coop">🌐 ĐÁNH ONLINE CÙNG BẠN (2P)</button>
            </div>
            <div class="raid-loadout-row">
              <div class="raid-hero-picker">
                <img src="${this._getHeroPortrait(this.selectedHeroId)}" alt="">
                <select id="raid-hero-select" class="online-input">${heroOptions}</select>
              </div>
              <div class="raid-hero-picker">
                <select id="raid-ally-select" class="online-input">${allyOptions}</select>
              </div>
            </div>
            ${coopSectionHtml}
          </div>
        `;

        // Bind events cleanly
        detailCol.querySelectorAll('[data-raid-diff]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.selectedDiffId = btn.getAttribute('data-raid-diff') || 'normal';
            this._syncHostRoomConfig();
            this.render();
          });
        });

        detailCol.querySelectorAll('[data-raid-playmode]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.playMode = btn.getAttribute('data-raid-playmode') === 'coop' ? 'coop' : 'solo';
            if (this.playMode === 'coop' && om) {
              if (!om.connected) om.connect();
              else om.send({ type: 'list_rooms' });
            }
            this.render();
          });
        });

        detailCol.querySelectorAll('[data-raid-unlock]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const charId = btn.getAttribute('data-raid-unlock');
            const cost = Number(btn.getAttribute('data-raid-cost')) || 12;
            const res = this.claimUnlock(zone.id, charId, cost);
            if (res.ok && window.uiManager && typeof window.uiManager.showToast === 'function') {
              const cName = (window.CHARACTERS && window.CHARACTERS[charId] && window.CHARACTERS[charId].name) || charId.toUpperCase();
              window.uiManager.showToast(`🎉 ĐÃ MỞ KHÓA VĨNH VIỄN ${cName.toUpperCase()} TỪ RAID MODE!`);
            }
            this.render();
          });
        });

        detailCol.querySelectorAll('[data-raid-skin-unlock]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const raw = btn.getAttribute('data-raid-skin-unlock') || '';
            const [charId, skinId] = raw.split(':');
            const cost = Number(btn.getAttribute('data-raid-cost')) || 6;
            const res = this.claimSkinUnlock(zone.id, charId, skinId, cost);
            if (res.ok && window.uiManager && typeof window.uiManager.showToast === 'function') {
              window.uiManager.showToast('🧥 ĐÃ ĐỔI THÀNH CÔNG SKIN THỦ ĐẦM TÂY HỒ!');
            }
            this.render();
          });
        });

        const exBtn = document.getElementById('btn-raid-exchange');
        if (exBtn && ex) {
          exBtn.addEventListener('click', () => {
            if (!sm || !sm.spendRaidMaterial(zone.materialId, ex.cost)) return;
            if (typeof sm.addGold === 'function') sm.addGold(ex.gold);
            if (typeof sm.addDiamonds === 'function') sm.addDiamonds(ex.diamonds);
            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
              window.uiManager.showToast(`🎁 Đổi thành công +${ex.gold} Vàng & +${ex.diamonds} Kim Cương!`);
            }
            this.render();
          });
        }

        const heroSel = document.getElementById('raid-hero-select');
        if (heroSel) {
          heroSel.addEventListener('change', () => {
            this.selectedHeroId = heroSel.value || this._resolveDefaultOwnedHero();
            if (om) {
              om.charId = this.selectedHeroId;
              if (om.room && om.room.mode === 'raid') {
                om.send({ type: 'update_lobby', charId: this.selectedHeroId });
              }
            }
            this.render();
          });
        }
        const allySel = document.getElementById('raid-ally-select');
        if (allySel) {
          allySel.addEventListener('change', () => {
            this.selectedAllyId = allySel.value || 'auto';
            if (om && om.room && om.room.mode === 'raid') {
              om.send({ type: 'update_lobby', allyId: this.selectedAllyId });
            }
          });
        }

        const createBtn = document.getElementById('btn-raid-create-room');
        if (createBtn && om) {
          createBtn.addEventListener('click', () => {
            if (!om.connected) {
              om.connect();
              om._toast?.('Đang kết nối Máy chủ Online — vui lòng bấm lại sau giây lát!');
              return;
            }
            om.readProfileInputs();
            om.charId = this.selectedHeroId;
            om.allyId = this.selectedAllyId;
            om.raidId = this.selectedRaidId;
            om.diffId = this.selectedDiffId;
            om.send({
              type: 'create_room',
              mode: 'raid',
              raidId: this.selectedRaidId,
              diffId: this.selectedDiffId,
              roomName: `Raid ${zone.name.split('(')[0].trim()}`,
              name: om.playerName,
              charId: this.selectedHeroId,
              skinId: om.skinId || 'default',
              allyId: this.selectedAllyId
            });
          });
        }

        const joinBtn = document.getElementById('btn-raid-join-code');
        const joinInp = document.getElementById('raid-join-code-input');
        const doJoin = (code) => {
          if (!om || !code) return;
          if (!om.connected) { om.connect(); return; }
          om.readProfileInputs();
          om.send({
            type: 'join_room',
            code: String(code).trim().toUpperCase(),
            name: om.playerName,
            charId: this.selectedHeroId,
            skinId: om.skinId || 'default',
            allyId: this.selectedAllyId
          });
        };
        if (joinBtn) joinBtn.addEventListener('click', () => doJoin(joinInp ? joinInp.value : ''));
        detailCol.querySelectorAll('[data-raid-join-code]').forEach((b) => {
          b.addEventListener('click', () => doJoin(b.getAttribute('data-raid-join-code')));
        });
        const refreshBtn = document.getElementById('btn-raid-refresh-rooms');
        if (refreshBtn && om) refreshBtn.addEventListener('click', () => om.send({ type: 'list_rooms' }));

        const copyBtn = document.getElementById('btn-raid-copy-code');
        if (copyBtn && om && om.room) {
          copyBtn.addEventListener('click', () => {
            if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(om.room.code).catch(() => {});
            }
            om._toast?.(`📋 Đã sao chép mã phòng Raid #${om.room.code}!`);
          });
        }
        const readyBtn = document.getElementById('btn-raid-ready-toggle');
        if (readyBtn && om) readyBtn.addEventListener('click', () => om.send({ type: 'toggle_ready' }));
        const leaveBtn = document.getElementById('btn-raid-leave-room');
        if (leaveBtn && om) {
          leaveBtn.addEventListener('click', () => {
            om.send({ type: 'leave_room' });
            om.room = null;
            om.slot = 0;
            this.render();
          });
        }
      }

      // 6. Update footer CTA
      const launchBtn = document.getElementById('btn-raid-launch');
      if (launchBtn) {
        if (this.playMode === 'coop') {
          const inRoom = !!(om && om.room && om.room.mode === 'raid');
          const players = inRoom ? (om.room.players || []) : [];
          const allReady = players.length >= 2 && players.every((p) => p.ready === true);
          if (!inRoom) {
            launchBtn.disabled = true;
            launchBtn.textContent = '🌐 MỞ HOẶC VÀO PHÒNG RAID';
          } else if (om.slot === 1) {
            launchBtn.disabled = !allReady;
            launchBtn.textContent = allReady ? '🔥 KHAI CHIẾN RAID 2P' : (players.length < 2 ? '⏳ CHỜ ĐỒNG ĐỘI (1/2)...' : '⏳ CHỜ SẴN SÀNG...');
          } else {
            launchBtn.disabled = true;
            launchBtn.textContent = '⏳ CHỜ CHỦ PHÒNG BẮT ĐẦU';
          }
        } else {
          launchBtn.disabled = false;
          launchBtn.textContent = '⚔️ BẮT ĐẦU SOLO (3 ẢI)';
        }
      }

      const sumEl = document.getElementById('raid-clear-summary');
      if (sumEl) {
        sumEl.textContent = `Thưởng: +${diff.dropQty} ${zone.materialIcon} • +${diff.gold}🪙 • +${diff.diamonds}💎`;
      }
    }

    claimUnlock(raidId, charId, explicitCost = null) {
      const sm = window.saveManager;
      if (!sm || typeof sm.claimRaidCharacterUnlock !== 'function') return { ok: false, reason: 'no_save' };
      const cMeta = window.CHARACTERS && window.CHARACTERS[charId];
      // Bảo vệ cứng: tuyệt đối không đổi nhân vật cốt truyện / shop qua Raid
      if (cMeta && (!cMeta.raidExclusive || (cMeta.unlock && cMeta.unlock.type !== 'raid'))) {
        return { ok: false, reason: 'not_raid_exclusive' };
      }
      const zone = this.getZone(raidId);
      const target = (zone.unlockTargets || []).find((t) => t.charId === charId);
      if (!target) return { ok: false, reason: 'not_in_raid_zone' };
      const cost = explicitCost || target.cost || 12;
      return sm.claimRaidCharacterUnlock(charId, zone.materialId, cost);
    }

    claimSkinUnlock(raidId, charId, skinId, explicitCost = null) {
      const sm = window.saveManager;
      if (!sm || typeof sm.claimRaidSkinUnlock !== 'function') return { ok: false, reason: 'no_save' };
      const zone = this.getZone(raidId);
      const target = (zone.unlockSkins || []).find((t) => t.charId === charId && t.skinId === skinId);
      if (!target) return { ok: false, reason: 'not_in_raid_zone' };
      const cost = explicitCost || target.cost || 6;
      return sm.claimRaidSkinUnlock(charId, skinId, zone.materialId, cost);
    }

    _spawnStageEncounter(stageIdx) {
      const chal = this.activeRaid;
      const game = window.game;
      if (!chal || !game) return;
      const zone = chal.zone;
      const diff = chal.diff;
      const stageCfg = zone.stages[stageIdx];
      if (!stageCfg) return;

      chal.stageIndex = stageIdx;
      chal.stageTransitionPending = false;
      game.enemies = [];
      game.projectiles = [];
      game.currentBoss = null;

      if (stageCfg.bossClass) {
        const BossCls = BOSS_CLASS_MAP[stageCfg.bossClass] ? BOSS_CLASS_MAP[stageCfg.bossClass]() : null;
        if (BossCls) {
          const bossX = Math.min(860, (game.arenaMaxX || 1260) - 140);
          const boss = new BossCls(bossX, 580);
          boss.isBoss = true;
          boss._bossClassName = stageCfg.bossClass;
          boss.truceEnabled = false;
          boss.facing = -1;
          boss.title = stageCfg.bossTitle || boss.title;
          const onlineScale = chal.isOnline ? 1.25 : 1.0;
          const hpScale = (stageCfg.bossHpScale || 1.0) * (diff.hpMul || 1.0) * onlineScale;
          boss.maxHp = Math.max(400, Math.round((boss.maxHp || 2000) * hpScale));
          boss.hp = boss.maxHp;
          if (diff.speedMul && diff.speedMul !== 1.0) {
            boss.speed = Math.round((boss.speed || 180) * diff.speedMul);
          }
          game.currentBoss = boss;
          game.enemies.push(boss);
        }
      }

      const list = [...(stageCfg.enemies || []), ...(stageCfg.escorts || [])];
      list.forEach((spec, idx) => {
        const Cls = ENEMY_CLASS_MAP[spec.type] ? ENEMY_CLASS_MAP[spec.type]() : window.BaseEnemy;
        if (!Cls) return;
        const ex = Math.min((game.arenaMaxX || 1260) - 60, spec.x || (760 + idx * 90));
        const ey = 540 + ((idx % 3) - 1) * 32;
        const enemy = new Cls(ex, ey, spec.type);
        if (spec.faction) enemy.faction = spec.faction;
        if (diff.hpMul && diff.hpMul !== 1.0) {
          enemy.maxHp = Math.round((enemy.maxHp || 180) * diff.hpMul);
          enemy.hp = enemy.maxHp;
        }
        enemy.facing = -1;
        game.enemies.push(enemy);
      });

      if (window.uiManager) {
        const tag = chal.isOnline ? 'RAID 2P' : 'RAID';
        window.uiManager.setObjective(`🐉 ${tag} [${stageIdx + 1}/${zone.stages.length}]: ${stageCfg.title.toUpperCase()}`);
        if (game.currentBoss) {
          if (typeof window.uiManager.showBossHUD === 'function') window.uiManager.showBossHUD(game.currentBoss);
          if (typeof window.uiManager.showBossIntro === 'function') window.uiManager.showBossIntro(game.currentBoss);
        } else if (typeof window.uiManager.hideBossHUD === 'function') {
          window.uiManager.hideBossHUD();
        }
        window.uiManager.showAlertBanner(`⚔️ ${stageCfg.title.toUpperCase()} — ${zone.materialIcon} [${diff.name}]`);
      }
    }

    _prepareBattleArena(zone, diff, heroId, allyId, isOnline = false, onlineSlot = 1) {
      const game = window.game;
      if (!game) return;
      const sm = window.saveManager;

      if (this._advanceTimer) { clearTimeout(this._advanceTimer); this._advanceTimer = null; }
      if (this._postVictoryTimer) { clearTimeout(this._postVictoryTimer); this._postVictoryTimer = null; }

      this.closeModal({ returnToParent: false });
      if (window.menuManager && typeof window.menuManager.hideAll === 'function') {
        window.menuManager.hideAll();
      }
      if (window.uiManager) {
        window.uiManager.hideTitleScreen();
        if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
        if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
        if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
        window.uiManager.showHUD();
      }

      if (window.stageManager && typeof window.stageManager.setStage === 'function') {
        window.stageManager.setStage(zone.arenaStage || 9);
      }

      this.activeRaid = {
        zone,
        diff,
        heroId,
        allyId,
        isOnline,
        onlineSlot,
        stageIndex: 0,
        timeElapsed: 0,
        stageTransitionPending: false
      };

      if (typeof game.resetTransientModes === 'function') {
        game.resetTransientModes({ keepRaid: true });
      }
      game.isRaid = true;
      game.state = 'PLAYING';
      game.previousState = 'PLAYING';
      game.stageElapsedTime = 0;
      game.currentWaveActive = false;
      game.currentWaveIndex = 999;
      game.currentWaveRequiredEnemies = [];
      game.arenaLocked = true;
      game.arenaMinX = 40;
      game.arenaMaxX = 1260;
      game.combatMode = 'DUEL';
      game.camera.x = 0;
      game.camera.y = 0;
      game.camera.maxX = Math.max(0, game.arenaMaxX - game.width);

      if (window.combatSystem) {
        window.combatSystem.comboCount = 0;
        window.combatSystem.maxComboInStage = 0;
        window.combatSystem.totalHits = 0;
        window.combatSystem.perfectDodgeCount = 0;
      }

      if (game.player) {
        game.player.setCharacter(heroId);
        const eqSkin = (sm && typeof sm.getEquippedSkin === 'function') ? sm.getEquippedSkin(heroId) : 'default';
        game.player.equippedSkin = eqSkin || 'default';
        if (typeof game.player.setSkin === 'function') game.player.setSkin(game.player.equippedSkin);
        if (typeof game.player.applySelectedPassives === 'function') game.player.applySelectedPassives();
        game.player.reset(260, 580);
        if (typeof game.player.clearAllDebuffs === 'function') game.player.clearAllDebuffs();
        if (window.uiManager) {
          if (typeof window.uiManager.setCharacterHUD === 'function') window.uiManager.setCharacterHUD(game.player);
          window.uiManager.updatePlayerHp(game.player.hp, game.player.maxHp);
          window.uiManager.updatePlayerEnergy(game.player.energy, game.player.maxEnergy);
        }
      }

      if (window.allyManager) {
        window.allyManager.reset();
        window.allyManager.selectedAllyId = (allyId === heroId) ? 'auto' : allyId;
      }

      if (window.audioManager) {
        if (typeof window.audioManager.startBossBGM === 'function') window.audioManager.startBossBGM();
        window.audioManager.playGong(0.55);
      }
    }

    launchRaid(raidId = null, diffId = null) {
      const game = window.game;
      if (!game) return false;
      const zone = this.getZone(raidId || this.selectedRaidId);
      const diff = this.getDifficulty(diffId || this.selectedDiffId);
      const sm = window.saveManager;

      let heroId = this.selectedHeroId || this._resolveDefaultOwnedHero();
      if (sm && typeof sm.isCharacterUnlocked === 'function' && !sm.isCharacterUnlocked(heroId)) {
        heroId = this._resolveDefaultOwnedHero();
      }
      this.selectedRaidId = zone.id;
      this.selectedDiffId = diff.id;
      this.selectedHeroId = heroId;

      this._prepareBattleArena(zone, diff, heroId, this.selectedAllyId || 'auto', false, 1);
      this._spawnStageEncounter(0);
      return true;
    }

    startOnlineMatch(raidId, diffId, slot = 1) {
      const zone = this.getZone(raidId || this.selectedRaidId);
      const diff = this.getDifficulty(diffId || this.selectedDiffId);
      this.selectedRaidId = zone.id;
      this.selectedDiffId = diff.id;
      const heroId = this.selectedHeroId || this._resolveDefaultOwnedHero();
      this._prepareBattleArena(zone, diff, heroId, this.selectedAllyId || 'auto', true, slot);
      if (slot === 1) {
        this._spawnStageEncounter(0);
      } else if (window.game) {
        window.game.enemies = [];
        window.game.currentBoss = null;
      }
      return true;
    }

    update(dt) {
      const chal = this.activeRaid;
      const game = window.game;
      if (!chal || !game || game.state !== 'PLAYING') return;
      if (chal.isOnline && chal.onlineSlot !== 1) return; // Guest đồng bộ ải từ Host
      chal.timeElapsed += dt;

      if (chal.stageTransitionPending) return;
      const list = Array.isArray(game.enemies) ? game.enemies : [];
      const allCleared = list.length > 0 && list.every((e) => !e || e.isDead || (typeof e.hp === 'number' && e.hp <= 0));
      if (!allCleared) return;

      const nextIdx = chal.stageIndex + 1;
      if (nextIdx < chal.zone.stages.length) {
        chal.stageTransitionPending = true;
        if (game.player && !game.player.isDead) {
          const heal = Math.round((game.player.maxHp || 1000) * 0.30);
          game.player.hp = Math.min(game.player.maxHp || 1000, (game.player.hp || 0) + heal);
          if (typeof game.player.addEnergy === 'function') game.player.addEnergy(15);
          if (window.uiManager) {
            window.uiManager.updatePlayerHp(game.player.hp, game.player.maxHp);
            window.uiManager.updatePlayerEnergy(game.player.energy, game.player.maxEnergy);
            window.uiManager.showAlertBanner(`✅ XONG ẢI ${chal.stageIndex + 1}/${chal.zone.stages.length}! HỒI +${heal} HP — TIẾN VÀO ẢI TIẾP!`);
          }
        }
        this._advanceTimer = setTimeout(() => {
          this._advanceTimer = null;
          if (!this.activeRaid || !window.game || window.game.state !== 'PLAYING') return;
          this._spawnStageEncounter(nextIdx);
        }, 1200);
        return;
      }

      this.handleRaidVictory();
    }

    _grantLootAndReturn(zone, diff, timeSec, rank, returnOnlineMode = false) {
      const mins = Math.floor(timeSec / 60);
      const secs = timeSec % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      const dropQty = diff.dropQty;
      const gold = diff.gold;
      const diamonds = diff.diamonds;

      const sm = window.saveManager;
      if (sm) {
        if (typeof sm.addRaidMaterial === 'function') sm.addRaidMaterial(zone.materialId, dropQty);
        if (typeof sm.recordRaidClear === 'function') sm.recordRaidClear(zone.id, diff.id, { timeSec, rank });
        if (typeof sm.addGold === 'function') sm.addGold(gold);
        if (typeof sm.addDiamonds === 'function') sm.addDiamonds(diamonds);
      }
      if (window.bountyManager && typeof window.bountyManager.recordProgress === 'function') {
        window.bountyManager.recordProgress('raid_clear', 1);
      }

      this.lastLootSummary = {
        zoneId: zone.id,
        zoneName: zone.name,
        diffName: diff.name,
        rank,
        timeStr,
        matIcon: zone.materialIcon,
        matName: zone.materialName,
        dropQty,
        gold,
        diamonds
      };

      if (window.audioManager && typeof window.audioManager.playVictory === 'function') {
        window.audioManager.playVictory();
      }
      if (window.uiManager) {
        if (typeof window.uiManager.hideBossHUD === 'function') window.uiManager.hideBossHUD();
        window.uiManager.showAlertBanner(
          `🏆 THẮNG RAID ${zone.name}! +${dropQty} ${zone.materialIcon} • +${gold}🪙 • +${diamonds}💎`
        );
      }

      if (this._postVictoryTimer) clearTimeout(this._postVictoryTimer);
      this._postVictoryTimer = setTimeout(() => {
        this._postVictoryTimer = null;
        if (!window.game || window.game.state !== 'STAGE_CLEAR') return;
        window.game.state = 'MENU';
        window.game.isRaid = false;
        window.game.enemies = [];
        window.game.currentBoss = null;
        if (returnOnlineMode && window.onlineManager) {
          window.onlineManager.leaveMatch(false, { skipServerNotify: true, keepRoom: true });
        }
        if (window.uiManager) {
          if (typeof window.uiManager.hideHUD === 'function') window.uiManager.hideHUD();
          if (typeof window.uiManager.showTitleScreen === 'function') window.uiManager.showTitleScreen();
        }
        this.openModal({ returnToOnline: this._returnToOnline, playMode: returnOnlineMode ? 'coop' : 'solo' });
      }, 2400);
    }

    handleRaidVictory() {
      const chal = this.activeRaid;
      if (!chal) return;
      this.activeRaid = null;

      const game = window.game;
      if (game) {
        game.state = 'STAGE_CLEAR';
        game.isRaid = false;
      }

      const timeSec = Math.max(1, Math.round(chal.timeElapsed));
      const hpPct = (game && game.player && game.player.maxHp > 0) ? (game.player.hp / game.player.maxHp) * 100 : 100;
      const rank = (hpPct >= 65 && timeSec <= 120) ? 'S' : (hpPct >= 30 ? 'A' : 'B');

      if (chal.isOnline && window.onlineManager && window.onlineManager.isActive) {
        const om = window.onlineManager;
        if (!om._roundOver) {
          om._roundOver = true;
          om.send({
            type: 'coop_stage_ended',
            epoch: om._matchEpoch || 1,
            result: 'victory',
            raidId: chal.zone.id,
            diffId: chal.diff.id,
            timeSec,
            rank
          });
        }
      }

      this._grantLootAndReturn(chal.zone, chal.diff, timeSec, rank, !!chal.isOnline);
    }

    handleOnlineVictory(raidId, diffId, timeSec = 60, rank = 'A') {
      this.activeRaid = null;
      const game = window.game;
      if (game) {
        game.state = 'STAGE_CLEAR';
        game.isRaid = false;
      }
      const zone = this.getZone(raidId || this.selectedRaidId);
      const diff = this.getDifficulty(diffId || this.selectedDiffId);
      this._grantLootAndReturn(zone, diff, Math.max(1, Number(timeSec) || 60), rank || 'A', true);
    }

    cancel() {
      if (this._advanceTimer) { clearTimeout(this._advanceTimer); this._advanceTimer = null; }
      if (this._postVictoryTimer) { clearTimeout(this._postVictoryTimer); this._postVictoryTimer = null; }
      this.activeRaid = null;
      this.closeModal({ returnToParent: false });
    }
  }

  const raidManager = new RaidManager();
  window.RaidManager = RaidManager;
  window.raidManager = raidManager;
})();
