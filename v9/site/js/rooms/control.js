// Control room: helm console, chairs, planet hologram, and the big window.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { board, gfx, txt, col } from '../core/displays.js';
import { V } from '../core/util.js';
import { planets } from '../data/planets.js';
import { makeGlobe } from '../models/globe.js';
import { makeStation, PORT } from '../models/station.js';
import { makeHolo } from '../models/holo.js';
import { audio } from '../core/audio.js';

export function build(ctx) {
  const k = new Kit(), m = k.m, W = 13, H = 4.3, D = 11, zf = -D / 2;
  k.shell(W, H, D, { open: 'n' }); k.ribs(W, H, D, 4);
  // window wall
  k.box(W, .9, .5, m.white, 0, .45, zf); k.box(W, .55, .5, m.white, 0, H - .27, zf); for (const x of [-6.2, 6.2]) k.box(.8, H, .5, m.white, x, H / 2, zf); for (const x of [-2.9, 2.9]) { k.box(.2, 3, .3, m.white, x, 2.3, zf); k.box(.06, 2.9, .34, m.acc, x, 2.3, zf + .02); } k.box(12, .08, .55, m.acc, 0, .92, zf + .02); k.strip(11, 0, .97, zf + .32, Math.PI / 2, m.red);
  const gl = k.add(new THREE.PlaneGeometry(12, 3.1), m.glass, 0, 2.4, zf + .05); gl.castShadow = gl.receiveShadow = false;
  // helm: five desks. The middle one is the big screen the helm menus appear on.
  const desk = new THREE.Group(); desk.position.set(0, 0, -3.1); k.g.add(desk); let main;
  for (let i = -2; i <= 2; i++) {
    const a = i * .36, x = Math.sin(a) * 4.4, z = -Math.cos(a) * 4.4 + 3.75, s = new THREE.Group(), mid = i === 0, w = mid ? 1.7 : 1.36; s.position.set(x, 0, z); s.rotation.y = -a; desk.add(s); k.box(w + .06, .78, .5, m.white, 0, .39, -.06, s, .06); k.box(w * .8, .5, .04, m.dark, 0, .42, .2, s); const t = new THREE.Group(); t.position.set(0, .99, .02); t.rotation.x = -.98; s.add(t); k.box(w + .1, 1.02, .1, m.dark, 0, .02, -.075, t, .04);
    const d = k.display(w, mid ? .96 : .82, 0, mid ? .03 : .1, 0, { px: mid ? 1100 : 700, parent: t, frame: false, draw: mid ? (g, w2, h, q, m2) => { gfx.globe(g, 10, 60, w2 * .4, h - 70, q, 2, 'Planet'); gfx.ship(g, w2 * .42, 60, w2 * .57, h * .44, q); gfx.wave(g, w2 * .42, 76 + h * .44, w2 * .57, h * .56 - 86, q, 4, 'Drive'); m2 || txt(g, 'Helm', 16, 44, 44, col.ink, 'left', 700); } : board(['Drive', 'Hull', '', 'Comms', 'Sensors'][i + 2], i + 11) }); if (mid) main = d;
    if (!mid) for (let b = 0; b < 16; b++) k.box(.052, .035, .02, [m.white, m.acc, m.mid, m.white][(b * 7 + i) % 4], -.52 + b * .069, -.4, .0, t, .008);
  }
  k.block(0, -3.0, 6.4, 1.5, 1.1);
  const chair = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; k.g.add(c); k.cyl(.3, .36, .08, m.dark, 0, .04, 0, c); k.cyl(.07, .07, .4, m.steel, 0, .25, 0, c); k.box(.62, .14, .6, m.seat, 0, .5, 0, c, .06); const b = k.box(.6, .86, .14, m.seat, 0, .96, .3, c, .06); b.rotation.x = .14; k.box(.64, .5, .05, m.white, 0, 1.0, .39, c, .03).rotation.x = .14; for (const s of [-1, 1]) k.box(.09, .07, .44, m.white, s * .36, .72, 0, c, .03); k.block(x, z, .7, .7, 1.4); }; chair(-2.7, -1.35, .4); chair(2.7, -1.35, -.4);
  // hologram table
  k.cyl(.95, 1.05, .16, m.dark, 0, .08, 1.2); k.cyl(.75, .85, .62, m.white, 0, .42, 1.2); k.cyl(.98, .9, .12, m.dark, 0, .78, 1.2); const rg = k.add(new THREE.TorusGeometry(.86, .025, 8, 64), m.red, 0, .85, 1.2); rg.rotation.x = Math.PI / 2; rg.castShadow = false; k.block(0, 1.2, 1.9, 1.9, 1);
  const holo = new THREE.Group(); holo.position.set(0, 1.62, 1.2); k.g.add(holo); const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(.54, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .55, .22), wireframe: true, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })); holo.add(wire); const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, .75, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: .05, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = -.42; holo.add(beam); let mini, shown, dock, grow = 1;
  // The projector shows wherever you are: the planet below, or the space station with the mothership at its port.
  const station = () => { if (dock) return dock; const s = makeStation(), ship = new THREE.Mesh(new THREE.CapsuleGeometry(13, 74, 6, 14).rotateX(Math.PI / 2)); ship.position.copy(PORT).add(V(0, 0, 56)); s.add(ship); dock = makeHolo(s, { size: 1.42 }); dock.userData.model = s; dock.userData.ship = ship; ship.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.5, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); return dock; };
  const setHolo = () => {
    const at = ctx.state.location; if (at === shown && mini) return; const first = shown === undefined; shown = at; if (mini) holo.remove(mini); const p = planets[at], st = at === 'station'; mini = st ? station() : p?.colors ? makeGlobe(p, .5, { seg: 64 }) : null; if (!mini) return; holo.add(mini); wire.visible = !st; holo.position.y = st ? 1.78 : 1.62; if (st) mini.userData.fit(); grow = first ? 1 : 0; if (!first) audio.sfx('scan');
  };
  // side stations: a wide wall screen, two smaller ones, and a working desk
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - .55), ry = -s * Math.PI / 2; k.box(.8, .9, 4.6, m.white, x, .45, .2); k.box(.9, .08, 4.7, m.dark, x - s * .02, .93, .2); k.display(3.0, 1.34, x + s * .28, 2.08, -.42, { ry, px: 900, draw: board(s < 0 ? 'Reactor and power' : 'Navigation', s + 5) }); k.display(1.1, .62, x + s * .28, 2.44, 1.75, { ry, px: 440, draw: board('', s + 8, [['radar'], ['flow'], ['matrix'], ['dials']].map(q => [q[0], q[0], q[0], q[0]].slice(0, 1))) }); k.display(1.1, .62, x + s * .28, 1.73, 1.75, { ry, px: 440, draw: (g, w, h, t) => gfx[s < 0 ? 'log' : 'stars'](g, 6, 6, w - 12, h - 12, t, 3) });
    for (let i = 0; i < 3; i++) k.display(.9, .4, x - s * .08, 1.0, -1.3 + i * 1.25, { ry, rx: -1.2, px: 420, draw: (g, w, h, t) => gfx[['dials', 'bars', 'wave'][(i + (s > 0 ? 1 : 0)) % 3]](g, 6, 6, w - 12, h - 12, t, i + s + 3) }); k.block(x, .2, 1, 4.8, 2); k.strip(8, s * 3.6, H - .2, .4);
    const hang = k.display(1.5, .72, s * 4.75, 3.45, zf + .75, { ry: -s * .42, rx: .2, px: 560, draw: board(s < 0 ? 'Orbit' : 'Traffic', s + 15, s < 0 ? [['globe', 'wave', 'log'], ['stars', 'bars', 'dials']] : [['radar', 'log', 'matrix'], ['radar', 'wave', 'ship']]) }); k.cyl(.03, .03, .6, m.steel, s * 4.75, 4.05, zf + .72); hang.fps = 8;
  }
  const lift = k.elevator(D / 2);
  const helm = { pos: V(0, 1, -1.9), r: 1.6, label: 'Use the helm', action: () => ctx.openHelm(), display: main, eye: V(0, 1.98, -2.86), look: V(0, 1.12, -3.76) };
  return k.done({ bounds: { x: W / 2 - .3, z0: zf + .9, z1: D / 2 - .4 }, height: H, spawn: { x: -2.2, z: 2.2, yaw: 0 }, points: [helm], lift, helm, lights: [[0, 3.7, -2.5, 0xffe2bd, 16, 10], [0, 3.7, 2.8, 0xffe2bd, 14, 10], [0, 1.1, 1.2, 0xff6a3a, 3.4, 4], [-5, 2, .2, 0xff8a5a, 4, 4], [5, 2, .2, 0xff8a5a, 4, 4]], hum: .1, enter: setHolo, refresh: setHolo, update(dt, t) { holo.rotation.y += dt * (shown === 'station' ? .16 : .3); wire.rotation.y -= dt * .5; if (!mini) return; grow = Math.min(1, grow + dt / 2.6); const u = mini.userData; u.u.uT.value = t; if (u.model) { u.u.uK.value = grow; u.model.userData.spin(dt * 3, t); u.ship.material.opacity = grow < 1 ? 0 : .35 + .35 * Math.sin(t * 3); } else mini.scale.setScalar(Math.max(.001, 1 - (1 - grow) ** 3)); } });
}
