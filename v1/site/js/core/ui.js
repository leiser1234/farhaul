// UI: panels, prompts, HUD and on-screen markers. Plain HTML on top of the 3D view.
import { input } from './input.js';
import { audio } from './audio.js';
import { engine } from './engine.js';
import { clamp, V } from './util.js';
const $ = id => document.getElementById(id); const el = (t, c, p, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; p?.append(e); return e; };
const marks = new Map(), tmp = V(); let cur = null, sel = 0, toastT = 0;
export const ui = {
  get open() { return !!cur; },
  // options: [{ label, note, disabled, action }]
  panel(p) { cur = p; sel = Math.max(0, p.options.findIndex(o => !o.disabled)); input.unlock(); input.wantLock = false; input.clear(); this.draw(); this.prompt(null); },
  draw() {
    const b = $('panel'); b.innerHTML = ''; b.className = 'show ' + (cur.side || 'right'); el('h2', '', b, cur.title); if (cur.text) el('p', 'lead', b, cur.text); const l = el('div', 'opts' + (cur.grid ? ' grid' : ''), b);
    cur.options.forEach((o, i) => { const q = el('button', 'opt' + (i === sel ? ' on' : ''), l); q.type = 'button'; if (o.swatch) el('i', 'sw', q).style.background = o.swatch; const s = el('span', '', q); el('b', '', s, o.label); if (o.note) el('small', '', s, o.note); q.disabled = !!o.disabled; q.onmouseenter = () => { if (!o.disabled && sel !== i) { sel = i; this.mark(); } }; q.onclick = () => { sel = i; this.choose(); }; }); el('p', 'keys', b, input.usingPad ? 'Stick or D-pad to move, A to choose' + (cur.locked ? '' : ', B to close') : 'Arrow keys and E, or click.' + (cur.locked ? '' : ' Esc closes.'));
  },
  mark() { [...$('panel').querySelectorAll('.opt')].forEach((q, i) => q.classList.toggle('on', i === sel)); audio.sfx('move'); },
  choose() { const o = cur?.options[sel]; if (!o || o.disabled) { audio.sfx('no'); return; } audio.sfx('ok'); if (!o.keep) this.close(true); o.action?.(); },
  close(silent) { const c = cur; cur = null; $('panel').className = ''; input.wantLock = true; if (input.everLocked) input.lock(); input.clear(); if (!silent) c?.onClose?.(); },
  update(dt) {
    if (cur) { const n = cur.options.length, cols = cur.grid ? 2 : 1, mv = d => { let i = sel; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!cur.options[i].disabled) break; } if (i !== sel) { sel = i; this.mark(); } }; if (input.eat('down')) mv(cols); if (input.eat('up')) mv(-cols); if (cur.grid) { if (input.eat('right')) mv(1); if (input.eat('left')) mv(-1); } const st = input.pad?.axes[1] || 0; if (Math.abs(st) > .6) { if (!this.rep || (this.rep -= dt) <= 0) { mv(Math.sign(st) * cols); this.rep = .24; } } else this.rep = 0; if (input.eat('interact')) this.choose(); else if ((input.eat('menu') || input.eat('back') || (input.usingPad && input.eat('jump'))) && !cur.locked) this.close(); }
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = '';
  },
  prompt(txt, key) { const p = $('prompt'); const s = txt ? `${key || input.key('E', 'A')}|${txt}` : ''; if (p.dataset.s === s) return; p.dataset.s = s; p.innerHTML = ''; if (txt) { el('kbd', '', p, s.split('|')[0]); el('span', '', p, txt); } p.className = txt ? 'show' : ''; },
  toast(txt, dur = 4) { $('toast').textContent = txt; $('toast').className = 'show'; toastT = dur; },
  objective(t, m) { const o = $('obj'), s = (m || '') + t; if (o.dataset.s === s) return; o.dataset.s = s; $('objm').textContent = m || ''; $('objt').textContent = t || ''; o.classList.toggle('hide', !t); },
  // stats: [{ k, v, bar, warn }]
  stats(list) { const s = $('stats'); while (s.children.length > list.length) s.lastChild.remove(); list.forEach((q, i) => { let r = s.children[i]; if (!r) { r = el('div', 'stat', s); el('label', '', r); el('output', '', r); el('i', '', el('div', 'bar', r)); } const [a, b, c] = r.children; if (a.textContent !== q.k) a.textContent = q.k; if (b.textContent !== q.v) b.textContent = q.v; c.style.display = q.bar == null ? 'none' : ''; if (q.bar != null) c.firstChild.style.width = clamp(q.bar) * 100 + '%'; r.classList.toggle('warn', !!q.warn); }); },
  hints(list) { const h = $('hints'), s = list.map(x => x.join('|')).join('~'); if (h.dataset.s === s) return; h.dataset.s = s; h.innerHTML = ''; for (const [k, t] of list) { const d = el('div', '', h); el('kbd', '', d, k); el('span', '', d, t); } },
  marker(id, pos, cam, label, kind = '') {
    let m = marks.get(id); if (!pos) { if (m) { m.remove(); marks.delete(id); } return; } if (!m) { m = el('div', 'mark ' + kind, $('marks')); el('i', '', m); el('span', '', m); marks.set(id, m); }
    tmp.copy(pos).project(cam); let x = tmp.x, y = tmp.y; const behind = tmp.z > 1 || tmp.copy(pos).applyMatrix4(cam.matrixWorldInverse).z > 0; if (behind) { x = -x; y = -.7; const k = Math.max(Math.abs(x), .01); x = Math.sign(x) * Math.max(k, .86); } x = clamp(x, -.86, .86); y = clamp(y, -.7, .8); m.style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px)`; if (m.lastChild.textContent !== label) m.lastChild.textContent = label;
  },
  clearMarks() { for (const m of marks.values()) m.remove(); marks.clear(); },
  hud(on) { document.body.classList.toggle('nohud', !on); },
};
