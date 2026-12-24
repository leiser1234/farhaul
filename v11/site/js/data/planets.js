// Planet list. A planet with a `ground` block is playable; the rest show on the nav console as not built yet.
// To add one: give it a ground block (or its own module later) and a mission in missions.js.
import { trailAt, jungleHeight } from './trails.js';
import { field, PADS, Z0, hill } from './ridge.js';
import { clamp, smooth, fbm2, ridge2, noise2, rng } from '../core/util.js';

// Builds a list of craters and returns a fast height lookup.
function craterField(seed, groups) {
  const R = rng(seed), cell = 260, grid = new Map();
  for (const { n, min, max, inner, outer, depth } of groups) for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = inner + (outer - inner) * Math.sqrt(R()), r = min + (max - min) * Math.pow(R(), 2.4), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (d - r * 1.5 < 45) continue; const c = { x, z, r, D: r * depth, e: r * 2.2 };
    for (let gx = Math.floor((x - c.e) / cell); gx <= Math.floor((x + c.e) / cell); gx++) for (let gz = Math.floor((z - c.e) / cell); gz <= Math.floor((z + c.e) / cell); gz++) { const k = gx * 4096 + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
  }
  return (x, z) => {
    const l = grid.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)); if (!l) return 0; let h = 0;
    for (const c of l) { const dx = x - c.x, dz = z - c.z, t = Math.sqrt(dx * dx + dz * dz) / c.r; if (t > 2.2) continue; const rim = c.r * .055; h += t < 1 ? -c.D * (1 - t * t) * Math.min(1, 1.35 - t * .35) + rim * t * t * t * t : rim * Math.exp(-(t - 1) * 3.4) * smooth(2.2, 1.5, t); }
    return h;
  };
}
const pad = r => smooth(30, 105, r);            // flat landing zone in the middle
const edge = r => 1 - smooth(4500, 6000, r);    // blends into the globe at the rim

function moonHeight() {
  const cr = craterField(71, [{ n: 16, min: 260, max: 820, inner: 900, outer: 4800, depth: .15 }, { n: 90, min: 45, max: 190, inner: 170, outer: 3600, depth: .19 }, { n: 620, min: 5, max: 34, inner: 60, outer: 1500, depth: .21 }]);
  return (x, z) => { const r = Math.hypot(x, z); const m = smooth(1300, 3200, r) * ridge2(x / 1900 + 3, z / 1900, 4) * 760 * (.45 + .55 * smooth(-.4, .5, noise2(x / 2600, z / 2600))); return edge(r) * pad(r) * (fbm2(x / 760, z / 760, 3) * 46 + fbm2(x / 120, z / 120, 4) * 6 + noise2(x / 17, z / 17) * .35 + m + cr(x, z)); };
}
function marsHeight() {
  const cr = craterField(23, [{ n: 5, min: 200, max: 500, inner: 900, outer: 4200, depth: .11 }, { n: 60, min: 8, max: 46, inner: 90, outer: 1500, depth: .13 }]);
  return (x, z) => {
    const r = Math.hypot(x, z), q = ridge2(x / 1700 + 8, z / 1700 - 3, 4) * smooth(900, 2600, r), t = q * 7, ter = (Math.floor(t) + smooth(.35, .95, t - Math.floor(t))) / 7;
    const dune = Math.pow(1 - Math.abs(noise2(x / 62 + fbm2(x / 300, z / 300, 2) * 2, z / 210)), 2) * 4.2 * smooth(-.1, .35, noise2(x / 420, z / 420));
    return edge(r) * pad(r) * (fbm2(x / 640, z / 640, 4) * 58 + fbm2(x / 90, z / 90, 4) * 5 + dune + ter * 620 + cr(x, z));
  };
}

// ---- forest: hills with a flat clearing, then a tropical bay to the east ----
export const SEA = -4;
export const coast = (x, z) => x - (230 + 46 * Math.sin(z / 170) + 18 * Math.sin(z / 61 + 2));     // metres out from the back of the beach
const ISLES = [[900, -520, 190, 95], [1480, 640, 260, 150], [760, 820, 130, 60], [2300, -300, 420, 260], [560, 120, 34, 13]];
function forestHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z), s = coast(x, z), hills = fbm2(x / 420 + 4, z / 420, 4) * 40 + 6 * smooth(40, 200, r) + fbm2(x / 74, z / 74, 3) * 4.2 + noise2(x / 9, z / 9) * .22 + smooth(1200, 3400, r) * ridge2(x / 1700 + 11, z / 1700, 4) * 720 * smooth(-150, -900, s);
    let b = s < -40 ? 1.6 + (-40 - s) * .03 : 1.6 - (s + 40) * .085; b = Math.max(b, -40) + noise2(x / 13, z / 13) * .16; for (const [ix, iz, R, H] of ISLES) { const d = Math.hypot(x - ix, z - iz) / R; if (d < 1.5) b = Math.max(b, SEA + H * (1 - d) * (.75 + .5 * noise2(x / (R * .3), z / (R * .3)))); }
    const land = Math.max(pad(r) * hills, -2.6), k = smooth(-86, -40, s), e = edge(r); return land * e * (1 - k) + (-6 + (b + 6) * e) * k;
  };
}
// ---- ice: a frozen sea with pressure ridges, ringed by ice cliffs ----
function iceHeight() { return (x, z) => { const r = Math.hypot(x, z), rg = Math.pow(1 - Math.abs(noise2(x / 95 + 3, z / 95)), 14) * 2.6 * smooth(40, 110, r); return edge(r) * (fbm2(x / 46, z / 46, 3) * .42 * smooth(12, 60, r) + rg * (.6 + .5 * noise2(x / 5, z / 5)) + smooth(380, 1500, r) * (ridge2(x / 620 + 5, z / 620, 4) * 210 + 20) + smooth(1500, 3400, r) * Math.pow(ridge2(x / 1500 + 2, z / 1500, 4), 1.4) * 760); }; }
// ---- volcano: black rock cut by three lava rivers and a lake. The same formulas are repeated in worlds/volcano.js for the shader. ----
export const LAVA = -2.4;
export const bridges = [[0, -34], [0, 96], [1, -72], [1, 70], [2, -22], [2, 118]];                  // [river, position along it]
export const river = [z => 86 + 30 * Math.sin(z / 95) + 8 * Math.sin(z / 31 + 1), z => -98 + 34 * Math.sin(z / 118 + 2) + 7 * Math.sin(z / 27), x => -182 + 26 * Math.sin(x / 88) + 7 * Math.sin(x / 29 + 2)];
export const lavaAt = (x, z) => { // 1 in the middle of a river, 0 on dry rock
  let m = 0; const q = [[Math.abs(x - river[0](z)), 6.5 + 2 * Math.sin(z / 43), z], [Math.abs(x - river[1](z)), 7 + 2.2 * Math.sin(z / 51 + 1), z], [Math.abs(z - river[2](x)), 6.2 + 2 * Math.sin(x / 47), x]];
  q.forEach(([d, w, a], i) => { let k = smooth(w + 2.6, w - 1.6, d); for (const [r, c] of bridges) if (r === i) k *= smooth(2.6, 5.2, Math.abs(a - c)); m = Math.max(m, k); }); return Math.max(m, smooth(37, 32, Math.hypot(x - 46, z + 268)));
};
export const CONE = [-1050, -2050, 860, 175];                                                          // x, z, height, crater radius
function lavaHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z), far = smooth(420, 2400, r), jag = Math.pow(ridge2(x / 1150 + 7, z / 1150, 5), 1.7) * 1150 * far, crag = Math.pow(1 - Math.abs(noise2(x / 17, z / 17)), 5) * 1.5 + noise2(x / 4.6, z / 4.6) * .2, h0 = pad(r) * (fbm2(x / 240, z / 240, 4) * 13 + 1.5 + crag * smooth(30, 80, r)); let h = Math.max(h0, -.9) + jag;
    const d = Math.hypot(x - CONE[0], z - CONE[1]), R = 1500; if (d < R) { const t = 1 - d / R, c = CONE[2] * Math.pow(t, 1.75) * (1 + .1 * noise2(Math.atan2(z - CONE[1], x - CONE[0]) * 5, d / 260)); h = h * smooth(R * .45, R, d) + c - smooth(CONE[3], CONE[3] * .5, d) * 190; }
    const m = lavaAt(x, z); return edge(r) * (h + (LAVA - h) * m);
  };
}

// ---- vespera: twilight fungal basin ringed by stepped mycelial mesas ----
function vesperaHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z);
    const basin = fbm2(x / 320 + 5, z / 320 - 3, 4) * 16 + fbm2(x / 85, z / 85, 3) * 2.6 + noise2(x / 18, z / 18) * .25;
    const q = ridge2(x / 1450 + 9, z / 1450 - 6, 4) * smooth(480, 2400, r);
    const s = q * 6, mesas = (Math.floor(s) + smooth(.32, .88, s - Math.floor(s))) / 6 * 780;
    return edge(r) * pad(r) * (basin + mesas);
  };
}
// ---- solvane: flat ivory salt plains carved by 4 tidal evaporite basins, ringed by flat-topped salt mesas ----
function solvaneHeight() {
  const basins = [[84, -38, 28, -1.45], [-128, -74, 34, -2.35], [32, -185, 36, -2.45], [-78, 212, 38, -2.55]];
  const islands = [[-105, -62], [18, -160], [-64, 186], [-96, 198], [62, -26], [-148, -90], [50, -168], [-58, 224]];
  return (x, z) => {
    const r = Math.hypot(x, z);
    let flat = .85 + fbm2(x / 240 + 3, z / 240 - 7, 3) * 1.1 + noise2(x / 24, z / 24) * .16;
    for (const [bx, bz, br, dep] of basins) {
      const k = smooth(br + 10, br - 8, Math.hypot(x - bx, z - bz));
      flat = flat * (1 - k) + (dep + noise2(x / 12, z / 12) * .15) * k;
    }
    for (const [ix, iz] of islands) {
      const k = smooth(13, 6, Math.hypot(x - ix, z - iz));
      if (k > 0) flat += (1.35 - flat) * k;
    }
    const q = ridge2(x / 1380 - 5, z / 1380 + 8, 4) * smooth(520, 2400, r);
    const s = q * 5, mesas = (Math.floor(s) + smooth(.36, .9, s - Math.floor(s))) / 5 * 740;
    return edge(r) * pad(r) * (flat + mesas);
  };
}
// Veyra. Survey of Falcon Ridge from SnowWorld Extreme Skiing, every 40 m.
// Triples are piste X, height above Glasswater and bypass X. No runtime dependency.
const falcon = [
  0,2480,0,  0,2406,0,  0,2331,0,  0,2257,0,  0,2183,0,  0,2108,0,  0,2035,5,  0,1974,23,  0,1935,46,  0,1912,69,
  0,1889,83,  0,1863,85,  0,1841,85,  0,1827,85,  0,1817,85,  0,1765,85,  0,1679,83,  0,1625,48,  0,1616,-10,  0,1606,-62,
  0,1593,-80,  0,1561,-70,  0,1517,-50,  0,1472,-28,  0,1424,-9,  0,1374,0,  0,1321,0,  0,1267,0,  0,1211,0,  1,1156,0,
  2,1100,0,  4,1045,0,  8,989,0,  12,934,0,  16,884,0,  0,848,0,  -3,824,0,  -19,803,0,  -39,780,0,  -51,755,0,
  -48,727,0,  -35,698,0,  -16,669,0,  7,642,0,  31,618,0,  53,596,0,  70,574,0,  79,548,0,  79,513,0,  72,478,0,
  61,443,0,  47,413,0,  32,390,0,  18,367,0,  7,339,0,  1,310,0,  0,281,0,  0,250,0,  0,218,0,  -8,188,0,
  -4,160,0,  -2,135,0,  -1,113,0,  0,95,0,  0,80,0,  0,70,0,  0,64,0,  0,42,0,  0,6,0,  0,0,0,
  0,0,0,  0,0,0,  0,0,0,  0,-3,0,  0,-14,0,  1,-32,0,  2,-57,0,  5,-82,0,  9,-105,0,  13,-126,0,
  16,-145,0,  16,-165,0,  13,-187,0,  9,-212,0,  5,-240,0,  2,-270,0,  1,-302,0,  0,-333,0,  0,-361,0,  0,-386,0,
  0,-407,0,  0,-421,0,  0,-433,0,  0,-450,0,  0,-532,0,  0,-566,0,  0,-587,0,  0,-694,0,  0,-696,0,  0,-747,0,
  0,-805,0,  0,-840,0,  0,-879,0,  0,-922,0,  0,-970,0,  0,-1022,0,  0,-1077,0,  0,-1132,0,  0,-1188,0,  0,-1244,0,
  -1,-1299,0,  -3,-1355,0,  -6,-1409,0,  -9,-1456,0,  -14,-1494,0,  -17,-1526,0,  -18,-1555,0,  -16,-1580,0,  -12,-1604,0,  -7,-1625,0,
  -4,-1646,0,  -2,-1668,0,  -1,-1691,0,  0,-1710,0,  0,-1723,0,  0,-1731,0,  0,-1743,0,  0,-1761,0,  0,-1776,0,  0,-1796,0,
  1,-1816,0,  2,-1837,0,  5,-1860,0,  10,-1884,0,  16,-1905,0,  18,-1924,0,  16,-1947,0,  11,-1965,0,  5,-1986,0,  2,-2009,0,
  1,-2036,-10,  0,-2066,-30,  0,-2097,-53,  0,-2127,-74,  0,-2156,-87,  0,-2182,-88,  0,-2204,-88,  0,-2222,-88,  0,-2236,-88,  0,-2255,-88,
  0,-2329,-88,  0,-2405,-88,  0,-2466,-88,  0,-2505,-88,  0,-2543,-88,  0,-2580,-88,  0,-2619,-88,  0,-2659,-88,  0,-2703,-88,  0,-2751,-88,
  0,-2802,-88,  0,-2857,-88,  0,-2915,-88,  0,-2973,-86,  0,-3031,-74,  0,-3089,-54,  0,-3147,-32,  0,-3205,-12,  0,-3261,-1,  0,-3309,0,
  0,-3347,0,  0,-3378,0,  0,-3406,0,  0,-3433,0,  0,-3458,0,  0,-3482,0,  0,-3506,0,  0,-3529,0,  0,-3549,0,  0,-3566,0,
  0,-3585,0,  0,-3612,0,  0,-3631,0,  0,-3651,0,  0,-3674,0,  0,-3702,0,  0,-3720,0,  0,-3738,0,  0,-3760,0,  0,-3785,0,
  0,-3808,0,  0,-3821,0,  0,-3826,0,  0,-3826,0,  0,-3826,0,
];
export function ridgeLine(z, field = 0) {
  const u = clamp((2801 + (z < 0 ? z : z / .9)) / 40, 0, falcon.length / 3 - 1.00001);
  const i = Math.floor(u), a = i * 3 + field;
  return falcon[a] + (falcon[a + 3] - falcon[a]) * (u - i);
}
function veyraHeight(x, z) {
  const r = Math.sqrt(x*x + z*z);
  if (r < 30 || r >= 6000) return 0;
  const lake = Math.max(Math.abs(x)/271, Math.abs(z)/148);
  const drifts = .55*noise2(x/32, z/39) + .105*noise2(x/8, z/10);
  if (lake <= 1) return pad(r) * drifts;
  const line = ridgeLine(z), h = ridgeLine(z, 1), fork = ridgeLine(z, 2);
  // Fold the lower valley into the spherical terrain patch. Leave the upper drop full size.
  const grade = h < 0 ? h / (1 - h/1720) : h;
  const dx = Math.abs(x-line), lane = Math.min(dx, Math.abs(fork) > 1 ? Math.abs(x-fork)+13 : dx);
  const open = smooth(1, 1.86, lake);
  const roll = smooth(-1510,-1210,z)*(1-smooth(-710,-470,z));
  const shoulder = smooth(29-16*roll, 190-115*roll, lane);
  const flank = Math.max(0, dx-88+noise2(z/280,x/320)*41);
  const ribs = ridge2(x/1040+4,z/1190,4), cuts = Math.abs(noise2(x/197,z/210));
  // Folded snow ridges. Limit local relief instead of multiplying noise by elevation.
  const wall = Math.min(flank*.78, 310+1010*ribs) + Math.min(1,flank/480)*(ribs*185-68*cuts);
  const crown = Math.max(0, 986-Math.abs(x+1115+z*.17)*1.11-Math.abs(z+726)*1.04);
  const saw = Math.max(0, 286-Math.abs(x-142)*1.06-Math.abs(z-1014)*.88-91*cuts);
  const horn = Math.max(0,795-Math.abs(x-980-z*.29)*1.69-Math.abs(z+1025)*1.11);
  const crags = wall + 87*roll + 42*ribs + crown + saw + horn;
  const end = Math.max(0,-2801-z);
  const summit = Math.min(285, end*1.55)-Math.min(1760,Math.max(0,end-185)*1.37);
  const apron = smooth(0,1,Math.max((Math.abs(x)-218)/354,(Math.abs(z)-164)/435));
  const run = grade + summit + 6*noise2(x/52,z/72)*smooth(14,50,lane);
  return edge(r) * (drifts + open*(run + shoulder*crags*apron));
}

export const planets = {
  moon: {
    id: 'moon', name: 'Selka', kind: 'Cratered moon', res: ['lumenite'], gravity: 1.62, atmo: null, radius: 120000,
    colors: { a: 0x4d4d52, b: 0x8d8c8a, c: 0xc9c7c2, crater: 1, freq: 2.1, cap: 0 }, sun: { az: .62, el: .42, power: 3.4, color: 0xfff4e4 }, ambient: .16, giant: true,
    ground: { height: moonHeight, rocks: { n: 1300, big: 26, color: 0x8b8a88 }, tint: 0x9b9a98, dust: 0xb9b7b2 },
    tip: 'Low gravity. You can jump a long way.',
    sites: [{ x: 96, z: -58, n: 7, spread: 15 }, { x: -118, z: -122, n: 7, spread: 18 }, { x: 34, z: -236, n: 9, spread: 24 }],
  },
  mars: {
    id: 'mars', name: 'Karrun', kind: 'Red desert', res: ['ferrox'], gravity: 6.4, radius: 120000,
    atmo: { zenith: 0x8a6a58, horizon: 0xd9a27a, rim: 0xff9a66, fog: .00034, top: 24000 },
    colors: { a: 0x5a2413, b: 0xa3482a, c: 0xcf8455, crater: .45, freq: 2.7, cap: .93 }, sun: { az: -.7, el: .5, power: 3.1, color: 0xffe6cc }, ambient: .75, giant: false,
    ground: { height: marsHeight, rocks: { n: 5200, big: 70, color: 0x8a4027 }, tint: 0xb0603c, dust: 0xc98a62 },
    tip: 'Ferrox lies in the open between the dunes.',
    sites: [{ x: -104, z: -66, n: 7, spread: 16 }, { x: 128, z: -148, n: 7, spread: 18 }, { x: -20, z: -268, n: 8, spread: 22 }],
  },
  forest: {
    id: 'forest', name: 'Arbora', kind: 'Redwoods and a tropical bay', res: ['verdanite', 'corallite'], biome: 'forest', gravity: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x3d7fc4, horizon: 0xbfd9e6, rim: 0x7fb8ff, fog: .00115, fall: 520, top: 26000, veil: 1 }, clouds: { color: 0xffffff, cover: .5, dark: 0x8ea4b4 },
    colors: { a: 0x12300f, b: 0x2c5220, c: 0x7d7446, crater: 0, freq: 1.7, cap: .9, sea: .03, seaC: 0x0d3f68, site: .42 }, sun: { az: .95, el: .72, power: 3.5, color: 0xfff1d6 }, ambient: 1.15, giant: false,
    ground: { height: forestHeight, rocks: { n: 900, big: 24, color: 0x55604a, ok: (x, z) => coast(x, z) < -46 }, tint: 0x4a4a2a, dust: 0x8a7a5a },
    sites: [{ x: -96, z: -74, n: 6, spread: 15, res: 'verdanite', range: 190 }, { x: 72, z: -150, n: 6, spread: 15, res: 'verdanite', range: 190 }, { x: -46, z: 158, n: 7, spread: 17, res: 'verdanite', range: 190 }, { x: 226, z: -34, n: 8, spread: 17, res: 'corallite' }, { x: 246, z: 92, n: 8, spread: 18, res: 'corallite' }],
    tip: 'Verdanite hides under the redwoods and only shows on a close scan. Corallite is easy to find on the beach.',
  },
  ice: {
    id: 'ice', name: 'Nerith', kind: 'A sea under the ice', res: ['glacite'], biome: 'ice', gravity: 9.8, radius: 120000, body: 'diver',
    atmo: { zenith: 0x5b86ad, horizon: 0xd3e2ea, rim: 0xa8dcff, fog: .00042, fall: 800, top: 22000, veil: .8 }, clouds: { color: 0xffffff, cover: .28, dark: 0xa9bccb },
    colors: { a: 0x8fb2c4, b: 0xd2e1e8, c: 0xf6fafb, crater: .08, freq: 1.9, cap: 0, vein: 0x3a5b70, veinK: .85, veinE: 0 }, sun: { az: -.5, el: .3, power: 2.29, color: 0xfff0dc }, ambient: 1.05, giant: true,
    ground: { height: iceHeight, rocks: { n: 700, big: 34, color: 0xbfd6e2 }, tint: 0xdce8ee, dust: 0xffffff },
    sites: [{ x: 58, z: -52, n: 7, spread: 15, res: 'glacite', sub: true }, { x: -82, z: -96, n: 7, spread: 17, res: 'glacite', sub: true }, { x: 26, z: -190, n: 9, spread: 22, res: 'glacite', sub: true }],
    tip: 'The glacite is on the sea floor. Scan to find it, then blast a hole in the ice above and dive in.',
  },
  volcano: {
    id: 'volcano', name: 'Ashkar', kind: 'Lava rivers, heavy gravity', res: ['pyrosite'], biome: 'volcano', gravity: 13.7, radius: 120000, body: 'hauler',
    atmo: { zenith: 0x1d1416, horizon: 0x7a3a22, rim: 0xff5a24, fog: .00062, fall: 700, top: 24000, veil: .97 }, clouds: { color: 0x5a4640, cover: .58, dark: 0x20181a },
    colors: { a: 0x0d0c0d, b: 0x1d1a1a, c: 0x35302e, crater: .25, freq: 2.4, cap: 0, vein: 0xff4a12, veinK: 1, veinE: 2.6 }, sun: { az: .5, el: .34, power: 2.1, color: 0xffc79c }, ambient: .62, giant: false,
    ground: { height: lavaHeight, rocks: { n: 2600, big: 80, color: 0x2a2627, ok: (x, z) => lavaAt(x, z) < .02 }, tint: 0x1f1b1b, dust: 0x4a4040 },
    sites: [{ x: 142, z: -46, n: 7, spread: 15, res: 'pyrosite' }, { x: -152, z: -88, n: 7, spread: 16, res: 'pyrosite' }, { x: -34, z: -222, n: 8, spread: 15, res: 'pyrosite' }],
    tip: 'Pyrosite grows past the lava rivers. Cross on the black rock bridges.',
  },
  wind: { id: 'wind', name: 'Wind world', kind: 'Dunes, dust storms and caves' },
  jungle: {
    id: 'jungle', name: 'Tamaru', kind: 'Thick jungle and hidden clearings', res: ['florium'], biome: 'jungle', gravity: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x3f8aa8, horizon: 0xc4d8c0, rim: 0x9fe6c0, fog: .0016, fall: 420, top: 26000, veil: 1.05 }, clouds: { color: 0xffffff, cover: .62, dark: 0x94a89c },
    colors: { a: 0x0b2a0c, b: 0x1f4a14, c: 0x55702c, crater: 0, freq: 2.1, cap: 0, sea: -.3, seaC: 0x0f4a4a }, sun: { az: .7, el: .95, power: 3.6, color: 0xfff0cc }, ambient: 1.1, giant: false,
    ground: { height: jungleHeight, rocks: { n: 500, big: 0, color: 0x55604a, ok: (x, z) => trailAt(x, z) > 1.2 && Math.hypot(x - 30, z + 192) > 11 }, tint: 0x2c3a18, dust: 0x7a6a48 },
    sites: [{ x: 84, z: -40, n: 6, spread: 10 }, { x: -96, z: -62, n: 7, spread: 11 }, { x: 32, z: -167, n: 9, spread: 11 }, { x: -52, z: 130, n: 7, spread: 11 }],
    tip: 'Florium grows in the clearings. Hold the mine button at a wall of vines and your robot cuts through with a machete.',
  },
  dino: { id: 'dino', name: 'Dinosaur world', kind: 'Mountains and a shallow river' },
  // Not a planet: a rock with its own ground (rock: true, see models/asteroid.js), and the mothership parked close by (orbit, tilt).
  asteroid: {
    id: 'asteroid', name: 'Ithra', kind: 'Asteroid, 400 m across', res: ['prismate'], biome: 'asteroid', rock: true, orbit: [0, 1300, 1900], tilt: -.55, gravity: .7, radius: 200, body: null, atmo: null,
    colors: { a: 0x3a332c, b: 0x8a7d70, c: 0xb4a898, crater: 1, freq: 2 }, sun: { az: .85, el: .62, power: 3.7, color: 0xfff2e2 }, ambient: .13, giant: true,
    ground: { height: () => () => 0, rocks: { n: 0, big: 0, color: 0x8a7d70 }, tint: 0x4a4642, dust: 0xb8aea2 },
    sites: [{ x: 58, z: -34, n: 7, spread: 11 }, { x: -190, z: 20, dir: [-1, -.12, .12], n: 7, spread: 20, sub: true }, { x: -30, z: 60, dir: [-.36, -1, .3], n: 7, spread: 17, sub: true }, { x: 100, z: 60, dir: [.9, -.05, .5], pit: true, n: 9, spread: 12, sub: true }],
    away: ', use your jets', tip: 'Step off the edge, or jump, and your jets take over. The best prismate is round the back and down the glowing pit.',
  },
  vespera: {
    id: 'vespera', name: 'Vespera', kind: 'Bioluminescent fungal basin', res: ['mycelite'], biome: 'vespera', gravity: 5.4, radius: 120000, body: null,
    atmo: { zenith: 0x1b1640, horizon: 0x5e6e94, rim: 0x66e8d8, fog: .00085, fall: 620, top: 24000, veil: .96 },
    clouds: { color: 0xb8c8e8, cover: .34, dark: 0x3b3560 },
    colors: { a: 0x161128, b: 0x2a1f45, c: 0x4b3b6e, crater: .06, freq: 2.1, cap: 0, vein: 0x2ff2d0, veinK: .95, veinE: 1.5 },
    sun: { az: .75, el: .44, power: 2.35, color: 0xe8dcff }, ambient: .95, giant: true,
    ground: {
      height: vesperaHeight,
      rocks: {
        n: 800, big: 20, color: 0x3a2f58,
        ok: (x, z) => ![[88, -42, 14], [-98, -68, 14], [-122, -78, 14], [38, -162, 14], [42, -182, 14], [-62, 182, 14], [-86, 182, 14], [-86, 208, 14], [-140, -195, 14], [76, -39, 7], [-87, -64, 7], [-104, -56, 7], [35, -150, 7], [-52, 174, 7], [-100, 186, 7], [-128, -190, 7]].some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr),
      },
      tint: 0x2a2042, dust: 0x6c5e96,
    },
    sites: [
      { x: 88, z: -42, n: 6, spread: 6.5, res: 'mycelite' },
      { x: -122, z: -78, n: 6, spread: 6.5, res: 'mycelite' },
      { x: 42, z: -182, n: 7, spread: 6.8, res: 'mycelite', range: 200 },
      { x: -86, z: 208, n: 7, spread: 7.0, res: 'mycelite' },
    ],
    tip: 'Mycelite grows atop the giant fungal canopies. Ride the cyan Bellow-Vent updrafts to reach them, and avoid the red spore blasts.',
  },
  solvane: {
    id: 'solvane', name: 'Solvane', kind: 'Tidal salt flats and caustic brine', res: ['halion'], biome: 'solvane', gravity: 8.2, radius: 120000, body: null,
    atmo: { zenith: 0x2e8da6, horizon: 0xf2ebd4, rim: 0x8ef5dc, fog: .00062, fall: 720, top: 24000, veil: .95 },
    clouds: { color: 0xfff8e6, cover: .24, dark: 0xb8ccb8 },
    colors: { a: 0x1e6f74, b: 0xb4d6cc, c: 0xf6f2e2, crater: .04, freq: 2.3, cap: 0, vein: 0x36f2d8, veinK: .78, veinE: .42 },
    sun: { az: -.82, el: .56, power: 3.15, color: 0xfff0c8 }, ambient: 1.05, giant: false,
    ground: {
      height: solvaneHeight,
      rocks: {
        n: 750, big: 18, color: 0xc2d8d4,
        ok: (x, z) => ![[84, -38, 30], [-128, -74, 36], [32, -185, 38], [-78, 212, 40]].some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr),
      },
      tint: 0xcce0dc, dust: 0xf4faf8,
    },
    sites: [
      { x: 84, z: -38, n: 6, spread: 7.5, res: 'halion' },
      { x: -128, z: -74, n: 6, spread: 5.2, res: 'halion' },
      { x: 32, z: -185, n: 7, spread: 5.2, res: 'halion', range: 195 },
      { x: -78, z: 212, n: 7, spread: 5.2, res: 'halion' },
    ],
    tip: 'Caustic brine floods the low salt basins on a rising tide. Wait for low tide, blast open the salt domes, and mine Halion before the water returns.',
  },
  veyra: {
    id: 'veyra', name: 'Veyra', kind: 'Glacial peaks and avalanches', res: ['cryonex'], biome: 'veyra', gravity: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x346cb4, horizon: 0xd3e5f7, rim: 0x9bcaff, fog: .00031, fall: 1450, top: 24000, veil: .93 },
    clouds: { color: 0xffffff, cover: .12, dark: 0x9ab1d0 },
    colors: { a: 0x90adc7, b: 0xe2effa, c: 0xffffff, crater: 0, freq: 6.2, cap: 0, vein: 0x6584a8, veinK: .35, veinE: 0 },
    sun: { az: -.92, el: .52, power: 2.32, color: 0xfff5e8 }, ambient: .96, giant: false,
    ground: { height: () => veyraHeight, rocks: { n: 0, big: 0, color: 0x8a9dae }, tint: 0xc5d7e9, dust: 0xffffff },
    sites: [{ x: 12, z: -102, n: 6, spread: 15 }, { x: -148, z: -52, n: 7, spread: 18 }, { x: 166, z: 38, n: 7, spread: 18 }, { x: -213, z: 105, n: 8, spread: 21 }],
    tip: 'Mine Cryonex on Glasswater. Wait for the powder to pass before crossing the orange poles.',
  },
  // The first planet with more than one deposit. `deposits` lists them for the planet scanner; you pick one per trip, and lz is where the beacon stands.
  wonswrold: {
    id: 'wonswrold', name: 'Wonswrold', kind: 'Abandoned alpine resort', res: ['aurelite', 'fluvite', 'emberite'], biome: 'wonswrold', gravity: 9.8, radius: 120000, body: null, hole: 24000, patch: 60000,
    deposits: [
      { id: 'arch', res: 'aurelite', name: 'The arch', note: 'On the surface, around two fallen houses', lz: [PADS[0].x, PADS[0].z - Z0], gate: [0, 150, 300], tip: 'The arch is just downhill. Look for Aurelite around the two fallen houses.' },
      { id: 'lake', res: 'fluvite', name: 'Glasswater lake', note: 'Under the ice. Needs a charge and a swim', lz: [PADS[3].x, PADS[3].z - Z0], gate: [0, 230, 420], tip: 'Set a charge anywhere on the lake, step back, and dive for Fluvite.' },
      { id: 'river', res: 'fluvite', name: 'Frozen river', note: 'Under the ice. Needs a charge and a swim', lz: [PADS[1].x, PADS[1].z - Z0], gate: [0, 210, 480], tip: 'The river starts just downhill. Set a charge on the ice, step back, and dive for Fluvite.' },
      { id: 'finish', res: 'emberite', name: 'Finish line', note: 'Between the houses, on foot', lz: [PADS[2].x, PADS[2].z - Z0], tip: 'Emberite lies between the houses on both sides of the finish. You will have to walk around them.' },
    ],
    relief: { x: 1500, z0: -420, z1: 8160, height: field, off: Z0 },
    atmo: { zenith: 0x1a5fc0, horizon: 0xd3e5f7, rim: 0xffc79a, fog: .0008, fall: 1450, top: 30000, veil: .95 },
    clouds: { color: 0xfff4ea, cover: .22, dark: 0x9ab1d0 },
    colors: { a: 0x7f9fc0, b: 0xdceaf8, c: 0xffffff, crater: 0, freq: 5.1, cap: 0, vein: 0x4a6d96, veinK: .4, veinE: 0 },
    sun: { az: -2.697, el: .34, power: 1.6, color: 0xffecd4 }, ambient: .98, giant: false,
    ground: { height: () => (x, z) => field(x, z + Z0), rocks: { n: 0, big: 0, color: 0x8a9dae }, tint: 0xd6e4f2, dust: 0xffffff },
    sites: [
      { x: 27, z: 731 - Z0, n: 8, spread: 17, dep: 'arch', res: 'aurelite' }, { x: 60, z: 728 - Z0, n: 8, spread: 17, dep: 'arch', res: 'aurelite' },
      ...[5135, 5180, 5225, 5270].map(z => ({ x: hill.river(z).x, z: z - Z0, n: 5, spread: 11, dep: 'river', res: 'fluvite', sub: true })),
      ...[[34, 2794], [-4, 2822], [-6, 2778], [-40, 2804]].map(([x, z]) => ({ x, z: z - Z0, n: 5, spread: 13, dep: 'lake', res: 'fluvite', sub: true })),
      { x: 62, z: 7815 - Z0, n: 5, spread: 18, dep: 'finish', res: 'emberite' }, { x: -62, z: 7822 - Z0, n: 5, spread: 18, dep: 'finish', res: 'emberite' }, { x: 50, z: 7690 - Z0, n: 5, spread: 16, dep: 'finish', res: 'emberite' }, { x: -52, z: 7700 - Z0, n: 5, spread: 16, dep: 'finish', res: 'emberite' },
    ],
  },
};
