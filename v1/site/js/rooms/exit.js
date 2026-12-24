// Exit room: airlock for going outside.
import * as THREE from 'three';
import { Kit, ui2d } from './kit.js';
import { V } from '../core/util.js';
export function build(ctx) {
  const k = new Kit(), m = k.m, W = 6, H = 3.4, D = 8; k.shell(W, H, D, { open: 'n' }); k.ribs(W, H, D, 3);
  const z = -D / 2; for (const s of [-1, 1]) k.box(1.5, H, .5, m.white, s * 2.25, H / 2, z); k.box(3, .5, .5, m.white, 0, H - .25, z); k.box(3, .5, .5, m.white, 0, .1, z); k.box(3, .9, .2, m.white, 0, .8, z); k.box(3, .5, .2, m.white, 0, 2.7, z); for (const s of [-1, 1]) k.box(.6, 2.6, .2, m.white, s * 1.2, 1.7, z); const w = k.add(new THREE.TorusGeometry(.92, .1, 10, 48), m.acc, 0, 1.85, z + .12); k.add(new THREE.PlaneGeometry(1.9, 1.5), m.glass, 0, 1.85, z).castShadow = false; for (let i = 0; i < 12; i++) { const a = i * .5236; k.cyl(.05, .05, .08, m.steel, Math.cos(a) * .92, 1.85 + Math.sin(a) * .92, z + .22).rotation.x = Math.PI / 2; } k.slab(3, 1.2, m.haz, 0, .02, z + 1, 0, -Math.PI / 2, 1.2);
  const con = k.console(2.3, -1.9, -Math.PI / 2, (g, w2, h) => { ui2d.bg(g, w2, h); ui2d.text(g, 'AIRLOCK', 24, 58, 50); ui2d.bars(g, 24, 80, w2 - 48, h - 110, 8, 3); }, { w: 1.2 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { k.cyl(.17, .17, 1.2, i ? m.white : m.acc, -2.5, .75, .4 + i * .5 + (s > 0 ? 1.1 : 0)); } k.block(-2.5, 1.2, .7, 2.6, 2);
  const lift = k.elevator(D / 2 - .1, ctx); k.strip(6, 0, H - .2, 0); return k.done({ bounds: { x: W / 2 - .35, z0: z + .7, z1: D / 2 - .4 }, height: H, spawn: { x: 0, z: .9, yaw: 0 }, hum: .08, lights: [[0, 3, 1, 0xffe6c8, 9, 7], [0, 2.8, -2.4, 0xff7a4a, 7, 6], [0, 2, 3, 0xffe6c8, 3, 5], [0, 0, 0, 0xffffff, 0, 1], [0, 0, 0, 0xffffff, 0, 1]], points: [{ pos: V(1.4, 1, -2), r: 1.9, label: 'Cycle the airlock and go outside', action: () => ctx.goOutside() }, lift], update() { } });
}
