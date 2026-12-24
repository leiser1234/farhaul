// Resource room: ten bays behind glass, about 5 ft by 5 ft, with a lift hatch in the floor of each.
import * as THREE from 'three';
import { Kit, ui2d } from './kit.js';
import { V, ease, lerp, glowTex } from '../core/util.js';
import { makeCapsule, makeMineral } from '../models/capsule.js';
import { resources } from '../data/resources.js';
import { audio } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { save } from '../core/state.js';

export function build(ctx) {
  const k = new Kit(), m = k.m, W = 8.4, H = 4.2, D = 15, S = 1.52, F = .72, bays = [];
  k.slab(W, D, m.floor, 0, 0, 0, 0, -Math.PI / 2, 2); k.slab(W, D, m.dark, 0, H, 0, 0, Math.PI / 2, 2); k.slab(W, H, m.wall, 0, H / 2, -D / 2); k.slab(W, H, m.wall, 0, H / 2, D / 2, Math.PI);
  const back = new THREE.MeshStandardMaterial({ color: 0x57544e, roughness: .6, metalness: .3 });
  for (let i = 0; i < 10; i++) {
    const s = i < 5 ? -1 : 1, z = 4.6 - (i % 5) * 2.3 - .6, g = new THREE.Group(); g.position.set(s * W / 2, 0, z); g.rotation.y = -s * Math.PI / 2; k.g.add(g); // local +Z faces the room
    const w2 = 2.3; k.box(w2, F, .2, m.white, 0, F / 2, 0, g); k.box(w2, H - F - 2.1, .2, m.white, 0, (H + F + 2.1) / 2, 0, g); for (const q of [-1, 1]) k.box((w2 - S) / 2, 2.12, .2, m.white, q * (S + (w2 - S) / 2) / 2, F + 1.05, 0, g, .02);
    k.box(S, .06, S, m.dark, 0, F - .03, -S / 2, g); k.box(S, .06, S, m.dark, 0, F + 2.1, -S / 2, g); k.box(.06, 2.1, S, back, -S / 2, F + 1.05, -S / 2, g); k.box(.06, 2.1, S, back, S / 2, F + 1.05, -S / 2, g); k.box(S, 2.1, .06, back, 0, F + 1.05, -S, g);
    const col = new THREE.MeshBasicMaterial({ color: 0x2a211b }), fr = k.add(new THREE.TorusGeometry(.4, .035, 10, 48), col, 0, F + .02, -S / 2, g); fr.rotation.x = Math.PI / 2; const top = k.add(new THREE.TorusGeometry(.4, .035, 10, 48), col, 0, F + 2.02, -S / 2, g); top.rotation.x = Math.PI / 2; fr.castShadow = top.castShadow = false;
    const hole = k.cyl(.37, .37, .02, new THREE.MeshBasicMaterial({ color: 0x050404 }), 0, F + .006, -S / 2, g); hole.castShadow = false; const ir = [-1, 1].map(q => { const h = k.add(new THREE.CylinderGeometry(.37, .37, .03, 24, 1, false, q > 0 ? 0 : Math.PI, Math.PI), m.steel, 0, F + .02, -S / 2, g); return h; });
    const gl = k.add(new THREE.PlaneGeometry(S, 2.1), m.glass, 0, F + 1.05, .04, g); gl.castShadow = gl.receiveShadow = false; const wash = k.add(new THREE.PlaneGeometry(S, 2.1), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false }), 0, F + 1.05, -S + .05, g); wash.castShadow = false; const spill = k.add(new THREE.PlaneGeometry(2.1, 2.6), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .2, map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false }), 0, .012, 1.4, g); spill.rotation.x = -Math.PI / 2; spill.castShadow = false;
    k.box(.62, .2, .03, m.dark, 0, F - .26, .11, g, .01); const lab = k.screen(.56, .15, 0, F - .26, .13, (c, w, h) => { }, { px: 256 }); k.g.remove(lab); g.add(lab);
    const tube = k.cyl(.36, .36, F, m.dark, 0, F / 2, -S / 2, g); tube.visible = false;
    bays.push({ g, col, ir, wash, spill, lab, s, z, min: null, capsule: null, open: 0 });
  }
  for (const s of [-1, 1]) { k.slab(2.4, H, m.wall, s * W / 2, H / 2, 6.35, -s * Math.PI / 2); k.slab(1.2, H, m.wall, s * W / 2, H / 2, -6.93, -s * Math.PI / 2); }
  const setIris = (b, o) => { b.open = o; b.ir[0].position.x = -o * .38; b.ir[1].position.x = o * .38; b.ir.forEach(q => q.scale.x = Math.max(.02, 1 - o)); };
  const show = (i, id) => { const b = bays[i]; if (b.min) { b.g.remove(b.min); b.min = null; } b.id = id; if (id) { const q = b.min = makeMineral(id, i + 1); q.position.set(0, F + .62, -S / 2); q.scale.setScalar(.72); b.g.add(q); } b.lab.userData.draw((g, w, h) => { g.fillStyle = '#17110d'; g.fillRect(0, 0, w, h); ui2d.text(g, `${i + 1}  ${id ? resources[id].name : 'Empty'}`, w / 2, h * .7, 44, id ? '#fff1e2' : '#9b7a68', 'center'); }); };
  // Capsule rises with the mineral, drops away, and leaves it floating. reverse = unload.
  async function cycle(i, id, reverse, fast = 1) {
    const b = bays[i], cap = makeCapsule(), y0 = -.7, y1 = F + 1.0; cap.position.set(0, y0, -S / 2); b.g.add(cap); audio.sfx('door'); if (reverse) cap.userData.fill(null); else cap.userData.fill(id);
    await engine.tween(.7 / fast, t => setIris(b, ease(t))); audio.tone(80, 160, 2 / fast, .12, 'sawtooth'); await engine.tween(2.1 / fast, t => { cap.position.y = lerp(y0, y1, ease(t)); }); audio.sfx('clunk'); await engine.wait(.35 / fast);
    if (reverse) { show(i, null); cap.userData.fill(id); audio.sfx('fill'); await engine.tween(.6 / fast, () => { }); } else { cap.userData.fill(null); show(i, id); b.flash = 1; audio.sfx('done'); await engine.tween(.5 / fast, () => { }); }
    audio.tone(160, 80, 2 / fast, .12, 'sawtooth'); await engine.tween(1.9 / fast, t => { cap.position.y = lerp(y1, y0, ease(t)); }); b.g.remove(cap); audio.sfx('door'); await engine.tween(.6 / fast, t => setIris(b, 1 - ease(t)));
  }
  const view = i => { const b = bays[i], z = b.z; return [V(b.s * (W / 2 - 3.1), 1.85, z + .7), V(b.s * (W / 2 + .5), 1.45, z)]; };
  const con = k.console(0, -4.9, 0, (g, w, h) => { ui2d.bg(g, w, h); ui2d.text(g, 'BAY CONTROL', 24, 58, 50); for (let i = 0; i < 10; i++) { g.strokeStyle = '#ff6a3a'; g.lineWidth = 3; g.strokeRect(26 + (i % 5) * 92, 84 + (i > 4 ? 70 : 0), 76, 54); } }, { w: 1.9 });
  const lift = k.elevator(D / 2 - .1, ctx); k.strip(12, -1.2, H - .15, 0); k.strip(12, 1.2, H - .15, 0); k.box(.5, .02, 9, m.haz, 0, .012, .8); for (const s of [-1, 1]) k.box(.14, .14, D, m.acc, s * (W / 2 - .1), H - .35, 0); k.pipe([[-3.6, 3.8, -7.4], [-3.6, 3.8, 7.4]], .09, m.steel); k.pipe([[3.6, 3.8, -7.4], [3.6, 3.8, 7.4]], .09, m.steel);
  k.screen(3.4, 1.5, 0, 2.5, -D / 2 + .05, (g, w, h) => { ui2d.bg(g, w, h); ui2d.text(g, 'RESOURCE ROOM', w / 2, h * .42, 56, '#fff1e2', 'center'); ui2d.text(g, 'Ten bays. Do not tap the glass.', w / 2, h * .66, 30, '#ff9a70', 'center'); });
  return k.done({
    bounds: { x: W / 2 - .35, z0: -D / 2 + .4, z1: D / 2 - .4 }, height: H, spawn: { x: 0, z: 3.6, yaw: 0 }, bays, cycle, view, show, hum: .09,
    points: [{ pos: V(0, 1, -4.6), r: 1.9, label: 'Use bay control', action: () => ctx.openBays(), eye: con.eye, look: con.look }, lift],
    lights: [[0, 3.8, -4, 0xffe6c6, 14, 9], [0, 3.8, 3.5, 0xffe6c6, 14, 9], [-2.5, 1.2, 0, 0xffffff, 0, 6], [2.5, 1.2, 0, 0xffffff, 0, 6], [0, 2.6, -6.4, 0xff8a5a, 4, 5]],
    enter() { ctx.state.bays.forEach((id, i) => show(i, id)); },
    update(dt, t) { for (const b of bays) { b.flash = Math.max(0, (b.flash || 0) - dt * .7); if (b.min) { b.min.position.y = F + .62 + Math.sin(t * 1.3 + b.z) * .05; b.min.rotation.y += dt * .35; b.min.userData.update(t); const c = b.min.children[0].material.emissive; b.col.color.copy(c).multiplyScalar(1.2 + b.flash * 3); b.wash.material.color.copy(c).multiplyScalar(1 + b.flash * 4); b.spill.material.color.copy(c); } else { b.col.color.setHex(0x2a211b); b.wash.material.color.setHex(0); b.spill.material.color.setHex(0); } } },
  });
}
