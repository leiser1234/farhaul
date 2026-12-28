// Deep space backdrop: stars, nebula, sun, a ringed giant, plus the planet or station seen from ship windows.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { V, rng, glowTex, clamp, lerp } from '../core/util.js';
import { planets } from '../data/planets.js';
import { makeGlobe, driftClouds } from './globe.js';
import { makeStation, PORT } from './station.js';
import { Traffic } from './traffic.js';
import { NOSE } from './mothership.js';
// Where the ringed giant hangs in the sky at each stop, or null.
const GIANT = { moon: [-3300, 1500, -5400], ice: [2900, 2300, -5200], station: [4300, 2100, -5600], asteroid: [-3000, 700, -5000] };

const TURN = new THREE.Quaternion(), UPV = V(0, 1, 0);
let nebula;
function bakeNebula() {
  if (nebula) return nebula;
  const sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
     float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
     float b(vec3 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
     void main(){vec3 p=normalize(d);float band=dot(p,normalize(vec3(.35,.8,.45)));float w=b(p*2.2+30.);float m=exp(-pow(band*2.6+(w-.5)*1.3,2.)*2.2);
      float dust=smoothstep(.42,.72,b(p*4.+vec3(w*2.)+60.));float hot=smoothstep(.5,.85,b(p*1.6+90.));
      vec3 c=vec3(.0025,.003,.005)+m*(1.-dust*.85)*mix(vec3(.022,.026,.034),vec3(.07,.04,.028),hot)*pow(b(p*7.+12.),1.2)*2.2;c+=m*hot*vec3(.05,.012,.014)*(1.-dust);
      float s=h(floor(p*420.)+200.);c+=step(.9975-m*.004,s)*vec3(.12,.12,.13)*(.4+m);gl_FragColor=vec4(c,1.);}`,
  })); sc.add(m);
  const rt = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false }), cam = new THREE.CubeCamera(.1, 50, rt); cam.update(engine.renderer, sc); m.geometry.dispose(); m.material.dispose(); return nebula = rt.texture;
}
export const sunDir = p => { const s = p?.sun || { az: .62, el: .42 }; return V(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), -Math.cos(s.az) * Math.cos(s.el)).normalize(); };

export class Sky {
  constructor({ windows = false } = {}) {
    const s = this.scene = new THREE.Scene(); s.background = bakeNebula(); this.camera = new THREE.PerspectiveCamera(60, 1, .1, 20000); this.windows = windows;
    const R = rng(9), n = 5200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u); pos.set([q * Math.cos(a) * 9000, u * 9000, q * Math.sin(a) * 9000], i * 3); const b = .25 + Math.pow(R(), 7) * 5; c.setHSL(R() < .5 ? .08 : .6, R() * .5, .75); col.set([c.r * b, c.g * b, c.b * b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })); this.stars.frustumCulled = false; this.stars.renderOrder = -5; s.add(this.stars);
    this.sun = new THREE.Group(); const sp = (sz, col, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); q.scale.setScalar(sz); this.sun.add(q); return q; };
    sp(3600, new THREE.Color(1, .72, .5), .35); sp(900, new THREE.Color(9, 8, 7), 1); s.add(this.sun);
    this.light = new THREE.DirectionalLight(0xfff4e4, 3.4); s.add(this.light, this.light.target); s.add(new THREE.AmbientLight(0x8fa0c0, .12));
    this.giant = this.makeGiant(); s.add(this.giant); this.body = null; this.zoom = 1;
    if (windows) this.makeWarp(); this.setSun(planets.moon);
  }
  setSun(p) { const d = sunDir(p); if (this.windows) d.set(d.x > 0 ? .8 : -.8, .42, .32).normalize(); this.dir = d; this.sun.position.copy(d).multiplyScalar(8000); this.light.position.copy(d).multiplyScalar(100); if (this.body?.userData.shell) this.body.userData.shell.material.uniforms.s.value.copy(d); this.body?.userData.clouds?.material.uniforms.s.value.copy(d); }
  makeGiant() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=position/900.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <color_fragment>', `float y=vD.y+.012*sin(vD.x*9.+vD.y*30.)+.006*sin(vD.z*23.+vD.y*60.);float b=.5+.5*sin(y*21.+sin(y*47.)*1.3);float b2=.5+.5*sin(y*73.);diffuseColor.rgb=mix(mix(vec3(.55,.36,.24),vec3(.86,.72,.55),b),vec3(.42,.5,.56),smoothstep(.55,.95,abs(y))*.7)*(.86+.14*b2);`); };
    g.add(new THREE.Mesh(new THREE.SphereGeometry(900, 96, 64), m));
    const rg = new THREE.RingGeometry(1180, 2050, 160, 1), rm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float r;void main(){r=(length(position.xy)-1180.)/870.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}', fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying float r;void main(){\n#include <logdepthbuf_fragment>\nfloat a=(.45+.3*sin(r*41.)+.18*sin(r*137.+1.)+.1*sin(r*331.))*smoothstep(0.,.05,r)*smoothstep(1.,.93,r);a*=1.-.9*smoothstep(.03,.0,abs(r-.62));gl_FragColor=vec4(vec3(.74,.6,.46)*.62,clamp(a,0.,.9));}' });
    const ring = new THREE.Mesh(rg, rm); ring.rotation.x = Math.PI / 2; g.add(ring); g.rotation.set(.32, 0, .42); g.position.set(-3300, 1500, -5400); return g;
  }
  makeWarp() {
    const n = 700, R = rng(5), p = new Float32Array(n * 6), c = new Float32Array(n * 6); this.wz = [];
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = 12 + R() * 130, x = Math.cos(a) * r, y = Math.sin(a) * r, k = .3 + R(); p.set([x, y, 0, x, y, 0], i * 6); c.set([0, 0, 0, .8 * k, .9 * k, 1.2 * k], i * 6); this.wz.push(-R() * 900); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.warp = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.warp.frustumCulled = false; this.warp.visible = false; this.scene.add(this.warp); this.warpK = 0;
  }
  // What is outside the ship window. The station is drawn at its true size and distance from the control room.
  setLocation(loc) {
    if (this.body) { this.scene.remove(this.body); this.body.traverse(o => { if (this.loc !== 'station') o.geometry?.dispose(); }); } const p = planets[loc]; this.loc = loc; this.traffic = null;
    if (p?.colors) { this.body = makeGlobe(p, 100); this.home = V(26, -44, -205); this.body.rotation.set(1.05, 0, -.18); this.near = .6; } else { this.body = new THREE.Group(); this.st = makeStation(); this.body.add(this.st); this.traffic = new Traffic(this.body, 4); this.home = V(0, NOSE.y - PORT.y - 25.4, NOSE.z - PORT.z - 6 + 52); this.near = 1; }
    this.setGiant(loc); this.body.position.copy(this.home); this.scene.add(this.body); this.setSun(p || planets.moon);
  }
  setGiant(loc) { const q = GIANT[loc]; this.giant.visible = !!q; this.giantHome = q ? V(...q) : null; if (q) this.giant.position.copy(this.giantHome); }
  // k = 0 at rest, 1 = left far behind. Everything outside slides back past the ship together, near things fastest.
  depart(k) { const e = k * k, h = this.home, st = this.loc === 'station'; if (st) this.body.position.set(h.x, h.y, h.z - k * k * k * 9000); /* backs out of the port */ else this.body.position.set(h.x + e * 480, h.y - e * 70, h.z + e * 340); if (this.giantHome) this.giant.position.set(this.giantHome.x + Math.sign(this.giantHome.x) * e * 5200, this.giantHome.y + e * 900, this.giantHome.z + e * 9000); }
  // k = 0 far ahead, 1 = arrived.
  arrive(k) { this.body.position.copy(this.home).multiplyScalar(lerp(40, 1, k)); if (this.giantHome) { this.giant.position.copy(this.giantHome); this.giant.position.z -= (1 - k) * 9000; } }
  update(dt, t) {
    driftClouds(t);
    if (this.body) { const u = this.body.userData.u; if (this.body.userData.tumble) this.body.rotation.y += dt * this.body.userData.tumble; if (u) u.uT.value = t; else { this.st?.userData.spin(dt, t); this.traffic?.update(dt, t); } }
    if (this.warp) { const w = this.warpK; this.warp.visible = w > .01; if (w > .01) { const a = this.warp.geometry.attributes.position; for (let i = 0; i < this.wz.length; i++) { let z = this.wz[i] + dt * 1100 * w; if (z > 40) z -= 940; this.wz[i] = z; a.setZ(i * 2, z - 190 * w); a.setZ(i * 2 + 1, z); } a.needsUpdate = true; this.warp.material.opacity = clamp(w * 1.4); this.stars.material.opacity = 1 - clamp(w) * .8; } else this.stars.material.opacity = this.fade ?? 1; }
  }
  // yaw: how far this room is turned from the way the ship points.
  sync(cam, yaw = 0) { const c = this.camera, k = this.near ?? .6; c.quaternion.copy(cam.quaternion); c.position.copy(cam.position).multiplyScalar(k); if (yaw) { TURN.setFromAxisAngle(UPV, yaw); c.quaternion.premultiply(TURN); c.position.applyQuaternion(TURN); } if (c.fov !== cam.fov || c.aspect !== cam.aspect) { c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); } if (!this.windows) c.position.set(0, 0, 0); }
}
