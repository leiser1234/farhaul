// Game state: everything that is saved. Modules read and write this and nothing else of each other's.
import { missions } from '../data/missions.js';
import { resources } from '../data/resources.js';
import { planets } from '../data/planets.js';
const KEY = 'space-robot-save-1';
export const VERSION = '11';                     // shown on the main menu and the pause menu
const fresh = () => ({ bag: [], location: 'moon', scanned: false, body: 'scout', battery: 100, damage: 0, transport: [], intake: [], bays: Array(10).fill(null), delivered: {}, mission: 0, mined: {}, focus: 'moon', half: null, bayOpen: false, deposits: {}, partial: {}, store: {}, at: null, stats: { trips: 0 } });
const defaults = { quality: 'high', sens: 1, invert: false, controls: null, rumble: true, volume: .6, first: false, unlock: false };
export const state = { ...fresh(), settings: { ...defaults } };
export const CARRY = 4;                       // minerals a robot carries, which is also one capsule
// Where the player is standing or flying, so Continue can put them back. main.js supplies it; it returns undefined when there is nothing new to record.
let place = null; export const setPlace = f => { place = f; };
// A copy that is safe to keep even if it is taken halfway through something. half = the mineral of a capsule being loaded right now.
export function snapshot() { const at = place?.(); if (at !== undefined) state.at = at; const s = JSON.parse(JSON.stringify(state)); if (s.half) { if (s.half.id) { s.bag = s.half.rest; stow(s, s.half.id, s.half.n); } else { s.bag = []; s.transport.push(s.half); } s.half = null; } return s; }
// Minerals go into capsules of four. partial = part-filled capsules on the transport ship, store = part-filled capsules kept on the mothership, as { mineral: how many }.
// Put loose minerals on the transport ship: tops up the part-filled capsule of that mineral, and closes it when it holds four.
export function stow(s, id, n) { const k = (s.partial[id] || 0) + n; s.partial = { ...s.partial }; if (k >= CARRY) { s.transport.push(id); k > CARRY ? s.partial[id] = k - CARRY : delete s.partial[id]; } else s.partial[id] = k; }
// Bring everything aboard the mothership. Part-filled capsules are poured together, and full ones go on to the resource room.
export function bringAboard(s) { const store = { ...s.store }, made = []; for (const [id, n] of Object.entries(s.partial)) { let k = (store[id] || 0) + n; while (k >= CARRY) { made.push(id); k -= CARRY; } k ? store[id] = k : delete store[id]; } s.intake.push(...s.transport, ...made); s.transport = []; s.partial = {}; s.store = store; return made; }
export const slots = () => state.transport.length + Object.keys(state.partial).length;   // capsule places in use on the transport ship, of 3
export const loose = id => (state.partial[id] || 0) + (state.store[id] || 0);
export function restore(s) { const set = { ...defaults, ...s.settings }; Object.assign(state, fresh(), JSON.parse(JSON.stringify(s))); state.settings = set; settle(); }
// Move past every mission that has all its capsules.
export function settle() { while (missions[state.mission] && isDone(missions[state.mission])) state.mission++; }
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { restore(s); return true; } } catch { } return false; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(snapshot())); return true; } catch { return false; } }
export const saved = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
export function reset() { const s = state.settings; Object.assign(state, fresh()); state.settings = s; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { } }
// Settings, "Full access": all robots and planets are free to use, planets need no scan, and the current mission is the one for the planet you are at.
export const unlocked = need => state.settings.unlock || state.mission >= need;
export const mission = () => (state.settings.unlock && missions.find(m => m.planet === (state.location === 'station' ? state.focus : state.location))) || missions[state.mission];
export const missionNo = () => missions.indexOf(mission()) + 1;
// Planets with several deposits: the one chosen at the planet scanner. Only its mineral can be mined on this trip.
export const deposit = p => p?.deposits ? p.deposits.find(d => d.id === state.deposits?.[p.id]) || p.deposits[0] : null;
export const pickDeposit = (p, id) => { state.deposits = { ...state.deposits, [p.id]: id }; save(); };
export const SHIP_CHARGE = 60;               // the transport ship only tops the battery up to this
export const count = (list, res) => list.filter(c => c && c === res).length;
// Capsules of one mineral already handed in for a mission. (Version 2 saves kept a single number.)
export const given = (m, res) => state.delivered[m.id + ':' + res] ?? (Object.keys(m.need).length === 1 ? state.delivered[m.id] || 0 : 0);
export const isDone = m => Object.entries(m.need).every(([r, n]) => given(m, r) >= n);
export const wants = m => Object.entries(m.need).map(([r, n]) => `${n} capsule${n > 1 ? 's' : ''} of ${resources[r].name}`).join(' and ');
// What to do next, in words. Drives the objective line on the HUD.
export function objective(where) {
  const m = mission(); if (!m) return 'All current missions complete. More planets are on the way.'; if (isDone(m)) return where === 'surface' ? 'Mission done. Explore, or board and launch.' : 'Mission done. Set course for any planet.'; const list = Object.entries(m.need).map(([r, n]) => { const left = n - given(m, r); return { r, left, ship: count(state.transport, r), inn: count(state.intake, r), bay: count(state.bays, r), more: Math.floor(loose(r) / CARRY) }; }), short = list.filter(q => q.bay + q.inn + q.ship + q.more < q.left), here = planets[state.location], dep = here?.id === m.planet ? deposit(here) : null;
  if (where === 'surface' && dep) { const q = short.find(q => q.r === dep.res); if (!q) return short.length ? 'Done at this deposit. Board and launch, then pick the next one.' : 'You have what you need. Board and launch.'; }
  if (where === 'surface') return !short.length ? 'You have what you need. Board and launch.' : slots() >= 3 && !(state.bag.length && state.partial[state.bag[0]]) ? 'The ship is full. Board and launch.' : 'Fill capsules: ' + list.filter(q => (!dep || q.r === dep.res) && q.left - q.bay - q.inn > 0).map(q => `${resources[q.r].name} ${Math.min(q.ship, q.left - q.bay - q.inn)} of ${q.left - q.bay - q.inn}${loose(q.r) % CARRY ? `, with ${loose(q.r) % CARRY} of ${CARRY} already in a part capsule` : ''}`).join(', ');
  if (state.battery < 25) return 'Repair room: recharge in the cradle'; if (slots()) return 'Transport bay: unload the capsules'; if (state.intake.length) return state.bays.includes(null) ? 'Resource room: process the capsules' : 'Bays are full. Go to the space station';
  if (list.every(q => q.bay >= q.left)) return state.location === 'station' ? 'Resource room: unload the bays to the station' : 'Control room: set course for the space station'; if (state.location !== m.planet) return `Control room: set course for ${m.planetName}`; if (!state.scanned) return 'Control room: scan the planet'; if (dep && short.length && !short.some(q => q.r === dep.res)) return `Control room: choose the ${resources[short[0].r].name} deposit at the planet scanner`; return 'Transport bay: board the transport ship';
}
