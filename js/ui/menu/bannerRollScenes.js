/* Crimson Eclipse Canvas scenes adapted from cinematic-gacha-banner-system.zip.
 * The game uses these scenes with its own rewards and saves.
 */
(() => {
  'use strict';

  const ROLLING_MS = 450;
  const css = (c)=>`rgb(${c[0]},${c[1]},${c[2]})`;
  function theme(t) {
      return {
          ...t,
          css: {
              main: css(t.rgb),
              light: css(t.light),
              dark: css(t.dark)
          }
      };
  }
  const RARITY_THEME = {
      COMMON: theme({
          key: "COMMON",
          label: "COMMON",
          vi: "Thường",
          tagline: "Đơn giản, nhẹ nhàng",
          stars: 1,
          rgb: [
              52,
              230,
              150
          ],
          light: [
              190,
              255,
              225
          ],
          dark: [
              6,
              70,
              44
          ],
          summonMs: 3900,
          totalMs: 5400,
          releaseMs: 1000,
          reveal: {
              backdrop: 0,
              item: 150,
              emblem: 700,
              label: 1100,
              name: 1450,
              confirm: 2100
          }
      }),
      RARE: theme({
          key: "RARE",
          label: "RARE",
          vi: "Hiếm",
          tagline: "Ma thuật, bí ẩn",
          stars: 2,
          rgb: [
              150,
              90,
              255
          ],
          light: [
              214,
              190,
              255
          ],
          dark: [
              50,
              18,
              110
          ],
          summonMs: 4400,
          totalMs: 6100,
          releaseMs: 300,
          reveal: {
              backdrop: 300,
              item: 950,
              emblem: 1500,
              label: 1800,
              name: 2250,
              confirm: 3000
          }
      }),
      EPIC: theme({
          key: "EPIC",
          label: "EPIC",
          vi: "Sử thi",
          tagline: "Sang trọng, cao cấp",
          stars: 3,
          rgb: [
              255,
              200,
              70
          ],
          light: [
              255,
              244,
              200
          ],
          dark: [
              120,
              70,
              6
          ],
          summonMs: 5000,
          totalMs: 7200,
          releaseMs: 800,
          reveal: {
              backdrop: 0,
              item: 1350,
              emblem: 1900,
              label: 2300,
              name: 2800,
              confirm: 3500
          }
      }),
      MYTHIC: theme({
          key: "MYTHIC",
          label: "MYTHIC",
          vi: "Thần thoại",
          tagline: "Tối thượng, hoành tráng",
          stars: 4,
          rgb: [
              230,
              28,
              56
          ],
          light: [
              255,
              150,
              150
          ],
          dark: [
              80,
              0,
              12
          ],
          summonMs: 6200,
          totalMs: 8900,
          releaseMs: 450,
          reveal: {
              backdrop: 500,
              item: 3000,
              emblem: 3300,
              label: 3700,
              name: 4500,
              confirm: 5200
          }
      })
  };

  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1)=>v < a ? a : v > b ? b : v;
  const lerp = (a, b, t)=>a + (b - a) * t;
  const seg = (t, a, b)=>clamp((t - a) / (b - a));
  const rand = (a = 1, b)=>b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const randSign = ()=>Math.random() < 0.5 ? -1 : 1;
  const easeInQuad = (t)=>t * t;
  const easeOutQuad = (t)=>1 - (1 - t) * (1 - t);
  const easeInCubic = (t)=>t * t * t;
  const easeOutCubic = (t)=>1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t)=>t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutExpo = (t)=>t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  const easeInExpo = (t)=>t <= 0 ? 0 : Math.pow(2, 10 * t - 10);
  const easeOutBack = (t)=>{
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  function mulberry32(seed) {
      let a = seed >>> 0;
      return ()=>{
          a = a + 0x6d2b79f5 >>> 0;
          let t = a;
          t = Math.imul(t ^ t >>> 15, t | 1);
          t ^= t + Math.imul(t ^ t >>> 7, t | 61);
          return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
  }

  const rgba = (c, a = 1)=>`rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixRGB = (a, b, t)=>[
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t
      ];
  function makeSprite(half, dpr, draw) {
      const size = Math.max(2, Math.ceil(half * 2 * dpr));
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const g = c.getContext("2d");
      g.scale(size / (half * 2), size / (half * 2));
      g.translate(half, half);
      draw(g);
      return {
          c,
          half
      };
  }
  function blit(ctx, s, x, y, rot = 0, scale = 1, alpha = 1) {
      if (alpha <= 0.002 || scale <= 0.0005) return;
      ctx.save();
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      const d = s.half * 2 * scale;
      ctx.drawImage(s.c, -d / 2, -d / 2, d, d);
      ctx.restore();
  }
  function makeGlow(core, mid, size = 64) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;
      const gr = g.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, rgba(core, 1));
      gr.addColorStop(0.12, rgba(core, 0.9));
      gr.addColorStop(0.38, rgba(mid, 0.35));
      gr.addColorStop(0.7, rgba(mid, 0.08));
      gr.addColorStop(1, rgba(mid, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, size, size);
      return {
          c,
          half: r
      };
  }
  function dot(ctx, s, x, y, r, alpha = 1) {
      if (alpha <= 0.002 || r <= 0.05) return;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.drawImage(s.c, x - r, y - r, r * 2, r * 2);
  }
  function makeSparkle(core, mid, size = 64) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;
      g.translate(r, r);
      const arm = (len, w, a)=>{
          const gr = g.createLinearGradient(-len, 0, len, 0);
          gr.addColorStop(0, rgba(mid, 0));
          gr.addColorStop(0.5, rgba(core, a));
          gr.addColorStop(1, rgba(mid, 0));
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(-len, 0);
          g.quadraticCurveTo(0, -w, len, 0);
          g.quadraticCurveTo(0, w, -len, 0);
          g.fill();
      };
      arm(r, r * 0.09, 1);
      g.rotate(Math.PI / 2);
      arm(r, r * 0.09, 1);
      g.rotate(-Math.PI / 4);
      arm(r * 0.45, r * 0.05, 0.6);
      g.rotate(Math.PI / 2);
      arm(r * 0.45, r * 0.05, 0.6);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const gr = g.createRadialGradient(r, r, 0, r, r, r * 0.3);
      gr.addColorStop(0, rgba(core, 0.9));
      gr.addColorStop(1, rgba(mid, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, size, size);
      return {
          c,
          half: r
      };
  }
  function makeBeam(color, hot) {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 256;
      const g = c.getContext("2d");
      const h = g.createLinearGradient(0, 0, 64, 0);
      h.addColorStop(0, rgba(color, 0));
      h.addColorStop(0.3, rgba(color, 0.35));
      h.addColorStop(0.46, rgba(hot, 0.95));
      h.addColorStop(0.54, rgba(hot, 0.95));
      h.addColorStop(0.7, rgba(color, 0.35));
      h.addColorStop(1, rgba(color, 0));
      g.fillStyle = h;
      g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = "destination-in";
      const v = g.createLinearGradient(0, 0, 0, 256);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(0.22, "rgba(0,0,0,1)");
      v.addColorStop(0.78, "rgba(0,0,0,1)");
      v.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = v;
      g.fillRect(0, 0, 64, 256);
      return c;
  }
  function makeCloud(color, size = 256, seed = 7, blobs = 46) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const rng = mulberry32(seed);
      const r = size / 2;
      for(let i = 0; i < blobs; i++){
          const a = rng() * TAU;
          const d = Math.pow(rng(), 0.7) * r * 0.6;
          const x = r + Math.cos(a) * d;
          const y = r + Math.sin(a) * d;
          const br = r * (0.14 + rng() * 0.3);
          const gr = g.createRadialGradient(x, y, 0, x, y, br);
          gr.addColorStop(0, rgba(color, 0.2 + rng() * 0.18));
          gr.addColorStop(1, rgba(color, 0));
          g.fillStyle = gr;
          g.fillRect(x - br, y - br, br * 2, br * 2);
      }
      return {
          c,
          half: r
      };
  }
  function makeGlyphs(n, seed = 1) {
      const rng = mulberry32(seed);
      const nodes = [
          [
              -0.55,
              -1
          ],
          [
              0.55,
              -1
          ],
          [
              -0.55,
              0
          ],
          [
              0.55,
              0
          ],
          [
              -0.55,
              1
          ],
          [
              0.55,
              1
          ],
          [
              0,
              -1
          ],
          [
              0,
              0
          ],
          [
              0,
              1
          ],
          [
              -0.55,
              -0.5
          ],
          [
              0.55,
              0.5
          ]
      ];
      const out = [];
      for(let i = 0; i < n; i++){
          const p = new Path2D();
          if (rng() < 0.82) {
              p.moveTo(0, -1);
              p.lineTo(0, 1);
          }
          const strokes = 2 + Math.floor(rng() * 3);
          for(let k = 0; k < strokes; k++){
              const a = nodes[Math.floor(rng() * nodes.length)];
              const b = nodes[Math.floor(rng() * nodes.length)];
              if (a === b) continue;
              p.moveTo(a[0], a[1]);
              p.lineTo(b[0], b[1]);
          }
          if (rng() < 0.3) {
              const cy = rng() < 0.5 ? -0.55 : 0.55;
              p.moveTo(0.26, cy);
              p.arc(0, cy, 0.26, 0, TAU);
          }
          if (rng() < 0.25) {
              p.moveTo(0.78, 0.1);
              p.arc(0.7, 0.1, 0.08, 0, TAU);
          }
          out.push(p);
      }
      return out;
  }
  function ringPath(g, r, lw, style, dash) {
      g.save();
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.lineWidth = lw;
      g.strokeStyle = style;
      if (dash) g.setLineDash(dash);
      g.stroke();
      g.restore();
  }
  function ticks(g, r0, r1, n, lw, style, longEvery = 0, longExtra = 0) {
      g.save();
      g.strokeStyle = style;
      g.lineWidth = lw;
      g.beginPath();
      for(let i = 0; i < n; i++){
          const a = i / n * TAU;
          const long = longEvery > 0 && i % longEvery === 0;
          const rr0 = long ? r0 - longExtra : r0;
          g.moveTo(Math.cos(a) * rr0, Math.sin(a) * rr0);
          g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      }
      g.stroke();
      g.restore();
  }
  function polygon(g, r, n, rot, lw, style) {
      g.save();
      g.beginPath();
      for(let i = 0; i <= n; i++){
          const a = rot + i / n * TAU;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
      }
      g.closePath();
      g.lineWidth = lw;
      g.strokeStyle = style;
      g.lineJoin = "miter";
      g.stroke();
      g.restore();
  }
  function starPolygon(g, r, n, k, rot, lw, style) {
      g.save();
      g.beginPath();
      for(let i = 0; i <= n; i++){
          const a = rot + i * k / n * TAU;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
      }
      g.closePath();
      g.lineWidth = lw;
      g.strokeStyle = style;
      g.lineJoin = "miter";
      g.stroke();
      g.restore();
  }
  function glyphRing(g, glyphs, r, size, count, lw, style, rot = 0) {
      g.save();
      g.strokeStyle = style;
      g.lineCap = "round";
      g.lineJoin = "round";
      for(let i = 0; i < count; i++){
          const a = rot + i / count * TAU;
          g.save();
          g.translate(Math.cos(a) * r, Math.sin(a) * r);
          g.rotate(a + Math.PI / 2);
          g.scale(size, size);
          g.lineWidth = lw / size;
          g.stroke(glyphs[i % glyphs.length]);
          g.restore();
      }
      g.restore();
  }
  function leafRing(g, r0, r1, n, width, lw, style, rot = 0) {
      g.save();
      g.strokeStyle = style;
      g.lineWidth = lw;
      g.lineJoin = "round";
      for(let i = 0; i < n; i++){
          const a = rot + i / n * TAU;
          g.save();
          g.rotate(a);
          g.beginPath();
          g.moveTo(r0, 0);
          g.quadraticCurveTo((r0 + r1) / 2, -width, r1, 0);
          g.quadraticCurveTo((r0 + r1) / 2, width, r0, 0);
          g.moveTo(r0, 0);
          g.lineTo(r1, 0);
          g.stroke();
          g.restore();
      }
      g.restore();
  }
  function setGlow(g, color, blur) {
      g.shadowColor = color;
      g.shadowBlur = blur;
  }
  function metalGradient(g, r, stops, angle = 0) {
      const anyG = g;
      let gr;
      if (typeof anyG.createConicGradient === "function") {
          gr = anyG.createConicGradient(angle, 0, 0);
      } else {
          gr = g.createLinearGradient(-r, -r, r, r);
      }
      for (const [o, c] of stops)gr.addColorStop(o, c);
      return gr;
  }
  function bolt(x1, y1, x2, y2, jag, depth) {
      let pts = [
          x1,
          y1,
          x2,
          y2
      ];
      let off = jag;
      for(let d = 0; d < depth; d++){
          const np = [
              pts[0],
              pts[1]
          ];
          for(let i = 0; i < pts.length - 2; i += 2){
              const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
              const dx = bx - ax, dy = by - ay;
              const len = Math.hypot(dx, dy) || 1;
              const o = (Math.random() - 0.5) * 2 * off;
              np.push((ax + bx) / 2 + -dy / len * o, (ay + by) / 2 + dx / len * o, bx, by);
          }
          pts = np;
          off *= 0.56;
      }
      return pts;
  }
  function makeBoltPath(x1, y1, x2, y2, jag, branches = 2, depth = 6) {
      const path = new Path2D();
      const main = bolt(x1, y1, x2, y2, jag, depth);
      const add = (pts)=>{
          path.moveTo(pts[0], pts[1]);
          for(let i = 2; i < pts.length; i += 2)path.lineTo(pts[i], pts[i + 1]);
      };
      add(main);
      const len = Math.hypot(x2 - x1, y2 - y1);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const count = main.length / 2;
      for(let b = 0; b < branches; b++){
          const idx = 2 * Math.floor(rand(count * 0.2, count * 0.85));
          const sx = main[idx], sy = main[idx + 1];
          const ba = ang + (Math.random() < 0.5 ? -1 : 1) * rand(0.35, 0.9);
          const bl = len * rand(0.1, 0.28);
          add(bolt(sx, sy, sx + Math.cos(ba) * bl, sy + Math.sin(ba) * bl, jag * 0.5, 4));
      }
      return path;
  }
  function strokeBolt(ctx, path, col, hot, w, alpha) {
      if (alpha <= 0.01) return;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = rgba(col, alpha * 0.16);
      ctx.lineWidth = w * 7;
      ctx.stroke(path);
      ctx.strokeStyle = rgba(col, alpha * 0.5);
      ctx.lineWidth = w * 2.6;
      ctx.stroke(path);
      ctx.strokeStyle = rgba(hot, alpha);
      ctx.lineWidth = w;
      ctx.stroke(path);
  }
  function makeArcSpark(r, a0, len, jag) {
      const p = new Path2D();
      const n = 12;
      for(let i = 0; i <= n; i++){
          const a = a0 + i / n * len;
          const rr = r + (i === 0 || i === n ? 0 : (Math.random() - 0.5) * 2 * jag);
          const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
          if (i === 0) p.moveTo(x, y);
          else p.lineTo(x, y);
      }
      return p;
  }
  class Swirl {
      rMin;
      rMax;
      trail;
      p = [];
      constructor(count, rMin, rMax, trail = 4){
          this.rMin = rMin;
          this.rMax = rMax;
          this.trail = trail;
          for(let i = 0; i < count; i++){
              const s = {
                  a: 0,
                  r: 0,
                  w: 0,
                  sz: 0,
                  delay: i / count,
                  hist: []
              };
              this.respawn(s, true);
              this.p.push(s);
          }
      }
      respawn(s, first = false) {
          s.a = rand(TAU);
          s.r = first ? rand(this.rMin, this.rMax) : rand(this.rMax * 0.55, this.rMax);
          s.w = rand(0.55, 1.5);
          s.sz = rand(0.7, 2.2);
          s.hist.length = 0;
      }
      update(dt, pull, spin) {
          for (const s of this.p){
              const k = s.r / this.rMax;
              s.r -= dt * this.rMax * (0.00003 + 0.00062 * pull) * (0.45 + s.w * 0.6) * (0.3 + k);
              s.a += dt * spin * s.w * (0.8 + (1 - k) * 2.4);
              if (s.r < this.rMin) {
                  this.respawn(s);
              }
              s.hist.push(s.a, s.r);
              if (s.hist.length > this.trail * 2) s.hist.splice(0, 2);
          }
      }
      draw(ctx, cx, cy, alpha, head, col, visible = 1) {
          if (alpha <= 0.01) return;
          const n = Math.floor(this.p.length * visible);
          ctx.lineCap = "round";
          ctx.strokeStyle = rgba(col, alpha * 0.45);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for(let i = 0; i < n; i++){
              const h = this.p[i].hist;
              for(let j = 0; j < h.length; j += 2){
                  const x = cx + Math.cos(h[j]) * h[j + 1];
                  const y = cy + Math.sin(h[j]) * h[j + 1];
                  if (j === 0) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
              }
          }
          ctx.stroke();
          for(let i = 0; i < n; i++){
              const s = this.p[i];
              const k = s.r / this.rMax;
              dot(ctx, head, cx + Math.cos(s.a) * s.r, cy + Math.sin(s.a) * s.r, 2.5 + s.sz * 2.4 + (1 - k) * 2, alpha * (0.5 + (1 - k) * 0.5));
          }
          ctx.globalAlpha = 1;
      }
  }
  function shakeOffset(t, amp) {
      const s = t * 0.001;
      return {
          x: amp * (Math.sin(s * 53) + Math.sin(s * 97 + 1.7) * 0.6) / 1.6,
          y: amp * (Math.sin(s * 61 + 0.4) + Math.sin(s * 113 + 2.3) * 0.6) / 1.6,
          r: amp * 0.035 * Math.sin(s * 71 + 1.1)
      };
  }

  function getQuality() {
      const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      const cores = navigator.hardwareConcurrency || 4;
      const coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
      const low = cores <= 4 || coarse;
      return {
          maxDpr: low ? 1.25 : 1.75,
          density: low ? 0.6 : 1,
          reduced
      };
  }

  const createCommon = (() => {
    function createCommonScene(q) {
        const th = RARITY_THEME.COMMON;
        const C = th.rgb, L = th.light;
        const { summonMs, totalMs } = th;
        const glow = makeGlow([
            225,
            255,
            238
        ], C);
        const glowSoft = makeGlow(L, [
            30,
            160,
            100
        ]);
        const beam = makeBeam(C, L);
        const glyphs = makeGlyphs(16, 11);
        let w = 0, h = 0, cx = 0, cy = 0, R = 1, diag = 1;
        let main, ringA, ringB, ringC;
        let swirl;
        let motes = [];
        let sparks = [];
        let bg = null;
        let angMain = 0, angA = 0, angB = 0, angC = 0;
        const cues = [
            {
                at: 300,
                cue: "circle"
            },
            {
                at: 1400,
                cue: "charge",
                duration: 2000
            },
            {
                at: 3350,
                cue: "implode"
            },
            {
                at: summonMs,
                cue: "climax"
            }
        ];
        function resize(W, H, dprIn) {
            w = W;
            h = H;
            cx = W / 2;
            cy = H / 2;
            R = Math.min(W, H) * 0.4;
            diag = Math.hypot(W, H);
            bg = null;
            const dpr = Math.min(dprIn, 1.5);
            const lw = Math.max(1.4, R * 0.0065);
            const st = rgba(C, 0.95), st2 = rgba(C, 0.5), stL = rgba(L, 0.95);
            main = makeSprite(R * 1.08, dpr, (g)=>{
                setGlow(g, rgba(C, 0.9), R * 0.03);
                ringPath(g, R, lw * 2, stL);
                ringPath(g, R * 0.955, lw, st);
                ticks(g, R * 0.955, R * 0.925, 96, lw * 0.7, st2, 8, R * 0.02);
                glyphRing(g, glyphs, R * 0.845, R * 0.065, 16, lw * 1.2, stL);
                ringPath(g, R * 0.73, lw * 1.6, st);
                ringPath(g, R * 0.715, lw * 0.7, st2);
                leafRing(g, R * 0.3, R * 0.7, 8, R * 0.12, lw, st);
                leafRing(g, R * 0.3, R * 0.5, 8, R * 0.07, lw * 0.8, st2, TAU / 16);
                polygon(g, R * 0.3, 6, 0, lw * 1.2, stL);
                ringPath(g, R * 0.3, lw, st2);
            });
            ringA = makeSprite(R * 1.26, dpr, (g)=>{
                setGlow(g, rgba(C, 0.8), R * 0.02);
                ringPath(g, R * 1.18, lw * 1.3, rgba(C, 0.75));
                ringPath(g, R * 1.12, lw * 0.8, rgba(C, 0.45), [
                    R * 0.02,
                    R * 0.035
                ]);
                ticks(g, R * 1.18, R * 1.22, 72, lw * 0.8, rgba(L, 0.7), 6, R * 0.015);
            });
            ringB = makeSprite(R * 0.7, dpr, (g)=>{
                setGlow(g, rgba(C, 0.8), R * 0.02);
                ringPath(g, R * 0.6, lw * 1.4, rgba(C, 0.85));
                glyphRing(g, glyphs, R * 0.52, R * 0.045, 12, lw, rgba(L, 0.9), 0.2);
                ringPath(g, R * 0.44, lw * 0.9, rgba(C, 0.5), [
                    R * 0.025,
                    R * 0.03
                ]);
            });
            ringC = makeSprite(R * 0.36, dpr, (g)=>{
                setGlow(g, rgba(C, 0.8), R * 0.02);
                ringPath(g, R * 0.28, lw * 1.2, rgba(L, 0.9));
                polygon(g, R * 0.26, 8, 0, lw, rgba(C, 0.9));
                starPolygon(g, R * 0.26, 8, 3, 0, lw * 0.9, rgba(C, 0.8));
                ringPath(g, R * 0.13, lw, rgba(L, 0.8));
            });
            swirl = new Swirl(Math.floor(70 * q.density), R * 0.05, R * 1.25, 4);
            motes = Array.from({
                length: Math.floor(55 * q.density)
            }, (_, i)=>({
                    x: rand(W),
                    y: rand(H),
                    vx: rand(-0.012, 0.012),
                    vy: rand(-0.02, -0.004),
                    ph: rand(TAU),
                    sz: rand(1.2, 3.2),
                    delay: 400 + i / 55 * 1800
                }));
            sparks = Array.from({
                length: Math.floor(44 * q.density)
            }, ()=>({
                    a: rand(TAU),
                    v: R * rand(0.9, 2.6),
                    len: R * rand(0.15, 0.5),
                    d: rand(0, 200)
                }));
        }
        function render(f) {
            const { ctx, t, dt } = f;
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, w, h);
            if (!bg) {
                bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, diag * 0.6);
                bg.addColorStop(0, "rgb(8,40,28)");
                bg.addColorStop(0.55, "rgb(3,16,11)");
                bg.addColorStop(1, "rgb(1,5,4)");
            }
            ctx.globalAlpha = easeOutCubic(seg(t, 0, 650));
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
            const pull = seg(t, 1400, 3400);
            const contract = easeInCubic(seg(t, 3350, summonMs));
            const k = 1 - contract * 0.94;
            angMain += dt * (0.00022 + 0.0006 * pull);
            angA -= dt * (0.0003 + 0.0008 * pull);
            angB += dt * (0.0006 + 0.0016 * pull);
            angC -= dt * (0.001 + 0.0025 * pull);
            swirl.update(dt, pull > 0 ? 0.12 + pull * 0.88 : 0, 0.0004 + 0.0016 * pull);
            ctx.globalCompositeOperation = "lighter";
            const amb = 0.08 + 0.5 * easeInQuad(pull);
            dot(ctx, glowSoft, cx, cy, R * (0.95 + 0.35 * pull), amb * easeOutCubic(seg(t, 200, 900)));
            for (const m of motes){
                m.x += m.vx * dt + Math.sin(t * 0.0008 + m.ph) * 0.012 * dt;
                m.y += m.vy * dt;
                if (m.y < -10) {
                    m.y = h + 10;
                    m.x = rand(w);
                }
                if (m.x < -10) m.x = w + 10;
                if (m.x > w + 10) m.x = -10;
                const a = seg(t, m.delay, m.delay + 600) * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.0021 + m.ph)));
                dot(ctx, glow, m.x, m.y, m.sz * 3.2, a * 0.8 * (1 - seg(t, summonMs, summonMs + 300)));
            }
            ctx.globalAlpha = 1;
            const appear = easeOutCubic(seg(t, 300, 1500));
            const fade = 1 - seg(t, summonMs - 120, summonMs + 260);
            const pulse = 0.84 + 0.16 * Math.sin(t * 0.004);
            blit(ctx, main, cx, cy, angMain, lerp(0.78, 1, appear) * k, appear * fade * pulse);
            const sub = (spr, ang, start)=>{
                const p = seg(t, start, start + 750);
                if (p <= 0) return;
                blit(ctx, spr, cx, cy, ang, lerp(1.45, 1, easeOutBack(p)) * k, p * fade * 0.95);
            };
            sub(ringA, angA, 1400);
            sub(ringB, angB, 1800);
            sub(ringC, angC, 2200);
            swirl.draw(ctx, cx, cy, seg(t, 1300, 2100) * fade, glow, L, seg(t, 1300, 2600));
            const cp = easeInQuad(pull);
            const coreR = R * (0.04 + 0.36 * cp) * (1 + contract * 1.2);
            dot(ctx, glow, cx, cy, coreR, (0.25 + 0.7 * cp) * easeOutCubic(seg(t, 900, 1700)));
            if (pull > 0.2) {
                const bp = seg(pull, 0.2, 1);
                const bw = R * (0.05 + 0.2 * bp) * (1 + contract * 2);
                const bh = h * (0.45 + 0.65 * bp);
                ctx.globalAlpha = 0.7 * bp;
                ctx.drawImage(beam, cx - bw / 2, cy - bh / 2, bw, bh);
                ctx.globalAlpha = 1;
            }
            if (t >= summonMs) {
                const bt = t - summonMs;
                const bE = easeOutExpo(seg(bt, 0, 900));
                dot(ctx, glow, cx, cy, lerp(R * 0.3, diag * 0.9, bE), 1);
                const bw = R * (0.3 + 1.6 * bE);
                ctx.globalAlpha = 1 - seg(bt, 650, 1300);
                ctx.drawImage(beam, cx - bw / 2, cy - h * 0.75, bw, h * 1.5);
                ctx.globalAlpha = 1;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(1, 0.07);
                dot(ctx, glow, 0, 0, lerp(R * 0.5, diag * 0.9, bE), 0.9 * (1 - seg(bt, 400, 1100)));
                ctx.restore();
                const sp = easeOutCubic(seg(bt, 0, 1000));
                ctx.strokeStyle = rgba(L, (1 - sp) * 0.9);
                ctx.lineWidth = lerp(10, 1.5, sp);
                ctx.beginPath();
                ctx.arc(cx, cy, R * 0.2 + R * 1.9 * sp, 0, TAU);
                ctx.stroke();
                ctx.lineCap = "round";
                for (const s of sparks){
                    const p = easeOutCubic(seg(bt - s.d, 0, 900));
                    if (p <= 0) continue;
                    const r1 = s.v * 0.55 * p + R * 0.1;
                    const r0 = Math.max(0, r1 - s.len * (1 - p * 0.6));
                    ctx.strokeStyle = rgba(L, (1 - p) * 0.9);
                    ctx.lineWidth = 2.2 * (1 - p * 0.6);
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0);
                    ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1);
                    ctx.stroke();
                }
                ctx.globalCompositeOperation = "source-over";
                ctx.fillStyle = rgba([
                    200,
                    255,
                    230
                ], seg(bt, 220, 760));
                ctx.fillRect(0, 0, w, h);
            }
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
        }
        return {
            summonMs,
            totalMs,
            cues,
            resize,
            render,
            shake: ()=>0
        };
    }
    return createCommonScene;
  })();

  const createRare = (() => {
    function createRareScene(q) {
        const th = RARITY_THEME.RARE;
        const C = th.rgb, L = th.light;
        const HOT = [
            242,
            232,
            255
        ];
        const ELEC = [
            176,
            120,
            255
        ];
        const { summonMs, totalMs } = th;
        const glow = makeGlow([
            240,
            225,
            255
        ], C);
        const glowSoft = makeGlow([
            190,
            130,
            255
        ], [
            80,
            30,
            190
        ]);
        const sparkle = makeSparkle(HOT, C);
        const glyphs = makeGlyphs(20, 23);
        let w = 0, h = 0, cx = 0, cy = 0, R = 1, diag = 1, ws = 1;
        let l1, l2, l3;
        let swirl;
        let bg = null;
        let bolts = [];
        let arcs = [];
        let bokeh = [];
        let sparks = [];
        let a1 = 0, a2 = 0, a3 = 0, beat = 0;
        let boltAcc = 0, arcAcc = 0;
        const cues = [
            {
                at: 150,
                cue: "circle"
            },
            {
                at: 1200,
                cue: "charge",
                duration: 3200
            },
            {
                at: 3500,
                cue: "implode"
            },
            {
                at: summonMs,
                cue: "climax"
            }
        ];
        function resize(W, H, dprIn) {
            w = W;
            h = H;
            cx = W / 2;
            cy = H / 2;
            R = Math.min(W, H) * 0.43;
            diag = Math.hypot(W, H);
            ws = clamp(R / 430, 0.6, 1.4);
            bg = null;
            const dpr = Math.min(dprIn, 1.5);
            const lw = Math.max(1.4, R * 0.006);
            const s1 = rgba(C, 0.95), s2 = rgba(C, 0.5), sL = rgba(L, 0.95);
            l1 = makeSprite(R * 1.1, dpr, (g)=>{
                setGlow(g, rgba(C, 0.95), R * 0.035);
                ringPath(g, R, lw * 2.2, sL);
                ringPath(g, R * 0.95, lw, s1);
                glyphRing(g, glyphs, R * 0.855, R * 0.062, 20, lw * 1.25, sL);
                ringPath(g, R * 0.775, lw * 1.8, s1);
                ticks(g, R * 0.95, R * 0.92, 120, lw * 0.7, s2, 10, R * 0.02);
                ticks(g, R * 0.775, R * 0.75, 60, lw * 0.7, s2);
            });
            l2 = makeSprite(R * 0.8, dpr, (g)=>{
                setGlow(g, rgba(C, 0.95), R * 0.03);
                starPolygon(g, R * 0.72, 7, 3, -Math.PI / 2, lw * 1.5, s1);
                ringPath(g, R * 0.72, lw * 1.4, sL);
                ringPath(g, R * 0.69, lw * 0.8, s2, [
                    R * 0.03,
                    R * 0.025
                ]);
                ringPath(g, R * 0.55, lw * 1.2, s1);
                for(let i = 0; i < 7; i++){
                    const a = -Math.PI / 2 + i / 7 * TAU;
                    g.beginPath();
                    g.arc(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72, R * 0.032, 0, TAU);
                    g.lineWidth = lw * 1.2;
                    g.strokeStyle = sL;
                    g.stroke();
                }
            });
            l3 = makeSprite(R * 0.56, dpr, (g)=>{
                setGlow(g, rgba(C, 0.95), R * 0.03);
                polygon(g, R * 0.48, 3, -Math.PI / 2, lw * 1.5, s1);
                polygon(g, R * 0.48, 3, Math.PI / 2, lw * 1.5, s1);
                ringPath(g, R * 0.48, lw * 1.4, sL);
                glyphRing(g, glyphs, R * 0.37, R * 0.04, 8, lw, sL, 0.3);
                ringPath(g, R * 0.24, lw * 1.2, s1);
                ringPath(g, R * 0.1, lw, sL);
                g.beginPath();
                g.moveTo(-R * 0.1, 0);
                g.lineTo(R * 0.1, 0);
                g.moveTo(0, -R * 0.1);
                g.lineTo(0, R * 0.1);
                g.lineWidth = lw;
                g.strokeStyle = sL;
                g.stroke();
            });
            swirl = new Swirl(Math.floor(110 * q.density), R * 0.06, R * 1.15, 6);
            bokeh = Array.from({
                length: Math.floor(13 * q.density) + 3
            }, ()=>{
                const r = rand(22, 78) * ws;
                return {
                    x: rand(w),
                    y: rand(h),
                    r,
                    sp: (0.02 + r * 0.0009) * rand(0.8, 1.3),
                    a: rand(0.05, 0.16),
                    ph: rand(TAU)
                };
            });
            sparks = Array.from({
                length: Math.floor(110 * q.density)
            }, ()=>({
                    a: rand(TAU),
                    v: R * rand(0.8, 3.2),
                    life: rand(700, 1400),
                    sz: rand(4, 11) * ws
                }));
            bolts = [];
            arcs = [];
        }
        function spawnBolt(t, mode, cs) {
            if (bolts.length > 26) return;
            let x1, y1, x2, y2, jag;
            const a = rand(TAU);
            if (mode === "ring") {
                const r1 = R * cs * rand(0.86, 1);
                const r2 = R * rand(0.05, 0.35);
                const a2b = a + rand(-0.5, 0.5);
                x1 = cx + Math.cos(a) * r1;
                y1 = cy + Math.sin(a) * r1;
                x2 = cx + Math.cos(a2b) * r2;
                y2 = cy + Math.sin(a2b) * r2;
                jag = R * 0.12;
            } else if (mode === "chord") {
                const b = a + rand(1.6, 3.6);
                const r = R * cs * 0.96;
                x1 = cx + Math.cos(a) * r;
                y1 = cy + Math.sin(a) * r;
                x2 = cx + Math.cos(b) * r;
                y2 = cy + Math.sin(b) * r;
                jag = R * 0.1;
            } else {
                const r1 = diag * rand(0.4, 0.58);
                x1 = cx + Math.cos(a) * r1;
                y1 = cy + Math.sin(a) * r1 * 0.8;
                x2 = cx + rand(-1, 1) * R * 0.06;
                y2 = cy + rand(-1, 1) * R * 0.06;
                jag = R * 0.2;
            }
            bolts.push({
                path: makeBoltPath(x1, y1, x2, y2, jag, 2),
                born: t,
                life: rand(110, 260),
                w: rand(1.1, 2.3) * ws
            });
        }
        function render(f) {
            const { ctx, t, dt } = f;
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, w, h);
            if (!bg) {
                bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, diag * 0.62);
                bg.addColorStop(0, "rgb(34,10,78)");
                bg.addColorStop(0.5, "rgb(15,4,38)");
                bg.addColorStop(1, "rgb(4,1,11)");
            }
            ctx.globalAlpha = easeOutCubic(seg(t, 0, 700));
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
            const ramp = seg(t, 1200, 3600);
            const expand = easeOutCubic(seg(t, 3500, 4350));
            let cs = lerp(1, 1.32, expand);
            const bt = t - summonMs;
            if (bt > 0) cs *= 1 + 0.6 * seg(bt, 0, 500);
            const circleA = easeOutCubic(seg(t, 150, 1300)) * (bt > 0 ? 1 - seg(bt, 0, 420) : 1);
            const appearS = lerp(0.84, 1, easeOutCubic(seg(t, 150, 1300)));
            a1 += dt * (0.00016 + 0.0004 * ramp);
            a2 -= dt * (0.00026 + 0.0008 * ramp);
            a3 += dt * (0.0005 + 0.0016 * ramp);
            beat += dt * (0.004 + 0.016 * ramp);
            swirl.update(dt, 0.1 + 0.9 * ramp, 0.0005 + 0.0021 * ramp);
            const pulse = 0.5 + 0.5 * Math.sin(beat);
            ctx.globalCompositeOperation = "lighter";
            dot(ctx, glowSoft, cx, cy, R * 1.55, (0.12 + 0.32 * pulse) * (0.5 + 0.9 * ramp) * seg(t, 100, 800));
            const bokA = seg(t, 1000, 2200) * (1 - seg(bt, 0, 500));
            if (bokA > 0) {
                for (const b of bokeh){
                    b.x -= b.sp * dt;
                    if (b.x < -b.r) {
                        b.x = w + b.r;
                        b.y = rand(h);
                    }
                    dot(ctx, glow, b.x, b.y + Math.sin(t * 0.0006 + b.ph) * 12, b.r, b.a * bokA * (0.7 + 0.5 * pulse));
                }
            }
            const sc = appearS * cs;
            blit(ctx, l1, cx, cy, a1, sc, circleA * (0.85 + 0.15 * pulse));
            blit(ctx, l2, cx, cy, a2, sc, circleA * seg(t, 500, 1300) * (0.85 + 0.15 * pulse));
            blit(ctx, l3, cx, cy, a3, sc, circleA * seg(t, 900, 1600));
            arcAcc += dt / 1000 * (5 + 10 * ramp);
            while(arcAcc >= 1){
                arcAcc -= 1;
                if (arcs.length < 14) arcs.push({
                    path: makeArcSpark(R * rand(0.76, 0.97), rand(TAU), rand(0.25, 0.8), R * 0.02),
                    born: t,
                    life: rand(120, 320)
                });
            }
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(sc, sc);
            arcs = arcs.filter((a)=>t - a.born < a.life);
            for (const a of arcs){
                strokeBolt(ctx, a.path, ELEC, HOT, 1.5 * ws, (1 - (t - a.born) / a.life) * circleA * seg(t, 150, 700) * (0.6 + Math.random() * 0.4));
            }
            ctx.restore();
            swirl.draw(ctx, cx, cy, seg(t, 1000, 1900) * circleA, glow, L, seg(t, 1000, 2400));
            if (t >= 600 && bt < 0) {
                let rate = 0.6 + 2 * seg(t, 600, 1200);
                if (t >= 1200) rate = lerp(2.5, 16, ramp);
                if (t >= 3500) rate = 46;
                boltAcc += dt / 1000 * rate;
                while(boltAcc >= 1){
                    boltAcc -= 1;
                    const mode = t >= 3550 ? "converge" : Math.random() < 0.62 ? "ring" : "chord";
                    spawnBolt(t, mode, cs);
                }
            }
            bolts = bolts.filter((b)=>t - b.born < b.life);
            const boltFade = bt > 0 ? 1 - seg(bt, 0, 300) : 1;
            for (const b of bolts){
                const age = (t - b.born) / b.life;
                strokeBolt(ctx, b.path, ELEC, HOT, b.w, (1 - age * age) * (0.55 + Math.random() * 0.45) * boltFade);
            }
            const core = easeInQuad(seg(t, 1500, 4400));
            dot(ctx, glow, cx, cy, R * (0.08 + 0.55 * core) * (1 + 0.12 * pulse), (0.3 + 0.65 * core) * seg(t, 900, 1700));
            if (bt > 0) {
                const e = easeOutExpo(seg(bt, 0, 800));
                dot(ctx, glow, cx, cy, lerp(R * 0.4, diag * 0.95, e), 1);
                for(let i = 0; i < 2; i++){
                    const p = easeOutCubic(seg(bt - i * 150, 0, 1100));
                    if (p <= 0) continue;
                    ctx.strokeStyle = rgba(i ? C : HOT, (1 - p) * 0.9);
                    ctx.lineWidth = lerp(18, 2, p) * ws;
                    ctx.beginPath();
                    ctx.arc(cx, cy, R * 0.25 + diag * 0.62 * p, 0, TAU);
                    ctx.stroke();
                }
                ctx.lineCap = "round";
                for (const s of sparks){
                    const p = seg(bt, 0, s.life);
                    if (p >= 1) continue;
                    const pe = easeOutCubic(p);
                    const r1 = R * 0.15 + s.v * 0.6 * pe;
                    const rp = R * 0.15 + s.v * 0.6 * easeOutCubic(Math.max(0, p - 0.05));
                    const x = cx + Math.cos(s.a) * r1, y = cy + Math.sin(s.a) * r1;
                    ctx.strokeStyle = rgba(L, (1 - p) * 0.7);
                    ctx.lineWidth = 1.6 * ws;
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(s.a) * rp, cy + Math.sin(s.a) * rp);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    dot(ctx, sparkle, x, y, s.sz * (1 - p * 0.6), 1 - p);
                }
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = "source-over";
                const cover = mixRGB([
                    128,
                    60,
                    240
                ], [
                    6,
                    2,
                    15
                ], seg(bt, 650, 1700));
                ctx.fillStyle = rgba(cover, seg(bt, 100, 560));
                ctx.fillRect(0, 0, w, h);
            }
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
        }
        const shake = (t)=>{
            if (q.reduced) return 0;
            const bt = t - summonMs;
            if (t < 3500) return 0;
            if (bt < 0) return 7 * seg(t, 3500, summonMs);
            return 8 * Math.exp(-bt / 260);
        };
        return {
            summonMs,
            totalMs,
            cues,
            resize,
            render,
            shake
        };
    }
    return createRareScene;
  })();

  const createEpic = (() => {
    const CORNERS = [
        [
            0,
            0
        ],
        [
            1,
            0
        ],
        [
            0,
            1
        ],
        [
            1,
            1
        ]
    ];
    function createEpicScene(q) {
        const th = RARITY_THEME.EPIC;
        const C = th.rgb, L = th.light;
        const WHITE = [
            255,
            250,
            226
        ];
        const { summonMs, totalMs } = th;
        const glow = makeGlow([
            255,
            250,
            232
        ], C);
        const glowSoft = makeGlow([
            255,
            224,
            140
        ], [
            190,
            110,
            10
        ]);
        const sparkle = makeSparkle([
            255,
            248,
            222
        ], C);
        const beam = makeBeam(C, [
            255,
            246,
            205
        ]);
        const glyphs = makeGlyphs(24, 31);
        let w = 0, h = 0, cx = 0, cy = 0, R = 1, diag = 1, ws = 1;
        let l1, l2, l3, l4;
        let dust = [];
        let sparks = [];
        let shaftG = null;
        let rayG = null;
        let angs = [
            0,
            0,
            0,
            0
        ];
        let rotRay = 0;
        const cues = [
            {
                at: 700,
                cue: "circle"
            },
            {
                at: 2000,
                cue: "charge",
                duration: 2900
            },
            {
                at: 4400,
                cue: "implode"
            },
            {
                at: summonMs,
                cue: "climax"
            }
        ];
        function resize(W, H, dprIn) {
            w = W;
            h = H;
            cx = W / 2;
            cy = H / 2;
            R = Math.min(W, H) * 0.46;
            diag = Math.hypot(W, H);
            ws = clamp(R / 497, 0.55, 1.4);
            shaftG = null;
            rayG = null;
            const dpr = Math.min(dprIn, 1.5);
            const lw = Math.max(1.5, R * 0.006);
            const goldStops = [
                [
                    0,
                    "#7a4a08"
                ],
                [
                    0.1,
                    "#ffe9a0"
                ],
                [
                    0.22,
                    "#c88a1e"
                ],
                [
                    0.36,
                    "#fff6cf"
                ],
                [
                    0.5,
                    "#9a5f0e"
                ],
                [
                    0.62,
                    "#ffd975"
                ],
                [
                    0.76,
                    "#b27816"
                ],
                [
                    0.88,
                    "#fff0b8"
                ],
                [
                    1,
                    "#7a4a08"
                ]
            ];
            const pale = rgba(L, 0.92);
            l1 = makeSprite(R * 1.07, dpr, (g)=>{
                const metal = metalGradient(g, R, goldStops);
                setGlow(g, rgba(C, 0.8), R * 0.03);
                ringPath(g, R, lw * 3.2, metal);
                ringPath(g, R * 0.962, lw * 1.2, pale);
                ticks(g, R * 0.95, R * 0.915, 120, lw * 0.8, rgba(C, 0.85), 10, R * 0.022);
                glyphRing(g, glyphs, R * 0.855, R * 0.058, 24, lw * 1.3, metal);
                ringPath(g, R * 0.785, lw * 2.4, metal);
                ringPath(g, R * 0.765, lw * 0.8, rgba(C, 0.6), [
                    R * 0.02,
                    R * 0.02
                ]);
            });
            l2 = makeSprite(R * 0.8, dpr, (g)=>{
                const metal = metalGradient(g, R, goldStops, 1.2);
                setGlow(g, rgba(C, 0.8), R * 0.025);
                ringPath(g, R * 0.74, lw * 2, metal);
                ringPath(g, R * 0.62, lw * 2.4, metal);
                for(let i = 0; i < 12; i++){
                    const a = i / 12 * TAU;
                    g.save();
                    g.rotate(a);
                    g.beginPath();
                    g.moveTo(R * 0.625, -R * 0.035);
                    g.lineTo(R * 0.735, 0);
                    g.lineTo(R * 0.625, R * 0.035);
                    g.closePath();
                    g.fillStyle = rgba(C, 0.4);
                    g.fill();
                    g.lineWidth = lw;
                    g.strokeStyle = pale;
                    g.stroke();
                    g.restore();
                }
            });
            l3 = makeSprite(R * 0.62, dpr, (g)=>{
                const metal = metalGradient(g, R, goldStops, 2.4);
                setGlow(g, rgba(C, 0.8), R * 0.025);
                starPolygon(g, R * 0.55, 8, 3, 0, lw * 1.6, metal);
                polygon(g, R * 0.55, 8, 0, lw * 1.2, rgba(C, 0.8));
                ringPath(g, R * 0.58, lw * 2, metal);
                glyphRing(g, glyphs, R * 0.46, R * 0.04, 12, lw * 1.1, pale, 0.2);
                ringPath(g, R * 0.37, lw * 1.4, metal);
            });
            l4 = makeSprite(R * 0.37, dpr, (g)=>{
                const metal = metalGradient(g, R, goldStops, 3.6);
                setGlow(g, rgba(C, 0.9), R * 0.02);
                starPolygon(g, R * 0.33, 8, 3, Math.PI / 8, lw * 1.5, metal);
                ringPath(g, R * 0.34, lw * 1.8, metal);
                ringPath(g, R * 0.2, lw * 1.2, pale);
                ringPath(g, R * 0.07, lw * 1.6, pale);
            });
            dust = Array.from({
                length: Math.floor(150 * q.density)
            }, (_, i)=>({
                    x: rand(W),
                    y: rand(H),
                    vy: rand(0.015, 0.06) * ws,
                    ph: rand(TAU),
                    sz: rand(1.6, 4.2) * ws,
                    star: Math.random() < 0.28,
                    tw: rand(0.002, 0.006),
                    delay: 1800 + i / 150 * 1600
                }));
            sparks = Array.from({
                length: Math.floor(150 * q.density)
            }, ()=>({
                    a: rand(TAU),
                    v: R * rand(0.7, 3),
                    life: rand(900, 1700),
                    sz: rand(6, 20) * ws,
                    tw: rand(0.01, 0.02)
                }));
        }
        function render(f) {
            const { ctx, t, dt } = f;
            const bt = t - summonMs;
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, w, h);
            ctx.globalAlpha = easeOutCubic(seg(t, 0, 420));
            ctx.fillStyle = "rgb(3,2,1)";
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
            const spd = 1 + 1.8 * seg(t, 2000, 4400);
            angs[0] += dt * 0.00012 * spd;
            angs[1] -= dt * 0.00022 * spd;
            angs[2] += dt * 0.0004 * spd;
            angs[3] -= dt * 0.0007 * spd;
            rotRay += dt * 0.0002;
            const build = seg(t, 2000, 4400);
            ctx.globalCompositeOperation = "lighter";
            dot(ctx, glowSoft, cx, cy, R * 1.5, (0.05 + 0.45 * easeInQuad(build)) * seg(t, 300, 1500));
            const rayA = seg(t, 1900, 3400) * (1 - seg(bt, 0, 700));
            if (rayA > 0) {
                if (!rayG) {
                    rayG = ctx.createLinearGradient(0, -h * 0.05, 0, h * 1.05);
                    rayG.addColorStop(0, "rgba(255,226,140,0.32)");
                    rayG.addColorStop(0.55, "rgba(255,200,90,0.1)");
                    rayG.addColorStop(1, "rgba(255,190,70,0)");
                }
                ctx.fillStyle = rayG;
                ctx.globalAlpha = rayA * (0.8 + 0.2 * Math.sin(t * 0.002));
                const L0 = diag * 1.2;
                for(let i = 0; i < 7; i++){
                    const base = -0.62 + i / 6 * 1.24;
                    const a = Math.PI / 2 + base + 0.05 * Math.sin(t * 0.0004 + i * 1.7);
                    ctx.beginPath();
                    ctx.moveTo(cx + (i - 3) * w * 0.004, -h * 0.05);
                    ctx.lineTo(cx + Math.cos(a - 0.035) * L0, -h * 0.05 + Math.sin(a - 0.035) * L0);
                    ctx.lineTo(cx + Math.cos(a + 0.045) * L0, -h * 0.05 + Math.sin(a + 0.045) * L0);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }
            const shaftA = easeOutCubic(seg(t, 300, 1400)) * (1 - seg(bt, 0, 700));
            if (shaftA > 0) {
                if (!shaftG) {
                    shaftG = ctx.createLinearGradient(0, 0, 0, cy + R * 0.4);
                    shaftG.addColorStop(0, "rgba(255,236,170,0.75)");
                    shaftG.addColorStop(0.6, "rgba(255,205,95,0.28)");
                    shaftG.addColorStop(1, "rgba(255,190,70,0)");
                }
                ctx.fillStyle = shaftG;
                const flick = 0.88 + 0.12 * Math.sin(t * 0.003);
                for (const [wide, al] of [
                    [
                        1,
                        0.35
                    ],
                    [
                        0.4,
                        0.55
                    ]
                ]){
                    ctx.globalAlpha = shaftA * flick * al;
                    ctx.beginPath();
                    ctx.moveTo(cx - w * 0.012 * wide, 0);
                    ctx.lineTo(cx + w * 0.012 * wide, 0);
                    ctx.lineTo(cx + R * 0.55 * wide, cy + R * 0.4);
                    ctx.lineTo(cx - R * 0.55 * wide, cy + R * 0.4);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }
            const appear = easeOutCubic(seg(t, 700, 2300));
            const circleA = appear * (bt > 0 ? 1 - seg(bt, 0, 620) : 1);
            let sc = lerp(0.88, 1, appear);
            if (bt > 0) sc *= 1 + 0.75 * easeOutCubic(seg(bt, 0, 700));
            const blaze = easeInQuad(seg(t, 4300, summonMs));
            const layers = [
                [
                    l1,
                    angs[0],
                    1
                ],
                [
                    l2,
                    angs[1],
                    seg(t, 1100, 2400)
                ],
                [
                    l3,
                    angs[2],
                    seg(t, 1500, 2700)
                ],
                [
                    l4,
                    angs[3],
                    seg(t, 1800, 3000)
                ]
            ];
            for (const [spr, ang, vis] of layers){
                blit(ctx, spr, cx, cy, ang, sc, circleA * vis);
                if (blaze > 0) blit(ctx, spr, cx, cy, ang, sc * (1 + 0.04 * blaze), circleA * vis * blaze * 0.85);
            }
            if (circleA > 0.4) {
                const glints = [
                    [
                        l1,
                        angs[0],
                        t * 0.0011,
                        1
                    ],
                    [
                        l1,
                        angs[0],
                        t * 0.0011 + Math.PI,
                        0.7
                    ],
                    [
                        l2,
                        angs[1],
                        -t * 0.0016,
                        0.9
                    ],
                    [
                        l3,
                        angs[2],
                        t * 0.0021,
                        0.8
                    ]
                ];
                for (const [spr, ang, ga, k] of glints){
                    for (const [wd, al] of [
                        [
                            0.6,
                            0.12
                        ],
                        [
                            0.3,
                            0.2
                        ],
                        [
                            0.1,
                            0.3
                        ]
                    ]){
                        ctx.save();
                        ctx.beginPath();
                        ctx.moveTo(cx, cy);
                        ctx.arc(cx, cy, R * 1.3 * sc, ga - wd, ga);
                        ctx.closePath();
                        ctx.clip();
                        blit(ctx, spr, cx, cy, ang, sc, al * k * circleA * seg(t, 1400, 2200));
                        ctx.restore();
                    }
                }
            }
            const bp = easeInOutCubic(seg(t, 2000, 3700));
            if (bp > 0) {
                const fade = 1 - seg(bt, 0, 500);
                for (const [fx, fy] of CORNERS){
                    const ax = fx * w, ay = fy * h;
                    const hx = lerp(ax, cx, bp * 0.97), hy = lerp(ay, cy, bp * 0.97);
                    const g = ctx.createLinearGradient(ax, ay, hx, hy);
                    g.addColorStop(0, "rgba(255,200,80,0)");
                    g.addColorStop(0.7, "rgba(255,214,110,0.55)");
                    g.addColorStop(1, "rgba(255,250,225,1)");
                    ctx.lineCap = "round";
                    ctx.strokeStyle = g;
                    for (const [lwm, al] of [
                        [
                            10,
                            0.18
                        ],
                        [
                            4,
                            0.45
                        ],
                        [
                            1.6,
                            1
                        ]
                    ]){
                        ctx.globalAlpha = al * fade * (0.85 + 0.15 * Math.sin(t * 0.006 + fx * 3));
                        ctx.lineWidth = lwm * ws;
                        ctx.beginPath();
                        ctx.moveTo(ax, ay);
                        ctx.lineTo(hx, hy);
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1;
                    dot(ctx, glow, hx, hy, 26 * ws + 20 * bp, 0.9 * fade);
                }
            }
            const dustFade = 1 - seg(bt, 0, 500);
            for (const p of dust){
                p.y -= p.vy * dt;
                p.x += Math.sin(t * 0.0006 + p.ph) * 0.02 * dt;
                if (p.y < -12) {
                    p.y = h + 12;
                    p.x = rand(w);
                }
                const a = seg(t, p.delay, p.delay + 700) * dustFade * (0.35 + 0.65 * Math.abs(Math.sin(t * p.tw + p.ph)));
                if (p.star) dot(ctx, sparkle, p.x, p.y, p.sz * 4.2, a);
                else dot(ctx, glow, p.x, p.y, p.sz * 2.6, a * 0.8);
            }
            ctx.globalAlpha = 1;
            const pillarP = easeOutCubic(seg(t, 2600, 4800));
            if (pillarP > 0) {
                const pa = seg(t, 2400, 3600) * (0.8 + 0.2 * Math.sin(t * 0.007)) * (1 - seg(bt, 300, 900));
                const bw = R * (0.07 + 0.34 * pillarP);
                ctx.globalAlpha = pa * 0.6;
                ctx.drawImage(beam, cx - bw, -h * 0.05, bw * 2, h * 1.1);
                ctx.globalAlpha = pa;
                ctx.drawImage(beam, cx - bw * 0.38, -h * 0.05, bw * 0.76, h * 1.1);
                ctx.globalAlpha = 1;
            }
            dot(ctx, glow, cx, cy, R * (0.05 + 0.5 * easeInQuad(build) + 0.5 * blaze), (0.25 + 0.7 * build) * seg(t, 1800, 2600) * (1 - seg(bt, 600, 1200)));
            const rayP = easeOutCubic(seg(t, 4400, summonMs + 500));
            const rayFade = 1 - seg(bt, 600, 1500);
            if (rayP > 0 && rayFade > 0) {
                const len = diag * (0.15 + 0.75 * rayP);
                const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
                rg.addColorStop(0, "rgba(255,252,232,0.95)");
                rg.addColorStop(0.45, "rgba(255,214,110,0.35)");
                rg.addColorStop(1, "rgba(255,190,70,0)");
                ctx.fillStyle = rg;
                ctx.globalAlpha = rayP * rayFade * 0.9;
                ctx.beginPath();
                const n = 16;
                for(let i = 0; i < n; i++){
                    const a = rotRay + i / n * TAU;
                    const half = (i % 2 ? 0.012 : 0.024) * (1 + 0.5 * rayP);
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(cx + Math.cos(a - half) * len, cy + Math.sin(a - half) * len);
                    ctx.lineTo(cx + Math.cos(a + half) * len, cy + Math.sin(a + half) * len);
                    ctx.closePath();
                }
                ctx.fill();
                ctx.globalAlpha = 1;
            }
            if (bt > 0) {
                const e = easeOutExpo(seg(bt, 0, 900));
                dot(ctx, glow, cx, cy, lerp(R * 0.3, diag * 1.0, e), 1);
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(1, 0.05);
                dot(ctx, glow, 0, 0, lerp(R, diag * 1.1, e), 0.95 * (1 - seg(bt, 500, 1300)));
                ctx.restore();
                const waves = [
                    [
                        WHITE,
                        0,
                        16
                    ],
                    [
                        C,
                        140,
                        10
                    ],
                    [
                        [
                            255,
                            150,
                            40
                        ],
                        300,
                        6
                    ]
                ];
                for (const [col, d, lwv] of waves){
                    const p = easeOutCubic(seg(bt - d, 0, 1300));
                    if (p <= 0) continue;
                    ctx.strokeStyle = rgba(col, (1 - p) * 0.95);
                    ctx.lineWidth = lerp(lwv * 2.2, 1.5, p) * ws;
                    ctx.beginPath();
                    ctx.arc(cx, cy, R * 0.2 + diag * 0.72 * p, 0, TAU);
                    ctx.stroke();
                }
                for (const s of sparks){
                    const p = seg(bt, 0, s.life);
                    if (p >= 1) continue;
                    const r1 = R * 0.12 + s.v * 0.62 * easeOutCubic(p);
                    dot(ctx, sparkle, cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1 + p * p * R * 0.15, s.sz * (1 - p * 0.5) * (0.6 + 0.4 * Math.sin(bt * s.tw)), (1 - p) * 0.95);
                }
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = "source-over";
                const cover = mixRGB([
                    255,
                    240,
                    190
                ], [
                    14,
                    8,
                    2
                ], seg(bt, 1300, 2200));
                ctx.fillStyle = rgba(cover, seg(bt, 300, 900));
                ctx.fillRect(0, 0, w, h);
            }
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
        }
        const shake = (t)=>{
            if (q.reduced) return 0;
            if (t < 4650) return 0;
            if (t < summonMs) return 5 * seg(t, 4650, summonMs);
            return 9 * Math.exp(-(t - summonMs) / 380);
        };
        return {
            summonMs,
            totalMs,
            cues,
            resize,
            render,
            shake
        };
    }
    return createEpicScene;
  })();

  const createMythic = (() => {
    function createMythicScene(q) {
        const th = RARITY_THEME.MYTHIC;
        const C = th.rgb;
        const HOT = [
            255,
            96,
            108
        ];
        const WH = [
            255,
            228,
            228
        ];
        const { summonMs, totalMs } = th;
        const FREEZE = 5980;
        const glow = makeGlow([
            255,
            236,
            236
        ], C);
        const glowRed = makeGlow(HOT, [
            180,
            0,
            20
        ]);
        const glowSoft = makeGlow([
            255,
            60,
            70
        ], [
            120,
            0,
            16
        ]);
        const sparkle = makeSparkle(WH, C);
        const glyphs = makeGlyphs(28, 99);
        const cloudRed = makeCloud([
            210,
            12,
            34
        ], 256, 5);
        const cloudBlack = makeCloud([
            6,
            0,
            2
        ], 256, 9);
        let w = 0, h = 0, cx = 0, cy = 0, R = 1, diag = 1, ws = 1;
        let m1, m2, m3, m4;
        let cracks = [];
        let smoke = [];
        let shards = [];
        let bolts = [];
        let petals = [];
        let sparks = [];
        let swirl;
        let vig = null;
        let ang = [
            0,
            0,
            0,
            0
        ];
        let beatPh = 0;
        let flash = 0;
        let boltAcc = 0, shardAcc = 0;
        let cleared = false;
        const cues = [
            {
                at: 450,
                cue: "implode"
            },
            {
                at: 1500,
                cue: "circle"
            },
            {
                at: 2600,
                cue: "charge",
                duration: 3400
            },
            {
                at: FREEZE,
                cue: "hush"
            },
            {
                at: summonMs,
                cue: "climax"
            }
        ];
        function buildCracks() {
            cracks = [];
            const step = R * 0.05;
            const grow = (x, y, a0, len, depth, d0, wid)=>{
                if (cracks.length > 110) return;
                const pts = [
                    x,
                    y
                ], cum = [
                    0
                ];
                let px = x, py = y, a = a0, Lc = 0;
                while(Lc < len){
                    a += rand(-0.4, 0.4);
                    px += Math.cos(a) * step;
                    py += Math.sin(a) * step;
                    Lc += step;
                    pts.push(px, py);
                    cum.push(Lc);
                    if (depth < 3 && Math.random() < 0.15 - depth * 0.03) {
                        grow(px, py, a + randSign() * rand(0.45, 1), len * rand(0.3, 0.5), depth + 1, d0 + Lc, wid * 0.62);
                    }
                }
                cracks.push({
                    pts,
                    cum,
                    d0,
                    wid,
                    total: Lc,
                    full: null
                });
            };
            const roots = 12;
            for(let i = 0; i < roots; i++){
                grow(cx, cy, i / roots * TAU + rand(-0.25, 0.25), diag * rand(0.34, 0.5), 0, 0, 3.4 * ws);
            }
        }
        function crackPath(c, len) {
            const p = new Path2D();
            p.moveTo(c.pts[0], c.pts[1]);
            for(let i = 1; i < c.cum.length; i++){
                if (c.cum[i] <= len) p.lineTo(c.pts[2 * i], c.pts[2 * i + 1]);
                else {
                    const f = (len - c.cum[i - 1]) / (c.cum[i] - c.cum[i - 1]);
                    p.lineTo(lerp(c.pts[2 * i - 2], c.pts[2 * i], f), lerp(c.pts[2 * i - 1], c.pts[2 * i + 1], f));
                    break;
                }
            }
            return p;
        }
        function resize(W, H, dprIn) {
            w = W;
            h = H;
            cx = W / 2;
            cy = H / 2;
            R = Math.min(W, H) * 0.5;
            diag = Math.hypot(W, H);
            ws = clamp(R / 540, 0.5, 1.4);
            vig = null;
            cleared = false;
            const dpr = Math.min(dprIn, 1.5);
            const lw = Math.max(1.5, R * 0.0055);
            const red = rgba(C, 1), hot = rgba(HOT, 1), soft = rgba(C, 0.55);
            m1 = makeSprite(R * 1.07, dpr, (g)=>{
                setGlow(g, rgba(C, 1), R * 0.03);
                ringPath(g, R, lw * 2.6, hot);
                ringPath(g, R * 0.965, lw, red);
                ticks(g, R * 0.985, R * 0.952, 180, lw * 0.7, soft, 10, R * 0.02);
                glyphRing(g, glyphs, R * 0.865, R * 0.07, 28, lw * 1.35, hot);
                ringPath(g, R * 0.785, lw * 2.4, red);
                ringPath(g, R * 0.765, lw * 0.9, soft);
                g.beginPath();
                for(let i = 0; i < 24; i++){
                    const a = i / 24 * TAU;
                    const a2 = (i + 0.5) / 24 * TAU;
                    g.moveTo(Math.cos(a - 0.05) * R * 0.785, Math.sin(a - 0.05) * R * 0.785);
                    g.lineTo(Math.cos(a2) * R * 0.69, Math.sin(a2) * R * 0.69);
                    g.lineTo(Math.cos(a + 0.05 + 0.13) * R * 0.785, Math.sin(a + 0.05 + 0.13) * R * 0.785);
                }
                g.lineWidth = lw;
                g.strokeStyle = soft;
                g.stroke();
            });
            m2 = makeSprite(R * 0.74, dpr, (g)=>{
                setGlow(g, rgba(C, 1), R * 0.025);
                starPolygon(g, R * 0.68, 9, 4, -Math.PI / 2, lw * 1.7, hot);
                polygon(g, R * 0.68, 9, -Math.PI / 2, lw * 1.1, soft);
                ringPath(g, R * 0.69, lw * 1.5, red);
                ringPath(g, R * 0.5, lw, soft, [
                    R * 0.03,
                    R * 0.022
                ]);
                for(let i = 0; i < 9; i++){
                    const a = -Math.PI / 2 + i / 9 * TAU;
                    g.beginPath();
                    g.arc(Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68, R * 0.03, 0, TAU);
                    g.lineWidth = lw * 1.3;
                    g.strokeStyle = hot;
                    g.stroke();
                }
            });
            m3 = makeSprite(R * 0.52, dpr, (g)=>{
                setGlow(g, rgba(C, 1), R * 0.025);
                polygon(g, R * 0.46, 3, -Math.PI / 2, lw * 1.6, hot);
                polygon(g, R * 0.46, 3, Math.PI / 2, lw * 1.6, hot);
                ringPath(g, R * 0.46, lw * 1.5, red);
                glyphRing(g, glyphs, R * 0.36, R * 0.045, 10, lw * 1.1, hot, 0.2);
                ringPath(g, R * 0.28, lw * 1.2, soft);
            });
            m4 = makeSprite(R * 0.27, dpr, (g)=>{
                setGlow(g, rgba(C, 1), R * 0.02);
                starPolygon(g, R * 0.24, 5, 2, -Math.PI / 2, lw * 1.5, hot);
                ringPath(g, R * 0.24, lw * 1.6, red);
                ringPath(g, R * 0.1, lw, soft);
                g.beginPath();
                g.moveTo(-R * 0.09, 0);
                g.quadraticCurveTo(0, -R * 0.07, R * 0.09, 0);
                g.quadraticCurveTo(0, R * 0.07, -R * 0.09, 0);
                g.lineWidth = lw * 1.2;
                g.strokeStyle = hot;
                g.stroke();
                g.beginPath();
                g.arc(0, 0, R * 0.025, 0, TAU);
                g.fillStyle = hot;
                g.fill();
            });
            buildCracks();
            smoke = Array.from({
                length: Math.max(8, Math.floor(15 * q.density))
            }, (_, i)=>({
                    x: rand(W),
                    y: rand(H),
                    vx: rand(-0.012, 0.012) * ws,
                    vy: rand(-0.02, 0.006) * ws,
                    s: R * rand(1.7, 3.2) / 256,
                    rot: rand(TAU),
                    vr: rand(-0.00012, 0.00012),
                    dark: i % 2 === 1,
                    a: rand(0.25, 0.42)
                }));
            swirl = new Swirl(Math.floor(120 * q.density), R * 0.05, R * 1.25, 6);
            petals = Array.from({
                length: 28
            }, (_, i)=>({
                    a: i / 28 * TAU + rand(-0.12, 0.12),
                    v: R * rand(2, 4.4),
                    len: R * rand(0.1, 0.24),
                    spin: rand(-0.4, 0.4),
                    d: rand(0, 70)
                }));
            sparks = Array.from({
                length: Math.floor(170 * q.density)
            }, ()=>({
                    a: rand(TAU),
                    v: R * rand(1.2, 4.6),
                    sz: rand(6, 18) * ws,
                    life: rand(900, 1900)
                }));
            shards = [];
            bolts = [];
        }
        function spawnBolt(t) {
            if (bolts.length > 14) return;
            const k = Math.random();
            let path;
            if (k < 0.45) {
                const y0 = rand(0.08, 0.92) * h;
                path = makeBoltPath(-w * 0.05, y0, w * 1.05, y0 + rand(-0.25, 0.25) * h, h * 0.1, 3, 7);
            } else if (k < 0.9) {
                const x0 = rand(0.08, 0.92) * w;
                path = makeBoltPath(x0, -h * 0.05, x0 + rand(-0.25, 0.25) * w, h * 1.05, Math.min(w, h) * 0.1, 3, 7);
            } else {
                path = makeBoltPath(rand(w * 0.1), rand(h * 0.1), rand(w * 0.9, w), rand(h * 0.9, h), h * 0.1, 3, 7);
            }
            bolts.push({
                path,
                born: t,
                life: rand(120, 270),
                w: rand(1.4, 2.8) * ws,
                dark: Math.random() < 0.55
            });
            flash = Math.min(1, flash + 0.45);
        }
        function render(f) {
            const { ctx, t, dt } = f;
            const bt = t - summonMs;
            const frozen = t >= FREEZE && bt < 0;
            const wdt = frozen ? 0 : dt;
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, w, h);
            ctx.globalAlpha = seg(t, 0, 160);
            ctx.fillStyle = "rgb(2,0,1)";
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
            let spd = t < 2600 ? 0.15 + 0.5 * seg(t, 1500, 2600) : 0.65 + 3 * easeInQuad(seg(t, 2600, 5600));
            if (bt < 0 && t >= FREEZE) spd *= 1 - seg(t, FREEZE, FREEZE + 60);
            if (bt >= 0) spd = 3 + 6 * seg(bt, 0, 500);
            ang[0] += dt * 0.00018 * spd;
            ang[1] -= dt * 0.0003 * spd;
            ang[2] += dt * 0.0005 * spd;
            ang[3] -= dt * 0.0009 * spd;
            const bpm = lerp(52, 175, easeInQuad(seg(t, 1500, FREEZE)));
            beatPh += wdt * bpm / 60000;
            const bf = beatPh % 1;
            const pulse = clamp(Math.exp(-bf * 5.5) + 0.55 * Math.exp(-Math.pow((bf - 0.2) * 9, 2)), 0, 1.15);
            flash *= Math.exp(-dt / 90);
            if (t >= FREEZE && !cleared) {
                bolts = [];
                cleared = true;
            }
            if (t >= 2600 && t < FREEZE) {
                boltAcc += dt / 1000 * (1.5 + 9 * seg(t, 2600, 5800));
                while(boltAcc >= 1){
                    boltAcc -= 1;
                    spawnBolt(t);
                }
            }
            if (t >= 2800 && t < FREEZE) {
                shardAcc += dt / 1000 * lerp(10, 70, seg(t, 2800, 5800)) * q.density;
                while(shardAcc >= 1){
                    shardAcc -= 1;
                    if (shards.length > 150) break;
                    const a = rand(TAU);
                    const sp = R * rand(0.6, 1.7) * 0.001;
                    shards.push({
                        x: cx + Math.cos(a) * R * 0.04,
                        y: cy + Math.sin(a) * R * 0.04,
                        vx: Math.cos(a) * sp,
                        vy: Math.sin(a) * sp,
                        rot: a,
                        vr: rand(-0.01, 0.01),
                        len: R * rand(0.02, 0.06),
                        wd: R * rand(0.006, 0.016),
                        age: 0,
                        life: rand(1100, 2200)
                    });
                }
            }
            for (const s of shards){
                s.x += s.vx * wdt;
                s.y += s.vy * wdt;
                s.rot += s.vr * wdt;
                s.age += wdt;
            }
            shards = shards.filter((s)=>s.age < s.life);
            for (const s of smoke){
                s.x += s.vx * wdt;
                s.y += s.vy * wdt;
                s.rot += s.vr * wdt;
                const m = R * 1.6;
                if (s.x < -m) s.x = w + m;
                if (s.x > w + m) s.x = -m;
                if (s.y < -m) s.y = h + m;
                if (s.y > h + m) s.y = -m;
            }
            const pullIn = seg(t, 4600, FREEZE);
            swirl.update(wdt, 0.2 + 0.8 * pullIn, 0.0012 + 0.003 * pullIn);
            const ramp = seg(t, 1500, 5800);
            ctx.globalCompositeOperation = "lighter";
            const dimW = frozen ? 0.28 : 1;
            dot(ctx, glowSoft, cx, cy, R * (1.25 + 0.3 * pulse), (0.07 + 0.34 * ramp) * (0.5 + 0.5 * pulse + flash * 0.7) * seg(t, 1000, 1600) * dimW);
            const zoom = 1 + 0.2 * easeInQuad(seg(t, 1200, FREEZE));
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(zoom, zoom);
            ctx.translate(-cx, -cy);
            const smokeA = seg(t, 1400, 3000) * (frozen ? 0.5 : 1);
            if (smokeA > 0) {
                for (const s of smoke){
                    if (s.dark) continue;
                    ctx.globalCompositeOperation = "lighter";
                    blit(ctx, cloudRed, s.x, s.y, s.rot, s.s, s.a * smokeA * (0.55 + 0.45 * pulse));
                }
                ctx.globalCompositeOperation = "source-over";
                for (const s of smoke){
                    if (!s.dark) continue;
                    blit(ctx, cloudBlack, s.x, s.y, s.rot, s.s, s.a * 1.6 * smokeA);
                }
                ctx.globalCompositeOperation = "lighter";
            }
            if (t >= 1000) {
                const D = diag * 0.8 * easeOutCubic(seg(t, 1000, 3300));
                const ca = (0.55 + 0.45 * pulse) * seg(t, 1000, 1250) * (frozen ? 0.4 : 1) * (1 + flash * 0.5);
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                for (const c of cracks){
                    const len = clamp(D - c.d0, 0, c.total);
                    if (len <= 0) continue;
                    const path = len >= c.total ? c.full ??= crackPath(c, c.total) : crackPath(c, len);
                    ctx.strokeStyle = rgba(C, 0.1 * ca);
                    ctx.lineWidth = c.wid * 5;
                    ctx.stroke(path);
                    ctx.strokeStyle = rgba(C, 0.45 * ca);
                    ctx.lineWidth = c.wid * 2;
                    ctx.stroke(path);
                    ctx.strokeStyle = rgba(HOT, Math.min(1, 0.95 * ca));
                    ctx.lineWidth = c.wid * 0.8;
                    ctx.stroke(path);
                }
            }
            const shatter = bt > 0 ? easeOutCubic(seg(bt, 0, 600)) : 0;
            const cScale = (1 + 0.012 * pulse) * (1 + 1.4 * shatter);
            const cAlpha = (bt > 0 ? 1 - seg(bt, 0, 520) : 1) * (frozen ? 0.4 : 1);
            const layers = [
                [
                    m1,
                    ang[0],
                    easeInOutCubic(seg(t, 1500, 2900)),
                    R * 0.9,
                    1
                ],
                [
                    m2,
                    ang[1],
                    easeInOutCubic(seg(t, 1900, 3100)),
                    R * 0.68,
                    1
                ],
                [
                    m3,
                    ang[2],
                    easeInOutCubic(seg(t, 2300, 3300)),
                    R * 0.46,
                    1
                ],
                [
                    m4,
                    ang[3],
                    easeInOutCubic(seg(t, 2600, 3500)),
                    R * 0.24,
                    1
                ]
            ];
            if (cAlpha > 0) {
                for (const [spr, a, rev, lr] of layers){
                    if (rev <= 0) continue;
                    const al = cAlpha * (0.82 + 0.18 * pulse + flash * 0.25);
                    if (rev >= 0.999) {
                        blit(ctx, spr, cx, cy, a, cScale, al);
                    } else {
                        ctx.save();
                        ctx.beginPath();
                        ctx.moveTo(cx, cy);
                        ctx.arc(cx, cy, R * 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * rev);
                        ctx.closePath();
                        ctx.clip();
                        blit(ctx, spr, cx, cy, a, cScale, al);
                        ctx.restore();
                        const ta = -Math.PI / 2 + TAU * rev;
                        const tx = cx + Math.cos(ta) * lr, ty = cy + Math.sin(ta) * lr;
                        ctx.strokeStyle = rgba(HOT, 0.55);
                        ctx.lineWidth = 2 * ws;
                        ctx.beginPath();
                        ctx.moveTo(cx, cy);
                        ctx.lineTo(tx, ty);
                        ctx.stroke();
                        dot(ctx, glow, tx, ty, R * 0.06, 1);
                        ctx.globalAlpha = 1;
                    }
                }
                if (t > 2900) {
                    const ga = t * 0.0012;
                    for (const [wd, al] of [
                        [
                            0.7,
                            0.14
                        ],
                        [
                            0.3,
                            0.22
                        ],
                        [
                            0.1,
                            0.32
                        ]
                    ]){
                        ctx.save();
                        ctx.beginPath();
                        ctx.moveTo(cx, cy);
                        ctx.arc(cx, cy, R * 1.3 * cScale, ga - wd, ga);
                        ctx.closePath();
                        ctx.clip();
                        blit(ctx, m1, cx, cy, ang[0], cScale, al * cAlpha);
                        ctx.restore();
                    }
                }
            }
            swirl.draw(ctx, cx, cy, pullIn * 1.1 * (frozen ? 0.3 : 1), glowRed, HOT, 1);
            for (const s of shards){
                const k = s.age / s.life;
                const a = (1 - k) * Math.min(1, s.age / 120) * (frozen ? 0.4 : 1);
                ctx.save();
                ctx.translate(s.x, s.y);
                ctx.rotate(s.rot);
                ctx.fillStyle = rgba(HOT, a);
                ctx.beginPath();
                ctx.moveTo(s.len, 0);
                ctx.lineTo(0, s.wd);
                ctx.lineTo(-s.len * 0.5, 0);
                ctx.lineTo(0, -s.wd);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                ctx.strokeStyle = rgba(C, a * 0.5);
                ctx.lineWidth = s.wd * 1.2;
                ctx.beginPath();
                ctx.moveTo(s.x, s.y);
                ctx.lineTo(s.x - s.vx * 90, s.y - s.vy * 90);
                ctx.stroke();
            }
            bolts = bolts.filter((b)=>t - b.born < b.life);
            for (const b of bolts){
                const age = (t - b.born) / b.life;
                const al = (1 - age * age) * (0.55 + Math.random() * 0.45);
                ctx.globalCompositeOperation = "lighter";
                strokeBolt(ctx, b.path, C, [
                    255,
                    170,
                    170
                ], b.w, al);
                if (b.dark) {
                    ctx.globalCompositeOperation = "source-over";
                    ctx.strokeStyle = `rgba(0,0,0,${0.9 * al})`;
                    ctx.lineWidth = b.w * 1.1;
                    ctx.stroke(b.path);
                }
            }
            ctx.globalCompositeOperation = "lighter";
            if (t >= 500) {
                const sp = seg(t, 500, 1100);
                const flick = 0.75 + 0.25 * Math.sin(t * 0.05) * Math.sin(t * 0.017);
                const core = (R * (0.012 + 0.17 * Math.pow(seg(t, 1500, FREEZE), 1.5)) + lerp(2, 14, sp)) * (1 + 0.28 * pulse);
                dot(ctx, glow, cx, cy, core * (bt > 0 ? 1 + 3 * seg(bt, 0, 200) : 1), flick * (bt > 0 ? 1 - seg(bt, 120, 420) : 1));
                const fl = easeOutExpo(seg(t, 900, 1500));
                if (fl > 0) {
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.scale(1, 0.05);
                    dot(ctx, glow, 0, 0, lerp(10, R * 0.75, fl), 0.85 * (1 - seg(t, 2400, 3200) * 0.7));
                    ctx.restore();
                }
            }
            ctx.restore();
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";
            if (!vig) {
                vig = ctx.createRadialGradient(cx, cy, diag * 0.16, cx, cy, diag * 0.62);
                vig.addColorStop(0, "rgba(0,0,0,0)");
                vig.addColorStop(1, "rgba(0,0,0,0.88)");
            }
            ctx.globalAlpha = seg(t, 1200, 2400) * (bt > 0 ? 1 - seg(bt, 0, 300) : 1);
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = 1;
            if (frozen) {
                ctx.fillStyle = `rgba(0,0,0,${0.62 * seg(t, FREEZE, FREEZE + 40)})`;
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = "lighter";
                dot(ctx, glow, cx, cy, 6 + 3 * Math.sin(t * 0.08), 1);
            }
            if (bt >= 0) {
                ctx.globalCompositeOperation = "source-over";
                const cc = mixRGB([
                    205,
                    10,
                    34
                ], [
                    0,
                    0,
                    0
                ], seg(bt, 1500, 2700));
                ctx.fillStyle = rgba(cc, seg(bt, 60, 650) * (0.93 + 0.07 * seg(bt, 1500, 2700)));
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = "lighter";
                const blast = easeOutExpo(seg(bt, 0, 700));
                dot(ctx, glow, cx, cy, lerp(R * 0.2, diag * 1.2, blast), 1 - seg(bt, 600, 1400));
                const waves = [
                    [
                        WH,
                        0,
                        26
                    ],
                    [
                        HOT,
                        120,
                        18
                    ],
                    [
                        C,
                        260,
                        12
                    ]
                ];
                for (const [col, d, lwv] of waves){
                    const p = easeOutCubic(seg(bt - d, 0, 1300));
                    if (p <= 0) continue;
                    ctx.strokeStyle = rgba(col, (1 - p) * 0.95);
                    ctx.lineWidth = lerp(lwv, 2, p) * ws;
                    ctx.beginPath();
                    ctx.arc(cx, cy, R * 0.1 + diag * 0.85 * p, 0, TAU);
                    ctx.stroke();
                }
                const tau = 520;
                for (const pt of petals){
                    const tt = bt - pt.d;
                    if (tt <= 0) continue;
                    const dist = pt.v * (tau / 1000) * (1 - Math.exp(-tt / tau)) + R * 0.05;
                    const speed = pt.v * Math.exp(-tt / tau);
                    const al = 1 - seg(bt, 900, 2200);
                    if (al <= 0) continue;
                    const x = cx + Math.cos(pt.a) * dist, y = cy + Math.sin(pt.a) * dist;
                    const tail = Math.min(speed * 0.2, R * 1.2);
                    const nx = -Math.sin(pt.a) * pt.len * 0.12, ny = Math.cos(pt.a) * pt.len * 0.12;
                    ctx.fillStyle = rgba(C, al * 0.45);
                    ctx.beginPath();
                    ctx.moveTo(x + nx, y + ny);
                    ctx.lineTo(x - Math.cos(pt.a) * tail, y - Math.sin(pt.a) * tail);
                    ctx.lineTo(x - nx, y - ny);
                    ctx.closePath();
                    ctx.fill();
                    for (const [sz, col, a2] of [
                        [
                            1,
                            C,
                            0.75
                        ],
                        [
                            0.55,
                            WH,
                            0.85
                        ]
                    ]){
                        ctx.save();
                        ctx.translate(x, y);
                        ctx.rotate(pt.a + pt.spin * (tt / 1000));
                        const L0 = pt.len * sz, W0 = pt.len * 0.36 * sz;
                        ctx.fillStyle = rgba(col, al * a2);
                        ctx.beginPath();
                        ctx.moveTo(-L0 * 0.3, 0);
                        ctx.bezierCurveTo(0, -W0, L0 * 0.6, -W0 * 0.8, L0, 0);
                        ctx.bezierCurveTo(L0 * 0.6, W0 * 0.8, 0, W0, -L0 * 0.3, 0);
                        ctx.fill();
                        ctx.restore();
                    }
                }
                for (const s of sparks){
                    const p = seg(bt, 0, s.life);
                    if (p >= 1) continue;
                    const dist = s.v * 0.62 * (1 - Math.exp(-bt / 650));
                    dot(ctx, sparkle, cx + Math.cos(s.a) * dist, cy + Math.sin(s.a) * dist, s.sz * (1 - p * 0.5), (1 - p) * 0.95);
                }
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = "source-over";
                const wf = 1 - seg(bt, 0, 380);
                ctx.fillStyle = `rgba(255,244,244,${0.96 * wf * wf})`;
                ctx.fillRect(0, 0, w, h);
            }
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
        }
        const shake = (t)=>{
            const k = q.reduced ? 0.3 : 1;
            if (t < 4500) return 0;
            if (t < FREEZE) return (0.8 + 2.5 * seg(t, 4500, FREEZE)) * k;
            if (t < summonMs) return 0;
            return 17 * Math.exp(-(t - summonMs) / 650) * k;
        };
        return {
            summonMs,
            totalMs,
            cues,
            resize,
            render,
            shake
        };
    }
    return createMythicScene;
  })();

  const scenes = { COMMON: createCommon, RARE: createRare, EPIC: createEpic, MYTHIC: createMythic };
  window.BannerRollScenes = { getQuality, shakeOffset,
    create: (rarity, quality) => scenes[rarity](quality),
    theme: rarity => RARITY_THEME[rarity]
  };
})();
