// Start-up, main loop, title screen and settings menu.
import { engine } from './core/engine.js';
import { input } from './core/input.js';
import { ui } from './core/ui.js';
import { audio } from './core/audio.js';
import { state, load, save, reset } from './core/state.js';
import { controls } from './core/controls.js';
import { ship } from './ship.js';
import { world } from './world.js';
import { clamp } from './core/util.js';

const $ = id => document.getElementById(id), nap = ms => new Promise(r => setTimeout(r, ms));
const manual = location.hash === '#manual';        // test mode: the tester steps the clock
let playing = false, last = 0, slow = 0, auto = true;
function settings(back) {
  const s = state.settings, on = b => b ? 'On' : 'Off', again = () => settings(back), set = (k, v) => () => { s[k] = v; save(); if (k === 'quality') { auto = false; engine.setQuality(v); } if (k === 'volume') audio.volume(v); again(); };
  ui.panel({ title: 'Settings', side: 'center', onClose: back, options: [
    { label: `Graphics: ${s.quality === 'high' ? 'High' : 'Fast'}`, note: s.quality === 'high' ? 'Glow and sharper image' : 'No glow, for slower computers', action: set('quality', s.quality === 'high' ? 'low' : 'high') },
    { label: `Look speed: ${s.sens.toFixed(1)}`, action: set('sens', s.sens >= 2 ? .4 : Math.round((s.sens + .2) * 10) / 10) }, { label: `Invert up and down: ${on(s.invert)}`, action: set('invert', !s.invert) },
    { label: `Sound: ${Math.round(s.volume * 100)}%`, action: set('volume', s.volume >= 1 ? 0 : Math.round((s.volume + .2) * 10) / 10) }, { label: `Controller rumble: ${on(s.rumble)}`, note: !input.pad ? '' : input.canRumble ? '' : 'The browser reports no rumble motor on this controller', action: () => { set('rumble', !s.rumble)(); input.rumble(1, 300); } }, { label: `Unlock everything: ${on(s.unlock)}`, note: 'For testing. All robots, and each planet uses its own mission', action: () => { set('unlock', !s.unlock)(); ship.room?.refresh?.(); } }, { label: 'Controller', note: 'See and change what each button does', action: () => pad(again) }, { label: 'Back', action: back }] });
}
function pad(back, teach) { controls.onClose = back; controls.show(input.findPad(), teach); }
function menu() {
  const L = a => input.label(a), k = input.usingPad ? `Left stick moves and turns, right stick looks. ${L('use')} uses things, ${L('cancel')} cancels.` : 'W A S D moves, the mouse looks around (click the view first). E uses things, Q cancels, H shows the controls.';
  ui.panel({ title: 'Menu', text: k, options: [{ label: 'Resume' }, { label: 'Controls', note: 'What each button does', action: () => pad(menu) }, { label: 'Settings', action: () => settings(menu) }, { label: 'Start over', note: 'Erases your progress', action: () => ui.panel({ title: 'Start over?', text: 'This erases your minerals and missions.', options: [{ label: 'Keep playing' }, { label: 'Erase and start over', action: () => { reset(); engine.go('ship', { room: 'control' }, 'Control room'); } }] }) }] });
}
function step(dt) {
  if (controls.open) { const p = input.findPad(); controls.update(p); input.clear(); return; }
  input.poll(dt); input.humming(dt); const pd = input.pad; if (pd && input.usingPad && !controls.taught(pd) && !pad.asked) { pad.asked = true; pad(null, true); return; } // first time this controller is used
  ui.update(dt, engine.current?.camera); const busy = ui.open; if (playing && !busy && !engine.busy && !ship.lockT) { if (input.eat('menu')) menu(); else if (input.eat('help')) pad(); }
  engine.step(dt); ui.layout(dt); ui.battery(playing); input.clear();
}
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (document.hidden) return; const dt = clamp(raw, .001, .05); step(dt); engine.render();
  // Drop to Fast graphics if the computer cannot keep up.
  if (playing && auto && state.settings.quality === 'high') { slow = raw > .042 && raw < .5 ? slow + raw : Math.max(0, slow - raw * .6); if (slow > 5) { auto = false; state.settings.quality = 'low'; engine.setQuality('low'); ui.toast('Switched to Fast graphics for a smoother picture. You can change it in Settings.', 6); } }
}
async function start() {
  const had = load(); await Promise.race([Promise.allSettled([document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('700 40px "Barlow Condensed"')]), nap(2500)]);
  try { engine.init($('view')); } catch (e) { $('play').textContent = 'Cannot start'; $('how').textContent = 'This browser could not start 3D graphics. Try Chrome or Edge on a computer.'; return; }
  engine.setQuality(state.settings.quality); input.init($('view')); await nap(30); ship.init(); await nap(10); world.init(); engine.register(ship); engine.register(world); engine.current = world; const loc = state.location; await nap(10); await world.enter({ mode: 'title' });
  const go = f => { audio.start(); if (f) reset(); $('title').hidden = true; playing = true; const first = f || !had; engine.go('ship', { room: 'control' }, 'Control room').then(() => { if (first) ui.toast('Walk to the helm and scan the planet.', 7); }); $('view').focus(); };
  const b = $('play'); b.disabled = $('opts').disabled = false; b.textContent = had ? 'Continue' : 'Start'; b.onclick = () => go(false); $('fresh').hidden = !had; $('fresh').onclick = () => go(true); $('ctl').onclick = () => pad(); $('ctl').disabled = false; $('opts').onclick = () => { audio.start(); $('title').hidden = true; settings(() => { ui.close(true); $('title').hidden = false; }); }; b.focus({ preventScroll: true });
  addEventListener('keydown', e => { if (e.code === 'Escape' && controls.open) controls.close(); });
  window.game = { controls, engine, state, input, ui, ship, world, step, start: () => go(false) };
  if (!manual) requestAnimationFrame(t => { last = t; frame(t); });
}
start();
