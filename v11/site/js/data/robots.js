// Robot bodies. unlock = missions that must be complete. Pairing bodies with planets is still to be decided.
export const robots = {
  scout: { name: 'Scout', unlock: 0, hull: 0xe9e6dc, accent: 0xff5326, eye: 0xffe2b0, w: 1, h: 1, walk: 4.2, run: 7.2, jump: 3.6, drain: 1, note: 'All-round starter body.' },
  hauler: { name: 'Hauler', unlock: 3, hull: 0xd9b23a, accent: 0x2b2b2e, eye: 0xfff0c0, w: 1.35, h: 1.08, walk: 3.4, run: 5.6, jump: 3, drain: 1.2, note: 'Heavy frame for high gravity and heavy ore.' },
  diver: { name: 'Diver', unlock: 3, hull: 0x2f8f9c, accent: 0xf2efe4, eye: 0xc8fff4, w: 1.05, h: .95, fins: true, walk: 3.6, run: 6, jump: 3.2, drain: 1, note: 'Sealed body that swims.' },
  skylark: { name: 'Skylark', unlock: 7, hull: 0xf4f4f2, accent: 0x3767d6, eye: 0xd6e6ff, w: .92, h: 1.04, jet: true, walk: 4.4, run: 7.6, jump: 4, drain: 1.1, note: 'Jetpack for planets with air.' },
  warden: { name: 'Warden', unlock: 7, hull: 0x4a4d55, accent: 0x9be04a, eye: 0xe6ffc8, w: 1.2, h: 1.12, walk: 3.8, run: 6.2, jump: 3.2, drain: .9, note: 'Shielded against heat and radiation, with gripping feet.' },
};
