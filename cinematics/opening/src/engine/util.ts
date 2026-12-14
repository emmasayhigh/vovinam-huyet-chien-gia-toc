// Tiện ích thuần (pure) dùng chung cho toàn engine – mọi hàm đều deterministic.
export const W = 1920;
export const H = 1080;
export const TAU = Math.PI * 2;
export const BEAT = 0.8; // 75 BPM -> mỗi phách trống 0.8s
export const DURATION = 208;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = (k: number) => Math.pow(clamp(k), 3);
export const easeBack = (k: number) => {
  k = clamp(k);
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
};
export const deg = (d: number) => (d * Math.PI) / 180;

/** hash số nguyên -> [0,1) deterministic (không dùng Math.random) */
export function hash(n: number): number {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp(a)})`;
}
export function mix(c1: string, c2: string, k: number) {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  const f = (i: number) => Math.round(lerp(a[i], b[i], k));
  return `rgb(${f(0)},${f(1)},${f(2)})`;
}
export function shade(hex: string, k: number) {
  // k<0 tối hơn, k>0 sáng hơn
  const [r, g, b] = hexToRgb(hex);
  const t = k < 0 ? 0 : 255;
  const f = (v: number) => Math.round(lerp(v, t, Math.abs(k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export function fmtTime(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
