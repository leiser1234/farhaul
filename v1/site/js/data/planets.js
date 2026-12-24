// Planet list. A planet with a `ground` block is playable; the rest show on the nav console as not built yet.
// To add one: give it a ground block (or its own module later) and a mission in missions.js.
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

export const planets = {
  moon: {
    id: 'moon', name: 'Selka', kind: 'Cratered moon', res: ['lumenite'], gravity: 1.62, atmo: null, radius: 120000,
    colors: { a: 0x4d4d52, b: 0x8d8c8a, c: 0xc9c7c2, crater: 1, freq: 2.1, cap: 0 }, sun: { az: .62, el: .42, power: 3.4, color: 0xfff4e4 }, ambient: .16, giant: true,
    ground: { height: moonHeight, rocks: { n: 1300, big: 26, color: 0x8b8a88 }, tint: 0x9b9a98, dust: 0xb9b7b2 },
    sites: [{ x: 96, z: -58, n: 7, spread: 15 }, { x: -118, z: -122, n: 7, spread: 18 }, { x: 34, z: -236, n: 9, spread: 24 }],
  },
  mars: {
    id: 'mars', name: 'Karrun', kind: 'Red desert', res: ['ferrox'], gravity: 6.4, radius: 120000,
    atmo: { zenith: 0x8a6a58, horizon: 0xd9a27a, rim: 0xff9a66, fog: .00034, top: 24000 },
    colors: { a: 0x5a2413, b: 0xa3482a, c: 0xcf8455, crater: .45, freq: 2.7, cap: .93 }, sun: { az: -.7, el: .5, power: 3.1, color: 0xffe6cc }, ambient: .75, giant: false,
    ground: { height: marsHeight, rocks: { n: 5200, big: 70, color: 0x8a4027 }, tint: 0xb0603c, dust: 0xc98a62 },
    sites: [{ x: -104, z: -66, n: 7, spread: 16 }, { x: 128, z: -148, n: 7, spread: 18 }, { x: -20, z: -268, n: 8, spread: 22 }],
  },
  forest: { id: 'forest', name: 'Forest world', kind: 'Redwoods and a tropical beach' },
  ice: { id: 'ice', name: 'Ice world', kind: 'Blast through to the sea below' },
  volcano: { id: 'volcano', name: 'Volcano world', kind: 'Lava fields, heavy gravity' },
  wind: { id: 'wind', name: 'Wind world', kind: 'Dunes, dust storms and caves' },
  jungle: { id: 'jungle', name: 'Jungle world', kind: 'Cut a path to the clearing' },
  dino: { id: 'dino', name: 'Dinosaur world', kind: 'Mountains and a shallow river' },
  asteroid: { id: 'asteroid', name: 'Asteroid', kind: 'A few hundred metres across' },
};
