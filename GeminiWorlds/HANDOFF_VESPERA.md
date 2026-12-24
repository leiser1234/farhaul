# Far Haul — Vespera Integration Handoff (for Original Architect)

This document contains everything needed to integrate **Vespera** (`id: 'vespera'`) into Far Haul (`v5` → new version folder such as `v6`) with **zero engine changes**.

---

## 1. Delivered Files & Locations

| Deliverable | Absolute Path | Action |
|---|---|---|
| New planet biome module | `S:\Software Projects\FarHaulSpace\GeminiWorlds\vespera\js\worlds\vespera.js` | Copy into `<new-version>\site\js\worlds\vespera.js` |
| Quick snippet reference | `S:\Software Projects\FarHaulSpace\GeminiWorlds\vespera\INTEGRATION.md` | Reference copy of the 5 integration steps |
| Full architect handoff | `S:\Software Projects\FarHaulSpace\GeminiWorlds\HANDOFF_VESPERA.md` | This document |

> `S:\Software Projects\FarHaulSpace\v5` was **read-only** and never modified. All live verification ran on an isolated temporary scratch copy.

---

## 2. World Summary & Core Mechanic

- **Planet:** `Vespera` (`id: 'vespera'`, `biome: 'vespera'`, `gravity: 5.4`, `body: null`)
- **Mineral:** `Mycelite` (`id: 'mycelite'`, `shape: 'orb'`, `effect: 'dual'`, `0x3ef5d4` ↔ `0xd870ff`, `power: 1.4`)
- **Mission:** `m6` — *Spore tide* (bring 3 capsules of `mycelite`, i.e., 12 mined nodes; 26 nodes placed across 4 sites)
- **Core gameplay twist:** Vertical platforming via rhythmic **Bellow-Vents** and walkable multi-tiered **Canopy Platform Fungi** linked by **Mycelial Arch Bridges**.
  - Normal Scout jump at `5.4 m/s²` reaches `~1.2 m`; elevated canopy decks sit `+5.5 m` to `+13.8 m` above the basin floor.
  - Each Bellow-Vent runs a 7.0 s cycle: **0–3.6 s bright cyan updraft** (launches robot cleanly onto the target canopy) → **3.6–4.6 s amber shimmer warning** → **4.6–7.0 s orange-red rot-spore exhale** (knockback, `+8` damage, `sizzle` SFX, brief extra battery drain, toast warning).
  - Elevated Mycelite nodes are repositioned onto canopy tops in `landed()` (and lazily on first `update()` so scan markers match before touchdown) and stay `n.locked = true` whenever the robot is below the deck or outside the cap radius, preventing floor-level cheese mining.
  - `canLand` and `roof` keep the transport ship off the canopies and vents so players land on the basin floor and traverse on foot.
- **Zero engine changes:** Uses only existing `v5` biome hooks (`paint`, `group`, `extra`, `drain`, `landed`, `roof`, `floor`, `canLand`, `noLand`, `ground`, `resolve`, `cam`, `air`, `update`) and existing imports (`engine`, `audio`, `input`, `ui`, `state`, `save`, `util`, `worlds/common`).

---

## 3. Exact Code Changes (Target: `site/` in new version folder)

### A. `site/js/worlds/vespera.js` *(new file)*
Copy verbatim from:
`S:\Software Projects\FarHaulSpace\GeminiWorlds\vespera\js\worlds\vespera.js`

### B. `site/js/worlds/index.js`
Replace lines 4–5 (`v5` reference) to register `vespera`:

```js
import * as forest from './forest.js';
import * as ice from './ice.js';
import * as volcano from './volcano.js';
import * as vespera from './vespera.js';
export const biomes = { forest, ice, volcano, vespera };
```

### C. `site/js/data/planets.js`
1. **Height function** — insert directly after `lavaHeight()` (after line 63 in `v5`, just before `export const planets = {`):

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

2. **Planet entry** — insert inside `export const planets = { ... }` right after `volcano` (after line 104 in `v5`), leaving `wind`, `jungle`, `dino`, and `asteroid` untouched:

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

### D. `site/js/data/resources.js`
Add at the end of `export const resources = { ... }` (after `prismate`, line 12 in `v5`):

```js
  mycelite: { name: 'Mycelite', kind: 'Spore crystal', mass: 310, heat: .22, rad: .35, color: 0x3ef5d4, color2: 0xd870ff, effect: 'dual', shape: 'orb', power: 1.4 },
```

### E. `site/js/data/missions.js`
Add at the end of `export const missions = [ ... ]` (after `m5`, line 7 in `v5`):

```js
  { id: 'm6', title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 } },
```

### F. `GAME.md` (optional documentation update in the new version folder)
- Add **Vespera** row to the Planets table (`Gravity: 5.4`, `Mineral: Mycelite`, `How you get it: Ride cyan Bellow-Vent updrafts onto giant fungal canopies and cross mycelial bridges`, `Status: Built`).
- Add Mission 6 (`Spore tide | Vespera | 3 mycelite`) to the Missions table.

---

## 4. Architecture & Knowledge Base Compliance Notes

- **Mineral sites (4 sites, 26 minerals total):**
  - Site 0 (Starter, 97 m ENE): `(88, -42)` — 6 Mycelite on `+5.5 m` shelf, 1 floor vent (`(76, -39)`).
  - Site 1 (Twin-Cap Arch, 145 m NW): `(-122, -78)` — 6 Mycelite on `+9.8 m` cap via `+6.0 m` staging cap + Bridge 0 (`4.0 m` wide).
  - Site 2 (Lantern Terrace, 187 m N, `range: 200`): `(42, -182)` — 7 Mycelite on `+12.2 m` cap via two-hop vent chain (floor vent → `+6.0 m` cap → top vent → `+12.2 m` cap).
  - Site 3 (Spire Crown Cluster, 225 m SSW): `(-86, 208)` — 7 Mycelite on `+13.8 m` summit via triple-tier canopies (`+5.8 m` → `+9.8 m` → `+13.8 m`) linked by Bridges 1 & 2.
- **Landmark, skyline, air, creatures:**
  - **Great Spore Spire:** 72 m tall, 26 m base at `(-210, -295)` with 5 rising glowing spore rings.
  - **Skyline:** Stepped mycelial mesas (260–780 m) in `vesperaHeight()` multiplied by `edge(r) * pad(r)`.
  - **Air:** 950 drifting `Motes` (`extra: [spores.p]`) + 90-particle `Puffs` vent plumes.
  - **Creatures:** 7 flying **Lantern Mantas** (`4.8–7.2 m` wingspan, `swimMat` undulation) + 6 ground **Cap-Striders** (`1.5–2.2 m` six-legged grazers that sidestep the robot).
- **Traps checked (Section 10):**
  - Trap 1 (shader cache): `Terrain` keys by `'ground-' + p.id`; `sway` and `swimMat` set unique `customProgramCacheKey`; tested round-trip `forest → vespera → mars → vespera`.
  - Trap 2 (NaN/blackout): all `pow`/`normalize`/`dot` calls in `paint.color` and vent beam GLSL are clamped/guarded.
  - Trap 3 (log depth): custom `ShaderMaterial` for vent updraft beams includes all 4 `#include <logdepthbuf_*>` lines on separate lines.
  - Trap 4 (lights): strictly 3 `PointLight`s allocated once in `build()` and repositioned smoothly in `update()`.
  - Trap 5 (GC): zero per-frame allocations in main loops; repeated scenery uses `InstancedMesh` and `Cover`.
  - Trap 6 (cleanup): `Motes` added to `world.scene` is returned in `extra: [spores.p]`.
  - Trap 9 (curvature): all placements use `T.height(x, z)`.
  - Trap 11 (saves): no new fields added to `state`. Note on `world.js` `restore()`: because `place()` saves `[x, z, yaw]` without `y`, resuming a save taken atop a canopy safely places the robot on the basin floor beside the stalk (never trapped inside a stalk because stalk collision radius is smaller than cap radius and minerals sit outside stalk radius, or if directly over a stalk `resolve()` pushes the robot cleanly out).
- **Important integration detail to know:**
  - `missions.js` currently ends at `m5`. If other worlds are also integrated in the same version, assign the next sequential mission `id` (e.g. `m6`, `m7`, …) so mission IDs remain unique and existing saves stay compatible.
  - `robots.js` unlocks `skylark` and `warden` at `unlock: 7`; adding `m6` does not conflict with unlock thresholds.

---

## 5. Verification Status (Section 12 Checklist)

**Verified live in WebGL on an isolated scratch copy of `v5`:**
- Build time: **`2 ms`** (budget `< 1,000 ms`)
- Render stats (on foot): **`222` draw calls**, **`1,111,924` triangles** (inside Sec. 7 budgets: 250–375 calls, 1.0–1.5M tris)
- Console / uncaught errors: **`0`**
- Trap 1 round-trip (`forest → vespera → mars → vespera`): **PASS**
- Landing clearance (`canLand(0,0)=true`, `canLand(cap0)=false`, `canLand(vent0)=false`): **PASS**
- Minerals (`26` nodes, `allCapY=true`, `lockedOnFloor=true`, `site0Unlocked=true` on Cap 0, `site1Locked=true`): **PASS**
- Bellow-Vent updraft physics (Vent 0 launch `+9.84 m` clearing `+5.5 m` Cap 0 deck): **PASS**
- Cap & bridge traversal (`Cap1A +6.35 m` → `Bridge0 mid +8.84 m` → `Cap1B +10.15 m`, `walkOk=true`): **PASS**
- Visual inspection of Site 0 floor, Cap 0 top, Bridge 0, Great Spore Spire, Lantern Mantas, and overview in High & Fast graphics: **PASS**

**Still to test after integrating into the new version folder (`v6`):**
- [ ] Full orbit → descent → autoland at `(0, 0)` flow
- [ ] Full mission play-through (mine 12 Mycelite, load 3 capsules, return to mothership, dock at station, unload bays)
- [ ] Real-time round trip on foot to Site 3 (225 m out) on one battery (calculated ~42%)
- [ ] Pause → Leave → Continue while mid-vent-hop and while standing on a canopy cap
- [ ] Load an existing `v5` save file
- [ ] Run `node build.mjs` and verify `far-haul-offline.html`
- [ ] Update `GAME.md`
