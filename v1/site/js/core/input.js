// Input: keyboard, mouse and gamepad become the same set of actions.
import { clamp } from './util.js';
import { state } from './state.js';
const keys = new Set(), once = new Set(); let mdx = 0, mdy = 0, drag = false, mouseTool = false, prevPad = [];
export const input = {
  move: { x: 0, y: 0 }, turn: 0, look: { x: 0, y: 0 }, lift: 0, tool: false, run: false, ff: false, pad: null, locked: false, canvas: null, looking: false,
  pressed(a) { return once.has(a); }, eat(a) { const h = once.has(a); once.delete(a); return h; }, clear() { once.clear(); },
  press(a) { once.add(a); },
  init(canvas) {
    this.canvas = canvas;
    const map = { KeyE: 'interact', Enter: 'interact', KeyV: 'view', KeyR: 'scan', Escape: 'menu', KeyM: 'menu', Space: 'jump', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyX: 'reset', Backspace: 'back' };
    addEventListener('keydown', e => { if (e.target.matches?.('input,select')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault(); if (!e.repeat && map[e.code]) once.add(map[e.code]); keys.add(e.code); this.usingPad = false; });
    addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouseTool = drag = false; });
    canvas.addEventListener('mousedown', e => { drag = true; if (e.button === 0 && (this.locked || this.noLock)) mouseTool = true; this.lock(); });
    addEventListener('mouseup', () => { drag = mouseTool = false; });
    addEventListener('mousemove', e => { if (this.locked || drag) { mdx += clamp(e.movementX, -120, 120); mdy += clamp(e.movementY, -120, 120); } });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.locked) { this.everLocked = true; this.fails = 0; } });
    document.addEventListener('pointerlockerror', () => this.lockFail());
  },
  lock() { if (this.locked || this.noLock || !this.wantLock) return; try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { this.lockFail(); } },
  // Some embedded pages refuse mouse capture. Then dragging the mouse looks around instead.
  lockFail() { this.fails = (this.fails || 0) + 1; if (!this.everLocked && this.fails >= 2) this.noLock = true; },
  unlock() { if (this.locked) document.exitPointerLock?.(); },
  poll(dt) {
    const k = c => keys.has(c) ? 1 : 0, S = state.settings;
    this.move.x = k('KeyD') - k('KeyA'); this.move.y = k('KeyW') - k('KeyS'); this.turn = k('ArrowRight') - k('ArrowLeft');
    this.look.x = mdx * .0023 * S.sens; this.look.y = mdy * .0023 * S.sens * (S.invert ? -1 : 1) + (k('ArrowDown') - k('ArrowUp')) * dt * 1.2; mdx = mdy = 0;
    this.lift = k('Space') - (k('KeyC') || k('ControlLeft')); this.run = !!(k('ShiftLeft') || k('ShiftRight')); this.tool = !!k('KeyF') || mouseTool; this.ff = !!k('KeyT');
    const pads = navigator.getGamepads ? (() => { try { return [...navigator.getGamepads()]; } catch { return []; } })() : [], p = pads.find(q => q && q.connected && q.axes.length >= 4); this.pad = p || null; if (!p) return;
    const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, a = p.axes, nintendo = /057e|nintendo|switch|pro controller/i.test(p.id) !== !!S.swapAB;
    let B = p.buttons.map(b => b.value); if (nintendo) { [B[0], B[1]] = [B[1], B[0]];[B[2], B[3]] = [B[3], B[2]]; }
    if (B.some(v => v > .5) || a.some(v => Math.abs(v) > .4)) this.usingPad = true;
    this.move.y = clamp(this.move.y - dz(a[1]), -1, 1); this.turn = clamp(this.turn + dz(a[0]), -1, 1);
    this.look.x += dz(a[2]) * dt * 2.4 * S.sens; this.look.y += dz(a[3]) * dt * 1.8 * S.sens * (S.invert ? -1 : 1);
    this.lift = clamp(this.lift + (B[7] || 0) - (B[6] || 0), -1, 1); if (B[7] > .4) this.tool = true; if (B[10] > .5) this.run = true; if (B[5] > .5) this.ff = true;
    const names = ['interact', 'jump', 'back', 'view', 'scan', , , , 'menu', 'menu', , 'reset', 'up', 'down', 'left', 'right'];
    B.forEach((v, i) => { if (v > .5 && !(prevPad[i] > .5) && names[i]) once.add(names[i]); }); prevPad = B;
  },
  rumble(strong = .5, ms = 100, weak = strong) { if (!state.settings.rumble) return; try { this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => { }); } catch { } },
  key(kb, pad) { return this.usingPad ? pad : kb; },
};
