// Flight physics and autopilot maths. No scenery in here, so it can be tuned or replaced on its own.
// Heading and pitch are kept as plain angles, so nothing can ever end up rolled to one side.
import * as THREE from 'three';
import { V, clamp, damp, lerp, smoother, smooth, angDelta } from '../core/util.js';
const t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), qi = new THREE.Quaternion(), m = new THREE.Matrix4(), UP = V(0, 1, 0), eu = new THREE.Euler(0, 0, 0, 'YXZ');
export const lookQ = (dir, up = UP, o = new THREE.Quaternion()) => { m.lookAt(V(), dir, up); return o.setFromRotationMatrix(m); };
export const yawPitch = (yaw, pitch, o = new THREE.Quaternion()) => o.setFromEuler(eu.set(pitch, yaw, 0, 'YXZ'));
export const anglesOf = d => ({ yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(clamp(d.y / (d.length() || 1), -1, 1)) });

// A body flown by thrusters. You ask for a velocity; the thrusters can only push so hard, so it has weight.
export class FlightBody {
  constructor({ max = 70, accel = 22, turn = 1.1, lag = 5 } = {}) { Object.assign(this, { max, accel, turn, lag }); this.pos = V(); this.vel = V(); this.q = new THREE.Quaternion(); this.acc = V(); this.push = V(); this.yaw = this.pitch = this.wx = this.wy = 0; this.ref = new THREE.Quaternion(); }
  // Take heading and pitch from the current direction, measured in the frame `ref` (whose up counts as up).
  settle(ref) { if (ref) this.ref.copy(ref); t1.set(0, 0, -1).applyQuaternion(this.q).applyQuaternion(qi.copy(this.ref).invert()); const a = anglesOf(t1); this.yaw = a.yaw; this.pitch = a.pitch; this.wx = this.wy = 0; }
  // cmd: { x, y, z } -1..1 in ship axes (z = -1 is forward), yaw and pitch rates.
  fly(dt, cmd, { g = 0, max = this.max, accel = this.accel, level = false, side = .5 } = {}) {
    this.wy = damp(this.wy, cmd.yaw * this.turn, this.lag, dt); this.wx = damp(this.wx, cmd.pitch * this.turn, this.lag, dt); this.yaw += this.wy * dt; this.pitch = level ? damp(this.pitch, 0, 3, dt) : clamp(this.pitch + this.wx * dt, -1.45, 1.45); yawPitch(this.yaw, level ? 0 : this.pitch, q1).premultiply(this.ref); t1.set(cmd.x * max * (level ? 1 : side), cmd.y * max * .5, cmd.z * max).applyQuaternion(q1); this.demand(dt, t1, accel, g); if (level) this.tilt(dt); else this.q.slerp(q1, 1 - Math.exp(-14 * dt));
  }
  // Hand flying with a setup from data/handling.js that has `glide`: forward, sideways and up are each steered on their own,
  // so the ship can hold a corner, brake hard and still speed up gently. alt = height above the ground, calm = share of the leaning to show.
  glide(dt, cmd, { g = 0, max, accel, level = false, alt = 1e9, H, calm = 1 }) {
    const ex = v => Math.abs(v) > 1 ? v : v * (1 - H.soft) + v * v * v * H.soft, rate = H.turn * lerp(1, H.fast, smooth(20, 160, this.vel.length())), cap = (v, m) => clamp(v, -m, m); this.wy = damp(this.wy, ex(cmd.yaw) * rate, H.lag, dt); this.wx = damp(this.wx, ex(cmd.pitch) * rate, H.lag, dt); this.yaw += this.wy * dt; this.pitch = level ? damp(this.pitch, 0, 3, dt) : clamp(this.pitch + this.wx * dt, -1.45, 1.45);
    yawPitch(this.yaw, level ? 0 : this.pitch, q1).premultiply(this.ref); qi.copy(q1).invert(); t1.set(ex(cmd.x) * max * (level ? .75 : .5), ex(cmd.y) * max * .55, ex(cmd.z) * max); if (level) t1.y = Math.max(t1.y, -(H.sink[0] + H.sink[1] * Math.max(0, alt))); t2.copy(this.vel).applyQuaternion(qi); const slow = Math.abs(t1.z) < Math.abs(t2.z) || t1.z * t2.z < 0;
    t2.set(cap((t1.x - t2.x) * H.gain, accel * H.grip), cap((t1.y - t2.y) * H.gain, accel * H.climb), cap((t1.z - t2.z) * H.gain, accel * (slow ? H.stop : H.push))).applyQuaternion(q1); this.acc.lerp(t2, 1 - Math.exp(-H.quick * dt)); this.vel.addScaledVector(this.acc, dt); this.pos.addScaledVector(this.vel, dt); this.thrust(accel * 1.5, g);
    t1.copy(this.acc).applyQuaternion(qi.copy(q1).invert()); q1.multiply(qi.setFromEuler(new THREE.Euler(cap(t1.z * .009, H.nod) * calm, 0, cap(-t1.x * .0095, H.bank) * calm))); this.q.slerp(q1, 1 - Math.exp(-(level ? 6 : 10) * dt));
  }
  demand(dt, want, accel, g) { t2.copy(want).sub(this.vel).multiplyScalar(2.2); if (t2.length() > accel) t2.setLength(accel); this.acc.lerp(t2, 1 - Math.exp(-9 * dt)); this.vel.addScaledVector(this.acc, dt); this.pos.addScaledVector(this.vel, dt); this.thrust(accel, g); }
  // The craft leans a little into its acceleration. The camera never does.
  tilt(dt) { yawPitch(this.yaw, 0, q1); t1.copy(this.acc).applyQuaternion(qi.copy(q1).invert()); q1.multiply(qi.setFromEuler(new THREE.Euler(clamp(t1.z * .012, -.2, .2), 0, clamp(-t1.x * .01, -.16, .16)))); this.q.slerp(q1, 1 - Math.exp(-4 * dt)); }
  thrust(ref, g) { t1.copy(this.acc); t1.y += g; t1.applyQuaternion(qi.copy(this.q).invert()); this.push.set(t1.x / ref, t1.y / ref, t1.z / ref); }
}
// Timed path on a smooth curve. Thrusters follow the real acceleration along it.
export class Course {
  constructor(p0, c0, c1, p1, T, { q0, q1, turnIn = .14, level0 = .62, level1 = .93 } = {}) { this.c = new THREE.CubicBezierCurve3(p0.clone(), c0, c1, p1.clone()); this.T = T; this.t = 0; this.q0 = q0.clone(); this.q1 = q1.clone(); this.o = { turnIn, level0, level1 }; this.last = p0.clone(); this.lv = V(); this.len = this.c.getLength(); }
  step(dt, body, g = 0) {
    this.t = Math.min(this.T, this.t + dt); const k = this.t / this.T, s = smoother(k); this.c.getPoint(s, body.pos); if (dt > 0) { t1.copy(body.pos).sub(this.last).divideScalar(dt); t2.copy(t1).sub(this.lv).divideScalar(dt); body.vel.copy(t1); body.acc.lerp(t2, .35); this.lv.copy(t1); this.last.copy(body.pos); }
    const tan = this.c.getTangent(clamp(s, .001, .999)), up = Math.abs(tan.y) > .96 ? t2.set(0, .2, -1).normalize() : UP, along = lookQ(tan, up); body.q.copy(this.q0).slerp(along, smooth(0, this.o.turnIn, k)); body.q.slerp(this.q1, smooth(this.o.level0, this.o.level1, k)); body.thrust(Math.max(12, 5.8 * this.len / (this.T * this.T)), g); return this.t >= this.T;
  }
}
// Change of mind: starts from any position and speed, and flows to a stop at p1. Height finishes first, so arrivals flatten out.
export class Detour {
  constructor(body, p1, { q1, early = .88 } = {}) { this.p0 = body.pos.clone(); this.v0 = body.vel.clone(); this.p1 = p1.clone(); this.q1 = q1.clone(); const D = this.p0.distanceTo(p1), v = this.v0.length(); this.T = clamp(D / 760 + v / 42, 14, 90); this.Ty = this.T * early; this.t = 0; this.ref = Math.max(14, 5.8 * D / this.T ** 2); this.last = this.v0.clone(); }
  axis(a, t, T) { const u = clamp(t / T), p0 = this.p0[a], p1 = this.p1[a], v = this.v0[a] * T, d = p1 - p0, c3 = 10 * d - 6 * v, c4 = -15 * d + 8 * v, c5 = 6 * d - 3 * v; return [p0 + v * u + c3 * u ** 3 + c4 * u ** 4 + c5 * u ** 5, u >= 1 ? 0 : (v + 3 * c3 * u * u + 4 * c4 * u ** 3 + 5 * c5 * u ** 4) / T]; }
  step(dt, body, g = 0) {
    this.t = Math.min(this.T, this.t + dt); for (const a of ['x', 'y', 'z']) { const [p, v] = this.axis(a, this.t, a === 'y' ? this.Ty : this.T); body.pos[a] = p; body.vel[a] = v; } if (dt > 0) { t2.copy(body.vel).sub(this.last).divideScalar(dt); body.acc.lerp(t2, .3); this.last.copy(body.vel); } const v = body.vel.length(), k = this.t / this.T; if (k < .78 && v > 40 && Math.abs(body.vel.y / v) < .97) q1.copy(lookQ(t1.copy(body.vel).normalize())); else q1.copy(this.q1); body.q.slerp(q1, 1 - Math.exp(-1.5 * dt)); body.thrust(this.ref, g); return this.t >= this.T;
  }
}
