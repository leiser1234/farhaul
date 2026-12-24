// Pangora, the dinosaur world: a river valley between mountains. The river's line is written twice: here, and in GLSL in worlds/dino.js. Change both together.
import { smooth, fbm2, ridge2, noise2 } from '../core/util.js';
export const LEVEL = -1, BED = -2.12;                      // water surface and river bed. The robot can wade: about 1.1 m deep
export const riverX = z => 92 + 46 * Math.sin(z / 190 + .4) + 14 * Math.sin(z / 71);
export const riverW = z => 15 + 4 * Math.sin(z / 57 + 1);  // half width
export const bank = (x, z) => { const s = (46 / 190) * Math.cos(z / 190 + .4) + (14 / 71) * Math.cos(z / 71); return Math.abs(x - riverX(z)) / Math.sqrt(1 + s * s) - riverW(z); };   // metres from the water's edge, negative in the river
export function dinoHeight() {
  return (x, z) => {
    const r = Math.hypot(x, z), b = bank(x, z), k = smooth(8, -5, b), far = smooth(330, 1900, Math.abs(b));
    const plain = Math.max(0, fbm2(x / 260 + 2, z / 260, 4) * 9 + 3 + noise2(x / 23, z / 23) * .35) * smooth(6, 90, b), hills = far * (Math.pow(ridge2(x / 1500 + 4, z / 1500 + 9, 5), 1.25) * 1250 + 30 * fbm2(x / 200, z / 200, 3));
    const land = smooth(34, 110, r) * (plain + hills) + smooth(1200, 200, r) * 0, e = 1 - smooth(4500, 6000, r); return e * (land * (1 - k)) + (BED + noise2(x / 6, z / 6) * .1) * k * smooth(5600, 4400, r);
  };
}
