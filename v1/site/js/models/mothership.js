// Mothership exterior, about 230 m long. Nose points to -Z. The transport bay opens at the front, under the bridge.
import * as THREE from 'three';
import { hullMat, hullTextures } from './station.js';
import { rng, glowTex, V } from '../core/util.js';
export const BAY = V(0, -14, -74);           // where the transport bay room sits inside the hull
export const AIRLOCK = V(24, 6, -30);

export function makeMothership() {
  const g = new THREE.Group(), m = hullMat({ rep: .035, lit: 2 }), plain = new THREE.MeshStandardMaterial({ map: (() => { const t = hullTextures().map.clone(); t.repeat.setScalar(.035); return t; })(), color: 0xe9e6dc, roughness: .6, metalness: .3 }), acc = new THREE.MeshStandardMaterial({ color: 0xe0471b, roughness: .55 }), dark = new THREE.MeshStandardMaterial({ color: 0x33343a, roughness: .5, metalness: .65 }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 5) });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const prof = (pts, w, b = 1.6) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), q = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 }); q.translate(0, 0, -(w - b * 2) / 2); q.rotateY(Math.PI / 2); return q; };
  const wbox = (w, h, d) => { const q = new THREE.BoxGeometry(w, h, d), uv = q.attributes.uv, n = q.attributes.normal; for (let i = 0; i < uv.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? d : w, b = Math.abs(n.getY(i)) > .5 ? d : h; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return q; };
  // main hull above the bay (u runs toward the nose)
  add(prof([[104, 2], [100, 7], [70, 15], [20, 18], [-60, 18], [-74, 12], [-74, -8], [-50, -14], [40, -14], [52, -2.4], [98, -2.4]], 46), m);
  add(prof([[84, 13], [60, 21], [38, 25], [-6, 25], [-20, 17], [60, 12]], 24, 1), m); add(prof([[62, 21], [54, 27], [34, 30], [22, 30], [16, 24], [50, 20]], 15, .8), m); add(wbox(15.6, 1.1, 1), glow, 0, 25.3, -57.4);
  for (const s of [-1, 1]) { add(wbox(1, 3, 120), acc, s * 23.2, 6, -14); add(prof([[60, -4], [40, 6], [-64, 6], [-70, -8], [30, -10]], 9, 1), plain, s * 27, 0, 0); }
  // shell round the transport bay
  const [bx, by, bz] = [BAY.x, BAY.y, BAY.z]; add(wbox(5, 15, 31), plain, bx - 15, by + 5, bz + 1); add(wbox(5, 15, 31), plain, bx + 15, by + 5, bz + 1); add(wbox(35, 2.6, 31), plain, bx, by - 1.6, bz + 1); add(wbox(35, 13, 3), dark, bx, by + 5, bz + 16); add(wbox(35, 1.6, 31), dark, bx, by + 11.3, bz + 1); for (const s of [-1, 1]) add(wbox(.6, 11, .8), acc, bx + s * 12.7, by + 5, bz - 14.6); add(wbox(26, .6, .8), acc, bx, by + 10.7, bz - 14.6);
  // spine, tanks, engines
  add(new THREE.CylinderGeometry(9, 9, 60, 24).rotateX(Math.PI / 2), dark, 0, 2, 96); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const t = add(new THREE.CapsuleGeometry(7.4, 28, 8, 20).rotateX(Math.PI / 2), i % 2 ? plain : acc, Math.cos(a) * 17, 2 + Math.sin(a) * 17, 97); t.castShadow = true; }
  add(prof([[-122, 22], [-124, -18], [-146, -14], [-148, 18]], 54, 2), m); for (const [x, y] of [[-15, 11], [15, 11], [-15, -8], [15, -8]]) { add(new THREE.CylinderGeometry(7, 9.4, 14, 32, 1, true).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b6d73, metalness: .8, roughness: .35, side: THREE.DoubleSide }), x, y + 1, 153); add(new THREE.CircleGeometry(6.6, 32), glow, x, y + 1, 151); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.5, .8, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y + 1, 158); s.scale.setScalar(36); g.add(s); }
  // rotating ring
  const ring = new THREE.Group(); ring.position.set(0, 2, 72); g.add(ring); const tg = new THREE.TorusGeometry(44, 4.6, 16, 96), uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 276, uv.getY(i) * 29); add(tg, m, 0, 0, 0, ring); for (let i = 0; i < 4; i++) { const s = add(new THREE.CylinderGeometry(1.5, 1.5, 78, 10), dark, 0, 0, 0, ring); s.rotation.z = i * Math.PI / 4; }
  // surface detail
  const R = rng(12), n = 900, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plain, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(); im.castShadow = im.receiveShadow = true;
  for (let i = 0; i < n; i++) { const k = R(); let p, s; if (k < .45) { const z = -60 + R() * 116; p = V((R() - .5) * 42, 18.6, z < -20 ? z * .3 : z); s = V(.6 + R() * 5, .4 + R() * 1.6, .6 + R() * 7); } else if (k < .75) { const d = R() < .5 ? -1 : 1; p = V(d * 31.6, -6 + R() * 11, -30 + R() * 92); s = V(.5 + R(), .5 + R() * 3, 1 + R() * 9); } else { p = V((R() - .5) * 40, -14.6, -34 + R() * 84); s = V(1 + R() * 6, .5 + R() * 2, 1 + R() * 8); } M.compose(p, q, s); im.setMatrixAt(i, M); } g.add(im);
  add(new THREE.CylinderGeometry(.25, .4, 22, 8), dark, 4, 40, -30); add(new THREE.SphereGeometry(4, 24, 12, 0, 6.3, 0, 1.3).rotateX(2.2), plain, -5, 33, -28);
  // observatory dome and airlock
  add(new THREE.SphereGeometry(7, 32, 16, 0, 6.3, 0, 1.57), new THREE.MeshStandardMaterial({ color: 0x88a0aa, roughness: .05, metalness: .9, emissive: 0x33251a }), 0, 24, 8); const al = add(wbox(1, 5, 5), dark, 23.6 + 8.2, AIRLOCK.y - 5, AIRLOCK.z); add(wbox(.4, 3.2, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.4, .9) }), al.position.x + .5, al.position.y, al.position.z);
  g.userData = { ring, airlock: V(al.position.x + 6.5, al.position.y, al.position.z), update(dt) { ring.rotation.z += dt * .12; } }; return g;
}
