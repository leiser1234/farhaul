// Saved games: three slots you choose yourself, beside the automatic save in state.js.
import { state, snapshot, restore, save, fmt, isDone } from './state.js';
import { missions } from '../data/missions.js';
import { planets } from '../data/planets.js';
export const SLOTS = 3; const key = n => 'space-robot-slot-' + n;
export function slot(n) { try { return JSON.parse(localStorage.getItem(key(n)) || 'null'); } catch { return null; } }
export const anySlot = () => { for (let n = 1; n <= SLOTS; n++) if (slot(n)) return true; return false; };
// The game as it is now, ready for a slot or a file.
export const current = () => ({ time: Date.now(), note: `${fmt(state.credits)}, ${missions.filter(isDone).length} orders done, ${state.location === 'station' ? 'space station' : planets[state.location]?.name}`, data: snapshot() });
// Returns false if the browser would not store it.
export function putSlot(n, d) { try { const s = JSON.stringify(d); localStorage.setItem(key(n), s); return localStorage.getItem(key(n)) === s; } catch { return false; } }
export const saveSlot = n => putSlot(n, current()) && save();
export function loadData(d) { const keep = state.settings; restore(d); state.settings = keep; save(); }
export function loadSlot(n) { const s = slot(n); if (!s) return false; loadData(s.data); return true; }   // your settings and buttons stay as they are now
export const when = t => { const d = new Date(t), now = new Date(), c = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === now.toDateString() ? `today ${c}` : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${c}`; };
