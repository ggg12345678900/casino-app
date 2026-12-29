import * as THREE from '../vendor/three.module.js';
import { LIGHT } from './terrain.js';
import { R } from './geo.js';
export function makeSky(shared) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...shared, uInv: { value: new THREE.Matrix4() }, uMoon: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: `uniform mat4 uInv; varying vec3 vR; void main(){ vec4 p = uInv*vec4(position.xy,.5,1.); vR = p.xyz/p.w; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */`varying vec3 vR; uniform vec3 uMoon; uniform float uTime; ${LIGHT}
    void main(){ vec3 r = normalize(vR); float Re = ${R.toFixed(1)}, q = Re + uAlt, mu = dot(r,uCamUp), hz = -sqrt(max(0.,1.-Re*Re/(q*q))), x = mu - hz;
      float day = smoothstep(-.16,.2,dot(uCamUp,uSun)), air = exp(-uAlt/900.), s = max(dot(r,uSun),0.);
      vec3 zen = mix(vec3(.025,.03,.10), vec3(.20,.46,.66), day), c = mix(haze(uCamUp,r), zen, 1.-exp(-max(x,0.)*3.6)); c += vec3(1.,.55,.3)*pow(s,14.)*.35*(.3+day);
      // duenne Lufthuelle aus dem All
      float t = -mu*q, b = sqrt(max(0.,q*q-t*t)); vec3 pUp = normalize(uCamUp*q + r*max(t,0.));
      float rim = t>0. ? exp(-max(0.,b-Re)/190.) : 0.; vec3 sp = vec3(.012,.012,.035) + vec3(.35,.78,.86)*rim*smoothstep(-.25,.35,dot(pUp,uSun))*.9;
      c = mix(sp, c, air);
      float dark = 1.-air*day; vec3 k = floor(r*170.); float h = h3(k); vec3 o = fract(r*170.)-.5; float st = step(.988,h)*smoothstep(.32,.0,length(o))*(.6+.4*sin(uTime*2.+h*900.));
      c += vec3(1.,.93,.85)*st*dark*step(0.,x);
      c += (vec3(1.,.90,.70)*smoothstep(.99955,.99975,s)*1.6 + vec3(1.,.7,.4)*pow(s,600.)*.5)*step(0.,x+.004);
      float mo = dot(r,uMoon); c = mix(c, vec3(.93,.86,.96)*(.82+.18*h3(floor(r*60.))), smoothstep(.99985,.99990,mo)*step(0.,x)*(1.-.6*air*day));
      gl_FragColor = vec4(c,1.); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -10; return q;
}
