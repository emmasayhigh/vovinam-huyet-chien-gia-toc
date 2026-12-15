const crypto = require('node:crypto');
const { currencyLimit } = require('./js/data/saveRules');

const catalog = {
  characters: [
    ['nghi', 'Ngô Nhất Nghị'], ['dinhan', 'Triệu Đình An'], ['hoanganh', 'Phó Đặng Hoàng Anh'],
    ['bichlam', 'Đình Bích Lâm'], ['dunghai', 'Phó Dung Hải'], ['huavudai', 'Hứa Vũ Đại'],
    ['giangmanh', 'Ngô Giang Mạnh'], ['vananh', 'Phó Văn Anh'], ['tiendang', 'Phó Tiến Đăng'],
    ['thienkhanh', 'Thiên Khánh'], ['vinhtam', 'Triệu Vinh Tâm'],
    ['danhthuan', 'Đình Danh Thuần'], ['daotu', 'Ngô Đào Tử']
  ],
  skins: [
    ['skin_bichlam_namcheo', 'Ông Năm Chèo — Đình Bích Lâm'],
    ['skin_bichlam_namcheo_v2', 'Ông Năm Chèo V2 — Đình Bích Lâm'],
    ['skin_thienkhanh_thantrung', 'Thần Trùng — Thiên Khánh'],
    ['skin_thienkhanh_quydaxoa', 'Quỷ Dạ Xoa — Thiên Khánh'],
    ['skin_huavudai_chodoinon', 'Chó Mũi Đỏ — Hứa Vũ Đại'],
    ['skin_nghi_hoxam', 'Hổ Xám — Ngô Nhất Nghị'],
    ['skin_vananh_thuongluong', 'Thuồng Luồng — Phó Văn Anh'],
    ['skin_vananh_sieutrom', 'Siêu Trộm Ánh Trăng — Phó Văn Anh'],
    ['skin_tiendang_ngutinh', 'Ngư Tinh — Phó Tiến Đăng'],
    ['skin_hoanganh_sonphu', 'Sơn Phu Khai Hoang — Phó Đặng Hoàng Anh'],
    ['skin_dinhan_bachhac', 'Cận Vệ Bạch Hạc — Triệu Đình An'],
    ['skin_dunghai_truongbach', 'Lữ Khách Trường Bạch — Phó Dung Hải'],
    ['skin_giangmanh_macy', 'Mặc Y Đoạn Nghĩa — Ngô Giang Mạnh'],
    ['skin_danhthuan_thudam', 'Thủ Đầm Tây Hồ — Đình Danh Thuần'],
    ['skin_daotu_cyberpunk', 'Thiên Võng 2099 — Ngô Đào Tử'],
    ['skin_dinhan_loigiap', 'Tử Lôi Hắc Lân — Triệu Đình An'],
    ['skin_vinhtam_noel_santa', 'Ông Già Noel Đại Gia — Triệu Vinh Tâm'],
    ['skin_nghi_noel_winter', 'Tuần Lộc Đêm Đông — Ngô Nhất Nghị']
  ],
  raidMaterials: [
    ['koi_jade', 'Lệnh Bài Cá Koi (Raid I)'],
    ['taichi_hook', 'Ấn Tín Thái Cực (Raid II)'],
    ['jade_covenant', 'Ngọc Ấn Giao Ước (Raid III)'],
    ['crimson_core', 'Mảnh Xích Huyết (Raid IV)']
  ]
};

function giftError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function normalizeCode(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw giftError('Mã cần từ 3–32 ký tự chữ, số, gạch ngang hoặc gạch dưới.');
  return code;
}

function updateGiftCodes(codes, body, flush) {
  const code = normalizeCode(body.code);
  const existing = codes[code];
  if (existing && body.create === true) throw giftError('Gift Code này đã tồn tại.', 409);
  if (typeof body.enabled !== 'boolean' || ![1, null].includes(body.limit)) throw giftError('Chọn trạng thái và giới hạn của mã.');
  const rewards = {};
  for (const key of ['gold', 'diamonds']) {
    const amount = body.rewards?.[key] ?? 0;
    if (!Number.isInteger(amount) || amount < 0 || amount > currencyLimit) throw giftError('Số vàng hoặc kim cương không hợp lệ.');
    rewards[key] = amount;
  }
  for (const key of ['characters', 'skins']) {
    const selected = body.rewards?.[key] ?? [];
    if (!Array.isArray(selected) || selected.length > catalog[key].length ||
        selected.some(id => !catalog[key].some(([valid]) => valid === id))) throw giftError('Có phần thưởng không tồn tại trong game.');
    rewards[key] = [...new Set(selected)];
  }
  const rawMats = body.rewards?.raidMaterials;
  if (rawMats !== undefined) {
    if (!rawMats || typeof rawMats !== 'object' || Array.isArray(rawMats)) {
      throw giftError('Danh sách nguyên liệu RAID không hợp lệ.');
    }
    const validMatIds = new Set(catalog.raidMaterials.map(([id]) => id));
    const cleanedMats = {};
    for (const [matId, qty] of Object.entries(rawMats)) {
      if (!validMatIds.has(matId)) throw giftError('Có nguyên liệu RAID không tồn tại trong game.');
      const n = Number(qty ?? 0);
      if (!Number.isInteger(n) || n < 0 || n > 999999) throw giftError('Số lượng nguyên liệu RAID không hợp lệ.');
      if (n > 0) cleanedMats[matId] = n;
    }
    if (Object.keys(cleanedMats).length) rewards.raidMaterials = cleanedMats;
  }
  const hasMats = !!(rewards.raidMaterials && Object.keys(rewards.raidMaterials).length);
  if (!rewards.gold && !rewards.diamonds && !rewards.characters.length && !rewards.skins.length && !hasMats) {
    throw giftError('Chọn ít nhất một phần thưởng.');
  }
  codes[code] = { limit: body.limit, enabled: body.enabled, rewards, redeemed: existing?.redeemed || [] };
  try { flush(true); }
  catch (error) {
    if (existing) codes[code] = existing;
    else delete codes[code];
    throw error;
  }
}

function redeemGiftCode(codes, account, body, flush) {
  const code = normalizeCode(body.code);
  const isLocalServer = !process.env.RENDER && !process.env.RENDER_SERVICE_ID && !process.env.VERCEL && process.env.NODE_ENV !== 'production';
  if (isLocalServer && code === 'LOCALTEST_FULL') {
    if (body.baseUpdatedAt !== account.updatedAt) throw giftError('Bản lưu vừa thay đổi. Hãy đồng bộ lại trước khi nhập mã.', 409);
    const save = { ...account.save };
    save.gold = Math.min(currencyLimit, Math.max(Number(save.gold || 0), 99999999));
    save.diamonds = Math.min(currencyLimit, Math.max(Number(save.diamonds || 0), 99999999));
    save.bannerTickets = Math.max(Number(save.bannerTickets || 0), 999);
    save.unlockedCharacters = [...new Set([...(save.unlockedCharacters || ['nghi']), ...catalog.characters.map(([id]) => id)])];
    save.shopPurchases = [...new Set([...(save.shopPurchases || []), ...catalog.skins.map(([id]) => id)])];
    save.raidMaterials = { koi_jade: 999, taichi_hook: 999, jade_covenant: 999, crimson_core: 999 };
    const previous = { save: account.save, updatedAt: account.updatedAt, giftUpdatedAt: account.giftUpdatedAt };
    account.save = save;
    account.updatedAt = Math.max(Date.now(), (account.updatedAt || 0) + 1);
    account.giftUpdatedAt = account.updatedAt;
    save.giftUpdatedAt = account.giftUpdatedAt;
    try { flush(true); }
    catch (error) {
      Object.assign(account, previous);
      throw error;
    }
    return {
      save,
      rewards: ['99.999.999 Vàng', '99.999.999 Kim Cương', '999 Vé Quay', 'Full Nhân Vật & Full Skin (gồm Noel)', '999 Nguyên Liệu Raid']
    };
  }

  const gift = codes[code];
  if (!gift?.enabled) throw giftError('Gift Code không tồn tại hoặc đã tắt.', 404);
  if (gift.redeemed.includes(account.username)) throw giftError('Bạn đã dùng Gift Code này.', 409);
  if (gift.limit !== null && gift.redeemed.length >= gift.limit) throw giftError('Gift Code đã hết lượt dùng.', 409);
  if (body.baseUpdatedAt !== account.updatedAt) throw giftError('Bản lưu vừa thay đổi. Hãy đồng bộ lại trước khi nhập mã.', 409);

  const save = { ...account.save };
  const { gold, diamonds, characters, skins, raidMaterials } = gift.rewards;
  save.gold = (save.gold ?? 600) + gold;
  save.diamonds = (save.diamonds ?? 25) + diamonds;
  if (save.gold > currencyLimit || save.diamonds > currencyLimit) throw giftError('Ví hiện tại đã gần đầy. Mã vẫn còn hiệu lực.', 409);
  save.unlockedCharacters = [...new Set([...(save.unlockedCharacters || ['nghi']), ...characters])];
  save.shopPurchases = [...new Set([...(save.shopPurchases || []), ...skins])];
  const grantedMats = [];
  if (raidMaterials && typeof raidMaterials === 'object') {
    save.raidMaterials = { koi_jade: 0, taichi_hook: 0, jade_covenant: 0, crimson_core: 0, ...(save.raidMaterials || {}) };
    for (const [matId, matLabel] of catalog.raidMaterials) {
      const add = Number(raidMaterials[matId] || 0);
      if (add > 0) {
        save.raidMaterials[matId] = Math.min(999999, Number(save.raidMaterials[matId] || 0) + add);
        grantedMats.push(`+${add} ${matLabel}`);
      }
    }
  }

  const previous = { save: account.save, updatedAt: account.updatedAt, giftUpdatedAt: account.giftUpdatedAt };
  account.save = save;
  account.updatedAt = Math.max(Date.now(), (account.updatedAt || 0) + 1);
  account.giftUpdatedAt = account.updatedAt;
  save.giftUpdatedAt = account.giftUpdatedAt;
  gift.redeemed.push(account.username);
  try { flush(true); }
  catch (error) {
    gift.redeemed.pop();
    Object.assign(account, previous);
    throw error;
  }

  return { save, rewards: [
    ...(gold ? [`${gold.toLocaleString('vi-VN')} Vàng`] : []),
    ...(diamonds ? [`${diamonds.toLocaleString('vi-VN')} Kim Cương`] : []),
    ...catalog.characters.filter(([id]) => characters.includes(id)).map(([, name]) => name),
    ...catalog.skins.filter(([id]) => skins.includes(id)).map(([, name]) => name),
    ...grantedMats
  ] };
}

function giftAdminAuthorized(key, header) {
  if (typeof key !== 'string' || key.length < 20 || !header?.startsWith('Bearer ')) return false;
  const digest = value => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(key), digest(header.slice(7)));
}

function listGiftCodes(codes) {
  return Object.entries(codes).map(([code, gift]) => ({
    code, enabled: gift.enabled, limit: gift.limit, rewards: gift.rewards, used: gift.redeemed.length
  }));
}

module.exports = { catalog, giftAdminAuthorized, listGiftCodes, redeemGiftCode, updateGiftCodes };
