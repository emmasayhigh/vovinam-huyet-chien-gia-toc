/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_raid_and_pvp_ownership.js
 *
 * Kiểm thử toàn diện:
 * 1. Đầy đủ 13 nhân vật mới & cũ tại Chọn Tướng, Võ Đường & Đấu Online (#online-char-select, #online-inroom-char)
 * 2. Luật PVP bắt buộc sở hữu nhân vật (Client OnlineManager + Server WS account validation)
 * 3. Hệ thống RAID MODE từ Đấu Online: nhiều Khu Vực Raid theo Đại Toàn Thư 3, vượt 3 ải đánh Boss, rơi đúng loại đồ Raid & mở khóa Võ Sĩ (kèm cho phép dùng trong PvP sau khi mở)
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const crypto = require('crypto');

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
if (!global.performance || typeof global.performance.now !== 'function') {
  global.performance = { now: () => Date.now() };
}
const memStore = {};
global.localStorage = {
  getItem: (k) => (k in memStore ? memStore[k] : null),
  setItem: (k, v) => { memStore[k] = String(v); },
  removeItem: (k) => { delete memStore[k]; }
};
global.requestAnimationFrame = () => 1;

const makeEl = (tag = 'div', id = '') => {
  const listeners = {};
  const clsSet = new Set();
  const el = {
    tagName: tag.toUpperCase(),
    id,
    width: 1280,
    height: 720,
    value: '',
    textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) {
      this._innerHTML = String(v || '');
      if (this._innerHTML === '') this.children = [];
    },
    disabled: false,
    hidden: false,
    style: {},
    dataset: {},
    children: [],
    classList: {
      add(...cs) { cs.forEach((c) => clsSet.add(c)); },
      remove(...cs) { cs.forEach((c) => clsSet.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (clsSet.has(c)) clsSet.delete(c); else clsSet.add(c);
        } else if (force) clsSet.add(c); else clsSet.delete(c);
      },
      contains(c) { return clsSet.has(c); }
    },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    removeEventListener() {},
    dispatchEvent(ev) {
      const list = listeners[ev.type] || [];
      for (const fn of list) fn(ev);
    },
    appendChild(child) { this.children.push(child); return child; },
    removeAttribute() {},
    setAttribute(k, v) { this['attr_' + k] = v; },
    getAttribute(k) { return this['attr_' + k] || null; },
    querySelector: () => makeEl(),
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
  };
  return el;
};

const elMap = {};
const registerEl = (id, tag = 'div') => {
  if (!elMap[id]) elMap[id] = makeEl(tag, id);
  return elMap[id];
};
[
  'gameCanvas', 'online-modal', 'online-char-select', 'online-inroom-char',
  'online-skin-select', 'online-inroom-skin', 'online-ally-select', 'online-inroom-ally',
  'online-player-name', 'online-coop-stage', 'online-coop-stage-row',
  'online-mode-pvp', 'online-mode-coop', 'online-mode-label', 'online-current-loadout',
  'online-hero-preview-img', 'online-hero-backdrop-img', 'online-hero-preview-name',
  'online-hero-preview-tag', 'online-hero-preview-desc', 'aov-win-streak',
  'online-profile-account-badge', 'online-browser-panel', 'online-room-panel',
  'btn-online-mode', 'btn-online-raid-mode', 'btn-online-start-match',
  'btn-online-quick-match', 'btn-online-submit-create', 'online-rooms-list',
  'online-rooms-count-pill', 'online-players-list', 'online-inroom-players-list',
  'online-player-count-badge', 'objective-text', 'player-hp-fill', 'player-hp-text',
  'player-energy-fill', 'player-energy-text'
].forEach((id) => registerEl(id, id.includes('select') ? 'select' : 'div'));

global.document = {
  getElementById: (id) => registerEl(id),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {},
  createElement: (tag) => makeEl(tag),
  body: makeEl('body')
};

const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scriptMatches = [...indexHtml.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]);
for (const rel of scriptMatches) {
  if (rel.endsWith('main.js')) continue;
  require(path.join(__dirname, '..', rel));
}

// Khởi tạo window.game & window.onlineManager tương tự main.js
if (!window.game && typeof window.Game === 'function') {
  window.game = new window.Game();
}
if (!window.onlineManager && typeof window.OnlineManager === 'function') {
  window.onlineManager = new window.OnlineManager();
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

function encodeMaskedClientFrame(text) {
  const data = Buffer.from(text, 'utf8');
  const mask = crypto.randomBytes(4);
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(6);
    header[0] = 0x81;
    header[1] = 0x80 | len;
    mask.copy(header, 2);
  } else {
    header = Buffer.alloc(8);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
    mask.copy(header, 4);
  }
  const masked = Buffer.alloc(len);
  for (let i = 0; i < len; i++) masked[i] = data[i] ^ mask[i % 4];
  return Buffer.concat([header, masked]);
}

(async () => {
  console.log('=== TEST 1: ĐẦY ĐỦ 13 NHÂN VẬT Ở MỌI NƠI CHỌN TƯỚNG & NÚT RAID TRONG ĐẤU ONLINE ===');
  check(indexHtml.includes('id="btn-online-raid-mode"'), 'index.html có nút RAID MODE bên trong sảnh Đấu Online');
  const expectedHeroIds = [
    'nghi', 'bichlam', 'dinhan', 'hoanganh', 'dunghai', 'vananh',
    'tiendang', 'thienkhanh', 'huavudai', 'giangmanh', 'vinhtam', 'danhthuan', 'daotu'
  ];
  for (const id of expectedHeroIds) {
    check(window.CHAR_SLOTS.some((s) => s.id === id), `CHAR_SLOTS có đầy đủ ${id}`);
    check(window.TRAINING_CHARACTERS.some((c) => c.id === id), `TRAINING_CHARACTERS có đầy đủ ${id}`);
  }

  const sm = window.saveManager;
  sm.resetProgress();
  const om = window.onlineManager;
  om.connected = true;
  const sentPackets = [];
  om._testTransport = (pkt) => sentPackets.push(pkt);

  om.setLobbyMode('pvp');
  om._populateCharOptions();
  const onlineSel = document.getElementById('online-char-select');
  const inRoomSel = document.getElementById('online-inroom-char');
  for (const id of expectedHeroIds) {
    check(onlineSel.children.some((o) => o.value === id), `#online-char-select có lựa chọn ${id}`);
    check(inRoomSel.children.some((o) => o.value === id), `#online-inroom-char có lựa chọn ${id}`);
  }

  console.log('\n=== TEST 2: CHỈ KHI SỞ HỮU NHÂN VẬT MỚI ĐƯỢC VÀO PVP 1V1 ===');
  const nghiOpt = onlineSel.children.find((o) => o.value === 'nghi');
  const danhThuanOpt = onlineSel.children.find((o) => o.value === 'danhthuan');
  const giangManhOpt = onlineSel.children.find((o) => o.value === 'giangmanh');
  check(nghiOpt && nghiOpt.disabled === false, 'Nhân vật đã sở hữu (nghi) được phép chọn trong PvP');
  check(danhThuanOpt && danhThuanOpt.disabled === true, 'Nhân vật chưa sở hữu (danhthuan) bị khóa trong #online-char-select ở PvP');
  check(giangManhOpt && giangManhOpt.disabled === true, 'Nhân vật chưa sở hữu (giangmanh) bị khóa trong #online-char-select ở PvP');

  // Cố tình gán charId chưa sở hữu rồi gọi readProfileInputs / startQuickMatch / submitCreateRoom
  onlineSel.value = 'danhthuan';
  om.charId = 'danhthuan';
  om.readProfileInputs();
  check(om.charId === 'nghi', 'readProfileInputs tự động chặn & trả về tướng đã sở hữu khi ở chế độ PvP');

  sentPackets.length = 0;
  om.charId = 'giangmanh';
  onlineSel.value = 'giangmanh';
  om.startQuickMatch('pvp');
  check(!sentPackets.some((p) => p.type === 'quick_match' && p.charId === 'giangmanh'),
    'startQuickMatch PvP không gửi gói tìm trận với nhân vật chưa sở hữu');

  sentPackets.length = 0;
  om.charId = 'daotu';
  onlineSel.value = 'daotu';
  om.submitCreateRoom();
  check(!sentPackets.some((p) => p.type === 'create_room' && p.charId === 'daotu'),
    'submitCreateRoom PvP không tạo phòng với nhân vật chưa sở hữu');

  console.log('\n=== TEST 3: KHU VỰC RAID VƯỢT ẢI — RƠI ĐÚNG ĐỒ RAID & MỞ KHÓA VÕ SĨ VÀO PVP ===');
  const rm = window.raidManager;
  check(!!rm && rm.getZones().length >= 4, 'RaidManager có >= 4 Khu Vực RAID theo Đại Toàn Thư 3');
  const thuyCac = rm.getZone('thuy_cac');
  const doanNghia = rm.getZone('doan_nghia');
  const banNgoc = rm.getZone('ban_ngoc');
  const tuCamThanh = rm.getZone('tu_cam_thanh');
  check(thuyCac.materialId === 'koi_jade' && doanNghia.materialId === 'taichi_hook',
    'Mỗi Khu Vực Raid rơi đúng vật phẩm riêng biệt (koi_jade vs taichi_hook)');

  // Bắt buộc: Raid KHÔNG được đổi nhân vật cốt truyện/shop — chỉ 2 tướng độc quyền Raid
  const allUnlockIds = rm.getZones().flatMap((z) => (z.unlockTargets || []).map((t) => t.charId));
  check(allUnlockIds.length === 2 && allUnlockIds.includes('danhthuan') && allUnlockIds.includes('daotu'),
    `Raid chỉ cho đổi 2 tướng độc quyền Raid (danhthuan, daotu) — thực tế: [${allUnlockIds.join(', ')}]`);
  check(banNgoc.unlockTargets.length === 0 && tuCamThanh.unlockTargets.length === 0,
    'Raid III & Raid IV đã bỏ toàn bộ nhân vật cốt truyện (chỉ thưởng Kho Báu tài nguyên)');
  sm.addRaidMaterial('jade_covenant', 99);
  sm.addRaidMaterial('crimson_core', 99);
  check(rm.claimUnlock('ban_ngoc', 'huavudai').ok === false && rm.claimUnlock('tu_cam_thanh', 'vinhtam').ok === false,
    'claimUnlock chặn tuyệt đối việc đổi nhân vật cốt truyện (Hứa Vũ Đại / Triệu Vinh Tâm) từ Raid');

  // Kiểm tra ảnh trực quan của tất cả Raid zones tồn tại trên ổ đĩa
  const repoRootDir = path.resolve(__dirname, '..');
  const allImgPaths = rm.getZones().flatMap((z) => [z.bannerImg, z.zoneAvatar, ...z.stages.map((s) => s.avatar)]).filter(Boolean);
  const missingImgs = allImgPaths.filter((p) => !fs.existsSync(path.join(repoRootDir, p)));
  check(allImgPaths.length >= 16 && missingImgs.length === 0,
    `Toàn bộ ảnh trực quan Raid (${allImgPaths.length} ảnh) đều tồn tại hợp lệ (thiếu: ${missingImgs.length})`);

  // Khởi chạy Raid I (Thiên Trì Thủy Các - độ khó Tinh Anh)
  const started = rm.launchRaid('thuy_cac', 'elite');
  check(started === true && window.game.isRaid === true && rm.activeRaid.stageIndex === 0,
    'launchRaid khởi chạy thành công Ải 1/3 của Raid Thiên Trì Thủy Các');
  check(window.game.enemies.length >= 3, 'Ải 1/3 sinh đầy đủ đợt lính đột kích');

  // Dọn Ải 1/3 -> kiểm tra hồi 30% máu & chuyển Ải 2/3 (BossThiếtQuyền)
  window.game.player.hp = 500;
  window.game.enemies.forEach((e) => { e.hp = 0; e.isDead = true; });
  rm.update(0.1);
  check(window.game.player.hp > 500 && rm.activeRaid.stageTransitionPending === true,
    'Xong Ải 1/3 hồi +30% HP và chuẩn bị sang Ải 2/3');
  rm._spawnStageEncounter(1);
  check(rm.activeRaid.stageIndex === 1 && window.game.currentBoss && window.game.currentBoss.type === 'boss_thietquyen',
    'Ải 2/3 triệu hồi Phó Trùm Võ Sĩ Thiết Quyền');

  // Chuyển sang Ải 3/3 (BossLongVuong) và hạ Trùm Cuối
  rm._spawnStageEncounter(2);
  check(rm.activeRaid.stageIndex === 2 && window.game.currentBoss && window.game.currentBoss.type === 'boss_longvuong',
    'Ải 3/3 triệu hồi Trùm Cuối Long Vương');

  const goldBeforeRaid = sm.getGold();
  const matBeforeRaid = sm.getRaidMaterial('koi_jade');
  window.game.enemies.forEach((e) => { e.hp = 0; e.isDead = true; });
  rm.update(0.1);
  check(window.game.state === 'STAGE_CLEAR' && window.game.isRaid === false, 'Hạ Boss cuối Ải 3/3 kết thúc thắng lợi RAID');
  check(sm.getRaidMaterial('koi_jade') === matBeforeRaid + 5,
    `Hoàn thành Raid Tinh Anh rơi đúng +5 Lệnh Bài Cá Koi Ngọc (thực tế: ${sm.getRaidMaterial('koi_jade')})`);
  check(sm.getGold() >= goldBeforeRaid + 750, 'Hoàn thành Raid cộng đầy đủ Vàng thưởng');
  check(sm.data.raidClears.thuy_cac && sm.data.raidClears.thuy_cac.count === 1, 'Lưu kỷ lục raidClears vào SaveManager');

  // Cho đủ Ấn Tín Thái Cực (Raid II) KHÔNG thể mở khóa Đình Danh Thuần (Raid I)
  sm.addRaidMaterial('taichi_hook', 20);
  const wrongMatUnlock = rm.claimUnlock('thuy_cac', 'danhthuan');
  check(wrongMatUnlock.ok === false && wrongMatUnlock.reason === 'insufficient_material',
    `Không đủ Lệnh Bài Cá Koi Ngọc (dù dư đồ Raid II) -> chặn mở khóa Đình Danh Thuần (${JSON.stringify(wrongMatUnlock)})`);

  // Cày thêm Lệnh Bài Cá Koi Ngọc đủ 12 -> mở khóa Đình Danh Thuần
  sm.addRaidMaterial('koi_jade', 7); // 5 + 7 = 12
  const okUnlock = rm.claimUnlock('thuy_cac', 'danhthuan');
  check(okUnlock.ok === true && okUnlock.remaining === 0, 'Đủ 12 Lệnh Bài Cá Koi Ngọc mở khóa thành công Đình Danh Thuần');
  check(sm.isCharacterUnlocked('danhthuan') === true, 'Đình Danh Thuần được ghi nhận đã sở hữu sau khi đổi đồ Raid');

  // Sau khi sở hữu Đình Danh Thuần -> kiểm tra sanitize giữ nguyên & PVP cho phép xuất chiến!
  const reloaded = sm.sanitize(JSON.parse(JSON.stringify(sm.data)));
  check(reloaded.unlockedCharacters.includes('danhthuan') && reloaded.raidMaterials.taichi_hook === 20,
    'SaveManager.sanitize bảo toàn nhân vật mở khóa từ Raid và kho vật phẩm Raid');

  om.setLobbyMode('pvp');
  om._populateCharOptions('danhthuan');
  const unlockedOpt = document.getElementById('online-char-select').children.find((o) => o.value === 'danhthuan');
  check(unlockedOpt && unlockedOpt.disabled === false && om.charId === 'danhthuan',
    'Sau khi mở khóa Đình Danh Thuần ở Raid, PvP 1v1 mở khóa & cho phép xuất chiến!');

  console.log('\n=== TEST 4: SERVER PVP CHECK CHO TÀI KHOẢN ĐÃ CÓ CLOUD SAVE ===');
  const { createOnlineServer, decodeWsFrames } = require('../server.js');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vovinam-raid-pvp-'));
  const accountsFile = path.join(tmpDir, 'accounts.json');
  const { server } = createOnlineServer(path.resolve(__dirname, '..'), {
    accountsFile,
    coopLedger: { bossMinFightMs: 60, burst: 1200, maxDps: 2000 }
  });
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const port = server.address().port;

  let ws;
  try {
    const reg = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'raid_tester', password: 'pass123' })
    });
    const { token } = await reg.json();
    // Ghi cloud save chỉ mới sở hữu 'nghi'
    const saveRes = await fetch(`http://127.0.0.1:${port}/api/auth/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ save: { unlockedCharacters: ['nghi'], updatedAt: Date.now() } })
    });
    check(saveRes.status === 200, 'POST /api/auth/save lưu cloud save thành công');

    ws = await new Promise((resolve, reject) => {
      const sock = net.connect(port, '127.0.0.1');
      let upgraded = false;
      let buf = Buffer.alloc(0);
      const msgs = [];
      const waiters = [];
      const key = crypto.randomBytes(16).toString('base64');
      sock.on('connect', () => {
        sock.write(`GET /ws HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
      });
      sock.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        if (!upgraded) {
          const endIdx = buf.indexOf('\r\n\r\n');
          if (endIdx === -1) return;
          upgraded = true;
          buf = buf.subarray(endIdx + 4);
          resolve({
            send: (o) => sock.write(encodeMaskedClientFrame(JSON.stringify(o))),
            waitFor: (t, ms = 1500) => {
              const idx = msgs.findIndex((m) => m.type === t);
              if (idx >= 0) return Promise.resolve(msgs.splice(idx, 1)[0]);
              return new Promise((res, rej) => {
                const timer = setTimeout(() => rej(new Error(`Timeout waiting ${t}`)), ms);
                waiters.push({ type: t, res: (m) => { clearTimeout(timer); res(m); } });
              });
            },
            close: () => { try { sock.destroy(); } catch (_) {} }
          });
        }
        if (upgraded && buf.length > 0) {
          const parsed = decodeWsFrames(buf);
          buf = parsed.remaining;
          for (const f of parsed.frames) {
            if (f.opcode === 0x1) {
              const m = JSON.parse(f.payload.toString('utf8'));
              const wIdx = waiters.findIndex((w) => w.type === m.type);
              if (wIdx >= 0) waiters.splice(wIdx, 1)[0].res(m);
              else msgs.push(m);
            }
          }
        }
      });
      sock.on('error', reject);
    });

    await ws.waitFor('welcome');
    ws.send({ type: 'hello', accountToken: token });
    ws.send({ type: 'create_room', mode: 'pvp', name: 'HackTest', charId: 'daotu' });
    const errPkt = await ws.waitFor('error_msg');
    check(errPkt && errPkt.message.includes('SỞ HỮU'), 'Server WS chặn tạo phòng PvP với võ sĩ chưa sở hữu trong cloud save');

    ws.send({ type: 'create_room', mode: 'pvp', name: 'ValidTest', charId: 'nghi' });
    const okRoom = await ws.waitFor('room_joined');
    check(okRoom && okRoom.room && okRoom.room.mode === 'pvp', 'Server WS cho phép tạo phòng PvP với võ sĩ đã sở hữu (nghi)');

    console.log('\n=== TEST 5: SERVER & CLIENT RAID ONLINE 2P (MỞ PHÒNG CHUNG VỚI BẠN) ===');
    // Helper kết nối WS thứ 2 cho Đồng đội
    const connectWs = () => new Promise((resolve, reject) => {
      const sock = net.connect(port, '127.0.0.1');
      let upgraded = false;
      let buf = Buffer.alloc(0);
      const msgs = [];
      const waiters = [];
      const key = crypto.randomBytes(16).toString('base64');
      sock.on('connect', () => {
        sock.write(`GET /ws HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
      });
      sock.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        if (!upgraded) {
          const endIdx = buf.indexOf('\r\n\r\n');
          if (endIdx === -1) return;
          upgraded = true;
          buf = buf.subarray(endIdx + 4);
          resolve({
            send: (o) => sock.write(encodeMaskedClientFrame(JSON.stringify(o))),
            waitFor: (t, ms = 1500) => {
              const idx = msgs.findIndex((m) => m.type === t);
              if (idx >= 0) return Promise.resolve(msgs.splice(idx, 1)[0]);
              return new Promise((res, rej) => {
                const timer = setTimeout(() => rej(new Error(`Timeout waiting ${t}`)), ms);
                waiters.push({ type: t, res: (m) => { clearTimeout(timer); res(m); } });
              });
            },
            close: () => { try { sock.destroy(); } catch (_) {} }
          });
        }
        if (upgraded && buf.length > 0) {
          const parsed = decodeWsFrames(buf);
          buf = parsed.remaining;
          for (const f of parsed.frames) {
            if (f.opcode === 0x1) {
              const m = JSON.parse(f.payload.toString('utf8'));
              const wIdx = waiters.findIndex((w) => w.type === m.type);
              if (wIdx >= 0) waiters.splice(wIdx, 1)[0].res(m);
              else msgs.push(m);
            }
          }
        }
      });
      sock.on('error', reject);
    });

    ws.send({ type: 'create_room', mode: 'raid', raidId: 'thuy_cac', diffId: 'elite', name: 'HostRaid', charId: 'nghi' });
    const raidRoomHost = await ws.waitFor('room_joined');
    const raidCode = raidRoomHost && raidRoomHost.room && raidRoomHost.room.code;
    check(raidRoomHost && raidRoomHost.room.mode === 'raid' && raidRoomHost.room.raidId === 'thuy_cac' && raidRoomHost.room.diffId === 'elite',
      `Host mở phòng Raid Online 2P thành công (#${raidCode})`);

    const ws2 = await connectWs();
    try {
      await ws2.waitFor('welcome');
      ws2.send({ type: 'hello', name: 'FriendRaid' });
      ws2.send({ type: 'join_room', code: raidCode, name: 'FriendRaid', charId: 'vananh' });
      const raidRoomGuest = await ws2.waitFor('room_joined');
      check(raidRoomGuest && raidRoomGuest.room && raidRoomGuest.room.mode === 'raid' && raidRoomGuest.slot === 2,
        'Đồng đội vào phòng Raid Online 2P bằng mã phòng');

      ws.send({ type: 'toggle_ready', ready: true });
      ws2.send({ type: 'toggle_ready', ready: true });
      await ws.waitFor('room_updated');
      await ws2.waitFor('room_updated');

      ws.send({ type: 'start_match' });
      const startedHost = await ws.waitFor('match_started');
      const startedGuest = await ws2.waitFor('match_started');
      check(startedHost.room.mode === 'raid' && startedGuest.room.mode === 'raid',
        'Server phát match_started chế độ Raid Online 2P cho cả Host & Đồng đội');

      // Kiểm tra handleOnlineVictory trên client đồng đội nhận thưởng đúng vật phẩm Raid (sau khi Host & Guest chiến đấu và hạ Boss)
      const koiBeforeOnline = sm.getRaidMaterial('koi_jade');
      const raidEpoch = startedHost.room.matchEpoch;
      ws.send({ type: 'coop_enemies_sync', epoch: raidEpoch, syncSeq: 1, enemies: [{ netId: 'raid_boss_1', isBoss: true, x: 680, y: 580, hp: 1000, maxHp: 1000, isDead: false }] });
      await ws2.waitFor('coop_enemies_sync');
      ws.send({ type: 'player_state', epoch: raidEpoch, state: { seq: 1, x: 620, y: 580, hp: 1080, maxHp: 1080, state: 'ultimate_barrage' } });
      await ws2.waitFor('player_state');
      ws.send({ type: 'player_state', epoch: raidEpoch, state: { seq: 2, x: 630, y: 580, hp: 1080, maxHp: 1080, state: 'kick_roundhouse' } });
      await ws2.waitFor('player_state');
      ws2.send({ type: 'coop_hit_enemy', epoch: raidEpoch, hitSeq: 1, netId: 'raid_boss_1', damage: 240 });
      await ws.waitFor('coop_hit_enemy');
      ws2.send({ type: 'coop_hit_enemy', epoch: raidEpoch, hitSeq: 2, netId: 'raid_boss_1', damage: 240 });
      await ws.waitFor('coop_hit_enemy');
      await new Promise((r) => setTimeout(r, 80));
      ws.send({ type: 'coop_enemies_sync', epoch: raidEpoch, syncSeq: 2, enemies: [{ netId: 'raid_boss_1', isBoss: true, x: 680, y: 580, hp: 0, maxHp: 1000, isDead: true }], cleared: true });
      await ws2.waitFor('coop_enemies_sync');
      ws.send({ type: 'coop_stage_ended', epoch: raidEpoch, result: 'victory', raidId: 'thuy_cac', diffId: 'elite', timeSec: 45, rank: 'S' });
      const guestEnd = await ws2.waitFor('coop_stage_ended');
      check(guestEnd && guestEnd.result === 'victory' && guestEnd.raidId === 'thuy_cac' && guestEnd.diffId === 'elite',
        'Server đồng bộ coop_stage_ended kèm raidId & diffId cho Đồng đội');
      rm.handleOnlineVictory(guestEnd.raidId, guestEnd.diffId, guestEnd.timeSec, guestEnd.rank);
      check(sm.getRaidMaterial('koi_jade') === koiBeforeOnline + 5,
        'Đồng đội đánh Raid Online 2P nhận đúng +5 Lệnh Bài Cá Koi khi thắng trận');
      rm.cancel();
    } finally {
      ws2.close();
    }
  } finally {
    if (ws) ws.close();
    server.close();
  }

  console.log('\n=== TEST 6: BUFF [L] PHÓ VĂN ANH + HIỆU ỨNG SIÊU TRỘM ÁNH TRĂNG & QUỶ DẠ XOA ===');
  const fx = new window.EffectManager();
  window.effectManager = fx;
  window.game = window.game || {};
  const vaPlayer = new window.Player(300, 580);
  vaPlayer.setCharacter('vananh');
  vaPlayer.equippedSkin = 'default';
  vaPlayer.stamina = 40;
  vaPlayer.maxStamina = 100;
  const mockEnemy = {
    x: 375, y: 580, isDead: false, hp: 300, poise: 100,
    speedMul: 1, blindTimer: 0, slowTimer: 0,
    takeDamage(dmg) { this.hp -= dmg; }
  };
  window.game.enemies = [mockEnemy];
  const dCtx = { dodgeSpeed: 440, dir: 1 };
  window.CharacterRegistry.onDodge(vaPlayer, dCtx);
  check(vaPlayer.dodgeIframeMul >= 1.12 && dCtx.dodgeSpeed === 485,
    'Phó Văn Anh [L] giữ tốc độ né sau nerf (485) & i-frame (+12%)');
  check(vaPlayer.nextHitCrit === false && vaPlayer.stamina === 46 && vaPlayer.auraArmor === 'gold',
    'Phó Văn Anh [L] bỏ nạp Chí Mạng miễn phí, hồi +6 Thể Lực & bật Giáp Kim Cang 0.45s');
  check(mockEnemy.blindTimer >= 0.8 && mockEnemy.slowTimer >= 1.0 && mockEnemy.poise === 96 && mockEnemy.hp === 294,
    'Phó Văn Anh [L] nổ khói làm Mù 0.8s, Chậm 1.0s, trừ 4 Poise & gây sát thương khói sau nerf lên địch gần');

  // Kiểm tra skin Siêu Trộm Ánh Trăng (vananh + sieutrom)
  vaPlayer.equippedSkin = 'sieutrom';
  vaPlayer._pose = { torso: 0 };
  vaPlayer.state = 'run';
  vaPlayer.vx = 355;
  vaPlayer.z = 0;
  vaPlayer._phantomRunFxTimer = 0;
  window.CharacterRegistry.updatePassives(vaPlayer, 0.016, [mockEnemy]);
  check(fx.serpentFx.some((s) => s.kind === 'phantom_run_trail') && fx.ghostTrails.length > 0,
    'Siêu Trộm Ánh Trăng khi chạy tạo tàn ảnh ảo ảnh + lá bài & lông vũ bay');

  window.CharacterRegistry.emitSkillVFX(vaPlayer, 'hook_run', 0.25, 0.35, fx);
  check(fx.serpentFx.some((s) => s.kind === 'phantom_joker_shot'),
    'Siêu Trộm Ánh Trăng [Shift+J] cầm Súng Bài bắn quân bài JOKER');

  window.CharacterRegistry.emitSkillVFX(vaPlayer, 'counter_hand_strike', 0.30, 0.40, fx);
  window.CharacterRegistry.emitSkillVFX(vaPlayer, 'counter_leg_strike', 0.30, 0.40, fx);
  check(fx.serpentFx.some((s) => s.kind === 'phantom_moon_crescent'),
    'Siêu Trộm Ánh Trăng [U+J] & [U+K] bung Joker, bồ câu & Nguyệt Cước Ảo Ảnh');

  const stDef = window.CharacterRegistry.get('vananh');
  const poseU = { stage5: () => ({ windup: 0.2, strike: 0.8, overshoot: 0.2, follow: 0.4, recover: 0 }), lerp: (a, b, t) => a + (b - a) * t, beat: () => 0.7, clamp: (v) => Math.max(0, Math.min(1, v)), easeInOut: (t) => t };
  const P = {};
  check(stDef.animation.poses.run(P, { t: 0.4, e: vaPlayer }) === true &&
        stDef.animation.poses.hook_run(P, { U: poseU, p: 0.35, e: vaPlayer }) === true &&
        stDef.animation.poses.dodge(P, { U: poseU, p: 0.4, e: vaPlayer }) === true &&
        stDef.animation.poses.counter_hand_strike(P, { U: poseU, p: 0.4, e: vaPlayer }) === true &&
        stDef.animation.poses.counter_leg_strike(P, { U: poseU, p: 0.4, e: vaPlayer }) === true,
    'Tất cả pose Siêu Trộm (Chạy, Shift+J, L, U+J, U+K) trả về hoạt ảnh riêng');

  // Kiểm tra skin Quỷ Dạ Xoa (thienkhanh + quydaxoa)
  const tkPlayer = new window.Player(420, 580);
  tkPlayer.setCharacter('thienkhanh');
  tkPlayer.equippedSkin = 'quydaxoa';
  tkPlayer._pose = { torso: 0 };
  tkPlayer.state = 'run';
  tkPlayer.vx = 340;
  tkPlayer.z = 0;
  tkPlayer._oniRunFxTimer = 0;
  window.CharacterRegistry.updatePassives(tkPlayer, 0.016, [mockEnemy]);
  check(fx.particles.length > 0 && fx.ghostTrails.length >= 2,
    'Quỷ Dạ Xoa khi chạy tạo tàn ảnh huyết đỏ & tàn tro quỷ khí');

  window.CharacterRegistry.emitSkillVFX(tkPlayer, 'dodge', 0.01, 0.08, fx);
  window.CharacterRegistry.emitSkillVFX(tkPlayer, 'counter_hand_strike', 0.24, 0.32, fx);
  window.CharacterRegistry.emitSkillVFX(tkPlayer, 'counter_leg_strike', 0.24, 0.32, fx);
  window.CharacterRegistry.emitSkillVFX(tkPlayer, 'wk', 0.30, 0.40, fx);
  check(fx.serpentFx.some((s) => s.kind === 'oni_shadow_step') &&
        fx.serpentFx.some((s) => s.kind === 'oni_cross_claw') &&
        fx.serpentFx.some((s) => s.kind === 'oni_hell_wheel'),
    'Quỷ Dạ Xoa [L], [U+J], [U+K], [W+K] phát đủ hiệu ứng Mặt Nạ Thuấn Bộ, Vuốt Quỷ X & Xích Hỏa Quỷ Luân');

  const tkDef = window.CharacterRegistry.get('thienkhanh');
  check(tkDef.animation.poses.dodge(P, { U: poseU, p: 0.4, e: tkPlayer }) === true &&
        tkDef.animation.poses.counter_hand_strike(P, { U: poseU, p: 0.4, e: tkPlayer }) === true &&
        tkDef.animation.poses.counter_leg_strike(P, { U: poseU, p: 0.4, e: tkPlayer }) === true &&
        tkDef.animation.poses.elbow_strike(P, { U: poseU, p: 0.4, e: tkPlayer }) === true &&
        tkDef.animation.poses.wk(P, { U: poseU, p: 0.4, e: tkPlayer }) === true,
    'Tất cả pose Quỷ Dạ Xoa (L, U+J, U+K, S+J, W+K) trả về hoạt ảnh riêng');

  // Render kiểm tra an toàn không crash Canvas
  const noOp = () => {};
  const mockCtx = new Proxy({ save: noOp, restore: noOp, createLinearGradient: () => ({ addColorStop: noOp }), createRadialGradient: () => ({ addColorStop: noOp }), roundRect: noOp }, {
    get(target, prop) { return prop in target ? target[prop] : noOp; }
  });
  fx.update(0.05);
  fx.renderWorld(mockCtx, { x: 0, y: 0 });
  check(true, 'EffectManager.update & renderWorld vẽ toàn bộ hiệu ứng mới an toàn (không lỗi runtime)');

  console.log(`\n🎉 TẤT CẢ ${passed} KIỂM THỬ RAID MODE & PVP OWNERSHIP ĐỀU ĐẠT PASS!`);
  process.exit(0);
})();
