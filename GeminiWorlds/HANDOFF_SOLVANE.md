# Far Haul — Solvane Integration Handoff (for Original Architect)

This document contains everything needed to integrate **Solvane** (`id: 'solvane'`) into Far Haul (`v5` → new version folder such as `v6`) with **zero engine changes**. Solvane was also tested live alongside **Vespera** (`vespera → solvane → forest → solvane`) to verify both new worlds coexist cleanly with zero shader leakage.

---

## 1. Delivered Files & Locations

| Deliverable | Absolute Path | Action |
|---|---|---|
| New planet biome module | `S:\Software Projects\FarHaulSpace\GeminiWorlds\solvane\js\worlds\solvane.js` | Copy into `<new-version>\site\js\worlds\solvane.js` |
| Quick snippet reference | `S:\Software Projects\FarHaulSpace\GeminiWorlds\solvane\INTEGRATION.md` | Reference copy of the 5 integration steps |
| Full architect handoff | `S:\Software Projects\FarHaulSpace\GeminiWorlds\HANDOFF_SOLVANE.md` | This document |

> `S:\Software Projects\FarHaulSpace\v5` was **read-only** and never modified. All live verification ran on an isolated temporary scratch copy.

---

## 2. World Summary & Core Mechanic

- **Planet:** `Solvane` (`id: 'solvane'`, `biome: 'solvane'`, `gravity: 8.2`, `body: null`)
- **Mineral:** `Halion` (`id: 'halion'`, `shape: 'cube'`, `effect: 'dual'`, `0xffe46b` ↔ `0x3ef0d8`, `power: 1.4`)
- **Mission:** `m7` — *Salt tide* (bring 3 capsules of `halion`, i.e., 12 mined nodes; 26 nodes placed across 4 sites)
- **Core gameplay twist:** A rolling **44-second caustic brine tide** paired with destructible **Salt-Crust Domes** in 4 recessed evaporite basins.
  - Tide formula (shared identically between JS and `paint.color` GLSL): `tide = -1.85 + 1.45 * sin(t * 0.1428)`.
    - **High tide (`-0.40 m`):** Landing zone `(0, 0)` (`0.0 m`), surrounding dry salt flats (`+0.5..+2.0 m`), and 8 raised **Salt Islands** (`+1.29 m`, marked by striated crystal refuge spires) stay 100% dry, while the 4 recessed mineral basins (`-1.45 m` to `-2.55 m`) flood up to `~2.15 m` deep with shimmering translucent emerald-turquoise caustic brine.
    - **Low tide (`-3.30 m`):** All 4 basins drain completely dry and walkable.
  - Standing in active caustic brine spikes `drain` to `2.6`, emits sizzling cyan vapor puffs, and deals `+7` damage every `1.15 s` while gently nudging the robot toward higher ground with a warning toast.
  - **Demolition charges (`canBlast`, `blast`, `debris`):** Site 0 (92 m) is shallow and open so players learn the tide safely. Sites 1–3 (148–226 m) are sealed inside translucent faceted **Salt-Crust Domes** (`n.locked = true` while intact). At low tide, the player sprints in, sets a charge beside a dome, retreats `8.5 m` (or onto a nearby dry Salt Island), shatters the dome into rubble shards, and mines the exposed Halion before high tide returns.
  - **Zero engine changes:** Uses only existing `v5` biome hooks (`paint`, `group`, `extra`, `drain`, `debris`, `landed`, `canBlast`, `blast`, `roof`, `floor`, `canLand`, `noLand`, `resolve`, `cam`, `air`, `update`).

---

## 3. Exact Code Changes (Target: `site/` in new version folder)

### A. `site/js/worlds/solvane.js` *(new file)*
Copy verbatim from:
`S:\Software Projects\FarHaulSpace\GeminiWorlds\solvane\js\worlds\solvane.js`

### B. `site/js/worlds/index.js`
Import and register `solvane` in `biomes` (shown alongside `vespera`; omit `vespera` if integrating Solvane alone):

```js
import * as forest from './forest.js';
import * as ice from './ice.js';
import * as volcano from './volcano.js';
import * as vespera from './vespera.js';
import * as solvane from './solvane.js';
export const biomes = { forest, ice, volcano, vespera, solvane };
```

### C. `site/js/data/planets.js`
1. **Height function** — insert directly after `lavaHeight()` (or `vesperaHeight()`):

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

2. **Planet entry** — insert inside `export const planets = { ... }` (leaving `wind`, `jungle`, `dino`, and `asteroid` untouched):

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

### D. `site/js/data/resources.js`
Add inside `export const resources = { ... }`:

```js
  halion: { name: 'Halion', kind: 'Brine crystal', mass: 460, heat: .18, rad: .28, color: 0xffe46b, color2: 0x3ef0d8, effect: 'dual', shape: 'cube', power: 1.4 },
```

### E. `site/js/data/missions.js`
Add at the end of `export const missions = [ ... ]` (use `m6` if integrating Solvane alone, or `m7` after Vespera's `m6`):

```js
  { id: 'm7', title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 } },
```

### F. `GAME.md` (optional documentation update in the new version folder)
- Add **Solvane** row to the Planets table (`Gravity: 8.2`, `Mineral: Halion`, `How you get it: Wait for low tide, blast open the salt-crust domes in the basins, and mine before the caustic brine returns`, `Status: Built`).
- Add Mission `m7` (`Salt tide | Solvane | 3 halion`) to the Missions table.

---

## 4. Architecture & Knowledge Base Compliance Notes

- **Mineral sites (4 sites, 26 Halion total):**
  - Site 0 (Starter Shallow Basin, 92 m ENE): `(84, -38)` — 6 exposed Halion (`-1.45 m` basin floor).
  - Site 1 (West Mirror Basin, 148 m WNW): `(-128, -74)` — 6 Halion inside Salt-Crust Dome 1 (`-2.35 m` floor), adjacent dry Salt Island at `(-105, -62)`.
  - Site 2 (North Evaporite Sink, 188 m N, `range: 195`): `(32, -185)` — 7 Halion inside Salt-Crust Dome 2 (`-2.45 m` floor), adjacent Salt Island at `(18, -160)`.
  - Site 3 (South Cathedral Basin, 226 m SSW): `(-78, 212)` — 7 Halion inside Salt-Crust Dome 3 (`-2.55 m` floor), adjacent Salt Islands at `(-64, 186)` and `(-96, 198)`.
- **Landmark, skyline, air, creatures:**
  - **Great Salt Cathedral:** 58 m tall, 30 m wide hollowed hexagonal spire cluster with flying buttresses at `(195, -270)`.
  - **Skyline:** Stepped evaporite salt mesas (240–740 m) in `solvaneHeight()` multiplied by `edge(r) * pad(r)`.
  - **Air:** 900 sparkling airborne salt-crystal `Motes` (`extra: [sparkle.p]`) + 80-particle `Puffs` for brine vapor & dome shatter bursts.
  - **Creatures:** 6 stilt-legged **Brine Striders** (`6.5–8.5 m` tall waders unaffected by the tide) + 8 prism-winged **Salt-Skimmers** (`2.8–4.2 m` wingspan, `swimMat` undulation).
- **Traps checked (Section 10):**
  - Trap 1 (shader cache): `Terrain` keys by `'ground-' + p.id`; `sway`/`swimMat` key uniquely; verified `vespera → solvane → forest → solvane`.
  - Trap 2 (NaN/blackout): all `pow`/`normalize`/`clamp` calls guarded in both `paint.color` and `brineMat`.
  - Trap 3 (log depth): custom `ShaderMaterial` (`brineMat`) includes all 4 `#include <logdepthbuf_*>` lines on separate lines.
  - Trap 4 (lights): strictly 3 `PointLight`s allocated once in `build()` and moved smoothly in `update()`.
  - Trap 5 (GC): zero per-frame allocations in main loops; `InstancedMesh` for hex columns & distant spires, `Cover` for all 3 ground layers.
  - Trap 6 (cleanup): `Motes` returned in `extra: [sparkle.p]`.
  - Trap 9 & 10 (curvature & water): `brineG` vertices subtract `T.drop(x² + z²)`; `floor` returns `Math.max(H, tideY - drop)` and `canLand` refuses all floodable basins.
  - Trap 11 (saves): no new fields added to `state`.

---

## 5. Verification Status (Section 12 Checklist)

**Verified live in WebGL on an isolated scratch copy of `v5` (with both Vespera & Solvane installed):**
- Build time: **`333 ms`** (budget `< 1,000 ms`)
- Render stats (on foot): **`240` draw calls**, **`978,480` triangles** (inside Sec. 7 budgets: 250–375 calls, 1.0–1.5M tris)
- Console / uncaught errors: **`0`**
- Trap 1 round-trip (`vespera → solvane → forest → solvane`): **PASS**
- Landing rules (`canLand(0,0)=true`, `canLand(b0)=false`, `canLand(b1)=false`): **PASS**
- Basin elevations (`LZ=0 m`, `Island=1.29 m`, `Basin1=-2.45 m`, `HighTide=-0.40 m`, `LowTide=-3.30 m`): **PASS**
- Tide hazard & blast gating:
  - High tide: `drain=2.6`, `canBlast="Wait for the caustic brine to drain first"` — **PASS**
  - Low tide: `drain=1`, `canBlast=""` (allowed), `blast()` shatters Dome 2 and unlocks Site 2 (`s2Unlocked=true`, `s1StillLocked=true`) — **PASS**
- Minerals (`26` nodes: Site 0 open, Sites 1–3 locked until blasted): **PASS**
- Visual inspection of High Tide flooded lagoon, Low Tide drained basin & intact dome, shattered dome rubble, Great Salt Cathedral, Brine Striders, Salt-Skimmers, and exterior flight overview: **PASS**

**Still to test after integrating into the new version folder (`v6`):**
- [ ] Full orbit → descent → autoland at `(0, 0)` flow
- [ ] Full mission play-through (mine 12 Halion, load 3 capsules, return to mothership, dock at station, unload bays)
- [ ] Real-time round trip on foot to Site 3 (226 m out) on one battery (calculated ~44%)
- [ ] Pause → Leave → Continue during low/high tide and after shattering a dome
- [ ] Load an existing `v5` save file
- [ ] Run `node build.mjs` and verify `far-haul-offline.html`
- [ ] Update `GAME.md`
