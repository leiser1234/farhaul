// Game state: everything that is saved. Modules read and write this and nothing else of each other's.
import { missions } from '../data/missions.js';
const KEY = 'space-robot-save-1';
const fresh = () => ({ bag: [], location: 'moon', scanned: false, body: 'scout', battery: 100, damage: 0, transport: [], intake: [], bays: Array(10).fill(null), delivered: {}, mission: 0, mined: {}, stats: { trips: 0 } });
const defaults = { quality: 'high', sens: 1, invert: false, controls: null, rumble: true, volume: .6, first: false };
export const state = { ...fresh(), settings: { ...defaults } };
export const CARRY = 4;                       // minerals a robot carries, which is also one capsule
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { const set = { ...defaults, ...s.settings }; Object.assign(state, fresh(), s); state.settings = set; return true; } } catch { } return false; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { } }
export function reset() { const s = state.settings; Object.assign(state, fresh()); state.settings = s; save(); }
export const mission = () => missions[state.mission];
export const SHIP_CHARGE = 60;               // the transport ship only tops the battery up to this
export const count = (list, res) => list.filter(c => c && c === res).length;
// What to do next, in words. Drives the objective line on the HUD.
export function objective(where) {
  const m = mission(); if (!m) return 'All current missions complete. More planets are on the way.';
  const need = m.capsules - (state.delivered[m.id] || 0), ship = count(state.transport, m.res), inn = count(state.intake, m.res), bay = count(state.bays, m.res);
  if (where === 'surface') return ship >= need ? 'Ship is loaded. Board and launch.' : `Fill capsules: ${ship} of ${need - bay - inn} loaded`;
  if (state.battery < 25 && where !== 'surface') return 'Repair room: recharge in the cradle';
  if (state.transport.length) return 'Transport bay: unload the capsules';
  if (state.intake.length) return state.bays.includes(null) ? 'Resource room: process the capsules' : 'Bays are full. Go to the space station';
  if (bay >= need) return state.location === 'station' ? 'Resource room: unload the bays to the station' : 'Control room: set course for the space station';
  if (state.location !== m.planet) return `Control room: set course for ${m.planetName}`;
  if (!state.scanned) return 'Control room: scan the planet';
  return 'Transport bay: board the transport ship';
}
