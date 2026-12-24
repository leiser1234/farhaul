// Game state: everything that is saved. Modules read and write this and nothing else of each other's.
import { missions } from '../data/missions.js';
import { resources } from '../data/resources.js';
const KEY = 'space-robot-save-1';
const fresh = () => ({ bag: [], location: 'moon', scanned: false, body: 'scout', battery: 100, damage: 0, transport: [], intake: [], bays: Array(10).fill(null), delivered: {}, mission: 0, mined: {}, focus: 'moon', stats: { trips: 0 } });
const defaults = { quality: 'high', sens: 1, invert: false, controls: null, rumble: true, volume: .6, first: false, unlock: false };
export const state = { ...fresh(), settings: { ...defaults } };
export const CARRY = 4;                       // minerals a robot carries, which is also one capsule
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { const set = { ...defaults, ...s.settings }; Object.assign(state, fresh(), s); state.settings = set; return true; } } catch { } return false; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { } }
export function reset() { const s = state.settings; Object.assign(state, fresh()); state.settings = s; save(); }
// Settings, "Unlock everything": all robots are free to use, and the current mission is the one for the planet you are at.
export const unlocked = need => state.settings.unlock || state.mission >= need;
export const mission = () => (state.settings.unlock && missions.find(m => m.planet === (state.location === 'station' ? state.focus : state.location))) || missions[state.mission];
export const missionNo = () => missions.indexOf(mission()) + 1;
export const SHIP_CHARGE = 60;               // the transport ship only tops the battery up to this
export const count = (list, res) => list.filter(c => c && c === res).length;
// Capsules of one mineral already handed in for a mission. (Version 2 saves kept a single number.)
export const given = (m, res) => state.delivered[m.id + ':' + res] ?? (Object.keys(m.need).length === 1 ? state.delivered[m.id] || 0 : 0);
export const isDone = m => Object.entries(m.need).every(([r, n]) => given(m, r) >= n);
export const wants = m => Object.entries(m.need).map(([r, n]) => `${n} capsule${n > 1 ? 's' : ''} of ${resources[r].name}`).join(' and ');
// What to do next, in words. Drives the objective line on the HUD.
export function objective(where) {
  const m = mission(); if (!m) return 'All current missions complete. More planets are on the way.'; if (isDone(m)) return where === 'surface' ? 'Mission done. Explore, or board and launch.' : 'Mission done. Set course for any planet.'; const list = Object.entries(m.need).map(([r, n]) => { const left = n - given(m, r); return { r, left, ship: count(state.transport, r), inn: count(state.intake, r), bay: count(state.bays, r) }; }), short = list.filter(q => q.bay + q.inn + q.ship < q.left);
  if (where === 'surface') return !short.length ? 'You have what you need. Board and launch.' : state.transport.length >= 3 ? 'The ship is full. Board and launch.' : 'Fill capsules: ' + list.filter(q => q.left - q.bay - q.inn > 0).map(q => `${resources[q.r].name} ${Math.min(q.ship, q.left - q.bay - q.inn)} of ${q.left - q.bay - q.inn}`).join(', ');
  if (state.battery < 25) return 'Repair room: recharge in the cradle'; if (state.transport.length) return 'Transport bay: unload the capsules'; if (state.intake.length) return state.bays.includes(null) ? 'Resource room: process the capsules' : 'Bays are full. Go to the space station';
  if (list.every(q => q.bay >= q.left)) return state.location === 'station' ? 'Resource room: unload the bays to the station' : 'Control room: set course for the space station'; if (state.location !== m.planet) return `Control room: set course for ${m.planetName}`; if (!state.scanned) return 'Control room: scan the planet'; return 'Transport bay: board the transport ship';
}
