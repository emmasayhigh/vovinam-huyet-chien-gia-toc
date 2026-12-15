/**
 * VOVINAM: SÁT THẦN GIẢI CỨU HỨA VŨ ĐẠI
 * js/effects.js - Particle Systems, Screen Shake, Weather, Slash Arcs, Ground Cracks & Impact Stars
 */

class EffectManager {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.ghostTrails = [];
    this.rainDrops = [];
    this.ripples = [];
    this.impactStars = [];
    this.groundCracks = [];
    this.lightningArcs = [];
    this.dimensionalSlashes = [];
    this.serpentFx = [];
    this.magmaCraters = [];
    this.sonicCones = [];
    this.thunderStrikes = [];
    this.skillProps = [];
    this.scheduledEffects = [];
    this.maxParticles = 480;
    this.cinematic = null;
    this.finisherCutIn = null;

    // Screen Shake
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;

    // Hit Flash
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';

    // Slow Motion (Bullet time)
    this.timeScale = 1.0;
    this.slowMoDuration = 0;

    // Mưa môi trường (Màn 1)
    this.isRaining = true;
    this.initRain(150);
    this._oniDomainTimer = 0;
    this._oniDomainMax = 0;
    this._oniDomainMode = null;
    this._oniDomainParticles = [];
    this._cyberDomainTimer = 0;
    this._cyberDomainMax = 0;
    this._cyberDomainMode = null;
    this._cyberDomainParticles = [];
    this._spriteCache = {};
    this._getEffectSprite('tieuquy_imp', 'assets/images/effects/tieuquy_imp.png');
    this._getEffectSprite('than_trung_crow', 'assets/images/effects/than_trung_crow.png');
    this._getEffectSprite('croc_lower', 'assets/images/effects/croc_body_lower.png');
    this._getEffectSprite('croc_upper', 'assets/images/effects/croc_upper_jaw.png');
    this._getEffectSprite('dog_lower', 'assets/images/effects/dog_jaw_lower.png');
    this._getEffectSprite('dog_upper', 'assets/images/effects/dog_jaw_upper.png');
    this._getEffectSprite('tiger_lower', 'assets/images/effects/tiger_jaw_lower.png');
    this._getEffectSprite('tiger_upper', 'assets/images/effects/tiger_jaw_upper.png');
    this._getEffectSprite('grey_tiger_pounce', 'assets/images/effects/grey_tiger_pounce.png');
    this._getEffectSprite('namcheo_tsunami_croc', 'assets/images/effects/namcheo_tsunami_croc.png');
    this._getEffectSprite('namcheo_v2_croc5', 'assets/images/effects/namcheo_v2_croc5.png');
    this._getEffectSprite('namcheo_v2_croc_pack', 'assets/images/effects/namcheo_v2_croc_pack.png');
    this._getEffectSprite('namcheo_v2_tsunami', 'assets/images/effects/namcheo_v2_tsunami.png');
    this._getEffectSprite('namcheo_v2_jaw', 'assets/images/effects/namcheo_v2_jaw.png');
    this._getEffectSprite('namcheo_v2_river_dock', 'assets/images/effects/namcheo_v2_river_dock.jpg');
    this._getEffectSprite('vinhtam_noel_backdrop', 'assets/images/effects/vinhtam_noel_backdrop.jpg');
    this._getEffectSprite('vinhtam_santaSleigh', 'assets/images/effects/vinhtam_santa_sleigh.png');
    this._noelSantaBackdropTimer = 0;
    this._noelSantaBackdropMax = 2.8;
  }

  /**
   * Tải lười sprite hiệu ứng/triệu hồi (an toàn cả trên Node headless).
   */
  _getEffectSprite(key, src) {
    if (typeof Image === 'undefined') return null;
    if (!this._spriteCache[key]) {
      const img = new Image();
      img.src = src;
      this._spriteCache[key] = img;
    }
    const cached = this._spriteCache[key];
    return (cached && cached.complete && cached.naturalWidth > 0) ? cached : null;
  }

  initRain(count = 220) {
    this.rainDrops = [];
    for (let i = 0; i < count; i++) {
      this.rainDrops.push({
        x: Math.random() * 1700 - 150,
        y: Math.random() * 850 - 100,
        speed: 14 + Math.random() * 9,
        length: 16 + Math.random() * 12,
        alpha: 0.18 + Math.random() * 0.32
      });
    }
  }

  setWeather(stageNumber) {
    this.currentStageNumber = stageNumber;
    this.isRaining = (stageNumber === 1);
    this.isStorming = (stageNumber === 11);
    this.isMountainMist = (stageNumber === 8);
    this.isIndustrialSparks = (stageNumber === 2);
    if (this.isRaining && (!this.rainDrops || this.rainDrops.length < 200)) {
      this.initRain(220);
    }
  }

  triggerScreenShake(intensity = 8, duration = 0.25, dirX = 0, dirY = 0) {
    const fx = window.fxSettings;
    if (fx) {
      if (fx.shakeScale !== undefined) {
        intensity *= fx.shakeScale;
      } else if (fx.reduceShake) {
        intensity *= 0.3;
        duration *= 0.7;
      }
    }
    if (intensity <= 0.05) return;
    // Giới hạn trên: rung quá mạnh làm mất phương hướng
    intensity = Math.min(intensity, 14);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeDirX = dirX;
    this.shakeDirY = dirY;
  }

  triggerFlash(color = '#ffffff', alpha = 0.6) {
    const fx = window.fxSettings;
    if (fx && fx.reduceFlash) alpha *= 0.25;
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  triggerOniCrimsonScreen(holdSec = 0.58) {
    const fx = window.fxSettings;
    const scale = (fx && fx.reduceFlash) ? 0.45 : 1.0;
    this._crimsonScreenAlpha = 0.72 * scale;
    this._crimsonScreenHold = holdSec;
    this._crimsonScreenSlice = 1.0;
  }

  triggerPhantomMoonCity(duration = 2.6) {
    this._phantomCityTimer = Math.max(this._phantomCityTimer || 0, duration);
    this._phantomCityMax = Math.max(this._phantomCityMax || 0, duration);
  }

  triggerNamCheoV2RiverBackdrop(duration = 2.6) {
    this._namCheoV2RiverTimer = Math.max(this._namCheoV2RiverTimer || 0, duration);
    this._namCheoV2RiverMax = Math.max(this._namCheoV2RiverMax || 0, duration);
  }

  triggerNoelSantaBackdrop(duration = 2.8) {
    this._noelSantaBackdropTimer = Math.max(this._noelSantaBackdropTimer || 0, duration);
    this._noelSantaBackdropMax = Math.max(this._noelSantaBackdropMax || 0, duration);
  }

  triggerOniInfernalDomain(mode = 'ultimate', duration = 2.45) {
    const resolvedMode = mode === 'victory' ? 'victory' : 'ultimate';
    this._oniDomainMode = resolvedMode;
    this._oniDomainTimer = Math.max(this._oniDomainTimer || 0, duration);
    this._oniDomainMax = Math.max(this._oniDomainMax || 0, duration);

    const reduce = !!(window.fxSettings && window.fxSettings.reduceFlash);
    const targetCount = reduce ? 26 : (resolvedMode === 'victory' ? 58 : 48);
    if (!Array.isArray(this._oniDomainParticles)) this._oniDomainParticles = [];
    while (this._oniDomainParticles.length < targetCount) {
      const idx = this._oniDomainParticles.length;
      const isSmoke = (idx % 4 === 0);
      this._oniDomainParticles.push({
        kind: isSmoke ? 'smoke' : (idx % 3 === 0 ? 'ash' : 'ember'),
        nx: Math.random(),
        ny: Math.random(),
        vx: (Math.random() - 0.5) * (isSmoke ? 0.015 : 0.035),
        vy: -(isSmoke ? (0.06 + Math.random() * 0.08) : (0.14 + Math.random() * 0.24)),
        size: isSmoke ? (22 + Math.random() * 26) : (1.6 + Math.random() * 2.8),
        color: null,
        phase: Math.random() * Math.PI * 2,
        heat: Math.random(),
        fg: !isSmoke && (idx % 5 === 0)
      });
    }
    if (this._oniDomainParticles.length > targetCount) {
      this._oniDomainParticles.length = targetCount;
    }
  }

  stopOniInfernalDomain() {
    this._oniDomainTimer = 0;
    this._oniDomainMax = 0;
    this._oniDomainMode = null;
    if (Array.isArray(this._oniDomainParticles)) {
      this._oniDomainParticles.length = 0;
    }
  }

  triggerCyberpunkDomain(mode = 'ultimate', duration = 2.65) {
    const resolvedMode = mode === 'victory' ? 'victory' : 'ultimate';
    this._cyberDomainMode = resolvedMode;
    this._cyberDomainTimer = Math.max(this._cyberDomainTimer || 0, duration);
    this._cyberDomainMax = Math.max(this._cyberDomainMax || 0, duration);

    const reduce = !!(window.fxSettings && window.fxSettings.reduceFlash);
    const targetCount = reduce ? 24 : (resolvedMode === 'victory' ? 54 : 46);
    if (!Array.isArray(this._cyberDomainParticles)) this._cyberDomainParticles = [];
    while (this._cyberDomainParticles.length < targetCount) {
      const idx = this._cyberDomainParticles.length;
      const isRain = (idx % 3 !== 0);
      this._cyberDomainParticles.push({
        kind: isRain ? 'rain' : (idx % 6 === 0 ? 'cube' : 'spark'),
        nx: Math.random(),
        ny: Math.random(),
        vx: (Math.random() - 0.5) * 0.02,
        vy: isRain ? (0.42 + Math.random() * 0.36) : -(0.12 + Math.random() * 0.18),
        size: isRain ? (12 + Math.random() * 14) : (2.2 + Math.random() * 3.0),
        tone: idx % 3 === 0 ? '#facc15' : (idx % 2 === 0 ? '#d946ef' : '#00f5ff'),
        phase: Math.random() * Math.PI * 2,
        fg: (idx % 5 === 0)
      });
    }
    if (this._cyberDomainParticles.length > targetCount) {
      this._cyberDomainParticles.length = targetCount;
    }
  }

  stopCyberpunkDomain() {
    this._cyberDomainTimer = 0;
    this._cyberDomainMax = 0;
    this._cyberDomainMode = null;
    if (Array.isArray(this._cyberDomainParticles)) {
      this._cyberDomainParticles.length = 0;
    }
  }

  createNamCheoV2JawBite(x, y, dir = 1, scale = 1.0, angle = 0, duration = 0.46) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'namcheo_v2_jaw',
      x: x || 0,
      y: y || 530,
      dir: dir || 1,
      scale: scale || 1.0,
      angle: angle || 0,
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
    if (Array.isArray(this.particles)) {
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: (x || 0) + (Math.random() - 0.5) * 34,
          y: (y || 530) + (Math.random() - 0.5) * 34,
          vx: (dir || 1) * (3 + Math.random() * 6),
          vy: -2.2 - Math.random() * 4.5,
          size: 2.6 + Math.random() * 3.0,
          color: i % 3 === 0 ? '#facc15' : (i % 2 === 0 ? '#34d399' : '#ccfbf1'),
          alpha: 0.95,
          life: 0.42,
          maxLife: 0.42,
          gravity: 0.16
        });
      }
    }
  }

  createNamCheoV2CrocCharge(x, y, dir = 1, scale = 1.05, vx = 420, duration = 1.15) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'namcheo_v2_croc_charge',
      x: x || 0,
      y: y || 565,
      dir: dir || 1,
      scale: scale || 1.05,
      vx: (dir || 1) * Math.abs(vx || 420),
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
  }

  createNamCheoV2CrocPackWave(x, y, dir = 1, duration = 1.48) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'namcheo_v2_croc_pack',
      x: (x || 0) - (dir || 1) * 145,
      y: y || 572,
      dir: dir || 1,
      vx: (dir || 1) * 470,
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
  }

  createNamCheoV2MegaTsunami(x, y, dir = 1, duration = 1.50) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'namcheo_v2_tsunami',
      x: (x || 0) - (dir || 1) * 190,
      y: y || 580,
      dir: dir || 1,
      vx: (dir || 1) * 560,
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
  }

  createNamCheoV2SeaSplashPool(x, y, dir = 1, duration = 2.65) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'namcheo_v2_sea_splash',
      x: x || 0,
      y: y || 585,
      dir: dir || 1,
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
  }

  createPhantomCardFan(x, y, dir = 1, count = 5, spread = 0.65, speed = 420) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const suits = ['♠', '♥', '♦', '♣'];
    const cards = [];
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const ang = frac * spread + (Math.random() - 0.5) * 0.08;
      const spd = speed * (0.86 + Math.random() * 0.30);
      cards.push({
        ox: (Math.random() - 0.5) * 10,
        oy: (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd * (dir || 1),
        vy: Math.sin(ang) * spd - 22,
        rot: Math.random() * Math.PI * 2,
        spin: (dir || 1) * (10 + Math.random() * 8),
        suit: suits[i % suits.length],
        red: (i % 4 === 1 || i % 4 === 2),
        scale: 0.85 + Math.random() * 0.35
      });
    }
    this.serpentFx.push({
      kind: 'phantom_cards',
      x: x || 0,
      y: y || 520,
      dir: dir || 1,
      cards,
      t: 0,
      life: 0.78,
      maxLife: 0.78,
      alpha: 1
    });
  }

  createPhantomDoveBurst(x, y, dir = 1, count = 4, wide = false) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const doves = [];
    for (let i = 0; i < count; i++) {
      const spreadX = wide ? (Math.random() - 0.5) * 240 : (Math.random() - 0.5) * 56;
      const spreadY = wide ? (Math.random() - 0.5) * 120 : (Math.random() - 0.5) * 44;
      const flightDir = wide ? (i % 2 === 0 ? (dir || 1) : -(dir || 1)) : (dir || 1);
      doves.push({
        ox: spreadX,
        oy: spreadY,
        vx: flightDir * (145 + Math.random() * 140),
        vy: -75 - Math.random() * 95,
        facing: flightDir,
        phase: Math.random() * Math.PI * 2,
        scale: 0.82 + Math.random() * 0.44
      });
    }
    const feathers = [];
    for (let f = 0; f < count * 5; f++) {
      feathers.push({
        ox: (Math.random() - 0.5) * (wide ? 260 : 75),
        oy: (Math.random() - 0.5) * (wide ? 120 : 50),
        vx: (Math.random() - 0.5) * 65 + (dir || 1) * 30,
        vy: -25 + Math.random() * 55,
        phase: Math.random() * Math.PI * 2,
        size: 3.5 + Math.random() * 3.5
      });
    }
    this.serpentFx.push({
      kind: 'phantom_doves',
      x: x || 0,
      y: y || 520,
      dir: dir || 1,
      doves,
      feathers,
      t: 0,
      life: wide ? 1.65 : 1.15,
      maxLife: wide ? 1.65 : 1.15,
      alpha: 1
    });
  }

  createPhantomSmokePop(x, y, radius = 58, withCards = true) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const puffs = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const d = radius * (0.28 + Math.random() * 0.65);
      puffs.push({
        vx: Math.cos(a) * d * 1.6,
        vy: Math.sin(a) * d * 1.1 - 24,
        r: 14 + Math.random() * 18,
        tint: i % 3 === 0 ? '#e0f2fe' : (i % 3 === 1 ? '#ffffff' : '#ede9fe')
      });
    }
    this.serpentFx.push({
      kind: 'phantom_smoke',
      x: x || 0,
      y: y || 540,
      puffs,
      t: 0,
      life: 0.72,
      maxLife: 0.72,
      alpha: 1
    });
    if (withCards) {
      this.createPhantomCardFan(x, y - 16, 1, 3, 1.8, 170);
    }
  }

  createPhantomMagicRing(x, y, radius = 78, color = '#38bdf8') {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'phantom_magic_ring',
      x: x || 0,
      y: y || 580,
      radius,
      color,
      t: 0,
      life: 0.85,
      maxLife: 0.85,
      alpha: 1
    });
  }

  createPhantomGrappleLine(x, y, dir = 1, duration = 1.25) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'phantom_grapple',
      x: x || 0,
      y: y || 520,
      dir: dir || 1,
      t: 0,
      life: duration,
      maxLife: duration,
      alpha: 1
    });
  }

  createPhantomJokerShot(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'phantom_joker_shot',
      x: x || 0,
      y: y || 500,
      dir: d,
      vx: d * 680,
      t: 0,
      life: 0.62,
      maxLife: 0.62,
      alpha: 1
    });
    this.createPhantomCardFan(x, y, d, 4, 0.72, 370);
    this.createPhantomDoveBurst(x - d * 18, y - 6, d, 2, false);
    this.createHitSparks(x + d * 12, y, 10, true, ['#38bdf8', '#a855f7']);
  }

  createPhantomMoonCrescent(x, y, dir = 1, radius = 94) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'phantom_moon_crescent',
      x: x || 0,
      y: y || 520,
      dir: d,
      radius: radius || 94,
      t: 0,
      life: 0.44,
      maxLife: 0.44,
      alpha: 1
    });
    this.createPhantomCardFan(x, y, d, 6, 1.35, 420);
    this.createPhantomDoveBurst(x - d * 12, y - 12, d, 3, false);
  }

  createPhantomRunTrail(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    const suits = ['♠', '♥', '♦', '♣'];
    const sIdx = Math.floor(Math.random() * suits.length);
    this.serpentFx.push({
      kind: 'phantom_run_trail',
      x: x || 0,
      y: y || 540,
      dir: d,
      suit: suits[sIdx],
      red: sIdx === 1 || sIdx === 2,
      vx: -d * (45 + Math.random() * 45),
      vy: -18 - Math.random() * 24,
      rot: Math.random() * Math.PI * 2,
      t: 0,
      life: 0.48,
      maxLife: 0.48,
      alpha: 1
    });
  }

  triggerSlowMo(scale = 0.25, duration = 0.35) {
    this.timeScale = scale;
    this.slowMoDuration = duration;
  }

  // Tạo tia lửa va chạm phong cách Arcade Beat'em up (Streak Sparks + Impact Starburst)
  createHitSparks(x, y, count = 10, isCrit = false, colorOpts = null) {
    const customBase = typeof colorOpts === 'string'
      ? colorOpts
      : (Array.isArray(colorOpts) ? colorOpts[0] : (colorOpts && colorOpts.base));
    const customAlt = (Array.isArray(colorOpts) ? colorOpts[1] : (colorOpts && colorOpts.alt)) || '#ffffff';
    const baseColor = customBase || (isCrit ? '#ffd700' : '#ff3344');
    const altColor = customBase ? customAlt : (isCrit ? '#fffbeb' : '#00f0ff');

    // 1. Ngôi sao va chạm (Impact Starburst)
    this.impactStars.push({
      x: x,
      y: y,
      size: isCrit ? 36 : 22,
      color: customBase || (isCrit ? '#ffd700' : '#ffffff'),
      fringe: baseColor,
      alpha: 1.0,
      life: isCrit ? 0.22 : 0.15,
      maxLife: isCrit ? 0.22 : 0.15,
      rotation: Math.random() * Math.PI
    });

    // 2. Tia lửa vận tốc (Streak sparks với motion blur)
    const pCount = Math.min(22, count + (isCrit ? 6 : 0));
    for (let i = 0; i < pCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * (isCrit ? 11 : 7);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 2.2 + Math.random() * 2.2,
        color: Math.random() > 0.45 ? baseColor : altColor,
        alpha: 1.0,
        life: 0.18 + Math.random() * 0.18,
        maxLife: 0.36,
        gravity: 0.18,
        isStreak: true
      });
    }

    // 3. Sóng chấn động ánh sáng
    if (isCrit && this.shockwaves.length < 8) {
      this.shockwaves.push({
        x: x,
        y: y,
        radius: 8,
        maxRadius: isCrit ? 56 : 34,
        color: customBase || (isCrit ? '#ffd700' : '#00d2ff'),
        alpha: 0.85,
        lineWidth: isCrit ? 3.5 : 2.5
      });
    }
  }

  // Vết nứt mặt đất khi nện búa/đòn nặng (Ground Crack)
  createGroundCrack(x, y, radius = 80, color = '#7dd3fc') {
    const branches = [];
    const numBranches = 4;
    for (let b = 0; b < numBranches; b++) {
      const angle = (b / numBranches) * Math.PI + (Math.random() - 0.5) * 0.45;
      const pts = [{ x: x, y: y }];
      let cx = x, cy = y;
      const segs = 3 + Math.floor(Math.random() * 3);
      const step = (radius / segs);
      for (let s = 1; s <= segs; s++) {
        cx += Math.cos(angle) * step + (Math.random() - 0.5) * 14;
        cy += Math.sin(angle) * (step * 0.35) + (Math.random() - 0.5) * 6; // Dẹt theo trục Y của góc nhìn 2.5D
        pts.push({ x: cx, y: cy });
      }
      branches.push(pts);
    }

    this.groundCracks.push({
      branches: branches,
      color: color,
      alpha: 1.0,
      life: 1.2,
      maxLife: 1.2
    });

    // Bắn mảnh đá vụn
    for (let i = 0; i < 14; i++) {
      const angle = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd = 3.5 + Math.random() * 7;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 3.5 + Math.random() * 4,
        color: Math.random() > 0.5 ? '#64748b' : color,
        alpha: 1.0,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: 0.35,
        isDebris: true
      });
    }
  }

  // Khí Vovinam (Blue Chi / Việt Võ Đạo Energy)
  createEnergySparks(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const speed = 2 + Math.random() * 4.5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 22,
        y: y + (Math.random() - 0.5) * 22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 4,
        color: Math.random() > 0.5 ? '#00e5ff' : '#0066ff',
        alpha: 0.95,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: -0.05,
        isStreak: true
      });
    }
  }

  // Bụi đất khi dậm nhảy, tiếp đất hoặc ngã (Dust puff)
  createDust(x, y, count = 8, spread = 30) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -0.6 - Math.random() * 1.6,
        size: 4 + Math.random() * 5,
        color: '#94a3b8',
        alpha: 0.55,
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5,
        gravity: 0.02
      });
    }
  }

  // Đẩy hạt có giới hạn bộ nhớ để tránh rò rỉ khi spam skill
  _pushParticle(p) {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  clearSkillEffects() {
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.ghostTrails.length = 0;
    this.impactStars.length = 0;
    this.groundCracks.length = 0;
    this.lightningArcs.length = 0;
    this.dimensionalSlashes.length = 0;
    if (this.serpentFx) this.serpentFx.length = 0;
    this.magmaCraters.length = 0;
    this.sonicCones.length = 0;
    this.thunderStrikes.length = 0;
    this.skillProps.length = 0;
    this.scheduledEffects.length = 0;
  }

  scheduleEffect(delaySec, fn) {
    if (typeof fn !== 'function') return;
    if (delaySec <= 0) { fn(); return; }
    this.scheduledEffects.push({ timer: delaySec, fn });
  }

  // ---- HIỆU ỨNG KỸ NĂNG ĐẶC TRƯNG THEO BẢN SẮC NHÂN VẬT ----

  // 1. Vovinam Long Hổ / Hoa Sen Thanh Kim (Ngô Nhất Nghị & Trang phục Vovinam)
  createDragonTigerLotus(x, y, dir = 1, radius = 85, duration = 0.45) {
    this.skillProps.push({
      kind: 'lotus', x, y, dir, radius: 14, maxRadius: radius,
      rot: 0, spin: 4.5 * dir, color: '#38bdf8', accent: '#facc15',
      life: duration, maxLife: duration, alpha: 1
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this._pushParticle({
        x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10,
        vx: Math.cos(a) * (3.2 + Math.random() * 4.5) + dir * 2.2,
        vy: Math.sin(a) * (2.6 + Math.random() * 3.5) - 0.8,
        size: 3 + Math.random() * 3.2,
        color: i % 3 === 0 ? '#facc15' : '#38bdf8',
        alpha: 0.95, life: 0.28 + Math.random() * 0.2, maxLife: 0.48,
        gravity: -0.02, isStreak: true
      });
    }
  }

  // 2. Muzzle Flash + Vỏ Đạn Đồng + Tàn Tro Đô-la (Phó Văn Anh)
  createMuzzleFlash(x, y, dir = 1, color = '#facc15') {
    this.skillProps.push({
      kind: 'muzzle', x, y, dir, radius: 34, maxRadius: 42,
      rot: (Math.random() - 0.5) * 0.25, spin: 0, color, accent: '#ef4444',
      life: 0.14, maxLife: 0.14, alpha: 1
    });
    for (let i = 0; i < 10; i++) {
      const spread = (Math.random() - 0.5) * 0.5;
      const spd = 7 + Math.random() * 9;
      this._pushParticle({
        x, y,
        vx: Math.cos(spread) * dir * spd,
        vy: Math.sin(spread) * spd - 0.4,
        size: 2.4 + Math.random() * 2.6,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#facc15' : '#f97316'),
        alpha: 1, life: 0.18 + Math.random() * 0.14, maxLife: 0.32,
        gravity: 0.04, isStreak: true
      });
    }
    this.createBrassShell(x - dir * 10, y - 4, dir);
  }

  createBrassShell(x, y, dir = 1) {
    this.skillProps.push({
      kind: 'shell', x, y, dir, vx: -dir * (1.8 + Math.random() * 2.4),
      vy: -(3.2 + Math.random() * 2.6), rot: Math.random() * Math.PI,
      spin: (Math.random() > 0.5 ? 1 : -1) * 14, color: '#eab308', accent: '#fef08a',
      life: 0.55, maxLife: 0.55, alpha: 1
    });
  }

  createBanknoteScatter(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      this.skillProps.push({
        kind: 'note', x: x + (Math.random() - 0.5) * 60, y: y - 40 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 4.5, vy: -1.8 - Math.random() * 2.4,
        rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 7,
        color: i % 3 === 0 ? '#ef4444' : '#fde047', accent: '#78350f',
        life: 0.75 + Math.random() * 0.35, maxLife: 1.1, alpha: 1
      });
    }
  }

  // 3. Lưới Lục Giác Lượng Tử & Vệt Glitch (Phó Tiến Đăng)
  createQuantumLockOn(x, y, radius = 64, duration = 0.42) {
    this.skillProps.push({
      kind: 'hex_lock', x, y, dir: 1, radius: radius * 1.35, maxRadius: radius,
      rot: 0, spin: 5.5, color: '#00d2ff', accent: '#a5f3fc',
      life: duration, maxLife: duration, alpha: 1
    });
  }

  createCyberHexBurst(x, y, dir = 1, color = '#00d2ff') {
    this.skillProps.push({
      kind: 'hex_burst', x, y, dir, radius: 16, maxRadius: 72,
      rot: Math.random() * Math.PI, spin: 3.0 * dir, color, accent: '#ffffff',
      life: 0.28, maxLife: 0.28, alpha: 1
    });
    for (let i = 0; i < 12; i++) {
      const ang = (Math.random() - 0.5) * 1.4;
      const spd = 4.5 + Math.random() * 7.5;
      this._pushParticle({
        x, y, vx: dir * Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 2.8 + Math.random() * 2.6, color: i % 2 === 0 ? color : '#e0f2fe',
        alpha: 0.95, life: 0.22 + Math.random() * 0.16, maxLife: 0.38,
        gravity: 0, isStreak: true
      });
    }
  }

  // 4. Ấn Ký Gia Chủ & Cột Truy Sát Đế Vương (Hứa Vũ Đại)
  createImperialSeal(x, y, radius = 78, duration = 0.55, color = '#dc2626') {
    this.skillProps.push({
      kind: 'imperial_seal', x, y, dir: 1, radius: radius * 0.4, maxRadius: radius,
      rot: 0, spin: 2.2, color, accent: '#facc15',
      life: duration, maxLife: duration, alpha: 1
    });
  }

  createOrbitalPillar(x, y, color = '#f43f5e') {
    this.skillProps.push({
      kind: 'orbital_pillar', x, y, dir: 1, radius: 34, maxRadius: 56,
      rot: 0, spin: 0, color, accent: '#fef08a',
      life: 0.36, maxLife: 0.36, alpha: 1
    });
    this.createGroundCrack(x, y, 75, '#facc15');
    this.createShockRing(x, y - 10, color);
  }

  // 5. Lốc Xoáy Thanh Phong (Hứa Bích Lâm)
  createWindVortex(x, y, dir = 1, radius = 58, duration = 0.36) {
    this.skillProps.push({
      kind: 'wind_vortex', x, y, dir, radius: radius * 0.45, maxRadius: radius,
      rot: 0, spin: 10 * dir, color: '#22c55e', accent: '#bef264',
      life: duration, maxLife: duration, alpha: 1
    });
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      this._pushParticle({
        x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 14,
        vx: dir * (3.5 + Math.random() * 5.5), vy: -1.5 - Math.random() * 2.5,
        size: 2.8 + Math.random() * 2.8, color: i % 3 === 0 ? '#ffffff' : '#4ade80',
        alpha: 0.9, life: 0.25 + Math.random() * 0.2, maxLife: 0.45,
        gravity: -0.04, isStreak: true
      });
    }
  }

  // 6. Cánh Phụng Hoàng & Vòm Hỏa Liên (Triệu Đình An)
  createPhoenixWingFlare(x, y, dir = 1, duration = 0.45) {
    this.skillProps.push({
      kind: 'phoenix_wings', x, y, dir, radius: 22, maxRadius: 96,
      rot: 0, spin: 0, color: '#f97316', accent: '#fef08a',
      life: duration, maxLife: duration, alpha: 1
    });
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 32, y: y - Math.random() * 35,
        vx: Math.cos(a) * (2 + Math.random() * 4) - dir * 1.4,
        vy: Math.sin(a) * (2.5 + Math.random() * 4) - 1.2,
        size: 3.2 + Math.random() * 3.5, color: i % 3 === 0 ? '#fef08a' : '#f97316',
        alpha: 0.95, life: 0.3 + Math.random() * 0.25, maxLife: 0.55,
        gravity: -0.06, isStreak: true
      });
    }
  }

  createSacredDome(x, y, radius = 140, duration = 0.46) {
    this.skillProps.push({
      kind: 'sacred_dome', x, y, dir: 1, radius: 18, maxRadius: radius,
      rot: 0, spin: 0, color: '#f59e0b', accent: '#fef08a',
      life: duration, maxLife: duration, alpha: 1
    });
  }

  // 7. Đá Vỡ & Bụi Địa Chấn Sơn Cước (Phó Đặng Hoàng Anh)
  createEarthShardBurst(x, y, dir = 1, count = 12) {
    for (let i = 0; i < count; i++) {
      const spd = 2.8 + Math.random() * 5.2;
      const up = -(3.5 + Math.random() * 5.5);
      this.skillProps.push({
        kind: 'rock', x: x + (Math.random() - 0.5) * 44, y: y - 4,
        dir, vx: ((Math.random() - 0.5) * 2 + dir * 0.45) * spd, vy: up,
        rot: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 11,
        radius: 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#d97706' : '#78350f', accent: '#fde68a',
        life: 0.48 + Math.random() * 0.25, maxLife: 0.73, alpha: 1
      });
    }
  }

  // 8. Huyễn Ảnh Đao Khí & Phi Tiêu Tản Mạn (Phó Dung Hải)
  createShadowDecoyCut(x, y, dir = 1, color = '#f43f5e') {
    this.createDimensionalSlash(x + (Math.random() - 0.5) * 32, y - 55, (Math.random() - 0.5) * 0.9, 130, color);
    this.createDimensionalSlash(x + (Math.random() - 0.5) * 32, y - 55, Math.PI * 0.5 + (Math.random() - 0.5) * 0.6, 120, '#0f172a');
    this.createShurikenBurst(x, y - 48, dir, 4);
  }

  createShurikenBurst(x, y, dir = 1, count = 5) {
    for (let i = 0; i < count; i++) {
      const ang = (i - (count - 1) / 2) * 0.28 + (dir < 0 ? Math.PI : 0);
      const spd = 6.5 + Math.random() * 4;
      this.skillProps.push({
        kind: 'shuriken', x, y, dir,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        rot: 0, spin: 18, radius: 7,
        color: '#e2e8f0', accent: '#f43f5e',
        life: 0.34, maxLife: 0.34, alpha: 1
      });
    }
  }

  // 9. Trận Đồ Hàn Băng & Mảnh Băng Vỡ (Ngô Giang Mạnh)
  createFrostMandala(x, y, radius = 92, duration = 0.62) {
    this.skillProps.push({
      kind: 'frost_mandala', x, y, dir: 1, radius: radius * 0.25, maxRadius: radius,
      rot: 0, spin: 2.8, color: '#7dd3fc', accent: '#ffffff',
      life: duration, maxLife: duration, alpha: 1
    });
  }

  createIceShatterBurst(x, y, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 3.5 + Math.random() * 6.5;
      this.skillProps.push({
        kind: 'ice_shard', x, y, dir: 1,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.5,
        rot: ang, spin: (Math.random() - 0.5) * 8,
        radius: 5 + Math.random() * 5,
        color: i % 2 === 0 ? '#bae6fd' : '#38bdf8', accent: '#ffffff',
        life: 0.42 + Math.random() * 0.22, maxLife: 0.64, alpha: 1
      });
    }
  }

  // 10. Hiệu ứng Cá Sấu Đỏ Mũi Đớp Lên & Thủy Triều Sông Cửu Long (Ông Năm Chèo SSS)
  createCrocodileBite(x, y, dir = 1, scale = 1.0) {
    this.skillProps.push({
      kind: 'croc_bite',
      x,
      y,
      dir: dir || 1,
      scale: scale || 1.0,
      rot: 0,
      spin: 0,
      radius: 82 * (scale || 1.0),
      color: '#0f766e',
      accent: '#ef4444',
      life: 0.56,
      maxLife: 0.56,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#0ea5e9');
    this.createShockRing(x, y, '#ef4444');
    for (let i = 0; i < 18; i++) {
      const spread = (Math.random() - 0.5) * 5.2;
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 34 * scale,
        y: y - 10 - Math.random() * 36 * scale,
        vx: spread + (dir || 1) * 1.4,
        vy: -3.2 - Math.random() * 5.8,
        size: 3.0 + Math.random() * 3.8,
        color: i % 5 === 0 ? '#ef4444' : (i % 3 === 0 ? '#facc15' : '#38bdf8'),
        alpha: 1.0,
        life: 0.46 + Math.random() * 0.22,
        maxLife: 0.68,
        gravity: 0.16,
        isStreak: true
      });
    }
  }

  createCrocodileTailSweep(x, y, dir = 1, radius = 92) {
    this.skillProps.push({
      kind: 'croc_tail_sweep',
      x,
      y,
      dir: dir || 1,
      rot: 0,
      spin: (dir || 1) * 11,
      radius: radius * 0.45,
      maxRadius: radius,
      color: '#0ea5e9',
      accent: '#10b981',
      life: 0.42,
      maxLife: 0.42,
      alpha: 1.0
    });
  }

  createWaterSlashArc(x, y, dir = 1, angle = 0, radius = 68) {
    this.skillProps.push({
      kind: 'croc_slash',
      x,
      y,
      dir: dir || 1,
      vx: (dir || 1) * 1.6,
      vy: 0,
      rot: angle,
      spin: (dir || 1) * 3.8,
      radius,
      color: '#0ea5e9',
      accent: '#ef4444',
      life: 0.30,
      maxLife: 0.30,
      alpha: 1.0
    });
  }

  createCrocGauntletSnap(x, y, dir = 1, scale = 1.0) {
    this.skillProps.push({
      kind: 'croc_gauntlet_snap',
      x,
      y,
      dir: dir || 1,
      scale: scale || 1.0,
      vx: (dir || 1) * 2.2,
      vy: 0,
      rot: 0,
      spin: 0,
      radius: 42 * (scale || 1.0),
      color: '#0f766e',
      accent: '#ef4444',
      life: 0.28,
      maxLife: 0.28,
      alpha: 1.0
    });
  }

  createCrocScaleArmorBurst(x, y) {
    this.createShockRing(x, y, '#0ea5e9');
    this.createShockRing(x, y, '#ef4444');
    this.skillProps.push({
      kind: 'croc_scale_burst',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 6.5,
      radius: 24,
      maxRadius: 108,
      color: '#14b8a6',
      accent: '#ef4444',
      life: 0.38,
      maxLife: 0.38,
      alpha: 1.0
    });
  }

  // Châu Ngọc Thiên Khánh: Vòng kiếm khí Kiếm Xu (Hỏa Diễm hoặc Hắc Ám Đen-Tím skin Thần Trùng)
  createFlameCoinSlash(x, y, dir = 1, angle = 0, radius = 72, opts = null) {
    const theme = (typeof opts === 'string') ? opts : ((opts && opts.theme) || 'flame');
    const isVoid = theme === 'void';
    this.skillProps.push({
      kind: 'flame_coin_slash',
      theme,
      x,
      y,
      dir: dir || 1,
      vx: (dir || 1) * 1.9,
      vy: 0,
      rot: angle,
      spin: (dir || 1) * 4.6,
      radius,
      color: isVoid ? '#09090b' : '#f97316',
      accent: isVoid ? '#9333ea' : '#dc2626',
      coreColor: isVoid ? '#e9d5ff' : '#facc15',
      life: 0.34,
      maxLife: 0.34,
      alpha: 1.0
    });
  }

  // Ngô Nhị Linh Hạo: Đường đâm Ô Cán Thép & Lưới Thép Điện Từ Tầng 88
  createSteelUmbrellaThrust(x, y, dir = 1, angle = 0, radius = 84, color = '#06b6d4') {
    this.skillProps.push({
      kind: 'umbrella_thrust',
      x,
      y,
      dir: dir || 1,
      vx: (dir || 1) * 2.2,
      vy: 0,
      rot: angle,
      spin: 0,
      radius,
      color: color || '#06b6d4',
      accent: '#facc15',
      life: 0.28,
      maxLife: 0.28,
      alpha: 1.0
    });
    for (let i = 0; i < 8; i++) {
      this._pushParticle({
        x: x + (dir || 1) * (10 + i * 7),
        y: y + (Math.random() - 0.5) * 16,
        vx: (dir || 1) * (4.5 + Math.random() * 5),
        vy: (Math.random() - 0.5) * 2.5,
        size: 2.2 + Math.random() * 2.0,
        color: i % 3 === 0 ? '#facc15' : '#67e8f9',
        alpha: 0.95,
        life: 0.20 + Math.random() * 0.12,
        maxLife: 0.32,
        gravity: 0,
        isStreak: true
      });
    }
  }

  createTower88ElectroNet(x, y, radius = 148, duration = 0.65) {
    this.skillProps.push({
      kind: 'tower88_net',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 0.9,
      radius: radius * 0.35,
      maxRadius: radius,
      color: '#06b6d4',
      accent: '#facc15',
      life: duration,
      maxLife: duration,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#06b6d4');
  }

  createTeaCalmRing(x, y, radius = 64) {
    this.skillProps.push({
      kind: 'tea_calm',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 1.6,
      radius: radius * 0.45,
      maxRadius: radius,
      color: '#34d399',
      accent: '#fde047',
      life: 0.48,
      maxLife: 0.48,
      alpha: 1.0
    });
  }

  // Ngô Đào Tử: Roi dây câu Thái Cực, Vòng Xoáy Âm Dương Thủy & Bóng Cá Vạn Cân
  createTaiChiFishingWhip(x, y, dir = 1, angle = 0, radius = 98, color = '#14b8a6') {
    this.skillProps.push({
      kind: 'taichi_whip',
      x,
      y,
      dir: dir || 1,
      vx: (dir || 1) * 1.8,
      vy: 0,
      rot: angle,
      spin: (dir || 1) * 2.2,
      radius,
      color: color || '#14b8a6',
      accent: '#fde047',
      life: 0.32,
      maxLife: 0.32,
      alpha: 1.0
    });
    for (let i = 0; i < 8; i++) {
      this._pushParticle({
        x: x + (dir || 1) * (12 + i * 8),
        y: y + (Math.random() - 0.5) * 18,
        vx: (dir || 1) * (3.5 + Math.random() * 4.5),
        vy: -1.2 - Math.random() * 2.4,
        size: 2.4 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#fde047' : '#5eead4',
        alpha: 0.92,
        life: 0.24 + Math.random() * 0.14,
        maxLife: 0.38,
        gravity: 0.08,
        isStreak: true
      });
    }
  }

  createTaiChiWaterVortex(x, y, radius = 140, duration = 0.65) {
    this.skillProps.push({
      kind: 'taichi_vortex',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 5.5,
      radius: radius * 0.38,
      maxRadius: radius,
      color: '#14b8a6',
      accent: '#f8fafc',
      life: duration,
      maxLife: duration,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#14b8a6');
  }

  createBaguaFishArray(x, y, radius = 195, duration = 1.25) {
    this.skillProps.push({
      kind: 'bagua_fish_array',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 2.8,
      radius: radius * 0.35,
      maxRadius: radius,
      color: '#14b8a6',
      accent: '#fde047',
      life: duration,
      maxLife: duration,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#fde047');
  }

  // Đình Danh Thuần (Họ Đình — Thiên Trì Thủy Các): Thủy Ba Ngọc Bích, Sóng Nước Chảy Tiền Về & Cá Chép Hóa Rồng
  createDinhWaterThrust(x, y, dir = 1, angle = 0, radius = 90) {
    this.skillProps.push({
      kind: 'dinh_water_thrust',
      x,
      y,
      dir: dir || 1,
      vx: (dir || 1) * 2.1,
      vy: 0,
      rot: angle,
      spin: 0,
      radius,
      color: '#10b981',
      accent: '#fde047',
      life: 0.30,
      maxLife: 0.30,
      alpha: 1.0
    });
    for (let i = 0; i < 8; i++) {
      this._pushParticle({
        x: x + (dir || 1) * (10 + i * 7),
        y: y + (Math.random() - 0.5) * 16,
        vx: (dir || 1) * (4.0 + Math.random() * 4.5),
        vy: -1.0 - Math.random() * 2.0,
        size: 2.4 + Math.random() * 2.0,
        color: i % 3 === 0 ? '#fde047' : '#34d399',
        alpha: 0.94,
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        gravity: 0.08,
        isStreak: true
      });
    }
  }

  createDinhWaterFlowRing(x, y, radius = 72) {
    this.skillProps.push({
      kind: 'dinh_water_ring',
      x,
      y,
      dir: 1,
      rot: 0,
      spin: 2.4,
      radius: radius * 0.42,
      maxRadius: radius,
      color: '#10b981',
      accent: '#fde047',
      life: 0.50,
      maxLife: 0.50,
      alpha: 1.0
    });
  }

  createDinhDragonCarpAscent(x, y, dir = 1) {
    this.skillProps.push({
      kind: 'dinh_carp_dragon',
      x,
      y,
      dir: dir || 1,
      rot: 0,
      spin: 0,
      radius: 120,
      color: '#f59e0b',
      accent: '#10b981',
      life: 0.62,
      maxLife: 0.62,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#f59e0b');
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      this._pushParticle({
        x: x + Math.cos(a) * 26,
        y: y - 16 + Math.sin(a) * 12,
        vx: Math.cos(a) * (3.2 + Math.random() * 4.8),
        vy: -3.6 - Math.random() * 5.2,
        size: 3.0 + Math.random() * 3.0,
        color: i % 2 === 0 ? '#fde047' : '#34d399',
        alpha: 0.95,
        life: 0.34 + Math.random() * 0.20,
        maxLife: 0.54,
        gravity: 0.16,
        isStreak: true
      });
    }
  }

  createTenThousandPoundCatch(x, y, dir = 1) {
    this.skillProps.push({
      kind: 'giant_fish_catch',
      x,
      y,
      dir: dir || 1,
      rot: 0,
      spin: 0,
      radius: 95,
      color: '#0d9488',
      accent: '#fde047',
      life: 0.56,
      maxLife: 0.56,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#2dd4bf');
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      this._pushParticle({
        x: x + Math.cos(a) * 24,
        y: y - 16 + Math.sin(a) * 12,
        vx: Math.cos(a) * (3.2 + Math.random() * 4.5),
        vy: -3.5 - Math.random() * 5.2,
        size: 3.0 + Math.random() * 3.2,
        color: i % 4 === 0 ? '#fde047' : '#99f6e4',
        alpha: 0.95,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
        gravity: 0.18,
        isStreak: true
      });
    }
  }

  createTaoistFiend(fiend) {
    if (!fiend) return;
    this.skillProps.push({
      kind: 'taoist_fiend',
      summonKind: fiend.summonKind || 'imp',
      fiend,
      x: fiend.x,
      y: fiend.y,
      rot: 0,
      spin: 0,
      life: fiend.life || 6.0,
      maxLife: fiend.maxLife || 6.0,
      alpha: 1.0
    });
  }

  // 11. Hiệu ứng Mõm Chó Trắng Mũi Đỏ trồi lên từ mặt đất ngoạm cắn (Chó Đội Nón — Hứa Vũ Đại Ult)
  createDogJawsBite(x, y, dir = 1, scale = 1.0) {
    this.skillProps.push({
      kind: 'dog_bite',
      x,
      y,
      dir: dir || 1,
      scale: scale || 1.0,
      rot: 0,
      spin: 0,
      radius: 108 * (scale || 1.0),
      color: '#f8fafc',
      accent: '#dc2626',
      life: 0.64,
      maxLife: 0.64,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#dc2626', 112 * (scale || 1.0));
    this.createShockRing(x, y, '#f8fafc', 78 * (scale || 1.0));
    this.createGroundCrack(x, y, 96 * (scale || 1.0), '#dc2626');
    for (let i = 0; i < 18; i++) {
      const spread = (Math.random() - 0.5) * 6.0;
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 38 * scale,
        y: y - 12 - Math.random() * 44 * scale,
        vx: spread + (dir || 1) * 1.1,
        vy: -3.5 - Math.random() * 6.2,
        size: 3.2 + Math.random() * 3.8,
        color: i % 3 === 0 ? '#dc2626' : '#f8fafc',
        alpha: 1.0,
        life: 0.45 + Math.random() * 0.22,
        maxLife: 0.67,
        gravity: 0.16,
        isStreak: true
      });
    }
  }

  // 12. Hiệu ứng Hổ Xám Ngoạm (Ngô Nhất Nghị Skin Hổ Xám — Đấm ra hổ xám ngoạm)
  createTigerBite(x, y, dir = 1, scale = 1.0) {
    this.skillProps.push({
      kind: 'tiger_bite',
      x,
      y,
      dir: dir || 1,
      scale: scale || 1.0,
      rot: 0,
      spin: 0,
      radius: 98 * (scale || 1.0),
      color: '#cbd5e1',
      accent: '#18181b',
      life: 0.48,
      maxLife: 0.48,
      alpha: 1.0
    });
    this.createShockRing(x, y, '#e2e8f0', 88 * (scale || 1.0));
    for (let i = 0; i < 14; i++) {
      this._pushParticle({
        x: x + (Math.random() - 0.5) * 32 * scale,
        y: y + (Math.random() - 0.5) * 32 * scale,
        vx: (dir || 1) * (3.2 + Math.random() * 4.5),
        vy: (Math.random() - 0.5) * 4.8,
        size: 2.8 + Math.random() * 3.4,
        color: i % 4 === 0 ? '#f59e0b' : '#e2e8f0',
        alpha: 1.0,
        life: 0.32 + Math.random() * 0.16,
        maxLife: 0.48,
        gravity: 0.04,
        isStreak: true
      });
    }
  }

  // Hiệu ứng Sóng Năng Lượng Tuyệt Kỹ (Ultimate Shockwave Blast — dùng delta time, đa bảng màu)
  createUltimateBlast(x, y, opts = {}) {
    const primary = opts.primary || '#00e5ff';
    const secondary = opts.secondary || '#ffffff';
    const flashCol = opts.flash || primary;
    const count = opts.particles || 48;

    this.triggerFlash(flashCol, opts.flashAlpha !== undefined ? opts.flashAlpha : 0.78);
    this.triggerScreenShake(opts.shake || 16, opts.shakeDur || 0.52);
    if (opts.slowMo !== false) {
      this.triggerSlowMo(opts.slowScale || 0.24, opts.slowDur || 0.36);
    }

    for (let i = 0; i < 4; i++) {
      this.scheduleEffect(i * 0.055, () => {
        this.shockwaves.push({
          x: x,
          y: y,
          radius: 12 + i * 16,
          maxRadius: (opts.maxRadius || 190) + i * 42,
          color: i % 2 === 0 ? primary : secondary,
          alpha: 1.0,
          lineWidth: 5.5 - i
        });
      });
    }

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4.2 + Math.random() * 12;
      this._pushParticle({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3.2 + Math.random() * 5.0,
        color: i % 3 === 0 ? secondary : primary,
        alpha: 1.0,
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
        gravity: opts.gravity !== undefined ? opts.gravity : 0.06,
        isStreak: true
      });
    }
  }

  /**
   * Xóa sạch tàn dư hiệu ứng & vật triệu hồi (Tiểu Quỷ, Cá Sấu...) khi chuyển màn hoặc thoát Võ Đường.
   */
  clearCombatEffects() {
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.ghostTrails = [];
    this.ripples = [];
    this.impactStars = [];
    this.groundCracks = [];
    this.lightningArcs = [];
    this.dimensionalSlashes = [];
    this.serpentFx = [];
    this.magmaCraters = [];
    this.sonicCones = [];
    this.thunderStrikes = [];
    this.skillProps = [];
    this.scheduledEffects = [];
    this.cinematic = null;
    this.finisherCutIn = null;
    this._phantomCityTimer = 0;
    this._namCheoV2RiverTimer = 0;
    this._noelSantaBackdropTimer = 0;
    this._crimsonScreenAlpha = 0;
    this._crimsonScreenHold = 0;
    this._crimsonScreenSlice = 0;
    if (typeof this.stopOniInfernalDomain === 'function') {
      this.stopOniInfernalDomain();
    }
    if (typeof this.stopCyberpunkDomain === 'function') {
      this.stopCyberpunkDomain();
    }
  }

  // Kích hoạt Trình diễn Điện ảnh Tuyệt Kỹ (Cinematic Ultimate Presentation)
  triggerUltimateCinematic(charName, ultName, color = '#00f0ff', accent = '#ffd700', style = 'lightning') {
    this.cinematic = {
      active: true,
      timer: 1.25,
      maxTimer: 1.25,
      charName: charName || 'VIỆT VÕ SÁT THẦN',
      ultName: ultName || 'LONG HỔ XUẤT SƠN',
      color: color,
      accent: accent,
      style: style,
      speedlines: Array.from({ length: 28 }, () => ({
        angle: Math.random() * Math.PI * 2,
        len: 180 + Math.random() * 260,
        dist: 220 + Math.random() * 280,
        speed: 12 + Math.random() * 16,
        alpha: 0.35 + Math.random() * 0.45
      }))
    };
    this.triggerFlash(color, 0.7);
    this.triggerSlowMo(0.18, 0.45);
    this.triggerScreenShake(14, 0.35);
  }

  // Kích hoạt Khoảnh Khắc Tuyệt Kỹ Thủy Mặc / Hắc Ám (Signature Vovinam Finisher & Scissor-Kick Cut-in)
  triggerFinisherMoment(worldX, worldY, label = 'ĐÒN CHÂN KẸP CỔ', color = '#00f0ff', accent = '#ffd700') {
    this.finisherCutIn = {
      active: true,
      timer: 0.42,
      maxTimer: 0.42,
      worldX: worldX,
      worldY: worldY,
      label: label,
      color: color,
      accent: accent,
      speedlines: Array.from({ length: 22 }, (_, idx) => ({
        angle: (idx / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.12,
        inner: 90 + Math.random() * 70,
        len: 160 + Math.random() * 220,
        width: 1.5 + Math.random() * 2.2
      }))
    };
    this.createHitSparks(worldX, worldY, 18, true);
    this.triggerFlash(color, 0.45);
    this.triggerSlowMo(0.22, 0.28);
    this.triggerScreenShake(12, 0.32);
    if (window.game && typeof window.game.triggerCameraPunch === 'function') {
      window.game.triggerCameraPunch(1.08, 0.32, worldX, worldY);
    }
  }

  // Tia sét liên kết (Lightning Arc)
  createLightningArc(x1, y1, x2, y2, color = '#00f0ff', branches = 1) {
    const segments = 6;
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const nx = -dy / (dist || 1);
    const ny = dx / (dist || 1);

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (Math.random() - 0.5) * 28;
      pts.push({
        x: x1 + dx * t + nx * jitter,
        y: y1 + dy * t + ny * jitter
      });
    }
    pts.push({ x: x2, y: y2 });

    this.lightningArcs.push({
      pts: pts,
      color: color,
      alpha: 1.0,
      life: 0.2,
      maxLife: 0.2,
      width: 2.8
    });

    // Nhánh phụ nhỏ
    if (branches > 0 && pts.length > 3) {
      const mid = pts[2];
      const bPts = [{ x: mid.x, y: mid.y }];
      const bAngle = Math.random() * Math.PI * 2;
      const bLen = 35 + Math.random() * 45;
      bPts.push({ x: mid.x + Math.cos(bAngle) * bLen * 0.5 + (Math.random() - 0.5) * 15, y: mid.y + Math.sin(bAngle) * bLen * 0.5 });
      bPts.push({ x: mid.x + Math.cos(bAngle) * bLen, y: mid.y + Math.sin(bAngle) * bLen });
      this.lightningArcs.push({
        pts: bPts,
        color: '#ffffff',
        alpha: 0.9,
        life: 0.16,
        maxLife: 0.16,
        width: 1.6
      });
    }
  }

  // Vết cắt không gian (băng giá hoặc đường trảm Đen-Tím Hắc Ám)
  createSerpentTidalSlash(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'tidal_slash',
      x, y, dir: dir >= 0 ? 1 : -1,
      scale: scale || 1.0,
      t: 0,
      life: 0.36, maxLife: 0.36, alpha: 1
    });
  }

  createSerpentWaterPillar(x, y, height = 270, radius = 64) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'water_pillar',
      x, y, height, radius,
      t: 0,
      life: 0.68, maxLife: 0.68, alpha: 1
    });
  }

  createSerpentDashWake(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'dash_wake',
      x, y, dir: dir >= 0 ? 1 : -1,
      t: 0,
      life: 0.42, maxLife: 0.42, alpha: 1
    });
  }

  createNguTinhFangsBite(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'ngutinh_fangs',
      x, y, dir: dir >= 0 ? 1 : -1,
      scale: scale || 1.0,
      t: 0,
      life: 0.34, maxLife: 0.34, alpha: 1
    });
  }

  createNguTinhTalismanSeal(x, y, radius = 64) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'ngutinh_seal',
      x, y, radius: radius || 64,
      t: 0,
      life: 0.62, maxLife: 0.62, alpha: 1
    });
  }

  createNguTinhCentipedeEruption(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'ngutinh_spines',
      x, y, dir: dir >= 0 ? 1 : -1,
      t: 0,
      life: 0.52, maxLife: 0.52, alpha: 1
    });
  }

  createNguTinhSkyDrop(x, y, dir = 1, scale = 1.0, holdBeforeEmerge = true) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const obj = {
      kind: 'ngutinh_sky_drop',
      x, y, dir: dir >= 0 ? 1 : -1,
      emergeX: x,
      emergeY: y,
      emergeDir: dir >= 0 ? 1 : -1,
      scale: scale || 1.0,
      holdBeforeEmerge: !!holdBeforeEmerge,
      emergeTriggered: !holdBeforeEmerge,
      emergeStartT: 0,
      t: 0,
      life: holdBeforeEmerge ? 3.2 : 0.95,
      maxLife: holdBeforeEmerge ? 3.2 : 0.95,
      alpha: 1
    };
    this.serpentFx.push(obj);
    return obj;
  }

  createThanTrungCrowFlock(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'thantrung_crow_flock',
      x, y, dir: dir >= 0 ? 1 : -1,
      scale: scale || 1.0,
      seed: Math.random() * 10,
      t: 0,
      life: 0.48, maxLife: 0.48, alpha: 1
    });
  }

  createThanTrungCursedMoon(x, y, radius = 110, isUlt = false) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const dur = isUlt ? 1.45 : 0.64;
    this.serpentFx.push({
      kind: 'thantrung_moon',
      x, y, radius: radius || 110,
      isUlt: !!isUlt,
      t: 0,
      life: dur, maxLife: dur, alpha: 1
    });
  }

  createOniDemonUppercutHand(x, y, dir = 1, scale = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_uppercut_hand',
      x, y, dir: dir || 1, scale: scale || 1,
      t: 0, life: 0.56, maxLife: 0.56, alpha: 1
    });
    if (typeof this.createGroundCrack === 'function') {
      this.createGroundCrack(x, y, '#dc2626');
    }
    this.createHitSparks(x, y - 35, 12, true);
  }

  createOniDemonPushHand(x, y, dir = 1, scale = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_push_hand',
      x, y, dir: dir || 1, scale: scale || 1,
      t: 0, life: 0.52, maxLife: 0.52, alpha: 1
    });
    this.createShockRing(x, y, '#ef4444');
  }

  createOniDemonAerialSlash(x, y, dir = 1, scale = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_aerial_slash',
      x, y, dir: dir || 1, scale: scale || 1,
      t: 0, life: 0.48, maxLife: 0.48, alpha: 1
    });
    this.createOniKatanaSmear(x + (dir || 1) * 18, y, dir || 1, 0.36, 108, false);
    this.createHitSparks(x + (dir || 1) * 32, y, 10, true);
  }

  createOniKatanaSmear(x, y, dir = 1, angle = 0, radius = 96, flip = false) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_katana_smear',
      x, y, dir: dir || 1, angle: angle || 0,
      radius: radius || 96, flip: !!flip,
      t: 0, life: 0.34, maxLife: 0.34, alpha: 1
    });
  }

  createOniJudgmentBarrage(x, y, count = 16) {
    const total = Math.max(10, Math.min(24, count || 16));
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const ox = (Math.random() - 0.5) * 76;
      const oy = (Math.random() - 0.5) * 92;
      const len = 145 + Math.random() * 145;
      const isWhiteMain = (i % 3 !== 0);
      const delay = (i % 4) * 0.035;
      const spawnOne = () => {
        if (typeof this.createDimensionalSlash === 'function') {
          this.createDimensionalSlash(
            x + ox,
            y + oy,
            ang,
            len,
            isWhiteMain ? '#ef4444' : '#dc2626',
            { coreColor: '#ffffff', width: isWhiteMain ? 5.8 : 4.2 }
          );
        }
      };
      if (delay <= 0.001 || typeof this.scheduleEffect !== 'function') {
        spawnOne();
      } else {
        this.scheduleEffect(delay, spawnOne);
      }
    }
    this.createOniKatanaSmear(x, y, 1, -0.32, 118, false);
    this.createOniKatanaSmear(x, y, -1, 0.38, 112, true);
    this.createHitSparks(x, y, 18, true);
    this.createShockRing(x, y + 60, '#ef4444');
  }

  createOniPinnedSlash(target, dir = 1, angle = -0.45, step = 1) {
    if (!Array.isArray(this.serpentFx) || !target) return;
    this.serpentFx.push({
      kind: 'oni_pinned_slash',
      target,
      x: target.x || 0,
      y: (target.y || 580) - 62,
      dir: dir || 1,
      angle: angle || -0.45,
      step: step || 1,
      detonated: false,
      detonateAt: 0,
      t: 0,
      life: 2.2,
      maxLife: 2.2,
      alpha: 1
    });
  }

  detonateOniPinnedSlashes() {
    if (!Array.isArray(this.serpentFx)) return 0;
    let count = 0;
    const seenTargets = new Set();
    for (const sf of this.serpentFx) {
      if (sf && sf.kind === 'oni_pinned_slash' && !sf.detonated) {
        sf.detonated = true;
        sf.detonateAt = sf.t || 0;
        sf.life = 0.42;
        sf.maxLife = 0.42;
        count++;
        if (typeof this.createDimensionalSlash === 'function') {
          this.createDimensionalSlash(sf.x, sf.y, sf.angle, 235, '#ef4444', { coreColor: '#fef08a', width: 7.5 });
          this.createDimensionalSlash(sf.x, sf.y, -sf.angle, 210, '#dc2626', { coreColor: '#ffffff', width: 6.2 });
        }
        if (sf.target && !seenTargets.has(sf.target)) {
          seenTargets.add(sf.target);
          this.createHitSparks(sf.x, sf.y, 14, true);
          this.createShockRing(sf.x, (sf.target.y || 580), '#facc15');
        }
      }
    }
    return count;
  }

  createOniSuspendedSlash(x, y, dir = 1, ruptureAt = 1.90, target = null) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_slash_scar',
      x: x || 0,
      y: (y || 580) - 66,
      baseY: y || 580,
      dir: dir || 1,
      target,
      ruptureAt,
      ruptured: false,
      t: 0,
      life: ruptureAt + 0.95,
      maxLife: ruptureAt + 0.95,
      alpha: 1
    });
  }

  createOniVictoryDemons(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const swordX = x + (dir || 1) * 24;
    const swordY = y || 580;
    const demons = [
      { ox: -92, oy: -6, scale: 0.96, facing: 1, delay: 0.0, holdAt: 0.24, vanishAt: 0.46 },
      { ox: 96, oy: -4, scale: 0.92, facing: -1, delay: 0.04, holdAt: 0.26, vanishAt: 0.48 },
      { ox: -42, oy: -18, scale: 1.12, facing: 1, delay: 0.08, holdAt: 0.28, vanishAt: 0.52 },
      { ox: 48, oy: -16, scale: 1.06, facing: -1, delay: 0.11, holdAt: 0.30, vanishAt: 0.54 }
    ];
    const wisps = [];
    for (let i = 0; i < 42; i++) {
      const host = demons[i % demons.length];
      wisps.push({
        baseX: swordX + host.ox + (Math.random() - 0.5) * 44,
        baseY: swordY + host.oy - 20 - Math.random() * 88,
        vx: (Math.random() - 0.5) * 64,
        vy: -44 - Math.random() * 94,
        r: 2.2 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        crimson: i % 3 !== 0
      });
    }
    this.serpentFx.push({
      kind: 'oni_victory_demons',
      x: swordX,
      y: swordY,
      originX: x,
      dir: dir || 1,
      demons,
      wisps,
      t: 0,
      life: 2.05,
      maxLife: 2.05,
      alpha: 1
    });
    if (typeof this.createGroundCrack === 'function') {
      this.createGroundCrack(swordX, swordY, 96, '#dc2626');
    }
    this.createShockRing(swordX, swordY, '#dc2626');
    this.createHitSparks(swordX, swordY - 12, 18, true);
  }

  createOniShadowStep(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_shadow_step',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      t: 0,
      life: 0.64,
      maxLife: 0.64,
      alpha: 1
    });
    this.createShockRing(x || 0, y || 580, '#dc2626');
    this.createHitSparks(x || 0, (y || 580) - 52, 14, true, ['#ef4444', '#facc15']);
  }

  createOniDemonCrossClaw(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_cross_claw',
      x: x || 0,
      y: y || 580,
      dir: d,
      scale: scale || 1.0,
      t: 0,
      life: 0.54,
      maxLife: 0.54,
      alpha: 1
    });
    this.createOniKatanaSmear(x, (y || 580) - 66, d, -0.45, 118, false);
    this.createOniKatanaSmear(x, (y || 580) - 66, d, 0.45, 118, true);
    this.createHitSparks(x, (y || 580) - 66, 16, true, ['#ef4444', '#fef08a']);
    this.createShockRing(x, y || 580, '#dc2626');
  }

  createOniHellWheel(x, y, dir = 1, radius = 98) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_hell_wheel',
      x: x || 0,
      y: y || 580,
      dir: d,
      radius: radius || 98,
      t: 0,
      life: 0.60,
      maxLife: 0.60,
      alpha: 1
    });
    this.createOniKatanaSmear(x + d * 28, (y || 580) - 64, d, -0.18, 122, false);
    this.createOniKatanaSmear(x + d * 28, (y || 580) - 64, -d, 0.24, 112, true);
    this.createHitSparks(x + d * 20, (y || 580) - 62, 16, true, ['#dc2626', '#facc15']);
  }

  _pushOniParticle(cfg) {
    if (!Array.isArray(this.particles)) return;
    const cap = this.maxParticles || 480;
    if (this.particles.length >= cap) return;
    this.particles.push(cfg);
  }

  createOniRunEmber(x, y, dir = 1) {
    if (!Array.isArray(this.particles)) return;
    const d = dir || 1;
    const count = (window.fxSettings && window.fxSettings.reduceFlash) ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const isSmoke = (i === 0);
      const col = isSmoke ? '#18181b' : (i === 1 ? '#b91c1c' : (i === 2 ? '#f97316' : '#fef08a'));
      this._pushOniParticle({
        x: (x || 0) - d * (8 + Math.random() * 20) + (Math.random() - 0.5) * 14,
        y: (y || 580) - 10 - Math.random() * 62,
        vx: -d * (1.2 + Math.random() * 2.4),
        vy: isSmoke ? (-0.9 - Math.random() * 1.4) : (-1.6 - Math.random() * 2.4),
        size: isSmoke ? (5.5 + Math.random() * 4.5) : (2.4 + Math.random() * 2.8),
        color: col,
        alpha: isSmoke ? 0.55 : 0.92,
        life: (isSmoke ? 0.42 : 0.34) + Math.random() * 0.16,
        maxLife: 0.56,
        gravity: -0.04
      });
    }
  }

  createOniImpactEmber(x, y, dir = 1, heavy = false) {
    if (!Array.isArray(this.particles)) return;
    const d = dir || 1;
    const reduce = !!(window.fxSettings && window.fxSettings.reduceFlash);
    const count = reduce ? (heavy ? 5 : 3) : (heavy ? 11 : 6);
    for (let i = 0; i < count; i++) {
      const sp = 2.4 + Math.random() * (heavy ? 5.6 : 3.8);
      const ang = (Math.random() - 0.5) * 2.2 + (d > 0 ? 0 : Math.PI);
      const pal = i % 4 === 0 ? '#18181b' : (i % 3 === 0 ? '#fef08a' : (i % 2 === 0 ? '#f97316' : '#dc2626'));
      this._pushOniParticle({
        x: (x || 0) + (Math.random() - 0.5) * 14,
        y: (y || 518) + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 1.8,
        size: i % 4 === 0 ? (4.5 + Math.random() * 3.5) : (2.2 + Math.random() * 2.8),
        color: pal,
        alpha: i % 4 === 0 ? 0.62 : 0.96,
        life: (heavy ? 0.40 : 0.28) + Math.random() * 0.14,
        maxLife: 0.54,
        gravity: i % 4 === 0 ? -0.03 : 0.16
      });
    }
    if (heavy) {
      this.createShockRing(x || 0, (y || 518) + 56, '#ea580c');
    }
  }

  createOniInfernalSlash(x, y, dir = 1, angle = 0, radius = 104, flip = false, tier = 'light') {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    const isHeavy = tier === 'heavy';
    this.serpentFx.push({
      kind: 'oni_infernal_slash',
      x: x || 0,
      y: y || 514,
      dir: d,
      angle: angle || 0,
      radius: radius || 104,
      flip: !!flip,
      heavy: isHeavy,
      t: 0,
      life: isHeavy ? 0.38 : 0.29,
      maxLife: isHeavy ? 0.38 : 0.29,
      alpha: 1
    });
    this.createOniImpactEmber(x + d * 18, y, d, false);
  }

  createOniAbyssalCleave(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_abyssal_cleave',
      x: x || 0,
      y: y || 580,
      dir: d,
      scale: scale || 1.0,
      t: 0,
      life: 0.46,
      maxLife: 0.46,
      alpha: 1
    });
    this.createOniImpactEmber(x + d * 24, (y || 580) - 52, d, true);
  }

  createOniInfernalThrust(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_infernal_thrust',
      x: x || 0,
      y: y || 516,
      dir: d,
      scale: scale || 1.0,
      t: 0,
      life: 0.38,
      maxLife: 0.38,
      alpha: 1
    });
    this.createOniImpactEmber(x + d * 26, y, d, false);
  }

  createOniHellfireSweep(x, y, dir = 1, radius = 116) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_hellfire_sweep',
      x: x || 0,
      y: y || 580,
      dir: d,
      radius: radius || 116,
      t: 0,
      life: 0.46,
      maxLife: 0.46,
      alpha: 1
    });
    this.createOniImpactEmber(x + d * 22, (y || 580) - 56, d, true);
  }

  createOniGuardBreakerBurst(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_guard_breaker',
      x: x || 0,
      y: y || 518,
      dir: d,
      scale: scale || 1.0,
      t: 0,
      life: 0.42,
      maxLife: 0.42,
      alpha: 1
    });
    this.createOniImpactEmber(x + d * 12, y, d, true);
  }

  createOniSkyRend(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    const d = dir || 1;
    this.serpentFx.push({
      kind: 'oni_sky_rend',
      x: x || 0,
      y: y || 580,
      dir: d,
      scale: scale || 1.0,
      t: 0,
      life: 0.50,
      maxLife: 0.50,
      alpha: 1
    });
    if (typeof this.createGroundCrack === 'function') {
      this.createGroundCrack((x || 0) + d * 36, y || 580, 74, '#ea580c');
    }
    this.createOniImpactEmber((x || 0) + d * 32, (y || 580) - 44, d, true);
  }

  createOniHellGateSummon(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'oni_hell_gate_summon',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      t: 0,
      life: 0.76,
      maxLife: 0.76,
      alpha: 1
    });
    this.createShockRing(x || 0, y || 580, '#dc2626');
    this.createOniImpactEmber(x || 0, (y || 580) - 36, dir || 1, true);
  }

  createCyberHitSparks(x, y, dir = 1, heavy = false) {
    if (!Array.isArray(this.particles)) return;
    const d = dir || 1;
    const reduce = !!(window.fxSettings && window.fxSettings.reduceFlash);
    const count = reduce ? (heavy ? 5 : 3) : (heavy ? 12 : 7);
    for (let i = 0; i < count; i++) {
      const sp = 2.6 + Math.random() * (heavy ? 5.8 : 4.0);
      const ang = (Math.random() - 0.5) * 2.3 + (d > 0 ? 0 : Math.PI);
      const col = i % 3 === 0 ? '#facc15' : (i % 2 === 0 ? '#d946ef' : '#00f5ff');
      this._pushOniParticle({
        x: (x || 0) + (Math.random() - 0.5) * 14,
        y: (y || 518) + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 1.5,
        size: 2.2 + Math.random() * 2.8,
        color: col,
        alpha: 0.96,
        life: (heavy ? 0.36 : 0.25) + Math.random() * 0.14,
        maxLife: 0.50,
        gravity: 0.08,
        isStreak: i % 2 === 0
      });
    }
    if (heavy) this.createShockRing(x || 0, (y || 518) + 56, '#00f5ff');
  }

  createCyberLaserWhip(x, y, dir = 1, angle = 0, len = 148, color = '#00f5ff', accent = '#d946ef') {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_laser_whip',
      x: x || 0,
      y: y || 518,
      dir: dir || 1,
      angle: angle || 0,
      len: len || 148,
      color: color || '#00f5ff',
      accent: accent || '#d946ef',
      t: 0,
      life: 0.34,
      maxLife: 0.34,
      alpha: 1
    });
    this.createCyberHitSparks((x || 0) + (dir || 1) * ((len || 148) * 0.58), y || 518, dir || 1, false);
  }

  createCyberPlasmaArc(x, y, dir = 1, angle = 0, radius = 115, flip = false) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_plasma_arc',
      x: x || 0,
      y: y || 518,
      dir: dir || 1,
      angle: angle || 0,
      radius: radius || 115,
      flip: !!flip,
      t: 0,
      life: 0.36,
      maxLife: 0.36,
      alpha: 1
    });
    this.createCyberHitSparks((x || 0) + (dir || 1) * 42, y || 518, dir || 1, true);
  }

  createCyberEmpKick(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_emp_kick',
      x: x || 0,
      y: y || 518,
      dir: dir || 1,
      scale: scale || 1.0,
      t: 0,
      life: 0.38,
      maxLife: 0.38,
      alpha: 1
    });
    this.createCyberHitSparks((x || 0) + (dir || 1) * 34, y || 518, dir || 1, false);
  }

  createCyberHoloRing(x, y, radius = 128, duration = 0.52) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_holo_ring',
      x: x || 0,
      y: y || 580,
      radius: radius || 128,
      t: 0,
      life: duration || 0.52,
      maxLife: duration || 0.52,
      alpha: 1
    });
    this.createShockRing(x || 0, y || 580, '#00f5ff');
  }

  createCyberDataPillar(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_data_pillar',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      scale: scale || 1.0,
      t: 0,
      life: 0.54,
      maxLife: 0.54,
      alpha: 1
    });
    this.createShockRing(x || 0, y || 580, '#facc15');
    this.createCyberHitSparks(x || 0, (y || 580) - 65, dir || 1, true);
  }

  createCyberGlitchBurst(x, y, dir = 1, scale = 1.0) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_glitch_burst',
      x: x || 0,
      y: y || 520,
      dir: dir || 1,
      scale: scale || 1.0,
      t: 0,
      life: 0.44,
      maxLife: 0.44,
      alpha: 1
    });
    this.createCyberHitSparks(x || 0, y || 520, dir || 1, true);
  }

  createCyberGlitchStep(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_glitch_step',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      t: 0,
      life: 0.52,
      maxLife: 0.52,
      alpha: 1
    });
    this.createShockRing(x || 0, y || 580, '#d946ef');
  }

  createCyberBaguaMatrix(x, y, radius = 235, duration = 1.45) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_bagua_matrix',
      x: x || 0,
      y: y || 580,
      radius: radius || 235,
      t: 0,
      life: duration || 1.45,
      maxLife: duration || 1.45,
      alpha: 1
    });
  }

  createCyberMechaLeviathan(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_mecha_leviathan',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      t: 0,
      life: 1.05,
      maxLife: 1.05,
      alpha: 1
    });
    this.createCyberHoloRing(x || 0, y || 580, 195, 0.85);
    this.createCyberHitSparks(x || 0, (y || 580) - 85, dir || 1, true);
  }

  createCyberVictoryKoi(x, y, dir = 1) {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'cyber_victory_koi',
      x: x || 0,
      y: y || 580,
      dir: dir || 1,
      t: 0,
      life: 2.8,
      maxLife: 2.8,
      alpha: 1
    });
    this.createCyberHoloRing(x || 0, y || 580, 155, 1.8);
  }

  createVictoryCelebrationAura(x, y, color = '#facc15') {
    if (!Array.isArray(this.serpentFx)) this.serpentFx = [];
    this.serpentFx.push({
      kind: 'victory_aura',
      x,
      y: y || 580,
      color,
      t: 0,
      life: 1.35,
      maxLife: 1.35,
      alpha: 1
    });
    this.createShockRing(x, y || 580, color);
    this.createEnergySparks(x, (y || 580) - 64, 16);
  }

  createDimensionalSlash(x, y, angle = -0.3, length = 220, color = '#38bdf8', opts = null) {
    const darkCore = !!(opts && opts.darkCore);
    const width = (opts && opts.width) || (darkCore ? 7.2 : 5);
    this.dimensionalSlashes.push({
      x: x,
      y: y,
      angle: angle,
      length: length,
      color: color,
      darkCore,
      coreColor: (opts && opts.coreColor) || (darkCore ? '#e9d5ff' : '#ffffff'),
      alpha: 1.0,
      life: darkCore ? 0.42 : 0.35,
      maxLife: darkCore ? 0.42 : 0.35,
      width
    });

    // Tia năng lượng văng theo vết cắt
    for (let i = 0; i < 18; i++) {
      const pAngle = angle + (Math.random() - 0.5) * 1.2 + (Math.random() > 0.5 ? Math.PI : 0);
      const spd = 3 + Math.random() * 8;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(pAngle) * spd,
        vy: Math.sin(pAngle) * spd,
        size: 2.5 + Math.random() * 3.5,
        color: darkCore
          ? (i % 3 === 0 ? '#09090b' : (i % 2 === 0 ? '#9333ea' : '#c084fc'))
          : (Math.random() > 0.4 ? color : '#ffffff'),
        alpha: 1.0,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        gravity: 0.1,
        isStreak: true
      });
    }
  }

  // Hố nứt dung nham địa chấn (Magma Crater - Hoàng Anh)
  createMagmaCrater(x, y, radius = 170) {
    this.createGroundCrack(x, y, radius, '#f97316');
    this.createGroundCrack(x, y, radius * 0.7, '#facc15');
    this.magmaCraters.push({
      x: x,
      y: y,
      radius: radius,
      alpha: 1.0,
      life: 1.4,
      maxLife: 1.4
    });

    // Bắn tàn lửa dung nham & mảnh đá núi lửa
    for (let i = 0; i < 28; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 4 + Math.random() * 11;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 3 + Math.random() * 5,
        color: Math.random() > 0.5 ? '#ea580c' : (Math.random() > 0.3 ? '#facc15' : '#78350f'),
        alpha: 1.0,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
        gravity: 0.38,
        isDebris: true
      });
    }
  }

  // Nón sóng xung kích siêu thanh (Sonic Boom Cone - Đình An charge)
  createSonicBoomCone(x, y, facing = 1, color = '#f59e0b') {
    this.sonicCones.push({
      x: x,
      y: y,
      facing: facing,
      color: color,
      alpha: 0.95,
      size: 30,
      maxSize: 130,
      life: 0.22,
      maxLife: 0.22
    });
  }

  // Cột sét trời giáng (Thunder Strike - Đình An slam)
  createThunderStrike(x, y, color = '#facc15') {
    this.thunderStrikes.push({
      x: x,
      y: y,
      color: color,
      alpha: 1.0,
      life: 0.28,
      maxLife: 0.28,
      width: 18
    });
    this.createShockRing(x, y, color);
    this.createGroundCrack(x, y, 150, color);
    this.triggerScreenShake(18, 0.4);
    this.triggerFlash(color, 0.6);

    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 10;
      this.particles.push({
        x: x,
        y: y - 20,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 2,
        size: 3 + Math.random() * 4,
        color: Math.random() > 0.35 ? color : '#ffffff',
        alpha: 1.0,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        gravity: 0.15,
        isStreak: true
      });
    }
  }

  // Thêm vệt tàn ảnh (Ghost Trail / Motion Blur)
  addGhostTrail(entity, color = 'rgba(0, 160, 255, 0.5)') {
    if (!entity._pose || this.ghostTrails.length > 8) return;
    this.ghostTrails.push({
      type: entity.type,
      styleType: entity.styleType,
      charId: entity.charId,
      characterId: entity.characterId,
      equippedSkin: entity.equippedSkin,
      vovinamSkin: entity.vovinamSkin,
      x: entity.x,
      y: entity.y,
      z: entity.z || 0,
      facing: entity.facing,
      state: entity.state,
      frozenPose: Object.assign({}, entity._pose),
      ghostColor: color,
      color: color,
      alpha: 0.55,
      life: 0.24,
      maxLife: 0.24
    });
  }

  // Vòng sóng mặt đất nhẹ (không flash, không slow-mo) dùng cho đòn diện rộng của boss
  createShockRing(x, y, color = '#ffd700') {
    for (let i = 0; i < 2; i++) {
      this.shockwaves.push({
        x: x,
        y: y - 6,
        radius: 14 + i * 14,
        maxRadius: 160 + i * 40,
        color: color,
        alpha: 0.9,
        lineWidth: 4.5 - i
      });
    }
  }

  // Chữ nổi hiển thị sát thương hoặc kỹ thuật (Floating text với pop-in scale)
  addFloatingText(text, x, y, type = 'normal') {
    let color = '#ffffff';
    let size = 18;
    let prefix = '';

    if (type === 'crit') {
      color = '#ffd700';
      size = 25;
      prefix = 'CRIT! ';
    } else if (type === 'dodge') {
      color = '#00f0ff';
      size = 20;
    } else if (type === 'block') {
      color = '#94a3b8';
      size = 17;
    } else if (type === 'counter') {
      color = '#ff2244';
      size = 25;
    } else if (type === 'taunt') {
      color = '#fbbf24';
      size = 18;
    } else if (type === 'weak') {
      color = '#facc15';
      size = 23;
    } else if (type === 'stale') {
      color = '#9ca3af';
      size = 16;
    } else if (type === 'warn') {
      color = '#fbbf24';
      size = 20;
    } else if (type === 'heal') {
      color = '#4ade80';
      size = 21;
    } else if (type === 'bleed') {
      color = '#ef4444';
      size = 21;
    } else if (type === 'stun') {
      color = '#f59e0b';
      size = 23;
    }

    const fx = window.fxSettings;
    if (fx && fx.hideDamageNumbers && (type === 'damage' || type === 'crit')) {
      return;
    }
    const maxLife = type === 'taunt' ? 2.4 : 0.85;
    this.floatingTexts.push({
      text: prefix + text,
      x: x,
      y: y - 20,
      vy: type === 'taunt' ? -0.5 : -2.0,
      color: color,
      size: size,
      alpha: 1.0,
      life: maxLife,
      maxLife: maxLife
    });
  }

  // Cập nhật Logic Theo Delta Time
  update(rawDt) {
    // Xử lý Slow Motion
    let dt = rawDt;
    if (this.slowMoDuration > 0) {
      dt = rawDt * this.timeScale;
      this.slowMoDuration -= rawDt;
      if (this.slowMoDuration <= 0) {
        this.timeScale = 1.0;
      }
    }

    // Hệ số chuẩn hóa 60FPS giúp hạt/mưa/chữ nổi mượt như nhau trên màn hình 60Hz, 120Hz, 144Hz, 240Hz
    const dtScale = Math.min(3.0, dt * 60);

    // Cập nhật Rung Màn Hình (Screen Shake có định hướng)
    if (this.shakeDuration > 0) {
      this.shakeDuration -= rawDt;
      const randX = (Math.random() - 0.5) * 2;
      const randY = (Math.random() - 0.5) * 2;
      const dirBiasX = this.shakeDirX ? Math.sin(this.shakeDuration * 90) * this.shakeDirX * 0.45 : 0;
      const dirBiasY = this.shakeDirY ? Math.sin(this.shakeDuration * 90) * this.shakeDirY * 0.45 : 0;
      this.shakeOffsetX = (randX * 0.75 + dirBiasX) * this.shakeIntensity;
      this.shakeOffsetY = (randY * 0.75 + dirBiasY) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 18);
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeDirX = 0;
      this.shakeDirY = 0;
    }

    // Flash màn hình
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 4);
    }
    if ((this._crimsonScreenAlpha || 0) > 0) {
      if ((this._crimsonScreenHold || 0) > 0) {
        this._crimsonScreenHold = Math.max(0, this._crimsonScreenHold - rawDt);
      } else {
        this._crimsonScreenAlpha = Math.max(0, this._crimsonScreenAlpha - rawDt * 1.45);
      }
      if ((this._crimsonScreenSlice || 0) > 0) {
        this._crimsonScreenSlice = Math.max(0, this._crimsonScreenSlice - rawDt * 1.8);
      }
    }
    if ((this._phantomCityTimer || 0) > 0) {
      this._phantomCityTimer = Math.max(0, this._phantomCityTimer - rawDt);
    }
    if ((this._namCheoV2RiverTimer || 0) > 0) {
      this._namCheoV2RiverTimer = Math.max(0, this._namCheoV2RiverTimer - rawDt);
    }
    if ((this._noelSantaBackdropTimer || 0) > 0) {
      this._noelSantaBackdropTimer = Math.max(0, this._noelSantaBackdropTimer - rawDt);
    }
    if ((this._oniDomainTimer || 0) > 0) {
      this._oniDomainTimer = Math.max(0, this._oniDomainTimer - rawDt);
      const dp = this._oniDomainParticles;
      if (Array.isArray(dp) && dp.length > 0) {
        for (let i = 0; i < dp.length; i++) {
          const p = dp[i];
          p.nx += (p.vx + Math.sin(this._oniDomainTimer * 2.5 + p.phase) * 0.012) * rawDt;
          p.ny += p.vy * rawDt;
          if (p.ny < -0.08) {
            p.ny = 1.04;
            p.nx = Math.random();
          }
          if (p.nx < -0.05) p.nx = 1.04;
          else if (p.nx > 1.05) p.nx = -0.04;
        }
      }
      if (this._oniDomainTimer <= 0) {
        this.stopOniInfernalDomain();
      }
    }
    if ((this._cyberDomainTimer || 0) > 0) {
      this._cyberDomainTimer = Math.max(0, this._cyberDomainTimer - rawDt);
      const cp = this._cyberDomainParticles;
      if (Array.isArray(cp) && cp.length > 0) {
        for (let i = 0; i < cp.length; i++) {
          const p = cp[i];
          p.nx += p.vx * rawDt;
          p.ny += p.vy * rawDt;
          if (p.ny > 1.06) { p.ny = -0.06; p.nx = Math.random(); }
          else if (p.ny < -0.08) { p.ny = 1.04; p.nx = Math.random(); }
          if (p.nx < -0.04) p.nx = 1.03;
          else if (p.nx > 1.04) p.nx = -0.03;
        }
      }
      if (this._cyberDomainTimer <= 0) {
        this.stopCyberpunkDomain();
      }
    }

    // Bộ đếm kích hoạt VFX theo delta time (thay thế hoàn toàn setTimeout)
    for (let i = this.scheduledEffects.length - 1; i >= 0; i--) {
      const se = this.scheduledEffects[i];
      se.timer -= dt;
      if (se.timer <= 0) {
        this.scheduledEffects.splice(i, 1);
        try { se.fn(); } catch (err) { /* ignore */ }
      }
    }

    // Cập nhật Vật thể VFX kỹ năng chuyên biệt (Mandala, Cột sáng, Mảnh băng/đá, Đạn, Lốc gió)
    for (let i = this.skillProps.length - 1; i >= 0; i--) {
      const sp = this.skillProps[i];
      if (sp.kind === 'taoist_fiend' && sp.fiend) {
        const fiendLife = sp.fiend.life || 0;
        if (fiendLife <= 0) {
          this.skillProps.splice(i, 1);
          continue;
        }
        // Tự động thu hồi nếu linh vật bị mồ côi khi đổi tướng / reset Võ Đường (trừ lúc đang PAUSED/MENU hoặc mạng lag)
        const isPausedOrMenu = !!(typeof window !== 'undefined' && window.game && (
          window.game.state === 'PAUSED' || window.game.state === 'MENU' ||
          window.game.state === 'STAGE_CLEAR' || window.game.state === 'GAME_OVER'
        ));
        if (isPausedOrMenu) {
          sp._staleWatch = 0;
        } else if (sp._lastSyncedLife === fiendLife) {
          sp._staleWatch = (sp._staleWatch || 0) + dt;
          const staleLimit = sp.fiend._fromRemotePlayer ? 2.0 : 0.6;
          if (sp._staleWatch > staleLimit) {
            sp.fiend.life = 0;
            this.skillProps.splice(i, 1);
            continue;
          }
        } else {
          sp._staleWatch = 0;
          sp._lastSyncedLife = fiendLife;
        }
        sp.x = sp.fiend.x;
        sp.y = sp.fiend.y;
        sp.life = fiendLife;
        sp.alpha = sp.life > 0.35 ? 1.0 : Math.max(0, sp.life / 0.35);
        continue;
      } else {
        sp.life -= dt;
      }
      if (sp.life <= 0) {
        this.skillProps.splice(i, 1);
        continue;
      }
      const prog = 1 - sp.life / sp.maxLife;
      sp.alpha = prog < 0.15 ? (prog / 0.15) : (sp.life / (sp.maxLife * 0.85));
      sp.rot += (sp.spin || 0) * dt;
      if (sp.vx !== undefined) {
        sp.x += sp.vx * dtScale;
        sp.y += (sp.vy || 0) * dtScale;
        if (sp.kind === 'shell' || sp.kind === 'rock' || sp.kind === 'ice_shard') {
          sp.vy += 0.22 * dtScale;
        } else if (sp.kind === 'note') {
          sp.vy += 0.04 * dtScale;
          sp.vx *= Math.pow(0.96, dtScale);
        }
      } else if (sp.maxRadius) {
        sp.radius += (sp.maxRadius - sp.radius) * Math.min(1, 10 * dt);
      }
    }

    // Cập nhật Hạt (Particles - chuẩn hóa theo dtScale & giới hạn bộ nhớ)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtScale;
      p.y += p.vy * dtScale;
      p.vy += p.gravity * dtScale;
      p.alpha = p.life / p.maxLife;
    }

    // Cập nhật Ngôi sao va chạm (Impact Stars)
    for (let i = this.impactStars.length - 1; i >= 0; i--) {
      const st = this.impactStars[i];
      st.life -= dt;
      if (st.life <= 0) {
        this.impactStars.splice(i, 1);
        continue;
      }
      st.alpha = st.life / st.maxLife;
      st.rotation += 8 * dt;
    }

    // Cập nhật Vết nứt mặt đất (Ground Cracks)
    for (let i = this.groundCracks.length - 1; i >= 0; i--) {
      const gc = this.groundCracks[i];
      gc.life -= dt;
      if (gc.life <= 0) {
        this.groundCracks.splice(i, 1);
        continue;
      }
      gc.alpha = Math.min(1.0, gc.life / 0.45);
    }

    // Cập nhật Sóng Chấn Động (Shockwaves)
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * 15 * dt;
      s.alpha -= 2.2 * dt;
      if (s.alpha <= 0 || s.radius >= s.maxRadius * 0.98) {
        this.shockwaves.splice(i, 1);
      }
    }

    // Cập nhật Tàn Ảnh (Ghost Trails)
    for (let i = this.ghostTrails.length - 1; i >= 0; i--) {
      const g = this.ghostTrails[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.ghostTrails.splice(i, 1);
        continue;
      }
      g.alpha = (g.life / g.maxLife) * 0.55;
    }

    // Cập nhật Chữ Nổi (Floating Texts - chuẩn hóa theo dtScale)
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dtScale;
      ft.vy *= Math.pow(0.94, dtScale);
      ft.alpha = Math.min(1.0, ft.life / 0.25);
    }

    // Cập nhật Mưa (Rain) & Vòng gợn nước (Ripples - vá lỗi rò rỉ bộ nhớ)
    if (this.isRaining || this.isStorming) {
      for (let i = 0; i < this.rainDrops.length; i++) {
        const r = this.rainDrops[i];
        r.y += r.speed * dtScale;
        r.x -= 2.5 * dtScale;

        if (r.y > 680) {
          if (Math.random() < 0.1 && this.ripples.length < 60) {
            this.ripples.push({
              x: r.x,
              y: 670 + Math.random() * 20,
              radius: 1,
              maxRadius: 6 + Math.random() * 6,
              alpha: 0.35
            });
          }
          r.y = -20;
          r.x = Math.random() * 1600 - 150;
        }
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rip = this.ripples[i];
      rip.radius += (rip.maxRadius - rip.radius) * 6 * dt;
      rip.alpha -= 0.85 * dt;
      if (rip.alpha <= 0 || rip.radius >= rip.maxRadius * 0.96) {
        this.ripples.splice(i, 1);
      }
    }

    // Cập nhật Trình diễn Điện ảnh Tuyệt kỹ (Cinematic Ultimate)
    if (this.cinematic && this.cinematic.active) {
      this.cinematic.timer -= rawDt;
      if (this.cinematic.timer <= 0) {
        this.cinematic.active = false;
      }
    }

    // Cập nhật Khoảnh Khắc Tuyệt Kỹ Thủy Mặc / Hắc Ám (Finisher Cut-In)
    if (this.finisherCutIn && this.finisherCutIn.active) {
      this.finisherCutIn.timer -= rawDt;
      if (this.finisherCutIn.timer <= 0) {
        this.finisherCutIn.active = false;
      }
    }

    // Cập nhật Tia sét (Lightning Arcs)
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const la = this.lightningArcs[i];
      la.life -= dt;
      if (la.life <= 0) {
        this.lightningArcs.splice(i, 1);
        continue;
      }
      la.alpha = la.life / la.maxLife;
    }

    // Cập nhật Vết chém không gian (Dimensional Slashes)
    for (let i = this.dimensionalSlashes.length - 1; i >= 0; i--) {
      const ds = this.dimensionalSlashes[i];
      ds.life -= dt;
      if (ds.life <= 0) {
        this.dimensionalSlashes.splice(i, 1);
        continue;
      }
      ds.alpha = ds.life / ds.maxLife;
    }

    // Cập nhật Hiệu ứng Thủy Quái Thuồng Luồng (Thủy Long Trảm, Cột Sóng Thần, Sóng Rẽ Nước)
    if (Array.isArray(this.serpentFx)) {
      for (let i = this.serpentFx.length - 1; i >= 0; i--) {
        const sf = this.serpentFx[i];
        sf.life -= dt;
        sf.t = (sf.t || 0) + dt;
        if (sf.kind === 'ngutinh_sky_drop') {
          if (sf.holdBeforeEmerge && !sf.emergeTriggered && sf.t < 2.6) {
            sf.life = Math.max(sf.life, 1.1);
            sf.alpha = 1;
          } else if (sf.emergeTriggered) {
            const eElapsed = Math.max(0, sf.t - (sf.emergeStartT || 0));
            sf.alpha = eElapsed < 0.65 ? 1 : Math.max(0, 1 - (eElapsed - 0.65) / 0.30);
          } else {
            sf.alpha = Math.max(0, Math.min(1, sf.life / 0.35));
          }
          if (sf.life <= 0) {
            this.serpentFx.splice(i, 1);
          }
          continue;
        }
        if (sf.kind === 'oni_pinned_slash') {
          if (sf.target && !sf.target.isDead) {
            sf.x = sf.target.x;
            sf.y = (sf.target.y || 580) - 62 + (sf.step - 2) * 10;
          }
          if (!sf.detonated && sf.t < 1.9) {
            sf.life = Math.max(sf.life, 0.9);
            sf.alpha = 1;
          } else {
            sf.alpha = Math.max(0, Math.min(1, sf.life / (sf.maxLife || 0.42)));
          }
          if (sf.life <= 0) {
            this.serpentFx.splice(i, 1);
          }
          continue;
        }
        if (sf.kind === 'oni_slash_scar') {
          if (sf.target && Number.isFinite(sf.target.x)) {
            sf.x = sf.target.x;
            sf.y = (sf.target.y || sf.baseY || 580) - 66;
          }
          if (!sf.ruptured && sf.t >= (sf.ruptureAt || 1.90)) {
            sf.ruptured = true;
            this.createHitSparks(sf.x, sf.y, 26, true, ['#ef4444', '#ffffff']);
            this.createShockRing(sf.x, sf.y + 42, '#dc2626');
          }
          sf.alpha = sf.ruptured ? Math.max(0, Math.min(1, sf.life / 0.85)) : 1;
          if (sf.life <= 0) {
            this.serpentFx.splice(i, 1);
          }
          continue;
        }
        if (sf.life <= 0) {
          this.serpentFx.splice(i, 1);
          continue;
        }
        sf.alpha = Math.max(0, Math.min(1, sf.life / sf.maxLife));
      }
    }

    // Cập nhật Hố nứt dung nham (Magma Craters)
    for (let i = this.magmaCraters.length - 1; i >= 0; i--) {
      const mc = this.magmaCraters[i];
      mc.life -= dt;
      if (mc.life <= 0) {
        this.magmaCraters.splice(i, 1);
        continue;
      }
      mc.alpha = Math.min(1.0, mc.life / 0.5);
    }

    // Cập nhật Nón sóng âm (Sonic Boom Cones)
    for (let i = this.sonicCones.length - 1; i >= 0; i--) {
      const sc = this.sonicCones[i];
      sc.life -= dt;
      if (sc.life <= 0) {
        this.sonicCones.splice(i, 1);
        continue;
      }
      const progress = 1 - sc.life / sc.maxLife;
      sc.size += (sc.maxSize - sc.size) * 12 * dt;
      sc.alpha = 1 - progress;
    }

    // Cập nhật Cột sét trời giáng (Thunder Strikes)
    for (let i = this.thunderStrikes.length - 1; i >= 0; i--) {
      const ts = this.thunderStrikes[i];
      ts.life -= dt;
      if (ts.life <= 0) {
        this.thunderStrikes.splice(i, 1);
        continue;
      }
      ts.alpha = ts.life / ts.maxLife;
    }

    return dt;
  }

  // Vẽ các hiệu ứng thế giới (theo tọa độ camera)
  renderWorld(ctx, camera) {
    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // 1. Vết nứt mặt đất (Ground Cracks)
    for (const gc of this.groundCracks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, gc.alpha));
      ctx.strokeStyle = gc.color;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const branch of gc.branches) {
        ctx.beginPath();
        for (let j = 0; j < branch.length; j++) {
          if (j === 0) ctx.moveTo(branch[j].x, branch[j].y);
          else ctx.lineTo(branch[j].x, branch[j].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Gợn nước trên mặt đất
    ctx.lineWidth = 1;
    for (const rip of this.ripples) {
      if (!rip || rip.radius <= 0) continue;
      ctx.strokeStyle = `rgba(180, 220, 255, ${rip.alpha})`;
      ctx.beginPath();
      ctx.ellipse(rip.x, rip.y, rip.radius * 2, rip.radius, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Hố nứt dung nham địa chấn (Magma Craters)
    for (const mc of this.magmaCraters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, mc.alpha));
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(mc.x, mc.y, 10, mc.x, mc.y, mc.radius);
      grad.addColorStop(0, 'rgba(251, 146, 60, 0.85)');
      grad.addColorStop(0.4, 'rgba(234, 88, 12, 0.55)');
      grad.addColorStop(1, 'rgba(120, 53, 15, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(mc.x, mc.y, mc.radius, mc.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Cột sét trời giáng (Thunder Strikes)
    for (const ts of this.thunderStrikes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ts.alpha));
      ctx.globalCompositeOperation = 'lighter';
      // Trục sét chính từ bầu trời
      ctx.strokeStyle = ts.color;
      ctx.lineWidth = ts.width * (0.6 + 0.4 * ts.alpha);
      ctx.beginPath();
      ctx.moveTo(ts.x + (Math.random() - 0.5) * 8, ts.y - 700);
      ctx.lineTo(ts.x + (Math.random() - 0.5) * 14, ts.y - 420);
      ctx.lineTo(ts.x + (Math.random() - 0.5) * 10, ts.y - 200);
      ctx.lineTo(ts.x, ts.y);
      ctx.stroke();

      // Tâm sét trắng lóa
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = ts.width * 0.35;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Tia sét liên kết (Lightning Arcs)
    for (const la of this.lightningArcs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, la.alpha));
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = la.color;
      ctx.lineWidth = la.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let j = 0; j < la.pts.length; j++) {
        if (j === 0) ctx.moveTo(la.pts[j].x, la.pts[j].y);
        else ctx.lineTo(la.pts[j].x, la.pts[j].y);
      }
      ctx.stroke();
      // Lõi sáng trắng
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, la.width * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Vết chém không gian (băng giá hoặc đường trảm Đen-Tím Hắc Ám)
    if (Array.isArray(this.serpentFx) && this.serpentFx.length > 0) {
      for (const sf of this.serpentFx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, sf.alpha));
        const prog = 1 - (sf.life / sf.maxLife);
        if (sf.kind === 'tidal_slash') {
          ctx.translate(sf.x, sf.y);
          ctx.scale(sf.dir * sf.scale, sf.scale);
          const r = 46 + prog * 36;
          // Lưỡi sóng xanh ngọc lục bảo rực rỡ
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#06b6d4';
          ctx.lineWidth = Math.max(2, (1 - prog) * 18);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-10, 0, r, -1.15, 0.95);
          ctx.stroke();
          // Sóng bọt trắng sắc lẹm bên trong
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = Math.max(1.5, (1 - prog) * 8);
          ctx.beginPath();
          ctx.arc(-8, 0, r * 0.92, -1.05, 0.85);
          ctx.stroke();
          // Viền gai vây đỏ thẫm rẽ sóng ngoài cùng
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = Math.max(1.2, (1 - prog) * 5.5);
          ctx.beginPath();
          ctx.arc(-12, 0, r * 1.09, -0.95, 0.72);
          ctx.stroke();
        } else if (sf.kind === 'water_pillar') {
          const h = sf.height * Math.min(1, prog * 3.2);
          const rad = sf.radius * (0.75 + prog * 0.55);
          const g = ctx.createLinearGradient(sf.x, sf.y, sf.x, sf.y - h);
          g.addColorStop(0, 'rgba(6, 182, 212, 0.78)');
          g.addColorStop(0.55, 'rgba(15, 118, 110, 0.52)');
          g.addColorStop(1, 'rgba(224, 242, 254, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(sf.x - rad * 0.75, sf.y);
          ctx.quadraticCurveTo(sf.x - rad * 0.38, sf.y - h * 0.5, sf.x - rad * 0.55, sf.y - h);
          ctx.lineTo(sf.x + rad * 0.55, sf.y - h);
          ctx.quadraticCurveTo(sf.x + rad * 0.38, sf.y - h * 0.5, sf.x + rad * 0.75, sf.y);
          ctx.closePath();
          ctx.fill();
          // 2 dải xoắn ốc nước xanh ngọc & vây đỏ quấn quanh cột sóng
          ctx.globalCompositeOperation = 'lighter';
          for (let s = 0; s < 2; s++) {
            ctx.strokeStyle = s === 0 ? '#67e8f9' : '#ef4444';
            ctx.lineWidth = s === 0 ? 4.2 : 2.8;
            ctx.beginPath();
            for (let k = 0; k <= 12; k++) {
              const u = k / 12;
              const px = sf.x + Math.sin(u * 8 + sf.t * 16 + s * Math.PI) * rad * (0.68 - u * 0.25);
              const py = sf.y - u * h;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          // Vòng bọt sóng trắng vỡ tung dưới chân cột
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(sf.x, sf.y, rad * (0.9 + prog * 0.6), 16, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (sf.kind === 'dash_wake') {
          ctx.translate(sf.x, sf.y);
          ctx.scale(sf.dir, 1);
          const len = 70 + prog * 75;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = Math.max(2, (1 - prog) * 10);
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.quadraticCurveTo(-len * 0.45, -24 - prog * 18, -len, -34 - prog * 24);
          ctx.moveTo(10, 0);
          ctx.quadraticCurveTo(-len * 0.45, 22 + prog * 16, -len, 30 + prog * 22);
          ctx.stroke();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = Math.max(1.5, (1 - prog) * 4.5);
          ctx.beginPath();
          ctx.moveTo(4, -4); ctx.lineTo(-len * 0.85, -20 - prog * 12);
          ctx.moveTo(4, 4); ctx.lineTo(-len * 0.85, 18 + prog * 12);
          ctx.stroke();
        } else if (sf.kind === 'ngutinh_fangs') {
          ctx.translate(sf.x, sf.y);
          ctx.scale(sf.dir * sf.scale, sf.scale);
          const snap = Math.sin(Math.min(1, prog * 1.6) * Math.PI);
          const gap = 28 * (1 - prog * 0.72) + 4;
          ctx.globalCompositeOperation = 'lighter';
          // Hàm nanh đỏ-tím trên & dưới ngoạm khép vào mục tiêu
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = Math.max(2, (1 - prog) * 6);
          ctx.beginPath();
          ctx.arc(0, -gap, 36, 0.25, Math.PI - 0.25);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, gap, 36, Math.PI + 0.25, Math.PI * 2 - 0.25);
          ctx.stroke();

          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#881337';
          ctx.lineWidth = 1.3;
          for (let f = -2; f <= 2; f++) {
            const fx = f * 12;
            const fh = (12 - Math.abs(f) * 2) * (0.65 + snap * 0.45);
            // Nanh hàm trên cắm xuống
            ctx.beginPath();
            ctx.moveTo(fx - 4, -gap + 8);
            ctx.lineTo(fx, -gap + 8 + fh);
            ctx.lineTo(fx + 4, -gap + 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Nanh hàm dưới cắm lên
            ctx.beginPath();
            ctx.moveTo(fx - 4, gap - 8);
            ctx.lineTo(fx, gap - 8 - fh);
            ctx.lineTo(fx + 4, gap - 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
          // 4 đốm mắt hổ phách & gai chân rết vàng cam văng hai bên
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(-12, -gap - 6, 2.4, 0, Math.PI * 2);
          ctx.arc(-4, -gap - 8, 2.1, 0, Math.PI * 2);
          ctx.arc(4, -gap - 8, 2.1, 0, Math.PI * 2);
          ctx.arc(12, -gap - 6, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2.2;
          for (let k = 0; k < 4; k++) {
            const sx = (k < 2 ? -1 : 1) * (24 + prog * 28);
            const sy = (k % 2 === 0 ? -1 : 1) * (10 + prog * 14);
            ctx.beginPath(); ctx.moveTo(sx * 0.5, sy * 0.5); ctx.lineTo(sx, sy); ctx.stroke();
          }
        } else if (sf.kind === 'ngutinh_seal') {
          const rad = sf.radius * (0.85 + Math.min(1, prog * 2.2) * 0.35);
          // Pháp trận phong ấn Ngư Tinh dưới mặt đất (xoay + 8 gai xương rết hướng tâm)
          ctx.save();
          ctx.translate(sf.x, sf.y);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.ellipse(0, 0, rad, rad * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, rad * 0.72, rad * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2.4;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + sf.t * 4.5;
            const x1 = Math.cos(a) * rad * 0.92;
            const y1 = Math.sin(a) * rad * 0.31;
            const x2 = Math.cos(a) * rad * 1.18;
            const y2 = Math.sin(a) * rad * 0.42;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          }
          // 4 lá bùa vàng chữ đỏ bay lên xoay vòng quanh ấn
          for (let b = 0; b < 4; b++) {
            const ang = sf.t * 6.5 + b * (Math.PI * 0.5);
            const bx = Math.cos(ang) * rad * 0.68;
            const by = -28 - prog * 95 + Math.sin(ang) * 14;
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(Math.sin(ang) * 0.42);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-5, -11, 10, 22);
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -8); ctx.lineTo(0, 8);
            ctx.moveTo(-2.5, -3); ctx.lineTo(2.5, -1);
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        } else if (sf.kind === 'ngutinh_spines') {
          // Dãy gai xương rết vàng hổ phách & bùa vàng trồi lên từ mặt đất
          const rise = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
          ctx.save();
          ctx.translate(sf.x, sf.y);
          ctx.scale(sf.dir, 1);
          for (let i = -2; i <= 2; i++) {
            const bx = i * 24;
            const h = (56 + (2 - Math.abs(i)) * 18) * (0.35 + rise * 0.78);
            ctx.fillStyle = i % 2 === 0 ? '#d97706' : '#c084fc';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(bx - 7, 0);
            ctx.quadraticCurveTo(bx + i * 3, -h * 0.6, bx + i * 8, -h);
            ctx.quadraticCurveTo(bx + 6, -h * 0.45, bx + 7, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 74 + prog * 36, 16, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (sf.kind === 'ngutinh_sky_drop') {
          // TUYỆT KỸ ĐỘC QUYỀN 4 PHA:
          // Pha 1 (0..0.42s): Rơi từ trên trời xuống 1 lần & CHÌM HẲN xuống dưới mặt đất (clip theo groundY)
          // Pha 2 (0.42s..emerge): Lặn ngầm rình dưới mặt đất (vũng xoáy + vây lưng tím lướt ngầm)
          // Pha 3 (emerge 0..0.34s): Trồi thẳng từ dưới đất lên HÁ HÀM CẮN NGOẠM MẠNH khi kết thúc chiêu I
          // Pha 4 (emerge 0.34..0.95s): Phóng vút thẳng lên trời cao rồi biến mất hoàn toàn!
          const sc = sf.scale || 1.0;
          const diveDur = 0.42;
          const drawNguTinhBody = (headX, headY, groundY, pointingDown, bodyDir, jawOpenAmt) => {
            ctx.save();
            // Cắt theo đường mặt đất (groundY) để thân Ngư Tinh thực sự chìm xuống & trồi lên từ lòng đất!
            ctx.beginPath();
            ctx.rect(headX - 520, groundY - 980, 1040, 982);
            ctx.clip();

            ctx.translate(headX, headY);
            ctx.scale(bodyDir * sc, sc);

            const segs = 12;
            const bodyPts = [];
            const dirY = pointingDown ? -1 : 1; // pointingDown: đầu ở 0, thân kéo lên (-y); trồi lên: đầu ở 0, thân kéo xuống (+y)
            for (let i = 0; i < segs; i++) {
              const u = i / (segs - 1);
              const sy = dirY * u * 270;
              const sx = Math.sin(u * Math.PI * 2.5 + sf.t * 14) * (10 + u * 22);
              const r = (1 - u * 0.68) * 24 + 5;
              bodyPts.push({ x: sx, y: sy, r });
            }

            // Vây lưng tím hồng rực rỡ
            ctx.fillStyle = 'rgba(192, 132, 252, 0.92)';
            ctx.beginPath();
            ctx.moveTo(bodyPts[0].x - bodyPts[0].r * 0.6, bodyPts[0].y);
            for (let i = 1; i < segs - 1; i++) {
              const pt = bodyPts[i];
              ctx.lineTo(pt.x - pt.r * 1.9, pt.y + dirY * 4);
              ctx.lineTo(pt.x - pt.r * 0.9, pt.y - dirY * 8);
            }
            ctx.lineTo(bodyPts[segs - 1].x, bodyPts[segs - 1].y + dirY * 14);
            for (let i = segs - 1; i >= 0; i--) {
              ctx.lineTo(bodyPts[i].x, bodyPts[i].y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#f5d0fe';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Hàng chân xương rết nâu vàng hai bên thân
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            for (let i = 1; i < segs - 1; i++) {
              const pt = bodyPts[i];
              const leg = pt.r * 1.38;
              ctx.beginPath();
              ctx.moveTo(pt.x + pt.r * 0.6, pt.y);
              ctx.lineTo(pt.x + pt.r + leg, pt.y + dirY * 12);
              ctx.stroke();
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = 1.3;
              ctx.stroke();
              ctx.strokeStyle = '#b45309';
              ctx.lineWidth = 3.2;
            }

            // Đốt thân vảy trắng bạc ngọc trai
            for (let i = segs - 1; i >= 0; i--) {
              const pt = bodyPts[i];
              const g = ctx.createRadialGradient(pt.x - pt.r * 0.3, pt.y, 2, pt.x, pt.y, pt.r);
              g.addColorStop(0, '#f8fafc');
              g.addColorStop(0.55, '#cbd5e1');
              g.addColorStop(1, '#365314');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1e293b';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }

            // Đầu Ngư Tinh (4 mắt vàng + hàm nanh há/ngoạm theo jawOpenAmt)
            ctx.save();
            ctx.translate(bodyPts[0].x, bodyPts[0].y + (pointingDown ? 10 : -12));
            if (!pointingDown) ctx.scale(1, -1); // lật hướng đầu ngẩng thẳng lên trời khi trồi cắn & bay lên!
            const jawGap = 12 + jawOpenAmt * 22;

            // Sọ / hàm trên
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-22, -26);
            ctx.quadraticCurveTo(0, -34, 24, -18);
            ctx.lineTo(18, 6);
            ctx.lineTo(-18, 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Khoang miệng đỏ & hàm dưới khép/há khi cắn
            ctx.fillStyle = '#881337';
            ctx.beginPath();
            ctx.moveTo(-15, 2); ctx.lineTo(15, 2); ctx.lineTo(12, jawGap + 8); ctx.lineTo(-12, jawGap + 8); ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(-16, jawGap); ctx.lineTo(16, jawGap); ctx.lineTo(11, jawGap + 11); ctx.lineTo(-11, jawGap + 11); ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Răng nanh sắc nhọn trên & dưới
            ctx.fillStyle = '#ffffff';
            for (let tIdx = -2; tIdx <= 2; tIdx++) {
              const tx = tIdx * 5.2;
              ctx.beginPath();
              ctx.moveTo(tx - 2.1, 4); ctx.lineTo(tx, 16); ctx.lineTo(tx + 2.1, 4); ctx.closePath();
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(tx - 2.0, jawGap + 2); ctx.lineTo(tx, jawGap - 10); ctx.lineTo(tx + 2.0, jawGap + 2); ctx.closePath();
              ctx.fill();
            }
            // 4 mắt vàng hổ phách
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(-8, -9, 3.0, 0, Math.PI * 2);
            ctx.arc(-6, -1, 2.3, 0, Math.PI * 2);
            ctx.arc(8, -9, 3.0, 0, Math.PI * 2);
            ctx.arc(6, -1, 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.restore();
          };

          if (!sf.emergeTriggered) {
            if (sf.t < diveDur) {
              // PHA 1: Mở bùa trời & Ngư Tinh rơi 1 lần từ trên trời cắm đầu chìm hẳn xuống lòng đất
              const u = sf.t / diveDur;
              const portalA = u < 0.2 ? (u / 0.2) : Math.max(0, 1 - (u - 0.2) / 0.8);
              const skyY = sf.y - 360 * sc;
              ctx.save();
              ctx.globalAlpha *= portalA;
              ctx.translate(sf.x, skyY + 25);
              ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3.5 * sc;
              ctx.beginPath(); ctx.ellipse(0, 0, 90 * sc, 22 * sc, 0, 0, Math.PI * 2); ctx.stroke();
              ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.0 * sc;
              ctx.beginPath(); ctx.ellipse(0, 0, 58 * sc, 14 * sc, 0, 0, Math.PI * 2); ctx.stroke();
              ctx.restore();

              // Đầu lao từ trên trời (sf.y - 340) đi xuyên thẳng xuống dưới mặt đất (sf.y + 300) để thân chìm hoàn toàn!
              const headY = (sf.y - 340 * sc) + (640 * sc) * Math.pow(u, 1.3);
              drawNguTinhBody(sf.x, headY, sf.y, true, sf.dir, 0.55);

              // Sóng va chạm mặt đất ngay lúc đầu Ngư Tinh đâm xuống lòng đất (u >= 0.45)
              if (u >= 0.45) {
                const splash = (u - 0.45) / 0.55;
                ctx.save();
                ctx.translate(sf.x, sf.y);
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = Math.max(1.5, (1 - splash) * 5.5 * sc);
                ctx.beginPath();
                ctx.ellipse(0, 0, (48 + splash * 115) * sc, (14 + splash * 30) * sc, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            } else {
              // PHA 2: Ngư Tinh đã CHÌM HẲN dưới đất — rình ngầm với vũng xoáy tối, vây tím lướt mặt sàn & bùa vàng!
              const lx = Number.isFinite(sf.emergeX) ? sf.emergeX : sf.x;
              const ly = Number.isFinite(sf.emergeY) ? sf.emergeY : sf.y;
              ctx.save();
              ctx.translate(lx, ly);
              ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 68 * sc, 19 * sc, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.ellipse(0, 0, (66 + Math.sin(sf.t * 10) * 6) * sc, 18 * sc, 0, 0, Math.PI * 2);
              ctx.stroke();
              // 3 vây lưng tím nhấp nhô trồi nhẹ trên mặt đất báo hiệu quái đang rình ngầm
              ctx.fillStyle = '#c084fc';
              for (let f = -1; f <= 1; f++) {
                const fx = f * 22 + Math.sin(sf.t * 12 + f) * 7;
                const fh = (10 + Math.abs(Math.sin(sf.t * 9 + f)) * 8) * sc;
                ctx.beginPath();
                ctx.moveTo(fx - 7, 2);
                ctx.lineTo(fx, -fh);
                ctx.lineTo(fx + 7, 2);
                ctx.closePath();
                ctx.fill();
              }
              ctx.restore();
            }
          } else {
            // PHA 3 & 4: Kết thúc chiêu I -> Ngư Tinh TRỒI LÊN TỪ LÒNG ĐẤT CẮN NGOẠM -> BAY HẲN LÊN TRỜI BIẾN MẤT!
            const ex = Number.isFinite(sf.emergeX) ? sf.emergeX : sf.x;
            const ey = Number.isFinite(sf.emergeY) ? sf.emergeY : sf.y;
            const eDir = sf.emergeDir || sf.dir || 1;
            const eElapsed = Math.max(0, sf.t - (sf.emergeStartT || 0));
            const biteDur = 0.36;
            const totalEmDur = 0.95;

            if (eElapsed < biteDur) {
              // PHA 3: Trồi lên từ đất (ey + 75 -> ey - 135), há mồm rộng rồi SẬP HÀM CẮN MẠNH ở 0.22s!
              const bt = eElapsed / biteDur;
              const riseEase = 1 - Math.pow(1 - bt, 2.2);
              const headY = (ey + 75 * sc) - (210 * sc) * riseEase;
              const jawOpen = bt < 0.55 ? (0.35 + (bt / 0.55) * 0.65) : Math.max(0, 1 - ((bt - 0.55) / 0.35));
              drawNguTinhBody(ex, headY, ey, false, eDir, jawOpen);

              // Chấn động trồi đất + tia cắn đỏ-vàng ngay lúc sập hàm!
              ctx.save();
              ctx.translate(ex, ey);
              ctx.strokeStyle = bt > 0.5 ? '#fde047' : '#c084fc';
              ctx.lineWidth = Math.max(2, (1 - bt * 0.5) * 6 * sc);
              ctx.beginPath();
              ctx.ellipse(0, 0, (68 + bt * 150) * sc, (20 + bt * 38) * sc, 0, 0, Math.PI * 2);
              ctx.stroke();
              if (bt >= 0.48 && bt <= 0.92) {
                // Vết cắn chéo lóe sáng trên vị trí địch lúc hàm Ngư Tinh ngoạm vào!
                ctx.globalCompositeOperation = 'lighter';
                ctx.strokeStyle = '#f43f5e';
                ctx.lineWidth = 6 * sc;
                ctx.beginPath();
                ctx.moveTo(-42 * sc, -95 * sc); ctx.lineTo(42 * sc, -45 * sc);
                ctx.moveTo(42 * sc, -95 * sc); ctx.lineTo(-42 * sc, -45 * sc);
                ctx.stroke();
              }
              ctx.restore();
            } else {
              // PHA 4: Sau cú cắn -> Bay vút thẳng đứng lên bầu trời cao rồi biến mất hoàn toàn!
              const ft = Math.min(1, (eElapsed - biteDur) / Math.max(0.1, totalEmDur - biteDur));
              const headY = (ey - 135 * sc) - (620 * sc) * Math.pow(ft, 1.35);

              // Luồng khí hải triều tím-bạc cuốn theo khi bay lên trời
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const jet = ctx.createLinearGradient(ex, ey, ex, headY + 60 * sc);
              jet.addColorStop(0, 'rgba(192, 132, 252, 0)');
              jet.addColorStop(0.5, 'rgba(192, 132, 252, 0.42)');
              jet.addColorStop(1, 'rgba(250, 232, 255, 0.72)');
              ctx.fillStyle = jet;
              ctx.beginPath();
              ctx.moveTo(ex - 28 * sc, ey);
              ctx.lineTo(ex + 28 * sc, ey);
              ctx.lineTo(ex + 16 * sc, headY + 40 * sc);
              ctx.lineTo(ex - 16 * sc, headY + 40 * sc);
              ctx.closePath();
              ctx.fill();
              ctx.restore();

              drawNguTinhBody(ex, headY, ey, false, eDir, 0.25);

              // Vòng pháp trận thu ấn trên trời nơi Ngư Tinh bay thoát biến mất
              if (ft > 0.25) {
                const portalFade = Math.sin(((ft - 0.25) / 0.75) * Math.PI);
                ctx.save();
                ctx.globalAlpha *= Math.max(0, portalFade);
                ctx.translate(ex, ey - 375 * sc);
                ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3.2 * sc;
                ctx.beginPath(); ctx.ellipse(0, 0, 96 * sc, 24 * sc, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
              }
            }
          }
        } else if (sf.kind === 'thantrung_crow_flock') {
          const sc = sf.scale || 1.0;
          ctx.translate(sf.x, sf.y);
          ctx.scale(sf.dir * sc, sc);
          // 4 Linh Quạ Đen lao xé gió kèm vệt tím & 6 lông quạ rụng
          for (let c = 0; c < 4; c++) {
            const delay = c * 0.08;
            const u = Math.max(0, Math.min(1, (prog - delay) / Math.max(0.2, 1 - delay)));
            if (u <= 0) continue;
            const cx = -20 + u * 135 - c * 14;
            const cy = Math.sin(u * Math.PI * 2 + c * 1.3 + (sf.seed || 0)) * 22 + (c - 1.5) * 16;
            const flap = Math.sin(sf.t * 36 + c * 1.9) * 10;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.globalAlpha *= (1 - u * 0.45);
            // Vệt cánh tím U Minh
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-42, 4);
            ctx.quadraticCurveTo(-18, -flap * 0.4, 0, 0);
            ctx.stroke();
            // Thân quạ đen viền tím
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 5.5, -0.15, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-3, -2); ctx.lineTo(-18, -14 + flap); ctx.lineTo(2, -5);
            ctx.moveTo(2, -2); ctx.lineTo(-9, -16 - flap * 0.6); ctx.lineTo(7, -4);
            ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(19, 0); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#e879f9';
            ctx.beginPath(); ctx.arc(9, -1.5, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          // Lông quạ đen ánh tím bay tản ra
          for (let f = 0; f < 6; f++) {
            const ang = (f / 6) * Math.PI * 2 + (sf.seed || 0);
            const dist = 16 + prog * 68;
            ctx.save();
            ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.75 + prog * 18);
            ctx.rotate(ang + prog * 3);
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.ellipse(0, 0, 6.5, 2.2, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        } else if (sf.kind === 'thantrung_moon') {
          if (sf.isUlt) {
            // HẮC NGUYỆT U MINH TREO CAO + CỰ QUẠ THẦN TRÙNG DANG CÁNH KHỔNG LỒ!
            const mx = sf.x;
            const my = sf.y - 185;
            const mr = Math.min(138, sf.radius) * (0.85 + Math.sin(Math.min(1, prog * 2.5) * Math.PI * 0.5) * 0.18);
            ctx.save();
            const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 1.55);
            halo.addColorStop(0, 'rgba(147, 51, 234, 0.52)');
            halo.addColorStop(0.6, 'rgba(88, 28, 135, 0.25)');
            halo.addColorStop(1, 'rgba(9, 9, 13, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath(); ctx.arc(mx, my, mr * 1.55, 0, Math.PI * 2); ctx.fill();

            // Đĩa trăng đen-tím nứt ấn chú
            ctx.fillStyle = 'rgba(12, 10, 24, 0.86)';
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(mx, my, mr * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

            // Vết nứt năng lượng tím trên vầng trăng
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 2.0;
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2 + sf.t * 0.6;
              ctx.beginPath();
              ctx.moveTo(mx + Math.cos(a) * mr * 0.2, my + Math.sin(a) * mr * 0.2);
              ctx.lineTo(mx + Math.cos(a + 0.15) * mr * 0.78, my + Math.sin(a - 0.1) * mr * 0.78);
              ctx.stroke();
            }

            // Bóng Cự Quạ Thần Trùng dang sải cánh rộng che vầng trăng!
            const wingSpan = mr * (1.15 + Math.sin(sf.t * 9) * 0.08);
            ctx.fillStyle = '#050409';
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(mx, my + 24);
            ctx.quadraticCurveTo(mx - wingSpan * 0.55, my - 58, mx - wingSpan, my - 16);
            ctx.lineTo(mx - wingSpan * 0.72, my + 18);
            ctx.lineTo(mx - 14, my + 12);
            ctx.lineTo(mx, my - 28);
            ctx.lineTo(mx + 14, my + 12);
            ctx.lineTo(mx + wingSpan * 0.72, my + 18);
            ctx.lineTo(mx + wingSpan, my - 16);
            ctx.quadraticCurveTo(mx + wingSpan * 0.55, my - 58, mx, my + 24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Đôi mắt đỏ-tím sắc lẹm của Cự Quạ trên vầng trăng
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(mx - 10, my - 8); ctx.lineTo(mx - 3, my - 5); ctx.lineTo(mx - 8, my - 3); ctx.closePath();
            ctx.moveTo(mx + 10, my - 8); ctx.lineTo(mx + 3, my - 5); ctx.lineTo(mx + 8, my - 3); ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            // Pháp trận Hắc Nguyệt dưới chân khi Né [L] hoặc [W+U]
            const rad = sf.radius * (0.85 + Math.min(1, prog * 2.2) * 0.3);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.fillStyle = 'rgba(9, 9, 13, 0.55)';
            ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * 0.34, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.68, rad * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
            // 6 sợi lông quạ đen ánh tím bốc lên quanh vòng chú
            for (let f = 0; f < 6; f++) {
              const ang = sf.t * 6.0 + (f / 6) * Math.PI * 2;
              const fx = Math.cos(ang) * rad * 0.72;
              const fy = -18 - prog * 75 + Math.sin(ang) * 10;
              ctx.save();
              ctx.translate(fx, fy);
              ctx.rotate(ang);
              ctx.fillStyle = '#09090b';
              ctx.strokeStyle = '#c084fc';
              ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          }
        } else if (sf.kind === 'oni_uppercut_hand') {
            // [W+J] Bàn Tay Quỷ Đỏ-Đen khổng lồ trồi lên từ lòng đất đấm vút lên trời! (Ưu tiên sprite ảnh tạo)
            const rise = Math.min(1, prog * 2.4);
            const ease = 1 - Math.pow(1 - rise, 3);
            const sc = sf.scale || 1;
            const fistSprite = this._getEffectSprite('oni_uppercut_fist', 'assets/images/effects/oni_uppercut_fist.png');
            ctx.save();
            ctx.translate(sf.x, sf.y);
            // Hố nứt hắc hỏa dưới nền đất
            ctx.fillStyle = 'rgba(15, 3, 6, 0.85)';
            ctx.beginPath(); ctx.ellipse(0, 0, 56 * sc, 18 * sc, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.ellipse(0, 0, 62 * sc, 21 * sc, 0, 0, Math.PI * 2); ctx.stroke();

            const reachY = -168 * ease * sc;
            if (fistSprite) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(-140 * sc, -260 * sc, 280 * sc, 266 * sc);
              ctx.clip();
              ctx.scale(sf.dir * sc, sc);
              const size = 212;
              const drawY = 38 - ease * 212;
              ctx.drawImage(fistSprite, -size * 0.5, drawY, size, size);
              ctx.restore();
            } else {
              // Vector fallback (headless Node)
              ctx.save();
              ctx.scale(sf.dir * sc, sc);
              const armGrad = ctx.createLinearGradient(0, 0, 0, reachY);
              armGrad.addColorStop(0, '#09090b');
              armGrad.addColorStop(0.42, '#7f1d1d');
              armGrad.addColorStop(0.85, '#dc2626');
              armGrad.addColorStop(1, '#fca5a5');
              ctx.fillStyle = armGrad;
              ctx.beginPath();
              ctx.moveTo(-24, 0);
              ctx.lineTo(-18, reachY + 34);
              ctx.lineTo(-28, reachY + 12);
              ctx.lineTo(-16, reachY - 14);
              ctx.lineTo(18, reachY - 12);
              ctx.lineTo(28, reachY + 16);
              ctx.lineTo(18, reachY + 36);
              ctx.lineTo(24, 0);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0; ctx.stroke();
              ctx.restore();
            }

            // Vòng xung kích đấm xuyên không Trắng-Đỏ
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.ellipse(0, reachY + 14, 52 * ease * sc, 14 * ease * sc, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(0, reachY + 10, 34 * ease * sc, 9 * ease * sc, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'oni_push_hand') {
            // [S+K] Ấn Hắc Phong bùng nổ & Bàn Tay Quỷ khổng lồ lao đẩy thẳng về trước! (Ưu tiên sprite ảnh tạo)
            const surge = Math.min(1, prog * 2.5);
            const ease = 1 - Math.pow(1 - surge, 3);
            const sc = sf.scale || 1;
            const reach = 165 * ease * sc;
            const palmSprite = this._getEffectSprite('oni_push_palm', 'assets/images/effects/oni_push_palm.png');
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sf.dir * sc, sc);

            // Cổng triệu hồi thẳng đứng sau bàn tay
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.ellipse(0, 0, 16, 48, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(0, 0, 10, 34, 0, 0, Math.PI * 2); ctx.stroke();

            if (palmSprite) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(-6, -120, 260, 240);
              ctx.clip();
              const size = 205;
              const drawX = -size + ease * (size + 14);
              ctx.drawImage(palmSprite, drawX, -size * 0.5, size, size);
              ctx.restore();
            } else {
              // Vector fallback (headless Node)
              const pushGrad = ctx.createLinearGradient(0, 0, reach, 0);
              pushGrad.addColorStop(0, 'rgba(9,9,11,0.15)');
              pushGrad.addColorStop(0.35, '#7f1d1d');
              pushGrad.addColorStop(0.85, '#dc2626');
              pushGrad.addColorStop(1, '#fecaca');
              ctx.fillStyle = pushGrad;
              ctx.beginPath();
              ctx.moveTo(0, -18);
              ctx.lineTo(reach - 36, -16);
              ctx.lineTo(reach - 18, -32);
              ctx.lineTo(reach + 10, -24);
              ctx.lineTo(reach - 10, -10);
              ctx.lineTo(reach + 18, -6);
              ctx.lineTo(reach - 8, 2);
              ctx.lineTo(reach + 16, 12);
              ctx.lineTo(reach - 12, 16);
              ctx.lineTo(reach + 4, 28);
              ctx.lineTo(reach - 28, 22);
              ctx.lineTo(0, 18);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8; ctx.stroke();
            }

            // Sóng khí Trắng-Đỏ xé gió trước lòng bàn tay quỷ
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'; ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.ellipse(reach + 8, 0, 15, 42 * ease, 0, -1.2, 1.2); ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.ellipse(reach + 12, 0, 11, 30 * ease, 0, -1.1, 1.1); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'oni_katana_smear') {
            // Hiệu ứng chém Katana Trắng + Đỏ kiểu anime brush-sweep smear rộng bản!
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sf.dir, sf.flip ? -1 : 1);
            ctx.rotate(sf.angle || 0);
            const r = (sf.radius || 96) * (0.88 + prog * 0.28);
            const fade = Math.max(0, 1 - prog);
            const sweepStart = -1.35 + prog * 0.42;
            const sweepEnd = 1.02;

            // 1. Dải viền Đỏ Huyết rộng bản bên ngoài
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(220, 38, 38, ${0.78 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.12, sweepStart, sweepEnd, false);
            ctx.arc(r * 0.14, r * 0.04, r * 0.64, sweepEnd, sweepStart, true);
            ctx.closePath();
            ctx.fill();

            // 2. Dải lõi chém Trắng Tuyền sắc nét (smear ribbon kiểu ảnh vẽ)
            ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.03, sweepStart + 0.12, sweepEnd, false);
            ctx.arc(r * 0.12, r * 0.03, r * 0.78, sweepEnd, sweepStart + 0.12, true);
            ctx.closePath();
            ctx.fill();

            // 3. Gờ mép ngoài răng cưa tia tốc độ Đỏ + Trắng
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.92 * fade})`;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.14, sweepStart + 0.25, sweepEnd + 0.05);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * fade})`;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.05, sweepStart + 0.35, sweepEnd + 0.08);
            ctx.stroke();

            // Các vệt xước mực đỏ-trắng bay dọc theo đuôi nhát chém
            for (let k = 0; k < 5; k++) {
              const a = sweepStart + 0.2 + (k / 5) * (sweepEnd - sweepStart - 0.15);
              const rIn = r * (0.85 + (k % 2) * 0.14);
              const rOut = r * (1.16 + (k % 3) * 0.08);
              ctx.strokeStyle = k % 2 === 0 ? `rgba(255,255,255,${0.8 * fade})` : `rgba(239,68,68,${0.85 * fade})`;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
              ctx.lineTo(Math.cos(a - 0.18) * rOut, Math.sin(a - 0.18) * rOut);
              ctx.stroke();
            }
            ctx.restore();
            ctx.restore();
          } else if (sf.kind === 'oni_aerial_slash') {
            // [Space+K] Không Trảm Quỷ Ảnh: Bán nguyệt hỏa diễm nhiều lớp + tà ảnh sừng quỷ Dạ Xoa
            const sc = sf.scale || 1;
            const swing = Math.min(1, prog * 2.3);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sf.dir * sc, sc);

            // Hình bóng Hộ Pháp Quỷ Dạ Xoa với khói đen và đôi mắt vàng rực
            ctx.globalAlpha = Math.max(0, 0.58 * (1 - prog * 0.72));
            ctx.fillStyle = '#090507';
            ctx.beginPath(); ctx.arc(-20, -24, 21, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.arc(-18, -22, 16, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-28, -32); ctx.quadraticCurveTo(-42, -55, -32, -66); ctx.lineTo(-22, -36);
            ctx.moveTo(-10, -34); ctx.quadraticCurveTo(4, -58, -6, -70); ctx.lineTo(-15, -36);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.ellipse(-13, -24, 3.2, 1.4, -0.25, 0, Math.PI * 2); ctx.fill();

            // Vòng trảm bán nguyệt Đen-Đỏ-Cam-Vàng có phân cấp nhiệt
            ctx.globalAlpha = fade;
            ctx.rotate(0.42);
            const r = 70 + swing * 24;
            ctx.fillStyle = `rgba(17, 10, 14, ${0.58 * fade})`;
            ctx.beginPath();
            ctx.arc(8, 0, r + 14, -1.05, 1.12, false);
            ctx.arc(16, 2, r - 20, 1.12, -1.05, true);
            ctx.closePath();
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(185, 28, 28, ${0.88 * fade})`;
            ctx.lineWidth = Math.max(4, (1 - prog) * 16);
            ctx.beginPath(); ctx.arc(10, 0, r, -0.98, 1.08); ctx.stroke();
            ctx.strokeStyle = `rgba(249, 115, 22, ${0.92 * fade})`;
            ctx.lineWidth = Math.max(2.5, (1 - prog) * 9);
            ctx.beginPath(); ctx.arc(14, 0, r + 4, -0.88, 0.98); ctx.stroke();
            ctx.strokeStyle = `rgba(254, 240, 138, ${0.95 * fade})`;
            ctx.lineWidth = Math.max(1.5, (1 - prog) * 4.5);
            ctx.beginPath(); ctx.arc(17, 0, r + 6, -0.75, 0.85); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'oni_pinned_slash') {
            // [I Ulti] Nhát chém dung nham ghim thẳng lên mục tiêu chờ khoảnh khắc tra kiếm kích nổ!
            ctx.save();
            ctx.translate(sf.x, sf.y);
            const pulse = sf.detonated ? (1 + (1 - sf.alpha) * 1.55) : (0.94 + Math.sin(sf.t * 28) * 0.14);
            ctx.rotate(sf.angle);

            // Vết nứt hắc khí tối phía sau làm nổi lõi sáng
            const halfLen = 50 * pulse;
            ctx.strokeStyle = 'rgba(15, 5, 8, 0.85)';
            ctx.lineWidth = sf.detonated ? 12 : 7;
            ctx.beginPath(); ctx.moveTo(-halfLen * 1.04, 0); ctx.lineTo(halfLen * 1.04, 0); ctx.stroke();

            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = sf.detonated ? '#f97316' : '#dc2626';
            ctx.lineWidth = sf.detonated ? 9 : 5.2;
            ctx.beginPath(); ctx.moveTo(-halfLen, 0); ctx.lineTo(halfLen, 0); ctx.stroke();

            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = sf.detonated ? 4.5 : 2.2;
            ctx.beginPath(); ctx.moveTo(-halfLen * 0.82, 0); ctx.lineTo(halfLen * 0.82, 0); ctx.stroke();

            // Ấn Dạ Xoa xoay ở tâm nhát chém chờ nổ
            if (!sf.detonated) {
              const ringR = 11 + Math.sin(sf.t * 20) * 2.5;
              ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();
              ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.2;
              ctx.rotate(sf.t * 4.5);
              ctx.strokeRect(-ringR * 0.62, -ringR * 0.62, ringR * 1.24, ringR * 1.24);
            }
            ctx.restore();
          } else if (sf.kind === 'oni_victory_demons') {
            const p = Math.max(0, Math.min(1, prog));
            // 1. Ấn phong ấn hỏa ngục cắm kiếm dưới đất & vết nứt dung nham phát sáng
            ctx.save();
            const sealAlpha = p < 0.78 ? Math.min(1, p * 4.5) : Math.max(0, (1 - p) / 0.22);
            ctx.globalAlpha *= sealAlpha;
            ctx.translate(sf.x, sf.y + 2);
            ctx.scale(1, 0.34);
            ctx.fillStyle = 'rgba(12, 4, 6, 0.75)';
            ctx.beginPath(); ctx.arc(0, 0, 64 + p * 24, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3.6;
            ctx.beginPath(); ctx.arc(0, 0, 62 + p * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(0, 0, 44 + p * 14, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.4;
            ctx.rotate(p * 3.2);
            ctx.strokeRect(-32, -32, 64, 64);
            ctx.restore();

            // 2. Các con quỷ Dạ Xoa / Ngạ Quỷ trồi lên giữa tà khí dày đặc rồi tan vào tàn lửa
            const ngaQuySprite = this._getEffectSprite('nga_quy_fiend', 'assets/images/effects/nga_quy_fiend.png');
            for (const d of (sf.demons || [])) {
              const localP = (p - d.delay) / Math.max(0.2, 0.94 - d.delay);
              if (localP <= 0 || localP >= 1) continue;
              const dx = sf.x + d.ox;
              const dy = sf.y + d.oy;
              let emergeT = 1;
              let vanishT = 0;
              if (localP < d.holdAt) {
                emergeT = localP / Math.max(0.05, d.holdAt);
              } else if (localP > d.vanishAt) {
                vanishT = (localP - d.vanishAt) / Math.max(0.08, 1 - d.vanishAt);
              }
              const alpha = emergeT * Math.pow(1 - vanishT, 1.3);
              if (alpha <= 0.01) continue;

              // Cổng hư không đỏ đen + vòng dung nham dưới chân quỷ
              ctx.save();
              ctx.globalAlpha *= alpha * 0.9;
              ctx.translate(dx, dy);
              ctx.scale(1, 0.3);
              ctx.fillStyle = '#090507';
              ctx.beginPath(); ctx.arc(0, 0, 44 * d.scale * (1 + vanishT * 0.4), 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#ea580c';
              ctx.lineWidth = 2.8;
              ctx.stroke();
              ctx.restore();

              // Cột tà khí đen mờ sau thân quỷ
              ctx.save();
              ctx.globalAlpha *= alpha * 0.55;
              const mg = ctx.createLinearGradient(dx, dy, dx, dy - 120 * d.scale);
              mg.addColorStop(0, 'rgba(127, 29, 29, 0.72)');
              mg.addColorStop(0.55, 'rgba(15, 7, 10, 0.52)');
              mg.addColorStop(1, 'rgba(9, 5, 7, 0)');
              ctx.fillStyle = mg;
              ctx.beginPath();
              ctx.ellipse(dx, dy - 44 * d.scale, 28 * d.scale, 62 * d.scale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              // Thân ảnh quỷ xuất hiện rồi tan dần thành hỏa diễm
              ctx.save();
              const riseY = (1 - emergeT) * 58 - vanishT * 34;
              const stretchX = d.scale * (0.85 + emergeT * 0.15) * (1 - vanishT * 0.32);
              const stretchY = d.scale * (0.55 + emergeT * 0.45) * (1 + vanishT * 0.25);
              ctx.globalAlpha *= alpha;
              ctx.translate(dx, dy + riseY);
              ctx.scale(d.facing * stretchX, stretchY);
              if (ngaQuySprite) {
                const sz = 116;
                ctx.drawImage(ngaQuySprite, -sz * 0.5, -sz + 8, sz, sz);
                if (vanishT > 0) {
                  ctx.globalCompositeOperation = 'lighter';
                  ctx.fillStyle = `rgba(234, 88, 12, ${0.44 * (1 - vanishT)})`;
                  ctx.beginPath(); ctx.ellipse(0, -sz * 0.48, 36, 52, 0, 0, Math.PI * 2); ctx.fill();
                }
              } else {
                // Vector fallback cho môi trường headless
                ctx.fillStyle = '#09090b';
                ctx.beginPath();
                ctx.moveTo(-20, 0); ctx.lineTo(-26, -70); ctx.lineTo(20, -66); ctx.lineTo(22, 0);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.2; ctx.stroke();
                ctx.fillStyle = '#991b1b';
                ctx.beginPath(); ctx.arc(4, -78, 14, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(8, -80, 2.5, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }

            // 3. Mảnh tro hư không & tàn lửa dung nham bay bốc lên
            if (p >= 0.28) {
              const fadeU = Math.min(1, (p - 0.28) / 0.72);
              ctx.save();
              for (const w of (sf.wisps || [])) {
                const wx = w.baseX + w.vx * fadeU + Math.sin(fadeU * 8 + w.phase) * 10;
                const wy = w.baseY + w.vy * fadeU;
                const wa = Math.max(0, (1 - fadeU) * 0.94);
                ctx.globalAlpha = wa;
                ctx.fillStyle = w.crimson ? '#f97316' : '#18181b';
                ctx.beginPath();
                ctx.ellipse(wx, wy, w.r * (1 - fadeU * 0.45), w.r * (1.4 + fadeU * 1.1), 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          } else if (sf.kind === 'oni_slash_scar') {
            ctx.save();
            ctx.translate(sf.x, sf.y);
            if (!sf.ruptured) {
              // Vết chém ngang mỏng sắc rực đỏ-trắng vắt ngang ngực địch đang ngả ra sau
              const pulse = 0.85 + Math.sin(sf.t * 18) * 0.15;
              const halfW = 54;
              ctx.globalCompositeOperation = 'lighter';
              ctx.strokeStyle = `rgba(220, 38, 38, ${0.88 * pulse})`;
              ctx.lineWidth = 6.5;
              ctx.beginPath();
              ctx.moveTo(-halfW, 2);
              ctx.lineTo(halfW, -3);
              ctx.stroke();

              ctx.strokeStyle = `rgba(255, 255, 255, ${0.96 * pulse})`;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(-halfW - 10, 2.5);
              ctx.lineTo(halfW + 10, -3.5);
              ctx.stroke();

              // Hai tia chớp đầu vết cắt & hạt máu đen rỉ xuống
              ctx.globalCompositeOperation = 'source-over';
              ctx.fillStyle = '#991b1b';
              for (let d = -2; d <= 2; d++) {
                const dropY = ((sf.t * 28 + d * 17) % 18);
                ctx.beginPath();
                ctx.arc(d * 14, dropY, 2.1, 0, Math.PI * 2);
                ctx.fill();
              }
            } else {
              // Khoảnh khắc rạch toạc bung vết chém ngang khi kiếm cắm xuống
              const rp = Math.min(1, (sf.t - (sf.ruptureAt || 1.90)) / 0.85);
              const rFade = Math.max(0, 1 - rp);
              const spread = 128 * (0.45 + rp * 0.85);
              const gashH = 15 * (1 - rp * 0.65);

              ctx.globalAlpha *= rFade;
              ctx.fillStyle = '#09090b';
              ctx.beginPath();
              ctx.moveTo(-spread, 4);
              ctx.quadraticCurveTo(0, -gashH, spread, -4);
              ctx.quadraticCurveTo(0, gashH, -spread, 4);
              ctx.closePath();
              ctx.fill();

              ctx.globalCompositeOperation = 'lighter';
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 10 * rFade;
              ctx.beginPath();
              ctx.moveTo(-spread * 1.15, 5);
              ctx.lineTo(spread * 1.15, -5);
              ctx.stroke();

              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3.6 * rFade;
              ctx.beginPath();
              ctx.moveTo(-spread * 1.25, 5.5);
              ctx.lineTo(spread * 1.25, -5.5);
              ctx.stroke();
            }
            ctx.restore();
          } else if (sf.kind === 'phantom_cards') {
            const tSec = sf.t || 0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.5));
            ctx.save();
            for (const c of (sf.cards || [])) {
              const cx = sf.x + c.ox + c.vx * tSec;
              const cy = sf.y + c.oy + c.vy * tSec + 42 * tSec * tSec;
              // Vệt sáng xanh bạc sau lá bài
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = fade * 0.55;
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 3.2 * c.scale;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(cx - c.vx * 0.055, cy - c.vy * 0.055);
              ctx.stroke();
              ctx.restore();
              // Thân lá bài xoay sắc nét
              ctx.save();
              ctx.globalAlpha = fade;
              ctx.translate(cx, cy);
              ctx.rotate(c.rot + c.spin * tSec);
              const w = 13 * c.scale, h = 19 * c.scale;
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 2.2);
              else ctx.rect(-w * 0.5, -h * 0.5, w, h);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = c.red ? '#dc2626' : '#0f172a';
              ctx.font = `900 ${Math.round(10 * c.scale)}px Georgia, serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(c.suit || '♠', 0, 0.5);
              ctx.restore();
            }
            ctx.restore();
          } else if (sf.kind === 'phantom_doves') {
            const tSec = sf.t || 0;
            const fade = prog < 0.15 ? (prog / 0.15) : Math.max(0, 1 - (prog - 0.15) / 0.85);
            ctx.save();
            // Lông vũ trắng bay lả tả
            for (const f of (sf.feathers || [])) {
              const fx0 = sf.x + f.ox + f.vx * tSec + Math.sin(tSec * 6 + f.phase) * 14;
              const fy0 = sf.y + f.oy + f.vy * tSec + 22 * tSec * tSec;
              ctx.save();
              ctx.globalAlpha = fade * 0.85;
              ctx.translate(fx0, fy0);
              ctx.rotate(Math.sin(tSec * 4 + f.phase) * 0.7);
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.ellipse(0, 0, f.size * 1.4, f.size * 0.45, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            // Đàn chim bồ câu trắng vỗ cánh mượt
            for (const d of (sf.doves || [])) {
              const dx = sf.x + d.ox + d.vx * tSec;
              const dy = sf.y + d.oy + d.vy * tSec + Math.sin(tSec * 7 + d.phase) * 10;
              const flap = Math.sin(tSec * 19 + d.phase);
              ctx.save();
              ctx.globalAlpha = fade;
              ctx.translate(dx, dy);
              ctx.scale((d.facing || 1) * d.scale, d.scale);
              // Ánh trăng dịu mờ quanh chim bồ câu (không tạo viền tròn cứng)
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const dg = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
              dg.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
              dg.addColorStop(1, 'rgba(224, 242, 254, 0)');
              ctx.fillStyle = dg;
              ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
              // Cánh sau
              ctx.fillStyle = '#e2e8f0';
              ctx.beginPath();
              ctx.moveTo(-2, -1);
              ctx.quadraticCurveTo(-12, -16 * flap - 6, -24, -10 * flap - 4);
              ctx.quadraticCurveTo(-11, -3 * flap + 2, -2, 2);
              ctx.closePath(); ctx.fill();
              // Thân & đuôi bồ câu trắng
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.ellipse(2, 0, 12, 4.8, -0.1, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(-8, 1); ctx.lineTo(-19, -3); ctx.lineTo(-17, 5); ctx.closePath();
              ctx.fill();
              // Đầu & mỏ nhỏ
              ctx.beginPath(); ctx.arc(12, -2.5, 4.2, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath(); ctx.moveTo(15.5, -2.5); ctx.lineTo(19, -1.5); ctx.lineTo(15.5, -0.5); ctx.closePath(); ctx.fill();
              // Cánh trước vỗ mạnh
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(1, -1);
              ctx.quadraticCurveTo(-8, -22 * flap - 5, -20, -18 * flap - 2);
              ctx.quadraticCurveTo(-6, -6 * flap + 4, 3, 2);
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          } else if (sf.kind === 'phantom_smoke') {
            const tSec = sf.t || 0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            ctx.save();
            for (const pf of (sf.puffs || [])) {
              const px = sf.x + pf.vx * tSec;
              const py = sf.y + pf.vy * tSec;
              const rr = pf.r * (0.65 + prog * 1.25);
              ctx.globalAlpha = fade * 0.78;
              ctx.fillStyle = pf.tint || '#ffffff';
              ctx.beginPath();
              ctx.arc(px, py, rr, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (sf.kind === 'phantom_magic_ring') {
            const fade = Math.max(0, 1 - prog);
            const r = (sf.radius || 78) * (0.6 + prog * 0.55);
            ctx.save();
            ctx.translate(sf.x, sf.y + 2);
            ctx.scale(1, 0.34);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade * 0.9;
            ctx.strokeStyle = sf.color || '#38bdf8';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
            // Ngôi sao 4 cánh xoay giữa vòng ảo thuật
            ctx.rotate((sf.t || 0) * 3.5);
            ctx.beginPath();
            for (let k = 0; k < 4; k++) {
              const a = k * (Math.PI / 2);
              ctx.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25);
              ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
            }
            ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'phantom_grapple') {
            const tSec = sf.t || 0;
            const extend = Math.min(1, tSec / 0.16);
            const fade = prog < 0.75 ? 1 : Math.max(0, (1 - prog) / 0.25);
            const dx = (sf.dir || 1) * 145 * extend;
            const dy = -480 * extend;
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(sf.x, sf.y);
            ctx.lineTo(sf.x + dx, sf.y + dy);
            ctx.stroke();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(sf.x, sf.y);
            ctx.lineTo(sf.x + dx, sf.y + dy);
            ctx.stroke();
            // Đầu móc bạc 3 ngạnh ở đỉnh dây
            const hx = sf.x + dx, hy = sf.y + dy;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(hx, hy - 12); ctx.lineTo(hx - 8, hy + 4); ctx.lineTo(hx + 8, hy + 4); ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'phantom_joker_shot') {
            const tSec = sf.t || 0;
            const fade = prog < 0.72 ? 1 : Math.max(0, (1 - prog) / 0.28);
            const curX = sf.x + (sf.vx || 680) * tSec;
            const curY = sf.y + Math.sin(tSec * 22) * 3;
            const d = sf.dir || 1;
            ctx.save();
            // 1. Luồng sáng tím-xanh bạc kéo dài sau quân bài JOKER
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade * 0.85;
            const tailX = curX - d * Math.min(220, 48 + tSec * 420);
            const trGrad = ctx.createLinearGradient(tailX, curY, curX, curY);
            trGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            trGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.72)');
            trGrad.addColorStop(1, 'rgba(224, 242, 254, 0.98)');
            ctx.strokeStyle = trGrad;
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(tailX, curY); ctx.lineTo(curX, curY); ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(curX - d * 95, curY); ctx.lineTo(curX, curY); ctx.stroke();
            ctx.restore();

            // 2. Quân bài JOKER cỡ lớn sáng rực tím-bạc-vàng
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.translate(curX, curY);
            ctx.rotate(d * (0.14 + tSec * 5.2));
            const cw = 26, ch = 36;
            // Hào quang quanh lá Joker
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const jGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
            jGlow.addColorStop(0, 'rgba(224, 242, 254, 0.82)');
            jGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.45)');
            jGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = jGlow;
            ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            // Thân lá bài Joker nền đen-tím hoàng gia viền bạc-vàng
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch, 4);
            else ctx.rect(-cw * 0.5, -ch * 0.5, cw, ch);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.0;
            ctx.strokeRect(-cw * 0.5 + 3, -ch * 0.5 + 3, cw - 6, ch - 6);
            // Mũ Hề 3 chỏm Joker màu vàng-tím ở giữa
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.moveTo(-7, 2); ctx.lineTo(-9, -7); ctx.lineTo(-3, -2); ctx.lineTo(0, -10);
            ctx.lineTo(3, -2); ctx.lineTo(9, -7); ctx.lineTo(7, 2); ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(-9, -7, 1.8, 0, Math.PI * 2); ctx.arc(0, -10, 2.0, 0, Math.PI * 2); ctx.arc(9, -7, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = '900 7px Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('JOKER', 0, 10);
            ctx.restore();
            ctx.restore();
          } else if (sf.kind === 'phantom_moon_crescent') {
            const d = sf.dir || 1;
            const r = (sf.radius || 94) * (0.85 + prog * 0.42);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(d, 1);
            ctx.globalCompositeOperation = 'lighter';
            // Trăng khuyết ánh bạc cắt ngang chiến trường
            ctx.fillStyle = `rgba(56, 189, 248, ${0.72 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r, -1.25, 1.25, false);
            ctx.arc(r * 0.24, 0, r * 0.72, 1.25, -1.25, true);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * fade})`;
            ctx.beginPath();
            ctx.arc(4, 0, r * 0.94, -1.1, 1.1, false);
            ctx.arc(r * 0.28, 0, r * 0.78, 1.1, -1.1, true);
            ctx.closePath();
            ctx.fill();
            // Ngôi sao lấp lánh 4 cánh dọc theo vầng trăng
            for (let k = 0; k < 4; k++) {
              const a = -0.8 + k * 0.55;
              const sx = Math.cos(a) * r * 0.95, sy = Math.sin(a) * r * 0.95;
              ctx.strokeStyle = `rgba(224, 242, 254, ${fade})`;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(sx - 6, sy); ctx.lineTo(sx + 6, sy);
              ctx.moveTo(sx, sy - 6); ctx.lineTo(sx, sy + 6);
              ctx.stroke();
            }
            ctx.restore();
          } else if (sf.kind === 'phantom_run_trail') {
            const tSec = sf.t || 0;
            const fade = Math.max(0, 1 - prog);
            const px = sf.x + (sf.vx || 0) * tSec;
            const py = sf.y + (sf.vy || 0) * tSec;
            ctx.save();
            ctx.globalAlpha = fade * 0.88;
            ctx.translate(px, py);
            ctx.rotate((sf.rot || 0) + tSec * 7.5);
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.0;
            ctx.fillRect(-5, -7, 10, 14);
            ctx.strokeRect(-5, -7, 10, 14);
            ctx.fillStyle = sf.red ? '#dc2626' : '#0f172a';
            ctx.font = 'bold 8px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(sf.suit || '♠', 0, 0.5);
            ctx.restore();
            // Lông vũ bồ câu trắng bay theo
            ctx.save();
            ctx.globalAlpha = fade * 0.78;
            ctx.translate(px - (sf.dir || 1) * 14, py - 12 + Math.sin(tSec * 9) * 5);
            ctx.rotate(Math.sin(tSec * 6) * 0.5);
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 2.0, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'oni_shadow_step') {
            const tSec = sf.t || 0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.3));
            ctx.save();
            // 1. Vết nứt tro tàn & vòng phong ấn hỏa ngục dưới chân
            ctx.save();
            ctx.translate(sf.x, sf.y + 2);
            ctx.scale(1, 0.34);
            ctx.globalAlpha = fade * 0.92;
            ctx.fillStyle = 'rgba(12, 5, 7, 0.72)';
            ctx.beginPath(); ctx.arc(0, 0, 42 + prog * 28, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3.6;
            ctx.beginPath(); ctx.arc(0, 0, 46 + prog * 36, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 0, 30 + prog * 24, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
            // 2. Luồng hắc khí & cột lửa than bốc lên tại điểm xuất phát
            ctx.save();
            ctx.globalAlpha = fade * 0.75;
            const darkPlume = ctx.createLinearGradient(sf.x, sf.y, sf.x, sf.y - 155);
            darkPlume.addColorStop(0, 'rgba(24, 10, 12, 0.88)');
            darkPlume.addColorStop(0.55, 'rgba(127, 29, 29, 0.45)');
            darkPlume.addColorStop(1, 'rgba(9, 5, 7, 0)');
            ctx.fillStyle = darkPlume;
            ctx.fillRect(sf.x - 28 * (1 - prog * 0.35), sf.y - 150, 56 * (1 - prog * 0.35), 152);
            ctx.globalCompositeOperation = 'lighter';
            const og = ctx.createLinearGradient(sf.x, sf.y, sf.x, sf.y - 135);
            og.addColorStop(0, 'rgba(249, 115, 22, 0.78)');
            og.addColorStop(0.5, 'rgba(220, 38, 38, 0.45)');
            og.addColorStop(1, 'rgba(9, 9, 11, 0)');
            ctx.fillStyle = og;
            ctx.fillRect(sf.x - 16 * (1 - prog * 0.35), sf.y - 130, 32 * (1 - prog * 0.35), 132);
            ctx.restore();
            // 3. Mặt nạ Dạ Xoa tàn ảnh mờ dần thành tro lửa
            ctx.save();
            ctx.globalAlpha = fade * 0.90;
            ctx.translate(sf.x, sf.y - 68 - tSec * 32);
            ctx.fillStyle = '#450a0a';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-24, -28, -14, -36); ctx.lineTo(-4, -13);
            ctx.moveTo(10, -10); ctx.quadraticCurveTo(24, -28, 14, -36); ctx.lineTo(4, -13);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.ellipse(-5.5, -2, 3.4, 1.6, 0.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(5.5, -2, 3.4, 1.6, -0.3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.restore();
          } else if (sf.kind === 'oni_cross_claw') {
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const snap = Math.min(1, prog * 3.4);
            ctx.save();
            // Ấn trận huyết ngục xoay dưới chân
            ctx.save();
            ctx.translate(sf.x, sf.y + 2);
            ctx.scale(1, 0.34);
            ctx.globalAlpha = fade * 0.92;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3.8;
            ctx.beginPath(); ctx.arc(0, 0, 72 * sc * snap, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.6;
            ctx.rotate((sf.t || 0) * 5.5);
            ctx.strokeRect(-44 * sc * snap, -44 * sc * snap, 88 * sc * snap, 88 * sc * snap);
            ctx.restore();
            // Hai vết xé hắc hỏa chữ X tương phản mạnh (viền đen than + lõi dung nham)
            ctx.save();
            ctx.translate(sf.x, sf.y - 64);
            ctx.scale((sf.dir || 1) * sc, sc);
            for (const sgn of [-1, 1]) {
              ctx.save();
              ctx.rotate(sgn * 0.62);
              for (const offset of [-14, 0, 14]) {
                const len = (100 + (offset === 0 ? 26 : 0)) * snap;
                ctx.fillStyle = `rgba(12, 6, 8, ${0.78 * fade})`;
                ctx.beginPath();
                ctx.moveTo(-len * 1.04, offset);
                ctx.quadraticCurveTo(0, offset - (offset === 0 ? 11 : 8), len * 1.04, offset);
                ctx.quadraticCurveTo(0, offset + (offset === 0 ? 11 : 8), -len * 1.04, offset);
                ctx.closePath();
                ctx.fill();
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = offset === 0 ? `rgba(254, 240, 138, ${fade})` : `rgba(234, 88, 12, ${0.90 * fade})`;
                ctx.beginPath();
                ctx.moveTo(-len, offset);
                ctx.quadraticCurveTo(0, offset - (offset === 0 ? 6.5 : 4.2), len, offset);
                ctx.quadraticCurveTo(0, offset + (offset === 0 ? 6.5 : 4.2), -len, offset);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
              ctx.restore();
            }
            ctx.restore();
            ctx.restore();
          } else if (sf.kind === 'oni_hell_wheel') {
            const r = (sf.radius || 98) * (0.72 + prog * 0.38);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.3));
            ctx.save();
            ctx.translate(sf.x, sf.y - 56);
            ctx.globalAlpha = fade;
            ctx.rotate((sf.t || 0) * 11 * (sf.dir || 1));
            // Vành khói đen tạo chiều sâu cho bánh xe lửa
            ctx.strokeStyle = 'rgba(15, 6, 8, 0.78)';
            ctx.lineWidth = 14;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.globalCompositeOperation = 'lighter';
            // Vòng Xích Hỏa Quỷ Luân 3 tầng nhiệt
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 7.2;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 4.0;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2); ctx.stroke();
            // 8 Lưỡi đao răng cưa hướng ra ngoài + nan hoa huyết diễm bên trong
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const cx = Math.cos(a), sy = Math.sin(a);
              ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#fef08a';
              ctx.beginPath();
              ctx.moveTo(cx * r * 0.86 - sy * 8, sy * r * 0.86 + cx * 8);
              ctx.lineTo(cx * (r + 26), sy * (r + 26));
              ctx.lineTo(cx * r * 0.86 + sy * 8, sy * r * 0.86 - cx * 8);
              ctx.closePath();
              ctx.fill();
              if (k % 2 === 0) {
                ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx * r * 0.74, sy * r * 0.74); ctx.stroke();
              }
            }
            ctx.restore();
          } else if (sf.kind === 'oni_infernal_slash') {
            // [J] / [Space+J] Vệt trảm hỏa ngục sắc lẹm: viền khói than + dải đỏ máu + lõi nóng trắng vàng
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sf.dir || 1, sf.flip ? -1 : 1);
            ctx.rotate(sf.angle || 0);
            const r = (sf.radius || 104) * (0.86 + prog * 0.28);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const sweepStart = -1.32 + prog * 0.38;
            const sweepEnd = 1.06;

            // 1. Vành tà khí than đen làm nổi rực lõi lửa
            ctx.fillStyle = `rgba(14, 7, 10, ${0.72 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.18, sweepStart - 0.08, sweepEnd + 0.04, false);
            ctx.arc(r * 0.14, r * 0.04, r * 0.62, sweepEnd + 0.04, sweepStart - 0.08, true);
            ctx.closePath();
            ctx.fill();

            // 2. Lớp lửa đỏ máu & dung nham cam phân cấp
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(185, 28, 28, ${0.84 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.11, sweepStart, sweepEnd, false);
            ctx.arc(r * 0.14, r * 0.04, r * 0.68, sweepEnd, sweepStart, true);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = `rgba(249, 115, 22, ${0.86 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.05, sweepStart + 0.12, sweepEnd, false);
            ctx.arc(r * 0.13, r * 0.03, r * 0.78, sweepEnd, sweepStart + 0.12, true);
            ctx.closePath();
            ctx.fill();

            // 3. Lõi lưỡi kiếm nóng trắng-vàng bén ngót
            ctx.fillStyle = `rgba(254, 249, 195, ${0.96 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.00, sweepStart + 0.22, sweepEnd, false);
            ctx.arc(r * 0.12, r * 0.02, r * 0.88, sweepEnd, sweepStart + 0.22, true);
            ctx.closePath();
            ctx.fill();

            // 4. Tia tàn lửa kéo dọc mép chém
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.85 * fade})`;
            ctx.lineWidth = sf.heavy ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.14, sweepStart + 0.34, sweepEnd + 0.06);
            ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'oni_abyssal_cleave') {
            // [J->J] / [Ulti] Chém bổ Kesa-giri hạng nặng xé nền hắc hỏa
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.4));
            const snap = Math.min(1, prog * 3.0);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale((sf.dir || 1) * sc, sc);

            // Vết cháy xém dưới mặt đất
            ctx.save();
            ctx.scale(1, 0.32);
            ctx.fillStyle = `rgba(10, 4, 6, ${0.65 * fade})`;
            ctx.beginPath(); ctx.ellipse(46, 0, 74 * snap, 28 * snap, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `rgba(234, 88, 12, ${0.85 * fade})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(116 * snap, 4); ctx.stroke();
            ctx.restore();

            // Đường chém chéo từ trên cao xuống đất
            ctx.translate(38, -62);
            ctx.rotate(0.72);
            ctx.fillStyle = `rgba(12, 6, 8, ${0.8 * fade})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 118 * snap, 18 * (1 - prog * 0.4), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(220, 38, 38, ${0.88 * fade})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 114 * snap, 11 * (1 - prog * 0.4), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(254, 240, 138, ${0.95 * fade})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, 108 * snap, 4.5 * (1 - prog * 0.3), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'oni_infernal_thrust') {
            // [K] Sóng xung kích cước đá thẳng nung chảy không khí
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const stretch = Math.min(1, prog * 2.8);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale((sf.dir || 1) * sc, sc);

            // Lõi nén khí đen-đỏ
            ctx.fillStyle = `rgba(15, 6, 8, ${0.65 * fade})`;
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(115 * stretch, -34 * stretch);
            ctx.lineTo(132 * stretch, 0);
            ctx.lineTo(115 * stretch, 34 * stretch);
            ctx.lineTo(0, 10);
            ctx.closePath();
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.92 * fade})`;
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.ellipse(34 + stretch * 62, 0, 14, 34 * stretch, 0, -1.25, 1.25);
            ctx.stroke();

            ctx.strokeStyle = `rgba(254, 240, 138, ${0.95 * fade})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(42 + stretch * 68, 0, 10, 22 * stretch, 0, -1.15, 1.15);
            ctx.stroke();

            ctx.fillStyle = `rgba(249, 115, 22, ${0.85 * fade})`;
            ctx.beginPath();
            ctx.ellipse(22 + stretch * 46, 0, 38 * stretch, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'oni_hellfire_sweep') {
            // [K->K] Vòng quét hỏa ngục 270 độ + tro tàn sát mặt đất
            const r = (sf.radius || 116) * (0.78 + prog * 0.34);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.3));
            ctx.save();
            ctx.translate(sf.x, sf.y - 44);
            ctx.scale(sf.dir || 1, 0.56);
            ctx.rotate(prog * 1.4);

            ctx.strokeStyle = `rgba(12, 5, 7, ${0.78 * fade})`;
            ctx.lineWidth = 24;
            ctx.beginPath(); ctx.arc(0, 0, r, -2.2, 2.2); ctx.stroke();

            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(220, 38, 38, ${0.90 * fade})`;
            ctx.lineWidth = 14;
            ctx.beginPath(); ctx.arc(0, 0, r, -2.05, 2.05); ctx.stroke();

            ctx.strokeStyle = `rgba(249, 115, 22, ${0.92 * fade})`;
            ctx.lineWidth = 7.5;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.96, -1.9, 1.9); ctx.stroke();

            ctx.strokeStyle = `rgba(254, 249, 195, ${0.95 * fade})`;
            ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.92, -1.7, 1.7); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'oni_guard_breaker') {
            // [S+J] Đòn phá thủ thúc chuôi kiếm + nổ ấn quỷ gọn gàng đầy uy lực
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const expand = Math.min(1, prog * 2.6);
            ctx.save();
            ctx.translate(sf.x + (sf.dir || 1) * 28, sf.y);
            ctx.scale(sc, sc);

            ctx.fillStyle = `rgba(10, 4, 6, ${0.75 * fade})`;
            ctx.beginPath(); ctx.arc(0, 0, 42 * expand, 0, Math.PI * 2); ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(220, 38, 38, ${0.94 * fade})`;
            ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.arc(0, 0, 48 * expand, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = `rgba(254, 240, 138, ${0.96 * fade})`;
            ctx.lineWidth = 2.4;
            ctx.rotate(prog * 2.2);
            ctx.strokeRect(-26 * expand, -26 * expand, 52 * expand, 52 * expand);

            // 6 tia nứt xung kích tỏa ra từ điểm phá giáp
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2;
              ctx.strokeStyle = k % 2 === 0 ? `rgba(249, 115, 22, ${fade})` : `rgba(254, 249, 195, ${fade})`;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 18 * expand, Math.sin(a) * 18 * expand);
              ctx.lineTo(Math.cos(a) * 62 * expand, Math.sin(a) * 62 * expand);
              ctx.stroke();
            }
            ctx.restore();
          } else if (sf.kind === 'oni_sky_rend') {
            // [W+K] Bổ dọc từ không trung chẻ đôi mặt đất bằng hỏa diễm dung nham
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const snap = Math.min(1, prog * 3.0);
            ctx.save();
            ctx.translate(sf.x + (sf.dir || 1) * 34, sf.y);
            ctx.scale((sf.dir || 1) * sc, sc);

            // Miệng nứt dung nham tại điểm tiếp đất
            ctx.save();
            ctx.scale(1, 0.34);
            ctx.fillStyle = `rgba(10, 4, 6, ${0.82 * fade})`;
            ctx.beginPath(); ctx.arc(0, 0, 62 * snap, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `rgba(249, 115, 22, ${0.95 * fade})`;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();

            // Lưỡi trảm đứng giáng từ trên cao xuống đất
            ctx.fillStyle = `rgba(14, 6, 8, ${0.78 * fade})`;
            ctx.beginPath();
            ctx.moveTo(-16, -185 * snap);
            ctx.quadraticCurveTo(28, -95, 14, 4);
            ctx.quadraticCurveTo(-24, -85, -16, -185 * snap);
            ctx.closePath();
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            const sg = ctx.createLinearGradient(0, 6, 0, -195 * snap);
            sg.addColorStop(0, `rgba(254, 240, 138, ${0.96 * fade})`);
            sg.addColorStop(0.45, `rgba(234, 88, 12, ${0.90 * fade})`);
            sg.addColorStop(1, `rgba(185, 28, 28, ${0.15 * fade})`);
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(-6, -185 * snap);
            ctx.quadraticCurveTo(18, -92, 6, 4);
            ctx.quadraticCurveTo(-12, -88, -6, -185 * snap);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'oni_hell_gate_summon') {
            // [W+U] Triệu Hồi Ấn Địa Ngục: Vòng phong ấn nứt dung nham & cột lửa triệu hồi Ngạ Quỷ
            const fade = Math.max(0, 1 - Math.pow(prog, 1.45));
            const open = Math.min(1, prog * 3.2);
            const sx = sf.x + (sf.dir || 1) * 40;
            ctx.save();
            // 1. Vòng tròn triệu hồi nứt sáng dưới nền đất
            ctx.save();
            ctx.translate(sx, sf.y + 3);
            ctx.scale(1, 0.34);
            ctx.globalAlpha = fade;
            ctx.fillStyle = 'rgba(12, 4, 6, 0.84)';
            ctx.beginPath(); ctx.arc(0, 0, 58 * open, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3.8;
            ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.6;
            ctx.rotate(prog * 4.5);
            ctx.strokeRect(-34 * open, -34 * open, 68 * open, 68 * open);
            ctx.restore();

            // 2. Cột lửa triệu hồi bốc thẳng lên rồi tan
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade * 0.78;
            const colH = 175 * open;
            const pg = ctx.createLinearGradient(sx, sf.y, sx, sf.y - colH);
            pg.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
            pg.addColorStop(0.35, 'rgba(234, 88, 12, 0.65)');
            pg.addColorStop(0.75, 'rgba(185, 28, 28, 0.32)');
            pg.addColorStop(1, 'rgba(15, 5, 8, 0)');
            ctx.fillStyle = pg;
            ctx.fillRect(sx - 26 * (1 - prog * 0.35), sf.y - colH, 52 * (1 - prog * 0.35), colH);
            ctx.restore();
            ctx.restore();
          } else if (sf.kind === 'cyber_laser_whip') {
            const d = sf.dir || 1;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const reach = (sf.len || 148) * Math.min(1, prog * 3.1);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(d, 1);
            ctx.rotate(sf.angle || 0);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            // Sóng plasma điện cyan & magenta gợn theo đường roi
            for (const [lw, col, amp] of [[9, sf.accent || '#d946ef', 12], [4.5, sf.color || '#00f5ff', 8], [2, '#fef08a', 4]]) {
              ctx.strokeStyle = col;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              for (let s = 1; s <= 5; s++) {
                const sx = (reach / 5) * s;
                const sy = Math.sin(s * 2.1 + (sf.t || 0) * 32) * amp * (1 - s / 7);
                ctx.lineTo(sx, sy);
              }
              ctx.stroke();
            }
            // Mũi móc laser vàng ở đầu roi
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(reach + 6, 0, 10, -0.8, 1.8);
            ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'cyber_plasma_arc') {
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const r = (sf.radius || 115) * (0.88 + prog * 0.28);
            const s0 = -1.32 + prog * 0.40, s1 = 1.08;
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sf.dir || 1, sf.flip ? -1 : 1);
            ctx.rotate(sf.angle || 0);
            // Viền hắc diện thạch tối làm nổi neon
            ctx.fillStyle = `rgba(4, 7, 20, ${0.72 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.16, s0 - 0.06, s1 + 0.04, false);
            ctx.arc(r * 0.14, 0, r * 0.64, s1 + 0.04, s0 - 0.06, true);
            ctx.closePath();
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(217, 70, 239, ${0.78 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.10, s0, s1, false);
            ctx.arc(r * 0.14, 0, r * 0.72, s1, s0, true);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = `rgba(0, 245, 255, ${0.90 * fade})`;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.03, s0 + 0.14, s1, false);
            ctx.arc(r * 0.12, 0, r * 0.84, s1, s0 + 0.14, true);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 * fade})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.06, s0 + 0.25, s1 + 0.05); ctx.stroke();
            // Thanh glitch RGB ngang
            ctx.fillStyle = `rgba(0, 245, 255, ${0.75 * fade})`;
            ctx.fillRect(r * 0.45, -18, 36, 3);
            ctx.fillStyle = `rgba(217, 70, 239, ${0.75 * fade})`;
            ctx.fillRect(r * 0.55, 14, 30, 3);
            ctx.restore();
          } else if (sf.kind === 'cyber_emp_kick') {
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const reach = Math.min(1, prog * 2.9);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale((sf.dir || 1) * sc, sc);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            // Nón sóng xung kích EMP lục giác
            ctx.strokeStyle = '#00f5ff';
            ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.ellipse(28 + reach * 74, 0, 14, 34 * reach, 0, -1.25, 1.25); ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.ellipse(42 + reach * 82, 0, 10, 22 * reach, 0, -1.1, 1.1); ctx.stroke();
            // Lục giác năng lượng phóng về trước
            ctx.strokeStyle = '#d946ef';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            const hx = 48 + reach * 48, hr = 18 * reach;
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2;
              const px = hx + Math.cos(a) * hr * 0.55, py = Math.sin(a) * hr;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'cyber_holo_ring') {
            const r = (sf.radius || 128) * (0.68 + prog * 0.36);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            ctx.save();
            ctx.translate(sf.x, sf.y + 2);
            ctx.scale(1, 0.36);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 4.2;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#d946ef'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
            ctx.rotate((sf.t || 0) * 6.5);
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
            ctx.strokeRect(-r * 0.52, -r * 0.52, r * 1.04, r * 1.04);
            // Vòng Thái Cực số giữa tâm
            ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'cyber_data_pillar') {
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const open = Math.min(1, prog * 3.1);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sc, sc);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            const h = 230 * open;
            const pg = ctx.createLinearGradient(0, 0, 0, -h);
            pg.addColorStop(0, 'rgba(250, 204, 21, 0.92)');
            pg.addColorStop(0.35, 'rgba(0, 245, 255, 0.78)');
            pg.addColorStop(0.75, 'rgba(217, 70, 239, 0.42)');
            pg.addColorStop(1, 'rgba(0, 245, 255, 0)');
            ctx.fillStyle = pg;
            ctx.fillRect(-26 * (1 - prog * 0.4), -h, 52 * (1 - prog * 0.4), h);
            for (let k = 0; k < 3; k++) {
              ctx.save();
              ctx.translate(0, -35 - k * 54 * open);
              ctx.scale(1, 0.32);
              ctx.strokeStyle = k === 1 ? '#facc15' : '#00f5ff';
              ctx.lineWidth = 3;
              ctx.beginPath(); ctx.arc(0, 0, (44 - k * 7) * open, 0, Math.PI * 2); ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          } else if (sf.kind === 'cyber_glitch_burst') {
            const sc = sf.scale || 1.0;
            const fade = Math.max(0, 1 - Math.pow(prog, 1.35));
            const ex = Math.min(1, prog * 2.8);
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.scale(sc, sc);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(0, 0, 56 * ex, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#d946ef'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(4, -2, 42 * ex, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#facc15';
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2 + prog * 1.4;
              const rx = Math.cos(a) * 58 * ex, ry = Math.sin(a) * 58 * ex;
              ctx.fillRect(rx - 7, ry - 2, 14, 4);
            }
            ctx.restore();
          } else if (sf.kind === 'cyber_glitch_step') {
            const fade = Math.max(0, 1 - Math.pow(prog, 1.3));
            ctx.save();
            ctx.translate(sf.x, sf.y);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            // Đế lục giác neon + đường glitch RGB cắt ngang bóng người wireframe
            ctx.save();
            ctx.scale(1, 0.34);
            ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 0, 44 + prog * 28, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
            ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 2.4;
            ctx.strokeRect(-14, -108, 28, 102);
            ctx.fillStyle = 'rgba(217, 70, 239, 0.72)';
            for (let b = 0; b < 5; b++) {
              ctx.fillRect(-34 + ((b % 2) * 14), -22 - b * 20, 54, 4);
            }
            ctx.restore();
          } else if (sf.kind === 'cyber_bagua_matrix') {
            const r = sf.radius || 235;
            const fade = prog < 0.14 ? (prog / 0.14) : (prog < 0.82 ? 1 : Math.max(0, (1 - prog) / 0.18));
            ctx.save();
            ctx.translate(sf.x, sf.y + 4);
            ctx.scale(1, 0.34);
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            ctx.rotate((sf.t || 0) * 1.6);
            ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#d946ef'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const px = Math.cos(a) * r * 0.92, py = Math.sin(a) * r * 0.92;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              ctx.moveTo(Math.cos(a) * r * 0.80, Math.sin(a) * r * 0.80);
              ctx.lineTo(Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04);
            }
            ctx.closePath(); ctx.stroke();
            // Lõi Âm Dương Hologram
            ctx.fillStyle = 'rgba(0, 245, 255, 0.35)';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.36, -Math.PI / 2, Math.PI / 2); ctx.fill();
            ctx.fillStyle = 'rgba(217, 70, 239, 0.35)';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.36, Math.PI / 2, Math.PI * 1.5); ctx.fill();
            ctx.restore();
          } else if (sf.kind === 'cyber_mecha_leviathan') {
            // [I Ulti] Cơ Giáp Cá Vạn Cân khổng lồ phóng vút lên từ mặt trận số!
            const d = sf.dir || 1;
            const emerge = Math.min(1, prog * 2.4);
            const ease = 1 - Math.pow(1 - emerge, 3);
            const fade = prog < 0.72 ? 1 : Math.max(0, (1 - prog) / 0.28);
            ctx.save();
            ctx.translate(sf.x, sf.y + 18 - ease * 145);
            ctx.scale(d, 1);
            ctx.globalAlpha = fade;
            // Thân Cơ Giáp Thủy Quái obsidian-lam + lõi năng lượng tím + vây vàng laser
            ctx.fillStyle = 'rgba(8, 14, 34, 0.94)';
            ctx.strokeStyle = '#00f5ff';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-64, 72);
            ctx.quadraticCurveTo(-82, -26, -24, -108);
            ctx.lineTo(14, -142);
            ctx.lineTo(74, -84);
            ctx.quadraticCurveTo(56, 12, 34, 72);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.globalCompositeOperation = 'lighter';
            // Đường mạch giáp neon Cyan, Vây lưng Magenta & Mắt Laser Vàng
            ctx.strokeStyle = '#d946ef'; ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-76, -12); ctx.lineTo(-108, -46); ctx.lineTo(-42, -58);
            ctx.moveTo(46, -34); ctx.lineTo(102, -56); ctx.lineTo(54, 14);
            ctx.stroke();

            ctx.fillStyle = '#00f5ff';
            ctx.beginPath(); ctx.arc(10, -40, 18, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.ellipse(26, -88, 12, 5, -0.35, 0, Math.PI * 2); ctx.fill();
            // Râu rồng năng lượng vàng
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(52, -72); ctx.quadraticCurveTo(106, -98, 122, -62);
            ctx.moveTo(-18, -94); ctx.quadraticCurveTo(-72, -132, -94, -92);
            ctx.stroke();
            ctx.restore();
          } else if (sf.kind === 'cyber_victory_koi') {
            // [Victory Emote] Song Ngư Cyber-Koi Hologram uốn lượn quanh Cyber Ngư Đế
            const fade = prog < 0.14 ? (prog / 0.14) : (prog < 0.80 ? 1 : Math.max(0, (1 - prog) / 0.20));
            const spin = (sf.t || 0) * 3.1;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = fade;
            for (const idx of [0, 1]) {
              const ang = spin + idx * Math.PI;
              const kx = sf.x + Math.cos(ang) * 76;
              const ky = (sf.y || 580) - 96 + Math.sin(ang * 1.4) * 32;
              const faceDir = Math.sin(ang) >= 0 ? -1 : 1;
              ctx.save();
              ctx.translate(kx, ky);
              ctx.scale(faceDir, 1);
              ctx.rotate(-0.22);
              const col = idx === 0 ? '#00f5ff' : '#d946ef';
              ctx.fillStyle = idx === 0 ? 'rgba(0, 245, 255, 0.38)' : 'rgba(217, 70, 239, 0.38)';
              ctx.strokeStyle = col;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(-26, 0);
              ctx.quadraticCurveTo(0, -18, 28, -2);
              ctx.quadraticCurveTo(0, 16, -26, 0);
              ctx.fill(); ctx.stroke();
              // Đuôi cá holo phát sáng vàng-lam
              ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(-24, 0); ctx.lineTo(-42, -14);
              ctx.moveTo(-24, 0); ctx.lineTo(-40, 13);
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          } else if (sf.kind === 'namcheo_v2_jaw') {
            const d = sf.dir || 1;
            const sc = sf.scale || 1.0;
            const snap = prog < 0.25 ? (0.55 + (prog / 0.25) * 0.55) : (1.10 - (prog - 0.25) * 0.18);
            const fade = Math.max(0, 1 - Math.pow(prog, 1.45));
            const spr = this._getEffectSprite('namcheo_v2_jaw', 'assets/images/effects/namcheo_v2_jaw.png');
            ctx.save();
            ctx.translate(sf.x + d * prog * 28, sf.y);
            ctx.scale(d * sc * snap, sc * snap);
            ctx.rotate(sf.angle || 0);
            ctx.globalAlpha = fade;
            if (spr) {
              ctx.drawImage(spr, -88, -88, 176, 176);
            } else {
              ctx.fillStyle = '#10b981';
              ctx.beginPath();
              ctx.arc(0, 0, 48, -0.9, 0.9);
              ctx.fill();
            }
            ctx.restore();
          } else if (sf.kind === 'namcheo_v2_croc_charge') {
            const tSec = sf.t || 0;
            const d = sf.dir || 1;
            const sc = sf.scale || 1.05;
            const fade = prog < 0.14 ? (prog / 0.14) : (prog < 0.78 ? 1 : Math.max(0, (1 - prog) / 0.22));
            const cx = sf.x + (sf.vx || 0) * tSec;
            const cy = sf.y + Math.sin(tSec * 14) * 5;
            const spr = this._getEffectSprite('namcheo_v2_croc5', 'assets/images/effects/namcheo_v2_croc5.png');
            ctx.save();
            ctx.translate(cx, cy - 34 * sc);
            ctx.scale(d * sc, sc);
            ctx.globalAlpha = fade;
            if (spr) {
              ctx.drawImage(spr, -155, -78, 310, 156);
            } else {
              ctx.fillStyle = '#059669';
              ctx.fillRect(-110, -40, 220, 75);
            }
            ctx.restore();
          } else if (sf.kind === 'namcheo_v2_croc_pack') {
            const tSec = sf.t || 0;
            const d = sf.dir || 1;
            const fade = prog < 0.14 ? (prog / 0.14) : (prog < 0.80 ? 1 : Math.max(0, (1 - prog) / 0.20));
            const cx = sf.x + (sf.vx || 0) * tSec;
            const cy = sf.y - 78 + Math.sin(tSec * 11) * 6;
            const spr = this._getEffectSprite('namcheo_v2_croc_pack', 'assets/images/effects/namcheo_v2_croc_pack.png');
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(d, 1);
            ctx.globalAlpha = fade * 0.94;
            if (spr) {
              ctx.drawImage(spr, -210, -108, 420, 216);
            } else {
              ctx.fillStyle = '#0d9488';
              ctx.fillRect(-150, -65, 300, 130);
            }
            ctx.restore();
          } else if (sf.kind === 'namcheo_v2_tsunami') {
            const tSec = sf.t || 0;
            const d = sf.dir || 1;
            const fade = prog < 0.14 ? (prog / 0.14) : (prog < 0.78 ? 1 : Math.max(0, (1 - prog) / 0.22));
            const cx = sf.x + (sf.vx || 0) * tSec;
            const cy = sf.y - 102 + Math.sin(tSec * 12) * 5;
            const spr = this._getEffectSprite('namcheo_v2_tsunami', 'assets/images/effects/namcheo_v2_tsunami.png');
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(d, 1);
            ctx.globalAlpha = fade * 0.95;
            if (spr) {
              ctx.drawImage(spr, -250, -135, 500, 270);
            } else {
              ctx.fillStyle = '#06b6d4';
              ctx.beginPath();
              ctx.arc(0, 0, 130, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (sf.kind === 'namcheo_v2_sea_splash') {
            const fade = prog < 0.12 ? (prog / 0.12) : (prog < 0.76 ? 1 : Math.max(0, (1 - prog) / 0.24));
            const diveImpact = Math.max(0, Math.min(1, (prog - 0.42) / 0.18));
            const waveW = 360 + prog * 180;
            ctx.save();
            ctx.globalAlpha = fade;
            const seaGrad = ctx.createLinearGradient(sf.x, sf.y - 26, sf.x, sf.y + 42);
            seaGrad.addColorStop(0, 'rgba(20, 184, 166, 0.72)');
            seaGrad.addColorStop(0.55, 'rgba(6, 78, 59, 0.88)');
            seaGrad.addColorStop(1, 'rgba(2, 44, 34, 0)');
            ctx.fillStyle = seaGrad;
            ctx.beginPath();
            ctx.ellipse(sf.x + (sf.dir || 1) * 56, sf.y + 8, waveW * 0.56, 36 + diveImpact * 14, 0, 0, Math.PI * 2);
            ctx.fill();
            for (let k = 0; k < 3; k++) {
              const r = (48 + k * 42) * (0.4 + prog * 0.95);
              ctx.strokeStyle = k === 0 ? `rgba(204, 251, 241, ${0.88 * fade})` : `rgba(45, 212, 191, ${0.65 * fade})`;
              ctx.lineWidth = Math.max(1.5, 4 - k);
              ctx.beginPath();
              ctx.ellipse(sf.x + (sf.dir || 1) * 58, sf.y + 6, r, r * 0.28, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (diveImpact > 0.05) {
              const sprT = this._getEffectSprite('namcheo_v2_tsunami', 'assets/images/effects/namcheo_v2_tsunami.png');
              if (sprT) {
                ctx.save();
                ctx.translate(sf.x + (sf.dir || 1) * 62, sf.y - 54 * diveImpact);
                ctx.scale((sf.dir || 1) * (0.62 + diveImpact * 0.25), 0.62 + diveImpact * 0.25);
                ctx.globalAlpha = fade * (1 - Math.max(0, (prog - 0.72) / 0.28)) * 0.82;
                ctx.drawImage(sprT, -160, -86, 320, 172);
                ctx.restore();
              }
            }
            ctx.restore();
          } else if (sf.kind === 'victory_aura') {
            const fade = Math.max(0, 1 - prog);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha *= fade;
            const grad = ctx.createLinearGradient(sf.x, sf.y + 8, sf.x, sf.y - 230);
            grad.addColorStop(0, sf.color || '#facc15');
            grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(sf.x - 36 * (1 - prog * 0.3), sf.y - 220, 72 * (1 - prog * 0.3), 224);
            ctx.restore();
          }
          ctx.restore();
      }
    }

    for (const ds of this.dimensionalSlashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ds.alpha));
      ctx.translate(ds.x, ds.y);
      ctx.rotate(ds.angle);
      const half = ds.length * 0.5;

      if (ds.darkCore) {
        // Vệt cắt Đen tuyền sắc lẹm dưới source-over để nổi bật rực rỡ bên cạnh viền Tím
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#05030a';
        ctx.beginPath();
        ctx.moveTo(-half, 0);
        ctx.quadraticCurveTo(0, -(ds.width * 1.15), half, 0);
        ctx.quadraticCurveTo(0, ds.width * 1.15, -half, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#09090d';
        ctx.lineWidth = ds.width * 1.35;
        ctx.beginPath();
        ctx.moveTo(-half, 0);
        ctx.lineTo(half, 0);
        ctx.stroke();

        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = ds.color || '#9333ea';
        ctx.lineWidth = ds.width * 0.85;
        ctx.beginPath();
        ctx.moveTo(-half * 0.96, -ds.width * 0.42);
        ctx.quadraticCurveTo(0, -ds.width * 0.92, half * 0.96, -ds.width * 0.25);
        ctx.moveTo(-half * 0.96, ds.width * 0.42);
        ctx.quadraticCurveTo(0, ds.width * 0.92, half * 0.96, ds.width * 0.25);
        ctx.stroke();

        ctx.strokeStyle = ds.coreColor || '#e9d5ff';
        ctx.lineWidth = Math.max(1.5, ds.width * 0.25);
        ctx.beginPath();
        ctx.moveTo(-half * 0.72, 0);
        ctx.lineTo(half * 0.72, 0);
        ctx.stroke();

        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        continue;
      }

      ctx.globalCompositeOperation = 'lighter';

      // Hào quang cắt
      ctx.strokeStyle = ds.color;
      ctx.lineWidth = ds.width;
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();

      // Lõi trắng sắc bén
      ctx.strokeStyle = ds.coreColor || '#ffffff';
      ctx.lineWidth = ds.width * 0.4;
      ctx.stroke();

      // Kim cương băng tại tâm
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 7. Nón sóng âm (Sonic Boom Cones)
    for (const sc of this.sonicCones) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, sc.alpha));
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = sc.color;
      ctx.lineWidth = 3.5;
      ctx.translate(sc.x, sc.y);
      ctx.scale(sc.facing, 0.45);
      ctx.beginPath();
      ctx.arc(0, 0, sc.size, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Hạt hiệu ứng (Particles - vẽ streak khi di chuyển nhanh)
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      const spd = Math.hypot(p.vx, p.vy);
      if (p.isStreak || spd > 2.5) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.8, p.size * 0.75);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 9. Ngôi sao va chạm Comic Arcade (Impact Starbursts)
    for (const st of this.impactStars) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, Math.min(1, st.alpha));
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rotation);
      const r = st.size * (1 - (st.life / st.maxLife) * 0.25);

      // Cánh sao nhọn 4 cạnh
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r * 0.2, 0);
      ctx.lineTo(r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r * 0.2);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, -r * 0.2, 0);
      ctx.lineTo(-r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r * 0.2);
      ctx.closePath();
      ctx.fill();

      // Tâm trắng lóe sáng
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Sóng chấn động (Shockwaves)
    for (const s of this.shockwaves) {
      if (!s || s.radius <= 0) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, s.alpha));
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth || 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 10b. Hình học Kỹ năng Đặc trưng theo Từng Nhân Vật (Mandalas, Seals, Phoenix Wings, Gunfire, Vortex, Shards)
    for (const sp of this.skillProps) {
      const al = Math.max(0, Math.min(1, sp.alpha));
      ctx.save();
      ctx.globalAlpha = al;
      ctx.translate(sp.x, sp.y);

      if (sp.kind === 'frost_mandala') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, sp.radius * 0.72, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * sp.radius, Math.sin(a) * sp.radius);
          ctx.lineTo(Math.cos(a + Math.PI * 2 / 3) * sp.radius, Math.sin(a + Math.PI * 2 / 3) * sp.radius);
          ctx.stroke();
          ctx.fillStyle = sp.accent;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * sp.radius * 0.86, Math.sin(a) * sp.radius * 0.86, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sp.kind === 'imperial_seal') {
        ctx.scale(1, 0.42);
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.accent;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius * 0.74, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * sp.radius, Math.sin(a) * sp.radius);
          ctx.lineTo(Math.cos(a + Math.PI / 2) * sp.radius, Math.sin(a + Math.PI / 2) * sp.radius);
          ctx.stroke();
        }
      } else if (sp.kind === 'orbital_pillar') {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(-sp.radius, 0, sp.radius, 0);
        g.addColorStop(0, 'rgba(244,63,94,0)');
        g.addColorStop(0.35, sp.color);
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(0.65, sp.color);
        g.addColorStop(1, 'rgba(244,63,94,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-sp.radius, -420, sp.radius * 2, 420);
      } else if (sp.kind === 'hex_lock' || sp.kind === 'hex_burst') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = sp.kind === 'hex_lock' ? 2.6 : 3.2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const vx = Math.cos(a) * sp.radius, vy = Math.sin(a) * sp.radius;
          if (k === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = sp.accent; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius * 0.56, 0, Math.PI * 2); ctx.stroke();
      } else if (sp.kind === 'muzzle') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir, 1);
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sp.radius, -sp.radius * 0.34);
        ctx.lineTo(sp.radius * 0.62, 0);
        ctx.lineTo(sp.radius * 1.15, sp.radius * 0.04);
        ctx.lineTo(sp.radius * 0.6, 0);
        ctx.lineTo(sp.radius * 0.9, sp.radius * 0.34);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(10, 0, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (sp.kind === 'shell') {
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.fillRect(-4, -1.6, 8, 3.2);
        ctx.fillStyle = sp.accent;
        ctx.fillRect(-1, -1.2, 4, 1.4);
      } else if (sp.kind === 'note') {
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.fillRect(-6, -3.5, 12, 7);
        ctx.strokeStyle = sp.accent; ctx.lineWidth = 1;
        ctx.strokeRect(-6, -3.5, 12, 7);
      } else if (sp.kind === 'wind_vortex') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        for (let r = 0; r < 3; r++) {
          ctx.strokeStyle = r === 0 ? sp.accent : sp.color;
          ctx.lineWidth = 3.2 - r * 0.7;
          ctx.beginPath();
          ctx.arc(0, 0, sp.radius * (0.45 + r * 0.26), r * 1.4, r * 1.4 + Math.PI * 1.35);
          ctx.stroke();
        }
      } else if (sp.kind === 'phoenix_wings') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir, 1);
        for (const sign of [-1, 1]) {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-sp.radius * 0.65, -sp.radius * 0.55 * sign, -sp.radius * 1.15, -sp.radius * 0.15 * sign);
          ctx.stroke();
          ctx.strokeStyle = sp.accent; ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.quadraticCurveTo(-sp.radius * 0.55, -sp.radius * 0.35 * sign, -sp.radius * 0.9, -sp.radius * 0.08 * sign);
          ctx.stroke();
        }
      } else if (sp.kind === 'sacred_dome') {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, sp.radius * 0.25, 0, 0, sp.radius);
        g.addColorStop(0, 'rgba(254,240,138,0.08)');
        g.addColorStop(0.75, 'rgba(249,115,22,0.42)');
        g.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius, Math.PI, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = sp.accent; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius, Math.PI, Math.PI * 2); ctx.stroke();
      } else if (sp.kind === 'lotus') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color; ctx.lineWidth = 2.6;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * sp.radius * 0.45, Math.sin(a) * sp.radius * 0.45, sp.radius * 0.45, sp.radius * 0.16, a, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = sp.accent; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, sp.radius * 0.52, 0, Math.PI * 2); ctx.stroke();
      } else if (sp.kind === 'rock' || sp.kind === 'ice_shard') {
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.moveTo(sp.radius, 0);
        ctx.lineTo(-sp.radius * 0.6, -sp.radius * 0.55);
        ctx.lineTo(-sp.radius * 0.9, sp.radius * 0.35);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = sp.accent; ctx.lineWidth = 1.2; ctx.stroke();
      } else if (sp.kind === 'shuriken') {
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * sp.radius, Math.sin(a) * sp.radius);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * sp.radius * 0.3, Math.sin(a + Math.PI / 4) * sp.radius * 0.3);
        }
        ctx.closePath(); ctx.fill();
      } else if (sp.kind === 'croc_bite') {
        const sc = sp.scale || 1.0;
        const prog = Math.max(0, Math.min(1, 1 - (sp.life / (sp.maxLife || 0.56))));
        const rise = prog < 0.45 ? (1 - Math.pow(1 - prog / 0.45, 2)) : 1;
        const crocLower = this._getEffectSprite('croc_lower', 'assets/images/effects/croc_body_lower.png');
        const crocUpper = this._getEffectSprite('croc_upper', 'assets/images/effects/croc_upper_jaw.png');

        if (crocLower && crocUpper) {
          ctx.save();
          ctx.scale(sp.dir || 1, 1);

          // Vòng xoáy sóng nước dưới mặt đất khi cá sấu trồi lên
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(2 * sc, 22 * sc, 46 * sc, 10 * sc, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Trồi lên từ dưới mặt nước sân khấu, mở rộng hàm rồi sập chặt tạo xung kích cắn
          const size = 198 * sc;
          ctx.beginPath();
          ctx.rect(-size, -260 * sc, size * 2, 278 * sc);
          ctx.clip();

          const drawX = -size * 0.58;
          const drawY = (18 - rise * 176) * sc;
          const hx = drawX + 0.5908 * size;
          const hy = drawY + 0.3281 * size;

          // Góc mở/ngậm khớp hàm trên (Canvas: âm = ngẩng mở to, dương = sập xuống ngoạm khít hàm dưới)
          const jawAngle = prog < 0.46
            ? -0.15 + prog * 0.12
            : Math.min(0.56, -0.095 + (prog - 0.46) * 2.95);

          ctx.drawImage(crocLower, drawX, drawY, size, size);
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(jawAngle);
          ctx.drawImage(crocUpper, -0.5908 * size, -0.3281 * size, size, size);
          ctx.restore();

          // Tia chớp đỏ-vàng lúc hai hàm ngậm chặt cắn mục tiêu
          if (prog >= 0.46 && prog <= 0.78) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.arc(hx + 34 * sc, hy + 8 * sc, 26 * sc, -0.9, 0.9);
            ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(hx + 34 * sc, hy + 8 * sc, 17 * sc, -1.2, 1.2);
            ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
          continue;
        }

        const jawY = (20 - rise * 82) * sc;
        const jawOpen = prog < 0.46
          ? (0.64 - prog * 0.35)
          : Math.max(0.03, 0.44 - (prog - 0.46) * 2.2);

        // Cột nước & xoáy sông đỏ-ngọc dâng lên từ mặt đất
        ctx.save();
        ctx.scale(sp.dir || 1, 1);
        const wGrad = ctx.createLinearGradient(0, 26 * sc, 0, jawY - 14 * sc);
        wGrad.addColorStop(0, 'rgba(14, 165, 233, 0.72)');
        wGrad.addColorStop(0.55, 'rgba(20, 184, 166, 0.50)');
        wGrad.addColorStop(1, 'rgba(239, 68, 68, 0.28)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(-40 * sc, 26 * sc);
        ctx.quadraticCurveTo(-20 * sc, jawY * 0.5, -24 * sc, jawY + 12 * sc);
        ctx.lineTo(30 * sc, jawY + 12 * sc);
        ctx.quadraticCurveTo(24 * sc, jawY * 0.5, 42 * sc, 26 * sc);
        ctx.closePath();
        ctx.fill();

        // Vòng xoáy chân cột nước dưới mặt đất
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(2 * sc, 22 * sc, 42 * sc, 9 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Đầu Cá Sấu Đỏ Mũi lao chéo từ dưới lên đớp mồi
        ctx.translate(0, jawY);
        ctx.rotate(-Math.PI * 0.44);

        // Hào quang đỏ-ngọc quanh đầu cá sấu
        const headAura = ctx.createRadialGradient(22 * sc, 0, 6 * sc, 22 * sc, 0, 74 * sc);
        headAura.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
        headAura.addColorStop(0.6, 'rgba(20, 184, 166, 0.22)');
        headAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = headAura;
        ctx.beginPath();
        ctx.arc(22 * sc, 0, 74 * sc, 0, Math.PI * 2);
        ctx.fill();

        // Hàm trên (mõm vảy xanh lục bảo + chóp Mũi Đỏ Rực + 8 răng nanh)
        ctx.save();
        ctx.rotate(-jawOpen);
        ctx.fillStyle = '#064e3b';
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-14 * sc, -22 * sc);
        ctx.quadraticCurveTo(28 * sc, -26 * sc, 74 * sc, -8 * sc);
        ctx.lineTo(70 * sc, 0);
        ctx.lineTo(-10 * sc, 2 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Răng nanh hàm trên
        ctx.fillStyle = '#f8fafc';
        for (let t = 0; t < 7; t++) {
          const tx = (8 + t * 9.2) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 3 * sc, 0);
          ctx.lineTo(tx, (t === 6 ? 11 : 8) * sc);
          ctx.lineTo(tx + 3 * sc, 0);
          ctx.closePath();
          ctx.fill();
        }
        // Con mắt cá sấu hung dữ (đỏ rực lõi vàng)
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.ellipse(22 * sc, -14 * sc, 7 * sc, 4.2 * sc, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(21 * sc, -17 * sc, 2 * sc, 6 * sc);

        // Chóp Mũi Đỏ Rực đặc trưng (Cá Sấu Đỏ Mũi)
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(71 * sc, -7 * sc, 6.2 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fecaca';
        ctx.beginPath();
        ctx.arc(70 * sc, -8.5 * sc, 2.2 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Hàm dưới
        ctx.save();
        ctx.rotate(jawOpen * 0.85);
        ctx.fillStyle = '#0f766e';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-12 * sc, 0);
        ctx.lineTo(68 * sc, 2 * sc);
        ctx.quadraticCurveTo(42 * sc, 20 * sc, -14 * sc, 18 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Răng hàm dưới
        ctx.fillStyle = '#f8fafc';
        for (let t = 0; t < 6; t++) {
          const tx = (12 + t * 9.2) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 2.8 * sc, 1 * sc);
          ctx.lineTo(tx, -8 * sc);
          ctx.lineTo(tx + 2.8 * sc, 1 * sc);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Tia chớp đỏ-vàng lúc hai hàm ngậm chặt cắn mục tiêu
        if (prog >= 0.45 && prog <= 0.78) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(46 * sc, 0, 26 * sc, -0.9, 0.9);
          ctx.stroke();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(46 * sc, 0, 17 * sc, -1.2, 1.2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (sp.kind === 'dog_bite') {
        const sc = sp.scale || 1.0;
        const prog = Math.max(0, Math.min(1, 1 - (sp.life / (sp.maxLife || 0.64))));
        const rise = prog < 0.42 ? (1 - Math.pow(1 - prog / 0.42, 2)) : 1;
        const dogLower = this._getEffectSprite('dog_lower', 'assets/images/effects/dog_jaw_lower.png');
        const dogUpper = this._getEffectSprite('dog_upper', 'assets/images/effects/dog_jaw_upper.png');

        ctx.save();
        ctx.scale(sp.dir || 1, 1);

        // Vòng nứt huyết nguyệt dưới mặt đất nơi mõm chó trắng mọc trồi lên
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.88)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 14 * sc, 54 * sc, 12 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(24, 10, 12, 0.72)';
        ctx.beginPath();
        ctx.ellipse(0, 14 * sc, 42 * sc, 9 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        if (dogLower && dogUpper) {
          const size = 248 * sc;
          ctx.beginPath();
          ctx.rect(-size * 1.4, -330 * sc, size * 2.8, 346 * sc);
          ctx.clip();

          // Trồi mạnh từ mặt đất lên & hơi chếch ngẩng hướng lên cắn xé mục tiêu
          const baseY = (44 - rise * 198) * sc;
          ctx.translate(-8 * sc, baseY);
          ctx.rotate(-0.42);

          const drawX = -size * 0.48;
          const drawY = -size * 0.44;
          const hx = drawX + 0.48 * size;
          const hy = drawY + 0.36 * size;

          // Mở rộng hàm trên khi mọc lên (0..0.44), sau đó sập mạnh khít răng nanh (0.44..0.64)
          const jawAngle = prog < 0.44
            ? (-0.42 + prog * 0.16)
            : Math.min(0.08, -0.35 + (prog - 0.44) * 3.1);

          ctx.drawImage(dogLower, drawX, drawY, size, size);
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(jawAngle);
          ctx.drawImage(dogUpper, -0.48 * size, -0.58 * size, size, size);
          ctx.restore();

          if (prog >= 0.44 && prog <= 0.80) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 4.6;
            ctx.beginPath();
            ctx.arc(hx + 48 * sc, hy + 12 * sc, 34 * sc, -1.0, 1.0);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(hx + 48 * sc, hy + 12 * sc, 21 * sc, -1.25, 1.25);
            ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
          continue;
        }

        // Vector fallback Chó Trắng Mũi Đỏ (dùng cho headless hoặc khi ảnh đang tải)
        const jawY = (20 - rise * 92) * sc;
        const jawOpen = prog < 0.44
          ? (0.68 - prog * 0.32)
          : Math.max(0.04, 0.54 - (prog - 0.44) * 2.5);
        ctx.translate(0, jawY);
        ctx.rotate(-0.44);
        // Hàm trên lông trắng + Mũi Đỏ rực + nanh nhọn
        ctx.save();
        ctx.rotate(-jawOpen);
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-22 * sc, -26 * sc);
        ctx.quadraticCurveTo(26 * sc, -30 * sc, 72 * sc, -10 * sc);
        ctx.lineTo(66 * sc, 0);
        ctx.lineTo(-12 * sc, 2 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(69 * sc, -9 * sc, 7 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(18 * sc, -16 * sc, 4.5 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let t = 0; t < 5; t++) {
          const tx = (14 + t * 11) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 3.5 * sc, 0); ctx.lineTo(tx, 12 * sc); ctx.lineTo(tx + 3.5 * sc, 0);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        // Hàm dưới lông trắng + nanh
        ctx.save();
        ctx.rotate(jawOpen * 0.45);
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-18 * sc, 4 * sc); ctx.lineTo(62 * sc, 2 * sc); ctx.lineTo(54 * sc, 18 * sc); ctx.lineTo(-14 * sc, 24 * sc);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        for (let t = 0; t < 5; t++) {
          const tx = (16 + t * 10) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 3 * sc, 2 * sc); ctx.lineTo(tx, -10 * sc); ctx.lineTo(tx + 3 * sc, 2 * sc);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.restore();
      } else if (sp.kind === 'tiger_bite') {
        const sc = sp.scale || 1.0;
        const prog = Math.max(0, Math.min(1, 1 - (sp.life / (sp.maxLife || 0.48))));
        const thrust = prog < 0.32 ? (1 - Math.pow(1 - prog / 0.32, 2)) : 1;
        const tigerLower = this._getEffectSprite('tiger_lower', 'assets/images/effects/tiger_jaw_lower.png');
        const tigerUpper = this._getEffectSprite('tiger_upper', 'assets/images/effects/tiger_jaw_upper.png');

        ctx.save();
        ctx.scale(sp.dir || 1, 1);

        // Hào quang bạc-xám mãnh hổ bung về trước tại vị trí đấm
        const roarGlow = ctx.createRadialGradient(8 * sc, 0, 4 * sc, 8 * sc, 0, 68 * sc);
        roarGlow.addColorStop(0, 'rgba(241, 245, 249, 0.45)');
        roarGlow.addColorStop(0.55, 'rgba(100, 116, 139, 0.25)');
        roarGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = roarGlow;
        ctx.beginPath();
        ctx.arc(8 * sc, 0, 68 * sc, 0, Math.PI * 2);
        ctx.fill();

        if (tigerLower && tigerUpper) {
          const size = 186 * sc;
          ctx.translate((-24 + thrust * 30) * sc, 8 * sc);
          ctx.rotate(-0.14);

          const drawX = -size * 0.50;
          const drawY = -size * 0.48;
          const hx = drawX + 0.49 * size;
          const hy = drawY + 0.27 * size;

          // Mở rộng hàm trên khi lao tới (0..0.38), sau đó sập chặt ngoạm mục tiêu (0.38..0.66)
          const jawAngle = prog < 0.38
            ? (-0.24 + prog * 0.14)
            : Math.min(0.26, -0.18 + (prog - 0.38) * 2.8);

          ctx.drawImage(tigerLower, drawX, drawY, size, size);
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(jawAngle);
          ctx.drawImage(tigerUpper, -0.43 * size, -0.54 * size, size, size);
          ctx.restore();

          if (prog >= 0.38 && prog <= 0.78) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.arc(hx + 38 * sc, hy + 10 * sc, 28 * sc, -0.95, 0.95);
            ctx.stroke();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(hx + 38 * sc, hy + 10 * sc, 18 * sc, -1.2, 1.2);
            ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
          continue;
        }

        // Vector fallback Hổ Xám Ngoạm (headless Node)
        const jawOpen = prog < 0.38 ? (0.58 - prog * 0.3) : Math.max(0.05, 0.46 - (prog - 0.38) * 2.5);
        ctx.translate((-18 + thrust * 24) * sc, 0);
        ctx.save();
        ctx.rotate(-jawOpen);
        ctx.fillStyle = '#9ca3af';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-24 * sc, -24 * sc); ctx.quadraticCurveTo(18 * sc, -28 * sc, 56 * sc, -8 * sc);
        ctx.lineTo(50 * sc, 0); ctx.lineTo(-14 * sc, 2 * sc); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(36 * sc, 0); ctx.lineTo(41 * sc, 14 * sc); ctx.lineTo(46 * sc, 0); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.rotate(jawOpen * 0.5);
        ctx.fillStyle = '#d1d5db';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-16 * sc, 2 * sc); ctx.lineTo(48 * sc, 2 * sc); ctx.lineTo(40 * sc, 16 * sc); ctx.lineTo(-14 * sc, 20 * sc);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(32 * sc, 2 * sc); ctx.lineTo(37 * sc, -12 * sc); ctx.lineTo(42 * sc, 2 * sc); ctx.fill();
        ctx.restore();
        ctx.restore();
      } else if (sp.kind === 'croc_tail_sweep') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius * 0.76, Math.PI * 0.5, Math.PI * 1.9);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        for (let k = 0; k < 5; k++) {
          const ang = k * 0.42;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * sp.radius, Math.sin(ang) * sp.radius, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sp.kind === 'croc_slash') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir || 1, 1);
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, -1.05, 1.05);
        ctx.stroke();
        ctx.strokeStyle = sp.accent || '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(4, 0, sp.radius * 0.85, -0.9, 0.9);
        ctx.stroke();
      } else if (sp.kind === 'croc_gauntlet_snap') {
        const sc = sp.scale || 1.0;
        const lifeT = 1 - Math.max(0, Math.min(1, sp.life / (sp.maxLife || 0.28)));
        const snap = lifeT < 0.45 ? (1 - lifeT / 0.45) * 0.42 : 0.04;
        ctx.scale(sp.dir || 1, 1);
        ctx.save();
        ctx.rotate(-snap);
        ctx.fillStyle = sp.color || '#0f766e';
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12 * sc, -12 * sc);
        ctx.lineTo(36 * sc, -5 * sc);
        ctx.lineTo(30 * sc, 2 * sc);
        ctx.lineTo(-10 * sc, 2 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(34 * sc, -3.5 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let t = 0; t < 4; t++) {
          const tx = (6 + t * 6.5) * sc;
          ctx.beginPath();
          ctx.moveTo(tx - 1.8 * sc, 2 * sc);
          ctx.lineTo(tx, 7.5 * sc);
          ctx.lineTo(tx + 1.8 * sc, 2 * sc);
          ctx.fill();
        }
        ctx.restore();
        ctx.save();
        ctx.rotate(snap * 0.85);
        ctx.fillStyle = '#115e59';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10 * sc, 3 * sc);
        ctx.lineTo(32 * sc, 3 * sc);
        ctx.lineTo(24 * sc, 13 * sc);
        ctx.lineTo(-10 * sc, 13 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (sp.kind === 'croc_scale_burst') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(sp.rot);
        ctx.strokeStyle = sp.color || '#14b8a6';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI * 2) / 6;
          ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (sp.radius + 10), Math.sin(a) * (sp.radius + 10));
          ctx.lineTo(Math.cos(a - 0.18) * (sp.radius - 4), Math.sin(a - 0.18) * (sp.radius - 4));
          ctx.lineTo(Math.cos(a + 0.18) * (sp.radius - 4), Math.sin(a + 0.18) * (sp.radius - 4));
          ctx.closePath();
          ctx.fill();
        }
      } else if (sp.kind === 'flame_coin_slash') {
        const isVoid = sp.theme === 'void';
        ctx.scale(sp.dir || 1, 1);
        ctx.rotate(sp.rot);
        if (isVoid) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = sp.color || '#05030a';
          ctx.lineWidth = 9.4;
          ctx.beginPath();
          ctx.arc(0, 0, sp.radius, -1.18, 1.18);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sp.accent || (isVoid ? '#9333ea' : '#dc2626');
        ctx.lineWidth = isVoid ? 5.0 : 6.2;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, -1.15, 1.15);
        ctx.stroke();
        ctx.strokeStyle = sp.coreColor || (isVoid ? '#e9d5ff' : '#facc15');
        ctx.lineWidth = isVoid ? 2.0 : 2.4;
        ctx.beginPath();
        ctx.arc(3, 0, sp.radius * 0.88, -0.95, 0.95);
        ctx.stroke();
        for (let k = -2; k <= 2; k++) {
          const ang = k * 0.42;
          const cx = Math.cos(ang) * sp.radius;
          const cy = Math.sin(ang) * sp.radius;
          ctx.fillStyle = isVoid ? '#a855f7' : '#eab308';
          ctx.beginPath();
          ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isVoid ? '#09090d' : '#1c1917';
          ctx.fillRect(cx - 1.1, cy - 1.1, 2.2, 2.2);
        }
      } else if (sp.kind === 'umbrella_thrust') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir || 1, 1);
        ctx.rotate(sp.rot || 0);
        const r = sp.radius || 84;
        const g = ctx.createLinearGradient(-12, 0, r, 0);
        g.addColorStop(0, 'rgba(6, 182, 212, 0)');
        g.addColorStop(0.35, sp.color || '#06b6d4');
        g.addColorStop(0.75, '#e0f2fe');
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-10, -2.5);
        ctx.lineTo(r * 0.78, -6.5);
        ctx.lineTo(r * 1.15, 0);
        ctx.lineTo(r * 0.78, 6.5);
        ctx.lineTo(-10, 2.5);
        ctx.closePath();
        ctx.fill();
        // Vòng điểm huyệt vàng kim ở đầu mũi ô
        ctx.strokeStyle = sp.accent || '#facc15';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(r * 0.42, 0, 7, 19, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (sp.kind === 'tower88_net') {
        const r = sp.radius || 120;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = sp.color || '#06b6d4';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = sp.accent || '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.68, r * 0.20, 0, 0, Math.PI * 2); ctx.stroke();
        // Lưới điện từ đan chéo trên sàn tầng 88
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) {
          const ox = (k / 2.5) * r * 0.85;
          const oy = Math.sqrt(Math.max(0, 1 - (ox / r) * (ox / r))) * r * 0.28;
          ctx.moveTo(ox, -oy); ctx.lineTo(ox, oy);
          const py = (k / 3) * r * 0.26;
          const px = Math.sqrt(Math.max(0, 1 - (py / (r * 0.30)) * (py / (r * 0.30)))) * r * 0.94;
          ctx.moveTo(-px, py); ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (sp.kind === 'tea_calm') {
        const r = sp.radius || 64;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sp.color || '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = sp.accent || '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, -32 * (1 - sp.alpha * 0.6), r * 0.38, 0, Math.PI * 2); ctx.stroke();
      } else if (sp.kind === 'taichi_whip') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir || 1, 1);
        ctx.rotate(sp.rot || 0);
        const r = sp.radius || 98;
        const prog = 1 - sp.life / (sp.maxLife || 0.32);
        // Sợi dây câu xoắn hình chữ S Thái Cực thủy lực + móc câu vàng
        ctx.strokeStyle = sp.color || '#14b8a6';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(r * 0.32, -22 * (1 - prog * 0.5), r * 0.68, 22 * (1 - prog * 0.5), r, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = sp.accent || '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(r + 3, 4, 6, 0, Math.PI * 1.25); ctx.stroke();
      } else if (sp.kind === 'taichi_vortex') {
        const r = sp.radius || 120;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(20, 184, 166, 0.18)';
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = sp.color || '#14b8a6';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
        // Hai nửa xoáy Thái Cực xoay trên mặt nước
        ctx.save();
        ctx.scale(1, 0.34);
        ctx.rotate(sp.rot || 0);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI); ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (sp.kind === 'bagua_fish_array') {
        const r = sp.radius || 185;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(13, 148, 136, 0.16)';
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.scale(1, 0.34);
        // Vòng bát giác ngoài + 8 quẻ Bát Quái phát sáng vàng kim xoay tròn
        ctx.save();
        ctx.rotate(sp.rot || 0);
        ctx.strokeStyle = sp.accent || '#fde047';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const vx = Math.cos(a) * r;
          const vy = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = sp.color || '#14b8a6';
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2); ctx.stroke();

        // Vẽ 8 quẻ Bát Quái 3 vạch Âm-Dương quanh vành vòng
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + Math.PI / 8;
          ctx.save();
          ctx.rotate(a);
          ctx.translate(0, -r * 0.88);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.6;
          for (let line = 0; line < 3; line++) {
            const ly = -5 + line * 5;
            const isBroken = ((k >> line) & 1) === 1;
            ctx.beginPath();
            if (isBroken) {
              ctx.moveTo(-11, ly); ctx.lineTo(-2.5, ly);
              ctx.moveTo(2.5, ly); ctx.lineTo(11, ly);
            } else {
              ctx.moveTo(-11, ly); ctx.lineTo(11, ly);
            }
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();

        // Tâm Thái Cực Âm-Dương Nước xoay ngược chiều
        ctx.save();
        ctx.rotate(-(sp.rot || 0) * 1.4);
        const tr = r * 0.44;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
        ctx.beginPath(); ctx.arc(0, 0, tr, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
        ctx.fillStyle = 'rgba(20, 184, 166, 0.42)';
        ctx.beginPath(); ctx.arc(0, 0, tr, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, tr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(0, -tr * 0.48, tr * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(0, tr * 0.48, tr * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.restore();
      } else if (sp.kind === 'dinh_water_thrust') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(sp.dir || 1, 1);
        ctx.rotate(sp.rot || 0);
        const r = sp.radius || 90;
        const g = ctx.createLinearGradient(-10, 0, r, 0);
        g.addColorStop(0, 'rgba(16, 185, 129, 0)');
        g.addColorStop(0.38, sp.color || '#10b981');
        g.addColorStop(0.75, '#a7f3d0');
        g.addColorStop(1, '#fef08a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-8, -3.5);
        ctx.quadraticCurveTo(r * 0.48, -11, r * 1.12, 0);
        ctx.quadraticCurveTo(r * 0.48, 11, -8, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = sp.accent || '#fde047';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(r * 0.46, 0, 8, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (sp.kind === 'dinh_water_ring') {
        const r = sp.radius || 72;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = sp.color || '#10b981';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = sp.accent || '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.65, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (sp.kind === 'dinh_carp_dragon') {
        const prog = Math.max(0, Math.min(1, 1 - sp.life / (sp.maxLife || 0.62)));
        const riseY = -prog * 145;
        ctx.scale(sp.dir || 1, 1);
        ctx.globalCompositeOperation = 'lighter';
        // Cổng Vũ Môn phát sáng hoàng kim trên mặt hồ Thiên Trì
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        ctx.moveTo(-54, 4); ctx.lineTo(-54, -95);
        ctx.quadraticCurveTo(0, -126, 54, -95);
        ctx.lineTo(54, 4);
        ctx.stroke();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 4, 86 * (0.5 + prog * 0.6), 22, 0, 0, Math.PI * 2); ctx.stroke();
        // Cá Chép Vàng Vượt Vũ Môn Hóa Rồng bay vọt qua cổng!
        ctx.save();
        ctx.translate(0, riseY);
        ctx.rotate(-0.35 + prog * 0.4);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-18, 36);
        ctx.quadraticCurveTo(-28, -4, 0, -48);
        ctx.quadraticCurveTo(28, -4, 18, 36);
        ctx.quadraticCurveTo(0, 20, -18, 36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Râu rồng vàng hai bên
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8, -36); ctx.quadraticCurveTo(-26, -52, -32, -38);
        ctx.moveTo(8, -36); ctx.quadraticCurveTo(26, -52, 32, -38);
        ctx.stroke();
        ctx.restore();
      } else if (sp.kind === 'giant_fish_catch') {
        const prog = Math.max(0, Math.min(1, 1 - sp.life / (sp.maxLife || 0.56)));
        const jumpY = -Math.sin(prog * Math.PI) * 115;
        ctx.scale(sp.dir || 1, 1);
        ctx.globalCompositeOperation = 'lighter';
        // Vòng bọt nước nổ trên mặt hồ
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(0, 4, 72 * (0.5 + prog * 0.6), 18, 0, 0, Math.PI * 2); ctx.stroke();
        // Bóng thủy quái Cá Vạn Cân vọt lên khỏi mặt hồ rồi lao xuống
        ctx.save();
        ctx.translate(0, jumpY - 22);
        ctx.rotate(-0.45 + prog * 1.1);
        ctx.fillStyle = 'rgba(13, 148, 136, 0.72)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.quadraticCurveTo(-10, -28, 42, -4);
        ctx.quadraticCurveTo(54, 4, 40, 14);
        ctx.quadraticCurveTo(-12, 26, -48, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Đuôi cá xòe
        ctx.beginPath();
        ctx.moveTo(-44, 0);
        ctx.lineTo(-68, -20);
        ctx.lineTo(-58, 0);
        ctx.lineTo(-68, 20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (sp.kind === 'taoist_fiend' && sp.fiend) {
        const f = sp.fiend;
        const isCrow = (f.summonKind || sp.summonKind) === 'crow';
        ctx.restore(); // reset from sp.x/sp.y so we always track live f.x, f.y
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, sp.alpha));
        ctx.translate(f.x, f.y);
        const dir = f.facing >= 0 ? 1 : -1;
        const tNow = performance.now();
        const bob = Math.sin(tNow * (isCrow ? 0.022 : 0.015) + (f.seed || 0)) * (isCrow ? 6.5 : 3.5);
        ctx.scale(dir, 1);
        // Vòng bùa chú đen-tím (Quạ Thần Trùng) hoặc đỏ (Hỏa Âm Binh) dưới chân
        if (isCrow) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = 'rgba(9, 9, 13, 0.85)';
          ctx.lineWidth = 4.0;
          ctx.beginPath(); ctx.ellipse(0, 2, 28, 8, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = isCrow ? 'rgba(147, 51, 234, 0.94)' : 'rgba(248, 113, 113, 0.9)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 2, isCrow ? 28 : 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
        if (isCrow) {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(0, 2, 19, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = isCrow ? 'rgba(126, 34, 206, 0.24)' : 'rgba(220, 38, 38, 0.22)';
        ctx.beginPath(); ctx.ellipse(0, (isCrow ? -48 : -34) + bob, 30, 36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        if (isCrow) {
          const crowSprite = this._getEffectSprite('than_trung_crow', 'assets/images/effects/than_trung_crow.png');
          const lunging = f.slashTimer > 0;
          const flapScaleY = 0.94 + Math.sin(tNow * 0.026 + (f.seed || 0)) * 0.07;
          if (crowSprite) {
            const size = 104;
            ctx.save();
            ctx.translate(lunging ? 12 : 0, -48 + bob + (lunging ? -5 : 0));
            ctx.scale(1, flapScaleY);
            ctx.rotate(lunging ? 0.26 : -0.05);
            ctx.drawImage(crowSprite, -size * 0.5, -size * 0.5, size, size);
            if (lunging) {
              ctx.globalCompositeOperation = 'source-over';
              ctx.strokeStyle = '#09090d';
              ctx.lineWidth = 5.2;
              ctx.beginPath(); ctx.arc(28, 4, 24, -0.85, 0.85); ctx.stroke();
              ctx.globalCompositeOperation = 'lighter';
              // Tam Trảo Quạ Đen: 3 vệt vuốt tím-đỏ rạch chéo mục tiêu
              for (let c = -1; c <= 1; c++) {
                ctx.strokeStyle = c === 0 ? '#e879f9' : '#9333ea';
                ctx.lineWidth = c === 0 ? 3.2 : 2.2;
                ctx.beginPath();
                ctx.arc(26 + Math.abs(c) * 3, 4 + c * 9, 25, -0.78, 0.78);
                ctx.stroke();
              }
            }
            ctx.restore();
          } else {
            // Vector Quạ Đen Tử Thần fallback (chế độ headless)
            const flap = Math.sin(tNow * 0.028 + (f.seed || 0)) * 12;
            ctx.save();
            ctx.translate(lunging ? 10 : 0, -48 + bob);
            ctx.fillStyle = '#09090b';
            ctx.strokeStyle = '#9333ea';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(0, 0, 18, 9, -0.15, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-6, -2); ctx.lineTo(-28, -24 + flap); ctx.lineTo(-4, -10);
            ctx.moveTo(2, -4); ctx.lineTo(-14, -28 - flap * 0.7); ctx.lineTo(10, -8);
            ctx.fill();
            ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(28, -1); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(14, -4, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        } else if (f.summonKind === 'ngaquy') {
          const ngaQuySprite = this._getEffectSprite('nga_quy_fiend', 'assets/images/effects/nga_quy_fiend.png');
          const lunging = f.slashTimer > 0;
          if (ngaQuySprite) {
            const size = 108;
            ctx.save();
            ctx.translate(lunging ? 12 : 0, bob + (lunging ? -5 : 0));
            if (lunging) ctx.rotate(0.18);
            ctx.drawImage(ngaQuySprite, -size * 0.5, -size + 10, size, size);
            if (lunging) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 3.6;
              ctx.beginPath(); ctx.arc(24, -40, 28, -0.82, 0.82); ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2.0;
              ctx.beginPath(); ctx.arc(26, -40, 23, -0.75, 0.75); ctx.stroke();
            }
            ctx.restore();
          } else {
            // Vector Ngạ Quỷ fallback (headless Node)
            ctx.fillStyle = '#1f2937';
            ctx.beginPath();
            ctx.moveTo(-10, -2 + bob); ctx.lineTo(-14, -44 + bob); ctx.lineTo(12, -40 + bob); ctx.lineTo(14, 0 + bob);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.fillStyle = '#d6d3d1';
            ctx.beginPath(); ctx.arc(4, -50 + bob, 9.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(8, -51 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          const impSprite = this._getEffectSprite('tieuquy_imp', 'assets/images/effects/tieuquy_imp.png');
          if (impSprite) {
            const lunging = f.slashTimer > 0;
            const size = 98;
            ctx.save();
            ctx.translate(lunging ? 8 : 0, bob + (lunging ? -4 : 0));
            if (lunging) ctx.rotate(0.14);
            ctx.drawImage(impSprite, -size * 0.5, -size + 8, size, size);
            if (lunging) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(22, -32, 24, -0.75, 0.75);
              ctx.stroke();
            }
            ctx.restore();
          } else {
            // Thân hình Âm Binh Lửa Đỏ (fallback khi chạy headless không tải ảnh)
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.moveTo(-12, -2 + bob); ctx.lineTo(-9, -36 + bob); ctx.lineTo(10, -34 + bob); ctx.lineTo(14, 0 + bob);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.fillStyle = '#27272a';
            ctx.beginPath(); ctx.arc(1, -43 + bob, 9.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(-5, -50 + bob); ctx.lineTo(-9, -60 + bob); ctx.lineTo(0, -52 + bob); ctx.fill();
            ctx.beginPath(); ctx.moveTo(4, -50 + bob); ctx.lineTo(9, -60 + bob); ctx.lineTo(8, -50 + bob); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(5, -44 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#dc2626'; ctx.fillRect(4, -52 + bob, 4, 9);
            const lunge = f.slashTimer > 0 ? 10 : 0;
            ctx.strokeStyle = f.slashTimer > 0 ? '#facc15' : '#ea580c';
            ctx.lineWidth = f.slashTimer > 0 ? 3.5 : 2.2;
            ctx.beginPath();
            ctx.moveTo(8, -28 + bob); ctx.lineTo(22 + lunge, -24 + bob);
            ctx.moveTo(8, -22 + bob); ctx.lineTo(20 + lunge, -18 + bob);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 10b. Hào quang cảnh báo Định Lực PvP (sắp gục / đang Sơ Hở)
    this._renderPvpPoiseAuras(ctx);

    // 11. Chữ nổi hiển thị sát thương (Pop-in animation scale)
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, Math.min(1, ft.alpha));
      ctx.globalAlpha = alpha;
      const age = ft.maxLife ? (ft.maxLife - ft.life) : 0.1;
      const popScale = age < 0.14 ? 1 + 0.45 * Math.sin((age / 0.14) * Math.PI) : 1.0;
      const fontSize = Math.round(ft.size * popScale);

      ctx.font = `900 ${fontSize}px "Cinzel", "Montserrat", sans-serif`;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.lineWidth = Math.max(3, fontSize * 0.18);
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();
  }

  // Hào quang Định Lực PvP: định lực <= 40% -> vết nứt vàng-đỏ, vòng cảnh báo dưới chân, tia lửa bốc lên;
  // càng cạn càng dồn dập. Đang Sơ Hở (Phá Định Lực): vòng vỡ + sao choáng xoay quanh đầu. Hiển thị cho cả hai võ sĩ.
  _renderPvpPoiseAuras(ctx) {
    const om = window.onlineManager;
    if (!om || !om.isActive || om.mode !== 'pvp') return;
    const g = window.game;
    const fighters = [g && g.player, om.remotePlayer];
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    for (let fi = 0; fi < fighters.length; fi++) {
      const e = fighters[fi];
      if (!e || e.isDead || !Number.isFinite(e.x) || !Number.isFinite(e.y)) continue;
      const max = e.maxPoise || 100;
      const ratio = Math.max(0, Math.min(1, (typeof e.poise === 'number' ? e.poise : max) / max));
      const broken = (e.poiseBreakTimer || 0) > 0;
      if (!broken && ratio > 0.4) continue;
      const danger = broken ? 1 : Math.max(0, Math.min(1, 1 - ratio / 0.4));
      const gy = (e.y || 580) + (e.z || 0);
      const cx = e.x;
      const cy = gy - 82;
      const pulse = 0.5 + 0.5 * Math.sin(now * (5 + danger * 13) + fi);
      const warm = broken ? '#e2e8f0' : (danger > 0.55 ? '#ef4444' : '#f59e0b');

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Vòng cảnh báo dưới chân (vỡ thành các cung khi Sơ Hở)
      ctx.strokeStyle = warm;
      ctx.lineWidth = 2.2 + danger * 1.8;
      ctx.globalAlpha = 0.28 + 0.5 * danger * (0.55 + 0.45 * pulse);
      const rr = 34 + danger * 12 + pulse * 3;
      if (broken) {
        for (let k = 0; k < 4; k++) {
          const a0 = k * (Math.PI / 2) + now * 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, gy + 2, rr, rr * 0.3, 0, a0, a0 + 1.05);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.ellipse(cx, gy + 2, rr, rr * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Hào quang viền thân người
      const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
      halo.addColorStop(0, 'rgba(0,0,0,0)');
      halo.addColorStop(0.62, broken ? 'rgba(226,232,240,0.0)' : 'rgba(245,158,11,0.0)');
      halo.addColorStop(1, broken ? 'rgba(226,232,240,0.42)' : (danger > 0.55 ? 'rgba(239,68,68,0.5)' : 'rgba(245,158,11,0.38)'));
      ctx.globalAlpha = 0.35 + 0.55 * danger * (0.6 + 0.4 * pulse);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 84, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. Vết nứt định lực loé sáng quanh thân (càng nguy càng nhiều)
      ctx.strokeStyle = warm;
      ctx.lineWidth = 1.6 + danger * 0.9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const cracks = 3 + Math.floor(danger * 5);
      for (let i = 0; i < cracks; i++) {
        const ang = (i / cracks) * Math.PI * 2 + 0.6;
        const flick = 0.45 + 0.55 * Math.abs(Math.sin(now * (9 + i * 1.7) + i * 2.1));
        const ox = cx + Math.cos(ang) * 30;
        const oy = cy + Math.sin(ang) * 58;
        ctx.globalAlpha = (0.35 + 0.55 * danger) * flick;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang + 0.5) * (8 + danger * 6), oy + Math.sin(ang + 0.5) * (12 + danger * 6));
        ctx.lineTo(ox + Math.cos(ang - 0.35) * (15 + danger * 9), oy + Math.sin(ang - 0.35) * (22 + danger * 9));
        ctx.stroke();
      }

      // 4. Tia lửa / mảnh giáp bốc lên từ thân
      ctx.fillStyle = warm;
      const sparkN = 3 + Math.floor(danger * 5);
      for (let i = 0; i < sparkN; i++) {
        const life = ((now * (0.8 + danger * 0.9) + i * 0.37) % 1);
        const sx = cx + Math.sin(i * 12.9898 + now * 1.3) * 24;
        const sy = gy - 20 - life * 105;
        ctx.globalAlpha = (1 - life) * (0.5 + 0.4 * danger);
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4 + (1 - life) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Sơ Hở: sao choáng xoay quanh đầu + dấu cảnh báo đỉnh đầu
      if (broken) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
          const a = now * 4.2 + k * (Math.PI * 2 / 3);
          const sx = cx + Math.cos(a) * 26;
          const sy = gy - 188 + Math.sin(a) * 7;
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          for (let p = 0; p < 10; p++) {
            const rad = p % 2 === 0 ? 6.5 : 2.8;
            const pa = -Math.PI / 2 + p * Math.PI / 5;
            const px = sx + Math.cos(pa) * rad;
            const py = sy + Math.sin(pa) * rad;
            if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // Nền Bến Sông Nước miền Tây Trăng Sáng cho Chiêu Cuối & Chiến Thắng Ông Năm Chèo V2
  renderNamCheoV2RiverBackdrop(ctx, width, height) {
    if (!this._namCheoV2RiverTimer || this._namCheoV2RiverTimer <= 0) return;
    const maxT = Math.max(0.5, this._namCheoV2RiverMax || 2.6);
    const rem = this._namCheoV2RiverTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.25);
    const fadeOut = Math.min(1, rem / 0.45);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const spr = this._getEffectSprite('namcheo_v2_river_dock', 'assets/images/effects/namcheo_v2_river_dock.jpg');
    ctx.save();
    ctx.globalAlpha = 0.86 * alpha;
    if (spr) {
      const sw = spr.width || 1280;
      const sh = spr.height || 720;
      const scale = Math.max(width / sw, height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(spr, (width - dw) * 0.5, (height - dh) * 0.5, dw, dh);
    }
    const overlay = ctx.createLinearGradient(0, 0, 0, height);
    overlay.addColorStop(0, `rgba(2, 44, 34, ${0.28 * alpha})`);
    overlay.addColorStop(0.65, `rgba(6, 78, 59, ${0.14 * alpha})`);
    overlay.addColorStop(1, `rgba(2, 6, 23, ${0.42 * alpha})`);
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Nền Đêm Giáng Sinh Tuyết Rơi cho Chiêu Cuối & Chiến Thắng Triệu Vinh Tâm Noel Đỏ
  renderNoelSantaBackdrop(ctx, width, height) {
    if (!this._noelSantaBackdropTimer || this._noelSantaBackdropTimer <= 0) return;
    const maxT = Math.max(0.5, this._noelSantaBackdropMax || 2.8);
    const rem = this._noelSantaBackdropTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.25);
    const fadeOut = Math.min(1, rem / 0.45);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const spr = this._getEffectSprite('vinhtam_noel_backdrop', 'assets/images/effects/vinhtam_noel_backdrop.jpg');
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    ctx.save();
    ctx.globalAlpha = 0.90 * alpha;
    if (spr) {
      const sw = spr.width || 1280;
      const sh = spr.height || 720;
      const scale = Math.max(width / sw, height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(spr, (width - dw) * 0.5, (height - dh) * 0.5, dw, dh);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, `rgba(12, 20, 52, ${0.9 * alpha})`);
      sky.addColorStop(1, `rgba(18, 28, 60, ${0.9 * alpha})`);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
    }

    // Lớp phủ ấm đèn lồng + tuyết rơi nhẹ tạo chiều sâu trước nhân vật
    const overlay = ctx.createLinearGradient(0, 0, 0, height);
    overlay.addColorStop(0, `rgba(10, 16, 42, ${0.22 * alpha})`);
    overlay.addColorStop(0.62, `rgba(15, 23, 42, ${0.14 * alpha})`);
    overlay.addColorStop(1, `rgba(12, 10, 18, ${0.46 * alpha})`);
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, width, height);

    ctx.globalAlpha = 0.72 * alpha;
    for (let i = 0; i < 36; i++) {
      const fx = ((i * 97.3 + now * (22 + (i % 5) * 6) + Math.sin(now * 1.4 + i) * 18) % (width + 40)) - 20;
      const fy = ((i * 53.7 + now * (48 + (i % 4) * 14)) % (height + 30)) - 15;
      const r = 1.6 + (i % 3) * 1.1;
      ctx.fillStyle = (i % 6 === 0) ? 'rgba(253, 224, 71, 0.75)' : 'rgba(248, 250, 252, 0.85)';
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Vẽ một cụm lửa địa ngục uốn lượn tự nhiên nhiều lưỡi lửa & nhiều tầng nhiệt độ
  _drawOniFlameTongue(ctx, x, baseY, w, h, alpha, now, seed) {
    const sway1 = Math.sin(now * 5.6 + seed) * (w * 0.32);
    const sway2 = Math.cos(now * 7.8 + seed * 1.4) * (w * 0.22);
    const flicker = 0.88 + 0.16 * Math.sin(now * 9.2 + seed * 1.7);
    const fh = h * flicker;

    // 0. Quầng nhiệt nền khuếch tán chân lửa
    const baseGlow = ctx.createRadialGradient(x, baseY - fh * 0.16, 4, x, baseY - fh * 0.16, w * 0.95);
    baseGlow.addColorStop(0, `rgba(234, 88, 12, ${0.42 * alpha})`);
    baseGlow.addColorStop(0.55, `rgba(153, 27, 27, ${0.24 * alpha})`);
    baseGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath(); ctx.ellipse(x, baseY - fh * 0.14, w * 0.95, fh * 0.32, 0, 0, Math.PI * 2); ctx.fill();

    // Helper vẽ một lưỡi lửa hình chữ S mềm mại
    const drawLick = (ox, lw, lh, sw, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x + ox - lw * 0.5, baseY + 6);
      ctx.bezierCurveTo(
        x + ox - lw * 0.58, baseY - lh * 0.32,
        x + ox + sw * 0.45 - lw * 0.24, baseY - lh * 0.68,
        x + ox + sw, baseY - lh
      );
      ctx.bezierCurveTo(
        x + ox + sw * 0.55 + lw * 0.28, baseY - lh * 0.62,
        x + ox + lw * 0.56, baseY - lh * 0.28,
        x + ox + lw * 0.5, baseY + 6
      );
      ctx.closePath();
      ctx.fill();
    };

    // 1. Lưỡi lửa phụ hai bên tách nhánh tự nhiên (đỏ máu đậm)
    drawLick(-w * 0.26, w * 0.56, fh * 0.72, sway2 - w * 0.14, `rgba(127, 29, 29, ${0.62 * alpha})`);
    drawLick(w * 0.26, w * 0.54, fh * 0.68, sway2 + w * 0.14, `rgba(153, 27, 27, ${0.60 * alpha})`);

    // 2. Thân lửa chính đỏ thẫm -> cam dung nham uốn lượn
    drawLick(0, w * 0.92, fh, sway1, `rgba(185, 28, 28, ${0.72 * alpha})`);
    drawLick(sway2 * 0.12, w * 0.64, fh * 0.84, sway1 * 0.88 - sway2 * 0.25, `rgba(234, 88, 12, ${0.84 * alpha})`);

    // 3. Lõi nhiệt độ cao cam vàng & trắng vàng rực
    drawLick(-w * 0.04, w * 0.34, fh * 0.58, sway1 * 0.55, `rgba(250, 204, 21, ${0.86 * alpha})`);
    drawLick(0, w * 0.16, fh * 0.36, sway1 * 0.32, `rgba(254, 249, 195, ${0.92 * alpha})`);
  }

  // HỆ THỐNG BACKGROUND HỎA NGỤC 3 LỚP PARALLAX — CHIÊU CUỐI & VICTORY EMOTE QUỶ DẠ XOA
  renderOniInfernalBackdrop(ctx, width, height, camera) {
    if (!this._oniDomainTimer || this._oniDomainTimer <= 0) return;
    const maxT = Math.max(0.5, this._oniDomainMax || 2.45);
    const rem = this._oniDomainTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.26);
    const fadeOut = Math.min(1, rem / 0.55);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const camX = (camera && Number.isFinite(camera.x)) ? camera.x : 0;
    const isVictory = (this._oniDomainMode === 'victory');
    const horizonY = height * 0.72;

    ctx.save();

    // LỚP 1 (HẬU CẢNH XA — PARALLAX 0.15x): Bầu trời hắc ám, khe dung nham & Nhật Thực / Cổng Địa Ngục
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, `rgba(7, 3, 6, ${0.90 * alpha})`);
    sky.addColorStop(0.52, `rgba(28, 6, 10, ${0.84 * alpha})`);
    sky.addColorStop(0.76, `rgba(69, 10, 10, ${0.78 * alpha})`);
    sky.addColorStop(1, `rgba(18, 5, 7, ${0.88 * alpha})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const farShift = -(camX * 0.15) % (width * 0.5);
    ctx.save();
    ctx.translate(farShift, 0);

    // Đỉnh núi đá hắc diện thạch xa & miệng núi lửa âm ỉ
    ctx.fillStyle = `rgba(14, 5, 8, ${0.92 * alpha})`;
    ctx.beginPath();
    ctx.moveTo(-width * 0.4, horizonY + 12);
    const peaks = [
      [-0.25, 110], [-0.10, 185], [0.08, 125], [0.22, 210],
      [0.39, 140], [0.56, 195], [0.74, 130], [0.92, 205],
      [1.12, 145], [1.30, 190]
    ];
    for (const [rx, ph] of peaks) {
      ctx.lineTo(width * rx, horizonY - ph);
    }
    ctx.lineTo(width * 1.45, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    // Đường dung nham phát sáng dọc chân núi xa
    const horizonGlow = ctx.createLinearGradient(0, horizonY - 40, 0, horizonY + 26);
    horizonGlow.addColorStop(0, 'rgba(234, 88, 12, 0)');
    horizonGlow.addColorStop(0.55, `rgba(220, 38, 38, ${0.38 * alpha})`);
    horizonGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(-width * 0.5, horizonY - 40, width * 2, 66);
    ctx.restore();

    // Trung tâm Hậu Cảnh: Nhật Thực Máu (Ultimate) hoặc Cổng Địa Ngục Khổng Lồ (Victory)
    const centerX = width * 0.5 - (camX * 0.08 % 140);
    if (isVictory) {
      // CÁNH CỔNG ĐỊA NGỤC KHỔNG LỒ (INFERNAL HELL GATE) — Căn vừa trọn khung hình Victory Zoom
      const gateY = horizonY + 18;
      const gateW = Math.min(280, width * 0.23);
      const gateH = Math.min(228, height * 0.34);

      // Vòng xoáy tà khí đỏ đen bên trong lòng cổng
      const portalGrad = ctx.createRadialGradient(centerX, gateY - gateH * 0.48, 14, centerX, gateY - gateH * 0.48, gateW * 0.62);
      portalGrad.addColorStop(0, `rgba(254, 240, 138, ${0.38 * alpha})`);
      portalGrad.addColorStop(0.32, `rgba(220, 38, 38, ${0.58 * alpha})`);
      portalGrad.addColorStop(0.70, `rgba(69, 10, 10, ${0.72 * alpha})`);
      portalGrad.addColorStop(1, 'rgba(9, 4, 6, 0)');
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.ellipse(centerX, gateY - gateH * 0.48, gateW * 0.52, gateH * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hai trụ đá Quỷ Môn khắc cổ tự dung nham
      ctx.fillStyle = `rgba(10, 4, 7, ${0.95 * alpha})`;
      ctx.strokeStyle = `rgba(185, 28, 28, ${0.78 * alpha})`;
      ctx.lineWidth = 2.2;
      const pillarW = 22;
      ctx.fillRect(centerX - gateW * 0.5 - pillarW * 0.5, gateY - gateH, pillarW, gateH);
      ctx.strokeRect(centerX - gateW * 0.5 - pillarW * 0.5, gateY - gateH, pillarW, gateH);
      ctx.fillRect(centerX + gateW * 0.5 - pillarW * 0.5, gateY - gateH, pillarW, gateH);
      ctx.strokeRect(centerX + gateW * 0.5 - pillarW * 0.5, gateY - gateH, pillarW, gateH);

      // Xà phụ (Nuki) nối 2 trụ
      ctx.fillRect(centerX - gateW * 0.60, gateY - gateH + 34, gateW * 1.20, 14);
      ctx.strokeRect(centerX - gateW * 0.60, gateY - gateH + 34, gateW * 1.20, 14);

      // Cổ tự dung nham phát sáng khắc dọc hai trụ cổng
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.78 * alpha * (0.8 + 0.2 * Math.sin(now * 4))})`;
      ctx.lineWidth = 2.0;
      for (const side of [-1, 1]) {
        const px = centerX + side * gateW * 0.5;
        for (let r = 0; r < 4; r++) {
          const ry = gateY - gateH + 62 + r * 38;
          ctx.beginPath();
          ctx.moveTo(px - 5, ry); ctx.lineTo(px + 5, ry + 7);
          ctx.moveTo(px + 4, ry); ctx.lineTo(px - 4, ry + 11);
          ctx.stroke();
        }
      }

      // Mái xà ngang Torii cong vút + ấn sừng quỷ ở đỉnh
      ctx.fillStyle = `rgba(10, 4, 7, ${0.96 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(centerX - gateW * 0.74, gateY - gateH - 16);
      ctx.quadraticCurveTo(centerX, gateY - gateH + 10, centerX + gateW * 0.74, gateY - gateH - 16);
      ctx.lineTo(centerX + gateW * 0.64, gateY - gateH + 10);
      ctx.quadraticCurveTo(centerX, gateY - gateH + 28, centerX - gateW * 0.64, gateY - gateH + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(234, 88, 12, ${0.78 * alpha})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ấn Quỷ Vương & cặp sừng ở đỉnh cổng
      ctx.fillStyle = `rgba(220, 38, 38, ${0.92 * alpha})`;
      ctx.beginPath();
      ctx.arc(centerX, gateY - gateH + 8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.88 * alpha})`;
      ctx.beginPath(); ctx.arc(centerX, gateY - gateH + 8, 7.5, 0, Math.PI * 2); ctx.stroke();
    } else {
      // CHIÊU CUỐI: NHẬT THỰC HỎA NGỤC & VẾT RẠCH KHÔNG GIAN DUNG NHAM
      const sunY = height * 0.28;
      const eclipseHalo = ctx.createRadialGradient(centerX, sunY, 34, centerX, sunY, 220);
      eclipseHalo.addColorStop(0, `rgba(254, 240, 138, ${0.52 * alpha})`);
      eclipseHalo.addColorStop(0.28, `rgba(234, 88, 12, ${0.44 * alpha})`);
      eclipseHalo.addColorStop(0.62, `rgba(153, 27, 27, ${0.24 * alpha})`);
      eclipseHalo.addColorStop(1, 'rgba(69, 10, 10, 0)');
      ctx.fillStyle = eclipseHalo;
      ctx.beginPath(); ctx.arc(centerX, sunY, 220, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = `rgba(10, 4, 7, ${0.95 * alpha})`;
      ctx.beginPath(); ctx.arc(centerX, sunY, 64, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.92 * alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(centerX, sunY, 67, 0, Math.PI * 2); ctx.stroke();
    }

    // LỚP 2 (TRUNG CẢNH — PARALLAX 0.45x): Mặt đất nứt dung nham + Cột lửa lớn hai bên khung hình
    const midShift = -(camX * 0.45);
    const floorGrad = ctx.createLinearGradient(0, horizonY - 12, 0, height);
    floorGrad.addColorStop(0, `rgba(30, 8, 10, ${0.72 * alpha})`);
    floorGrad.addColorStop(0.45, `rgba(18, 6, 8, ${0.55 * alpha})`);
    floorGrad.addColorStop(1, `rgba(9, 4, 6, ${0.80 * alpha})`);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY - 12, width, height - horizonY + 12);

    // Các vết nứt dung nham phát sáng uốn lượn dưới mặt đất
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const crackPulse = 0.72 + 0.28 * Math.sin(now * 4.5);
    const crackBaseX = (midShift % 320);
    for (let c = -1; c <= Math.ceil(width / 320) + 1; c++) {
      const cx0 = crackBaseX + c * 320 + 60;
      const cy0 = horizonY + 34 + ((c & 1) * 28);
      ctx.strokeStyle = `rgba(220, 38, 38, ${0.65 * alpha * crackPulse})`;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(cx0 + 68, cy0 + 18);
      ctx.lineTo(cx0 + 145, cy0 - 6);
      ctx.lineTo(cx0 + 220, cy0 + 24);
      ctx.stroke();

      ctx.strokeStyle = `rgba(254, 240, 138, ${0.75 * alpha * crackPulse})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();

    // Hai cụm cột lửa khổng lồ chuyển động sống động hai bên rìa sân đấu (giữ thoáng vùng trung tâm)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pillars = isVictory ? [
      [width * 0.25, 86, 215, 1.1],
      [width * 0.32, 64, 165, 2.4],
      [width * 0.68, 64, 165, 3.8],
      [width * 0.75, 86, 215, 5.1]
    ] : [
      [width * 0.08, 96, 260, 1.1],
      [width * 0.16, 70, 210, 2.4],
      [width * 0.84, 70, 210, 3.8],
      [width * 0.92, 96, 260, 5.1]
    ];
    for (const [px, pw, ph, seed] of pillars) {
      this._drawOniFlameTongue(ctx, px, horizonY + 52, pw, ph, alpha * 0.92, now, seed);
    }
    ctx.restore();

    // Ánh sáng hỏa ngục phản chiếu ấm lên nhân vật & trung tâm sàn đấu
    const floorReflect = ctx.createRadialGradient(width * 0.5, horizonY + 40, 40, width * 0.5, horizonY + 40, width * 0.55);
    floorReflect.addColorStop(0, `rgba(234, 88, 12, ${0.18 * alpha})`);
    floorReflect.addColorStop(0.65, `rgba(185, 28, 28, ${0.10 * alpha})`);
    floorReflect.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floorReflect;
    ctx.fillRect(0, horizonY - 110, width, height - horizonY + 110);

    // Tàn lửa, tro bay & khói đen hậu cảnh (pooled, capped, radial smoke feathering)
    const dp = this._oniDomainParticles;
    if (Array.isArray(dp)) {
      for (let i = 0; i < dp.length; i++) {
        const pt = dp[i];
        if (pt.fg) continue;
        const px = pt.nx * width;
        const py = pt.ny * height;
        if (pt.kind === 'smoke') {
          const sg = ctx.createRadialGradient(px, py, 2, px, py, pt.size);
          sg.addColorStop(0, `rgba(12, 5, 8, ${0.32 * alpha})`);
          sg.addColorStop(1, 'rgba(12, 5, 8, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(px, py, pt.size, 0, Math.PI * 2); ctx.fill();
        } else if (pt.kind === 'ash') {
          ctx.fillStyle = `rgba(161, 161, 170, ${0.42 * alpha})`;
          ctx.fillRect(px, py, pt.size, pt.size * 0.6);
        } else {
          const glow = pt.heat > 0.66 ? '#fef08a' : (pt.heat > 0.33 ? '#f97316' : '#ef4444');
          ctx.fillStyle = glow;
          ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(now * 7 + pt.phase));
          ctx.beginPath(); ctx.arc(px, py, pt.size, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    ctx.restore();
  }

  // LỚP 3 (TIỀN CẢNH — PARALLAX 1.25x): Lửa góc viền, tàn lửa & nhiệt quang biên không che trung tâm
  renderOniInfernalForeground(ctx, width, height, camera) {
    if (!this._oniDomainTimer || this._oniDomainTimer <= 0) return;
    const maxT = Math.max(0.5, this._oniDomainMax || 2.45);
    const rem = this._oniDomainTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.26);
    const fadeOut = Math.min(1, rem / 0.55);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const camX = (camera && Number.isFinite(camera.x)) ? camera.x : 0;
    const fgShift = -((camX * 0.25) % 80);

    ctx.save();
    // Ngọn lửa tiền cảnh ép sát 2 góc dưới trái/phải (tạo khung điện ảnh, không che nhân vật & HUD)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this._drawOniFlameTongue(ctx, width * 0.04 + fgShift * 0.2, height + 10, 76, 145, alpha * 0.72, now * 1.15, 7.2);
    this._drawOniFlameTongue(ctx, width * 0.96 + fgShift * 0.2, height + 10, 76, 145, alpha * 0.72, now * 1.15, 9.4);
    ctx.restore();

    // Hạt tàn lửa tiền cảnh bay lướt nhanh hơn
    const dp = this._oniDomainParticles;
    if (Array.isArray(dp)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < dp.length; i++) {
        const pt = dp[i];
        if (!pt.fg) continue;
        const px = ((pt.nx * width + fgShift) % width + width) % width;
        const py = pt.ny * height;
        ctx.fillStyle = pt.heat > 0.5 ? `rgba(254, 240, 138, ${0.85 * alpha})` : `rgba(249, 115, 22, ${0.8 * alpha})`;
        ctx.beginPath(); ctx.arc(px, py, pt.size * 1.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Viền nhiệt đỏ sẫm nhẹ quanh mép khung hình (không phủ đỏ giữa màn hình)
    const rim = ctx.createRadialGradient(width * 0.5, height * 0.48, height * 0.34, width * 0.5, height * 0.48, width * 0.74);
    rim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(0.75, `rgba(127, 29, 29, ${0.14 * alpha})`);
    rim.addColorStop(1, `rgba(69, 10, 10, ${0.42 * alpha})`);
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // HỆ THỐNG BACKGROUND ĐÔ THỊ CYBERPUNK 2099 3 LỚP PARALLAX — CHIÊU CUỐI & VICTORY EMOTE NGÔ ĐÀO TỬ
  renderCyberpunkBackdrop(ctx, width, height, camera) {
    if (!this._cyberDomainTimer || this._cyberDomainTimer <= 0) return;
    const maxT = Math.max(0.5, this._cyberDomainMax || 2.65);
    const rem = this._cyberDomainTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.24);
    const fadeOut = Math.min(1, rem / 0.52);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const camX = (camera && Number.isFinite(camera.x)) ? camera.x : 0;
    const isVictory = (this._cyberDomainMode === 'victory');
    const horizonY = height * 0.72;

    ctx.save();

    // LỚP 1 (0.15x PARALLAX): Bầu trời đêm Synthwave & Thành phố Cao Ốc Neon 2099
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, `rgba(4, 7, 20, ${0.92 * alpha})`);
    sky.addColorStop(0.54, `rgba(18, 9, 44, ${0.86 * alpha})`);
    sky.addColorStop(0.76, `rgba(30, 17, 69, ${0.80 * alpha})`);
    sky.addColorStop(1, `rgba(6, 10, 26, ${0.90 * alpha})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const farShift = -(camX * 0.15) % (width * 0.5);
    ctx.save();
    ctx.translate(farShift, 0);
    const towers = [
      [-0.18, 0.08, 175], [-0.06, 0.09, 235], [0.08, 0.07, 155], [0.19, 0.08, 250],
      [0.32, 0.09, 190], [0.46, 0.07, 215], [0.60, 0.08, 240], [0.74, 0.09, 175],
      [0.88, 0.08, 245], [1.02, 0.09, 195], [1.18, 0.08, 220]
    ];
    for (let i = 0; i < towers.length; i++) {
      const [rx, rw, bh] = towers[i];
      const bx = width * rx, bw = width * rw;
      ctx.fillStyle = `rgba(9, 13, 30, ${0.94 * alpha})`;
      ctx.fillRect(bx, horizonY - bh, bw, bh + 18);
      ctx.strokeStyle = i % 2 === 0 ? `rgba(0, 245, 255, ${0.34 * alpha})` : `rgba(217, 70, 239, ${0.34 * alpha})`;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx, horizonY - bh, bw, bh + 18);
      // Cửa sổ đèn neon lưới
      ctx.fillStyle = i % 3 === 0 ? `rgba(250, 204, 21, ${0.36 * alpha})` : `rgba(0, 245, 255, ${0.28 * alpha})`;
      for (let wy = horizonY - bh + 16; wy < horizonY - 14; wy += 18) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if (((Math.floor(wx + wy) + i) % 4) === 0) ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    ctx.restore();

    // Trung tâm Hậu Cảnh: Nhật Thực Thái Cực Hologram (Ultimate) hoặc Cổng Torii Neon 2099 (Victory)
    const centerX = width * 0.5 - (camX * 0.08 % 140);
    if (isVictory) {
      const gateY = horizonY + 16;
      const gateW = Math.min(285, width * 0.24);
      const gateH = Math.min(230, height * 0.34);

      const portalGlow = ctx.createRadialGradient(centerX, gateY - gateH * 0.48, 12, centerX, gateY - gateH * 0.48, gateW * 0.65);
      portalGlow.addColorStop(0, `rgba(250, 204, 21, ${0.32 * alpha})`);
      portalGlow.addColorStop(0.38, `rgba(0, 245, 255, ${0.42 * alpha})`);
      portalGlow.addColorStop(0.75, `rgba(217, 70, 239, ${0.24 * alpha})`);
      portalGlow.addColorStop(1, 'rgba(4, 7, 20, 0)');
      ctx.fillStyle = portalGlow;
      ctx.beginPath(); ctx.ellipse(centerX, gateY - gateH * 0.48, gateW * 0.54, gateH * 0.52, 0, 0, Math.PI * 2); ctx.fill();

      // Trụ Cổng Neon Cyber Torii
      ctx.fillStyle = `rgba(8, 12, 28, ${0.95 * alpha})`;
      ctx.strokeStyle = `rgba(0, 245, 255, ${0.88 * alpha})`;
      ctx.lineWidth = 2.4;
      const pw = 20;
      ctx.fillRect(centerX - gateW * 0.5 - pw * 0.5, gateY - gateH, pw, gateH);
      ctx.strokeRect(centerX - gateW * 0.5 - pw * 0.5, gateY - gateH, pw, gateH);
      ctx.fillRect(centerX + gateW * 0.5 - pw * 0.5, gateY - gateH, pw, gateH);
      ctx.strokeRect(centerX + gateW * 0.5 - pw * 0.5, gateY - gateH, pw, gateH);

      // Xà phụ & Mái Torii Neon Magenta-Gold
      ctx.fillRect(centerX - gateW * 0.60, gateY - gateH + 34, gateW * 1.20, 12);
      ctx.strokeStyle = `rgba(217, 70, 239, ${0.85 * alpha})`;
      ctx.strokeRect(centerX - gateW * 0.60, gateY - gateH + 34, gateW * 1.20, 12);

      ctx.fillStyle = `rgba(8, 12, 28, ${0.96 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(centerX - gateW * 0.72, gateY - gateH - 14);
      ctx.quadraticCurveTo(centerX, gateY - gateH + 10, centerX + gateW * 0.72, gateY - gateH - 14);
      ctx.lineTo(centerX + gateW * 0.62, gateY - gateH + 10);
      ctx.quadraticCurveTo(centerX, gateY - gateH + 26, centerX - gateW * 0.62, gateY - gateH + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(0, 245, 255, ${0.92 * alpha})`;
      ctx.stroke();

      // Huy hiệu Thái Cực Vàng-Lam ở đỉnh cổng
      ctx.fillStyle = `rgba(250, 204, 21, ${0.92 * alpha})`;
      ctx.beginPath(); ctx.arc(centerX, gateY - gateH + 8, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(0, 245, 255, ${0.92 * alpha})`;
      ctx.beginPath(); ctx.arc(centerX, gateY - gateH + 8, 11, 0, Math.PI); ctx.fill();
    } else {
      // CHIÊU CUỐI: MẶT TRỜI SỐ THÁI CỰC HOLOGRAM XOAY VÒNG
      const sunY = height * 0.28;
      const halo = ctx.createRadialGradient(centerX, sunY, 30, centerX, sunY, 210);
      halo.addColorStop(0, `rgba(0, 245, 255, ${0.52 * alpha})`);
      halo.addColorStop(0.36, `rgba(217, 70, 239, ${0.34 * alpha})`);
      halo.addColorStop(0.72, `rgba(56, 189, 248, ${0.14 * alpha})`);
      halo.addColorStop(1, 'rgba(4, 7, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(centerX, sunY, 210, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(centerX, sunY);
      ctx.rotate(now * 1.1);
      ctx.strokeStyle = `rgba(0, 245, 255, ${0.88 * alpha})`; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.82 * alpha})`; ctx.lineWidth = 2.0;
      ctx.strokeRect(-54, -54, 108, 108);
      ctx.fillStyle = `rgba(0, 245, 255, ${0.42 * alpha})`;
      ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.fillStyle = `rgba(217, 70, 239, ${0.42 * alpha})`;
      ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.restore();
    }

    // LỚP 2 (0.45x PARALLAX): Sàn lưới Synthwave phát sáng + Cột Plasma Hologram hai bên
    const midShift = -(camX * 0.45);
    const floorGrad = ctx.createLinearGradient(0, horizonY - 8, 0, height);
    floorGrad.addColorStop(0, `rgba(17, 10, 40, ${0.78 * alpha})`);
    floorGrad.addColorStop(0.5, `rgba(7, 13, 32, ${0.65 * alpha})`);
    floorGrad.addColorStop(1, `rgba(3, 6, 18, ${0.85 * alpha})`);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY - 8, width, height - horizonY + 8);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Đường chân trời & các đường lưới phối cảnh Synthwave
    ctx.strokeStyle = `rgba(217, 70, 239, ${0.58 * alpha})`;
    ctx.lineWidth = 2.0;
    for (let row = 0; row < 5; row++) {
      const gy = horizonY + row * row * 8.5;
      if (gy <= height) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
      }
    }
    const gridOff = (midShift % 120);
    ctx.strokeStyle = `rgba(0, 245, 255, ${0.40 * alpha})`;
    ctx.lineWidth = 1.6;
    for (let g = -2; g <= Math.ceil(width / 120) + 2; g++) {
      const topX = width * 0.5 + (g * 120 + gridOff - width * 0.5) * 0.52;
      const botX = g * 120 + gridOff;
      ctx.beginPath(); ctx.moveTo(topX, horizonY); ctx.lineTo(botX, height); ctx.stroke();
    }

    // Cột năng lượng Plasma 2 bên khung hình (căn theo zoomed victory vs full ultimate)
    const pylons = isVictory ? [width * 0.25, width * 0.75] : [width * 0.10, width * 0.90];
    for (let i = 0; i < pylons.length; i++) {
      const px = pylons[i];
      const pGrad = ctx.createLinearGradient(px, horizonY + 40, px, horizonY - 210);
      pGrad.addColorStop(0, `rgba(0, 245, 255, ${0.75 * alpha})`);
      pGrad.addColorStop(0.5, `rgba(217, 70, 239, ${0.42 * alpha})`);
      pGrad.addColorStop(1, 'rgba(0, 245, 255, 0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px - 14, horizonY - 210, 28, 250);
    }
    ctx.restore();

    // Hạt mưa số & đốm sáng neon hậu cảnh (pooled)
    const cp = this._cyberDomainParticles;
    if (Array.isArray(cp)) {
      for (let i = 0; i < cp.length; i++) {
        const pt = cp[i];
        if (pt.fg) continue;
        const px = pt.nx * width;
        const py = pt.ny * height;
        ctx.globalAlpha = alpha * (0.55 + 0.35 * Math.sin(now * 6 + pt.phase));
        if (pt.kind === 'rain') {
          ctx.strokeStyle = pt.tone;
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + pt.size); ctx.stroke();
        } else if (pt.kind === 'cube') {
          ctx.strokeStyle = pt.tone;
          ctx.lineWidth = 1.3;
          ctx.strokeRect(px - pt.size, py - pt.size, pt.size * 2, pt.size * 2);
        } else {
          ctx.fillStyle = pt.tone;
          ctx.beginPath(); ctx.arc(px, py, pt.size, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // LỚP 3 (1.25x TIỀN CẢNH): Tia mưa số, ô dữ liệu góc viền & viền sáng Cyberpunk (không che trung tâm/HUD)
  renderCyberpunkForeground(ctx, width, height, camera) {
    if (!this._cyberDomainTimer || this._cyberDomainTimer <= 0) return;
    const maxT = Math.max(0.5, this._cyberDomainMax || 2.65);
    const rem = this._cyberDomainTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.24);
    const fadeOut = Math.min(1, rem / 0.52);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const camX = (camera && Number.isFinite(camera.x)) ? camera.x : 0;
    const fgShift = -((camX * 0.25) % 80);

    ctx.save();
    const cp = this._cyberDomainParticles;
    if (Array.isArray(cp)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < cp.length; i++) {
        const pt = cp[i];
        if (!pt.fg) continue;
        const px = ((pt.nx * width + fgShift) % width + width) % width;
        if (px > width * 0.16 && px < width * 0.84) continue; // Giữ sạch vùng trung tâm giao tranh
        const py = pt.ny * height;
        ctx.globalAlpha = alpha * 0.85;
        if (pt.kind === 'rain') {
          ctx.strokeStyle = pt.tone; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + pt.size * 1.2); ctx.stroke();
        } else {
          ctx.fillStyle = pt.tone;
          ctx.fillRect(px - pt.size, py - pt.size, pt.size * 2, pt.size * 2);
        }
      }
      ctx.restore();
    }

    // Khung quét Cyberpunk góc dưới trái/phải
    ctx.strokeStyle = `rgba(0, 245, 255, ${0.42 * alpha})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(22, height - 64); ctx.lineTo(22, height - 22); ctx.lineTo(74, height - 22);
    ctx.moveTo(width - 22, height - 64); ctx.lineTo(width - 22, height - 22); ctx.lineTo(width - 74, height - 22);
    ctx.stroke();

    const rim = ctx.createRadialGradient(width * 0.5, height * 0.48, height * 0.36, width * 0.5, height * 0.48, width * 0.74);
    rim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rim.addColorStop(0.78, `rgba(14, 116, 144, ${0.12 * alpha})`);
    rim.addColorStop(1, `rgba(88, 28, 135, ${0.34 * alpha})`);
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Nền Thành Phố Đêm Mờ Ảo Ánh Trăng cho Chiêu Cuối & Chiến Thắng Siêu Trộm Ánh Trăng
  renderPhantomMoonCityBackdrop(ctx, width, height) {
    if (!this._phantomCityTimer || this._phantomCityTimer <= 0) return;
    const maxT = Math.max(0.5, this._phantomCityMax || 2.6);
    const rem = this._phantomCityTimer;
    const elapsed = maxT - rem;
    const fadeIn = Math.min(1, elapsed / 0.28);
    const fadeOut = Math.min(1, rem / 0.45);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    if (alpha <= 0.01) return;

    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    ctx.save();
    // 1. Màn đêm lam đậm mờ ảo phủ nền hậu cảnh
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, `rgba(7, 15, 38, ${0.74 * alpha})`);
    sky.addColorStop(0.62, `rgba(18, 32, 68, ${0.58 * alpha})`);
    sky.addColorStop(1, `rgba(12, 22, 48, ${0.32 * alpha})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Vầng trăng tròn bạc khổng lồ phát sáng giữa bầu trời đêm
    const mx = width * 0.56, my = height * 0.25;
    const moonHalo = ctx.createRadialGradient(mx, my, 38, mx, my, 250);
    moonHalo.addColorStop(0, `rgba(248, 250, 252, ${0.88 * alpha})`);
    moonHalo.addColorStop(0.28, `rgba(224, 242, 254, ${0.56 * alpha})`);
    moonHalo.addColorStop(0.62, `rgba(56, 189, 248, ${0.20 * alpha})`);
    moonHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath(); ctx.arc(mx, my, 250, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = `rgba(248, 250, 252, ${0.82 * alpha})`;
    ctx.beginPath(); ctx.arc(mx, my, 76, 0, Math.PI * 2); ctx.fill();

    // 3. Đường chân trời Thành Phố Cao Ốc Đêm mờ ảo (2 tầng chiều sâu + cửa sổ đèn vàng/xanh)
    const horizonY = height * 0.74;
    const farBuildings = [
      [0.02, 0.06, 150], [0.09, 0.05, 195], [0.15, 0.07, 130], [0.23, 0.06, 230],
      [0.31, 0.05, 175], [0.38, 0.08, 215], [0.47, 0.05, 145], [0.53, 0.06, 245],
      [0.61, 0.07, 185], [0.69, 0.06, 225], [0.77, 0.05, 160], [0.83, 0.07, 205],
      [0.91, 0.07, 140]
    ];
    ctx.fillStyle = `rgba(15, 25, 52, ${0.52 * alpha})`;
    for (const [rx, rw, bh] of farBuildings) {
      const bx = width * rx, bw = width * rw;
      ctx.fillRect(bx, horizonY - bh, bw, bh + height * 0.14);
      // Cửa sổ bokeh mờ lấp lánh nhẹ
      ctx.fillStyle = `rgba(186, 230, 253, ${0.24 * alpha})`;
      for (let wy = horizonY - bh + 16; wy < horizonY - 12; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if (((Math.floor(wx + wy) * 13) % 7) < 3) {
            ctx.fillRect(wx, wy, 5, 7);
          }
        }
      }
      ctx.fillStyle = `rgba(15, 25, 52, ${0.52 * alpha})`;
    }

    // Tầng cao ốc tiền cảnh mờ đậm hơn + ánh đèn vàng ấm
    const nearBuildings = [
      [0.00, 0.08, 120], [0.11, 0.07, 168], [0.26, 0.06, 142], [0.41, 0.07, 182],
      [0.64, 0.08, 155], [0.79, 0.07, 174], [0.90, 0.10, 126]
    ];
    for (let i = 0; i < nearBuildings.length; i++) {
      const [rx, rw, bh] = nearBuildings[i];
      const bx = width * rx, bw = width * rw;
      ctx.fillStyle = `rgba(9, 15, 34, ${0.62 * alpha})`;
      ctx.fillRect(bx, horizonY - bh + 18, bw, bh + height * 0.14);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.26 * alpha})`;
      for (let wy = horizonY - bh + 32; wy < horizonY - 4; wy += 18) {
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 16) {
          if (((Math.floor(wx * 3 + wy) + i) % 5) === 0) {
            ctx.fillRect(wx, wy, 6, 8);
          }
        }
      }
    }

    // 4. Sương mù ánh trăng mỏng trôi ngang đường chân trời
    const mist = ctx.createLinearGradient(0, horizonY - 65, 0, horizonY + 85);
    mist.addColorStop(0, 'rgba(224, 242, 254, 0)');
    mist.addColorStop(0.5, `rgba(186, 230, 253, ${0.24 * alpha})`);
    mist.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 65, width, 150);

    // 5. Đốm sao ánh trăng lấp lánh nhẹ
    ctx.fillStyle = `rgba(255, 255, 255, ${0.65 * alpha})`;
    for (let s = 0; s < 24; s++) {
      const sx = ((s * 173 + 41) % 97) / 97 * width;
      const sy = ((s * 89 + 17) % 53) / 53 * (height * 0.48);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * 2.4 + s));
      ctx.globalAlpha = tw * alpha * 0.75;
      ctx.beginPath(); ctx.arc(sx, sy, 1.3 + (s % 2) * 0.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Vẽ các hiệu ứng lớp phủ màn hình (Screen overlays, Rain & Cinematic Ultimate)
  renderScreen(ctx, width, height) {
    ctx.save();

    // 1. Hiệu ứng Thời Tiết & Khí Quyển Theo Màn (Atmospheric Weather)
    if (this.isRaining || this.isStorming) {
      const stormColor = this.isStorming ? 'rgba(239, 68, 68, 0.32)' : 'rgba(180, 210, 240, 0.28)';
      const slant = this.isStorming ? 7 : 4;
      ctx.strokeStyle = stormColor;
      ctx.lineWidth = this.isStorming ? 1.5 : 1.2;
      ctx.beginPath();
      for (const r of this.rainDrops) {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - slant, r.y + r.length);
      }
      ctx.stroke();
    }

    // 2. Trình diễn Điện ảnh Tuyệt Kỹ (Cinematic Letterbox, Anime Speedlines & Martial Banner)
    if (this.cinematic && this.cinematic.active) {
      const c = this.cinematic;
      const progress = c.timer / c.maxTimer; // 1 -> 0
      const inPhase = progress > 0.8 ? (1 - progress) / 0.2 : (progress < 0.25 ? progress / 0.25 : 1);
      const barH = Math.round(52 * inPhase);

      // 2a. Letterbox Bars (Viền đen điện ảnh trên và dưới)
      if (barH > 0) {
        ctx.fillStyle = '#05070e';
        ctx.fillRect(0, 0, width, barH);
        ctx.fillRect(0, height - barH, width, barH);

        // Đường chỉ laser vàng / theme color phát sáng ở mép thanh đen
        ctx.strokeStyle = c.accent || '#ffd700';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, barH);
        ctx.lineTo(width, barH);
        ctx.stroke();

        ctx.strokeStyle = c.color || '#00f0ff';
        ctx.beginPath();
        ctx.moveTo(0, height - barH);
        ctx.lineTo(width, height - barH);
        ctx.stroke();
      }

      // 2b. Dark Vignette (Tập trung ánh nhìn vào trung tâm nhân vật)
      const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.2, width * 0.5, height * 0.5, width * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(3, 7, 18, ${0.65 * inPhase})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      // 2b-oni. Cutscene Độc Quyền Code-Rendered: QUỶ DẠ XOA — NHẬT THỰC & MẶT NẠ HẮC ÁM + VẾT CHÉM XÉ MÀN HÌNH
      if (c.style === 'oni_demon' && inPhase > 0.15) {
        const elapsed = 1 - progress; // 0 -> 1
        ctx.save();
        ctx.globalAlpha = Math.min(1, inPhase * 0.95);

        // Hào quang huyết ngục phủ màn hình
        const oniBg = ctx.createRadialGradient(width * 0.5, height * 0.42, 10, width * 0.5, height * 0.42, width * 0.58);
        oniBg.addColorStop(0, 'rgba(153, 27, 27, 0.36)');
        oniBg.addColorStop(0.55, 'rgba(69, 10, 10, 0.55)');
        oniBg.addColorStop(1, 'rgba(5, 5, 9, 0.78)');
        ctx.fillStyle = oniBg;
        ctx.fillRect(0, barH, width, height - barH * 2);

        // Vầng Nhật Thực Huyết Nguyệt ở trung tâm
        const mx = width * 0.5;
        const my = height * 0.42;
        const moonR = Math.min(width, height) * 0.20 * (0.85 + Math.min(1, elapsed * 3.5) * 0.15);
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(mx, my, moonR + 2, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mx, my, moonR + 8, 0, Math.PI * 2); ctx.stroke();

        // Mặt Nạ Quỷ Dạ Xoa Khổng Lồ trồi dần từ Nhật Thực với đôi mắt hổ phách phát sáng
        const maskScale = moonR / 62;
        ctx.save();
        ctx.translate(mx, my + 8);
        ctx.scale(maskScale, maskScale);
        // Hai Sừng Đỏ Khổng Lồ uốn cong
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-24, -22); ctx.quadraticCurveTo(-56, -54, -44, -84); ctx.quadraticCurveTo(-30, -56, -12, -28); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(24, -22); ctx.quadraticCurveTo(56, -54, 44, -84); ctx.quadraticCurveTo(30, -56, 12, -28); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Khối Mặt Nạ Đỏ Góc Cạnh
        const mGr = ctx.createLinearGradient(0, -34, 0, 42);
        mGr.addColorStop(0, '#ef4444');
        mGr.addColorStop(0.6, '#991b1b');
        mGr.addColorStop(1, '#450a0a');
        ctx.fillStyle = mGr;
        ctx.beginPath();
        ctx.moveTo(-34, -18); ctx.lineTo(0, -36); ctx.lineTo(34, -18);
        ctx.lineTo(38, 12); ctx.lineTo(20, 42); ctx.lineTo(0, 48); ctx.lineTo(-20, 42); ctx.lineTo(-38, 12);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6; ctx.stroke();

        // Trăng khuyết vàng trên trán Quỷ
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(0, -18, 7, 0.25, Math.PI * 1.75); ctx.stroke();

        // Đôi Mắt Hổ Phách Sắc Lẹm & Tia Lóe Anime
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(-7, 1); ctx.lineTo(-13, 8); ctx.lineTo(-28, 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(26, -6); ctx.lineTo(7, 1); ctx.lineTo(13, 8); ctx.lineTo(28, 3); ctx.closePath(); ctx.fill();
        if (elapsed > 0.18 && elapsed < 0.72) {
          const beamW = 68 * Math.sin(((elapsed - 0.18) / 0.54) * Math.PI);
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-18 - beamW, 1); ctx.lineTo(-18 + beamW, 1);
          ctx.moveTo(18 - beamW, 1); ctx.lineTo(18 + beamW, 1);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // Miệng quỷ & 4 nanh trắng
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.moveTo(-20, 20); ctx.lineTo(20, 20); ctx.lineTo(14, 34); ctx.lineTo(-14, 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(-16, 20); ctx.lineTo(-12, 31); ctx.lineTo(-8, 20);
        ctx.moveTo(16, 20); ctx.lineTo(12, 31); ctx.lineTo(8, 20);
        ctx.fill();
        ctx.restore();

        // Nhát Chém Katana Chéo Toàn Màn Hình lúc cao trào Cutscene (elapsed 0.42 -> 0.88)
        if (elapsed >= 0.38 && elapsed <= 0.90) {
          const cutP = Math.min(1, (elapsed - 0.38) / 0.16);
          const fadeCut = elapsed > 0.68 ? Math.max(0, 1 - (elapsed - 0.68) / 0.22) : 1;
          ctx.save();
          ctx.globalAlpha = fadeCut;
          ctx.globalCompositeOperation = 'lighter';
          const sx0 = 0, sy0 = height * 0.72;
          const sx1 = width * cutP, sy1 = height * 0.72 - (height * 0.52) * cutP;
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 22 * fadeCut;
          ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke();
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 9 * fadeCut;
          ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5 * fadeCut;
          ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 2c. Anime Speedlines (Tia tốc độ hướng tâm)
      if (c.speedlines && inPhase > 0.3) {
        ctx.save();
        ctx.translate(width * 0.5, height * 0.48);
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.45 * inPhase;
        for (const line of c.speedlines) {
          ctx.beginPath();
          const cos = Math.cos(line.angle);
          const sin = Math.sin(line.angle);
          ctx.moveTo(cos * line.dist, sin * line.dist);
          ctx.lineTo(cos * (line.dist + line.len), sin * (line.dist + line.len));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2d. Khung Banner Thư Pháp Tuyệt Kỹ (Martial Arts Calligraphic Banner)
      if (inPhase > 0.2) {
        ctx.save();
        ctx.globalAlpha = inPhase;
        const bannerW = Math.min(width * 0.88, 760);
        const bannerH = 74;
        const bx = (width - bannerW) * 0.5;
        const by = height - barH - bannerH - 14;

        // Nền kính mờ công nghệ cao
        const bgGrad = ctx.createLinearGradient(bx, by, bx + bannerW, by);
        bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
        bgGrad.addColorStop(0.2, 'rgba(15, 23, 42, 0.92)');
        bgGrad.addColorStop(0.5, 'rgba(11, 15, 25, 0.98)');
        bgGrad.addColorStop(0.8, 'rgba(15, 23, 42, 0.92)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(bx, by, bannerW, bannerH);

        // Viền ánh kim
        const borderGrad = ctx.createLinearGradient(bx, by, bx + bannerW, by);
        borderGrad.addColorStop(0, 'rgba(255,255,255,0)');
        borderGrad.addColorStop(0.3, c.color);
        borderGrad.addColorStop(0.5, '#ffffff');
        borderGrad.addColorStop(0.7, c.accent);
        borderGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = borderGrad;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bannerW, bannerH);

        // Dòng phụ đề trên: VIỆT VÕ TRẤN PHÁI • [TÊN NHÂN VẬT]
        ctx.textAlign = 'center';
        ctx.font = '900 12px "Montserrat", sans-serif';
        ctx.fillStyle = c.accent || '#ffd700';
        ctx.fillText(`⚡ TUYỆT KỸ TRẤN PHÁI • [ ${c.charName} ] ⚡`, width * 0.5, by + 24);

        // Tiêu đề tuyệt kỹ chính (Chữ lớn phát sáng rực rỡ)
        ctx.font = '900 30px "Cinzel", "Montserrat", sans-serif';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
        ctx.lineWidth = 6;
        ctx.strokeText(c.ultName, width * 0.5, by + 58);

        const textGrad = ctx.createLinearGradient(0, by + 30, 0, by + 65);
        textGrad.addColorStop(0, '#ffffff');
        textGrad.addColorStop(0.6, c.color);
        textGrad.addColorStop(1, c.accent);
        ctx.fillStyle = textGrad;
        ctx.fillText(c.ultName, width * 0.5, by + 58);
        ctx.restore();
      }
    }

    // 2e. Khoảnh Khắc Tuyệt Kỹ Thủy Mặc / Hắc Ám (Signature Finisher & Scissor-Kick Cut-in)
    if (this.finisherCutIn && this.finisherCutIn.active) {
      const fc = this.finisherCutIn;
      const p = fc.timer / fc.maxTimer;
      const env = p > 0.75 ? (1 - p) / 0.25 : (p < 0.3 ? p / 0.3 : 1);
      const camX = (window.game && window.game.camera) ? window.game.camera.x : 0;
      const camY = (window.game && window.game.camera) ? window.game.camera.y : 0;
      const focusX = Math.max(120, Math.min(width - 120, fc.worldX - camX));
      const focusY = Math.max(120, Math.min(height - 120, fc.worldY - camY));

      ctx.save();
      // Làm tối hậu cảnh kiểu thủy mặc tương phản cao
      const rad = ctx.createRadialGradient(focusX, focusY, 55, focusX, focusY, width * 0.7);
      rad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rad.addColorStop(0.45, `rgba(2, 6, 23, ${0.42 * env})`);
      rad.addColorStop(1, `rgba(2, 6, 23, ${0.78 * env})`);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      // Các đường tốc độ hội tụ vào điểm siết đòn
      ctx.translate(focusX, focusY);
      ctx.strokeStyle = fc.color || '#00f0ff';
      ctx.globalAlpha = 0.55 * env;
      for (const sl of fc.speedlines) {
        ctx.lineWidth = sl.width;
        ctx.beginPath();
        const c = Math.cos(sl.angle);
        const s = Math.sin(sl.angle);
        ctx.moveTo(c * sl.inner, s * sl.inner);
        ctx.lineTo(c * (sl.inner + sl.len), s * (sl.inner + sl.len));
        ctx.stroke();
      }

      // Vòng ấn chú chữ thập lóe sáng tại tâm va chạm
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = fc.accent || '#ffd700';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 48 + (1 - p) * 45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Hiệu ứng Màn hình Đỏ Huyết kết liễu Quỷ Dạ Xoa
    if ((this._crimsonScreenAlpha || 0) > 0.01) {
      const ca = Math.max(0, Math.min(0.85, this._crimsonScreenAlpha));
      ctx.save();
      ctx.fillStyle = `rgba(153, 27, 27, ${ca * 0.62})`;
      ctx.fillRect(0, 0, width, height);
      const rg = ctx.createRadialGradient(width * 0.5, height * 0.5, height * 0.22, width * 0.5, height * 0.5, width * 0.72);
      rg.addColorStop(0, 'rgba(220, 38, 38, 0.05)');
      rg.addColorStop(1, `rgba(69, 10, 10, ${Math.min(0.92, ca * 1.1)})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
      if ((this._crimsonScreenSlice || 0) > 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(254, 226, 226, ${this._crimsonScreenSlice * 0.9})`;
        ctx.lineWidth = 5 * this._crimsonScreenSlice;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.52);
        ctx.lineTo(width, height * 0.48);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Flash chớp trắng / đỏ / xanh
    if (this.flashAlpha > 0) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }
}

// Global Effect Manager
const effectManager = new EffectManager();
window.effectManager = effectManager;

window.EffectManager = EffectManager;
window.fxSettings = window.fxSettings || {
  reduceShake: false,
  reduceFlash: false,
  hideDamageNumbers: false,
  shakeScale: 1.0,
  load() {
    try {
      const saved = localStorage.getItem('vovinam_fx_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.reduceShake = !!parsed.reduceShake;
        this.reduceFlash = !!parsed.reduceFlash;
        this.hideDamageNumbers = !!parsed.hideDamageNumbers;
        if (typeof parsed.shakeScale === 'number') {
          this.shakeScale = parsed.shakeScale;
        } else {
          this.shakeScale = this.reduceShake ? 0.3 : 1.0;
        }
      }
    } catch (err) {}
  },
  save() {
    try {
      localStorage.setItem('vovinam_fx_settings', JSON.stringify({
        reduceShake: this.reduceShake,
        reduceFlash: this.reduceFlash,
        hideDamageNumbers: this.hideDamageNumbers,
        shakeScale: this.shakeScale
      }));
    } catch (err) {}
  }
};
window.fxSettings.load();
