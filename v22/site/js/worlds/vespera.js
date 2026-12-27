// Vespera: twilight bioluminescent fungal basin with rhythmic spore-vent updrafts, walkable tiered canopies, mycelial bridges and a towering Spore Spire.
import * as THREE from 'three';
import { engine } from '../core/engine.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { ui } from '../core/ui.js';
import { state, save } from '../core/state.js';
import { V, rng, clamp, lerp, damp, smooth, angDelta, noise2, canvasTex, glowTex, Puffs } from '../core/util.js';
import { clock, merge, sway, strip, tube, swimMat, Motes, Cover, Solids, hash2 } from './common.js';

export const paint = {
  color: `float slope=1.-vNy;
   vec3 soil=mix(vec3(.06,.042,.115),vec3(.13,.085,.21),n1);
   vec3 moss=mix(vec3(.03,.13,.15),vec3(.07,.22,.23),n3);
   vec3 fl=mix(soil,moss,smoothstep(.42,.66,n1*.7+n2*.4));
   vec3 cliff=mix(vec3(.09,.075,.145),vec3(.19,.15,.26),n3*.6+n2*.4);
   vec3 mesa=mix(vec3(.12,.09,.19),vec3(.24,.18,.31),n1);
   col=mix(fl,cliff,smoothstep(.17,.42,slope));
   col=mix(col,mesa,smoothstep(70.,240.,H)*smoothstep(.55,.18,slope));
   float v1=abs(texture2D(uNz,vG.xz*.011+.17).r-.5),v2=abs(texture2D(uNz,vG.zx*.029+.63).r-.5);
   float vein=max(smoothstep(.016,.0,v1),smoothstep(.013,.0,v2)*.75)*(1.-smoothstep(.2,.45,slope))*(1.-smoothstep(140.,520.,dist));
   float pulse=.65+.35*sin(uClk*1.3+vG.x*.05+vG.z*.04);
   gEm=mix(vec3(.08,.75,.68),vec3(.48,.18,.88),smoothstep(.35,.7,n2))*vein*pulse*.75;
   gRough=mix(.88,.62,vein);
   // from the air: wide meadows of colour and slow rivers of light. They fade out near the robot, where the fine veins take over
   float hi=smoothstep(150.,480.,dist)*(1.-smoothstep(.2,.45,slope));float w1=texture2D(uNz,vG.xz*.00115+.37).r,w2=texture2D(uNz,vG.zx*.0021+.81).r,w3=texture2D(uNz,vG.xz*.0075).r;
   col=mix(col,mix(vec3(.02,.13,.135),vec3(.15,.045,.2),smoothstep(.4,.6,w1+(w3-.5)*.25))*(.6+w3),hi*.8);
   float river=smoothstep(.02,.004,abs(w2-.5+(w3-.5)*.05)),rill=smoothstep(.016,.002,abs(w3-.5))*smoothstep(.45,.65,w1);
   gEm+=(mix(vec3(.05,.8,.72),vec3(.55,.2,.95),smoothstep(.42,.62,w1))*(river*.85+rill*.28)*(.8+.2*sin(uClk*.7+vG.x*.01))+vec3(.02,.06,.075)*smoothstep(.5,.7,w3)*.6)*hi;`,
};

// Hero landmark, walkable canopy platforms, mycelial bridges and traversal vents
const SPIRE = { x: -210, z: -295, h: 72, r: 13 };
const CAPS_DEF = [
  // Site 0 — Fallen Shelf (starter, easy single-hop)
  { x: 88, z: -42, r: 9.2, stalkR: 2.6, dh: 5.5, site: 0 },
  // Site 1 — Twin-Cap Arch (staging cap + bridge to mineral cap)
  { x: -98, z: -68, r: 8.2, stalkR: 2.5, dh: 6.0, ref: [-98, -68] },
  { x: -122, z: -78, r: 9.0, stalkR: 2.8, dh: 9.8, ref: [-98, -68], site: 1 },
  // Site 2 — Lantern Terrace (two-hop vent chain)
  { x: 38, z: -162, r: 8.4, stalkR: 2.6, dh: 6.0, ref: [42, -182] },
  { x: 42, z: -182, r: 9.4, stalkR: 3.0, dh: 12.2, ref: [42, -182], site: 2 },
  // Site 3 — Spire Crown Cluster (triple-tier canopy with two bridges)
  { x: -62, z: 182, r: 8.2, stalkR: 2.5, dh: 5.8, ref: [-86, 208] },
  { x: -86, z: 182, r: 8.0, stalkR: 2.6, dh: 9.8, ref: [-86, 208] },
  { x: -86, z: 208, r: 9.6, stalkR: 3.2, dh: 13.8, ref: [-86, 208], site: 3 },
  // Scenic Overlook facing the Great Spore Spire
  { x: -140, z: -195, r: 8.8, stalkR: 2.7, dh: 8.5 },
];
const BRIDGES_DEF = [
  { a: 1, b: 2, hw: 2.0, arch: .65 },
  { a: 5, b: 6, hw: 2.0, arch: .6 },
  { a: 6, b: 7, hw: 2.0, arch: .7 },
];
const HERO_VENTS = [
  { x: 76, z: -39, vy: 10.4, aim: [88, -42], ph: 0 },
  { x: -87, z: -64, vy: 10.6, aim: [-98, -68], ph: 1.4 },
  { x: -104, z: -56, vy: 10.6, aim: [-98, -68], ph: 4.1 },
  { x: 35, z: -150, vy: 10.6, aim: [38, -162], ph: 2.2 },
  { x: 39.5, z: -167.5, vy: 11.4, aim: [42, -182], ph: 5.1, onCap: 3 },
  { x: -52, z: 174, vy: 10.6, aim: [-62, 182], ph: .8 },
  { x: -100, z: 186, vy: 12.8, aim: [-86, 182], ph: 3.5 },
  { x: -128, z: -190, vy: 11.8, aim: [-140, -195], ph: 2.7 },
];

// Vent cycle: 0..3.6s cyan updraft, 3.6..4.6s amber warning, 4.6..7.0s orange-red rot-spore exhale
const CYCLE = 7.0;
const ventPhase = (t, ph) => {
  const c = (t + ph) % CYCLE;
  if (c < 3.6) return { mode: 0, k: Math.sin(clamp(c / 3.6) * Math.PI) };
  if (c < 4.6) return { mode: 1, k: (c - 3.6) };
  return { mode: 2, k: Math.sin(clamp((c - 4.6) / 2.4) * Math.PI) };
};

// Procedural textures (painted once on canvas)
export function makeTextures() {
  const stalk = canvasTex(256, 256, (g, w, h) => {
    const R = rng(101); g.fillStyle = '#2c2340'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = R() * w, y = R() * h, l = 28 + R() * 90;
      g.strokeStyle = R() < .55 ? `rgba(18,12,32,${.25 + R() * .4})` : `rgba(88,68,128,${.14 + R() * .25})`;
      g.lineWidth = 1 + R() * 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y + l); g.stroke();
    }
  }, { repeat: [2, 2] });

  const capTop = canvasTex(512, 512, (g, w, h) => {
    const R = rng(102), cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 18, cx, cy, w * .5);
    gr.addColorStop(0, '#44356b'); gr.addColorStop(.55, '#2b2048'); gr.addColorStop(.86, '#1f3f52'); gr.addColorStop(1, '#2ef0d0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const r = 36 + i * 9.5;
      g.strokeStyle = i % 3 === 0 ? 'rgba(72,245,216,.2)' : 'rgba(180,120,255,.1)';
      g.lineWidth = 2.2; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
    }
    for (let i = 0; i < 160; i++) {
      const a = R() * 6.283, d = 24 + R() * 215, r = 2 + R() * 8;
      g.fillStyle = R() < .6 ? 'rgba(65,248,218,.28)' : 'rgba(216,120,255,.24)';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, 6.283); g.fill();
    }
  });

  const capEm = canvasTex(512, 512, (g, w, h) => {
    const R = rng(102), cx = w / 2, cy = h / 2; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(cx, cy, w * .34, cx, cy, w * .5);
    gr.addColorStop(0, '#000'); gr.addColorStop(.72, '#0a4842'); gr.addColorStop(1, '#3ef5d8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const a = R() * 6.283, d = 24 + R() * 215, r = 2 + R() * 8;
      g.fillStyle = R() < .6 ? 'rgba(55,245,212,.55)' : 'rgba(204,104,255,.45)';
      g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, 6.283); g.fill();
    }
  });

  const gill = canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2; g.fillStyle = '#113640'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * 6.283;
      g.strokeStyle = i % 2 ? '#42f5dc' : '#8e62ff'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      g.lineTo(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126); g.stroke();
    }
  });

  const bioSpots = (base, glow, seed) => {
    const R = rng(seed), pts = Array.from({ length: 85 }, () => [R() * 256, R() * 256, 1.8 + R() * R() * 8.5]);
    const mk = (bg, fg) => canvasTex(256, 256, g => {
      g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg;
      for (const [x, y, r] of pts) { g.beginPath(); g.ellipse(x, y, r * 1.4, r, 0, 0, 6.283); g.fill(); }
    }, { repeat: [1, 1] });
    return new THREE.MeshStandardMaterial({ map: mk(base, glow), emissiveMap: mk('#000', glow), emissive: 0xffffff, emissiveIntensity: 1.05, roughness: .42, envMapIntensity: .1 });
  };

  const cardTex = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // stalk
    const sg = g.createLinearGradient(w * .42, 0, w * .58, 0);
    sg.addColorStop(0, '#1e1630'); sg.addColorStop(.5, '#3b2b58'); sg.addColorStop(1, '#181128');
    g.fillStyle = sg; g.beginPath(); g.moveTo(w * .42, h); g.lineTo(w * .46, h * .18); g.lineTo(w * .54, h * .18); g.lineTo(w * .58, h); g.closePath(); g.fill();
    // three stacked shelves
    for (const [cy, rw, rh, col] of [[h * .22, w * .46, h * .11, '#3a2b66'], [h * .44, w * .34, h * .08, '#2d2354'], [h * .64, w * .26, h * .065, '#251e48']]) {
      g.fillStyle = col; g.beginPath(); g.ellipse(w * .5, cy, rw, rh, 0, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = '#36e8cc'; g.beginPath(); g.ellipse(w * .5, cy + 2, rw * .92, rh * .26, 0, 0, 6.283); g.fill();
    }
  });

  return { stalk, capTop, capEm, gill, bioSpots, cardTex };
}

// Sculpted walkable canopy platform mesh (stalk + glowing gill underside + flat-domed top deck)
export function makeCanopyPlatform(r, stalkR, h, mats) {
  const g = new THREE.Group();
  const sPts = [[stalkR * 1.48, -1.2], [stalkR * 1.15, h * .15], [stalkR * .92, h * .52], [stalkR * 1.04, h * .82], [stalkR * 1.38, h - .35]].map(p => new THREE.Vector2(...p));
  const stalk = new THREE.Mesh(new THREE.LatheGeometry(sPts, 20), mats.stalk);
  stalk.castShadow = stalk.receiveShadow = true; g.add(stalk);

  // Top walkable cushioned deck: exact match to capTopY formula (h + 0.35 * (1 - u^2)); rim->center for upward normals
  const topPts = [new THREE.Vector2(r * 1.01, h - .28)];
  for (let i = 14; i >= 0; i--) {
    const u = i / 14; topPts.push(new THREE.Vector2(Math.max(.01, u * r), h + .35 * (1 - u * u)));
  }
  const topGeo = new THREE.LatheGeometry(topPts, 32);
  { const p = topGeo.attributes.position, uv = topGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (r * 2) + .5, p.getZ(i) / (r * 2) + .5); }
  const top = new THREE.Mesh(topGeo, mats.capTop); top.castShadow = top.receiveShadow = true; g.add(top);

  // Glowing radial gill underside
  const gillPts = [[stalkR * 1.25, h - 1.1], [r * .62, h - .62], [r * .99, h - .28]].map(p => new THREE.Vector2(...p));
  const gillGeo = new THREE.LatheGeometry(gillPts, 32);
  { const p = gillGeo.attributes.position, uv = gillGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (r * 2) + .5, p.getZ(i) / (r * 2) + .5); }
  const gills = new THREE.Mesh(gillGeo, mats.gill); g.add(gills);
  return g;
}

// Walkable glowing mycelial arch bridge between two platform anchors
function makeBridgeMesh(b, mats) {
  const seg = 22, P = [], U = [], I = [];
  const dx = b.bx - b.ax, dz = b.bz - b.az, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, x = lerp(b.ax, b.bx, t), z = lerp(b.az, b.bz, t), y = lerp(b.ay, b.by, t) + Math.sin(t * Math.PI) * b.arch;
    const hw = b.hw * (.94 + .06 * Math.cos(t * Math.PI * 2));
    // Deck cross-section: left edge, left top, right top, right edge, bottom
    const row = [
      [x - nx * hw, y - .45, z - nz * hw],
      [x - nx * hw, y, z - nz * hw],
      [x + nx * hw, y, z + nz * hw],
      [x + nx * hw, y - .45, z + nz * hw],
      [x, y - .9, z],
    ];
    for (let j = 0; j < 5; j++) { P.push(...row[j]); U.push(j / 4, t * 4); }
    if (i < seg) for (let j = 0; j < 5; j++) {
      const j2 = (j + 1) % 5, o = i * 5 + j, o2 = i * 5 + j2, n1 = o + 5, n2 = o2 + 5;
      I.push(o, o2, n1, o2, n2, n1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.bridge); mesh.castShadow = mesh.receiveShadow = true;
  // Luminous braided edge rails (purely visual guides along the edges)
  const g = new THREE.Group(); g.add(mesh);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([lerp(b.ax, b.bx, t) + nx * s * (b.hw - .12), lerp(b.ay, b.by, t) + Math.sin(t * Math.PI) * b.arch + .14, lerp(b.az, b.bz, t) + nz * s * (b.hw - .12)]);
    }
    const rail = new THREE.Mesh(tube(pts, [.11, .14, .11], { seg: 18, rad: 6 }), mats.rail);
    g.add(rail);
  }
  return g;
}

// Great Spore Spire: 72 m hollow bioluminescent monolith visible across the entire basin
function makeSporeSpire(x, y, z, mats) {
  const g = new THREE.Group(); g.position.set(x, y - 3, z);
  const pts = [[14.5, 0], [11.2, 9], [7.8, 22], [6.4, 38], [5.8, 54], [8.6, 66], [9.4, 72], [7.2, 71], [5.4, 60]].map(p => new THREE.Vector2(...p));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.spire);
  body.castShadow = body.receiveShadow = true; g.add(body);
  // Scalloped luminous shelf rings climbing the spire
  for (const [sy, sr] of [[24, 13.5], [40, 12.2], [56, 11.4], [69, 13.2]]) {
    const shelf = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * .68, 2.4, 20), mats.capTop);
    shelf.position.y = sy; shelf.castShadow = true; g.add(shelf);
    const under = new THREE.Mesh(new THREE.CylinderGeometry(sr * .96, sr * .55, .9, 20), mats.gill);
    under.position.y = sy - 1.3; g.add(under);
  }
  const heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.25, 1.45, 1.35), blending: THREE.AdditiveBlending, transparent: true, opacity: .45, depthWrite: false, fog: false }));
  heart.position.y = 74; heart.scale.setScalar(48); g.add(heart);

  // Rising glowing spore rings emerging from the spire crown
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.28, 1.55, 1.45), transparent: true, opacity: .45, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const rings = Array.from({ length: 5 }, (_, i) => {
    const rm = ringMat.clone(), m = new THREE.Mesh(new THREE.TorusGeometry(8.5, .42, 8, 36).rotateX(Math.PI / 2), rm);
    m.position.y = 72; g.add(m); return { m, rm, t: i / 5 };
  });
  return { g, heart, rings };
}

// Creature 1: Lantern Manta (4.8 - 7.2 m translucent bioluminescent sky-drifter)
function makeManta(seed, bioSpots) {
  const g = new THREE.Group();
  const base = seed % 2 ? '#1f2b52' : '#351f4c', glow = seed % 2 ? '#56ffe0' : '#ff98f0';
  const m = swimMat(bioSpots(base, glow, seed + 40), { amp: .32, freq: +(1.5 + (seed % 4) * .14).toFixed(2), wave: .42, axis: 'y', wing: 1.4, len: 5.5 });
  m.side = THREE.DoubleSide; m.transparent = true; m.opacity = .88;
  const W = 20, H = 8, P = [], U = [], I = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const u = i / W * 2 - 1, v = j / H, chord = 2.4 * Math.pow(Math.max(0, 1 - Math.abs(u)), .72) + .18;
    const z = lerp(-chord * .62, chord * .72, v) + Math.abs(u) * .85;
    P.push(u * 2.9, .22 * (1 - u * u) * Math.sin(v * Math.PI), z);
    U.push(i / W, v);
    if (i < W && j < H) { const o = j * (W + 1) + i; I.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2); }
  }
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  wing.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  wing.setIndex(I); wing.computeVertexNormals();
  g.add(new THREE.Mesh(wing, m));
  g.add(new THREE.Mesh(tube([[0, .06, -1.6], [0, .14, -.2], [0, .05, 1.3], [0, -.04, 3.2]], [.09, .24, .14, .02], { seg: 14, rad: 8 }), m));
  const tailM = new THREE.MeshBasicMaterial({ color: seed % 2 ? 0x56ffe0 : 0xff98f0, transparent: true, opacity: .55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const tails = merge([-1, 1].map(s => { const t = strip(2.6, .09, .01, { seg: 8, tilt: -.12, bend: -.15 }); t.translate(s * .32, -.02, 1.4); return t; }));
  g.add(new THREE.Mesh(tails, tailM));
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: seed % 2 ? 0x56ffe0 : 0xff98f0, blending: THREE.AdditiveBlending, transparent: true, opacity: .38, depthWrite: false }));
  orb.scale.setScalar(3.6); orb.position.set(0, .1, -.2); g.add(orb);
  return g;
}

// Creature 2: Cap-Strider (1.5 - 2.2 m six-legged luminous mushroom-shelled grazer)
function makeCapStrider(seed, bioSpots) {
  const g = new THREE.Group();
  const shellM = bioSpots(seed % 2 ? '#2c224a' : '#1b3a44', seed % 2 ? '#54ffe0' : '#d888ff', seed + 90);
  const legM = new THREE.MeshStandardMaterial({ color: 0x201830, roughness: .75 });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, 2.2, 2.0) });

  const body = new THREE.Group(); body.position.y = 1.05; g.add(body);
  // Mushroom-dome carapace
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.82, 18, 12, 0, 6.283, 0, 1.68).scale(1.05, .72, 1.25), shellM);
  dome.position.y = .15; dome.castShadow = true; body.add(dome);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(.72, .45, .32, 14), legM);
  under.position.y = -.04; body.add(under);
  // Glowing antennae (merged to save draw calls)
  const antG = merge([-1, 1].map(s => tube([[0, .1, -.62], [s * .16, .42, -.92], [s * .28, .66, -1.12]], [.04, .028, .02], { seg: 8, rad: 6 })));
  body.add(new THREE.Mesh(antG, legM));
  const tipG = merge([-1, 1].map(s => { const q = new THREE.SphereGeometry(.065, 8, 6).toNonIndexed(); q.translate(s * .28, .66, -1.12); return q; }));
  body.add(new THREE.Mesh(tipG, eyeM));
  // Six articulated legs
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = -.48 + i * .48, hip = new THREE.Group(); hip.position.set(s * .48, 1.0, z); g.add(hip);
    const leg = new THREE.Mesh(tube([[0, 0, 0], [s * .42, .12, 0], [s * .68, -.98, 0]], [.075, .055, .025], { seg: 8, rad: 6 }), legM);
    leg.castShadow = true; hip.add(leg);
    legs.push({ hip, s, p: i * 2.1 + (s > 0 ? 3.14 : 0) });
  }
  let ph = seed * 1.7;
  g.userData = {
    step(dt, v) {
      ph += dt * (v * 3.4 + .6);
      const a = clamp(v / 2.2);
      for (const l of legs) {
        l.hip.rotation.y = Math.sin(ph + l.p) * .34 * a;
        l.hip.rotation.z = Math.max(0, Math.cos(ph + l.p)) * .22 * a * l.s;
      }
      body.position.y = 1.05 + Math.sin(ph * 2) * .045 * a + Math.sin(clock.value * 1.6 + seed) * .02;
    },
  };
  return g;
}

export function build(world, T, P) {
  const g = new THREE.Group(), R = rng(53), H = (x, z) => T.height(x, z), solid = new Solids(14);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), UP = V(0, 1, 0), tmpV = V();
  const tx = makeTextures();

  const mats = {
    stalk: new THREE.MeshStandardMaterial({ map: tx.stalk, roughness: .88, envMapIntensity: .15 }),
    capTop: new THREE.MeshStandardMaterial({ map: tx.capTop, emissiveMap: tx.capEm, emissive: 0xffffff, emissiveIntensity: .62, roughness: .58, envMapIntensity: .18 }),
    gill: new THREE.MeshStandardMaterial({ map: tx.gill, emissiveMap: tx.gill, emissive: 0xffffff, emissiveIntensity: .95, roughness: .4, side: THREE.DoubleSide, envMapIntensity: 0 }),
    bridge: new THREE.MeshStandardMaterial({ map: tx.stalk, color: 0x6f5ca0, emissive: 0x1e5c62, emissiveIntensity: .68, roughness: .58, side: THREE.DoubleSide, envMapIntensity: .15 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x4af5dc, emissive: 0x2de8cf, emissiveIntensity: 1.15, roughness: .3 }),
    spire: new THREE.MeshStandardMaterial({ map: tx.stalk, color: 0x584878, emissive: 0x172b3e, emissiveIntensity: .45, roughness: .85, envMapIntensity: .15 }),
  };

  // ---- 1. Great Spore Spire landmark (72 m tall) ----
  const spire = makeSporeSpire(SPIRE.x, H(SPIRE.x, SPIRE.z), SPIRE.z, mats);
  g.add(spire.g);
  solid.add(SPIRE.x, SPIRE.z, SPIRE.r, SPIRE.h);

  // ---- 2. Walkable Canopy Platform Fungi (9 hero platforms) ----
  const caps = CAPS_DEF.map(d => {
    const base = d.ref ? H(d.ref[0], d.ref[1]) : H(d.x, d.z);
    const groundY = H(d.x, d.z), y = base + d.dh, h = Math.max(3.5, y - groundY);
    const mesh = makeCanopyPlatform(d.r, d.stalkR, h, mats);
    mesh.position.set(d.x, groundY, d.z); g.add(mesh);
    // Stalk collision only active below the cap deck so the robot walks freely on top!
    solid.add(d.x, d.z, d.stalkR * 1.12, h - .45);
    return { ...d, y, groundY, h };
  });
  const capTopY = (c, x, z) => {
    const d = Math.hypot(x - c.x, z - c.z);
    return d <= c.r ? c.y + .35 * (1 - (d / c.r) ** 2) : -1e9;
  };

  // ---- 3. Walkable Mycelial Arch Bridges (3 bridges linking paired caps) ----
  const bridges = BRIDGES_DEF.map(d => {
    const ca = caps[d.a], cb = caps[d.b];
    const dx = cb.x - ca.x, dz = cb.z - ca.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const ax = ca.x + ux * (ca.r - 2.6), az = ca.z + uz * (ca.r - 2.6), ay = capTopY(ca, ax, az);
    const bx = cb.x - ux * (cb.r - 2.6), bz = cb.z - uz * (cb.r - 2.6), by = capTopY(cb, bx, bz);
    const b = { ax, ay, az, bx, by, bz, hw: d.hw, arch: d.arch, len: Math.hypot(bx - ax, bz - az), cx: (ax + bx) / 2, cz: (az + bz) / 2 };
    g.add(makeBridgeMesh(b, mats));
    return b;
  });
  const bridgeYAt = (b, x, z) => {
    const dx = b.bx - b.ax, dz = b.bz - b.az, l2 = dx * dx + dz * dz || 1;
    const t = ((x - b.ax) * dx + (z - b.az) * dz) / l2;
    if (t < -.02 || t > 1.02) return -1e9;
    const tc = clamp(t), px = b.ax + dx * tc, pz = b.az + dz * tc;
    if (Math.hypot(x - px, z - pz) > b.hw + .15) return -1e9;
    return lerp(b.ay, b.by, tc) + Math.sin(tc * Math.PI) * b.arch;
  };

  // ---- 4. Bellow-Vents (8 hero traversal vents + 4 wild basin vents) ----
  const ventList = HERO_VENTS.map(v => {
    const y = v.onCap != null ? capTopY(caps[v.onCap], v.x, v.z) : H(v.x, v.z);
    return { ...v, y, cd: 0, hurtCd: 0 };
  });
  for (let i = 0; i < 4; i++) {
    let x, z, tries = 0;
    do {
      const a = R() * 6.283, d = 75 + Math.sqrt(R()) * 165;
      x = Math.cos(a) * d; z = Math.sin(a) * d;
    } while ((P.sites.some(s => Math.hypot(s.x - x, s.z - z) < 14) || caps.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 7) || ventList.some(v => Math.hypot(v.x - x, v.z - z) < 18)) && ++tries < 24);
    ventList.push({ x, z, y: H(x, z), vy: 10.8, aim: null, ph: R() * CYCLE, cd: 0, hurtCd: 0 });
  }
  const collarPts = [[1.15, -.2], [1.9, .18], [1.72, .85], [1.35, 1.1], [1.05, .82], [.95, .1]].map(p => new THREE.Vector2(...p));
  const collarGeo = new THREE.LatheGeometry(collarPts, 18), collarMat = new THREE.MeshStandardMaterial({ map: tx.stalk, color: 0x453564, roughness: .82, envMapIntensity: .15 });
  const beamGeo = new THREE.CylinderGeometry(1.45, .95, 9.5, 18, 1, true); beamGeo.translate(0, 4.75, 0);
  const makeBeamMat = () => new THREE.ShaderMaterial({
    uniforms: { uClk: clock, uCol: { value: new THREE.Color(0x28ffe0) }, uOp: { value: .4 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vU;varying vec3 vN,vP;
void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vP=mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uClk,uOp;uniform vec3 uCol;varying vec2 vU;varying vec3 vN,vP;
void main(){
#include <logdepthbuf_fragment>
float lenN=max(length(vN),.001),lenP=max(length(vP),.001);
float rim=pow(clamp(abs(dot(vN/lenN,vP/lenP)),0.,1.),1.2);
float flow=.55+.45*sin(vU.y*22.-uClk*9.+sin(vU.x*18.)*1.2);
float fade=smoothstep(0.,.14,vU.y)*smoothstep(1.,.12,vU.y);
gl_FragColor=vec4(uCol*(.8+flow*.9),uOp*fade*(.35+rim*.65));
}`,
  });

  const vents = ventList.map(v => {
    const vg = new THREE.Group(); vg.position.set(v.x, v.y, v.z);
    const col = new THREE.Mesh(collarGeo, collarMat); col.castShadow = col.receiveShadow = true; vg.add(col);
    const coreM = new THREE.MeshBasicMaterial({ color: 0x28ffe0 });
    const core = new THREE.Mesh(new THREE.CircleGeometry(1.12, 18).rotateX(-Math.PI / 2), coreM); core.position.y = .48; vg.add(core);
    const bm = makeBeamMat(), beam = new THREE.Mesh(beamGeo, bm); beam.position.y = .45; vg.add(beam);
    g.add(vg);
    return { ...v, g: vg, coreM, bm, beam };
  });

  // ---- 5. Giant Background Shelf-Fungi (110 detailed InstancedMesh + 420 distant cards) ----
  const nearAreaClear = (x, z) =>
    Math.hypot(x, z) > 55 &&
    Math.hypot(x - SPIRE.x, z - SPIRE.z) > 36 &&
    !P.sites.some(s => Math.hypot(s.x - x, s.z - z) < 16) &&
    !caps.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 14) &&
    !bridges.some(b => Math.hypot(b.cx - x, b.cz - z) < b.len * .6 + 10) &&
    !vents.some(v => Math.hypot(v.x - x, v.z - z) < 10);

  const bgCoords = [];
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
    const x = (i + (R() - .5) * .8) * 26, z = (j + (R() - .5) * .8) * 26;
    if (Math.hypot(x, z) > 310 || !nearAreaClear(x, z) || noise2(x / 65, z / 65) < -.35) continue;
    bgCoords.push([x, z, .7 + R() * .7, R() * 6.283]);
  }
  const NBG = Math.min(300, bgCoords.length);  // on every side of the landing zone
  const bgStalkG = new THREE.CylinderGeometry(.95, 1.55, 26, 10); bgStalkG.translate(0, 12.6, 0);
  const shelfGeos = [[25.5, 5.8, 1.8, 0, 0], [18.5, 4.4, 1.4, 1.8, .7], [12.5, 3.6, 1.2, -1.6, -1.1]].map(([y, r, h, ox, oz]) => {
    const q = new THREE.CylinderGeometry(r * .9, r * .6, h, 14).toNonIndexed(); q.translate(ox, y, oz); return q;
  });
  const bgCapG = merge(shelfGeos);
  const bgStalk = new THREE.InstancedMesh(bgStalkG, mats.stalk, NBG);
  const bgCap = new THREE.InstancedMesh(bgCapG, mats.capTop, NBG);
  for (let i = 0; i < NBG; i++) {
    const [x, z, s, a] = bgCoords[i], y = H(x, z);
    M.compose(V(x, y - .5, z), Q.setFromAxisAngle(UP, a), V(s, s * (.85 + R() * .35), s));
    bgStalk.setMatrixAt(i, M); bgCap.setMatrixAt(i, M);
    solid.add(x, z, 1.45 * s, 26 * s);
  }
  for (const im of [bgStalk, bgCap]) { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); }

  // ---- the wide country round the basin, seen on the way down ----
  // Three simple kinds. Every part takes its colour from one cell of a small palette: stalk, cap, glow, rim.
  const palTex = (cells, em) => canvasTex(64, 16, c => cells.forEach((q, i) => { c.fillStyle = em ? q[1] : q[0]; c.fillRect(i * 16, 0, 16, 16); }), { repeat: [1, 1] });
  const wildMat = (cells, k) => new THREE.MeshStandardMaterial({ map: palTex(cells, false), emissiveMap: palTex(cells, true), emissive: 0xffffff, emissiveIntensity: k, roughness: .85, envMapIntensity: 0 });
  const cell = (geo, i) => { const q = geo.index ? geo.toNonIndexed() : geo, u = q.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (i + .5) / 4, .5); return q; };
  const disc = (r, y, i, seg = 9) => cell(new THREE.CylinderGeometry(r, r * .55, .7, seg, 1, true).translate(0, y, 0), i);
  const lid = (r, h, y, i, seg = 9) => cell(new THREE.ConeGeometry(r, h, seg, 1, true).translate(0, y + h / 2, 0), i);
  const kinds = [
    { mat: wildMat([['#2a2040', '#06040c'], ['#33305f', '#0c2a33'], ['#1f7f7c', '#1fd8c0'], ['#2a6a70', '#17a090']], .8),
      geo: merge([cell(new THREE.CylinderGeometry(.8, 1.6, 27, 6, 1, true).translate(0, 13, 0), 0), ...[[26, 6.2, 0, 0], [19, 4.8, 1.6, .7], [12.5, 3.9, -1.5, -1]].flatMap(([y, r, x, z]) => [disc(r, y, 2).translate(x, 0, z), lid(r, 1.3, y + .35, 1).translate(x, 0, z)])]) },
    { mat: wildMat([['#33264c', '#07050d'], ['#6a2f78', '#2c0c38'], ['#a04fc0', '#c050e8'], ['#7a3f90', '#7a2c9a']], .75),
      geo: merge([cell(new THREE.CylinderGeometry(.7, 1.5, 17, 6, 1, true).translate(0, 8.2, 0), 0), cell(new THREE.SphereGeometry(8.6, 11, 4, 0, 6.2832, 0, 1.5).scale(1, .62, 1).translate(0, 15.6, 0), 1), cell(new THREE.ConeGeometry(8.4, 2.6, 11, 1, true).translate(0, 14.9, 0).rotateX(0), 2)]) },
    { mat: wildMat([['#25304a', '#050a10'], ['#2f5568', '#14505a'], ['#ffb45a', '#d87a24'], ['#456a78', '#1c6a70']], .7),
      geo: merge([[0, 3.4, 0, 3.9], [4.6, 2.3, 1.4, 2.7], [-2.2, 1.9, 4.2, 2.2]].flatMap(([x, y, z, r], i) => [cell(new THREE.IcosahedronGeometry(r, 1).scale(1, .92, 1).translate(x, y, z), 1), cell(new THREE.CylinderGeometry(r * .3, r * .42, r * .5, 7).translate(x, y + r * .92, z), 2)])) },
  ];
  const SECT = 8, bucket = kinds.map(() => Array.from({ length: SECT }, () => [])), NW = 6400;
  const titans = [[-430, 270, 150], [400, 400, 135], [-250, 780, 185], [330, 900, 170], [640, -110, 165], [-650, -190, 200], [500, -640, 215], [-520, -780, 180], [110, -660, 145], [930, 430, 205], [-990, 540, 225], [-230, 1560, 200], [440, 1700, 235], [1320, -600, 250], [-1270, -900, 240], [210, -1520, 255], [-740, 1280, 175], [980, 1230, 210]].map(([x, z, h]) => ({ x, z, h, r: h * .4, s: h * .062 }));
  for (let i = 0, n = 0; i < 26000 && n < NW; i++) {
    const a = R() * 6.283, d = 300 + Math.pow(R(), .85) * 2700, x = Math.cos(a) * d, z = Math.sin(a) * d, grove = noise2(x / 210 + 31, z / 210) + noise2(x / 70, z / 70 + 12) * .35;
    if (grove < -.12 + R() * .3 || T.normal(x, z, tmpV).y < .8 || Math.hypot(x - SPIRE.x, z - SPIRE.z) < 45 || titans.some(t => Math.hypot(t.x - x, t.z - z) < t.s * 2.2 + 6)) continue;
    const m = noise2(x / 330 + 80, z / 330 - 20) + (R() - .5) * .5, k = m > .16 ? 1 : m < -.3 ? 2 : 0, big = .55 + R() ** 2 * 1.25, y = H(x, z);
    bucket[k][Math.floor(a / 6.2832 * SECT) % SECT].push([x, y - .8, z, big, .85 + R() * .4, R() * 6.283, .7 + R() * .55]); n++;
    if (d < 1160) solid.add(x, z, [1.5, 1.4, 4][k] * big, [28, 21, 7][k] * big);
  }
  kinds.forEach((q, k) => bucket[k].forEach(l => { if (!l.length) return; const im = new THREE.InstancedMesh(q.geo, q.mat, l.length); l.forEach(([x, y, z, s, sy, a, c], i) => { im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(UP, a), V(s, s * sy, s))); im.setColorAt(i, C.setRGB(c, c, c * 1.1)); }); im.computeBoundingSphere(); g.add(im); }));
  // Titans: single caps up to 255 m tall, standing over the groves
  {
    const st = new THREE.LatheGeometry([[.1, -.06], [.062, .06], [.04, .35], [.036, .7], [.05, .93]].map(q => new THREE.Vector2(...q)), 16), top = new THREE.LatheGeometry([[.4, .9], [.385, .925], [.3, .985], [.17, 1.03], [.002, 1.05]].map(q => new THREE.Vector2(...q)), 30), gl = new THREE.LatheGeometry([[.05, .86], [.22, .895], [.398, .9]].map(q => new THREE.Vector2(...q)), 30);
    for (const q of [top, gl]) { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / .8 + .5, p.getZ(i) / .8 + .5); }
    for (const [geo, mat] of [[st, mats.stalk], [top, mats.capTop], [gl, mats.gill]]) { const im = new THREE.InstancedMesh(geo, mat, titans.length); titans.forEach((t, i) => im.setMatrixAt(i, M.compose(V(t.x, H(t.x, t.z), t.z), Q.setFromAxisAngle(UP, i * 2.1), V(t.h, t.h, t.h)))); im.computeBoundingSphere(); g.add(im); }
    for (const t of titans) if (Math.hypot(t.x, t.z) < 1160) solid.add(t.x, t.z, t.s, t.h);
  }
  // Tall breathing vents out in the wild: columns of light you can see from far off
  const wildVents = [[260, 560], [-330, 520], [-120, 1080], [560, 780], [-800, 60], [820, -380], [-300, -620], [330, -1050], [-1100, -330], [1150, 160], [60, 1900], [-560, 1750]].map(([x, z], i) => { const bm = makeBeamMat(), o = new THREE.Mesh(beamGeo, bm), s = 7 + (i % 4) * 2.5; o.position.set(x, H(x, z) - 2, z); o.scale.set(s, s * 1.7, s); bm.uniforms.uCol.value.set([0x28ffe0, 0xb860ff, 0x28ffe0, 0xffa040][i % 4]); g.add(o); return { bm, p: i * 1.7 }; });

  // ---- 6. Ribbed Spore-Bulb Clusters (28 sunflower-spiral clusters, ~340 bulbs) ----
  const bulbPts = [[.02, 0], [.52, .12], [.68, .48], [.44, .82], [.62, 1.0], [.38, 1.15], [.02, 1.22]].map(p => new THREE.Vector2(...p));
  const bulbG = new THREE.LatheGeometry(bulbPts, 9);
  const bulbs = [];
  for (let k = 0; k < 28; k++) {
    let cx, cz, tries = 0;
    do {
      const a = R() * 6.283, d = 52 + R() * 233; cx = Math.cos(a) * d; cz = Math.sin(a) * d;
    } while ((!nearAreaClear(cx, cz) || !solid.free(cx, cz, 3.6)) && ++tries < 20);
    if (tries >= 20) continue;
    const n = 9 + Math.floor(R() * 8), hMax = 2.0 + R() * 2.2;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = Math.sqrt(i) * .85, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (!solid.free(x, z, 2.2) && i === 0) continue;
      const h = Math.max(.9, hMax * (1 - d / (Math.sqrt(n) * 1.15)) * (.8 + R() * .4)), w = .65 + R() * .45;
      bulbs.push([x, z, w, h, R() * 6.283, R()]);
    }
    solid.add(cx, cz, Math.sqrt(n) * .82, hMax);
  }
  const bulbM = new THREE.MeshStandardMaterial({ color: 0x3b2c5a, emissive: 0x267e88, emissiveIntensity: .45, roughness: .65, envMapIntensity: .15 });
  const bulbI = new THREE.InstancedMesh(bulbG, bulbM, bulbs.length);
  bulbs.forEach(([x, z, w, h, a, tint], i) => {
    bulbI.setMatrixAt(i, M.compose(V(x, H(x, z) - .15, z), Q.setFromAxisAngle(UP, a), V(w, h, w)));
    bulbI.setColorAt(i, C.setHSL(.72 - tint * .24, .45, .36 + tint * .16));
  });
  bulbI.castShadow = bulbI.receiveShadow = true; bulbI.frustumCulled = false; g.add(bulbI);

  // ---- 7. Three Cover Ground-Detail Layers (all clear around parked ship) ----
  const shipPos = () => world.body.pos;
  const shipClear = (x, z, d) => Math.hypot(x - shipPos().x, z - shipPos().z) > d || (world.mode !== 'foot' && world.mode !== 'landed');
  const ventClear = (x, z, d) => !vents.some(v => Math.hypot(v.x - x, v.z - z) < d);

  // 7a. Tall Glowing Gill-Fronds (0.9 - 1.6 m)
  const frondG = merge([0, 1, 2, 3, 4].map(i => strip(1.1 + (i % 2) * .25, .28, .05, { seg: 5, tilt: 1.15, bend: -.75, yaw: i * 1.257 })));
  const frondM = sway(new THREE.MeshStandardMaterial({ color: 0x347488, emissive: 0x20a8a4, emissiveIntensity: .75, side: THREE.DoubleSide, roughness: .55, envMapIntensity: 0 }), .08, 1.5);
  const fronds = new Cover(g, {
    cell: 3.4, radius: 52, max: 650, seed: 11,
    parts: [{ geo: frondG, mat: frondM, shadow: true }],
    place: (x, z, r) => {
      if (Math.hypot(x, z) < 24 || noise2(x / 28 + 15, z / 28) < .08 || !shipClear(x, z, 9) || !ventClear(x, z, 3.2) || !solid.free(x, z, .6)) return null;
      return { y: H(x, z) - .04, s: .7 + hash2(x * 7, z * 7) * .7, tint: [.7 + r * .4, .9 + r * .25, 1] };
    },
  });

  // 7b. Mid Velvet Moss Tufts (0.45 m)
  const mossG = merge([0, 1, 2, 3, 4].map(i => strip(.52, .11, .02, { seg: 3, tilt: 1.25, bend: -.9, yaw: i * 1.257 })));
  const mossM = sway(new THREE.MeshStandardMaterial({ color: 0x2d4e66, emissive: 0x102a3c, emissiveIntensity: .35, side: THREE.DoubleSide, roughness: .88, envMapIntensity: 0 }), .1, 2.0);
  const moss = new Cover(g, {
    cell: 1.5, radius: 36, max: 1800, seed: 23,
    parts: [{ geo: mossG, mat: mossM }],
    place: (x, z, r) => {
      if (Math.hypot(x, z) < 16 || noise2(x / 20 + 60, z / 20) < -.08 || !shipClear(x, z, 8.5) || !ventClear(x, z, 2.6)) return null;
      return { y: H(x, z) - .02, s: .6 + hash2(x * 5, z * 5) * .75, tint: [.65 + r * .35, .85 + r * .25, .95] };
    },
  });

  // 7c. Tiny Luminous Spore-Pebbles (0.14 m)
  const pebG = new THREE.SphereGeometry(.12, 8, 6, 0, 6.283, 0, 1.75).toNonIndexed(); pebG.scale(1, .65, 1);
  const pebM = new THREE.MeshStandardMaterial({ color: 0x4a3b7a, emissive: 0x35d8c8, emissiveIntensity: .7, roughness: .5, envMapIntensity: 0 });
  const pebbles = new Cover(g, {
    cell: 1.6, radius: 28, max: 1200, seed: 37,
    parts: [{ geo: pebG, mat: pebM }],
    place: (x, z, r) => {
      if (noise2(x / 14 + 110, z / 14) < .02 || !shipClear(x, z, 8.5) || !ventClear(x, z, 2.2)) return null;
      const q = hash2(x * 9, z * 9);
      return { y: H(x, z) + .01, s: .5 + q, tint: q > .5 ? [.55, 1, .95] : [.9, .6, 1] };
    },
  });

  // ---- 8. Air Particles & Vent Plumes ----
  const spores = new Motes(world.scene, { n: 950, box: 42, size: .034, color: 0x7efce8, vel: [.45, .32, .25], wob: .9, add: true, glow: 1.5, alpha: .75 });
  const puffs = new Puffs(g, 90, true);

  // ---- 9. Point Lights (strictly 3 max: 2 on nearest vents + 1 soft canopy bounce) ----
  const ventLights = [0, 1].map(() => { const l = new THREE.PointLight(0x28ffe0, 0, 28, 1.6); g.add(l); return l; });
  const canopyLight = new THREE.PointLight(0x8862ff, 0, 34, 1.5); g.add(canopyLight);

  // ---- 10. Creatures: 7 Lantern Mantas (air) + 6 Cap-Striders (ground) ----
  const mantas = Array.from({ length: 7 }, (_, i) => {
    const o = makeManta(i + 1, tx.bioSpots), sc = .8 + R() * .45; o.scale.setScalar(sc); g.add(o);
    const aroundSpire = i >= 5;
    return { o, cx: aroundSpire ? SPIRE.x : (R() - .5) * 140, cz: aroundSpire ? SPIRE.z : (R() - .5) * 140, r: aroundSpire ? 55 + (i - 5) * 28 : 65 + i * 11, h: aroundSpire ? 44 + (i - 5) * 14 : 18 + R() * 18, sp: (.08 + R() * .05) * (i % 2 ? 1 : -1), p: i * .92 };
  });

  for (let i = 0; i < 6; i++) { const o = makeManta(i + 20, tx.bioSpots); o.scale.setScalar(3.4 + R() * 2.4); g.add(o); const a = i * 1.05 + .5; mantas.push({ o, cx: Math.cos(a) * 240, cz: 330 + Math.sin(a) * 420, r: 170 + i * 42, h: 130 + (i % 3) * 38, sp: .045 * (i % 2 ? 1 : -1), p: i * 2.1 }); }

  const striders = Array.from({ length: 6 }, (_, i) => {
    const o = makeCapStrider(i + 1, tx.bioSpots), sc = .75 + R() * .45; o.scale.setScalar(sc); g.add(o);
    const a = i * 1.05 + .4, d = 72 + (i % 3) * 44, hx = Math.cos(a) * d, hz = Math.sin(a) * d;
    return { o, x: hx, z: hz, hx, hz, gx: hx, gz: hz, a: R() * 6.283, v: 0, wait: R() * 4 };
  });

  // Position elevated minerals onto their Canopy Platform tops (safe to run multiple times)
  let placedNodes = false;
  const placeMineralsOnCaps = () => {
    const nodes = world.surface?.nodes; if (!nodes?.length) return;
    placedNodes = true;
    const siteCaps = {}; for (const c of caps) if (c.site != null) siteCaps[c.site] = c;
    const idxCount = {};
    for (const n of nodes) {
      const c = siteCaps[n.site]; if (!c) continue;
      const idx = idxCount[n.site] = (idxCount[n.site] || 0) + 1;
      const a = idx * 2.39996 + n.site * 1.1, d = 1.6 + Math.sqrt(idx / 7) * (c.r - 3.6);
      n.x = c.x + Math.cos(a) * d; n.z = c.z + Math.sin(a) * d;
      const y = capTopY(c, n.x, n.z);
      n.capY = y; n.capX = c.x; n.capZ = c.z; n.capR = c.r; n.g.position.set(n.x, y - .06, n.z);
    }
  };

  // Reusable colors for vent lights / shaders
  const colUp = new THREE.Color(0x28ffe0), colWarn = new THREE.Color(0xffaa22), colRot = new THREE.Color(0xff3820), colTmp = new THREE.Color();
  let extraDrain = 0;

  return {
    group: g, extra: [spores.p], drain: 1,
    landed() { placeMineralsOnCaps(); },
    roof: (x, z) => {
      let top = 0;
      for (const c of caps) if (Math.hypot(x - c.x, z - c.z) < c.r + 10) top = Math.max(top, c.h + 7);
      if (Math.hypot(x - SPIRE.x, z - SPIRE.z) < 28) top = Math.max(top, SPIRE.h + 12);
      for (const t of titans) if (Math.hypot(x - t.x, z - t.z) < t.r + 12) top = Math.max(top, t.h * 1.05 + 12);
      if (!top && Math.hypot(x, z) > 50) solid.near(x, z, q => { if (Math.hypot(q.x - x, q.z - z) < q.r + 8) top = Math.max(top, q.h + 7); });
      return top;
    },
    floor: H,
    canLand: (x, z) => {
      if (Math.hypot(x, z) < 38) return true;
      if (caps.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 9)) return false;
      if (vents.some(v => Math.hypot(x - v.x, z - v.z) < 10)) return false;
      if (bridges.some(b => Math.hypot(x - b.cx, z - b.cz) < b.len * .5 + 8)) return false;
      return solid.free(x, z, 8.5);
    },
    noLand: 'Too close to the giant fungi or vents. Land on the open basin floor.',
    ground(x, z, base) {
      if (world.mode !== 'foot') return base;
      const py = world.walker.pos.y;
      let best = base;
      for (const c of caps) {
        const ty = capTopY(c, x, z);
        if (ty > best && py >= ty - 1.35) best = ty;
      }
      for (const b of bridges) {
        const by = bridgeYAt(b, x, z);
        if (by > best && py >= by - 1.35) best = by;
      }
      return best;
    },
    resolve(p) {
      solid.near(p.x, p.z, s => {
        if (p.y - H(s.x, s.z) > s.h) return;
        const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), r = s.r + .35;
        if (d < r && d > .001) { p.x = s.x + dx / d * r; p.z = s.z + dz / d * r; }
      });
    },
    cam(p, from) {
      for (const c of caps) {
        if (from.y >= c.y - .4) {
          const ty = capTopY(c, p.x, p.z);
          if (ty > -1e8 && p.y < ty + .35) p.y = ty + .35;
        }
      }
    },
    air(w) {
      w.hemi.groundColor.set(0x281c44);
      audio.level('wind', w.mode === 'foot' ? .09 + .03 * Math.sin(clock.value * .5) : 0, 240 + Math.sin(clock.value * .33) * 60);
    },
    update(dt, t, w) {
      if (!placedNodes) placeMineralsOnCaps();
      const c = w.camera, on = w.mode === 'foot', p = on ? w.walker.pos : c.position;
      const low = c.position.y - H(c.position.x, c.position.z) < 140;
      g.visible = c.position.y < 32000;
      spores.visible = low;
      fronds.m[0].visible = moss.m[0].visible = pebbles.m[0].visible = low;
      if (low) { spores.update(c); fronds.update(p); moss.update(p); pebbles.update(p); }

      // Lock elevated minerals while the robot is off that cap so they must be reached on top
      if (on && w.surface?.nodes) {
        for (const n of w.surface.nodes) if (n.capY != null) n.locked = p.y < n.capY - 1.5 || Math.hypot(p.x - n.capX, p.z - n.capZ) > n.capR + 1.2;
      }

      // Great Spore Spire rising bioluminescent rings
      spire.heart.material.opacity = .48 + .16 * Math.sin(t * 1.9);
      for (const r of spire.rings) {
        r.t = (r.t + dt * .12) % 1;
        r.m.position.y = 71 + r.t * 44;
        r.m.scale.setScalar(.85 + r.t * 2.2);
        r.rm.opacity = smooth(0, .15, r.t) * smooth(1, .35, r.t) * .62;
      }

      // Bellow-Vents: cycle visuals, updraft launch, rot-spore hazard, and 2 nearest PointLights
      extraDrain = Math.max(0, extraDrain - dt * .9);
      let d0 = 1e9, d1 = 1e9, v0 = null, v1 = null;
      for (const v of vents) {
        v.cd = Math.max(0, v.cd - dt); v.hurtCd = Math.max(0, v.hurtCd - dt);
        const st = ventPhase(t, v.ph);
        if (st.mode === 0) {
          colTmp.copy(colUp); v.bm.uniforms.uOp.value = .25 + st.k * .42; v.beam.scale.set(1, .8 + st.k * .45, 1);
        } else if (st.mode === 1) {
          colTmp.copy(colUp).lerp(colWarn, st.k); v.bm.uniforms.uOp.value = .32 + Math.abs(Math.sin(t * 18)) * .3; v.beam.scale.set(1.08, .55, 1.08);
        } else {
          colTmp.copy(colRot); v.bm.uniforms.uOp.value = .2 + st.k * .52; v.beam.scale.set(1.4, .34 + st.k * .24, 1.4);
        }
        v.coreM.color.copy(colTmp); v.bm.uniforms.uCol.value.copy(colTmp);

        const distV = Math.hypot(v.x - p.x, v.z - p.z);
        if (distV < d0) { d1 = d0; v1 = v0; d0 = distV; v0 = v; } else if (distV < d1) { d1 = distV; v1 = v; }

        if (low && distV < 58 && Math.random() < dt * (st.mode === 2 ? 7 : 5)) {
          puffs.emit(
            V(v.x + (Math.random() - .5) * 1.4, v.y + .7, v.z + (Math.random() - .5) * 1.4),
            V((Math.random() - .5) * (st.mode === 2 ? 4.2 : 1.1), st.mode === 0 ? 5.5 + Math.random() * 4 : st.mode === 1 ? 2.4 : 2.2 + Math.random() * 2, (Math.random() - .5) * (st.mode === 2 ? 4.2 : 1.1)),
            { color: st.mode === 0 ? 0x38ffe4 : st.mode === 1 ? 0xffbb33 : 0xff4422, life: st.mode === 0 ? 1.3 : .95, s0: .35, s1: st.mode === 2 ? 2.4 : 1.3, a: .55, g: st.mode === 0 ? -1.2 : 1.5 }
          );
        }

        if (on && distV < 2.25 && Math.abs(p.y - v.y) < 1.8) {
          if (st.mode === 0 && v.cd <= 0) {
            v.cd = .7;
            w.walker.vel.y = v.vy; w.walker.grounded = false;
            if (v.aim) {
              const ax = v.aim[0] - v.x, az = v.aim[1] - v.z, al = Math.hypot(ax, az) || 1;
              w.walker.vel.x += ax / al * 2.4; w.walker.vel.z += az / al * 2.4;
            }
            audio.tone(240, 680, .42, .14, 'sine'); audio.hiss(.34, .09, 900, 2400);
            input.rumble(.4, 110);
            for (let i = 0; i < 14; i++) puffs.emit(V(v.x + (Math.random() - .5) * 1.5, v.y + .8, v.z + (Math.random() - .5) * 1.5), V((Math.random() - .5) * 2.5, 6 + Math.random() * 5, (Math.random() - .5) * 2.5), { color: 0x48ffee, life: 1.1, s0: .4, s1: 1.6, a: .75, g: -1 });
          } else if (st.mode === 2 && v.hurtCd <= 0 && !w.surface.guard()) {
            v.hurtCd = 1.4; extraDrain = 1.8;
            const nx = (p.x - v.x) / (distV || 1), nz = (p.z - v.z) / (distV || 1);
            w.walker.vel.x = nx * 7.5; w.walker.vel.z = nz * 7.5; w.walker.vel.y = 4.2; w.walker.grounded = false;
            state.damage = clamp(state.damage + 8, 0, 95); save();
            audio.sfx('sizzle'); input.rumble(.75, 220); engine.shake = .45;
            ui.toast('Toxic spore blast! Wait for the cyan updraft.', 4);
          }
        }
      }
      this.drain = 1 + extraDrain;

      // Update 2 vent lights + 1 canopy bounce light (total 3 lights)
      [v0, v1].forEach((v, i) => {
        const l = ventLights[i];
        if (!v || !low) { l.intensity = 0; return; }
        l.position.set(damp(l.position.x, v.x, 6, dt), damp(l.position.y, v.y + 2.8, 6, dt), damp(l.position.z, v.z, 6, dt));
        l.color.copy(v.coreM.color); l.intensity = 42;
      });
      let bestC = caps[0], bestCd = 1e9;
      for (const cap of caps) { const d = Math.hypot(cap.x - p.x, cap.z - p.z); if (d < bestCd) { bestCd = d; bestC = cap; } }
      canopyLight.position.set(damp(canopyLight.position.x, bestC.x, 4, dt), damp(canopyLight.position.y, bestC.y + 2.2, 4, dt), damp(canopyLight.position.z, bestC.z, 4, dt));
      canopyLight.intensity = low && bestCd < 55 ? 26 : 0;

      puffs.update(dt);
      for (const v of wildVents) v.bm.uniforms.uOp.value = .16 + .2 * (.5 + .5 * Math.sin(t * .5 + v.p));

      // Animate Lantern Mantas
      for (const m of mantas) {
        const a = m.p + t * m.sp, x = m.cx + Math.cos(a) * m.r, z = m.cz + Math.sin(a) * m.r * .82;
        const y = H(x, z) + m.h + Math.sin(a * 2.5 + m.p) * 3.5;
        m.o.position.set(x, y, z);
        const vx = -Math.sin(a) * m.r * m.sp, vz = Math.cos(a) * m.r * .82 * m.sp;
        m.o.rotation.set(Math.cos(a * 2.5 + m.p) * .08, Math.atan2(-vx, -vz), Math.sign(m.sp) * .18);
      }

      // Animate Cap-Striders (graze, wander home territories, politely sidestep robot)
      for (const s of striders) {
        if (Math.hypot(s.x - p.x, s.z - p.z) > 220) continue;
        const dp = Math.hypot(s.x - p.x, s.z - p.z);
        if (on && dp < 9) {
          s.gx = s.x + (s.x - p.x) / (dp || 1) * 14; s.gz = s.z + (s.z - p.z) / (dp || 1) * 14; s.wait = 0;
        }
        const dx = s.gx - s.x, dz = s.gz - s.z, distG = Math.hypot(dx, dz);
        if (distG < 2) {
          s.v = damp(s.v, 0, 5, dt);
          if ((s.wait -= dt) <= 0) {
            const ang = (s.a + 1.4 + Math.sin(t + s.hx) * 1.6), rad = 14 + ((Math.abs(s.hx * 7 + t) % 1) * 26);
            s.gx = s.hx + Math.cos(ang) * rad; s.gz = s.hz + Math.sin(ang) * rad; s.wait = 3 + (Math.abs(s.hz) % 4);
          }
        } else {
          const wantA = Math.atan2(-dx, -dz);
          s.a += angDelta(s.a, wantA) * Math.min(1, dt * 3.2);
          s.v = damp(s.v, on && dp < 9 ? 3.2 : 1.7, 3, dt);
          const nx = s.x - Math.sin(s.a) * s.v * dt, nz = s.z - Math.cos(s.a) * s.v * dt;
          if (solid.free(nx, nz, 1.4) && Math.hypot(nx, nz) > 35) { s.x = nx; s.z = nz; } else s.wait = 0;
        }
        s.o.position.set(s.x, H(s.x, s.z), s.z); s.o.rotation.y = s.a;
        s.o.userData.step(dt, s.v);
      }
    },
  };
}
