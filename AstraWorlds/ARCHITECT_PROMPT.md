# Veyra • Far Haul integration request

Please integrate the **Veyra** world supplied in this package into the current Far Haul game. The source targets Far Haul v5.2. Work in a fresh version folder. Read your current KNOWLEDGE_BASE.md and GAME.md before merging.

1. Use Veyra.patch from the directory containing build.mjs. Run `git apply --check <path-to-patch>` first, then `git apply <path-to-patch>` if clean. The patch adds one module and edits the biome registry, planet, resource and mission data, and GAME.md. It includes the entire world.
2. If the game has moved on, merge the exact snippets in INTEGRATION.md and copy the supplied site/js/worlds/veyra.js. Preserve newer changes. Keep the existing planned planets, robot unlocks, controls, save format and all existing mission IDs. Append “White silence” as m6 on the v5 base. If another mission has since shipped as m6, use the next unused stable ID for Veyra and preserve existing save progress.
3. Keep Veyra selectable at the helm. Players in normal progression reach it after Ashkar on v5. Full access should allow it immediately. Build the regular offline HTML with `node build.mjs`. Keep the standalone preview launcher separate. It is for evaluating this planet only.
4. Preserve the orbital mountain relief, white alpine landscape, cold blue ice and natural daylight. The source samples Falcon Ridge from the user's Extreme Skiing world. The approach should reveal the original run, with the old lift and arched lodge at the lake. Keep the beacon and all four mining sites on Glasswater. The 1,150 m walking limit makes the distant portions flight scenery. The custom globe relief belongs to the transport flight scene. The ship's projector uses the normal palette.
5. Preserve the avalanche crossings, mild downhill push and orange warning poles. Avoid damage or inventory loss. A player should be able to wait for the powder to pass or walk around it. Keep the three-capsule objective, four Cryonex per capsule. Use the normal mining, cargo, resource room and station delivery flow.
6. Retest the merged build and report the changed files and any outstanding issues. Return a complete playable version. No engine changes, imported artwork or new dependencies are needed.

## Verification from the supplied build

Chrome with software WebGL, using the game's manual clock. Tests used scene shortcuts, controlled player positions and direct calls into the game's existing loading and delivery routines. They did not constitute an uninterrupted campaign playthrough.

- The new terrain loaded in 185–282 ms in a warmed planet-switch test. The renderer reported about 0.94–1.07 million triangles and 131–412 draw calls across six ground views. The biome added 14–17 calls. One view looking directly at the nearby ship reached 412, including 396 with the biome hidden. Recheck that view on target hardware. The world uses instanced distant ore and scenery, 17 animals, 980 snow motes and no new lights.
- The test entered Veyra from an existing planet, rendered the approach, landed, sampled flat routes to all 28 nodes, and verified a shove inside a marked lane. The 12 mined crystals produced three processed capsules. The station recorded `m6:cryonex = 3` and advanced progression. The flight and cargo tests skipped the intervening travel.
- A Scout walked to (−213, 105) and back to the transport with about 68% charge remaining. A v5 game state from Karrun retained its mission and battery on load.

## Section 12 handoff checklist

### Planet

- [ ] Stand beside every prop type to check scale in both camera views. Ground views at the ship and ore fields were inspected.
- [ ] Recheck the 375-call target when facing the ship. Placement buffers are documented in INTEGRATION.md.
- [x] Inspect orbit, descent, low altitude and on-foot views.
- [x] Switch from another planet to Veyra and then to another planet. The browser sequence included Karrun, Veyra, Selka and Veyra.
- [x] Autoland at the beacon and refuse an unsafe landing with a message.
- [x] Check accessible routes to all 28 mineral nodes. Route checks sampled the terrain and solid collisions. Twelve crystals were mined.
- [ ] Play the full mission continuously through station delivery. The component tests reached successful hand-in.
- [x] Walk a round trip to the farthest site on one battery.
- [x] Try Fast graphics.

### Shared checks

- [x] Check the game console for runtime and shader errors in the tested scenes.
- [x] Pause, resume, reload and Continue on the lake. The saved position was restored within a centimetre. The avalanche cycle restarts when the planet is rebuilt.
- [x] Load state from an older v5 build.
- [x] Run `node build.mjs` and play the single-file build.
- [x] Update GAME.md.
- [x] Keep the work in a separate version directory and preserve the original game.
