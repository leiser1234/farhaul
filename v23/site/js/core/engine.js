// Engine: renderer, module switching, timed sequences.
// A module is { name, enter(params), exit(), update(dt), views() -> [{scene,camera}, ...] }.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp } from './util.js';
import { setFine } from './displays.js';

// Spotlight shadows: with the logarithmic depth buffer Three.js writes the shadow map on a log scale but compares it on
// the normal one, so a lamp ends up shading everything. Shadow maps are drawn with plain depth instead. (The sun's are unaffected.)
THREE.ShaderLib.depth.fragmentShader = THREE.ShaderLib.depth.fragmentShader.replace('#include <logdepthbuf_fragment>', '');

export const engine = {
  modules: {}, current: null, time: 0, jobs: new Set(), busy: false, quality: 'high', shake: 0,
  init(canvas) {
    THREE.ShaderChunk.opaque_fragment += '\nif(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<1e6))gl_FragColor=vec4(0.,0.,0.,1.);'; // one bad pixel would otherwise black out the glow pass
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.autoClear = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const pm = new THREE.PMREMGenerator(r); this.envMap = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.passA = new RenderPass(new THREE.Scene(), new THREE.Camera());
    this.passB = new RenderPass(new THREE.Scene(), new THREE.Camera()); this.passB.clear = false; this.passB.clearDepth = true;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .32, .5, 1.25);
    for (const p of [this.passA, this.passB, this.bloom, new OutputPass()]) this.composer.addPass(p);
    this.resize(); addEventListener('resize', () => this.resize());
  },
  resize() {
    const w = innerWidth || 1280, h = innerHeight || 720, pr = this.quality === 'high' ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1) * .8;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(pr); this.composer.setSize(w, h); this.aspect = w / h;
  },
  setQuality(q) { this.quality = q; setFine(q === 'high' ? 2.4 : 1.4); this.renderer.shadowMap.enabled = true; this.resize(); },
  // Forget every running sequence. Whatever was waiting on one simply never continues.
  abort() { this.jobs.clear(); this.busy = false; this.shake = 0; },
  register(m) { this.modules[m.name] = m; },
  // Switch module behind a fade. Resolves once the new one is showing.
  async go(name, params = {}, label = '') {
    this.busy = true; await this.fade(1, .35, label);
    this.current?.exit?.(); this.current = this.modules[name];
    await this.modules[name].enter(params);
    await this.wait(label ? .55 : .1); this.busy = false; await this.fade(0, .5);
  },
  async fade(to, dur = .4, label = '') {
    const el = document.getElementById('fade'), from = +(el.dataset.v || 0); if (to) el.firstElementChild.textContent = label;
    await this.tween(dur, k => { const v = from + (to - from) * k; el.style.opacity = v; el.dataset.v = v; }); el.style.pointerEvents = to ? 'auto' : 'none';
  },
  // Game-time tween and wait, so cutscenes pause and fast-forward with the game.
  tween(dur, fn) { return new Promise(res => { const j = { t: 0, step: dt => { j.t += dt; const k = dur > 0 ? clamp(j.t / dur) : 1; fn(k); if (k >= 1) { this.jobs.delete(j); res(); } } }; this.jobs.add(j); }); },
  wait(d) { return this.tween(d, () => { }); },
  step(dt) { this.time += dt; for (const j of [...this.jobs]) j.step(dt); this.current?.update(dt); this.shake = Math.max(0, this.shake - dt * 1.6); },
  render() {
    const v = this.current?.views(); if (!v) return;
    for (const { camera } of v) { if (camera.aspect !== this.aspect) { camera.aspect = this.aspect; camera.updateProjectionMatrix(); } }
    if (this.quality === 'high') {
      this.passA.scene = v[0].scene; this.passA.camera = v[0].camera; this.passB.scene = v[1].scene; this.passB.camera = v[1].camera; this.composer.render();
    } else { const r = this.renderer; r.setRenderTarget(null); r.clear(); r.render(v[0].scene, v[0].camera); r.clearDepth(); r.render(v[1].scene, v[1].camera); }
  },
};
