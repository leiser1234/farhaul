// Nimbara, the gas planet: where everything floats. Used by data/planets.js and worlds/gas.js.
// All positions are metres from the middle of the sky area, which is LEVEL metres above the planet's cloud surface.
export const LEVEL = 1600, DECK = -400;       // DECK: the sea of cloud below you. You cannot go under FLOOR
export const FLOOR = -300, CEILING = 420, OUT = 1200, TOP = 720, HOVER = 1090; // how far out and how high the robot can fly, and how far out the ship can hover
// The ship can hover anywhere. These are places the autopilot knows, marked with corner lights. yaw = which way the nose points.
export const BOXES = [
  { id: 'calm', name: 'Box 1', note: 'Beside the quiet cloud. The best place to start', x: 0, y: 0, z: 0, yaw: 0 },
  { id: 'storm', name: 'Box 2', note: 'Beside the thundercloud', x: -150, y: 25, z: -130, yaw: .7 },
  { id: 'nest', name: 'Box 3', note: 'Below the dragons\' tower', x: 215, y: 95, z: -190, yaw: -.6 },
  { id: 'deep', name: 'Box 4', note: 'Low down, just above the cloud sea', x: 20, y: -175, z: -300, yaw: .2 },
];
export const HALF = [13, 8, 13];              // half the size of a box
// Clouds that hold minerals. r = radius, every = seconds between lightning strikes (0 = none), n = how many crystals.
export const LODES = [
  { id: 'calm', x: 62, y: 12, z: -84, r: 40, n: 6, every: 0 },
  { id: 'storm', x: -232, y: 48, z: -214, r: 54, n: 8, every: 22 },
  { id: 'nest', x: 300, y: 168, z: -282, r: 50, n: 8, every: 0 },
  { id: 'deep', x: -52, y: -196, z: -392, r: 56, n: 8, every: 15 },
];
