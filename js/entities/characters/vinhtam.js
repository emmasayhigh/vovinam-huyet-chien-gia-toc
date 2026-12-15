/**
 * BOSS CỐT TRUYỆN: TRIỆU VINH TÂM (Màn 10)
 * js/entities/characters/vinhtam.js
 */

(function () {
  const portrait = 'assets/images/characters/char_vinhtam.png';
  const isSantaNoelSkin = (e) => !!(e && e.equippedSkin === 'noel_santa');
  const damage = { suitcase: 58, smallCase: 38, gas: 46, trap: 68, car: 145 };
  const caseHit = { halfWidth: 22, halfDepth: 46, minHeight: 14, maxHeight: 119 };
  const caseDropHit = { halfWidth: 50, halfDepth: 31 };
  const splitOffsets = [-42, 0, 42];
  const gasState = 'boss_vinhtam_gas';
  const vehicleSprites = {
    helicopter: { path: 'assets/images/effects/vinhtam_helicopter.png', width: 238 },
    car: { path: 'assets/images/effects/vinhtam_supercar.png', width: 124 },
    santaSleigh: { path: 'assets/images/effects/vinhtam_santa_sleigh.png', width: 360 }
  };
  const carHues = [0, 39, 170];
  const cashTrap = { key: 'W+U', icon: '💰', name: 'Bẫy Cọc Tiền',
    desc: 'Đặt vali tiền trước mặt. Bẫy hất văng địch bước vào vòng vàng hoặc tự bật sau 1,6 giây. Hồi chiêu 6 giây.' };
  const goldSlam = { key: 'W+J', icon: '🧳', name: 'Vali Vàng Đập Trời',
    desc: 'Quật mạnh vali hất văng địch và gọi mưa 3 vali vàng trút xuống mục tiêu, phá 28 định lực Boss & làm choáng 0,65s. Hồi chiêu 4,5 giây.' };
  const summonSquad = { key: 'W+K', icon: '🕶️', name: 'Triệu Tập Đàn Em',
    desc: 'Vung lệnh bài triệu hồi ngay 2 Đàn Em Xung Kích Triệu gia cùng lên đánh áp sát (tối đa 3 đàn em phụ cùng lúc). Hồi chiêu 7,5 giây.' };
  const skills = [
    { key: 'J', icon: '💼', name: 'Ném Vali Tiền', desc: 'Ném vali theo đường cong. Ô đỏ dưới vali đánh dấu vùng trúng hoặc điểm rơi của vali cường hóa.' },
    { key: 'K', icon: '💨', name: 'Xì Hơi', desc: 'Đẩy bật và làm choáng địch 0,8 giây. Boss mất thêm 18 định lực. Hồi chiêu 3 giây.' },
    goldSlam,
    summonSquad,
    { key: 'I', icon: '🚁', name: 'Triệu Hồi Trực Thăng', desc: 'Dùng đầy thanh nộ để thả ba siêu xe. Vòng đỏ đánh dấu từng điểm rơi.' },
    cashTrap
  ];
  const passives = [
    { icon: '⚖️', name: 'Đối Thủ Nặng Ký', type: 'BỊ ĐỘNG', desc: 'Không thể nhảy. Tốc độ đi và chạy giảm 10%.' },
    { icon: '🕶️', name: 'Mệt Quá Rồi', type: 'BỊ ĐỘNG', desc: 'Dưới 50% máu, gọi vệ sĩ chính 500 HP cùng 1 vệ sĩ yểm trợ xông lên đánh cùng chủ nhân (không khóa di chuyển/tấn công).' },
    { icon: '💼', name: 'Thiếu Gia Bạc Tỉ', type: 'CHỦ ĐỘNG [J]', desc: 'Sau 3 lần ném vali, lần bấm J tiếp theo ném vali khổng lồ tách thành 3 khi đến mục tiêu.' },
    { icon: '🛟', name: 'Phao Cứu Sinh', type: 'BỊ ĐỘNG', desc: 'Dưới 25% máu, giảm 25% sát thương nhận vào.' }
  ];

  function findTarget(player, enemies, facing) {
    let nearest = null;
    let distance = Infinity;
    for (const enemy of enemies) {
      if (enemy.isDead || (facing && (enemy.x - player.x) * facing < 0)) continue;
      const gap = Math.hypot(enemy.x - player.x, (enemy.y - player.y) * 2);
      if (gap < distance) {
        nearest = enemy;
        distance = gap;
      }
    }
    return nearest;
  }

  function dealHit(player, enemy, damage, knockback, facing, weight = 'light', onDamage) {
    if (enemy.isDead || enemy.invincibleTimer > 0 || !window.combatSystem) return;
    const originalFacing = player.facing;
    player.facing = facing;
    try {
      window.combatSystem.resolveHit(player, enemy, {
        damage: Math.round(damage * (player.dmgMul || 1) * (player.allyDmgBuff || 1)),
        knockback,
        weight,
        knockdown: weight === 'ultimate',
        unblockable: weight === 'ultimate',
        counterType: 'hand',
        energyGain: weight === 'ultimate' ? 0 : 15,
        onDamage
      });
    } finally {
      player.facing = originalFacing;
    }
  }

  function emitVinhTamNetObject(player, objKind, x, y, facing, vx = 0) {
    const mgr = window.onlineManager;
    if (!mgr || !mgr.isActive || mgr.mode !== 'pvp' || player !== window.game?.player) return;
    mgr.send({
      type: 'vfx_event',
      epoch: mgr._matchEpoch || 1,
      kind: 'vinhtam_obj',
      objKind,
      x: Math.round(x || 0),
      y: Math.round(y || 580),
      facing: facing === -1 ? -1 : 1,
      vx: Math.round(vx || 0)
    });
  }

  function throwSuitcase(player, move, enemies) {
    const kit = player._vinhTam;
    const big = kit.throws === 3;
    kit.throws = big ? 0 : kit.throws + 1;
    const x = player.x + move.facing * 35;
    const target = big && findTarget(player, enemies, move.facing);
    const distance = target ? Math.max(0, (target.x - x) * move.facing) : (big ? 310 : 360);
    kit.objects.push({
      kind: big ? 'large-case' : 'case', x, y: player.y, startX: x, previousX: x, facing: move.facing,
      distance, duration: Math.max(0.09, distance / 420), endY: target ? target.y : player.y, age: 0, height: 80
    });
    emitVinhTamNetObject(player, big ? 'large-case' : 'case', x, player.y, move.facing, move.facing * 420);
    if (big) {
      window.effectManager?.addFloatingText(
        isSantaNoelSkin(player) ? '🎁 ĐẠI QUÀ GIÁNG SINH!' : 'THIẾU GIA BẠC TỈ!',
        player.x, player.y - 175, 'crit'
      );
    }
  }

  function blastGas(player, move, enemies) {
    const cloud = {
      kind: 'gas-cloud', x: player.x + move.facing * 18, y: player.y,
      height: 53, facing: move.facing, age: 0, duration: 0.68, stunTargets: []
    };
    player._vinhTam.objects.push(cloud);
    emitVinhTamNetObject(player, 'gas-cloud', cloud.x, cloud.y, move.facing, 0);
    player.vx = -move.facing * 95;
    window.effectManager?.createDust(player.x, player.y, 6);
    for (const enemy of enemies) {
      const forward = (enemy.x - player.x) * move.facing;
      if (forward >= -18 && forward <= 125 && Math.abs(enemy.y - player.y) <= 48 && (enemy.z || 0) > -75) {
        dealHit(player, enemy, damage.gas, 23, move.facing, 'heavy', target => cloud.stunTargets.push(target));
      }
    }
  }

  function setCashTrap(player) {
    const game = window.game;
    const left = game?.arenaLocked ? game.arenaMinX + 30 : 30;
    const right = game?.arenaLocked ? game.arenaMaxX - 30 : (window.stageManager?.stageWidth || Infinity) - 30;
    const x = Math.max(left, Math.min(right, player.x + player.facing * 100));
    player._vinhTam.objects.push({ kind: 'cash-trap', x, y: player.y, height: 12, age: 0,
      duration: 1.6, radius: 74, facing: player.facing });
    emitVinhTamNetObject(player, 'cash-trap', x, player.y, player.facing, 0);
    window.effectManager?.addFloatingText(
      isSantaNoelSkin(player) ? '🎄 BẪY QUÀ GIÁNG SINH!' : 'BẪY CỌC TIỀN!',
      x, player.y - 85, 'crit'
    );
  }

  function spawnExtraGuard(player, offsetX = -50, offsetY = 0, label = 'Đàn em Xung Kích') {
    const kit = player._vinhTam;
    if (!kit || !window.SummonedAlly) return null;
    if (!Array.isArray(kit.extraGuards)) kit.extraGuards = [];
    kit.extraGuards = kit.extraGuards.filter(g => g && !g.isDead && g.hp > 0);
    while (kit.extraGuards.length >= 3) {
      kit.extraGuards.shift();
    }
    const facing = player.facing || 1;
    const game = window.game;
    const minX = game?.arenaLocked ? game.arenaMinX + 30 : 40;
    const maxX = game?.arenaLocked ? game.arenaMaxX - 30 : ((window.stageManager?.stageWidth || 2560) - 40);
    const spawnX = Math.max(minX, Math.min(maxX, (player.x || 0) + offsetX));
    const targetX = Math.max(minX, Math.min(maxX, (player.x || 0) + facing * (64 + kit.extraGuards.length * 24)));
    const spawnY = Math.max(515, Math.min(640, (player.y || 580) + offsetY));
    const isNoel = isSantaNoelSkin(player);
    const guard = new window.SummonedAlly('vinhtam_guard', spawnX, spawnY, {
      name: label,
      styleType: isNoel ? 'enemy_guard_noel' : 'enemy_guard',
      hp: 200,
      speed: 272,
      dmg: Math.round(damage.suitcase * (player.dmgMul || 1) * 0.58),
      bossDamageScale: 1
    });
    kit.guardSeq = (kit.guardSeq || 0) + 1;
    guard.guardId = 'vtg_' + kit.guardSeq;
    guard.id = guard.guardId;
    guard.startEntryRun(spawnX, targetX, spawnY);
    kit.extraGuards.push(guard);
    return guard;
  }

  function releaseGoldSlam(player, move, enemies) {
    const kit = player._vinhTam;
    const facing = move.facing || player.facing || 1;
    const target = findTarget(player, enemies, facing);
    const landX = target ? target.x : (player.x + facing * 170);
    const landY = target ? target.y : (player.y || 580);
    window.effectManager?.createShockRing?.(player.x + facing * 55, player.y || 580, isSantaNoelSkin(player) ? '#ef4444' : '#ffd700');
    window.effectManager?.addFloatingText?.(
      isSantaNoelSkin(player) ? '🎄 MƯA QUÀ GIÁNG SINH!' : '💼 VALI VÀNG ĐẬP TRỜI!',
      player.x, (player.y || 580) - 170, 'crit'
    );
    for (const enemy of enemies) {
      if (!enemy || enemy.isDead) continue;
      const dx = (enemy.x - player.x) * facing;
      if (dx >= -40 && dx <= 170 && Math.abs((enemy.y || 580) - (player.y || 580)) <= 76) {
        dealHit(player, enemy, Math.round(damage.suitcase * 1.45), 16, facing, 'heavy');
        if (enemy.isBoss && typeof enemy.poise === 'number') {
          enemy.poise = Math.max(0, enemy.poise - 28);
          enemy.weakWindow = Math.max(enemy.weakWindow || 0, 1.2);
        } else if (window.combatSystem?.applyStun) {
          window.combatSystem.applyStun(enemy, true, 0.65, 16);
        }
      }
    }
    for (const offset of splitOffsets) {
      kit.objects.push({
        kind: 'small-case',
        x: landX + offset,
        y: landY,
        age: 0,
        duration: 0.34 + Math.abs(offset) / 280,
        dropHeight: 195,
        height: 195,
        facing
      });
      emitVinhTamNetObject(player, 'small-case', landX + offset, landY, facing, 0);
    }
    if (typeof player.addEnergy === 'function') player.addEnergy(10);
  }

  function releaseSummonSquad(player, move) {
    const facing = move.facing || player.facing || 1;
    const isNoel = isSantaNoelSkin(player);
    spawnExtraGuard(player, -facing * 45, -16, isNoel ? 'Chú Lùn Noel' : 'Đàn em Xung Kích');
    spawnExtraGuard(player, -facing * 75, 18, isNoel ? 'Chú Lùn Phát Quà' : 'Vệ sĩ Triệu gia');
    window.effectManager?.createShockRing?.(player.x, player.y || 580, isNoel ? '#ef4444' : '#ffd700');
    window.effectManager?.createDust?.(player.x, player.y || 580, 12);
    window.effectManager?.addFloatingText?.(isNoel ? '🎅 BIỆT ĐỘI CHÚ LÙN NOEL!' : '🕶️ TRIỆU TẬP ĐÀN EM!', player.x, (player.y || 580) - 175, 'crit');
    if (typeof player.addEnergy === 'function') player.addEnergy(8);
  }

  function updateObjects(player, dt, enemies) {
    const kit = player._vinhTam;
    const objects = kit.objects;
    if (!objects.length) return;
    kit.objects = [];
    for (const object of objects) {
      object.age += dt;
      const p = Math.min(1, object.age / object.duration);
      if (object.kind === 'case' || object.kind === 'large-case') {
        object.previousX = object.x;
        object.x = object.startX + object.facing * object.distance * p;
        object.height = 80 * (1 - p) + Math.sin(Math.PI * p) * 65;
        if (object.kind === 'case') {
          const target = enemies.find(enemy => !enemy.isDead && !(enemy.invincibleTimer > 0)
            && Math.abs(enemy.y - object.y) <= caseHit.halfDepth
            && enemy.x >= Math.min(object.previousX, object.x) - caseHit.halfWidth
            && enemy.x <= Math.max(object.previousX, object.x) + caseHit.halfWidth
            && object.height >= -(enemy.z || 0) + caseHit.minHeight
            && object.height <= -(enemy.z || 0) + caseHit.maxHeight);
          if (target) {
            dealHit(player, target, damage.suitcase, 8, object.facing);
            continue;
          }
        } else if (p === 1) {
          for (const offset of splitOffsets) {
            kit.objects.push({ kind: 'small-case', x: object.x + offset, y: object.endY,
              age: 0, duration: 0.42 + Math.abs(offset) / 260, dropHeight: 170, height: 170, facing: object.facing });
            emitVinhTamNetObject(player, 'small-case', object.x + offset, object.endY, object.facing, 0);
          }
        }
      } else if (object.kind === 'cash-trap') {
        const nearby = enemies.filter(enemy => !enemy.isDead && !(enemy.invincibleTimer > 0) &&
          enemy.state !== 'knockdown' && enemy.state !== 'getup' && (enemy.z || 0) > -42 &&
          Math.hypot(enemy.x - object.x, (enemy.y - object.y) * 1.8) <= object.radius);
        if (p === 1 || (object.age >= 0.35 && nearby.length > 0)) {
          window.effectManager?.createShockRing(object.x, object.y, '#ffd15c');
          window.effectManager?.createDust(object.x, object.y, 14);
          for (const enemy of nearby) {
            dealHit(player, enemy, damage.trap, 19, Math.sign(enemy.x - object.x) || object.facing, 'heavy');
          }
          continue;
        }
      } else if (object.kind === 'helicopter') {
        object.x = object.startX + object.facing * 960 * p;
        for (const [i, offset] of [-74, 0, 74].entries()) {
          const delay = (560 + offset) / 960;
          if (i === object.dropped && p >= delay) {
            object.dropped++;
            kit.objects.push({ kind: 'car', x: object.targetX + offset * object.facing,
              y: object.y, age: 0, duration: 0.67, dropHeight: object.height, height: object.height,
              hue: carHues[i], roll: (i - 1) * 0.15, facing: object.facing });
            emitVinhTamNetObject(player, 'car', object.targetX + offset * object.facing, object.y, object.facing, 0);
          }
        }
      } else if (object.kind === 'gas-cloud') {
        // Let the initial knockback play out before the stun stops the target.
        if (object.age >= 0.12 && object.stunTargets.length) {
          for (const target of object.stunTargets) {
            if (enemies.includes(target)) window.combatSystem.applyStun(target, true, 0.8, 18);
          }
          object.stunTargets.length = 0;
        }
      } else {
        object.height = object.dropHeight * (1 - p * p);
        if (p === 1) {
          const car = object.kind === 'car';
          const isNoel = isSantaNoelSkin(player);
          window.effectManager?.createShockRing(object.x, object.y, isNoel ? (car ? '#ef4444' : '#22c55e') : (car ? '#fb923c' : '#ffd700'));
          window.effectManager?.createDust(object.x, object.y, car ? 18 : 6);
          if (isNoel && window.effectManager && Array.isArray(window.effectManager.particles)) {
            const colors = ['#ef4444', '#22c55e', '#fbbf24', '#ffffff'];
            const count = car ? 22 : 10;
            for (let i = 0; i < count; i++) {
              window.effectManager.particles.push({
                x: object.x + (Math.random() - 0.5) * 32,
                y: object.y - 12 - Math.random() * 22,
                vx: (Math.random() - 0.5) * 6,
                vy: -2.2 - Math.random() * 3.8,
                size: 3 + Math.random() * 2.5,
                color: colors[i % colors.length],
                alpha: 1,
                life: 0.75,
                maxLife: 0.75,
                gravity: 0.16
              });
            }
          }
          if (car) window.effectManager?.triggerScreenShake(9, 0.18);
          for (const enemy of enemies) {
            const dx = enemy.x - object.x;
            const dy = enemy.y - object.y;
            const inArea = car ? Math.hypot(dx, dy * 1.65) <= 115 :
              Math.abs(dx) <= caseDropHit.halfWidth && Math.abs(dy) <= caseDropHit.halfDepth;
            if (inArea) {
              dealHit(player, enemy, car ? damage.car : damage.smallCase, car ? 13 : 5,
                object.facing, car ? 'ultimate' : 'light');
            }
          }
        }
      }
      if (p < 1) kit.objects.push(object);
    }
  }

  function drawCaseMarker(ctx, left, y, width, halfDepth, alpha) {
    const top = y - halfDepth;
    const height = halfDepth * 2;
    ctx.fillStyle = `rgba(207, 32, 32, ${alpha})`;
    ctx.strokeStyle = 'rgba(255, 94, 72, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(left, top, width, height);
    ctx.strokeRect(left, top, width, height);
  }

  function renderCaseMarkers(player, ctx, camera) {
    const objects = player.isRemotePlayer ? player._remoteVinhTamVisuals : player._vinhTam?.objects;
    if (!objects?.length) return;
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (const object of objects) {
      if (object.kind === 'case' && object.height >= caseHit.minHeight) {
        const left = Math.min(object.previousX, object.x) - caseHit.halfWidth;
        const width = Math.abs(object.x - object.previousX) + caseHit.halfWidth * 2;
        drawCaseMarker(ctx, left, object.y, width, caseHit.halfDepth, 0.22);
      } else if (object.kind === 'large-case' || object.kind === 'small-case') {
        const isFlying = object.kind === 'large-case';
        const landX = isFlying ? object.startX + object.facing * object.distance : object.x;
        const landY = isFlying ? object.endY : object.y;
        for (const offset of isFlying ? splitOffsets : [0]) {
          const left = landX + offset - caseDropHit.halfWidth;
          drawCaseMarker(ctx, left, landY, caseDropHit.halfWidth * 2, caseDropHit.halfDepth,
            isFlying ? 0.12 : 0.15 + 0.22 * (object.age / object.duration));
        }
      }
    }
    ctx.restore();
  }

  function drawGasCloud(ctx, object) {
    const p = object.age / object.duration;
    ctx.scale(object.facing, 1);
    for (let i = 0; i < 7; i++) {
      const lobe = i / 6;
      const x = 8 + 70 * p + lobe * (26 + 62 * p);
      const y = Math.sin(i * 2.25) * (5 + lobe * 21) - 12 * p;
      const radius = 8 + (9 + lobe * 17) * (0.45 + p);
      const opacity = (1 - p) * (0.52 - lobe * 0.19);
      const glow = ctx.createRadialGradient(x - radius * 0.17, y - radius * 0.18, 1, x, y, radius);
      glow.addColorStop(0, `rgba(233, 250, 142, ${opacity})`);
      glow.addColorStop(0.58, `rgba(123, 170, 50, ${opacity})`);
      glow.addColorStop(1, 'rgba(85, 113, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(225, 248, 168, ${(1 - p) * 0.65})`;
    ctx.lineWidth = 2;
    for (const y of [-12, 0, 13]) {
      const x = 8 + 55 * p;
      ctx.beginPath();
      ctx.moveTo(x, y * 0.35);
      ctx.quadraticCurveTo(x + 23, y, x + 67 + 35 * p, y * 2 - 13 * p);
      ctx.stroke();
    }
  }

  function drawVehicle(ctx, object, sprite) {
    if (object.kind === 'car') {
      ctx.beginPath();
      ctx.ellipse(0, object.height, 53, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(240, 54, 44, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#f48164';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const image = window.effectManager?._getEffectSprite?.('vinhtam_' + object.kind, sprite.path);
    if (!image) return;
    const height = sprite.width * image.naturalHeight / image.naturalWidth;
    ctx.scale(object.facing, 1);
    if (object.kind === 'car') {
      ctx.rotate(object.roll * (object.age / object.duration));
      if (object.hue) ctx.filter = `hue-rotate(${object.hue}deg)`;
    }
    ctx.drawImage(image, -sprite.width / 2, -height / 2, sprite.width, height);
  }

  function drawNoelBlizzard(ctx, object) {
    const p = object.age / object.duration;
    ctx.scale(object.facing, 1);
    for (let i = 0; i < 7; i++) {
      const lobe = i / 6;
      const x = 8 + 72 * p + lobe * (28 + 64 * p);
      const y = Math.sin(i * 2.25) * (6 + lobe * 22) - 12 * p;
      const radius = 9 + (10 + lobe * 17) * (0.45 + p);
      const opacity = (1 - p) * (0.64 - lobe * 0.18);
      const glow = ctx.createRadialGradient(x - radius * 0.17, y - radius * 0.18, 1, x, y, radius);
      glow.addColorStop(0, `rgba(248, 250, 252, ${opacity})`);
      glow.addColorStop(0.55, `rgba(125, 211, 252, ${opacity})`);
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - p) * 0.9})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
    }
  }

  function drawSantaSleighAndReindeer(ctx, object, overrideWidth = null) {
    ctx.save();
    ctx.scale(object.facing || 1, 1);
    const t = object.age || 0;
    const bob = Math.sin(t * 7.5) * 3.5;
    ctx.translate(0, bob);

    // Vệt bụi sao vàng & tuyết lấp lánh phía sau xe tuần lộc
    for (let i = 0; i < 6; i++) {
      const tx = -155 - i * 24;
      const ty = 12 + Math.sin(t * 9 + i * 1.1) * 7;
      const r = Math.max(1.5, 4.5 - i * 0.55);
      ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${0.72 - i * 0.1})` : `rgba(248, 250, 252, ${0.75 - i * 0.1})`;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const sprite = vehicleSprites.santaSleigh;
    const image = window.effectManager?._getEffectSprite?.('vinhtam_santaSleigh', sprite.path);
    if (image) {
      const w = overrideWidth || sprite.width;
      const h = w * image.naturalHeight / image.naturalWidth;
      ctx.save();
      ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
      ctx.shadowBlur = 18;
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
      ctx.restore();
      ctx.restore();
      return;
    }

    // Fallback vector nếu ảnh chưa tải xong
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(68, -6);
    ctx.stroke();

    for (const [rx, ry, isLead] of [[52, -4, false], [84, -8, true]]) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(10, -14, 10, 12);
      if (isLead) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(22, -10, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-52, -18, 66, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function getNoelVictoryFlight(p) {
    const clampedP = Math.max(0, Math.min(1, p || 0));
    let sleighOffsetX = 0;
    let sleighOffsetY = 0;
    let sleighAlpha = 1;
    let santaLiftPx = 0;
    let santaDxPx = 0;
    let mounted = false;

    if (clampedP < 0.24) {
      const arrive = clampedP / 0.24;
      const ease = 1 - Math.pow(1 - arrive, 2);
      sleighOffsetX = -460 * (1 - ease);
      sleighOffsetY = -140 * (1 - ease);
      sleighAlpha = Math.min(1, arrive * 2.2);
    } else if (clampedP < 0.42) {
      const jump = (clampedP - 0.24) / 0.18;
      santaLiftPx = -32 * jump - 28 * Math.sin(jump * Math.PI);
      mounted = jump > 0.65;
    } else {
      mounted = true;
      const flyT = (clampedP - 0.42) / 0.58;
      const easeFly = flyT * flyT * (1.85 - 0.85 * flyT);
      sleighOffsetX = 540 * easeFly;
      sleighOffsetY = -310 * Math.pow(flyT, 1.32);
      santaDxPx = sleighOffsetX;
      santaLiftPx = -32 + sleighOffsetY;
      sleighAlpha = flyT > 0.82 ? Math.max(0, (1 - flyT) / 0.18) : 1;
    }

    return { clampedP, sleighOffsetX, sleighOffsetY, sleighAlpha, santaLiftPx, santaDxPx, mounted };
  }

  function drawChristmasGiftBox(ctx, scale = 1, paletteIdx = 0) {
    const bodies = ['#dc2626', '#15803d', '#b45309'];
    const ribbons = ['#fbbf24', '#ef4444', '#f8fafc'];
    const body = bodies[paletteIdx % bodies.length];
    const ribbon = ribbons[paletteIdx % ribbons.length];
    ctx.save();
    ctx.scale(scale, scale);
    // Thân hộp quà
    ctx.fillStyle = body;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-16, -11, 32, 24, 3);
    ctx.fill();
    ctx.stroke();
    // Nắp hộp quà nổi nhẹ
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-18, -15, 36, 7, 2);
    ctx.fill();
    ctx.stroke();
    // Ruy-băng vàng/đỏ ánh kim
    ctx.fillStyle = ribbon;
    ctx.fillRect(-3.5, -15, 7, 28);
    ctx.fillRect(-16, -3.0, 32, 6.5);
    ctx.beginPath();
    ctx.ellipse(-6, -18, 6.5, 3.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, -18, 6.5, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-13, -7, 4, 16);
    ctx.restore();
  }

  function renderObjects(player, ctx, camera) {
    const objects = player.isRemotePlayer ? player._remoteVinhTamVisuals : player._vinhTam?.objects;
    const isNoel = isSantaNoelSkin(player);
    const isNoelVictory = isNoel && player.state === 'victory_noel_santa';
    if (!objects && !isNoelVictory) return;
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    if (isNoelVictory) {
      const t = player.animTime || 0;
      const dur = player.stateDuration || 4.2;
      const vp = Math.max(0, Math.min(1, t / dur));
      const facing = player.facing || 1;
      const baseY = player.y || 580;
      const f = getNoelVictoryFlight(vp);

      // Xe tuần lộc bay tới đón Vinh Tâm Noel rồi chở thẳng lên bầu trời đêm
      ctx.save();
      ctx.globalAlpha = f.sleighAlpha;
      ctx.translate(player.x + facing * (82 + f.sleighOffsetX), baseY - 58 + f.sleighOffsetY);
      if (vp >= 0.42) {
        ctx.rotate(-0.18 * facing * Math.min(1, (vp - 0.42) / 0.25));
      }
      drawSantaSleighAndReindeer(ctx, { facing, age: t }, 350);
      ctx.restore();

      // Vệt bụi sao vàng nối theo hướng xe tuần lộc bay đi
      if (vp >= 0.44) {
        const trailP = Math.min(1, (vp - 0.44) / 0.46);
        for (let i = 0; i < 14; i++) {
          const frac = (i / 14) * trailP;
          const sx = player.x + facing * (40 + f.sleighOffsetX * frac) - facing * (i % 3) * 14;
          const sy = baseY - 62 + f.sleighOffsetY * frac + Math.sin(t * 6 + i) * 8;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dòng chữ chúc mừng "HO HO HO! MERRY CHRISTMAS!" để lại giữa bầu trời đêm
      if (vp >= 0.46) {
        const textFade = Math.min(1, (vp - 0.46) / 0.22);
        const msgX = player.x + facing * 16;
        const msgY = baseY - 196 - Math.sin(t * 2.4) * 5;
        ctx.save();
        ctx.globalAlpha = textFade;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(185, 28, 28, 0.9)';
        ctx.shadowBlur = 16;
        ctx.font = '900 32px Montserrat, sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(69, 10, 10, 0.92)';
        ctx.strokeText('HO HO HO!', msgX, msgY);
        ctx.fillStyle = '#fde047';
        ctx.fillText('HO HO HO!', msgX, msgY);

        ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
        ctx.shadowBlur = 14;
        ctx.font = '900 20px Montserrat, sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeText('MERRY CHRISTMAS!', msgX, msgY + 30);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('MERRY CHRISTMAS!', msgX, msgY + 30);
        ctx.restore();
      }
    }
    if (player.state === 'ultimate_vinhtam') {
      ctx.fillStyle = isNoel ? '#991b1b' : '#17131b';
      ctx.fillRect(player.x + player.facing * 28 - 5, player.y - 133, 10, 19);
      ctx.fillStyle = isNoel ? '#fef08a' : '#d7a845';
      ctx.fillRect(player.x + player.facing * 28 - 3, player.y - 131, 6, 3);
    }
    for (const object of (objects || [])) {
      ctx.save();
      ctx.translate(object.x, object.y - object.height);
      const vehicle = vehicleSprites[object.kind];
      if (vehicle) {
        if (isNoel) {
          if (object.kind === 'helicopter') {
            drawSantaSleighAndReindeer(ctx, object);
          } else {
            ctx.beginPath();
            ctx.ellipse(0, object.height, 53, 17, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.fill();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.rotate((object.roll || 0) * (object.age / object.duration));
            drawChristmasGiftBox(ctx, 1.55, Math.round((object.hue || 0) / 39));
          }
        } else {
          drawVehicle(ctx, object, vehicle);
        }
      } else if (object.kind === 'gas-cloud') {
        if (isNoel) drawNoelBlizzard(ctx, object);
        else drawGasCloud(ctx, object);
      } else {
        if (object.kind === 'cash-trap') {
          ctx.beginPath();
          ctx.ellipse(0, object.height, object.radius, object.radius / 1.8, 0, 0, Math.PI * 2);
          ctx.fillStyle = isNoel
            ? `rgba(22, 163, 74, ${0.14 + 0.16 * object.age / object.duration})`
            : `rgba(251, 191, 36, ${0.1 + 0.14 * object.age / object.duration})`;
          ctx.fill();
          ctx.strokeStyle = isNoel ? '#ef4444' : '#ffcf65';
          ctx.lineWidth = isNoel ? 3 : 2;
          ctx.stroke();
        } else {
          ctx.rotate(object.age * 3.6 * object.facing);
        }
        const scale = object.kind === 'large-case' ? 2.2 : (object.kind === 'small-case' ? 0.8 : 1);
        if (isNoel) {
          drawChristmasGiftBox(ctx, scale * 1.05, Math.abs(Math.round(object.x)) % 3);
        } else {
          ctx.scale(scale, scale);
          ctx.fillStyle = '#341e24';
          ctx.fillRect(-19, -11, 38, 22);
          ctx.strokeStyle = '#fac45e';
          ctx.lineWidth = 2;
          ctx.strokeRect(-19, -11, 38, 22);
          ctx.strokeRect(-6, -16, 12, 5);
          ctx.fillStyle = '#95bd74';
          ctx.fillRect(-13, -5, 26, 4);
          ctx.fillStyle = '#fac45e';
          ctx.fillRect(-3, -5, 6, 9);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  window.CharacterRegistry.register({
    id: 'vinhtam',
    uiSlotOrder: 11,
    aliases: ['vinh tam', 'trieu_vinhtam', 'trieuvinhtam', 'Triệu Vinh Tâm'],

    appearance: {
      styleKey: 'boss_vinhtam',
      style: {
        scale: 1.44,
        rig: { shW: 16, waW: 18, hipW: 15, chestOut: 17, limbBulk: 1.2 },
        skin: '#e8be96',
        hair: '#e2e8f0',
        hairStyle: 'white',
        gi: '#4a121a',
        pants: '#2a0a0f',
        belt: '#ffd700',
        dragon: true,
        beard: true,
        robe: true,
        aura: '#ffd700',
        under: '#6b1d28',
        shoes: 'dress',
        eyeColor: '#ffd700'
      },
      vovinamSkin: {
        belt: '#d4a017', beltD: '#95650e',
        dragon: false, thighDragon: false, legStripe: null, nameTag: false
      }
    },

    dossier: {
      id: 'vinhtam',
      name: 'Triệu Vinh Tâm',
      title: 'THỦ LĨNH TRIỆU GIA',
      faction: 'trieu',
      styleType: 'boss_vinhtam',
      portrait: 'boss_vinhtam',
      playable: true,
      role: 'Chủ gia tộc Họ Triệu (Cựu Hoàng Tộc Bắc Kinh) — Kẻ khoác áo bào rồng vàng, ôm mộng độc chiếm Mạch Đất Hiếm Thập Vạn Đại Sơn.',
      motive: 'Thâu tóm toàn bộ cơ mật Hạch Tâm Lượng Tử Xích Huyết và xóa sạch nỗi nhục bị thân mẫu Cao Thúy Chi để lại Huyết Thư phế truất.',
      bio: 'Ngạo mạn hung bạo trong áo bào rồng vàng thêu kim tuyến và chuỗi phỉ thúy, Triệu Vinh Tâm thuê cả Hứa Vũ Đại lẫn sát thủ Vovinam Ngô Nhất Nghị tiến đánh Thập Vạn Đại Sơn. Chỉ đến khi bức Huyết Thư và chiếc khăn tay thêu hoa của mẹ ruột Cao Thúy Chi đặt trước mặt nơi Đại Điện, gã bạo chúa mới sụp đổ bật khóc trong muộn màng.',
      fightingStyle: 'Bình tĩnh, kỷ luật, phản đòn, chuyển giai đoạn khi máu giảm, dùng cận vệ để gây áp lực.',
      strengths: 'Khi là boss, Vinh Tâm dùng parry để vô hiệu hóa đòn của người chơi, triệu hồi cận vệ và tăng áp lực ở giai đoạn 3.',
      weaknesses: 'Sau chuỗi đòn nặng là khoảng trống lớn — đó là cửa phản công duy nhất.',
      skills: [
        ...skills.filter(skill => skill.key !== 'I').map(skill => ({ name: `[${skill.key}] ${skill.name}`, desc: skill.desc })),
        { name: 'Thủ Thế Triệu Gia (boss)', desc: 'Khi là boss, Vinh Tâm có thể vô hiệu hóa đòn đánh thường và phản đòn ngay lập tức.' },
        { name: 'Hàm Lệnh Tuyển Vệ', desc: 'Giai đoạn 2: gọi 2 cận vệ áp sát người chơi.' },
        { name: 'Liên Hoàn Kỷ Luật', desc: 'Chuỗi 2-3 đòn có nhịp đều, dễ đọc nhưng khó chịu khi dồn.' },
        { name: 'Lộ Sơ Hở', desc: 'Giai đoạn 3: đòn mạnh hơn nhưng recovery dài — trừng phạt được.' }
      ],
      ultimate: skills[4],
      stats: { power: 4, speed: 3, defense: 4, technique: 5, range: 3 },
      relations: [
        { who: 'Cao Thúy Chi', rel: 'Mẫu hậu đã trốn chạy khỏi sự tàn bạo của Vinh Tâm lên Thập Vạn Đại Sơn và để lại Huyết Thư phế truất' },
        { who: 'Triệu Đình An', rel: 'Em ruột & Thiết Huyết Hộ Vệ trung thành — nhưng sẵn sàng hạ vũ khí quy hàng trước Huyết Thư của mẹ' },
        { who: 'Phó Đặng Hoàng Anh', rel: 'Người được bà Cao Thúy Chi trao quyền giữ Hạch Tâm và Huyết Thư tại Thập Vạn Đại Sơn' },
        { who: 'Ngô Giang Mạnh', rel: 'Bị Giang Mạnh khinh miệt cự tuyệt hợp lực và bán tháo trái phiếu Triệu gia' }
      ],
      events: [
        'Hồi IV: Đại Điện Triệu Gia — Bị phơi bày thương vụ mua thông tin định vị Thập Vạn Đại Sơn',
        'Hồi V: Thuê Hứa Vũ Đại & Ngô Nhất Nghị tấn công Thập Vạn Đại Sơn nhưng thất bại trước cuốc sắt Hoàng Anh',
        'Hồi VI / Hồi VIII: Màn 21 quyết đấu cuối — Sụp đổ khóc lóc trước Huyết Thư & khăn tay mẫu hậu Cao Thúy Chi'
      ],
      unlock: { type: 'stage', stage: 21, text: 'Thắng Hồi VI: Vinh Tâm đại báo thù (Màn 21)' }
    },

    uiSlot: {
      id: 'vinhtam', slotName: 'TRIỆU VINH TÂM', fullName: 'TRIỆU VINH TÂM',
      title: 'THỦ LĨNH TRIỆU GIA', tagline: 'Thiếu Gia Bạc Tỉ', element: '💼', color: '#d8a74c',
      image: portrait, vovinamImage: 'assets/images/characters/char_vinhtam_vovinam.png',
      bio: 'Chủ gia tộc Họ Triệu Bắc Kinh dùng vali tiền giữ khoảng cách và gọi đàn em khi xuống sức — nhưng cuối cùng khuỵu gối bật khóc trước Huyết Thư & chiếc khăn tay mẫu hậu Cao Thúy Chi.',
      stats: { power: 86, speed: 74, defense: 90, technique: 70 },
      skills, passives,
      mechanic: 'Cứ 3 lần ném vali thường, lần ném kế tiếp tách thành 3 vali.',
      quote: '“Thiên Hạ Triệu Gia Vạn Đại Trường Tồn... Mẹ ơi, thứ con đánh mất chính là người duy nhất từng muốn cứu con!”'
    },

    combat: {
      hp: 1120, speed: 235 * 0.9, runSpeed: 390 * 0.9, jumpForce: 0,
      damage: 1, reach: 1, knockback: 1, energyGain: 1, maxKickCooldown: 3,
      mechanic: 'Ném vali và giữ cự ly. Cứ 3 lần ném thường, lần kế tiếp tách thành 3 vali.',
      ultimateType: 'vinhtam', ultimateState: 'ultimate_vinhtam'
    },

    animation: {
      poses: {
        [gasState](P, { U, p }) {
          const crouch = Math.sin(Math.PI * p);
          const thrust = Math.max(0, 1 - Math.abs(p - 0.45) / 0.30);
          P.torso = 0.12 + 0.32 * crouch + 0.15 * thrust;
          P.head = -0.10 - 0.26 * thrust;
          P.hx = -6 * thrust;
          P.lift = -7 * crouch;
          P.nT = U.lerp(0.40, 1.00, crouch);
          P.nS = U.lerp(-0.48, -1.42, crouch);
          P.fT = U.lerp(-0.34, -0.54, crouch);
          P.fS = U.lerp(0.12, 0.62, crouch);
          P.nA = U.lerp(0.55, 0.20, crouch);
          P.nE = U.lerp(1.00, 1.85, crouch);
          P.fA = U.lerp(0.25, 0.67, crouch);
          P.fE = U.lerp(1.35, 1.75, crouch);
        },
        victory_noel_santa(P, { U, p, t }) {
          const f = getNoelVictoryFlight(p);
          const wave = Math.sin(t * 7);
          const scaleInv = 1 / 1.44;
          P.hx = f.santaDxPx * scaleInv;
          P.lift = f.santaLiftPx * scaleInv;
          if (f.mounted) {
            P.torso = -0.10 + 0.04 * wave;
            P.head = -0.12 + 0.04 * Math.cos(t * 5);
            P.nA = 2.65 + 0.22 * wave;
            P.nE = 0.24;
            P.fA = 0.55;
            P.fE = 1.05;
            P.nT = 1.12; P.nS = -1.24;
            P.fT = 0.98; P.fS = -1.10;
          } else if (f.clampedP >= 0.24) {
            const jump = (f.clampedP - 0.24) / 0.18;
            P.torso = U.lerp(0.18, -0.12, jump);
            P.head = -0.12;
            P.nA = U.lerp(0.6, 2.75, jump); P.nE = 0.22;
            P.fA = U.lerp(0.3, 2.25, jump); P.fE = 0.35;
            P.nT = U.lerp(0.3, 1.15, jump); P.nS = U.lerp(-0.4, -1.3, jump);
            P.fT = U.lerp(-0.2, 0.95, jump); P.fS = U.lerp(0.2, -1.1, jump);
          } else {
            P.torso = -0.05 + 0.03 * wave;
            P.head = -0.08 + 0.04 * Math.cos(t * 4);
            P.nA = U.lerp(0.4, 2.45, Math.min(1, f.clampedP * 4.5)) + 0.14 * wave;
            P.nE = 0.25;
            P.fA = 0.25;
            P.fE = 1.55;
            P.nT = 0.18; P.nS = -0.22;
            P.fT = -0.22; P.fS = 0.12;
          }
          return true;
        }
      },
      emitSkillVFX(e, st, prevP, p, fx) {
        if (st === 'victory_noel_santa' && isSantaNoelSkin(e)) {
          if (prevP < 0.05 && p >= 0.05) {
            fx.triggerNoelSantaBackdrop?.(4.5);
            fx.createShockRing?.(e.x, e.y || 580, '#ef4444');
            fx.addFloatingText?.('🎅 HO HO HO! MERRY CHRISTMAS!', e.x, (e.y || 580) - 180, 'ultimate');
          }
          if (Array.isArray(fx.particles) && Math.random() < 0.6) {
            const colors = ['#ffffff', '#ef4444', '#22c55e', '#fbbf24'];
            fx.particles.push({
              x: (e.x || 0) + (Math.random() - 0.5) * 380,
              y: (e.y || 580) - 240,
              vx: (Math.random() - 0.5) * 1.4,
              vy: 2.0 + Math.random() * 2.2,
              size: 3 + Math.random() * 2.5,
              color: colors[Math.floor(Math.random() * colors.length)],
              alpha: 0.95,
              life: 1.0,
              maxLife: 1.0,
              gravity: 0.05
            });
          }
        }
      },
      skillCatalog: [
        { id: 'punch_straight', input: 'J', name: 'Ném Vali Tiền', dur: 0.44, category: 'combo' },
        { id: gasState, input: 'K', name: 'Xì Hơi', dur: 0.55, category: 'special' },
        { id: 'uppercut', input: 'W+J', name: 'Vali Vàng Đập Trời', dur: 0.48, category: 'special' },
        { id: 'boss_taunt', input: 'W+K', name: 'Triệu Tập Đàn Em', dur: 0.44, category: 'special' },
        { id: 'boss_taunt', input: cashTrap.key, name: cashTrap.name, dur: 0.42, category: 'special' },
        { id: 'dodge', input: 'L', name: 'Lùi Né Đòn', dur: 0.28, category: 'defense' },
        { id: 'counter_hand_strike', input: 'U+J', name: 'Phản Đòn Tay', dur: 0.36, category: 'counter' },
        { id: 'counter_leg_strike', input: 'U+K', name: 'Phản Đòn Chân', dur: 0.44, category: 'counter' },
        { id: 'ultimate_vinhtam', input: 'I', name: 'Triệu Hồi Trực Thăng', dur: 1.15, category: 'ultimate' }
      ]
    },

    passives: {
      onApply(player) {
        player._vinhTam = {
          throws: 0,
          move: null,
          bodyguard: null,
          extraGuards: [],
          guardSeq: 0,
          calledBodyguard: false,
          wjCd: 0,
          wkCd: 0,
          objects: []
        };
        for (const [kind, sprite] of Object.entries(vehicleSprites)) {
          window.effectManager?._getEffectSprite?.('vinhtam_' + kind, sprite.path);
        }
      },
      onStanceSpecial(player) {
        const state = 'boss_taunt';
        player.vx = 0;
        player.vy = 0;
        player.setState(state, 0.42);
        player._vinhTam.move = { state, facing: player.facing, kind: 'trap', released: false };
        return true;
      },
      onUpdate(player, dt, enemies) {
        const kit = player._vinhTam;
        if (!kit) return;
        kit.wjCd = Math.max(0, (kit.wjCd || 0) - dt);
        kit.wkCd = Math.max(0, (kit.wkCd || 0) - dt);
        if (!kit.calledBodyguard && player.hp > 0 && player.hp < player.maxHp * 0.5 && window.SummonedAlly) {
          kit.calledBodyguard = true;
          const facing = kit.move?.facing ?? player.facing;
          player.facing = facing;
          const x = player.x;
          kit.bodyguard = new window.SummonedAlly('vinhtam_guard', x, player.y, {
            name: isSantaNoelSkin(player) ? 'Chú Lùn Noel' : 'Đàn em Triệu gia',
            styleType: isSantaNoelSkin(player) ? 'enemy_guard_noel' : 'enemy_guard',
            hp: 300, speed: 256,
            dmg: Math.round(damage.suitcase * (player.dmgMul || 1) / 2), bossDamageScale: 1
          });
          kit.guardSeq = (kit.guardSeq || 0) + 1;
          kit.bodyguard.guardId = 'vtg_' + kit.guardSeq;
          kit.bodyguard.id = kit.bodyguard.guardId;
          kit.bodyguard.startEntryRun(x, x + facing * 67, player.y);
          spawnExtraGuard(player, -facing * 45, 16, isSantaNoelSkin(player) ? 'Chú Lùn Phát Quà' : 'Vệ sĩ Triệu gia');
          window.effectManager?.addFloatingText(
            isSantaNoelSkin(player) ? '🎅 CHÚ LÙN PHÁT QUÀ RA TRẬN!' : 'MỆT QUÁ RỒI! ĐÀN EM RA TRẬN!',
            x, player.y - 175, 'warn'
          );
          kit.move = null;
          player.setState('idle');
          player.vx = -facing * 260;
          player.vy = 0;
        }
        player.getCombatReplacement()?.update(dt, player, enemies);
        if (Array.isArray(kit.extraGuards) && kit.extraGuards.length > 0) {
          kit.extraGuards = kit.extraGuards.filter(g => g && !g.isDead && g.hp > 0);
          for (const guard of kit.extraGuards) {
            guard.update(dt, player, enemies);
          }
          kit.extraGuards = kit.extraGuards.filter(g => g && !g.isDead && g.hp > 0);
        }
        updateObjects(player, dt, enemies);
      }
    },

    actions: {
      onInput(player, input) {
        const punch = input.punch;
        const kick = input.kick;
        if (!punch && !kick) return false;
        if (player.exhaustTimer > 0) return true;
        const kit = player._vinhTam;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const isHoldingUp = !!(
          input.moveUp ||
          input.keys?.KeyW ||
          input.keys?.ArrowUp ||
          (nowMs - ((input.lastKeyDownTime && input.lastKeyDownTime['KeyW']) || 0) < 220) ||
          (nowMs - ((input.lastKeyDownTime && input.lastKeyDownTime['ArrowUp']) || 0) < 220)
        );
        const noCd = !!(window.trainingManager && window.trainingManager.isActive && window.trainingManager.noCooldown);
        const facing = player.facing;

        if (punch && isHoldingUp) {
          if (!noCd && (kit.wjCd || 0) > 0) {
            if (player.attackClock - (player._lastWjWarnAt || -99) > 0.55) {
              player._lastWjWarnAt = player.attackClock;
              window.effectManager?.addFloatingText(`VALI ĐẬP TRỜI ĐANG HỒI (${kit.wjCd.toFixed(1)}s)!`, player.x, player.y - 140, 'stale');
            }
            return true;
          }
          kit.wjCd = 4.5;
          player.vy = 0;
          player.startAttack('uppercut', 0.48, 45);
          kit.move = { state: 'uppercut', facing, kind: 'gold-slam', released: false };
          window.trainingManager?.recordAction('uppercut');
          window.tutorialManager?.recordAction('uppercut');
          return true;
        }

        if (kick && isHoldingUp) {
          if (!noCd && (kit.wkCd || 0) > 0) {
            if (player.attackClock - (player._lastWkWarnAt || -99) > 0.55) {
              player._lastWkWarnAt = player.attackClock;
              window.effectManager?.addFloatingText(`TRIỆU TẬP ĐÀN EM ĐANG HỒI (${kit.wkCd.toFixed(1)}s)!`, player.x, player.y - 140, 'stale');
            }
            return true;
          }
          kit.wkCd = 7.5;
          player.vy = 0;
          player.setState('boss_taunt', 0.44);
          kit.move = { state: 'boss_taunt', facing, kind: 'summon-squad', released: false };
          window.trainingManager?.recordAction('kick');
          window.tutorialManager?.recordAction('kick');
          return true;
        }

        if (!punch && player.kickCooldown > 0) {
          if (player.attackClock - player._lastKickWarnAt > 0.55) {
            player._lastKickWarnAt = player.attackClock;
            window.effectManager?.addFloatingText('XÌ HƠI ĐANG HỒI!', player.x, player.y - 140, 'stale');
          }
          return true;
        }
        const state = punch ? 'punch_straight' : gasState;
        player.vy = 0;
        player.startAttack(state, punch ? 0.44 : 0.55, 0);
        kit.move = { state, facing, kind: punch ? 'case' : 'gas', released: false };
        if (punch) {
          window.trainingManager?.recordAction('punch');
          window.tutorialManager?.recordAction('punch');
        } else {
          player.kickCooldown = 3;
          window.trainingManager?.recordAction('kick');
          window.tutorialManager?.recordAction('kick');
        }
        return true;
      },
      onAction(player, enemies) {
        const move = player._vinhTam?.move;
        if (!move) return false;
        if (player.state !== move.state) {
          player._vinhTam.move = null;
          player.facing = move.facing;
          return false;
        }
        const progress = player.stateTimer / player.stateDuration;
        if (move.kind === 'gas') player.facing = progress >= 0.22 && progress < 0.79 ? -move.facing : move.facing;
        if (!move.released && progress >= 0.43) {
          move.released = true;
          if (move.kind === 'case') throwSuitcase(player, move, enemies);
          else if (move.kind === 'gas') blastGas(player, move, enemies);
          else if (move.kind === 'gold-slam') releaseGoldSlam(player, move, enemies);
          else if (move.kind === 'summon-squad') releaseSummonSquad(player, move);
          else setCashTrap(player);
        }
        if (player.stateTimer >= player.stateDuration) {
          player._vinhTam.move = null;
          player.facing = move.facing;
          player.setState('idle');
        }
        return true;
      },
      render: renderObjects,
      renderGround: renderCaseMarkers
    },

    ultimateRuntime: {
      type: 'vinhtam',
      cinematic: { title: 'TRIỆU VINH TÂM', ult: 'TRIỆU HỒI TRỰC THĂNG', color: '#ffd700',
        accent: '#9d303d', style: 'lightning', duration: 1.15 },
      execute(player, state, dt, enemies, { p }) {
        if (!player._ultInit && p >= 0.3) {
          player._ultInit = true;
          if (isSantaNoelSkin(player)) {
            window.effectManager?.triggerNoelSantaBackdrop?.(2.8);
          }
          const target = findTarget(player, enemies);
          const targetX = target ? target.x : player.x + player.facing * 230;
          const y = target ? target.y : player.y;
          const startX = targetX - player.facing * 560;
          player._vinhTam.objects.push({ kind: 'helicopter', x: startX, startX, targetX, y,
            age: 0, duration: 1.55, height: 330, facing: player.facing, dropped: 0 });
        }
        if (player.stateTimer >= player.stateDuration) player.setState('idle');
      }
    }
  });
})();
