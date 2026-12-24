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
| Part-filled capsules | Load any number of one mineral. A part-filled capsule takes one of the three places and can be topped up on any planet. On the mothership it waits on the shelf in the resource room, and the next minerals of that kind are added to it. Only full capsules go into the bays and to the station | `stow` and `bringAboard` in `js/core/state.js` |
| Storage bays on the mothership | 10 | `js/core/state.js` |
| Battery | 100%. Walking, running, mining and hazards use it | robots' `drain`, planet's `drain` |
| Recharge at the transport ship | Up to 60% | `SHIP_CHARGE` in `js/core/state.js` |
| Recharge in the repair cradle | Full | `js/rooms/repair.js` |
| Empty battery | You still move, slowly. No running, jumping or mining | `js/core/walker.js` |
| Damage | Lava, hard landings, standing too close to a charge. Fixed in the cradle | `state.damage` |
| Cutting vines | 3 swings a wall, about 0.25% battery each. Works with a full load or an empty battery. Vines grow back when you leave the planet | `js/worlds/jungle.js`, `js/world/surface.js` |
| Jets on the asteroid | 9.5 m/s, 24 with the run button, 5 on an empty battery. Any robot can use them there | `js/worlds/asteroid.js` |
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
| 6 | Wind world | Dunes, sandstorms, caves | Normal | Solite | Two small charges: the first exposes the mineral in a cave wall, the second blasts it to the floor | Planned |
| 7 | Tamaru | Thick jungle, winding paths, a waterfall | 9.8 | Florium | Cut through vines on the paths with a machete to reach four clearings | Built |
| 8 | Dinosaur world | Mountains, large animals | Not decided | Primordium | Under water in a shallow river | Planned |
| 9 | Ithra | An asteroid about 400 m across | 0.7 | Prismate | One easy patch on top. The rest needs jets: fly round to the far side, the underside with its crashed freighter, or down the glowing pit | Built |
| 10 | Vespera | Twilight basin of giant glowing fungi | 5.4 | Mycelite | It grows on top of the giant caps. Ride the cyan vents up, cross the living bridges, and keep off the vents when they turn red | Built |
| 11 | Solvane | Salt flats with a caustic tide | 8.2 | Halion | One open basin, three sealed under salt domes. Go in at low tide, blast the dome open and mine before the brine returns. The tide clock is on screen | Built |
| 12 | Veyra | Alpine lake and ski run, from Eric's Falcon Ridge | 9.8 | Cryonex | On the frozen lake. Time your crossings between avalanches | Built |
| 13 | Wonswrold | The Extreme Skiing resort, abandoned and falling apart | 9.8 | Aurelite, Fluvite, Emberite | Three deposits. Pick one per trip at the planet scanner. See below | Built |

A planet can have several minerals in different environments. Some should be hard to find in one place and common in another. Planet names are placeholders.

## Missions
Run in order. Three easy ones, then a station upgrade with two new robot bodies, then four more, then two more bodies. Missions 8 to 11 come after that.

| # | Title | Planet | Bring |
|---|---|---|---|
| 1 | First light | Selka | 3 lumenite |
| 2 | Red harvest | Karrun | 3 ferrox |
| 3 | Deep green | Arbora | 2 verdanite, 1 corallite |
| 4 | Under the ice | Nerith | 3 glacite |
| 5 | Fire line | Ashkar | 3 pyrosite |
| 6 | Overgrown | Tamaru | 3 florium |
| 7 | Loose rock | Ithra | 3 prismate |
| 8 | Spore tide | Vespera | 3 mycelite |
| 9 | Salt tide | Solvane | 3 halion |
| 10 | White silence | Veyra | 3 cryonex |
| 11 | Last season | Wonswrold | 1 aurelite, 1 fluvite, 1 emberite |

For testing: Menu, Settings, **Full access** opens every built planet and all robots, skips the scan, and lets each planet use its own mission.

### Veyra
Glasswater is the frozen lake halfway down Falcon Ridge. Land on the flat ice near the beacon. The closest mineral field lies by the old lift. For the others, watch the two avalanche lanes between the orange poles: wait for the cloud to pass, or walk round the end of the lane. The moving snow pushes you downhill. It does no damage and never costs cargo.

The summit, ice pass, gondolas and two villages are scenery for the flight down. There are 28 deposits across four sites, and any robot body can do this mission.

### Wonswrold
The whole course from Eric's Extreme Skiing, at full size: 7.8 km long and 6.3 km from top to bottom. Every one of the 210 houses stands where it stood, with its own size and colours, but worn down: sagging or open roofs, broken balconies, dark or boarded windows, deep snow. The lifts have stopped, and the signs, flags and finish banners lie in the snow.

**One deposit per trip.** Scan the planet, then choose at the planet scanner, the platform in front of the projector table. Every place holds enough for three full capsules. The landing beacon moves to that place and only that mineral can be mined until you choose again.

| Deposit | Mineral | Where | How |
|---|---|---|---|
| The arch | Aurelite | On the shelf just above the ZERMATT arch | In the open, around two fallen houses |
| Glasswater lake | Fluvite | The lake halfway down | Set a charge on the ice, dive, and swim back to the hole |
| Frozen river | Fluvite | At Wind Shelf, further down | The same. The lake and the river are the only places to blast |
| Finish line | Emberite | Below the finish | Walk between the houses. Walls are solid |

**Flying.** The ship can go anywhere over the mountain. Low down it follows the slope by itself, so you can fly the course from top to bottom. Hold Faster to go at 230 m/s, about half a minute for the full run. You can fly under the arch, but not through the ice tunnel. Land on any open, level snow.

**The setting.** The course is one slope in a high mountain range. The finish lies in a valley 2.4 km below the average ground and the summit about 4 km above it, with peaks of all sizes around.

**Avalanches** come down the mountains on both sides all the time. They stop at the ice cliffs and never touch you.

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

**Bay doors.** They open by themselves when you fly up to them, and stay open once you are in, whether you flew in as the robot or in the transport ship. Close or open them at the transport bay panel. The transport ship closes them behind it when it leaves, and the mothership closes them before a jump.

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
| Mine, or cut vines (hold) | F | ZR |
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
- A few moments go back one step: swimming, or flying on jets round the asteroid, returns to the landed ship, a spacewalk to its airlock, and warp to the last place you stood in the control room.
- **Main menu** saves first, then leaves.
- Saves live in the browser on that computer. The browser version and the offline file keep separate saves.

## Next up
**Planned planets:** 6 (wind) and 8 (dinosaur) in the table above.

**Ideas for later** (from Eric, not built):
- **A bigger ship.** Earn a new ship with more storage containers for minerals. Open questions: is it a new transport ship (more capsules per trip), a new mothership (more bays), or both? Which mission earns it?
- **A mining drone** that helps with the mining. Open questions: does it follow you or work a site alone? Does it use your battery or its own?

**Rare minerals in several places** (Eric's idea, December 2026). Some planets could hold a single piece of a very rare mineral, so one capsule has to be filled across several planets. Part-filled capsules already work. If rare minerals are spread around like this, some planets will need new targets and new landing environments of their own.

**More deposits on older planets** (Eric's plan). Give most planets two or three minerals, with some that need a robot or tool you earn later, so there is a reason to go back. The planet scanner is ready for this.

**Missing abilities:** Skylark's jetpack, Warden's shielding.

**Not decided:** final title, planet names, which robot suits which planet, dinosaur world gravity.

## Decisions already made
- Built with Three.js so it runs in a browser. No downloaded models or textures: everything is made in code.
- No money or shop.
- Each version lives in its own folder (`v1`, `v2`, ...). Older versions are never overwritten.
- The camera never tilts sideways.
- Menus appear on the ship's real screens wherever there is one.
- Autopilot is always a choice, and can be switched off mid-flight.
