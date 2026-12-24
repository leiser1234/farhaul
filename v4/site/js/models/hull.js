// Hull plating and windows, in real metres, shared by every large ship so their scale always agrees.
import * as THREE from 'three';
import { rng, canvasTex } from '../core/util.js';
let plate; const lit = {};
// 512 px covers 28 m of plating.
export const plating = () => plate ||= canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9c8c4'; g.fillRect(0, 0, w, h); const R = rng(3); for (let i = 0; i < 260; i++) { const x = Math.floor(R() * 32) * 16, y = Math.floor(R() * 32) * 16, a = 16 * (1 + Math.floor(R() * 5)), b = 16 * (1 + Math.floor(R() * 3)), v = 175 + R() * 60; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fillRect(x, y, a, b); g.strokeStyle = 'rgba(40,40,44,.35)'; g.strokeRect(x + .5, y + .5, a, b); } }, { repeat: [1, 1] });
// 1024 px covers 64 m. Windows are about 1.8 m by 2.2 m. kind: 'few' = scattered groups, 'many' = regular rows.
const windows = kind => lit[kind] ||= canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const R = rng(kind === 'many' ? 8 : 21), one = (x, y) => { const c = R() < .82 ? '#ffd6a0' : '#cfe2ff'; g.fillStyle = c; g.globalAlpha = .55 + R() * .45; g.fillRect(x, y, 28, 36); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 24, 28, 3); };
  if (kind === 'many') { for (let y = 40; y < h; y += 116) for (let x = 10; x < w; x += 57) if (R() < .78) one(x, y); } else for (let i = 0; i < 7; i++) { const y = 60 + i * 138, n = 3 + Math.floor(R() * 6), x0 = Math.floor(R() * 12) * 60; for (let k = 0; k < n; k++) if (R() < .9) one((x0 + k * 52) % (w - 30), y); }
}, { repeat: [1, 1] });
// kind: 'none' | 'few' | 'many'. Geometry UVs must be in metres.
export function hull(kind = 'none', { color = 0xffffff, power = 1.7 } = {}) { const map = plating().clone(); map.repeat.setScalar(1 / 28); const o = { map, color, roughness: .62, metalness: .35 }; if (kind !== 'none') { const e = windows(kind).clone(); e.repeat.setScalar(1 / 64); Object.assign(o, { emissive: 0xffffff, emissiveMap: e, emissiveIntensity: power }); } return new THREE.MeshStandardMaterial(o); }
export const uvScale = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
export const wbox = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? d : w, b = Math.abs(n.getY(i)) > .5 ? d : h; u.setXY(i, u.getX(i) * a, u.getY(i) * b); } return g; };
export const wcyl = (a, b, h, s = 32) => uvScale(new THREE.CylinderGeometry(a, b, h, s), Math.max(a, b) * 6.283, h);
export const wring = (R, r, s = 96, a = 16) => uvScale(new THREE.TorusGeometry(R, r, a, s), R * 6.283, r * 6.283);
export const prof = (pts, w, b = 1.6) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(Math.PI / 2); return g; };
