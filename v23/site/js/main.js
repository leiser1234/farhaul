// Start-up, main loop, title screen and settings menu.
import { engine } from './core/engine.js';
import { input } from './core/input.js';
import { ui } from './core/ui.js';
import { audio } from './core/audio.js';
import { state, load, save, reset, saved, setPlace, hold, slots, VERSION } from './core/state.js';
import { ships, TEST_SHIPS } from './data/ships.js';
import { handling } from './data/handling.js';
import { TEST_SCOUT } from './data/robots.js';
import { SLOTS, slot, anySlot, saveSlot, loadSlot, putSlot, loadData, current, when } from './core/saves.js'; import { exportSave, pickFile, unpack, mayAsk } from './core/files.js';
import { planets } from './data/planets.js';
import { rooms } from './data/rooms.js';
import { controls } from './core/controls.js';
import { ship } from './ship.js';
import { world } from './world.js';
import { clamp } from './core/util.js';

const $ = id => document.getElementById(id), nap = ms => new Promise(r => setTimeout(r, ms));
const manual = location.hash === '#manual';        // test mode: the tester steps the clock
let playing = false, last = 0, slow = 0, auto = true, sinceSave = 0;
function settings(back) {
  const s = state.settings, on = b => b ? 'On' : 'Off', again = () => settings(back), set = (k, v) => () => { s[k] = v; save(); if (k === 'quality') { auto = false; engine.setQuality(v); } if (k === 'volume') audio.volume(v); again(); };
  ui.panel({ title: 'Settings', side: 'center', onClose: back, options: [
    { label: `Full access: ${on(s.unlock)}`, note: 'Every planet, robot and drill, with nothing to buy and no scan needed', action: () => { set('unlock', !s.unlock)(); if (s.unlock) { state.scanned = true; const u = ship.sky.body?.userData.u; if (u) u.uTarget.value = 1; save(); } ship.room?.refresh?.(); } },
    ...(TEST_SCOUT ? [{ label: `Test Scout: ${on(s.testScout)}`, note: 'The Scout can do everything the other robots can', action: () => { set('testScout', !s.testScout)(); if (state.bag.length > hold()) ui.toast('You keep what you are carrying.', 3); ship.setBody(); if (engine.current === world && world.bot) { const v = world.bot.visible; world.newBot(); world.bot.visible = v; } } }] : []),
    ...(TEST_SHIPS ? [(() => { const l = Object.keys(ships), to = l[(l.indexOf(state.ship) + 1) % l.length], air = engine.current === world && planets[state.location]?.sky && !ships[to].hover, fits = slots() <= ships[to].bays && !air; return { label: `Ship: ${ships[state.ship].name}`, note: fits ? `${ships[state.ship].note} Press to change to the ${ships[to].name}` : air ? `The ${ships[to].name} cannot hover here. Go back to the mothership first` : `Unload first: the ${ships[to].name} holds ${ships[to].bays} capsules`, disabled: !fits, action: () => { state.ship = to; save(); again(); } }; })()] : []),
    { label: `Flight handling: ${s.handling === 'own' ? 'Automatic' : handling[s.handling]?.name}`, note: s.handling === 'own' ? `Each ship has its own. The ${ships[state.ship].name} uses the ${handling[ships[state.ship].handling].name.toLowerCase()} one` : s.handling === 'original' ? 'As it was before version 16' : 'Holds corners, brakes hard, lands softly', action: () => { const l = ['own', ...Object.keys(handling).filter(k => !handling[k].race)]; set('handling', l[(l.indexOf(s.handling) + 1) % l.length])(); } },
    { label: `Graphics: ${s.quality === 'high' ? 'High' : 'Fast'}`, note: s.quality === 'high' ? 'Glow and sharper image' : 'No glow, for slower computers', action: set('quality', s.quality === 'high' ? 'low' : 'high') },
    { label: `Look speed: ${s.sens.toFixed(1)}`, action: set('sens', s.sens >= 2 ? .4 : Math.round((s.sens + .2) * 10) / 10) }, { label: `Invert up and down: ${on(s.invert)}`, action: set('invert', !s.invert) },
    { label: `Sound: ${Math.round(s.volume * 100)}%`, action: set('volume', s.volume >= 1 ? 0 : Math.round((s.volume + .2) * 10) / 10) }, { label: `Controller rumble: ${on(s.rumble)}`, note: !input.pad || input.canRumble ? '' : 'The browser reports no rumble motor on this controller', action: () => { set('rumble', !s.rumble)(); input.rumble(1, 300); } }, ...(input.pad && controls.letters(input.pad) ? [{ label: `Button letters: ${controls.letters(input.pad) === 'nintendo' ? 'A on the right' : 'A at the bottom'}`, note: 'Press to swap A with B, and X with Y', action: () => { controls.swap(input.pad); again(); } }] : []), { label: 'Controller', note: 'See and change what each button does', action: () => pad(again) }, { label: 'Back', action: back }] });
}
function pad(back, teach) { controls.onClose = back; controls.show(input.findPad(), teach); }

// ---- pause menu: opens over anything, and time stops while it is up ----
// Changing the ship in Settings puts you back in the same place, in the new ship.
const resume = () => { if (playing && world.mode !== 'race' && world.shipId !== state.ship) { save(); clean(); enterGame(); return; } ui.resume(); audio.pause(false); };
function pauseMenu(note) {
  if (!ui.paused) { ui.pause(); audio.pause(true); input.shakePad(0, 1, 0); }
  ui.panel({ title: 'Paused', text: note || 'The game also saves by itself as you play.', onClose: resume, options: [{ label: 'Resume', action: resume }, { label: 'Save game', action: () => saveMenu() }, { label: 'Load game', note: anySlot() ? '' : 'From a file. No slots saved yet', action: () => loadMenu(() => pauseMenu()) }, { label: 'Settings', action: () => settings(() => pauseMenu()) }, { label: 'Controls', note: 'What each button does', action: () => pad(() => pauseMenu()) }, { label: 'Main menu', note: 'Saves your place first', action: () => leave() }] });
}
const blocked = 'This browser is blocking saves, so your progress will be lost when you close the page.';
const slotList = (pick, empty) => Array.from({ length: SLOTS }, (_, i) => { const s = slot(i + 1); return { label: `Slot ${i + 1}`, note: s ? `${s.note}, ${when(s.time)}` : 'Empty', disabled: !s && !empty, action: () => pick(i + 1, s) }; });
function saveMenu() {
  const put = n => pauseMenu(saveSlot(n) ? `Saved in slot ${n}.` : blocked);
  ui.panel({ title: 'Save game', onClose: () => pauseMenu(), options: [...slotList((n, s) => s ? ui.panel({ title: `Replace slot ${n}?`, text: `It holds ${s.note}, ${when(s.time)}.`, onClose: saveMenu, options: [{ label: 'Replace it', action: () => put(n) }, { label: 'Keep it', action: saveMenu }] }) : put(n), true), { label: 'Export save file', note: 'Puts this game in a file, to play on another computer', action: () => sendFile(current(), saveMenu, note => pauseMenu(note)) }, { label: 'Back', action: () => pauseMenu() }] });
}
const lost = () => playing ? 'What you are playing now is lost, unless you have saved it in a slot or a file.' : saved() ? 'It takes the place of the game that Continue would open.' : '';
function loadMenu(back, text = '') { const again = t => loadMenu(back, t); ui.panel({ title: 'Load game', text: text || 'Pick a saved game. You can still change your mind on the next screen.', onClose: back, options: [...slotList((n, s) => confirmLoad(n, s, again), false), { label: 'Import save file', note: 'A game exported from another computer', action: () => openFile(again) }, { label: 'Back', action: back }] }); }
function confirmLoad(n, s, again) { const me = () => confirmLoad(n, s, again); ui.panel({ title: `Load slot ${n}?`, text: `${s.note}, ${when(s.time)}. ${lost()}`, onClose: () => again(), options: [{ label: 'Load this game', action: () => play(s.data) }, { label: 'Export save file', note: 'Puts this saved game in a file instead', action: () => sendFile(s, me, again) }, { label: 'Go back', action: () => again() }] }); }
function play(data) { clean(); loadData(data); enterGame(); }
// The browser opens its own window for files. It only does that after a key or a click, so a controller has to ask for one.
function byHand(title, back, go) { if (mayAsk()) return go(); ui.panel({ title, text: 'The browser does not let a controller open its file window. Click the button below with the mouse, or press Enter.', onClose: back, options: [{ label: 'Choose the file', action: () => byHand(title, back, go) }, { label: 'Go back', action: back }] }); }
const waiting = (title, back) => { const p = { title, text: 'Waiting for the file window.', onClose: back, options: [{ label: 'Go back', action: back }] }; ui.panel(p); return () => ui.showing(p); };
function sendFile(s, back, done) { byHand('Export save file', back, async () => { const here = waiting('Export save file', back); let r; try { r = await exportSave(s); } catch { r = null; } if (here()) done(!r ? 'The file could not be written. Try another folder.' : !r.ok ? 'Nothing was exported.' : r.asked ? `Exported as ${r.name}.` : `Exported as ${r.name}. Look in your Downloads folder.`); }); }
function openFile(again) { byHand('Import save file', () => again(), async () => { const here = waiting('Import save file', () => again()), text = await pickFile(); if (!here()) return; if (text === null) return again('Nothing was imported.'); const l = unpack(text); if (!l.length) return again('That file is not a Far Haul saved game.'); l.length === 1 ? imported(l[0], again) : ui.panel({ title: 'Which saved game?', onClose: () => again(), options: [...l.map(s => ({ label: s.note, note: when(s.time), action: () => imported(s, again) })), { label: 'Go back', action: () => again() }] }); }); }
function imported(s, again) {
  const me = () => imported(s, again), put = n => again(putSlot(n, s) ? `Imported to slot ${n}.` : blocked);
  ui.panel({ title: 'Import this game?', text: `${s.note}, ${when(s.time)}.`, onClose: () => again(), options: [{ label: 'Load this game', note: lost(), action: () => play(s.data) }, { label: 'Put it in a slot', note: 'Keeps it for later', action: () => ui.panel({ title: 'Which slot?', onClose: me, options: [...slotList((n, o) => o ? ui.panel({ title: `Replace slot ${n}?`, text: `It holds ${o.note}, ${when(o.time)}.`, onClose: me, options: [{ label: 'Replace it', action: () => put(n) }, { label: 'Keep it', action: me }] }) : put(n), true), { label: 'Back', action: me }] }) }, { label: 'Go back', action: () => again() }] });
}
// Stop everything that is going on, without finishing it.
function clean() { engine.current = null; engine.abort(); const f = $('fade'); f.style.opacity = 1; f.dataset.v = 1; f.firstElementChild.textContent = ''; ui.wipe(); audio.pause(false); audio.quiet(); audio.level('hum', 0); ship.reset(); world.reset(); input.clear(); }
async function leave(anyway) {
  if (!save() && anyway !== true) return ui.panel({ title: 'Leave without saving?', text: blocked, onClose: () => pauseMenu(), options: [{ label: 'Keep playing', action: resume }, { label: 'Leave anyway', action: () => leave(true) }] });
  clean(); load(); playing = input.playing = false; await title();
}

// ---- main menu ----
async function title() {
  await nap(30); await world.enter({ mode: 'title' }); engine.current = world; showTitle(true); engine.fade(0, .6);
}
function showTitle(on) { $('title').hidden = !on; if (!on) return; input.unlock(); const b = $('play'); b.textContent = saved() ? 'Continue' : 'Start'; $('fresh').hidden = !saved(); $('loadg').hidden = false; for (const q of document.querySelectorAll('#title button')) q.disabled = false; b.focus({ preventScroll: true }); }
const overTitle = f => () => { audio.start(); showTitle(false); f(() => { ui.close(true); showTitle(true); }); };
// Into the game, at the exact spot that was saved.
function enterGame(hello) {
  audio.start(); showTitle(false); playing = input.playing = true; sinceSave = 0; const a = state.at?.loc === state.location && (state.at.room || planets[state.location]?.ground) ? state.at : null, room = a?.room && rooms.some(r => r.id === a.room) ? a.room : 'control';
  const go = a && (a.fly || a.land) ? engine.go('world', { mode: 'resume', at: a }, planets[state.location].name) : a?.bay ? engine.go('world', { mode: 'bay' }, 'Transport ship') : engine.go('ship', { room, at: a?.x != null ? { x: a.x, z: a.z, yaw: a.yaw } : undefined }, rooms.find(r => r.id === room).name); if (hello) go.then(() => ui.toast('Walk to the helm and scan the planet.', 7)); $('view').focus();
}
function newGame() { ui.panel({ title: 'Start a new game?', text: 'This replaces the game that Continue would open. Games saved in slots are kept.', onClose: () => { ui.close(true); showTitle(true); }, options: [{ label: 'Go back', action: () => showTitle(true) }, { label: 'Start new game', action: () => { reset(); enterGame(true); } }] }); }
// The main menu works with a controller or the arrow keys too.
function titleKeys() { if ($('title').hidden || ui.open) return; const l = [...document.querySelectorAll('#title button')].filter(b => !b.hidden && !b.disabled), i = l.indexOf(document.activeElement), st = input.pad ? (Math.abs(input.pad.axes[1]) > .6 ? input.pad.axes[1] : Math.abs(input.pad.axes[0]) > .6 ? input.pad.axes[0] : 0) : 0, s = Math.sign(st), d = (input.eat('down') || input.eat('right') ? 1 : 0) - (input.eat('up') || input.eat('left') ? 1 : 0) + (s && s !== titleKeys.was ? s : 0); titleKeys.was = s; if (d && l.length) l[(Math.max(0, i) + d + l.length) % l.length].focus(); if (input.usingPad && input.eat('interact')) (l[i] || l[0])?.click(); }
function step(dt) {
  if (controls.open) { const p = input.findPad(); controls.update(p); input.clear(); return; }
  input.poll(dt); const pd = input.pad; if (pd && input.usingPad && !controls.taught(pd) && !pad.asked) { pad.asked = true; pad(null, true); return; } // first time this controller is used
  if (input.eat('esc')) input.press(ui.open && !ui.locked ? 'back' : 'menu');
  if (playing && input.eat('menu')) { if (ui.paused) resume(); else pauseMenu(); input.clear(); return; }
  if (ui.paused) { ui.update(dt, engine.current?.camera); ui.battery(true); input.clear(); return; }
  if (!playing) titleKeys(); input.humming(dt); ui.update(dt, engine.current?.camera); if (playing && !ui.open && !engine.busy && !ship.lockT && input.eat('help')) pad();
  engine.step(dt); ui.layout(dt); ui.battery(playing); input.clear(); if (playing && (sinceSave += dt) > 20) { sinceSave = 0; save(); }
}
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (document.hidden) return; const dt = clamp(raw, .001, .05); step(dt); engine.render();
  // Drop to Fast graphics if the computer cannot keep up.
  if (playing && auto && state.settings.quality === 'high') { slow = raw > .042 && raw < .5 ? slow + raw : Math.max(0, slow - raw * .6); if (slow > 5) { auto = false; state.settings.quality = 'low'; engine.setQuality('low'); ui.toast('Switched to Fast graphics for a smoother picture. You can change it in Settings.', 6); } }
}
async function start() {
  load(); await Promise.race([Promise.resolve(window.fontSheet).then(() => Promise.allSettled([document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('700 40px "Barlow Condensed"')])), nap(1500)]); // signs look best in the right font, but never wait long for it
  try { engine.init($('view')); } catch (e) { $('play').textContent = 'Cannot start'; $('how').textContent = 'This browser could not start 3D graphics. Try Chrome or Edge on a computer.'; return; }
  engine.setQuality(state.settings.quality); input.init($('view')); await nap(30); ship.init(); await nap(10); world.init(); engine.register(ship); engine.register(world); engine.current = world; const loc = state.location; await nap(10); await world.enter({ mode: 'title' });
  setPlace(() => playing ? engine.current?.place?.() : undefined);
  $('play').onclick = () => enterGame(!saved()); $('fresh').onclick = overTitle(newGame); $('loadg').onclick = overTitle(back => loadMenu(back)); $('opts').onclick = overTitle(settings); $('ctl').onclick = () => pad(); $('ver').textContent = 'Version ' + VERSION; showTitle(true);
  for (const e of ['pagehide', 'beforeunload']) addEventListener(e, () => { if (playing) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) save(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && controls.open) controls.close(); });
  window.game = { controls, engine, state, input, ui, ship, world, step, saveSlot, loadSlot, start: () => enterGame() };
  if (!manual) requestAnimationFrame(t => { last = t; frame(t); });
}
start();
