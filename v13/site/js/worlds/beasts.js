// Animals made of a few moving parts, drawn as instances so a whole herd costs little.
// new Herd(parent, spec, n): spec = { mat, parts: [{ geo, at, mat, tail }], legs: [{ at, upper, lower, knee, phase }], swing, bend, step, ... }. Models face -Z and stand on y = 0. part 0 is the body, part 1 the neck and head.
import * as THREE from 'three';
import { V, rng, canvasTex, damp, clamp, angDelta } from '../core/util.js';
import { clock } from './common.js';
// Skin for tube(): u runs along the body, v goes round it (0.25 is the back, 0.75 the belly).
export function skin(base, back, belly, { seed = 1, marks = 'stripes', spot = null, rough = .8 } = {}) {
  const R = rng(seed), map = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const b = g.createLinearGradient(0, h * .02, 0, h * .48); b.addColorStop(0, belly + '00'); b.addColorStop(.5, belly); b.addColorStop(1, belly + '00'); g.fillStyle = b; g.fillRect(0, 0, w, h * .5); const t = g.createLinearGradient(0, h * .5, 0, h); t.addColorStop(0, back + '00'); t.addColorStop(.5, back); t.addColorStop(1, back + '00'); g.fillStyle = t; g.fillRect(0, h * .5, w, h * .5);
    for (let i = 0; i < 6500; i++) { g.fillStyle = R() < .5 ? `rgba(0,0,0,${R() * .1})` : `rgba(255,240,210,${R() * .08})`; const s = 1.5 + R() * 5; g.beginPath(); g.ellipse(R() * w, R() * h, s, s * .7, R() * 3, 0, 7); g.fill(); }
    if (marks === 'stripes') for (let i = 0; i < 26; i++) { const x = (i + R() * .5) / 26 * w, l = h * (.13 + R() * .12); g.fillStyle = back; g.globalAlpha = .75; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - 9, h * .75); g.quadraticCurveTo(x + 6, h * .75 + s * l * .6, x + 14 + R() * 14, h * .75 + s * l); g.quadraticCurveTo(x + 14, h * .75 + s * l * .5, x + 15, h * .75); g.fill(); } g.globalAlpha = 1; }
    else for (let i = 0; i < 190; i++) { const y = h * (.52 + R() * .46), x = R() * w, s = 4 + R() * R() * 22; g.fillStyle = back; g.globalAlpha = .7; g.beginPath(); g.ellipse(x, y, s * 1.3, s, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (spot) for (let i = 0; i < 60; i++) { g.fillStyle = spot; g.beginPath(); g.arc(R() * w, h * (.5 + (R() < .5 ? .07 : .43) + R() * .05), 3 + R() * 5, 0, 7); g.fill(); }
  }, { repeat: [1, 1] }); return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: rough, metalness: 0, envMapIntensity: 0, side: THREE.DoubleSide });
}
// A tail that sways more towards its tip (+Z).
export function tailMat(m, len, amp) { const q = m.clone(); q.customProgramCacheKey = () => ['tail', len, amp].join(); q.onBeforeCompile = s => { s.uniforms.uClk = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uClk;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float t=clamp(position.z/${len.toFixed(1)},0.,1.),h=instanceMatrix[3].x*.13+instanceMatrix[3].z*.07;transformed.x+=sin(uClk*.9+h-t*2.4)*${amp.toFixed(2)}*t*t;transformed.y+=sin(uClk*.6+h)*${(amp * .2).toFixed(2)}*t*t;}`); }; return q; }
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = V(), S = V(), ONE = V(1, 1, 1), W = V();
export class Herd {
  constructor(parent, spec, n) {
    this.spec = spec; this.list = []; const im = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); return m; };
    this.parts = spec.parts.map(p => im(p.geo, p.mat || spec.mat)); this.legs = spec.legs.map(l => [im(l.upper, l.mat || spec.mat), im(l.lower, l.mat || spec.mat)]);
  }
  add(o) { this.list.push({ x: 0, y: 0, z: 0, yaw: 0, s: 1, v: 0, ph: Math.random() * 6, amp: 0, down: 0, side: 0, pitch: 0, foot: 0, ...o }); return this.list[this.list.length - 1]; }
  // Writes every animal's pose. Set x, y, z, yaw, v (speed), down (neck down, 0 to 1) and side (neck turn) beforehand. onStep(animal) runs each time a foot lands.
  pose(dt, onStep) {
    const K = this.spec; this.list.forEach((a, i) => {
      a.amp = damp(a.amp, clamp(a.v / K.walk), 3, dt); a.ph += dt * a.v * K.step / a.s; const s = Math.sin(a.ph), bob = Math.abs(Math.cos(a.ph)) * a.amp * (K.bob || .04); const f = Math.floor(a.ph / Math.PI); if (f !== a.foot) { a.foot = f; if (a.amp > .3) onStep?.(a); }
      E.set(a.pitch, a.yaw, s * a.amp * (K.roll || .015)); A.compose(P.set(a.x, a.y + bob * a.s, a.z), Q.setFromEuler(E), S.setScalar(a.s));
      this.parts.forEach((m, j) => { const p = K.parts[j]; if (j === 0) { m.setMatrixAt(i, p.at ? B.multiplyMatrices(A, T.makeTranslation(...p.at)) : A); return; } if (j === 1) E.set(-a.down * K.bend + Math.sin(clock.value * .5 + i) * .03 + s * a.amp * .03, a.side, 0); else E.set(0, p.tail ? Math.sin(a.ph * .5) * .06 * a.amp - a.side * .15 : 0, 0); T.compose(W.set(...p.at), Q.setFromEuler(E), ONE); m.setMatrixAt(i, B.multiplyMatrices(A, T)); });
      this.legs.forEach(([u, l], j) => { const L = K.legs[j], q = a.ph + L.phase, h = Math.sin(q) * K.swing * a.amp, k = Math.max(0, Math.cos(q)) * K.knee * a.amp; E.set(h, 0, 0); T.compose(W.set(...L.at), Q.setFromEuler(E), ONE); B.multiplyMatrices(A, T); u.setMatrixAt(i, B); E.set(-k, 0, 0); T.compose(W.set(...L.knee), Q.setFromEuler(E), ONE); l.setMatrixAt(i, B.multiply(T)); });
    }); for (const m of [...this.parts, ...this.legs.flat()]) { m.count = this.list.length; m.instanceMatrix.needsUpdate = true; }
  }
  show(v) { for (const m of [...this.parts, ...this.legs.flat()]) m.visible = v; }
}
// A closed walking route through [x, z] points. at(s) gives the place and direction s metres along it.
export class Route { constructor(pts) { this.c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1])), true); this.len = this.c.getLength(); this.p = V(); this.t = V(); } at(s) { const u = ((s / this.len) % 1 + 1) % 1; this.c.getPointAt(u, this.p); this.c.getTangentAt(u, this.t); return this; } }
// Walk an animal along its route, `off` metres to the side. It waits when the robot stands in its way.
export function follow(a, dt, H, robot, { speed, stop = 0, reach = 5 }) {
  const r = a.route.at(a.d), nx = -r.t.z, nz = r.t.x, x = r.p.x + nx * a.off, z = r.p.z + nz * a.off, dx = robot ? robot.x - a.x : 1e9, dz = robot ? robot.z - a.z : 1e9, far = Math.hypot(dx, dz), ahead = -(Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz) > 0, wait = far < reach * a.s && ahead; a.v = damp(a.v, wait || stop ? 0 : speed, 1.2, dt); a.d += a.v * dt; a.yaw += angDelta(a.yaw, Math.atan2(-r.t.x, -r.t.z)) * (1 - Math.exp(-1.5 * dt)); a.x = damp(a.x, x, 2, dt); a.z = damp(a.z, z, 2, dt); const h = H(a.x, a.z), fx = -Math.sin(a.yaw) * 2, fz = -Math.cos(a.yaw) * 2; a.y = damp(a.y || h, h, 5, dt); a.pitch = damp(a.pitch, Math.atan2(H(a.x + fx, a.z + fz) - H(a.x - fx, a.z - fz), 4) * .7, 2, dt); a.side = damp(a.side, far < 26 && ahead ? clamp(angDelta(a.yaw, Math.atan2(-dx, -dz)), -.6, .6) : Math.sin(clock.value * .21 + a.off) * .25, 1, dt); return far;
}
