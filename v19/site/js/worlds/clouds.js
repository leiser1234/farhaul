// Soft clouds you can fly through. Each cloud is made of many round puffs that always face the camera, drawn in one go from back to front.
//   const field = new CloudField({ sun, lit, shade, dark }); field.cloud({...}); field.finish(); group.add(field.mesh); field.update(camera, dt)
// Used by worlds/gas.js. Any planet can use it.
import * as THREE from 'three';
import { V, rng, clamp, lerp, fbm2, smooth } from '../core/util.js';
let puff; // 2 x 2 different puffs. Red = how thick, green = fine detail for the light
const puffTex = () => { if (puff) return puff; const S = 160, d = new Uint8Array(S * S * 16); for (let k = 0; k < 4; k++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + .5) / S * 2 - 1, v = (y + .5) / S * 2 - 1, r = Math.hypot(u, v), n = fbm2(u * 1.7 + k * 9.1, v * 1.7 - k * 5.3, 4), m = fbm2(u * 4.6 - k * 3.7, v * 4.6 + k * 7.7, 3), a = smooth(.0, .95, 1.02 - r + n * .42 + m * .1) * smooth(1, .62, r), o = ((y + (k >> 1) * S) * S * 2 + x + (k & 1) * S) * 4; d[o] = a * 255; d[o + 1] = clamp(.5 + n * .55 + m * .28) * 255; d[o + 3] = 255; } puff = new THREE.DataTexture(d, S * 2, S * 2); puff.minFilter = THREE.LinearMipmapLinearFilter; puff.magFilter = THREE.LinearFilter; puff.generateMipmaps = true; puff.needsUpdate = true; return puff; };
export class CloudField {
  constructor({ sun, lit = 0xfff0dc, shade = 0x8a6f92, dark = 0x3a2f4e, thin = false, seed = 7 }) {
    this.R = rng(seed); this.thin = thin; this.l = []; this.clouds = []; const c = h => { const q = new THREE.Color(h); return V(q.r, q.g, q.b); };
    this.u = { map: { value: puffTex() }, uSun: { value: sun.clone() }, uLit: { value: c(lit) }, uShade: { value: c(shade) }, uDark: { value: c(dark) }, uFogC: { value: V() }, uFogD: { value: 0 }, uFire: { value: new THREE.Vector4(0, -1e5, 0, 0) }, uNear: { value: new THREE.Vector2(3, 26) } }; this.at = V(1e9, 0, 0);
  }
  // One puff: position, size, the direction it faces out of its cloud, how stormy (0 to 1), how solid (0 to 1).
  puff(x, y, z, s, n, storm, a, id) { this.l.push([x, y, z, s, n.x, n.y, n.z, this.R(), storm, a, id]); }
  // A heap cloud. lobes = round heaps it is built from, tall = 1 is as high as it is wide.
  cloud({ x, y, z, r, tall = .7, n = 60, storm = 0, a = 1, lobes = 7, size = .55, flat = .3 }) {
    if (this.thin) { n = Math.ceil(n * .5); size *= 1.25; } const R = this.R, id = this.clouds.length, L = [V(0, 0, 0)]; this.clouds.push({ x, y, z, r, storm, flash: 0 }); L[0].w = r * .62; for (let i = 1; i < lobes; i++) { const b = i * 2.4 + R(), h = R(), d = r * (.72 - h * .45) * (.6 + R() * .4), q = V(Math.cos(b) * d, (h - .22) * r * tall * 1.5, Math.sin(b) * d); q.w = r * (.5 - h * .16) * (.7 + R() * .5); L.push(q); }
    for (let i = 0; i < n; i++) { const q = L[i % L.length], u = R() * 2 - 1, b = R() * 6.283, c = Math.sqrt(1 - u * u), d = V(c * Math.cos(b), u, c * Math.sin(b)), k = .45 + .5 * Math.cbrt(R()), p = V(q.x + d.x * q.w * k, q.y + d.y * q.w * k * Math.min(1, tall + .25), q.z + d.z * q.w * k); if (p.y < -r * flat) p.y = -r * flat + (p.y + r * flat) * .2; const o = d.multiplyScalar(.75).add(V(p.x, p.y * 1.2, p.z).divideScalar(r).multiplyScalar(.55)).normalize(); this.puff(x + p.x, y + p.y, z + p.z, r * size * (.7 + R() * .7), o, clamp(storm * (.75 + .5 * smooth(r * .4, -r * .3, p.y))), a, id); } return id;
  }
  finish() {
    const n = this.n = this.l.length, g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.P = new Float32Array(n * 4); this.N = new Float32Array(n * 4); this.C = new Float32Array(n * 3); for (const [k, a, s] of [['iP', this.P, 4], ['iN', this.N, 4], ['iC', this.C, 3]]) { const b = new THREE.InstancedBufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = n; this.order = Array.from({ length: n }, (_, i) => i); this.d = new Float32Array(n);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 iP,iN;attribute vec3 iC;varying vec2 vU,vQ;varying vec3 vW,vN,vR,vT;varying vec3 vC;void main(){float a=iN.w*6.2832;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 q=r*position.xy;vR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vT=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vW=iP.xyz+(vR*q.x+vT*q.y)*iP.w;vQ=q*2.;float k=floor(fract(iN.w*7.31)*4.);vU=(position.xy+.5)*.49+.005+vec2(mod(k,2.),floor(k*.5))*.5;vN=iN.xyz;vC=iC;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
#include <logdepthbuf_vertex>
}`,
      fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D map;uniform vec3 uSun,uLit,uShade,uDark,uFogC;uniform float uFogD;uniform vec4 uFire;uniform vec2 uNear;varying vec2 vU,vQ;varying vec3 vW,vN,vR,vT,vC;void main(){
#include <logdepthbuf_fragment>
vec4 t=texture2D(map,vU);vec3 to=vW-cameraPosition;float d=length(to);float a=t.r*vC.y*smoothstep(uNear.x,uNear.y,d);if(a<.006)discard;vec3 v=to/d;
vec3 sn=normalize(vR*vQ.x+vT*vQ.y-v*sqrt(max(.02,1.-dot(vQ,vQ))));vec3 n=normalize(mix(vN,sn,.26)+(t.g-.5)*vec3(.22,.4,.22));
float l=smoothstep(-.85,.8,dot(n,uSun)+n.y*.22+(t.g-.5)*.34);vec3 c=mix(uShade,uLit,l);c=mix(c,uDark*(.55+l*.9),vC.x*.86);c*=mix(.8,1.04,smoothstep(-1.,.5,vN.y));
float f=max(dot(v,uSun),0.);c+=uLit*(pow(f,5.)*.35+pow(f,40.)*.9)*(1.-t.r*.75)*(1.-vC.x*.6);
c+=vec3(.62,.58,1.)*vC.z*(.35+.9*t.g);float q=distance(vW,uFire.xyz)/20.;c+=vec3(1.,.36,.08)*uFire.w*(.4+t.g)*1.5/(1.+q*q);
float g=1.-exp(-uFogD*uFogD*d*d);c=mix(c,uFogC,g);gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; return this.mesh;
  }
  // Which cloud is this point in? Returns 0 outside, up to 1 in the middle.
  inside(id, p) { const c = this.clouds[id], d = Math.hypot(p.x - c.x, (p.y - c.y) * 1.35, p.z - c.z); return smooth(c.r * .95, c.r * .45, d); }
  // Sorting only has to be redone when the camera has moved a little.
  update(cam, fog, fogC) {
    this.u.uFogD.value = fog; this.u.uFogC.value.set(fogC.r, fogC.g, fogC.b); const c = cam.position, live = this.clouds.some(q => q.flash > .004) || this.lit; if (!live && c.distanceToSquared(this.at) < 2.2) return; this.lit = live; const sort = c.distanceToSquared(this.at) >= 2.2, L = this.l;
    if (sort) { this.at.copy(c); for (let i = 0; i < this.n; i++) { const q = L[i]; this.d[i] = (q[0] - c.x) ** 2 + (q[1] - c.y) ** 2 + (q[2] - c.z) ** 2; } const d = this.d; this.order.sort((a, b) => d[b] - d[a]); }
    const { P, N, C } = this; for (let j = 0; j < this.n; j++) { const q = L[this.order[j]], a = j * 4, b = j * 3; if (sort) { P[a] = q[0]; P[a + 1] = q[1]; P[a + 2] = q[2]; P[a + 3] = q[3]; N[a] = q[4]; N[a + 1] = q[5]; N[a + 2] = q[6]; N[a + 3] = q[7]; } C[b] = q[8]; C[b + 1] = q[9]; C[b + 2] = this.clouds[q[10]].flash; } if (sort) { this.g.attributes.iP.needsUpdate = true; this.g.attributes.iN.needsUpdate = true; } this.g.attributes.iC.needsUpdate = true;
  }
}
// Glowing particles in one draw call: fire, embers, sparks. emit(position, velocity, { life, s0, s1, a, hot })
export class Flames {
  constructor(n = 420) {
    this.n = n; this.i = 0; this.q = Array.from({ length: n }, () => ({ t: 1, life: 1, p: V(), v: V(), s0: 1, s1: 1, a: 0, k: 0 })); const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); this.P = new Float32Array(n * 4); this.C = new Float32Array(n * 4); this.aP = new THREE.InstancedBufferAttribute(this.P, 4).setUsage(THREE.DynamicDrawUsage); this.aC = new THREE.InstancedBufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.aP); g.setAttribute('iC', this.aC); g.instanceCount = 0; this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: puffTex() } }, vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 iP,iC;varying vec2 vU;varying vec4 vC;void main(){float a=iC.w*40.;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;vec4 p=viewMatrix*vec4(iP.xyz,1.);p.xy+=q*iP.w;vU=(position.xy+.5)*.49+.005;vC=iC;gl_Position=projectionMatrix*p;\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform sampler2D map;varying vec2 vU;varying vec4 vC;void main(){\n#include <logdepthbuf_fragment>\nvec4 t=texture2D(map,vU);gl_FragColor=vec4(vC.rgb*t.r*(.5+t.g),1.);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  emit(p, v, { life = 1, s0 = 1, s1 = 5, a = 1, drag = .6 } = {}) { const q = this.q[this.i = (this.i + 1) % this.n]; q.p.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.a = a; q.drag = drag; q.r = Math.random(); }
  update(dt) { let n = 0; for (const q of this.q) { if (q.t >= 1) continue; q.t += dt / q.life; if (q.t >= 1) continue; q.v.multiplyScalar(1 - Math.min(.9, q.drag * dt)); q.v.y += dt * 3; q.p.addScaledVector(q.v, dt); const t = q.t, a = n * 4, k = q.a * Math.min(1, t * 10) * (1 - t) ** 1.3; this.P[a] = q.p.x; this.P[a + 1] = q.p.y; this.P[a + 2] = q.p.z; this.P[a + 3] = lerp(q.s0, q.s1, Math.sqrt(t)); this.C[a] = k * 1.1; this.C[a + 1] = k * lerp(.52, .07, Math.min(1, t * 1.6)); this.C[a + 2] = k * lerp(.16, .004, Math.min(1, t * 3)); this.C[a + 3] = q.r; n++; } this.g.instanceCount = n; if (n) { this.aP.needsUpdate = this.aC.needsUpdate = true; } this.mesh.visible = n > 0; }
}
