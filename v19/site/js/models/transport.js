// Transport ship, about 14 m long. Nose points to -Z, y = 0 is the bottom of the landing legs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, glowTex, clamp, damp, V, rng, ease } from '../core/util.js';
import { plating } from './hull.js';
import { makeCockpit } from './cockpit.js';
import { makeCapsule } from './capsule.js';

const profile = (pts, w, b = .22) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(Math.PI / 2); return g; };
export const EYE = V(0, 2.95, -4.5), CARGO = V(2.75, 0, .9), HATCH = V(-5.3, 0, .5);

export function makeTransport() {
  const g = new THREE.Group(), hull = new THREE.Group(); g.add(hull);
  const tex = plating().clone(); tex.repeat.setScalar(.16);
  const M = { white: new THREE.MeshStandardMaterial({ map: tex, color: 0xf3f0e6, roughness: .5, metalness: .25 }), acc: new THREE.MeshStandardMaterial({ color: 0xf04a1c, roughness: .5, metalness: .15 }), dark: new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: .5, metalness: .65 }), glass: new THREE.MeshStandardMaterial({ color: 0x050709, roughness: .06, metalness: .7 }), steel: new THREE.MeshStandardMaterial({ color: 0x8b8d92, roughness: .35, metalness: .85 }) };
  const add = (geo, m, x = 0, y = 0, z = 0, p = hull) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const rb = (w, h, d, r = .12) => new RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, s = 28) => new THREE.CylinderGeometry(a, b, h, s);
  // hull in two parts with a boarding cabin between them, open to the left when the door slides back
  add(profile([[6.5, 1.75], [6.55, 2.05], [5, 3.15], [3.5, 3.7], [1, 3.7], [1, 1.25], [5.4, 1.25]], 3.5), M.white); add(profile([[-2, 3.7], [-5, 3.7], [-6.1, 3], [-6.1, 1.6], [-5.2, 1.25], [-2, 1.25]], 3.5), M.white);
  add(rb(3.5, .28, 2.7, .05), M.white, 0, 3.8, .5); add(rb(3.5, .3, 2.7, .05), M.dark, 0, 1.15, .5); add(rb(.16, 2.6, 2.7, .03), M.white, 1.68, 2.5, .5);
  const cab = new THREE.Group(); hull.add(cab); const cw = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: .7 }), glowM = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
  add(rb(3.3, .04, 2.36, .01), new THREE.MeshStandardMaterial({ color: 0x4b4a4a, roughness: .6, metalness: .4 }), 0, 1.32, .5, cab); add(rb(3.2, 2.3, .06, .02), cw, 0, 2.48, -.72, cab); add(rb(3.2, 2.3, .06, .02), cw, 0, 2.48, 1.72, cab); add(rb(.06, 2.3, 2.4, .02), cw, 1.58, 2.48, .5, cab);
  add(rb(.95, 1.95, .05, .1), M.dark, -.35, 2.3, -.68, cab); add(rb(.8, 1.78, .03, .08), new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 1, emissive: 0x2a1408 }), -.35, 2.26, -.66, cab); add(rb(.62, .34, .02, .02), glowM([1.5, .55, .22]), -.35, 1.9, -.64, cab); add(rb(.5, .1, .02, .02), glowM([.5, 1.1, 1.1]), -.35, 2.32, -.64, cab); // way through to the cockpit
  for (let i = 0; i < 3; i++) { add(cyl(.34, .34, .1, 24), M.dark, 1.52, 2.1, -.3 + i * .8, cab).rotation.z = Math.PI / 2; add(cyl(.26, .26, .12, 24), glowM([.35, .16, .08]), 1.52, 2.1, -.3 + i * .8, cab).rotation.z = Math.PI / 2; } for (let i = 0; i < 3; i++) { add(rb(.7, 1.7, .3, .04), i % 2 ? M.acc : M.white, -.9 + i * .85, 2.2, 1.54, cab); add(rb(.05, .3, .03, .01), M.steel, -.65 + i * .85, 2.2, 1.37, cab); } add(rb(1.1, .1, .4, .03), new THREE.MeshStandardMaterial({ color: 0x3a3532 }), .85, 1.75, -.46, cab); add(rb(2.8, .04, .12, .01), glowM([2.6, 2.1, 1.5]), 0, 3.6, .1, cab); add(rb(2.8, .04, .12, .01), glowM([2.6, 2.1, 1.5]), 0, 3.6, .95, cab); add(rb(.05, 2.1, .06, .01), glowM([2.2, .6, .22]), -1.6, 2.4, -.62, cab); add(rb(.05, 2.1, .06, .01), glowM([2.2, .6, .22]), -1.6, 2.4, 1.62, cab); cab.children.forEach(o => { o.castShadow = false; });
  add(profile([[5.95, 2.62], [5.02, 3.3], [3.55, 3.86], [3.2, 3.5], [4.9, 2.72]], 2.7, .08), M.glass); for (const s of [-1, 0, 1]) { const b = add(rb(.09, .09, 2.75, .03), M.white, s * .92, 3.33, -4.72); b.rotation.x = -.5; }
  add(profile([[6.62, 1.62], [6.1, 1.95], [4.2, 2.02], [4.2, 1.72], [5.6, 1.36]], 3.7, .06), M.acc);
  for (const s of [-1, 1]) {
    if (s > 0) { add(rb(1.15, 1.5, 7.2, .3), M.white, 2.15, 2.25, .3); add(rb(.1, .34, 6.2, .04), M.acc, 2.76, 2.72, .1); add(rb(.8, .28, 6.6, .1), M.dark, 2.15, 1.42, .3); } else for (const [z, l] of [[-2.05, 2.5], [2.83, 2.14]]) { add(rb(1.15, 1.5, l, .2), M.white, -2.15, 2.25, z); add(rb(.1, .34, l - .2, .04), M.acc, -2.76, 2.72, z); add(rb(.8, .28, l - .2, .1), M.dark, -2.15, 1.42, z); }
    for (const z of [-3.1, 3.7]) { const n = new THREE.Group(); n.position.set(s * 3.55, 2.35, z); hull.add(n); add(cyl(.82, .72, 1.25), M.white, 0, 0, 0, n); add(cyl(.86, .86, .16), M.acc, 0, .34, 0, n); add(cyl(.62, .62, .1), M.dark, 0, .62, 0, n); add(cyl(.42, .62, .5), M.steel, 0, -.82, 0, n); add(rb(1.4, .42, .6, .1), M.dark, -s * .9, .05, 0, n); for (let i = 0; i < 6; i++) { const b = add(rb(.05, .04, 1.1, .01), M.steel, 0, .69, 0, n); b.rotation.y = i * Math.PI / 6; } }
    const mn = add(cyl(.62, .5, 1.3), M.dark, s * 1.02, 2.5, 6.3); mn.rotation.x = Math.PI / 2; const nz = add(new THREE.CylinderGeometry(.72, .5, .7, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x8b8d92, roughness: .35, metalness: .85, side: THREE.DoubleSide }), s * 1.02, 2.5, 7.1); nz.rotation.x = Math.PI / 2; const gl = add(new THREE.CircleGeometry(.49, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .85, 1.6) }), s * 1.02, 2.5, 6.97); gl.castShadow = false;
    const f = add(rb(.14, 1.5, 1.7, .05), M.white, s * 1.15, 4.35, 4.6); f.rotation.x = .35; add(rb(.16, .34, 1.72, .05), M.acc, s * 1.15, 4.96, 4.82).rotation.x = .35;
  }
  add(cyl(1.18, 1.18, .22, 40), M.dark, 0, 3.95, .9); add(cyl(.98, .98, .3, 40), M.steel, 0, 3.95, .9); for (let i = 0; i < 3; i++) { const a = i * 2.094; add(cyl(.33, .33, .06, 24), M.acc, Math.cos(a) * .52, 4.12, .9 + Math.sin(a) * .52); }
  const R = rng(5); for (let i = 0; i < 26; i++) add(rb(.15 + R() * .5, .1 + R() * .14, .2 + R() * .8, .03), R() < .75 ? M.dark : M.steel, (R() - .5) * 2.4, 3.95, -2.4 + R() * 6.6);
  const num = canvasTex(256, 128, (c) => { c.fillStyle = '#26272b'; c.font = '700 110px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('T-07', 128, 68); });
  for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(1.7, .85), new THREE.MeshStandardMaterial({ map: num, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -4 }), s * 2.742, 2.15, -2.1); p.rotation.y = s * Math.PI / 2; p.castShadow = false; }
  // cargo ports on the right side
  const ports = []; for (let i = 0; i < 3; i++) { const z = -.55 + i * 1.02; const r = add(cyl(.42, .42, .12, 30), M.dark, 2.74, 2.1, z); r.rotation.z = Math.PI / 2; const l = add(cyl(.33, .33, .14, 30), new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: .4, metalness: .6, emissive: 0x000000 }), 2.76, 2.1, z); l.rotation.z = Math.PI / 2; ports.push(l); }
  // legs
  const legs = new THREE.Group(); hull.add(legs); for (const x of [-1, 1]) for (const z of [-3.6, 4]) { const l = add(cyl(.09, .11, 1.5, 12), M.steel, x * 1.95, .75, z, legs); l.rotation.z = x * .28; add(cyl(.36, .44, .12, 20), M.dark, x * 2.16, .06, z, legs); add(cyl(.13, .13, .7, 12), M.dark, x * 1.83, 1.2, z, legs).rotation.z = x * .28; }
  // side door and ramp, opposite the cargo ports
  const door = add(rb(.14, 2.3, 2.5, .05), M.white, -1.86, 2.5, .5), stripe = add(rb(.03, .3, 2.5, .01), M.acc, -.08, .2, 0, door); add(rb(.04, .5, .5, .1), M.glass, -.07, .65, 0, door); stripe.castShadow = false;
  const ramp = new THREE.Group(); ramp.position.set(-1.85, 1.3, .5); hull.add(ramp); add(rb(3.0, .1, 1.9, .04), M.dark, -1.5, 0, 0, ramp); for (let i = 0; i < 8; i++) add(rb(.06, .03, 1.7, .01), M.acc, -.35 - i * .35, .06, 0, ramp); for (const q of [-1, 1]) add(rb(2.9, .05, .05, .02), glowM([2, .7, .3]), -1.5, .07, q * .92, ramp).castShadow = false;
  // flames
  const flames = {}, fg = new THREE.ConeGeometry(1, 1, 20, 6, true); fg.translate(0, .5, 0);
  { const p = fg.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i)), k = Math.pow(1 - t, 1.7); c.set([k * (.35 + .65 * (1 - t)), k * .62, k * 1], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const flame = (n, x, y, z, dir, r, len) => { const f = new THREE.Group(); f.position.set(x, y, z); f.quaternion.setFromUnitVectors(V(0, 1, 0), dir); for (const [a, b, i] of [[1, 1, 1.6], [.55, .62, 5]]) { const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(i, i, i), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.scale.set(r * a, len * b, r * a); f.add(m); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.8, 1.1, 2), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(r * 5); f.add(s); f.visible = false; hull.add(f); (flames[n] ||= []).push({ f, s, k: 0 }); };
  for (const s of [-1, 1]) { flame('rear', s * 1.02, 2.5, 7.4, V(0, 0, 1), .6, 6.5); flame('front', s * 1.35, 1.75, -5.9, V(0, 0, -1), .18, 2.4); for (const z of [-3.1, 3.7]) { flame('down', s * 3.55, 1.25, z, V(0, -1, 0), .48, 4); flame('up', s * 3.55, 3.05, z, V(0, 1, 0), .2, 1.4); } flame(s > 0 ? 'left' : 'right', s * 2.8, 2.2, -3.9, V(s, 0, 0), .13, 1.5); flame(s > 0 ? 'left' : 'right', s * 2.8, 2.2, 5, V(s, 0, 0), .13, 1.5); }
  const nav = []; for (const [x, y, z, c] of [[-4.4, 2.6, 3.7, 0xff3020], [4.4, 2.6, 3.7, 0x30ff60], [0, 5.2, 5.4, 0xffffff]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(x, y, z); s.scale.setScalar(.9); hull.add(s); nav.push(s); }
  const pit = makeCockpit(EYE); pit.visible = false; g.add(pit);
  // loading arm: a capsule that swings out of the cargo side
  const arm = new THREE.Group(); arm.visible = false; hull.add(arm); const cap = makeCapsule(); arm.add(cap); add(rb(.2, .2, 1.6, .05), M.steel, -.55, .0, 0, arm);
  let gear = 1, rp = 0, tt = 0;
  g.userData = {
    ports, cap, arm, target: { gear: 1, ramp: 0 },
    cockpit(on) { pit.visible = on; hull.visible = !on; },
    setPorts(list, res, part = []) { ports.forEach((p, i) => { const r = res[list[i] || part[i - list.length]]; p.material.emissive.set(r ? r.color : 0); p.material.emissiveIntensity = r ? i < list.length ? 1.6 : .45 : 0; }); },
    // a = acceleration demand in ship axes, 0..1 each way
    thrust(x, y, z) { const S = (n, v) => { for (const q of flames[n]) q.k = clamp(v); }; S('rear', -z); S('front', z); S('down', y); S('up', -y); S('right', x); S('left', -x); },
pit: pit.userData,
    update(dt) {
      tt += dt; const T = this.target; gear = damp(gear, T.gear, 2.5, dt); rp = damp(rp, T.ramp, 2.5, dt); legs.position.y = (1 - gear) * 1.25; legs.scale.y = .35 + .65 * gear; ramp.rotation.z = -1.5 + rp * 1.95; ramp.scale.x = .72 + .28 * rp; door.position.z = .5 - ease(clamp(rp * 1.6)) * 2.2; door.position.x = -1.86 - Math.min(1, rp * 8) * 1.02; cab.visible = rp > .02;
      for (const n in flames) for (const q of flames[n]) { q.f.visible = q.k > .02; if (q.f.visible) { const f = .86 + Math.random() * .28; q.f.scale.set(.75 + q.k * .35, (.2 + q.k) * f, .75 + q.k * .35); q.s.material.opacity = q.k * .75 * f; } } nav.forEach((n, i) => n.visible = (tt * .9 + i * .33) % 1 < .16 || i < 2);
    },
  }; return g;
}
