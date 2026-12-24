// Veyra | Glasswater, Falcon Ridge. Everything belongs to the current visit.
import * as THREE from 'three';
import { V, rng, smooth, noise2, ridge2, puffTex } from '../core/util.js';
import { ui } from '../core/ui.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { ridgeLine } from '../data/planets.js';
import { Motes, Cover, Solids } from './common.js';

export const paint = {
  color: `
    // Wind crust, slate under very steep faces and horizontal layers of old snow.
    float band = sin(vG.y*.082 + n1*13. + n3*3.) * (1.-smoothstep(500.,1350.,dist));
    float frost = smoothstep(.22,.52, vNy + .24*(n1-.5) + .14*(n3-.5) + .065*band);
    vec3 slate = mix(vec3(.137,.186,.25),vec3(.46,.545,.67),.7*n2+.2*n1+.1*band);
    vec3 powder = mix(vec3(.61,.75,.91),vec3(.99,1.,1.),n2*.53+n1*.36+n3*.19);
    col = mix(slate,powder,frost);
    vec2 lakeUV = vG.xz / vec2(266.,142.);
    float lakeIce = (1.-smoothstep(.77,1.11,length(lakeUV)+.27*(n1-.5))) *
                    (1.-smoothstep(.35,.62,n2*.4+n1*.42+n3*.18));
    float seam = abs(texture2D(uNz,vG.xz*.018+vec2(.31,n1*.04)).r-.5);
    vec3 iceBlue = mix(vec3(.21,.52,.67),vec3(.54,.79,.88),n1);
    iceBlue += .19*(1.-smoothstep(.001,.011,seam))*(1.-smoothstep(32.,180.,dist));
    col = mix(col,iceBlue,lakeIce);
    // The two smooth scoured avalanche paths remain legible through the powder.
    float lane = abs(abs(vG.x)-83.)+n3*2.+n1*4.;
    float scour = (1.-smoothstep(16.,23.,lane))*(1.-smoothstep(148.,218.,abs(vG.z)));
    col = mix(col,vec3(.59,.745,.87),scour*.55);
    gRough = .93 - .61*lakeIce;
    gEm += smoothstep(5200.,24000.,dist)*vec3(.24,.31,.39);
  `
};

// Continuous relief for the flight scene, right around the globe. The polar opening
// hands off to the engine's collision terrain at 6 km. No shared shader changes.
function ranges(radius) {
  const start = Math.asin(5990/radius);
  const geo = new THREE.SphereGeometry(1, 288, 164, 0, Math.PI*2, start, Math.PI-start);
  const rand=rng(535);
  const a = geo.attributes.position, tint = new Float32Array(a.count*3);
  for (let i=0; i<a.count; i++) {
    const row=Math.floor(i/289), column=i%289;
    const jitter=column===0||column===288||row===0||row===164 ? 0 : .72;
    const u=(row+jitter*(rand()-.5))/164;
    const theta=start+(Math.PI-start)*(.094*u+.906*u*u);
    const az=(column+jitter*(rand()-.5))*(Math.PI*2/288)+.002*row;
    const x=-cos(az)*sin(theta), z=sin(az)*sin(theta), y=cos(theta);
    const f=1-Math.abs(noise2(23*x+8*y, 27*z-13*y));
    const k=1-Math.abs(noise2(51*z+22*x, 53*y-29*x));
    const peak = f*f*(.28+.72*k*k);
    const local=ridge2(x*110+11,z*120,3);
    const h = -27 + smooth(0,9,row)*(150+1450*peak+510*local);
    a.setXYZ(i,x*(radius+h),y*(radius+h),z*(radius+h));
    tint[3*i]=.55+peak*.44; tint[3*i+1]=.7+peak*.3; tint[3*i+2]=.85+peak*.15;
  }
  geo.computeVertexNormals();
  geo.setAttribute('color',new THREE.BufferAttribute(tint,3));
  const shell = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:false,roughness:1}));
  shell.position.y=-radius;
  shell.name='Veyra • orbital ranges';
  return shell;
}

const snow=0xe9f4ff, basalt=0x394857, timber=0x633e30, oxide=0xd24c1b;
const sin=Math.sin, cos=Math.cos, abs=Math.abs;
const laneDistance = x => abs(abs(x)-83);
const trackZ = d => (d-2801)*(d>2801?.9:1);

export function build(world,T,P) {
  const g=new THREE.Group(), R=rng(73162), H=(x,z)=>T.height(x,z), solid=new Solids(30);
  const globe=ranges(P.radius);
  g.add(globe);
  const detail=new THREE.Group();
  g.add(detail);
  const clearOre=(x,z,r)=>P.sites.every(s=>Math.hypot(x-s.x,z-s.z)>s.spread+8+r);
  const reserve=(x,z,r,h)=>{
    if(Math.hypot(x,z)<45+r || !clearOre(x,z,r) || !solid.free(x,z,r+2.1)) return false;
    solid.add(x,z,r,h);
    return true;
  };

  // All static parts use a handful of draw calls, including the distant towns.
  const shapes={
    box:new THREE.BoxGeometry(), shard:new THREE.IcosahedronGeometry(1,0),
    rock:new THREE.DodecahedronGeometry(1,0), fir:new THREE.ConeGeometry(1,1,7),
    post:new THREE.CylinderGeometry(1,1,1,7),
  };
  const bins=new Map(), tmp=new THREE.Object3D(), color=new THREE.Color();
  function part(kind,c,x,y,z,sx,sy,sz,yaw=0,roll=0,pitch=0) {
    const key=kind+(Math.hypot(x,z)<125?'Near':'Far');
    if(!bins.has(key)) bins.set(key,{geo:shapes[kind],rows:[]});
    tmp.position.set(x,y,z); tmp.scale.set(sx,sy,sz); tmp.rotation.set(pitch,yaw,roll,'YXZ'); tmp.updateMatrix();
    bins.get(key).rows.push([tmp.matrix.clone(),c]);
  }
  function beam(c,a,b,r) {
    const mid=a.clone().lerp(b,.5), diff=b.clone().sub(a);
    tmp.position.copy(mid); tmp.scale.set(r,diff.length(),r);
    tmp.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize()); tmp.updateMatrix();
    if(!bins.has('postFar')) bins.set('postFar',{geo:shapes.post,rows:[]});
    bins.get('postFar').rows.push([tmp.matrix.clone(),c]);
  }
  // The hazard poles leave generous gaps across both routes.
  for(const side of [-1,1]) for(const offset of [-20,20]) for(let j=-3;j<=3;j++) {
    const x=83*side+offset, z=j*47+7, y=H(x,z);
    if(!reserve(x,z,.12,2.5)) continue;
    part('post',basalt,x,y+1.18,z,.072,2.46,.072);
    part('post',oxide,x,y+1.94,z,.093,1,.093);
    part('post',snow,x,y+1.89,z,.097,.19,.097);
  }

  lodge(-32,-125,1,true);
  // The blue teeth. Broken, tilted seracs above the moraine and one towering spire.
  for(const [cx,cz,s] of [[-182,-182,1.35],[211,-138,1.1],[-254,28,.78],[200,155,.8],[-136,161,.72],[278,71,1.22],[-327,-96,1.5],[346,-167,1.45]]) {
    for(let j=0;j<19;j++){
      const d=10.7*Math.sqrt(j), a=j*2.4, x=cx+cos(a)*d, z=cz+sin(a)*d;
      const k=s*(1-d/61)*(.74+R()*.65), h=j===0 ? 39*s : 17*k, r=2.7+2.25*k;
      if(abs(H(x+r,z)-H(x-r,z))>1.35*r || abs(H(x,z+r)-H(x,z-r))>1.35*r || !reserve(x,z,r,h)) continue;
      const y=H(x,z), lean=(R()-.5)*.18, yaw=R()*6.28;
      part('shard',j%2?0x77b3d0:0x95c9df,x,y+h*.26,z,r,h*.81,r*.77,yaw,lean);
      part('shard',snow,x,y+h*.58,z,r*.86,h*.49,r*.68,yaw,lean);
    }
  }
  for(let i=0;i<245;i++){
    const a=R()*6.283, d=48+R()**.7*275, x=cos(a)*d, z=sin(a)*d;
    const r=.54+R()**2*2.55;
    if(d>230 || laneDistance(x)<24 || noise2(x/29+30,z/33)<.08 || !reserve(x,z,r,1.4*r)) continue;
    const y=H(x,z), yaw=R()*6;
    part('rock',0x516173,x,y+.13*r,z,r,r*.78,r*.92,yaw);
    part('rock',snow,x,y+.42*r,z,r*.96,r*.63,r*.85,yaw);
  }

  function pine(x,z,h) {
    if(Math.abs(H(x+2,z)-H(x-2,z))>2.2 || Math.abs(H(x,z+2)-H(x,z-2))>2.2)return;
    if(!reserve(x,z,Math.max(.38,h*.068),h))return;
    const y=H(x,z);
    part('post',0x453733,x,y+h*.28,z,h*.032,h*.8,h*.032);
    for(let j=0;j<3;j++){
      const w=h*(.202-.043*j), cy=y+h*(.37+.195*j);
      part('fir',0x294954,x,cy,z,w,.46*h,w);
      part('fir',snow,x,cy+h*.054,z,w*.93,h*.41,w*.93);
    }
  }
  for(let i=-31;i<=31;i++)for(let j=-26;j<=24;j++){
    const x=(i+R()*.8-.4)*14,z=(j+R()*.8-.4)*14;
    const d=Math.hypot(x,z);
    if(d>450 || d<128 || abs(x)<128 || (abs(x)<246 && abs(z)<139) ||
       noise2(x/63,z/48+9)<-.33 || (d>314 && R()<.65)) continue;
    pine(x,z,8+R()**2*12);
  }
  // Fir stands on the lateral moraines frame the open ice.
  for(const side of [-1,1])for(let j=0;j<46;j++){
    const x=side*(144+R()*110), z=-(147+R()*44);
    pine(x,z,10+R()*9);
  }
  // Small unmanned lift at Glasswater, facing the peaks. Two thick stone
  // piers frame an open passage, wide enough to walk the robot through it.
  function lodge(x,z,s,gate=false) {
    const y=H(x,z), w=6*s;
    if(gate){
      for(const side of [-1,1]) {
        const xx=x+side*5.3*s;
        if(!reserve(xx,z,4.05*s,11*s)) throw new Error('Glasswater lodge site obstructed');
        part('box',0x6e737b,xx,y+1.8*s,z,4.5*s,7*s,6.6*s);
        for(let f=-1;f<=1;f+=2) for(let i=0;i<6;i++){
          const a=(i+.5)*Math.PI/12;
          part('box',0x959ca3,x+side*3.46*s*cos(a),y+s*(2+3.46*sin(a)),z+f*3.12*s,.94*s,1*s,.62*s,0,side*a);
        }
      }
    }
    const base=gate?5*s:0;
    part('box',timber,x,y+base+1.8*s,z,w*2.52,(gate?3.6:11)*s,7*s);
    const top=y+base+(gate?3.6:7.3)*s;
    for(const side of [-1,1]){
      part('box',basalt,x,top+1.03*s,z+side*2.15*s,16.6*s,.48*s,5.24*s,0,0,side*.5);
      part('box',snow,x,top+1.43*s,z+side*2.15*s,16.75*s,.65*s,5.26*s,0,0,side*.5);
      for(let i=-2;i<3;i++) part('box',0x263746,x+i*2.74*s,top-1.7*s,z+side*3.54*s,1.45*s,1.63*s,.18*s);
    }
    part('box',timber,x,top+.29*s,z,14*s,2.45*s,5*s);
    part('box',basalt,x+4.75*s,top+2*s,z-.8*s,1.33*s,4*s,1.55*s);
  }

  // Zermatt and the finish village. Follow the two snowy routes through town.
  for(const origin of [680,7270]) {
    const used=[];
    for(let i=0;i<160;i++){
      const z=trackZ(origin+470*R()), x=(R()-.5)*265, k=.68+R()*.78;
      if(abs(x-ridgeLine(z))<24 || abs(x-ridgeLine(z,2))<18 ||
         used.some(q=>Math.hypot(q.x-x,q.z-z)<11*(k+q.k))) continue;
      used.push({x,z,k});
      lodge(x,z,k);
    }
  }
  // Sparse silhouette bands along Wind Shelf and Home Stretch.
  for(const origin of [4460,6620])for(let j=0;j<280;j++){
    const z=trackZ(origin+R()*730), x=ridgeLine(z)+(j%2?1:-1)*(39+R()*109);
    if(abs(x-ridgeLine(z,2))<16) continue;
    const h=8+R()*14;
    part('fir',j%3?0x60818a:0x95acb9,x,H(x,z)+h*.29,z,h*.24,h*1.38,h*.24);
  }
  function gondola(z,span,near) {
    const towers=[];
    let base=-Infinity;
    for(let i=0;i<5;i++){
      const x=span*(i-2)/2;
      base=Math.max(base,H(x,z)+15-i*3);
    }
    for(let i=0;i<5;i++){
      const x=span*(i-2)/2, y=H(x,z), top=base+i*3;
      if(near && !reserve(x,z,.75,top-y+2)) continue;
      part('post',basalt,x,(top+y)/2,z,.46,top-y+1,.46);
      part('box',basalt,x,top,z,.95,1,6.5);
      towers.push(V(x,top,z));
    }
    for(let i=1;i<towers.length;i++)for(const d of [-1,1]){
      const a=towers[i-1].clone(), b=towers[i].clone(); a.z+=d*2.55;b.z+=d*2.55;
      const m=a.clone().lerp(b,.5);m.y-=1.15;
      beam(basalt,a,m,.066); beam(basalt,m,b,.066);
      const q=m.clone().lerp(d>0?a:b,.36);
      part('post',basalt,q.x,q.y-1.4,q.z,.092,3,.092);
      part('box',0x973328,q.x,q.y-3.2,q.z,3.1,2.6,2.3);
      part('box',0x23374e,q.x,q.y-3,q.z,3.18,1.19,2.38);
      part('box',snow,q.x,q.y-1.78,q.z,3.33,.34,2.59);
    }
  }
  gondola(-146,124,true);
  for(const d of [766,7500,7680]) gondola(trackZ(d),175,false);
  // The mouth of the Snow Roll pass. Ribbed blue ice over the winding piste.
  for(let d=1710;d<=2170;d+=16) {
    const z=trackZ(d),x=ridgeLine(z), y=H(x,z), span=26+12*sin((d-1710)/145);
    for(const side of [-1,1]){
      part('shard',0x8fc6da,x+side*span,y+9,z,12,36,16,0,side*.16);
      part('shard',0xc1e4f4,x+side*span*.62,y+32,z,span*.91,12,20,0,-side*.14);
      part('fir',0xbeedff,x+side*R()*span*.6,y+20,z,2,6+10*R(),2,0,Math.PI);
    }
  }
  const staticMat=new THREE.MeshStandardMaterial({flatShading:true,roughness:.85});
  for(const [name,{geo,rows}] of bins){
    const mesh=new THREE.InstancedMesh(geo,staticMat,rows.length);
    rows.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c));});
    mesh.castShadow=name.endsWith('Near'); mesh.receiveShadow=true; mesh.name=name;
    detail.add(mesh);
  }
  bins.clear();

  const flakes=new Motes(world.scene,{n:980,box:43,size:.032,color:0xffffff,vel:[.53,-1.23,.15],wob:.51,alpha:.68});
  const away=(x,z)=>Math.hypot(x-world.body.pos.x,z-world.body.pos.z)>9;
  const gravel=new Cover(detail,{cell:1.32,radius:26,max:1200,seed:100,
    parts:[{geo:new THREE.DodecahedronGeometry(.14),mat:new THREE.MeshStandardMaterial({color:0x65798b})}],
    place:(x,z,r)=>away(x,z)&&noise2(x/13,z/11)>.08?{y:H(x,z),s:.44+r*1.3,h:.52}:null});
  const splinters=new Cover(detail,{cell:3.2,radius:53,max:670,seed:241,
    parts:[{geo:new THREE.OctahedronGeometry(.23),mat:new THREE.MeshStandardMaterial({color:0xa3d5e8,roughness:.27})}],
    place:(x,z,r)=>away(x,z)&&noise2(x/21+41,z/19)>.13?{y:H(x,z),s:.61+r*.83,h:1.45,tx:r*.64}:null});

  // Alpine ibex on two rocky shelves and white choughs circling above the lake.
  // One shared transform buffer, including horns, legs and moving wing tips.
  const fauna=new THREE.InstancedMesh(shapes.shard,staticMat,180);
  fauna.frustumCulled=false;
  fauna.name='Glasswater wildlife';
  detail.add(fauna);
  const herd=Array.from({length:7},(_,i)=>({x:(i<4?-1:1)*(132+R()*54),z:i<4?92+i*7:-92+i*7,k:.79+R()*.52,phase:R()*6.28}));
  const flock=Array.from({length:10},()=>({phase:R()*6.28,rad:51+110*R(),alt:22+R()*41,k:.7+R()*.69}));
  const parent=new THREE.Object3D();
  let count=0;
  function limb(c,x,y,z,a,b,d,angle=0,pitch=0){
    tmp.position.set(x,y,z);tmp.rotation.set(pitch,0,angle);tmp.scale.set(a,b,d);
    tmp.updateMatrix();tmp.matrix.premultiply(parent.matrix);
    fauna.setMatrixAt(count,tmp.matrix);
    if(!fauna.instanceColor || !fauna.userData.painted) fauna.setColorAt(count,color.setHex(c));
    count++;
  }
  function wildlife(t){
    count=0;
    for(const h of herd){
      const u=t*.142+h.phase, x=h.x+4.8*cos(u), z=h.z+4.8*sin(u);
      parent.position.set(x,H(x,z),z);parent.rotation.y=-u;parent.scale.setScalar(h.k);parent.updateMatrix();
      limb(0x96826c,0,.76,0,.39,.44,.76);
      limb(0xcbbfab,0,1,.48,.28,.45,.31,0,.36);
      limb(0x544633,0,1.31,.75,.26,.23,.34);
      for(const s of [-1,1]){
        limb(0x443728,s*.15,1.58,.53,.07,.44,.085,-s*.31,-.75);
        for(const d of [-1,1])limb(basalt,s*.19,.38,d*.39,.083,.48,.1,0,s*d*.33*sin(t*3.7+h.phase));
      }
    }
    for(const bird of flock){
      const a=t*8/bird.rad+bird.phase;
      parent.position.set(bird.rad*cos(a),bird.alt+4*sin(a*3),bird.rad*sin(a));
      parent.rotation.y=-a;parent.scale.setScalar(bird.k);parent.updateMatrix();
      limb(basalt,0,0,0,.16,.17,.61);
      for(const s of [-1,1]){
        const beat=.2+.42*sin(t*5+bird.phase)*smooth(-.1,.6,sin(t*.7+bird.phase));
        limb(snow,.57*s,.53*beat,0,.8,.09,.33,beat*s);
        limb(basalt,1.24*s,beat-.04,-.11,.51,.062,.24,s*(beat-.32));
      }
    }
    fauna.userData.painted=true;fauna.count=count;fauna.instanceMatrix.needsUpdate=true;
  }

  // One moving front drives both the effect and the shove. It starts high above
  // Glasswater, picks up speed, then fans out and loses momentum on the flats.
  const chunks = new THREE.InstancedMesh(shapes.shard,new THREE.MeshStandardMaterial({color:0xe4f1ff,flatShading:true}),104);
  chunks.frustumCulled=false;
  detail.add(chunks);
  const mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:puffTex(),transparent:true,depthWrite:false,opacity:.51,color:0xf0f8ff
  }),144);
  mist.frustumCulled=false;
  detail.add(mist);
  const specks=Array.from({length:mist.count},()=>({u:R(),offset:R()*2-1,k:.58+.76*R(),phase:R()*6.28}));
  let elapsed=0, warned=-1, flowX=0, flowZ=0, active=false, push=0;
  function slide(dt,w) {
    elapsed+=dt;
    const cycle=Math.floor(elapsed/23), age=elapsed%23, side=cycle%2?-1:1;
    const z=age<10 ? -545+20*age+2.05*age*age : -140+61*(age-10)-2.75*(age-10)**2;
    const x=side*83;
    const on=w.mode==='foot', p=on?w.walker.pos:w.camera.position;
    if(on && warned!==cycle && age>=6 && age<14 && abs(p.x-x)<59 && p.z>z-16 && p.z<162){
      warned=cycle;
      ui.toast('Avalanche! Move outside the orange poles.',3);
    }
    active=age<18 && z<174;
    flowX=x;flowZ=z;
    push=active ? dt*10.5*(1-smooth(116,174,z)) : 0;
    chunks.visible=mist.visible=active;
    if(!active || !detail.visible) return;
    const fade=smooth(0,1.4,age)*(1-smooth(145,183,z)), size=fade*(1-.48*smooth(-95,156,z));
    const span=11+6*smooth(-310,-20,z);
    for(let i=0;i<specks.length;i++){
      const b=specks[i], q=b.u, px=x+span*b.offset*(1-.28*q);
      const pz=z-q*73-abs(b.offset)*5, y=H(px,pz), twist=b.phase+age*3;
      const k=size*b.k;
      if(i<chunks.count){
        tmp.position.set(px,y+k*(.76+sin(twist)*.48),pz);
        tmp.scale.set(k*3.92,k*(2.4+q*3),k*5.1);
        tmp.rotation.set(twist,b.phase,.22);tmp.updateMatrix();chunks.setMatrixAt(i,tmp.matrix);
      }
      const puff=k*(15+q*28+2*sin(twist));
      tmp.position.set(px+2*sin(twist),y+k*(3+q*9+1.4*cos(twist)),pz);
      tmp.quaternion.copy(w.camera.quaternion);tmp.rotateZ(b.phase+age*.29);
      tmp.scale.set(puff,puff,1);tmp.updateMatrix();mist.setMatrixAt(i,tmp.matrix);
    }
    chunks.instanceMatrix.needsUpdate=mist.instanceMatrix.needsUpdate=true;
  }

  // The stock spire is built from many meshes. Draw distant nodes as one
  // instanced field. Keep the real Surface nodes for mining, scan and depletion.
  const oreMat = new THREE.MeshStandardMaterial({color:0x19dae0,emissive:0x0cdde5,roughness:.27});
  const distantOre = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),oreMat,
    3*P.sites.reduce((sum,s)=>sum+s.n,0));
  distantOre.frustumCulled=false;
  detail.add(distantOre);
  function oreView(w,c,t){
    let i=0;
    for(const n of w.surface.nodes){
      if(n.left<=0){n.g.visible=false;continue;}
      const d=c.distanceTo(n.g.position);
      n.g.visible=d<13;
      if(n.g.visible || d>680)continue;
      const k=n.g.scale.x;
      for(let j=-1;j<=1;j++){
        const a=j*.23, h=j===0?.77:.48;
        tmp.position.set(n.x+a*k,n.g.position.y+h*k*.73,n.z+a*k*.5);
        tmp.rotation.set(j*.21,n.g.rotation.y,-j*.36);
        tmp.scale.set(.235*k,h*k,.23*k);tmp.updateMatrix();
        distantOre.setMatrixAt(i++,tmp.matrix);
      }
    }
    oreMat.emissiveIntensity=1.24+.39*sin(t*2.6);
    distantOre.count=i; distantOre.instanceMatrix.needsUpdate=true;
  }
  return {
    group:g,extra:[flakes.p],drain:1,floor:H,
    // Quiet wind, and a low roar that swells as the avalanche comes near.
    air(w){
      const on=w.mode==='foot', p=w.walker.pos;
      const d=on && active ? Math.hypot(p.x-flowX, p.z<flowZ ? Math.max(0,flowZ-73-p.z) : p.z-flowZ) : 1e9;
      const near=1-smooth(25,300,d);
      audio.level('wind',on ? .05+.24*near*near : 0,440-290*near);
      if(near>.55) input.hum((near-.55)*.9);
    },
    canLand(x,z){
      return abs(x)<248 && abs(z)<128 && laneDistance(x)>30 &&
        solid.free(x,z,10) && clearOre(x,z,2);
    },
    noLand:'Choose flat snow away from poles, lifts and mineral beds.',
    roof(x,z){
      let h=0;
      solid.near(x,z,s=>{if(Math.hypot(x-s.x,z-s.z)<s.r+10)h=Math.max(h,s.h+5);});
      if(abs(z+146)<10 && abs(x)<132)h=Math.max(h,37);
      return h;
    },
    resolve(p){
      // A glancing slide costs distance, never cargo. No effect on ships or the middle of the lake.
      if(active && abs(p.x-flowX)<17 && p.z>flowZ-42 && p.z<flowZ+4 && p.y<H(p.x,p.z)+3){
        p.z+=push;
        p.x+=(p.x<flowX?-1:1)*push*.29;
      }
      solid.resolve(p);
    },
    cam(p,from){
      solid.near(p.x,p.z,s=>{
        if(p.y>H(s.x,s.z)+s.h+.4)return;
        const dx=p.x-from.x,dz=p.z-from.z;
        for(let j=1;j<=10;j++){
          const u=j/10;
          if(Math.hypot(from.x+u*dx-s.x,from.z+u*dz-s.z)<s.r+.22){
            p.lerpVectors(from,p,(j-1)/10);break;
          }
        }
      });
    },
    update(dt,t,w){
      const c=w.camera.position, low=abs(c.x)<1300 && abs(c.z)<1300 && c.y-H(c.x,c.z)<128;
      detail.visible=c.y<15500;
      flakes.visible=low;
      for(const layer of [gravel,splinters]){
        layer.m[0].visible=low;
        if(low) layer.update(w.mode==='foot'?w.walker.pos:c);
      }
      if(low)flakes.update(w.camera);
      if(detail.visible){wildlife(t);oreView(w,c,t);}
      slide(dt,w);
    }
  };
}
