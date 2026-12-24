// Charges: small discs you stick to a surface, step back from, and set off.
import * as THREE from 'three';
import { V, clamp, lerp, ease, rng } from '../core/util.js';
import { engine } from '../core/engine.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
export const BLAST = 8.5;                       // metres to stand clear
export class Charges {
  constructor(scene, puffs, sparks) {
    this.scene = scene; this.puffs = puffs; this.sparks = sparks; const g = this.disc = new THREE.Group(), M = o => new THREE.MeshStandardMaterial(o), add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(.15, .17, .045, 28), M({ color: 0x2b2b2f, roughness: .5, metalness: .6 }), .03); add(new THREE.CylinderGeometry(.11, .13, .03, 28), M({ color: 0xe64a1c, roughness: .5 }), .06); this.eye = add(new THREE.CylinderGeometry(.035, .035, .02, 14), new THREE.MeshBasicMaterial({ color: 0xff3010 }), .08); g.visible = false; scene.add(g); this.armed = false; this.t = 0;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(BLAST - .16, BLAST, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .6, .2), transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.ring.visible = false; scene.add(this.ring); this.light = new THREE.PointLight(0xffb060, 0, 60, 1.4); scene.add(this.light);
    const n = 90; this.bits = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.5, 0), M({ color: 0xffffff, roughness: .7 }), n); this.bits.count = 0; this.bits.castShadow = true; this.bits.frustumCulled = false; scene.add(this.bits); this.b = Array.from({ length: n }, () => ({ p: V(), v: V(), r: V(), w: V(), s: 0 }));
  }
  reset() { this.armed = false; this.disc.visible = this.ring.visible = false; this.light.intensity = 0; this.bits.count = 0; }
  place(p, n = V(0, 1, 0)) { this.disc.position.copy(p); this.disc.quaternion.setFromUnitVectors(V(0, 1, 0), n); this.ring.position.copy(p); this.ring.position.y += .12; this.disc.visible = this.ring.visible = this.armed = true; this.t = 0; audio.sfx('clunk'); audio.sfx('ping'); input.rumble(.3, 60); }
  // opt: { color, dust, floor(x,z), gravity }
  blow(opt = {}) {
    const p = this.disc.position.clone(), R = Math.random; this.armed = false; this.disc.visible = this.ring.visible = false; audio.sfx('boom'); engine.shake = 1.4; input.rumble(1, 420); this.light.position.copy(p).y += 2; this.light.intensity = 900; this.flash = 1; this.opt = opt;
    for (let i = 0; i < 34; i++) { const a = R() * 6.28, s = 3 + R() * 9; this.puffs.emit(p, V(Math.cos(a) * s, 3 + R() * 11, Math.sin(a) * s), { color: opt.dust ?? 0xffffff, life: 1.6 + R() * 1.6, s0: 1.4, s1: 8, a: .55, g: 3 }); } for (let i = 0; i < 40; i++) this.sparks.emit(p, V((R() - .5) * 26, R() * 22, (R() - .5) * 26), { color: 0xffb060, life: .7 + R() * .6, s0: .6, s1: .05, a: 1, g: 12 });
    this.bits.material.color.set(opt.color ?? 0xcccccc); this.bits.count = this.b.length; for (const b of this.b) { const a = R() * 6.28, s = 2 + R() * 11; b.p.copy(p).add(V(Math.cos(a) * R() * 2.4, .2, Math.sin(a) * R() * 2.4)); b.v.set(Math.cos(a) * s, 5 + R() * 13, Math.sin(a) * s); b.r.set(R() * 6, R() * 6, R() * 6); b.w.set(R() * 8 - 4, R() * 8 - 4, R() * 8 - 4); b.s = .12 + R() * R() * 1.1; b.t = 0; b.on = true; } return p;
  }
  update(dt) {
    this.t += dt; if (this.armed) { const f = Math.sin(this.t * 9) > 0; this.eye.material.color.setRGB(f ? 4 : .4, f ? .7 : .05, f ? .2 : .02); this.ring.material.opacity = .3 + .25 * Math.sin(this.t * 5); if (Math.floor(this.t * 1.4) !== this.bp) { this.bp = Math.floor(this.t * 1.4); audio.tone(1500, 1480, .06, .05, 'square'); } } if (this.flash > 0) { this.flash -= dt * 1.8; this.light.intensity = Math.max(0, this.flash) ** 2 * 900; }
    if (this.bits.count) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), g = this.opt.gravity || 9.8; let live = false; this.b.forEach((b, i) => { if (b.on) { live = true; b.t += dt; b.v.y -= g * dt; b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt); const f = (this.opt.floor?.(b.p.x, b.p.z) ?? 0) + b.s * .3; if (b.p.y < f) { b.p.y = f; b.v.y *= -.28; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.4); if (Math.abs(b.v.y) < .8) b.v.y = 0; } if (b.t > 7) b.on = false; } const s = b.s * clamp((7.2 - b.t) / 1.5); e.set(b.r.x, b.r.y, b.r.z); M.compose(b.p, q.setFromEuler(e), V(s, s * .7, s)); this.bits.setMatrixAt(i, M); }); this.bits.instanceMatrix.needsUpdate = true; if (!live) this.bits.count = 0; }
  }
}
