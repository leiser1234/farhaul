// Flight physics and autopilot maths. No scenery in here, so it can be tuned or replaced on its own.
import * as THREE from 'three';
import { V, clamp, damp, smoother, smooth, ease } from '../core/util.js';
const t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), qi = new THREE.Quaternion(), m = new THREE.Matrix4(), UP = V(0, 1, 0);
export const lookQ = (dir, up = UP, o = new THREE.Quaternion()) => { m.lookAt(V(), dir, up); return o.setFromRotationMatrix(m); };

// A body flown by thrusters. You ask for a velocity; the thrusters can only push so hard, so it has weight.
export class FlightBody {
  constructor({ max = 70, accel = 22, turn = 1.1 } = {}) { this.pos = V(); this.vel = V(); this.q = new THREE.Quaternion(); this.acc = V(); this.max = max; this.accel = accel; this.turn = turn; this.wx = this.wy = 0; this.push = V(); }
  // cmd: { x, y, z } -1..1 in ship axes (z = -1 is forward), yaw, pitch rates. g = gravity to hold up against.
  fly(dt, cmd, { g = 0, max = this.max, accel = this.accel, level = false } = {}) {
    this.wy = damp(this.wy, cmd.yaw * this.turn, 5, dt); this.wx = damp(this.wx, cmd.pitch * this.turn, 5, dt);
    if (level) { this.heading = (this.heading ?? 0) + this.wy * dt; q1.setFromAxisAngle(UP, this.heading); t1.set(cmd.x * max, cmd.y * max * .5, cmd.z * max).applyQuaternion(q1); this.demand(dt, t1, accel, g); this.tilt(dt); }
    else { this.q.multiply(q1.setFromEuler(new THREE.Euler(this.wx * dt, this.wy * dt, cmd.roll ? cmd.roll * dt : 0))).normalize(); t1.set(cmd.x * max * .5, cmd.y * max * .5, cmd.z * max).applyQuaternion(this.q); this.demand(dt, t1, accel, g); }
  }
  demand(dt, want, accel, g) { t2.copy(want).sub(this.vel).multiplyScalar(2.2); if (t2.length() > accel) t2.setLength(accel); this.acc.lerp(t2, 1 - Math.exp(-9 * dt)); this.vel.addScaledVector(this.acc, dt); this.pos.addScaledVector(this.vel, dt); this.thrust(accel, g); }
  // Lean into the acceleration, as a hovering craft does.
  tilt(dt) { q1.setFromAxisAngle(UP, this.heading); t1.copy(this.acc).applyQuaternion(qi.copy(q1).invert()); const e = new THREE.Euler(clamp(t1.z * .016, -.3, .3), 0, clamp(-t1.x * .016, -.3, .3)); q1.multiply(qi.setFromEuler(e)); this.q.slerp(q1, 1 - Math.exp(-3.5 * dt)); }
  thrust(ref, g) { t1.copy(this.acc); t1.y += g; t1.applyQuaternion(qi.copy(this.q).invert()); this.push.set(t1.x / ref, t1.y / ref, t1.z / ref); }
}
// Timed path between two points on a smooth curve. Thrusters follow the real acceleration along it.
export class Course {
  constructor(p0, c0, c1, p1, T, { q0, q1, turnIn = .14, level0 = .62, level1 = .93, back = false } = {}) { this.c = new THREE.CubicBezierCurve3(p0.clone(), c0, c1, p1.clone()); this.T = T; this.t = 0; this.q0 = q0.clone(); this.q1 = q1.clone(); this.o = { turnIn, level0, level1, back }; this.last = p0.clone(); this.lv = V(); }
  step(dt, body, g = 0) {
    this.t = Math.min(this.T, this.t + dt); const k = this.t / this.T, s = smoother(k); this.c.getPoint(s, body.pos); if (dt > 0) { t1.copy(body.pos).sub(this.last).divideScalar(dt); t2.copy(t1).sub(this.lv).divideScalar(dt); body.vel.copy(t1); body.acc.lerp(t2, .35); this.lv.copy(t1); this.last.copy(body.pos); }
    const tan = this.c.getTangent(clamp(s, .001, .999)); if (this.o.back) tan.negate(); const up = Math.abs(tan.y) > .96 ? t2.set(0, .2, -1).normalize() : UP, along = lookQ(tan, up); body.q.copy(this.q0).slerp(along, smooth(0, this.o.turnIn, k)); body.q.slerp(this.q1, smooth(this.o.level0, this.o.level1, k)); body.thrust(Math.max(12, this.peak()), g); return this.t >= this.T;
  }
  peak() { return this._p ||= 5.8 * this.c.getLength() / (this.T * this.T); }
}
