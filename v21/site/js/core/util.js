// Small helpers shared by every module.
import * as THREE from 'three';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDelta = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 2D value noise, used for terrain height.
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * 2 - 1;
}
export function fbm2(x, y, oct = 5) { let s = 0, a = .5; for (let i = 0; i < oct; i++) { s += a * noise2(x, y); const nx = x * 1.62 - y * 1.18 + 13.7, ny = x * 1.18 + y * 1.62 + 7.1; x = nx; y = ny; a *= .5; } return s; }
export function ridge2(x, y, oct = 5) { let s = 0, a = .5; for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(noise2(x, y)); s += a * n * n; const nx = x * 1.62 - y * 1.18 + 5.3, ny = x * 1.18 + y * 1.62 + 9.4; x = nx; y = ny; a *= .5; } return s; }

// Canvas textures
export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t;
}
let _glow, _puff;
export const glowTex = () => _glow ||= canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const puffTex = () => _puff ||= canvasTex(128, 128, (g) => { const R = rng(4); for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, s = 14 + R() * 18; const r = g.createRadialGradient(x, y, 0, x, y, s); r.addColorStop(0, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } });

// Pooled sprite particles: dust, sparks, vapour.
export class Puffs {
  constructor(parent, n = 70, additive = false) {
    this.p = []; this.i = 0;
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: additive ? glowTex() : puffTex(), transparent: true, depthWrite: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; parent.add(s); this.p.push({ s, t: 1, life: 1, v: V(), a: 1, s0: 1, s1: 2, g: 0 }); }
  }
  emit(pos, vel, { color = 0xffffff, life = 1.2, s0 = .3, s1 = 1.6, a = .5, g = 0 } = {}) { const q = this.p[this.i = (this.i + 1) % this.p.length]; q.s.position.copy(pos); q.v.copy(vel); q.t = 0; q.life = life; q.a = a; q.s0 = s0; q.s1 = s1; q.g = g; q.s.material.color.set(color); q.s.material.rotation = Math.random() * 6; q.s.visible = true; }
  update(dt) { for (const q of this.p) { if (!q.s.visible) continue; q.t += dt / q.life; if (q.t >= 1) { q.s.visible = false; continue; } q.v.y -= q.g * dt; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(lerp(q.s0, q.s1, q.t)); q.s.material.opacity = q.a * (1 - q.t) * Math.min(1, q.t * 8); } }
}
