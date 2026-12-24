# Far Haul — Combined Integration Guide (Vespera + Solvane)

This is the single master guide for integrating **both** completed planets (**Vespera** and **Solvane**) into a new version copy of `S:\Software Projects\FarHaulSpace\v5` (e.g. `v6`) in one pass, with **zero engine changes**.

Individual detailed architecture & test notes remain in:
- `S:\Software Projects\FarHaulSpace\GeminiWorlds\HANDOFF_VESPERA.md`
- `S:\Software Projects\FarHaulSpace\GeminiWorlds\HANDOFF_SOLVANE.md`

---

## 1. Files to Copy Into `<new-version>\site\`

| World | Source File | Destination Path |
|---|---|---|
| Vespera | `S:\Software Projects\FarHaulSpace\GeminiWorlds\vespera\js\worlds\vespera.js` | `<new-version>\site\js\worlds\vespera.js` |
| Solvane | `S:\Software Projects\FarHaulSpace\GeminiWorlds\solvane\js\worlds\solvane.js` | `<new-version>\site\js\worlds\solvane.js` |

*(No other new files are required. `v5` was never modified.)*

---

## 2. Exact Edits (4 Existing Files in `<new-version>\site\`)

### A. `site/js/worlds/index.js`
Replace the entire file with:

```js
// Planets with their own scenery file. The moon and the red planet need none: terrain settings are enough.
import * as forest from './forest.js';
import * as ice from './ice.js';
import * as volcano from './volcano.js';
import * as vespera from './vespera.js';
import * as solvane from './solvane.js';
export const biomes = { forest, ice, volcano, vespera, solvane };
```

### B. `site/js/data/planets.js`

**1) Height functions** — insert directly after `lavaHeight()` (line 63 in `v5`, just before `export const planets = {`):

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

**2) Planet entries** — insert inside `export const planets = { ... }` directly after `volcano` (line 104 in `v5`), leaving `wind`, `jungle`, `dino`, and `asteroid` untouched:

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

### C. `site/js/data/resources.js`
Add at the end of `export const resources = { ... }` (after `prismate`, line 12 in `v5`):

```js
  mycelite: { name: 'Mycelite', kind: 'Spore crystal', mass: 310, heat: .22, rad: .35, color: 0x3ef5d4, color2: 0xd870ff, effect: 'dual', shape: 'orb', power: 1.4 },
  halion: { name: 'Halion', kind: 'Brine crystal', mass: 460, heat: .18, rad: .28, color: 0xffe46b, color2: 0x3ef0d8, effect: 'dual', shape: 'cube', power: 1.4 },
```

### D. `site/js/data/missions.js`
Add at the end of `export const missions = [ ... ]` (after `m5`, line 7 in `v5`; adjust `m6`/`m7` IDs if other worlds are merged first so all IDs stay unique and existing `m1`–`m5` never change):

```js
  { id: 'm6', title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 } },
  { id: 'm7', title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 } },
```

---

## 3. `GAME.md` Updates (in `<new-version>\GAME.md`)

**Planets table rows to add:**
```markdown
| 10 | Vespera | Bioluminescent fungal basin | 5.4 | Mycelite | Ride cyan Bellow-Vent updrafts onto giant fungal canopies and cross mycelial bridges | Built |
| 11 | Solvane | Tidal salt flats and caustic brine | 8.2 | Halion | Wait for low tide, blast open salt-crust domes in the basins, and mine before the brine returns | Built |
```

**Missions table rows to add:**
```markdown
| 6 | Spore tide | Vespera | 3 mycelite |
| 7 | Salt tide | Solvane | 3 halion |
```

---

## 4. Combined Verification Matrix (Live Scratch Test vs. Post-Merge Checks)

Both planets were tested **together** inside the same isolated scratch copy of `v5` (including cross-planet switching `forest ↔ vespera ↔ mars` and `vespera ↔ solvane ↔ forest` for Trap 1):

| Check | Vespera | Solvane |
|---|---|---|
| Console / page errors | **0** | **0** |
| Build time (`< 1,000 ms`) | **2 ms** | **333 ms** |
| On-foot draw calls (`250–375`) | **222** | **240** |
| On-foot triangles (`1.0–1.5M`) | **1,111,924** | **978,480** |
| Point lights (`≤ 3`) | **3** | **3** |
| Minerals (`≥ 20` across 3–5 sites) | **26** (4 sites) | **26** (4 sites) |
| Trap 1 planet-switch shader isolation | **PASS** | **PASS** |
| `canLand` / `noLand` safety | **PASS** (`(0,0)` ok, caps/vents refused) | **PASS** (`(0,0)` ok, basins refused) |
| Core mechanic verified live | Vent launch `+9.84 m`, cap settle `+5.82 m`, bridge walk `+6.35 → +8.84 → +10.15 m`, floor-lock / cap-unlock | Basin `-2.45 m`, high tide `-0.40 m` (`drain=2.6`, blast blocked), low tide `-3.30 m` (blast cracks dome & unlocks Halion) |
| High & Fast graphics visual check | **PASS** | **PASS** |

### Remaining Post-Merge Checklist (for `<new-version>`)
- [ ] Orbit → descent → autoland at `(0, 0)` on both Vespera and Solvane
- [ ] Complete both missions end-to-end (mine 12 minerals, load 3 capsules, return to mothership, dock at space station, unload bays)
- [ ] Real-time foot round trip to furthest site (`225 m` on Vespera / `226 m` on Solvane) on one battery
- [ ] Pause → Leave → Continue mid-vent-hop / on a canopy (Vespera) and during high/low tide or after shattering a dome (Solvane)
- [ ] Load an older `v5` save
- [ ] Run `node build.mjs` and test `far-haul-offline.html`
- [ ] Update `GAME.md` and keep `v5` untouched
