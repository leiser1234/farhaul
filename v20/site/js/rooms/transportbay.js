// Transport bay: the transport ship, the big doors, and the ceiling cylinder that lifts capsules off the ship.
// The flight module reuses hangar() inside the mothership, so what you fly out of is the same room.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { txt, col, gfx } from '../core/displays.js';
import { V, ease, lerp, clamp } from '../core/util.js';
import { craftFor } from '../models/craft.js';
import { makeCapsule } from '../models/capsule.js';
import { resources } from '../data/resources.js';
import { engine } from '../core/engine.js';
import { audio } from '../core/audio.js';
import { save, slots, racks, bringAboard } from '../core/state.js';

export function hangar(k, back = true) {
  const m = k.m, W = 25, H = 10, D = 27; k.shell(W, H, D, { open: 'n', tile: 4 }); k.ribs(W, H, D, 6);
  const doors = [-1, 1].map(s => { const g = new THREE.Group(); k.g.add(g); k.box(W / 2, H, .6, m.white, s * W / 4, H / 2, -D / 2, g, .05); for (let i = 0; i < 4; i++) k.box(W / 2 - .8, .22, .7, m.dark, s * W / 4, 1.2 + i * 2.5, -D / 2, g); k.box(.5, H, .72, m.haz, s * .3, H / 2, -D / 2, g, .02); return { g, s }; });
  k.cyl(5.6, 5.6, .06, m.dark, 0, .03, 0); const r = k.add(new THREE.TorusGeometry(5.2, .07, 8, 80), m.red, 0, .07, 0); r.rotation.x = Math.PI / 2; r.castShadow = false; for (const s of [-1, 1]) { k.box(.5, .02, 24, m.haz, s * 6.6, .015, 0); for (let i = 0; i < 9; i++) { const l = k.box(.16, .06, .5, m.warm, s * 6.0, .04, -12 + i * 2.9); l.castShadow = false; } k.strip(24, s * 6.5, H - .25, 0); k.strip(24, s * 10.5, H - 1.4, 0, 0, m.red); }
  const setDoor = o => doors.forEach(d => { d.g.position.x = d.s * o * (W / 2 - .4); d.g.scale.x = 1; d.g.visible = o < .999; }); setDoor(0); return { W, H, D, setDoor };
}
export function build(ctx) {
  const k = new Kit(), m = k.m, h = hangar(k), { W, H, D } = h, spec = craftFor(ctx.state.ship), ship = spec.make(); ship.position.y = .06; k.g.add(ship); ship.userData.target = { gear: 1, ramp: 1 };
  for (const b of spec.blocks) k.block(...b);
  // cylinder in the ceiling
  const drop = new THREE.Group(); drop.position.set(0, H, .9); k.g.add(drop); k.cyl(1.5, 1.5, .5, m.dark, 0, H - .22, .9); k.cyl(1.22, 1.22, 1.0, m.white, 0, 5.8, 0, drop); k.cyl(1.26, 1.26, .18, m.acc, 0, 5.4, 0, drop); const gt = k.cyl(1.05, 1.05, 4.4, m.glass, 0, 3.0, 0, drop); gt.castShadow = false; for (let i = 0; i < 5; i++) { const a = i * 1.257; k.box(.13, 4.6, .13, m.steel, Math.cos(a) * 1.06, 3, Math.sin(a) * 1.06, drop); } k.cyl(1.22, 1.12, .7, m.white, 0, .5, 0, drop); k.cyl(1.24, 1.24, .12, m.red, 0, .85, 0, drop).castShadow = false; k.cyl(1.16, 1.2, .2, m.dark, 0, .06, 0, drop);
  // stores and machinery round the walls
  for (const [x, z, n] of [[-10.6, -8, 3], [-10.8, 2.5, 2], [10.7, -9, 3], [10.8, 8.5, 2]]) { for (let i = 0; i < n; i++) { k.box(1.6, 1.2, 1.5, i % 2 ? m.white : m.acc, x, .62, z + i * 1.75, null || undefined, .06); if (i < n - 1) k.box(1.2, .9, 1.1, m.mid, x, 1.7, z + i * 1.75 + .5, undefined, .05); } k.block(x, z + (n - 1) * .88, 1.8, n * 1.75, 2); }
  for (const s of [-1, 1]) { k.pipe([[s * 12.2, 7, -13], [s * 12.2, 7, 13]], .18, m.steel); k.pipe([[s * 11.9, 6.4, -13], [s * 11.9, 6.4, 0], [s * 11.9, 1, .6]], .1, m.acc); k.box(1, 3.4, 2.4, m.white, s * 11.9, 1.7, -2.5); k.box(.05, 1.4, 1.6, m.dark, s * 11.38, 2.2, -2.5); k.block(s * 11.9, -2.5, 1.2, 2.6, 4); }
  k.display(5, 1.7, -7.4, 5.0, D / 2 - .1, { ry: Math.PI, px: 1100, fps: 8, draw: (g, w, h, q) => { txt(g, 'Transport bay', 28, 84, 84, col.ink, 'left', 700); txt(g, `${ctx.state.transport.length} of ${racks()} capsules aboard`, 28, 140, 46, col.amb); gfx.ship(g, 24, 170, w * .5, h - 190, q, 1, 'Mothership'); gfx.radar(g, w * .5 + 40, 20, w * .5 - 60, h - 40, q, 3); } });
  const con = k.console(8.2, 4.2, Math.PI / 2, (g, w, h, q, m2) => { m2 || txt(g, ctx.state.bayOpen ? 'Doors open' : 'Doors closed', 24, 56, 56, ctx.state.bayOpen ? col.amb : col.ink, 'left', 700); const N = racks(), sw = 354 / N; for (let i = 0; i < N; i++) { const part = Object.entries(ctx.state.partial), nt = ctx.state.transport.length, pt = part[i - nt], id = ctx.state.transport[i] || pt?.[0], hh = pt ? 170 * pt[1] / 4 : 170, x = 28 + i * sw; g.strokeStyle = col.amb; g.lineWidth = N > 3 ? 3 : 4; g.strokeRect(x, 90, sw - 22 + (N > 3 ? 12 : 0), 190); if (id) { g.fillStyle = '#' + new THREE.Color(resources[id].color).getHexString(); g.globalAlpha = .6 + .3 * Math.sin(q * 3 + i); g.fillRect(x + (N > 3 ? 5 : 10), 270 - hh, N > 3 ? sw - 20 : 76, hh); g.globalAlpha = 1; } } gfx.flow(g, 400, 84, w - 424, 200, q, 2, 'Hydraulics'); gfx.bars(g, 24, 306, w * .5 - 30, h - 330, q, 6, 'Lift power'); gfx.dials(g, w * .5 + 10, 306, w * .5 - 34, h - 330, q, 3, 'Pressure'); }, { w: 1.7, h: 1 }), lift = k.elevator(D / 2);
  const rack = []; let y = 0;
  const api = k.done({
    bounds: { x: W / 2 - .4, z0: -D / 2 + .8, z1: D / 2 - .5 }, height: H, spawn: { x: -7.4, z: 8.6, yaw: -.55 }, ship, hum: .12, setDoor: h.setDoor,
    points: [{ pos: spec.board, r: 2.3, label: 'Board the transport ship', action: () => ctx.board() }, { pos: V(8.2, 1, 4.2), r: 2, label: 'Use the transport bay panel', action: () => ctx.openCargo(), display: con.display, eye: con.eye, look: con.look }], lift,
    lights: [[-6, 9, -6, 0xffe6c8, 60, 20], [6, 9, 5, 0xffe6c8, 60, 20], [0, 8.6, 9, 0xffe0c0, 34, 14], [-1.2, 2.9, spec.doorZ, 0xffc890, 9, 6], [0, 2, -9.5, 0xff6a3a, 10, 9]],
    // the ramp can be walked up
    floor: (x, z) => Math.abs(z - spec.doorZ) < .95 && x < -1.9 && x > -4.6 ? clamp((4.6 + x) / 2.6) * 1.3 + .06 : 0,
    // bay doors stay the way they were left
    async doors(o) { audio.sfx('door'); audio.tone(o ? 50 : 70, o ? 70 : 45, 3, .2, 'sawtooth'); await engine.tween(3, t => h.setDoor(o ? ease(t) : 1 - ease(t))); audio.sfx('clunk'); engine.shake = .2; },
    enter() { h.setDoor(ctx.state.bayOpen ? 1 : 0); ship.userData.setPorts(ctx.state.transport, resources, Object.keys(ctx.state.partial)); drop.position.y = H; },
    async unload() {
      const nf = ctx.state.transport.length, part = Object.entries(ctx.state.partial), list = [...ctx.state.transport, ...part.map(q => q[0])], y1 = 4.05; audio.tone(60, 90, 3, .16, 'sawtooth'); await engine.tween(3, t => { drop.position.y = lerp(H, y1, ease(t)); }); audio.sfx('thud'); engine.shake = .25; await engine.wait(.4);
      for (let i = 0; i < list.length; i++) { const c = makeCapsule(list[i]); if (i >= nf) c.userData.min.scale.multiplyScalar(.45 + .55 * part[i - nf][1] / 4); c.position.set(Math.cos(i * 2.094) * .52, -.3, Math.sin(i * 2.094) * .52); drop.add(c); rack.push(c); ship.userData.setPorts(list.slice(i + 1), resources); audio.tone(180, 420, 1.3, .1, 'triangle'); await engine.tween(1.4 * Math.min(1, 3 / list.length), t => { c.position.y = lerp(-.6, 2.6 - Math.floor(i / 3) * .95, ease(t)); }); }
      audio.tone(90, 60, 3, .16, 'sawtooth'); await engine.tween(2.8, t => { drop.position.y = lerp(y1, H, ease(t)); }); rack.splice(0).forEach(c => drop.remove(c)); audio.sfx('clunk'); bringAboard(ctx.state); save();
    },
    update(dt, t) { ship.userData.update(dt); rack.forEach(c => c.userData.update(t)); },
  }); return api;
}
