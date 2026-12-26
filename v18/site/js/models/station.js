// Space station, about 900 m tall. The mothership docks nose-first at the end of the long boom on the +Z side.
import * as THREE from 'three';
import { hull, wbox, wcyl, wring } from './hull.js';
import { glowTex, V } from '../core/util.js';
import { makeShip } from './traffic.js';
export const PORT = V(0, -10, 318);
export function makeStation() {
  const g = new THREE.Group(), many = hull('many', { power: 1.9 }), few = hull('few'), bare = hull('none'), dark = new THREE.MeshStandardMaterial({ color: 0x3a3b40, roughness: .5, metalness: .7 }), acc = new THREE.MeshStandardMaterial({ color: 0xd8481f, roughness: .6 }), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 1.1) });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); p.add(o); return o; }, cyl = (a, b, h, s = 32) => new THREE.CylinderGeometry(a, b, h, s), blink = [];
  const light = (x, y, z, c, s = 34, rate = 0) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); if (rate) blink.push({ o, rate, ph: x + y + z }); };
  add(wcyl(26, 26, 620), many); add(wcyl(60, 34, 90), many, 0, 150); add(wcyl(34, 60, 90), many, 0, -150); add(wcyl(48, 48, 70), few); add(cyl(8, 26, 150), dark, 0, 385); add(cyl(2, 5, 160), dark, 0, 520); add(cyl(26, 10, 110), dark, 0, -365); for (const y of [205, -205, 60, -60]) add(cyl(37, 37, 7), acc, 0, y);
  const rings = []; for (const [y, R, r] of [[95, 235, 17], [-95, 170, 14]]) { const q = new THREE.Group(); q.position.y = y; add(wring(R, r, 120, 20), many, 0, 0, 0, q).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, s = add(cyl(5, 5, R - 24, 10), dark, Math.cos(a) * R / 2, 0, Math.sin(a) * R / 2, q); s.rotation.set(0, -a, Math.PI / 2, 'YXZ'); } g.add(q); rings.push(q); }
  const pv = new THREE.MeshStandardMaterial({ color: 0x1b2a55, roughness: .25, metalness: .8, emissive: 0x0a1230 }); for (const s of [-1, 1]) for (const y of [260, -270]) { add(new THREE.BoxGeometry(200, 5, 5), dark, s * 110, y); for (let i = 0; i < 4; i++) for (const z of [-1, 1]) add(new THREE.BoxGeometry(34, 1.4, 92), pv, s * (70 + i * 40), y, z * 52); }
  // docking booms: ours is the +Z one
  const boom = (dir, len, big) => { const q = new THREE.Group(); q.rotation.y = dir; q.position.y = -10; g.add(q); add(wbox(12, 12, len - 40), few, 0, 0, 40 + (len - 40) / 2 - 6, q); for (let z = 70; z < len - 20; z += 38) add(new THREE.BoxGeometry(15, 15, 5), dark, 0, 0, z, q); add(cyl(13, 13, 18).rotateX(Math.PI / 2), bare, 0, 0, len - 14, q); add(cyl(9, 11, 8).rotateX(Math.PI / 2), acc, 0, 0, len - 3, q); add(new THREE.TorusGeometry(7.4, .7, 8, 40), warm, 0, 0, len + 1.2, q); if (big) for (const s of [-1, 1]) { add(wbox(26, 16, 26), many, s * 18, 0, len - 60, q); } return q; };
  boom(0, 318, true); const parked = [[Math.PI / 2, 300, 'liner'], [-Math.PI / 2, 290, 'tanker'], [Math.PI, 310, 'hauler']]; for (const [a, l, kind] of parked) { const q = boom(a, l), s = makeShip(kind, 3); s.position.set(0, 0, l + s.userData.len / 2 + 2); q.add(s); }
  // hangar mouths on the drum
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5; const q = new THREE.Group(); q.rotation.y = a; q.position.y = 150; g.add(q); add(new THREE.BoxGeometry(24, 13, 8), dark, 0, 0, 46, q); add(new THREE.PlaneGeometry(20, 9.5), warm, 0, 0, 50.2, q); }
  light(0, 602, 0, 0xff4020, 50, 1); light(0, -422, 0, 0xff4020, 50, 1); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) light(s * 9, -10, 96 + i * 42, 0xffb070, 9, 2.2); light(0, 0, 0, 0xffffff, .01);
  g.userData = { rings, spin(dt, t = 0) { rings[0].rotation.y += dt * .035; rings[1].rotation.y -= dt * .05; for (const b of blink) b.o.material.opacity = b.rate === 1 ? (Math.sin(t * 2.4 + b.ph) > .3 ? 1 : .08) : .25 + .75 * Math.max(0, Math.sin(t * b.rate - b.ph * .02)) ** 6; } }; return g;
}
