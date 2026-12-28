// The big flat screen: when you use a screen in a room, its menu is drawn here instead, straight on the browser window at full sharpness.
// The screen in the room is a small tilted thing in a 3D picture, so letters on it are always stretched and softened. This one never is.
// It uses the same drawing code and the same proportions as the screen it stands for, so a menu looks the same in both places. Cockpit menus stay on the cockpit screen (`real: true` in ui.panel).
import { Display } from './displays.js';
const SIZE = { center: [.74, .7], right: [.55, .74] };   // most of the window it may take, as parts of its width and height
class Flat {
  constructor() { const c = this.canvas = document.createElement('canvas'); c.id = 'flat'; document.body.append(c); this.g = c.getContext('2d'); this.rects = []; this.next = 0; this.key = ''; }
  hit(e) { const r = this.canvas.getBoundingClientRect(); if (!this.on || !r.width) return -1; return Display.prototype.hit.call(this, { x: (e.x - r.left) / r.width, y: 1 - (e.y - r.top) / r.height }); }
  hide() { if (!this.on) return; this.on = null; this.key = ''; this.canvas.className = ''; }
  // d = the screen in the room, menu = { p, sel, keys }. Menus with a moving picture beside them are redrawn 20 times a second, the others only when something changes.
  show(d, menu, t) {
    const p = menu.p, side = p.at || 'center', [mw, mh] = SIZE[side], W = d.W, H = d.H, w = Math.round(Math.min(innerWidth * mw, innerHeight * mh * W / H)), h = Math.round(w * H / W), pr = Math.min(3, devicePixelRatio || 1), art = !p.wide && (p.art || d.art), key = [w, h, pr, side, menu.sel, menu.keys].join(); if (this.on === d && this.p === p && key === this.key && !(art && t >= this.next)) return;
    const c = this.canvas, cw = Math.round(w * pr), ch = Math.round(h * pr); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } if (this.key !== key) { c.style.width = w + 'px'; c.style.height = h + 'px'; } c.className = 'show ' + side; Object.assign(this, { on: d, p, key, W, H, art: d.art, menu, next: t + .05 });
    const g = this.g; g.setTransform(cw / W, 0, 0, ch / H, 0, 0); g.globalAlpha = 1; g.fillStyle = '#120d0a'; g.fillRect(0, 0, W, H); Display.prototype.drawMenu.call(this, g, W, H, t);
  }
}
let one; export const flat = { get it() { return one ||= new Flat(); }, hide() { one?.hide(); } };
