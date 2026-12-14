/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/entities/player/playerUltimate.js - Ủy quyền thực thi Tuyệt kỹ & Finisher về module riêng của từng nhân vật.
 */

(function () {
const SINGLE_HIT_ULT_STATES = new Set([
  'ultimate_slam',
  'ultimate_hell',
  'ultimate_taoist',
  'ultimate_vinhtam',
  'ultimate_capital',
  'ultimate_shock',
  'ultimate_feint',
  'ultimate_command'
]);

function getPvpUltZoneBounds(zone) {
  const f = zone.facing === -1 ? -1 : 1;
  const ox = Number.isFinite(zone.originX) ? zone.originX : (zone.x || 0);
  const cx = Number.isFinite(zone.x) ? zone.x : ox;
  const w = zone.width || 270;
  const hd = zone.halfDepth || 76;
  const minX = Math.min(ox - f * 24, cx - f * 24, ox + f * w, cx + f * w);
  const maxX = Math.max(ox - f * 24, cx - f * 24, ox + f * w, cx + f * w);
  const cy = zone.y || 580;
  return { minX, maxX, top: cy - hd, bottom: cy + hd, width: maxX - minX, height: hd * 2 };
}

function isInsidePvpUltZone(zone, target) {
  if (!zone || !target || target.isDead) return false;
  const b = getPvpUltZoneBounds(zone);
  const tx = Number(target.x) || 0;
  const ty = Number(target.y) || 580;
  return tx >= b.minX && tx <= b.maxX && ty >= b.top && ty <= b.bottom;
}

class PlayerUltimate extends window.PlayerDamage {
  runUltimate(st, dt, enemies) {
    const p = window.AnimUtil ? AnimUtil.progress(this) : 0;
    this.invincibleTimer = Math.max(this.invincibleTimer, 0.12);
    const isPvp = !!(window.onlineManager && window.onlineManager.isActive && window.onlineManager.mode === 'pvp');

    if (isPvp && !this.isRemotePlayer) {
      if (!this._pvpUltZone || this._pvpUltZone.state !== st) {
        const singleHit = SINGLE_HIT_ULT_STATES.has(st);
        const dur = Math.max(1.1, this.stateDuration || 1.4);
        this._pvpUltZone = {
          state: st,
          originX: this.x || 0,
          x: this.x || 0,
          y: this.y || 580,
          facing: this.facing || 1,
          width: 270,
          halfDepth: 76,
          singleHit,
          duration: dur,
          color: singleHit ? '#ef4444' : '#f59e0b'
        };
        if (Math.abs(this.vx || 0) < 120) {
          this.vx = (this.facing || 1) * 240;
        }
        window.onlineManager.send({
          type: 'vfx_event',
          epoch: window.onlineManager._matchEpoch || 1,
          kind: 'pvp_ult_zone',
          originX: Math.round(this._pvpUltZone.originX),
          x: Math.round(this._pvpUltZone.x),
          y: Math.round(this._pvpUltZone.y),
          facing: this._pvpUltZone.facing,
          width: this._pvpUltZone.width,
          halfDepth: this._pvpUltZone.halfDepth,
          duration: dur,
          singleHit,
          color: this._pvpUltZone.color
        });
      }
      this._pvpUltZone.x = this.x || 0;
      this._pvpUltZone.y = this.y || 580;
    }

    const hitEnemy = (e, dmg, kb, knockdown) => {
      if (!e || e.isDead) return false;
      if (isPvp && e.isRemotePlayer && this._pvpUltZone) {
        if (!isInsidePvpUltZone(this._pvpUltZone, e)) return false;
      }
      const allyBuff = (typeof this.allyDmgBuff === 'number' && this.allyDmgBuff > 0) ? this.allyDmgBuff : 1;
      const real = Math.round(dmg * (this.dmgMul || 1) * allyBuff);
      if (isPvp && e.isRemotePlayer) {
        const breaksGuard = !!(this._pvpUltZone?.singleHit || dmg >= 110);
        e.takeDamage(real, this.facing * kb, knockdown, { weight: 'ultimate', unblockable: breaksGuard });
      } else {
        e.takeDamage(real, this.facing * kb, knockdown);
      }
      if (window.audioManager) window.audioManager.playPunch();
      if (window.effectManager) window.effectManager.createHitSparks(e.x, e.y - 55, 7, true);
      if (window.combatSystem) window.combatSystem.registerHit(true, e, real, false);
      return true;
    };

    try {
      if (window.CharacterRegistry && window.CharacterRegistry.runUltimate(this, st, dt, enemies, { p, hitEnemy })) {
        return;
      }
    } finally {
      if (p >= 1) this._pvpUltZone = null;
    }

    this._pvpUltZone = null;
    this.setState('idle');
  }

  // ==========================================================================
  // FINISHER riêng (kết thúc chuỗi combo khi đã nối đủ 2 đòn ở cự ly gần)
  // ==========================================================================
  doFinisher() {
    const cfg = window.CharacterRegistry
      ? window.CharacterRegistry.getFinisherConfig(this)
      : { state: 'kick_roundhouse', dur: 0.74, lunge: 170, shake: true };

    this._finisherState = cfg.state;
    if (cfg.state === 'flying_kick') {
      this.z = -0.5;
      this.vz = 70;
    }
    this.comboStep = 0;
    this.startAttack(cfg.state, cfg.dur, cfg.lunge);
    if (window.effectManager) window.effectManager.addGhostTrail(this, 'rgba(255, 255, 255, 0.45)');
    if (cfg.shake || this.finisher === 'bash' || this.finisher === 'heavy') {
      if (window.effectManager) window.effectManager.triggerScreenShake(6, 0.2);
      if (window.audioManager) window.audioManager.playWarning();
    }
  }

  finisherAttackData() {
    if (window.CharacterRegistry) {
      return window.CharacterRegistry.getFinisherAttackData(this);
    }
    return null;
  }
}

PlayerUltimate.getPvpUltZoneBounds = getPvpUltZoneBounds;
PlayerUltimate.isInsidePvpUltZone = isInsidePvpUltZone;
window.PlayerUltimate = PlayerUltimate;
})();
