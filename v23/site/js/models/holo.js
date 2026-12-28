// Turns any model into a hologram for the projector table: glowing edges, moving scan lines, drawn from the bottom up.
import * as THREE from 'three';
export function makeHolo(model, { size = 1.3, color = 0xff8a4a, glow = 1.5 } = {}) {
  const box = new THREE.Box3().setFromObject(model), g = new THREE.Group(), u = { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new THREE.Color(color).multiplyScalar(glow) }, uY: { value: new THREE.Vector2(0, 1) } }, drop = [];
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vN,vP;varying float vY;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y;vec4 p=viewMatrix*w;vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uT,uK;uniform vec3 uC;uniform vec2 uY;varying vec3 vN,vP;varying float vY;void main(){\n#include <logdepthbuf_fragment>\nfloat h=(vY-uY.x)/max(uY.y-uY.x,.001);if(h>uK)discard;float f=pow(1.-abs(dot(normalize(vN+1e-5),normalize(vP))),1.6),l=.72+.28*sin(vY*340.-uT*5.),e=smoothstep(.05,.0,uK-h)*step(uK,.999);gl_FragColor=vec4(uC*(.10+f*.75)*l*(.93+.07*sin(uT*31.))+uC*e*1.6,1.);}` });
  model.traverse(o => { if (o.isSprite || o.isLight || o.isPoints) drop.push(o); else if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = false; } }); drop.forEach(o => o.removeFromParent());
  const s = size / (box.max.y - box.min.y); model.scale.setScalar(s); model.position.set(0, -(box.max.y + box.min.y) / 2 * s, 0); g.add(model);
  // call once it is in place: tells the drawing effect where the bottom and top are
  g.userData = { u, fit() { g.updateWorldMatrix(true, true); const y = g.getWorldPosition(new THREE.Vector3()).y; u.uY.value.set(y - size / 2 - .01, y + size / 2 + .01); } }; return g;
}
