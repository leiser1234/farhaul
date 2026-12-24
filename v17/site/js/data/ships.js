// Transport ships you can own and fly. The models and measurements are in models/craft.js, the flight setups in data/handling.js.
export const ships = {
  lifter: { name: 'Lifter', price: 0, bays: 3, handling: 'original', note: 'Three capsules. Steady and simple.' },
  petrel: { name: 'Petrel', price: 8000, bays: 6, handling: 'swift', summon: true, hover: true, note: 'Six capsules, quick handling, it hovers, and it comes when you call it.' },
};
// For testing: a line in Settings that swaps the ship at any time, without buying it. Set to false to take it out of the game.
export const TEST_SHIPS = true;
