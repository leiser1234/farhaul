// The jungle's map: clearings joined by winding paths. Everything outside them is too thick to walk through.
import { clamp, smooth, noise2, fbm2, ridge2, lerp } from '../core/util.js';
export const CLEARINGS = [[0, 0, 34], [84, -40, 17], [-96, -62, 18], [30, -172, 25], [-52, 130, 19]];   // x, z, radius
export const POOL = { x: 30, z: -192, r: 11.5, y: -.35 }, CLIFF = { z: -207, h: 33 };
const RAW = [ // each path: corner points, then how many vine curtains hang across it
  { p: [[24, -12], [44, -34], [60, -22], [72, -36]], n: 2 }, { p: [[-24, -12], [-46, -32], [-62, -14], [-80, -36], [-88, -54]], n: 3 },
  { p: [[4, -28], [-8, -62], [14, -88], [2, -116], [22, -138], [28, -156]], n: 3 }, { p: [[-6, 28], [8, 58], [-18, 80], [-14, 104], [-40, 118]], n: 3 },
  { p: [[88, -52], [99, -84], [78, -112], [64, -140], [46, -160]], n: 2 }, { p: [[-92, -76], [-72, -104], [-42, -110], [-24, -136], [10, -164]], n: 2 }, { p: [[-64, 120], [-92, 92], [-82, 58], [-106, 28], [-92, -2], [-106, -28], [-100, -48]], n: 3 },
];
const curve = p => { const o = [], g = i => p[clamp(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 9; k++) { const t = k / 9, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } o.push(p[p.length - 1]); return o; };
export const TRAILS = RAW.map(r => ({ n: r.n, pts: curve(r.p) }));
function measure(x, z) { let d = -99; for (const [a, b, r] of CLEARINGS) d = Math.max(d, r - Math.hypot(x - a, z - b)); for (const { pts } of TRAILS) for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, e] = pts[i + 1], u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)), q = Math.hypot(x - a - u * t, z - b - v * t); d = Math.max(d, 2.5 - q); } return d + noise2(x / 6, z / 6) * .45 * smooth(-6, 0, d); }
export const MAP = { half: 280, cell: 2, n: 281, d: null };
const map = () => { if (MAP.d) return MAP.d; const { half, cell, n } = MAP, d = MAP.d = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = measure(i * cell - half, j * cell - half); return d; };
// Metres inside the walkable area. Below zero is jungle.
export function trailAt(x, z) { const d = map(), { half, cell, n } = MAP; if (Math.max(Math.abs(x), Math.abs(z)) >= half - cell) return -60; let u = (x + half) / cell, v = (z + half) / cell; const i = Math.floor(u), j = Math.floor(v), o = j * n + i; u -= i; v -= j; return lerp(lerp(d[o], d[o + 1], u), lerp(d[o + n], d[o + n + 1], u), v); }
export function jungleHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z), pool = Math.hypot(x - POOL.x, z - POOL.z), near = smooth(26, 70, r), flat = smooth(40, 24, Math.hypot(x - POOL.x, z + 172));
    let h = near * (fbm2(x / 90 + 3, z / 90, 3) * 5 + fbm2(x / 28, z / 28, 2) * .7) * (1 - flat);
    const edge = CLIFF.z + noise2(x / 13, 4) * 3.5 + noise2(x / 5, 9) * 1.2 - smooth(26, 90, Math.abs(x - 30)) * 6, up = smooth(edge + 1.5, edge - 4.5, z) * smooth(250, 150, Math.abs(x - 30)); h = lerp(h, CLIFF.h + fbm2(x / 40, z / 40, 3) * 4 + noise2(x / 7, z / 7), up * smooth(-520, -330, z));
    h -= 1.9 * smooth(POOL.r + 1.5, POOL.r - 4, pool);
    // steep green towers in the distance
    const t = smooth(420, 900, r), k = noise2(x / 260 + 7, z / 260) + .35 * noise2(x / 90, z / 90 + 5); h += t * (Math.max(0, ridge2(x / 900, z / 900, 3)) * 60 + smooth(.24, .46, k) * (190 + 150 * noise2(x / 700 + 2, z / 700))); return h;
  };
}
