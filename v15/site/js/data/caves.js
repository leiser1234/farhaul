// Samun, the wind world: where the caves stand and the shape of the dunes. Used by data/planets.js (ground) and worlds/wind.js (rock, walls, minerals).
import { clamp, smooth, fbm2, ridge2, noise2, lerp } from '../core/util.js';
// x, z = the middle of the cave mouth. a = the way the mouth faces. side = the wall that holds the mineral, -1 or 1. y = floor height.
const cave = (x, z, a, side, y = 1.4) => ({ x, z, a, side, y, c: Math.cos(a), s: Math.sin(a) });
export const CAVES = [cave(74, -52, Math.atan2(-74, 52), 1), cave(-112, -92, Math.atan2(100, 110), -1), cave(48, -214, -.35, 1, 3), cave(-84, 176, 2.75, -1, 2.4)];
export const toCave = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.c - dz * c.s, dx * c.s + dz * c.c]; };       // local: +z is out of the mouth, the cave runs to -z
export const fromCave = (c, lx, lz) => [c.x + lx * c.c + lz * c.s, c.z - lx * c.s + lz * c.c];
// Half width and height along the cave: [z, half width, height]. IN is the room, OUT the rock round it.
export const IN = [[-21, .6, 1.4], [-18, 5.6, 5.2], [-13.5, 7.8, 6.8], [-8.5, 6.6, 6], [-4, 3.9, 4.6], [0, 3.7, 4.8]], OUT = [[-34, .4, .6], [-31, 5, 5], [-25, 11, 11], [-17, 14, 14.5], [-9, 13, 13], [-3, 9.4, 9.4], [.8, 5.8, 6.6]];
export const at = (T, z) => { if (z <= T[0][0]) return [0, 0]; const e = T[T.length - 1]; if (z >= e[0]) return z > e[0] + .01 ? [0, 0] : [e[1], e[2]]; let i = 0; while (T[i + 1][0] < z) i++; const a = T[i], b = T[i + 1], k = smooth(0, 1, (z - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
const saw = f => f < .76 ? smooth(0, .8, f) : 1 - smooth(.74, 1, f);     // long climb on the windy side, steep drop behind
export function windHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z), u = (x + fbm2(x / 420, z / 420, 2) * 95 + 30 * Math.sin(z / 160)) / 150, A = 4 + 17 * smooth(-.35, .5, noise2(x / 520 + 3, z / 360)), u2 = (x + noise2(x / 80, z / 80) * 17) / 33;
    const q = ridge2(x / 1500 - 7, z / 1500 + 2, 4) * smooth(760, 2500, r), t = q * 6, mesa = (Math.floor(t) + smooth(.3, .9, t - Math.floor(t))) / 6 * 640;
    let h = smooth(34, 120, r) * (saw(u - Math.floor(u)) * A * (1 + smooth(500, 1500, r) * .9) + saw(u2 - Math.floor(u2)) * 1.5 + fbm2(x / 300, z / 300, 3) * 7 + 2 + mesa);
    if (r < 420) for (const c of CAVES) { const [lx, lz] = toCave(c, x, z), d = Math.hypot(lx, lz - clamp(lz, -22, 15)), k = smooth(38, 21, d); if (k > 0) h += (c.y - h) * k; }
    return (1 - smooth(4500, 6000, r)) * h;
  };
}
