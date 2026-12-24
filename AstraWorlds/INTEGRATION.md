# Veyra integration for Far Haul v5.2

The patch and the manual steps below are alternatives. All paths start at the folder containing build.mjs.

## Apply the patch

Start from a fresh copy of v5. From the copy, run the following commands with the absolute path of the extracted patch. A clean check means the edits match the base. If the check fails, merge the changes below into your newer files.

```powershell
git apply --check "S:\Software Projects\FarHaulSpace\AstraWorlds\Veyra.patch"
git apply "S:\Software Projects\FarHaulSpace\AstraWorlds\Veyra.patch"
```

## Manual steps

1. Copy the complete `site/js/worlds/veyra.js` file from the supplied source into the same folder in the game.
2. In `site/js/worlds/index.js`, keep the existing imports and replace the final biomes export with these lines. Preserve any additional biome entries in newer versions.

```js
import * as veyra from './veyra.js';
export const biomes = { forest, ice, volcano, veyra };
```

3. In `site/js/data/planets.js`, insert this survey, helper and terrain function immediately before `export const planets = {`. This uses the existing clamp, smooth, noise2, ridge2, pad and edge helpers.

```js
// Veyra. Survey of Falcon Ridge from SnowWorld Extreme Skiing, every 40 m.
// Triples are piste X, height above Glasswater and bypass X. No runtime dependency.
const falcon = [
  0,2480,0,  0,2406,0,  0,2331,0,  0,2257,0,  0,2183,0,  0,2108,0,  0,2035,5,  0,1974,23,  0,1935,46,  0,1912,69,
  0,1889,83,  0,1863,85,  0,1841,85,  0,1827,85,  0,1817,85,  0,1765,85,  0,1679,83,  0,1625,48,  0,1616,-10,  0,1606,-62,
  0,1593,-80,  0,1561,-70,  0,1517,-50,  0,1472,-28,  0,1424,-9,  0,1374,0,  0,1321,0,  0,1267,0,  0,1211,0,  1,1156,0,
  2,1100,0,  4,1045,0,  8,989,0,  12,934,0,  16,884,0,  0,848,0,  -3,824,0,  -19,803,0,  -39,780,0,  -51,755,0,
  -48,727,0,  -35,698,0,  -16,669,0,  7,642,0,  31,618,0,  53,596,0,  70,574,0,  79,548,0,  79,513,0,  72,478,0,
  61,443,0,  47,413,0,  32,390,0,  18,367,0,  7,339,0,  1,310,0,  0,281,0,  0,250,0,  0,218,0,  -8,188,0,
  -4,160,0,  -2,135,0,  -1,113,0,  0,95,0,  0,80,0,  0,70,0,  0,64,0,  0,42,0,  0,6,0,  0,0,0,
  0,0,0,  0,0,0,  0,0,0,  0,-3,0,  0,-14,0,  1,-32,0,  2,-57,0,  5,-82,0,  9,-105,0,  13,-126,0,
  16,-145,0,  16,-165,0,  13,-187,0,  9,-212,0,  5,-240,0,  2,-270,0,  1,-302,0,  0,-333,0,  0,-361,0,  0,-386,0,
  0,-407,0,  0,-421,0,  0,-433,0,  0,-450,0,  0,-532,0,  0,-566,0,  0,-587,0,  0,-694,0,  0,-696,0,  0,-747,0,
  0,-805,0,  0,-840,0,  0,-879,0,  0,-922,0,  0,-970,0,  0,-1022,0,  0,-1077,0,  0,-1132,0,  0,-1188,0,  0,-1244,0,
  -1,-1299,0,  -3,-1355,0,  -6,-1409,0,  -9,-1456,0,  -14,-1494,0,  -17,-1526,0,  -18,-1555,0,  -16,-1580,0,  -12,-1604,0,  -7,-1625,0,
  -4,-1646,0,  -2,-1668,0,  -1,-1691,0,  0,-1710,0,  0,-1723,0,  0,-1731,0,  0,-1743,0,  0,-1761,0,  0,-1776,0,  0,-1796,0,
  1,-1816,0,  2,-1837,0,  5,-1860,0,  10,-1884,0,  16,-1905,0,  18,-1924,0,  16,-1947,0,  11,-1965,0,  5,-1986,0,  2,-2009,0,
  1,-2036,-10,  0,-2066,-30,  0,-2097,-53,  0,-2127,-74,  0,-2156,-87,  0,-2182,-88,  0,-2204,-88,  0,-2222,-88,  0,-2236,-88,  0,-2255,-88,
  0,-2329,-88,  0,-2405,-88,  0,-2466,-88,  0,-2505,-88,  0,-2543,-88,  0,-2580,-88,  0,-2619,-88,  0,-2659,-88,  0,-2703,-88,  0,-2751,-88,
  0,-2802,-88,  0,-2857,-88,  0,-2915,-88,  0,-2973,-86,  0,-3031,-74,  0,-3089,-54,  0,-3147,-32,  0,-3205,-12,  0,-3261,-1,  0,-3309,0,
  0,-3347,0,  0,-3378,0,  0,-3406,0,  0,-3433,0,  0,-3458,0,  0,-3482,0,  0,-3506,0,  0,-3529,0,  0,-3549,0,  0,-3566,0,
  0,-3585,0,  0,-3612,0,  0,-3631,0,  0,-3651,0,  0,-3674,0,  0,-3702,0,  0,-3720,0,  0,-3738,0,  0,-3760,0,  0,-3785,0,
  0,-3808,0,  0,-3821,0,  0,-3826,0,  0,-3826,0,  0,-3826,0,
];
export function ridgeLine(z, field = 0) {
  const u = clamp((2801 + (z < 0 ? z : z / .9)) / 40, 0, falcon.length / 3 - 1.00001);
  const i = Math.floor(u), a = i * 3 + field;
  return falcon[a] + (falcon[a + 3] - falcon[a]) * (u - i);
}
function veyraHeight(x, z) {
  const r = Math.sqrt(x*x + z*z);
  if (r < 30 || r >= 6000) return 0;
  const lake = Math.max(Math.abs(x)/271, Math.abs(z)/148);
  const drifts = .55*noise2(x/32, z/39) + .105*noise2(x/8, z/10);
  if (lake <= 1) return pad(r) * drifts;
  const line = ridgeLine(z), h = ridgeLine(z, 1), fork = ridgeLine(z, 2);
  // Fold the lower valley into the spherical terrain patch. Leave the upper drop full size.
  const grade = h < 0 ? h / (1 - h/1720) : h;
  const dx = Math.abs(x-line), lane = Math.min(dx, Math.abs(fork) > 1 ? Math.abs(x-fork)+13 : dx);
  const open = smooth(1, 1.86, lake);
  const roll = smooth(-1510,-1210,z)*(1-smooth(-710,-470,z));
  const shoulder = smooth(29-16*roll, 190-115*roll, lane);
  const flank = Math.max(0, dx-88+noise2(z/280,x/320)*41);
  const ribs = ridge2(x/1040+4,z/1190,4), cuts = Math.abs(noise2(x/197,z/210));
  // Folded snow ridges. Limit local relief instead of multiplying noise by elevation.
  const wall = Math.min(flank*.78, 310+1010*ribs) + Math.min(1,flank/480)*(ribs*185-68*cuts);
  const crown = Math.max(0, 986-Math.abs(x+1115+z*.17)*1.11-Math.abs(z+726)*1.04);
  const saw = Math.max(0, 286-Math.abs(x-142)*1.06-Math.abs(z-1014)*.88-91*cuts);
  const horn = Math.max(0,795-Math.abs(x-980-z*.29)*1.69-Math.abs(z+1025)*1.11);
  const crags = wall + 87*roll + 42*ribs + crown + saw + horn;
  const end = Math.max(0,-2801-z);
  const summit = Math.min(285, end*1.55)-Math.min(1760,Math.max(0,end-185)*1.37);
  const apron = smooth(0,1,Math.max((Math.abs(x)-218)/354,(Math.abs(z)-164)/435));
  const run = grade + summit + 6*noise2(x/52,z/72)*smooth(14,50,lane);
  return edge(r) * (drifts + open*(run + shoulder*crags*apron));
}
```

Inside the same planets object, insert the settings after volcano and before wind. Keep all four unbuilt entries.

```js
  veyra: {
    id: 'veyra', name: 'Veyra', kind: 'Glacial peaks and avalanches', res: ['cryonex'], biome: 'veyra', gravity: 9.8, radius: 120000, body: null,
    atmo: { zenith: 0x346cb4, horizon: 0xd3e5f7, rim: 0x9bcaff, fog: .00031, fall: 1450, top: 24000, veil: .93 },
    clouds: { color: 0xffffff, cover: .12, dark: 0x9ab1d0 },
    colors: { a: 0x90adc7, b: 0xe2effa, c: 0xffffff, crater: 0, freq: 6.2, cap: 0, vein: 0x6584a8, veinK: .35, veinE: 0 },
    sun: { az: -.92, el: .52, power: 2.32, color: 0xfff5e8 }, ambient: .96, giant: false,
    ground: { height: () => veyraHeight, rocks: { n: 0, big: 0, color: 0x8a9dae }, tint: 0xc5d7e9, dust: 0xffffff },
    sites: [{ x: 12, z: -102, n: 6, spread: 15 }, { x: -148, z: -52, n: 7, spread: 18 }, { x: 166, z: 38, n: 7, spread: 18 }, { x: -213, z: 105, n: 8, spread: 21 }],
    tip: 'Mine Cryonex on Glasswater. Wait for the powder to pass before crossing the orange poles.',
  },
```

4. In `site/js/data/resources.js` insert the next line in the resources object immediately before solite.

```js
  cryonex: { name: 'Cryonex', kind: 'Pressure crystal', mass: 400, heat: .3, rad: .2, color: 0x00cfd9, color2: 0xbfffff, effect: 'pulse', shape: 'spire', power: 1.6 },
```

5. Append to the missions array in `site/js/data/missions.js`, after m5 and before the closing bracket.

```js
  { id: 'm6', title: 'White silence', planet: 'veyra', planetName: 'Veyra', need: { cryonex: 3 } },
```

6. Merge the Veyra entry and mission notes from GAME.md. No additional runtime files or packages are needed. Install the existing package.json dependencies in the copy if needed, run `node build.mjs`, then open `far-haul-offline.html`. In the normal game the route unlocks after Ashkar. To test immediately, turn on Full access in Settings and select Veyra at the helm.

## Terrain and simulation

The 195 triples in planets.js are samples at 40 m spacing from the user's Falcon Ridge course. They contain piste X, height relative to Glasswater and bypass X. Positive Z follows the original downhill direction. Track metre 2801 maps to the beacon. The run below the lake uses 90% horizontal length and a compressed vertical drop to stay inside the globe patch. The landing area broadens the original lake. Custom distant terrain, the two towns, the ice pass and the lift silhouettes reinterpret the route at flight scale. This is a mining planet with Far Haul movement. Far Haul's 1,150 m walking radius still applies.

| Element | Size and placement |
| --- | --- |
| Globe | 120 km radius. A deterministic relief mesh around the flight globe opens over the stock terrain. The projector and mothership use the stock planet palette. Distant relief is visual. |
| Glasswater | Flat central 30 m and low drifts inside a 542 by 296 m shelf. Landing centres inside x ±248 m and z ±128 m. Reject occupied positions, ore beds and avalanche lanes. |
| Cryonex | Stock spire size and yield. Four discs at (12, −102), (−148, −52), (166, 38), (−213, 105). Radii 15, 18, 18, 21 m. Counts 6, 7, 7, 8. Eight extra metres kept clear around each field. Detailed models within 13 m, instanced further out. |
| Seracs and moraine | Eight fixed groups of up to 19 ice pinnacles in a spiral. Tallest designed height about 59 m. Scattered low boulders use noise patches and solid spacing. |
| Buildings | The lift lodge is centred at (−32, −125) with an open arch. Towns follow chainages 680–1150 and 7270–7740. Lodge scale 0.68 to 1.46. The lake cable crosses at z −146. |
| Pines | Jittered 14 m cells with noise gaps, 8 to 20 m tall. Distant silhouettes on both sides of Wind Shelf and Home Stretch. |
| Wildlife and weather | Seven ibex, ten circling choughs, 980 snow motes in a 43 m box. Local pebble and ice fragment cover radii 26 and 53 m. No extra point lights. |
| Avalanches | Alternating chutes at x ±83 m. A front starts every 23 s, each side every 46 s. The warning is local. Passing snow displaces the robot about 10.5 m/s downhill at full force. No inventory changes. The centre and mining sites are safe. |

To tune route shape change ridgeLine and veyraHeight together. Keep the pole positions, shader tracks and the slide function aligned when changing the avalanche lanes. Keep all world objects inside the returned group or extra list. Do not copy preview start buttons into the main game.
