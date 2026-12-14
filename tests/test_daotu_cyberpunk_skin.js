/**
 * VOVINAM: HUYẾT CHIẾN GIA TỘC
 * tests/test_daotu_cyberpunk_skin.js
 *
 * Kiểm thử Skin Bậc Vàng (Thần Phẩm) Cyberpunk cho Ngô Đào Tử:
 * "Thiên Võng 2099 — Cyber Ngư Đế"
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
}

const reg = window.CharacterRegistry;
const sr = window.SkinRegistry;
const dtHero = reg.get('daotu');
const fx = window.effectManager;
const U = window.AnimUtil;

check(!!dtHero, 'CharacterRegistry has daotu');
check(!!sr && !!fx, 'SkinRegistry and EffectManager exist');

// ---------------------------------------------------------------------------
// 1. ĐĂNG KÝ SKIN BẬC VÀNG (THẦN PHẨM) + ẢNH + RUNTIME STYLE
// ---------------------------------------------------------------------------
{
  const skin = sr.getSkin('daotu', 'cyberpunk');
  check(!!skin && skin.id === 'cyberpunk', 'daotu cyberpunk skin is registered');
  check(skin.tierKey === 'thien', 'Cyberpunk skin is Gold-tier (thien)');
  check(skin.badgeClass === 'legendary' && skin.rarity === 'legendary', 'Gold-tier badge/rarity matches legendary');
  check(skin.shopCurrency === 'diamond' && skin.shopPrice === 150, 'Shop currency/price configured cleanly');
  const imgAbs = path.join(__dirname, '..', skin.image);
  check(fs.existsSync(imgAbs) && fs.statSync(imgAbs).size > 50000, `Portrait image exists on disk (${skin.image})`);

  const rt = sr.getRuntimeStyle('daotu', 'cyberpunk');
  check(!!rt && !!rt.style, 'Runtime style registered for daotu cyberpunk');
  check(rt.style.cyberHat === true && rt.style.cyberRod === true && rt.style.cyberTrench === true && rt.style.quantumGauntlets === true, 'Cyber hat, plasma rod, trench, and quantum gauntlets enabled');
  check(rt.trailProfile && rt.trailProfile.primary === '#00f5ff', 'Cyber trailProfile uses neon cyan primary');
}

// ---------------------------------------------------------------------------
// 2. POSES & FULL VFX CHO TOÀN BỘ CHIÊU ĐÁNH TAY, ĐÁ CHÂN, NÉ, PHẢN ĐÒN, ULTI
// ---------------------------------------------------------------------------
{
  const cyberEntity = {
    charId: 'daotu', characterId: 'daotu', equippedSkin: 'cyberpunk',
    x: 460, y: 580, z: 0, facing: 1, animTime: 0.25, stateDuration: 0.5, stateTimer: 0.25
  };

  const poseStates = [
    'idle', 'run', 'punch_straight', 'punch_hook', 'kick_push', 'kick_roundhouse',
    'uppercut', 'elbow_strike', 'kick_sweep', 'air_punch', 'flying_kick',
    'dodge', 'counter_hand_strike', 'counter_leg_strike', 'boss_riposte',
    'ultimate_bagua_fish', 'victory_daotu_cyberpunk'
  ];
  for (const st of poseStates) {
    const fn = dtHero.animation.poses[st];
    check(typeof fn === 'function', `Pose ${st} exists on daotu`);
    for (const p of [0.0, 0.16, 0.35, 0.55, 0.78, 1.0]) {
      const P = { torso: 0, head: 0, hx: 0, lift: 0, nT: 0.3, nS: -0.4, nF: 0, fT: -0.3, fS: 0.1, fF: 0, nA: 0, nE: 0.5, fA: 0, fE: 0.5, grip: 0, roll: 0 };
      const ok = fn(P, { U, p, t: p * 1.4, e: cyberEntity });
      check(ok === true, `Pose ${st} resolves true for cyber daotu at p=${p}`);
      for (const [k, v] of Object.entries(P)) {
        check(Number.isFinite(v), `Pose ${st} joint ${k} finite at p=${p}`);
      }
    }
  }

  const expectedKinds = [
    ['dodge', 0.02, 0.12, 'cyber_glitch_step'],
    ['punch_straight', 0.22, 0.34, 'cyber_laser_whip'],
    ['punch_hook', 0.22, 0.36, 'cyber_plasma_arc'],
    ['uppercut', 0.24, 0.36, 'cyber_data_pillar'],
    ['elbow_strike', 0.24, 0.34, 'cyber_glitch_burst'],
    ['kick_push', 0.24, 0.36, 'cyber_emp_kick'],
    ['kick_roundhouse', 0.24, 0.36, 'cyber_holo_ring'],
    ['kick_sweep', 0.24, 0.36, 'cyber_holo_ring'],
    ['hook_run', 0.22, 0.34, 'cyber_laser_whip'],
    ['air_punch', 0.22, 0.34, 'cyber_laser_whip'],
    ['flying_kick', 0.22, 0.34, 'cyber_emp_kick'],
    ['counter_hand_strike', 0.20, 0.32, 'cyber_plasma_arc'],
    ['counter_leg_strike', 0.20, 0.32, 'cyber_holo_ring']
  ];
  for (const [st, prevP, curP, kind] of expectedKinds) {
    fx.clearCombatEffects();
    reg.emitSkillVFX(cyberEntity, st, prevP, curP, fx, []);
    check(fx.serpentFx.some(s => s.kind === kind), `Skill ${st} emits ${kind}`);
  }

  // W+U & onAttackHit 3-stack EMP Nova
  fx.clearCombatEffects();
  const attacker = Object.assign({}, cyberEntity, { _daoTuStacks: 3, _daoTuHitCounter: 0, addEnergy() {} });
  const dummy = { x: 540, y: 580, isDead: false, hp: 900, takeDamage() {} };
  dtHero.passives.onStanceSpecial(attacker, [dummy]);
  check(fx.serpentFx.some(s => s.kind === 'cyber_laser_whip') && fx.serpentFx.some(s => s.kind === 'cyber_holo_ring'), 'W+U triggers cyber laser whip & holo ring');

  fx.clearCombatEffects();
  attacker._daoTuStacks = 3;
  dtHero.passives.onAttackHit(attacker, dummy);
  check(fx.serpentFx.some(s => s.kind === 'cyber_glitch_burst') && fx.serpentFx.some(s => s.kind === 'cyber_holo_ring'), '3-stack passive triggers Cyber EMP Nova');
}

// ---------------------------------------------------------------------------
// 3. CYBERPUNK DOMAIN 3 LỚP (ULTI + VICTORY EMOTE) & DỌN DẸP TÀI NGUYÊN
// ---------------------------------------------------------------------------
{
  const cyberEntity = { charId: 'daotu', characterId: 'daotu', equippedSkin: 'cyberpunk', x: 520, y: 580, facing: 1, z: 0 };
  const stubCtx = makeStubEl().getContext();

  fx.clearCombatEffects();
  reg.emitSkillVFX(cyberEntity, 'ultimate_bagua_fish', 0.0, 0.08, fx, []);
  check(fx._cyberDomainTimer > 0 && fx._cyberDomainMode === 'ultimate', 'Ultimate opens Cyberpunk Domain (ultimate mode)');
  check(fx.serpentFx.some(s => s.kind === 'cyber_bagua_matrix'), 'Ultimate spawns cyber_bagua_matrix');
  check(fx._cyberDomainParticles.length > 0 && fx._cyberDomainParticles.length <= 56, 'Cyber Domain particles capped');

  // Finisher spawns Mecha Leviathan
  const finisherTarget = { x: 600, y: 580, isDead: false, hp: 900, takeDamage() {} };
  dtHero.ultimateRuntime.execute(Object.assign({}, cyberEntity, { hp: 800, maxHp: 1180, setState() {} }), 'ultimate_bagua_fish', 0.016, [finisherTarget], {
    p: 1.0,
    hitEnemy() {}
  });
  check(fx.serpentFx.some(s => s.kind === 'cyber_mecha_leviathan'), 'Ultimate finisher spawns cyber_mecha_leviathan');

  fx.renderCyberpunkBackdrop(stubCtx, 1280, 720, { x: 80, y: 0 });
  fx.renderCyberpunkForeground(stubCtx, 1280, 720, { x: 80, y: 0 });

  // reduceFlash scales down particles
  window.fxSettings.reduceFlash = true;
  fx.triggerCyberpunkDomain('victory', 5.2);
  check(fx._cyberDomainParticles.length <= 24, 'reduceFlash scales down Cyberpunk Domain particles');
  window.fxSettings.reduceFlash = false;

  // Victory emote opens Cyber Torii & Cyber-Koi
  fx.clearCombatEffects();
  check(fx._cyberDomainTimer === 0 && fx._cyberDomainMode === null && fx._cyberDomainParticles.length === 0, 'clearCombatEffects cleans up Cyberpunk Domain completely');

  reg.emitSkillVFX(cyberEntity, 'victory_daotu_cyberpunk', 0.0, 0.05, fx, []);
  check(fx._cyberDomainTimer > 4.0 && fx._cyberDomainMode === 'victory', 'Victory emote opens Cyberpunk Domain (victory mode)');
  reg.emitSkillVFX(cyberEntity, 'victory_daotu_cyberpunk', 0.20, 0.28, fx, []);
  check(fx.serpentFx.some(s => s.kind === 'cyber_victory_koi'), 'Victory emote spawns cyber_victory_koi');

  for (let i = 0; i < 4; i++) {
    fx.update(0.016);
    fx.renderWorld(stubCtx, { x: 0, y: 0 });
  }
  fx.update(6.0);
  check(fx._cyberDomainTimer === 0 && fx._cyberDomainMode === null && fx._cyberDomainParticles.length === 0, 'Cyberpunk Domain cleans up naturally after timeout');
}

// ---------------------------------------------------------------------------
// 4. KHÔNG ẢNH HƯỞNG ĐÀO TỬ MẶC ĐỊNH & TÍCH HỢP GAMEFLOW VICTORY
// ---------------------------------------------------------------------------
{
  const defEntity = { charId: 'daotu', characterId: 'daotu', equippedSkin: 'default', x: 500, y: 580, facing: 1, z: 0 };
  fx.clearCombatEffects();
  reg.emitSkillVFX(defEntity, 'punch_straight', 0.20, 0.34, fx, []);
  check(!fx.serpentFx.some(s => s.kind === 'cyber_laser_whip'), 'Default Đào Tử does not emit Cyberpunk VFX');

  reg.emitSkillVFX(defEntity, 'ultimate_bagua_fish', 0.0, 0.08, fx, []);
  check(fx._cyberDomainTimer === 0, 'Default Đào Tử does not open Cyberpunk Domain');

  const gf = Object.create(window.GameFlow.prototype);
  let setStateCall = null;
  gf.state = 'PLAYING';
  gf.stageCompletedPending = false;
  gf.enemies = [];
  gf.projectiles = [];
  gf.player = {
    charId: 'daotu',
    equippedSkin: 'cyberpunk',
    hp: 1000,
    maxHp: 1180,
    setState: (st, dur) => { setStateCall = { st, dur }; }
  };
  gf.cancelGameOverTimer = () => {};
  gf.recordStageProgress = () => {};
  gf.calculateStageStats = () => ({ timeStr: '0:22', maxCombo: 6, hits: 14, dodges: 3 });
  gf.later = () => {};
  gf.toast = () => {};
  window.stageManager = { getCurrentStage: () => ({ title: 'Cyber Test' }), currentStageIndex: 1 };
  window.onlineManager = null;

  gf.triggerStageVictory();
  check(setStateCall && setStateCall.st === 'victory_daotu_cyberpunk' && setStateCall.dur === 4.55, 'GameFlow triggers victory_daotu_cyberpunk for Cyber Đào Tử');
  check(gf.pvpVictoryTarget === gf.player && gf.pvpVictoryZoom > 0, 'GameFlow sets camera target for Cyber Đào Tử victory');
}

console.log(`\n🎉 ALL ${passed} CYBERPUNK ĐÀO TỬ SKIN CHECKS PASSED!`);
