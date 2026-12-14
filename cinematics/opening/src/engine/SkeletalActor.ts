import { CharDef, Weapon } from './Characters';
import { deg, clamp, lerp, smooth, rgba, shade, makeCanvas, TAU } from './util';

/* ============================================================
 *  POSE: mọi góc tính bằng ĐỘ, tuyệt đối (0 = rủ xuống, + = hướng về phía trước)
 * ============================================================ */
export interface Pose {
  lean: number; head: number;
  aF1: number; aF2: number; aB1: number; aB2: number; // vai (tuyệt đối) + khuỷu (tương đối)
  lF1: number; lF2: number; lB1: number; lB2: number; // đùi (tuyệt đối) + gối (tương đối)
  dx: number; air: number; rot: number; wep: number; back: number;
}
export const BASE: Pose = {
  lean: 6, head: 0, aF1: 40, aF2: 70, aB1: 25, aB2: 85,
  lF1: 20, lF2: -22, lB1: -18, lB2: -6, dx: 0, air: 0, rot: 0, wep: 0, back: 0,
};
type Key = [number, Partial<Pose>];
interface AnimDef { dur: number; loop: boolean; keys: Key[] }
const L = (dur: number, keys: Key[]): AnimDef => ({ dur, loop: true, keys: keys[keys.length - 1][0] < 1 ? [...keys, [1, keys[0][1]]] : keys });
const O = (dur: number, keys: Key[]): AnimDef => ({ dur, loop: false, keys });

const JAB = { lean: 14, aF1: 92, aF2: -2, aB1: 20, aB2: 100, lF1: 26, lF2: -28, dx: 14 };
const CROSS = { lean: 22, aB1: 92, aB2: -2, aF1: 30, aF2: 100, lF1: 30, lF2: -40, lB1: -24, lB2: -24, dx: 22 };
const ROUND = { lean: -22, lF1: 100, lF2: -8, lB1: -8, lB2: -4, aF1: -30, aF2: 30, aB1: 60, aB2: 40, dx: 14 };
const FRONTK = { lean: -12, lF1: 90, lF2: -4, lB1: -6, lB2: -4, aF1: 40, aF2: 90, aB1: 30, aB2: 100, dx: 10 };
const KNEE = { lean: 10, lF1: 108, lF2: -104, aF1: 60, aF2: 120, aB1: 60, aB2: 100, dx: 20 };
const ELBOW = { lean: 26, aF1: 100, aF2: -125, aB1: 30, aB2: 90, lF1: 34, lF2: -34, dx: 26 };
const BACKP = { back: 1, lean: 2, aF1: 8, aF2: 12, aB1: -4, aB2: 10, lF1: 7, lF2: -4, lB1: -7, lB2: -3 };
const STAND = { lean: -2, head: -3, aF1: 22, aF2: 78, aB1: -6, aB2: 40, lF1: 14, lF2: -8, lB1: -14, lB2: -6 };
const ARROG = { lean: -4, head: -8, aF1: -16, aF2: 12, aB1: -18, aB2: 14, lF1: 6, lF2: -4, lB1: -8, lB2: -2 };
const HOE_CARRY = { lean: 4, aF1: 50, aF2: 100, aB1: 40, aB2: 90 };
const HOE_WIND = { lean: -14, aF1: 150, aF2: 30, aB1: 140, aB2: 30, lF1: 20, lB1: -20, dx: -14 };
const HOE_SLAM = { lean: 40, aF1: 30, aF2: 25, aB1: 35, aB2: 25, lF1: 40, lF2: -35, lB1: -24, lB2: -10, dx: 26 };

export const ANIMS: Record<string, AnimDef> = {
  idle: L(2.4, [[0, {}], [0.5, { lean: 8, aF1: 44, aB1: 28, head: -2 }]]),
  idleBack: L(3, [[0, BACKP], [0.5, { ...BACKP, lean: 3.5, aF1: 11, aB1: -2 }]]),
  turn: O(1.8, [[0, BACKP], [0.3, BACKP], [0.6, { ...BACKP, back: 0.55, head: 18, lean: 4 }], [0.8, { back: 0, head: 6, lean: 6 }], [1, { back: 0, head: -2, lean: 8, aF1: 36, aF2: 80 }]]),
  guard: L(1.0, [[0, {}], [0.5, { lean: 9, lF1: 24, lB1: -20, aF1: 46 }]]),
  walk: L(0.9, [
    [0, { lean: 4, lF1: 28, lF2: -6, lB1: -24, lB2: -30, aF1: -22, aF2: 20, aB1: 26, aB2: 20 }],
    [0.5, { lean: 4, lF1: -24, lF2: -30, lB1: 28, lB2: -6, aF1: 26, aF2: 20, aB1: -22, aB2: 20 }],
  ]),
  run: L(0.5, [
    [0, { lean: 22, lF1: 62, lF2: -30, lB1: -40, lB2: -78, aF1: -50, aF2: 80, aB1: 55, aB2: 85, air: 12 }],
    [0.25, { lean: 22, lF1: 10, lF2: -45, lB1: 10, lB2: -95, aF1: 5, aF2: 90, aB1: 5, aB2: 90, air: 0 }],
    [0.5, { lean: 22, lF1: -40, lF2: -78, lB1: 62, lB2: -30, aF1: 55, aF2: 85, aB1: -50, aB2: 80, air: 12 }],
    [0.75, { lean: 22, lF1: 10, lF2: -95, lB1: 10, lB2: -45, aF1: 5, aF2: 90, aB1: 5, aB2: 90, air: 0 }],
  ]),
  combo: L(1.6, [
    [0, {}], [0.08, JAB], [0.17, {}], [0.26, CROSS], [0.36, { dx: 8 }], [0.46, ROUND], [0.58, { dx: 10 }],
    [0.66, KNEE], [0.78, ELBOW], [0.86, { dx: 12 }], [0.92, FRONTK], [1, {}],
  ]),
  punch: L(0.8, [[0, {}], [0.1, JAB], [0.25, {}], [0.35, CROSS], [0.5, {}], [0.6, JAB], [0.7, CROSS], [0.85, {}]]),
  kick: L(1.2, [
    [0, {}], [0.15, { lF1: 90, lF2: -110, lean: 0, dx: 6 }], [0.25, FRONTK], [0.42, {}], [0.6, { lean: -4, lF1: 80, lF2: -100, dx: 6 }],
    [0.7, ROUND], [0.88, {}],
  ]),
  flyKick: O(1.4, [
    [0, { lean: 20, lF1: 60, lF2: -90, lB1: -30, lB2: -60, aF1: -30, aF2: 60 }],
    [0.2, { air: 90, rot: -10, lean: -20, lF1: 70, lF2: -20, lB1: 20, lB2: -60, aF1: -40, aF2: 40, aB1: -30, aB2: 40 }],
    [0.45, { air: 140, rot: -32, lean: -34, lF1: 112, lF2: 0, lB1: 62, lB2: -8, aF1: -60, aF2: 20, aB1: -70, aB2: 20, dx: 30 }],
    [0.7, { air: 90, rot: -18, lean: -16, lF1: 90, lF2: -20, lB1: 40, lB2: -50, aF1: 30, aF2: 60, aB1: 20, aB2: 70, dx: 50 }],
    [1, { air: 0, lean: 16, lF1: 40, lF2: -50, lB1: -20, lB2: -30, dx: 60 }],
  ]),
  spinKick: L(1.4, [
    [0, {}], [0.18, { lean: 14, lF1: 30, lB1: -30, aF1: 30, aB1: 40 }], [0.3, { ...BACKP, lean: 14, aF1: 40, aB1: 50, lF1: 25, lB1: -25 }],
    [0.42, { back: 0.6, lean: -26, lF1: 104, lF2: -6, lB1: -6, aF1: -40, aF2: 30, aB1: 70, aB2: 30 }],
    [0.52, { back: 0, lean: -22, lF1: 98, lF2: -6, lB1: -8, aF1: -30, aB1: 60, dx: 12 }], [0.75, { dx: 6 }], [0.9, {}],
  ]),
  swingHeavy: L(2.0, [[0, HOE_CARRY], [0.3, HOE_WIND], [0.4, HOE_SLAM], [0.65, HOE_SLAM], [0.85, HOE_CARRY]]),
  hoeCarry: L(2.4, [[0, HOE_CARRY], [0.5, { ...HOE_CARRY, lean: 6, aF1: 54 }]]),
  lock: L(0.5, [[0, { lean: 26, aF1: 70, aF2: 20, aB1: 60, aB2: 20, lF1: 36, lF2: -32, lB1: -26, lB2: -8, dx: 20 }], [0.5, { lean: 31, aF1: 74, aF2: 18, aB1: 64, aB2: 18, lF1: 38, lF2: -34, lB1: -28, lB2: -8, dx: 26 }]]),
  drawSword: O(1.8, [
    [0, { lean: 4, aF1: 8, aF2: 14, aB1: 20, aB2: 40, wep: 150 }], [0.3, { lean: 2, aF1: 20, aF2: 40, aB1: 16, aB2: 70, wep: 120 }],
    [0.55, { lean: -4, aF1: 80, aF2: 60, wep: 20 }], [0.75, { lean: -8, aF1: 135, aF2: 25, aB1: 30, aB2: 80, wep: 0 }],
    [1, { lean: 12, aF1: 84, aF2: 6, aB1: 22, aB2: 100, lF1: 30, lF2: -30, dx: 14, wep: 0 }],
  ]),
  duel: L(1.6, [
    [0, { aF1: 60, aF2: 30 }], [0.15, { aF1: 150, aF2: 20, lean: -6 }], [0.3, { aF1: 80, aF2: 0, lean: 20, dx: 22, lF1: 34, lF2: -30 }],
    [0.5, { aF1: 55, aF2: 40, dx: 6 }], [0.65, { aF1: 90, aF2: 0, lean: 24, dx: 30, lF1: 40, lF2: -34 }], [0.85, { aF1: 60, aF2: 30 }],
  ]),
  dualDance: L(1.4, [
    [0, { aF1: 80, aF2: 20, aB1: 70, aB2: 20 }], [0.25, { aF1: 150, aF2: 10, aB1: -30, aB2: 60, lean: -6 }],
    [0.5, { aF1: 20, aF2: 30, aB1: 140, aB2: 10, lean: 16, dx: 20, back: 0.5 }], [0.75, { aF1: 90, aF2: 0, aB1: 90, aB2: 0, lean: 24, dx: 30, lF1: 36, lF2: -30 }],
  ]),
  block: L(0.5, [[0, { lean: 10, aF1: 80, aF2: 100, aB1: 70, aB2: 100, lF1: 24 }], [0.5, { lean: 12, aF1: 84, aF2: 98, aB1: 74, aB2: 98, lF1: 26 }]]),
  dodge: L(1.2, [[0, {}], [0.15, { lean: -28, dx: -34, head: -6, lF1: 10, lB1: -30 }], [0.5, { lean: -30, dx: -38, head: -6, lF1: 10, lB1: -30 }], [0.7, {}]]),
  hit: O(0.7, [[0, {}], [0.12, { lean: -30, head: -18, aF1: -20, aF2: 30, aB1: -10, aB2: 30, lF1: 10, lB1: -30, dx: -14 }], [0.5, { lean: -18, head: -10, aF1: 0, aF2: 40, dx: -16 }], [1, { lean: -8, dx: -10 }]]),
  fly: O(1.0, [
    [0, { lean: -20, head: -14, aF1: -20, aB1: -10 }], [0.2, { air: 50, rot: -40, lean: -30, aF1: -50, aF2: 20, aB1: -40, aB2: 20, lF1: 40, lB1: 10 }],
    [0.6, { air: 30, rot: -80, lean: -20, aF1: -40, aB1: -40, lF1: 30, lF2: -30 }],
    [1, { air: -76, rot: -90, lean: 0, aF1: 0, aF2: 10, aB1: -10, aB2: 10, lF1: 10, lF2: -10, lB1: 0, lB2: -10 }],
  ]),
  down: O(0.1, [[0, { air: -76, rot: -90, lean: 0, aF1: 0, aF2: 10, aB1: -10, aB2: 10, lF1: 10, lF2: -10, lB1: 0, lB2: -10 }], [1, { air: -76, rot: -90, lean: 0, aF1: 0, aF2: 10, aB1: -10, aB2: 10, lF1: 10, lF2: -10, lB1: 0, lB2: -10 }]]),
  kneelRise: O(2.0, [
    [0, { lF1: 92, lF2: -92, lB1: -22, lB2: -100, lean: 18, head: 20, aF1: 70, aF2: 25, aB1: 20, aB2: 30 }],
    [0.5, { lF1: 92, lF2: -92, lB1: -22, lB2: -100, lean: 20, head: 22, aF1: 70, aF2: 25, aB1: 20, aB2: 30 }],
    [0.68, { lean: 8, lF1: 30, lF2: -40, lB1: -10, lB2: -10, aF1: 60, aF2: 40, aB1: 40, aB2: 60 }],
    [0.8, { air: 30, lean: -12, aF1: 150, aF2: 20, aB1: 130, aB2: 20, lF1: 40, lF2: -50, lB1: -10, lB2: -70, wep: 0 }],
    [0.9, { lean: 36, aF1: 40, aF2: 30, aB1: 40, aB2: 30, lF1: 40, lF2: -34, lB1: -26, lB2: -10, dx: 30 }],
    [1, { lean: 30, aF1: 44, aF2: 30, aB1: 44, aB2: 30, lF1: 36, lF2: -34, lB1: -24, lB2: -10, dx: 30 }],
  ]),
  cast: L(1.6, [[0, {}], [0.3, { aF1: -40, aF2: 80, lean: -8 }], [0.45, { aF1: 100, aF2: -10, lean: 16, dx: 14, lF1: 30, lF2: -30 }], [0.7, { dx: 8 }]]),
  lighter: O(2.4, [[0, { aF1: 30, aF2: 70 }], [0.4, { aF1: 50, aF2: 105, head: -3 }], [0.75, { aF1: 50, aF2: 130, head: -6 }], [1, { aF1: 50, aF2: 118, head: -5 }]]),
  heroic: L(3, [[0, STAND], [0.5, { ...STAND, lean: 0, head: -4, aF1: 24 }]]),
  epic: L(3.2, [
    [0, { lean: -2, head: -4, aF1: 28, aF2: 145, aB1: -6, aB2: 44, lF1: 14, lF2: -8, lB1: -14, lB2: -6 }],
    [0.5, { lean: 0, head: -5, aF1: 30, aF2: 142, aB1: -6, aB2: 46, lF1: 14, lF2: -8, lB1: -14, lB2: -6 }],
  ]),
  arrogant: L(3, [[0, ARROG], [0.5, { ...ARROG, lean: -2, head: -10 }]]),
  pointsMap: L(3, [[0, { lean: 6, aF1: 85, aF2: 10, aB1: 10, aB2: 30, lF1: 8, lF2: -6, lB1: -10, lB2: -4 }], [0.5, { lean: 8, aF1: 80, aF2: 14, aB1: 10, aB2: 30, lF1: 8, lF2: -6, lB1: -10, lB2: -4 }]]),
  sad: L(3, [[0, { lean: 12, head: 22, aF1: 6, aF2: 10, aB1: -4, aB2: 8, lF1: 8, lF2: -6, lB1: -8, lB2: -4 }], [0.5, { lean: 14, head: 25, aF1: 6, aF2: 10, aB1: -4, aB2: 8, lF1: 8, lF2: -6, lB1: -8, lB2: -4 }]]),
  throw: L(1.2, [[0, ARROG], [0.3, { aF1: -40, aF2: 50, lean: -8 }], [0.5, { aF1: 150, aF2: 10, lean: -12, aB1: 130, aB2: 10 }], [0.8, { ...ARROG }]]),
  stagger: L(1.0, [[0, { lean: 14, head: 10, lF1: 10, lB1: -26 }], [0.25, { lean: -6, head: -6, lF1: 26, lB1: -10, dx: 6 }], [0.5, { lean: 18, head: 12, dx: -4 }], [0.75, { lean: -4, head: -4, dx: 8 }]]),
  powerup: L(0.5, [[0, { lean: -4, aF1: 20, aF2: 70, aB1: 20, aB2: 70, lF1: 24, lF2: -10, lB1: -24, lB2: -10 }], [0.5, { lean: -2, aF1: 24, aF2: 74, aB1: 24, aB2: 74, lF1: 26, lF2: -12, lB1: -26, lB2: -12 }]]),
};

function blend(a: Pose, b: Pose, k: number): Pose {
  const o = {} as Pose;
  (Object.keys(a) as (keyof Pose)[]).forEach((key) => (o[key] = lerp(a[key], b[key], k)));
  return o;
}

export function samplePose(anim: string, lt: number): Pose {
  const d = ANIMS[anim] ?? ANIMS.idle;
  const ph = d.loop ? (((lt / d.dur) % 1) + 1) % 1 : clamp(lt / d.dur);
  const ks = d.keys;
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1][0] <= ph) i++;
  const k0 = ks[i];
  const k1 = ks[Math.min(i + 1, ks.length - 1)];
  const span = k1[0] - k0[0];
  const u = span > 0 ? smooth((ph - k0[0]) / span) : 0;
  return blend({ ...BASE, ...k0[1] }, { ...BASE, ...k1[1] }, u);
}

/* ============================================================
 *  RIG & DRAW
 * ============================================================ */
const LEN = { thigh: 48, shin: 48, torso: 56, neck: 5, head: 13, upper: 33, fore: 31 };
const WLEN: Partial<Record<Weapon, number>> = {
  hoe: 196, dual: 82, claw: 108, sword: 104, ice: 126, koi: 150, rod: 172, coin: 134, mace: 110, baton: 74, blade: 68, daggers: 48, chain: 100,
};
type V = [number, number];

export interface DrawOpts {
  x: number; y: number; s: number; face: 1 | -1; t: number;
  wind?: number; glow?: number; ring?: boolean; shade?: number; shadeColor?: string; alpha?: number; flame?: boolean;
  anim?: string; animT?: number;
}

interface GameRendererApi {
  getStyle?: (e: Record<string, unknown>) => { scale?: number } | null;
  render: (ctx: CanvasRenderingContext2D, e: Record<string, unknown>, camera: { x: number; y: number }) => void;
}

const GAME_CHAR_MAP: Record<string, { styleType: string; charId?: string }> = {
  player: { styleType: 'player', charId: 'nghi' },
  npc_danempho: { styleType: 'npc_danempho', charId: 'danempho' },
  boss_vananh: { styleType: 'boss_vananh', charId: 'vananh' },
  boss_tiendang: { styleType: 'boss_tiendang', charId: 'tiendang' },
  boss_hoanganh: { styleType: 'boss_hoanganh', charId: 'hoanganh' },
  boss_dunghai: { styleType: 'boss_dunghai', charId: 'dunghai' },
  boss_bichlam: { styleType: 'boss_bichlam', charId: 'bichlam' },
  boss_danhthuan: { styleType: 'boss_danhthuan', charId: 'danhthuan' },
  npc_huavudai: { styleType: 'npc_huavudai', charId: 'huavudai' },
  boss_thienkhanh: { styleType: 'boss_thienkhanh', charId: 'thienkhanh' },
  boss_giangmanh: { styleType: 'boss_giangmanh', charId: 'giangmanh' },
  boss_daotu: { styleType: 'boss_daotu', charId: 'daotu' },
  boss_dinhan: { styleType: 'boss_dinhan', charId: 'dinhan' },
  boss_vinhtam: { styleType: 'boss_vinhtam', charId: 'vinhtam' },
  boss_haclang: { styleType: 'boss_haclang', charId: 'haclang' },
  boss_thietquyen: { styleType: 'boss_thietquyen', charId: 'thietquyen' },
  boss_huyetanh: { styleType: 'boss_huyetanh', charId: 'huyetanh' },
  boss_longvuong: { styleType: 'boss_longvuong', charId: 'longvuong' },
  thug: { styleType: 'thug' },
  enemy_guard: { styleType: 'enemy_guard' },
  enemy_dodger: { styleType: 'enemy_dodger' },
  enemy_baton: { styleType: 'enemy_baton' },
  enemy_blade: { styleType: 'enemy_blade' },
  enemy_shield: { styleType: 'enemy_shield' },
  enemy_armored: { styleType: 'enemy_armored' },
  enemy_thrower: { styleType: 'enemy_thrower' },
  enemy_brawler: { styleType: 'enemy_brawler' },
  enemy_grabber: { styleType: 'enemy_grabber' },
  enemy_medic: { styleType: 'enemy_medic' },
};

function mapAnimToGameState(anim: string, animT: number): { state: string; progress: number; dur: number; loop: boolean } {
  const def = ANIMS[anim] ?? ANIMS.idle;
  const dur = def.dur || 1;
  const progress = def.loop ? (((animT / dur) % 1) + 1) % 1 : clamp(animT / dur);
  const comboCycle = ['punch_straight', 'punch_hook', 'kick_roundhouse', 'uppercut', 'kick_push'];
  switch (anim) {
    case 'walk': return { state: 'walk', progress, dur, loop: true };
    case 'run': return { state: 'run', progress, dur, loop: true };
    case 'guard': case 'block': return { state: 'guard', progress, dur, loop: true };
    case 'punch': return { state: progress < 0.5 ? 'punch_straight' : 'punch_hook', progress: (progress * 2) % 1, dur: 0.4, loop: true };
    case 'kick': return { state: progress < 0.5 ? 'kick_push' : 'kick_roundhouse', progress: (progress * 2) % 1, dur: 0.5, loop: true };
    case 'combo': {
      const idx = Math.floor(Math.max(0, animT) / 0.34) % comboCycle.length;
      return { state: comboCycle[idx], progress: (Math.max(0, animT) / 0.34) % 1, dur: 0.34, loop: true };
    }
    case 'flyKick': return { state: 'scissor_kick', progress, dur: 0.65, loop: false };
    case 'spinKick': return { state: 'kick_roundhouse', progress, dur: 0.55, loop: true };
    case 'swingHeavy': return { state: 'overhead_smash', progress, dur: 0.75, loop: true };
    case 'duel': case 'dualDance': return { state: progress < 0.5 ? 'punch_hook' : 'boss_swing', progress: (progress * 2) % 1, dur: 0.55, loop: true };
    case 'lock': return { state: 'ram_charge', progress, dur: 0.5, loop: true };
    case 'drawSword': return { state: progress < 0.45 ? 'guard' : 'boss_stab', progress, dur: 0.7, loop: false };
    case 'dodge': return { state: 'dodge', progress, dur: 0.4, loop: true };
    case 'hit': case 'stagger': return { state: 'hurt', progress, dur: 0.45, loop: false };
    case 'fly': case 'down': return { state: 'knockdown', progress, dur: 0.6, loop: false };
    case 'kneelRise': return { state: progress < 0.55 ? 'getup' : 'boss_slam', progress, dur: 0.9, loop: false };
    case 'cast': case 'throw': return { state: 'boss_throw', progress, dur: 0.6, loop: true };
    case 'powerup': return { state: 'victory', progress, dur: 0.8, loop: true };
    case 'epic': case 'heroic': return { state: 'guard', progress: 0.4, dur: 0.8, loop: true };
    case 'arrogant': case 'pointsMap': case 'lighter': return { state: 'idle', progress, dur: 1.0, loop: true };
    case 'sad': return { state: 'captive', progress, dur: 0.8, loop: true };
    default: return { state: 'idle', progress, dur: 1.0, loop: true };
  }
}

let scratch: HTMLCanvasElement | null = null;
const SW = 1100, SH = 900, SOX = 550, SOY = 760;

function limb(ctx: CanvasRenderingContext2D, a: V, b: V, w0: number, w1: number, col: string) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(a[0] + (nx * w0) / 2, a[1] + (ny * w0) / 2);
  ctx.lineTo(b[0] + (nx * w1) / 2, b[1] + (ny * w1) / 2);
  ctx.lineTo(b[0] - (nx * w1) / 2, b[1] - (ny * w1) / 2);
  ctx.lineTo(a[0] - (nx * w0) / 2, a[1] - (ny * w0) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); ctx.arc(a[0], a[1], w0 / 2, 0, TAU); ctx.arc(b[0], b[1], w1 / 2, 0, TAU); ctx.fill();
}
function poly(ctx: CanvasRenderingContext2D, pts: V[], fill?: string, stroke?: string, lw = 1.5) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function ribbon(ctx: CanvasRenderingContext2D, pts: V[], w0: number, w1: number, col: string, edge?: string) {
  const top: V[] = [], bot: V[] = [];
  pts.forEach((p, i) => {
    const k = i / (pts.length - 1);
    const w = lerp(w0, w1, k);
    top.push([p[0], p[1] - w / 2]);
    bot.push([p[0], p[1] + w / 2]);
  });
  poly(ctx, [...top, ...bot.reverse()], col, edge, 1.2);
}

export class SkeletalActor {
  constructor(public def: CharDef) {}

  samplePose(anim: string, lt: number) { return samplePose(anim, lt); }

  rig(p: Pose) {
    const sp = 7 * smooth(p.back);
    const lean = deg(p.lean);
    const leg = (a1: number, k: number, off: number) => {
      const A = deg(a1), B = A + deg(k);
      const kx = off + LEN.thigh * Math.sin(A), ky = LEN.thigh * Math.cos(A);
      return { hx: off, kx, ky, fx: kx + LEN.shin * Math.sin(B), fy: ky + LEN.shin * Math.cos(B), ang: B };
    };
    const lf = leg(p.lF1, p.lF2, sp), lb = leg(p.lB1, p.lB2, -sp);
    const hipH = Math.max(lf.fy, lb.fy);
    const ux = Math.sin(lean), uy = -Math.cos(lean), nx = Math.cos(lean), ny = Math.sin(lean);
    const sh: V = [ux * LEN.torso, uy * LEN.torso];
    const arm = (a1: number, a2: number, off: number) => {
      const sx = sh[0] + nx * off, sy = sh[1] + ny * off + 4;
      const A = deg(a1), B = A + deg(a2);
      const ex = sx + LEN.upper * Math.sin(A), ey = sy + LEN.upper * Math.cos(A);
      return { sx, sy, ex, ey, hx: ex + LEN.fore * Math.sin(B), hy: ey + LEN.fore * Math.cos(B), ang: B };
    };
    const af = arm(p.aF1, p.aF2, 2 + sp), ab = arm(p.aB1, p.aB2, -2 - sp);
    const hd: V = [sh[0] + ux * (LEN.neck + LEN.head), sh[1] + uy * (LEN.neck + LEN.head)];
    return { lf, lb, hipH, ux, uy, nx, ny, sh, af, ab, hd, lean };
  }

  /** Điểm thế giới của tay/chân/mũi vũ khí – dùng cho vệt kiếm/quyền & VFX va chạm */
  points(p: Pose, o: DrawOpts) {
    const R = this.rig(p);
    const s = o.s * this.def.scale;
    const ox = o.x + p.dx * s * o.face, oy = o.y - (R.hipH + p.air) * s;
    const r = deg(p.rot), c = Math.cos(r), sn = Math.sin(r);
    const tf = (x: number, y: number): V => [ox + (x * c - y * sn) * s * o.face, oy + (x * sn + y * c) * s];
    const th = deg(p.aF1 + p.aF2 + p.wep);
    const wl = WLEN[this.def.weapon] ?? 16;
    return {
      handF: tf(R.af.hx, R.af.hy), handB: tf(R.ab.hx, R.ab.hy),
      footF: tf(R.lf.fx, R.lf.fy), footB: tf(R.lb.fx, R.lb.fy),
      tip: tf(R.af.hx + wl * Math.sin(th), R.af.hy + wl * Math.cos(th)),
      head: tf(R.hd[0], R.hd[1]), chest: tf(R.sh[0] * 0.5, R.sh[1] * 0.5), hip: tf(0, 0),
      ground: [o.x, o.y] as V,
    };
  }

  draw(ctx: CanvasRenderingContext2D, p: Pose, o: DrawOpts) {
    const winAny = window as unknown as { skeletalRenderer?: GameRendererApi; parent?: { skeletalRenderer?: GameRendererApi } };
    const renderer = winAny.skeletalRenderer || (winAny.parent && winAny.parent !== window ? winAny.parent.skeletalRenderer : undefined);
    const mapped = GAME_CHAR_MAP[this.def.id];
    if (renderer && mapped) {
      if ((o.shade ?? 0) > 0.01 && (o.shade ?? 0) < 0.72) {
        return this.drawShaded(ctx, p, o);
      }
      return this.drawGameModel(ctx, p, o, renderer, mapped);
    }
    if ((o.shade ?? 0) > 0.01) return this.drawShaded(ctx, p, o);
    const d = this.def;
    const R = this.rig(p);
    const s = o.s * d.scale;
    const t = o.t;
    const wind = o.wind ?? 0.6;
    const back = p.back > 0.5;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.translate(o.x + p.dx * s * o.face, o.y - (R.hipH + p.air) * s);
    ctx.scale(o.face * s, s);
    const gy = R.hipH + p.air;

    // vòng tròn dưới chân (giống sheet reference) + hào quang
    if (o.ring) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = rgba(d.aura, 0.8 - i * 0.3);
        ctx.lineWidth = 2.5 / s * 1.4;
        ctx.setLineDash(i ? [10, 8] : []);
        ctx.lineDashOffset = -t * 30 * (i ? -1 : 1);
        ctx.beginPath(); ctx.ellipse(0, gy, 56 + i * 16, 14 + i * 4, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    if ((o.glow ?? 0) > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, -70, 10, 0, -70, 170);
      g.addColorStop(0, rgba(d.aura, 0.42 * (o.glow ?? 0)));
      g.addColorStop(1, rgba(d.aura, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-190, -250, 380, 400);
      ctx.restore();
    }

    ctx.rotate(deg(p.rot));
    const isRobe = d.body === 'robe';
    const sleeveCol = d.sleeves && d.body !== 'sleeveless' ? d.top : d.skin;

    const drawLeg = (lg: typeof R.lf, front: boolean) => {
      const col = d.pants;
      limb(ctx, [lg.hx, 0], [lg.kx, lg.ky], 17, 14, front ? shade(col, 0.04) : shade(col, -0.18));
      limb(ctx, [lg.kx, lg.ky], [lg.fx - Math.sin(lg.ang) * 6, lg.fy - Math.cos(lg.ang) * 6], 14, 11, front ? col : shade(col, -0.18));
      if (d.stripe) {
        ctx.strokeStyle = d.stripe; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(lg.hx + 5, 2); ctx.lineTo(lg.kx + 5, lg.ky); ctx.stroke();
      }
      // ủng
      const dx = Math.sin(lg.ang), dy = Math.cos(lg.ang);
      const bc = front ? d.boots : shade(d.boots, -0.2);
      limb(ctx, [lg.fx - dx * 12, lg.fy - dy * 12], [lg.fx, lg.fy], 13, 12, bc);
      ctx.fillStyle = bc;
      ctx.beginPath();
      ctx.ellipse(lg.fx + Math.cos(lg.ang) * 6 - dx * 3, lg.fy - Math.sin(lg.ang) * 6 - dy * 3, 10, 5.2, -lg.ang, 0, TAU);
      ctx.fill();
    };

    const drawArm = (a: typeof R.af, front: boolean, wp?: Weapon) => {
      const sc = front ? sleeveCol : shade(sleeveCol, -0.22);
      limb(ctx, [a.sx, a.sy], [a.ex, a.ey], 12, 10, sc);
      const fore = d.glove && (d.glove === '#e8e4d4' || d.weapon === 'energy') ? d.glove : sleeveCol;
      limb(ctx, [a.ex, a.ey], [a.hx, a.hy], 10, 8.5, front ? fore : shade(fore, -0.22));
      if (d.glove) {
        ctx.fillStyle = front ? d.glove : shade(d.glove, -0.2);
        ctx.beginPath(); ctx.arc(a.hx, a.hy, d.weapon === 'gauntlet' ? 10.5 : 6.2, 0, TAU); ctx.fill();
        if (d.weapon === 'gauntlet') { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.2; ctx.stroke(); }
      } else {
        ctx.fillStyle = front ? d.skin : shade(d.skin, -0.2);
        ctx.beginPath(); ctx.arc(a.hx, a.hy, 5.4, 0, TAU); ctx.fill();
      }
      if (d.trim && (d.body === 'gi' || d.body === 'armor' || d.body === 'suit')) {
        ctx.fillStyle = d.trim;
        const mx = lerp(a.ex, a.hx, 0.82), my = lerp(a.ey, a.hy, 0.82);
        ctx.beginPath(); ctx.arc(mx, my, 4.6, 0, TAU); ctx.fill();
      }
      if (wp && wp !== 'none') this.drawWeapon(ctx, wp, a, p, t, front, o);
    };

    const drawCape = () => {
      const col = d.cape!;
      const pts: V[] = [];
      const ax = R.sh[0] - R.nx * 6, ay = R.sh[1] - R.ny * 6 + 6;
      for (let i = 0; i <= 7; i++) {
        pts.push([ax - i * 11 * (0.55 + wind * 0.45), ay + 6 + i * i * 1.5 + Math.sin(t * 5 - i * 0.7) * i * 1.8 * wind]);
      }
      ribbon(ctx, pts, 20, 52, col, d.trim);
    };

    // ---- các lớp phía sau
    if (d.cape) drawCape();
    if (d.sash) {
      const pts: V[] = [];
      for (let i = 0; i <= 5; i++) pts.push([-8 - i * 10 * (0.5 + wind * 0.5), 6 + i * 5 + Math.sin(t * 5.5 - i) * 3.5 * wind * (i / 3)]);
      ribbon(ctx, pts, 7, 5, d.sash);
    }
    if (d.backItem && d.backItem !== 'none') {
      const bx = R.sh[0] - 22 - R.nx * 4, by = R.sh[1] + 28;
      ctx.save(); ctx.translate(bx, by);
      if (d.backItem === 'basket') {
        ctx.fillStyle = '#a9792e'; ctx.beginPath(); ctx.ellipse(0, 0, 21, 29, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#6a4a1a'; ctx.lineWidth = 1.4;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -26); ctx.lineTo(i * 8 * 0.8, 26); ctx.stroke(); }
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-20, i * 10); ctx.lineTo(20, i * 10); ctx.stroke(); }
        ctx.strokeStyle = '#d6a64a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 21, 29, 0, 0, TAU); ctx.stroke();
      } else {
        ctx.fillStyle = '#d3ab55'; ctx.beginPath(); ctx.ellipse(-2, 0, 15, 27, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 1.2;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-14, i * 7); ctx.lineTo(10, i * 7); ctx.stroke(); }
      }
      ctx.restore();
    }

    const drawTorso = () => {
      const bk = clamp(p.back);
      const ws = 12 * (1 + 0.55 * bk), hw = 10 * (1 + 0.4 * bk);
      const at = (k: number, side: number): V => [R.sh[0] * k + R.nx * side, R.sh[1] * k + R.ny * side];
      const narrow = d.body === 'sleeveless' ? 0.82 : 1;
      const base = d.top;
      poly(ctx, [at(1, ws * narrow), at(1, -ws * narrow), at(0, -hw), at(0, hw)], base, 'rgba(0,0,0,.35)', 1.2);
      // lớp phụ: chi tiết theo kiểu trang phục
      ctx.lineJoin = 'round';
      if (d.body === 'gi' || d.body === 'tunic') {
        ctx.strokeStyle = d.trim; ctx.lineWidth = 3.4;
        ctx.beginPath(); const a = at(0.98, ws * 0.7), b = at(0.5, ws * 0.1), c2 = at(0.15, hw * 0.9);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
        if (d.emblem && !back) { const e = at(0.72, ws * 0.35); ctx.fillStyle = d.emblem; ctx.beginPath(); ctx.arc(e[0], e[1], 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0], e[1], 2, 0, TAU); ctx.fill(); }
      } else if (d.body === 'suit') {
        ctx.strokeStyle = d.trim; ctx.lineWidth = 2; ctx.shadowColor = d.trim; ctx.shadowBlur = 6;
        const a = at(1, ws * 0.8), b = at(0, hw * 0.8);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.shadowBlur = 0;
      } else if (d.body === 'robe') {
        ctx.strokeStyle = d.trim; ctx.lineWidth = 3;
        const a = at(1, ws * 0.8), b = at(0, hw * 0.9);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.fillStyle = d.trim; poly(ctx, [at(1, ws), at(1, -ws), at(0.86, -ws * 0.9), at(0.86, ws * 0.9)], d.trim);
        if (d.id === 'boss_vinhtam') { // rồng vàng thêu trên ngực
          ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 1.6; ctx.beginPath();
          for (let i = 0; i < 8; i++) { const q = at(0.2 + i * 0.08, Math.sin(i * 1.4) * ws * 0.5); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
          ctx.stroke();
        }
      } else if (d.body === 'armor') {
        const pl = d.armorPlate ?? shade(d.top, 0.25);
        poly(ctx, [at(0.95, ws * 0.95), at(0.95, -ws * 0.95), at(0.28, -hw * 0.9), at(0.28, hw * 0.9)], pl, d.trim, 1.6);
        ctx.strokeStyle = d.trim; ctx.lineWidth = 1.6;
        for (let i = 1; i < 4; i++) { const a = at(0.95 - i * 0.17, ws), b = at(0.95 - i * 0.17, -ws); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        ctx.fillStyle = pl; const sp1 = at(0.98, ws * 0.9), sp2 = at(0.98, -ws * 0.9);
        ctx.strokeStyle = d.trim; ctx.lineWidth = 1.4;
        [sp1, sp2].forEach((q) => { ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, TAU); ctx.fill(); ctx.stroke(); });
      } else {
        ctx.strokeStyle = d.trim; ctx.lineWidth = 3;
        [0.75, 0.55].forEach((k) => { const a = at(k, ws), b = at(k, -ws); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      }
      if (d.cross && !back) {
        const e = at(0.6, ws * 0.3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0], e[1], 6.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#18c070'; ctx.fillRect(e[0] - 4, e[1] - 1.4, 8, 2.8); ctx.fillRect(e[0] - 1.4, e[1] - 4, 2.8, 8);
      }
      if (d.beads) {
        ctx.strokeStyle = '#7ad0a0'; ctx.lineWidth = 3; ctx.setLineDash([3, 2]);
        const a = at(1, ws * 0.7), m = at(0.45, ws * 0.7), b = at(1, -ws * 0.5);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0] + 4, m[1], b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
      }
      // đai lưng
      const b0 = at(0.04, hw), b1 = at(0.04, -hw), b2 = at(0.2, -hw * 1.02), b3 = at(0.2, hw * 1.02);
      poly(ctx, [b0, b1, b2, b3], d.belt);
      ctx.fillStyle = shade(d.belt, 0.3); ctx.fillRect(b0[0] - 3, b0[1] - 7, 6, 8);
    };

    const drawHead = () => {
      ctx.save();
      ctx.translate(R.hd[0], R.hd[1]);
      ctx.rotate(R.lean + deg(p.head));
      const hr = LEN.head;
      ctx.fillStyle = d.skin;
      ctx.beginPath(); ctx.ellipse(0, 0, hr * 0.96, hr, 0, 0, TAU); ctx.fill();
      // tóc sau (long)
      const hairCol = d.hair;
      if (d.hairStyle === 'long') {
        const pts: V[] = [];
        for (let i = 0; i <= 5; i++) pts.push([-8 - i * 5 * (0.6 + wind * 0.4), -2 + i * 9 + Math.sin(t * 4 - i) * 2.5 * wind * (i / 3)]);
        ribbon(ctx, pts, 12, 9, hairCol);
      }
      const faceFn = () => {
        if (back) return;
        // mặt: mắt
        ctx.fillStyle = d.eye;
        if (d.eye === '#ff2030') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = '#ff2030'; ctx.shadowBlur = 14; ctx.fillStyle = '#ff4050'; ctx.beginPath(); ctx.ellipse(6, -1.5, 3.6, 2, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.beginPath(); ctx.ellipse(6, -1.5, 2, 1.6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(3, -5); ctx.lineTo(10, -4); ctx.stroke();
        if (d.shades) { ctx.fillStyle = '#05050a'; ctx.fillRect(1, -5.5, 12, 5); ctx.fillStyle = 'rgba(120,180,255,.5)'; ctx.fillRect(3, -4.5, 4, 1.2); }
        if (d.mask) { ctx.fillStyle = d.mask; poly(ctx, [[-10, 1], [12, 1], [11, 10], [0, 13], [-10, 8]], d.mask); }
        else { ctx.strokeStyle = 'rgba(80,30,20,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(10, 6); ctx.stroke(); }
      };
      // tóc
      const cap = () => { ctx.fillStyle = hairCol; ctx.beginPath(); ctx.ellipse(back ? 0 : -4, back ? -1 : -6.5, back ? 14.2 : 13, back ? 14 : 9, 0, 0, TAU); ctx.fill(); };
      const hs = d.hairStyle;
      if (hs !== 'bald') cap();
      if (hs === 'spiky') {
        ctx.fillStyle = hairCol;
        for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.5; poly(ctx, [[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a + 0.28) * 10, Math.sin(a + 0.28) * 10], [Math.cos(a + 0.12) * 22, Math.sin(a + 0.12) * 22 - 2]], hairCol); }
      } else if (hs === 'topknot') { ctx.fillStyle = hairCol; ctx.beginPath(); ctx.arc(-3, -17, 6, 0, TAU); ctx.fill(); }
      else if (hs === 'bun') { ctx.fillStyle = hairCol; ctx.beginPath(); ctx.arc(-9, -9, 6.2, 0, TAU); ctx.fill(); }
      else if (hs === 'swept') { poly(ctx, [[-4, -14], [8, -12], [-18, -6]], hairCol); }
      faceFn();
      // mũ / băng đô
      const hat = d.hat;
      if (hat === 'conical') {
        poly(ctx, [[-28, -6], [28, -6], [0, -30]], d.hatColor, '#7a5a1a', 1.4);
        ctx.strokeStyle = 'rgba(90,60,10,.6)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -8); ctx.lineTo(i * 1.5, -28); ctx.stroke(); }
      } else if (hat === 'helm' || hat === 'hardhat') {
        ctx.fillStyle = d.hatColor; ctx.beginPath(); ctx.ellipse(-1, -6, 14.5, 11, 0, Math.PI, TAU); ctx.fill();
        ctx.fillRect(-15, -6.5, 30, 3.2);
      } else if (hat === 'plumeHelm') {
        ctx.fillStyle = d.hatColor; ctx.beginPath(); ctx.ellipse(-1, -5, 15, 12, 0, Math.PI, TAU); ctx.fill(); ctx.fillRect(-15, -5.5, 30, 4);
        const pts: V[] = []; for (let i = 0; i <= 6; i++) pts.push([-4 - i * 5 * (0.6 + wind * 0.5), -18 - 8 * Math.sin(i * 0.5) + Math.sin(t * 5 - i * 0.7) * 2 * wind * i * 0.4 + i * 1.5]);
        ribbon(ctx, pts, 12, 3, '#d4202c', '#7a0e14');
      } else if (hat === 'feathered') {
        poly(ctx, [[-18, -8], [18, -8], [10, -16], [-10, -16]], d.hatColor, '#400', 1);
        const pts: V[] = []; for (let i = 0; i <= 5; i++) pts.push([-6 - i * 8, -16 - i * 3 + Math.sin(t * 4 - i) * 2 * wind]);
        ribbon(ctx, pts, 8, 2, '#f0c030');
      } else if (hat === 'headband' || hat === 'bandana') {
        ctx.fillStyle = d.hatColor;
        if (hat === 'bandana') { ctx.beginPath(); ctx.ellipse(-2, -6, 14, 9, 0, Math.PI, TAU); ctx.fill(); }
        ctx.fillRect(-13.5, -7, 27, 4.2);
        const pts: V[] = []; for (let i = 0; i <= 4; i++) pts.push([-13 - i * 8 * (0.6 + wind * 0.5), -5 + i * 2 + Math.sin(t * 6 - i) * 3 * wind * i * 0.35]);
        ribbon(ctx, pts, 4.5, 3, d.hatColor);
      } else if (hat === 'visor') {
        ctx.fillStyle = d.hatColor; ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3ad8ff'; ctx.fillRect(1, -5, 13, 4.5); ctx.fillStyle = '#1a2a38'; ctx.fillRect(-4, 4, 18, 8);
      }
      ctx.restore();
      // khăn quàng cổ
      if (d.scarf) {
        const pts: V[] = [];
        for (let i = 0; i <= 8; i++) pts.push([R.sh[0] - i * 9 * (0.6 + wind * 0.55), R.sh[1] + 2 + Math.sin(t * 6 - i * 0.8) * 2.8 * wind * i * 0.45 + i * 1.2]);
        ribbon(ctx, pts, 9, 6, d.scarf, shade(d.scarf, -0.4));
        ctx.fillStyle = d.scarf; ctx.beginPath(); ctx.ellipse(R.sh[0] + R.ux * 3, R.sh[1] + R.uy * 3, 8, 5, R.lean, 0, TAU); ctx.fill();
      }
    };

    const wF: Weapon = d.weapon === 'gauntlet' ? 'none' : d.weapon;
    const wB: Weapon | undefined = d.weaponB && d.weaponB !== 'none' ? d.weaponB : undefined;

    if (isRobe) {
      drawArm(R.ab, false, wB);
      drawLeg(R.lb, false);
      drawLeg(R.lf, true);
      // váy áo dài theo hai chân
      const q = (lg: typeof R.lf, k: number): V => [lg.kx + (lg.fx - lg.kx) * k, lg.ky + (lg.fy - lg.ky) * k];
      const a = q(R.lf, 0.55), b = q(R.lb, 0.55);
      const sway = Math.sin(t * 3) * 3 * wind;
      poly(ctx, [[-13, -3], [13, -3], [a[0] + 9, a[1] + 4], [(a[0] + b[0]) / 2 + sway, Math.max(a[1], b[1]) + 12], [b[0] - 9, b[1] + 4]], d.top, d.trim, 1.6);
      drawTorso();
    } else {
      drawLeg(R.lb, false);
      drawArm(R.ab, false, wB);
      drawTorso();
      drawLeg(R.lf, true);
    }
    // khiên lục giác (Triệu Đình An) ở tay sau
    if (d.shield === 'hex') {
      const hx = R.ab.hx + 14, hy = R.ab.hy - 4;
      ctx.save(); ctx.translate(hx, hy);
      const hexp = (r: number): V[] => Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.0472) * r, Math.sin(i * 1.0472) * r] as V);
      poly(ctx, hexp(42), '#c9951e', '#fff0a0', 3);
      poly(ctx, hexp(32), '#9a1018', '#f0bc2a', 2);
      ctx.fillStyle = '#f0bc2a'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
      ctx.restore();
    }
    drawHead();
    drawArm(R.af, true, wF);
    if (d.weapon === 'gauntlet') {/* nắm đấm vẽ trong drawArm */}
    ctx.restore();
  }

  private drawGameModel(
    ctx: CanvasRenderingContext2D,
    p: Pose,
    o: DrawOpts,
    renderer: GameRendererApi,
    mapped: { styleType: string; charId?: string },
  ) {
    const d = this.def;
    const s = o.s * d.scale;
    const t = o.t;
    const animName = o.anim || 'idle';
    const animT = o.animT ?? t;
    const animMapped = mapAnimToGameState(animName, animT);
    const gameSt = renderer.getStyle ? renderer.getStyle({ type: mapped.styleType, charId: mapped.charId }) : null;
    const baseScale = (gameSt && typeof gameSt.scale === 'number') ? gameSt.scale : 1.3;
    const renderScale = baseScale * o.s * 1.24;
    const wx = o.x + p.dx * s * o.face;
    const wy = o.y;
    const airZ = -p.air * s * 0.85;
    const effFace: 1 | -1 = (p.back > 0.65) ? (o.face === 1 ? -1 : 1) : o.face;
    const isSil = (o.shade ?? 0) >= 0.72;
    const isBoss = mapped.styleType.startsWith('boss_');

    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;

    if (o.ring && !isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = rgba(d.aura, 0.8 - i * 0.3);
        ctx.lineWidth = 3.5;
        ctx.setLineDash(i ? [10, 8] : []);
        ctx.lineDashOffset = -t * 30 * (i ? -1 : 1);
        ctx.beginPath();
        ctx.ellipse(wx, wy + 2, (56 + i * 16) * s, (14 + i * 4) * s, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    if ((o.glow ?? 0) > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cy = wy + airZ - 70 * s;
      const rad = 170 * s;
      const g = ctx.createRadialGradient(wx, cy, 10 * s, wx, cy, rad);
      g.addColorStop(0, rgba(d.aura, 0.42 * (o.glow ?? 0)));
      g.addColorStop(1, rgba(d.aura, 0));
      ctx.fillStyle = g;
      ctx.fillRect(wx - rad, cy - rad, rad * 2, rad * 2);
      ctx.restore();
    }

    if (Math.abs(p.rot) > 0.5) {
      const pivY = wy + airZ - 64 * s;
      ctx.translate(wx, pivY);
      ctx.rotate(deg(p.rot) * o.face);
      ctx.translate(-wx, -pivY);
    }

    const ent: Record<string, unknown> = {
      id: `cin_${d.id}`,
      type: mapped.styleType,
      styleType: mapped.styleType,
      charId: mapped.charId,
      characterId: mapped.charId,
      isBoss,
      ...(!isBoss && mapped.styleType !== 'player' ? { variant: 0 } : {}),
      state: animMapped.state,
      stateTimer: animMapped.progress * animMapped.dur,
      stateDuration: animMapped.dur,
      animTime: t,
      vx: animMapped.state === 'run' ? 220 : (animMapped.state === 'walk' ? 90 : 0),
      facing: effFace,
      armed: true,
      x: wx,
      y: wy,
      z: airZ,
      renderScale,
    };
    if (isSil) {
      ent._silhouetteColor = o.shadeColor ?? '#04050c';
    }

    renderer.render(ctx, ent, { x: 0, y: 0 });

    if (d.id === 'boss_vinhtam' && animName === 'throw' && !isSil) {
      const arc = ((animT * 1.4) % 1 + 1) % 1;
      const bx = wx + effFace * (32 + arc * 165) * s;
      const by = wy + airZ - (82 + Math.sin(arc * Math.PI) * 65 - arc * 18) * s;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(arc * effFace * 1.6);
      ctx.scale(s, s);
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-16, -11, 32, 22);
      ctx.strokeRect(-16, -11, 32, 22);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-6, -15, 12, 4);
      ctx.fillRect(-16, -2, 32, 4);
      ctx.restore();
    }

    if (o.flame && !isSil) {
      const fx = wx + effFace * 34 * s;
      const fy = wy + airZ - 95 * s;
      const fl = 1 + Math.sin(t * 40) * 0.12 + Math.sin(t * 23) * 0.1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, 42 * fl * s);
      g.addColorStop(0, 'rgba(255,215,105,.92)');
      g.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, 42 * fl * s, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawShaded(ctx: CanvasRenderingContext2D, p: Pose, o: DrawOpts) {
    if (!scratch) scratch = makeCanvas(SW, SH);
    const g = scratch.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, SW, SH);
    g.globalAlpha = 1;
    this.draw(g, p, { ...o, x: SOX, y: SOY, shade: 0, alpha: 1 });
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = rgba(o.shadeColor ?? '#04050c', o.shade!);
    g.fillRect(0, 0, SW, SH);
    g.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.drawImage(scratch, o.x - SOX, o.y - SOY);
    ctx.restore();
  }

  private drawWeapon(ctx: CanvasRenderingContext2D, w: Weapon, a: { hx: number; hy: number; ang: number }, p: Pose, t: number, front: boolean, o: DrawOpts) {
    const d = this.def;
    const th = front ? deg(p.aF1 + p.aF2 + p.wep) : a.ang;
    ctx.save();
    ctx.translate(a.hx, a.hy);
    // vũ khí "thẳng đứng" không xoay theo tay
    if (w === 'riot') {
      ctx.fillStyle = 'rgba(120,230,255,.28)'; ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(4, -52, 20, 100); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(8, -44, 4, 70);
      ctx.restore(); return;
    }
    if (w === 'case') {
      ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(-20, 8, 40, 36); ctx.fill(); ctx.stroke();
      ctx.fillRect(-6, 3, 12, 5); ctx.fillStyle = '#f2c230'; ctx.fillRect(-4, 22, 8, 6);
      ctx.restore(); return;
    }
    ctx.rotate(Math.PI / 2 - th);
    const glowLine = (col: string, wd: number, fn: () => void) => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 14; fn(); ctx.restore();
    };
    switch (w) {
      case 'hoe':
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(166, 0); ctx.stroke();
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -1.5); ctx.lineTo(160, -1.5); ctx.stroke();
        ctx.fillStyle = '#4a515c'; ctx.fillRect(150, -11, 26, 22);
        poly(ctx, [[172, -11], [210, -40], [216, -22], [176, 8]], '#9aa4b0', '#e8eef4', 1.5);
        ctx.fillStyle = '#d4202c'; ctx.fillRect(140, -5, 8, 10);
        break;
      case 'dual': case 'claw': {
        const ln = w === 'claw' ? 104 : 80;
        ctx.fillStyle = '#6a3a2a'; ctx.fillRect(-10, -2.5, 14, 5);
        ctx.fillStyle = '#9a8a5a'; ctx.fillRect(2, -7, 4, 14);
        ctx.beginPath(); ctx.moveTo(6, -3); ctx.quadraticCurveTo(ln * 0.5, w === 'claw' ? -4 : -22, ln, w === 'claw' ? 0 : -8); ctx.quadraticCurveTo(ln * 0.5, w === 'claw' ? 6 : -9, 6, 4);
        ctx.closePath(); ctx.fillStyle = '#e6edf5'; ctx.fill();
        glowLine(rgba(d.aura, 0.7), 2.2, () => { ctx.beginPath(); ctx.moveTo(8, -3); ctx.quadraticCurveTo(ln * 0.5, w === 'claw' ? -4 : -22, ln, w === 'claw' ? 0 : -8); ctx.stroke(); });
        break;
      }
      case 'sword': case 'ice': case 'blade': {
        const ln = w === 'ice' ? 122 : w === 'blade' ? 64 : 100;
        ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-10, -2.5, 14, 5);
        ctx.fillStyle = w === 'ice' ? '#bfe6ff' : '#c9a24a'; ctx.fillRect(2, -8, 4, 16);
        ctx.beginPath(); ctx.moveTo(6, -3.4); ctx.lineTo(ln, -2.2); ctx.lineTo(ln + 10, 0); ctx.lineTo(ln, 2.6); ctx.lineTo(6, 3.4); ctx.closePath();
        ctx.fillStyle = w === 'ice' ? '#d8f2ff' : w === 'blade' ? '#e0d8d8' : '#e6edf5'; ctx.fill();
        if (w === 'ice') {
          glowLine('rgba(120,210,255,.8)', 5, () => { ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(ln + 8, 0); ctx.stroke(); });
          ctx.fillStyle = 'rgba(230,248,255,.8)';
          for (let i = 0; i < 9; i++) { const k = (i / 9 + t * 0.4) % 1; ctx.beginPath(); ctx.arc(10 + k * ln, Math.sin(i * 3.1 + t * 5) * 14 + 8, 1.6 + (i % 3), 0, TAU); ctx.fill(); }
        } else if (w === 'blade') {
          glowLine('rgba(255,70,70,.55)', 2, () => { ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(ln, 0); ctx.stroke(); });
        }
        break;
      }
      case 'koi': {
        ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(150, 0); ctx.stroke();
        ctx.strokeStyle = '#d6b45a'; ctx.lineWidth = 2; [20, 60, 100].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, 4); ctx.stroke(); });
        ctx.save(); ctx.translate(120, 0); ctx.rotate(Math.sin(t * 3) * 0.1);
        ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, TAU); ctx.fill();
        poly(ctx, [[-14, 0], [-28, -9], [-28, 9]], '#ff9a4a');
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(9, -2, 2, 0, TAU); ctx.fill();
        ctx.restore();
        glowLine('rgba(80,255,200,.45)', 3, () => { ctx.beginPath(); ctx.moveTo(150, 0); ctx.quadraticCurveTo(168, Math.sin(t * 4) * 10, 184, 0); ctx.stroke(); });
        break;
      }
      case 'rod': {
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(80, -2, 172, -22); ctx.stroke();
        ctx.strokeStyle = 'rgba(220,255,240,.8)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(172, -22); ctx.quadraticCurveTo(190 + Math.sin(t * 3) * 6, 10, 182 + Math.sin(t * 3 + 1) * 8, 56); ctx.stroke();
        ctx.fillStyle = '#ffd02a'; ctx.beginPath(); ctx.arc(182 + Math.sin(t * 3 + 1) * 8, 58, 4, 0, TAU); ctx.fill();
        glowLine('rgba(120,255,220,.5)', 2, () => { ctx.beginPath(); ctx.arc(182 + Math.sin(t * 3 + 1) * 8, 58, 9 + Math.sin(t * 6) * 2, 0, TAU); ctx.stroke(); });
        break;
      }
      case 'coin': {
        ctx.fillStyle = '#4a2a1a'; ctx.fillRect(-12, -3, 16, 6);
        poly(ctx, [[4, -5], [132, -3], [142, 0], [132, 3], [4, 5]], '#d6a82a', '#fff0a0', 1.2);
        ctx.fillStyle = '#f2d35a'; ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 1;
        for (let i = 0; i < 7; i++) { const x = 16 + i * 17; ctx.beginPath(); ctx.arc(x, Math.sin(t * 6 + i) * 1.5, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a2a10'; ctx.fillRect(x - 2, Math.sin(t * 6 + i) * 1.5 - 2, 4, 4); ctx.fillStyle = '#f2d35a'; }
        glowLine('rgba(255,200,60,.5)', 4, () => { ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(140, 0); ctx.stroke(); });
        break;
      }
      case 'mace': {
        ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(86, 0); ctx.stroke();
        ctx.fillStyle = '#d4a02a'; ctx.beginPath(); ctx.arc(100, 0, 15, 0, TAU); ctx.fill();
        for (let i = 0; i < 8; i++) { const an = (i * TAU) / 8 + t * 0.8; poly(ctx, [[Math.cos(an - 0.2) * 14 + 100, Math.sin(an - 0.2) * 14], [Math.cos(an + 0.2) * 14 + 100, Math.sin(an + 0.2) * 14], [Math.cos(an) * 26 + 100, Math.sin(an) * 26]], '#ffe07a'); }
        glowLine('rgba(255,200,60,.55)', 5, () => { ctx.beginPath(); ctx.arc(100, 0, 20 + Math.sin(t * 8) * 2, 0, TAU); ctx.stroke(); });
        break;
      }
      case 'baton':
        ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(70, 0); ctx.stroke();
        glowLine('rgba(255,150,40,.85)', 5, () => { ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(68, 0); ctx.stroke(); });
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(66, 0); ctx.stroke();
        break;
      case 'daggers':
        ctx.fillStyle = '#2a1a1a'; ctx.fillRect(-8, -2.5, 12, 5);
        poly(ctx, [[4, -3], [44, -1], [52, 0], [44, 1.5], [4, 3]], '#e8e0e0');
        glowLine('rgba(255,60,120,.7)', 2, () => { ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(50, 0); ctx.stroke(); });
        break;
      case 'chain': {
        ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 2.5;
        for (let i = 0; i < 9; i++) { const x = i * 12, y = Math.sin(i * 0.6 + t * 6) * 6 + i * i * 0.55; ctx.beginPath(); ctx.ellipse(x, y, 5, 3, i * 0.2, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = '#8a8e96'; ctx.beginPath(); ctx.arc(108, Math.sin(8 * 0.6 + t * 6) * 6 + 40, 8, 0, TAU); ctx.fill();
        break;
      }
      case 'darts':
        for (let i = -1; i <= 1; i++) { ctx.save(); ctx.rotate(i * 0.4); poly(ctx, [[4, -2], [26, 0], [4, 2]], '#d8d8e0'); ctx.restore(); }
        break;
      case 'tablet': {
        ctx.fillStyle = 'rgba(40,200,255,.35)'; ctx.strokeStyle = '#6ae6ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(6, -18, 26, 24); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(120,240,255,.9)'; ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(10, -14 + i * 5); ctx.lineTo(10 + 10 + ((t * 8 + i * 5) % 10), -14 + i * 5); ctx.stroke(); }
        break;
      }
      case 'lighter':
        ctx.fillStyle = '#b8bcc4'; ctx.fillRect(0, -4, 12, 8);
        ctx.fillStyle = '#e0c040'; ctx.fillRect(8, -4, 4, 8);
        if (o.flame) {
          const fl = 1 + Math.sin(t * 40) * 0.12 + Math.sin(t * 23) * 0.1;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(18, 0, 1, 18, 0, 34 * fl); g.addColorStop(0, 'rgba(255,200,90,.9)'); g.addColorStop(1, 'rgba(255,90,0,0)');
          ctx.fillStyle = g; ctx.fillRect(-20, -40, 80, 80); ctx.restore();
          ctx.fillStyle = '#ffd36a'; ctx.beginPath(); ctx.moveTo(12, -3); ctx.quadraticCurveTo(26 * fl, -6, 30 * fl, 0); ctx.quadraticCurveTo(26 * fl, 6, 12, 3); ctx.fill();
        }
        break;
      case 'energy': {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(6, 0, 1, 6, 0, 26); g.addColorStop(0, 'rgba(120,240,255,.9)'); g.addColorStop(1, 'rgba(40,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(6, 0, 26, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6, 0);
        for (let i = 1; i < 6; i++) ctx.lineTo(6 + i * 7, Math.sin(t * 50 + i * 2.3) * 8);
        ctx.stroke(); ctx.restore();
        break;
      }
      default: break;
    }
    ctx.restore();
  }
}
