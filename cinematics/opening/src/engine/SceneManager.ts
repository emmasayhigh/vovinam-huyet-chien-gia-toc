import { Camera2D, sampleCam, BAR_FULL } from './Camera2D';
import { SkeletalActor, samplePose, Pose } from './SkeletalActor';
import { CHARACTERS } from './Characters';
import { Vfx } from './VfxEngine';
import { drawBackground, drawForeground, drawOrbitBackground, GROUND, FOG } from './Backgrounds';
import { SHOTS, TITLES, ActorSpec, Shot, findShot, findSection, findLyric, Section, Lyric } from './TimelineData';
import { W, H, TAU, DURATION, clamp, lerp, smooth, easeOut, hash, makeCanvas, rgba } from './util';

type V = [number, number];
export interface FrameInfo { shot: Shot; index: number; section: Section; lyric?: Lyric }
interface ActState { x: number; y: number; face: 1 | -1; pose: Pose; an: string; tt: number; s: number }

const TITLE_HITS = [9.6, 10.4, 11.2, 12.0, 12.8, 13.6, 14.4, 15.2, 16.0, 207.0];
const R_ORBIT = 1000;

export class SceneManager {
  cam = new Camera2D();
  private actors = new Map<string, SkeletalActor>();
  private buf = makeCanvas(W, H);
  private bctx = this.buf.getContext('2d')!;

  actor(id: string) {
    let a = this.actors.get(id);
    if (!a) { a = new SkeletalActor(CHARACTERS[id] ?? CHARACTERS.thug); this.actors.set(id, a); }
    return a;
  }

  /* ------------------------------------------------------------------ */
  render(ctx: CanvasRenderingContext2D, tIn: number, audio: { kick: number; bass: number }): FrameInfo {
    const t = clamp(tIn, 0, DURATION - 1e-4);
    const { shot, index } = findShot(t);
    const lt = t - shot.a, dur = shot.b - shot.a, u = lt / dur;
    const kick = audio.kick;
    const st = this.cam.state;

    // ---- Camera2D: zoom / pan / roll + shake (kick nhạc + sự kiện) + letterbox + motion blur
    const cs = sampleCam(shot.cam, u);
    const cp = sampleCam(shot.cam, Math.max(0, lt - 1 / 30) / dur);
    st.x = cs.x; st.y = cs.y; st.zoom = cs.zoom; st.roll = cs.roll;
    const amp = kick * (shot.speed ? 5 : 2.4) + (shot.shake ?? 0) + this.fxShake(shot, lt) + this.titleShake(t);
    const [sx, sy] = Camera2D.shake(t, amp);
    st.shakeX = sx; st.shakeY = sy;
    const prev = index > 0 ? SHOTS[index - 1] : shot;
    st.bars = lerp(prev.bars ?? 1, shot.bars ?? 1, smooth(lt / 0.6));
    st.blurX = (cs.x - cp.x) * cs.zoom; st.blurY = (cs.y - cp.y) * cs.zoom;
    st.impact = (shot.fx ?? []).some((f) => f.k === 'ifr' && lt - f.at >= 0 && lt - f.at < 0.037);

    // ---- vẽ cảnh vào buffer
    const c = this.bctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H);
    const bgc = { t, lt, cam: st, shot, kick };
    const fog = FOG[shot.bg];
    const fogC = shot.fog ?? fog?.c ?? '#a0b0d0';
    if (shot.orbit) {
      c.save(); this.cam.apply(c);
      this.renderOrbit(c, shot, t, lt, kick);
      c.restore();
    } else {
      c.save(); this.cam.apply(c); drawBackground(c, shot.bg, bgc); c.restore();
      if (fog) Vfx.fog(c, t, { color: fogC, alpha: fog.a, y: fog.y, layers: 4 });
      c.save(); this.cam.apply(c);
      this.drawActors(c, shot, lt, dur, t, kick);
      drawForeground(c, shot.bg, bgc);
      this.drawEyes(c, shot, lt, t);
      this.drawFx(c, shot, lt, t);
      c.restore();
      if (fog) Vfx.fog(c, t, { color: fogC, alpha: fog.a * 0.35, y: fog.y + 90, layers: 2 });
    }
    this.drawWeather(c, shot, t);
    if (shot.speed) Vfx.speedLines(c, t, W / 2, H / 2, { alpha: 0.18 + kick * 0.18, color: shot.gold ? '#ffe08a' : '#ffffff' });
    if (shot.gold) {
      Vfx.glow(c, W / 2, 380, 1100, '#ffcc33', 0.18 + kick * 0.14);
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,190,60,${0.05 + kick * 0.05})`; c.fillRect(0, 0, W, H); c.restore();
    }
    if (shot.dark) { c.fillStyle = `rgba(0,0,10,${shot.dark})`; c.fillRect(0, 0, W, H); }
    if (shot.speed && kick > 0.82) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${(kick - 0.82) * 0.5})`; c.fillRect(0, 0, W, H); c.restore(); }

    // ---- composite (motion blur trail) lên canvas chính
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.buf, 0, 0);
    let vx = st.blurX * 1.6, vy = st.blurY * 1.6;
    if (shot.speed) vx += kick * 16;
    if (Math.hypot(vx, vy) > 2.2) {
      for (let k = 1; k <= 3; k++) { ctx.globalAlpha = 0.12 / k; ctx.drawImage(this.buf, -vx * k, -vy * k); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (st.impact) Vfx.impactFrame(ctx);

    // ---- overlay: vignette pulse, chữ, flash
    Vfx.vignette(ctx, 0.5, kick);
    this.drawPost(ctx, shot, lt, t, kick);
    this.cam.drawBars(ctx);
    return { shot, index, section: findSection(t), lyric: findLyric(t) };
  }

  /* ------------------------------------------------------------------ */
  private actorState(spec: ActorSpec, shot: Shot, lt: number, dur: number): ActState {
    const face = spec.face ?? 1;
    let x = spec.x + ((spec.x1 ?? spec.x) - spec.x) * clamp(lt / dur);
    let an = spec.a, tt = (spec.t0 ?? 0) + lt * (spec.spd ?? 1);
    if (spec.a2 && spec.at2 !== undefined && lt >= spec.at2) {
      an = spec.a2; tt = lt - spec.at2;
      if (spec.kb) x += -face * spec.kb * easeOut((lt - spec.at2) / 0.45);
    }
    return { x, y: spec.y ?? GROUND[shot.bg], face, pose: samplePose(an, tt), an, tt, s: spec.s ?? 2.2 };
  }

  private drawActors(c: CanvasRenderingContext2D, shot: Shot, lt: number, dur: number, t: number, kick: number) {
    const list = shot.actors.map((spec, i) => ({ spec, i, st: this.actorState(spec, shot, lt, dur) }));
    list.sort((a, b) => a.st.y - b.st.y || a.i - b.i);
    for (const { spec, st } of list) {
      const act = this.actor(spec.c);
      this.shadow(c, st.x, st.y, st.s * act.def.scale, spec.shade ?? 0);
      if (spec.trail) this.drawTrail(c, spec, act, (l) => this.actorState(spec, shot, l, dur), lt, t);
      act.draw(c, st.pose, {
        x: st.x, y: st.y, s: st.s, face: st.face, t, wind: shot.wind ?? 0.8,
        glow: spec.glow ? spec.glow + kick * 0.45 : 0, ring: spec.ring, shade: spec.shade, alpha: spec.alpha, flame: spec.flame,
        anim: st.an, animT: st.tt,
      });
    }
  }

  private shadow(c: CanvasRenderingContext2D, x: number, y: number, s: number, shade: number) {
    c.save(); c.fillStyle = `rgba(0,0,0,${0.42 * (1 - shade * 0.5)})`;
    c.beginPath(); c.ellipse(x, y + 4, 26 * s, 6.5 * s, 0, 0, TAU); c.fill(); c.restore();
  }

  /** Vệt quyền/cước/kiếm: lấy mẫu tư thế tại các thời điểm trước đó (hoàn toàn deterministic) */
  private drawTrail(c: CanvasRenderingContext2D, spec: ActorSpec, act: SkeletalActor, at: (l: number) => ActState, lt: number, t: number) {
    const N = 10, step = 0.013;
    const hand: V[] = [], foot: V[] = [], tip: V[] = [], handB: V[] = [];
    for (let i = 0; i < N; i++) {
      const s = at(lt - i * step);
      const p = act.points(s.pose, { x: s.x, y: s.y, s: s.s, face: s.face, t });
      hand.push(p.handF); foot.push(p.footF); tip.push(p.tip); handB.push(p.handB);
    }
    const col = spec.tc ?? act.def.aura;
    const kind = spec.trail!;
    const sets: V[][] = kind === 'hand' ? [hand] : kind === 'foot' ? [foot] : kind === 'weapon' ? [tip, hand] : [hand, foot, tip, handB];
    for (const pts of sets) {
      const d = Math.hypot(pts[0][0] - pts[3][0], pts[0][1] - pts[3][1]);
      const a = clamp((d - 8) / 55);
      if (a < 0.02) continue;
      Vfx.trail(c, pts, col, 34 * (0.5 + 0.5 * a), a);
      Vfx.trail(c, pts, kind === 'all' ? '#ffd24a' : '#ffffff', 10, a * 0.9);
    }
  }

  /* ------------------------ ORBIT 2.5D 360° ------------------------ */
  private renderOrbit(c: CanvasRenderingContext2D, shot: Shot, t: number, lt: number, kick: number) {
    const yaw = ((t - 162) / 31) * TAU;
    drawOrbitBackground(c, t, yaw, kick);
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const P = (X: number, Z: number): [number, number, number, number] => {
      const xr = X * cosY - Z * sinY, zr = X * sinY + Z * cosY, d = zr + R_ORBIT;
      const k = R_ORBIT / Math.max(d, 140);
      return [960 + xr * k, 600 + 260 * k, k, d];
    };
    // mặt đất
    const g = c.createLinearGradient(0, 600, 0, 1100);
    g.addColorStop(0, '#2a0a0a'); g.addColorStop(1, '#060203');
    c.fillStyle = g; c.fillRect(-100, 600, W + 200, 600);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const r of [260, 520, 780, 1040, 1400, 1900]) {
      c.strokeStyle = rgba(r === 520 ? '#ffcc33' : '#ff6a2a', r === 520 ? 0.6 : 0.25); c.lineWidth = r === 520 ? 5 : 2;
      c.beginPath();
      let started = false;
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * TAU, p = P(Math.cos(a) * r, Math.sin(a) * r);
        if (p[3] < 220) { started = false; continue; }
        started ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); started = true;
      }
      c.stroke();
    }
    c.strokeStyle = 'rgba(255,110,40,.2)'; c.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU; const p0 = P(Math.cos(a) * 80, Math.sin(a) * 80), p1 = P(Math.cos(a) * 2000, Math.sin(a) * 2000);
      if (p0[3] > 220 && p1[3] > 220) { c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
    }
    c.restore();
    // nhân vật: sort theo độ sâu (xa -> gần)
    const items = shot.actors.map((spec) => ({ spec, p: P(spec.x, spec.y ?? 0) })).sort((a, b) => b.p[3] - a.p[3]);
    for (const { spec, p } of items) {
      if (p[3] < 240) continue;
      const [sx, sy, k] = p;
      const fa = ((spec.fa ?? 90) * Math.PI) / 180;
      const fxr = Math.cos(fa + yaw), fzr = Math.sin(fa + yaw);
      const face: 1 | -1 = fxr >= 0 ? 1 : -1;
      const act = this.actor(spec.c);
      const elev = (spec.elev ?? 0) * k;
      const s = (spec.s ?? 2.2) * k;
      if (spec.elev) { // bục vàng
        c.fillStyle = '#7a5a12'; c.fillRect(sx - 120 * k, sy - elev, 240 * k, elev);
        c.fillStyle = '#e8b82a'; c.beginPath(); c.ellipse(sx, sy - elev, 120 * k, 30 * k, 0, 0, TAU); c.fill();
        c.fillStyle = '#7a5a12'; c.beginPath(); c.ellipse(sx, sy, 120 * k, 30 * k, 0, 0, Math.PI); c.fill();
      }
      const stateAt = (l: number): ActState => {
        const tt = (spec.t0 ?? 0) + (t - (lt - l)) * (spec.spd ?? 1);
        const pose = { ...samplePose(spec.a, tt) };
        pose.back = fzr > 0.8 ? 1 : 0;
        return { x: sx, y: sy - elev, face, pose, an: spec.a, tt, s };
      };
      const st = stateAt(lt);
      this.shadow(c, sx, sy, s * act.def.scale, spec.shade ?? 0);
      if (spec.trail) this.drawTrail(c, spec, act, stateAt, lt, t);
      act.draw(c, st.pose, { x: st.x, y: st.y, s, face, t, wind: 1.1, glow: spec.glow ? spec.glow + kick * 0.5 : 0, ring: spec.ring, shade: spec.shade, alpha: spec.alpha, anim: st.an, animT: st.tt });
    }
    this.drawFx(c, shot, lt, t);
  }

  /* ------------------------ FX ------------------------ */
  private fxShake(shot: Shot, lt: number) {
    let a = 0;
    for (const f of shot.fx ?? []) {
      const age = lt - f.at;
      if (age < 0) continue;
      if (f.k === 'shake' && age < 0.5) a += (f.amp ?? 12) * (1 - age / 0.5);
      else if (f.k === 'impact' && age < 0.3) a += 14 * (1 - age / 0.3);
      else if (f.k === 'ifr' && age < 0.5) a += 26 * (1 - age / 0.5);
    }
    return a;
  }
  private titleShake(t: number) {
    let a = 0;
    for (const h of TITLE_HITS) { const age = t - h; if (age >= 0 && age < 0.35) a += 14 * (1 - age / 0.35); }
    return a;
  }

  private drawEyes(c: CanvasRenderingContext2D, shot: Shot, lt: number, t: number) {
    if (!shot.eyes) return;
    const spec = shot.actors[0];
    const st = this.actorState(spec, shot, lt, shot.b - shot.a);
    const p = this.actor(spec.c).points(st.pose, { x: st.x, y: st.y, s: st.s, face: st.face, t });
    const k = smooth(lt / 1.2);
    const ex = p.head[0] + st.face * 7 * st.s * 1.0, ey = p.head[1] - 1.5 * st.s;
    c.save(); c.globalCompositeOperation = 'lighter';
    Vfx.glow(c, ex, ey, 150 * st.s * k, '#ff1a2a', 0.8 * k);
    c.strokeStyle = rgba('#ff4050', 0.7 * k); c.lineWidth = 3;
    c.beginPath(); c.moveTo(ex - 520 * k, ey); c.lineTo(ex + 520 * k, ey); c.stroke();
    c.restore();
  }

  private drawFx(c: CanvasRenderingContext2D, shot: Shot, lt: number, t: number) {
    for (const f of shot.fx ?? []) {
      const age = lt - f.at;
      if (age < 0) continue;
      const x = f.x ?? 960, y = f.y ?? 700, col = f.c ?? '#ffffff';
      switch (f.k) {
        case 'shock': Vfx.shockwave(c, x, y, age / 0.95, col, f.r ?? 520); break;
        case 'slash': Vfx.slash(c, x, y, f.r ?? 260, f.a0 ?? 3.4, f.a1 ?? 6, age / 0.42, col, 56, 0.9); break;
        case 'impact': if (age < 0.32) this.impactBurst(c, x, y, age / 0.32, f.at); Vfx.sparks(c, x, y, age / 0.6, '#ffd24a', 26, f.at * 11 + 3, 560); break;
        case 'sparks': Vfx.sparks(c, x, y, age / 0.65, col, 34, f.at * 13 + 1); break;
        case 'rocks': Vfx.debris(c, x, y, age / 1.1, 24, Math.floor(f.at * 7) + 2); break;
        case 'boom': Vfx.explosion(c, x, y, age / 0.8, f.r ?? 300, col === '#ffffff' ? '#ff6a1a' : col); Vfx.sparks(c, x, y, age / 1.0, '#ff9a2a', 40, f.at * 5 + 1, 700); break;
        case 'bolt': if (age < 0.5) { Vfx.lightning(c, t, x, y - 1300, x, y, Math.floor(f.at * 10) + 3, col === '#ffffff' ? '#c9a8ff' : col, 6); Vfx.glow(c, x, y, 260, col === '#ffffff' ? '#c9a8ff' : col, 0.5 * (1 - age * 2)); } break;
        case 'gold': if (age < 0.7) {
          Vfx.lightning(c, t, x, -500, x + 120, 880, Math.floor(f.at * 10) + 9, '#ffd24a', 12);
          Vfx.lightning(c, t, x - 300, -500, x - 200, 880, Math.floor(f.at * 10) + 21, '#fff0a0', 7);
          Vfx.glow(c, x + 120, 880, 520, '#ffd24a', 0.7 * (1 - age / 0.7));
        } break;
        case 'talisman': {
          const k = age / 0.42;
          if (k <= 1) {
            const px = lerp(x, f.x2 ?? x + 400, k), py = lerp(y, f.y2 ?? y, k) - Math.sin(k * Math.PI) * 60;
            Vfx.glow(c, px, py, 90, col, 0.8);
            c.save(); c.translate(px, py); c.rotate(age * 22);
            c.fillStyle = '#f4e4b0'; c.fillRect(-12, -26, 24, 52); c.strokeStyle = '#c0182a'; c.lineWidth = 3; c.strokeRect(-12, -26, 24, 52);
            c.strokeStyle = '#c0182a'; c.beginPath(); c.moveTo(-6, -14); c.lineTo(6, -8); c.lineTo(-6, 0); c.lineTo(6, 8); c.lineTo(-6, 14); c.stroke();
            c.restore();
          }
          break;
        }
        default: break;
      }
    }
  }

  private impactBurst(c: CanvasRenderingContext2D, x: number, y: number, k: number, seed: number) {
    c.save(); c.globalCompositeOperation = 'lighter';
    Vfx.glow(c, x, y, 420 * (1 - k * 0.4), '#ffffff', (1 - k) * 0.9);
    c.fillStyle = `rgba(255,255,255,${(1 - k) * 0.95})`;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + hash(seed + i) * 0.4, r = (120 + hash(seed * 3 + i) * 240) * easeOut(k * 1.4), w = 0.1;
      c.beginPath(); c.moveTo(x + Math.cos(a - w) * 20, y + Math.sin(a - w) * 20); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + w) * 20, y + Math.sin(a + w) * 20); c.fill();
    }
    c.restore();
  }

  /* ------------------------ WEATHER ------------------------ */
  private drawWeather(c: CanvasRenderingContext2D, shot: Shot, t: number) {
    const w = shot.wind ?? 0.8;
    switch (shot.weather) {
      case 'rain': Vfx.rain(c, t, { n: 460, angle: 0.16 + w * 0.1, alpha: 0.38 }); Vfx.rain(c, t * 1.3 + 4, { n: 140, angle: 0.2 + w * 0.1, len: 130, w: 2.4, alpha: 0.28, speed: 3 }); break;
      case 'redrain': Vfx.rain(c, t, { n: 480, color: '#ff7a8a', angle: 0.16 + w * 0.1, alpha: 0.45 }); Vfx.rain(c, t * 1.3 + 4, { n: 140, color: '#ff4a5a', angle: 0.2 + w * 0.1, len: 130, w: 2.4, alpha: 0.3, speed: 3 }); break;
      case 'snow': Vfx.snow(c, t, { n: 420, wind: 30 + w * 60 }); break;
      case 'embers': Vfx.embers(c, t, { n: 90, color: '#ff7a2a' }); break;
      case 'petals': Vfx.petals(c, t, { n: 26, kind: 'petal' }); Vfx.petals(c, t + 5, { n: 22, kind: 'leaf' }); break;
      case 'leaves': Vfx.petals(c, t, { n: 40, kind: 'leaf' }); break;
      case 'money': Vfx.money(c, t, shot.a + 0.3, 90); Vfx.embers(c, t, { n: 40, color: '#ffcc33' }); break;
      default: break;
    }
    if (shot.bolts) { const ph = (t * 0.7) % 3; if (ph < 0.15) { c.fillStyle = `rgba(200,180,255,${(0.15 - ph) * 2})`; c.fillRect(0, 0, W, H); } }
  }

  /* ------------------------ POST (screen space) ------------------------ */
  private drawPost(ctx: CanvasRenderingContext2D, shot: Shot, lt: number, t: number, kick: number) {
    // flash + text events
    for (const f of shot.fx ?? []) {
      const age = lt - f.at;
      if (age < 0) continue;
      if (f.k === 'flash' && age < 0.4) { ctx.fillStyle = rgba(f.c ?? '#fff', Math.pow(1 - age / 0.4, 2) * 0.9); ctx.fillRect(0, 0, W, H); }
      if (f.k === 'text' && f.txt && age < 1.0) this.slamText(ctx, f.txt, W / 2, 520, f.sz ?? 180, f.c ?? '#fff', age, 1.0, 0.18);
      if (f.k === 'ifr' && age < 0.2) { ctx.fillStyle = `rgba(255,255,255,${(1 - age / 0.2) * 0.25})`; ctx.fillRect(0, 0, W, H); }
    }
    if (shot.hey && lt < 0.8) this.slamText(ctx, shot.hey, W / 2 + 280, 360, shot.hey.length > 5 ? 190 : 250, '#ffffff', lt, 0.8, 0.12, -0.08);
    if (shot.plate) this.plate(ctx, shot, lt);
    for (const tc of TITLES) {
      if (t >= tc.a && t < tc.b) { if (tc.kind === 'title') this.drawTitle(ctx, t); else this.drawLogo(ctx, t, kick); }
    }
  }

  private slamText(ctx: CanvasRenderingContext2D, txt: string, x: number, y: number, size: number, col: string, age: number, life: number, slam: number, rot = 0) {
    const k = easeOut(age / slam);
    const sc = 1 + (1 - k) * 1.6;
    const al = 1 - smooth((age - life * 0.55) / (life * 0.45));
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = clamp(al * (age / 0.03));
    ctx.font = `italic 900 ${size}px Impact, "Arial Black", "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.1; ctx.strokeStyle = '#05060c'; ctx.strokeText(txt, 6, 8);
    ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.fillStyle = col; ctx.fillText(txt, 0, 0);
    ctx.restore();
  }

  private plate(ctx: CanvasRenderingContext2D, shot: Shot, lt: number) {
    const def = CHARACTERS[shot.plate!];
    if (!def) return;
    const dur = shot.b - shot.a;
    const a = smooth(lt / 0.3) * (1 - smooth((lt - (dur - 0.25)) / 0.25));
    const y = H - clamp(this.cam.state.bars) * BAR_FULL - 190;
    const x = 150 - (1 - easeOut(lt / 0.35)) * 120;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x - 40, 0, x + 760, 0); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 40, y - 62, 800, 140);
    ctx.fillStyle = def.aura; ctx.fillRect(x - 16, y - 50, 6, 112);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 52px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = def.aura; ctx.shadowBlur = 18; ctx.fillText(def.name, x, y);
    ctx.shadowBlur = 0; ctx.font = '26px "Segoe UI", Arial, sans-serif'; ctx.fillStyle = def.aura; ctx.fillText(def.sub, x, y + 40);
    ctx.restore();
  }

  /* ------------------------ TITLE: thư pháp kim loại ------------------------ */
  private drawTitle(ctx: CanvasRenderingContext2D, t: number) {
    const fade = 1 - smooth((t - 17.4) / 0.7);
    ctx.save();
    ctx.globalAlpha = fade;
    const dg = ctx.createRadialGradient(W / 2, 540, 100, W / 2, 540, 960); dg.addColorStop(0, 'rgba(0,0,0,.5)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    const serif = '"Cinzel","Trajan Pro","Palatino Linotype","Times New Roman",serif';
    // ---- VOVINAM: mỗi chữ đập theo một nhịp trống
    const word = 'VOVINAM';
    ctx.font = `italic 900 220px ${serif}`;
    const ws = word.split('').map((ch) => ctx.measureText(ch).width);
    const gap = 16, total = ws.reduce((a, b) => a + b, 0) + gap * (word.length - 1);
    let x = W / 2 - total / 2;
    for (let i = 0; i < word.length; i++) {
      const age = t - (9.6 + i * 0.8), cx = x + ws[i] / 2;
      x += ws[i] + gap;
      if (age < 0) continue;
      const k = easeOut(age / 0.2), sc = 1 + (1 - k) * 2.4;
      ctx.save();
      ctx.translate(cx, 440); ctx.rotate((1 - k) * (i % 2 ? 0.25 : -0.25)); ctx.scale(sc, sc);
      ctx.globalAlpha = fade * clamp(age / 0.05);
      ctx.font = `italic 900 220px ${serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.fillText(word[i], 8, 12);
      const g = ctx.createLinearGradient(0, -110, 0, 110);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.32, '#cfd8e6'); g.addColorStop(0.5, '#6a7488'); g.addColorStop(0.56, '#262c3c'); g.addColorStop(0.78, '#a8b2c4'); g.addColorStop(1, '#f6f9ff');
      ctx.lineWidth = 9; ctx.strokeStyle = '#0c1018'; ctx.strokeText(word[i], 0, 0);
      ctx.fillStyle = g; ctx.fillText(word[i], 0, 0);
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,214,110,.9)'; ctx.shadowColor = '#ffcc33'; ctx.shadowBlur = 18 * (1 - k); ctx.strokeText(word[i], 0, 0);
      ctx.restore();
      if (age < 0.6) { Vfx.shockwave(ctx, cx, 560, age / 0.6, i % 2 ? '#ffd24a' : '#38a8ff', 300); Vfx.sparks(ctx, cx, 440, age / 0.6, '#ffd24a', 16, i + 3, 380); }
    }
    // nét bút thư pháp
    const sw = clamp((t - 14.5) / 0.8);
    if (sw > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,200,80,.85)'; ctx.lineWidth = 6; ctx.shadowColor = '#ffcc33'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(360, 604);
      const ex = lerp(360, 1560, easeOut(sw));
      ctx.bezierCurveTo(lerp(360, 700, sw), 640, lerp(360, 1200, sw), 568, ex, 604); ctx.stroke(); ctx.restore();
    }
    // ---- HUYẾT CHIẾN GIA TỘC
    const a2 = t - 15.2;
    if (a2 >= 0) {
      const k = easeOut(a2 / 0.28);
      ctx.save(); ctx.translate(W / 2, 690); ctx.scale(1 + (1 - k) * 0.8, 1 + (1 - k) * 0.8); ctx.globalAlpha = fade * clamp(a2 / 0.06);
      ctx.font = `bold 84px ${serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s2 = 'HUYẾT CHIẾN GIA TỘC';
      ctx.letterSpacing = '12px';
      const g = ctx.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.5, '#e2a820'); g.addColorStop(1, '#7a4a0c');
      ctx.lineWidth = 8; ctx.strokeStyle = '#0c0804'; ctx.lineJoin = 'round'; ctx.strokeText(s2, 0, 0);
      ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 22; ctx.fillStyle = g; ctx.fillText(s2, 0, 0);
      ctx.restore();
      if (a2 < 0.6) Vfx.shockwave(ctx, W / 2, 700, a2 / 0.6, '#ffd24a', 700);
    }
    // ---- — HỒI I —
    const a3 = t - 16.0;
    if (a3 >= 0) {
      const k = easeOut(a3 / 0.25);
      ctx.save(); ctx.translate(W / 2, 800); ctx.scale(1 + (1 - k) * 1.2, 1 + (1 - k) * 1.2); ctx.globalAlpha = fade * clamp(a3 / 0.06);
      ctx.font = `bold 58px ${serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '22px';
      ctx.lineWidth = 7; ctx.strokeStyle = '#0c0204'; ctx.strokeText('— HỒI I —', 0, 0);
      const g = ctx.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, '#ff8a7a'); g.addColorStop(0.5, '#e0202c'); g.addColorStop(1, '#6a0a12');
      ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 24; ctx.fillStyle = g; ctx.fillText('— HỒI I —', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawLogo(ctx: CanvasRenderingContext2D, t: number, kick: number) {
    const k = t - 207;
    const serif = '"Cinzel","Trajan Pro","Palatino Linotype","Times New Roman",serif';
    const e = easeOut(k / 0.7);
    Vfx.glow(ctx, W / 2, 520, 900, '#ffb020', 0.35 + 0.15 * Math.sin(k * 9) + kick * 0.2);
    ctx.save();
    ctx.translate(W / 2, 470); ctx.scale(1.14 - 0.14 * e, 1.14 - 0.14 * e);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `italic 900 250px ${serif}`; ctx.letterSpacing = '16px';
    const g = ctx.createLinearGradient(0, -120, 0, 120);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#ffe9a0'); g.addColorStop(0.55, '#e8a820'); g.addColorStop(0.62, '#7a4a0c'); g.addColorStop(1, '#ffd870');
    ctx.lineWidth = 10; ctx.strokeStyle = '#120a02'; ctx.strokeText('VOVINAM', 0, 0);
    ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 60; ctx.fillStyle = g; ctx.fillText('VOVINAM', 0, 0);
    ctx.shadowBlur = 0;
    ctx.font = `bold 86px ${serif}`; ctx.letterSpacing = '14px';
    ctx.lineWidth = 8; ctx.strokeText('HUYẾT CHIẾN GIA TỘC', 0, 190);
    ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffe9a0'; ctx.fillText('HUYẾT CHIẾN GIA TỘC', 0, 190);
    ctx.shadowBlur = 0; ctx.font = `bold 58px ${serif}`; ctx.letterSpacing = '26px';
    ctx.fillStyle = '#ff3a3a'; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 24; ctx.fillText('— HỒI I —', 0, 290);
    ctx.restore();
    // vệt sáng quét
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sx = lerp(-300, W + 300, clamp(k / 0.9));
    const sg = ctx.createLinearGradient(sx - 120, 0, sx + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,240,200,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 200, W, 520); ctx.restore();
  }
}
