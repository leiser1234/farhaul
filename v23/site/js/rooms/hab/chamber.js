// One room on the Hab Deck. It is a Kit (rooms/kit.js) that builds in its own axes: the door is in the +Z wall, the far wall is at -Z,
// and x = 0 is the middle. The deck turns it and puts it beside the hallway, so a room never needs to know which side it is on.
// Still things go in `g` (the normal place) and are joined into a few draws by weld(). Things that move go in `dyn`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from '../kit.js';
import { V, canvasTex, rng } from '../../core/util.js';
// Inside of a room. A door in habdeck.js can give its room another size: x0 and x1 are the side walls, z0 the far wall. The door is always at x 0 in the wall at z1.
export const SIZE = { w: 8, d: 9.2, h: 3.5 }, FIT = { x0: -4, x1: 4, z0: -4.6, z1: 4.6 }, GATE = { w: 1.7, h: 2.35 };   // inside of a room, and its doorway
// Outline of an opening with round corners: centre x, y, width, height, corner radius. g makes it bigger all round.
export const opening = (x, y, a, b, c, g = 0) => { const p = new THREE.Path(), r = c + g, l = x - a / 2 - g, t = y + b / 2 + g, R = x + a / 2 + g, B = y - b / 2 - g; p.moveTo(l + r, B); p.lineTo(R - r, B); p.absarc(R - r, B + r, r, -Math.PI / 2, 0); p.lineTo(R, t - r); p.absarc(R - r, t - r, r, 0, Math.PI / 2); p.lineTo(l + r, t); p.absarc(l + r, t - r, r, Math.PI / 2, Math.PI); p.lineTo(l, B + r); p.absarc(l + r, B + r, r, Math.PI, Math.PI * 1.5); return p; };
export class Chamber extends Kit {
  constructor(deck, { x = 0, z = 0, side = 0, fit = FIT } = {}) {
    super(); this.deck = deck; this.fit = fit; this.side = side; this.root = new THREE.Group(); this.root.position.set(x, 0, z); this.root.rotation.y = side < 0 ? Math.PI / 2 : side > 0 ? -Math.PI / 2 : 0; this.root.updateMatrixWorld(true);
    this.dyn = new THREE.Group(); this.root.add(this.g, this.dyn); this.solid = []; this.points = []; this.lights = [];
  }
  // Room position to ship position, and back.
  out(v) { return v.applyMatrix4(this.root.matrixWorld); } inn(v) { return this.root.worldToLocal(v); }
  // Solid box on the floor, in room axes. Returns it, so that a room can change its height later. `h` below 0 only stops a robot that stands lower than that.
  block(x, z, w, d, h = 9) { const c = this.out(V(x, 0, z)), t = !!this.side, q = { x: c.x, z: c.z, w: (t ? d : w) / 2, d: (t ? w : d) / 2, h }; this.deck.blocks.push(q); this.solid.push({ x, z, w: w / 2, d: d / 2, h, q }); return q; }
  display(w, h, x, y, z, o = {}) { return super.display(w, h, x, y, z, { ...o, parent: o.parent || this.dyn }); }
  // Something to use. pos, eye and look are in room axes.
  point(o) { const p = { r: 1.4, ...o }; for (const n of ['pos', 'eye', 'look']) if (p[n]) p[n] = this.out(p[n].clone()); this.points.push(p); return p; }
  light(x, y, z, color, power, reach) { this.lights.push({ p: this.out(V(x, y, z)), color: new THREE.Color(color), power: power * .5, reach }); }
  // The same as Kit.box, but it throws no shadow. For ceilings and anything that would put the room in the dark.
  soft(...a) { const o = this.box(...a); o.castShadow = false; return o; }
  // Four walls, floor and ceiling. holes: openings in the left (-X) wall, each [z, y, width, height, corner], for things built into it. far: a function that draws the far wall instead (a window), pit: leave the floor to the room.
  walls({ far = null, pit = false, wall = this.m.wall, floor = this.m.floor, tile = 2.4, holes = [] } = {}) {
    const m = this.m, { h } = SIZE, { x0, x1, z0, z1 } = this.fit, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, G = GATE.w / 2; if (!pit) this.slab(w, d, floor, cx, 0, cz, 0, -Math.PI / 2, 2); this.slab(w, d, m.dark, cx, h, cz, 0, Math.PI / 2, 2);
    if (holes.length) { const o = new THREE.Shape([[-z1, 0], [-z0, 0], [-z0, h], [-z1, h]].map(q => new THREE.Vector2(...q))); for (const q of holes) o.holes.push(opening(-q[0], ...q.slice(1))); const g = new THREE.ShapeGeometry(o, 24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile); const e = this.add(g, wall, x0, 0, 0); e.rotation.y = Math.PI / 2; e.castShadow = false; }
    for (const q of [-1, 1]) { const X = q < 0 ? x0 : x1, s = Math.abs(X) - G, sx = X - q * s / 2; if (q > 0 || !holes.length) this.slab(d, h, wall, X, h / 2, cz, -q * Math.PI / 2, 0, tile); this.slab(s, h, wall, sx, h / 2, z1, Math.PI, 0, tile); this.soft(.1, .16, d, m.dark, X - q * .04, .08, cz); this.soft(s, .16, .1, m.dark, sx, .08, z1 - .04); this.soft(.12, .12, d, m.dark, X - q * .05, h - .06, cz); }
    this.slab(GATE.w, h - GATE.h, wall, 0, (h + GATE.h) / 2, z1, Math.PI, 0, tile); if (far) far(); else { this.slab(w, h, wall, cx, h / 2, z0, 0, 0, tile); this.soft(w, .16, .1, m.dark, cx, .08, z0 + .04); }
    for (const q of [-1, 1]) this.box(.14, GATE.h + .1, .1, m.white, q * (G + .07), GATE.h / 2, z1 - .03); this.soft(GATE.w + .28, .16, .1, m.white, 0, GATE.h + .08, z1 - .03);
  }
  // Far wall with an opening cut in it, a thick frame and glass. round: [x, y, radius], or box: [x, y, width, height, corner].
  windowWall({ round, box, wall = this.m.wall, trim = this.m.acc, bars = 0 }) {
    const { w, d, h } = SIZE, m = this.m, z = -d / 2, hole = g => { if (!round) return opening(...box, g); const p = new THREE.Path(); p.absarc(round[0], round[1], round[2] + g, 0, Math.PI * 2, true); return p; };
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(q => new THREE.Vector2(...q))); s.holes.push(hole(0)); const g = new THREE.ShapeGeometry(s, 40), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4); this.add(g, wall, 0, 0, z).castShadow = false; this.soft(w, .16, .1, m.dark, 0, .08, z + .04);
    const ring = (o, i, t, mat, at) => { const q = new THREE.Shape(hole(o).getPoints(40)); q.holes.push(hole(i)); const e = this.add(new THREE.ExtrudeGeometry(q, { depth: t, bevelEnabled: false, curveSegments: 40 }), mat, 0, 0, at); e.castShadow = false; return e; }; ring(.17, -.02, .34, m.white, z - .24); ring(.21, .12, .06, trim, z + .1); ring(-.02, -.06, .1, m.dark, z - .2);
    const [cx, cy, a, b] = round ? [round[0], round[1], round[2] * 2, round[2] * 2] : box, gl = new THREE.Mesh(round ? new THREE.CircleGeometry(round[2], 48) : new THREE.PlaneGeometry(a, b), m.glass); gl.position.set(cx, cy, z - .12); this.dyn.add(gl); for (let i = 1; i <= bars; i++) this.soft(.09, b, .16, m.white, cx - a / 2 + a * i / (bars + 1), cy, z - .1);
  }
  // Joins everything still that shares a material. Screens are kept apart, since menus open on them.
  weld() {
    this.root.updateMatrixWorld(true); for (const d of this.displays) if (d.mesh.parent !== this.dyn) this.dyn.attach(d.mesh); const inv = this.root.matrixWorld.clone().invert(), by = new Map(), M = new THREE.Matrix4();
    this.g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.normal) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(o.material.vertexColors ? ['color'] : [])].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); g.morphAttributes = {}; g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); const id = o.material.uuid + o.castShadow, e = by.get(id) || { m: o.material, c: o.castShadow, r: o.receiveShadow, l: [] }; e.l.push(g); by.set(id, e); });
    this.root.remove(this.g); for (const e of by.values()) { const o = new THREE.Mesh(mergeGeometries(e.l), e.m); e.l.forEach(q => q.dispose()); o.castShadow = e.c; o.receiveShadow = e.r; this.root.add(o); } return this;
  }
}
// Materials and pictures only this deck uses.
// The same colour asked for twice is one material, so weld() can join more.
const made = {}, same = (k, f) => made[k] ||= f();
let X; const S = o => new THREE.MeshStandardMaterial(o), glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export const extra = () => {
  if (X) return X; const R = rng(77);
  const wood = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#a8733f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const y = R() * h; g.strokeStyle = `rgba(${R() < .5 ? '70,38,14' : '214,160,104'},${.05 + R() * .16})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (R() - .5) * 9, w * .6, y + (R() - .5) * 9, w, y); g.stroke(); } }, { repeat: [1, 1] });
  const cloth = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(0,0,0,${(x + y) / 4 % 2 ? .1 : .02 + R() * .05})`; g.fillRect(x, y, 4, 4); } }, { repeat: [1, 1] });
  const peg = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5d6a70'; g.fillRect(0, 0, w, h); g.fillStyle = '#20282c'; for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } }, { repeat: [1, 1] });
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9b3a4'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 214 + R() * 22; g.fillStyle = `rgb(${v},${v - 6},${v - 20})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } }, { repeat: [1, 1] });
  const soil = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = v < .5 ? `rgba(18,11,6,${.3 + R() * .5})` : `rgba(${110 + R() * 50},${78 + R() * 34},${48 + R() * 20},${.2 + R() * .4})`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 3.4, 0, 7); g.fill(); } }, { repeat: [1, 1] });
  return X = { wood: S({ map: wood, roughness: .62 }), cloth: c => same('c' + c, () => S({ map: cloth, color: c, roughness: .95, envMapIntensity: .2 })), peg: S({ map: peg, roughness: .8, metalness: .2 }), tiles: S({ map: tiles, roughness: .3, metalness: .05 }), soil: S({ map: soil, roughness: 1, envMapIntensity: 0 }), paint: (c, r = .5, me = .05) => same([c, r, me].join(), () => S({ color: c, roughness: r, metalness: me })), brass: S({ color: 0xc79a4a, roughness: .28, metalness: .9 }), copper: S({ color: 0xc8703c, roughness: .3, metalness: .9 }), black: S({ color: 0x141416, roughness: .6, metalness: .2 }), chrome: S({ color: 0xd6dade, roughness: .12, metalness: 1 }), green: glow(.35, 1.9, .7), blue: glow(.4, 1.1, 2.4), amber: glow(2.2, 1.2, .3), grow: glow(2.1, 1.5, 2.2), glow };
};
