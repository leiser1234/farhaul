// Flat places high up that a robot with a jetpack can stand on: rock stacks on Karrun, shelves on the giant trees of Arbora.
// A ledge is { x, z, r, top, foot }: a disc of radius r whose flat top is at height `top` and whose underside is at `foot` (for a stack that is the ground).
// Hook the methods up in a planet's build(): ground, resolve, cam, place (from minerals) and reachOnly (from update).
import { clamp } from '../core/util.js';
const STEP = .9;   // how far below the top you may be and still get up
export class Ledges {
  constructor(world, list) { this.w = world; this.list = list; }
  at(x, z, y) { let b = null; for (const l of this.list) if (Math.hypot(x - l.x, z - l.z) < l.r && y >= l.top - STEP && (!b || l.top > b.top)) b = l; return b; }
  ground(x, z, g) { if (this.w.mode !== 'foot') return g; const l = this.at(x, z, this.w.walker.pos.y); return l && l.top > g ? l.top : g; }
  // Keep out of the sides. Something hit from below pushes you out as well, so you always end up beside it.
  resolve(p) { for (const l of this.list) { if (p.y >= l.top - STEP || p.y + 1.7 < l.foot) continue; const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz), r = l.r + .35; if (d < r && d > .001) { p.x = l.x + dx / d * r; p.z = l.z + dz / d * r; } } }
  cam(p, from) { for (const l of this.list) { if (Math.hypot(p.x - l.x, p.z - l.z) > l.r + .25) continue; if (from.y >= l.top - .3) { if (p.y < l.top + .3) p.y = l.top + .3; } else if (p.y > l.foot - .2 && p.y < l.top + .3) { for (let k = .9; k > .1; k -= .1) { const x = from.x + (p.x - from.x) * k, y = from.y + (p.y - from.y) * k, z = from.z + (p.z - from.z) * k; if (Math.hypot(x - l.x, z - l.z) > l.r + .3 || y < l.foot - .25) { p.set(x, y, z); break; } } } } }
  // Put the minerals of one site on its ledges, spread out from the middle.
  place(nodes, on) { on.forEach((l, i) => { const mine = nodes.filter((_, j) => j % on.length === i); mine.forEach((n, j) => { const a = j * 2.4 + i, d = Math.sqrt((j + .6) / Math.max(4, mine.length + .6)) * (l.r - 1.3); n.x = l.x + Math.cos(a) * d; n.z = l.z + Math.sin(a) * d; n.high = l.top; n.g.position.set(n.x, l.top - .05, n.z); }); }); }
  // Minerals are found by their place on the map, so one above or below you must be switched off.
  reachOnly(nodes, y) { for (const n of nodes) if (n.high != null) n.locked = Math.abs(n.high - y) > 3; }
}
// Level the ground for a second landing place: blends the height function into its own value at the middle.
export const level = (h, spots) => { let c = null; return (x, z) => { c ||= spots.map(q => h(q[0], q[1])); let y = h(x, z); spots.forEach(([a, b, r0, r1], i) => { const k = clamp((r1 - Math.hypot(x - a, z - b)) / (r1 - r0)); if (k > 0) y += (c[i] - y) * k * k * (3 - 2 * k); }); return y; }; };
