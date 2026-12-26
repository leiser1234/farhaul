// Ground for Wonswrold: the original ski course in detail along the middle, and coarse mountains out to twelve kilometres.
// Same calls as Terrain in world/terrain.js, so the rest of the game does not know the difference.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, noise2, fbm2 } from '../core/util.js';
import { detailMaps } from '../world/terrain.js';
import { surfaceGLSL, surfaceUniforms } from '../models/globe.js';
import { clock } from './common.js';
import { hill, field, onLake, s01, bell, inTown, townLanes, STRIP, RIM, RANGE, Y0, Z0, sphere, range } from '../data/ridge.js';
const { abs, max, min, sin, cos, hypot, sign } = Math, X = STRIP.x;
// Columns across the course: 2.65 m apart like the original, wider at the edges.
const across = step => { const a = []; for (let i = 0; i * step < 141; i++) a.push(i * step); for (let i = 1; i <= Math.ceil(10 * 2.65 / step); i++) a.push(141 + (X - 141) * i / Math.ceil(10 * 2.65 / step)); return [...a.slice(1).reverse().map(v => -v), ...a]; };
const HI = across(2.65), LO = across(9);

// Snow colours of the original tiles, with everything painted on the snow gone and the ice half drifted over.
function paint(x, z, o) {
  const mid = hill.center(z), pass = hill.pass(z), bed = hill.river(z), off = abs(x - mid), rough = s01((off - hill.half + 40) / 72), hue = .024 * sin(x * .28 + sin(z * .1)) + .035 * cos(x * .08 - z * .08), drift = noise2(x / 17, z / 31) * .5 + noise2(x / 5.3, z / 9) * .28;
  const shade = rough * (.21 + .13 * sin(x * .17 + z * .045)) + hue + .03 * drift; let R = .73 - shade, G = .87 - shade, B = 1 - shade * .55; const mix = (r, g, b, k) => { R = lerp(R, r, k); G = lerp(G, g, k); B = lerp(B, b, k); };
  if (pass) { const wall = abs(x - pass.x) - pass.width, tone = .04 * sin(z * .46 + x * .55) + .055 * cos(z * .08 - x * .2) + .035 * cos(z * .18 + x * .71), rock = s01(wall / 24) * (1 - s01((wall - 32) / 37)) * pass.approach * (1 - pass.open); R -= rock * (.61 + tone); G -= rock * (.49 + tone); B -= rock * .3; const wet = s01((pass.u + 268) / 125) * (1 - s01((pass.u - 443) / 43)) * (1 - s01(wall / 4)) * (1 - .55 * smooth(-.05, .45, drift) * (1 - pass.shade)), frost = .19 * bell(wall + 1, 1.6); mix(.064 + tone * .45 + frost, .49 + tone + frost, .79 + tone, wet); }
  const ridge = hill.rangeHeight(x, z); if (ridge > 1) { const cap = s01((ridge + 13 * cos(x * .087) - 45) / 42), stone = s01(ridge / 28) * (.75 + .19 * cos(x * .17 + z * .048)) * (1 - .72 * cap); R = lerp(.72, .14, stone); G = lerp(.875, .36, stone); B = lerp(1, .59, stone); }
  if (inTown(z)) { let gap = 200; for (const [cx, w] of townLanes(z)) gap = min(gap, abs(x - cx) - w); const packed = (1 - s01((gap + 1) / 4)) * (.35 - .3 * drift); R -= .1 * packed; G -= .05 * packed; }
  if (bed) { const gap = abs(x - bed.x) - bed.radius, tone = .032 * sin(x * .86 + z * .11) + .043 * cos(z * .29 + x * .59) + .07 * cos(x * .52 + sin(z * .13)), wet = bed.depth * (1 - s01((gap + 2) / 2.3)) * (1 - .8 * smooth(.12, .5, drift)), frost = bell(gap + 1.3, 1.7); mix(.075 + tone + .31 * frost, .47 + tone + .25 * frost, .72 + tone + .14 * frost, wet); }
  const lake = z - hill.lake.z; if (lake > 90 && lake < 210) { const radial = hypot(x / 75, (lake - 151) / 56), water = onLake(x, z) * (1 - .75 * smooth(.14, .52, drift)), fleck = .018 * sin(z * 1.6 + x * .32) + .023 * cos(z * .37 + x * .14) + .22 * radial ** 4; mix(.035 + fleck, .41 + fleck, .68 + fleck, water); }
  o[0] = max(0, R); o[1] = max(0, G); o[2] = max(0, B);
}
export class CourseTerrain {
  constructor(p) {
    this.p = p; this.R = p.radius; this.group = new THREE.Group(); this.solid = []; const { noiseT, normT } = detailMaps(); this.normT = normT; this.u = { uNz: { value: noiseT }, uClk: clock, uHoles: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, 0)) } }; this.cut = { value: 0 }; this.skin = surfaceUniforms(p); this.skin.uRad.value = p.radius; this.mat = this.material(false); this.rockMat = this.material(true); this.mistMat = this.material(false, true); this.mistRock = this.material(true, true); this.rangeMat = this.material(true, true, true); this.tiles = []; this.jobs = [];
    this.grid(); this.far(); this.hills(); for (let z = STRIP.z0; z < STRIP.z1; z += STRIP.tile) { const t = { z, zg: z - Z0, y: field(0, z + 72), hi: null, lo: null }; t.lo = this.mesh([...this.strip(t, false)].pop(), t, false); this.group.add(t.lo); this.tiles.push(t); }
  }
  // Coarse mountains. Rows line up with the strip, columns spread out from its edges.
  grid() {
    const c = []; for (let x = X, s = 21; x < RIM; s *= 1.045) { c.push(x); x += s; } c.push(RIM); const mid = []; for (let x = -160; x <= 160; x += 40) mid.push(x); this.xs = [...c.slice().reverse().map(v => -v), ...mid, ...c]; this.cs = c.length; const up = [], dn = []; for (let z = STRIP.z0, s = 24; z > Z0 - RIM; s *= 1.06) { z -= s; up.push(max(z, Z0 - RIM)); } for (let z = STRIP.z1, s = 40; z < Z0 + RIM; s *= 1.06) { z += s; dn.push(min(z, Z0 + RIM)); }
    const m = []; for (let z = STRIP.z0; z <= STRIP.z1; z += 36) m.push(z); this.zs = [...up.reverse(), ...m, ...dn]; this.r0 = up.length; this.r1 = up.length + m.length - 1; const nx = this.xs.length, nz = this.zs.length; this.h = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = this.xs[i], z = this.zs[j], r = hypot(x, z - Z0); this.h[j * nx + i] = field(x, z) - (r > RIM * 1.12 ? 400 : 0); }
  }
  far() {
    const nx = this.xs.length, nz = this.zs.length, P = new Float32Array(nx * nz * 3), C = new Float32Array(nx * nz * 3), I = [], a = this.cs - 1, b = nx - this.cs; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const o = j * nx + i, x = this.xs[i], z = this.zs[j], y = this.h[o], i0 = max(0, i - 1), i1 = min(nx - 1, i + 1), j0 = max(0, j - 1), j1 = min(nz - 1, j + 1), gx = (this.h[j * nx + i1] - this.h[j * nx + i0]) / (this.xs[i1] - this.xs[i0]), gz = (this.h[j1 * nx + i] - this.h[j0 * nx + i]) / (this.zs[j1] - this.zs[j0]), st = hypot(gx, gz * .75), n = noise2(x / 170 + 5, z / 120), k = smooth(.62, 1.35, st + n * .5) * .82, lit = .5 + .5 * sin(x * .0128 + z * .0322); P.set([x, y, z - Z0], o * 3); const s = .9 + .1 * lit;
      C.set([lerp(.74 * s, .1 + .14 * lit, k), lerp(.88 * s, .2 + .19 * lit, k), lerp(1, .36 + .2 * lit, k)], o * 3);
      if (i < nx - 1 && j < nz - 1) { if (j >= this.r0 && j < this.r1 && i >= a && i < b) continue; const q = o + nx; (i + j) % 2 ? I.push(o, q, o + 1, o + 1, q, q + 1) : I.push(o, q, q + 1, o, q + 1, o + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.mistRock); m.renderOrder = -2; m.receiveShadow = false; m.frustumCulled = false; this.group.add(m); this.outer = m;
  }
  // The range beyond the course: rings that get wider with distance and bend round the planet. Hills shrink towards the horizon and end in the plain globe.
  hills() {
    const N = 340, M = 146, s0 = RIM - 330, P = [], C = [], I = [], q = this.rr = [s0]; for (let i = 0; i < M; i++) q.push(s0 * (RANGE / s0) ** ((i + 1) / M)); this.rh = new Float32Array((M + 1) * N); this.rn = N;
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const s = q[j], a = i / N * 6.283185, ax = sin(a) * s, az = cos(a) * s, h = field(ax, az + Z0) - sphere(s * s), n = noise2(ax / 900 + 5, az / 700); this.rh[j * N + i] = h; const th = s / this.R, k = smooth(9000, 30000, s), ux = sin(th) * k, uy = lerp(1, cos(th), k), rr = this.R * sin(th), base = lerp(sphere(s * s), this.R * (cos(th) - 1), smooth(9000, 20000, s)), hr = lerp(s, rr, smooth(9000, 20000, s)) + ux * h; P.push(sin(a) * hr, base + uy * h - (s < RIM - 140 ? 5 : 0), cos(a) * hr); C.push(h, n, 0); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; (i + j) % 2 ? I.push(a, c, b, b, c, d) : I.push(a, c, d, a, d, b); }
    const edge = P.length / 3; for (let i = 0; i < N; i++) { P.push(P[i * 3], P[i * 3 + 1] - 700, P[i * 3 + 2]); C.push(C[i * 3], C[i * 3 + 1], 0); I.push(edge + i, i, edge + (i + 1) % N, edge + (i + 1) % N, i, (i + 1) % N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal, col = new Float32Array(P.length);  for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1] + this.R, z = P[i * 3 + 2], l = hypot(x, y, z), up = (n.getX(i) * x + n.getY(i) * y + n.getZ(i) * z) / l; this.tone(col, i * 3, Math.sqrt(1 / max(.02, up * up) - 1), C[i * 3 + 1], x, z); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    const m = new THREE.Mesh(g, this.rangeMat); m.renderOrder = -3; m.frustumCulled = false; this.group.add(m); this.range = m;
  }
  // Snow or bare rock, by steepness. n is a little noise so the line between them is ragged.
  tone(C, o, st, n, x, z) { const k = smooth(.42, 1.0, st + n * .45) * .9, lit = .5 + .5 * sin(x * .0128 + z * .0322), s = .9 + .1 * lit; C[o] = lerp(.74 * s, .1 + .14 * lit, k); C[o + 1] = lerp(.88 * s, .2 + .19 * lit, k); C[o + 2] = lerp(1, .36 + .2 * lit, k); }
  sampleRange(x, z) { const s = hypot(x, z), q = this.rr, N = this.rn, t = clamp(Math.log(s / q[0]) / Math.log(q[1] / q[0]), 0, q.length - 1.001), j = Math.floor(t), v = t - j; let u = Math.atan2(x, z) / 6.283185 * N; u = (u % N + N) % N; const i = Math.floor(u) % N, w = u - Math.floor(u), g = (a, b) => this.rh[a * N + b % N]; return lerp(lerp(g(j, i), g(j, i + 1), w), lerp(g(j + 1, i), g(j + 1, i + 1), w), v) + sphere(x * x + z * z); }
  // One 144 m piece of the course. A generator, so a detailed piece can be spread over a few frames.
  *strip(t, hi) {
    const xs = hi ? HI : LO, near = hi && [hill.shelf.z, hill.village.z + 130, hill.length].some(z => abs(t.z + 72 - z) < 260), step = hi ? near ? 1.5 : 2.4 : 14.4, n = Math.round(STRIP.tile / step), nx = xs.length, H = new Float32Array(nx * (n + 3)), P = [], N = [], C = [], I = [], c = [0, 0, 0], y0 = t.y, dz = STRIP.tile / n;
    for (let j = -1; j <= n + 1; j++) { const z = t.z + j * dz; for (let i = 0; i < nx; i++) H[(j + 1) * nx + i] = field(xs[i], z); if (hi && j % 10 === 0) yield null; }
    for (let j = 0; j <= n; j++) { const z = t.z + j * dz; for (let i = 0; i < nx; i++) { const o = (j + 1) * nx + i, x = xs[i], a = max(0, i - 1), b = min(nx - 1, i + 1), gx = (H[(j + 1) * nx + b] - H[(j + 1) * nx + a]) / (xs[b] - xs[a]), gz = (H[o + nx] - H[o - nx]) / (2 * dz), l = 1 / hypot(gx, 1, gz); P.push(x, H[o] - y0, j * dz); N.push(-gx * l, l, -gz * l); paint(x, z, c); C.push(c[0], c[1], c[2]); if (i < nx - 1 && j < n) { const q = j * nx + i; I.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1); } } if (hi && j % 8 === 0) yield null; }
    const edge = (l, flip) => { const b = P.length / 3; for (const q of l) { P.push(P[q * 3], P[q * 3 + 1] - (hi ? 5 : 16), P[q * 3 + 2]); N.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); C.push(C[q * 3], C[q * 3 + 1], C[q * 3 + 2]); } for (let k = 0; k < l.length - 1; k++) { const a = l[k], d = l[k + 1], e = b + k, f = e + 1; flip ? I.push(a, d, e, d, f, e) : I.push(a, e, d, d, e, f); } }; const row = j => xs.map((_, i) => j * nx + i), col = i => Array.from({ length: n + 1 }, (_, j) => j * nx + i); edge(row(0), true); edge(row(n), false); edge(col(0), false); edge(col(nx - 1), true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); yield g;
  }
  mesh(g, t, hi = true) { const rocky = t.z + 144 > hill.range.z + 46 && t.z < hill.range.z + 491, m = new THREE.Mesh(g, rocky ? hi ? this.rockMat : this.mistRock : hi ? this.mat : this.mistMat); if (!hi) m.renderOrder = -2; m.position.set(0, t.y, t.zg); m.receiveShadow = true; m.updateMatrixWorld(); return m; }
  // Show detailed ground near the camera. ms = how long this may take in one frame.
  update(c, ms = 3.5) {
    const t0 = performance.now(); let job = null, best = 1e9; for (const t of this.tiles) { const d = hypot(max(0, abs(c.z - t.zg - 72) - 72), max(0, c.y - t.y - 60) * .9, max(0, abs(c.x) - 150)); t.d = d; if (t.hi) { t.hi.visible = d < 980; t.lo.visible = !t.hi.visible; } else { t.lo.visible = true; if (d < 900 && d < best) { best = d; job = t; } } }
    if (!job) return true; job.gen ||= this.strip(job, true); while (performance.now() - t0 < ms) { const r = job.gen.next(); if (r.value) { job.gen = null; job.hi = this.mesh(r.value, job); this.group.add(job.hi); job.lo.visible = false; return false; } } return false;
  }
  sampleFar(x, z) { const { xs, zs, h } = this, nx = xs.length, find = (a, v) => { let l = 0, r = a.length - 2; while (l < r) { const m = l + r + 1 >> 1; a[m] <= v ? l = m : r = m - 1; } return l; }, i = find(xs, x), j = find(zs, z), u = clamp((x - xs[i]) / (xs[i + 1] - xs[i])), v = clamp((z - zs[j]) / (zs[j + 1] - zs[j])), o = j * nx + i, a = h[o], b = h[o + 1], c = h[o + nx], d = h[o + nx + 1]; return (i + j) % 2 ? u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d) : u > v ? a + u * (b - a) + v * (d - b) : a + v * (c - a) + u * (d - c); }
  height(x, z) { const cz = z + Z0; if (abs(x) <= X && cz >= STRIP.z0 && cz <= STRIP.z1) return field(x, cz); const r2 = x * x + z * z; return r2 < RIM * RIM ? this.sampleFar(x, cz) : r2 < 9e9 ? this.sampleRange(x, z) : sphere(r2); }
  normal(x, z, o = V()) { const e = 1.6; return o.set(this.height(x - e, z) - this.height(x + e, z), e * 2, this.height(x, z - e) - this.height(x, z + e)).normalize(); }
  clear() { }
  // On foot you can go anywhere on the course, but not off up the mountains.
  resolve(p) { const m = 188; if (abs(p.x) > m) p.x = sign(p.x) * m; p.z = clamp(p.z, -Z0 - 60, 4120); }
  material(flat, mist = false, ring = false) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: flat, transparent: mist }), u = mist ? { ...this.u, ...this.skin, uCut: this.cut, uSeam: this.seam ||= { value: RIM - 130 } } : this.u; m.customProgramCacheKey = () => 'course-' + flat + mist + ring; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform sampler2D uNz;uniform float uClk;uniform vec4 uHoles[6];' + (mist ? 'uniform float uCut,uSeam;' + surfaceGLSL : '')).replace('#include <color_fragment>', `#include <color_fragment>
      for(int i=0;i<6;i++)if(uHoles[i].z>0.&&distance(vG.xz,uHoles[i].xy)<uHoles[i].z*(1.+.07*sin(atan(vG.z-uHoles[i].y,vG.x-uHoles[i].x)*7.)))discard;
      vec2 p=vG.xz;float farD=length(vViewPosition);float grain=fract(sin(dot(mod(floor(p*19.),1024.),vec2(37.41,29.14)))*832.31);float icy=${flat ? '0.' : 'smoothstep(.42,.2,diffuseColor.r)*step(diffuseColor.r+.2,diffuseColor.b)'};
      float n1=texture2D(uNz,p*.013).r,n2=texture2D(uNz,p*vec2(.11,.045)+n1*.3).r,n3=texture2D(uNz,p*.0021).r;float nr=1.-smoothstep(30.,420.,farD);
      float rib=sin(p.y*2.1+p.x*.7+n1*16.)*.5+.5;                                             // wind ripples
      diffuseColor.rgb*=1.+((.05*(rib-.5)+.16*(n2-.5))*nr*(1.-icy)+.066*(grain-.5)*(1.-smoothstep(5.,29.,farD)));diffuseColor.rgb*=1.+.16*(n3-.5)+.1*(n1-.5);
      if(icy>0.){vec2 q=p*vec2(.57,.31);q+=.54*sin(q.yx*1.13+sin(q*.72));float line=abs(sin(q.x*1.09+sin(q.y))+sin(q.y*1.21-.44*q.x));float beam=.5+.5*cos(q.x*.57+q.y*.46+sin(q.y*.36));float glint=(1.-smoothstep(0.,.083,line))*(1.-smoothstep(25.,120.,farD));diffuseColor.rgb+=vec3(.18,.43,.49)*icy*(beam*beam*.2+glint*.42);}${mist ? (ring ? '' : 'if(length(vG.xz)>uSeam)discard;') + 'diffuseColor.a=1.-uCut*smoothstep(1100.,2900.,farD);if(diffuseColor.a<.01)discard;{float fr=smoothstep(7000.,42000.,farD);if(fr>0.){vec3 mc=surface(normalize(vG+vec3(0.,uRad,0.)),length(fwidth(vG))/uRad,false).rgb;float lum=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(diffuseColor.rgb,mc*mix(.45,1.12,smoothstep(.15,.85,lum)),fr*.85);}}' : ''}`); }; return m;
  }
}
