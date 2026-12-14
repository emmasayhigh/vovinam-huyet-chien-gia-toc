// Tiện ích dùng chung cho engine (deterministic, không dùng Math.random)
export const W = 1600;
export const H = 900;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
/** tiến độ 0..1 của t trong đoạn [a,b] */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sseg = (t: number, a: number, b: number) => smooth(seg(t, a, b));
export const mod = (n: number, m: number) => ((n % m) + m) % m;

export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
export function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}
export function noise1(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 17.3);
  const b = hash(i + 1 + seed * 17.3);
  return lerp(a, b, f * f * (3 - 2 * f));
}
export function fbm(x: number, seed = 0) {
  return noise1(x, seed) * 0.55 + noise1(x * 2.1, seed + 3) * 0.28 + noise1(x * 4.3, seed + 7) * 0.17;
}

export function parseHex(c: string): [number, number, number] {
  if (c[0] === '#') c = c.slice(1);
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  const n = parseInt(c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(c: string, a = 1) {
  const [r, g, b] = parseHex(c);
  return `rgba(${r},${g},${b},${a})`;
}
export function mix(c1: string, c2: string, k: number) {
  const a = parseHex(c1);
  const b = parseHex(c2);
  k = clamp(k);
  return `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
}
/** làm tối/sáng: k<1 tối, k>1 sáng */
export function shade(c: string, k: number) {
  const [r, g, b] = parseHex(c);
  const f = (v: number) => Math.round(clamp(v * k, 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

let canvasFactory: (w: number, h: number) => any = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export function setCanvasFactory(f: (w: number, h: number) => any) {
  canvasFactory = f;
}
export function makeCanvas(w: number, h: number) {
  return canvasFactory(w, h);
}

export interface Levels {
  low: number;
  mid: number;
  high: number;
  rms: number;
}
export interface Env {
  g: any;
  t: number; // thời gian toàn cục (audio.currentTime)
  u: number; // thời gian cục bộ trong cảnh
  dur: number;
  lv: Levels;
}
