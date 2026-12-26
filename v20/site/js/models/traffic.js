// Other ships, from 8 m drones to 190 m liners, and the lanes they fly around the station.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, glowTex, clamp, smooth } from '../core/util.js';
const cache = {}, C = h => new THREE.Color(h); let mat;
const part = (g, color, x = 0, y = 0, z = 0, glow = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3), e = new Float32Array(n), k = C(color); for (let i = 0; i < n; i++) { c.set([k.r, k.g, k.b], i * 3); e[i] = glow; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(e, 1)); return g; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Y = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s).rotateX(Math.PI / 2);
const rowOf = (n, z0, dz, x, y, s = 1.8) => { const o = []; for (let i = 0; i < n; i++) for (const q of [-1, 1]) o.push(part(B(.3, 2.2, s), 0xffd9a0, q * x, y, z0 + i * dz, 1.6)); return o; };
const HULLS = [0xd9d5c8, 0x9fa6ad, 0xc8b48a, 0x7f8f86, 0xb8694a, 0x6d7a96];
const kinds = {
  drone: [8, c => [part(B(3, 1.6, 5), c), part(B(8, .4, 1.4), 0x33343a), part(Y(.7, .9, 2), 0x33343a, 0, 0, 3)], [[0, 0, 4, 3]]],
  shuttle: [18, c => [part(Y(2.2, 3, 12), c, 0, 0, 0), part(Y(.4, 2.2, 5), c, 0, 0, -8), part(B(13, .6, 5), 0xd8481f, 0, -.6, 3), part(B(.5, 4, 3), c, 0, 3, 5), part(B(2.6, 1, 2), 0xffe2b0, 0, 1.6, -7, 1.5), part(Y(1.5, 1.9, 2.5), 0x33343a, 0, 0, 7)], [[0, 0, 9, 9]]],
  courier: [36, c => [part(B(7, 5, 24), c), part(Y(1, 4, 10, 4), c, 0, 0, -16), part(B(22, 1, 8), c, 0, 0, 6), part(B(3, 3, 14), 0x33343a, 11, 0, 7), part(B(3, 3, 14), 0x33343a, -11, 0, 7), ...rowOf(5, -8, 3.6, 3.6, .6, 1.5)], [[11, 0, 15, 9], [-11, 0, 15, 9]]],
  hauler: [104, c => { const o = [part(B(4, 4, 84), 0x33343a), part(B(15, 13, 17), c, 0, 2, -43), part(B(11, 2, 1), 0xffe2b0, 0, 6, -51.8, 1.6), part(B(20, 16, 14), c, 0, 0, 44)], R = rng(5); for (let i = 0; i < 6; i++) for (const [x, y] of [[-6.4, -5], [6.4, -5], [-6.4, 5], [6.4, 5]]) if (R() < .88) o.push(part(B(11.6, 9, 11), [0xd8481f, 0x3d6f8c, 0xc9b04e, 0x8a8d90, 0x5e7a52][Math.floor(R() * 5)], x, y, -28 + i * 12)); return o; }, [[-6, 0, 53, 16], [6, 0, 53, 16]]],
  tanker: [132, c => [part(Y(4, 4, 110), 0x33343a), ...[-38, -10, 18].map(z => part(new THREE.SphereGeometry(13.5, 20, 14), c, 0, 0, z)), part(B(16, 14, 16), 0xb9b4a6, 0, 3, -58), part(B(12, 2, 1), 0xffe2b0, 0, 7, -66.2, 1.6), part(B(24, 20, 18), 0xb9b4a6, 0, 0, 52)], [[-7, 0, 63, 18], [7, 0, 63, 18]]],
  liner: [196, c => [part(Y(15, 17, 140, 20).scale(1, .72, 1), c), part(Y(3, 15, 30, 20).scale(1, .72, 1), c, 0, 0, -85), part(B(20, 9, 70), 0xe9e6dc, 0, 13, 8), part(B(3, 14, 26), 0xd8481f, 0, 22, 46), part(B(50, 3, 26), c, 0, 0, 52), ...rowOf(26, -62, 4.8, 15.9, 1.5, 2), ...rowOf(20, -58, 5.6, 14.8, -4, 2), ...rowOf(13, -24, 5, 10.2, 14, 2.4)], [[-20, 0, 72, 20], [20, 0, 72, 20], [0, 0, 74, 24]]],
};
export function makeShip(kind, seed = 0) {
  mat ||= (() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .35, flatShading: true }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl=glow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGl;'); }; return m; })();
  const [len, f, jets] = kinds[kind], c = HULLS[seed % HULLS.length], key = kind + c; const geo = cache[key] ||= mergeGeometries(f(c)); const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m); const js = jets.map(([x, y, z, s]) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.8, 1.2, 2.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; }), nav = [0xff3020, 0x30ff60].map((q, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: q, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set((i ? 1 : -1) * len * .14, 0, 0); o.scale.setScalar(Math.max(4, len * .07)); g.add(o); return o; });
  g.userData = { len, jets: js, nav }; return g;
}
// Lanes: each ship comes in from far away, slows past the station, waits, then leaves on a new heading.
export class Traffic {
  constructor(parent, seed = 1) {
    this.R = rng(seed); this.g = new THREE.Group(); parent.add(this.g); this.s = []; const mix = [['drone', 9], ['shuttle', 14], ['courier', 11], ['hauler', 6], ['tanker', 3], ['liner', 3]]; let k = 0;
    for (const [kind, n] of mix) for (let i = 0; i < n; i++) { const o = makeShip(kind, k++); this.g.add(o); const q = { o, kind }; this.lane(q); q.t = this.R() * q.T; this.s.push(q); }
  }
  lane(q) {
    const R = this.R, far = () => { const a = R() * 6.283; return V(Math.cos(a), (R() - .5) * .5, Math.sin(a)).multiplyScalar(6000 + R() * 5000); }, big = q.o.userData.len, a = .95 + R() * 3.95, r = 1330 + big + R() * 620, y = (R() - .5) * 2300, /* never in front of the two openings */ b = V(Math.sin(a) * r, y, Math.cos(a) * r), p = q.end ? q.end.clone() : far(); q.end = far(); const tan = V(b.z, 0, -b.x).normalize().multiplyScalar(R() < .5 ? 1300 : -1300);
    q.c1 = new THREE.CubicBezierCurve3(p, p.clone().multiplyScalar(.55), b.clone().sub(tan), b); q.c2 = new THREE.CubicBezierCurve3(b, b.clone().add(tan), q.end.clone().multiplyScalar(.5), q.end); const v = { drone: 190, shuttle: 230, courier: 270, hauler: 150, tanker: 130, liner: 170 }[q.kind]; q.t1 = q.c1.getLength() / v; q.hold = big < 40 ? R() * 5 : 0; q.t2 = q.c2.getLength() / v; q.T = q.t1 + q.hold + q.t2; q.t = 0; q.slow = big < 40;
  }
  update(dt, t) {
    for (const q of this.s) {
      if ((q.t += dt) >= q.T) this.lane(q); const u = q.o.userData; let c = q.c1, k = q.t / q.t1, push = 1; if (q.t > q.t1) { if (q.t < q.t1 + q.hold) { k = 1; push = .1; } else { c = q.c2; k = (q.t - q.t1 - q.hold) / q.t2; } } k = clamp(k); if (q.slow) { if (c === q.c1) { push = k > .75 ? .25 : 1; k = 1 - Math.pow(1 - k, 1.5); } else k = Math.pow(k, 1.5); } c.getPoint(k, q.o.position); const d = c.getTangent(clamp(k, .001, .999)); q.o.lookAt(q.o.parent.localToWorld(q.o.position.clone().sub(d))); for (const j of u.jets) j.material.opacity = push * (.75 + Math.random() * .25); u.nav.forEach((n, i) => n.material.opacity = (t * .8 + i * .5 + q.T) % 1 < .3 ? 1 : .12);
    }
  }
}
