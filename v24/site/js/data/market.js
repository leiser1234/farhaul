// Money. Every price is in this file or in data/gear.js and data/robots.js, so the balance can be changed without touching code.
// price = what the station pays for one full capsule. Rarer and harder to reach means dearer. sell: false = you can never get it from the bank with an option, only by mining.
export const market = {
  lumenite: { price: 60 }, ferrox: { price: 70 }, aurelite: { price: 80 }, fluvite: { price: 95 }, emberite: { price: 110 },
  verdanite: { price: 170 }, corallite: { price: 200 }, solite: { price: 220 }, glacite: { price: 280 },
  florium: { price: 520 }, cryonex: { price: 560 }, prismate: { price: 650, sell: false }, umbrite: { price: 720 }, mycelite: { price: 850 }, fulgurite: { price: 1250 },
  tessalt: { price: 40, sell: false }, vireline: { price: 400, sell: false }, noctalune: { price: 2900, sell: false }, copperite: { price: 6500, sell: false },   // copperite is not on any planet yet
  halion: { price: 1700, sell: false }, primordium: { price: 2400, sell: false }, pyrosite: { price: 4000, sell: false },
};
export const WANTED = 1.5;        // one mineral is wanted each market day, and the market hall pays this much more for it
export const DROP = .03, FLOOR = .6;   // selling many of one mineral on one market day lowers its price by this much each time, never below the floor
// How prices move from one market day to the next. Each keeps `back` of its distance from normal and gets a random push of about `swing`.
// shock = the chance of news, which adds up to `up` or takes away `down`. Prices never leave lo to hi: -.2 = 20% below normal, so selling the simple way is always fine.
export const WAVES = { back: .72, swing: .085, lo: -.2, hi: .45, shock: .08, up: [.14, .28], down: [.1, .18] };
// The bank. free = capsules stored for nothing, keep = charge a day for each one more, as a part of its price (least = at least this many credits), lend = how much of the value of
// what you stored you can borrow, rate = interest a day, patience = days without paying before it sells some of it, call = or when you owe this much of its value,
// lot = capsules in one option, fee = the bank's cut on an option, terms = market days, most = options open at once, repeat = times one package deal can be used.
export const BANK = { free: 5, keep: .01, least: 2, lend: .6, rate: .03, patience: 3, call: .85, lot: 5, fee: .1, terms: [2, 4], most: 8, repeat: 2 };
