# Far Haul: the game

Working title. This file says what the game is, what is built and what is planned. `KNOWLEDGE_BASE.md` says how it is built and how to add to it.

## The idea
You are a robot living on a mothership. You fly down to planets in a small transport ship, mine as much as you like, and sell it at a space station. The credits buy better robots and better gear, and better gear reaches rarer minerals that pay much more. The station gives you targets, a few planets at a time, and that is how you learn where to go. Nothing is locked, and you can go back to the same planet as often as you want. The last and richest mineral is Pyrosite on Ashkar.

What it should feel like:
- One continuous trip. You walk to the transport ship, sit in the cockpit, launch, descend, land and step out, with no loading screen in between.
- Every planet is its own place, with its own gravity, sky, hazard and way of reaching the mineral.
- The ship is solid and mechanical: real screens, working doors, an elevator you ride inside.
- Easy to pick up. Prompts always show the button on the player's own controller.

## One trip, start to finish
1. **Control room:** use the helm to set course for a planet, then scan it. The list of planets shows what each mineral pays and what gear you are missing.
2. **Repair room (optional):** recharge, repair, or change robot body.
3. **Transport bay** (first in the elevator): board the transport ship and run the launch checklist. The view stays straight ahead the whole time.
4. **Flight down:** autopilot or by hand. You can switch between them at any point.
5. **Landing:** autoland at the beacon, or land anywhere safe. The view button goes from the cockpit to outside to **straight down**, for tight places. In that view a ring shows where the ship will stand: green is a good place, amber is tight, uneven or close to minerals, red means you may not land there. Anything tall above the ship is cut away, so trees do not block the view.
6. **On foot:** scan, find the mineral, mine it. Four of the same mineral fill one capsule. Load it on the side of the ship.
7. **Flight up:** the ship holds three capsules. Make as many trips as you like. Minerals grow back between trips.
8. **Transport bay, then resource room:** unload with the cargo lift, then process capsules into the ten bays.
9. **Space station:** set course and dock. Take the elevator to the **docking bay**, open the door and walk across. At the console halfway down the hallway you choose: send everything to the market hall, sell it on the spot, or store it at the bank. Watch it go through the wash. Your targets are filled first.
10. **Sell and spend:** the market hall pays best, above all for package deals. Robots and equipment are across the hall.

The two lines at the top left show your targets, the next upgrade worth saving for, and what to do now.

## Rules
| Thing | Value | Where |
|---|---|---|
| Minerals a robot carries | 4, one kind at a time. The Hauler carries 8 | `CARRY` in `js/core/state.js`, `hold` in `js/data/robots.js` |
| Capsules on the transport ship | Lifter 3, Petrel 6 | `bays` in `js/data/ships.js` |
| Part-filled capsules | Load any number of one mineral. A part-filled capsule takes one of the three places and can be topped up on any planet. On the mothership it waits on the shelf in the resource room, and the next minerals of that kind are added to it. Only full capsules go into the bays and to the station | `stow` and `bringAboard` in `js/core/state.js` |
| Storage bays on the mothership | 10 | `js/core/state.js` |
| Battery | 100%. Walking, running, mining and hazards use it | robots' `drain`, planet's `drain` |
| Recharge at the transport ship | Up to 60% | `SHIP_CHARGE` in `js/core/state.js` |
| Recharge in the repair cradle | Full | `js/rooms/repair.js` |
| Empty battery | You still move, slowly. No running, jumping or mining | `js/core/walker.js` |
| Jetpack (Skylark) | Hold jump in the air. About 3 seconds of fuel, 20 m up at most. It refills on the ground in about a second | `js/core/walker.js` |
| Shield (Warden) | Lava, brine and spore blasts do no damage. The battery pays for it, and an empty battery means no shield | `guard` in `js/world/surface.js` |
| Damage | Lava, hard landings, standing too close to a charge. Fixed in the cradle | `state.damage` |
| Cutting vines | 3 swings a wall, about 0.25% battery each. Works with a full load or an empty battery. Vines grow back when you leave the planet | `js/worlds/jungle.js`, `js/world/surface.js` |
| Jets on the asteroid | 9.5 m/s, 24 with the run button, 5 on an empty battery. Any robot can use them there | `js/worlds/asteroid.js` |
| Charge safe distance | 8.5 m | `BLAST` in `js/worlds/charges.js` |

The battery gauge is on screen at all times.

## Planets
| Name | What it is | Gravity | Mineral | How you get it | Gear | Status |
|---|---|---|---|---|---|---|
| Wonswrold | The Extreme Skiing resort, abandoned. **The game starts here** | 9.8 | Aurelite, Fluvite, Emberite | Four landing sites. See below | None | Built |
| Selka | Cratered moon | 1.6 | Lumenite, Noctalune | In the open. Noctalune at the bottom of the dark crater | None. Drill 4 and Skylark for Noctalune | Built |
| Karrun | Red desert | 2.6 | Ferrox, Tessalt | In the open. Tessalt on top of the tall stones | None. Skylark for Tessalt | Built |
| Arbora | Redwood forest and tropical beach | 7 | Verdanite, Corallite, Vireline | Verdanite hides under the trees, corallite is easy to find on the beach. Vireline high in the four giants | Drill 2. Skylark for Vireline | Built |
| Nerith | Frozen sea | 2.5 | Glacite | Blast a hole in the ice, dive in, mine the sea floor | Drill 2, Diver | Built |
| Samun | Dunes, sandstorms, caves | 3.2 | Solite | Inside four caves. The first charge opens the cracked wall, the second knocks the crystals to the floor | Drill 2 | Built |
| Tamaru | Thick jungle, winding paths, a waterfall | 5 | Florium | Cut through vines on the paths with a machete to reach four clearings | Drill 3 | Built |
| Ithra | An asteroid about 400 m across | 0.7 | Prismate | One easy patch on top. The rest needs jets: the far side, the underside with its crashed freighter, or down the glowing pit | Drill 3 | Built |
| Morvane | A dead moon. You land at the bottom of a basin 330 m deep | 1.1 | Umbrite | Walk and fly through dark caves with a flashlight. The crystals are black until the light falls on them | Drill 3, Skylark | Built |
| Vespera | Twilight basin of giant glowing fungi | 3.5 | Mycelite | It grows on top of the giant caps. Fly up, or ride the cyan vents. Keep off the red ones | Drill 3, Skylark | Built |
| Nimbara | Gas planet with rings. No ground at all, storms and dragons | 9 | Fulgurite | The ship hovers in a box in the sky. Fly out on the extended jetpack and mine crystals inside the clouds | Drill 3, Skylark, extended jetpack, Petrel | Built |
| Pangora | River valley with herds of giant animals | 11 | Primordium | On the bed of the river, about 1.1 m deep. Wade in | Drill 4, Diver | Built |
| Solvane | Salt flats with a caustic tide | 5 | Halion | One open basin, three sealed under salt domes. Blast the domes open. The tide clock is on screen | Drill 4, Warden | Built |
| Ashkar | Volcano, lava rivers | 13.7 | Pyrosite, and nothing else. It grows nowhere else either | Cross the rivers on rock bridges, or wade through the lava behind the Warden's shield | Drill 4, Warden | Built |

Veyra was taken out in version 12. Its code is still in `v11`.

A planet can have several minerals in different environments. Some should be hard to find in one place and common in another. Planet names are placeholders.

### Samun, the wind world
Dunes up to 20 m high and a wind that always blows the same way. Every minute or so a wall of sand comes over the horizon. For half a minute you can see about 25 m, the battery drains faster, and light robots get pushed downwind. The Hauler is heavy enough to ignore it, and caves are shelter for everyone. The storm clock is on screen.

Four caves, 90 to 220 m out. Also here: a sandstone bridge 70 m high, old wind towers whose blades still turn, tall grazers with a sail on their back, kite animals that hang in the wind, and round tumblers that roll with it.

### Pangora, the dinosaur world
A valley between mountains with a wide, shallow river. The animals are invented: Towernecks (26 m, they drink from the river), Crestbacks, Domebacks, one Ridgejaw that keeps to itself, and Skitters that run from you. None of them hurt you. They stop when you stand in their way, the ground shakes when a big one passes, and you can walk under a Towerneck. There is a 60 m skeleton on the bank and a nest with eggs.

The river slows every robot but the Diver.

### Morvane, the dead moon
Nothing lives here. A steep hole 330 m deep opens in a grey plain, and the only place to land is the flat floor at the bottom. The sun reaches one side of the upper wall and nothing else. The ship's lights come on as it goes over the rim and stay on while it is parked. There is a little light on the basin floor and none in the caves.

Umbrite looks like black rock until the flashlight falls on it, then it flashes blue. 27 crystals in five rooms, all within one battery if you do one cave at a time. A pair of orange lamps marks each way in:

| Cave | Way in | What is inside |
|---|---|---|
| Left | A wide opening at floor level | An entrance hall that splits. A small room up on the right (4 crystals) and a large one lower down (7) |
| Right | A narrow opening at floor level | A winding way down to a room 22 m below the floor (4). High in its wall is a hole, reached by jetpack, to another room (5) |
| Behind the ship | A hole 24 m up in the wall, by jetpack | A short tunnel, then a drop into the largest room (7). A low tunnel leads from there back to the basin floor, so you can also go in that way on foot |

Also here: a crashed probe with a lamp that still blinks, and small moonquakes that shake dust from the cave roof. They are harmless.

### Nimbara, the gas planet
There is nowhere to land, but the ship can stop and hover **anywhere**: press the use button while flying, and its ring engines hold it still. Then open the door and fly out. Four glowing boxes mark handy places near the crystal clouds. The scan button sends the autopilot to the nearest one, and the cockpit menu to any of them. Only a ship that can hover may go there, so you need the Petrel. Out of the door you fly freely, as long as the battery lasts. Crystals can be mined from about 11 m away, because you are flying (on foot it is about 4 m). Hold the call button and the ship comes to hover beside you anywhere. If the battery runs out, it comes by itself.

| Cloud | Nearest box | Crystals | Watch out for |
|---|---|---|---|
| The quiet cloud | Box 1 | 6 | Nothing. Start here |
| The thundercloud | Box 2 | 8 | Lightning about every 22 seconds |
| The dragons' tower | Box 3 | 8 | Dragons |
| The deep cloud | Box 4 | 8 | Lightning about every 15 seconds |

**Lightning.** Inside a storm cloud a clock on screen counts down. The cloud flickers during the last four seconds. A strike does 14 damage and cuts your jets for a moment. The Warden's shield (and the test Scout's) takes it.

**Dragons.** Two big ones, about 44 m long, circle the towers and breathe fire. They come past to look at you now and then. Standing in the flames hurts, 13 a second, but they never chase you, and you can always fly out. The third is a young one that follows you about, squeaks and puffs smoke. It is harmless.

Also here: rings across the sky, a sea of cloud below, distant storms that flash, and drifting gas bells you can bounce off.

If you own the Petrel (or Full access is on) and arrive in the Lifter, the Petrel takes over by itself, as long as your capsules fit.

## Credits, gear, targets and the bank
**A mineral cannot be mined without the right gear.** Every mineral has a hardness (the drill level it needs), and some also need one particular robot. The rarest three also have few pieces on each landing. All others always have enough to fill the ship.

| Tier | Minerals | One capsule pays | You need |
|---|---|---|---|
| 1 | Lumenite, Ferrox, Aurelite, Fluvite, Emberite | 60 to 110 | Nothing |
| 1 | Tessalt | 40, but the target and one package deal pay well | The Skylark, to get up there |
| 2 | Verdanite, Corallite, Solite, Glacite | 170 to 280 | Drill 2, and the Diver for Glacite |
| 2 | Vireline | 400 | Drill 2 and the Skylark |
| 3 | Florium, Prismate, Umbrite, Mycelite | 520 to 850 | Drill 3, and the Skylark for Umbrite and Mycelite |
| 3 and a half | Fulgurite | 1,250 | Drill 3, the Skylark, the extended jetpack and the Petrel |
| 4 | Halion, Primordium, Noctalune, Pyrosite | 1,700, 2,400, 2,900 and 4,000 | Drill 4, and the Warden. Primordium needs the Diver instead, Noctalune the Skylark |

| To buy | Credits |
|---|---|
| Drill level 2, 3, 4 | 500, 3,500, 14,000. Each level also cuts faster |
| Jetpack level 2, the extended one | 6,000. Eight seconds of lift instead of three, and free flight where there is no ground |
| Battery level 2, 3 | 800, 5,000 |
| Diver, Hauler, Skylark, Warden | 1,000, 2,500, 5,000, 12,000 |
| Petrel, the six-capsule ship | 8,000 |

### Targets
The station asks for minerals in eight steps (`js/data/missions.js`). When everything in a step is handed in, the next step is given out. Nothing is locked: go anywhere you like, and capsules you sold before a planet became a target count when it does.

| Step | Targets | What you need |
|---|---|---|
| 1 | Wonswrold: Aurelite, Fluvite, Emberite | Nothing |
| 2 | Selka, Karrun | Nothing |
| 3 | Arbora, Samun, Nerith | Drill 2, the Diver for Nerith |
| 4 | Tamaru, Ithra, Morvane | Drill 3, the Skylark for Morvane |
| 5 | **Back to Arbora** for Vireline, and Vespera | Skylark |
| 6 | **Back to Karrun** for Tessalt, and Nimbara | Skylark, and for Nimbara the extended jetpack and the Petrel |
| 7 | Pangora, Solvane | Drill 4, Diver, Warden |
| 8 | **Back to Selka** for Noctalune, and Ashkar | Drill 4, Skylark, Warden |

A pretend player who only follows the targets and sells everything finishes in 19 to 21 trips, of which 4 to 6 are only for money.

### Second landing places
| Planet | Place | How it works |
|---|---|---|
| Arbora | The old giants | Four redwoods 130 m tall. Shelves grow up their trunks about 9.5 m apart. Fly from shelf to shelf; Vireline is on the top one, 37 m up |
| Karrun | The tall stones | Sandstone stacks up to 44 m high. Tessalt grows on three of them, 25 to 27 m up. The low ones are steps |
| Selka | The dark crater | 44 m deep, and the sun has never reached the bottom. Noctalune glows while you look away and goes dark when you look at it. The flashlight finds it. 14 pieces on each landing |

You choose the place at the planet scanner or from the cockpit after landing. The short jetpack is enough for all of them.

### Selling
| Where | What for |
|---|---|
| **Docking bay** | Quick sale at the plain price, paid at the scanner |
| **Market hall** | The place to sell. Pays half as much again for the wanted mineral, and has three package deals a day. *Sell everything* uses the deals first, then sells the rest. Minerals cannot be bought here |
| **Bank** | Storage, loans, charges, options |
| Black market | Not built yet |

**Market days.** One day passes for every trip, when you dock after having landed somewhere. Waiting or docking twice changes nothing. Each day every price takes a random step and drifts back towards normal. It never goes more than 20% below normal or 45% above, so selling the simple way is always fine. News can push a price. Each capsule of the same mineral sold in one day lowers its price by 3%, never below 60%.

### The bank
A long hall of pale stone and green marble with a vaulted ceiling, tall windows down both sides and high counters. Twelve desks: eight have a robot teller, four are closed and empty. At the far end Magnus, the head banker, sits at a raised desk, with an elevator to the vault on each side. Any teller can do everything. Each desk has a small screen that always shows the first page, the same one that opens large and flat when you step up. Your robot and the teller stay in the picture beside it.

- **Storage.** The first five capsules are free, the rest cost 1% of their value a day. Take some out and they wait in the docking bay, where the console loads them onto your ship. Or send them straight to the market hall. Whatever you leave lying at the station when you fly off goes into storage.
- **Loans.** Up to 60% of the value of what you stored, 3% interest a day. You cannot take out minerals that back a loan.
- **Charges.** Interest and storage add up until you pay at a desk. After three days unpaid the bank takes your credits, and then sells stored minerals, cheapest first. It never takes robots, ships or gear, and you can never end up in debt with nothing left.
- **Options.** Each is for five capsules and lasts two or four days. *Right to sell* wins when the price falls, *right to buy* when it rises. Use it for the difference in credits, or really sell or buy the capsules, or sell it back. You can also sell the bank an option on minerals you stored. You can have two open at first and up to eight later. The price of an option is worked out from the same rules that move the market, plus 10% for the bank, so over time options lose a little (tested over 6,000 days), but a good guess pays.
- **The vault.** What you have stored stands on shelves behind glass. At the end is a **round door with three empty places**: the three pieces of Copperite go there, and it opens part two of the game. Neither is built yet.

For testing, both under Menu, Settings:
- **Test Scout** (on by default for now): the Scout has every other robot's abilities: jetpack, flashlight, shield, deep water, eight minerals, and storms do not push it. It can mine everything its drill can cut. To take this out of the game for good, set `TEST_SCOUT` to `false` in `js/data/robots.js`. That is the only change needed.
- **Ship:** swaps between the Lifter and the Petrel at any time, without buying. You carry on in the same place. To take the line out of the game, set `TEST_SHIPS` to `false` in `js/data/ships.js`.
- **Flight handling:** Automatic (each ship has its own), Original or New, on whichever ship you fly.
- **Full access:** opens every planet, robot, ship and drill, and skips the scan.

### Wonswrold
The whole course from Eric's Extreme Skiing, at full size: 7.8 km long and 6.3 km from top to bottom. Every one of the 210 houses stands where it stood, with its own size and colours, but worn down: sagging or open roofs, broken balconies, dark or boarded windows, deep snow. The lifts have stopped, and the signs, flags and finish banners lie in the snow.

**All three minerals in one trip.** Choose at the planet scanner where to land first. Every site holds enough for three full capsules. From the cockpit, after landing, pick another site and the autopilot flies you there.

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
| Body | Price | Ability | Needed for |
|---|---|---|---|
| Scout | Yours from the start | All-round | |
| Diver | 1,000 | Swims twice as fast, wades without slowing down, mines under water | Glacite, Primordium |
| Hauler | 2,500 | Carries eight minerals. Slow, and too heavy for a sandstorm to push | Not needed anywhere, but it makes Samun easier |
| Skylark | 5,000 | Jetpack and flashlight (L, or R on a controller) | Umbrite, Mycelite, Fulgurite |
| Warden | 12,000 | Shield against lava, brine and spores | Halion, Pyrosite |

Buy them in the market hall. The ones you own wait in the repair room, where you change between them.

## Transport ships
| Ship | Price | Capsules | Handling | Extra |
|---|---|---|---|---|
| Lifter | Yours from the start | 3, on the right side | Original | |
| Petrel | 8,000 | 6, in a turning drum at the tail | New | Comes when you call it. It can hover, which Nimbara needs. Glass nose, two ring engines that tilt, its own cockpit with a see-through flight display |

The Petrel is 14.3 m long and 10.5 m wide, the Lifter 14.1 by 8.8, so both fit the bay and every landing place. Buy it on the first pad on the left in the market hall. Change ships there or at the transport bay panel. The one you leave waits at the station.

**Calling the ship.** On foot, hold B (left stick press on a controller) for half a second. The ship takes off by itself, clears anything tall on the way, and lands at the nearest safe place with its door towards you. It tells you how far away that is, or why it cannot come.

**Handling.** There are two setups in `js/data/handling.js`. *Original* is exactly how the ship flew up to version 15 and must never be changed. *New* goes where the nose points instead of sliding, brakes hard, leans into turns and lands softly. Measured from 85 m/s: it stops in 71 m (original 188 m), and a second after a quarter turn it has stopped sliding (original: still 74 degrees off). The autopilot is the same for both.

## The space station
About 8.1 km from top to bottom, 30 times the length of the mothership. It has two openings: the **port**, 420 m wide, where the mothership docks inside, and the **race bay** round the corner. When you leave, the mothership backs out first.

The station has its own elevator, at the far end of its docking hallway. It goes to:

**Docking bay.** Your ship's docking bay and the station's hallway are joined by a gangway. Open or close the door at the console on either side. One belt runs behind glass through both rooms. Capsules go through foam, brushes, rinse, dryer and scanner, then down into the station. Send them to the market hall, sell them on the spot, or store them at the bank. Minerals you took out of the bank are loaded here too. Leaving early is safe: whatever is still on the belt is finished at once. Lumo is the only robot who works here.

**Market hall.** 150 m long, 150 m wide and 40 m high, open to space behind a field of light. On the left are the robot shop and the equipment bench, on the right the trade counter with the board of today's prices and the package deals. Six ships are parked in the middle: the Petrel and the Lifter, which you can fly, and Halo, Ox, Heron and Mole on display. Sixteen station robots of nine different kinds walk around. You can talk to all of them, and some give useful tips.

**Mineral gallery.** A round hall under a glass dome, with one glass column for every mineral, from common to rare, clockwise from the elevator. The rarer it is, the less stands in the column. Each console says what the mineral is for, which planet it comes from, and its rarity from 1 to 100, worked out from what a capsule is worth. Copperite is on no planet yet. The other three came to planets in version 23:

| Mineral | Rarity | Worth |
|---|---|---|
| Tessalt, a building stone | 1, common | 40 |
| Vireline, a crystal that grows in threads | 46, rare | 400 |
| Noctalune, glows when nobody looks | 84, extremely rare | 2,900 |
| **Copperite**, glowing living copper, in the middle of the hall | 100, the rarest of all | 6,500 |

**Race bay.** As big as the market hall. The Dart stands on the launch rail and is free to fly. Wasp, Manta and Comet are in the workshop.

## The Dart
Climb in, start the engines, and the start lights count down before the rail throws you out of the station. It does 1,050 m/s, or 2,400 with boost held (the transport ships stop at 1,900). Fourteen gates make a lap round the whole station. Gate 1, just outside, starts and stops the clock: gold is under 0:48, silver 1:06, bronze 1:30. The best lap is saved. You can also ignore the gates and just fly. Use sends the Dart home by itself from anywhere, or fly into the opening yourself. Its handling is its own setup (`racer` in `js/data/handling.js`), so the transport ships are not affected.

## The mothership
Control room (helm, planet projector), docking bay, transport bay, resource room (ten mineral bays), repair room, Hab Deck (six rooms), observatory (telescope), and four airlocks for going outside: front top, left, right and rear bottom. The projector shows the planet below, or the space station when docked. An elevator links every room.

**Bay doors.** They open by themselves when you fly up to them, and stay open once you are in, whether you flew in as the robot or in the transport ship. Close or open them at the transport bay panel. The transport ship closes them behind it when it leaves, and the mothership closes them before a jump.

**Changing robot.** Choose one at the console in the repair room. Your robot walks to its own empty port, turns round and switches off. You wake up as the other one in its port and walk off the pad. The empty port always belongs to the robot you are using.

### The Hab Deck
A hallway, 40 m long and 5 m wide, from the elevator with six doors that open by themselves, 13 m apart. The rooms on the left have windows, the ones on the right do not.

| Door | Side | What is inside |
|---|---|---|
| **My room** | Left | The robot's own room. A charger (battery only, the repair room fixes damage), a desk with a half-built robot bird, models of the Lifter, the Petrel and the Dart, souvenirs, a logbook with your totals, and the last three minerals you mined on the top shelf. Rivet lives here |
| **Greenhouse** | Right | The largest room, 11 by 13 m, with the console just to the right as you come in. Eight plants behind glass with shelves of seedlings between them, each with a screen for status, origin and health. Five come from planets: glowcaps (Vespera), redwood (Arbora), fire lily (Tamaru), sea ribbon (Nerith), salt reed (Solvane). Three are new: the Watcher, which turns to look at you, the lantern vine, and tomatoes. You can read about each one and water them |
| **Guest room** | Left | For humans: four sleeping pods built into the wall, a round window, a desk, a long table with four stools, a small kitchen, a washroom behind a door in the wall, space suits, and air |
| **Workshop** | Right | Three benches (hand tools, electronics, 3D printing), a drill press, a machine lathe, and a lathe that cuts with a laser beam. All three machines can be switched on and off |
| **Oil bath** | Left | Walk down the ramp into the oil. It slows you to about a third of your speed and coats you. Then stand in the open cylinder and use the screen inside. Step 1 is **Inert Liquid**, which washes the oil off in about four seconds and stops by itself. Step 2 is **air**, which dries you. The air cannot be used before the oil is gone. Otherwise you drip for a while |
| **Storage** | Right | Shelves and boxes. Its purpose is not decided yet |

**Rivet**, the pet (the name is a placeholder). It runs to you when you come in, jumps, spins and barks, then follows you about and sits when you stand still. Use it to pet it, throw its ball, or ask for a trick: a **backflip** or a **roll over**. When its battery gets low, after a minute or so, it goes to its own charger, sleeps, and comes back when it is full. It sees you to the door when you leave.

## Controls
All of these can be changed in the game: Menu, Controls.

Many Switch style controllers tell the browser they are an Xbox one, so the game cannot know which button is marked A. The first time it sees a controller it asks for one press of A. If A and B are ever the wrong way round: Menu, Settings, **Button letters**. This is remembered per web address and per browser, like saves.

| Action | Keyboard | Controller |
|---|---|---|
| Move, look | W A S D, mouse | Left stick, right stick |
| Use, confirm | E | A |
| Cancel, autopilot off | Q | B |
| Jump | Space | B |
| Scan (over Nimbara: autopilot to the nearest box. In the Dart: restart the course) | R | X |
| First or third person | V | Y |
| Mine, or cut vines (hold) | F | ZR |
| Run (hold) | Shift | ZL |
| Place a charge, then set it off | G | L |
| Call the ship (hold, on foot, Petrel only) | B | Left stick press |
| Fly up, down | Space, C | ZR, ZL |
| Faster, boost in the Dart (hold) | T | R |
| Menu (works everywhere), controls screen | M or Esc, H | +, − |

The controller hums in the elevator and at warp, and jolts on landing, docking, blasts and burns.

## Saving and the menus
- The menu button opens the pause menu over anything: walking, flying, cockpit screens, the elevator, warp, docking. Time stops while it is open.
- **Save game** keeps up to three saves in slots. **Load game** shows what is in a slot and asks before it opens it. Settings and buttons are not changed by loading.
- **To play on another computer:** Menu, Save game, **Export save file**. Chrome and Edge ask where to put it, other browsers put it in Downloads. On the other computer: Load game, **Import save file**, then load it or put it in a slot. If the file is kept in a OneDrive or Google Drive folder, there is nothing to carry.
- The game also saves by itself every 20 seconds, when you leave and when the page closes. **Continue** puts you back where you were: same room, same spot on a planet, or same place in the air.
- A few moments go back one step: swimming, or flying on jets round the asteroid, returns to the landed ship, a spacewalk to its airlock, and warp to the last place you stood in the control room.
- **Main menu** saves first, then leaves.
- Saves live in the browser on that computer. The GitHub page, the browser version and the offline file each keep their own saves, settings and button letters.

## Next up
**Ideas for later** (from Eric, not built):
- **Saves online**, so any computer can carry on where another stopped, with a short code in place of files. Candidates: Firebase, or Cloudflare Workers KV. `core/files.js` already turns a game into text and checks one that comes in (`pack`, `unpack`), so an online copy can use the same two.
- **The Copperite hunt** (agreed 27 December 2026, not built). Three pieces, each found with a **Copperite sensor** that beeps faster as you get closer. Together they open the round door in the vault and start **part two of the game**, which Eric develops later.
  1. Ithra: in a sealed cave off the glowing pit. Needs special dynamite.
  2. Wonswrold: in a new, very icy cave. Needs ice-grip shoes.
  3. Rivet fetches this one, and the player steers him. The place is not decided. Eric leans towards **animal burrows on Pangora, under the giant skeleton**. Do not build Rivet's part until he says so.
- **Some later planets need the right ship to land.** Nimbara already needs the Petrel. Idea: the Ox (on display in the market hall) becomes a heavy ship with strong engines and a heat-proof hull, needed for Pangora and Ashkar.
- **A black market** room on the station, maybe a bar.
- **On hold, asked for on 26 December 2026.** Not started unless it says so:
  - The scan status should clear every time you leave a planet, also with Full access on. (It clears when you fly to another planet, but not when you come up from the surface, and Full access marks everything as scanned.)
  - The rocket pack on its own button (L on the controller, which places charges today) and jump on B. The pack should only push along the robot's body, which you tilt in three axes, so forward on the stick no longer moves you by magic. Most useful on planets with low gravity.
  - A robot that carries more than one capsule holds should fill the next capsule by itself. (Today you press the button again.)
  - A second, less rare mineral on the surface of Morvane.
  - No beacon circle on the planet as seen from the transport bay.
  - The beacon should show up in different places on the planet. Easy: turn the globe for each scan. Harder: real new landing sites, one planet at a time, as on Wonswrold.
- **The sixth room on the Hab Deck** (Storage) needs a purpose.
- **More racers.** Wasp, Manta and Comet have models but no cockpits yet.
- **A mining drone** that helps with the mining. Open questions: does it follow you or work a site alone? Does it use your battery or its own?

**Rare minerals in several places** (Eric's idea, December 2026). Some planets could hold a single piece of a very rare mineral, so one capsule has to be filled across several planets. Part-filled capsules already work. If rare minerals are spread around like this, some planets will need new targets and new landing environments of their own.

**More deposits on older planets** (Eric's plan). Give most planets two or three minerals, with some that need a robot or tool you earn later, so there is a reason to go back. The planet scanner is ready for this.

**Not decided:** final title, planet names.

## Decisions already made
- Built with Three.js so it runs in a browser. No downloaded models or textures: everything is made in code.
- Credits, a shop and selling minerals came in version 12. The aim is to earn enough for better gear, so nothing forces you to leave a planet.
- A mineral is impossible without the right robot and drill. Rarer minerals pay more and need better gear.
- More capsule space comes from a new ship, not from an add-on.
- Ashkar holds only Pyrosite and is the last and hardest planet.
- Each version lives in its own folder (`v1`, `v2`, ...). Older versions are never overwritten.
- The camera never tilts sideways.
- Every menu belongs to a real screen in the room. When you use it, it opens as a large flat screen facing you, so it is always sharp (since version 24). Only the cockpit's menus stay on the cockpit screen.
- Autopilot is always a choice, and can be switched off mid-flight.
