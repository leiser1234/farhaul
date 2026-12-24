// On foot: scanning, mining, battery, and loading capsules. Each planet can later bring its own version of this file.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { input } from '../core/input.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { state, save, objective, mission, CARRY, SHIP_CHARGE } from '../core/state.js';
import { V, clamp, lerp, damp, ease, rng, glowTex } from '../core/util.js';
import { makeMineral, tintMineral } from '../models/capsule.js';
import { CARGO, HATCH } from '../models/transport.js';
import { resources } from '../data/resources.js';
import { robots } from '../data/robots.js';
const REACH = 4.2;
export class Surface {
  constructor(world) {
    this.w = world; this.group = new THREE.Group(); world.scene.add(this.group); this.nodes = []; this.pingT = 0;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 1, 10, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.beam.visible = false; world.scene.add(this.beam); this.lamp = new THREE.PointLight(0xffffff, 0, 9, 1.8); world.scene.add(this.lamp);
    this.wave = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 90).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .8, .3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.wave.visible = false; world.scene.add(this.wave);
    this.arm = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: .5, metalness: .6 }), a = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .5, 14).rotateX(-Math.PI / 2), m), b = new THREE.Mesh(new THREE.CylinderGeometry(.052, .052, .06, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff5326, roughness: .5 })); b.position.z = -.12; this.arm.add(a, b); this.arm.position.set(.3, -.27, -.55); this.arm.visible = false; world.camera.add(this.arm); world.scene.add(world.camera);
  }
  // Minerals on the robot are part of the save, so they are never lost by leaving.
  get bag() { return state.bag; }
  // New planet: lay out the mineral sites.
  reset(p) {
    this.group.clear(); this.nodes = []; if (!p?.ground) return; const T = this.w.terrain, R = rng(p.gravity * 1000 | 0), res = p.res[0]; this.res = res;
    p.sites.forEach((s, si) => { for (let i = 0; i < s.n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * s.spread, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, g = makeMineral(res, si * 20 + i + 1), k = .75 + R() * .7; g.scale.setScalar(k); g.position.set(x, T.height(x, z) - .06, z); g.rotation.y = R() * 6; this.group.add(g); this.nodes.push({ g, k, x, z, left: 1, site: si }); } });
  }
  arrive() { for (const n of this.nodes) if (n.left <= 0) { n.left = 1; n.g.visible = true; n.g.scale.setScalar(n.k); } }
  begin() { this.active = true; ui.toast(`Find ${resources[this.res].name}. Press ${input.label('scan')} to scan, hold ${input.label('mine')} to mine.`, 8); }
  stop() { this.active = false; this.beam.visible = false; this.lamp.intensity = 0; this.arm.visible = false; audio.level('drill', 0); }
  at(o) { return o.clone().applyAxisAngle(V(0, 1, 0), this.w.body.heading || 0).add(this.w.body.pos); }
  // Labels over the mineral sites. min = hide when closer than this. Pass null to clear.
  siteMarks(cam, from, min = 9) { const P = this.w.p; if (!P?.sites) return; P.sites.forEach((s, i) => { const l = cam ? this.nodes.filter(n => n.site === i && n.left > 0) : []; if (!l.length) return ui.marker('s' + i, null); const c = l.reduce((a, n) => a.add(n.g.position), V()).divideScalar(l.length), d = c.distanceTo(from); ui.marker('s' + i, d > min ? c.add(V(0, 1.5, 0)) : null, cam, `${resources[this.res].name} x${l.length}  ${Math.round(d)} m`, 'ore'); }); }
  // Slide any minerals that ended up under the ship out to where they can be reached.
  nudge() { const s = this.w.body.pos; for (const n of this.nodes) { const dx = n.x - s.x, dz = n.z - s.z, d = Math.hypot(dx, dz) || 1; if (d < 9) { n.x = s.x + dx / d * 9.5; n.z = s.z + dz / d * 9.5; n.g.position.set(n.x, this.w.terrain.height(n.x, n.z) - .06, n.z); } } }
  atRamp(p) { const s = this.w.body.pos, q = V(p.x - s.x, 0, p.z - s.z).applyAxisAngle(V(0, 1, 0), -(this.w.body.heading || 0)); return q.x < -1.5 && q.x > -8.4 && Math.abs(q.z - .5) < 2; }
  // The boarding ramp can be walked on.
  ground(x, z) { const g = this.w.terrain.height(x, z), s = this.w.body.pos, q = V(x - s.x, 0, z - s.z).applyAxisAngle(V(0, 1, 0), -(this.w.body.heading || 0)); return Math.abs(q.z - .5) < .95 && q.x < -1.9 && q.x > -4.6 ? Math.max(g, s.y + clamp((4.6 + q.x) / 2.6) * 1.3) : g; }
  update(dt, busy) {
    const W = this.w, w = W.walker, b = robots[state.body], T = W.terrain, P = W.p, t = engine.time, res = resources[this.res], free = !busy && !this.loading, limp = state.battery <= 0, ship = W.body.pos; let target = null;
    const aim = free && input.tool && !limp && this.bag.length < CARRY; w.update(dt, { gravity: P.gravity, ground: (x, z) => this.ground(x, z), resolve: p => { T.resolve(p); this.hull(p); }, walk: b.walk, run: b.run, jump: b.jump, limp, aim }, free);
    const near = Math.hypot(w.pos.x - ship.x, w.pos.z - ship.z), charging = near < 13; const topUp = charging && state.battery < SHIP_CHARGE; state.battery = topUp ? Math.min(SHIP_CHARGE, state.battery + 9 * dt) : charging ? state.battery : clamp(state.battery - (.08 + (w.speed > .5 ? (input.run ? .5 : .2) : 0) + (aim ? .4 : 0)) * b.drain * dt, 0, 100); if (w.jumped && !charging) state.battery = Math.max(0, state.battery - .5);
    if (state.battery < 25 && !this.warned) { this.warned = true; ui.toast('Battery low. The ship can top you up to 60%.', 5); audio.sfx('low'); } if (state.battery <= 0 && !this.dead) { this.dead = true; ui.toast('Battery empty. Walking on reserve power only.', 6); audio.sfx('low'); } if (state.battery > 40) this.warned = this.dead = false;
    if (w.stepped || w.landed > 1.5) { const n = w.landed > 1.5 ? 7 : 1; for (let i = 0; i < n; i++) W.dust.emit(w.pos.clone().add(V(0, .08, 0)), V((Math.random() - .5) * n * .5, .25, (Math.random() - .5) * n * .5), { color: P.ground.dust, life: .9, s0: .2, s1: .9 + n * .08, a: .28 }); if (w.landed > 1.5) { audio.sfx('step'); input.rumble(.3, 70); } }
    // mining
    let best = 1e9; for (const n of this.nodes) { if (n.left <= 0) continue; const d = Math.hypot(n.x - w.pos.x, n.z - w.pos.z); if (d < best) { best = d; target = n; } } const reach = target && best < REACH + target.k * .4, cut = aim && reach; this.beam.visible = cut; this.bot(w, dt, aim, limp, t);
    if (cut) {
      const hit = target.g.position.clone().add(V(0, .45 * target.k, 0)), from = V(); if (w.first) this.arm.localToWorld(from.set(0, 0, -.28)); else W.bot.userData.tip.getWorldPosition(from); if (!w.first) { w.yaw += 0; w.heading = Math.atan2(-(hit.x - w.pos.x), -(hit.z - w.pos.z)); } const d = hit.clone().sub(from), L = d.length(); this.beam.position.copy(from); this.beam.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(L)); const wob = 1 + Math.sin(t * 60) * .25; this.beam.scale.set(wob, L, wob); const c = tintMineral(this.res, t); this.beam.material.color.copy(c).multiplyScalar(3); this.lamp.color.copy(c); this.lamp.position.copy(hit); this.lamp.intensity = 14 * wob;
      target.left -= dt / 1.5; target.g.scale.setScalar(target.k * (.35 + .65 * clamp(target.left))); target.g.position.x = target.x + Math.sin(t * 70) * .015; audio.level('drill', .07, 88 + (1 - target.left) * 90); if (Math.random() < .5) W.sparks.emit(hit, V((Math.random() - .5) * 4, 1 + Math.random() * 2, (Math.random() - .5) * 4), { color: res.color, life: .6, s0: .16, s1: .03, a: 1, g: P.gravity }); if ((this.rb = (this.rb || 0) - dt) <= 0) { this.rb = .12; input.rumble(.25, 120, .5); }
      if (target.left <= 0) { target.g.visible = false; this.bag.push(this.res); audio.sfx('pick'); input.rumble(.65, 120); for (let i = 0; i < 12; i++) W.sparks.emit(hit, V((Math.random() - .5) * 5, Math.random() * 4, (Math.random() - .5) * 5), { color: res.color, life: .8, s0: .3, s1: .04, a: 1, g: P.gravity }); save(); if (this.bag.length >= CARRY) ui.toast('Carrying a full load. Take it to the cargo side of the ship.', 6); }
    } else { audio.level('drill', 0); this.lamp.intensity = damp(this.lamp.intensity, 0, 10, dt); }
    for (const n of this.nodes) if (n.left > 0 && Math.abs(n.x - w.pos.x) + Math.abs(n.z - w.pos.z) < 500) n.g.userData.update(t);
    // scan
    if (free && input.eat('scan')) { if (limp) audio.sfx('no'); else { this.pingT = 9; this.waveT = 0; this.waveAt = w.pos.clone(); audio.sfx('scan'); } } this.pingT -= dt; if (this.waveT != null) { this.waveT += dt; const k = this.waveT / 2.2; this.wave.visible = k < 1; this.wave.position.copy(this.waveAt).y += .5; this.wave.scale.set(1 + k * 200, 1 + k * 40, 1 + k * 200); this.wave.material.opacity = 1 - k; if (k >= 1) this.waveT = null; }
    this.siteMarks(this.pingT > 0 ? W.camera : null, w.pos); ui.marker('ship', near > 16 ? ship.clone().add(V(0, 5, 0)) : null, W.camera, `Ship  ${Math.round(near)} m`);
    // prompts
    const port = this.at(CARGO), dp = Math.hypot(w.pos.x - port.x, w.pos.z - port.z), dh = this.atRamp(w.pos) ? 0 : 9, full = this.bag.length >= CARRY, room = state.transport.length < 3; let pr = null, act = null;
    const same = this.bag.every(r => r === this.bag[0]), stuck = this.bag.length && (!same || (this.bag[0] !== this.res && !full)); let L = [];
    if (free) {
      if (dp < 3.6 && this.bag.length) { if (full && same && room) { pr = 'Load the capsule'; act = () => this.load(); } else if (stuck) { pr = 'Empty out these minerals'; act = () => { this.bag.length = 0; save(); audio.sfx('clunk'); ui.toast('Your hold is empty.', 3); }; L = [['Note', 'A capsule needs four of the same kind']]; } else if (!room) L = [['Full', 'The ship already has three capsules']]; else L = [[`${this.bag.length} of ${CARRY}`, 'A capsule needs four minerals']]; }
      if (!act && !L.length && dh < 3) { pr = 'Board the ship'; act = () => W.boardShip(); } else if (!act && !L.length && reach && !input.tool && !full && !limp) L = [[input.label('mine'), `Hold to mine ${res.name}`]]; if (act) L = [[input.label('use'), pr], ...L]; ui.prompt(L.length ? L : null); if (act && input.eat('interact')) act();
    } else ui.prompt(null);
    const m = mission(), wanted = m && m.res === this.res; ui.objective(wanted ? objective('surface') : 'Explore, or gather extra minerals', m ? `Mission ${state.mission + 1}: ${m.title}` : ''); ui.stats([{ k: 'Carrying', v: `${this.bag.length} of ${CARRY}`, bar: this.bag.length / CARRY }, { k: 'Capsules aboard', v: `${state.transport.length} of 3`, bar: state.transport.length / 3 }], { charging: topUp });
    const K = input.label.bind(input); ui.hints(busy ? [] : [[K('scan'), 'Scan'], [K('mine'), 'Mine'], [K('jump'), 'Jump'], [K('run'), 'Run'], [K('view'), 'View'], [K('help'), 'Controls']]);
  }
  bot(w, dt, aim, limp, t) { const u = this.w.bot.userData; u.tool.visible = true; u.setCharge(state.battery / 100); u.animate(dt, { speed: w.speed, grounded: w.grounded, aiming: aim || this.loading, pitch: w.pitch * .5, t, low: limp }); this.arm.visible = w.first && !this.loading; this.arm.position.y = -.27 + Math.sin(w.stride * 2.3) * .012; }
  // Keep the robot out of the parked ship.
  hull(p) { const s = this.w.body.pos, h = this.w.body.heading || 0, q = V(p.x - s.x, 0, p.z - s.z).applyAxisAngle(V(0, 1, 0), -h), hx = q.x < 0 && Math.abs(q.z - .5) < 1 ? 2.35 : 3.1, z0 = -6.9, z1 = 7.6; if (Math.abs(q.x) < hx && q.z > z0 && q.z < z1 && p.y < s.y + 3.4) { const a = hx - Math.abs(q.x), b = z1 - q.z, c = q.z - z0; if (a < b && a < c) q.x = Math.sign(q.x || 1) * hx; else q.z = b < c ? z1 : z0; q.applyAxisAngle(V(0, 1, 0), h); p.x = s.x + q.x; p.z = s.z + q.z; } }
  inShip(p) { const s = this.w.body.pos, q = V(p.x - s.x, p.y - s.y, p.z - s.z).applyAxisAngle(V(0, 1, 0), -(this.w.body.heading || 0)); return Math.abs(q.x) < 4.6 && q.z > -7 && q.z < 8.2 && q.y > .9 && q.y < 4.6 && !(q.x < -1.9 && Math.abs(q.z - .5) < 1.6); }
  // A capsule swings out of the cargo side, the minerals fly in, it seals and slides home.
  async load() {
    this.loading = true; this.pingT = 0; const W = this.w, u = W.ship.userData, slot = state.transport.length, id = this.bag[0], z = -.55 + slot * 1.02, h = W.body.heading || 0; u.arm.visible = true; u.cap.userData.fill(null); u.cap.rotation.z = Math.PI / 2; const set = x => u.arm.position.set(x, 2.1, z); set(2.2); const stand = this.at(V(5.6, 0, z + 1.1)); W.walker.pos.x = stand.x; W.walker.pos.z = stand.z; W.walker.yaw = W.walker.heading = h + Math.PI / 2 - .25; W.walker.pitch = -.05; this.cam = { pos: this.at(V(7.4, 3.1, z - 3.6)), look: this.at(V(3.4, 1.8, z)), k: 0, on: true }; const y = W.terrain.height(this.cam.pos.x, this.cam.pos.z) + .8; this.cam.pos.y = Math.max(this.cam.pos.y, y);
    audio.sfx('door'); await engine.tween(1.4, k => set(lerp(2.2, 3.75, ease(k)))); audio.sfx('clunk'); u.cap.userData.lid.position.y = .0; await engine.tween(.5, k => { u.cap.userData.lid.position.y = -.0 - k * .0; u.cap.userData.lid.position.y = k * .45; });
    const end = u.cap.getWorldPosition(V()); for (let i = 0; i < CARRY; i++) { const g = makeMineral(id, i + 3); g.scale.setScalar(.34); this.group.add(g); const a = W.walker.pos.clone().add(V(0, 1.2, 0)); audio.sfx('fill'); await engine.tween(.55, k => { g.position.lerpVectors(a, end, ease(k)); g.position.y += Math.sin(k * Math.PI) * 1.1; g.rotation.y += .1; g.userData.update(engine.time); }); this.group.remove(g); this.bag.pop(); save(); input.rumble(.3, 60); if (i === 1) u.cap.userData.fill(id); }
    await engine.tween(.5, k => { u.cap.userData.lid.position.y = .45 * (1 - k); }); audio.sfx('clunk'); await engine.tween(1.5, k => { set(lerp(3.75, 2.2, ease(k))); u.cap.userData.update(engine.time); }); u.arm.visible = false; state.transport.push(id); u.setPorts(state.transport, resources); save(); audio.sfx('done'); this.cam.on = false; this.loading = false; W.walker.snap = false; ui.toast(state.transport.length >= 3 ? 'Ship is full. Board at the rear hatch.' : `Capsule ${state.transport.length} of 3 loaded.`, 5); await engine.wait(1.6); if (!this.loading) this.cam = null;
  }
}
