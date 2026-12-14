/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/features/worldBoss.js - Hệ Thống BOSS WORLD Toàn Server (Theo Tuần, Mốc 10% Máu Nhận Thưởng)
 */

(function () {
  const RUN_DURATION_SEC = 60;

  function formatRemaining(ms) {
    const totalMin = Math.max(0, Math.floor((ms || 0) / 60000));
    const days = Math.floor(totalMin / 1440);
    const hrs = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return `${days} ngày ${hrs} giờ`;
    if (hrs > 0) return `${hrs} giờ ${mins} phút`;
    return `${mins} phút`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => (
      ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
    ));
  }

  class WorldBossManager {
    constructor() {
      this.status = null;
      this.activeAttempt = null;
      this.lastSummary = null;
      this._loading = false;
      this._submitting = false;
      this._modal = null;
      this._bound = false;
    }

    _apiBase() {
      if (typeof window !== 'undefined' && window.accountManager && typeof window.accountManager._apiBase === 'function') {
        return window.accountManager._apiBase();
      }
      if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        return window.location.origin;
      }
      return 'http://localhost:3000';
    }

    _authHeaders() {
      const headers = { 'Content-Type': 'application/json' };
      const acc = typeof window !== 'undefined' ? window.accountManager : null;
      if (acc && acc.token && !String(acc.token).startsWith('local_')) {
        headers.Authorization = `Bearer ${acc.token}`;
      }
      return headers;
    }

    hasCloudAuth() {
      const acc = typeof window !== 'undefined' ? window.accountManager : null;
      return !!(acc && typeof acc.isLoggedIn === 'function' && acc.isLoggedIn() && acc.token && !String(acc.token).startsWith('local_'));
    }

    async fetchStatus() {
      if (typeof fetch !== 'function') return { ok: false };
      this._loading = true;
      try {
        const res = await fetch(`${this._apiBase()}/api/world-boss/status`, {
          method: 'GET',
          headers: this._authHeaders()
        });
        const data = await res.json();
        if (data && data.ok) {
          let finalStatus = data;
          const localContrib = typeof window !== 'undefined' && window.saveManager?.data?.worldBossContribution
            ? window.saveManager.data.worldBossContribution[data.weekKey]
            : null;
          if (localContrib && localContrib.totalDamage > 0) {
            const serverDmg = Number(data.myContribution?.totalDamage || 0);
            const serverClaimedCount = Array.isArray(data.myContribution?.claimedMilestones) ? data.myContribution.claimedMilestones.length : 0;
            const localClaimedCount = Array.isArray(localContrib.claimedMilestones) ? localContrib.claimedMilestones.length : 0;
            if ((localContrib.totalDamage > serverDmg || localClaimedCount > serverClaimedCount) && this.hasCloudAuth() && this._restoringWeekKey !== data.weekKey) {
              this._restoringWeekKey = data.weekKey;
              try {
                const rRes = await fetch(`${this._apiBase()}/api/world-boss/restore-contribution`, {
                  method: 'POST',
                  headers: this._authHeaders(),
                  body: JSON.stringify({
                    weekKey: data.weekKey,
                    totalDamage: localContrib.totalDamage,
                    bestRunDamage: localContrib.bestRunDamage,
                    attempts: localContrib.attempts,
                    claimedMilestones: localContrib.claimedMilestones || []
                  })
                });
                const rData = await rRes.json();
                if (rData && rData.ok && rData.status) {
                  finalStatus = rData.status;
                }
              } catch (_) {
              } finally {
                this._restoringWeekKey = null;
              }
            }
          }
          if (finalStatus.myContribution && window.saveManager && typeof window.saveManager.recordWorldBossContribution === 'function') {
            window.saveManager.recordWorldBossContribution(finalStatus.weekKey, finalStatus.myContribution);
          }
          this.status = finalStatus;
          return { ok: true, status: finalStatus };
        }
        return { ok: false, error: (data && data.error) || 'Không tải được dữ liệu Boss World.' };
      } catch (e) {
        return { ok: false, error: 'Chưa kết nối được Máy chủ World Boss.' };
      } finally {
        this._loading = false;
      }
    }

    async submitDamage(damage, hits = 1, durationSec = RUN_DURATION_SEC) {
      if (typeof fetch !== 'function') return { ok: false };
      this._submitting = true;
      try {
        const res = await fetch(`${this._apiBase()}/api/world-boss/submit-damage`, {
          method: 'POST',
          headers: this._authHeaders(),
          body: JSON.stringify({
            damage: Math.max(0, Math.round(Number(damage) || 0)),
            hits: Math.max(1, Math.round(Number(hits) || 1)),
            durationSec: Math.max(1, Math.round(Number(durationSec) || 1))
          })
        });
        const data = await res.json();
        if (data && data.ok) {
          if (data.status) {
            this.status = data.status;
            if (data.status.myContribution && window.saveManager && typeof window.saveManager.recordWorldBossContribution === 'function') {
              window.saveManager.recordWorldBossContribution(data.status.weekKey, data.status.myContribution);
            }
          }
          return data;
        }
        return { ok: false, error: (data && data.error) || 'Chưa ghi nhận được sát thương.' };
      } catch (_) {
        return { ok: false, error: 'Lỗi mạng khi gửi sát thương Boss World.' };
      } finally {
        this._submitting = false;
      }
    }

    async claimMilestone(milestone = 'all') {
      if (typeof fetch !== 'function') return { ok: false };
      try {
        const res = await fetch(`${this._apiBase()}/api/world-boss/claim-milestone`, {
          method: 'POST',
          headers: this._authHeaders(),
          body: JSON.stringify({ milestone })
        });
        const data = await res.json();
        if (!data || !data.ok) {
          window.uiManager?.showToast?.((data && data.error) || 'Chưa thể nhận thưởng mốc!');
          return data || { ok: false };
        }
        if (data.status) {
          this.status = data.status;
          if (data.status.myContribution && window.saveManager && typeof window.saveManager.recordWorldBossContribution === 'function') {
            window.saveManager.recordWorldBossContribution(data.status.weekKey, data.status.myContribution);
          }
        }
        const sm = window.saveManager;
        if (sm && sm.data && data.granted) {
          if (data.granted.gold > 0) sm.addGold(data.granted.gold);
          if (data.granted.diamonds > 0) sm.addDiamonds(data.granted.diamonds);
          if (data.granted.tickets > 0) sm.addBannerTickets(data.granted.tickets);
        }
        const acc = window.accountManager;
        if (acc && data.serverUpdatedAt) {
          acc.lastServerUpdatedAt = data.serverUpdatedAt;
          if (data.user) acc.user = data.user;
        }
        window.menuManager?.updateCurrencyUI?.();
        window.audioManager?.playAchievementFanfare?.();
        const g = data.granted || {};
        const msg = [
          g.gold ? `+${g.gold.toLocaleString()} 🪙` : null,
          g.diamonds ? `+${g.diamonds.toLocaleString()} 💎` : null,
          g.tickets ? `+${g.tickets} 🎫 Vé Quay` : null
        ].filter(Boolean).join(' • ');
        window.uiManager?.showToast?.(`🎁 Nhận thưởng Boss World (${(g.milestones || []).map((m) => m + '%').join(', ')}): ${msg}`);
        this.renderModal();
        return data;
      } catch (_) {
        window.uiManager?.showToast?.('Lỗi mạng khi nhận thưởng Boss World.');
        return { ok: false };
      }
    }

    _resolveBossClass(bossClassName, bossId) {
      const byName = typeof window !== 'undefined' ? window[bossClassName] : null;
      if (typeof byName === 'function') return byName;
      const map = {
        haclang: window.BossHacLang,
        thietquyen: window.BossThietQuyen,
        huyetanh: window.BossHuyetAnh,
        longvuong: window.BossLongVuong,
        dunghai: window.BossDungHai,
        giangmanh: window.BossGiangManh
      };
      return map[bossId] || window.BossHacLang;
    }

    _resolveSelectedHero() {
      const sm = window.saveManager;
      let heroId = (sm && sm.data && sm.data.selectedCharacter) || 'nghi';
      if (heroId === 'danempho') heroId = 'nghi';
      if (heroId === 'linhhao') heroId = 'danhthuan';
      return heroId;
    }

    async launchAttempt() {
      if (!this.status) {
        await this.fetchStatus();
      }
      if (!this.status) {
        window.uiManager?.showToast?.('⚠️ Cần kết nối Server để khiêu chiến Boss World!');
        return false;
      }
      if (!this.hasCloudAuth()) {
        window.uiManager?.showToast?.('🔐 Hãy đăng nhập tài khoản Cloud (S1 Online) để đóng góp sát thương Boss World!');
        return false;
      }
      const g = window.game;
      if (!g) return false;

      if (window.onlineManager && window.onlineManager.isActive) {
        window.onlineManager.leaveMatch(true);
      }

      const st = this.status;
      const BossClass = this._resolveBossClass(st.bossClass, st.bossId);
      if (typeof BossClass !== 'function') {
        window.uiManager?.showToast?.('⚠️ Không tìm thấy dữ liệu Boss tuần này!');
        return false;
      }

      this.closeModal();
      window.menuManager?.hideAll?.(true);
      window.uiCore?.hideAllModals?.();
      this.lastSummary = null;

      const heroId = this._resolveSelectedHero();
      const stageNum = st.arenaStage || 4;
      const tm = window.tutorialManager;
      const origTut = tm && tm.isTutorialNeeded;
      if (tm) tm.isTutorialNeeded = () => false;

      const smStage = window.stageManager;
      const stDef = smStage && smStage.stages ? smStage.stages[stageNum] : null;
      const origIntro = stDef ? stDef.introDialogue : null;
      const origBossDlg = stDef ? stDef.bossDialogue : null;
      if (stDef) {
        stDef.introDialogue = [];
        stDef.bossDialogue = [];
      }
      try {
        if (smStage && typeof smStage.setStage === 'function') smStage.setStage(stageNum);
        g.startStage(stageNum);
      } finally {
        if (tm && origTut) tm.isTutorialNeeded = origTut;
        if (stDef) {
          stDef.introDialogue = origIntro;
          stDef.bossDialogue = origBossDlg;
        }
      }

      if (smStage && typeof smStage.cancelDialogue === 'function') smStage.cancelDialogue();
      if (typeof g.clearLaterTimers === 'function') g.clearLaterTimers();
      if (typeof g.cancelGameOverTimer === 'function') g.cancelGameOverTimer();
      g.state = 'PLAYING';
      g.isBossRush = false;
      g.isRaid = false;
      g.isWorldBoss = true;
      g.isBossCutsceneTriggered = true;
      g.stageCompletedPending = false;
      g._waveVictoryScheduled = false;
      g.stageElapsedTime = 0;
      g.projectiles = [];
      g.activeWaves = [];
      g.currentWaveIndex = 999;
      g.currentWaveActive = false;
      g.currentWaveRequiredEnemies = [];
      g.currentWaveReinforcements = [];
      g.escapeTimer = 9999;
      if (window.propSystem) window.propSystem.props = [];
      g.arenaLocked = true;
      g.arenaMinX = 60;
      g.arenaMaxX = 1220;
      g.camera.x = 0;
      g.camera.maxX = 0;

      if (g.player) {
        g.player.setCharacter(heroId);
        const eqSkin = window.saveManager?.getEquippedSkin?.(heroId) || 'default';
        g.player.equippedSkin = eqSkin;
        g.player.isVovinamSkin = (heroId === 'nghi' ? eqSkin === 'default' : eqSkin === 'vovinam');
        if (typeof g.player.setSkin === 'function') g.player.setSkin(eqSkin);
        if (typeof g.player.applySelectedPassives === 'function') g.player.applySelectedPassives();
        g.player.reset(260, 580);
        if (typeof g.player.clearAllDebuffs === 'function') g.player.clearAllDebuffs();
      }
      if (window.allyManager) {
        window.allyManager.reset();
        const chosenAlly = window.saveManager?.data?.selectedAlly || 'auto';
        window.allyManager.selectedAllyId = chosenAlly === heroId ? 'auto' : chosenAlly;
      }

      const arenaMaxHp = Math.max(250000, Number(st.currentHp) || Number(st.maxHp) || 500000);
      const boss = new BossClass(860, 580);
      boss.isBoss = true;
      boss.isWorldBoss = true;
      boss.facing = -1;
      boss.name = st.bossName || boss.name;
      boss.title = `${st.bossTitle || 'Boss World Tuần'} • HP Server ${Number(st.currentHp || 0).toLocaleString()}`;
      boss.maxHp = arenaMaxHp;
      boss.hp = arenaMaxHp;
      boss.maxPoise = Math.max(140, boss.maxPoise || 140);
      boss.poise = boss.maxPoise;
      boss.damageMul = 1.15;

      g.currentBoss = boss;
      g.enemies = [boss];

      this.activeAttempt = {
        weekKey: st.weekKey,
        bossName: st.bossName,
        boss,
        lastHp: boss.hp,
        damageDealt: 0,
        elapsed: 0,
        durationLimit: RUN_DURATION_SEC,
        finished: false
      };

      if (window.uiManager) {
        window.uiManager.hideTitleScreen();
        if (typeof window.uiManager.hideDialogue === 'function') window.uiManager.hideDialogue();
        window.uiManager.showHUD();
        if (typeof window.uiManager.setCharacterHUD === 'function' && g.player) window.uiManager.setCharacterHUD(g.player);
        if (g.player) {
          window.uiManager.updatePlayerHp(g.player.hp, g.player.maxHp);
          window.uiManager.updatePlayerEnergy(g.player.energy, g.player.maxEnergy);
        }
        window.uiManager.showBossHUD(boss);
        window.uiManager.setObjective(`🌋 BOSS WORLD • ⏱ ${RUN_DURATION_SEC}s • SÁT THƯƠNG: 0`);
        window.uiManager.showAlertBanner(`🌋 KHIÊU CHIẾN BOSS WORLD: ${st.bossName}!`);
      }

      if (window.audioManager) {
        if (typeof window.audioManager.startBossBGM === 'function') window.audioManager.startBossBGM();
        window.audioManager.playGong?.(0.65);
      }
      return true;
    }

    update(dt) {
      const att = this.activeAttempt;
      const g = window.game;
      if (!att || att.finished || !g || !g.isWorldBoss) return;
      att.elapsed += dt;

      if (att.boss) {
        const curHp = Math.max(0, Number(att.boss.hp || 0));
        if (curHp < att.lastHp) {
          att.damageDealt += (att.lastHp - curHp);
          att.lastHp = curHp;
        }
        if (curHp <= 0 || att.boss.isDead) {
          // Hồi sinh tại chỗ nếu Boss hết HP cục bộ trong 60s để tiếp tục đếm Overkill Damage
          att.boss.isDead = false;
          att.boss.hp = att.boss.maxHp;
          att.lastHp = att.boss.maxHp;
        }
      }

      const remain = Math.max(0, Math.ceil(att.durationLimit - att.elapsed));
      if (window.uiManager && typeof window.uiManager.setObjective === 'function') {
        window.uiManager.setObjective(`🌋 BOSS WORLD • ⏱ ${remain}s • SÁT THƯƠNG: ${Math.round(att.damageDealt).toLocaleString()}`);
      }

      if (att.elapsed >= att.durationLimit || (g.player && g.player.isDead)) {
        this.finishAttempt(g.player && g.player.isDead ? 'defeat' : 'time_up');
      }
    }

    async finishAttempt(reason = 'time_up') {
      const att = this.activeAttempt;
      if (!att || att.finished) return;
      att.finished = true;
      this.activeAttempt = null;

      const dmg = Math.max(0, Math.round(att.damageDealt || 0));
      const hits = (window.combatSystem && window.combatSystem.totalHits) || 1;
      const durationSec = Math.max(1, Math.round(att.elapsed || 1));

      const g = window.game;
      if (g) {
        g.isWorldBoss = false;
        g.enemies = [];
        g.currentBoss = null;
        if (typeof g.cancelGameOverTimer === 'function') g.cancelGameOverTimer();
        if (typeof g.returnToMenu === 'function') {
          g.returnToMenu();
        } else {
          g.state = 'MENU';
        }
      }
      if (window.uiManager) {
        window.uiManager.hideBossHUD?.();
        window.uiManager.hideHUD?.();
        window.uiManager.showTitleScreen?.();
      }

      let submitRes = null;
      if (dmg > 0) {
        submitRes = await this.submitDamage(dmg, hits, durationSec);
        if (window.bountyManager && typeof window.bountyManager.recordProgress === 'function') {
          window.bountyManager.recordProgress('world_boss_hit', 1);
          window.bountyManager.recordProgress('world_boss_damage', dmg);
        }
      } else {
        await this.fetchStatus();
      }

      this.lastSummary = {
        reason,
        damage: dmg,
        hits,
        newlyUnlocked: (submitRes && submitRes.newlyUnlockedMilestones) || [],
        error: submitRes && !submitRes.ok ? submitRes.error : null
      };

      await this.openModal();
    }

    ensureModalDOM() {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return null;
      let modal = document.getElementById('world-boss-modal');
      if (modal) {
        this._modal = modal;
        return modal;
      }
      const host = document.getElementById('ui-layer') || document.body;
      if (!host) return null;

      modal = document.createElement('div');
      modal.id = 'world-boss-modal';
      modal.className = 'modal-overlay hidden';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = `
        <div class="modal-card wide-card world-boss-card">
          <button class="modal-close-icon" id="btn-wb-close-x" aria-label="Đóng">&times;</button>
          <div class="wb-head-row">
            <div>
              <span class="shop-header-badge">🌋 SỰ KIỆN TOÀN SERVER • 1 TUẦN / BOSS</span>
              <h2 class="modal-title" style="margin:4px 0 0;">BOSS WORLD GIA TỘC</h2>
            </div>
            <div class="wb-head-actions">
              <button type="button" id="btn-wb-refresh" class="btn btn-sm btn-secondary">↻ Làm mới</button>
              <button type="button" id="btn-wb-close" class="btn btn-sm btn-secondary">ĐÓNG</button>
            </div>
          </div>
          <div id="world-boss-body" class="world-boss-body">
            <div class="wb-loading">⏳ Đang tải thông tin Boss World toàn server...</div>
          </div>
        </div>
      `;
      host.appendChild(modal);
      this._modal = modal;
      return modal;
    }

    bindUI() {
      if (this._bound || typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      const modal = this.ensureModalDOM();
      const bindBtn = (id, fn) => {
        const el = document.getElementById(id);
        if (!el || el.__vovWbBound) return;
        el.__vovWbBound = true;
        el.addEventListener('click', fn);
      };
      bindBtn('btn-nav-world-boss', () => this.openModal());
      bindBtn('btn-online-world-boss', () => {
        window.onlineManager?.closeModal?.();
        this.openModal();
      });
      bindBtn('btn-wb-close-x', () => this.closeModal());
      bindBtn('btn-wb-close', () => this.closeModal());
      bindBtn('btn-wb-refresh', async () => {
        await this.fetchStatus();
        this.renderModal();
      });
      if (modal && !modal.__vovWbBgBound) {
        modal.__vovWbBgBound = true;
        modal.addEventListener('click', (e) => {
          if (e.target === modal) this.closeModal();
        });
      }
      this._bound = true;
    }

    async openModal() {
      this.ensureModalDOM();
      this.bindUI();
      const modal = this._modal;
      if (!modal) return;
      if (window.uiCore && typeof window.uiCore.showModal === 'function') {
        window.uiCore.showModal(modal);
      } else {
        modal.classList.remove('hidden');
      }
      this.renderModal();
      await this.fetchStatus();
      this.renderModal();
    }

    closeModal() {
      const modal = this._modal || (typeof document !== 'undefined' ? document.getElementById('world-boss-modal') : null);
      if (!modal) return;
      if (window.uiCore && typeof window.uiCore.hideModal === 'function') {
        window.uiCore.hideModal(modal);
      } else {
        modal.classList.add('hidden');
      }
    }

    renderModal() {
      if (typeof document === 'undefined') return;
      const body = document.getElementById('world-boss-body');
      if (!body) return;
      const st = this.status;
      if (!st) {
        body.innerHTML = `<div class="wb-loading">
          <p>🌋 Chưa tải được dữ liệu Boss World từ máy chủ.</p>
          <p style="opacity:0.75;font-size:13px;">Hãy chạy server Node (<code>npm start</code>) hoặc kiểm tra kết nối Online để đánh Boss chung toàn server.</p>
        </div>`;
        return;
      }

      const hpPctLeft = st.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((st.currentHp / st.maxHp) * 1000) / 10)) : 0;
      const lostPct = Math.max(0, Math.min(100, st.percentDefeated || 0));
      const my = st.myContribution || { totalDamage: 0, bestRunDamage: 0, attempts: 0, qualified: false };
      const claimableCount = (st.milestones || []).filter((m) => m.claimable).length;
      const loggedIn = this.hasCloudAuth();

      const summaryHtml = this.lastSummary
        ? `<div class="wb-run-banner${this.lastSummary.error ? ' warn' : ''}">
            ${this.lastSummary.error
              ? `⚠️ ${escapeHtml(this.lastSummary.error)}`
              : `⚔️ Lượt vừa rồi gây <strong>${Number(this.lastSummary.damage || 0).toLocaleString()}</strong> sát thương!` +
                (this.lastSummary.newlyUnlocked.length
                  ? ` 🎉 Vừa phá mốc <strong>${this.lastSummary.newlyUnlocked.map((m) => m + '%').join(', ')}</strong> toàn server!`
                  : '')}
          </div>`
        : '';

      const milestonesHtml = (st.milestones || []).map((m) => {
        let stateLabel = '🔒 Chưa mở';
        let cls = 'locked';
        if (m.claimed) {
          stateLabel = '✓ Đã nhận';
          cls = 'claimed';
        } else if (m.claimable) {
          stateLabel = '⭐ Nhận!';
          cls = 'claimable';
        } else if (m.serverReached && !m.qualified) {
          stateLabel = `Cần ${Number(st.minDamageRequired || 1500).toLocaleString()} DMG`;
          cls = 'need-dmg';
        }
        return `
          <div class="wb-milestone-card ${cls}">
            <div class="wb-ms-pct">-${m.pct}% HP</div>
            <div class="wb-ms-rewards">
              <span>+${m.gold}🪙</span>
              <span>+${m.diamonds}💎</span>
              ${m.tickets > 0 ? `<span class="tkt">+${m.tickets}🎫</span>` : ''}
            </div>
            ${m.claimable
              ? `<button type="button" class="btn btn-primary btn-xs wb-ms-btn" data-ms="${m.pct}">${stateLabel}</button>`
              : `<span class="wb-ms-state">${stateLabel}</span>`}
          </div>`;
      }).join('');

      const rankHtml = (st.leaderboard || []).length
        ? st.leaderboard.map((row, idx) => `
            <div class="wb-rank-row${row.username === (window.accountManager?.user?.username) ? ' is-me' : ''}">
              <span class="wb-rk-pos">#${idx + 1}</span>
              <span class="wb-rk-name">${escapeHtml(row.displayName || row.username)}</span>
              <span class="wb-rk-dmg">${Number(row.totalDamage || 0).toLocaleString()} DMG</span>
              <span class="wb-rk-best">Max: ${Number(row.bestRunDamage || 0).toLocaleString()}</span>
            </div>`).join('')
        : '<div class="wb-rank-empty">Chưa có võ sĩ nào gây sát thương tuần này. Hãy là người tiên phong!</div>';

      body.innerHTML = `
        ${summaryHtml}
        <div class="wb-hero-panel" style="--wb-accent:${escapeHtml(st.color || '#f43f5e')}">
          <div class="wb-boss-portrait">
            <img src="${escapeHtml(st.avatar || 'assets/images/cards/card_pvp_event.jpg')}" alt="${escapeHtml(st.bossName)}">
            <span class="wb-week-badge">TUẦN ${escapeHtml(st.weekKey)}</span>
          </div>
          <div class="wb-boss-info">
            <div class="wb-boss-title-row">
              <h3>${escapeHtml(st.icon || '👹')} ${escapeHtml(st.bossName)}</h3>
              <span class="wb-reset-pill">⏳ Còn ${formatRemaining(st.remainingMs)}</span>
            </div>
            <p class="wb-boss-desc">${escapeHtml(st.desc)}</p>
            <div class="wb-hp-block">
              <div class="wb-hp-labels">
                <span>HP CHUNG TOÀN SERVER: <strong>${Number(st.currentHp).toLocaleString()} / ${Number(st.maxHp).toLocaleString()}</strong> (${hpPctLeft}% còn lại)</span>
                <span>Đã hạ: <strong>${lostPct}%</strong> · ${st.totalParticipants || 0} võ sĩ</span>
              </div>
              <div class="wb-hp-track">
                <div class="wb-hp-fill" style="width:${hpPctLeft}%"></div>
              </div>
            </div>
            <div class="wb-my-bar">
              <div>
                <span>Sát thương của bạn tuần này: <strong>${Number(my.totalDamage).toLocaleString()} DMG</strong> (Kỷ lục: ${Number(my.bestRunDamage).toLocaleString()})</span>
                <small>${my.qualified
                  ? '✔ Đủ điều kiện nhận thưởng toàn bộ mốc 10% server!'
                  : `Đóng góp tối thiểu ${Number(st.minDamageRequired).toLocaleString()} DMG để mở khóa nhận thưởng server`}</small>
              </div>
              <button type="button" id="btn-wb-fight" class="btn btn-primary">
                ${loggedIn ? '⚔️ KHIÊU CHIẾN (60 GIÂY)' : '🔐 ĐĂNG NHẬP ĐỂ ĐÁNH'}
              </button>
            </div>
          </div>
        </div>

        <div class="wb-section-head">
          <h4>🎁 MỐC THƯỞNG TOÀN SERVER (CỨ MỖI 10% MÁU BOSS)</h4>
          <button type="button" id="btn-wb-claim-all" class="btn btn-sm btn-primary"${claimableCount > 0 ? '' : ' disabled'}>
            ⭐ NHẬN TẤT CẢ MỐC (${claimableCount})
          </button>
        </div>
        <div class="wb-milestones-grid">${milestonesHtml}</div>

        <div class="wb-section-head" style="margin-top:10px;">
          <h4>🏆 BẢNG XẾP HẠNG SÁT THƯƠNG TUẦN</h4>
        </div>
        <div class="wb-rank-list">${rankHtml}</div>
      `;

      body.querySelector('#btn-wb-fight')?.addEventListener('click', () => {
        if (!this.hasCloudAuth()) {
          this.closeModal();
          window.accountManager?.showLoginGate?.() || window.accountManager?.openModal?.();
          return;
        }
        this.launchAttempt();
      });
      body.querySelector('#btn-wb-claim-all')?.addEventListener('click', () => this.claimMilestone('all'));
      body.querySelectorAll('.wb-ms-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.claimMilestone(Number(btn.getAttribute('data-ms'))));
      });
    }
  }

  const worldBossManager = new WorldBossManager();
  if (typeof window !== 'undefined') {
    window.WorldBossManager = WorldBossManager;
    window.worldBossManager = worldBossManager;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WorldBossManager };
  }
})();
