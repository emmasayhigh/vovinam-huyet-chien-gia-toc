/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_daotu_raid_hero.js
 *
 * Kiểm thử tướng Độc Quyền Chế Độ RAID: Ngô Đào Tử (Thái Cực Điếu Pháp)
 */

const fs = require('fs');
const path = require('path');

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.performance = { now: () => Date.now() };
const memStore = {};
global.localStorage = {
  getItem: (k) => (k in memStore ? memStore[k] : null),
  setItem: (k, v) => { memStore[k] = String(v); },
  removeItem: (k) => { delete memStore[k]; }
};
global.requestAnimationFrame = () => 1;

const makeStubEl = () => ({
  width: 1280,
  height: 720,
  textContent: '',
  innerHTML: '',
  style: {},
  dataset: {},
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  addEventListener() {},
  removeEventListener() {},
  appendChild() {},
  removeAttribute() {},
  setAttribute() {},
  getAttribute: () => null,
  querySelector: () => makeStubEl(),
  querySelectorAll: () => [],
  getContext: () => ({
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    arc() {}, ellipse() {}, rect() {}, roundRect() {}, stroke() {}, fill() {}, clip() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, strokeText() {},
    measureText: () => ({ width: 40 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} })
  })
});
global.document = {
  getElementById: () => makeStubEl(),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {},
  createElement: () => makeStubEl(),
  body: makeStubEl()
};

const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scriptMatches = [...indexHtml.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]);
for (const rel of scriptMatches) {
  if (rel.endsWith('main.js')) continue;
  require(path.join(__dirname, '..', rel));
}

let passed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error('❌ FAILED:', msg);
    process.exit(1);
  }
  passed++;
  console.log('✅ PASSED:', msg);
}

console.log('--- TEST 1: KHÓA RAID NGHIÊM NGẶT & ASSET NGÔ ĐÀO TỬ ---');
const sm = window.saveManager;
sm.resetProgress();
check(sm.isCharacterUnlocked('daotu') === false, 'Mặc định Ngô Đào Tử bị khóa chưa thể sở hữu');
const buyAttempt = sm.buyShopCharacter('daotu', 'gold', 99999);
check(buyAttempt && buyAttempt.ok === false && buyAttempt.reason === 'raid_exclusive', 'Chặn mua Ngô Đào Tử qua Cửa Hàng');
check(sm.unlockCharacter('daotu') === false && sm.isCharacterUnlocked('daotu') === false, 'Chặn unlockCharacter thông thường với Ngô Đào Tử');
const tampered = sm.sanitize({
  unlockedCharacters: ['nghi'],
  shopPurchases: ['daotu', 'tiendang'],
  gold: 99999
});
check(!tampered.unlockedCharacters.includes('daotu'), 'Sanitizer chặn khai thác mở khóa Đào Tử qua shopPurchases');
check(tampered.unlockedCharacters.includes('tiendang'), 'Sanitizer giữ mở khóa hợp lệ cho tướng Shop thường');

const slot = window.CHAR_SLOTS.find((s) => s.id === 'daotu');
check(slot && slot.raidExclusive === true && slot.shopUnlock === false, 'CHAR_SLOTS đánh dấu daotu là Độc Quyền RAID');
check(slot && fs.existsSync(path.join(__dirname, '..', slot.image)), 'Ảnh chân dung char_daotu.png tồn tại trên đĩa');
check(slot && fs.existsSync(path.join(__dirname, '..', slot.vovinamImage)), 'Ảnh skin Vovinam char_daotu_vovinam.png tồn tại trên đĩa');
check(window.TRAINING_CHARACTERS.some((c) => c.id === 'daotu'), 'Cho phép thử Ngô Đào Tử tự do trong Võ Đường');

console.log('\n--- TEST 2: GIA TỘC HỌ NGÔ & DUYÊN GIA TỘC ---');
const clanInfo = window.ClanSystem.getCharacterClan('daotu');
check(clanInfo && clanInfo.clanId === 'ngo', 'Ngô Đào Tử thuộc Gia Tộc Họ Ngô');
const synDungHai = window.ClanSystem.resolveSynergy('daotu', 'dunghai');
check(synDungHai && synDungHai.id === 'west_lake_exile_pact', 'Kích hoạt Duyên Đồng Minh Bẫy Tây Hồ với Dung Hải');
const synGiangManh = window.ClanSystem.resolveSynergy('daotu', 'giangmanh');
check(synGiangManh && synGiangManh.id === 'ngo_distant_bloodline', 'Kích hoạt Duyên Huyết Mạch Thất Lạc Họ Ngô với Giang Mạnh');

console.log('\n--- TEST 3: HOẠT ẢNH CẦN CÂU, QUĂNG MỒI [W+U], KHÍ HUYỆT & TUYỆT KỸ [I] ---');
const p = new window.Player(300, 580);
p.setCharacter('daotu');
const stDef = window.skeletalRenderer.getStyle(p);
check(stDef && stDef.weapon === 'fishing_rod' && stDef.wovenHat === true,
  'Ngoại hình có Cần Câu Thái Cực & Nón Lá Thợ Câu');

const states = [
  'idle', 'punch_straight', 'punch_hook', 'uppercut', 'elbow_strike',
  'dodge', 'counter_hand_strike', 'counter_leg_strike', 'boss_riposte', 'ultimate_bagua_fish'
];
for (const st of states) {
  p.state = st;
  p.stateTimer = 0.25;
  p.stateDuration = 0.9;
  p.animTime = 0.35;
  const pose = window.skeletalRenderer.calculatePose(p);
  check(pose && Number.isFinite(pose.torso) && Number.isFinite(pose.nA) && Number.isFinite(pose.fA),
    `Pose '${st}' của Ngô Đào Tử tính toán chuẩn xác`);
}

// Kiểm tra Thái Cực Mượn Lực (dodge tích tầng) + Quăng Mồi Vạn Cân [W+U] kéo giật địch
window.CharacterRegistry.onDodge(p);
check(p._daoTuStacks === 1, 'Né [L] tích +1 tầng Khí Thế Thái Cực');

const farEnemy = { x: 520, y: 580, hp: 500, maxHp: 500, isDead: false, speedMul: 1, takeDamage(d) { this.hp -= d; } };
p.stamina = 100;
const hookUsed = window.CharacterRegistry.tryStanceSpecial(p, [farEnemy]);
check(hookUsed === true && farEnemy.x < 420 && farEnemy.slowTimer > 0 && p._daoTuStacks >= 2,
  '[W+U] Quăng Mồi Vạn Cân kéo địch về sát tầm đánh, gây Làm Chậm và tích tầng');

// Đánh trúng kẻ đang Làm Chậm -> tiêu tầng nổ ST + Khí Huyệt hồi HP/Nộ & giảm CD [W+U]
p.hp = 800;
p.energy = 20;
const cdBeforeHit = p._daoTuHookCd;
const enemyHpBefore = farEnemy.hp;
window.CharacterRegistry.onAttackHit(p, farEnemy, {}, window.combatSystem);
check(farEnemy.hp < enemyHpBefore && p.hp > 800 && p.energy > 20 && p._daoTuHookCd < cdBeforeHit,
  'Khí Huyệt Hồi Tức + Thái Cực Mượn Lực nổ ST chuẩn, hồi HP/Nộ & giảm hồi chiêu [W+U]');

// <40% HP bật Lưới Nước Âm Dương (Khiên 'white')
p.hp = 320;
p.maxHp = 1020;
window.CharacterRegistry.updatePassives(p, 0.1, [farEnemy]);
check(p.auraArmor === 'white' && p.auraArmorTimer > 0, 'Dưới 40% HP tự động bật Khiên Nước Lưới Âm Dương');

// Tuyệt Kỹ [I] Bát Quái Điếu Pháp — Khuất Phục Cá Vạn Cân
p.state = 'ultimate_bagua_fish';
p.stateDuration = 1.40;
p._ultStep = 0;
let ultHits = 0;
for (let stepP = 0.25; stepP <= 1.01; stepP += 0.25) {
  window.CharacterRegistry.runUltimate(p, 'ultimate_bagua_fish', 0.1, [farEnemy], {
    p: stepP,
    hitEnemy(t, dmg) {
      ultHits++;
      t.takeDamage(dmg);
    }
  });
}
check(ultHits >= 4 && farEnemy.hp < enemyHpBefore - 150, 'Tuyệt Kỹ Bát Quái Điếu Pháp — Khuất Phục Cá Vạn Cân gây đa nhịp + kết liễu chuẩn xác');

console.log(`\n🎉 TẤT CẢ ${passed} KIỂM THỬ NGÔ ĐÀO TỬ ĐỀU ĐẠT PASS!`);
