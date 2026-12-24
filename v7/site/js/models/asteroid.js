// The asteroid: one formula gives its shape, and everything else (drawing, walking, flying into it) asks that formula.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, clamp, smooth, lerp, noise2 } from '../core/util.js';
export const TOP = 140, CORE = V(0, -TOP, 0);               // landing pad is at y = 0, the middle of the rock 140 m below it
const AX = [214, 158, 178], h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
export function noise3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), L = (p, q) => lerp(h3(i, j + p, k + q), h3(i + 1, j + p, k + q), a); return lerp(lerp(L(0, 0), L(1, 0), b), lerp(L(0, 1), L(1, 1), b), c); }
const dir = (x, y, z) => V(x, y, z).normalize();
export const SHAFT = dir(.9, -.05, .5), SHAFT_DEEP = 66, SHAFT_W = .1;   // the pit you can fly into
const craters = (() => { const R = rng(12), l = []; for (let i = 0; i < 58; i++) { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), d = V(q * Math.cos(a), u, q * Math.sin(a)), w = .05 + R() ** 2.2 * .3; if (d.y > .8 || d.dot(SHAFT) > .93) continue; l.push([d.x, d.y, d.z, w, Math.cos(w * 1.5), w * (24 + R() * 16)]); } return l; })();
// Distance from the middle to the surface in a direction (unit vector).
export function rockRadius(x, y, z) {
  let r = 1 / Math.sqrt((x / AX[0]) ** 2 + (y / AX[1]) ** 2 + (z / AX[2]) ** 2); r *= 1 + .17 * noise3(x * 1.4 + 7, y * 1.4 + 3, z * 1.4) + .085 * noise3(x * 3.1 + 1, y * 3.1, z * 3.1 + 9) + .03 * noise3(x * 7 + 4, y * 7, z * 7) + .008 * noise3(x * 17, y * 17 + 5, z * 17);
  for (const c of craters) { const k = x * c[0] + y * c[1] + z * c[2]; if (k < c[4]) continue; const t = Math.acos(Math.min(1, k)) / c[3]; r += t < 1 ? -c[5] * (1 - t * t) + c[5] * .16 * t ** 4 : c[5] * .16 * Math.exp(-(t - 1) * 5) * smooth(1.5, 1.2, t); }
  { const k = x * SHAFT.x + y * SHAFT.y + z * SHAFT.z; if (k > .97) { const a = Math.acos(Math.min(1, k)); r += 5 * Math.exp(-(((a - .135) / .03) ** 2)) - SHAFT_DEEP * smooth(SHAFT_W + .022, SHAFT_W - .022, a + .012 * noise3(x * 30, y * 30, z * 30)); } }
  if (y > .55) { const rho = TOP * Math.hypot(x, z) / y, k = smooth(118, 56, rho); if (k > 0) { const px = x / y * TOP, pz = z / y * TOP, b = (noise2(px / 26, pz / 26) * 1.5 + noise2(px / 9 + 5, pz / 9) * .45) * smooth(13, 34, rho); r = lerp(r, (TOP + b) / y, k); } }
  return r;
}
const g0 = V(), t0 = V(); const field = p => { const x = p.x, y = p.y + TOP, z = p.z, l = Math.hypot(x, y, z) || 1; return l - rockRadius(x / l, y / l, z / l); };
// How far a point is from the surface (negative inside) and which way is out.
export function rockAt(p, n = V()) { const f = field(p), e = .7; t0.copy(p); t0.x += e; g0.x = field(t0) - f; t0.x -= e; t0.y += e; g0.y = field(t0) - f; t0.y -= e; t0.z += e; g0.z = field(t0) - f; g0.divideScalar(e); const l = Math.max(.6, g0.length()); n.copy(g0).normalize(); return { d: f / l, n }; }
export const onRock = (d, lift = 0) => { const r = rockRadius(d.x, d.y, d.z) + lift; return V(d.x * r, d.y * r - TOP, d.z * r); };
// Mesh of the rock, centred on its middle. n = squares along each edge of a cube wrapped onto it.
export function rockGeometry(n) {
  const P = [], I = [], F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  F.forEach(([c, a, b], f) => { const o = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = Math.tan((i / n * 2 - 1) * .785398), v = Math.tan((j / n * 2 - 1) * .785398); let x = c[0] + a[0] * u + b[0] * v, y = c[1] + a[1] * u + b[1] * v, z = c[2] + a[2] * u + b[2] * v; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const r = rockRadius(x, y, z); P.push(x * r, y * r, z * r); if (i < n && j < n) { const q = o + j * (n + 1) + i; I.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } } });
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = mergeVertices(g, .01); g.computeVertexNormals(); return g;
}
// Stands in for a planet globe in the ship's window and on the projector table. Same controls as makeGlobe.
export function makeRockGlobe(planet, radius) {
  const g = new THREE.Group(), u = { uScan: { value: -1 }, uTarget: { value: 0 }, uT: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: 0x8b8178, roughness: 1, envMapIntensity: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=normalize(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;uniform float uScan,uTarget,uT;').replace('#include <color_fragment>', '#include <color_fragment>\n{float q=.5+.5*sin(vD.x*23.+sin(vD.y*31.)*2.)*sin(vD.z*27.);diffuseColor.rgb*=.7+.5*q;}').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
   {vec3 d=normalize(vD);float a=acos(clamp(d.y,-1.,1.));{float sh=acos(clamp(dot(d,vec3(${SHAFT.x.toFixed(3)},${SHAFT.y.toFixed(3)},${SHAFT.z.toFixed(3)})),-1.,1.));totalEmissiveRadiance+=(.5+.5*cos(uT*.8+vec3(0.,2.1,4.2)))*smoothstep(.12,.02,sh)*1.3;}
    if(uScan>=0.){float s=d.x*.9+d.z*.45,q=mix(-1.15,1.15,uScan);totalEmissiveRadiance+=vec3(1.,.36,.14)*(smoothstep(.03,0.,abs(s-q))*2.4+smoothstep(.5,0.,q-s)*step(s,q)*.12);}
    if(uTarget>0.){float w=fwidth(a)*1.6;totalEmissiveRadiance+=vec3(1.,.36,.14)*uTarget*(smoothstep(w,0.,abs(a-.26))*2.4+smoothstep(w,0.,abs(a-.36))*1.2+step(a,.26)*(.12+.3*(.5+.5*sin(uT*7.))));}}`); };
  const o = new THREE.Mesh(rockGeometry(56), m); o.scale.setScalar(radius / 205); g.add(o); g.userData = { u, tumble: .035 }; return g;
}
// The same questions the normal ground answers (height, normal, what is solid), for a landing pad on top of the rock.
export class RockTerrain {
  constructor(p) {
    this.p = p; this.group = new THREE.Group(); this.levels = []; this.solid = []; this.u = { uHoles: { value: [] } }; const half = this.half = 250, c = this.cell = 2, N = this.N = half * 2 / c + 1, h = this.h = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * c - half, z = j * c - half, q = Math.hypot(x, z); let y = TOP, ok = true; for (let k = 0; k < 6; k++) { const l = Math.hypot(q, y), r = rockRadius(x / l, y / l, z / l); if (r <= q + .5) { ok = false; break; } y = Math.sqrt(r * r - q * q); } h[j * N + i] = ok ? y - TOP : -150; }
  }
  drop() { return 0; }
  height(x, z) { const { half, cell, N, h } = this; if (Math.max(Math.abs(x), Math.abs(z)) >= half - cell) return -150; let u = (x + half) / cell, v = (z + half) / cell; const i = Math.floor(u), j = Math.floor(v); u -= i; v -= j; const o = j * N + i; return lerp(lerp(h[o], h[o + 1], u), lerp(h[o + N], h[o + N + 1], u), v); }
  normal(x, z, o = V()) { const e = 1.4; return o.set(this.height(x - e, z) - this.height(x + e, z), e * 2, this.height(x, z - e) - this.height(x, z + e)).normalize(); }
  clear() { }
  resolve(p) { for (const s of this.solid) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R = s.r + .3; if (d < R && d > .001 && p.y < s.y + s.r * .8) { p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; } } }
}
