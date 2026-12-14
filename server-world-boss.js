const fs = require('fs');
const path = require('path');

const WORLD_BOSS_ROSTER = [
  {
    id: 'haclang',
    name: 'HẮC LANG HUYẾT NGUYỆT',
    title: 'Thủ Lĩnh Huyết Nguyệt Toàn Server',
    bossClass: 'BossHacLang',
    maxHp: 1500000,
    arenaStage: 2,
    icon: '🐺',
    avatar: 'assets/images/cards/card_pvp_event.jpg',
    color: '#f43f5e',
    desc: 'Hắc Lang hóa cuồng dưới trăng máu — chém nhanh, phi đao dày và hồi Định Lực cực nhanh.'
  },
  {
    id: 'thietquyen',
    name: 'THIẾT QUYỀN MA TÔN',
    title: 'Nắm Đấm Phá Sơn',
    bossClass: 'BossThietQuyen',
    maxHp: 1800000,
    arenaStage: 3,
    icon: '🥊',
    avatar: 'assets/images/cards/card_map_expand.jpg',
    color: '#f59e0b',
    desc: 'Thân thể bất hoại với Địa Chấn hủy diệt — cần phản đòn và phá Poise liên tục.'
  },
  {
    id: 'longvuong',
    name: 'LONG VƯƠNG THÂM UYÊN',
    title: 'Chúa Tể Thủy Vực',
    bossClass: 'BossLongVuong',
    maxHp: 2000000,
    arenaStage: 4,
    icon: '🐉',
    avatar: 'assets/images/cards/card_bossrush_arena.jpg',
    color: '#38bdf8',
    desc: 'Long Vương ngự trị biển sâu — tung Sóng Thần & lôi điện trấn áp toàn sân.'
  },
  {
    id: 'huyetanh',
    name: 'HUYẾT ẢNH THỐNG SOÁI',
    title: 'Bóng Ma Vô Ảnh',
    bossClass: 'BossHuyetAnh',
    maxHp: 2200000,
    arenaStage: 4,
    icon: '🥷',
    avatar: 'assets/images/cards/card_ho_pho.jpg',
    color: '#e11d48',
    desc: 'Thủ lĩnh Ám Vệ — thoắt ẩn thoắt hiện với chuỗi đòn chớp nhoáng.'
  },
  {
    id: 'dunghai',
    name: 'SONG ĐAO PHÓ DUNG HẢI',
    title: 'Bắc Đao Huyết Chiến',
    bossClass: 'BossDungHai',
    maxHp: 2400000,
    arenaStage: 13,
    icon: '⚔️',
    avatar: 'assets/images/characters/char_dunghai.png',
    color: '#ef4444',
    desc: 'Song đao Xuất Huyết và tốc độ áp sát nghẹt thở.'
  },
  {
    id: 'giangmanh',
    name: 'VÕ THẦN NGÔ GIANG MẠNH',
    title: 'Đoạn Nghĩa Đỉnh Phong',
    bossClass: 'BossGiangManh',
    maxHp: 2800000,
    arenaStage: 20,
    icon: '❄️',
    avatar: 'assets/images/characters/char_giangmanh.png',
    color: '#60a5fa',
    desc: 'Băng Thần tối thượng họ Ngô — đọc chiêu và đóng băng kẻ khiêu chiến.'
  }
];

const MILESTONE_REWARDS = [
  { pct: 10, gold: 250, diamonds: 40, tickets: 0, label: 'Mốc 90% HP còn lại' },
  { pct: 20, gold: 300, diamonds: 50, tickets: 1, label: 'Mốc 80% HP còn lại' },
  { pct: 30, gold: 350, diamonds: 60, tickets: 0, label: 'Mốc 70% HP còn lại' },
  { pct: 40, gold: 400, diamonds: 75, tickets: 1, label: 'Mốc 60% HP còn lại' },
  { pct: 50, gold: 500, diamonds: 100, tickets: 1, label: 'Nửa Cây Máu Boss!' },
  { pct: 60, gold: 600, diamonds: 110, tickets: 1, label: 'Mốc 40% HP còn lại' },
  { pct: 70, gold: 700, diamonds: 120, tickets: 1, label: 'Mốc 30% HP còn lại' },
  { pct: 80, gold: 800, diamonds: 150, tickets: 2, label: 'Mốc 20% HP còn lại' },
  { pct: 90, gold: 1000, diamonds: 180, tickets: 2, label: 'Mốc 10% HP cuối!' },
  { pct: 100, gold: 1500, diamonds: 300, tickets: 3, label: 'HẠ GỤC BOSS WORLD!' }
];

const MIN_DAMAGE_FOR_MILESTONE = 1500;
const MAX_SUBMIT_DAMAGE_PER_RUN = 120000;

function getVnWeekInfo(nowMs = Date.now()) {
  const vnMs = nowMs + 7 * 3600 * 1000;
  const d = new Date(vnMs);
  const utcDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7);
  const weekKey = `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (dayNum - 1), 0, 0, 0));
  const startsAt = mon.getTime() - 7 * 3600 * 1000;
  const endsAt = startsAt + 7 * 86400 * 1000;
  const weekOrdinal = Math.floor(startsAt / (7 * 86400 * 1000));
  return { weekKey, weekNo, startsAt, endsAt, bossIndex: Math.abs(weekOrdinal) % WORLD_BOSS_ROSTER.length };
}

function createWorldBossStore(filePath, options = {}) {
  let state = null;
  const nowFn = typeof options.now === 'function' ? options.now : () => Date.now();
  const minDamageRequired = Number.isFinite(Number(options.minDamageRequired))
    ? Math.max(0, Number(options.minDamageRequired))
    : MIN_DAMAGE_FOR_MILESTONE;

  function buildFreshWeek(nowMs) {
    const info = getVnWeekInfo(nowMs);
    const boss = WORLD_BOSS_ROSTER[info.bossIndex] || WORLD_BOSS_ROSTER[0];
    return {
      weekKey: info.weekKey,
      bossIndex: info.bossIndex,
      bossId: boss.id,
      bossName: boss.name,
      bossTitle: boss.title,
      bossClass: boss.bossClass,
      icon: boss.icon,
      avatar: boss.avatar,
      color: boss.color,
      desc: boss.desc,
      arenaStage: boss.arenaStage,
      maxHp: boss.maxHp,
      currentHp: boss.maxHp,
      overkillDamage: 0,
      totalHits: 0,
      totalAttempts: 0,
      startedAt: info.startsAt,
      endsAt: info.endsAt,
      defeatedAt: null,
      contributions: {}
    };
  }

  function loadState() {
    if (!state) {
      try {
        if (fs.existsSync(filePath)) {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          if (parsed && typeof parsed === 'object' && parsed.weekKey) {
            state = parsed;
          }
        }
      } catch (_) {}
    }
    const nowMs = nowFn();
    const curInfo = getVnWeekInfo(nowMs);
    if (!state || state.weekKey !== curInfo.weekKey) {
      state = buildFreshWeek(nowMs);
      flushState();
    }
    if (!state.contributions || typeof state.contributions !== 'object') state.contributions = {};
    return state;
  }

  function flushState() {
    if (!state) return;
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmp, filePath);
    } catch (_) {}
  }

  function getPercentDefeated(st) {
    if (!st || !st.maxHp) return 0;
    const lost = Math.max(0, st.maxHp - Math.max(0, st.currentHp));
    return Math.min(100, Math.floor((lost / st.maxHp) * 1000) / 10);
  }

  function getUnlockedMilestones(st) {
    const pct = getPercentDefeated(st);
    return MILESTONE_REWARDS.filter((m) => pct >= m.pct || st.currentHp <= 0).map((m) => m.pct);
  }

  function getStatus(username = null) {
    const st = loadState();
    const nowMs = nowFn();
    const pctDefeated = getPercentDefeated(st);
    const unlockedSet = new Set(getUnlockedMilestones(st));
    const entry = username && Object.hasOwn(st.contributions, username) ? st.contributions[username] : null;
    const myDamage = entry ? Number(entry.totalDamage || 0) : 0;
    const myClaimed = entry && Array.isArray(entry.claimedMilestones) ? entry.claimedMilestones : [];
    const qualified = myDamage >= minDamageRequired;

    const leaderboard = Object.values(st.contributions)
      .map((c) => ({
        username: c.username,
        displayName: c.displayName || c.username,
        totalDamage: Number(c.totalDamage || 0),
        bestRunDamage: Number(c.bestRunDamage || 0),
        attempts: Number(c.attempts || 0)
      }))
      .sort((a, b) => b.totalDamage - a.totalDamage || a.username.localeCompare(b.username))
      .slice(0, 20);

    const milestones = MILESTONE_REWARDS.map((m) => {
      const serverReached = unlockedSet.has(m.pct);
      const claimed = myClaimed.includes(m.pct);
      return {
        ...m,
        serverReached,
        qualified,
        claimed,
        claimable: serverReached && qualified && !claimed
      };
    });

    return {
      weekKey: st.weekKey,
      bossId: st.bossId,
      bossName: st.bossName,
      bossTitle: st.bossTitle,
      bossClass: st.bossClass,
      icon: st.icon,
      avatar: st.avatar,
      color: st.color,
      desc: st.desc,
      arenaStage: st.arenaStage,
      maxHp: st.maxHp,
      currentHp: st.currentHp,
      overkillDamage: st.overkillDamage || 0,
      percentDefeated: pctDefeated,
      totalParticipants: Object.keys(st.contributions).length,
      totalAttempts: st.totalAttempts || 0,
      defeatedAt: st.defeatedAt || null,
      endsAt: st.endsAt,
      remainingMs: Math.max(0, st.endsAt - nowMs),
      minDamageRequired,
      myContribution: {
        totalDamage: myDamage,
        bestRunDamage: entry ? Number(entry.bestRunDamage || 0) : 0,
        attempts: entry ? Number(entry.attempts || 0) : 0,
        qualified,
        claimedMilestones: [...myClaimed]
      },
      milestones,
      leaderboard
    };
  }

  function submitDamage(acc, body = {}) {
    if (!acc || !acc.username) return { ok: false, status: 401, error: 'Cần đăng nhập tài khoản máy chủ để ghi nhận sát thương Boss World.' };
    const st = loadState();
    const rawDmg = Math.round(Number(body.damage) || 0);
    if (!Number.isFinite(rawDmg) || rawDmg <= 0) {
      return { ok: false, status: 400, error: 'Lượt đánh chưa gây sát thương nào lên Boss World.' };
    }
    const clampedDmg = Math.min(MAX_SUBMIT_DAMAGE_PER_RUN, rawDmg);
    const hits = Math.max(1, Math.min(2000, Math.round(Number(body.hits) || 1)));
    const nowMs = nowFn();

    const prevUnlocked = new Set(getUnlockedMilestones(st));
    if (st.currentHp > 0) {
      const applied = Math.min(st.currentHp, clampedDmg);
      st.currentHp = Math.max(0, st.currentHp - applied);
      const extra = clampedDmg - applied;
      if (extra > 0) st.overkillDamage = (st.overkillDamage || 0) + extra;
      if (st.currentHp === 0 && !st.defeatedAt) st.defeatedAt = nowMs;
    } else {
      st.overkillDamage = (st.overkillDamage || 0) + clampedDmg;
    }
    st.totalHits = (st.totalHits || 0) + hits;
    st.totalAttempts = (st.totalAttempts || 0) + 1;

    const uname = acc.username;
    const prev = st.contributions[uname] || {
      username: uname,
      displayName: acc.displayName || uname,
      totalDamage: 0,
      bestRunDamage: 0,
      attempts: 0,
      claimedMilestones: [],
      lastHitAt: 0
    };
    prev.displayName = acc.displayName || prev.displayName || uname;
    prev.totalDamage = Number(prev.totalDamage || 0) + clampedDmg;
    prev.bestRunDamage = Math.max(Number(prev.bestRunDamage || 0), clampedDmg);
    prev.attempts = Number(prev.attempts || 0) + 1;
    prev.lastHitAt = nowMs;
    st.contributions[uname] = prev;
    flushState();

    const nextUnlocked = getUnlockedMilestones(st);
    const newlyUnlocked = nextUnlocked.filter((p) => !prevUnlocked.has(p));

    return {
      ok: true,
      appliedDamage: clampedDmg,
      newlyUnlockedMilestones: newlyUnlocked,
      status: getStatus(uname)
    };
  }

  function claimMilestone(acc, milestoneParam, applyToAccountFn = null) {
    if (!acc || !acc.username) return { ok: false, status: 401, error: 'Cần đăng nhập tài khoản máy chủ.' };
    const st = loadState();
    const uname = acc.username;
    const entry = st.contributions[uname];
    const myDmg = entry ? Number(entry.totalDamage || 0) : 0;
    if (!entry || myDmg < minDamageRequired) {
      return {
        ok: false,
        status: 403,
        error: `Bạn cần đóng góp tối thiểu ${minDamageRequired.toLocaleString()} sát thương trong tuần để nhận thưởng mốc!`
      };
    }

    const unlockedSet = new Set(getUnlockedMilestones(st));
    if (!Array.isArray(entry.claimedMilestones)) entry.claimedMilestones = [];

    const reqAll = milestoneParam === 'all';
    const targetPct = reqAll ? null : Number(milestoneParam);
    const candidates = MILESTONE_REWARDS.filter((m) => {
      if (!reqAll && m.pct !== targetPct) return false;
      return unlockedSet.has(m.pct) && !entry.claimedMilestones.includes(m.pct);
    });

    if (!candidates.length) {
      return { ok: false, status: 409, error: 'Không có mốc thưởng nào đủ điều kiện hoặc bạn đã nhận rồi.' };
    }

    const granted = { gold: 0, diamonds: 0, tickets: 0, milestones: [] };
    for (const m of candidates) {
      entry.claimedMilestones.push(m.pct);
      granted.gold += m.gold;
      granted.diamonds += m.diamonds;
      granted.tickets += m.tickets;
      granted.milestones.push(m.pct);
    }

    if (typeof applyToAccountFn === 'function') {
      applyToAccountFn(acc, granted, st.weekKey);
    }
    flushState();

    return {
      ok: true,
      granted,
      status: getStatus(uname)
    };
  }

  function restoreContribution(acc, body = {}) {
    if (!acc || !acc.username) return { ok: false, status: 401, error: 'Cần đăng nhập tài khoản máy chủ.' };
    const st = loadState();
    if (body.weekKey && body.weekKey !== st.weekKey) {
      return { ok: true, restoredDamage: 0, ignoredWeekMismatch: true, status: getStatus(acc.username) };
    }

    const uname = acc.username;
    const prev = st.contributions[uname] || {
      username: uname,
      displayName: acc.displayName || uname,
      totalDamage: 0,
      bestRunDamage: 0,
      attempts: 0,
      claimedMilestones: [],
      lastHitAt: 0
    };

    const prevTotal = Math.max(0, Math.round(Number(prev.totalDamage || 0)));
    const prevBest = Math.max(0, Math.round(Number(prev.bestRunDamage || 0)));
    const prevAttempts = Math.max(0, Math.round(Number(prev.attempts || 0)));
    const targetTotal = Math.min(st.maxHp, Math.max(0, Math.round(Number(body.totalDamage) || 0)));
    const targetBest = Math.min(MAX_SUBMIT_DAMAGE_PER_RUN, Math.max(0, Math.round(Number(body.bestRunDamage) || 0)));
    const targetAttempts = Math.min(500, Math.max(targetTotal > 0 ? 1 : 0, Math.round(Number(body.attempts) || 0)));
    const incomingClaimed = Array.isArray(body.claimedMilestones)
      ? body.claimedMilestones.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 10 && n <= 100 && n % 10 === 0)
      : [];

    const delta = Math.max(0, targetTotal - prevTotal);
    const nowMs = nowFn();
    let changed = false;

    if (delta > 0) {
      if (st.currentHp > 0) {
        const applied = Math.min(st.currentHp, delta);
        st.currentHp = Math.max(0, st.currentHp - applied);
        const extra = delta - applied;
        if (extra > 0) st.overkillDamage = (st.overkillDamage || 0) + extra;
        if (st.currentHp === 0 && !st.defeatedAt) st.defeatedAt = nowMs;
      } else {
        st.overkillDamage = (st.overkillDamage || 0) + delta;
      }
      st.totalAttempts = (st.totalAttempts || 0) + Math.max(0, targetAttempts - prevAttempts);
      prev.totalDamage = prevTotal + delta;
      prev.lastHitAt = prev.lastHitAt || nowMs;
      changed = true;
    }

    if (targetBest > prevBest) {
      prev.bestRunDamage = targetBest;
      changed = true;
    }
    if (targetAttempts > prevAttempts) {
      prev.attempts = targetAttempts;
      changed = true;
    }

    const prevClaimed = Array.isArray(prev.claimedMilestones) ? prev.claimedMilestones : [];
    const mergedClaimed = [...new Set([...prevClaimed, ...incomingClaimed])];
    if (mergedClaimed.length > prevClaimed.length) {
      prev.claimedMilestones = mergedClaimed;
      changed = true;
    }

    if (changed || (targetTotal > 0 && !st.contributions[uname])) {
      prev.displayName = acc.displayName || prev.displayName || uname;
      st.contributions[uname] = prev;
      flushState();
    }

    return {
      ok: true,
      restoredDamage: delta,
      status: getStatus(uname)
    };
  }

  return {
    getStatus,
    submitDamage,
    claimMilestone,
    restoreContribution,
    MIN_DAMAGE_FOR_MILESTONE,
    MILESTONE_REWARDS,
    WORLD_BOSS_ROSTER
  };
}

module.exports = {
  createWorldBossStore,
  getVnWeekInfo,
  WORLD_BOSS_ROSTER,
  MILESTONE_REWARDS,
  MIN_DAMAGE_FOR_MILESTONE
};
