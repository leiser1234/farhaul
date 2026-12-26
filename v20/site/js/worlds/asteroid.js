// Ithra: a rock about 400 m across. Walk on the flat top, or step off the edge and fly all the way round it.
import * as THREE from 'three';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { V, rng, clamp, lerp, damp, smooth, glowTex, noise2 } from '../core/util.js';
import { FlightBody } from '../world/flight.js';
import { detailMaps } from '../world/terrain.js';
import { rockGeometry, rockAt, onRock, rockRadius, CORE, TOP, SHAFT, SHAFT_DEEP } from '../models/asteroid.js';
import { makeShip } from '../models/traffic.js';
import { clock, Motes } from './common.js';
const UP = V(0, 1, 0), dirOf = (x, y, z) => V(x, y, z).normalize();
export const WRECK = dirOf(-.22, -1, .42);

// Rock surface: the picture is projected from three sides, so it never stretches on any face.
function rockMat({ glow = false, scale = 1, color = 0xffffff } = {}) {
  const { normT, noiseT } = detailMaps(), m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, envMapIntensity: 0 });
  m.customProgramCacheKey = () => ['rock', glow, scale].join(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNz: { value: noiseT }, uNm: { value: normT }, uClk: clock });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;vO=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG,vO;uniform sampler2D uNz,uNm;uniform float uClk;vec3 tw;float tn(float k){return dot(vec3(texture2D(uNz,vG.zy*k).r,texture2D(uNz,vG.xz*k).r,texture2D(uNz,vG.xy*k).r),tw);}vec3 tb(float k){vec3 x=texture2D(uNm,vG.zy*k).xyz*2.-1.,y=texture2D(uNm,vG.xz*k).xyz*2.-1.,z=texture2D(uNm,vG.xy*k).xyz*2.-1.;return vec3(0.,x.y,x.x)*tw.x+vec3(y.x,0.,-y.y)*tw.y+vec3(z.x,z.y,0.)*tw.z;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gn=normalize(vO);tw=pow(abs(gn),vec3(4.));tw/=tw.x+tw.y+tw.z;float dist=length(vViewPosition),a1=tn(${(.021 * scale).toFixed(4)}),a2=tn(${(.0058 * scale).toFixed(4)}),a3=tn(${(.17 * scale).toFixed(4)});float up=${glow ? 'dot(gn,normalize(vG))' : '.8'};
      vec3 rk=mix(vec3(.075,.066,.06),vec3(.23,.2,.175),a1*.75+a3*.35);rk=mix(rk,vec3(.2,.115,.07),smoothstep(.54,.72,a2)*.65);rk=mix(rk,vec3(.34,.315,.285)*(.75+.5*a3),smoothstep(.86,.985,up)*smoothstep(.3,.62,a2)*.8);diffuseColor.rgb*=rk*(.72+.56*a3);`)
      .replace('#include <normal_fragment_maps>', `{float nr=1.-smoothstep(60.,700.,dist);vec3 b=tb(${(.19 * scale).toFixed(3)})*nr*1.0+tb(${(.031 * scale).toFixed(4)})*.75;normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz*.72);}`)
      .replace('#include <emissivemap_fragment>', glow ? `#include <emissivemap_fragment>
      {vec3 d=normalize(vG);float sh=acos(clamp(dot(d,vec3(${SHAFT.x.toFixed(4)},${SHAFT.y.toFixed(4)},${SHAFT.z.toFixed(4)})),-1.,1.));float v=abs(tn(.047)-.5),w=abs(tn(.013)-.5);float in1=smoothstep(.2,.04,sh);float vein=smoothstep(.028,.0,v)*in1+smoothstep(.006,.0,w)*.3*(1.-in1)*smoothstep(.56,.7,tn(.0083));vec3 hue=.5+.5*cos(vec3(0.,2.1,4.2)+dot(vG,vec3(.05,.04,.06))+uClk*.35);totalEmissiveRadiance+=hue*vein*(.7+.6*in1);}` : '#include <emissivemap_fragment>');
  }; return m;
}
const chunk = (seed, n = 3) => { const g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + noise2(v.x * 1.4 + seed, v.y * 1.4 + v.z * 1.9) * .36 + noise2(v.x * 3.3 + v.z * 2, v.y * 3.1 + seed) * .13); p.setXYZ(i, v.x, v.y * .8, v.z); } g.computeVertexNormals(); return g; };

export function build(world, T, P) {
  const g = new THREE.Group(), R = rng(31), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), solid = [], randDir = () => { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u); return V(q * Math.cos(a), u, q * Math.sin(a)); };
  const rock = new THREE.Mesh(rockGeometry(150), rockMat({ glow: true })); rock.position.copy(CORE); rock.castShadow = rock.receiveShadow = true; rock.frustumCulled = false; g.add(rock);
  const isTop = d => d.y > .7 && TOP * Math.hypot(d.x, d.z) / d.y < 26, inShaft = d => d.dot(SHAFT) > .984;
  // boulders you can bump into, then loose stones: many small, few large
  const bs = []; for (let i = 0; bs.length < 130 && i < 900; i++) { const d = randDir(), r = 1.1 + R() ** 2.6 * 8.5; if (isTop(d) || inShaft(d) || d.dot(WRECK) > .955 || P.sites.some(s => s.dir && d.dot(dirOf(...s.dir)) > .988)) continue; const p = onRock(d, r * .22); if (Math.hypot(p.x, p.z) < 26 + r && p.y > -40) continue; if (P.sites.some(s => !s.dir && Math.hypot(p.x - s.x, p.z - s.z) < s.spread + r && p.y > -30)) continue; bs.push({ p, r }); solid.push({ x: p.x, y: p.y, z: p.z, r: r * .93 }); if (p.y > -24) T.solid.push({ x: p.x, y: p.y, z: p.z, r: r * .93 }); }
  [0, 1].forEach(k => { const l = bs.filter((_, i) => i % 2 === k), im = new THREE.InstancedMesh(chunk(k * 7 + 2, 5), rockMat({ scale: 5 }), l.length); l.forEach(({ p, r }, i) => im.setMatrixAt(i, M.compose(p, Q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), V(r, r * (.8 + R() * .3), r)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); });
  [0, 1, 2].forEach(k => { const n = 2600, im = new THREE.InstancedMesh(chunk(k * 5 + 11, 1), rockMat({ scale: 9 }), n); for (let i = 0; i < n; i++) { const d = i < 900 ? dirOf((R() - .5) * 1.5, 1, (R() - .5) * 1.5) : randDir(), r = .05 + R() ** 6 * .85, p = onRock(d, r * .2); im.setMatrixAt(i, M.compose(p, Q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, 0)), V(r, r * (.6 + R() * .5), r * (.8 + R() * .5)))); } im.receiveShadow = true; im.castShadow = k === 0; im.frustumCulled = false; g.add(im); });
  // broken pieces circling the rock. The ring faces the mothership, so the way in is always open
  const ring = new THREE.Group(), axis = V(...P.orbit).sub(CORE).normalize(); ring.position.copy(CORE); ring.quaternion.setFromUnitVectors(UP, axis); g.add(ring); const swarm = new THREE.Group(); ring.add(swarm); [0, 1].forEach(k => { const n = 210, im = new THREE.InstancedMesh(chunk(k * 3 + 30, 3), rockMat({ scale: 4 }), n); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = 380 + R() ** 1.5 * 520, r = .6 + R() ** 4 * 15; im.setMatrixAt(i, M.compose(V(Math.cos(a) * d, (R() - .5) * (40 + d * .16), Math.sin(a) * d), Q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), V(r, r * .8, r * (.8 + R() * .5)))); } im.frustumCulled = false; swarm.add(im); });
  const moonlet = new THREE.Mesh(chunk(77, 14), rockMat({ scale: 1.6 })); moonlet.scale.set(34, 30, 41); moonlet.position.set(430, 10, 120); swarm.add(moonlet);
  // an old hauler that hit the dark side long ago
  const wp = onRock(WRECK, 0), wn = rockAt(wp, V()).n, wreck = makeShip('hauler', 5), k = 74 / wreck.userData.len; wreck.scale.setScalar(k); wreck.userData.jets?.forEach(j => { j.visible = false; }); const along = V(1, 0, .3).addScaledVector(wn, -V(1, 0, .3).dot(wn)).normalize().multiplyScalar(.86).addScaledVector(wn, -.5).normalize(); wreck.quaternion.setFromUnitVectors(V(0, 0, -1), along); wreck.position.copy(wp).addScaledVector(wn, 13).addScaledVector(along, -10); wreck.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(wreck);
  for (let i = -4; i < 4; i++) { const p = wreck.position.clone().addScaledVector(along, i * 8.4); solid.push({ x: p.x, y: p.y, z: p.z, r: 7.4 }); }
  const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 2.6, 6), new THREE.MeshStandardMaterial({ roughness: .6, metalness: .3, envMapIntensity: 0 }), 26), cr = Array.from({ length: 26 }, (_, i) => { crates.setColorAt(i, new THREE.Color([0x8a5a22, 0x3f4a6a, 0x6a6a66, 0x7a2f22][i % 4])); return { p: wreck.position.clone().addScaledVector(wn, 6 + R() * 26).add(randDir().multiplyScalar(8 + R() * 30)), a: randDir(), r: R() * 6, v: (R() - .5) * .22, s: .35 + R() * .6 }; }); crates.frustumCulled = false; crates.castShadow = true; g.add(crates);
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff4a28, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); beacon.scale.setScalar(16); beacon.position.copy(wreck.position).addScaledVector(wn, 13); g.add(beacon);
  // three lights: a lamp on the robot, the pit, the wreck
  const suit = new THREE.PointLight(0xfff0dc, 0, 60, 1.35), pit = new THREE.PointLight(0xffffff, 0, 95, 1.2), red = new THREE.PointLight(0xff4a28, 0, 80, 1.3); pit.position.copy(onRock(SHAFT, 14)); red.position.copy(beacon.position); g.add(suit, pit, red);
  const dust = new Motes(world.scene, { n: 420, box: 60, size: .022, color: 0xd8d2c8, vel: [.05, .02, -.04], wob: .3, alpha: .55 });
  const hum = { t: 0 };
  // ---- jets: the same idea as swimming, with the rock as the thing you must not go through ----
  const body = new FlightBody({ max: 9, accel: 7, turn: 1.5, lag: 5 }), hit = V(), was = V(); let ground = 99, air = 0;
  const jets = {
    on: false, body, speed: 0, hello: () => `Jets on. Fly where you look. Hold ${input.label('run')} to go faster.`, exitLabel: 'Put your feet down', rise: 'Rise',
    // boots let go when the ground gets steep, or when you jump high enough
    wants(w) { const p = w.walker.pos, h = T.height(p.x, p.z), s = world.body.pos; if (Math.hypot(p.x - s.x, p.z - s.z) < 12 && p.y - h < 4) return false; return Math.hypot(p.x, p.z) > 104 || T.normal(p.x, p.z, hit).y < .72 || p.y - h > 1.5; },
    enter(w) { this.on = true; body.pos.copy(w.walker.pos); body.pos.y += 1.1; body.vel.copy(w.walker.vel); body.vel.y = Math.max(body.vel.y, 1.2); body.yaw = w.walker.yaw; body.pitch = clamp(w.walker.pitch, -.6, .6); body.wx = body.wy = 0; audio.hiss(.9, .22, 2600, 500); input.rumble(.4, 140); },
    // keep a ball of radius r outside the rock, its boulders and the parked ship
    limit(p, r) { for (let i = 0; i < 4; i++) { const s = rockAt(p, hit); ground = s.d; if (s.d >= r) break; p.addScaledVector(s.n, r - s.d + .01); } for (const s of solid) { const dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, d = Math.hypot(dx, dy, dz), m = s.r + r; if (d < m && d > .01) { p.x += dx / d * (m - d); p.y += dy / d * (m - d); p.z += dz / d * (m - d); } } if (p.y > -2) world.surface.hull(p); const far = p.distanceTo(CORE); if (far > 360) p.sub(CORE).multiplyScalar(360 / far).add(CORE); },
    step(dt, cmd, fast, full) { const low = world.surface.flat; body.fly(dt, cmd, { max: low ? 5 : fast ? 24 : 9.5, accel: fast ? 15 : 8, side: .8 }); was.copy(body.pos); this.limit(body.pos, .95); const push = body.pos.clone().sub(was); if (push.lengthSq() > 1e-6) { push.normalize(); const v = body.vel.dot(push); if (v < 0) { body.vel.addScaledVector(push, -v * 1.05); if (v < -7) { audio.sfx('thud'); input.rumble(.6, 120); } } } this.speed = body.vel.length();
      const k = clamp(body.push.length()); audio.level('engine', k * .1, 1100); if (k > .12 && Math.random() < k) for (const s of [-1, 1]) world.sparks.emit(body.pos.clone().add(V(s * .22, -.1, .35).applyQuaternion(body.q)), body.vel.clone().addScaledVector(body.acc, -.35), { color: 0xaed4ff, life: .3, s0: .1, s1: .42, a: .42 }); },
    exit() { const p = body.pos, h = T.height(p.x, p.z); return h > -14 && Math.hypot(p.x, p.z) < 98 && T.normal(p.x, p.z, hit).y > .82 && p.y - h > -1 && p.y - .98 - h < 2.6 ? { h } : null; },
    leave(w, e) { this.on = false; const p = body.pos; w.walker.place(p.x, T.height(p.x, p.z), p.z, body.yaw); audio.sfx('step'); audio.level('engine', 0); input.rumble(.3, 90); },
    stat: () => ({ k: 'Above the rock', v: `${Math.max(0, Math.round(ground))} m` }),
  };
  const axisT = V(.34, .9, .28).normalize(), sun0 = world.dirSun ? null : null; let base = null, spin = 0;
  return {
    group: g, extra: [dust.p], swim: jets, bed: () => 0,
    // minerals sit on whichever face their site points to
    minerals(nodes) { P.sites.forEach((s, i) => { if (!s.dir) return; const c = dirOf(...s.dir), a = V(0, 1, 0).cross(c).normalize(), b = c.clone().cross(a), pitted = !!s.pit; nodes.filter(n => n.site === i).forEach((n, j, l) => { let d; for (let t = 0; t < 30; t++) { const an = pitted ? j * 2.4 : R() * 6.283, r = pitted ? (.012 + .072 * Math.sqrt(j / l.length)) : Math.sqrt(R()) * s.spread / 190; d = c.clone().addScaledVector(a, Math.cos(an) * r).addScaledVector(b, Math.sin(an) * r).normalize(); const p = onRock(d); if (!solid.some(q => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < q.r + 1.2)) break; } const p = onRock(d, -.05), nn = rockAt(p, V()).n; n.g.position.copy(p); n.g.quaternion.setFromUnitVectors(UP, nn).multiply(q2.setFromAxisAngle(UP, R() * 6)); n.x = p.x; n.z = p.z; }); }); },
    floor: (x, z) => Math.max(T.height(x, z), -34), roof: () => 0, noLand: 'Land on the flat top, near the beacon.',
    canLand: (x, z) => Math.hypot(x, z) < 62 && T.normal(x, z, hit).y > .93 && !T.solid.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 8.5), resolve() { },
    cam(p, from) { for (let i = 0; i < 3; i++) { const s = rockAt(p, hit); if (s.d < .35) p.addScaledVector(s.n, .36 - s.d); } },
    update(dt, t, w) {
      swarm.rotation.y += dt * .006; const on = w.mode === 'foot', p = w.walker.pos, c = w.camera.position; dust.visible = on; if (on) dust.update(w.camera);
      // the whole rock tumbles, so the sun and stars wheel past while you work
      if (!base) base = w.dirSun.clone(); spin += dt * .0085; Q.setFromAxisAngle(axisT, spin); w.dirSun.copy(base).applyQuaternion(Q); w.sky.scene.quaternion.copy(Q); w.sky.scene.backgroundRotation.setFromQuaternion(Q);
      const b = jets.on ? body.pos : p, f = jets.on ? V(0, 1, -3.2).applyQuaternion(body.q) : V(-Math.sin(w.walker.yaw) * 3, 2.3, -Math.cos(w.walker.yaw) * 3); suit.position.copy(b).add(f); const dark = on ? 1 - .7 * smooth(-.1, .35, rockAt(b, hit).n.dot(w.dirSun)) : 0; suit.intensity = damp(suit.intensity, dark * 46, 3, dt);
      cr.forEach((q, i) => crates.setMatrixAt(i, M.compose(q.p, q2.setFromAxisAngle(q.a, q.r + t * q.v), V(q.s, q.s, q.s)))); crates.instanceMatrix.needsUpdate = true;
      const hue = t * .13; pit.color.setHSL(hue % 1, .75, .6); const near = c.distanceTo(CORE) < 900; pit.intensity = near ? 75 : 0; const fl = Math.sin(t * 2.1) > .55 ? 1 : .06; red.intensity = near ? fl * 95 : 0; beacon.material.opacity = fl;
      if (jets.on && !on) jets.on = false;
    },
  };
}
