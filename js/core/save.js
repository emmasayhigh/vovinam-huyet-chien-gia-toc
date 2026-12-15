/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * js/save.js - Hệ thống lưu tiến trình localStorage (có kiểm tra & nâng cấp dữ liệu)
 *
 * Dữ liệu lưu:
 *  - Chương/màn đã hoàn thành
 *  - Nhân vật đã mở khóa + nhân vật đang chọn
 *  - Nhiệm vụ phụ đã làm
 *  - Lựa chọn cốt truyện quan trọng (3 lựa chọn -> 4 kết thúc)
 *  - Kết thúc đã đạt, thành tích
 *  - Cài đặt âm thanh
 */

const SAVE_KEY = 'vovinam_huyet_chinh_gia_toc';
const saveRules = window.SAVE_RULES || require('../data/saveRules');
const SAVE_VERSION = saveRules.version;
const LAST_CAMPAIGN_STAGE = saveRules.lastCampaignStage;
const SKIN_BANNER_COST = 60;
const SKIN_BANNER_PITY = saveRules.bannerPity;
const SKIN_BANNER_EARLY_SKIN_CHANCE = typeof saveRules.bannerEarlySkinChance === 'number' ? saveRules.bannerEarlySkinChance : 1;
const SKIN_BANNER_REWARDS = [
  { chance: SKIN_BANNER_EARLY_SKIN_CHANCE, isSkin: true, label: 'Trang phục Sự Kiện (1%)' },
  { chance: 30, gold: 300, label: '+300 Vàng' },
  { chance: 28, gold: 500, label: '+500 Vàng' },
  { chance: 18, gold: 1000, label: '+1,000 Vàng' },
  { chance: 13, diamonds: 20, label: '+20 Kim Cương' },
  { chance: 7, diamonds: 45, label: '+45 Kim Cương' },
  { chance: 3, diamonds: 100, label: '+100 Kim Cương' }
];
const FRESH_RESET_KEY = 'vovinam_clean_reset_2026_v1';
const VALID_CHARACTER_IDS = ['nghi', 'dinhan', 'hoanganh', 'bichlam', 'dunghai', 'huavudai', 'giangmanh', 'vananh', 'tiendang', 'thienkhanh'];
const RAID_EXCLUSIVE_CHARACTERS = ['danhthuan', 'daotu', 'linhhao'];
const XMAS_WHEEL_SLOTS = [
  { id: 0, label: '400 Vàng', shortLabel: '400', icon: '🪙', gold: 400, rarity: 'COMMON' },
  { id: 1, label: '50 Kim Cương', shortLabel: '50', icon: '💎', diamonds: 50, rarity: 'RARE' },
  { id: 2, label: '1 Vé Quay', shortLabel: '1', icon: '🎫', bannerTickets: 1, rarity: 'RARE' },
  {
    id: 3,
    label: 'Triệu Vinh Tâm — Ông Già Noel Đại Gia',
    shortLabel: 'NOEL ĐỎ',
    icon: '🎅',
    grand: true,
    rarity: 'MYTHIC',
    image: 'assets/images/characters/char_vinhtam_noel.jpg',
    skin: { charId: 'vinhtam', skinId: 'noel_santa', shopKey: 'skin_vinhtam_noel_santa' }
  },
  { id: 4, label: '700 Vàng', shortLabel: '700', icon: '🪙', gold: 700, rarity: 'COMMON' },
  { id: 5, label: '80 Kim Cương', shortLabel: '80', icon: '💎', diamonds: 80, rarity: 'EPIC' },
  { id: 6, label: '2 Vé Quay', shortLabel: '2', icon: '🎫', bannerTickets: 2, rarity: 'EPIC' },
  { id: 7, label: '1.000 Vàng', shortLabel: '1K', icon: '🪙', gold: 1000, rarity: 'RARE' },
  { id: 8, label: '120 Kim Cương', shortLabel: '120', icon: '💎', diamonds: 120, rarity: 'EPIC' },
  { id: 9, label: '1.500 Vàng', shortLabel: '1.5K', icon: '🪙', gold: 1500, rarity: 'EPIC' },
  { id: 10, label: '3 Vé Quay', shortLabel: '3', icon: '🎫', bannerTickets: 3, rarity: 'EPIC' },
  { id: 11, label: '200 Kim Cương', shortLabel: '200', icon: '💎', diamonds: 200, rarity: 'MYTHIC' }
];
const XMAS_WHEEL_COSTS = [40, 60, 80, 100, 120, 150, 180, 220, 260, 320, 400, 500];

class SaveManager {
  constructor() {
    this.key = SAVE_KEY;
    this.version = SAVE_VERSION;
    this.didCleanReset = false;
    this._serverTimeVerified = false;
    this._serverBaseMs = 0;
    this._perfBaseMs = 0;
    this.ensureCleanResetOnce();
    this.data = this.createDefaults();
    this.load();
  }

  setServerTime(serverMs) {
    const ms = Number(serverMs);
    if (!Number.isFinite(ms) || ms <= 0) return false;
    this._serverBaseMs = ms;
    this._perfBaseMs = (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
    this._serverTimeVerified = true;
    return true;
  }

  isServerTimeVerified() {
    return !!this._serverTimeVerified;
  }

  getTrustedNow() {
    if (!this._serverTimeVerified) return null;
    const elapsed = (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? Math.max(0, performance.now() - this._perfBaseMs)
      : 0;
    return new Date(this._serverBaseMs + elapsed);
  }

  ensureCleanResetOnce() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem(FRESH_RESET_KEY) !== '1') {
        if (localStorage.getItem(this.key)) {
          this.didCleanReset = true;
        }
        localStorage.removeItem(this.key);
        localStorage.removeItem('vovinam_fx_settings');
        localStorage.setItem(FRESH_RESET_KEY, '1');
      }
    } catch (e) {
      // Ignore storage access errors
    }
  }

  createDefaults() {
    return {
      version: SAVE_VERSION,
      createdAt: Date.now(),
      currentStage: 1,            // màn chơi gợi ý khi bấm "Tiếp tục"
      selectedCharacter: 'nghi',  // nhân vật đang chọn
      completedStages: [],        // id màn đã hoàn thành
      unlockedCharacters: ['nghi'],
      missionsDone: [],           // id nhiệm vụ phụ đã hoàn thành
      choices: {},                // { rescue: 'break'|'proof', mountain: 'withdraw'|'listen', danghai: 'handover'|'spare' }
      endings: [],                // id kết thúc đã đạt
      bossesDefeated: [],         // id boss đã hạ
      achievements: [],           // id thành tích
      dialogueSeen: [],           // id cảnh đã xem (để bỏ qua cinematic lần 2)
      // Hệ thống điều tra & Huyết Án Họ Phó:
      evidenceFound: [],          // id bằng chứng đã tìm thấy
      evidenceCustody: {},        // { [docId]: 'nghi' | 'danempho' | 'dunghai' | 'hoanganh' | 'huavudai' | 'public' | 'destroyed' }
      evidenceDestroyed: [],      // id bằng chứng bị tiêu huỷ
      evidenceDecoded: [],        // id bằng chứng đã giải mã
      characterTrust: {           // Mức độ tin nhiệm của từng nhân vật (0 - 100)
        danempho: 50,
        dunghai: 30,
        hoanganh: 40,
        huavudai: 60,
        giangmanh: 20
      },
      storyFlags: {},             // Cờ sự kiện & bí mật đã mở
      allyAvailability: {         // Đồng minh sẵn sàng chi viện trong chiến đấu
        hoanganh: false,
        dunghai: false,
        danempho: false,
        bichlam: false,
        dinhan: false,
        huavudai: false,
        giangmanh: false
      },
      selectedAlly: 'auto',       // Đồng minh viện trợ đang chọn ('auto' hoặc charId)
      flashbackChoices: [],       // Quyết định trong hồi ức Dung Hải
      stats: { totalHits: 0, bestCombo: 0, perfectDodges: 0, stagesCleared: 0 },
      settings: { musicVolume: 0.45, sfxVolume: 0.85, muted: false },

      // ==========================================
      // CÁC HỆ THỐNG MỚI ĐƯỢC BỔ SUNG:
      // ==========================================
      stageBestRecords: {},       // { [stageId]: { rank, score, timeStr, timeSec, maxCombo, hits, hpPercent, dodges, counters, sideDone, date } }
      deductionsSolved: [],       // [deductionId] id các suy luận đúng đã giải quyết
      bossRecords: {},            // { [bossId]: { [modifier]: { cleared, rank, score, timeStr, date } } }
      tutorialCompleted: false,   // Đã hoàn thành tương tác hướng dẫn
      tutorialSkipped: false,     // Đã bỏ qua hướng dẫn
      trainingDrillsCompleted: [],// Các bài tập luyện võ đã hoàn thành
      trainingFreeUnlocked: false,// Đã mở khóa chế độ Luyện tự do
      equippedSkins: {},          // { [charId]: 'default' | 'vovinam' }
      customKeybindings: null,    // Tùy chỉnh phím điều khiển
      gold: 600,                  // Tiền tệ Vàng (🪙) dùng trong Cửa Hàng Gia Tộc
      diamonds: 25,               // Tiền tệ Kim Cương (💎) dùng trong Cửa Hàng Gia Tộc
      bannerTickets: 0,           // Vé Quay Banner sự kiện (🎫)
      shopPurchases: [],          // Danh sách vật phẩm / nhân vật đã mua trong Shop
      skinBannerRolls: 0,         // Bộ đếm bảo hiểm vòng quay sự kiện (100 lần)
      skinBannerHistory: [],      // Lịch sử 50 lượt quay sự kiện gần nhất
      xmasWheelYear: 0,           // Năm sự kiện Vòng Quay Giáng Sinh 12 ô
      xmasWheelClaimed: [],       // Danh sách chỉ số ô (0..11) đã trúng & loại khỏi vòng quay
      xmasNghiGiftClaimedYear: 0, // Năm đã nhận quà Giáng Sinh 24-25/12 (Ngô Nhất Nghị)
      economySeq: 0,              // Số thứ tự biến động tài nguyên (chống F5 hoàn kim cương)
      economyUpdatedAt: 0,        // Mốc thời gian biến động tài nguyên gần nhất
      bounties: {                 // Nhiệm vụ Ngày & Tuần
        dailyKey: '',
        weeklyKey: '',
        daily: { progress: {}, claimed: [] },
        weekly: { progress: {}, claimed: [] }
      },
      worldBossClaimed: {},       // { [weekKey]: [milestonePct, ...] }
      worldBossContribution: {},  // { [weekKey]: { totalDamage, bestRunDamage, attempts, claimedMilestones } }
      raidMaterials: {            // Vật phẩm rơi từ Khu Vực RAID dùng mở khóa Võ Sĩ
        koi_jade: 0,
        taichi_hook: 0,
        jade_covenant: 0,
        crimson_core: 0
      },
      raidClears: {}              // Kỷ lục & số lần vượt từng Khu Vực RAID
    };
  }

  // -------------------------------------------------------------------------
  // KIỂM TRA DỮ LIỆU CŨ / HỎNG (để bản nâng cấp không làm crash phiên bản mới)
  // -------------------------------------------------------------------------
  sanitize(raw) {
    const def = this.createDefaults();
    if (!raw || typeof raw !== 'object') return def;
    const out = def;

    out.version = SAVE_VERSION;
    out.createdAt = typeof raw.createdAt === 'number' ? raw.createdAt : def.createdAt;
    if (typeof raw.updatedAt === 'number' && isFinite(raw.updatedAt)) {
      out.updatedAt = raw.updatedAt;
    }
    if (typeof raw.resetAt === 'number' && isFinite(raw.resetAt)) {
      out.resetAt = raw.resetAt;
    }
    out.currentStage = this.clampInt(raw.currentStage, 1, LAST_CAMPAIGN_STAGE, 1);
    out.selectedCharacter = typeof raw.selectedCharacter === 'string' ? raw.selectedCharacter : 'nghi';

    out.completedStages = this.cleanArray(raw.completedStages, 'number');
    out.unlockedCharacters = this.cleanArray(raw.unlockedCharacters, 'string');
    out.missionsDone = this.cleanArray(raw.missionsDone, 'string');
    out.endings = this.cleanArray(raw.endings, 'string');
    out.bossesDefeated = this.cleanArray(raw.bossesDefeated, 'string');
    out.achievements = this.cleanArray(raw.achievements, 'string');
    out.dialogueSeen = this.cleanArray(raw.dialogueSeen, 'string');

    // Nâng cấp mảng điều tra & tin nhiệm
    out.evidenceFound = this.cleanArray(raw.evidenceFound, 'string');
    out.evidenceDestroyed = this.cleanArray(raw.evidenceDestroyed, 'string');
    out.evidenceDecoded = this.cleanArray(raw.evidenceDecoded, 'string');
    out.flashbackChoices = this.cleanArray(raw.flashbackChoices, 'string');

    if (raw.evidenceCustody && typeof raw.evidenceCustody === 'object') {
      out.evidenceCustody = Object.assign({}, raw.evidenceCustody);
    }
    if (raw.characterTrust && typeof raw.characterTrust === 'object') {
      ['danempho', 'dunghai', 'hoanganh', 'huavudai', 'giangmanh'].forEach((k) => {
        if (typeof raw.characterTrust[k] === 'number') {
          out.characterTrust[k] = this.clampInt(raw.characterTrust[k], 0, 100, def.characterTrust[k]);
        }
      });
    }
    if (raw.storyFlags && typeof raw.storyFlags === 'object') {
      out.storyFlags = Object.assign({}, raw.storyFlags);
    }
    if (raw.allyAvailability && typeof raw.allyAvailability === 'object') {
      out.allyAvailability = Object.assign({}, def.allyAvailability, raw.allyAvailability);
    } else {
      out.allyAvailability = Object.assign({}, def.allyAvailability);
    }

    if (!out.unlockedCharacters.includes('nghi')) out.unlockedCharacters.unshift('nghi');

    // Tự động khôi phục mở khóa nhân vật & đồng minh dựa trên màn đã hoàn thành hoặc boss đã hạ
    const addUnlock = (id) => {
      if (id && !out.unlockedCharacters.includes(id)) out.unlockedCharacters.push(id);
      if (id && out.allyAvailability) out.allyAvailability[id] = true;
    };
    if (out.completedStages.includes(20) || (Number(raw.version || 0) < 5 && out.completedStages.includes(11)) || out.bossesDefeated.includes('giangmanh') || out.achievements.includes('beat_giangmanh')) {
      addUnlock('giangmanh');
    }
    if (out.completedStages.includes(4) || out.completedStages.includes(5) || out.bossesDefeated.includes('longvuong') || out.bossesDefeated.includes('huavudai')) {
      addUnlock('huavudai');
    }
    if (out.completedStages.includes(9) || out.bossesDefeated.includes('bichlam')) {
      addUnlock('bichlam');
    }
    if (out.completedStages.includes(13) || out.bossesDefeated.includes('dunghai')) {
      addUnlock('dunghai');
    }
    if (out.completedStages.includes(15) || out.bossesDefeated.includes('hoanganh')) {
      addUnlock('hoanganh');
    }
    if (out.completedStages.includes(20) && out.currentStage < LAST_CAMPAIGN_STAGE) {
      out.currentStage = LAST_CAMPAIGN_STAGE;
    }
    if (out.completedStages.includes(21)) {
      addUnlock('vinhtam');
    }
    if (out.completedStages.includes(16) || out.bossesDefeated.includes('dinhan')) {
      addUnlock('dinhan');
    }

    // Đồng bộ 2 chiều giữa mở khóa nhân vật và mở khóa đồng minh (chỉ áp dụng cho 7 đồng minh chính thức)
    const ALLY_KEYS = ['hoanganh', 'dunghai', 'danempho', 'bichlam', 'dinhan', 'huavudai', 'giangmanh'];
    out.unlockedCharacters.forEach((cId) => {
      if (cId && ALLY_KEYS.includes(cId) && out.allyAvailability) out.allyAvailability[cId] = true;
    });
    if (out.allyAvailability) {
      Object.keys(out.allyAvailability).forEach((k) => {
        if (!ALLY_KEYS.includes(k)) delete out.allyAvailability[k];
      });
    }
    Object.keys(out.allyAvailability).forEach((aId) => {
      if (out.allyAvailability[aId] && aId !== 'danempho' && !out.unlockedCharacters.includes(aId)) {
        out.unlockedCharacters.push(aId);
      }
    });
    // Đàn Em Họ Phó là đồng minh hỗ trợ gia tộc từ Màn 2 hoặc khi đã vượt Màn 1
    if ((out.completedStages && out.completedStages.length > 0) || out.currentStage >= 2) {
      out.allyAvailability.danempho = true;
    }

    if (raw.choices && typeof raw.choices === 'object') {
      ['rescue', 'mountain', 'danghai'].forEach((k) => {
        if (typeof raw.choices[k] === 'string') out.choices[k] = raw.choices[k];
      });
    }

    if (raw.stats && typeof raw.stats === 'object') {
      out.stats.totalHits = this.clampInt(raw.stats.totalHits, 0, 1e9, 0);
      out.stats.bestCombo = this.clampInt(raw.stats.bestCombo, 0, 1e6, 0);
      out.stats.perfectDodges = this.clampInt(raw.stats.perfectDodges, 0, 1e9, 0);
      out.stats.stagesCleared = this.clampInt(raw.stats.stagesCleared, 0, 999, 0);
    }

    if (raw.settings && typeof raw.settings === 'object') {
      out.settings.musicVolume = this.clampNum(raw.settings.musicVolume, 0, 1, def.settings.musicVolume);
      out.settings.sfxVolume = this.clampNum(raw.settings.sfxVolume, 0, 1, def.settings.sfxVolume);
      out.settings.muted = !!raw.settings.muted;
    }

    // Nâng cấp dữ liệu hệ thống mới
    if (raw.stageBestRecords && typeof raw.stageBestRecords === 'object') {
      out.stageBestRecords = Object.assign({}, raw.stageBestRecords);
    }
    out.deductionsSolved = this.cleanArray(raw.deductionsSolved, 'string');
    if (raw.bossRecords && typeof raw.bossRecords === 'object') {
      out.bossRecords = Object.assign({}, raw.bossRecords);
    }
    out.tutorialCompleted = !!raw.tutorialCompleted;
    out.tutorialSkipped = !!raw.tutorialSkipped;
    out.trainingDrillsCompleted = this.cleanArray(raw.trainingDrillsCompleted, 'string');
    out.trainingFreeUnlocked = !!raw.trainingFreeUnlocked;
    if (raw.equippedSkins && typeof raw.equippedSkins === 'object') {
      out.equippedSkins = Object.assign({}, raw.equippedSkins);
      if (out.equippedSkins.nghi === 'vovinam') out.equippedSkins.nghi = 'default';
    }
    out.selectedAlly = typeof raw.selectedAlly === 'string' ? raw.selectedAlly : 'auto';
    if (raw.customKeybindings && typeof raw.customKeybindings === 'object') {
      out.customKeybindings = Object.assign({}, raw.customKeybindings);
    }

    const slotCharIds = (typeof window !== 'undefined' && Array.isArray(window.CHAR_SLOTS))
      ? window.CHAR_SLOTS.map((s) => s && s.id).filter(Boolean)
      : [];
    const allowedCharSet = new Set([...VALID_CHARACTER_IDS, ...slotCharIds]);
    out.shopPurchases = this.cleanArray(raw.shopPurchases, 'string');
    out.shopPurchases.forEach((pId) => {
      if (pId && allowedCharSet.has(pId) && !RAID_EXCLUSIVE_CHARACTERS.includes(pId) && !out.unlockedCharacters.includes(pId)) {
        out.unlockedCharacters.push(pId);
      }
    });

    if (out.equippedSkins && typeof out.equippedSkins === 'object') {
      Object.entries(out.equippedSkins).forEach(([cId, skId]) => {
        if (!skId || skId === 'default' || skId === 'vovinam') return;
        const reg = (typeof window !== 'undefined' && window.SkinRegistry) ? window.SkinRegistry : null;
        const sk = (reg && typeof reg.getSkin === 'function') ? reg.getSkin(cId, skId) : null;
        const freeBuiltIn = !!(sk && sk.id === skId && sk.shopSkin === false && !sk.bannerOrder && !sk.raidSkin && !sk.eventOnly);
        const ownedKey = out.shopPurchases.includes(`skin_${cId}_${skId}`) || out.shopPurchases.includes(skId);
        if (!freeBuiltIn && !ownedKey) {
          out.equippedSkins[cId] = 'default';
        }
      });
    }

    if (out.selectedAlly && out.selectedAlly !== 'auto' && out.selectedAlly !== 'none') {
      const allyUnlocked = out.selectedAlly === 'danempho'
        ? !!(out.allyAvailability && out.allyAvailability.danempho) || (out.completedStages && out.completedStages.length > 0) || (out.currentStage >= 2)
        : (out.unlockedCharacters.includes(out.selectedAlly) || !!(out.allyAvailability && out.allyAvailability[out.selectedAlly]));
      if (!allyUnlocked || out.selectedAlly === out.selectedCharacter) {
        out.selectedAlly = 'auto';
      }
    }

    if (typeof raw.gold === 'number' && isFinite(raw.gold)) {
      out.gold = this.clampInt(raw.gold, 0, 1e9, def.gold);
    } else {
      out.gold = def.gold + (out.completedStages.length * 450) + (out.bossesDefeated.length * 150);
    }
    if (typeof raw.diamonds === 'number' && isFinite(raw.diamonds)) {
      out.diamonds = this.clampInt(raw.diamonds, 0, 1e9, def.diamonds);
    } else {
      out.diamonds = def.diamonds + (out.completedStages.length * 20) + (out.bossesDefeated.length * 10);
    }
    out.bannerTickets = this.clampInt(raw.bannerTickets, 0, 99999, 0);
    out.skinBannerRolls = this.clampInt(raw.skinBannerRolls, 0, SKIN_BANNER_PITY - 1, 0);
    out.economySeq = this.clampInt(raw.economySeq, 0, 1e9, 0);
    out.economyUpdatedAt = this.clampInt(raw.economyUpdatedAt, 0, 9e15, 0);
    out.skinBannerHistory = Array.isArray(raw.skinBannerHistory)
      ? raw.skinBannerHistory.filter((item) => item && typeof item === 'object' && typeof item.reward === 'string').slice(0, 50)
      : [];
    out.xmasWheelYear = this.clampInt(raw.xmasWheelYear, 0, 9999, 0);
    out.xmasWheelClaimed = Array.isArray(raw.xmasWheelClaimed)
      ? [...new Set(raw.xmasWheelClaimed.map((n) => this.clampInt(n, 0, 11, -1)).filter((n) => n >= 0 && n <= 11))]
      : [];
    out.xmasNghiGiftClaimedYear = this.clampInt(raw.xmasNghiGiftClaimedYear, 0, 9999, 0);
    if (raw.bounties && typeof raw.bounties === 'object' && !Array.isArray(raw.bounties)) {
      const cleanCycle = (src) => {
        const prog = {};
        if (src && src.progress && typeof src.progress === 'object') {
          Object.entries(src.progress).forEach(([k, v]) => {
            if (typeof k === 'string' && k.length <= 40) prog[k] = this.clampInt(v, 0, 1e7, 0);
          });
        }
        const claimed = this.cleanArray(src && src.claimed, 'string').slice(0, 32);
        return { progress: prog, claimed: [...new Set(claimed)] };
      };
      out.bounties = {
        dailyKey: typeof raw.bounties.dailyKey === 'string' ? raw.bounties.dailyKey.slice(0, 24) : '',
        weeklyKey: typeof raw.bounties.weeklyKey === 'string' ? raw.bounties.weeklyKey.slice(0, 24) : '',
        daily: cleanCycle(raw.bounties.daily),
        weekly: cleanCycle(raw.bounties.weekly)
      };
    }
    if (raw.worldBossClaimed && typeof raw.worldBossClaimed === 'object' && !Array.isArray(raw.worldBossClaimed)) {
      out.worldBossClaimed = {};
      Object.entries(raw.worldBossClaimed).slice(-6).forEach(([wk, arr]) => {
        if (typeof wk === 'string' && wk.length <= 24 && Array.isArray(arr)) {
          out.worldBossClaimed[wk] = [...new Set(arr.map((n) => this.clampInt(n, 10, 100, 0)).filter((n) => n >= 10 && n <= 100 && n % 10 === 0))];
        }
      });
    }
    if (raw.worldBossContribution && typeof raw.worldBossContribution === 'object' && !Array.isArray(raw.worldBossContribution)) {
      out.worldBossContribution = {};
      Object.entries(raw.worldBossContribution).slice(-6).forEach(([wk, entry]) => {
        if (typeof wk === 'string' && wk.length <= 24 && entry && typeof entry === 'object' && !Array.isArray(entry)) {
          const claimedArr = Array.isArray(entry.claimedMilestones)
            ? [...new Set(entry.claimedMilestones.map((n) => this.clampInt(n, 10, 100, 0)).filter((n) => n >= 10 && n <= 100 && n % 10 === 0))]
            : [];
          out.worldBossContribution[wk] = {
            totalDamage: this.clampInt(entry.totalDamage, 0, 1e8, 0),
            bestRunDamage: this.clampInt(entry.bestRunDamage, 0, 120000, 0),
            attempts: this.clampInt(entry.attempts, 0, 500, 0),
            claimedMilestones: claimedArr
          };
        }
      });
    }

    const rawMats = (raw.raidMaterials && typeof raw.raidMaterials === 'object') ? raw.raidMaterials : {};
    out.raidMaterials = Object.assign({}, def.raidMaterials);
    Object.keys(rawMats).forEach((k) => {
      if (k && typeof k === 'string') {
        out.raidMaterials[k] = this.clampInt(rawMats[k], 0, 999999, 0);
      }
    });
    out.raidClears = (raw.raidClears && typeof raw.raidClears === 'object' && !Array.isArray(raw.raidClears))
      ? Object.assign({}, raw.raidClears)
      : {};

    return out;
  }

  cleanArray(v, type) {
    if (!Array.isArray(v)) return [];
    return v.filter((x) => (type === 'number' ? typeof x === 'number' : typeof x === 'string'));
  }

  clampNum(v, a, b, fb) {
    const n = Number(v);
    if (!isFinite(n)) return fb;
    return Math.max(a, Math.min(b, n));
  }

  clampInt(v, a, b, fb) {
    const n = parseInt(v, 10);
    if (!isFinite(n)) return fb;
    return Math.max(a, Math.min(b, n));
  }

  load() {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return;
      if (!raw) {
        this.didCleanReset = true;
        return;
      }
      this.didCleanReset = false;
      const parsed = JSON.parse(raw);
      this.data = this.sanitize(parsed);
    } catch (e) {
      console.warn('[Save] Dữ liệu lưu hỏng, khởi tạo lại:', e && e.message);
      this.data = this.createDefaults();
    }
  }

  _touchEconomy() {
    this.data.economySeq = this.clampInt((Number(this.data.economySeq) || 0) + 1, 0, 1e9, 1);
    this.data.economyUpdatedAt = Date.now();
  }

  persist(skipCloud = false, opts = null) {
    try {
      this.data.version = SAVE_VERSION;
      if (!skipCloud || !this.data.updatedAt) {
        this.data.updatedAt = Date.now();
      }
      if (!skipCloud) {
        this.didCleanReset = false;
      }
      localStorage.setItem(this.key, JSON.stringify(this.data));
      if (!skipCloud && typeof window !== 'undefined' && window.accountManager) {
        if (opts && opts.immediate && typeof window.accountManager.syncNow === 'function') {
          window.accountManager.syncNow();
        } else if (typeof window.accountManager.scheduleCloudSync === 'function') {
          window.accountManager.scheduleCloudSync();
        }
      }
    } catch (e) {
      console.warn('[Save] Không thể ghi localStorage:', e && e.message);
    }
  }

  // Xóa tiến trình nhưng GIỮ cài đặt âm thanh
  resetProgress() {
    const keepSettings = Object.assign({}, this.data.settings);
    const now = Date.now();
    this.data = this.createDefaults();
    this.data.settings = keepSettings;
    this.data.tutorialCompleted = false;
    this.data.tutorialSkipped = false;
    this.data.currentStage = 1;
    this.data.completedStages = [];
    this.persist();
    this.data.resetAt = now;
    this.data.updatedAt = now;
    this.didCleanReset = false;
    this.persist(true);
    if (typeof window !== 'undefined' && window.accountManager && typeof window.accountManager.isLoggedIn === 'function' && window.accountManager.isLoggedIn() && typeof window.accountManager.syncToCloud === 'function') {
      window.accountManager.syncToCloud(true, { force: true });
    }
  }

  // -------------------------------------------------------------------------
  // TRUY VẤN TIẾN TRÌNH
  // -------------------------------------------------------------------------
  _hasContiguousMainChain(targetMainId) {
    const id = Number(targetMainId);
    if (!isFinite(id) || id <= 1) return true;
    const completed = (this.data && Array.isArray(this.data.completedStages)) ? this.data.completedStages : [];
    const mainOrder = window.STORY_META && window.STORY_META.mainOrder;
    let cur = id;
    const visited = new Set();
    while (cur && cur > 1 && !visited.has(cur)) {
      visited.add(cur);
      const entry = mainOrder && mainOrder[cur];
      let prev = entry ? entry.prev : (cur - 1);
      if (!entry && cur === 6) prev = 4;
      if (prev === null || prev === undefined) break;
      if (!completed.includes(prev)) return false;
      cur = prev;
    }
    return true;
  }

  isStageUnlocked(stageId) {
    const s = Number(stageId);
    if (!isFinite(s) || s <= 1) return true;
    const completed = (this.data && Array.isArray(this.data.completedStages)) ? this.data.completedStages : [];
    // Màn phụ (nhiệm vụ phụ) được mở khi hoàn thành màn cha và đủ chuỗi màn chính tới màn cha
    const sideOf = (window.STORY_META && window.STORY_META.sideOf[s]) || (s === 5 ? 4 : null);
    if (sideOf) {
      return completed.includes(sideOf) && this._hasContiguousMainChain(sideOf);
    }
    // Màn chính: chỉ mở khóa khi toàn bộ các màn chính liền trước đều đã hoàn thành (chống mở màn lẻ lẻ)
    return this._hasContiguousMainChain(s);
  }

  completeStage(stageId) {
    const id = Number(stageId);
    if (!isFinite(id) || id < 1) return;
    if (!this.data.completedStages.includes(id)) {
      this.data.completedStages.push(id);
      this.data.stats.stagesCleared++;
    }
    const meta = window.STORY_META && window.STORY_META.stages && window.STORY_META.stages[id];
    const isSide = !!(window.STORY_META && window.STORY_META.sideOf && window.STORY_META.sideOf[id]) || id === 5;
    if (!isSide) {
      let nextMain = id;
      if (meta && meta.next) {
        nextMain = Math.min(LAST_CAMPAIGN_STAGE, meta.next);
      } else if (id === 4) {
        nextMain = 6;
      } else if (id < LAST_CAMPAIGN_STAGE) {
        nextMain = id + 1;
      } else {
        nextMain = LAST_CAMPAIGN_STAGE;
      }
      this.data.currentStage = Math.min(LAST_CAMPAIGN_STAGE, Math.max(this.data.currentStage || 1, nextMain));
    } else {
      this.data.currentStage = this.clampInt(this.data.currentStage, 1, LAST_CAMPAIGN_STAGE, 1);
    }
    this.persist();
  }

  isMissionDone(id) {
    return this.data.missionsDone.includes(id);
  }

  completeMission(id) {
    if (!this.data.missionsDone.includes(id)) {
      this.data.missionsDone.push(id);
      this.persist();
    }
  }

  isCharacterUnlocked(id) {
    return this.data.unlockedCharacters.includes(id);
  }

  unlockCharacter(id, options = null) {
    if (!id) return false;
    if (RAID_EXCLUSIVE_CHARACTERS.includes(id) && !(options && options.raidReward === true)) {
      return false;
    }
    let changed = false;
    if (!this.data.unlockedCharacters.includes(id)) {
      this.data.unlockedCharacters.push(id);
      changed = true;
    }
    // Mở khóa nhân vật đồng thời mở khóa đồng minh tương ứng (nếu thuộc nhóm 7 đồng minh)
    const ALLY_KEYS = ['hoanganh', 'dunghai', 'danempho', 'bichlam', 'dinhan', 'huavudai', 'giangmanh'];
    if (!this.data.allyAvailability) this.data.allyAvailability = {};
    if (ALLY_KEYS.includes(id) && !this.data.allyAvailability[id]) {
      this.data.allyAvailability[id] = true;
      changed = true;
    }
    if (changed) this.persist();
    return changed;
  }

  getRaidMaterial(matId) {
    if (!matId) return 0;
    if (!this.data.raidMaterials || typeof this.data.raidMaterials !== 'object') {
      this.data.raidMaterials = { koi_jade: 0, taichi_hook: 0, jade_covenant: 0, crimson_core: 0 };
    }
    return this.clampInt(this.data.raidMaterials[matId], 0, 999999, 0);
  }

  addRaidMaterial(matId, amount = 0) {
    if (!matId) return 0;
    const add = this.clampInt(amount, 0, 999999, 0);
    if (!this.data.raidMaterials || typeof this.data.raidMaterials !== 'object') {
      this.data.raidMaterials = { koi_jade: 0, taichi_hook: 0, jade_covenant: 0, crimson_core: 0 };
    }
    const next = this.clampInt((this.data.raidMaterials[matId] || 0) + add, 0, 999999, 0);
    this.data.raidMaterials[matId] = next;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return next;
  }

  spendRaidMaterial(matId, amount = 0) {
    const cost = this.clampInt(amount, 0, 999999, 0);
    const cur = this.getRaidMaterial(matId);
    if (cur < cost) return false;
    this.data.raidMaterials[matId] = cur - cost;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return true;
  }

  recordRaidClear(raidId, diffId = 'normal', record = {}) {
    if (!raidId) return;
    if (!this.data.raidClears || typeof this.data.raidClears !== 'object') {
      this.data.raidClears = {};
    }
    const cur = (this.data.raidClears[raidId] && typeof this.data.raidClears[raidId] === 'object')
      ? this.data.raidClears[raidId]
      : { count: 0, bestDiff: diffId, bestTimeSec: 9999, bestRank: 'C', lastClearedAt: 0 };
    cur.count = (cur.count || 0) + 1;
    const diffRank = { normal: 1, elite: 2, nightmare: 3 };
    if ((diffRank[diffId] || 1) >= (diffRank[cur.bestDiff] || 0)) {
      cur.bestDiff = diffId;
    }
    if (Number.isFinite(Number(record.timeSec)) && Number(record.timeSec) < (cur.bestTimeSec || 9999)) {
      cur.bestTimeSec = Math.round(Number(record.timeSec));
    }
    const rankOrder = { S: 4, A: 3, B: 2, C: 1 };
    if (record.rank && (rankOrder[record.rank] || 0) >= (rankOrder[cur.bestRank] || 0)) {
      cur.bestRank = record.rank;
    }
    cur.lastClearedAt = Date.now();
    this.data.raidClears[raidId] = cur;
    this.persist();
  }

  claimRaidCharacterUnlock(charId, matId, cost = 12) {
    if (!charId || !matId) return { ok: false, reason: 'invalid' };
    if (this.isCharacterUnlocked(charId)) {
      return { ok: false, reason: 'already_unlocked' };
    }
    const need = Math.max(1, this.clampInt(cost, 1, 9999, 12));
    const have = this.getRaidMaterial(matId);
    if (have < need) {
      return { ok: false, reason: 'insufficient_material', have, need };
    }
    this.data.raidMaterials[matId] = have - need;
    this.unlockCharacter(charId, { raidReward: true });
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return { ok: true, charId, remaining: this.data.raidMaterials[matId] };
  }

  claimRaidSkinUnlock(charId, skinId, matId, cost = 6) {
    if (!charId || !skinId || !matId) return { ok: false, reason: 'invalid' };
    if (this.isSkinUnlocked(charId, skinId)) {
      return { ok: false, reason: 'already_unlocked' };
    }
    const need = Math.max(1, this.clampInt(cost, 1, 9999, 6));
    const have = this.getRaidMaterial(matId);
    if (have < need) {
      return { ok: false, reason: 'insufficient_material', have, need };
    }
    this.data.raidMaterials[matId] = have - need;
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];
    const purchaseKey = `skin_${charId}_${skinId}`;
    if (!this.data.shopPurchases.includes(purchaseKey)) {
      this.data.shopPurchases.push(purchaseKey);
    }
    this.setSkinEquipped(charId, skinId);
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return { ok: true, charId, skinId, purchaseKey, remaining: this.data.raidMaterials[matId] };
  }

  isAllyUnlocked(id) {
    if (!id || id === 'auto' || id === 'none') return true;
    if (id === 'danempho') {
      return !!(this.data.allyAvailability && this.data.allyAvailability.danempho) ||
             (this.data.completedStages && this.data.completedStages.length > 0) ||
             (this.data.currentStage >= 2);
    }
    const charUnlocked = this.isCharacterUnlocked(id);
    const allyUnlocked = !!(this.data.allyAvailability && this.data.allyAvailability[id]);
    return charUnlocked || allyUnlocked;
  }

  unlockAlly(id) {
    if (!id) return false;
    let changed = false;
    if (!this.data.allyAvailability) this.data.allyAvailability = {};
    if (!this.data.allyAvailability[id]) {
      this.data.allyAvailability[id] = true;
      changed = true;
    }
    // Mở khóa đồng minh đồng thời mở khóa nhân vật (nếu không phải chỉ là trợ thủ như Đàn Em Họ Phó)
    if (id !== 'danempho' && !this.data.unlockedCharacters.includes(id)) {
      this.data.unlockedCharacters.push(id);
      changed = true;
    }
    if (changed) this.persist();
    return changed;
  }

  recordChoice(key, value) {
    this.data.choices[key] = value;
    this.persist();
  }

  getChoice(key) {
    return this.data.choices[key] || null;
  }

  unlockEnding(id) {
    if (!id) return false;
    if (this.data.endings.includes(id)) return false;
    this.data.endings.push(id);
    this.persist();
    return true;
  }

  hasEnding(id) {
    return this.data.endings.includes(id);
  }

  defeatBoss(id) {
    if (!id) return false;
    if (this.data.bossesDefeated.includes(id)) return false;
    this.data.bossesDefeated.push(id);
    this.persist();
    return true;
  }

  unlockAchievement(id) {
    if (!id || this.data.achievements.includes(id)) return false;
    this.data.achievements.push(id);
    this.persist();

    // Tự động kích hoạt hiệu ứng thông báo Cúp Danh Dự và âm thanh khải hoàn
    const meta = window.STORY_META && window.STORY_META.achievements ? window.STORY_META.achievements.find(a => a.id === id) : null;
    if (meta && window.uiManager && typeof window.uiManager.showAchievementToast === 'function') {
      window.uiManager.showAchievementToast(meta.name, meta.desc);
    }
    return true;
  }

  hasAchievement(id) {
    return this.data.achievements.includes(id);
  }

  markDialogueSeen(id) {
    if (!id || this.data.dialogueSeen.includes(id)) return;
    this.data.dialogueSeen.push(id);
    this.persist();
  }

  hasSeenDialogue(id) {
    return this.data.dialogueSeen.includes(id);
  }

  addStats(patch) {
    if (!patch) return;
    if (patch.hits) this.data.stats.totalHits += patch.hits;
    if (patch.perfectDodges) this.data.stats.perfectDodges += patch.perfectDodges;
    if (patch.bestCombo && patch.bestCombo > this.data.stats.bestCombo) {
      this.data.stats.bestCombo = patch.bestCombo;
    }
    this.persist();
  }

  setSetting(k, v) {
    if (!(k in this.data.settings)) return;
    this.data.settings[k] = v;
    this.persist();
  }

  // =========================================================================
  // HELPER METHODS: HỆ THỐNG MỚI (XẾP HẠNG, SUY LUẬN, TÁI ĐẤU, TUTORIAL, LUYỆN VÕ)
  // =========================================================================
  recordStageBest(stageId, record) {
    if (!stageId || !record) return false;
    const sId = String(stageId);
    const prev = this.data.stageBestRecords[sId];
    const rankOrder = { S: 5, A: 4, B: 3, C: 2, D: 1 };
    const prevRankVal = prev ? (rankOrder[prev.rank] || 0) : 0;
    const newRankVal = rankOrder[record.rank] || 0;

    if (!prev || newRankVal > prevRankVal || ((record.score || 0) > (prev.score || 0) && newRankVal >= prevRankVal)) {
      this.data.stageBestRecords[sId] = Object.assign({}, record, { date: Date.now() });
      this.persist();
      return true;
    }
    return false;
  }

  getStageBest(stageId) {
    return this.data.stageBestRecords[String(stageId)] || null;
  }

  solveDeduction(id, trustEffects = null, flag = null) {
    if (!id || this.data.deductionsSolved.includes(id)) return false;
    this.data.deductionsSolved.push(id);
    if (trustEffects && typeof trustEffects === 'object') {
      for (const [charKey, delta] of Object.entries(trustEffects)) {
        this.adjustTrust(charKey, delta);
      }
    }
    if (flag) {
      this.setStoryFlag(flag, true);
    }
    this.persist();
    return true;
  }

  isDeductionSolved(id) {
    return this.data.deductionsSolved.includes(id);
  }

  adjustTrust(charKey, delta) {
    if (!charKey || !this.data.characterTrust) return;
    if (this.data.characterTrust[charKey] === undefined) {
      this.data.characterTrust[charKey] = 50;
    }
    this.data.characterTrust[charKey] = Math.max(0, Math.min(100, this.data.characterTrust[charKey] + delta));
    this.persist();
  }

  setStoryFlag(flag, value = true) {
    if (!flag) return;
    if (!this.data.storyFlags) this.data.storyFlags = {};
    this.data.storyFlags[flag] = value;
    this.persist();
  }

  recordBossBest(bossId, modifier, record) {
    if (!bossId || !modifier || !record) return false;
    if (!this.data.bossRecords[bossId]) this.data.bossRecords[bossId] = {};
    const prev = this.data.bossRecords[bossId][modifier];
    if (!prev || (record.score || 0) > (prev.score || 0)) {
      this.data.bossRecords[bossId][modifier] = Object.assign({}, record, { date: Date.now() });
      this.persist();
      return true;
    }
    return false;
  }

  getBossBest(bossId, modifier) {
    return (this.data.bossRecords[bossId] && this.data.bossRecords[bossId][modifier]) || null;
  }

  completeTutorial() {
    this.data.tutorialCompleted = true;
    this.persist();
  }

  skipTutorial() {
    this.data.tutorialSkipped = true;
    this.persist();
  }

  isTutorialNeeded() {
    if (!this.data) return false;
    if (this.data.tutorialCompleted || this.data.tutorialSkipped) return false;
    if (this.data.completedStages && this.data.completedStages.length > 0) return false;
    return true;
  }

  recordTrainingDrill(drillId) {
    if (!drillId) return;
    if (!this.data.trainingDrillsCompleted.includes(drillId)) {
      this.data.trainingDrillsCompleted.push(drillId);
      this.persist();
    }
  }

  unlockTrainingFree() {
    this.data.trainingFreeUnlocked = true;
    this.persist();
  }

  getEquippedSkin(charId) {
    if (!charId) return 'default';
    if (!this.data || !this.data.equippedSkins) return 'default';
    const eq = this.data.equippedSkins[charId] || 'default';
    if (charId === 'nghi' && eq === 'vovinam') return 'default';
    return eq;
  }

  isSkinEquipped(charId, skinName) {
    return this.getEquippedSkin(charId) === skinName;
  }

  isSkinUnlocked(charId, skinName) {
    if (!skinName || skinName === 'default' || skinName === 'vovinam') return true;
    const reg = (typeof window !== 'undefined' && window.SkinRegistry) ? window.SkinRegistry : null;
    if (reg && typeof reg.getSkin === 'function') {
      const sk = reg.getSkin(charId, skinName);
      if (sk && sk.id === skinName && sk.shopSkin === false && !sk.bannerOrder && !sk.raidSkin && !sk.eventOnly) return true;
    }
    const purchases = (this.data && Array.isArray(this.data.shopPurchases)) ? this.data.shopPurchases : [];
    const purchaseKey = `skin_${charId}_${skinName}`;
    return purchases.includes(purchaseKey) || purchases.includes(skinName);
  }

  setSkinEquipped(charId, skinName) {
    if (!this.data.equippedSkins) this.data.equippedSkins = {};
    const rawResolved = skinName || 'default';
    const resolved = (charId === 'nghi' && rawResolved === 'vovinam') ? 'default' : rawResolved;
    if (!this.isSkinUnlocked(charId, resolved)) return false;
    this.data.equippedSkins[charId] = resolved;
    this.persist();
    return true;
  }

  _getBannerRewardRarity(reward) {
    if (!reward) return 'COMMON';
    if (reward.isSkin || (reward.diamonds || 0) >= 100) return 'MYTHIC';
    if ((reward.diamonds || 0) >= 45 || (reward.gold || 0) >= 1000) return 'EPIC';
    if ((reward.diamonds || 0) >= 20 || (reward.gold || 0) >= 500) return 'RARE';
    return 'COMMON';
  }

  _recordBannerHistory(entry) {
    if (!Array.isArray(this.data.skinBannerHistory)) this.data.skinBannerHistory = [];
    this.data.skinBannerHistory.unshift(entry);
    if (this.data.skinBannerHistory.length > 50) {
      this.data.skinBannerHistory.length = 50;
    }
  }

  _executeSingleBannerRoll(remaining, forceEpic = false) {
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];
    const count = this.clampInt(this.data.skinBannerRolls, 0, SKIN_BANNER_PITY - 1, 0) + 1;
    let result;
    if (count === SKIN_BANNER_PITY) {
      const skin = remaining[Math.floor(Math.random() * remaining.length)];
      this.data.shopPurchases.push(skin.shopKey);
      this.data.skinBannerRolls = 0;
      result = { ok: true, skin, pityNum: count, rarity: 'MYTHIC', goldDelta: 0, diamondDelta: 0 };
      this._recordBannerHistory({
        time: Date.now(),
        pityNum: count,
        reward: skin.bannerName || skin.name,
        isSkin: true,
        earlyDrop: false,
        rarity: 'MYTHIC',
        skinId: skin.id
      });
    } else {
      let roll = Math.random() * 100;
      let reward = SKIN_BANNER_REWARDS.find(entry => (roll -= entry.chance) < 0) || SKIN_BANNER_REWARDS[1];
      if (forceEpic && !reward.isSkin && this._getBannerRewardRarity(reward) !== 'EPIC' && this._getBannerRewardRarity(reward) !== 'MYTHIC') {
        const epicPool = SKIN_BANNER_REWARDS.filter(e => !e.isSkin && (e.diamonds >= 45 || e.gold >= 1000));
        reward = epicPool[Math.floor(Math.random() * epicPool.length)] || SKIN_BANNER_REWARDS[SKIN_BANNER_REWARDS.length - 1];
      }
      if (reward.isSkin) {
        const skin = remaining[Math.floor(Math.random() * remaining.length)];
        this.data.shopPurchases.push(skin.shopKey);
        this.data.skinBannerRolls = 0;
        result = { ok: true, skin, earlyDrop: true, pityNum: count, rarity: 'MYTHIC', goldDelta: 0, diamondDelta: 0 };
        this._recordBannerHistory({
          time: Date.now(),
          pityNum: count,
          reward: skin.bannerName || skin.name,
          isSkin: true,
          earlyDrop: true,
          rarity: 'MYTHIC',
          skinId: skin.id
        });
      } else {
        const goldDelta = reward.gold || 0;
        const diamondDelta = reward.diamonds || 0;
        const rarity = this._getBannerRewardRarity(reward);
        this.data.gold = this.clampInt(this.getGold() + goldDelta, 0, 1e9, 0);
        this.data.diamonds = this.clampInt(this.getDiamonds() + diamondDelta, 0, 1e9, 0);
        this.data.skinBannerRolls = count;
        result = { ok: true, reward: reward.label, pityNum: count, rarity, goldDelta, diamondDelta };
        this._recordBannerHistory({
          time: Date.now(),
          pityNum: count,
          reward: reward.label,
          isSkin: false,
          earlyDrop: false,
          rarity
        });
      }
    }
    return result;
  }

  rollSkinBanner(opts = {}) {
    const pool = window.SkinRegistry?.getBannerSkins?.() || [];
    const remaining = pool.filter(skin => !this.isSkinUnlocked(skin.charId, skin.id));
    if (!remaining.length) return { ok: false, reason: 'complete' };
    const useTicket = opts && opts.useTicket !== false && this.getBannerTickets() >= 1;
    let usedTickets = 0;
    if (useTicket) {
      if (!this.spendBannerTickets(1)) return { ok: false, reason: 'insufficient_tickets' };
      usedTickets = 1;
    } else {
      const diamonds = this.getDiamonds();
      if (diamonds < SKIN_BANNER_COST) return { ok: false, reason: 'insufficient_diamonds' };
      this.data.diamonds = diamonds - SKIN_BANNER_COST;
    }
    const result = this._executeSingleBannerRoll(remaining, false);
    if (result && typeof result === 'object') result.usedTickets = usedTickets;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return result;
  }

  rollSkinBannerMulti(count = 10, opts = {}) {
    const n = this.clampInt(count, 2, 10, 10);
    const pool = window.SkinRegistry?.getBannerSkins?.() || [];
    const initialRemaining = pool.filter(skin => !this.isSkinUnlocked(skin.charId, skin.id));
    if (!initialRemaining.length) return { ok: false, reason: 'complete' };
    const useTickets = opts && opts.useTicket !== false && this.getBannerTickets() >= n;
    let usedTickets = 0;
    if (useTickets) {
      this.data.bannerTickets = this.getBannerTickets() - n;
      usedTickets = n;
    } else {
      const totalCost = SKIN_BANNER_COST * n;
      const diamonds = this.getDiamonds();
      if (diamonds < totalCost) return { ok: false, reason: 'insufficient_diamonds', required: totalCost };
      this.data.diamonds = diamonds - totalCost;
    }

    const results = [];
    let totalGold = 0;
    let totalDiamonds = 0;
    const skinsWon = [];
    let refundedDiamonds = 0;
    let refundedTickets = 0;

    for (let i = 0; i < n; i++) {
      const rem = pool.filter(skin => !this.isSkinUnlocked(skin.charId, skin.id));
      if (!rem.length) {
        if (useTickets) {
          refundedTickets = n - i;
          this.data.bannerTickets = this.clampInt(this.getBannerTickets() + refundedTickets, 0, 99999, 0);
        } else {
          refundedDiamonds = (n - i) * SKIN_BANNER_COST;
          this.data.diamonds = this.clampInt(this.getDiamonds() + refundedDiamonds, 0, 1e9, 0);
        }
        break;
      }
      const isLastSlot = (i === n - 1);
      const hasHighRarity = results.some(r => r.skin || r.rarity === 'EPIC' || r.rarity === 'MYTHIC');
      const res = this._executeSingleBannerRoll(rem, isLastSlot && !hasHighRarity);
      results.push(res);
      if (res.skin) skinsWon.push(res.skin);
      totalGold += (res.goldDelta || 0);
      totalDiamonds += (res.diamondDelta || 0);
    }

    this._touchEconomy();
    this.persist(false, { immediate: true });
    return {
      ok: true,
      isMulti: true,
      count: results.length,
      results,
      totalGold,
      totalDiamonds,
      skinsWon,
      usedTickets,
      refundedTickets,
      refundedDiamonds,
      skin: skinsWon[0] || null
    };
  }

  isChristmasEventActive(now) {
    const d = now !== undefined ? (now instanceof Date ? now : new Date(now)) : (this.getTrustedNow() || new Date());
    if (Number.isNaN(d.getTime())) return false;
    if (now === undefined && this._serverTimeVerified) {
      const vn = new Date(d.getTime() + 7 * 3600 * 1000);
      return vn.getUTCMonth() === 11;
    }
    return d.getMonth() === 11;
  }

  isChristmasGiftDays(now) {
    if (now === undefined) {
      const trusted = this.getTrustedNow();
      if (!trusted) return false;
      const vn = new Date(trusted.getTime() + 7 * 3600 * 1000);
      return vn.getUTCMonth() === 11 && (vn.getUTCDate() === 24 || vn.getUTCDate() === 25);
    }
    const d = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(d.getTime())) return false;
    return d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25);
  }

  getChristmasWheelState(now) {
    const trusted = now !== undefined ? (now instanceof Date ? now : new Date(now)) : (this.getTrustedNow() || new Date());
    const vn = (now === undefined && this._serverTimeVerified)
      ? new Date(trusted.getTime() + 7 * 3600 * 1000)
      : trusted;
    const year = (now === undefined && this._serverTimeVerified) ? vn.getUTCFullYear() : trusted.getFullYear();
    const active = this.isChristmasEventActive(now);
    const giftDaysActive = this.isChristmasGiftDays(now);
    const storedYear = Number(this.data?.xmasWheelYear || 0);
    const rawClaimed = (storedYear === year && Array.isArray(this.data?.xmasWheelClaimed))
      ? this.data.xmasWheelClaimed
      : [];
    const claimedSlots = [...new Set(rawClaimed.filter((n) => Number.isInteger(n) && n >= 0 && n < XMAS_WHEEL_SLOTS.length))];
    if (!claimedSlots.includes(3) && this.isSkinUnlocked('vinhtam', 'noel_santa')) {
      claimedSlots.push(3);
    }
    const remainingSlots = XMAS_WHEEL_SLOTS.filter((s) => !claimedSlots.includes(s.id));
    const stepIdx = Math.min(claimedSlots.length, XMAS_WHEEL_COSTS.length - 1);
    const nextCost = remainingSlots.length > 0 ? XMAS_WHEEL_COSTS[stepIdx] : 0;
    const nghiGiftClaimed = Number(this.data?.xmasNghiGiftClaimedYear || 0) === year || this.isSkinUnlocked('nghi', 'noel_winter');
    return {
      active,
      giftDaysActive,
      year,
      endDateStr: `31/12/${year} 23:59:59`,
      claimedSlots,
      remainingSlots,
      remainingCount: remainingSlots.length,
      totalCount: XMAS_WHEEL_SLOTS.length,
      nextCost,
      allDone: remainingSlots.length === 0,
      nghiGiftClaimed
    };
  }

  rollChristmasWheel(now = new Date()) {
    const d = now instanceof Date ? now : new Date(now);
    const state = this.getChristmasWheelState(d);
    if (!state.active) return { ok: false, reason: 'event_ended' };
    if (state.allDone) return { ok: false, reason: 'complete' };
    const cost = state.nextCost;
    if (this.getDiamonds() < cost) {
      return { ok: false, reason: 'insufficient_diamonds', required: cost };
    }

    this.data.diamonds = this.getDiamonds() - cost;
    if (!Array.isArray(this.data.xmasWheelClaimed) || Number(this.data.xmasWheelYear || 0) !== state.year) {
      this.data.xmasWheelClaimed = [...state.claimedSlots];
    }
    this.data.xmasWheelYear = state.year;

    const pool = state.remainingSlots;
    const claimedCount = state.claimedSlots.length;
    const weights = pool.map((slot) => {
      if (slot.grand) {
        if (pool.length === 1) return 100;
        if (claimedCount < 4) return 1.5;
        if (claimedCount < 8) return 5;
        return 14;
      }
      if (slot.rarity === 'MYTHIC') return 6;
      if (slot.rarity === 'EPIC') return 12;
      if (slot.rarity === 'RARE') return 18;
      return 26;
    });
    const totalW = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * totalW;
    let picked = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        picked = pool[i];
        break;
      }
    }

    if (!this.data.xmasWheelClaimed.includes(picked.id)) {
      this.data.xmasWheelClaimed.push(picked.id);
    }
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];

    let unlockedSkin = null;
    if (picked.skin) {
      if (!this.data.shopPurchases.includes(picked.skin.shopKey)) {
        this.data.shopPurchases.push(picked.skin.shopKey);
      }
      this.setSkinEquipped(picked.skin.charId, picked.skin.skinId);
      unlockedSkin = window.SkinRegistry?.getSkin?.(picked.skin.charId, picked.skin.skinId) || picked.skin;
    }
    if (picked.gold) {
      this.data.gold = this.clampInt(this.getGold() + picked.gold, 0, 1e9, 0);
    }
    if (picked.diamonds) {
      this.data.diamonds = this.clampInt(this.getDiamonds() + picked.diamonds, 0, 1e9, 0);
    }
    if (picked.bannerTickets) {
      this.data.bannerTickets = this.clampInt(this.getBannerTickets() + picked.bannerTickets, 0, 99999, 0);
    }

    this._touchEconomy();
    this.persist(false, { immediate: true });
    return {
      ok: true,
      slot: picked,
      cost,
      skin: unlockedSkin,
      goldDelta: picked.gold || 0,
      diamondDelta: picked.diamonds || 0,
      ticketDelta: picked.bannerTickets || 0,
      remainingCount: XMAS_WHEEL_SLOTS.length - this.data.xmasWheelClaimed.length
    };
  }

  claimChristmasNghiGift(now) {
    if (now === undefined && !this._serverTimeVerified) {
      return {
        ok: false,
        reason: 'time_unverified',
        message: 'Không xác thực được ngày giờ máy chủ — chỉ mở nhận đúng ngày 24 & 25/12!'
      };
    }
    const d = now !== undefined ? (now instanceof Date ? now : new Date(now)) : this.getTrustedNow();
    if (!this.isChristmasEventActive(now)) return { ok: false, reason: 'event_ended' };
    if (!this.isChristmasGiftDays(now)) return { ok: false, reason: 'not_gift_day' };
    const year = (now === undefined && this._serverTimeVerified)
      ? new Date(d.getTime() + 7 * 3600 * 1000).getUTCFullYear()
      : d.getFullYear();
    if (Number(this.data?.xmasNghiGiftClaimedYear || 0) === year && this.isSkinUnlocked('nghi', 'noel_winter')) {
      return { ok: false, reason: 'already_claimed' };
    }
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];
    if (!this.data.shopPurchases.includes('skin_nghi_noel_winter')) {
      this.data.shopPurchases.push('skin_nghi_noel_winter');
    }
    this.data.xmasNghiGiftClaimedYear = year;
    this.setSkinEquipped('nghi', 'noel_winter');
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return { ok: true, shopKey: 'skin_nghi_noel_winter', charId: 'nghi', skinId: 'noel_winter' };
  }

  recordWorldBossContribution(weekKey, contrib) {
    if (!weekKey || !contrib || typeof contrib !== 'object' || !this.data) return;
    if (!this.data.worldBossContribution || typeof this.data.worldBossContribution !== 'object') {
      this.data.worldBossContribution = {};
    }
    const prev = this.data.worldBossContribution[weekKey] || {
      totalDamage: 0,
      bestRunDamage: 0,
      attempts: 0,
      claimedMilestones: []
    };
    const nextClaimed = Array.isArray(contrib.claimedMilestones) ? contrib.claimedMilestones : [];
    const mergedClaimed = [...new Set([...(prev.claimedMilestones || []), ...nextClaimed])]
      .map((n) => this.clampInt(n, 10, 100, 0))
      .filter((n) => n >= 10 && n <= 100 && n % 10 === 0);
    this.data.worldBossContribution[weekKey] = {
      totalDamage: Math.max(prev.totalDamage || 0, this.clampInt(contrib.totalDamage, 0, 1e8, 0)),
      bestRunDamage: Math.max(prev.bestRunDamage || 0, this.clampInt(contrib.bestRunDamage, 0, 120000, 0)),
      attempts: Math.max(prev.attempts || 0, this.clampInt(contrib.attempts, 0, 500, 0)),
      claimedMilestones: mergedClaimed
    };
    this.persist(false, { immediate: true });
  }

  buyShopSkin(skinPurchaseId, charId, skinId, currency, price) {
    if (!skinPurchaseId || !charId || !skinId) return { ok: false, reason: 'invalid_id' };
    const skinDef = (typeof window !== 'undefined' && window.SkinRegistry && typeof window.SkinRegistry.getSkin === 'function')
      ? window.SkinRegistry.getSkin(charId, skinId)
      : null;
    if (skinDef && skinDef.bannerOrder) {
      return { ok: false, reason: 'banner_only' };
    }
    if (this.isSkinUnlocked(charId, skinId)) {
      return { ok: false, reason: 'already_unlocked' };
    }
    const cost = Math.max(0, Math.round(Number(price) || 0));
    const isDiamond = currency === 'diamond' || currency === 'diamonds';
    if (isDiamond) {
      if (this.getDiamonds() < cost) {
        return { ok: false, reason: 'insufficient_diamonds' };
      }
      this.data.diamonds = this.getDiamonds() - cost;
    } else {
      if (this.getGold() < cost) {
        return { ok: false, reason: 'insufficient_gold' };
      }
      this.data.gold = this.getGold() - cost;
    }
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];
    if (!this.data.shopPurchases.includes(skinPurchaseId)) {
      this.data.shopPurchases.push(skinPurchaseId);
    }
    if (!this.data.equippedSkins || typeof this.data.equippedSkins !== 'object') {
      this.data.equippedSkins = {};
    }
    const resolvedSkin = (charId === 'nghi' && skinId === 'vovinam') ? 'default' : skinId;
    this.data.equippedSkins[charId] = resolvedSkin;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return { ok: true, skinPurchaseId, charId, skinId, currency: isDiamond ? 'diamond' : 'gold', price: cost };
  }

  setSelectedAlly(allyId) {
    this.data.selectedAlly = allyId || 'auto';
    this.persist();
  }

  // =========================================================================
  // HỆ THỐNG TIỀN TỆ (VÀNG 🪙 & KIM CƯƠNG 💎) & CỬA HÀNG GIA TỘC
  // =========================================================================
  getGold() {
    return typeof this.data.gold === 'number' && isFinite(this.data.gold) ? this.data.gold : 0;
  }

  getDiamonds() {
    return typeof this.data.diamonds === 'number' && isFinite(this.data.diamonds) ? this.data.diamonds : 0;
  }

  getBannerTickets() {
    return typeof this.data.bannerTickets === 'number' && isFinite(this.data.bannerTickets) ? this.data.bannerTickets : 0;
  }

  addBannerTickets(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (n <= 0) return this.getBannerTickets();
    this.data.bannerTickets = this.clampInt(this.getBannerTickets() + n, 0, 99999, 0);
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return this.data.bannerTickets;
  }

  spendBannerTickets(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (this.getBannerTickets() < n) return false;
    this.data.bannerTickets = this.getBannerTickets() - n;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return true;
  }

  addGold(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (n <= 0) return this.getGold();
    this.data.gold = this.clampInt(this.getGold() + n, 0, 1e9, 0);
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return this.data.gold;
  }

  addDiamonds(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (n <= 0) return this.getDiamonds();
    this.data.diamonds = this.clampInt(this.getDiamonds() + n, 0, 1e9, 0);
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return this.data.diamonds;
  }

  spendGold(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (this.getGold() < n) return false;
    this.data.gold = this.getGold() - n;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return true;
  }

  spendDiamonds(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (this.getDiamonds() < n) return false;
    this.data.diamonds = this.getDiamonds() - n;
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return true;
  }

  unlockRaidCharacter(id) {
    if (!id) return false;
    return this.unlockCharacter(id, { raidReward: true });
  }

  buyShopCharacter(charId, currency, price) {
    if (!charId) return { ok: false, reason: 'invalid_id' };
    if (RAID_EXCLUSIVE_CHARACTERS.includes(charId)) {
      return { ok: false, reason: 'raid_exclusive' };
    }
    if (this.isCharacterUnlocked(charId)) {
      return { ok: false, reason: 'already_unlocked' };
    }
    const cost = Math.max(0, Math.round(Number(price) || 0));
    const isDiamond = currency === 'diamond' || currency === 'diamonds';
    if (isDiamond) {
      if (!this.spendDiamonds(cost)) {
        return { ok: false, reason: 'insufficient_diamonds' };
      }
    } else {
      if (!this.spendGold(cost)) {
        return { ok: false, reason: 'insufficient_gold' };
      }
    }
    if (!Array.isArray(this.data.shopPurchases)) this.data.shopPurchases = [];
    if (!this.data.shopPurchases.includes(charId)) {
      this.data.shopPurchases.push(charId);
    }
    this.unlockCharacter(charId);
    this._touchEconomy();
    this.persist(false, { immediate: true });
    return { ok: true, charId, currency: isDiamond ? 'diamond' : 'gold', price: cost };
  }
}

SaveManager.SAVE_VERSION = SAVE_VERSION;
SaveManager.SKIN_BANNER_COST = SKIN_BANNER_COST;
SaveManager.SKIN_BANNER_PITY = SKIN_BANNER_PITY;
SaveManager.SKIN_BANNER_EARLY_SKIN_CHANCE = SKIN_BANNER_EARLY_SKIN_CHANCE;
SaveManager.SKIN_BANNER_REWARDS = SKIN_BANNER_REWARDS;
SaveManager.XMAS_WHEEL_SLOTS = XMAS_WHEEL_SLOTS;
SaveManager.XMAS_WHEEL_COSTS = XMAS_WHEEL_COSTS;

const saveManager = new SaveManager();
window.saveManager = saveManager;
window.SaveManager = SaveManager;

