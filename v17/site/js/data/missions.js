// Bonus orders from the station: one for each planet, paid once, in any order. `need` is capsules of each mineral, `pay` is credits.
// Capsules you hand in go to an open order first. Everything else is yours to sell. Never change an `id`: saved games depend on it.
export const missions = [
  { id: 'm11', title: 'Last season', planet: 'wonswrold', planetName: 'Wonswrold', need: { aurelite: 1, fluvite: 1, emberite: 1 }, pay: 350 },
  { id: 'm1', title: 'First light', planet: 'moon', planetName: 'Selka', need: { lumenite: 3 }, pay: 250 },
  { id: 'm2', title: 'Red harvest', planet: 'mars', planetName: 'Karrun', need: { ferrox: 3 }, pay: 300 },
  { id: 'm4', title: 'Under the ice', planet: 'ice', planetName: 'Nerith', need: { glacite: 3 }, pay: 1100 },
  { id: 'm3', title: 'Deep green', planet: 'forest', planetName: 'Arbora', need: { verdanite: 2, corallite: 1 }, pay: 750 },
  { id: 'm6', title: 'Overgrown', planet: 'jungle', planetName: 'Tamaru', need: { florium: 3 }, pay: 2000 },
  { id: 'm7', title: 'Loose rock', planet: 'asteroid', planetName: 'Ithra', need: { prismate: 3 }, pay: 2500 },
  { id: 'm8', title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 }, pay: 3500 },
  { id: 'm9', title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 }, pay: 7000 },
  { id: 'm5', title: 'Fire line', planet: 'volcano', planetName: 'Ashkar', need: { pyrosite: 3 }, pay: 20000 },
  { id: 'm12', title: 'Wall flowers', planet: 'wind', planetName: 'Samun', need: { solite: 3 }, pay: 850 },
  { id: 'm13', title: 'Old water', planet: 'dino', planetName: 'Pangora', need: { primordium: 3 }, pay: 10000 },
  { id: 'm14', title: 'Lights out', planet: 'cave', planetName: 'Morvane', need: { umbrite: 3 }, pay: 3000 },
  { id: 'm15', title: 'Bottled lightning', planet: 'gas', planetName: 'Nimbara', need: { fulgurite: 3 }, pay: 5000 },
];
