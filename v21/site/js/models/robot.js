// Robot bodies. One builder, shaped by the entry in data/robots.js. Faces -Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { robots } from '../data/robots.js';
import { damp, clamp } from '../core/util.js';

const smoothstep = t => { t = clamp(t); return t * t * (3 - 2 * t); };
// d = the robot's entry, or a changed copy of it (see `me` in core/state.js).
export function makeRobot(id, d = robots[id]) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const hull = new THREE.MeshStandardMaterial({ color: d.hull, roughness: .42, metalness: .15 }), acc = new THREE.MeshStandardMaterial({ color: d.accent, roughness: .45, metalness: .1 }), dark = new THREE.MeshStandardMaterial({ color: 0x26272b, roughness: .55, metalness: .6 }), visor = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .12, metalness: .4 }), eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(d.eye).multiplyScalar(2.2) }), cell = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7dff9a).multiplyScalar(.95) });
  const box = (w, h, dp, m, x, y, z, p = g, r = .06) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, dp, 3, Math.min(r, w / 2.1, h / 2.1, dp / 2.1)), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const cyl = (a, b, h, m, x, y, z, p = g, s = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const sph = (r, m, x, y, z, p = g) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const W = d.w, body = new THREE.Group(); body.position.y = .98; g.add(body);
  box(.6 * W, .5, .42 * W, hull, 0, .08, 0, body, .13); box(.42 * W, .2, .32 * W, dark, 0, -.24, 0, body, .08); box(.34 * W, .16, .03, acc, 0, .16, -.205 * W, body, .012); const lamp = box(.09, .09, .03, eye, .13 * W, -.03, -.205 * W, body, .03); cyl(.09, .1, .1, dark, 0, .37, 0, body);
  const head = new THREE.Group(); head.position.y = .56; body.add(head); box(.44, .33, .36, hull, 0, 0, 0, head, .13); box(.37, .2, .06, visor, 0, .0, -.165, head, .03); const e1 = box(.075, .085, .02, eye, -.085, .0, -.196, head, .02), e2 = box(.075, .085, .02, eye, .085, .0, -.196, head, .02); box(.06, .16, .16, acc, .235, 0, 0, head, .025); box(.06, .16, .16, acc, -.235, 0, 0, head, .025); cyl(.008, .012, .22, dark, .16, .25, .08, head, 6); sph(.024, eye, .16, .37, .08, head);
  box(.42 * W, .44, .2, dark, 0, .08, .29 * W, body, .05); const pack = box(.07, .3, .02, cell, -.12 * W, .08, .29 * W + .105, body, .008); box(.16 * W, .3, .03, acc, .07 * W, .08, .29 * W + .1, body, .012);
  if (d.jet) for (const s of [-1, 1]) { cyl(.09, .1, .5, hull, s * .2, .08, .36, body); cyl(.07, .1, .1, dark, s * .2, -.22, .36, body); }
  if (d.fins) for (const s of [-1, 1]) { const f = box(.03, .3, .34, acc, s * .2, .2, .42, body, .012); f.rotation.z = s * -.5; }
  let lens = null; if (d.light) { const o = cyl(.055, .07, .15, dark, .2 * W, .36, -.12, body); o.rotation.x = Math.PI / 2; const r = cyl(.072, .072, .03, acc, .2 * W, .36, -.19, body); r.rotation.x = Math.PI / 2; lens = cyl(.056, .056, .02, new THREE.MeshBasicMaterial({ color: 0x3a3a36 }), .2 * W, .36, -.21, body); lens.rotation.x = Math.PI / 2; lens.castShadow = false; }
  const flames = []; if (d.jet) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.075, .7, 12, 1, true).rotateX(Math.PI).translate(0, -.62, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, 1.3, 3), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); f.position.set(s * .2, 0, .36); f.visible = false; body.add(f); flames.push(f); }
  const limb = (x, y, leg) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); (leg ? g : body).add(a); const s = Math.sign(x);
    if (leg) { sph(.085, dark, 0, 0, 0, a); box(.15 * W, .3, .17, hull, 0, -.17, 0, a); const k = new THREE.Group(); k.position.y = -.33; a.add(k); sph(.07, dark, 0, 0, 0, k); box(.14 * W, .26, .16, hull, 0, -.15, 0, k); box(.18 * W, .1, .32, acc, 0, -.31, -.05, k, .04); return { a, k }; }
    sph(.11 * W, acc, 0, 0, 0, a); cyl(.05, .05, .26, dark, s * .02, -.15, 0, a); const k = new THREE.Group(); k.position.set(s * .02, -.29, 0); a.add(k); sph(.06, dark, 0, 0, 0, k); box(.13, .26, .14, hull, 0, -.15, 0, k); box(.09, .08, .1, dark, 0, -.31, 0, k, .03); return { a, k };
  };
  const L = { la: limb(-.38 * W, .2), ra: limb(.38 * W, .2), ll: limb(-.15 * W, .74, true), rl: limb(.15 * W, .74, true) };
  // mining tool on the right forearm
  const tool = new THREE.Group(); tool.position.set(0, -.2, 0); L.ra.k.add(tool); cyl(.055, .07, .3, dark, .0, -.08, -.1, tool); cyl(.035, .05, .1, acc, 0, -.26, -.1, tool); const tip = new THREE.Object3D(); tip.position.set(0, -.32, -.1); tool.add(tip); tool.visible = false;
  // machete, held in the same hand when there is something to cut
  const blade = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: .22, metalness: .95 }); blade.position.set(0, -.34, -.02); L.ra.k.add(blade); box(.045, .17, .05, acc, 0, 0, 0, blade, .015); box(.014, .62, .085, steel, 0, -.38, -.02, blade, .006); const point = box(.014, .16, .06, steel, 0, -.7, -.005, blade, .006); point.rotation.x = .3; blade.visible = false;
  g.scale.set(1, d.h, 1); let ph = 0, amp = 0, air = 0, aim = 0, blink = 2;
  root.userData = {
    tip, tool, head, blade, setLight: on => lens?.material.color.setScalar(on ? 3 : .2), setCharge: c => { pack.scale.y = Math.max(.04, c); pack.position.y = .08 - .15 * (1 - c); cell.color.set(c > .25 ? 0x7dff9a : 0xff5030).multiplyScalar(.95); },
    animate(dt, { speed = 0, grounded = true, aiming = false, pitch = 0, t = 0, float = false, low = false, swing = -1, thrust = 0 } = {}) {
      for (const f of flames) { f.visible = thrust > 0; f.scale.set(1, .7 + Math.random() * .7, 1); }
      const chop = swing >= 0; blade.visible = chop; if (chop) { tool.visible = false; aiming = false; }
      amp = damp(amp, grounded && !float ? clamp(speed / 4.5) : 0, 9, dt); air = damp(air, grounded && !float ? 0 : 1, 7, dt); aim = damp(aim, aiming ? 1 : 0, 12, dt); ph += dt * (4.2 + speed * 1.15);
      const s = Math.sin(ph), c = Math.cos(ph), A = amp * .72; L.ll.a.rotation.x = s * A + air * .55; L.rl.a.rotation.x = -s * A + air * .2; L.ll.k.rotation.x = -Math.max(0, -c) * A * 1.4 - air * .9; L.rl.k.rotation.x = -Math.max(0, c) * A * 1.4 - air * .6;
      L.la.a.rotation.set(-s * A * .8 + air * .3, 0, -.12 - air * .5); L.ra.a.rotation.set(THREE.MathUtils.lerp(s * A * .8 + air * .3, 1.35 + pitch, aim), 0, THREE.MathUtils.lerp(.12 + air * .5, 0, aim)); L.la.k.rotation.x = .25 + amp * .4; L.ra.k.rotation.x = THREE.MathUtils.lerp(.25 + amp * .4, .1, aim);
      if (chop) { const k = swing < .42 ? smoothstep(swing / .42) : 1 - smoothstep((swing - .42) / .3); L.ra.a.rotation.set(THREE.MathUtils.lerp(.75, 2.75, k), 0, THREE.MathUtils.lerp(-.75, .45, k)); L.ra.k.rotation.x = THREE.MathUtils.lerp(.15, .85, k); }
      body.position.y = .98 + Math.abs(c) * amp * .045 + Math.sin(t * 1.7) * .006; body.rotation.x = -amp * .1 - (float ? .15 : 0); body.rotation.z = low ? Math.sin(t * 2) * .05 : 0; head.rotation.x = (low ? -.35 : 0) + amp * .05; head.rotation.y = Math.sin(t * .6) * .12 * (1 - amp);
      blink -= dt; const b = blink < .1 ? .1 : 1; if (blink < 0) blink = 2 + Math.random() * 4; e1.scale.y = e2.scale.y = low ? .4 : b; lamp.visible = !low || Math.sin(t * 9) > 0;
    },
  }; return root;
}
