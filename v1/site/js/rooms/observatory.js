// Observatory: glass dome and telescope.
import * as THREE from 'three';
import { Kit, ui2d } from './kit.js';
import { V } from '../core/util.js';
export function build(ctx) {
  const k = new Kit(), m = k.m, R = 6.2; const f = k.add(new THREE.CircleGeometry(R, 64), m.floor); f.rotation.x = -Math.PI / 2; { const uv = f.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); }
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = k.box(1.66, 1.0, .3, i % 2 ? m.white : m.wall, Math.sin(a) * R, .5, Math.cos(a) * R); b.rotation.y = a; const t = k.box(1.7, .1, .42, m.dark, Math.sin(a) * R, 1.04, Math.cos(a) * R); t.rotation.y = a; const l = k.box(1.4, .04, .05, m.red, Math.sin(a) * (R - .18), .9, Math.cos(a) * (R - .18)); l.rotation.y = a; l.castShadow = false; }
  const rib = new THREE.TorusGeometry(R, .07, 8, 48, Math.PI); for (let i = 0; i < 8; i++) { const t = k.add(rib, m.white, 0, 1.05, 0); t.rotation.y = i * Math.PI / 8; } for (const e of [.42, .82, 1.16]) { const t = k.add(new THREE.TorusGeometry(R * Math.cos(e), .05, 8, 64), m.white, 0, 1.05 + R * Math.sin(e), 0); t.rotation.x = Math.PI / 2; }
  const dome = k.add(new THREE.SphereGeometry(R - .05, 48, 24, 0, 6.3, 0, 1.57), m.glass, 0, 1.05, 0); dome.castShadow = dome.receiveShadow = false;
  // telescope
  k.cyl(1.2, 1.3, .2, m.dark, 0, .1, -1.6); k.cyl(.3, .42, 1.3, m.white, 0, .8, -1.6); const t = new THREE.Group(); t.position.set(0, 1.75, -1.6); t.rotation.x = .42; k.g.add(t); for (const [a, b, l, z, mm] of [[.36, .36, 1.7, -1, m.white], [.4, .4, .16, -1.85, m.acc], [.26, .3, 1.0, .3, m.white], [.12, .16, .5, .95, m.dark], [.38, .38, .1, -.2, m.acc]]) { const c = k.cyl(a, b, l, mm, 0, 0, z, t); c.rotation.x = -Math.PI / 2; } const len = k.add(new THREE.CircleGeometry(.33, 32), new THREE.MeshStandardMaterial({ color: 0x203040, roughness: .02, metalness: 1 }), 0, 0, -1.95, t); len.rotation.y = Math.PI; k.block(0, -1.7, 1.7, 1.9, 2);
  for (const s of [-1, 1]) { const b = k.box(2.2, .42, .7, m.seat, s * 3.6, .3, 2, undefined, .1); b.rotation.y = s * .7; k.block(s * 3.6, 2, 1.9, 1.5, .6); }
  k.box(3, 3, .3, m.white, 0, 1.5, R + .1); const lift = k.elevator(R - .2, ctx); return k.done({ bounds: { r: R - .55, x: R, z0: -R, z1: R }, height: 6.6, spawn: { x: 0, z: 2.4, yaw: 0 }, hum: .06, lights: [[0, 2.2, 4.6, 0xffdcb4, 7, 7], [0, .6, -1.6, 0xff6a3a, 4, 5], [-4, 1.2, 0, 0xff8a5a, 2.5, 5], [4, 1.2, 0, 0xff8a5a, 2.5, 5], [0, 5, 0, 0x9fb4d0, 5, 9]], points: [{ pos: V(0, 1, -.4), r: 1.7, label: 'Look through the telescope', action: () => ctx.telescope() }, lift], update() { } });
}
