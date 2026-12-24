# Vespera — Integration Guide for Far Haul (`v5`)

All files are designed to drop directly into a new version copy of `FarHaulSpace/v5` (e.g. `v6`) with zero engine modifications.

## 1. New World File
Copy `js/worlds/vespera.js` from this folder to:
`site/js/worlds/vespera.js`

## 2. `site/js/worlds/index.js`
Add the import and register `vespera` in `biomes`:

```js
import * as forest from './forest.js';
import * as ice from './ice.js';
import * as volcano from './volcano.js';
import * as vespera from './vespera.js';
export const biomes = { forest, ice, volcano, vespera };
```

## 3. `site/js/data/planets.js`
Add `vesperaHeight()` directly below `lavaHeight()` (just before `export const planets = {`):

```js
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
```

Add the `vespera` planet entry inside `export const planets = { ... }` right after `volcano` (leaving `wind`, `jungle`, `dino`, and `asteroid` untouched):

```js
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
```

## 4. `site/js/data/resources.js`
Add inside `export const resources = { ... }` (at the end of the object):

```js
  mycelite: { name: 'Mycelite', kind: 'Spore crystal', mass: 310, heat: .22, rad: .35, color: 0x3ef5d4, color2: 0xd870ff, effect: 'dual', shape: 'orb', power: 1.4 },
```

## 5. `site/js/data/missions.js`
Add at the end of `export const missions = [ ... ]`:

```js
  { id: 'm6', title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 } },
```
