// Mothership exterior, about 230 m long. Nose points to -Z. The transport bay opens at the front, under the bridge.
import * as THREE from 'three';
import { hull, wbox, wring, wcyl, prof } from './hull.js';
import { rng, glowTex, V, clamp } from '../core/util.js';
export const BAY = V(0, -14, -74);           // where the transport bay room sits inside the hull
export const NOSE = V(0, 3, -107);           // docking point
export const BRIDGE = V(0, 27, -56);         // where the control room windows are
// Airlocks: out = where you float when you leave, yaw/pitch = where you look, face = which way the hatch points.
export const airlocks = {
  right: { name: 'Right airlock', at: V(32.2, 1, -30), out: V(39.5, 1, -30), yaw: -.42, pitch: 0, face: V(1, 0, 0) },
  left: { name: 'Left airlock', at: V(-32.2, 1, -30), out: V(-39.5, 1, -30), yaw: .42, pitch: 0, face: V(-1, 0, 0) },
  top: { name: 'Front top airlock', at: V(0, 13, -88), out: V(0, 21, -88), yaw: 0, pitch: 0, face: V(0, 1, 0) },
  bottom: { name: 'Rear bottom airlock', at: V(0, -16.4, 36), out: V(0, -24.5, 36), yaw: 0, pitch: .06, face: V(0, -1, 0) },
};
// Solid parts as boxes [x0,x1,y0,y1,z0,z1], used to keep robots, ships and cameras outside.
const SOLID = [[-25, 25, -4, 9, -107, -90], [-25, 25, -4, 16, -91, -64], [-18.5, 18.5, -18.5, -1, -91, -57], [-33, 33, -17, 20.5, -66, 76], [-14, 14, 14, 33, -64, 24], [-9, 9, 18, 32, 32, 50], [-26, 26, -24, 28, 64, 128], [-29, 29, -20, 25, 118, 164]], R0 = 44, r0 = 4.6, ZR = 72;
const q = V();
// Moves p (in ship axes) out of the hull, keeping `m` metres clear. Returns the push direction, or null.
export function keepOut(p, m, { bay = false } = {}) {
  let hit = null; if (bay && Math.abs(p.x) < 13 - Math.min(m, 9) && p.y > -14 + Math.min(m, 3) - 2 && p.y < -3 && p.z < -60) return null;
  for (let k = 0; k < 4; k++) { let any = false; for (const s of SOLID) { const a = [p.x - s[0] + m, s[1] + m - p.x, p.y - s[2] + m, s[3] + m - p.y, p.z - s[4] + m, s[5] + m - p.z]; if (a.some(v => v <= 0)) continue; let i = 0; for (let j = 1; j < 6; j++) if (a[j] < a[i]) i = j; const ax = ['x', 'y', 'z'][i >> 1], sg = i % 2 ? 1 : -1; p[ax] += sg * (a[i] + .001); hit = V(); hit[ax] = sg; any = true; } if (!any) break; }
  const d = Math.hypot(p.x, p.y - 2), u = d - R0, w = p.z - ZR, l = Math.hypot(u, w); if (l < r0 + m && d > 1) { const k = (r0 + m) / Math.max(l, .01), nu = u * k, nw = w * k, nd = R0 + nu; hit = V(p.x / d * u / (l || 1), (p.y - 2) / d * u / (l || 1), w / (l || 1)); p.x *= nd / d; p.y = 2 + (p.y - 2) * nd / d; p.z = ZR + nw; } return hit;
}

export function makeMothership() {
  const g = new THREE.Group(), few = hull('few'), many = hull('many', { power: 2 }), plain = hull('none', { color: 0xe9e6dc }), bare = hull('none'), acc = new THREE.MeshStandardMaterial({ color: 0xe0471b, roughness: .55 }), dark = new THREE.MeshStandardMaterial({ color: 0x33343a, roughness: .5, metalness: .65 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 5) }), white = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: .5 }), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 1) });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s), sprite = (x, y, z, s, c, p = g) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); p.add(o); return o; };
  add(prof([[104, 2], [100, 7], [70, 15], [20, 18], [-60, 18], [-74, 12], [-74, -8], [-50, -14], [40, -14], [52, -2.4], [98, -2.4]], 46), few);
  add(prof([[84, 13], [60, 21], [38, 25], [-6, 25], [-20, 17], [60, 12]], 24, 1), few); add(prof([[62, 21], [54, 27], [34, 30], [22, 30], [16, 24], [50, 20]], 15, .8), bare); add(new THREE.BoxGeometry(15.6, 1.5, 1), glow, 0, 25.4, -57.4);
  for (const s of [-1, 1]) { add(wbox(1, 3, 120), acc, s * 23.2, 6, -14); add(prof([[60, -4], [40, 6], [-64, 6], [-70, -8], [30, -10]], 9, 1), plain, s * 27, 0, 0); }
  // shell round the transport bay
  const [bx, by, bz] = [BAY.x, BAY.y, BAY.z]; add(wbox(5, 15, 31), plain, bx - 15, by + 5, bz + 1); add(wbox(5, 15, 31), plain, bx + 15, by + 5, bz + 1); add(wbox(35, 2.6, 31), plain, bx, by - 1.6, bz + 1); add(wbox(35, 13, 3), dark, bx, by + 5, bz + 16); add(wbox(35, 1.6, 31), dark, bx, by + 11.3, bz + 1); for (const s of [-1, 1]) add(new THREE.BoxGeometry(.6, 11, .8), acc, bx + s * 12.7, by + 5, bz - 14.6); add(new THREE.BoxGeometry(26, .6, .8), acc, bx, by + 10.7, bz - 14.6);
  // spine, tanks, engines: no windows back here
  add(cyl(9, 9, 60).rotateX(Math.PI / 2), dark, 0, 2, 96); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; add(new THREE.CapsuleGeometry(7.4, 28, 8, 20).rotateX(Math.PI / 2), i % 2 ? white : acc, Math.cos(a) * 17, 2 + Math.sin(a) * 17, 97); }
  add(prof([[-122, 22], [-124, -18], [-146, -14], [-148, 18]], 54, 2), bare); for (const [x, y] of [[-15, 11], [15, 11], [-15, -8], [15, -8]]) { add(new THREE.CylinderGeometry(7, 9.4, 14, 32, 1, true).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b6d73, metalness: .8, roughness: .35, side: THREE.DoubleSide }), x, y + 1, 153); add(new THREE.CircleGeometry(6.6, 32), glow, x, y + 1, 151); }
  const jets = [[-15, 12], [15, 12], [-15, -7], [15, -7]].map(([x, y]) => { const s = sprite(x, y, 158, 36, new THREE.Color(.5, .8, 1.6)), c = new THREE.Mesh(new THREE.ConeGeometry(6, 70, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 35), new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, .6, 1.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); c.position.set(x, y, 158); g.add(c); return { s, c }; });
  // rotating ring, where the windows are
  const ring = new THREE.Group(); ring.position.set(0, 2, ZR); g.add(ring); add(wring(R0, r0), many, 0, 0, 0, ring); for (let i = 0; i < 4; i++) { const s = add(cyl(1.5, 1.5, 78, 10), dark, 0, 0, 0, ring); s.rotation.z = i * Math.PI / 4; }
  // surface detail
  const R = rng(12), n = 1500, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .65, metalness: .3 }), n), tint = new THREE.Color(), M = new THREE.Matrix4(), qt = new THREE.Quaternion(); im.castShadow = im.receiveShadow = true;
  for (let i = 0; i < n; i++) { const k = R(); let p, s; if (k < .45) { const z = -10 + R() * 66; p = V((R() - .5) * 42, 19.4, z); s = V(.5 + R() * R() * 4.4, .3 + R() * 1.5, .5 + R() * R() * 6); if (Math.abs(p.x) < 9.5 && z > 30 && z < 52) s.setScalar(.01); } else if (k < .75) { const d = R() < .5 ? -1 : 1; p = V(d * 31.7, -6 + R() * 11, -18 + R() * 80); s = V(.5 + R(), .4 + R() * R() * 3, .8 + R() * R() * 8); } else { const z = -34 + R() * 84; p = V((R() - .5) * 40, -15.6, z); s = V(.6 + R() * R() * 5, .5 + R() * 1.4, .8 + R() * R() * 7); if (Math.abs(p.x) < 8 && Math.abs(z - 36) < 10) s.setScalar(.01); } M.compose(p, qt, s); im.setMatrixAt(i, M); const v = .3 + R() * .45; im.setColorAt(i, R() < .05 ? tint.set(0xc9431c) : tint.setRGB(v, v * .985, v * .95)); } g.add(im);
  add(cyl(.25, .4, 22, 8), dark, 4, 40, -30); add(new THREE.SphereGeometry(4, 24, 12, 0, 6.3, 0, 1.3).rotateX(2.2), white, -5, 33, -28);
  // observatory, matching the room inside: low wall, glass dome with ribs, telescope
  const ob = new THREE.Group(); ob.position.set(0, 18, 41); g.add(ob); add(wcyl(7.2, 8.4, 6.5, 40), bare, 0, 3, 0, ob); add(cyl(6.9, 6.9, 1, 48), white, 0, 6.7, 0, ob); add(cyl(6.95, 6.95, .18, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .6, .22) }), 0, 6.75, 0, ob); const floor = add(new THREE.CircleGeometry(6.2, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a4a40, emissive: 0x6b3a1e, emissiveIntensity: .9 }), 0, 7.22, 0, ob); floor.castShadow = false;
  const rib = new THREE.TorusGeometry(6.4, .13, 6, 40, Math.PI); for (let i = 0; i < 8; i++) add(rib, white, 0, 7.2, 0, ob).rotation.y = i * Math.PI / 8; for (const e of [.42, .82, 1.16]) add(new THREE.TorusGeometry(6.4 * Math.cos(e), .1, 6, 56).rotateX(Math.PI / 2), white, 0, 7.2 + 6.4 * Math.sin(e), 0, ob); const gl = add(new THREE.SphereGeometry(6.3, 40, 20, 0, 6.3, 0, 1.57), new THREE.MeshStandardMaterial({ color: 0x9fc0cc, roughness: .04, metalness: .3, transparent: true, opacity: .16, depthWrite: false }), 0, 7.2, 0, ob); gl.castShadow = false; const tel = add(cyl(.5, .5, 4.6, 16), white, 0, 9.6, -1.6, ob); tel.rotation.x = -1.1; add(cyl(.55, .55, .4, 16), acc, 0, 10.4, -3.2, ob).rotation.x = -1.1; sprite(0, 8.4, 0, 9, new THREE.Color(.5, .26, .12), ob);
  // airlocks
  for (const id in airlocks) { const a = airlocks[id], h = new THREE.Group(); h.position.copy(a.at); h.quaternion.setFromUnitVectors(V(0, 0, 1), a.face); g.add(h); add(new THREE.BoxGeometry(6, 6, 1.8), dark, 0, 0, 0, h); add(new THREE.BoxGeometry(4.6, 4.6, .5), white, 0, 0, .95, h); add(new THREE.TorusGeometry(1.7, .2, 10, 40), acc, 0, 0, 1.25, h); add(new THREE.CircleGeometry(1.6, 32), warm, 0, 0, 1.24, h); for (const s of [-1, 1]) sprite(s * 2.5, 2.5, 1.6, 2.2, 0xff7a40, h); }
  g.userData = { ring, thrust(k) { for (const j of jets) { j.c.material.opacity = k * .5; j.c.visible = k > .02; j.c.scale.z = .3 + k * (.9 + Math.random() * .15); j.s.scale.setScalar(36 + k * 26); } }, update(dt) { ring.rotation.z += dt * .12; } }; g.userData.thrust(0); return g;
}
