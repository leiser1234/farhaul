// Solvane: dazzling ivory-and-turquoise tidal salt flats with a rolling caustic brine tide, destructible salt-crust domes, hexagonal salt spires and a towering Salt Cathedral.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { ui } from '../core/ui.js';
import { state, save } from '../core/state.js';
import { V, rng, clamp, lerp, damp, smooth, angDelta, noise2, canvasTex, glowTex, Puffs } from '../core/util.js';
import { clock, merge, sway, strip, tube, swimMat, Motes, Cover, Solids, hash2 } from './common.js';

// Rolling caustic brine tide: 44 s period, swings from -3.30 m (all basins dry) to -0.40 m (basins flooded ~2 m, landing zone at 0.0 m stays dry).
const TIDE_MID = -1.85, TIDE_AMP = 1.45, TIDE_W = 0.1428;
const tideAt = t => TIDE_MID + TIDE_AMP * Math.sin(t * TIDE_W);
// Seconds until the deep basins next dry out or flood (they are dry below -2.45 m).
const DRY = Math.asin((-2.45 - TIDE_MID) / TIDE_AMP), LAP = Math.PI * 2;
const tideInfo = t => { const a = ((t * TIDE_W) % LAP + LAP) % LAP, from = Math.PI - DRY, to = LAP + DRY, dry = a > from && a < to; return { dry, left: Math.ceil((((dry ? to : from) - a + LAP) % LAP) / TIDE_W) }; };

// Shared geometry constants matching solvaneHeight() in data/planets.js
const CATHEDRAL = { x: 195, z: -270, h: 58, r: 15 };
const BASINS = [
  { x: 84, z: -38, r: 28, site: 0, dome: false },
  { x: -128, z: -74, r: 34, site: 1, dome: true },
  { x: 32, z: -185, r: 36, site: 2, dome: true },
  { x: -78, z: 212, r: 38, site: 3, dome: true },
];
const ISLANDS = [
  [-105, -62], [18, -160], [-64, 186], [-96, 198], [62, -26], [-148, -90], [50, -168], [-58, 224],
];

export const paint = {
  color: `float slope=1.-vNy;
   float tide=${TIDE_MID.toFixed(2)}+${TIDE_AMP.toFixed(2)}*sin(uClk*${TIDE_W.toFixed(4)});
   vec2 hp=vG.xz*.28;
   float hex=abs(sin(hp.x)*sin(hp.x*.5+hp.y*.866)*sin(hp.x*.5-hp.y*.866));
   float crack=smoothstep(.16,.02,hex)*(1.-smoothstep(24.,120.,dist));
   vec3 salt=mix(vec3(.78,.86,.85),vec3(.95,.96,.92),n1*.7+n3*.3);
   salt=mix(salt,vec3(.52,.72,.73),crack*.45);
   vec3 basinBed=mix(vec3(.24,.52,.52),vec3(.48,.76,.74),n3);
   vec3 mesa=mix(vec3(.62,.68,.66),vec3(.88,.84,.76),n2*.6+n1*.4);
   float inBasin=smoothstep(-.2,-1.3,H);
   col=mix(salt,basinBed,inBasin);
   col=mix(col,mesa,smoothstep(.18,.42,slope));
   float wet=smoothstep(tide+.55,tide-.05,H);
   float foam=smoothstep(.26,.0,abs(H-tide))*smoothstep(-3.4,-.2,H);
   col=mix(col,col*vec3(.52,.82,.84),wet*.72);
   col=mix(col,vec3(.94,1.,.98),foam*.85);
   gRough=mix(mix(.82,.55,crack),.14,wet);
   gEm=vec3(.04,.38,.36)*wet*smoothstep(tide+.15,tide-.45,H)*.45;`,
};

function makeTextures() {
  const saltCrust = canvasTex(256, 256, (g, w, h) => {
    const R = rng(201); g.fillStyle = '#e8f4f0'; g.fillRect(0, 0, w, h);
    // Horizontal evaporite strata bands
    for (let y = 0; y < h; y += 4) {
      const v = R();
      g.fillStyle = v < .45 ? `rgba(120,196,194,${.08 + R() * .16})` : v < .78 ? `rgba(255,252,240,${.14 + R() * .2})` : `rgba(218,205,172,${.1 + R() * .14})`;
      g.fillRect(0, y, w, 2 + R() * 5);
    }
    // Fine vertical crystalline striations
    for (let i = 0; i < 160; i++) {
      const x = R() * w;
      g.strokeStyle = R() < .5 ? 'rgba(255,255,255,.32)' : 'rgba(65,152,155,.18)';
      g.lineWidth = 1 + R() * 1.4;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - .5) * 4, h); g.stroke();
    }
  }, { repeat: [2, 2] });

  const domeTex = canvasTex(256, 256, (g, w, h) => {
    const R = rng(202); g.fillStyle = '#c8ebe6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = R() < .5 ? 'rgba(255,255,255,.45)' : 'rgba(60,180,175,.35)';
      g.lineWidth = 1.5 + R() * 2.5;
      const x = R() * w, y = R() * h, r = 10 + R() * 28;
      g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = k * 1.0472; k ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.stroke();
    }
  }, { repeat: [3, 2] });

  const creatureSkin = (base, glow, seed) => {
    const R = rng(seed), dots = Array.from({ length: 75 }, () => [R() * 256, R() * 256, 2 + R() * R() * 8]);
    const mk = (bg, fg) => canvasTex(256, 256, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg;
      for (const [x, y, r] of dots) { g.beginPath(); g.ellipse(x, y, r * 1.6, r * .9, 0, 0, 6.283); g.fill(); }
    }, { repeat: [1, 1] });
    return new THREE.MeshStandardMaterial({ map: mk(base, glow), emissiveMap: mk('#000', glow), emissive: 0xffffff, emissiveIntensity: .65, roughness: .38, envMapIntensity: .2 });
  };

  return { saltCrust, domeTex, creatureSkin };
}

// Landmark: 58 m hollowed Salt Cathedral Spire cluster with flying buttress arches
function makeSaltCathedral(x, y, z, mats) {
  const g = new THREE.Group(); g.position.set(x, y - 2, z);
  const parts = [];
  // Central hollow spire ring (6 soaring angled crystal shafts)
  for (let i = 0; i < 6; i++) {
    const a = i * 1.0472, h = 44 + (i % 2) * 14, r0 = 3.2, r1 = .9;
    const shaft = new THREE.CylinderGeometry(r1, r0, h, 6).toNonIndexed();
    shaft.translate(0, h / 2, 0); shaft.rotateZ(.12); shaft.rotateY(a);
    shaft.translate(Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5);
    parts.push(shaft);
    // Outer flying buttress prism
    const but = new THREE.CylinderGeometry(.9, 2.4, h * .58, 6).toNonIndexed();
    but.translate(0, h * .29, 0); but.rotateZ(-.22); but.rotateY(a + .52);
    but.translate(Math.cos(a + .52) * 14.2, 0, Math.sin(a + .52) * 14.2);
    parts.push(but);
  }
  // Central pinnacle needle reaching 58 m
  const spire = new THREE.CylinderGeometry(.5, 4.4, 58, 6).toNonIndexed(); spire.translate(0, 29, 0); parts.push(spire);
  const mesh = new THREE.Mesh(merge(parts), mats.spire); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.35, 1.35, 1.25), blending: THREE.AdditiveBlending, transparent: true, opacity: .42, depthWrite: false, fog: false }));
  glow.position.y = 32; glow.scale.setScalar(46); g.add(glow);
  return { g, glow };
}

// Destructible translucent Salt-Crust Dome enclosing a basin's Halion crystals
function makeSaltDome(x, y, z, r, mats) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const domeG = new THREE.IcosahedronGeometry(r, 2);
  {
    const p = domeG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const flatY = vy < 0 ? vy * .15 : vy * .58;
      const n = 1 + .08 * Math.sin(vx * .9 + vz * .7);
      p.setXYZ(i, vx * n, flatY, vz * n);
    }
    domeG.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(domeG, mats.dome); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  // Broken crystal rim shards shown once the dome is blasted open
  const shards = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.283 + (i % 3) * .12, q = new THREE.ConeGeometry(.75 + (i % 3) * .35, 1.4 + (i % 4) * .5, 5).toNonIndexed();
    q.rotateZ((i % 2 ? 1 : -1) * .45); q.rotateY(a); q.translate(Math.cos(a) * (r * .95), .55, Math.sin(a) * (r * .95));
    shards.push(q);
  }
  const rubble = new THREE.Mesh(merge(shards), mats.rubble); rubble.visible = false; rubble.castShadow = true; g.add(rubble);
  return { g, mesh, rubble };
}

// Creature 1: Brine Strider (6.5 - 8.5 m stilt-legged tidal wader)
function makeBrineStrider(seed, skinFn) {
  const g = new THREE.Group();
  const bodyM = skinFn(seed % 2 ? '#e4f0ec' : '#cde4e8', seed % 2 ? '#42f0d4' : '#ffe07a', seed + 30);
  const legM = new THREE.MeshStandardMaterial({ color: 0x3b5862, roughness: .5 });
  const sailM = new THREE.MeshStandardMaterial({ color: 0x6ef5de, emissive: 0x26bfa8, emissiveIntensity: .6, transparent: true, opacity: .78, side: THREE.DoubleSide, roughness: .3 });

  const body = new THREE.Group(); body.position.y = 4.6; g.add(body);
  const torso = new THREE.Mesh(tube([[0, 0, 1.8], [0, .25, .6], [0, .3, -.7], [0, .1, -1.7]], [.14, .65, .72, .22], { seg: 16, rad: 10 }), bodyM);
  torso.castShadow = true; body.add(torso);
  // Translucent dorsal fin sail
  const sail = new THREE.Mesh(strip(2.6, .95, .18, { seg: 6, tilt: .35, bend: -.3, roll: 1.57 }), sailM);
  sail.position.set(0, .55, -1.1); body.add(sail);
  // Neck & filter-beak head
  const neck = new THREE.Group(); neck.position.set(0, .15, -1.5); body.add(neck);
  const neckM = new THREE.Mesh(tube([[0, 0, 0], [0, .85, -.55], [0, 1.55, -.95], [0, 1.35, -1.45]], [.22, .14, .12, .06], { seg: 12, rad: 8 }), bodyM);
  neckM.castShadow = true; neck.add(neckM);

  // Four ultra-tall stilt legs (4.6 m tall so body stays cleanly above high tide!)
  const legs = [[-1, -.85], [1, -.85], [-1, .85], [1, .85]].map(([s, z], i) => {
    const hip = new THREE.Group(); hip.position.set(s * .45, 4.5, z); g.add(hip);
    const upper = new THREE.Mesh(tube([[0, 0, 0], [s * .22, -2.2, .1], [s * .14, -4.55, 0]], [.13, .075, .045], { seg: 10, rad: 7 }), legM);
    upper.castShadow = true; hip.add(upper);
    return { hip, p: [0, .5, .75, .25][i] * 6.283 };
  });
  let ph = seed * 1.4;
  g.userData = {
    step(dt, v) {
      ph += dt * (v * .85 + .01);
      const A = clamp(v / 2.6) * .28;
      for (const l of legs) l.hip.rotation.x = Math.sin(ph + l.p) * A;
      body.position.y = 4.6 + Math.abs(Math.sin(ph)) * A * .22;
      neck.rotation.x = Math.sin(clock.value * .5 + seed) * .16 + (v < .2 ? -.42 : 0);
    },
  };
  return g;
}

// Creature 2: Salt-Skimmer (2.8 - 4.2 m prism-winged coastal flyer)
function makeSkimmer(seed, skinFn) {
  const g = new THREE.Group();
  const m = swimMat(skinFn('#d8f2ee', seed % 2 ? '#ffe478' : '#58ffe8', seed + 70), { amp: .24, freq: +(2.1 + (seed % 4) * .2).toFixed(2), wave: .55, axis: 'y', wing: 1.6, len: 3.6 });
  m.side = THREE.DoubleSide;
  const W = 16, H = 6, P = [], U = [], I = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const u = i / W * 2 - 1, v = j / H, chord = 1.15 * (1 - Math.abs(u) * .82) + .12;
    P.push(u * 1.85, .12 * (1 - u * u) * Math.sin(v * Math.PI), lerp(-chord * .65, chord * .65, v) + Math.abs(u) * .65);
    U.push(i / W, v);
    if (i < W && j < H) { const o = j * (W + 1) + i; I.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2); }
  }
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  wing.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  wing.setIndex(I); wing.computeVertexNormals();
  g.add(new THREE.Mesh(wing, m));
  g.add(new THREE.Mesh(tube([[0, .02, -1.2], [0, .06, -.2], [0, .03, .9], [0, 0, 1.9]], [.05, .14, .08, .015], { seg: 10, rad: 6 }), m));
  return g;
}

export function build(world, T, P) {
  const g = new THREE.Group(), R = rng(73), H = (x, z) => T.height(x, z), solid = new Solids(14);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(), UP = V(0, 1, 0), drop = r2 => T.drop(r2);
  const tx = makeTextures();

  const mats = {
    spire: new THREE.MeshStandardMaterial({ map: tx.saltCrust, color: 0xe6f6f2, emissive: 0x164a4c, emissiveIntensity: .28, roughness: .42, metalness: .08, envMapIntensity: .3 }),
    dome: new THREE.MeshStandardMaterial({ map: tx.domeTex, color: 0xdcf8f2, emissive: 0x268880, emissiveIntensity: .38, roughness: .22, transparent: true, opacity: .82, flatShading: true, envMapIntensity: .25 }),
    rubble: new THREE.MeshStandardMaterial({ map: tx.saltCrust, color: 0xdaf2ee, roughness: .55, flatShading: true }),
    hex: new THREE.MeshStandardMaterial({ map: tx.saltCrust, color: 0xd8eae6, roughness: .58, envMapIntensity: .25 }),
  };

  // ---- 1. Great Salt Cathedral landmark (58 m tall) ----
  const cathedral = makeSaltCathedral(CATHEDRAL.x, H(CATHEDRAL.x, CATHEDRAL.z), CATHEDRAL.z, mats);
  g.add(cathedral.g);
  solid.add(CATHEDRAL.x, CATHEDRAL.z, CATHEDRAL.r, CATHEDRAL.h);

  // ---- 2. Animated Caustic Brine Tide Plane (curved to planet surface, fades cleanly past 340 m) ----
  const brineG = new THREE.PlaneGeometry(820, 820, 110, 110); brineG.rotateX(-Math.PI / 2);
  {
    const p = brineG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, -drop(x * x + z * z));
    }
  }
  const brineMat = new THREE.ShaderMaterial({
    uniforms: { uClk: clock, uTide: { value: TIDE_MID }, uNz: T.u.uNz },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uClk,uTide;varying vec3 vW;varying float vR;
void main(){
  vec3 pos=position;
  float rip=sin(pos.x*.18+uClk*1.4)*cos(pos.z*.16-uClk*1.1)*.045;
  pos.y+=uTide+rip;
  vec4 wp=modelMatrix*vec4(pos,1.);vW=wp.xyz;vR=length(pos.xz);
  gl_Position=projectionMatrix*viewMatrix*wp;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uClk;uniform sampler2D uNz;varying vec3 vW;varying float vR;
void main(){
#include <logdepthbuf_fragment>
  vec2 a=vW.xz*.022;
  float n1=texture2D(uNz,a+vec2(uClk*.012,-uClk*.009)).r;
  float n2=texture2D(uNz,a*1.9-vec2(uClk*.008,uClk*.014)).r;
  float caustic=smoothstep(.16,.0,abs(n1-n2));
  vec3 col=mix(vec3(.07,.54,.58),vec3(.24,.88,.82),n1*.7+n2*.3)+vec3(.55,1.,.94)*caustic*.45;
  vec3 vd=cameraPosition-vW;float dl=max(length(vd),.001);
  float fr=pow(1.-clamp(abs(vd.y/dl),0.,1.),3.);
  col=mix(col,vec3(.84,.96,.95),fr*.55);
  float rim=1.-smoothstep(310.,405.,vR);
  gl_FragColor=vec4(col,(.66+fr*.28)*rim);
}`,
  });
  const brine = new THREE.Mesh(brineG, brineMat); brine.renderOrder = 2; g.add(brine);

  // ---- 3. Destructible Salt-Crust Domes at Sites 1, 2, 3 ----
  const domes = BASINS.filter(b => b.dome).map(b => {
    const r = 7.6, y = H(b.x, b.z);
    const d = makeSaltDome(b.x, y, b.z, r, mats);
    g.add(d.g);
    return { x: b.x, z: b.z, y, r, site: b.site, intact: true, ...d };
  });

  // ---- 4. Hero Salt Island Refuge Beacons (8 sculpted dry crystal spires beside the basins) ----
  const islandParts = [];
  for (const [ix, iz] of ISLANDS) {
    const iy = H(ix, iz);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + (ix * .1), d = k ? 2.2 : 0, h = k ? 4.2 + (k % 3) * 1.8 : 9.2;
      const q = new THREE.CylinderGeometry(.35, 1.15, h, 6).toNonIndexed();
      q.translate(ix + Math.cos(a) * d, iy + h / 2 - .4, iz + Math.sin(a) * d);
      islandParts.push(q);
    }
    solid.add(ix, iz, 2.3, 9.2);
  }
  const islandMesh = new THREE.Mesh(merge(islandParts), mats.spire);
  islandMesh.castShadow = islandMesh.receiveShadow = true; g.add(islandMesh);

  // ---- 5. Hexagonal Evaporite Column Clusters (36 sunflower-spiral clusters, ~420 columns) ----
  const inAnyBasin = (x, z, pad = 6) => BASINS.some(b => Math.hypot(x - b.x, z - b.z) < b.r + pad);
  const colG = new THREE.CylinderGeometry(.56, .62, 1, 6); colG.translate(0, .5, 0);
  const cols = [];
  for (let k = 0; k < 36; k++) {
    let cx, cz, tries = 0;
    do {
      const a = R() * 6.283, d = 52 + R() * 238; cx = Math.cos(a) * d; cz = Math.sin(a) * d;
    } while ((inAnyBasin(cx, cz, 8) || Math.hypot(cx - CATHEDRAL.x, cz - CATHEDRAL.z) < 30 || !solid.free(cx, cz, 4.5)) && ++tries < 22);
    if (tries >= 22) continue;
    const n = 8 + Math.floor(R() * 9), hMax = 2.4 + R() * R() * 8.2;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = Math.sqrt(i) * .82, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (inAnyBasin(x, z, 2)) continue;
      const h = Math.max(.8, hMax * (1 - d / (Math.sqrt(n) * 1.08)) * (.8 + R() * .4));
      cols.push([x, z, h, R()]);
    }
    solid.add(cx, cz, Math.sqrt(n) * .78, hMax);
  }
  const colI = new THREE.InstancedMesh(colG, mats.hex, cols.length);
  cols.forEach(([x, z, h, tint], i) => {
    colI.setMatrixAt(i, M.compose(V(x, H(x, z) - .35, z), Q.setFromAxisAngle(UP, (i % 6) * .52), V(1, h, 1)));
    colI.setColorAt(i, C.setHSL(.48 + tint * .06, .18 + tint * .14, .76 + tint * .18));
  });
  colI.castShadow = colI.receiveShadow = true; colI.frustumCulled = false; g.add(colI);

  // Distant Salt Pinnacles (360 lightweight spires, 310 - 1,400 m)
  const NFAR = 360, farG = new THREE.CylinderGeometry(.8, 3.2, 26, 6); farG.translate(0, 12.5, 0);
  const farI = new THREE.InstancedMesh(farG, mats.hex, NFAR);
  for (let i = 0; i < NFAR; i++) {
    const a = R() * 6.283, d = 315 + Math.pow(R(), .75) * 1085, x = Math.cos(a) * d, z = Math.sin(a) * d, s = .7 + R() * 1.1;
    farI.setMatrixAt(i, M.compose(V(x, H(x, z) - 1, z), Q.setFromAxisAngle(UP, R() * 6.28), V(s, s * (.8 + R() * .7), s)));
  }
  farI.frustumCulled = false; g.add(farI);

  // ---- 6. Three Cover Ground-Detail Layers (clear of parked ship) ----
  const shipPos = () => world.body.pos;
  const shipClear = (x, z, d) => Math.hypot(x - shipPos().x, z - shipPos().z) > d || (world.mode !== 'foot' && world.mode !== 'landed');

  // 6a. Faceted Salt-Crystal Fans (0.7 - 1.4 m)
  const cryG = merge([0, 1, 2].map(i => { const q = new THREE.ConeGeometry(.18, 1.05 - i * .2, 5).toNonIndexed(); q.translate(0, .48, 0); q.rotateZ((i - 1) * .45); q.rotateY(i * 2.1); return q; }));
  const cryM = new THREE.MeshStandardMaterial({ color: 0xe6faf6, emissive: 0x267e7c, emissiveIntensity: .25, roughness: .22, flatShading: true, envMapIntensity: .25 });
  const crystals = new Cover(g, {
    cell: 3.4, radius: 50, max: 600, seed: 13,
    parts: [{ geo: cryG, mat: cryM, shadow: true }],
    place: (x, z, r) => {
      const h = H(x, z);
      if (Math.hypot(x, z) < 22 || h < -.1 || noise2(x / 28 + 12, z / 28) < .12 || !shipClear(x, z, 9) || !solid.free(x, z, 1)) return null;
      return { y: h - .08, s: .65 + hash2(x * 7, z * 7) * .75, tint: [.85 + r * .15, .95, .95] };
    },
  });

  // 6b. Brine-Rim Halophyte Reeds (0.45 m, band around basin shorelines)
  const reedG = merge([0, 1, 2, 3, 4].map(i => strip(.56, .08, .015, { seg: 3, tilt: 1.25, bend: -.75, yaw: i * 1.257 })));
  const reedM = sway(new THREE.MeshStandardMaterial({ color: 0x62b8a8, emissive: 0x285a52, emissiveIntensity: .25, side: THREE.DoubleSide, roughness: .75, envMapIntensity: 0 }), .09, 2.0);
  const reeds = new Cover(g, {
    cell: 1.7, radius: 36, max: 1400, seed: 29,
    parts: [{ geo: reedG, mat: reedM }],
    place: (x, z, r) => {
      const h = H(x, z);
      if (Math.hypot(x, z) < 20 || h < -1.5 || h > 1.2 || noise2(x / 18 + 40, z / 18) < -.05 || !shipClear(x, z, 8.5)) return null;
      return { y: h - .02, s: .6 + hash2(x * 5, z * 5) * .7, tint: [.8 + r * .3, .95, .75 + r * .2] };
    },
  });

  // 6c. Tiny Hexagonal Salt Plates (0.12 m)
  const plateG = new THREE.CylinderGeometry(.16, .18, .08, 6).toNonIndexed();
  const plateM = new THREE.MeshStandardMaterial({ color: 0xf0faf8, roughness: .35, envMapIntensity: .2 });
  const plates = new Cover(g, {
    cell: 1.5, radius: 28, max: 1200, seed: 41,
    parts: [{ geo: plateG, mat: plateM }],
    place: (x, z, r) => {
      if (noise2(x / 14 + 80, z / 14) < 0 || !shipClear(x, z, 8.5)) return null;
      return { y: H(x, z) + .01, s: .55 + hash2(x * 9, z * 9) * .95 };
    },
  });

  // ---- 7. Air Particles & Brine/Blast Puffs ----
  const sparkle = new Motes(world.scene, { n: 900, box: 42, size: .028, color: 0xfff8e0, vel: [3.2, -.18, 1.1], wob: .6, add: true, glow: 1.2, alpha: .68 });
  const puffs = new Puffs(g, 80, true);

  // ---- 8. Point Lights (strictly 3 max: 2 inside nearest intact domes + 1 soft basin bounce) ----
  const domeLights = [0, 1].map(() => { const l = new THREE.PointLight(0xffdf72, 0, 22, 1.6); g.add(l); return l; });
  const brineLight = new THREE.PointLight(0x36f0d8, 0, 32, 1.5); g.add(brineLight);

  // ---- 9. Creatures: 6 Stilt-Legged Brine Striders + 8 Prism-Winged Salt-Skimmers ----
  const striders = Array.from({ length: 6 }, (_, i) => {
    const o = makeBrineStrider(i + 1, tx.creatureSkin), sc = .85 + R() * .35; o.scale.setScalar(sc); g.add(o);
    const b = BASINS[i % BASINS.length], a = R() * 6.283, d = 14 + R() * 28;
    const x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
    return { o, x, z, hx: b.x, hz: b.z, gx: x, gz: z, a: R() * 6.283, v: 0, wait: R() * 4 };
  });

  const skimmers = Array.from({ length: 8 }, (_, i) => {
    const o = makeSkimmer(i + 1, tx.creatureSkin), sc = .75 + R() * .5; o.scale.setScalar(sc); g.add(o);
    const b = BASINS[i % BASINS.length];
    return { o, cx: i < 6 ? b.x : CATHEDRAL.x, cz: i < 6 ? b.z : CATHEDRAL.z, r: i < 6 ? 34 + (i % 3) * 16 : 62 + (i - 6) * 20, h: i < 6 ? 8 + (i % 4) * 4 : 32 + (i - 6) * 10, sp: (.18 + R() * .1) * (i % 2 ? 1 : -1), p: i * .82 };
  });

  // Sync mineral locks with dome state (idempotent when landed() runs more than once)
  let syncedNodes = false;
  const syncDomes = () => {
    const nodes = world.surface?.nodes; if (!nodes?.length) return;
    syncedNodes = true;
    const bySite = {}; for (const d of domes) bySite[d.site] = d;
    for (const n of nodes) {
      const d = bySite[n.site];
      if (!d) continue;
      // Keep sealed minerals tucked comfortably inside their 7.6 m Salt-Crust Dome
      const dx = n.x - d.x, dz = n.z - d.z, dist = Math.hypot(dx, dz);
      if (dist > d.r - 1.9) {
        const k = (d.r - 2.2) / (dist || 1);
        n.x = d.x + dx * k; n.z = d.z + dz * k;
        n.g.position.set(n.x, H(n.x, n.z) - .06, n.z);
      }
      n.locked = d.intact;
    }
  };

  let curTide = TIDE_MID, burnCd = 0;

  return {
    group: g, extra: [sparkle.p], drain: 1,
    stat() { const q = tideInfo(clock.value); return { k: q.dry ? 'Tide returns in' : 'Low tide in', v: `${q.left} s` }; },
    debris: { color: 0xdcf6f0, dust: 0xffffff },
    // back from orbit: the minerals have grown again, and so have the domes
    arrive() { for (const d of domes) { d.intact = true; d.mesh.visible = true; d.rubble.visible = false; } },
    landed() { syncDomes(); },
    canBlast(x, z, w) {
      if (H(x, z) < curTide + .1) return 'Wait for the caustic brine to drain first';
      if (Math.hypot(x - w.body.pos.x, z - w.body.pos.z) < 14) return 'Too close to the ship';
      const target = domes.find(d => d.intact && Math.hypot(d.x - x, d.z - z) < d.r + 5.2);
      if (!target) return 'Stand close to an unbroken salt dome';
      return '';
    },
    blast(p) {
      let cracked = 0;
      for (const d of domes) {
        if (!d.intact || Math.hypot(d.x - p.x, d.z - p.z) > d.r + 6.5) continue;
        d.intact = false; d.mesh.visible = false; d.rubble.visible = true; cracked++;
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * 6.283, sp = 3 + Math.random() * 7;
          puffs.emit(V(d.x + Math.cos(a) * 4, d.y + 1.2, d.z + Math.sin(a) * 4), V(Math.cos(a) * sp, 3 + Math.random() * 5, Math.sin(a) * sp), { color: 0xe2fff8, life: 1.4, s0: .6, s1: 2.2, a: .75, g: 6 });
        }
      }
      syncDomes();
      if (cracked) { audio.sfx('boom'); ui.toast('Salt dome shattered! Mine the Halion before the tide returns.', 5); }
    },
    roof: (x, z) => Math.hypot(x - CATHEDRAL.x, z - CATHEDRAL.z) < 28 ? CATHEDRAL.h + 10 : 0,
    floor: (x, z) => Math.max(H(x, z), curTide - drop(x * x + z * z)),
    canLand: (x, z) => {
      if (Math.hypot(x, z) < 38) return true;
      if (H(x, z) + drop(x * x + z * z) < .45) return false;
      if (inAnyBasin(x, z, 6)) return false;
      return solid.free(x, z, 9);
    },
    noLand: 'Tidal basin floods at high tide. Land on the dry salt flats.',
    resolve(p) {
      solid.near(p.x, p.z, s => {
        if (p.y - H(s.x, s.z) > s.h) return;
        const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), r = s.r + .35;
        if (d < r && d > .001) { p.x = s.x + dx / d * r; p.z = s.z + dz / d * r; }
      });
      for (const d of domes) {
        if (!d.intact) continue;
        const dx = p.x - d.x, dz = p.z - d.z, dist = Math.hypot(dx, dz), R2 = d.r + .45;
        if (dist < R2 && dist > .001) { p.x = d.x + dx / dist * R2; p.z = d.z + dz / dist * R2; }
      }
    },
    cam(p) {
      for (const d of domes) {
        if (!d.intact) continue;
        const dx = p.x - d.x, dz = p.z - d.z, dist = Math.hypot(dx, dz);
        if (dist < d.r + .35 && p.y < d.y + 4.5 && dist > .001) { p.x = d.x + dx / dist * (d.r + .35); p.z = d.z + dz / dist * (d.r + .35); }
      }
    },
    air(w) {
      const surge = clamp((curTide - TIDE_MID) / TIDE_AMP * .5 + .5);
      w.hemi.groundColor.set(0x7ca6a2);
      audio.level('wind', w.mode === 'foot' ? .09 + surge * .08 : 0, 320 + surge * 220);
    },
    update(dt, t, w) {
      if (!syncedNodes) syncDomes();
      curTide = tideAt(t);
      brineMat.uniforms.uTide.value = curTide;

      const c = w.camera, on = w.mode === 'foot', p = on ? w.walker.pos : c.position;
      const low = c.position.y - H(c.position.x, c.position.z) < 140;
      g.visible = c.position.y < 32000;
      sparkle.visible = low;
      crystals.m[0].visible = reeds.m[0].visible = plates.m[0].visible = low;
      if (low) { sparkle.update(c); crystals.update(p); reeds.update(p); plates.update(p); }

      cathedral.glow.material.opacity = .34 + .12 * Math.sin(t * 1.4);

      // Caustic brine hazard check on foot
      const tideWorldY = curTide - drop(p.x * p.x + p.z * p.z);
      const inBrine = on && p.y < tideWorldY - .12;
      this.drain = inBrine ? 2.6 : 1;
      burnCd = Math.max(0, burnCd - dt);
      if (inBrine) {
        if (Math.random() < dt * 10) puffs.emit(V(p.x + (Math.random() - .5) * .6, tideWorldY + .08, p.z + (Math.random() - .5) * .6), V((Math.random() - .5) * 1.4, 1.6 + Math.random() * 1.6, (Math.random() - .5) * 1.4), { color: 0x56ffe4, life: .8, s0: .25, s1: .9, a: .65, g: -1 });
        if (!w.surface.guard() && burnCd <= 0) {
          burnCd = 1.15;
          state.damage = clamp(state.damage + 7, 0, 95); save();
          // Nudge gently up and away from the nearest basin center toward dry ground
          let nearB = BASINS[0], nearD = 1e9;
          for (const b of BASINS) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < nearD) { nearD = d; nearB = b; } }
          const nx = (p.x - nearB.x) / (nearD || 1), nz = (p.z - nearB.z) / (nearD || 1);
          w.walker.vel.x += nx * 4.5; w.walker.vel.z += nz * 4.5; w.walker.vel.y = Math.max(w.walker.vel.y, 2.4);
          audio.sfx('sizzle'); input.rumble(.65, 180); engine.shake = .32;
          ui.toast('Caustic brine! Climb onto a salt island until the tide ebbs.', 4);
        }
      }

      // 3 PointLights: 2 nearest intact domes + 1 nearest basin shimmer
      const activeDomes = domes.filter(d => d.intact).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      domeLights.forEach((l, i) => {
        const d = activeDomes[i];
        if (!d || !low) { l.intensity = 0; return; }
        l.position.set(damp(l.position.x, d.x, 5, dt), damp(l.position.y, d.y + 1.8, 5, dt), damp(l.position.z, d.z, 5, dt));
        l.intensity = 28 * (.82 + .18 * Math.sin(t * 2.2 + i));
      });
      let bestB = BASINS[0], bestBd = 1e9;
      for (const b of BASINS) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bestBd) { bestBd = d; bestB = b; } }
      brineLight.position.set(damp(brineLight.position.x, bestB.x, 4, dt), damp(brineLight.position.y, curTide + 2.4, 4, dt), damp(brineLight.position.z, bestB.z, 4, dt));
      brineLight.intensity = low && bestBd < 65 ? 24 : 0;

      puffs.update(dt);

      // Animate Brine Striders (wade smoothly through both dry and flooded basins)
      for (const s of striders) {
        if (Math.hypot(s.x - p.x, s.z - p.z) > 260) continue;
        const dp = Math.hypot(s.x - p.x, s.z - p.z);
        if (on && dp < 10) { s.gx = s.x + (s.x - p.x) / (dp || 1) * 16; s.gz = s.z + (s.z - p.z) / (dp || 1) * 16; s.wait = 0; }
        const dx = s.gx - s.x, dz = s.gz - s.z, distG = Math.hypot(dx, dz);
        if (distG < 2.5) {
          s.v = damp(s.v, 0, 4, dt);
          if ((s.wait -= dt) <= 0) {
            const ang = s.a + 1.3 + Math.sin(t * .7 + s.hx) * 1.5, rad = 14 + (Math.abs(s.hx * 3 + t) % 1) * 28;
            s.gx = s.hx + Math.cos(ang) * rad; s.gz = s.hz + Math.sin(ang) * rad; s.wait = 3.5 + (Math.abs(s.hz) % 4);
          }
        } else {
          const wantA = Math.atan2(-dx, -dz);
          s.a += angDelta(s.a, wantA) * Math.min(1, dt * 2.4);
          s.v = damp(s.v, on && dp < 10 ? 3.2 : 1.8, 3, dt);
          const nx = s.x - Math.sin(s.a) * s.v * dt, nz = s.z - Math.cos(s.a) * s.v * dt;
          if (solid.free(nx, nz, 1.8) && !domes.some(d => d.intact && Math.hypot(nx - d.x, nz - d.z) < d.r + 2) && Math.hypot(nx, nz) > 36) { s.x = nx; s.z = nz; } else s.wait = 0;
        }
        s.o.position.set(s.x, H(s.x, s.z), s.z); s.o.rotation.y = s.a;
        s.o.userData.step(dt, s.v);
      }

      // Animate Salt-Skimmers
      for (const m of skimmers) {
        const a = m.p + t * m.sp, x = m.cx + Math.cos(a) * m.r, z = m.cz + Math.sin(a) * m.r * .84;
        const y = Math.max(H(x, z), curTide) + m.h + Math.sin(a * 2.2 + m.p) * 2.2;
        m.o.position.set(x, y, z);
        const vx = -Math.sin(a) * m.r * m.sp, vz = Math.cos(a) * m.r * .84 * m.sp;
        m.o.rotation.set(Math.cos(a * 2.2 + m.p) * .08, Math.atan2(-vx, -vz), Math.sign(m.sp) * .22);
      }
    },
  };
}
