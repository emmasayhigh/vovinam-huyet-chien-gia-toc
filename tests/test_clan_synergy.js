/**
 * Regression tests for Canonical Clan Classification (Gia Tộc) &
 * "Duyên Gia Tộc" Team Synergy System (PvE buffs + PvP isolation + UI wiring)
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('=== TEST SUITE: Gia Tộc & Duyên Gia Tộc (Team Synergy) ===');

// Bootstrap Node browser mocks
global.window = global;
if (typeof global.localStorage === 'undefined') {
  const store = {};
  global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
}
if (typeof global.document === 'undefined') {
  global.document = {
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => ({ classList: { add: () => {}, remove: () => {}, toggle: () => {} }, style: {}, appendChild: () => {}, addEventListener: () => {} }),
    addEventListener: () => {}
  };
}
if (typeof global.performance === 'undefined') {
  global.performance = { now: () => 0 };
}

require(path.resolve(__dirname, '../js/entities/characters/bootstrap.js'));
require(path.resolve(__dirname, '../js/entities/roster.js'));
require(path.resolve(__dirname, '../js/data/training.js'));

const ClanSystem = global.ClanSystem;
assert.ok(ClanSystem, 'ClanSystem phải được nạp toàn cục');
assert.strictEqual(Object.keys(ClanSystem.CLANS).length, 6, 'Phải có đúng 6 Gia Tộc chính thức');

// 1. Kiểm tra phân loại Gia Tộc cho đủ 11 võ sĩ chơi được + Đàn Em Họ Phó
const expectedClans = {
  nghi: 'vovinam',
  vananh: 'pho',
  tiendang: 'pho',
  hoanganh: 'pho',
  dunghai: 'pho',
  danempho: 'pho',
  giangmanh: 'ngo',
  dinhan: 'trieu',
  vinhtam: 'trieu',
  bichlam: 'dinh',
  huavudai: 'hua',
  thienkhanh: 'hua'
};

Object.entries(expectedClans).forEach(([charId, expectedClanId]) => {
  const info = ClanSystem.getCharacterClan(charId);
  assert.strictEqual(info.clanId, expectedClanId, `${charId} phải thuộc gia tộc ${expectedClanId}, nhận được ${info.clanId}`);
  const rosterEntry = global.CHARACTERS[charId];
  assert.ok(rosterEntry, `CHARACTERS[${charId}] phải tồn tại`);
  assert.strictEqual(rosterEntry.clanId, expectedClanId, `CHARACTERS[${charId}].clanId phải khớp ${expectedClanId}`);
});

const trainingMap = {};
global.TRAINING_CHARACTERS.forEach((c) => { trainingMap[c.id] = c; });
Object.entries(expectedClans).forEach(([charId, expectedClanId]) => {
  if (charId === 'danempho') return; // danempho chỉ là ally chi viện
  assert.ok(trainingMap[charId], `TRAINING_CHARACTERS phải có ${charId}`);
  assert.strictEqual(trainingMap[charId].clanId, expectedClanId, `TRAINING_CHARACTERS[${charId}].clanId phải khớp ${expectedClanId}`);
});

// Bộ lọc Họ Phó phải khớp tất cả thành viên Họ Phó
['vananh', 'tiendang', 'hoanganh', 'dunghai', 'danempho'].forEach((id) => {
  assert.strictEqual(ClanSystem.matchesClanFilter(id, 'pho'), true, `${id} phải khớp bộ lọc pho`);
  assert.strictEqual(ClanSystem.matchesClanFilter(id, 'phogia'), true, `${id} phải khớp bộ lọc tương thích phogia`);
});
assert.strictEqual(ClanSystem.matchesClanFilter('dinhan', 'pho'), false, 'dinhan không nằm trong bộ lọc Họ Phó');
console.log('✓ Test 1 passed: 11/11 võ sĩ + Đàn Em Họ Phó được phân rõ 6 Gia Tộc & bộ lọc chính xác');

// 2. Kiểm tra Duyên Gia Tộc phủ đầy đủ cả 11 võ sĩ chơi được
const playableIds = ['nghi', 'bichlam', 'huavudai', 'dinhan', 'hoanganh', 'dunghai', 'giangmanh', 'vananh', 'tiendang', 'thienkhanh', 'vinhtam'];
playableIds.forEach((heroId) => {
  const recs = ClanSystem.getRecommendedAllies(heroId, 10);
  assert.ok(recs.length >= 2, `Võ sĩ ${heroId} phải có ít nhất 2 đồng minh hợp Duyên Gia Tộc (hiện có ${recs.length})`);
});

const synMacao = ClanSystem.resolveSynergy('vananh', 'bichlam');
assert.strictEqual(synMacao.active, true);
assert.strictEqual(synMacao.name, 'BẠN SINH TỬ MA CAO');
assert.strictEqual(synMacao.stats.energyGainMul, 1.15);
assert.strictEqual(synMacao.stats.counterMulBonus, 1.12);
assert.strictEqual(synMacao.stats.guardDodgeEnergyBonus, 3);

const synPoise = ClanSystem.resolveSynergy('dinhan', 'hoanganh');
assert.strictEqual(synPoise.active, true);
assert.strictEqual(synPoise.name, 'HUYẾT THƯ SƠN HÀ');
assert.strictEqual(synPoise.stats.poiseDmgMul, 1.22);
assert.strictEqual(synPoise.stats.dmgReductionAdd, 0.08);

const synIntel = ClanSystem.resolveSynergy('tiendang', 'giangmanh');
assert.strictEqual(synIntel.active, true);
assert.strictEqual(synIntel.name, 'BÓNG ĐÊM TÂY HỒ');
assert.strictEqual(synIntel.stats.cooldownMul, 0.85);

const synSameClan = ClanSystem.resolveSynergy('vananh', 'hoanganh');
assert.strictEqual(synSameClan.active, true);
assert.strictEqual(synSameClan.tier, 'same_clan');
assert.strictEqual(synSameClan.name, 'HUYẾT MẠCH HỌ PHÓ');
assert.strictEqual(synSameClan.stats.dmgMulAdd, 0.08);
assert.strictEqual(synSameClan.stats.poiseDmgMul, 1.10);

const synSolo = ClanSystem.resolveSynergy('nghi', 'none');
assert.strictEqual(synSolo.active, false);
assert.strictEqual(synSolo.tier, 'solo');
console.log('✓ Test 2 passed: Duyên Gia Tộc bao phủ 11/11 võ sĩ, cặp Lore & Cộng Hưởng Đồng Tộc hoạt động đúng');

// 3. Kiểm tra áp dụng thực chiến Player + Combat + Enemy Poise + PvP Isolation
require(path.resolve(__dirname, '../js/combat/combat.js'));
require(path.resolve(__dirname, '../js/entities/player/playerBase.js'));
require(path.resolve(__dirname, '../js/entities/player/playerDamage.js'));
require(path.resolve(__dirname, '../js/entities/enemy/baseEnemy.js'));

const p = new global.PlayerDamage();
p.setCharacter('vananh');
p.applyClanSynergy('bichlam', { isPvp: false });
// Gọi lặp nhiều lần không được phép nhân chồng chỉ số
p.applyClanSynergy('bichlam', { isPvp: false });
assert.strictEqual(p.synergyEnergyRate, 1.15);
assert.strictEqual(p.synergyCounterMul, 1.12);
assert.strictEqual(p.synergyGuardDodgeEnergy, 3);

// Nạp Nộ PvE có nhân 1.15x
p.energy = 0;
p.addEnergy(20);
assert.strictEqual(p.energy, 23, 'PvE phải hồi 20 * 1.15 = 23 Nộ với Duyên Bạn Sinh Tử Ma Cao');

// PvP 1v1 phải hoàn toàn tắt Duyên Gia Tộc
global.onlineManager = { isActive: true, mode: 'pvp' };
p.applyClanSynergy('bichlam');
assert.strictEqual(p.synergyEnergyRate, 1.0, 'PvP 1v1 không được hưởng bonus hồi Nộ');
assert.strictEqual(p.synergyDmgMul, 1.0, 'PvP 1v1 không được hưởng bonus sát thương');
assert.strictEqual(p._clanSynergy, null, 'PvP 1v1 phải xóa _clanSynergy');
p.energy = 0;
p.addEnergy(20);
assert.strictEqual(p.energy, 20, 'PvP 1v1 chỉ hồi đúng 20 Nộ');
global.onlineManager = { isActive: false, mode: 'coop' };

// Kiểm tra giảm sát thương, sát thương đòn đánh, hồi chiêu & phá Poise Boss
p.setCharacter('dinhan');
p.applyClanSynergy('hoanganh', { isPvp: false });
assert.strictEqual(p.synergyPoiseMul, 1.22);
assert.strictEqual(p.synergyDmgReduction, 0.08);

const combat = global.combatSystem;
const boss = new global.BaseEnemy(500, 580, 'boss_vinhtam');
boss.isBoss = true;
boss.maxPoise = 120;
boss.poise = 120;
boss.hp = 2000;
boss.maxHp = 2000;
boss.state = 'idle';
boss.invincibleTimer = 0;
p.x = 450;
p.y = 580;
p.facing = 1;
p.dmgMul = 1.0;
combat.resolveHit(p, boss, { damage: 40, weight: 'heavy', knockback: 10 });
// weight 'heavy' cơ bản phá 30 poise -> * 1.22 = 37 poise -> còn 83
assert.strictEqual(boss.poise, 83, `Boss Poise phải giảm thêm 22% (120 - 37 = 83), nhận được ${boss.poise}`);

// Kiểm tra giảm sát thương nhận vào từ synergyDmgReduction (0.08)
const p2 = new global.PlayerDamage();
p2.setCharacter('nghi');
p2.applyClanSynergy('bichlam', { isPvp: false });
assert.strictEqual(p2.synergySpeedMul, 1.08);
p2.setCharacter('dinhan');
p2.applyClanSynergy('hoanganh', { isPvp: false });
p2.hp = 1000;
p2.maxHp = 1000;
p2.damageReduction = 0;
p2.superArmor = false;
p2.invincibleTimer = 0;
p2.takeDamage(100, 0, false);
assert.strictEqual(p2.hp, 908, `Đình An + Hoàng Anh phải giảm 8% ST nhận vào (100 -> 92, còn 908 HP), nhận ${p2.hp}`);

// Kiểm tra giảm hồi chiêu (Tiến Đăng + Giang Mạnh: -15% hồi chiêu)
p.setCharacter('tiendang');
p.applyClanSynergy('giangmanh', { isPvp: false });
assert.strictEqual(p.synergyCooldownMul, 0.85);
p.startCounter('hand', 0.32, 2.5);
assert.strictEqual(p.counterHandCooldown, 2.13, 'Hồi chiêu Counter Tay phải giảm 15% còn 2.13s');
console.log('✓ Test 3 passed: Không nhân chồng chỉ số, tắt sạch trong PvP, phá Poise/Nộ/CD chạy thật trong Combat');

// 4. Kiểm tra HTML / Script / UI integration
const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert.ok(indexHtml.includes('js/data/clans.js'), 'index.html phải nạp js/data/clans.js');
assert.ok(indexHtml.indexOf('js/data/clans.js') < indexHtml.indexOf('js/entities/roster.js'), 'clans.js phải nạp trước roster.js');
['data-filter="pho"', 'data-filter="trieu"', 'data-filter="ngo"', 'data-filter="dinh"', 'data-filter="hua"', 'data-filter="vovinam"'].forEach((attr) => {
  assert.ok(indexHtml.includes(attr), `index.html #cs-roster-filters phải có nút lọc ${attr}`);
});
assert.ok(indexHtml.includes('id="ally-combo-synergy-line"'), 'index.html phải có #ally-combo-synergy-line');
assert.ok(indexHtml.includes('id="char-detail-clan-badge"'), 'index.html phải có #char-detail-clan-badge');

const trainOverlaySrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/training/trainingManagerOverlay.js'), 'utf8');
['data-tfilter="pho"', 'data-tfilter="trieu"', 'data-tfilter="ngo"', 'data-tfilter="dinh"', 'data-tfilter="hua"', 'data-tfilter="vovinam"'].forEach((attr) => {
  assert.ok(trainOverlaySrc.includes(attr), `trainingManagerOverlay.js phải có nút lọc ${attr}`);
});
assert.ok(trainOverlaySrc.includes('matchesClanFilter'), 'trainingManagerOverlay.js phải dùng ClanSystem.matchesClanFilter');

const charSelectCoreSrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/menu/charselect/charSelectCore.js'), 'utf8');
assert.ok(!charSelectCoreSrc.includes('if (slot.id === this.selectedChar) return true;'), 'Bộ lọc gia tộc ở Chọn Nhân Vật không được giữ nhầm tướng đang chọn sang gia tộc khác');
assert.ok(charSelectCoreSrc.includes('if (slot.isLocked) return false;'), 'Bộ lọc gia tộc không hiển thị thẻ Sắp Ra Mắt');

// Kiểm tra v5 Stage 11 & Stage 12 không tự ý mở khóa Ngô Giang Mạnh trước Màn 20
require(path.resolve(__dirname, '../js/core/save.js'));
const smV5 = new global.SaveManager();
const san11_12 = smV5.sanitize({ version: 5, completedStages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], bossesDefeated: [], unlockedCharacters: ['nghi', 'huavudai', 'bichlam'], achievements: [] });
assert.strictEqual(san11_12.unlockedCharacters.includes('giangmanh'), false, 'Save v5 hoàn thành Màn 11/12 không được mở khóa sớm Ngô Giang Mạnh');
const gameFlowSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameFlow.js'), 'utf8');
assert.ok(!gameFlowSrc.includes('stageNum === 11'), 'gameFlow.js không mở khóa Giang Mạnh ở Màn 11');

console.log('✓ Test 4 passed: Tích hợp UI, bộ lọc Gia Tộc và thứ tự script hợp lệ');
console.log('ALL TESTS PASSED!');
