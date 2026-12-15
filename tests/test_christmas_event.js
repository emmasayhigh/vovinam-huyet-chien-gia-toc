/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_christmas_event.js
 *
 * Kiểm thử Sự Kiện Giáng Sinh:
 * 1. Đăng ký đầy đủ Skin Chí Tôn Đỏ Triệu Vinh Tâm (noel_santa) & Skin Quà 24-25/12 Ngô Nhất Nghị (noel_winter) + ảnh trên đĩa.
 * 2. Vòng Quay 12 Ô loại trừ: trúng ô nào loại ô đó, không trùng, chắc chắn ra Skin Chí Tôn trong 12 lượt, tự kết thúc khi sang 01/01.
 * 3. Quà 24 & 25/12: từ chối ngày thường, mở nhận miễn phí đúng ngày 24 & 25/12 và lưu bền vững qua SaveManager.sanitize.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
const mem = {};
global.localStorage = {
  getItem: (k) => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: (k) => { delete mem[k]; }
};
global.document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {}
};

require('../js/data/saveRules.js');
require('../js/entities/characters/bootstrap.js');
require('../js/entities/characters/nghi.js');
require('../js/entities/characters/vinhtam.js');
require('../js/data/skins.js');
require('../js/core/save.js');

console.log('=== TEST SUITE: CHRISTMAS SEASONAL EVENT & 12-SLOT WHEEL ===\n');

// 1. Skin registrations & portraits
const santaSkin = window.SkinRegistry.getSkin('vinhtam', 'noel_santa');
const nghiSkin = window.SkinRegistry.getSkin('nghi', 'noel_winter');
assert.ok(santaSkin && santaSkin.rarity === 'mythic' && santaSkin.xmasWheelSkin === true, 'Triệu Vinh Tâm Noel là Skin Chí Tôn Đỏ');
assert.ok(nghiSkin && nghiSkin.rarity === 'rare' && nghiSkin.xmasGiftSkin === true && nghiSkin.name === 'Tuần Lộc Đêm Đông', 'Ngô Nhất Nghị Tuần Lộc Đêm Đông là Skin Linh Phẩm (Bậc Thấp)');
const nghiRt = window.SkinRegistry.getRuntimeStyle('nghi', 'noel_winter');
assert.ok(nghiRt && nghiRt.style && nghiRt.style.reindeerAntlers === true, 'Ngô Nhất Nghị Tuần Lộc có cờ sừng tuần lộc reindeerAntlers');
assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/characters/char_vinhtam_noel.jpg')), 'Có ảnh char_vinhtam_noel.jpg');
assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/characters/char_nghi_noel.jpg')), 'Có ảnh char_nghi_noel.jpg');
assert.strictEqual(window.saveManager.isSkinUnlocked('vinhtam', 'noel_santa'), false, 'Skin Noel Đỏ mặc định bị khóa');
assert.strictEqual(window.saveManager.isSkinUnlocked('nghi', 'noel_winter'), false, 'Skin Quà 24-25/12 mặc định bị khóa');
console.log('✓ TEST 1: Christmas skins registered cleanly with disk portraits & locked by default');

// 2. Date gating (Active Dec 14..31, auto-expires Jan 1)
const dec14 = new Date(2026, 11, 14, 19, 48, 0);
const dec31 = new Date(2026, 11, 31, 23, 59, 59);
const jan01 = new Date(2027, 0, 1, 0, 0, 0);
assert.strictEqual(window.saveManager.isChristmasEventActive(dec14), true, 'Mở từ 14/12');
assert.strictEqual(window.saveManager.isChristmasEventActive(dec31), true, 'Mở đến hết 31/12 23:59:59');
assert.strictEqual(window.saveManager.isChristmasEventActive(jan01), false, 'Tự đóng sự kiện khi sang 01/01');
console.log('✓ TEST 2: Auto-expiry at end of December verified');

// 3. 12-Slot Elimination Wheel
const sm = window.saveManager;
sm.data = sm.createDefaults();
sm.data.diamonds = 50000;
const wonIds = [];
for (let i = 0; i < 12; i++) {
  const res = sm.rollChristmasWheel(dec14);
  assert.strictEqual(res.ok, true, `Lượt quay ${i + 1} thành công`);
  assert.strictEqual(wonIds.includes(res.slot.id), false, `Ô #${res.slot.id} không trùng lặp (đã loại ô cũ)`);
  wonIds.push(res.slot.id);
}
assert.strictEqual(wonIds.length, 12, 'Đủ đúng 12 ô khác nhau sau 12 lượt');
assert.strictEqual(sm.isSkinUnlocked('vinhtam', 'noel_santa'), true, 'Chắc chắn mở khóa Triệu Vinh Tâm Noel Đỏ trong 12 lượt');
assert.strictEqual(sm.getChristmasWheelState(dec14).allDone, true, 'Trạng thái allDone = true sau 12 lượt');
const extraRoll = sm.rollChristmasWheel(dec14);
assert.strictEqual(extraRoll.ok, false && extraRoll.ok === false, 'Từ chối quay lượt 13');
assert.strictEqual(extraRoll.reason, 'complete');

sm.data = sm.createDefaults();
sm.data.diamonds = 5000;
const expiredRoll = sm.rollChristmasWheel(jan01);
assert.strictEqual(expiredRoll.ok, false);
assert.strictEqual(expiredRoll.reason, 'event_ended', 'Từ chối quay khi hết tháng 12');
console.log('✓ TEST 3: 12-slot elimination wheel removes won slots & guarantees Mythic skin');

// 4. Dec 24 & 25 free Ngô Nhất Nghị gift + persistence through sanitize
const notGiftDay = sm.claimChristmasNghiGift(dec14);
assert.strictEqual(notGiftDay.ok, false);
assert.strictEqual(notGiftDay.reason, 'not_gift_day', 'Ngày 14/12 chưa mở nhận quà 24-25/12');

const dec24 = new Date(2026, 11, 24, 9, 0, 0);
const dec25 = new Date(2026, 11, 25, 22, 0, 0);
const claim24 = sm.claimChristmasNghiGift(dec24);
assert.strictEqual(claim24.ok, true, 'Nhận miễn phí Võ Phục Đêm Đông ngày 24/12 thành công');
assert.strictEqual(sm.isSkinUnlocked('nghi', 'noel_winter'), true);
assert.strictEqual(sm.getEquippedSkin('nghi'), 'noel_winter');

const sanitized = sm.sanitize(sm.data);
assert.strictEqual(sanitized.equippedSkins.nghi, 'noel_winter', 'SaveManager.sanitize giữ nguyên skin Noel của Ngô Nhất Nghị');
assert.strictEqual(sm.claimChristmasNghiGift(dec25).reason, 'already_claimed', 'Không cho nhận trùng ngày 25/12 nếu đã nhận 24/12');

sm.data = sm.createDefaults();
assert.strictEqual(sm.claimChristmasNghiGift(dec25).ok, true, 'Nhận miễn phí Võ Phục Đêm Đông ngày 25/12 thành công');

// 4b. Chống đổi ngày giờ thiết bị (runtime không truyền now phải xác thực giờ server)
sm.data = sm.createDefaults();
sm._serverTimeVerified = false;
assert.strictEqual(sm.isChristmasGiftDays(), false, 'Chặn đổi giờ máy nếu chưa xác thực giờ máy chủ');
assert.strictEqual(sm.claimChristmasNghiGift().reason, 'time_unverified', 'Từ chối nhận quà khi chưa có giờ máy chủ');
sm.setServerTime(Date.UTC(2026, 11, 15, 12, 0, 0));
assert.strictEqual(sm.isChristmasGiftDays(), false, 'Ngày 15/12 giờ máy chủ chưa được mở nhận quà');
sm.setServerTime(Date.UTC(2026, 11, 24, 5, 0, 0));
assert.strictEqual(sm.isChristmasGiftDays(), true, 'Đúng ngày 24/12 giờ máy chủ (UTC+7) mới mở nhận quà');
assert.strictEqual(sm.claimChristmasNghiGift().ok, true, 'Nhận quà thành công khi đúng ngày 24/12 theo giờ máy chủ');
console.log('✓ TEST 4: Dec 24-25 free Nghi Christmas gift, server-time anti-spoof & sanitize persistence passed');

// 5. Vinh Tam Santa victory pose registered
const vtModule = window.CharacterRegistry.get('vinhtam');
assert.ok(vtModule.animation && typeof vtModule.animation.poses.victory_noel_santa === 'function', 'Vinh Tâm có pose victory_noel_santa riêng');
const testPose = {};
assert.strictEqual(vtModule.animation.poses.victory_noel_santa(testPose, { U: { lerp: (a, b, p) => a + (b - a) * p }, p: 0.5, t: 1.0 }), true);

// 6. Local-only test Gift Code LOCALTEST_FULL (grants all chars, skins, 99,999,999 gold/diamonds locally; blocked on Render/prod)
const { catalog: giftCatalog, redeemGiftCode } = require('../server-gifts.js');
assert.ok(giftCatalog.skins.some(([id]) => id === 'skin_vinhtam_noel_santa'), 'Gift catalog có skin_vinhtam_noel_santa');
assert.ok(giftCatalog.skins.some(([id]) => id === 'skin_nghi_noel_winter'), 'Gift catalog có skin_nghi_noel_winter');

const prevRender = process.env.RENDER;
const prevNodeEnv = process.env.NODE_ENV;
try {
  delete process.env.RENDER;
  delete process.env.NODE_ENV;
  const mockAcc = { username: 'local_tester', updatedAt: 1000, save: { gold: 600, diamonds: 25, unlockedCharacters: ['nghi'], shopPurchases: [] } };
  const localGiftRes = redeemGiftCode({}, mockAcc, { code: 'LOCALTEST_FULL', baseUpdatedAt: 1000 }, () => {});
  assert.strictEqual(localGiftRes.save.gold, 99999999, 'LOCALTEST_FULL cấp 99.999.999 Vàng');
  assert.strictEqual(localGiftRes.save.diamonds, 99999999, 'LOCALTEST_FULL cấp 99.999.999 Kim Cương');
  assert.strictEqual(localGiftRes.save.unlockedCharacters.length, giftCatalog.characters.length, 'LOCALTEST_FULL mở khóa full nhân vật');
  assert.ok(localGiftRes.save.shopPurchases.includes('skin_vinhtam_noel_santa') && localGiftRes.save.shopPurchases.includes('skin_nghi_noel_winter'), 'LOCALTEST_FULL mở khóa full skin kể cả 2 skin Noel');

  process.env.RENDER = 'true';
  let rejectedInProd = false;
  try {
    redeemGiftCode({}, { username: 'prod_user', updatedAt: 1000, save: {} }, { code: 'LOCALTEST_FULL', baseUpdatedAt: 1000 }, () => {});
  } catch (e) {
    rejectedInProd = e.status === 404;
  }
  assert.strictEqual(rejectedInProd, true, 'LOCALTEST_FULL bị chặn (404) trên server production/Render');
  console.log('✓ TEST 5 & 6: Vinh Tam Santa victory pose + local-only LOCALTEST_FULL gift code passed');
} finally {
  if (prevRender === undefined) delete process.env.RENDER;
  else process.env.RENDER = prevRender;
  if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = prevNodeEnv;
}

// 7. New Noel assets, Elf guard style, Offline Gift Code doc & Flashback Dung Hai unlock
assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/effects/vinhtam_noel_backdrop.jpg')), 'Có ảnh nền Noel vinhtam_noel_backdrop.jpg');
assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/effects/vinhtam_santa_sleigh.png')), 'Có sprite xe tuần lộc vinhtam_santa_sleigh.png');
assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/backgrounds/flashback_dunghai_bg.jpg')), 'Có ảnh nền Hồi ức flashback_dunghai_bg.jpg');
assert.ok(fs.existsSync(path.resolve(__dirname, '../GIFT_CODES_OFFLINE.md')), 'Có file ghi chú gift code offline GIFT_CODES_OFFLINE.md');
assert.ok(fs.readFileSync(path.resolve(__dirname, '../GIFT_CODES_OFFLINE.md'), 'utf8').includes('LOCALTEST_FULL'), 'File ghi chú có chứa mã LOCALTEST_FULL');

require('../js/entities/animation/animationData.js');
assert.ok(window.STYLE_DEFS && window.STYLE_DEFS.enemy_guard_noel && window.STYLE_DEFS.enemy_guard_noel.elfNoelHat === true, 'Đàn em Noel có style enemy_guard_noel với cờ elfNoelHat');

require('../js/features/flashback.js');
sm.data = sm.createDefaults();
assert.strictEqual(sm.isCharacterUnlocked('dunghai'), false, 'Phó Dung Hải mặc định khóa trước khi chơi Hồi ức');
window.game = { state: 'PLAYING', player: { setCharacter() {} } };
window.flashbackMission.isActive = true;
window.flashbackMission.finishMission();
window.flashbackMission.cancel();
assert.strictEqual(sm.isMissionDone('flashback_dunghai'), true, 'Hoàn thành Hồi ức đánh dấu mission flashback_dunghai');
assert.strictEqual(sm.isCharacterUnlocked('dunghai'), true, 'Hoàn thành Hồi ức mở khóa nhân vật Phó Dung Hải');
console.log('✓ TEST 7: Noel backdrop/sleigh assets, elf guard style, offline gift code doc & Flashback Dung Hai unlock passed');

// 8. Regression assertions (TASK-101): server-time enforcement on wheel, setSkinEquipped in main.js, Flashback cancel restore
sm.data = sm.createDefaults();
sm.data.diamonds = 5000;
sm.setServerTime(Date.UTC(2027, 2, 15, 5, 0, 0)); // March 15, 2027 -> off-season
const offSeasonWheel = sm.rollChristmasWheel();
assert.strictEqual(offSeasonWheel.ok, false, 'rollChristmasWheel() không truyền now phải tôn trọng giờ server');
assert.strictEqual(offSeasonWheel.reason, 'event_ended', 'Từ chối quay vòng quay Noel khi giờ server là tháng 3');

const mainSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/main.js'), 'utf8');
assert.strictEqual(/\bsm\.equipSkin\b/.test(mainSrc), false, 'main.js không gọi hàm không tồn tại sm.equipSkin');
assert.ok(mainSrc.includes("sm.setSkinEquipped('nghi', 'noel_winter')"), 'main.js gọi đúng sm.setSkinEquipped cho quà Noel Nghị');

let restoredChar = null;
window.stageManager = { stageWidth: 2600 };
sm.data.selectedCharacter = 'nghi';
window.game = { state: 'PLAYING', player: { charId: 'dunghai', setCharacter(c) { restoredChar = c; } } };
window.flashbackMission.isActive = true;
window.flashbackMission._prevStageWidth = 2600;
window.stageManager.stageWidth = 2400;
window.flashbackMission.cancel();
assert.strictEqual(window.flashbackMission.isActive, false, 'FlashbackMission.cancel() tắt isActive');
assert.strictEqual(window.stageManager.stageWidth, 2600, 'FlashbackMission.cancel() khôi phục stageWidth');
assert.strictEqual(restoredChar, 'nghi', 'FlashbackMission.cancel() khôi phục nhân vật đã chọn trước đó');
console.log('✓ TEST 8: Regression checks (wheel server-time, main.js setSkinEquipped, flashback cancel restore) passed');

console.log('\n================================================');
console.log('ALL CHRISTMAS EVENT TESTS PASSED 100%!');
console.log('================================================');
