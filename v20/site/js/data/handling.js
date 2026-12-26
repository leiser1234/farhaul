// How the ships feel to fly by hand. Each setup is a set of numbers. A ship uses the one named in data/ships.js,
// and Settings, "Flight handling", can put either setup on either ship.
// The autopilot, autoland and docking do not use these.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const handling = {
  // The Lifter's handling exactly as it was in versions 1 to 15. Do not change it: it is the one to go back to.
  original: {
    name: 'Original', turn: 1.1, lag: 5,
    // near the ground: alt = height above it, roam = free flight over a big landscape, go = Faster is held
    low: (alt, roam, go) => ({ max: roam ? go ? clamp(80 + alt * 2.4, 95, 230) : clamp(18 + alt * 1.1, 18, 95) : clamp(alt * 1.1, 14, 95), accel: go ? 55 : 20 }),
    // in space: near = distance to the mothership, alt = height
    high: (near, alt, go) => { const max = clamp(Math.min(near * .22, alt * .2) + 60, 90, go ? 1600 : 650); return { max, accel: Math.max(24, max * .34) }; },
  },
  // The Dart. Only used for racing (world/race.js), never by the transport ships.
  racer: {
    name: 'Racer', race: true, glide: true, turn: 1.85, lag: 9, fast: .82, soft: .4, push: 1.5, stop: 1.7, grip: 4.2, climb: 2, gain: 3.4, quick: 18, bank: 1.05, nod: .22, sink: [99, 9],
    low: () => ({ max: 300, accel: 200 }), high: () => ({ max: 1050, accel: 420 }),
  },
  // New in version 16. The ship goes where the nose points instead of sliding on, stops when you let go, leans into turns, and sets down softly.
  swift: {
    name: 'New', glide: true,
    turn: 1.45, lag: 7.5,       // turning speed in radians a second, and how fast it gets there
    fast: .62,                  // share of the turning speed left at 160 m/s and above
    soft: .45,                  // 0 = stick is linear, 1 = very gentle around the middle
    push: 1.25, stop: 2.1,      // acceleration, and braking, as a multiple of `accel`
    grip: 3.4,                  // sideways: high = no sliding in turns
    climb: 1.5,                 // up and down
    gain: 3, quick: 14,         // how eagerly it chases the speed you ask for, and how fast the engines answer
    bank: .62, nod: .3,         // most it leans, sideways and nose up or down, in radians
    sink: [1.5, .62],           // fastest way down near the ground: metres a second at the ground, plus this much per metre of height
    low: (alt, roam, go) => ({ max: roam ? go ? clamp(95 + alt * 2.4, 110, 250) : clamp(22 + alt * 1.15, 22, 110) : clamp(20 + alt * 1.1, 20, 110), accel: go ? 55 : 26 }),
    high: (near, alt, go) => { const max = clamp(Math.min(near * .3, alt * .24) + 80, 110, go ? 1900 : 800); return { max, accel: Math.max(34, max * .5) }; },
  },
};
