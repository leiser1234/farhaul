// Ground at the landing site: three nested grids (2 m, 8 m, 40 m cells) that sit in a hole cut in the globe.
import * as THREE from 'three';
import { clamp, smooth, canvasTex, noise2, fbm2, rng, V } from '../core/util.js';
import { surfaceGLSL, surfaceUniforms } from '../models/globe.js';
import { clock } from '../worlds/common.js';
export const HOLE = 5950;
let normT, noiseT;
function detail() {
  if (normT) return; const n = 256, h = new Float32Array(n * n), R = rng(6), wrap = (f, x, y, s) => { const u = x / n, v = y / n, a = f(x / s, y / s), b = f((x - n) / s, y / s), c = f(x / s, (y - n) / s), d = f((x - n) / s, (y - n) / s); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = wrap((a, b) => fbm2(a, b, 5), x, y, 40) * 1.5 + wrap(noise2, x, y, 3) * .22 + wrap(noise2, x + 40, y, 1.7) * .13;
  for (let i = 0; i < 210; i++) { const cx = R() * n, cy = R() * n, r = 1.5 + Math.pow(R(), 3) * 12, s = R() < .55 ? -1 : .8; for (let y = -r * 1.5 | 0; y <= r * 1.5; y++) for (let x = -r * 1.5 | 0; x <= r * 1.5; x++) { const t = Math.hypot(x, y) / r; if (t < 1.5) h[((cy + y + n) % n | 0) * n + ((cx + x + n) % n | 0)] += s * r * .035 * (t < 1 ? 1 - t * t : -.25 * (1.5 - t)); } }
  const mk = (srgb, f) => canvasTex(n, n, g => { const im = g.createImageData(n, n); for (let i = 0; i < n * n; i++) f(im.data, i * 4, i % n, i / n | 0); g.putImageData(im, 0, 0); }, { repeat: [1, 1], srgb });
  const H = (x, y) => h[((y + n) % n) * n + (x + n) % n]; normT = mk(false, (d, o, x, y) => { const dx = (H(x + 1, y) - H(x - 1, y)) * 2.6, dy = (H(x, y + 1) - H(x, y - 1)) * 2.6, l = 1 / Math.hypot(dx, dy, 1); d[o] = (-dx * l * .5 + .5) * 255; d[o + 1] = (dy * l * .5 + .5) * 255; d[o + 2] = (l * .5 + .5) * 255; d[o + 3] = 255; }); noiseT = mk(false, (d, o, x, y) => { d[o] = d[o + 1] = d[o + 2] = clamp(H(x, y) * .55 + .5) * 255; d[o + 3] = 255; });
}
export const detailMaps = () => { detail(); return { normT, noiseT }; };
export class Terrain {
  constructor(planet, paint = null) {
    this.paint = paint; detail(); this.p = planet; this.R = planet.radius; this.group = new THREE.Group(); const f = planet.ground.height(), drop = r2 => this.R - Math.sqrt(Math.max(0, this.R * this.R - r2)); this.drop = drop; this.levels = [];
    const mat = this.material(planet); let outer = null; // coarsest first so finer grids can stitch to it
    for (const [half, cell, inner] of [[6400, 40, 1280], [1280, 8, 320], [320, 2, 0]]) {
      const n = half * 2 / cell, N = n + 1, h = new Float32Array(N * N), L = { half, cell, n, N, h };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * cell - half, z = j * cell - half, r2 = x * x + z * z, m = Math.max(Math.abs(x), Math.abs(z)); let y; if (outer && m >= half) y = this.sample(outer, x, z); else { y = f(x, z) - drop(r2); if (outer && m > half - cell * 10) y += (this.sample(outer, x, z) - y) * smooth(half - cell * 10, half, m); if (!outer && r2 > 6060 * 6060) y -= 16; } h[j * N + i] = y; }
      this.levels.unshift(L); this.build(L, inner, mat); outer = L;
    }
    this.rocks(planet);
  }
  sample(L, x, z) { const { half, cell, n, N, h } = L; let u = (x + half) / cell, v = (z + half) / cell; const i = clamp(Math.floor(u), 0, n - 1), j = clamp(Math.floor(v), 0, n - 1); u -= i; v -= j; const o = j * N + i, a = h[o], b = h[o + 1], c = h[o + N], d = h[o + N + 1]; return u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d); }
  height(x, z) { const m = Math.max(Math.abs(x), Math.abs(z)); for (const L of this.levels) if (m < L.half) return this.sample(L, x, z); const r2 = x * x + z * z; return r2 < this.R * this.R ? -this.drop(r2) : -this.R; }
  normal(x, z, o = V()) { const e = 1.2; return o.set(this.height(x - e, z) - this.height(x + e, z), e * 2, this.height(x, z - e) - this.height(x, z + e)).normalize(); }
  build(L, inner, mat) {
    const { half, cell, n, N, h } = L, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), idx = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, x = i * cell - half, z = j * cell - half; pos[o * 3] = x; pos[o * 3 + 1] = h[o]; pos[o * 3 + 2] = z; uv[o * 2] = x / 5; uv[o * 2 + 1] = -z / 5; const l = h[j * N + Math.max(0, i - 1)], r = h[j * N + Math.min(n, i + 1)], u = h[Math.max(0, j - 1) * N + i], d = h[Math.min(n, j + 1) * N + i], a = l - r, c = u - d, q = 1 / Math.hypot(a, cell * 2, c); nor[o * 3] = a * q; nor[o * 3 + 1] = cell * 2 * q; nor[o * 3 + 2] = c * q; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * cell - half, z = j * cell - half; if (inner && x >= -inner && x + cell <= inner && z >= -inner && z + cell <= inner) continue; const a = j * N + i, b = a + 1, c = a + N, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; this.group.add(m);
  }
  material(p) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, normalMap: normT, normalScale: new THREE.Vector2(.75, .75), envMapIntensity: 0 }), u = { ...surfaceUniforms(p), uNz: { value: noiseT }, uTint: { value: new THREE.Color(p.ground.tint) }, uClk: clock, uHoles: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -1)) } }, X = this.paint || {}; Object.assign(u, X.uniforms?.() || {}); this.u = u; u.uRad.value = p.radius;
    m.customProgramCacheKey = () => 'ground-' + p.id; // without this, three.js reuses the last planet's ground
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;vNy=normal.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vNy;uniform sampler2D uNz;uniform vec3 uTint,uHoles[6];uniform float uClk;float gRough;vec3 gEm;' + surfaceGLSL + (X.head || '')).replace('#include <color_fragment>', `
      for(int i=0;i<6;i++)if(uHoles[i].z>0.&&distance(vG.xz,uHoles[i].xy)<uHoles[i].z*(1.+.07*sin(atan(vG.z-uHoles[i].y,vG.x-uHoles[i].x)*7.+float(i))))discard;
      gRough=1.;gEm=vec3(0.);vec3 dn=normalize(vG+vec3(0.,uRad,0.));float dist=length(vViewPosition);vec3 mc=surface(dn,length(fwidth(vG))/uRad,false).rgb;
      float n1=texture2D(uNz,vG.xz*.021).r,n2=texture2D(uNz,vG.xz*.0031+.3).r,n3=texture2D(uNz,vG.xz*.17).r;float nr=1.-smoothstep(40.,900.,dist);
      vec3 near=mix(mc,uTint,.45);diffuseColor.rgb=mix(mc,near,nr)*(1.+((n1-.5)*.55+(n3-.5)*.4)*(1.-smoothstep(200.,2500.,dist))+(n2-.5)*.5*(1.-smoothstep(1500.,9000.,dist)));
      float H=vG.y+dot(vG.xz,vG.xz)/(2.*uRad),rim=smoothstep(4300.,5850.,length(vG.xz));${X.color ? `{vec3 base=diffuseColor.rgb,col=base;${X.color}
 diffuseColor.rgb=mix(col,mc,rim);gEm*=1.-rim;}` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gRough;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEm;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=normalize(mix(normal,nonPerturbedNormal,smoothstep(25.,320.,dist)));`); }; return m;
  }
  rocks(p) {
    const { n, big, color, ok = () => true } = p.ground.rocks, R = rng(p.radius % 977 + n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); this.solid = []; const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, normalMap: normT, envMapIntensity: 0 });
    for (let k = 0; k < 4; k++) { // three small shapes, then one detailed shape for boulders
      const isBig = k === 3, g = new THREE.IcosahedronGeometry(1, isBig ? 6 : 1), a = g.attributes.position, v = V(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const s = 1 + noise2(v.x * 1.3 + k * 9, v.y * 1.3 + v.z * 1.7) * .34 + noise2(v.x * 3.1 + v.z * 2, v.y * 3.1 + k) * .12; v.multiplyScalar(s); v.y *= .72; a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
      const cnt = isBig ? big : Math.ceil(n / 3), im = new THREE.InstancedMesh(g, mat, cnt); im.castShadow = im.receiveShadow = true;
      for (let i = 0; i < cnt; i++) { let x, z, r, tries = 0; do { const a2 = R() * 6.283, d = isBig ? 45 + R() * 290 : 14 + Math.pow(R(), .7) * 290; x = Math.cos(a2) * d; z = Math.sin(a2) * d; r = isBig ? 1 + R() * R() * 3.6 : .05 + Math.pow(R(), 5) * .75; } while (p.sites.some(s => Math.hypot(s.x - x, s.z - z) < (r > .5 ? s.spread * .75 : 2)) && ++tries < 9); if (!ok(x, z)) r *= 0; e.set(R() * .6, R() * 6, R() * .6); q.setFromEuler(e); M.compose(V(x, this.height(x, z) + r * .18, z), q, V(r * (.8 + R() * .5), r * (.7 + R() * .5), r)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(color).multiplyScalar(.7 + R() * .5)); if (r > .55 && r > 0) this.solid.push({ x, z, r: r * .92, im, i }); }
      im.frustumCulled = false; this.group.add(im);
    }
  }
  // Clear boulders from under a landing ship.
  clear(x, z, r) { const M = new THREE.Matrix4().makeScale(0, 0, 0); this.solid = this.solid.filter(s => { if (Math.hypot(s.x - x, s.z - z) > r + s.r) return true; s.im.setMatrixAt(s.i, M); s.im.instanceMatrix.needsUpdate = true; return false; }); }
  // Keep the walker out of large rocks.
  resolve(p) { for (const s of this.solid) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R = s.r + .3; if (d < R && d > .001 && p.y - this.height(s.x, s.z) < s.r * .75) { p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; } } const r = Math.hypot(p.x, p.z); if (r > 1150) { p.x *= 1150 / r; p.z *= 1150 / r; } }
}
