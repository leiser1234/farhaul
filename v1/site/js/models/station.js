// Space station. About 900 m tall, so it dwarfs the mothership.
import * as THREE from 'three';
import { rng, canvasTex, glowTex } from '../core/util.js';
let hullT, litT;
export function hullTextures() {
  hullT ||= canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9c8c4'; g.fillRect(0, 0, w, h); const R = rng(3); for (let i = 0; i < 260; i++) { const x = Math.floor(R() * 32) * 16, y = Math.floor(R() * 32) * 16, a = 16 * (1 + Math.floor(R() * 5)), b = 16 * (1 + Math.floor(R() * 3)), v = 175 + R() * 60; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fillRect(x, y, a, b); g.strokeStyle = 'rgba(40,40,44,.35)'; g.strokeRect(x + .5, y + .5, a, b); } }, { repeat: [1, 1] });
  litT ||= canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const R = rng(8); for (let y = 24; y < h; y += 40) for (let x = 6; x < w; x += 9) if (R() < .33) { g.fillStyle = R() < .8 ? '#ffd9a0' : '#cfe4ff'; g.fillRect(x, y, 4, 5); } }, { repeat: [1, 1] });
  return { map: hullT, lit: litT };
}
export const hullMat = (o = {}) => { const t = hullTextures(); const map = t.map.clone(), em = t.lit.clone(); map.repeat.setScalar(o.rep || 1); em.repeat.setScalar(o.rep || 1); return new THREE.MeshStandardMaterial({ map, color: o.color ?? 0xffffff, roughness: .62, metalness: .35, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: o.lit ?? 1.6 }); };
export function makeStation() {
  const g = new THREE.Group(), m = hullMat({ rep: 6 }), ml = hullMat({ rep: 3 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3b40, roughness: .5, metalness: .7 }), acc = new THREE.MeshStandardMaterial({ color: 0xd8481f, roughness: .6 });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); p.add(o); return o; };
  const cyl = (a, b, h, s = 32) => new THREE.CylinderGeometry(a, b, h, s);
  add(cyl(26, 26, 620), m); add(cyl(60, 34, 90), ml, 0, 150); add(cyl(34, 60, 90), ml, 0, -150); add(cyl(48, 48, 70), ml); add(cyl(8, 26, 150), dark, 0, 385); add(cyl(2, 5, 160), dark, 0, 520); add(cyl(26, 10, 110), dark, 0, -365); for (const y of [205, -205, 60, -60]) add(cyl(37, 37, 7), acc, 0, y);
  const rings = [];
  for (const [y, R, r] of [[95, 235, 17], [-95, 170, 14]]) { const q = new THREE.Group(); q.position.y = y; const tg = new THREE.TorusGeometry(R, r, 20, 120), uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * .5); const t = add(tg, m, 0, 0, 0, q); t.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const s = add(cyl(5, 5, R - 24, 10), dark, 0, 0, 0, q); s.rotation.z = Math.PI / 2; const a = i * Math.PI / 3; s.position.set(Math.cos(a) * R / 2, 0, Math.sin(a) * R / 2); s.rotation.set(0, -a, Math.PI / 2, 'YXZ'); } g.add(q); rings.push(q); }
  const pv = new THREE.MeshStandardMaterial({ color: 0x1b2a55, roughness: .25, metalness: .8, emissive: 0x0a1230 });
  for (const s of [-1, 1]) for (const y of [260, -270]) { add(new THREE.BoxGeometry(200, 5, 5), dark, s * 110, y); for (let i = 0; i < 4; i++) for (const z of [-1, 1]) add(new THREE.BoxGeometry(34, 1.4, 92), pv, s * (70 + i * 40), y, z * 52); }
  for (const s of [-1, 1]) { const a = add(new THREE.BoxGeometry(14, 14, 120), dark, s * 14, -10, 80); add(new THREE.BoxGeometry(34, 26, 30), ml, s * 16, -10, 145); a.castShadow = false; }
  for (const [x, y, z, c] of [[0, 602, 0, 0xff4020], [0, -422, 0, 0xff4020], [16, -10, 164, 0xffffff], [-16, -10, 164, 0xffffff]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(34); g.add(s); }
  g.userData.spin = dt => { rings[0].rotation.y += dt * .06; rings[1].rotation.y -= dt * .08; }; return g;
}
