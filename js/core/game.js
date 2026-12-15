/**
 * VOVINAM: HUYET CHIEN GIA TOC
 * js/core/game.js - Entry point cua game engine + He thong Dau Online (1v1 PvP & 2P Co-op).
 *
 * Thu tu load bat buoc:
 *   js/core/gameBase.js
 *   js/core/gameWave.js
 *   js/core/gameCamera.js
 *   js/core/gameFlow.js
 *   js/core/gameStory.js
 *   js/core/gameRender.js
 *   js/core/game.js  (file nay)
 */

const VINH_TAM_VISUAL_KINDS = ['case', 'large-case', 'small-case', 'gas-cloud', 'cash-trap', 'helicopter', 'car'];
const VINH_TAM_VISUAL_FIELDS = ['x', 'y', 'height', 'age', 'duration', 'facing', 'startX', 'distance', 'endY', 'radius', 'roll', 'hue'];

function copyVinhTamVisuals(objects) {
  if (!Array.isArray(objects)) return [];
  return objects.slice(0, 24).flatMap(object => {
    if (!VINH_TAM_VISUAL_KINDS.includes(object?.kind)) return [];
    const visual = { kind: object.kind };
    for (const key of VINH_TAM_VISUAL_FIELDS) {
      visual[key] = Number.isFinite(object[key]) ? Math.max(-30000, Math.min(30000, object[key])) : 0;
    }
    visual.radius = Math.max(0, Math.min(250, visual.radius));
    visual.duration = Math.max(0.05, Math.min(5, visual.duration));
    visual.age = Math.max(0, Math.min(visual.duration, visual.age));
    visual.facing = visual.facing < 0 ? -1 : 1;
    return [visual];
  });
}

// ============================================================================
// REMOTE PLAYER (VÕ SĨ TỪ XA TRONG CHẾ ĐỘ ONLINE 1V1 PVP & 2P CO-OP)
// ============================================================================
class RemotePlayer extends (window.Player || Object) {
  constructor(x = 920, y = 580) {
    super(x, y);
    this.id = 'remote_player';
    this.type = 'remote_player';
    this.isRemotePlayer = true;
    this.displayName = 'Võ Sĩ Đối Thủ';
    this.netTargetX = x;
    this.netTargetY = y;
    this.netTargetZ = 0;
    this.netVx = 0;
    this.netVy = 0;
    this.netVz = 0;
    this.comboStep = 0;
    this._lastStateSeq = 0;
    this._seqRegressionCount = 0;
    this._optimisticHpLockTimer = 0;
    this._optimisticTargetHitSeq = 0;
    this._netRxAge = 0;
    this.maxGuardGauge = 100;
    this.guardGauge = 100;
    this.remoteFiends = [];
    this.width = this.width || 50;
    this.height = this.height || 100;
    this._lastSyncDebuffs = { bleed: 0, burn: 0, chill: 0, stun: 0, armorBreak: 0 };
  }

  setCharacter(charId, skinId = 'default') {
    const ui = window.uiManager;
    const origSetHud = ui && ui.setCharacterHUD;
    if (ui && origSetHud) ui.setCharacterHUD = () => {};
    try {
      if (typeof super.setCharacter === 'function') {
        super.setCharacter(charId);
      }
    } finally {
      if (ui && origSetHud) ui.setCharacterHUD = origSetHud;
    }
    this.id = 'remote_player';
    this.type = 'remote_player';
    this.isRemotePlayer = true;
    const resolvedSkin = skinId || 'default';
    this.equippedSkin = resolvedSkin;
    this.isVovinamSkin = (this.charId === 'nghi' ? resolvedSkin === 'default' : resolvedSkin === 'vovinam');
    this.vovinamSkin = (resolvedSkin === 'vovinam');
    this.namcheoSkin = (resolvedSkin === 'namcheo');
    this.namcheoV2Skin = (resolvedSkin === 'namcheo_v2');
    this.thanTrungSkin = (resolvedSkin === 'thantrung');
    this.choDoiNonSkin = (resolvedSkin === 'chodoinon');
    this.hoXamSkin = (resolvedSkin === 'hoxam');
    this.thuongLuongSkin = (resolvedSkin === 'thuongluong');
    this.sieuTromSkin = (resolvedSkin === 'sieutrom');
    this.nguTinhSkin = (resolvedSkin === 'ngutinh');
    this.quyDaXoaSkin = (resolvedSkin === 'quydaxoa');
    this.cyberpunkDaoTuSkin = (resolvedSkin === 'cyberpunk');
    if (window.CharacterRegistry) {
      const def = window.CharacterRegistry.get(this.charId);
      if (def && def.appearance && def.appearance.skins && def.appearance.skins[resolvedSkin] && def.appearance.skins[resolvedSkin].styleKey) {
        this.styleType = def.appearance.skins[resolvedSkin].styleKey;
      }
    }
    return this;
  }

  resetForMatch(x, y, facing, charId, skinId) {
    this.setCharacter(charId || 'bichlam', skinId || 'default');
    this.x = x;
    this.y = y;
    this.z = 0;
    this.netTargetX = x;
    this.netTargetY = y;
    this.netTargetZ = 0;
    this.facing = facing || -1;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.netVx = 0;
    this.netVy = 0;
    this.netVz = 0;
    this.comboStep = 0;
    this._lastStateSeq = 0;
    this._seqRegressionCount = 0;
    this._optimisticHpLockTimer = 0;
    this._optimisticTargetHitSeq = 0;
    this._netRxAge = 0;
    this.maxGuardGauge = 100;
    this.guardGauge = 100;
    this.remoteFiends = [];
    this.hp = this.maxHp;
    this.poise = this.maxPoise || 100;
    this.poiseBreakTimer = 0;
    this._poiseLockTimer = 0;
    this.energy = 0;
    this.stamina = this.maxStamina || 100;
    this.isDead = false;
    this.state = 'idle';
    this.stateTimer = 0;
    this.stateDuration = 0;
    this.animTime = 0;
    this.invincibleTimer = 0;
    this.bleedTimer = 0;
    this.burnTimer = 0;
    this.chillTimer = 0;
    this.stunTimer = 0;
    this.armorBreakTimer = 0;
    this._lastSyncDebuffs = { bleed: 0, burn: 0, chill: 0, stun: 0, armorBreak: 0 };
  }

  addEnergy(amount) {
    const safeAmt = (typeof amount === 'number' && Number.isFinite(amount)) ? amount : 0;
    const max = (typeof this.maxEnergy === 'number' && Number.isFinite(this.maxEnergy) && this.maxEnergy >= 0) ? this.maxEnergy : 100;
    this.maxEnergy = max;
    this.energy = Math.max(0, Math.min(max, (this.energy || 0) + safeAmt));
  }

  consumeEnergy(amount) {
    const safeAmt = (typeof amount === 'number' && Number.isFinite(amount)) ? amount : 0;
    this.energy = Math.max(0, (this.energy || 0) - safeAmt);
  }

  static isAttackStateName(state) {
    if (typeof state !== 'string') return false;
    return state.startsWith('punch_') || state.startsWith('kick_') || state.startsWith('attack_') ||
      state.startsWith('ultimate_') || state.startsWith('wp_') || state.startsWith('boss_') ||
      ['uppercut', 'elbow_strike', 'hook_run', 'flying_kick', 'air_punch', 'scissor_grab',
       'counter_hand_strike', 'counter_leg_strike'].includes(state);
  }

  getWorldBounds() {
    const mgr = window.onlineManager;
    const g = window.game;
    if (mgr && (mgr.mode === 'coop' || mgr.mode === 'raid')) {
      const stageW = (window.stageManager && window.stageManager.stageWidth) || 2600;
      const minX = (g && g.arenaLocked && Number.isFinite(g.arenaMinX)) ? (g.arenaMinX + 24) : 24;
      const maxX = (g && g.arenaLocked && Number.isFinite(g.arenaMaxX)) ? (g.arenaMaxX - 24) : (stageW - 24);
      return { minX, maxX: Math.max(minX + 100, maxX) };
    }
    return { minX: 78, maxX: 1202 };
  }

  _syncRemoteFiends(incomingFiends) {
    if (!Array.isArray(this.remoteFiends)) this.remoteFiends = [];
    const list = Array.isArray(incomingFiends) ? incomingFiends : [];
    const seenIds = new Set();
    const mgr = window.onlineManager;
    const em = window.effectManager;

    for (const rf of list) {
      if (!rf || !rf.id) continue;
      seenIds.add(rf.id);
      let existing = this.remoteFiends.find((f) => f && f.id === rf.id);
      if (!existing) {
        existing = {
          id: rf.id,
          x: Number(rf.x) || this.x || 0,
          y: Number(rf.y) || this.y || 580,
          _netTargetX: Number(rf.x) || this.x || 0,
          _netTargetY: Number(rf.y) || this.y || 580,
          facing: rf.facing >= 0 ? 1 : -1,
          life: Number(rf.life) || 4.5,
          maxLife: Number(rf.maxLife) || 4.5,
          slashTimer: rf.slash ? 0.28 : 0,
          summonKind: rf.summonKind || (this.equippedSkin === 'thantrung' ? 'crow' : 'imp'),
          seed: Math.random() * 10,
          _fromRemotePlayer: true
        };
        this.remoteFiends.push(existing);
        if (em && typeof em.createTaoistFiend === 'function') {
          const prevFlag = mgr ? mgr._applyingRemoteVfx : false;
          if (mgr) mgr._applyingRemoteVfx = true;
          try {
            em.createTaoistFiend(existing);
          } finally {
            if (mgr) mgr._applyingRemoteVfx = prevFlag;
          }
        }
      } else {
        if (Number.isFinite(rf.x)) existing._netTargetX = rf.x;
        if (Number.isFinite(rf.y)) existing._netTargetY = rf.y;
        if (rf.facing === 1 || rf.facing === -1) existing.facing = rf.facing;
        if (rf.summonKind) existing.summonKind = rf.summonKind;
        if (Number.isFinite(rf.life)) existing.life = Math.max(0.05, rf.life);
        if (Number.isFinite(rf.maxLife)) existing.maxLife = rf.maxLife;
        if (rf.slash) existing.slashTimer = Math.max(existing.slashTimer || 0, 0.26);
        if (existing.life > 0 && em && Array.isArray(em.skillProps) && typeof em.createTaoistFiend === 'function') {
          const hasProp = em.skillProps.some((sp) => sp && sp.kind === 'taoist_fiend' && sp.fiend === existing);
          if (!hasProp) {
            const prevFlag = mgr ? mgr._applyingRemoteVfx : false;
            if (mgr) mgr._applyingRemoteVfx = true;
            try {
              em.createTaoistFiend(existing);
            } finally {
              if (mgr) mgr._applyingRemoteVfx = prevFlag;
            }
          }
        }
      }
    }

    for (let i = this.remoteFiends.length - 1; i >= 0; i--) {
      const f = this.remoteFiends[i];
      if (!f || (f.id && !seenIds.has(f.id))) {
        if (f) f.life = 0;
        this.remoteFiends.splice(i, 1);
      }
    }
  }

  applyRemoteState(s) {
    if (!s || typeof s !== 'object') return;
    if (Number.isFinite(s.seq)) {
      if (this._lastStateSeq && s.seq <= this._lastStateSeq) {
        // Chỉ cho phép đồng bộ lại khi nhận >= 5 gói liên tiếp TĂNG DẦN (peer vừa reconnect khởi tạo lại seq từ 1)
        if (this._lastRegressedSeq && s.seq > this._lastRegressedSeq) {
          this._seqRegressionCount = (this._seqRegressionCount || 0) + 1;
        } else {
          this._seqRegressionCount = 1;
        }
        this._lastRegressedSeq = s.seq;
        if (this._seqRegressionCount < 5) return;
      }
      this._seqRegressionCount = 0;
      this._lastRegressedSeq = 0;
      this._lastStateSeq = s.seq;
    }
    this._netRxAge = 0;
    if (s.charId && (s.charId !== this.charId || (s.skinId || 'default') !== this.equippedSkin)) {
      this.setCharacter(s.charId, s.skinId || 'default');
    }
    this._remoteVinhTamVisuals = this.charId === 'vinhtam' ? copyVinhTamVisuals(s.vinhTamVisuals) : [];
    const prevGuardsById = new Map();
    if (Array.isArray(this._remoteVinhTamGuards)) {
      for (const pg of this._remoteVinhTamGuards) {
        if (pg && pg.id) prevGuardsById.set(pg.id, pg);
      }
    }
    this._remoteVinhTamGuards = (this.charId === 'vinhtam' && Array.isArray(s.vinhTamGuards))
      ? s.vinhTamGuards.slice(0, 5).map((g, idx) => {
          const gid = String(g.id || ('vtg_' + idx));
          const prev = prevGuardsById.get(gid);
          const optDead = !!(prev && prev.isDead && (prev._optimisticKillLock || 0) > 0);
          const incomingHp = optDead ? 0 : Math.max(0, Number(g.hp) || 0);
          return {
            id: gid,
            guardId: gid,
            isRemoteVinhTamGuard: true,
            isAlly: true,
            type: 'ally',
            x: Number(g.x) || 0,
            y: Number(g.y) || 580,
            z: 0,
            facing: g.facing === -1 ? -1 : 1,
            state: optDead ? 'knockdown' : (typeof g.state === 'string' ? g.state : 'idle'),
            animTime: this.animTime || 0,
            stateTimer: prev ? prev.stateTimer : 0.2,
            stateDuration: 0.5,
            styleType: g.styleType || 'enemy_guard',
            hp: incomingHp,
            maxHp: Math.max(1, Number(g.maxHp) || 500),
            isDead: optDead || incomingHp <= 0,
            invincibleTimer: prev ? (prev.invincibleTimer || 0) : 0,
            hitJitterTimer: prev ? (prev.hitJitterTimer || 0) : 0,
            _optimisticKillLock: prev ? (prev._optimisticKillLock || 0) : 0,
            takeDamage(amount, knockbackX = 0, isKnockdown = false) {
              if (this.isDead || this.invincibleTimer > 0) return;
              const rawDmg = Math.max(1, Math.min(250, Math.round(amount || 0)));
              this.hp = Math.max(0, (this.hp || 0) - rawDmg);
              if (this.hp <= 0) {
                this.isDead = true;
                this._optimisticKillLock = 0.6;
              }
              this.invincibleTimer = 0.24;
              this.hitJitterTimer = 0.14;
              this.state = (this.hp <= 0 || isKnockdown) ? 'knockdown' : 'hurt';
              if (window.effectManager) {
                if (typeof window.effectManager.createHitSparks === 'function') {
                  window.effectManager.createHitSparks(this.x, (this.y || 580) - 65, 8, !!isKnockdown);
                }
                if (typeof window.effectManager.addFloatingText === 'function') {
                  window.effectManager.addFloatingText(`-${rawDmg}`, this.x, (this.y || 580) - 120, isKnockdown ? 'crit' : 'normal');
                }
              }
              const mgr = window.onlineManager;
              if (mgr && mgr.isActive && mgr.mode === 'pvp') {
                mgr.send({
                  type: 'pvp_guard_hit',
                  epoch: mgr._matchEpoch || 1,
                  guardId: this.id,
                  damage: rawDmg,
                  knockbackX: Number(knockbackX) || 0,
                  isKnockdown: !!isKnockdown
                });
              }
            }
          };
        })
      : [];
    if (Number.isInteger(s.namCheoUltForm)) this._namCheoUltForm = s.namCheoUltForm;
    if (s.name) this.displayName = String(s.name).slice(0, 24);
    const keepPullLock = (this._pullLockTimer || 0) > 0 && Number.isFinite(this._pullTargetHitSeq) &&
      (!Number.isFinite(s.ackHitSeq) || s.ackHitSeq < this._pullTargetHitSeq);
    if (Number.isFinite(s.x) && !keepPullLock) this.netTargetX = s.x;
    if (Number.isFinite(s.y)) this.netTargetY = s.y;
    if (Number.isFinite(s.z)) this.netTargetZ = s.z;
    if (Number.isFinite(s.vx)) this.netVx = s.vx;
    if (Number.isFinite(s.vy)) this.netVy = s.vy;
    this.netVz = Number.isFinite(s.vz) ? s.vz : 0;
    if (Math.hypot((this.x || 0) - this.netTargetX, (this.y || 0) - this.netTargetY) > 460) {
      this.x = this.netTargetX;
      this.y = this.netTargetY;
      this.z = this.netTargetZ;
    }
    if (s.facing === 1 || s.facing === -1) this.facing = s.facing;
    if (typeof s.state === 'string') {
      const lockedInVictory = !!(window.onlineManager?._roundOver && (
        this.state === 'victory' ||
        this.state === 'victory_quydaxoa' ||
        this.state === 'victory_sieutrom' ||
        this.state === 'victory_namcheo_v2' ||
        this.state === 'victory_daotu_cyberpunk' ||
        this.state === 'victory_noel_santa' ||
        this.state === 'oni_slash_suspend'
      ));
      if (!lockedInVictory) {
        if (s.state !== this.state) {
          this.state = s.state;
          this.stateTimer = Number(s.stateTimer) || 0;
          this.stateDuration = Number(s.stateDuration) || 0.5;
          this.animTime = 0;
          this._prevSkillP = -0.01;
          this._moveVariant = s.moveVariant || null;
          this.comboStep = Number.isFinite(s.comboStep) ? s.comboStep : 0;
        } else if (Number.isFinite(s.comboStep) && s.comboStep !== this.comboStep) {
          this.stateTimer = Number(s.stateTimer) || 0;
          this.animTime = 0;
          this._prevSkillP = -0.01;
          this._moveVariant = s.moveVariant || null;
          this.comboStep = s.comboStep;
        } else if (s.moveVariant !== undefined) {
          this._moveVariant = s.moveVariant || null;
        }
        this.isAttacking = RemotePlayer.isAttackStateName(s.state);
      }
    }
    if (Number.isFinite(s.maxHp) && s.maxHp > 0) this.maxHp = s.maxHp;
    if (Number.isFinite(s.hp)) {
      const incomingHp = Math.max(0, Math.min(this.maxHp, s.hp));
      const hasAck = Number.isFinite(s.ackHitSeq);
      const ackCoversPending = hasAck && s.ackHitSeq >= (this._optimisticTargetHitSeq || 0);
      if (ackCoversPending) {
        this._optimisticHpLockTimer = 0;
      }
      const staleAckHp = hasAck && s.ackHitSeq < (this._lastConfirmedHitSeq || 0) && incomingHp > this.hp;
      const waitingAck = hasAck && s.ackHitSeq < (this._optimisticTargetHitSeq || 0) && this._optimisticHpLockTimer > 0;
      const lockedHigher = this._optimisticHpLockTimer > 0 && incomingHp > this.hp;
      if (!staleAckHp && !waitingAck && !lockedHigher) {
        this.hp = incomingHp;
      }
    }
    if (Number.isFinite(s.energy)) this.energy = s.energy;
    if (Number.isFinite(s.stamina)) this.stamina = s.stamina;
    if (Number.isFinite(s.maxPoise) && s.maxPoise > 0) this.maxPoise = Math.min(400, s.maxPoise);
    if (Number.isFinite(s.poise)) {
      const incPoise = Math.max(0, Math.min(this.maxPoise || 100, s.poise));
      if (!((this._poiseLockTimer || 0) > 0 && incPoise > (this.poise || 0))) this.poise = incPoise;
    }
    {
      const prevBreak = this.poiseBreakTimer || 0;
      this.poiseBreakTimer = Number.isFinite(s.poiseBreak) ? Math.max(0, Math.min(3, s.poiseBreak)) : 0;
      if (this.poiseBreakTimer > 0) this.poise = 0;
      if (prevBreak <= 0 && this.poiseBreakTimer > 0) this._onRemotePoiseBreak();
    }
    if (Number.isFinite(s.shieldHp)) this.shieldHp = s.shieldHp;
    if (Number.isFinite(s.guardGauge)) {
      this.guardGauge = Math.max(0, Math.min(this.maxGuardGauge || 100, s.guardGauge));
    }
    this.isDead = (this._optimisticHpLockTimer > 0 && this.hp <= 0) ? true : (!!s.isDead || this.hp <= 0);
    if (s.weaponType) {
      this.weapon = { type: s.weaponType, dur: s.weaponDur || 1 };
    } else if (s.weaponType === null) {
      this.weapon = null;
    }
    if (Number.isFinite(s.bleedTimer)) this.bleedTimer = s.bleedTimer;
    if (Number.isFinite(s.burnTimer)) this.burnTimer = s.burnTimer;
    if (Number.isFinite(s.chillTimer)) this.chillTimer = s.chillTimer;
    if (Number.isFinite(s.stunTimer)) this.stunTimer = s.stunTimer;
    if (Number.isFinite(s.armorBreakTimer)) this.armorBreakTimer = s.armorBreakTimer;
    if (Number.isFinite(s.invincibleTimer)) this.invincibleTimer = s.invincibleTimer;
    if (Array.isArray(s.fiends)) {
      this._syncRemoteFiends(s.fiends);
    }
  }

  updateRemote(dt) {
    const step = Math.min(0.1, Math.max(0, dt || 0.016));
    this._netRxAge = (this._netRxAge || 0) + step;
    if (this._poiseLockTimer > 0) this._poiseLockTimer = Math.max(0, this._poiseLockTimer - step);
    if (this._pullLockTimer > 0) this._pullLockTimer = Math.max(0, this._pullLockTimer - step);
    if (this._optimisticHpLockTimer > 0) {
      this._optimisticHpLockTimer = Math.max(0, this._optimisticHpLockTimer - step);
    }
    const bounds = this.getWorldBounds();
    const isMovingState = ['walk', 'run', 'dodge', 'flying_kick', 'air_punch'].includes(this.state);
    if (isMovingState && !this.isDead && this._netRxAge < 0.16) {
      const drWeight = Math.max(0, 1 - this._netRxAge / 0.16) * 0.55;
      if (this.netVx) {
        this.netTargetX = Math.max(bounds.minX, Math.min(bounds.maxX, (this.netTargetX || 0) + Math.max(-24, Math.min(24, this.netVx * step * drWeight))));
      }
      if (this.netVy) {
        this.netTargetY = Math.max(515, Math.min(640, (this.netTargetY || 580) + Math.max(-16, Math.min(16, this.netVy * step * drWeight))));
      }
    }
    if ((this.netTargetZ || 0) < 0 || this.netVz !== 0) {
      this.netTargetZ = (this.netTargetZ || 0) - (this.netVz || 0) * step;
      this.netVz = (this.netVz || 0) - 1300 * step;
      if (this.netTargetZ >= 0) {
        this.netTargetZ = 0;
        this.netVz = 0;
      }
    }
    const dist = Math.hypot((this.netTargetX || 0) - (this.x || 0), (this.netTargetY || 0) - (this.y || 0));
    const lerp = 1 - Math.exp(-(dist > 140 ? 18 : 14) * step);
    if (Number.isFinite(this.netTargetX)) this.x += (this.netTargetX - this.x) * lerp;
    if (Number.isFinite(this.netTargetY)) this.y += (this.netTargetY - this.y) * lerp;
    if (Number.isFinite(this.netTargetZ)) this.z += (this.netTargetZ - (this.z || 0)) * lerp;
    if (Array.isArray(this.remoteFiends) && this.remoteFiends.length > 0) {
      const fLerp = 1 - Math.exp(-16 * step);
      for (const rf of this.remoteFiends) {
        if (!rf) continue;
        if (Number.isFinite(rf._netTargetX)) rf.x += (rf._netTargetX - rf.x) * fLerp;
        if (Number.isFinite(rf._netTargetY)) rf.y += (rf._netTargetY - rf.y) * fLerp;
        if (rf.slashTimer > 0) rf.slashTimer = Math.max(0, rf.slashTimer - step);
        if (rf.life > 0) rf.life = Math.max(0.05, rf.life - step);
      }
    }
    if (Array.isArray(this._remoteVinhTamGuards) && this._remoteVinhTamGuards.length > 0) {
      for (const rg of this._remoteVinhTamGuards) {
        if (!rg) continue;
        if (rg.invincibleTimer > 0) rg.invincibleTimer = Math.max(0, rg.invincibleTimer - step);
        if (rg.hitJitterTimer > 0) rg.hitJitterTimer = Math.max(0, rg.hitJitterTimer - step);
        if (rg._optimisticKillLock > 0) rg._optimisticKillLock = Math.max(0, rg._optimisticKillLock - step);
      }
    }
    this.animTime = (this.animTime || 0) + step;
    this.stateTimer = (this.stateTimer || 0) + step;
    const stNow = String(this.state || '');
    const skipRemoteVfxStates = new Set([
      '', 'idle', 'walk', 'run', 'guard', 'hurt', 'knockdown',
      'getup', 'landing', 'jump_up', 'jump_fall', 'guard_break', 'oni_slash_suspend'
    ]);
    if (!skipRemoteVfxStates.has(stNow) && window.CharacterRegistry && window.effectManager && window.AnimUtil) {
      const p = window.AnimUtil.progress(this);
      const prevP = typeof this._prevSkillP === 'number' ? this._prevSkillP : -0.01;
      if (p >= prevP) {
        const om = window.onlineManager;
        const prevFlag = om ? om._applyingRemoteVfx : false;
        if (om) om._applyingRemoteVfx = true;
        try {
          window.CharacterRegistry.emitSkillVFX(this, stNow, prevP, p, window.effectManager, []);
        } finally {
          if (om) om._applyingRemoteVfx = prevFlag;
        }
      }
      this._prevSkillP = p;
    }
    // Kết liễu Quỷ Dạ Xoa: địch đứng sững ngả ra sau với vết chém ngang rồi gục chết khi kiếm cắm xuống
    if (this.state === 'oni_slash_suspend') {
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      if (this.stateTimer >= (this.stateDuration || 1.90)) {
        this.isDead = true;
        this.state = 'knockdown';
        this.stateTimer = 0;
        this.stateDuration = 1.2;
        this.animTime = 0;
      }
      if (this.hitJitterTimer > 0) this.hitJitterTimer = Math.max(0, this.hitJitterTimer - step);
      return;
    }
    // Giải kẹt tự động khi đối thủ chuyển tab / thu nhỏ trình duyệt lúc đang knockdown hoặc getup (chỉ kích hoạt khi packet thực sự ngưng >= 0.35s)
    if (!this.isDead) {
      if (this.state === 'knockdown' && (this._netRxAge || 0) >= 0.35 && (this.netTargetZ || 0) >= -2 && (this.z || 0) >= -2) {
        const kdLimit = Math.max(0.55, (Number(this.stateDuration) || 0.45) + 0.45);
        if (this.stateTimer >= kdLimit) {
          this.state = 'getup';
          this.stateTimer = 0;
          this.stateDuration = 0.28;
          this.animTime = 0;
          this.isAttacking = false;
          this.z = 0;
          this.netTargetZ = 0;
          this.netVz = 0;
        }
      } else if (this.state === 'getup') {
        const guLimit = Math.max(0.28, (Number(this.stateDuration) || 0.28) + 0.2);
        if (this.stateTimer >= guLimit) {
          this.state = 'idle';
          this.stateTimer = 0;
          this.stateDuration = 0;
          this.animTime = 0;
          this.isAttacking = false;
        }
      }
    }
    if (this.hitJitterTimer > 0) this.hitJitterTimer = Math.max(0, this.hitJitterTimer - step);
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - step);
    if (this.bleedTimer > 0) this.bleedTimer = Math.max(0, this.bleedTimer - step);
    if (this.burnTimer > 0) this.burnTimer = Math.max(0, this.burnTimer - step);
    if (this.chillTimer > 0) this.chillTimer = Math.max(0, this.chillTimer - step);
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - step);
    if (this.armorBreakTimer > 0) this.armorBreakTimer = Math.max(0, this.armorBreakTimer - step);
  }

  // Đối thủ bị Phá Định Lực (nhận từ player_state): hiệu ứng sơ hở + thưởng Hồi Nộ cho người đánh
  _onRemotePoiseBreak() {
    const fx = window.effectManager;
    if (fx) {
      fx.triggerScreenShake(8, 0.24);
      fx.createShockRing(this.x, this.y || 580, '#f59e0b');
      fx.createHitSparks(this.x, (this.y || 580) - 85, 18, true);
      fx.addFloatingText('💥 ĐỊCH BỊ PHÁ ĐỊNH LỰC! TRỪNG PHẠT!', this.x, (this.y || 580) - 175, 'counter');
    }
    const mgr = window.onlineManager;
    const lp = window.game && window.game.player;
    if (lp && mgr && mgr.isActive && !mgr.isSpectator && mgr.mode === 'pvp' && !mgr._roundOver && typeof lp.addEnergy === 'function') {
      lp.addEnergy(15);
      if (window.bountyManager && typeof window.bountyManager.recordProgress === 'function') {
        window.bountyManager.recordProgress('poise_break', 1);
      }
    }
  }

  takeDamage(amount, knockbackX = 0, isKnockdown = false, opts = null) {
    const mgr = window.onlineManager;
    if (!mgr || !mgr.isActive) return;
    const isCoopHostEnemyHit = !!(typeof mgr.isCoopLike === 'function' && mgr.isCoopLike() && mgr.slot === 1);
    if (mgr.mode !== 'pvp' && !isCoopHostEnemyHit) return;
    if (mgr._roundOver || (mgr._introLockTimer || 0) > 0) return;
    const bypassInv = !!(opts && opts.bypassInvincible);
    const pending = this.pendingHit;
    const blockedHint = !!(pending && pending.blocked);
    const hitWeight = (pending && pending.weight) || (opts && opts.weight) || (isKnockdown ? 'heavy' : 'light');
    const hitUnblockable = !!(pending && (pending.unblockable || pending.isCrit)) || !!(opts && opts.unblockable);
    this.pendingHit = null;
    if (!bypassInv) {
      if (this.isDead || this.state === 'dodge' || this.state === 'knockdown' || this.state === 'getup' || (this.invincibleTimer || 0) > 0) return;
    } else if (this.isDead) {
      return;
    }

    const rawDmg = Math.max(1, Math.min(600, Math.round(amount || 0)));
    // Trong Co-op / Raid: Host điều khiển AI địch đánh trúng Guest (remotePlayer) -> chuyển tiếp sát thương sang máy Guest xử lý
    if (isCoopHostEnemyHit) {
      const hitSeq = ++mgr._lastSentHitSeq;
      this.invincibleTimer = Math.max(this.invincibleTimer || 0, 0.36);
      this.hitJitterTimer = 0.12;
      mgr.send({
        type: 'pvp_hit',
        epoch: mgr._matchEpoch || 1,
        hitSeq,
        damage: rawDmg,
        knockbackX: Number(knockbackX) || 0,
        isKnockdown: !!isKnockdown,
        weight: hitWeight,
        unblockable: hitUnblockable,
        fromCoopProjectile: true
      });
      return;
    }
    const isBlocked = !bypassInv && !hitUnblockable && (this.state === 'guard' || blockedHint);
    const mitigation = (this.incomingDamageMul || 1) * (1 - Math.max(0, Math.min(0.85, this.damageReduction || 0))) * (isBlocked ? 0.2 : 1);
    const breakMul = (this.poiseBreakTimer || 0) > 0 ? (window.PlayerBase?.PVP_POISE_BREAK_DAMAGE_MUL || 1.35) : 1;
    const predictedDmg = Math.max(1, Math.round(rawDmg * mitigation * breakMul));
    // Dự đoán Định Lực của đối thủ ngay khi trúng đòn (giá trị chính thức do máy đối thủ gửi về qua player_state)
    if (!bypassInv && typeof this.poise === 'number' && (this.poiseBreakTimer || 0) <= 0 && window.PlayerBase && typeof window.PlayerBase.pvpPoiseCost === 'function') {
      this.poise = Math.max(1, this.poise - window.PlayerBase.pvpPoiseCost(hitWeight, isKnockdown, isBlocked, hitUnblockable));
      this._poiseLockTimer = 0.35;
    }

    const bounds = this.getWorldBounds();
    const rttLock = Math.max(1.1, Math.min(2.2, ((mgr.pingMs || 220) * 3.0) / 1000));
    const hitSeq = ++mgr._lastSentHitSeq;
    const curHp = Math.max(0, this.hp || 0);
    // Chỉ dự đoán tối đa xuống 1 HP: chỉ đóng dấu chết (0 HP / isDead) khi nhận pvp_hit_ack hoặc player_state từ máy đối thủ
    this.hp = curHp > 1 ? Math.max(1, curHp - predictedDmg) : curHp;
    this._optimisticHpLockTimer = rttLock;
    this._optimisticTargetHitSeq = hitSeq;
    if (!bypassInv) {
      this.invincibleTimer = isBlocked ? 0.04 : 0.45;
      this.hitJitterTimer = 0.14;
      if (knockbackX) {
        this.netTargetX = Math.max(bounds.minX, Math.min(bounds.maxX, (this.netTargetX || this.x || 0) + Math.sign(knockbackX) * (isKnockdown ? 20 : 8)));
      }
      if (!isBlocked && !this.superArmor && !this.auraArmor && (this.poiseBreakTimer || 0) <= 0) {
        this.state = isKnockdown ? 'knockdown' : 'hurt';
        this.stateTimer = 0;
      }
    }

    if (window.audioManager && window.audioManager.playPunchHit && !bypassInv) {
      window.audioManager.playPunchHit();
    }
    if (window.effectManager && !bypassInv) {
      window.effectManager.createHitSparks(this.x, (this.y || 580) - 70, 10, isKnockdown);
      window.effectManager.addFloatingText(`-${predictedDmg}`, this.x, (this.y || 580) - 135, isKnockdown ? 'crit' : 'normal');
    }

    const pullToX = (opts && Number.isFinite(opts.pullToX))
      ? Math.round(opts.pullToX)
      : (Number.isFinite(this._pendingPullToX) ? Math.round(this._pendingPullToX) : null);
    this._pendingPullToX = null;
    if (Number.isFinite(pullToX)) {
      const clampedPull = Math.max(bounds.minX, Math.min(bounds.maxX, pullToX));
      this.x = clampedPull;
      this.netTargetX = clampedPull;
      this._pullLockTimer = Math.max(this._pullLockTimer || 0, 0.38);
      this._pullTargetHitSeq = hitSeq;
    }

    const packet = {
      type: 'pvp_hit',
      epoch: (mgr && mgr._matchEpoch) || 1,
      hitSeq,
      damage: rawDmg,
      knockbackX: Number(knockbackX) || 0,
      isKnockdown: !!isKnockdown,
      weight: hitWeight,
      unblockable: hitUnblockable,
      bypassInvincible: bypassInv,
      attackerState: (window.game && window.game.player && window.game.player.state) || 'punch_straight'
    };
    if (Number.isFinite(pullToX)) {
      packet.pullToX = Math.max(bounds.minX, Math.min(bounds.maxX, pullToX));
    }
    if (mgr._pendingHits && typeof mgr._pendingHits.set === 'function') {
      mgr._pendingHits.set(hitSeq, { hitSeq, packet, sentAt: Date.now(), retried: false });
    }
    mgr.send(packet);
  }

  drawOverlay(ctx, camera, mode = 'pvp') {
    if (!ctx || !camera) return;
    const sx = this.x - camera.x;
    const sy = this.y + (this.z || 0) - camera.y;
    if (sx < -120 || sx > 1400) return;

    ctx.save();
    const isPvp = (mode === 'pvp' || mode === 'tournament');
    const tag = isPvp ? '⚔️ ĐỐI THỦ' : '🤝 ĐỒNG ĐỘI';
    const tagColor = isPvp ? '#f87171' : '#38bdf8';
    const barW = 92;
    const barH = 6;
    const maxHp = Math.max(1, this.maxHp || 1000);
    const curHp = Math.max(0, Math.round(this.hp || 0));
    const hpPct = Math.max(0, Math.min(1, curHp / maxHp));
    const labelY = sy - 178;
    const barY = sy - 169;

    ctx.font = '800 11px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 5;
    ctx.fillStyle = tagColor;
    ctx.fillText(`${tag}: ${(this.displayName || this.name || 'Võ Sĩ').toUpperCase()}`, sx, labelY);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(sx - barW / 2, barY, barW, barH);
    ctx.fillStyle = isPvp ? '#ef4444' : '#10b981';
    ctx.fillRect(sx - barW / 2, barY, barW * hpPct, barH);
    ctx.strokeStyle = isPvp ? '#fca5a5' : '#7dd3fc';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - barW / 2, barY, barW, barH);
    ctx.font = '700 9px Montserrat, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${Math.ceil(this.hp || 0)} / ${maxHp} HP`, sx, barY + barH + 10);
    ctx.restore();
  }
}

// ============================================================================
// ONLINE MANAGER (WEBSOCKET LOBBY, 1V1 PVP VÕ ĐÀI & 2P CO-OP ĐÁNH BOSS)
// ============================================================================
class OnlineManager {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.clientId = null;
    this.rooms = [];
    this.room = null;
    this.slot = 0;
    this.mode = 'pvp';
    this.stageId = 1;
    this.isActive = false;
    this.remotePlayer = null;
    this.pingMs = 0;
    this.playerName = this._resolveInitialPlayerName();
    this._userEditedPlayerName = false;
    this.charId = 'nghi';
    this.skinId = 'default';
    this.allyId = 'auto';
    this.pvpScores = { p1: 0, p2: 0 };
    this.onlinePlayers = [];
    this.activeLobbyTab = 'rooms';
    this.quickMatchState = 'ready';
    this._qmStartMs = 0;
    this._qmTimerInterval = null;
    this._qmTimeoutMs = 45000;
    this._pendingPrivateRoomCode = null;
    this._pendingInviteData = null;
    this._nextNetId = 1;
    this._syncAccum = 0;
    this._enemySyncAccum = 0;
    this._hudSyncAccum = 0;
    this._pingTimer = 0;
    this._lastSentState = null;
    this._lastSentFacing = null;
    this._lastSentCombo = 0;
    this._lastSentX = null;
    this._lastSentY = null;
    this._lastSentZ = null;
    this._lastSentHp = null;
    this._lastSentFiendsSig = '';
    this._lastSentHitSeq = 0;
    this._lastRecvHitSeq = 0;
    this._coopHitSeq = 0;
    this._lastCoopHitAck = 0;
    this._coopSyncSeq = 0;
    this._lastCoopSyncSeq = 0;
    this._processedCoopHitSeqs = new Set();
    this._lastCoopWaveIndex = 0;
    this._sentStateSeq = this._sentStateSeq || 0;
    this._lastPeerPacketAt = Date.now();
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    this._roundOver = false;
    this._rematchRequested = false;
    this._matchEpoch = 1;
    this._hooked = false;
    this._vfxHooked = false;
    this._applyingRemoteVfx = false;
    this._introLockTimer = 0;
    this._pendingInviteRoom = null;
    this._uiBound = false;
    this._testTransport = null;
    this.sessionToken = null;
    this._resumeToken = null;
    this._resumeRoomCode = null;
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._intentionalClose = false;
    this._lastPeerPacketAt = 0;
    this._peerLostWarned = false;
    this._pendingHits = new Map();
    this._processedHitSeqs = new Set();
    this._sentStateSeq = 0;
    this._qmAutoStartTimer = null;
    this._lastRoomsRenderSig = '';
    this._lastPlayersRenderSig = '';
    this._lastChatRoomCode = null;
    this.raidId = 'thuy_cac';
    this.diffId = 'normal';
    this.roomMode = 'pvp';
    this.isSpectator = false;
    this.spectatorFighters = null;
    this.cheerParticles = [];
    this._remoteUltZones = [];
    this.tournamentBracket = null;
    this._myMatchSlot = 0;
  }

  isCoopLike(mode = this.mode) {
    return mode === 'coop' || mode === 'raid';
  }

  _resolveInitialPlayerName() {
    const defName = 'Võ Sĩ Họ Phó';
    let saved = '';
    try {
      if (typeof localStorage !== 'undefined') {
        saved = String(localStorage.getItem('vovinam_online_player_name') || '').trim().slice(0, 24);
      }
    } catch (_) {}
    const accName = String((typeof window !== 'undefined' && window.accountManager?.user?.displayName) || '').trim().slice(0, 24);
    if (saved && saved !== defName) return saved;
    if (accName && accName !== defName) return accName;
    return saved || defName;
  }

  _persistPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 24);
    if (!clean) return;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('vovinam_online_player_name', clean);
      }
    } catch (_) {}
  }

  _escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => (
      ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
    ));
  }

  _clearChatLog() {
    const log = this._el('online-chat-log');
    if (log) log.innerHTML = '';
  }

  _stopQmAutoStart() {
    if (this._qmAutoStartTimer) {
      clearTimeout(this._qmAutoStartTimer);
      this._qmAutoStartTimer = null;
    }
  }

  _scheduleQuickMatchAutoStart() {
    this._stopQmAutoStart();
    if (!this.room || !this.room.quickMatched || this.room.status !== 'waiting') return;
    if (!Array.isArray(this.room.players) || this.room.players.length < 2) return;
    const roomCode = this.room.code;
    this._qmAutoStartTimer = setTimeout(() => {
      this._qmAutoStartTimer = null;
      if (!this.room || this.room.code !== roomCode || this.room.status !== 'waiting' || this.isActive) return;
      if (!Array.isArray(this.room.players) || this.room.players.length < 2) return;
      if (this.slot === 1) {
        this.syncLobbyProfile();
        this.send({ type: 'start_match' });
      }
    }, 2000);
  }

  _clearReconnectTimer() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }

  _scheduleReconnect() {
    if (this._intentionalClose || this._reconnectTimer || typeof WebSocket === 'undefined') return;
    const maxCapMs = this._resumeToken ? 3500 : 10000;
    const delayMs = Math.min(maxCapMs, Math.round(1200 * Math.pow(1.6, Math.min(5, this._reconnectAttempts || 0))));
    this._reconnectAttempts = (this._reconnectAttempts || 0) + 1;
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      if (!this.connected && !this._intentionalClose) {
        this.connect();
      }
    }, delayMs);
  }

  normalizeServerUrls(raw) {
    let s = String(raw || '').trim();
    if (!s) return { httpBase: '', wsUrl: '' };
    if (!/^[a-z]+:\/\//i.test(s)) {
      const isLocal = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.)/i.test(s);
      s = (isLocal ? 'http://' : 'https://') + s;
    }
    s = s.replace(/\/+$/, '');
    const httpBase = s.replace(/^wss:/i, 'https:').replace(/^ws:/i, 'http:').replace(/\/ws$/i, '');
    const wsBase = httpBase.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
    return { httpBase, wsUrl: `${wsBase}/ws` };
  }

  getDefaultWsUrl() {
    if (typeof window !== 'undefined' && window.location) {
      try {
        if (window.location.search) {
          const srvParam = new URLSearchParams(window.location.search).get('server');
          if (srvParam && srvParam.trim()) {
            const norm = this.normalizeServerUrls(srvParam);
            if (norm.httpBase && typeof localStorage !== 'undefined') {
              localStorage.setItem('vovinam_online_server_url', norm.httpBase);
            }
            return norm.wsUrl;
          }
        }
        if (typeof localStorage !== 'undefined') {
          const savedSrv = localStorage.getItem('vovinam_online_server_url');
          if (savedSrv && savedSrv.trim()) {
            const normSaved = this.normalizeServerUrls(savedSrv);
            const curOrigin = (window.location.origin || '').replace(/\/+$/, '');
            const isStaticSelf = Boolean(normSaved.httpBase && curOrigin && normSaved.httpBase === curOrigin && !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname || ''));
            if (!isStaticSelf) {
              return normSaved.wsUrl;
            }
          }
        }
      } catch (_) {}
      const defaultServer = (typeof window.VOVINAM_DEFAULT_SERVER_URL === 'string' && window.VOVINAM_DEFAULT_SERVER_URL.trim())
        ? window.VOVINAM_DEFAULT_SERVER_URL
        : ((window.location && window.location.host && !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname || ''))
          ? 'https://vovinam-huyet-chien-gia-toc.onrender.com'
          : '');
      if (defaultServer) {
        return this.normalizeServerUrls(defaultServer).wsUrl;
      }
      if (window.location.host) {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${proto}//${window.location.host}/ws`;
      }
    }
    return 'ws://localhost:3000/ws';
  }

  _el(id) {
    return (typeof document !== 'undefined' && typeof document.getElementById === 'function')
      ? document.getElementById(id)
      : null;
  }

  _toast(msg) {
    if (window.uiManager && typeof window.uiManager.showToast === 'function') {
      window.uiManager.showToast(msg);
    }
  }

  connect(customUrl = null) {
    if (typeof WebSocket === 'undefined') {
      this.updateConnectionUI('unavailable');
      return false;
    }
    this._intentionalClose = false;
    this._clearReconnectTimer();
    const chosenRaw = customUrl || this.getDefaultWsUrl();
    const norm = this.normalizeServerUrls(chosenRaw);
    const rawUrl = norm.wsUrl || chosenRaw;

    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) {
      return true;
    }
    this.updateConnectionUI('connecting');

    try {
      const ws = new WebSocket(rawUrl);
      this.ws = ws;
      ws.onopen = () => {
        this.connected = true;
        this._reconnectAttempts = 0;
        this._clearReconnectTimer();
        this.updateConnectionUI('connected');
        this.readProfileInputs();
        const account = window.accountManager;
        const accountToken = norm.httpBase && norm.httpBase === account?._apiBase?.() ? account.token : undefined;
        this.send({
          type: 'hello',
          accountToken,
          name: this.playerName,
          charId: this.charId,
          skinId: this.skinId,
          allyId: this.allyId
        });
        this.send({ type: 'list_rooms' });
        this.send({ type: 'list_online_players' });
        this.send({ type: 'ping_check', t: Date.now() });
      };
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          this.handleServerMessage(msg);
        } catch (_) {}
      };
      ws.onerror = () => {
        this.connected = false;
        this.updateConnectionUI('error');
        if (this.quickMatchState === 'searching' || this.quickMatchState === 'connecting') {
          this.setQuickMatchState('lost', 'Mất kết nối tới máy chủ WebSocket');
        }
      };
      ws.onclose = () => {
        this.connected = false;
        if (this.ws === ws) this.ws = null;
        this.updateConnectionUI('disconnected');
        if (this.quickMatchState === 'searching' || this.quickMatchState === 'connecting') {
          this.setQuickMatchState('lost', 'Kết nối máy chủ bị ngắt — Đang tự kết nối lại...');
        }
        if (!this._intentionalClose) {
          if (this.room && this.room.code) {
            this._resumeRoomCode = this.room.code;
            this._resumeToken = this.sessionToken || this._resumeToken;
          }
          const modal = this._el('online-modal');
          const modalOpen = !!(modal && modal.classList && !modal.classList.contains('hidden'));
          if (this.isActive || this.room || modalOpen) {
            this._scheduleReconnect();
          }
        }
      };
      return true;
    } catch (_) {
      this.connected = false;
      this.updateConnectionUI('error');
      return false;
    }
  }

  disconnect() {
    this._intentionalClose = true;
    this._clearReconnectTimer();
    this._stopQmAutoStart();
    if (this.ws) {
      try { this.ws.close(); } catch (_) {}
      this.ws = null;
    }
    this.connected = false;
    this.updateConnectionUI('disconnected');
  }

  send(payload) {
    if (!payload) return false;
    if (typeof this._testTransport === 'function') {
      this._testTransport(payload);
      return true;
    }
    if (this.ws && this.ws.readyState === 1) {
      try {
        this.ws.send(JSON.stringify(payload));
        return true;
      } catch (_) {}
    }
    return false;
  }

  _isCharOwnedForOnline(charId) {
    let cid = String(charId || 'nghi').trim();
    if (cid === 'danempho') cid = 'nghi';
    if (cid === 'linhhao') cid = 'danhthuan';
    if (cid === 'nghi') return true;
    const sm = window.saveManager;
    if (!sm || typeof sm.isCharacterUnlocked !== 'function') return true;
    return !!sm.isCharacterUnlocked(cid);
  }

  _getFirstOwnedCharId() {
    const sm = window.saveManager;
    const saved = (sm && sm.data && sm.data.selectedCharacter) || 'nghi';
    if (this._isCharOwnedForOnline(saved)) return saved === 'danempho' ? 'nghi' : saved;
    const slots = (window.CHAR_SLOTS || []).filter((s) => s && !s.isLocked);
    const first = slots.find((s) => this._isCharOwnedForOnline(s.id));
    return (first && first.id) || 'nghi';
  }

  _populateCharOptions(preferredChar = null) {
    const charEl = this._el('online-char-select');
    const inRoomEl = this._el('online-inroom-char');
    const slots = (window.CHAR_SLOTS || []).filter((s) => s && !s.isLocked);
    if (!slots.length) return this.charId || 'nghi';

    const requireOwned = (this.mode === 'pvp');
    const targetPreferred = preferredChar || (charEl && charEl.value) || this.charId || 'nghi';

    const buildInto = (sel) => {
      if (!sel) return null;
      sel.innerHTML = '';
      if (Array.isArray(sel.children)) sel.children.length = 0;
      let chosen = null;
      for (const s of slots) {
        const owned = this._isCharOwnedForOnline(s.id);
        const lockedInMode = requireOwned && !owned;
        const opt = (typeof document !== 'undefined' && typeof document.createElement === 'function')
          ? document.createElement('option')
          : { value: '', textContent: '', disabled: false };
        const baseName = s.fullName || s.slotName || (window.CHARACTERS && window.CHARACTERS[s.id] && window.CHARACTERS[s.id].name) || s.id;
        opt.value = s.id;
        opt.disabled = lockedInMode;
        opt.textContent = owned
          ? baseName
          : (requireOwned ? `🔒 ${baseName} (Chưa sở hữu — khóa PvP)` : `✧ ${baseName} (Chưa mở)`);
        if (typeof sel.appendChild === 'function') sel.appendChild(opt);
        if (s.id === targetPreferred && !lockedInMode) {
          chosen = s.id;
        }
      }
      if (!chosen) chosen = this._getFirstOwnedCharId();
      sel.value = chosen;
      return chosen;
    };

    const selected = buildInto(charEl) || targetPreferred;
    if (inRoomEl) {
      inRoomEl.__vovSynced = true;
      buildInto(inRoomEl);
      inRoomEl.value = selected;
    }
    this.charId = selected;
    return selected;
  }

  readProfileInputs() {
    const nameEl = this._el('online-player-name');
    const charEl = this._el('online-char-select');
    const skinEl = this._el('online-skin-select');
    const allyEl = this._el('online-ally-select');
    const stageEl = this._el('online-coop-stage');
    if (nameEl) {
      const val = nameEl.value.trim();
      const resolved = this._resolveInitialPlayerName();
      if ((!val || (val === 'Võ Sĩ Họ Phó' && !this._userEditedPlayerName)) && resolved && resolved !== 'Võ Sĩ Họ Phó') {
        nameEl.value = resolved;
      }
      if (nameEl.value.trim()) this.playerName = nameEl.value.trim().slice(0, 24);
    } else if (!this.playerName || this.playerName === 'Võ Sĩ Họ Phó') {
      this.playerName = this._resolveInitialPlayerName();
    }
    if (charEl && charEl.value) this.charId = charEl.value;
    if (this.charId === 'danempho') {
      this.charId = 'nghi';
      if (charEl) charEl.value = 'nghi';
    }
    if (this.charId === 'linhhao') {
      this.charId = 'danhthuan';
      if (charEl) charEl.value = 'danhthuan';
    }
    if (this.mode === 'pvp' && !this._isCharOwnedForOnline(this.charId)) {
      this.charId = this._getFirstOwnedCharId();
      if (charEl) charEl.value = this.charId;
    }
    if (skinEl && skinEl.value) {
      let nextSkin = skinEl.value;
      if (this.charId === 'nghi' && nextSkin === 'vovinam') {
        nextSkin = 'default';
      } else if (window.SkinRegistry && typeof window.SkinRegistry.getSkin === 'function' && nextSkin !== 'default' && nextSkin !== 'vovinam') {
        const skin = window.SkinRegistry.getSkin(this.charId, nextSkin);
        if (skin?.id !== nextSkin || ((skin.bannerOrder || skin.shopSkin || skin.raidSkin) && !window.saveManager?.isSkinUnlocked?.(this.charId, nextSkin))) {
          nextSkin = 'default';
          skinEl.value = nextSkin;
        }
      } else if ((nextSkin === 'namcheo' || nextSkin === 'namcheo_v2') && this.charId !== 'bichlam') {
        nextSkin = 'default';
      } else if (nextSkin === 'hoxam' && this.charId !== 'nghi') {
        nextSkin = 'default';
      } else if (nextSkin === 'thantrung' && this.charId !== 'thienkhanh') {
        nextSkin = 'default';
      } else if (nextSkin === 'chodoinon' && this.charId !== 'huavudai') {
        nextSkin = 'default';
      } else if (nextSkin === 'thuongluong' && this.charId !== 'vananh') {
        nextSkin = 'default';
      } else if (nextSkin === 'ngutinh' && this.charId !== 'tiendang') {
        nextSkin = 'default';
      } else if (nextSkin === 'quydaxoa' && this.charId !== 'thienkhanh') {
        nextSkin = 'default';
      } else if (nextSkin === 'cyberpunk' && this.charId !== 'daotu') {
        nextSkin = 'default';
      }
      this.skinId = nextSkin;
    }
    if (allyEl && allyEl.value) {
      this.allyId = (allyEl.value === this.charId) ? 'auto' : allyEl.value;
      if (allyEl.value !== this.allyId) allyEl.value = this.allyId;
    }
    if (stageEl && stageEl.value) {
      const parsedStage = Math.max(1, Math.min(21, Number(stageEl.value) || 1));
      this.stageId = this.mode === 'coop' ? this._clampUnlockedCoopStage(parsedStage) : parsedStage;
      if (this.mode === 'coop' && String(stageEl.value) !== String(this.stageId)) {
        stageEl.value = String(this.stageId);
      }
    }
  }

  _getAllyMeta(allyId) {
    const id = allyId || 'auto';
    if (id === 'auto') return { id: 'auto', name: 'Tự Động' };
    if (id === 'none') return { id: 'none', name: 'Độc Hành' };
    const p = (window.ALLY_PROFILES && window.ALLY_PROFILES[id]) || null;
    if (p) return { id, name: p.name };
    const slots = window.CHAR_SLOTS || [];
    const s = slots.find((x) => x.id === id);
    return { id, name: (s && s.slotName) || id.toUpperCase() };
  }

  _getCharMeta(charId, skinId = 'default') {
    const cid = charId || 'nghi';
    const slots = window.CHAR_SLOTS || [];
    const slotObj = slots.find((s) => s.id === cid);
    const charDef = (window.CHARACTERS && window.CHARACTERS[cid]) || (window.CharacterRegistry && window.CharacterRegistry.get(cid)) || {};
    let avatar = (window.SkinRegistry && typeof window.SkinRegistry.resolveImage === 'function')
      ? window.SkinRegistry.resolveImage(slotObj || cid, skinId)
      : ((slotObj && slotObj.image) || 'assets/images/characters/char_hero_nghi.png');
    if (!window.SkinRegistry) {
      if (skinId === 'namcheo_v2' && cid === 'bichlam') avatar = 'assets/images/characters/char_bichlam_namcheo_v2.jpg';
      else if (skinId === 'namcheo' && cid === 'bichlam') avatar = 'assets/images/characters/char_bichlam_namcheo.png';
      else if (skinId === 'vovinam' && cid !== 'nghi') avatar = `assets/images/characters/char_${cid}_vovinam.png`;
    }
    return {
      name: (charDef && charDef.name) || (slotObj && slotObj.name) || cid.toUpperCase(),
      title: (charDef && (charDef.title || charDef.role)) || (slotObj && slotObj.style) || 'Võ Sĩ Gia Tộc',
      tag: (slotObj && slotObj.tag) || 'VÕ ĐẠO',
      desc: (charDef && charDef.desc) || (slotObj && slotObj.desc) || 'Sẵn sàng nghênh chiến tại Đấu Trường Gia Tộc',
      avatar
    };
  }

  _populateSkinOptions(preferredSkin = null) {
    const charEl = this._el('online-char-select');
    const skinEl = this._el('online-skin-select');
    const charId = (charEl && charEl.value) || this.charId || 'nghi';
    if (!skinEl) return 'default';

    const list = (window.SkinRegistry && typeof window.SkinRegistry.getForCharacter === 'function')
      ? window.SkinRegistry.getForCharacter(charId)
      : [{ id: 'default', name: 'Mặc Định (Phàm Phẩm)' }];

    const sm = window.saveManager;
    const prevVal = preferredSkin || skinEl.value || this.skinId || 'default';
    skinEl.innerHTML = '';
    if (Array.isArray(skinEl.children)) skinEl.children.length = 0;
    let validSelected = 'default';

    for (const sk of list) {
      if (!sk || !sk.id) continue;
      const opt = (typeof document !== 'undefined' && typeof document.createElement === 'function')
        ? document.createElement('option')
        : { value: '', textContent: '', disabled: false };
      const isLocked = sk.id !== 'default' && sk.id !== 'vovinam' && sm && typeof sm.isSkinUnlocked === 'function' && !sm.isSkinUnlocked(charId, sk.id);
      opt.value = sk.id;
      opt.textContent = isLocked ? `${sk.name} (Chưa sở hữu)` : sk.name;
      opt.title = sk.tier ? `${sk.name} · ${sk.tier}` : sk.name;
      if (isLocked) opt.disabled = true;
      if (typeof skinEl.appendChild === 'function') skinEl.appendChild(opt);
      if (sk.id === prevVal && !isLocked) {
        validSelected = sk.id;
      }
    }
    if (!list.some((s) => s && s.id === validSelected)) {
      validSelected = (list[0] && list[0].id) || 'default';
    }
    skinEl.value = validSelected;
    this.skinId = validSelected;
    return validSelected;
  }

  _updateHeroShowcase() {
    this.readProfileInputs();
    const meta = this._getCharMeta(this.charId, this.skinId);
    const imgEl = this._el('online-hero-preview-img');
    const bgImgEl = this._el('online-hero-backdrop-img');
    const nameEl = this._el('online-hero-preview-name');
    const tagEl = this._el('online-hero-preview-tag');
    const descEl = this._el('online-hero-preview-desc');
    const streakEl = this._el('aov-win-streak');
    const account = window.accountManager;
    const hasCloudAccount = !!(account?.isLoggedIn?.() && account.token && !account.token.startsWith('local_'));
    const accountLabel = this._el('online-profile-account-badge');
    const modeLabel = this._el('online-mode-label');
    const loadout = this._el('online-current-loadout');
    const skinSelect = this._el('online-skin-select');
    const skinLabel = skinSelect?.selectedOptions?.[0]?.textContent;
    if (skinSelect && skinLabel) skinSelect.title = skinLabel;
    if (accountLabel) accountLabel.textContent = hasCloudAccount ? 'Có ghi hiệp thắng khi cả hai đăng nhập' : 'Đăng nhập Cloud để ghi hiệp thắng';
    if (modeLabel) {
      modeLabel.textContent = this.mode === 'coop'
        ? 'Vượt ải 2P'
        : (this.mode === 'tournament' ? 'Giải Đấu Lôi Đài 4P' : 'Võ Đài 1v1 (Chỉ tướng đã sở hữu)');
    }
    if (loadout) {
      const ownedTxt = (this.mode === 'pvp' || this.mode === 'tournament') ? ' • ✔ Đã sở hữu (Hợp lệ PvP)' : '';
      loadout.textContent = (skinLabel ? `Trang phục · ${skinLabel}` : '') + ownedTxt;
    }
    if (imgEl) imgEl.src = meta.avatar;
    if (bgImgEl) bgImgEl.src = meta.avatar;
    if (nameEl) nameEl.textContent = meta.name.toUpperCase();
    if (tagEl) tagEl.textContent = this.skinId !== 'default' ? `${meta.tag} • ${this.skinId.toUpperCase()}` : meta.tag;
    const allyMeta = this._getAllyMeta(this.allyId);
    if (descEl) descEl.textContent = `${meta.desc} • 🤝 Trợ chiến: ${allyMeta.name}`;
    if (streakEl) streakEl.textContent = String(account?.user?.pvpWins || 0);
  }

  _isCoopStageUnlocked(stageId) {
    const id = Math.max(1, Math.min(21, Number(stageId) || 1));
    if (id <= 1) return true;
    const sm = window.saveManager;
    if (!sm || typeof sm.isStageUnlocked !== 'function') return true;
    return !!sm.isStageUnlocked(id);
  }

  _getMaxUnlockedCoopStage() {
    const defs = window.STAGE_DEFINITIONS;
    const ids = defs
      ? Object.keys(defs).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b)
      : Array.from({ length: 21 }, (_, index) => index + 1);
    let best = 1;
    for (const id of ids) {
      if (this._isCoopStageUnlocked(id)) best = id;
    }
    return best;
  }

  _clampUnlockedCoopStage(stageId) {
    const desired = Math.max(1, Math.min(21, Number(stageId) || 1));
    if (this._isCoopStageUnlocked(desired)) return desired;
    return this._getMaxUnlockedCoopStage();
  }

  _populateCoopStages() {
    const stageEl = this._el('online-coop-stage');
    const defs = window.STAGE_DEFINITIONS;
    if (!stageEl || !defs) return;
    const prevVal = stageEl.value || String(this.stageId || 1);
    const ids = Object.keys(defs).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
    if (!ids.length) return;
    stageEl.innerHTML = '';
    if (Array.isArray(stageEl.children)) stageEl.children.length = 0;

    let firstUnlocked = ids[0];
    let selectedVal = null;
    for (const id of ids) {
      const s = defs[id];
      const unlocked = this._isCoopStageUnlocked(id);
      if (unlocked && firstUnlocked === ids[0] && !this._isCoopStageUnlocked(firstUnlocked)) {
        firstUnlocked = id;
      }
      const bossTag = s.bossName ? ` [🔥 BOSS: ${s.bossName}]` : (s.escape ? ' [🏃 TRỐN THOÁT]' : '');
      const opt = (typeof document !== 'undefined' && typeof document.createElement === 'function')
        ? document.createElement('option')
        : { value: '', textContent: '', disabled: false };
      opt.value = String(id);
      opt.disabled = !unlocked;
      opt.textContent = unlocked ? `${s.title}${bossTag}` : `🔒 ${s.title}${bossTag} (Mở trong Chiến Dịch)`;
      if (typeof stageEl.appendChild === 'function') stageEl.appendChild(opt);
      if (unlocked && String(id) === String(prevVal)) {
        selectedVal = String(id);
      }
    }
    if (!selectedVal) {
      selectedVal = String(this._clampUnlockedCoopStage(prevVal) || firstUnlocked || 1);
    }
    stageEl.value = selectedVal;
    this.stageId = Number(selectedVal) || 1;
  }

  _appendChatMessage(senderName, text, isSystem = false) {
    const log = this._el('online-chat-log');
    if (!log) return;
    const row = document.createElement('div');
    row.className = isSystem ? 'opfp-chat-sys' : 'opfp-chat-msg';
    if (isSystem) {
      row.textContent = text;
    } else {
      const strong = document.createElement('strong');
      strong.textContent = `${senderName || 'Võ Sĩ'}: `;
      row.appendChild(strong);
      row.appendChild(document.createTextNode(String(text || '').slice(0, 90)));
    }
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  sendQuickChat(text) {
    const clean = String(text || '').trim().slice(0, 90);
    if (!clean) return;
    this.readProfileInputs();
    this.send({ type: 'chat_emote', senderName: this.playerName, text: clean });
    this._appendChatMessage(this.playerName, clean, false);
  }

  setLobbyMode(mode) {
    this.mode = (mode === 'coop') ? 'coop' : (mode === 'tournament' ? 'tournament' : 'pvp');
    this.roomMode = this.mode;
    const btnPvp = this._el('online-mode-pvp');
    const btnCoop = this._el('online-mode-coop');
    const btnTourn = this._el('online-mode-tournament');
    const stageRow = this._el('online-coop-stage-row');
    const maxEl = this._el('online-create-max-players');
    if (btnPvp && btnPvp.classList) btnPvp.classList.toggle('active', this.mode === 'pvp');
    if (btnCoop && btnCoop.classList) btnCoop.classList.toggle('active', this.mode === 'coop');
    if (btnTourn && btnTourn.classList) btnTourn.classList.toggle('active', this.mode === 'tournament');
    if (stageRow && stageRow.classList) stageRow.classList.toggle('hidden', this.mode !== 'coop');
    if (maxEl) maxEl.value = this.mode === 'tournament' ? '4 / 4 Võ Sĩ' : '2 / 2 Võ Sĩ';
    const prevChar = this.charId;
    this._populateCharOptions(prevChar);
    if ((this.mode === 'pvp' || this.mode === 'tournament') && prevChar && !this._isCharOwnedForOnline(prevChar)) {
      this._toast(`🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được đấu PvP / Giải đấu! Đã chuyển về ${this._getCharMeta(this.charId).name}.`);
    }
    this._populateSkinOptions();
    this._updateHeroShowcase();
    if (this.mode === 'coop') {
      this._populateCoopStages();
      this.stageId = this._clampUnlockedCoopStage(this.stageId);
    }
    if (this.room && this.slot === 1) {
      this.send({
        type: 'update_lobby',
        mode: this.mode,
        stageId: this.stageId,
        maxUnlockedStage: this._getMaxUnlockedCoopStage(),
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    }
  }

  syncLobbyProfile() {
    this.readProfileInputs();
    if (this.mode === 'coop') {
      this.stageId = this._clampUnlockedCoopStage(this.stageId);
    }
    if (window.saveManager && window.saveManager.data) {
      window.saveManager.data.selectedAlly = this.allyId;
    }
    if (this.room) {
      this.send({
        type: 'update_lobby',
        mode: this.mode,
        stageId: this.stageId,
        maxUnlockedStage: this._getMaxUnlockedCoopStage(),
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    } else if (this.connected) {
      this.send({
        type: 'update_lobby',
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    }
  }

  updateConnectionUI(status) {
    const pill = this._el('online-conn-status');
    const netLabel = this._el('online-profile-net-label');
    const pingEl = this._el('online-ping-badge');
    if (pingEl) {
      pingEl.textContent = (status === 'connected' && this.pingMs > 0) ? `Ping: ${this.pingMs} ms` : (status === 'connected' ? 'Ping: <10 ms' : 'Ping: -- ms');
    }
    if (!pill) return;
    if (pill.classList) pill.classList.remove('connected', 'error');
    if (status === 'connected') {
      pill.textContent = '🟢 Đã kết nối Server';
      if (pill.classList) pill.classList.add('connected');
      if (netLabel) netLabel.textContent = 'Trực tuyến';
    } else if (status === 'connecting') {
      pill.textContent = '🟡 Đang kết nối...';
      if (netLabel) netLabel.textContent = 'Đang kết nối';
    } else if (status === 'error') {
      pill.textContent = '🔴 Chưa kết nối được Máy chủ Online — Đang thử lại...';
      if (pill.classList) pill.classList.add('error');
      if (netLabel) netLabel.textContent = 'Mất kết nối';
    } else {
      pill.textContent = '⚪ Chưa kết nối';
      if (netLabel) netLabel.textContent = 'Ngoại tuyến';
    }
  }

  setOnlineSubtab(tab) {
    const valid = ['rooms', 'quickmatch', 'create', 'players'].includes(tab) ? tab : 'rooms';
    this.activeLobbyTab = valid;
    const views = {
      rooms: this._el('online-view-rooms'),
      quickmatch: this._el('online-view-quickmatch'),
      create: this._el('online-view-create'),
      players: this._el('online-view-players')
    };
    const btns = {
      rooms: this._el('btn-onltab-rooms'),
      quickmatch: this._el('btn-onltab-quickmatch'),
      create: this._el('btn-onltab-create'),
      players: this._el('btn-onltab-players')
    };
    Object.keys(views).forEach((k) => {
      if (views[k] && views[k].classList) views[k].classList.toggle('hidden', k !== valid);
      if (btns[k] && btns[k].classList) {
        btns[k].classList.toggle('active', k === valid);
        btns[k].setAttribute?.('aria-selected', String(k === valid));
      }
    });
    if (valid === 'rooms' && this.connected) this.send({ type: 'list_rooms' });
    if (valid === 'players' && this.connected) this.send({ type: 'list_online_players' });
  }

  _stopQmTimer() {
    if (this._qmTimerInterval) {
      clearInterval(this._qmTimerInterval);
      this._qmTimerInterval = null;
    }
  }

  setQuickMatchState(state, customDesc = null) {
    const s = state || 'ready';
    this.quickMatchState = s;
    const card = this._el('online-qm-card');
    const icon = this._el('online-qm-icon');
    const badge = this._el('online-qm-status-badge');
    const title = this._el('online-qm-status-title');
    const desc = this._el('online-qm-status-desc');
    const timerEl = this._el('online-qm-timer');
    const startBtn = this._el('btn-online-qm-start');
    const cancelBtn = this._el('btn-online-cancel-search');

    const metaMap = {
      ready: { icon: '⚡', badge: 'READY TO SEARCH', title: 'SẴN SÀNG TÌM TRẬN', desc: 'Chọn chế độ bên trái (1v1 Võ Đài hoặc 2P Co-op) rồi nhấn Bắt đầu để tìm đối thủ thời gian thực.' },
      searching: { icon: '📡', badge: 'SEARCHING FOR OPPONENT', title: 'ĐANG TÌM ĐỐI THỦ...', desc: 'Hệ thống đang quét sảnh đấu trực tuyến để ghép võ sĩ ngang tầm kỹ năng.' },
      found: { icon: '⚔️', badge: 'OPPONENT FOUND', title: 'ĐÃ TÌM THẤY ĐỐI THỦ!', desc: 'Đã khóa ghép cặp! Đang đưa hai võ sĩ vào phòng đấu...' },
      connecting: { icon: '🔗', badge: 'CONNECTING', title: 'ĐANG KẾT NỐI PHÒNG ĐẤU...', desc: 'Đang đồng bộ đội hình và trạng thái WebSocket...' },
      match_ready: { icon: '🔥', badge: 'MATCH READY', title: 'PHÒNG ĐẤU ĐÃ SẴN SÀNG!', desc: 'Hai võ sĩ đã hội tụ đủ. Chuẩn bị khai chiến!' },
      failed: { icon: '⏱️', badge: 'MATCHMAKING FAILED', title: 'GHÉP TRẬN KHÔNG THÀNH CÔNG', desc: 'Hiện chưa tìm thấy đối thủ phù hợp. Vui lòng thử lại hoặc Tạo Phòng!' },
      lost: { icon: '📡', badge: 'CONNECTION LOST', title: 'MẤT KẾT NỐI MÁY CHỦ', desc: 'Đường truyền tới máy chủ bị gián đoạn. Vui lòng kết nối lại.' },
      cancelled: { icon: '🛑', badge: 'SEARCH CANCELLED', title: 'ĐÃ HỦY TÌM TRẬN', desc: 'Bạn đã dừng tìm trận nhanh. Có thể bắt đầu lại bất cứ lúc nào.' }
    };
    const m = metaMap[s] || metaMap.ready;

    if (card) card.className = `online-qm-card state-${s}`;
    if (icon) icon.textContent = m.icon;
    if (badge) badge.textContent = m.badge;
    if (title) title.textContent = m.title;
    if (desc) desc.textContent = customDesc || m.desc;

    if (s === 'searching') {
      this._qmStartMs = Date.now();
      this._stopQmTimer();
      const tick = () => {
        if (this.quickMatchState !== 'searching') {
          this._stopQmTimer();
          return;
        }
        const elapsed = Date.now() - this._qmStartMs;
        const secTotal = Math.floor(elapsed / 1000);
        const mm = String(Math.floor(secTotal / 60)).padStart(2, '0');
        const ss = String(secTotal % 60).padStart(2, '0');
        if (timerEl) timerEl.textContent = `${mm}:${ss}`;
        if (elapsed >= this._qmTimeoutMs) {
          this.send({ type: 'cancel_quick_match' });
          this.setQuickMatchState('failed', 'Hết thời gian chờ tìm đối thủ (45s). Bạn có thể thử lại hoặc Tạo Phòng công khai!');
        }
      };
      if (timerEl) timerEl.textContent = '00:00';
      this._qmTimerInterval = setInterval(tick, 1000);
    } else {
      this._stopQmTimer();
      if (s === 'ready' || s === 'cancelled') {
        if (timerEl) timerEl.textContent = '00:00';
      }
    }

    if (startBtn && startBtn.classList) {
      startBtn.classList.toggle('hidden', s === 'searching' || s === 'found' || s === 'connecting');
      startBtn.textContent = (s === 'failed' || s === 'lost' || s === 'cancelled') ? '↻ TÌM TRẬN LẠI' : '⚡ BẮT ĐẦU TÌM TRẬN';
    }
    if (cancelBtn && cancelBtn.classList) {
      cancelBtn.classList.toggle('hidden', s !== 'searching');
    }
  }

  startQuickMatch(modeOverride = null) {
    if (modeOverride === 'coop' || modeOverride === 'pvp' || modeOverride === 'tournament') {
      this.setLobbyMode(modeOverride);
    }
    this.setOnlineSubtab('quickmatch');
    if (!this.connected && !this._testTransport) {
      this.setQuickMatchState('connecting', 'Đang kết nối tới Máy chủ Online, vui lòng đợi giây lát...');
      this._toast('Đang kết nối tới Máy chủ Online...');
      this.connect();
      return;
    }
    this.readProfileInputs();
    if ((this.mode === 'pvp' || this.mode === 'tournament') && !this._isCharOwnedForOnline(this.charId)) {
      this.charId = this._getFirstOwnedCharId();
      this._populateCharOptions(this.charId);
      this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được tìm trận PvP / Giải đấu!');
      return;
    }
    const maxUnlockedStage = this._getMaxUnlockedCoopStage();
    if (this.mode === 'coop' && !this._isCoopStageUnlocked(this.stageId)) {
      this.stageId = this._clampUnlockedCoopStage(this.stageId);
      const stageEl = this._el('online-coop-stage');
      if (stageEl) stageEl.value = String(this.stageId);
      this._toast(`🔒 Chỉ mở khóa Co-op theo tiến trình Chiến Dịch — Đã chọn Màn ${this.stageId}.`);
    }
    this.setQuickMatchState('searching');
    this.send({
      type: 'quick_match',
      mode: this.mode,
      stageId: this.stageId,
      maxUnlockedStage,
      name: this.playerName,
      charId: this.charId,
      skinId: this.skinId,
      allyId: this.allyId
    });
  }

  cancelQuickMatch() {
    if (this.quickMatchState !== 'searching') return;
    if (!this.connected && !this._testTransport) {
      this.room = null;
      this.slot = 0;
      this.setQuickMatchState('cancelled');
      this.renderRoomPanel();
      return;
    }
    this.send({ type: 'cancel_quick_match' });
  }

  submitCreateRoom() {
    if (!this.connected && !this._testTransport) {
      this._toast('Đang kết nối tới Máy chủ Online, vui lòng thử lại sau giây lát!');
      this.connect();
      return;
    }
    this.readProfileInputs();
    if ((this.mode === 'pvp' || this.mode === 'tournament') && !this._isCharOwnedForOnline(this.charId)) {
      this.charId = this._getFirstOwnedCharId();
      this._populateCharOptions(this.charId);
      this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được mở phòng PvP / Giải đấu!');
      return;
    }
    const maxUnlockedStage = this._getMaxUnlockedCoopStage();
    if (this.mode === 'coop' && !this._isCoopStageUnlocked(this.stageId)) {
      const clamped = this._clampUnlockedCoopStage(this.stageId);
      this._toast(`🔒 Màn ${this.stageId} chưa mở khóa trong Chiến Dịch! Đã chọn Màn ${clamped}.`);
      this.stageId = clamped;
      const stageEl = this._el('online-coop-stage');
      if (stageEl) stageEl.value = String(clamped);
    }
    const nameEl = this._el('online-create-room-name');
    const privEl = this._el('online-create-privacy');
    const passEl = this._el('online-create-password');
    const roomName = (nameEl && nameEl.value.trim()) ? nameEl.value.trim().slice(0, 32) : `Võ Đài của ${this.playerName}`;
    const isPrivate = !!(privEl && privEl.value === 'private');
    const password = (isPrivate && passEl && passEl.value.trim()) ? passEl.value.trim().slice(0, 12) : '';
    this.setQuickMatchState('ready');
    this.send({
      type: 'create_room',
      roomName,
      isPrivate,
      password,
      mode: this.mode,
      stageId: this.stageId,
      maxUnlockedStage,
      name: this.playerName,
      charId: this.charId,
      skinId: this.skinId,
      allyId: this.allyId
    });
  }

  renderOnlinePlayers() {
    const countBadge = this._el('online-player-count-badge');
    const peers = (this.onlinePlayers || []).filter((p) => p && p.id !== this.clientId);
    if (countBadge) countBadge.textContent = String((this.onlinePlayers || []).length);

    const sig = JSON.stringify({
      inRoom: !!this.room,
      peers: peers.map((p) => [p.id, p.name, p.charId, p.skinId, p.status, p.roomCode])
    });
    if (sig === this._lastPlayersRenderSig && peers.length > 0) return;
    this._lastPlayersRenderSig = sig;

    const renderInto = (container, emptyMsg, inRoomMode) => {
      if (!container) return;
      if (!peers.length) {
        container.innerHTML = `<div class="online-room-item"><span>${this._escapeHtml(emptyMsg)}</span></div>`;
        return;
      }
      container.innerHTML = '';
      for (const p of peers) {
        const row = document.createElement('div');
        row.className = 'online-room-item';
        const statusTxt = p.status === 'in_room'
          ? `Trong phòng #${this._escapeHtml(p.roomCode || '?')}`
          : (p.status === 'spectating'
            ? `Đang xem phòng #${this._escapeHtml(p.roomCode || '?')}`
            : (p.status === 'searching' ? 'Đang tìm trận' : 'Đang rảnh tại Sảnh'));
        const safeName = this._escapeHtml(p.name || 'Võ Sĩ');
        const safeHero = this._escapeHtml(this._getCharMeta(p.charId, p.skinId).name);
        row.innerHTML = `<span>🟢 <strong>${safeName}</strong> • ${safeHero} • <em>${statusTxt}</em></span>`;
        if (!inRoomMode && p.status === 'in_room' && p.canSpectate && p.roomCode) {
          const specBtn = document.createElement('button');
          specBtn.type = 'button';
          specBtn.className = 'btn btn-sm btn-secondary';
          specBtn.textContent = '👁 XEM';
          specBtn.onclick = () => this.spectateRoom(p.roomCode);
          row.appendChild(specBtn);
        } else if (this.room && (inRoomMode || p.status !== 'in_room')) {
          const invBtn = document.createElement('button');
          invBtn.type = 'button';
          invBtn.className = 'btn btn-sm btn-primary';
          invBtn.textContent = '📨 MỜI';
          invBtn.onclick = () => {
            this.send({ type: 'send_invite', targetClientId: p.id });
          };
          row.appendChild(invBtn);
        }
        container.appendChild(row);
      }
    };

    renderInto(this._el('online-players-list'), 'Hiện chỉ có mình bạn trong Sảnh — Hãy mở thêm tab hoặc mời bạn qua mạng LAN/Web!', false);
    renderInto(this._el('online-inroom-players-list'), 'Chưa có võ sĩ khác đang online — Bạn có thể dùng 🔗 SAO CHÉP LINK!', true);
  }

  async _fetchWebShareInfo() {
    const urlSpan = this._el('online-share-web-url');
    if (!urlSpan || typeof fetch !== 'function') return;
    try {
      const norm = this.normalizeServerUrls(this.getDefaultWsUrl());
      const infoEndpoint = norm.httpBase ? `${norm.httpBase}/api/online/info` : '/api/online/info';
      const res = await fetch(infoEndpoint);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) {
        const isLocal = (typeof window !== 'undefined' && window.location && /localhost|127\.0\.0\.1/.test(window.location.hostname || ''));
        const curPageUrl = (typeof window !== 'undefined' && window.location && window.location.origin) ? `${window.location.origin}/` : 'http://localhost:3000/';
        const bestUrl = (isLocal && Array.isArray(data.lanUrls) && data.lanUrls.length > 0)
          ? data.lanUrls[0]
          : (isLocal ? (data.currentUrl || curPageUrl) : curPageUrl);
        urlSpan.textContent = bestUrl;
        urlSpan.title = (isLocal && Array.isArray(data.lanUrls) && data.lanUrls.length > 0)
          ? `Địa chỉ LAN chơi chung: ${data.lanUrls.join(' | ')}`
          : bestUrl;
      }
    } catch (_) {}
  }

  spectateRoom(code, opts = {}) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return false;
    if (!this.connected && !this._testTransport) {
      this._pendingSpectateRoom = { code: clean, opts };
      this._toast('Đang kết nối Server để vào xem trận...');
      this.connect();
      return true;
    }
    this.readProfileInputs();
    this.send({
      type: 'spectate_room',
      code: clean,
      password: opts.password || '',
      viaFriend: !!opts.viaFriend,
      name: this.playerName
    });
    return true;
  }

  sendSpectatorCheer(emote = '🔥', label = 'Cháy quá!') {
    if (!this.room) return false;
    this.send({
      type: 'spectator_cheer',
      emote,
      label
    });
    return true;
  }

  renderRoomsList() {
    const listEl = this._el('online-rooms-list');
    const countPill = this._el('online-rooms-count-pill');
    if (!listEl) return;
    const visibleRooms = (this.rooms || []).filter((r) => r && (r.status === 'waiting' || (r.canSpectate && (r.status === 'playing' || r.status === 'round_over'))));
    if (countPill) countPill.textContent = `${visibleRooms.length} phòng`;
    const roomsSig = JSON.stringify(visibleRooms.map((r) => [r.code, r.roomName, r.mode, r.status, r.stageId, r.isPrivate, r.hasPassword, r.playerCount, r.maxPlayers, r.spectatorCount, r.hostName]));
    if (roomsSig === this._lastRoomsRenderSig && listEl.children && listEl.children.length > 0) return;
    this._lastRoomsRenderSig = roomsSig;

    if (!visibleRooms.length) {
      listEl.innerHTML = `
        <div class="online-empty-arena">
          <span class="empty-arena-ico">⚔️</span>
          <strong>CHƯA CÓ PHÒNG VÕ ĐÀI</strong>
          <span>Chọn Tạo phòng để rủ bạn bè, hoặc Tìm nhanh để ghép trận.</span>
        </div>`;
      return;
    }
    listEl.innerHTML = '';
    for (const r of visibleRooms) {
      const row = document.createElement('div');
      row.className = 'online-room-item online-room-card-pro';
      const isCoop = r.mode === 'coop';
      const isRaid = r.mode === 'raid';
      const isTourn = r.mode === 'tournament';
      const maxP = Number(r.maxPlayers) || (isTourn ? 4 : 2);
      const rZone = isRaid && window.raidManager && typeof window.raidManager.getZone === 'function'
        ? window.raidManager.getZone(r.raidId)
        : null;
      const modeBadge = isTourn
        ? `<span class="orcp-mode pvp">🏆 GIẢI ĐẤU 4P</span>`
        : (isRaid
          ? `<span class="orcp-mode coop">🐉 RAID • ${this._escapeHtml(rZone ? rZone.materialIcon + ' ' + rZone.name.split('(')[0].trim() : (r.raidId || '2P'))}</span>`
          : (isCoop
            ? `<span class="orcp-mode coop">🤝 CO-OP M${Number(r.stageId) || 1}</span>`
            : `<span class="orcp-mode pvp">⚔️ 1V1 PVP</span>`));
      const lockBadge = r.isPrivate ? '<span class="orcp-lock" title="Phòng riêng tư">🔒</span>' : '';
      const liveBadge = r.status !== 'waiting' ? '<span class="orcp-live" style="color:#4ade80;font-weight:700;font-size:11px;margin-left:6px;">● ĐANG ĐẤU</span>' : '';
      const specInfo = (r.canSpectate || isTourn || r.mode === 'pvp') ? ` • 👁 ${Number(r.spectatorCount) || 0}/8` : '';
      const rTitle = this._escapeHtml(r.roomName || `Võ Đài #${r.code}`);
      const safeCode = this._escapeHtml(r.code);
      const safeHost = this._escapeHtml(r.hostName || 'Võ Sĩ');
      const curP = Number(r.playerCount) || 1;
      const occDots = '●'.repeat(Math.min(maxP, curP)) + '○'.repeat(Math.max(0, maxP - curP));
      row.innerHTML = `
        <div class="orcp-info">
          <div class="orcp-top">${modeBadge}${lockBadge}<strong class="orcp-title">${rTitle}</strong><span class="orcp-code">#${safeCode}</span>${liveBadge}</div>
          <div class="orcp-sub">Chủ đài: <strong>${safeHost}</strong> • <span class="orcp-occ">${occDots} ${curP}/${maxP}</span>${specInfo}</div>
        </div>`;

      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'orcp-actions-wrap';
      if (r.status === 'waiting' && curP < maxP) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm btn-primary orcp-join-btn';
        btn.textContent = (isCoop && !this._isCoopStageUnlocked(r.stageId))
          ? `🔒 CHƯA MỞ M${Number(r.stageId) || 1}`
          : (r.isPrivate && r.hasPassword ? '🔑 MỞ KHÓA' : (isRaid ? '🐉 VÀO RAID' : 'VÀO ĐÀI ➔'));
        btn.onclick = () => {
          if (isCoop && !this._isCoopStageUnlocked(r.stageId)) {
            this._toast(`🔒 Bạn cần mở khóa Màn ${Number(r.stageId) || 1} trong Chiến Dịch trước khi vào phòng Co-op này!`);
            return;
          }
          if (r.isPrivate && r.hasPassword) {
            this._pendingPrivateRoomCode = r.code;
            const pBar = this._el('online-private-join-bar');
            const pCode = this._el('online-private-join-code');
            if (pCode) pCode.textContent = r.code;
            if (pBar && pBar.classList) pBar.classList.remove('hidden');
            return;
          }
          if (!this._isCharOwnedForOnline(this.charId) && (r.mode === 'pvp' || r.mode === 'tournament')) {
            this.charId = this._getFirstOwnedCharId();
            this._populateCharOptions(this.charId);
            this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được vào phòng PvP / Giải đấu!');
            return;
          }
          this.readProfileInputs();
          this.send({
            type: 'join_room',
            code: r.code,
            name: this.playerName,
            charId: this.charId,
            skinId: this.skinId,
            allyId: this.allyId
          });
        };
        actionsWrap.appendChild(btn);
      }

      if ((r.canSpectate || r.mode === 'pvp' || r.mode === 'tournament') && !r.isPrivate) {
        const specBtn = document.createElement('button');
        specBtn.type = 'button';
        specBtn.className = 'btn btn-sm btn-secondary';
        specBtn.textContent = '👁 XEM';
        specBtn.title = 'Vào khán đài xem trận & cổ vũ trực tiếp';
        specBtn.onclick = () => this.spectateRoom(r.code);
        actionsWrap.appendChild(specBtn);
      }
      row.appendChild(actionsWrap);
      listEl.appendChild(row);
    }
  }

  _syncInRoomLoadoutControls() {
    const charSel = this._el('online-inroom-char');
    const skinSel = this._el('online-inroom-skin');
    const allySel = this._el('online-inroom-ally');
    const srcAlly = this._el('online-ally-select');
    this._populateCharOptions(this.charId);
    if (allySel && srcAlly && !allySel.__vovSynced && srcAlly.innerHTML) {
      allySel.__vovSynced = true;
      allySel.innerHTML = srcAlly.innerHTML;
    }
    if (charSel) charSel.value = this.charId;
    if (allySel) allySel.value = this.allyId;
    if (skinSel) {
      const list = (window.SkinRegistry && typeof window.SkinRegistry.getForCharacter === 'function')
        ? window.SkinRegistry.getForCharacter(this.charId)
        : [{ id: 'default', name: 'Mặc Định' }];
      skinSel.innerHTML = list.map((sk) => {
        const locked = (sk.bannerOrder || sk.shopSkin || sk.raidSkin) && !window.saveManager?.isSkinUnlocked?.(this.charId, sk.id);
        return `<option value="${this._escapeHtml(sk.id)}"${locked ? ' disabled' : ''}>${this._escapeHtml(sk.name)}${locked ? ' (Chưa sở hữu)' : ''}</option>`;
      }).join('');
      skinSel.value = list.some(skin => skin.id === this.skinId &&
        (!(skin.bannerOrder || skin.shopSkin || skin.raidSkin) || window.saveManager?.isSkinUnlocked?.(this.charId, skin.id))) ? this.skinId : 'default';
    }
  }

  renderRoomPanel() {
    const browserPanel = this._el('online-browser-panel');
    const roomPanel = this._el('online-room-panel');
    const lobbyCard = this._el('online-lobby-card');
    const modal = this._el('online-modal');
    const lobbyGrid = (modal && typeof modal.querySelector === 'function') ? modal.querySelector('.aov-lobby-grid') : null;
    if (!browserPanel || !roomPanel) return;

    const waitingForMatchmaking = !!(
      this.room &&
      this.quickMatchState === 'searching' &&
      Array.isArray(this.room.players) &&
      this.room.players.length < 2
    );
    const inRoom = !!this.room && !waitingForMatchmaking;
    if (lobbyCard && lobbyCard.classList && typeof lobbyCard.classList.toggle === 'function') {
      lobbyCard.classList.toggle('in-room-screen', inRoom);
    }
    if (modal && modal.classList && typeof modal.classList.toggle === 'function') {
      modal.classList.toggle('in-room-screen', inRoom);
    }
    if (lobbyGrid && lobbyGrid.classList && typeof lobbyGrid.classList.toggle === 'function') {
      lobbyGrid.classList.toggle('hidden', inRoom);
    }

    if (!inRoom) {
      browserPanel.classList.remove('hidden');
      roomPanel.classList.add('hidden');
      return;
    }

    browserPanel.classList.add('hidden');
    roomPanel.classList.remove('hidden');

    const roomNameEl = this._el('online-room-name-display');
    const codeEl = this._el('online-room-code-display');
    const modeEl = this._el('online-room-mode-label');
    const privEl = this._el('online-room-privacy-tag');
    const p1El = this._el('online-slot-p1');
    const p2El = this._el('online-slot-p2');
    const readyBtn = this._el('btn-online-ready');
    const startBtn = this._el('btn-online-start-match');
    const readyHint = this._el('online-wr-ready-hint');

    if (roomNameEl) roomNameEl.textContent = this.room.roomName || `Võ Đài #${this.room.code || '----'}`;
    if (codeEl) codeEl.textContent = this.room.code || '----';
    if (modeEl) {
      if (this.room.mode === 'raid') {
        const z = window.raidManager && typeof window.raidManager.getZone === 'function' ? window.raidManager.getZone(this.room.raidId) : null;
        const d = window.raidManager && typeof window.raidManager.getDifficulty === 'function' ? window.raidManager.getDifficulty(this.room.diffId) : null;
        modeEl.textContent = `🐉 Raid 2P • ${(z && z.name) || 'Đột Kích'} [${(d && d.name) || 'THƯỜNG'}]`;
      } else if (this.room.mode === 'tournament') {
        modeEl.textContent = `🏆 Giải Đấu Lôi Đài 4P (${(this.room.players || []).length}/4)`;
      } else {
        modeEl.textContent = this.room.mode === 'coop'
          ? `🤝 2P Co-op Đánh Boss (Màn ${this.room.stageId || 1})`
          : '⚔️ 1v1 PvP Võ Đài';
      }
    }
    if (privEl) {
      const specCount = Number(this.room.spectatorCount || (this.room.spectators && this.room.spectators.length) || 0);
      privEl.textContent = `${this.room.isPrivate ? '🔒 Riêng tư' : '🌐 Công khai'}${specCount > 0 ? ` • 👁 ${specCount} Khán giả` : ''}`;
    }

    const players = this.room.players || [];
    const p1 = players.find((p) => p.slot === 1);
    const p2 = players.find((p) => p.slot === 2);

    const charLabel = (cid) => {
      const c = window.CHARACTERS && window.CHARACTERS[cid];
      return c ? c.name : (cid || 'nghi');
    };
    const renderSlotCard = (player, isHostSlot) => {
      const meta = this._getCharMeta(player.charId, player.skinId);
      const allyMeta = this._getAllyMeta(player.allyId);
      const roleTag = isHostSlot ? '👑 CHỦ PHÒNG' : '⚔️ ĐỐI THỦ / ĐỒNG ĐỘI';
      const isReady = player.ready === true;
      const readyHtml = isReady
        ? '<span class="opfp-ready-pill ready">✓ SẴN SÀNG</span>'
        : '<span class="opfp-ready-pill not-ready">⏳ CHƯA SẴN SÀNG</span>';
      const skinLabel = player.skinId && player.skinId !== 'default' ? ` • Skin: ${this._escapeHtml(player.skinId)}` : '';
      const safeName = this._escapeHtml(player.name || (isHostSlot ? 'P1' : 'P2'));
      const safeChar = this._escapeHtml(charLabel(player.charId));
      const safeAlly = this._escapeHtml(allyMeta.name);
      return `<img class="opfp-slot-avatar" src="${this._escapeHtml(meta.avatar)}" alt="" style="color:${isHostSlot ? '#facc15' : '#38bdf8'}">
        <div class="opfp-slot-info">
          <div class="opfp-slot-head"><strong>P${player.slot}: ${safeName}</strong><span class="opfp-role-badge">${roleTag}</span></div>
          <span>${safeChar}${skinLabel} • 🤝 ${safeAlly}</span>
          <div class="opfp-slot-badges">🟢 Online ${readyHtml}</div>
        </div>`;
    };

    if (p1El) {
      p1El.className = p1 ? 'online-slot-card opfp-slot-card opfp-slot-p1 vov-wr-fighter-card' : 'online-slot-card opfp-slot-card opfp-slot-p1 vov-wr-fighter-card empty';
      p1El.innerHTML = p1 ? renderSlotCard(p1, true) : '<div class="opfp-slot-info"><strong>P1: Trống</strong></div>';
    }
    if (p2El) {
      p2El.className = p2 ? 'online-slot-card opfp-slot-card opfp-slot-p2 vov-wr-fighter-card' : 'online-slot-card opfp-slot-card opfp-slot-p2 vov-wr-fighter-card empty';
      p2El.innerHTML = p2
        ? renderSlotCard(p2, false)
        : '<div class="opfp-slot-info"><strong>P2: Đang chờ đối thủ...</strong><span>Gửi mã phòng, 🔗 SAO CHÉP LINK hoặc bấm 📨 MỜI ONLINE</span></div>';
    }

    const tournPanel = this._el('online-tournament-panel');
    if (tournPanel) {
      if (this.room.mode !== 'tournament') {
        if (tournPanel.classList) tournPanel.classList.add('hidden');
      } else {
        if (tournPanel.classList) tournPanel.classList.remove('hidden');
        const t = this.room.tournament;
        const slotTxt = (slotNum) => {
          const sp = players.find((x) => x.slot === slotNum);
          if (!sp) return `<em>P${slotNum}: Đang chờ...</em>`;
          return `<strong>P${slotNum}: ${this._escapeHtml(sp.name)}</strong> (${this._escapeHtml(charLabel(sp.charId))}) ${sp.ready ? '✓' : '⏳'}`;
        };
        const phaseTxt = t
          ? (t.phase === 'champion' ? `🏆 VÔ ĐỊCH: ${this._escapeHtml(t.championName || '')}` : `VÒNG: ${t.phase.toUpperCase()}`)
          : 'CHỜ ĐỦ 4 VÕ SĨ SẴN SÀNG';
        tournPanel.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#fde68a;">
            <strong>🏆 CÂY NHÁNH LÔI ĐÀI 4 NGƯỜI</strong>
            <span>${phaseTxt}</span>
          </div>
          <div class="tournament-bracket-grid">
            <div class="tb-col">
              <h5>⚔️ BÁN KẾT 1 (P1 vs P2)</h5>
              <div>${slotTxt(1)}</div>
              <div>${slotTxt(2)}</div>
              ${t?.semi1?.winnerName ? `<div style="margin-top:4px;color:#4ade80;">Thắng: <strong>${this._escapeHtml(t.semi1.winnerName)}</strong></div>` : ''}
            </div>
            <div class="tb-col">
              <h5>⚔️ BÁN KẾT 2 (P3 vs P4)</h5>
              <div>${slotTxt(3)}</div>
              <div>${slotTxt(4)}</div>
              ${t?.semi2?.winnerName ? `<div style="margin-top:4px;color:#4ade80;">Thắng: <strong>${this._escapeHtml(t.semi2.winnerName)}</strong></div>` : ''}
            </div>
            <div class="tb-col${t?.championSlot ? ' is-champion' : ''}">
              <h5>🏆 CHUNG KẾT</h5>
              <div>${t?.final?.p1Name ? this._escapeHtml(t.final.p1Name) : '<em>Thắng BK1</em>'}</div>
              <div>${t?.final?.p2Name ? this._escapeHtml(t.final.p2Name) : '<em>Thắng BK2</em>'}</div>
              ${t?.championName ? `<div style="margin-top:4px;color:#facc15;">👑 <strong>${this._escapeHtml(t.championName)}</strong></div>` : ''}
            </div>
          </div>`;
      }
    }

    const me = (!this.isSpectator && players.find((p) => p.slot === this.slot)) || null;
    if (me) {
      this.charId = me.charId || this.charId;
      this.skinId = me.skinId || this.skinId;
      this.allyId = me.allyId || this.allyId;
    }
    this._syncInRoomLoadoutControls();

    const loadoutBar = this._el('online-inroom-loadout');
    if (loadoutBar && loadoutBar.classList) {
      loadoutBar.classList.toggle('hidden', !!this.isSpectator);
    }

    const myReady = !!(me && me.ready === true);
    if (readyBtn) {
      readyBtn.disabled = !!this.isSpectator;
      readyBtn.classList.toggle('active', myReady);
      readyBtn.textContent = this.isSpectator ? '👁 KHÁN GIẢ' : (myReady ? '✓ ĐÃ SẴN SÀNG' : '⏳ BẤM SẴN SÀNG');
    }
    const needed = this.room.mode === 'tournament' ? 4 : 2;
    const allReady = players.length >= needed && players.every((p) => p.ready === true);
    if (readyHint) {
      if (this.isSpectator) readyHint.textContent = '👁 Bạn đang ở Khán Đài — trận bắt đầu sẽ tự động chuyển vào xem trực tiếp & cổ vũ!';
      else if (players.length < needed) readyHint.textContent = `Đang chờ đủ ${needed} võ sĩ trong phòng (${players.length}/${needed})...`;
      else if (this.room.quickMatched) readyHint.textContent = '🔥 Đã ghép đối thủ! Tự động khai chiến sau 2 giây...';
      else if (!allReady) readyHint.textContent = `Chờ cả ${needed} võ sĩ nhấn [⏳ BẤM SẴN SÀNG] để Chủ phòng bắt đầu!`;
      else readyHint.textContent = `✓ Đủ ${needed} võ sĩ sẵn sàng! Chủ phòng có thể khai chiến ngay!`;
    }

    if (startBtn) {
      const canStart = !this.isSpectator && this.slot === 1 && allReady;
      startBtn.disabled = !canStart;
      startBtn.textContent = this.isSpectator
        ? '👁 ĐANG CHỜ TRẬN ĐẤU...'
        : (this.slot === 1
          ? (allReady ? '🔥 BẮT ĐẦU TRẬN ĐẤU' : (players.length < needed ? `⏳ CHỜ ĐỦ ${needed} NGƯỜI...` : '⏳ CHỜ SẴN SÀNG...'))
          : '⏳ CHỜ CHỦ PHÒNG BẮT ĐẦU...');
    }
  }

  openModal() {
    this.bindUI();
    window.menuManager?.hideAll?.(true);
    window.uiCore?.hideAllModals?.();
    const modal = this._el('online-modal');
    if (window.uiCore?.showModal) window.uiCore.showModal(modal);
    else if (modal && modal.classList) modal.classList.remove('hidden');

    if (window.saveManager && window.saveManager.data) {
      let savedChar = window.saveManager.data.selectedCharacter || 'nghi';
      if (savedChar === 'danempho') savedChar = 'nghi';
      if (savedChar === 'linhhao') savedChar = 'danhthuan';
      if (this.mode === 'pvp' && !this._isCharOwnedForOnline(savedChar)) {
        savedChar = this._getFirstOwnedCharId();
      }
      const savedAlly = window.saveManager.data.selectedAlly || 'auto';
      const allyEl = this._el('online-ally-select');
      const selectedChar = this._populateCharOptions(!this.room ? savedChar : this.charId);
      const eqSkin = (typeof window.saveManager.getEquippedSkin === 'function')
        ? (window.saveManager.getEquippedSkin(selectedChar) || 'default')
        : 'default';
      if (allyEl && !this.room) {
        allyEl.value = (savedAlly === selectedChar) ? 'auto' : savedAlly;
      }
      this._populateSkinOptions(!this.room ? eqSkin : null);
    } else {
      this._populateCharOptions(!this.room ? this.charId : null);
      this._populateSkinOptions();
    }
    this._populateCoopStages();
    const nameInputEl = this._el('online-player-name');
    if (nameInputEl) {
      const curNameVal = nameInputEl.value.trim();
      const preferredName = this._resolveInitialPlayerName();
      if ((!curNameVal || (curNameVal === 'Võ Sĩ Họ Phó' && !this._userEditedPlayerName)) && preferredName && preferredName !== 'Võ Sĩ Họ Phó') {
        nameInputEl.value = preferredName;
      }
    }
    this.readProfileInputs();
    this._updateHeroShowcase();
    this.renderRoomsList();
    this.renderOnlinePlayers();
    this.renderRoomPanel();
    this._fetchWebShareInfo();
    this.connect();
  }

  closeModal() {
    this._stopQmTimer();
    const modal = this._el('online-modal');
    if (window.uiCore?.hideModal) window.uiCore.hideModal(modal);
    else if (modal && modal.classList) modal.classList.add('hidden');
  }

  bindUI() {
    if (this._uiBound || typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const onlineBtn = this._el('btn-online-mode');
    const topOnlineBtn = this._el('btn-top-online');
    const modal = this._el('online-modal');
    if (!onlineBtn && !topOnlineBtn && !modal) return;
    this._uiBound = true;

    const bindClick = (id, fn) => {
      const el = this._el(id);
      if (!el || el.__vovOnlineBound || typeof el.addEventListener !== 'function') return;
      el.__vovOnlineBound = true;
      el.addEventListener('click', fn);
    };
    const bindChange = (id, fn) => {
      const el = this._el(id);
      if (!el || el.__vovOnlineBound || typeof el.addEventListener !== 'function') return;
      el.__vovOnlineBound = true;
      el.addEventListener('change', fn);
    };

    bindClick('btn-online-mode', () => this.openModal());
    bindClick('btn-top-online', () => this.openModal());
    bindClick('btn-online-close', () => this.closeModal());
    bindClick('btn-online-close-x', () => this.closeModal());
    bindClick('btn-online-copy-web-url', () => {
      const urlSpan = this._el('online-share-web-url');
      let webUrl = (urlSpan && urlSpan.textContent) || (typeof window !== 'undefined' && window.location ? window.location.origin : 'http://localhost:3000/');
      try {
        const savedSrv = typeof localStorage !== 'undefined' ? localStorage.getItem('vovinam_online_server_url') : '';
        if (savedSrv && !webUrl.includes('server=')) {
          const u = new URL(webUrl);
          if (!savedSrv.startsWith(u.origin)) {
            u.searchParams.set('server', savedSrv);
            webUrl = u.toString();
          }
        }
      } catch (_) {}
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(webUrl).catch(() => {});
      }
      this._toast(`🌐 Đã sao chép Link Web: ${webUrl}`);
    });
    bindClick('online-mode-pvp', () => this.setLobbyMode('pvp'));
    bindClick('online-mode-coop', () => this.setLobbyMode('coop'));
    bindClick('online-mode-tournament', () => this.setLobbyMode('tournament'));
    bindClick('btn-spectator-leave', () => this.leaveMatch(true));
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.spectator-cheer-btn').forEach((btn) => {
        if (btn.__vovCheerBound) return;
        btn.__vovCheerBound = true;
        btn.addEventListener('click', () => {
          const emote = btn.getAttribute('data-cheer-emote') || '🔥';
          const label = btn.getAttribute('data-cheer-label') || '';
          this.sendSpectatorCheer(emote, label);
        });
      });
    }
    bindClick('btn-online-coop-quick', () => {
      this.setLobbyMode('coop');
      this.setOnlineSubtab('rooms');
      this._toast('🤝 Đã chuyển sang chế độ Hợp Tác 2P Co-op — chọn màn bên trái rồi Tìm Nhanh hoặc Tạo Phòng!');
    });
    bindClick('btn-online-raid-mode', () => {
      this.closeModal();
      if (window.raidManager && typeof window.raidManager.openModal === 'function') {
        window.raidManager.openModal({ returnToOnline: true });
      }
    });
    const nameInputBind = this._el('online-player-name');
    if (nameInputBind) {
      nameInputBind.addEventListener('input', () => {
        this._userEditedPlayerName = true;
        const clean = nameInputBind.value.trim().slice(0, 24);
        if (clean) {
          this.playerName = clean;
          this._persistPlayerName(clean);
        }
      });
    }
    bindChange('online-player-name', () => {
      this._userEditedPlayerName = true;
      this.readProfileInputs();
      this._persistPlayerName(this.playerName);
      this.syncLobbyProfile();
    });
    bindChange('online-char-select', () => {
      const sel = this._el('online-char-select');
      if (this.mode === 'pvp' && sel && !this._isCharOwnedForOnline(sel.value)) {
        const fb = this._getFirstOwnedCharId();
        sel.value = fb;
        this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được xuất chiến Đấu Trường PvP 1v1!');
      }
      const eqSkin = (window.saveManager && typeof window.saveManager.getEquippedSkin === 'function' && sel)
        ? window.saveManager.getEquippedSkin(sel.value)
        : 'default';
      this._populateSkinOptions(eqSkin);
      this._updateHeroShowcase();
      this.syncLobbyProfile();
    });
    bindChange('online-skin-select', () => { this._updateHeroShowcase(); this.syncLobbyProfile(); });
    bindChange('online-ally-select', () => { this._updateHeroShowcase(); this.syncLobbyProfile(); });
    bindChange('online-coop-stage', () => this.syncLobbyProfile());

    // Sub-navigation tabs in lobby
    bindClick('btn-onltab-rooms', () => this.setOnlineSubtab('rooms'));
    bindClick('btn-onltab-quickmatch', () => this.setOnlineSubtab('quickmatch'));
    bindClick('btn-onltab-create', () => this.setOnlineSubtab('create'));
    bindClick('btn-onltab-players', () => this.setOnlineSubtab('players'));

    // Quick Match controls
    bindClick('btn-online-qm-start', () => this.startQuickMatch());
    bindClick('btn-online-cancel-search', () => this.cancelQuickMatch());
    bindClick('btn-online-quick-match', () => this.startQuickMatch());

    // Create Room controls
    bindChange('online-create-privacy', () => {
      const priv = this._el('online-create-privacy');
      const pwRow = this._el('online-create-password-row');
      if (pwRow && pwRow.classList) pwRow.classList.toggle('hidden', !(priv && priv.value === 'private'));
    });
    bindClick('btn-online-submit-create', () => this.submitCreateRoom());

    // Online Players refresh + Private password join bar
    bindClick('btn-online-refresh-players', () => this.send({ type: 'list_online_players' }));
    bindClick('btn-online-join-private-cancel', () => {
      this._pendingPrivateRoomCode = null;
      const pBar = this._el('online-private-join-bar');
      if (pBar && pBar.classList) pBar.classList.add('hidden');
    });
    bindClick('btn-online-join-private-confirm', () => {
      const code = this._pendingPrivateRoomCode || '';
      const passEl = this._el('online-join-password');
      const password = passEl ? passEl.value.trim() : '';
      if (!code) return;
      this.readProfileInputs();
      this.send({
        type: 'join_room',
        code,
        password,
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    });

    // Incoming Room Invite Banner
    bindClick('btn-online-invite-accept', () => {
      const inv = this._pendingInviteData;
      this._pendingInviteData = null;
      const banner = this._el('online-invite-banner');
      if (banner && banner.classList) banner.classList.add('hidden');
      if (!inv || !inv.roomCode) return;
      if (inv.mode === 'coop' && !this._isCoopStageUnlocked(inv.stageId)) {
        this._toast(`🔒 Bạn cần mở khóa Màn ${Number(inv.stageId) || 1} trong Chiến Dịch trước khi vào phòng Co-op này!`);
        return;
      }
      this.readProfileInputs();
      this.send({
        type: 'join_room',
        code: inv.roomCode,
        viaInvite: true,
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    });
    bindClick('btn-online-invite-decline', () => {
      this._pendingInviteData = null;
      const banner = this._el('online-invite-banner');
      if (banner && banner.classList) banner.classList.add('hidden');
    });

    // Waiting Room Ready, Invite Drawer & In-Room Loadout Switcher
    bindClick('btn-online-ready', () => {
      this.send({ type: 'toggle_ready' });
    });
    bindClick('btn-online-invite-modal', () => {
      const drawer = this._el('online-inroom-invite-drawer');
      if (drawer && drawer.classList) drawer.classList.toggle('hidden');
      this.send({ type: 'list_online_players' });
    });
    bindClick('btn-online-close-invite-drawer', () => {
      const drawer = this._el('online-inroom-invite-drawer');
      if (drawer && drawer.classList) drawer.classList.add('hidden');
    });
    bindChange('online-inroom-char', () => {
      const ch = this._el('online-inroom-char');
      const srcChar = this._el('online-char-select');
      if (ch && srcChar) {
        if (this.mode === 'pvp' && !this._isCharOwnedForOnline(ch.value)) {
          ch.value = this._getFirstOwnedCharId();
          this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được dùng trong PvP 1v1!');
        }
        srcChar.value = ch.value;
        const eqSkin = (window.saveManager && typeof window.saveManager.getEquippedSkin === 'function')
          ? window.saveManager.getEquippedSkin(ch.value)
          : 'default';
        this._populateSkinOptions(eqSkin);
        this._updateHeroShowcase();
      }
      this.syncLobbyProfile();
    });
    bindChange('online-inroom-skin', () => {
      const sk = this._el('online-inroom-skin');
      const srcSkin = this._el('online-skin-select');
      if (sk && srcSkin) {
        srcSkin.value = sk.value;
        this._updateHeroShowcase();
      }
      this.syncLobbyProfile();
    });
    bindChange('online-inroom-ally', () => {
      const al = this._el('online-inroom-ally');
      const srcAlly = this._el('online-ally-select');
      if (al && srcAlly) {
        srcAlly.value = al.value;
        this._updateHeroShowcase();
      }
      this.syncLobbyProfile();
    });

    bindClick('btn-online-copy-invite', () => {
      const code = this.room && this.room.code;
      if (!code) return;
      const base = (typeof window !== 'undefined' && window.location && window.location.origin)
        ? `${window.location.origin}${window.location.pathname || '/'}`
        : '';
      const link = base ? `${base}?room=${code}` : code;
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      this._toast(`🔗 Đã sao chép link mời phòng #${code}!`);
      this._appendChatMessage('', `🔗 Link mời phòng: ${link}`, true);
    });

    bindClick('btn-online-chat-send', () => {
      const inp = this._el('online-chat-input');
      if (!inp) return;
      this.sendQuickChat(inp.value);
      inp.value = '';
    });
    const chatInp = this._el('online-chat-input');
    if (chatInp && !chatInp.__vovChatBound && typeof chatInp.addEventListener === 'function') {
      chatInp.__vovChatBound = true;
      chatInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.sendQuickChat(chatInp.value);
          chatInp.value = '';
        }
      });
    }
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.opfp-emote-btn').forEach((btn) => {
        if (btn.__vovEmoteBound) return;
        btn.__vovEmoteBound = true;
        btn.addEventListener('click', () => {
          this.sendQuickChat(btn.getAttribute('data-emote') || btn.textContent);
        });
      });
    }

    bindClick('btn-online-join-btn', () => {
      const codeEl = this._el('online-join-code');
      const code = codeEl ? codeEl.value.trim().toUpperCase() : '';
      if (!code) {
        this._toast('Vui lòng nhập Mã Phòng!');
        return;
      }
      const listed = (this.rooms || []).find((r) => r && r.code === code);
      if (listed && listed.mode === 'coop' && !this._isCoopStageUnlocked(listed.stageId)) {
        this._toast(`🔒 Bạn cần mở khóa Màn ${Number(listed.stageId) || 1} trong Chiến Dịch trước khi vào phòng Co-op này!`);
        return;
      }
      this.readProfileInputs();
      this.send({
        type: 'join_room',
        code,
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId,
        allyId: this.allyId
      });
    });

    bindClick('btn-online-refresh-rooms', () => {
      this.send({ type: 'list_rooms' });
    });

    bindClick('btn-online-leave-room', () => {
      this._stopQmAutoStart();
      this._resumeRoomCode = null;
      this.send({ type: 'leave_room' });
      this.room = null;
      this.slot = 0;
      this._lastChatRoomCode = null;
      this._clearChatLog();
      this.setQuickMatchState('ready');
      this.renderRoomPanel();
    });

    bindClick('btn-online-start-match', () => {
      this._stopQmAutoStart();
      this.syncLobbyProfile();
      if (this.mode === 'pvp' && !this._isCharOwnedForOnline(this.charId)) {
        this._toast('🔒 Chỉ võ sĩ ĐÃ SỞ HỮU mới được bắt đầu trận PvP 1v1!');
        return;
      }
      this.send({ type: 'start_match' });
    });

    bindClick('btn-online-rematch', () => {
      this.requestRematch();
    });

    bindClick('btn-online-leave-match', () => {
      this.leaveMatch(true);
    });

    bindClick('btn-pvp-book-rematch', () => {
      this.requestRematch();
    });

    bindClick('btn-pvp-book-exit', () => {
      this.leaveMatch(true);
    });
  }

  _isEpochMismatch(msg) {
    if (!msg || !Number.isFinite(Number(msg.epoch))) return false;
    const cur = Number(this._matchEpoch || 0);
    return cur > 0 && Number(msg.epoch) !== cur;
  }

  handleServerMessage(msg) {
    if (!msg || typeof msg.type !== 'string') return;
    switch (msg.type) {
      case 'welcome': {
        this.clientId = msg.clientId || null;
        if (msg.sessionToken) this.sessionToken = msg.sessionToken;
        this.rooms = Array.isArray(msg.rooms) ? msg.rooms : [];
        if (Array.isArray(msg.players)) this.onlinePlayers = msg.players;
        this.renderRoomsList();
        this.renderOnlinePlayers();
        if (this._resumeToken && this._resumeRoomCode) {
          this.send({
            type: 'resume_session',
            sessionToken: this._resumeToken,
            roomCode: this._resumeRoomCode
          });
        } else if (this._pendingSpectateRoom) {
          const sp = this._pendingSpectateRoom;
          this._pendingSpectateRoom = null;
          this.spectateRoom(sp.code, sp.opts);
        } else if (this._pendingInviteRoom) {
          const code = this._pendingInviteRoom;
          this._pendingInviteRoom = null;
          this.readProfileInputs();
          this.send({ type: 'join_room', code, viaInvite: true, name: this.playerName, charId: this.charId, skinId: this.skinId, allyId: this.allyId });
        }
        break;
      }
      case 'session_resumed': {
        this._resumeToken = null;
        this._resumeRoomCode = null;
        this.room = msg.room || this.room;
        if (msg.slot) this.slot = msg.slot;
        if (this.isActive && (!this.room || this.room.status !== 'playing')) {
          this.leaveMatch(true, { skipServerNotify: true, keepRoom: true });
        }
        this._toast('✅ Đã khôi phục kết nối vào phòng đấu!');
        this.renderRoomPanel();
        break;
      }
      case 'session_expired': {
        this._resumeToken = null;
        this._resumeRoomCode = null;
        if (this.isActive) {
          this.leaveMatch(true, { skipServerNotify: true });
        } else {
          this.room = null;
          this.slot = 0;
          this.renderRoomPanel();
        }
        this._toast('Phòng trước đó đã đóng sau khi mất kết nối.');
        break;
      }
      case 'rooms_list': {
        this.rooms = Array.isArray(msg.rooms) ? msg.rooms : [];
        this.renderRoomsList();
        if (window.raidManager && typeof window.raidManager.renderOnlineRoomSection === 'function') {
          window.raidManager.renderOnlineRoomSection();
        }
        break;
      }
      case 'online_players': {
        this.onlinePlayers = Array.isArray(msg.players) ? msg.players : [];
        this.renderOnlinePlayers();
        break;
      }
      case 'search_cancelled': {
        this._stopQmAutoStart();
        this.room = null;
        this.slot = 0;
        this.setQuickMatchState('cancelled');
        this.renderRoomPanel();
        if (window.raidManager && typeof window.raidManager.renderOnlineRoomSection === 'function') {
          window.raidManager.renderOnlineRoomSection();
        }
        break;
      }
      case 'room_invite': {
        this._pendingInviteData = msg;
        const banner = this._el('online-invite-banner');
        const txt = this._el('online-invite-banner-text');
        if (txt) {
          const mLabel = msg.mode === 'raid'
            ? `🐉 Raid 2P`
            : (msg.mode === 'coop' ? `2P Co-op Màn ${msg.stageId || 1}` : '1v1 Võ Đài');
          txt.textContent = `${msg.hostName || 'Võ sĩ'} mời bạn vào phòng "${msg.roomName || msg.roomCode}" (#${msg.roomCode} • ${mLabel})`;
        }
        if (banner && banner.classList) banner.classList.remove('hidden');
        this._toast(`📨 Nhận lời mời từ ${msg.hostName || 'Võ sĩ'} (Phòng #${msg.roomCode})`);
        break;
      }
      case 'invite_sent': {
        this._toast(`✓ Đã gửi lời mời tới ${msg.targetName || 'võ sĩ'}!`);
        break;
      }
      case 'room_joined': {
        const nextCode = msg.room && msg.room.code ? msg.room.code : null;
        if (nextCode && nextCode !== this._lastChatRoomCode) {
          this._clearChatLog();
          this._lastChatRoomCode = nextCode;
        }
        this.room = msg.room || null;
        this.isSpectator = !!msg.isSpectator;
        if (msg.slot !== undefined) this.slot = msg.slot;
        if (this.room) {
          const nextRoomMode = ['coop', 'raid', 'tournament'].includes(this.room.mode) ? this.room.mode : 'pvp';
          this.roomMode = nextRoomMode;
          const keepPvpInTourn = nextRoomMode === 'tournament' && (this.isActive || this.room.status === 'playing' || this.room.status === 'round_over');
          this.mode = keepPvpInTourn ? 'pvp' : nextRoomMode;
          this.stageId = this.room.stageId || 1;
          if (this.room.raidId) this.raidId = this.room.raidId;
          if (this.room.diffId) this.diffId = this.room.diffId;
          if (this.room.tournament) this.tournamentBracket = this.room.tournament;
          const pBar = this._el('online-private-join-bar');
          if (pBar && pBar.classList) pBar.classList.add('hidden');
          this._pendingPrivateRoomCode = null;
          const needed = this.room.mode === 'tournament' ? 4 : 2;
          if (Array.isArray(this.room.players) && this.room.players.length >= needed) {
            if (this.quickMatchState === 'searching' || this.room.quickMatched) {
              this.setQuickMatchState('match_ready');
            }
            if (this.room.quickMatched) {
              this._scheduleQuickMatchAutoStart();
            }
          }
        }
        this.renderRoomPanel();
        if (window.raidManager && typeof window.raidManager.renderOnlineRoomSection === 'function') {
          window.raidManager.renderOnlineRoomSection();
        }
        break;
      }
      case 'room_updated': {
        this.room = msg.room || this.room;
        if (this.room && Array.isArray(this.room.players) && this.clientId && !this.isSpectator) {
          const me = this.room.players.find((p) => p.id === this.clientId);
          if (me) this.slot = me.slot;
        }
        if (this.room) {
          const nextRoomMode = ['coop', 'raid', 'tournament'].includes(this.room.mode) ? this.room.mode : 'pvp';
          this.roomMode = nextRoomMode;
          const keepPvpInTourn = nextRoomMode === 'tournament' && (this.isActive || this.room.status === 'playing' || this.room.status === 'round_over');
          this.mode = keepPvpInTourn ? 'pvp' : nextRoomMode;
          this.stageId = this.room.stageId || 1;
          if (this.room.raidId) this.raidId = this.room.raidId;
          if (this.room.diffId) this.diffId = this.room.diffId;
          if (this.room.tournament) this.tournamentBracket = this.room.tournament;
          const needed = this.room.mode === 'tournament' ? 4 : 2;
          if (Array.isArray(this.room.players) && this.room.players.length >= needed) {
            if (this.quickMatchState === 'searching' || this.room.quickMatched) {
              this.setQuickMatchState('match_ready');
            }
            if (this.room.quickMatched) {
              this._scheduleQuickMatchAutoStart();
            }
          } else {
            this._stopQmAutoStart();
          }
        }
        this.renderRoomPanel();
        if (window.raidManager && typeof window.raidManager.renderOnlineRoomSection === 'function') {
          window.raidManager.renderOnlineRoomSection();
        }
        break;
      }
      case 'peer_left': {
        this._stopQmAutoStart();
        this.room = msg.room || this.room;
        if (Number.isInteger(this.room?.matchEpoch)) this._matchEpoch = this.room.matchEpoch;
        if (this.room && Array.isArray(this.room.players) && this.clientId) {
          const me = this.room.players.find((p) => p.id === this.clientId);
          if (me) this.slot = me.slot;
        }
        if (this.isActive) {
          if (this.mode === 'pvp' && !this._roundOver) {
            this._roundOver = true;
            if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
              window.uiManager.showAlertBanner('🏆 ĐỐI THỦ RỜI TRẬN — BẠN GIỮ LẠI PHÒNG ĐẤU!');
            }
          }
          this._toast('Người chơi kia đã rời trận — Bạn trở về phòng chờ.');
          this.leaveMatch(true, { skipServerNotify: true, keepRoom: true });
        } else {
          this._toast('Người chơi kia đã rời phòng!');
        }
        this.renderRoomPanel();
        if (window.raidManager && typeof window.raidManager.renderOnlineRoomSection === 'function') {
          window.raidManager.renderOnlineRoomSection();
        }
        break;
      }
      case 'match_started':
      case 'rematch_start': {
        this._stopQmAutoStart();
        this._closePvpResultBook();
        this._resetRematchButton(false);
        this.room = msg.room || this.room;
        if (this.room && Number.isFinite(Number(this.room.matchEpoch))) {
          this._matchEpoch = Number(this.room.matchEpoch);
        } else {
          this._matchEpoch = (this._matchEpoch || 0) + 1;
        }
        const serverRoomMode = this.room ? this.room.mode : this.mode;
        this.roomMode = ['coop', 'raid', 'tournament'].includes(serverRoomMode) ? serverRoomMode : 'pvp';
        if (this.room) {
          this.mode = (this.roomMode === 'coop' || this.roomMode === 'raid') ? this.roomMode : 'pvp';
          this.stageId = this.room.stageId || 1;
          if (this.room.raidId) this.raidId = this.room.raidId;
          if (this.room.diffId) this.diffId = this.room.diffId;
          if (this.room.scores) this.pvpScores = { ...this.room.scores };
          if (this.room.tournament) this.tournamentBracket = this.room.tournament;
        }
        const matchSlot = Number.isFinite(Number(msg.myMatchSlot))
          ? Number(msg.myMatchSlot)
          : (msg.isSpectator || this.isSpectator ? 0 : (this.slot || 1));
        this._myMatchSlot = matchSlot;
        const specMode = !!msg.isSpectator || matchSlot === 0;
        this.closeModal();
        if (this.mode === 'raid') {
          this.startRaidCoopMatch(this.room);
        } else if (this.mode === 'coop') {
          this.startCoopMatch(this.room);
        } else {
          this.startPvPMatch(this.room, { isSpectator: specMode, matchSlot });
        }
        break;
      }
      case 'player_state': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        if (this.isSpectator && this.spectatorFighters && msg.state) {
          const target = this.spectatorFighters[Number(msg.fromSlot)];
          if (target) target.applyRemoteState(msg.state);
        } else if (this.remotePlayer && msg.state) {
          this.remotePlayer.applyRemoteState(msg.state);
        }
        break;
      }
      case 'spectator_cheer': {
        const cw = (typeof window !== 'undefined' && window.game && window.game.width) || 1280;
        const ch = (typeof window !== 'undefined' && window.game && window.game.height) || 720;
        this.cheerParticles = this.cheerParticles || [];
        this.cheerParticles.push({
          emote: msg.emote || '🔥',
          label: msg.label || '',
          senderName: msg.senderName || 'Khán giả',
          x: Math.round(cw * (0.22 + Math.random() * 0.56)),
          y: Math.round(ch * 0.72),
          vy: -78 - Math.random() * 34,
          life: 2.3,
          maxLife: 2.3
        });
        if (this.cheerParticles.length > 24) this.cheerParticles.shift();
        break;
      }
      case 'spectate_ended': {
        this._toast('Phòng đấu đã đóng — Quay lại Sảnh Online.');
        this.leaveMatch(true, { skipServerNotify: true });
        break;
      }
      case 'world_boss_updated': {
        const wb = window.worldBossManager;
        if (wb && wb.status && wb.status.weekKey === msg.weekKey) {
          wb.status.currentHp = msg.currentHp;
          wb.status.percentDefeated = msg.percentDefeated;
          if (!document.getElementById('world-boss-modal')?.classList.contains('hidden')) {
            wb.renderModal();
          }
        }
        break;
      }
      case 'chat_emote': {
        const sender = msg.senderName || (Number(msg.fromSlot) === 1 ? 'P1' : 'P2');
        this._appendChatMessage(sender, msg.text || '', false);
        if (this.isActive && msg.text) {
          this._toast(`💬 ${sender}: ${msg.text}`);
        }
        break;
      }
      case 'peer_disconnected': {
        if (this._isEpochMismatch(msg)) break;
        const sec = Math.max(1, Math.round((Number(msg.graceMs) || 15000) / 1000));
        const who = msg.name || `P${msg.slot || 2}`;
        this._toast(`⚠️ ${who} tạm mất kết nối — chờ kết nối lại (${sec}s)...`);
        if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
          window.uiManager.showAlertBanner(`⚠️ ${who.toUpperCase()} MẤT KẾT NỐI — CHỜ NỐI LẠI (${sec}s)`);
        }
        break;
      }
      case 'peer_reconnected': {
        if (msg.room) this.room = msg.room;
        const who = msg.name || `P${msg.slot || 2}`;
        this._toast(`✅ ${who} đã kết nối lại trận đấu!`);
        if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
          window.uiManager.showAlertBanner(`✅ ${who.toUpperCase()} ĐÃ KẾT NỐI LẠI!`);
        }
        break;
      }
      case 'vfx_event': {
        if (this._isEpochMismatch(msg)) break;
        if (this.isActive) {
          this.applyRemoteVfx(msg);
        }
        break;
      }
      case 'pvp_hit': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        const g = window.game;
        const allowMode = this.mode === 'pvp' || (this.isCoopLike() && !!msg.fromCoopProjectile);
        if (!this.isActive || !allowMode || this._roundOver || !g || !g.player) break;
        if ((this._introLockTimer || 0) > 0) {
          if (this._introLockTimer <= 0.35) {
            this._introLockTimer = 0;
          } else {
            if (this.mode === 'pvp' && Number.isFinite(msg.hitSeq)) {
              this.send({
                type: 'pvp_hit_ack',
                hitSeq: msg.hitSeq,
                accepted: false,
                appliedDmg: 0,
                newHp: Math.round(g.player.hp || 0),
                isDead: !!g.player.isDead,
                reason: 'intro_lock'
              });
            }
            break;
          }
        }
        if (Number.isFinite(msg.hitSeq)) {
          const seqNum = Number(msg.hitSeq);
          const isAlreadyProcessed = !!(this._processedHitSeqs && this._processedHitSeqs.has(seqNum))
            || (this._lastRecvHitSeq > 32 && seqNum < this._lastRecvHitSeq - 32);
          if (isAlreadyProcessed) {
            if (this.mode === 'pvp') {
              this.send({
                type: 'pvp_hit_ack',
                epoch: this._matchEpoch || 1,
                hitSeq: seqNum,
                accepted: false,
                appliedDmg: 0,
                newHp: Math.round(g.player.hp || 0),
                guardGauge: Math.round(g.player.guardGauge ?? 100),
                isDead: !!g.player.isDead,
                reason: 'dup'
              });
            }
            break;
          }
          if (this._processedHitSeqs) {
            this._processedHitSeqs.add(seqNum);
            if (this._processedHitSeqs.size > 128) {
              const firstKey = this._processedHitSeqs.values().next().value;
              this._processedHitSeqs.delete(firstKey);
            }
          }
          this._lastRecvHitSeq = Math.max(this._lastRecvHitSeq || 0, seqNum);
        }
        this._syncAccum = 999;
        const p = g.player;
        const hpBefore = Math.round(p.hp || 0);
        if (msg.debuffs) {
          const nowMs = Date.now();
          if (msg.debuffs.bleedTimer > 0) p.bleedTimer = Math.max(p.bleedTimer || 0, msg.debuffs.bleedTimer);
          if (msg.debuffs.burnTimer > 0) p.burnTimer = Math.max(p.burnTimer || 0, msg.debuffs.burnTimer);
          if (msg.debuffs.chillTimer > 0) p.chillTimer = Math.max(p.chillTimer || 0, Math.min(2.2, msg.debuffs.chillTimer));
          if (msg.debuffs.frozenTimer > 0 && (p._freezeImmunityUntil || 0) <= nowMs) {
            const fDur = Math.min(0.85, msg.debuffs.frozenTimer);
            p.frozenTimer = Math.max(p.frozenTimer || 0, fDur);
            p._freezeImmunityUntil = nowMs + 7500;
          }
          if (msg.debuffs.stunTimer > 0 && (p._pvpStunImmunityUntil || 0) <= nowMs) {
            const sDur = Math.min(0.85, msg.debuffs.stunTimer);
            p.stunTimer = Math.max(p.stunTimer || 0, sDur);
            p._pvpStunImmunityUntil = nowMs + 7500;
            if (p.state !== 'knockdown' && p.state !== 'getup' && typeof p.setState === 'function') {
              p.setState('hurt', sDur);
            }
          }
          if (msg.debuffs.armorBreakTimer > 0) p.armorBreakTimer = Math.max(p.armorBreakTimer || 0, msg.debuffs.armorBreakTimer);
        }
        if (Number.isFinite(msg.pullToX) && !p.isDead && p.state !== 'dodge' && p.state !== 'knockdown' && p.state !== 'getup') {
          const locked = !!(g.arenaLocked && Number.isFinite(g.arenaMinX) && Number.isFinite(g.arenaMaxX));
          const minX = locked ? (g.arenaMinX + 20) : 40;
          const stageW = (window.stageManager && Number.isFinite(window.stageManager.stageWidth)) ? window.stageManager.stageWidth : 2560;
          const maxX = locked ? (g.arenaMaxX - 20) : Math.max(minX + 40, stageW - 40);
          p.x = Math.max(minX, Math.min(maxX, msg.pullToX));
          p.vx = 0;
        }
        if ((msg.damage || 0) > 0) {
          if (msg.bypassInvincible && !p.isDead) {
            const dmg = Math.max(1, Math.round(msg.damage));
            p.hp = Math.max(0, (p.hp || 0) - dmg);
            p._lastDamageRejectReason = null;
            if (window.uiManager && typeof window.uiManager.updatePlayerHp === 'function') {
              window.uiManager.updatePlayerHp(p.hp, p.maxHp);
            }
            if (p.hp <= 0 && typeof p.die === 'function') {
              p.die(msg.knockbackX || 0);
            }
          } else if (typeof p.takeDamage === 'function') {
            p._pvpHitMeta = {
              weight: msg.weight || (msg.isKnockdown ? 'heavy' : 'light'),
              unblockable: !!msg.unblockable
            };
            try {
              p.takeDamage(msg.damage, msg.knockbackX || 0, !!msg.isKnockdown);
            } finally {
              p._pvpHitMeta = null;
            }
          }
        }
        const hpAfter = Math.round(p.hp || 0);
        const rejectReason = p._lastDamageRejectReason || null;
        if (this.mode === 'pvp' && Number.isFinite(msg.hitSeq)) {
          const accepted = (hpAfter < hpBefore) || rejectReason === 'counter' || rejectReason === 'blocked' || rejectReason === 'guard_break';
          const ackReason = rejectReason === 'guard_break'
            ? 'guard_break'
            : (rejectReason === 'blocked'
              ? 'blocked'
              : (accepted ? (rejectReason === 'counter' ? 'counter' : 'ok') : (rejectReason || 'ignored')));
          this.send({
            type: 'pvp_hit_ack',
            epoch: this._matchEpoch || 1,
            hitSeq: msg.hitSeq,
            accepted,
            appliedDmg: Math.max(0, hpBefore - hpAfter),
            newHp: hpAfter,
            guardGauge: Math.round(p.guardGauge ?? 100),
            isDead: !!p.isDead || hpAfter <= 0,
            reason: ackReason
          });
        }
        break;
      }
      case 'pvp_hit_ack': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        if (this._pendingHits && Number.isFinite(msg.hitSeq)) {
          this._pendingHits.delete(msg.hitSeq);
        }
        const rp = this.remotePlayer;
        if (!rp || !this.isActive || this.mode !== 'pvp') break;
        if (Number.isFinite(msg.hitSeq)) {
          rp._lastConfirmedHitSeq = Math.max(rp._lastConfirmedHitSeq || 0, Number(msg.hitSeq));
        }
        if (Number.isFinite(msg.hitSeq) && msg.hitSeq >= (rp._optimisticTargetHitSeq || 0)) {
          rp._optimisticHpLockTimer = 0;
        }
        if (Number.isFinite(msg.newHp)) {
          rp.hp = Math.max(0, Math.min(rp.maxHp || 1000, msg.newHp));
          rp.isDead = !!msg.isDead || rp.hp <= 0;
        }
        if (Number.isFinite(msg.guardGauge)) {
          rp.guardGauge = Math.max(0, Math.min(rp.maxGuardGauge || 100, msg.guardGauge));
        }
        if (window.effectManager && typeof window.effectManager.addFloatingText === 'function') {
          if (!msg.accepted && (msg.reason === 'dodge' || msg.reason === 'counter')) {
            window.effectManager.addFloatingText(msg.reason === 'dodge' ? 'NÉ ĐÒN!' : 'PHẢN ĐÒN!', rp.x, (rp.y || 580) - 150, 'block');
          } else if (msg.reason === 'guard_break') {
            window.effectManager.addFloatingText('💥 BỂ THỦ!', rp.x, (rp.y || 580) - 160, 'counter');
          } else if (msg.reason === 'blocked' && rp.state !== 'guard') {
            const blocksLeft = Math.max(0, Math.ceil((rp.guardGauge || 0) / 16));
            window.effectManager.addFloatingText(`ĐỠ ĐÒN [${blocksLeft}/6]`, rp.x, (rp.y || 580) - 105, 'block');
          }
        }
        if (!this._roundOver && (rp.isDead || rp.hp <= 0)) {
          this._roundOver = true;
          const myMatchSlot = (this.roomMode === 'tournament' && (this._myMatchSlot === 1 || this._myMatchSlot === 2))
            ? this._myMatchSlot
            : (this.slot || 1);
          this.send({ type: 'match_result', epoch: this._matchEpoch || 1, winnerSlot: myMatchSlot });
        }
        break;
      }
      case 'pvp_guard_hit': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        const g = window.game;
        if (!this.isActive || this.isSpectator || this.mode !== 'pvp' || this._roundOver || !g || !g.player || g.player.charId !== 'vinhtam') break;
        const aliveGuards = [
          g.player.getCombatReplacement?.(),
          ...(g.player.getExtraAllies?.() || [])
        ].filter((x) => x && !x.isDead && x.hp > 0);
        if (aliveGuards.length === 0) break;
        const reqId = String(msg.guardId || '');
        const targetGuard = aliveGuards.find((x) => String(x.guardId || x.id || '') === reqId) || aliveGuards[0];
        const dmg = Math.max(1, Math.min(250, Math.round(Number(msg.damage) || 0)));
        if (dmg > 0 && targetGuard && typeof targetGuard.takeDamage === 'function') {
          targetGuard.takeDamage(dmg, Number(msg.knockbackX) || 0, !!msg.isKnockdown);
          this._syncAccum = 999;
        }
        break;
      }
      case 'coop_hit_enemy': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        const g = window.game;
        if (!this.isActive || !this.isCoopLike() || !g || !Array.isArray(g.enemies)) break;
        if (Number.isFinite(msg.hitSeq)) {
          const cSeq = Number(msg.hitSeq);
          this._processedCoopHitSeqs = this._processedCoopHitSeqs || new Set();
          if (this._processedCoopHitSeqs.has(cSeq)) {
            const dupTarget = g.enemies.find((e) => e && e._netId === msg.netId);
            this.send({
              type: 'coop_hit_ack',
              epoch: this._matchEpoch || 1,
              hitSeq: cSeq,
              netId: msg.netId,
              accepted: false,
              hp: dupTarget ? Math.round(dupTarget.hp || 0) : 0,
              isDead: dupTarget ? !!dupTarget.isDead : true
            });
            break;
          }
          this._processedCoopHitSeqs.add(cSeq);
          if (this._processedCoopHitSeqs.size > 256) {
            const firstKey = this._processedCoopHitSeqs.values().next().value;
            this._processedCoopHitSeqs.delete(firstKey);
          }
          this._lastCoopHitAck = Math.max(this._lastCoopHitAck || 0, cSeq);
        }
        const target = g.enemies.find((e) => e && e._netId === msg.netId);
        let acceptedHit = false;
        if (target && !target.isDead && typeof target.takeDamage === 'function') {
          acceptedHit = true;
          target._applyingRemoteHit = true;
          // Guest đã kiểm tra i-frame cục bộ trước khi gửi đòn: không để i-frame của Host nuốt mất đòn đánh hợp lệ từ Guest
          if ((target.invincibleTimer || 0) < 1.2) target.invincibleTimer = 0;
          try {
            target.takeDamage(msg.damage || 0, msg.knockbackX || 0, !!msg.isKnockdown);
            if (Number.isFinite(msg.pullToX) && !target.isDead) {
              if (typeof window.applyPullToTarget === 'function') {
                window.applyPullToTarget(this.remotePlayer || g.player, target, msg.pullToX, { bossPullRatio: 0.55 });
              } else {
                const locked = !!(g.arenaLocked && Number.isFinite(g.arenaMinX) && Number.isFinite(g.arenaMaxX));
                const minX = locked ? (g.arenaMinX + 20) : 40;
                const stageW = (window.stageManager && Number.isFinite(window.stageManager.stageWidth)) ? window.stageManager.stageWidth : 2560;
                const maxX = locked ? (g.arenaMaxX - 20) : Math.max(minX + 40, stageW - 40);
                target.x = Math.max(minX, Math.min(maxX, msg.pullToX));
              }
              target._pendingPullToX = null;
            }
            target._coopGuestAggroTimer = 2.4;
            target._coopTargetSlot = 2;
          } finally {
            target._applyingRemoteHit = false;
          }
          this._enemySyncAccum = 999;
        }
        if (Number.isFinite(msg.hitSeq)) {
          this.send({
            type: 'coop_hit_ack',
            epoch: this._matchEpoch || 1,
            hitSeq: msg.hitSeq,
            netId: msg.netId,
            accepted: acceptedHit,
            hp: target ? Math.round(target.hp || 0) : 0,
            isDead: target ? !!target.isDead : true
          });
        }
        break;
      }
      case 'coop_hit_ack': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        const g = window.game;
        if (!this.isActive || !this.isCoopLike() || !g || !Array.isArray(g.enemies)) break;
        const target = g.enemies.find((e) => e && e._netId === msg.netId);
        if (target) {
          if (Number.isFinite(msg.hitSeq) && msg.hitSeq >= (target._optimisticTargetHitSeq || 0)) {
            target._optimisticHpLockTimer = 0;
          }
          if (Number.isFinite(msg.hp)) {
            target.hp = Math.max(0, Math.min(target.maxHp || 9999, msg.hp));
          }
          target.isDead = !!msg.isDead || (target.hp || 0) <= 0;
        }
        break;
      }
      case 'coop_enemies_sync': {
        if (this._isEpochMismatch(msg)) break;
        this._lastPeerPacketAt = Date.now();
        if (this.isActive && this.isCoopLike() && this.slot !== 1) {
          this.applyCoopEnemiesSync(msg);
        }
        break;
      }
      case 'match_result': {
        if (this._isEpochMismatch(msg)) break;
        if (msg.scores) this.pvpScores = { ...msg.scores };
        if (msg.tournament) this.tournamentBracket = msg.tournament;
        this._roundOver = true;
        const myMatchSlot = (this.roomMode === 'tournament') ? (this._myMatchSlot || 0) : (this.isSpectator ? 0 : (this.slot || 1));
        const iWon = myMatchSlot > 0 && Number(msg.winnerSlot) === Number(myMatchSlot);
        const reason = msg.reason === 'timeout'
          ? 'Hết giờ'
          : (msg.reason === 'forfeit'
            ? 'Đối thủ rời trận'
            : (msg.reason === 'disconnect'
              ? 'Đối thủ mất kết nối'
              : (msg.reason === 'ko' ? 'Hạ đo ván' : 'Kết thúc hiệp')));
        const resultEl = this._el('online-hud-result');
        if (resultEl) {
          resultEl.hidden = false;
          resultEl.textContent = this.isSpectator
            ? `${msg.winnerName || 'P' + msg.winnerSlot} thắng · ${reason}`
            : `${iWon ? 'Thắng hiệp' : 'Thua hiệp'} · ${reason}`;
        }
        if (window.uiManager) {
          const label = this.isSpectator
            ? `🏆 ${msg.winnerName || ('P' + msg.winnerSlot)} THẮNG TRẬN`
            : (iWon ? '🏆 THẮNG HIỆP' : '💥 THUA HIỆP');
          window.uiManager.showAlertBanner(`${label} · ${reason.toUpperCase()}`);
        }
        if (this.roomMode === 'tournament' && msg.tournament && msg.tournament.phase !== 'champion') {
          const nextHint = msg.tournament.phase === 'between_semi2' ? '⚔️ Chuẩn bị Bán Kết 2 sau 4 giây...' : '🏆 Chuẩn bị CHUNG KẾT sau 4 giây!';
          this._toast(nextHint);
          this.updateMatchBar();
          break;
        }
        if (this.isSpectator) {
          this.updateMatchBar();
          break;
        }
        if (window.effectManager && window.game && window.game.player) {
          window.effectManager.addFloatingText(
            iWon ? '🏆 THẮNG HIỆP!' : '💥 BẠI TRẬN!',
            window.game.player.x,
            window.game.player.y - 175,
            iWon ? 'crit' : 'warn'
          );
        }
        const rematchBtn = this._el('btn-online-rematch');
        if (rematchBtn) {
          if (rematchBtn.classList) rematchBtn.classList.remove('hidden');
          rematchBtn.disabled = false;
          rematchBtn.textContent = '🔄 ĐẤU LẠI';
        }
        this._rematchRequested = false;
        this._triggerPvpVictorySequence(msg, iWon);
        if (window.accountManager && typeof window.accountManager.recordPvPResult === 'function') {
          window.accountManager.recordPvPResult(iWon);
        }
        this.updateMatchBar();
        break;
      }
      case 'tournament_champion': {
        if (msg.tournament) this.tournamentBracket = msg.tournament;
        if (msg.room) this.room = msg.room;
        this._roundOver = true;
        window.audioManager?.playAchievementFanfare?.();
        const champTxt = `🏆 NHÀ VÔ ĐỊCH LÔI ĐÀI 4P: ${(msg.championName || 'CAO THỦ').toUpperCase()}!`;
        if (window.uiManager) window.uiManager.showAlertBanner(champTxt);
        this._toast(champTxt);
        const rematchBtn = this._el('btn-online-rematch');
        if (rematchBtn && !this.isSpectator) {
          rematchBtn.classList?.remove('hidden');
          rematchBtn.disabled = false;
          rematchBtn.textContent = '🏆 GIẢI ĐẤU MỚI';
        }
        this.updateMatchBar();
        break;
      }
      case 'coop_stage_ended': {
        if (this._isEpochMismatch(msg)) break;
        const wasOver = !!this._roundOver;
        this._roundOver = true;
        if (!this._rematchRequested) {
          this._resetRematchButton(true);
        }
        const g = window.game;
        if (!wasOver && this.isActive && this.isCoopLike() && g) {
          if (this.mode === 'raid' && msg.result === 'victory' && window.raidManager && typeof window.raidManager.handleOnlineVictory === 'function') {
            window.raidManager.handleOnlineVictory(msg.raidId || this.raidId, msg.diffId || this.diffId, msg.timeSec, msg.rank);
          } else if (msg.result === 'victory' && typeof g.triggerStageVictory === 'function' && !g.stageCompletedPending) {
            g.triggerStageVictory();
          } else if (msg.result === 'defeat' && g.state === 'PLAYING') {
            g.state = 'GAME_OVER';
            g.isRaid = false;
            if (window.raidManager) window.raidManager.activeRaid = null;
            if (window.audioManager && typeof window.audioManager.stopBGM === 'function') window.audioManager.stopBGM();
            if (window.uiManager) {
              if (typeof window.uiManager.showAlertBanner === 'function') {
                window.uiManager.showAlertBanner('💥 ĐỒNG ĐỘI ĐÃ GỤC — HẸN TRẬN SAU!');
              }
              if (typeof window.uiManager.showGameOver === 'function') {
                window.uiManager.showGameOver();
              }
            }
          }
        }
        break;
      }
      case 'rematch_request': {
        const peerLabel = this.isCoopLike() ? 'Đồng đội' : 'Đối thủ';
        this._toast(`${peerLabel} đã sẵn sàng Đấu Lại — Nhấn [🔄 ĐẤU LẠI]!`);
        if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
          window.uiManager.showAlertBanner(`🔄 ${peerLabel.toUpperCase()} MỜI ĐẤU LẠI — BẤM [🔄 ĐẤU LẠI] ĐỂ VÀO TRẬN!`);
        }
        const rematchBtn = this._el('btn-online-rematch');
        if (rematchBtn) {
          if (rematchBtn.classList) rematchBtn.classList.remove('hidden');
          if (!this._rematchRequested) {
            rematchBtn.disabled = false;
            rematchBtn.textContent = '🔥 ĐẤU LẠI NGAY! (1/2)';
          }
        }
        const bookBtn = this._el('btn-pvp-book-rematch');
        if (bookBtn && !this._rematchRequested) {
          bookBtn.disabled = false;
          bookBtn.textContent = '🔥 ĐẤU LẠI NGAY! (1/2)';
        }
        const bookSt = this._el('pvp-book-rematch-status');
        if (bookSt) bookSt.textContent = `${peerLabel} đã sẵn sàng Đấu Lại — Bấm Đấu Lại để khai chiến!`;
        break;
      }
      case 'pong_check': {
        if (msg.t) {
          this.pingMs = Math.max(1, Date.now() - Number(msg.t));
          const pingEl = this._el('online-ping-badge');
          if (pingEl) pingEl.textContent = `Ping: ${this.pingMs} ms`;
          this.updateMatchBar();
        }
        break;
      }
      case 'error_msg': {
        if (this._rematchRequested) {
          this._resetRematchButton(false);
        }
        if (msg.errorCode === 'WRONG_PASSWORD' && msg.roomCode) {
          this._pendingPrivateRoomCode = msg.roomCode;
          const pBar = this._el('online-private-join-bar');
          const pCode = this._el('online-private-join-code');
          if (pCode) pCode.textContent = msg.roomCode;
          if (pBar && pBar.classList) pBar.classList.remove('hidden');
        }
        if (this.quickMatchState === 'searching') {
          this.setQuickMatchState('failed', msg.message || 'Ghép trận không thành công.');
        }
        this._toast(msg.message || 'Lỗi kết nối Online!');
        break;
      }
    }
  }

  _startStageClean(stageId) {
    const g = window.game;
    if (!g) return;
    const tm = window.tutorialManager;
    const origIsNeeded = tm && tm.isTutorialNeeded;
    if (tm) tm.isTutorialNeeded = () => false;

    const sm = window.stageManager;
    if (sm && typeof sm.setStage === 'function') sm.setStage(stageId);
    const stage = sm && typeof sm.getCurrentStage === 'function' ? sm.getCurrentStage() : null;
    const origIntro = stage ? stage.introDialogue : null;
    const origBossDlg = stage ? stage.bossDialogue : null;
    if (stage) {
      stage.introDialogue = [];
      stage.bossDialogue = [];
    }

    try {
      g.startStage(stageId);
    } finally {
      if (tm && origIsNeeded) tm.isTutorialNeeded = origIsNeeded;
      if (stage) {
        stage.introDialogue = origIntro;
        stage.bossDialogue = origBossDlg;
      }
    }

    if (sm && typeof sm.cancelDialogue === 'function') sm.cancelDialogue();
    g.isBossCutsceneTriggered = true;
    g._onlinePauseOpen = false;
    g.state = 'PLAYING';
    if (window.uiManager) {
      window.uiManager.hideTitleScreen();
      if (typeof window.uiManager.hideDialogue === 'function') window.uiManager.hideDialogue();
      window.uiManager.showHUD();
    }
  }

  _getActiveMatchPlayers(room) {
    const players = (room && Array.isArray(room.players)) ? room.players : [];
    if (room && room.mode === 'tournament' && Array.isArray(room.activeMatchSlots) && room.activeMatchSlots.length === 2) {
      const f1 = players.find((p) => p.slot === room.activeMatchSlots[0]) || players[0];
      const f2 = players.find((p) => p.slot === room.activeMatchSlots[1]) || players[1];
      return { f1, f2 };
    }
    const f1 = players.find((p) => p.slot === 1) || players[0];
    const f2 = players.find((p) => p.slot === 2) || players[1];
    return { f1, f2 };
  }

  _configureLocalAndRemotePlayers(room, mode) {
    const g = window.game;
    if (!g || !g.player) return;
    if (this.isSpectator && mode === 'pvp') {
      const { f1, f2 } = this._getActiveMatchPlayers(room);
      const p1 = f1 || { slot: 1, name: 'Võ Sĩ 1', charId: 'nghi', skinId: 'default' };
      const p2 = f2 || { slot: 2, name: 'Võ Sĩ 2', charId: 'bichlam', skinId: 'default' };
      g.player.setCharacter(p1.charId || 'nghi');
      g.player.reset(-9999, 580);
      g.player.isDead = false;
      g.player.invincibleTimer = 999;

      const r1 = new RemotePlayer(340, 580);
      r1.resetForMatch(340, 580, 1, p1.charId || 'nghi', p1.skinId || 'default');
      r1.displayName = p1.name || 'Võ Sĩ 1';
      const r2 = new RemotePlayer(920, 580);
      r2.resetForMatch(920, 580, -1, p2.charId || 'bichlam', p2.skinId || 'default');
      r2.displayName = p2.name || 'Võ Sĩ 2';
      this.remotePlayer = null;
      this.spectatorFighters = { 1: r1, 2: r2 };
      return;
    }

    const players = (room && Array.isArray(room.players)) ? room.players : [];
    const { f1, f2 } = this._getActiveMatchPlayers(room);
    const activeMatchSlot = (this.roomMode === 'tournament' && (this._myMatchSlot === 1 || this._myMatchSlot === 2))
      ? this._myMatchSlot
      : (this.slot || 1);
    const myInfo = (mode === 'pvp' && this.roomMode === 'tournament')
      ? ((activeMatchSlot === 2 ? f2 : f1) || { slot: activeMatchSlot, name: this.playerName, charId: this.charId, skinId: this.skinId })
      : (players.find((p) => p.slot === this.slot) || {
        slot: this.slot || 1,
        name: this.playerName,
        charId: this.charId,
        skinId: this.skinId
      });
    const peerInfo = (mode === 'pvp' && this.roomMode === 'tournament')
      ? ((activeMatchSlot === 2 ? f1 : f2) || { slot: activeMatchSlot === 2 ? 1 : 2, name: 'Đối Thủ Online', charId: 'bichlam', skinId: 'default' })
      : (players.find((p) => p.slot !== (myInfo.slot || 1)) || {
        slot: (myInfo.slot === 1 ? 2 : 1),
        name: 'Đối Thủ Online',
        charId: myInfo.charId === 'bichlam' ? 'nghi' : 'bichlam',
        skinId: 'default'
      });

    const matchSide = mode === 'pvp' ? activeMatchSlot : (myInfo.slot || 1);
    let myChar = myInfo.charId || this.charId || 'nghi';
    if (myChar === 'danempho') myChar = 'nghi';
    const mySkin = myInfo.skinId || this.skinId || 'default';
    g.player.setCharacter(myChar);
    g.player.equippedSkin = mySkin;
    g.player.isVovinamSkin = (myChar === 'nghi' ? mySkin === 'default' : mySkin === 'vovinam');

    const myX = mode === 'pvp' ? (matchSide === 2 ? 920 : 340) : (myInfo.slot === 2 ? 220 : 140);
    const myFacing = mode === 'pvp' ? (matchSide === 2 ? -1 : 1) : 1;
    g.player.reset(myX, 580);
    if (typeof g.player.clearAllDebuffs === 'function') g.player.clearAllDebuffs();
    g.player.facing = myFacing;

    const peerX = mode === 'pvp' ? (matchSide === 2 ? 340 : 920) : (myInfo.slot === 2 ? 140 : 220);
    const peerFacing = mode === 'pvp' ? (matchSide === 2 ? 1 : -1) : 1;
    this.remotePlayer = new RemotePlayer(peerX, 580);
    this.remotePlayer.resetForMatch(peerX, 580, peerFacing, peerInfo.charId || 'bichlam', peerInfo.skinId || 'default');
    this.remotePlayer.displayName = peerInfo.name || 'Võ Sĩ';
    this.spectatorFighters = null;

    if (window.uiManager) {
      if (typeof window.uiManager.setCharacterHUD === 'function') window.uiManager.setCharacterHUD(g.player);
      if (typeof window.uiManager.updatePlayerHp === 'function') window.uiManager.updatePlayerHp(g.player.hp, g.player.maxHp);
      if (typeof window.uiManager.updatePlayerEnergy === 'function') window.uiManager.updatePlayerEnergy(g.player.energy, g.player.maxEnergy);
      if (typeof window.uiManager.updateSkillCooldowns === 'function') window.uiManager.updateSkillCooldowns(g.player);
    }
  }

  _resetRematchButton(show = false) {
    this._rematchRequested = false;
    const resultEl = this._el('online-hud-result');
    if (resultEl && !show) resultEl.hidden = true;
    const rematchBtn = this._el('btn-online-rematch');
    if (rematchBtn) {
      if (rematchBtn.classList) rematchBtn.classList.toggle('hidden', !show);
      rematchBtn.disabled = false;
      rematchBtn.textContent = '🔄 ĐẤU LẠI';
    }
  }

  requestRematch() {
    if (!this.isActive || !this.room) {
      this._toast('Trận đấu không còn hoạt động — Vui lòng vào lại phòng!');
      return false;
    }
    if (Array.isArray(this.room.players) && this.room.players.length < 2) {
      this._toast('Đối thủ/Đồng đội đã rời phòng — Hãy bấm RỜI TRẬN để tìm phòng mới!');
      return false;
    }
    if (this._rematchRequested) {
      this._toast('Đang chờ đối thủ/đồng đội xác nhận Đấu Lại...');
      return false;
    }
    this._rematchRequested = true;
    const rematchBtn = this._el('btn-online-rematch');
    if (rematchBtn) {
      if (rematchBtn.classList) rematchBtn.classList.remove('hidden');
      rematchBtn.disabled = true;
      rematchBtn.textContent = '⏳ CHỜ ĐỒNG Ý (1/2)';
    }
    const bookBtn = this._el('btn-pvp-book-rematch');
    if (bookBtn) {
      bookBtn.disabled = true;
      bookBtn.textContent = '⏳ CHỜ ĐỒNG Ý (1/2)';
    }
    const bookSt = this._el('pvp-book-rematch-status');
    if (bookSt) bookSt.textContent = 'Đã gửi lời mời Đấu Lại — đang chờ đối thủ xác nhận...';
    if (window.uiManager) {
      if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
      if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
      if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
    }
    if (window.game) window.game._onlinePauseOpen = false;
    this.send({ type: 'rematch_request' });
    this._toast('Đã gửi yêu cầu Đấu Lại — Chờ đối thủ/đồng đội xác nhận!');
    return true;
  }

  startPvPMatch(room = null, opts = {}) {
    const g = window.game;
    if (!g) return;
    this.installHooks();
    if (this.room && Number.isFinite(Number(this.room.matchEpoch))) {
      this._matchEpoch = Number(this.room.matchEpoch);
    } else if (!this._matchEpoch) {
      this._matchEpoch = 1;
    }
    this.isActive = true;
    this.mode = 'pvp';
    this.isSpectator = !!(opts && opts.isSpectator);
    this._myMatchSlot = (opts && Number.isFinite(Number(opts.matchSlot))) ? Number(opts.matchSlot) : (this.isSpectator ? 0 : (this.slot || 1));
    this._roundOver = false;
    this._syncAccum = 999;
    this._enemySyncAccum = 0;
    this._lastSentState = null;
    this._lastSentFacing = null;
    this._lastSentCombo = 0;
    this._lastSentX = null;
    this._lastSentY = null;
    this._lastSentZ = null;
    this._lastSentHp = null;
    this._lastSentFiendsSig = '';
    this._lastSentHitSeq = 0;
    this._lastRecvHitSeq = 0;
    this._sentStateSeq = this._sentStateSeq || 0;
    this._lastPeerPacketAt = Date.now();
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    if (this._processedHitSeqs) this._processedHitSeqs.clear();

    this._startStageClean(1);
    if (window.audioManager && typeof window.audioManager.startPvPBGM === 'function') {
      window.audioManager.startPvPBGM();
    }
    g._onlinePauseOpen = false;
    g.stageCompletedPending = false;
    g.stageElapsedTime = 0;
    g.enemies = [];
    g.currentBoss = null;
    g.activeWaves = [];
    g.projectiles = [];
    g.stageEvidence = null;
    if (window.propSystem) window.propSystem.props = [];
    if (window.weaponSystem && typeof window.weaponSystem.reset === 'function') {
      window.weaponSystem.reset();
    }
    if (window.allyManager && typeof window.allyManager.reset === 'function') {
      window.allyManager.reset();
    }
    g.arenaLocked = true;
    g.arenaMinX = 60;
    g.arenaMaxX = 1220;
    g.combatMode = 'DUEL';
    g.camera.x = 0;
    g.camera.maxX = 0;

    this._configureLocalAndRemotePlayers(room || this.room, 'pvp');
    if (!this.isSpectator) {
      this.triggerVsSplash(room || this.room);
    }

    const specBar = this._el('online-spectator-bar');
    if (specBar && specBar.classList) {
      specBar.classList.toggle('hidden', !this.isSpectator);
      const specLabel = this._el('spectator-room-label');
      if (specLabel && this.isSpectator) {
        const phaseTxt = (this.roomMode === 'tournament' && this.tournamentBracket?.phase)
          ? ` (${this.tournamentBracket.phase.toUpperCase()})`
          : '';
        specLabel.textContent = `👁 KHÁN GIẢ #${(room || this.room)?.code || ''}${phaseTxt}`;
      }
    }

    if (window.uiManager) {
      if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
      if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
      if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
      window.uiManager.hideBossHUD();
      window.uiManager.setObjective(this.isSpectator
        ? '👁 ĐANG XEM TRẬN ĐẤU TRỰC TIẾP — BẤM CỔ VŨ CHO HAI VÕ SĨ!'
        : (this.roomMode === 'tournament'
          ? '🏆 GIẢI ĐẤU LÔI ĐÀI 4P — HẠ GỤC ĐỐI THỦ ĐỂ ĐI TIẾP!'
          : '⚔️ ĐẤU VÕ ĐÀI 1V1 ONLINE — HẠ GỤC ĐỐI THỦ!'));
      window.uiManager.showAlertBanner(this.isSpectator
        ? '👁 ĐÃ VÀO KHÁN ĐÀI XEM TRẬN TRỰC TIẾP!'
        : (this.roomMode === 'tournament' ? '🏆 TRẬN ĐẤU GIẢI 4P BẮT ĐẦU!' : '⚔️ VÕ ĐÀI 1V1 BẮT ĐẦU!'));
    }
    this._syncAccum = 999;
    this._resetRematchButton(false);
    this.updateMatchBar();
  }

  startRaidCoopMatch(room = null) {
    const g = window.game;
    const rm = window.raidManager;
    if (!g || !rm) return;
    this.installHooks();
    if (room && Number.isFinite(Number(room.matchEpoch))) {
      this._matchEpoch = Number(room.matchEpoch);
    } else if (!this._matchEpoch) {
      this._matchEpoch = 1;
    }
    this.isActive = true;
    this.mode = 'raid';
    this._roundOver = false;
    this._syncAccum = 999;
    this._enemySyncAccum = 0;
    this._nextNetId = 1;
    this._lastSentState = null;
    this._lastSentFacing = null;
    this._lastSentCombo = 0;
    this._lastSentX = null;
    this._lastSentY = null;
    this._lastSentZ = null;
    this._lastSentHp = null;
    this._lastSentFiendsSig = '';
    this._coopHitSeq = 0;
    this._lastCoopHitAck = 0;
    this._coopSyncSeq = 0;
    this._lastCoopSyncSeq = 0;
    this._processedCoopHitSeqs = new Set();
    this._lastCoopWaveIndex = 0;
    this._lastRaidStageTitle = '';
    this._sentStateSeq = this._sentStateSeq || 0;
    this._lastPeerPacketAt = Date.now();
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    if (this._processedHitSeqs) this._processedHitSeqs.clear();

    const rId = (room && room.raidId) || this.raidId || rm.selectedRaidId || 'thuy_cac';
    const dId = (room && room.diffId) || this.diffId || rm.selectedDiffId || 'normal';
    this.raidId = rId;
    this.diffId = dId;
    const zone = rm.getZone(rId);
    const diff = rm.getDifficulty(dId);
    this.stageId = zone.arenaStage || 9;

    const myAlly = (this.allyId && this.allyId !== this.charId) ? this.allyId : 'auto';
    if (window.saveManager && typeof window.saveManager.setSelectedAlly === 'function') {
      window.saveManager.setSelectedAlly(myAlly);
    }
    if (window.allyManager) {
      window.allyManager.selectedAllyId = myAlly;
    }

    rm.startOnlineMatch(rId, dId, this.slot);
    g._onlinePauseOpen = false;
    g.stageCompletedPending = false;
    if (this.slot !== 1) {
      g.enemies = [];
      g.activeWaves = [];
    }

    this._configureLocalAndRemotePlayers(room || this.room, 'coop');
    const hudEl = this._el('hud');
    if (hudEl && hudEl.classList) hudEl.classList.remove('opfp-pvp-active');
    const arenaHud = this._el('online-pvp-arena-hud');
    if (arenaHud && arenaHud.classList) arenaHud.classList.add('hidden');

    if (window.uiManager) {
      if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
      if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
      if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
      window.uiManager.setObjective(`🐉 RAID 2P [1/${zone.stages.length}]: ${zone.stages[0].title.toUpperCase()}`);
      window.uiManager.showAlertBanner(`🐉 ĐỘT KÍCH 2P: ${zone.name} [${diff.name}]`);
    }
    this._syncAccum = 999;
    this._resetRematchButton(false);
    this.updateMatchBar();
  }

  startCoopMatch(room = null) {
    const g = window.game;
    if (!g) return;
    this.installHooks();
    if (room && Number.isFinite(Number(room.matchEpoch))) {
      this._matchEpoch = Number(room.matchEpoch);
    } else if (!this._matchEpoch) {
      this._matchEpoch = 1;
    }
    this.isActive = true;
    this.mode = 'coop';
    this._roundOver = false;
    this._syncAccum = 999;
    this._enemySyncAccum = 0;
    this._nextNetId = 1;
    this._lastSentState = null;
    this._lastSentFacing = null;
    this._lastSentCombo = 0;
    this._lastSentX = null;
    this._lastSentY = null;
    this._lastSentZ = null;
    this._lastSentHp = null;
    this._lastSentFiendsSig = '';
    this._coopHitSeq = 0;
    this._lastCoopHitAck = 0;
    this._coopSyncSeq = 0;
    this._lastCoopSyncSeq = 0;
    this._processedCoopHitSeqs = new Set();
    this._lastCoopWaveIndex = 0;
    this._sentStateSeq = this._sentStateSeq || 0;
    this._lastPeerPacketAt = Date.now();
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    if (this._processedHitSeqs) this._processedHitSeqs.clear();

    const targetStage = Math.max(1, Math.min(21, Number((room && room.stageId) || this.stageId) || 1));
    this.stageId = targetStage;
    const myAlly = (this.allyId && this.allyId !== this.charId) ? this.allyId : 'auto';
    if (window.saveManager && typeof window.saveManager.setSelectedAlly === 'function') {
      window.saveManager.setSelectedAlly(myAlly);
    }
    if (window.allyManager) {
      window.allyManager.selectedAllyId = myAlly;
    }
    this._startStageClean(targetStage);
    g._onlinePauseOpen = false;
    g.stageCompletedPending = false;
    g.stageElapsedTime = 0;
    g.stageEvidence = null;
    if (this.slot === 2) {
      g.enemies = [];
      g.activeWaves = [];
    }

    this._configureLocalAndRemotePlayers(room || this.room, 'coop');
    const hudEl = this._el('hud');
    if (hudEl && hudEl.classList) hudEl.classList.remove('opfp-pvp-active');
    const arenaHud = this._el('online-pvp-arena-hud');
    if (arenaHud && arenaHud.classList) arenaHud.classList.add('hidden');

    if (window.uiManager) {
      if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
      if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
      if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
      window.uiManager.setObjective(`🤝 2P CO-OP MÀN ${targetStage} — HỢP LỰC HẠ BOSS!`);
      window.uiManager.showAlertBanner(`🤝 XUẤT TRẬN CO-OP MÀN ${targetStage}!`);
    }
    this._syncAccum = 999;
    this._resetRematchButton(false);
    this.updateMatchBar();
  }

  startRaidCoopMatch(room = null) {
    const g = window.game;
    const rm = window.raidManager;
    if (!g || !rm) return;
    this.installHooks();
    if (room && Number.isFinite(Number(room.matchEpoch))) {
      this._matchEpoch = Number(room.matchEpoch);
    } else if (!this._matchEpoch) {
      this._matchEpoch = 1;
    }
    this.isActive = true;
    this.mode = 'raid';
    this._roundOver = false;
    this._syncAccum = 999;
    this._enemySyncAccum = 0;
    this._nextNetId = 1;
    this._lastSentState = null;
    this._lastSentFacing = null;
    this._lastSentCombo = 0;
    this._lastSentX = null;
    this._lastSentY = null;
    this._lastSentZ = null;
    this._lastSentHp = null;
    this._lastSentFiendsSig = '';
    this._coopHitSeq = 0;
    this._lastCoopHitAck = 0;
    this._coopSyncSeq = 0;
    this._lastCoopSyncSeq = 0;
    this._processedCoopHitSeqs = new Set();
    this._lastCoopWaveIndex = 0;
    this._lastRaidStageTitle = '';
    this._sentStateSeq = this._sentStateSeq || 0;
    this._lastPeerPacketAt = Date.now();
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    if (this._processedHitSeqs) this._processedHitSeqs.clear();

    const rId = (room && room.raidId) || this.raidId || rm.selectedRaidId || 'thuy_cac';
    const dId = (room && room.diffId) || this.diffId || rm.selectedDiffId || 'normal';
    this.raidId = rId;
    this.diffId = dId;
    const zone = rm.getZone(rId);
    const diff = rm.getDifficulty(dId);
    this.stageId = zone.arenaStage || 9;

    const myAlly = (this.allyId && this.allyId !== this.charId) ? this.allyId : 'auto';
    if (window.saveManager && typeof window.saveManager.setSelectedAlly === 'function') {
      window.saveManager.setSelectedAlly(myAlly);
    }
    if (window.allyManager) {
      window.allyManager.selectedAllyId = myAlly;
    }

    rm.startOnlineMatch(rId, dId, this.slot);
    g._onlinePauseOpen = false;
    g.stageCompletedPending = false;
    if (this.slot !== 1) {
      g.enemies = [];
      g.activeWaves = [];
    }

    this._configureLocalAndRemotePlayers(room || this.room, 'coop');
    const hudEl = this._el('hud');
    if (hudEl && hudEl.classList) hudEl.classList.remove('opfp-pvp-active');
    const arenaHud = this._el('online-pvp-arena-hud');
    if (arenaHud && arenaHud.classList) arenaHud.classList.add('hidden');

    if (window.uiManager) {
      if (typeof window.uiManager.hidePause === 'function') window.uiManager.hidePause();
      if (typeof window.uiManager.hideGameOver === 'function') window.uiManager.hideGameOver();
      if (typeof window.uiManager.hideStageClear === 'function') window.uiManager.hideStageClear();
      window.uiManager.setObjective(`🐉 RAID 2P [1/${zone.stages.length}]: ${zone.stages[0].title.toUpperCase()}`);
      window.uiManager.showAlertBanner(`🐉 ĐỘT KÍCH 2P: ${zone.name} [${diff.name}]`);
    }
    this._syncAccum = 999;
    this._resetRematchButton(false);
    this.updateMatchBar();
  }

  triggerVsSplash(room = null) {
    const splash = this._el('online-vs-splash');
    if (!splash || !splash.classList || typeof splash.tagName !== 'string') {
      this._introLockTimer = 0;
      return;
    }
    const { f1, f2 } = this._getActiveMatchPlayers(room);
    const p1 = f1 || { slot: 1, name: this.slot === 1 ? this.playerName : (this.remotePlayer && this.remotePlayer.displayName) || 'P1', charId: this.slot === 1 ? this.charId : (this.remotePlayer && this.remotePlayer.charId) || 'nghi', skinId: this.skinId };
    const p2 = f2 || { slot: 2, name: this.slot === 2 ? this.playerName : (this.remotePlayer && this.remotePlayer.displayName) || 'P2', charId: this.slot === 2 ? this.charId : (this.remotePlayer && this.remotePlayer.charId) || 'bichlam', skinId: 'default' };
    const m1 = this._getCharMeta(p1.charId, p1.skinId);
    const m2 = this._getCharMeta(p2.charId, p2.skinId);
    const setTxt = (id, t) => { const e = this._el(id); if (e) e.textContent = t; };
    const setSrc = (id, s) => { const e = this._el(id); if (e) e.src = s; };
    setSrc('opfp-vs-p1-img', m1.avatar);
    setTxt('opfp-vs-p1-name', (p1.name || m1.name).toUpperCase());
    setTxt('opfp-vs-p1-title', m1.title);
    setSrc('opfp-vs-p2-img', m2.avatar);
    setTxt('opfp-vs-p2-name', (p2.name || m2.name).toUpperCase());
    setTxt('opfp-vs-p2-title', m2.title);
    setSrc('opfp-vs-foot-p1-img', m1.avatar);
    setTxt('opfp-vs-foot-p1-name', (p1.name || m1.name).toUpperCase());
    setSrc('opfp-vs-foot-p2-img', m2.avatar);
    setTxt('opfp-vs-foot-p2-name', (p2.name || m2.name).toUpperCase());
    setTxt('opfp-vs-countdown', '3');

    splash.classList.remove('hidden');
    this._introLockTimer = 2.4;
    if (this._vsTimerIds) this._vsTimerIds.forEach((tid) => clearTimeout(tid));
    this._vsTimerIds = [
      setTimeout(() => setTxt('opfp-vs-countdown', '2'), 650),
      setTimeout(() => setTxt('opfp-vs-countdown', '1'), 1300),
      setTimeout(() => setTxt('opfp-vs-countdown', 'CHIẾN!'), 1950),
      setTimeout(() => { splash.classList.add('hidden'); this._introLockTimer = 0; }, 2400)
    ];
  }

  leaveMatch(reopenLobby = true, opts = {}) {
    this._stopQmAutoStart();
    if (!opts.skipServerNotify && this.room) {
      this.send({ type: 'leave_room' });
    }
    this.isActive = false;
    this.isSpectator = false;
    this.spectatorFighters = null;
    this.cheerParticles = [];
    this._remoteUltZones = [];
    this._myMatchSlot = 0;
    const specBar = this._el('online-spectator-bar');
    if (specBar && specBar.classList) specBar.classList.add('hidden');
    if (!opts.keepRoom) {
      this.room = null;
      this.slot = 0;
      this._resumeRoomCode = null;
      this._lastChatRoomCode = null;
      this._clearChatLog();
    }
    this.remotePlayer = null;
    this._roundOver = false;
    this._introLockTimer = 0;
    this._lastPeerPacketAt = 0;
    this._peerLostWarned = false;
    if (this._pendingHits) this._pendingHits.clear();
    if (this._processedHitSeqs) this._processedHitSeqs.clear();
    this.pvpScores = { p1: 0, p2: 0 };
    this._resetRematchButton(false);
    this._closePvpResultBook();
    if (this._vsTimerIds) {
      this._vsTimerIds.forEach((tid) => clearTimeout(tid));
      this._vsTimerIds = null;
    }
    if (this.quickMatchState !== 'ready') {
      this.setQuickMatchState('ready');
    }
    const bar = this._el('online-match-bar');
    if (bar && bar.classList) bar.classList.add('hidden');
    const arenaHud = this._el('online-pvp-arena-hud');
    if (arenaHud && arenaHud.classList) arenaHud.classList.add('hidden');
    const splash = this._el('online-vs-splash');
    if (splash && splash.classList) splash.classList.add('hidden');
    const hudEl = this._el('hud');
    if (hudEl && hudEl.classList) hudEl.classList.remove('opfp-pvp-active');
    if (window.game && window.game.player && typeof window.game.player.clearAllDebuffs === 'function') {
      window.game.player.clearAllDebuffs();
    }
    if (window.game && typeof window.game.returnToMenu === 'function') {
      window.game.returnToMenu();
    }
    if (reopenLobby) {
      this.openModal();
    }
  }

  _closePvpResultBook() {
    if (this._pvpBookTimer) {
      clearTimeout(this._pvpBookTimer);
      this._pvpBookTimer = null;
    }
    const g = window.game;
    if (g) {
      g.pvpVictoryZoom = 0;
      g.pvpVictoryTarget = null;
      g._pvpVictoryLoser = null;
    }
    if (window.effectManager) {
      window.effectManager._crimsonScreenAlpha = 0;
      window.effectManager._crimsonScreenHold = 0;
      window.effectManager._crimsonScreenSlice = 0;
      window.effectManager._phantomCityTimer = 0;
      if (typeof window.effectManager.stopOniInfernalDomain === 'function') {
        window.effectManager.stopOniInfernalDomain();
      }
      if (typeof window.effectManager.stopCyberpunkDomain === 'function') {
        window.effectManager.stopCyberpunkDomain();
      }
    }
    const modal = this._el('pvp-result-book-modal');
    const book = this._el('pvp-tome-book');
    if (book && book.classList) book.classList.remove('is-open');
    if (modal) {
      if (window.uiCore && typeof window.uiCore.hideModal === 'function') {
        window.uiCore.hideModal(modal);
      } else if (modal.classList) {
        modal.classList.add('hidden');
      }
    }
  }

  _openPvpResultBook(summary) {
    if (!this.isActive || this.mode !== 'pvp' || !this._roundOver) return;
    const modal = this._el('pvp-result-book-modal');
    if (!modal) return;
    const setTxt = (id, v) => { const e = this._el(id); if (e) e.textContent = v; };
    const setW = (id, pct) => { const e = this._el(id); if (e && e.style) e.style.width = `${Math.max(0, Math.min(100, pct))}%`; };

    const reasonMap = {
      ko: { title: 'HẠ ĐO VÁN (K.O)', desc: 'Sinh lực đối thủ đã cạn kiệt hoàn toàn trên võ đài.' },
      timeout: { title: 'HẾT GIỜ — HƠN SINH LỰC', desc: 'Hết 99 giây thi đấu — bên có tỉ lệ sinh lực cao hơn giành chiến thắng.' },
      forfeit: { title: 'ĐỐI THỦ RỜI TRẬN', desc: 'Đối phương rút lui giữa trận — xử thắng tuyệt đối tại võ đài.' },
      disconnect: { title: 'ĐỐI THỦ MẤT KẾT NỐI', desc: 'Đối phương mất kết nối — bạn được xử thắng hiệp đấu.' }
    };
    const rInfo = reasonMap[summary.reason] || { title: 'KẾT THÚC HIỆP ĐẤU', desc: 'Phân định thắng thua tại Đấu Đài 1v1.' };

    const mins = Math.floor((summary.durationSec || 0) / 60);
    const secs = Math.floor((summary.durationSec || 0) % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    setTxt('pvp-book-round-badge', `HIỆP ${summary.roundNum || 1} • VÕ ĐÀI 1V1`);
    setTxt('pvp-book-duration', `⏱ ${timeStr}`);

    const seal = this._el('pvp-book-outcome-seal');
    if (seal) {
      seal.textContent = summary.iWon ? 'CHIẾN THẮNG' : 'BẠI TRẬN';
      if (seal.classList) {
        seal.classList.toggle('is-win', !!summary.iWon);
        seal.classList.toggle('is-lose', !summary.iWon);
      }
    }

    const winImg = this._el('pvp-book-winner-img');
    if (winImg && summary.winnerMeta?.avatar) {
      winImg.src = summary.winnerMeta.avatar;
      winImg.alt = summary.winnerName || 'Người thắng';
    }
    setTxt('pvp-book-winner-kicker', summary.iWon ? '👑 BẠN ĐÃ CHIẾN THẮNG' : '👑 ĐỐI THỦ CHIẾN THẮNG');
    setTxt('pvp-book-winner-name', summary.winnerName || 'Võ Sĩ');
    setTxt('pvp-book-winner-char', summary.winnerLabel || '');
    setTxt('pvp-book-reason-title', rInfo.title);
    setTxt('pvp-book-reason-desc', rInfo.desc);

    setTxt('pvp-book-score-p1', String(summary.scores?.p1 || 0));
    setTxt('pvp-book-score-p2', String(summary.scores?.p2 || 0));

    setTxt('pvp-book-p1-name', summary.p1Name || '1P Võ Sĩ');
    setTxt('pvp-book-p1-hp-pct', `${summary.p1Pct}% HP`);
    setTxt('pvp-book-p1-hero', summary.p1Hero || '');
    setW('pvp-book-p1-bar', summary.p1Pct);

    setTxt('pvp-book-p2-name', summary.p2Name || '2P Võ Sĩ');
    setTxt('pvp-book-p2-hp-pct', `${summary.p2Pct}% HP`);
    setTxt('pvp-book-p2-hero', summary.p2Hero || '');
    setW('pvp-book-p2-bar', summary.p2Pct);

    const p1Row = this._el('pvp-book-p1-card');
    const p2Row = this._el('pvp-book-p2-card');
    if (p1Row && p1Row.classList) p1Row.classList.toggle('is-winner', summary.winnerSlot === 1);
    if (p2Row && p2Row.classList) p2Row.classList.toggle('is-winner', summary.winnerSlot === 2);

    const bookBtn = this._el('btn-pvp-book-rematch');
    if (bookBtn) {
      bookBtn.disabled = !!this._rematchRequested;
      bookBtn.textContent = this._rematchRequested ? '⏳ CHỜ ĐỒNG Ý (1/2)' : '🔄 ĐẤU LẠI';
    }
    setTxt('pvp-book-rematch-status', '');

    if (window.uiCore && typeof window.uiCore.showModal === 'function') {
      window.uiCore.showModal(modal);
    } else if (modal.classList) {
      modal.classList.remove('hidden');
    }
    const book = this._el('pvp-tome-book');
    if (book && book.classList) {
      book.classList.remove('is-open');
      setTimeout(() => { if (book.classList) book.classList.add('is-open'); }, 260);
    }
  }

  _triggerPvpVictorySequence(msg, iWon) {
    if (this._pvpBookTimer) {
      clearTimeout(this._pvpBookTimer);
      this._pvpBookTimer = null;
    }
    const g = window.game;
    const mySide = (this.roomMode === 'tournament' && (this._myMatchSlot === 1 || this._myMatchSlot === 2))
      ? this._myMatchSlot
      : (this.slot || 1);
    const winnerSlot = Number(msg.winnerSlot) || (iWon ? mySide : (mySide === 1 ? 2 : 1));
    const winnerEntity = iWon ? (g && g.player) : this.remotePlayer;
    const loserEntity = iWon ? this.remotePlayer : (g && g.player);
    let isOniVictory = false;
    let isPhantomVictory = false;
    let isNamCheoV2Victory = false;
    let isCyberDaoTuVictory = false;
    let isNoelSantaVictory = false;

    if (loserEntity) {
      loserEntity.vx = 0;
      loserEntity.vy = 0;
    }
    if (winnerEntity) {
      winnerEntity.vx = 0;
      winnerEntity.vy = 0;
      winnerEntity.vz = 0;
      winnerEntity.z = 0;
      winnerEntity.isDead = false;
      winnerEntity.isAttacking = false;
      isOniVictory = winnerEntity.charId === 'thienkhanh' && winnerEntity.equippedSkin === 'quydaxoa';
      isPhantomVictory = winnerEntity.charId === 'vananh' && winnerEntity.equippedSkin === 'sieutrom';
      isNamCheoV2Victory = winnerEntity.charId === 'bichlam' && winnerEntity.equippedSkin === 'namcheo_v2';
      isCyberDaoTuVictory = winnerEntity.charId === 'daotu' && winnerEntity.equippedSkin === 'cyberpunk';
      isNoelSantaVictory = winnerEntity.charId === 'vinhtam' && winnerEntity.equippedSkin === 'noel_santa';
      const vState = isOniVictory ? 'victory_quydaxoa' : (isPhantomVictory ? 'victory_sieutrom' : (isNamCheoV2Victory ? 'victory_namcheo_v2' : (isCyberDaoTuVictory ? 'victory_daotu_cyberpunk' : (isNoelSantaVictory ? 'victory_noel_santa' : 'victory'))));
      const vDur = isOniVictory ? 4.65 : (isPhantomVictory ? 4.25 : (isNamCheoV2Victory ? 4.35 : (isCyberDaoTuVictory ? 4.55 : (isNoelSantaVictory ? 4.2 : 2.1))));
      if (typeof winnerEntity.setState === 'function') {
        winnerEntity.setState(vState, vDur);
      } else {
        winnerEntity.state = vState;
        winnerEntity.stateTimer = 0;
        winnerEntity.stateDuration = vDur;
        winnerEntity.animTime = 0;
      }
      winnerEntity._prevSkillP = -0.01;
      if (isOniVictory && loserEntity) {
        loserEntity.vx = 0;
        loserEntity.vy = 0;
        loserEntity.vz = 0;
        loserEntity.z = 0;
        loserEntity.facing = winnerEntity.facing ? -winnerEntity.facing : -1;
        if (typeof loserEntity.setState === 'function') {
          loserEntity.setState('oni_slash_suspend', 1.90);
        } else {
          loserEntity.state = 'oni_slash_suspend';
          loserEntity.stateTimer = 0;
          loserEntity.stateDuration = 1.90;
          loserEntity.animTime = 0;
        }
        if (window.effectManager && typeof window.effectManager.createOniSuspendedSlash === 'function') {
          window.effectManager.createOniSuspendedSlash(
            loserEntity.x || (winnerEntity.x + (winnerEntity.facing || 1) * 90),
            loserEntity.y || 580,
            winnerEntity.facing || 1,
            1.90,
            loserEntity
          );
        }
      }
      if (!isOniVictory && !isPhantomVictory && !isCyberDaoTuVictory && window.effectManager && typeof window.effectManager.createVictoryCelebrationAura === 'function') {
        const metaColor = (window.CHARACTERS && window.CHARACTERS[winnerEntity.charId]?.color) || '#facc15';
        window.effectManager.createVictoryCelebrationAura(winnerEntity.x, winnerEntity.y || 580, metaColor);
      }
    }
    if (g && winnerEntity) {
      g.pvpVictoryTarget = winnerEntity;
      g._pvpVictoryLoser = loserEntity || null;
      g.pvpVictoryZoom = 0.06;
    }

    const p1Ent = mySide === 2 ? this.remotePlayer : (g && g.player);
    const p2Ent = mySide === 2 ? (g && g.player) : this.remotePlayer;
    const pct = (ent) => {
      if (!ent || !ent.maxHp) return 0;
      return Math.max(0, Math.min(100, Math.round((Math.max(0, ent.hp || 0) / ent.maxHp) * 100)));
    };
    const meta1 = this._getCharMeta(p1Ent?.charId || 'nghi', p1Ent?.equippedSkin || 'default');
    const meta2 = this._getCharMeta(p2Ent?.charId || 'bichlam', p2Ent?.equippedSkin || 'default');
    const winMeta = winnerSlot === 1 ? meta1 : meta2;
    const p1Name = mySide === 1 ? this.playerName : (p1Ent?.displayName || meta1.name);
    const p2Name = mySide === 2 ? this.playerName : (p2Ent?.displayName || meta2.name);
    const winSkinName = (winnerEntity?.equippedSkin && winnerEntity.equippedSkin !== 'default' && window.SkinRegistry?.getSkin)
      ? (window.SkinRegistry.getSkin(winnerEntity.charId, winnerEntity.equippedSkin)?.name || '')
      : '';
    const scores = msg.scores || this.pvpScores || { p1: 0, p2: 0 };
    const summary = {
      iWon,
      winnerSlot,
      reason: msg.reason || 'ko',
      roundNum: Math.max(1, (scores.p1 || 0) + (scores.p2 || 0)),
      durationSec: Math.round((g && g.stageElapsedTime) || 0),
      scores,
      winnerMeta: winMeta,
      winnerName: winnerSlot === 1 ? p1Name : p2Name,
      winnerLabel: winSkinName ? `${winMeta.name} · ${winSkinName}` : winMeta.name,
      p1Name,
      p2Name,
      p1Hero: meta1.name,
      p2Hero: meta2.name,
      p1Pct: pct(p1Ent),
      p2Pct: pct(p2Ent)
    };

    const delayMs = isOniVictory ? 4750
      : (isCyberDaoTuVictory ? 4650
        : (isNamCheoV2Victory ? 4450
          : (isPhantomVictory ? 4350
            : (isNoelSantaVictory ? 4400 : 1850))));
    this._pvpBookTimer = setTimeout(() => {
      this._pvpBookTimer = null;
      this._openPvpResultBook(summary);
    }, delayMs);
    if (typeof this._pvpBookTimer.unref === 'function') this._pvpBookTimer.unref();
  }

  updateMatchBar() {
    const bar = this._el('online-match-bar');
    const arenaHud = this._el('online-pvp-arena-hud');
    const hudEl = this._el('hud');
    if (!bar) return;
    const toggleClassIfChanged = (el, cls, shouldHave) => {
      if (!el || !el.classList || typeof el.classList.contains !== 'function') return;
      if (el.classList.contains(cls) !== !!shouldHave) {
        el.classList.toggle(cls, !!shouldHave);
      }
    };
    const setTxtIfChanged = (el, val) => {
      if (el && el.textContent !== val) el.textContent = val;
    };
    const setWidthIfChanged = (el, val) => {
      if (el && el.style && el.style.width !== val) el.style.width = val;
    };

    if (!this.isActive) {
      toggleClassIfChanged(bar, 'hidden', true);
      toggleClassIfChanged(arenaHud, 'hidden', true);
      toggleClassIfChanged(hudEl, 'opfp-pvp-active', false);
      return;
    }
    toggleClassIfChanged(bar, 'hidden', !!(this.mode === 'pvp' && this._roundOver));
    toggleClassIfChanged(bar, 'with-arena-hud', this.mode === 'pvp');
    toggleClassIfChanged(arenaHud, 'hidden', this.mode !== 'pvp');
    toggleClassIfChanged(hudEl, 'opfp-pvp-active', this.mode === 'pvp');

    const modeEl = this._el('online-hud-mode');
    const roomEl = this._el('online-hud-room');
    const scoreEl = this._el('online-hud-score');
    const pingEl = this._el('online-hud-ping');

    setTxtIfChanged(modeEl, this.mode === 'raid'
      ? `🐉 RAID 2P • ${(this.raidId || '').toUpperCase()}`
      : (this.mode === 'coop'
        ? `🤝 2P CO-OP MÀN ${this.stageId}`
        : (this.roomMode === 'tournament'
          ? `🏆 LÔI ĐÀI 4P${this.isSpectator ? ' · KHÁN GIẢ' : ''}`
          : (this.isSpectator ? '👁 XEM 1v1 TRỰC TIẾP' : '⚔️ 1v1 ĐẤU TRƯỜNG'))));
    setTxtIfChanged(roomEl, `PHÒNG: ${(this.room && this.room.code) || 'LOCAL'}`);
    if (scoreEl) {
      if (this.mode === 'pvp') {
        setTxtIfChanged(scoreEl, `TỶ SỐ ${this.pvpScores.p1 || 0} - ${this.pvpScores.p2 || 0}`);
      } else if (this.remotePlayer) {
        setTxtIfChanged(scoreEl, `ĐỒNG ĐỘI: ${Math.ceil(this.remotePlayer.hp || 0)}/${this.remotePlayer.maxHp || 1000} HP`);
      }
    }
    if (pingEl) {
      const gap = this._lastPeerPacketAt ? Date.now() - this._lastPeerPacketAt : 0;
      const lost = !this.connected || gap > 5000;
      const unstable = gap > 1800 || this.pingMs > 180;
      pingEl.setAttribute?.('data-connection', lost ? 'lost' : unstable ? 'unstable' : 'connected');
      setTxtIfChanged(pingEl, lost ? 'Mất tín hiệu' : `${this.pingMs > 0 ? this.pingMs + ' ms' : 'Đo ping…'}${unstable ? ' · Chập chờn' : ''}`);
    }

    if (this.mode === 'pvp' && arenaHud && window.game && window.game.player) {
      const g = window.game;
      const pLocal = g.player;
      const pRemote = this.remotePlayer;
      const mySide = (this.roomMode === 'tournament' && (this._myMatchSlot === 1 || this._myMatchSlot === 2))
        ? this._myMatchSlot
        : this.slot;
      const p1 = (this.isSpectator && this.spectatorFighters)
        ? this.spectatorFighters[1]
        : (mySide === 2 ? pRemote : pLocal);
      const p2 = (this.isSpectator && this.spectatorFighters)
        ? this.spectatorFighters[2]
        : (mySide === 2 ? pLocal : pRemote);
      const syncSide = (prefix, ent, wins) => {
        if (!ent) return;
        const slotNum = (prefix === 'opfp-p1' ? 1 : 2);
        const isLocalSide = !this.isSpectator && (mySide === slotNum || (mySide !== 1 && mySide !== 2 && slotNum === 1));
        const sideEl = this._el(`${prefix}-side`);
        toggleClassIfChanged(sideEl, 'is-local-side', isLocalSide);
        toggleClassIfChanged(sideEl, 'is-enemy-side', !isLocalSide);
        const meta = this._getCharMeta(ent.charId, ent.equippedSkin);
        const av = this._el(`${prefix}-avatar`);
        const nm = this._el(`${prefix}-name`);
        const hp = this._el(`${prefix}-hp`);
        const ht = this._el(`${prefix}-hp-txt`);
        const en = this._el(`${prefix}-en`);
        const dt = this._el(`${prefix}-dots`);
        if (av && av.dataset && av.dataset.srcPath !== meta.avatar) {
          av.dataset.srcPath = meta.avatar;
          av.src = meta.avatar;
        } else if (av && !av.dataset && av.getAttribute && av.getAttribute('src') !== meta.avatar) {
          av.src = meta.avatar;
        }
        setTxtIfChanged(nm, (!this.isSpectator && mySide === slotNum) ? this.playerName : (ent.displayName || meta.name));
        const maxH = Math.max(1, ent.maxHp || 1000);
        const curH = Math.max(0, Math.round(ent.hp || 0));
        setWidthIfChanged(hp, `${Math.max(0, Math.min(100, (curH / maxH) * 100))}%`);
        setTxtIfChanged(ht, `${curH}/${maxH}`);
        setWidthIfChanged(en, `${Math.max(0, Math.min(100, ((ent.energy || 0) / (ent.maxEnergy || 100)) * 100))}%`);
        const pzFill = this._el(`${prefix}-poise`);
        const pzTrack = this._el(`${prefix}-poise-track`);
        const pzTxt = this._el(`${prefix}-poise-txt`);
        const maxP = Math.max(1, ent.maxPoise || 100);
        const curP = Math.max(0, typeof ent.poise === 'number' ? ent.poise : maxP);
        const pzBroken = (ent.poiseBreakTimer || 0) > 0;
        const pzRatio = curP / maxP;
        setWidthIfChanged(pzFill, `${pzBroken ? 100 : Math.max(0, Math.min(100, pzRatio * 100))}%`);
        toggleClassIfChanged(pzTrack, 'is-low', !pzBroken && pzRatio <= 0.4);
        toggleClassIfChanged(pzTrack, 'is-critical', !pzBroken && pzRatio <= 0.18);
        toggleClassIfChanged(pzTrack, 'is-broken', pzBroken);
        setTxtIfChanged(pzTxt, pzBroken ? 'SƠ HỞ!' : `ĐỊNH LỰC ${Math.round(curP)}/${Math.round(maxP)}`);
        setTxtIfChanged(dt, '●'.repeat(Math.min(5, wins || 0)));
      };
      syncSide('opfp-p1', p1, this.pvpScores.p1);
      syncSide('opfp-p2', p2, this.pvpScores.p2);
      const roundNum = (this.pvpScores.p1 || 0) + (this.pvpScores.p2 || 0) + 1;
      const roundEl = this._el('opfp-hud-round');
      const timerEl = this._el('opfp-hud-timer');
      const scEl = this._el('opfp-hud-score');
      setTxtIfChanged(roundEl, `HIỆP ${roundNum}`);
      setTxtIfChanged(timerEl, String(Math.max(0, 99 - Math.floor(g.stageElapsedTime || 0))).padStart(2, '0'));
      setTxtIfChanged(scEl, `${this.pvpScores.p1 || 0} - ${this.pvpScores.p2 || 0}`);
    }
  }

  _syncRemoteDebuffs() {
    const rp = this.remotePlayer;
    if (!rp || this.mode !== 'pvp') return;
    const prev = rp._lastSyncDebuffs || (rp._lastSyncDebuffs = {});
    const newlyApplied = {};
    let hasNew = false;
    const check = (key, field) => {
      const val = rp[field] || 0;
      if (val > (prev[key] || 0) + 0.15) {
        newlyApplied[field] = val;
        hasNew = true;
      }
      prev[key] = val;
    };
    check('bleed', 'bleedTimer');
    check('burn', 'burnTimer');
    check('chill', 'chillTimer');
    check('frozen', 'frozenTimer');
    check('stun', 'stunTimer');
    check('armorBreak', 'armorBreakTimer');
    if (hasNew) {
      this.send({ type: 'pvp_hit', epoch: this._matchEpoch || 1, damage: 0, debuffs: newlyApplied });
    }
  }

  updateCheerParticles(dt) {
    if (!Array.isArray(this.cheerParticles) || !this.cheerParticles.length) return;
    for (let i = this.cheerParticles.length - 1; i >= 0; i--) {
      const cp = this.cheerParticles[i];
      cp.life -= dt;
      cp.y += (cp.vy || -80) * dt;
      if (cp.life <= 0) this.cheerParticles.splice(i, 1);
    }
  }

  renderSpectatorCheers(ctx) {
    if (!ctx || !Array.isArray(this.cheerParticles) || !this.cheerParticles.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    for (const cp of this.cheerParticles) {
      const alpha = Math.max(0, Math.min(1, cp.life / (cp.maxLife || 2.2)));
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${cp.emote} ${cp.label || ''}`.trim(), cp.x, cp.y);
      ctx.font = 'bold 12px Montserrat, sans-serif';
      ctx.fillStyle = '#facc15';
      ctx.fillText(cp.senderName || 'Khán giả', cp.x, cp.y + 18);
    }
    ctx.restore();
  }

  updateSpectator(dt) {
    this.updateCheerParticles(dt);
    this.updateUltZones(dt);
    if (this.spectatorFighters) {
      if (this.spectatorFighters[1]) this.spectatorFighters[1].updateRemote(dt);
      if (this.spectatorFighters[2]) this.spectatorFighters[2].updateRemote(dt);
    }
    this._pingTimer += dt;
    if (this._pingTimer >= 2.0) {
      this._pingTimer = 0;
      this.send({ type: 'ping_check', t: Date.now() });
    }
    this._hudSyncAccum = (this._hudSyncAccum || 0) + dt;
    if (this._hudSyncAccum >= 0.1) {
      this._hudSyncAccum = 0;
      this.updateMatchBar();
    }
  }

  updateUltZones(dt) {
    if (!Array.isArray(this._remoteUltZones) || !this._remoteUltZones.length) return;
    const step = Math.max(0, Math.min(0.1, dt || 0.016));
    for (let i = this._remoteUltZones.length - 1; i >= 0; i--) {
      const z = this._remoteUltZones[i];
      z.life -= step;
      const owner = (this.isSpectator && this.spectatorFighters)
        ? this.spectatorFighters[Number(z.fromSlot)]
        : this.remotePlayer;
      if (owner && String(owner.state || '').startsWith('ultimate_')) {
        z.x = owner.x || z.x;
        z.y = owner.y || z.y;
        z.facing = owner.facing || z.facing;
      }
      if (z.life <= 0) {
        this._remoteUltZones.splice(i, 1);
      }
    }
  }

  renderPvpUltZones(ctx, camera) {
    if (!ctx || !camera || this.mode !== 'pvp') return;
    const zones = [];
    const lp = window.game && window.game.player;
    if (lp && lp._pvpUltZone && String(lp.state || '').startsWith('ultimate_')) {
      zones.push({ ...lp._pvpUltZone, isSelf: true, life: 1, maxLife: 1 });
    }
    if (Array.isArray(this._remoteUltZones)) {
      for (const rz of this._remoteUltZones) {
        zones.push({ ...rz, isSelf: false });
      }
    }
    if (!zones.length) return;
    ctx.save();
    for (const z of zones) {
      const b = window.PlayerUltimate?.getPvpUltZoneBounds
        ? window.PlayerUltimate.getPvpUltZoneBounds(z)
        : (() => {
            const f = z.facing === -1 ? -1 : 1;
            const ox = Number.isFinite(z.originX) ? z.originX : (z.x || 0);
            const cx = Number.isFinite(z.x) ? z.x : ox;
            const w = z.width || 270;
            const hd = z.halfDepth || 76;
            const minX = Math.min(ox - f * 24, cx - f * 24, ox + f * w, cx + f * w);
            const maxX = Math.max(ox - f * 24, cx - f * 24, ox + f * w, cx + f * w);
            return { minX, top: (z.y || 580) - hd, width: maxX - minX, height: hd * 2 };
          })();
      const left = b.minX - camera.x;
      const w = b.width;
      const top = b.top - camera.y;
      const h = b.height;
      const alpha = Math.max(0.2, Math.min(0.85, (z.life || 1) / (z.maxLife || 1)));
      const strokeCol = z.singleHit ? '#ef4444' : '#f59e0b';
      ctx.fillStyle = z.singleHit ? `rgba(239, 68, 68, ${0.14 * alpha})` : `rgba(245, 158, 11, ${0.14 * alpha})`;
      ctx.fillRect(left, top, w, h);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = strokeCol;
      ctx.setLineDash([8, 5]);
      ctx.strokeRect(left, top, w, h);
      ctx.setLineDash([]);
      ctx.font = '800 11px Montserrat, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      const label = z.singleHit ? '⚠️ VÙNG TUYỆT KỸ — PHÁ THỦ!' : '⚠️ VÙNG TUYỆT KỸ — ĐỠ [U] / NÉ';
      ctx.fillText(label, left + w / 2, top - 6);
    }
    ctx.restore();
  }

  update(dt) {
    if (!this.isActive) return;
    this.updateCheerParticles(dt);
    this.updateUltZones(dt);
    if (this.isSpectator) {
      this.updateSpectator(dt);
      return;
    }
    const g = window.game;
    if (!g || !g.player) return;

    if (!this._roundOver && this._lastPeerPacketAt > 0) {
      const gapMs = Date.now() - this._lastPeerPacketAt;
      if (gapMs > 5000 && !this._peerLostWarned) {
        this._peerLostWarned = true;
        if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
          window.uiManager.showAlertBanner('📡 MẤT TÍN HIỆU ĐỐI THỦ (>5s) — ĐANG CHỜ PHỤC HỒI...');
        }
        this._toast('📡 Mất tín hiệu đồng bộ từ người chơi kia (>5s)...');
      } else if (gapMs <= 2000 && this._peerLostWarned) {
        this._peerLostWarned = false;
        this._toast('✅ Đã khôi phục tín hiệu trận đấu!');
      }
    }

    if (this._pendingHits && this._pendingHits.size > 0 && this.mode === 'pvp' && !this._roundOver) {
      const nowMs = Date.now();
      const retryAfterMs = Math.max(450, Math.min(950, Math.round((this.pingMs || 220) * 1.8)));
      for (const [hSeq, entry] of this._pendingHits.entries()) {
        if (!entry) {
          this._pendingHits.delete(hSeq);
          continue;
        }
        const age = nowMs - entry.sentAt;
        if (age > 1600) {
          this._pendingHits.delete(hSeq);
        } else if (age > retryAfterMs && !entry.retried) {
          entry.retried = true;
          this.send(entry.packet);
        }
      }
    }

    if (this.remotePlayer && typeof this.remotePlayer.updateRemote === 'function') {
      this.remotePlayer.updateRemote(dt);
    }

    if (this.isCoopLike() && this.slot !== 1 && Array.isArray(g.enemies)) {
      const step = Math.min(0.1, Math.max(0, dt || 0.016));
      const enemyLerp = 1 - Math.exp(-22 * step);
      for (const enemy of g.enemies) {
        if (!enemy) continue;
        if (enemy._optimisticHpLockTimer > 0) {
          enemy._optimisticHpLockTimer = Math.max(0, enemy._optimisticHpLockTimer - step);
        }
        if (Number.isFinite(enemy._netTargetX)) enemy.x += (enemy._netTargetX - enemy.x) * enemyLerp;
        if (Number.isFinite(enemy._netTargetY)) enemy.y += (enemy._netTargetY - enemy.y) * enemyLerp;
        if (Number.isFinite(enemy._netTargetZ)) enemy.z = (enemy.z || 0) + (enemy._netTargetZ - (enemy.z || 0)) * enemyLerp;
      }
    }

    this._syncRemoteDebuffs();

    if (this.mode === 'pvp' && !this._roundOver && g.player.hp <= 0) {
      this._roundOver = true;
      g.player.isDead = true;
      g.player.invincibleTimer = 999;
      const myMatchSlot = (this.roomMode === 'tournament' && (this._myMatchSlot === 1 || this._myMatchSlot === 2))
        ? this._myMatchSlot
        : (this.slot || 1);
      const oppSlot = myMatchSlot === 1 ? 2 : 1;
      this.send({ type: 'match_result', epoch: this._matchEpoch || 1, winnerSlot: oppSlot });
      const rematchBtn = this._el('btn-online-rematch');
      if (rematchBtn && rematchBtn.classList) rematchBtn.classList.remove('hidden');
    }

    const p = g.player;
    const curState = p.state || 'idle';
    const curFacing = p.facing || 1;
    const curCombo = p.comboStep || 0;
    const curX = Math.round(p.x || 0);
    const curY = Math.round(p.y || 580);
    const curZ = Math.round(p.z || 0);
    const curHp = Math.round(p.hp || 0);
    const curGuard = Math.round(p.guardGauge ?? 100);
    const curPoiseQ = Math.round((p.poise ?? p.maxPoise ?? 100) / 4) + ((p.poiseBreakTimer || 0) > 0 ? 1000 : 0);

    const activeFiends = Array.isArray(p._summonedFiends)
      ? p._summonedFiends
          .filter((f) => f && f.life > 0)
          .map((f) => ({
            id: f.id,
            x: Math.round(f.x || 0),
            y: Math.round(f.y || 580),
            facing: f.facing >= 0 ? 1 : -1,
            life: +Math.max(0.05, f.life || 0).toFixed(2),
            maxLife: +(f.maxLife || 6).toFixed(2),
            slash: (f.slashTimer || 0) > 0,
            summonKind: f.summonKind || (p.equippedSkin === 'thantrung' ? 'crow' : 'imp')
          }))
      : [];
    const vinhTamGuards = p.charId === 'vinhtam'
      ? [p.getCombatReplacement?.(), ...(p.getExtraAllies?.() || [])]
          .filter((g) => g && !g.isDead && g.hp > 0)
          .slice(0, 5)
          .map((g, idx) => ({
            id: String(g.guardId || g.id || ('vtg_' + idx)),
            x: Math.round(g.x || 0),
            y: Math.round(g.y || 580),
            facing: g.facing === -1 ? -1 : 1,
            hp: Math.round(g.hp || 0),
            maxHp: Math.round(g.maxHp || 500),
            state: g.state || 'idle',
            styleType: g.styleType || 'enemy_guard'
          }))
      : [];
    const curGuardsSig = vinhTamGuards.map((g) => `${g.x}:${g.y}:${g.state}:${g.hp}`).join('|');
    const curFiendsSig = activeFiends.map((f) => `${f.id}:${f.slash ? 1 : 0}:${f.summonKind}`).join('|') + (curGuardsSig ? '#' + curGuardsSig : '');

    if (curState !== this._lastSentState || curFacing !== this._lastSentFacing || curCombo !== this._lastSentCombo || curGuard !== this._lastSentGuard || curPoiseQ !== this._lastSentPoiseQ || curFiendsSig !== this._lastSentFiendsSig) {
      this._syncAccum = 999;
    }

    const isStationaryIdle = curState === 'idle'
      && activeFiends.length === 0
      && vinhTamGuards.length === 0
      && curX === this._lastSentX
      && curY === this._lastSentY
      && curZ === this._lastSentZ
      && curHp === this._lastSentHp
      && !p.vx && !p.vy && !p.vz;
    const syncInterval = isStationaryIdle ? 0.12 : (activeFiends.length > 0 ? 0.036 : 0.028);

    this._syncAccum += dt;
    if (this._syncAccum >= syncInterval) {
      this._syncAccum = 0;
      if (!this.ws || (this.ws.bufferedAmount || 0) <= 16384) {
        this._lastSentState = curState;
        this._lastSentFacing = curFacing;
        this._lastSentCombo = curCombo;
        this._lastSentX = curX;
        this._lastSentY = curY;
        this._lastSentZ = curZ;
        this._lastSentHp = curHp;
        this._lastSentGuard = curGuard;
        this._lastSentPoiseQ = curPoiseQ;
        this._lastSentFiendsSig = curFiendsSig;
        this.send({
          type: 'player_state',
          epoch: this._matchEpoch || 1,
          state: {
            seq: ++this._sentStateSeq,
            name: this.playerName,
            charId: p.charId,
            skinId: p.equippedSkin || 'default',
            x: curX,
            y: curY,
            z: curZ,
            vx: Math.round(p.vx || 0),
            vy: Math.round(p.vy || 0),
            vz: Math.round(p.vz || 0),
            facing: curFacing,
            state: curState,
            moveVariant: p._moveVariant || null,
            comboStep: curCombo,
            stateTimer: +(p.stateTimer || 0).toFixed(2),
            stateDuration: +(p.stateDuration || 0.5).toFixed(2),
            hp: curHp,
            maxHp: Math.round(p.maxHp || 1000),
            energy: Math.round(p.energy || 0),
            stamina: Math.round(p.stamina || 100),
            shieldHp: Math.round(p.shieldHp || 0),
            guardGauge: Math.round(p.guardGauge ?? 100),
            poise: Math.round(p.poise ?? p.maxPoise ?? 100),
            maxPoise: Math.round(p.maxPoise || 100),
            poiseBreak: +(p.poiseBreakTimer || 0).toFixed(2),
            isDead: !!p.isDead,
            ackHitSeq: this._lastRecvHitSeq || 0,
            namCheoUltForm: p._namCheoUltForm || 0,
            fiends: activeFiends,
            vinhTamVisuals: p.charId === 'vinhtam' ? copyVinhTamVisuals(p._vinhTam?.objects) : undefined,
            vinhTamGuards: p.charId === 'vinhtam' ? vinhTamGuards : undefined,
            weaponType: p.weapon ? p.weapon.type : null,
            weaponDur: p.weapon ? p.weapon.dur : 0,
            bleedTimer: +(p.bleedTimer || 0).toFixed(2),
            burnTimer: +(p.burnTimer || 0).toFixed(2),
            chillTimer: +(p.chillTimer || 0).toFixed(2),
            stunTimer: +(p.stunTimer || 0).toFixed(2),
            armorBreakTimer: +(p.armorBreakTimer || 0).toFixed(2),
            invincibleTimer: +(p.invincibleTimer || 0).toFixed(2)
          }
        });
      }
    }

    if (this.isCoopLike() && this.slot === 1) {
      this._enemySyncAccum += dt;
      if (this._enemySyncAccum >= 0.045) {
        this._enemySyncAccum = 0;
        if (!this.ws || (this.ws.bufferedAmount || 0) <= 16384) {
          const enemiesPayload = (g.enemies || []).map((e) => {
            if (!e._netId) e._netId = 'e_' + (this._nextNetId++);
            return {
              netId: e._netId,
              type: e.type || 'thug',
              name: e.name || 'Kẻ Địch',
              isBoss: !!e.isBoss,
              bossClass: e.isBoss ? (e._bossClassName || (e.constructor && e.constructor.name) || null) : null,
              bossTitle: e.isBoss ? (e.title || null) : null,
              faction: e.faction || 'general',
              x: Math.round(e.x || 0),
              y: Math.round(e.y || 580),
              z: Math.round(e.z || 0),
              facing: e.facing || 1,
              state: e.state || 'idle',
              hp: Math.round(e.hp || 0),
              maxHp: Math.round(e.maxHp || 100),
              isDead: !!e.isDead,
              poise: Math.round(e.poise ?? 100),
              maxPoise: Math.round(e.maxPoise ?? 100),
              bleedTimer: +(e.bleedTimer || 0).toFixed(2),
              burnTimer: +(e.burnTimer || 0).toFixed(2),
              chillTimer: +(e.chillTimer || 0).toFixed(2),
              stunTimer: +(e.stunTimer || 0).toFixed(2),
              armorBreakTimer: +(e.armorBreakTimer || 0).toFixed(2),
              invincibleTimer: +(e.invincibleTimer || 0).toFixed(2)
            };
          });
          const activeRaid = this.mode === 'raid' && window.raidManager && window.raidManager.activeRaid ? window.raidManager.activeRaid : null;
          const raidSt = activeRaid && activeRaid.zone && activeRaid.zone.stages ? activeRaid.zone.stages[activeRaid.stageIndex] : null;
          this._coopSyncSeq = (this._coopSyncSeq || 0) + 1;
          this.send({
            type: 'coop_enemies_sync',
            epoch: this._matchEpoch || 1,
            syncSeq: this._coopSyncSeq,
            enemies: enemiesPayload,
            arenaLocked: !!g.arenaLocked,
            arenaMinX: g.arenaMinX,
            arenaMaxX: g.arenaMaxX,
            waveIndex: activeRaid ? (activeRaid.stageIndex || 0) : (g.currentWaveIndex || 0),
            raidStageTitle: raidSt ? `🐉 RAID 2P [${(activeRaid.stageIndex || 0) + 1}/${activeRaid.zone.stages.length}]: ${raidSt.title.toUpperCase()}` : null,
            ackCoopHitSeq: this._lastCoopHitAck || 0,
            cleared: !!(g.stageCompletedPending || g.state === 'STAGE_CLEAR')
          });
        }
      }
    }

    this._pingTimer += dt;
    if (this._pingTimer >= 2.0) {
      this._pingTimer = 0;
      this.send({ type: 'ping_check', t: Date.now() });
    }

    this._hudSyncAccum = (this._hudSyncAccum || 0) + dt;
    if (this._hudSyncAccum >= 0.1) {
      this._hudSyncAccum = 0;
      this.updateMatchBar();
    }
  }

  applyCoopEnemiesSync(msg) {
    const g = window.game;
    if (!g || !Array.isArray(msg.enemies)) return;
    if (Number.isFinite(msg.syncSeq)) {
      if (this._lastCoopSyncSeq && msg.syncSeq <= this._lastCoopSyncSeq) return;
      this._lastCoopSyncSeq = msg.syncSeq;
    }
    if (typeof msg.arenaLocked === 'boolean') g.arenaLocked = msg.arenaLocked;
    if (Number.isFinite(msg.arenaMinX)) g.arenaMinX = msg.arenaMinX;
    if (Number.isFinite(msg.arenaMaxX)) g.arenaMaxX = msg.arenaMaxX;

    const byId = new Map();
    for (const existing of g.enemies) {
      if (existing && existing._netId) byId.set(existing._netId, existing);
    }

    const nextList = [];
    for (const info of msg.enemies) {
      let enemy = byId.get(info.netId);
      let isNewEnemy = false;
      if (!enemy) {
        isNewEnemy = true;
        if (info.isBoss && info.bossClass && typeof window[info.bossClass] === 'function') {
          enemy = new window[info.bossClass](info.x, info.y);
          enemy.isBoss = true;
          enemy.title = info.bossTitle || enemy.title;
          g.currentBoss = enemy;
          if (window.uiManager) window.uiManager.showBossHUD(enemy);
          if (window.audioManager && typeof window.audioManager.startBossBGM === 'function') {
            window.audioManager.startBossBGM();
          }
        } else if (info.isBoss && window.stageManager) {
          const stData = window.stageManager.getCurrentStage();
          if (stData && stData.bossClass) {
            enemy = new stData.bossClass(info.x, info.y);
            enemy.isBoss = true;
            enemy.title = stData.bossTitle;
            g.currentBoss = enemy;
            if (window.uiManager) window.uiManager.showBossHUD(enemy);
            if (window.audioManager && typeof window.audioManager.startBossBGM === 'function') {
              window.audioManager.startBossBGM();
            }
          }
        }
        if (!enemy && typeof g.createEnemyInstance === 'function') {
          enemy = g.createEnemyInstance(info.type, info.x, info.y, info.faction);
        }
        if (!enemy && window.BaseEnemy) {
          enemy = new window.BaseEnemy(info.x, info.y, info.type, info.name);
        }
        if (enemy) {
          enemy._netId = info.netId;
          enemy._netTargetX = info.x;
          enemy._netTargetY = info.y;
          enemy._netTargetZ = info.z || 0;
          enemy._optimisticHpLockTimer = 0;
        }
      }
      if (!enemy) continue;

      enemy._netTargetX = info.x;
      enemy._netTargetY = info.y;
      enemy._netTargetZ = info.z || 0;
      if (isNewEnemy || Math.hypot((enemy.x || 0) - info.x, (enemy.y || 0) - info.y) > 360) {
        enemy.x = info.x;
        enemy.y = info.y;
        enemy.z = info.z || 0;
      }
      enemy.facing = info.facing || 1;
      enemy.state = info.state || 'idle';
      enemy.maxHp = info.maxHp;
      const hasCoopAck = Number.isFinite(msg.ackCoopHitSeq);
      const coopAckCovers = hasCoopAck && msg.ackCoopHitSeq >= (enemy._optimisticTargetHitSeq || 0);
      if (coopAckCovers) {
        enemy._optimisticHpLockTimer = 0;
      }
      const waitingCoopAck = hasCoopAck && msg.ackCoopHitSeq < (enemy._optimisticTargetHitSeq || 0) && enemy._optimisticHpLockTimer > 0;
      const lockedHigherEnemy = enemy._optimisticHpLockTimer > 0 && info.hp > enemy.hp;
      if (!waitingCoopAck && !lockedHigherEnemy) {
        enemy.hp = info.hp;
        enemy.isDead = !!info.isDead;
      }
      enemy.poise = info.poise;
      enemy.maxPoise = info.maxPoise;
      enemy.bleedTimer = info.bleedTimer || 0;
      enemy.burnTimer = info.burnTimer || 0;
      enemy.chillTimer = info.chillTimer || 0;
      enemy.stunTimer = info.stunTimer || 0;
      enemy.armorBreakTimer = info.armorBreakTimer || 0;
      if (Number.isFinite(info.invincibleTimer)) enemy.invincibleTimer = info.invincibleTimer;
      if (enemy.isBoss) {
        g.currentBoss = enemy;
        if (window.uiManager && typeof window.uiManager.updateBossHp === 'function') {
          window.uiManager.updateBossHp(enemy.hp, enemy.maxHp);
        }
      }
      nextList.push(enemy);
    }
    g.enemies = nextList;

    if (Number.isFinite(msg.waveIndex) && msg.waveIndex > (this._lastCoopWaveIndex || 0)) {
      this._lastCoopWaveIndex = msg.waveIndex;
      g.currentWaveIndex = msg.waveIndex;
      if (g.player && !g.player.isDead && g.player.maxHp > 0) {
        const newHp = Math.min(g.player.maxHp, (g.player.hp || 0) + g.player.maxHp * 0.25);
        g.player.hp = Math.round(newHp);
        if (window.uiManager && window.uiManager.updatePlayerHp) {
          window.uiManager.updatePlayerHp(g.player.hp, g.player.maxHp);
        }
        if (window.uiManager && window.uiManager.showAlertBanner) {
          window.uiManager.showAlertBanner('WAVE CLEARED — +25% HP');
        }
      }
    }

    if (msg.raidStageTitle && msg.raidStageTitle !== this._lastRaidStageTitle) {
      this._lastRaidStageTitle = msg.raidStageTitle;
      if (window.uiManager && typeof window.uiManager.setObjective === 'function') {
        window.uiManager.setObjective(msg.raidStageTitle);
      }
      if (window.uiManager && typeof window.uiManager.showAlertBanner === 'function') {
        window.uiManager.showAlertBanner(msg.raidStageTitle);
      }
    }

    if (msg.cleared && this.mode !== 'raid' && typeof g.triggerStageVictory === 'function' && !g.stageCompletedPending) {
      g.triggerStageVictory();
    }
  }

  applyRemoteVfx(msg) {
    const em = window.effectManager;
    const g = window.game;
    this._applyingRemoteVfx = true;
    try {
      switch (msg.kind) {
        case 'croc_bite':
          if (em && em.createCrocodileBite) em.createCrocodileBite(msg.x, msg.y, msg.dir || 1, msg.scale || 1);
          break;
        case 'dog_bite':
          if (em && em.createDogJawsBite) em.createDogJawsBite(msg.x, msg.y, msg.dir || 1, msg.scale || 1);
          break;
        case 'tiger_bite':
          if (em && em.createTigerBite) em.createTigerBite(msg.x, msg.y, msg.dir || 1, msg.scale || 1);
          break;
        case 'taoist_fiend':
          if (em && em.createTaoistFiend) {
            const remoteKind = msg.summonKind || (this.remotePlayer && this.remotePlayer.equippedSkin === 'thantrung' ? 'crow' : 'imp');
            if (msg.id && this.remotePlayer) {
              if (!Array.isArray(this.remotePlayer.remoteFiends)) this.remotePlayer.remoteFiends = [];
              let rf = this.remotePlayer.remoteFiends.find((f) => f && f.id === msg.id);
              if (rf) {
                rf._netTargetX = msg.x;
                rf._netTargetY = msg.y;
                rf.facing = msg.facing || 1;
                rf.summonKind = remoteKind;
                rf.slashTimer = Math.max(rf.slashTimer || 0, 0.22);
              } else {
                rf = {
                  id: msg.id,
                  x: msg.x,
                  y: msg.y,
                  _netTargetX: msg.x,
                  _netTargetY: msg.y,
                  facing: msg.facing || 1,
                  life: msg.life || 4.5,
                  maxLife: msg.maxLife || 4.5,
                  slashTimer: 0.2,
                  summonKind: remoteKind,
                  seed: Math.random() * 10,
                  _fromRemotePlayer: true
                };
                this.remotePlayer.remoteFiends.push(rf);
                em.createTaoistFiend(rf);
              }
            } else {
              em.createTaoistFiend({
                x: msg.x, y: msg.y, facing: msg.facing || 1,
                life: msg.life || 4.5, maxLife: msg.maxLife || 4.5, slashTimer: 0.2, summonKind: remoteKind, seed: Math.random() * 10
              });
            }
          }
          break;
        case 'slash_arc':
          if (em && em.createSlashArc) em.createSlashArc(msg.x, msg.y, msg.dir || 1, msg.radius || 75, msg.color || '#38bdf8', msg.thickness || 4);
          break;
        case 'flame_coin':
          if (em && em.createFlameCoinSlash) {
            em.createFlameCoinSlash(
              msg.x,
              msg.y,
              msg.dir || 1,
              Number.isFinite(msg.angle) ? msg.angle : 0,
              Number.isFinite(msg.radius) ? msg.radius : 72,
              msg.theme ? { theme: msg.theme } : null
            );
          }
          break;
        case 'dimensional_slash':
          if (em && em.createDimensionalSlash) {
            em.createDimensionalSlash(
              msg.x,
              msg.y,
              Number.isFinite(msg.angle) ? msg.angle : -0.3,
              Number.isFinite(msg.length) ? msg.length : 220,
              msg.color || '#38bdf8',
              msg.darkCore ? { darkCore: true, width: msg.width || 6.5 } : null
            );
          }
          break;
        case 'shock_ring':
          if (em && em.createShockRing) em.createShockRing(msg.x, msg.y, msg.color || '#facc15', msg.maxRadius || 95);
          break;
        case 'ground_slam':
          if (em && em.createGroundSlam) em.createGroundSlam(msg.x, msg.y, msg.radius || 110);
          break;
        case 'dragon_uppercut':
          if (em && em.createDragonUppercut) em.createDragonUppercut(msg.x, msg.y, msg.dir || 1);
          break;
        case 'projectile':
          if (g && typeof g.spawnProjectile === 'function') {
            const dir = Number.isFinite(msg.dirX) ? (msg.dirX >= 0 ? 1 : -1) : ((msg.vx || 0) >= 0 ? 1 : -1);
            const spd = Number.isFinite(msg.speed) ? msg.speed : (Math.abs(msg.vx || 0) || 320);
            const projOwner = (this.isSpectator && this.spectatorFighters)
              ? (this.spectatorFighters[Number(msg.fromSlot)] || { isRemotePlayer: true })
              : (this.remotePlayer || { isRemotePlayer: true });
            g.spawnProjectile(msg.x, msg.y, dir, spd, 0, projOwner, msg.pType || 'knife');
          }
          break;
        case 'enemy_projectile':
          if (g && typeof g.spawnProjectile === 'function') {
            g.spawnProjectile(msg.x, msg.y, msg.dirX || 1, msg.speed || 280, 0, { isRemoteEnemyProj: true }, msg.pType || 'stone');
          }
          break;
        case 'pvp_ult_zone':
          this._remoteUltZones = this._remoteUltZones || [];
          this._remoteUltZones.push({
            fromSlot: Number(msg.fromSlot) || 0,
            originX: Number.isFinite(Number(msg.originX)) ? Number(msg.originX) : (Number(msg.x) || 640),
            x: Number(msg.x) || 640,
            y: Number(msg.y) || 580,
            facing: msg.facing === -1 ? -1 : 1,
            width: Math.max(120, Math.min(360, Number(msg.width) || 270)),
            halfDepth: Math.max(40, Math.min(120, Number(msg.halfDepth) || 76)),
            singleHit: !!msg.singleHit,
            color: msg.color || '#ef4444',
            life: Math.max(0.4, Math.min(2.5, Number(msg.duration) || 1.3)),
            maxLife: Math.max(0.4, Math.min(2.5, Number(msg.duration) || 1.3))
          });
          if (this._remoteUltZones.length > 4) this._remoteUltZones.shift();
          break;
      }
    } finally {
      this._applyingRemoteVfx = false;
    }
  }

  installHooks() {
    if (!this._hooked && window.BaseEnemy && window.BaseEnemy.prototype && !window.BaseEnemy.prototype.__vovOnlineHooked) {
      this._hooked = true;
      window.BaseEnemy.prototype.__vovOnlineHooked = true;
      const origTakeDamage = window.BaseEnemy.prototype.takeDamage;
      window.BaseEnemy.prototype.takeDamage = function (amount, knockbackX = 0, isKnockdown = false) {
        const res = origTakeDamage.apply(this, arguments);
        const mgr = window.onlineManager;
        if (mgr && mgr.isActive && mgr.isCoopLike() && !this._applyingRemoteHit && this._netId) {
          const hitSeq = ++mgr._coopHitSeq;
          const pullToX = Number.isFinite(this._pendingPullToX) ? Math.round(this._pendingPullToX) : null;
          this._pendingPullToX = null;
          this._optimisticHpLockTimer = Math.max(1.1, Math.min(2.2, ((mgr.pingMs || 220) * 3.0) / 1000));
          this._optimisticTargetHitSeq = hitSeq;
          const coopPacket = {
            type: 'coop_hit_enemy',
            epoch: mgr._matchEpoch || 1,
            hitSeq,
            netId: this._netId,
            damage: Number(amount) || 0,
            knockbackX: Number(knockbackX) || 0,
            isKnockdown: !!isKnockdown
          };
          if (Number.isFinite(pullToX)) coopPacket.pullToX = pullToX;
          mgr.send(coopPacket);
        }
        return res;
      };
    }

    // Đồng bộ hiệu ứng chiêu thức (VFX, Cá Sấu, Tiểu Quỷ, Vật Bay) sang máy đối thủ
    const em = window.effectManager;
    if (em && !this._vfxHooked && !em.__vovOnlineVfxHooked) {
      this._vfxHooked = true;
      em.__vovOnlineVfxHooked = true;
      const om = this;
      const SKIP_REMOTE_DUP_STATES = new Set([
        'idle', 'walk', 'run', 'guard', 'hurt', 'knockdown', 'getup', 'landing', 'jump_up', 'jump_fall', 'guard_break'
      ]);
      const wrapEm = (methodName, makePayload, dedupInPvpSkill = false) => {
        const orig = em[methodName];
        if (typeof orig !== 'function') return;
        em[methodName] = function (...args) {
          const out = orig.apply(this, args);
          if (om.isActive && !om._applyingRemoteVfx) {
            if (dedupInPvpSkill && om.mode === 'pvp') {
              const lpSt = String(window.game?.player?.state || 'idle');
              if (!SKIP_REMOTE_DUP_STATES.has(lpSt)) return out;
            }
            const payload = makePayload(...args);
            if (payload) om.send({ type: 'vfx_event', epoch: om._matchEpoch || 1, ...payload });
          }
          return out;
        };
      };
      wrapEm('createCrocodileBite', (x, y, dir, scale) => ({ kind: 'croc_bite', x: Math.round(x), y: Math.round(y), dir: dir || 1, scale: scale || 1 }));
      wrapEm('createDogJawsBite', (x, y, dir, scale) => ({ kind: 'dog_bite', x: Math.round(x), y: Math.round(y), dir: dir || 1, scale: scale || 1 }));
      wrapEm('createTigerBite', (x, y, dir, scale) => ({ kind: 'tiger_bite', x: Math.round(x), y: Math.round(y), dir: dir || 1, scale: scale || 1 }));
      wrapEm('createTaoistFiend', (fiend) => fiend ? ({ kind: 'taoist_fiend', id: fiend.id, x: Math.round(fiend.x), y: Math.round(fiend.y), facing: fiend.facing || 1, life: fiend.life || 4.5, maxLife: fiend.maxLife || 4.5, summonKind: fiend.summonKind || 'imp' }) : null);
      wrapEm('createSlashArc', (x, y, dir, radius, color, thickness) => ({ kind: 'slash_arc', x: Math.round(x), y: Math.round(y), dir: dir || 1, radius, color, thickness }), true);
      wrapEm('createFlameCoinSlash', (x, y, dir, angle, radius, opts) => ({
        kind: 'flame_coin',
        x: Math.round(x),
        y: Math.round(y),
        dir: dir || 1,
        angle: Number.isFinite(angle) ? +angle.toFixed(2) : 0,
        radius: Math.round(radius || 72),
        theme: (typeof opts === 'string' ? opts : (opts && opts.theme)) || 'flame'
      }), true);
      wrapEm('createDimensionalSlash', (x, y, angle, length, color, opts) => ({
        kind: 'dimensional_slash',
        x: Math.round(x),
        y: Math.round(y),
        angle: Number.isFinite(angle) ? +angle.toFixed(2) : -0.3,
        length: Math.round(length || 220),
        color: color || '#38bdf8',
        darkCore: !!(opts && opts.darkCore),
        width: (opts && opts.width) || 5
      }), true);
      wrapEm('createShockRing', (x, y, color, maxRadius) => ({ kind: 'shock_ring', x: Math.round(x), y: Math.round(y), color, maxRadius }), true);
      wrapEm('createGroundSlam', (x, y, radius) => ({ kind: 'ground_slam', x: Math.round(x), y: Math.round(y), radius }));
      wrapEm('createDragonUppercut', (x, y, dir) => ({ kind: 'dragon_uppercut', x: Math.round(x), y: Math.round(y), dir: dir || 1 }));
    }

    if (typeof Game !== 'undefined' && Game.prototype && !Game.prototype.__vovOnlineProjHooked) {
      Game.prototype.__vovOnlineProjHooked = true;
      const origSpawnProj = Game.prototype.spawnProjectile;
      if (typeof origSpawnProj === 'function') {
        Game.prototype.spawnProjectile = function (x, y, vx, vy, damage, owner, type) {
          const out = origSpawnProj.apply(this, arguments);
          const om = window.onlineManager;
          if (om && om.isActive && !om._applyingRemoteVfx && owner === this.player) {
            om.send({ type: 'vfx_event', epoch: om._matchEpoch || 1, kind: 'projectile', x: Math.round(x), y: Math.round(y), vx: Math.round(vx || 0), vy: Math.round(vy || 0), pType: type || 'knife' });
          }
          return out;
        };
      }
    }
  }
}

class Game extends window.GameRender {
  updatePlaying(dt) {
    const om = window.onlineManager;
    if (om && om.isActive && om.mode === 'pvp') {
      if (om.isSpectator) {
        this.stageElapsedTime += dt;
        if (window.effectManager && typeof window.effectManager.update === 'function') {
          window.effectManager.update(dt);
        }
        if (typeof this.updateProjectiles === 'function') {
          this.updateProjectiles(dt);
        }
        om.updateSpectator(dt);
        this.updateCamera(dt);
        return;
      }
      if (om._introLockTimer > 0) {
        om._introLockTimer = Math.max(0, om._introLockTimer - dt);
        if (this.player && (this.player.z < 0 || this.player.vz !== 0) && typeof this.player.update === 'function') {
          this.player.update(dt, []);
        }
        if (om.remotePlayer && typeof om.remotePlayer.updateRemote === 'function') om.remotePlayer.updateRemote(dt);
        om.update(dt);
        this.updateCamera(dt);
        return;
      }
      this.stageElapsedTime += dt;
      if (window.combatSystem) window.combatSystem.update(dt);
      const remoteGuards = Array.isArray(om.remotePlayer?._remoteVinhTamGuards)
        ? om.remotePlayer._remoteVinhTamGuards.filter((g) => g && !g.isDead && g.hp > 0)
        : [];
      const targets = [
        ...((om.remotePlayer && !om.remotePlayer.isDead) ? [om.remotePlayer] : []),
        ...remoteGuards
      ];
      this.player.update(dt, targets);
      if (typeof this.updateProjectiles === 'function') {
        this.updateProjectiles(dt);
      }
      om.update(dt);
      if (this.player) {
        this.player.x = Math.max(this.arenaMinX + 18, Math.min(this.arenaMaxX - 18, this.player.x));
        this.player.y = Math.max(515, Math.min(640, this.player.y));
      }
      const tlUltSelf = !!(
        this.player &&
        this.player.state === 'ultimate_barrage' &&
        (this.player._tlInit || this.player.thuongLuongSkin || this.player.equippedSkin === 'thuongluong')
      );
      const tlUltPeer = !!(
        om.remotePlayer &&
        om.remotePlayer.state === 'ultimate_barrage' &&
        (om.remotePlayer.thuongLuongSkin || om.remotePlayer.equippedSkin === 'thuongluong')
      );
      if (om.remotePlayer && !this.player.isDead && !om.remotePlayer.isDead && this.player.state !== 'scissor_kick' && !tlUltSelf && !tlUltPeer) {
        const dx = this.player.x - om.remotePlayer.x;
        const dy = this.player.y - om.remotePlayer.y;
        if (Math.abs(dx) < 32 && Math.abs(dy) < 16) {
          const pushX = (32 - Math.abs(dx)) * 0.45;
          const sign = dx >= 0 ? 1 : -1;
          this.player.x += sign * pushX;
        }
      }
      this.updateCamera(dt);
      return;
    }

    super.updatePlaying(dt);
    if (om && om.isActive && om.isCoopLike()) {
      om.update(dt);
    }
  }

  checkWaveProgress(dt) {
    const om = window.onlineManager;
    if (om && om.isActive && om.isCoopLike() && om.slot === 2) return;
    return super.checkWaveProgress(dt);
  }

  triggerGameOver() {
    const om = window.onlineManager;
    if (om && om.isActive && om.mode === 'pvp') return;
    return super.triggerGameOver();
  }

  collectStageEvidence() {
    const om = window.onlineManager;
    if (om && om.isActive) return false;
    return super.collectStageEvidence();
  }

  render() {
    const om = window.onlineManager;
    if (om && om.isActive && om.isSpectator && om.spectatorFighters && this.state !== 'MENU') {
      const f1 = om.spectatorFighters[1];
      const f2 = om.spectatorFighters[2];
      const origEnemies = this.enemies;
      const origPlayerX = this.player ? this.player.x : 0;
      if (this.player) this.player.x = -9999;
      const specGuards = [
        ...(Array.isArray(f1?._remoteVinhTamGuards) ? f1._remoteVinhTamGuards : []),
        ...(Array.isArray(f2?._remoteVinhTamGuards) ? f2._remoteVinhTamGuards : [])
      ];
      this.enemies = [f1, f2, ...specGuards].filter(Boolean);
      try {
        super.render();
      } finally {
        this.enemies = origEnemies;
        if (this.player) this.player.x = origPlayerX;
      }
      if (this.ctx) {
        if (typeof om.renderPvpUltZones === 'function') om.renderPvpUltZones(this.ctx, this.camera);
        if (f1 && typeof f1.drawOverlay === 'function') f1.drawOverlay(this.ctx, this.camera, om.mode);
        if (f2 && typeof f2.drawOverlay === 'function') f2.drawOverlay(this.ctx, this.camera, om.mode);
        if (typeof om.renderSpectatorCheers === 'function') om.renderSpectatorCheers(this.ctx);
      }
      return;
    }

    const hasRemote = !!(om && om.isActive && om.remotePlayer && this.state !== 'MENU');
    if (!hasRemote) {
      return super.render();
    }

    const origEnemies = this.enemies;
    const peerGuards = Array.isArray(om.remotePlayer?._remoteVinhTamGuards) ? om.remotePlayer._remoteVinhTamGuards : [];
    this.enemies = [...origEnemies, om.remotePlayer, ...peerGuards];
    try {
      super.render();
    } finally {
      this.enemies = origEnemies;
    }

    if (this.ctx && om && typeof om.renderPvpUltZones === 'function') {
      om.renderPvpUltZones(this.ctx, this.camera);
    }
    if (this.ctx && om.remotePlayer && typeof om.remotePlayer.drawOverlay === 'function') {
      om.remotePlayer.drawOverlay(this.ctx, this.camera, om.mode);
    }
    if (this.ctx && om && typeof om.renderSpectatorCheers === 'function') {
      om.renderSpectatorCheers(this.ctx);
    }
  }
}

// Global Game Engine & Online Multiplayer Singletons
const onlineManager = new OnlineManager();
window.RemotePlayer = RemotePlayer;
window.OnlineManager = OnlineManager;
window.onlineManager = onlineManager;

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('DOMContentLoaded', () => {
    onlineManager.bindUI();
    onlineManager.installHooks();
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      const inviteCode = new URLSearchParams(window.location.search).get('room');
      if (inviteCode && inviteCode.trim()) {
        onlineManager._pendingInviteRoom = inviteCode.trim().toUpperCase().slice(0, 6);
        const inp = document.getElementById('online-join-code');
        if (inp) inp.value = onlineManager._pendingInviteRoom;
        onlineManager.openModal();
      }
    }
  });
}

const game = new Game();
window.Game = Game;
window.game = game;
