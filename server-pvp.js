const ATTACK_STATE = /^(?:punch_|kick_|attack_|ultimate_|wp_|boss_|counter_.*_strike|uppercut$|elbow_strike$|hook_run$|flying_kick$|air_punch$|scissor_grab$)/;
const FRESH_POSE_MS = 680;
const SPECIAL_POSE_MS = 1450;
const MAX_DAMAGE_PER_SECOND = 1200;
const MAX_HIT_DAMAGE = 600;

function rememberPose(round, slot, state, now) {
  if (!state || ![state.x, state.y, state.z ?? 0].every(Number.isFinite)) return;
  const player = round[slot];
  if (!player) return;
  const pose = { x: state.x, y: state.y, z: state.z || 0, at: now,
    state: typeof state.state === 'string' ? state.state.slice(0, 48) : '',
    visuals: Array.isArray(state.vinhTamVisuals) ? state.vinhTamVisuals.slice(0, 24) : [] };
  player.pose = pose;
  if (ATTACK_STATE.test(pose.state)) player.attack = pose;
}

function rememberProjectile(round, slot, event, now) {
  const player = round[slot];
  const pose = player?.pose;
  if (event.kind !== 'projectile' || !pose || now - pose.at > FRESH_POSE_MS) return;
  if (![event.x, event.y, event.vx, event.vy ?? 0].every(Number.isFinite) || Math.abs(event.x - pose.x) > 190 ||
      Math.abs(event.y - pose.y) > 160 || Math.abs(event.vx) > 1600 || Math.abs(event.vy || 0) > 1000) return;
  player.projectiles = player.projectiles.filter(p => now - p.at < 1800).slice(-7);
  player.projectiles.push({ x: event.x, y: event.y, vx: event.vx, vy: event.vy || 0, at: now });
}

function newContactTracker() {
  return Object.fromEntries([1, 2].map(slot => [slot, {
    recentDamage: [], projectiles: [], lastDamageAt: -Infinity, lastDebuffAt: -Infinity, lastSeq: 0, lastPacket: null
  }]));
}

function canContact(player, target, now, isVinhTam) {
  const pose = player.pose;
  if (!pose || !target || now - target.at > FRESH_POSE_MS || now - pose.at > FRESH_POSE_MS) return false;
  const attack = player.attack;
  if (attack && now - attack.at <= FRESH_POSE_MS && Math.abs(attack.x - target.x) <= 285 &&
      Math.abs(attack.y - target.y) <= 115 && Math.abs(attack.z - target.z) <= 190) return true;
  if (attack?.state.startsWith('ultimate_') && now - attack.at <= SPECIAL_POSE_MS && Math.abs(attack.y - target.y) <= 160) return true;
  if (isVinhTam && pose.visuals.some(object => ['case', 'large-case', 'small-case', 'car', 'cash-trap'].includes(object?.kind) &&
      Number.isFinite(object.x) && Number.isFinite(object.y) && Math.abs(object.x - target.x) <= 145 && Math.abs(object.y - target.y) <= 115)) return true;
  return player.projectiles.some(projectile => {
    const elapsed = (now - projectile.at) / 1000;
    return elapsed <= 1.8 && Math.abs(projectile.x + elapsed * projectile.vx - target.x) <= 210 &&
      Math.abs(projectile.y + elapsed * projectile.vy - target.y) <= 125;
  });
}

function validateContact(round, slot, message, now, isVinhTam) {
  const player = round[slot];
  const enemy = round[slot === 1 ? 2 : 1];
  if (!player || !enemy || !Number.isFinite(message.damage) || message.damage < 0) return { reason: 'invalid_hit' };
  if (message.damage === 0) {
    if (now - player.lastDamageAt > 850 || now - player.lastDebuffAt < 160 || !message.debuffs) return { reason: 'invalid_hit' };
    const debuffs = {};
    for (const [id, limit] of Object.entries({ bleedTimer: 5, burnTimer: 5, chillTimer: 2.2, frozenTimer: 0.85, stunTimer: 0.85, armorBreakTimer: 4 })) {
      if (Number.isFinite(message.debuffs[id]) && message.debuffs[id] > 0) debuffs[id] = Math.min(limit, message.debuffs[id]);
    }
    if (!Object.keys(debuffs).length) return { reason: 'invalid_hit' };
    player.lastDebuffAt = now;
    return { packet: { type: 'pvp_hit', epoch: message.epoch, damage: 0, debuffs, fromSlot: slot } };
  }
  if (!Number.isSafeInteger(message.hitSeq) || message.hitSeq <= 0 || message.damage > MAX_HIT_DAMAGE) return { reason: 'invalid_hit' };
  if (message.hitSeq <= player.lastSeq) {
    return message.hitSeq === player.lastSeq && now - player.lastDamageAt < 1300
      ? { packet: player.lastPacket } : { reason: 'dup' };
  }
  const recentContact = now - player.lastDamageAt <= 450;
  if (!canContact(player, enemy.pose, now, isVinhTam) && !(message.bypassInvincible === true && recentContact)) return { reason: 'out_of_range' };
  if (message.bypassInvincible === true && !recentContact && !player.attack?.state.startsWith('ultimate_')) return { reason: 'invalid_hit' };
  player.recentDamage = player.recentDamage.filter(hit => now - hit.at < 1000);
  if (player.recentDamage.reduce((total, hit) => total + hit.damage, 0) + message.damage > MAX_DAMAGE_PER_SECOND ||
      player.recentDamage.length >= 12) return { reason: 'rate_limit' };
  const packet = {
    type: 'pvp_hit', epoch: message.epoch, hitSeq: message.hitSeq, damage: Math.round(message.damage), fromSlot: slot,
    knockbackX: Math.max(-48, Math.min(48, Number(message.knockbackX) || 0)), isKnockdown: message.isKnockdown === true,
    weight: ['light', 'medium', 'heavy', 'ultimate'].includes(message.weight) ? message.weight : 'light',
    unblockable: message.unblockable === true, bypassInvincible: message.bypassInvincible === true,
    attackerState: player.attack?.state || ''
  };
  player.recentDamage.push({ at: now, damage: packet.damage });
  player.lastDamageAt = now;
  player.lastSeq = message.hitSeq;
  player.lastPacket = packet;
  return { packet };
}

module.exports = { newContactTracker, rememberPose, rememberProjectile, validateContact };
