// Racing at the space station. Everything about the course is in this file. Positions are metres from the middle of the station, y up.
// The course goes round the whole station, starting and finishing at gate 1, just outside the race bay. Keep gates clear of what models/station.js lists as solid.
export const GATES = [
  [-1560, 230, 1090], [-2800, 420, -250], [-2350, 1000, -2300], [-350, 1500, -3050], [1750, 2550, -2150], [2850, 2350, 100], [2500, 1000, 1950],
  [800, 150, 2950], [-700, -620, 2700], [900, -1150, 2350], [2600, -1700, 700], [1600, -2350, -1750], [-900, -2150, -2250], [-2600, -900, -800],
];
export const RADIUS = 85;            // half the width of a gate
export const TOP = 1050, BOOST = 2400, ACCEL = 420;   // metres a second, and how hard it pulls. The transport ships top out at 1,900
export const PAR = [90, 66, 48];     // lap times in seconds for bronze, silver and gold
export const medal = t => !t ? '' : t <= PAR[2] ? 'Gold' : t <= PAR[1] ? 'Silver' : t <= PAR[0] ? 'Bronze' : '';
export const clockOf = t => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}` : '--:--';
// Who is parked in the race bay. ready: true = it can be flown.
export const racers = [
  { id: 'dart', name: 'Dart', ready: true, text: 'Two engines and almost nothing else. Fast in a straight line, and it holds a corner like it is on rails.', facts: [['Top speed', '2,400 m/s'], ['Seats', '1'], ['Brakes', 'Good enough']] },
  { id: 'wasp', name: 'Wasp', text: 'Four small engines on long arms. It turns on the spot. The mechanics are still looking for the brakes.', facts: [['Top speed', '1,900 m/s'], ['Turning', 'Very quick'], ['Status', 'In the workshop']] },
  { id: 'manta', name: 'Manta', text: 'One wing, one engine, no windows. The pilot sees through cameras, once somebody finds the cameras.', facts: [['Top speed', '2,600 m/s'], ['Turning', 'Wide'], ['Status', 'In the workshop']] },
  { id: 'comet', name: 'Comet', text: 'A rocket with a seat on it. It has won every race it finished. It has finished one.', facts: [['Top speed', '3,100 m/s'], ['Turning', 'Hopeful'], ['Status', 'In the workshop']] },
];
