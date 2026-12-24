// Missions run in order. `need` is capsules of each mineral. Three easy ones, then station upgrades (robots.js), then four more, then the last two.
export const missions = [
  { id: 'm1', title: 'First light', planet: 'moon', planetName: 'Selka', need: { lumenite: 3 } },
  { id: 'm2', title: 'Red harvest', planet: 'mars', planetName: 'Karrun', need: { ferrox: 3 } },
  { id: 'm3', title: 'Deep green', planet: 'forest', planetName: 'Arbora', need: { verdanite: 2, corallite: 1 } },
  { id: 'm4', title: 'Under the ice', planet: 'ice', planetName: 'Nerith', need: { glacite: 3 } },
  { id: 'm5', title: 'Fire line', planet: 'volcano', planetName: 'Ashkar', need: { pyrosite: 3 } },
  { id: 'm6', title: 'Overgrown', planet: 'jungle', planetName: 'Tamaru', need: { florium: 3 } },
  { id: 'm7', title: 'Loose rock', planet: 'asteroid', planetName: 'Ithra', need: { prismate: 3 } },
  { id: 'm8', title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 } },
  { id: 'm9', title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 } },
  { id: 'm10', title: 'White silence', planet: 'veyra', planetName: 'Veyra', need: { cryonex: 3 } },
  { id: 'm11', title: 'Last season', planet: 'wonswrold', planetName: 'Wonswrold', need: { aurelite: 1, fluvite: 1, emberite: 1 } },
];
