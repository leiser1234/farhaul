// Package deals the market hall can offer: hand in the whole set and it pays `bonus` more than the capsules would one by one.
// Each market day three of these are picked, at least one of them from minerals you can already mine. Counts are capsules.
export const packages = [
  { name: 'Alpine set', need: { aurelite: 1, fluvite: 1, emberite: 1 }, bonus: .25 },
  { name: 'Lamp maker', need: { lumenite: 2, aurelite: 1 }, bonus: .2 },
  { name: 'Warm winter', need: { emberite: 2, aurelite: 1 }, bonus: .2 },
  { name: 'Ship fitter', need: { ferrox: 2, fluvite: 1 }, bonus: .2 },
  { name: 'Day and night', need: { ferrox: 1, lumenite: 1 }, bonus: .15 },
  { name: 'Garden box', need: { verdanite: 1, fluvite: 2 }, bonus: .25 },
  { name: 'Beach house', need: { corallite: 1, solite: 1, aurelite: 1 }, bonus: .25 },
  { name: 'Cold store', need: { glacite: 1, fluvite: 1 }, bonus: .2 },
  { name: 'Engine room', need: { solite: 2, ferrox: 2 }, bonus: .3 },
  { name: 'Hospital order', need: { corallite: 2, verdanite: 1 }, bonus: .2 },
  { name: 'Perfume house', need: { florium: 1, corallite: 1 }, bonus: .2 },
  { name: 'Robot minds', need: { prismate: 1, lumenite: 2 }, bonus: .25 },
  { name: 'Night market', need: { umbrite: 1, mycelite: 1 }, bonus: .2 },
  { name: 'Cable works', need: { vireline: 2, ferrox: 1 }, bonus: .25 },
  { name: 'New dock', need: { tessalt: 3, ferrox: 1 }, bonus: 1 },
  { name: 'Storm glass', need: { fulgurite: 1, umbrite: 1 }, bonus: .2 },
  { name: 'Old and new', need: { primordium: 1, halion: 1 }, bonus: .2 },
  { name: 'Star chamber', need: { noctalune: 1, prismate: 1 }, bonus: .2 },
];
// News that moves a price. {m} is the mineral.
export const news = {
  up: ['A lamp factory burned down. Everyone wants {m}.', 'A new station is being built, and it needs {m}.', 'A freighter full of {m} is missing.', 'Three buyers are fighting over {m}.', 'A famous robot was seen wearing {m}.', 'Doctors found a new use for {m}.'],
  down: ['Someone found {m} in an old storage room. Lots of it.', 'A big order for {m} was cancelled.', 'Fashion has moved on from {m}.', 'Two freighters full of {m} came in at once.'],
};
