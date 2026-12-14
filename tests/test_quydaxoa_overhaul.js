/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_quydaxoa_overhaul.js
 *
 * Kiểm thử đại tu Skin Quỷ Dạ Xoa (Châu Ngọc Thiên Khánh):
 * 1) Khóa tuyệt đối S+K (kick_sweep) và W+J (uppercut)
 * 2) Tất cả animation & VFX mới cho các chiêu còn lại
 * 3) Infernal Domain 3 lớp parallax cho Ultimate & Victory Emote + dọn dẹp tài nguyên
 * 4) Không ảnh hưởng skin mặc định, Thần Trùng và hệ thống chung
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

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
}

const reg = window.CharacterRegistry;
const tk = reg.get('thienkhanh');
const fx = window.effectManager;
const U = window.AnimUtil;

check(!!tk, 'CharacterRegistry has thienkhanh');
check(!!fx, 'effectManager exists');

// ---------------------------------------------------------------------------
// 1. KIỂM TRA KHÓA TUYỆT ĐỐI S+K (kick_sweep) & W+J (uppercut)
// ---------------------------------------------------------------------------
{
  const diffTk = execSync('git diff -U0 js/entities/characters/thienkhanh.js', { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  const diffFx = execSync('git diff -U0 js/core/effects.js', { cwd: path.join(__dirname, '..'), encoding: 'utf8' });

  check(!/^\+.*\bcreateOniDemonUppercutHand\b/m.test(diffTk) && !/^-.*\bcreateOniDemonUppercutHand\b/m.test(diffTk), 'W+J createOniDemonUppercutHand call untouched in thienkhanh.js');
  check(!/^\+.*\bcreateOniDemonPushHand\b/m.test(diffTk) && !/^-.*\bcreateOniDemonPushHand\b/m.test(diffTk), 'S+K createOniDemonPushHand call untouched in thienkhanh.js');
  check(!/^\+.*uppercut\s*\(/m.test(diffTk) && !/^-.*uppercut\s*\(/m.test(diffTk), 'poses.uppercut untouched in thienkhanh.js');
  check(!/poses\.kick_sweep|kick_sweep\s*\(/.test(fs.readFileSync(path.join(__dirname, '..', 'js/entities/characters/thienkhanh.js'), 'utf8')), 'No kick_sweep pose override added');
  check(!/createOniDemonUppercutHand|createOniDemonPushHand|createOniKatanaSmear/.test(diffFx.split('\n').filter(l => l.startsWith('+') || l.startsWith('-')).filter(l => !l.startsWith('+++') && !l.startsWith('---')).join('\n')), 'effects.js uppercut/push_hand/katana_smear creators untouched');

  // Kiểm tra runtime W+J và S+K gọi đúng FX gốc, không kích hoạt impact ember phụ
  const oniEntity = { charId: 'thienkhanh', characterId: 'thienkhanh', equippedSkin: 'quydaxoa', x: 500, y: 580, facing: 1, z: 0 };
  fx.clearCombatEffects();
  reg.emitSkillVFX(oniEntity, 'uppercut', 0.25, 0.36, fx, []);
  check(fx.serpentFx.some(s => s.kind === 'oni_uppercut_hand') && fx.serpentFx.some(s => s.kind === 'oni_katana_smear'), 'W+J still emits oni_uppercut_hand + oni_katana_smear');

  fx.clearCombatEffects();
  reg.emitSkillVFX(oniEntity, 'kick_sweep', 0.25, 0.34, fx, []);
  check(fx.serpentFx.some(s => s.kind === 'oni_push_hand'), 'S+K still emits oni_push_hand');

  // onAttackHit không thêm particle hoặc SFX cho W+J / S+K
  const origImpact = fx.createOniImpactEmber.bind(fx);
  let extraImpactCount = 0;
  fx.createOniImpactEmber = (...args) => { extraImpactCount++; return origImpact(...args); };
  const dummyEnemy = { x: 580, y: 580, isDead: false, hp: 900, takeDamage() {} };
  tk.passives.onAttackHit(Object.assign({}, oniEntity, { state: 'uppercut' }), dummyEnemy);
  tk.passives.onAttackHit(Object.assign({}, oniEntity, { state: 'kick_sweep' }), dummyEnemy);
  check(extraImpactCount === 0, 'W+J and S+K do not trigger extra onAttackHit Oni impact ember');

  tk.passives.onAttackHit(Object.assign({}, oniEntity, { state: 'punch_straight' }), dummyEnemy);
  check(extraImpactCount === 1, 'Normal Oni skills DO trigger createOniImpactEmber on hit');
  fx.createOniImpactEmber = origImpact;
}

// ---------------------------------------------------------------------------
// 2. KIỂM TRA POSES & VFX CHO TOÀN BỘ KỸ NĂNG QUỶ DẠ XOA ĐƯỢC PHÉP SỬA
// ---------------------------------------------------------------------------
{
  const oniEntity = {
    charId: 'thienkhanh', characterId: 'thienkhanh', equippedSkin: 'quydaxoa',
    x: 420, y: 580, z: 0, facing: 1, animTime: 0.25, stateDuration: 0.5, stateTimer: 0.25
  };
  const statesToTest = [
    'idle', 'run', 'punch_straight', 'punch_hook', 'kick_push', 'kick_roundhouse',
    'elbow_strike', 'wk', 'air_punch', 'flying_kick', 'dodge',
    'counter_hand_strike', 'counter_leg_strike', 'ultimate_precision', 'victory_quydaxoa'
  ];

  for (const st of statesToTest) {
    const poseFn = tk.animation.poses[st];
    check(typeof poseFn === 'function', `Pose function exists for ${st}`);
    for (const p of [0.0, 0.14, 0.34, 0.56, 0.78, 1.0]) {
      const P = { torso: 0, head: 0, hx: 0, lift: 0, nT: 0.3, nS: -0.4, nF: 0, fT: -0.3, fS: 0.1, fF: 0, nA: 0, nE: 0.5, fA: 0, fE: 0.5, grip: 0, roll: 0 };
      const ok = poseFn(P, { U, p, t: p * 1.5, e: oniEntity });
      check(ok === true, `Pose ${st} returns true for Quỷ Dạ Xoa at p=${p}`);
      for (const [k, v] of Object.entries(P)) {
        check(Number.isFinite(v), `Pose ${st} joint ${k} is finite at p=${p}`);
      }
    }
  }

  // Verify distinct VFX per permitted skill
  const expectedKinds = [
    ['dodge', 0.01, 0.10, 'oni_shadow_step'],
    ['punch_straight', 0.25, 0.36, 'oni_infernal_slash'],
    ['punch_hook', 0.25, 0.36, 'oni_abyssal_cleave'],
    ['elbow_strike', 0.25, 0.36, 'oni_guard_breaker'],
    ['kick_push', 0.25, 0.38, 'oni_infernal_thrust'],
    ['kick_roundhouse', 0.25, 0.38, 'oni_hellfire_sweep'],
    ['air_punch', 0.20, 0.32, 'oni_infernal_slash'],
    ['flying_kick', 0.20, 0.32, 'oni_aerial_slash'],
    ['counter_hand_strike', 0.20, 0.32, 'oni_cross_claw'],
    ['counter_leg_strike', 0.20, 0.32, 'oni_hell_wheel']
  ];
  for (const [st, prevP, curP, kind] of expectedKinds) {
    fx.clearCombatEffects();
    oniEntity._moveVariant = null;
    reg.emitSkillVFX(oniEntity, st, prevP, curP, fx, []);
    check(fx.serpentFx.some(s => s.kind === kind), `Skill ${st} emits ${kind}`);
  }

  // W+K variant uses oni_sky_rend
  fx.clearCombatEffects();
  oniEntity._moveVariant = 'wk';
  reg.emitSkillVFX(oniEntity, 'kick_push', 0.25, 0.38, fx, []);
  check(fx.serpentFx.some(s => s.kind === 'oni_sky_rend'), 'W+K variant emits oni_sky_rend');
  oniEntity._moveVariant = null;

  // W+U triggers oni_hell_gate_summon
  fx.clearCombatEffects();
  oniEntity.addEnergy = () => {};
  tk.passives.onStanceSpecial(oniEntity);
  check(fx.serpentFx.some(s => s.kind === 'oni_hell_gate_summon'), 'W+U triggers oni_hell_gate_summon');
}

// ---------------------------------------------------------------------------
// 3. INFERNAL DOMAIN BACKDROP & LIFECYCLE CLEANUP (ULTIMATE & VICTORY EMOTE)
// ---------------------------------------------------------------------------
{
  fx.clearCombatEffects();
  const oniEntity = { charId: 'thienkhanh', characterId: 'thienkhanh', equippedSkin: 'quydaxoa', x: 520, y: 580, facing: 1, z: 0 };

  // Ultimate opens Infernal Domain
  reg.emitSkillVFX(oniEntity, 'ultimate_precision', 0.0, 0.05, fx, []);
  check(fx._oniDomainTimer > 0 && fx._oniDomainMode === 'ultimate', 'Ultimate activates Infernal Domain (ultimate mode)');
  check(fx._oniDomainParticles.length > 0 && fx._oniDomainParticles.length <= 60, 'Infernal Domain particle pool is bounded');

  // Render backdrop & foreground safely on stub ctx
  const stubCtx = makeStubEl().getContext();
  fx.renderOniInfernalBackdrop(stubCtx, 1280, 720, { x: 120, y: 0 });
  fx.renderOniInfernalForeground(stubCtx, 1280, 720, { x: 120, y: 0 });

  // reduceFlash halves domain particles
  window.fxSettings.reduceFlash = true;
  fx.triggerOniInfernalDomain('victory', 5.2);
  check(fx._oniDomainParticles.length <= 26, 'reduceFlash scales down Infernal Domain particles');
  window.fxSettings.reduceFlash = false;

  // Victory emote opens Infernal Domain in victory mode and spawns demons + crimson screen
  fx.clearCombatEffects();
  check(fx._oniDomainTimer === 0 && fx._oniDomainMode === null && fx._oniDomainParticles.length === 0, 'clearCombatEffects completely cleans up Infernal Domain');

  reg.emitSkillVFX(oniEntity, 'victory_quydaxoa', 0.0, 0.05, fx, []);
  check(fx._oniDomainTimer > 4.0 && fx._oniDomainMode === 'victory', 'Victory emote activates Infernal Domain (victory mode)');
  reg.emitSkillVFX(oniEntity, 'victory_quydaxoa', 0.38, 0.44, fx, []);
  check(fx._crimsonScreenAlpha > 0, 'Victory blade plant triggers crimson screen flash');
  reg.emitSkillVFX(oniEntity, 'victory_quydaxoa', 0.45, 0.54, fx, []);
  check(fx.serpentFx.some(s => s.kind === 'oni_victory_demons'), 'Victory emote spawns oni_victory_demons');

  // Render updated serpentFx entries across progress values
  for (const prog of [0.1, 0.5, 0.9]) {
    fx.update(0.016);
    fx.renderWorld(stubCtx, { x: 0, y: 0 });
  }

  // Time out domain naturally restores clean state
  fx.update(6.0);
  check(fx._oniDomainTimer === 0 && fx._oniDomainMode === null && fx._oniDomainParticles.length === 0, 'Infernal Domain restores clean state after timeout');
}

// ---------------------------------------------------------------------------
// 4. KHÔNG ẢNH HƯỞNG SKIN MẶC ĐỊNH & THẦN TRÙNG
// ---------------------------------------------------------------------------
{
  const defEntity = { charId: 'thienkhanh', characterId: 'thienkhanh', equippedSkin: 'default', x: 420, y: 580, facing: 1 };
  fx.clearCombatEffects();
  reg.emitSkillVFX(defEntity, 'punch_straight', 0.25, 0.36, fx, []);
  check(!fx.serpentFx.some(s => s.kind === 'oni_infernal_slash'), 'Default Thiên Khánh does not emit Oni VFX');

  reg.emitSkillVFX(defEntity, 'ultimate_precision', 0.0, 0.05, fx, []);
  check(fx._oniDomainTimer === 0, 'Default Thiên Khánh does not open Oni Infernal Domain');
}

// ---------------------------------------------------------------------------
// 5. VICTORY EMOTE TÍCH HỢP VÀO GAMEFLOW STAGE CLEAR
// ---------------------------------------------------------------------------
{
  const gf = Object.create(window.GameFlow.prototype);
  let setStateCall = null;
  gf.state = 'PLAYING';
  gf.stageCompletedPending = false;
  gf.enemies = [];
  gf.projectiles = [];
  gf.player = {
    charId: 'thienkhanh',
    equippedSkin: 'quydaxoa',
    hp: 900,
    maxHp: 980,
    setState: (st, dur) => { setStateCall = { st, dur }; }
  };
  gf.cancelGameOverTimer = () => {};
  gf.recordStageProgress = () => {};
  gf.calculateStageStats = () => ({ timeStr: '0:25', maxCombo: 5, hits: 12, dodges: 2 });
  gf.later = () => {};
  gf.toast = () => {};
  window.stageManager = { getCurrentStage: () => ({ title: 'Test' }), currentStageIndex: 1 };
  window.onlineManager = null;

  gf.triggerStageVictory();
  check(setStateCall && setStateCall.st === 'victory_quydaxoa' && setStateCall.dur === 4.65, 'GameFlow triggerStageVictory triggers victory_quydaxoa for Quỷ Dạ Xoa');
  check(gf.pvpVictoryTarget === gf.player && gf.pvpVictoryZoom > 0, 'GameFlow sets cinematic camera target for Quỷ Dạ Xoa victory');
}

console.log(`\n🎉 ALL ${passed} QUỶ DẠ XOA OVERHAUL CHECKS PASSED!`);
