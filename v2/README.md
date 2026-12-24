# Far Haul (working title), version 2

Play offline: open `far-haul-offline.html` in Chrome or Edge.
The `site` folder is the same game as separate module files. Browsers block modules opened straight from disk, so run a small server in it: `python -m http.server 8000`, then open http://localhost:8000.

## Where things are
| To change | Edit |
|---|---|
| Which button does what | In the game: Menu, Controls. Defaults: the `buttons` line in `js/core/controls.js` |
| Ship screens and their moving graphics | `js/core/displays.js` |
| Planets, gravity, colours, terrain, mineral sites | `js/data/planets.js` |
| Minerals, weights and glow effects | `js/data/resources.js` |
| Missions and their order | `js/data/missions.js` |
| Robot bodies and when they unlock | `js/data/robots.js` |
| Elevator stops | `js/data/rooms.js` plus one file per room in `js/rooms/` |
| Elevator doors, cabin, consoles, wall parts | `js/rooms/kit.js` |
| Airlock rooms (all four) | `js/rooms/exit.js` |
| Airlock positions, dome, and the keep-out zone round the hull | `js/models/mothership.js` |
| Window size and spacing on big ships | `js/models/hull.js` |
| Transport ship, side door and cabin | `js/models/transport.js` |
| Transport cockpit | `js/models/cockpit.js` |
| Space station and docking port | `js/models/station.js` |
| Other ships and their routes | `js/models/traffic.js` |
| Flight feel, autopilot, turning back | `js/world/flight.js` |
| Mining, battery on planets, capsule loading | `js/world/surface.js` |
| Flight stages, docking, cameras, going outside | `js/world.js` |
| How much the transport ship recharges (60%) | `SHIP_CHARGE` in `js/core/state.js` |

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
