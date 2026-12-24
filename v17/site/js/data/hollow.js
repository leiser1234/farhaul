// Morvane, the dead moon: the shape of the basin and its caves. Used by data/planets.js (ground), worlds/hollow.js (rock mesh) and for walking.
// Everything solid is one distance field: field(x, y, z) is negative in open space and positive in rock, roughly in metres.
import { clamp, smooth, lerp, noise2, fbm2 } from '../core/util.js';
export const RIM = 330, FLOOR_R = 84;                        // height of the rim above the landing floor; inside FLOOR_R the ground is plain and flat
// Radius of the basin wall in the direction of (x, z) at height y.
export function wallR(x, z, y) { const r = Math.hypot(x, z) || 1, c = x / r, s = z / r, t = y / 27 + noise2(c * 2, s * 2 + 5) * 1.4, f = t - Math.floor(t); return 111 + 9 * noise2(c * 1.9 + 3, s * 1.9 + y * .006) + 4.5 * noise2(c * 6 + y * .02, s * 6 - 4) + 1.5 * noise2(c * 17, s * 17 + y * .09) + 3.4 * (smooth(.0, .82, f) - smooth(.82, 1, f)) + y * .05; }
export function floorAt(x, z) { const r = Math.hypot(x, z); return smooth(26, 60, r) * (fbm2(x / 34, z / 34, 3) * 1.3 + noise2(x / 7, z / 7) * .14) + smooth(82, 114, r) * (4.6 + 3 * noise2(x / 19, z / 19)); }
// The caves, as chains of round rooms and tunnels. A point is [compass angle in degrees, distance from the middle, floor height, radius]. 0 degrees is -Z, 90 is +X.
const CHAINS = [
  // left: a wide entrance hall that splits in two
  [[300, 82, 0, 4.8], [300, 113, 0, 5], [302, 132, -1, 6.4], [305, 152, -2, 10]], [[305, 152, -2, 10], [312, 173, -5, 4.4], [315, 196, -9, 4.8], [318, 222, -11, 15]], [[305, 152, -2, 6], [293, 160, 1, 3.8], [285, 177, 4, 8.5]],
  // right: a narrow way down to a deep room, with a hole high in its wall
  [[60, 82, 0, 4.2], [60, 115, 0, 3.8], [66, 131, -3, 3.3], [61, 147, -8, 3.4], [70, 163, -14, 3.6], [66, 182, -19, 4.8], [64, 208, -22, 17]], [[70, 209, -9, 4.4], [77, 226, -8, 4.2], [84, 243, -7, 10]],
  // behind the ship: a hole high in the basin wall, a drop, the largest room, and a low way out at the bottom
  [[180, 104, 24, 4.4], [180, 124, 24, 4.4], [185, 143, 25, 5], [189, 158, 25, 6.4]], [[194, 197, -12, 19], [205, 172, -7, 3.3], [212, 142, -2, 3.1], [215, 113, 0, 3.2], [215, 82, 0, 3.4]],
];
const at = ([a, r, y, R], flat) => { const t = a * Math.PI / 180; return { x: r * Math.sin(t), z: -r * Math.cos(t), y: y + (flat ? R * .55 : 0), R }; };
export const TUBES = CHAINS.flatMap(c => c.slice(1).map((q, i) => ({ a: at(c[i], 1), b: at(q, 1), flat: true })));
TUBES.push({ a: { ...at([190, 166, 25, 5.4], 0) }, b: { ...at([192, 182, -3, 6.5], 0) }, flat: false });      // the drop
for (const t of TUBES) { t.dx = t.b.x - t.a.x; t.dy = t.b.y - t.a.y; t.dz = t.b.z - t.a.z; t.l2 = t.dx ** 2 + t.dy ** 2 + t.dz ** 2 || 1; }
// Where the umbrite grows: rooms, as [x, z, floor height, radius, how many].
export const ROOMS = [[285, 177, 4, 8.5, 4], [318, 222, -11, 15, 7], [64, 208, -22, 17, 4], [84, 243, -7, 10, 5], [194, 197, -12, 19, 7]].map(([a, r, y, R, n]) => { const p = at([a, r, y, R], 0); return { x: p.x, z: p.z, y, R, n }; });
const tube = (t, x, y, z, N) => { const k = clamp(((x - t.a.x) * t.dx + (y - t.a.y) * t.dy + (z - t.a.z) * t.dz) / t.l2), qx = t.a.x + t.dx * k, qy = t.a.y + t.dy * k, qz = t.a.z + t.dz * k, R = t.a.R + (t.b.R - t.a.R) * smooth(0, 1, k), d = Math.hypot(x - qx, y - qy, z - qz) - R + N * Math.min(1.6, .35 + R * .12); return t.flat ? Math.max(d, qy - R * .55 - y + N * .12) : d; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// Tubes that can matter near a point. Pass the list back into field() to save time when asking about many points close together.
export const nearTubes = (x, y, z, r) => TUBES.filter(t => tube(t, x, y, z, 0) < r);
export function field(x, y, z, list = TUBES) {
  const r = Math.hypot(x, z); let d = r > 150 ? r - 125 : Math.max(r - wallR(x, z, y), floorAt(x, z) - y); if (r < 76 || !list.length) return d;
  const N = noise2(x * .15 + y * .1, z * .15 - y * .08) + .42 * noise2(x * .43 + y * .33, z * .43 + y * .21); for (const t of list) d = smin(d, tube(t, x, y, z, N), 2.4); return d;
}
// How much sky a point sees (1 in the open, 0 deep in a cave), and how much of the sun. s = direction to the sun.
export const skyAt = (x, y, z) => { const r = Math.hypot(x, z), open = .2 + .8 * Math.pow(clamp(y / RIM), 1.1); if (y > RIM - 4 || r < 95) return open; const m = r - wallR(x, z, y) + 1.5; return m > 0 ? open * Math.exp(-m / 7.5) : open; };
export const sunAt = (x, y, z, s) => { const r2 = x * x + z * z, r = Math.sqrt(r2); if (y > RIM - 2) return 1; if (r > 100 && r > wallR(x, z, y) + 2) return 0; const R = 127, h = Math.hypot(s.x, s.z), ux = s.x / h, uz = s.z / h, b = x * ux + z * uz, t = -b + Math.sqrt(Math.max(0, b * b - r2 + R * R)); return smooth(-16, 12, y + t * s.y / h - RIM); };
// The ground as the ship sees it: the basin floor, then the plateau high above. `plain` is the moonscape on top.
export const hollowHeight = plain => () => { const m = plain(); return (x, z) => { const r = Math.hypot(x, z), e = 1 - smooth(2300, 5700, r), top = e * (RIM + 9 * smooth(260, 135, r)) + m(x, z) * smooth(230, 620, r); return r < 118 ? floorAt(x, z) : lerp(floorAt(x, z), top, smooth(118, 150, r)); }; };
