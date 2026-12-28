// Selka: the plain needs nothing, but the dark crater does. Its lower part has never seen the sun. Down there Noctalune grows, which glows only while nobody looks at it.
import * as THREE from 'three';
import { V, rng, smooth, damp, clamp, canvasTex } from '../core/util.js';
import { audio } from '../core/audio.js';
import { PIT } from '../data/stacks.js';
export function build(world, T, P) {
  const g = new THREE.Group(), rim = T.height(...PIT.lz), y0 = rim - 7, R = rng(12), F = V(), D = V(), W = V(); let nodes = [], k = 0;
  // From above, the crater is a pool of black: many thin sheets of dark, one below the other. They go away once you are down among them.
  const tex = canvasTex(256, 256, c => { const q = c.createRadialGradient(128, 128, 20, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.72, 'rgba(255,255,255,.96)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, 256, 256); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }), sheets = Array.from({ length: 13 }, (_, i) => i).map(i => { const m = new THREE.Mesh(new THREE.CircleGeometry(PIT.r * (1.1 - i * .012), 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: 0x010103, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(PIT.x, y0 + 3 - i * 2.3, PIT.z); m.renderOrder = 2 + (13 - i) * .01; g.add(m); return m; });
  // How dark it is at a point: 0 on the plain, 1 at the bottom.
  const depth = p => Math.hypot(p.x - PIT.x, p.z - PIT.z) < PIT.r * 1.2 ? smooth(y0 + 1, y0 - 15, p.y) : 0;
  return {
    group: g, torch: 14, get dark() { return k; }, canLand: (x, z) => Math.hypot(x - PIT.x, z - PIT.z) > PIT.r + 12, noLand: 'Not in the dark crater. Land outside and go down on foot.', floor: (x, z) => T.height(x, z), roof: () => 0,
    minerals(l) { nodes = l.filter(n => n.res === 'noctalune'); for (const n of nodes) { const m = new THREE.MeshStandardMaterial({ color: 0x2a2470, emissive: 0x5a4cff, emissiveIntensity: 0, roughness: .16, metalness: .2, flatShading: true }); n.g.traverse(o => { if (o.isMesh) o.material = m; if (o.isSprite) { o.scale.setScalar(5); n.halo = o; } }); n.own = m; n.glow = 0; n.beat = R() * 6; } },
    air(w) { if (['bay', 'exiting', 'title', 'eva'].includes(w.mode)) { w.scene.environmentIntensity = .16; k = 0; return; } const at = w.mode === 'foot' ? w.walker.pos : w.body.pos; k = damp(k, depth(at), 5, 1 / 60); w.sun.intensity = P.sun.power * (1 - k); w.hemi.intensity = P.ambient * (1 - k * .93); w.scene.environmentIntensity = .16 * (1 - k * .93); audio.level('wind', w.mode === 'foot' ? k * .03 : 0, 90); },
    update(dt, t, w) {
      const c = w.camera, down = clamp((y0 + 2 - c.position.y) / 6), inside = Math.hypot(c.position.x - PIT.x, c.position.z - PIT.z) < PIT.r ? down : 0; for (const s of sheets) { s.visible = c.position.y < 9000 && inside < .98; s.material.opacity = .21 * (1 - inside); } if (w.mode !== 'foot') { for (const n of nodes) { n.glow = damp(n.glow, 1, 2, dt); n.own.emissiveIntensity = n.glow; n.halo.material.opacity = .4 * n.glow; } return; }
      F.set(0, 0, -1).applyQuaternion(c.quaternion); for (const n of nodes) { if (n.left <= 0) continue; const a = D.copy(n.g.position).setY(n.g.position.y + .4).sub(c.position).normalize().dot(F), seen = smooth(.8, .93, a); n.glow = damp(n.glow, 1 - seen, seen > .5 ? 9 : 1.6, dt); const q = n.glow * (.8 + .2 * Math.sin(t * 1.7 + n.beat)); n.own.emissiveIntensity = .05 + q * 2.6; n.halo.material.opacity = q * .75; }
    },
  };
}
