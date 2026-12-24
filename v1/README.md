# Far Haul (working title), version 1

Play offline: open `far-haul-offline.html` in Chrome or Edge.
The `site` folder is the same game as separate module files. Browsers block modules opened straight from disk, so run a small server in it: `python -m http.server 8000`, then open http://localhost:8000.

## Where things are
| To change | Edit |
|---|---|
| Planets, gravity, colours, terrain, mineral sites | `js/data/planets.js` |
| Minerals and their glow effects | `js/data/resources.js` |
| Missions and their order | `js/data/missions.js` |
| Robot bodies and when they unlock | `js/data/robots.js` |
| Elevator stops | `js/data/rooms.js` plus one file per room in `js/rooms/` |
| Ship flight, thrust and autopilot curves | `js/world/flight.js` |
| Mining, battery, capsule loading | `js/world/surface.js` |
| Descent, docking, cameras, going outside | `js/world.js` |
| Ship, robot, station and capsule models | `js/models/` |

## Rules that keep modules swappable
1. Modules share information only through `js/core/state.js`.
2. A room exports `build(ctx)` and returns its group, bounds, blocks, lights and use points.
3. A main module has `enter`, `exit`, `update(dt)` and `views()`.
4. Distances are metres. Ship noses and robots face -Z. Y is up.
5. Model functions can return a loaded GLB in place of the built-in shapes, as long as they keep the same `userData` functions.

## Add a room
Write `js/rooms/lab.js` with a `build(ctx)` function, then add one line to `js/data/rooms.js`.

## Rebuild the offline copy after changing files
Needs Node.js. In this folder run `npm install` once, then `node build.mjs`. It packs `site` into `far-haul-offline.html`.
