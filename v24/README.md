# Far Haul (working title), version 24

Play offline: open `far-haul-offline.html` in Chrome or Edge.
The `site` folder is the same game as separate module files. Browsers block modules opened straight from disk, so run a small server in it: `python -m http.server 8000`, then open http://localhost:8000.

**`GAME.md`** says what the game is, what is built and what is planned.
**`KNOWLEDGE_BASE.md`** explains how to add floors and planets. Give both to any AI model you want to work on the game.
**`NEW_WORLD_PROMPT.md`** is a ready prompt for having another model build a planet.

Double-clicking `site/index.html` sends you to the offline file.

## Putting it on GitHub Pages
The whole folder is on GitHub: https://github.com/leiser1234/farhaul, played at https://leiser1234.github.io/farhaul/. The `index.html` at the top of that repo sends players to the newest version folder. (One file is also enough anywhere else: `far-haul-offline.html`, renamed to `index.html`.) The game still runs on the player's own computer, so it plays at the same speed as a local copy; only the first download (about 1 MB) depends on the internet.

## Where things are
| To change | Edit |
|---|---|
| Which button does what | In the game: Menu, Controls. Defaults: the `buttons` line in `js/core/controls.js` |
| Ship screens and their moving graphics | `js/core/displays.js` |
| Planets, gravity, colours, terrain, mineral sites | `js/data/planets.js` |
| Forest, ice, volcano, jungle, asteroid, Vespera, Solvane, Samun (`wind`), Pangora (`dino`), Morvane (`hollow`), Nimbara (`gas`) and Wonswrold scenery, plants and creatures | one file each in `js/worlds/` |
| Wonswrold: the shape of the ski course and where every house stands, and the mountain range around it | `js/data/ridge.js`, copied from Extreme Skiing |
| Wonswrold: houses, arch, lifts, signs, trees and how worn they are | `js/worlds/chalets.js` |
| Wonswrold: snow and ice colours, detailed ground near the camera | `js/worlds/course.js` |
| Wonswrold: sky, avalanches, the river dive, solid walls | `js/worlds/wonswrold.js` |
| Planet scanner in the control room | `js/rooms/control.js` (the platform), `openScanner` in `js/ship.js` (the menu) |
| Samun: caves and dunes | `js/data/caves.js` |
| Morvane: the basin, the caves and where the umbrite grows | `js/data/hollow.js` |
| Nimbara: hover boxes, mineral clouds, lightning times | `js/data/gas.js` |
| Clouds you can fly through, and fire | `js/worlds/clouds.js` |
| Dragons | `js/worlds/drakes.js` |
| Pangora: the river and valley | `js/data/valley.js` |
| Walking animals: moving parts, herds, routes | `js/worlds/beasts.js` |
| Jungle paths, clearings and where the vines hang | `js/data/trails.js` |
| Shape of the asteroid | `js/models/asteroid.js` |
| Shared nature parts: water, leaves, drifting snow and ash, swaying plants | `js/worlds/common.js` |
| The disc charges and the blast | `js/worlds/charges.js` |
| Minerals, weights and glow effects | `js/data/resources.js` |
| Normal prices, how fast prices move (`WAVES`), and the bank's rules (`BANK`) | `js/data/market.js` |
| Package deals and the news | `js/data/deals.js` |
| Drill and battery levels, and the order they are suggested in | `js/data/gear.js` |
| Targets, and which step each belongs to | `js/data/missions.js` |
| Selling, storage, loans, options: the rules in code | `js/core/trade.js` |
| Rock stacks, giant trees and the dark crater: where and how high | `js/data/stacks.js` |
| Transport ships: price, capsules, which handling | `js/data/ships.js` |
| Where the door, cargo place, lamps and pilot's eyes are on each ship | `js/models/craft.js` |
| How the ships feel to fly by hand | `js/data/handling.js` |
| Calling the ship on foot | `js/world/summon.js` |
| Swap ships in Settings | `TEST_SHIPS` in `js/data/ships.js` |
| Space station outside: size, openings, what is solid | `js/models/station.js` |
| Docking bays, the wash, offloading | `js/rooms/dock.js`, `openOffload` and `payOne` in `js/ship.js` |
| Mineral gallery | `js/rooms/gallery.js`, texts and rarity in `js/data/gallery.js` |
| Race bay, course, lap times | `js/rooms/racebay.js`, `js/data/race.js`, flying in `js/world/race.js` |
| Hab Deck: the hallway, which room is behind which door, door signs | `js/rooms/habdeck.js`, the `doors` list at the top |
| Hab Deck rooms | one file each in `js/rooms/hab/`: `quarters`, `greenhouse`, `guest`, `workshop`, `oilbath`, `store` |
| Greenhouse plants: names, origins, health, texts | `js/data/plants.js`, shapes in `js/models/plants.js` |
| Rivet the pet: looks, behaviour, tricks, name | `js/models/pet.js`, `js/rooms/hab/quarters.js` (`PET` is the name) |
| Looking straight down to land, the ring on the ground | `canTop` and `ringMark` in `js/world.js` |
| Changing robot in the repair room | `swapBody` in `js/ship.js`, the ports in `js/rooms/repair.js` |
| Dart | `js/models/dart.js`, `js/models/dartcockpit.js` |
| The big flat screen that menus open on: size and place | `SIZE` in `js/core/flat.js`, `#flat` in `css/style.css` |
| Bank hall, the vault under it, and the tellers' menus | `js/rooms/bank.js`, `js/rooms/vault.js`, `js/rooms/bankdesk.js` |
| Market hall, robot shop, trade counter | `js/rooms/hall.js` (the room), `openTrade`, `openShop`, `openGear` in `js/ship.js` (the menus) |
| The six parked ships | `js/models/fleet.js` |
| The robots walking around, and what they say | `js/models/crowd.js`, `LINES` in `js/rooms/hall.js` |
| Robot bodies, prices and abilities | `js/data/robots.js` |
| The test Scout with every ability | Settings, Test Scout. To remove it: `TEST_SCOUT` in `js/data/robots.js` |
| Testing with everything unlocked | In the game: Menu, Settings, Full access. Code: `owns` and `level` in `js/core/state.js` |
| Automatic save, what is saved | `js/core/state.js` |
| Save slots | `js/core/saves.js` |
| Saved games as files (export, import) | `js/core/files.js`. What a save may hold is checked by `clean` in `js/core/state.js` |
| Main menu, pause menu, settings | `js/main.js` |
| Version number on the main menu | `VERSION` in `js/core/state.js` |
| Elevator stops | `js/data/rooms.js` plus one file per room in `js/rooms/` |
| Elevator doors, cabin, consoles, wall parts | `js/rooms/kit.js` |
| Airlock rooms (all four) | `js/rooms/exit.js` |
| Airlock positions, dome, and the keep-out zone round the hull | `js/models/mothership.js` |
| Window size and spacing on big ships | `js/models/hull.js` |
| Lifter: ship and cockpit | `js/models/transport.js`, `js/models/cockpit.js` |
| Petrel: ship and cockpit | `js/models/petrel.js`, `js/models/petrelcockpit.js` |
| Space station and docking port | `js/models/station.js` |
| Holograms on the projector table | `js/models/holo.js` |
| Battery gauge, prompts, markers that avoid each other | `js/core/ui.js` |
| Controller rumble | `rumble` and `hum` in `js/core/input.js` |
| Other ships and their routes | `js/models/traffic.js` |
| Flight feel, autopilot, turning back | `js/world/flight.js` |
| Mining, battery on planets, capsule loading | `js/world/surface.js` |
| Flight stages, docking, cameras, going outside | `js/world.js` |
| How much the transport ship recharges (60%) | `SHIP_CHARGE` in `js/core/state.js` |

## Adding or swapping a planet
1. Add an entry to `js/data/planets.js`: ground shape, gravity, colours, sky, mineral sites, best robot body.
2. For its own scenery, add `js/worlds/NAME.js` and list it in `js/worlds/index.js`. It exports `paint` (ground colouring) and `build(world, terrain, planet)`.
3. `build` returns a `group` plus only the hooks it needs: `update`, `air`, `resolve` (what blocks the robot), `canLand`, `roof` (treetops), `floor`, `swim`, `canBlast` and `blast`.
4. Give the mineral a price in `js/data/market.js` and a hardness in `js/data/resources.js`, and add a target in `js/data/missions.js` with the `stage` it belongs to. `need` lists how many capsules of each mineral.
Removing a planet file from the list leaves the rest of the game working.

## Rules that keep modules swappable
1. Modules share information only through `js/core/state.js`.
2. A room exports `build(ctx)` and returns its group, bounds, blocks, lights, screens, use points and `lift` (its elevator doors).
3. A main module has `enter`, `exit`, `update(dt)` and `views()`.
4. Prompts never name a button directly. They ask `input.label('use')`, so they always match the player's layout.
5. Distances are metres. Ship noses and robots face -Z. Y is up.
6. Cameras use heading and pitch only, so the view can never lean.
7. Model functions can return a loaded GLB in place of the built-in shapes, as long as they keep the same `userData` functions.

## Rebuild the offline copy after changing files
Needs Node.js. In this folder run `npm install` once, then `node build.mjs`. It packs `site` into `far-haul-offline.html`.
