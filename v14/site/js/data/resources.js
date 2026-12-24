// Resources. hard: the drill level it needs, 1 to 4. robot: only this body can mine it. effect: 'glow' steady, 'pulse' breathing, 'dual' swaps two colours, 'rainbow' cycles, 'radiate' sends out rings.
export const resources = {
  lumenite: { hard: 1, name: 'Lumenite', kind: 'Light crystal', mass: 412, heat: 0.12, rad: 0.2, color: 0x9fd8ff, color2: 0xffffff, effect: 'pulse', shape: 'spire', power: 1.7 },
  ferrox: { hard: 1, name: 'Ferrox', kind: 'Heavy ore', mass: 980, heat: 0.66, rad: 0.3, color: 0xff5a1f, color2: 0xffc23d, effect: 'dual', shape: 'cube', power: 1.8 },
  verdanite: { hard: 2, name: 'Verdanite', kind: 'Living crystal', mass: 365, heat: 0.3, rad: 0.1, color: 0x4dff8a, color2: 0xd4ff5a, effect: 'glow', shape: 'spire', power: 1.5 },
  corallite: { hard: 2, name: 'Corallite', kind: 'Reef mineral', mass: 330, heat: .2, rad: .05, color: 0xff7f66, color2: 0xffd0a8, effect: 'pulse', shape: 'coral', power: 1.3 },
  glacite: { hard: 2, robot: 'diver', name: 'Glacite', kind: 'Frozen gas', mass: 288, heat: 0.03, rad: 0.15, color: 0x3df0ff, color2: 0x6a7bff, effect: 'dual', shape: 'shard', power: 1.5 },
  pyrosite: { hard: 4, robot: 'warden', name: 'Pyrosite', kind: 'Volcanic glass', mass: 860, heat: 0.95, rad: 0.7, color: 0xff2d12, color2: 0xff8a1f, effect: 'radiate', shape: 'shard', power: 2 },
  cryonex: { name: 'Cryonex', kind: 'Pressure crystal', mass: 400, heat: .3, rad: .2, color: 0x00cfd9, color2: 0xbfffff, effect: 'pulse', shape: 'spire', power: 1.6 },
  solite: { hard: 2, name: 'Solite', kind: 'Sun-baked salt', mass: 430, heat: 0.55, rad: 0.35, color: 0xffc02e, color2: 0xffe08a, effect: 'pulse', shape: 'cube', power: .9 },
  florium: { hard: 3, name: 'Florium', kind: 'Resin gem', mass: 240, heat: 0.35, rad: 0.05, color: 0xff5fc8, color2: 0x8f5bff, effect: 'dual', shape: 'spire', power: .75 },
  primordium: { hard: 4, robot: 'diver', name: 'Primordium', kind: 'Ancient amber', mass: 610, heat: 0.4, rad: 0.85, color: 0xa066ff, color2: 0x4dffc4, effect: 'radiate', shape: 'orb', power: .8 },
  prismate: { hard: 3, name: 'Prismate', kind: 'Star fragment', mass: 1450, heat: 0.5, rad: 0.95, color: 0xffffff, color2: 0xffffff, effect: 'rainbow', shape: 'orb', power: .8 },
  mycelite: { hard: 3, robot: 'skylark', name: 'Mycelite', kind: 'Spore crystal', mass: 310, heat: .22, rad: .35, color: 0x3ef5d4, color2: 0xd870ff, effect: 'dual', shape: 'orb', power: .8 },
  aurelite: { hard: 1, name: 'Aurelite', kind: 'Alpenglow crystal', mass: 520, heat: .34, rad: .12, color: 0xffb52e, color2: 0xfff0b0, effect: 'pulse', shape: 'spire', power: 1.3 },
  fluvite: { hard: 1, name: 'Fluvite', kind: 'River crystal', mass: 305, heat: .04, rad: .18, color: 0x7d6bff, color2: 0x4fe0ff, effect: 'dual', shape: 'shard', power: 1.5 },
  emberite: { hard: 1, name: 'Emberite', kind: 'Hearth stone', mass: 690, heat: .8, rad: .4, color: 0xff2f5a, color2: 0xff9a5a, effect: 'glow', shape: 'cube', power: 1.5 },
  halion: { hard: 4, robot: 'warden', name: 'Halion', kind: 'Brine crystal', mass: 460, heat: .18, rad: .28, color: 0xffe46b, color2: 0x3ef0d8, effect: 'dual', shape: 'cube', power: .9 },
};
