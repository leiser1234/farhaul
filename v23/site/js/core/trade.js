// Money at the station: market days, moving prices, package deals, the bank's storage, loans and options.
// Everything is kept in `state`. The market hall, the docking bay and the bank only call what is here.
// One market day passes for every trip: when you dock after having landed somewhere. Waiting, or docking twice, changes nothing.
import { state, earn, useDepot, lacks, minerals, stage, targets, given } from './state.js';
import { market, WANTED, DROP, FLOOR, WAVES, BANK } from '../data/market.js';
import { resources } from '../data/resources.js';
import { packages, news } from '../data/deals.js';
import { rng, clamp } from './util.js';
const { back, swing, lo, hi, shock, up, down } = WAVES;
export const step = n => n >= 200 ? 5 : 1, round = n => Math.max(1, Math.round(n / step(n)) * step(n));

// ---- prices ----
export const base = r => market[r]?.price || 50;
export const dev = r => state.dev[r] || 0;                                  // how far today's price is from normal: .1 = 10% above
export const price = r => round(base(r) * (1 + dev(r)));                    // today's plain price for one capsule: docking bay and bank
export const slip = r => Math.max(FLOOR, 1 - DROP * (state.sold[r] || 0));  // less for each one already sold today
export const dockPrice = r => round(price(r) * slip(r));
export const hallPrice = r => round(price(r) * (state.wanted === r ? WANTED : 1) * slip(r));   // the market hall pays extra for the wanted mineral
const normal = R => Math.sqrt(-2 * Math.log(1 - R() * .999999)) * Math.cos(6.28318 * R());
const known = r => state.met[r] || !lacks(r).length;                        // you have had it, or could go and mine it now
export const seen = r => !!state.met[r] || state.settings.unlock;

// ---- package deals ----
const pick = R => {
  const all = packages.filter(p => Object.keys(p.need).every(r => minerals().includes(r))).map(p => [R(), p]).sort((a, b) => a[0] - b[0]).map(q => q[1]), can = all.filter(p => Object.keys(p.need).every(known)), next = all.filter(p => !can.includes(p) && Object.keys(p.need).some(known)); const l = can.slice(0, 2); l.push(...next.slice(0, 1), ...can.slice(2)); return l.slice(0, 3).map(p => ({ name: p.name, need: { ...p.need }, bonus: p.bonus, left: BANK.repeat }));
};
export const dealPay = d => round(Object.entries(d.need).reduce((a, [r, n]) => a + n * price(r) * (state.wanted === r ? WANTED : 1), 0) * (1 + d.bonus));
export const have = r => state.depot.filter(q => q === r).length;
export const canFill = d => d.left > 0 && Object.entries(d.need).every(([r, n]) => have(r) >= n);
const gone = (r, n = 1) => { state.handed = { ...state.handed, [r]: (state.handed[r] || 0) + n }; };
const take = (list, r) => { const i = list.indexOf(r); if (i < 0) return false; list.splice(i, 1); return true; };
export function fillDeal(i) { const d = state.deals[i]; if (!d || !canFill(d)) return 0; const c = dealPay(d); for (const [r, n] of Object.entries(d.need)) { for (let k = 0; k < n; k++) take(state.depot, r); gone(r, n); state.sold = { ...state.sold, [r]: (state.sold[r] || 0) + n }; } d.left--; earn(c); return c; }
// Sell one capsule from what you have at the market hall.
export function sellOne(r, plain = false) { const c = plain ? dockPrice(r) : hallPrice(r); if (!take(state.depot, r)) return 0; state.sold = { ...state.sold, [r]: (state.sold[r] || 0) + 1 }; gone(r); earn(c); return c; }
// Sell the lot for the most: package deals first, then one by one.
export function sellAll() { let sum = 0, n = 0; for (let go = true; go;) { go = false; state.deals.map((d, i) => [dealPay(d), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (canFill(state.deals[i])) { sum += fillDeal(i); n++; go = true; } }); } for (const r of [...state.depot].sort((a, b) => hallPrice(b) - hallPrice(a))) sum += sellOne(r); return { sum, n }; }
const trial = f => { const k = ['sold', 'depot', 'deals', 'credits', 'earned', 'handed'], old = k.map(q => state[q]); state.depot = [...state.depot]; state.deals = state.deals.map(d => ({ ...d })); const v = f(); k.forEach((q, i) => { state[q] = old[i]; }); return v; };
export const worthAll = () => trial(() => sellAll().sum);
// What is left of a load once your targets have taken theirs.
export const spare = l => { const need = {}; for (const m of targets()) for (const r in m.need) need[r] = (need[r] || 0) + m.need[r] - given(m, r); return l.filter(r => !(need[r]-- > 0)); };
export const worthPlain = l => trial(() => l.reduce((a, r) => { state.depot.push(r); return a + sellOne(r, true); }, 0));

// ---- a new market day ----
export function newVisit() { if (!state.flown) return false; state.flown = false; nextDay(); return true; }
export function nextDay() {
  state.seed ||= 1 + Math.floor(Math.random() * 1e9); state.day++; const R = rng((state.seed + state.day * 7919) % 2147483647), d = { ...state.dev }, told = []; R(); R();
  for (const r of minerals()) { let x = back * (d[r] || 0) + swing * normal(R); const s = R(), u = R(), q = R(); if (s < shock) { const j = u < .6 ? up[0] + (up[1] - up[0]) * q : -(down[0] + (down[1] - down[0]) * q); x += j; if (known(r)) { const l = j > 0 ? news.up : news.down; told.push([Math.abs(j), l[Math.floor(R() * l.length)].replace('{m}', resources[r].name)]); } } d[r] = Math.round(clamp(x, lo, hi) * 1000) / 1000; }
  state.dev = d; state.news = told.sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]); state.hist = Object.fromEntries(minerals().map(r => [r, [...(state.hist[r] || []), price(r)].slice(-12)]));
  state.sold = {}; const l = Object.keys(state.met).filter(r => r !== state.wanted && market[r] && minerals().includes(r)); if (l.length) state.wanted = l[Math.floor(R() * l.length)]; state.deals = pick(R); bankDay();
}
// The first visit in a game (or a save from before the market moved) has no deals yet.
export function openMarket() { if (!state.day) { state.flown = false; nextDay(); } }
export const trend = r => { const h = state.hist[r] || []; return h.length > 1 ? Math.sign(h.at(-1) - h.at(-2)) : 0; };

// ---- the bank: storage ----
export const locked = r => state.options.reduce((a, o) => a + (o.kind === 'sold' && o.r === r ? o.n : 0), 0);    // promised to the bank by an option you sold
export const stored = r => state.vault.filter(q => q === r).length, loose = r => stored(r) - locked(r);
const pledge = l => { const c = {}; let sum = 0; for (const r of l) { c[r] = (c[r] || 0) + 1; if (c[r] > locked(r)) sum += Math.min(price(r), base(r)); } return Math.floor(sum * BANK.lend); };
export const limit = (l = state.vault) => pledge(l);                       // the most the bank lends against what is stored
export const storageFee = () => state.vault.map(r => price(r)).sort((a, b) => b - a).slice(BANK.free).reduce((a, p) => a + Math.max(BANK.least, Math.round(p * BANK.keep)), 0);
export const interest = (n = state.loan) => Math.ceil(n * BANK.rate);
export const canMove = r => { if (loose(r) < 1) return 'Promised to the bank by an option'; const l = [...state.vault]; take(l, r); return limit(l) < state.loan ? 'It backs your loan. Pay some back first' : ''; };
export function store(r) { state.vault.push(r); }
// to: 'pickup' = down to the docking bay, 'depot' = over to the market hall. Returns the targets this completed.
export function withdraw(r, to) { if (canMove(r) || !take(state.vault, r)) return null; state[to].push(r); return to === 'depot' ? useDepot() : []; }
// Leaving the station: whatever is still lying about goes into your storage.
export function tidy() { const n = state.depot.length + state.pickup.length; state.vault.push(...state.depot, ...state.pickup); state.depot = []; state.pickup = []; return n; }

// ---- the bank: loans and charges ----
export const canBorrow = () => Math.max(0, limit() - state.loan);
export function borrow(n) { n = Math.min(Math.floor(n), canBorrow()); if (n < 1) return 0; state.loan += n; state.credits += n; return n; }
export function repay(n) { n = Math.min(Math.ceil(n), state.loan, Math.floor(state.credits)); if (n < 1) return 0; state.loan -= n; state.credits -= n; return n; }
export function payCharges() { const n = Math.min(state.charges, Math.floor(state.credits)); state.charges -= n; state.credits -= n; if (!state.charges) state.late = 0; return n; }
function bankDay() {
  const notes = []; state.options = state.options.filter(o => { o.days--; if (o.days > 0) return true; const S = price(o.r); if (o.kind === 'sold') { if (S > o.k) { for (let i = 0; i < o.n; i++) take(state.vault, o.r); gone(o.r, o.n); earn(o.k * o.n); notes.push(`The bank used its option and bought ${o.n} ${resources[o.r].name} for ${o.k * o.n} cr.`); } else notes.push(`The bank did not use its option on your ${resources[o.r].name}. You keep the minerals.`); return false; } const v = value(o); if (v > 0) { earn(v); notes.push(`Your ${resources[o.r].name} option ran out. The bank paid you the difference, ${v} cr.`); } else notes.push(`Your ${resources[o.r].name} option ran out. It was not worth using.`); return false; });
  state.late = state.charges > 0 ? state.late + 1 : 0; state.charges += interest() + storageFee();
  // Not paid for a while, or the loan has outgrown what backs it: the bank sells some of what you stored, cheapest first. Never anything else.
  if (state.late >= BANK.patience || state.loan + state.charges > limit() / BANK.lend * BANK.call) { const cash = payCharges(); if (cash) notes.push(`Your charges were late, so the bank took ${cash} cr.`); let sold = 0; const rest = () => state.vault.filter((r, i, l) => l.slice(0, i + 1).filter(q => q === r).length > locked(r)).sort((a, b) => price(a) - price(b)); for (let l = rest(); l.length && (state.charges > 0 || state.loan > limit()); l = rest()) { const r = l[0]; take(state.vault, r); gone(r); let c = price(r); sold++; const a = Math.min(c, state.charges); state.charges -= a; c -= a; const b = Math.min(c, state.loan); state.loan -= b; c -= b; state.credits += c; } if (!rest().length) state.loan = state.charges = 0; state.late = 0; if (sold) notes.push(`The bank sold ${sold} of your stored capsules to cover what you owed.`); }
  state.notes = notes;
}

// ---- the bank: options ----
// kind: 'put' = your right to sell at k, 'call' = your right to buy at k, 'sold' = the bank's right to buy from you at k. n = capsules, k = price of one, days = market days left.
export const value = o => Math.max(0, o.kind === 'put' ? o.k - price(o.r) : price(o.r) - o.k) * o.n;   // what using it now is worth
const GRID = Array.from({ length: Math.round((hi - lo) / .01) + 1 }, (_, i) => lo + i * .01), Z = Array.from({ length: 13 }, (_, i) => (i - 6) * .5), ZW = Z.map(z => Math.exp(-z * z / 2)), ZS = ZW.reduce((a, b) => a + b, 0), J = [[0, 1 - shock], ...[.17, .5, .83].flatMap(q => [[up[0] + (up[1] - up[0]) * q, shock * .2], [-(down[0] + (down[1] - down[0]) * q), shock * .4 / 3]])];
// Fair value of an option on one capsule, worked out from the very rules that move the prices (nextDay), so there is no trick to find. early = can be used before the last day.
export function fair(r, kind, k, days, early = true) {
  const pay = x => Math.max(0, kind === 'put' ? k - base(r) * (1 + x) : base(r) * (1 + x) - k); let v = GRID.map(pay); const at = (l, x) => { const u = (clamp(x, lo, hi) - lo) / .01, i = Math.min(GRID.length - 2, Math.floor(u)); return l[i] + (l[i + 1] - l[i]) * (u - i); };
  const next = (l, x) => { let s = 0; for (const [j, w] of J) for (let i = 0; i < Z.length; i++) s += w * ZW[i] / ZS * at(l, back * x + swing * Z[i] + j); return s; };
  for (let d = 1; d < days; d++) v = GRID.map(x => { const n = next(v, x); return early ? Math.max(pay(x), n) : n; }); const n = next(v, dev(r)); return early ? Math.max(pay(dev(r)), n) : n;
}
export const premium = (r, kind, days) => Math.max(1, Math.ceil(fair(r, kind, price(r), days) * BANK.lot * (1 + BANK.fee)));
export const buyBack = o => Math.floor(Math.max(value(o), fair(o.r, o.kind, o.k, o.days) * o.n) * (1 - BANK.fee));
export const offer = (r, days) => Math.floor(fair(r, 'call', price(r), days, false) * BANK.lot * (1 - BANK.fee));
export const places = () => Math.min(BANK.most, 1 + Math.min(stage(), 8));  // options you may have open at once: grows as you get further
export const tradable = () => minerals().filter(seen);
export function buyOption(r, kind, days) { const c = premium(r, kind, days); if (state.credits < c || state.options.length >= places()) return 0; state.credits -= c; state.options.push({ r, kind, k: price(r), n: BANK.lot, days, paid: c }); return c; }
export function sellOption(r, days) { if (loose(r) < BANK.lot || state.options.length >= places()) return 0; if (limit(without(r, BANK.lot)) < state.loan) return 0; const c = offer(r, days); state.options.push({ r, kind: 'sold', k: price(r), n: BANK.lot, days, paid: c }); earn(c); return c; }
// how: 'cash' = take the difference, 'goods' = really buy or sell the capsules, 'back' = sell the option back to the bank.
// Can it be used with real capsules? A put needs them in your storage, a call needs the credits. The rarest minerals are never handed over: those pay the difference only.
const without = (r, n) => { const l = [...state.vault]; for (let i = 0; i < n; i++) take(l, r); return l; };
export const goods = o => o.kind === 'put' ? loose(o.r) >= o.n && limit(without(o.r, o.n)) >= state.loan : o.kind === 'call' && market[o.r].sell !== false && state.credits >= o.k * o.n;
export function useOption(i, how) {
  const o = state.options[i]; if (!o || o.kind === 'sold') return 0; let c = 0;
  if (how === 'cash') { c = value(o); earn(c); } else if (how === 'back') { c = buyBack(o); earn(c); }
  else if (o.kind === 'put') { if (!goods(o)) return 0; state.vault = without(o.r, o.n); gone(o.r, o.n); c = o.k * o.n; earn(c); }
  else { if (!goods(o)) return 0; c = o.k * o.n; state.credits -= c; for (let k = 0; k < o.n; k++) state.vault.push(o.r); }
  state.options.splice(i, 1); return c || 1;
}
