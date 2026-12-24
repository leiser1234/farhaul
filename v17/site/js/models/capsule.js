// Mineral capsule (2 ft across, 4 ft long) and the minerals that go in it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { resources } from '../data/resources.js';
import { rng, glowTex, clamp } from '../core/util.js';

export function makeCapsule(resId) {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: .4, metalness: .3 }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: .45, metalness: .7 }), glass = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, roughness: .05, metalness: .2, transparent: true, opacity: .2, depthWrite: false });
  const c = (a, b, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 32), m); o.position.y = y; o.castShadow = m !== glass; g.add(o); return o; };
  c(.285, .285, .86, glass, 0); c(.305, .305, .14, white, -.5); c(.25, .305, .05, dark, -.59); const lid = new THREE.Group(); g.add(lid); for (const [a, b, h, m, y] of [[.305, .305, .14, white, .5], [.305, .22, .05, dark, .59]]) { const o = c(a, b, h, m, y); lid.add(o); }
  for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new RoundedBoxGeometry(.035, .9, .035, 2, .01), dark); o.position.set(Math.cos(i * 1.571 + .78) * .3, 0, Math.sin(i * 1.571 + .78) * .3); g.add(o); }
  const slot = new THREE.Group(); g.add(slot); g.userData = { slot, lid, fill(id) { slot.clear(); if (id) { const m = makeMineral(id); m.scale.setScalar(.52); m.position.y = -.4; slot.add(m); this.min = m; } else this.min = null; }, update(t) { this.min?.userData.update(t); } };
  if (resId) g.userData.fill(resId); return g;
}

const shapes = {
  spire(R) { const h = .5 + R() * .75, r = .08 + R() * .07, g = new THREE.CylinderGeometry(r * .92, r, h, 6, 1); g.translate(0, h / 2, 0); const t = new THREE.ConeGeometry(r * .92, r * 2.2, 6); t.translate(0, h + r * 1.1, 0); return [g, t]; },
  cube(R) { const s = .16 + R() * .24, g = new THREE.BoxGeometry(s, s, s); g.rotateY(R() * 3); g.rotateX((R() - .5) * .9); g.translate(0, s * .45 + R() * .3, 0); return [g]; },
  shard(R) { const h = .5 + R() * .8, g = new THREE.ConeGeometry(.09 + R() * .06, h, 4); g.translate(0, h / 2, 0); return [g]; },
  coral(R) { const h = .3 + R() * .5, r = .05 + R() * .04, g = new THREE.CylinderGeometry(r * .7, r, h, 7); g.translate(0, h / 2, 0); const t = new THREE.SphereGeometry(r * 1.7, 9, 7); t.translate(0, h, 0); return [g, t]; },
  star(R) { const h = .55 + R() * .75, r = .1 + R() * .06, g = new THREE.ConeGeometry(r, h, 4), t = new THREE.ConeGeometry(r, h * .55, 4); g.translate(0, h / 2, 0); t.rotateX(Math.PI); t.translate(0, -h * .275, 0); const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(R() * 6, R() * 6, 0)); g.applyMatrix4(q); t.applyMatrix4(q); return [g, t]; },
  orb(R) { const g = new THREE.IcosahedronGeometry(.13 + R() * .17, 1); g.translate(0, .2 + R() * .45, 0); return [g]; },
};
const mats = {};
export function mineralMat(id) { return mats[id] ||= new THREE.MeshStandardMaterial({ color: resources[id].color, emissive: resources[id].color, roughness: .18, metalness: .1, flatShading: true }); }
const A = new THREE.Color(), B = new THREE.Color();
export function tintMineral(id, t) {
  const r = resources[id], m = mineralMat(id); let k = 1;
  if (r.effect === 'rainbow') A.setHSL((t * .13) % 1, .9, .55); else { A.set(r.color); if (r.effect === 'dual') A.lerp(B.set(r.color2), .5 + .5 * Math.sin(t * 1.8)); if (r.effect === 'pulse') k = .55 + .45 * Math.sin(t * 2.2); if (r.effect === 'radiate') k = .8 + .2 * Math.sin(t * 9); }
  m.emissive.copy(A); m.color.copy(A).multiplyScalar(.6); m.emissiveIntensity = r.power * (.55 + .75 * k); return A;
}
// About 1 m wide cluster standing on y = 0.
export function makeMineral(id, seed = 1) {
  const r = resources[id], g = new THREE.Group(), R = rng(seed * 97 + id.length), n = r.shape === 'cube' ? 9 : r.shape === 'coral' ? 15 : 8, m = mineralMat(id);
  for (let i = 0; i < n; i++) for (const q of shapes[r.shape](R)) { const o = new THREE.Mesh(q, m), a = i * 2.4, d = i ? .1 + R() * (r.shape === 'coral' ? .34 : .24) : 0; o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); o.rotation.set(Math.sin(a) * d * 1.5, 0, -Math.cos(a) * d * 1.5); o.castShadow = true; g.add(o); }
  // cones made as a pair must share the cylinder's transform
  if (r.shape === 'spire' || r.shape === 'coral') for (let i = 0; i < g.children.length; i += 2) { g.children[i + 1].position.copy(g.children[i].position); g.children[i + 1].rotation.copy(g.children[i].rotation); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: r.color, blending: THREE.AdditiveBlending, transparent: true, opacity: .32, depthWrite: false })); halo.scale.setScalar(2.4); halo.position.y = .5; g.add(halo); let ring;
  if (r.effect === 'radiate') { ring = new THREE.Mesh(new THREE.RingGeometry(.44, .5, 40), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .3; g.add(ring); }
  g.userData.update = t => { const c = tintMineral(id, t); halo.material.color.copy(c); if (ring) { const k = (t * .6) % 1; ring.scale.setScalar(.4 + k * 1.8); ring.material.opacity = (1 - k) * .8; } }; return g;
}
