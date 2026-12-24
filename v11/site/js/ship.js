// Ship module: walking round the mothership, riding the elevator and using its screens. Rooms come from data/rooms.js.
import * as THREE from 'three';
import { engine } from './core/engine.js';
import { input } from './core/input.js';
import { ui } from './core/ui.js';
import { audio } from './core/audio.js';
import { tickDisplays, gfx, txt, col } from './core/displays.js';
import { state, save, deposit, pickDeposit, slots, objective, mission, count, CARRY, given, isDone, wants, unlocked, missionNo, settle } from './core/state.js';
import { V, clamp, ease, lerp, smooth, damp, angDelta } from './core/util.js';
import { Walker } from './core/walker.js';
import { Sky } from './models/sky.js';
import { makeRobot } from './models/robot.js';
import { Cabin, DOOR } from './rooms/kit.js';
import { rooms } from './data/rooms.js';
import { planets } from './data/planets.js';
import { resources } from './data/resources.js';
import { robots } from './data/robots.js';
import { missions } from './data/missions.js';

const css = h => '#' + new THREE.Color(h).getHexString(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
export const ship = {
  name: 'ship', built: {}, state,
  init() {
    const s = this.scene = new THREE.Scene(); s.environment = engine.envMap; s.environmentIntensity = .24; this.camera = new THREE.PerspectiveCamera(62, 1, .05, 400); this.sky = new Sky({ windows: true });
    this.hemi = new THREE.HemisphereLight(0xfff0dd, 0x4a3b32, .34); s.add(this.hemi); this.lamps = []; for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); s.add(l); this.lamps.push(l); } this.cabin = new Cabin(s); this.cabLamp = new THREE.PointLight(0xffe4c2, 3.4, 4.5, 1.6); this.cabLamp.position.set(0, 2.1, 1.3); this.cabin.g.add(this.cabLamp);
    this.key = new THREE.DirectionalLight(0xfff0dc, .7); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); const c = this.key.shadow.camera; c.near = 1; c.far = 40; this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .03; s.add(this.key, this.key.target); this.walker = new Walker(new THREE.Group()); this.setBody();
  },
  setBody() { const o = this.walker.robot; this.scene.remove(o); this.bot = makeRobot(state.body); this.walker.robot = this.bot; this.scene.add(this.bot); this.bot.position.copy(this.walker.pos); this.bot.rotation.y = this.walker.heading; },
  async enter({ room = 'control', at } = {}) { if (this.sky.loc !== state.location) this.sky.setLocation(state.location); this.setBody(); const u = this.sky.body.userData.u; if (u) u.uTarget.value = state.scanned ? 1 : 0; this.lockT = false; this.mode = ''; this.showBot = false; this.walker.pose = null; this.setRoom(room, at); ui.hud(true); input.wantLock = true; audio.quiet(); },
  // Drop whatever was going on, for going back to the main menu or loading a game. Rooms are rebuilt when next visited.
  reset() {
    this.lockT = this.riding = this.showBot = this.charging = false; this.mode = ''; this.cam = this.last = this.at = null; this.cineK = 0; this.walker.pose = null; this.cabin.info.moving = false; this.cabin.g.visible = true; document.body.classList.remove('scope'); this.sky.warpK = 0; this.sky.body.visible = this.sky.giant.visible = true; this.sky.loc = null;
    for (const id in this.built) { const r = this.built[id]; this.scene.remove(r.group); r.group.traverse(o => o.geometry?.dispose()); r.displays.forEach(d => d.tex.dispose()); } this.built = {}; this.room = null;
  },
  place() { const p = this.walker.pos, c = this.room && !this.riding && !this.inCab(); return this.room ? { loc: state.location, room: this.roomId, ...(c ? { x: p.x, z: p.z, yaw: this.walker.yaw } : {}) } : undefined; },
  exit() { audio.level('hum', 0); ui.clearMarks(); ui.prompt(null); save(); },
  setRoom(id, at, keep = false) {
    if (this.room) this.scene.remove(this.room.group); const def = rooms.find(r => r.id === id) || rooms[0]; const old = this.room, r = this.built[def.id] ||= def.build(this); this.room = r; this.roomId = def.id; this.def = def; this.scene.add(r.group); r.enter?.(); r.displays.forEach(d => { d.due = 0; }); this.cabin.place(r.lift.z); this.cabin.info.from = def.name; this.was = 9;
    if (keep) { this.walker.pos.z += r.lift.z - old.lift.z; this.walker.camPos.z += r.lift.z - old.lift.z; this.walker.snap = true; r.lift.set(0); } else { const p = at || r.spawn; this.walker.place(p.x, r.floor?.(p.x, p.z) || 0, p.z, p.yaw); r.lift.set(0); this.cineK = 0; this.cam = null; }
    this.lamps.forEach((l, i) => { const q = r.lights[i]; if (q) { l.position.set(q[0], q[1], q[2]); l.color.set(q[3]); l.intensity = q[4] * .5; l.distance = q[5]; } else l.intensity = 0; }); const e = Math.min(15, r.bounds.x + 2), c = this.key.shadow.camera; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.updateProjectionMatrix(); this.key.position.set(2.5, r.height + 8, 4); audio.level('hum', r.hum || .08); this.walker.hidden = false;
  },
  // Camera pose for a console or cutscene. release() hands the view back to the player.
  cine(pos, look, fov = 62) { this.cam = { pos: pos.clone(), look: look.clone(), fov }; }, release() { this.cam = null; },
  inCab(p = this.walker.pos) { return p.z > this.room.lift.z + .3; },
  resolve(p) {
    const b = this.room.bounds, L = this.room.lift, door = Math.abs(p.x) < DOOR.w / 2 - .02 && L.open > .55, cab = p.z > L.z - .02;
    if (cab || (door && p.z > b.z1 - .05)) { p.x = clamp(p.x, -(DOOR.w / 2 - .3), DOOR.w / 2 - .3); p.z = clamp(p.z, L.open > .55 ? -99 : L.z + .45, L.z + this.cabin.depth - .75); return; }
    if (b.r) { const d = Math.hypot(p.x, p.z); if (d > b.r && !(Math.abs(p.x) < .7 && p.z > 0)) { p.x *= b.r / d; p.z *= b.r / d; } } else p.x = clamp(p.x, -b.x, b.x); p.z = clamp(p.z, b.z0, door ? 99 : b.z1);
    for (const q of this.room.blocks) { const R = .36, dx = p.x - q.x, dz = p.z - q.z, ox = q.w + R - Math.abs(dx), oz = q.d + R - Math.abs(dz); if (ox > 0 && oz > 0 && p.y < q.h) { if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; } } if (this.room.resolve) this.was = this.room.resolve(p, this.was);
  },
  clampCam: (c, t) => { const r = ship.room, b = r.bounds, m = .12; if (b.r) { const d = Math.hypot(c.x, c.z), R = b.r + .1; if (d > R) { c.x *= R / d; c.z *= R / d; } } else { c.x = clamp(c.x, -b.x - .05, b.x + .05); c.z = clamp(c.z, b.z0 - m, b.z1 + m); } c.y = clamp(c.y, .25, r.height - .45); },
  update(dt) {
    const w = this.walker, r = this.room, t = engine.time, free = !ui.open && !this.cam && !engine.busy && !this.lockT, B = robots[state.body], limp = state.battery <= 0; w.forceFirst = w.pos.z > r.lift.z - .15 && Math.abs(w.pos.x) < 1.2;
    if (w.pose) { w.vel.set(0, 0, 0); this.bot.position.copy(w.pos); this.bot.rotation.y = w.heading; } else w.update(dt, { gravity: 9.8, ground: (x, z) => r.floor?.(x, z) || 0, resolve: p => this.resolve(p), walk: B.walk, run: B.run, jump: B.jump, limp }, free);
    if (free) state.battery = clamp(state.battery - (.012 + (w.speed > .5 ? (input.run ? .13 : .06) : 0)) * B.drain * dt, 0, 100); if (state.battery < 25 && !this.warned) { this.warned = true; ui.toast('Battery low. The repair cradle will recharge you.', 5); audio.sfx('low'); } if (state.battery > 40) this.warned = false;
    this.bot.userData.setCharge(state.battery / 100); this.bot.userData.animate(dt, { speed: w.pose ? 0 : w.speed, grounded: w.grounded, t, low: limp }); w.camera(this.camera, dt, this.clampCam);
    // elevator doors
    const L = r.lift, cab = this.inCab(), near = !this.riding && Math.hypot(w.pos.x, w.pos.z - L.z) < 2.7, o = clamp(L.open + (near ? 1 : -1) * dt * 1.7); if (o !== L.open) { if (L.open === 0 || L.open === 1) audio.sfx('door'); L.set(o); }
    let best = null, nd = 9; for (const p of r.points) { const d = Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z); if (d < p.r && d < nd) { nd = d; best = p; } } if (cab) best = { label: 'Choose a floor', action: () => this.elevator() };
    r.update(dt, t); tickDisplays(cab ? [this.cabin.panel, ...r.displays.slice(0, 2)] : r.displays.concat(this.cabin.panel), t, engine.quality === 'high' ? 2 : 1);
    this.cineK = damp(this.cineK, this.cam ? 1 : 0, 4.6, dt); if (this.cam) this.last = this.cam; this.bot.visible = !w.first; if (this.cineK > .002 && this.last) { const k = ease(this.cineK), c = this.camera, q0 = c.quaternion.clone(), l = this.last; c.position.lerp(l.pos, k); M4.lookAt(l.pos, l.look, c.up); c.quaternion.copy(q0.slerp(Q.setFromRotationMatrix(M4), k)); this.setFov(lerp(62, l.fov, k)); if (k > .35) this.bot.visible = !!this.showBot; } else this.setFov(62);
    if (engine.shake > 0) { this.camera.position.x += (Math.random() - .5) * engine.shake * .1; this.camera.position.y += (Math.random() - .5) * engine.shake * .1; } this.camera.updateMatrixWorld(); if (this.mode === 'scope') this.scope(dt);
    this.sky.update(dt, t); this.sky.sync(this.camera);
    if (free) { ui.prompt(best?.label); if (best && input.eat('interact')) { if (best.eye) this.cine(best.eye, best.look); this.at = best; best.action(); } } else if (!ui.open && this.mode !== 'scope') ui.prompt(null);
    const m = mission(); ui.objective(ui.onScreen ? '' : objective('ship'), m ? `Mission ${missionNo()}: ${m.title}` : 'Missions'); ui.stats([{ k: 'Room', v: this.def.name }, ...(state.damage > 0 ? [{ k: 'Damage', v: Math.round(state.damage) + '%', bar: state.damage / 100, warn: state.damage > 50 }] : [])], { charging: this.charging }); ui.hints(free ? [[input.label('view'), w.first ? 'Third person' : 'First person'], [input.label('menu'), 'Menu'], [input.label('help'), 'Controls']] : []);
  },
  setFov(f) { if (Math.abs(this.camera.fov - f) > .01) { this.camera.fov = f; this.camera.updateProjectionMatrix(); } },
  views() { return [this.sky, { scene: this.scene, camera: this.camera }]; }, get con() { return this.at?.display; },

  // ---- elevator: you ride inside it, no cuts ----
  elevator() { const z = this.room.lift.z, c = this.cabin; this.cine(c.eye(z), c.look(z)); ui.panel({ title: 'Elevator', on: c.panel, grid: true, wide: true, onClose: () => this.release(), options: rooms.map(r => ({ label: r.name, note: r.id === this.roomId ? 'You are here' : r.note, disabled: r.id === this.roomId, action: () => this.ride(r.id) })) }); },
  async ride(id) {
    const c = this.cabin, I = c.info, to = rooms.findIndex(r => r.id === id), hops = Math.abs(to - rooms.findIndex(r => r.id === this.roomId)), dir = to > rooms.findIndex(r => r.id === this.roomId) ? 1 : -1, w = this.walker; this.lockT = this.riding = true; I.moving = true; I.k = 0; I.to = rooms[to].name; w.place(0, 0, this.room.lift.z + 1.1, Math.PI); w.heading = Math.PI; await engine.wait(.75); audio.sfx('clunk'); input.rumble(.55, 140); audio.tone(52, 86, 1.2, .2, 'sine'); const T = 2.4 + hops * .28; let swapped = false, last = 0;
    await engine.tween(T, k => { const v = smooth(0, .2, k) * smooth(1, .78, k); c.run((k - last) * T, dir * v * 1.9); last = k; I.k = k; input.hum(.1 + v * .32); engine.shake = Math.max(engine.shake, v * .1); audio.level('engine', v * .07, 120 + v * 90); if (k > .5 && !swapped) { swapped = true; this.setRoom(id, null, true); I.to = rooms[to].name; } if (k > .3) { this.release(); w.yaw = w.heading = Math.PI * (1 - ease(clamp((k - .45) / .42))); w.pitch = 0; } });
    audio.level('engine', 0); audio.sfx('ping'); input.rumble(.6, 150); I.moving = false; this.riding = this.lockT = false; save();
  },

  // ---- helm ----
  openHelm() {
    const loc = planets[state.location], h = this.built.control.helm; this.at = h; this.cine(h.eye, h.look); const back = () => this.release();
    ui.panel({ title: 'Helm', on: h.display, art: (g, w, H, t) => { gfx.globe(g, 4, 20, w - 10, H * .52, t, 2, loc ? loc.name : 'Station'); gfx.wave(g, 4, H * .52 + 34, w - 10, H * .48 - 60, t, 4, 'Drive'); }, text: loc ? `In orbit of ${loc.name}` : 'Docked at the space station', onClose: back, options: [...(loc ? [{ label: state.scanned ? 'Scan again' : 'Scan the planet', note: state.scanned ? 'Landing zone already marked' : 'Finds the landing zone', action: () => this.scan() }, ...(state.scanned && loc.deposits ? [{ label: 'Choose a deposit', note: `Now: ${resources[deposit(loc).res].name}, ${deposit(loc).name.toLowerCase()}`, action: () => this.openScanner() }] : [])] : []), { label: 'Set course', note: 'Planets and the space station', action: () => this.openCourse() }, { label: 'Step away', action: back }] });
  },
  // Planet scanner: pick which deposit to work on this trip.
  openScanner() {
    const p = planets[state.location], s = this.built.control.scanner; if (!p?.deposits || !state.scanned) { ui.toast('Scan the planet at the helm first.', 4); return this.release(); } this.built.control.refresh(); this.at = s; this.cine(s.eye, s.look, 58); const m = mission(), now = deposit(p), left = r => m?.planet === p.id ? Math.max(0, (m.need[r] || 0) - given(m, r) - count(state.bays, r) - count(state.intake, r) - count(state.transport, r)) : 0;
    ui.panel({ title: 'Choose a deposit', on: s.display, wide: true, onClose: () => this.release(), options: [...p.deposits.map(d => ({ label: `${resources[d.res].name}: ${d.name}`, note: `${d.note}${left(d.res) ? '. Needed' : ''}`, swatch: css(resources[d.res].color), action: () => { pickDeposit(p, d.id); audio.sfx('done'); ui.toast(`Beacon set at ${d.name.toLowerCase()}. Only ${resources[d.res].name} can be mined on this trip.`, 6); this.release(); } })), { label: 'Step away', note: `Keep ${resources[now.res].name}`, action: () => this.release() }] });
  },
  openCourse() {
    const h = this.built.control.helm, back = () => this.openHelm(); ui.panel({ title: 'Set course', on: h.display, onClose: back, art: (g, w, H, t) => { gfx.stars(g, 4, 20, w - 10, H * .5, t, 5); gfx.globe(g, 4, H * .5 + 34, w - 10, H * .5 - 60, t, 2, 'Destination'); }, options: [{ label: 'Space station', note: state.location === 'station' ? 'You are here' : 'Unload minerals, complete missions', disabled: state.location === 'station', action: () => this.openDock() }, ...Object.values(planets).map(p => ({ label: p.name, note: !p.ground ? `${p.kind}. Not built yet` : p.id === state.location ? 'You are here' : p.kind + (p.body ? `. Best body: ${robots[p.body].name}` : ''), disabled: !p.ground || p.id === state.location, swatch: p.colors ? css(p.colors.b) : '#8d8478', action: () => this.travel(p.id) }))] });
  },
  openDock() { ui.panel({ title: 'Space station', on: this.built.control.helm.display, text: 'Who should dock the mothership?', onClose: () => this.openCourse(), options: [{ label: 'Autopilot docks it', note: 'Watch from outside', action: () => this.travel('station', true) }, { label: 'I will fly it in', note: 'You can hand over to the autopilot at any time', action: () => this.travel('station', false) }] }); },
  async travel(id, auto) {
    this.lockT = true; const s = this.sky; if (state.bayOpen) { state.bayOpen = false; audio.tone(70, 45, 2.4, .12, 'sawtooth'); this.sealed = true; } this.cine(V(0, 1.9, -2.2), V(0, 1.75, -8), 66); audio.sfx('warp'); ui.toast(id === 'station' ? 'Course set for the space station.' : `Course set for ${planets[id].name}.` + (this.sealed ? ' Bay doors closed for the jump.' : ''), 4); this.sealed = false;
    await engine.tween(2, k => { s.depart(k); s.warpK = k * k * .5; input.hum(.08 + k * .3); }); s.body.visible = false; s.giant.visible = false; await engine.tween(1.1, k => { s.warpK = .5 + k * .5; input.hum(.4 + k * .4); engine.shake = k * .5; this.last && (this.last.fov = 66 + k * 22); }); await engine.tween(1.7, () => { input.hum(.75); engine.shake = Math.max(engine.shake, .35); });
    if (state.location !== 'station') state.focus = state.location; state.location = id; state.scanned = id === 'station' || state.settings.unlock; save(); if (id === 'station') { this.lockT = false; await engine.go('world', { mode: 'approach', auto }, 'Leaving warp'); s.warpK = 0; return; }
    s.setLocation(id); this.built.control?.refresh(); audio.hiss(2.2, .4, 2600, 90); input.rumble(1, 260); s.arrive(0); await engine.tween(2.6, k => { const e = 1 - Math.pow(1 - k, 4); s.warpK = Math.max(0, 1 - k * 2.6); s.arrive(e); this.last.fov = lerp(88, 62, e); engine.shake = (1 - k) * .4; input.hum((1 - k) * .5); }); s.warpK = 0; this.lockT = false; ui.toast(`Arrived at ${planets[id].name}.`, 3); await engine.wait(1); this.openHelm();
  },
  async scan() {
    this.lockT = true; const s = this.sky, u = s.body.userData.u; this.cine(V(1.2, 1.95, -2.9), V(3.6, .7, -20), 48); await engine.wait(.9); audio.sfx('scan'); ui.toast('Scanning.', 3); await engine.tween(3.4, k => { u.uScan.value = k; if (Math.random() < .06) audio.sfx('ping'); }); u.uScan.value = -1; audio.sfx('done'); state.scanned = true; save(); const p = planets[state.location]; ui.toast(`${p.res.map(r => resources[r].name).join(' and ')} found on ${p.name}. Landing zone marked.${p.body && state.body !== p.body ? ` The ${robots[p.body].name} body suits this planet best.` : ''}`, 7); await engine.tween(3.2, k => { u.uTarget.value = Math.min(1, k * 5); }); this.lockT = false; this.release(); if (p.deposits) { this.built.control?.refresh(); await engine.wait(.4); if (!ui.open && this.roomId === 'control') this.openScanner(); } else this.built.control?.refresh();
  },

  // ---- cargo and bays ----
  openCargo() { const n = slots(), pn = Object.entries(state.partial), p = this.room.points.find(q => q.display); this.at = p; const open = state.bayOpen; ui.panel({ title: 'Transport bay', on: p.display, text: n ? `${n} capsule${n > 1 ? 's' : ''} on the transport ship${pn.length ? `. Part filled: ${pn.map(([r, k]) => `${resources[r].name} ${k} of ${CARRY}`).join(', ')}` : ''}` : 'No capsules on the transport ship', onClose: () => this.release(), options: [{ label: 'Lower the cylinder and unload', disabled: !n, note: 'Sends capsules up to the resource room', action: async () => { this.lockT = true; this.cine(V(9.6, 3.1, 8.6), V(0, 4.6, .4), 62); await engine.wait(.5); await this.room.unload(); this.lockT = false; this.release(); const got = pn.map(([r]) => state.store[r] ? `${resources[r].name} ${state.store[r]} of ${CARRY} is kept in the resource room` : `Your ${resources[r].name} capsule is now full`).join('. '); ui.toast(got ? got + '.' : 'Capsules are waiting in the resource room.', got ? 7 : 5); } }, { label: open ? 'Close the bay doors' : 'Open the bay doors', note: open ? 'They stay open until you close them' : 'They are closed', action: async () => { this.lockT = true; this.cine(V(8.6, 3.4, 9.4), V(-1.5, 4.2, -13), 66); await engine.wait(.4); state.bayOpen = !open; save(); await this.room.doors(!open); await engine.wait(.5); this.lockT = false; this.cine(p.eye, p.look); this.openCargo(); } }, { label: 'Step away', action: () => this.release() }] }); },
  openBays() {
    const inn = state.intake, st = state.location === 'station', bays = state.bays, stay = () => this.openBays(), used = bays.filter(Boolean).length, free = bays.indexOf(null), con = this.room.points[0]; this.at = con; this.cine(con.eye, con.look); const on = con.display;
    ui.panel({ title: 'Bay control', on, text: `${used} of 10 bays full, ${inn.length} capsule${inn.length === 1 ? '' : 's'} waiting${Object.keys(state.store).length ? `. Part capsules: ${Object.entries(state.store).map(([r, k]) => `${resources[r].name} ${k} of ${CARRY}`).join(', ')}` : ''}`, onClose: () => this.release(), options: [
      { label: 'Process all', disabled: !inn.length || free < 0, note: inn.length ? `${resources[inn[0]].name}, next free bays` : 'Nothing waiting', action: async () => { while (state.intake.length && state.bays.includes(null)) await this.process(state.bays.indexOf(null), state.intake.length > 1 ? 1.5 : 1); stay(); } }, { label: 'Process one, pick the bay', disabled: !inn.length || free < 0, action: () => ui.panel({ title: 'Pick a bay', on, grid: true, wide: true, onClose: stay, options: bays.map((b, i) => ({ label: `Bay ${i + 1}`, note: b ? resources[b].name : 'Empty', disabled: !!b, action: async () => { await this.process(i); stay(); } })) }) },
      { label: 'Unload all to the station', disabled: !st || !used, note: st ? (used ? `${used} ready` : 'Bays are empty') : 'Only while docked at the station', action: () => this.unloadAll() }, { label: 'Step away', action: () => this.release() }] });
  },
  async process(i, fast = 1) { const id = state.intake.shift(); state.bays[i] = id; save(); this.lockT = true; const v = this.room.view(i); this.cine(v[0], v[1], 56); await engine.wait(.5 / fast); await this.room.cycle(i, id, false, fast); this.lockT = false; },
  async unloadAll() {
    const goal = mission(), had = !goal || isDone(goal); this.lockT = true; for (let i = 0; i < 10; i++) { const id = state.bays[i]; if (!id) continue; const v = this.room.view(i); this.cine(v[0], v[1], 56); await this.room.cycle(i, id, true, 1.8); state.bays[i] = null; const m = missions.find((q, n) => n >= state.mission && q.need[id] && given(q, id) < q.need[id]); if (m) state.delivered[m.id + ':' + id] = given(m, id) + 1; save(); }
    let msg = 'Delivered to the station'; const before = state.mission; settle(); if (!had && isDone(goal)) { msg = `Mission complete: ${goal.title}`; audio.sfx('done'); } save(); this.lockT = false; const con = this.room.points[0], next = mission(), free = state.settings.unlock, fresh = free ? [] : Object.values(robots).filter(r => r.unlock > before && r.unlock <= state.mission).map(r => r.name); this.cine(con.eye, con.look); ui.panel({ title: msg, on: con.display, text: (fresh.length ? `New robot bodies in the repair room: ${fresh.join(' and ')}. ` : '') + (free && next && isDone(next) ? 'Everything is unlocked, so set course for any planet.' : next ? `${free ? 'Still to do' : 'Next'}: ${next.title}. Bring ${wants(next)} from ${next.planetName}.` : 'That is every mission built so far. Keep exploring, or start again from the menu.'), onClose: () => this.release(), options: [{ label: 'Continue', action: () => this.release() }] });
  },

  // ---- repair room, observatory, going out ----
  openBodies() { ui.panel({ title: 'Robot bodies', on: this.con, onClose: () => this.release(), options: [...Object.entries(robots).map(([id, b]) => ({ label: b.name, note: unlocked(b.unlock) ? (id === state.body ? 'In use' : b.note) : `Locked until ${b.unlock} missions are done`, swatch: css(b.hull), disabled: !unlocked(b.unlock) || id === state.body, action: () => { state.body = id; save(); this.setBody(); this.room.refresh(); audio.sfx('clunk'); this.release(); } })), { label: 'Step away', action: () => this.release() }] }); },
  async repair() {
    if (state.damage <= 0 && state.battery > 99) { ui.toast('Fully charged, no damage.', 3); audio.sfx('no'); return; } this.lockT = true; const c = this.room.cradle, d = state.damage, b = state.battery, w = this.walker; w.pose = true; w.pos.set(c.x, .16, c.z); w.heading = Math.PI / 2; this.showBot = true; this.charging = true; this.room.setWork(1); this.cine(V(c.x - 3.1, 1.75, c.z + 1.1), V(c.x, 1.15, c.z), 54); audio.level('drill', .05, 70); await engine.tween(2.2 + (100 - b) * .025, k => { state.damage = d * (1 - k); state.battery = lerp(b, 100, k); });
    audio.level('drill', 0); this.room.setWork(0); audio.sfx('done'); state.damage = 0; state.battery = 100; save(); w.pose = null; w.yaw = w.heading; w.snap = true; this.was = .1; this.showBot = this.charging = false; this.lockT = false; this.release(); ui.toast('Fully charged and repaired.', 3);
  },
  telescope() { const b = this.sky.body.position.clone().normalize(); this.sc = { a: Math.atan2(-b.x, -b.z), e: Math.asin(b.y), z: 24, t: 0 }; this.lockT = true; this.mode = 'scope'; this.cine(V(0, 2.4, -1.6), V(b.x * 9, 2.4 + b.y * 9, -1.6 + b.z * 9), 24); ui.toast('Look around to move the telescope. Forward and back zoom.', 5); },
  scope(dt) {
    const s = this.sc, k = s.z / 60, p = this.last.pos; if ((s.t += dt) > .7) { this.room.group.visible = false; this.cabin.g.visible = false; document.body.classList.add('scope'); } s.a -= (input.look.x + input.turn * dt * 1.4) * k; s.e = clamp(s.e - input.look.y * k, -.5, 1.45); s.z = clamp(s.z * (1 - input.move.y * dt * 1.2), 4, 40); this.cine(p, V(p.x - Math.sin(s.a) * Math.cos(s.e), p.y + Math.sin(s.e), p.z - Math.cos(s.a) * Math.cos(s.e)), s.z); ui.prompt([[input.label('cancel'), 'Step away from the telescope']]);
    if (s.t > .4 && (input.eat('back') || input.eat('cancel') || input.eat('interact') || input.eat('menu'))) { this.mode = ''; this.room.group.visible = this.cabin.g.visible = true; document.body.classList.remove('scope'); this.lockT = false; this.release(); audio.sfx('move'); }
  },
  board() { if (state.location === 'station') { ui.toast('Docked at the station. Set course for a planet first.', 4); audio.sfx('no'); return; } if (!state.scanned) { ui.toast('Scan the planet from the control room first.', 4); audio.sfx('no'); return; } if (slots() >= 3) { ui.toast('The transport ship is full. Unload the capsules first.', 4); audio.sfx('no'); return; } audio.sfx('door'); engine.go('world', { mode: 'bay' }, 'Boarding'); },
  async goOutside(side) { this.lockT = true; const r = this.room, h = r.hatch.position, w = this.walker; if (side === 'right' || side === 'left') this.cine(V(h.x * .35, 1.7, h.z + .5), V(h.x, 1.6, h.z), 60); else this.cine(V(.7, side === 'top' ? 1.1 : 2.2, h.z + 1.7), V(0, h.y, h.z), 66); audio.sfx('door'); r.turn(2.6); await engine.wait(1.2); audio.hiss(1.4, .3, 2000, 100); r.turn(0); this.lockT = false; engine.go('world', { mode: 'eva', side }, 'Airlock cycling'); },
};
