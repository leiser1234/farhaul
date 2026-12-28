// Elevator stops. Add a room: write a build(ctx) file in js/rooms and add one line here.
import { build as control } from '../rooms/control.js';
import { build as resource } from '../rooms/resource.js';
import { build as transport } from '../rooms/transportbay.js';
import { build as observatory } from '../rooms/observatory.js';
import { build as repair } from '../rooms/repair.js';
import { build as hall } from '../rooms/hall.js';
import { build as hab } from '../rooms/habdeck.js';
import { build as gallery } from '../rooms/gallery.js';
import { build as bank } from '../rooms/bank.js';
import { build as vault } from '../rooms/vault.js';
import { build as race } from '../rooms/racebay.js';
import { dock, port } from '../rooms/dock.js';
import { airlockRoom } from '../rooms/exit.js';
export const rooms = [
  // on = whose elevator stops here ('station' = the station's own, at the end of its docking hallway). where = only exists at that place
  { id: 'port', name: 'Station docking bay', note: 'Offload minerals, door to your ship', where: 'station', on: 'station', build: port },
  { id: 'hall', name: 'Market hall', note: 'Sell minerals, robots, equipment', where: 'station', on: 'station', build: hall },
  { id: 'bank', name: 'Bank', note: 'Storage, loans, options', where: 'station', on: 'station', build: bank },
  { id: 'vault', name: 'Vault', note: 'What you have stored', where: 'station', on: 'vault', up: 'bank', build: vault },   // up = its elevator only goes back to that room
  { id: 'gallery', name: 'Mineral gallery', note: 'Every mineral, and what it is for', where: 'station', on: 'station', build: gallery },
  { id: 'race', name: 'Race bay', note: 'Fly the Dart', where: 'station', on: 'station', build: race },
  { id: 'transport', name: 'Transport bay', note: 'Transport ship, cargo lift', build: transport },
  { id: 'dock', name: 'Docking bay', note: 'The way into the space station', build: dock },
  { id: 'control', name: 'Control room', note: 'Set course and scan planets', build: control },
  { id: 'resource', name: 'Resource room', note: 'Ten mineral bays', build: resource },
  { id: 'repair', name: 'Repair room', note: 'Recharge, repair, robot bodies', build: repair },
  { id: 'hab', name: 'Hab Deck', note: 'Your room, greenhouse, oil bath', build: hab },
  { id: 'observatory', name: 'Observatory', note: 'Glass dome and telescope', build: observatory },
  { id: 'airlock-top', name: 'Front top airlock', note: 'Ceiling hatch', build: airlockRoom('top') },
  { id: 'airlock-left', name: 'Left airlock', note: 'Hatch on the left wall', build: airlockRoom('left') },
  { id: 'airlock-right', name: 'Right airlock', note: 'Hatch on the right wall', build: airlockRoom('right') },
  { id: 'airlock-bottom', name: 'Rear bottom airlock', note: 'Floor hatch', build: airlockRoom('bottom') },
];
