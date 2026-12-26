// Call the ship while you are on foot: it takes off by itself, flies over and lands at the nearest safe place.
// Only for ships with `summon: true` in data/ships.js. Hold the button for half a second, so it cannot happen by accident.
// A planet needs nothing for this. It uses the planet's canLand, floor and roof. Tall things without a roof can be given in `high(x, z)`.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { input } from '../core/input.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { state, save } from '../core/state.js';
import { ships } from '../data/ships.js';
import { V, clamp, lerp, smooth, smoother, angDelta } from '../core/util.js';
import { yawPitch } from './flight.js';
const NEAR = 12.5, FAR = 420, q = new THREE.Quaternion();
export class Summon {
  constructor(world) { this.w = world; this.on = null; this.held = 0; }
  get has() { return !!ships[state.ship]?.summon; }
  drop() { this.on = null; this.held = 0; this.did = false; }
  // Highest thing at a spot: ground or water, trees, rocks.
  top(x, z) { const B = this.w.biome, T = this.w.terrain; return Math.max(T.height(x, z), B?.floor?.(x, z) ?? -1e9) + Math.max(B?.roof?.(x, z) || 0, B?.high?.(x, z) || 0); }
  good(x, z) {
    const W = this.w, B = W.biome, T = W.terrain; if (!W.roam && W.away({ x, z }) > 950) return false; if (B?.canLand && !B.canLand(x, z)) return false; if (B?.roof?.(x, z) || B?.high?.(x, z)) return false; const h = T.height(x, z); if (B?.floor && B.floor(x, z) > h + .3) return false;
    let a = h, b = h; for (let i = 0; i < 8; i++) { const y = T.height(x + Math.cos(i * .785) * 5.5, z + Math.sin(i * .785) * 5.5); a = Math.min(a, y); b = Math.max(b, y); } if (b - a > 2.6) return false;
    if (W.surface.nodes.some(n => n.left > 0 && !n.sub && Math.hypot(n.x - x, n.z - z) < 9.5)) return false; if (W.charges.armed && Math.hypot(W.charges.disc.position.x - x, W.charges.disc.position.z - z) < 14) return false; return !B?.herds?.some(l => l.list.some(c => Math.hypot(c.x - x, c.z - z) < 12));
  }
  // The nearest place to the robot, looking outwards in rings.
  find() { const p = this.w.walker.pos; for (let r = NEAR; r < FAR; r += r < 60 ? 2.5 : 6) { const n = Math.min(72, Math.ceil(r * 6.283 / 4)), o = Math.random() * 6; for (let i = 0; i < n; i++) { const a = o + i / n * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.good(x, z)) return { x, z, r }; } } return null; }
  // Where there is no ground it simply comes and hovers beside you.
  callSky(auto) {
    const W = this.w, p = W.biome.swim.body.pos, b = W.body, d = p.distanceTo(b.pos); if (d < (auto ? 15 : 22)) { if (!auto) { ui.toast('The ship is right here.', 4); audio.sfx('no'); } return; } const s = b.pos.clone().sub(p).setY(0).normalize(); if (!s.lengthSq()) s.set(1, 0, 0); const to = p.clone().addScaledVector(s, 10.5); to.y = clamp(p.y - 1.7, W.biome.sky.lo + 10, W.biome.sky.hi - 10); const yaw = Math.atan2(p.z - to.z, -(p.x - to.x)), go = clamp(d / 46 + 2.5, 3.5, 16);
    this.on = { sky: true, off: to.clone().sub(p), t: 0, T: go, go, a: b.pos.clone(), b: to, yaw0: b.heading || 0, yaw, way: Math.atan2(-(to.x - b.pos.x), -(to.z - b.pos.z)), v: V() }; this.used = true; W.ship.userData.target = { gear: 0, ramp: 0 }; audio.sfx('warp'); audio.sfx('ok'); if (!auto) ui.toast('The ship is on its way.', 4);
  }
  call(auto) {
    if (this.w.p.sky) return this.callSky(auto); const W = this.w, p = W.walker.pos, b = W.body, d0 = Math.hypot(p.x - b.pos.x, p.z - b.pos.z), no = s => { ui.toast(s, 4); audio.sfx('no'); }; if (W.biome?.swim?.on) return no('The ship cannot reach you here. Get back on solid ground first.'); if (d0 < 20) return no('The ship is right here.');
    const t = this.find(); if (!t) return no('There is no safe place for the ship to land near you.'); if (t.r > d0 - 10) return no('The ship is already as close as it can safely land.');
    // nose so that the door, on the left, faces the robot
    const yaw = Math.atan2(p.z - t.z, -(p.x - t.x)), dx = t.x - b.pos.x, dz = t.z - b.pos.z, d = Math.hypot(dx, dz), y1 = W.terrain.height(t.x, t.z) + .02; let top = Math.max(b.pos.y, y1); for (let i = 0; i <= Math.ceil(d / 6); i++) { const k = i / Math.ceil(d / 6); top = Math.max(top, this.top(b.pos.x + dx * k, b.pos.z + dz * k)); }
    const tall = top > Math.max(b.pos.y, y1) + 9, H = Math.max(top + (tall ? 25 : 14), b.pos.y + 20, y1 + 20), up = clamp((H - b.pos.y) / 11, 2.6, 7), go = clamp(d / 42 + 2.5, 4, 22), down = clamp((H - y1) / 8, 3.6, 9); this.on = { t: 0, a: b.pos.clone(), b: V(t.x, y1, t.z), H, up, go, down, t1: up * (tall ? .86 : .75), t2: up * (tall ? .86 : .75) + go * (tall ? .94 : .86), yaw0: b.heading || 0, yaw, way: Math.atan2(-dx, -dz), v: V() }; this.on.T = this.on.t2 + down;
    this.used = true; W.ship.userData.target = { gear: 0, ramp: 0 }; audio.sfx('warp'); audio.sfx('ok'); input.rumble(.3, 160); ui.toast(t.r < 40 ? 'The ship is on its way.' : `The ship is on its way. The nearest safe place is ${Math.round(t.r)} m from you.`, 5);
  }
  update(dt, free) {
    const W = this.w, b = W.body; if (this.has && free && !this.on && input.call) { this.held += dt; if (this.held > .5 && !this.did) { this.did = true; this.call(); } } else if (!input.call) { this.held = 0; this.did = false; }
    const c = this.on; if (!c) return; c.t = Math.min(c.T, c.t + dt); if (c.sky) return this.flySky(c, dt); const s = smoother((c.t - c.t1) / c.go), x = lerp(c.a.x, c.b.x, s), z = lerp(c.a.z, c.b.z, s), y = c.t < c.t2 ? lerp(c.a.y, c.H, smoother(c.t / c.up)) : lerp(c.H, c.b.y, smoother((c.t - c.t2) / c.down)), v = V(x, y, z).sub(b.pos).divideScalar(Math.max(dt, 1e-4)), acc = v.clone().sub(c.v).divideScalar(Math.max(dt, 1e-4)).clampLength(0, 30); c.v.copy(v); b.pos.set(x, y, z); b.vel.copy(v); b.acc.lerp(acc, .12);
    const far = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z) > 30, turn = smooth(c.t1, c.t1 + 2, c.t) * (far ? 1 : 0), end = smooth(c.t1 + c.go * .55, c.t2 + 1, c.t); let yaw = c.yaw0 + angDelta(c.yaw0, c.way) * turn; yaw += angDelta(yaw, c.yaw) * end; b.yaw = yaw; b.tilt(dt); b.thrust(24, W.p.gravity + 2);
    const alt = b.pos.y - c.b.y; W.ship.userData.target.gear = c.t < 1.2 || alt < 30 && c.t > c.t2 - 1 ? 1 : 0; W.blow(b.pos.y - W.terrain.height(x, z)); const d = Math.max(12, W.camera.position.distanceTo(b.pos)); audio.level('engine', .3 * Math.min(1, 26 / d), 220 + 200 * clamp(b.push.length())); if (d < 40) { engine.shake = Math.max(engine.shake, .1 * (1 - d / 40)); input.hum(.25 * (1 - d / 40)); }
    if (c.t >= c.T) this.land(c, d);
  }
  flySky(c, dt) {
    const W = this.w, b = W.body; { const m = W.biome.swim.body.pos, y = clamp(m.y + c.off.y, W.biome.sky.lo + 10, W.biome.sky.hi - 10); c.b.lerp(V(m.x + c.off.x, y, m.z + c.off.z), 1 - Math.exp(-3 * dt)); } const s = smoother(c.t / c.go), p = V().lerpVectors(c.a, c.b, s), v = p.clone().sub(b.pos).divideScalar(Math.max(dt, 1e-4)), acc = v.clone().sub(c.v).divideScalar(Math.max(dt, 1e-4)).clampLength(0, 30); c.v.copy(v); b.pos.copy(p); b.vel.copy(v); b.acc.lerp(acc, .12); const far = c.a.distanceTo(c.b) > 40; let yaw = c.yaw0 + angDelta(c.yaw0, c.way) * smooth(0, 1.6, c.t) * (far ? 1 : 0); yaw += angDelta(yaw, c.yaw) * smooth(c.go * .55, c.go * .95, c.t); b.yaw = yaw; b.tilt(dt); b.thrust(24, W.p.gravity + 2); const d = Math.max(12, W.camera.position.distanceTo(b.pos)); audio.level('engine', .3 * Math.min(1, 26 / d), 220 + 200 * clamp(b.push.length()));
    if (c.t >= c.T) { this.on = null; for (const k of ['vel', 'acc', 'push']) b[k].set(0, 0, 0); b.heading = b.yaw = c.yaw; b.q.copy(yawPitch(c.yaw, 0)); W.hoverY = c.b.y; W.ship.userData.target = { gear: 0, ramp: 1 }; W.biome?.landed?.(W); audio.sfx('door'); if (d < 40) input.rumble(.4, 200); save(); }
  }
  land(c, d) {
    const W = this.w, b = W.body, T = W.terrain; this.on = null; b.pos.copy(c.b); for (const k of ['vel', 'acc', 'push']) b[k].set(0, 0, 0); b.yaw = b.heading = c.yaw; b.pitch = 0; const to = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), T.normal(b.pos.x, b.pos.z)).multiply(yawPitch(c.yaw, 0)), from = b.q.clone(); engine.tween(.6, k => { if (!this.on && W.mode === 'foot') b.q.copy(from).slerp(to, k); }); b.q.copy(q.copy(from));
    W.ship.userData.target = { gear: 1, ramp: 1 }; T.clear(b.pos.x, b.pos.z, 8.5); W.surface.nudge(); W.biome?.landed?.(W); audio.level('engine', 0); audio.sfx('thud'); engine.wait(.3).then(() => audio.sfx('door')); if (d < 40) { input.rumble(.8, 260); engine.shake = Math.max(engine.shake, .4); } save();
  }
  // The robot is not allowed under the ship while it sets down.
  keepClear(p) { const c = this.on, b = this.w.body.pos; if (!c || b.y - p.y > 11 || c.t < c.t2 && c.t > 2) return; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || .01, R = 7.6; if (d < R) { const k = Math.min(R - d, .35) / d; p.x += dx * k; p.z += dz * k; } }
}
