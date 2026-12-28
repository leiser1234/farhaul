// Input: keyboard, mouse and gamepad become the same set of actions. Button choices live in controls.js.
import { clamp } from './util.js';
import { state } from './state.js';
import { controls, actions, spoken } from './controls.js';
const keys = new Set(), once = new Set(); let mdx = 0, mdy = 0, drag = false, mouseTool = false, prev = {};
const KEYS = { KeyE: ['interact'], Enter: ['interact'], KeyV: ['view'], KeyR: ['scan'], Escape: ['esc'], KeyM: ['menu'], KeyH: ['help'], KeyQ: ['cancel', 'back'], Backspace: ['cancel', 'back'], Space: ['jump'], ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'], KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], KeyX: ['reset'], KeyG: ['charge'], KeyL: ['light'] };
const PRESS = { use: ['interact'], jump: ['jump', 'back'], cancel: ['cancel', 'back'], scan: ['scan'], charge: ['charge'], light: ['light'], view: ['view'], menu: ['menu'], help: ['help'], reset: ['reset'] };
export const input = {
  move: { x: 0, y: 0 }, turn: 0, look: { x: 0, y: 0 }, lift: 0, tool: false, run: false, ff: false, call: false, pad: null, locked: false, canvas: null, mouse: { x: 0, y: 0, moved: false, click: false },
  eat(a) { const h = once.has(a); once.delete(a); return h; }, clear() { once.clear(); this.mouse.click = this.mouse.moved = false; }, press(a) { once.add(a); },
  // Name of the button or key for an action, for prompts.
  label(a) { return this.usingPad ? spoken(controls.button(a)) : actions[a].key; },
  init(canvas) {
    this.canvas = canvas;
    addEventListener('keydown', e => { if (e.target.matches?.('input,select,textarea')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault(); if (!e.repeat) (KEYS[e.code] || []).forEach(a => once.add(a)); keys.add(e.code); this.usingPad = false; });
    addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouseTool = drag = false; });
    canvas.addEventListener('mousedown', e => { drag = true; if (e.button === 0) { this.mouse.click = true; if (this.locked || this.noLock) mouseTool = true; } this.lock(); });
    addEventListener('mouseup', () => { drag = mouseTool = false; });
    addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = true; if (this.locked || drag) { mdx += clamp(e.movementX, -120, 120); mdy += clamp(e.movementY, -120, 120); } });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.locked) { this.everLocked = true; this.fails = 0; } else if (this.playing && this.wantLock && document.hasFocus()) once.add('menu'); }); // Esc gives the mouse back, so open the menu too
    document.addEventListener('pointerlockerror', () => this.lockFail());
  },
  lock() { if (!this.playing || this.locked || this.noLock || !this.wantLock) return; try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { this.lockFail(); } },
  // Some embedded pages refuse mouse capture. Then dragging the mouse looks around instead.
  lockFail() { this.fails = (this.fails || 0) + 1; if (!this.everLocked && this.fails >= 2) this.noLock = true; },
  unlock() { if (!this.playing || this.locked) document.exitPointerLock?.(); },
  // A flight stick or throttle never takes over from a real gamepad.
  findPad() { let l = []; try { l = [...(navigator.getGamepads?.() || [])]; } catch { } const all = l.filter(q => q && q.connected && q.axes.length >= 2), std = all.filter(q => q.mapping === 'standard'), live = std.length ? std : all; return this.pad = live.find(q => q.buttons.some(b => b.pressed)) || live.find(q => q.index === this.pad?.index && q.id === this.pad?.id) || live[0] || null; },
  poll(dt) {
    const k = c => keys.has(c) ? 1 : 0, S = state.settings;
    this.move.x = k('KeyD') - k('KeyA'); this.move.y = k('KeyW') - k('KeyS'); this.turn = k('ArrowRight') - k('ArrowLeft'); this.look.x = mdx * .0023 * S.sens; this.look.y = mdy * .0023 * S.sens * (S.invert ? -1 : 1) + (k('ArrowDown') - k('ArrowUp')) * dt * 1.2; mdx = mdy = 0;
    this.lift = k('Space') - (k('KeyC') || k('ControlLeft')); this.run = !!(k('ShiftLeft') || k('ShiftRight')); this.hop = !!k('Space'); this.call = !!k('KeyB'); this.tool = !!k('KeyF') || mouseTool; this.ff = !!k('KeyT') || this.run; const p = this.findPad(); if (!p) return;
    const dz = v => Math.abs(v || 0) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, a = p.axes, r = controls.read(p), v = n => r[controls.button(n)] || 0; if (Object.values(r).some(q => q > .5) || a.slice(0, 4).some(q => Math.abs(q) > .4)) this.usingPad = true;
    this.move.y = clamp(this.move.y - dz(a[1]), -1, 1); this.turn = clamp(this.turn + dz(a[0]), -1, 1); this.look.x += dz(a[2]) * dt * 2.4 * S.sens; this.look.y += dz(a[3]) * dt * 1.8 * S.sens * (S.invert ? -1 : 1);
    this.lift = clamp(this.lift + v('up') - v('down'), -1, 1); if (v('mine') > .4) this.tool = true; if (v('jump') > .4) this.hop = true; if (v('run') > .4) this.run = true; if (v('summon') > .4) this.call = true; if (v('boost') > .4) this.ff = true;
    const hit = n => r[n] > .5 && !(prev[n] > .5); for (const n in PRESS) if (hit(controls.button(n))) PRESS[n].forEach(q => once.add(q)); for (const [n, q] of [['Up', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right', 'right']]) if (hit(n)) once.add(q); prev = r;
  },
  // rumble() is one sudden jolt. hum() is a steady shake: call it every frame for as long as it should last.
  rumble(strong = .5, ms = 100, weak = strong) { this.kick = ms / 1000; this.shakePad(strong, ms, weak); },
  hum(level) { this.humTo = Math.max(this.humTo || 0, clamp(level)); },
  humming(dt) { this.kick = Math.max(0, (this.kick || 0) - dt); this.humT = Math.max(0, (this.humT || 0) - dt); const l = this.humTo || 0; this.humTo = 0; if (l > .02 && !this.kick && !this.humT) { this.humT = .1; this.shakePad(l, 170, l * .8); } },
  get canRumble() { return !!(this.pad?.vibrationActuator?.playEffect || this.pad?.hapticActuators?.length); },
  shakePad(strong, ms, weak) { if (!state.settings.rumble) return; try { const v = this.pad?.vibrationActuator; if (v?.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) })?.catch?.(() => { }); else this.pad?.hapticActuators?.[0]?.pulse?.(clamp(strong), ms); } catch { } },
};
