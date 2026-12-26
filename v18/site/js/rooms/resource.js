// Resource room: ten bays behind glass, about 5 ft by 5 ft, with a lift hatch in the floor of each.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { txt, col, gfx } from '../core/displays.js';
import { V, ease, lerp, glowTex } from '../core/util.js';
import { makeCapsule, makeMineral } from '../models/capsule.js';
import { resources } from '../data/resources.js';
import { audio } from '../core/audio.js';
import { engine } from '../core/engine.js';
import { save } from '../core/state.js';

// Status screen under each bay. The status word flashes: slowly when empty, quickly for a moment when it changes.
function label(c, w, h, t, b) {
  if (!b) return; const r = resources[b.id], full = !!r, hue = full ? '#' + b.min.children[0].material.emissive.getHexString() : col.amb, on = Math.sin(t * (b.alert > 0 ? 16 : full ? 4.4 : 2.6)) > -.15; txt(c, String(b.i + 1), 20, 96, 104, col.ink, 'left', 700); const x = b.i > 8 ? 132 : 92; txt(c, full ? r.name : 'No mineral', x, 58, 54, full ? col.ink : 'rgba(255,225,205,.6)', 'left', 700); txt(c, full ? `${r.kind}, ${r.mass} kg` : 'Ready for a capsule', x, 94, 32, col.amb, 'left', 500);
  c.fillStyle = on ? (full ? hue : 'rgba(255,180,94,.9)') : 'rgba(255,150,110,.13)'; c.fillRect(w - 176, 18, 158, 78); txt(c, full ? 'FULL' : 'EMPTY', w - 97, 74, 52, on ? '#1a0c05' : col.amb, 'center', 700); c.strokeStyle = on ? hue : 'rgba(255,150,110,.25)'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
  const y = 122, bars = full ? [['Glow', .5 + .45 * Math.sin(t * 2 + b.i)], ['Heat', r.heat + .05 * Math.sin(t * 1.3 + b.i)], ['Radiation', r.rad + .06 * Math.sin(t * 5 + b.i)]] : [['Seal', 1], ['Field', .12 + .06 * Math.sin(t + b.i)], ['Lift', .02]]; bars.forEach(([n, v], k) => { const X = 22 + k * (w - 44) / 3, W = (w - 44) / 3 - 14; txt(c, n, X, y + 24, 28, 'rgba(255,220,198,.85)', 'left', 500); c.fillStyle = 'rgba(255,150,110,.14)'; c.fillRect(X, y + 36, W, 22); c.fillStyle = full ? hue : col.hot; c.fillRect(X, y + 36, W * Math.min(1, Math.max(0, v)), 22); });
  c.strokeStyle = hue; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= w - 44; i += 6) c.lineTo(22 + i, h - 26 + Math.sin(i * .05 + t * 5) * (full ? 10 : 2) * Math.sin(i * .013 + t)); c.stroke();
}
export function build(ctx) {
  const k = new Kit(), m = k.m, W = 8.4, H = 4.2, D = 15, S = 1.52, F = .72, bays = [];
  k.slab(W, D, m.floor, 0, 0, 0, 0, -Math.PI / 2, 2); k.slab(W, D, m.dark, 0, H, 0, 0, Math.PI / 2, 2); k.slab(W, H, m.wall, 0, H / 2, -D / 2); k.doorWall(W, H, D / 2);
  const back = new THREE.MeshStandardMaterial({ color: 0x57544e, roughness: .6, metalness: .3 });
  for (let i = 0; i < 10; i++) {
    const s = i < 5 ? -1 : 1, z = 4.6 - (i % 5) * 2.3 - .6, g = new THREE.Group(); g.position.set(s * W / 2, 0, z); g.rotation.y = -s * Math.PI / 2; k.g.add(g); // local +Z faces the room
    const w2 = 2.3; k.box(w2, F, .2, m.white, 0, F / 2, 0, g); k.box(w2, H - F - 2.1, .2, m.white, 0, (H + F + 2.1) / 2, 0, g); for (const q of [-1, 1]) k.box((w2 - S) / 2, 2.12, .2, m.white, q * (S + (w2 - S) / 2) / 2, F + 1.05, 0, g, .02);
    k.box(S, .06, S, m.dark, 0, F - .03, -S / 2, g); k.box(S, .06, S, m.dark, 0, F + 2.1, -S / 2, g); k.box(.06, 2.1, S, back, -S / 2, F + 1.05, -S / 2, g); k.box(.06, 2.1, S, back, S / 2, F + 1.05, -S / 2, g); k.box(S, 2.1, .06, back, 0, F + 1.05, -S, g);
    const col = new THREE.MeshBasicMaterial({ color: 0x2a211b }), fr = k.add(new THREE.TorusGeometry(.4, .035, 10, 48), col, 0, F + .02, -S / 2, g); fr.rotation.x = Math.PI / 2; const top = k.add(new THREE.TorusGeometry(.4, .035, 10, 48), col, 0, F + 2.02, -S / 2, g); top.rotation.x = Math.PI / 2; fr.castShadow = top.castShadow = false;
    const hole = k.cyl(.37, .37, .02, new THREE.MeshBasicMaterial({ color: 0x050404 }), 0, F + .006, -S / 2, g); hole.castShadow = false; const ir = [-1, 1].map(q => { const h = k.add(new THREE.CylinderGeometry(.37, .37, .03, 24, 1, false, q > 0 ? 0 : Math.PI, Math.PI), m.steel, 0, F + .02, -S / 2, g); return h; });
    const gl = k.add(new THREE.PlaneGeometry(S, 2.1), m.glass, 0, F + 1.05, .04, g); gl.castShadow = gl.receiveShadow = false; const wash = k.add(new THREE.PlaneGeometry(S, 2.1), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false }), 0, F + 1.05, -S + .05, g); wash.castShadow = false; const spill = k.add(new THREE.PlaneGeometry(2.1, 2.6), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .2, map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false }), 0, .012, 1.4, g); spill.rotation.x = -Math.PI / 2; spill.castShadow = false;
    const lab = k.display(1.72, .56, 0, F - .4, .125, { px: 720, parent: g, fps: 8, draw: (c, w, h, t) => label(c, w, h, t, bays[i]) });
    const tube = k.cyl(.36, .36, F, m.dark, 0, F / 2, -S / 2, g); tube.visible = false;
    bays.push({ g, col, ir, wash, spill, lab, s, z, i, id: null, min: null, capsule: null, open: 0 });
  }
  for (const s of [-1, 1]) { k.slab(2.4, H, m.wall, s * W / 2, H / 2, 6.35, -s * Math.PI / 2); k.slab(1.2, H, m.wall, s * W / 2, H / 2, -6.93, -s * Math.PI / 2); }
  const setIris = (b, o) => { b.open = o; b.ir[0].position.x = -o * .38; b.ir[1].position.x = o * .38; b.ir.forEach(q => q.scale.x = Math.max(.02, 1 - o)); };
  const show = (i, id) => { const b = bays[i]; if (b.min) { b.g.remove(b.min); b.min = null; } b.id = id; if (id) { const q = b.min = makeMineral(id, i + 1); q.position.set(0, F + .62, -S / 2); q.scale.setScalar(.72); b.g.add(q); } b.alert = 5; b.lab.due = 0; };
  // Capsule rises with the mineral, drops away, and leaves it floating. reverse = unload.
  async function cycle(i, id, reverse, fast = 1) {
    const b = bays[i], cap = makeCapsule(), y0 = -.7, y1 = F + 1.0; cap.position.set(0, y0, -S / 2); b.g.add(cap); audio.sfx('door'); if (reverse) cap.userData.fill(null); else cap.userData.fill(id);
    await engine.tween(.7 / fast, t => setIris(b, ease(t))); audio.tone(80, 160, 2 / fast, .12, 'sawtooth'); await engine.tween(2.1 / fast, t => { cap.position.y = lerp(y0, y1, ease(t)); }); audio.sfx('clunk'); await engine.wait(.35 / fast);
    if (reverse) { show(i, null); cap.userData.fill(id); audio.sfx('fill'); await engine.tween(.6 / fast, () => { }); } else { cap.userData.fill(null); show(i, id); b.flash = 1; audio.sfx('done'); await engine.tween(.5 / fast, () => { }); }
    audio.tone(160, 80, 2 / fast, .12, 'sawtooth'); await engine.tween(1.9 / fast, t => { cap.position.y = lerp(y1, y0, ease(t)); }); b.g.remove(cap); audio.sfx('door'); await engine.tween(.6 / fast, t => setIris(b, 1 - ease(t)));
  }
  const view = i => { const b = bays[i], z = b.z; return [V(b.s * (W / 2 - 3.1), 1.85, z + .7), V(b.s * (W / 2 + .5), 1.28, z)]; };
  const con = k.console(0, -4.9, 0, (g, w, h, t, m2) => { m2 || txt(g, 'Bay control', 24, 56, 56, col.ink, 'left', 700); for (let i = 0; i < 10; i++) { const id = ctx.state.bays[i], x = 26 + (i % 5) * (w - 40) / 5, y = 84 + (i > 4 ? 150 : 0), W = (w - 40) / 5 - 14; g.strokeStyle = col.amb; g.lineWidth = 3; g.strokeRect(x, y, W, 134); if (id) { g.fillStyle = '#' + new THREE.Color(resources[id].color).getHexString(); g.globalAlpha = .55 + .35 * Math.sin(t * 3 + i); g.fillRect(x + 8, y + 8, W - 16, 118); g.globalAlpha = 1; } txt(g, String(i + 1), x + W / 2, y + 88, 64, id ? '#1a0c05' : col.amb, 'center', 700); } gfx.bars(g, 24, 392, w * .5, h - 410, t, 3, 'Field power'); gfx.wave(g, w * .5 + 36, 392, w * .5 - 58, h - 410, t, 5, 'Lift motors'); }, { w: 1.9, h: 1.1 });
  const lift = k.elevator(D / 2); k.strip(12, -1.2, H - .15, 0); k.strip(12, 1.2, H - .15, 0); k.box(.5, .02, 9, m.haz, 0, .012, .8); for (const s of [-1, 1]) k.box(.14, .14, D, m.acc, s * (W / 2 - .1), H - .35, 0); k.pipe([[-3.6, 3.8, -7.4], [-3.6, 3.8, 7.4]], .09, m.steel); k.pipe([[3.6, 3.8, -7.4], [3.6, 3.8, 7.4]], .09, m.steel);
  k.display(5.4, 1.5, 0, 2.75, -D / 2 + .08, { px: 1300, fps: 8, draw: (g, w, h, t) => { const n = ctx.state.bays.filter(Boolean).length; txt(g, 'Resource room', 30, 84, 84, col.ink, 'left', 700); txt(g, `${n} of 10 bays full`, 30, 136, 44, col.amb); txt(g, ctx.state.intake.length ? `${ctx.state.intake.length} waiting to be processed` : 'Nothing waiting', 30, 184, 36, ctx.state.intake.length && Math.sin(t * 5) > 0 ? col.hot : 'rgba(255,225,205,.75)'); for (let i = 0; i < 10; i++) { const id = ctx.state.bays[i]; g.fillStyle = id ? '#' + new THREE.Color(resources[id].color).getHexString() : 'rgba(255,150,110,.13)'; g.fillRect(30 + i * 46, h - 116, 36, 86); } gfx.flow(g, 540, 24, 360, h - 48, t, 1, 'Capsule lift'); gfx.dials(g, 916, 24, w - 940, h - 48, t, 2, 'Containment'); } });
  // Shelf for part-filled capsules, behind the console. They wait here until another planet gives you the rest.
  k.box(5.4, .1, .62, m.dark, 0, .5, -6.98, null || undefined, .03); for (const x of [-2.4, 0, 2.4]) k.box(.12, .5, .5, m.white, x, .25, -6.98); k.block(0, -7, 5.4, .7, 1.2); const kept = new THREE.Group(); kept.position.set(0, 1.16, -6.98); k.g.add(kept); const KX = i => -2.1 + i * .84;
  const shelfText = k.display(5.3, .3, 0, .28, -6.64, { px: 1400, fps: 6, frame: false, draw: (g, w, h) => { const e = Object.entries(ctx.state.store); if (!e.length) txt(g, 'Part capsules: none stored', w / 2, h * .66, 38, col.amb, 'center'); e.slice(0, 6).forEach(([id, n], i) => { const x = w / 2 + KX(i) / 5.3 * w; txt(g, resources[id].name, x, h * .44, 30, col.ink, 'center', 700); txt(g, `${n} of 4`, x, h * .84, 28, col.amb, 'center'); }); } });
  let keptKey = null; const shelf = () => { const e = Object.entries(ctx.state.store), key = JSON.stringify(e); if (key === keptKey) return; keptKey = key; kept.clear(); e.slice(0, 6).forEach(([id, n], i) => { const c = makeCapsule(id); c.userData.min.scale.multiplyScalar(.45 + .55 * n / 4); c.position.x = KX(i); kept.add(c); }); shelfText.due = 0; };
  return k.done({
    bounds: { x: W / 2 - .35, z0: -D / 2 + .4, z1: D / 2 - .4 }, height: H, spawn: { x: 0, z: 4.6, yaw: 0 }, bays, cycle, view, show, hum: .09,
    points: [{ pos: V(0, 1, -4.6), r: 1.9, label: 'Use bay control', action: () => ctx.openBays(), display: con.display, eye: con.eye, look: con.look }], lift,
    lights: [[0, 3.8, -4, 0xffe6c6, 14, 9], [0, 3.8, 3.5, 0xffe6c6, 14, 9], [-2.5, 1.2, 0, 0xffffff, 0, 6], [2.5, 1.2, 0, 0xffffff, 0, 6], [0, 2.6, -6.4, 0xff8a5a, 4, 5]],
    enter() { ctx.state.bays.forEach((id, i) => { show(i, id); bays[i].alert = 0; }); shelf(); },
    update(dt, t) { shelf(); for (const c of kept.children) c.userData.update(t); for (const b of bays) { b.flash = Math.max(0, (b.flash || 0) - dt * .7); b.alert = Math.max(0, (b.alert || 0) - dt); if (b.min) { b.min.position.y = F + .62 + Math.sin(t * 1.3 + b.z) * .05; b.min.rotation.y += dt * .35; b.min.userData.update(t); const c = b.min.children[0].material.emissive; b.col.color.copy(c).multiplyScalar(1.2 + b.flash * 3); b.wash.material.color.copy(c).multiplyScalar(1 + b.flash * 4); b.spill.material.color.copy(c); } else { b.col.color.setHex(0x2a211b); b.wash.material.color.setHex(0); b.spill.material.color.setHex(0); } } },
  });
}
