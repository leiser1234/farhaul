// Game state: everything that is saved. Modules read and write this and nothing else of each other's.
import { missions } from '../data/missions.js';
import { resources } from '../data/resources.js';
import { planets } from '../data/planets.js';
import { robots, TEST_SCOUT, EVERY_ABILITY } from '../data/robots.js';
import { ships } from '../data/ships.js';
import { gear, path } from '../data/gear.js';
import { market } from '../data/market.js';
const KEY = 'space-robot-save-1';
export const VERSION = '23';                     // shown on the main menu and the pause menu
const fresh = () => ({ bag: [], location: 'wonswrold', scanned: false, body: 'scout', battery: 100, damage: 0, transport: [], intake: [], bays: Array(10).fill(null), delivered: {}, mission: 0, mined: {}, focus: 'wonswrold', half: null, bayOpen: false, gate: false, belt: [], beltKeep: false, beltTo: '', handed: {}, opened: {}, day: 0, seed: 0, flown: true, dev: {}, hist: {}, news: [], deals: [], vault: [], pickup: [], loan: 0, charges: 0, late: 0, options: [], notes: [], raceBest: 0, petted: 0, deposits: {}, partial: {}, store: {}, rules: 12, credits: 0, owned: ['scout'], ship: 'lifter', ships: ['lifter'], gear: { drill: 1, battery: 1 }, earned: 0, depot: [], sold: {}, wanted: 'ferrox', met: {}, at: null, stats: { trips: 0 } });
const defaults = { quality: 'high', sens: 1, invert: false, controls: null, rumble: true, volume: .6, first: false, unlock: false, testScout: true, handling: 'own' };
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
// A saved game that came from a file: keep only what a save can hold, each thing of the right kind. Returns null if it is not a saved game.
export function clean(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null; if (!planets[d.location] && d.location !== 'station') return null; const o = {}, like = (a, b) => Array.isArray(a) ? Array.isArray(b) : a === null ? true : typeof a === 'number' ? Number.isFinite(b) : typeof a === typeof b && b !== null && !Array.isArray(b); for (const [k, v] of Object.entries(fresh())) if (k in d && like(v, d[k])) o[k] = d[k];
  const known = l => (l || []).filter(r => resources[r]); for (const k of ['bag', 'transport', 'intake', 'depot', 'belt', 'vault', 'pickup']) if (o[k]) o[k] = known(o[k]); if (o.bays) o.bays = Array.from({ length: 10 }, (_, i) => resources[o.bays[i]] ? o.bays[i] : null); for (const k of ['partial', 'store']) if (o[k]) o[k] = Object.fromEntries(Object.entries(o[k]).filter(([r, n]) => resources[r] && n > 0 && n < CARRY));
  const num = n => Number.isFinite(n) && n >= 0; for (const k of ['dev', 'hist', 'handed']) if (o[k]) o[k] = Object.fromEntries(Object.entries(o[k]).filter(([r, n]) => resources[r] && (k === 'hist' ? Array.isArray(n) && n.every(num) : Number.isFinite(n)))); for (const k of ['loan', 'charges', 'late', 'day', 'seed', 'credits']) if (k in o && !num(o[k])) delete o[k]; for (const k of ['news', 'notes']) if (o[k]) o[k] = o[k].filter(q => typeof q === 'string').slice(0, 9);
  if (o.options) o.options = o.options.filter(q => q && resources[q.r] && ['put', 'call', 'sold'].includes(q.kind) && num(q.k) && num(q.n) && num(q.days)); if (o.deals) o.deals = o.deals.filter(q => q && typeof q.name === 'string' && num(q.bonus) && num(q.left) && q.need && Object.entries(q.need).every(([r, n]) => resources[r] && num(n)));
  if (!robots[o.body]) delete o.body; if (!ships[o.ship]) delete o.ship; if (o.owned) o.owned = o.owned.filter(r => robots[r]); if (o.ships) o.ships = o.ships.filter(q => ships[q]); if (!resources[o.wanted]) delete o.wanted; if (o.gear) o.gear = Object.fromEntries(Object.entries({ ...fresh().gear, ...o.gear }).filter(([k, n]) => gear[k] && n >= 1).map(([k, n]) => [k, Math.min(Math.round(n), gear[k].levels.length)])); o.half = null; if (!d.rules) delete o.rules; return d.rules ? o : { ...o, rules: 0, mission: d.mission || 0 };
}
export function restore(s) { const set = { ...defaults, ...s.settings }; Object.assign(state, fresh(), JSON.parse(JSON.stringify(s))); if (!s.rules) older(s); state.settings = set; settle(); }
// Saves from before version 12, when robots came free with missions and the order was different.
function older(s) {
  const done = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11'].slice(0, s.mission || 0); for (const id of done) { const m = missions.find(q => q.id === id); if (m) for (const r in m.need) state.delivered[id + ':' + r] = m.need[r]; }
  state.mission = 0; const n = done.length; state.credits = n * 150; state.gear = { drill: n >= 7 ? 4 : n >= 5 ? 3 : n >= 2 ? 2 : 1, battery: n >= 5 ? 2 : 1 }; state.owned = ['scout', ...(done.length >= 3 ? ['hauler', 'diver'] : []), ...(done.length >= 7 ? ['skylark', 'warden'] : [])]; if (!state.owned.includes(state.body)) state.owned.push(state.body); if (!planets[state.location]?.ground && state.location !== 'station') { state.location = 'moon'; state.scanned = false; state.at = null; } if (!planets[state.focus]?.ground) state.focus = 'moon'; state.met = Object.fromEntries([...state.bays, ...state.transport, ...state.intake].filter(Boolean).map(r => [r, 1])); for (const m of missions) if (done.includes(m.id)) for (const r in m.need) state.met[r] = 1;
}
// state.mission is only a count of finished orders.
export function settle() { state.mission = missions.filter(isDone).length; if (!state.beltTo) state.beltTo = state.beltKeep ? 'depot' : 'sell'; openTargets(); }
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { restore(s); return true; } } catch { } return false; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(snapshot())); return true; } catch { return false; } }
export const saved = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
export function reset() { const s = state.settings; Object.assign(state, fresh()); state.settings = s; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { } }
// Settings, "Full access": all robots and planets are free to use, planets need no scan, and the current mission is the one for the planet you are at.
export const owns = id => state.settings.unlock || state.owned.includes(id);
// Testing: the Scout with every ability. The switch is TEST_SCOUT in data/robots.js, and players see it in Settings.
export const testing = (body = state.body) => TEST_SCOUT && state.settings.testScout && body === 'scout';
let full = null;
// The robot you are now: its entry in data/robots.js with its abilities. Always ask this, never `state.body === 'diver'`.
export const me = () => testing() ? full ||= { ...robots.scout, ...EVERY_ABILITY } : robots[state.body];
export const level = id => state.settings.unlock ? gear[id].levels.length : state.gear[id] || 1;
export const power = id => gear[id].levels[level(id) - 1].v;             // what your drill or battery does now
// Ships: `state.ship` is the one you fly, `state.ships` the ones you bought.
export const ownsShip = id => state.settings.unlock || state.ships.includes(id);
export const racks = () => ships[state.ship]?.bays || 3;                 // capsules the transport ship holds
// How long the jetpack lifts, in seconds, and whether it can fly freely where there is no ground.
export const jetTime = () => testing() ? gear.jetpack.levels.at(-1).v : power('jetpack');
export const freeFlight = () => !!me().jet && (testing() || level('jetpack') >= 2);
// Why this robot cannot mine something, in words, or '' when it can.
export const blocked = (r, body = state.body) => { const q = resources[r]; return q.robot && q.robot !== body && !testing(body) ? `Only the ${robots[q.robot].name} can mine ${q.name}` : (q.hard || 1) > level('drill') ? `${q.name} is too hard. It needs drill level ${q.hard}` : q.jet > level('jetpack') && !testing(body) ? `${q.name} needs the extended jetpack` : q.fly && !(testing(body) || robots[body].jet) ? `${q.name} grows high up. The ${robots.skylark.name} can fly there` : ''; };
// What you still have to buy before you can mine something at all.
export const lacks = r => { const q = resources[r], l = []; if (q.robot && !owns(q.robot) && !testing('scout')) l.push(`the ${robots[q.robot].name}`); if (q.fly && !owns('skylark') && !testing('scout')) l.push(`the ${robots.skylark.name}`); if ((q.hard || 1) > level('drill')) l.push(`drill level ${q.hard}`); if (q.jet > level('jetpack') && !testing('scout')) l.push('the extended jetpack'); if (q.hover && !ships[state.ship]?.hover && !Object.keys(ships).some(s => ships[s].hover && ownsShip(s))) l.push('a ship that can hover'); return l; };
export const item = ([k, v]) => k === 'robot' ? { name: `${robots[v].name} robot`, price: robots[v].price, have: owns(v) } : k === 'ship' ? { name: `${ships[v].name} transport ship`, price: ships[v].price, have: ownsShip(v) } : { name: `${gear[k].name} level ${v}`, price: gear[k].levels[v - 1].price, have: level(k) >= v };
// The next thing worth saving for.
export const goal = () => path.map(item).find(q => !q.have);
export const hold = () => me().hold || CARRY;       // minerals this body carries

// ---- money ----
export const fmt = n => `${Math.round(n).toLocaleString('en-US')} cr`;
// Minerals that can be found somewhere in the game. A price on its own is not enough. (Prices, sales, storage and loans: core/trade.js.)
export const minerals = () => Object.keys(market).filter(r => resources[r] && Object.values(planets).some(p => p.res?.includes(r)));
// Targets come in steps. The step you are on is the first one with something still to hand in.
export const stage = () => Math.min(99, ...missions.filter(m => !isDone(m)).map(m => m.stage));
export const isOpen = m => m.stage <= stage();
export const targets = () => { const s = stage(); return missions.filter(m => m.stage <= s && !isDone(m)); };
// When a step opens, capsules of its minerals that you sold earlier count. Returns the targets that this alone completed.
function openTargets() { const done = []; for (let go = true; go;) { go = false; for (const m of missions) if (isOpen(m) && !state.opened[m.id]) { state.opened = { ...state.opened, [m.id]: 1 }; go = true; const was = isDone(m); for (const r in m.need) { const n = Math.min(m.need[r], state.handed[r] || 0); if (n > given(m, r)) state.delivered[m.id + ':' + r] = n; } if (isDone(m) && !was) { earn(m.pay); done.push(m); } } } return done; }
// Hand one full capsule to the station. It goes to an open target if one needs it, otherwise to `to`: 'depot' (the market hall) or 'vault' (the bank). Returns the targets this finished.
export function handIn(id, to = 'depot') { state.met[id] = 1; const t = targets().find(m => given(m, id) < (m.need[id] || 0)); if (t) { state.depot.push(id); return useDepot(); } state[to].push(id); return []; }
export function useDepot() { const done = openTargets(); for (let go = true; go;) { go = false; for (const m of targets()) { for (const r in m.need) while (given(m, r) < m.need[r] && state.depot.includes(r)) { state.depot.splice(state.depot.indexOf(r), 1); state.delivered[m.id + ':' + r] = given(m, r) + 1; } if (isDone(m)) { earn(m.pay); done.push(m); go = true; } } done.push(...openTargets()); } state.mission = missions.filter(isDone).length; return done; }
export function earn(n) { state.credits += n; state.earned += n; }
// The target on the planet you are at (or the last one you were at, while at the station).
export const mission = () => targets().find(m => m.planet === (state.location === 'station' ? state.focus : state.location));
// Planets with several deposits: the one chosen at the planet scanner. That is where the beacon stands.
export const deposit = p => p?.deposits ? p.deposits.find(d => d.id === state.deposits?.[p.id]) || p.deposits[0] : null;
export const pickDeposit = (p, id) => { state.deposits = { ...state.deposits, [p.id]: id }; save(); };
export const SHIP_CHARGE = 60;               // the transport ship only tops the battery up to this
export const count = (list, res) => list.filter(c => c && c === res).length;
// Capsules of one mineral already handed in for a mission. (Version 2 saves kept a single number.)
export const given = (m, res) => state.delivered[m.id + ':' + res] ?? (Object.keys(m.need).length === 1 ? state.delivered[m.id] || 0 : 0);
export const isDone = m => Object.entries(m.need).every(([r, n]) => given(m, r) >= n);
export const wants = m => Object.entries(m.need).map(([r, n]) => `${n} capsule${n > 1 ? 's' : ''} of ${resources[r].name}`).join(' and ');
// The two lines at the top left: your targets and what you are saving for, and what to do now.
const next = g => state.credits >= g.price ? `Next: ${g.name}. You can afford it` : `Next: ${g.name}, ${Math.round(state.credits).toLocaleString('en-US')} of ${fmt(g.price)}`;
export function heading() { const g = goal(), l = targets(); return [...(l.length ? [`Target${l.length > 1 ? 's' : ''}: ${l.map(m => m.planetName).join(', ')}`] : []), g ? next(g) : 'All equipment bought'].join('. '); }
// A target you could work on right now, with the gear you own.
export const ready = () => targets().find(m => Object.keys(m.need).every(r => !lacks(r).length));
export function objective(where) {
  const p = planets[state.location], g = goal(), at = state.location === 'station', here = p?.res?.filter(r => !blocked(r)) || [], T = ready();
  if (where === 'surface') { const m = mission(), order = m ? Object.entries(m.need).map(([r, n]) => [r, n - given(m, r) - count(state.transport, r) - count(state.intake, r) - count(state.bays, r)]).filter(q => q[1] > 0) : []; if (slots() >= racks() && !(state.bag.length && state.partial[state.bag[0]])) return 'The ship is full. Board and launch.'; if (!here.length) return blocked(p.res[0]) + '.'; const worth = state.transport.reduce((a, r) => a + market[r].price, 0); return `${order.length ? `Target: ${order.map(([r, n]) => `${n} capsule${n > 1 ? 's' : ''} of ${resources[r].name}`).join(', ')}` : 'Mine as much as you like'}${worth ? `. On board: about ${fmt(worth)}` : ''}`; }
  if (state.battery < 25) return 'Repair room: recharge in the cradle'; if (slots()) return 'Transport bay: unload the capsules';
  if (at) { if (state.pickup.length) return 'Docking bay: load what you took out of the bank'; if (state.bays.some(Boolean) || state.intake.length) return 'Docking bay: cross to the station and offload'; if (state.depot.length) return 'Market hall: sell your minerals'; if (g && state.credits >= g.price) return `Market hall: buy the ${g.name}`; return `Control room: set course for ${T ? T.planetName : 'a planet'}`; }
  if (state.intake.length && state.bays.includes(null)) return 'Resource room: process the capsules'; if (!state.bays.includes(null)) return 'Bays are full. Sell at the space station';
  if (g && state.credits >= g.price) return 'Set course for the space station to buy it, or keep mining'; if (!state.scanned) return 'Control room: scan the planet';
  if (!here.length) { const l = lacks(p.res[0]); if (l.length) return `You need ${l.join(' and ')} to mine here. Try another planet`; return `Repair room: change to the ${robots[resources[p.res[0]].robot || 'skylark'].name}`; }
  return state.bays.some(Boolean) ? 'Mine more, or set course for the station to sell' : 'Transport bay: board the transport ship';
}
