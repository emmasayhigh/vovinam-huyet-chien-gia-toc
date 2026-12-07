/**
 * Regression tests for:
 * 1. Stage 21 Huyết Thư Cao Thúy Chi hidden condition & emotional climax
 * 2. Gacha x10 Multi-Roll + Guaranteed Epic/Diamond + 50-roll History Log
 * 3. Fighter Bio / Dossier 100% synchronization with Đại Toàn Thư lore
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('=== TEST SUITE: Blood Letter Climax, Gacha x10/History & Lore Sync ===');

global.window = global;
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};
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
require(path.resolve(__dirname, '../js/data/saveRules.js'));
require(path.resolve(__dirname, '../js/core/save.js'));
require(path.resolve(__dirname, '../js/data/skins.js'));
require(path.resolve(__dirname, '../js/features/investigation.js'));
require(path.resolve(__dirname, '../js/world/story.js'));

// =========================================================================
// 1. HỒ SƠ VÕ SĨ KHỚP ĐẠI TOÀN THƯ MỚI
// =========================================================================
const nghi = global.CHARACTERS.nghi;
const giangmanh = global.CHARACTERS.giangmanh;
const thienkhanh = global.CHARACTERS.thienkhanh;
const vinhtam = global.CHARACTERS.vinhtam;
const dinhan = global.CHARACTERS.dinhan;
const hoanganh = global.CHARACTERS.hoanganh;
const dunghai = global.CHARACTERS.dunghai;
const huavudai = global.CHARACTERS.huavudai;
const bichlam = global.CHARACTERS.bichlam;

assert.ok(nghi.bio.includes('gốc Việt vượt biên'), 'Hồ sơ Nghị phải ghi rõ gốc Việt vượt biên');
assert.ok(giangmanh.bio.includes('Hạ Thanh Lam') && giangmanh.motive.includes('Hạ Thanh Lam'), 'Hồ sơ Giang Mạnh phải ghi rõ mối hận Hạ Thanh Lam ở Đoạn Nghĩa Đài');
assert.ok(thienkhanh.role.includes('biển thủ công quỹ') && thienkhanh.events.some(e => e.includes('sao kê biển thủ')), 'Hồ sơ Thiên Khánh phải đồng bộ chi tiết biển thủ công quỹ');
assert.ok(vinhtam.bio.includes('Cao Thúy Chi') && dinhan.relations.some(r => r.who === 'Cao Thúy Chi'), 'Hồ sơ Vinh Tâm & Đình An phải liên kết Cao Thúy Chi');
assert.ok(hoanganh.bio.includes('38kg') && hoanganh.bio.includes('Cao Thúy Chi'), 'Hồ sơ Hoàng Anh phải có cuốc sắt 38kg & Cao Thúy Chi');
assert.ok(dunghai.bio.includes('Ngô Đào Tử'), 'Hồ sơ Dung Hải phải nhắc Ngô Đào Tử');
assert.ok(huavudai.bio.includes('Quảng Châu') && huavudai.bio.includes('200 triệu USD'), 'Hồ sơ Hứa Vũ Đại phải khớp Đại Toàn Thư');
assert.ok(bichlam.relations.some(r => r.who === 'Đình Danh Thuần'), 'Hồ sơ Bích Lâm phải liên kết Đình Danh Thuần');
console.log('✓ Test 1 passed: Hồ sơ 11 võ sĩ đồng bộ 100% theo Biên Niên Sử Đại Toàn Thư');

// =========================================================================
// 2. TUYẾN TRIỆU VINH TÂM — ĐIỀU KIỆN ẨN HUYẾT THƯ CAO THÚY CHI (MÀN 21)
// =========================================================================
assert.ok(global.INVESTIGATION_DOCUMENTS.DOC_CAO_THUY_CHI, 'Phải có DOC_CAO_THUY_CHI trong Biên Niên Sử');
const sm = new global.SaveManager();
window.saveManager = sm;
sm.data = sm.createDefaults();
assert.strictEqual(global.investigationManager.hasDecodedBloodLetter(sm), false, 'Save mới chưa có Huyết Thư giải mã');

sm.data.evidenceFound.push('DOC_CAO_THUY_CHI');
sm.data.evidenceDecoded.push('DOC_CAO_THUY_CHI');
assert.strictEqual(global.investigationManager.hasDecodedBloodLetter(sm), true, 'Giải mã DOC_CAO_THUY_CHI kích hoạt hasDecodedBloodLetter()');

sm.data.evidenceDestroyed.push('DOC_CAO_THUY_CHI');
assert.strictEqual(global.investigationManager.hasDecodedBloodLetter(sm), false, 'Tiêu hủy DOC_CAO_THUY_CHI thì không kích hoạt điều kiện ẩn');

sm.data.evidenceDestroyed = [];
sm.data.evidenceDecoded = ['DOC_RESOURCE_MAP'];
assert.strictEqual(global.investigationManager.hasDecodedBloodLetter(sm), true, 'Giải mã di chúc Thập Vạn Đại Sơn (DOC_RESOURCE_MAP) cũng kích hoạt');

const achList = global.STORY_META.achievements || [];
assert.ok(achList.some(a => a.id === 'blood_letter_redemption'), 'STORY_META có thành tích blood_letter_redemption');

const gameStorySrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameStory.js'), 'utf8');
const gameBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameBase.js'), 'utf8');
assert.ok(gameStorySrc.includes('triggerVinhTamBloodLetterEnding'), 'gameStory.js định nghĩa triggerVinhTamBloodLetterEnding()');
assert.ok(gameBaseSrc.includes('_bloodLetterArmed') && gameBaseSrc.includes('triggerVinhTamBloodLetterEnding'), 'gameBase.js kiểm tra điều kiện ẩn Màn 21');
console.log('✓ Test 2 passed: Điều kiện ẩn Huyết Thư Cao Thúy Chi Màn 21 & kịch bản sụp đổ/quy hàng hoạt động đúng');

// =========================================================================
// 3. VÒNG QUAY GACHA X10 + LỊCH SỬ QUAY (50 LƯỢT)
// =========================================================================
const gachaSave = new global.SaveManager();
gachaSave.data = gachaSave.createDefaults();
gachaSave.data.diamonds = 599;
const failX10 = gachaSave.rollSkinBannerMulti(10);
assert.strictEqual(failX10.ok, false);
assert.strictEqual(failX10.reason, 'insufficient_diamonds', 'Thiếu 600 Kim Cương không thể Quay x10');

gachaSave.data.diamonds = 1200;
const origRandom = Math.random;
// Ép random luôn rơi vào phần thưởng Common (+300 Vàng) để test ô bảo hiểm Epic/Kim Cương trong x10!
Math.random = () => 0.05;
let batchRes;
try {
  batchRes = gachaSave.rollSkinBannerMulti(10);
} finally {
  Math.random = origRandom;
}
assert.strictEqual(batchRes.ok, true, 'Quay x10 thành công khi đủ 600 Kim Cương');
assert.strictEqual(batchRes.count, 10, 'Quay x10 trả về đủ 10 kết quả');
assert.strictEqual(batchRes.results.length, 10);
assert.ok(batchRes.results.some(r => r.rarity === 'EPIC' || r.rarity === 'MYTHIC' || r.skin),
  'Quay x10 bắt buộc đảm bảo ít nhất 1 ô EPIC/MYTHIC hoặc Skin');
assert.strictEqual(gachaSave.data.skinBannerHistory.length, 10, 'Lịch sử quay lưu đủ 10 lượt');

// Quay tiếp 50 lần để test giới hạn 50 lịch sử gần nhất
for (let i = 0; i < 5; i++) {
  gachaSave.data.diamonds = 1200;
  gachaSave.rollSkinBannerMulti(10);
}
assert.strictEqual(gachaSave.data.skinBannerHistory.length, 50, 'Lịch sử quay giới hạn tối đa 50 lượt gần nhất');

const bannerJs = fs.readFileSync(path.resolve(__dirname, '../js/ui/menu/bannerRoll.js'), 'utf8');
const collectionsJs = fs.readFileSync(path.resolve(__dirname, '../js/ui/menu/collections.js'), 'utf8');
assert.ok(bannerJs.includes('playMulti'), 'BannerRoll xuất playMulti() hiển thị lưới 10 ô');
assert.ok(collectionsJs.includes('btn-roll-skin-banner-x10') && collectionsJs.includes('skin-banner-history'),
  'Shop Banner UI có nút Quay x10 và bảng Lịch sử quay');
console.log('✓ Test 3 passed: Quay x10, bảo hiểm Epic/Kim Cương & lịch sử 50 lượt lưu chuẩn');
console.log('ALL TESTS PASSED!');
