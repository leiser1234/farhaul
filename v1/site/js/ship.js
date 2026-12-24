// Ship module: walking round the mothership. Rooms come from data/rooms.js.
import * as THREE from 'three';
import { engine } from './core/engine.js';
import { input } from './core/input.js';
import { ui } from './core/ui.js';
import { audio } from './core/audio.js';
import { state, save, objective, mission, count, CARRY } from './core/state.js';
import { V, clamp, ease, lerp, smooth, damp } from './core/util.js';
import { Walker } from './core/walker.js';
import { Sky } from './models/sky.js';
import { makeRobot } from './models/robot.js';
import { rooms } from './data/rooms.js';
import { planets } from './data/planets.js';
import { resources } from './data/resources.js';
import { robots } from './data/robots.js';
import { missions } from './data/missions.js';

const css = h => '#' + new THREE.Color(h).getHexString();
export const ship = {
  name: 'ship', built: {}, state,
  init() {
    const s = this.scene = new THREE.Scene(); s.environment = engine.envMap; s.environmentIntensity = .24; this.camera = new THREE.PerspectiveCamera(62, 1, .05, 400); this.sky = new Sky({ windows: true });
    this.hemi = new THREE.HemisphereLight(0xfff0dd, 0x4a3b32, .34); s.add(this.hemi); this.lamps = []; for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); s.add(l); this.lamps.push(l); }
    this.key = new THREE.DirectionalLight(0xfff0dc, .7); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); const c = this.key.shadow.camera; c.near = 1; c.far = 40; this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .03; s.add(this.key, this.key.target);
    this.walker = new Walker(new THREE.Group()); this.setBody();
  },
  setBody() { const o = this.walker.robot; this.scene.remove(o); this.bot = makeRobot(state.body); this.walker.robot = this.bot; this.scene.add(this.bot); this.bot.position.copy(this.walker.pos); this.bot.rotation.y = this.walker.heading; },
  async enter({ room = 'control', at } = {}) { if (this.sky.loc !== state.location) this.sky.setLocation(state.location); this.setBody(); const u = this.sky.body.userData.u; if (u) u.uTarget.value = state.scanned ? 1 : 0; state.battery = 100; this.setRoom(room, at); ui.hud(true); input.wantLock = true; audio.quiet(); },
  exit() { audio.level('hum', 0); ui.clearMarks(); ui.prompt(null); },
  setRoom(id, at) {
    if (this.room) this.scene.remove(this.room.group); const def = rooms.find(r => r.id === id); const r = this.built[id] ||= def.build(this); this.room = r; this.roomId = id; this.def = def; this.scene.add(r.group); r.enter?.(); const p = at || r.spawn; this.walker.place(p.x, 0, p.z, p.yaw);
    this.lamps.forEach((l, i) => { const q = r.lights[i]; if (q) { l.position.set(q[0], q[1], q[2]); l.color.set(q[3]); l.intensity = q[4] * .5; l.distance = q[5]; } else l.intensity = 0; }); this.key.position.set(2.5, 16, 4); const e = Math.min(14, r.bounds.x + 2), c = this.key.shadow.camera; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.updateProjectionMatrix(); this.key.position.y = r.height + 8; this.key.target.position.set(0, 0, 0); audio.level('hum', r.hum || .08); this.cineK = 0; this.cam = null; this.walker.hidden = false;
  },
  // Cinematic camera: moves to (pos, look), hides nothing, returns to the player when released.
  cine(pos, look, fov = 62) { this.cam = { pos: pos.clone(), look: look.clone(), fov }; }, release() { this.cam = null; },
  resolve(p) {
    const b = this.room.bounds; if (b.r) { const d = Math.hypot(p.x, p.z); if (d > b.r) { p.x *= b.r / d; p.z *= b.r / d; } } else { p.x = clamp(p.x, -b.x, b.x); p.z = clamp(p.z, b.z0, b.z1); }
    for (const q of this.room.blocks) { const R = .36, dx = p.x - q.x, dz = p.z - q.z, ox = q.w + R - Math.abs(dx), oz = q.d + R - Math.abs(dz); if (ox > 0 && oz > 0 && p.y < q.h) { if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; } }
  },
  clampCam: (c, t) => { const r = ship.room, b = r.bounds, m = .12; if (b.r) { const d = Math.hypot(c.x, c.z), R = b.r + .1; if (d > R) { c.x *= R / d; c.z *= R / d; } } else { c.x = clamp(c.x, -b.x - .05, b.x + .05); c.z = clamp(c.z, b.z0 - m, b.z1 + m); } c.y = clamp(c.y, .25, r.height - .45); },
  update(dt) {
    const w = this.walker, r = this.room, t = engine.time, free = !ui.open && !this.cam && !engine.busy && !this.lockT; w.update(dt, { gravity: 9.8, ground: () => this.floorY || 0, resolve: p => this.resolve(p), ...this.gait() }, free);
    this.bot.userData.animate(dt, { speed: w.speed, grounded: w.grounded, t }); w.camera(this.camera, dt, this.clampCam); let near = null, nd = 9; for (const p of r.points) { const d = Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z); p.update?.(dt, d < 2.6); if (d < p.r && d < nd) { nd = d; near = p; } }
    r.update(dt, t); this.cineK = damp(this.cineK, this.cam ? 1 : 0, 4.2, dt); if (this.cam) this.last = this.cam; if (this.cineK > .002 && this.last) { const k = ease(this.cineK), c = this.camera, q0 = c.quaternion.clone(), L = this.last; c.position.lerp(L.pos, k); const m = new THREE.Matrix4().lookAt(L.pos, L.look, c.up), q1 = new THREE.Quaternion().setFromRotationMatrix(m); c.quaternion.copy(q0.slerp(q1, k)); this.setFov(lerp(62, L.fov, k)); if (k > .45) this.bot.visible = !!this.showBot; } else this.setFov(62);
    if (engine.shake > 0) { this.camera.position.x += (Math.random() - .5) * engine.shake * .1; this.camera.position.y += (Math.random() - .5) * engine.shake * .1; }
    this.sky.update(dt, t); this.sky.sync(this.camera, .6);
    if (free) { ui.prompt(near?.label); if (near && input.eat('interact')) { if (near.eye) this.cine(near.eye, near.look); near.action(); } } else if (!ui.open) ui.prompt(this.hint || null, this.hintKey);
    const m = mission(); ui.objective(objective('ship'), m ? `Mission ${state.mission + 1}: ${m.title}` : 'Missions'); ui.stats([{ k: this.def.name, v: state.location === 'station' ? 'At the station' : `Orbiting ${planets[state.location].name}` }, ...(state.damage > 0 ? [{ k: 'Damage', v: Math.round(state.damage) + '%', bar: state.damage / 100, warn: state.damage > 50 }] : [])]); ui.hints(free ? [[input.key('V', 'Y'), this.walker.first ? 'Third person' : 'First person'], [input.key('M', 'Start'), 'Menu']] : []);
  },
  gait() { const b = robots[state.body]; return { walk: b.walk, run: b.run, jump: b.jump }; },
  setFov(f) { if (Math.abs(this.camera.fov - f) > .01) { this.camera.fov = f; this.camera.updateProjectionMatrix(); } },
  views() { return [this.sky, { scene: this.scene, camera: this.camera }]; },

  // ---- actions the rooms call ----
  elevator() { ui.panel({ title: 'Elevator', side: 'center', options: rooms.map(r => ({ label: r.name, note: r.id === this.roomId ? 'You are here' : r.note, disabled: r.id === this.roomId, action: () => this.ride(r.id) })) }); },
  async ride(id) { engine.busy = true; audio.sfx('door'); await engine.fade(1, .35, rooms.find(r => r.id === id).name); audio.tone(70, 95, .9, .18, 'sine'); this.setRoom(id); await engine.wait(.6); audio.sfx('door'); engine.busy = false; await engine.fade(0, .45); },
  openHelm() {
    const loc = planets[state.location], h = this.built.control.helm; this.cine(h.eye, h.look); const back = () => this.release();
    ui.panel({ title: 'Helm', side: 'left', text: loc ? `In orbit of ${loc.name}.` : 'Docked at the space station.', onClose: back, options: [...(loc ? [{ label: state.scanned ? 'Scan again' : 'Scan the planet', note: state.scanned ? 'Landing zone already marked' : 'Finds the landing zone', action: () => this.scan() }] : []), { label: 'Set course', note: 'Planets and the space station', action: () => this.openCourse() }, { label: 'Step away', action: back }] });
  },
  openCourse() {
    const go = id => this.travel(id); ui.panel({ title: 'Set course', side: 'left', text: state.transport.length ? 'Capsules are still aboard the transport ship. They will travel with you.' : '', onClose: () => this.release(), options: [{ label: 'Space station', note: state.location === 'station' ? 'You are here' : 'Unload minerals, complete missions', disabled: state.location === 'station', action: () => go('station') }, ...Object.values(planets).map(p => ({ label: p.name, note: !p.ground ? `${p.kind}. Not built yet` : p.id === state.location ? 'You are here' : p.kind, disabled: !p.ground || p.id === state.location, swatch: p.colors ? css(p.colors.b) : '#8d8478', action: () => go(p.id) }))] });
  },
  async travel(id) {
    this.lockT = true; const s = this.sky; this.cine(V(0, 1.9, -2.6), V(0, 1.75, -8), 66); audio.sfx('warp'); ui.toast(id === 'station' ? 'Course set for the space station.' : `Course set for ${planets[id].name}.`, 3);
    const from = s.body.position.clone(); await engine.tween(1.8, k => { s.body.position.set(from.x + k * k * 420, from.y - k * k * 60, from.z + k * k * 260); s.warpK = k * k * .5; }); s.body.visible = false; await engine.tween(1.1, k => { s.warpK = .5 + k * .5; engine.shake = k * .5; this.last && (this.last.fov = 66 + k * 22); }); await engine.wait(1.7);
    state.location = id; state.scanned = id === 'station'; s.setLocation(id); this.built.control?.refresh(); const H = s.home.clone(); s.body.position.copy(H).multiplyScalar(40); audio.hiss(2.2, .4, 2600, 90);
    await engine.tween(2.6, k => { const e = 1 - Math.pow(1 - k, 4); s.warpK = Math.max(0, 1 - k * 2.6); s.body.position.copy(H).multiplyScalar(lerp(40, 1, e)); this.last.fov = lerp(88, 62, e); engine.shake = (1 - k) * .4; }); s.warpK = 0; s.body.position.copy(H); save(); this.lockT = false;
    if (id === 'station') { ui.toast('Docked. Unload the bays from the resource room.', 6); audio.sfx('clunk'); await engine.wait(1.4); this.release(); } else { ui.toast(`Arrived at ${planets[id].name}.`, 3); await engine.wait(1); this.openHelm(); }
  },
  async scan() {
    this.lockT = true; const s = this.sky, u = s.body.userData.u; this.cine(V(1.2, 1.95, -3.6), V(3.6, .6, -20), 48); await engine.wait(.9); audio.sfx('scan'); ui.toast('Scanning.', 3); await engine.tween(3.4, k => { u.uScan.value = k; if (Math.random() < .06) audio.sfx('ping'); }); u.uScan.value = -1; audio.sfx('done'); state.scanned = true; save(); const p = planets[state.location], m = mission(); ui.toast(`${resources[p.res[0]].name} found on ${p.name}. Landing zone marked. Take the elevator to the transport bay.`, 7); await engine.tween(3.2, k => { u.uTarget.value = Math.min(1, k * 5); }); this.lockT = false; this.release();
  },
  openCargo() { const n = state.transport.length; ui.panel({ title: 'Cargo lift', side: 'left', text: n ? `${n} capsule${n > 1 ? 's' : ''} on the transport ship.` : 'No capsules on the transport ship.', onClose: () => this.release(), options: [{ label: 'Lower the cylinder and unload', disabled: !n, note: 'Sends capsules up to the resource room', action: async () => { this.lockT = true; this.cine(V(9.6, 3.1, 8.6), V(0, 4.6, .4), 62); await engine.wait(.5); await this.room.unload(); this.lockT = false; this.release(); ui.toast('Capsules are waiting in the resource room.', 5); } }, { label: 'Step away', action: () => this.release() }] }); },
  openBays() {
    const inn = state.intake, st = state.location === 'station', bays = state.bays, stay = () => this.openBays(), used = bays.filter(Boolean).length, free = bays.indexOf(null), con = this.room.points[0]; this.cine(con.eye, con.look);
    ui.panel({ title: 'Bay control', side: 'left', text: `${used} of 10 bays in use. ${inn.length} capsule${inn.length === 1 ? '' : 's'} waiting.`, onClose: () => this.release(), options: [
      { label: 'Process all into the next free bays', disabled: !inn.length || free < 0, note: inn.length ? resources[inn[0]].name : 'Nothing waiting', action: async () => { while (state.intake.length && state.bays.includes(null)) await this.process(state.bays.indexOf(null), state.intake.length > 1 ? 1.5 : 1); stay(); } }, { label: 'Process one and pick the bay', disabled: !inn.length || free < 0, action: () => ui.panel({ title: 'Pick a bay', grid: true, side: 'left', onClose: stay, options: bays.map((b, i) => ({ label: `Bay ${i + 1}`, note: b ? resources[b].name : 'Empty', disabled: !!b, action: async () => { await this.process(i); stay(); } })) }) },
      { label: 'Unload all bays to the station', disabled: !st || !used, note: st ? (used ? `${used} ready` : 'Bays are empty') : 'Only while docked at the station', action: () => this.unloadAll() }, { label: 'Step away', action: () => this.release() }] });
  },
  async process(i, fast = 1) { const id = state.intake.shift(); state.bays[i] = id; save(); this.lockT = true; const v = this.room.view(i); this.cine(v[0], v[1], 50); await engine.wait(.5 / fast); await this.room.cycle(i, id, false, fast); this.lockT = false; },
  async unloadAll() {
    this.lockT = true; for (let i = 0; i < 10; i++) { const id = state.bays[i]; if (!id) continue; const v = this.room.view(i); this.cine(v[0], v[1], 50); await this.room.cycle(i, id, true, 1.8); state.bays[i] = null; const m = missions.find((q, n) => n >= state.mission && q.res === id && (state.delivered[q.id] || 0) < q.capsules); if (m) state.delivered[m.id] = (state.delivered[m.id] || 0) + 1; save(); }
    this.lockT = false; this.release(); let m = mission(), msg = 'Minerals delivered to the station.'; while (m && (state.delivered[m.id] || 0) >= m.capsules) { state.mission++; msg = `Mission complete: ${m.title}.`; m = mission(); audio.sfx('done'); } save();
    const next = mission(); ui.panel({ title: msg, side: 'center', text: next ? `Next: ${next.title}. Collect ${next.capsules} capsules of ${resources[next.res].name} on ${next.planetName}.` : state.mission >= missions.length ? 'That is every mission built so far. You can keep exploring, or start again from the menu.' : '', options: [{ label: 'Continue' }] });
  },
  openBodies() { ui.panel({ title: 'Robot bodies', side: 'left', text: 'New bodies arrive as missions are completed.', options: [...Object.entries(robots).map(([id, b]) => ({ label: b.name, note: state.mission >= b.unlock ? (id === state.body ? 'In use' : b.note) : `Locked until ${b.unlock} missions are done`, swatch: css(b.hull), disabled: state.mission < b.unlock || id === state.body, action: () => { state.body = id; save(); this.setBody(); this.room.refresh(); audio.sfx('clunk'); } })), { label: 'Step away' }] }); },
  async repair() { if (state.damage <= 0) { ui.toast('No damage to repair.', 3); audio.sfx('no'); return; } this.lockT = true; const c = this.room.cradle, d = state.damage; this.walker.place(c.x, .16, c.z, 2.4); this.room.setWork(1); this.showBot = true; this.floorY = .16; this.cine(V(c.x - 1.35, 1.7, c.z + 2.5), V(c.x, 1.1, c.z), 58); audio.level('drill', .05, 70); await engine.tween(3.2, k => { state.damage = d * (1 - k); this.walker.hidden = false; }); audio.level('drill', 0); this.room.setWork(0); this.showBot = false; this.floorY = 0; audio.sfx('done'); state.damage = 0; save(); this.walker.place(c.x - 1.8, 0, c.z, 1.6); this.lockT = false; this.release(); ui.toast('Repairs complete.', 3); },
  async telescope() { this.lockT = true; const b = this.sky.body.position.clone().normalize(), p = V(0, 2.4, -1.6); let a = Math.atan2(-b.x, -b.z), e = Math.asin(b.y), z = 24; this.hint = 'Step back from the telescope'; input.wantLock = true; ui.toast('Look around to move the telescope. W and S zoom.', 5); input.clear(); let on = true, n = 0; while (on) { if (++n === 25) { this.room.group.visible = false; document.body.classList.add('scope'); } const k = z / 60; a -= (input.look.x + input.turn * .02) * k; e = clamp(e - input.look.y * k, -.5, 1.45); z = clamp(z * (1 - input.move.y * .018), 4, 40); this.cine(p, V(p.x - Math.sin(a) * Math.cos(e), p.y + Math.sin(e), p.z - Math.cos(a) * Math.cos(e)), z); await engine.wait(0); if (input.eat('interact') || input.eat('back') || input.eat('menu')) on = false; } this.hint = null; this.room.group.visible = true; document.body.classList.remove('scope'); this.lockT = false; this.release(); },
  board() { if (state.location === 'station') { ui.toast('Docked at the station. Set course for a planet first.', 4); audio.sfx('no'); return; } if (!state.scanned) { ui.toast('Scan the planet from the control room first.', 4); audio.sfx('no'); return; } if (state.transport.length >= 3) { ui.toast('The transport ship is full. Unload the capsules first.', 4); audio.sfx('no'); return; } audio.sfx('door'); engine.go('world', { mode: 'bay' }, 'Boarding'); },
  goOutside() { audio.sfx('door'); audio.hiss(1.4, .3, 2000, 100); engine.go('world', { mode: 'eva' }, 'Airlock cycling'); },
};
