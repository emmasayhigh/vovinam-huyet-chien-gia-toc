/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_skin_registry_and_cloud_auth.js
 *
 * Kiểm thử:
 * 1. Hệ thống SkinRegistry tách rời (js/data/skins.js) đồng bộ Kho Đồ & Cửa Hàng chỉ bằng register()
 * 2. API Tài khoản Cloud (Register, Login, Save Cloud, PvP Win, Leaderboard) trên server.js
 * 3. Bộ mở rộng âm thanh external / CoinSword SFX trên SoundEngine
 */

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const { createOnlineServer } = require('../server.js');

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

const makeStub = () => ({
  style: {},
  dataset: {},
  value: '',
  textContent: '',
  innerHTML: '',
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  addEventListener() {},
  appendChild() {},
  querySelector: () => makeStub(),
  querySelectorAll: () => [],
  getContext: () => ({
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    arc() {}, ellipse() {}, rect() {}, roundRect() {}, stroke() {}, fill() {}, clip() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, strokeText() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} })
  })
});

global.document = {
  getElementById: () => makeStub(),
  querySelector: () => makeStub(),
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => makeStub(),
  body: makeStub()
};

require('../js/core/audio.js');
require('../js/core/save.js');
require('../js/core/account.js');
require('../js/ui/menu/charSlots.js');
require('../js/data/skins.js');

function httpRequest(port, method, reqPath, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
    if (token) headers.Authorization = `Bearer ${token}`;

    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(raw) }); }
        catch (e) { resolve({ status: res.statusCode, raw }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  console.log('=== TEST SUITE: SKIN REGISTRY & CLOUD ACCOUNT AUTH ===\n');

  // 1. SkinRegistry tests
  assert.ok(window.SkinRegistry && window.SKIN_TIERS, 'SkinRegistry & SKIN_TIERS loaded');
  const bichlamSkins = window.SkinRegistry.getForCharacter('bichlam');
  assert.strictEqual(bichlamSkins.length, 4, 'Đình Bích Lâm có 4 skin (default, vovinam, namcheo, namcheo_v2)');
  assert.strictEqual(
    window.SkinRegistry.resolveImage('bichlam', 'namcheo'),
    'assets/images/characters/char_bichlam_namcheo.png',
    'SkinRegistry.resolveImage trả đúng ảnh Ông Năm Chèo'
  );
  assert.ok(window.SkinRegistry.getShopSkins().some((s) => s.id === 'namcheo' && s.shopCurrency === 'diamond'), 'ShopSkins liệt kê đúng Ông Năm Chèo');

  // Kiểm tra danh sách trang phục bán lẻ và trang phục trong sự kiện.
  assert.ok(window.SkinRegistry.getForCharacter('nghi').some((s) => s.id === 'hoxam'), 'Ngô Nhất Nghị có skin Hổ Xám đăng ký trong SkinRegistry');
  assert.strictEqual(
    window.SkinRegistry.resolveImage('nghi', 'hoxam'),
    'assets/images/characters/char_nghi_hoxam.png',
    'SkinRegistry.resolveImage trả đúng ảnh Hổ Xám cho Ngô Nhất Nghị'
  );
  const dog = window.SkinRegistry.getShopSkins().find(skin => skin.id === 'chodoinon');
  assert.strictEqual(dog?.shopCurrency, 'diamond', 'Chó Mũi Đỏ mua bằng Kim Cương');
  assert.strictEqual(dog.shopPrice, 90, 'Giữ giá bán lẻ Chó Mũi Đỏ');
  assert.ok(!window.SkinRegistry.getShopSkins().some((s) => s.id === 'hoxam' || s.id === 'thantrung'), '2 skin Hổ Xám & Thần Trùng không mở bán trong Shop');
  assert.ok(window.SkinRegistry.getForCharacter('thienkhanh').some((s) => s.id === 'thantrung'), 'Skin Thần Trùng vẫn hiển thị trong danh sách chọn của Thiên Khánh');
  assert.ok(window.SkinRegistry.getForCharacter('huavudai').some((s) => s.id === 'chodoinon'), 'Skin Chó Đội Nón hiển thị trong danh sách chọn của Hứa Vũ Đại');
  assert.strictEqual(window.saveManager.isSkinUnlocked('thienkhanh', 'thantrung'), false, 'Save mới cần nhận Thần Trùng từ sự kiện');
  assert.strictEqual(window.saveManager.isSkinUnlocked('nghi', 'hoxam'), false, 'Save mới cần nhận Hổ Xám từ sự kiện');
  assert.strictEqual(window.saveManager.isSkinUnlocked('huavudai', 'chodoinon'), false, 'Skin Chó Đội Nón cần mua tại Shop khi mới tạo save');

  const banner = window.SkinRegistry.getBannerSkins();
  assert.deepStrictEqual(banner.map(skin => skin.id), ['thuongluong', 'ngutinh', 'hoxam', 'thantrung']);

  // Kiểm tra skin bậc thấp Sơn Phu Khai Hoang (Phó Đặng Hoàng Anh)
  const hoanganhSkins = window.SkinRegistry.getForCharacter('hoanganh');
  const sonPhu = hoanganhSkins.find((s) => s.id === 'sonphu');
  assert.ok(sonPhu, 'Phó Đặng Hoàng Anh có skin Sơn Phu Khai Hoang trong SkinRegistry');
  assert.strictEqual(sonPhu.rarity, 'default', 'Sơn Phu Khai Hoang thuộc bậc thấp (Phàm Phẩm / default)');
  assert.strictEqual(sonPhu.shopCurrency, 'gold', 'Sơn Phu Khai Hoang mở bán bằng Vàng');
  assert.strictEqual(sonPhu.shopPrice, 1200, 'Giá Sơn Phu Khai Hoang là 1200 Vàng');
  assert.strictEqual(
    window.SkinRegistry.resolveImage('hoanganh', 'sonphu'),
    'assets/images/characters/char_hoanganh_sonphu.png',
    'SkinRegistry.resolveImage trả đúng ảnh char_hoanganh_sonphu.png'
  );
  const sonPhuRuntime = window.SkinRegistry.getRuntimeStyle('hoanganh', 'sonphu');
  assert.ok(sonPhuRuntime && sonPhuRuntime.style && !sonPhuRuntime.trailProfile && !sonPhuRuntime.cinematic,
    'Sơn Phu Khai Hoang chỉ đổi ngoại hình (style), không thêm hiệu ứng kỹ năng hay cinematic riêng');
  window.saveManager.addGold(1500);
  const buySonPhu = window.saveManager.buyShopSkin('skin_hoanganh_sonphu', 'hoanganh', 'sonphu', 'gold', 1200);
  assert.strictEqual(buySonPhu.ok, true, 'Mua được skin Sơn Phu Khai Hoang bằng 1200 Vàng');
  assert.strictEqual(window.saveManager.isSkinUnlocked('hoanganh', 'sonphu'), true, 'Sau khi mua mở khóa vĩnh viễn Sơn Phu Khai Hoang');

  // Kiểm tra 4 skin bậc thấp bổ sung (dinhan, dunghai, giangmanh via Vàng Shop + danhthuan via Raid I)
  const lowTierSpecs = [
    { charId: 'dinhan', skinId: 'bachhac', img: 'assets/images/characters/char_dinhan_bachhac.png', shopPrice: 1200 },
    { charId: 'dunghai', skinId: 'truongbach', img: 'assets/images/characters/char_dunghai_truongbach.png', shopPrice: 1400 },
    { charId: 'giangmanh', skinId: 'macy', img: 'assets/images/characters/char_giangmanh_macy.png', shopPrice: 1500 },
    { charId: 'danhthuan', skinId: 'thudam', img: 'assets/images/characters/char_danhthuan_thudam.png', raidCost: 6 }
  ];
  for (const spec of lowTierSpecs) {
    const sk = window.SkinRegistry.getSkin(spec.charId, spec.skinId);
    assert.ok(sk && sk.id === spec.skinId, `Có skin ${spec.skinId} cho ${spec.charId}`);
    assert.strictEqual(sk.rarity, 'default', `Skin ${spec.skinId} thuộc bậc thấp (Phàm Phẩm / default)`);
    assert.strictEqual(window.SkinRegistry.resolveImage(spec.charId, spec.skinId), spec.img, `Ảnh ${spec.skinId} khớp`);
    const rt = window.SkinRegistry.getRuntimeStyle(spec.charId, spec.skinId);
    assert.ok(rt && rt.style && !rt.trailProfile && !rt.cinematic, `Skin ${spec.skinId} chỉ đổi ngoại hình, giữ nguyên hiệu ứng gốc`);
    assert.strictEqual(window.saveManager.isSkinUnlocked(spec.charId, spec.skinId), false, `Save mới chưa sở hữu ${spec.skinId}`);
    if (spec.shopPrice) {
      window.saveManager.addGold(spec.shopPrice);
      const res = window.saveManager.buyShopSkin(`skin_${spec.charId}_${spec.skinId}`, spec.charId, spec.skinId, 'gold', spec.shopPrice);
      assert.strictEqual(res.ok, true, `Mua ${spec.skinId} thành công bằng ${spec.shopPrice} Vàng`);
    } else if (spec.raidCost) {
      window.saveManager.addRaidMaterial('koi_jade', spec.raidCost);
      const res = window.saveManager.claimRaidSkinUnlock(spec.charId, spec.skinId, 'koi_jade', spec.raidCost);
      assert.strictEqual(res.ok, true, `Đổi ${spec.skinId} thành công bằng ${spec.raidCost} Lệnh Bài Cá Koi`);
    }
    assert.strictEqual(window.saveManager.isSkinUnlocked(spec.charId, spec.skinId), true, `Đã sở hữu ${spec.skinId} sau khi mở khóa`);
  }

  // Kiểm tra nâng cấp Ông Năm Chèo: Bao tay đầu cá sấu + 2 dạng Ulti (Thuyền Tam Bản & Sóng Thần Cá Sấu)
  const namCheoRt = window.SkinRegistry.getRuntimeStyle('bichlam', 'namcheo');
  assert.ok(namCheoRt && namCheoRt.style && namCheoRt.style.crocGauntlets === true,
    'Ông Năm Chèo được trang bị Bao Tay Đầu Cá Sấu (crocGauntlets: true)');
  assert.ok(namCheoRt && namCheoRt.cinematic && namCheoRt.cinematic.altTsunami && namCheoRt.cinematic.altTsunami.title.includes('SÓNG THẦN'),
    'Ông Năm Chèo có Dạng Ulti 2 Sóng Thần Cá Sấu (altTsunami)');
  assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/effects/namcheo_tsunami_croc.png')),
    'Tồn tại sprite ảnh Sóng Thần Cá Sấu (namcheo_tsunami_croc.png)');
  assert.ok(banner.every(skin => fs.existsSync(path.resolve(__dirname, '..', skin.image))), 'Bốn ô banner đều có ảnh');
  let bannerSave = new window.SaveManager();
  bannerSave.data = bannerSave.createDefaults();
  bannerSave.data.diamonds = 59;
  assert.strictEqual(bannerSave.rollSkinBanner().reason, 'insufficient_diamonds');
  assert.strictEqual(bannerSave.getDiamonds(), 59);
  assert.deepStrictEqual(bannerSave.data.shopPurchases, []);
  assert.strictEqual(bannerSave.setSkinEquipped('nghi', 'hoxam'), false);
  assert.strictEqual(bannerSave.buyShopSkin('skin_nghi_hoxam', 'nghi', 'hoxam', 'diamond', 60).reason, 'banner_only');
  assert.strictEqual(window.SaveManager.SKIN_BANNER_PITY, 100, 'Bảo hiểm Vòng Quay nâng lên 100 lượt');
  assert.strictEqual(window.SaveManager.SKIN_BANNER_EARLY_SKIN_CHANCE, 1, 'Tỉ lệ ra sớm trang phục trước 100 lượt là 1%');
  assert.strictEqual(window.SaveManager.SKIN_BANNER_REWARDS.reduce((s, r) => s + r.chance, 0), 100, 'Tổng tỉ lệ vòng quay đúng 100%');
  assert.ok(!window.SaveManager.SKIN_BANNER_REWARDS.some(r => r.label === 'Trượt lượt này'), 'Loại bỏ phần thưởng trượt, thay bằng phần thưởng xịn hơn');

  // Test 1% ra sớm trang phục trước lượt 100 và reset bộ đếm về 0
  bannerSave.data = bannerSave.createDefaults();
  bannerSave.data.diamonds = 600;
  bannerSave.data.skinBannerRolls = 15;
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.005; // 0.5% < 1% => ra sớm Skin
    const earlyRes = bannerSave.rollSkinBanner();
    assert.strictEqual(earlyRes.ok, true);
    assert.ok(earlyRes.skin && earlyRes.earlyDrop === true, 'Roll < 1% rơi trực tiếp trang phục sự kiện sớm');
    assert.strictEqual(bannerSave.data.skinBannerRolls, 0, 'Nhận skin sớm thì reset bộ đếm bảo hiểm về 0');

    // Test đủ 4 mốc bảo hiểm 100 lượt (400 lượt) & toàn bộ phần thưởng mới
    bannerSave.data = bannerSave.createDefaults();
    bannerSave.data.diamonds = 24060;
    const wins = new Set();
    const rewardSamples = [0.15, 0.45, 0.70, 0.85, 0.94, 0.985];
    const expectedLabels = ['+300 Vàng', '+500 Vàng', '+1,000 Vàng', '+20 Kim Cương', '+45 Kim Cương', '+100 Kim Cương'];
    const initialGold = bannerSave.getGold();
    let expectedDiamonds = 24060;
    for (let i = 1; i <= 400; i++) {
      Math.random = () => (i <= rewardSamples.length ? rewardSamples[i - 1] : 0.15);
      const result = bannerSave.rollSkinBanner();
      assert.ok(result.ok);
      assert.strictEqual(bannerSave.data.skinBannerRolls, i % 100);
      expectedDiamonds -= 60;
      if (i === 4) expectedDiamonds += 20;
      else if (i === 5) expectedDiamonds += 45;
      else if (i === 6) expectedDiamonds += 100;
      assert.strictEqual(bannerSave.getDiamonds(), expectedDiamonds);
      if (i % 100 === 0) {
        assert.ok(result.skin, `Lượt ${i} bảo đảm nhận trang phục`);
        wins.add(result.skin.id);
      } else {
        assert.strictEqual(result.skin, undefined);
        assert.strictEqual(result.reward, expectedLabels[i - 1] || '+300 Vàng');
      }
      if (i === 99) {
        bannerSave = new window.SaveManager();
        assert.strictEqual(bannerSave.data.skinBannerRolls, 99, 'Bảo hiểm 99/100 lưu qua lần tải lại');
        assert.strictEqual(bannerSave.getGold(), initialGold + 300 + 500 + 1000 + (99 - 6) * 300);
      }
    }
    assert.strictEqual(wins.size, 4, 'Bốn mốc bảo hiểm 100 lượt mở đủ bốn trang phục khác nhau');
    assert.strictEqual(bannerSave.rollSkinBanner().reason, 'complete');
    assert.strictEqual(bannerSave.getDiamonds(), expectedDiamonds, 'Quay khi đủ bộ không tốn Kim Cương');
  } finally {
    Math.random = originalRandom;
  }
  const reloadedBannerSave = new window.SaveManager();
  assert.ok(banner.every(skin => reloadedBannerSave.isSkinUnlocked(skin.charId, skin.id)), 'Phần thưởng được lưu khi tải lại');
  assert.strictEqual(reloadedBannerSave.getDiamonds(), 225);
  bannerSave.data = bannerSave.sanitize({ equippedSkins: { nghi: 'hoxam' }, diamonds: 60 });
  assert.ok(!bannerSave.isSkinUnlocked('nghi', 'hoxam'), 'Chỉ ghi trang phục đang mặc không tạo quyền sở hữu');
  assert.strictEqual(bannerSave.getEquippedSkin('nghi'), 'default');
  bannerSave.setSkinEquipped('nghi', 'default');
  assert.ok(!bannerSave.isSkinUnlocked('nghi', 'hoxam'), 'Đổi đồ không tự cấp trang phục banner');

  window.SkinRegistry.register('thienkhanh', {
    id: 'test_huyet_linh',
    name: 'Huyết Linh Tà Tôn',
    tier: window.SKIN_TIERS.thien.tier,
    shopSkin: true,
    shopCurrency: 'diamond',
    shopPrice: 220,
    image: 'assets/images/characters/char_thienkhanh.png'
  });
  const tkSkins = window.SkinRegistry.getForCharacter('thienkhanh');
  assert.strictEqual(tkSkins.length, 5, 'SkinRegistry.register tự thêm skin vào danh sách nhân vật (default, vovinam, thantrung, quydaxoa, test_huyet_linh)');
  assert.ok(window.SkinRegistry.getShopSkins().some((s) => s.id === 'test_huyet_linh'), 'Skin mới đăng ký tự động xuất hiện trong ShopSkins');

  // Kiểm chứng runtime skin styles đã tách hoàn toàn khỏi file nhân vật
  assert.ok(window.SkinRegistry.getRuntimeStyle('bichlam', 'namcheo').style.scarfColor === '#0ea5e9', 'SkinRegistry giữ runtime style Ông Năm Chèo');
  assert.ok(window.SkinRegistry.getRuntimeStyle('nghi', 'hoxam').style.tigerPelt === true, 'SkinRegistry giữ runtime style Hổ Xám Ngô Nhất Nghị');
  assert.ok(window.SkinRegistry.getRuntimeStyle('thienkhanh', 'vovinam').style.coinVeil === true, 'SkinRegistry giữ runtime style Vovinam Thiên Khánh');
  const bichlamSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/bichlam.js'), 'utf8');
  const thienkhanhSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/thienkhanh.js'), 'utf8');
  assert.ok(!bichlamSrc.includes('skinTrailProfiles:') && !bichlamSrc.includes('skinCinematics:'), 'bichlam.js không còn chứa block skinTrailProfiles/skinCinematics nội tuyến');
  assert.ok(!thienkhanhSrc.includes('vovinamSkin:'), 'thienkhanh.js không còn chứa block vovinamSkin nội tuyến');
  require('../js/entities/characters/characterRegistry.js');
  require('../js/entities/characters/bichlam.js');
  require('../js/entities/characters/thienkhanh.js');
  window.SkinRegistry.applyToCharacterRegistry();
  const appliedNamCheo = window.CharacterRegistry.getCustomSkinOverrides('bichlam', 'namcheo', {});
  const appliedTkVov = window.CharacterRegistry.getVovinamSkinOverrides('thienkhanh', {});
  assert.strictEqual(appliedNamCheo.scarfColor, '#0ea5e9', 'CharacterRegistry nhận đúng style namcheo qua SkinRegistry');
  assert.strictEqual(appliedTkVov.coinVeil, true, 'CharacterRegistry nhận đúng style Vovinam Thiên Khánh qua SkinRegistry');

  console.log('✓ TEST 1: Modular SkinRegistry passed');

  // 2. SoundEngine extension safety
  assert.strictEqual(typeof window.audioManager.registerTrack, 'function', 'SoundEngine.registerTrack exists');
  assert.strictEqual(typeof window.audioManager.playCoinSwordSlash, 'function', 'SoundEngine.playCoinSwordSlash exists');
  window.audioManager.playCoinSwordSlash();
  console.log('✓ TEST 2: SoundEngine extension safety passed');

  // 3. Server Auth, Cloud Save & Leaderboard API
  const tmpFile = path.join(os.tmpdir(), `vov_test_accounts_${Date.now()}.json`);
  const giftAdminKey = 'fixture-gift-admin-key-2026';
  const { server } = createOnlineServer(path.resolve(__dirname, '..'), { accountsFile: tmpFile, giftAdminKey });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  try {
    const reg = await httpRequest(port, 'POST', '/api/auth/register', {
      username: 'vovinam_pro',
      password: 'secret123',
      displayName: 'Nhất Nghị Pro',
      save: { gold: 900, diamonds: 50, currentStage: 6, completedStages: [1, 2, 3, 4], unlockedCharacters: ['nghi', 'bichlam'] }
    });
    assert.strictEqual(reg.status, 201);
    assert.strictEqual(reg.data.ok, true);
    assert.ok(reg.data.token, 'JWT/HMAC token returned on register');

    const storedRaw = fs.readFileSync(tmpFile, 'utf8');
    assert.ok(!storedRaw.includes('secret123'), 'Mật khẩu được băm scrypt, không lưu dạng rõ trong file JSON');

    const dup = await httpRequest(port, 'POST', '/api/auth/register', { username: 'vovinam_pro', password: 'secret123' });
    assert.strictEqual(dup.status, 409, 'Trùng tên đăng ký trả 409');

    const badLogin = await httpRequest(port, 'POST', '/api/auth/login', { username: 'vovinam_pro', password: 'wrong' });
    assert.strictEqual(badLogin.status, 401, 'Sai mật khẩu trả 401');

    const unknownLogin = await httpRequest(port, 'POST', '/api/auth/login', { username: 'chua_ton_tai', password: 'abc' });
    assert.strictEqual(unknownLogin.status, 401);
    assert.strictEqual(unknownLogin.data.userNotFound, true, 'Tài khoản chưa tồn tại trả về userNotFound: true');

    const goodLogin = await httpRequest(port, 'POST', '/api/auth/login', { username: 'vovinam_pro', password: 'secret123' });
    assert.strictEqual(goodLogin.status, 200);
    assert.strictEqual(goodLogin.data.save.gold, 900, 'Login khôi phục đúng save từ Cloud');

    const savedRes = await httpRequest(port, 'POST', '/api/auth/save', {
      save: { gold: 1500, diamonds: 80, currentStage: 12, completedStages: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11], unlockedCharacters: ['nghi', 'bichlam', 'thienkhanh'] }
    }, goodLogin.data.token);
    assert.strictEqual(savedRes.status, 200);
    assert.strictEqual(savedRes.data.user.currentStage, 12);

    const invalidSave = await httpRequest(port, 'POST', '/api/auth/save', {
      save: { currentStage: 22, gold: -5, completedStages: [1, 1] }
    }, goodLogin.data.token);
    assert.strictEqual(invalidSave.status, 400);

    const whitelistedSave = await httpRequest(port, 'POST', '/api/auth/register', {
      username: 'z_save_catalog_fixture', password: 'secret123',
      save: { currentStage: 21, completedStages: [21], unlockedCharacters: ['nghi', 'unknown_fighter'],
        shopPurchases: ['namcheo', 'skin_nghi_hoxam', 'unknown_skin'], endings: ['huyetchien', 'unknown_ending'] }
    });
    assert.strictEqual(whitelistedSave.status, 201);
    assert.strictEqual(whitelistedSave.data.save.currentStage, 1);
    assert.deepStrictEqual(whitelistedSave.data.save.unlockedCharacters, ['nghi']);
    assert.deepStrictEqual(whitelistedSave.data.save.shopPurchases, ['namcheo', 'skin_nghi_hoxam']);
    assert.deepStrictEqual(whitelistedSave.data.save.endings, ['huyetchien']);

    const winRes = await httpRequest(port, 'POST', '/api/auth/pvp-win', { won: true }, goodLogin.data.token);
    assert.strictEqual(winRes.status, 200);
    assert.strictEqual(winRes.data.user.pvpWins, 0, 'API đồng bộ không ghi thắng theo dữ liệu client');

    const lbRes = await httpRequest(port, 'GET', '/api/auth/leaderboard');
    assert.strictEqual(lbRes.status, 200);
    assert.strictEqual(lbRes.data.leaderboard[0].username, 'vovinam_pro');
    assert.strictEqual(lbRes.data.leaderboard[0].pvpWins, 0);
    console.log('✓ TEST 3: Account Auth, Scrypt Hashing, Cloud Save & Leaderboard API passed');

    const friendsPath = '/api/auth/friends';
    const friend = await httpRequest(port, 'POST', '/api/auth/register', {
      username: 'dong_mon', password: 'secret123', displayName: 'Đồng Môn'
    });
    assert.strictEqual(friend.status, 201);
    const friendRequest = (token, username, action) => httpRequest(port, 'POST', friendsPath, { username, action }, token);
    const myToken = goodLogin.data.token;
    const theirToken = friend.data.token;
    assert.strictEqual((await httpRequest(port, 'GET', friendsPath)).status, 401);
    assert.strictEqual((await friendRequest(myToken, 'vovinam_pro', 'send')).status, 400);
    const sent = await friendRequest(myToken, 'Dong Mon', 'send');
    assert.deepStrictEqual(sent.data.links, [{ username: 'dong_mon', displayName: 'Đồng Môn', state: 'outgoing' }]);
    const received = await httpRequest(port, 'GET', friendsPath, null, theirToken);
    assert.deepStrictEqual(received.data.links, [{ username: 'vovinam_pro', displayName: 'Nhất Nghị Pro', state: 'incoming' }]);
    assert.strictEqual((await friendRequest(myToken, 'dong_mon', 'accept')).status, 409);
    assert.strictEqual((await friendRequest(theirToken, 'vovinam_pro', 'decline')).status, 200);
    assert.strictEqual((await friendRequest(myToken, 'dong_mon', 'send')).status, 200);
    assert.strictEqual((await friendRequest(myToken, 'dong_mon', 'cancel')).status, 200);
    assert.strictEqual((await friendRequest(myToken, 'dong_mon', 'send')).status, 200);
    assert.strictEqual((await friendRequest(theirToken, 'vovinam_pro', 'accept')).data.links[0].state, 'friend');
    assert.strictEqual((await httpRequest(port, 'GET', friendsPath, null, myToken)).data.links[0].state, 'friend');
    const accountsOnDisk = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));
    assert.strictEqual(accountsOnDisk.vovinam_pro.friendLinks.dong_mon, 'friend');
    assert.strictEqual(accountsOnDisk.dong_mon.friendLinks.vovinam_pro, 'friend');
    assert.strictEqual((await friendRequest(myToken, 'dong_mon', 'remove')).status, 200);
    assert.deepStrictEqual((await httpRequest(port, 'GET', friendsPath, null, theirToken)).data.links, []);
    console.log('✓ Đồng môn: xác thực, gửi, thu hồi, từ chối, chấp nhận, lưu và hủy kết bạn');

    const adminPath = '/api/admin/gift-codes';
    const redeemPath = '/api/auth/gift-code';
    const newCode = (code, limit, enabled = true, rewards = { gold: 125, diamonds: 12, characters: ['vinhtam'], skins: ['skin_nghi_hoxam'] }) =>
      httpRequest(port, 'POST', adminPath, { code, limit, enabled, rewards }, giftAdminKey);
    const getSave = token => httpRequest(port, 'GET', '/api/auth/me', null, token).then(response => response.data);
    const redeem = (code, token, baseUpdatedAt) => httpRequest(port, 'POST', redeemPath, { code, baseUpdatedAt }, token);
    assert.strictEqual((await httpRequest(port, 'GET', adminPath, null, myToken)).status, 403);
    assert.strictEqual((await newCode('INVALID-ITEM', null, true, { skins: ['missing'] })).status, 400);
    assert.strictEqual((await newCode('FIRST-ONLY', 1)).status, 200);
    assert.strictEqual((await httpRequest(port, 'POST', redeemPath, { code: 'FIRST-ONLY' })).status, 401);
    const myBeforeGift = await getSave(myToken);
    const theirBeforeGift = await getSave(theirToken);
    const attempt = await Promise.all([
      redeem(' first-only ', myToken, myBeforeGift.serverUpdatedAt), redeem('FIRST-ONLY', theirToken, theirBeforeGift.serverUpdatedAt)
    ]);
    assert.deepStrictEqual(attempt.map(response => response.status).sort(), [200, 409]);
    const winnerIndex = attempt.findIndex(response => response.status === 200);
    const winnerToken = [myToken, theirToken][winnerIndex];
    const beforeGift = [myBeforeGift, theirBeforeGift][winnerIndex];
    const granted = attempt[winnerIndex].data;
    assert.strictEqual(granted.save.gold, (beforeGift.save?.gold ?? 600) + 125);
    assert.strictEqual(granted.save.diamonds, (beforeGift.save?.diamonds ?? 25) + 12);
    assert.ok(granted.save.unlockedCharacters.includes('vinhtam'));
    assert.ok(granted.save.shopPurchases.includes('skin_nghi_hoxam'));
    assert.strictEqual((await redeem('FIRST-ONLY', winnerToken, granted.serverUpdatedAt)).status, 409);
    const stale = await httpRequest(port, 'POST', '/api/auth/save', {
      force: true, save: beforeGift.save || { gold: 600 }, baseUpdatedAt: beforeGift.serverUpdatedAt
    }, winnerToken);
    assert.strictEqual(stale.status, 409);
    assert.strictEqual(stale.data.giftConflict, true);
    assert.strictEqual(stale.data.save.diamonds, granted.save.diamonds);
    assert.strictEqual((await newCode('FOR-EVERYONE', null, false)).status, 200);
    assert.strictEqual((await redeem('FOR-EVERYONE', myToken, (await getSave(myToken)).serverUpdatedAt)).status, 404);
    assert.strictEqual((await newCode('FOR-EVERYONE', null)).status, 200);
    for (const token of [myToken, theirToken]) {
      const response = await redeem('FOR-EVERYONE', token, (await getSave(token)).serverUpdatedAt);
      assert.strictEqual(response.status, 200);
      assert.strictEqual((await redeem('FOR-EVERYONE', token, response.data.serverUpdatedAt)).status, 409);
    }
    const storedGifts = JSON.parse(fs.readFileSync(tmpFile, 'utf8'))['@giftCodes'];
    assert.strictEqual(storedGifts['FIRST-ONLY'].redeemed.length, 1);
    assert.strictEqual(storedGifts['FOR-EVERYONE'].redeemed.length, 2);

    // Gift code with Raid hero, new skin & raidMaterials
    const raidGift = await newCode('RAID-2026', null, true, {
      gold: 0,
      diamonds: 0,
      characters: ['danhthuan'],
      skins: ['skin_hoanganh_sonphu'],
      raidMaterials: { koi_jade: 12, crimson_core: 5 }
    });
    assert.strictEqual(raidGift.status, 200, 'Tạo Gift Code gồm tướng Raid, skin Sơn Phu và nguyên liệu Raid thành công');
    assert.ok(raidGift.data.catalog.skins.some(([id]) => id === 'skin_danhthuan_thudam'), 'Catalog Gift Code đã cập nhật đủ 12 skin');
    const raidRedeem = await redeem('RAID-2026', myToken, (await getSave(myToken)).serverUpdatedAt);
    assert.strictEqual(raidRedeem.status, 200);
    assert.ok(raidRedeem.data.save.unlockedCharacters.includes('danhthuan'));
    assert.ok(raidRedeem.data.save.shopPurchases.includes('skin_hoanganh_sonphu'));
    assert.strictEqual(raidRedeem.data.save.raidMaterials.koi_jade, 12);
    assert.strictEqual(raidRedeem.data.save.raidMaterials.crimson_core, 5);
    console.log('✓ Gift Code: khóa quản trị, cấu hình thưởng (gồm tướng Raid, skin mới & NL Raid), tranh lượt và lưu chống ghi đè');

    // 4. InputManager input-typing protection & AccountManager gate auto-register
    const winHandlers = {};
    const origAddEvent = global.window.addEventListener;
    global.window.addEventListener = (type, fn) => {
      (winHandlers[type] = winHandlers[type] || []).push(fn);
    };
    require('../js/core/input.js');
    global.window.addEventListener = origAddEvent;

    const origGetByIdPre = global.document.getElementById;
    let fakeGateOpen = false;
    global.document.getElementById = (id) => {
      if (id === 'login-gate-overlay') {
        return { classList: { contains: (c) => c === 'hidden' && !fakeGateOpen } };
      }
      return makeStub();
    };
    try {
      assert.ok(winHandlers.keydown && winHandlers.keydown.length > 0, 'InputManager registered keydown listener');
      for (const code of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ArrowLeft']) {
        let prevented = false;
        const ev = {
          code,
          target: { tagName: 'INPUT' },
          preventDefault: () => { prevented = true; }
        };
        winHandlers.keydown.forEach((fn) => fn(ev));
        assert.strictEqual(prevented, false, `InputManager không gọi preventDefault khi đang gõ ${code} trong <input>`);
        assert.ok(!window.input.keys[code], `InputManager không giữ trạng thái phím ${code} khi đang gõ trong <input>`);
      }

      // Khi cổng đăng nhập đang mở nhưng người chơi không focus ô nhập liệu (ví dụ vào trận / cắt cảnh Space), phím không bị chặn toàn cục
      fakeGateOpen = true;
      winHandlers.keydown.forEach((fn) => fn({ code: 'Space', target: { tagName: 'BODY' }, preventDefault() {} }));
      assert.strictEqual(window.input.keys['Space'], true, 'InputManager không khóa Space trên BODY khi không focus vào ô nhập liệu');
      winHandlers.keyup.forEach((fn) => fn({ code: 'Space', target: { tagName: 'BODY' } }));

      // Khi đang focus vào ô nhập liệu trong login gate, InputManager vẫn chặn phím trò chơi
      let inputPrevented = false;
      winHandlers.keydown.forEach((fn) => fn({ code: 'KeyD', target: { tagName: 'INPUT' }, preventDefault() { inputPrevented = true; } }));
      assert.strictEqual(inputPrevented, false);
      assert.ok(!window.input.keys['KeyD'], 'InputManager chặn KeyD khi đang focus vào ô input trong login gate');
      fakeGateOpen = false;

      // Khi đã vào game (không focus input, cổng đăng nhập đã ẩn), InputManager vẫn nhận KeyA bình thường
      winHandlers.keydown.forEach((fn) => fn({ code: 'KeyA', target: { tagName: 'BODY' }, preventDefault() {} }));
      assert.strictEqual(window.input.keys['KeyA'], true, 'InputManager vẫn nhận KeyA khi không focus input');
      winHandlers.keyup.forEach((fn) => fn({ code: 'KeyA', target: { tagName: 'BODY' } }));
    } finally {
      global.document.getElementById = origGetByIdPre;
    }

    // Kiểm tra normalizeUsername & auto-register khi bấm Đăng nhập với tài khoản mới
    assert.strictEqual(window.accountManager.normalizeUsername('Nguyễn Văn A'), 'nguyen_van_a', 'normalizeUsername bỏ dấu & đổi khoảng trắng thành _');

    const domEls = {};
    const makeDomEl = (id) => {
      const listeners = {};
      const el = {
        id,
        value: '',
        textContent: '',
        innerHTML: '',
        listeners,
        classList: {
          set: new Set(),
          add(c) { this.set.add(c); },
          remove(c) { this.set.delete(c); },
          toggle(c, force) {
            if (force === true) this.set.add(c);
            else if (force === false) this.set.delete(c);
            else if (this.set.has(c)) this.set.delete(c);
            else this.set.add(c);
          },
          contains(c) { return this.set.has(c); }
        },
        addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
        querySelector: () => makeStub(),
        querySelectorAll: () => []
      };
      domEls[id] = el;
      return el;
    };
    ['gate-username', 'gate-password', 'gate-displayname', 'btn-gate-login', 'gate-auth-feedback', 'login-gate-overlay'].forEach(makeDomEl);
    const origGetById = global.document.getElementById;
    global.document.getElementById = (id) => domEls[id] || makeStub();
    global.window.location = { protocol: 'http:', origin: `http://127.0.0.1:${port}` };
    global.fetch = async (url, init = {}) => {
      const parsed = new URL(url);
      const bodyObj = init.body ? JSON.parse(init.body) : null;
      const tokenHeader = init.headers && init.headers.Authorization ? init.headers.Authorization.replace(/^Bearer\s+/, '') : null;
      const r = await httpRequest(port, init.method || 'GET', parsed.pathname, bodyObj, tokenHeader);
      return { status: r.status, json: async () => r.data };
    };

    try {
      const am = new window.AccountManager();
      am._saveSession(null, null);
      am.bindUI();
      domEls['gate-username'].value = 'New Gate User';
      domEls['gate-password'].value = 'pass123';
      domEls['gate-displayname'].value = 'Cao Thủ A D';
      await domEls['btn-gate-login'].listeners.click[0]();
      assert.strictEqual(am.isLoggedIn(), true, 'Bấm Đăng nhập với tài khoản mới tự động đăng ký & đăng nhập');
      assert.strictEqual(am.user.username, 'new_gate_user', 'Username được chuẩn hóa chính xác');
      assert.strictEqual(domEls['login-gate-overlay'].classList.contains('hidden'), true, 'Cổng đăng nhập tự đóng sau khi đăng nhập');

      // Static 404 HTML fallback (e.g. Vercel without Cloud server) must fall back to local account creation cleanly
      global.fetch = async () => ({ status: 404, text: async () => '<html><body>404 Not Found</body></html>' });
      const amStatic = new window.AccountManager();
      amStatic._saveSession(null, null);
      const staticReg = await amStatic.register('vercel_player_1', '123456', 'Võ Sĩ Vercel');
      assert.strictEqual(staticReg.ok, true, 'Đăng ký trên static host trả HTTP 404 vẫn tạo tài khoản nội bộ thành công');
      assert.strictEqual(staticReg.local, true);
      const staticLogin = await amStatic.login('vercel_player_1', '123456');
      assert.strictEqual(staticLogin.ok, true, 'Đăng nhập lại bằng tài khoản nội bộ thành công');
    } finally {
      global.document.getElementById = origGetById;
      delete global.window.location;
      delete global.fetch;
    }

    const indexSrc = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    assert.ok(!indexSrc.includes('id="btn-gate-guest"'), 'Đã bỏ nút Chơi Ngay (Khách), bắt buộc đăng nhập');
    assert.ok(!indexSrc.includes('id="online-server-config-bar"'), 'Đã bỏ thanh Máy chủ WebSocket khỏi sảnh Online');
    assert.ok(!indexSrc.includes('class="online-web-share-bar"'), 'Đã bỏ thanh WEB SERVER LIVE khỏi footer sảnh Online');
    assert.ok(indexSrc.includes('id="btn-gate-tab-login"') && indexSrc.includes('id="btn-gate-tab-register"'), 'Cổng đăng nhập có tab Đăng Nhập / Đăng Ký Mới chuyên nghiệp');

    // TEST 5: Skin Chí Tôn Phẩm Thuồng Luồng (Phó Văn Anh) — Registry, Runtime Style & 3-Phase Transformation Ult
    const tlSkin = window.SkinRegistry.getSkin('vananh', 'thuongluong');
    assert.ok(tlSkin && tlSkin.id === 'thuongluong' && tlSkin.styleKey === 'vananh_thuongluong', 'SkinRegistry đăng ký thành công skin thuongluong cho vananh');
    assert.ok(tlSkin.bannerOrder && !tlSkin.shopSkin, 'Thuồng Luồng nhận từ banner, không bán lẻ');
    assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/characters/char_vananh_thuongluong.png')), 'Ảnh chân dung char_vananh_thuongluong.png tồn tại trong assets');
    const tlRuntime = window.SkinRegistry.getRuntimeStyle('vananh', 'thuongluong');
    assert.ok(tlRuntime && tlRuntime.style && tlRuntime.style.serpentSuit && tlRuntime.style.serpentTail && tlRuntime.style.serpentSpines, 'Runtime style Thuồng Luồng có đầy đủ bộ đồ vảy, đuôi và vây đỏ');
    const gameBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameBase.js'), 'utf8');
    const gameSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/game.js'), 'utf8');
    const vananhSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/vananh.js'), 'utf8');
    assert.ok(vananhSrc.includes('hitEnemy(target, 15, 0, false)'), 'Pha 1 Ulti Thuồng Luồng dùng knockback = 0');
    assert.ok(gameBaseSrc.includes('isThuongLuongPassThrough'), 'GameBase bỏ qua giãn cách thân người khi Thuồng Luồng lao xuyên qua');
    assert.ok(gameSrc.includes('tlUltSelf') && gameSrc.includes('tlUltPeer'), 'PvP Game bỏ qua giãn cách thân người khi Thuồng Luồng lao xuyên qua');

    // TEST 7: Skin Chí Tôn Phẩm Ngư Tinh (Phó Tiến Đăng) — Registry, Runtime Style & Non-P2W Parity
    const ntSkin = window.SkinRegistry.getSkin('tiendang', 'ngutinh');
    assert.ok(ntSkin && ntSkin.id === 'ngutinh' && ntSkin.styleKey === 'tiendang_ngutinh', 'SkinRegistry đăng ký thành công skin ngutinh cho tiendang');
    assert.ok(ntSkin.bannerOrder && !ntSkin.shopSkin, 'Ngư Tinh nhận từ banner, không bán lẻ');
    assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/images/characters/char_tiendang_ngutinh.png')), 'Ảnh chân dung char_tiendang_ngutinh.png tồn tại trong assets');
    const ntRuntime = window.SkinRegistry.getRuntimeStyle('tiendang', 'ngutinh');
    assert.ok(ntRuntime && ntRuntime.style && ntRuntime.style.nguTinhSuit && ntRuntime.style.nguTinhTail && ntRuntime.style.nguTinhFin && ntRuntime.style.nguTinhTalisman, 'Runtime style Ngư Tinh có đầy đủ vảy bạc, đuôi xương, vây tím & bùa cổ');
    const tiendangSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/tiendang.js'), 'utf8');
    const effectsSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/effects.js'), 'utf8');
    assert.ok(tiendangSrc.includes('isNguTinhSkin') && tiendangSrc.includes('createNguTinhSkyDrop') && tiendangSrc.includes('emergeTriggered = true') && tiendangSrc.includes('createNguTinhFangsBite') && tiendangSrc.includes('hitEnemy(target, 42, 5, false)') && tiendangSrc.includes('hitEnemy(e, 175, 18, true)'), 'Skin Ngư Tinh rơi 1 lần chìm đất -> kết thúc I trồi lên cắn rồi bay lên trời biến mất (42/175 dmg)');
    assert.ok(effectsSrc.includes("sf.kind === 'ngutinh_sky_drop'") && effectsSrc.includes("sf.kind === 'ngutinh_fangs'") && effectsSrc.includes("sf.kind === 'ngutinh_seal'") && effectsSrc.includes("sf.kind === 'ngutinh_spines'"), 'Effects có đủ 4 VFX Ngư Tinh độc quyền');

    // TEST 8: Phân bậc lại toàn bộ Skin (Tím/Vàng/Đỏ) & Nâng cấp Thần Trùng (Thiên Khánh)
    const dogSk = window.SkinRegistry.getSkin('huavudai', 'chodoinon');
    const tigerSk = window.SkinRegistry.getSkin('nghi', 'hoxam');
    const crowSk = window.SkinRegistry.getSkin('thienkhanh', 'thantrung');
    const fishSk = window.SkinRegistry.getSkin('tiendang', 'ngutinh');
    const boatSk = window.SkinRegistry.getSkin('bichlam', 'namcheo');
    const dragonSk = window.SkinRegistry.getSkin('vananh', 'thuongluong');
    assert.ok(dogSk.rarity === 'epic' && crowSk.rarity === 'epic', 'Chó Đội Nón & Thần Trùng phân hạng Địa Phẩm (Tím)');
    assert.ok(tigerSk.rarity === 'legendary' && fishSk.rarity === 'legendary', 'Hổ Xám & Ngư Tinh phân hạng Thần Phẩm (Vàng)');
    assert.ok(boatSk.rarity === 'mythic' && dragonSk.rarity === 'mythic', 'Ông Năm Chèo & Thuồng Luồng phân hạng Chí Tôn Phẩm (Đỏ)');
    const crowRuntime = window.SkinRegistry.getRuntimeStyle('thienkhanh', 'thantrung');
    assert.ok(crowRuntime && crowRuntime.style && crowRuntime.style.thanTrungFeathers && crowRuntime.style.thanTrungCrowFamiliar, 'Skin Thần Trùng nâng cấp có lông quạ & Linh Quạ hộ vệ sau vai');
    const thienKhanhSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/thienkhanh.js'), 'utf8');
    assert.ok(thienKhanhSrc.includes('createThanTrungCursedMoon') && thienKhanhSrc.includes('createThanTrungCrowFlock') && thienKhanhSrc.includes('hitEnemy(target, isPvpOnlineMatch() ? 64 : 82, 10, false)'), 'Thần Trùng nâng cấp dùng Hắc Nguyệt & Đàn Quạ Đen, giữ đúng thông số sát thương Thiên Khánh gốc');

    // TEST 9: Võ Đường dọn sạch linh vật triệu hồi & hiệu ứng tồn đọng khi đổi tướng / reset [R]
    const playerBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/player/playerBase.js'), 'utf8');
    const trainingModesSrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/training/trainingModes.js'), 'utf8');
    const trainingBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/training/trainingManagerBase.js'), 'utf8');
    assert.ok(playerBaseSrc.includes('f.life = 0') && effectsSrc.includes('sp._staleWatch'), 'Linh vật cũ tự thu hồi khi đổi tướng hoặc ngưng cập nhật');
    assert.ok(trainingModesSrc.includes('clearCombatEffects') && trainingBaseSrc.includes('clearCombatEffects'), 'Đổi tướng và Reset [R] trong Võ Đường dọn sạch hiệu ứng cũ');

    // TEST 10: Thiên Khánh — Skin Chí Tôn Quỷ Dạ Xoa (Mặt nạ, Katana, 3 VFX Quỷ & Ulti Cutscene Tra Kiếm kích nổ)
    const oniSk = window.SkinRegistry.getSkin('thienkhanh', 'quydaxoa');
    assert.ok(oniSk && oniSk.rarity === 'mythic' && oniSk.image === 'assets/images/characters/char_thienkhanh_quydaxoa.png', 'Skin Quỷ Dạ Xoa phân hạng Chí Tôn Phẩm (Đỏ) & có ảnh riêng');
    const oniRuntime = window.SkinRegistry.getRuntimeStyle('thienkhanh', 'quydaxoa');
    assert.ok(oniRuntime && oniRuntime.style && oniRuntime.style.oniMask && oniRuntime.style.oniArmor && oniRuntime.style.weapon === 'oni_katana', 'Quỷ Dạ Xoa có mặt nạ Dạ Xoa, giáp Samurai Đỏ-Vàng & Katana');
    assert.ok(oniRuntime.cinematic && oniRuntime.cinematic.style === 'oni_demon', 'Quỷ Dạ Xoa dùng Cutscene riêng style oni_demon');
    assert.ok(effectsSrc.includes('createOniDemonUppercutHand') && effectsSrc.includes('createOniDemonPushHand') && effectsSrc.includes('createOniDemonAerialSlash') && effectsSrc.includes('createOniPinnedSlash') && effectsSrc.includes('detonateOniPinnedSlashes') && effectsSrc.includes("c.style === 'oni_demon'"), 'Effects có đủ 3 VFX Quỷ Thủ/Không Trảm, nhát chém ghim nổ & Cutscene code Quỷ Dạ Xoa');
    assert.ok(effectsSrc.includes('createOniKatanaSmear') && effectsSrc.includes('createOniJudgmentBarrage') && effectsSrc.includes('oni_uppercut_fist.png') && effectsSrc.includes('oni_push_palm.png') && effectsSrc.includes('nga_quy_fiend.png'), 'Quỷ Dạ Xoa có hiệu ứng chém Trắng+Đỏ, bão hàng chục vết chém, sprite nắm đấm/bàn tay & Ngạ Quỷ');
    assert.ok(thienKhanhSrc.includes('isQuyDaXoaSkin') && thienKhanhSrc.includes('detonateOniPinnedSlashes') && thienKhanhSrc.includes('createOniJudgmentBarrage') && thienKhanhSrc.includes("'ngaquy'") && !thienKhanhSrc.includes('<= (isOni ? 440 : 280)') && !thienKhanhSrc.includes('_oniPendingDmg'), 'Thiên Khánh Quỷ Dạ Xoa giữ chuẩn 100% Non-P2W (tầm 280 & sát thương y hệt bản gốc), có dáng Samurai điềm tĩnh, Ngạ Quỷ & bão chém Trắng+Đỏ khi tra kiếm');

    // TEST 10B: Phó Văn Anh — Skin Chí Tôn Siêu Trộm Ánh Trăng (Mũ chóp cao, Kính đơn tròng, Súng Bài, Cánh Lượn, Thành Phố Đêm & Chiến Thắng Bắn Móc)
    const phantomSk = window.SkinRegistry.getSkin('vananh', 'sieutrom');
    assert.ok(phantomSk && phantomSk.rarity === 'mythic' && phantomSk.shopSkin === true && phantomSk.shopPrice === 4000 && phantomSk.image === 'assets/images/characters/char_vananh_sieutrom.jpg', 'Skin Siêu Trộm Ánh Trăng phân hạng Chí Tôn (Đỏ), bán 4000 Kim Cương & có ảnh riêng');
    const phantomRuntime = window.SkinRegistry.getRuntimeStyle('vananh', 'sieutrom');
    assert.ok(phantomRuntime && phantomRuntime.style && phantomRuntime.style.phantomTopHat && phantomRuntime.style.phantomMonocle && phantomRuntime.style.phantomCardGun && phantomRuntime.style.phantomCape, 'Siêu Trộm Ánh Trăng đủ mũ chóp cao, kính đơn tròng, súng bắn bài & áo choàng/cánh lượn');
    const vanAnhSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/vananh.js'), 'utf8');
    assert.ok(vanAnhSrc.includes('isSieuTromSkin') && vanAnhSrc.includes('victory_sieutrom') && vanAnhSrc.includes('triggerPhantomMoonCity') && vanAnhSrc.includes('createPhantomCardFan') && vanAnhSrc.includes('createPhantomDoveBurst') && vanAnhSrc.includes('createPhantomGrappleLine'), 'Phó Văn Anh Siêu Trộm có đủ chiêu ảo thuật J/K/W+J/W+K/Space+K, Ulti thành phố đêm & chiến thắng bắn móc bung cánh lượn');

    // TEST 11: Giao diện Mobile Responsive & Ẩn/Hiện Touch Controls thông minh
    const indexHtmlSrc = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    const mainJsSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/main.js'), 'utf8');
    const mobileCssSrc = fs.readFileSync(path.resolve(__dirname, '../css/mobile.css'), 'utf8');
    assert.ok(indexHtmlSrc.includes('css/mobile.css') && fs.existsSync(path.resolve(__dirname, '../css/mobile.css')), 'index.html nạp stylesheet css/mobile.css dành riêng cho giao diện di động');
    assert.ok(mainJsSrc.includes('syncTouchControlsVisibility') && mainJsSrc.includes('.modal-overlay:not(.hidden)'), 'Touch controls tự động ẩn ở mọi Modal, Login, Menu, Char Select & Võ Đường');
    assert.ok(mobileCssSrc.includes('.modal-card') && mobileCssSrc.includes('.cs-view-toggle-btn') && mobileCssSrc.includes('.menu-top-bar') && mobileCssSrc.includes('#game-wrapper'), 'mobile.css tối ưu tràn viền, menu top-bar, chọn tướng, HUD chiến đấu & tất cả modal');
    const giftAdminJsSrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/giftAdmin.js'), 'utf8');
    const accountJsSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/account.js'), 'utf8');
    assert.ok(mainJsSrc.includes("bind('btn-nav-friends'") && accountJsSrc.includes('openFriendsModal') && accountJsSrc.includes('loadFriendsUI'), 'Nút Đồng môn & modal bạn bè được kết nối đầy đủ');
    assert.ok(giftAdminJsSrc.includes('vovinam-huyet-chien-gia-toc.onrender.com') && giftAdminJsSrc.includes('raid-materials'), 'Trang Gift Admin hỗ trợ API Cloud Render & Nguyên liệu Raid');

    // TEST 6: AccountManager Local Mirror & Auto-Recovery when Cloud Server wipes accounts.json (Render redeploy)
    {
      const amRec = new window.AccountManager();
      const richSave = {
        completedStages: [1, 2, 3, 4, 5],
        currentStage: 6,
        unlockedCharacters: ['nghi', 'bichlam', 'vananh'],
        shopPurchases: ['vananh'],
        gold: 4200,
        diamonds: 180
      };
      amRec._mirrorAccountToLocal('old_hero_99', 'Cao Thủ Cũ', richSave, { pvpWins: 7, pvpMatches: 10 }, 'secret123');
      let registeredSavePayload = null;
      const prevFetch = global.fetch;
      const prevLoc = global.window.location;
      global.window.location = { protocol: 'http:', origin: 'http://127.0.0.1:9999' };
      global.fetch = async (url, init = {}) => {
        if (String(url).includes('/api/auth/login')) {
          return { status: 401, text: async () => JSON.stringify({ ok: false, userNotFound: true, error: 'Tài khoản chưa tồn tại!' }) };
        }
        if (String(url).includes('/api/auth/register')) {
          const body = JSON.parse(init.body || '{}');
          registeredSavePayload = body.save;
          return { status: 201, text: async () => JSON.stringify({ ok: true, token: 'tok_restored', user: { username: body.username, displayName: body.displayName }, save: body.save }) };
        }
        return { status: 200, text: async () => JSON.stringify({ ok: true }) };
      };
      try {
        const loginRes = await amRec.login('old_hero_99', 'secret123', { silentError: true });
        assert.ok(loginRes && loginRes.userNotFound && loginRes.localBackup && loginRes.localBackup.save, 'Login trả về localBackup khi Cloud mất data sau redeploy');
        const regRes = await amRec.register('old_hero_99', 'secret123', loginRes.localBackup.displayName, { silentError: true, restoredSave: loginRes.localBackup.save });
        assert.strictEqual(regRes.ok, true, 'Tự đăng ký lại lên Cloud thành công với bản sao lưu cục bộ');
        assert.deepStrictEqual(registeredSavePayload.completedStages, [1, 2, 3, 4, 5], 'Tiến trình 5 màn cũ được đẩy ngược lên Cloud nguyên vẹn');
        assert.strictEqual(registeredSavePayload.gold, 4200, 'Vàng cũ được khôi phục nguyên vẹn');
      } finally {
        global.fetch = prevFetch;
        if (prevLoc === undefined) delete global.window.location;
        else global.window.location = prevLoc;
      }
    }

    console.log('✓ TEST 4, 5 & 6: Auth gate, Thuong Luong skin & Account Local Mirror auto-recovery passed');

    // TEST 12: SaveManager.sanitize chỉ cho phép ID võ sĩ hợp lệ từ shopPurchases vào unlockedCharacters
    {
      const smSan = window.saveManager;
      const cleaned = smSan.sanitize({
        unlockedCharacters: ['nghi'],
        shopPurchases: ['skin_nghi_hoxam', 'namcheo', 'vananh', 'future_item_vip', 'corrupt_string_123']
      });
      assert.strictEqual(cleaned.unlockedCharacters.includes('vananh'), true, 'shopPurchases hợp lệ ("vananh") mở khóa đúng nhân vật');
      assert.strictEqual(cleaned.unlockedCharacters.includes('namcheo'), false, 'Skin "namcheo" không bị đẩy vào unlockedCharacters');
      assert.strictEqual(cleaned.unlockedCharacters.includes('future_item_vip'), false, 'Vật phẩm shop lạ không tự ý mở khóa nhân vật');
      assert.strictEqual(cleaned.unlockedCharacters.includes('corrupt_string_123'), false, 'Chuỗi hỏng không tự ý mở khóa nhân vật');
      console.log('✓ TEST 12: SaveManager.sanitize strict character whitelist passed');
    }

    // TEST 13: refreshSession() khôi phục save từ Cloud sau ensureCleanResetOnce() & chặn ghi đè trước khi hydrate
    {
      const prevSmData = window.saveManager.data;
      const prevCleanFlag = window.saveManager.didCleanReset;
      const prevFetch = global.fetch;
      const prevLoc = global.window.location;
      const savedSaves = [];
      try {
        // Giả lập local bị dọn sạch về mặc định nhưng vẫn còn auth token trong localStorage
        window.saveManager.data = window.saveManager.createDefaults();
        window.saveManager.didCleanReset = true;
        global.localStorage.setItem('vovinam_auth_token', 'tok_cloud_restore');
        global.localStorage.setItem('vovinam_auth_user', JSON.stringify({ username: 'cloud_hero', displayName: 'Cloud Hero', updatedAt: 5000 }));
        const amRestore = new window.AccountManager();
        window.accountManager = amRestore;
        assert.strictEqual(amRestore._sessionHydrated, false, 'Trước khi refreshSession(), _sessionHydrated phải là false');
        amRestore.scheduleCloudSync();
        assert.strictEqual(amRestore._syncTimer, null, 'Chặn scheduleCloudSync() ghi đè Cloud trước khi refreshSession() hoàn tất');

        global.window.VOVINAM_DEFAULT_SERVER_URL = 'http://127.0.0.1:' + port;
        global.window.location = { protocol: 'http:', hostname: '127.0.0.1', origin: 'http://127.0.0.1:' + port };
        global.fetch = async (url, init = {}) => {
          if (String(url).includes('/api/auth/me')) {
            return {
              status: 200,
              text: async () => JSON.stringify({
                ok: true,
                serverUpdatedAt: 9000,
                user: { username: 'cloud_hero', displayName: 'Cloud Hero', updatedAt: 9000, pvpWins: 3, pvpMatches: 5 },
                save: {
                  version: 5,
                  currentStage: 14,
                  completedStages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
                  unlockedCharacters: ['nghi', 'bichlam', 'dunghai'],
                  gold: 3800,
                  diamonds: 145
                }
              })
            };
          }
          if (String(url).includes('/api/auth/save')) {
            savedSaves.push(JSON.parse(init.body || '{}'));
            return { status: 200, text: async () => JSON.stringify({ ok: true }) };
          }
          return { status: 200, text: async () => JSON.stringify({ ok: true }) };
        };

        const ok = await amRestore.refreshSession();
        assert.strictEqual(ok, true, 'refreshSession() thành công');
        assert.strictEqual(amRestore._sessionHydrated, true, 'Sau refreshSession(), _sessionHydrated trở thành true');
        assert.strictEqual(window.saveManager.data.currentStage, 14, 'Tiến trình currentStage=14 trên Cloud được nạp lại sau khi local bị reset');
        assert.strictEqual(window.saveManager.data.gold, 3800, 'Vàng trên Cloud được khôi phục nguyên vẹn');
        assert.strictEqual(window.saveManager.data.diamonds, 145, 'Kim cương trên Cloud được khôi phục nguyên vẹn');
        assert.strictEqual(savedSaves.length, 0, 'Không gọi ghi đè save rỗng ngược lên Cloud');
        console.log('✓ TEST 13: refreshSession() restores Cloud save after clean reset passed');
      } finally {
        global.fetch = prevFetch;
        if (prevLoc === undefined) delete global.window.location;
        else global.window.location = prevLoc;
        window.saveManager.data = prevSmData;
        window.saveManager.didCleanReset = prevCleanFlag;
      }
    }

    // TEST 14: Optimistic concurrency conflict guard (409) trên /api/auth/save chống 2 tab / stale client ghi đè
    {
      const conflictReg = await httpRequest(port, 'POST', '/api/auth/register', {
        username: 'two_tab_warrior',
        password: 'secret123',
        displayName: 'Two Tab',
        save: { version: 5, gold: 800, diamonds: 30, currentStage: 3, completedStages: [1, 2], unlockedCharacters: ['nghi'] }
      });
      assert.strictEqual(conflictReg.status, 201);
      const t1 = conflictReg.data.user.updatedAt;
      const tok = conflictReg.data.token;

      // Đảm bảo đồng hồ server nhích lên cho phiên Tab A
      await new Promise((r) => setTimeout(r, 15));
      const tabASave = await httpRequest(port, 'POST', '/api/auth/save', {
        baseUpdatedAt: t1,
        save: { version: 5, gold: 2400, diamonds: 90, currentStage: 9, completedStages: [1, 2, 3, 4, 5, 6, 7, 8], unlockedCharacters: ['nghi', 'huavudai', 'bichlam'] }
      }, tok);
      assert.strictEqual(tabASave.status, 200, 'Tab A có đúng baseUpdatedAt ghi đè thành công');
      const t2 = tabASave.data.serverUpdatedAt;
      assert.ok(t2 > t1, 'serverUpdatedAt tăng sau khi Tab A lưu');

      // Tab B vẫn giữ baseUpdatedAt=t1 cũ cố tình ghi đè save cũ lên -> phải bị 409 Conflict!
      const tabBStale = await httpRequest(port, 'POST', '/api/auth/save', {
        baseUpdatedAt: t1,
        save: { version: 5, gold: 850, diamonds: 30, currentStage: 3, completedStages: [1, 2], unlockedCharacters: ['nghi'] }
      }, tok);
      assert.strictEqual(tabBStale.status, 409, 'Tab B giữ baseUpdatedAt cũ phải bị server chặn 409 Conflict');
      assert.strictEqual(tabBStale.data.conflict, true);
      assert.strictEqual(tabBStale.data.save.currentStage, 9, 'Server bảo toàn nguyên vẹn bản save mới nhất của Tab A');

      // Client không gửi baseUpdatedAt nhưng mang save nghèo hơn server cũng bị chặn 409
      const unversionedStale = await httpRequest(port, 'POST', '/api/auth/save', {
        save: { version: 5, gold: 600, diamonds: 25, currentStage: 1, completedStages: [], unlockedCharacters: ['nghi'] }
      }, tok);
      assert.strictEqual(unversionedStale.status, 409, 'Save rỗng không mang version không được đè save giàu trên Cloud');
      console.log('✓ TEST 14: Cloud save conflict guard (409) prevents stale tab overwrite passed');
    }

    // TEST 15: Đình Bích Lâm — Skin Chí Tôn Ông Năm Chèo V2 (4000 Kim Cương), Sửa Lỗi Quái Lọt Võ Đường & Nerf Phó Dung Hải
    {
      // 15a. Kiểm tra đăng ký skin namcheo_v2 (4000💎) + asset ảnh & sprite đầy đủ trên đĩa
      const ncV2 = window.SkinRegistry.getSkin('bichlam', 'namcheo_v2');
      assert.ok(ncV2 && ncV2.rarity === 'mythic' && ncV2.shopPrice === 4000 && ncV2.shopCurrency === 'diamond', 'Ông Năm Chèo V2 có bậc Chí Tôn & giá 4.000 Kim Cương');
      const v2Assets = [
        'assets/images/characters/char_bichlam_namcheo_v2.jpg',
        'assets/images/effects/namcheo_v2_croc5.png',
        'assets/images/effects/namcheo_v2_croc_pack.png',
        'assets/images/effects/namcheo_v2_tsunami.png',
        'assets/images/effects/namcheo_v2_jaw.png',
        'assets/images/effects/namcheo_v2_river_dock.jpg'
      ];
      for (const rel of v2Assets) {
        assert.ok(fs.existsSync(path.resolve(__dirname, '..', rel)), `Asset ${rel} phải tồn tại trên đĩa`);
      }
      const { catalog: giftCatalog } = require('../server-gifts.js');
      assert.ok(giftCatalog && giftCatalog.skins.some(([k]) => k === 'skin_bichlam_namcheo_v2'), 'Gift Admin Catalog có skin_bichlam_namcheo_v2');

      const bichLamSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/characters/bichlam.js'), 'utf8');
      assert.ok(
        bichLamSrc.includes('isNamCheoV2Skin') &&
        bichLamSrc.includes('triggerNamCheoV2RiverBackdrop') &&
        bichLamSrc.includes('createNamCheoV2CrocPackWave') &&
        bichLamSrc.includes('createNamCheoV2MegaTsunami') &&
        bichLamSrc.includes('createNamCheoV2SeaSplashPool') &&
        bichLamSrc.includes('victory_namcheo_v2') &&
        bichLamSrc.includes('createNamCheoV2JawBite'),
        'bichlam.js cài đủ VFX ảnh sprite cho toàn bộ chiêu thức, Ulti [I] (Bến Sông Nước + Đàn Cá Sấu + Siêu Sóng Thần) và Chiến Thắng Nhảy Biển'
      );

      const rendererSrc = fs.readFileSync(path.resolve(__dirname, '../js/entities/animation/animationRenderBase.js'), 'utf8');
      assert.ok(
        rendererSrc.includes('drawNamCheoV2BeastForm') && rendererSrc.includes('drawNamCheoV2VictoryDive'),
        'animationRenderBase.js hóa hình Cá Sấu 5 Chân ở Chiêu I & Chiến Thắng nhảy xuống biển'
      );

      // Verify runtime Skill Poses + VFX triggers for all requested inputs
      require('../js/core/effects.js');
      require('../js/entities/animation/animationData.js');
      require('../js/entities/characters/bootstrap.js');
      require('../js/entities/characters/bichlam.js');
      require('../js/entities/characters/dunghai.js');
      const pV2 = { charId: 'bichlam', equippedSkin: 'namcheo_v2', namcheoV2Skin: true, namcheoSkin: false, x: 320, y: 580, z: 0, facing: 1 };
      const fxV2 = new window.EffectManager();
      window.effectManager = fxV2;
      const posesDef = window.CharacterRegistry.get('bichlam').animation.poses;
      for (const st of ['uppercut', 'elbow_strike', 'wk', 'air_punch', 'flying_kick', 'dodge', 'counter_hand_strike', 'counter_leg_strike', 'victory_namcheo_v2']) {
        const pose = {};
        const okPose = posesDef[st](pose, { e: pV2, U: window.AnimUtil, p: 0.45, t: 0.5 });
        assert.strictEqual(okPose, true, `Pose '${st}' của Ông Năm Chèo V2 hoạt động chuẩn xác`);
      }
      window.CharacterRegistry.emitSkillVFX(pV2, 'ultimate_rush', 0.0, 0.05, fxV2);
      assert.ok(fxV2._namCheoV2RiverTimer > 2.0, 'Chiêu [I] bật nền Bến Sông Nước');
      assert.ok(fxV2.serpentFx.some(s => s.kind === 'namcheo_v2_croc_pack'), 'Chiêu [I] triệu hồi đàn anh em cá sấu đuổi theo');
      assert.ok(fxV2.serpentFx.some(s => s.kind === 'namcheo_v2_tsunami'), 'Chiêu [I] tung Siêu Sóng Thần Cá Sấu');

      // 15b. Sửa lỗi đi ải xong vào Võ Đường bị lọt quái
      const trainingBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/ui/training/trainingManagerBase.js'), 'utf8');
      const gameBaseSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameBase.js'), 'utf8');
      const gameWaveSrc = fs.readFileSync(path.resolve(__dirname, '../js/core/gameWave.js'), 'utf8');
      assert.ok(
        trainingBaseSrc.includes('game.escapeTimer = 9999') &&
        gameBaseSrc.includes('if (stageData && stageData.escape)') &&
        gameBaseSrc.includes('if (isRealCampaignPlay)') &&
        gameWaveSrc.includes('window.trainingManager && window.trainingManager.isActive'),
        'Khóa chặt spawnChasers/escape/timers từ màn đi ải khi vào Võ Đường (Training)'
      );

      // 15c. Nerf Phó Dung Hải: HP 950, damage 1.04, Huyễn Ảnh né 12% có hồi chiêu 3.5s
      const dhDef = window.CharacterRegistry.get('dunghai');
      assert.ok(dhDef.combat.hp <= 950 && dhDef.combat.damage <= 1.05, `Phó Dung Hải đã được nerf cân bằng (hp=${dhDef.combat.hp}, dmg=${dhDef.combat.damage})`);
      const dhPlayer = { charId: 'dunghai', _huyenAnhCd: 2.0, invincibleTimer: 0 };
      const evadedWhileOnCd = dhDef.passives.onBeforeTakeDamage(dhPlayer);
      assert.strictEqual(evadedWhileOnCd, null, 'Huyễn Ảnh Xuất Quỷ của Dung Hải không thể kích hoạt liên tiếp khi đang hồi chiêu 3.5s');

      console.log('✓ TEST 15: Nam Cheo V2 (4000💎 + full animations/VFX), Training monster leak fix & Dung Hai nerf passed');
    }

    // TEST 16: Chống lỗi F5 sau khi quay Vòng Quay / tiêu Kim Cương bị hoàn tiền về trạng thái cũ
    {
      const prevSm = window.saveManager;
      const prevAm = window.accountManager;
      const prevFetch = global.fetch;
      const prevLoc = global.window.location;
      const prevRand = Math.random;
      const prevDefaultSrv = global.window.VOVINAM_DEFAULT_SERVER_URL;
      try {
        const regF5 = await httpRequest(port, 'POST', '/api/auth/register', {
          username: 'f5_gacha_tester',
          password: 'secret123',
          displayName: 'Gacha No Rollback',
          save: {
            version: 5,
            currentStage: 4,
            completedStages: [1, 2, 3],
            unlockedCharacters: ['nghi'],
            gold: 600,
            diamonds: 600,
            skinBannerRolls: 0,
            economySeq: 0,
            economyUpdatedAt: 1000
          }
        });
        assert.strictEqual(regF5.status, 201);

        const localFetch = async (url, init = {}) => {
          const parsed = new URL(url);
          const bodyObj = init.body ? JSON.parse(init.body) : null;
          const tokenHeader = init.headers && init.headers.Authorization ? init.headers.Authorization.replace(/^Bearer\s+/, '') : null;
          const r = await httpRequest(port, init.method || 'GET', parsed.pathname, bodyObj, tokenHeader);
          return { status: r.status, text: async () => JSON.stringify(r.data), json: async () => r.data };
        };
        global.fetch = localFetch;
        global.window.VOVINAM_DEFAULT_SERVER_URL = 'http://127.0.0.1:' + port;
        global.window.location = { protocol: 'http:', hostname: '127.0.0.1', origin: 'http://127.0.0.1:' + port };
        global.localStorage.setItem('vovinam_auth_token', regF5.data.token);
        global.localStorage.setItem('vovinam_auth_user', JSON.stringify(regF5.data.user));
        global.localStorage.removeItem(prevSm.key);

        const sm1 = new window.SaveManager();
        sm1.didCleanReset = true;
        window.saveManager = sm1;
        const am1 = new window.AccountManager();
        window.accountManager = am1;
        const r1Ok = await am1.refreshSession();
        assert.strictEqual(r1Ok, true, `refreshSession failed (apiBase=${am1._apiBase()})`);
        assert.strictEqual(sm1.getDiamonds(), 600);

        // Chặn request POST /api/auth/save trong khoảnh khắc vừa bấm quay để mô phỏng bấm F5 ngay lập tức
        let saveRequestsImmediate = 0;
        global.fetch = async (url, init = {}) => {
          if (String(url).includes('/api/auth/save')) {
            saveRequestsImmediate++;
            return { status: 503, text: async () => JSON.stringify({ ok: false, error: 'Interrupted by F5' }) };
          }
          return localFetch(url, init);
        };

        Math.random = () => 0.15; // Không trúng skin, trúng +300 Vàng => tổng điểm save cũ cao hơn (vì mất 60💎 chỉ +300🪙)
        const rollRes = sm1.rollSkinBanner();
        assert.strictEqual(rollRes.ok, true);
        assert.strictEqual(sm1.getDiamonds(), 540, 'Sau khi quay mất 60 Kim Cương còn 540');
        assert.strictEqual(sm1.data.skinBannerRolls, 1, 'Pity tăng lên 1');
        assert.ok(sm1.data.economySeq >= 1, 'economySeq tự tăng ngay khi quay');
        assert.strictEqual(saveRequestsImmediate, 1, 'rollSkinBanner phải gọi syncNow đẩy lên Cloud ngay lập tức (không chờ 1.2s)');

        // Mô phỏng ấn F5 ngay khi Server vẫn chưa kịp nhận lần quay (vẫn còn 600💎, economySeq=0 trên Server)
        global.fetch = localFetch;
        const smReloaded = new window.SaveManager();
        window.saveManager = smReloaded;
        const amReloaded = new window.AccountManager();
        window.accountManager = amReloaded;
        const reloadedOk = await amReloaded.refreshSession();
        assert.strictEqual(reloadedOk, true);
        assert.strictEqual(smReloaded.getDiamonds(), 540, 'Sau F5 giữ nguyên 540 Kim Cương, KHÔNG bị hoàn lại 600');
        assert.strictEqual(smReloaded.data.skinBannerRolls, 1, 'Sau F5 giữ nguyên pity = 1');

        // Kiểm tra Cloud đã được refreshSession đẩy bù lên 540 Kim Cương
        const meAfter = await httpRequest(port, 'GET', '/api/auth/me', null, regF5.data.token);
        assert.strictEqual(meAfter.data.save.diamonds, 540, 'Cloud đã được cập nhật đúng 540 Kim Cương ngay sau F5');
        assert.strictEqual(meAfter.data.save.skinBannerRolls, 1, 'Cloud đã cập nhật đúng pity = 1');

        // Kiểm tra trường hợp 409 conflict không hoàn ngược save có economySeq lớn hơn
        await httpRequest(port, 'POST', '/api/auth/save', {
          force: true,
          save: { version: 5, gold: 600, diamonds: 600, currentStage: 4, completedStages: [1, 2, 3], unlockedCharacters: ['nghi'], economySeq: 0, economyUpdatedAt: 1000 }
        }, regF5.data.token);
        const spendRes = await amReloaded.syncToCloud(true);
        assert.ok(spendRes && spendRes.ok && !spendRes.mergedFromCloud, 'Khi local có economySeq lớn hơn gặp 409, đẩy save mới lên chứ không roll back');
        const meAfterConflict = await httpRequest(port, 'GET', '/api/auth/me', null, regF5.data.token);
        assert.strictEqual(meAfterConflict.data.save.diamonds, 540, 'Sau xử lý 409, Cloud giữ đúng 540 Kim Cương');
        console.log('✓ TEST 16: Prevent F5 gacha/currency rollback & immediate sync passed');

        // 17. Dinh An (skin_dinhan_loigiap) & Dao Tu (skin_daotu_cyberpunk) atomic purchase & restart survival
        smReloaded.data.diamonds = 5000;
        const buyAn = smReloaded.buyShopSkin('skin_dinhan_loigiap', 'dinhan', 'loigiap', 'diamond', 500);
        const buyTu = smReloaded.buyShopSkin('skin_daotu_cyberpunk', 'daotu', 'cyberpunk', 'diamond', 600);
        assert.strictEqual(buyAn.ok, true, 'Mua skin Đình An Lôi Giáp thành công');
        assert.strictEqual(buyTu.ok, true, 'Mua skin Đào Tử Cyberpunk thành công');
        assert.strictEqual(smReloaded.isSkinUnlocked('dinhan', 'loigiap'), true);
        assert.strictEqual(smReloaded.isSkinUnlocked('daotu', 'cyberpunk'), true);
        assert.strictEqual(smReloaded.getEquippedSkin('dinhan'), 'loigiap');
        assert.strictEqual(smReloaded.getEquippedSkin('daotu'), 'cyberpunk');
        assert.strictEqual(smReloaded.getDiamonds(), 3900);

        // Even if server restarts or returns a stale save without those skins, reconcile preserves both skins & syncs up!
        const staleServerSave = {
          version: 5,
          gold: 600,
          diamonds: 3900,
          currentStage: 4,
          completedStages: [1, 2, 3],
          unlockedCharacters: ['nghi', 'dinhan', 'daotu'],
          shopPurchases: [],
          equippedSkins: {},
          economySeq: smReloaded.data.economySeq + 1,
          economyUpdatedAt: Date.now()
        };
        const recSkins = amReloaded._reconcileSaveFromAuth(staleServerSave, regF5.data.user.username, { cloudUpdatedAt: Date.now() });
        assert.strictEqual(smReloaded.isSkinUnlocked('dinhan', 'loigiap'), true, 'Reconcile preserves Dinh An skin');
        assert.strictEqual(smReloaded.isSkinUnlocked('daotu', 'cyberpunk'), true, 'Reconcile preserves Dao Tu skin');
        assert.strictEqual(smReloaded.getEquippedSkin('dinhan'), 'loigiap', 'Reconcile preserves equipped Dinh An skin');
        assert.strictEqual(smReloaded.getEquippedSkin('daotu'), 'cyberpunk', 'Reconcile preserves equipped Dao Tu skin');
        assert.strictEqual(recSkins.syncUpNeeded, true, 'Preserved local skins queue re-upload to restarted server');
        console.log('✓ TEST 17: Atomic Dinh An & Dao Tu skin purchase & restart survival passed');

        // 18. Strict per-account save isolation across logout -> register, direct register switch, and direct login switch
        const smIso = new window.SaveManager();
        window.saveManager = smIso;
        const amIso = new window.AccountManager();
        amIso._saveSession(null, null);
        amIso._setSaveOwner('');
        window.accountManager = amIso;

        const regAccA = await amIso.register('acc_rich_a', '123456', 'Dai Gia A');
        assert.strictEqual(regAccA.ok, true);
        smIso.data.gold = 50000;
        smIso.data.diamonds = 5000;
        smIso.data.currentStage = 6;
        smIso.data.completedStages = [1, 2, 3, 4, 5];
        smIso.data.unlockedCharacters = ['nghi', 'dinhan'];
        smIso.data.shopPurchases = ['skin_dinhan_loigiap'];
        smIso.data.equippedSkins = { dinhan: 'loigiap' };
        smIso.persist(true);
        await amIso.syncToCloud(true, { force: true });

        // Path 1: Logout resets SaveManager to default, then register Acc B -> fresh progress
        amIso.logout();
        assert.strictEqual(smIso.getGold(), 600, 'Logout resets gold to default 600');
        assert.strictEqual(smIso.getDiamonds(), 25, 'Logout resets diamonds to default 25');
        assert.strictEqual(smIso.data.currentStage, 1, 'Logout resets stage to 1');
        assert.strictEqual(smIso.data.shopPurchases.length, 0, 'Logout clears previous account skins');

        const regAccB = await amIso.register('acc_fresh_b', '123456', 'Tan Thu B');
        assert.strictEqual(regAccB.ok, true);
        assert.strictEqual(smIso.getGold(), 600, 'Acc B after logout starts with 600 gold (no leak from Acc A)');
        assert.strictEqual(smIso.getDiamonds(), 25, 'Acc B after logout starts with 25 diamonds');
        assert.strictEqual(smIso.data.currentStage, 1, 'Acc B starts at stage 1');
        assert.strictEqual(smIso.isSkinUnlocked('dinhan', 'loigiap'), false, 'Acc B does NOT inherit Acc A skin');

        // Path 2: Login back to Acc A -> restores Acc A, then register Acc C directly WITHOUT logout -> Acc C STILL starts fresh
        await amIso.login('acc_rich_a', '123456');
        assert.strictEqual(smIso.getGold(), 50000, 'Acc A keeps its own 50000 gold');
        assert.strictEqual(smIso.isSkinUnlocked('dinhan', 'loigiap'), true, 'Acc A keeps Dinh An skin');

        const regAccC = await amIso.register('acc_fresh_c', '123456', 'Tan Thu C');
        assert.strictEqual(regAccC.ok, true);
        assert.strictEqual(smIso.getGold(), 600, 'Direct register Acc C without logout starts fresh at 600 gold');
        assert.strictEqual(smIso.getDiamonds(), 25, 'Direct register Acc C starts fresh at 25 diamonds');
        assert.strictEqual(smIso.data.currentStage, 1, 'Direct register Acc C starts at stage 1');
        assert.strictEqual(smIso.isSkinUnlocked('dinhan', 'loigiap'), false, 'Direct register Acc C does NOT inherit Acc A skin');

        // Path 3: Direct login switch from rich Acc A -> poor Acc B WITHOUT logout -> loads Acc B fresh progress
        await amIso.login('acc_rich_a', '123456');
        assert.strictEqual(smIso.getGold(), 50000);
        await amIso.login('acc_fresh_b', '123456');
        assert.strictEqual(smIso.getGold(), 600, 'Direct login switch to Acc B loads Acc B 600 gold (never overwrites with Acc A gold)');
        assert.strictEqual(smIso.getDiamonds(), 25, 'Direct login switch to Acc B loads 25 diamonds');
        assert.strictEqual(smIso.isSkinUnlocked('dinhan', 'loigiap'), false, 'Direct login switch to Acc B does NOT inherit Acc A skin');
        console.log('✓ TEST 18: Strict per-account save isolation on logout, register & login switch passed');

        // 19. Ông Năm Chèo V2 (skin_bichlam_namcheo_v2) & Thiên Võng 2099 (skin_daotu_cyberpunk) survive purchase before hydration + reload
        await amIso.login('acc_rich_a', '123456');
        smIso.data.diamonds = 6000;
        smIso.persist(true);
        await amIso.syncToCloud(true, { force: true });

        amIso._sessionHydrated = false; // Simulate Render cold-start wake-up in progress
        const buyV2 = smIso.buyShopSkin('skin_bichlam_namcheo_v2', 'bichlam', 'namcheo_v2', 'diamond', 4000);
        const buyCyb = smIso.buyShopSkin('skin_daotu_cyberpunk', 'daotu', 'cyberpunk', 'diamond', 150);
        assert.strictEqual(buyV2.ok, true);
        assert.strictEqual(buyCyb.ok, true);
        assert.strictEqual(amIso._hasPendingEconomySync, true, 'Pending economy sync flag is set even before hydration');

        await amIso.refreshSession();
        assert.strictEqual(smIso.isSkinUnlocked('bichlam', 'namcheo_v2'), true, 'Nam Cheo V2 survives refreshSession');
        assert.strictEqual(smIso.isSkinUnlocked('daotu', 'cyberpunk'), true, 'Thien Vong 2099 survives refreshSession');
        assert.strictEqual(smIso.getEquippedSkin('bichlam'), 'namcheo_v2');
        assert.strictEqual(smIso.getEquippedSkin('daotu'), 'cyberpunk');
        const cloudA = await httpRequest(port, 'GET', '/api/auth/me', null, amIso.token);
        assert.ok(cloudA.data.save.shopPurchases.includes('skin_bichlam_namcheo_v2'), 'Nam Cheo V2 synced to Cloud after hydration');
        assert.ok(cloudA.data.save.shopPurchases.includes('skin_daotu_cyberpunk'), 'Thien Vong 2099 synced to Cloud after hydration');
        console.log('✓ TEST 19: Nam Cheo V2 & Thien Vong 2099 pre-hydration purchase & cloud survival passed');

        // 20. Stale ally reset on account creation/switch + new allies (nghi, vananh, daotu) registered
        require('../js/entities/characters/nghi.js');
        require('../js/entities/characters/vananh.js');
        require('../js/entities/characters/daotu.js');
        const allyMapBuilt = window.CharacterRegistry.buildAllyProfilesMap();
        assert.ok(allyMapBuilt.nghi && allyMapBuilt.vananh && allyMapBuilt.daotu, 'CharacterRegistry includes nghi, vananh, and daotu ally profiles');
        const clampedAllySave = smIso.sanitize({ unlockedCharacters: ['nghi'], selectedAlly: 'giangmanh' });
        assert.strictEqual(clampedAllySave.selectedAlly, 'auto', 'SaveManager.sanitize resets locked selectedAlly to auto');

        window.allyManager = { selectedAllyId: 'giangmanh', updateHUD() {} };
        window.menuManager = { selectedChar: 'giangmanh', selectedAlly: 'giangmanh', renderAllyDockPills() {}, renderCsSupportGrid() {}, updateLoadoutSummaryBar() {} };
        window.trainingManager = { selectedTrainingAlly: 'giangmanh' };
        window.raidManager = { selectedHeroId: 'giangmanh', selectedAllyId: 'giangmanh', render() {} };
        window.onlineManager = { allyId: 'giangmanh' };

        await amIso.login('acc_rich_a', '123456');
        smIso.setSelectedAlly('dinhan');
        window.allyManager.selectedAllyId = 'dinhan';
        window.menuManager.selectedAlly = 'dinhan';
        window.raidManager.selectedAllyId = 'dinhan';

        const regFreshAllyAcc = await amIso.register('acc_fresh_ally_check', '123456', 'Tan Thu Ally');
        assert.strictEqual(regFreshAllyAcc.ok, true);
        assert.strictEqual(smIso.data.selectedAlly, 'auto', 'New account save resets selectedAlly to auto');
        assert.strictEqual(window.allyManager.selectedAllyId, 'auto', 'New account resets allyManager.selectedAllyId to auto');
        assert.strictEqual(window.menuManager.selectedAlly, 'auto', 'New account resets menuManager.selectedAlly to auto');
        assert.strictEqual(window.menuManager.selectedChar, 'nghi', 'New account resets menuManager.selectedChar to nghi');
        assert.strictEqual(window.trainingManager.selectedTrainingAlly, 'auto', 'New account resets trainingManager.selectedTrainingAlly to auto');
        assert.strictEqual(window.raidManager.selectedAllyId, 'auto', 'New account resets raidManager.selectedAllyId to auto');
        assert.strictEqual(window.onlineManager.allyId, 'auto', 'New account resets onlineManager.allyId to auto');
        console.log('✓ TEST 20: Stale ally cleanup on account switch/register & nghi/vananh/daotu ally registration passed');
      } finally {
        Math.random = prevRand;
        global.fetch = prevFetch;
        if (prevLoc === undefined) delete global.window.location;
        else global.window.location = prevLoc;
        if (prevDefaultSrv === undefined) delete global.window.VOVINAM_DEFAULT_SERVER_URL;
        else global.window.VOVINAM_DEFAULT_SERVER_URL = prevDefaultSrv;
        window.saveManager = prevSm;
        window.accountManager = prevAm;
      }
    }
  } finally {
    server.close();
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }

  console.log('\n================================================');
  console.log('SKIN REGISTRY & CLOUD AUTH TESTS PASSED 100%!');
  console.log('================================================');
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
