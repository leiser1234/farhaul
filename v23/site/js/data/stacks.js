// Where the high places are. [x, z, radius, height above the ground]. Read by data/planets.js (level ground, no loose rocks) and by the planet's scenery file.
// Karrun: the tall stones, round a second landing place. `ore` = Tessalt grows on top. The low ones are steps: the short jetpack lifts you about 20 m.
export const STONES = { lz: [-196, 196], list: [
  { x: -232, z: 176, r: 11, h: 27, ore: 0 }, { x: -221, z: 191, r: 4.6, h: 13 }, { x: -168, z: 236, r: 12, h: 27, ore: 1 }, { x: -181, z: 223, r: 4.4, h: 14 }, { x: -159, z: 217, r: 4.2, h: 18 },
  { x: -170, z: 152, r: 10, h: 25, ore: 2 }, { x: -183, z: 163, r: 4.2, h: 11 }, { x: -252, z: 228, r: 9, h: 44 }, { x: -278, z: 182, r: 14, h: 22 }, { x: -218, z: 268, r: 8, h: 38 }, { x: -118, z: 196, r: 7, h: 34 }, { x: -140, z: 268, r: 13, h: 19 }, { x: -243, z: 122, r: 7, h: 30 }, { x: -196, z: 108, r: 12, h: 17 }] };
// Arbora: four giant redwoods round a second landing place, with shelves growing up their trunks like steps. The top shelf of each holds Vireline.
export const GIANTS = { lz: [-200, 40], scale: 2.1, list: [{ x: -240, z: 34, a: .3 }, { x: -212, z: 80, a: -1.2 }, { x: -163, z: 58, a: 2.9 }, { x: -190, z: -1, a: 1.7 }], shelves: [[9, 4.4], [18.5, 4.2], [28, 4], [37.5, 6.6]] };
// Selka: a crater so deep that the sun has never reached the bottom.
export const PIT = { lz: [-150, 130], x: -240, z: 213, r: 76, depth: 44 };
