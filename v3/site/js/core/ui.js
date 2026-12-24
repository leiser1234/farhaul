// UI: menus (on ship screens, or as a card when there is no screen), prompts, HUD and markers.
import * as THREE from 'three';
import { input } from './input.js';
import { audio } from './audio.js';
import { clamp, V } from './util.js';
import { state, CARRY } from './state.js';
const $ = id => document.getElementById(id); const el = (t, c, p, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; p?.append(e); return e; };
const marks = new Map(), tmp = V(), ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); let cur = null, sel = 0, toastT = 0;
export const ui = {
  get open() { return !!cur; }, get onScreen() { return !!cur?.on; },
  // p: { title, text, options: [{ label, note, disabled, swatch, action }], on: Display, art, locked, grid, onClose }
  panel(p) { if (cur?.on) cur.on.menu = null; cur = p; sel = Math.max(0, p.options.findIndex(o => !o.disabled)); input.unlock(); input.wantLock = false; input.clear(); this.draw(); this.prompt(null); if (p.on) this.hush(); },
  keys() { return input.usingPad ? `Left stick to move, ${input.label('use')} to choose${cur.locked ? '' : `, ${input.label('cancel')} to go back`}` : `Arrow keys and E, or click${cur.locked ? '' : '. Q goes back'}`; },
  draw() {
    const b = $('panel'); b.innerHTML = ''; b.className = ''; if (cur.on) { cur.on.menu = { p: cur, sel, keys: this.keys() }; cur.on.due = 0; return; } b.className = 'show ' + (cur.side || 'center'); el('h2', '', b, cur.title); if (cur.text) el('p', 'lead', b, cur.text); const l = el('div', 'opts' + (cur.grid ? ' grid' : ''), b);
    cur.options.forEach((o, i) => { const q = el('button', 'opt' + (i === sel ? ' on' : ''), l); q.type = 'button'; const s = el('span', '', q); el('b', '', s, o.label); if (o.note) el('small', '', s, o.note); q.disabled = !!o.disabled; q.onmouseenter = () => { if (!o.disabled && sel !== i) { sel = i; this.mark(); } }; q.onclick = () => { sel = i; this.choose(); }; }); el('p', 'keys', b, this.keys());
  },
  mark() { if (cur.on) { cur.on.menu.sel = sel; cur.on.due = 0; } else [...$('panel').querySelectorAll('.opt')].forEach((q, i) => q.classList.toggle('on', i === sel)); audio.sfx('move'); },
  choose() { const o = cur?.options[sel]; if (!o || o.disabled) { audio.sfx('no'); return; } audio.sfx('ok'); this.close(true); o.action?.(); },
  close(silent) { const c = cur; if (c?.on) { c.on.menu = null; c.on.due = 0; } cur = null; $('panel').className = ''; input.wantLock = true; if (input.everLocked) input.lock(); input.clear(); if (!silent) c?.onClose?.(); },
  // cam: camera in use, so the mouse can point at a ship screen
  update(dt, cam) {
    if (cur) {
      const n = cur.options.length, cols = cur.grid ? 2 : 1, mv = d => { let i = sel; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!cur.options[i].disabled) break; } if (i !== sel) { sel = i; this.mark(); } }; if (input.eat('down')) mv(cols); if (input.eat('up')) mv(-cols); if (cur.grid) { if (input.eat('right')) mv(1); if (input.eat('left')) mv(-1); } const st = input.pad?.axes[1] || 0; if (Math.abs(st) > .6) { if (!this.rep || (this.rep -= dt) <= 0) { mv(Math.sign(st) * cols); this.rep = .26; } } else this.rep = 0;
      if (cur.on && cam && (input.mouse.moved || input.mouse.click)) { m2.set(input.mouse.x / innerWidth * 2 - 1, 1 - input.mouse.y / innerHeight * 2); ray.setFromCamera(m2, cam); const h = ray.intersectObject(cur.on.mesh)[0], i = h ? cur.on.hit(h.uv) : -1; input.canvas.style.cursor = i >= 0 ? 'pointer' : 'default'; if (i >= 0 && !cur.options[i].disabled) { if (i !== sel) { sel = i; this.mark(); } if (input.mouse.click) return this.choose(); } }
      if (input.eat('interact')) this.choose(); else if ((input.eat('back') || input.eat('menu')) && !cur.locked) { audio.sfx('move'); this.close(); }
    } else input.canvas && (input.canvas.style.cursor = '');
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = '';
  },
  // One or more prompts: prompt('Use the helm') or prompt([['A','Land here'],['B','Cancel']])
  prompt(txt, key) { const p = $('prompt'), l = !txt ? [] : Array.isArray(txt) ? txt : [[key || input.label('use'), txt]], s = l.map(q => q.join('|')).join('~'); if (p.dataset.s === s) return; p.dataset.s = s; p.innerHTML = ''; for (const [k, t] of l) { const d = el('div', '', p); el('kbd', '', d, k); el('span', '', d, t); } p.className = l.length ? 'show' : ''; },
  toast(txt, dur = 4) { $('toast').textContent = txt; $('toast').className = 'show'; toastT = dur; }, hush() { toastT = .01; },
  objective(t, m) { const o = $('obj'), s = (m || '') + t; if (o.dataset.s === s) return; o.dataset.s = s; $('objm').textContent = m || ''; $('objt').textContent = t || ''; o.classList.toggle('hide', !t); },
  // Battery, and anything being carried, is always on show.
  stats(list, { charging = false } = {}) {
    const b = state.battery; list = [{ k: charging ? 'Battery, charging' : 'Battery', v: Math.ceil(b) + '%', bar: b / 100, warn: b < 25 }, ...(state.bag.length && !list.some(q => q.k === 'Carrying') ? [{ k: 'Carrying', v: `${state.bag.length} of ${CARRY}`, bar: state.bag.length / CARRY }] : []), ...list];
    const s = $('stats'); while (s.children.length > list.length) s.lastChild.remove(); list.forEach((q, i) => { let r = s.children[i]; if (!r) { r = el('div', 'stat', s); el('label', '', r); el('output', '', r); el('i', '', el('div', 'bar', r)); } const [a, d, c] = r.children; if (a.textContent !== q.k) a.textContent = q.k; if (d.textContent !== q.v) d.textContent = q.v; c.style.display = q.bar == null ? 'none' : ''; if (q.bar != null) c.firstChild.style.width = clamp(q.bar) * 100 + '%'; r.classList.toggle('warn', !!q.warn); });
  },
  hints(list) { const h = $('hints'), s = list.map(x => x.join('|')).join('~'); if (h.dataset.s === s) return; h.dataset.s = s; h.innerHTML = ''; for (const [k, t] of list) { const d = el('div', '', h); el('kbd', '', d, k); el('span', '', d, t); } },
  marker(id, pos, cam, label, kind = '') {
    let m = marks.get(id); if (!pos) { if (m) { m.remove(); marks.delete(id); } return; } if (!m) { m = el('div', 'mark ' + kind, $('marks')); el('i', '', m); el('span', '', m); marks.set(id, m); }
    tmp.copy(pos).project(cam); let x = tmp.x, y = tmp.y; if (tmp.z > 1 || tmp.copy(pos).applyMatrix4(cam.matrixWorldInverse).z > 0) { x = -x; y = -.7; x = Math.sign(x) * Math.max(Math.abs(x), .86); } x = clamp(x, -.86, .86); y = clamp(y, -.7, .8); m.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px)`; if (m.lastChild.textContent !== label) m.lastChild.textContent = label;
  },
  clearMarks() { for (const m of marks.values()) m.remove(); marks.clear(); },
  hud(on) { document.body.classList.toggle('nohud', !on); },
};
