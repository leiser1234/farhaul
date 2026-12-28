# Far Haul: knowledge base for building new floors and planets

Read this before changing the game. It is written for an AI model or developer who has not seen the code. `GAME.md` explains what the game is.

**Contents:** 1 Quick facts, 2 How it fits together, 3 House rules, 4 Add a floor, 5 Add a planet, 6 Sizes, 7 Distribution patterns, 8 Minerals, missions, robots, 9 Shared tools, 10 Traps, 11 Testing, 12 Before you hand it over

---

## 1. Quick facts
- Three.js 0.187, plain ES modules, no framework, no build step while developing.
- Run it: `python -m http.server 8000` in the `site` folder, then open http://localhost:8000. Opening `index.html` straight from disk does not work.
- Single-file copy: `npm install` once, then `node build.mjs`. This writes `far-haul-offline.html`.
- Nothing from another server may hold up the start. Fonts load on the side, and the shared version is always the single file.
- There are no asset files. Models are made from geometry, textures are painted on a canvas (`canvasTex`), sounds are synthesised (`audio.js`).
- Units are metres and seconds. **Y is up. Forward is -Z.** Yaw 0 faces -Z.
- Lines are long and dense. Match the style, and change as little as you can.

## 2. How it fits together
```
main.js            starts everything, runs the frame loop
core/              engine, input, ui, audio, saved state, helpers. Knows nothing about rooms or planets
core/trade.js      prices, market days, package deals, storage, loans and options
data/              plain lists: planets, missions, resources, robots, rooms, market, deals
rooms/             one file per floor of the mothership. kit.js is the building kit. hab/ holds the six rooms of the Hab Deck
ship.js            walking round the ship, elevator, helm, menus
world.js           flight, landing, docking, spacewalks
world/             terrain.js (ground), surface.js (mining on foot), flight.js (physics, autopilot)
worlds/            one file per planet with its own scenery. common.js is the nature kit
models/            ships, robots, station, planet globe, sky
```

**Two main modules take turns:** `ship` (inside the mothership) and `world` (everything outside). Each has `enter(params)`, `exit()`, `update(dt)` and `views()`. Switch with `engine.go('ship', { room: 'control' })` or `engine.go('world', { mode: 'bay' })`.

**Shared data lives in one place,** `core/state.js`: `state.location`, `battery`, `damage`, `body`, `bag` (minerals carried), `transport` (capsules on the small ship), `intake` and `bays` (capsules on the mothership), `depot` (capsules at the market hall), `vault` (stored at the bank), `pickup` (taken out of the bank, waiting in the docking bay), `loan`, `charges`, `options`, `day`, `dev` (how far each price is from normal), `deals`, `credits`, `owned`, `gear`, `delivered`, `settings`. Call `save()` after changing it. Never keep a second copy.

**Game-time promises:** `await engine.wait(2)`, `await engine.tween(1.5, k => { ... })` where k runs 0 to 1, and `engine.shake = .5`. Use these, not `setTimeout`, so sequences pause and speed up with the game.

**Pausing and leaving.** The pause menu can open at any moment, and the player can leave the game from it. While paused, `engine.step` does not run, so anything using game time simply waits. When the player leaves or loads a game, every running `tween` and `wait` is dropped and never continues. So:
- Change `state` in one go, at the start or the end of a sequence. Never leave it half changed across an `await`.
- If a sequence must take something away first, record it the way `state.half` does (see `load()` in `world/surface.js`), so a save taken in the middle is still correct.
- Rooms and planets are rebuilt after leaving, so keep nothing important in their own variables.
- The player's spot is saved by `place()` in `ship.js` and `world.js`. New rooms work without changes. A new way of moving, like swimming, needs a line there.

`world.mode` is one of: `bay, exiting, free, descent, manual, autoland, landed, foot, lift, ascent, docking, eva, approach, mdock, title`.

## 3. House rules
1. Modules share information only through `core/state.js`.
2. Never write a button name in text. Use `input.label('use')`. The names are the keys of `actions` in `core/controls.js`.
3. The camera uses yaw and pitch only. Never add roll.
4. Menus use `ui.panel({ title, text, on: display, options: [{ label, note, disabled, action }], onClose })`. Give it `on` whenever there is a screen to show it on. It then opens as a large flat screen (`core/flat.js`), drawn by the same code and in the same proportions as the screen in the room. `at: 'right'` leaves the left half of the picture free, `real: true` keeps it on the screen in the 3D world (cockpits only). Set `display.idle = () => menu` to let the small screen show the first page while nobody uses it.
5. Text on screen is short and plain, in sentence case, with no exclamation marks except in danger.
6. Labels in the world use `ui.marker(id, position, camera, 'Label')`, and `ui.marker(id, null)` removes one. They keep out of each other's way by themselves. Never position one by hand.
7. The battery gauge is always visible. Do not cover the top right corner.
8. Controller feel: `input.rumble(strength, ms)` is one jolt. `input.hum(strength)` is a steady shake; call it every frame while it should last.
9. No real brands, no copied characters, no downloaded assets.

**The look:** off-white panels, dark grey floors, orange-red accents (`#e64a1c`), warm light, black screens with orange and cream graphics. Industrial and slightly worn, not sleek blue sci-fi.

---

## 4. Add a floor
Two steps: write one file in `js/rooms/`, and add one line to `js/data/rooms.js`. The elevator, doors, lights, collisions and camera then work by themselves.

### Working example
Save as `js/rooms/lounge.js`:

```js
// FILE js/rooms/lounge.js
import * as THREE from 'three';
import { Kit } from './kit.js';
import { board } from '../core/displays.js';
import { V } from '../core/util.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';

export function build(ctx) {
  const k = new Kit(), m = k.m, W = 10, H = 3.6, D = 9;              // width, height, depth in metres
  k.shell(W, H, D); k.ribs(W, H, D, 3);                              // floor, walls, ceiling, elevator opening in the +Z wall
  for (const s of [-1, 1]) k.strip(6, s * 2.6, H - .2, 0);           // ceiling lights (looks only, real lights are below)

  // furniture: draw it, then block it so the robot cannot walk through
  k.box(3, .45, .9, m.seat, -2.6, .3, -2.4); k.block(-2.6, -2.4, 3, .9, .6);
  k.cyl(.6, .7, .5, m.white, 0, .25, -.6); k.block(0, -.6, 1.3, 1.3, .6);
  const lamp = k.add(new THREE.SphereGeometry(.18, 24, 16), m.warm, 0, .72, -.6);

  // a moving wall screen, and a console the player can use
  k.display(3, 1.3, 0, 1.9, -D / 2 + .12, { px: 900, draw: board('Ship status', 7) });
  const con = k.console(3.4, -1.2, -Math.PI / 2, board('Music', 9));
  const menu = () => ui.panel({
    title: 'Music', on: con.display, onClose: () => ctx.release(),
    options: [
      { label: 'Play a note', note: 'Does what it says', action: () => { audio.tone(440, 440, .6, .1); menu(); } },
      { label: 'Step away', action: () => ctx.release() },
    ],
  });

  const lift = k.elevator(D / 2);                                    // always the back wall
  return k.done({
    bounds: { x: W / 2 - .3, z0: -D / 2 + .4, z1: D / 2 - .4 },      // where the robot may walk
    height: H, hum: .08, lift,
    spawn: { x: 0, z: 2.4, yaw: 0 },                                 // used when you do not arrive by elevator
    lights: [[0, 3, -2, 0xffe2bd, 14, 9], [0, 3, 2, 0xffe2bd, 12, 9], [0, 1, -.6, 0xffb070, 4, 5]],
    points: [{ pos: con.stand, r: 1.5, label: 'Use the music console', eye: con.eye, look: con.look, display: con.display, action: menu }],
    update(dt, t) { lamp.position.y = .72 + Math.sin(t * 1.4) * .03; },
  });
}
```

Add to `js/data/rooms.js`:

```js
// ADD js/data/rooms.js
import { build as lounge } from '../rooms/lounge.js';
// inside the rooms list, in elevator order:
  { id: 'lounge', name: 'Lounge', note: 'Seats and music', build: lounge },
```

To send the player there from code: `engine.go('ship', { room: 'lounge' })`.

### What `build` returns
| Field | Meaning |
|---|---|
| `bounds` | `{ x, z0, z1 }`: walkable half-width and depth range. For a round room add `r` |
| `height` | Ceiling height. Keeps the camera inside |
| `lift` | From `k.elevator(z)`. Needed |
| `spawn` | `{ x, z, yaw }` |
| `lights` | Up to **five** `[x, y, z, colour, strength, reach]`. These are the only real lights |
| `points` | Things to use: `{ pos, r, label, action, eye, look }`. `r` is how close you must be. With `eye` and `look` the camera moves to the screen first |
| `update(dt, t)` | Runs every frame while you are in the room. Needed, even if empty |
| `enter()` | Optional. Runs each time you arrive. Rooms are built once and kept, so refresh anything that depends on `ctx.state` here |
| `over(p)` | The lowest height autoland may use at this spot, to come in over a rim. Return `-1e9` where it does not matter |
| `high(x, z)` | Height of tall things a called ship must fly over, where `roof` does not cover them (towers, arches) |
| `floor(x, z)` | Optional. Floor height, for steps and platforms |
| `resolve(p, was)` | Optional. Extra collision shapes. See `rooms/repair.js` |
| `hum` | Background noise, about .05 to .12 |
| `wade()` | Optional. Slows the robot: `{ speed, grip, jump }`, all 1, 11, 1 when nothing is in the way. Return `null` for normal |
| `skyYaw` | Optional. How far the room is turned from the way the ship points, so its windows show the right piece of sky |

`group`, `blocks` and `displays` are filled in by `k.done`.

### `ctx` is the ship module
`ctx.state`, `ctx.walker`, `ctx.cine(eye, look, fov)` moves the camera to a view, `ctx.release()` gives it back, and `ctx.lockT = true` freezes the player during a sequence (set it back to `false`). Always call `ctx.release()` on every way out of a menu.

### The building kit (`rooms/kit.js`)
| Call | Makes |
|---|---|
| `k.shell(w, h, d, { open })` | Floor, ceiling and walls. `open: 'n'` leaves out the front (-Z) wall, for a window |
| `k.ribs(w, h, d, n)` | Wall frames |
| `k.box(w, h, d, material, x, y, z, parent, radius)` | Rounded box. Position is its centre |
| `k.cyl(rTop, rBottom, h, material, x, y, z)` | Cylinder |
| `k.add(geometry, material, x, y, z, parent)` | Anything else |
| `k.slab(w, h, material, x, y, z, ry, rx, tile)` | Flat textured panel |
| `k.strip(length, x, y, z, ry, material)` | Light strip |
| `k.pipe([[x,y,z], ...], radius, material)` | Pipe |
| `k.block(x, z, w, d, h)` | Invisible collision box. Not turned by rotation |
| `k.display(w, h, x, y, z, { ry, rx, px, draw, fps })` | Moving screen. `draw(g, w, h, t)` gets a 2D canvas. `px` sets the units you draw in, not the sharpness: the real canvas is about 2.4 times finer (`setFine` in `core/displays.js`). Use the `w` and `h` you are given, never `canvas.width` |
| `k.console(x, z, ry, draw)` | Standing console. Returns `display, eye, look, stand` |
| `k.elevator(z)` | The doors. Always at `D / 2` |

Materials in `k.m`: `wall floor white dark mid acc steel haz glass seat warm cool red`. The last three glow.
Ready-made screen graphics in `core/displays.js`: `board(title, seed)` for a full screen that changes by itself, or `gfx.radar globe wave bars log dials matrix stars ship flow`, each called as `(g, x, y, w, h, t, seed)`.

---

**A very large room** (`rooms/hall.js`): return `big: true` and the light and its shadow follow the robot. Build static parts with `Batch` from `models/batch.js`, which turns hundreds of shapes into a few draws, and use `bake(model)` for finished models that no longer move. `where: 'station'` in `data/rooms.js` makes the elevator stop there only while docked.

## 5. Add a planet
A planet is a **landing area about 12 km across** set into a globe. The landing beacon is at (0, 0). Keep the interesting things within 300 m of it. Players walk; they rarely go further.

Three steps:
1. Ground shape and settings in `js/data/planets.js`.
2. Scenery in `js/worlds/NAME.js`, listed in `js/worlds/index.js`. A bare planet can skip this.
3. A price in `js/data/market.js`, a target in `js/data/missions.js`, and a mineral in `js/data/resources.js` if it is new.

The view from orbit, the projector, the helm menu, flight, landing, mining, scanning and battery then work by themselves.

### Step 1: settings
Add a height function next to the others in `js/data/planets.js`, and replace the matching placeholder entry (for example `wind`).

```js
// ADD js/data/planets.js
function demoHeight() {
  return (x, z) => {                                                  // metres above the smooth planet
    const r = Math.hypot(x, z);
    const dunes = Math.pow(1 - Math.abs(noise2(x / 70, z / 190)), 2) * 6;
    const mesas = smooth(500, 2600, r) * ridge2(x / 1500 + 4, z / 1500, 4) * 520;
    return edge(r) * pad(r) * (fbm2(x / 420, z / 420, 4) * 30 + dunes + mesas);
  };
}
// inside the planets list:
  demo: {
    id: 'demo', name: 'Demo', kind: 'Example planet', res: ['solite'], biome: 'demo', gravity: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x6d86a8, horizon: 0xe2c9a0, rim: 0xffd9a0, fog: .0007, fall: 700, top: 24000, veil: 1 },
    clouds: { color: 0xfff2dc, cover: .25, dark: 0xb8a488 },
    colors: { a: 0x6e4f2c, b: 0xb48a52, c: 0xe0c48c, crater: .05, freq: 2.2, cap: 0 },
    sun: { az: .5, el: .6, power: 3.2, color: 0xfff0d6 }, ambient: 1, giant: false,
    ground: { height: demoHeight, rocks: { n: 900, big: 30, color: 0x8a6a44 }, tint: 0xb08c58, dust: 0xd8bc8c },
    sites: [{ x: 70, z: -60, n: 11, spread: 14 }, { x: -95, z: -110, n: 11, spread: 16, range: 150 }],
    tip: 'Solite lies between the dunes. One patch only shows on a close scan.',
  },
```

**Always multiply the height by `edge(r) * pad(r)`.** `pad` keeps the landing zone flat. `edge` brings the height to 0 at the rim so the ground meets the globe. Without it there is a cliff in the sky.

| Setting | Meaning |
|---|---|
| `res` | Minerals found here. The first is the default for sites |
| `gravity` | m/s². Earth is 9.8 |
| `radius` | Leave at 120000 |
| `body` | Best robot body, shown at the helm, or `null` |
| `atmo` | Sky colours and `fog` (thickness at ground level). `null` for no air. `fall` is how fast fog thins with height, `veil` how solid the sky is |
| `clouds` | `cover` 0 to 1. Leave out for none |
| `colors` | The globe from space: `a` dark, `b` mid, `c` light, `crater` 0 to 1, `sea` and `seaC` for oceans, `vein`, `veinK`, `veinE` for cracks or lava |
| `sun` | `az` and `el` in radians, `power` about 2 to 3.5 |
| `ground.rocks` | `n` count, `big` how many are boulders, `ok(x, z)` optional test for where they may go |
| `ground.tint`, `dust` | Ground colour near you, and landing dust |
| `sites` | Mineral patches: `x, z, n, spread`. Optional: `res`, `range` (only shows within this many metres), `sub: true` (on a sea floor) |
| `tip` | One or two sentences, shown the first time you step out |
| `deposits` | Only for planets with several landing sites. See "Several deposits" below |
| `hole`, `patch` | Only for landscapes bigger than 6 km: size of the opening in the globe, and how far out the ground is used for height |

The ship holds 3 capsules, which is 12 minerals. Place about 20 across the sites, or 8 to 12 for a very rare one. If a site list is too short to fill the ship, the game adds more by itself, except for hardness 4. Mined minerals come back the next time you fly down.

### Step 2: scenery
Save as `js/worlds/demo.js`:

```js
// FILE js/worlds/demo.js
import * as THREE from 'three';
import { audio } from '../core/audio.js';
import { V, rng, noise2 } from '../core/util.js';
import { clock, merge, strip, sway, Motes, Cover, Solids, hash2 } from './common.js';

// Ground colouring, in GLSL. Change `col`, and if you like gRough (0 shiny to 1 matt) and gEm (glow).
export const paint = {
  color: `float slope=1.-vNy;vec3 sand=mix(vec3(.42,.29,.15),vec3(.66,.5,.29),n1);
   float ripple=.5+.5*sin(vG.x*2.1+n3*5.+vG.z*.5);sand*=1.-.16*ripple*(1.-smoothstep(20.,90.,dist));
   vec3 rock=mix(vec3(.24,.15,.09),vec3(.42,.28,.17),n3);col=mix(sand,rock,smoothstep(.18,.42,slope));gRough=.95;`,
};

export function build(world, T, P) {
  const g = new THREE.Group(), R = rng(21), H = (x, z) => T.height(x, z), solid = new Solids(12);

  // big things: one InstancedMesh, each with a collision circle
  const N = 40, geo = new THREE.CylinderGeometry(.8, 1.3, 1, 9); geo.translate(0, .5, 0);
  const pillars = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a5f38, roughness: .95, envMapIntensity: .2 }), N);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    let x, z; do { const a = R() * 6.283, d = 45 + R() * 240; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (P.sites.some(s => Math.hypot(s.x - x, s.z - z) < 6));
    const h = 3 + R() * 9, w = .7 + R(); pillars.setMatrixAt(i, M.compose(V(x, H(x, z) - .4, z), Q.setFromAxisAngle(V(0, 1, 0), R() * 6), V(w, h, w))); solid.add(x, z, 1.15 * w, h);
  }
  pillars.castShadow = pillars.receiveShadow = true; pillars.frustumCulled = false; g.add(pillars);

  // small things: re-planted around the player as they walk
  const tuft = merge([0, 1, 2, 3, 4].map(i => strip(.7, .05, .01, { tilt: 1.2, bend: -.8, yaw: i * 1.26 })));
  const grass = new Cover(g, {
    cell: 2.6, radius: 45, max: 900, seed: 3,
    parts: [{ geo: tuft, mat: sway(new THREE.MeshStandardMaterial({ color: 0xa08a4a, side: THREE.DoubleSide, roughness: .9, envMapIntensity: 0 }), .12, 2.2), shadow: true }],
    place: (x, z, r) => noise2(x / 26, z / 26) < .15 || Math.hypot(x, z) < 20 ? null : { y: H(x, z), s: .7 + hash2(x * 5, z * 5) * .9 },
  });

  // things in the air. Add these to world.scene, and list them in `extra` so they are removed with the planet
  const sand = new Motes(world.scene, { n: 900, box: 44, size: .03, color: 0xe8cfa0, vel: [6, -.2, 1.5], wob: .5, alpha: .6 });

  return {
    group: g, extra: [sand.p], drain: 1,
    resolve(p) { solid.resolve(p); },
    canLand: (x, z) => solid.free(x, z, 7), noLand: 'Too close to the pillars.',
    air(w) { audio.level('wind', w.mode === 'foot' ? .12 + .05 * Math.sin(clock.value * .6) : 0, 420); },
    update(dt, t, w) {
      const c = w.camera, near = c.position.y - H(c.position.x, c.position.z) < 120;
      g.visible = c.position.y < 20000; sand.visible = near; if (!near) return;
      sand.update(c); grass.update(w.mode === 'foot' ? w.walker.pos : c.position);
    },
  };
}
```

Add to `js/worlds/index.js`:

```js
// ADD js/worlds/index.js
import * as demo from './demo.js';
// and add `demo` to the biomes object. The key must match the planet's `biome` setting.
```

**Inside `paint.color`** you can use: `vG` (position), `H` (height), `vNy` (1 on flat ground), `dist` (metres from the camera), `n1` `n2` `n3` (noise from 0 to 1; features about 50 m, 300 m and 6 m across), `uClk` (seconds), `uNz` (the noise texture), `base` (the colour before painting). `paint.head` holds extra GLSL functions.

### What a planet's `build` can return
Only `group` is needed.

| Hook | Use |
|---|---|
| `extra` | List of objects you added to `world.scene`, so they get removed |
| `update(dt, t, w)` | Every frame. `w.walker.pos` is the robot, `w.camera.position` the camera, `w.mode` the stage |
| `air(w)` | Every frame, after sky and fog are set. Change `w.fog.density`, `w.fog.color`, `w.hemi`, `w.sun` or sound here |
| `resolve(p, w)` | Push the robot out of solid things by changing `p` |
| `cam(p, from)` | Keep the camera out of solid things |
| `canLand(x, z)`, `noLand` | Where the ship may land, and the message when it may not |
| `roof(x, z)` | Height the ship must stay above, such as treetops |
| `over(p)` | The lowest height autoland may use at this spot, to come in over a rim. Return `-1e9` where it does not matter |
| `high(x, z)` | Height of tall things a called ship must fly over, where `roof` does not cover them (towers, arches) |
| `floor(x, z)` | Height the ship lands on, if that differs from the ground (water) |
| `ground(x, z, y)` | Change the height the robot stands on |
| `drain` | Battery use, 1 is normal |
| `slow` | Walking speed, 1 is normal. Pangora's river uses it |
| `canBlast(x, z, w)`, `blast(p)`, `debris` | Charges. Return a reason as text, or `''` if a charge may go here. The charge button appears by itself |
| `chargeSpot(w)`, `noCharge` | Put charges on a wall. See "A mineral in a rock wall" below |
| `landed(w)` | After every landing, once the minerals are placed |
| `arrive()` | When the ship comes down from orbit and mined minerals grow back. Reset anything the player broke, such as Solvane's domes |
| `stat()` | One extra line on the right of the screen: `{ k: 'Low tide in', v: '8 s' }` |
| `swim` | Swimming. Copy the object in `worlds/ice.js`. For flying on jets instead, copy the one in `worlds/asteroid.js`: with `wants(w)` the planet decides when it starts, and `hello()`, `exitLabel` and `stat()` set the texts |
| `cutSpot(w)`, `cut(spot, w)` | Things to cut with the machete. `cutSpot` returns `{ x, z, label }` for what is in reach, or `null`. `cut` is called once per swing. See `worlds/jungle.js` |
| `Ground` (exported next to `build`) | Your own ground class instead of `Terrain`. Copy `worlds/course.js`. It needs `group`, `u`, `solid`, `height`, `normal`, `clear` and `resolve` |
| `roam: true` | The ship may fly and land anywhere, follows the slope when low, and gets the Faster button. Needs `floor`, and usually `hold` |
| `hold(p, vel, dt)` | Keep the ship out of buildings and cliffs in low flight, by changing `p` |
| `ready(cameraPosition)` | Finish anything that is built bit by bit, before the player sees the place |
| `minerals(nodes)` | Move or turn the minerals once they are placed, for walls and undersides |

### Good examples to copy from
- **Trees with cheap distant copies, beach, animals:** `worlds/forest.js`
- **Charges, a hole in the ground, swimming, sea creatures:** `worlds/ice.js`
- **Paths through something solid, things to cut, a waterfall, hanging animals:** `worlds/jungle.js`. The map is in `data/trails.js`, and `trailAt(x, z)` gives the metres inside the walkable area. Collisions, planting and ground colour all use that one number
- **Walking on top of things, vents that launch you, bridges:** `worlds/vespera.js`. `ground(x, z, y)` returns the height of a cap or bridge when the robot is above it
- **Caves with floors above floors, tunnels in any direction, real darkness:** `worlds/hollow.js` and `data/hollow.js`. See "Rock with real caves" below
- **A tide, domes to blast open, a sea that rises and falls:** `worlds/solvane.js`
- **A full-size course to fly along, solid houses, one mineral per trip, detail that is built as you get close:** `worlds/wonswrold.js` with `course.js`, `chalets.js` and `data/ridge.js`
- **Caves you walk into, charges on a wall, a storm that pushes the robot:** `worlds/wind.js`. Cave shapes are two tables in `data/caves.js`, `IN` and `OUT`, used by both the mesh and the collision. `inRock(x, y, z)` keeps the camera out of the stone
- **Herds of large animals, wading, a river:** `worlds/dino.js`. `Herd` in `worlds/beasts.js` draws a whole herd in a few calls: give it a body, neck, tail and legs. `Route` is a closed path and `follow` walks an animal along it and makes it wait for the robot. The river line is written twice, in `data/valley.js` and in the ground paint
- **A world you fly all the way round:** `worlds/asteroid.js` with its shape in `models/asteroid.js`
- **A deadly area shared between code and shader, eruptions:** `worlds/volcano.js`. Its rivers are written twice, once in JavaScript (`lavaAt` in `planets.js`) and once in GLSL (`lavaM`). Change both together.

**A paint with its own values.** Give `paint` a `uniforms: () => ({ uName: { value } })` function. The jungle passes its path map to the ground this way.

### Several deposits
Use this when a planet has several landing sites. The player picks where to land first, and can fly to the others from the cockpit. Everything is placed at once. In `planets.js`:
```
res: ['aurelite', 'fluvite'],
deposits: [
  { id: 'arch', res: 'aurelite', name: 'The arch', note: 'Shown in the scanner menu', lz: [0, -3178], tip: 'Shown when you step out.' },
  { id: 'river', res: 'fluvite', name: 'Frozen river', note: '...', lz: [0, 1118], gate: [0, 210, 480], tip: '...' },
],
sites: [{ x: 27, z: -3149, n: 5, spread: 15, dep: 'arch', res: 'aurelite' }, ...],
```
- `lz` is where the landing beacon stands. `gate` is where the autopilot hands over, measured from the beacon. Leave it out for the usual spot, 420 m up and 900 m back.
- Every site needs a `dep` and a `res`. Two deposits may share one mineral, like the lake and the river on Wonswrold.
- Give each deposit at least 16 minerals. Three full capsules take 12.
- Read the choice with `deposit(planet)` from `core/state.js`. `world.lz` is the beacon and `world.lzId` the chosen `id`.
- `relief: { x, z0, z1, height, off }` adds a model of the mountain to the projector, with a pin on each deposit.

### A tiny world instead of a planet
Set `rock: true` in `planets.js`. The ground, the globe and the hologram then come from `models/asteroid.js`, where one function, `rockRadius(direction)`, gives the shape. `rockAt(point)` answers how far a point is from the surface and which way is out, and every collision uses it. `orbit: [x, y, z]` parks the mothership close by and `tilt` turns it. Sites take `dir: [x, y, z]`, the direction from the middle of the rock, with `sub: true` when they can only be reached by jets. The landing pad must stay flat and at height 0. To make a second small world, turn the constants at the top of that file into settings first: today there is only one shape.

### No ground at all
Nimbara (`worlds/gas.js`, `data/gas.js`) has nothing to stand on. To build another planet like it:

1. **`sky: { y, boxes }`** in `data/planets.js` turns off landing. `y` is the height of the play area above the globe. Each box is `{ id, name, note, x, y, z, yaw }`, measured from the middle of that area. The boxes are only places the autopilot knows; the ship can hover anywhere. It uses `airspace`, `hoverHere`, `intoBox`, `hover` and `skySeat` in `world.js` in place of landing.
2. **Export a `Ground`** whose `height()` returns 0 and whose group is empty.
3. **The robot always flies.** Return a `swim` object with `wants: w => w.mode === 'foot'`. Copy it from `worlds/gas.js`. `limit(p, r)` keeps the robot in the area and out of the ship. The ship's solid boxes are `world.spec.shell`.
4. **Sites need `sub: true`,** and `minerals(nodes)` puts each crystal where it floats.
5. **`bound(body, dt)`** keeps the ship inside the area. **`sky: { lo, hi, ship }`** gives the lowest and highest the robot can fly and how far out the ship may hover. The robot's own limit must be wider than the ship's, or stepping out near the edge moves the robot away from the ship. **`reach`** is how far away crystals can be mined (default 4.2 m on foot, 6 m swimming or on jets).
6. While the ship hovers, `world.mode` is still `'landed'` or `'foot'`, so menus and saving work as on any planet. Its height is `world.hoverY`.
7. In `data/resources.js`, `hover: true` and `jet: 2` say that a mineral needs a hovering ship and the extended jetpack.

### Clouds, fire and dragons
- **`CloudField`** (`worlds/clouds.js`): soft clouds you can fly through, about 3,000 puffs in one draw call. Call `cloud({ x, y, z, r, storm, tall, n })` for each, then `finish()`. `clouds[id].flash` lights one up from inside. `inside(id, point)` says how deep you are in it, 0 to 1. `u.uFire` makes nearby cloud glow orange.
- **`Flames`** in the same file: hundreds of fire particles in one draw call.
- **`Drake`** (`worlds/drakes.js`): `new Drake({ size, back, belly, wing, glow, seed, sun })`, then `place(point, heading)`. Each frame set a goal with `steer(point, dt)` and call `update(dt, t)`. `fire = 2` breathes for two seconds, `look` turns the head, `mouth` and `aim` say where the fire goes.
- **A banded planet with rings:** `band: 1` and `ring: colour` in the planet's `colors`.

### Rock with real caves
Use this when one height per spot is not enough: tunnels over tunnels, overhangs, shafts. Morvane is built this way.

1. **One function describes all the rock.** `field(x, y, z)` in `data/hollow.js` is negative in open space and positive in rock, roughly in metres. Caves are the lists in `CHAINS`: `[compass angle, distance, floor height, radius]`. Add a line and the tunnel exists, for the eye and for the feet.
2. **The picture:** `carve()` turns the field into a mesh. It works in blocks and skips the ones without a surface. About 0.7 s at the start of the visit.
3. **Walking:** `resolve` pushes the robot out along the slope of the field, at knee and head height. `ground` looks for the first floor below the robot. `cam` walks from the head to the camera and stops at the first rock.
4. **Speed:** `nearTubes(x, y, z, r)` gives the tunnels near a point. Pass that list to `field` when you ask about many points close together.
5. **Light:** every corner of the mesh stores how much sun and sky it gets (`sunAt`, `skyAt`), so caves are dark without any extra lamps.
6. **Terrain:** the planet's own ground is cut away with `discard` in `paint`, inside the radius `HOLE`.
7. **Landing:** `gate` in `data/planets.js` is where the autopilot hands over, measured from the beacon. Morvane uses `[0, 560, 90]`, almost straight above.

### A mineral in a rock wall or cave
The ground is one height per spot, so it can never overhang. Build cliffs, arches and caves as meshes standing on the ground. Block them in `resolve`, keep the camera out in `cam`, and make `canLand` false near them.

For charges on a wall, return `chargeSpot(w)`: `{ pos, normal }` to stick the charge there, or `null` when no wall is in reach. A mineral with `n.locked = true` cannot be mined yet. The hook `landed(w)` runs on every landing, after the minerals are placed, so set the wall up there. It must work when run twice.

This is a simple version of the two-blast wall. `worlds/wind.js` has the full one, inside a cave. The first charge opens the wall, the second drops the mineral:

```js
// SNIPPET wall: goes inside build(), and `...wall` goes into the returned object
const WALL = { x: 70, z: -78, w: 24, h: 9, d: 6 }, face = WALL.z + WALL.d / 2;
const rock = new THREE.Mesh(new THREE.BoxGeometry(WALL.w, WALL.h + 4, WALL.d, 14, 8, 3), new THREE.MeshStandardMaterial({ color: 0x8a5f38, roughness: 1, flatShading: true }));
{ const p = rock.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = noise2(x / 3 + 5, y / 3); p.setX(i, x + n * .5); p.setY(i, y + (y > 3 ? n * 1.6 : 0)); p.setZ(i, p.getZ(i) + (Math.abs(p.getZ(i)) > 2.9 ? -Math.abs(n) * .45 : 0)); } }   // rough edges, dents inwards only
rock.position.set(WALL.x, H(WALL.x, face) + WALL.h / 2 - 2, WALL.z); rock.castShadow = rock.receiveShadow = true; g.add(rock);
let stage = 0; const held = () => world.surface.nodes.filter(n => n.site === 0);
const wall = {
  debris: { color: 0x8a5f38, dust: 0xd8bc8c }, noCharge: 'Stand close to the rock wall',
  landed() { stage = 0; held().forEach((n, i) => { n.locked = true; n.g.visible = false; n.x = WALL.x + (i - 5) * 1.8; n.z = face + .1; n.g.position.set(n.x, H(n.x, face) + 2.4 + (i % 3) * .8, n.z); n.fall = 0; }); },
  chargeSpot(w) { const p = w.walker.pos, near = p.z - face; return stage < 2 && Math.abs(p.x - WALL.x) < WALL.w / 2 && near > 0 && near < 3 ? { pos: V(p.x, p.y + 1.4, face + .04), normal: V(0, 0, 1) } : null; },
  canBlast: () => '',
  blast() { stage++; held().forEach((n, i) => { if (stage === 1) n.g.visible = true; else { n.z = face + 2 + (i % 4) * .9; n.fall = 1; n.locked = false; } }); },
  resolve(p) { solid.resolve(p); if (Math.abs(p.x - WALL.x) < WALL.w / 2 + .4 && Math.abs(p.z - WALL.z) < WALL.d / 2 + .4) p.z = p.z > WALL.z ? face + .4 : face - WALL.d - .4; },
};
const dropping = dt => held().forEach(n => { if (n.fall) { n.g.position.z += (n.z - n.g.position.z) * Math.min(1, dt * 5); n.g.position.y = Math.max(H(n.x, n.z), n.g.position.y - dt * 7); } });   // call from update()
```

---

## 6. Sizes: how big things are
Everything is in metres at real scale. **The robot is the ruler: 1.9 m tall, with its eyes and camera at 1.5 m.** Anything knee-high is about 0.5 m, and anything taller than 2 m hides what is behind it.

### Fixed sizes to design around
| Thing | Size |
|---|---|
| Robot bodies | 1.8 to 2.1 m tall, 0.9 to 1.3 m wide. Collision radius about 0.35 m |
| Camera, third person | 3.9 m behind, 0.75 m to the right. Paths under 2.5 m wide feel cramped |
| Transport ship | About 14.5 m long and 6 m wide, 10 m across the engines, 4.6 m tall. Needs a flat circle 8.5 m in radius |
| Mineral cluster | About 0.8 m wide and 0.5 to 1.4 m tall, with a 2.4 m glow. Scaled 0.75 to 1.45 |
| Mining reach | 4.2 m on foot, 6 m swimming |
| Charge | 0.34 m disc. Safe at 8.5 m or more |
| Hole blasted in ice | 3.1 m radius |
| Step the robot can walk up | About 0.35 m |
| Jump height (Scout) | 4 m on the moon, 0.7 m at Earth gravity, 0.5 m on Ashkar |

### Distance, time and battery
| | Walk | Run |
|---|---|---|
| Speed (Scout) | 4.2 m/s | 7.2 m/s |
| Time for 100 m | 24 s | 14 s |
| Battery for 100 m | 7% | 8% |

Mining takes 1.5 s and about 1% each. Going 100 m out and back for four minerals costs about 18% walking. Multiply by the robot's `drain` (0.9 to 1.2) and the planet's (`drain`, 1.25 on Ashkar).

### Scenery sizes used so far
| Element | Height | Width | Scale range |
|---|---|---|---|
| Redwood | 62 m | Trunk 2.2 m, flared to 4.5 m at the base. Crown 19 m, starting 30% of the way up | 0.62 to 1.47. Giants near minerals 1.5 to 1.85 |
| Fallen log | 2.2 m thick | 18 m long | 0.7 to 1.3 in length |
| Jungle giant | 40 m | Trunk 2.6 m, root walls out to 8 m, flat crown 28 m | 0.58 to 1.2. One mother tree at 2.75, 110 m tall |
| Jungle palm, broad-leaf tree | 11 m, 4 to 6 m | Crowns 9 m and 7 m | 0.7 to 1.55 |
| Big-leaf plant, small one | 2.3 m, 1.1 m | 3 m, 1.6 m | 0.3 to 1.8, low at the path and tall behind it |
| Vine wall | 5.4 m | 7 m, across a 5 m path | 1 |
| Jungle path | | 5 m, clearings 17 to 25 m in radius, landing opening 34 m | |
| Waterfall and cliff | 33 m | 7.5 m, cliff 200 m long, pool 11.5 m in radius | |
| Asteroid | 300 m | 430 by 360 m, flat top 56 m in radius, pit 66 m deep and about 28 m wide | |
| Palm | 8.5 m, leaning 2.2 m | Crown 6.5 m | 0.75 to 1.25 |
| Fern | 0.5 m | 2.2 m | 0.7 to 1.65 |
| Grass tuft | 0.75 m | 0.95 m | 0.55 to 1.25 |
| Glowing lantern plant | 1.2 m | 0.5 m | 0.7 to 1.8 |
| Kelp | 13 m | 1.1 m | 0.5 to 1.4, stretched 0.7 to 1.5 |
| Coral fan | 2.6 m | 3.8 m | 0.5 to 2.7 |
| Ice shard | 1 m | 0.5 m | 0.5 to 2.7 |
| Sea-floor vent | 3.4 m | 3.2 m at the base | 1 |
| Basalt column | 0.8 to 11 m | 1.25 m | Tallest in the middle of its group |
| Boulder | 0.7 to 3.3 times its radius of 1 to 4.6 m, mostly 1 to 2 m | | Many small, few large |
| Loose stone | 0.05 to 0.8 m radius, nearly all under 0.2 m | | Same rule |
| Lava river | | 8 to 18 m, with bridges about 5 to 10 m wide | |
| Hills near the landing zone | 5 to 40 m | 200 to 800 m across | |
| Mountains | 200 to 1,150 m | Start 400 to 1,200 m out, highest past 2.5 km | |
| Volcano | 860 m | 3 km across, 2.3 km away | |

| Creature | Size | How many | How it moves |
|---|---|---|---|
| Strider, grazing herd | 4.7 to 6 m tall, one young at 3 m | 4 | Wanders 45 to 165 m between glades, steps away from the robot |
| Glider, flying | 5 to 8 m wingspan | 6 | Circles of 62 to 107 m, 22 to 38 m up, or 58 m higher over the forest |
| Beach crawler | 1.2 to 2.4 m wide, 0.5 to 1 m tall | 9, one every 28 m along the shore | Short dashes near home |
| Jellyfish | 1.4 to 6.6 m wide, arms up to 6 m | 18 | Slow drift, 9 to 23 m deep |
| Ribbon eel | 9 m long | 6 | Loops of 16 to 42 m, 4 to 13 m above the bed |
| Fish | 0.7 to 1.5 m | 260 in 4 schools, each about 10 m across | Circle a slowly moving centre, scatter within 4 m of you |
| Leviathan | 42 m long, fins 11 m | 1 | One wide lap, 60 to 135 m |

| Mossback, plant-eater with a garden on its shell | 3 m tall, 7 m long | 3 | Slow laps inside a clearing, stops when you are close |
| Swinger, long arms | 1.7 m with arms up | 6 | Swings through the trees over the paths, 7 to 12 m up, and follows you |
| Ribbon bird | 2 to 3 m wingspan, 2.5 m tail | 7 | Circles over two clearings, 15 to 30 m up |
| Frogs, moths | 0.3 to 0.6 m, 0.2 to 0.3 m | 16, 34 | Hop near water and in clearings. Moths keep within 27 m of you |

**Sizing a new thing:** decide what the player should feel, then use the ruler. Ankle-high 0.2 m, waist-high 1 m, cover to walk behind 2.5 m, a landmark 8 to 15 m, towering 40 m or more. Give every kind a scale range of about 0.7 to 1.4 so no two look alike. Each world needs at least one thing far bigger than the ship.

---

## 7. Distribution patterns: where things go
Never scatter everything evenly. Every world so far uses the same rings around the landing beacon, with patches and gaps inside them.

### Rings
| Distance from the beacon | What goes there |
|---|---|
| 0 to 20 m | Nothing tall. Bare ground, tiny stones |
| 20 to 45 m | Low plants begin. Still nothing the ship could hit |
| 45 to 120 m | Big scenery begins. The first mineral site, 80 to 130 m out |
| 120 to 300 m | The full landscape. The other sites, hazards, animals, landmarks. At least one site 190 to 270 m out |
| 300 to 2,000 m | Cheap copies only, thinning out. Players rarely walk here (they are stopped at 1,150 m) |
| 2 to 6 km | Mountains and other skyline shapes in the height function |

### The patterns
**1. Jittered grid, for forests and anything dense.** One item per cell, moved up to 40% of the cell. It looks natural but never clumps or overlaps. Redwoods use 13 m cells out to 335 m.
```js
for (let i = -26; i <= 26; i++) for (let j = -26; j <= 26; j++) {
  const x = (i + (R() - .5) * .8) * 13, z = (j + (R() - .5) * .8) * 13;
  if (Math.hypot(x, z) > 335 || !allowed(x, z) || noise2(x / 60, z / 60) < -.5) continue;   // the noise test leaves natural glades
  plant(x, z, .62 + R() ** 2 * .85);                                                         // R squared: many small, few large
}
```

**2. Even disc, for scattered items.** `sqrt` is what makes it even. Without it everything crowds the centre.
```js
const a = R() * 6.283, d = Math.sqrt(R()) * radius, x = Math.cos(a) * d, z = Math.sin(a) * d;
```
For more near the player, use `min + R() ** .7 * range` instead. Loose stones do this, from 14 to 304 m.

**3. Noise patches, for plants.** Plant only where `noise2(x / size, z / size) > threshold`. A patch and the gap beside it are together about 4 times `size` long.

| Threshold | Ground covered | Used for |
|---|---|---|
| -0.5 | 85% | Forest with a few glades |
| -0.05 | 54% | Grass, size 19 |
| 0.08 to 0.15 | 45 to 40% | Lantern plants size 30, ice shards size 24 |
| 0.22 | 34% | Kelp forests, size 34 |
| 0.4 | 22% | Rare patches |

Give each kind its own offset, such as `noise2(x / 30 + 70, z / 30)`, or they will all share the same patches.

**4. Cover, for small things near the player.** `Cover` keeps one candidate per cell and re-plants as you walk, thinning towards the edge. This is how you get dense ground for little cost.

| Layer | Cell | Radius | Max |
|---|---|---|---|
| Grass | 1.05 m | 30 m | 2,600 |
| Gravel | 1.3 m | 26 m | 1,500 |
| Ferns | 1.9 m | 46 m | 2,400 |
| Shells | 2.4 m | 34 m | 500 |
| Ice shards | 3.2 m | 62 m | 700 |
| Lantern plants | 4.4 m | 60 m | 420 |

The smaller the thing, the smaller the cell and radius. Use two to four layers of different sizes together.

**5. Clusters, for rock formations.** Pick a centre 48 to 318 m out, then place 9 to 34 pieces in a sunflower spiral. The tallest are in the middle. Ashkar has 46 such groups of basalt columns.
```js
for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt(i) * .72; put(cx + Math.cos(a) * d, cz + Math.sin(a) * d, height * (1 - d / (Math.sqrt(n) * .95))); }
```

**6. Bands, for shores, rivers and cliffs.** Write one function giving the distance to the line, then give each thing its own band. On Arbora's coast `s` is metres past the back of the beach: redwoods below -92, palms -92 to -34, dune grass -80 to -52, shells -50 to 24, water beyond about 25. Overlapping the bands hides the seams.

**7. Hero pieces, placed by hand.** Four giant redwoods ring each hidden mineral, 20 to 22 m out. Bridges, the volcano and animal homes are also fixed positions. Use these to lead the player.

**8. Mineral sites.** 3 to 5 sites in different directions, each with 6 to 11 minerals in an even disc of radius 14 to 24 m. Put one easy site about 80 to 130 m out, and the rest further away or behind the world's obstacle. Total 20 or more.

**9. Paths and clearings, for places too thick to walk through.** Draw the walkable area first (circles joined by curves), then fill everything else. Each plant asks `trailAt`: giants from 2.5 m outside the path, broad-leaf trees 1.2 to 7 m, big leaves from 0.75 m, ferns and flowers right up to the edge, grass only inside clearings, and flat bush cards from 3.4 m to close the view. The robot is pushed back to the path, so the plants themselves need no collisions.

**11. The view on the way down.** Players see 3 km in every direction before they land, so fill it: low-poly groves in 8 sectors out to 3 km (one InstancedMesh per kind and sector, so the ones behind you cost nothing), a few giants 135 to 255 m tall, tall lights, and a large pattern in the ground colour that fades out close to the robot. Vespera does all of this with about 1.1 million extra triangles.

**10. All round a ball.** For even spread use `u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u)` and the direction `(q cos a, u, q sin a)`. Stand things on the surface with `onRock(direction)` and turn them with the normal from `rockAt`.

### Always keep clear
- Within 6 to 8 m of a mineral site: nothing solid that blocks mining. Low plants are fine.
- The middle 40 m: nothing the ship can hit.
- Around the parked ship: `Cover` layers skip 8 to 9 m around `world.body.pos`, so grass never grows through the hull.
- Between two solid things: at least 2 m, or the robot gets stuck.

### How much of everything
| Budget | Used so far |
|---|---|
| Triangles on screen | 1.0 to 1.5 million. The forest and the jungle, 2.4 million, are the limit |
| Draw calls | 250 to 500, up to 800 with the ship in view |
| Large detailed objects | 420 at most within 125 m. Beyond that, flat pictures (see `picture` and `lod` in `forest.js`) |
| Animated creatures | About 20 large, or 260 small ones in one InstancedMesh |
| Air particles (`Motes`) | 500 to 1,500, in a box 30 to 46 m wide |
| Point lights | 3 at most |
| Time to build the world | Under 1 second |

Use `rng(seed)` for all placement, never `Math.random()`, so the world is the same on every visit.

---

## 8. Minerals, missions, robots
- **Mineral** (`data/resources.js`): `effect` is `glow, pulse, dual, rainbow` or `radiate`. `shape` is `spire, cube, shard, orb` or `coral`. For a planet of your own, add a new mineral.
- **What it needs** (same file): `hard: 1` to `4` is the drill level. `robot: 'diver'` means only that body can mine it. `blocked(res)` in `core/state.js` gives the reason in words, or an empty string.
- **Price** (`data/market.js`): what one full capsule pays. Every mineral in the game needs one.
- **Target** (`data/missions.js`): `stage: 3, need: { solite: 3 }, pay: 800`. All targets of one stage are given out together, and the next stage opens when they are done. Use `targets()`, `stage()` and `isOpen(m)` from `core/state.js`. A mineral belongs to one target only. Add new ones at the end, and never change an existing `id`: saves depend on it.
- **Robot body** (`data/robots.js`): `price`, plus the ability switches `hold` (minerals carried), `jet`, `shield`, `fins`, `heavy` (storms) and `light` (flashlight). In code ask `me().jet`, never `state.body === 'skylark'`: `me()` in `core/state.js` also covers the test Scout, which has every ability while `TEST_SCOUT` in `data/robots.js` is on.
- **A dark place:** return `get dark()` from the planet, 0 to 1. The flashlight then starts switched on and its beam shows in the air. `torch: 11` sets how bright it is there (9 is normal). `surface.lit` says if it is on, `surface.torch` is the lamp. Dim the planet's own light in `air` with `w.sun.intensity`, `w.hemi.intensity` and `w.scene.environmentIntensity`. The game resets them on the next planet.
- **Gear** (`data/gear.js`): levels of the drill and battery. `power('drill')` is the value now, `level('drill')` the level. `path` is the order the game suggests buying things in.
- **Hazards:** anything that hurts the robot must first ask `if (world.surface.guard())`. It returns true when the Warden's shield takes the hit.
- **Money:** add credits with `earn(n)`, hand capsules in with `handIn(id)`, show amounts with `fmt(n)`.
- **Changing a planet's gravity:** keep the old number as `seed`, or every mineral moves to a new spot.

## 9. Shared tools
| From | What |
|---|---|
| `core/util.js` | `V(x,y,z)`, `clamp`, `lerp`, `smooth(a, b, x)`, `ease`, `damp(value, target, speed, dt)`, `rng(seed)`, `noise2`, `fbm2`, `ridge2` (all about -1 to 1, ridge 0 to 1), `canvasTex`, `glowTex`, `Puffs` |
| `worlds/common.js` | `Motes` (snow, ash, dust), `Cover` (grass, stones), `Solids` (collisions), `strip` (leaves, fins), `tube` (bodies, trunks), `leaves`, `cutout`, `sway`, `swimMat`, `waterMat`, `depthMap`, `merge`, `hash2`, `clock` |
| `core/state.js` | Loose minerals and capsules. `partial` holds part-filled capsules on the transport ship and `store` those on the mothership, both as `{ mineral: how many }`. Always change them through `stow` and `bringAboard`. `slots()` is how many of the three places are used |
| `core/audio.js` | `audio.sfx('door')`: `move ok no door clunk pick scan ping done warp thud step fill splash boom rumble sizzle low`. Also `audio.tone(from, to, seconds, volume, type)`, `audio.hiss(seconds, volume, from, to)`, `audio.level('wind', volume, pitch)` |
| `models/holo.js` | `makeHolo(model, { size, color })` turns any model into a projector hologram |

## 10. Traps
Each of these has already caused a real bug.

1. **Shaders shared by mistake.** Three.js reuses a shader when two materials have the same `onBeforeCompile` text, even if the values inside differ. Set `material.customProgramCacheKey = () => 'unique-name'` whenever you patch a material with values that can differ. This once gave Karrun the forest's beach.
2. **One bad pixel blacks out the screen.** `pow()` of a negative number, or `normalize()` of a zero vector, makes an invalid colour that the glow pass spreads everywhere. Clamp first.
3. **Custom `ShaderMaterial` needs the depth lines.** Include `logdepthbuf_pars_vertex`, `logdepthbuf_vertex`, `logdepthbuf_pars_fragment` and `logdepthbuf_fragment`, each on its own line. Copy `models/holo.js`.
4. **Point lights are expensive, and adding one later makes the game stutter.** Create all of them in `build`, three at most on a planet, and move them.
5. **Nothing may be `new`-ed per object per frame** in large loops. Use one InstancedMesh and reuse matrices.
6. **Planets are thrown away when you leave.** Anything you add to `world.scene` must be in `extra`. Do not keep it anywhere else.
7. **Rooms are kept.** They are built once. Use `enter()` to refresh.
8. **`k.block` is not rotated.** Give it the footprint after turning.
9. **The ground curves.** `T.height(x, z)` already includes this. Never use your height function directly to place things.
10. **Water and the ship.** Give `floor` the water level, and make `canLand` false over water, or the ship lands on the sea bed.
11. **Old saves.** New fields in `state` need a default in `fresh()` or `defaults` in `state.js`.
12. **`input.eat('jump')` uses up the press.** Only call it where you act on it.
13. **Reused vectors.** Many functions write into one shared `V()` to save memory. If you keep a value in it and then call another function that uses the same one, your value is gone. This once made the asteroid's jets crawl. Give each use its own.
14. **`colors.site` is Arbora's coastline.** It puts a sea beside the landing zone. Leave it out on every other planet, and look at the landing zone from orbit: it must not sit in the sea.
15. **Capped lists fill from one side.** If you walk a grid and stop at a maximum, everything lands on the side you started from. Vespera's fungi all stood in the west until this was found. Raise the limit or shuffle first.
16. **The beacon is not always at 0, 0.** On planets with deposits it stands at `world.lz`. Measure from there, or with `world.away(position)`.
17. **Tall land needs tall neighbours.** A mountain of several kilometres on a smooth globe looks like a tower from orbit. Set the landing zone's lowest ground below the average (`Y0` in `data/ridge.js`), surround it with hills that shrink towards the horizon (`range` there, `hills` in `worlds/course.js`), and look at the whole descent.
18. **A sky dome must not be `transparent`.** Transparent things are drawn after the ground and would cover it. Use `blending: THREE.CustomBlending` with a negative `renderOrder` instead.

19. **Lamp shadows need plain depth.** The game draws with a logarithmic depth buffer. Three.js then writes the shadow of a `SpotLight` on one scale and compares it on another, so the lamp shades everything. `core/engine.js` fixes this at the top. Do not remove that line. Shadows of the sun never had the problem.
20. **Not every planet has a `biome`.** Selka has none. In `world.js` always write `this.biome?.hook?.()`.

21. **Never use fixed numbers for the ship.** There are two ships. Ask `world.spec` (from `models/craft.js`) for the door, cargo place, lamps and eyes, and `racks()` for how many capsules fit.
22. **The ship may be in the air while the robot is on foot.** Then `world.summon.on` is set. Check it before using the ship's position for anything.

### Add something to the save
Add it to `fresh()` in `core/state.js`. Imported files keep only what `fresh()` lists, and only when it is the same kind of thing (number, text, list), so check anything else you need in `clean()` beside it.

### Add a room to the space station
Write it like any other floor and add it to `data/rooms.js` with `where: 'station', on: 'station'`. `on` says whose elevator stops there. Big rooms return `big: true`; `hemi` and `key` set how bright the general light is. A room with no windows returns `shut: true`, so the station outside is not drawn.

Two rooms can be joined and walked between without a cut, as `dock` and `port` in `rooms/dock.js` do: `enter()` adds the other room's group, turned to face this one, `leave()` takes it away, and `crossDock` moves the robot and the camera over. `cam(c, t)` and a `z0` that changes with the door keep both inside.

### Add or change a room on the Hab Deck
The deck (`rooms/habdeck.js`) is one floor with a hallway and six rooms that all stand side by side. You walk through a door without a cut. To replace the empty sixth room, rewrite `rooms/hab/store.js`. To move or rename a room, edit the `doors` list.

A room file exports `build(deck, ctx)` and starts with `const k = new Chamber(deck, deck.spot)`. A `Chamber` is a `Kit` with a few differences:

| Thing | How |
|---|---|
| Axes | The room's own, always the same: door in the +Z wall at x 0, far wall at -Z. Inside it is normally 8 m wide (x), 9.2 m deep (z) and 3.5 m high. The deck turns the room for you |
| Another size | Give the door a `fit: { x0, x1, z0, z1 }` in `doors`. x0 and x1 are the side walls, z0 the far wall, z1 stays 4.6. Read it in the room as `k.fit`. The deck makes the walls, the camera and the collisions follow. The greenhouse does this. Keep 5 m between rooms in mind, and only the first room on each side can grow towards the elevator |
| Walls | `k.walls()`, or `k.walls({ far: () => k.windowWall({ round: [x, y, radius] }) })`, or `box: [x, y, width, height, corner]`. Only rooms on the left get a window |
| Things built into a wall | `k.walls({ holes: [[z, y, width, height, corner]] })` cuts openings in the left (-X) wall. There are 5 m of free space between rooms (`STEP` in `habdeck.js`), so build up to about 2 m deep behind it. See the sleeping pods in `guest.js` |
| Still things | `k.box`, `k.cyl` and so on as usual. `k.weld()` at the end joins everything still into a few draws |
| Moving things | Add them to `k.dyn`, or they will not move after `weld()` |
| No shadow | `k.soft(...)` is `k.box` without a shadow. Use it for ceilings and trims |
| Something to use | `k.point({ pos, r, label, action })`. Positions are turned for you. For `ctx.cine` do it yourself with `k.out(vector)` |
| Lamps | `k.light(x, y, z, colour, strength, reach)`, four at most. The ship has five lamps in all, and the deck moves them to the room you are in |
| Return | `Object.assign(k.weld(), { update(dt, t, near) { } })`. `near` is where the player stands in room axes, or `null` when out of the room |
| Extras | `floor(x, z)`, `resolve(p, was)`, `depth(p)` (0 to 1, how deep in oil), `leave()` |

A solid box with a height below 0 (`k.block(x, z, w, d, -.3)`) only stops a robot that stands lower than that. That is how the sides of the bath work. Do not use 0 to switch a box off: a walking robot dips a hair below the floor each frame. Use `-9`.

`ctx.act = { ... }` adds to the robot's pose while `walker.pose` is set, `walker.march` makes its legs walk, and `ctx.march(path)` walks it along a list of places.

### Money: always through core/trade.js
- `price(r)` is today's plain price, `hallPrice(r)` what the market hall pays, `market[r].price` the normal one. Show `price` or `hallPrice`, never the normal price.
- Take capsules away only with `sellOne`, `sellAll`, `fillDeal`, `withdraw` or `useOption`. They keep count of what was handed in, which targets need.
- `nextDay()` is the only thing that moves prices. `fair()` prices options from the same numbers (`WAVES`), so if you change how prices move, change both. Then run a few thousand days and check that no option returns more than it cost.
- The bank may only ever take minerals and credits. Never robots, ships or gear.

### High places (worlds/ledges.js)
`new Ledges(world, list)` with `{ x, z, r, top, foot }` gives flat places a robot can stand on, above the ground or under another ledge. Hook up `ground`, `resolve`, `cam`, `place` (from `minerals`) and `reachOnly` (from `update`). Karrun and Arbora use it, sizes are in `data/stacks.js`. The short jetpack lifts at least 17 m on any planet, so keep steps under 14 m. The ground itself cannot be a wall: a robot walks up any slope. `level(height, spots)` flattens a second landing place.

A resource with `fly: true` grows where only a jetpack gets you. The game then says so.

### A room with its own elevator only
Give it `on: 'its own id'` and `up: 'the room it belongs to'` in `data/rooms.js`, as the vault does. `toVault` and `fromVault` in `ship.js` show how to go there and back.

### Make a mineral from the gallery real
Give it to a planet (`res` in `planets.js`), take `soon: true` away in `resources.js`, and add a target in `missions.js`. Copperite is `hard: 5`, so it also needs a fifth drill level in `gear.js`. A completely new mineral needs a line in `resources.js`, `market.js` and `data/gallery.js` (`uses`). Its rarity and the height of its column follow from its price.

### Change the station
Sizes are in `models/station.js`. `keepOff(p, m)` pushes ships, cameras and spacewalkers out of what `PORTBOX`, `RACEBOX`, `CYL` and `RING` list, so change those together with the shapes. `PORT` is where the mothership's nose stops. The camera, traffic lanes (`models/traffic.js`) and race gates (`data/race.js`) must stay clear of it.

### Add a racing ship
1. A model with the same `userData` as `makeDart` in `models/dart.js`, and a cockpit like `dartcockpit.js`. 2. A line in `craft` in `models/craft.js` with `race: true`. 3. `ready: true` in `racers` in `data/race.js`. 4. `world/race.js` always flies `'dart'` today: pass the ship's id through `flyDart` and `fit`.

### Add a transport ship
1. `data/ships.js`: name, price, `bays`, `handling`, and `summon: true` if it can be called.
2. `models/NAME.js`: a function that builds it, nose to -Z, wheels on y = 0, with the same `userData` as `models/transport.js` or `models/petrel.js`. Keep it inside a circle of 8.5 m and under 5.5 m tall, or it will not fit the bay and the landing places. The round hatch for the bay's cylinder must be at x 0, z 0.9, about 4 m up.
3. `models/craft.js`: where everything is on it. The list at the top of that file explains each entry.
4. `models/fleet.js` and `order` in `rooms/hall.js`: where it stands in the market hall.
5. For another feel, add a setup to `data/handling.js`. Never change `original`.

## 11. Testing
Open the game with `#manual` at the end of the address. The clock stops, and `window.game` has `engine, state, ui, input, ship, world, step`. Use the browser console:

```js
game.start(); for (let i = 0; i < 90; i++) game.step(1 / 30);        // run 3 seconds
game.state.settings.unlock = true;                                   // Full access: everything open
game.engine.go('ship', { room: 'lounge' });                          // go to a floor
game.state.location = 'demo'; game.state.scanned = true;             // be at a planet
game.engine.go('world', { mode: 'bay' });                            // sit in the transport ship
game.engine.render();                                                // draw one picture
```

Step the clock after each `engine.go`, since it waits for game time. Do not `await` it in the console: nothing moves unless you step.

To skip the flight, wait for `game.world.mode` to be `'bay'`, then:

```js
game.ui.close(true); const w = game.world; w.inside = false; w.body.pos.set(0, 16, 0); w.body.vel.set(0, 0, 0); w.mode = 'manual';
```

Then press E to land.

## 12. Before you hand it over
**A floor**
- [ ] Arrive by elevator, walk every edge, and leave by elevator
- [ ] Nothing can be walked through, and no spot traps you
- [ ] Every menu can be left with both the last option and the cancel button
- [ ] Looks right in first and third person

**A planet**
- [ ] Sizes checked against the robot, standing next to each new thing (section 6)
- [ ] The rings, clear zones and budgets in section 7 are kept
- [ ] Look at it from orbit, during the descent, just above the ground, and on foot
- [ ] Visit another planet first, then this one, then another (trap 1)
- [ ] Autoland works, and landing in a bad place is refused with a message
- [ ] Every mineral can be reached, and there are at least 20
- [ ] Mine, load, fly up, dock, cross to the station, offload and check that the target fills up
- [ ] A round trip to the furthest site is possible on one battery
- [ ] Try it with Graphics set to Fast

**Both**
- [ ] No errors in the browser console
- [ ] Open the pause menu during every new sequence, leave, then Continue. Nothing is lost or stuck
- [ ] An older save still loads
- [ ] `node build.mjs` runs, and the single file plays
- [ ] `GAME.md` is updated
- [ ] Saved as a new version folder, with the old ones untouched
