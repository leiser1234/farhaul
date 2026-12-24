// Elevator stops. Add a room: write a build(ctx) file in js/rooms and add one line here.
import { build as control } from '../rooms/control.js';
import { build as resource } from '../rooms/resource.js';
import { build as transport } from '../rooms/transportbay.js';
import { build as observatory } from '../rooms/observatory.js';
import { build as repair } from '../rooms/repair.js';
import { build as exit } from '../rooms/exit.js';
export const rooms = [
  { id: 'observatory', name: 'Observatory', note: 'Glass dome and telescope', build: observatory },
  { id: 'control', name: 'Control room', note: 'Set course and scan planets', build: control },
  { id: 'repair', name: 'Repair room', note: 'Repairs and robot bodies', build: repair },
  { id: 'exit', name: 'Exit room', note: 'Airlock to the outside', build: exit },
  { id: 'resource', name: 'Resource room', note: 'Ten mineral bays', build: resource },
  { id: 'transport', name: 'Transport bay', note: 'Transport ship and cargo lift', build: transport },
];
