# Prompt for building a new world

**Attach:** `KNOWLEDGE_BASE.md` and `GAME.md`. If the model cannot open the project folder, also attach these six code files from the `site` folder: `js/worlds/index.js`, `js/worlds/common.js`, `js/data/planets.js`, `js/data/missions.js`, `js/world/surface.js`, and one finished planet (`js/worlds/ice.js` for wind world, `js/worlds/forest.js` for jungle or dinosaur). Copy everything below the line, and swap in the brief you want.

---

You are adding one new planet to Far Haul, a finished and working 3D browser game built with Three.js 0.187 and plain JavaScript modules.

## Read first
1. `KNOWLEDGE_BASE.md`, all of it. It is the rulebook. Sections 5 (Add a planet), 6 (Sizes), 7 (Distribution patterns) and 10 (Traps) matter most.
2. `GAME.md`, for what the game is and how it should feel.
3. The code of the closest existing planet, as a guide to quality and style.

If anything here disagrees with the knowledge base, follow the knowledge base and tell me.

## The world to build
World: 6, id `wind`, mineral `solite`, normal gravity (9.8)
Look: huge sand dunes, constant strong wind, blowing sand, and rock outcrops with caves. Sandstorms roll in from time to time, cut visibility to about 25 m, then pass.
How you get the mineral: it is inside cave walls. The first small charge opens the wall and shows the mineral. The second knocks it to the floor, where it can be mined.
Life: a few alien animals suited to sand and wind.
Best robot: none, so `body: null`

## Files
Change or create only these, in the `site` folder:
- `js/worlds/<id>.js` (new): scenery, creatures, weather, hazards
- `js/worlds/index.js`: one import, one entry
- `js/data/planets.js`: a height function, and the planet's settings in place of its "Not built yet" entry
- `js/data/missions.js`: one mission at the end of the list, 3 capsules in total
Reference only: `js/worlds/common.js`, `js/world/surface.js`, and one finished planet: `js/worlds/forest.js` (plants, animals), `js/worlds/ice.js` (charges, swimming) or `js/worlds/volcano.js` (hazards, rock formations)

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
2. Then build it. If you can edit files, copy the newest version folder to a new one (for example `v5` to `v6`) and work there. Never change an older version. If you can only chat, give me each changed file complete and ready to paste. For `planets.js`, give the exact blocks and say exactly where each goes.
3. Test it using section 11, then go through the planet checklist in section 12. If you cannot run code, say so and list what I need to check myself. Do not say something works if you have not tested it.
4. Update `GAME.md`: the planet's status and the new mission.
5. Finish with what you built, what you could not test, and anything you were unsure about.

---

# Other briefs
Replace the text under "The world to build" with one of these. Details that go beyond Eric's notes are suggestions, so change them freely.

**Jungle**
World: 7, id `jungle`, mineral `florium`, normal gravity (9.8)
Look: dense, wet jungle with hanging vines, broad leaves, mist and shafts of light. It should feel closed in, unlike the open redwood forest.
How you get the mineral: vines block the way. The robot cuts through them with a machete to reach a clearing where the mineral grows.
Life: animals clearly different from the forest planet's.
Best robot: none, so `body: null`
Note: the machete is new. The game has no cutting tool yet, so plan the smallest change to `js/world/surface.js` and ask me before making it. Using the mining button for it is fine.

**Dinosaur**
World: 8, id `dino`, mineral `primordium`, gravity not decided, suggest one
Look: mountains, open plains and a wide, shallow river the robot can wade through.
How you get the mineral: it lies under water in the shallow river.
Life: large dinosaur-like animals of your own design, 6 to 25 m long, slow and convincing. They ignore the robot or walk around it.
Best robot: none, so `body: null`
Note: in shallow water the robot walks on the river bed. No swimming is needed.

**Asteroid**
World: 9, id `asteroid`, mineral `prismate`, very low gravity
Look: a single tumbling rock a few hundred metres across, with black sky and stars.
How you get the mineral: not decided. Suggest two ideas and let me pick.
Life: none.
Best robot: not decided
Note: the game's ground is a landing area on a planet 120 km in radius, so a tiny world does not fit the normal method. Plan first how to handle it, and do not write code until I agree.
