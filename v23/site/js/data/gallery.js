// The mineral gallery on the space station: what every mineral is used for. Read by rooms/gallery.js.
// `soon: true` in data/resources.js marks minerals that can be seen here but not mined yet.
import { market } from './market.js';
import { resources } from './resources.js';
export const uses = {
  tessalt: 'Pressed into floor tiles and hull plates. If you are standing on something grey in space, it is probably Tessalt. Builders buy it by the shipload.',
  lumenite: 'Gives off a calm white light for about ninety years. Every corridor lamp and reading light on this station has a sliver of it inside.',
  ferrox: 'Heavy, tough and easy to melt. It becomes beams, bolts and engine blocks. Most robots carry about four kilos of Ferrox in their legs.',
  aurelite: 'Soaks up sunlight and gives it back as warmth after dark. Ski resorts once lined their windows with it. Now it keeps greenhouses going through the night.',
  fluvite: 'Always slightly wet to the touch. Ground into filters, it cleans a whole ship\'s drinking water, and it never wears out.',
  emberite: 'Stays at exactly the temperature of a good fireplace. Used in cooking plates, hand warmers and the beds of very old cats.',
  verdanite: 'It grows, slowly, even in a drawer. Farmers mix it into dead soil, and a week later something green comes up.',
  corallite: 'Full of tiny rooms, like a sponge made of stone. Hospitals use it as a frame for healing bones, because the body cannot tell the difference.',
  solite: 'Burns clean and slow, and tastes awful. It powers most of the small thrusters you see flying round the station.',
  glacite: 'Never melts, whatever you do to it. A thumb-sized piece keeps a reactor cool for a year. Do not lick it.',
  vireline: 'Long green threads that can be spun like wool. Woven into cable, one strand as thin as a hair can lift a transport ship.',
  florium: 'Smells different to everyone, usually of something from childhood. Perfume makers and doctors fight over it at every auction.',
  prismate: 'Splits a thought-signal the way glass splits light. Without it there are no robot minds. There is a piece the size of a pea in your own head.',
  umbrite: 'Drinks light. A ship painted with ground Umbrite cannot be seen against the stars, which is useful for astronomers and for smugglers.',
  mycelite: 'Two pieces cut from one crystal always hum the same note, however far apart. That is how messages cross the galaxy without a wire.',
  fulgurite: 'Lightning that forgot to leave. One crystal holds enough charge to start a warp drive, so handle it with rubber gloves and good manners.',
  halion: 'Turns poison into plain salt water. A handful cleaned an entire sea on the colony of Marrow, and the fish have been polite ever since.',
  noctalune: 'Glows only when nobody is looking straight at it. Navigators grind it into lenses that show where a wormhole will open next week.',
  primordium: 'Older than the stars around it. The things trapped inside are not quite asleep. It is used to restart life on worlds that lost it.',
  pyrosite: 'Burns without ever burning up. One capsule lights a city for a century. It can only be cut by something hotter than itself, so nobody has cut it twice.',
  copperite: 'The rarest thing anyone has ever found. It hums when you hold it, and every machine nearby runs a little better. Three pieces are known. All three are in front of you.',
};
// Rarity from 1 to 100, worked out from what a capsule is worth: twice the price is always the same step up.
const LO = 38, HI = 6500;
export const rarity = id => Math.max(1, Math.min(100, Math.round(100 * Math.log((market[id]?.price || LO) / LO) / Math.log(HI / LO))));
export const grade = r => r >= 100 ? 'The rarest of all' : r >= 80 ? 'Extremely rare' : r >= 62 ? 'Very rare' : r >= 45 ? 'Rare' : r >= 26 ? 'Uncommon' : 'Common';
// How many pieces stand in its column.
export const pieces = id => { const r = rarity(id); return id === 'copperite' ? 3 : Math.max(4, Math.round(92 * (1 - r / 100) ** 1.35)); };
export const shown = () => Object.keys(uses).filter(id => resources[id]).sort((a, b) => market[a].price - market[b].price);
