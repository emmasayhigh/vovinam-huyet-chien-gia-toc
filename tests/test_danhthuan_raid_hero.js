/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_danhthuan_raid_hero.js
 *
 * Kiểm thử tướng Độc Quyền Chế Độ RAID: Đình Danh Thuần (Chủ Gia Tộc Họ Đình — Thiên Trì Thủy Các)
 * 1. Khóa sở hữu nghiêm ngặt (không thể mua Shop / mở khóa thông thường / exploit save)
 * 2. Hiển thị hồ sơ, chân dung, Gia Tộc Họ Đình & cho phép thử tự do trong Võ Đường
 * 3. Bộ kỹ năng Ô Cán Ngọc, Hồ Cá Koi Thiên Trì [W+U], Nước Chảy Tiền Về, Vũ Môn Hộ Long & Tuyệt Kỹ [I]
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

console.log('--- TEST 1: KHÓA RAID NGHIÊM NGẶT & TỒN TẠI ASSET ĐÌNH DANH THUẦN ---');
const sm = window.saveManager;
sm.resetProgress();
check(sm.isCharacterUnlocked('danhthuan') === false, 'Mặc định Đình Danh Thuần bị khóa chưa thể sở hữu');
const buyAttempt = sm.buyShopCharacter('danhthuan', 'gold', 5000);
check(buyAttempt && buyAttempt.ok === false && buyAttempt.reason === 'raid_exclusive', 'Chặn mua Đình Danh Thuần qua Shop Gia Tộc');
check(sm.unlockCharacter('danhthuan') === false && sm.isCharacterUnlocked('danhthuan') === false, 'Chặn unlockCharacter thông thường với Đình Danh Thuần');
const tamperedSave = sm.sanitize({
  unlockedCharacters: ['nghi'],
  shopPurchases: ['danhthuan', 'linhhao', 'vananh'],
  gold: 99999
});
check(!tamperedSave.unlockedCharacters.includes('danhthuan') && !tamperedSave.unlockedCharacters.includes('linhhao'),
  'Sanitizer chặn khai thác mở khóa Đình Danh Thuần qua shopPurchases');
check(tamperedSave.unlockedCharacters.includes('vananh'), 'Sanitizer vẫn giữ mở khóa hợp lệ cho tướng Shop thường');

const slot = window.CHAR_SLOTS.find((s) => s.id === 'danhthuan');
check(slot && slot.raidExclusive === true && slot.shopUnlock === false, 'CHAR_SLOTS đánh dấu danhthuan (Đình Danh Thuần) là Độc Quyền RAID');
check(slot && fs.existsSync(path.join(__dirname, '..', slot.image)), 'Ảnh chân dung char_danhthuan.png tồn tại trên đĩa');
check(slot && fs.existsSync(path.join(__dirname, '..', slot.vovinamImage)), 'Ảnh skin Vovinam char_danhthuan_vovinam.png tồn tại trên đĩa');
check(window.TRAINING_CHARACTERS.some((c) => c.id === 'danhthuan'), 'Cho phép chọn Đình Danh Thuần tập luyện tự do trong Võ Đường');

console.log('\n--- TEST 2: GIA TỘC HỌ ĐÌNH & DUYÊN GIA TỘC ---');
const clanInfo = window.ClanSystem.getCharacterClan('danhthuan');
check(clanInfo && clanInfo.clanId === 'dinh', 'Đình Danh Thuần thuộc Gia Tộc Họ Đình (Thiên Trì Thủy Các Tây Hồ)');
const synBichLam = window.ClanSystem.resolveSynergy('danhthuan', 'bichlam');
check(synBichLam && synBichLam.id === 'dinh_elder_and_prodigy', 'Kích hoạt Duyên Anh Em Trại Cá Koi Họ Đình với Bích Lâm');
const synDanEmPho = window.ClanSystem.resolveSynergy('danhthuan', 'danempho');
check(synDanEmPho && synDanEmPho.id === 'tower_88_guardians', 'Kích hoạt Duyên Gia Tộc Thiên Trì & Lục Gia Chủy với Đàn Em Họ Phó');
const synVanAnh = window.ClanSystem.resolveSynergy('danhthuan', 'vananh');
check(synVanAnh && synVanAnh.id === 'tea_and_habana', 'Kích hoạt Duyên Thiên Trì Thủy Các & Khói Habana với Văn Anh');

console.log('\n--- TEST 3: HOẠT ẢNH Ô CÁN NGỌC, HỒ CÁ KOI [W+U], NƯỚC CHẢY TIỀN VỀ & TUYỆT KỸ VŨ MÔN [I] ---');
const p = new window.Player(300, 580);
p.setCharacter('danhthuan');
const stDef = window.skeletalRenderer.getStyle(p);
check(stDef && stDef.weapon === 'steel_umbrella' && stDef.gloves === '#f8fafc' && stDef.glasses === true && stDef.gi === '#064e3b' && stDef.aura === '#10b981',
  'Ngoại hình có âu phục Lục Bảo, Ô Cán Ngọc, Găng Tay Trắng & Kính Cận');

const states = [
  'idle', 'punch_straight', 'punch_hook', 'uppercut', 'elbow_strike',
  'dodge', 'counter_hand_strike', 'counter_leg_strike', 'boss_riposte', 'ultimate_precision'
];
for (const st of states) {
  p.state = st;
  p.stateTimer = 0.25;
  p.stateDuration = 0.9;
  p.animTime = 0.35;
  const pose = window.skeletalRenderer.calculatePose(p);
  check(pose && Number.isFinite(pose.torso) && Number.isFinite(pose.nA) && Number.isFinite(pose.fA),
    `Pose '${st}' của Đình Danh Thuần tính toán chuẩn xác`);
}

// Kiểm tra Hồ Cá Koi Thiên Trì [W+U]
const enemy = { x: 380, y: 580, hp: 400, maxHp: 400, isDead: false, speedMul: 1, takeDamage(d) { this.hp -= d; } };
p.stamina = 100;
const usedNet = window.CharacterRegistry.tryStanceSpecial(p, [enemy]);
check(usedNet === true && Array.isArray(p._danhThuanNets) && p._danhThuanNets.length === 1,
  '[W+U] đặt thành công Hồ Cá Koi Thiên Trì Thủy Các');

for (let i = 0; i < 6; i++) {
  window.CharacterRegistry.updatePassives(p, 0.2, [enemy]);
}
check(enemy.hp < 400 && enemy.slowTimer > 0,
  'Hồ Cá Koi Thiên Trì tung sóng thủy ngọc trừ máu & làm chậm kẻ địch trong phạm vi');

// Kiểm tra Nước Chảy Tiền Về khi Đỡ/Né & Vũ Môn Hộ Long <40% HP
p.hp = 350;
p.maxHp = 1080;
p.energy = 10;
window.CharacterRegistry.onGuardReflect(p, enemy, 45);
check(p.hp > 350 && p.energy > 10, 'Đỡ hoàn hảo kích hoạt Nước Chảy Tiền Về hồi HP & Nộ');

window.CharacterRegistry.updatePassives(p, 0.1, [enemy]);
check(p.auraArmor === 'gold' && p.auraArmorTimer > 0, 'Dưới 40% HP tự động bật Vũ Môn Hộ Long');

// Kiểm tra Tuyệt Kỹ [I]
p.state = 'ultimate_precision';
p.stateDuration = 1.32;
p._ultStep = 0;
let ultDamageCalls = 0;
for (let stepP = 0.25; stepP <= 1.01; stepP += 0.25) {
  window.CharacterRegistry.runUltimate(p, 'ultimate_precision', 0.1, [enemy], {
    p: stepP,
    hitEnemy(t, dmg) {
      ultDamageCalls++;
      t.takeDamage(dmg);
    }
  });
}
check(ultDamageCalls >= 3 && enemy.hp < 350, 'Tuyệt Kỹ Cá Chép Vượt Vũ Môn — Hóa Rồng gây sát thương đa nhịp');

console.log(`\n🎉 TẤT CẢ ${passed} KIỂM THỬ ĐÌNH DANH THUẦN (HỌ ĐÌNH) ĐỀU ĐẠT PASS!`);
