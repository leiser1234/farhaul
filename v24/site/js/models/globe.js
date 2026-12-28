// The planet seen from space. The same surface colour code also paints the ground, so the two always match.
import * as THREE from 'three';
import { makeRockGlobe } from './asteroid.js';
import { canvasTex, rng } from '../core/util.js';
const AXIS = new THREE.Vector3(.35, .469, .81).normalize();   // the way a banded planet spins, and so the way its rings lie

export const surfaceGLSL = /* glsl */`
uniform vec3 uA,uB,uC,uSeaC,uVn; uniform float uCr,uFq,uCap,uRad,uSea,uSite,uVk,uVe,uBand;
float gSea,gVein;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1)),f.x),f.y),f.z)*2.-1.;}
float fbmS(vec3 p,float fw){float s=0.,a=.5;for(int i=0;i<9;i++){float w=1.-smoothstep(.25,.9,fw);if(w<=0.)break;s+=a*w*vn(p);p=p*2.03+17.1;fw*=2.03;a*=.52;}return s;}
vec2 crater(vec3 p,float fw){vec3 b=floor(p-.5);vec2 o=vec2(0);
 for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 h=h33(c+3.7);float r=.1+.2*h.x*h.y;float t=length(p-(c+.3+.4*h.zxy))/r;if(t>2.)continue;
  o.x+=t<1.?-r*.34*(1.-t*t)+r*.1*t*t:r*.1*exp(-(t-1.)*4.);o.y+=t<1.?-.16*(1.-t*.6):.22*exp(-(t-1.)*3.)*h.y;}
 return o*(1.-smoothstep(.12,.45,fw));}
// rgb = colour, a = height in metres
vec4 surface(vec3 d,float fw,bool relief){
 vec3 p=d*uFq+40.;gSea=0.;gVein=0.;float n=fbmS(p,fw*uFq);if(uSite>0.)n+=uSite*smoothstep(.34,.05,length(d.xz))*step(0.,d.y)*mix(1.,-1.9,smoothstep(-.0005,.0045,d.x-.0019+n*.45*smoothstep(.012,.12,length(d.xz))));float m=fbmS(p*3.1+vec3(n*1.4)+9.,fw*uFq*3.1),h=0.;
 float dark=smoothstep(-.16,.2,n);vec3 c=mix(uA,uB,dark);c=mix(c,uC,smoothstep(-.02,.45,m)*.75*dark+smoothstep(.1,.5,m)*.2);
 h=n*2600.+m*900.;
 if(relief){float f=5.;for(int i=0;i<6;i++){if(fw*f<.45){vec2 k=crater(d*f+20.,fw*f);h+=k.x*uCr*120000./f;c*=1.+k.y*uCr;}f*=2.25;}}
 if(uSea>-5.){gSea=smoothstep(uSea+.012,uSea-.012,n+m*.05);vec3 sc=mix(uSeaC*2.3+vec3(0.,.09,.07),uSeaC,smoothstep(uSea+.01,uSea-.09,n));c=mix(c,sc,gSea);c=mix(c,vec3(.55,.48,.32),smoothstep(.0,.35,gSea)*smoothstep(1.,.5,gSea)*.6);h*=1.-gSea;}
 if(uVk>0.){float a=0.;float f=6.;for(int i=0;i<3;i++){float w=1.-smoothstep(.1,.5,fw*f*2.);vec3 q=d*f+vec3(n*2.,m*1.4,n)+60.;float r=abs(fbmS(q,fw*f));a=max(a,w*smoothstep(.055-float(i)*.008,.0,r)*(1.-float(i)*.22));f*=2.7;}gVein=a*uVk*mix(1.,smoothstep(.04,.13,length(d.xz)),step(0.,d.y));c=mix(c,uVn*(uVe>0.?.25:1.),gVein*.85);h-=gVein*500.;}
 if(uBand>0.){vec3 ax=vec3(.35,.469,.81);float la=dot(d,normalize(ax));vec3 q=d*2.4+ax*la*9.;float w=fbmS(q*1.7+7.,fw*9.),e=fbmS(d*21.+vec3(w*3.)+ax*la*30.,fw*30.);float y=la*8.+w*.5+e*.14;float b1=.5+.5*sin(y*3.1),b2=.5+.5*sin(y*8.3+w*2.);c=mix(uA,uB,b1);c=mix(c,uC,b2*.55+smoothstep(.05,.5,e)*.3);vec3 sp=normalize(vec3(.55,.62,-.55));vec3 k=d-sp;k-=ax*dot(k,ax)*-.9;float s=length(k)+w*.03;c=mix(c,uVn*(.8+.4*sin(s*90.+atan(k.x,k.y)*2.)),smoothstep(.2,.13,s)*.75);h=(b1*.4+e)*170.;}
 if(uCap>0.){float e=abs(d.x)+m*.05;c=mix(c,vec3(.86,.84,.82),smoothstep(uCap,uCap+.02,e));}
 return vec4(c,h);}
`;
export function surfaceUniforms(p) { const c = p.colors, k = h => { const o = new THREE.Color(h); return new THREE.Vector3(o.r, o.g, o.b); }; return { uA: { value: k(c.a) }, uB: { value: k(c.b) }, uC: { value: k(c.c) }, uCr: { value: c.crater }, uFq: { value: c.freq }, uCap: { value: c.cap || 0 }, uRad: { value: 1 }, uSea: { value: c.sea ?? -9 }, uSeaC: { value: k(c.seaC ?? 0) }, uSite: { value: c.site || 0 }, uVn: { value: k(c.vein ?? 0) }, uVk: { value: c.veinK || 0 }, uVe: { value: c.veinE || 0 }, uBand: { value: c.band || 0 } }; }

// radius: size in scene units. hole: metres left open round the landing site for the real terrain.
export function makeGlobe(planet, radius, { hole = 0, seg = 192 } = {}) {
  if (planet.rock) return makeRockGlobe(planet, radius);
  const g = new THREE.Group(), u = { ...surfaceUniforms(planet), uHole: { value: hole }, uScan: { value: -1 }, uTarget: { value: 0 }, uT: { value: 0 } }; u.uRad.value = radius;
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;uniform float uHole,uScan,uTarget,uT;' + surfaceGLSL + 'vec4 gS;')
      .replace('#include <color_fragment>', `vec3 dn=normalize(vD);if(uHole>0.&&dn.y>0.&&length(dn.xz)*uRad<uHole)discard;
        gS=surface(dn,length(fwidth(dn)),true);diffuseColor.rgb=gS.rgb;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,.32,gSea);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float H=gS.a*uRad/120000.;vec3 P=-vViewPosition,sx=dFdx(P),sy=dFdy(P),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);
         vec3 gr=sign(dt)*(dFdx(H)*R1+dFdy(H)*R2);normal=normalize(abs(dt)*normal-gr*.85);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {totalEmissiveRadiance+=uVn*gVein*uVe;vec3 d2=normalize(vD);float a=acos(clamp(d2.y,-1.,1.));
         if(uScan>=0.){float s=d2.x*.9+d2.z*.45;float q=mix(-1.15,1.15,uScan);float w=length(fwidth(d2));
          float g1=smoothstep(w*2.,0.,abs(fract(d2.x*9.)-.5)/9.)+smoothstep(w*2.,0.,abs(fract(d2.z*9.)-.5)/9.);
          float on=smoothstep(.5,0.,q-s)*step(s,q);totalEmissiveRadiance+=vec3(1.,.36,.14)*(smoothstep(.02,0.,abs(s-q))*2.4+on*g1*.5+on*.05);}
         if(uTarget>0.){float bl=.5+.5*sin(uT*7.);float w=fwidth(a);
          float ring=smoothstep(w*1.8,0.,abs(a-.105))+smoothstep(w*1.4,0.,abs(a-.165))*.5;float ang=atan(d2.z,d2.x);
          ring*=.55+.45*step(.25,fract(ang*1.2732+uT*.25));
          totalEmissiveRadiance+=vec3(1.,.36,.14)*uTarget*(ring*2.6+step(a,.105)*(.1+.5*bl));}}`);
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, seg / 2), mat); g.add(mesh);
  if (planet.atmo) {
    const c = new THREE.Color(planet.atmo.rim);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.045, 96, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: c }, s: { value: new THREE.Vector3(0, 1, 0) }, o: { value: 1 } },
      vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vN,vP;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 c,s;uniform float o;varying vec3 vN,vP;void main(){\n#include <logdepthbuf_fragment>\nvec3 v=normalize(vP-cameraPosition);float f=clamp(dot(v,normalize(vN)),0.,1.);float a=pow(smoothstep(0.,.42,f),2.2);float l=smoothstep(-.35,.5,dot(normalize(vN),s));gl_FragColor=vec4(c*a*l*1.1*o,1.);}`,
    }));
    g.add(shell); g.userData.shell = shell;
  }
  if (planet.colors.ring) { const c = new THREE.Color(planet.colors.ring), R = rng(5), tx = canvasTex(1024, 4, (q, w, h) => { q.clearRect(0, 0, w, h); let a = .4; for (let x = 0; x < w; x++) { a += (R() - .5) * .16; a = Math.max(.06, Math.min(.85, a)); const k = x / w, gap = Math.abs(k - .62) < .022 || Math.abs(k - .3) < .008 ? .05 : 1, v = 190 + R() * 60; q.fillStyle = `rgba(${v},${v * .93},${v * .84},${a * gap * Math.min(1, k * 9, (1 - k) * 7)})`; q.fillRect(x, 0, 1, h); } }), q = new THREE.RingGeometry(radius * 1.25, radius * 1.75, 220, 1), u = q.attributes.uv, p = q.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) / radius - 1.25) / .5, .5); const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: tx, color: c, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), AXIS); o.renderOrder = -5; g.add(o); g.userData.ring = o; }
  if (planet.clouds) { const c = makeClouds(planet, radius); g.add(c); g.userData.clouds = c; }
  g.userData.u = u; return g;
}

// Cloud layer: a thin shell, seen from orbit and from the ground below it.
export const CLOUD_ALT = 2600;
const cloudClock = { value: 0 }; export const driftClouds = t => { cloudClock.value = t; };
function makeClouds(p, radius) {
  const k = p.clouds, sun = new THREE.Vector3(0, 1, 0), m = new THREE.Mesh(new THREE.SphereGeometry(radius * (1 + CLOUD_ALT / 120000), 160, 100), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...surfaceUniforms(p), c: { value: new THREE.Color(k.color) }, dk: { value: new THREE.Color(k.dark) }, cov: { value: k.cover }, s: { value: sun }, t: cloudClock, under: { value: 0 }, o: { value: 1 }, sc: { value: 120000 / radius } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 d,w;void main(){d=normalize(position);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 c,dk,s;uniform float cov,t,under,o,sc;varying vec3 d,w;${surfaceGLSL}
     void main(){\n#include <logdepthbuf_fragment>\nvec3 n=normalize(d);float fw=length(fwidth(n));vec3 q=n+vec3(t*.00004,0.,t*.00002);float big=fbmS(q*5.+20.,fw*5.);float a=big+.55*fbmS(q*17.+vec3(big*2.)+50.,fw*17.);if(under>.5||fw*60.<.6)a+=.42*fbmS(q*130.+vec3(big*4.)+9.,fw*130.);
      float al=smoothstep(.34-cov*.62,.72-cov*.42,a+.12);float day=clamp(dot(n,normalize(s))*1.6+.25,.03,1.);vec3 col=mix(c,dk,smoothstep(.1,.8,a)*(under>.5?.75:.35))*day;float ds=length(w-cameraPosition)*sc;if(under>.5)al*=exp(-ds*ds/1.7e8);gl_FragColor=vec4(col,al*.93*o);}` })); m.userData.sun = sun; m.renderOrder = 2; return m;
}
