// The ships parked in the station hall. Each builder returns a group that stands on y = 0 with its nose to -Z.
// `box` lists solid parts for walking: [x, z, width, depth]. `name`, `text` and `facts` go on the sign.
import * as THREE from 'three';
import { Batch, bake } from './batch.js';
import { craft } from './craft.js';
import { ships } from '../data/ships.js';
const PI = Math.PI, W = 0xf1eee4, D = 0x2b2c31, ST = 0x9a9ca1, O = 0xf04a1c;
const leg = (b, x, z, h, foot = .8) => { b.cyl('metal', ST, .13, .16, h, [x, h / 2, z]); b.cyl('metal', D, foot * .55, foot * .7, .22, [x, .11, z]); };
const engine = (b, x, y, z, r, c, l = 1.2) => { b.cyl('metal', D, r * .86, r, l, [x, y, z], [PI / 2, 0, 0]); b.cyl('metal', ST, r * 1.12, r * .82, l * .6, [x, y, z + l * .75], [-PI / 2, 0, 0], 28, true); b.cyl('glow', c, r * .8, r * .8, .06, [x, y, z + l * .62], [PI / 2, 0, 0], 28, false, 1.6); };

// Ships you can really fly are baked from their own models.
const parked = id => () => { const t = craft[id].make(); t.userData.target = { gear: 1, ramp: 0 }; for (let i = 0; i < 240; i++) t.userData.update?.(1 / 30, i / 30); const g = bake(t); return g; };

// Racer: a long needle with swept wings and two big engines.
function dart() {
  const b = new Batch(), R = 0xc4122a; b.spin('paint', R, [[-11, .02], [-9.4, .3], [-6.5, .72], [-3, 1.1], [1, 1.32], [4.5, 1.2], [6.4, .82], [6.5, 0]], [0, 2.5, 0], [1.05, .82, 1]); b.spin('paint', W, [[-11.02, .03], [-9.7, .3], [-8.6, .47], [-8.6, 0]], [0, 2.5, 0], [1.08, .85, 1]);
  b.ball('glass', 0x0a0e16, 1, [0, 3.12, -3.4], [.72, .62, 2.3]); for (const s of [-1, 1]) {
    b.plate('paint', R, [[0, -1.5], [s * 6.4, 4.6], [s * 6.4, 6], [s * 1, 5]].slice(0, 4), .16, [s * .7, 2.3, 0], [0, 0, s * -.09]); b.plate('paint', W, [[s * 5.3, 3.7], [s * 6.55, 4.75], [s * 6.55, 6.1], [s * 5.3, 5.9]], .2, [s * .7, 2.31, 0], [0, 0, s * -.09]);
    b.cyl('paint', W, .82, .62, 6, [s * 2.05, 2.35, 3.6], [PI / 2, 0, 0]); b.cyl('metal', D, .7, .7, .2, [s * 2.05, 2.35, .56], [PI / 2, 0, 0]); b.ring('paint', R, .8, .09, [s * 2.05, 2.35, .7], [0, 0, 0]); engine(b, s * 2.05, 2.35, 7, .62, 0x66b8ff, .8); b.plate('paint', R, [[0, 0], [2.4, 1.6], [2.4, 2.9], [0, 2.8]], .1, [s * 2.05, 3, 3.6], [0, 0, PI / 2 - s * .25]);
    b.box('glow', 0x7dff9a, .3, .1, .1, [s * 7.1, 1.75, 5.2], [0, 0, 0], .03, 1.6); leg(b, s * 2, 4.5, 1.7, .6); } leg(b, 0, -5, 1.9, .6);
  b.box('paint', W, .26, .06, 9, [0, 3.62, 1.5], [.02, 0, 0], .02); return b.done();
}

// Heavy freighter: a cab in front, a spine, and six containers.
function ox() {
  const b = new Batch(), Y = 0xe0a21a, B = 0x2d6f8e, G = 0x5d7a3a; b.box('metal', D, 1.6, 1.1, 21, [0, 3.2, .8], undefined, .15); b.box('paint', Y, 5.6, 4.2, 4.6, [0, 4.1, -10.2], undefined, .7); b.box('paint', Y, 4.4, 1.3, 3.2, [0, 6.6, -9.6], undefined, .4); b.box('glass', 0x0a0e14, 4.7, 1.25, .3, [0, 5, -12.45], [-.12, 0, 0], .1); b.box('glass', 0x0a0e14, 3.6, .7, .2, [0, 6.75, -11.2], undefined, .08); b.box('paint', D, 5.8, .8, 4.8, [0, 2.3, -10.2], undefined, .2);
  for (const s of [-1, 1]) { b.box('glow', 0xffe2b0, .9, .4, .1, [s * 1.9, 3.1, -12.54], undefined, .05, 1.9); [Y, B, W, G, B, O].slice(s > 0 ? 3 : 0, s > 0 ? 6 : 3).forEach((c, i) => { const z = -5 + i * 5; b.box('paint', c, 3, 3.3, 4.7, [s * 2.45, 3.6, z], undefined, .08); for (let k = -2; k < 3; k++) { b.box('paint', c, .1, 2.9, .5, [s * 3.98, 3.6, z + k * .85], undefined, .04); b.box('paint', c, 2.7, .1, .5, [s * 2.45, 5.27, z + k * .85], undefined, .04); } b.box('metal', D, 3.1, .16, .2, [s * 2.45, 5.24, z - 2.36], undefined, .03); });
    for (const y of [2.5, 4.9]) engine(b, s * 1.6, y, 11.6, 1.05, 0xffa050, 2); b.box('paint', Y, .3, 3.6, 3.4, [s * 3.1, 4.6, 11.4], [0, 0, s * -.15], .1); for (const z of [-9.6, 10]) leg(b, s * 2.6, z, 2.4, 1.3); b.ring('metal', ST, .5, .08, [s * 2.1, 1.5, -12.3], [PI / 2, 0, 0]); }
  b.box('metal', D, 5.2, 4.6, 2.2, [0, 3.7, 10.4], undefined, .3); b.cyl('metal', ST, .05, .08, 2.4, [1.6, 8.3, -8.8], undefined, 8); b.ball('glow', 0xff5030, .14, [1.6, 9.5, -8.8], 1, 2); return b.done();
}

// Survey ship: a glass dome in the middle of a wide ring.
function halo() {
  const b = new Batch(), T = 0x2a9d8f; b.ring('paint', W, 7.2, .95, [0, 4.2, 0], undefined, 1, 6.2832, 110); b.ring('paint', T, 7.2, .3, [0, 5.08, 0], undefined, 1, 6.2832, 110); b.ring('glow', 0x7ff4e4, 7.2, .1, [0, 3.2, 0], undefined, 1.7, 6.2832, 110); b.ring('metal', D, 8.12, .12, [0, 4.2, 0], undefined, 1, 6.2832, 110);
  b.add('paint', W, new THREE.LatheGeometry([[0, 2.1], [1.6, 2.2], [2.9, 3], [3.2, 4], [2.7, 4.7], [2.2, 4.85]].map(q => new THREE.Vector2(...q)), 48)); b.add('glass', 0x0c1a20, new THREE.SphereGeometry(2.25, 36, 16, 0, 6.2832, 0, PI / 2), [0, 4.8, 0], [0, 0, 0], [1, .82, 1]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.add('metal', ST, new THREE.TorusGeometry(2.27, .05, 6, 24, PI / 2), [0, 4.8, 0], [0, a, 0], [1, .82, 1]); }
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI / 2, x = Math.cos(a), z = Math.sin(a); b.box('paint', T, 4.4, .7, 1.5, [x * 4.6, 4.2, z * 4.6], [0, -a, 0], .2); leg(b, x * 6.9, z * 6.9, 3.4, 1.1); b.cyl('metal', D, .5, .9, .9, [x * 7.2, 3.1, z * 7.2]); b.ball('glow', 0xffe2b0, .16, [x * 7.2, 5.45, z * 7.2], 1, 2); }
  for (let i = 0; i < 18; i++) { const a = i * PI / 9 + .1; b.box('glow', 0xffd6a0, .12, .34, .5, [Math.cos(a) * 8.1, 4.45, Math.sin(a) * 8.1], [0, -a, 0], .03, 1.3); } b.cyl('metal', ST, .06, .1, 1.6, [0, 7.4, 0], undefined, 8); b.add('metal', W, new THREE.SphereGeometry(.7, 20, 8, 0, 6.2832, 0, .9), [0, 8.5, .1], [2.4, 0, 0]); return b.done();
}

// Mining rig: tracks, a drill, two arms and a big tank.
function mole() {
  const b = new Batch(), Y = 0xe8641b; for (const s of [-1, 1]) { b.box('metal', D, 1.5, 1.7, 11, [s * 3.1, .95, .6], undefined, .7); for (let i = 0; i < 16; i++) b.box('metal', ST, 1.6, .1, .3, [s * 3.1, 1.82, -4.4 + i * .67], undefined, .03); for (let i = 0; i < 5; i++) b.cyl('metal', ST, .55, .55, .2, [s * 3.9, .95, -3.6 + i * 2.1], [0, 0, PI / 2], 20); }
  b.box('paint', Y, 5.2, 2.4, 8.4, [0, 3, .4], undefined, .4); b.box('paint', W, 3.6, 1.9, 3.2, [0, 5, -2], undefined, .4); b.box('glass', 0x0a0e14, 3.2, 1, .2, [0, 5.15, -3.62], [-.1, 0, 0], .08); b.cyl('paint', W, 1.9, 1.9, 4.6, [0, 5, 2.8], [PI / 2, 0, 0]); for (const z of [.7, 2.8, 4.9]) b.ring('paint', Y, 1.93, .13, [0, 5, z], [0, 0, 0]); b.cyl('metal', D, .25, .25, 2.4, [2.2, 7, -1], undefined, 12); b.cyl('metal', D, .25, .25, 2.4, [-2.2, 7, -1], undefined, 12);
  b.cyl('metal', D, 1.7, 1.5, 1.6, [0, 2.9, -4.7], [PI / 2, 0, 0]); b.cyl('metal', ST, 0, 1.55, 4.6, [0, 2.9, -7.7], [-PI / 2, 0, 0]); for (let i = 0; i < 26; i++) { const k = i / 26, a = i * .85, r = 1.58 * (1 - k); b.box('paint', Y, .5, .16, .4, [Math.cos(a) * r, 2.9 + Math.sin(a) * r, -5.5 - k * 4.4], [0, 0, a], .04); }
  for (const s of [-1, 1]) { b.ball('metal', D, .75, [s * 3.1, 4, -3.2]); b.box('paint', Y, .7, .7, 4.4, [s * 3.9, 5.2, -4.9], [.42, s * -.18, 0], .15); b.ball('metal', D, .5, [s * 4.3, 6.05, -6.9]); b.box('metal', ST, .45, .45, 3.8, [s * 4.35, 4.6, -8], [-.98, 0, 0], .1); for (const q of [-1, 0, 1]) b.box('metal', D, .18, .2, 1.4, [s * 4.35 + q * .35, 2.6, -9.3], [-.9, q * .35, 0], .04); b.box('glow', 0xffe2b0, .7, .35, .12, [s * 1.5, 6.15, -3.5], undefined, .05, 2); b.box('paint', D, .12, .5, 7.6, [s * 2.62, 3.2, .4], undefined, .03); }
  engine(b, 0, 3, 5, 1.2, 0xffa050, 1.4); return b.done();
}

// Liner: a tall, curved passenger ship with fins and rows of windows.
function heron() {
  const b = new Batch(), N = 0x24356b, G = 0xc9a24a; b.spin('paint', W, [[-12.5, .05], [-11, .9], [-8, 1.85], [-3, 2.6], [3, 2.75], [8, 2.2], [11.5, 1.1], [12, 0]], [0, 4.6, 0], [1, .86, 1], 48); b.spin('paint', N, [[-12.52, .06], [-11, .93], [-9.4, 1.5], [-9.4, 0]], [0, 4.6, 0], [1, .86, 1], 48);
  for (const s of [-1, 1]) { b.plate('paint', N, [[0, -2], [s * 7, 5], [s * 8.4, 8.6], [s * 1.6, 7]], .22, [s * 1.7, 4, 0], [0, 0, s * .12]); b.plate('paint', G, [[s * 6.9, 4.9], [s * 8.5, 8.7], [s * 7.9, 8.5], [s * 6.5, 4.9]], .26, [s * 1.7, 4, 0], [0, 0, s * .12]); b.cyl('paint', N, .7, .85, 5, [s * 5.4, 4.45, 5.4], [PI / 2, 0, 0]); engine(b, s * 5.4, 4.45, 8.4, .72, 0x9ad0ff, .9);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const z = -7 + i * 1.02, R = 2.72 * Math.sqrt(Math.max(.2, 1 - ((z - 1.5) / 14) ** 2)), a = .12 + r * .36; b.box('glow', 0xffd6a0, .1, .36, .5, [s * Math.cos(a) * R * .985, 4.6 + Math.sin(a) * R * .86, z], [0, 0, s * a], .05, 1.35); } b.box('paint', G, .06, .14, 13, [s * 2.72, 4.3, 1], undefined, .02); leg(b, s * 2, 5, 2.6, 1.1); }
  leg(b, 0, -7, 3, 1.1); b.plate('paint', N, [[0, 3], [5.4, 8.6], [5.4, 11], [0, 10.5]], .2, [0, 6.4, 0], [0, 0, PI / 2]); b.ball('glass', 0x0a0e18, 1, [0, 5.75, -7.4], [1.15, .62, 2.1]); engine(b, 0, 4.6, 12, .9, 0x9ad0ff, .8); return b.done();
}
export const fleet = [
  { id: 'petrel', name: 'Petrel', scale: 1.15, make: parked('petrel'), flip: true, box: [[0, 0, 4.4, 14]], size: 11, text: `Named after a sea bird that always finds its way back. Six capsules in a turning drum, quick handling, and it flies to you when you call it on foot.`, facts: [['Capsules', '6'], ['Speed', 'Quick'], ['Comes when called', 'Yes']] },
  { id: 'lifter', name: 'Lifter', scale: 1.15, make: parked('lifter'), box: [[0, 0, 6.6, 14]], size: 11, text: 'Freight runner. The same kind of transport ship you fly.', facts: [['Capsules', '3'], ['Speed', 'Medium']] },
  { id: 'dart', name: 'Dart', scale: 1.35, make: dart, box: [[0, -5, 3, 10], [0, 3, 9, 7]], size: 11, text: 'Racer. Two engines and almost nothing else.', facts: [['Capsules', '1'], ['Speed', 'Very fast']] },
  { id: 'ox', name: 'Ox', scale: 1.15, make: ox, box: [[0, 0, 8.4, 26]], size: 14, text: 'Heavy freighter. Slow, and it never runs out of room.', facts: [['Capsules', '6'], ['Speed', 'Slow']] },
  { id: 'halo', name: 'Halo', scale: 1.4, make: halo, box: [[0, 0, 13, 13]], size: 12, text: 'Survey ship. The ring sees a planet from every side at once.', facts: [['Capsules', '4'], ['Speed', 'Medium']] },
  { id: 'mole', name: 'Mole', scale: 1.4, make: mole, box: [[0, 0, 8, 12], [0, -7, 10, 5]], size: 11, text: 'Mining rig. It lands and does the digging itself.', facts: [['Capsules', '4'], ['Speed', 'Slow']] },
  { id: 'heron', name: 'Heron', scale: 1.2, make: heron, box: [[0, -5, 6, 14], [0, 5, 15, 10]], size: 14, text: 'Star liner. Two decks of windows and a very quiet engine.', facts: [['Capsules', '2'], ['Speed', 'Fast']] },
];
