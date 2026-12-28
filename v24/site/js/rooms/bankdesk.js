// The menus at the bank: storage, loans, charges and options. The rules are all in core/trade.js, the room itself is rooms/bank.js.
import * as THREE from 'three';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { state, save, fmt, handIn, stage } from '../core/state.js';
import * as T from '../core/trade.js';
import { BANK, market } from '../data/market.js';
import { resources } from '../data/resources.js';
const css = h => '#' + new THREE.Color(h).getHexString(), nm = r => resources[r].name, sw = r => css(resources[r].color), kinds = l => [...new Set(l)], S = (n, w = 'capsule') => `${n} ${w}${n === 1 ? '' : 's'}`;
const off = r => { const d = Math.round(T.dev(r) * 100); return d > 1 ? `${d}% above normal` : d < -1 ? `${-d}% below normal` : 'about normal'; };
const yes = (s, t = 4) => { save(); audio.sfx('done'); ui.toast(s, t); }, no = s => { audio.sfx('no'); ui.toast(s, 5); };

// The first page of every desk. The screens in the hall show it all the time, and it is what opens when you step up to one.
export function first(name) {
  const v = state.vault.length, L = state.loan, C = state.charges, worth = state.vault.reduce((a, r) => a + T.price(r), 0), ship = state.bays.filter(Boolean).length + state.intake.length;
  return { title: name, wide: true, text: state.notes.length ? state.notes.join(' ') : `You have ${fmt(state.credits)}. ${L ? `You owe ${fmt(L)}.` : 'You owe nothing.'}`, options: [
    { label: 'Storage', note: v ? `${S(v)}, worth about ${fmt(worth)}` : ship ? `Empty. ${S(ship)} aboard your ship` : 'Empty' },
    { label: 'Loan', note: L ? `You owe ${fmt(L)}, ${fmt(T.interest())} interest a day` : T.canBorrow() ? `You can borrow up to ${fmt(T.canBorrow())}` : 'Store minerals here first, then you can borrow' },
    { label: C ? `Pay your charges: ${fmt(C)}` : 'No charges to pay', note: C ? state.late ? `Late by ${S(state.late, 'market day')}. After ${BANK.patience} the bank collects it itself` : 'Interest and storage' : `Storage is free for the first ${BANK.free} capsules`, disabled: !C || state.credits < 1 },
    { label: 'Options', note: state.options.length ? `${state.options.length} open` : 'For when you think you know where a price is going' },
    { label: 'Step away' }] };
}

export function bankDesk(ctx, p) {
  const leave = () => { ctx.room.refresh?.(); ctx.release(); ctx.showBot = false; }, show = (title, text, options, onClose, more = {}) => { ctx.cine(p.eye, p.look, p.fov); ui.panel({ title, text, on: p.display, at: 'right', wide: true, onClose, options, ...more }); };
  const redo = () => { ctx.room.refresh?.(); };
  const home = sel => { const f = first(p.name), act = [storage, loan, () => { const n = T.payCharges(); yes(`Paid ${fmt(n)}.${state.charges ? ` ${fmt(state.charges)} left.` : ''}`); home(); }, options, leave]; state.notes = []; show(f.title, f.text, f.options.map((o, i) => ({ ...o, action: () => act[i]() })), leave, { sel }); };

  // ---- storage ----
  const storage = sel => {
    const l = kinds(state.vault), ship = [...state.bays.filter(Boolean), ...state.intake], fee = T.storageFee();
    show('Storage', `${S(state.vault.length)} here. The first ${BANK.free} are free.${fee ? ` The rest cost ${fmt(fee)} a market day.` : ''}${state.pickup.length ? ` ${state.pickup.length} waiting for you in the docking bay.` : ''}`, [
      ...l.map((r, i) => ({ label: `${nm(r)}: ${T.stored(r)}`, note: `${fmt(T.price(r))} each, ${off(r)}${T.locked(r) ? `. ${T.locked(r)} promised to the bank` : ''}`, swatch: sw(r), action: () => kind(r, i) })),
      ...(ship.length ? [{ label: `Deposit ${S(ship.length)} from your ship`, note: 'Anything your targets need goes there first', action: () => { const from = stage(), done = []; for (const r of ship) done.push(...handIn(r, 'vault')); state.bays = Array(10).fill(null); state.intake = []; ctx.dropRoom('resource'); redo(); yes(`Deposited.${ctx.news(done, from)}`, done.length ? 9 : 4); storage(); } }] : []),
      ...(state.depot.length ? [{ label: `Deposit ${S(state.depot.length)} from the market hall`, note: 'What you sent there and have not sold', action: () => { state.vault.push(...state.depot); state.depot = []; redo(); yes('Deposited.'); storage(); } }] : []),
      { label: 'Back', action: () => home() }], () => home(), { sel });
  };
  const kind = (r, from) => {
    const n = T.stored(r), why = T.canMove(r), move = (to, all) => { const done = [], st = stage(); let k = 0; while ((all || !k) && !T.canMove(r)) { done.push(...T.withdraw(r, to)); k++; } redo(); yes(`${S(k)} of ${nm(r)} ${to === 'pickup' ? 'on the way to the docking bay. Load them there' : 'sent to the market hall'}.${ctx.news(done, st)}`, done.length ? 9 : 5); T.stored(r) ? kind(r, from) : storage(); };
    show(nm(r), `${S(n)}. Today ${fmt(T.price(r))} each, ${off(r)}.${why ? ` ${why}.` : ''}`, [
      { label: 'Send one to the market hall', disabled: !!why, action: () => move('depot') }, { label: 'Send all to the market hall', disabled: !!why || n < 2, action: () => move('depot', 1) },
      { label: 'Take one out for your ship', note: 'You load it at the console in the docking bay', disabled: !!why, action: () => move('pickup') }, { label: 'Take all out for your ship', disabled: !!why || n < 2, action: () => move('pickup', 1) },
      { label: 'Back', action: () => storage(from) }], () => storage(from));
  };

  // ---- loans ----
  const loan = () => {
    const can = T.canBorrow(), L = state.loan, cash = Math.floor(state.credits), part = (n, k) => Math.max(1, Math.round(n * k)), pay = Math.min(L, cash);
    const get = n => { T.borrow(n); yes(`${fmt(n)} is yours. Interest is ${fmt(T.interest())} a market day.`); loan(); }, give = n => { T.repay(n); yes(state.loan ? `Paid back ${fmt(n)}. You owe ${fmt(state.loan)}.` : 'All paid back.'); loan(); };
    show('Loan', `What you have stored backs the loan, up to ${Math.round(BANK.lend * 100)}% of its value. Interest is ${Math.round(BANK.rate * 100)}% each market day. If you cannot pay, the bank sells stored minerals. It never touches your robots, ships or gear.`, [
      { label: can ? `Borrow ${fmt(can)}` : 'Nothing to borrow now', note: can ? 'The most you can get now' : 'Store more minerals first', disabled: !can, action: () => get(can) }, ...(can > 9 ? [{ label: `Borrow ${fmt(part(can, .5))}`, note: 'Half of that', action: () => get(part(can, .5)) }] : []),
      ...(L ? [{ label: `Pay back ${fmt(pay || L)}`, note: pay < L ? `You owe ${fmt(L)}` : 'All of it', disabled: !pay, action: () => give(pay) }, ...(pay > 9 ? [{ label: `Pay back ${fmt(part(pay, .5))}`, action: () => give(part(pay, .5)) }] : [])] : []),
      { label: 'Back', action: () => home(1) }], () => home(1));
  };

  // ---- options ----
  const what = o => `${nm(o.r)}: ${o.kind === 'put' ? 'right to sell' : o.kind === 'call' ? 'right to buy' : 'bank may buy'} at ${fmt(o.k)}`;
  const options = sel => {
    const full = state.options.length >= T.places();
    show('Options', `You have ${fmt(state.credits)}. Each option is for ${BANK.lot} capsules. You can have ${T.places()} open at once, and more as you finish targets.`, [
      ...state.options.map((o, i) => ({ label: what(o), note: `${S(o.days, 'market day')} left. ${o.kind === 'sold' ? `The bank paid you ${fmt(o.paid)}` : `Worth ${fmt(T.value(o))} if you use it now`}`, swatch: sw(o.r), action: () => o.kind === 'sold' ? told(o, i) : open(o, i) })),
      { label: 'Buy an option', note: full ? 'You have as many as you can have' : 'Pay a little now. If the price moves your way, you win', disabled: full, action: () => choose() }, { label: 'Sell the bank an option', note: full ? '' : `Get paid now. Needs ${BANK.lot} of one mineral in storage`, disabled: full || !kinds(state.vault).some(r => T.loose(r) >= BANK.lot), action: () => write() }, { label: 'How do options work?', action: () => help() }, { label: 'Back', action: () => home(3) }], () => home(3), { sel });
  };
  const help = () => show('How options work', '“Right to sell”: buy it when you think a price will fall. You can still sell at the old, higher price. “Right to buy”: buy it when you think a price will rise. You can still buy at the old, lower price. If you are wrong, you only lose what the option cost. If you sell the bank an option you are paid now, but the bank may buy your minerals at that price on the last day.', [{ label: 'Back', action: () => options() }], () => options());
  const choose = sel => show('Buy an option', 'Which mineral?', [...T.tradable().map((r, i) => ({ label: `${nm(r)}: ${fmt(T.price(r))}`, note: off(r), swatch: sw(r), action: () => terms(r, i) })), { label: 'Back', action: () => options() }], () => options(), { sel });
  const terms = (r, from) => { const P = T.price(r); show(`${nm(r)}, ${fmt(P)} today`, `For ${BANK.lot} capsules. Now ${off(r)}. Prices tend to drift back to normal.`, [...['call', 'put'].flatMap(k => BANK.terms.map(d => { const c = T.premium(r, k, d); return { label: `${k === 'put' ? 'Right to sell' : 'Right to buy'}, ${d} market days: ${fmt(c)}`, note: state.credits < c ? 'You need more credits' : k === 'put' ? `Wins if the price falls below ${fmt(P)}` : `Wins if the price rises above ${fmt(P)}`, disabled: state.credits < c, action: () => { T.buyOption(r, k, d) ? yes(`Bought. ${k === 'put' ? 'You may sell' : 'You may buy'} ${BANK.lot} ${nm(r)} at ${fmt(P)} for ${d} market days.`, 5) : no('That did not go through.'); options(); } }; })), { label: 'Back', action: () => choose(from) }], () => choose(from)); };
  const write = sel => { const l = kinds(state.vault).filter(r => T.loose(r) >= BANK.lot); show('Sell the bank an option', `The bank pays you now for the right to buy ${BANK.lot} of your capsules at today's price, on the last day. They stay in storage until then.`, [...l.flatMap(r => BANK.terms.map(d => ({ label: `${nm(r)}, ${d} market days: you get ${fmt(T.offer(r, d))}`, note: `The bank may buy them at ${fmt(T.price(r))} each`, swatch: sw(r), disabled: T.offer(r, d) < 1, action: () => { const c = T.sellOption(r, d); c ? yes(`The bank paid you ${fmt(c)}.`) : no('Those back your loan. Pay some back first.'); options(); } }))), { label: 'Back', action: () => options() }], () => options(), { sel }); };
  const told = (o, i) => show(nm(o.r), `On the last day the bank buys ${o.n} of your ${nm(o.r)} at ${fmt(o.k)} each, if the price is higher than that by then. If not, you keep them. You keep the ${fmt(o.paid)} either way.`, [{ label: 'Back', action: () => options(i) }], () => options(i));
  const open = (o, i) => {
    const v = T.value(o), b = T.buyBack(o), g = T.goods(o), put = o.kind === 'put', end = (how, s) => { const c = T.useOption(i, how); redo(); c ? yes(s(c), 5) : no('That did not go through.'); options(); };
    show(what(o), `For ${o.n} capsules, ${S(o.days, 'market day')} left. Today's price is ${fmt(T.price(o.r))}. You paid ${fmt(o.paid)}.`, [
      { label: v ? `Take the difference: ${fmt(v)}` : 'Not worth using yet', note: v ? 'No minerals change hands' : `Wins when the price goes ${put ? 'below' : 'above'} ${fmt(o.k)}`, disabled: !v, action: () => end('cash', c => `The bank paid you ${fmt(c)}.`) },
      { label: put ? `Sell ${o.n} from storage for ${fmt(o.k * o.n)}` : `Buy ${o.n} for ${fmt(o.k * o.n)}`, note: put ? g ? `${fmt(o.k)} each, whatever the price is` : `You need ${o.n} ${nm(o.r)} in storage, free to sell` : market[o.r].sell === false ? 'Too rare. The bank only pays the difference' : g ? 'They go into your storage' : 'You need more credits', disabled: !g || !v, action: () => end('goods', c => put ? `Sold ${o.n} ${nm(o.r)} for ${fmt(c)}.` : `${o.n} ${nm(o.r)} are in your storage.`) },
      { label: `Sell it back for ${fmt(b)}`, note: 'You are done with it', disabled: b < 1, action: () => end('back', c => `The bank paid you ${fmt(c)}.`) }, { label: 'Keep it', action: () => options(i) }], () => options(i));
  };
  home();
}

// Look at something in the hall: the vault windows or the sealed door.
export function bankView(ctx, p) { const back = () => ctx.release(); ctx.cine(p.eye, p.look, p.fov || 56); audio.sfx('move'); ui.panel({ title: p.title, side: 'left', text: p.text(), onClose: back, options: [{ label: 'Step away', action: back }] }); }
