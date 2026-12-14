/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/features/bounties.js - Bảng Nhiệm Vụ Ngày & Tuần (Daily & Weekly Bounties + Vé Quay Banner)
 */

(function () {
  const DAILY_BOUNTIES = [
    {
      id: 'd_poise',
      cycle: 'daily',
      event: 'poise_break',
      icon: '💥',
      title: 'Phá Định Lực Đối Thủ',
      desc: 'Phá vỡ Poise đối thủ 3 lần trong Võ Đường, PvP hoặc đấu Boss.',
      target: 3,
      rewards: { gold: 200, diamonds: 45, tickets: 0 }
    },
    {
      id: 'd_counter',
      cycle: 'daily',
      event: 'counter',
      icon: '⚡',
      title: 'Nghệ Thuật Phản Đòn [U+J / U+K]',
      desc: 'Thực hiện phản đòn [U+J] hoặc [U+K] thành công 5 lần.',
      target: 5,
      rewards: { gold: 250, diamonds: 50, tickets: 0 }
    },
    {
      id: 'd_raid_boss',
      cycle: 'daily',
      event: 'raid_or_bossrush',
      icon: '🐉',
      title: 'Chiến Tích Đột Kích / Boss Rush',
      desc: 'Hoàn thành thắng lợi 1 trận Khu Vực RAID hoặc Tái Đấu Boss bất kỳ.',
      target: 1,
      rewards: { gold: 320, diamonds: 65, tickets: 1 }
    },
    {
      id: 'd_world_boss',
      cycle: 'daily',
      event: 'world_boss_hit',
      icon: '🌋',
      title: 'Hội Sức Diệt Boss World',
      desc: 'Tham gia 1 lượt đánh gây sát thương lên Boss World tuần này.',
      target: 1,
      rewards: { gold: 350, diamonds: 75, tickets: 1 }
    }
  ];

  const WEEKLY_BOUNTIES = [
    {
      id: 'w_poise',
      cycle: 'weekly',
      event: 'poise_break',
      icon: '🔨',
      title: 'Ác Mộng Vỡ Giáp',
      desc: 'Phá vỡ thanh Poise của đối thủ hoặc Boss tổng cộng 15 lần trong tuần.',
      target: 15,
      rewards: { gold: 1000, diamonds: 200, tickets: 2 }
    },
    {
      id: 'w_counter',
      cycle: 'weekly',
      event: 'counter',
      icon: '🥋',
      title: 'Tông Sư Phản Kích Vovinam',
      desc: 'Thực hiện phản đòn [U+J] hoặc [U+K] thành công 25 lần trong tuần.',
      target: 25,
      rewards: { gold: 1200, diamonds: 240, tickets: 2 }
    },
    {
      id: 'w_boss_clear',
      cycle: 'weekly',
      event: 'boss_clear',
      icon: '⚔️',
      title: 'Thợ Săn Ác Trùm Gia Tộc',
      desc: 'Hạ gục 3 Boss bất kỳ (Chiến Dịch, Boss Rush hoặc Khu Vực RAID).',
      target: 3,
      rewards: { gold: 1500, diamonds: 300, tickets: 3 }
    },
    {
      id: 'w_world_dmg',
      cycle: 'weekly',
      event: 'world_boss_damage',
      icon: '🏆',
      title: 'Trụ Cột Toàn Server',
      desc: 'Đóng góp tích lũy 10,000 sát thương lên Boss World trong tuần.',
      target: 10000,
      rewards: { gold: 2200, diamonds: 450, tickets: 4 }
    }
  ];

  const ALL_BOUNTIES = [...DAILY_BOUNTIES, ...WEEKLY_BOUNTIES];

  function getVnNow(nowMs = Date.now()) {
    return new Date(nowMs + 7 * 3600 * 1000);
  }

  function getDailyKey(nowMs = Date.now()) {
    const d = getVnNow(nowMs);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getWeeklyKey(nowMs = Date.now()) {
    const d = getVnNow(nowMs);
    const utcDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNum = utcDate.getUTCDay() || 7;
    utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7);
    return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function getResetCountdown(cycle, nowMs = Date.now()) {
    const d = getVnNow(nowMs);
    let diffMs;
    if (cycle === 'weekly') {
      const day = d.getUTCDay() || 7;
      const daysUntilMon = 8 - day;
      const nextMon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysUntilMon, 0, 0, 0) - 7 * 3600 * 1000;
      diffMs = Math.max(0, nextMon - nowMs);
    } else {
      const nextDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0) - 7 * 3600 * 1000;
      diffMs = Math.max(0, nextDay - nowMs);
    }
    const hrs = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    if (hrs >= 24) {
      const days = Math.floor(hrs / 24);
      return `${days} ngày ${hrs % 24} giờ`;
    }
    return `${hrs} giờ ${mins} phút`;
  }

  class BountyManager {
    constructor() {
      this.activeTab = 'daily';
      this._bound = false;
    }

    ensureState(nowMs = Date.now()) {
      const sm = typeof window !== 'undefined' ? window.saveManager : null;
      if (!sm || !sm.data) return null;
      if (!sm.data.bounties || typeof sm.data.bounties !== 'object') {
        sm.data.bounties = {
          dailyKey: '',
          weeklyKey: '',
          daily: { progress: {}, claimed: [] },
          weekly: { progress: {}, claimed: [] }
        };
      }
      const b = sm.data.bounties;
      const curD = getDailyKey(nowMs);
      const curW = getWeeklyKey(nowMs);
      let changed = false;
      if (b.dailyKey !== curD) {
        b.dailyKey = curD;
        b.daily = { progress: {}, claimed: [] };
        changed = true;
      }
      if (b.weeklyKey !== curW) {
        b.weeklyKey = curW;
        b.weekly = { progress: {}, claimed: [] };
        changed = true;
      }
      if (!b.daily || typeof b.daily !== 'object') {
        b.daily = { progress: {}, claimed: [] };
        changed = true;
      }
      if (!b.weekly || typeof b.weekly !== 'object') {
        b.weekly = { progress: {}, claimed: [] };
        changed = true;
      }
      if (!b.daily.progress) b.daily.progress = {};
      if (!Array.isArray(b.daily.claimed)) b.daily.claimed = [];
      if (!b.weekly.progress) b.weekly.progress = {};
      if (!Array.isArray(b.weekly.claimed)) b.weekly.claimed = [];
      if (changed && typeof sm.persist === 'function') sm.persist();
      return b;
    }

    recordProgress(eventType, amount = 1, nowMs = Date.now()) {
      const delta = Math.max(0, Math.round(Number(amount) || 0));
      if (!eventType || delta <= 0) return [];
      const sm = typeof window !== 'undefined' ? window.saveManager : null;
      const b = this.ensureState(nowMs);
      if (!sm || !b) return [];

      const eventSet = new Set([eventType]);
      if (eventType === 'raid_clear' || eventType === 'bossrush_clear') {
        eventSet.add('raid_or_bossrush');
        eventSet.add('boss_clear');
      } else if (eventType === 'raid_or_bossrush') {
        eventSet.add('boss_clear');
      }

      const newlyCompleted = [];
      for (const def of ALL_BOUNTIES) {
        if (!eventSet.has(def.event)) continue;
        const bucket = def.cycle === 'weekly' ? b.weekly : b.daily;
        const prev = Number(bucket.progress[def.id] || 0);
        const next = Math.min(def.target, prev + delta);
        if (next !== prev) {
          bucket.progress[def.id] = next;
          if (prev < def.target && next >= def.target && !bucket.claimed.includes(def.id)) {
            newlyCompleted.push(def);
          }
        }
      }

      if (typeof sm.persist === 'function') sm.persist();
      this.updateBadge(nowMs);
      if (newlyCompleted.length && typeof window !== 'undefined' && window.uiManager && typeof window.uiManager.showToast === 'function') {
        const first = newlyCompleted[0];
        window.uiManager.showToast(`📜 Hoàn thành nhiệm vụ: ${first.title}! Vào NHIỆM VỤ nhận thưởng!`);
      }
      return newlyCompleted;
    }

    getCycleBounties(cycle = 'daily', nowMs = Date.now()) {
      const b = this.ensureState(nowMs);
      const defs = cycle === 'weekly' ? WEEKLY_BOUNTIES : DAILY_BOUNTIES;
      const bucket = b ? (cycle === 'weekly' ? b.weekly : b.daily) : { progress: {}, claimed: [] };
      return defs.map((def) => {
        const progress = Math.min(def.target, Number(bucket.progress?.[def.id] || 0));
        const claimed = Array.isArray(bucket.claimed) && bucket.claimed.includes(def.id);
        return {
          ...def,
          progress,
          claimed,
          claimable: progress >= def.target && !claimed
        };
      });
    }

    getClaimableCount(nowMs = Date.now()) {
      const d = this.getCycleBounties('daily', nowMs);
      const w = this.getCycleBounties('weekly', nowMs);
      return [...d, ...w].filter((q) => q.claimable).length;
    }

    claimQuest(questId, nowMs = Date.now()) {
      const sm = typeof window !== 'undefined' ? window.saveManager : null;
      const b = this.ensureState(nowMs);
      const def = ALL_BOUNTIES.find((q) => q.id === questId);
      if (!sm || !b || !def) return { ok: false, reason: 'not_found' };
      const bucket = def.cycle === 'weekly' ? b.weekly : b.daily;
      const prog = Number(bucket.progress?.[def.id] || 0);
      if (prog < def.target) return { ok: false, reason: 'incomplete' };
      if (bucket.claimed.includes(def.id)) return { ok: false, reason: 'already_claimed' };

      bucket.claimed.push(def.id);
      if (def.rewards.gold > 0 && typeof sm.addGold === 'function') sm.addGold(def.rewards.gold);
      if (def.rewards.diamonds > 0 && typeof sm.addDiamonds === 'function') sm.addDiamonds(def.rewards.diamonds);
      if (def.rewards.tickets > 0 && typeof sm.addBannerTickets === 'function') sm.addBannerTickets(def.rewards.tickets);
      if (typeof sm.persist === 'function') sm.persist();

      if (typeof window !== 'undefined') {
        window.menuManager?.updateCurrencyUI?.();
        window.audioManager?.playAchievementFanfare?.();
      }
      this.updateBadge(nowMs);
      this.renderModal();
      return { ok: true, quest: def, rewards: { ...def.rewards } };
    }

    claimAll(cycle = null, nowMs = Date.now()) {
      const targetCycle = cycle || this.activeTab || 'daily';
      const list = this.getCycleBounties(targetCycle, nowMs).filter((q) => q.claimable);
      if (!list.length) return { ok: false, count: 0, gold: 0, diamonds: 0, tickets: 0 };
      let gold = 0;
      let diamonds = 0;
      let tickets = 0;
      let count = 0;
      for (const q of list) {
        const res = this.claimQuest(q.id, nowMs);
        if (res && res.ok) {
          count++;
          gold += q.rewards.gold || 0;
          diamonds += q.rewards.diamonds || 0;
          tickets += q.rewards.tickets || 0;
        }
      }
      return { ok: count > 0, count, gold, diamonds, tickets };
    }

    updateBadge(nowMs = Date.now()) {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      const claimable = this.getClaimableCount(nowMs);
      const topDot = document.getElementById('top-bounty-dot');
      if (topDot) topDot.style.display = claimable > 0 ? '' : 'none';
      const btn = document.getElementById('btn-quick-quests');
      if (!btn) return;
      let dot = btn.querySelector('.quick-badge-dot');
      if (claimable > 0 && !dot) {
        dot = document.createElement('span');
        dot.className = 'quick-badge-dot';
        btn.appendChild(dot);
      }
      if (dot) {
        dot.style.display = claimable > 0 ? '' : 'none';
        dot.title = claimable > 0 ? `${claimable} nhiệm vụ sẵn sàng nhận thưởng` : '';
      }
    }

    bindUI() {
      if (this._bound || typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      const modal = document.getElementById('quests-modal');
      if (!modal) return;
      this._bound = true;

      const close = () => this.closeModal();
      const bindBtn = (id, fn) => {
        const el = document.getElementById(id);
        if (!el || el.__vovBountyBound) return;
        el.__vovBountyBound = true;
        el.addEventListener('click', fn);
      };
      bindBtn('btn-quick-quests', () => this.openModal());
      bindBtn('btn-top-bounties', () => this.openModal());
      bindBtn('btn-quests-close-x', close);
      bindBtn('btn-quests-close', close);
      if (!modal.__vovBountyBgBound) {
        modal.__vovBountyBgBound = true;
        modal.addEventListener('click', (e) => {
          if (e.target === modal) close();
        });
      }
      this.updateBadge();
    }

    openModal(tab = null) {
      this.bindUI();
      if (tab === 'daily' || tab === 'weekly') this.activeTab = tab;
      this.ensureState();
      this.renderModal();
      const modal = typeof document !== 'undefined' ? document.getElementById('quests-modal') : null;
      if (!modal) return;
      if (typeof window !== 'undefined' && window.uiCore && typeof window.uiCore.showModal === 'function') {
        window.uiCore.showModal(modal);
      } else if (modal.classList) {
        modal.classList.remove('hidden');
      }
    }

    closeModal() {
      const modal = typeof document !== 'undefined' ? document.getElementById('quests-modal') : null;
      if (!modal) return;
      if (typeof window !== 'undefined' && window.uiCore && typeof window.uiCore.hideModal === 'function') {
        window.uiCore.hideModal(modal);
      } else if (modal.classList) {
        modal.classList.add('hidden');
      }
    }

    renderModal() {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
      const modal = document.getElementById('quests-modal');
      if (!modal) return;
      const listContainer = modal.querySelector('.quests-list-scroll');
      if (!listContainer) return;

      const sm = typeof window !== 'undefined' ? window.saveManager : null;
      const gold = sm ? sm.getGold() : 0;
      const diamonds = sm ? sm.getDiamonds() : 0;
      const tickets = sm && typeof sm.getBannerTickets === 'function' ? sm.getBannerTickets() : 0;

      const dailyList = this.getCycleBounties('daily');
      const weeklyList = this.getCycleBounties('weekly');
      const dailyReady = dailyList.filter((q) => q.claimable).length;
      const weeklyReady = weeklyList.filter((q) => q.claimable).length;

      let bar = modal.querySelector('#bounty-header-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'bounty-header-bar';
        bar.className = 'bounty-header-bar';
        listContainer.parentNode.insertBefore(bar, listContainer);
      }
      const activeList = this.activeTab === 'weekly' ? weeklyList : dailyList;
      const claimableInTab = activeList.filter((q) => q.claimable).length;
      const resetIn = getResetCountdown(this.activeTab);

      bar.innerHTML = `
        <div class="bounty-tabs-row">
          <button type="button" class="bounty-tab-btn${this.activeTab === 'daily' ? ' active' : ''}" data-bounty-tab="daily">
            📅 Hàng Ngày ${dailyReady > 0 ? `<span class="bounty-tab-pill">${dailyReady}</span>` : ''}
          </button>
          <button type="button" class="bounty-tab-btn${this.activeTab === 'weekly' ? ' active' : ''}" data-bounty-tab="weekly">
            🗓️ Hàng Tuần ${weeklyReady > 0 ? `<span class="bounty-tab-pill">${weeklyReady}</span>` : ''}
          </button>
        </div>
        <div class="bounty-wallet-row">
          <span class="bounty-reset-txt">⏳ Làm mới sau: <strong>${resetIn}</strong></span>
          <div class="bounty-wallet-pills">
            <span>🪙 <strong>${gold.toLocaleString()}</strong></span>
            <span>💎 <strong>${diamonds.toLocaleString()}</strong></span>
            <span>🎫 <strong>${tickets}</strong> Vé Quay</span>
          </div>
          <button type="button" id="btn-bounty-claim-all" class="btn btn-primary btn-sm"${claimableInTab > 0 ? '' : ' disabled'}>
            ⭐ NHẬN TẤT CẢ (${claimableInTab})
          </button>
        </div>
      `;

      bar.querySelectorAll('.bounty-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeTab = btn.getAttribute('data-bounty-tab') === 'weekly' ? 'weekly' : 'daily';
          this.renderModal();
        });
      });
      const claimAllBtn = bar.querySelector('#btn-bounty-claim-all');
      if (claimAllBtn) {
        claimAllBtn.addEventListener('click', () => {
          const res = this.claimAll(this.activeTab);
          if (res.ok && window.uiManager?.showToast) {
            const parts = [];
            if (res.gold) parts.push(`+${res.gold.toLocaleString()} 🪙`);
            if (res.diamonds) parts.push(`+${res.diamonds.toLocaleString()} 💎`);
            if (res.tickets) parts.push(`+${res.tickets} 🎫 Vé Quay`);
            window.uiManager.showToast(`🎉 Đã nhận ${res.count} nhiệm vụ: ${parts.join(' • ')}`);
          }
        });
      }

      listContainer.innerHTML = '';
      for (const q of activeList) {
        const pct = Math.max(0, Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100)));
        const rewardPills = [];
        if (q.rewards.gold > 0) rewardPills.push(`<span class="bounty-r-pill gold">+${q.rewards.gold.toLocaleString()} 🪙</span>`);
        if (q.rewards.diamonds > 0) rewardPills.push(`<span class="bounty-r-pill diamond">+${q.rewards.diamonds} 💎</span>`);
        if (q.rewards.tickets > 0) rewardPills.push(`<span class="bounty-r-pill ticket">+${q.rewards.tickets} 🎫 Vé</span>`);

        const card = document.createElement('div');
        card.className = `quest-item-card bounty-card${q.claimed ? ' is-claimed' : (q.claimable ? ' is-claimable' : '')}`;
        card.innerHTML = `
          <div class="quest-info">
            <div class="quest-title">${q.icon} ${q.title}</div>
            <div class="quest-desc">${q.desc}</div>
            <div class="bounty-progress-bar"><div class="bounty-progress-fill" style="width:${pct}%"></div></div>
            <div class="bounty-rewards-row">${rewardPills.join('')}</div>
          </div>
          <div class="quest-progress-wrap">
            <span class="quest-progress-text">${q.progress.toLocaleString()} / ${q.target.toLocaleString()}</span>
            ${q.claimed
              ? '<span class="quest-status-claimed">ĐÃ NHẬN ✓</span>'
              : (q.claimable
                ? `<button type="button" class="btn btn-primary btn-sm btn-claim-quest" data-quest-id="${q.id}">NHẬN THƯỞNG ⭐</button>`
                : '<span class="quest-status-ongoing">ĐANG TIẾN HÀNH</span>')}
          </div>
        `;
        const claimBtn = card.querySelector('.btn-claim-quest');
        if (claimBtn) {
          claimBtn.addEventListener('click', () => {
            const res = this.claimQuest(q.id);
            if (res.ok && window.uiManager?.showToast) {
              const parts = [];
              if (res.rewards.gold) parts.push(`+${res.rewards.gold} 🪙`);
              if (res.rewards.diamonds) parts.push(`+${res.rewards.diamonds} 💎`);
              if (res.rewards.tickets) parts.push(`+${res.rewards.tickets} 🎫 Vé Quay`);
              window.uiManager.showToast(`⭐ Nhận thưởng "${q.title}": ${parts.join(' • ')}`);
            }
          });
        }
        listContainer.appendChild(card);
      }
    }
  }

  const bountyManager = new BountyManager();
  if (typeof window !== 'undefined') {
    window.BountyManager = BountyManager;
    window.bountyManager = bountyManager;
    window.BOUNTY_DEFINITIONS = { daily: DAILY_BOUNTIES, weekly: WEEKLY_BOUNTIES };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { BountyManager, DAILY_BOUNTIES, WEEKLY_BOUNTIES, getDailyKey, getWeeklyKey };
  }
})();
