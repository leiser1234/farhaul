// Elevator stops. Add a room: write a build(ctx) file in js/rooms and add one line here.
import { build as control } from '../rooms/control.js';
import { build as resource } from '../rooms/resource.js';
import { build as transport } from '../rooms/transportbay.js';
import { build as observatory } from '../rooms/observatory.js';
import { build as repair } from '../rooms/repair.js';
import { build as hall } from '../rooms/hall.js';
import { airlockRoom } from '../rooms/exit.js';
export const rooms = [
  // where = the elevator only stops here at that place
  { id: 'hall', name: 'Station hall', note: 'Robot shop, trade counter, ships', where: 'station', build: hall },
  { id: 'control', name: 'Control room', note: 'Set course and scan planets', build: control },
  { id: 'transport', name: 'Transport bay', note: 'Transport ship, cargo lift', build: transport },
  { id: 'resource', name: 'Resource room', note: 'Ten mineral bays', build: resource },
  { id: 'repair', name: 'Repair room', note: 'Recharge, repair, robot bodies', build: repair },
  { id: 'observatory', name: 'Observatory', note: 'Glass dome and telescope', build: observatory },
  { id: 'airlock-top', name: 'Front top airlock', note: 'Ceiling hatch', build: airlockRoom('top') },
  { id: 'airlock-left', name: 'Left airlock', note: 'Hatch on the left wall', build: airlockRoom('left') },
  { id: 'airlock-right', name: 'Right airlock', note: 'Hatch on the right wall', build: airlockRoom('right') },
  { id: 'airlock-bottom', name: 'Rear bottom airlock', note: 'Floor hatch', build: airlockRoom('bottom') },
];
