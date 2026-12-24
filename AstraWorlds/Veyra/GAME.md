# Far Haul: the game

Working title. This file says what the game is, what is built and what is planned. `KNOWLEDGE_BASE.md` says how it is built and how to add to it.

## The idea
You are a robot living on a mothership. You take on missions, fly down to planets in a small transport ship, collect rare minerals on foot, and haul them back to a space station. There is no money. The reason to go out is always the next mission, and finishing missions earns you better equipment.

What it should feel like:
- One continuous trip. You walk to the transport ship, sit in the cockpit, launch, descend, land and step out, with no loading screen in between.
- Every planet is its own place, with its own gravity, sky, hazard and way of reaching the mineral.
- The ship is solid and mechanical: real screens, working doors, an elevator you ride inside.
- Easy to pick up. Prompts always show the button on the player's own controller.

## One mission, start to finish
1. **Control room:** use the helm to set course for a planet, then scan it. The scan marks the landing zone.
2. **Repair room (optional):** recharge, repair, or change robot body.
3. **Transport bay:** board the transport ship and run the launch checklist.
4. **Flight down:** autopilot or by hand. You can switch between them at any point.
5. **Landing:** autoland at the beacon, or land anywhere safe.
6. **On foot:** scan, find the mineral, mine it. Four of the same mineral fill one capsule. Load it on the side of the ship.
7. **Flight up:** the ship holds three capsules. Loose minerals stay with the robot.
8. **Transport bay, then resource room:** unload with the cargo lift, then process capsules into the ten bays.
9. **Space station:** set course, dock (autopilot or by hand), and unload the bays. This completes the mission.

## Rules
| Thing | Value | Where |
|---|---|---|
| Minerals a robot carries | 4, one kind at a time | `CARRY` in `js/core/state.js` |
| Capsules on the transport ship | 3 | `js/world/surface.js` |
| Storage bays on the mothership | 10 | `js/core/state.js` |
| Battery | 100%. Walking, running, mining and hazards use it | robots' `drain`, planet's `drain` |
| Recharge at the transport ship | Up to 60% | `SHIP_CHARGE` in `js/core/state.js` |
| Recharge in the repair cradle | Full | `js/rooms/repair.js` |
| Empty battery | You still move, slowly. No running, jumping or mining | `js/core/walker.js` |
| Damage | Lava, hard landings, standing too close to a charge. Fixed in the cradle | `state.damage` |
| Charge safe distance | 8.5 m | `BLAST` in `js/worlds/charges.js` |

The battery gauge is on screen at all times.

## Planets
| # | Name | What it is | Gravity | Mineral | How you get it | Status |
|---|---|---|---|---|---|---|
| 1 | Selka | Cratered moon | 1.6 | Lumenite | In the open | Built |
| 2 | Karrun | Red desert | 6.4 | Ferrox | In the open | Built |
| 3 | Arbora | Redwood forest and tropical beach | 9.8 | Verdanite, Corallite | Verdanite hides under the trees, corallite is easy to find on the beach | Built |
| 4 | Nerith | Frozen sea | 9.8 | Glacite | Blast a hole in the ice, dive in, mine the sea floor | Built |
| 5 | Ashkar | Volcano, lava rivers | 13.7 | Pyrosite | Cross the rivers on rock bridges | Built |
| 6 | Veyra | Glasswater and Falcon Ridge | 9.8 | Cryonex | Time the crossings between avalanches | Built |
| 7 | Wind world | Dunes, sandstorms, caves | Normal | Solite | Two small charges: the first exposes the mineral in a cave wall, the second blasts it to the floor | Planned |
| 8 | Jungle world | Vines and different animals | Normal | Florium | Cut a path to a clearing with a machete | Planned |
| 9 | Dinosaur world | Mountains, large animals | Not decided | Primordium | Under water in a shallow river | Planned |
| 10 | Asteroid | A few hundred metres across | Very low | Prismate | Not decided | Planned |

A planet can have several minerals in different environments. Some should be hard to find in one place and common in another. Planet names are placeholders.

## Missions
Run in order. Three easy ones, then a station upgrade with two new robot bodies, then four more, then two more bodies.

| # | Title | Planet | Bring |
|---|---|---|---|
| 1 | First light | Selka | 3 lumenite |
| 2 | Red harvest | Karrun | 3 ferrox |
| 3 | Deep green | Arbora | 2 verdanite, 1 corallite |
| 4 | Under the ice | Nerith | 3 glacite |
| 5 | Fire line | Ashkar | 3 pyrosite |
| 6 | White silence | Veyra | 3 cryonex |

For testing: Menu, Settings, **Full access** opens every built planet and all robots, skips the scan, and lets each planet use its own mission.

### Veyra
Glasswater is the frozen lake halfway down Falcon Ridge. Land on the flat ice near the beacon. The closest mineral field lies uphill by the old lift. Take four crystals to the cargo port on the side of the transport to fill a capsule. For the remaining loads, watch the avalanche lanes between the orange poles. Wait for the cloud to pass or walk around the end of the lane. The moving snow pushes you downhill. It cannot destroy the cargo.

The summit, ice pass, gondolas and two villages are scenery for the descent. The robot explores the area around the lake using the usual movement and mining controls. There are 28 deposits across four sites. Any existing robot body can complete this mission.

## Robot bodies
| Body | Unlocks after | Good for | Built so far |
|---|---|---|---|
| Scout | Start | All-round | Yes |
| Hauler | Mission 3 | Heavy gravity. Best on Ashkar | Yes |
| Diver | Mission 3 | Swims fast. Best on Nerith | Yes |
| Skylark | Mission 7 | Jetpack | Looks only, no jetpack yet |
| Warden | Mission 7 | Heat and radiation shielding, grip | Looks only, no shielding yet |

The final pairing of robots and planets is still to be decided.

## The mothership
Control room (helm, planet projector), transport bay, resource room (ten mineral bays), repair room, observatory (telescope), and four airlocks for going outside: front top, left, right and rear bottom. The projector shows the planet below, or the space station when docked. An elevator links every room.

## Controls
All of these can be changed in the game: Menu, Controls.

| Action | Keyboard | Controller |
|---|---|---|
| Move, look | W A S D, mouse | Left stick, right stick |
| Use, confirm | E | A |
| Cancel, autopilot off | Q | B |
| Jump | Space | B |
| Scan | R | X |
| First or third person | V | Y |
| Mine (hold) | F | ZR |
| Run (hold) | Shift | ZL |
| Place a charge, then set it off | G | L |
| Fly up, down | Space, C | ZR, ZL |
| Faster (hold) | T | R |
| Menu (works everywhere), controls screen | M or Esc, H | +, − |

The controller hums in the elevator and at warp, and jolts on landing, docking, blasts and burns.

## Saving and the menus
- The menu button opens the pause menu over anything: walking, flying, cockpit screens, the elevator, warp, docking. Time stops while it is open.
- **Save game** keeps up to three saves in slots. **Load game** opens one. Settings and buttons are not changed by loading.
- The game also saves by itself every 20 seconds, when you leave and when the page closes. **Continue** puts you back where you were: same room, same spot on a planet, or same place in the air.
- A few moments go back one step: swimming returns to the landed ship, a spacewalk to its airlock, and warp to the last place you stood in the control room.
- **Main menu** saves first, then leaves.
- Saves live in the browser on that computer. The browser version and the offline file keep separate saves.

## Next up
**Planned planets:** 7 to 10 in the table above.

**Ideas for later** (from Eric, not built):
- **A bigger ship.** Earn a new ship with more storage containers for minerals. Open questions: is it a new transport ship (more capsules per trip), a new mothership (more bays), or both? Which mission earns it?
- **A mining drone** that helps with the mining. Open questions: does it follow you or work a site alone? Does it use your battery or its own?

**Missing abilities:** Skylark's jetpack, Warden's shielding.

**Not decided:** final title, planet names, which robot suits which planet, dinosaur world gravity, how the asteroid is mined.

## Decisions already made
- Built with Three.js so it runs in a browser. No downloaded models or textures: everything is made in code.
- No money or shop.
- Each version lives in its own folder (`v1`, `v2`, ...). Older versions are never overwritten.
- The camera never tilts sideways.
- Menus appear on the ship's real screens wherever there is one.
- Autopilot is always a choice, and can be switched off mid-flight.
