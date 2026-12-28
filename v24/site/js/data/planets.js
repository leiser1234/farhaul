// Planet list. A planet with a `ground` block is playable; the rest show on the nav console as not built yet.
// To add one: give it a ground block (or its own module later) and a mission in missions.js.
import { LEVEL, BOXES, LODES } from './gas.js';
import { trailAt, jungleHeight } from './trails.js';
import { field, PADS, Z0, hill } from './ridge.js';
import { CAVES, fromCave, windHeight } from './caves.js';
import { bank, riverX, dinoHeight } from './valley.js';
import { ROOMS, hollowHeight } from './hollow.js';
import { STONES, GIANTS, PIT } from './stacks.js';
import { level } from '../worlds/ledges.js';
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

// ---- second landing places, for minerals you come back for ----
const away = (x, z, l, r) => Math.hypot(x - l[0], z - l[1]) > r;
const pitHeight = h => { let c; return (x, z) => { const d = Math.hypot(x - PIT.x, z - PIT.z), y = h(x, z); if (d > PIT.r * 1.7) return y; c ??= h(...PIT.lz); const t = d / PIT.r, bowl = c + (t < 1 ? -PIT.depth * (1 - smooth(.42, 1, t)) + 5 * smooth(.8, 1, t) : 5 * smooth(1.6, 1, t)) + noise2(x / 14, z / 14) * .7 * smooth(1.3, .9, t); return y + (bowl - y) * smooth(1.7, 1.15, t); }; };
export const planets = {
  moon: {
    id: 'moon', name: 'Selka', kind: 'Cratered moon', res: ['lumenite', 'noctalune'], biome: 'moon', gravity: 1.62, atmo: null, radius: 120000,
    colors: { a: 0x4d4d52, b: 0x8d8c8a, c: 0xc9c7c2, crater: 1, freq: 2.1, cap: 0 }, sun: { az: .62, el: .42, power: 3.4, color: 0xfff4e4 }, ambient: .16, giant: true,
    deposits: [{ id: 'plain', res: 'lumenite', name: 'The plain', note: 'In the open', lz: [0, 0], tip: 'Low gravity. You can jump a long way.' }, { id: 'pit', res: 'noctalune', name: 'The dark crater', note: 'The sun has never been down there', lz: PIT.lz, gate: [660, 420, -610], tip: 'The dark crater is right beside the ship. Go down into the dark. Noctalune only glows while you are not looking at it.' }],
    ground: { height: () => level(pitHeight(moonHeight()), [[...PIT.lz, 24, 60]]), rocks: { n: 1300, big: 26, color: 0x8b8a88, ok: (x, z) => away(x, z, PIT.lz, 20) }, tint: 0x9b9a98, dust: 0xb9b7b2 },
    tip: 'Low gravity. You can jump a long way.',
    sites: [{ x: 96, z: -58, n: 7, spread: 15 }, { x: -118, z: -122, n: 7, spread: 18 }, { x: 34, z: -236, n: 9, spread: 24 }, { x: PIT.x - 9, z: PIT.z + 6, n: 7, spread: 15, res: 'noctalune', range: 60 }, { x: PIT.x + 13, z: PIT.z - 11, n: 7, spread: 13, res: 'noctalune', range: 60 }],
  },
  mars: {
    id: 'mars', name: 'Karrun', kind: 'Red desert', res: ['ferrox', 'tessalt'], biome: 'mars', gravity: 2.6, seed: 6.4, radius: 120000,
    atmo: { zenith: 0x8a6a58, horizon: 0xd9a27a, rim: 0xff9a66, fog: .00034, top: 24000 },
    colors: { a: 0x5a2413, b: 0xa3482a, c: 0xcf8455, crater: .45, freq: 2.7, cap: .93 }, sun: { az: -.7, el: .5, power: 3.1, color: 0xffe6cc }, ambient: .75, giant: false,
    deposits: [{ id: 'dunes', res: 'ferrox', name: 'The dunes', note: 'In the open', lz: [0, 0], tip: 'Ferrox lies in the open between the dunes.' }, { id: 'stones', res: 'tessalt', name: 'The tall stones', note: 'On top of the rocks. Use the low ones as steps', lz: STONES.lz, tip: 'Tessalt grows on top of the tall stones. Fly up by the low ones.' }],
    ground: { height: () => level(marsHeight(), [[...STONES.lz, 24, 60]]), rocks: { n: 5200, big: 70, color: 0x8a4027, ok: (x, z) => away(x, z, STONES.lz, 18) && !STONES.list.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 3) }, tint: 0xb0603c, dust: 0xc98a62 },
    tip: 'Ferrox lies in the open between the dunes.',
    sites: [{ x: -104, z: -66, n: 7, spread: 16 }, { x: 128, z: -148, n: 7, spread: 18 }, { x: -20, z: -268, n: 8, spread: 22 }, ...STONES.list.filter(q => q.ore != null).map(q => ({ x: q.x, z: q.z, n: 5, spread: 4, res: 'tessalt' }))],
  },
  forest: {
    id: 'forest', name: 'Arbora', kind: 'Redwoods and a tropical bay', res: ['verdanite', 'corallite', 'vireline'], biome: 'forest', gravity: 7, seed: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x3d7fc4, horizon: 0xbfd9e6, rim: 0x7fb8ff, fog: .00115, fall: 520, top: 26000, veil: 1 }, clouds: { color: 0xffffff, cover: .5, dark: 0x8ea4b4 },
    colors: { a: 0x12300f, b: 0x2c5220, c: 0x7d7446, crater: 0, freq: 1.7, cap: .9, sea: .03, seaC: 0x0d3f68, site: .42 }, sun: { az: .95, el: .72, power: 3.5, color: 0xfff1d6 }, ambient: 1.15, giant: false,
    deposits: [{ id: 'clearing', res: 'verdanite', name: 'The clearing', note: 'In the forest, with Corallite on the beach', lz: [0, 0], tip: 'Verdanite hides under the redwoods and only shows on a close scan. Corallite is easy to find on the beach.' }, { id: 'giants', res: 'vireline', name: 'The old giants', note: 'High up in four enormous trees', lz: GIANTS.lz, tip: 'Look up. Vireline grows on the highest shelves of the four giants. Fly from shelf to shelf.' }],
    ground: { height: () => level(forestHeight(), [[...GIANTS.lz, 20, 56]]), rocks: { n: 900, big: 24, color: 0x55604a, ok: (x, z) => coast(x, z) < -46 && away(x, z, GIANTS.lz, 18) && !GIANTS.list.some(q => Math.hypot(q.x - x, q.z - z) < 9) }, tint: 0x4a4a2a, dust: 0x8a7a5a },
    sites: [{ x: -96, z: -74, n: 6, spread: 15, res: 'verdanite', range: 190 }, { x: 72, z: -150, n: 6, spread: 15, res: 'verdanite', range: 190 }, { x: -46, z: 158, n: 7, spread: 17, res: 'verdanite', range: 190 }, { x: 226, z: -34, n: 8, spread: 17, res: 'corallite' }, { x: 246, z: 92, n: 8, spread: 18, res: 'corallite' }, ...GIANTS.list.map(q => ({ x: q.x, z: q.z, n: 4, spread: 3, res: 'vireline' }))],
    tip: 'Verdanite hides under the redwoods and only shows on a close scan. Corallite is easy to find on the beach.',
  },
  ice: {
    id: 'ice', name: 'Nerith', kind: 'A sea under the ice', res: ['glacite'], biome: 'ice', gravity: 2.5, seed: 9.8, radius: 120000, body: 'diver',
    atmo: { zenith: 0x5b86ad, horizon: 0xd3e2ea, rim: 0xa8dcff, fog: .00042, fall: 800, top: 22000, veil: .8 }, clouds: { color: 0xffffff, cover: .28, dark: 0xa9bccb },
    colors: { a: 0x8fb2c4, b: 0xd2e1e8, c: 0xf6fafb, crater: .08, freq: 1.9, cap: 0, vein: 0x3a5b70, veinK: .85, veinE: 0 }, sun: { az: -.5, el: .3, power: 2.29, color: 0xfff0dc }, ambient: 1.05, giant: true,
    ground: { height: iceHeight, rocks: { n: 700, big: 34, color: 0xbfd6e2 }, tint: 0xdce8ee, dust: 0xffffff },
    sites: [{ x: 58, z: -52, n: 7, spread: 15, res: 'glacite', sub: true }, { x: -82, z: -96, n: 7, spread: 17, res: 'glacite', sub: true }, { x: 26, z: -190, n: 9, spread: 22, res: 'glacite', sub: true }],
    tip: 'The glacite is on the sea floor. Scan, blast a hole in the ice above it, and dive in with the Diver.',
  },
  volcano: {
    id: 'volcano', name: 'Ashkar', kind: 'Lava rivers, heavy gravity', res: ['pyrosite'], biome: 'volcano', gravity: 13.7, seed: 13.7, radius: 120000, body: 'warden',
    atmo: { zenith: 0x1d1416, horizon: 0x7a3a22, rim: 0xff5a24, fog: .00062, fall: 700, top: 24000, veil: .97 }, clouds: { color: 0x5a4640, cover: .58, dark: 0x20181a },
    colors: { a: 0x0d0c0d, b: 0x1d1a1a, c: 0x35302e, crater: .25, freq: 2.4, cap: 0, vein: 0xff4a12, veinK: 1, veinE: 2.6 }, sun: { az: .5, el: .34, power: 2.1, color: 0xffc79c }, ambient: .62, giant: false,
    ground: { height: lavaHeight, rocks: { n: 2600, big: 80, color: 0x2a2627, ok: (x, z) => lavaAt(x, z) < .02 }, tint: 0x1f1b1b, dust: 0x4a4040 },
    sites: [{ x: 142, z: -46, n: 3, spread: 15, res: 'pyrosite' }, { x: -152, z: -88, n: 3, spread: 16, res: 'pyrosite' }, { x: -34, z: -222, n: 3, spread: 15, res: 'pyrosite' }],
    tip: 'Pyrosite is rare and lies past the lava rivers. The Warden can wade through lava while its battery lasts.',
  },
  // Shape and caves: data/caves.js. Scenery, storms and animals: worlds/wind.js. One site for each cave, in the same order.
  wind: {
    id: 'wind', name: 'Samun', kind: 'Dunes, sandstorms and caves', res: ['solite'], biome: 'wind', gravity: 3.2, radius: 120000, body: null,
    atmo: { zenith: 0x7c8fa6, horizon: 0xe6b880, rim: 0xffd09a, fog: .0009, fall: 520, top: 25000, veil: 1.02 }, clouds: { color: 0xe8c090, cover: .34, dark: 0xb07a4a },
    colors: { a: 0x7a4322, b: 0xc07a3e, c: 0xe8b878, crater: .02, freq: 2.6, cap: 0 },
    sun: { az: -.7, el: .5, power: 3.3, color: 0xffe6c2 }, ambient: 1.05, giant: false,
    ground: { height: windHeight, rocks: { n: 500, big: 16, color: 0x9a5a34, ok: (x, z) => !CAVES.some(c => Math.hypot(x - c.x, z - c.z) < 40) }, tint: 0xd09258, dust: 0xe8bc84 },
    sites: CAVES.map(c => { const [x, z] = fromCave(c, 0, -11); return { x, z, n: 6, spread: 4, res: 'solite', range: Math.hypot(x, z) > 180 ? 240 : 0 }; }),
    tip: 'Solite hides in the cave walls. One charge opens the wall, a second one knocks the crystals down. Watch the storm clock.',
  },
  jungle: {
    id: 'jungle', name: 'Tamaru', kind: 'Thick jungle and hidden clearings', res: ['florium'], biome: 'jungle', gravity: 5, seed: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x3f8aa8, horizon: 0xc4d8c0, rim: 0x9fe6c0, fog: .0016, fall: 420, top: 26000, veil: 1.05 }, clouds: { color: 0xffffff, cover: .62, dark: 0x94a89c },
    colors: { a: 0x0b2a0c, b: 0x1f4a14, c: 0x55702c, crater: 0, freq: 2.1, cap: 0, sea: -.3, seaC: 0x0f4a4a }, sun: { az: .7, el: .95, power: 3.6, color: 0xfff0cc }, ambient: 1.1, giant: false,
    ground: { height: jungleHeight, rocks: { n: 500, big: 0, color: 0x55604a, ok: (x, z) => trailAt(x, z) > 1.2 && Math.hypot(x - 30, z + 192) > 11 }, tint: 0x2c3a18, dust: 0x7a6a48 },
    sites: [{ x: 84, z: -40, n: 6, spread: 10 }, { x: -96, z: -62, n: 7, spread: 11 }, { x: 32, z: -167, n: 9, spread: 11 }, { x: -52, z: 130, n: 7, spread: 11 }],
    tip: 'Florium grows in the clearings. Hold the mine button at a wall of vines and your robot cuts through with a machete.',
  },
  // Basin and caves: data/hollow.js. Rock, lights and walking on many levels: worlds/hollow.js. One site for each room, in the same order.
  cave: {
    id: 'cave', name: 'Morvane', kind: 'Dead moon with a deep basin and dark caves', res: ['umbrite'], biome: 'cave', gravity: 1.1, atmo: null, radius: 120000, body: 'skylark', gate: [0, 560, 90],
    colors: { a: 0x26272c, b: 0x4c4d54, c: 0x7e7f86, crater: 1, freq: 2.6, cap: 0 }, sun: { az: .9, el: .72, power: 3.3, color: 0xfff2e2 }, ambient: .34, giant: true,
    ground: { height: hollowHeight(moonHeight), rocks: { n: 900, big: 14, color: 0x55565e, ok: (x, z) => { const r = Math.hypot(x, z); return r < 82 && r > 15 || r > 225; } }, tint: 0x5c5d66, dust: 0x8f9098 },
    sites: ROOMS.map(q => ({ x: q.x, z: q.z, n: q.n, spread: 4, res: 'umbrite', range: 75 })),
    tip: 'The caves start at the foot of the basin walls. Umbrite is black until your flashlight finds it.',
  },
  // Shape and river: data/valley.js. Plants and animals: worlds/dino.js.
  dino: {
    id: 'dino', name: 'Pangora', kind: 'River valley with giant animals', res: ['primordium'], biome: 'dino', gravity: 11, radius: 120000, body: 'diver',
    atmo: { zenith: 0x3a80b4, horizon: 0xd2dcc0, rim: 0xd8f0c0, fog: .00045, fall: 640, top: 26000, veil: 1.04 }, clouds: { color: 0xfff6e4, cover: .34, dark: 0xa8a490 },
    colors: { a: 0x2c3a1c, b: 0x5d6c34, c: 0x9a8a5c, crater: 0, freq: 2.1, cap: 0, sea: -.14, seaC: 0x1d5a72 },
    sun: { az: 1.1, el: .52, power: 3.1, color: 0xfff0cc }, ambient: 1.1, giant: true,
    ground: { height: dinoHeight, rocks: { n: 700, big: 20, color: 0x7d7564, ok: (x, z) => bank(x, z) > 14 }, tint: 0x66743a, dust: 0xb8a884 },
    sites: [[-58, 4], [-196, 4], [138, 3], [268, 3]].map(([z, n]) => ({ x: riverX(z), z, n, spread: 7, res: 'primordium', range: Math.abs(z) > 180 ? 230 : 0 })),
    tip: 'Primordium lies on the bed of the river. Wade in, and let the animals pass.',
  },
  // Not a planet: a rock with its own ground (rock: true, see models/asteroid.js), and the mothership parked close by (orbit, tilt).
  asteroid: {
    id: 'asteroid', name: 'Ithra', kind: 'Asteroid, 400 m across', res: ['prismate'], biome: 'asteroid', rock: true, orbit: [0, 1300, 1900], tilt: -.55, gravity: .7, radius: 200, body: null, atmo: null,
    colors: { a: 0x3a332c, b: 0x8a7d70, c: 0xb4a898, crater: 1, freq: 2 }, sun: { az: .85, el: .62, power: 3.7, color: 0xfff2e2 }, ambient: .13, giant: true,
    ground: { height: () => () => 0, rocks: { n: 0, big: 0, color: 0x8a7d70 }, tint: 0x4a4642, dust: 0xb8aea2 },
    sites: [{ x: 58, z: -34, n: 7, spread: 11 }, { x: -190, z: 20, dir: [-1, -.12, .12], n: 7, spread: 20, sub: true }, { x: -30, z: 60, dir: [-.36, -1, .3], n: 7, spread: 17, sub: true }, { x: 100, z: 60, dir: [.9, -.05, .5], pit: true, n: 9, spread: 12, sub: true }],
    away: ', use your jets', tip: 'Step off the edge, or jump, and your jets take over. The best prismate is round the back and down the glowing pit.',
  },
  gas: {
    id: 'gas', name: 'Nimbara', kind: 'Gas planet with no ground, storms and dragons', res: ['fulgurite'], biome: 'gas', gravity: 9, radius: 120000, body: 'skylark', gate: [0, 130, 640], sky: { y: LEVEL, boxes: BOXES },
    atmo: { zenith: 0x123a66, horizon: 0xd08c62, rim: 0xffc48a, fog: .00021, fall: 9000, top: 30000, veil: .94 },
    colors: { a: 0x8a4a30, b: 0xd8a070, c: 0xf2dcb8, crater: 0, freq: 2, cap: 0, vein: 0xb0482a, band: 1, ring: 0xf2ddc0 }, sun: { az: 1.95, el: .3, power: 3.3, color: 0xffd0a0 }, ambient: .8,
    look: { lit: 0xeec59a, shade: 0x856872, dark: 0x2e2842, sea: [0x7d5868, 0xd9a988], mist: [0x8e6e74, 0x2c2640] },
    ground: { height: () => () => 0, rocks: { n: 0, big: 0, color: 0xffffff }, tint: 0xb07858, dust: 0xf0dcc8 },
    sites: LODES.map(q => ({ x: q.x, z: q.z, n: q.n, spread: q.r * .5, res: 'fulgurite', sub: true })),
    away: '', tip: 'The crystals hang inside the clouds. Follow the glints through the mist, and watch the lightning clock.',
  },
  vespera: {
    id: 'vespera', name: 'Vespera', kind: 'Bioluminescent fungal basin', res: ['mycelite'], biome: 'vespera', gravity: 3.5, seed: 5.4, radius: 120000, body: 'skylark',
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
      { x: 88, z: -42, n: 4, spread: 6.5, res: 'mycelite' },
      { x: -122, z: -78, n: 4, spread: 6.5, res: 'mycelite' },
      { x: 42, z: -182, n: 4, spread: 6.8, res: 'mycelite', range: 200 },
      { x: -86, z: 208, n: 4, spread: 7.0, res: 'mycelite' },
    ],
    tip: 'Mycelite grows on top of the giant caps. Hold jump to fly up with the Skylark. Keep away from the red vents.',
  },
  solvane: {
    id: 'solvane', name: 'Solvane', kind: 'Tidal salt flats and caustic brine', res: ['halion'], biome: 'solvane', gravity: 5, seed: 8.2, radius: 120000, body: 'warden',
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
      { x: 84, z: -38, n: 3, spread: 7.5, res: 'halion' },
      { x: -128, z: -74, n: 3, spread: 5.2, res: 'halion' },
      { x: 32, z: -185, n: 4, spread: 5.2, res: 'halion', range: 195 },
      { x: -78, z: 212, n: 4, spread: 5.2, res: 'halion' },
    ],
    tip: 'Blast open the salt domes to reach the Halion. The Warden can stand in the brine, but it drains the battery.',
  },
  // Several landing sites. `deposits` lists them for the planet scanner: you pick where to land first, and lz is where the beacon stands. All of them can be mined in one trip.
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
