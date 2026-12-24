// Robot bodies. price = credits at the robot shop in the station hall. `can` is the ability in a few words, `note` the longer version.
// hold = minerals carried at once. The switches: jet (jetpack), shield (lava, brine, spores), fins (deep water), heavy (storms do not push it), light (flashlight).

// ---- FOR TESTING ----
// true = the Scout can do everything the other robots can, and Settings shows a "Test Scout" line to turn that off and on.
// To take this out of the game, change true to false. Nothing else needs to change.
export const TEST_SCOUT = true;
export const EVERY_ABILITY = { hold: 8, jet: true, shield: true, fins: true, heavy: true, light: true };

export const robots = {
  scout: { name: 'Scout', price: 0, hull: 0xe9e6dc, accent: 0xff5326, eye: 0xffe2b0, w: 1, h: 1, walk: 4.2, run: 7.2, jump: 3.6, drain: 1, can: 'All-round', note: 'Reliable starter. Mines, blasts and makes short dives.' },
  hauler: { name: 'Hauler', price: 2500, hold: 8, heavy: true, hull: 0xd9b23a, accent: 0x2b2b2e, eye: 0xfff0c0, w: 1.35, h: 1.08, walk: 3.4, run: 5.6, jump: 3, drain: 1.2, can: 'Carries double', note: 'Carries eight minerals instead of four. Slow, and too heavy for a sandstorm to push.' },
  diver: { name: 'Diver', price: 1000, hull: 0x2f8f9c, accent: 0xf2efe4, eye: 0xc8fff4, w: 1.05, h: .95, fins: true, walk: 3.6, run: 6, jump: 3.2, drain: 1, can: 'Deep water', note: 'Swims twice as fast and can mine in deep water. Needed for Glacite and Primordium.' },
  skylark: { name: 'Skylark', price: 5000, hull: 0xf4f4f2, accent: 0x3767d6, eye: 0xd6e6ff, w: .92, h: 1.04, jet: true, light: true, walk: 4.4, run: 7.6, jump: 4, drain: 1.1, can: 'Jetpack and flashlight', note: 'Hold jump in the air to fly. Its flashlight finds the way in the dark. Needed for Mycelite and Umbrite.' },
  warden: { name: 'Warden', price: 12000, shield: true, hull: 0x4a4d55, accent: 0x9be04a, eye: 0xe6ffc8, w: 1.2, h: 1.12, walk: 3.8, run: 6.2, jump: 3.2, drain: .9, can: 'Heat and brine shield', note: 'Walks through lava and brine on battery power. Needed for Halion and Pyrosite.' },
};
