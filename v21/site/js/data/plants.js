// What grows in the greenhouse on the Hab Deck. Each `id` has a builder of the same name in models/plants.js.
// origin: a planet id from data/planets.js, or any words. health, water and light are 0 to 1. mood is the flashing word on its screen.
export const plants = [
  { id: 'caps', name: 'Glowcaps', origin: 'vespera', health: .96, water: .74, light: .12, mood: 'GLOWING', hue: '#3ef5d8', text: 'A small cutting from the giant fungi of Vespera. There they grow taller than the mothership’s bay. In here they stay knee high, and they like it dark.' },
  { id: 'redwood', name: 'Redwood seedling', origin: 'forest', health: .91, water: .62, light: .7, mood: 'GROWING', hue: '#8fe07a', text: 'Three years old and already pushing at the glass. Its parents on Arbora are 60 metres tall, so it cannot stay for ever.' },
  { id: 'fireleaf', name: 'Tamaru fire lily', origin: 'jungle', health: .88, water: .9, light: .55, mood: 'IN FLOWER', hue: '#ff5a86', text: 'It lights the jungle paths on Tamaru at night. It drinks more than everything else in this room together.' },
  { id: 'kelp', name: 'Nerith sea ribbon', origin: 'ice', health: .82, water: 1, light: .3, mood: 'SUBMERGED', hue: '#5cc8ff', text: 'It grows under the ice of Nerith, so its bay is a tank. The water is kept at two degrees below zero.' },
  { id: 'reed', name: 'Salt reed', origin: 'solvane', health: .57, water: .2, light: .85, mood: 'NEEDS SALT', hue: '#ffc24a', text: 'From the rim of the brine basins on Solvane. Clean water makes it ill. It has been given too much of it.' },
  { id: 'watcher', name: 'Watcher', origin: 'Unknown', health: 1, water: .5, light: .5, mood: 'WATCHING', hue: '#c79bff', text: 'Found growing in an air filter. It turns to look at whoever is in the room. Nobody has seen it blink.' },
  { id: 'lantern', name: 'Lantern vine', origin: 'Grown on board', health: .94, water: .66, light: .4, mood: 'IN FRUIT', hue: '#ffb13d', text: 'A cross between two plants that should not have worked. The lanterns light up one after another, and nobody knows what they are counting.' },
  { id: 'tomato', name: 'Tomato', origin: 'Earth', health: .99, water: .8, light: .95, mood: 'RIPE', hue: '#ff4a32', text: 'For the guests. Humans get very excited about these.' },
];
