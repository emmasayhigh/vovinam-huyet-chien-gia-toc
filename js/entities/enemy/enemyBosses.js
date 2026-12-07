/**
 * VOVINAM: HUYET CHIEN GIA TOC
 * js/entities/enemy/enemyBosses.js - Bon boss chinh cua chien dich.
 */

class BossHacLang extends BaseEnemy {
  constructor(x, y) {
    super(x, y, 'boss_haclang', 'Đao Thủ Hắc Lang');
    this.maxHp = 1350;
    this.hp = 1350;
    this.speed = 175;
    this.phase = 1;
    this.isBoss = true;
    this.armorAll = true;
    this.followupChance = 0.25;
    this.preferredDist = 85;
    this.diveAttackPending = false;
    this.maxPoise = 130;
    this.poise = 130;
  }

  takeDamage(amount, knockbackX = 0, isKnockdown = false) {
    knockbackX = BaseEnemy.resolveKnockback(knockbackX);
    super.takeDamage(amount, knockbackX * 0.35, isKnockdown);
    if (window.uiManager) window.uiManager.updateBossHp(this.hp, this.maxHp);
    if (this.isDead) return;

    // Chuyển giai đoạn 2 (33% - 66% HP)
    if (this.hp < this.maxHp * 0.66 && this.phase === 1) {
      this.phase = 2;
      this.speed = 225;
      this.followupChance = 0.45;
      if (window.audioManager) window.audioManager.playWarning();
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ff0033', 0.5);
        window.effectManager.triggerScreenShake(10, 0.3);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(2);
        window.uiManager.showAlertBanner('HẮC LANG: SONG ĐAO PHONG MA!');
      }
    }
    // Chuyển giai đoạn 3 (<33% HP)
    else if (this.hp < this.maxHp * 0.33 && this.phase === 2) {
      this.phase = 3;
      this.speed = 255;
      this.followupChance = 0.65;
      if (window.audioManager) {
        window.audioManager.playWarning();
        window.audioManager.playGong(0.5);
      }
      if (window.effectManager) {
        window.effectManager.triggerFlash('#991b1b', 0.65);
        window.effectManager.triggerScreenShake(15, 0.5);
        window.effectManager.createDust(this.x, this.y, 25, 90);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(3);
        window.uiManager.showAlertBanner('HẮC LANG: CUỒNG ĐAO HUYẾT TRẬN!');
      }
      // Sinh thêm một lính hỗ trợ
      if (window.game && window.game.enemies) {
        const minion = (typeof EnemyBlade !== 'undefined')
          ? new EnemyBlade(this.x + 180, this.y, 'huavudai')
          : new window.BaseEnemy(this.x + 180, this.y, 'thug', 'Lính Đao Phủ');
        window.game.enemies.push(minion);
      }
    }
  }

  startAttackSequence(player) {
    if (window.audioManager) window.audioManager.playWarning();

    if (this.phase === 3) {
      // Giai đoạn 3: Nhảy chém cắm đao xuống sàn tạo AoE chấn động (UNCOUNTERABLE — Phải nhảy hoặc né!)
      if (Math.random() < 0.48) {
        this.vz = 360;
        this.z = -2;
        this.vx = this.facing * 340;
        this.diveAttackPending = true;
        this.setState('flying_kick', 0.62);
        if (window.effectManager) {
          window.effectManager.addGhostTrail(this, 'rgba(239, 68, 68, 0.85)');
          window.effectManager.triggerFlash('#ef4444', 0.25);
          window.effectManager.addFloatingText('CẢNH BÁO ĐÒN ĐÁP SÀN!', this.x, this.y - 170, 'warn');
        }
        return;
      }
      // Chuỗi cuồng đao chém dồn (Counter tay được)
      this.vx = this.facing * 360;
      this.setState('punch_hook', 0.28);
    } else if (this.phase === 2) {
      // Giai đoạn 2: Lướt chém song đao hoặc đá tống
      this.vx = this.facing * 290;
      this.setState(Math.random() < 0.5 ? 'kick_push' : 'punch_hook', 0.32);
      if (window.effectManager) window.effectManager.addGhostTrail(this, 'rgba(239, 68, 68, 0.45)');
    } else {
      // Giai đoạn 1: Đao đơn thăm dò nhịp (Counter tay)
      this.vx = this.facing * 160;
      this.setState('punch_straight', 0.35);
    }
  }

  update(dt, player) {
    // Khi chạm đất sau cú chém cắm đao (Phase 3 Dive Attack)
    if (this.diveAttackPending && this.z >= 0) {
      this.diveAttackPending = false;
      this.z = 0; this.vz = 0;
      if (window.audioManager) window.audioManager.playHeavyHit();
      if (window.effectManager) {
        window.effectManager.createShockRing(this.x, this.y, '#ef4444');
        window.effectManager.createGroundCrack(this.x, this.y, 110, '#dc2626');
        window.effectManager.createDust(this.x, this.y, 16, 75);
        window.effectManager.triggerScreenShake(12, 0.35);
      }
      // Đòn AoE đập sàn: người chơi ở trên mặt đất nhận sát thương (nhảy lên là né được)
      if (player.z === 0 && Math.abs(player.x - this.x) < 140 && Math.abs(player.y - this.y) < 55) {
        player.takeDamage(56, this.facing * 10, true);
      }
      const ally1 = (window.allyManager && window.allyManager.activeAlly) || (window.allySystem && window.allySystem.activeAlly);
      if (ally1 && !ally1.isDead && Math.abs(ally1.x - this.x) < 140 && Math.abs(ally1.y - this.y) < 55) {
        ally1.takeDamage(56, this.facing * 10, true);
      }
      // CỬA SỔ PHẢN CÔNG: Đao bị găm xuống sàn 0.95s -> người chơi trừng phạt!
      this.weakWindow = 0.95;
      if (window.effectManager) {
        window.effectManager.addFloatingText('ĐAO GĂM SÀN — PHẢN CÔNG!', this.x, this.y - 150, 'counter');
      }
    }
    super.update(dt, player);
  }

  checkAttackPlayer(player) {
    const isKick = this.state === 'kick_push';
    const damage = (this.phase === 3) ? 58 : ((this.phase === 2) ? 46 : 34);
    const attackData = {
      damage,
      offsetX: 70, offsetY: -85,
      width: (this.phase === 3) ? 98 : 85, height: 60,
      knockback: (this.phase === 3) ? 11 : 7,
      knockdown: isKick && this.phase >= 2,
      isKick,
      counterType: isKick ? 'leg' : 'hand',
      weight: (this.phase === 3) ? 'ultimate' : (this.phase === 2 ? 'heavy' : 'light')
    };
    this.deliverAttackHit(player, attackData);
  }
}

// ============================================================================
// BOSS MÀN 2: VÕ SĨ THIẾT QUYỀN (3 GIAI ĐOẠN — THÉP ĐỠ / ĐỊA CHẤN / BẤT HOẠI KIM CANG)
// ============================================================================
class BossThietQuyen extends BaseEnemy {
  constructor(x, y) {
    super(x, y, 'boss_thietquyen', 'Võ Sĩ Thiết Quyền');
    this.maxHp = 2000;
    this.hp = 2000;
    this.speed = 130;
    this.phase = 1;
    this.isBoss = true;
    this.slamPending = 0;
    this.armorAll = true;
    this.followupChance = 0.3;
    this.preferredDist = 72;
    this.maxPoise = 180;
    this.poise = 180;
  }

  takeDamage(amount, knockbackX = 0, isKnockdown = false) {
    knockbackX = BaseEnemy.resolveKnockback(knockbackX);
    // Phase 3: Giáp bọc thép giảm thêm 25% sát thương nhận vào
    if (this.phase === 3 && !window.combatSystem.isCounterWindow && !this.weakWindow) {
      amount = Math.round(amount * 0.75);
    }

    super.takeDamage(amount, knockbackX * 0.25, isKnockdown);
    if (window.uiManager) window.uiManager.updateBossHp(this.hp, this.maxHp);
    if (this.isDead) return;

    // Chuyển giai đoạn 2 (33% - 66% HP)
    if (this.hp < this.maxHp * 0.66 && this.phase === 1) {
      this.phase = 2;
      this.speed = 150;
      this.followupChance = 0.5;
      if (window.audioManager) window.audioManager.playWarning();
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ffd700', 0.5);
        window.effectManager.triggerScreenShake(12, 0.4);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(2);
        window.uiManager.showAlertBanner('THIẾT QUYỀN: ĐỊA CHẤN TẦM RỘNG!');
      }
    }
    // Chuyển giai đoạn 3 (<33% HP)
    else if (this.hp < this.maxHp * 0.33 && this.phase === 2) {
      this.phase = 3;
      this.speed = 170;
      this.followupChance = 0.75;
      if (window.audioManager) {
        window.audioManager.playWarning();
        window.audioManager.playExplosion();
      }
      if (window.effectManager) {
        window.effectManager.triggerFlash('#f59e0b', 0.7);
        window.effectManager.triggerScreenShake(18, 0.6);
        window.effectManager.createShockRing(this.x, this.y, '#ffd700');
        window.effectManager.createShockRing(this.x, this.y, '#ffffff');
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(3);
        window.uiManager.showAlertBanner('THIẾT QUYỀN: BẤT HOẠI KIM CANG!');
      }
      // Rung chấn làm hư hại các thùng hàng xung quanh
      if (window.propSystem && window.propSystem.props) {
        for (const p of window.propSystem.props) {
          if (p.isSolid && Math.abs(p.x - this.x) < 320) p.takeDamage(30, Math.sign(p.x - this.x), 'heavy');
        }
      }
    }
  }

  update(dt, player) {
    // Đòn đập sàn địa chấn: UNCOUNTERABLE — nhảy lên là né được
    if (this.slamPending > 0) {
      this.slamPending -= dt;
      if (this.slamPending <= 0 && !this.isDead) {
        if (window.effectManager) {
          window.effectManager.createShockRing(this.x, this.y, '#ffd700');
          window.effectManager.createDust(this.x, this.y, 18, 120);
          window.effectManager.createGroundCrack(this.x, this.y, 110, '#ffd700');
          window.effectManager.triggerScreenShake(12, 0.35);
        }
        if (window.audioManager) window.audioManager.playHeavyHit();
        if (player.z === 0 && Math.abs(player.x - this.x) < 195 && Math.abs(player.y - this.y) < 60) {
          player.takeDamage(55, Math.sign(player.x - this.x) * 9, true);
        }
        const ally2 = (window.allyManager && window.allyManager.activeAlly) || (window.allySystem && window.allySystem.activeAlly);
        if (ally2 && !ally2.isDead && Math.abs(ally2.x - this.x) < 195 && Math.abs(ally2.y - this.y) < 60) {
          ally2.takeDamage(55, Math.sign(ally2.x - this.x) * 9, true);
        }
        // Sau cú đập sàn, mở cửa sổ sơ hở 0.85s để người chơi phản công
        this.weakWindow = 0.85;
        if (window.effectManager) {
          window.effectManager.addFloatingText('SƠ HỞ SAU ĐỊA CHẤN!', this.x, this.y - 150, 'counter');
        }
        // Thùng hàng gần chấn động nhận sát thương
        if (window.propSystem) {
          window.propSystem.checkAttackHit(this, { damage: 40, weight: 'heavy', width: 220, height: 70, offsetX: 0, offsetY: -30 });
        }
      }
    }
    super.update(dt, player);
  }

  startAttackSequence(player) {
    if (window.audioManager) window.audioManager.playWarning();

    if (this.phase === 3) {
      // Giai đoạn 3: Cuồng bạo 3 hit liên tiếp phá thủ
      this.setState('punch_hook', 0.3);
      this.vx = this.facing * 200;
      if (Math.random() < 0.5) {
        this.slamPending = 0.3;
      }
    } else if (this.phase === 2) {
      if (Math.random() < 0.55) {
        this.setState('kick_push', 0.45);
        this.slamPending = 0.45 * 1.45 * 0.5;
      } else {
        this.setState('punch_hook', 0.35);
        this.vx = this.facing * 130;
      }
    } else {
      this.setState('punch_straight', 0.38);
      this.vx = this.facing * 100;
    }
  }

  checkAttackPlayer(player) {
    const isKick = this.state === 'kick_push';
    const damage = (this.phase === 3) ? 72 : ((this.phase === 2) ? 58 : 42);
    const attackData = {
      damage,
      offsetX: 72, offsetY: -85,
      width: 96, height: 65,
      knockback: (this.phase === 3) ? 12 : 8,
      knockdown: isKick && this.phase >= 2,
      isKick,
      counterType: isKick ? 'leg' : 'hand',
      weight: (this.phase === 3) ? 'ultimate' : 'heavy'
    };
    this.deliverAttackHit(player, attackData);
  }
}

// ============================================================================
// BOSS MÀN 3: ĐỘI TRƯỞNG HUYẾT ẢNH (3 GIAI ĐOẠN — ÁM SÁT / TÀN ẢNH / PHẢN TRẢM)
// ============================================================================
class BossHuyetAnh extends BaseEnemy {
  constructor(x, y) {
    super(x, y, 'boss_huyetanh', 'Đội Trưởng Huyết Ảnh');
    this.maxHp = 2150;
    this.hp = 2150;
    this.speed = 210;
    this.phase = 1;
    this.isBoss = true;
    this.armorAll = true;
    this.followupChance = 0.28;
    this.counterStanceTimer = 0;
    this.preferredDist = 95;
    this.maxPoise = 120;
    this.poise = 120;
  }

  takeDamage(amount, knockbackX = 0, isKnockdown = false) {
    knockbackX = BaseEnemy.resolveKnockback(knockbackX);
    // Nếu đối phương bất cẩn đánh vào lúc Huyết Ảnh đang trong tư thế Phản Trảm (Phase 3)
    if (this.phase === 3 && this.counterStanceTimer > 0) {
      this.counterStanceTimer = 0;
      if (window.audioManager) window.audioManager.playPerfectDodge();
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ff0055', 0.4);
        window.effectManager.triggerSlowMo(0.25, 0.3);
        window.effectManager.addFloatingText('PHẢN TRẢM — DỊCH CHUYỂN!', this.x, this.y - 150, 'counter');
      }
      // Dịch chuyển ra sau lưng mục tiêu ưu tiên và chém chí mạng!
      const rawP = window.game && window.game.player;
      const p = this.selectCombatTarget(rawP) || rawP;
      if (p && !p.isDead) {
        const pf = p.facing || 1;
        this.x = p.x - pf * 55;
        this.facing = pf;
        this.setState('punch_hook', 0.25);
        p.takeDamage(38, pf * 6, true);
      }
      return;
    }

    // Giai đoạn 3 phòng thủ vừa phải: nhận 80% sát thương trừ khi phản đòn
    let actual = amount;
    if (this.phase === 3 && !window.combatSystem.isCounterWindow) actual = Math.round(amount * 0.8);

    super.takeDamage(actual, knockbackX * 0.3, isKnockdown);
    if (window.uiManager) window.uiManager.updateBossHp(this.hp, this.maxHp);
    if (this.isDead) return;

    if (this.hp < this.maxHp * 0.66 && this.phase === 1) {
      this.phase = 2;
      this.speed = 270;
      this.followupChance = 0.52;
      if (window.audioManager) window.audioManager.playWarning();
      if (window.effectManager) {
        window.effectManager.triggerFlash('#c9184a', 0.5);
        window.effectManager.triggerScreenShake(11, 0.35);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(2);
        window.uiManager.showAlertBanner('HUYẾT ẢNH: HUYẾT VŨ PHÂN THÂN!');
      }
    } else if (this.hp < this.maxHp * 0.33 && this.phase === 2) {
      this.phase = 3;
      this.speed = 240;
      this.followupChance = 0.7;
      if (window.audioManager) {
        window.audioManager.playWarning();
        window.audioManager.playGong(0.6);
      }
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ff0055', 0.65);
        window.effectManager.triggerScreenShake(16, 0.5);
        window.effectManager.createDust(this.x, this.y, 30, 100);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(3);
        window.uiManager.showAlertBanner('HUYẾT ẢNH: HUYẾT NGỤC PHẢN TRẢM!');
      }
    }
  }

  update(dt, player) {
    if (this.counterStanceTimer > 0) {
      this.counterStanceTimer -= dt;
      if (this.counterStanceTimer <= 0 && this.state === 'guard') {
        this.setState('idle');
        // Sau khi hạ thế thủ -> lộ sơ hở 1.25s để trừng phạt
        this.weakWindow = 1.25;
        if (window.effectManager) {
          window.effectManager.addFloatingText('SƠ HỞ — TẤN CÔNG!', this.x, this.y - 145, 'counter');
        }
      }
    }
    super.update(dt, player);
  }

  startAttackSequence(player) {
    if (window.audioManager) window.audioManager.playWarning();

    if (this.phase === 3) {
      // 22% cơ hội vào thế thủ Phản Trảm ngắn (0.65s)
      if (Math.random() < 0.22 && this.counterStanceTimer <= 0) {
        this.counterStanceTimer = 0.65;
        this.setState('guard', 0.65);
        if (window.effectManager) {
          window.effectManager.addFloatingText('THỦ THẾ PHẢN TRẢM!', this.x, this.y - 150, 'warn');
        }
        return;
      }
      this.vx = this.facing * 380;
      this.setState('punch_straight', 0.26);
      if (window.effectManager) window.effectManager.addGhostTrail(this, 'rgba(255, 0, 85, 0.75)');
    } else if (this.phase === 2) {
      this.vx = this.facing * 360;
      this.setState('kick_roundhouse', 0.34);
      if (window.effectManager) window.effectManager.addGhostTrail(this, 'rgba(255, 0, 85, 0.55)');
    } else {
      this.setState('punch_hook', 0.32);
      this.vx = this.facing * 160;
    }
  }

  checkAttackPlayer(player) {
    const isKick = this.state === 'kick_roundhouse';
    const damage = (this.phase === 3) ? 54 : ((this.phase === 2) ? 45 : 34);
    const attackData = {
      damage,
      offsetX: 72, offsetY: -85,
      width: 92, height: 60,
      knockback: (this.phase === 3) ? 10 : 7,
      knockdown: isKick && this.phase >= 2,
      isKick,
      counterType: isKick ? 'leg' : 'hand',
      weight: (this.phase === 3) ? 'ultimate' : 'heavy'
    };
    this.deliverAttackHit(player, attackData);
  }
}

// ============================================================================
// BOSS MÀN 4: LONG VƯƠNG (3 GIAI ĐOẠN — CÂN BẰNG: LONG CHƯỞNG / KIM LONG / CUỒNG LONG CÓ SƠ HỞ)
// ============================================================================
class BossLongVuong extends BaseEnemy {
  constructor(x, y) {
    super(x, y, 'boss_longvuong', 'Long Vương');
    this.maxHp = 3400;
    this.hp = 3400;
    this.speed = 195;
    this.phase = 1;
    this.isBoss = true;
    this.armorAll = true;
    this.followupChance = 0.2;
    this.preferredDist = 105;
    this.maxPoise = 110;
    this.poise = 110;
    this._cuongLongCd = 0;
    this._dragonWaveCd = 0;
    this._pendingCuongLongWeak = false;
    this._isWaveChannel = false;
  }

  takeDamage(amount, knockbackX = 0, isKnockdown = false) {
    knockbackX = BaseEnemy.resolveKnockback(knockbackX);
    // Khi Long Vương lộ sơ hở sau đòn Cuồng Long hoặc bị phản đòn -> nhận thêm +35% sát thương trừng phạt
    if (this.weakWindow > 0 && Number.isFinite(amount) && amount > 0) {
      amount = Math.round(amount * 1.35);
    }
    super.takeDamage(amount, knockbackX * 0.22, isKnockdown);
    if (window.uiManager) window.uiManager.updateBossHp(this.hp, this.maxHp);
    if (this.isDead) return;

    if (this.hp < this.maxHp * 0.66 && this.phase === 1) {
      this.phase = 2;
      this.speed = 225;
      this.followupChance = 0.34;
      if (window.audioManager) {
        window.audioManager.playWarning();
        window.audioManager.playGong(0.6);
      }
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ffd700', 0.5);
        window.effectManager.triggerScreenShake(11, 0.35);
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(2);
        window.uiManager.showAlertBanner('LONG VƯƠNG: KIM LONG XUẤT HẢI!');
      }
      // Sinh tối đa 1 hộ vệ cận chiến vừa tầm (không thả lính khiên chồng chất)
      if (window.game && window.game.enemies) {
        const aliveCount = window.game.enemies.filter((e) => e && !e.isDead).length;
        if (aliveCount < 3) {
          const guard = (typeof EnemyGuard !== 'undefined')
            ? new EnemyGuard(this.x + 170, this.y, 'trieu')
            : new window.BaseEnemy(this.x + 170, this.y, 'thug', 'Hộ Vệ Hoàng Kim');
          guard.maxHp = Math.min(guard.maxHp || 180, 180);
          guard.hp = guard.maxHp;
          window.game.enemies.push(guard);
        }
      }
    } else if (this.hp < this.maxHp * 0.33 && this.phase === 2) {
      this.phase = 3;
      this.speed = 248;
      this.followupChance = 0.42;
      this._cuongLongCd = 1.6; // Không mở màn Phase 3 bằng Cuồng Long ngay lập tức
      if (window.audioManager) window.audioManager.playUltimateBurst();
      if (window.effectManager) {
        window.effectManager.triggerFlash('#ffffff', 0.55);
        window.effectManager.triggerScreenShake(15, 0.5);
        window.effectManager.createGroundCrack(this.x, this.y, 120, '#ffd700');
      }
      if (window.uiManager) {
        window.uiManager.setBossPhase(3);
        window.uiManager.showAlertBanner('LONG VƯƠNG: CUỒNG LONG QUYẾT TỬ!');
      }
    }
  }

  update(dt, player) {
    if (this._cuongLongCd > 0) this._cuongLongCd = Math.max(0, this._cuongLongCd - dt);
    if (this._dragonWaveCd > 0) this._dragonWaveCd = Math.max(0, this._dragonWaveCd - dt);

    // Chỉ mở cửa sổ sơ hở THẬT SỰ sau khi đòn Cuồng Long vừa kết thúc (thay vì hết ngay trong lúc đang đá)
    if (this._pendingCuongLongWeak && this.state !== 'kick_roundhouse' && !this.isDead) {
      this._pendingCuongLongWeak = false;
      this.weakWindow = Math.max(this.weakWindow || 0, 1.25);
      this.attackCooldown = Math.max(this.attackCooldown || 0, 1.25);
      if (window.effectManager) {
        window.effectManager.addFloatingText('⚡ SƠ HỞ — PHẢN CÔNG!', this.x, this.y - 160, 'counter');
      }
    }
    super.update(dt, player);
  }

  startAttackSequence(player) {
    if (window.audioManager) window.audioManager.playWarning();
    this._isWaveChannel = false;

    if (this.phase === 3) {
      // Đòn tối thượng Cuồng Long Phá Sàn chỉ ra theo nhịp hồi chiêu (CD 3.2s), có telegraph rõ và sau đó mở sơ hở 1.25s
      if (this._cuongLongCd <= 0 && Math.random() < 0.38) {
        this._cuongLongCd = 3.2;
        this._pendingCuongLongWeak = true;
        this.vx = this.facing * 310;
        this.setState('kick_roundhouse', 0.54);
        if (window.effectManager) {
          window.effectManager.addGhostTrail(this, 'rgba(255, 215, 0, 0.85)');
          window.effectManager.createShockRing(this.x + this.facing * 45, this.y, '#ffd700');
          window.effectManager.createGroundCrack(this.x + this.facing * 45, this.y, 95, '#ffd700');
          window.effectManager.addFloatingText('🐉 CUỒNG LONG — NÉ [L]!', this.x, this.y - 170, 'warn');
        }
        return;
      }
      // Các đòn thường Phase 3 vẫn đỡ & phản đòn [U+J] được để người chơi chủ động đấu chiêu
      this.vx = this.facing * 235;
      this.setState(Math.random() < 0.5 ? 'punch_hook' : 'punch_straight', 0.34);
    } else if (this.phase === 2) {
      const dist = player ? Math.abs((player.x || 0) - this.x) : 0;
      if (this._dragonWaveCd <= 0 && (dist > 130 || Math.random() < 0.32) &&
          window.game && typeof window.game.spawnProjectile === 'function') {
        // Phóng sóng Kim Long tách biệt hoàn toàn với đánh cận chiến — tránh ăn 2 hit (68+32=100) cùng lúc
        this._dragonWaveCd = 2.6;
        this._isWaveChannel = true;
        this.vx = 0;
        this.setState('punch_straight', 0.40);
        this.attackCooldown = 0.95;
        if (window.effectManager) {
          window.effectManager.createShockRing(this.x + this.facing * 40, this.y, '#facc15');
        }
        window.game.spawnProjectile(this.x + this.facing * 48, this.y - 60, this.facing, 380, 24, this);
        return;
      }
      // Giai đoạn 2 cận chiến: Kim Long Chưởng phản đòn được
      this.vx = this.facing * 220;
      this.setState('punch_straight', 0.32);
    } else {
      // Giai đoạn 1: Đẩy Long Chưởng cự ly an toàn
      this.vx = this.facing * 165;
      this.setState('punch_hook', 0.34);
    }
  }

  checkAttackPlayer(player) {
    if (this._isWaveChannel) return;
    const isKick = this.state === 'kick_roundhouse';
    const isCuongLong = (this.phase === 3 && isKick);
    const damage = isCuongLong ? 62 : ((this.phase === 3) ? 48 : ((this.phase === 2) ? 44 : 34));
    const attackData = {
      damage,
      offsetX: 72,
      offsetY: -85,
      width: isCuongLong ? 98 : 88,
      height: 62,
      knockback: isCuongLong ? 12 : 8,
      knockdown: isCuongLong,
      unblockable: isCuongLong,
      uncounterable: isCuongLong,
      isKick,
      counterType: isCuongLong ? 'none' : 'hand',
      weight: isCuongLong ? 'ultimate' : 'heavy'
    };
    this.deliverAttackHit(player, attackData);
  }
}


window.BossHacLang = BossHacLang;
window.BossThietQuyen = BossThietQuyen;
window.BossHuyetAnh = BossHuyetAnh;
window.BossLongVuong = BossLongVuong;
