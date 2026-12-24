// Builds one object out of many simple shapes and draws it in a few calls. Used for the parked ships and the station's own robots.
// const b = new Batch(); b.box(...); b.cyl(...); const group = b.done();
// Kinds: paint (hull plating), matte, metal, glow (lights), glass. Colour goes into the vertices, so any number of colours costs nothing.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plating } from './hull.js';
let mats; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const materials = () => { if (mats) return mats; const t = plating().clone(); t.repeat.setScalar(.16); return mats = { paint: new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .48, metalness: .22, side: THREE.DoubleSide }), smooth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .15 }), matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .8, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .6 }) }; };
export class Batch {
  constructor() { this.l = {}; }
  // Any geometry. at = [x, y, z], rot = [x, y, z], scale = number or [x, y, z], boost makes glow colours brighter than white.
  add(kind, color, geo, at = [0, 0, 0], rot = [0, 0, 0], scale = 1, boost = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); g.morphAttributes = {}; g.clearGroups(); g.applyMatrix4(M4.compose(P.set(...at), Q.setFromEuler(E.set(...rot)), Array.isArray(scale) ? S.set(...scale) : S.setScalar(scale)));
    const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3); C.set(color).multiplyScalar(boost);
    for (let i = 0; i < p.count; i++) { const t = i - i % 3, ax = Math.abs(n.getX(t)), ay = Math.abs(n.getY(t)), az = Math.abs(n.getZ(t)); u[i * 2] = ax > ay && ax > az ? p.getZ(i) : p.getX(i); u[i * 2 + 1] = ay > ax && ay > az ? p.getZ(i) : p.getY(i); c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (this.l[kind] ||= []).push(g); return this;
  }
  box(kind, c, w, h, d, at, rot, r = .08, boost) { return this.add(kind, c, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), at, rot, 1, boost); }
  cyl(kind, c, a, b, h, at, rot, s = 28, open = false, boost) { return this.add(kind, c, new THREE.CylinderGeometry(a, b, h, s, 1, open), at, rot, 1, boost); }
  ball(kind, c, r, at, scale = 1, boost) { return this.add(kind, c, new THREE.SphereGeometry(r, 28, 18), at, [0, 0, 0], scale, boost); }
  ring(kind, c, R, r, at, rot = [Math.PI / 2, 0, 0], boost, arc = 6.2832, seg = 72) { return this.add(kind, c, new THREE.TorusGeometry(R, r, 12, seg, arc), at, rot, 1, boost); }
  // Turned shape along Z: points are [distance along Z, radius]. scale squashes it into an oval.
  spin(kind, c, pts, at, scale = 1, s = 36) { return this.add(kind, c, new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[1], q[0])), s).rotateX(Math.PI / 2), at, [0, 0, 0], scale); }
  // Flat outline [x, z] with a thickness, lying down: wings and fins. rot turns it upright.
  plate(kind, c, pts, t, at, rot, b = .05) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], -q[1]))), { depth: t, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, -t / 2, 0); return this.add(kind, c, g, at, rot); }
  done(shadow = true) { const g = new THREE.Group(), m = materials(); for (const k in this.l) { const o = new THREE.Mesh(mergeGeometries(this.l[k]), m[k]); this.l[k].forEach(q => q.dispose()); o.castShadow = shadow && k !== 'glow'; o.receiveShadow = k !== 'glow'; g.add(o); } this.l = {}; return g; }
}
// Turn a finished model made of many meshes into one mesh per material. For models that no longer move.
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), out = new THREE.Group();
  const walk = o => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.normal && !Array.isArray(o.material)) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(o.material.vertexColors ? ['color'] : [])].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); g.morphAttributes = {}; g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); const e = by.get(o.material) || { l: [], s: false }; e.l.push(g); e.s ||= o.castShadow; by.set(o.material, e); } o.children.forEach(walk); };
  walk(root); for (const [m, e] of by) { const o = new THREE.Mesh(mergeGeometries(e.l), m); e.l.forEach(q => q.dispose()); o.castShadow = e.s; o.receiveShadow = !m.isMeshBasicMaterial; out.add(o); } return out;
}
