// Controller map. One place says which button does what, and every prompt on screen reads its button name from here.
// `buttons` below is the default layout. The player can change it on the Controller screen; changes are saved.
import { state, save } from './state.js';

// Every function in the game. group: functions in the same group can never share a button.
export const actions = {
  use: { group: 'both', name: 'Use, choose, confirm', key: 'E' },
  jump: { group: 'foot', name: 'Jump', key: 'Space' },
  scan: { group: 'foot', name: 'Scan for minerals', key: 'R' },
  mine: { group: 'foot', name: 'Mine (hold)', key: 'F' },
  charge: { group: 'foot', name: 'Place a charge, then set it off', key: 'G' },
  run: { group: 'foot', name: 'Run (hold)', key: 'Shift' },
  light: { group: 'foot', name: 'Flashlight on or off', key: 'L' },
  summon: { group: 'foot', name: 'Call the ship (hold)', key: 'B' },
  cancel: { group: 'fly', name: 'Cancel, autopilot off', key: 'Q' },
  up: { group: 'fly', name: 'Fly up (hold)', key: 'Space' },
  down: { group: 'fly', name: 'Fly down (hold)', key: 'C' },
  boost: { group: 'fly', name: 'Speed up (hold)', key: 'T' },
  view: { group: 'both', name: 'First or third person', key: 'V' },
  menu: { group: 'both', name: 'Menu', key: 'M' },
  help: { group: 'both', name: 'This controller screen', key: 'H' },
  reset: { group: 'both', name: 'Level the view', key: 'X' },
};
export const buttons = { use: 'A', jump: 'B', scan: 'X', mine: 'ZR', charge: 'L', run: 'ZL', light: 'R', summon: 'LS', cancel: 'B', up: 'ZR', down: 'ZL', boost: 'R', view: 'Y', menu: 'Plus', help: 'Minus', reset: 'RS' };
// Printed name of each raw button number, for the two common gamepad reports. Teaching the buttons replaces this.
const NINTENDO = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'], OTHER = ['A', 'B', 'X', 'Y', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'];
export const spoken = n => ({ Plus: '+', Minus: '−', LS: 'Left stick press', RS: 'Right stick press', Up: 'D-pad up', Down: 'D-pad down', Left: 'D-pad left', Right: 'D-pad right' }[n] || n);
const cfg = () => (state.settings.controls ||= { names: {}, map: {} });

const $ = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; p?.append(e); return e; };
const FACE = ['A', 'B', 'X', 'Y'], ALL = ['A', 'B', 'X', 'Y', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus'];
const SVG = `<svg viewBox="0 0 560 390" role="img" aria-label="Drawing of a game controller"><g class="sh"><path data-n="ZL" d="M92 52q8-34 56-38l44 0q8 0 8 10v22z"/><path data-n="ZR" d="M468 52q-8-34-56-38l-44 0q-8 0-8 10v22z"/><path data-n="L" d="M78 84q10-26 50-30l84-2v22z"/><path data-n="R" d="M482 84q-10-26-50-30l-84-2v22z"/></g>
<path class="bd" d="M128 82q152-24 304 0c44 8 62 44 76 108 15 66 26 132 12 158-16 28-52 24-78-8-22-28-34-52-60-56q-102-10-204 0c-26 4-38 28-60 56-26 32-62 36-78 8-14-26-3-92 12-158 14-64 32-100 76-108z"/>
<g class="st"><circle cx="150" cy="156" r="41"/><circle data-n="LS" data-ax="0" cx="150" cy="156" r="27"/><circle cx="346" cy="232" r="41"/><circle data-n="RS" data-ax="2" cx="346" cy="232" r="27"/></g>
<g class="dp"><path data-n="Up" d="M203 190h26v28l-13 12-13-12z"/><path data-n="Down" d="M203 276h26v-28l-13-12-13 12z"/><path data-n="Left" d="M173 220v26h28l12-13-12-13z"/><path data-n="Right" d="M259 220v26h-28l-12-13 12-13z"/></g>
<g class="bt"><circle data-n="X" cx="418" cy="120" r="20"/><circle data-n="A" cx="456" cy="156" r="20"/><circle data-n="B" cx="418" cy="192" r="20"/><circle data-n="Y" cx="380" cy="156" r="20"/><circle data-n="Minus" cx="226" cy="122" r="12"/><circle data-n="Plus" cx="334" cy="122" r="12"/></g>
<g class="tx"><text x="418" y="127">X</text><text x="456" y="163">A</text><text x="418" y="199">B</text><text x="380" y="163">Y</text><text x="226" y="128">−</text><text x="334" y="128">+</text><text x="140" y="38">ZL</text><text x="420" y="38">ZR</text><text x="146" y="74">L</text><text x="414" y="74">R</text></g></svg>`;

export const controls = {
  open: false, mode: '', prev: [],
  names(pad) { return cfg().names[pad.id] || (/057e|nintendo|switch|pro controller/i.test(pad.id) ? NINTENDO : OTHER); },
  button(a) {
    const m = cfg().map, n = m[a] || buttons[a]; if (!['charge', 'light', 'summon'].includes(a) || m[a]) return n; // a layout saved before these existed may already use the button
    const used = Object.keys(actions).filter(q => q !== a && actions[q].group !== 'fly').map(q => m[q] || buttons[q]); return used.includes(n) ? ['L', 'R', 'LS', 'RS', ...ALL].find(q => !used.includes(q)) || n : n;
  },
  taught(pad) { return !!cfg().names[pad.id] && !!cfg().sure?.[pad.id]; }, // `sure` is new in version 18: layouts taught before it could be wrong, so they are asked about once more
  sure(pad) { (cfg().sure ||= {})[pad.id] = 1; },
  // Many Switch style controllers tell the browser they are an Xbox one, so the letters cannot be guessed. One press of A settles it.
  letters(pad) { const n = this.names(pad); return n.indexOf('A') === 1 && n.indexOf('B') === 0 ? 'nintendo' : n.indexOf('A') === 0 && n.indexOf('B') === 1 ? 'xbox' : ''; },
  swap(pad) { const s = { A: 'B', B: 'A', X: 'Y', Y: 'X' }; cfg().names[pad.id] = this.names(pad).map(n => s[n] || n); this.sure(pad); save(); },
  // Raw values keyed by printed name, for this frame.
  read(pad) { const n = this.names(pad), o = {}; pad.buttons.forEach((b, i) => { const k = n[i] || 'Button ' + i; o[k] = Math.max(o[k] || 0, b.value || (b.pressed ? 1 : 0)); }); return o; },

  // ---- the Controller screen ----
  show(pad, teach = false) {
    this.open = true; this.pad = pad; const b = document.getElementById('pad'); b.innerHTML = ''; b.className = 'show'; const w = $('div', 'padbox', b), hd = $('header', '', w); $('h2', '', hd, 'Controller'); this.msg = $('p', 'msg', hd); this.body = $('div', 'pbody', w); this.left = $('div', 'pcol', this.body); this.pic = $('div', 'ppic', this.body); this.pic.innerHTML = SVG; this.right = $('div', 'pcol', this.body);
    const f = $('footer', '', w), bt = (t, fn, c) => { const q = $('button', c || '', f, t); q.type = 'button'; q.onclick = fn; return q; }; bt('Teach the buttons again', () => this.teach()); bt('Swap A with B, X with Y', () => { const p = this.pad; if (!p) return this.say('Plug in the controller and press any button first.'); this.mode = ''; this.swap(p); this.rows(); this.say('Swapped. Press A: it should light up as A in the picture.'); }); bt('Standard layout', () => { cfg().map = {}; save(); this.rows(); this.say('Standard layout restored.'); }); this.copyB = bt('Copy layout as text', () => this.copy()); bt('Done', () => this.close(), 'go'); this.txt = $('textarea', '', w); this.txt.hidden = true; this.txt.readOnly = true;
    this.mode = ''; this.rows(); if (teach && pad) this.teach(); else this.say(pad ? 'Press any button to see what it does. Click a function to move it to another button.' : 'No controller found yet. Plug it in or switch it on, then press any button.');
  },
  close() { this.open = false; this.leave = false; this.mode = ''; document.getElementById('pad').className = ''; save(); this.onClose?.(); this.onClose = null; },
  say(t) { this.msg.textContent = t; },
  uses(btn) { return Object.keys(actions).filter(a => this.button(a) === btn); },
  rows() {
    const put = (col, list) => { col.innerHTML = ''; for (const n of list) { const r = $('div', 'prow', col); r.dataset.n = n; $('b', '', r, { LS: 'Left stick', RS: 'Right stick' }[n] || spoken(n)); const s = $('span', '', r); const fixed = { LS: 'Walk, fly and turn. Pressing it in:', RS: 'Look around. Pressing it in:', Up: 'Move in menus', Down: 'Move in menus' }[n]; if (fixed) $('i', '', s, fixed); for (const a of this.uses(n)) { const g = actions[a].group, c = $('button', 'chip', s, (g === 'foot' ? 'On foot: ' : g === 'fly' ? 'Flying: ' : '') + actions[a].name); c.type = 'button'; c.title = 'Move this to another button'; c.onclick = () => { this.mode = 'bind'; this.act = a; this.say(`Press the button you want for "${actions[a].name}".`); }; } if (!fixed && !this.uses(n).length) $('i', '', s, 'Not used'); } };
    put(this.left, ['ZL', 'L', 'Minus', 'LS', 'Up', 'Down']); put(this.right, ['ZR', 'R', 'Plus', 'X', 'A', 'B', 'Y', 'RS']);
  },
  teach() { if (!this.pad) return this.say('Plug in the controller and press any button first.'); this.mode = 'teach'; this.wait = true; this.step = 0; this.list = this.pad.mapping === 'standard' ? FACE : ALL; this.got = {}; this.ask(); },
  ask() { this.say(`Press the button marked ${spoken(this.list[this.step])} on your controller.`); this.pic.querySelectorAll('.ask').forEach(q => q.classList.remove('ask')); this.pic.querySelector(`[data-n="${this.list[this.step]}"]`)?.classList.add('ask'); },
  raw(i) { // a raw button has just been pressed
    if (this.mode === 'taught') { if (this.names(this.pad)[i] === 'A') this.leave = true; return; }
    if (this.mode === 'teach') {
      if (this.pad.mapping === 'standard' && i > 3) return; // not one of the four lettered buttons
      if (this.step === 0 && this.pad.mapping === 'standard' && i < 2) { cfg().names[this.pad.id] = [...(i ? NINTENDO : OTHER)]; return this.done(); } // the usual two kinds: the other letters follow from A
      if (Object.values(this.got).includes(i)) return; this.got[this.list[this.step]] = i; if (++this.step < this.list.length) return this.ask(); const base = [...(this.pad.mapping === 'standard' ? OTHER : [])], taken = new Set(Object.keys(this.got)); for (let k = 0; k < base.length; k++) if (taken.has(base[k])) base[k] = null; for (const n in this.got) base[this.got[n]] = n;
      const left = FACE.filter(n => !base.includes(n)); for (let k = 0; k < Math.max(base.length, 17); k++) base[k] ||= left.shift() || 'Button ' + k; cfg().names[this.pad.id] = base; this.done();
    } else if (this.mode === 'bind') {
      const n = this.names(this.pad)[i], a = this.act, old = this.button(a), G = actions[a].group, clash = Object.keys(actions).find(q => q !== a && this.button(q) === n && (actions[q].group === G || actions[q].group === 'both' || G === 'both')); if (['Up', 'Down', 'Left', 'Right', 'Home'].includes(n)) return this.say('The D-pad is kept for menus. Press a different button.'); cfg().map[a] = n; if (clash) cfg().map[clash] = old; save(); this.mode = ''; this.rows(); this.say(`"${actions[a].name}" is now ${spoken(n)}.` + (clash ? ` "${actions[clash].name}" moved to ${spoken(old)}.` : ''));
    }
  },
  done() { this.sure(this.pad); save(); this.mode = 'taught'; this.leave = false; this.pic.querySelectorAll('.ask').forEach(q => q.classList.remove('ask')); this.rows(); this.say('All set. Every prompt in the game now matches your buttons. Press A to go on, or any other button to check it.'); },
  update(pad) {
    if (pad) { const isNew = !this.pad; this.pad = pad; if (isNew) { this.rows(); this.say('Controller found. Press any button to see what it does.'); if (!this.taught(pad)) this.teach(); } } if (!pad) return; const v = pad.buttons.map(b => b.value || (b.pressed ? 1 : 0)); let hit = -1; v.forEach((x, i) => { if (x > .5 && !(this.prev[i] > .5)) hit = i; }); this.prev = v; if (this.wait && v.every(x => x < .3)) this.wait = false; if (this.leave && v.every(x => x < .3)) { this.leave = false; return this.close(); } if (hit >= 0 && !(this.mode === 'teach' && this.wait)) this.raw(hit); // the press that woke the controller is not an answer
    const r = this.read(pad); document.querySelectorAll('#pad [data-n]').forEach(e => { const on = r[e.dataset.n] > .3; e.classList.toggle('on', on); if (e.dataset.ax) e.setAttribute('transform', `translate(${(pad.axes[+e.dataset.ax] || 0) * 13} ${(pad.axes[+e.dataset.ax + 1] || 0) * 13})`); });
  },
  text() { const L = ['Far Haul controller layout', 'Controller: ' + (this.pad?.id || 'none'), '']; for (const a in actions) L.push(`${actions[a].name}${actions[a].group === 'foot' ? ' (on foot)' : actions[a].group === 'fly' ? ' (flying)' : ''}: ${spoken(this.button(a))}   [keyboard ${actions[a].key}]`); if (this.pad) L.push('', 'Raw button numbers: ' + this.names(this.pad).map((n, i) => `${i}=${n}`).join(' ')); return L.join('\n'); },
  copy() { this.txt.value = this.text(); this.txt.hidden = false; this.txt.select(); const ok = () => this.say('Copied. Paste it in the chat with any changes you want.'), no = () => this.say('Select the text below and copy it.'); try { navigator.clipboard.writeText(this.txt.value).then(ok, no); } catch { no(); } },
};
