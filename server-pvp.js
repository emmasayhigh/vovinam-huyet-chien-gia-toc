const ATTACK_STATE = /^(?:punch_|kick_|attack_|ultimate_|wp_|boss_|counter_.*_strike|uppercut$|elbow_strike$|hook_run$|flying_kick$|air_punch$|scissor_grab$)/;
const FRESH_POSE_MS = 620;
const SPECIAL_POSE_MS = 1450;
const VINHTAM_OBJ_TTL_MS = 1600;
const fs = require('fs');
const path = require('path');

const MAX_DAMAGE_PER_SECOND = 850;
// Đòn đơn thường (đấm/đá/phản đòn): tối đa 6 hit/giây; chiêu nhiều nhịp (tuyệt kỹ, vật thể Vinh Tâm, passive bypass): 12 hit/giây
const MAX_HITS_PER_SECOND = 6;
const MAX_MULTIHIT_PER_SECOND = 12;
const MAX_HIT_DAMAGE = 600;
const MAX_MELEE_X = 215;
const MAX_MELEE_Y = 92;
const MAX_MELEE_Z = 170;
const MOVE_SPEED_X_PER_SEC = 720;
const MOVE_SPEED_Y_PER_SEC = 420;
const MOVE_BURST_X = 260;
const MOVE_BURST_Y = 140;
// Giãn cách tối thiểu giữa 2 đòn đơn liên tiếp của cùng một đấu sĩ (đòn nhẹ / đòn nặng-phản đòn-hất ngã)
const MIN_HIT_INTERVAL_MS = 90;
const MIN_HEAVY_HIT_INTERVAL_MS = 200;
const VINHTAM_KINDS = new Set(['case', 'large-case', 'small-case', 'car', 'cash-trap', 'gas-cloud']);

// HP chuẩn của từng nhân vật được đọc TRỰC TIẾP từ combat.hp trong js/entities/characters/*.js
// (cùng nguồn mà client dùng: PlayerBase.setCharacter -> this.maxHp = combat.hp || 1000), không dùng bảng viết tay.
const CHAR_ID_ALIASES = { danempho: 'nghi', linhhao: 'danhthuan' };
const DEFAULT_PLAYER_MAX_HP = 1000;
let charMaxHpTable = null;

function parseHpExpression(raw) {
  const text = String(raw || '').trim();
  if (!/^[0-9.]+(\s*\*\s*[0-9.]+)*$/.test(text)) return null;
  const value = text.split('*').reduce((acc, part) => acc * Number(part), 1);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

function loadCharacterMaxHpTable(charactersDir = path.join(__dirname, 'js', 'entities', 'characters')) {
  const table = {};
  let files = [];
  try { files = fs.readdirSync(charactersDir).filter((f) => f.endsWith('.js')); } catch (_) { return table; }
  for (const file of files) {
    let src = '';
    try { src = fs.readFileSync(path.join(charactersDir, file), 'utf8'); } catch (_) { continue; }
    const id = (src.match(/register\(\{\s*[\s\S]{0,80}?\bid:\s*'([a-z0-9_]+)'/) || [])[1];
    const hpRaw = (src.match(/combat:\s*\{[^}]*?\bhp:\s*([0-9.*\s]+?)\s*,/) || [])[1];
    const hp = parseHpExpression(hpRaw);
    if (id && hp) table[id] = hp;
  }
  return table;
}

function getAuthoritativeMaxHp(charId) {
  if (!charMaxHpTable) charMaxHpTable = loadCharacterMaxHpTable();
  let cid = String(charId || 'nghi').trim().toLowerCase();
  if (CHAR_ID_ALIASES[cid]) cid = CHAR_ID_ALIASES[cid];
  return charMaxHpTable[cid] || DEFAULT_PLAYER_MAX_HP;
}

function resolveAuthoritativeMoveProfile(attackState, isVinhTam, hasActiveVinhTamObj) {
  const st = String(attackState || '');
  if (st.startsWith('ultimate_')) return { weight: 'ultimate', cap: 340, isMultiHit: true };
  if (st.startsWith('counter_') || /^(kick_roundhouse|kick_sweep|uppercut|flying_kick|wk|boss_bash|boss_slam)$/.test(st)) {
    return { weight: 'heavy', cap: 240, isMultiHit: false };
  }
  if (isVinhTam && hasActiveVinhTamObj) return { weight: 'light', cap: 180, isMultiHit: true };
  return { weight: 'light', cap: 135, isMultiHit: false };
}

function rememberPose(round, slot, state, now) {
  if (!state || ![state.x, state.y, state.z ?? 0].every(Number.isFinite)) return false;
  const player = round[slot];
  if (!player) return false;
  if (Number.isFinite(state.seq)) {
    if (state.seq <= (player.lastStateSeq || 0)) return false;
    player.lastStateSeq = state.seq;
  }

  let x = Math.max(-50, Math.min(3200, state.x));
  let y = Math.max(460, Math.min(720, state.y));
  const z = Math.max(-450, Math.min(60, state.z || 0));

  // Chống teleport cả 1 gói lẫn micro-step liên tiếp nhanh bằng Token Bucket theo thời gian thực
  const prev = player.pose;
  if (prev && now >= prev.at && (now - prev.at) < 2500) {
    const dtSec = Math.max(0, (now - prev.at) / 1000);
    const maxBudgetX = (player.pullAllowUntil && now <= player.pullAllowUntil) ? 560 : MOVE_BURST_X;
    player.moveBudgetX = Math.min(maxBudgetX, (player.moveBudgetX ?? MOVE_BURST_X) + dtSec * MOVE_SPEED_X_PER_SEC);
    player.moveBudgetY = Math.min(MOVE_BURST_Y, (player.moveBudgetY ?? MOVE_BURST_Y) + dtSec * MOVE_SPEED_Y_PER_SEC);

    const dx = x - prev.x;
    const absDx = Math.abs(dx);
    if (absDx > player.moveBudgetX) {
      x = prev.x + Math.sign(dx) * player.moveBudgetX;
      player.moveBudgetX = 0;
    } else {
      player.moveBudgetX = Math.max(0, player.moveBudgetX - absDx);
    }

    const dy = y - prev.y;
    const absDy = Math.abs(dy);
    if (absDy > player.moveBudgetY) {
      y = prev.y + Math.sign(dy) * player.moveBudgetY;
      player.moveBudgetY = 0;
    } else {
      player.moveBudgetY = Math.max(0, player.moveBudgetY - absDy);
    }
  } else {
    player.moveBudgetX = MOVE_BURST_X;
    player.moveBudgetY = MOVE_BURST_Y;
  }

  const visuals = Array.isArray(state.vinhTamVisuals) ? state.vinhTamVisuals.slice(0, 24) : [];
  const pose = {
    x, y, z, at: now,
    state: typeof state.state === 'string' ? state.state.slice(0, 48) : '',
    visuals
  };
  player.pose = pose;
  player.poseHistory = (player.poseHistory || []).filter(p => now - p.at <= 650).slice(-11);
  player.poseHistory.push({ x, y, z, state: pose.state, at: now });

  if (ATTACK_STATE.test(pose.state)) player.attack = pose;

  if (visuals.length > 0) {
    player.vinhTamObjects = (player.vinhTamObjects || []).filter(o => now - o.at <= VINHTAM_OBJ_TTL_MS).slice(-24);
    for (const obj of visuals) {
      if (!obj || !VINHTAM_KINDS.has(obj.kind) || !Number.isFinite(obj.x) || !Number.isFinite(obj.y)) continue;
      player.vinhTamObjects.push({
        kind: obj.kind,
        x: obj.x,
        y: obj.y,
        facing: obj.facing === -1 ? -1 : 1,
        vx: obj.kind === 'case' ? (obj.facing === -1 ? -420 : 420) : 0,
        at: now
      });
    }
  }
  return true;
}

function rememberProjectile(round, slot, event, now) {
  const player = round[slot];
  const pose = player?.pose;
  if (!player || !event) return;
  if (event.kind === 'vinhtam_obj') {
    if (!VINHTAM_KINDS.has(event.objKind) || !Number.isFinite(event.x) || !Number.isFinite(event.y)) return;
    if (pose && now - pose.at <= FRESH_POSE_MS) {
      const maxOriginDist = (event.objKind === 'car' || event.objKind === 'small-case') ? 520 : 240;
      if (Math.abs(event.x - pose.x) > maxOriginDist || Math.abs(event.y - pose.y) > 170) return;
    }
    player.vinhTamObjects = (player.vinhTamObjects || []).filter(o => now - o.at <= VINHTAM_OBJ_TTL_MS).slice(-24);
    player.vinhTamObjects.push({
      kind: event.objKind,
      x: event.x,
      y: event.y,
      facing: event.facing === -1 ? -1 : 1,
      vx: Number.isFinite(event.vx) ? Math.max(-1000, Math.min(1000, event.vx)) : 0,
      at: now
    });
    return;
  }
  if (event.kind !== 'projectile' || !pose || now - pose.at > FRESH_POSE_MS) return;
  if (![event.x, event.y, event.vx, event.vy ?? 0].every(Number.isFinite) || Math.abs(event.x - pose.x) > 190 ||
      Math.abs(event.y - pose.y) > 160 || Math.abs(event.vx) > 1600 || Math.abs(event.vy || 0) > 1000) return;
  player.projectiles = player.projectiles.filter(p => now - p.at < 1800).slice(-7);
  player.projectiles.push({ x: event.x, y: event.y, vx: event.vx, vy: event.vy || 0, at: now });
}

function newContactTracker() {
  return Object.fromEntries([1, 2].map(slot => [slot, {
    pose: null,
    poseHistory: [],
    attack: null,
    moveBudgetX: MOVE_BURST_X,
    moveBudgetY: MOVE_BURST_Y,
    recentDamage: [],
    projectiles: [],
    vinhTamObjects: [],
    lastDamageAt: -Infinity,
    lastDebuffAt: -Infinity,
    lastStateSeq: 0,
    lastSeq: 0,
    seenSeqs: new Set(),
    lastPacket: null
  }]));
}

function getCandidateTargetPoses(enemy, now) {
  const out = [];
  if (enemy?.pose && now - enemy.pose.at <= FRESH_POSE_MS) out.push(enemy.pose);
  if (Array.isArray(enemy?.poseHistory)) {
    for (let i = enemy.poseHistory.length - 1; i >= 0; i--) {
      const p = enemy.poseHistory[i];
      if (p && now - p.at <= 360) out.push(p);
    }
  }
  return out;
}

function canContact(player, enemy, now, isVinhTam) {
  const pose = player.pose;
  const targets = getCandidateTargetPoses(enemy, now);
  if (!pose || targets.length === 0 || now - pose.at > FRESH_POSE_MS) return false;
  const attack = player.attack;

  for (const target of targets) {
    if (attack && now - attack.at <= FRESH_POSE_MS &&
        Math.abs(attack.x - target.x) <= MAX_MELEE_X &&
        Math.abs(attack.y - target.y) <= MAX_MELEE_Y &&
        Math.abs(attack.z - target.z) <= MAX_MELEE_Z) {
      return true;
    }
    if (attack?.state.startsWith('ultimate_') && now - attack.at <= SPECIAL_POSE_MS &&
        Math.abs(attack.x - target.x) <= 560 && Math.abs(attack.y - target.y) <= 155) {
      return true;
    }
    if (isVinhTam) {
      if (pose.visuals.some(object => VINHTAM_KINDS.has(object?.kind) &&
          Number.isFinite(object.x) && Number.isFinite(object.y) &&
          Math.abs(object.x - target.x) <= 165 && Math.abs(object.y - target.y) <= 115)) {
        return true;
      }
      if ((player.vinhTamObjects || []).some(obj => {
        const elapsed = Math.max(0, (now - obj.at) / 1000);
        if (elapsed > VINHTAM_OBJ_TTL_MS / 1000) return false;
        const projX = obj.x + (obj.vx || 0) * Math.min(elapsed, 0.9);
        const hitX = Math.min(Math.abs(obj.x - target.x), Math.abs(projX - target.x));
        return hitX <= 175 && Math.abs(obj.y - target.y) <= 115;
      })) {
        return true;
      }
    }
    if (player.projectiles.some(projectile => {
      const elapsed = Math.max(0, (now - projectile.at) / 1000);
      return elapsed <= 1.8 &&
        Math.abs(projectile.x + elapsed * projectile.vx - target.x) <= 195 &&
        Math.abs(projectile.y + elapsed * projectile.vy - target.y) <= 115;
    })) {
      return true;
    }
  }
  return false;
}

function validateContact(round, slot, message, now, isVinhTam) {
  const player = round[slot];
  const enemy = round[slot === 1 ? 2 : 1];
  if (!player || !enemy || !Number.isFinite(message.damage) || message.damage < 0) return { reason: 'invalid_hit' };
  if (message.damage === 0) {
    const hasPull = Number.isFinite(message.pullToX);
    if (now - player.lastDamageAt > 850 || (!message.debuffs && !hasPull)) return { reason: 'invalid_hit' };
    if (message.debuffs && now - player.lastDebuffAt < 160 && !hasPull) return { reason: 'invalid_hit' };
    const debuffs = {};
    if (message.debuffs) {
      for (const [id, limit] of Object.entries({ bleedTimer: 5, burnTimer: 5, chillTimer: 2.2, frozenTimer: 0.85, stunTimer: 0.85, armorBreakTimer: 4 })) {
        if (Number.isFinite(message.debuffs[id]) && message.debuffs[id] > 0) debuffs[id] = Math.min(limit, message.debuffs[id]);
      }
    }
    const packet = { type: 'pvp_hit', epoch: message.epoch, damage: 0, fromSlot: slot };
    if (Object.keys(debuffs).length) {
      player.lastDebuffAt = now;
      packet.debuffs = debuffs;
    }
    if (hasPull && player.pose) {
      const validPullX = Math.max(-50, Math.min(3200, Math.max(player.pose.x - 260, Math.min(player.pose.x + 260, Math.round(message.pullToX)))));
      packet.pullToX = validPullX;
      enemy.pullAllowUntil = now + 1000;
      enemy.moveBudgetX = Math.max(enemy.moveBudgetX || 0, 560);
    }
    if (!packet.debuffs && !Number.isFinite(packet.pullToX)) return { reason: 'invalid_hit' };
    return { packet };
  }
  if (!Number.isSafeInteger(message.hitSeq) || message.hitSeq <= 0 || message.damage > MAX_HIT_DAMAGE) return { reason: 'invalid_hit' };
  if (message.hitSeq === player.lastSeq && now - player.lastDamageAt < 1300) {
    return { packet: player.lastPacket, isRetry: true };
  }
  // Từ chối mọi hitSeq nhỏ hơn hoặc bằng lastSeq (chống lọt hitSeq thấp hơn chưa từng dùng)
  if (message.hitSeq <= player.lastSeq || (player.seenSeqs && player.seenSeqs.has(message.hitSeq))) {
    return { reason: 'dup' };
  }
  const hasPull = Number.isFinite(message.pullToX);
  const canPullContact = hasPull && player.pose && (now - player.pose.at <= FRESH_POSE_MS) &&
    getCandidateTargetPoses(enemy, now).some(t => Math.abs(player.pose.x - t.x) <= 410 && Math.abs(player.pose.y - t.y) <= 120);
  const recentContact = now - player.lastDamageAt <= 450;
  if (!canContact(player, enemy, now, isVinhTam) && !canPullContact && !(message.bypassInvincible === true && recentContact)) return { reason: 'out_of_range' };
  if (message.bypassInvincible === true && !recentContact && !canPullContact && !player.attack?.state.startsWith('ultimate_')) return { reason: 'invalid_hit' };

  const hasActiveVinhTamObj = isVinhTam && (
    ((player.pose?.visuals?.length || 0) > 0) ||
    (player.vinhTamObjects || []).some(o => now - o.at <= VINHTAM_OBJ_TTL_MS)
  );
  const attackState = String(player.attack?.state || '');
  const profile = resolveAuthoritativeMoveProfile(attackState, isVinhTam, hasActiveVinhTamObj);
  const moveCap = (message.bypassInvincible === true && recentContact && profile.weight !== 'ultimate')
    ? Math.min(profile.cap, 85)
    : profile.cap;
  const cappedDamage = Math.min(Math.round(message.damage), moveCap);

  // Đòn nhiều nhịp hợp lệ (tuyệt kỹ, vật thể Vinh Tâm, passive bypass) được miễn giãn cách tối thiểu nhưng vẫn chịu trần sát thương/giây & 12 hit/giây
  const isMultiHit = message.bypassInvincible === true || profile.isMultiHit;
  const isHeavy = profile.weight === 'heavy';
  if (!isMultiHit) {
    const minGap = isHeavy ? MIN_HEAVY_HIT_INTERVAL_MS : MIN_HIT_INTERVAL_MS;
    if ((now - player.lastDamageAt) < minGap) return { reason: 'rate_limit' };
  }

  player.recentDamage = player.recentDamage.filter(hit => now - hit.at < 1000);
  const hitCap = isMultiHit ? MAX_MULTIHIT_PER_SECOND : MAX_HITS_PER_SECOND;
  if (player.recentDamage.reduce((total, hit) => total + hit.damage, 0) + cappedDamage > MAX_DAMAGE_PER_SECOND ||
      player.recentDamage.length >= hitCap) return { reason: 'rate_limit' };
  const packet = {
    type: 'pvp_hit', epoch: message.epoch, hitSeq: message.hitSeq, damage: cappedDamage, fromSlot: slot,
    knockbackX: Math.max(-48, Math.min(48, Number(message.knockbackX) || 0)), isKnockdown: message.isKnockdown === true,
    weight: profile.weight,
    unblockable: message.unblockable === true, bypassInvincible: message.bypassInvincible === true,
    attackerState: attackState
  };
  if (hasPull && player.pose) {
    const validPullX = Math.max(-50, Math.min(3200, Math.max(player.pose.x - 260, Math.min(player.pose.x + 260, Math.round(message.pullToX)))));
    packet.pullToX = validPullX;
    enemy.pullAllowUntil = now + 1000;
    enemy.moveBudgetX = Math.max(enemy.moveBudgetX || 0, 560);
  }
  player.recentDamage.push({ at: now, damage: packet.damage });
  player.lastDamageAt = now;
  player.lastSeq = Math.max(player.lastSeq || 0, message.hitSeq);
  if (player.seenSeqs) {
    player.seenSeqs.add(message.hitSeq);
    if (player.seenSeqs.size > 128) {
      const oldest = player.seenSeqs.values().next().value;
      player.seenSeqs.delete(oldest);
    }
  }
  player.lastPacket = packet;
  return { packet };
}

function resolvePvpHitAck(round, defenderSlot, authSlot, pendingHit, ackMsg, now) {
  const maxHp = authSlot?.maxHp || 1000;
  const curHp = (authSlot && Number.isFinite(authSlot.hp)) ? authSlot.hp : maxHp;
  const clientNewHp = Number.isFinite(ackMsg?.newHp)
    ? Math.max(0, Math.min(maxHp, Math.round(ackMsg.newHp)))
    : curHp;

  if (!pendingHit || !(pendingHit.damage > 0)) {
    const finalHp = Math.min(curHp, clientNewHp);
    if (authSlot) authSlot.hp = finalHp;
    return { newHp: finalHp, isDead: finalHp === 0 };
  }

  const def = round && round[defenderSlot];
  const poses = [];
  if (def?.pose && now - def.pose.at <= 650) poses.push(def.pose);
  if (Array.isArray(def?.poseHistory)) {
    for (let i = def.poseHistory.length - 1; i >= 0; i--) {
      const p = def.poseHistory[i];
      if (p && now - p.at <= 650) poses.push(p);
    }
  }
  const hadDodge = poses.some(p => p.state === 'dodge' || p.state === 'knockdown' || p.state === 'getup');
  const hadCounter = poses.some(p => p.state === 'counter_hand_prep' || p.state === 'counter_leg_prep' ||
    p.state === 'counter_hand_strike' || p.state === 'counter_leg_strike');
  const hadGuard = poses.some(p => p.state === 'guard');

  let minRequiredDmg = Math.max(1, Math.round(pendingHit.damage * 0.65));
  if (ackMsg?.reason === 'dodge' && hadDodge && !pendingHit.bypassInvincible) {
    minRequiredDmg = 0;
  } else if (ackMsg?.reason === 'counter' && hadCounter && !pendingHit.bypassInvincible) {
    minRequiredDmg = 0;
  } else if (ackMsg?.reason === 'blocked' && hadGuard && !pendingHit.unblockable) {
    minRequiredDmg = Math.max(1, Math.round(pendingHit.damage * 0.2));
  }

  const maxAllowedHp = Math.max(0, curHp - minRequiredDmg);
  const finalHp = Math.max(0, Math.min(maxAllowedHp, clientNewHp));
  if (authSlot) authSlot.hp = finalHp;
  return { newHp: finalHp, isDead: finalHp === 0 };
}

// ===========================================================================
// CO-OP / RAID: SỔ CÁI SÁT THƯƠNG THẨM QUYỀN PHÍA SERVER
// Server không mô phỏng AI/hitbox, nhưng KHÔNG tin tiến độ quái do Host báo: mọi lần HP quái giảm đều phải
// "trả" bằng ngân sách sát thương tối đa mà 2 đấu sĩ có thể gây ra theo thời gian thực (token bucket) VÀ
// hoạt động chiến đấu thực sự (tư thế đánh cận địch / coop_hit_enemy / projectile).
// ===========================================================================
const COOP_LEDGER_DEFAULTS = {
  maxDps: 1200,          // sát thương/giây tối đa bền vững của cả đội (2 người)
  burst: 2400,           // dự trữ bùng nổ (tuyệt kỹ, AoE nhiều mục tiêu)
  healBurst: 150,        // HP quái được phép hồi tức thời mỗi lần đồng bộ (medic...)
  healPerSec: 120,
  bossHpFloor: 400,      // boss thật luôn >= 400 HP (raid.js sàn 400); chặn khai maxHp=1 để chết tức thì
  bossMinFightMs: 4000,  // thời gian giao chiến tối thiểu với boss trước khi chấp nhận hạ gục
  minCreditRatio: 0.85,  // phần HP boss phải được "ghi có" qua sổ cái trước khi xác nhận hạ gục
  minNonBossCredit: 40,  // màn không boss: tổng sát thương tối thiểu đã ghi có
  victoryPendingMs: 25000
};

function newCoopState(overrides = {}) {
  const cfg = { ...COOP_LEDGER_DEFAULTS, ...overrides };
  const now = Date.now();
  return {
    cfg,
    startedAt: now,
    lastSyncSeq: 0,
    syncCount: 0,
    seenHitSeqs: new Set(),
    ledger: new Map(),
    budget: cfg.burst,
    budgetAt: now,
    actionAllowance: 0,
    attackActions: 0,
    playerPoses: {},
    lastAttackSig: {},
    totalCredited: 0,
    bossFirstAt: null,
    lastAliveCount: 0,
    lastSyncAt: 0,
    clearedSynced: false,
    victoryReq: null,
    ended: false
  };
}

function recordCoopCombatAction(cs, slot, payload, now, kind = 'state') {
  if (!cs || !payload) return;
  const cfg = cs.cfg;
  if (kind === 'coop_hit') {
    const dmg = Math.min(260, Math.max(20, Math.round(Number(payload.damage) || 60)));
    cs.actionAllowance = Math.min(cfg.burst, cs.actionAllowance + dmg);
    cs.attackActions += 1;
    return;
  }
  if (kind === 'vfx') {
    if (cs.ledger.size === 0) return;
    if (payload.kind === 'projectile' || payload.kind === 'vinhtam_obj') {
      cs.actionAllowance = Math.min(cfg.burst, cs.actionAllowance + 160);
      cs.attackActions += 1;
    }
    return;
  }
  const st = payload.state;
  if (!st || !Number.isFinite(st.x) || !Number.isFinite(st.y)) return;
  const poseState = typeof st.state === 'string' ? st.state.slice(0, 48) : '';
  cs.playerPoses[slot] = { x: st.x, y: st.y, state: poseState, at: now };
  if (!ATTACK_STATE.test(poseState)) return;
  const prev = cs.lastAttackSig[slot];
  if (prev && prev.state === poseState && (now - prev.at) < 180) return;
  cs.lastAttackSig[slot] = { state: poseState, at: now };
  if (cs.ledger.size === 0) return;
  const isUlt = poseState.startsWith('ultimate_');
  const maxRange = isUlt ? 720 : 480;
  let nearLive = false;
  for (const rec of cs.ledger.values()) {
    if (rec.hp <= 0) continue;
    if (!Number.isFinite(rec.x) || Math.hypot(rec.x - st.x, ((rec.y ?? 580) - st.y) * 1.4) <= maxRange) {
      nearLive = true;
      break;
    }
  }
  if (!nearLive) return;
  cs.actionAllowance = Math.min(cfg.burst, cs.actionAllowance + (isUlt ? 420 : 220));
  cs.attackActions += 1;
}

function reconcileCoopEnemies(cs, enemies, now, cleared) {
  if (!cs || !Array.isArray(enemies)) return;
  const cfg = cs.cfg;
  const dtSec = Math.max(0, Math.min(2, (now - cs.budgetAt) / 1000));
  cs.budget = Math.min(cfg.burst, cs.budget + dtSec * cfg.maxDps);
  cs.budgetAt = now;
  let alive = 0;
  for (const e of enemies) {
    if (!e || typeof e.netId !== 'string' || !Number.isFinite(Number(e.maxHp)) || Number(e.maxHp) <= 0) continue;
    const claimedMax = Math.max(1, Math.min(200000, Math.round(Number(e.maxHp))));
    const claimedHp = (e.isDead === true || !Number.isFinite(Number(e.hp)))
      ? 0 : Math.max(0, Math.min(claimedMax, Math.round(Number(e.hp))));
    const ex = Number.isFinite(Number(e.x)) ? Number(e.x) : null;
    const ey = Number.isFinite(Number(e.y)) ? Number(e.y) : null;
    let rec = cs.ledger.get(e.netId);
    if (!rec) {
      const isBoss = e.isBoss === true;
      rec = {
        isBoss,
        x: ex,
        y: ey,
        maxHp: isBoss ? Math.max(claimedMax, cfg.bossHpFloor) : claimedMax,
        startHp: isBoss ? Math.max(claimedMax, cfg.bossHpFloor) : claimedHp,
        hp: (isBoss && claimedMax < cfg.bossHpFloor) ? cfg.bossHpFloor : claimedHp,
        credited: 0,
        lastAt: now
      };
      cs.ledger.set(e.netId, rec);
      if (isBoss && cs.bossFirstAt === null) cs.bossFirstAt = now;
    } else {
      const enemyDt = Math.max(0, Math.min(2, (now - rec.lastAt) / 1000));
      rec.lastAt = now;
      if (ex !== null) rec.x = ex;
      if (ey !== null) rec.y = ey;
      if (claimedHp < rec.hp) {
        const drop = rec.hp - claimedHp;
        const allow = Math.min(drop, Math.floor(cs.budget), Math.floor(cs.actionAllowance));
        cs.budget -= allow;
        cs.actionAllowance = Math.max(0, cs.actionAllowance - allow);
        rec.hp -= allow;
        rec.credited += allow;
        cs.totalCredited += allow;
      } else if (claimedHp > rec.hp) {
        rec.hp = Math.min(rec.maxHp, rec.hp + Math.min(claimedHp - rec.hp, cfg.healBurst + cfg.healPerSec * enemyDt));
      }
    }
    e.hp = rec.hp;
    e.isDead = rec.hp <= 0;
    if (rec.hp > 0) alive++;
  }
  cs.lastAliveCount = alive;
  cs.lastSyncAt = now;
  if (cleared === true && alive === 0) cs.clearedSynced = true;
}

function evaluateCoopVictory(cs, now) {
  if (!cs || cs.ledger.size === 0) return { ok: false, reason: 'no_enemies_seen' };
  if ((cs.attackActions || 0) <= 0) return { ok: false, reason: 'no_combat_actions' };
  const cfg = cs.cfg;
  const bosses = [...cs.ledger.values()].filter((r) => r.isBoss);
  if (bosses.length > 0) {
    for (const boss of bosses) {
      if (boss.hp > 0) return { ok: false, reason: 'boss_alive' };
      if (boss.credited < cfg.minCreditRatio * boss.startHp) return { ok: false, reason: 'boss_credit_insufficient' };
    }
    if (cs.bossFirstAt === null || now - cs.bossFirstAt < cfg.bossMinFightMs) return { ok: false, reason: 'boss_fight_too_short' };
    if (cs.lastAliveCount > 0) return { ok: false, reason: 'enemies_alive' };
    return { ok: true };
  }
  if (!cs.clearedSynced || cs.lastAliveCount > 0) return { ok: false, reason: 'not_cleared' };
  if (cs.totalCredited < cfg.minNonBossCredit) return { ok: false, reason: 'credit_insufficient' };
  return { ok: true };
}

module.exports = {
  newContactTracker, rememberPose, rememberProjectile, validateContact, resolvePvpHitAck,
  getAuthoritativeMaxHp, loadCharacterMaxHpTable, newCoopState, recordCoopCombatAction, reconcileCoopEnemies, evaluateCoopVictory, COOP_LEDGER_DEFAULTS
};
