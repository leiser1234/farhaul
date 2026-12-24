# Solvane — Integration Guide for Far Haul (`v5`)

All files are designed to drop directly into a new version copy of `FarHaulSpace/v5` (e.g. `v6`) with zero engine modifications.

## 1. New World File
Copy `js/worlds/solvane.js` from this folder to:
`site/js/worlds/solvane.js`

## 2. `site/js/worlds/index.js`
Add the import and register `solvane` in `biomes`:

```js
import * as solvane from './solvane.js';
// add `solvane` to `export const biomes = { ... };`
```

## 3. `site/js/data/planets.js`
Add `solvaneHeight()` directly below `lavaHeight()` (or `vesperaHeight()`):

```js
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
```

Add the `solvane` planet entry inside `export const planets = { ... }` (leaving `wind`, `jungle`, `dino`, and `asteroid` untouched):

```js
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
```

## 4. `site/js/data/resources.js`
Add inside `export const resources = { ... }`:

```js
  halion: { name: 'Halion', kind: 'Brine crystal', mass: 460, heat: .18, rad: .28, color: 0xffe46b, color2: 0x3ef0d8, effect: 'dual', shape: 'cube', power: 1.4 },
```

## 5. `site/js/data/missions.js`
Add at the end of `export const missions = [ ... ]`:

```js
  { id: 'm7', title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 } },
```
