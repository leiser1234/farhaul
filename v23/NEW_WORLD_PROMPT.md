# Prompt for building a new world

**Attach:** `KNOWLEDGE_BASE.md` and `GAME.md`. If the model cannot open the project folder, also attach these six code files from the `site` folder: `js/worlds/index.js`, `js/worlds/common.js`, `js/data/planets.js`, `js/data/missions.js`, `js/world/surface.js`, and one finished planet (`js/worlds/hollow.js` with `js/data/hollow.js` for deep caves and darkness, `js/worlds/wind.js` for caves in a cliff, `js/worlds/gas.js` for a planet without ground, `js/worlds/dino.js` for animals). Copy everything below the line, and swap in the brief you want.

---

You are adding one new planet to Far Haul, a finished and working 3D browser game built with Three.js 0.187 and plain JavaScript modules.

## Read first
1. `KNOWLEDGE_BASE.md`, all of it. It is the rulebook. Sections 5 (Add a planet), 6 (Sizes), 7 (Distribution patterns) and 10 (Traps) matter most.
2. `GAME.md`, for what the game is and how it should feel.
3. The code of the closest existing planet, as a guide to quality and style.

If anything here disagrees with the knowledge base, follow the knowledge base and tell me.

## The world to build
(Fill this in. Morvane, already built, is the example.)
World: id `cave`, mineral `umbrite` (new), gravity 1.1
Look: a dead moon. The landing zone is flat ground at the bottom of a steep, deep basin, with cave mouths at the foot of its walls. Very dark in places, inside and outside.
How you get the mineral: walk into the caves with a flashlight and look for it.
Life: none.
Best robot: Skylark (jetpack and flashlight).

## Files
Change or create only these, in the `site` folder:
- `js/worlds/<id>.js` (new): scenery, creatures, weather, hazards
- `js/worlds/index.js`: one import, one entry
- `js/data/planets.js`: a height function, and the planet's settings in place of its "Not built yet" entry
- `js/data/missions.js`: one target at the end of the list, with the next free id (`m19` or higher), its `stage` (1 to 8), 3 capsules in total, and its `pay`
- `js/data/market.js`: a price for the mineral, if it is not there yet
- `js/data/resources.js`: its `hard` value and, if needed, its `robot`
Reference only: `js/worlds/common.js`, `js/world/surface.js`, and one finished planet: `js/worlds/forest.js` or `js/worlds/jungle.js` (plants, animals), `js/worlds/ice.js` (charges, swimming) or `js/worlds/volcano.js` (hazards, rock formations)

Do not change any other file. If the world truly cannot work without it, stop and tell me the smallest change you need and why, before writing code.

## Must be true
**Sizes.** Everything is in metres, and the robot is 1.9 m tall. Before coding, give me a table of every new element with its height, width, scale range and count, checked against section 6. Include at least one thing far bigger than the ship.

**Placement.** For every element, name the pattern from section 7 you use, with its numbers: rings, cell size or radius, noise size and threshold, and clear distances. Do not spread anything evenly over the whole map. Keep the landing zone, the mineral sites and the ship clear. Leave 2 m between solid things.

**Variety.** At least three sizes of ground detail, one mid-size element, one large landmark, a skyline from the height function, something moving in the air, and creatures.

**Minerals.** 3 to 5 sites, 20 or more minerals. One easy site 80 to 130 m out, the rest harder or further. A round trip to the furthest must work on one battery.

**Speed.** Stay inside the budgets in section 7. Use InstancedMesh for anything repeated, `Cover` for small ground items, and at most three point lights. Create nothing new every frame.

**Rules.** Everything is made in code: no downloaded models, textures or sounds. No copied characters or brands. Use `rng(seed)` for placement. Use `customProgramCacheKey` on any material you patch. Never write button names, use `input.label()`.

## How to work
1. Reply first with a short plan: the size and placement table, how the player gets the mineral step by step, and any questions. Wait for my OK.
2. Then build it. If you can edit files, copy the newest version folder to a new one (for example `v23` to `v24`) and work there. Never change an older version. If you can only chat, give me each changed file complete and ready to paste. For `planets.js`, give the exact blocks and say exactly where each goes.
3. Test it using section 11, then go through the planet checklist in section 12. If you cannot run code, say so and list what I need to check myself. Do not say something works if you have not tested it.
4. Update `GAME.md`: the planet's status and the new target.
5. Finish with what you built, what you could not test, and anything you were unsure about.
