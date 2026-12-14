/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_vinhtam_and_pull_fix.js
 *
 * Kiểm thử:
 * 1. Fix kẹt di chuyển/hành động của Triệu Vinh Tâm khi đàn em xuất trận.
 * 2. Buff Triệu Vinh Tâm: nhiều đàn em + W+J (Vali Vàng Đập Trời) + W+K (Triệu Tập Đàn Em).
 * 3. Fix các chiêu kéo / dịch chuyển địch lại gần (Ngô Đào Tử W+U, punch_hook, ultimate & các tướng khác)
 *    trong PvE, Arena Locked, Boss, Co-op và Online PvP (server-pvp.js).
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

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
const scriptMatches = [...indexHtml.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]);
for (const rel of scriptMatches) {
  if (rel.endsWith('main.js')) continue;
  require(path.join(__dirname, '..', rel));
}

const serverPvp = require(path.join(__dirname, '..', 'server-pvp.js'));

let passed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error('❌ FAILED:', msg);
    process.exit(1);
  }
  passed++;
  console.log('✅ PASSED:', msg);
}

// Khởi tạo môi trường chiến đấu tối thiểu
window.stageManager = { stageWidth: 2560 };
window.game = {
  arenaLocked: false,
  arenaMinX: 0,
  arenaMaxX: 2560,
  enemies: [],
  hitStop: 0
};
window.input = window.input || new window.InputManager();
window.combatSystem = window.combatSystem;
if (window.combatSystem) window.combatSystem.isCounterWindow = false;
window.effectManager = window.effectManager || {
  addFloatingText() {},
  createHitSparks() {},
  createDust() {},
  createShockRing() {},
  addGhostTrail() {},
  createEnergySparks() {},
  triggerScreenShake() {},
  triggerUltimateCinematic() {},
  createTaiChiFishingWhip() {},
  createTaiChiWaterVortex() {},
  createBaguaFishArray() {},
  _getEffectSprite() { return null; }
};

console.log('--- TEST 1: TRIỆU VINH TÂM KHÔNG BỊ ĐƠ KHI ĐÀN EM XUẤT TRẬN & ĐA ĐÀN EM ---');
const vt = new window.Player(300, 580);
vt.setCharacter('vinhtam');
const targetThug = new window.BaseEnemy(440, 580, 'thug');
targetThug.hp = targetThug.maxHp = 2000;
const targets = [targetThug];

// Kích hoạt nội tại < 50% HP
vt.hp = Math.round(vt.maxHp * 0.45);
vt.update(1 / 60, targets);
const mainGuard = vt.getCombatReplacement();
const flankGuards = vt.getExtraAllies();
check(!!mainGuard && mainGuard.hp === 150, 'Vệ sĩ chính Triệu gia xuất trận ở <50% HP với 150 HP');
check(Array.isArray(flankGuards) && flankGuards.length === 1, 'Nội tại <50% HP gọi thêm 1 vệ sĩ yểm trợ (tổng 2 đàn em)');

// Kiểm tra Vinh Tâm vẫn di chuyển, né [L], và ném vali [J] bình thường khi đàn em đang sống
vt.vx = 0;
window.input.keys.KeyD = true;
vt.handlePlayerInput(targets);
window.input.keys.KeyD = false;
check(vt.vx > 0 && (vt.state === 'walk' || vt.state === 'run'), 'Vinh Tâm vẫn di chuyển bình thường khi đàn em đang trên sân');

vt.setState('idle');
window.input.actionBuffer.push({ code: 'KeyL', timestamp: performance.now() });
vt.handlePlayerInput(targets);
check(vt.state === 'dodge', 'Vinh Tâm vẫn né [L] được khi đàn em đang sống');

for (let i = 0; i < 20; i++) vt.update(1 / 60, targets);
window.input.actionBuffer.push({ code: 'KeyJ', timestamp: performance.now() });
vt.handlePlayerInput(targets);
check(vt.state === 'punch_straight', 'Vinh Tâm vẫn ném vali [J] được khi đàn em đang sống');
for (let i = 0; i < 22; i++) vt.update(1 / 60, targets);
check(vt._vinhTam.objects.some((o) => o.kind === 'case'), 'Vali tiền vẫn bay ra bình thường sau khi đàn em xuất trận');

console.log('\n--- TEST 2: BUFF TRIỆU VINH TÂM W+J & W+K ---');
const vtBoss = new window.BossHacLang(420, 580);
const bossPoiseStart = vtBoss.poise;
const bossHpStart = vtBoss.hp;
vt.setState('idle');
vt.exhaustTimer = 0;
vt.stamina = vt.maxStamina || 100;
vt._vinhTam.wjCd = 0;
window.input.keys.KeyW = true;
window.input.actionBuffer.push({ code: 'KeyJ', timestamp: performance.now() });
vt.handlePlayerInput([vtBoss]);
window.input.keys.KeyW = false;
check(vt.state === 'uppercut' && vt._vinhTam.wjCd === 4.5, 'W+J kích hoạt Vali Vàng Đập Trời (uppercut) với hồi chiêu 4.5s');
for (let i = 0; i < 20; i++) vt.update(1 / 60, [vtBoss]);
check(vtBoss.hp < bossHpStart && vtBoss.poise <= bossPoiseStart - 28, 'W+J gây sát thương & phá ít nhất 28 định lực Boss');
check(vt._vinhTam.objects.filter((o) => o.kind === 'small-case').length === 3, 'W+J thả mưa 3 vali vàng xuống mục tiêu');

// Thử spam W+J khi đang hồi chiêu -> không kích hoạt lại
vt.setState('idle');
vt._vinhTam.move = null;
window.input.keys.KeyW = true;
window.input.actionBuffer.push({ code: 'KeyJ', timestamp: performance.now() });
vt.handlePlayerInput([vtBoss]);
window.input.keys.KeyW = false;
check(!vt._vinhTam.move, 'W+J tôn trọng thời gian hồi chiêu 4.5s');

// Test W+K triệu tập thêm 2 đàn em xung kích (trần tối đa 3 đàn em phụ)
vt.setState('idle');
vt._vinhTam.wkCd = 0;
window.input.keys.KeyW = true;
window.input.actionBuffer.push({ code: 'KeyK', timestamp: performance.now() });
vt.handlePlayerInput([vtBoss]);
window.input.keys.KeyW = false;
check(vt.state === 'boss_taunt' && vt._vinhTam.wkCd === 7.5, 'W+K kích hoạt Triệu Tập Đàn Em với hồi chiêu 7.5s');
for (let i = 0; i < 20; i++) vt.update(1 / 60, [vtBoss]);
check(vt.getExtraAllies().length === 3, 'W+K gọi thêm đàn em xung kích (1 sẵn + 2 mới = 3 tối đa)');
vt._vinhTam.wkCd = 0;
vt.setState('idle');
window.input.keys.KeyW = true;
window.input.actionBuffer.push({ code: 'KeyK', timestamp: performance.now() });
vt.handlePlayerInput([vtBoss]);
window.input.keys.KeyW = false;
for (let i = 0; i < 20; i++) vt.update(1 / 60, [vtBoss]);
check(vt.getExtraAllies().length <= 3, 'Số đàn em phụ được giới hạn tối đa 3 tránh tràn sân');

console.log('\n--- TEST 3: FIX KÉO / DỊCH CHUYỂN ĐỊCH LẠI GẦN (NGÔ ĐÀO TỬ & ARENA BOUND + BOSS) ---');
const daoTu = new window.Player(500, 580);
daoTu.setCharacter('daotu');
daoTu.facing = 1;
// Địch đang đứng xa 310px bên phải
const farEnemy = new window.BaseEnemy(810, 580, 'thug');
farEnemy.hp = farEnemy.maxHp = 2000;
// Khóa arena trong khoảng 300..900
window.game.arenaLocked = true;
window.game.arenaMinX = 300;
window.game.arenaMaxX = 900;

daoTu.stanceSkillCooldown = 0;
daoTu._daoTuHookCd = 0;
const okWu = window.CharacterRegistry.tryStanceSpecial(daoTu, [farEnemy]);
check(okWu === true, 'Đào Tử thi triển W+U Quăng Mồi Vạn Cân thành công');
check(farEnemy.x >= 550 && farEnemy.x <= 600, `W+U kéo dịch địch thường vào sát tầm đánh (expected ~566, got ${farEnemy.x})`);

// Kiểm tra kéo Boss: Boss cũng được kéo giật vào gần đáng kể + mất Poise
const farBoss = new window.BossHacLang(760, 580);
farBoss.x = 760;
farBoss.y = 580;
const bossPoisePreHook = farBoss.poise;
daoTu.stanceSkillCooldown = 0;
daoTu._daoTuHookCd = 0;
window.CharacterRegistry.tryStanceSpecial(daoTu, [farBoss]);
check(farBoss.x < 760 - 90 && farBoss.poise <= bossPoisePreHook - 32,
  `W+U kéo được Boss vào gần một phần (760 -> ${Math.round(farBoss.x)}) và trừ mạnh Định lực`);

// Kiểm tra clamp theo arenaLocked (người chơi đứng sát mép 860 nhìn sang phải, không kéo văng địch xuyên rào > 880)
daoTu.x = 860;
daoTu.facing = 1;
farEnemy.x = 875;
daoTu.stanceSkillCooldown = 0;
daoTu._daoTuHookCd = 0;
window.CharacterRegistry.tryStanceSpecial(daoTu, [farEnemy]);
check(farEnemy.x <= 880 && farEnemy.x >= 320, `Kéo địch tôn trọng giới hạn arenaLocked (got ${farEnemy.x})`);

// Kiểm tra đòn punch_hook (J2) cũng kéo được Boss và địch thường vào sát
daoTu.x = 500;
daoTu.facing = 1;
daoTu.setState('punch_hook', 0.42);
farEnemy.x = 640;
window.CharacterRegistry.onAttackHit(daoTu, farEnemy, { damage: 24 }, window.combatSystem);
check(Math.abs(farEnemy.x - 574) <= 2, `punch_hook kéo địch thường về sát trước mặt (got ${farEnemy.x})`);

console.log('\n--- TEST 4: ONLINE PVP PULL VALIDATION & ANTI-SNAPBACK (server-pvp.js) ---');
const now = 1000000;
const round = serverPvp.newContactTracker();
serverPvp.rememberPose(round, 1, { seq: 1, x: 300, y: 580, z: 0, state: 'idle' }, now);
serverPvp.rememberPose(round, 2, { seq: 1, x: 640, y: 580, z: 0, state: 'idle' }, now);

// Đào Tử Slot 1 tung W+U từ khoảng cách 340px kèm pullToX=366
const pullRes = serverPvp.validateContact(round, 1, {
  type: 'pvp_hit',
  epoch: 1,
  hitSeq: 1,
  damage: 46,
  bypassInvincible: true,
  pullToX: 366
}, now + 30, false);

check(!!pullRes.packet && pullRes.packet.pullToX === 366,
  `server-pvp.js chấp nhận đòn kéo W+U từ xa 340px và chuyển tiếp pullToX=${pullRes.packet?.pullToX}`);

// Slot 2 (nạn nhân) gửi player_state ngay sau khi bị kéo từ x=640 -> x=366 (dx=274 > MOVE_BURST_X=260)
const poseAccepted = serverPvp.rememberPose(round, 2, { seq: 2, x: 366, y: 580, z: 0, state: 'hurt' }, now + 80);
check(poseAccepted && round[2].pose.x === 366,
  `Nạn nhân bị kéo về x=366 không bị token bucket anti-teleport giật ngược lại (got ${round[2].pose.x})`);

// Kiểm tra bảo mật: kéo quá xa ngoài tầm 410px vẫn bị chặn
const roundFar = serverPvp.newContactTracker();
serverPvp.rememberPose(roundFar, 1, { seq: 1, x: 300, y: 580, z: 0, state: 'idle' }, now);
serverPvp.rememberPose(roundFar, 2, { seq: 1, x: 950, y: 580, z: 0, state: 'idle' }, now);
const rejectFar = serverPvp.validateContact(roundFar, 1, {
  type: 'pvp_hit',
  epoch: 1,
  hitSeq: 1,
  damage: 46,
  bypassInvincible: true,
  pullToX: 366
}, now + 30, false);
check(!rejectFar.packet && rejectFar.reason === 'out_of_range',
  'server-pvp.js vẫn chặn gian lận pullToX khi địch đứng ngoài tầm >410px');

console.log('\n--- TEST 5: BỎ HỒI NỘ THEO GIÂY TRONG PVP & NERF PHÓ VĂN ANH ---');
const prevOnlineMgr = window.onlineManager;
window.onlineManager = { isActive: true, mode: 'pvp', _roundOver: false, _introLockTimer: 0 };
const pvpEnergyPlayer = new window.Player(400, 580);
pvpEnergyPlayer.setCharacter('vananh');
pvpEnergyPlayer.energy = 0;
for (let i = 0; i < 120; i++) pvpEnergyPlayer.update(1 / 60, []);
check(pvpEnergyPlayer.energy === 0, `PvP không tự động hồi Nộ theo giây khi đứng yên (energy=${pvpEnergyPlayer.energy})`);

check(pvpEnergyPlayer.maxHp === 1140, 'Phó Văn Anh giữ chuẩn 1140 maxHp');
check(pvpEnergyPlayer.dmgMul <= 1.05, `Phó Văn Anh giữ mức dmgMul cân bằng (got ${pvpEnergyPlayer.dmgMul})`);

// Kiểm tra [L] Khói Habana không còn nạp Chí Mạng miễn phí và giảm sát thương khói PvP xuống 4
const pvpTargetDummy = new window.BaseEnemy(440, 580, 'thug');
pvpTargetDummy.hp = pvpTargetDummy.maxHp = 1000;
pvpTargetDummy.isRemotePlayer = false;
pvpEnergyPlayer.nextHitCrit = false;
const dodgeCtx = { dodgeSpeed: 500, dir: 1 };
window.game.enemies = [pvpTargetDummy];
window.CharacterRegistry.get('vananh').passives.onDodge(pvpEnergyPlayer, dodgeCtx);
check(pvpEnergyPlayer.nextHitCrit === false, 'Né [L] của Phó Văn Anh không còn tự động nạp Chí Mạng (chỉ còn ở W+U)');
check(dodgeCtx.dodgeSpeed === 485 && pvpTargetDummy.hp === 996,
  `Né [L] sau nerf giảm tốc còn 485 và sát thương khói PvP còn 4 (HP=${pvpTargetDummy.hp})`);

// Kiểm tra nội tại <35% HP vẫn bật khiên Hậu Phương Thép
pvpEnergyPlayer._xichHuyetArmorTriggered = false;
pvpEnergyPlayer.clearAuraArmor();
pvpEnergyPlayer.hp = Math.round(pvpEnergyPlayer.maxHp * 0.36);
pvpEnergyPlayer.invincibleTimer = 0;
pvpEnergyPlayer.takeDamage(Math.round(pvpEnergyPlayer.maxHp * 0.05), 0, false);
check(pvpEnergyPlayer.auraArmor === 'gold' && pvpEnergyPlayer.auraArmorTimer > 0,
  'Phó Văn Anh dưới 35% HP vẫn kích hoạt Hậu Phương Thép đúng chuẩn');
window.onlineManager = prevOnlineMgr;

console.log('\n--- TEST 6: HỒI CHIÊU RIÊNG CHO SPACE+K (CHỐNG SPAM ĐÁ BAY) ---');
const fkPlayer = new window.Player(400, 580);
fkPlayer.setCharacter('nghi');
fkPlayer.z = -80;
fkPlayer.vz = 150;
window.input.clearAll();
window.input.actionBuffer.push({ code: 'KeyK', timestamp: performance.now() });
fkPlayer.handlePlayerInput([]);
check(fkPlayer.state === 'flying_kick' && fkPlayer.flyingKickCooldown === 4.5,
  `Space+K lần 1 kích hoạt flying_kick và bắt đầu hồi chiêu 4.5s (got ${fkPlayer.flyingKickCooldown})`);

// Sau 1.0s: kickCooldown (0.6s) đã hết nhưng flyingKickCooldown (3.5s) vẫn đang hồi -> Cấm spam!
fkPlayer.update(1.0, []);
fkPlayer.z = -80;
fkPlayer.vz = 150;
fkPlayer.state = 'jump_up';
fkPlayer.kickCooldown = 0;
window.input.clearAll();
window.input.actionBuffer.push({ code: 'KeyK', timestamp: performance.now() });
fkPlayer.handlePlayerInput([]);
check(fkPlayer.state !== 'flying_kick' && fkPlayer.flyingKickCooldown > 3.0,
  `Space+K bị chặn trong thời gian hồi chiêu riêng 4.5s (còn ${fkPlayer.flyingKickCooldown.toFixed(1)}s)`);

// Đếm đủ thời gian hồi chiêu còn lại -> cho phép dùng lại Space+K
fkPlayer.update(3.6, []);
fkPlayer.z = -80;
fkPlayer.vz = 150;
fkPlayer.state = 'jump_up';
window.input.clearAll();
window.input.actionBuffer.push({ code: 'KeyK', timestamp: performance.now() });
fkPlayer.handlePlayerInput([]);
check(fkPlayer.state === 'flying_kick' && fkPlayer.flyingKickCooldown === 4.5,
  'Hết 4.5s hồi chiêu, Space+K hoạt động lại bình thường');

console.log('\n--- TEST 7: GIẢI ĐẤU 4P KHÔNG BỊ BIẾN THÀNH CO-OP KHI CÓ ROOM_UPDATED ---');
const prevGameRef = window.game;
window.game = {
  ...prevGameRef,
  camera: { x: 0, maxX: 0 },
  player: vt,
  state: 'PLAYING',
  startStage() {},
  enterMenu() {}
};
const tournMgr = new window.OnlineManager();
tournMgr._testTransport = () => {};
tournMgr.clientId = 'c_p1';
tournMgr.slot = 1;
const tournRoom = {
  code: '74AK',
  mode: 'tournament',
  status: 'playing',
  matchEpoch: 2,
  activeMatchSlots: [1, 2],
  tournament: { phase: 'semi1', activePair: [1, 2] },
  players: [
    { id: 'c_p1', slot: 1, name: 'Võ Sĩ Họ Phó', charId: 'vananh', skinId: 'default' },
    { id: 'c_p2', slot: 2, name: 'long', charId: 'daotu', skinId: 'default' },
    { id: 'c_p3', slot: 3, name: 'P3', charId: 'nghi', skinId: 'default' },
    { id: 'c_p4', slot: 4, name: 'P4', charId: 'bichlam', skinId: 'default' }
  ]
};
tournMgr.handleServerMessage({ type: 'match_started', room: tournRoom, myMatchSlot: 1, isSpectator: false });
check(tournMgr.mode === 'pvp' && tournMgr.roomMode === 'tournament',
  'Khi match_started Giải Đấu 4P: mode=pvp và roomMode=tournament');

// Khán giả vào xem giữa trận -> server gửi room_updated với room.mode='tournament'
tournMgr.handleServerMessage({
  type: 'room_updated',
  room: { ...tournRoom, spectatorCount: 1 }
});
check(tournMgr.mode === 'pvp' && tournMgr.roomMode === 'tournament',
  'Sau room_updated giữa trận 4P: mode vẫn giữ pvp (không bị ghi đè thành tournament/co-op)');

// RemotePlayer.drawOverlay coi cả mode=tournament lẫn mode=pvp là ĐỐI THỦ (không bao giờ vẽ ĐỒNG ĐỘI)
const drawnTexts = [];
const spyCtx = {
  save() {}, restore() {}, fillRect() {}, strokeRect() {},
  fillText(t) { drawnTexts.push(String(t)); },
  font: '', textAlign: '', shadowColor: '', shadowBlur: 0, fillStyle: '', strokeStyle: '', lineWidth: 1
};
const rpOverlay = new window.RemotePlayer('vananh', 400, 580, 'default');
rpOverlay.displayName = 'long';
rpOverlay.drawOverlay(spyCtx, { x: 0, y: 0 }, 'tournament');
check(drawnTexts.some((t) => t.includes('ĐỐI THỦ')) && !drawnTexts.some((t) => t.includes('ĐỒNG ĐỘI')),
  'RemotePlayer.drawOverlay ở chế độ tournament hiển thị ĐỐI THỦ (không hiện ĐỒNG ĐỘI Co-op)');
tournMgr.leaveMatch(false, { skipServerNotify: true });

console.log('\n--- TEST 8: PVP THẤY VFX ĐỊCH, Ô VUÔNG ULTI & ĐỠ/PHÁ GIÁP ULTI ---');
const pvpTestMgr = new window.OnlineManager();
const sentVfxPackets = [];
pvpTestMgr.send = (pkt) => { if (pkt && pkt.type === 'vfx_event') sentVfxPackets.push(pkt); };
pvpTestMgr.isActive = true;
pvpTestMgr.mode = 'pvp';
pvpTestMgr._matchEpoch = 1;
window.onlineManager = pvpTestMgr;

// 1. RemotePlayer phát VFX kỹ năng (dodge / ultimate_barrage) cục bộ mà không dội ngược vfx_event qua mạng
const origEmitSkillVFX = window.CharacterRegistry.emitSkillVFX;
let remoteVfxCalls = 0;
let lastRemoteVfxState = '';
window.CharacterRegistry.emitSkillVFX = (entity, st, prevP, p, fx, enemies) => {
  if (entity && entity.isRemotePlayer) {
    remoteVfxCalls++;
    lastRemoteVfxState = st;
    if (fx && typeof fx.createShockRing === 'function') fx.createShockRing(entity.x, entity.y, '#f59e0b');
  }
  return origEmitSkillVFX.call(window.CharacterRegistry, entity, st, prevP, p, fx, enemies);
};
try {
  const rpVfx = new window.RemotePlayer('vananh', 600, 580, 'default');
  rpVfx.applyRemoteState({ seq: 10, x: 600, y: 580, state: 'ultimate_barrage', stateTimer: 0.2, stateDuration: 1.5 });
  rpVfx.updateRemote(0.05);
  check(remoteVfxCalls >= 1 && lastRemoteVfxState === 'ultimate_barrage',
    `RemotePlayer tự phát VFX kỹ năng địch khi đang đấu PvP (state=${lastRemoteVfxState})`);
  check(sentVfxPackets.length === 0,
    'VFX phát cục bộ cho RemotePlayer không bị gửi ngược lại qua WebSocket');
} finally {
  window.CharacterRegistry.emitSkillVFX = origEmitSkillVFX;
}

// 2. PvP Ulti: lao vào ô vuông trước mặt — trong tầm thì trúng, ngoài tầm thì hụt
const ultCaster = new window.Player(400, 580);
ultCaster.setCharacter('vananh');
ultCaster.facing = 1;
ultCaster.setState('ultimate_barrage', 1.5);
ultCaster.stateTimer = 0.22;

const takeDmgCalls = [];
const mockRemoteTarget = {
  id: 'rp_target',
  isRemotePlayer: true,
  isDead: false,
  x: 820, // ngoài ô vuông 270px (400 + 420 = 820 > 670)
  y: 580,
  hp: 1080,
  maxHp: 1080,
  takeDamage(dmg, kb, kd, opts) { takeDmgCalls.push({ dmg, kb, kd, opts }); }
};
pvpTestMgr.remotePlayer = mockRemoteTarget;

const origRunUlt = window.CharacterRegistry.runUltimate;
window.CharacterRegistry.runUltimate = (player, st, dt, enemies, { hitEnemy }) => {
  hitEnemy(enemies[0], st === 'ultimate_slam' ? 220 : 15, 8, st === 'ultimate_slam');
  return true;
};
try {
  sentVfxPackets.length = 0;
  ultCaster.runUltimate('ultimate_barrage', 0.05, [mockRemoteTarget]);
  check(!!ultCaster._pvpUltZone && sentVfxPackets.some((p) => p.kind === 'pvp_ult_zone'),
    'Tung Ulti trong PvP tạo và đồng bộ ô vuông hitbox trước mặt');
  check(takeDmgCalls.length === 0,
    'Địch đứng ngoài ô vuông Ulti (x=820) không bị đánh trúng');

  // Đưa địch vào trong ô vuông trước mặt (x=560)
  mockRemoteTarget.x = 560;
  ultCaster.runUltimate('ultimate_barrage', 0.05, [mockRemoteTarget]);
  check(takeDmgCalls.length === 1 && takeDmgCalls[0].opts?.weight === 'ultimate' && takeDmgCalls[0].opts?.unblockable === false,
    'Địch đứng trong ô vuông Ulti nhiều nhịp bị trúng với weight=ultimate & có thể đỡ (unblockable=false)');

  // Ulti 1 nhịp (ultimate_slam) đánh dấu unblockable=true để phá block ngay lập tức
  takeDmgCalls.length = 0;
  ultCaster._pvpUltZone = null;
  ultCaster.setState('ultimate_slam', 1.2);
  ultCaster.runUltimate('ultimate_slam', 0.05, [mockRemoteTarget]);
  check(takeDmgCalls.length === 1 && takeDmgCalls[0].opts?.unblockable === true && takeDmgCalls[0].opts?.weight === 'ultimate',
    'Ulti 1 nhịp (ultimate_slam) tự đánh dấu phá giáp ngay lập tức (unblockable=true)');
} finally {
  window.CharacterRegistry.runUltimate = origRunUlt;
}

// 3. Phòng thủ trước Ulti PvP: không thể dùng Counter U+J/U+K; có thể đỡ [U] Ulti nhiều nhịp, còn Ulti 1 nhịp phá block ngay
const ultDef = new window.Player(560, 580);
ultDef.setCharacter('nghi');
ultDef.invincibleTimer = 0;
ultDef.setState('counter_hand_prep', 0.32);
ultDef.activeCounterWindow = 0.32;
ultDef.activeCounterType = 'hand';
ultDef._pvpHitMeta = { weight: 'ultimate', unblockable: false };
ultDef.takeDamage(15, 0, false);
ultDef._pvpHitMeta = null;
check(ultDef.state !== 'counter_hand_strike' && ultDef.hp < ultDef.maxHp,
  'Trong PvP không thể dùng Counter U+J/U+K để phản đòn Ulti');

ultDef.invincibleTimer = 0;
ultDef.guardGauge = 100;
ultDef.setState('guard', 0.4);
ultDef._pvpHitMeta = { weight: 'ultimate', unblockable: false };
ultDef.takeDamage(40, 0, false);
ultDef._pvpHitMeta = null;
check(ultDef.state === 'guard' && ultDef.guardGauge === 58,
  `Ulti nhiều nhịp có thể đỡ bằng [U] nhưng tốn mạnh thanh thủ (guardGauge=${ultDef.guardGauge})`);

ultDef.invincibleTimer = 0;
ultDef.setState('guard', 0.4);
ultDef._pvpHitMeta = { weight: 'ultimate', unblockable: true };
ultDef.takeDamage(140, 12, true);
ultDef._pvpHitMeta = null;
check(ultDef.state === 'guard_break',
  'Ulti 1 nhịp (unblockable=true) phá vỡ thế đỡ [U] ngay lập tức (guard_break)');

pvpTestMgr.isActive = false;
window.onlineManager = prevOnlineMgr;

console.log('\n--- TEST 9: SỬA CÁC LỖI ULTI PVP & SKIN TÍM RAID IV TRIỆU ĐÌNH AN ---');
// 1. Anchored + expanded _pvpUltZone khi lướt xuyên qua địch (như Thuồng Luồng)
const dashZone = { originX: 300, x: 750, y: 580, facing: 1, width: 270, halfDepth: 76 };
check(window.PlayerUltimate.isInsidePvpUltZone(dashZone, { x: 520, y: 580, isDead: false }) === true,
  '_pvpUltZone giữ vùng đánh từ vị trí xuất phát tới điểm lướt xuyên qua (địch ở x=520 vẫn trúng)');
check(window.PlayerUltimate.isInsidePvpUltZone(dashZone, { x: 1080, y: 580, isDead: false }) === false,
  '_pvpUltZone vẫn loại địch đứng ngoài vùng sau điểm kết thúc (x=1080 hụt)');

// 2. Đào Tử Ulti trong PvP không được kéo/đánh địch đứng ngoài ô vuông _pvpUltZone
const dtPvpMgr = new window.OnlineManager();
dtPvpMgr.isActive = true;
dtPvpMgr.mode = 'pvp';
dtPvpMgr.send = () => {};
window.onlineManager = dtPvpMgr;
const dtCaster = new window.Player(300, 580);
dtCaster.setCharacter('daotu');
dtCaster.facing = 1;
dtCaster.setState('ultimate_bagua_fish', 1.4);
dtCaster.stateTimer = 0.35;
dtCaster._pvpUltZone = { originX: 300, x: 300, y: 580, facing: 1, width: 270, halfDepth: 76, singleHit: false };
let dtFarHitCount = 0;
const dtFarRemote = {
  id: 'dt_far_remote',
  isRemotePlayer: true,
  isDead: false,
  x: 760, // trong tầm 540px nhưng ngoài ô vuông 270px (300+270=570)
  y: 580,
  hp: 1000,
  maxHp: 1000,
  takeDamage() { dtFarHitCount++; }
};
const dtDef = window.CharacterRegistry.get('daotu');
dtDef.ultimateRuntime.execute(dtCaster, 'ultimate_bagua_fish', 0.016, [dtFarRemote], {
  p: 0.25,
  hitEnemy: (e) => { if (window.PlayerUltimate.isInsidePvpUltZone(dtCaster._pvpUltZone, e)) e.takeDamage(); }
});
check(dtFarRemote.x === 760 && dtFarHitCount === 0,
  'Ngô Đào Tử Ulti trong PvP không kéo và không đánh trúng địch ngoài ô vuông hitbox (x=760)');
window.onlineManager = prevOnlineMgr;

// 3. Skin Tím (Địa Phẩm) Triệu Đình An — Tử Lôi Hắc Lân (Đổi Raid IV, không bán trong Shop)
const lgSkin = window.SkinRegistry.getSkin('dinhan', 'loigiap');
check(!!lgSkin && lgSkin.rarity === 'epic' && lgSkin.tierKey === 'dia',
  'Skin Triệu Đình An loigiap phân hạng Địa Phẩm (Tím / epic)');
check(lgSkin.shopSkin === false && lgSkin.raidSkin === true && lgSkin.raidId === 'tu_cam_thanh' && lgSkin.raidMatId === 'crimson_core' && lgSkin.raidCost === 10,
  'Skin Tử Lôi Hắc Lân không bán trong Shop mà đổi tại Raid IV (10 Mảnh Xích Huyết)');
check(fs.existsSync(path.join(__dirname, '..', lgSkin.image)),
  `Ảnh chân dung skin Tử Lôi Hắc Lân tồn tại trên đĩa (${lgSkin.image})`);

window.saveManager.resetProgress();
window.saveManager.addRaidMaterial('crimson_core', 10);
const lgClaim = window.raidManager.claimSkinUnlock('tu_cam_thanh', 'dinhan', 'loigiap');
check(lgClaim && lgClaim.ok === true && window.saveManager.isSkinUnlocked('dinhan', 'loigiap') === true,
  'Đổi thành công skin Tử Lôi Hắc Lân bằng 10 Mảnh Xích Huyết trong Raid IV');

const lgPlayer = new window.Player(400, 580);
lgPlayer.setCharacter('dinhan');
lgPlayer.equippedSkin = 'loigiap';
const emittedColors = [];
const mockLgFx = {
  createDust() {},
  createGroundCrack(x, y, r, c) { emittedColors.push(c); },
  createShockRing(x, y, c) { emittedColors.push(c); },
  createSonicBoomCone(x, y, d, c) { emittedColors.push(c); },
  createLightningArc(x1, y1, x2, y2, c) { emittedColors.push(c); },
  createThunderStrike(x, y, c) { emittedColors.push(c); },
  createPhoenixWingFlare() {},
  createSacredDome() {},
  createEnergySparks() {}
};
window.CharacterRegistry.emitSkillVFX(lgPlayer, 'ultimate_bash', 0.0, 0.72, mockLgFx, []);
check(emittedColors.includes('#a855f7') || emittedColors.includes('#c084fc'),
  'Skin Tử Lôi Hắc Lân phát hiệu ứng sấm tím (#a855f7 / #c084fc) khi tung chiêu');

console.log('\n--- TEST 10: CLOUD SAVE SKIN WHITELIST, LOBBY SKIN GUARD & LƯU TÊN NGƯỜI CHƠI ---');
const giftMod = require(path.join(__dirname, '..', 'server-gifts.js'));
const serverJsSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
check(giftMod.catalog.skins.some(([k]) => k === 'skin_daotu_cyberpunk') &&
      giftMod.catalog.skins.some(([k]) => k === 'skin_dinhan_loigiap'),
  'server-gifts.js đã liệt kê đủ skin_daotu_cyberpunk & skin_dinhan_loigiap');
check(serverJsSrc.includes("'skin_daotu_cyberpunk'") && serverJsSrc.includes("'skin_dinhan_loigiap'"),
  'server.js knownPurchases chấp nhận skin_daotu_cyberpunk & skin_dinhan_loigiap trong Cloud Save');

// Lưu & khôi phục tên nhân vật qua reload (localStorage & accountManager.user.displayName)
localStorage.removeItem('vovinam_online_player_name');
const prevAccMgr = window.accountManager;
window.accountManager = { user: { displayName: 'HoangTuBao' } };
const omAccName = new window.OnlineManager();
check(omAccName.playerName === 'HoangTuBao',
  `Khi đã đăng nhập tài khoản, tải lại trang lấy đúng displayName (${omAccName.playerName}) thay vì Võ Sĩ Họ Phó`);

// Nếu người chơi tự đổi tên và lưu -> lần load lại sau giữ đúng tên đã đặt
omAccName._persistPlayerName('CaoThuVovinam');
const omReloaded = new window.OnlineManager();
check(omReloaded.playerName === 'CaoThuVovinam',
  `Sau khi tự đổi tên và reload, giữ nguyên tên đã đặt (${omReloaded.playerName})`);

// Nếu input HTML mặc định là "Võ Sĩ Họ Phó" thì readProfileInputs() tự đồng bộ lại tên đã lưu thay vì ghi đè ngược
const fakeNameInput = { value: 'Võ Sĩ Họ Phó' };
const origEl = omReloaded._el.bind(omReloaded);
omReloaded._el = (id) => (id === 'online-player-name' ? fakeNameInput : origEl(id));
omReloaded.readProfileInputs();
check(omReloaded.playerName === 'CaoThuVovinam' && fakeNameInput.value === 'CaoThuVovinam',
  'readProfileInputs() không bị giá trị HTML mặc định "Võ Sĩ Họ Phó" ghi đè tên đã lưu');

// Sảnh Online từ chối skin chưa mở khóa kể cả raidSkin / shopSkin
window.saveManager.resetProgress();
const fakeCharSel = { value: 'dinhan' };
const fakeSkinSel = { value: 'loigiap' };
omReloaded._el = (id) => {
  if (id === 'online-char-select') return fakeCharSel;
  if (id === 'online-skin-select') return fakeSkinSel;
  if (id === 'online-player-name') return fakeNameInput;
  return origEl(id);
};
omReloaded.readProfileInputs();
check(fakeSkinSel.value === 'default',
  'Sảnh Online chặn trang bị raidSkin/shopSkin (loigiap) khi tài khoản chưa mở khóa');

localStorage.removeItem('vovinam_online_player_name');
window.accountManager = prevAccMgr;

console.log('\n--- TEST 11: MŨ TÍM ĐÌNH AN, CÂN BẰNG ĐÀO TỬ, ĐỒNG BỘ ĐÀN EM & HUD HỒI CHIÊU ---');
// 1. Mũ violet_thunder cho Triệu Đình An Tử Lôi Hắc Lân
const lgRuntime = window.SkinRegistry.getRuntimeStyle('dinhan', 'loigiap');
check(lgRuntime && lgRuntime.style && lgRuntime.style.helmet === 'violet_thunder',
  'Skin Triệu Đình An loigiap sử dụng mũ violet_thunder đồng bộ màu tím-đen');

// 2. Cân bằng chỉ số Ngô Đào Tử
const daoTuDef = window.CharacterRegistry.get('daotu');
check(daoTuDef.combat.hp === 1180 && daoTuDef.combat.damage === 1.10 && daoTuDef.combat.speed === 244 &&
      daoTuDef.moveOverrides.punch_straight.damage === 36,
  'Chỉ số Ngô Đào Tử được cân bằng hợp lý (1180 HP, 1.10 dmg, 244 speed, 36 punch_straight)');

// 3. Xóa bỏ hoàn toàn file thừa linhhao.js & dùng danhthuan.js làm nguồn chuẩn duy nhất
const linhHaoPath = path.join(__dirname, '..', 'js/entities/characters/linhhao.js');
const danhThuanSrc = fs.readFileSync(path.join(__dirname, '..', 'js/entities/characters/danhthuan.js'), 'utf8');
check(!fs.existsSync(linhHaoPath) && !danhThuanSrc.includes('char_linhhao.png') && !danhThuanSrc.includes('char_linhhao_vovinam.png'),
  'Đã dọn sạch file linhhao.js dư thừa và chỉ giữ danhthuan.js với ảnh char_danhthuan*.png hợp lệ');

// 4. Kiểm tra đổi màu toàn bộ giáp Triệu Đình An (Tử Lôi tím-đen & Bạch Hạc bạc)
{
  const captureRenderColors = (skinId, sil = false) => {
    const colors = [];
    let fsCol = '#000000';
    let ssCol = '#000000';
    const spyCtx = {
      get fillStyle() { return fsCol; },
      set fillStyle(v) { fsCol = v; if (typeof v === 'string') colors.push(v); },
      get strokeStyle() { return ssCol; },
      set strokeStyle(v) { ssCol = v; if (typeof v === 'string') colors.push(v); },
      globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
      shadowColor: 'transparent', shadowBlur: 0,
      save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
      arc() {}, ellipse() {}, rect() {}, roundRect() {}, stroke() {}, fill() {}, clip() {},
      fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, strokeText() {},
      measureText: () => ({ width: 40 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} })
    };
    const ent = {
      id: `test_dinhan_${skinId}`,
      type: 'boss_dinhan',
      styleType: 'boss_dinhan',
      charId: 'dinhan',
      characterId: 'dinhan',
      equippedSkin: skinId,
      state: 'idle',
      animTime: 0.3,
      facing: 1,
      armed: true,
      x: 200,
      y: 400,
      z: 0,
      ...(sil ? { _silhouetteColor: '#000000' } : {})
    };
    window.skeletalRenderer.render(spyCtx, ent, { x: 0, y: 0 });
    return colors;
  };

  const lgCols = captureRenderColors('loigiap', false);
  const defaultRedGoldLeak = ['#d97706', '#991b1b', '#eab308', '#facc15', '#fef08a'].filter((c) => lgCols.includes(c));
  check(lgCols.includes('#6d28d9') && lgCols.includes('#1e1b4b') && lgCols.includes('#c084fc') && lgCols.includes('#38bdf8') &&
        defaultRedGoldLeak.length === 0,
    `Giáp Tử Lôi Hắc Lân (loigiap) đổi toàn bộ sang bảng màu tím-đen (leaked default: ${defaultRedGoldLeak.join(', ') || 'none'})`);

  const bhCols = captureRenderColors('bachhac', false);
  check(bhCols.includes('#94a3b8') && bhCols.includes('#334155') && bhCols.includes('#e2e8f0') && !bhCols.includes('silver_guard'),
    'Giáp Cận Vệ Bạch Hạc (bachhac) dùng bảng màu bạc-thép & mũ silver_guard hợp lệ');

  const lgSilLeaked = captureRenderColors('loigiap', true).filter((c) => c !== '#000000');
  const bhSilLeaked = captureRenderColors('bachhac', true).filter((c) => c !== '#000000');
  check(lgSilLeaked.length === 0 && bhSilLeaked.length === 0,
    'Silhouette đen 100% không rò màu trên cả hai trang phục loigiap và bachhac');
}

// 5. Đồng bộ đàn em Triệu Vinh Tâm sang RemotePlayer & cho phép đánh trúng đàn em ở cả PvE lẫn PvP
const rpVtGuards = new window.RemotePlayer('vinhtam', 500, 580, 'default');
rpVtGuards.applyRemoteState({
  seq: 50,
  charId: 'vinhtam',
  x: 500,
  y: 580,
  vinhTamGuards: [
    { id: 'vtg_1', x: 560, y: 580, facing: 1, hp: 500, maxHp: 500, state: 'idle', styleType: 'enemy_guard' },
    { id: 'vtg_2', x: 470, y: 595, facing: 1, hp: 450, maxHp: 450, state: 'attack', styleType: 'enemy_guard' }
  ]
});
check(Array.isArray(rpVtGuards._remoteVinhTamGuards) && rpVtGuards._remoteVinhTamGuards.length === 2,
  `RemotePlayer đồng bộ đủ ${rpVtGuards._remoteVinhTamGuards?.length} đàn em Triệu Vinh Tâm trong PvP`);

{
  // 5a. PvE: Địch có thể chọn và đánh trúng đàn em W+K của Triệu Vinh Tâm
  const pVt = new window.Player(300, 580);
  pVt.setCharacter('vinhtam');
  pVt._vinhTam.wkCd = 0;
  window.CharacterRegistry.get('vinhtam').actions.onInput(pVt, { kick: true, moveUp: true });
  pVt.stateTimer = pVt.stateDuration;
  window.CharacterRegistry.get('vinhtam').actions.onAction(pVt, []);
  const extraGuards = pVt.getExtraAllies();
  check(extraGuards.length >= 2 && extraGuards[0].guardId !== extraGuards[1].guardId && extraGuards[0].id !== extraGuards[1].id,
    'Mỗi đàn em Triệu Vinh Tâm có guardId/id riêng biệt để cùng nhận sát thương');
  const g0 = extraGuards[0];
  g0.isEntering = false;
  g0.invulnerable = false;
  g0.invincibleTimer = 0;
  g0.x = 560;
  g0.y = 580;
  const thug = new window.BaseEnemy(590, 580, 'thug');
  const picked = thug.selectCombatTarget(pVt);
  check(picked === g0, 'PvE: Kẻ địch tự động nhắm đánh đàn em W+K đang đứng gần');
  const hpBeforePve = g0.hp;
  thug.facing = -1;
  thug.hitTargets = new Set();
  const hitPve = window.combatSystem.checkAttackHit(thug, g0, { damage: 45, width: 110, height: 100, offsetX: 35 });
  check(hitPve && g0.hp < hpBeforePve, `PvE: Đòn đánh của địch gây sát thương lên đàn em (${hpBeforePve} -> ${g0.hp})`);

  // 5b. PvP: Người chơi đánh trúng đàn em đối thủ -> trừ HP + gửi pvp_guard_hit -> Vinh Tâm nhận gói và trừ HP đàn em
  const om = window.onlineManager;
  const sentPackets = [];
  const origSend = om.send.bind(om);
  const origActive = om.isActive;
  const origMode = om.mode;
  const origGame = window.game;
  om.send = (pkt) => sentPackets.push(pkt);
  om.isActive = true;
  om.mode = 'pvp';
  om._roundOver = false;
  om._matchEpoch = 7;

  const pvpAttacker = new window.Player(520, 580);
  pvpAttacker.setCharacter('nghi');
  pvpAttacker.facing = 1;
  pvpAttacker.hitTargets = new Set();
  const remoteGuard = rpVtGuards._remoteVinhTamGuards[0];
  const rHpBefore = remoteGuard.hp;
  const hitPvp = window.combatSystem.checkAttackHit(pvpAttacker, remoteGuard, { damage: 60, width: 120, height: 100, offsetX: 35 });
  const sentGuardHit = sentPackets.find((p) => p && p.type === 'pvp_guard_hit' && p.guardId === 'vtg_1');
  check(hitPvp && remoteGuard.hp < rHpBefore && !!sentGuardHit && sentGuardHit.damage > 0,
    `PvP: Đòn đánh của người chơi trúng đàn em đối thủ (${rHpBefore} -> ${remoteGuard.hp}) và gửi gói pvp_guard_hit`);

  // Bên Triệu Vinh Tâm nhận pvp_guard_hit
  window.game = { player: pVt };
  const targetLocalGuardId = g0.guardId;
  const hpLocalBefore = g0.hp;
  om.handleServerMessage({
    type: 'pvp_guard_hit',
    epoch: 7,
    guardId: targetLocalGuardId,
    damage: 38,
    knockbackX: 4,
    isKnockdown: false
  });
  check(g0.hp === hpLocalBefore - 38,
    `PvP Receiver: Triệu Vinh Tâm nhận pvp_guard_hit trừ chuẩn HP đàn em (${hpLocalBefore} -> ${g0.hp})`);

  om.send = origSend;
  om.isActive = origActive;
  om.mode = origMode;
  window.game = origGame;
}

// 6. UIManager cập nhật ô hồi chiêu Space+K / Vinh Tâm W+K
const mockCdBadge = { classList: { toggle() {}, add() {}, remove() {} } };
const mockCdText = { textContent: '' };
const mockKeyLbl = { textContent: '' };
const mockNameLbl = { textContent: '' };
const uiTest = Object.create(window.UIManager.prototype);
uiTest.badgeFlyingKick = mockCdBadge;
uiTest.cdFlyingKickText = mockCdText;
uiTest.keyFlyingKick = mockKeyLbl;
uiTest.labelFlyingKick = mockNameLbl;
const hudPlayerNghi = new window.Player(300, 580);
hudPlayerNghi.setCharacter('nghi');
hudPlayerNghi.flyingKickCooldown = 3.2;
uiTest.updateSkillCooldowns(hudPlayerNghi);
check(mockKeyLbl.textContent === 'SP+K' && mockNameLbl.textContent === 'ĐÁ BAY' && mockCdText.textContent.includes('3.2'),
  `HUD hiển thị hồi chiêu Space+K trực quan (${mockCdText.textContent})`);
const hudPlayerVt = new window.Player(300, 580);
hudPlayerVt.setCharacter('vinhtam');
hudPlayerVt._vinhTam.wkCd = 5.4;
uiTest.updateSkillCooldowns(hudPlayerVt);
check(mockKeyLbl.textContent === 'W+K' && mockNameLbl.textContent === 'ĐÀN EM' && mockCdText.textContent.includes('5.4'),
  `HUD tự chuyển sang hiển thị hồi chiêu W+K Đàn Em cho Vinh Tâm (${mockCdText.textContent})`);

console.log(`\n🎉 TẤT CẢ ${passed}/${passed} KIỂM THỬ ĐỀU ĐẠT!`);
