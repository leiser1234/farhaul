// Equipment you buy at the station. (Room for more capsules comes with a new ship, see data/ships.js.) Level 1 is what everybody starts with. `v` is what the level does, `price` what it costs.
export const gear = {
  drill: { name: 'Drill', what: 'Cuts harder minerals, and cuts faster', levels: [{ price: 0, v: 1, note: 'Cuts soft minerals.' }, { price: 500, v: 1.35, note: 'Cuts medium minerals: Verdanite, Corallite, Solite, Glacite and Vireline.' }, { price: 3500, v: 1.8, note: 'Cuts hard minerals: Florium, Prismate, Umbrite, Mycelite and Fulgurite.' }, { price: 14000, v: 2.4, note: 'Cuts the hardest minerals there are: Halion, Primordium, Noctalune and Pyrosite.' }] },
  jetpack: { name: 'Jetpack', what: 'Longer flights for robots that have one', levels: [{ price: 0, v: 2.8, note: 'About three seconds of lift.' }, { price: 6000, v: 8, note: 'Eight seconds of lift, and free flight where there is no ground at all.' }] },
  battery: { name: 'Battery', what: 'Longer trips on foot', levels: [{ price: 0, v: 1, note: 'The standard battery.' }, { price: 800, v: .65, note: 'Lasts half as long again.' }, { price: 5000, v: .4, note: 'Lasts two and a half times as long.' }] },
};
// The order the game suggests buying things in: ['robot', 'ship' or a gear id, then which one or which level]. The first one you do not have is your goal on screen.
export const path = [['drill', 2], ['robot', 'diver'], ['drill', 3], ['robot', 'skylark'], ['jetpack', 2], ['ship', 'petrel'], ['drill', 4], ['robot', 'warden'], ['battery', 2], ['robot', 'hauler'], ['battery', 3]];
