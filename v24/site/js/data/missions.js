// Targets: what the station asks for, in steps. `stage` is the step. When everything in one step is handed in, the next step is given out. Nothing is locked: a planet can be visited
// before it is a target, and capsules sold early still count. `need` is capsules of each mineral, `pay` is credits when complete.
// Never change an `id`: saved games depend on it.
export const missions = [
  { id: 'm11', stage: 1, title: 'Last season', planet: 'wonswrold', planetName: 'Wonswrold', need: { aurelite: 1, fluvite: 1, emberite: 1 }, pay: 350 },
  { id: 'm1', stage: 2, title: 'First light', planet: 'moon', planetName: 'Selka', need: { lumenite: 3 }, pay: 250 },
  { id: 'm2', stage: 2, title: 'Red harvest', planet: 'mars', planetName: 'Karrun', need: { ferrox: 3 }, pay: 300 },
  { id: 'm4', stage: 3, title: 'Under the ice', planet: 'ice', planetName: 'Nerith', need: { glacite: 3 }, pay: 1100 },
  { id: 'm3', stage: 3, title: 'Deep green', planet: 'forest', planetName: 'Arbora', need: { verdanite: 2, corallite: 1 }, pay: 750 },
  { id: 'm6', stage: 4, title: 'Overgrown', planet: 'jungle', planetName: 'Tamaru', need: { florium: 3 }, pay: 2000 },
  { id: 'm7', stage: 4, title: 'Loose rock', planet: 'asteroid', planetName: 'Ithra', need: { prismate: 3 }, pay: 2500 },
  { id: 'm8', stage: 5, title: 'Spore tide', planet: 'vespera', planetName: 'Vespera', need: { mycelite: 3 }, pay: 3500 },
  { id: 'm9', stage: 7, title: 'Salt tide', planet: 'solvane', planetName: 'Solvane', need: { halion: 3 }, pay: 7000 },
  { id: 'm5', stage: 8, title: 'Fire line', planet: 'volcano', planetName: 'Ashkar', need: { pyrosite: 3 }, pay: 20000 },
  { id: 'm12', stage: 3, title: 'Wall flowers', planet: 'wind', planetName: 'Samun', need: { solite: 3 }, pay: 850 },
  { id: 'm13', stage: 7, title: 'Old water', planet: 'dino', planetName: 'Pangora', need: { primordium: 3 }, pay: 10000 },
  { id: 'm14', stage: 4, title: 'Lights out', planet: 'cave', planetName: 'Morvane', need: { umbrite: 3 }, pay: 3000 },
  { id: 'm15', stage: 6, title: 'Bottled lightning', planet: 'gas', planetName: 'Nimbara', need: { fulgurite: 3 }, pay: 5000 },
  // Back to planets you know, for minerals you could not reach the first time.
  { id: 'm16', stage: 5, title: 'Loose threads', planet: 'forest', planetName: 'Arbora', need: { vireline: 3 }, pay: 1800 },
  { id: 'm17', stage: 6, title: 'High ground', planet: 'mars', planetName: 'Karrun', need: { tessalt: 3 }, pay: 1500 },
  { id: 'm18', stage: 8, title: 'Nobody is looking', planet: 'moon', planetName: 'Selka', need: { noctalune: 3 }, pay: 11000 },
];
