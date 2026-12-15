/**
 * VOVINAM: HUYẾT ÁN HỌ PHÓ — THE ERASED BLOODLINE
 * js/features/flashback.js - Màn Chơi Hồi Ức Tương Tác: "Đêm Bị Khai Trừ" (Playable Flashback)
 *
 * Người chơi điều khiển Phó Dung Hải trong đêm 7 năm trước tại Tổ Đình Họ Phó.
 * Gameplay: thâm nhập kho lưu trữ, né/hạ vệ sĩ tuần tra, tương tác điểm vật chứng,
 * đưa ra lựa chọn định hình thứ Dung Hải mang theo vào đêm lưu đày và mở khóa Phó Dung Hải.
 */

class FlashbackMission {
  constructor() {
    this.isActive = false;
    this.stageWidth = 2400;
    this.progress = 0;
    this.interactPoints = [
      { id: 'desk', x: 620, label: 'BÀN TỔ TRƯỞNG', done: false, prompt: 'Khám xét ngăn kéo bí mật' },
      { id: 'screen', x: 1250, label: 'BÌNH PHONG GỖ MUN', done: false, prompt: 'Nghe lén hội đàm kín' },
      { id: 'safe', x: 1850, label: 'KÉT LƯỢNG TỬ', done: false, prompt: 'Quyết định thứ mang theo' }
    ];
    this.securityAlert = 0;
    this.patrolGuards = [];
    this.flashbackChoice = null;
    this.activePrompt = null;
    this._choiceOpen = false;
    this._prevStageWidth = null;
    this._bgImage = null;
    this._rainDrops = [];
    for (let i = 0; i < 85; i++) {
      this._rainDrops.push({
        x: Math.random() * 1400,
        y: Math.random() * 720,
        len: 14 + Math.random() * 16,
        spd: 620 + Math.random() * 260
      });
    }
  }

  _ensureBgLoaded() {
    if (typeof Image === 'undefined') return null;
    if (!this._bgImage) {
      const img = new Image();
      img.src = 'assets/images/backgrounds/flashback_dunghai_bg.jpg';
      this._bgImage = img;
    }
    return (this._bgImage.complete && this._bgImage.naturalWidth > 0) ? this._bgImage : null;
  }

  startMission() {
    this.cancel({ keepCharacter: true });
    this.isActive = true;
    this.progress = 0;
    this.securityAlert = 0;
    this.flashbackChoice = null;
    this.activePrompt = null;
    this._choiceOpen = false;
    this.interactPoints.forEach(p => p.done = false);
    this._ensureBgLoaded();

    if (window.stageManager) {
      this._prevStageWidth = window.stageManager.stageWidth;
      window.stageManager.stageWidth = this.stageWidth;
    }

    if (window.game) {
      if (typeof window.game.resetTransientModes === 'function') {
        window.game.resetTransientModes({ keepFlashback: true });
      }
      window.game.state = 'PLAYING';
      window.game.currentWaveActive = false;
      window.game.currentWaveRequiredEnemies = [];
      window.game.currentWaveReinforcements = [];
      window.game.stageEvidence = null;
      window.game.stageCompletedPending = false;
      window.game._waveVictoryScheduled = false;
      window.game.projectiles = [];
      window.game.player.setCharacter('dunghai');
      window.game.player.reset(120, 580);
      window.game.enemies = [];
      window.game.currentBoss = null;
      window.game.arenaLocked = false;
      window.game.camera.x = 0;
      window.game.camera.maxX = this.stageWidth - window.game.width;

      this.spawnPatrols();

      if (window.uiCore && typeof window.uiCore.hideAllModals === 'function') {
        window.uiCore.hideAllModals();
      }
      if (window.uiManager) {
        window.uiManager.hideTitleScreen();
        window.uiManager.setCharacterHUD(window.game.player);
        window.uiManager.setObjective('HỒI ỨC DUNG HẢI: KHÁM XÉT BÀN TỔ TRƯỞNG (PHÍA TRƯỚC)');
        window.uiManager.showToast('HỒI ỨC: ĐÊM BỊ KHAI TRỪ — TỔ ĐÌNH HỌ PHÓ (7 NĂM TRƯỚC)');
      }
      if (window.audioManager) {
        window.audioManager.startStageBGM(7);
      }

      window.game.playInlineDialogue([
        {
          speaker: 'PHÓ DUNG HẢI (7 NĂM TRƯỚC)',
          role: 'CỰU THÀNH VIÊN GIA TỘC',
          avatar: 'dunghai',
          text: 'Mưa đêm Lục Gia Chủy lạnh thấu xương... Lệnh khai trừ đã đóng dấu niêm phong ngoài đại sảnh.'
        },
        {
          speaker: 'PHÓ DUNG HẢI (7 NĂM TRƯỚC)',
          role: 'CỰU THÀNH VIÊN GIA TỘC',
          avatar: 'dunghai',
          text: 'Trước khi rời khỏi Tổ Đình, ta phải khám xét kho lưu trữ mật và tìm ra kẻ thật sự đã bán đứng anh Khắc Nghiệp!'
        }
      ]);
    }
  }

  spawnPatrols() {
    if (!window.game || typeof EnemyGuard === 'undefined') return;
    this.patrolGuards = [];
    const positions = [860, 1520, 2060];
    positions.forEach((x, idx) => {
      const guard = new EnemyGuard(x, 565);
      guard.name = `Vệ Sĩ Tổ Đình #${idx + 1}`;
      guard.isPatrol = true;
      guard.patrolMinX = x - 160;
      guard.patrolMaxX = x + 160;
      guard.patrolSpeed = 88;
      guard.patrolDir = idx % 2 === 0 ? -1 : 1;
      guard.facing = guard.patrolDir;
      window.game.enemies.push(guard);
      this.patrolGuards.push(guard);
    });
  }

  update(dt) {
    if (!this.isActive || !window.game) return;
    const player = window.game.player;
    this.activePrompt = null;

    // Cập nhật mưa đêm
    for (const drop of this._rainDrops) {
      drop.x -= drop.spd * 0.22 * dt;
      drop.y += drop.spd * dt;
      if (drop.y > 720) {
        drop.y = -20;
        drop.x = Math.random() * 1450;
      }
      if (drop.x < -50) drop.x += 1450;
    }

    if (this._choiceOpen || window.game.state !== 'PLAYING') return;

    // Giữ người chơi trong phạm vi kho lưu trữ
    player.x = Math.max(40, Math.min(this.stageWidth - 40, player.x));

    // Tuần tra qua lại nhẹ nếu vệ sĩ chưa giao chiến trực tiếp
    for (const g of this.patrolGuards) {
      if (!g || g.isDead) continue;
      const dist = Math.hypot(player.x - g.x, player.y - g.y);
      if (dist > 260 && g.state === 'idle' && !g.isAttacking) {
        g.x += (g.patrolDir || 1) * (g.patrolSpeed || 80) * dt;
        g.facing = g.patrolDir || 1;
        if (g.x <= g.patrolMinX) { g.x = g.patrolMinX; g.patrolDir = 1; }
        if (g.x >= g.patrolMaxX) { g.x = g.patrolMaxX; g.patrolDir = -1; }
      }
      if (dist < 145) {
        this.securityAlert = Math.min(100, this.securityAlert + dt * 16);
      }
    }

    // Kiểm tra tương tác với 3 điểm vật chứng
    const inp = window.input;
    const pressedInteract = !!(inp && (
      (typeof inp.isKeyJustPressed === 'function' && inp.isKeyJustPressed('KeyE')) ||
      (typeof inp.isJustPressed === 'function' && inp.isJustPressed('KeyE')) ||
      (typeof inp.isActionJustPressed === 'function' && inp.isActionJustPressed('punch')) ||
      (typeof inp.isActionJustPressed === 'function' && inp.isActionJustPressed('dodge'))
    ));

    for (const p of this.interactPoints) {
      if (!p.done && Math.abs(player.x - p.x) < 88 && Math.abs(player.y - 565) < 95) {
        this.activePrompt = p;
        if (pressedInteract) {
          this.triggerInteractPoint(p);
          break;
        }
      }
    }

    // Đến cửa thoát (x > 2240) sau khi đã xong két lượng tử
    const safePoint = this.interactPoints.find(p => p.id === 'safe');
    if (safePoint && safePoint.done && player.x >= 2240) {
      this.finishMission();
    }
  }

  triggerInteractPoint(p) {
    p.done = true;
    this.progress = this.interactPoints.filter(pt => pt.done).length;
    if (window.audioManager) window.audioManager.playChime();

    if (p.id === 'desk') {
      window.game.playInlineDialogue([
        {
          speaker: 'PHÓ DUNG HẢI',
          role: 'ĐANG ĐIỀU TRA',
          avatar: 'dunghai',
          text: 'Ngăn kéo bị khóa... (Bẻ khóa). Đây rồi! Bản thảo Lệnh Khai Trừ! Dấu mộc đỏ đã đóng từ ngày 14, nhưng hôm nay mới là ngày 19!'
        },
        {
          speaker: 'PHÓ DUNG HẢI',
          role: 'ĐANG ĐIỀU TRA',
          avatar: 'dunghai',
          text: 'Kẻ đứng sau đã lên kế hoạch trục xuất mình từ trước khi vụ lộ dữ liệu xảy ra! Hắn dựng bẫy để biến mình thành kẻ phản bội!'
        }
      ], () => {
        if (window.investigationManager) {
          window.investigationManager.collectEvidence('DOC_EXPULSION_ORDER');
        }
        if (window.uiManager) window.uiManager.setObjective('TIẾN ĐẾN BÌNH PHONG GỖ MUN: NGHE LÉN HỘI ĐÀM KÍN');
      });
    } else if (p.id === 'screen') {
      window.game.playInlineDialogue([
        {
          speaker: 'GIỌNG NÓI PHÍA SAU BÌNH PHONG',
          role: 'MẬT ĐÀM',
          avatar: 'danempho',
          text: '...ông Hứa, mọi việc đã theo đúng thỏa thuận. Dung Hải sẽ nhận hết tội danh đánh cắp tài liệu. Sáng mai cảnh sát kinh tế sẽ ập vào văn phòng của hắn.'
        },
        {
          speaker: 'GIỌNG NÓI LẠNH LÙNG (HỨA VŨ ĐẠI)',
          role: 'MẠNG LƯỚI NGẦM',
          avatar: 'huavudai',
          text: 'Rất dứt khoát. Nhưng còn Hoàng Anh trên Thập Vạn Đại Sơn thì sao? Thằng đó không dễ bị bịt miệng đâu.'
        },
        {
          speaker: 'KẺ BÍ ẨN TRONG BÓNG TỐI',
          role: 'MẬT ĐÀM',
          avatar: 'danempho',
          text: 'Hoàng Anh chỉ biết cầm cuốc giữ đất. Tôi sẽ gửi cho hắn tin rằng Dung Hải đã ám hại anh Khắc Nghiệp. Hắn sẽ căm ghét Dung Hải đến tận xương tủy.'
        },
        {
          speaker: 'PHÓ DUNG HẢI',
          role: 'PHẪN NỘ',
          avatar: 'dunghai',
          text: '(Siết chặt nắm tay) Lũ khốn... Các người dám bôi nhọ tôi trước mặt Hoàng Anh! Tôi thề sẽ có ngày bắt các người phải trả giá!'
        }
      ], () => {
        if (window.investigationManager) {
          window.investigationManager.collectEvidence('DOC_LETTER_TORN');
        }
        if (window.uiManager) window.uiManager.setObjective('MỞ KÉT LƯỢNG TỬ (X: 1850) VÀ CHỌN THỨ MANG THEO');
      });
    } else if (p.id === 'safe') {
      if (window.uiManager) {
        this._choiceOpen = true;
        if (window.game) window.game.state = 'PAUSED';
        window.uiManager.showChoice({
          label: 'QUYẾT ĐỊNH ĐÊM KHAI TRỪ',
          question: 'Chuông báo động vang lên ngoài hành lang! Tiếng bước chân bảo an đang ập tới. Dung Hải chỉ kịp làm một việc:',
          options: [
            { id: 'take_core_draft', text: 'CỨU LẤY BẢN SAO HẠCH TÂM VI MẠCH', desc: 'Mang theo bằng chứng gốc về thành quả của anh Khắc Nghiệp để không bị tiêu hủy.' },
            { id: 'burn_logs', text: 'PHÓNG HỎA ĐỐT MÁY CHỦ GIÁM SÁT', desc: 'Xóa dấu vết trốn chạy của bản thân và ngăn truy vết đường đi.' },
            { id: 'leave_curse', text: 'ĐỂ LẠI BỨC HUYẾT THƯ CẢNH BÁO HOÀNG ANH', desc: 'Bỏ lại lời cảnh báo gửi lên đỉnh núi, chấp nhận bản thân lưu vong.' }
          ]
        }, (chosenId) => {
          this._choiceOpen = false;
          if (window.game) window.game.state = 'PLAYING';
          this.flashbackChoice = chosenId;
          if (window.saveManager) {
            this.recordFlashbackChoice(chosenId);
          }
          window.game.playInlineDialogue([
            {
              speaker: 'PHÓ DUNG HẢI',
              role: 'TRỐN THOÁT',
              avatar: 'dunghai',
              text: 'Xong rồi! Cửa thoát hiểm phía trước đang mở! Phải chạy ngay ra ngoài cơn mưa đêm!'
            }
          ], () => {
            if (window.uiManager) window.uiManager.setObjective('CHẠY VỀ CỬA THOÁT HIỂM PHÍA BÊN PHẢI ĐỂ RỜI TỔ ĐÌNH!');
          });
        });
      }
    }
  }

  recordFlashbackChoice(choiceId) {
    const sm = window.saveManager;
    if (!sm) return;
    if (!Array.isArray(sm.data.flashbackChoices)) sm.data.flashbackChoices = [];
    sm.data.flashbackChoices.push(choiceId);

    if (window.investigationManager) {
      if (choiceId === 'take_core_draft') {
        window.investigationManager.adjustTrust('dunghai', +20, 'Mang theo vật chứng hạch tâm');
        window.investigationManager.collectEvidence('DOC_CIPHER_CORE');
        sm.unlockAchievement('flashback_core');
      } else if (choiceId === 'burn_logs') {
        window.investigationManager.adjustTrust('danempho', -20, 'Phá hủy hệ thống máy chủ giám sát');
        window.investigationManager.adjustTrust('dunghai', +10, 'Bảo toàn mạng sống');
      } else if (choiceId === 'leave_curse') {
        window.investigationManager.adjustTrust('hoanganh', +25, 'Hoàng Anh nhận được lời cảnh báo sớm');
      }
    }
    sm.persist();
  }

  finishMission() {
    this.isActive = false;
    this._choiceOpen = false;
    if (window.stageManager && this._prevStageWidth != null) {
      window.stageManager.stageWidth = this._prevStageWidth;
      this._prevStageWidth = null;
    }
    if (window.game) {
      window.game.state = 'STAGE_CLEAR';
    }
    if (window.audioManager) {
      window.audioManager.stopBGM();
      window.audioManager.playVictory();
    }

    let unlockedDungHaiNow = false;
    if (window.saveManager) {
      window.saveManager.unlockAchievement('flashback_clear');
      window.saveManager.completeMission('flashback_dunghai');
      if (typeof window.saveManager.unlockCharacter === 'function') {
        unlockedDungHaiNow = window.saveManager.unlockCharacter('dunghai');
      }
      if (typeof window.saveManager.unlockAlly === 'function') {
        window.saveManager.unlockAlly('dunghai');
      }
      window.saveManager.persist();
    }

    if (window.uiManager) {
      window.uiManager.showToast(
        unlockedDungHaiNow
          ? 'HOÀN THÀNH HỒI ỨC! ĐÃ MỞ KHÓA NHÂN VẬT & ĐỒNG MINH PHÓ DUNG HẢI!'
          : 'HOÀN THÀNH HỒI ỨC: ĐÊM BỊ KHAI TRỪ!'
      );
    }

    if (this._finishTimer) clearTimeout(this._finishTimer);
    this._finishTimer = setTimeout(() => {
      this._finishTimer = null;
      if (window.game && window.game.state === 'STAGE_CLEAR') {
        window.game.state = 'MENU';
        const savedChar = (window.saveManager && window.saveManager.data.selectedCharacter) || 'nghi';
        window.game.player.setCharacter(savedChar);
        if (window.uiManager) {
          window.uiManager.hideHUD();
          window.uiManager.showTitleScreen();
        }
        if (window.menuManager) {
          if (typeof window.menuManager.renderCharacterGrid === 'function') {
            window.menuManager.renderCharacterGrid();
          }
          if (typeof window.menuManager.showChronicles === 'function') {
            window.menuManager.showChronicles('flashback');
          }
        }
      }
    }, 1500);
  }

  cancel(opts = {}) {
    const wasActive = this.isActive;
    this.isActive = false;
    this._choiceOpen = false;
    if (window.stageManager && this._prevStageWidth != null) {
      window.stageManager.stageWidth = this._prevStageWidth;
      this._prevStageWidth = null;
    }
    if (this._finishTimer) {
      clearTimeout(this._finishTimer);
      this._finishTimer = null;
    }
    if (wasActive && !opts.keepCharacter && window.game && window.game.player && window.game.player.charId === 'dunghai' && typeof window.game.player.setCharacter === 'function') {
      const savedChar = (window.saveManager && window.saveManager.data && window.saveManager.data.selectedCharacter) || 'nghi';
      if (savedChar !== 'dunghai') {
        window.game.player.setCharacter(savedChar);
      }
    }
  }

  renderBackground(ctx, camera, width, height) {
    const camX = (camera && Number.isFinite(camera.x)) ? camera.x : 0;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const bg = this._ensureBgLoaded();

    ctx.save();
    // 1. Nền Đại Sảnh Lưu Trữ Tổ Đình (Ảnh minh họa chất lượng cao cuộn parallax mượt)
    if (bg) {
      const sw = bg.width || 1280;
      const sh = bg.height || 720;
      const scale = Math.max(height / sh, width / sw) * 1.12;
      const dw = sw * scale;
      const dh = sh * scale;
      const maxScroll = Math.max(1, this.stageWidth - width);
      const frac = Math.max(0, Math.min(1, camX / maxScroll));
      const panX = -(dw - width) * frac;
      const panY = (height - dh) * 0.5;
      ctx.drawImage(bg, panX, panY, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.65, '#171412');
      grad.addColorStop(1, '#0c0a09');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Lớp phủ không khí đêm mưa ẩm & chiều sâu cho nhân vật nổi bật
    const mood = ctx.createLinearGradient(0, 0, 0, height);
    mood.addColorStop(0, 'rgba(6, 10, 20, 0.36)');
    mood.addColorStop(0.68, 'rgba(10, 12, 18, 0.18)');
    mood.addColorStop(0.72, 'rgba(14, 11, 9, 0.45)');
    mood.addColorStop(1, 'rgba(8, 6, 5, 0.72)');
    ctx.fillStyle = mood;
    ctx.fillRect(0, 0, width, height);

    // 2. Sàn gỗ lim phản chiếu ánh trăng & đèn lồng dầu (y >= 510)
    const floorY = 510;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, 'rgba(32, 22, 16, 0.78)');
    floorGrad.addColorStop(1, 'rgba(14, 10, 8, 0.94)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, height - floorY);

    ctx.strokeStyle = 'rgba(200, 155, 60, 0.12)';
    ctx.lineWidth = 1;
    for (let x = -(camX % 96); x < width; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.lineTo(x - 60, height);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    // 3. Cột gỗ gụ & đèn lồng dầu treo dọc hành lang (Parallax 0.85x)
    const lanternPositions = [260, 620, 980, 1340, 1700, 2060];
    for (const lxWorld of lanternPositions) {
      const lx = lxWorld - camX * 0.92;
      if (lx < -120 || lx > width + 120) continue;
      const sway = Math.sin(now * 1.6 + lxWorld * 0.01) * 3;
      const glow = ctx.createRadialGradient(lx + sway, 175, 4, lx + sway, 175, 130);
      glow.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
      glow.addColorStop(0.5, 'rgba(217, 119, 6, 0.10)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 130, 45, 260, 260);

      // Vệt phản chiếu ấm trên sàn gỗ
      const floorRef = ctx.createRadialGradient(lx, 560, 5, lx, 560, 95);
      floorRef.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
      floorRef.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = floorRef;
      ctx.beginPath();
      ctx.ellipse(lx, 560, 95, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Mưa xiên đêm ngoài khung cửa sổ
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const d of this._rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
    }
    ctx.stroke();

    ctx.restore();
  }

  render(ctx, camera) {
    if (!this.isActive) return;
    const camX = camera ? camera.x : 0;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;

    // 1. Vẽ vật thể kiến trúc tại 3 điểm điều tra + Cửa Thoát Hiểm
    for (const p of this.interactPoints) {
      const sx = p.x - camX;
      if (sx < -160 || sx > 1440) continue;

      ctx.save();
      ctx.translate(sx, 512);

      if (p.id === 'desk') {
        // Bàn Tổ Trưởng gỗ gụ + đèn dầu + cuộn lệnh khai trừ
        ctx.fillStyle = '#3b2014';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.fillRect(-52, -48, 104, 14);
        ctx.strokeRect(-52, -48, 104, 14);
        ctx.fillRect(-44, -34, 14, 34);
        ctx.fillRect(30, -34, 14, 34);
        ctx.fillStyle = '#e7dcc8';
        ctx.fillRect(-26, -54, 24, 6);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-6, -53, 8, 5);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(32, -56, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.id === 'screen') {
        // Bình phong gỗ mun 3 cánh chạm hoa văn đồng
        for (let k = -1; k <= 1; k++) {
          ctx.fillStyle = '#1c1411';
          ctx.strokeStyle = '#78572a';
          ctx.lineWidth = 1.8;
          ctx.fillRect(k * 34 - 15, -135, 30, 135);
          ctx.strokeRect(k * 34 - 15, -135, 30, 135);
          ctx.strokeStyle = 'rgba(200, 155, 60, 0.35)';
          ctx.strokeRect(k * 34 - 10, -124, 20, 112);
        }
      } else if (p.id === 'safe') {
        // Két lượng tử bọc thép cổ điển
        ctx.fillStyle = '#1e242c';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.fillRect(-34, -84, 68, 84);
        ctx.strokeRect(-34, -84, 68, 84);
        ctx.strokeStyle = '#c89b3c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -44, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = p.done ? '#4ade80' : '#ef4444';
        ctx.beginPath();
        ctx.arc(20, -68, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cột sáng định vị thanh lịch + dấu ấn đồng
      const pulse = 0.78 + 0.22 * Math.sin(now * 4);
      const col = p.done ? 'rgba(61, 122, 90, ' : 'rgba(200, 155, 60, ';
      const grad = ctx.createLinearGradient(0, -145, 0, 0);
      grad.addColorStop(0, col + '0)');
      grad.addColorStop(1, col + (0.28 * pulse) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(-28, -145, 56, 145);

      const markerY = -152 + Math.sin(now * 3) * 3;
      ctx.fillStyle = p.done ? '#3d7a5a' : '#c89b3c';
      ctx.strokeStyle = '#f5ebd6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, markerY - 12);
      ctx.lineTo(12, markerY);
      ctx.lineTo(0, markerY + 12);
      ctx.lineTo(-12, markerY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f0e0c';
      ctx.font = '800 11px Montserrat, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.done ? '✓' : '!', 0, markerY + 0.5);

      ctx.fillStyle = '#ebe3d5';
      ctx.font = '700 11px Montserrat, sans-serif';
      ctx.fillText(p.label, 0, markerY - 22);

      if (!p.done && window.game?.player && Math.abs(window.game.player.x - p.x) < 95) {
        ctx.fillStyle = 'rgba(15, 14, 12, 0.88)';
        ctx.strokeStyle = '#c89b3c';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-115, -18, 230, 24, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f5d07a';
        ctx.font = '700 11px Montserrat, sans-serif';
        ctx.fillText(`[E] hoặc [J] ${p.prompt}`, 0, -6);
      }

      ctx.restore();
    }

    // 2. Cổng Thoát Hiểm bên phải bản đồ (x = 2280)
    const exitSx = 2280 - camX;
    if (exitSx > -150 && exitSx < 1430) {
      const safeDone = !!this.interactPoints.find(pt => pt.id === 'safe')?.done;
      ctx.save();
      ctx.translate(exitSx, 512);
      ctx.fillStyle = safeDone ? 'rgba(61, 122, 90, 0.28)' : 'rgba(100, 116, 139, 0.14)';
      ctx.strokeStyle = safeDone ? '#4ade80' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-38, -165, 76, 165);
      ctx.strokeRect(-38, -165, 76, 165);
      ctx.fillStyle = safeDone ? '#a7f3d0' : '#94a3b8';
      ctx.font = '800 11px Montserrat, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(safeDone ? 'CỬA THOÁT HIỂM (MỞ)' : 'CỬA THOÁT (KHÓA)', 0, -178);
      ctx.restore();
    }
  }
}

window.FlashbackMission = FlashbackMission;
window.flashbackMission = new FlashbackMission();
