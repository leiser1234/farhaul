// Building kit for ship rooms: materials, walls, elevator, consoles.
// A room is { group, bounds, height, spawn, blocks, points, lights, update(dt,t) }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, V, damp, glowTex, clamp } from '../core/util.js';
import { Display, crisp, txt, col, gfx } from '../core/displays.js';
export const DOOR = { w: 1.9, h: 2.42 };

let M;
export function mats() {
  if (M) return M; const R = rng(2);
  const wall = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#dedace'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,84,72,${R() * .035})`; g.fillRect(R() * w, R() * h, 2 + R() * 40, 1); } g.strokeStyle = 'rgba(60,56,48,.75)'; g.lineWidth = 3; const P = [[0, 0, 512, 150], [0, 150, 256, 250], [256, 150, 256, 250], [0, 400, 512, 112]]; P.forEach(p => { g.strokeRect(...p); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.strokeRect(p[0] + 3, p[1] + 3, p[2] - 6, p[3] - 6); g.strokeStyle = 'rgba(60,56,48,.75)'; g.lineWidth = 3; g.fillStyle = 'rgba(50,46,40,.7)'; for (const [x, y] of [[14, 14], [p[2] - 14, 14], [14, p[3] - 14], [p[2] - 14, p[3] - 14]]) { g.beginPath(); g.arc(p[0] + x, p[1] + y, 3, 0, 7); g.fill(); } }); g.fillStyle = 'rgba(40,38,34,.75)'; for (let i = 0; i < 9; i++) g.fillRect(300, 330 + i * 6, 150, 3); }, { repeat: [1, 1] });
  const floor = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; g.fillRect(R() * w, R() * h, 1 + R() * 26, 1 + R() * 2); } g.strokeStyle = 'rgba(12,12,14,.9)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(20,20,22,.6)'; for (let y = 34; y < h; y += 34) for (let x = 34; x < w; x += 34) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } }, { repeat: [1, 1] });
  const haz = canvasTex(256, 64, (g) => { g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e0471b'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 64); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } }, { repeat: [1, 1] });
  const S = o => new THREE.MeshStandardMaterial(o);
  return M = { wallT: wall, floorT: floor, wall: S({ map: wall, roughness: .7, metalness: .05 }), floor: S({ map: floor, roughness: .42, metalness: .45 }), white: S({ color: 0xe6e1d3, roughness: .5, metalness: .05 }), dark: S({ color: 0x2b2b2f, roughness: .55, metalness: .5 }), mid: S({ color: 0x6d6b66, roughness: .5, metalness: .5 }), acc: S({ color: 0xe64a1c, roughness: .5, metalness: .05 }), steel: S({ color: 0x9a9b9e, roughness: .3, metalness: .9 }), haz: S({ map: haz, roughness: .7 }), glass: S({ color: 0x05080a, roughness: .08, metalness: 0, envMapIntensity: .5, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide }), seat: S({ color: 0x3a3532, roughness: .85 }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.5) }), cool: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 1.9) }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .55, .2) }) };
}

export class Kit {
  constructor() { this.g = new THREE.Group(); this.m = mats(); this.blocks = []; this.displays = []; }
  add(geo, m, x = 0, y = 0, z = 0, p = this.g) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  box(w, h, d, m, x, y, z, p, r = .04) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, p); }
  cyl(a, b, h, m, x, y, z, p, s = 32) { return this.add(new THREE.CylinderGeometry(a, b, h, s), m, x, y, z, p); }
  // flat panel with texture repeating every `tile` metres; faces +Z before rotation
  slab(w, h, m, x, y, z, ry = 0, rx = 0, tile = 2.4) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile); const o = this.add(g, m, x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = false; return o; }
  block(x, z, w, d, h = 9) { this.blocks.push({ x, z, w: w / 2, d: d / 2, h }); }
  // Rectangular shell. open: walls to leave out ('n' is -Z, the front).
  shell(w, h, d, { open = '', tile = 2.4, ceil = true } = {}) {
    const m = this.m; this.slab(w, d, m.floor, 0, 0, 0, 0, -Math.PI / 2, 2); if (ceil) this.slab(w, d, m.dark, 0, h, 0, 0, Math.PI / 2, 2);
    if (!open.includes('n')) this.slab(w, h, m.wall, 0, h / 2, -d / 2, 0, 0, tile); if (!open.includes('s')) this.doorWall(w, h, d / 2, tile); if (!open.includes('w')) this.slab(d, h, m.wall, -w / 2, h / 2, 0, Math.PI / 2, 0, tile); if (!open.includes('e')) this.slab(d, h, m.wall, w / 2, h / 2, 0, -Math.PI / 2, 0, tile);
    for (const s of [-1, 1]) { this.box(.12, .22, d, m.dark, s * (w / 2 - .05), .11, 0); this.box(.16, .16, d, m.acc, s * (w / 2 - .06), h * .74, 0); }
    for (const s of [-1, 1]) this.box((w - 2.7) / 2, .22, .12, m.dark, s * (w / 2 + 1.35) / 2, .11, d / 2 - .05);
  }
  // back wall with an opening for the elevator
  doorWall(w, h, z, tile = 2.4) { const m = this.m, side = (w - DOOR.w) / 2; for (const s of [-1, 1]) this.slab(side, h, m.wall, s * (w + DOOR.w) / 4, h / 2, z, Math.PI, 0, tile); this.slab(DOOR.w, h - DOOR.h, m.wall, 0, (h + DOOR.h) / 2, z, Math.PI, 0, tile); }
  ribs(w, h, d, n) { for (let i = 0; i < n; i++) { const z = -d / 2 + (i + .5) * d / n; for (const s of [-1, 1]) { this.box(.26, h, .34, this.m.white, s * (w / 2 - .1), h / 2, z); const k = this.box(.2, .9, .3, this.m.white, s * (w / 2 - .42), h - .3, z); k.rotation.z = s * .9; } this.box(w, .2, .3, this.m.white, 0, h - .08, z); } }
  strip(len, x, y, z, ry = 0, m = this.m.warm) { const o = this.box(.09, .05, len, m, x, y, z); o.rotation.y = ry; o.castShadow = false; this.box(.2, .06, len + .1, this.m.dark, x, y + .05, z).rotation.y = ry; return o; }
  pipe(pts, r, m) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .08), 50, r, 10), m); }
  screen(w, h, x, y, z, draw, { ry = 0, rx = 0, px = 512, glow = 1.15 } = {}) { const H = Math.round(px * h / w), at = f => (g, cw, ch) => { g.setTransform(cw / px, 0, 0, ch / H, 0, 0); f(g, px, H); }, t = canvasTex(px * 2, H * 2, at(draw)), o = this.add(new THREE.PlaneGeometry(w, h), crisp(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(glow, glow, glow) })), x, y, z); t.anisotropy = 16; o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = o.receiveShadow = false; o.userData.draw = f => { at(f)(t.image.getContext('2d'), t.image.width, t.image.height); t.needsUpdate = true; }; return o; }
  // Moving instrument screen. `draw` is (g, w, h, t).
  display(w, h, x, y, z, { ry = 0, rx = 0, px = 640, draw = null, frame = true, parent = this.g, glow = 1.05, fps = 10 } = {}) { const d = new Display(w, h, { px, draw, glow, fps }); d.mesh.position.set(x, y, z); d.mesh.rotation.set(rx, ry, 0, 'YXZ'); parent.add(d.mesh); if (frame) { const b = this.box(w + .1, h + .1, .06, this.m.dark, 0, 0, -.036, d.mesh, .02); b.castShadow = false; } this.displays.push(d); return d; }
  // Elevator doors in the back wall. The cabin behind them is shared, see Cabin below.
  elevator(z) {
    const m = this.m, g = new THREE.Group(); g.position.set(0, 0, z); this.g.add(g); for (const q of [-1, 1]) this.box(.42, 2.95, .3, m.white, q * (DOOR.w / 2 + .2), 1.47, 0, g); this.box(DOOR.w + .82, .54, .3, m.white, 0, DOOR.h + .26, 0, g); this.box(DOOR.w, .03, .5, m.haz, 0, .012, .1, g);
    const leaf = [-1, 1].map(q => { const l = new THREE.Group(); g.add(l); this.box(DOOR.w / 2, DOOR.h, .07, m.steel, q * DOOR.w / 4, DOOR.h / 2, .21, l, .01); this.box(DOOR.w / 2 - .16, .1, .02, m.acc, q * DOOR.w / 4, 1.32, .165, l, .005); this.box(DOOR.w / 2 - .16, .9, .02, m.mid, q * DOOR.w / 4, .6, .165, l, .005); this.box(DOOR.w / 2 - .16, .62, .02, m.mid, q * DOOR.w / 4, 1.86, .165, l, .005); return { l, q }; });
    const sign = this.box(1.2, .1, .04, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .55, .2) }), 0, 2.7, -.17, g, .01); sign.castShadow = false;
    return { z, root: g, open: 0, set(o) { this.open = o; leaf.forEach(e => { e.l.position.x = e.q * o * (DOOR.w / 2 - .03); e.l.visible = o < .985; }); sign.material.color.setRGB(...(o > .5 ? [.6, 2, 1.3] : [2.4, .55, .2])); } };
  }
  // Standing console with a large sloped screen. You stand on its +Z side (before turning by ry).
  console(x, z, ry, draw, { w = 1.6, h = .94, block = true, px = 1024 } = {}) {
    const m = this.m, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.g.add(g); const tilt = -.95; this.box(w * .72, .82, .44, m.white, 0, .41, -.14, g, .07); this.box(w * .6, .56, .04, m.dark, 0, .42, .09, g); this.box(w * .66, .05, .03, m.red, 0, .77, .09, g).castShadow = false; const top = new THREE.Group(); top.position.set(0, 1.08, 0); top.rotation.x = tilt; g.add(top); this.box(w + .16, h + .16, .12, m.dark, 0, 0, -.08, top, .05); for (let i = 0; i < 9; i++) this.box(.07, .035, .03, i % 4 ? m.white : m.acc, -w * .4 + i * w * .1, -h / 2 - .045, .0, top, .008);
    const d = this.display(w, h, 0, 0, 0, { px, draw, parent: top, frame: false }); if (block) { const c = Math.abs(Math.cos(ry)) > .7; this.block(x, z, c ? w + .1 : 1, c ? 1 : w + .1, 1.4); }
    const R = v => v.applyAxisAngle(V(0, 1, 0), ry).add(g.position); return { display: d, eye: R(V(0, 1.98, .72)), look: R(V(0, 1.0, -.06)), stand: V(x, 1, z) };
  }
  done(o) { return { group: this.g, blocks: this.blocks, displays: this.displays, ...o }; }
}
export const ui2d = { // screen drawing helpers
  bg(g, w, h, c = '#17110d') { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,150,110,.10)'; g.lineWidth = 1; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 32) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } },
  text(g, s, x, y, px = 40, c = '#ffe9d6', a = 'left') { g.fillStyle = c; g.textAlign = a; g.font = `600 ${px}px "Barlow Condensed",sans-serif`; g.fillText(s, x, y); },
  bars(g, x, y, w, h, n, seed, c = '#ff6a3a') { const R = rng(seed); for (let i = 0; i < n; i++) { const v = .2 + R() * .8; g.fillStyle = c; g.fillRect(x + i * w / n, y + h * (1 - v), w / n * .6, h * v); } },
};

// The inside of the elevator: one cabin that moves to whichever room you are in. Origin is the door sill, depth runs to +Z.
export class Cabin {
  constructor(scene) {
    const k = this.k = new Kit(), m = k.m, g = this.g = k.g, W = 2.1, H = 2.5, D = 2.1, z0 = .28; scene.add(g); this.depth = z0 + D;
    k.slab(W, D, m.floor, 0, .004, z0 + D / 2, 0, -Math.PI / 2, 1.4); k.slab(W, D, m.dark, 0, H, z0 + D / 2, 0, Math.PI / 2, 2); for (const s of [-1, 1]) { k.slab(D, H, m.wall, s * W / 2, H / 2, z0 + D / 2, -s * Math.PI / 2, 0, 1.6); k.box(.05, .05, D - .3, m.steel, s * (W / 2 - .07), 1, z0 + D / 2); k.box(.09, .5, D, m.acc, s * (W / 2 - .02), .25, z0 + D / 2, undefined, .02); } k.slab(W, H, m.wall, 0, H / 2, z0 + D, Math.PI, 0, 1.6);
    for (const [x, z, w, d] of [[0, z0 + .5, 1.3, .1], [0, z0 + D - .5, 1.3, .1]]) k.box(w, .03, d, m.warm, x, H - .02, z).castShadow = false; const ring = k.add(new THREE.TorusGeometry(.62, .03, 8, 48), m.red, 0, .02, z0 + D / 2); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    // light bands that run past the side windows while you ride
    const band = canvasTex(32, 512, (c, w, h) => { c.fillStyle = '#120d0a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const y = i * 128 + 40, q = c.createLinearGradient(0, y, 0, y + 50); q.addColorStop(0, 'rgba(255,190,130,0)'); q.addColorStop(.5, i ? '#ffb070' : '#ff6433'); q.addColorStop(1, 'rgba(255,190,130,0)'); c.fillStyle = q; c.fillRect(0, y, w, 50); } }, { repeat: [1, 1] }); this.bm = new THREE.MeshBasicMaterial({ map: band, color: new THREE.Color(1.5, 1.5, 1.5) }); this.band = band;
    for (const s of [-1, 1]) for (const z of [.55, 1.55]) { const p = k.add(new THREE.PlaneGeometry(.2, 1.7), this.bm, s * (W / 2 - .012), 1.4, z0 + z); p.rotation.y = -s * Math.PI / 2; p.castShadow = false; k.box(.03, 1.8, .03, m.dark, s * (W / 2 - .02), 1.4, z0 + z - .12); k.box(.03, 1.8, .03, m.dark, s * (W / 2 - .02), 1.4, z0 + z + .12); }
    this.info = { from: '', to: '', k: 0, moving: false }; this.panel = k.display(1.5, 1.02, 0, 1.52, z0 + D - .05, { ry: Math.PI, px: 1024, draw: (c, w, h, t) => { const I = this.info; txt(c, I.moving ? 'Going to' : 'Elevator', w / 2, h * .3, 60, col.amb, 'center'); txt(c, I.moving ? I.to : I.from, w / 2, h * .5, 92, col.ink, 'center', 700); c.fillStyle = 'rgba(255,150,110,.14)'; c.fillRect(w * .15, h * .6, w * .7, 22); c.fillStyle = col.hot; c.fillRect(w * .15, h * .6, w * .7 * (I.moving ? I.k : 1), 22); if (I.moving) for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,100,51,${.2 + .8 * Math.max(0, Math.sin(t * 8 - i))})`; const y = h * .92 - i * 26; c.beginPath(); c.moveTo(w / 2 - 40, y); c.lineTo(w / 2, y - 22); c.lineTo(w / 2 + 40, y); c.fill(); } } }); this.shaft = (c, w, h, t) => { txt(c, 'Mothership', 10, 56, 34, col.amb); gfx.ship(c, 4, 76, w - 10, h * .36, t, 1, 'Deck plan'); gfx.log(c, 4, 90 + h * .36, w - 10, h * .64 - 110, t, 5); };
    this.eye = z => V(0, 1.55, z + z0 + D - 1.18); this.look = z => V(0, 1.52, z + z0 + D);
  }
  place(z) { this.g.position.z = z; } run(dt, v) { this.band.offset.y += dt * v; }
}
