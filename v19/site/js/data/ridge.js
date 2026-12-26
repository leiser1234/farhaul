// The ski course from Eric's Extreme Skiing (Falcon Ridge), line for line, and the bigger mountain around it.
// Everything in here is in course metres: x = 0 is the middle, z runs downhill from the start gate (0) to the finish (7760).
// Game position = course position - (0, 0, Z0) + (0, Y0, 0). See toCourse and toGame at the bottom.
import { clamp as cl, lerp, smooth as sm, ridge2, noise2 } from '../core/util.js';
const PI = Math.PI, tau = 2 * PI, { sin, cos, exp, hypot, atan, abs, min, max } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t)), bell = (v, w) => exp(-((v / w) ** 2));
// ---- copied from glacier.js ----
function falconRidge(){
 const length=7760,half=148,s=1;
 const jumps=[
  {name:'Bell Tower',kind:'Village',z:570,big:true,lip:.24,side:1},
  {name:'Snow Roll',kind:'Ice pass',z:1840,lip:.54},
  {name:'Glasswater',kind:'Lake',z:2650,lip:.16},
  {name:'Sawtooth',kind:'Range',z:3710,big:true,lip:.27},
  {name:'Wind Shelf',kind:'Table',z:5020,lip:.19},
  {name:'Overdrive',kind:'Chute',z:5950,big:true,lip:.34,side:-1},
  {name:'Home Stretch',kind:'Waves',z:7190,lip:.43}
 ].map((j,i)=>({...j,i,start:j.z-(j.kind==='Waves'?560:465)}));
 const [village,roll,lake,range,shelf,fast,home]=jumps;
 // The pass uses the same cross sections for the rock faces, camera,
 // side-slip limits and ice vault. Positive X is left from the summit.
 function pass(z){
  const u=z-roll.z;
  if(z<roll.start||u>498)return null;
  const approach=smooth((u+452)/191),open=smooth((u-443)/55);
  const grow=smooth((u-33)/232),pinch=smooth((u-284)/144);
  const x=-51*smooth((u+423)/151)+131*smooth((u+272)/329)-80*smooth((u-57)/323);
  const width=mix(13.6+11.8*grow,1.65,pinch)+145*(1-approach)+32*open;
  const roof=mix(11+18*grow,3.25,pinch);
  const inside=u>=-92&&u<=443;
  return {u,x,width,roof,inside,approach,open,grow,pinch,
   shade:smooth((u+98)/23)*(1-smooth((u-433)/19))};
 }
 // Do not spawn lake practice in the throat of the preceding cavern.
 lake.start=roll.z+508;
 const archZ=village.z+186;
 const valleyLifts=[{z:length-211,side:1,chair:false},{z:length-88,side:-1,chair:true}];
 // Parallel glades turn into village lanes. Hold them straight across the
 // launch and landing, then converge tangent to the finish straight.
 function homeLanes(z){
  const t=z-home.z;
  if(t< -514||z>length-25)return [];
  const lanes=[];
  for(const side of [-1,1]){
   const bend=(1-smooth((t+179)/115))*(3.4*sin(t*.023+side)+1.8*cos(t*.041));
   const path=side*(53+bend)*(1-smooth((z-length+315)/286));
   lanes.push([path,6.8]);
   // Four diagonal links per side, alternating exits and entries.
   for(const [start,out] of [[-514,true],[-382,false],[-258,true],[-133,false]]){
    const u=(t-start)/124;
    if(u>=0&&u<=1)lanes.push([path*(out?smooth(u):1-smooth(u)),7.6]);
   }
  }
  return lanes;
 }
 function gladeDensity(z){
  const t=z-home.z;
  return smooth((t+536)/404)*(1-smooth((t-2)/33));
 }
 const lift={z:village.z+196,height:46};
 // Distances relative to the Wind Shelf lip. River ice stays flush with
 // the original centre line so the flight and ski speed are unchanged.
 function river(z){
  const t=z-shelf.z;
  if(t<36||t>550)return null;
  const depth=smooth((t-36)/49)*(1-smooth((t-466)/84));
  return {x:4.6*sin(t*.029)+2*sin(t*.047),radius:17.5+2.5*cos(t*.063),depth};
 }
 function woodsDensity(z){
  const t=z-shelf.z;
  return smooth((t+530)/388)*(1-smooth((t-485)/88));
 }
 function rangeHeight(x,z){
  const u=z-range.z;
  if(u<46||u>491)return 0;
  const d=abs(x);
  // Preserve the opening saddle. The two lower ridges peel away
  // from the shortest landing lines, continuing on the flanks.
  const peak=(at,width,skew)=>max(0,1-abs(u-at-skew)/width)**1.39;
  const a=peak(119,60,8*sin(x*.078))*(120+min(d,180)*.24+20*sin(x*.106)+8*sin(x*.32));
  const b=peak(223,90,17*sin(x*.056))*(57+min(d,155)*.36+10*sin(x*.156));
  const c=peak(357,102,28*cos(x*.048))*(47+min(d,157)*.23+15*sin(x*.094));
  const gap=1-smooth((x+120)/23)*(1-smooth((x+92)/42));
  const channel=smooth((d-16)/53);
  return max(0,a,b*mix(1,channel,smooth((u-229)/67)),c*channel)*gap*
    (1-smooth((d-173)/103))*smooth((u-46)/20)*(1-smooth((u-452)/39));
 }
 const base=z=>.626+.105*cos(z*.011)+.063*sin(z*.017);
 const ys=[0],ds=[0],xs=[0];
 const center=z=>sample(xs,z),piste=z=>pass(z)?.x??center(z)*.42,along=z=>sample(ds,z);
 function sample(a,z){
  const t=clamp(z,0,length-1e-6),i=Math.floor(t);
  return mix(a[i],a[i+1],t-i);
 }
 for(let i=1;i<=length;i++){
  const z=i-.5;
  let grade=mix(1.86,base(z),smooth((z-216)/140));
  for(const j of jumps){
   const u=z-j.z;
   if(u< -165||u>885)continue;
   if(!j.big&&u>421)continue;
   grade=mix(grade,j.lip,smooth((u+165)/135));
   if(u<0)continue;
   const blend=(g,at,w)=>{grade=mix(grade,g,smooth((u-at)/w))};
   if(j.big){
    if(j===village){
     blend(2.17,0,16);blend(.23,82,22);
     blend(1.06,195,85);
    }else{
     blend(j===range?2.06:1.88,0,14);
     blend(j===range?.78:.94,85,64);
    }
    blend(j===fast?1.45:1.39,238,305);
    blend(base(z),730,155);
   }else if(j===lake){
    blend(.89,0,17);blend(0,64,26);blend(base(z),212,185);
   }else if(j===roll){
    blend(.88,0,54);blend(.54,146,80);blend(.73,242,68);blend(base(z),351,70);
   }else if(j.kind==='Table'){
    blend(.48,0,9);blend(.32,40,23);blend(.51,64,56);blend(base(z),172,185);
   }else{
    blend(.70,0,11);blend(.49,34,24);blend(.72,145,24);blend(.435,193,34);
    blend(base(z),254,140);
   }
  }
  grade*=1-smooth((z-length+198)/142);
  const x=46*bell(z-1430,156)-54*bell(z-2220,140)+40*bell(z-3220,125)-42*bell(z-4630,140)+43*bell(z-5400,108);
  ys.push(ys[i-1]-grade);xs.push(x);
  const px=pass(i)?.x??x*.42,prevX=pass(i-1)?.x??xs[i-1]*.42;
  ds.push(ds[i-1]+hypot(1,grade,px-prevX));
 }
 function bypass(z){
  const u=z-village.z,v=z-fast.z;
  if(u<520)return 85*smooth((u+360)/207)-165*smooth((u-60)/163)+80*smooth((u-223)/210);
  return -88*smooth((v+398)/225)*(1-smooth((v-550)/235));
 }
 // Use separate elevations for the diagonal approach road and speed chute.
 // Cubic joins keep both ends tangent to the surrounding snow.
 function bridge(z,left,right,a,b){
  const t=clamp((z-left)/(right-left));
  return mix(ys[left],ys[right],smooth(t))-(right-left)*t*(1-t)*(a*(1-t)-b*t);
 }
 function height(x,z){
  let h=sample(ys,z)-min(z,0)*1.86;
  const u=z-village.z,v=z-fast.z;
  if(u> -158&&u<115&&x>35){
   const alt=bridge(z,village.z-158,village.z+115,base(village.z-158),.23);
   h=mix(h,alt,smooth((x-35)/36));
  }
  if(v> -321&&v<612&&x< -36){
   const alt=bridge(z,fast.z-321,fast.z+612,base(fast.z-321),1.45);
   h=mix(h,alt,smooth((-x-36)/38));
  }
  const p=pass(z);
  if(p){
   const wall=abs(x-p.x)-p.width;
   const ridge=92+34*cos(z*.037+x*.016)+24*sin(x*.071-z*.021)+9*cos(x*.19+z*.14);
   h+=p.approach*(1-p.open)*smooth(wall/48)*(1-smooth((wall-68)/130))*ridge;
  }
  h+=rangeHeight(x,z);
  const bed=river(z);
  if(bed)h+=bed.depth*4.15*smooth((abs(x-bed.x)-bed.radius)/5.3);
  const d=abs(x-center(z))*(p?1-p.approach*(1-p.open):1);
  return h+smooth((d-107)/42)*(11+sin(x*.11-z*.053)*3)+smooth((d-150)/69)*(54+13*cos(z*.048));
 }
 function limit(x,z,qualified=false){
  const u=z-fast.z;
  // Once the skier has ridden the orange chute, keep the allowance
  // through the merge. The last orange dashes are at about +755 m.
  const lane=qualified?1:smooth((-x-47)/29);
  return 200+60*lane*smooth((u+188)/90)*(1-smooth((u-814)/164));
 }
 return {falcon:true,s,length,half,distance:ds[length],drop:-ys[length],center,piste,along,height,
  forest:()=>false,bypass,jumps,woods:[],lake,range,village,fast,limit,river,lift,woodsDensity,shelf,rangeHeight,roll,pass,home,homeLanes,gladeDensity,archZ,valleyLifts};
}

export const hill = falconRidge();
function lakeAt(c,x,z){
 const v=(z-c.lake.z)/c.s;
 if(v<90||v>210)return 0;
 const d=hypot((x+10*sin(z*.052))/75,(v-151)/56)+.067*sin(x*.12+z*.08)+.035*sin(x*.24-z*.14);
 return 1-smooth((d-.93)/.067);
}

export const onLake = (x, z) => lakeAt(hill, x, z);
export { smooth as s01, bell };
export const inTown = z => z > hill.village.z + 8 && z < hill.village.z + 455;
export const townLanes = z => { const u = z - hill.village.z; return [[0, 10], [hill.bypass(z), 10], [-56 + 17 * sin(.017 * u), 4], [60 + 17 * cos(.018 * u), 4]]; };
export const inGlade = (x, z, pad = 0) => hill.homeLanes(z).some(([cx, w]) => abs(x - cx) < w + pad);

// ---- where every house stands: the same random numbers as the original, so the same houses in the same places ----
export const pm = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
export const SEED = { village: 600207064, finish: 1749922732, approach: 1934793759 };
export function villageLots(finish, random) {
  const z0 = finish ? hill.length : hill.village.z, lots = [];
  const clear = (x, z, rx, rz) => {
    if (finish) return z - z0 - rz > 120 || abs(x) > rx + 24;
    if (abs(z - hill.archZ) < rz + 10 && abs(x) < rx + 21) return false;
    for (let dz = -rz; dz <= rz + 1; dz += 1) for (const [cx, width] of townLanes(z + dz)) if (abs(x - cx) < width + rx + 1.3) return false;
    return true;
  };
  const place = (x, u, w, d, angle, floors, tower = false) => {
    const z = z0 + u, rx = abs(cos(angle)) * (w / 2 + 1.46) + abs(sin(angle)) * (d / 2 + 1.9), rz = abs(sin(angle)) * (w / 2 + 1.46) + abs(cos(angle)) * (d / 2 + 1.9);
    if (!clear(x, z, rx, rz) || lots.some(o => abs(o.x - x) < rx + o.rx + 2.6 && abs(o.z - z) < rz + o.rz + 3)) return;
    lots.push({ x, z, w, d, angle, floors, tower, rx, rz });
  };
  if (finish) { place(5, 147, 28, 15, .12, 5, true); place(41, 113, 23, 14, -.39, 4); place(-50, 94, 27, 16, .29, 4); }
  else { place(-25, 124, 13, 10, -.06, 4, true); place(89, 195, 29, 14, .27, 4); place(-28, 415, 18, 10, .1, 3); }
  for (let i = 0; i < (finish ? 550 : 1350); i++) {
    const u = finish ? 12 + random() * 174 : 99 + random() * 342, x = (random() - .5) * (finish ? 216 : 257), large = i < (finish ? 65 : 170), w = large ? 18 + random() * 11 : 10 + random() * 10, d = (large ? 12 : 8) + random() * 5, a = (random() - .5) * (.42 + abs(x) * .006);
    place(x, u, w, d, a, (large ? 3 : 2) + Math.floor(random() * 3));
  }
  return { lots, clear: (x, z, rx, rz) => clear(x, z, rx, rz) && !lots.some(o => abs(o.x - x) < o.rx + 1 && abs(o.z - z) < o.rz + 1) };
}
export function approachLots(random) {
  const start = hill.home.z + 31, end = hill.length - 2, lots = [], route = Array.from({ length: Math.ceil(end - start) + 1 }, (_, i) => hill.homeLanes(start + i));
  function clear(x, z, rx, rz) {
    if (abs(x) < rx + 21 || z - rz < start || z + rz > end) return false;
    for (const lift of hill.valleyLifts) if (abs(z - lift.z) < rz + 8 && x * lift.side < rx - 48) return false;
    for (let i = Math.floor(z - rz - start); i <= Math.ceil(z + rz - start); i++) if (route[i].some(([cx, w]) => abs(cx - x) < rx + w + 1.2)) return false;
    return !lots.some(o => abs(o.x - x) < o.rx + rx + 1.3 && abs(o.z - z) < o.rz + rz + 1.7);
  }
  for (let i = 0; i < 3100; i++) {
    const side = random() < .5 ? -1 : 1, z = mix(start, end, random()), x = side * (24 + random() * 101), w = i < 360 ? 16 + random() * 10 : 9 + random() * 8, d = 7 + random() * 6, angle = (random() - .5) * .64;
    const rx = (w / 2 + 1.6) * cos(angle) + (d / 2 + 2.3) * abs(sin(angle)), rz = (d / 2 + 2.3) * cos(angle) + (w / 2 + 1.6) * abs(sin(angle));
    if (!clear(x, z, rx, rz)) continue; lots.push({ x, z, w, d, angle, rx, rz, floors: 2 + Math.floor(random() * (abs(x) < 51 ? 2 : 4)) });
  }
  return { lots, clear, start, end };
}

// ---- game frame, landing pads and the mountains around the course ----
// The finish lies in a deep valley 2.4 km below the planet's average ground and the summit about 4 km above it, so the course is one slope in a
// mountain range instead of a tower standing on a smooth ball. RIM is where the square grid of the course ends and the round grid of the range begins.
export const Z0 = 3880, Y0 = -hill.height(0, hill.length) - 2400, RIM = 4900, RANGE = 112000, STRIP = { x: 200, z0: -144, z1: 8064, tile: 144 };
export const toGame = (x, z) => [x, z - Z0], toCourse = (x, z) => [x, z + Z0];
// Levelled spots for the ship: beside the arch, above the river, just past the finish, and on the shore of the lake.
export const PADS = [{ x: 0, z: 702 }, { x: hill.piste(4998), z: 4998 }, { x: 0, z: 7772 }, { x: 92, z: 2801 }].map(p => ({ ...p, y: hill.height(p.x, p.z) }));
const L = hill.length, R0 = 120000;
export const sphere = r2 => -(R0 - Math.sqrt(max(0, R0 * R0 - r2)));      // the smooth planet, seen from the landing region
// Height of the range above the smooth planet. x and z are measured along the ground from the middle of the course. Peaks of every size, tallest near the course.
export function range(x, z) {
  const r = hypot(x, z), a = exp(-((r / 42000) ** 2)), far = 1 - sm(74000, RANGE - 6000, r); if (far <= 0) return 40;
  const wx = x + 1500 * noise2(x / 9000, z / 9000), wz = z + 1500 * noise2(x / 9000 + 31, z / 9000), region = .42 + .58 * sm(-.35, .4, noise2(x / 15000 + 4, z / 15000 + 9)), b = ridge2(wx / 6800 + 2, wz / 6800, 5), m = r < 60000 ? ridge2(wx / 2300, wz / 2300 + 6, 3) : .5, big = b * b;
  // the valley the river runs out through, opening towards the ship's way in
  const swell = 1900 * exp(-((x / 6500) ** 2) - ((z + 8200) / 5600) ** 2); // high ground behind the summit, so it does not end in a cliff
  const vz = sm(1500, 6000, z) * (1 - sm(17000, 30000, z)), vw = 1500 + max(0, z) * .16, val = vz * exp(-(((x + 700 * sin(z / 5200)) / vw) ** 2));
  return 60 + far * mix(swell + (420 + 900 * a) + (900 + 3000 * a) * region * big * 1.25 + (160 + 520 * a) * m * m, -900 + 1100 * sm(5000, 26000, z), val * .94);
}
// Height above the game's zero, course coordinates in.
export function field(x, z) {
  const zc = clamp(z, 0, L), dx = abs(x - hill.center(zc)), near = 1 - sm(176, 262, dx), inside = near * (z < 0 ? 1 - sm(110, 230, -z) : 1 - sm(520, 1100, z - L)); let h = 0;
  if (inside > 0) { h = hill.height(x, min(z, L)) + Y0; for (const p of PADS) { const d = hypot(x - p.x, z - p.z); if (d < 26) h = mix(p.y + Y0, h, sm(10, 26, d)); } if (inside >= 1) return h; }
  const dz = z < 0 ? -z : z > L ? z - L : 0, gz = z - Z0, f = clamp(sm(900, 5600, dx) + sm(170, 4200, z < 0 ? dz : 0) + sm(900, 5200, z > L ? dz : 0)), out = sphere(x * x + gz * gz) + range(x, gz); if (f >= 1) return out;
  const rn = ridge2(x / 1500 + 3, z / 1500, 4), rs = ridge2(x / 430, z / 430 + 7, 4), top = hill.height(0, zc) + Y0 + (z < 0 ? 1.86 * min(dz, 170) : 0);
  const up = sm(150, 1050, dx) * (150 + 640 * rn * rn + 260 * rs * rs) + sm(700, 2600, z > L ? dz : 0) * (260 + 1100 * rn * rn + 340 * rs * rs), e = mix(top + 50 * sm(140, 220, dx) + up + (z < -170 ? sm(170, 900, dz) * (rs - .5) * 520 : 0), out, f);
  return mix(e, h, inside);
}
