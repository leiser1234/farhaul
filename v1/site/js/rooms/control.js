// Control room: helm console, chairs, planet hologram, and the big window.
import * as THREE from 'three';
import { Kit, ui2d } from './kit.js';
import { V } from '../core/util.js';
import { planets } from '../data/planets.js';
import { makeGlobe } from '../models/globe.js';

export function build(ctx) {
  const k = new Kit(), m = k.m, W = 13, H = 4.3, D = 11, zf = -D / 2;
  k.shell(W, H, D, { open: 'n' }); k.ribs(W, H, D, 4);
  // window wall
  k.box(W, .9, .5, m.white, 0, .45, zf); k.box(W, .55, .5, m.white, 0, H - .27, zf); for (const x of [-6.2, 6.2]) k.box(.8, H, .5, m.white, x, H / 2, zf); for (const x of [-2.9, 2.9]) { k.box(.2, 3, .3, m.white, x, 2.3, zf); k.box(.06, 2.9, .34, m.acc, x, 2.3, zf + .02); } k.box(12, .08, .55, m.acc, 0, .92, zf + .02); k.strip(11, 0, .97, zf + .32, Math.PI / 2, m.red);
  const gl = k.add(new THREE.PlaneGeometry(12, 3.1), m.glass, 0, 2.4, zf + .05); gl.castShadow = gl.receiveShadow = false;
  // helm
  const desk = new THREE.Group(); desk.position.set(0, 0, -3.1); k.g.add(desk);
  for (let i = -2; i <= 2; i++) { const a = i * .3, x = Math.sin(a) * 4.4, z = -Math.cos(a) * 4.4 + 3.75, s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = -a; desk.add(s); k.box(1.32, .78, .5, m.white, 0, .39, 0, s, .06); k.box(1.1, .5, .04, m.dark, 0, .42, .26, s); const t = k.box(1.36, .09, .86, m.dark, 0, .9, .02, s); t.rotation.x = .38; const sc = k.screen(1.14, .6, 0, .965, .04, (g, w, h) => { ui2d.bg(g, w, h); if (i === 0) { ui2d.text(g, 'HELM', 24, 60, 54); g.strokeStyle = '#ff6a3a'; g.lineWidth = 4; for (const r of [40, 75, 108]) { g.beginPath(); g.arc(w * .7, h / 2, r, 0, 7); g.stroke(); } g.fillStyle = '#ffd2a8'; g.beginPath(); g.arc(w * .7, h / 2, 14, 0, 7); g.fill(); ui2d.bars(g, 24, 100, 190, 120, 9, 4); } else { ui2d.text(g, ['Drive', 'Hull', '', 'Comms', 'Sensors'][i + 2], 24, 54, 46); ui2d.bars(g, 24, 80, w - 48, h - 110, 16, i + 9, i % 2 ? '#ffb98a' : '#ff6a3a'); } }, { rx: -Math.PI / 2 + .38 }); k.g.remove(sc); s.add(sc); for (let b = 0; b < 6; b++) k.box(.07, .04, .05, b % 3 ? m.white : m.acc, -.45 + b * .18, .79, .4, s, .01); }
  k.block(0, -3.2, 5.6, 1.3, 1.1);
  const chair = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; k.g.add(c); k.cyl(.3, .36, .08, m.dark, 0, .04, 0, c); k.cyl(.07, .07, .4, m.steel, 0, .25, 0, c); k.box(.62, .14, .6, m.seat, 0, .5, 0, c, .06); const b = k.box(.6, .86, .14, m.seat, 0, .96, .3, c, .06); b.rotation.x = .14; k.box(.64, .5, .05, m.white, 0, 1.0, .39, c, .03).rotation.x = .14; for (const s of [-1, 1]) k.box(.09, .07, .44, m.white, s * .36, .72, 0, c, .03); k.block(x, z, .7, .7, 1.4); }; chair(-3.6, -2.2, .5); chair(3.6, -2.2, -.5);
  // hologram table
  k.cyl(.95, 1.05, .16, m.dark, 0, .08, 1.2); k.cyl(.75, .85, .62, m.white, 0, .42, 1.2); k.cyl(.98, .9, .12, m.dark, 0, .78, 1.2); const rg = k.add(new THREE.TorusGeometry(.86, .025, 8, 64), m.red, 0, .85, 1.2); rg.rotation.x = Math.PI / 2; rg.castShadow = false; k.block(0, 1.2, 1.9, 1.9, 1);
  const holo = new THREE.Group(); holo.position.set(0, 1.62, 1.2); k.g.add(holo); const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(.54, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .55, .22), wireframe: true, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })); holo.add(wire); const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, .75, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: .05, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = -.42; holo.add(beam); let mini;
  const setHolo = () => { if (mini) holo.remove(mini); const p = planets[ctx.state.location]; mini = p?.colors ? makeGlobe(p, .5, { seg: 64 }) : null; if (mini) holo.add(mini); wire.visible = true; };
  // side stations
  for (const s of [-1, 1]) { const x = s * (W / 2 - .55); k.box(.8, .9, 3.4, m.white, x, .45, .2); k.box(.9, .08, 3.5, m.dark, x - s * .02, .93, .2); for (let i = 0; i < 3; i++) k.screen(1, .62, x + s * .2, 1.62, -.9 + i * 1.1, (g, w, h) => { ui2d.bg(g, w, h); ui2d.text(g, [['Reactor', 'Coolant', 'Power'], ['Cargo', 'Orbit', 'Beacon']][s > 0 ? 1 : 0][i], 24, 54, 46); ui2d.bars(g, 24, 90, w - 48, h - 120, 12, i * 3 + s + 20); }, { ry: -s * Math.PI / 2 }); k.box(.12, 2.3, 3.6, m.dark, x + s * .3, 1.7, .2); k.block(x, .2, 1, 3.6, 2); k.strip(8, s * 3.6, H - .2, .4); }
  const lift = k.elevator(D / 2 - .1, ctx);
  const helm = { pos: V(0, 1, -2.4), r: 2.0, label: 'Use the helm', action: () => ctx.openHelm(), eye: V(0, 1.85, -1.75), look: V(0, 1.45, -5) };
  return k.done({ bounds: { x: W / 2 - .3, z0: zf + .9, z1: D / 2 - .4 }, height: H, spawn: { x: -2.2, z: 2.6, yaw: 0 }, points: [helm, lift], helm, lights: [[0, 3.7, -2.5, 0xffe2bd, 16, 10], [0, 3.7, 2.8, 0xffe2bd, 14, 10], [0, 1.1, 1.2, 0xff6a3a, 3.4, 4], [-5, 2, .2, 0xff8a5a, 4, 4], [5, 2, .2, 0xff8a5a, 4, 4]], hum: .1, enter: setHolo, refresh: setHolo, update(dt, t) { holo.rotation.y += dt * .3; wire.rotation.y -= dt * .5; if (mini) mini.userData.u.uT.value = t; } });
}
