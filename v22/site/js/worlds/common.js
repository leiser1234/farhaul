// Building blocks shared by the planets: wind, leaf textures, drifting particles, ground cover, creatures, water.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, rng, canvasTex, clamp, lerp, damp, smooth, angDelta, fbm2 } from '../core/util.js';
export const clock = { value: 0 };             // seconds, drives all moving materials
export const merge = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
export const hash2 = (x, z, s = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// Adds sway to a material. Taller parts move more.
export function sway(m, amp = .05, freq = 1.3, base = 0) {
  m.customProgramCacheKey = () => ['sway', amp, freq, base].join();
  m.onBeforeCompile = s => { s.uniforms.uClk = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uClk;').replace('#include <begin_vertex>', `#include <begin_vertex>
  {float k=max(0.,position.y-${base.toFixed(2)});vec3 w=vec3(0.);
  #ifdef USE_INSTANCING
  w=instanceMatrix[3].xyz;
  #endif
  float a=uClk*${freq.toFixed(2)}+w.x*.21+w.z*.17;transformed.x+=(sin(a)+.4*sin(a*2.7+position.y))*${amp.toFixed(4)}*k;transformed.z+=cos(a*.83+1.)*${(amp * .7).toFixed(4)}*k;}`); }; return m;
}
// A bent ribbon, used for leaves, fronds and fins. Starts at the origin and runs along +Z, curving by `bend`.
export function strip(len, w0, w1, { seg = 4, tilt = 0, bend = 0, yaw = 0, y = 0, out = 0, roll = 0 } = {}) {
  const p = [], uv = [], idx = [], nr = []; let py = 0, pz = 0, a = tilt; const st = len / seg; for (let i = 0; i <= seg; i++) { const t = i / seg, w = lerp(w0, w1, t) / 2; for (const s of [-1, 1]) { p.push(s * w * Math.cos(roll), py + s * w * Math.sin(roll), pz); uv.push(t, s * .5 + .5); nr.push(0, Math.cos(a), -Math.sin(a)); } py += Math.sin(a) * st; pz += Math.cos(a) * st; a += bend / seg; if (i < seg) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.translate(0, 0, out); g.rotateY(yaw); g.translate(0, y, 0); return g;
}
// Tube of changing thickness through a list of points. r is a list of radii.
export function tube(pts, r, { seg = 20, rad = 9, flat = 1, cap = true } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), f = c.computeFrenetFrames(seg), P = [], U = [], I = [], R = t => { const x = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(x)), k = x - i; return lerp(r[i], r[i + 1], k * k * (3 - 2 * k)); }, up = V(0, 1, 0), s = V(), n = V();
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPoint(t), T = f.tangents[i]; s.crossVectors(up, T); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize(); n.crossVectors(T, s).normalize(); const q = Math.max(.001, R(t)); for (let j = 0; j <= rad; j++) { const a = j / rad * 6.28318, x = Math.cos(a) * q, y = Math.sin(a) * q * flat; P.push(p.x + s.x * x + n.x * y, p.y + s.y * x + n.y * y, p.z + s.z * x + n.z * y); U.push(t, j / rad); if (i < seg && j < rad) { const o = i * (rad + 1) + j; I.push(o, o + 1, o + rad + 1, o + 1, o + rad + 2, o + rad + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---- leaf and bark pictures, painted once ----
const once = {}; const tex = (k, f) => once[k] ||= f();
const leaf = (g, x, y, a, l, w, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .4, -w, l, 0); g.quadraticCurveTo(l * .4, w, 0, 0); g.fill(); g.restore(); };
export const leaves = {
  // redwood spray: a twig with flat rows of needles
  spray: () => tex('spray', () => canvasTex(512, 256, (g, w, h) => { const R = rng(3); const twig = (x, y, a, l, d) => { g.strokeStyle = '#3b2a18'; g.lineWidth = d ? 1.5 : 4; g.beginPath(); g.moveTo(x, y); const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.lineTo(ex, ey); g.stroke(); const n = Math.floor(l / 4.2); for (let i = 1; i < n; i++) { const t = i / n, px = lerp(x, ex, t), py = lerp(y, ey, t), L = (d ? 17 : 13) * (1 - t * .55); for (const s of [-1, 1]) leaf(g, px, py, a + s * (1.05 + R() * .25), L * (.8 + R() * .5), 2.3, `hsl(${88 + R() * 26},${38 + R() * 18}%,${15 + R() * 17 + t * 7}%)`); } if (!d) for (let i = 1; i < 15; i++) { const t = i / 15; for (const s of [-1, 1]) twig(lerp(x, ex, t), lerp(y, ey, t), a + s * (.62 + R() * .3), (112 - t * 62) * (.75 + R() * .4), 1); } }; twig(4, 128, 0, 492, 0); })),
  fern: () => tex('fern', () => canvasTex(512, 160, (g, w, h) => { const R = rng(5); g.strokeStyle = '#3d4a1c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 80); g.lineTo(505, 80); g.stroke(); for (let i = 1; i < 44; i++) { const t = i / 44, L = 78 * Math.sin(Math.min(1, t * 3.2) * 1.57) * (1 - t * .9) + 5; for (const s of [-1, 1]) leaf(g, t * 505, 80, s * (1.32 - t * .35), L, 5.4, `hsl(${84 + R() * 22},${46 + R() * 16}%,${20 + R() * 15}%)`); } })),
  palm: () => tex('palm', () => canvasTex(512, 200, (g, w, h) => { const R = rng(8); g.strokeStyle = '#8a8a3e'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 100); g.lineTo(508, 100); g.stroke(); for (let i = 1; i < 62; i++) { const t = i / 62, L = 125 * Math.sin(Math.min(1, t * 4) * 1.57) * (1 - t * .62); for (const s of [-1, 1]) leaf(g, t * 505, 100, s * (.95 - t * .5) + (R() - .5) * .12, L, 5, `hsl(${74 + R() * 24},${48 + R() * 14}%,${24 + R() * 17}%)`); } })),
  grass: () => tex('grass', () => canvasTex(256, 256, (g, w, h) => { const R = rng(9); for (let i = 0; i < 62; i++) { const x = 40 + R() * 176, l = 90 + R() * 150, b = (R() - .5) * 90; g.strokeStyle = `hsl(${70 + R() * 34},${38 + R() * 20}%,${19 + R() * 20}%)`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 256 - l * .6, x + b, 256 - l); g.stroke(); } })),
  bark: () => tex('bark', () => canvasTex(512, 512, (g, w, h) => { const R = rng(12); g.fillStyle = '#4a2a1b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = R() * w, y = R() * h, l = 40 + R() * 190, v = R(); g.strokeStyle = v < .5 ? `rgba(22,11,7,${.2 + R() * .45})` : `rgba(${130 + R() * 45},${74 + R() * 26},${50 + R() * 18},${.12 + R() * .3})`; g.lineWidth = 1 + R() * 5; const k = (R() - .5) * 16; for (const o of [0, -h]) { g.beginPath(); g.moveTo(x, y + o); g.bezierCurveTo(x + k, y + o + l * .3, x - k, y + o + l * .7, x + k * .5, y + o + l); g.stroke(); } } }, { repeat: [1, 1] })),
};
export const cutout = (map, o = {}) => new THREE.MeshStandardMaterial({ map, alphaTest: .38, side: THREE.DoubleSide, roughness: .85, metalness: 0, envMapIntensity: 0, ...o });

// ---- drifting particles that fill the air around the camera: snow, ash, embers, pollen, plankton ----
export class Motes {
  constructor(parent, { n = 900, box = 40, size = .05, color = 0xffffff, vel = [0, -1, 0], wob = .5, add = false, glow = 1, alpha = .8 } = {}) {
    const R = rng(n), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([R() * box, R() * box, R() * box], i * 3); s[i] = R(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.u = { uClk: clock, uCam: { value: V() }, uC: { value: new THREE.Color(color).multiplyScalar(glow) }, uV: { value: V(...vel) }, uA: { value: alpha }, uP: { value: 700 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: this.u,
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute float s;uniform float uClk,uP;uniform vec3 uCam,uV;varying float a;void main(){float B=${box.toFixed(1)};vec3 q=position+uV*uClk*(.6+s*.8)+vec3(sin(uClk*(.5+s)+s*40.),sin(uClk*.7+s*70.)*.4,cos(uClk*(.4+s)+s*20.))*${wob.toFixed(2)};q=mod(q-uCam,B)-B*.5;float d=length(q);vec4 v=viewMatrix*vec4(q+uCam,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uP*${size.toFixed(3)}*(.5+s)/max(.3,-v.z),1.,40.);a=smoothstep(B*.5,B*.32,d)*smoothstep(.2,1.2,d);\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 uC;uniform float uA;varying float a;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5);gl_FragColor=vec4(uC,uA*a*smoothstep(.5,.12,r));}` });
    this.p = new THREE.Points(g, m); this.p.frustumCulled = false; parent.add(this.p);
  }
  update(cam) { this.u.uCam.value.copy(cam.position); this.u.uP.value = innerHeight * .9; } set visible(v) { this.p.visible = v; }
}

// ---- ground cover that is re-planted around the player as they walk ----
export class Cover {
  // parts: [{ geo, mat, shadow }]. place(x, z, r) returns { y, s, yaw, tint } or null.
  constructor(parent, { cell = 2, radius = 40, max = 3000, parts, place, seed = 1, shadow = false }) { Object.assign(this, { cell, radius, max, place, seed }); this.m = parts.map(q => { const im = new THREE.InstancedMesh(q.geo, q.mat, max); im.frustumCulled = false; im.castShadow = !!q.shadow; im.receiveShadow = true; im.count = 0; parent.add(im); return im; }); this.key = ''; }
  update(p) {
    const c = this.cell, cx = Math.round(p.x / (c * 3)), cz = Math.round(p.z / (c * 3)), k = cx + ',' + cz; if (k === this.key) return; this.key = k; const n = Math.ceil(this.radius / c), ox = cx * 3, oz = cz * 3, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), C = new THREE.Color(); let i = 0;
    for (let a = -n; a <= n && i < this.max; a++) for (let b = -n; b <= n && i < this.max; b++) { const d = Math.hypot(a, b) / n; if (d > 1) continue; const gx = ox + a, gz = oz + b, r = hash2(gx, gz, this.seed); if (r > 1.15 - d * d * .75) continue; const x = (gx + hash2(gx, gz, this.seed + 1) - .5) * c, z = (gz + hash2(gx, gz, this.seed + 2) - .5) * c, t = this.place(x, z, r); if (!t) continue; e.set(t.tx || 0, t.yaw ?? r * 40, t.tz || 0); q.setFromEuler(e); const s = t.s * smooth(1.02, .78, d); M.compose(V(x, t.y, z), q, V(s, s * (t.h || 1), s)); for (const m of this.m) { m.setMatrixAt(i, M); m.setColorAt(i, C.setRGB(...(t.tint || [1, 1, 1]))); } i++; }
    for (const m of this.m) { m.count = i; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}

// Scattered solid things (trees, columns) with quick "what am I bumping into" checks.
export class Solids {
  constructor(cell = 12) { this.c = cell; this.g = new Map(); } add(x, z, r, h = 99) { const k = Math.floor(x / this.c) + ',' + Math.floor(z / this.c); if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push({ x, z, r, h }); }
  near(x, z, f) { const a = Math.floor(x / this.c), b = Math.floor(z / this.c); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of this.g.get((a + i) + ',' + (b + j)) || []) f(s); }
  resolve(p, pad = .35) { this.near(p.x, p.z, s => { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R = s.r + pad; if (d < R && d > .001) { p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; } }); }
  free(x, z, r) { let ok = true; this.near(x, z, s => { if (Math.hypot(x - s.x, z - s.z) < s.r + r) ok = false; }); return ok; }
}

// Moving water sheet. depth(x,z) picture lets the shader colour the shallows and draw foam at the shore.
export function waterMat({ shallow = 0x3fd0c4, deep = 0x0b4f78, sky = 0xbcd7e6, map, area, far, farArea, alpha = 1, rough = .08 } = {}) {
  const n = canvasTex(256, 256, g => { const im = g.createImageData(256, 256), H = (x, y) => { let s = 0; for (const [a, b, k, p] of [[1, 2, 1, 0], [3, 1, .6, 2], [-2, 4, .5, 4], [5, 3, .3, 1], [-4, 6, .25, 3], [8, -5, .16, 5], [9, 9, .12, 2]]) s += Math.sin((x * a + y * b) / 256 * 6.28318 + p) * k; return s; }; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), o = (y * 256 + x) * 4, l = 1 / Math.hypot(dx * 2.4, dy * 2.4, 1); im.data[o] = 128 - dx * 2.4 * l * 127; im.data[o + 1] = 128 - dy * 2.4 * l * 127; im.data[o + 2] = l * 255; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }, { repeat: [1, 1], srgb: false });
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0, normalMap: n, normalScale: new THREE.Vector2(.35, .35), transparent: true, envMapIntensity: 0, side: THREE.DoubleSide }), K = h => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); }; const u = m.userData.u = { uClk: clock, uS: { value: K(shallow) }, uD: { value: K(deep) }, uY: { value: K(sky) }, uH: { value: map || null }, uR: { value: new THREE.Vector4(...(area || [0, 0, 1, 1])) }, uHas: { value: map ? 1 : 0 }, uH2: { value: far || null }, uR2: { value: new THREE.Vector4(...(farArea || [0, 0, 1, 1])) }, uAl: { value: alpha } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform float uClk,uHas,uAl;uniform vec3 uS,uD,uY;uniform sampler2D uH,uH2;uniform vec4 uR,uR2;')
    .replace('#include <color_fragment>', `float dp=14.;if(uHas>.5){vec2 q=(vG.xz-uR2.xy)/uR2.zw,e;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){e=min(q,1.-q);dp=mix(14.,texture2D(uH2,q).r,smoothstep(0.,.06,min(e.x,e.y)));}q=(vG.xz-uR.xy)/uR.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){e=min(q,1.-q);dp=mix(dp,texture2D(uH,q).r,smoothstep(0.,.08,min(e.x,e.y)));}}
      float vd=length(vViewPosition);float f=1.-exp(-max(dp,0.)*.22);diffuseColor.rgb=mix(uS,uD,f);diffuseColor.a=uAl*clamp(.35+max(dp,0.)*.45,0.,.97);
      float w=sin(dp*7.-uClk*1.5+sin(vG.z*.21)*1.4+sin(vG.x*.17+vG.z*.09)*1.2);float foam=smoothstep(.95,.05,dp)*smoothstep(.1,.85,w)+smoothstep(.3,.02,dp);foam*=step(-.4,dp);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),clamp(foam,0.,.9));diffuseColor.a=max(diffuseColor.a,foam*.9);float rim=1.-smoothstep(3600.,5300.,length(vG.xz));`)
    .replace('#include <normal_fragment_maps>', `{vec2 a=vG.xz;vec3 t1=texture2D(normalMap,a*.09+uClk*vec2(.018,.011)).xyz*2.-1.,t2=texture2D(normalMap,a*.023-uClk*vec2(.006,.009)).xyz*2.-1.;float k=normalScale.x*(1.-.86*smoothstep(20.,520.,vd));vec3 n=normalize(vec3((t1.x+t2.x)*k,1.,(t1.y+t2.y)*k));normal=normalize((viewMatrix*vec4(n,0.)).xyz)*faceDirection;}`)
    .replace('#include <opaque_fragment>', `{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);outgoingLight=mix(outgoingLight,uY,fr*.72);diffuseColor.a=mix(diffuseColor.a,1.,fr)*rim;}\n#include <opaque_fragment>`); }; return m;
}
// Picture of how deep the water is, sampled from the terrain.
export function depthMap(height, level, x0, z0, size, n = 384) { const a = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = THREE.DataUtils.toHalfFloat(clamp(level(x0 + (i + .5) / n * size, z0 + (j + .5) / n * size) - height(x0 + (i + .5) / n * size, z0 + (j + .5) / n * size), -6, 60)); const t = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

// Makes a mesh ripple along its length (its local Z), for eels, rays and whales.
export function swimMat(m, { amp = .5, freq = 2, wave = 1, axis = 'x', wing = 0, len = 8 } = {}) { m.customProgramCacheKey = () => ['swim', amp, freq, wave, axis, wing, len].join(); m.onBeforeCompile = s => { s.uniforms.uClk = clock; s.uniforms.uPh = m.userData.ph = { value: 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uClk,uPh;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float t=clamp(position.z/${len.toFixed(1)}+.5,0.,1.);transformed.${axis}+=sin(uClk*${freq.toFixed(2)}-position.z*${wave.toFixed(3)}+uPh)*${amp.toFixed(3)}*(.15+t*t);${wing ? `transformed.y+=sin(uClk*${freq.toFixed(2)}+uPh-abs(position.x)*${(wing * .5).toFixed(2)})*abs(position.x)*abs(position.x)*${(wing * .1).toFixed(3)};` : ''}}`); }; return m; }
