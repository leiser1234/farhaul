// Building kit for ship rooms: materials, walls, elevator, consoles.
// A room is { group, bounds, height, spawn, blocks, points, lights, update(dt,t) }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng, V, damp, glowTex } from '../core/util.js';

let M;
export function mats() {
  if (M) return M; const R = rng(2);
  const wall = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#dedace'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,84,72,${R() * .035})`; g.fillRect(R() * w, R() * h, 2 + R() * 40, 1); } g.strokeStyle = 'rgba(60,56,48,.75)'; g.lineWidth = 3; const P = [[0, 0, 512, 150], [0, 150, 256, 250], [256, 150, 256, 250], [0, 400, 512, 112]]; P.forEach(p => { g.strokeRect(...p); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.strokeRect(p[0] + 3, p[1] + 3, p[2] - 6, p[3] - 6); g.strokeStyle = 'rgba(60,56,48,.75)'; g.lineWidth = 3; g.fillStyle = 'rgba(50,46,40,.7)'; for (const [x, y] of [[14, 14], [p[2] - 14, 14], [14, p[3] - 14], [p[2] - 14, p[3] - 14]]) { g.beginPath(); g.arc(p[0] + x, p[1] + y, 3, 0, 7); g.fill(); } }); g.fillStyle = 'rgba(40,38,34,.75)'; for (let i = 0; i < 9; i++) g.fillRect(300, 330 + i * 6, 150, 3); }, { repeat: [1, 1] });
  const floor = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; g.fillRect(R() * w, R() * h, 1 + R() * 26, 1 + R() * 2); } g.strokeStyle = 'rgba(12,12,14,.9)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(20,20,22,.6)'; for (let y = 34; y < h; y += 34) for (let x = 34; x < w; x += 34) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } }, { repeat: [1, 1] });
  const haz = canvasTex(256, 64, (g) => { g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e0471b'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 64); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } }, { repeat: [1, 1] });
  const S = o => new THREE.MeshStandardMaterial(o);
  return M = { wallT: wall, floorT: floor, wall: S({ map: wall, roughness: .7, metalness: .05 }), floor: S({ map: floor, roughness: .42, metalness: .45 }), white: S({ color: 0xe6e1d3, roughness: .5, metalness: .05 }), dark: S({ color: 0x2b2b2f, roughness: .55, metalness: .5 }), mid: S({ color: 0x6d6b66, roughness: .5, metalness: .5 }), acc: S({ color: 0xe64a1c, roughness: .5, metalness: .05 }), steel: S({ color: 0x9a9b9e, roughness: .3, metalness: .9 }), haz: S({ map: haz, roughness: .7 }), glass: S({ color: 0x9fb4ba, roughness: .04, metalness: 0, envMapIntensity: .35, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide }), seat: S({ color: 0x3a3532, roughness: .85 }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.5) }), cool: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 1.9) }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .55, .2) }) };
}

export class Kit {
  constructor() { this.g = new THREE.Group(); this.m = mats(); this.blocks = []; }
  add(geo, m, x = 0, y = 0, z = 0, p = this.g) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  box(w, h, d, m, x, y, z, p, r = .04) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, p); }
  cyl(a, b, h, m, x, y, z, p, s = 32) { return this.add(new THREE.CylinderGeometry(a, b, h, s), m, x, y, z, p); }
  // flat panel with texture repeating every `tile` metres; faces +Z before rotation
  slab(w, h, m, x, y, z, ry = 0, rx = 0, tile = 2.4) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile); const o = this.add(g, m, x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = false; return o; }
  block(x, z, w, d, h = 9) { this.blocks.push({ x, z, w: w / 2, d: d / 2, h }); }
  // Rectangular shell. open: walls to leave out ('n' is -Z, the front).
  shell(w, h, d, { open = '', tile = 2.4, ceil = true } = {}) {
    const m = this.m; this.slab(w, d, m.floor, 0, 0, 0, 0, -Math.PI / 2, 2); if (ceil) this.slab(w, d, m.dark, 0, h, 0, 0, Math.PI / 2, 2);
    if (!open.includes('n')) this.slab(w, h, m.wall, 0, h / 2, -d / 2, 0, 0, tile); if (!open.includes('s')) this.slab(w, h, m.wall, 0, h / 2, d / 2, Math.PI, 0, tile); if (!open.includes('w')) this.slab(d, h, m.wall, -w / 2, h / 2, 0, Math.PI / 2, 0, tile); if (!open.includes('e')) this.slab(d, h, m.wall, w / 2, h / 2, 0, -Math.PI / 2, 0, tile);
    for (const s of [-1, 1]) { this.box(.12, .22, d, m.dark, s * (w / 2 - .05), .11, 0); this.box(.16, .16, d, m.acc, s * (w / 2 - .06), h * .74, 0); }
    this.box(w, .22, .12, m.dark, 0, .11, d / 2 - .05);
  }
  ribs(w, h, d, n) { for (let i = 0; i < n; i++) { const z = -d / 2 + (i + .5) * d / n; for (const s of [-1, 1]) { this.box(.26, h, .34, this.m.white, s * (w / 2 - .1), h / 2, z); const k = this.box(.2, .9, .3, this.m.white, s * (w / 2 - .42), h - .3, z); k.rotation.z = s * .9; } this.box(w, .2, .3, this.m.white, 0, h - .08, z); } }
  strip(len, x, y, z, ry = 0, m = this.m.warm) { const o = this.box(.09, .05, len, m, x, y, z); o.rotation.y = ry; o.castShadow = false; this.box(.2, .06, len + .1, this.m.dark, x, y + .05, z).rotation.y = ry; return o; }
  pipe(pts, r, m) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .08), 50, r, 10), m); }
  screen(w, h, x, y, z, draw, { ry = 0, rx = 0, px = 512, glow = 1.15 } = {}) { const t = canvasTex(px, Math.round(px * h / w), draw), o = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(glow, glow, glow) }), x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = o.receiveShadow = false; o.userData.draw = f => { f(t.image.getContext('2d'), t.image.width, t.image.height); t.needsUpdate = true; }; return o; }
  // Elevator in the back wall. Returns a point the player can use.
  elevator(z, ctx, x = 0) {
    const m = this.m, g = new THREE.Group(); g.position.set(x, 0, z); this.g.add(g); this.box(2.7, 2.95, .3, m.white, 0, 1.47, .02, g); this.box(2.1, 2.5, .34, m.dark, 0, 1.25, 0, g); this.box(1.96, 2.42, .1, m.mid, 0, 1.21, -.12, g).visible = false;
    const inn = this.box(1.9, 2.36, .02, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.15, .9) }), 0, 1.2, -.17, g, .005); inn.castShadow = false; const L = this.box(.96, 2.38, .07, m.steel, -.48, 1.2, -.21, g, .01), Rr = this.box(.96, 2.38, .07, m.steel, .48, 1.2, -.21, g, .01); for (const q of [L, Rr]) this.box(.7, .1, .02, m.acc, 0, .1, -.04, q, .005);
    const sign = this.box(1.2, .1, .04, m.red, 0, 2.74, -.15, g, .01); sign.castShadow = false; let open = 0;
    return { pos: V(x, 1.2, z - .3), r: 2.3, label: 'Use elevator', action: () => ctx.elevator(), update: (dt, near) => { const o = near ? 1 : 0; open = damp(open, o, 7, dt); L.position.x = -.48 - open * .47; Rr.position.x = .48 + open * .47; L.scale.x = Rr.scale.x = 1 - open * .93; } };
  }
  // Standing console with a sloped screen, facing `ry` (0 = you stand on its +Z side).
  console(x, z, ry, draw, { w = 1.5, block = true } = {}) {
    const m = this.m, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.g.add(g); this.box(w * .8, .8, .42, m.white, 0, .4, -.05, g, .06); this.box(w * .7, .5, .04, m.dark, 0, .42, .17, g); const t = this.box(w, .1, .74, m.dark, 0, .94, 0, g, .03); t.rotation.x = .42; this.box(w * .8, .05, .02, m.red, 0, .72, .17, g).castShadow = false;
    const s = this.screen(w * .88, .56, 0, 1.0, .02, draw, { rx: -Math.PI / 2 + .42 }); this.g.remove(s); g.add(s); if (block) { const c = Math.abs(Math.cos(ry)) > .7; this.block(x, z, c ? w : .7, c ? .7 : w, 1.1); }
    const q = V(0, 1.75, .85).applyAxisAngle(V(0, 1, 0), ry).add(g.position), l = V(0, .95, -.05).applyAxisAngle(V(0, 1, 0), ry).add(g.position); return { screen: s, eye: q, look: l, stand: V(x, 1, z) };
  }
  done(o) { return { group: this.g, blocks: this.blocks, ...o }; }
}
export const ui2d = { // screen drawing helpers
  bg(g, w, h, c = '#17110d') { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,150,110,.10)'; g.lineWidth = 1; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 32) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } },
  text(g, s, x, y, px = 40, c = '#ffe9d6', a = 'left') { g.fillStyle = c; g.textAlign = a; g.font = `600 ${px}px "Barlow Condensed",sans-serif`; g.fillText(s, x, y); },
  bars(g, x, y, w, h, n, seed, c = '#ff6a3a') { const R = rng(seed); for (let i = 0; i < n; i++) { const v = .2 + R() * .8; g.fillStyle = c; g.fillRect(x + i * w / n, y + h * (1 - v), w / n * .6, h * v); } },
};
