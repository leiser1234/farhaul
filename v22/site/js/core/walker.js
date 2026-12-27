// Walking and the first/third person camera. Used in every room and on every planet.
import * as THREE from 'three';
import { V, clamp, damp, angDelta } from './util.js';
import { input } from './input.js';
import { state, save } from './state.js';
import { audio } from './audio.js';
const f = V(), r = V(), tgt = V(), want = V();
export class Walker {
  constructor(robot) { this.robot = robot; this.pos = V(); this.vel = V(); this.yaw = 0; this.pitch = -.08; this.heading = 0; this.grounded = true; this.camPos = V(); this.dist = 3.9; this.stride = 0; this.fuel = 1; this.thrust = 0; }
  get first() { return !!(state.settings.first || this.forceFirst); }
  place(x, y, z, yaw) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = this.heading = yaw; this.pitch = -.1; this.snap = true; }
  // env: { grip (how quickly you get going, 11 is normal), gravity, ground(x,z), resolve(pos), walk, run, jump, limp, jet }. jet = the body has a jetpack: hold jump in the air to climb.
  update(dt, env, active = true) {
    if (active) { this.yaw -= input.look.x + input.turn * dt * 2.1; this.pitch = clamp(this.pitch - input.look.y, -1.35, 1.25); if (input.eat('view')) { state.settings.first = !state.settings.first; save(); this.snap = true; } if (input.eat('reset')) this.pitch = -.08; }
    let mx = active ? input.move.x : 0, my = active ? input.move.y : 0; const L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
    const sp = (input.run && !env.limp ? env.run : env.walk) * (env.limp ? .45 : 1); f.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); r.set(-f.z, 0, f.x); want.set(0, 0, 0).addScaledVector(f, my * sp * (my < 0 ? .7 : 1)).addScaledVector(r, mx * sp * .85);
    const jet = active && env.jet && !env.limp && !this.grounded && input.hop && this.fuel > 0, k = this.grounded ? env.grip || 11 : jet ? 3.2 : 1.4; this.thrust = jet ? 1 : 0; this.fuel = jet ? Math.max(0, this.fuel - dt / (env.jetTime || 2.8)) : clamp(this.fuel + dt * (this.grounded ? .9 : 0)); this.vel.x = damp(this.vel.x, want.x, k, dt); this.vel.z = damp(this.vel.z, want.z, k, dt); this.jumped = false;
    if (active && this.grounded && input.eat('jump') && !env.limp) { this.vel.y = env.jump; this.grounded = false; this.jumped = true; }
    if (jet) this.vel.y = Math.min(Math.max(this.vel.y, 6.2), this.vel.y + 13 * dt); else this.vel.y -= env.gravity * dt; this.pos.addScaledVector(this.vel, dt); env.resolve?.(this.pos); const g = env.ground(this.pos.x, this.pos.z); this.landed = 0;
    if (this.pos.y <= g || (this.grounded && this.vel.y <= 0 && this.pos.y - g < .35)) { if (!this.grounded) this.landed = -this.vel.y; this.pos.y = g; this.vel.y = Math.min(0, Math.max(this.vel.y, -.5)); this.grounded = true; } else this.grounded = false;
    const s = this.speed = Math.hypot(this.vel.x, this.vel.z); if (this.first || env.aim) this.heading = this.yaw; else if (s > .4 && L > .1) this.heading += angDelta(this.heading, Math.atan2(-this.vel.x, -this.vel.z)) * (1 - Math.exp(-10 * dt));
    this.robot.position.copy(this.pos); this.robot.rotation.y = this.heading; if (this.grounded && s > .5) { this.stride += s * dt; if (this.stride > 1.35) { this.stride = 0; audio.sfx('step'); this.stepped = true; } else this.stepped = false; } else this.stepped = false;
  }
  camera(cam, dt, clampCam) {
    const h = this.first ? 1.52 : 1.5, cp = Math.cos(this.pitch); f.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp); tgt.copy(this.pos); tgt.y += h; this.robot.visible = !this.first && !this.hidden;
    if (this.first) { this.camPos.copy(tgt).addScaledVector(f, .12); if (this.grounded) this.camPos.y += Math.abs(Math.sin(this.stride * 2.3)) * .035; } else { r.set(-f.z, 0, f.x).normalize(); tgt.addScaledVector(r, .75); want.copy(tgt).addScaledVector(f, -this.dist); clampCam?.(want, tgt); if (this.snap) this.camPos.copy(want); else { const k = 1 - Math.exp(-22 * dt); this.camPos.lerp(want, k); clampCam?.(this.camPos, tgt); } }
    this.snap = false; cam.position.copy(this.camPos); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
