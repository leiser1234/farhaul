// The transport ships you can fly: which model each one uses, and where things are on it (door, cargo place, pilot's eyes, lamps).
// All positions are in metres in the ship's own axes: nose to -Z, right is +X, y = 0 is the ground. Prices and capsule places are in data/ships.js.
//   eye       the pilot's eyes            doorZ   where along the ship the door and ramp are (always on the left)
//   cargo     stand near this to load     load(i) how capsule place i is loaded: where the arm starts and ends, where the robot stands, the camera
//   half      solid box for walking: [half width, half width at the door, front z, back z]       inside(q)  true if a camera there would be in the hull
//   shell     solid boxes for flying round it: [x, y, z, half width, half height, half length]
//   blocks    solid parts in the transport bay: [x, z, width, depth, height]                      board, out  where you get in, and where you step out
import { V } from '../core/util.js';
import { makeTransport, EYE, CARGO, HATCH } from './transport.js';
import { makePetrel, spec as petrel } from './petrel.js';
const lifter = {
  eye: EYE, doorZ: .5, cargo: CARGO, lamp: { x: 1.25, y: 1.35, z: -7.15 }, strip: { x: 2.62, y: 3.35, z: 2.6 }, beam: V(0, 1.5, -7.4), porch: V(-4.2, 4.6, 1.2), cargoText: 'on the other side of the ship', half: [3.1, 2.35, -6.9, 7.6],
  inside: q => Math.abs(q.x) < 4.6 && q.z > -7 && q.z < 8.2 && q.y > .9 && q.y < 4.6 && !(q.x < -1.9 && Math.abs(q.z - .5) < 1.6),
  blocks: [[0, 0, 5.3, 12.6, 5], [0, 6.9, 3.4, 1.8, 3], ...[-3.55, 3.55].flatMap(x => [-3.1, 3.7].map(z => [x, z, 1.7, 1.7, 4]))], board: V(-3.1, 1, .5), out: V(HATCH.x - 1.6, 0, .5),
  load: i => { const z = -.55 + i * 1.02; return { from: V(2.2, 2.1, z), to: V(3.75, 2.1, z), turn: [0, 0, Math.PI / 2], stand: V(5.6, 0, z + 1.1), face: Math.PI / 2 - .25, cam: V(7.4, 3.1, z - 3.6), look: V(3.4, 1.8, z) }; },
};
import { makeDart, EYE as SEAT } from './dart.js';
// Racing ships use only the model and the pilot's eyes.
export const craft = { dart: { make: makeDart, eye: SEAT, race: true }, lifter: { make: makeTransport, ...lifter }, petrel: { make: makePetrel, ...petrel } };
export const craftFor = id => craft[id] || craft.lifter;
