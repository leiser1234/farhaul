# Dart export package

The Dart racing ship from Far Haul v20, exported for building a Microsoft Flight Simulator 2024 aircraft.
This is geometry, materials and textures only. There is no rig, animation, flight model or simulator code in it.

## Files

| File | What it is |
|---|---|
| `dart_exterior.glb` | The outside of the plane, 30 named parts, 7,972 triangles |
| `dart_cockpit.glb` | The cockpit, 47 named parts, 15,062 triangles |
| `dart_complete.glb` | Both together, lined up, without the `VIEW_` parts (see below) |
| `textures/` | Loose copies of the images that are already inside the GLB files |
| `previews/` | Pictures rendered in Blender from these files |

## Size and axes

- Units are metres. Length 22.6 m, span 17.5 m, height 6.5 m on its legs.
- In the GLB: +Y is up, the nose points to +Z, and the pilot's left is +X.
- In Blender after import: +Z is up, the nose points to -Y, and the pilot's left is +X. The MSFS 2024 SDK asks for metres and for the nose pointing down in top view, which this matches.
- The origin is on the ground, on the centre line. The SDK wants the vertical centre near the waterline, so the model will need moving down. The fuselage centre line is at 3.0 m.
- All positions below are GLB x, y, z. For Blender use (x, -z, y).

## Reference points (empties)

| Name | Position | Use |
|---|---|---|
| `PILOT_EYE` | 0, 3.62, 3.75 | Pilot camera |
| `WHEEL_PIVOT` | 0, 3.06, 4.19 | Turn the wheel about this node's own Z axis (own Y axis in Blender). Its tilt is already in the node |
| `WHEEL_COLUMN_PIVOT` | 0, 3.06, 4.19 | Same place and tilt, holds the column, which does not turn |
| `POINT_EXHAUST_L` / `_R` | +-2.46, 2.82, -9.48 | Exhaust effects |
| `POINT_CONTACT_NOSE` | 0, 0, 6 | Nose leg on the ground |
| `POINT_CONTACT_L` / `_R` | +-2.4, 0, -5.4 | Main legs on the ground |

## What still has to be made

1. **Cockpit opening.** `FUSELAGE` is a closed shape and `CANOPY` is a solid dark bubble. The pilot's eye is inside both. The hull has to be cut open under the canopy, and the canopy needs see-through glass. Every cockpit part except `VIEW_` already fits inside the hull.
2. **Control surfaces.** The wings and tail fins are single pieces. There are no ailerons, elevators, rudders or flaps.
3. **Landing gear.** The legs are fixed posts with flat feet. No wheels, bays or doors. Their pivots are at the hull end, so they can be swung.
4. **Cockpit interior.** There is no seat, floor, pedals, throttle, switches, side consoles or rear wall.
5. **Screens.** They are still pictures of the racing displays, on `SCREEN_MAIN`, `SCREEN_LEFT` and `SCREEN_RIGHT`. They need real flight instruments.
6. **Detail.** The game model is simple. The SDK asks for very detailed geometry on aircraft people fly.
7. **Texture mapping.** The hull uses one small repeating tile. Decals, wear and baked shading need a proper unwrap.
8. **Lights.** Both wingtip lights are green, as in the game. Real aircraft have red on the left and green on the right.

## Good to know

- `VIEW_NOSE`, `VIEW_WING_*` and `VIEW_STRIPE_*` in `dart_cockpit.glb` are stand-ins that the game shows from the pilot's seat. They do not match the outside model. Delete them once the real hull is visible from the cockpit.
- MSFS 2024 does not load GLB files with textures inside. Import the GLB into Blender and export `.gltf` with the MSFS 2024 plugin from the SDK. At the time of writing that plugin supports Blender 3.6, 4.2, 4.5 and 5.2 LTS only.
- The SDK expects the exterior and the interior as separate models, which is why there are two files.
- All 15 shift lights have their own material, so each can be switched on its own.
- `SPINE_STRIPE` is a straight bar. It stands clear of the hull at the tail. That is how the game model is.
- `_L` and `_R` always mean the pilot's left and right.

## Exterior parts

| Part | Triangles | Size x, y, z (m) | Pivot x, y, z (m) | Material |
|---|---|---|---|---|
| FUSELAGE | 504 | 3.326, 2.598, 21 | 0, 0, 0 | DART_PaintRed |
| NOSE_TIP | 216 | 1.218, 0.959, 2.904 | 0, 0, 0 | DART_PaintWhite |
| CANOPY | 952 | 1.728, 1.488, 5.52 | 0, 0, 0 | DART_CanopyGlass |
| WING_L | 44 | 7.765, 1.001, 9.14 | 0, 0, 0 | DART_PaintRed |
| WINGTIP_L | 44 | 1.635, 0.493, 3.021 | 0, 0, 0 | DART_PaintWhite |
| NACELLE_L | 112 | 1.968, 1.968, 7.2 | 0, 0, 0 | DART_PaintWhite |
| INTAKE_FACE_L | 112 | 1.68, 1.68, 0.24 | 0, 0, 0 | DART_MetalDark |
| INTAKE_RING_L | 1728 | 2.136, 2.136, 0.216 | 0, 0, 0 | DART_PaintRed |
| ENGINE_REAR_L | 112 | 1.488, 1.488, 0.96 | 0, 0, 0 | DART_MetalDark |
| NOZZLE_L | 56 | 1.667, 1.667, 0.576 | 0, 0, 0 | DART_MetalSteel |
| EXHAUST_GLOW_L | 112 | 1.19, 1.19, 0.072 | 2.46, 2.82, -8.995 | DART_EngineGlow |
| TAILFIN_L | 44 | 0.945, 2.936, 3.616 | 0, 0, 0 | DART_PaintRed |
| NAVLIGHT_L | 300 | 0.36, 0.12, 0.12 | 8.52, 2.1, -6.24 | DART_NavLight |
| GEAR_STRUT_L | 112 | 0.384, 2.04, 0.384 | 2.4, 2.04, -5.4 | DART_MetalSteel |
| GEAR_FOOT_L | 112 | 1.008, 0.264, 1.008 | 2.4, 2.04, -5.4 | DART_MetalDark |
| WING_R | 44 | 7.765, 1.001, 9.14 | 0, 0, 0 | DART_PaintRed |
| WINGTIP_R | 44 | 1.635, 0.493, 3.021 | 0, 0, 0 | DART_PaintWhite |
| NACELLE_R | 112 | 1.968, 1.968, 7.2 | 0, 0, 0 | DART_PaintWhite |
| INTAKE_FACE_R | 112 | 1.68, 1.68, 0.24 | 0, 0, 0 | DART_MetalDark |
| INTAKE_RING_R | 1728 | 2.136, 2.136, 0.216 | 0, 0, 0 | DART_PaintRed |
| ENGINE_REAR_R | 112 | 1.488, 1.488, 0.96 | 0, 0, 0 | DART_MetalDark |
| NOZZLE_R | 56 | 1.667, 1.667, 0.576 | 0, 0, 0 | DART_MetalSteel |
| EXHAUST_GLOW_R | 112 | 1.19, 1.19, 0.072 | -2.46, 2.82, -8.995 | DART_EngineGlow |
| TAILFIN_R | 44 | 0.945, 2.936, 3.616 | 0, 0, 0 | DART_PaintRed |
| NAVLIGHT_R | 300 | 0.36, 0.12, 0.12 | -8.52, 2.1, -6.24 | DART_NavLight |
| GEAR_STRUT_R | 112 | 0.384, 2.04, 0.384 | -2.4, 2.04, -5.4 | DART_MetalSteel |
| GEAR_FOOT_R | 112 | 1.008, 0.264, 1.008 | -2.4, 2.04, -5.4 | DART_MetalDark |
| GEAR_STRUT_NOSE | 112 | 0.384, 2.28, 0.384 | 0, 2.28, 6 | DART_MetalSteel |
| GEAR_FOOT_NOSE | 112 | 1.008, 0.264, 1.008 | 0, 2.28, 6 | DART_MetalDark |
| SPINE_STRIPE | 300 | 0.312, 0.287, 10.798 | 0, 0, 0 | DART_PaintWhite |

## Cockpit parts

| Part | Triangles | Size x, y, z (m) | Pivot x, y, z (m) | Material |
|---|---|---|---|---|
| VIEW_NOSE | 320 | 2.081, 1.51, 8.25 | 0, 0, 0 | PIT_PaintRed |
| VIEW_STRIPE_C | 588 | 0.2, 0.581, 6.375 | 0, 0, 0 | PIT_PaintWhite |
| VIEW_STRIPE_L | 588 | 0.05, 0.02, 5.4 | 0, 0, 0 | PIT_PaintWhite |
| VIEW_WING_L | 12 | 5.6, 0.12, 5.4 | 0, 0, 0 | PIT_PaintRed |
| VIEW_STRIPE_R | 588 | 0.05, 0.02, 5.4 | 0, 0, 0 | PIT_PaintWhite |
| VIEW_WING_R | 12 | 5.6, 0.12, 5.4 | 0, 0, 0 | PIT_PaintRed |
| DASH_COWL_INNER | 72 | 1.68, 0.31, 0.792 | 0, 0, 0 | PIT_Carbon |
| DASH_COWL_OUTER | 72 | 2.04, 0.06, 0.961 | 0, 0, 0 | PIT_PaintRedCowl |
| SIDE_WALL_LOWER | 72 | 1.2, 0.6, 0.566 | 0, 0, 0 | PIT_Carbon |
| DASH_LIP | 960 | 1.702, 0.032, 0.844 | 0, 0, 0 | PIT_Steel |
| WINDSCREEN_FRAME | 800 | 1.459, 0.647, 0.222 | 0, 0, 0 | PIT_Dark |
| ROLL_BAR | 800 | 1.684, 1.174, 0.229 | 0, 0, 0 | PIT_PaintRed |
| FRAME_STRUT_L | 800 | 0.16, 0.396, 1.014 | 0, 0, 0 | PIT_Dark |
| HARNESS_L | 588 | 0.1, 0.471, 0.185 | 0, 0, 0 | PIT_Harness |
| FRAME_STRUT_R | 800 | 0.16, 0.396, 1.014 | 0, 0, 0 | PIT_Dark |
| HARNESS_R | 588 | 0.1, 0.471, 0.185 | 0, 0, 0 | PIT_Harness |
| CANOPY_INNER_GLASS | 1240 | 1.491, 0.459, 2.144 | 0, 0, 0 | PIT_Glass |
| SCREEN_MAIN | 2 | 0.5, 0.267, 0.113 | 0, 3.305, 4.41 | PIT_ScreenMain |
| SCREEN_MAIN_BEZEL | 588 | 0.54, 0.308, 0.153 | 0, 3.305, 4.41 | PIT_Dark |
| SCREEN_LEFT | 2 | 0.231, 0.215, 0.205 | 0.43, 3.29, 4.25 | PIT_ScreenLeft |
| SCREEN_LEFT_BEZEL | 588 | 0.272, 0.256, 0.246 | 0.43, 3.29, 4.25 | PIT_Dark |
| SCREEN_RIGHT | 2 | 0.231, 0.215, 0.205 | -0.43, 3.29, 4.25 | PIT_ScreenRight |
| SCREEN_RIGHT_BEZEL | 588 | 0.272, 0.256, 0.246 | -0.43, 3.29, 4.25 | PIT_Dark |
| SHIFTLIGHT_01 | 48 | 0.022, 0.025, 0.018 | 0.203, 3.482, 4.46 | PIT_ShiftLightGreen01 |
| SHIFTLIGHT_02 | 48 | 0.022, 0.025, 0.018 | 0.174, 3.482, 4.46 | PIT_ShiftLightGreen02 |
| SHIFTLIGHT_03 | 48 | 0.022, 0.025, 0.018 | 0.145, 3.482, 4.46 | PIT_ShiftLightGreen03 |
| SHIFTLIGHT_04 | 48 | 0.022, 0.025, 0.018 | 0.116, 3.482, 4.46 | PIT_ShiftLightGreen04 |
| SHIFTLIGHT_05 | 48 | 0.022, 0.025, 0.018 | 0.087, 3.482, 4.46 | PIT_ShiftLightGreen05 |
| SHIFTLIGHT_06 | 48 | 0.022, 0.025, 0.018 | 0.058, 3.482, 4.46 | PIT_ShiftLightGreen06 |
| SHIFTLIGHT_07 | 48 | 0.022, 0.025, 0.018 | 0.029, 3.482, 4.46 | PIT_ShiftLightAmber07 |
| SHIFTLIGHT_08 | 48 | 0.022, 0.025, 0.018 | 0, 3.482, 4.46 | PIT_ShiftLightAmber08 |
| SHIFTLIGHT_09 | 48 | 0.022, 0.025, 0.018 | -0.029, 3.482, 4.46 | PIT_ShiftLightAmber09 |
| SHIFTLIGHT_10 | 48 | 0.022, 0.025, 0.018 | -0.058, 3.482, 4.46 | PIT_ShiftLightAmber10 |
| SHIFTLIGHT_11 | 48 | 0.022, 0.025, 0.018 | -0.087, 3.482, 4.46 | PIT_ShiftLightAmber11 |
| SHIFTLIGHT_12 | 48 | 0.022, 0.025, 0.018 | -0.116, 3.482, 4.46 | PIT_ShiftLightRed12 |
| SHIFTLIGHT_13 | 48 | 0.022, 0.025, 0.018 | -0.145, 3.482, 4.46 | PIT_ShiftLightRed13 |
| SHIFTLIGHT_14 | 48 | 0.022, 0.025, 0.018 | -0.174, 3.482, 4.46 | PIT_ShiftLightRed14 |
| SHIFTLIGHT_15 | 48 | 0.022, 0.025, 0.018 | -0.203, 3.482, 4.46 | PIT_ShiftLightRed15 |
| SHIFTLIGHT_BAR | 588 | 0.48, 0.036, 0.033 | 0, 0, 0 | PIT_Dark |

## Wheel parts

Sizes and pivots here are relative to `WHEEL_PIVOT`, or `WHEEL_COLUMN_PIVOT` for the column.

| Part | Triangles | Size x, y, z (m) | Pivot x, y, z (m) | Material |
|---|---|---|---|---|
| WHEEL_HUB | 588 | 0.2, 0.1, 0.04 | 0, 0, 0 | PIT_Carbon |
| WHEEL_GRIP_L | 588 | 0.064, 0.169, 0.05 | 0, 0, 0 | PIT_Grip |
| WHEEL_SPOKE_L | 588 | 0.07, 0.03, 0.03 | 0, 0, 0 | PIT_Carbon |
| WHEEL_BUTTON_L | 48 | 0.024, 0.024, 0.02 | 0, 0, 0 | PIT_ButtonL |
| WHEEL_GRIP_R | 588 | 0.064, 0.169, 0.05 | 0, 0, 0 | PIT_Grip |
| WHEEL_SPOKE_R | 588 | 0.07, 0.03, 0.03 | 0, 0, 0 | PIT_Carbon |
| WHEEL_BUTTON_R | 48 | 0.024, 0.024, 0.02 | 0, 0, 0 | PIT_ButtonR |
| WHEEL_COLUMN | 48 | 0.06, 0.06, 0.4 | 0, 0, 0 | PIT_Dark |
