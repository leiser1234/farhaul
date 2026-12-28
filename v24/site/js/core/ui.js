// UI: menus (on ship screens, or as a card when there is no screen), prompts, HUD and markers.
import * as THREE from 'three';
import { input } from './input.js';
import { audio } from './audio.js';
import { clamp, damp, V } from './util.js';
import { state, hold } from './state.js';
import { flat } from './flat.js';
import { engine } from './engine.js';
const $ = id => document.getElementById(id); const el = (t, c, p, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; p?.append(e); return e; };
const marks = new Map(), tmp = V(), ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); let cur = null, sel = 0, toastT = 0, toastAt = 0, held = [null, 0];
export const ui = {
  get open() { return !!cur; }, get onScreen() { return !!cur?.on; }, get locked() { return !!cur?.locked; }, paused: false,
  showing: p => cur === p,
  // Put aside whatever menu is open, and bring it back later.
  pause() { held = [cur, sel]; cur = null; this.paused = true; },
  resume() { this.paused = false; $('panel').className = ''; [cur, sel] = held; held = [null, 0]; input.clear(); if (cur) { input.unlock(); input.wantLock = false; this.draw(); } else { input.wantLock = true; if (input.everLocked) input.lock(); } },
  // Close everything without running anything.
  wipe() { if (cur?.on) cur.on.menu = null; if (held[0]?.on) held[0].on.menu = null; cur = null; held = [null, 0]; this.paused = false; $('panel').className = ''; this.clearMarks(); this.prompt(null); this.hints([]); this.objective(''); this.stats([]); this.hush(); },
  // p: { title, text, options: [{ label, note, disabled, swatch, action }], on: Display, art, locked, grid, onClose, real, at }
  // With `on`, the menu opens as a big flat screen (core/flat.js). at: 'right' leaves the left of the picture free. real: true draws it on the screen in the 3D world instead, for cockpits.
  panel(p) { if (cur?.on) cur.on.menu = null; cur = p; sel = p.options[p.sel] && !p.options[p.sel].disabled ? p.sel : Math.max(0, p.options.findIndex(o => !o.disabled)); input.unlock(); input.wantLock = false; input.clear(); this.draw(); this.prompt(null); if (p.on && performance.now() - toastAt > 400) this.hush(); this.sheet(); },
  keys() { const m = this.paused || !input.playing ? '' : `, ${input.label('menu')} for the menu`; return input.usingPad ? `Left stick to move, ${input.label('use')} to choose${cur.locked ? '' : `, ${input.label('cancel')} to go back`}${m}` : `Arrow keys and E, or click${cur.locked ? '' : ', Q to go back'}${m}`; },
  draw() {
    const b = $('panel'); b.innerHTML = ''; b.className = ''; if (cur.on) { cur.on.menu = { p: cur, sel, keys: this.keys(), flat: !cur.real }; cur.on.due = 0; return; } b.className = 'show ' + (cur.side || 'center'); el('h2', '', b, cur.title); if (cur.text) el('p', 'lead', b, cur.text); const l = el('div', 'opts' + (cur.grid ? ' grid' : ''), b);
    cur.options.forEach((o, i) => { const q = el('button', 'opt' + (i === sel ? ' on' : ''), l); q.type = 'button'; const s = el('span', '', q); el('b', '', s, o.label); if (o.note) el('small', '', s, o.note); q.disabled = !!o.disabled; q.onmouseenter = () => { if (!o.disabled && sel !== i) { sel = i; this.mark(); } }; q.onclick = () => { sel = i; this.choose(); }; }); el('p', 'keys', b, this.keys());
  },
  mark() { if (cur.on) { cur.on.menu.sel = sel; cur.on.due = 0; } else [...$('panel').querySelectorAll('.opt')].forEach((q, i) => q.classList.toggle('on', i === sel)); audio.sfx('move'); },
  choose() { const o = cur?.options[sel]; if (!o || o.disabled) { audio.sfx('no'); return; } audio.sfx('ok'); this.close(true); o.action?.(); },
  close(silent) { const c = cur; if (c?.on) { c.on.menu = null; c.on.due = 0; } cur = null; $('panel').className = ''; input.wantLock = true; if (input.everLocked) input.lock(); input.clear(); if (!silent) c?.onClose?.(); },
  // cam: camera in use, so the mouse can point at a ship screen
  sheet() { const on = !!cur?.on && !cur.real; if (on !== this.sheetOn) { this.sheetOn = on; document.body.classList.toggle('flat', on); } if (on) flat.it.show(cur.on, cur.on.menu, engine.time); else flat.hide(); },
  update(dt, cam) {
    if (cur) {
      const n = cur.options.length, cols = cur.grid ? 2 : 1, mv = d => { let i = sel; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!cur.options[i].disabled) break; } if (i !== sel) { sel = i; this.mark(); } }; if (input.eat('down')) mv(cols); if (input.eat('up')) mv(-cols); if (cur.grid) { if (input.eat('right')) mv(1); if (input.eat('left')) mv(-1); } const st = input.pad?.axes[1] || 0; if (Math.abs(st) > .6) { if (!this.rep || (this.rep -= dt) <= 0) { mv(Math.sign(st) * cols); this.rep = .26; } } else this.rep = 0;
      if (cur.on && !cur.real && (input.mouse.moved || input.mouse.click)) { const i = flat.it.hit(input.mouse); input.canvas.style.cursor = i >= 0 ? 'pointer' : 'default'; if (i >= 0 && !cur.options[i].disabled) { if (i !== sel) { sel = i; this.mark(); } if (input.mouse.click) return this.choose(); } } else if (cur.on && cam && (input.mouse.moved || input.mouse.click)) { m2.set(input.mouse.x / innerWidth * 2 - 1, 1 - input.mouse.y / innerHeight * 2); ray.setFromCamera(m2, cam); const h = ray.intersectObject(cur.on.mesh)[0], i = h ? cur.on.hit(h.uv) : -1; input.canvas.style.cursor = i >= 0 ? 'pointer' : 'default'; if (i >= 0 && !cur.options[i].disabled) { if (i !== sel) { sel = i; this.mark(); } if (input.mouse.click) return this.choose(); } }
      if (input.eat('interact')) this.choose(); else if (input.eat('back') && !cur.locked) { audio.sfx('move'); this.close(); }
    } else input.canvas && (input.canvas.style.cursor = '');
    this.sheet(); if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = '';
  },
  // One or more prompts: prompt('Use the helm') or prompt([['A','Land here'],['B','Cancel']])
  prompt(txt, key) { const p = $('prompt'), l = !txt ? [] : Array.isArray(txt) ? txt : [[key || input.label('use'), txt]], s = l.map(q => q.join('|')).join('~'); if (p.dataset.s === s) return; p.dataset.s = s; p.innerHTML = ''; for (const [k, t] of l) { const d = el('div', '', p); el('kbd', '', d, k); el('span', '', d, t); } p.className = l.length ? 'show' : ''; },
  toast(txt, dur = 4) { toastAt = performance.now(); $('toast').textContent = txt; $('toast').className = 'show'; toastT = dur; }, hush() { toastT = .01; },
  objective(t, m) { const o = $('obj'), s = (m || '') + t; if (o.dataset.s === s) return; o.dataset.s = s; $('objm').textContent = m || ''; $('objt').textContent = t || ''; o.classList.toggle('hide', !t); },
  // Anything being carried is always on show here. The battery has its own gauge.
  stats(list, { charging = false } = {}) {
    this.charging = charging; list = [...(state.bag.length && !list.some(q => q.k === 'Carrying') ? [{ k: 'Carrying', v: `${state.bag.length} of ${hold()}`, bar: state.bag.length / hold() }] : []), ...list];
    const s = $('stats'); while (s.children.length > list.length) s.lastChild.remove(); list.forEach((q, i) => { let r = s.children[i]; if (!r) { r = el('div', 'stat', s); el('label', '', r); el('output', '', r); el('i', '', el('div', 'bar', r)); } const [a, d, c] = r.children; if (a.textContent !== q.k) a.textContent = q.k; if (d.textContent !== q.v) d.textContent = q.v; c.style.display = q.bar == null ? 'none' : ''; if (q.bar != null) c.firstChild.style.width = clamp(q.bar) * 100 + '%'; r.classList.toggle('warn', !!q.warn); });
  },
  // The battery gauge sits above everything from the moment you start playing: walking, flying, docked, in menus and at the telescope.
  battery(on) { const e = $('batt'), b = state.battery, n = Math.ceil(b), k = on ? n + (this.charging ? 'c' : '') : 'off'; if (e.dataset.s !== k) { e.dataset.s = k; e.className = !on ? '' : 'show' + (b < 25 ? ' low' : '') + (this.charging ? ' chg' : ''); e.querySelector('output').textContent = n + '%'; e.querySelector('label').textContent = this.charging ? 'Charging' : 'Battery'; e.querySelector('i').style.width = clamp(b / 100) * 100 + '%'; } this.charging = false; },
  hints(list) { const h = $('hints'), s = list.map(x => x.join('|')).join('~'); if (h.dataset.s === s) return; h.dataset.s = s; h.innerHTML = ''; for (const [k, t] of list) { const d = el('div', '', h); el('kbd', '', d, k); el('span', '', d, t); } },
  marker(id, pos, cam, label, kind = '') {
    let m = marks.get(id); if (!pos) { if (m) { m.el.remove(); marks.delete(id); } return; } if (!m) { const e = el('div', 'mark ' + kind, $('marks')); m = { el: e, icon: el('i', '', e), line: el('b', '', e), span: el('span', '', e), dy: 0, w: 0, n: [...id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 0) }; marks.set(id, m); }
    if (m.text !== label) { if (m.text?.length !== label.length) m.w = 0; m.text = label; m.span.textContent = label; } tmp.copy(pos).applyMatrix4(cam.matrixWorldInverse); const vx = tmp.x, vy = tmp.y, back = tmp.z > 0; tmp.applyMatrix4(cam.projectionMatrix); let x = tmp.x, y = tmp.y; m.off = back || Math.abs(x) > .9 || y > .84 || y < -.74;
    if (m.off) { let dx = back ? vx : x, dy = back ? vy : y; const l = Math.hypot(dx, dy); if (l < 1e-4) { dx = 0; dy = -1; } const k = Math.min(.86 / Math.max(1e-6, Math.abs(dx)), (dy > 0 ? .72 : .66) / Math.max(1e-6, Math.abs(dy))); x = dx * k; y = dy * k; m.turn = Math.atan2(x * innerWidth, y * innerHeight); }
    m.x = (x * .5 + .5) * innerWidth; m.y = (-y * .5 + .5) * innerHeight;
  },
  // Runs once a frame, after everything has placed its markers. No label may cover another label, a prompt or a readout.
  // A marker for something in view keeps its symbol on the spot and only its label moves. One pointing off screen moves as a whole.
  layout(dt) {
    if (!marks.size) return; const G = 5, taken = []; for (const id of ['batt', 'stats', 'obj', 'prompt', 'hints']) { const r = $(id).getBoundingClientRect(); if (r.width && r.height) taken.push([r.left - G, r.top - G, r.right + G, r.bottom + G]); }
    const list = [...marks.values()].sort((a, b) => a.off - b.off || a.n - b.n); for (const m of list) if (!m.w) m.w = m.span.offsetWidth + 6; for (const m of list) if (!m.off) taken.push([m.x - 9, m.y - 9, m.x + 9, m.y + 9, m]);
    for (const m of list) {
      const h = m.off ? 44 : 24, top = m.off ? -13 : 10, x0 = Math.max(m.w / 2 + 6, Math.min(innerWidth - m.w / 2 - 6, m.x)), clear = d => !taken.some(r => r[4] !== m && x0 - m.w / 2 < r[2] && x0 + m.w / 2 > r[0] && m.y + top + d < r[3] && m.y + top + d + h > r[1]) && m.y + top + d > 4 && m.y + top + d + h < innerHeight - 4; let best = 0; const side = m.y > innerHeight * .5 ? -1 : 1, keep = Math.round((m.want || 0) / 6) * 6;
      if (keep && clear(keep) && !clear(0)) best = keep; else for (let i = 0; i <= 60; i++) { if (clear(i * 6 * side)) { best = i * 6 * side; break; } if (clear(-i * 6 * side)) { best = -i * 6 * side; break; } }
      m.want = best; m.dy = m.seen ? damp(m.dy, best, 14, dt) : best; m.seen = true; taken.push([x0 - m.w / 2 - G, m.y + top + best - 2, x0 + m.w / 2 + G, m.y + top + best + h + 2, m]); const ox = x0 - m.x, dy = Math.round(m.dy);
      m.el.classList.toggle('off', m.off); m.el.style.transform = `translate(${m.x + (m.off ? ox : 0)}px,${m.y + (m.off ? dy : 0)}px)`; m.icon.style.transform = m.off ? `rotate(${m.turn}rad)` : ''; m.span.style.transform = `translate(calc(-50% + ${m.off ? 0 : ox}px),${m.off ? 0 : dy}px)`; const L = m.off ? 0 : dy < -24 ? -dy - 26 : dy > 8 ? dy - 2 : 0; m.line.style.height = L + 'px'; m.line.style.top = dy < 0 ? dy + 32 + 'px' : '11px';
    }
  },
  clearMarks() { for (const m of marks.values()) m.el.remove(); marks.clear(); },
  hud(on) { document.body.classList.toggle('nohud', !on); },
};
