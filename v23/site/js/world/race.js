// Flying a racing ship out of the station and back. The world module calls begin() when you climb in and step() every frame while its mode is 'race'.
// Phases: 'pad' in the bay, 'count' start lights, 'launch' down the rail, 'fly', 'home' autopilot back, 'in' sliding into the bay.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { input } from '../core/input.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { state, save } from '../core/state.js';
import { V, clamp, damp, smooth, ease } from '../core/util.js';
import { yawPitch, lookQ, anglesOf } from './flight.js';
import { handling } from '../data/handling.js';
import { GATES, RADIUS, TOP, BOOST, ACCEL, clockOf, medal, PAR } from '../data/race.js';
import { RACE, fromRace, toRace, keepOff } from '../models/station.js';
import { raceShell, BAY } from '../rooms/racebay.js';
import { Kit } from '../rooms/kit.js';
import { craft } from '../models/craft.js';
const STILL = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, km = d => d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d)} m`, FLOOR = -BAY.OH / 2, MID = RACE.z - BAY.D / 2, a = V(), b2 = V(), v = V();
export class Race {
  constructor(world) { this.w = world; this.phase = ''; }
  // The bay's building inside the station, and the gates. Made once, then moved to whichever station is loaded.
  setup(stage, station) {
    if (!this.bay) { const k = new Kit(); this.shell = raceShell(k, true); this.bay = k.g; this.bay.rotation.y = Math.PI; this.bay.position.set(0, FLOOR, MID); for (const [x, z] of [[-34, -20], [34, 20]]) { const l = new THREE.PointLight(0xffffff, 1100, 110, 1.6); l.position.set(x, 22, z); this.bay.add(l); }
      this.gates = new THREE.Group(); this.ring = GATES.map((p, i) => { const n = V(...GATES[(i + 1) % GATES.length]).sub(V(...GATES[(i + GATES.length - 1) % GATES.length])).normalize(), g = new THREE.Group(); g.position.set(...p); g.quaternion.copy(lookQ(n)); const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); for (const [r, t] of [[RADIUS, 3.2], [RADIUS + 9, 1.1]]) g.add(new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 6), mat)); for (let j = 0; j < 6; j++) { const c = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 16), mat), q = j * Math.PI / 3; c.position.set(Math.cos(q) * (RADIUS + 5), Math.sin(q) * (RADIUS + 5), 0); c.rotation.z = q; g.add(c); } this.gates.add(g); return { g, n, mat }; });
      // streaks of dust that rush past: they are what makes speed visible
      const N = 220, p = new Float32Array(N * 6); this.dust = Array.from({ length: N }, () => { const q = Math.random() * 6.283, r = 9 + Math.random() * 60; return [Math.cos(q) * r, Math.sin(q) * r, -Math.random() * 400]; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa8c8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.lines.frustumCulled = false; }
    station.userData.race.add(this.bay); stage.add(this.gates); this.gates.visible = false; if (!this.lines.parent) this.w.scene.add(this.lines); this.lines.visible = false;
  }
  // Race bay axes (opening towards +Z) to the world, and the direction out.
  out(x, y, z, o = V()) { return fromRace(v.set(x, y, z), o).add(this.w.stage.position); } get way() { return V(Math.sin(RACE.a), 0, Math.cos(RACE.a)); } get yaw0() { const d = this.way; return Math.atan2(-d.x, -d.z); }
  get active() { return this.w.mode === 'race'; }
  begin() {
    const W = this.w, b = W.body; this.phase = 'pad'; this.gate = 0; this.lap = 0; this.running = false; this.k = 0; this.boost = 0; this.pad = this.out(0, FLOOR + BAY.pad.y, MID - BAY.pad.z); b.pos.copy(this.pad); for (const n of ['vel', 'acc', 'push']) b[n].set(0, 0, 0); b.ref.identity(); b.wx = b.wy = 0; b.yaw = this.yaw0; b.pitch = 0; b.q.copy(yawPitch(b.yaw, 0)); this.gates.visible = true; this.shell.go(-1); W.out = false; W.inside = true; this.light(); ui.toast('Strapped in. The course is the ring of gates. Or just fly.', 6);
  }
  end() { if (!this.bay) return; this.gates.visible = this.lines.visible = false; this.phase = ''; audio.level('wind', 0); }
  light() { this.ring.forEach((r, i) => { const next = i === this.gate, soon = i === (this.gate + 1) % GATES.length; r.mat.color.setRGB(...(next ? [3, .5, .25] : soon ? [1.1, 1.5, .5] : [.12, .3, .5])); }); }
  leave() { const best = state.raceBest; this.end(); engine.go('ship', { room: 'race', at: { x: -8.4, z: -5, yaw: -Math.PI / 2 } }, 'Race bay').then(() => { if (best && this.fresh) { this.fresh = false; ui.toast(`Best lap: ${clockOf(best)}${medal(best) ? `, ${medal(best).toLowerCase()} medal` : ''}.`, 6); } }); }
  // Autopilot home. Goes round the station, never through it.
  goHome() { this.phase = 'home'; this.running = false; audio.sfx('ok'); ui.toast('The Dart knows the way home.', 3); }
  step(dt, busy, ask, L) {
    const W = this.w, b = W.body, H = handling.racer, C = STILL, now = engine.time, g0 = GATES[this.gate]; let pr = null; this.shell.update(now); this.boost = damp(this.boost, this.phase === 'fly' && input.ff && !busy ? 1 : 0, 5, dt); W.ship.userData.boost = this.boost; let c = STILL;
    if (this.phase === 'pad') { b.push.set(0, 0, -.02); pr = [[L('use'), 'Start the engines'], [L('cancel'), 'Climb out']]; if (ask('interact')) { this.phase = 'count'; this.k = 0; this.n = -1; audio.tone(40, 130, 2, .25, 'sawtooth'); } else if (ask('cancel')) { this.phase = 'gone'; this.leave(); } }
    else if (this.phase === 'count') { this.k += dt; const n = Math.floor(this.k / .85); if (n !== this.n) { this.n = n; this.shell.go(n); if (n >= 1 && n < 4) { audio.tone(440, 440, .16, .2, 'square'); input.rumble(.3, 90); } } b.push.set(0, 0, -.1 - this.k * .08); engine.shake = Math.max(engine.shake, .1 + this.k * .05); if (n >= 4) { this.phase = 'launch'; this.k = 0; audio.tone(880, 880, .5, .25, 'square'); audio.sfx('warp'); input.rumble(1, 700); } }
    else if (this.phase === 'launch') { this.k += dt; const T = 1.9, k = clamp(this.k / T), D = 760, lift = Math.min(1, this.k * 2) * 2.4; b.pos.copy(this.pad).addScaledVector(this.way, D * k * k); b.pos.y += lift + 9 * smooth(.5, 1, k); b.vel.copy(this.way).multiplyScalar(2 * D * k / T); b.push.set(0, 0, -1); engine.shake = .8 * (1 - k); if (k >= 1) { this.phase = 'fly'; b.settle(new THREE.Quaternion()); this.shell.go(-1); W.inside = false; ui.toast(`Hold ${input.label('boost')} to boost. The next gate is red.`, 5); } }
    else if (this.phase === 'fly') {
      c = busy ? STILL : W.control(false); const was = a.copy(b.pos), max = TOP + (BOOST - TOP) * this.boost, sub = b.vel.length() * dt > 14 ? 3 : 1; for (let i = 0; i < sub; i++) { b.glide(dt / sub, c, { max, accel: ACCEL * (1 + this.boost * .8), H, calm: W.out ? 1 : .45 }); const p = b2.copy(b.pos).sub(W.stage.position), hit = keepOff(p, 7); if (hit) { b.pos.copy(p).add(W.stage.position); const vn = b.vel.dot(hit); if (vn < 0) { b.vel.addScaledVector(hit, -vn * 1.35).multiplyScalar(.8); if (vn < -30) { audio.sfx('thud'); engine.shake = 1; input.rumble(1, 260); } } } }
      const far = b.pos.distanceTo(W.stage.position); if (far > 14000) { b.vel.addScaledVector(W.stage.position.clone().sub(b.pos).normalize(), dt * 500 * smooth(14000, 17000, far)); if (!(this.nag > now)) { this.nag = now + 8; ui.toast('That is far enough. The station is the other way.', 4); } }
      this.pass(was, b.pos); if (this.running) this.lap += dt; const r = toRace(b2.copy(b.pos).sub(W.stage.position), b2); if (r.z < RACE.z + 10 && r.z > RACE.z - 60 && Math.abs(r.x) < RACE.w / 2 && Math.abs(r.y) < RACE.h / 2 && b.vel.dot(this.way) < 0) this.catchIt(); pr = [[L('boost'), 'Boost'], [L('use'), 'Fly home'], ...(this.gate || this.running ? [[L('scan'), 'Restart the course']] : [])]; if (ask('interact')) this.goHome(); else if (ask('scan')) { this.gate = 0; this.running = false; this.lap = 0; this.light(); ui.toast('Gate 1 starts the clock.', 3); }
    }
    else if (this.phase === 'home') {
      const p = b2.copy(b.pos).sub(W.stage.position), th = Math.atan2(p.x, p.z), da = Math.atan2(Math.sin(RACE.a - th), Math.cos(RACE.a - th)), front = this.out(0, 0, RACE.z + 420), d = b.pos.distanceTo(front), round = Math.abs(da) > .45 || Math.hypot(p.x, p.z) < 1050 && Math.abs(p.y - RACE.y) > 200; let T = front; if (round) { const R = 3100, t = th + clamp(da, -.55, .55); T = V(Math.sin(t) * R, RACE.y, Math.cos(t) * R).add(W.stage.position); if (Math.hypot(p.x, p.z) < 2500 && Math.abs(p.y - RACE.y) > 300) T.y = b.pos.y; }
      const to = T.clone().sub(b.pos), l = to.length(), sp = round ? 900 : Math.min(900, l * .75 + 12); b.demand(dt, to.setLength(Math.min(sp, l * 2) || 1e-6), 520, 0); const hit = keepOff(b2.copy(b.pos).sub(W.stage.position), 25); if (hit) { b.pos.copy(b2).add(W.stage.position); const vn = b.vel.dot(hit); if (vn < 0) b.vel.addScaledVector(hit, -vn); } const dir = !round && l < 260 ? this.way.negate() : b.vel.clone().normalize(); b.q.slerp(lookQ(dir), 1 - Math.exp(-2.4 * dt)); const f = anglesOf(V(0, 0, -1).applyQuaternion(b.q)); b.yaw = f.yaw; b.pitch = f.pitch; pr = [[L('cancel'), 'I will fly it']]; if (ask('cancel')) { this.phase = 'fly'; b.settle(new THREE.Quaternion()); } else if (!round && l < 14) this.catchIt();
    }
    else if (this.phase === 'in') { this.k += dt; const T = this.T, k = ease(clamp(this.k / T)); b.pos.lerpVectors(this.p0, this.pad, k); b.vel.copy(this.pad).sub(this.p0).multiplyScalar(6 * clamp(this.k / T) * (1 - clamp(this.k / T)) / T); b.q.copy(this.q0).slerp(yawPitch(this.yaw0, 0), smooth(.35, .95, this.k / T)); const f = anglesOf(V(0, 0, -1).applyQuaternion(b.q)); b.yaw = f.yaw; b.pitch = f.pitch; b.push.set(0, 0, .2); if (this.k >= T + .5) { this.phase = 'gone'; audio.sfx('thud'); input.rumble(.8, 260); this.leave(); } }
    // instruments, marker, streaks, sound
    const sp = b.vel.length(), p = b2.copy(b.pos).sub(W.stage.position).clone(), G = V(...g0), rel = G.clone().sub(p), dist = rel.length(), lo = rel.clone().applyQuaternion(b.q.clone().invert()), ahead = lo.z < 0, s = ahead ? .9 / Math.max(1, -lo.z) : 1; W.pit.set({ speed: sp, thrust: clamp(-b.push.z), push: b.push, boost: this.boost, lap: this.lap, best: state.raceBest, gate: this.gate, running: this.running, pos: [p.x, p.y, p.z], yaw: b.yaw, turn: -c.yaw, next: { x: ahead ? lo.x * s : Math.sign(lo.x || 1), y: ahead ? lo.y * s : Math.sign(lo.y), d: dist }, name: { pad: 'Ready', count: 'Get set', launch: 'Go', fly: 'Dart', home: 'Autopilot', in: 'Landing' }[this.phase] || '' });
    const fly = this.phase === 'fly'; ui.marker('gate', fly ? G.add(W.stage.position) : null, W.camera, `Gate ${this.gate + 1}  ${km(dist)}`, 'lz'); ui.marker('home', (fly && b.pos.distanceTo(this.pad) > 1500) || this.phase === 'home' ? this.out(0, 0, RACE.z) : null, W.camera, `Race bay  ${km(b.pos.distanceTo(this.pad))}`); ui.prompt(busy || fly || this.phase === 'gone' ? null : pr); ui.stats([{ k: 'Speed', v: `${Math.round(sp).toLocaleString('en-US')} m/s`, bar: clamp(sp / BOOST) }, { k: 'Lap', v: clockOf(this.lap) }, { k: 'Best', v: clockOf(state.raceBest) }]); ui.objective(this.phase === 'pad' ? 'Start the engines' : this.running ? `Gate ${this.gate + 1} of ${GATES.length}` : fly ? 'Gate 1 starts the clock' : '', 'Dart'); ui.hints(busy || !fly ? [] : [...(pr || []), ...W.flightHints(true).slice(0, 3), [L('view'), 'Change view'], [L('menu'), 'Menu']]);
    const kf = smooth(250, 1500, sp) * (this.phase === 'in' ? 0 : 1); this.lines.visible = kf > .01; if (this.lines.visible) { const at = this.lines.geometry.attributes.position, len = 2 + sp * .022; this.dust.forEach((q, i) => { q[2] += sp * dt * .55; if (q[2] > 12) { q[2] -= 420; } at.setXYZ(i * 2, q[0], q[1], q[2]); at.setXYZ(i * 2 + 1, q[0], q[1], q[2] - len); }); at.needsUpdate = true; this.lines.material.opacity = kf * .42; this.lines.position.copy(W.camera.position); this.lines.quaternion.copy(lookQ(b.vel.clone().normalize())); }
    audio.level('wind', kf * .12, 500 + sp * .5);
  }
  // Slides the last stretch into the bay.
  catchIt() { const b = this.w.body; this.phase = 'in'; this.running = false; this.k = 0; this.p0 = b.pos.clone(); this.q0 = b.q.clone(); this.T = clamp(this.p0.distanceTo(this.pad) / 85, 2.4, 6.5); audio.sfx('clunk'); ui.toast('The bay has you.', 3); }
  // Did the last step go through the next gate?
  pass(p0, p1) {
    const r = this.ring[this.gate], c = V(...GATES[this.gate]).add(this.w.stage.position), d0 = p0.clone().sub(c).dot(r.n), d1 = p1.clone().sub(c).dot(r.n); if (d0 * d1 > 0 || d0 === d1) return; const at = p0.clone().lerp(p1, d0 / (d0 - d1)); if (at.distanceTo(c) > RADIUS + 12) return;
    audio.tone(700 + this.gate * 40, 1100 + this.gate * 40, .12, .16, 'triangle'); audio.sfx('pick'); input.rumble(.5, 120);
    if (this.gate === 0) { if (this.running) { const t = this.lap, best = state.raceBest, m = medal(t); if (!best || t < best) { state.raceBest = Math.round(t * 100) / 100; this.fresh = true; save(); audio.sfx('done'); ui.toast(`${best ? 'New best lap' : 'Lap'}: ${clockOf(t)}${m ? `. ${m} medal!` : `. ${clockOf(PAR[0])} earns a bronze medal.`}`, 7); } else ui.toast(`Lap: ${clockOf(t)}. Your best is ${clockOf(best)}.`, 6); } else ui.toast('Go!', 2); this.running = true; this.lap = 0; }
    this.gate = (this.gate + 1) % GATES.length; this.light();
  }
}
