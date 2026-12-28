// Karrun: the red desert is all terrain, except for the tall stones: weathered sandstone stacks round the second landing place, with Tessalt on top.
import * as THREE from 'three';
import { V, rng, noise2, smooth, lerp } from '../core/util.js';
import { merge } from './common.js';
import { Ledges } from './ledges.js';
import { detailMaps } from '../world/terrain.js';
import { STONES } from '../data/stacks.js';
// One stack, standing on y = 0 with its flat top at h. It goes 5 m into the ground.
function stone(r, h, seed) {
  const N = 44, L = Math.round(h * 1.1) + 8, P = [], U = [], C = [], I = [], a = new THREE.Color(0x6e2c18), b = new THREE.Color(0xc0704a), c = new THREE.Color(0xe0a878), q = new THREE.Color();
  for (let i = 0; i <= L; i++) { const t = i / L, y = -5 + (h + 5) * t, band = noise2(y * .55 + seed, seed * 3), shape = 1 + .34 * smooth(.3, 0, t) - .2 * Math.sin(Math.min(1, t * 1.15) * 3.14) * (h > 20 ? 1 : .5) + .07 * Math.sign(band) * Math.min(1, Math.abs(band) * 5); for (let j = 0; j <= N; j++) { const w = j / N * 6.28318, x = Math.cos(w), z = Math.sin(w), rough = 1 + noise2(x * 2.1 + seed, z * 2.1 + y * .05) * .13 + noise2(x * 6 + seed, z * 6 + y * .25) * .04, k = t > .97 ? lerp(shape * rough, 1, .75) : shape * rough; P.push(x * r * k, y, z * r * k); U.push(j / N * r * 1.6, y / 4); q.copy(a).lerp(b, smooth(-.35, .35, band)).lerp(c, smooth(.3, .55, noise2(y * 1.7, seed)) * .8); C.push(q.r, q.g, q.b); if (i < L && j < N) { const o = i * (N + 1) + j; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } } }
  const top = P.length / 3; P.push(0, h, 0); U.push(0, 0); q.copy(b).lerp(c, .4); C.push(q.r, q.g, q.b); for (let j = 0; j <= N; j++) { const o = (L * (N + 1) + j) * 3; P.push(P[o], h, P[o + 2]); U.push(P[o] / 4, P[o + 2] / 4); C.push(q.r, q.g, q.b); if (j < N) I.push(top, top + j + 2, top + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function build(world, T, P) {
  const g = new THREE.Group(), R = rng(404), { normT } = detailMaps(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, normalMap: normT, normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0 }), high = STONES.list.map((q, i) => { let y = 1e9; for (let k = 0; k < 8; k++) y = Math.min(y, T.height(q.x + Math.cos(k * .785) * q.r, q.z + Math.sin(k * .785) * q.r)); const m = new THREE.Mesh(stone(q.r, q.h, i * 7.3 + 2), mat); m.position.set(q.x, y, q.z); m.castShadow = m.receiveShadow = true; g.add(m); return { x: q.x, z: q.z, r: q.r * .97, top: y + q.h, foot: -99, ore: q.ore }; });
  // broken pieces round their feet
  const bits = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); for (const q of STONES.list) for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = q.r * 1.25 + R() * 4, s = .3 + R() * R() * 1.5, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (Math.hypot(x - STONES.lz[0], z - STONES.lz[1]) < 19) continue; const b = new THREE.BoxGeometry(s * 1.5, s, s * 1.2); b.applyMatrix4(M.compose(V(x, T.height(x, z) + s * .25, z), Q.setFromEuler(E.set(R(), R() * 6, R())), V(1, 1, 1))); bits.push(b); }
  const rub = new THREE.Mesh(merge(bits), new THREE.MeshStandardMaterial({ color: 0x9a4c30, roughness: 1, envMapIntensity: 0 })); rub.castShadow = rub.receiveShadow = true; g.add(rub);
  const L = new Ledges(world, high), first = P.sites.findIndex(s => s.res === 'tessalt'); let nodes = [];
  const over = (x, z, pad) => high.reduce((a, l) => Math.hypot(x - l.x, z - l.z) < l.r + pad ? Math.max(a, l.top) : a, -1e9);
  return {
    group: g, floor: (x, z) => T.height(x, z), roof: (x, z) => { const y = over(x, z, 8); return y > -1e8 ? y - T.height(x, z) + 6 : 0; }, canLand: (x, z) => over(x, z, 9) < -1e8, noLand: 'Too close to the tall stones.',
    ground: (x, z, y) => L.ground(x, z, y), resolve: p => L.resolve(p), cam: (p, from) => L.cam(p, from),
    minerals(l) { nodes = l; high.filter(q => q.ore != null).forEach(q => L.place(l.filter(n => n.site === first + q.ore), [q])); },
    update(dt, t, w) { if (w.mode === 'foot') L.reachOnly(nodes, w.walker.pos.y); },
  };
}
