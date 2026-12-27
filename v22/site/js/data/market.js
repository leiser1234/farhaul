// Money. Every price is in this file or in data/gear.js and data/robots.js, so the balance can be changed without touching code.
// price = what the station pays for one full capsule. Rarer and harder to reach means dearer. sell: false = the station never sells it.
export const market = {
  lumenite: { price: 60 }, ferrox: { price: 70 }, aurelite: { price: 80 }, fluvite: { price: 95 }, emberite: { price: 110 },
  verdanite: { price: 170 }, corallite: { price: 200 }, solite: { price: 220 }, glacite: { price: 280 },
  florium: { price: 520 }, cryonex: { price: 560 }, prismate: { price: 650, sell: false }, umbrite: { price: 720 }, mycelite: { price: 850 }, fulgurite: { price: 1250 },
  tessalt: { price: 40, sell: false }, vireline: { price: 400, sell: false }, noctalune: { price: 2900, sell: false }, copperite: { price: 6500, sell: false },   // not on any planet yet
  halion: { price: 1700, sell: false }, primordium: { price: 2400, sell: false }, pyrosite: { price: 4000, sell: false },
};
export const MARKUP = 2;          // buying costs this many times what selling pays
export const WANTED = 1.5;        // one mineral is wanted each visit and pays this much more
export const DROP = .03, FLOOR = .6;   // selling many of one mineral in a visit lowers its price by this much each time, never below the floor
